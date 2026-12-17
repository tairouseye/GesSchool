// GesSchool — fonctions pures du relais d'espace (netlify/edge-functions/espace.js).
// Hors du dossier edge-functions : chaque fichier de ce dossier serait pris
// pour une fonction. Testées par test/espace-ecole.test.mjs.

const DOMAINE = "gesprosn.org";
const RESERVES = new Set(["gesschool", "www", "app", "api", "demo", "admin", "mail", "site"]);
const FORMAT = /^[a-z0-9]([a-z0-9-]{0,28}[a-z0-9])?$/;

export function sousDomaine(hote) {
  const h = String(hote || "").toLowerCase().replace(/\.$/, "");
  if (!h.endsWith(`.${DOMAINE}`)) return null;
  const sd = h.slice(0, -(DOMAINE.length + 1));
  return sd.includes(".") || RESERVES.has(sd) || !FORMAT.test(sd) ? null : sd;
}

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function modifierManifeste(man, m) {
  return {
    ...man,
    name: `${m.nom} — espace parents`,
    short_name: m.nom,
    description: `L'espace parents de ${m.nom}`,
    background_color: "#ffffff",
    icons: [
      { src: "/espace-icone.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/espace-icone.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

export function modifierPage(html, m) {
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(m.nom)} — espace parents</title>`)
    .replace(/(<link rel="icon"[^>]*href=")[^"]*/, "$1/espace-icone.png")
    .replace(/(<link rel="apple-touch-icon"[^>]*href=")[^"]*/, "$1/espace-icone.png")
    .replace("</head>", `<meta name="apple-mobile-web-app-title" content="${esc(m.nom)}" />\n<style>#gs-splash{display:none!important}</style>\n</head>`);
}
