-- Essai de la migration 251 (barème lu par le parent). Tout est annulé :
-- le bilan s'affiche en « erreur », c'est voulu. Attendu : 4/4 OK.
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';
  v_parent uuid; v_eleve uuid; v_autre uuid; refus boolean; v_res text[] := '{}'; v_ok int := 0;
begin
  select t.profil_id, et.eleve_id into v_parent, v_eleve
    from tuteurs t join eleve_tuteurs et on et.tuteur_id = t.id
   where t.ecole_id = c_ecole and t.profil_id is not null limit 1;
  if v_parent is null then raise exception 'Essai impossible : aucun parent relié.'; end if;
  select e.id into v_autre from eleves e where not exists (
    select 1 from eleve_tuteurs et join tuteurs t on t.id = et.tuteur_id where et.eleve_id = e.id and t.profil_id = v_parent) limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', v_parent, 'role', 'authenticated')::text, true);

  if enfant_bareme(v_eleve) = 10 then v_ok := v_ok + 1; v_res := v_res || '1. barème de l''école (10) : OK'::text;
  else v_res := v_res || format('1. KO (%s)', enfant_bareme(v_eleve)); end if;

  update parametres set valeur = valeur - 'bareme' where ecole_id = c_ecole and cle = 'notation';
  if enfant_bareme(v_eleve) = 20 then v_ok := v_ok + 1; v_res := v_res || '2. sans réglage, 20 : OK'::text;
  else v_res := v_res || '2. KO'::text; end if;

  begin perform enfant_bareme(v_autre); refus := false;
  exception when others then refus := sqlerrm like 'Accès refusé%'; end;
  if v_autre is not null and refus then v_ok := v_ok + 1; v_res := v_res || '3. autre famille refusée : OK'::text;
  else v_res := v_res || '3. KO'::text; end if;

  if not has_function_privilege('anon', 'public.enfant_bareme(uuid)', 'execute')
     and has_function_privilege('authenticated', 'public.enfant_bareme(uuid)', 'execute') then
    v_ok := v_ok + 1; v_res := v_res || '4. droits : OK'::text;
  else v_res := v_res || '4. KO : droits'::text; end if;

  raise exception E'ESSAI 251 — %/4 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
