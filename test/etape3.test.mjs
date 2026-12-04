// Étape 3 de l'audit de l'espace École (04/12/2026) : des emplois du temps
// fiables en 15 et 30 minutes. Ce qui s'éprouve sans base : la règle de
// chevauchement, les durées, la copie d'une classe à l'autre, le générateur en
// minutes, et les garde-fous de la migration 238.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chargerLib, chargerEDT } from "./bundle.helper.mjs";

const T = await chargerLib("etape3", ['export * from "@/lib/edtMinutes.js";']);
const { genererEDT } = await chargerEDT();
const MIG = readFileSync(new URL("../supabase/migrations/238_edt_en_minutes.sql", import.meta.url), "utf8");

const cr = (o) => ({ id: o.id, classe_id: "c1", jour: 1, heure_debut: "08:00", heure_fin: "08:30", enseignant_id: null, salle: null, ...o });
const NOMS = { classes: { c1: "CM1 A", c2: "CM1 B" }, enseignants: { p1: "M. Diop" }, intitule: (c) => c.activite || "Cours" };

// --- Durées ------------------------------------------------------------------

test("minutes et durées : 15, 30, 45 minutes se comptent pour ce qu'elles sont", () => {
  assert.equal(T.minutes("08:30"), 510);
  assert.equal(T.minutes("08:30:00"), 510);
  assert.equal(T.minutes("25:00"), null);
  assert.equal(T.duree({ heure_debut: "08:00", heure_fin: "08:15" }), 15);
  assert.equal(T.duree({ heure_debut: "08:00", heure_fin: "08:30" }), 30);
  assert.equal(T.duree({ heure_debut: "09:00", heure_fin: "08:00" }), 0);
});

test("affichage d'une durée : « 4 h 30 », « 4 h », « 45 min »", () => {
  assert.equal(T.formatDuree(270), "4 h 30");
  assert.equal(T.formatDuree(240), "4 h");
  assert.equal(T.formatDuree(45), "45 min");
  assert.equal(T.formatDuree(65), "1 h 05");
  assert.equal(T.formatDuree(0), "0 h");
});

test("saisie d'une durée : « 4 », « 4,5 », « 4h30 », « 4 h 30 », « 45 min »", () => {
  assert.equal(T.lireDuree("4"), 240);
  assert.equal(T.lireDuree("4,5"), 270);
  assert.equal(T.lireDuree("4h30"), 270);
  assert.equal(T.lireDuree("4 h 30"), 270);
  assert.equal(T.lireDuree("4 h"), 240);
  assert.equal(T.lireDuree("45 min"), 45);
  assert.equal(T.lireDuree(""), 0);
  assert.equal(T.lireDuree("beaucoup"), null);
  assert.equal(T.lireDuree("4h75"), null);
  //  Ce que le panneau réaffiche se relit à l'identique.
  for (const m of [30, 45, 240, 270, 615]) assert.equal(T.lireDuree(T.formatDuree(m)), m, String(m));
});

test("volume attendu : minutes, ou ancien compte en heures", () => {
  assert.equal(T.minutesVolume({ minutes_semaine: 270, heures: 5 }), 270);
  assert.equal(T.minutesVolume({ heures: 5 }), 300);
  assert.equal(T.minutesVolume(undefined), 0);
});

// --- Chevauchements ----------------------------------------------------------

test("🔴 08:00–09:00 et 08:30–09:00 se chevauchent (ils commencent à des heures différentes)", () => {
  assert.equal(T.chevauche(cr({ heure_fin: "09:00" }), cr({ heure_debut: "08:30", heure_fin: "09:00" })), true);
  //  Bord à bord : pas de conflit.
  assert.equal(T.chevauche(cr({}), cr({ heure_debut: "08:30", heure_fin: "09:00" })), false);
  //  Autre jour : pas de conflit.
  assert.equal(T.chevauche(cr({}), cr({ jour: 2 })), false);
});

test("🔴 même classe, même moment : refusé, avec ce qui gêne", () => {
  const { bloquants } = T.conflitsCreneau(cr({ heure_debut: "08:15", heure_fin: "08:45" }), [cr({ id: "x", activite: "Conjugaison" })], NOMS);
  assert.equal(bloquants.length, 1);
  assert.match(bloquants[0], /Conjugaison.*de 08:00 à 08:30/);
});

