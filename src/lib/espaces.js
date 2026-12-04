// GesSchool — espaces d'usage (Pédagogie / Gestion / RH & Paie / Pilotage).
// Un espace regroupe des pages (clés) et cible des rôles. Les rôles complets
// (admin/direction/super_admin) et les promoteurs accèdent à tous les espaces.

import { ROLES_COMPLETS, estRoleComplet, peutVoir } from "@/lib/permissions.js";
import { moduleActif } from "@/lib/modules.js";
import { couvreScolaire, couvreSuperieur, typeDominant } from "@/lib/paliers.js";

// Chaque page (clé) appartient à un ou plusieurs espaces.
// `roles` = rôles « métier » membres de l'espace (en plus des rôles complets).
export const ESPACES = [
  {
    id: "pilotage",
    label: "Pilotage",
    icone: "🎯",
    accueil: "/pilotage",
    roles: [], // réservé promoteur + rôles complets
    promoteur: true,
    items: [
      { to: "/pilotage", label: "Vue d'ensemble", icone: "🎯", cle: "_pilotage" },
      { to: "/passage-annee", label: "Passage d'année", icone: "🗓️", cle: "_passage_annee" },
      { to: "/abonnement", label: "Mon abonnement", icone: "🎫", cle: "_abonnement" },
      { to: "/organigramme", label: "Organigramme", aide: "Qui fait quoi dans l'école.", icone: "🗂️", cle: "_organigramme" },
      { to: "/documentation", label: "Documentation", aide: "Les fichiers de l'école (règlement, modèles, comptes rendus), rangés et partagés.", icone: "📁", cle: "_documentation" },
      { to: "/journal", label: "Journal des actes", aide: "Qui a fait quoi, et quand : l'historique des actes.", icone: "🗒️", cle: "_journal" },
      // `transverse` : utilitaire, jamais une page d'atterrissage (cf.
      // premiereRoute). Pilotage n'est pas regroupé — huit entrées se lisent
      // d'un bloc — mais la nature de ces deux-là ne change pas pour autant.
      { to: "/membres", label: "Membres", aide: "Les comptes du personnel, et ce que chacun peut voir.", icone: "👥", cle: "membres", transverse: true },
      { to: "/a-signer", label: "À signer", aide: "Les documents qui attendent votre signature.", icone: "✍️", cle: "signatures", transverse: true },
    ],
  },
  {
    id: "gestion",
    label: "Gestion",
    icone: "💼",
    accueil: "/gestion",
    roles: ["comptable", "secretaire", "bibliothecaire"],
    items: [
      // L'établissement lui-même, et non l'une de ses matières : sa vue
      // d'ensemble, qui y travaille, ce qu'il y a à signer, comment il est
      // réglé. Ces quatre entrées flottaient sans en-tête — donc, sur
      // téléphone, sans pouvoir se replier. Elles sont en tête parce que le
      // lien d'accueil doit rester le premier : ce n'est pas au regroupement
      // de décider de l'ordre de lecture.
      { to: "/gestion", label: "Accueil", icone: "▦", cle: "_gestion", exact: true, groupe: "Établissement" },
      { to: "/membres", label: "Membres", aide: "Les comptes du personnel, et ce que chacun peut voir.", icone: "👥", cle: "membres", groupe: "Établissement", transverse: true },
      { to: "/a-signer", label: "À signer", aide: "Les documents qui attendent votre signature.", icone: "✍️", cle: "signatures", groupe: "Établissement", transverse: true },
      { to: "/parametres", label: "Paramètres", icone: "⚙️", cle: "parametres", groupe: "Établissement", transverse: true },
      // Le corps enseignant est une affaire d'établissement (recrutement,
      // affectations, professeur principal), pas un geste de classe : rangé
      // à côté de Membres. La Structure académique, elle, est une rubrique
      // de Paramètres (/parametres/structure).
      { to: "/enseignants", label: "Enseignants & affectations", aide: "Les fiches des enseignants, leurs classes et leur accès.", icone: "🧑‍🏫", cle: "enseignants", groupe: "Établissement" },

      // Scolarité
      { to: "/eleves", label: "Élèves & inscriptions", labelSup: "Étudiants", icone: "👤", cle: "eleves", groupe: "Scolarité" },
      { to: "/codes-parents", label: "Codes parents", aide: "Les codes qui relient chaque parent à ses enfants.", icone: "🔑", cle: "codes_parents", groupe: "Scolarité" },
      { to: "/certificats", label: "Documents officiels", aide: "Certificats et attestations, avec cachet et QR de vérification.", icone: "🧾", cle: "certificats", groupe: "Scolarité" },
      { to: "/demandes", label: "Demandes", aide: "Les documents demandés par les familles, à préparer.", icone: "📥", cle: "demandes", groupe: "Scolarité" },

      // Finances
      { to: "/paiements", label: "Paiements", aide: "Factures, encaissements, grille tarifaire et paiement mobile.", icone: "₣", cle: "paiements", groupe: "Finances" },
      { to: "/recouvrement", label: "Recouvrement", aide: "Les impayés et les rappels envoyés aux familles.", icone: "🔔", cle: "recouvrement", groupe: "Finances" },
      { to: "/situation-paiements", label: "Situation des paiements", aide: "Où en est chaque famille : facturé, payé, reste à payer.", icone: "💳", cle: "situation_paiements", groupe: "Finances" },
      { to: "/comptabilite", label: "Comptabilité", aide: "Trésorerie, recettes, dépenses et résultat (SYSCOHADA).", icone: "💰", cle: "comptabilite", groupe: "Finances" },

      // Services aux familles
      { to: "/cantine", label: "Cantine", icone: "🍽️", cle: "cantine", groupe: "Services" },
      { to: "/transport", label: "Transport", icone: "🚌", cle: "transport", groupe: "Services" },
      // Communication — présente AUSSI en Pédagogie : la direction y a droit
      // (ACCES) et n'accède pas à Gestion. Une annonce peut être scolaire
      // (échéance de frais) comme pédagogique (report d'examen).
      { to: "/annonces", label: "Annonces", icone: "📣", cle: "annonces", groupe: "Communication" },
      { to: "/messagerie", label: "Messagerie", icone: "💬", cle: "messagerie", groupe: "Communication" },
      // Bibliothèque — versant achats et patrimoine : les acquisitions
      // portent prix et fournisseurs, l'inventaire compte des biens. Le
      // catalogue est repris ici pour que le secrétariat puisse chercher.
      { to: "/bibliotheque", label: "Catalogue", icone: "📚", cle: "bibliotheque", types: ["superieur"], groupe: "Bibliothèque" },
      { to: "/biblio-acquisitions", label: "Acquisitions", icone: "🛒", cle: "biblio_acquisitions", types: ["superieur"], groupe: "Bibliothèque" },
      { to: "/biblio-inventaire", label: "Inventaire", icone: "📦", cle: "biblio_inventaire", types: ["superieur"], groupe: "Bibliothèque" },

    ],
  },
  {
    id: "pedagogie",
    label: "Pédagogie",
    icone: "🎓",
    accueil: "/pedagogie",
    // `bibliothecaire` doit figurer ici : sans espace, ce rôle ne peut
    // naviguer nulle part (défaut déjà rencontré à sa création).
    roles: ["direction", "enseignant", "surveillant", "bibliothecaire"],
    // `types` = types d'établissement où l'item s'affiche ; absent = tous.
    // La branche académique bascule ainsi entre « école » et « supérieur » (LMD).
    items: [
      // L'accueil reste le premier lien. Tout ce qui relève de la GESTION
      // (membres, signatures, paramètres, paiements, codes d'accès) est rangé
      // en bas, sous « Administration » : un enseignant ou un surveillant
      // ouvre ce menu pour faire l'appel ou saisir des notes, pas pour régler
      // l'établissement — le travail pédagogique doit venir en premier.
      { to: "/pedagogie", label: "Accueil", icone: "▦", cle: "_pedagogie", exact: true },

      // Au quotidien
      { to: "/appel", label: "Feuille de présence", aide: "Présents, absents et retards du jour, classe par classe.", icone: "✅", cle: "appel", types: ["ecole"], groupe: "Au quotidien" },
      { to: "/appel-sup", label: "Présence par séance", icone: "✅", cle: "appel_sup", types: ["superieur"], groupe: "Au quotidien" },
      { to: "/cahier-textes", label: "Cahier de textes", aide: "Ce qui a été fait en classe, et les devoirs donnés.", icone: "📓", cle: "cahier", types: ["ecole"], groupe: "Au quotidien" },
      { to: "/progression", label: "Avancement du programme", aide: "Où en est chaque classe dans son programme, chapitre par chapitre.", icone: "🗂️", cle: "progression", types: ["ecole"], groupe: "Au quotidien" },
      { to: "/acquis", label: "Suivi des acquis", aide: "Au préscolaire : les compétences observées, sans notes.", icone: "🧸", cle: "acquis", types: ["ecole"], groupe: "Au quotidien" },
      // Deux pages pour un même besoin, parce que les modèles diffèrent :
      // `emplois_du_temps` planifie par CLASSE (école), `emplois_sup` par
      // FILIÈRE et SEMESTRE (université, migration 138). D'où le gating.
      { to: "/emploi-du-temps", label: "Emploi du temps", labelMixte: "Emploi du temps (classes)", icone: "🗓️", cle: "emploi", types: ["ecole"], groupe: "Au quotidien" },
      { to: "/emploi-sup", label: "Emploi du temps", labelMixte: "Emploi du temps (filières)", icone: "🗓️", cle: "emploi_sup", types: ["superieur"], groupe: "Au quotidien" },

      // Élèves & structure
      { to: "/eleves", label: "Élèves", labelSup: "Étudiants", icone: "👤", cle: "eleves", groupe: "Élèves & structure" },
      // `horsMenu` : la Structure académique s'ouvre depuis Paramètres
      // (28/10/2026), mais l'entrée reste ici parce que l'arbre des cases
      // d'accès est CALCULÉ depuis ce menu (acces.js) — la retirer
      // supprimerait la case `structure` que les policies citent.
      { to: "/parametres/structure", label: "Niveaux & classes", icone: "🏫", cle: "structure", types: ["ecole"], groupe: "Élèves & structure", horsMenu: true, transverse: true },
      { to: "/filieres", label: "Filières & maquettes", icone: "🏛️", cle: "filieres", types: ["superieur"], groupe: "Élèves & structure" },
      { to: "/admissions", label: "Admissions", icone: "📨", cle: "admissions", types: ["superieur"], groupe: "Élèves & structure" },
      { to: "/inscriptions-sup", label: "Inscriptions", icone: "📝", cle: "inscriptions_sup", types: ["superieur"], groupe: "Élèves & structure" },

      // Évaluation
      { to: "/notes", label: "Notes", labelMixte: "Notes (classes)", icone: "✎", cle: "notes", types: ["ecole"], groupe: "Évaluation" },
      { to: "/bulletins", label: "Bulletins", icone: "🎓", cle: "bulletins", types: ["ecole"], groupe: "Évaluation" },
      { to: "/classement", label: "Classement", aide: "Le rang des élèves et le tableau d'honneur.", icone: "🏆", cle: "classement", types: ["ecole"], groupe: "Évaluation" },
      { to: "/notes-lmd", label: "Notes", labelMixte: "Notes (UE)", icone: "✎", cle: "notes_lmd", types: ["superieur"], groupe: "Évaluation" },
      { to: "/deliberations", label: "Délibérations & relevés", icone: "⚖️", cle: "deliberations_sup", types: ["superieur"], groupe: "Évaluation" },

      // Bibliothèque — versant pédagogique : ce qui se consulte, se prête
      // et se publie. Le versant achats/patrimoine est dans Gestion.
      { to: "/bibliotheque", label: "Catalogue", icone: "📚", cle: "bibliotheque", types: ["superieur"], groupe: "Bibliothèque" },
      { to: "/biblio-circulation", label: "Prêts & retours", icone: "🔄", cle: "biblio_circulation", types: ["superieur"], groupe: "Bibliothèque" },
      { to: "/biblio-depots", label: "Mémoires & thèses", icone: "📜", cle: "biblio_depots", types: ["superieur"], groupe: "Bibliothèque" },

      // Vie scolaire
      { to: "/vie-scolaire", label: "Vie scolaire", aide: "Absences, retards, justificatifs et incidents.", icone: "📋", cle: "vie_scolaire", types: ["ecole"], groupe: "Vie scolaire" },
      { to: "/assiduite", label: "Assiduité", aide: "Les taux d'absence, par classe et par élève.", icone: "📊", cle: "assiduite", types: ["ecole"], groupe: "Vie scolaire" },

      // Communication — la direction y a droit (ACCES) mais ces pages ne
      // vivaient que dans Gestion, espace auquel elle n'accède pas.
      { to: "/annonces", label: "Annonces", icone: "📣", cle: "annonces", groupe: "Communication" },
      { to: "/messagerie", label: "Messagerie", icone: "💬", cle: "messagerie", groupe: "Communication" },

      // Plus d'outils (étape 5 de l'audit, P2-15) : le menu Pédagogie comptait
      // 22 entrées. Ce qui sert quelques fois par an est rangé ici, replié
      // d'office (Layout.jsx) — rien n'est retiré, et la section s'ouvre
      // d'elle-même quand on y est.
      { to: "/programmation", label: "Programmation officielle", aide: "Le document officiel de l'IEF : ce qu'il faut couvrir dans l'année.", icone: "📑", cle: "programmation", types: ["ecole"], groupe: "Plus d'outils" },
      { to: "/photos", label: "Photos des élèves", labelSup: "Photos des étudiants", icone: "📷", cle: "photos", groupe: "Plus d'outils" },
      { to: "/fournitures", label: "Fournitures", aide: "La liste des fournitures par classe, et ce qui a été remis.", icone: "🎒", cle: "fournitures", types: ["ecole"], groupe: "Plus d'outils" },

      // Administration — en dernier, voir le commentaire de l'accueil.
      { to: "/situation-paiements", label: "Situation des paiements", aide: "Où en est chaque famille : facturé, payé, reste à payer.", icone: "💳", cle: "situation_paiements", groupe: "Administration" },
      { to: "/codes-parents", label: "Codes parents", aide: "Les codes qui relient chaque parent à ses enfants.", icone: "🔑", cle: "codes_parents", groupe: "Administration" },
      { to: "/codes-etudiants", label: "Codes étudiants", icone: "🔑", cle: "codes_etudiants", types: ["superieur"], groupe: "Administration" },
      // La direction n'a pas accès à Gestion : sans cette entrée, elle
      // perdrait les enseignants et les affectations.
      { to: "/enseignants", label: "Enseignants & affectations", aide: "Les fiches des enseignants, leurs classes et leur accès.", icone: "🧑‍🏫", cle: "enseignants", groupe: "Administration" },
      { to: "/membres", label: "Membres", aide: "Les comptes du personnel, et ce que chacun peut voir.", icone: "👥", cle: "membres", groupe: "Administration", transverse: true },
      { to: "/a-signer", label: "À signer", aide: "Les documents qui attendent votre signature.", icone: "✍️", cle: "signatures", groupe: "Administration", transverse: true },
      { to: "/parametres", label: "Paramètres", icone: "⚙️", cle: "parametres", groupe: "Administration", transverse: true },
    ],
  },
  {
    id: "rh",
    label: "RH & Paie",
    icone: "🧑‍💼",
    accueil: "/rh",
    roles: ["rh"], // la Comptabilité a rejoint l'espace Gestion (côté comptable)
    items: [
      { to: "/rh", label: "Personnel & paie", aide: "Les salariés : contrats, paie et congés.", icone: "🧑‍💼", cle: "rh", exact: true },
      { to: "/enseignants", label: "Enseignants", aide: "Les fiches des enseignants, leurs classes et leur accès.", icone: "🧑‍🏫", cle: "enseignants" },
      { to: "/membres", label: "Membres", aide: "Les comptes du personnel, et ce que chacun peut voir.", icone: "👥", cle: "membres", transverse: true },
      { to: "/a-signer", label: "À signer", aide: "Les documents qui attendent votre signature.", icone: "✍️", cle: "signatures", transverse: true },
    ],
  },
];

