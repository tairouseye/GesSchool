// GesSchool — emplois du temps en MINUTES (étape 3 de l'audit de l'espace
// École, 04/12/2026).
//
// 🔴 POURQUOI CE MODULE. Tout l'emploi du temps raisonnait en « créneaux » :
//   • un conflit n'était vu que si deux cours commençaient À LA MÊME HEURE
//     (08:00–09:00 et 08:30–09:00 passaient) ;
//   • un « volume horaire » de 5 heures voulait dire 5 créneaux — 2 h 30
//     avec des créneaux de 30 minutes ;
//   • la charge des enseignants comptait un créneau de 30 min pour une heure.
// Chez Tut'Tank, 431 créneaux sur 520 durent 30 minutes. Ici, tout se compte
// en minutes et tout chevauchement se voit, quelle que soit la durée.
//
// Une seule règle, PURE (testée), utilisée partout : saisie, modification,
// génération, copie, charge. La base porte la même règle pour la classe
// (migration 238).
//
// Les groupes : chez Tut'Tank, une classe se dédouble (« G1 », « G2 », notés
// dans le champ salle) — G1 en Conjugaison pendant que G2 fait de la Lecture.
// Ce n'est pas un conflit (28 cas réels, tous voulus).

const GROUPE = /^G\d+$/i;
export const estGroupe = (salle) => !!salle && GROUPE.test(String(salle).trim());

/** « 08:30 » ou « 08:30:00 » → 510. Vide ou illisible → null. */
export function minutes(h) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(h ?? "").trim());
  if (!m) return null;
  const hh = Number(m[1]), mm = Number(m[2]);
  if (hh > 23 || mm > 59) return null;
  return hh * 60 + mm;
}

/** 510 → « 08:30 ». */
export const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** Durée d'un créneau en minutes (0 si illisible ou à l'envers). */
export function duree(c) {
  const d = minutes(c?.heure_debut), f = minutes(c?.heure_fin);
  return d == null || f == null || f <= d ? 0 : f - d;
}

