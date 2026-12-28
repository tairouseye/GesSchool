import { reperesClasse } from "@/lib/reperesClasse.js";
import { supabase } from "@/lib/supabase.js";
import { avecRepli } from "@/lib/horsLigne.js";

// GesSchool — accès « espace parent » via RPC sécurisées (SECURITY DEFINER).

export async function mesEnfants() {
  return avecRepli(`mesEnfants`, async () => {
    const { data, error } = await supabase.rpc("mes_enfants");
    if (error) throw error;
    return data ?? [];
  });
}

// Alertes « nouveau » non lues d'un enfant, comptées par catégorie
// (note / absence / facture…). Sert aux pastilles par menu. Silencieux si erreur.
export async function alertesEnfant(eleveId) {
  const { data: u } = await supabase.auth.getUser();
  const uid = u?.user?.id;
  if (!uid || !eleveId) return {};
  const { data, error } = await supabase
    .from("notifications")
    .select("categorie")
    .eq("destinataire_id", uid)
    .eq("eleve_id", eleveId)
    .eq("lu", false);
  if (error) return {};
  const c = {};
  for (const n of data ?? []) { const k = n.categorie || "autre"; c[k] = (c[k] || 0) + 1; }
  return c;
}

// Consentement (supérieur) : état de l'accès du parent aux notes d'un étudiant.
// Renvoie { requiert, statut } — requiert=true si l'étudiant est au supérieur.
// ⚠️ Une erreur REMONTE : la convertir en « pas de consentement requis »
// affichait « Aucune note » à un parent dont la connexion avait échoué.
export async function monAccesNotes(eleveId) {
  const { data, error } = await supabase.rpc("mon_acces_notes", { p_eleve: eleveId });
  if (error) throw error;
  const r = Array.isArray(data) ? data[0] : data;
  return { requiert: !!r?.requiert, statut: r?.statut || null };
}

// Le parent demande l'accès aux notes (l'étudiant devra autoriser).
export async function demanderAccesNotes(eleveId) {
  const { data, error } = await supabase.rpc("demander_acces_notes", { p_eleve: eleveId });
  if (error) throw error;
  return data; // statut résultant
}

// Marque comme lues les alertes d'une catégorie pour un enfant (à l'ouverture
// de la section correspondante) → la pastille disparaît.
export async function marquerAlertesLues(eleveId, categorie) {
  const { data: u } = await supabase.auth.getUser();
  const uid = u?.user?.id;
  if (!uid || !eleveId || !categorie) return;
  const { error } = await supabase.from("notifications").update({ lu: true })
    .eq("destinataire_id", uid).eq("eleve_id", eleveId).eq("categorie", categorie).eq("lu", false);
  if (error) throw error;
}

// Cantine & transport de l'enfant (0 ou 1 abonnement).
export async function enfantCantine(eleveId) {
  const { data, error } = await supabase.rpc("enfant_cantine", { p_eleve: eleveId });
  if (error) throw error;
  return (data ?? [])[0] || null;
}
export async function enfantMenuCantine(eleveId) {
  const { data, error } = await supabase.rpc("enfant_cantine_menu", { p_eleve: eleveId });
  if (error) throw error;
  return data ?? [];
}
//  Le menu d'une semaine (lundi « AAAA-MM-JJ », ou null = semaine en cours),
//  pour tout parent de l'élève, abonné à la cantine ou non (mig. 244).
export async function enfantMenuSemaine(eleveId, lundiIso = null) {
  const { data, error } = await supabase.rpc("enfant_menu_semaine", { p_eleve: eleveId, p_lundi: lundiIso });
  if (error) throw error;
  return data ?? [];
}
export async function enfantTransport(eleveId) {
  const { data, error } = await supabase.rpc("enfant_transport", { p_eleve: eleveId });
  if (error) throw error;
  return (data ?? [])[0] || null;
}

export async function enfantNotes(eleveId) {
  return avecRepli(`enfantNotes:${eleveId}`, async () => {
    const { data, error } = await supabase.rpc("enfant_notes", { p_eleve: eleveId });
    if (error) throw error;
    return data ?? [];
  });
}

export async function enfantFactures(eleveId) {
  return avecRepli(`enfantFactures:${eleveId}`, async () => {
    const { data, error } = await supabase.rpc("enfant_factures", { p_eleve: eleveId });
    if (error) throw error;
    return data ?? [];
  });
}