// L'utilisateur a-t-il accès à un espace donné ?
function aAccesEspace(espace, roles, estPromoteur) {
  if (estRoleComplet(roles)) return true;
  if (espace.promoteur) return !!estPromoteur;
  return (roles || []).some((r) => espace.roles.includes(r));
}

// Espaces accessibles (dans l'ordre déclaré).
export function espacesAccessibles(roles, estPromoteur) {
  return ESPACES.filter((e) => aAccesEspace(e, roles, estPromoteur));
}

// Espace d'atterrissage par défaut (selon le rôle).
export function espaceParDefaut(roles, estPromoteur) {
  // Promoteur / gestion → Pilotage ; sinon premier espace accessible.
  if (estPromoteur || estRoleComplet(roles)) return ESPACES.find((e) => e.id === "pilotage");
  const accessibles = espacesAccessibles(roles, estPromoteur);
  return accessibles[0] || ESPACES.find((e) => e.id === "pedagogie");
}

export function espaceParId(id) {
  return ESPACES.find((e) => e.id === id) || null;
}

// À quels espaces appartient une route (via la clé de page).
// Une entrée de menu couvre sa page ET ses sous-pages (/parametres/notation
// relève de « Paramètres »). « / » ne couvre que l'accueil.
export function routeCouvre(to, path) {
  return path === to || (to !== "/" && path.startsWith(`${to}/`));
}

