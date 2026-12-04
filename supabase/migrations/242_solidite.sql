-- =====================================================================
--  242 — Solidité technique (étape 6 de l'audit de l'espace École,
--  04/12/2026)
--
--  1. VISITEURS (P2-8). 59 fonctions à droits élevés étaient appelables
--     sans connexion. Toutes vérifient elles-mêmes qui appelle (vérifié le
--     04/12 : abonnement et modules → super-administrateur, comptabilité →
--     accès comptable, création d'école → connecté…) : aucune fuite
--     constatée. On retire tout de même l'accès aux VISITEURS des
--     ACTIONS et des déclencheurs (défense en profondeur), et on le retire
--     par défaut aux fonctions à venir.
--     Restent ouvertes aux visiteurs, parce qu'elles servent AVANT la
--     connexion : candidature en ligne (campagne_publique,
--     deposer_candidature, suivre_candidature), encarts de la page de
--     connexion, vérification d'un document par son QR ; et les petites
--     fonctions de contrôle appelées par les règles d'accès (a_role,
--     est_admin, ecole_courante…), qui ne rendent qu'un oui / non sur
--     l'appelant — les retirer ferait échouer toute lecture d'un visiteur.
--     ⚠️ DÉSORMAIS : une fonction appelée par un visiteur doit recevoir
--     `grant execute … to anon` EXPLICITEMENT dans sa migration.
--  2. INDEX DES TABLES LES PLUS LUES (P2-9) : 30 clés étrangères sans index
--     (notes, absences, bulletins, inscriptions, factures…). Les 154 autres,
--     sur des tables peu lues, ne valent pas leur coût d'écriture.
--  3. RÈGLES D'ACCÈS (P2-9) : 29 règles relisaient l'utilisateur connecté
--     à CHAQUE ligne (`auth.uid()`) ; `(select auth.uid())` le lit une fois
--     par requête. Mêmes conditions, à l'identique.
--     La fusion des 290 règles « en double » n'est PAS faite ici : chacune
--     demande une relecture de sécurité table par table.
--  4. « TOUTES LES CLASSES » EN UN APPEL (P2-7) : `etat_bulletins_periode`
--     rend l'état de chaque classe, et, pour celles qui ont des bulletins
--     arrêtés, le calcul et l'enregistré (la comparaison reste dans
--     l'application). Avant : jusqu'à trois appels par classe.
--  5. ENSEIGNANT RATTACHÉ PAR SON COMPTE (P2-19) : la base ne reconnaît un
--     enseignant que par `enseignants.profil_id`, mais l'écran le cherchait
--     aussi par e-mail — il voyait ses classes, puis la base lui refusait
--     les élèves. `rattacher_mon_enseignant()` relie une fois pour toutes la
--     fiche qui porte l'e-mail du compte, si elle est seule et libre.
--
--  Prérequis : 237.  ANNULATION : en fin de fichier.
-- =====================================================================

-- --- 1. Visiteurs --------------------------------------------------------------
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
     where p.pronamespace = 'public'::regnamespace and p.prosecdef
       and has_function_privilege('anon', p.oid, 'EXECUTE')
       and (p.prorettype = 'trigger'::regtype
            or p.proname = any (array[
              'admin_set_abonnement', 'admin_set_modules', 'admin_set_statut',
              'assurer_exercices', 'comptabiliser_exercice', 'comptabiliser_piece', 'supprimer_piece',
              'soldes_comptes', 'creer_ecole_et_admin', 'decider_acces',
              'mes_demandes_acces', 'mon_dossier_etudiant']))
  loop
    execute format('revoke execute on function %s from public, anon', f);
    --  Les actions restent ouvertes aux comptes connectés (leurs propres
    --  contrôles décident). Un déclencheur n'a besoin d'aucun droit d'appel.
    if (select prorettype from pg_proc where oid = f) <> 'trigger'::regtype then
      execute format('grant execute on function %s to authenticated', f);
    end if;
  end loop;
end $$;

