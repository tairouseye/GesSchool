-- =====================================================================
--  240 — La clôture des périodes bloque vraiment (correctif de la 239)
--
--  🔴 LE DÉFAUT (essai_239, points 9 et 10 KO le 04/12/2026) : le
--  déclencheur `_periode_ouverte` laissait passer « l'éditeur SQL » en
--  testant `current_user`. Mais la fonction était SECURITY DEFINER : à
--  l'intérieur, `current_user` est TOUJOURS le propriétaire, jamais
--  `authenticated`. Résultat : la période se clôturait (date, auteur,
--  journal), mais aucune note ni évaluation n'était refusée.
--
--  LE CORRECTIF : le déclencheur s'exécute avec les droits de celui qui
--  écrit (SECURITY INVOKER, comme le garde-fou des moyennes de la 237, qui,
--  lui, fonctionne), et seule la LECTURE de la période passe par une petite
--  fonction à droits élevés — un enseignant ne lit pas forcément toutes les
--  évaluations, et le contrôle ne doit pas dépendre de ce qu'il voit.
--
--  Prérequis : 239.  ANNULATION : en fin de fichier.
-- =====================================================================

--  Libellé de la première période clôturée parmi celles données (sinon null).
create or replace function public._periode_close(p_periodes uuid[])
returns text language sql stable security definer set search_path = public as $fn$
  select p.libelle from periodes p where p.id = any(p_periodes) and p.cloturee order by p.ordre limit 1;
$fn$;
revoke execute on function public._periode_close(uuid[]) from public, anon;
grant execute on function public._periode_close(uuid[]) to authenticated;

--  Période d'une évaluation, quelle que soit la visibilité de l'appelant.
create or replace function public._periode_evaluation(p_evaluation uuid)
returns uuid language sql stable security definer set search_path = public as $fn$
  select v.periode_id from evaluations v where v.id = p_evaluation;
$fn$;
revoke execute on function public._periode_evaluation(uuid) from public, anon;
grant execute on function public._periode_evaluation(uuid) to authenticated;

create or replace function public._periode_ouverte()
returns trigger language plpgsql security invoker set search_path = public as $fn$
declare v_lib text; v_ids uuid[] := '{}';
begin
  --  L'éditeur SQL du propriétaire reste libre ; un effacement en cascade
  --  (élève supprimé) aussi.
  if current_user not in ('authenticated', 'anon') then return coalesce(new, old); end if;
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then return old; end if;

  --  Les périodes touchées (avant ET après, pour un déplacement).
  if tg_table_name = 'evaluations' then
    if tg_op <> 'INSERT' then v_ids := v_ids || old.periode_id; end if;
    if tg_op <> 'DELETE' then v_ids := v_ids || new.periode_id; end if;
  else
    if tg_op <> 'INSERT' then v_ids := v_ids || _periode_evaluation(old.evaluation_id); end if;
    if tg_op <> 'DELETE' then v_ids := v_ids || _periode_evaluation(new.evaluation_id); end if;
  end if;

  v_lib := _periode_close(v_ids);
  if v_lib is not null then
    raise exception 'La période « % » est clôturée : ses notes et ses évaluations ne se modifient plus. La direction peut la rouvrir (Bulletins → Rouvrir la période).', v_lib
      using errcode = 'check_violation';
  end if;
  return coalesce(new, old);
end $fn$;
--  (Les déclencheurs `trg_periode_ouverte` de la 239 appellent déjà cette
--  fonction : la remplacer suffit.)

-- =====================================================================
--  ESSAI : relancer supabase/tests/essai_239.sql → attendu 11/11 OK.
--
--  ANNULATION (revient au défaut de la 239)
--  drop function if exists public._periode_close(uuid[]);
--  drop function if exists public._periode_evaluation(uuid);
--  -- puis rejouer _periode_ouverte de la 239.
-- =====================================================================
