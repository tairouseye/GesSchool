// Lot 2 (mig. 246) : un espace par école, reconnu par l'adresse
// (tuttank.gesprosn.org). Même règle dans l'appli, le relais Netlify et la base.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chargerLib } from "./bundle.helper.mjs";
import { sousDomaine, modifierManifeste, modifierPage } from "../netlify/lib/espace-outils.js";

const E = await chargerLib("espaceecole", ['export { sousDomaineDeHote, espaceDemande } from "@/lib/espaceEcole.js";']);
const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const MIG = lire("supabase/migrations/246_espace_ecole.sql");

const CAS = [
  ["tuttank.gesprosn.org", "tuttank"],
  ["TutTank.GesProSN.org.", "tuttank"],
  ["ecole-2.gesprosn.org", "ecole-2"],
  ["gesschool.gesprosn.org", null],   // le site GesSchool lui-même
  ["www.gesprosn.org", null],
  ["gesprosn.org", null],
  ["a.b.gesprosn.org", null],
  ["localhost", null],
  ["tuttank.gesprosn.org.pirate.com", null],
  ["-x.gesprosn.org", null],
];

test("l'école est reconnue par l'adresse, pareil dans l'appli et dans le relais Netlify", () => {
  for (const [hote, attendu] of CAS) {
    assert.equal(E.sousDomaineDeHote(hote), attendu, hote);
    assert.equal(sousDomaine(hote), attendu, hote);
  }
});

test("les adresses réservées sont les mêmes partout (appli, relais, base)", () => {
  for (const r of ["gesschool", "www", "app", "api", "demo", "admin", "mail", "site"]) {
    assert.equal(E.sousDomaineDeHote(`${r}.gesprosn.org`), null);
    assert.ok(MIG.includes(`'${r}'`), r);
  }
});

test("?espace= pour essayer sans DNS : valeur, retrait, valeur refusée", () => {
  assert.equal(E.espaceDemande("?espace=tuttank"), "tuttank");
  assert.equal(E.espaceDemande("?espace=TutTank"), "tuttank");
  assert.equal(E.espaceDemande("?espace="), "");
  assert.equal(E.espaceDemande("?espace=gesschool"), "");
  assert.equal(E.espaceDemande("?espace=<script>"), "");
  assert.equal(E.espaceDemande(""), undefined);
});

test("manifeste : nom et icône de l'école, le reste de GesSchool conservé", () => {
  const man = modifierManifeste({ name: "GesSchool", start_url: ".", display: "standalone", icons: [] }, { nom: "Tut'Tank" });
  assert.equal(man.short_name, "Tut'Tank");
  assert.equal(man.name, "Tut'Tank — espace parents");
  assert.equal(man.start_url, ".");
  assert.equal(man.display, "standalone");
  assert.ok(man.icons.every((i) => i.src === "/espace-icone.png" && i.sizes === "512x512"));
});

test("page d'entrée : titre et icônes de l'école, sans écran GesSchool, nom échappé", () => {
  const html = '<head><link rel="icon" type="image/png" href="./gesschool-192.png" />'
    + '<link rel="apple-touch-icon" href="./gesschool-180.png" /><title>GesSchool — Gestion scolaire</title></head>';
  const out = modifierPage(html, { nom: 'A&B "<École>"' });
  assert.ok(out.includes("<title>A&amp;B &quot;&lt;École&gt;&quot; — espace parents</title>"));
  assert.ok(!out.includes("gesschool-192.png") && !out.includes("gesschool-180.png"));
  assert.ok(out.includes("#gs-splash{display:none!important}"));
  assert.ok(!out.includes("<École>"));
});

test("base : la marque publique ne rend que nom, logo, icône et couleurs", () => {
  const fn = MIG.slice(MIG.indexOf("function public.marque_espace"), MIG.indexOf("$fn$;"));
  for (const k of ["sous_domaine", "nom", "logo_url", "icone_url", "couleur_primaire", "couleur_secondaire"]) assert.ok(fn.includes(`'${k}'`), k);
  assert.equal((fn.match(/'[a-z_]+',/g) || []).length, 6);
  assert.match(MIG, /grant execute on function public\.marque_espace\(text\) to anon, authenticated/);
  assert.match(MIG, /admin_definir_espace[\s\S]*est_super_admin\(\)/);
});