export function espacesDeRoute(path) {
  return ESPACES.filter((e) => e.items.some((it) => routeCouvre(it.to, path)));
}

// (itemsEspace a été retiré : il laissait passer les accueils « _xxx » sans
//  vérifier le droit, donc le menu proposait des pages que la garde refusait.
//  Utiliser routeOuvrable / premiereRoute ci-dessous.)

// Une route est-elle RÉELLEMENT ouvrable ? On reproduit ici la garde exacte
// posée sur la route (cf. App.jsx) : rôle + module actif, et statut promoteur
// pour les pages de pilotage. Sans cela, on peut proposer une page que la
// garde refusera — c'est ce qui provoquait une boucle de redirection.
const ROUTES_PROMOTEUR = ["/pilotage", "/passage-annee", "/abonnement", "/organigramme", "/documentation", "/journal"];

export function routeOuvrable(item, roles, estPromoteur, modulesActifs) {
  if (!moduleActif(modulesActifs, item.cle)) return false;
  if (ROUTES_PROMOTEUR.includes(item.to)) return !!estPromoteur;
  return peutVoir(roles, item.cle);
}

// L'item est-il pertinent pour ce TYPE d'établissement ? (bascule école ↔ supérieur)
// Un item sans `types` s'affiche partout ; sinon il faut que le type courant y figure.
// ⚠️ `ecoles.type_etablissement` porte DEUX significations successives : la
// migration 001 y stockait le statut juridique (« Privé », « Public »,
// « Confessionnel »), la 108 en a fait la bascule école / supérieur. Son
// `add column if not exists` n'a donc RIEN appliqué — ni le défaut, ni la
// contrainte — et les écoles créées par l'onboarding sont restées à « Privé ».
// Résultat : `["ecole"].includes("Privé")` était faux et SIX écoles sur sept
// perdaient Appel, Notes, Bulletins, Emploi du temps… de leur menu.
//
// Le type est binaire partout ailleurs (`lexique.js`, `libItem`, le défaut du
// contexte d'authentification). On l'aligne ici : tout ce qui n'est pas
// « superieur » est une école.
export function normaliserType(typeEtab) {
  return typeEtab === "superieur" ? "superieur" : "ecole";
}

