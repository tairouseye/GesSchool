// Étape 5 de l'audit de l'espace École (04/12/2026) : gagner du temps au
// quotidien. Ce qui s'éprouve sans base : la saisie rapide des notes
// (clavier, collage Excel, messages au lieu d'effacer), l'appel par
// demi-journée, le menu allégé, l'accueil du surveillant, et la migration 241.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chargerLib } from "./bundle.helper.mjs";

const T = await chargerLib("etape5", [
  'export * from "@/lib/saisieNotes.js";',
  'export { diffAppel, momentParDefaut, MOMENTS } from "@/lib/viescolaire.js";',
  'export { ESPACES, grouperItems } from "@/lib/espaces.js";',
]);
const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const MIG = lire("supabase/migrations/241_appel_demi_journee.sql");

// --- 5.1 / 5.5 Saisie des notes ---------------------------------------------------

test("coller une colonne d'Excel : une valeur par élève, « abs » = absent, vides gardés", () => {
  assert.deepEqual(T.collerNotes("12\r\n14,5\r\nabs\r\n\r\n9\r\n"), [
    { valeur: "12", absent: false }, { valeur: "14,5", absent: false },
    { valeur: "", absent: true }, { valeur: "", absent: false }, { valeur: "9", absent: false },
  ]);
  assert.deepEqual(T.collerNotes("15\tDiop Awa\n8\tFall Moussa"), [
    { valeur: "15", absent: false }, { valeur: "8", absent: false },
  ]);                                                      // la première colonne seulement
  assert.equal(T.collerNotes("12"), null);                // un nombre seul : collage ordinaire
  assert.equal(T.collerNotes("12\n"), null);
});

test("lire une note : virgule acceptée, rien d'exotique", () => {
  assert.equal(T.lireNote("12,5"), 12.5);
  assert.equal(T.lireNote(" 14 "), 14);
  assert.equal(T.lireNote(""), null);
  assert.ok(Number.isNaN(T.lireNote("1e2")));
  assert.ok(Number.isNaN(T.lireNote("0x10")));
  assert.ok(Number.isNaN(T.lireNote("douze")));
});

test("ce qui n'est pas une note est SIGNALÉ, plus effacé en silence", () => {
  assert.equal(T.erreurNote("12a", 20), "Nombre attendu");
  assert.equal(T.erreurNote("1e2", 20), "Nombre attendu");
  assert.equal(T.erreurNote("-2", 20), "Pas de note négative");
  assert.equal(T.erreurNote("12,5", 20), null);
  const notes = lire("src/pages/Notes.jsx");
  assert.doesNotMatch(notes, /replace\(\/\[\^0-9\.\]\/g, ""\)/);   // plus de nettoyage muet
  assert.match(notes, /onKeyDown=\{auClavier\(i\)\}/);
  assert.match(notes, /onPaste=\{coller\(i\)\}/);
  assert.match(notes, /Noté sur/);                                   // barème en liste
});

// --- 5.2 Appel par demi-journée ----------------------------------------------------

test("moment de l'appel : journée par défaut ; en demi-journée, selon l'heure", () => {
  const matin = new Date(2026, 11, 4, 8, 15), aprem = new Date(2026, 11, 4, 14, 30);
  assert.equal(T.momentParDefaut(matin, "journee"), "journee");
  assert.equal(T.momentParDefaut(matin, null), "journee");
  assert.equal(T.momentParDefaut(matin, "demi"), "matin");
  assert.equal(T.momentParDefaut(aprem, "demi"), "apres_midi");
  assert.deepEqual(T.MOMENTS.map(([v]) => v), ["journee", "matin", "apres_midi"]);
});

test("la feuille d'un moment porte son moment, et garde les justifications", () => {
  const d = T.diffAppel({
    ecoleId: "e", classeId: "c", date: "2026-12-04", moment: "apres_midi",
    entries: [{ eleve_id: "a", etat: "absence" }, { eleve_id: "b", etat: "retard" }],
    existantes: [{ id: "x", eleve_id: "b", type: "absence", motif: null }],
  });
  assert.equal(d.aInserer.length, 1);
  assert.equal(d.aInserer[0].moment, "apres_midi");
  assert.deepEqual(d.aMettreAJour, [{ id: "x", type: "retard", motif: null }]);   // statut non touché
  //  Sans moment (supérieur, ancien appel) : pas de clé, la base met « journee ».
  const s = T.diffAppel({ ecoleId: "e", classeId: "c", date: "d", entries: [{ eleve_id: "a", etat: "absence" }] });
  assert.equal("moment" in s.aInserer[0], false);
});

test("241 : un moment par feuille, une feuille par (classe, jour, moment)", () => {
  assert.match(MIG, /absences add column if not exists moment text not null default 'journee'/);
  assert.match(MIG, /check \(moment in \('journee', 'matin', 'apres_midi'\)\)/);
  assert.match(MIG, /unique \(classe_id, date_appel, moment\)/);
  assert.match(lire("src/lib/viescolaire.js"), /onConflict: "classe_id,date_appel,moment"/);
});

test("241 : le bulletin compte en demi-journées (journée = 2), les retards un par un", () => {
  const n = (MIG.match(/case when a\.moment = 'journee' then 2 else 1 end/g) || []).length;
  assert.equal(n, 4);                                    // absences + justifiées, × 2 fonctions
  assert.match(MIG, /count\(a\.id\) filter \(where a\.type = 'retard'\)/);
  assert.match(lire("src/pages/Bulletins.jsx"), /demi-journée/);
  assert.match(lire("src/pages/ParentEnfant.jsx"), /demi-journée/);
});

test("appel sur téléphone : boutons de 44 px (min-h-11), sous le nom", () => {
  const appel = lire("src/pages/Appel.jsx");
  assert.match(appel, /min-h-11 flex-1 rounded-lg px-3 text-sm/);
  assert.match(appel, /flex flex-col gap-2 p-3 sm:flex-row/);
});

// --- 5.3 Menu, 5.4 Surveillant ------------------------------------------------------

test("menu Pédagogie : les outils rares sont regroupés, rien n'est retiré", () => {
  const peda = T.ESPACES.find((e) => e.id === "pedagogie");
  const plus = peda.items.filter((i) => i.groupe === "Plus d'outils").map((i) => i.cle);
  assert.deepEqual(plus, ["programmation", "photos", "fournitures"]);
  const sections = T.grouperItems(peda.items).map((s) => s.groupe);
  assert.equal(sections.filter((g) => g === "Plus d'outils").length, 1);   // un seul bloc
  assert.match(lire("src/composants/Layout.jsx"), /REPLIEES_PAR_DEFAUT = new Set\(\["Plus d'outils", "Administration"\]\)/);
});

test("le surveillant a son accueil : appels, retards, justificatifs", () => {
  const acc = lire("src/composants/AccueilSurveillant.jsx");
  assert.match(acc, /sans appel/);
  assert.match(acc, /retard/);
  assert.match(acc, /justificatif/);
  assert.match(lire("src/pages/AccueilPedagogie.jsx"), /metier === "surveillant"/);
});
