-- =====================================================================
--  238 — Des emplois du temps fiables en 15 et 30 minutes (étape 3 de
--  l'audit de l'espace École)
--
--  1. UNE FIN APRÈS LE DÉBUT. Rien ne l'imposait, ni pour les cours ni pour
--     la grille horaire. Vérifié le 04/12/2026 : aucune ligne existante n'est
--     à l'envers.
--
--  2. UNE CLASSE N'A QU'UN COURS À LA FOIS — en PLAGES horaires, et non plus
--     à l'heure de début près (08:00–09:00 et 08:30–09:00 passaient).
--     Exception voulue : deux GROUPES différents d'une même classe (« G1 »,
--     « G2 », notés dans le champ salle) peuvent avoir cours en même temps.
--     Vérifié le 04/12/2026 : les 28 chevauchements existants (Tut'Tank) sont
--     tous de ce type ; aucun autre. La règle s'applique à toute écriture :
--     saisie, modification, génération (235) et import PDF (222).
--
--     ⚠️ Un enseignant ou une salle pris deux fois ne sont PAS refusés ici :
--     un regroupement de classes est possible (sport commun, étude surveillée).
--     L'écran les signale et demande confirmation ; le générateur ne les crée
--     jamais.
--
--  3. LES VOLUMES HORAIRES EN MINUTES. `heures` comptait des créneaux : 5
--     « heures » = 2 h 30 avec des créneaux de 30 min. Nouvelle colonne
--     `minutes_semaine`, reprise de l'existant (heures × 60) ; `heures` reste
--     pour les anciennes versions.
--
--  Prérequis : 049, 222, 235.
--  ANNULATION : en fin de fichier.
-- =====================================================================

-- --- 1. Une fin après le début --------------------------------------------
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'emplois_du_temps_fin_apres_debut') then
    alter table emplois_du_temps add constraint emplois_du_temps_fin_apres_debut check (heure_fin > heure_debut);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'creneaux_horaires_fin_apres_debut') then
    alter table creneaux_horaires add constraint creneaux_horaires_fin_apres_debut check (heure_fin > heure_debut);
  end if;
end $$;

-- --- 2. Une classe, un cours à la fois (sauf groupes différents) ----------
create or replace function public._verifier_chevauchement_classe()
returns trigger language plpgsql security definer set search_path = public as $fn$
declare v_autre record;
begin
  select t.heure_debut, t.heure_fin, coalesce(t.activite, m.libelle, 'un autre cours') as quoi
    into v_autre
    from emplois_du_temps t left join matieres m on m.id = t.matiere_id
   where t.classe_id = new.classe_id
     and t.jour = new.jour
     and t.id is distinct from new.id
     and t.heure_debut < new.heure_fin and new.heure_debut < t.heure_fin
     --  Deux groupes DIFFÉRENTS (G1 / G2) peuvent avoir cours en même temps.
     and not (coalesce(trim(t.salle), '') ~* '^G[0-9]+$'
              and coalesce(trim(new.salle), '') ~* '^G[0-9]+$'
              and upper(trim(t.salle)) <> upper(trim(new.salle)))
   limit 1;
  if found then
    raise exception 'Cette classe a déjà « % » de % à % ce jour-là : deux cours ne peuvent pas se chevaucher.',
      v_autre.quoi, to_char(v_autre.heure_debut, 'HH24:MI'), to_char(v_autre.heure_fin, 'HH24:MI')
      using errcode = 'exclusion_violation';
  end if;
  return new;
end $fn$;
revoke execute on function public._verifier_chevauchement_classe() from public, anon, authenticated;

drop trigger if exists trg_chevauchement_classe on emplois_du_temps;
create trigger trg_chevauchement_classe
  before insert or update of classe_id, jour, heure_debut, heure_fin, salle on emplois_du_temps
  for each row execute function public._verifier_chevauchement_classe();

-- --- 3. Volumes horaires en minutes -----------------------------------------
alter table volumes_horaires add column if not exists minutes_semaine int;
update volumes_horaires set minutes_semaine = heures * 60 where minutes_semaine is null;
alter table volumes_horaires alter column minutes_semaine set not null;
alter table volumes_horaires alter column minutes_semaine set default 60;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'volumes_horaires_minutes_chk') then
    alter table volumes_horaires add constraint volumes_horaires_minutes_chk check (minutes_semaine >= 0);
  end if;
end $$;
comment on column volumes_horaires.minutes_semaine is
  'Durée de cours par semaine, en minutes (étape 3, mig. 238). `heures` (créneaux) est conservé pour les anciennes versions.';

notify pgrst, 'reload schema';

-- =====================================================================
--  ESSAI : supabase/tests/essai_238.sql (tout est annulé en fin d'essai).
--
--  ANNULATION
--  drop trigger if exists trg_chevauchement_classe on emplois_du_temps;
--  drop function if exists public._verifier_chevauchement_classe();
--  alter table emplois_du_temps drop constraint if exists emplois_du_temps_fin_apres_debut;
--  alter table creneaux_horaires drop constraint if exists creneaux_horaires_fin_apres_debut;
--  alter table volumes_horaires drop constraint if exists volumes_horaires_minutes_chk;
--  alter table volumes_horaires drop column if exists minutes_semaine;
--  (L'application v2.322.0 lit `minutes_semaine` : revenir aussi à v2.321.0.)
-- =====================================================================