//  ⚠️ LA BASCULE BINAIRE NE SUFFIT PLUS (mig. 168). Un établissement peut
//  couvrir l'élémentaire ET l'université : il a alors besoin des DEUX jeux
//  de pages. On ne demande donc plus « quel type ? » mais « ce palier est-il
//  couvert ? ».
//
//  Le second paramètre accepte l'ÉCOLE ou, par tolérance, l'ancienne chaîne
//  de type — pour qu'un appel oublié ne fasse pas disparaître un menu.
export function itemPourType(item, ecoleOuType) {
  if (!item.types) return true;
  const ecole = typeof ecoleOuType === "string"
    ? { type_etablissement: ecoleOuType }
    : (ecoleOuType || {});
  if (item.types.includes("ecole") && couvreScolaire(ecole)) return true;
  if (item.types.includes("superieur") && couvreSuperieur(ecole)) return true;
  return false;
}

/**
 * L'intitulé d'une entrée de menu, pour CET établissement.
 *
 * 🔴 POURQUOI CETTE FONCTION EXISTE. Depuis qu'un établissement peut couvrir
 * l'élémentaire ET l'université (migration 168), le menu Pédagogie affiche
 * côte à côte DEUX entrées « Notes » et DEUX entrées « Emploi du temps », avec
 * la même icône : l'une planifie par classe, l'autre par filière et semestre.
 * Rien ne permettait de les distinguer — il fallait cliquer pour savoir.
 *
 * ⚠️ On ne précise QUE si les deux paliers sont couverts. Une université seule
 * dit « Notes », pas « Notes (UE) » : une précision qui ne lève aucune
 * ambiguïté est du bruit.
 *
 * `labelSup` répond à une autre question (élève / étudiant) et reste géré par
 * `typeDominant`, qui ne bascule que pour un établissement exclusivement
 * universitaire.
 */
