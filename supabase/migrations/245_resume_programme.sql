-- =====================================================================
--  245 — Un résumé pour les parents dans le programme du mois
--  (demande de Tut'Tank du 16/12/2026).
--
--  Le programme officiel de l'IEF compte 100 à 200 lignes par mois, écrites
--  pour les enseignants (« Palier 4 : intégrer le vocabulaire adéquat… »).
--  Le parent lit d'abord, pour chaque domaine, un RÉSUMÉ en langage courant
--  (« Ce mois-ci, votre enfant apprend à… ») ; le détail officiel reste à
--  un geste.
--
--  • `programmations.resume` : un texte par domaine et par mois. Facultatif :
--    sans résumé, le parent voit le détail comme avant.
--  • `enfant_programme` (214) rend aussi ce résumé ; rien d'autre ne change.
--  ⚠️ Réimporter un mois depuis l'écran Programmation remplace le domaine
--    (214) : son résumé disparaît avec lui, et il faut le remettre.
--
--  ANNULATION : en fin de fichier.
-- =====================================================================

alter table programmations add column if not exists resume text;
comment on column programmations.resume is
  'Résumé du domaine pour les parents, en langage courant (mig. 245). Null = le parent voit le détail.';

create or replace function public.enfant_programme(p_eleve uuid, p_mois int default null)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare v_annee uuid; v_niveau uuid; v_sn uuid; v_lib text; v_mois int; v_dispo int[];
begin
  if not coalesce(public._parent_possede(p_eleve), false) then raise exception 'Accès refusé.'; end if;

  select a.id into v_annee from annees_scolaires a join eleves e on e.ecole_id = a.ecole_id
   where e.id = p_eleve and a.courante limit 1;
  select c.niveau_id, i.sous_niveau_id, coalesce(sn.libelle, n.libelle)
    into v_niveau, v_sn, v_lib
    from inscriptions i
    join classes c on c.id = i.classe_id
    left join niveaux n on n.id = c.niveau_id
    left join sous_niveaux sn on sn.id = i.sous_niveau_id
   where i.eleve_id = p_eleve and i.annee_id = v_annee
     and i.statut::text not in ('abandon', 'exclu', 'transfere')
   limit 1;
  if v_niveau is null then
    return jsonb_build_object('niveau', null, 'mois', null, 'mois_disponibles', '[]'::jsonb, 'domaines', '[]'::jsonb);
  end if;

  select coalesce(array_agg(distinct p.mois), '{}') into v_dispo
    from programmations p
   where p.niveau_id = v_niveau and p.annee_id = v_annee
     and (p.sous_niveau_id is null or p.sous_niveau_id = v_sn);

  v_mois := coalesce(p_mois, extract(month from current_date)::int);
  if p_mois is null and not (v_mois = any (v_dispo)) then
    select m into v_mois from unnest(v_dispo) m
     order by (m + 12 - 9) % 12 desc limit 1;
    v_mois := coalesce(v_mois, extract(month from current_date)::int);
  end if;

  return jsonb_build_object(
    'niveau', v_lib,
    'mois', v_mois,
    'mois_disponibles', to_jsonb(v_dispo),
    'domaines', coalesce((
      select jsonb_agg(jsonb_build_object('domaine', d.domaine, 'resume', d.resume, 'lignes', d.lignes) order by d.premier)
        from (
          select p.domaine, min(p.importe_le) as premier,
                 --  Un seul résumé par domaine : celui du niveau réel d'abord.
                 (array_agg(p.resume order by p.sous_niveau_id nulls last) filter (where nullif(trim(p.resume), '') is not null))[1] as resume,
                 jsonb_agg(jsonb_build_object(
                   'sous_domaine', l.sous_domaine, 'theme', l.theme, 'rubrique', l.rubrique,
                   'activite', l.activite, 'palier', l.palier, 'semaine', l.semaine,
                   'contenu', l.contenu) order by l.ordre) as lignes
            from programmations p
            join programmation_lignes l on l.programmation_id = p.id
           where p.niveau_id = v_niveau and p.annee_id = v_annee and p.mois = v_mois
             and (p.sous_niveau_id is null or p.sous_niveau_id = v_sn)
           group by p.domaine
        ) d), '[]'::jsonb));
end $fn$;
revoke execute on function public.enfant_programme(uuid, int) from public, anon;
grant execute on function public.enfant_programme(uuid, int) to authenticated;

notify pgrst, 'reload schema';

-- =====================================================================
--  ANNULATION : réappliquer enfant_programme de la migration 214, puis
--    alter table programmations drop column if exists resume;
-- =====================================================================
