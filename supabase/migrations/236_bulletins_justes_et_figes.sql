-- =====================================================================
--  236 — Des bulletins justes et figés (étape 2 de l'audit de l'espace École)
--
--  1. UNE NOTE NE DÉPASSE PLUS LE BARÈME. 25 sur 20 était accepté, à
--     l'écran comme en base : la moyenne de matière pouvait dépasser 20 et
--     fausser le rang de toute la classe. La base refuse désormais une note
--     négative ou supérieure au barème de son évaluation, et refuse de
--     baisser un barème sous une note déjà saisie.
--     Contrôlé avant application : aucune note existante n'est hors barème.
--
--  2. UN BULLETIN VALIDÉ NE SE MODIFIE PLUS. La 166 protégeait le seul
--     `statut` : moyenne, rang, appréciations, décision et lignes d'un
--     bulletin déjà arrêté — voire déjà lu par la famille — restaient
--     modifiables par l'enseignant de la classe. Désormais, dès « validé »,
--     le contenu est figé pour TOUT LE MONDE. Pour corriger : la direction
--     le rouvre (retour en brouillon, déjà inscrit au journal des actes par
--     `trg_audit_bulletins`), corrige, puis valide à nouveau.
--     Restent libres : la consultation par la famille (`consulte_le`), les
--     dates et auteurs du circuit, la date de génération.
--
--  3. LA FAMILLE EST PRÉVENUE À LA PUBLICATION. « Bulletin disponible »,
--     catégorie `bulletin` : l'alerte ouvre la rubrique Bulletins de
--     l'enfant. Aucune alerte rétroactive pour les bulletins déjà publiés.
--
--  Prérequis : 112 (_notifier_parents), 166, 235.
--  ANNULATION : en fin de fichier.
-- =====================================================================

-- --- 1. Note dans le barème ------------------------------------------------
create or replace function public._verifier_note_bareme()
returns trigger language plpgsql security definer set search_path = public as $fn$
declare v_bareme numeric;
begin
  if new.valeur is null then return new; end if;
  select e.bareme into v_bareme from evaluations e where e.id = new.evaluation_id;
  if new.valeur < 0 or (v_bareme is not null and new.valeur > v_bareme) then
    raise exception 'Note hors barème : % sur %. Une note va de 0 à %.',
      trim_scale(new.valeur)::text, trim_scale(v_bareme)::text, trim_scale(v_bareme)::text
      using errcode = 'check_violation';
  end if;
  return new;
end $fn$;
revoke execute on function public._verifier_note_bareme() from public, anon, authenticated;

drop trigger if exists trg_note_bareme on notes;
create trigger trg_note_bareme
  before insert or update of valeur, evaluation_id on notes
  for each row execute function public._verifier_note_bareme();

--  Baisser un barème sous une note déjà saisie rendrait cette note hors
--  barème sans que personne la touche.
create or replace function public._verifier_bareme_evaluation()
returns trigger language plpgsql security definer set search_path = public as $fn$
declare v_max numeric;
begin
  if new.bareme is null or new.bareme <= 0 then
    raise exception 'Le barème doit être supérieur à 0.' using errcode = 'check_violation';
  end if;
  if tg_op = 'UPDATE' and new.bareme < old.bareme then
    select max(n.valeur) into v_max from notes n where n.evaluation_id = new.id;
    if v_max is not null and v_max > new.bareme then
      raise exception 'Barème trop bas : une note de % est déjà saisie. Corrigez-la d''abord.',
        trim_scale(v_max)::text using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $fn$;
revoke execute on function public._verifier_bareme_evaluation() from public, anon, authenticated;

drop trigger if exists trg_bareme_evaluation on evaluations;
create trigger trg_bareme_evaluation
  before insert or update of bareme on evaluations
  for each row execute function public._verifier_bareme_evaluation();

-- --- 2. Bulletin figé dès « validé » --------------------------------------
create or replace function public._figer_bulletin()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  --  Seul un bulletin qui RESTE arrêté est protégé : le passage en
  --  brouillon (rouvrir) et l'avancée du circuit ne touchent que `statut`,
  --  gardé par la 166.
  if old.statut is distinct from 'brouillon' and new.statut is distinct from 'brouillon'
     and (new.moyenne_generale, new.rang, new.effectif, new.mention,
          new.appreciation_generale, new.decision, new.classe_id, new.eleve_id, new.periode_id)
         is distinct from
         (old.moyenne_generale, old.rang, old.effectif, old.mention,
          old.appreciation_generale, old.decision, old.classe_id, old.eleve_id, old.periode_id)
  then
    raise exception 'Ce bulletin est validé : il ne se modifie plus. La direction doit d''abord le rouvrir (« Rouvrir pour correction »), puis le valider à nouveau.'
      using errcode = 'check_violation';
  end if;
  return new;
