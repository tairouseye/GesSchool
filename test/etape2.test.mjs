// Étape 2 de l'audit de l'espace École (30/11/2026) : des bulletins justes
// et figés. Ce qui s'éprouve sans base : le rang ex aequo, la note bornée au
// barème, les statuts qui comptent dans la classe, et les garde-fous de la
// migration 236.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chargerLib } from "./bundle.helper.mjs";

const B = await chargerLib("etape2-bulletins", ['export { depuisCalcul, rangLisible, STATUTS_EN_CLASSE } from "@/lib/bulletins.js";']);
const N = await chargerLib("etape2-notes", ['export { erreurNote } from "@/lib/saisieNotes.js";']);
const MIG = readFileSync(new URL("../supabase/migrations/236_bulletins_justes_et_figes.sql", import.meta.url), "utf8");

// --- Rang ex aequo : calculé par la base depuis la mig. 237 -------------------
//  La règle (1, 2, 2, 4) vit dans `_calcul_bulletins` ; l'écran ne fait que
//  mettre en forme. La mise en forme est vérifiée ici, la règle dans
//  test/etape2b.test.mjs et en base (supabase/tests/essai_237.sql).

const CALC = {
  effectif: 4, nb_evaluations: 3, sans_coefficient: ["m2"],
  eleves: [
    { eleve_id: "a", prenom: "A", nom: "Ba", matricule: "M1", moyenne: 15.2, rang: 1, ex_aequo: false, mention: "Bien",
      lignes: [{ matiere_id: "m1", moyenne: 15.5, coef: 2 }, { matiere_id: "m2", moyenne: 14.6, coef: 1 }] },
    { eleve_id: "b", prenom: "B", nom: "Diop", matricule: "M2", moyenne: "12.50", rang: 2, ex_aequo: true, mention: "Assez Bien", lignes: [] },
    { eleve_id: "c", prenom: "C", nom: "Fall", matricule: "M3", moyenne: 12.5, rang: 2, ex_aequo: true, mention: "Assez Bien", lignes: [] },
    { eleve_id: "x", prenom: "X", nom: "Sy", matricule: "M4", moyenne: null, rang: null, ex_aequo: false, mention: "—", lignes: [] },
  ],
};
const MATIERES = [{ id: "m1", libelle: "Français" }, { id: "m2", libelle: "Mathématiques" }];

test("🔴 le calcul de la base arrive à l'écran sous la forme connue, ex aequo compris", () => {
  const r = B.depuisCalcul(CALC, MATIERES);
  assert.equal(r.effectif, 4);
  assert.equal(r.nbEvaluations, 3);
  assert.deepEqual(r.sansCoefficient, ["Mathématiques"]);
  assert.deepEqual(r.eleves.map((e) => [e.eleve.id, e.rang, e.exAequo]), [["a", 1, false], ["b", 2, true], ["c", 2, true], ["x", null, false]]);
  assert.equal(r.eleves[1].moyenne, 12.5);            // texte numérique → nombre
  assert.equal(r.eleves[3].moyenne, null);
  assert.deepEqual(r.eleves[0].eleve, { id: "a", prenom: "A", nom: "Ba", matricule: "M1" });
  assert.deepEqual(r.eleves[0].lignes[0], { matiere_id: "m1", matiere: "Français", moyenne: 15.5, coef: 2 });
});

test("réponse vide ou absente : rien à afficher, sans planter", () => {
  //  `derniere` et `periodesAnnee` : année entière, étape 4 (mig. 239).
  assert.deepEqual(B.depuisCalcul(null), { effectif: 0, nbEvaluations: 0, sansCoefficient: [], derniere: false, periodesAnnee: [], eleves: [] });
});

test("rang lisible : 1er, 2e, 2e ex aequo, —", () => {
  assert.equal(B.rangLisible(1), "1er");
  assert.equal(B.rangLisible(2), "2e");
  assert.equal(B.rangLisible(2, true), "2e ex aequo");
  assert.equal(B.rangLisible(null), "—");
});

// --- Qui compte dans la classe ------------------------------------------------

test("🔴 seuls les inscrits et réinscrits comptent (ni pré-inscrit, ni parti)", () => {
  assert.deepEqual([...B.STATUTS_EN_CLASSE].sort(), ["inscrit", "reinscrit"]);
  for (const s of ["pre_inscrit", "transfere", "abandon", "exclu", "diplome"]) {
    assert.equal(B.STATUTS_EN_CLASSE.includes(s), false, s);
  }
});

// --- Note dans le barème -----------------------------------------------------

test("🔴 une note au-dessus du barème est signalée", () => {
  assert.equal(N.erreurNote("25", 20), "Max 20");
  assert.equal(N.erreurNote("20.5", 20), "Max 20");
  assert.equal(N.erreurNote("41", 40), "Max 40");
});

test("une note dans le barème, ou vide, passe", () => {
  assert.equal(N.erreurNote("20", 20), null);
  assert.equal(N.erreurNote("0", 20), null);
  assert.equal(N.erreurNote("12,5", 20), null);
  assert.equal(N.erreurNote("", 20), null);
  assert.equal(N.erreurNote(null, 20), null);
});

test("une saisie qui n'est pas un nombre, ou négative, est signalée", () => {
  assert.equal(N.erreurNote("1.2.3", 20), "Nombre attendu");
  assert.equal(N.erreurNote("-2", 20), "Pas de note négative");
});

// --- Migration 236 -------------------------------------------------------------

test("mig. 236 : la base refuse une note hors barème et un barème baissé sous une note", () => {
  assert.match(MIG, /new\.valeur < 0 or \(v_bareme is not null and new\.valeur > v_bareme\)/);
  assert.match(MIG, /before insert or update of valeur, evaluation_id on notes/);
  assert.match(MIG, /new\.bareme < old\.bareme/);
});

test("mig. 236 : un bulletin validé est figé, lignes comprises — la cascade reste libre", () => {
  assert.match(MIG, /old\.statut is distinct from 'brouillon' and new\.statut is distinct from 'brouillon'/);
  //  La consultation par la famille ne fait PAS partie du contenu figé.
  const bloc = MIG.slice(MIG.indexOf("function public._figer_bulletin()"), MIG.indexOf("trg_figer_bulletin"));
  assert.doesNotMatch(bloc, /consulte_le/);
  assert.match(MIG, /before insert or update or delete on bulletin_lignes/);
  assert.match(MIG, /pg_trigger_depth\(\) > 1/);
});

test("mig. 236 : « Bulletin disponible » seulement au passage à publié", () => {
  assert.match(MIG, /after update of statut on bulletins/);
  assert.match(MIG, /when \(new\.statut = 'publie' and old\.statut is distinct from 'publie'\)/);
  assert.match(MIG, /'bulletin'\);/);
});
