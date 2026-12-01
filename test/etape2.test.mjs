// Étape 2 de l'audit de l'espace École (30/11/2026) : des bulletins justes
// et figés. Ce qui s'éprouve sans base : le rang ex aequo, la note bornée au
// barème, les statuts qui comptent dans la classe, et les garde-fous de la
// migration 236.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chargerLib } from "./bundle.helper.mjs";

const B = await chargerLib("etape2-bulletins", ['export { classerResultats, rangLisible, STATUTS_EN_CLASSE, DEFAUT_NOTATION } from "@/lib/bulletins.js";']);
const N = await chargerLib("etape2-notes", ['export { erreurNote } from "@/lib/saisieNotes.js";']);
const MIG = readFileSync(new URL("../supabase/migrations/236_bulletins_justes_et_figes.sql", import.meta.url), "utf8");

const el = (id, moyenne) => ({ eleve: { id }, moyenne, lignes: [] });
const rangs = (rs) => Object.fromEntries(rs.map((r) => [r.eleve.id, [r.rang, r.exAequo]]));

// --- Rang ex aequo ---------------------------------------------------------

test("🔴 même moyenne = même rang, et le suivant saute (1, 2, 2, 4)", () => {
  const r = rangs(B.classerResultats([el("a", 15), el("b", 12.5), el("c", 12.5), el("d", 10)]));
  assert.deepEqual(r, { a: [1, false], b: [2, true], c: [2, true], d: [4, false] });
});

test("trois à égalité en tête : 1, 1, 1, 4", () => {
  const r = rangs(B.classerResultats([el("a", 14), el("b", 14), el("c", 14), el("d", 9)]));
  assert.deepEqual(r, { a: [1, true], b: [1, true], c: [1, true], d: [4, false] });
});

test("sans moyenne : pas de rang, en fin de liste ; les autres ne sont pas décalés", () => {
  const tries = B.classerResultats([el("x", null), el("a", 11), el("b", 13)]);
  assert.deepEqual(tries.map((t) => t.eleve.id), ["b", "a", "x"]);
  assert.deepEqual(rangs(tries), { b: [1, false], a: [2, false], x: [null, false] });
});

test("deux élèves sans moyenne ne sont pas « ex aequo »", () => {
  const r = rangs(B.classerResultats([el("x", null), el("y", null)]));
  assert.deepEqual(r, { x: [null, false], y: [null, false] });
});

test("la mention suit toujours la moyenne", () => {
  const [r] = B.classerResultats([el("a", 16)], B.DEFAUT_NOTATION);
  assert.equal(r.mention, "Très Bien");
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
