-- =====================================================================
--  Essai de la migration 238 (emplois du temps en minutes). À lancer APRÈS
--  la 238, dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout. L'essai travaille
--  le DIMANCHE (jour 7), où aucune école n'a cours : il ne touche à aucun
--  vrai créneau.
--
--  Attendu : « ESSAI 238 — 9/9 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_annee uuid; v_promoteur uuid; v_classe uuid; v_classe2 uuid; v_mat uuid; v_ens uuid;
  v_res text[] := '{}'; v_ok int := 0; n int; refuse boolean; msg text;
begin
  select id into v_annee from annees_scolaires where ecole_id = c_ecole and courante;
  select p.profil_id into v_promoteur from proprietaires p where p.ecole_id = c_ecole
     and not exists (select 1 from profil_roles r where r.profil_id = p.profil_id and r.role = 'super_admin') limit 1;
  select id into v_classe from classes where ecole_id = c_ecole and annee_id = v_annee order by libelle limit 1;
  select id into v_classe2 from classes where ecole_id = c_ecole and annee_id = v_annee and id <> v_classe order by libelle limit 1;
  select id into v_mat from matieres where ecole_id = c_ecole limit 1;
  select id into v_ens from enseignants where ecole_id = c_ecole limit 1;
  if v_classe is null or v_classe2 is null or v_mat is null then raise exception 'Essai impossible : données de départ manquantes.'; end if;

  -- 0. Les créneaux existants respectent déjà la règle (sinon la migration gênerait les écoles).
  select count(*) into n
    from emplois_du_temps a join emplois_du_temps b
      on a.classe_id = b.classe_id and a.jour = b.jour and a.id < b.id
     and a.heure_debut < b.heure_fin and b.heure_debut < a.heure_fin
   where not (coalesce(trim(a.salle), '') ~* '^G[0-9]+$' and coalesce(trim(b.salle), '') ~* '^G[0-9]+$'
              and upper(trim(a.salle)) <> upper(trim(b.salle)));
  if n = 0 then v_ok := v_ok + 1; v_res := v_res || '1. aucun créneau existant n''enfreint la règle : OK'::text;
  else v_res := v_res || format('1. existant : KO (%s chevauchement(s) dans une même classe)', n); end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 2. Fin avant début : refusé.
  refuse := false;
  begin
    insert into emplois_du_temps (ecole_id, classe_id, jour, heure_debut, heure_fin, matiere_id)
    values (c_ecole, v_classe, 7, '09:00', '08:00', v_mat);
  exception when others then refuse := true;
  end;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '2. fin avant début : refusé : OK'::text;
  else v_res := v_res || '2. fin avant début : KO (accepté)'::text; end if;

  -- 3. 🔴 08:00–08:30 puis 08:15–08:45 dans la même classe : refusé, message clair.
  insert into emplois_du_temps (ecole_id, classe_id, jour, heure_debut, heure_fin, matiere_id, activite)
  values (c_ecole, v_classe, 7, '08:00', '08:30', v_mat, 'Essai Conjugaison');
  refuse := false; msg := null;
  begin
    insert into emplois_du_temps (ecole_id, classe_id, jour, heure_debut, heure_fin, matiere_id)
    values (c_ecole, v_classe, 7, '08:15', '08:45', v_mat);
  exception when others then refuse := true; msg := sqlerrm;
  end;
  if refuse and msg like '%Essai Conjugaison%08:00 à 08:30%' then v_ok := v_ok + 1; v_res := v_res || ('3. chevauchement refusé (« ' || msg || ' ») : OK');
  else v_res := v_res || format('3. chevauchement : KO (refusé %s, %s)', refuse, coalesce(msg, '—')); end if;

  -- 4. Bord à bord (08:30–09:00 après 08:00–08:30) : accepté.
  insert into emplois_du_temps (ecole_id, classe_id, jour, heure_debut, heure_fin, matiere_id)
  values (c_ecole, v_classe, 7, '08:30', '09:00', v_mat);
  v_ok := v_ok + 1; v_res := v_res || '4. bord à bord : accepté : OK'::text;

  -- 5. Groupes : G1 et G2 en même temps, accepté ; G1 deux fois, refusé.
  insert into emplois_du_temps (ecole_id, classe_id, jour, heure_debut, heure_fin, matiere_id, salle)
  values (c_ecole, v_classe, 7, '10:00', '10:30', v_mat, 'G1'), (c_ecole, v_classe, 7, '10:00', '10:30', v_mat, 'G2');
  refuse := false;
  begin
    insert into emplois_du_temps (ecole_id, classe_id, jour, heure_debut, heure_fin, matiere_id, salle)
    values (c_ecole, v_classe, 7, '10:15', '10:45', v_mat, 'g1');
  exception when others then refuse := true;
  end;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '5. G1 + G2 ensemble accepté, G1 en double refusé : OK'::text;
  else v_res := v_res || '5. groupes : KO (G1 en double accepté)'::text; end if;

  -- 6. 🔴 Modifier un créneau pour qu'il en chevauche un autre : refusé.
  refuse := false;
  begin
    update emplois_du_temps set heure_fin = '08:45' where classe_id = v_classe and jour = 7 and heure_debut = '08:00';
  exception when others then refuse := true;
  end;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '6. modification qui chevauche : refusée : OK'::text;
  else v_res := v_res || '6. modification : KO (acceptée)'::text; end if;

  -- 7. 🔴 Un import qui se chevauche lui-même est refusé EN BLOC : l'existant reste.
  refuse := false;
  begin
    perform remplacer_emploi_classe(v_classe, jsonb_build_array(
      jsonb_build_object('jour', 7, 'heure_debut', '14:00', 'heure_fin', '15:00', 'matiere_id', v_mat),
      jsonb_build_object('jour', 7, 'heure_debut', '14:30', 'heure_fin', '15:30', 'matiere_id', v_mat)));
  exception when others then refuse := true;
  end;
  select count(*) into n from emplois_du_temps where classe_id = v_classe and jour = 7;
  if refuse and n = 4 then v_ok := v_ok + 1; v_res := v_res || '7. import qui se chevauche : refusé, rien perdu : OK'::text;
  else v_res := v_res || format('7. import : KO (refusé %s, %s créneau(x) le dimanche)', refuse, n); end if;

  -- 8. Un enseignant dans deux classes à la fois : la base laisse faire (regroupement possible).
  if v_ens is not null then
    insert into emplois_du_temps (ecole_id, classe_id, jour, heure_debut, heure_fin, matiere_id, enseignant_id)
    values (c_ecole, v_classe, 7, '16:00', '17:00', v_mat, v_ens), (c_ecole, v_classe2, 7, '16:00', '17:00', v_mat, v_ens);
    v_ok := v_ok + 1; v_res := v_res || '8. même enseignant dans deux classes : laissé à l''école (l''écran avertit) : OK'::text;
  else v_res := v_res || '8. enseignant : non vérifié (aucun enseignant)'::text; end if;
  reset role;

  -- 9. Les volumes horaires ont tous une durée en minutes.
  select count(*) into n from volumes_horaires where minutes_semaine is null or minutes_semaine < 0;
  if n = 0 then v_ok := v_ok + 1; v_res := v_res || '9. volumes horaires : tous en minutes : OK'::text;
  else v_res := v_res || format('9. volumes : KO (%s sans durée)', n); end if;

  raise exception E'ESSAI 238 — %/9 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
