-- =====================================================================
--  247 — Frein aux essais de code (lot C de l'audit de l'espace parents,
--  17/12/2026).
--
--  Les codes d'accès (10 caractères au hasard) ne pouvaient être essayés
--  qu'à l'aveugle, mais SANS LIMITE. Désormais : 5 codes faux par heure, au
--  plus,
--    • par NUMÉRO pour l'activation par téléphone (fonction Edge
--      parent-telephone → _verifier_activation_telephone) ;
--    • par COMPTE pour « J'ai un code » une fois connecté (lier_parent,
--      lier_enseignant, lier_etudiant).
--  Un code juste remet le compteur à zéro. Les traces de plus d'un jour
--  s'effacent d'elles-mêmes.
--
--  ⚠️ POURQUOI lier_* NE LÈVENT PLUS D'EXCEPTION SUR UN CODE FAUX : une
--  exception annule toute la transaction, donc aussi la trace de l'essai
--  raté — le frein ne compterait jamais rien. Ces fonctions RENVOIENT NULL ;
--  l'appli (v3.1.1) traduit NULL en « Code invalide ». Une appli plus
--  ancienne recevrait NULL sans message : mettre la v3.1.1 en ligne AVANT
--  d'appliquer cette migration.
--
--  Idempotente (create or replace / if not exists). Aucune donnée touchée.
-- =====================================================================

-- --- 1. Les traces d'essais ratés --------------------------------------
create table if not exists public.essais_code (
  id     bigserial primary key,
  cle    text not null,             -- 'tel:771234567' ou 'uid:<uuid>'
  moment timestamptz not null default now()
);
create index if not exists essais_code_cle_moment on public.essais_code (cle, moment desc);

--  RLS sans aucune policy : personne ne lit ni n'écrit cette table par l'API.
--  Seules les fonctions ci-dessous (security definer) y touchent.
alter table public.essais_code enable row level security;
revoke all on table public.essais_code from public, anon, authenticated;
revoke all on sequence public.essais_code_id_seq from public, anon, authenticated;

create or replace function public._essais_bloques(p_cle text)
returns boolean language sql stable security definer set search_path = public as $$
  select count(*) >= 5 from essais_code
   where cle = p_cle and moment > now() - interval '1 hour'
$$;

