import { reperesClasse } from "@/lib/reperesClasse.js";
import { ordonnerLignes } from "@/lib/presentationBulletin.js";
export { reperesParNiveau } from "@/lib/reperesClasse.js";
import { supabase } from "@/lib/supabase.js";
import { archiverDocument } from "@/lib/documents.js";
import { bulletinsPerimes } from "@/lib/circuitBulletin.js";

// GesSchool — couche « notes & bulletins » : évaluations, notes, calculs.

export async function getPeriodes(ecoleId, anneeId) {
  if (!anneeId) return [];
  const { data, error } = await supabase
    .from("periodes")
    .select("*")
    .eq("ecole_id", ecoleId)
    .eq("annee_id", anneeId)
    .order("ordre");
  if (error) throw error;
  return data ?? [];
}

// Les statuts d'inscription qui font partie de la classe.
//
// 🔴 TOUS LES STATUTS ÉTAIENT LUS (audit de l'espace École, P1-2). Un élève
// transféré, en abandon ou exclu restait sur la feuille d'appel, dans la
// saisie des notes, dans le classement — et dans l'EFFECTIF imprimé sur le
// bulletin des autres (« 5e sur 36 » au lieu de « sur 35 »).
// Décision de l'école (30/11/2026) : un PRÉ-INSCRIT ne compte pas non plus ;
// il n'est pas encore dans la classe.
export const STATUTS_EN_CLASSE = ["inscrit", "reinscrit"];

// Élèves inscrits dans une classe (année courante).
export async function getElevesClasse(ecoleId, classeId, anneeId) {
  const { data, error } = await supabase
    .from("inscriptions")
    .select("eleve_id, eleves(id, prenom, nom, matricule)")
    .eq("ecole_id", ecoleId)
    .eq("classe_id", classeId)
    .eq("annee_id", anneeId)
    .in("statut", STATUTS_EN_CLASSE);
  if (error) throw error;
  return (data ?? [])
    .map((i) => i.eleves)
    .filter(Boolean)
    .sort((a, b) => `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`));
}

// --- Évaluations ---
//
// ⚠️ `actif` est filtré ICI pour la saisie des notes, et dans
// `calculer_bulletins` (mig. 237) pour les moyennes : une évaluation archivée
// sort des moyennes sans qu'on ait à y penser ailleurs (migration 160).
export async function getEvaluations(ecoleId, classeId, periodeId, matiereId, { archivees = false } = {}) {
  let q = supabase
    .from("evaluations")
    .select("*")
    .eq("ecole_id", ecoleId)
    .eq("classe_id", classeId)
    .eq("periode_id", periodeId);
  if (!archivees) q = q.eq("actif", true);
  if (matiereId) q = q.eq("matiere_id", matiereId);
  const { data, error } = await q.order("date_eval", { ascending: true, nullsFirst: true });
  if (error) throw error;
  return data ?? [];
}

