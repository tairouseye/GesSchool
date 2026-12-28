// Écrans restés sur 20 pour une école notée sur 10 (28/12/2026, mig. 251).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { baremeValide, depuis20, moyenneMatiere } from "../src/lib/moyennesBareme.js";
import { chargerLib } from "./bundle.helper.mjs";
import { proposerDistinction } from "../src/lib/conseil.js";

const lire = (f) => readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const proche = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test("moyenne d'une matière : sur le barème de l'école, notes sur 40 comprises", () => {
  const notes = [{ valeur: "36", bareme: 40, coefficient: 1 }, { valeur: "32", bareme: 40, coefficient: 1 }];
  proche(moyenneMatiere(notes, 10), 8.5);
  proche(moyenneMatiere(notes, 20), 17);
  proche(moyenneMatiere([{ valeur: 5, bareme: 10, coefficient: 1 }, { valeur: 20, bareme: 20, coefficient: 3 }], 10), 8.75);
  proche(moyenneMatiere([{ valeur: 0, bareme: 10 }], 10), 0);
  assert.equal(moyenneMatiere([], 10), null);
});

test("barème absent ou faux : 20 ; pas de moyenne : rien, jamais 0", () => {
  for (const b of [null, undefined, 0, "", "abc", -5]) assert.equal(baremeValide(b), 20);
  assert.equal(depuis20(null, 10), null);
  proche(depuis20("16.8", 10), 8.4);
  proche(depuis20(16.8, undefined), 16.8);
});

test("la même moyenne garde la même couleur et la même distinction sur 10 et sur 20", async () => {
  const { tonNote } = await chargerLib("apercuEnfantBareme", ['export * from "@/lib/apercuEnfant.js";']);
  for (const m of [4, 9.9, 10, 11.9, 12, 14, 16, 19]) {
    assert.equal(tonNote(depuis20(m, 10), 10), tonNote(m, 20));
    assert.equal(proposerDistinction(depuis20(m, 10), 10), proposerDistinction(m, 20));
  }
});

test("plus de « /20 » en dur dans les trois écrans", () => {
  for (const f of ["src/pages/ParentEnfant.jsx", "src/pages/AccueilPedagogie.jsx", "src/pages/Classement.jsx"]) {
    const code = lire(f).replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(code, /["'>}]\/20\b|sur 20\b|Moy\. \/20|moyenne \/ 20|proposerDistinction\(m\)/, f);
  }
});

test("🔴 enfant_bareme : son enfant seulement, fermé aux visiteurs", () => {
  const m = lire("supabase/migrations/251_bareme_parent.sql");
  assert.match(m, /_parent_possede\(p_eleve\)/);
  assert.match(m, /revoke execute on function public\.enfant_bareme\(uuid\) from public, anon/);
});
