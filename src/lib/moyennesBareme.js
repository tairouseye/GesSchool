// Les moyennes sur le barème de l'école (Paramètres → Notation), pas sur 20
// en dur (28/12/2026) : une école notée sur 10 lisait « 8,4 » en vert sur le
// bulletin et « 16,8/20 » à côté.

/** Barème utilisable : un nombre positif, 20 sinon. */
export const baremeValide = (b) => (Number(b) > 0 ? Number(b) : 20);

/** Une moyenne calculée sur 20, ramenée au barème de l'école. */
export const depuis20 = (moyenne, bareme) =>
  moyenne == null ? null : (Number(moyenne) / 20) * baremeValide(bareme);

/**
 * Moyenne d'une matière sur le barème de l'école : chaque note rapportée au
 * sien, pondérée par le coefficient de l'évaluation (règle du bulletin).
 */
export function moyenneMatiere(notes = [], bareme = 20) {
  let somme = 0, coefs = 0;
  for (const n of notes) {
    const c = Number(n.coefficient) || 1;
    somme += (Number(n.valeur) / baremeValide(n.bareme)) * c;
    coefs += c;
  }
  return coefs ? (somme / coefs) * baremeValide(bareme) : null;
}
