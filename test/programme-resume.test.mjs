// Mig. 245 (16/12/2026, demande de Tut'Tank) : un résumé pour les parents
// dans le programme du mois, le détail officiel restant à un geste.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const MIG = lire("supabase/migrations/245_resume_programme.sql");
const ECRAN = lire("src/pages/ParentEnfant.jsx");

test("la base rend le résumé de chaque domaine, sans rien changer d'autre", () => {
  assert.match(MIG, /add column if not exists resume text/);
  assert.match(MIG, /'domaine', d\.domaine, 'resume', d\.resume, 'lignes', d\.lignes/);
  //  Toujours gardée par l'enfant du parent, comme en 214.
  assert.match(MIG, /if not coalesce\(public\._parent_possede\(p_eleve\), false\) then raise exception/);
  assert.match(MIG, /\(p\.sous_niveau_id is null or p\.sous_niveau_id = v_sn\)/);
  assert.doesNotMatch(MIG, /to anon/);
});

test("le parent lit le résumé d'abord, le détail officiel replié", () => {
  assert.match(ECRAN, /pointsDuResume\(d\.resume\)/);
  assert.match(ECRAN, /Voir le détail officiel/);
  //  Avec des résumés, rien n'est déplié d'office.
  assert.match(ECRAN, /some\(\(x\) => x\.resume\) \? -1 : 0/);
  //  Un domaine avec résumé reste affiché même sans ligne cette semaine.
  assert.match(ECRAN, /d\.lignes\.length > 0 \|\| d\.resume/);
});

test("résumé en points : un par ligne, étiquette « Arts : » en gras, ancien paragraphe = un point", async () => {
  const { chargerLib } = await import("./bundle.helper.mjs");
  const P = await chargerLib("pointsresume", ['export { pointsDuResume } from "@/lib/programmationIEF.js";']);
  assert.deepEqual(P.pointsDuResume("Sport : courir, sauter\n• Arts : les formes\n\nRéciter une comptine"), [
    { etiquette: "Sport", texte: "courir, sauter" },
    { etiquette: "Arts", texte: "les formes" },
    { etiquette: null, texte: "Réciter une comptine" },
  ]);
  assert.deepEqual(P.pointsDuResume("Un seul paragraphe. Deux phrases."), [{ etiquette: null, texte: "Un seul paragraphe. Deux phrases." }]);
  assert.deepEqual(P.pointsDuResume(null), []);
  //  Un deux-points loin dans la phrase n'en fait pas une étiquette.
  assert.equal(P.pointsDuResume("Se déplacer en suivant des indications : à gauche")[0].etiquette, null);
});

// v3.0.3 : les sigles en clair pour les parents, et la tuile Programme.
test("noms des domaines en clair (ESVS, EPSA) et tuile Programme du mois", async () => {
  const { chargerLib } = await import("./bundle.helper.mjs");
  const P = await chargerLib("nomdomaine", ['export { nomDomaine } from "@/lib/programmationIEF.js";']);
  assert.equal(P.nomDomaine("ESVS"), "Sciences et vie sociale (ESVS)");
  assert.equal(P.nomDomaine(" epsa "), "Sport et arts (EPSA)");
  assert.equal(P.nomDomaine("MATHEMATIQUES"), "Mathématiques");
  assert.equal(P.nomDomaine("Langue et communication"), "Langue et communication");
  assert.equal(P.nomDomaine("ÉVEIL"), "Éveil");
  assert.match(ECRAN, /\{ cle: "programme",\s+label: "Programme du mois", icone: "programmation" \}/);
});
