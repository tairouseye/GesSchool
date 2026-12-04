-- =====================================================================
--  239 — Fin d'année et conseil de classe (étape 4 de l'audit de l'espace
--  École, 04/12/2026)
--
--  1. MOYENNE ANNUELLE (P1-4). Calculée par la base, à partir des moyennes
--     de chaque période, avec un poids réglable par l'école
--     (Paramètres → Notation → `poids_periodes`, ex. [1, 1, 2] : le dernier
--     trimestre compte double ; vide = chaque période compte pareil).
--     Une période sans évaluation ne compte pas. Rang annuel ex aequo,
--     mention annuelle. Elle est écrite sur le bulletin de la DERNIÈRE
--     période (récapitulatif de l'année), et figée avec lui.
--  2. ABSENCE À UNE ÉVALUATION (P2-17), au choix de l'école
--     (`absence_non_justifiee`) : « ignoree » (comme avant : la note ne
--     compte pas) ou « zero » (compte 0, sauf absence JUSTIFIÉE ce jour-là
--     dans la vie scolaire).
--  3. DÉCISION ET DISTINCTION SÉPARÉES (P2-21). `bulletins.distinction`
--     (Félicitations, Encouragements…) ; `decision` garde la décision de
--     passage. Les distinctions rangées autrefois dans `decision` y sont
--     déplacées (2 bulletins).
--  4. CLÔTURE DES PÉRIODES (P2-2). `periodes.cloturee` : plus aucune note
--     ni évaluation ne s'écrit dans une période clôturée. Seule la direction
--     clôture et rouvre (politique `periodes_upd`) ; date, auteur et
--     journal sont tenus par la base.
--  5. LE PARENT VOIT TOUT LE BULLETIN. `enfant_bulletins` ne rendait ni
--     l'appréciation générale ni la décision, que l'écran parent prévoyait
--     pourtant d'afficher : elles n'apparaissaient jamais. Elle les rend,
--     avec la distinction et le récapitulatif de l'année.
--
--  Prérequis : 166, 208, 235, 236, 237.
--  ANNULATION : en fin de fichier.
-- =====================================================================

-- --- 0. Colonnes -----------------------------------------------------------
alter table bulletins add column if not exists distinction text;
alter table bulletins add column if not exists moyenne_annuelle numeric;
alter table bulletins add column if not exists rang_annuel int;
alter table bulletins add column if not exists recap_annuel jsonb;

alter table periodes add column if not exists cloturee boolean not null default false;
alter table periodes add column if not exists cloturee_le timestamptz;
alter table periodes add column if not exists cloturee_par uuid;

-- --- 1. Les distinctions quittent la colonne « décision » ------------------
--  Bulletins publiés : le gel (236) est levé le temps de ce seul déplacement.
alter table bulletins disable trigger trg_figer_bulletin;
update bulletins
   set distinction = decision, decision = null
 where decision in ('Félicitations', 'Encouragements', 'Tableau d''honneur',
                    'Avertissement (travail)', 'Blâme (conduite)')
   and distinction is null;
alter table bulletins enable trigger trg_figer_bulletin;

-- --- 2. Le calcul d'une période (237) + la règle d'absence ------------------
create or replace function public._calcul_bulletins(p_classe uuid, p_periode uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  v_cl record; v_cfg jsonb; v_facteur numeric; v_zero boolean; v_res jsonb;
begin
  select c.id, c.ecole_id, c.annee_id, c.niveau_id, c.serie_id into v_cl from classes c where c.id = p_classe;
  if v_cl.id is null then raise exception 'Classe introuvable.'; end if;
  v_cfg := _notation_ecole(v_cl.ecole_id);
  v_facteur := case when (v_cfg->>'bareme') ~ '^[0-9]+(\.[0-9]+)?$' and (v_cfg->>'bareme')::numeric > 0
                    then (v_cfg->>'bareme')::numeric else 20 end / 20;
  --  Absent à une évaluation : la note ne compte pas (défaut, comme avant),
  --  ou compte 0 si l'absence n'est pas justifiée.
  v_zero := coalesce(v_cfg->>'absence_non_justifiee', 'ignoree') = 'zero';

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
  --  La note qui compte, élève par élève et évaluation par évaluation.
  nt as (
    select el.id as eleve_id, ev.matiere_id, ev.bareme, ev.coef,
           case
             when coalesce(n.absent, false) then
               case when v_zero and not exists (
                      select 1 from absences a
                       where a.eleve_id = el.id and a.ecole_id = v_cl.ecole_id
                         and a.type = 'absence' and a.statut = 'justifie'
                         and ev.date_eval is not null and a.date_abs = ev.date_eval)
                    then 0 end
             else n.valeur
           end as val
      from el cross join ev
      left join notes n on n.evaluation_id = ev.id and n.eleve_id = el.id),
  lg as (
    select el.id as eleve_id, co.matiere_id, coalesce(co.coef_trouve, 1) as coef, co.sans_date, co.premiere,
           sum(nt.val / nt.bareme * 20 * nt.coef) filter (where nt.val is not null)
             / nullif(sum(nt.coef) filter (where nt.val is not null), 0) as moy
      from el cross join co
      left join nt on nt.eleve_id = el.id and nt.matiere_id = co.matiere_id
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

-- --- 3. La moyenne annuelle -------------------------------------------------
--  Interne. Rend :
--    { periodes: [{id, libelle, ordre, poids, notee}],
--      eleves:   [{eleve_id, prenom, nom, matricule, moyenne, rang, ex_aequo,
--                  mention, recap: [{periode_id, libelle, moyenne}]}] }
create or replace function public._calcul_annuel(p_classe uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  v_cl record; v_cfg jsonb; p record; c jsonb; i int := 0; w numeric; txt text;
  v_per jsonb := '[]'::jsonb; v_rows jsonb := '[]'::jsonb; v_res jsonb;
begin
  select cl.id, cl.ecole_id, cl.annee_id into v_cl from classes cl where cl.id = p_classe;
  if v_cl.id is null then raise exception 'Classe introuvable.'; end if;
  v_cfg := _notation_ecole(v_cl.ecole_id);

  for p in select pe.id, pe.libelle, pe.ordre from periodes pe
            where pe.annee_id = v_cl.annee_id and pe.ecole_id = v_cl.ecole_id
            order by pe.ordre, pe.libelle loop
    i := i + 1;
    --  Poids de la i-ème période ; illisible, négatif ou absent → 1.
    txt := v_cfg->'poids_periodes'->>(i - 1);
    w := case when txt ~ '^[0-9]+(\.[0-9]+)?$' then txt::numeric else 1 end;
    c := _calcul_bulletins(p_classe, p.id);
    v_per := v_per || jsonb_build_array(jsonb_build_object(
      'id', p.id, 'libelle', p.libelle, 'ordre', p.ordre, 'poids', w,
      'notee', coalesce((c->>'nb_evaluations')::int, 0) > 0));
    v_rows := v_rows || coalesce((
      select jsonb_agg(jsonb_build_object(
               'eleve_id', e->>'eleve_id', 'prenom', e->>'prenom', 'nom', e->>'nom', 'matricule', e->>'matricule',
               'periode_id', p.id, 'libelle', p.libelle, 'ordre', p.ordre, 'rg', i,
               'poids', w,
               'moyenne', case when coalesce((c->>'nb_evaluations')::int, 0) > 0 then e->'moyenne' end))
        from jsonb_array_elements(c->'eleves') e), '[]'::jsonb);
  end loop;

  with
  x as (select * from jsonb_to_recordset(v_rows)
          as t(eleve_id uuid, prenom text, nom text, matricule text, periode_id uuid,
               libelle text, ordre int, rg int, poids numeric, moyenne numeric)),
  an as (
    select x.eleve_id, max(x.prenom) as prenom, max(x.nom) as nom, max(x.matricule) as matricule,
           round(sum(x.moyenne * x.poids) filter (where x.moyenne is not null)
                 / nullif(sum(x.poids) filter (where x.moyenne is not null), 0), 2) as moy,
           jsonb_agg(jsonb_build_object('periode_id', x.periode_id, 'libelle', x.libelle, 'moyenne', x.moyenne)
                     order by x.rg) as recap
      from x group by x.eleve_id),
  rk as (
    select an.*,
           case when an.moy is null then null else rank() over (order by an.moy desc nulls last) end as rang,
           case when an.moy is null then false else count(*) over (partition by an.moy) > 1 end as ex_aequo
      from an)
  select jsonb_build_object(
           'periodes', v_per,
           'eleves', coalesce((select jsonb_agg(jsonb_build_object(
                         'eleve_id', rk.eleve_id, 'prenom', rk.prenom, 'nom', rk.nom, 'matricule', rk.matricule,
                         'moyenne', rk.moy, 'rang', rk.rang, 'ex_aequo', rk.ex_aequo,
                         'mention', _mention(rk.moy, v_cfg), 'recap', rk.recap)
                       order by rk.moy desc nulls last, rk.nom, rk.prenom) from rk), '[]'::jsonb))
    into v_res;
  return v_res;
end $fn$;
revoke execute on function public._calcul_annuel(uuid) from public, anon, authenticated;

-- --- 4. Qui peut voir les résultats d'une classe (règle de la 237) -----------
create or replace function public._peut_voir_resultats(p_classe uuid)
returns boolean language sql stable security definer set search_path = public as $fn$
  select est_super_admin()
      or exists (select 1 from classes c where c.id = p_classe and c.ecole_id = ecole_courante()
                   and (a_acces('p_toutes_classes') or (a_acces('notes_bulletins') and enseigne_classe(p_classe)))
                   and (classes_autorisees() is null or p_classe = any(classes_autorisees())));
$fn$;
revoke execute on function public._peut_voir_resultats(uuid) from public, anon, authenticated;

--  La période est-elle la dernière de l'année de la classe ?
create or replace function public._derniere_periode(p_classe uuid, p_periode uuid)
returns boolean language sql stable security definer set search_path = public as $fn$
  select p_periode = (select pe.id from periodes pe join classes c on c.annee_id = pe.annee_id and c.ecole_id = pe.ecole_id
                       where c.id = p_classe order by pe.ordre desc, pe.libelle desc limit 1);
$fn$;
revoke execute on function public._derniere_periode(uuid, uuid) from public, anon, authenticated;

-- --- 5. Le calcul d'une période, avec l'année à la dernière période ---------
create or replace function public.calculer_bulletins(p_classe uuid, p_periode uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare v_ecole uuid; v_calc jsonb; v_an jsonb;
begin
  select c.ecole_id into v_ecole from classes c where c.id = p_classe;
  if v_ecole is null then raise exception 'Classe introuvable.'; end if;
  if not _peut_voir_resultats(p_classe) then
    raise exception 'Accès refusé aux bulletins de cette classe.';
  end if;
  if not exists (select 1 from periodes p where p.id = p_periode and p.ecole_id = v_ecole) then
    raise exception 'Période introuvable.';
  end if;
  v_calc := _calcul_bulletins(p_classe, p_periode);
  if not _derniere_periode(p_classe, p_periode) then
    return v_calc || jsonb_build_object('derniere_periode', false);
  end if;

  --  Dernière période : chaque élève reçoit son récapitulatif de l'année.
  v_an := _calcul_annuel(p_classe);
  return v_calc || jsonb_build_object(
    'derniere_periode', true,
    'periodes_annee', v_an->'periodes',
    'eleves', coalesce((
      select jsonb_agg(e || jsonb_build_object('annuel', (
               select jsonb_build_object('moyenne', a->'moyenne', 'rang', a->'rang', 'ex_aequo', a->'ex_aequo',
                                         'mention', a->'mention', 'recap', a->'recap')
                 from jsonb_array_elements(v_an->'eleves') a where a->>'eleve_id' = e->>'eleve_id'))
             order by o)
        from jsonb_array_elements(v_calc->'eleves') with ordinality as t(e, o)), '[]'::jsonb));
end $fn$;
revoke execute on function public.calculer_bulletins(uuid, uuid) from public, anon;
grant execute on function public.calculer_bulletins(uuid, uuid) to authenticated;

--  L'année entière d'une classe (écran Classement → « Année entière »).
create or replace function public.calculer_annuel(p_classe uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
begin
  if not exists (select 1 from classes c where c.id = p_classe) then raise exception 'Classe introuvable.'; end if;
  if not _peut_voir_resultats(p_classe) then
    raise exception 'Accès refusé aux bulletins de cette classe.';
  end if;
  return _calcul_annuel(p_classe);
end $fn$;
revoke execute on function public.calculer_annuel(uuid) from public, anon;
grant execute on function public.calculer_annuel(uuid) to authenticated;

-- --- 6. L'enregistrement : distinction + récapitulatif de l'année -----------
--  Même signature que la 235/237. Clé absente du paquet = valeur gardée.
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
  perform set_config('gesschool.bulletin_calcule', 'oui', true);

  for x in select * from jsonb_array_elements(p_bulletins) loop
    select e into r from jsonb_array_elements(v_calc->'eleves') e where e->>'eleve_id' = x->>'eleve_id';
    if r is null then
      raise exception 'Cet élève n''est pas (ou plus) inscrit dans la classe : pas de bulletin.';
    end if;

    insert into bulletins (ecole_id, eleve_id, classe_id, periode_id,
                           moyenne_generale, rang, effectif, mention,
                           moyenne_annuelle, rang_annuel, recap_annuel,
                           appreciation_generale, decision, distinction, genere_le)
    values (v_ecole, (r->>'eleve_id')::uuid, p_classe, p_periode,
            (r->>'moyenne')::numeric, (r->>'rang')::int, (v_calc->>'effectif')::int, r->>'mention',
            (r->'annuel'->>'moyenne')::numeric, (r->'annuel'->>'rang')::int,
            case when r ? 'annuel' and r->'annuel' <> 'null'::jsonb
                 then jsonb_build_object('mention', r->'annuel'->'mention', 'ex_aequo', r->'annuel'->'ex_aequo',
                                         'periodes', r->'annuel'->'recap') end,
            nullif(x->>'appreciation_generale', ''), nullif(x->>'decision', ''), nullif(x->>'distinction', ''), now())
    on conflict (eleve_id, periode_id) do update set
      classe_id        = excluded.classe_id,
      moyenne_generale = excluded.moyenne_generale,
      rang             = excluded.rang,
      effectif         = excluded.effectif,
      mention          = excluded.mention,
      moyenne_annuelle = excluded.moyenne_annuelle,
      rang_annuel      = excluded.rang_annuel,
      recap_annuel     = excluded.recap_annuel,
      genere_le        = excluded.genere_le,
      appreciation_generale = case when x ? 'appreciation_generale'
                                   then excluded.appreciation_generale
                                   else bulletins.appreciation_generale end,
      decision              = case when x ? 'decision'
                                   then excluded.decision
                                   else bulletins.decision end,
      distinction           = case when x ? 'distinction'
                                   then excluded.distinction
                                   else bulletins.distinction end
    returning id into v_id;

    select coalesce(jsonb_object_agg(bl.matiere_id::text, bl.appreciation), '{}'::jsonb)
      into v_anciennes
      from bulletin_lignes bl
     where bl.bulletin_id = v_id and bl.appreciation is not null;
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

-- --- 7. Garde-fous (237, 236) étendus aux nouvelles colonnes ----------------
create or replace function public._resultats_bulletin_calcules()
returns trigger language plpgsql set search_path = public as $fn$
begin
  if current_user not in ('authenticated', 'anon')
     or coalesce(current_setting('gesschool.bulletin_calcule', true), '') = 'oui' then
    return new;
  end if;
  if tg_op = 'INSERT'
     or (new.moyenne_generale, new.rang, new.effectif, new.mention, new.classe_id, new.periode_id, new.eleve_id,
         new.moyenne_annuelle, new.rang_annuel, new.recap_annuel)
        is distinct from
        (old.moyenne_generale, old.rang, old.effectif, old.mention, old.classe_id, old.periode_id, old.eleve_id,
         old.moyenne_annuelle, old.rang_annuel, old.recap_annuel) then
    raise exception 'La moyenne, le rang et la mention d''un bulletin sont calculés par GesSchool à partir des notes : ils ne se saisissent pas. Utilisez « Enregistrer les bulletins ».'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end $fn$;
revoke execute on function public._resultats_bulletin_calcules() from public, anon, authenticated;

create or replace function public._figer_bulletin()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  --  Seul un bulletin qui RESTE arrêté est protégé : le passage en
  --  brouillon (rouvrir) et l'avancée du circuit ne touchent que `statut`.
  if old.statut is distinct from 'brouillon' and new.statut is distinct from 'brouillon'
     and (new.moyenne_generale, new.rang, new.effectif, new.mention,
          new.appreciation_generale, new.decision, new.distinction,
          new.moyenne_annuelle, new.rang_annuel, new.recap_annuel,
          new.classe_id, new.eleve_id, new.periode_id)
         is distinct from
         (old.moyenne_generale, old.rang, old.effectif, old.mention,
          old.appreciation_generale, old.decision, old.distinction,
          old.moyenne_annuelle, old.rang_annuel, old.recap_annuel,
          old.classe_id, old.eleve_id, old.periode_id)
  then
    raise exception 'Ce bulletin est validé : il ne se modifie plus. La direction doit d''abord le rouvrir (« Rouvrir pour correction »), puis le valider à nouveau.'
      using errcode = 'check_violation';
  end if;
  return new;
end $fn$;

-- --- 8. Clôture des périodes -------------------------------------------------
--  Date et auteur tenus par la base ; le journal (trg_journaliser_acte)
--  garde la trace de chaque clôture et réouverture.
create or replace function public._tracer_cloture_periode()
returns trigger language plpgsql set search_path = public as $fn$
begin
  if new.cloturee is distinct from old.cloturee then
    new.cloturee_le  := case when new.cloturee then now() end;
    new.cloturee_par := case when new.cloturee then auth.uid() end;
  else
    new.cloturee_le := old.cloturee_le; new.cloturee_par := old.cloturee_par;
  end if;
  return new;
end $fn$;
revoke execute on function public._tracer_cloture_periode() from public, anon, authenticated;

drop trigger if exists trg_tracer_cloture_periode on periodes;
create trigger trg_tracer_cloture_periode
  before update on periodes
  for each row execute function public._tracer_cloture_periode();

drop trigger if exists trg_audit_periodes on periodes;
create trigger trg_audit_periodes
  after update or delete on periodes
  for each row execute function public.trg_journaliser_acte();

--  Plus rien ne s'écrit dans une période clôturée (notes et évaluations).
--  L'éditeur SQL du propriétaire reste libre ; un effacement en cascade
--  (élève supprimé) aussi.
create or replace function public._periode_ouverte()
returns trigger language plpgsql security definer set search_path = public as $fn$
declare v_per uuid; v_lib text; v_ids uuid[] := '{}';
begin
  if current_user not in ('authenticated', 'anon') then return coalesce(new, old); end if;
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then return old; end if;

  --  Les périodes touchées (avant ET après, pour un déplacement).
  if tg_table_name = 'evaluations' then
    if tg_op <> 'INSERT' then v_ids := v_ids || old.periode_id; end if;
    if tg_op <> 'DELETE' then v_ids := v_ids || new.periode_id; end if;
  else
    if tg_op <> 'INSERT' then
      v_ids := v_ids || (select v.periode_id from evaluations v where v.id = old.evaluation_id);
    end if;
    if tg_op <> 'DELETE' then
      v_ids := v_ids || (select v.periode_id from evaluations v where v.id = new.evaluation_id);
    end if;
  end if;

  for v_per in select distinct x from unnest(v_ids) as x where x is not null
  loop
    select p.libelle into v_lib from periodes p where p.id = v_per and p.cloturee;
    if v_lib is not null then
      raise exception 'La période « % » est clôturée : ses notes et ses évaluations ne se modifient plus. La direction peut la rouvrir (Bulletins → Rouvrir la période).', v_lib
        using errcode = 'check_violation';
    end if;
  end loop;
  return coalesce(new, old);
end $fn$;
revoke execute on function public._periode_ouverte() from public, anon, authenticated;

drop trigger if exists trg_periode_ouverte on notes;
create trigger trg_periode_ouverte
  before insert or update or delete on notes
  for each row execute function public._periode_ouverte();

drop trigger if exists trg_periode_ouverte on evaluations;
create trigger trg_periode_ouverte
  before insert or update or delete on evaluations
  for each row execute function public._periode_ouverte();

-- --- 9. Le bulletin complet côté parent ------------------------------------
--  Le type de retour change : la fonction est recréée (mêmes droits).
drop function if exists public.enfant_bulletins(uuid);
create function public.enfant_bulletins(p_eleve uuid)
returns table(id uuid, periode text, ordre integer, moyenne numeric, rang integer, effectif integer, mention text,
              ecole text, sigle text, classe text, eleve_prenom text, eleve_nom text, matricule text, annee text,
              logo text, affiche_absences boolean, absences bigint, absences_justifiees bigint, bareme numeric,
              appreciation text, decision text, distinction text,
              moyenne_annuelle numeric, rang_annuel integer, recap_annuel jsonb)
language plpgsql security definer set search_path = public as $fn$
begin
  if not public._parent_possede(p_eleve) then raise exception 'Accès refusé.'; end if;
  if not public._acces_notes_autorise(p_eleve) then return; end if;

  update bulletins b set consulte_le = now()
   where b.eleve_id = p_eleve and b.statut = 'publie' and b.consulte_le is null;

  return query
    select b.id, p.libelle, p.ordre, b.moyenne_generale, b.rang, b.effectif, b.mention,
           ec.nom, ec.sigle, c.libelle, e.prenom, e.nom, e.matricule, an.libelle,
           ec.logo_url,
           public.bulletin_affiche_absences(b.classe_id),
           ab.absences, ab.justifiees,
           coalesce((select case when (pa.valeur->>'bareme') ~ '^[0-9]+(\.[0-9]+)?$'
                                 then (pa.valeur->>'bareme')::numeric end
                       from parametres pa
                      where pa.ecole_id = b.ecole_id and pa.cle = 'notation'
                      limit 1), 20),
           --  Ce que l'école a choisi d'afficher (Paramètres → Notation).
           case when coalesce(nt.valeur->>'afficher_appreciations', 'true') <> 'false' then b.appreciation_generale end,
           case when coalesce(nt.valeur->>'afficher_decision', 'true') <> 'false' then b.decision end,
           b.distinction,
           b.moyenne_annuelle,
           case when coalesce(nt.valeur->>'afficher_rang', 'true') <> 'false' then b.rang_annuel end,
           b.recap_annuel
    from bulletins b
    join periodes p on p.id = b.periode_id
    join eleves e on e.id = b.eleve_id
    left join classes c on c.id = b.classe_id
    left join ecoles ec on ec.id = b.ecole_id
    left join annees_scolaires an on an.id = p.annee_id
    left join parametres nt on nt.ecole_id = b.ecole_id and nt.cle = 'notation'
    left join lateral public.absences_periode(b.eleve_id, b.periode_id) ab on true
    where b.eleve_id = p_eleve
      and b.statut = 'publie'
    order by p.ordre;
end $fn$;
revoke execute on function public.enfant_bulletins(uuid) from public, anon;
grant execute on function public.enfant_bulletins(uuid) to authenticated;

notify pgrst, 'reload schema';

-- =====================================================================
--  ESSAI : supabase/tests/essai_239.sql (tout est annulé en fin d'essai).
--
--  ANNULATION
--  drop trigger if exists trg_periode_ouverte on notes;
--  drop trigger if exists trg_periode_ouverte on evaluations;
--  drop trigger if exists trg_tracer_cloture_periode on periodes;
--  drop trigger if exists trg_audit_periodes on periodes;
--  drop function if exists public._periode_ouverte();
--  drop function if exists public._tracer_cloture_periode();
--  drop function if exists public.calculer_annuel(uuid);
--  drop function if exists public._calcul_annuel(uuid);
--  -- puis rejouer _calcul_bulletins, calculer_bulletins, enregistrer_bulletins,
--  -- _resultats_bulletin_calcules de la 237, _figer_bulletin de la 236 et
--  -- enfant_bulletins de la 208 ; les colonnes ajoutées peuvent rester.
--  (L'application v2.323.0 lit ces colonnes : revenir aussi à v2.322.0.)
-- =====================================================================
