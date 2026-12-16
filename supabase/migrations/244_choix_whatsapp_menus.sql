-- =====================================================================
--  244 — Questionnaire WhatsApp des parents + menu de la cantine semaine
--  par semaine (demandes de Tut'Tank du 16/12/2026, maquette
--  docs/maquette-tuttank.html validée).
--
--  1. CHOIX WHATSAPP : le parent coche ce qu'il souhaite recevoir de l'école
--     sur WhatsApp. C'est une ENQUÊTE : rien n'est envoyé automatiquement.
--     Les réponses sont rangées sur sa fiche (`tuteurs`), sur TOUTES ses
--     fiches s'il a des enfants dans plusieurs écoles (comme le choix SMS
--     de la 243). L'école (gestion, direction) lit les réponses de SES
--     parents seulement.
--
--  2. MENU : `enfant_cantine_menu` (041) ne donnait que la semaine en cours.
--     `enfant_menu_semaine(eleve, lundi)` donne n'importe quelle semaine,
--     à tout parent de l'élève (abonné à la cantine ou non).
--
--  Ne dépend pas de la 243. ANNULATION : en fin de fichier.
-- =====================================================================

-- --- 1. Les réponses, sur la fiche du parent -------------------------------------
alter table tuteurs add column if not exists whatsapp_numero     text;
alter table tuteurs add column if not exists whatsapp_sujets     text[] not null default '{}';
alter table tuteurs add column if not exists whatsapp_autre      text;
alter table tuteurs add column if not exists whatsapp_repondu_le timestamptz;

--  Les sujets proposés (même liste que src/lib/choixWhatsapp.js).
create or replace function public._whatsapp_sujets_valides()
returns text[] language sql immutable set search_path = public as $fn$
  select array['annonces', 'absences', 'notes', 'paiements', 'cantine', 'emploi', 'evenements'];
$fn$;
revoke execute on function public._whatsapp_sujets_valides() from public, anon, authenticated;

-- --- 2. Le parent : lire et enregistrer SES choix ----------------------------------
--  La réponse la plus récente ; à défaut, le numéro de sa fiche pour pré-remplir.
create or replace function public.mon_choix_whatsapp()
returns jsonb language sql stable security definer set search_path = public as $fn$
  select jsonb_build_object(
           'numero',     coalesce(t.whatsapp_numero, t.telephone),
           'sujets',     to_jsonb(t.whatsapp_sujets),
           'autre',      t.whatsapp_autre,
           'repondu_le', t.whatsapp_repondu_le)
    from tuteurs t
   where t.profil_id = auth.uid()
   order by t.whatsapp_repondu_le desc nulls last, t.created_at
   limit 1;
$fn$;
revoke execute on function public.mon_choix_whatsapp() from public, anon;
grant execute on function public.mon_choix_whatsapp() to authenticated;

create or replace function public.enregistrer_choix_whatsapp(p_numero text, p_sujets text[], p_autre text)
returns void language plpgsql security definer set search_path = public as $fn$
declare v_sujets text[]; n int;
begin
  if auth.uid() is null then raise exception 'Non authentifié.'; end if;
  --  Seuls les sujets connus sont gardés, sans doublon, dans l'ordre de la liste.
  select coalesce(array_agg(s order by array_position(_whatsapp_sujets_valides(), s)), '{}')
    into v_sujets
    from (select distinct unnest(coalesce(p_sujets, '{}')) as s) x
   where s = any(_whatsapp_sujets_valides());
  update tuteurs
     set whatsapp_numero     = left(nullif(trim(p_numero), ''), 30),
         whatsapp_sujets     = v_sujets,
         whatsapp_autre      = left(nullif(trim(p_autre), ''), 300),
         whatsapp_repondu_le = now()
   where profil_id = auth.uid();
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Aucune fiche parent n''est reliée à ce compte.'; end if;
end $fn$;
revoke execute on function public.enregistrer_choix_whatsapp(text, text[], text) from public, anon;
grant execute on function public.enregistrer_choix_whatsapp(text, text[], text) to authenticated;

-- --- 3. L'école : les réponses de SES parents --------------------------------------
--  Tous les parents qui ont un compte (ceux qui peuvent répondre), répondu ou
--  non : l'écran compte « X réponses sur Y ».
create or replace function public.choix_whatsapp_ecole()
returns table(tuteur_id uuid, prenom text, nom text, telephone text, whatsapp_numero text,
              sujets text[], autre text, repondu_le timestamptz, enfants text)
language plpgsql stable security definer set search_path = public as $fn$
declare v_ecole uuid := ecole_courante();
begin
  if not (est_super_admin() or (v_ecole is not null and (est_gestion() or a_role('direction')))) then
    raise exception 'Accès refusé.';
  end if;
  return query
    select t.id, t.prenom, t.nom, t.telephone, t.whatsapp_numero,
           t.whatsapp_sujets, t.whatsapp_autre, t.whatsapp_repondu_le,
           (select string_agg(e.prenom || ' ' || e.nom, ', ' order by e.prenom)
              from eleve_tuteurs et join eleves e on e.id = et.eleve_id
             where et.tuteur_id = t.id)
      from tuteurs t
     where t.ecole_id = v_ecole and t.profil_id is not null
     order by t.whatsapp_repondu_le desc nulls last, t.nom, t.prenom;
end $fn$;
revoke execute on function public.choix_whatsapp_ecole() from public, anon;
grant execute on function public.choix_whatsapp_ecole() to authenticated;

-- --- 4. Le menu d'une semaine, pour tout parent de l'élève --------------------------
--  `p_lundi` null = semaine en cours ; une autre date est ramenée à son lundi.
create or replace function public.enfant_menu_semaine(p_eleve uuid, p_lundi date default null)
returns table(jour int, plats text)
language plpgsql stable security definer set search_path = public as $fn$
declare v_ecole uuid; v_lundi date := coalesce(p_lundi, current_date);
begin
  if not public._parent_possede(p_eleve) then raise exception 'Accès refusé.'; end if;
  select ecole_id into v_ecole from eleves where id = p_eleve;
  v_lundi := v_lundi - ((extract(isodow from v_lundi))::int - 1);
  return query
    select m.jour, m.plats from cantine_menus m
     where m.ecole_id = v_ecole and m.semaine = v_lundi
       and nullif(trim(m.plats), '') is not null
     order by m.jour;
end $fn$;
revoke execute on function public.enfant_menu_semaine(uuid, date) from public, anon;
grant execute on function public.enfant_menu_semaine(uuid, date) to authenticated;

-- =====================================================================
--  ANNULATION (à lancer à la main si besoin) :
--  drop function if exists public.enfant_menu_semaine(uuid, date), public.choix_whatsapp_ecole(),
--    public.enregistrer_choix_whatsapp(text, text[], text), public.mon_choix_whatsapp(),
--    public._whatsapp_sujets_valides();
--  alter table tuteurs drop column if exists whatsapp_numero, drop column if exists whatsapp_sujets,
--    drop column if exists whatsapp_autre, drop column if exists whatsapp_repondu_le;
-- =====================================================================
