// Étape 1 de l'audit de l'espace École (30/11/2026) : « ne plus rien perdre ».
// Ce qui s'éprouve sans base : les paquets envoyés aux fonctions de la
// migration 235, la détection des notes non enregistrées et leur brouillon,
// et les garde-fous écrits dans la migration elle-même.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chargerLib } from "./bundle.helper.mjs";

const B = await chargerLib("etape1-bulletins", ['export { paquetClasse, paquetUnBulletin } from "@/lib/bulletins.js";']);
const E = await chargerLib("etape1-emploi", ['export { creneauxGeneration, lignesGrille } from "@/lib/emploi.js";']);
const N = await chargerLib("etape1-notes", ['export * from "@/lib/saisieNotes.js";']);
const MIG = readFileSync(new URL("../supabase/migrations/235_ne_plus_rien_perdre.sql", import.meta.url), "utf8");

const resultat = (id, moyenne, rang) => ({
  eleve: { id, prenom: "A", nom: "B" }, moyenne, rang, mention: "Passable",
  lignes: [{ matiere_id: "m1", moyenne: 12, coef: 2 }, { matiere_id: "m2", moyenne: 9, coef: 1 }],
});

// --- Bulletins -------------------------------------------------------------

test("🔴 l'enregistrement de la classe n'envoie AUCUNE appréciation (donc n'en efface aucune)", () => {
  const p = B.paquetClasse({ eleves: [resultat("e1", 11.5, 1), resultat("e2", 10, 2)], effectif: 2 });
  assert.equal(p.length, 2);
  //  Depuis la mig. 237, la base recalcule : le paquet ne dit que qui enregistrer.
  assert.deepEqual(p, [{ eleve_id: "e1" }, { eleve_id: "e2" }]);
});

test("un bulletin seul envoie ses appréciations et sa décision (clés présentes)", () => {
  const [b] = B.paquetUnBulletin(resultat("e1", 14, 1), {
    effectif: 30, appreciation_generale: "  Bon trimestre ", decision: "Félicitations",
    appreciations: { m1: "Très bien", m2: "   " },
  });
  assert.equal(b.appreciation_generale, "Bon trimestre");
  assert.equal(b.decision, "Félicitations");
  //  Aucun résultat envoyé : la base les recalcule (mig. 237).
  for (const k of ["moyenne", "rang", "effectif", "mention"]) assert.equal(k in b, false, k);
  assert.equal("moyenne" in b.lignes[0], false);
  assert.equal(b.lignes[0].appreciation, "Très bien");
  //  Une case vidée volontairement efface l'appréciation : la clé est présente, à null.
  assert.equal("appreciation" in b.lignes[1], true);
  assert.equal(b.lignes[1].appreciation, null);
});

test("une classe sans élève donne un paquet vide", () => {
  assert.deepEqual(B.paquetClasse({ eleves: [] }), []);
  assert.deepEqual(B.paquetClasse(null), []);
});

// --- Emploi du temps -------------------------------------------------------

test("génération : chaque créneau garde sa classe ; les vides deviennent null", () => {
  const c = E.creneauxGeneration([{ classe_id: "c1", jour: 1, heure_debut: "08:00", heure_fin: "08:30", matiere_id: "m1", enseignant_id: "", salle: undefined }]);
  assert.deepEqual(c, [{ classe_id: "c1", jour: 1, heure_debut: "08:00", heure_fin: "08:30", matiere_id: "m1", enseignant_id: null, salle: null }]);
  assert.deepEqual(E.creneauxGeneration(null), []);
});

test("grille horaire : l'ordre des lignes est conservé, la pause est un booléen", () => {
  const l = E.lignesGrille([{ heure_debut: "08:00", heure_fin: "08:15" }, { heure_debut: "08:15", heure_fin: "08:45", pause: 1 }]);
  assert.deepEqual(l, [
    { heure_debut: "08:00", heure_fin: "08:15", pause: false },
    { heure_debut: "08:15", heure_fin: "08:45", pause: true },
  ]);
});

// --- Notes non enregistrées ------------------------------------------------

