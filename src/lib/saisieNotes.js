// GesSchool — saisie des notes : ne jamais perdre ce qui a été tapé.
//
// 🔴 POURQUOI CE MODULE (audit de l'espace École, 30/11/2026, P1-11).
// Changer de matière, d'évaluation ou de page effaçait sans un mot les notes
// tapées et pas encore enregistrées : trente notes perdues en un clic.
// Trois protections s'appuient sur les fonctions ci-dessous :
//   1. un indicateur « Non enregistré » et une confirmation avant de changer
//      de sélection ;
//   2. un avertissement du navigateur avant de fermer l'onglet ;
//   3. un BROUILLON gardé sur ce poste, par évaluation : il couvre ce que le
//      routeur ne sait pas intercepter (un clic dans le menu). Au retour, la
//      saisie est rendue telle quelle, avec un message.
//
// Module PUR (hors stockage local, isolé dans deux petites fonctions) :
// la comparaison s'éprouve sans navigateur.

// Forme canonique d'une case : la valeur tapée (texte, virgule acceptée) et
// la case « absent ». Une case absente vaut « vide ».
function canon(v) {
  const absent = !!v?.absent;
  const brut = v?.valeur;
  const t = brut == null ? "" : String(brut).trim().replace(",", ".");
  // 12 et 12.0 et "12" sont la même note ; un absent n'a pas de valeur.
  const valeur = absent || t === "" ? "" : (Number.isFinite(Number(t)) ? String(Number(t)) : t);
  return `${absent ? "A" : "-"}|${valeur}`;
}

/** Les cases ont-elles changé depuis la dernière lecture ou le dernier enregistrement ? */
export function notesModifiees(initiales = {}, courantes = {}) {
  const ids = new Set([...Object.keys(initiales || {}), ...Object.keys(courantes || {})]);
  for (const id of ids) if (canon(initiales?.[id]) !== canon(courantes?.[id])) return true;
  return false;
}

/** Nombre de cases modifiées (pour le message « 3 notes non enregistrées »). */
export function nbModifiees(initiales = {}, courantes = {}) {
  const ids = new Set([...Object.keys(initiales || {}), ...Object.keys(courantes || {})]);
  let n = 0;
  for (const id of ids) if (canon(initiales?.[id]) !== canon(courantes?.[id])) n++;
  return n;
}

/**
 * Ce qui ne va pas dans une note tapée, ou `null`.
 *
 * 🔴 25 SUR 20 ÉTAIT ACCEPTÉ (audit, P1-1) : la moyenne de matière pouvait
 * dépasser 20 et fausser le rang de toute la classe. La base refuse
 * désormais (mig. 236) ; l'écran le dit AVANT, sous la case, pour que
 * l'enseignant corrige sans perdre le reste de sa saisie.
 */
export function erreurNote(valeur, bareme) {
  if (valeur == null || String(valeur).trim() === "") return null;
  const t = String(valeur).trim().replace(",", ".");
  const n = Number(t);
  if (!Number.isFinite(n)) return "Nombre attendu";
  if (n < 0) return "Pas de note négative";
  const b = Number(bareme);
  if (Number.isFinite(b) && b > 0 && n > b) return `Max ${String(b).replace(".", ",")}`;
  return null;
}

// --- Brouillon sur ce poste ------------------------------------------------
const cle = (evaluationId) => `notes_brouillon_${evaluationId}`;

export function lireBrouillon(evaluationId, stockage = globalThis.localStorage) {
  try {
    const b = JSON.parse(stockage?.getItem(cle(evaluationId)) || "null");
    return b && typeof b === "object" && b.valeurs ? b : null;
  } catch { return null; }
}

export function ecrireBrouillon(evaluationId, valeurs, stockage = globalThis.localStorage) {
  try { stockage?.setItem(cle(evaluationId), JSON.stringify({ valeurs, le: new Date().toISOString() })); } catch { /* stockage plein ou interdit : la confirmation reste */ }
}

export function effacerBrouillon(evaluationId, stockage = globalThis.localStorage) {
  try { stockage?.removeItem(cle(evaluationId)); } catch { /* ignoré */ }
}
