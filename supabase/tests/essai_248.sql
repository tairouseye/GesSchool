-- =====================================================================
--  Essai de la migration 248 (l'accueil des parents en une lecture).
--  À lancer APRÈS la 248, dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout.
--
--  Attendu : « ESSAI 248 — 6/6 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_parent uuid; v_eleve uuid; v_autre uuid; j jsonb; vu boolean; refus boolean; n int; v_notif uuid;
  v_res text[] := '{}'; v_ok int := 0;
begin
  select t.profil_id, et.eleve_id into v_parent, v_eleve from tuteurs t
    join eleve_tuteurs et on et.tuteur_id = t.id
    join inscriptions i on i.eleve_id = et.eleve_id
    join annees_scolaires a on a.id = i.annee_id and a.courante
   where t.ecole_id = c_ecole and t.profil_id is not null limit 1;
  if v_parent is null then raise exception 'Essai impossible : aucun parent relié à Tut''Tank.'; end if;
  select e.id into v_autre from eleves e where not exists (
    select 1 from eleve_tuteurs et join tuteurs t on t.id = et.tuteur_id
     where et.eleve_id = e.id and t.profil_id = v_parent) limit 1;

  perform set_config('request.jwt.claims', json_build_object('sub', v_parent, 'role', 'authenticated')::text, true);

  -- 1. Le parent lit son enfant, aucune rubrique en panne.
  j := enfant_synthese(v_eleve);
  if j ?& array['echeancier','factures','declarations','absences','cahier','cahier_dernier','notes','emploi','annonces','bulletins'] then
    v_ok := v_ok + 1; v_res := v_res || '1. les 10 informations sont là : OK'::text;
  else v_res := v_res || format('1. KO, reçu seulement : %s', (select string_agg(k, ', ') from jsonb_object_keys(j) k)); end if;

  -- 2. L'échéancier est exactement celui de la rubrique Paiements.
  if j->'echeancier' is not distinct from coalesce(enfant_echeancier(v_eleve), 'null'::jsonb) then
    v_ok := v_ok + 1; v_res := v_res || '2. même échéancier que Paiements : OK'::text;
  else v_res := v_res || '2. KO : échéancier différent'::text; end if;

  -- 3. Même nombre de factures que la rubrique.
  select count(*) into n from enfant_factures(v_eleve);
  if jsonb_array_length(j->'factures') = n then
    v_ok := v_ok + 1; v_res := v_res || format('3. %s facture(s), comme dans Paiements : OK', n);
  else v_res := v_res || '3. KO : factures'::text; end if;

  -- 4. Un bulletin non lu est annoncé, puis disparaît une fois lu.
  insert into notifications (ecole_id, destinataire_id, titre, message, eleve_id, categorie)
    values (c_ecole, v_parent, 'Bulletin disponible', 'ESSAI 248', v_eleve, 'bulletin') returning id into v_notif;
  j := enfant_synthese(v_eleve);
  vu := (j->'bulletins')::text like '%' || v_notif || '%';
  update notifications set lu = true where id = v_notif;
  j := enfant_synthese(v_eleve);
  if vu and (j->'bulletins')::text not like '%' || v_notif || '%' then
    v_ok := v_ok + 1; v_res := v_res || '4. bulletin annoncé, puis retiré une fois lu : OK'::text;
  else v_res := v_res || '4. KO : bulletin'::text; end if;

  -- 5. L'enfant d'une autre famille est refusé.
  refus := false;
  begin perform enfant_synthese(v_autre); exception when others then refus := sqlerrm like 'Accès refusé%'; end;
  if v_autre is not null and refus then
    v_ok := v_ok + 1; v_res := v_res || '5. enfant d''une autre famille refusé : OK'::text;
  else v_res := v_res || '5. KO : accès non refusé'::text; end if;

  -- 6. Un visiteur sans compte ne peut pas l'appeler.
  if not has_function_privilege('anon', 'public.enfant_synthese(uuid)', 'execute')
     and has_function_privilege('authenticated', 'public.enfant_synthese(uuid)', 'execute') then
    v_ok := v_ok + 1; v_res := v_res || '6. fermée sans compte : OK'::text;
  else v_res := v_res || '6. KO : droits'::text; end if;

  raise exception E'ESSAI 248 — %/6 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
