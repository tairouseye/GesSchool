// Lot C de l'audit de l'espace parents (17/12/2026, mig. 247, v3.1.1) :
// frein aux essais de code.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const M = readFileSync("supabase/migrations/247_frein_essais_code.sql", "utf8");

test("mig. 247 : table des essais sous RLS, fermée à l'API", () => {
  assert.match(M, /alter table public\.essais_code enable row level security;/);
  assert.match(M, /revoke all on table public\.essais_code from public, anon, authenticated;/);
  assert.doesNotMatch(M, /create policy/i);
});

test("mig. 247 : 5 essais par heure, compteur remis à zéro par un code juste", () => {
  assert.match(M, /count\(\*\) >= 5 from essais_code\s+where cle = p_cle and moment > now\(\) - interval '1 hour'/);
  for (const f of ["lier_parent", "lier_enseignant", "lier_etudiant"]) {
    const corps = M.slice(M.indexOf(`function public.${f}(`));
    assert.match(corps.slice(0, 900), /_essais_bloques\('uid:' \|\| v_uid\)/, f);
    assert.match(corps.slice(0, 1200), /_noter_essai_rate\('uid:' \|\| v_uid\);\s+return null;/, f);
  }
  assert.match(M, /returns jsonb language plpgsql volatile security definer/);
  assert.match(M, /'statut', 'trop_essais'/);
});

test("appli : un code faux (NULL) reste « Code invalide »", () => {
  for (const f of ["src/lib/parent.js", "src/lib/enseignants.js", "src/lib/etudiant.js"]) {
    assert.match(readFileSync(f, "utf8"), /if \(!data\) throw new Error\("Code invalide\."\);/, f);
  }
  assert.match(readFileSync("supabase/functions/parent-telephone/index.ts", "utf8"), /trop_essais:/);
});
