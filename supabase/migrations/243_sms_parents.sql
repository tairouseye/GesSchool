-- =====================================================================
--  243 — SMS automatiques aux parents, préparés SANS fournisseur
--  (étape 7 de l'audit de l'espace École, lot 7.2, P2-14 — 04/12/2026)
--
--  Décisions de l'école (04/12/2026) :
--    • TOUS les parents dont le numéro est connu (pas seulement ceux sans
--      l'application) ;
--    • trois événements : ABSENCE à l'appel, RELANCE d'impayé, BULLETIN
--      publié (pas les retards) ;
--    • aucun fournisseur pour l'instant : les SMS sont PRÉPARÉS et rangés
--      dans une file (`sms_envois`, statut « en_attente »). Rien n'est
--      envoyé. Le jour où un fournisseur est choisi, un envoyeur (fonction
--      serveur) videra la file — les secrets du fournisseur iront dans les
--      secrets Supabase, jamais dans le code.
--
--  RÉGLAGE PAR ÉCOLE : `parametres` (clé « sms »), modifiable par le
--  promoteur seulement (un SMS coûte de l'argent) :
--    { actif: false, absence: true, relance: true, bulletin: true, signature: "<sigle>" }
--  Éteint par défaut : rien ne se prépare tant que l'école ne l'a pas allumé.
--
--  REFUS DU PARENT : `tuteurs.sms_refuse` — le parent le coche lui-même dans
--  son espace (Mon compte) ; la file ne lui prépare plus rien.
--
--  TEXTES : courts (un SMS = 160 caractères), sans montant de moyenne
--  (un SMS se lit par-dessus l'épaule), et sans les caractères qui font
--  passer un SMS en « Unicode » (70 caractères seulement) : ê, ô, ç…
--
--  Prérequis : 213 (relances), 236 (bulletin publié), 241 (moment).
--  ANNULATION : en fin de fichier.
-- =====================================================================

-- --- 1. Le refus du parent ------------------------------------------------------
alter table tuteurs add column if not exists sms_refuse boolean not null default false;

-- --- 2. La file des SMS ------------------------------------------------------------
create table if not exists public.sms_envois (
  id          uuid primary key default gen_random_uuid(),
  ecole_id    uuid not null references ecoles(id) on delete cascade,
  tuteur_id   uuid references tuteurs(id) on delete set null,
  eleve_id    uuid references eleves(id) on delete cascade,
  telephone   text not null,
  message     text not null,
  evenement   text not null check (evenement in ('absence', 'relance', 'bulletin')),
  source_id   uuid not null,                       -- l'absence, la relance ou le bulletin
  statut      text not null default 'en_attente' check (statut in ('en_attente', 'envoye', 'echec', 'annule')),
  erreur      text,
  reference   text,                                -- identifiant rendu par le fournisseur
  cree_le     timestamptz not null default now(),
  envoye_le   timestamptz
);
--  Jamais deux fois le même SMS au même parent pour le même événement.
create unique index if not exists sms_envois_unique on sms_envois (evenement, source_id, tuteur_id);
create index if not exists sms_envois_ecole_cree on sms_envois (ecole_id, cree_le desc);
create index if not exists sms_envois_attente on sms_envois (statut) where statut = 'en_attente';
create index if not exists sms_envois_eleve_id_idx on sms_envois (eleve_id);
create index if not exists sms_envois_tuteur_id_idx on sms_envois (tuteur_id);

alter table sms_envois enable row level security;
--  Lecture : le promoteur et la direction de l'école. Aucune écriture par
--  l'API : la file ne se remplit que par les déclencheurs ci-dessous, et ne
--  se videra que par l'envoyeur (clé de service).
drop policy if exists sms_envois_lecture on sms_envois;
create policy sms_envois_lecture on sms_envois for select
  using ((select est_super_admin()) or (ecole_id = (select ecole_courante()) and ((select est_gestion()) or (select a_role('direction')))));

-- --- 3. Les outils -------------------------------------------------------------------
--  Réglage de l'école, défauts compris (éteint).
create or replace function public._sms_config(p_ecole uuid)
returns jsonb language sql stable security definer set search_path = public as $fn$
  select jsonb_build_object('actif', false, 'absence', true, 'relance', true, 'bulletin', true,
                            'signature', coalesce(nullif(e.sigle, ''), e.nom))
         || coalesce((select p.valeur from parametres p where p.ecole_id = p_ecole and p.cle = 'sms'), '{}'::jsonb)
    from ecoles e where e.id = p_ecole;
$fn$;
revoke execute on function public._sms_config(uuid) from public, anon, authenticated;

--  Numéro au format international (+221…), ou null s'il est illisible.
--    « 77 123 45 67 », « 771234567 » → +221771234567 ; « 00221… », « 221… » → +221… ;
--    « +33… » (parent à l'étranger) gardé tel quel.
create or replace function public._sms_numero(p_tel text)
returns text language sql immutable set search_path = public as $fn$
  select case
    when d is null or d = '' then null
    when p_tel ~ '^\s*\+' and length(d) between 8 and 15 then '+' || d
    when d ~ '^00\d{8,13}$' then '+' || substr(d, 3)
    when d ~ '^221\d{9}$' then '+' || d
    when d ~ '^[37]\d{8}$' then '+221' || d
    else null end
  from (select regexp_replace(coalesce(p_tel, ''), '\D', '', 'g') as d) x;
$fn$;
revoke execute on function public._sms_numero(text) from public, anon, authenticated;

--  Texte « GSM » : remplace ce qui ferait passer le SMS en Unicode.
create or replace function public._sms_texte(p_texte text)
returns text language sql immutable set search_path = public as $fn$
  select left(regexp_replace(
           translate(replace(replace(p_texte, 'œ', 'oe'), 'Œ', 'OE'),
                     'êëâäîïôöûüçÊËÂÎÏÔÛÇ’‘«»–—…', 'eeaaiioouucEEAIIOUC''''""--.'),
           '\s+', ' ', 'g'), 300);
$fn$;
revoke execute on function public._sms_texte(text) from public, anon, authenticated;

--  Range un SMS pour chaque parent de l'élève (numéro lisible, pas de refus),
--  si l'école l'a allumé pour cet événement. `p_payeurs` : seulement les
--  responsables du paiement quand il y en a (relances).
create or replace function public._sms_enfiler(p_ecole uuid, p_eleve uuid, p_evenement text,
                                               p_source uuid, p_texte text, p_payeurs boolean default false)
returns int language plpgsql security definer set search_path = public as $fn$
declare v_cfg jsonb := _sms_config(p_ecole); n int;
begin
  if v_cfg is null or coalesce((v_cfg->>'actif')::boolean, false) is not true
     or coalesce((v_cfg->>p_evenement)::boolean, true) is not true then
    return 0;
  end if;
  insert into sms_envois (ecole_id, tuteur_id, eleve_id, telephone, message, evenement, source_id)
  select p_ecole, t.id, p_eleve, _sms_numero(t.telephone),
         _sms_texte(coalesce(nullif(v_cfg->>'signature', ''), 'Ecole') || ' : ' || p_texte),
         p_evenement, p_source
    from eleve_tuteurs et join tuteurs t on t.id = et.tuteur_id
   where et.eleve_id = p_eleve and not t.sms_refuse and _sms_numero(t.telephone) is not null
     and (not p_payeurs
          or et.responsable_paiement
          or not exists (select 1 from eleve_tuteurs x where x.eleve_id = p_eleve and x.responsable_paiement))
  on conflict (evenement, source_id, tuteur_id) do nothing;
  get diagnostics n = row_count;
  return n;
end $fn$;
revoke execute on function public._sms_enfiler(uuid, uuid, text, uuid, text, boolean) from public, anon, authenticated;

-- --- 4. Les trois événements ------------------------------------------------------
--  ABSENCE (pas les retards), au moment de l'appel.
create or replace function public._sms_absence()
returns trigger language plpgsql security definer set search_path = public as $fn$
declare v_prenom text; v_sexe text;
begin
  if new.type <> 'absence' then return null; end if;
  select e.prenom, upper(coalesce(e.sexe, '')) into v_prenom, v_sexe from eleves e where e.id = new.eleve_id;
  perform _sms_enfiler(new.ecole_id, new.eleve_id, 'absence', new.id,
    coalesce(v_prenom, 'Votre enfant') || case when v_sexe = 'F' then ' est absente ' else ' est absent ' end
      || case new.moment when 'matin' then 'ce matin' when 'apres_midi' then 'cet apres-midi' else 'aujourd''hui' end
      || ' (' || to_char(new.date_abs, 'DD/MM') || '). Merci de justifier l''absence aupres de l''ecole.');
  return null;
end $fn$;
revoke execute on function public._sms_absence() from public, anon, authenticated;
drop trigger if exists trg_sms_absence on absences;
create trigger trg_sms_absence after insert on absences
  for each row execute function public._sms_absence();

--  BULLETIN publié.
create or replace function public._sms_bulletin()
returns trigger language plpgsql security definer set search_path = public as $fn$
declare v_prenom text; v_periode text;
begin
  select e.prenom into v_prenom from eleves e where e.id = new.eleve_id;
  select p.libelle into v_periode from periodes p where p.id = new.periode_id;
  perform _sms_enfiler(new.ecole_id, new.eleve_id, 'bulletin', new.id,
    'le bulletin ' || coalesce('(' || v_periode || ') ', '') || 'de ' || coalesce(v_prenom, 'votre enfant')
      || ' est disponible. Consultez-le dans l''application ou a l''ecole.');
  return null;
end $fn$;
revoke execute on function public._sms_bulletin() from public, anon, authenticated;
drop trigger if exists trg_sms_bulletin on bulletins;
create trigger trg_sms_bulletin after update of statut on bulletins
  for each row when (new.statut = 'publie' and old.statut is distinct from 'publie')
  execute function public._sms_bulletin();

--  RELANCE d'impayé envoyée (automatique ou manuelle), aux responsables du paiement.
create or replace function public._sms_relance()
returns trigger language plpgsql security definer set search_path = public as $fn$
declare v_prenom text; v_devise text;
begin
  if new.statut is distinct from 'envoye' or new.eleve_id is null then return null; end if;
  select e.prenom into v_prenom from eleves e where e.id = new.eleve_id;
  select coalesce(nullif(ec.devise, ''), 'FCFA') into v_devise from ecoles ec where ec.id = new.ecole_id;
  perform _sms_enfiler(new.ecole_id, new.eleve_id, 'relance', new.id,
    'rappel, ' || coalesce(replace(to_char(new.montant_du, 'FM999,999,999'), ',', ' ') || ' ' || v_devise || ' restent',
                           'un montant reste') || ' a regler pour la scolarite de ' || coalesce(v_prenom, 'votre enfant')
      || '. Merci.', true);
  return null;
end $fn$;
revoke execute on function public._sms_relance() from public, anon, authenticated;
drop trigger if exists trg_sms_relance on relances;
create trigger trg_sms_relance after insert on relances
  for each row execute function public._sms_relance();

--  Une relance ANNULÉE avant l'envoi : son SMS ne part pas.
create or replace function public._sms_relance_annulee()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  update sms_envois set statut = 'annule'
   where evenement = 'relance' and source_id = new.id and statut = 'en_attente';
  return null;
end $fn$;
revoke execute on function public._sms_relance_annulee() from public, anon, authenticated;
drop trigger if exists trg_sms_relance_annulee on relances;
create trigger trg_sms_relance_annulee after update of annulee_le on relances
  for each row when (new.annulee_le is not null and old.annulee_le is null)
  execute function public._sms_relance_annulee();

--  Une absence SUPPRIMÉE (appel corrigé : l'enfant était là) avant l'envoi :
--  son SMS ne part pas.
create or replace function public._sms_absence_retiree()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  update sms_envois set statut = 'annule'
   where evenement = 'absence' and source_id = old.id and statut = 'en_attente';
  return null;
end $fn$;
revoke execute on function public._sms_absence_retiree() from public, anon, authenticated;
drop trigger if exists trg_sms_absence_retiree on absences;
create trigger trg_sms_absence_retiree after delete or update of type on absences
  for each row when (old.type = 'absence')
  execute function public._sms_absence_retiree();

-- --- 5. Le choix du parent -------------------------------------------------------
--  Lire et changer SON choix (toutes ses fiches de parent, toutes écoles).
create or replace function public.mon_choix_sms()
returns boolean language sql stable security definer set search_path = public as $fn$
  select not coalesce(bool_or(t.sms_refuse), false) from tuteurs t where t.profil_id = auth.uid();
$fn$;
revoke execute on function public.mon_choix_sms() from public, anon;
grant execute on function public.mon_choix_sms() to authenticated;

create or replace function public.choisir_sms(p_recevoir boolean)
returns void language plpgsql security definer set search_path = public as $fn$
begin
  if auth.uid() is null then raise exception 'Non authentifié.'; end if;
  update tuteurs set sms_refuse = not coalesce(p_recevoir, true) where profil_id = auth.uid();
end $fn$;
revoke execute on function public.choisir_sms(boolean) from public, anon;
grant execute on function public.choisir_sms(boolean) to authenticated;

--  Le réglage « sms » s'écrit par le promoteur (règle existante : est_gestion).
--  La nouvelle table, en lecture seule pour la démo (convention depuis la 216).
select public.demo_proteger_tables();

notify pgrst, 'reload schema';

-- =====================================================================
--  ESSAI : supabase/tests/essai_243.sql (tout est annulé en fin d'essai).
--
--  ANNULATION
--  drop trigger if exists trg_sms_absence on absences;
--  drop trigger if exists trg_sms_absence_retiree on absences;
--  drop trigger if exists trg_sms_bulletin on bulletins;
--  drop trigger if exists trg_sms_relance on relances;
--  drop trigger if exists trg_sms_relance_annulee on relances;
--  drop function if exists public._sms_absence(), public._sms_absence_retiree(), public._sms_bulletin(),
--    public._sms_relance(), public._sms_relance_annulee(), public.mon_choix_sms(), public.choisir_sms(boolean),
--    public._sms_enfiler(uuid, uuid, text, uuid, text, boolean), public._sms_texte(text),
--    public._sms_numero(text), public._sms_config(uuid);
--  drop table if exists public.sms_envois;
--  alter table tuteurs drop column if exists sms_refuse;
-- =====================================================================