// Facture complète pour l'impression : lignes, encaissements, identité et
// mentions de l'établissement. `enfant_factures` n'en renvoie que l'en-tête,
// ce qui suffit à une liste mais pas à un document (migration 142).
export async function enfantFactureDetail(factureId) {
  const { data, error } = await supabase.rpc("enfant_facture_detail", { p_facture: factureId });
  if (error) throw error;
  return data || null;
}

export async function enfantAbsences(eleveId) {
  return avecRepli(`enfantAbsences:${eleveId}`, async () => {
    const { data, error } = await supabase.rpc("enfant_absences", { p_eleve: eleveId });
    if (error) throw error;
    return data ?? [];
  });
}

export async function justifierAbsenceParent(absenceId, texte) {
  const { error } = await supabase.rpc("justifier_absence_parent", { p_absence: absenceId, p_texte: texte });
  if (error) throw error;
}

// --- Demandes de documents ---
export const TYPES_DOCUMENT = [
  ["scolarite", "Certificat de scolarité"],
  ["inscription", "Attestation d'inscription"],
  ["frequentation", "Attestation de fréquentation"],
  ["bulletin", "Bulletin"],
  ["autre", "Autre"],
];

export async function demanderDocument(eleveId, type, message) {
  const { error } = await supabase.rpc("demander_document", { p_eleve: eleveId, p_type: type, p_message: message || null });
  if (error) throw error;
}

export async function mesDemandes() {
  return avecRepli(`mesDemandes`, async () => {
    const { data, error } = await supabase.rpc("mes_demandes");
    if (error) throw error;
    return data ?? [];
  });
}

// Moyenne de la classe et meilleure moyenne de chaque bulletin publié, si
// l'école l'a choisi (mig. 250). Un repère illisible ne prive jamais le parent
// du bulletin : il manque, c'est tout.
async function avecReperes(eleveId, bulletins) {
  if (!bulletins?.length) return bulletins;
  const { data, error } = await supabase.rpc("enfant_reperes_classe", { p_eleve: eleveId });
  if (error) return bulletins;
  const parId = Object.fromEntries((data ?? []).map((r) => [r.id, reperesClasse(r)]));
  return bulletins.map((b) => ({ ...b, repere: parId[b.id] || null }));
}

export async function enfantBulletins(eleveId) {
  return avecRepli(`enfantBulletins:${eleveId}`, async () => {
    const { data, error } = await supabase.rpc("enfant_bulletins", { p_eleve: eleveId });
    if (error) throw error;
    return avecReperes(eleveId, data ?? []);
  });
}

// Les moyennes officielles (bulletins publiés de l'année), SANS marquer le
// bulletin « consulté » (mig. 249). `null` = on ne sait pas (migration absente,
// lecture en échec) : la page Notes garde alors son simple lien.
export async function enfantMoyennes(eleveId) {
  return avecRepli(`enfantMoyennes:${eleveId}`, async () => {
    const { data, error } = await supabase.rpc("enfant_moyennes", { p_eleve: eleveId });
    if (error) throw error;
    return data ? avecReperes(eleveId, data) : null;
  }).catch(() => null);
}

// Le barème de l'école de l'enfant (mig. 251). `null` = on ne sait pas.
export async function enfantBareme(eleveId) {
  return avecRepli(`enfantBareme:${eleveId}`, async () => {
    const { data, error } = await supabase.rpc("enfant_bareme", { p_eleve: eleveId });
    if (error) throw error;
    return data ?? null;
  }).catch(() => null);
}

export async function enfantBulletinLignes(bulletinId) {
  return avecRepli(`enfantBulletinLignes:${bulletinId}`, async () => {
    const { data, error } = await supabase.rpc("enfant_bulletin_lignes", { p_bulletin: bulletinId });
    if (error) throw error;
    return data ?? [];
  });
}

export async function enfantEmploi(eleveId) {
  return avecRepli(`enfantEmploi:${eleveId}`, async () => {
    const { data, error } = await supabase.rpc("enfant_emploi", { p_eleve: eleveId });
    if (error) throw error;
    return data ?? [];
  });
}

// Le programme officiel du mois (IEF) pour le niveau RÉEL de l'enfant
// (mig. 214) : { niveau, mois, mois_disponibles, domaines: [{ domaine, lignes }] }.
// `mois` absent = le mois en cours s'il est publié, sinon le dernier publié.
export async function enfantProgramme(eleveId, mois = null) {
  return avecRepli(`enfantProgramme:${eleveId}:${mois}`, async () => {
    const { data, error } = await supabase.rpc("enfant_programme", { p_eleve: eleveId, p_mois: mois });
    if (error) throw error;
    return data ?? { niveau: null, mois: null, mois_disponibles: [], domaines: [] };
  });
}