--  Les fonctions à venir : plus d'accès visiteur d'office.
alter default privileges for role postgres in schema public revoke execute on functions from anon;
alter default privileges for role postgres revoke execute on functions from public;

-- --- 2. Index des tables les plus lues ------------------------------------------
create index if not exists absences_classe_id_idx            on absences (classe_id);
create index if not exists absences_saisi_par_idx            on absences (saisi_par);
create index if not exists affectations_annee_id_idx         on affectations (annee_id);
create index if not exists affectations_enseignant_id_idx    on affectations (enseignant_id);
create index if not exists affectations_matiere_id_idx       on affectations (matiere_id);
create index if not exists bulletin_lignes_matiere_id_idx    on bulletin_lignes (matiere_id);
create index if not exists bulletins_periode_id_idx          on bulletins (periode_id);
create index if not exists bulletins_publie_par_idx          on bulletins (publie_par);
create index if not exists bulletins_valide_par_idx          on bulletins (valide_par);
create index if not exists cahier_textes_enseignant_id_idx   on cahier_textes (enseignant_id);
create index if not exists cahier_textes_matiere_id_idx      on cahier_textes (matiere_id);
create index if not exists classes_prof_principal_id_idx     on classes (prof_principal_id);
create index if not exists classes_serie_id_idx              on classes (serie_id);
create index if not exists documents_annee_id_idx            on documents (annee_id);
create index if not exists documents_cree_par_idx            on documents (cree_par);
create index if not exists documents_eleve_id_idx            on documents (eleve_id);
create index if not exists documents_periode_id_idx          on documents (periode_id);
create index if not exists eleve_tuteurs_tuteur_id_idx       on eleve_tuteurs (tuteur_id);
create index if not exists emplois_du_temps_enseignant_id_idx on emplois_du_temps (enseignant_id);
create index if not exists emplois_du_temps_matiere_id_idx   on emplois_du_temps (matiere_id);
create index if not exists evaluations_enseignant_id_idx     on evaluations (enseignant_id);
create index if not exists evaluations_matiere_id_idx        on evaluations (matiere_id);
create index if not exists evaluations_periode_id_idx        on evaluations (periode_id);
create index if not exists factures_annee_id_idx             on factures (annee_id);
create index if not exists factures_tuteur_id_idx            on factures (tuteur_id);
create index if not exists inscriptions_annee_id_idx         on inscriptions (annee_id);
create index if not exists messages_auteur_id_idx            on messages (auteur_id);
create index if not exists notifications_eleve_id_idx        on notifications (eleve_id);
create index if not exists paiements_encaisse_par_idx        on paiements (encaisse_par);
create index if not exists tuteurs_profil_id_idx             on tuteurs (profil_id);

-- --- 3. Règles d'accès : l'utilisateur lu une fois par requête -------------------
--  Générées depuis pg_policies le 04/12/2026 : seule change l'écriture
--  `auth.uid()` → `(select auth.uid())` (et de même pour auth.role()).
alter policy biblio_depots_delete on public.biblio_depots
  using ((_ecole_a_depots(ecole_id) AND (_biblio_gestion(ecole_id) OR ((deposant_profil_id = (select auth.uid())) AND (statut = 'brouillon'::text)))));
alter policy biblio_depots_insert on public.biblio_depots
  with check ((_ecole_a_depots(ecole_id) AND (_biblio_gestion(ecole_id) OR (_biblio_lecteur(ecole_id) AND (deposant_profil_id = (select auth.uid())) AND (statut = ANY (ARRAY['brouillon'::text, 'soumis'::text]))))));
alter policy biblio_depots_select on public.biblio_depots
  using ((_ecole_a_depots(ecole_id) AND (_biblio_gestion(ecole_id) OR (deposant_profil_id = (select auth.uid())) OR ((statut = 'publie'::text) AND _biblio_lecteur(ecole_id)))));
alter policy biblio_depots_update on public.biblio_depots
  using ((_ecole_a_depots(ecole_id) AND (_biblio_gestion(ecole_id) OR ((deposant_profil_id = (select auth.uid())) AND (statut = ANY (ARRAY['brouillon'::text, 'a_corriger'::text]))))))
  with check ((_ecole_a_depots(ecole_id) AND (_biblio_gestion(ecole_id) OR ((deposant_profil_id = (select auth.uid())) AND (statut = ANY (ARRAY['brouillon'::text, 'soumis'::text]))))));
