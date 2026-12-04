// GesSchool — conseil de classe et fin d'année (étape 4 de l'audit de
// l'espace École, 04/12/2026). Module PUR (testé).
//
// 🔴 AVANT : une seule liste mêlait la DÉCISION (passe, redouble) et la
// DISTINCTION (Félicitations, Encouragements…). Un élève ne pouvait pas être
// à la fois « admis » et « félicité », et le passage d'année ne lisait rien :
// les redoublants décidés au conseil étaient à ressaisir un par un.
//
// Désormais :
//   • la décision de fin d'année (dernière période) est une liste courte,
//     que le passage d'année sait lire (`codeDecision`) ;
//   • la distinction est à part, à chaque période ;
//   • le conseil peut partir d'une PROPOSITION faite à partir des moyennes,
//     qu'il corrige (rien n'est imposé).

export const DECISIONS_FIN = [
  "Admis(e) en classe supérieure",
  "Redouble la classe",
  "Exclu(e) de l'établissement",
];

export const DISTINCTIONS = [
  "Félicitations",
  "Tableau d'honneur",
  "Encouragements",
  "Avertissement (travail)",
  "Blâme (conduite)",
];

/**
 * Ce que dit une décision, pour le passage d'année.
 * Lit aussi les libellés anciens (« Passage en classe supérieure ») et ceux
 * tapés à la main. → "passe" | "redouble" | "sortant" | null
 */
export function codeDecision(texte) {
  const t = String(texte ?? "").trim().toLowerCase();
  if (!t) return null;
  if (/redoubl|non admis|ajourn/.test(t)) return "redouble";
  if (/exclu|renvoi|renvoy|quitte|sortant|orient/.test(t)) return "sortant";
  if (/admis|passage|passe|promu/.test(t)) return "passe";
  return null;
}

/** Libellé court pour l'écran du passage d'année. */
export const LIBELLE_CODE = { passe: "Admis(e)", redouble: "Redouble", sortant: "Sort de l'école" };

/**
 * Décision proposée à partir de la moyenne annuelle : au-dessus de la
 * moyenne de passage → admis, en dessous → redouble. Sans moyenne : rien.
 */
export function proposerDecision(moyenneAnnuelle, seuil = 10) {
  if (moyenneAnnuelle == null || moyenneAnnuelle === "") return "";
  return Number(moyenneAnnuelle) >= Number(seuil) ? DECISIONS_FIN[0] : DECISIONS_FIN[1];
}

/**
 * Distinction proposée à partir de la moyenne (sur le barème de l'école) :
 * 16 → Félicitations, 14 → Tableau d'honneur, 12 → Encouragements (sur 20,
 * ramené au barème). Avertissement et blâme restent au jugement du conseil.
 */
export function proposerDistinction(moyenne, bareme = 20) {
  if (moyenne == null || moyenne === "") return "";
  const m = (Number(moyenne) / (Number(bareme) || 20)) * 20;
  if (m >= 16) return "Félicitations";
  if (m >= 14) return "Tableau d'honneur";
  if (m >= 12) return "Encouragements";
  return "";
}

/**
 * Remplit les cases VIDES du conseil avec les propositions ; ce qui a déjà
 * été choisi n'est jamais écrasé.
 * @param lignes [{eleve_id, moyenne, annuelle, decision, distinction, fige}]
 */
export function completerConseil(lignes = [], { derniere = false, seuil = 10, bareme = 20 } = {}) {
  return lignes.map((l) => {
    if (l.fige) return l;
    const base = derniere && l.annuelle != null ? l.annuelle : l.moyenne;
    return {
      ...l,
      distinction: l.distinction || proposerDistinction(base, bareme),
      decision: derniere ? (l.decision || proposerDecision(l.annuelle ?? l.moyenne, seuil)) : l.decision,
    };
  });
}

/**
 * Poids des périodes pour la moyenne annuelle, depuis ce que l'on tape :
 * « 1, 1, 2 » ou « 1-1-2 » → [1, 1, 2]. Vide → [] (chaque période compte
 * pareil). Illisible → null.
 */
export function lirePoids(texte) {
  const t = String(texte ?? "").trim();
  if (!t) return [];
  const morceaux = t.split(/[\s,;/-]+/).filter(Boolean).map((x) => x.replace(",", "."));
  if (morceaux.some((x) => !/^\d+(\.\d+)?$/.test(x))) return null;
  return morceaux.map(Number);
}

/** [1, 1, 2] → « 1 - 1 - 2 » ; [] → « ». */
export const ecrirePoids = (poids) => (Array.isArray(poids) ? poids.join(" - ") : "");

/** Une explication en français de la règle annuelle. */
export function expliquerPoids(poids = []) {
  if (!Array.isArray(poids) || poids.length === 0 || poids.every((p) => p === poids[0])) {
    return "chaque période compte pareil";
  }
  return poids.map((p, i) => `période ${i + 1} × ${p}`).join(", ");
}
