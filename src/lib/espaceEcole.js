import { supabase } from "@/lib/supabase.js";

// GesSchool — un espace par école, reconnu par l'adresse (mig. 246).
//
// tuttank.gesprosn.org → « tuttank » → nom, logo, icône et couleurs de
// l'école (RPC publique `marque_espace`). gesschool.gesprosn.org, localhost
// ou toute autre adresse → GesSchool normal.
//
// Pour essayer sans DNS (poste de développement, gesschool.gesprosn.org) :
// ajouter `?espace=tuttank` à l'adresse, avant le « # ». Le choix tient
// pour l'onglet ; `?espace=` (vide) le retire.
//
// ⚠️ La biométrie (passkeys) est liée à gesschool.gesprosn.org
// (biometrie.js) : elle n'est pas proposée dans l'espace d'une école.

export const DOMAINE = "gesprosn.org";
const RESERVES = new Set(["gesschool", "www", "app", "api", "demo", "admin", "mail", "site"]);
const CLE_ESSAI = "gs_espace";
const CLE_CACHE = "gs_marque_espace";
const FORMAT = /^[a-z0-9]([a-z0-9-]{0,28}[a-z0-9])?$/;

/** Le sous-domaine d'école d'une adresse, ou null. Fonction pure. */
export function sousDomaineDeHote(hote) {
  const h = String(hote || "").toLowerCase().replace(/\.$/, "");
  if (!h.endsWith(`.${DOMAINE}`)) return null;
  const sd = h.slice(0, -(DOMAINE.length + 1));
  if (sd.includes(".") || RESERVES.has(sd) || !FORMAT.test(sd)) return null;
  return sd;
}

/** `?espace=…` de l'adresse : undefined = absent, "" = retirer. Fonction pure. */
export function espaceDemande(search) {
  const p = new URLSearchParams(search || "");
  if (!p.has("espace")) return undefined;
  const v = (p.get("espace") || "").trim().toLowerCase();
  return FORMAT.test(v) && !RESERVES.has(v) ? v : "";
}

function lire(stock, cle) { try { return stock.getItem(cle); } catch { return null; } }
function ecrire(stock, cle, v) { try { v == null ? stock.removeItem(cle) : stock.setItem(cle, v); } catch { /* stockage bloqué */ } }

/** Le sous-domaine de l'école pour cette page, ou null. */
export function sousDomaineCourant() {
  if (typeof window === "undefined") return null;
  const reel = sousDomaineDeHote(window.location.hostname);
  if (reel) return reel;
  const demande = espaceDemande(window.location.search);
  if (demande !== undefined) ecrire(sessionStorage, CLE_ESSAI, demande || null);
  return lire(sessionStorage, CLE_ESSAI) || null;
}

/** Dernière marque connue (affichage immédiat, même hors ligne). */
export function marqueEnCache(sd = sousDomaineCourant()) {
  if (!sd) return null;
  try {
    const m = JSON.parse(lire(localStorage, CLE_CACHE) || "null");
    return m?.sous_domaine === sd ? m : null;
  } catch { return null; }
}

let promesse = null;
/** La marque de l'école de cette adresse ({ nom, logo_url, icone_url, couleurs }) ou null. */
export function chargerMarqueEspace() {
  const sd = sousDomaineCourant();
  if (!sd) return Promise.resolve(null);
  if (!promesse) {
    promesse = supabase.rpc("marque_espace", { p_sous_domaine: sd }).then(({ data, error }) => {
      if (error) return marqueEnCache(sd);
      ecrire(localStorage, CLE_CACHE, data ? JSON.stringify(data) : null);
      return data || null;
    }, () => marqueEnCache(sd));
  }
  return promesse;
}

function lien(rel, href) {
  let l = document.querySelector(`link[rel="${rel}"]`);
  if (!l) { l = document.createElement("link"); l.rel = rel; document.head.appendChild(l); }
  l.href = href;
}

/** Titre, icônes de l'onglet et de l'iPhone aux couleurs de l'école. */
export function appliquerMarqueDocument(m) {
  if (!m || typeof document === "undefined") return;
  document.title = `${m.nom} — espace parents`;
  //  Même adresse que le site (fonction Netlify) : l'icône reste servie par
  //  l'école elle-même, et l'iPhone la reprend à l'ajout à l'écran d'accueil.
  const icone = sousDomaineDeHote(window.location.hostname) ? "/espace-icone.png" : (m.icone_url || m.logo_url);
  if (icone) { lien("icon", icone); lien("apple-touch-icon", icone); }
  let t = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (!t) { t = document.createElement("meta"); t.name = "apple-mobile-web-app-title"; document.head.appendChild(t); }
  t.content = m.nom;
}

// --- Console : l'icône carrée à partir du logo --------------------------------

/**
 * Icône PNG 512 × 512 : le logo entier, centré sur fond blanc, avec une
 * marge de sécurité (les téléphones découpent l'icône en rond ou en carré
 * arrondi : le logo doit tenir dans le cercle central).
 */
export async function fabriquerIcone(source, taille = 512, marge = 0.14) {
  const img = await new Promise((ok, ko) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => ok(i);
    i.onerror = () => ko(new Error("Logo illisible."));
    i.src = typeof source === "string" ? source : URL.createObjectURL(source);
  });
  const c = document.createElement("canvas");
  c.width = c.height = taille;
  const g = c.getContext("2d");
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, taille, taille);
  const place = taille * (1 - 2 * marge);
  const r = Math.min(place / img.naturalWidth, place / img.naturalHeight);
  const w = img.naturalWidth * r, h = img.naturalHeight * r;
  g.imageSmoothingQuality = "high";
  g.drawImage(img, (taille - w) / 2, (taille - h) / 2, w, h);
  return await new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("Icône impossible."))), "image/png"));
}

export async function televerserIcone(ecoleId, blob) {
  const chemin = `${ecoleId}/espace-icone-${Date.now()}.png`;
  const { error } = await supabase.storage.from("ecoles").upload(chemin, blob, { upsert: true, contentType: "image/png" });
  if (error) throw error;
  return supabase.storage.from("ecoles").getPublicUrl(chemin).data.publicUrl;
}

export async function espaceDeLEcole(ecoleId) {
  const { data, error } = await supabase.rpc("admin_espace_ecole", { p_ecole: ecoleId });
  if (error) throw error;
  return data;
}

export async function definirEspace(ecoleId, { sous_domaine, nom_espace, icone_url }) {
  const { error } = await supabase.rpc("admin_definir_espace", {
    p_ecole: ecoleId, p_sous_domaine: sous_domaine || null, p_nom_espace: nom_espace || null, p_icone_url: icone_url || null,
  });
  if (error) throw error;
}