alter policy biblio_emprunts_select on public.biblio_emprunts
  using ((_biblio_gestion(ecole_id) OR (emprunteur_profil_id = (select auth.uid())) OR (EXISTS ( SELECT 1
   FROM eleves e
  WHERE ((e.id = biblio_emprunts.emprunteur_eleve_id) AND (e.profil_id = (select auth.uid())))))));
alter policy biblio_favoris_self on public.biblio_favoris
  using ((profil_id = (select auth.uid())))
  with check (((profil_id = (select auth.uid())) AND _biblio_lecteur(ecole_id)));
alter policy biblio_penalites_select on public.biblio_penalites
  using ((_biblio_gestion(ecole_id) OR (EXISTS ( SELECT 1
   FROM biblio_emprunts e
  WHERE ((e.id = biblio_penalites.emprunt_id) AND ((e.emprunteur_profil_id = (select auth.uid())) OR (EXISTS ( SELECT 1
           FROM eleves el
          WHERE ((el.id = e.emprunteur_eleve_id) AND (el.profil_id = (select auth.uid())))))))))));
alter policy biblio_publications_ecrire on public.biblio_publications
  using ((EXISTS ( SELECT 1
   FROM biblio_depots d
  WHERE ((d.id = biblio_publications.depot_id) AND (_biblio_gestion(d.ecole_id) OR (d.deposant_profil_id = (select auth.uid())))))))
  with check ((EXISTS ( SELECT 1
   FROM biblio_depots d
  WHERE ((d.id = biblio_publications.depot_id) AND (_biblio_gestion(d.ecole_id) OR (d.deposant_profil_id = (select auth.uid())))))));
alter policy biblio_publications_select on public.biblio_publications
  using ((EXISTS ( SELECT 1
   FROM biblio_depots d
  WHERE ((d.id = biblio_publications.depot_id) AND (_biblio_gestion(d.ecole_id) OR (d.deposant_profil_id = (select auth.uid())) OR ((d.statut = 'publie'::text) AND _biblio_lecteur(d.ecole_id)))))));
alter policy biblio_reservations_delete on public.biblio_reservations
  using ((_biblio_gestion(ecole_id) OR (profil_id = (select auth.uid()))));
alter policy biblio_reservations_insert on public.biblio_reservations
  with check ((_biblio_gestion(ecole_id) OR (_biblio_lecteur(ecole_id) AND (profil_id = (select auth.uid())))));
alter policy biblio_reservations_select on public.biblio_reservations
  using ((_biblio_gestion(ecole_id) OR (profil_id = (select auth.uid())) OR (EXISTS ( SELECT 1
   FROM eleves e
  WHERE ((e.id = biblio_reservations.eleve_id) AND (e.profil_id = (select auth.uid())))))));
alter policy biblio_reservations_update on public.biblio_reservations
  using ((_biblio_gestion(ecole_id) OR ((profil_id = (select auth.uid())) AND (statut = ANY (ARRAY['active'::text, 'disponible'::text])))))
  with check ((_biblio_gestion(ecole_id) OR ((profil_id = (select auth.uid())) AND (statut = 'annulee'::text))));
alter policy biblio_suggestions_delete on public.biblio_suggestions
  using ((_biblio_gestion(ecole_id) OR ((demandeur_profil_id = (select auth.uid())) AND (statut = 'soumise'::text))));
alter policy biblio_suggestions_insert on public.biblio_suggestions
  with check ((_biblio_gestion(ecole_id) OR (_biblio_lecteur(ecole_id) AND (demandeur_profil_id = (select auth.uid())) AND (statut = 'soumise'::text))));
alter policy biblio_suggestions_select on public.biblio_suggestions
  using ((_biblio_gestion(ecole_id) OR (demandeur_profil_id = (select auth.uid()))));
