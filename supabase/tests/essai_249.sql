-- =====================================================================
--  Essai de la migration 249 (moyenne en tête des notes, rang masqué).
--  À lancer APRÈS la 249, dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout. Le bulletin et
--  l'alerte créés pour l'essai n'existent plus ensuite.
--
--  Attendu : « ESSAI 249 — 6/6 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_parent uuid; v_eleve uuid; v_classe uuid; v_periode uuid; v_bull uuid; v_autre uuid; v_promoteur uuid;
  r record; v_lu timestamptz; refus boolean; v_res text[] := '{}'; v_ok int := 0;
begin
  --  Un enfant relié à un parent, et une période où il n'a pas de bulletin.
  select t.profil_id, et.eleve_id, i.classe_id, p.id into v_parent, v_eleve, v_classe, v_periode from tuteurs t
    join eleve_tuteurs et on et.tuteur_id = t.id
    join inscriptions i on i.eleve_id = et.eleve_id
    join annees_scolaires a on a.id = i.annee_id and a.courante
    join periodes p on p.annee_id = a.id
   where t.ecole_id = c_ecole and t.profil_id is not null and i.classe_id is not null
     and not exists (select 1 from bulletins b where b.eleve_id = et.eleve_id and b.periode_id = p.id)
   order by p.ordre desc limit 1;
  if v_parent is null then raise exception 'Essai impossible : aucun parent relié avec une période sans bulletin.'; end if;
  select e.id into v_autre from eleves e where not exists (
    select 1 from eleve_tuteurs et join tuteurs t on t.id = et.tuteur_id
     where et.eleve_id = e.id and t.profil_id = v_parent) limit 1;

  select p.profil_id into v_promoteur from proprietaires p where p.ecole_id = c_ecole limit 1;
  if v_promoteur is null then raise exception 'Essai impossible : aucun promoteur.'; end if;

  insert into bulletins (ecole_id, eleve_id, classe_id, periode_id, moyenne_generale, rang, effectif, mention, statut)
    values (c_ecole, v_eleve, v_classe, v_periode, 15.12, 3, 32, 'Bien', 'brouillon') returning id into v_bull;
  update parametres set valeur = valeur || '{"afficher_rang": true}'::jsonb where ecole_id = c_ecole and cle = 'notation';

  perform set_config('request.jwt.claims', json_build_object('sub', v_parent, 'role', 'authenticated')::text, true);

  -- 1. Un bulletin non publié reste invisible.
  if not exists (select 1 from enfant_moyennes(v_eleve) m where m.id = v_bull) then
    v_ok := v_ok + 1; v_res := v_res || '1. bulletin non publié invisible : OK'::text;
  else v_res := v_res || '1. KO : brouillon visible'::text; end if;

  -- 2. Publié : la moyenne et le rang sont rendus.
  --  Seule la direction publie (mig. 166) : on le fait en son nom.
  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  update bulletins set statut = 'publie' where id = v_bull;
  perform set_config('request.jwt.claims', json_build_object('sub', v_parent, 'role', 'authenticated')::text, true);
  select * into r from enfant_moyennes(v_eleve) m where m.id = v_bull;
  if r.moyenne = 15.12 and r.rang = 3 then
    v_ok := v_ok + 1; v_res := v_res || '2. moyenne et rang rendus : OK'::text;
  else v_res := v_res || format('2. KO (moyenne %s, rang %s)', r.moyenne, r.rang); end if;

  -- 3. Lire la moyenne ne marque pas le bulletin « consulté ».
  select consulte_le into v_lu from bulletins where id = v_bull;
  if v_lu is null then v_ok := v_ok + 1; v_res := v_res || '3. bulletin toujours non consulté : OK'::text;
  else v_res := v_res || '3. KO : marqué consulté'::text; end if;

  -- 4. L'école masque le rang : il disparaît des deux lectures.
  insert into parametres (ecole_id, cle, valeur)
    select c_ecole, 'notation', '{}'::jsonb where not exists (select 1 from parametres where ecole_id = c_ecole and cle = 'notation');
  update parametres set valeur = valeur || '{"afficher_rang": false}'::jsonb where ecole_id = c_ecole and cle = 'notation';
  if (select m.rang is null and m.moyenne = 15.12 from enfant_moyennes(v_eleve) m where m.id = v_bull)
     and (select b.rang is null and b.moyenne = 15.12 from enfant_bulletins(v_eleve) b where b.id = v_bull) then
    v_ok := v_ok + 1; v_res := v_res || '4. rang masqué comme l''école l''a choisi : OK'::text;
  else v_res := v_res || '4. KO : rang encore visible'::text; end if;

  -- 5. L'enfant d'une autre famille est refusé.
  refus := false;
  begin perform * from enfant_moyennes(v_autre); exception when others then refus := sqlerrm like 'Accès refusé%'; end;
  if v_autre is not null and refus then
    v_ok := v_ok + 1; v_res := v_res || '5. enfant d''une autre famille refusé : OK'::text;
  else v_res := v_res || '5. KO : accès non refusé'::text; end if;

  -- 6. Un visiteur sans compte ne peut appeler aucune des deux.
  if not has_function_privilege('anon', 'public.enfant_moyennes(uuid)', 'execute')
     and not has_function_privilege('anon', 'public.enfant_bulletins(uuid)', 'execute')
     and has_function_privilege('authenticated', 'public.enfant_moyennes(uuid)', 'execute') then
    v_ok := v_ok + 1; v_res := v_res || '6. fermées sans compte : OK'::text;
  else v_res := v_res || '6. KO : droits'::text; end if;

  raise exception E'ESSAI 249 — %/6 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