create or replace function public._noter_essai_rate(p_cle text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into essais_code (cle) values (p_cle);
  delete from essais_code where moment < now() - interval '1 day';
end $$;

create or replace function public._effacer_essais(p_cle text)
returns void language sql security definer set search_path = public as $$
  delete from essais_code where cle = p_cle
$$;

revoke all on function public._essais_bloques(text)   from public, anon, authenticated;
revoke all on function public._noter_essai_rate(text)  from public, anon, authenticated;
revoke all on function public._effacer_essais(text)    from public, anon, authenticated;

-- --- 2. Activation par téléphone (reprise de la mig. 228) ----------------
--  Changements : VOLATILE (elle écrit maintenant), statut « trop_essais »,
--  trace de l'essai raté. Le reste est identique à la 228.
create or replace function public._verifier_activation_telephone(p_tel text, p_code text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_tel text := public.tel_normalise(p_tel); v_code text := upper(trim(coalesce(p_code, '')));
        v_t record; v_e record; v_type text; v_prenom text; v_nom text; v_email boolean;
begin
  if v_tel is null or v_tel !~ '^\d{9}$' then return jsonb_build_object('statut', 'code_invalide'); end if;
  if public._essais_bloques('tel:' || v_tel) then
    return jsonb_build_object('statut', 'trop_essais',
      'message', 'Trop de codes essayés pour ce numéro. Réessayez dans une heure, ou demandez un nouveau code à l''école.');
  end if;

  select * into v_t from tuteurs where code_acces = v_code limit 1;
  if v_t.id is not null and public.tel_normalise(v_t.telephone) = v_tel then
    v_type := 'parent'; v_prenom := v_t.prenom; v_nom := v_t.nom;
  else
    select * into v_e from enseignants where code_acces = v_code limit 1;
    if v_e.id is not null and public.tel_normalise(v_e.telephone) = v_tel then
      v_type := 'enseignant'; v_prenom := v_e.prenom; v_nom := v_e.nom;
    end if;
  end if;
  --  Même message que le code soit inconnu ou attaché à un autre numéro :
  --  on ne révèle pas lequel des deux est faux. L'essai raté est compté.
  if v_type is null then
    perform public._noter_essai_rate('tel:' || v_tel);
    return jsonb_build_object('statut', 'code_invalide');
  end if;
  perform public._effacer_essais('tel:' || v_tel);

  if public._personnes_du_numero(v_tel) > 1 then return jsonb_build_object('statut', 'a_verifier'); end if;

  --  Déjà relié à un compte e-mail : on ne lui en crée pas un second.
  select exists (
    select 1 from (
      select profil_id from tuteurs where public.tel_normalise(telephone) = v_tel
      union all
      select profil_id from enseignants where public.tel_normalise(telephone) = v_tel
    ) f join auth.users u on u.id = f.profil_id
     where u.email not like '%@tel.gesprosn.org'
  ) into v_email;
  if v_email then return jsonb_build_object('statut', 'compte_email'); end if;

  return jsonb_build_object('statut', 'ok', 'type', v_type, 'prenom', v_prenom, 'nom', v_nom);
end $$;
--  Droits inchangés (mig. 228) : service_role seulement. Rappelés ici.
revoke all on function public._verifier_activation_telephone(text, text) from public, anon, authenticated;
grant execute on function public._verifier_activation_telephone(text, text) to service_role;

-- --- 3. « J'ai un code » une fois connecté (reprise de la mig. 223) -------
--  Changements : frein par compte, et NULL au lieu d'une exception sur un
--  code faux (voir l'en-tête).
create or replace function public.lier_parent(p_code text)
returns uuid language plpgsql security definer set search_path = public as $fn$
declare v_uid uuid := auth.uid(); v_t record; v_email text;
begin
  if v_uid is null then raise exception 'Non authentifié.'; end if;
  if public._essais_bloques('uid:' || v_uid) then
    raise exception 'Trop de codes essayés. Réessayez dans une heure.';
  end if;
  select * into v_t from tuteurs where code_acces = upper(trim(p_code)) limit 1;
  if v_t is null then
    perform public._noter_essai_rate('uid:' || v_uid);
    return null;
  end if;
  perform public._effacer_essais('uid:' || v_uid);

  select email into v_email from auth.users where id = v_uid;

  insert into profils (id, ecole_id, prenom, nom, email)
  values (v_uid, null, coalesce(v_t.prenom, 'Parent'), coalesce(v_t.nom, ''), v_email)
  on conflict (id) do update set prenom = excluded.prenom, nom = excluded.nom, email = excluded.email;

  update tuteurs set profil_id = v_uid, code_acces = null where id = v_t.id;

  insert into profil_roles (profil_id, ecole_id, role)
  values (v_uid, v_t.ecole_id, 'parent')
  on conflict (profil_id, ecole_id, role) do nothing;

  return v_t.id;
end $fn$;

create or replace function public.lier_enseignant(p_code text)
returns uuid language plpgsql security definer set search_path = public as $fn$
declare v_uid uuid := auth.uid(); v_e record; v_email text;
begin
  if v_uid is null then raise exception 'Non authentifié.'; end if;
  if public._essais_bloques('uid:' || v_uid) then
    raise exception 'Trop de codes essayés. Réessayez dans une heure.';
  end if;
  select * into v_e from enseignants where code_acces = upper(trim(p_code)) limit 1;
  if v_e is null then
    perform public._noter_essai_rate('uid:' || v_uid);
    return null;
  end if;
  perform public._effacer_essais('uid:' || v_uid);

  select email into v_email from auth.users where id = v_uid;

  insert into profils (id, ecole_id, prenom, nom, email)
  values (v_uid, v_e.ecole_id, coalesce(v_e.prenom, 'Enseignant'), coalesce(v_e.nom, ''), v_email)
  on conflict (id) do update
    set ecole_id = excluded.ecole_id, prenom = excluded.prenom, nom = excluded.nom, email = excluded.email;

  update enseignants set profil_id = v_uid, code_acces = null where id = v_e.id;

  insert into profil_roles (profil_id, ecole_id, role)
  values (v_uid, v_e.ecole_id, 'enseignant')
  on conflict (profil_id, ecole_id, role) do nothing;

  return v_e.id;
end $fn$;

create or replace function public.lier_etudiant(p_code text)
returns uuid language plpgsql security definer set search_path = public as $fn$
declare v_uid uuid := auth.uid(); v_e record; v_email text;
begin
  if v_uid is null then raise exception 'Non authentifié.'; end if;
  if public._essais_bloques('uid:' || v_uid) then
    raise exception 'Trop de codes essayés. Réessayez dans une heure.';
  end if;
  select * into v_e from eleves where code_acces = upper(trim(p_code)) limit 1;
  if v_e is null then
    perform public._noter_essai_rate('uid:' || v_uid);
    return null;
  end if;
  perform public._effacer_essais('uid:' || v_uid);

  select email into v_email from auth.users where id = v_uid;

  -- Profil SANS ecole_id (aucune exposition via les policies tenant), comme les parents.
  insert into profils (id, ecole_id, prenom, nom, email)
  values (v_uid, null, coalesce(v_e.prenom, 'Étudiant'), coalesce(v_e.nom, ''), v_email)
  on conflict (id) do update set prenom = excluded.prenom, nom = excluded.nom, email = excluded.email;

  update eleves set profil_id = v_uid, code_acces = null where id = v_e.id;

  insert into profil_roles (profil_id, ecole_id, role)
  values (v_uid, v_e.ecole_id, 'etudiant')
  on conflict (profil_id, ecole_id, role) do nothing;

  return v_e.id;
end $fn$;

--  Droits des lier_* : inchangés (authenticated, mig. 004, 022, 113). Rappelés.
revoke execute on function public.lier_parent(text)     from public, anon;
revoke execute on function public.lier_enseignant(text) from public, anon;
revoke execute on function public.lier_etudiant(text)   from public, anon;
grant execute on function public.lier_parent(text)     to authenticated;
grant execute on function public.lier_enseignant(text) to authenticated;
grant execute on function public.lier_etudiant(text)   to authenticated;

--  Démonstration sans compte (mig. 216) : toute nouvelle table est protégée.
select public.demo_proteger_tables();

-- Retour arrière : réappliquer les définitions des mig. 223 (lier_*) et 228
-- (_verifier_activation_telephone), puis
--   drop function public._essais_bloques(text), public._noter_essai_rate(text), public._effacer_essais(text);
--   drop table public.essais_code;