alter policy biblio_suggestions_update on public.biblio_suggestions
  using ((_biblio_gestion(ecole_id) OR ((demandeur_profil_id = (select auth.uid())) AND (statut = 'soumise'::text))))
  with check ((_biblio_gestion(ecole_id) OR ((demandeur_profil_id = (select auth.uid())) AND (statut = 'soumise'::text))));
alter policy biblio_theses_ecrire on public.biblio_theses
  using ((EXISTS ( SELECT 1
   FROM biblio_depots d
  WHERE ((d.id = biblio_theses.depot_id) AND (_biblio_gestion(d.ecole_id) OR (d.deposant_profil_id = (select auth.uid())))))))
  with check ((EXISTS ( SELECT 1
   FROM biblio_depots d
  WHERE ((d.id = biblio_theses.depot_id) AND (_biblio_gestion(d.ecole_id) OR (d.deposant_profil_id = (select auth.uid())))))));
alter policy biblio_theses_select on public.biblio_theses
  using ((EXISTS ( SELECT 1
   FROM biblio_depots d
  WHERE ((d.id = biblio_theses.depot_id) AND (_biblio_gestion(d.ecole_id) OR (d.deposant_profil_id = (select auth.uid())) OR ((d.statut = 'publie'::text) AND _biblio_lecteur(d.ecole_id)))))));
alter policy conseil_signatures_del on public.conseil_signatures
  using ((est_super_admin() OR ((ecole_id = ecole_courante()) AND (profil_id = (select auth.uid())))));
alter policy documents_select on public.documents
  using (((est_super_admin() OR ((ecole_id = ecole_courante()) AND (a_acces('certificats'::text) OR (signataire_profil = (select auth.uid()))))) AND ((eleve_id IS NULL) OR peut_voir_eleve(eleve_id))));
alter policy documents_update on public.documents
  using (((est_super_admin() OR ((ecole_id = ecole_courante()) AND (est_admin() OR (signataire_profil = (select auth.uid()))))) AND ((eleve_id IS NULL) OR peut_voir_eleve(eleve_id))))
  with check (((est_super_admin() OR ((ecole_id = ecole_courante()) AND (est_admin() OR (signataire_profil = (select auth.uid()))))) AND ((eleve_id IS NULL) OR peut_voir_eleve(eleve_id))));
alter policy personnel_acces_select on public.personnel_acces
  using ((est_super_admin() OR (profil_id = (select auth.uid())) OR ((ecole_id = ecole_courante()) AND (est_admin() OR a_role('direction'::role_systeme) OR a_role('rh'::role_systeme) OR a_role('comptable'::role_systeme)))));
alter policy personnel_cycles_select on public.personnel_cycles
  using ((est_super_admin() OR (profil_id = (select auth.uid())) OR ((ecole_id = ecole_courante()) AND (est_admin() OR a_role('direction'::role_systeme) OR a_role('rh'::role_systeme) OR a_role('comptable'::role_systeme)))));
alter policy personnel_perimetre_select on public.personnel_perimetre
  using ((est_super_admin() OR (profil_id = (select auth.uid())) OR ((ecole_id = ecole_courante()) AND (est_admin() OR a_role('direction'::role_systeme) OR a_role('rh'::role_systeme) OR a_role('comptable'::role_systeme)))));
alter policy plans_lecture on public.plans_abonnement
  using (((select auth.role()) = 'authenticated'::text));
alter policy demo_profils_soi_seulement on public.profils
  using (((NOT est_compte_demo()) OR (id = (select auth.uid()))));
alter policy proprietaires_self on public.proprietaires
  using (((profil_id = (select auth.uid())) OR est_super_admin()));
alter policy push_self on public.push_subscriptions
  using ((profil_id = (select auth.uid())))
  with check ((profil_id = (select auth.uid())));

-- --- 4. « Toutes les classes » en un appel ---------------------------------------
--  SECURITY INVOKER : `etat_bulletins` lit sous les règles de l'appelant, et
--  `calculer_bulletins` (237) fait son propre contrôle d'accès.
create or replace function public.etat_bulletins_periode(p_periode uuid, p_classes uuid[])
returns table(classe_id uuid, brouillon bigint, valide bigint, publie bigint, consultes bigint,
              conseil_id uuid, conseil_complet boolean, signatures jsonb, calcul jsonb, enregistres jsonb)
