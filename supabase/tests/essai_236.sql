-- =====================================================================
--  Essai de la migration 236 (bulletins justes et figés). À lancer APRÈS la
--  236, dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout. Rien ne reste en
--  base, et aucune notification push ne part (elles ne partent qu'après
--  validation de la transaction, qui n'a jamais lieu ici).
--  L'essai ne touche qu'UN bulletin, créé pour l'occasion.
--
--  Attendu : « ESSAI 236 — 10/10 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_annee uuid; v_classe uuid; v_periode uuid; v_eleve uuid; v_mat uuid;
  v_promoteur uuid; v_eval uuid; v_bul uuid;
  v_res text[] := '{}'; v_ok int := 0; n int; n0 int; refuse boolean; msg text;
begin
  select id into v_annee from annees_scolaires where ecole_id = c_ecole and courante;
  --  La DERNIÈRE période, et un élève qui n'y a PAS encore de bulletin :
  --  l'essai ne doit jamais tomber sur un vrai bulletin déjà publié.
  select id into v_periode from periodes where ecole_id = c_ecole and annee_id = v_annee order by ordre desc limit 1;
  select i.classe_id, i.eleve_id into v_classe, v_eleve
    from inscriptions i
    join eleve_tuteurs et on et.eleve_id = i.eleve_id
    join tuteurs tu on tu.id = et.tuteur_id and tu.profil_id is not null
   where i.ecole_id = c_ecole and i.annee_id = v_annee and i.statut in ('inscrit', 'reinscrit')
     and not exists (select 1 from bulletins b where b.eleve_id = i.eleve_id and b.periode_id = v_periode)
   limit 1;
  select id into v_mat from matieres where ecole_id = c_ecole limit 1;
  select p.profil_id into v_promoteur from proprietaires p where p.ecole_id = c_ecole
     and not exists (select 1 from profil_roles r where r.profil_id = p.profil_id and r.role = 'super_admin') limit 1;
  if v_classe is null or v_periode is null or v_mat is null or v_promoteur is null then
    raise exception 'Essai impossible : données de départ manquantes.';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  set local role authenticated;

  insert into evaluations (ecole_id, classe_id, periode_id, matiere_id, type, bareme, coefficient)
  values (c_ecole, v_classe, v_periode, v_mat, 'devoir', 20, 1) returning id into v_eval;

  -- 1. 25 sur 20 est refusé, avec un message clair.
  refuse := false;
  begin
    insert into notes (ecole_id, evaluation_id, eleve_id, valeur) values (c_ecole, v_eval, v_eleve, 25);
  exception when others then refuse := true; msg := sqlerrm;
  end;
  if refuse and msg like 'Note hors barème : 25 sur 20%' then v_ok := v_ok + 1; v_res := v_res || ('1. 25/20 refusé (« ' || msg || ' ») : OK');
  else v_res := v_res || format('1. 25/20 : KO (refusé %s, %s)', refuse, coalesce(msg, '—')); end if;

  -- 2. 20 sur 20 passe ; une note négative est refusée.
  insert into notes (ecole_id, evaluation_id, eleve_id, valeur) values (c_ecole, v_eval, v_eleve, 20);
  refuse := false;
  begin
    update notes set valeur = -1 where evaluation_id = v_eval and eleve_id = v_eleve;
  exception when others then refuse := true;
  end;
  select count(*) into n from notes where evaluation_id = v_eval and valeur = 20;
  if refuse and n = 1 then v_ok := v_ok + 1; v_res := v_res || '2. 20/20 accepté, -1 refusé : OK'::text;
  else v_res := v_res || format('2. bornes : KO (refusé %s, %s note à 20)', refuse, n); end if;

  -- 3. On ne baisse pas un barème sous une note déjà saisie.
  refuse := false;
  begin
    update evaluations set bareme = 10 where id = v_eval;
  exception when others then refuse := true;
  end;
  update evaluations set bareme = 40 where id = v_eval;   -- remonter, lui, est libre
  if refuse then v_ok := v_ok + 1; v_res := v_res || '3. barème 20 → 10 refusé (note de 20 saisie), 20 → 40 accepté : OK'::text;
  else v_res := v_res || '3. barème : KO (baisse acceptée)'::text; end if;

  -- Un bulletin neuf, en brouillon, pour la suite.
  perform enregistrer_bulletins(v_classe, v_periode, jsonb_build_array(jsonb_build_object(
    'eleve_id', v_eleve, 'moyenne', 12.5, 'rang', 3, 'effectif', 30, 'mention', 'Assez Bien',
    'lignes', jsonb_build_array(jsonb_build_object('matiere_id', v_mat, 'moyenne', 13, 'coefficient', 2, 'appreciation', 'Bien')))));
  select id into v_bul from bulletins where eleve_id = v_eleve and periode_id = v_periode;

  -- 4. En brouillon, il se corrige librement.
  update bulletins set moyenne_generale = 12.75 where id = v_bul;
  select count(*) into n from bulletins where id = v_bul and moyenne_generale = 12.75;
  if n = 1 then v_ok := v_ok + 1; v_res := v_res || '4. brouillon : modifiable : OK'::text;
  else v_res := v_res || '4. brouillon : KO'::text; end if;

  -- 5. 🔴 Validé : la moyenne ne se change plus, même par la direction.
  update bulletins set statut = 'valide' where id = v_bul;
  refuse := false;
  begin
    update bulletins set moyenne_generale = 19 where id = v_bul;
  exception when others then refuse := true;
  end;
  if refuse then v_ok := v_ok + 1; v_res := v_res || '5. validé : moyenne figée : OK'::text;
  else v_res := v_res || '5. validé : KO (moyenne modifiée)'::text; end if;

  -- 6. 🔴 Validé : ré-enregistrer (lignes, appréciations) est refusé en bloc.
  refuse := false;
  begin
    perform enregistrer_bulletins(v_classe, v_periode, jsonb_build_array(jsonb_build_object(
      'eleve_id', v_eleve, 'moyenne', 12.75, 'rang', 3, 'effectif', 30, 'mention', 'Assez Bien',
      'lignes', jsonb_build_array(jsonb_build_object('matiere_id', v_mat, 'moyenne', 14, 'coefficient', 2)))));
  exception when others then refuse := true;
  end;
  select count(*) into n from bulletin_lignes where bulletin_id = v_bul and moyenne = 13 and appreciation = 'Bien';
  if refuse and n = 1 then v_ok := v_ok + 1; v_res := v_res || '6. validé : lignes figées, rien n''a bougé : OK'::text;
  else v_res := v_res || format('6. lignes : KO (refusé %s, ligne intacte %s)', refuse, n); end if;

  -- 7. La consultation par la famille reste possible.
  update bulletins set consulte_le = now() where id = v_bul;
  select count(*) into n from bulletins where id = v_bul and consulte_le is not null;
  if n = 1 then v_ok := v_ok + 1; v_res := v_res || '7. « consulté le » reste libre : OK'::text;
  else v_res := v_res || '7. consultation : KO'::text; end if;

  -- 8. Publier prévient la famille (« Bulletin disponible »).
  reset role;
  select count(*) into n0 from notifications where eleve_id = v_eleve and categorie = 'bulletin';
  set local role authenticated;
  update bulletins set statut = 'publie' where id = v_bul;
  reset role;
  select count(*) into n from notifications where eleve_id = v_eleve and categorie = 'bulletin' and titre = 'Bulletin disponible';
  if n > n0 then v_ok := v_ok + 1; v_res := v_res || format('8. publication : %s alerte(s) « Bulletin disponible » : OK', n - n0);
  else v_res := v_res || '8. publication : KO (aucune alerte)'::text; end if;

  -- 9. Rouvert (retour en brouillon), il se corrige à nouveau.
  set local role authenticated;
  update bulletins set statut = 'brouillon' where id = v_bul;
  update bulletins set moyenne_generale = 13 where id = v_bul;
  select count(*) into n from bulletins where id = v_bul and moyenne_generale = 13;
  if n = 1 then v_ok := v_ok + 1; v_res := v_res || '9. rouvert : de nouveau modifiable : OK'::text;
  else v_res := v_res || '9. rouvrir : KO'::text; end if;

  -- 10. Supprimer un bulletin validé emporte ses lignes (cascade non bloquée).
  update bulletins set statut = 'valide' where id = v_bul;
  refuse := false;
  begin
    delete from bulletins where id = v_bul;
  exception when others then refuse := true; msg := sqlerrm;
  end;
  select count(*) into n from bulletin_lignes where bulletin_id = v_bul;
  if not refuse and n = 0 then v_ok := v_ok + 1; v_res := v_res || '10. suppression d''un bulletin validé : lignes emportées : OK'::text;
  else v_res := v_res || format('10. cascade : KO (%s)', coalesce(msg, n || ' ligne(s) restantes')); end if;
  reset role;

  raise exception E'ESSAI 236 — %/10 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