export async function creerEvaluation(ecoleId, ev) {
  const { data, error } = await supabase
    .from("evaluations")
    .insert({ ecole_id: ecoleId, ...ev })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ⚠️ Passe par une RPC, et ce n'est pas un détail de style.
// `notes.evaluation_id` est en `on delete cascade` : le `delete` brut qui
// vivait ici — sans appelant, heureusement — effaçait toutes les notes de
// l'évaluation, sans avertissement ni retour possible. La RPC REFUSE dès
// qu'une note existe et dit combien (migration 160).
export async function supprimerEvaluation(id) {
  const { error } = await supabase.rpc("supprimer_evaluation", { p_eval: id });
  if (error) throw error;
}

// Retirer une évaluation des moyennes SANS perdre ses notes. Réversible :
// réactiver rend exactement la moyenne d'avant.
export async function archiverEvaluation(id, actif = false) {
  const { error } = await supabase.rpc("archiver_evaluation", { p_eval: id, p_actif: actif });
  if (error) throw error;
}

// --- Notes ---
export async function getNotesEvaluation(evaluationId) {
  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("evaluation_id", evaluationId);
  if (error) throw error;
  return data ?? [];
}

// Enregistre (upsert) un lot de notes pour une évaluation.
export async function enregistrerNotes(ecoleId, evaluationId, notes) {
  const lignes = notes.map((n) => ({
    ecole_id: ecoleId,
    evaluation_id: evaluationId,
    eleve_id: n.eleve_id,
    valeur: n.absent ? null : n.valeur,
    absent: !!n.absent,
    appreciation: n.appreciation || null,
  }));
  const { error } = await supabase
    .from("notes")
    .upsert(lignes, { onConflict: "evaluation_id,eleve_id" });
  if (error) throw error;
}

// Dernier bulletin (période la plus avancée) d'un élève sur une année.
// Sert à l'« attestation de résultats » du secrétariat.
//
// ⚠️ PASSE PAR UNE RPC, ET PLUS PAR LA TABLE (migration 173). La lecture de
// `bulletins` est désormais réservée à la direction et à l'enseignant de la
// classe : le secrétariat, qui délivre pourtant l'attestation, ne lit plus la
// table. Il obtient donc ces six champs — et rien d'autre — par une fonction
// qui vérifie elle-même l'établissement et le rôle.
//
// Avant, cette page lisait TOUS les bulletins de l'élève puis triait côté
// client ; c'était la seule raison pour laquelle toute la Gestion avait accès
// au dossier pédagogique complet.
export async function getDernierBulletin(eleveId, anneeId) {
  if (!eleveId) return null;
  const { data, error } = await supabase.rpc("bulletin_pour_attestation", {
    p_eleve: eleveId,
    p_annee: anneeId || null,
  });
  if (error) throw error;
  const l = Array.isArray(data) ? data[0] : data;
  //  Vérifié avant de changer la forme : l'attestation ne lit que
  //  `moyenne_generale`, `mention`, `rang`, `effectif` et `decision`
  //  (Certificats.jsx:113-116). Le libellé de période arrive en clair sous
  //  `periode`, et non plus dans un objet imbriqué.
  return l || null;
}

// ===================================================================
//  Enregistrer les bulletins — UNE transaction en base (mig. 235)
//
//  🔴 AVANT : trois appels depuis le navigateur — upsert des bulletins,
//  effacement des lignes, réinsertion. Une coupure entre les deux derniers
//  laissait des bulletins SANS lignes. Et l'enregistrement de la classe
//  réécrivait les lignes sans leurs appréciations : il effaçait celles que
//  les enseignants avaient saisies, élève par élève.
//
//  Désormais `enregistrer_bulletins` fait tout ou rien, et une clé ABSENTE
//  du paquet garde la valeur en base. D'où deux préparations distinctes :
//  la classe n'envoie AUCUNE appréciation ; la fenêtre d'un bulletin envoie
//  les siennes (qu'elle a relues avec `getAppreciations`).
// ===================================================================

//  ⚠️ DEPUIS LA MIG. 237, LA BASE RECALCULE : moyennes, rangs, effectif,
//  mentions et coefficients ne s'envoient plus — ils seraient ignorés. Le
//  paquet ne dit que QUI enregistrer et, pour un bulletin seul, ses
//  appréciations.

/** Paquet de la classe entière : les élèves, sans appréciation. */
export function paquetClasse(resultats) {
  return (resultats?.eleves || []).map((r) => ({ eleve_id: r.eleve.id }));
}

/** Paquet d'UN bulletin, avec appréciations et décision (clés présentes). */
export function paquetUnBulletin(r, extra = {}) {
  const apps = extra.appreciations || {};
  return [{
    eleve_id: r.eleve.id,
    appreciation_generale: (extra.appreciation_generale || "").trim() || null,
    decision: extra.decision || null,
    distinction: extra.distinction || null,
    lignes: (r.lignes || []).map((l) => ({
      matiere_id: l.matiere_id,
      appreciation: (apps[l.matiere_id] || "").trim() || null,
    })),
  }];
}

async function enregistrer(classeId, periodeId, paquet) {
  const { data, error } = await supabase.rpc("enregistrer_bulletins", {
    p_classe: classeId, p_periode: periodeId, p_bulletins: paquet,
  });
  if (error) throw error;
  return Number(data) || 0;
}

/**
 * Ce qui a déjà été saisi sur le bulletin d'un élève : appréciation
 * générale, décision, appréciation par matière. La fenêtre du bulletin
 * s'ouvrait vide : ré-enregistrer effaçait tout ce qui y était.
 */
export async function getAppreciations(eleveId, periodeId) {
  const vide = { appreciation_generale: "", decision: "", distinction: "", parMatiere: {}, statut: null };
  if (!eleveId || !periodeId) return vide;
  const { data: b, error } = await supabase
    .from("bulletins")
    .select("id, appreciation_generale, decision, distinction, statut")
    .eq("eleve_id", eleveId).eq("periode_id", periodeId)
    .maybeSingle();
  if (error) throw error;
  if (!b) return vide;
  const { data: lignes, error: e2 } = await supabase
    .from("bulletin_lignes")
    .select("matiere_id, appreciation")
    .eq("bulletin_id", b.id);
  if (e2) throw e2;
  const parMatiere = {};
  for (const l of lignes ?? []) if (l.appreciation) parMatiere[l.matiere_id] = l.appreciation;
  return { appreciation_generale: b.appreciation_generale || "", decision: b.decision || "", distinction: b.distinction || "", parMatiere, statut: b.statut || null };
}

// Enregistre les bulletins calculés de la classe (ils naissent en brouillon,
// invisibles du parent : la diffusion passe par `avancerBulletins`).
export async function publierBulletins(ecoleId, classeId, periodeId, resultats) {
  const eleves = resultats.eleves || [];
  if (!eleves.length) return 0;
  await enregistrer(classeId, periodeId, paquetClasse(resultats));

  // Archivage GED (best-effort, non bloquant), une fois la base à jour.
  for (const r of eleves) {
    archiverDocument(ecoleId, {
      type: "bulletin", famille: "pedagogie", titre: "Bulletin de notes",
      eleve_id: r.eleve.id, cible_type: "eleve", cible_id: r.eleve.id,
      cible_libelle: `${r.eleve?.nom || ""} ${r.eleve?.prenom || ""}`.trim(),
      periode_id: periodeId,
      donnees: { moyenne: r.moyenne, rang: r.rang, effectif: resultats.effectif, mention: r.mention },
    });
  }
  return eleves.length;
}

// Publie UN bulletin avec ses appréciations (par matière + générale + décision).
export async function publierUnBulletin(ecoleId, classeId, periodeId, r, extra = {}) {
  const n = await enregistrer(classeId, periodeId, paquetUnBulletin(r, extra));
  // Archivage GED (best-effort, non bloquant).
  archiverDocument(ecoleId, {
    type: "bulletin", famille: "pedagogie", titre: "Bulletin de notes",
    eleve_id: r.eleve.id, cible_type: "eleve", cible_id: r.eleve.id,
    cible_libelle: `${r.eleve?.nom || ""} ${r.eleve?.prenom || ""}`.trim(),
    periode_id: periodeId,
    donnees: { moyenne: r.moyenne, rang: r.rang, effectif: extra.effectif ?? null, mention: r.mention, decision: extra.decision || null },
  });
  return n;
}

// --- Configuration de notation par école (barème, mentions, options) ---
export const DEFAUT_NOTATION = {
  bareme: 20,               // échelle d'affichage (20, 10, 100…)
  moyenne_passage: 10,      // seuil d'admission (sur le barème)
  mentions: [               // seuils décroissants sur le barème
    { min: 16, libelle: "Très Bien" },
    { min: 14, libelle: "Bien" },
    { min: 12, libelle: "Assez Bien" },
    { min: 10, libelle: "Passable" },
  ],
  insuffisant: "Insuffisant",
  afficher_rang: true,
  //  Moyenne de la classe et meilleure moyenne, par niveau (mig. 250). Au choix
  //  de l'école, éteint par défaut.
  afficher_moyenne_classe: false,
  afficher_appreciations: true,
  afficher_decision: true,
  //  Étape 4 (mig. 239). Poids de chaque période dans la moyenne annuelle
  //  ([1, 1, 2] : la 3e compte double) ; vide = chaque période compte pareil.
  poids_periodes: [],
  //  Élève absent à une évaluation : « ignoree » (la note ne compte pas) ou
  //  « zero » (compte 0, sauf absence justifiée ce jour-là).
  absence_non_justifiee: "ignoree",
};

export async function getNotationConfig(ecoleId) {
  const { data, error } = await supabase.from("parametres").select("valeur")
    .eq("ecole_id", ecoleId).eq("cle", "notation").maybeSingle();
  if (error) throw error;
  return { ...DEFAUT_NOTATION, ...(data?.valeur || {}) };
}

export async function setNotationConfig(ecoleId, cfg) {
  const { error } = await supabase.from("parametres")
    .upsert({ ecole_id: ecoleId, cle: "notation", valeur: cfg }, { onConflict: "ecole_id,cle" });
  if (error) throw error;
}

// Mention à partir de la moyenne (sur le barème) et de la config.
export function mention(moy, cfg = DEFAUT_NOTATION) {
  if (moy == null) return "—";
  const ms = [...(cfg.mentions || DEFAUT_NOTATION.mentions)].sort((a, b) => Number(b.min) - Number(a.min));
  for (const m of ms) if (moy >= Number(m.min)) return m.libelle;
  return cfg.insuffisant || "Insuffisant";
}

// ===================================================================
//  Calcul des bulletins — fait par la BASE (mig. 237)
//
//  🔴 AVANT : moyennes, rangs et mentions étaient calculés ici, dans le
//  navigateur, puis écrits tels quels — falsifiables par l'API, et
//  dépendants du poste. La règle (inchangée : pondérations, coefficients,
//  barème, rang ex aequo 1-2-2-4, élèves inscrits ou réinscrits) vit
//  désormais dans `calculer_bulletins`, et l'enregistrement la rejoue lui-même.
//  Vérifiée identique sur les bulletins existants le 01/12/2026.
//
//  Ce module ne fait plus que METTRE EN FORME la réponse pour les écrans,
//  sous la forme qu'ils connaissent déjà.
// ===================================================================

/**
 * Réponse de `calculer_bulletins` → forme attendue par les écrans.
 * Fonction PURE (testée) : libellés de matière, nombres, ex aequo.
 */
export function depuisCalcul(calc, matieres = []) {
  const libelle = Object.fromEntries((matieres ?? []).map((m) => [m.id, m.libelle]));
  const nombre = (x) => (x == null || x === "" ? null : Number(x));
  return {
    effectif: Number(calc?.effectif) || 0,
    nbEvaluations: Number(calc?.nb_evaluations) || 0,
    sansCoefficient: (calc?.sans_coefficient ?? []).map((id) => libelle[id] || "Matière"),
    //  Dernière période de l'année : chaque élève porte son année (mig. 239).
    derniere: !!calc?.derniere_periode,
    periodesAnnee: (calc?.periodes_annee ?? []).map((p) => ({
      id: p.id, libelle: p.libelle, poids: Number(p.poids) || 0, notee: !!p.notee })),
    eleves: (calc?.eleves ?? []).map((e) => ({
      eleve: { id: e.eleve_id, prenom: e.prenom, nom: e.nom, matricule: e.matricule },
      moyenne: nombre(e.moyenne),
      rang: e.rang == null ? null : Number(e.rang),
      exAequo: !!e.ex_aequo,
      mention: e.mention ?? "—",
      //  Absent quand l'option est éteinte ou que le niveau a moins de 3 moyennes.
      repere: reperesClasse(e),
      annuel: e.annuel ? {
        moyenne: nombre(e.annuel.moyenne),
        rang: e.annuel.rang == null ? null : Number(e.annuel.rang),
        exAequo: !!e.annuel.ex_aequo,
        mention: e.annuel.mention ?? "—",
        recap: (e.annuel.recap ?? []).map((r) => ({ libelle: r.libelle, moyenne: nombre(r.moyenne) })),
      } : null,
      lignes: ordonnerLignes((e.lignes ?? []).map((l) => ({
        matiere_id: l.matiere_id,
        matiere: libelle[l.matiere_id] || "Matière",
        moyenne: nombre(l.moyenne),
        coef: Number(l.coef) || 1,
      }))),
    })),
  };
}

// Calcule les bulletins de toute une classe pour une période.
// Retourne : { eleves:[{eleve, moyenne, rang, exAequo, mention, lignes:[{matiere, moyenne, coef}]}],
//              effectif, nbEvaluations, sansCoefficient }
// `ecoleId`, `anneeId` et `cfg` ne servent plus : la base connaît la classe,
// son année et les réglages de notation de l'école. Gardés pour ne pas
// toucher aux appelants.
export async function calculerBulletins(ecoleId, classeId, anneeId, periodeId, matieres, cfg = DEFAUT_NOTATION) {
  const { data, error } = await supabase.rpc("calculer_bulletins", { p_classe: classeId, p_periode: periodeId });
  if (error) throw error;
  return depuisCalcul(data, matieres);
}

// ===================================================================
//  Fin d'année et conseil de classe (étape 4, mig. 239)
// ===================================================================

/** L'année entière d'une classe : moyennes de chaque période, annuelle, rang. */
export async function calculerAnnuel(classeId) {
  const { data, error } = await supabase.rpc("calculer_annuel", { p_classe: classeId });
  if (error) throw error;
  const nombre = (x) => (x == null || x === "" ? null : Number(x));
  return {
    periodes: (data?.periodes ?? []).map((p) => ({ id: p.id, libelle: p.libelle, poids: Number(p.poids) || 0, notee: !!p.notee })),
    eleves: (data?.eleves ?? []).map((e) => ({
      eleve: { id: e.eleve_id, prenom: e.prenom, nom: e.nom, matricule: e.matricule },
      moyenne: nombre(e.moyenne),
      rang: e.rang == null ? null : Number(e.rang),
      exAequo: !!e.ex_aequo,
      mention: e.mention ?? "—",
      recap: (e.recap ?? []).map((r) => ({ periode_id: r.periode_id, libelle: r.libelle, moyenne: nombre(r.moyenne) })),
    })),
  };
}

/** Décisions et distinctions déjà enregistrées : { eleve_id: {decision, distinction, statut} }. */
export async function getConseil(classeId, periodeId) {
  if (!classeId || !periodeId) return {};
  const { data, error } = await supabase
    .from("bulletins")
    .select("eleve_id, decision, distinction, statut")
    .eq("classe_id", classeId).eq("periode_id", periodeId);
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((b) => [b.eleve_id, {
    decision: b.decision || "", distinction: b.distinction || "", statut: b.statut || null }]));
}

