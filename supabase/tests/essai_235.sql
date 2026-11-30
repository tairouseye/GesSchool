-- =====================================================================
--  Essai de la migration 235 (ne plus rien perdre). À lancer APRÈS la 235,
--  dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout. Rien ne reste en
--  base : ni bulletin, ni note, ni notification, ni emploi du temps.
--
--  Attendu : « ESSAI 235 — 9/9 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_annee uuid; v_classe uuid; v_periode uuid; v_eleve uuid; v_mat uuid;
  v_promoteur uuid; v_parent uuid; v_eval uuid; v_bul uuid;
  v_res text[] := '{}'; v_ok int := 0; n int; n0 int; t text; refuse boolean;
begin
  select id into v_annee from annees_scolaires where ecole_id = c_ecole and courante;
  --  Une classe qui a des élèves, et un élève dont un parent a un compte
  --  (pour compter les notifications).
  select i.classe_id, i.eleve_id into v_classe, v_eleve
    from inscriptions i
    join eleve_tuteurs et on et.eleve_id = i.eleve_id
    join tuteurs tu on tu.id = et.tuteur_id and tu.profil_id is not null
   where i.ecole_id = c_ecole and i.annee_id = v_annee
   limit 1;
  select id into v_periode from periodes where ecole_id = c_ecole and annee_id = v_annee order by ordre limit 1;
  select id into v_mat from matieres where ecole_id = c_ecole limit 1;
  select p.profil_id into v_promoteur from proprietaires p where p.ecole_id = c_ecole
     and not exists (select 1 from profil_roles r where r.profil_id = p.profil_id and r.role = 'super_admin') limit 1;
  select tu.profil_id into v_parent from eleve_tuteurs et join tuteurs tu on tu.id = et.tuteur_id
   where et.eleve_id = v_eleve and tu.profil_id is not null limit 1;
  if v_classe is null or v_periode is null or v_mat is null or v_promoteur is null then
    raise exception 'Essai impossible : données de départ manquantes (classe %, période %, matière %, promoteur %).',
      v_classe, v_periode, v_mat, v_promoteur;
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 1. Un bulletin avec ses appréciations s'enregistre, en brouillon s'il est neuf.
  perform enregistrer_bulletins(v_classe, v_periode, jsonb_build_array(jsonb_build_object(
    'eleve_id', v_eleve, 'moyenne', 12.5, 'rang', 3, 'effectif', 30, 'mention', 'Assez Bien',
    'appreciation_generale', 'Bon trimestre', 'decision', 'Encouragements',
    'lignes', jsonb_build_array(jsonb_build_object('matiere_id', v_mat, 'moyenne', 13, 'coefficient', 2, 'appreciation', 'Très bien')))));
  select b.id, (select bl.appreciation from bulletin_lignes bl where bl.bulletin_id = b.id and bl.matiere_id = v_mat)
    into v_bul, t from bulletins b where b.eleve_id = v_eleve and b.periode_id = v_periode;
  if t = 'Très bien' then v_ok := v_ok + 1; v_res := v_res || '1. bulletin et appréciation enregistrés : OK'::text;
  else v_res := v_res || format('1. bulletin : KO (appréciation lue : %s)', coalesce(t, 'aucune')); end if;

  -- 2. 🔴 Ré-enregistrer la CLASSE (sans appréciation) ne les efface plus.
  perform enregistrer_bulletins(v_classe, v_periode, jsonb_build_array(jsonb_build_object(
    'eleve_id', v_eleve, 'moyenne', 12.75, 'rang', 2, 'effectif', 30, 'mention', 'Assez Bien',
    'lignes', jsonb_build_array(jsonb_build_object('matiere_id', v_mat, 'moyenne', 13.5, 'coefficient', 2)))));
  select (select bl.appreciation from bulletin_lignes bl where bl.bulletin_id = b.id and bl.matiere_id = v_mat)
         || ' / ' || coalesce(b.appreciation_generale, '∅') || ' / ' || coalesce(b.decision, '∅') || ' / ' || b.moyenne_generale
    into t from bulletins b where b.id = v_bul;
  if t = 'Très bien / Bon trimestre / Encouragements / 12.75' then
    v_ok := v_ok + 1; v_res := v_res || '2. ré-enregistrer la classe garde les appréciations, met à jour la moyenne : OK'::text;
  else v_res := v_res || format('2. appréciations : KO (%s)', coalesce(t, '∅')); end if;

  -- 3. 🔴 Un enregistrement qui échoue en route ne laisse AUCUN trou.
  refuse := false;
  begin
    perform enregistrer_bulletins(v_classe, v_periode, jsonb_build_array(jsonb_build_object(
      'eleve_id', v_eleve, 'moyenne', 1, 'rang', 1, 'effectif', 1, 'mention', 'x',
      'lignes', jsonb_build_array(jsonb_build_object('matiere_id', gen_random_uuid(), 'moyenne', 1)))));
  exception when others then refuse := true;
  end;
  select count(*) into n from bulletin_lignes where bulletin_id = v_bul;
  select b.moyenne_generale::text into t from bulletins b where b.id = v_bul;
  if refuse and n = 1 and t = '12.75' then v_ok := v_ok + 1; v_res := v_res || '3. échec en route : tout est resté en place : OK'::text;
  else v_res := v_res || format('3. atomicité : KO (refusé %s, %s ligne(s), moyenne %s)', refuse, n, t); end if;

  -- 4-6. « Nouvelle note » : seulement pour une vraie note.
  insert into evaluations (ecole_id, classe_id, periode_id, matiere_id, type, bareme, coefficient)
  values (c_ecole, v_classe, v_periode, v_mat, 'devoir', 20, 1) returning id into v_eval;
  reset role;
  select count(*) into n0 from notifications where eleve_id = v_eleve and categorie = 'note';
  set local role authenticated;
  insert into notes (ecole_id, evaluation_id, eleve_id, valeur, absent) values (c_ecole, v_eval, v_eleve, null, false);
  reset role;
  select count(*) into n from notifications where eleve_id = v_eleve and categorie = 'note';
  if n = n0 then v_ok := v_ok + 1; v_res := v_res || '4. case vide : aucune alerte : OK'::text;
  else v_res := v_res || format('4. case vide : KO (%s alerte(s))', n - n0); end if;

  set local role authenticated;
  update notes set valeur = 14 where evaluation_id = v_eval and eleve_id = v_eleve;
  reset role;
  select count(*) into n from notifications where eleve_id = v_eleve and categorie = 'note';
  if n > n0 then v_ok := v_ok + 1; v_res := v_res || format('5. case remplie plus tard : %s alerte(s) : OK', n - n0);
  else v_res := v_res || '5. case remplie : KO (aucune alerte)'::text; end if;

  n0 := n;
  set local role authenticated;
  update notes set valeur = 15 where evaluation_id = v_eval and eleve_id = v_eleve;   -- correction
  update notes set valeur = null, absent = true where evaluation_id = v_eval and eleve_id = v_eleve;  -- absent
  reset role;
  select count(*) into n from notifications where eleve_id = v_eleve and categorie = 'note';
  if n = n0 then v_ok := v_ok + 1; v_res := v_res || '6. correction et absent : aucune alerte de plus : OK'::text;
  else v_res := v_res || format('6. correction/absent : KO (%s alerte(s))', n - n0); end if;

  -- 7. Génération d'emploi du temps : remplace en bloc, et un échec ne vide rien.
  set local role authenticated;
  perform appliquer_generation_edt(c_ecole, array[v_classe], jsonb_build_array(
    jsonb_build_object('classe_id', v_classe, 'jour', 1, 'heure_debut', '08:00', 'heure_fin', '08:30', 'matiere_id', v_mat),
    jsonb_build_object('classe_id', v_classe, 'jour', 1, 'heure_debut', '08:30', 'heure_fin', '08:45', 'matiere_id', v_mat)));
  refuse := false;
  begin
    perform appliquer_generation_edt(c_ecole, array[v_classe], jsonb_build_array(
      jsonb_build_object('classe_id', v_classe, 'jour', 2, 'heure_debut', 'pas une heure', 'heure_fin', '09:00')));
  exception when others then refuse := true;
  end;
  select count(*) into n from emplois_du_temps where classe_id = v_classe;
  if refuse and n = 2 then v_ok := v_ok + 1; v_res := v_res || '7. emploi du temps remplacé en bloc ; échec sans perte : OK'::text;
  else v_res := v_res || format('7. emploi du temps : KO (refusé %s, %s créneau(x))', refuse, n); end if;

  -- 8. Grille horaire de plusieurs jours en un geste ; un échec ne vide rien.
  perform remplacer_grille_horaire(c_ecole, array[5, 6], jsonb_build_array(
    jsonb_build_object('heure_debut', '08:00', 'heure_fin', '08:15'),
    jsonb_build_object('heure_debut', '08:15', 'heure_fin', '08:45', 'pause', true)));
  refuse := false;
  begin
    perform remplacer_grille_horaire(c_ecole, array[6], jsonb_build_array(jsonb_build_object('heure_debut', 'xx', 'heure_fin', '09:00')));
  exception when others then refuse := true;
  end;
  select count(*) into n from creneaux_horaires where ecole_id = c_ecole and jour in (5, 6);
  if refuse and n = 4 then v_ok := v_ok + 1; v_res := v_res || '8. grille de 2 jours en un geste ; échec sans perte : OK'::text;
  else v_res := v_res || format('8. grille : KO (refusé %s, %s ligne(s))', refuse, n); end if;
  reset role;

  -- 9. Un parent ne peut rien enregistrer par ces fonctions (la RLS joue).
  refuse := false;
  if v_parent is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', v_parent, 'role', 'authenticated')::text, true);
    set local role authenticated;
    begin
      perform enregistrer_bulletins(v_classe, v_periode, jsonb_build_array(jsonb_build_object(
        'eleve_id', v_eleve, 'moyenne', 20, 'rang', 1, 'effectif', 1, 'mention', 'x', 'lignes', '[]'::jsonb)));
    exception when others then refuse := true;
    end;
    reset role;
  end if;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '9. un parent ne peut pas écrire de bulletin : OK'::text;
  else v_res := v_res || '9. parent : KO (écriture acceptée ou aucun parent trouvé)'::text; end if;

  raise exception E'ESSAI 235 — %/9 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
