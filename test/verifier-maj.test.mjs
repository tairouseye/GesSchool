// Bouton « Vérifier les mises à jour » (28/12/2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chercherMaj, MESSAGES_MAJ } from "../src/lib/verifierMaj.js";

const worker = (state) => { const w = new EventTarget(); w.state = state; w.passer = (s) => { w.state = s; w.dispatchEvent(new Event("statechange")); }; return w; };
const reg = (apres = {}) => { const r = { waiting: null, installing: null, appels: 0, update: async () => { r.appels += 1; Object.assign(r, apres); } }; return r; };

test("rien de nouveau : « dernière version », après une vraie recherche", async () => {
  const r = reg();
  assert.equal(await chercherMaj(r), "a_jour");
  assert.equal(r.appels, 1);
});

test("version déjà téléchargée : prête, même hors ligne", async () => {
  assert.equal(await chercherMaj({ waiting: {} }, { enLigne: false }), "prete");
});

test("nouvelle version : on attend la fin du téléchargement", async () => {
  const w = worker("installing");
  const p = chercherMaj(reg({ installing: w }));
  setTimeout(() => w.passer("installed"), 10);
  assert.equal(await p, "prete");
  const w2 = worker("installing");
  const p2 = chercherMaj(reg({ installing: w2 }), { controlee: false });
  setTimeout(() => w2.passer("installed"), 10);
  assert.equal(await p2, "a_jour", "première visite : rien à remplacer");
});

test("🔴 jamais « dernière version » quand on ne sait pas", async () => {
  assert.equal(await chercherMaj(reg(), { enLigne: false }), "hors_ligne");
  assert.equal(await chercherMaj(undefined), "echec");
  assert.equal(await chercherMaj({ update: async () => { throw new Error("réseau"); } }), "echec");
  const w = worker("installing");
  const p = chercherMaj(reg({ installing: w }));
  setTimeout(() => w.passer("redundant"), 10);
  assert.equal(await p, "echec");
  assert.equal(await chercherMaj(reg({ installing: worker("installing") }), { delai: 20 }), "lente");
  for (const e of ["a_jour", "hors_ligne", "echec", "lente", "recherche", "installation"]) assert.ok(MESSAGES_MAJ[e]);
});

test("le bouton est aux deux endroits de l'espace parent", () => {
  for (const f of ["ParentLayout", "ParentCompte"]) assert.match(readFileSync(`src/pages/${f}.jsx`, "utf8"), /<GesProSignature[^>]*avecMiseAJour/, f);
});
