-- =====================================================================
--  Essai de la migration 247 (frein aux essais de code).
--  À lancer APRÈS la 247, dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout. Aucun compte ni
--  aucun code réel n'est touché (numéro et compte fictifs).
--
--  Attendu : « ESSAI 247 — 7/7 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_tel constant text := '700000247';                 -- numéro fictif
  v_uid uuid := gen_random_uuid();                     -- compte fictif
  v_res text[] := '{}'; v_ok int := 0; j jsonb; i int; r uuid; refus boolean; msg text;
begin
  -- 1. La table des essais est fermée à l'API (RLS, aucun droit).
  if (select relrowsecurity from pg_class where oid = 'public.essais_code'::regclass)
     and not has_table_privilege('anon', 'public.essais_code', 'select')
     and not has_table_privilege('authenticated', 'public.essais_code', 'select')
     and not has_table_privilege('authenticated', 'public.essais_code', 'insert') then
    v_ok := v_ok + 1; v_res := v_res || '1. table des essais fermée à l''API : OK'::text;
  else v_res := v_res || '1. KO : droits sur essais_code'::text; end if;

  -- 2. Téléphone : 5 codes faux → « code_invalide » à chaque fois.
  for i in 1..5 loop j := _verifier_activation_telephone(c_tel, 'FAUX24700' || i); end loop;
  if j->>'statut' = 'code_invalide' and (select count(*) from essais_code where cle = 'tel:' || c_tel) = 5 then
    v_ok := v_ok + 1; v_res := v_res || '2. téléphone : 5 essais ratés comptés : OK'::text;
  else v_res := v_res || format('2. KO (%s)', j); end if;

  -- 3. Téléphone : le 6e est refusé, avec un message clair.
  j := _verifier_activation_telephone(c_tel, 'FAUX247006');
  if j->>'statut' = 'trop_essais' and j->>'message' like 'Trop de codes%' then
    v_ok := v_ok + 1; v_res := v_res || '3. téléphone : 6e essai bloqué : OK'::text;
  else v_res := v_res || format('3. KO (%s)', j); end if;

  -- === Au nom d'un compte connecté (fictif) ===
  perform set_config('request.jwt.claims', json_build_object('sub', v_uid, 'role', 'authenticated')::text, true);

  -- 4. « J'ai un code » : un code faux renvoie NULL (pas d'exception) et compte.
  r := lier_parent('FAUX-247');
  if r is null and (select count(*) from essais_code where cle = 'uid:' || v_uid) = 1 then
    v_ok := v_ok + 1; v_res := v_res || '4. code faux : NULL et essai compté : OK'::text;
  else v_res := v_res || '4. KO'::text; end if;

  -- 5. Les 3 fonctions partagent le compteur du compte ; au 6e, refus.
  r := lier_enseignant('FAUX-247'); r := lier_etudiant('FAUX-247');
  r := lier_parent('FAUX-247'); r := lier_parent('FAUX-247');      -- 5 ratés
  refus := false;
  begin r := lier_parent('FAUX-247'); exception when others then refus := true; msg := sqlerrm; end;
  if refus and msg like 'Trop de codes%' then
    v_ok := v_ok + 1; v_res := v_res || '5. compte : 6e essai bloqué : OK'::text;
  else v_res := v_res || format('5. KO (%s)', coalesce(msg, 'pas de refus')); end if;

  -- 6. Un autre compte n'est pas bloqué par le premier.
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  refus := false;
  begin r := lier_parent('FAUX-247'); exception when others then refus := true; end;
  if not refus and r is null then v_ok := v_ok + 1; v_res := v_res || '6. autre compte libre : OK'::text;
  else v_res := v_res || '6. KO : autre compte bloqué'::text; end if;

  -- 7. Le compteur se remet à zéro (ce que fait un code juste).
  perform _effacer_essais('tel:' || c_tel);
  j := _verifier_activation_telephone(c_tel, 'FAUX247007');
  if j->>'statut' = 'code_invalide' then v_ok := v_ok + 1; v_res := v_res || '7. remise à zéro : OK'::text;
  else v_res := v_res || format('7. KO (%s)', j); end if;

  raise exception E'ESSAI 247 — %/7 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
