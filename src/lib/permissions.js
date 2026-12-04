// GesSchool — permissions par rôle (RBAC hiérarchique).
// Modèle de délégation : le promoteur (admin_ecole) configure l'école et crée
// les responsables ; chaque responsable est CLOISONNÉ à son domaine et gère ses
// propres sous-utilisateurs.
//   - admin_ecole / super_admin : accès complet (tous les espaces + config).
//   - direction  = Responsable pédagogique (espace Pédagogie).
//   - comptable  = Responsable Gestion / finances.
//   - rh         = Responsable RH & Paie.
//   - secretaire = Secrétaire / Caisse (opérationnel Gestion).

import { couvreSuperieur } from "@/lib/paliers.js";

// Les « rôles complets » voient tout. NB : `direction` N'EST PLUS complet — il
// est désormais responsable pédagogique cloisonné.
export const ROLES_COMPLETS = ["super_admin", "admin_ecole"];

// Libellés lisibles des rôles (pour l'UI).
export const LIBELLES_ROLES = {
  super_admin: "Super admin",
  admin_ecole: "Promoteur",
  direction: "Responsable pédagogique",
  comptable: "Comptable / Gestion",
  rh: "Responsable RH",
  secretaire: "Secrétaire / Caisse",
  enseignant: "Enseignant",
  surveillant: "Surveillant",
  parent: "Parent",
  etudiant: "Étudiant",
  bibliothecaire: "Bibliothécaire",
};

// Pour chaque page : rôles autorisés EN PLUS des rôles complets.
//  "*"  = tout le personnel ;  []  = réservé aux rôles complets (promoteur).
const ACCES = {
  dashboard: "*",

  // --- Espace Pédagogie — responsable : direction (voit tout l'espace) ---
  _pedagogie: ["direction", "enseignant", "surveillant"], // accueil Pédagogie
  appel: ["direction", "enseignant", "surveillant"],
  //  Au superieur la presence se pointe par SEANCE (mig. 171) : memes
  //  roles, ecran distinct — la cle est la seance, pas la journee.
  appel_sup: ["direction", "enseignant", "surveillant"],
  //  Suivi des acquis du prescolaire (mig. 172) : on y OBSERVE, on n y note
  //  pas. Memes roles que les notes — c est le meme travail pedagogique.
  acquis: ["direction", "enseignant"],
  cahier: ["direction", "enseignant", "surveillant"],
  //  Importer la planification de l'IEF est un acte de STRUCTURE : elle est
  //  partagée par toutes les classes d'un niveau. Si chaque enseignante
  //  pouvait la réécrire, celle de CM1 A écraserait celle de CM1 B. Mêmes
  //  rôles que la RLS de la migration 165 — le contrôle frontend ne fait que
  //  refléter celui de la base, il ne le remplace pas.
  programmation: ["direction"],
  progression: ["direction", "enseignant"],
  notes: ["direction", "enseignant"],
  bulletins: ["direction", "enseignant"],
  classement: ["direction", "enseignant"],
  assiduite: ["direction", "enseignant", "surveillant"],
  vie_scolaire: ["direction", "surveillant", "enseignant"],
  emploi: ["direction", "enseignant"],
  fournitures: ["direction", "enseignant"],
  structure: ["direction"],

  // --- Supérieur (LMD) : structure académique & maquettes (bascule par type) ---
  filieres: ["direction"],
  inscriptions_sup: ["direction", "comptable", "secretaire"],
  notes_lmd: ["direction", "enseignant"],
  deliberations_sup: ["direction", "comptable", "secretaire"],
  codes_etudiants: ["direction", "comptable", "secretaire"],
  // L'emploi du temps du supérieur est une page distincte : il se planifie par
  // filière/semestre, pas par classe (cf. migration 138).
  emploi_sup: ["direction", "enseignant"],
  // Admissions : acte de scolarité. Mêmes rôles que la RLS de `candidatures`
  // (mig. 140) — un enseignant n'a pas à lire les dossiers de candidature.
  admissions: ["direction", "secretaire"],

  // --- Bibliothèque universitaire (module payant, réservé au supérieur) ---
  bibliotheque: ["direction", "bibliothecaire", "enseignant", "secretaire"],
  biblio_circulation: ["direction", "bibliothecaire"],
  biblio_depots: ["direction", "bibliothecaire"],
  biblio_acquisitions: ["direction", "bibliothecaire", "comptable"],
  biblio_inventaire: ["direction", "bibliothecaire", "comptable"],

  // Élèves — présent en Pédagogie ET Gestion.
  eleves: ["direction", "surveillant", "enseignant", "comptable", "secretaire"],
  //  Prendre les photos est un acte administratif sur le dossier de
  //  l'enfant : direction et secretariat. Un enseignant tient sa classe,
  //  il ne constitue pas les dossiers — et une photo d'enfant se confie au
  //  moins de mains possible.
  photos: ["direction", "secretaire"],

  // Codes d'accès parents (génération/envoi en masse) — mêmes rôles que la RPC
  // `generer_code_tuteur` : responsable pédagogique + côté Gestion.
  codes_parents: ["direction", "comptable", "secretaire"],

  // --- Espace Gestion — responsable : comptable ; opérationnel : secretaire ---
  _gestion: ["comptable", "secretaire"], // accueil Gestion
  certificats: ["comptable", "secretaire"],
  demandes: ["comptable", "secretaire"],
  paiements: ["comptable", "secretaire"],
  recouvrement: ["comptable"],
  //  La situation de paiement par élève, montants compris (mig. 203) : les
  //  trois que nomme le pouvoir `p_voir_impayes`, ni l'enseignant ni le
  //  surveillant (décision de la mig. 170, maintenue).
  situation_paiements: ["direction", "comptable", "secretaire"],
  comptabilite: ["comptable"],
  cantine: ["comptable", "secretaire"],
  transport: ["comptable", "secretaire"],

  // --- Communication (partagée pédagogie + gestion) ---
  annonces: ["direction", "comptable", "secretaire"],
  messagerie: ["direction", "comptable", "secretaire"],

  // --- Espace RH — responsable : rh ---
  rh: ["rh"],
  // Les affectations prof ↔ classe ↔ matière sont un acte PÉDAGOGIQUE (elles
  // alimentent l'emploi du temps) autant qu'un acte RH : le responsable
  // pédagogique doit pouvoir les saisir.
  enseignants: ["rh", "direction"],

  // --- Configuration — le promoteur voit tout ; chaque responsable n'accède
  // qu'aux sections de son domaine (cf. SECTIONS_PARAMETRES). ---
  parametres: ["direction", "comptable", "secretaire"],

  // --- Gestion des membres — managers pouvant déléguer ---
  membres: ["direction", "rh", "comptable"],

  // --- Documents à signer — tout signataire (le menu ne s'affiche que s'il
  // reste des documents en attente, cf. Layout) ---
  signatures: "*",
};