/** Paquet du conseil : décision et distinction seulement (appréciations gardées). */
export function paquetConseil(lignes = []) {
  return lignes.filter((l) => !l.fige).map((l) => ({
    eleve_id: l.eleve_id,
    decision: (l.decision || "").trim() || null,
    distinction: (l.distinction || "").trim() || null,
  }));
}

/** Enregistre le conseil (les bulletins validés ou publiés sont laissés de côté). */
export async function enregistrerConseil(classeId, periodeId, lignes) {
  const paquet = paquetConseil(lignes);
  if (!paquet.length) return 0;
  return enregistrer(classeId, periodeId, paquet);
}

/** Clôturer (true) ou rouvrir (false) une période — direction seulement. */
export async function cloturerPeriode(periodeId, cloturer) {
  const { data, error } = await supabase.from("periodes").update({ cloturee: !!cloturer }).eq("id", periodeId).select("id");
  if (error) throw error;
  //  La politique `periodes_upd` ne laisse passer que la direction : sinon
  //  rien n'est modifié, sans erreur. On le dit.
  if (!data?.length) throw new Error("Seule la direction peut clôturer ou rouvrir une période.");
}

/** « 1er », « 2e », « 2e ex aequo », ou « — ». */
export function rangLisible(rang, exAequo = false) {
  if (rang == null) return "—";
  return `${rang}${rang === 1 ? "er" : "e"}${exAequo ? " ex aequo" : ""}`;
}