test("rien de tapé : rien à perdre", () => {
  const base = { e1: { valeur: 12, absent: false } };
  assert.equal(N.notesModifiees(base, { e1: { valeur: "12", absent: false } }), false);
  assert.equal(N.notesModifiees(base, { e1: { valeur: "12.0" } }), false);
  assert.equal(N.notesModifiees({}, {}), false);
});

test("🔴 une note tapée, modifiée ou effacée est « non enregistrée »", () => {
  assert.equal(N.notesModifiees({}, { e1: { valeur: "15" } }), true);
  assert.equal(N.notesModifiees({ e1: { valeur: 12 } }, { e1: { valeur: "13" } }), true);
  assert.equal(N.notesModifiees({ e1: { valeur: 12 } }, { e1: { valeur: "" } }), true);
  assert.equal(N.notesModifiees({ e1: { valeur: 12 } }, { e1: { valeur: 12, absent: true } }), true);
});

test("une case vide reste vide, absent ou pas de ligne : même chose", () => {
  assert.equal(N.notesModifiees({}, { e1: { valeur: "" } }), false);
  assert.equal(N.notesModifiees({ e1: { valeur: null, absent: false } }, {}), false);
  //  Un absent n'a pas de valeur : la valeur tapée avant de cocher ne compte pas.
  assert.equal(N.notesModifiees({ e1: { absent: true } }, { e1: { absent: true, valeur: "8" } }), false);
});

test("le compte des notes non enregistrées", () => {
  assert.equal(N.nbModifiees({ e1: { valeur: 10 } }, { e1: { valeur: 11 }, e2: { valeur: 9 }, e3: { valeur: "" } }), 2);
});

test("brouillon : écrit, relu, effacé — par évaluation", () => {
  const mem = new Map();
  const st = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  assert.equal(N.lireBrouillon("ev1", st), null);
  N.ecrireBrouillon("ev1", { e1: { valeur: "14" } }, st);
  assert.deepEqual(N.lireBrouillon("ev1", st).valeurs, { e1: { valeur: "14" } });
  assert.equal(N.lireBrouillon("ev2", st), null);
  N.effacerBrouillon("ev1", st);
  assert.equal(N.lireBrouillon("ev1", st), null);
});

test("brouillon illisible ou stockage absent : on n'échoue pas", () => {
  const st = { getItem: () => "{pas du json", setItem: () => { throw new Error("plein"); }, removeItem: () => {} };
  assert.equal(N.lireBrouillon("ev1", st), null);
  assert.doesNotThrow(() => N.ecrireBrouillon("ev1", {}, st));
  assert.equal(N.lireBrouillon("ev1", undefined), null);
});

// --- Migration 235 : les garde-fous écrits -----------------------------------

test("mig. 235 : les trois écritures s'exécutent avec les droits de l'utilisateur (RLS inchangée)", () => {
  for (const f of ["enregistrer_bulletins", "appliquer_generation_edt", "remplacer_grille_horaire"]) {
    const bloc = MIG.slice(MIG.indexOf(`function public.${f}(`));
    const entete = bloc.slice(0, bloc.indexOf("$fn$"));
    assert.match(entete, /security invoker/, `${f} doit être SECURITY INVOKER`);
    assert.match(MIG, new RegExp(`revoke execute on function public\\.${f}\\([^)]*\\) from public, anon;`));
  }
});

test("mig. 235 : le statut d'un bulletin n'est jamais écrit par l'enregistrement", () => {
  const bloc = MIG.slice(MIG.indexOf("function public.enregistrer_bulletins("), MIG.indexOf("function public.appliquer_generation_edt("));
  assert.doesNotMatch(bloc, /\bstatut\s*=/);
  assert.doesNotMatch(bloc, /insert into bulletins \([^)]*statut/);
  //  Clé absente = valeur gardée.
  assert.match(bloc, /when x \? 'appreciation_generale'/);
  assert.match(bloc, /when x \? 'decision'/);
  assert.match(bloc, /when l \? 'appreciation'/);
});

test("mig. 235 : « Nouvelle note » sur insertion ET sur case remplie, jamais pour vide ou absent", () => {
  assert.match(MIG, /after insert or update of valeur, absent on notes/);
  assert.match(MIG, /if new\.valeur is null or coalesce\(new\.absent, false\) then return null;/);
  assert.match(MIG, /tg_op = 'UPDATE' and old\.valeur is not null/);
});
