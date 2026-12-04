// Test de matrice — pour CHAQUE rôle et CHAQUE formule commerciale :
//   1. Aucun rôle disposant d'un espace accessible ne doit se retrouver sans
//      aucune page ouvrable (sinon écran « sans accès » = utilisateur bloqué).
//   2. Aucun couplage cassé entre modules : si une page est vendue (module
//      actif), l'infrastructure dont elle dépend doit l'être aussi.
//
// C'est ce test qui aurait attrapé le bug P1 (affectations enseignants
// verrouillées sous l'offre RH alors que appel/notes/emploi en dépendent).
import { test } from "node:test";
import assert from "node:assert/strict";
import { chargerPermissions } from "./bundle.helper.mjs";

const P = await chargerPermissions();

const ROLES = ["direction", "comptable", "rh", "secretaire", "enseignant", "surveillant"];
const FORMULES = {
  "Basic (essentiel)": P.modulesDeFormule("essentiel"),
  "Classic (confort)": P.modulesDeFormule("confort"),
  "Premium (tout)": P.modulesDeFormule("tout"),
  "Tout activé (null)": null,
};

test("aucun rôle avec un espace accessible ne se retrouve sans page ouvrable", () => {
  for (const [fname, mods] of Object.entries(FORMULES)) {
    for (const role of ROLES) {
      const roles = [role];
      const esp = P.espacesAccessibles(roles, false);
      const first = P.premiereRoute(roles, false, mods);
      assert.ok(
        esp.length === 0 || first,
        `${role} @ ${fname}: espaces [${esp.map((e) => e.id)}] accessibles mais aucune page ouvrable`,
      );
    }
    assert.ok(P.premiereRoute([], true, mods), `promoteur @ ${fname}: aucune page ouvrable`);
  }
});

test("aucun couplage cassé : une page vendue a son infrastructure active", () => {
  // Pages consommatrices → infrastructure requise (par la logique métier).
  const DEPS = [
    { consommateur: "appel", besoin: "enseignants" },
    { consommateur: "notes", besoin: "enseignants" },
    { consommateur: "classement", besoin: "enseignants" },
    { consommateur: "emploi", besoin: "enseignants" },
    // La bibliothèque numérique n'a de sens qu'avec le module Bibliothèque.
    { consommateur: "biblio_numerique", besoin: "bibliotheque" },
    // Le dépôt institutionnel publie DANS le catalogue : il le suppose actif.
    { consommateur: "biblio_depots", besoin: "bibliotheque" },
  ];
  for (const [fname, mods] of Object.entries(FORMULES)) {
    if (mods === null) continue; // tout actif
    for (const d of DEPS) {
      const consoActif = P.moduleActif(mods, d.consommateur);
      const besoinActif = P.moduleActif(mods, d.besoin);
      assert.ok(
        !consoActif || besoinActif,
        `${fname}: '${d.consommateur}' (module ${P.moduleDeCle(d.consommateur)}) actif mais ` +
          `'${d.besoin}' (module ${P.moduleDeCle(d.besoin)}) verrouillé`,
      );
    }
  }
});