export function libelleItem(item, ecole) {
  if (!item) return "";
  const e = typeof ecole === "string" ? { type_etablissement: ecole } : (ecole || {});
  const mixte = couvreScolaire(e) && couvreSuperieur(e);
  if (mixte && item.labelMixte) return item.labelMixte;
  if (item.labelSup && typeDominant(e) === "superieur") return item.labelSup;
  return item.label;
}

// Première page réellement accessible, tous espaces confondus.
// Renvoie `null` si l'utilisateur n'a accès à RIEN : l'appelant doit alors
// afficher un écran explicite plutôt que de rediriger indéfiniment.
//
// ⚠️ CETTE FONCTION DÉCIDE OÙ L'ON ATTERRIT APRÈS CONNEXION (App.jsx), pas
// seulement du repli d'une garde. Elle ne doit donc PAS suivre aveuglément
// l'ordre du menu : quand « Établissement » a été remonté en tête, un
// bibliothécaire s'est retrouvé à atterrir sur « À signer » au lieu de son
// catalogue. Une page d'atterrissage doit être du TRAVAIL, pas un utilitaire
// — d'où deux passes, et un ordre de menu désormais libre de changer sans
// déplacer personne.
//  ⚠️ LES DEUX PASSES PORTENT SUR TOUS LES ESPACES, pas espace par espace.
//  Un rôle complet qui ne possède pas l'école (admin_ecole sans ligne dans
//  `proprietaires`, dont le compte de démo direction) a accès à Pilotage,
//  mais aucune de ses pages : il atterrissait sur « Membres », l'utilitaire
//  de Pilotage, au lieu de l'accueil Gestion (31/10/2026).
export function premiereRoute(roles, estPromoteur, modulesActifs, ecoleOuType) {
  const espaces = espacesAccessibles(roles, estPromoteur);
  for (const transverses of [false, true]) {
    for (const e of espaces) {
      const to = routeDAtterrissage(e, roles, estPromoteur, modulesActifs, ecoleOuType, transverses);
      if (to) return to;
    }
  }
  return null;
}

