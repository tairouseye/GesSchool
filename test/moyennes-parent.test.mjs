// Lot 3 de l'audit « parent pressé » (20/12/2026, mig. 249).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lire = (f) => readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const sansCommentaires = (s) => s.replace(/--.*$/gm, "");
const MIG = sansCommentaires(lire("supabase/migrations/249_moyennes_parent.sql"));
const corps = (sql, nom) => { const i = sql.indexOf(`function public.${nom}(`); return sql.slice(i, sql.indexOf("end $fn$;", i)); };

test("🔴 lire la moyenne ne marque jamais le bulletin « consulté »", () => {
  const m = corps(MIG, "enfant_moyennes");
  assert.match(m, /_parent_possede\(p_eleve\)/);
  assert.match(m, /_acces_notes_autorise\(p_eleve\)/);
  assert.match(m, /b\.statut = 'publie'/);
  assert.doesNotMatch(m, /\bupdate\b|consulte_le|enfant_bulletins/);
});

test("rang masqué par l'école : absent des deux fonctions du parent", () => {
  for (const nom of ["enfant_moyennes", "enfant_bulletins"]) {
    assert.match(corps(MIG, nom), /afficher_rang', 'true'\) <> 'false' then b\.rang end/, nom);
    assert.doesNotMatch(corps(MIG, nom), /,\s*b\.rang,/, nom);
  }
});

test("enfant_bulletins : le corps de la 239, seul le rang change", () => {
  const net = (s) => s.replace(/\s+/g, " ").trim();
  const avant = net(corps(sansCommentaires(lire("supabase/migrations/239_fin_annee.sql")), "enfant_bulletins"));
  const apres = net(corps(MIG, "enfant_bulletins")).replace("case when coalesce(nt.valeur->>'afficher_rang', 'true') <> 'false' then b.rang end", "b.rang");
  assert.equal(apres, avant);
});

test("page Notes : moyenne officielle en tête, jamais calculée à l'écran", () => {
  const E = lire("src/pages/ParentEnfant.jsx");
  assert.match(E, /<MoyenneOfficielle m=\{derniere\}/);
  assert.match(E, /Moyenne générale : à la sortie du bulletin/);
});
