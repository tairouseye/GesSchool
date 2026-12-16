// Étape 7 de l'audit de l'espace École, lot 7.2 (04/12/2026) : SMS
// automatiques aux parents, PRÉPARÉS sans fournisseur. Décisions de l'école :
// tous les parents ; absence, relance d'impayé, bulletin publié.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chargerLib } from "./bundle.helper.mjs";

const S = await chargerLib("etape7sms", ['export * from "@/lib/sms.js";']);
const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const MIG = lire("supabase/migrations/243_sms_parents.sql");

test("les trois événements choisis, et pas les retards", () => {
  assert.deepEqual(S.EVENEMENTS_SMS.map(([c]) => c), ["absence", "relance", "bulletin"]);
  assert.match(MIG, /check \(evenement in \('absence', 'relance', 'bulletin'\)\)/);
  assert.match(MIG, /if new\.type <> 'absence' then return null/);   // un retard ne prépare rien
});

test("éteint par défaut, et réglable par le promoteur seulement", () => {
  assert.equal(S.DEFAUT_SMS.actif, false);
  assert.match(MIG, /jsonb_build_object\('actif', false/);
  const r = lire("src/lib/parametresRubriques.js");
  assert.match(r, /id: "sms", groupe: "Communication"[\s\S]{0,120}promoteurSeul: true/);
});

test("aucun fournisseur : rien ne part, tout est mis en file", () => {
  assert.match(MIG, /statut\s+text not null default 'en_attente'/);
  assert.doesNotMatch(MIG, /net\.http_post|http_request/);          // aucun appel sortant
  assert.match(lire("src/pages/Parametres.jsx"), /Aucun fournisseur SMS n'est encore branché/);
});

test("jamais deux fois le même SMS, et rien pour qui a refusé", () => {
  assert.match(MIG, /unique index if not exists sms_envois_unique on sms_envois \(evenement, source_id, tuteur_id\)/);
  assert.match(MIG, /not t\.sms_refuse/);
  assert.match(MIG, /on conflict \(evenement, source_id, tuteur_id\) do nothing/);
  assert.match(lire("src/pages/ParentCompte.jsx"), /Recevoir les SMS de l&apos;école/);
});

test("une absence corrigée ou une relance annulée : le SMS en attente est annulé", () => {
  assert.match(MIG, /trg_sms_absence_retiree after delete or update of type on absences/);
  assert.match(MIG, /trg_sms_relance_annulee after update of annulee_le on relances/);
});

test("la file n'est lisible que par le promoteur et la direction ; personne n'y écrit par l'API", () => {
  assert.match(MIG, /alter table sms_envois enable row level security/);
  assert.match(MIG, /create policy sms_envois_lecture on sms_envois for select/);
  assert.doesNotMatch(MIG, /create policy \w+ on sms_envois for (insert|update|delete|all)/);
});

test("un SMS = 160 caractères ; au-delà, 153 par morceau", () => {
  assert.equal(S.nbSms("x".repeat(160)), 1);
  assert.equal(S.nbSms("x".repeat(161)), 2);
  assert.equal(S.nbSms("x".repeat(306)), 2);
  assert.equal(S.nbSms("x".repeat(307)), 3);
});

test("relances : aux responsables du paiement quand il y en a ; textes sans Unicode", () => {
  assert.match(MIG, /'relance', new\.id,[\s\S]{0,400}, true\);/);
  assert.match(MIG, /translate\(/);
  assert.doesNotMatch(MIG.slice(MIG.indexOf("-- --- 4.")), /' est absent[e]? '[^;]*ê/);
});
