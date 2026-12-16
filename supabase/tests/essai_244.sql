-- =====================================================================
--  Essai de la migration 244 (questionnaire WhatsApp + menu par semaine).
--  À lancer APRÈS la 244, dans l'éditeur SQL.
--
--  ⚠️ LE RÉSULTAT S'AFFICHE EN « ERREUR », C'EST VOULU : le bloc finit par
--  une exception qui affiche les contrôles ET annule tout (aucune réponse
--  ni aucun menu d'essai ne reste en base).
--
--  Attendu : « ESSAI 244 — 8/8 OK (tout est annulé) ».
-- =====================================================================
do $$
declare
  c_ecole constant uuid := '72e0a623-1a12-4b57-b8c8-62e57b00fa61';   -- Tut'Tank
  v_parent uuid; v_eleve uuid; v_autre_eleve uuid; v_promoteur uuid;
  v_lundi date := (current_date + 70) - ((extract(isodow from current_date + 70))::int - 1);
  v_res text[] := '{}'; v_ok int := 0; n int; j jsonb; s text[]; refus boolean;
begin
  --  Un parent qui a un compte, et un de ses enfants.
  select t.profil_id, et.eleve_id into v_parent, v_eleve
    from tuteurs t join eleve_tuteurs et on et.tuteur_id = t.id
   where t.ecole_id = c_ecole and t.profil_id is not null limit 1;
  if v_parent is null then raise exception 'Essai impossible : aucun parent avec un compte à Tut''Tank.'; end if;
  --  Un élève de l'école qui n'est PAS à lui.
  select e.id into v_autre_eleve from eleves e
   where e.ecole_id = c_ecole
     and not exists (select 1 from eleve_tuteurs et join tuteurs t on t.id = et.tuteur_id
                      where et.eleve_id = e.id and t.profil_id = v_parent) limit 1;
  select p.profil_id into v_promoteur from proprietaires p where p.ecole_id = c_ecole
     and not exists (select 1 from profil_roles r where r.profil_id = p.profil_id and r.role = 'super_admin') limit 1;

  -- === Au nom du PARENT ===
  perform set_config('request.jwt.claims', json_build_object('sub', v_parent, 'role', 'authenticated')::text, true);

  -- 1. Avant de répondre : pas de date de réponse.
  j := mon_choix_whatsapp();
  if j is not null and j->>'repondu_le' is null then v_ok := v_ok + 1; v_res := v_res || format('1. pas encore répondu, numéro proposé « %s » : OK', j->>'numero');
  else v_res := v_res || format('1. KO (%s) — ce parent a peut-être déjà répondu', j); end if;

  -- 2. Enregistrer : sujets inconnus et doublons écartés, ordre de la liste.
  perform enregistrer_choix_whatsapp(' 77 123 45 67 ', array['paiements', 'pirate', 'annonces', 'annonces'], '  ');
  j := mon_choix_whatsapp();
  if j->'sujets' = '["annonces", "paiements"]'::jsonb and j->>'numero' = '77 123 45 67' and j->>'autre' is null and j->>'repondu_le' is not null then
    v_ok := v_ok + 1; v_res := v_res || '2. réponse enregistrée et nettoyée : OK'::text;
  else v_res := v_res || format('2. KO (%s)', j); end if;

  -- 3. Toutes ses fiches (plusieurs écoles possibles) portent la réponse.
  select count(*) into n from tuteurs where profil_id = v_parent and whatsapp_repondu_le is null;
  if n = 0 then v_ok := v_ok + 1; v_res := v_res || '3. toutes ses fiches à jour : OK'::text;
  else v_res := v_res || format('3. KO (%s fiche(s) sans réponse)', n); end if;

  -- 4. Le parent ne lit PAS les réponses de l'école.
  refus := false;
  begin perform * from choix_whatsapp_ecole(); exception when others then refus := true; end;
  if refus then v_ok := v_ok + 1; v_res := v_res || '4. parent : réponses de l''école refusées : OK'::text;
  else v_res := v_res || '4. KO : le parent lit les réponses de l''école'::text; end if;

  -- 5. Menu : le parent voit la semaine de son enfant (jour vide écarté), depuis n'importe quel jour.
  insert into cantine_menus (ecole_id, semaine, jour, plats) values
    (c_ecole, v_lundi, 1, 'Thieboudienne'), (c_ecole, v_lundi, 2, 'Riz au poisson'), (c_ecole, v_lundi, 3, '   ')
  on conflict (ecole_id, semaine, jour) do update set plats = excluded.plats;
  select count(*) into n from enfant_menu_semaine(v_eleve, v_lundi + 3);
  if n = 2 then v_ok := v_ok + 1; v_res := v_res || '5. menu de la semaine (2 jours remplis) : OK'::text;
  else v_res := v_res || format('5. KO (%s jour(s))', n); end if;

  -- 6. Le menu passe par l'enfant : un élève qui n'est pas le sien est refusé.
  refus := false;
  if v_autre_eleve is null then refus := true;
  else begin perform * from enfant_menu_semaine(v_autre_eleve, v_lundi); exception when others then refus := true; end;
  end if;
  if refus then v_ok := v_ok + 1; v_res := v_res || '6. élève d''un autre parent refusé : OK'::text;
  else v_res := v_res || '6. KO : menu lu pour un élève qui n''est pas le sien'::text; end if;

  -- === Au nom du PROMOTEUR ===
  perform set_config('request.jwt.claims', json_build_object('sub', v_promoteur, 'role', 'authenticated')::text, true);

  -- 7. L'école voit la réponse du parent.
  select sujets into s from choix_whatsapp_ecole() c join tuteurs t on t.id = c.tuteur_id where t.profil_id = v_parent limit 1;
  if s = array['annonces', 'paiements'] then v_ok := v_ok + 1; v_res := v_res || '7. l''école voit la réponse : OK'::text;
  else v_res := v_res || format('7. KO (%s)', s); end if;

  -- 8. … et seulement ses parents à elle.
  select count(*) into n from choix_whatsapp_ecole() c join tuteurs t on t.id = c.tuteur_id where t.ecole_id <> c_ecole;
  if n = 0 then v_ok := v_ok + 1; v_res := v_res || '8. aucun parent d''une autre école : OK'::text;
  else v_res := v_res || format('8. KO (%s parent(s) d''ailleurs)', n); end if;

  raise exception E'ESSAI 244 — %/8 OK (tout est annulé)\n%', v_ok, array_to_string(v_res, E'\n');
end $$;