// Le bibliothécaire est à part : son espace n'existe que si l'établissement a
// souscrit le module Bibliothèque (vendu en option, hors formules). Il n'a donc
// pas sa place dans ROLES ci-dessus, qui décrit les rôles présents partout.
test("bibliothécaire : les pages biblio ne s''ouvrent qu''avec le module, et qu''au supérieur", () => {
  const roles = ["bibliothecaire"];
  const esp = P.espacesAccessibles(roles, false);
  assert.deepEqual(esp.map((e) => e.id), ["gestion", "pedagogie"],
    "le bibliothécaire emprunte les deux espaces où vit la bibliothèque (il n'en avait AUCUN avant)");

  // Module actif + établissement supérieur → il atterrit sur le catalogue.
  assert.equal(P.premiereRoute(roles, false, ["bibliotheque"], "superieur"), "/bibliotheque");

  // Module non souscrit : aucune page de bibliothèque n'est ouvrable. Depuis
  // que le rôle emprunte Pédagogie et Gestion, il n'est plus en cul-de-sac —
  // il retombe sur les transverses (« À signer », ouvert à tout le personnel).
  // Mieux qu'un écran « sans accès », mais l'essentiel reste vrai :
  for (const cle of ["bibliotheque", "biblio_circulation", "biblio_depots",
                     "biblio_acquisitions", "biblio_inventaire"]) {
    assert.equal(P.moduleActif(["scolarite"], cle), false,
      `${cle} ne doit pas être ouvrable sans le module Bibliothèque`);
  }

  // Même avec le module, une école (non supérieure) n'ouvre aucune page biblio :
  // toutes sont gatées `types:["superieur"]`.
  const bib = ["bibliotheque", "biblio_circulation", "biblio_depots",
               "biblio_acquisitions", "biblio_inventaire"];
  for (const esp of P.espacesAccessibles(roles, false)) {
    for (const it of esp.items.filter((i) => bib.includes(i.cle))) {
      assert.equal(P.itemPourType(it, "ecole"), false, `${it.cle} ne doit pas s'afficher en école`);
    }
  }
});

test("bibliothèque : réparties entre Pédagogie et Gestion selon leur nature", () => {
  const ped = P.espaceParId("pedagogie");
  const ges = P.espaceParId("gestion");
  assert.equal(P.espaceParId("bibliotheque"), null, "l'espace dédié a été dissous");

  const cles = (e) => e.items.filter((i) => i.groupe === "Bibliothèque").map((i) => i.cle);
  // Consulter, prêter, publier : pédagogique.
  assert.deepEqual(cles(ped), ["bibliotheque", "biblio_circulation", "biblio_depots"]);
  // Acheter et inventorier : prix d'achat, fournisseurs, biens → gestion.
  assert.deepEqual(cles(ges), ["bibliotheque", "biblio_acquisitions", "biblio_inventaire"]);

  // Une entrée que personne de l'espace ne peut ouvrir serait un leurre.
  assert.ok(P.peutVoir(["comptable"], "biblio_acquisitions"), "le comptable doit voir Acquisitions");
  assert.ok(P.peutVoir(["comptable"], "biblio_inventaire"), "le comptable doit voir Inventaire");
});

test("les formules empilent bien leurs modules (Confort ⊃ Essentiel, etc.)", () => {
  const ess = new Set(P.modulesDeFormule("essentiel"));
  const conf = new Set(P.modulesDeFormule("confort"));
  const tout = new Set(P.modulesDeFormule("tout"));
  for (const m of ess) assert.ok(conf.has(m), `Confort doit contenir ${m}`);
  for (const m of conf) assert.ok(tout.has(m), `Premium doit contenir ${m}`);
});

test("grouperItems : sections contiguës, entrées libres isolées, groupe solitaire déplié", () => {
  const g = P.grouperItems([
    { cle: "accueil" },                       // libre → isolée
    { cle: "a", groupe: "Éval" },
    { cle: "b", groupe: "Éval" },
    { cle: "c", groupe: "Vie" },              // seule de son groupe → dépliée
    { cle: "d", groupe: "Éval" },             // NON contigu → nouvelle section, donc seule → dépliée
    { cle: "membres" },                       // libre → isolée
  ]);
  assert.deepEqual(g.map((s) => [s.groupe, s.items.length]),
    [[null, 1], ["Éval", 2], [null, 1], [null, 1], [null, 1]]);
  // Aucune entrée perdue ni dupliquée.
  assert.equal(g.reduce((n, s) => n + s.items.length, 0), 6);
});

