-- =====================================================================
--  237 — Les moyennes se calculent dans la base (étape 2, lot 2.6 de l'audit)
--
--  🔴 AVANT : moyennes, rangs et mentions étaient calculés DANS LE NAVIGATEUR,
--  puis écrits tels quels. Les politiques de la 185 laissent l'enseignant de
--  la classe écrire ces colonnes : par l'API, il pouvait enregistrer une
--  moyenne qui ne découle pas des notes. Et deux postes au calcul différent
--  pouvaient donner deux résultats.
--
--  DÉSORMAIS :
--   • `calculer_bulletins(classe, période)` fait le calcul, une seule fois,
--     pour tout le monde (écran Bulletins, Classement, vue « toutes les
--     classes », contrôle des bulletins périmés) ;
--   • `enregistrer_bulletins` (235) RECALCULE lui-même : de l'écran, il ne
--     garde plus que la liste des élèves et leurs appréciations ;
--   • un déclencheur refuse toute moyenne, rang, effectif ou mention écrits
--     autrement que par ce calcul, et toute ligne de bulletin écrite hors de
--     l'enregistrement.
--
--  LA RÈGLE EST CELLE DE L'APPLICATION, À L'IDENTIQUE (src/lib/bulletins.js,
--  v2.320.0), vérifiée le 01/12/2026 sur les bulletins existants : mêmes
--  moyennes et mêmes rangs pour Tut'Tank (12), La Grâce 6e Primaire (6), et la
--  démo (CM1 : 15,20 · 14,70 · 13,20 · 13,10 · 11,10, comme à l'écran).
--    • élèves : inscriptions « inscrit » ou « réinscrit » de la classe ;
--    • évaluations actives de la classe et de la période ;
--    • note ramenée sur 20 (valeur / barème × 20 ; barème 0 ou vide = 20) ;
--      absent ou case vide : ignorée ;
--    • moyenne de matière pondérée par le coefficient de l'évaluation
--      (0 ou vide = 1) ;
--    • coefficient de matière : grille de la série (si la classe en a une),
--      sinon du niveau ; à défaut celui de l'affectation ; à défaut 1 (et la
--      matière est signalée « sans coefficient ») ;
--    • moyenne générale pondérée par ces coefficients, sur les matières où
--      l'élève a une moyenne ;
--    • conversion au barème d'affichage de l'école (Paramètres → Notation),
--      arrondie au centième ;
--    • rang : même moyenne (arrondie) = même rang, puis on saute (1, 2, 2, 4) ;
--    • mention : seuils de l'école, sinon ceux par défaut.
--
--  Prérequis : 166, 185, 235, 236.
--  ANNULATION : en fin de fichier.
-- =====================================================================

-- --- 1. Réglages de notation de l'école (défauts compris) -----------------
--  Même fusion que l'application : `{ ...DEFAUT_NOTATION, ...valeur }`.
create or replace function public._notation_ecole(p_ecole uuid)
returns jsonb language sql stable security definer set search_path = public as $fn$
  select jsonb_build_object(
           'bareme', 20,
           'mentions', jsonb_build_array(
             jsonb_build_object('min', 16, 'libelle', 'Très Bien'),
             jsonb_build_object('min', 14, 'libelle', 'Bien'),
             jsonb_build_object('min', 12, 'libelle', 'Assez Bien'),
             jsonb_build_object('min', 10, 'libelle', 'Passable')),
           'insuffisant', 'Insuffisant')
         || coalesce((select p.valeur from parametres p where p.ecole_id = p_ecole and p.cle = 'notation'), '{}'::jsonb);
$fn$;
revoke execute on function public._notation_ecole(uuid) from public, anon, authenticated;

create or replace function public._mention(p_moy numeric, p_cfg jsonb)
returns text language sql immutable set search_path = public as $fn$
  select case when p_moy is null then '—' else coalesce(
    (select m->>'libelle' from jsonb_array_elements(coalesce(p_cfg->'mentions', '[]'::jsonb)) m
      where (m->>'min') ~ '^-?[0-9]+(\.[0-9]+)?$' and p_moy >= (m->>'min')::numeric
      order by (m->>'min')::numeric desc limit 1),
    coalesce(nullif(p_cfg->>'insuffisant', ''), 'Insuffisant')) end;
$fn$;
revoke execute on function public._mention(numeric, jsonb) from public, anon, authenticated;

-- --- 2. Le calcul -------------------------------------------------------------
--  Interne : aucun contrôle d'accès ici (voir `calculer_bulletins`).
create or replace function public._calcul_bulletins(p_classe uuid, p_periode uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  v_cl record; v_cfg jsonb; v_facteur numeric; v_res jsonb;
begin
  select c.id, c.ecole_id, c.annee_id, c.niveau_id, c.serie_id into v_cl from classes c where c.id = p_classe;
  if v_cl.id is null then raise exception 'Classe introuvable.'; end if;
  v_cfg := _notation_ecole(v_cl.ecole_id);
  v_facteur := case when (v_cfg->>'bareme') ~ '^[0-9]+(\.[0-9]+)?$' and (v_cfg->>'bareme')::numeric > 0
                    then (v_cfg->>'bareme')::numeric else 20 end / 20;

  with
  el as (
    select distinct e.id, e.prenom, e.nom, e.matricule
      from inscriptions i join eleves e on e.id = i.eleve_id
     where i.classe_id = v_cl.id and i.annee_id = v_cl.annee_id and i.ecole_id = v_cl.ecole_id
       and i.statut in ('inscrit', 'reinscrit')),
  ev as (
    select v.id, v.matiere_id, v.date_eval,
           coalesce(nullif(v.bareme, 0), 20) as bareme, coalesce(nullif(v.coefficient, 0), 1) as coef
      from evaluations v
     where v.classe_id = v_cl.id and v.periode_id = p_periode and v.ecole_id = v_cl.ecole_id and v.actif is true),
  mat as (
    select ev.matiere_id, bool_or(ev.date_eval is null) as sans_date, min(ev.date_eval) as premiere
      from ev group by ev.matiere_id),
  co as (
    select m.matiere_id, m.sans_date, m.premiere,
           coalesce(
             (select coalesce(nullif(cm.coefficient, 0), 1) from coefficients_matieres cm
               where cm.ecole_id = v_cl.ecole_id and cm.matiere_id = m.matiere_id
                 and case when v_cl.serie_id is not null then cm.serie_id = v_cl.serie_id
                          else cm.niveau_id = v_cl.niveau_id end
               limit 1),
             (select coalesce(nullif(a.coefficient, 0), 1) from affectations a
               where a.ecole_id = v_cl.ecole_id and a.classe_id = v_cl.id and a.annee_id = v_cl.annee_id
                 and a.matiere_id = m.matiere_id
               order by a.coefficient desc limit 1)) as coef_trouve
      from mat m),
  lg as (
    select el.id as eleve_id, co.matiere_id, coalesce(co.coef_trouve, 1) as coef, co.sans_date, co.premiere,
           sum(n.valeur / ev.bareme * 20 * ev.coef) filter (where n.valeur is not null and not coalesce(n.absent, false))
             / nullif(sum(ev.coef) filter (where n.valeur is not null and not coalesce(n.absent, false)), 0) as moy
      from el cross join co
      join ev on ev.matiere_id = co.matiere_id
      left join notes n on n.evaluation_id = ev.id and n.eleve_id = el.id
     group by el.id, co.matiere_id, co.coef_trouve, co.sans_date, co.premiere),
  gen as (
    select el.id as eleve_id, el.prenom, el.nom, el.matricule,
           round(v_facteur * sum(lg.moy * lg.coef) filter (where lg.moy is not null)
                 / nullif(sum(lg.coef) filter (where lg.moy is not null), 0), 2) as moy,
           coalesce(jsonb_agg(jsonb_build_object(
               'matiere_id', lg.matiere_id,
               'moyenne', round(v_facteur * lg.moy, 2),
               'coef', lg.coef)
             order by lg.sans_date desc, lg.premiere, lg.matiere_id) filter (where lg.matiere_id is not null),
             '[]'::jsonb) as lignes
      from el left join lg on lg.eleve_id = el.id
     group by el.id, el.prenom, el.nom, el.matricule),
  rk as (
    select gen.*,
           case when gen.moy is null then null else rank() over (order by gen.moy desc nulls last) end as rang,
           case when gen.moy is null then false else count(*) over (partition by gen.moy) > 1 end as ex_aequo
      from gen)
  select jsonb_build_object(
           'effectif', (select count(*) from el),
           'nb_evaluations', (select count(*) from ev),
           'sans_coefficient', coalesce((select jsonb_agg(co.matiere_id order by co.sans_date desc, co.premiere)
                                          from co where co.coef_trouve is null), '[]'::jsonb),
           'eleves', coalesce((select jsonb_agg(jsonb_build_object(
                         'eleve_id', rk.eleve_id, 'prenom', rk.prenom, 'nom', rk.nom, 'matricule', rk.matricule,
                         'moyenne', rk.moy, 'rang', rk.rang, 'ex_aequo', rk.ex_aequo,
                         'mention', _mention(rk.moy, v_cfg), 'lignes', rk.lignes)
                       order by rk.moy desc nulls last, rk.nom, rk.prenom) from rk), '[]'::jsonb))
    into v_res;
  return v_res;
end $fn$;
revoke execute on function public._calcul_bulletins(uuid, uuid) from public, anon, authenticated;

-- --- 3. Le calcul, pour qui a droit aux bulletins de la classe --------------
--  Même règle que la lecture de `bulletins` (mig. 185, 188) : direction et
--  promoteur (`p_toutes_classes`), enseignant de la classe, dans le périmètre
--  de cycle. Rend des moyennes, jamais de note individuelle.
create or replace function public.calculer_bulletins(p_classe uuid, p_periode uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare v_ecole uuid;
begin
  select c.ecole_id into v_ecole from classes c where c.id = p_classe;
  if v_ecole is null then raise exception 'Classe introuvable.'; end if;
  if not (est_super_admin()
          or (v_ecole = ecole_courante()
              and (a_acces('p_toutes_classes') or (a_acces('notes_bulletins') and enseigne_classe(p_classe)))
              and (classes_autorisees() is null or p_classe = any(classes_autorisees())))) then
    raise exception 'Accès refusé aux bulletins de cette classe.';
  end if;
  if not exists (select 1 from periodes p where p.id = p_periode and p.ecole_id = v_ecole) then
    raise exception 'Période introuvable.';
  end if;
  return _calcul_bulletins(p_classe, p_periode);
end $fn$;
revoke execute on function public.calculer_bulletins(uuid, uuid) from public, anon;
grant execute on function public.calculer_bulletins(uuid, uuid) to authenticated;

-- --- 4. L'enregistrement recalcule lui-même ---------------------------------
--  Même signature que la 235 : l'application v2.320.0 continue de marcher.
--  De `p_bulletins`, seuls comptent `eleve_id` et les clés d'appréciation
--  (`appreciation_generale`, `decision`, `lignes[].appreciation`). Les
--  moyennes, rangs, effectif, mentions et coefficients envoyés sont IGNORÉS.
create or replace function public.enregistrer_bulletins(
  p_classe uuid, p_periode uuid, p_bulletins jsonb)
returns int
language plpgsql security invoker set search_path = public as $fn$
declare
  v_ecole uuid; v_calc jsonb; x jsonb; r jsonb; v_id uuid;
  v_anciennes jsonb; v_apps jsonb; v_n int := 0;
begin
  select c.ecole_id into v_ecole from classes c where c.id = p_classe;
  if v_ecole is null then raise exception 'Classe introuvable.'; end if;
  if p_periode is null then raise exception 'Période manquante.'; end if;
  if jsonb_typeof(p_bulletins) is distinct from 'array' then
    raise exception 'Les bulletins doivent être envoyés sous forme de liste.';
  end if;

  v_calc := calculer_bulletins(p_classe, p_periode);   -- contrôle d'accès compris
  --  Le laissez-passer du garde-fou (§ 5), pour cette transaction seulement.
  perform set_config('gesschool.bulletin_calcule', 'oui', true);

  for x in select * from jsonb_array_elements(p_bulletins) loop
    select e into r from jsonb_array_elements(v_calc->'eleves') e where e->>'eleve_id' = x->>'eleve_id';
    if r is null then
      raise exception 'Cet élève n''est pas (ou plus) inscrit dans la classe : pas de bulletin.';
    end if;

    insert into bulletins (ecole_id, eleve_id, classe_id, periode_id,
                           moyenne_generale, rang, effectif, mention,
                           appreciation_generale, decision, genere_le)
    values (v_ecole, (r->>'eleve_id')::uuid, p_classe, p_periode,
            (r->>'moyenne')::numeric, (r->>'rang')::int, (v_calc->>'effectif')::int, r->>'mention',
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

    select coalesce(jsonb_object_agg(bl.matiere_id::text, bl.appreciation), '{}'::jsonb)
      into v_anciennes
      from bulletin_lignes bl
     where bl.bulletin_id = v_id and bl.appreciation is not null;
    --  Appréciations envoyées par l'écran, par matière (clé présente = à écrire).
    select coalesce(jsonb_object_agg(l->>'matiere_id', l->'appreciation'), '{}'::jsonb)
      into v_apps
      from jsonb_array_elements(coalesce(x->'lignes', '[]'::jsonb)) l
     where l ? 'appreciation' and nullif(l->>'matiere_id', '') is not null;

    delete from bulletin_lignes where bulletin_id = v_id;

    insert into bulletin_lignes (ecole_id, bulletin_id, matiere_id, moyenne, coefficient, appreciation)
    select v_ecole, v_id, (l->>'matiere_id')::uuid, (l->>'moyenne')::numeric, (l->>'coef')::numeric,
           case when v_apps ? (l->>'matiere_id') then nullif(v_apps->>(l->>'matiere_id'), '')
                else v_anciennes->>(l->>'matiere_id') end
      from jsonb_array_elements(r->'lignes') l;

    v_n := v_n + 1;
  end loop;

  perform set_config('gesschool.bulletin_calcule', '', true);
  return v_n;
end $fn$;
revoke execute on function public.enregistrer_bulletins(uuid, uuid, jsonb) from public, anon;
grant execute on function public.enregistrer_bulletins(uuid, uuid, jsonb) to authenticated;

-- --- 5. Le garde-fou : un résultat ne se saisit pas --------------------------
--  S'applique aux appels de l'API (`authenticated`, `anon`). Les fonctions
--  internes du système (avancer le circuit, consultation par la famille)
--  ne touchent pas aux résultats ; l'éditeur SQL du propriétaire reste libre.
create or replace function public._resultats_bulletin_calcules()
returns trigger language plpgsql set search_path = public as $fn$
begin
  if current_user not in ('authenticated', 'anon')
     or coalesce(current_setting('gesschool.bulletin_calcule', true), '') = 'oui' then
    return new;
  end if;
  if tg_op = 'INSERT'
     or (new.moyenne_generale, new.rang, new.effectif, new.mention, new.classe_id, new.periode_id, new.eleve_id)
        is distinct from
        (old.moyenne_generale, old.rang, old.effectif, old.mention, old.classe_id, old.periode_id, old.eleve_id) then
    raise exception 'La moyenne, le rang et la mention d''un bulletin sont calculés par GesSchool à partir des notes : ils ne se saisissent pas. Utilisez « Enregistrer les bulletins ».'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end $fn$;
revoke execute on function public._resultats_bulletin_calcules() from public, anon, authenticated;

drop trigger if exists trg_resultats_bulletin_calcules on bulletins;
create trigger trg_resultats_bulletin_calcules
  before insert or update on bulletins
  for each row execute function public._resultats_bulletin_calcules();

--  Les lignes ne s'écrivent que par l'enregistrement (appréciations
--  comprises : la fenêtre du bulletin passe par lui). Un effacement en
--  cascade (élève, bulletin supprimés) reste libre.
create or replace function public._lignes_bulletin_calculees()
returns trigger language plpgsql set search_path = public as $fn$
begin
  if current_user not in ('authenticated', 'anon')
     or coalesce(current_setting('gesschool.bulletin_calcule', true), '') = 'oui'
     or (tg_op = 'DELETE' and pg_trigger_depth() > 1) then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  raise exception 'Les lignes d''un bulletin sont calculées par GesSchool : elles ne se modifient que par « Enregistrer ».'
    using errcode = 'insufficient_privilege';
end $fn$;
revoke execute on function public._lignes_bulletin_calculees() from public, anon, authenticated;

drop trigger if exists trg_lignes_bulletin_calculees on bulletin_lignes;
create trigger trg_lignes_bulletin_calculees
  before insert or update or delete on bulletin_lignes
  for each row execute function public._lignes_bulletin_calculees();

notify pgrst, 'reload schema';

-- =====================================================================
--  ESSAI : supabase/tests/essai_237.sql (tout est annulé en fin d'essai).
--  ⚠️ Les essais 235 et 236 écrivaient des moyennes à la main : après la
--  237, c'est précisément ce qui est refusé. Ils ne se rejouent plus tels
--  quels — c'est le signe que le garde-fou fonctionne.
--
--  ANNULATION
--  drop trigger if exists trg_resultats_bulletin_calcules on bulletins;
--  drop trigger if exists trg_lignes_bulletin_calculees on bulletin_lignes;
--  drop function if exists public._resultats_bulletin_calcules();
--  drop function if exists public._lignes_bulletin_calculees();
--  drop function if exists public.calculer_bulletins(uuid, uuid);
--  drop function if exists public._calcul_bulletins(uuid, uuid);
--  drop function if exists public._mention(numeric, jsonb);
--  drop function if exists public._notation_ecole(uuid);
--  -- puis rejouer enregistrer_bulletins de la migration 235.
--  (L'application v2.321.0 appelle calculer_bulletins : revenir aussi à v2.320.0.)
-- =====================================================================