// --- Absences au bulletin (migration 163) ----------------------------------
//
// ⚠️ La règle « à partir du collège » n'est PAS écrite ici. Le bulletin
// s'imprime depuis deux composants distincts — celui du personnel et celui
// de l'espace parent — et l'école a demandé explicitement que la logique ne
// soit pas codée en dur dans plusieurs endroits. Elle vit en base.
export async function afficheAbsences(classeId) {
  if (!classeId) return false;
  const { data, error } = await supabase.rpc("bulletin_affiche_absences", { p_classe: classeId });
  if (error) throw error;
  return data === true;
}

// Compteurs de toute une classe en UN appel : une requête par élève serait
// le patron N+1 que l'audit de performance a déjà corrigé ailleurs.
// Rend {} si la période n'est pas datée — et c'est une information, pas un
// échec : l'écran doit le dire au lieu d'afficher des zéros.
export async function absencesClassePeriode(classeId, periodeId) {
  if (!classeId || !periodeId) return {};
  const { data, error } = await supabase.rpc("absences_classe_periode", {
    p_classe: classeId, p_periode: periodeId,
  });
  if (error) throw error;
  const par = {};
  for (const l of data ?? []) {
    par[l.eleve_id] = { absences: Number(l.absences) || 0, justifiees: Number(l.justifiees) || 0, retards: Number(l.retards) || 0 };
  }
  return par;
}

