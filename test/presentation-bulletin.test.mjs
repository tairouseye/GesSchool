// Présentation du bulletin : virgule et ordre des matières (28/12/2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { avecAppreciations, fmtMoyenne, ordonnerLignes } from "../src/lib/presentationBulletin.js";

test("la virgule, deux décimales, et « — » sans moyenne", () => {
  assert.equal(fmtMoyenne(9.7), "9,70");
  assert.equal(fmtMoyenne("10"), "10,00");
  assert.equal(fmtMoyenne(0), "0,00");
  for (const x of [null, undefined, "", "abc"]) assert.equal(fmtMoyenne(x), "—");
});

test("matières : coefficient décroissant puis alphabet, école et parent pareil", () => {
  const M = [["DD", 2], ["Anglais", 1], ["Langue", 4], ["Éducation religieuse", 1], ["Arts plastiques", 1], ["Mathématiques", 4], ["DM", 2]];
  const attendu = ["Langue", "Mathématiques", "DD", "DM", "Anglais", "Arts plastiques", "Éducation religieuse"];
  const ecole = M.map(([matiere, coef]) => ({ matiere, coef }));
  assert.deepEqual(ordonnerLignes(ecole).map((l) => l.matiere), attendu);
  assert.deepEqual(ordonnerLignes(M.map(([matiere, c]) => ({ matiere, coefficient: String(c) }))).map((l) => l.matiere), attendu);
  assert.equal(ecole[0].matiere, "DD", "la liste d'origine n'est pas modifiée");
  assert.deepEqual(ordonnerLignes(null), []);
});

test("plus de moyenne au point dans les écrans du bulletin", () => {
  for (const f of ["pages/Bulletins.jsx", "pages/Classement.jsx", "pages/Verifier.jsx", "composants/RecapAnnuel.jsx", "composants/ReperesClasse.jsx"])
    assert.doesNotMatch(readFileSync(`src/${f}`, "utf8"), /toFixed\(2\)/, f);
});

test("colonne Appréciation : seulement si une matière en a une, école et parent", () => {
  for (const x of [null, [], [undefined, null, ""], ["  "]]) assert.equal(avecAppreciations(x), false);
  assert.equal(avecAppreciations([undefined, "Bon travail."]), true);
  for (const f of ["Bulletins", "ParentEnfant"])
    assert.match(readFileSync(`src/pages/${f}.jsx`, "utf8"), /colAppreciation && <th[^>]*>Appréciation/, f);
});
