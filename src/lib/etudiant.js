import { supabase } from "@/lib/supabase.js";

// GesSchool — espace ÉTUDIANT (supérieur). L'étudiant majeur a son compte
// (lié à sa fiche via un code), et gère notamment le consentement d'accès
// de ses parents à ses notes.

// Lie le compte connecté à sa fiche étudiant via le code de l'établissement.
export async function lierEtudiant(code) {
  const { data, error } = await supabase.rpc("lier_etudiant", { p_code: (code || "").trim() });
  if (error) throw error;
  //  Mig. 247 : un code faux renvoie NULL (plus d\'exception, pour que
  //  l\'essai raté soit compté par le frein). Même message qu\'avant.
  if (!data) throw new Error("Code invalide.");
  return data;
}

// Dossier de l'étudiant connecté : école + cursus.
// Indispensable côté client : `profils.ecole_id` est NULL pour un étudiant,
// donc useAuth().ecoleId vaut null — c'est cette RPC qui donne l'école.
export async function monDossier() {
  const { data, error } = await supabase.rpc("mon_dossier_etudiant");
  if (error) throw error;
  return Array.isArray(data) ? data[0] || null : data || null;
}

// Demandes d'accès de mes parents (à approuver / refuser).
export async function mesDemandesAcces() {
  const { data, error } = await supabase.rpc("mes_demandes_acces");
  if (error) throw error;
  return data ?? [];
}

// L'étudiant décide : 'autorise' | 'refuse' | 'revoque'.
export async function deciderAcces(accesId, decision) {
  const { error } = await supabase.rpc("decider_acces", { p_acces: accesId, p_decision: decision });
  if (error) throw error;
}

// --- Résultats de l'étudiant ------------------------------------------------
// Passent par des RPC (migration 129) : `notes_lmd`, `releves`, `ue`…
// se lisent avec `ecole_courante()`, qui est NULL pour un étudiant.

// Notes brutes, regroupées par semestre puis par UE pour l'affichage.
export async function mesNotes() {
  const { data, error } = await supabase.rpc("mes_notes_lmd");
  if (error) throw error;
  return data ?? [];
}

// Relevés officiels — la RPC ne renvoie que les relevés VALIDÉS.
export async function mesReleves() {
  const { data, error } = await supabase.rpc("mes_releves");
  if (error) throw error;
  return data ?? [];
}

// Regroupe le plat renvoyé par la RPC en semestres → UE → ECUE.
export function grouperNotes(lignes = []) {
  const semestres = new Map();
  for (const l of lignes) {
    let s = semestres.get(l.semestre_id);
    if (!s) {
      s = { id: l.semestre_id, libelle: l.semestre, ordre: l.semestre_ordre ?? 0,
            creditsRequis: l.credits_requis ?? 30, filiere: l.filiere, niveau: l.niveau,
            annee: l.annee, ues: new Map() };
      semestres.set(l.semestre_id, s);
    }
    let u = s.ues.get(l.ue_id);
    if (!u) {
      u = { id: l.ue_id, code: l.ue_code, intitule: l.ue_intitule,
            credits: Number(l.ue_credits) || 0, coefficient: Number(l.ue_coefficient) || 1,
            lignes: [] };
      s.ues.set(l.ue_id, u);
    }
    u.lignes.push({
      ecueId: l.ecue_id, code: l.ecue_code, intitule: l.ecue_intitule,
      credits: Number(l.ecue_credits) || 0, coefficient: Number(l.ecue_coefficient) || 1,
      session: l.session, cc: l.cc, examen: l.examen,
    });
  }
  return [...semestres.values()]
    .sort((a, b) => a.ordre - b.ordre)
    .map((s) => ({ ...s, ues: [...s.ues.values()] }));
}