// ===================================================================
//  Le circuit du bulletin et le PV du conseil de classe (mig. 166)
//
//  ⚠️ « Publier » ne veut plus dire « enregistrer ». `publierBulletins`
//  ci-dessus PERSISTE les bulletins calculés — ils naissent en brouillon,
//  invisibles du parent. La diffusion est un acte distinct, réservé à la
//  direction, qui passe par `avancerBulletins`.
// ===================================================================

/**
 * Les bulletins DÉJÀ ENREGISTRÉS d'une classe et d'une période.
 *
 * Sert à comparer l'instantané stocké au calcul vivant (cf.
 * `bulletinsPerimes` dans circuitBulletin.js) : un bulletin arrêté ou diffusé
 * dont la note a été corrigée depuis n'affiche plus la vérité, et rien ne le
 * signalait.
 *
 * Lecture légère et volontairement sans jointure : les noms viennent du
 * calcul, qui a déjà la liste des élèves.
 */
export async function bulletinsEnregistres(classeId, periodeId) {
  if (!classeId || !periodeId) return [];
  const { data, error } = await supabase
    .from("bulletins")
    .select("eleve_id, moyenne_generale, rang, statut, genere_le, consulte_le")
    .eq("classe_id", classeId)
    .eq("periode_id", periodeId);
  if (error) throw error;
  return data ?? [];
}