/** 270 → « 4 h 30 », 240 → « 4 h », 30 → « 30 min », 0 → « 0 h ». */
export function formatDuree(min) {
  const n = Math.max(0, Math.round(Number(min) || 0));
  const h = Math.floor(n / 60), m = n % 60;
  if (h === 0) return m === 0 ? "0 h" : `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}

/**
 * Ce que l'on tape pour un volume horaire → minutes, ou null si illisible.
 *   « 4 » → 240 (des heures, comme avant) · « 4,5 » → 270 · « 4h30 », « 4 h 30 » → 270
 *   « 45 min » → 45 · « 1h » → 60 · vide → 0
 */
export function lireDuree(texte) {
  const t = String(texte ?? "").trim().toLowerCase().replace(",", ".");
  if (t === "") return 0;
  let m = /^(\d+(?:\.\d+)?)\s*h?$/.exec(t);
  if (m) return Math.round(Number(m[1]) * 60);
  m = /^(\d+)\s*h\s*(\d{1,2})(?:\s*min)?$/.exec(t);
  if (m && Number(m[2]) < 60) return Number(m[1]) * 60 + Number(m[2]);
  m = /^(\d+)\s*(?:min|mn|m)$/.exec(t);
  if (m) return Number(m[1]);
  return null;
}

/** Deux créneaux du même jour se recouvrent-ils ? (bord à bord : non) */
export function chevauche(a, b) {
  if (Number(a?.jour) !== Number(b?.jour)) return false;
  const ad = minutes(a.heure_debut), af = minutes(a.heure_fin);
  const bd = minutes(b.heure_debut), bf = minutes(b.heure_fin);
  if ([ad, af, bd, bf].some((x) => x == null)) return false;
  return ad < bf && bd < af;
}

/** Deux groupes DIFFÉRENTS d'une même classe peuvent avoir cours en même temps. */
const groupesDifferents = (a, b) =>
  estGroupe(a.salle) && estGroupe(b.salle) && String(a.salle).trim().toUpperCase() !== String(b.salle).trim().toUpperCase();

/**
 * Ce qui ne va pas avec un créneau, face aux autres créneaux de l'école.
 *
 * @param {object} c          le créneau saisi {id?, classe_id, jour, heure_debut, heure_fin, enseignant_id, salle}
 * @param {Array}  autres     les créneaux de l'école (le créneau lui-même, s'il y est, est ignoré)
 * @param {object} noms       { classes: {id: libellé}, enseignants: {id: nom}, intitule: (c) => texte }
 * @returns {{ bloquants: string[], avertissements: string[] }}
 *   bloquants      : refusés (la base refuse aussi) — fin avant début, deux
 *                    cours en même temps dans la même classe ;
 *   avertissements : à confirmer — enseignant ou salle déjà pris ailleurs
 *                    (un regroupement de classes est possible : sport commun…).
 */
export function conflitsCreneau(c, autres = [], noms = {}) {
  const bloquants = [], avertissements = [];
  const d = minutes(c?.heure_debut), f = minutes(c?.heure_fin);
  if (d == null || f == null) return { bloquants: ["Indiquez l'heure de début et l'heure de fin."], avertissements };
  if (f <= d) return { bloquants: ["L'heure de fin doit être après l'heure de début."], avertissements };

  const classe = (id) => noms.classes?.[id] || "une autre classe";
  const ens = (id) => noms.enseignants?.[id] || "Cet enseignant";
  const quoi = (x) => (noms.intitule ? noms.intitule(x) : "") || "un cours";
  const plage = (x) => `${hhmm(minutes(x.heure_debut))} à ${hhmm(minutes(x.heure_fin))}`;

  for (const x of autres) {
    if (!x || (c.id && x.id === c.id) || !chevauche(c, x)) continue;
    if (x.classe_id === c.classe_id && !groupesDifferents(c, x)) {
      bloquants.push(`Cette classe a déjà « ${quoi(x)} » de ${plage(x)}.`);
      continue;
    }
    if (c.enseignant_id && x.enseignant_id === c.enseignant_id) {
      avertissements.push(`${ens(c.enseignant_id)} a déjà ${classe(x.classe_id)}${x.classe_id === c.classe_id ? ` (${x.salle})` : ""} de ${plage(x)}.`);
    }
    if (c.salle && !estGroupe(c.salle) && x.classe_id !== c.classe_id
        && String(x.salle || "").trim().toLowerCase() === String(c.salle).trim().toLowerCase()) {
      avertissements.push(`La salle « ${c.salle} » accueille déjà ${classe(x.classe_id)} de ${plage(x)}.`);
    }
  }
  return { bloquants, avertissements };
}

/**
 * Copier l'emploi du temps d'une classe vers une autre (CM1 A → CM1 B).
 * Les horaires, matières et activités sont repris ; l'ENSEIGNANT est celui de
 * la classe cible pour cette matière (affectation), sinon celui « toutes
 * matières » de la classe cible, sinon personne ; la salle n'est reprise que
 * si c'est un groupe (G1, G2) — une salle appartient à sa classe.
 *
 * @returns créneaux au format de `remplacer_emploi_classe` (mig. 222)
 */
export function copierEmploi(creneaux = [], { classeCible, affectations = [] } = {}) {
  const parMatiere = {}; let toutes = null;
  for (const a of affectations) {
    if (a.classe_id !== classeCible) continue;
    if (a.matiere_id) parMatiere[a.matiere_id] ??= a.enseignant_id;
    else toutes ??= a.enseignant_id;
  }
  return creneaux.map((c) => ({
    jour: c.jour,
    heure_debut: String(c.heure_debut).slice(0, 5),
    heure_fin: String(c.heure_fin).slice(0, 5),
    matiere_id: c.matiere_id || null,
    enseignant_id: c.matiere_id ? (parMatiere[c.matiere_id] ?? toutes ?? null) : null,
    activite: c.activite || null,
    salle: estGroupe(c.salle) ? String(c.salle).trim().toUpperCase() : null,
  }));
}

/** Minutes de cours placées, par clé (enseignant, classe…). Les moments sans cours ne comptent pas. */
export function minutesPar(creneaux = [], cle) {
  const out = {};
  for (const c of creneaux) {
    const k = cle(c);
    if (k == null || !c.matiere_id) continue;
    out[k] = (out[k] || 0) + duree(c);
  }
  return out;
}

/** Le volume attendu d'une ligne `volumes_horaires`, en minutes (repli sur l'ancien compte en heures). */
export const minutesVolume = (v) =>
  v?.minutes_semaine != null ? Number(v.minutes_semaine) || 0 : (Number(v?.heures) || 0) * 60;
