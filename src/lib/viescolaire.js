import { supabase } from "@/lib/supabase.js";

// GesSchool — couche « vie scolaire » : absences/retards + incidents.

export const STATUTS_JUSTIF = {
  non_justifie: { label: "Non justifié", ton: "rouge" },
  en_attente: { label: "En attente", ton: "or" },
  justifie: { label: "Justifié", ton: "vert" },
};

// Les moments d'un appel (mig. 241). « journee » : une feuille par jour,
// comme avant ; « matin » / « apres_midi » : une feuille par demi-journée.
// Au bulletin, une journée d'absence compte 2 demi-journées, un matin 1.
export const MOMENTS = [
  ["journee", "Journée"],
  ["matin", "Matin"],
  ["apres_midi", "Après-midi"],
];
export const LIBELLE_MOMENT = { journee: "la journée", matin: "le matin", apres_midi: "l'après-midi" };

//  Le poste se souvient de la façon de faire de l'école : une feuille par
//  jour, ou par demi-journée. En demi-journée, le bon moment est proposé
//  selon l'heure (avant 13 h : le matin).
const CLE_MODE = "appel_mode";
export function momentParDefaut(maintenant = new Date(), mode = null) {
  let m = mode;
  if (m == null) { try { m = localStorage.getItem(CLE_MODE); } catch { m = null; } }
  if (m !== "demi") return "journee";
  return maintenant.getHours() < 13 ? "matin" : "apres_midi";
}
export function memoriserMoment(moment) {
  try { localStorage.setItem(CLE_MODE, moment === "journee" ? "journee" : "demi"); } catch { /* stockage bloqué */ }
}

