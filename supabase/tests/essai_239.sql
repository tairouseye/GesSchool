-- =====================================================================
--  Essai de la migration 239 (fin d'année et conseil de classe). À lancer
--  APRÈS la 239, dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout (évaluations,
--  notes, absence, réglages, clôture, bulletins créés pour l'essai).
--
--  Attendu : « ESSAI 239 — 11/11 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_annee uuid; v_promoteur uuid; v_classe uuid; v_mat uuid; v_mat2 uuid;
  v_p1 uuid; v_p2 uuid; v_p3 uuid; e1 uuid; e2 uuid;
  v_ev1 uuid; v_ev3 uuid; v_ev2 uuid;
  v_res text[] := '{}'; v_ok int := 0; n int; refuse boolean; msg text;
  c jsonb; a jsonb; x numeric; y numeric; w numeric; s numeric := 0; sw numeric := 0; i int := 0;
  p record; b record;
begin
  select id into v_annee from annees_scolaires where ecole_id = c_ecole and courante;
  select p2.profil_id into v_promoteur from proprietaires p2 where p2.ecole_id = c_ecole
     and not exists (select 1 from profil_roles r where r.profil_id = p2.profil_id and r.role = 'super_admin') limit 1;
  select id into v_p1 from periodes where annee_id = v_annee order by ordre, libelle limit 1;
  select id into v_p2 from periodes where annee_id = v_annee order by ordre, libelle offset 1 limit 1;
  select id into v_p3 from periodes where annee_id = v_annee order by ordre desc, libelle desc limit 1;
  --  Une classe avec au moins deux élèves sans bulletin arrêté à la dernière période.
  select cl.id into v_classe from classes cl
   where cl.ecole_id = c_ecole and cl.annee_id = v_annee
     and (select count(*) from inscriptions i where i.classe_id = cl.id and i.statut in ('inscrit','reinscrit')
            and not exists (select 1 from bulletins bb where bb.eleve_id = i.eleve_id and bb.periode_id = v_p3 and bb.statut <> 'brouillon')) >= 2
   order by cl.libelle limit 1;
  select i.eleve_id into e1 from inscriptions i where i.classe_id = v_classe and i.statut in ('inscrit','reinscrit')
     and not exists (select 1 from bulletins bb where bb.eleve_id = i.eleve_id and bb.periode_id = v_p3 and bb.statut <> 'brouillon')
   order by i.eleve_id limit 1;
  select i.eleve_id into e2 from inscriptions i where i.classe_id = v_classe and i.statut in ('inscrit','reinscrit') and i.eleve_id <> e1
     and not exists (select 1 from bulletins bb where bb.eleve_id = i.eleve_id and bb.periode_id = v_p3 and bb.statut <> 'brouillon')
   order by i.eleve_id limit 1;
  select id into v_mat from matieres where ecole_id = c_ecole order by libelle limit 1;
  select m.id into v_mat2 from matieres m where m.ecole_id = c_ecole
     and not exists (select 1 from evaluations v where v.classe_id = v_classe and v.periode_id = v_p2 and v.matiere_id = m.id)
   order by m.libelle limit 1;
  if v_classe is null or e2 is null or v_p3 is null or v_p2 is null or v_p3 = v_p2 or v_mat2 is null then
    raise exception 'Essai impossible : données de départ manquantes.';
  end if;

  -- 1. Plus aucune distinction rangée dans la colonne « décision ».
  select count(*) into n from bulletins where decision in ('Félicitations', 'Encouragements', 'Tableau d''honneur',
                                                           'Avertissement (travail)', 'Blâme (conduite)');
  if n = 0 then v_ok := v_ok + 1; v_res := v_res || '1. distinctions sorties de la décision : OK'::text;
  else v_res := v_res || format('1. distinctions : KO (%s encore en décision)', n); end if;

  --  Préparation (en propriétaire) : réglage [1, 1, 2], une note au 1er et au dernier trimestre.
  insert into parametres (ecole_id, cle, valeur) values (c_ecole, 'notation', '{"poids_periodes":[1,1,2]}')
  on conflict (ecole_id, cle) do update set valeur = coalesce(parametres.valeur, '{}'::jsonb) || '{"poids_periodes":[1,1,2]}'::jsonb;
  insert into evaluations (ecole_id, classe_id, matiere_id, periode_id, type, libelle, bareme, coefficient, actif)
  values (c_ecole, v_classe, v_mat, v_p1, 'devoir', 'Essai 239', 20, 1, true) returning id into v_ev1;
  insert into evaluations (ecole_id, classe_id, matiere_id, periode_id, type, libelle, bareme, coefficient, actif)
  values (c_ecole, v_classe, v_mat, v_p3, 'devoir', 'Essai 239', 20, 1, true) returning id into v_ev3;
  insert into notes (ecole_id, evaluation_id, eleve_id, valeur, absent)
  values (c_ecole, v_ev1, e1, 10, false), (c_ecole, v_ev3, e1, 16, false), (c_ecole, v_ev1, e2, 12, false);

  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 2. Moyenne annuelle = moyenne des trimestres pondérée 1-1-2 (trimestres sans évaluation exclus).
  for p in select pe.id from periodes pe where pe.annee_id = v_annee order by pe.ordre, pe.libelle loop
    i := i + 1; w := case i when 3 then 2 else 1 end;
    c := calculer_bulletins(v_classe, p.id);
    select (e->>'moyenne')::numeric into x from jsonb_array_elements(c->'eleves') e where e->>'eleve_id' = e1::text;
    if x is not null and (c->>'nb_evaluations')::int > 0 then s := s + x * w; sw := sw + w; end if;
  end loop;
  a := calculer_annuel(v_classe);
  select (e->>'moyenne')::numeric into y from jsonb_array_elements(a->'eleves') e where e->>'eleve_id' = e1::text;
  if sw > 0 and y = round(s / sw, 2) then v_ok := v_ok + 1; v_res := v_res || format('2. moyenne annuelle pondérée 1-1-2 : %s : OK', y);
  else v_res := v_res || format('2. moyenne annuelle : KO (obtenu %s, attendu %s)', y, case when sw > 0 then round(s / sw, 2) end); end if;

  -- 3. Seul le calcul de la DERNIÈRE période porte l'année.
  c := calculer_bulletins(v_classe, v_p3);
  if (c->>'derniere_periode')::boolean
     and (select (e->'annuel'->>'moyenne')::numeric from jsonb_array_elements(c->'eleves') e where e->>'eleve_id' = e1::text) = y
     and not (calculer_bulletins(v_classe, v_p1)->>'derniere_periode')::boolean then
    v_ok := v_ok + 1; v_res := v_res || '3. récapitulatif de l''année à la dernière période seulement : OK'::text;
  else v_res := v_res || '3. dernière période : KO'::text; end if;

  -- 4. Absent : ignoré (défaut) → 0 si la règle est « zéro » → ignoré si l'absence est justifiée.
  reset role;
  insert into evaluations (ecole_id, classe_id, matiere_id, periode_id, type, libelle, bareme, coefficient, date_eval, actif)
  values (c_ecole, v_classe, v_mat2, v_p2, 'devoir', 'Essai 239 absence', 20, 1, date '2026-11-02', true) returning id into v_ev2;
  insert into notes (ecole_id, evaluation_id, eleve_id, valeur, absent)
  values (c_ecole, v_ev2, e1, 14, false), (c_ecole, v_ev2, e2, null, true);
  select (l->>'moyenne')::numeric into x from jsonb_array_elements(_calcul_bulletins(v_classe, v_p2)->'eleves') e,
         jsonb_array_elements(e->'lignes') l where e->>'eleve_id' = e2::text and l->>'matiere_id' = v_mat2::text;
  update parametres set valeur = valeur || '{"absence_non_justifiee":"zero"}'::jsonb where ecole_id = c_ecole and cle = 'notation';
  select (l->>'moyenne')::numeric into y from jsonb_array_elements(_calcul_bulletins(v_classe, v_p2)->'eleves') e,
         jsonb_array_elements(e->'lignes') l where e->>'eleve_id' = e2::text and l->>'matiere_id' = v_mat2::text;
  insert into absences (ecole_id, eleve_id, classe_id, type, date_abs, statut)
  values (c_ecole, e2, v_classe, 'absence', date '2026-11-02', 'justifie');
  select (l->>'moyenne')::numeric into w from jsonb_array_elements(_calcul_bulletins(v_classe, v_p2)->'eleves') e,
         jsonb_array_elements(e->'lignes') l where e->>'eleve_id' = e2::text and l->>'matiere_id' = v_mat2::text;
  if x is null and y = 0 and w is null then v_ok := v_ok + 1; v_res := v_res || '4. absent : ignoré, puis 0, puis ignoré si justifié : OK'::text;
  else v_res := v_res || format('4. absence : KO (défaut %s, zéro %s, justifiée %s)', x, y, w); end if;
  set local role authenticated;

  -- 5. Le conseil s'enregistre : distinction, décision, et l'année calculée par la base.
  perform enregistrer_bulletins(v_classe, v_p3, jsonb_build_array(
    jsonb_build_object('eleve_id', e1, 'distinction', 'Félicitations', 'decision', 'Redouble la classe')));
  select * into b from bulletins where eleve_id = e1 and periode_id = v_p3;
  if b.distinction = 'Félicitations' and b.decision = 'Redouble la classe'
     and b.moyenne_annuelle = (select (e->>'moyenne')::numeric from jsonb_array_elements(calculer_annuel(v_classe)->'eleves') e where e->>'eleve_id' = e1::text)
     and jsonb_array_length(b.recap_annuel->'periodes') >= 3 then
    v_ok := v_ok + 1; v_res := v_res || format('5. conseil enregistré (annuelle %s, %s) : OK', b.moyenne_annuelle, b.decision);
  else v_res := v_res || format('5. conseil : KO (%s / %s / %s)', b.distinction, b.decision, b.moyenne_annuelle); end if;

  -- 6. La moyenne annuelle ne se saisit pas.
  refuse := false;
  begin update bulletins set moyenne_annuelle = 20 where id = b.id;
  exception when others then refuse := true; end;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '6. moyenne annuelle saisie à la main : refusée : OK'::text;
  else v_res := v_res || '6. moyenne annuelle : KO (saisie acceptée)'::text; end if;

  -- 7. Bulletin validé : la distinction ne se change plus.
  begin perform avancer_bulletins(v_classe, v_p3, 'valide');
  exception when others then update bulletins set statut = 'valide' where id = b.id; end;
  refuse := false;
  begin update bulletins set distinction = 'Encouragements' where id = b.id;
  exception when others then refuse := true; end;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '7. distinction d''un bulletin validé : figée : OK'::text;
  else v_res := v_res || '7. figé : KO (distinction modifiée)'::text; end if;

  -- 8. Clôture : la base note la date et l'auteur.
  update periodes set cloturee = true where id = v_p2;
  select count(*) into n from periodes where id = v_p2 and cloturee and cloturee_le is not null and cloturee_par = v_promoteur;
  if n = 1 then v_ok := v_ok + 1; v_res := v_res || '8. clôture datée et signée : OK'::text;
  else v_res := v_res || '8. clôture : KO (non tracée ou refusée)'::text; end if;

  -- 9. Période clôturée : note refusée, avec un message clair.
  refuse := false; msg := null;
  begin update notes set valeur = 15 where evaluation_id = v_ev2 and eleve_id = e1;
  exception when others then refuse := true; msg := sqlerrm; end;
  if refuse and msg like '%est clôturée%' then v_ok := v_ok + 1; v_res := v_res || ('9. note dans une période clôturée : refusée (« ' || msg || ' ») : OK');
  else v_res := v_res || format('9. note : KO (refusée %s, %s)', refuse, coalesce(msg, '—')); end if;

  -- 10. Ni évaluation nouvelle, ni évaluation déplacée dans la période clôturée.
  refuse := false;
  begin
    insert into evaluations (ecole_id, classe_id, matiere_id, periode_id, type, bareme, coefficient, actif)
    values (c_ecole, v_classe, v_mat, v_p2, 'devoir', 20, 1, true);
  exception when others then refuse := true; end;
  if refuse then
    refuse := false;
    begin update evaluations set periode_id = v_p2 where id = v_ev1;
    exception when others then refuse := true; end;
  end if;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '10. évaluation ajoutée ou déplacée dans la période clôturée : refusée : OK'::text;
  else v_res := v_res || '10. évaluation : KO (acceptée)'::text; end if;

  -- 11. Rouverte : la note se corrige de nouveau.
  update periodes set cloturee = false where id = v_p2;
  update notes set valeur = 15 where evaluation_id = v_ev2 and eleve_id = e1;
  select count(*) into n from notes where evaluation_id = v_ev2 and eleve_id = e1 and valeur = 15;
  if n = 1 and (select cloturee_le from periodes where id = v_p2) is null then
    v_ok := v_ok + 1; v_res := v_res || '11. période rouverte : correction possible : OK'::text;
  else v_res := v_res || '11. réouverture : KO'::text; end if;
  reset role;

  raise exception E'ESSAI 239 — %/11 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
