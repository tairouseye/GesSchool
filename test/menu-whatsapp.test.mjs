// Demandes de Tut'Tank du 16/12/2026 (lot 1, mig. 244) : questionnaire
// WhatsApp des parents, menu de la cantine semaine par semaine.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chargerLib } from "./bundle.helper.mjs";

const W = await chargerLib("choixwhatsapp", ['export * from "@/lib/choixWhatsapp.js";']);
const M = await chargerLib("menucantine", ['export * from "@/lib/menuCantine.js";']);
const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const MIG = lire("supabase/migrations/244_choix_whatsapp_menus.sql");
const ACCUEIL = lire("src/pages/ParentAccueil.jsx");

test("les sujets du questionnaire sont les mêmes dans l'appli et en base", () => {
  const cles = W.SUJETS_WHATSAPP.map(([c]) => c);
  assert.deepEqual(cles, ["annonces", "absences", "notes", "paiements", "cantine", "emploi", "evenements"]);
  assert.ok(MIG.includes(`array[${cles.map((c) => `'${c}'`).join(", ")}]`));
});

test("résumé pour l'école : réponses et nombre par sujet, du plus demandé au moins demandé", () => {
  const r = W.resumeChoix([
    { repondu_le: "2026-12-16", sujets: ["annonces", "absences"] },
    { repondu_le: "2026-12-16", sujets: ["annonces"] },
    { repondu_le: null, sujets: ["paiements"] },          // pas répondu : ne compte pas
  ]);
  assert.equal(r.total, 3);
  assert.equal(r.repondu, 2);
  assert.deepEqual(r.parSujet.slice(0, 2).map((s) => [s.cle, s.nombre]), [["annonces", 2], ["absences", 1]]);
  assert.equal(r.parSujet.length, 7);                    // les sujets à 0 restent affichés
  assert.equal(r.parSujet.find((s) => s.cle === "paiements").nombre, 0);
});

test("le bouton WhatsApp de l'accueil ouvre le questionnaire, plus une conversation", () => {
  assert.match(ACCUEIL, /to="\/parent\/whatsapp"/);
  assert.doesNotMatch(ACCUEIL, /lienWhatsApp/);
});

test("la base : le parent n'écrit que SES fiches, l'école ne lit que SES parents", () => {
  assert.match(MIG, /where profil_id = auth\.uid\(\)/);
  assert.match(MIG, /where t\.ecole_id = v_ecole and t\.profil_id is not null/);
  assert.match(MIG, /est_gestion\(\) or a_role\('direction'\)/);
  assert.match(MIG, /if not public\._parent_possede\(p_eleve\) then raise exception/);
  assert.doesNotMatch(MIG, /grant execute[^;]*to anon/);
});

test("lundi de la semaine, dimanche compris, sans glisser d'un jour", () => {
  assert.equal(M.lundiDe("2026-12-16"), "2026-12-14");  // mercredi
  assert.equal(M.lundiDe("2026-12-14"), "2026-12-14");  // lundi
  assert.equal(M.lundiDe("2026-12-20"), "2026-12-14");  // dimanche : semaine qui finit
  assert.equal(M.decalerSemaine("2026-12-28", 1), "2027-01-04");
  assert.equal(M.decalerSemaine("2026-12-14", -1), "2026-12-07");
});

test("repas du jour et jours affichés", () => {
  const menu = [{ jour: 2, plats: " Riz au poisson " }, { jour: 3, plats: "" }];
  assert.equal(M.platsDuJour(menu, new Date(2026, 11, 15)), "Riz au poisson"); // mardi
  assert.equal(M.platsDuJour(menu, new Date(2026, 11, 16)), null);             // mercredi vide
  assert.equal(M.joursAffiches(menu).length, 5);                                // sans samedi
  assert.equal(M.joursAffiches([...menu, { jour: 6, plats: "Pâtes" }]).length, 6);
  assert.match(M.libelleSemaine("2026-12-14", new Date(2026, 11, 16)), /^Semaine du 14 déc/);
  assert.match(M.libelleSemaine("2027-01-04", new Date(2026, 11, 16)), /2027/);
});