test("deux groupes différents (G1, G2) d'une classe : permis ; le même groupe : refusé", () => {
  const g1 = cr({ id: "x", salle: "G1" });
  assert.deepEqual(T.conflitsCreneau(cr({ salle: "g2" }), [g1], NOMS).bloquants, []);
  assert.equal(T.conflitsCreneau(cr({ salle: "G1" }), [g1], NOMS).bloquants.length, 1);
  assert.equal(T.conflitsCreneau(cr({ salle: null }), [g1], NOMS).bloquants.length, 1);
});

test("fin avant début : refusé", () => {
  assert.equal(T.conflitsCreneau(cr({ heure_debut: "09:00", heure_fin: "08:00" }), [], NOMS).bloquants.length, 1);
});

test("enseignant ou salle déjà pris dans une autre classe : avertissement, pas refus", () => {
  const ailleurs = cr({ id: "x", classe_id: "c2", enseignant_id: "p1", salle: "Salle 3", heure_debut: "08:15", heure_fin: "09:15" });
  const r = T.conflitsCreneau(cr({ enseignant_id: "p1", salle: "salle 3" }), [ailleurs], NOMS);
  assert.deepEqual(r.bloquants, []);
  assert.equal(r.avertissements.length, 2);
  assert.match(r.avertissements[0], /M\. Diop a déjà CM1 B de 08:15 à 09:15/);
  assert.match(r.avertissements[1], /salle « salle 3 »/i);
});

test("même enseignant pour G1 et G2 en même temps : avertissement (il ne peut pas être aux deux)", () => {
  const g1 = cr({ id: "x", salle: "G1", enseignant_id: "p1" });
  const r = T.conflitsCreneau(cr({ salle: "G2", enseignant_id: "p1" }), [g1], NOMS);
  assert.deepEqual(r.bloquants, []);
  assert.equal(r.avertissements.length, 1);
});

test("en modification, le créneau ne se compare pas à lui-même", () => {
  const moi = cr({ id: "x", enseignant_id: "p1" });
  assert.deepEqual(T.conflitsCreneau({ ...moi, heure_fin: "08:45" }, [moi], NOMS), { bloquants: [], avertissements: [] });
});

// --- Copie d'une classe à l'autre ---------------------------------------------

test("copie : horaires et matières repris ; enseignant de la classe cible ; salles non reprises sauf groupes", () => {
  const source = [
    { jour: 1, heure_debut: "08:00:00", heure_fin: "08:30:00", matiere_id: "m1", enseignant_id: "pA", activite: "Conjugaison", salle: "Salle 3" },
    { jour: 1, heure_debut: "08:30:00", heure_fin: "09:00:00", matiere_id: "m2", enseignant_id: "pA", activite: null, salle: "g1" },
    { jour: 1, heure_debut: "10:00:00", heure_fin: "10:15:00", matiere_id: null, enseignant_id: null, activite: "Récréation", salle: null },
  ];
  const affectations = [
    { classe_id: "cB", matiere_id: "m1", enseignant_id: "pB1" },
    { classe_id: "cB", matiere_id: null, enseignant_id: "pB" },          // « toutes matières »
    { classe_id: "cA", matiere_id: "m2", enseignant_id: "pA" },          // autre classe : ignorée
  ];
  const c = T.copierEmploi(source, { classeCible: "cB", affectations });
  assert.deepEqual(c[0], { jour: 1, heure_debut: "08:00", heure_fin: "08:30", matiere_id: "m1", enseignant_id: "pB1", activite: "Conjugaison", salle: null });
  assert.equal(c[1].enseignant_id, "pB");   // repli « toutes matières »
  assert.equal(c[1].salle, "G1");           // un groupe se garde
  assert.equal(c[2].enseignant_id, null);   // moment sans cours : personne
  assert.equal(c[2].activite, "Récréation");
});

test("minutes de cours par enseignant : les moments sans cours ne comptent pas", () => {
  const m = T.minutesPar([
    cr({ matiere_id: "m1", enseignant_id: "p1" }),
    cr({ matiere_id: "m1", enseignant_id: "p1", heure_debut: "09:00", heure_fin: "10:00" }),
    cr({ matiere_id: null, enseignant_id: "p1", heure_debut: "10:00", heure_fin: "10:15" }),
  ], (c) => c.enseignant_id);
  assert.deepEqual(m, { p1: 90 });
});

