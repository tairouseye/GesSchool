-- =====================================================================
--  Essai de la migration 250 (moyenne de la classe et meilleure moyenne).
--  À lancer APRÈS la 250, dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout.
--
--  Attendu : « ESSAI 250 — 6/6 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_promoteur uuid; v_parent uuid; v_eleve uuid; v_autre uuid; v_classe uuid; v_periode uuid; v_sn uuid; v_bull uuid;
  c jsonb; r record; v_moy numeric; v_max numeric; refus boolean; v_res text[] := '{}'; v_ok int := 0;
begin
  select p.profil_id into v_promoteur from proprietaires p where p.ecole_id = c_ecole limit 1;
  --  Un enfant d'une classe à deux niveaux, notée, relié à un parent connecté.
  select t.profil_id, et.eleve_id, i.classe_id, p.id, i.sous_niveau_id into v_parent, v_eleve, v_classe, v_periode, v_sn
    from tuteurs t join eleve_tuteurs et on et.tuteur_id = t.id
    join inscriptions i on i.eleve_id = et.eleve_id and i.sous_niveau_id is not null
    join annees_scolaires a on a.id = i.annee_id and a.courante
    join periodes p on p.annee_id = a.id and p.ordre = 1
   where t.ecole_id = c_ecole and t.profil_id is not null
     and exists (select 1 from notes n join evaluations v on v.id = n.evaluation_id where n.eleve_id = et.eleve_id and v.periode_id = p.id)
   limit 1;
  if v_promoteur is null or v_parent is null then raise exception 'Essai impossible : promoteur ou parent relié introuvable.'; end if;
  select e.id into v_autre from eleves e where not exists (
    select 1 from eleve_tuteurs et join tuteurs t on t.id = et.tuteur_id where et.eleve_id = e.id and t.profil_id = v_parent) limit 1;
  update parametres set valeur = valeur - 'afficher_moyenne_classe' where ecole_id = c_ecole and cle = 'notation';

  -- 1. Option éteinte : le calcul est celui d'avant.
  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  if calculer_bulletins(v_classe, v_periode) - 'derniere_periode' = _calcul_bulletins(v_classe, v_periode) then
    v_ok := v_ok + 1; v_res := v_res || '1. option éteinte, rien ne change : OK'::text;
  else v_res := v_res || '1. KO'::text; end if;

  -- 2. Option allumée : par niveau, et non toute la classe.
  update parametres set valeur = valeur || '{"afficher_moyenne_classe": true}'::jsonb where ecole_id = c_ecole and cle = 'notation';
  c := calculer_bulletins(v_classe, v_periode);
  select round(avg((e->>'moyenne')::numeric), 2), max((e->>'moyenne')::numeric) into v_moy, v_max
    from jsonb_array_elements(c->'eleves') e
    join inscriptions i on i.eleve_id = (e->>'eleve_id')::uuid and i.classe_id = v_classe and i.sous_niveau_id = v_sn;
  select (e->>'moyenne_classe')::numeric as m, (e->>'meilleure_moyenne')::numeric as x, e->>'niveau' as n into r
    from jsonb_array_elements(c->'eleves') e where e->>'eleve_id' = v_eleve::text;
  if r.m = v_moy and r.x = v_max and r.n is not null
     and jsonb_array_length(c->'eleves') = (c->>'effectif')::int
     and (select count(distinct e->>'moyenne_classe') from jsonb_array_elements(c->'eleves') e) = 2 then
    v_ok := v_ok + 1; v_res := v_res || format('2. côté école, par niveau (%s : %s, meilleure %s) : OK', r.n, r.m, r.x);
  else v_res := v_res || format('2. KO (%s, %s, attendu %s, %s)', r.m, r.x, v_moy, v_max); end if;

  -- 3. Bulletins enregistrés mais non publiés : le parent ne voit rien.
  delete from bulletins where classe_id = v_classe and periode_id = v_periode;
  perform enregistrer_bulletins(v_classe, v_periode,
    (select jsonb_agg(jsonb_build_object('eleve_id', e->>'eleve_id')) from jsonb_array_elements(c->'eleves') e));
  select id into v_bull from bulletins where eleve_id = v_eleve and periode_id = v_periode;
  perform set_config('request.jwt.claims', json_build_object('sub', v_parent, 'role', 'authenticated')::text, true);
  if v_bull is not null and not exists (select 1 from enfant_reperes_classe(v_eleve) x where x.id = v_bull) then
    v_ok := v_ok + 1; v_res := v_res || '3. bulletin non publié invisible : OK'::text;
  else v_res := v_res || '3. KO'::text; end if;

  -- 4. Publié : le parent lit les mêmes chiffres que l'école.
  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  update bulletins set statut = 'publie' where id = v_bull;
  perform set_config('request.jwt.claims', json_build_object('sub', v_parent, 'role', 'authenticated')::text, true);
  select * into r from enfant_reperes_classe(v_eleve) x where x.id = v_bull;
  if r.moyenne_classe = v_moy and r.meilleure_moyenne = v_max and r.niveau is not null then
    v_ok := v_ok + 1; v_res := v_res || '4. côté parent, mêmes chiffres : OK'::text;
  else v_res := v_res || format('4. KO (%s, %s)', r.moyenne_classe, r.meilleure_moyenne); end if;

  -- 5. Option éteinte : plus rien côté parent. Enfant d'une autre famille : refusé.
  begin perform * from enfant_reperes_classe(v_autre); refus := false;
  exception when others then refus := sqlerrm like 'Accès refusé%'; end;
  update parametres set valeur = valeur || '{"afficher_moyenne_classe": false}'::jsonb where ecole_id = c_ecole and cle = 'notation';
  if refus and not exists (select 1 from enfant_reperes_classe(v_eleve)) then
    v_ok := v_ok + 1; v_res := v_res || '5. option éteinte et autre famille : rien : OK'::text;
  else v_res := v_res || '5. KO'::text; end if;

  -- 6. Droits.
  if not has_function_privilege('anon', 'public.enfant_reperes_classe(uuid)', 'execute')
     and has_function_privilege('authenticated', 'public.enfant_reperes_classe(uuid)', 'execute')
     and not has_function_privilege('authenticated', 'public._avec_reperes(jsonb, uuid)', 'execute')
     and not has_function_privilege('anon', 'public.calculer_bulletins(uuid, uuid)', 'execute') then
    v_ok := v_ok + 1; v_res := v_res || '6. droits : OK'::text;
  else v_res := v_res || '6. KO : droits'::text; end if;

  raise exception E'ESSAI 250 — %/6 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
