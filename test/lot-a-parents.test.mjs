// Lot A de l'audit de l'espace parents (17/12/2026, v3.0.4) : les gestes
// simples ne doivent pas revenir en arrière.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lire = (f) => readFileSync(f, "utf8");

test("bandeau des notifications : sur l'accueil seulement, après les enfants", () => {
  assert.doesNotMatch(lire("src/pages/ParentLayout.jsx"), /InvitePush/);
  const A = lire("src/pages/ParentAccueil.jsx");
  assert.ok(A.indexOf("<InvitePush compact />") > A.indexOf("<CarteEnfant key"));
});

test("WhatsApp une seule fois sur l'accueil (plus de grande carte d'invitation)", () => {
  const A = lire("src/pages/ParentAccueil.jsx");
  assert.doesNotMatch(A, /InvitationWhatsApp/);
  assert.match(A, /pastille=\{choixWa && !aRepondu \? "Nouveau" : null\}/);
});

test("Paiements : un bouton Payer dans la première carte quand le mois dû a sa facture", () => {
  const E = lire("src/pages/ParentEnfant.jsx");
  assert.match(E, /const factureDue = !retard && resEch/);
  assert.match(E, /onClick=\{\(\) => payerUneFacture\(factureDue\.f\)\}/);
  assert.match(E, /onPayer=\{payerUneFacture\}/);
});

test("connexion de l'école : « mot de passe oublié » dit que le code sert aussi à ça", () => {
  const C = lire("src/pages/Connexion.jsx");
  assert.match(C, /"Première connexion ou mot de passe oublié \? J'ai un code"/);
  assert.match(C, /Pas de code, ou mot de passe oublié \?/);
});
