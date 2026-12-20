-- =====================================================================
--  248 — L'accueil des parents en une seule lecture par enfant
--  (audit « parent pressé » du 20/12/2026, lot 2).
--
--  LE BESOIN. Le nouvel accueil dit, pour chaque enfant : ce qui reste à
--  faire (payer, justifier une absence, lire un bulletin), les devoirs, la
--  dernière note et les horaires. Sans cette fonction, il faudrait 9 lectures
--  par enfant : lent sur une petite connexion.
--
--  CE QUE FAIT LA 248. UNE fonction, `enfant_synthese(p_eleve)`. Aucune
--  table, aucune donnée modifiée, aucun droit changé.
--
--  ⚠️ ELLE NE RECALCULE RIEN : elle appelle les fonctions parent existantes,
--  qui gardent chacune leur contrôle d'accès (`_parent_possede`, accord de
--  l'étudiant pour les notes au supérieur). Les montants restent ceux de la
--  rubrique Paiements.
--
--  ⚠️ UNE RUBRIQUE EN PANNE N'EMPORTE PAS LES AUTRES : sa clé est ABSENTE du
--  résultat. L'écran sait alors qu'il ne sait pas, et n'écrit pas « Rien à
--  faire ».
--
--  🔴 JAMAIS `enfant_bulletins` ICI : elle marque le bulletin « consulté »
--  (mig. 166). Le bulletin nouveau se lit dans les alertes non lues du parent.
-- =====================================================================
create or replace function public.enfant_synthese(p_eleve uuid)
returns jsonb language plpgsql security definer set search_path = public as $fn$
declare r jsonb := '{}'::jsonb; v jsonb;
begin
  if not coalesce(public._parent_possede(p_eleve), false) then raise exception 'Accès refusé.'; end if;

  begin
    r := r || jsonb_build_object('echeancier', public.enfant_echeancier(p_eleve));
  exception when others then null; end;

  begin
    select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb) into v from public.enfant_factures(p_eleve) f;
    r := r || jsonb_build_object('factures', v);
  exception when others then null; end;

  --  Seulement celles qui attendent la caisse.
  begin
    select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'statut', d.statut)), '[]'::jsonb) into v
      from public.enfant_declarations(p_eleve) d where d.statut = 'en_attente';
    r := r || jsonb_build_object('declarations', v);
  exception when others then null; end;

  begin
    select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'date_abs', a.date_abs, 'type', a.type,
             'statut', a.statut, 'moment', a.moment) order by a.date_abs desc), '[]'::jsonb) into v
      from public.enfant_absences(p_eleve) a where a.statut = 'non_justifie';
    r := r || jsonb_build_object('absences', v);
  exception when others then null; end;

  --  Les devoirs à venir, et la date de la dernière séance notée : elle dit si
  --  la classe tient son cahier (« Pas de devoir noté » serait trompeur sinon).
  begin
    select jsonb_build_object(
        'cahier', coalesce(jsonb_agg(jsonb_build_object('matiere', c.matiere, 'devoirs', left(c.devoirs, 200),
                     'date_pour', c.date_pour) order by c.date_pour)
                   filter (where c.date_pour >= current_date - 1 and nullif(trim(c.devoirs), '') is not null), '[]'::jsonb),
        'cahier_dernier', max(c.date_seance)) into v
      from public.enfant_cahier(p_eleve) c;
    r := r || v;
  exception when others then null; end;

  begin
    select coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb) into v from (
      select x.matiere, x.valeur, x.bareme, x.date_eval from public.enfant_notes(p_eleve) x
       order by x.date_eval desc nulls last limit 3) n;
    r := r || jsonb_build_object('notes', v);
  exception when others then null; end;

  begin
    select coalesce(jsonb_agg(jsonb_build_object('jour', e.jour, 'heure_debut', e.heure_debut, 'heure_fin', e.heure_fin)), '[]'::jsonb) into v
      from public.enfant_emploi(p_eleve) e;
    r := r || jsonb_build_object('emploi', v);
  exception when others then null; end;

  begin
    select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v from (
      select a.id, a.titre, left(a.contenu, 300) as contenu, a.publie_le from public.annonces_enfant(p_eleve) a
       order by a.publie_le desc nulls last limit 1) x;
    r := r || jsonb_build_object('annonces', v);
  exception when others then null; end;

  begin
    select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'message', n.message) order by n.created_at desc), '[]'::jsonb) into v
      from notifications n
     where n.destinataire_id = auth.uid() and n.eleve_id = p_eleve and n.categorie = 'bulletin' and not n.lu;
    r := r || jsonb_build_object('bulletins', v);
  exception when others then null; end;

  return r;
end $fn$;

revoke execute on function public.enfant_synthese(uuid) from public, anon;
grant execute on function public.enfant_synthese(uuid) to authenticated;

notify pgrst, 'reload schema';

-- =====================================================================
--  ESSAI : supabase/tests/essai_248.sql (tout est annulé en fin d'essai).
--  ANNULATION : drop function if exists public.enfant_synthese(uuid);
--  (l'application revient d'elle-même aux lectures rubrique par rubrique)
-- =====================================================================
