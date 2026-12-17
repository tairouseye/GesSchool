// Mig. 245 (16/12/2026, demande de Tut'Tank) : un résumé pour les parents
// dans le programme du mois, le détail officiel restant à un geste.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const MIG = lire("supabase/migrations/245_resume_programme.sql");
const ECRAN = lire("src/pages/ParentEnfant.jsx");

test("la base rend le résumé de chaque domaine, sans rien changer d'autre", () => {
  assert.match(MIG, /add column if not exists resume text/);
  assert.match(MIG, /'domaine', d\.domaine, 'resume', d\.resume, 'lignes', d\.lignes/);
  //  Toujours gardée par l'enfant du parent, comme en 214.
  assert.match(MIG, /if not coalesce\(public\._parent_possede\(p_eleve\), false\) then raise exception/);
  assert.match(MIG, /\(p\.sous_niveau_id is null or p\.sous_niveau_id = v_sn\)/);
  assert.doesNotMatch(MIG, /to anon/);
});

test("le parent lit le résumé d'abord, le détail officiel replié", () => {
  assert.match(ECRAN, /\{d\.resume\}/);
  assert.match(ECRAN, /Voir le détail officiel/);
  //  Avec des résumés, rien n'est déplié d'office.
  assert.match(ECRAN, /some\(\(x\) => x\.resume\) \? -1 : 0/);
  //  Un domaine avec résumé reste affiché même sans ligne cette semaine.
  assert.match(ECRAN, /d\.lignes\.length > 0 \|\| d\.resume/);
});
