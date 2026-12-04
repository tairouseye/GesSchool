// GesSchool — moteur de génération d'emplois du temps (heuristique sous contraintes).
//
// Contraintes DURES respectées, en PLAGES HORAIRES (et non plus à l'heure de
// début près — audit de l'espace École, étape 3, 04/12/2026) :
//   - une classe n'a qu'un cours à la fois,
//   - un enseignant n'est jamais dans deux classes à la fois,
//   - une salle n'accueille jamais deux classes à la fois,
//   y compris face aux créneaux des classes NON régénérées, même s'ils ne
//   suivent pas la grille (emploi du temps importé d'un PDF, saisi à la main).
// Préférence SOUPLE : étaler une matière sur des jours différents.
//
// 🔴 LES VOLUMES SONT EN MINUTES. Avant, « 5 heures de français » voulait dire
// cinq créneaux — 2 h 30 avec des créneaux de 30 minutes. On place désormais
// des créneaux jusqu'à atteindre la durée demandée, sans la dépasser ; ce qui
// ne rentre pas est rapporté, en minutes.
//
// Fonction pure (testable) : ne touche pas à la base.

import { minutes, chevauche } from "@/lib/edtMinutes.js";

// Params :
//   classes           : [{ id, niveau_id, libelle }]  (classes à générer)
//   grille            : [{ jour, ordre, heure_debut, heure_fin, pause }]
//   volumesParNiveau  : { niveauId: [{ matiere_id, minutes }] }   (repli : `heures` × 60)
//   matiereLibelle    : { matiereId: "Maths" }         (pour le rapport)
//   affectationMap    : { "classeId:matiereId": enseignantId }
//   salles            : [{ id, nom }]
//   emploisExistants  : [{ classe_id, jour, heure_debut, heure_fin, enseignant_id, salle }]
//                        (créneaux des classes NON régénérées → occupation initiale)
//   indisponibilites  : [{ enseignant_id, jour, heure_debut }]  (un créneau de la grille)
export function genererEDT({
  classes = [], grille = [], volumesParNiveau = {}, matiereLibelle = {},
  affectationMap = {}, salles = [], emploisExistants = [], indisponibilites = [],
}) {
  const indispo = new Set(indisponibilites.map((i) => `${i.enseignant_id}|${i.jour}|${minutes(i.heure_debut)}`));
  // Créneaux planifiables (hors pauses), triés, avec leur durée.
  const slots = grille
    .filter((c) => !c.pause)
    .map((c) => ({ ...c, d: minutes(c.heure_debut), f: minutes(c.heure_fin) }))
    .filter((c) => c.d != null && c.f != null && c.f > c.d)
    .map((c) => ({ ...c, duree: c.f - c.d }))
    .sort((a, b) => a.jour - b.jour || a.d - b.d);

  //  Occupations, en plages : profOcc[id] = [{jour, heure_debut, heure_fin}]…
  const profOcc = new Map(), salleOcc = new Map();
  const ajouter = (m, k, c) => { if (!k) return; (m.get(k) || m.set(k, []).get(k)).push(c); };
  const libre = (m, k, c) => !k || !(m.get(k) || []).some((x) => chevauche(x, c));

  const regen = new Set(classes.map((c) => c.id));
  for (const e of emploisExistants) {
    if (regen.has(e.classe_id)) continue; // ces classes seront réécrites
    const c = { jour: e.jour, heure_debut: e.heure_debut, heure_fin: e.heure_fin };
    ajouter(profOcc, e.enseignant_id, c);
    ajouter(salleOcc, e.salle, c);
  }

  const creneaux = [];
  const nonPlaces = [];
  const sansProfSet = new Set(); // "classe|||matière" placées mais sans enseignant affecté

  for (const cl of classes) {
    const vols = (volumesParNiveau[cl.niveau_id] || [])
      .map((v) => ({
        matiere_id: v.matiere_id,
        minutes: v.minutes != null ? Number(v.minutes) || 0 : (Number(v.heures) || 0) * 60,
        enseignant_id: affectationMap[`${cl.id}:${v.matiere_id}`] || null,
      }))
      .filter((v) => v.minutes > 0)
      // Les plus contraignantes d'abord : celles qui ont un prof, puis gros volume.
      .sort((a, b) => (b.enseignant_id ? 1 : 0) - (a.enseignant_id ? 1 : 0) || b.minutes - a.minutes);

    const classeOcc = [];              // plages déjà prises par la classe
    const matiereJour = {};            // `${matiereId}|${jour}` -> nb déjà posés ce jour

    for (const v of vols) {
      let reste = v.minutes;
      for (;;) {
        const candidats = slots
          .filter((s) => s.duree <= reste
            && !classeOcc.some((x) => chevauche(x, s))
            && (!v.enseignant_id || (libre(profOcc, v.enseignant_id, s) && !indispo.has(`${v.enseignant_id}|${s.jour}|${s.d}`))))
          .sort((s1, s2) => {
            // Préfère le jour où cette matière est le moins présente (étalement).
            const d1 = matiereJour[`${v.matiere_id}|${s1.jour}`] || 0;
            const d2 = matiereJour[`${v.matiere_id}|${s2.jour}`] || 0;
            if (d1 !== d2) return d1 - d2;
            if (s1.jour !== s2.jour) return s1.jour - s2.jour;
            return s1.d - s2.d;
          });

        let place = null;
        for (const s of candidats) {
          let salleNom = null;
          if (salles.length) {
            const sl = salles.find((sa) => libre(salleOcc, sa.nom, s));
            if (!sl) continue; // aucune salle libre à ce moment → créneau suivant
            salleNom = sl.nom;
          }
          place = { s, salleNom };
          break;
        }
        if (!place) break;

        const { s, salleNom } = place;
        const c = {
          classe_id: cl.id, jour: s.jour,
          heure_debut: s.heure_debut, heure_fin: s.heure_fin,
          matiere_id: v.matiere_id, enseignant_id: v.enseignant_id, salle: salleNom,
        };
        creneaux.push(c);
        classeOcc.push(c);
        ajouter(profOcc, v.enseignant_id, c);
        ajouter(salleOcc, salleNom, c);
        matiereJour[`${v.matiere_id}|${s.jour}`] = (matiereJour[`${v.matiere_id}|${s.jour}`] || 0) + 1;
        if (!v.enseignant_id) sansProfSet.add(`${cl.libelle}|||${matiereLibelle[v.matiere_id] || "—"}`);
        reste -= s.duree;
        if (reste <= 0) break;
      }

      if (reste > 0) {
        nonPlaces.push({
          classe_id: cl.id, classe: cl.libelle,
          matiere: matiereLibelle[v.matiere_id] || "—",
          minutes: reste,
          sansProf: !v.enseignant_id,
          raison: raisonEchec(v, reste, slots, classeOcc, profOcc, indispo, salleOcc, salles),
        });
      }
    }
  }

  const sansProf = [...sansProfSet].map((s) => {
    const [classe, matiere] = s.split("|||");
    return { classe, matiere };
  });
  return { creneaux, nonPlaces, sansProf };
}

// Détermine la cause précise d'un échec de placement (pour le rapport).
function raisonEchec(v, reste, slots, classeOcc, profOcc, indispo, salleOcc, salles) {
  const libresClasse = slots.filter((s) => !classeOcc.some((x) => chevauche(x, s)));
  if (libresClasse.length === 0) return "emploi du temps de la classe déjà plein (grille trop petite)";
  const assezCourts = libresClasse.filter((s) => s.duree <= reste);
  if (assezCourts.length === 0) return "les créneaux libres sont plus longs que ce qui reste à placer";

  if (v.enseignant_id) {
    const occ = profOcc.get(v.enseignant_id) || [];
    const profLibre = assezCourts.filter((s) => !occ.some((x) => chevauche(x, s)));
    if (profLibre.length === 0) return "enseignant déjà occupé sur tous les créneaux libres de la classe";
    const dispo = profLibre.filter((s) => !indispo.has(`${v.enseignant_id}|${s.jour}|${s.d}`));
    if (dispo.length === 0) return "enseignant indisponible sur les créneaux restants";
  }
  if (salles.length) return "aucune salle libre sur les créneaux possibles";
  return "créneau indisponible";
}