// Absences/retards d'une classe pour une date donnée (et un moment, si précisé).
export async function getAbsencesJour(ecoleId, classeId, date, moment = null) {
  let q = supabase
    .from("absences")
    .select("*")
    .eq("ecole_id", ecoleId)
    .eq("classe_id", classeId)
    .eq("date_abs", date);
  if (moment) q = q.eq("moment", moment);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

// Enregistre la feuille de présence du jour pour une classe.
// entries: [{ eleve_id, etat: 'present'|'absence'|'retard', motif }]
//
// 🔴 CETTE FONCTION EFFAÇAIT LES JUSTIFICATIONS DÉJÀ SAISIES.
// Elle faisait un DELETE de toutes les absences de la classe pour la journée,
// puis un INSERT avec `statut: 'non_justifie'`. Conséquence : refaire la
// feuille de présence — un second passage, une correction, deux personnes qui
// la saisissent — remettait à zéro le travail du secrétariat. Le `statut`
// repassait à « non justifié » et la `justification` déposée par le parent
// (mig. 024) disparaissait. Perte silencieuse, irréversible.
//
// On procède désormais par DIFFÉRENCE, ce qui rend l'opération IDEMPOTENTE :
// rejouer la même feuille ne change rien, et une erreur réseau en cours de
// route se répare en recommençant. C'est cette propriété qui remplace
// l'atomicité (on reste sur plusieurs appels, sans migration).
// La différence est une fonction PURE, donc éprouvable sans base : c'est elle
// qui garantit qu'une justification n'est jamais écrasée.
// Rend { aSupprimer: [id], aMettreAJour: [{id, type, motif}], aInserer: [ligne] }.
// `contexte` : ce qui RATTACHE la ligne. Par defaut `{classe_id}` — l appel
// journalier d une classe. Le superieur passe `{seance_sup_id}`, parce qu on
// y pointe un etudiant pour UNE SEANCE et non pour une journee (mig. 171).
// Les deux circuits ne se croisent jamais : les lignes du superieur ont
// `classe_id` NULL, donc l appel d une classe ne les voit pas.
export function diffAppel({ ecoleId, classeId, date, entries = [], existantes = [], saisiPar = null, contexte = null, moment = null }) {
  const parEleve = new Map();
  for (const a of existantes) {
    if (!parEleve.has(a.eleve_id)) parEleve.set(a.eleve_id, []);
    parEleve.get(a.eleve_id).push(a);
  }

  const aSupprimer = [];
  const aInserer = [];
  const aMettreAJour = [];

  for (const e of entries) {
    const lignes = parEleve.get(e.eleve_id) || [];
    const absent = e.etat === "absence" || e.etat === "retard";

    if (!absent) {
      // Marqué présent : on retire ses lignes du jour (saisie corrigée).
      aSupprimer.push(...lignes.map((x) => x.id));
      continue;
    }
    if (lignes.length === 0) {
      aInserer.push({
        ecole_id: ecoleId, eleve_id: e.eleve_id,
        ...(contexte || { classe_id: classeId }),
        type: e.etat, date_abs: date, motif: e.motif || null,
        statut: "non_justifie", saisi_par: saisiPar || null,
        ...(moment ? { moment } : {}),
      });
      continue;
    }
    // Une ligne existe : on ne touche QUE le type et le motif. `statut` et
    // `justification` appartiennent au circuit de justification, pas à l'appel.
    const [garder, ...surplus] = lignes;
    if (garder.type !== e.etat || (garder.motif || null) !== (e.motif || null)) {
      aMettreAJour.push({ id: garder.id, type: e.etat, motif: e.motif || null });
    }
    aSupprimer.push(...surplus.map((x) => x.id));   // doublons éventuels
  }
  return { aSupprimer, aMettreAJour, aInserer };
}

export async function enregistrerAppel(ecoleId, classeId, date, entries, saisiPar, moment = "journee") {
  // 1) L'existant du jour, pour CE moment : la feuille du matin ne touche pas
  //    à celle de l'après-midi. La table n'a pas de contrainte d'unicité sur
  //    (eleve, date) : un élève peut porter plusieurs lignes.
  const { data: existantes, error: eLire } = await supabase
    .from("absences")
    .select("id, eleve_id, type, motif")
    .eq("ecole_id", ecoleId)
    .eq("classe_id", classeId)
    .eq("date_abs", date)
    .eq("moment", moment);
  if (eLire) throw eLire;

  const { aSupprimer, aMettreAJour, aInserer } =
    diffAppel({ ecoleId, classeId, date, entries, existantes: existantes ?? [], saisiPar, moment });

  // Les élèves absents de `entries` (hors classe, désinscrits) ne sont pas
  // touchés : on ne supprime que ce qu'on a explicitement remis à « présent ».
  if (aSupprimer.length) {
    const { error } = await supabase.from("absences").delete().in("id", aSupprimer);
    if (error) throw error;
  }
  for (const m of aMettreAJour) {
    const { error } = await supabase.from("absences")
      .update({ type: m.type, motif: m.motif }).eq("id", m.id);
    if (error) throw error;
  }
  if (aInserer.length) {
    const { error } = await supabase.from("absences").insert(aInserer);
    if (error) throw error;
  }
  //  Un appel sans absent n'écrit rien ci-dessus : cette ligne dit qu'il a eu
  //  lieu (mig. 231). En dernier : une absence compte plus que le constat.
  const { error } = await supabase.from("appels_valides").upsert(
    { ecole_id: ecoleId, classe_id: classeId, date_appel: date, moment, valide_par: saisiPar, valide_le: new Date().toISOString() },
    { onConflict: "classe_id,date_appel,moment" },
  );
  if (error && error.code !== "PGRST205") throw error; // table absente : 231 pas encore appliquée
}

// L'heure de validation de l'appel d'une classe, `null` s'il n'a pas eu lieu.
export async function getAppelValide(classeId, date, moment = "journee") {
  const { data, error } = await supabase.from("appels_valides").select("valide_le")
    .eq("classe_id", classeId).eq("date_appel", date).eq("moment", moment).maybeSingle();
  return error ? null : data?.valide_le || null;
}

export async function justifierAbsence(id, statut) {
  const { error } = await supabase.from("absences").update({ statut }).eq("id", id);
  if (error) throw error;
}

// Liste récente des absences (avec élève + classe) pour le suivi.
export async function getAbsencesRecentes(ecoleId, limit = 100) {
  const { data, error } = await supabase
    .from("absences")
    .select("*, eleves(prenom, nom), classes(libelle)")
    .eq("ecole_id", ecoleId)
    .order("date_abs", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

// Absences/retards d'une classe sur une période (pour les statistiques).
export async function getAbsencesPeriode(ecoleId, classeId, debut, fin) {
  let q = supabase.from("absences").select("eleve_id, type").eq("ecole_id", ecoleId).eq("classe_id", classeId);
  if (debut) q = q.gte("date_abs", debut);
  if (fin) q = q.lte("date_abs", fin);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

// --- Incidents (sanctions / observations / félicitations) ---
export async function getIncidents(ecoleId, limit = 100) {
  const { data, error } = await supabase
    .from("incidents")
    .select("*, eleves(prenom, nom)")
    .eq("ecole_id", ecoleId)
    .order("date_incident", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function creerIncident(ecoleId, inc, saisiPar) {
  const { data, error } = await supabase
    .from("incidents")
    .insert({ ecole_id: ecoleId, saisi_par: saisiPar || null, ...inc })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function supprimerIncident(id) {
  const { error } = await supabase.from("incidents").delete().eq("id", id);
  if (error) throw error;
}

// ===================================================================
//  Présence par SÉANCE, au supérieur (mig. 171)
//
//  ⚠️ CLÉ DIFFÉRENTE, PAS ÉCRAN DIFFÉRENT. À l'école on pointe un élève
//  pour une JOURNÉE ; à l'université pour UNE SÉANCE (ce CM de ce jeudi,
//  cette UE). On réutilise donc le même diff — éprouvé par 8 épreuves,
//  dont celle qui garde les justifications — en changeant seulement ce qui
//  rattache la ligne.
// ===================================================================

/** Qui doit être présent à cette séance (RPC, cf. mig. 171). */
export async function etudiantsSeance(seanceId) {
  if (!seanceId) return [];
  const { data, error } = await supabase.rpc("etudiants_seance", { p_seance: seanceId });
  if (error) throw error;
  return data ?? [];
}

export async function getAbsencesSeance(ecoleId, seanceId, date) {
  if (!seanceId || !date) return [];
  const { data, error } = await supabase
    .from("absences")
    .select("id, eleve_id, type, motif, statut")
    .eq("ecole_id", ecoleId)
    .eq("seance_sup_id", seanceId)
    .eq("date_abs", date);
  if (error) throw error;
  return data ?? [];
}

export async function enregistrerAppelSeance(ecoleId, seanceId, date, entries, saisiPar) {
  const existantes = await getAbsencesSeance(ecoleId, seanceId, date);
  const { aSupprimer, aMettreAJour, aInserer } = diffAppel({
    ecoleId, date, entries, existantes, saisiPar,
    //  Le rattachement : la séance, et non la classe.
    contexte: { seance_sup_id: seanceId, classe_id: null },
  });
  if (aSupprimer.length) {
    const { error } = await supabase.from("absences").delete().in("id", aSupprimer);
    if (error) throw error;
  }
  for (const m of aMettreAJour) {
    const { error } = await supabase.from("absences")
      .update({ type: m.type, motif: m.motif }).eq("id", m.id);
    if (error) throw error;
  }
  if (aInserer.length) {
    const { error } = await supabase.from("absences").insert(aInserer);
    if (error) throw error;
  }
  return { supprimees: aSupprimer.length, modifiees: aMettreAJour.length, ajoutees: aInserer.length };
}

/**
 * La vie scolaire du jour, pour l'accueil du surveillant (étape 5, P2-16) :
 * absents et retards d'aujourd'hui, tous moments confondus, avec l'élève et
 * la classe. `parType` compte les élèves (un élève absent le matin ET
 * l'après-midi compte une fois).
 */
export async function vieScolaireDuJour(ecoleId, jour = new Date().toISOString().slice(0, 10)) {
  const { data, error } = await supabase
    .from("absences")
    .select("id, eleve_id, type, moment, statut, eleves(prenom, nom), classes(libelle)")
    .eq("ecole_id", ecoleId).eq("date_abs", jour)
    .order("moment");
  if (error) throw error;
  const liste = data ?? [];
  const eleves = (t) => new Set(liste.filter((a) => a.type === t).map((a) => a.eleve_id)).size;
  return { liste, absents: eleves("absence"), retards: eleves("retard") };
}
