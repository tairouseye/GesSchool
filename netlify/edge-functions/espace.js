// GesSchool — l'espace d'une école, servi selon l'adresse (mig. 246).
//
// Une seule appli pour toutes les écoles. Sur tuttank.gesprosn.org, ce petit
// relais change trois choses avant qu'elles n'arrivent au téléphone :
//   • /manifest.webmanifest : nom et icône de l'école (Android, « Installer ») ;
//   • /espace-icone.png     : l'icône carrée de l'école, servie par le site ;
//   • / (index.html)        : titre, icônes de l'onglet et de l'iPhone, sans
//                             l'écran d'ouverture GesSchool.
// Sur gesschool.gesprosn.org (ou une adresse inconnue), rien ne change.
//
// La marque vient de la RPC publique `marque_espace` (nom, logo, icône,
// couleurs : rien de privé). netlify/lib/config.js est écrit à la compilation par
// scripts/config-netlify.mjs (adresse Supabase + clé publique anon).
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../lib/config.js";
import { sousDomaine, modifierManifeste, modifierPage } from "../lib/espace-outils.js";

const DUREE_CACHE = 5 * 60 * 1000;
const cache = new Map();

async function marque(sd) {
  const c = cache.get(sd);
  if (c && Date.now() - c.t < DUREE_CACHE) return c.m;
  let m = null;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/marque_espace`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_sous_domaine: sd }),
    });
    if (r.ok) m = await r.json();
  } catch { /* Supabase injoignable : page GesSchool normale */ }
  cache.set(sd, { t: Date.now(), m });
  return m;
}

export default async (request, context) => {
  const url = new URL(request.url);
  const sd = sousDomaine(url.hostname);
  if (!sd) return;
  const m = await marque(sd);
  if (!m) return;

  if (url.pathname === "/espace-icone.png") {
    const source = m.icone_url || m.logo_url;
    //  Seulement une image du stockage Supabase de GesSchool.
    if (!source || !source.startsWith(`${SUPABASE_URL}/storage/`)) return new Response("", { status: 404 });
    const r = await fetch(source);
    if (!r.ok) return new Response("", { status: 404 });
    return new Response(r.body, {
      headers: { "content-type": r.headers.get("content-type") || "image/png", "cache-control": "public, max-age=3600" },
    });
  }

  const res = await context.next();
  if (url.pathname === "/manifest.webmanifest") {
    if (!res.ok) return res;
    return new Response(JSON.stringify(modifierManifeste(await res.json(), m)), {
      headers: { "content-type": "application/manifest+json", "cache-control": "no-cache" },
    });
  }
  if (!(res.headers.get("content-type") || "").includes("text/html")) return res;
  const entetes = new Headers(res.headers);
  entetes.delete("content-length");
  entetes.delete("etag");
  return new Response(modifierPage(await res.text(), m), { status: res.status, headers: entetes });
};

export const config = { path: ["/", "/index.html", "/manifest.webmanifest", "/espace-icone.png"] };
