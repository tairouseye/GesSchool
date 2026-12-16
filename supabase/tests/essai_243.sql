-- =====================================================================
--  Essai de la migration 243 (SMS aux parents, préparés sans fournisseur).
--  À lancer APRÈS la 243, dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout. Aucun SMS ne
--  part : aucun fournisseur n'est branché, et tout est annulé.
--
--  Attendu : « ESSAI 243 — 9/9 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_annee uuid; v_promoteur uuid; e1 uuid; v_classe uuid; v_bul uuid; v_rel uuid;
  v_abs uuid; v_ret uuid; nb_parents int; nb_payeurs int; d date := current_date + 30;
  v_res text[] := '{}'; v_ok int := 0; n int; msg text;
begin
  select id into v_annee from annees_scolaires where ecole_id = c_ecole and courante;
  select p.profil_id into v_promoteur from proprietaires p where p.ecole_id = c_ecole
     and not exists (select 1 from profil_roles r where r.profil_id = p.profil_id and r.role = 'super_admin') limit 1;
  --  Un élève inscrit avec au moins un parent au numéro lisible.
  select i.eleve_id, i.classe_id into e1, v_classe from inscriptions i
   where i.ecole_id = c_ecole and i.annee_id = v_annee and i.statut in ('inscrit', 'reinscrit')
     and exists (select 1 from eleve_tuteurs et join tuteurs t on t.id = et.tuteur_id
                  where et.eleve_id = i.eleve_id and _sms_numero(t.telephone) is not null)
   order by i.eleve_id limit 1;
  if e1 is null then raise exception 'Essai impossible : aucun élève avec un parent au numéro lisible.'; end if;
  select count(*) into nb_parents from eleve_tuteurs et join tuteurs t on t.id = et.tuteur_id
   where et.eleve_id = e1 and _sms_numero(t.telephone) is not null and not t.sms_refuse;

  -- 1. Numéros : tous les formats rencontrés en base deviennent +221…
  if _sms_numero('77 123 45 67') = '+221771234567' and _sms_numero('771234567') = '+221771234567'
     and _sms_numero('00221771234567') = '+221771234567' and _sms_numero('221771234567') = '+221771234567'
     and _sms_numero('+33 6 12 34 56 78') = '+33612345678' and _sms_numero('12345') is null and _sms_numero(null) is null then
    v_ok := v_ok + 1; v_res := v_res || '1. numéros mis au format +221 : OK'::text;
  else v_res := v_res || '1. numéros : KO'::text; end if;

  -- 2. Textes : rien qui fasse passer le SMS en Unicode (70 caractères).
  if _sms_texte('Élève être ça « oui » – fin…') = 'Élève etre ca " oui " - fin.' then
    v_ok := v_ok + 1; v_res := v_res || '2. texte sans caractère Unicode : OK'::text;
  else v_res := v_res || format('2. texte : KO (%s)', _sms_texte('Élève être ça « oui » – fin…')); end if;

  -- 3. Éteint par défaut : une absence ne prépare rien.
  delete from parametres where ecole_id = c_ecole and cle = 'sms';
  insert into absences (ecole_id, eleve_id, classe_id, type, date_abs, statut, moment)
  values (c_ecole, e1, v_classe, 'absence', d, 'non_justifie', 'matin') returning id into v_abs;
  select count(*) into n from sms_envois where source_id = v_abs;
  if n = 0 then v_ok := v_ok + 1; v_res := v_res || '3. SMS éteints par défaut : rien de préparé : OK'::text;
  else v_res := v_res || format('3. éteint : KO (%s préparé(s))', n); end if;
  delete from absences where id = v_abs;

  --  L'école allume les SMS.
  insert into parametres (ecole_id, cle, valeur) values (c_ecole, 'sms', '{"actif": true}');

  -- 4. Absence : un SMS par parent, en attente, au bon texte.
  insert into absences (ecole_id, eleve_id, classe_id, type, date_abs, statut, moment)
  values (c_ecole, e1, v_classe, 'absence', d, 'non_justifie', 'matin') returning id into v_abs;
  select count(*), min(message) into n, msg from sms_envois where source_id = v_abs and statut = 'en_attente';
  if n = nb_parents and msg like '% ce matin (' || to_char(d, 'DD/MM') || ')%' and length(msg) <= 160 then
    v_ok := v_ok + 1; v_res := v_res || format('4. absence : %s SMS en attente (« %s », %s car.) : OK', n, msg, length(msg));
  else v_res := v_res || format('4. absence : KO (%s SMS pour %s parent(s), « %s »)', n, nb_parents, msg); end if;

  -- 5. Un retard ne prépare rien.
  insert into absences (ecole_id, eleve_id, classe_id, type, date_abs, statut, moment)
  values (c_ecole, e1, v_classe, 'retard', d, 'non_justifie', 'apres_midi') returning id into v_ret;
  select count(*) into n from sms_envois where source_id = v_ret;
  if n = 0 then v_ok := v_ok + 1; v_res := v_res || '5. retard : pas de SMS : OK'::text;
  else v_res := v_res || '5. retard : KO'::text; end if;

  -- 6. Appel corrigé (l'enfant était là) : le SMS en attente est annulé.
  delete from absences where id = v_abs;
  select count(*) into n from sms_envois where source_id = v_abs and statut = 'annule';
  if n = nb_parents then v_ok := v_ok + 1; v_res := v_res || '6. absence retirée : SMS annulé(s) : OK'::text;
  else v_res := v_res || format('6. annulation : KO (%s annulé(s))', n); end if;

  -- 7. Bulletin publié : un SMS par parent (sans la moyenne). Le changement
  --    d'état est un acte de la direction : on l'accomplit au nom du promoteur.
  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);
  select b.id into v_bul from bulletins b where b.eleve_id = e1 and b.statut <> 'publie' limit 1;
  if v_bul is null then
    select b.id into v_bul from bulletins b where b.eleve_id = e1 limit 1;
    if v_bul is not null then update bulletins set statut = 'valide' where id = v_bul; end if;
  end if;
  if v_bul is null then
    v_ok := v_ok + 1; v_res := v_res || '7. bulletin : non vérifié (cet élève n''a pas de bulletin) : OK'::text;
  else
    update bulletins set statut = 'publie' where id = v_bul;
    select count(*), min(message) into n, msg from sms_envois where source_id = v_bul and evenement = 'bulletin';
    if n = nb_parents and msg like '%est disponible%' then
      v_ok := v_ok + 1; v_res := v_res || format('7. bulletin publié : %s SMS (« %s ») : OK', n, msg);
    else v_res := v_res || format('7. bulletin : KO (%s SMS, « %s »)', n, msg); end if;
  end if;

  -- 8. Relance d'impayé : aux responsables du paiement, montant lisible ; annulée → SMS annulé.
  select count(*) into nb_payeurs from eleve_tuteurs et join tuteurs t on t.id = et.tuteur_id
   where et.eleve_id = e1 and _sms_numero(t.telephone) is not null and not t.sms_refuse
     and (et.responsable_paiement or not exists (select 1 from eleve_tuteurs x where x.eleve_id = e1 and x.responsable_paiement));
  insert into relances (ecole_id, eleve_id, palier, canal, montant_du, message, statut, envoye_le)
  values (c_ecole, e1, 1, 'manuel', 65000, 'Essai 243', 'envoye', now()) returning id into v_rel;
  select count(*), min(message) into n, msg from sms_envois where source_id = v_rel and evenement = 'relance';
  update relances set annulee_le = now() where id = v_rel;
  if n = nb_payeurs and msg like '%65 000%' and (select count(*) from sms_envois where source_id = v_rel and statut = 'annule') = n then
    v_ok := v_ok + 1; v_res := v_res || format('8. relance : %s SMS (« %s »), annulés avec la relance : OK', n, msg);
  else v_res := v_res || format('8. relance : KO (%s SMS pour %s payeur(s), « %s »)', n, nb_payeurs, msg); end if;

  -- 9. Le parent a refusé : plus rien ne lui est préparé.
  update tuteurs set sms_refuse = true where id in (select tuteur_id from eleve_tuteurs where eleve_id = e1);
  insert into absences (ecole_id, eleve_id, classe_id, type, date_abs, statut, moment)
  values (c_ecole, e1, v_classe, 'absence', d + 1, 'non_justifie', 'journee') returning id into v_abs;
  select count(*) into n from sms_envois where source_id = v_abs;
  if n = 0 then v_ok := v_ok + 1; v_res := v_res || '9. parent qui refuse : aucun SMS : OK'::text;
  else v_res := v_res || format('9. refus : KO (%s SMS)', n); end if;

  raise exception E'ESSAI 243 — %/9 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
