-- =====================================================================
--  Diagnostic : où Supabase range-t-il les passkeys (empreinte, visage),
--  et combien y en a-t-il ? Avant de passer leur domaine de
--  gesschool.gesprosn.org à gesprosn.org (17/12/2026) : les appareils déjà
--  activés devront l'être à nouveau. Lecture seule.
-- =====================================================================
select t.table_name,
       (xpath('/row/n/text()',
              query_to_xml(format('select count(*) as n from auth.%I', t.table_name), false, true, '')))[1]::text::int as lignes
  from information_schema.tables t
 where t.table_schema = 'auth'
   and (t.table_name ilike '%passkey%' or t.table_name ilike '%webauthn%');
