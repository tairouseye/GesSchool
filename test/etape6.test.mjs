// Étape 6 de l'audit de l'espace École (04/12/2026) : solidité technique.
// Ce qui s'éprouve sans base : la migration 242 (visiteurs, index, règles
// d'accès, appel groupé, rattachement des enseignants), l'usage qu'en fait
// l'application, et le script de parcours remis à jour.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const MIG = lire("supabase/migrations/242_solidite.sql");

test("242 : les actions et déclencheurs ne sont plus appelables sans connexion", () => {
  assert.match(MIG, /revoke execute on function %s from public, anon/);
  assert.match(MIG, /p\.prorettype = 'trigger'::regtype/);
  for (const f of ["admin_set_abonnement", "comptabiliser_piece", "creer_ecole_et_admin", "soldes_comptes"]) {
    assert.ok(MIG.includes(`'${f}'`), f);
  }
  //  Ce qui sert avant la connexion n'est PAS dans la liste.
  for (const f of ["verifier_document", "encarts_connexion", "deposer_candidature", "campagne_publique", "suivre_candidature"]) {
    assert.ok(!MIG.includes(`'${f}'`), `${f} doit rester ouvert aux visiteurs`);
  }
  assert.match(MIG, /alter default privileges for role postgres in schema public revoke execute on functions from anon/);
});

test("242 : index des tables les plus lues", () => {
  const n = (MIG.match(/create index if not exists \w+_idx\s+on /g) || []).length;
  assert.equal(n, 30);
  for (const i of ["evaluations (periode_id)", "absences (classe_id)", "bulletins (periode_id)", "inscriptions (annee_id)"]) {
    assert.ok(MIG.includes(i), i);
  }
});

test("242 : règles d'accès — l'utilisateur lu une fois, et plus jamais ligne à ligne", () => {
  const regles = MIG.slice(MIG.indexOf("-- --- 3."), MIG.indexOf("-- --- 4."))
    .split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");   // sans les commentaires
  assert.equal((regles.match(/^alter policy /gm) || []).length, 29);
  assert.doesNotMatch(regles.replace(/\(select auth\.(uid|role)\(\)\)/g, ""), /auth\.(uid|role)\(\)/);
});

test("« toutes les classes » : un seul appel, avec repli tant que la 242 manque", () => {
  const b = lire("src/lib/bulletins.js");
  assert.match(b, /rpc\("etat_bulletins_periode"/);
  assert.match(b, /Repli : la fonction n'existe pas encore/);
  assert.match(MIG, /function public\.etat_bulletins_periode\(p_periode uuid, p_classes uuid\[\]\)[\s\S]*security invoker/);
});

test("l'enseignant est reconnu par son compte, plus par la première fiche au même e-mail", () => {
  const a = lire("src/lib/appel.js");
  assert.doesNotMatch(a, /email\.eq\./);
  assert.match(a, /rpc\("rattacher_mon_enseignant"\)/);
  assert.match(MIG, /if v_n > 1 then return 'doublon'/);         // deux fiches au même e-mail : on ne devine pas
  assert.match(MIG, /profil_id is null/);                         // jamais une fiche déjà prise
});

test("script de parcours : à jour et étendu (recherche sur téléphone, appel)", () => {
  const e2e = lire("scripts/e2e.mjs");
  assert.match(e2e, /const vers = \(chemin\)/);
  assert.match(e2e, /la recherche ouvre la fiche de l'élève/);
  assert.match(e2e, /matin \/ après-midi, boutons de 44 px/);
  assert.match(e2e, /s\.vers\("\/gestion"\)/);
});
