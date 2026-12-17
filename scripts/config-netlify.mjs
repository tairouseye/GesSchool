// Écrit netlify/lib/config.js à la compilation Netlify : l'adresse
// Supabase et la clé PUBLIQUE anon (les mêmes que l'appli, .env.production).
// Le fichier produit n'est pas dans git.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const env = {};
if (existsSync(".env.production")) {
  for (const l of readFileSync(".env.production", "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(l);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const url = process.env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL;
const cle = process.env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
if (!url || !cle) {
  console.error("config-netlify : VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY introuvables.");
  process.exit(1);
}
writeFileSync("netlify/lib/config.js",
  `// Généré par scripts/config-netlify.mjs — ne pas modifier, pas dans git.\n`
  + `export const SUPABASE_URL = ${JSON.stringify(url.replace(/\/$/, ""))};\n`
  + `export const SUPABASE_ANON_KEY = ${JSON.stringify(cle)};\n`);
console.log("config-netlify : netlify/lib/config.js écrit.");
