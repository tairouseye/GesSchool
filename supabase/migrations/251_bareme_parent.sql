-- =====================================================================
--  251 — Le barème de l'école, pour l'espace parents.
--
--  LE BESOIN. Les moyennes par matière du parent étaient écrites sur 20,
--  alors que l'école peut noter sur 10 (Paramètres → Notation). Le barème
--  n'arrivait qu'avec un bulletin PUBLIÉ : avant, la page ne le connaissait
--  pas. Et un parent peut avoir des enfants dans deux écoles : le réglage se
--  lit donc par ENFANT, pas par « école courante ».
--
--  `enfant_bareme(p_eleve)` : un nombre, 20 par défaut. Rien d'autre du
--  réglage n'est transmis. Aucune table, aucune donnée modifiée.
-- =====================================================================
create or replace function public.enfant_bareme(p_eleve uuid)
returns numeric
language plpgsql stable security definer set search_path = public as $fn$
declare v_bareme numeric;
begin
  if not coalesce(public._parent_possede(p_eleve), false) then raise exception 'Accès refusé.'; end if;
  select case when (nt.valeur->>'bareme') ~ '^[0-9]+(\.[0-9]+)?$' then (nt.valeur->>'bareme')::numeric end
    into v_bareme
    from eleves e
    join parametres nt on nt.ecole_id = e.ecole_id and nt.cle = 'notation'
   where e.id = p_eleve;
  return coalesce(nullif(v_bareme, 0), 20);
end $fn$;
revoke execute on function public.enfant_bareme(uuid) from public, anon;
grant execute on function public.enfant_bareme(uuid) to authenticated;

-- ANNULATION
-- drop function if exists public.enfant_bareme(uuid);
