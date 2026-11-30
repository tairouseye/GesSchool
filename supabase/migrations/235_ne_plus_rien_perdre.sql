-- =====================================================================
--  235 — Ne plus rien perdre (étape 1 de l'audit de l'espace École)
--
--  Trois écritures se faisaient en DEUX appels depuis le navigateur :
--  « effacer », puis « réécrire ». Une coupure réseau entre les deux — chose
--  courante chez nos écoles — laissait un trou :
--    • les lignes d'un bulletin (avec les appréciations par matière) ;
--    • l'emploi du temps des classes régénérées ;
--    • la grille horaire d'un jour.
--  Chacune passe désormais par UNE fonction : tout réussit, ou rien ne change.
--
--  ⚠️ SECURITY INVOKER, et c'est voulu. Ces fonctions s'exécutent avec les
--  droits de la personne connectée : les politiques RLS en place (mig. 185,
--  188, 193) s'appliquent à l'identique, comme aujourd'hui. Aucun droit n'est
--  élargi ; seule l'atomicité est ajoutée. Les déclencheurs existants (circuit
--  du bulletin, mig. 166 ; démo en lecture seule) jouent aussi normalement.
--
--  En plus :
--   • les appréciations déjà saisies ne sont plus effacées quand on
--     ré-enregistre les bulletins d'une classe (le bouton de classe n'envoie
--     pas d'appréciation : on garde celles qui existent) ;
--   • « Nouvelle note » n'est envoyé aux parents que pour une vraie note —
--     plus pour une case vide ni pour un élève absent — et AUSSI quand une
--     case restée vide est remplie plus tard (avant : aucune alerte).
--
--  Prérequis : 166, 185, 222.
--  ANNULATION : en fin de fichier.
-- =====================================================================

-- --- 1. Bulletins ---------------------------------------------------------
--  p_bulletins = [{
--    eleve_id, moyenne, rang, effectif, mention,
--    appreciation_generale?, decision?,            -- clés FACULTATIVES
--    lignes: [{ matiere_id, moyenne, coefficient, appreciation? }]
--  }, …]
--
--  Règle des clés facultatives : une clé ABSENTE garde la valeur en base ;
--  une clé PRÉSENTE (même vide) la remplace. Le bouton « Enregistrer » de la
--  classe n'envoie aucune appréciation, il ne peut donc plus en effacer ; la
--  fenêtre d'un bulletin envoie les siennes, qu'elle a d'abord relues.
create or replace function public.enregistrer_bulletins(
  p_classe uuid, p_periode uuid, p_bulletins jsonb)
returns int
language plpgsql security invoker set search_path = public as $fn$
declare
  v_ecole uuid;
  x jsonb;
  v_id uuid;
  v_anciennes jsonb;
  v_n int := 0;
