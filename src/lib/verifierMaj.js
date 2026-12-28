// « Vérifier les mises à jour » (28/12/2026) : le parent n'attend plus que le
// bandeau paraisse. Module PUR : on lui passe l'enregistrement du service worker.

export const MESSAGES_MAJ = {
  recherche: "Recherche d'une nouvelle version…",
  installation: "Nouvelle version trouvée. Installation… la page va se recharger.",
  a_jour: "Vous avez la dernière version.",
  hors_ligne: "Pas de connexion internet. Réessayez une fois connecté.",
  lente: "Le téléchargement est long. Gardez l'application ouverte : un message s'affichera quand la mise à jour sera prête.",
  echec: "La vérification n'a pas abouti. Réessayez dans quelques minutes.",
};

/** Attend la fin du téléchargement : « prete », « echec » ou « lente ». */
const finInstallation = (worker, delai) => new Promise((ok) => {
  const lire = () => {
    if (worker.state === "redundant") finir("echec");
    else if (worker.state !== "installing") finir("prete");
  };
  const minuteur = setTimeout(() => finir("lente"), delai);
  function finir(r) { clearTimeout(minuteur); worker.removeEventListener("statechange", lire); ok(r); }
  worker.addEventListener("statechange", lire);
  lire();
});

/**
 * Cherche une nouvelle version : « prete », « a_jour », « hors_ligne »,
 * « lente » ou « echec ». N'annonce « a_jour » que si la recherche a réussi.
 */
export async function chercherMaj(reg, { enLigne = true, controlee = true, delai = 90000 } = {}) {
  if (reg?.waiting) return "prete"; // déjà téléchargée : s'installe même hors ligne
  if (!enLigne) return "hors_ligne";
  if (!reg) return "echec";
  try { await reg.update(); } catch { return "echec"; }
  if (reg.installing) {
    const r = await finInstallation(reg.installing, delai);
    if (r !== "prete") return r;
    //  Toute première visite : rien n'est remplacé, la page est déjà la bonne.
    return controlee ? "prete" : "a_jour";
  }
  return reg.waiting ? "prete" : "a_jour";
}
