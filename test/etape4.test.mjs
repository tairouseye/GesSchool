// Étape 4 de l'audit de l'espace École (04/12/2026) : fin d'année et conseil
// de classe. Ce qui s'éprouve sans base : les règles du conseil (décisions,
// distinctions, propositions, poids), la mise en forme de l'année, et les
// garde-fous écrits dans la migration 239. Le calcul lui-même s'éprouve en
// base (essai_239.sql).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chargerLib } from "./bundle.helper.mjs";

const T = await chargerLib("etape4", [
  'export * from "@/lib/conseil.js";',
  'export { depuisCalcul, paquetConseil, paquetUnBulletin, DEFAUT_NOTATION } from "@/lib/bulletins.js";',
]);
const MIG = readFileSync(new URL("../supabase/migrations/239_fin_annee.sql", import.meta.url), "utf8");
const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// --- Décisions et distinctions ------------------------------------------------

test("décision et distinction sont deux listes distinctes", () => {
  assert.ok(T.DECISIONS_FIN.includes("Redouble la classe"));
  assert.ok(T.DISTINCTIONS.includes("Félicitations"));
  for (const d of T.DISTINCTIONS) assert.ok(!T.DECISIONS_FIN.includes(d));
});

test("le passage d'année lit la décision, libellés anciens et tapés à la main compris", () => {
  assert.equal(T.codeDecision("Admis(e) en classe supérieure"), "passe");
  assert.equal(T.codeDecision("Passage en classe supérieure"), "passe");
  assert.equal(T.codeDecision("Redouble la classe"), "redouble");
  assert.equal(T.codeDecision("redoublement"), "redouble");
  assert.equal(T.codeDecision("Non admis"), "redouble");
  assert.equal(T.codeDecision("Exclu(e) de l'établissement"), "sortant");
  assert.equal(T.codeDecision("Félicitations"), null);
  assert.equal(T.codeDecision(""), null);
  assert.equal(T.codeDecision(null), null);
});

test("proposition de décision : au-dessus du seuil admis, en dessous redouble, sans moyenne rien", () => {
  assert.equal(T.proposerDecision(10, 10), "Admis(e) en classe supérieure");
  assert.equal(T.proposerDecision(9.99, 10), "Redouble la classe");
  assert.equal(T.proposerDecision(null, 10), "");
});

test("proposition de distinction : 16 / 14 / 12 sur 20, ramenés au barème de l'école", () => {
  assert.equal(T.proposerDistinction(16.5), "Félicitations");
  assert.equal(T.proposerDistinction(14), "Tableau d'honneur");
  assert.equal(T.proposerDistinction(12), "Encouragements");
  assert.equal(T.proposerDistinction(11.9), "");
  assert.equal(T.proposerDistinction(8, 10), "Félicitations");   // 8/10 = 16/20
  assert.equal(T.proposerDistinction(null), "");
});

test("« Proposer » ne remplit que les cases vides et ne touche pas aux bulletins figés", () => {
  const lignes = [
    { eleve_id: "a", moyenne: 15, annuelle: 16.2, decision: "", distinction: "" },
    { eleve_id: "b", moyenne: 9, annuelle: 8, decision: "Admis(e) en classe supérieure", distinction: "" },
    { eleve_id: "c", moyenne: 17, annuelle: 17, decision: "", distinction: "", fige: true },
  ];
  const [a, b, c] = T.completerConseil(lignes, { derniere: true, seuil: 10 });
  assert.equal(a.distinction, "Félicitations");                 // sur l'annuelle à la dernière période
  assert.equal(a.decision, "Admis(e) en classe supérieure");
  assert.equal(b.decision, "Admis(e) en classe supérieure");     // choix du conseil gardé
  assert.equal(c.distinction, "");                               // figé : rien
  const [p] = T.completerConseil([{ eleve_id: "a", moyenne: 12.5, decision: "", distinction: "" }], { derniere: false });
  assert.equal(p.distinction, "Encouragements");
  assert.equal(p.decision, "");                                   // pas de décision en cours d'année
});

test("le paquet du conseil n'envoie ni moyenne ni appréciation, et saute les figés", () => {
  const paquet = T.paquetConseil([
    { eleve_id: "a", decision: "Redouble la classe", distinction: "", moyenne: 9 },
    { eleve_id: "b", decision: "", distinction: "Félicitations", fige: true },
  ]);
  assert.deepEqual(paquet, [{ eleve_id: "a", decision: "Redouble la classe", distinction: null }]);
  const un = T.paquetUnBulletin({ eleve: { id: "a" }, lignes: [] }, { distinction: "Encouragements" });
  assert.equal(un[0].distinction, "Encouragements");
});

// --- Moyenne annuelle ---------------------------------------------------------

test("poids des périodes : « 1 - 1 - 2 », « 1,1,2 », vide, illisible", () => {
  assert.deepEqual(T.lirePoids("1 - 1 - 2"), [1, 1, 2]);
  assert.deepEqual(T.lirePoids("1, 1, 2"), [1, 1, 2]);
  assert.deepEqual(T.lirePoids(""), []);
  assert.equal(T.lirePoids("un deux"), null);
  assert.equal(T.ecrirePoids([1, 1, 2]), "1 - 1 - 2");
  assert.equal(T.expliquerPoids([]), "chaque période compte pareil");
  assert.match(T.expliquerPoids([1, 1, 2]), /période 3 × 2/);
});

test("réglages par défaut : rien ne change pour une école qui ne touche à rien", () => {
  assert.deepEqual(T.DEFAUT_NOTATION.poids_periodes, []);
  assert.equal(T.DEFAUT_NOTATION.absence_non_justifiee, "ignoree");
});

