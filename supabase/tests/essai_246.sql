-- =====================================================================
--  Essai de la migration 246 (un espace par école, reconnu par l'adresse).
--  À lancer APRÈS la 246, dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout.
--
--  Attendu : « ESSAI 246 — 7/7 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_admin uuid; v_promoteur uuid; v_autre uuid;
  v_res text[] := '{}'; v_ok int := 0; j jsonb; refus boolean;
begin
  select r.profil_id into v_admin from profil_roles r join profils p on p.id = r.profil_id
   where r.role = 'super_admin' and p.actif limit 1;
  if v_admin is null then raise exception 'Essai impossible : aucun super-administrateur.'; end if;
  select p.profil_id into v_promoteur from proprietaires p where p.ecole_id = c_ecole
     and not exists (select 1 from profil_roles r where r.profil_id = p.profil_id and r.role = 'super_admin') limit 1;
  select e.id into v_autre from ecoles e where e.id <> c_ecole limit 1;

  -- 1. Le promoteur de l'école ne peut pas régler l'adresse.
  refus := false;
  if v_promoteur is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
    begin perform admin_definir_espace(c_ecole, 'essai-246', null, null); exception when others then refus := true; end;
  else refus := true; end if;
  if refus then v_ok := v_ok + 1; v_res := v_res || '1. promoteur refusé : OK'::text;
  else v_res := v_res || '1. KO : le promoteur a pu régler l''adresse'::text; end if;

  -- === Au nom du SUPER-ADMINISTRATEUR ===
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);

  -- 2. Régler l'adresse, puis la lire comme la page de connexion (majuscules, espaces).
  perform admin_definir_espace(c_ecole, ' Essai-246 ', 'Tut''Tank', null);
  j := marque_espace(' ESSAI-246 ');
  if j->>'nom' = 'Tut''Tank' and j->>'sous_domaine' = 'essai-246' then v_ok := v_ok + 1; v_res := v_res || format('2. marque lue : %s : OK', j->>'nom');
  else v_res := v_res || format('2. KO (%s)', j); end if;

  -- 3. Adresse invalide refusée.
  refus := false;
  begin perform admin_definir_espace(c_ecole, 'tut tank', null, null); exception when others then refus := true; end;
  if refus then v_ok := v_ok + 1; v_res := v_res || '3. « tut tank » refusée : OK'::text; else v_res := v_res || '3. KO'::text; end if;

  -- 4. Adresse réservée refusée.
  refus := false;
  begin perform admin_definir_espace(c_ecole, 'gesschool', null, null); exception when others then refus := true; end;
  if refus then v_ok := v_ok + 1; v_res := v_res || '4. « gesschool » refusée : OK'::text; else v_res := v_res || '4. KO'::text; end if;

  -- 5. Une adresse ne sert qu'à une école.
  refus := false;
  begin perform admin_definir_espace(v_autre, 'essai-246', null, null); exception when others then refus := true; end;
  if refus then v_ok := v_ok + 1; v_res := v_res || '5. adresse déjà prise refusée : OK'::text; else v_res := v_res || '5. KO'::text; end if;

  -- 6. Adresse inconnue : rien.
  if marque_espace('inconnue-246') is null then v_ok := v_ok + 1; v_res := v_res || '6. adresse inconnue : rien : OK'::text;
  else v_res := v_res || '6. KO'::text; end if;

  -- 7. Sans compte : la marque oui, le réglage non.
  if has_function_privilege('anon', 'public.marque_espace(text)', 'execute')
     and not has_function_privilege('anon', 'public.admin_definir_espace(uuid, text, text, text)', 'execute') then
    v_ok := v_ok + 1; v_res := v_res || '7. sans compte : marque lisible, réglage fermé : OK'::text;
  else v_res := v_res || '7. KO : droits'::text; end if;

  raise exception E'ESSAI 246 — %/7 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
