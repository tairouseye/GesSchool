-- =====================================================================
--  Essai de la migration 241 (appel par demi-journée). À lancer APRÈS la
--  241, dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout (absences, appels
--  et alertes créés pour l'essai). Aucune alerte n'est réellement envoyée.
--
--  Attendu : « ESSAI 241 — 7/7 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_annee uuid; v_promoteur uuid; v_classe uuid; e1 uuid; v_per record; d date;
  v_res text[] := '{}'; v_ok int := 0; n int; refuse boolean;
  avant record; apres record;
begin
  select id into v_annee from annees_scolaires where ecole_id = c_ecole and courante;
  select p.profil_id into v_promoteur from proprietaires p where p.ecole_id = c_ecole
     and not exists (select 1 from profil_roles r where r.profil_id = p.profil_id and r.role = 'super_admin') limit 1;
  select * into v_per from periodes where annee_id = v_annee and date_debut is not null and date_fin is not null
   order by ordre limit 1;
  --  Un élève avec un parent relié (pour lire l'alerte), dans une classe de l'année.
  select i.eleve_id, i.classe_id into e1, v_classe from inscriptions i
   where i.ecole_id = c_ecole and i.annee_id = v_annee and i.statut in ('inscrit', 'reinscrit')
     and exists (select 1 from eleve_tuteurs et join tuteurs t on t.id = et.tuteur_id
                  where et.eleve_id = i.eleve_id and t.profil_id is not null)
   order by i.eleve_id limit 1;
  if v_per.id is null or e1 is null then raise exception 'Essai impossible : données de départ manquantes.'; end if;
  --  Trois jours de la période, choisis libres d'absence pour cet élève.
  select x::date into d from generate_series(v_per.date_debut, v_per.date_fin - 2, interval '1 day') x
   where not exists (select 1 from absences a where a.eleve_id = e1 and a.date_abs between x::date and x::date + 2)
   order by x limit 1;
  if d is null then raise exception 'Essai impossible : pas trois jours libres dans la période.'; end if;

  -- 1. Tout l'existant est « journée » : rien ne change pour les écoles.
  select count(*) into n from absences where moment <> 'journee';
  select n + count(*) into n from appels_valides where moment <> 'journee';
  if n = 0 then v_ok := v_ok + 1; v_res := v_res || '1. absences et appels existants : « journée » : OK'::text;
  else v_res := v_res || format('1. existant : KO (%s ligne(s) hors journée)', n); end if;

  select * into avant from absences_periode(e1, v_per.id);

  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 2. Matin et après-midi : deux feuilles le même jour pour la même classe.
  insert into appels_valides (ecole_id, classe_id, date_appel, moment, valide_par, valide_le)
  values (c_ecole, v_classe, d, 'matin', v_promoteur, now()), (c_ecole, v_classe, d, 'apres_midi', v_promoteur, now());
  v_ok := v_ok + 1; v_res := v_res || '2. appel du matin et de l''après-midi le même jour : OK'::text;

  -- 3. Deux fois la feuille du matin : refusé.
  refuse := false;
  begin
    insert into appels_valides (ecole_id, classe_id, date_appel, moment, valide_par, valide_le)
    values (c_ecole, v_classe, d, 'matin', v_promoteur, now());
  exception when others then refuse := true; end;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '3. deux feuilles du matin : refusé : OK'::text;
  else v_res := v_res || '3. doublon : KO (accepté)'::text; end if;

  -- 4. Un moment inconnu est refusé.
  refuse := false;
  begin
    insert into absences (ecole_id, eleve_id, classe_id, type, date_abs, statut, moment)
    values (c_ecole, e1, v_classe, 'absence', d, 'non_justifie', 'soir');
  exception when others then refuse := true; end;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '4. moment « soir » : refusé : OK'::text;
  else v_res := v_res || '4. moment : KO (accepté)'::text; end if;

  -- 5. Absent le matin et en retard l'après-midi, le même jour : les deux coexistent.
  insert into absences (ecole_id, eleve_id, classe_id, type, date_abs, statut, moment)
  values (c_ecole, e1, v_classe, 'absence', d, 'non_justifie', 'matin'),
         (c_ecole, e1, v_classe, 'retard', d, 'non_justifie', 'apres_midi');
  select count(*) into n from absences where eleve_id = e1 and date_abs = d;
  if n = 2 then v_ok := v_ok + 1; v_res := v_res || '5. absent le matin + retard l''après-midi : OK'::text;
  else v_res := v_res || format('5. coexistence : KO (%s ligne(s))', n); end if;

  -- 6. L'alerte aux parents dit le moment (lue en propriétaire : un parent
  --    seul lit ses alertes).
  reset role;
  select count(*) into n from notifications where eleve_id = e1 and message like 'Le matin du %'
     and message like '%' || to_char(d, 'DD/MM/YYYY');
  if n >= 1 then v_ok := v_ok + 1; v_res := v_res || '6. alerte parent « Le matin du … » : OK'::text;
  else v_res := v_res || '6. alerte : KO (pas de « Le matin du »)'::text; end if;

  -- 7. Bulletin : une journée = 2 demi-journées, un matin = 1 ; retards un par un.
  insert into absences (ecole_id, eleve_id, classe_id, type, date_abs, statut, moment)
  values (c_ecole, e1, v_classe, 'absence', d + 1, 'justifie', 'journee');
  select * into apres from absences_periode(e1, v_per.id);
  if apres.absences - avant.absences = 3 and apres.justifiees - avant.justifiees = 2
     and apres.retards - avant.retards = 1 then
    v_ok := v_ok + 1; v_res := v_res || '7. bulletin : 1 matin + 1 journée = 3 demi-journées (2 justifiées), 1 retard : OK'::text;
  else v_res := v_res || format('7. bulletin : KO (+%s absences, +%s justifiées, +%s retards)',
                                apres.absences - avant.absences, apres.justifiees - avant.justifiees, apres.retards - avant.retards); end if;

  raise exception E'ESSAI 241 — %/7 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