/** Où en est une classe : combien par état, le PV, ses signatures. */
export async function etatBulletins(classeId, periodeId) {
  if (!classeId || !periodeId) return null;
  const { data, error } = await supabase.rpc("etat_bulletins", {
    p_classe: classeId, p_periode: periodeId,
  });
  if (error) throw error;
  const l = Array.isArray(data) ? data[0] : data;
  if (!l) return null;
  return {
    brouillon: Number(l.brouillon) || 0,
    valide: Number(l.valide) || 0,
    publie: Number(l.publie) || 0,
    consultes: Number(l.consultes) || 0,
    conseilId: l.conseil_id || null,
    conseilComplet: Boolean(l.conseil_complet),
    signatures: Array.isArray(l.signatures) ? l.signatures : [],
  };
}

/**
 * Fait avancer TOUS les bulletins d'une classe et d'une période.
 * Rend le nombre de bulletins touchés — l'écran doit pouvoir dire
 * « 24 bulletins publiés » plutôt qu'un vague succès.
 */
export async function avancerBulletins(classeId, periodeId, statut) {
  const { data, error } = await supabase.rpc("avancer_bulletins", {
    p_classe: classeId, p_periode: periodeId, p_statut: statut,
  });
  if (error) throw error;
  return Number(data) || 0;
}

