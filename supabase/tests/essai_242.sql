-- =====================================================================
--  Essai de la migration 242 (solidité technique). À lancer APRÈS la 242,
--  dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout (fiches
--  enseignants modifiées pour l'essai, fonction d'essai créée).
--
--  Attendu : « ESSAI 242 — 8/8 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_annee uuid; v_promoteur uuid; v_email text; v_per uuid; v_classes uuid[];
  v_ens1 uuid; v_ens2 uuid; r1 text; r2 text; r3 text;
  v_res text[] := '{}'; v_ok int := 0; n int; m int;
begin
  select id into v_annee from annees_scolaires where ecole_id = c_ecole and courante;
  select p.profil_id into v_promoteur from proprietaires p where p.ecole_id = c_ecole
     and not exists (select 1 from profil_roles r where r.profil_id = p.profil_id and r.role = 'super_admin') limit 1;
  select lower(email) into v_email from auth.users where id = v_promoteur;
  select id into v_per from periodes where annee_id = v_annee order by ordre limit 1;
  select array_agg(id order by libelle) into v_classes from classes where ecole_id = c_ecole and annee_id = v_annee;
  select id into v_ens1 from enseignants where ecole_id = c_ecole and profil_id is null order by id limit 1;
  select id into v_ens2 from enseignants where ecole_id = c_ecole and profil_id is null and id <> v_ens1 order by id limit 1;
  if v_promoteur is null or v_email is null or v_per is null or v_ens2 is null then
    raise exception 'Essai impossible : données de départ manquantes.';
  end if;

  -- 1. Plus aucune action ni déclencheur à droits élevés appelable sans connexion.
  select count(*) into n from pg_proc p
   where p.pronamespace = 'public'::regnamespace and p.prosecdef and has_function_privilege('anon', p.oid, 'EXECUTE')
     and (p.prorettype = 'trigger'::regtype or p.proname in ('admin_set_abonnement', 'admin_set_modules', 'admin_set_statut',
          'assurer_exercices', 'comptabiliser_exercice', 'comptabiliser_piece', 'supprimer_piece', 'soldes_comptes',
          'creer_ecole_et_admin', 'decider_acces', 'mes_demandes_acces', 'mon_dossier_etudiant'));
  if n = 0 then v_ok := v_ok + 1; v_res := v_res || '1. actions et déclencheurs fermés aux visiteurs : OK'::text;
  else v_res := v_res || format('1. visiteurs : KO (%s encore ouverte(s))', n); end if;

  -- 2. Ce qui sert avant la connexion reste ouvert ; les comptes connectés gardent leurs actions.
  if has_function_privilege('anon', 'public.verifier_document(text)', 'EXECUTE')
     and has_function_privilege('anon', 'public.encarts_connexion()', 'EXECUTE')
     and has_function_privilege('anon', 'public.suivre_candidature(text)', 'EXECUTE')
     and has_function_privilege('authenticated', 'public.creer_ecole_et_admin(text,text,text,type_cycle[],text,text,text,text,text,text,text,date,date,text,text,text,text)', 'EXECUTE')
     and (select bool_and(has_function_privilege('authenticated', p.oid, 'EXECUTE')) from pg_proc p
           where p.pronamespace = 'public'::regnamespace and p.proname in ('comptabiliser_piece', 'soldes_comptes', 'admin_set_modules')) then
    v_ok := v_ok + 1; v_res := v_res || '2. vérification QR, encarts, candidature ouverts ; actions gardées pour les connectés : OK'::text;
  else v_res := v_res || '2. droits : KO'::text; end if;

  -- 3. Une fonction NOUVELLE n'est plus ouverte aux visiteurs d'office.
  create function public.zz_essai_242() returns int language sql as 'select 1';
  if not has_function_privilege('anon', 'public.zz_essai_242()', 'EXECUTE')
     and has_function_privilege('authenticated', 'public.zz_essai_242()', 'EXECUTE') then
    v_ok := v_ok + 1; v_res := v_res || '3. nouvelle fonction : fermée aux visiteurs, ouverte aux connectés : OK'::text;
  else v_res := v_res || '3. droits par défaut : KO'::text; end if;

  -- 4. Les 30 index sont là.
  select count(*) into n from pg_indexes where schemaname = 'public' and indexname in (
    'absences_classe_id_idx', 'absences_saisi_par_idx', 'affectations_annee_id_idx', 'affectations_enseignant_id_idx',
    'affectations_matiere_id_idx', 'bulletin_lignes_matiere_id_idx', 'bulletins_periode_id_idx', 'bulletins_publie_par_idx',
    'bulletins_valide_par_idx', 'cahier_textes_enseignant_id_idx', 'cahier_textes_matiere_id_idx', 'classes_prof_principal_id_idx',
    'classes_serie_id_idx', 'documents_annee_id_idx', 'documents_cree_par_idx', 'documents_eleve_id_idx', 'documents_periode_id_idx',
    'eleve_tuteurs_tuteur_id_idx', 'emplois_du_temps_enseignant_id_idx', 'emplois_du_temps_matiere_id_idx',
    'evaluations_enseignant_id_idx', 'evaluations_matiere_id_idx', 'evaluations_periode_id_idx', 'factures_annee_id_idx',
    'factures_tuteur_id_idx', 'inscriptions_annee_id_idx', 'messages_auteur_id_idx', 'notifications_eleve_id_idx',
    'paiements_encaisse_par_idx', 'tuteurs_profil_id_idx');
  if n = 30 then v_ok := v_ok + 1; v_res := v_res || '4. 30 index des tables les plus lues : OK'::text;
  else v_res := v_res || format('4. index : KO (%s/30)', n); end if;

  -- 5. Plus aucune règle d'accès ne relit l'utilisateur ligne à ligne.
  select count(*) into n from pg_policies where schemaname = 'public'
     and regexp_replace(coalesce(qual, '') || ' ' || coalesce(with_check, ''),
                        '\(\s*SELECT auth\.(uid|role)\(\) AS (uid|role)\s*\)', '', 'gi') ~ 'auth\.(uid|role)\(\)';
  if n = 0 then v_ok := v_ok + 1; v_res := v_res || '5. règles d''accès : utilisateur lu une fois par requête : OK'::text;
  else v_res := v_res || format('5. règles : KO (%s encore ligne à ligne)', n); end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 6. « Toutes les classes » en un appel : mêmes chiffres que classe par classe.
  select count(*) into n from etat_bulletins_periode(v_per, v_classes);
  select count(*) into m from etat_bulletins_periode(v_per, v_classes) t,
         lateral etat_bulletins(t.classe_id, v_per) e
   where (t.brouillon, t.valide, t.publie, t.consultes) = (e.brouillon, e.valide, e.publie, e.consultes)
     and ((t.valide + t.publie > 0) = (t.calcul is not null));
  if n = coalesce(array_length(v_classes, 1), 0) and m = n then
    v_ok := v_ok + 1; v_res := v_res || format('6. état de %s classes en un appel, identique : OK', n);
  else v_res := v_res || format('6. toutes les classes : KO (%s lignes, %s identiques, %s classes)', n, m, array_length(v_classes, 1)); end if;
  reset role;

  -- 7. Rattachement : une fiche libre à l'e-mail du compte → reliée, puis « déjà ».
  update enseignants set email = v_email where id = v_ens1;
  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r1 := rattacher_mon_enseignant();
  r2 := rattacher_mon_enseignant();
  reset role;
  if r1 = 'relie' and r2 = 'deja' and (select profil_id from enseignants where id = v_ens1) = v_promoteur then
    v_ok := v_ok + 1; v_res := v_res || '7. fiche reliée au compte une fois, reconnue ensuite : OK'::text;
  else v_res := v_res || format('7. rattachement : KO (%s puis %s)', r1, r2); end if;

  -- 8. Deux fiches au même e-mail : on ne devine pas.
  update enseignants set profil_id = null where id = v_ens1;
  update enseignants set email = v_email where id = v_ens2;
  set local role authenticated;
  r3 := rattacher_mon_enseignant();
  reset role;
  if r3 = 'doublon' and (select count(*) from enseignants where id in (v_ens1, v_ens2) and profil_id is not null) = 0 then
    v_ok := v_ok + 1; v_res := v_res || '8. deux fiches au même e-mail : aucune reliée, « doublon » signalé : OK'::text;
  else v_res := v_res || format('8. doublon : KO (%s)', r3); end if;

  raise exception E'ESSAI 242 — %/8 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