// --- Scolarité & paiements --------------------------------------------------
export async function mesFactures() {
  const { data, error } = await supabase.rpc("mes_factures");
  if (error) throw error;
  return data ?? [];
}
export async function mesDeclarations() {
  const { data, error } = await supabase.rpc("mes_declarations_paiement");
  if (error) throw error;
  return data ?? [];
}
// Téléverse SA preuve de paiement dans le bucket privé `preuves`.
//
// ⚠️ L’ÉTUDIANT NE POUVAIT PAS LE FAIRE AVANT LA MIGRATION 198 : la policy
// `preuves_insert` exigeait `_parent_possede(...)`, et un étudiant n’est pas un
// parent. Elle accepte désormais aussi son propre dossier — et SEULEMENT le
// sien, le premier segment du chemin étant comparé à `_eleve_courant()`.
export async function televerserMaPreuve(eleveId, file) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const chemin = eleveId + "/" + Date.now() + "." + ext;
  const { error } = await supabase.storage.from("preuves").upload(chemin, file, { upsert: true });
  if (error) throw error;
  return chemin;
}

// ⚠️ `preuve` est OBLIGATOIRE côté base (mig. 198) : une déclaration sans
// preuve n’est pas vérifiable par la caisse, donc elle ne part pas.
export async function declarerMonPaiement(factureId, montant, mode, reference, preuve) {
  const { error } = await supabase.rpc("declarer_mon_paiement", {
    p_facture: factureId, p_montant: montant, p_mode: mode, p_reference: reference || null,
    p_preuve: preuve || null,
  });
  if (error) throw error;
}
export async function mesInfosPaiement() {
  const { data, error } = await supabase.rpc("mes_infos_paiement");
  if (error) throw error;
  return data || {};
}

// --- Documents administratifs -----------------------------------------------
export const TYPES_DOCUMENT = [
  ["scolarite", "Certificat de scolarité"],
  ["inscription", "Attestation d'inscription"],
  ["frequentation", "Attestation de fréquentation"],
  ["bulletin", "Duplicata de relevé"],
  ["autre", "Autre demande"],
];
export async function demanderMonDocument(type, message) {
  const { data, error } = await supabase.rpc("demander_mon_document", {
    p_type: type, p_message: message || null,
  });
  if (error) throw error;
  return data;
}
export async function mesDemandesDocuments() {
  const { data, error } = await supabase.rpc("mes_demandes_documents");
  if (error) throw error;
  return data ?? [];
}

// --- Annonces ---------------------------------------------------------------
export async function mesAnnonces() {
  const { data, error } = await supabase.rpc("mes_annonces");
  if (error) throw error;
  return data ?? [];
}

// --- Messagerie avec la scolarité (migration 139) ---------------------------
// Un étudiant a un seul dossier, donc un seul fil : aucun identifiant à
// passer, donc rien à falsifier. `_eleve_courant()` résout le reste.
export async function maConversation() {
  const { data, error } = await supabase.rpc("ma_conversation");
  if (error) throw error;
  return data ?? [];
}
export async function envoyerMessage(contenu) {
  const { error } = await supabase.rpc("etudiant_envoyer", { p_contenu: contenu });
  if (error) throw error;
}
export async function mesMessagesNonLus() {
  const { data, error } = await supabase.rpc("mes_messages_non_lus_etudiant");
  if (error) throw error;
  return Number(data) || 0;
}

// --- Notifications ----------------------------------------------------------
// Lecture directe : la policy `destinataire_id = auth.uid()` (mig. 013) suffit,
// aucune RPC n'est nécessaire. Seule l'ÉMISSION manquait (mig. 130).
export async function mesNotifications(limite = 50) {
  const { data: u } = await supabase.auth.getUser();
  if (!u?.user?.id) return [];
  const { data, error } = await supabase.from("notifications")
    .select("id, titre, message, lu, created_at")
    .eq("destinataire_id", u.user.id)
    .order("created_at", { ascending: false }).limit(limite);
  if (error) throw error;
  return data ?? [];
}
export async function marquerNotificationsLues(ids = []) {
  if (!ids.length) return;
  const { error } = await supabase.from("notifications").update({ lu: true }).in("id", ids);
  if (error) throw error;
}