// --- Générateur en minutes ---------------------------------------------------

const grille30 = [1, 2].flatMap((jour) => ["08:00", "08:30", "09:00", "09:30"].map((h, i) => ({
  jour, ordre: i, heure_debut: h, heure_fin: T.hhmm(T.minutes(h) + 30), pause: false,
})));

test("🔴 créneaux de 30 min : « 2 h » de français = 4 créneaux, pas 2", () => {
  const { creneaux, nonPlaces } = genererEDT({
    classes: [{ id: "cA", niveau_id: "n1", libelle: "CE1" }], grille: grille30,
    volumesParNiveau: { n1: [{ matiere_id: "m1", minutes: 120 }] }, matiereLibelle: { m1: "Français" },
  });
  assert.equal(creneaux.length, 4);
  assert.equal(nonPlaces.length, 0);
});

test("ancien volume en heures : compris comme des heures (× 60), plus comme des créneaux", () => {
  const { creneaux } = genererEDT({
    classes: [{ id: "cA", niveau_id: "n1", libelle: "CE1" }], grille: grille30,
    volumesParNiveau: { n1: [{ matiere_id: "m1", heures: 1 }] }, matiereLibelle: { m1: "Français" },
  });
  assert.equal(creneaux.length, 2);
});

test("🔴 un enseignant déjà pris ailleurs sur une plage décalée n'est pas placé dessus", () => {
  //  CM1 B (non régénérée, importée d'un PDF) : p1 de 08:15 à 08:45 le lundi.
  //  Les créneaux de 08:00 et 08:30 du lundi chevauchent : interdits pour p1.
  const { creneaux } = genererEDT({
    classes: [{ id: "cA", niveau_id: "n1", libelle: "CM1 A" }], grille: grille30,
    volumesParNiveau: { n1: [{ matiere_id: "m1", minutes: 240 }] }, matiereLibelle: { m1: "Maths" },
    affectationMap: { "cA:m1": "p1" },
    emploisExistants: [{ classe_id: "cB", jour: 1, heure_debut: "08:15", heure_fin: "08:45", enseignant_id: "p1" }],
  });
  const viol = creneaux.filter((c) => c.jour === 1 && T.chevauche(c, { jour: 1, heure_debut: "08:15", heure_fin: "08:45" }));
  assert.equal(viol.length, 0);
  assert.equal(creneaux.length, 6, "8 créneaux moins les 2 qui chevauchent");
});

test("on ne dépasse pas le volume : 45 min avec des créneaux de 30 → 30 placées, 15 rapportées", () => {
  const { creneaux, nonPlaces } = genererEDT({
    classes: [{ id: "cA", niveau_id: "n1", libelle: "CE1" }], grille: grille30,
    volumesParNiveau: { n1: [{ matiere_id: "m1", minutes: 45 }] }, matiereLibelle: { m1: "Français" },
  });
  assert.equal(creneaux.length, 1);
  assert.equal(nonPlaces[0].minutes, 15);
  assert.match(nonPlaces[0].raison, /plus longs/);
});

// --- Migration 238 ----------------------------------------------------------------

test("mig. 238 : fin après début, une classe à la fois sauf groupes, volumes en minutes", () => {
  assert.match(MIG, /check \(heure_fin > heure_debut\)/);
  assert.match(MIG, /t\.heure_debut < new\.heure_fin and new\.heure_debut < t\.heure_fin/);
  assert.match(MIG, /'\^G\[0-9\]\+\$'/);
  assert.match(MIG, /before insert or update of classe_id, jour, heure_debut, heure_fin, salle on emplois_du_temps/);
  assert.match(MIG, /add column if not exists minutes_semaine int/);
  assert.match(MIG, /set minutes_semaine = heures \* 60/);
  //  L'enseignant n'est PAS bloqué en base : un regroupement est possible.
  assert.doesNotMatch(MIG.slice(MIG.indexOf("_verifier_chevauchement_classe()"), MIG.indexOf("trg_chevauchement_classe")), /enseignant_id/);
});
