// Présentation du bulletin, commune à l'école et au parent (28/12/2026).
// Module PUR : on met en forme, on ne calcule rien.

/** « 9,70 » : deux décimales, avec la virgule. Pas de moyenne : « — », jamais 0. */
export const fmtMoyenne = (x) =>
  (x == null || x === "" || Number.isNaN(Number(x)) ? "—" : Number(x).toFixed(2).replace(".", ","));

/**
 * L'ordre des matières : le plus fort coefficient d'abord, puis l'alphabet.
 * La base les rendait dans l'ordre de leurs identifiants, c'est-à-dire au hasard.
 */
export const ordonnerLignes = (lignes = []) => [...(lignes ?? [])].sort((a, b) =>
  (Number(b.coef ?? b.coefficient) || 0) - (Number(a.coef ?? a.coefficient) || 0)
  || String(a.matiere || "").localeCompare(String(b.matiere || ""), "fr"));

/** La colonne « Appréciation » ne s'affiche que si une matière au moins en a une. */
export const avecAppreciations = (textes = []) => (textes ?? []).some((t) => String(t ?? "").trim() !== "");