// Ordre des pages → sert aussi à déterminer la page d'atterrissage de repli.
export const PAGES = [
  { cle: "dashboard", path: "/" },
  { cle: "eleves", path: "/eleves" },
  { cle: "photos", path: "/photos" },
  { cle: "appel_sup", path: "/appel-sup" },
  { cle: "acquis", path: "/acquis" },
  { cle: "programmation", path: "/programmation" },
  { cle: "notes", path: "/notes" },
  { cle: "bulletins", path: "/bulletins" },
  { cle: "paiements", path: "/paiements" },
  { cle: "recouvrement", path: "/recouvrement" },
  { cle: "structure", path: "/parametres/structure" },
  { cle: "filieres", path: "/filieres" },
  { cle: "inscriptions_sup", path: "/inscriptions-sup" },
  { cle: "notes_lmd", path: "/notes-lmd" },
  { cle: "deliberations_sup", path: "/deliberations" },
  { cle: "codes_etudiants", path: "/codes-etudiants" },
  { cle: "emploi_sup", path: "/emploi-sup" },
  { cle: "admissions", path: "/admissions" },
  { cle: "bibliotheque", path: "/bibliotheque" },
  { cle: "biblio_circulation", path: "/biblio-circulation" },
  { cle: "biblio_depots", path: "/biblio-depots" },
  { cle: "biblio_acquisitions", path: "/biblio-acquisitions" },
  { cle: "biblio_inventaire", path: "/biblio-inventaire" },
  { cle: "enseignants", path: "/enseignants" },
  { cle: "vie_scolaire", path: "/vie-scolaire" },
  { cle: "emploi", path: "/emploi-du-temps" },
  { cle: "annonces", path: "/annonces" },
  { cle: "comptabilite", path: "/comptabilite" },
  { cle: "rh", path: "/rh" },
];

// Sections de la page Paramètres. Chacune appartient au domaine d'un
// responsable, qui doit pouvoir la régler sans passer par le promoteur.
// `[]` = promoteur uniquement (identité de l'école, commercial, matricule).
const SECTIONS_PARAMETRES = {
  etablissement: [],                          // nom, logo, couleurs, devise
  modules: [],                                // offre commerciale
  matricule: [],                              // format des matricules
  signataires: ["direction"],                 // signent bulletins & documents
  notation: ["direction"],                    // barème, mentions, bulletins
  structure: ["direction"],                   // cycles, niveaux, classes (= ACCES.structure)
  champs_eleve: ["comptable", "secretaire"],  // fiche élève = Gestion
  relances: ["comptable"],                    // recouvrement
};

export function peutVoirSection(roles, section) {
  if (estRoleComplet(roles)) return true;
  const a = SECTIONS_PARAMETRES[section];
  if (!a || a.length === 0) return false;
  return (roles || []).some((r) => a.includes(r));
}

export function estRoleComplet(roles) {
  return (roles || []).some((r) => ROLES_COMPLETS.includes(r));
}

