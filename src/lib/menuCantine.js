// GesSchool — menu de la cantine côté parent : semaine par semaine et repas
// du jour (migration 244, demande de Tut'Tank du 16/12/2026). Calculs purs,
// testés dans test/menu-whatsapp.test.mjs.

export const JOURS_MENU = [[1, "Lundi"], [2, "Mardi"], [3, "Mercredi"], [4, "Jeudi"], [5, "Vendredi"], [6, "Samedi"]];
const JOURS_COURTS = { 1: "Lun", 2: "Mar", 3: "Mer", 4: "Jeu", 5: "Ven", 6: "Sam", 7: "Dim" };
export const jourCourt = (j) => JOURS_COURTS[j] || "";

//  Date locale « AAAA-MM-JJ » (pas toISOString : en UTC, minuit peut glisser
//  d'un jour selon le fuseau du téléphone).
export function isoLocal(d) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
const depuisIso = (iso) => { const [a, m, j] = iso.split("-").map(Number); return new Date(a, m - 1, j); };

//  Le lundi de la semaine d'une date (le dimanche appartient à la semaine qui finit).
export function lundiDe(d = new Date()) {
  const x = typeof d === "string" ? depuisIso(d) : new Date(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return isoLocal(x);
}
export function decalerSemaine(lundiIso, n) {
  const x = depuisIso(lundiIso);
  x.setDate(x.getDate() + 7 * n);
  return isoLocal(x);
}
//  1 = lundi … 7 = dimanche (comme `isodow` en base).
export const jourIso = (d = new Date()) => ((new Date(d).getDay() + 6) % 7) + 1;

//  « Semaine du 14 décembre » (« … 2027 » si ce n'est pas l'année en cours).
export function libelleSemaine(lundiIso, aujourdhui = new Date()) {
  const x = depuisIso(lundiIso);
  const opts = { day: "numeric", month: "long" };
  if (x.getFullYear() !== new Date(aujourdhui).getFullYear()) opts.year = "numeric";
  return `Semaine du ${x.toLocaleDateString("fr-FR", opts)}`;
}

//  Les plats du jour dans le menu d'une semaine, ou null.
export function platsDuJour(menu, d = new Date()) {
  const j = jourIso(d);
  const ligne = (menu || []).find((m) => m.jour === j);
  return ligne?.plats?.trim() || null;
}

//  Les jours à afficher : du lundi au vendredi, plus le samedi s'il a un menu.
export function joursAffiches(menu) {
  const avecSamedi = (menu || []).some((m) => m.jour === 6 && m.plats?.trim());
  return JOURS_MENU.filter(([j]) => j <= 5 || (j === 6 && avecSamedi)).map(([j, libelle]) => ({
    jour: j, libelle, plats: (menu || []).find((m) => m.jour === j)?.plats?.trim() || null,
  }));
}
