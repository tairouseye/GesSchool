import { supabase } from "@/lib/supabase.js";

// GesSchool — couche « emploi du temps » (créneaux par classe).

export const JOURS = [
  [1, "Lundi"], [2, "Mardi"], [3, "Mercredi"],
  [4, "Jeudi"], [5, "Vendredi"], [6, "Samedi"],
];

// Ce qu'on affiche d'un créneau : l'activité (« Conjugaison ») quand elle est
// saisie, sinon la matière. La matière reste le domaine du bulletin (mig. 204).
export const intitule = (c) => c.activite || c.matieres?.libelle || "";

// Un groupe de classe est noté dans le champ salle (« G1 », « G2 ») : on le
// met devant l'activité plutôt que derrière, comme sur l'emploi du temps papier.
const GROUPE = /^G\d+$/i;

// Créneau de la base → case de <GrilleEmploi>. Un créneau SANS matière est un
// moment sans cours (accueil, récréation, repas) : il s'affiche en gris.
// `matiere`/`enseignant` à plat : c'est la forme que rend le RPC parent.
export function pourGrille(c, { parEnseignant = false } = {}) {
  const matiere = c.matieres?.libelle ?? c.matiere ?? "";
  const enseignant = c.enseignants ? `${c.enseignants.prenom} ${c.enseignants.nom}` : c.enseignant;
  const groupe = c.salle && GROUPE.test(c.salle) ? c.salle.toUpperCase() : "";
  const libelle = c.activite || matiere || "—";
  const base = { jour: c.jour, heure_debut: c.heure_debut, heure_fin: c.heure_fin, pause: !c.matiere_id && !matiere, couleur: matiere };
  if (parEnseignant) {
    return { ...base, titre: c.classes?.libelle || "—", sous: [groupe, libelle].filter(Boolean).join(" · "), detail: groupe ? "" : c.salle };
  }
  return {
    ...base,
    // La matière ne se répète pas dans chaque case : la couleur la porte, et
    // la légende sous la grille la nomme.
    titre: groupe ? `${groupe} · ${libelle}` : libelle,
    sous: "",
    detail: [enseignant, groupe ? "" : c.salle].filter(Boolean).join(" · "),
  };
}

export async function getCreneaux(ecoleId, classeId) {
  const { data, error } = await supabase
    .from("emplois_du_temps")
    .select("*, matieres(libelle), enseignants(prenom, nom)")
    .eq("ecole_id", ecoleId)
    .eq("classe_id", classeId)
    .order("jour")
    .order("heure_debut");
  if (error) throw error;
  return data ?? [];
}

// Emploi du temps d'un enseignant (toutes ses classes).
export async function getCreneauxEnseignant(ecoleId, enseignantId) {
  const { data, error } = await supabase
    .from("emplois_du_temps")
    .select("*, matieres(libelle), classes(libelle)")
    .eq("ecole_id", ecoleId)
    .eq("enseignant_id", enseignantId)
    .order("jour")
    .order("heure_debut");
  if (error) throw error;
  return data ?? [];
}