test("le calcul de la dernière période porte l'année de chaque élève", () => {
  const r = T.depuisCalcul({
    effectif: 2, nb_evaluations: 3, derniere_periode: true,
    periodes_annee: [{ id: "p1", libelle: "T1", poids: 1, notee: true }],
    eleves: [
      { eleve_id: "a", prenom: "A", nom: "X", moyenne: "14.5", rang: 1, mention: "Bien", lignes: [],
        annuel: { moyenne: "13.25", rang: 2, ex_aequo: true, mention: "Assez Bien",
                  recap: [{ libelle: "T1", moyenne: "12" }, { libelle: "T2", moyenne: null }] } },
      { eleve_id: "b", prenom: "B", nom: "Y", moyenne: null, rang: null, mention: "—", lignes: [] },
    ],
  });
  assert.equal(r.derniere, true);
  assert.equal(r.periodesAnnee[0].libelle, "T1");
  assert.deepEqual(r.eleves[0].annuel, {
    moyenne: 13.25, rang: 2, exAequo: true, mention: "Assez Bien",
    recap: [{ libelle: "T1", moyenne: 12 }, { libelle: "T2", moyenne: null }] });
  assert.equal(r.eleves[1].annuel, null);
  assert.equal(T.depuisCalcul({ eleves: [] }).derniere, false);
});

// --- Garde-fous de la migration 239 ----------------------------------------------

test("239 : moyenne annuelle pondérée, période sans évaluation exclue, rang ex aequo", () => {
  const an = MIG.slice(MIG.indexOf("function public._calcul_annuel("), MIG.indexOf("function public._peut_voir_resultats("));
  assert.match(an, /poids_periodes/);
  assert.match(an, /sum\(x\.moyenne \* x\.poids\) filter \(where x\.moyenne is not null\)/);
  assert.match(an, /nb_evaluations'\)::int, 0\) > 0 then e->'moyenne'/);
  assert.match(an, /rank\(\) over \(order by an\.moy desc nulls last\)/);
});

test("239 : absent = ignoré par défaut ; « zéro » seulement sans absence justifiée ce jour-là", () => {
  assert.match(MIG, /coalesce\(v_cfg->>'absence_non_justifiee', 'ignoree'\) = 'zero'/);
  assert.match(MIG, /a\.statut = 'justifie'/);
  assert.match(MIG, /a\.date_abs = ev\.date_eval/);
});

test("239 : les nouvelles colonnes sont calculées (pas saisies) et figées avec le bulletin", () => {
  const garde = MIG.slice(MIG.indexOf("function public._resultats_bulletin_calcules("), MIG.indexOf("function public._figer_bulletin("));
  assert.match(garde, /new\.moyenne_annuelle, new\.rang_annuel, new\.recap_annuel/);
  const figer = MIG.slice(MIG.indexOf("function public._figer_bulletin("), MIG.indexOf("-- --- 8."));
  assert.match(figer, /new\.distinction/);
  assert.match(figer, /new\.moyenne_annuelle, new\.rang_annuel, new\.recap_annuel/);
});

test("239 : une période clôturée bloque notes et évaluations, pas l'éditeur SQL", () => {
  assert.match(MIG, /create trigger trg_periode_ouverte\s+before insert or update or delete on notes/);
  assert.match(MIG, /create trigger trg_periode_ouverte\s+before insert or update or delete on evaluations/);
  assert.match(MIG, /current_user not in \('authenticated', 'anon'\)/);
  assert.match(MIG, /trg_audit_periodes[\s\S]*trg_journaliser_acte/);
});

test("239 : le parent reçoit l'appréciation, la décision, la distinction et l'année", () => {
  const fn = MIG.slice(MIG.indexOf("create function public.enfant_bulletins("));
  for (const c of ["appreciation text", "decision text", "distinction text", "moyenne_annuelle numeric", "recap_annuel jsonb"]) {
    assert.ok(fn.includes(c), c);
  }
  assert.match(fn, /afficher_decision/);                          // le choix d'affichage de l'école est respecté
  assert.match(fn, /revoke execute on function public\.enfant_bulletins\(uuid\) from public, anon/);
});

test("240 : le verrou de clôture s'exécute avec les droits de celui qui écrit", () => {
  //  Dans une fonction SECURITY DEFINER, current_user est le propriétaire :
  //  le test « authenticated » ne voyait jamais personne (essai_239, 9 et 10 KO).
  const M240 = lire("supabase/migrations/240_cloture_effective.sql");
  const fn = M240.slice(M240.indexOf("function public._periode_ouverte("));
  assert.match(fn, /security invoker/);
  assert.doesNotMatch(fn.slice(0, fn.indexOf("$fn$")), /security definer/);
  assert.match(fn, /current_user not in \('authenticated', 'anon'\)/);
  assert.match(fn, /_periode_close\(v_ids\)/);
});

// --- Écrans -----------------------------------------------------------------------

test("écrans : clôture, conseil, passage d'année, classement annuel", () => {
  assert.match(lire("src/pages/Bulletins.jsx"), /Clôturer la période/);
  assert.match(lire("src/pages/Bulletins.jsx"), /function ModaleConseil/);
  assert.match(lire("src/pages/Notes.jsx"), /fermee/);
  assert.match(lire("src/lib/annee.js"), /decisionsDuConseil/);
  assert.match(lire("src/pages/PassageAnnee.jsx"), /cible_redouble_id/);
  assert.match(lire("src/pages/Classement.jsx"), /Année entière/);
  assert.match(lire("src/pages/ParentEnfant.jsx"), /RecapAnnuel/);
});
