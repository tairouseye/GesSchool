// L'accueil du parent pressé (audit du 20/12/2026, lot 2, mig. 248).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chargerLib } from "./bundle.helper.mjs";

const S = await chargerLib("syntheseenfant", ['export * from "@/lib/syntheseEnfant.js";']);
const JEUDI_SOIR = new Date(2026, 11, 17, 18, 30);
const JEUDI_MATIN = new Date(2026, 11, 17, 7, 30);
const VENDREDI_SOIR = new Date(2026, 11, 18, 19, 0);
const AWA = { eleve_id: "e1", prenom: "Awa", devise: "XOF" };
const MOUSSA = { eleve_id: "e2", prenom: "Moussa", devise: "XOF" };
const A_JOUR = { statut: "a_jour", lignes: [{ etat: "paye", montant: 1, paye: 1, mois: "2026-10" }] };
const VIDE = { echeancier: A_JOUR, factures: [], declarations: [], absences: [], bulletins: [] };
const du = (mois, libelle) => ({ etat: "en_retard", montant: 35000, paye: 0, mois, libelle });
const abs = (date_abs, autres = {}) => ({ id: date_abs, date_abs, type: "absence", statut: "non_justifie", moment: "matin", ...autres });

test("à faire : tous les enfants, payer d'abord, puis justifier, puis lire", () => {
  const { gestes, nombre, complet } = S.gestesAFaire([AWA, MOUSSA], {
    e1: { ...VIDE, absences: [abs("2026-12-15")], bulletins: [{ message: "Le bulletin du 1er trimestre est disponible." }] },
    e2: { ...VIDE, echeancier: { statut: "en_retard", lignes: [du("2026-11", "Mensualité — Novembre 2026")] } },
  }, JEUDI_SOIR);
  assert.deepEqual(gestes.map((g) => [g.prenom, g.type]), [["Moussa", "payer"], ["Awa", "justifier"], ["Awa", "bulletin"]]);
  assert.equal(gestes[0].titre.replace(/\s/g, " "), "35 000 F");
  assert.equal(gestes[0].detail, "Novembre 2026 à payer");
  assert.equal(gestes[1].detail, "Mardi matin, à justifier");
  assert.equal(gestes[1].absenceId, "2026-12-15");
  assert.equal(nombre, 3);
  assert.equal(complet, true);
});

test("🔴 une information non lue n'est jamais « rien à faire »", () => {
  assert.deepEqual(S.gestesAFaire([AWA], { e1: VIDE }, JEUDI_SOIR), { gestes: [], nombre: 0, complet: true });
  assert.equal(S.gestesAFaire([AWA, MOUSSA], { e1: VIDE, e2: null }, JEUDI_SOIR).complet, false);
  for (const cle of ["echeancier", "factures", "absences", "bulletins"]) {
    assert.equal(S.gestesAFaire([AWA], { e1: { ...VIDE, [cle]: undefined } }, JEUDI_SOIR).complet, false, cle);
  }
});

test("un paiement déclaré attend l'école : visible, mais pas compté comme à faire", () => {
  const echeancier = { statut: "en_retard", lignes: [du("2026-11", "Novembre")] };
  const r = S.gestesAFaire([AWA], { e1: { ...VIDE, echeancier, declarations: [{ statut: "en_attente" }] } }, JEUDI_SOIR);
  assert.equal(r.gestes[0].type, "attente");
  assert.equal(r.nombre, 0);
});

test("absences : regroupées, et les anciennes ne restent pas en tête toute l'année", () => {
  const g = (absences) => S.gestesAFaire([AWA], { e1: { ...VIDE, absences } }, JEUDI_SOIR).gestes;
  assert.equal(g([abs("2026-12-15"), abs("2026-12-02", { type: "retard" })])[0].titre, "2 absences et retards");
  assert.equal(g([abs("2026-12-02", { moment: null })])[0].detail, "Le 2 décembre, à justifier");
  assert.deepEqual(g([abs("2026-10-05")]), []);
  assert.deepEqual(g([abs("2026-12-15", { statut: "en_attente" })]), []);
});

const EMPLOI = [1, 2, 3, 4, 5].map((jour) => ({ jour, heure_debut: "08:00:00", heure_fin: jour === 5 ? "12:00:00" : "16:30:00" }));

test("la journée : en cours le matin, suivante le soir, lundi le vendredi soir", () => {
  assert.deepEqual(S.prochaineJournee(EMPLOI, JEUDI_MATIN), { date: "2026-12-17", titre: "Aujourd'hui", horaires: "8 h – 16 h 30" });
  assert.deepEqual(S.prochaineJournee(EMPLOI, JEUDI_SOIR), { date: "2026-12-18", titre: "Demain", horaires: "8 h – 12 h" });
  assert.equal(S.prochaineJournee(EMPLOI, VENDREDI_SOIR).titre, "Lundi");
  assert.equal(S.prochaineJournee([], JEUDI_SOIR), null);
});

test("carte d'un enfant : devoirs, dernière note, horaires", () => {
  const d = {
    emploi: EMPLOI, cahier_dernier: "2026-12-16",
    cahier: [
      { matiere: "Français", devoirs: "Exercices 4 et 5 p. 62", date_pour: "2026-12-18" },
      { matiere: "Calcul", devoirs: "Table de 4", date_pour: "2026-12-18" },
      { matiere: "Lecture", devoirs: "Pour ce matin", date_pour: "2026-12-17" },
    ],
    notes: [{ matiere: "Mathématiques", valeur: 17.5, bareme: 20, date_eval: "2026-12-12" }],
  };
  const l = S.lignesEnfant(d, JEUDI_SOIR);
  assert.deepEqual(l.map((x) => x.titre), ["Pour demain", "Dernière note", "Demain"]);
  assert.equal(l[0].texte, "Français : Exercices 4 et 5 p. 62");
  assert.equal(l[0].plus, "+ 1 autre devoir");
  assert.equal(l[1].fort, "17,5/20");
  //  Le matin, le devoir du jour compte encore.
  assert.equal(S.lignesEnfant(d, JEUDI_MATIN)[0].titre, "Pour aujourd'hui");
});

test("cahier non tenu en ligne : aucune ligne, plutôt qu'un faux « pas de devoir »", () => {
  assert.equal(S.lignesEnfant({ cahier: [], cahier_dernier: "2026-12-16" }, JEUDI_SOIR)[0].texte, "Pas de devoir noté");
  assert.deepEqual(S.lignesEnfant({ cahier: [], cahier_dernier: "2026-10-01" }, JEUDI_SOIR), []);
  assert.deepEqual(S.lignesEnfant({ cahier: [], cahier_dernier: null }, JEUDI_SOIR), []);
  assert.deepEqual(S.lignesEnfant(null), []);
});

test("mig. 248 : gardée, fermée à anon, et ne marque jamais un bulletin « consulté »", () => {
  const M = readFileSync("supabase/migrations/248_synthese_enfant.sql", "utf8").replace(/--.*$/gm, "");
  assert.match(M, /_parent_possede\(p_eleve\)/);
  assert.match(M, /revoke execute on function public\.enfant_synthese\(uuid\) from public, anon/);
  assert.doesNotMatch(M, /enfant_bulletins/);
  assert.doesNotMatch(M, /\b(insert into|update|delete from)\b/i);
});
