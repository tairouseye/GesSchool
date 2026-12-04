-- =====================================================================
--  241 — L'appel par demi-journée (étape 5 de l'audit de l'espace École,
--  lot 5.2, 04/12/2026)
--
--  🔴 AVANT : une seule feuille par classe et par jour. « Absent
--  l'après-midi » comptait comme une journée entière ; un retard le matin et
--  une absence l'après-midi ne pouvaient pas coexister (UX-13, P2-1).
--
--  DÉSORMAIS :
--   • `absences.moment` et `appels_valides.moment` : « journee » (comme
--     avant, valeur de toutes les lignes existantes), « matin » ou
--     « apres_midi ». Chaque moment a sa propre feuille ;
--   • le bulletin compte les absences en DEMI-JOURNÉES, l'unité habituelle :
--     une journée = 2, un matin ou un après-midi = 1. Les retards restent
--     comptés un par un ;
--   • l'alerte aux parents dit le moment (« ce matin », « cet après-midi ») ;
--   • l'espace parent reçoit le moment de chaque absence.
--
--  ⚠️ À METTRE EN LIGNE AVEC L'APPLICATION v2.324.0, sans attendre :
--  l'ancienne application valide l'appel sur (classe, date) ; après cette
--  migration, la contrainte porte sur (classe, date, moment) et l'ancienne
--  validation échouerait. Appliquer en dehors des heures d'appel.
--
--  Prérequis : 163, 208, 231.  ANNULATION : en fin de fichier.
-- =====================================================================

-- --- 1. Le moment -------------------------------------------------------------
alter table absences add column if not exists moment text not null default 'journee';
alter table absences drop constraint if exists absences_moment_check;
alter table absences add constraint absences_moment_check check (moment in ('journee', 'matin', 'apres_midi'));

alter table appels_valides add column if not exists moment text not null default 'journee';
alter table appels_valides drop constraint if exists appels_valides_moment_check;
alter table appels_valides add constraint appels_valides_moment_check check (moment in ('journee', 'matin', 'apres_midi'));

--  Une feuille par classe, par jour ET par moment.
alter table appels_valides drop constraint if exists appels_valides_classe_id_date_appel_key;
alter table appels_valides drop constraint if exists appels_valides_classe_date_moment_key;
alter table appels_valides add constraint appels_valides_classe_date_moment_key unique (classe_id, date_appel, moment);

-- --- 2. Le bulletin compte en demi-journées ------------------------------------
--  Même signature qu'avant (mig. 163) : seules les valeurs changent d'unité.
create or replace function public.absences_periode(p_eleve uuid, p_periode uuid)
returns table(absences bigint, justifiees bigint, retards bigint)
language sql stable security definer set search_path = public as $fn$
  select
    coalesce(sum(case when a.moment = 'journee' then 2 else 1 end) filter (where a.type = 'absence'), 0)::bigint,
    coalesce(sum(case when a.moment = 'journee' then 2 else 1 end) filter (where a.type = 'absence' and a.statut = 'justifie'), 0)::bigint,
    count(a.id) filter (where a.type = 'retard')
  from periodes p
  left join absences a
    on a.eleve_id = p_eleve
   and a.date_abs between p.date_debut and p.date_fin
  where p.id = p_periode
    and p.date_debut is not null
    and p.date_fin is not null
  group by p.id;
$fn$;

create or replace function public.absences_classe_periode(p_classe uuid, p_periode uuid)
returns table(eleve_id uuid, absences bigint, justifiees bigint, retards bigint)
language sql stable security definer set search_path = public as $fn$
  select i.eleve_id,
         coalesce(sum(case when a.moment = 'journee' then 2 else 1 end) filter (where a.type = 'absence'), 0)::bigint,
         coalesce(sum(case when a.moment = 'journee' then 2 else 1 end) filter (where a.type = 'absence' and a.statut = 'justifie'), 0)::bigint,
         count(a.id) filter (where a.type = 'retard')
    from periodes p
    join inscriptions i on i.classe_id = p_classe and i.annee_id = p.annee_id
    left join absences a
      on a.eleve_id = i.eleve_id
     and a.date_abs between p.date_debut and p.date_fin
   where p.id = p_periode
     and p.date_debut is not null
     and p.date_fin is not null
     and (est_super_admin()
          or (p.ecole_id = ecole_courante()
              and (a_acces('p_toutes_classes')
                   or enseigne_classe(p_classe))))
     and (classes_autorisees() is null or p_classe = any(classes_autorisees()))
   group by i.eleve_id;
$fn$;

-- --- 3. L'alerte aux parents dit le moment ---------------------------------
create or replace function public.trg_notif_absence()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  perform public._notifier_parents(new.eleve_id, new.ecole_id,
    case when new.type = 'retard' then 'Retard signalé' else 'Absence signalée' end,
    case new.moment when 'matin' then 'Le matin du ' when 'apres_midi' then 'L''après-midi du ' else 'Enregistré le ' end
      || to_char(new.date_abs, 'DD/MM/YYYY'), 'absence');
  return null;
end $fn$;

-- --- 4. L'espace parent reçoit le moment ------------------------------------
drop function if exists public.enfant_absences(uuid);
create function public.enfant_absences(p_eleve uuid)
returns table(id uuid, date_abs date, type text, statut text, motif text, justification text, moment text)
language plpgsql security definer set search_path = public as $fn$
begin
  if not public._parent_possede(p_eleve) then raise exception 'Accès refusé.'; end if;
  return query
    select a.id, a.date_abs, a.type::text, a.statut::text, a.motif, a.justification, a.moment
    from absences a where a.eleve_id = p_eleve order by a.date_abs desc, a.moment;
end $fn$;
revoke execute on function public.enfant_absences(uuid) from public, anon;
grant execute on function public.enfant_absences(uuid) to authenticated;

notify pgrst, 'reload schema';

-- =====================================================================
--  ESSAI : supabase/tests/essai_241.sql (tout est annulé en fin d'essai).
--
--  ANNULATION (seulement si aucune feuille matin/après-midi n'existe) :
--  alter table appels_valides drop constraint appels_valides_classe_date_moment_key;
--  alter table appels_valides add constraint appels_valides_classe_id_date_appel_key unique (classe_id, date_appel);
--  -- puis rejouer absences_periode et absences_classe_periode de la 163,
--  -- trg_notif_absence et enfant_absences d'avant ; les colonnes peuvent rester.
--  (L'application v2.324.0 écrit `moment` : revenir aussi à v2.323.0.)
-- =====================================================================