export async function creerCreneau(ecoleId, c) {
  const { data, error } = await supabase
    .from("emplois_du_temps")
    .insert({ ecole_id: ecoleId, ...c })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function supprimerCreneau(id) {
  const { error } = await supabase.from("emplois_du_temps").delete().eq("id", id);
  if (error) throw error;
}

// Modifier un créneau sur place (étape 3) : avant, il fallait le supprimer
// puis le recréer — six champs à ressaisir pour changer une salle.
export async function modifierCreneau(id, champs) {
  const { error } = await supabase.from("emplois_du_temps").update(champs).eq("id", id);
  if (error) throw error;
}

// ===================================================================
//  Génération automatique — configuration + application
// ===================================================================

// --- Grille horaire (créneaux type de la semaine, jour par jour) ---
export async function getGrille(ecoleId) {
  const { data, error } = await supabase
    .from("creneaux_horaires")
    .select("*")
    .eq("ecole_id", ecoleId)
    .order("jour").order("ordre");
  if (error) throw error;
  return data ?? [];
}

// Remplace la grille d'un ou plusieurs jours par la même liste, en UNE
// transaction (mig. 235). Avant : « effacer » puis « réinsérer » depuis le
// navigateur — une coupure entre les deux laissait un jour sans grille, et
// « copier sur les autres jours » faisait cinq allers-retours.
export function lignesGrille(lignes) {
  return (lignes ?? []).map((l) => ({ heure_debut: l.heure_debut, heure_fin: l.heure_fin, pause: !!l.pause }));
}

export async function sauverGrilleJours(ecoleId, jours, lignes) {
  const { data, error } = await supabase.rpc("remplacer_grille_horaire", {
    p_ecole: ecoleId, p_jours: jours, p_lignes: lignesGrille(lignes),
  });
  if (error) throw error;
  return data ?? [];
}

export async function sauverGrilleJour(ecoleId, jour, lignes) {
  return sauverGrilleJours(ecoleId, [jour], lignes);
}

// --- Salles ---
export async function getSalles(ecoleId) {
  const { data, error } = await supabase
    .from("salles").select("*").eq("ecole_id", ecoleId).order("nom");
  if (error) throw error;
  return data ?? [];
}
export async function creerSalle(ecoleId, nom, capacite) {
  const { data, error } = await supabase
    .from("salles").insert({ ecole_id: ecoleId, nom, capacite: capacite || null }).select().single();
  if (error) throw error;
  return data;
}
export async function supprimerSalle(id) {
  const { error } = await supabase.from("salles").delete().eq("id", id);
  if (error) throw error;
}

// --- Volumes horaires (séances/semaine par matière et par niveau) ---
export async function getVolumes(ecoleId) {
  const { data, error } = await supabase
    .from("volumes_horaires")
    .select("*")
    .eq("ecole_id", ecoleId);
  if (error) throw error;
  return data ?? [];
}
// Upsert (ou suppression si heures = 0) du volume d'une matière pour un niveau.
//
// ⚠️ EN MINUTES PAR SEMAINE depuis la mig. 238 (« 4 h 30 » = 270). Avant,
// `heures` comptait des CRÉNEAUX : 5 « heures » = 2 h 30 avec des créneaux
// de 30 min. `heures` reste écrit (arrondi) pour les anciennes versions.
export async function sauverVolume(ecoleId, niveauId, matiereId, minutesSemaine) {
  const m = Math.max(0, Math.round(Number(minutesSemaine) || 0));
  if (m === 0) {
    const { error } = await supabase.from("volumes_horaires")
      .delete().eq("ecole_id", ecoleId).eq("niveau_id", niveauId).eq("matiere_id", matiereId);
    if (error) throw error;
    return;
  }
  const { error } = await supabase.from("volumes_horaires").upsert(
    { ecole_id: ecoleId, niveau_id: niveauId, matiere_id: matiereId, minutes_semaine: m, heures: Math.max(1, Math.round(m / 60)) },
    { onConflict: "ecole_id,niveau_id,matiere_id" }
  );
  if (error) throw error;
}

// --- Affectations : map "classeId:matiereId" -> enseignant_id ---
export async function getAffectationMap(ecoleId, anneeId) {
  let q = supabase.from("affectations").select("classe_id, matiere_id, enseignant_id").eq("ecole_id", ecoleId);
  if (anneeId) q = q.eq("annee_id", anneeId);
  const { data, error } = await q;
  if (error) throw error;
  const map = {};
  for (const a of data ?? []) {
    // Une affectation « toutes matières » (migration 161) ne désigne pas une
    // matière à placer dans la grille : la clé serait « classe:null ».
    if (!a.matiere_id) continue;
    map[`${a.classe_id}:${a.matiere_id}`] = a.enseignant_id;
  }
  return map;
}

// --- Indisponibilités des enseignants ---
export async function getIndispos(ecoleId, enseignantId) {
  const { data, error } = await supabase
    .from("indisponibilites_enseignants")
    .select("*")
    .eq("ecole_id", ecoleId)
    .eq("enseignant_id", enseignantId);
  if (error) throw error;
  return data ?? [];
}
export async function ajouterIndispo(ecoleId, enseignantId, jour, heure_debut) {
  const { error } = await supabase.from("indisponibilites_enseignants")
    .insert({ ecole_id: ecoleId, enseignant_id: enseignantId, jour, heure_debut });
  if (error) throw error;
}
export async function retirerIndispo(id) {
  const { error } = await supabase.from("indisponibilites_enseignants").delete().eq("id", id);
  if (error) throw error;
}
// Toutes les indisponibilités de l'école (pour la génération).
export async function getToutesIndispos(ecoleId) {
  const { data, error } = await supabase
    .from("indisponibilites_enseignants")
    .select("enseignant_id, jour, heure_debut")
    .eq("ecole_id", ecoleId);
  if (error) throw error;
  return data ?? [];
}

// Tous les créneaux d'emploi du temps (pour respecter les conflits des
// classes NON régénérées lors d'une génération partielle).
export async function getTousEmplois(ecoleId) {
  const { data, error } = await supabase
    .from("emplois_du_temps")
    //  `heure_fin` : les conflits se lisent en PLAGES (étape 3), et la charge
    //  en minutes ; `id` pour ne pas se comparer à soi-même en modification.
    .select("id, classe_id, jour, heure_debut, heure_fin, matiere_id, activite, enseignant_id, salle, matieres(libelle)")
    .eq("ecole_id", ecoleId);
  if (error) throw error;
  return data ?? [];
}

// Applique une génération : remplace l'emploi du temps des classes
// concernées, en UNE transaction (mig. 235). Avant, l'effacement et
// l'insertion étaient deux appels : une coupure entre les deux laissait ces
// classes SANS emploi du temps, y compris ce qui avait été saisi à la main.
export function creneauxGeneration(creneaux) {
  return (creneaux ?? []).map((c) => ({
    classe_id: c.classe_id, jour: c.jour,
    heure_debut: c.heure_debut, heure_fin: c.heure_fin,
    matiere_id: c.matiere_id || null, enseignant_id: c.enseignant_id || null, salle: c.salle || null,
  }));
}

export async function appliquerGeneration(ecoleId, classeIds, creneaux) {
  const { data, error } = await supabase.rpc("appliquer_generation_edt", {
    p_ecole: ecoleId, p_classes: classeIds ?? [], p_creneaux: creneauxGeneration(creneaux),
  });
  if (error) throw error;
  return { inseres: Number(data) || 0 };
}

// --- Import d'un emploi du temps PDF (mig. 222) ---

// Ce que l'école a déjà rangé : activité → matière (« Conjugaison » → Langue
// et communication). Sert à proposer la matière d'une activité lue dans un PDF.
export async function getActivitesConnues(ecoleId) {
  const { data, error } = await supabase
    .from("emplois_du_temps")
    .select("activite, matiere_id")
    .eq("ecole_id", ecoleId)
    .not("activite", "is", null);
  if (error) throw error;
  return data ?? [];
}

// Affectations brutes de l'année (y compris « toutes matières », mig. 161).
export async function getAffectationsAnnee(ecoleId, anneeId) {
  let q = supabase.from("affectations").select("classe_id, matiere_id, enseignant_id").eq("ecole_id", ecoleId);
  if (anneeId) q = q.eq("annee_id", anneeId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

// Remplace tous les créneaux de la classe, en une transaction.
export async function remplacerEmploiClasse(classeId, creneaux) {
  const { data, error } = await supabase.rpc("remplacer_emploi_classe", { p_classe: classeId, p_creneaux: creneaux });
  if (error) throw error;
  return data;
}
