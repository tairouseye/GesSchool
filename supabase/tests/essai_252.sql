-- =====================================================================
--  Essai de la migration 252 (groupes A et B réunis). À lancer APRÈS la 252.
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : tout est annulé.
--  Attendu : « ESSAI 252 — 5/5 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_promoteur uuid; v_parent uuid; v_eleve uuid; v_a uuid; v_b uuid; v_per uuid; v_bull uuid;
  a jsonb; b jsonb; r record; refus boolean; v_res text[] := '{}'; v_ok int := 0;
begin
  select p.profil_id into v_promoteur from proprietaires p where p.ecole_id = c_ecole limit 1;
  select p.id into v_per from periodes p join annees_scolaires n on n.id = p.annee_id and n.courante where p.ecole_id = c_ecole and p.ordre = 1;
  select c.id into v_a from classes c join annees_scolaires n on n.id = c.annee_id and n.courante where c.ecole_id = c_ecole and c.libelle = 'CI/CP A';
  select c.id into v_b from classes c join annees_scolaires n on n.id = c.annee_id and n.courante where c.ecole_id = c_ecole and c.libelle = 'CI/CP B';
  --  Un parent connecté, d'un enfant de CI/CP A ou B.
  select t.profil_id, b2.eleve_id, b2.id into v_parent, v_eleve, v_bull
    from tuteurs t join eleve_tuteurs et on et.tuteur_id = t.id join bulletins b2 on b2.eleve_id = et.eleve_id
   where t.ecole_id = c_ecole and t.profil_id is not null and b2.periode_id = v_per and b2.classe_id in (v_a, v_b) limit 1;
  if v_promoteur is null or v_parent is null or v_a is null or v_b is null then raise exception 'Essai impossible : jeu de données introuvable.'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);

  -- 1. Réglage absent : chaque classe garde ses propres chiffres (comme la 250).
  update parametres set valeur = valeur - 'moyenne_classe_par' where ecole_id = c_ecole and cle = 'notation';
  a := calculer_bulletins(v_a, v_per); b := calculer_bulletins(v_b, v_per);
  if (select max(e->>'moyenne_classe') from jsonb_array_elements(a->'eleves') e where e->>'niveau' = 'CI')
     <> (select max(e->>'moyenne_classe') from jsonb_array_elements(b->'eleves') e where e->>'niveau' = 'CI') then
    v_ok := v_ok + 1; v_res := v_res || '1. sans le réglage, par classe : OK'::text; else v_res := v_res || '1. KO'::text; end if;

  -- 2. Réglage « niveau » : les chiffres du fichier de l'école.
  update parametres set valeur = valeur || '{"moyenne_classe_par": "niveau"}'::jsonb where ecole_id = c_ecole and cle = 'notation';
  a := calculer_bulletins(v_a, v_per); b := calculer_bulletins(v_b, v_per);
  select string_agg(distinct format('%s %s %s', e->>'niveau', e->>'moyenne_classe', e->>'meilleure_moyenne'), ' | ') as t into r
    from (select * from jsonb_array_elements(a->'eleves') union all select * from jsonb_array_elements(b->'eleves')) x(e);
  if r.t = 'CI 8.36 9.73 | CP 8.04 9.27' then v_ok := v_ok + 1; v_res := v_res || format('2. A et B réunis (%s) : OK', r.t);
  else v_res := v_res || format('2. KO (%s)', r.t); end if;

  -- 3. Moyennes des élèves inchangées.
  if (select sum((e->>'moyenne')::numeric) from jsonb_array_elements(a->'eleves') e)
     = (select sum((e->>'moyenne')::numeric) from jsonb_array_elements(_calcul_bulletins(v_a, v_per)->'eleves') e) then
    v_ok := v_ok + 1; v_res := v_res || '3. moyennes des élèves inchangées : OK'::text; else v_res := v_res || '3. KO'::text; end if;

  -- 4. Le parent : rien avant publication, puis les mêmes chiffres que l'école.
  perform set_config('request.jwt.claims', json_build_object('sub', v_parent, 'role', 'authenticated')::text, true);
  refus := not exists (select 1 from enfant_reperes_classe(v_eleve) x where x.id = v_bull);
  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  update bulletins set statut = 'publie' where id = v_bull;
  perform set_config('request.jwt.claims', json_build_object('sub', v_parent, 'role', 'authenticated')::text, true);
  select * into r from enfant_reperes_classe(v_eleve) x where x.id = v_bull;
  if refus and format('%s %s %s', r.niveau, r.moyenne_classe, r.meilleure_moyenne) in ('CI 8.36 9.73', 'CP 8.04 9.27') then
    v_ok := v_ok + 1; v_res := v_res || '4. côté parent, mêmes chiffres : OK'::text;
  else v_res := v_res || format('4. KO (%s %s %s)', r.niveau, r.moyenne_classe, r.meilleure_moyenne); end if;

  -- 5. Droits.
  if not has_function_privilege('authenticated', 'public._avec_reperes(jsonb, uuid, uuid)', 'execute')
     and not has_function_privilege('authenticated', 'public._classes_comparees(uuid)', 'execute')
     and not has_function_privilege('anon', 'public.calculer_bulletins(uuid, uuid)', 'execute')
     and not has_function_privilege('anon', 'public.enfant_reperes_classe(uuid)', 'execute') then
    v_ok := v_ok + 1; v_res := v_res || '5. droits : OK'::text; else v_res := v_res || '5. KO : droits'::text; end if;

  raise exception E'ESSAI 252 — %/5 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