begin
  select c.ecole_id into v_ecole from classes c where c.id = p_classe;
  if v_ecole is null then raise exception 'Classe introuvable.'; end if;
  if p_periode is null then raise exception 'Période manquante.'; end if;
  if jsonb_typeof(p_bulletins) is distinct from 'array' then
    raise exception 'Les bulletins doivent être envoyés sous forme de liste.';
  end if;

  for x in select * from jsonb_array_elements(p_bulletins) loop
    if nullif(x->>'eleve_id', '') is null then raise exception 'Bulletin sans élève.'; end if;

    --  `statut` n'est jamais écrit ici : un bulletin neuf naît en brouillon,
    --  un bulletin existant garde son état (mig. 166).
    insert into bulletins (ecole_id, eleve_id, classe_id, periode_id,
                           moyenne_generale, rang, effectif, mention,
                           appreciation_generale, decision, genere_le)
    values (v_ecole, (x->>'eleve_id')::uuid, p_classe, p_periode,
            (x->>'moyenne')::numeric, (x->>'rang')::int, (x->>'effectif')::int, x->>'mention',
            nullif(x->>'appreciation_generale', ''), nullif(x->>'decision', ''), now())
    on conflict (eleve_id, periode_id) do update set
      classe_id        = excluded.classe_id,
      moyenne_generale = excluded.moyenne_generale,
      rang             = excluded.rang,
      effectif         = excluded.effectif,
      mention          = excluded.mention,
      genere_le        = excluded.genere_le,
      appreciation_generale = case when x ? 'appreciation_generale'
                                   then excluded.appreciation_generale
                                   else bulletins.appreciation_generale end,
      decision              = case when x ? 'decision'
                                   then excluded.decision
                                   else bulletins.decision end
    returning id into v_id;

    --  Les appréciations par matière déjà saisies, relues AVANT de remplacer
    --  les lignes : c'est ce qui les rend impossibles à perdre.
    select coalesce(jsonb_object_agg(bl.matiere_id::text, bl.appreciation), '{}'::jsonb)
      into v_anciennes
      from bulletin_lignes bl
     where bl.bulletin_id = v_id and bl.appreciation is not null;

    delete from bulletin_lignes where bulletin_id = v_id;

    insert into bulletin_lignes (ecole_id, bulletin_id, matiere_id, moyenne, coefficient, appreciation)
    select v_ecole, v_id, (l->>'matiere_id')::uuid, (l->>'moyenne')::numeric,
           coalesce((l->>'coefficient')::numeric, 1),
           case when l ? 'appreciation' then nullif(l->>'appreciation', '')
                else v_anciennes->>(l->>'matiere_id') end
      from jsonb_array_elements(coalesce(x->'lignes', '[]'::jsonb)) l;

    v_n := v_n + 1;
  end loop;
  return v_n;
end $fn$;
revoke execute on function public.enregistrer_bulletins(uuid, uuid, jsonb) from public, anon;
grant execute on function public.enregistrer_bulletins(uuid, uuid, jsonb) to authenticated;

-- --- 2. Emploi du temps : appliquer une génération ------------------------
--  Remplace l'emploi du temps des classes `p_classes` par `p_creneaux`
--  [{classe_id, jour, heure_debut, heure_fin, matiere_id, enseignant_id, salle}]
--  en une transaction. Une classe que la RLS ne laisse pas écrire fait
--  échouer l'ensemble : on n'applique jamais une génération à moitié.
create or replace function public.appliquer_generation_edt(
  p_ecole uuid, p_classes uuid[], p_creneaux jsonb)
returns int
language plpgsql security invoker set search_path = public as $fn$
declare v_n int;
begin
  if jsonb_typeof(coalesce(p_creneaux, '[]'::jsonb)) <> 'array' then
    raise exception 'Les créneaux doivent être envoyés sous forme de liste.';
  end if;
  --  Un créneau ne peut viser qu'une classe de la génération.
  if exists (select 1 from jsonb_array_elements(coalesce(p_creneaux, '[]'::jsonb)) x
              where not ((x->>'classe_id')::uuid = any(coalesce(p_classes, '{}')))) then
    raise exception 'Un créneau vise une classe hors de la génération.';
  end if;

  delete from emplois_du_temps
   where ecole_id = p_ecole and classe_id = any(coalesce(p_classes, '{}'));

  insert into emplois_du_temps (ecole_id, classe_id, jour, heure_debut, heure_fin, matiere_id, enseignant_id, salle)
  select p_ecole, (x->>'classe_id')::uuid, (x->>'jour')::int,
         (x->>'heure_debut')::time, (x->>'heure_fin')::time,
         nullif(x->>'matiere_id', '')::uuid, nullif(x->>'enseignant_id', '')::uuid,
         nullif(trim(x->>'salle'), '')
    from jsonb_array_elements(coalesce(p_creneaux, '[]'::jsonb)) x;
  get diagnostics v_n = row_count;
  return v_n;
end $fn$;
revoke execute on function public.appliquer_generation_edt(uuid, uuid[], jsonb) from public, anon;
grant execute on function public.appliquer_generation_edt(uuid, uuid[], jsonb) to authenticated;

