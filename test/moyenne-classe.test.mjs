// Moyenne de la classe et meilleure moyenne, par niveau (28/12/2026, mig. 250).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reperesClasse, reperesParNiveau } from "../src/lib/reperesClasse.js";

const lire = (f) => readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const net = (s) => s.replace(/--.*$/gm, "").replace(/\s+/g, " ").trim();
const corps = (sql, nom) => { const i = sql.indexOf(`function public.${nom}(`); return net(sql.slice(i, sql.indexOf("end $fn$;", i))); };
const MIG = lire("supabase/migrations/250_moyenne_de_classe.sql");

test("repère absent : rien, jamais 0", () => {
  assert.equal(reperesClasse({}), null);
  assert.equal(reperesClasse({ moyenne_classe: null, meilleure_moyenne: null }), null);
  assert.deepEqual(reperesClasse({ niveau: "CI", moyenne_classe: "8.83", meilleure_moyenne: 9.73 }), { niveau: "CI", moyenne: 8.83, meilleure: 9.73 });
});

test("PV : un repère par niveau, dans l'ordre", () => {
  const ci = { niveau: "CI", moyenne: 8.83, meilleure: 9.73 }, cp = { niveau: "CP", moyenne: 7.95, meilleure: 8.77 };
  assert.deepEqual(reperesParNiveau([{ repere: cp }, { repere: ci }, { repere: cp }, { repere: null }]), [ci, cp]);
  assert.deepEqual(reperesParNiveau([]), []);
});

test("calculer_bulletins : le corps de la 239, plus les repères", () => {
  const avant = corps(lire("supabase/migrations/239_fin_annee.sql"), "calculer_bulletins");
  assert.equal(corps(MIG, "calculer_bulletins").replace("_avec_reperes(_calcul_bulletins(p_classe, p_periode), p_classe)", "_calcul_bulletins(p_classe, p_periode)"), avant);
});

test("🔴 le parent : son enfant, bulletin publié, option de l'école, 3 élèves au moins", () => {
  const f = corps(MIG, "enfant_reperes_classe");
  for (const re of [/_parent_possede\(p_eleve\)/, /_acces_notes_autorise\(p_eleve\)/, /b\.statut = 'publie'/, /_montre_moyenne_classe\(b\.ecole_id\)/, /having count\(\*\) >= 3/]) assert.match(f, re);
  assert.match(corps(MIG, "_avec_reperes"), /having count\(\*\) >= 3/);
});