// L'accueil de métier (modèle de l'espace parent), ou `null` pour ceux qui
// gardent le tableau de bord (promoteur). Le rôle le plus large l'emporte.
export function accueilMetier(roles) {
  const r = roles || [];
  if (estRoleComplet(r)) return null;
  if (r.includes("direction")) return "responsable";
  if (r.includes("comptable")) return "comptable";
  if (r.includes("enseignant")) return "enseignant";
  //  Étape 5 (P2-16) : le surveillant a son accueil (appels, retards, justificatifs).
  if (r.includes("surveillant")) return "surveillant";
  return r.includes("secretaire") ? "caisse" : null;
}

export function peutVoir(roles, cle) {
  if (!roles || roles.length === 0) return false;
  if (estRoleComplet(roles)) return true;
  const a = ACCES[cle];
  if (a === "*") return true;
  if (!a || a.length === 0) return false;
  return roles.some((r) => a.includes(r));
}

// NB : le repli « première page accessible » vit désormais dans espaces.js
// (premiereRoute), car il doit AUSSI tenir compte des modules actifs et du
// statut promoteur — sinon on propose une page que la garde refuse, d'où une
// boucle de redirection. Ne pas réintroduire de version partielle ici.

// « Voit toutes les classes » (pas seulement les siennes) : promoteur + le
// responsable pédagogique (direction). Utilisé par les pages pédago pour
// afficher tout l'établissement au lieu des seules classes de l'enseignant.
export function voitToutesClasses(roles) {
  return estRoleComplet(roles) || (roles || []).includes("direction");
}

// Gestion des accès parents (génération de codes tuteur sur la fiche élève) :
// promoteur + responsable pédagogique.
export function peutGererParents(roles) {
  return estRoleComplet(roles) || (roles || []).includes("direction");
}

// Le tarif d'un élève (mensualité propre, exonération) et les règles de
// fratrie : le gestionnaire des frais — pouvoir `p_frais` en base (mig. 210),
// que seul le comptable reçoit par défaut. La base reste juge.
export function peutGererTarifs(roles) {
  return estRoleComplet(roles) || (roles || []).includes("comptable");
}

// L'échéancier d'un élève (montants compris) : mêmes rôles que la situation
// des paiements (mig. 203) — jamais l'enseignant ni le surveillant.
export function peutVoirEcheancier(roles) {
  return peutVoir(roles, "situation_paiements") || peutVoir(roles, "paiements");
}

// L'édition des élèves (CRUD / inscriptions) est réservée au côté Gestion.
export function peutEditerEleves(roles) {
  return estRoleComplet(roles) || (roles || []).some((r) => ["comptable", "secretaire"].includes(r));
}

// « Voit tous les élèves de l'établissement » : promoteur, direction, surveillant
// et la Gestion (comptable/secrétaire). L'enseignant « simple » est restreint
// aux élèves de ses propres classes (confidentialité).
export function voitTousEleves(roles) {
  if (estRoleComplet(roles)) return true;
  return (roles || []).some((r) => ["direction", "surveillant", "comptable", "secretaire"].includes(r));
}

// --- Matrice de délégation : quels rôles chaque rôle peut inviter/gérer ---
export const ROLES_INVITABLES = {
  super_admin: ["direction", "rh", "comptable", "secretaire", "enseignant", "surveillant", "parent", "bibliothecaire"],
  admin_ecole: ["direction", "rh", "comptable", "secretaire", "enseignant", "surveillant", "parent", "bibliothecaire"],
  direction: ["enseignant", "surveillant", "parent", "bibliothecaire"],
  rh: ["secretaire"],
  comptable: ["secretaire"],
};

//  Rôles qui n'ont de sens que dans un établissement couvrant le supérieur.
//
//  🔴 POURQUOI CE FILTRE. `bibliothecaire` était proposé à l'invitation sans
//  condition de type. Mesuré : dans une école élémentaire, un bibliothécaire
//  invité se connectait pour trouver une barre latérale VIDE — ses quatre
//  écrans (catalogue, prêts, dépôts, acquisitions) sont tous réservés au
//  supérieur. On ne propose plus un rôle que l'établissement ne peut pas
//  utiliser : c'est au moment de l'invitation que l'erreur se rattrape, pas
//  après, devant un écran blanc.
const ROLES_SUPERIEUR = ["bibliothecaire"];

// Union des rôles qu'un utilisateur (avec ces rôles) peut inviter/gérer.
//
// `ecole` est optionnel : sans elle, aucun rôle n'est retiré (les appels
// existants gardent leur comportement).
export function rolesInvitables(roles, ecole = null) {
  const set = new Set();
  (roles || []).forEach((r) => (ROLES_INVITABLES[r] || []).forEach((x) => set.add(x)));
  if (ecole && !couvreSuperieur(ecole)) ROLES_SUPERIEUR.forEach((r) => set.delete(r));
  return [...set];
}

// Peut-il accéder à la gestion des membres (déléguer au moins un rôle) ?
export function peutGererMembres(roles) {
  return estRoleComplet(roles) || rolesInvitables(roles).length > 0;
}
