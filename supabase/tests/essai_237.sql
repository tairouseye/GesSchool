-- =====================================================================
--  Essai de la migration 237 (moyennes calculées dans la base). À lancer
--  APRÈS la 237, dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout. Rien ne reste en
--  base, et aucune notification push ne part.
--
--  Attendu : « ESSAI 237 — 9/9 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_annee uuid; v_promoteur uuid; v_parent uuid; v_mat uuid; v_eval uuid; v_bul uuid;
  v_classe uuid; v_periode uuid; v_a uuid; v_b uuid; v_c uuid;
  v_calc jsonb; ra jsonb; rb jsonb; rc jsonb;
  v_res text[] := '{}'; v_ok int := 0; n int; n_ecarts int; refuse boolean;
begin
  select id into v_annee from annees_scolaires where ecole_id = c_ecole and courante;
  select p.profil_id into v_promoteur from proprietaires p where p.ecole_id = c_ecole
     and not exists (select 1 from profil_roles r where r.profil_id = p.profil_id and r.role = 'super_admin') limit 1;
  select tu.profil_id into v_parent from tuteurs tu where tu.ecole_id = c_ecole and tu.profil_id is not null limit 1;

  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 1. 🔴 Sur les bulletins déjà publiés, la base retrouve les mêmes moyennes et rangs.
  n := 0; n_ecarts := 0;
  for v_classe, v_periode in select distinct b.classe_id, b.periode_id from bulletins b where b.ecole_id = c_ecole and b.statut = 'publie' loop
    v_calc := calculer_bulletins(v_classe, v_periode);
    select n + count(*), n_ecarts + count(*) filter (where (e->>'moyenne')::numeric is distinct from b.moyenne_generale
                                                       or (e->>'rang')::int is distinct from b.rang)
      into n, n_ecarts
      from bulletins b join jsonb_array_elements(v_calc->'eleves') e on (e->>'eleve_id')::uuid = b.eleve_id
     where b.classe_id = v_classe and b.periode_id = v_periode;
  end loop;
  if n > 0 and n_ecarts = 0 then v_ok := v_ok + 1; v_res := v_res || '1. bulletins publiés : la base retrouve les mêmes moyennes et rangs : OK'::text;
  else v_res := v_res || format('1. rapprochement : KO (%s comparés, %s écart(s))', n, n_ecarts); end if;

  -- Trois élèves d'une même classe, sans aucune note sur la dernière période.
  select id into v_periode from periodes where ecole_id = c_ecole and annee_id = v_annee order by ordre desc limit 1;
  --  Une classe qui a au moins trois élèves « vierges » sur cette période.
  select i.classe_id into v_classe from inscriptions i
   where i.ecole_id = c_ecole and i.annee_id = v_annee and i.statut in ('inscrit', 'reinscrit')
     and not exists (select 1 from notes n join evaluations v on v.id = n.evaluation_id
                      where n.eleve_id = i.eleve_id and v.periode_id = v_periode)
     and not exists (select 1 from bulletins b where b.eleve_id = i.eleve_id and b.periode_id = v_periode)
   group by i.classe_id having count(*) >= 3 limit 1;
  select jsonb_agg(x.id) into ra from (select i.eleve_id as id from inscriptions i
     where i.classe_id = v_classe and i.annee_id = v_annee and i.statut in ('inscrit', 'reinscrit')
       and not exists (select 1 from notes n join evaluations v on v.id = n.evaluation_id
                        where n.eleve_id = i.eleve_id and v.periode_id = v_periode)
       and not exists (select 1 from bulletins b where b.eleve_id = i.eleve_id and b.periode_id = v_periode)
     limit 3) x;
  if v_classe is null or jsonb_array_length(coalesce(ra, '[]')) < 3 then
    raise exception 'Essai impossible : aucune classe n''a trois élèves sans note sur la dernière période.';
  end if;
  v_a := (ra->>0)::uuid; v_b := (ra->>1)::uuid; v_c := (ra->>2)::uuid;
  select id into v_mat from matieres where ecole_id = c_ecole limit 1;
  insert into evaluations (ecole_id, classe_id, periode_id, matiere_id, type, bareme, coefficient)
  values (c_ecole, v_classe, v_periode, v_mat, 'devoir', 20, 1) returning id into v_eval;
  insert into notes (ecole_id, evaluation_id, eleve_id, valeur) values
    (c_ecole, v_eval, v_a, 15), (c_ecole, v_eval, v_b, 12), (c_ecole, v_eval, v_c, 12);

  -- 2. 🔴 Ex aequo : 15, 12, 12 → les deux « 12 » ont le même rang, juste après « 15 ».
  v_calc := calculer_bulletins(v_classe, v_periode);
  select e into ra from jsonb_array_elements(v_calc->'eleves') e where (e->>'eleve_id')::uuid = v_a;
  select e into rb from jsonb_array_elements(v_calc->'eleves') e where (e->>'eleve_id')::uuid = v_b;
  select e into rc from jsonb_array_elements(v_calc->'eleves') e where (e->>'eleve_id')::uuid = v_c;
  if (rb->>'rang') = (rc->>'rang') and (rb->>'ex_aequo')::boolean and (rc->>'ex_aequo')::boolean
     and (rb->>'rang')::int = (ra->>'rang')::int + 1 and not (ra->>'ex_aequo')::boolean
     and (ra->>'moyenne')::numeric = 15 and (rb->>'moyenne')::numeric = 12 then
    v_ok := v_ok + 1; v_res := v_res || format('2. ex aequo : rangs %s, %s, %s : OK', ra->>'rang', rb->>'rang', rc->>'rang');
  else v_res := v_res || format('2. ex aequo : KO (%s / %s / %s)', ra, rb, rc); end if;

  -- 3. Un absent ne compte pas : C absent → plus de moyenne, plus de rang.
  update notes set valeur = null, absent = true where evaluation_id = v_eval and eleve_id = v_c;
  v_calc := calculer_bulletins(v_classe, v_periode);
  select e into rc from jsonb_array_elements(v_calc->'eleves') e where (e->>'eleve_id')::uuid = v_c;
  select e into rb from jsonb_array_elements(v_calc->'eleves') e where (e->>'eleve_id')::uuid = v_b;
  if rc->'moyenne' = 'null'::jsonb and rc->'rang' = 'null'::jsonb and not (rb->>'ex_aequo')::boolean then
    v_ok := v_ok + 1; v_res := v_res || '3. absent : ni moyenne ni rang, plus d''ex aequo : OK'::text;
  else v_res := v_res || format('3. absent : KO (%s)', rc); end if;

  -- 4. 🔴 L'écran envoie une moyenne de 20 : la base enregistre la vraie (15).
  perform enregistrer_bulletins(v_classe, v_periode, jsonb_build_array(jsonb_build_object(
    'eleve_id', v_a, 'moyenne', 20, 'rang', 1, 'effectif', 1, 'mention', 'Très Bien',
    'appreciation_generale', 'Bon travail',
    'lignes', jsonb_build_array(jsonb_build_object('matiere_id', v_mat, 'moyenne', 20, 'coefficient', 9, 'appreciation', 'Bien')))));
  select b.id into v_bul from bulletins b where b.eleve_id = v_a and b.periode_id = v_periode;
  select count(*) into n from bulletins b
   where b.id = v_bul and b.moyenne_generale = 15 and b.mention = 'Bien' and b.appreciation_generale = 'Bon travail'
     and exists (select 1 from bulletin_lignes bl where bl.bulletin_id = b.id and bl.moyenne = 15 and bl.appreciation = 'Bien');
  if n = 1 then v_ok := v_ok + 1; v_res := v_res || '4. moyenne forcée à 20 ignorée : 15 enregistré, appréciations gardées : OK'::text;
  else v_res := v_res || '4. enregistrement : KO (la valeur envoyée a été prise, ou rien enregistré)'::text; end if;

  -- 5. 🔴 Écrire une moyenne à la main est refusé, même en brouillon.
  refuse := false;
  begin
    update bulletins set moyenne_generale = 19 where id = v_bul;
  exception when others then refuse := true;
  end;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '5. moyenne écrite à la main : refusée : OK'::text;
  else v_res := v_res || '5. moyenne à la main : KO (acceptée)'::text; end if;

  -- 6. 🔴 Créer un bulletin à la main est refusé.
  refuse := false;
  begin
    insert into bulletins (ecole_id, eleve_id, classe_id, periode_id, moyenne_generale)
    values (c_ecole, v_b, v_classe, v_periode, 20);
  exception when others then refuse := true;
  end;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '6. bulletin créé à la main : refusé : OK'::text;
  else v_res := v_res || '6. bulletin à la main : KO (accepté)'::text; end if;

  -- 7. 🔴 Toucher aux lignes hors enregistrement est refusé.
  refuse := false;
  begin
    update bulletin_lignes set moyenne = 20 where bulletin_id = v_bul;
  exception when others then refuse := true;
  end;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '7. ligne modifiée à la main : refusée : OK'::text;
  else v_res := v_res || '7. lignes à la main : KO (acceptées)'::text; end if;

  -- 8. Le reste du bulletin (décision) se modifie toujours en brouillon.
  update bulletins set decision = 'Encouragements' where id = v_bul;
  select count(*) into n from bulletins where id = v_bul and decision = 'Encouragements';
  if n = 1 then v_ok := v_ok + 1; v_res := v_res || '8. la décision reste modifiable en brouillon : OK'::text;
  else v_res := v_res || '8. décision : KO'::text; end if;
  reset role;

  -- 9. Un parent ne peut pas demander le calcul d'une classe.
  refuse := false;
  if v_parent is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', v_parent, 'role', 'authenticated')::text, true);
    set local role authenticated;
    begin
      perform calculer_bulletins(v_classe, v_periode);
    exception when others then refuse := true;
    end;
    reset role;
  end if;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '9. un parent ne peut pas calculer les bulletins : OK'::text;
  else v_res := v_res || '9. parent : KO (calcul accepté ou aucun parent trouvé)'::text; end if;

  raise exception E'ESSAI 237 — %/9 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
