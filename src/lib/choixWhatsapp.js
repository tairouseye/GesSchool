import { supabase } from "@/lib/supabase.js";

// GesSchool — questionnaire WhatsApp des parents (migration 244, demande de
// Tut'Tank du 16/12/2026). Le parent coche ce qu'il souhaite recevoir de
// l'école sur WhatsApp ; l'école voit les réponses. C'est une ENQUÊTE : rien
// n'est envoyé automatiquement.

//  Même liste, même ordre que `_whatsapp_sujets_valides()` (mig. 244).
export const SUJETS_WHATSAPP = [
  ["annonces", "Annonces de l'école"],
  ["absences", "Absences et retards"],
  ["notes", "Relevé de notes disponible"],
  ["paiements", "Paiements et rappels"],
  ["cantine", "Menu de la cantine"],
  ["emploi", "Changement d'emploi du temps"],
  ["evenements", "Sorties et événements"],
];
const LIBELLES = Object.fromEntries(SUJETS_WHATSAPP);
export const libelleSujet = (cle) => LIBELLES[cle] || cle;

// --- Le parent ---
export async function monChoixWhatsApp() {
  const { data, error } = await supabase.rpc("mon_choix_whatsapp");
  if (error) throw error;
  return data || null;
}

export async function enregistrerChoixWhatsApp({ numero, sujets, autre }) {
  const { error } = await supabase.rpc("enregistrer_choix_whatsapp", {
    p_numero: numero || null, p_sujets: sujets || [], p_autre: autre || null,
  });
  if (error) throw error;
}

// --- L'école ---
export async function choixWhatsAppEcole() {
  const { data, error } = await supabase.rpc("choix_whatsapp_ecole");
  if (error) throw error;
  return data ?? [];
}

//  Résumé pour l'école : combien de parents ont répondu, et combien par
//  sujet (du plus demandé au moins demandé ; un sujet que personne ne veut
//  reste dans la liste, à 0).
export function resumeChoix(lignes) {
  const reponses = (lignes || []).filter((l) => l.repondu_le);
  const parSujet = SUJETS_WHATSAPP.map(([cle, libelle]) => ({
    cle, libelle, nombre: reponses.filter((l) => (l.sujets || []).includes(cle)).length,
  })).sort((a, b) => b.nombre - a.nombre);
  return { total: (lignes || []).length, repondu: reponses.length, parSujet };
}