/**
 * Où atterrir DANS UN ESPACE donné — même règle que `premiereRoute`.
 *
 * 🔴 CETTE FONCTION A ÉTÉ EXTRAITE PARCE QUE LA RÈGLE ÉTAIT APPLIQUÉE À UN
 * SEUL ENDROIT. `premiereRoute` savait qu'une page d'atterrissage doit être du
 * TRAVAIL et non un utilitaire ; mais le changement d'espace, lui, prenait
 * simplement la première entrée du menu (`Layout.jsx`). Résultat mesuré : un
 * bibliothécaire atterrissait sur son **catalogue** à la connexion, et sur
 * **« À signer »** s'il changeait d'espace — deux réponses à la même question.
 *
 * Pire, « À signer » ne s'affiche que s'il reste des documents en attente :
 * on atterrissait donc, le plus souvent, sur une page absente du menu.
 *
 * D'où les deux passes : les pages de travail d'abord, les transverses
 * (accueil d'espace, Membres, À signer, Paramètres) seulement s'il n'y a rien
 * d'autre. L'ordre du menu reste ainsi libre de changer sans déplacer personne.
 */
//  `jusquA` : false = pages de travail seulement ; true (défaut) = les deux passes.
export function routeDAtterrissage(espace, roles, estPromoteur, modulesActifs, ecoleOuType, jusquA = true) {
  if (!espace) return null;
  const ouvrable = (x) => routeOuvrable(x, roles, estPromoteur, modulesActifs) && itemPourType(x, ecoleOuType);
  for (const transverses of jusquA ? [false, true] : [false]) {
    const it = (espace.items || []).find((x) => !!x.transverse === transverses && ouvrable(x));
    if (it) return it.to;
  }
  return null;
}

export { ROLES_COMPLETS };

// Regroupe des entrées par `groupe`, en préservant l'ordre de déclaration.
// Une entrée sans groupe reste isolée et ne se replie pas — c'est le cas des
// espaces Pilotage et RH & Paie, assez courts pour se lire d'un bloc. En
// Gestion et Pédagogie, plus rien ne flotte : les transverses (accueil,
// Membres, À signer, Paramètres) sont rangées sous « Établissement ».
// Renvoie [{ groupe: string|null, items: [] }].
export function grouperItems(items = []) {
  const out = [];
  for (const it of items) {
    const g = it.groupe || null;
    const dernier = out[out.length - 1];
    if (g && dernier && dernier.groupe === g) dernier.items.push(it);
    else out.push({ groupe: g, items: [it] });
  }
  // Un groupe réduit à une seule entrée n'a pas d'intérêt : on le déplie.
  return out.map((s) => (s.groupe && s.items.length === 1 ? { groupe: null, items: s.items } : s));
}
