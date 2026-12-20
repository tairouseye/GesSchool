// GesSchool — l'accueil du parent pressé (audit du 20/12/2026, lot 2) : ce
// qu'il y a À FAIRE pour tous les enfants, puis trois lignes par enfant.
//
// ⚠️ MODULE PUR : il trie et nomme ce que la base a rendu (`enfant_synthese`,
// mig. 248). Testé par test/syntheseEnfant.test.mjs.
//
// ⚠️ NE PAS SAVOIR N'EST PAS « RIEN À FAIRE ». Une rubrique non lue vaut
// `undefined` ; `complet` est alors faux et l'écran ne rassure pas à tort.

import { aPayerAccueil } from "./accueilParent.js";
import { amplitudeJour, devoirsAVenir, dernieresNotes, fmtNote, isoJour, jourSemaine, pourQuand } from "./apercuEnfant.js";
import { libelleLigne, resumeEcheancier } from "./paiementStatut.js";

//  Au-delà, une absence jamais justifiée n'est plus une tâche du jour : elle
//  resterait en tête de l'accueil toute l'année. Elle garde sa place sur la fiche.
const JOURS_ABSENCE = 30;
//  Sans séance notée depuis ce délai, la classe ne tient pas son cahier en
//  ligne : « Pas de devoir noté » laisserait croire qu'il n'y en a pas.
const JOURS_CAHIER = 14;

const fmt = (n) => new Intl.NumberFormat("fr-FR").format(Math.round(Number(n) || 0)).replace(/\s/g, "\u00A0");
const montantFr = (n, devise) => `${fmt(n)}\u00A0${!devise || devise === "XOF" || devise === "XAF" ? "F" : devise}`;
const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const ilYA = (n, now) => isoJour(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n, 12));
const MOMENTS = { matin: " matin", apres_midi: " après-midi" };

function detailAbsence(a, now) {
  const jour = new Date(`${a.date_abs}T12:00:00`);
  const quand = a.date_abs >= ilYA(6, now)
    ? jour.toLocaleDateString("fr-FR", { weekday: "long" })
    : `le ${jour.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`;
  return `${maj(quand)}${MOMENTS[a.moment] || ""}, à justifier`;
}

/**
 * Les gestes attendus, tous enfants confondus : payer, puis justifier, puis
 * lire un bulletin. Un paiement déjà déclaré passe en dernier : c'est l'école
 * qui doit agir, pas le parent.
 *
 * @param details { [eleve_id]: synthese | null | undefined }
 * @returns {{ gestes: object[], nombre: number, complet: boolean }}
 */
export function gestesAFaire(enfants = [], details = {}, now = new Date()) {
  const gestes = [];
  let complet = true;
  for (const e of enfants) {
    const d = details[e.eleve_id];
    if (!d || ["echeancier", "factures", "absences", "bulletins"].some((c) => d[c] === undefined)) complet = false;
    if (!d) continue;
    const base = { eleveId: e.eleve_id, prenom: e.prenom };

    const p = aPayerAccueil(d);
    if (p) {
      const { dus } = resumeEcheancier(d.echeancier?.lignes);
      gestes.push({
        ...base, type: p.declaree ? "attente" : "payer", rubrique: "paiements",
        titre: montantFr(p.montant, e.devise),
        detail: p.declaree ? "Paiement déclaré, l'école doit le valider"
          //  Un seul mois : on le nomme, « Novembre à payer ».
          : dus.length === 1 && dus[0].mois ? `${libelleLigne(dus[0])} à payer` : p.texte,
      });
    }

    const abs = (Array.isArray(d.absences) ? d.absences : [])
      .filter((a) => a.statut === "non_justifie" && a.date_abs >= ilYA(JOURS_ABSENCE, now))
      .sort((a, b) => b.date_abs.localeCompare(a.date_abs));
    if (abs.length === 1) {
      gestes.push({
        ...base, type: "justifier", rubrique: "absences", absenceId: abs[0].id,
        titre: abs[0].type === "retard" ? "retard" : "absence", detail: detailAbsence(abs[0], now),
      });
    } else if (abs.length > 1) {
      const retards = abs.filter((a) => a.type === "retard").length;
      const nom = retards === abs.length ? "retards" : retards === 0 ? "absences" : "absences et retards";
      gestes.push({ ...base, type: "justifier", rubrique: "absences", titre: `${abs.length} ${nom}`, detail: "À justifier" });
    }

    if (Array.isArray(d.bulletins) && d.bulletins.length > 0) {
      gestes.push({ ...base, type: "bulletin", rubrique: "bulletins", titre: "nouveau bulletin", detail: d.bulletins[0].message || "À lire" });
    }
  }
  const ordre = { payer: 0, justifier: 1, bulletin: 2, attente: 3 };
  gestes.sort((a, b) => ordre[a.type] - ordre[b.type]);
  return { gestes, nombre: gestes.filter((g) => g.type !== "attente").length, complet };
}

