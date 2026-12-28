// Moyenne de la classe et meilleure moyenne, par niveau (mig. 250). Module PUR :
// tout est calculé en base, ici on met seulement en forme.

/** Repères de la classe (mig. 250), des mêmes champs côté école et côté parent ; `null` = rien à afficher. */
export function reperesClasse(x) {
  if (x?.moyenne_classe == null || x?.meilleure_moyenne == null) return null;
  return { niveau: x.niveau || null, moyenne: Number(x.moyenne_classe), meilleure: Number(x.meilleure_moyenne) };
}

/** Un repère par niveau de la classe, dans l'ordre des noms (PV du conseil). */
export function reperesParNiveau(eleves = []) {
  const m = new Map();
  for (const r of eleves) if (r.repere) m.set(r.repere.niveau || "", r.repere);
  return [...m.values()].sort((a, b) => (a.niveau || "").localeCompare(b.niveau || "", "fr"));
}