/** Ouvre le PV du conseil de classe, ou retrouve celui qui existe déjà. */
export async function ouvrirConseil(ecoleId, classeId, periodeId, tenuLe) {
  const { data, error } = await supabase
    .from("conseils_classe")
    .upsert({
      ecole_id: ecoleId, classe_id: classeId, periode_id: periodeId,
      tenu_le: tenuLe || null,
    }, { onConflict: "classe_id,periode_id" })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function majConseil(conseilId, champs) {
  const { error } = await supabase.from("conseils_classe").update(champs).eq("id", conseilId);
  if (error) throw error;
}

/**
 * Appose une signature. La QUALITÉ est vérifiée côté base : le signataire
 * pédagogique doit être responsable DU CYCLE de la classe, et la direction
 * ne peut pas signer au titre de la gestion (mig. 166).
 */
export async function signerConseil(conseilId, qualite) {
  const { error } = await supabase.rpc("signer_conseil", {
    p_conseil: conseilId, p_qualite: qualite,
  });
  if (error) throw error;
}

/** Retire SA propre signature — une signature posée par erreur se reprend. */
export async function retirerSignature(conseilId, profilId) {
  const { error } = await supabase
    .from("conseil_signatures").delete()
    .eq("conseil_id", conseilId).eq("profil_id", profilId);
  if (error) throw error;
}

/**
 * Où en est CHAQUE classe pour une période (vue « Toutes les classes »,
 * lot 3 de l'audit). Une lecture `etat_bulletins` par classe, en parallèle :
 * la fonction subit la RLS (mig. 189), un rôle cloisonné ne voit donc que
 * ses classes. Pas de nouvelle RPC : l'écran assemble ce qui existe.
 *
 * Pour les classes qui ont quelque chose d'arrêté ou de diffusé, on
 * vérifie aussi l'écart avec les notes (`bulletinsPerimes`) : c'est ce
 * contrôle qui décide si une classe peut partir aux familles. `perimes`
 * vaut `null` quand la vérification a échoué — la classe sera exclue.
 */
export async function etatBulletinsPeriode(ecoleId, classes, anneeId, periodeId, matieres, cfg = DEFAUT_NOTATION, onEtats = null) {
  if (!periodeId || !classes?.length) return [];
  //  🔴 UN SEUL APPEL (étape 6 de l'audit, P2-7, mig. 242). Avant : jusqu'à
  //  trois par classe (état, calcul, enregistré) — 60 pour 20 classes, ce
  //  qui rendait la vue lente sur une connexion mobile.
  const { data, error } = await supabase.rpc("etat_bulletins_periode", {
    p_periode: periodeId, p_classes: classes.map((c) => c.id),
  });
  if (!error) {
    const parClasse = new Map((data ?? []).map((l) => [l.classe_id, l]));
    const lignes = classes.map((classe) => {
      const l = parClasse.get(classe.id);
      if (!l) return { classe, etat: null, perimes: undefined, erreur: true };
      const etat = {
        brouillon: Number(l.brouillon) || 0, valide: Number(l.valide) || 0, publie: Number(l.publie) || 0,
        consultes: Number(l.consultes) || 0, conseilId: l.conseil_id || null,
        conseilComplet: Boolean(l.conseil_complet), signatures: Array.isArray(l.signatures) ? l.signatures : [],
      };
      const perimes = l.calcul && l.enregistres
        ? bulletinsPerimes({ calculs: depuisCalcul(l.calcul, matieres).eleves, enregistres: l.enregistres })
        : (etat.valide + etat.publie > 0 ? null : undefined);
      return { classe, etat, perimes, erreur: false };
    });
    onEtats?.(lignes);
    return lignes;
  }
  //  Repli : la fonction n'existe pas encore (migration 242 non appliquée).
  const etats = await Promise.allSettled(classes.map((c) => etatBulletins(c.id, periodeId)));
  //  Les états arrivent vite, la vérification des notes non (cinq lectures
  //  par classe) : l'écran montre déjà les classes pendant qu'elle tourne.
  onEtats?.(classes.map((classe, i) => ({ classe, etat: etats[i].status === "fulfilled" ? etats[i].value : null, erreur: etats[i].status === "rejected" })));
  return Promise.all(classes.map(async (classe, i) => {
    const etat = etats[i].status === "fulfilled" ? etats[i].value : null;
    let perimes;
    if (etat && (etat.valide + etat.publie) > 0) {
      try {
        const [res, enregistres] = await Promise.all([
          calculerBulletins(ecoleId, classe.id, anneeId, periodeId, matieres, cfg),
          bulletinsEnregistres(classe.id, periodeId),
        ]);
        perimes = bulletinsPerimes({ calculs: res.eleves, enregistres });
      } catch { perimes = null; }
    }
    return { classe, etat, perimes, erreur: etats[i].status === "rejected" };
  }));
}
