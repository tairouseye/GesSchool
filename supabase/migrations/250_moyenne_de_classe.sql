-- =====================================================================
--  250 — Moyenne de la classe et meilleure moyenne sur le bulletin
--        (demande de Tut'Tank, 28/12/2026 : pas de rang, mais ces deux repères).
--
--  1. OPTION PAR ÉCOLE, ÉTEINTE PAR DÉFAUT : `afficher_moyenne_classe` dans
--     Paramètres → Notation. Sans elle, rien ne change nulle part.
--
--  2. PAR NIVEAU. Une classe « CI/CP A » réunit deux niveaux qui n'ont pas
--     les mêmes épreuves : les CI se comparent aux CI, les CP aux CP
--     (`inscriptions.sous_niveau_id`). Classe à un seul niveau = toute la classe.
--
--  3. MOINS DE 3 MOYENNES DANS LE NIVEAU : rien n'est rendu. À deux élèves,
--     la moyenne de la classe donnerait celle du camarade.
--
--  Côté école, les repères viennent du calcul vivant (comme la moyenne) ;
--  côté parent, des bulletins ENREGISTRÉS du niveau, et seulement pour un
--  bulletin publié de son enfant. Aucune table, aucune donnée modifiée.
--  Prérequis : 208, 237, 239.
-- =====================================================================

create or replace function public._montre_moyenne_classe(p_ecole uuid)
returns boolean language sql stable security definer set search_path = public as $fn$
  select coalesce(_notation_ecole(p_ecole)->>'afficher_moyenne_classe', 'false') = 'true';
$fn$;
revoke execute on function public._montre_moyenne_classe(uuid) from public, anon, authenticated;

-- --- 1. Côté école : le calcul d'une classe, avec ses repères --------------
create or replace function public._avec_reperes(p_calc jsonb, p_classe uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare v_ecole uuid; v_annee uuid; v_eleves jsonb;
begin
  select c.ecole_id, c.annee_id into v_ecole, v_annee from classes c where c.id = p_classe;
  if not _montre_moyenne_classe(v_ecole) then return p_calc; end if;
  with el as (
    select t.e, t.o, (t.e->>'moyenne')::numeric as moy, i.sous_niveau_id as sn, s.libelle as niveau
      from jsonb_array_elements(p_calc->'eleves') with ordinality t(e, o)
      left join inscriptions i on i.eleve_id = (t.e->>'eleve_id')::uuid and i.classe_id = p_classe and i.annee_id = v_annee
      left join sous_niveaux s on s.id = i.sous_niveau_id),
  g as (
    select sn, round(avg(moy), 2) as moyenne, max(moy) as meilleure
      from el where moy is not null group by sn having count(*) >= 3)
  select jsonb_agg(el.e || jsonb_build_object('niveau', el.niveau, 'moyenne_classe', g.moyenne, 'meilleure_moyenne', g.meilleure)
                   order by el.o)
    into v_eleves
    from el left join g on g.sn is not distinct from el.sn;
  return p_calc || jsonb_build_object('eleves', coalesce(v_eleves, '[]'::jsonb));
end $fn$;
revoke execute on function public._avec_reperes(jsonb, uuid) from public, anon, authenticated;

--  Corps de la 239 À L'IDENTIQUE, sauf l'appel à `_avec_reperes`.
create or replace function public.calculer_bulletins(p_classe uuid, p_periode uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare v_ecole uuid; v_calc jsonb; v_an jsonb;
begin
  select c.ecole_id into v_ecole from classes c where c.id = p_classe;
  if v_ecole is null then raise exception 'Classe introuvable.'; end if;
  if not _peut_voir_resultats(p_classe) then
    raise exception 'Accès refusé aux bulletins de cette classe.';
  end if;
  if not exists (select 1 from periodes p where p.id = p_periode and p.ecole_id = v_ecole) then
    raise exception 'Période introuvable.';
  end if;
  v_calc := _avec_reperes(_calcul_bulletins(p_classe, p_periode), p_classe);
  if not _derniere_periode(p_classe, p_periode) then
    return v_calc || jsonb_build_object('derniere_periode', false);
  end if;

  --  Dernière période : chaque élève reçoit son récapitulatif de l'année.
  v_an := _calcul_annuel(p_classe);
  return v_calc || jsonb_build_object(
    'derniere_periode', true,
    'periodes_annee', v_an->'periodes',
    'eleves', coalesce((
      select jsonb_agg(e || jsonb_build_object('annuel', (
               select jsonb_build_object('moyenne', a->'moyenne', 'rang', a->'rang', 'ex_aequo', a->'ex_aequo',
                                         'mention', a->'mention', 'recap', a->'recap')
                 from jsonb_array_elements(v_an->'eleves') a where a->>'eleve_id' = e->>'eleve_id'))
             order by o)
        from jsonb_array_elements(v_calc->'eleves') with ordinality as t(e, o)), '[]'::jsonb));
end $fn$;
revoke execute on function public.calculer_bulletins(uuid, uuid) from public, anon;
grant execute on function public.calculer_bulletins(uuid, uuid) to authenticated;

-- --- 2. Côté parent : les repères des bulletins PUBLIÉS de son enfant ------
--  Fonction à part : `enfant_bulletins` et `enfant_moyennes` gardent leur
--  forme, et une appli pas encore à jour continue de marcher.
create or replace function public.enfant_reperes_classe(p_eleve uuid)
returns table(id uuid, niveau text, moyenne_classe numeric, meilleure_moyenne numeric)
language plpgsql stable security definer set search_path = public as $fn$
begin
  if not coalesce(public._parent_possede(p_eleve), false) then raise exception 'Accès refusé.'; end if;
  if not coalesce(public._acces_notes_autorise(p_eleve), false) then return; end if;
  return query
    select b.id, s.libelle, g.moyenne, g.meilleure
      from bulletins b
      join periodes p on p.id = b.periode_id
      left join inscriptions i on i.eleve_id = b.eleve_id and i.annee_id = p.annee_id
      left join sous_niveaux s on s.id = i.sous_niveau_id
      cross join lateral (
        select round(avg(b2.moyenne_generale), 2) as moyenne, max(b2.moyenne_generale) as meilleure
          from bulletins b2
          left join inscriptions i2 on i2.eleve_id = b2.eleve_id and i2.annee_id = p.annee_id
         where b2.classe_id = b.classe_id and b2.periode_id = b.periode_id and b2.moyenne_generale is not null
           and i2.sous_niveau_id is not distinct from i.sous_niveau_id
        having count(*) >= 3) g
     where b.eleve_id = p_eleve and b.statut = 'publie' and b.moyenne_generale is not null
       and _montre_moyenne_classe(b.ecole_id);
end $fn$;
revoke execute on function public.enfant_reperes_classe(uuid) from public, anon;
grant execute on function public.enfant_reperes_classe(uuid) to authenticated;

notify pgrst, 'reload schema';

-- =====================================================================
--  ESSAI : supabase/tests/essai_250.sql (tout est annulé en fin d'essai).
--  ANNULATION : rejouer `calculer_bulletins` de la 239, puis
--  drop function if exists public.enfant_reperes_classe(uuid);
--  drop function if exists public._avec_reperes(jsonb, uuid);
--  drop function if exists public._montre_moyenne_classe(uuid);
-- =====================================================================