end $fn$;
revoke execute on function public._figer_bulletin() from public, anon, authenticated;

drop trigger if exists trg_figer_bulletin on bulletins;
create trigger trg_figer_bulletin
  before update on bulletins
  for each row execute function public._figer_bulletin();

--  Les lignes (moyennes et appréciations par matière) suivent leur bulletin.
--  ⚠️ `pg_trigger_depth() > 1` : un effacement EN CASCADE (élève, classe ou
--  bulletin supprimés) passe par un déclencheur du système ; on le laisse
--  faire, sinon on ne pourrait plus supprimer un élève qui a un bulletin
--  validé. Un effacement direct, lui, est à la profondeur 1.
create or replace function public._figer_lignes_bulletin()
returns trigger language plpgsql security definer set search_path = public as $fn$
declare v_statut text; v_bulletin uuid;
begin
  if tg_op = 'DELETE' then
    if pg_trigger_depth() > 1 then return old; end if;
    v_bulletin := old.bulletin_id;
  else
    v_bulletin := new.bulletin_id;
  end if;
  select b.statut into v_statut from bulletins b where b.id = v_bulletin;
  if v_statut is not null and v_statut <> 'brouillon' then
    raise exception 'Ce bulletin est validé : ses matières et appréciations ne se modifient plus. La direction doit d''abord le rouvrir (« Rouvrir pour correction »).'
      using errcode = 'check_violation';
  end if;
  if tg_op = 'UPDATE' and old.bulletin_id is distinct from new.bulletin_id then
    select b.statut into v_statut from bulletins b where b.id = old.bulletin_id;
    if v_statut is not null and v_statut <> 'brouillon' then
      raise exception 'Ce bulletin est validé : ses lignes ne se déplacent pas.' using errcode = 'check_violation';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $fn$;
revoke execute on function public._figer_lignes_bulletin() from public, anon, authenticated;

drop trigger if exists trg_figer_lignes_bulletin on bulletin_lignes;
create trigger trg_figer_lignes_bulletin
  before insert or update or delete on bulletin_lignes
  for each row execute function public._figer_lignes_bulletin();

-- --- 3. « Bulletin disponible » à la publication --------------------------
create or replace function public.trg_notif_bulletin_publie()
returns trigger language plpgsql security definer set search_path = public as $fn$
declare v_periode text;
begin
  select p.libelle into v_periode from periodes p where p.id = new.periode_id;
  perform public._notifier_parents(new.eleve_id, new.ecole_id, 'Bulletin disponible',
    coalesce('Le bulletin du ' || v_periode || ' est disponible.', 'Un nouveau bulletin est disponible.'),
    'bulletin');
  return null;
end $fn$;
revoke execute on function public.trg_notif_bulletin_publie() from public, anon, authenticated;

drop trigger if exists trg_bulletin_publie_notif on bulletins;
create trigger trg_bulletin_publie_notif
  after update of statut on bulletins
  for each row
  when (new.statut = 'publie' and old.statut is distinct from 'publie')
  execute function public.trg_notif_bulletin_publie();

notify pgrst, 'reload schema';

-- =====================================================================
--  ESSAI : supabase/tests/essai_236.sql (tout est annulé en fin d'essai).
--
--  ANNULATION
--  drop trigger if exists trg_note_bareme on notes;
--  drop trigger if exists trg_bareme_evaluation on evaluations;
--  drop trigger if exists trg_figer_bulletin on bulletins;
--  drop trigger if exists trg_figer_lignes_bulletin on bulletin_lignes;
--  drop trigger if exists trg_bulletin_publie_notif on bulletins;
--  drop function if exists public._verifier_note_bareme();
--  drop function if exists public._verifier_bareme_evaluation();
--  drop function if exists public._figer_bulletin();
--  drop function if exists public._figer_lignes_bulletin();
--  drop function if exists public.trg_notif_bulletin_publie();
-- =====================================================================
