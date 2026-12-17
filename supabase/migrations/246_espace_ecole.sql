-- =====================================================================
--  246 — Un espace par école, reconnu par son adresse
--  (demande de Tut'Tank du 16/12/2026 : icône = logo de l'école, page de
--  connexion blanche « Tut'Tank espace parents »).
--
--  UNE SEULE APPLI, UNE SEULE MISE EN LIGNE. L'école est reconnue par le
--  début de l'adresse : tuttank.gesprosn.org → sous_domaine « tuttank ».
--  Ajouter une école = renseigner sa fiche dans la console super-admin,
--  puis ajouter l'adresse chez Netlify et dans Cloudflare. Aucun code.
--
--  • `ecoles.sous_domaine` : unique, minuscules, chiffres et tirets.
--  • `ecoles.nom_espace`   : le nom court affiché (« Tut'Tank ») sous
--    l'icône du téléphone et sur la page de connexion. Vide = sigle ou nom.
--  • `ecoles.icone_url`    : l'icône carrée 512 px, fabriquée par la
--    console à partir du logo (logo centré sur fond blanc).
--  • `marque_espace(sous_domaine)` : lisible SANS COMPTE (page de connexion,
--    fichier manifeste). Ne rend que ce qui s'affiche déjà publiquement :
--    nom, logo, icône, couleurs. Rien d'autre.
--  • `admin_espace_ecole` / `admin_definir_espace` : super-administrateur.
--
--  ANNULATION : en fin de fichier.
-- =====================================================================

alter table ecoles add column if not exists sous_domaine text;
alter table ecoles add column if not exists nom_espace text;
alter table ecoles add column if not exists icone_url text;

do $c$ begin
  if not exists (select 1 from pg_constraint where conname = 'ecoles_sous_domaine_format') then
    alter table ecoles add constraint ecoles_sous_domaine_format
      check (sous_domaine is null or (sous_domaine ~ '^[a-z0-9]([a-z0-9-]{0,28}[a-z0-9])?$'
             and sous_domaine not in ('gesschool', 'www', 'app', 'api', 'demo', 'admin', 'mail', 'site')));
  end if;
end $c$;
create unique index if not exists ecoles_sous_domaine_unique on ecoles (sous_domaine) where sous_domaine is not null;

comment on column ecoles.sous_domaine is 'Adresse propre : <sous_domaine>.gesprosn.org (mig. 246).';
comment on column ecoles.nom_espace is 'Nom court de l''espace (icône, page de connexion). Vide = sigle ou nom (mig. 246).';
comment on column ecoles.icone_url is 'Icône carrée 512 px de l''appli installée, faite par la console (mig. 246).';

-- --- Lecture publique de la marque -----------------------------------------
create or replace function public.marque_espace(p_sous_domaine text)
returns jsonb language sql stable security definer set search_path = public as $fn$
  select jsonb_build_object(
           'sous_domaine', e.sous_domaine,
           'nom', coalesce(nullif(trim(e.nom_espace), ''), nullif(trim(e.sigle), ''), e.nom),
           'logo_url', e.logo_url,
           'icone_url', coalesce(e.icone_url, e.logo_url),
           'couleur_primaire', e.couleur_primaire,
           'couleur_secondaire', e.couleur_secondaire)
    from ecoles e
   where e.sous_domaine = lower(trim(p_sous_domaine))
   limit 1
$fn$;
revoke execute on function public.marque_espace(text) from public;
grant execute on function public.marque_espace(text) to anon, authenticated;

-- --- Console super-admin ---------------------------------------------------
create or replace function public.admin_espace_ecole(p_ecole uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare r jsonb;
begin
  if not est_super_admin() then raise exception 'Réservé au super-administrateur.'; end if;
  select jsonb_build_object('sous_domaine', e.sous_domaine, 'nom_espace', e.nom_espace,
                            'icone_url', e.icone_url, 'logo_url', e.logo_url,
                            'nom', e.nom, 'sigle', e.sigle)
    into r from ecoles e where e.id = p_ecole;
  if r is null then raise exception 'École introuvable.'; end if;
  return r;
end $fn$;
revoke execute on function public.admin_espace_ecole(uuid) from public, anon;
grant execute on function public.admin_espace_ecole(uuid) to authenticated;

create or replace function public.admin_definir_espace(p_ecole uuid, p_sous_domaine text, p_nom_espace text, p_icone_url text)
returns void language plpgsql security definer set search_path = public as $fn$
declare v_sd text := nullif(lower(trim(p_sous_domaine)), '');
begin
  if not est_super_admin() then raise exception 'Réservé au super-administrateur.'; end if;
  if v_sd is not null and exists (select 1 from ecoles where sous_domaine = v_sd and id <> p_ecole) then
    raise exception 'Cette adresse est déjà prise par une autre école.';
  end if;
  update ecoles
     set sous_domaine = v_sd,
         nom_espace = nullif(trim(p_nom_espace), ''),
         icone_url = nullif(trim(p_icone_url), '')
   where id = p_ecole;
  if not found then raise exception 'École introuvable.'; end if;
exception when check_violation then
  raise exception 'Adresse invalide : lettres minuscules, chiffres et tirets seulement (ex. tuttank).';
end $fn$;
revoke execute on function public.admin_definir_espace(uuid, text, text, text) from public, anon;
grant execute on function public.admin_definir_espace(uuid, text, text, text) to authenticated;

notify pgrst, 'reload schema';

-- =====================================================================
--  ANNULATION :
--    drop function if exists public.admin_definir_espace(uuid, text, text, text);
--    drop function if exists public.admin_espace_ecole(uuid);
--    drop function if exists public.marque_espace(text);
--    drop index if exists ecoles_sous_domaine_unique;
--    alter table ecoles drop constraint if exists ecoles_sous_domaine_format;
--    alter table ecoles drop column if exists icone_url,
--      drop column if exists nom_espace, drop column if exists sous_domaine;
-- =====================================================================
