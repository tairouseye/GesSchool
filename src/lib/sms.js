import { supabase } from "@/lib/supabase.js";

// GesSchool — SMS automatiques aux parents (étape 7 de l'audit, P2-14,
// mig. 243). PRÉPARÉS SANS FOURNISSEUR : la base range chaque SMS dans une
// file (`sms_envois`) ; rien ne part tant qu'un fournisseur n'est pas branché.

export const DEFAUT_SMS = { actif: false, absence: true, relance: true, bulletin: true, signature: "" };

export const EVENEMENTS_SMS = [
  ["absence", "Absence à l'appel", "Quand l'enfant est marqué absent (pas pour un retard)."],
  ["relance", "Relance d'impayé", "Quand une relance part, aux responsables du paiement."],
  ["bulletin", "Bulletin publié", "Quand le bulletin de l'enfant est publié."],
];

export const STATUTS_SMS = {
  en_attente: "En attente d'un fournisseur",
  envoye: "Envoyé",
  echec: "Échec",
  annule: "Annulé (absence corrigée ou relance annulée)",
};

/** Un SMS = 160 caractères (sans Unicode). Rend le nombre de SMS facturés. */
export const nbSms = (texte) => {
  const n = String(texte ?? "").length;
  return n <= 160 ? 1 : Math.ceil(n / 153);
};

export async function getSmsConfig(ecoleId) {
  const { data, error } = await supabase.from("parametres").select("valeur")
    .eq("ecole_id", ecoleId).eq("cle", "sms").maybeSingle();
  if (error) throw error;
  return { ...DEFAUT_SMS, ...(data?.valeur || {}) };
}

export async function setSmsConfig(ecoleId, cfg) {
  const { error } = await supabase.from("parametres")
    .upsert({ ecole_id: ecoleId, cle: "sms", valeur: cfg }, { onConflict: "ecole_id,cle" });
  if (error) throw error;
}

/** Les derniers SMS préparés, et le nombre du mois en cours. */
export async function getSmsRecents(ecoleId, limite = 30) {
  const debutMois = new Date(); debutMois.setDate(1); debutMois.setHours(0, 0, 0, 0);
  const [liste, mois] = await Promise.all([
    supabase.from("sms_envois").select("id, telephone, message, evenement, statut, cree_le, eleves(prenom, nom)")
      .eq("ecole_id", ecoleId).order("cree_le", { ascending: false }).limit(limite),
    supabase.from("sms_envois").select("id", { count: "exact", head: true })
      .eq("ecole_id", ecoleId).neq("statut", "annule").gte("cree_le", debutMois.toISOString()),
  ]);
  if (liste.error) throw liste.error;
  return { liste: liste.data ?? [], ceMois: mois.count ?? 0 };
}

/** Le parent : reçoit-il les SMS de l'école ? (true par défaut) */
export async function monChoixSms() {
  const { data, error } = await supabase.rpc("mon_choix_sms");
  if (error) throw error;
  return data !== false;
}

export async function choisirSms(recevoir) {
  const { error } = await supabase.rpc("choisir_sms", { p_recevoir: !!recevoir });
  if (error) throw error;
}