export async function enfantFournitures(eleveId) {
  return avecRepli(`enfantFournitures:${eleveId}`, async () => {
    const { data, error } = await supabase.rpc("enfant_fournitures", { p_eleve: eleveId });
    if (error) throw error;
    return data ?? [];
  });
}

// --- Paiement mobile déclaratif ---
export async function ecolePaiementInfos(eleveId) {
  return avecRepli(`ecolePaiementInfos:${eleveId}`, async () => {
    const { data, error } = await supabase.rpc("ecole_paiement_infos", { p_eleve: eleveId });
    if (error) throw error;
    return data || {};
  });
}

// Téléverse une preuve de paiement (image) dans le bucket privé 'preuves'.
// Renvoie le CHEMIN (consulté ensuite par la caisse via URL signée).
export async function televerserPreuve(eleveId, file) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const chemin = `${eleveId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("preuves").upload(chemin, file, { upsert: true });
  if (error) throw error;
  return chemin;
}

export async function declarerPaiement(factureId, montant, mode, reference, preuve) {
  const { error } = await supabase.rpc("declarer_paiement", {
    p_facture: factureId, p_montant: montant, p_mode: mode, p_reference: reference,
    p_preuve: preuve || null,
  });
  if (error) throw error;
}

// --- Échéancier (mig. 210) ---
// { statut, lignes } : les mois payés, dus et à venir de l'enfant, et son
// état (en_retard | a_jour | en_avance | exonere | non_facture).
// `null` tant que la migration 210 n'est pas appliquée : l'écran garde alors
// la seule synthèse des factures.
export async function enfantEcheancier(eleveId) {
  return avecRepli(`enfantEcheancier:${eleveId}`, async () => {
    const { data, error } = await supabase.rpc("enfant_echeancier", { p_eleve: eleveId });
    if (error) {
      if (error.code === "PGRST202" || /could not find the function/i.test(error.message || "")) return null;
      throw error;
    }
    return data;
  });
}

// --- L'accueil en une lecture par enfant (mig. 248) ---
// Une rubrique non lue est `undefined`, jamais une liste vide. Sans la
// migration, on relit rubrique par rubrique : l'accueil est plus lent, pas faux.
let sansSynthese = false;
export async function enfantSynthese(eleveId) {
  return avecRepli(`enfantSynthese:${eleveId}`, async () => {
    if (!sansSynthese) {
      const { data, error } = await supabase.rpc("enfant_synthese", { p_eleve: eleveId });
      if (!error && data) return data;
      if (error && error.code !== "PGRST202" && !/could not find the function/i.test(error.message || "")) throw error;
      sansSynthese = true;
    }
    const lire = async (nom) => {
      const { data, error } = await supabase.rpc(nom, { p_eleve: eleveId });
      if (error) throw error;
      return data ?? [];
    };
    const r = await Promise.allSettled([enfantEcheancier(eleveId), lire("enfant_factures"), lire("enfant_declarations"),
      lire("enfant_absences"), lire("enfant_cahier"), lire("enfant_notes"), lire("enfant_emploi"), lire("annonces_enfant"), alertesEnfant(eleveId)]);
    //  Tout a échoué : c'est une panne, pas un enfant sans information.
    if (r.slice(1, 8).every((x) => x.status === "rejected")) throw r[1].reason;
    const [echeancier, factures, declarations, absences, cahier, notes, emploi, annonces, alertes] = r.map((x) => (x.status === "fulfilled" ? x.value : undefined));
    return {
      echeancier, factures, declarations, absences, cahier, notes, emploi, annonces,
      cahier_dernier: cahier?.[0]?.date_seance,
      bulletins: alertes && (alertes.bulletin ? [{ message: null }] : []),
    };
  });
}

// --- Paiement anticipé (mig. 202) ---
// Les mois qu'on peut payer d'avance, avec le tarif mensuel de la classe.
// Une ligne par frais et par mois : à regrouper avec `grouperParMois`.
export async function avanceOptions(eleveId) {
  const { data, error } = await supabase.rpc("avance_options", { p_eleve: eleveId });
  if (error) throw error;
  return data ?? [];
}

// ⚠️ Pas de montant : la base le recalcule à partir des mois choisis.
export async function declarerAvance(eleveId, mois, mode, reference, preuve) {
  const { error } = await supabase.rpc("declarer_avance", {
    p_eleve: eleveId, p_mois: mois, p_mode: mode, p_reference: reference || null, p_preuve: preuve || null,
  });
  if (error) throw error;
}

export async function enfantDeclarations(eleveId) {
  return avecRepli(`enfantDeclarations:${eleveId}`, async () => {
    const { data, error } = await supabase.rpc("enfant_declarations", { p_eleve: eleveId });
    if (error) throw error;
    return data ?? [];
  });
}

// --- Notifications / alertes du parent (RLS « self ») ---
export async function mesNotifications() {
  return avecRepli(`mesNotifications`, async () => {
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw error;
    return data ?? [];
  });
}

export async function compterNonLues() {
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("lu", false);
  if (error) throw error;
  return count ?? 0;
}

export async function marquerLue(id) {
  const { error } = await supabase.from("notifications").update({ lu: true }).eq("id", id);
  if (error) throw error;
}

export async function marquerToutesLues() {
  const { error } = await supabase.from("notifications").update({ lu: true }).eq("lu", false);
  if (error) throw error;
}

// --- Messagerie parent ↔ école ---
export async function mesConversations() {
  return avecRepli(`mesConversations`, async () => {
    const { data, error } = await supabase.rpc("mes_conversations");
    if (error) throw error;
    return data ?? [];
  });
}

export async function mesMessagesNonLus() {
  const { data, error } = await supabase.rpc("mes_messages_non_lus");
  if (error) throw error;
  return data ?? 0;
}

// ⚠️ La clé du fil est l'ÉCOLE, plus la fiche tuteur (migration 158). Le
// système de codes crée une fiche par élève et par responsable : un parent de
// quatre enfants en avait quatre dans la même école, donc quatre fils séparés
// et quatre onglets identiques. Il parle à une école, pas à une fiche.
export async function conversationMessages(ecoleId) {
  const { data, error } = await supabase.rpc("conversation_messages", { p_ecole: ecoleId });
  if (error) throw error;
  return data ?? [];
}

export async function parentEnvoyer(ecoleId, contenu) {
  const { error } = await supabase.rpc("parent_envoyer", { p_ecole: ecoleId, p_contenu: contenu });
  if (error) throw error;
}

export async function lierParent(code) {
  const { data, error } = await supabase.rpc("lier_parent", { p_code: code });
  if (error) throw error;
  //  Mig. 247 : un code faux renvoie NULL (plus d\'exception, pour que
  //  l\'essai raté soit compté par le frein). Même message qu\'avant.
  if (!data) throw new Error("Code invalide.");
  return data;
}

// Côté admin : génère/renouvelle le code de liaison d'un tuteur.
// Numéros portés par des personnes DIFFÉRENTES dans l'école (mig. 221) :
// ils ne servent pas à se connecter tant qu'ils ne sont pas corrigés.
// `null` tant que la migration n'est pas appliquée.
export async function numerosAVerifier() {
  const { data, error } = await supabase.rpc("numeros_a_verifier");
  if (error) {
    if (error.code === "PGRST202" || /could not find the function/i.test(error.message || "")) return null;
    throw error;
  }
  return data ?? [];
}

export async function genererCodeTuteur(tuteurId) {
  const { data, error } = await supabase.rpc("generer_code_tuteur", { p_tuteur: tuteurId });
  if (error) throw error;
  return data;
}

// Côté admin : tous les tuteurs de l'école avec leur code d'accès actuel et
// les élèves rattachés — pour générer/envoyer les codes parents EN MASSE.
// Un tuteur peut avoir plusieurs enfants (fratrie) → une seule ligne par tuteur.
export async function getTuteursCodes(ecoleId) {
  const { data, error } = await supabase
    .from("eleve_tuteurs")
    .select("lien_parente, tuteurs(id, prenom, nom, telephone, code_acces, profil_id), eleves(prenom, nom)")
    .eq("ecole_id", ecoleId);
  if (error) throw error;
  const map = new Map();
  for (const lt of data ?? []) {
    const t = lt.tuteurs;
    if (!t) continue;
    if (!map.has(t.id)) {
      map.set(t.id, {
        id: t.id,
        prenom: t.prenom || "",
        nom: t.nom || "",
        telephone: t.telephone || null,
        code: t.code_acces || null,
        connecte: !!t.profil_id, // le parent a déjà lié son compte
        enfants: [],
      });
    }
    if (lt.eleves) map.get(t.id).enfants.push(`${lt.eleves.prenom || ""} ${lt.eleves.nom || ""}`.trim());
  }
  return [...map.values()].sort(
    (a, b) => a.nom.localeCompare(b.nom, "fr") || a.prenom.localeCompare(b.prenom, "fr"),
  );
}