-- --- 3. Grille horaire : remplacer un ou plusieurs jours ------------------
--  Remplace la grille des jours `p_jours` par les mêmes lignes
--  [{heure_debut, heure_fin, pause}], en une transaction. Sert à enregistrer
--  un jour, ET à « copier ce jour sur les autres » d'un seul geste (avant :
--  cinq allers-retours, chacun pouvant laisser un jour vide).
create or replace function public.remplacer_grille_horaire(
  p_ecole uuid, p_jours int[], p_lignes jsonb)
returns setof creneaux_horaires
language plpgsql security invoker set search_path = public as $fn$
begin
  if coalesce(array_length(p_jours, 1), 0) = 0 then raise exception 'Aucun jour indiqué.'; end if;
  if jsonb_typeof(coalesce(p_lignes, '[]'::jsonb)) <> 'array' then
    raise exception 'Les lignes doivent être envoyées sous forme de liste.';
  end if;

  delete from creneaux_horaires where ecole_id = p_ecole and jour = any(p_jours);

  insert into creneaux_horaires (ecole_id, jour, ordre, heure_debut, heure_fin, pause)
  select p_ecole, j.jour, (l.n - 1)::int, (l.v->>'heure_debut')::time, (l.v->>'heure_fin')::time,
         coalesce((l.v->>'pause')::boolean, false)
    from unnest(p_jours) as j(jour)
   cross join jsonb_array_elements(coalesce(p_lignes, '[]'::jsonb)) with ordinality as l(v, n);

  return query
    select * from creneaux_horaires
     where ecole_id = p_ecole and jour = any(p_jours)
     order by jour, ordre;
end $fn$;
revoke execute on function public.remplacer_grille_horaire(uuid, int[], jsonb) from public, anon;
grant execute on function public.remplacer_grille_horaire(uuid, int[], jsonb) to authenticated;

-- --- 4. « Nouvelle note » seulement pour une vraie note -------------------
--  L'écran de saisie enregistre une ligne pour CHAQUE élève, case vide
--  comprise : le déclencheur prévenait donc les parents d'élèves non notés
--  ou absents. Et une case vide remplie plus tard (UPDATE) ne prévenait
--  personne. Règle :
--    • une valeur apparaît (INSERT avec valeur, ou UPDATE d'une case vide
--      ou « absent » vers une valeur) → on prévient ;
--    • case vide, absent, ou simple correction d'une note existante → rien.
create or replace function public.trg_notif_note() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_mat text;
begin
  if new.valeur is null or coalesce(new.absent, false) then return null; end if;
  if tg_op = 'UPDATE' and old.valeur is not null and not coalesce(old.absent, false) then
    return null;   -- correction d'une note déjà annoncée
  end if;
  select m.libelle into v_mat
    from evaluations ev join matieres m on m.id = ev.matiere_id
   where ev.id = new.evaluation_id;
  perform public._notifier_parents(new.eleve_id, new.ecole_id, 'Nouvelle note',
    coalesce('Une note a été saisie en ' || v_mat, 'Une nouvelle note a été saisie.'), 'note');
  return null;
end $$;
revoke execute on function public.trg_notif_note() from public, anon, authenticated;

drop trigger if exists trg_notes_notif on notes;
create trigger trg_notes_notif
  after insert or update of valeur, absent on notes
  for each row execute function public.trg_notif_note();

notify pgrst, 'reload schema';

-- =====================================================================
--  ESSAI : supabase/tests/essai_235.sql (tout est annulé en fin d'essai).
--
--  ANNULATION
--  drop function if exists public.enregistrer_bulletins(uuid, uuid, jsonb);
--  drop function if exists public.appliquer_generation_edt(uuid, uuid[], jsonb);
--  drop function if exists public.remplacer_grille_horaire(uuid, int[], jsonb);
--  drop trigger if exists trg_notes_notif on notes;
--  create trigger trg_notes_notif after insert on notes
--    for each row execute function public.trg_notif_note();
--  -- puis rejouer trg_notif_note de la migration 112.
--  (L'application v2.319.0 appelle ces fonctions : revenir aussi à v2.318.0.)
-- =====================================================================