test("Pédagogie et Gestion : AUCUNE entrée ne flotte hors section", () => {
  // Les accueils et les transverses (Membres, À signer, Paramètres) étaient
  // volontairement libres. Ils ne le sont plus : sans en-tête, ils ne
  // pouvaient pas se replier sur téléphone, où ces deux espaces comptent une
  // vingtaine d'entrées. Ils sont désormais rangés sous « Établissement »
  // (Gestion) ou « Administration » (Pédagogie). Seule exception : l'accueil
  // de Pédagogie, un lien unique en tête — il n'y a rien à replier.
  for (const id of ["pedagogie", "gestion"]) {
    const orphelines = P.espaceParId(id).items.filter((i) => !i.groupe && i.cle !== "_pedagogie");
    assert.deepEqual(orphelines.map((i) => i.cle), [],
      `toute entrée de ${id} doit porter un groupe`);
  }
});

// 🔴 Régression attrapée en regroupant le menu (28/09/2026) : remonter
// « Établissement » en tête a fait atterrir le bibliothécaire sur « À signer »
// au lieu de son catalogue, parce que `premiereRoute` suivait l'ordre de
// déclaration. L'ordre du menu ne doit pas décider où l'on atterrit.
test("une page d'atterrissage est du travail, jamais un utilitaire", () => {
  const utilitaires = ["/membres", "/a-signer", "/parametres"];

  // Un bibliothécaire dont le module est actif atterrit sur son catalogue,
  // même si Membres et À signer le précèdent dans le menu.
  assert.equal(P.premiereRoute(["bibliothecaire"], false, ["bibliotheque"], "superieur"), "/bibliotheque");

  // Plus largement : aucun rôle ne doit atterrir sur un utilitaire tant qu'une
  // page métier lui est ouverte.
  for (const roles of [["comptable"], ["secretaire"], ["enseignant"], ["direction"], ["rh"], ["surveillant"]]) {
    const cible = P.premiereRoute(roles, false, null, "ecole");
    if (!cible) continue;                       // rôle sans aucun accès : traité ailleurs
    const metier = P.ESPACES.flatMap((e) => e.items).some(
      (x) => !x.transverse && P.routeOuvrable(x, roles, false, null) && P.itemPourType(x, "ecole"));
    if (metier) {
      assert.ok(!utilitaires.includes(cible),
        `${roles} atterrit sur ${cible} alors qu'une page métier lui est ouverte`);
    }
  }

  // Mais un utilitaire reste un repli valable : mieux qu'un cul-de-sac. Le
  // bibliothécaire sans le module en est l'exemple vécu.
  const sansModule = P.premiereRoute(["bibliothecaire"], false, ["scolarite"], "superieur");
  assert.ok(sansModule === null || utilitaires.includes(sansModule),
    `sans module, le repli doit être un utilitaire ou rien — obtenu ${sansModule}`);
});

test("« Établissement » ouvre le menu, et le lien d'accueil reste le premier", () => {
  // Regrouper ne doit pas déplacer l'accueil en pied de menu : c'est la page
  // d'atterrissage de l'espace, et `premiereRoute` s'appuie sur cet ordre.
  const items = P.espaceParId("gestion").items;
  assert.equal(items[0].cle, "_gestion", "gestion : l'accueil doit rester en première position");
  assert.equal(items[0].groupe, "Établissement");
  // Et le groupe doit précéder les sections métier, pas s'y intercaler.
  const sections = P.grouperItems(items).map((s) => s.groupe);
  assert.equal(sections[0], "Établissement", "gestion : « Établissement » doit ouvrir le menu");
});

test("Pédagogie : l'accueil en tête, la gestion (« Administration ») en pied de menu", () => {
  //  Un enseignant ouvre Pédagogie pour travailler : membres, paramètres,
  //  paiements et codes d'accès ne doivent pas passer devant l'appel.
  const items = P.espaceParId("pedagogie").items;
  assert.equal(items[0].cle, "_pedagogie", "l'accueil doit rester en première position");
  for (const type of ["ecole", "superieur"]) {
    const sections = P.grouperItems(items.filter((i) => P.itemPourType(i, type))).map((s) => s.groupe);
    assert.equal(sections.at(-1), "Administration", `${type} : « Administration » doit fermer le menu`);
  }
  const admin = items.filter((i) => i.groupe === "Administration").map((i) => i.cle);
  for (const cle of ["membres", "signatures", "parametres", "situation_paiements", "codes_parents"]) {
    assert.ok(admin.includes(cle), `${cle} relève de la gestion : il doit être sous « Administration »`);
  }
});

