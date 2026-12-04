// Étape 2, lot 2.6 (01/12/2026) : les moyennes se calculent dans la base
// (migration 237). Le calcul lui-même s'éprouve en base (essai_237.sql) ; ici,
// on vérifie que la règle ÉCRITE est bien celle de l'application d'avant, et
// que les garde-fous sont en place.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const MIG = readFileSync(new URL("../supabase/migrations/237_moyennes_calculees_en_base.sql", import.meta.url), "utf8");
const SRC = readFileSync(new URL("../src/lib/bulletins.js", import.meta.url), "utf8");
const bloc = (debut, fin) => MIG.slice(MIG.indexOf(debut), fin ? MIG.indexOf(fin) : undefined);
const CALCUL = bloc("function public._calcul_bulletins(", "function public.calculer_bulletins(");

test("la règle de calcul est celle d'avant : élèves, évaluations, barème, coefficients", () => {
  assert.match(CALCUL, /i\.statut in \('inscrit', 'reinscrit'\)/);            // décision du 30/11
  assert.match(CALCUL, /v\.actif is true/);                                     // archivées hors moyenne (mig. 160)
  assert.match(CALCUL, /coalesce\(nullif\(v\.bareme, 0\), 20\)/);              // barème 0 ou vide = 20
  assert.match(CALCUL, /coalesce\(nullif\(v\.coefficient, 0\), 1\)/);          // coef 0 ou vide = 1
  assert.match(CALCUL, /n\.valeur \/ ev\.bareme \* 20 \* ev\.coef/);             // ramenée sur 20, pondérée
  assert.match(CALCUL, /n\.valeur is not null and not coalesce\(n\.absent, false\)/); // absent ou vide : ignoré
  assert.match(CALCUL, /cm\.serie_id = v_cl\.serie_id/);                         // grille de la série…
  assert.match(CALCUL, /cm\.niveau_id = v_cl\.niveau_id/);                       // …sinon du niveau
  assert.match(CALCUL, /from affectations a/);                                   // repli : l'affectation
});

test("🔴 rang ex aequo 1, 2, 2, 4 sur la moyenne arrondie ; sans moyenne, pas de rang", () => {
  assert.match(CALCUL, /rank\(\) over \(order by gen\.moy desc nulls last\)/);
  assert.match(CALCUL, /case when gen\.moy is null then null else rank\(\)/);
  assert.match(CALCUL, /count\(\*\) over \(partition by gen\.moy\) > 1/);
  //  La moyenne est arrondie AVANT le classement, comme à l'écran.
  assert.match(CALCUL, /round\(v_facteur \* sum\(lg\.moy \* lg\.coef\)/);
});

test("mention et barème d'affichage : les réglages de l'école, sinon les défauts", () => {
  assert.match(MIG, /'Très Bien'/);
  assert.match(MIG, /'insuffisant', 'Insuffisant'/);
  assert.match(MIG, /p\.cle = 'notation'/);
  assert.match(CALCUL, /\/ 20;/);
});

test("le calcul n'est ouvert qu'à qui a droit aux bulletins de la classe", () => {
  const f = bloc("function public.calculer_bulletins(", "function public.enregistrer_bulletins(");
  assert.match(f, /a_acces\('p_toutes_classes'\)/);
  assert.match(f, /a_acces\('notes_bulletins'\) and enseigne_classe\(p_classe\)/);
  assert.match(f, /classes_autorisees\(\)/);
  assert.match(MIG, /revoke execute on function public\._calcul_bulletins\(uuid, uuid\) from public, anon, authenticated;/);
});

test("🔴 l'enregistrement recalcule : les résultats envoyés par l'écran sont ignorés", () => {
  const f = bloc("function public.enregistrer_bulletins(", "function public._resultats_bulletin_calcules(");
  assert.match(f, /v_calc := calculer_bulletins\(p_classe, p_periode\)/);
  assert.match(f, /\(r->>'moyenne'\)::numeric, \(r->>'rang'\)::int, \(v_calc->>'effectif'\)::int, r->>'mention'/);
  assert.doesNotMatch(f, /x->>'moyenne'|x->>'rang'|x->>'mention'|x->>'effectif'/);
  assert.match(f, /security invoker/);
});

test("🔴 un résultat ne se saisit pas par l'API ; le laissez-passer ne vit qu'une transaction", () => {
  assert.match(MIG, /set_config\('gesschool\.bulletin_calcule', 'oui', true\)/);
  assert.match(MIG, /before insert or update on bulletins/);
  assert.match(MIG, /before insert or update or delete on bulletin_lignes/);
  assert.match(MIG, /current_user not in \('authenticated', 'anon'\)/);
  assert.match(MIG, /pg_trigger_depth\(\) > 1/);
});

test("l'application ne calcule plus elle-même : elle demande à la base", () => {
  assert.match(SRC, /supabase\.rpc\("calculer_bulletins"/);
  assert.doesNotMatch(SRC, /function classerResultats|function getCoefsMatiere/);
});
