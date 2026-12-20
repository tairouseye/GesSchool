// Lot B de l'audit de l'espace parents (17/12/2026, v3.1.0) : accueil à un
// seul chemin, textes lisibles, téléchargement allégé.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const lire = (f) => readFileSync(f, "utf8");

test("accueil : plus de rangée d'onglets ni de phrase d'introduction, toute la carte ouvre la fiche", () => {
  const A = lire("src/pages/ParentAccueil.jsx");
  assert.doesNotMatch(A, /OngletsEnfant|en un coup d&apos;œil/);
  assert.ok(A.includes("<Link to={`/parent/enfant/${e.eleve_id}`}"));
});

test("bandeau des notifications d'une ligne chez les parents", () => {
  assert.match(lire("src/composants/InvitePush.jsx"), /export default function InvitePush\(\{ compact = false \}\)/);
});

//  La garde : aucun texte de moins de 12 px dans l'espace parents, et
//  `text-xs` (12 px) interdit — 14 px pour ce qui se lit. Seuls la barre
//  d'onglets du bas et ses compteurs gardent un 12 px explicite.
test("espace parents : aucun texte trop petit", () => {
  const fichiers = readdirSync("src/pages").filter((f) => /^Parent.*\.jsx$/.test(f)).map((f) => `src/pages/${f}`);
  assert.ok(fichiers.length >= 7);
  //  v3.1.1 : l'encart « Notifications sur le téléphone » de la page Alertes.
  fichiers.push("src/composants/ActivationPush.jsx");
  for (const f of fichiers) {
    const s = lire(f);
    assert.doesNotMatch(s, /\btext-xs\b/, `${f} : text-xs (12 px) — utiliser text-sm`);
    assert.doesNotMatch(s, /\btext-\[(?:[0-9]|1[01])(?:\.\d)?px\]/, `${f} : texte de moins de 12 px`);
  }
});

test("installation : les gros écrans de l'école ne sont pas préchargés", () => {
  const V = lire("vite.config.js");
  for (const m of ["xlsx-", "pdf-", "RH-", "mode-emploi.html"]) assert.ok(V.includes(m), m);
  assert.match(V, /cacheName: "gs-ecrans"/);
});