test("les groupes de menu sont contigus : jamais deux fois le même en-tête", () => {
  for (const esp of P.ESPACES) {
    for (const type of ["ecole", "superieur"]) {
      const visibles = esp.items.filter((i) => P.itemPourType(i, type));
      const titres = P.grouperItems(visibles).map((s) => s.groupe).filter(Boolean);
      assert.deepEqual([...new Set(titres)], titres,
        `${esp.id} @ ${type} : en-tête de section répété (ordre de déclaration fragmenté) — ${titres}`);
    }
  }
});

// ⚠️ Régression mesurée en production le 19/09/2026 : `ecoles.type_etablissement`
// contenait le STATUT JURIDIQUE (« Privé », « Collège »…) hérité de la migration
// 001, parce que le `add column if not exists` de la 108 n'avait rien appliqué.
// Six écoles sur sept perdaient onze entrées de menu. Le type doit être traité
// comme binaire : tout ce qui n'est pas « superieur » est une école.
test("une valeur héritée de type_etablissement n'ampute pas le menu d'une école", async () => {
  const { ESPACES, itemPourType, normaliserType } = await chargerPermissions();

  assert.equal(normaliserType("Privé"), "ecole");
  assert.equal(normaliserType("Collège"), "ecole");
  assert.equal(normaliserType(null), "ecole");
  assert.equal(normaliserType(undefined), "ecole");
  assert.equal(normaliserType("superieur"), "superieur");

  const pedagogie = ESPACES.find((e) => e.id === "pedagogie");
  const itemsEcole = pedagogie.items.filter((i) => i.types && i.types.includes("ecole"));
  assert.ok(itemsEcole.length >= 8, "l'espace Pédagogie doit bien contenir des pages gatées « école »");

  for (const ancien of ["Privé", "Public", "Confessionnel", "Franco-arabe", "Collège", null]) {
    for (const it of itemsEcole) {
      assert.equal(itemPourType(it, ancien), true,
        `« ${it.label} » doit rester visible pour une école dont le type vaut ${JSON.stringify(ancien)}`);
    }
  }

  // Et la bascule doit continuer de fonctionner dans l'autre sens.
  const itemsSup = pedagogie.items.filter((i) => i.types && i.types.includes("superieur"));
  for (const it of itemsSup) {
    assert.equal(itemPourType(it, "Privé"), false, `« ${it.label} » ne doit PAS apparaître dans une école`);
    assert.equal(itemPourType(it, "superieur"), true);
  }
});

test("accueil de métier : le rôle le plus large l'emporte ; le promoteur garde ses chiffres", () => {
  assert.equal(P.accueilMetier(["enseignant"]), "enseignant");
  assert.equal(P.accueilMetier(["secretaire"]), "caisse");
  assert.equal(P.accueilMetier(["comptable"]), "comptable");
  assert.equal(P.accueilMetier(["direction"]), "responsable");
  assert.equal(P.accueilMetier(["enseignant", "secretaire"]), "enseignant");
  assert.equal(P.accueilMetier(["comptable", "secretaire"]), "comptable");
  assert.equal(P.accueilMetier(["direction", "enseignant"]), "responsable");
  //  Étape 5 (P2-16) : le surveillant a désormais son accueil.
  assert.equal(P.accueilMetier(["surveillant"]), "surveillant");
  assert.equal(P.accueilMetier(["enseignant", "surveillant"]), "enseignant");
  for (const r of [["admin_ecole"], ["super_admin"], ["admin_ecole", "enseignant"], []]) {
    assert.equal(P.accueilMetier(r), null, r.join("+"));
  }
});