language plpgsql stable security invoker set search_path = public as $fn$
declare c uuid; e record;
begin
  foreach c in array coalesce(p_classes, '{}') loop
    select * into e from etat_bulletins(c, p_periode);
    classe_id := c;
    brouillon := coalesce(e.brouillon, 0); valide := coalesce(e.valide, 0); publie := coalesce(e.publie, 0);
    consultes := coalesce(e.consultes, 0); conseil_id := e.conseil_id;
    conseil_complet := coalesce(e.conseil_complet, false); signatures := coalesce(e.signatures, '[]'::jsonb);
    calcul := null; enregistres := null;
    --  Le contrôle des bulletins périmés ne vaut que pour ce qui est arrêté.
    if valide + publie > 0 then
      begin
        calcul := calculer_bulletins(c, p_periode);
      exception when others then calcul := null;   -- un échec ne masque pas les autres classes
      end;
      select coalesce(jsonb_agg(jsonb_build_object(
               'eleve_id', b.eleve_id, 'moyenne_generale', b.moyenne_generale, 'rang', b.rang,
               'statut', b.statut, 'genere_le', b.genere_le, 'consulte_le', b.consulte_le)), '[]'::jsonb)
        into enregistres
        from bulletins b where b.classe_id = c and b.periode_id = p_periode;
    end if;
    return next;
  end loop;
end $fn$;
revoke execute on function public.etat_bulletins_periode(uuid, uuid[]) from public, anon;
grant execute on function public.etat_bulletins_periode(uuid, uuid[]) to authenticated;

-- --- 5. L'enseignant rattaché à sa fiche par son compte -----------------------
--  Relie la fiche de l'école courante qui porte l'e-mail du compte connecté,
--  si elle est SEULE et pas déjà reliée à un autre compte. Rend :
--    'deja'      la fiche était déjà reliée à ce compte ;
--    'relie'     la fiche vient d'être reliée ;
--    'doublon'   plusieurs fiches portent cet e-mail : à la direction de trier ;
--    'aucune'    aucune fiche libre ne porte cet e-mail.
create or replace function public.rattacher_mon_enseignant()
returns text language plpgsql security definer set search_path = public as $fn$
declare v_uid uuid := auth.uid(); v_ecole uuid := ecole_courante(); v_email text; v_n int; v_id uuid;
begin
  if v_uid is null or v_ecole is null then return 'aucune'; end if;
  if exists (select 1 from enseignants where ecole_id = v_ecole and profil_id = v_uid) then return 'deja'; end if;
  select lower(email) into v_email from auth.users where id = v_uid;
  if v_email is null then return 'aucune'; end if;
  select count(*), min(id::text)::uuid into v_n, v_id from enseignants
   where ecole_id = v_ecole and lower(trim(email)) = v_email and profil_id is null;
  if v_n = 0 then return 'aucune'; end if;
  if v_n > 1 then return 'doublon'; end if;
  update enseignants set profil_id = v_uid where id = v_id;
  return 'relie';
end $fn$;
revoke execute on function public.rattacher_mon_enseignant() from public, anon;
grant execute on function public.rattacher_mon_enseignant() to authenticated;

notify pgrst, 'reload schema';

-- =====================================================================
--  ESSAI : supabase/tests/essai_242.sql (tout est annulé en fin d'essai).
--
--  ANNULATION
--  drop function if exists public.rattacher_mon_enseignant();
--  drop function if exists public.etat_bulletins_periode(uuid, uuid[]);
--  alter default privileges for role postgres in schema public grant execute on functions to anon;
--  alter default privileges for role postgres grant execute on functions to public;
--  -- les index et les règles d'accès réécrites peuvent rester (mêmes conditions).
--  -- Rendre l'accès visiteur à une fonction : grant execute on function … to anon;
-- =====================================================================
