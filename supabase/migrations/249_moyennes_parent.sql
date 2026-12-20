-- =====================================================================
--  249 — La moyenne officielle en tête des notes, et le rang masqué quand
--        l'école l'a décidé (audit « parent pressé » du 20/12/2026, lot 3).
--
--  1. LE BESOIN. Dans « Notes et bulletins », la moyenne générale était
--     derrière un lien. `enfant_bulletins` la rend, mais marque aussi le
--     bulletin « consulté » : l'école croirait que la famille l'a ouvert.
--     → `enfant_moyennes(p_eleve)` : moyenne, rang et mention des bulletins
--     PUBLIÉS de l'année en cours, sans rien marquer. Mêmes gardes : enfant
--     du parent, accord de l'étudiant au supérieur.
--
--  2. 🔴 LE RANG MALGRÉ LE CHOIX DE L'ÉCOLE. « Rang » décoché dans
--     Paramètres → Notation le retirait du bulletin de l'école, mais pas de
--     celui du parent (seul le rang ANNUEL était masqué).
--     → `enfant_bulletins` : corps de la 239 À L'IDENTIQUE, sauf `rang`.
--
--  Aucune table, aucune donnée modifiée.
-- =====================================================================

-- --- 1. Les moyennes officielles, sans marquer « consulté » ---------------
create or replace function public.enfant_moyennes(p_eleve uuid)
returns table(id uuid, periode text, ordre integer, moyenne numeric, rang integer, effectif integer, mention text, bareme numeric)
language plpgsql stable security definer set search_path = public as $fn$
begin
  if not coalesce(public._parent_possede(p_eleve), false) then raise exception 'Accès refusé.'; end if;
  if not coalesce(public._acces_notes_autorise(p_eleve), false) then return; end if;
  return query
    select b.id, p.libelle, p.ordre, b.moyenne_generale,
           case when coalesce(nt.valeur->>'afficher_rang', 'true') <> 'false' then b.rang end,
           b.effectif, b.mention,
           coalesce(case when (nt.valeur->>'bareme') ~ '^[0-9]+(\.[0-9]+)?$' then (nt.valeur->>'bareme')::numeric end, 20)
      from bulletins b
      join periodes p on p.id = b.periode_id
      join annees_scolaires an on an.id = p.annee_id and an.courante
      left join parametres nt on nt.ecole_id = b.ecole_id and nt.cle = 'notation'
     where b.eleve_id = p_eleve and b.statut = 'publie' and b.moyenne_generale is not null
     order by p.ordre;
end $fn$;
revoke execute on function public.enfant_moyennes(uuid) from public, anon;
grant execute on function public.enfant_moyennes(uuid) to authenticated;

-- --- 2. Le bulletin du parent respecte « Rang » décoché -------------------
create or replace function public.enfant_bulletins(p_eleve uuid)
returns table(id uuid, periode text, ordre integer, moyenne numeric, rang integer, effectif integer, mention text,
              ecole text, sigle text, classe text, eleve_prenom text, eleve_nom text, matricule text, annee text,
              logo text, affiche_absences boolean, absences bigint, absences_justifiees bigint, bareme numeric,
              appreciation text, decision text, distinction text,
              moyenne_annuelle numeric, rang_annuel integer, recap_annuel jsonb)
language plpgsql security definer set search_path = public as $fn$
begin
  if not public._parent_possede(p_eleve) then raise exception 'Accès refusé.'; end if;
  if not public._acces_notes_autorise(p_eleve) then return; end if;

  update bulletins b set consulte_le = now()
   where b.eleve_id = p_eleve and b.statut = 'publie' and b.consulte_le is null;

  return query
    select b.id, p.libelle, p.ordre, b.moyenne_generale,
           case when coalesce(nt.valeur->>'afficher_rang', 'true') <> 'false' then b.rang end,
           b.effectif, b.mention,
           ec.nom, ec.sigle, c.libelle, e.prenom, e.nom, e.matricule, an.libelle,
           ec.logo_url,
           public.bulletin_affiche_absences(b.classe_id),
           ab.absences, ab.justifiees,
           coalesce((select case when (pa.valeur->>'bareme') ~ '^[0-9]+(\.[0-9]+)?$'
                                 then (pa.valeur->>'bareme')::numeric end
                       from parametres pa
                      where pa.ecole_id = b.ecole_id and pa.cle = 'notation'
                      limit 1), 20),
           --  Ce que l'école a choisi d'afficher (Paramètres → Notation).
           case when coalesce(nt.valeur->>'afficher_appreciations', 'true') <> 'false' then b.appreciation_generale end,
           case when coalesce(nt.valeur->>'afficher_decision', 'true') <> 'false' then b.decision end,
           b.distinction,
           b.moyenne_annuelle,
           case when coalesce(nt.valeur->>'afficher_rang', 'true') <> 'false' then b.rang_annuel end,
           b.recap_annuel
    from bulletins b
    join periodes p on p.id = b.periode_id
    join eleves e on e.id = b.eleve_id
    left join classes c on c.id = b.classe_id
    left join ecoles ec on ec.id = b.ecole_id
    left join annees_scolaires an on an.id = p.annee_id
    left join parametres nt on nt.ecole_id = b.ecole_id and nt.cle = 'notation'
    left join lateral public.absences_periode(b.eleve_id, b.periode_id) ab on true
    where b.eleve_id = p_eleve
      and b.statut = 'publie'
    order by p.ordre;
end $fn$;
revoke execute on function public.enfant_bulletins(uuid) from public, anon;
grant execute on function public.enfant_bulletins(uuid) to authenticated;

notify pgrst, 'reload schema';

-- =====================================================================
--  ESSAI : supabase/tests/essai_249.sql (tout est annulé en fin d'essai).
--  ANNULATION : drop function if exists public.enfant_moyennes(uuid);
--  puis rejouer la section 9 de la 239 (enfant_bulletins).
-- =====================================================================