/**
 * La journée à annoncer : celle en cours tant que la classe n'est pas finie,
 * sinon le prochain jour de classe (le vendredi soir, lundi).
 */
export function prochaineJournee(emploi = [], now = new Date()) {
  const L = Array.isArray(emploi) ? emploi : [];
  const heure = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const auj = jourSemaine(now);
  const pasFinie = L.some((c) => Number(c.jour) === auj && String(c.heure_fin).slice(0, 5) > heure);
  for (let i = pasFinie ? 0 : 1; i <= 7; i++) {
    const horaires = amplitudeJour(L, ((auj - 1 + i) % 7) + 1);
    if (!horaires) continue;
    const jour = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
    const titre = i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : maj(jour.toLocaleDateString("fr-FR", { weekday: "long" }));
    return { date: isoJour(jour), titre, horaires };
  }
  return null;
}

/**
 * Les lignes de la carte d'un enfant : [{ cle, titre, texte, fort, plus }].
 * Une information absente ne produit pas de ligne.
 */
export function lignesEnfant(d, now = new Date()) {
  if (!d) return [];
  const lignes = [];
  const journee = prochaineJournee(d.emploi, now);

  if (Array.isArray(d.cahier)) {
    //  Après la classe, un devoir « pour aujourd'hui » n'est plus à faire.
    const finie = journee ? journee.titre !== "Aujourd'hui" : now.getHours() >= 17;
    const dv = devoirsAVenir(d.cahier, now).filter((x) => !finie || x.date_pour > isoJour(now));
    if (dv.length > 0) {
      const proches = dv.filter((x) => x.date_pour === dv[0].date_pour);
      const autres = proches.length - 1;
      lignes.push({
        cle: "cahier", titre: maj(pourQuand(proches[0].date_pour, now)),
        texte: [proches[0].matiere, String(proches[0].devoirs).trim()].filter(Boolean).join(" : "),
        plus: autres === 0 ? null : autres === 1 ? "+ 1 autre devoir" : `+ ${autres} autres devoirs`,
      });
    } else if (d.cahier_dernier && d.cahier_dernier >= ilYA(JOURS_CAHIER, now)) {
      lignes.push({ cle: "cahier", titre: "Devoirs", texte: "Pas de devoir noté" });
    }
  }

  //  ⚠️ UNE note, jamais une moyenne générale : l'officielle est sur le
  //  bulletin, pondérée ; une moyenne calculée ici pourrait la contredire.
  const note = dernieresNotes(d.notes, 1)[0];
  if (note) lignes.push({ cle: "notes", titre: "Dernière note", texte: note.matiere, fort: `${fmtNote(note.valeur)}/${fmtNote(note.bareme)}` });

  if (journee) lignes.push({ cle: "emploi", titre: journee.titre, texte: journee.horaires });
  return lignes;
}
