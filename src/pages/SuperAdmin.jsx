import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contextes/AuthContext.jsx";
import { entrerEcole } from "@/lib/pilotage.js";
import Logo from "@/composants/Logo.jsx";
import { Bouton, Champ, Carte, Alerte, Modale, Onglets } from "@/composants/ui.jsx";
import { HYPOTHESES_DEFAUT, calculerGrille, calculerGrilleOffres, offresCatalogue, simulerEchelle, totalFixes, getHypotheses, setHypotheses, appliquerOffres } from "@/lib/tarification.js";
import { FORMULES } from "@/lib/formules.js";
import * as api from "@/lib/superadmin.js";
import { MODULES } from "@/lib/modules.js";
import { useToast, useConfirm } from "@/composants/Feedback.jsx";
import * as encartsApi from "@/lib/encarts.js";
import * as espaceApi from "@/lib/espaceEcole.js";

const TONS = {
  actif: "bg-emerald-500/10 text-emerald-700",
  essai: "bg-or-500/15 text-or-600",
  suspendu: "bg-rose-500/10 text-rose-700",
  expire: "bg-navy-900/10 text-navy-900/60",
  annule: "bg-navy-900/10 text-navy-900/50",
};

export default function SuperAdmin() {
  const { profil, deconnexion, rafraichirProfil } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [ecoles, setEcoles] = useState([]);
  const [plans, setPlans] = useState([]);
  const [erreur, setErreur] = useState("");
  const [edit, setEdit] = useState(null);
  const [onglet, setOnglet] = useState("ecoles");

  const recharger = useCallback(async () => {
    setErreur("");
    try {
      const [ec, pl] = await Promise.all([api.getEcoles(), api.getPlans()]);
      setEcoles(ec); setPlans(pl);
    } catch (e) { setErreur(e.message); }
  }, []);

  useEffect(() => { recharger(); }, [recharger]);

  // Entrer dans le contexte d'une école (super_admin) pour la gérer (RH, paie…).
  const entrer = async (id) => {
    try { await entrerEcole(id); await rafraichirProfil?.(); navigate("/"); }
    catch (e) { toast.erreur(e.message || "Accès à l'école impossible."); }
  };

  const wrap = async (fn, msg) => {
    try { await fn(); await recharger(); if (msg) toast.succes(msg); return true; }
    catch (e) { toast.erreur(e.message || "Une erreur est survenue."); return false; }
  };

  const totalEleves = ecoles.reduce((s, e) => s + Number(e.effectif || 0), 0);
  const totalPersonnel = ecoles.reduce((s, e) => s + Number(e.nb_personnel || 0), 0);
  const totalParents = ecoles.reduce((s, e) => s + Number(e.nb_parents || 0), 0);
  const actives = ecoles.filter((e) => e.statut === "actif").length;
  const nf = new Intl.NumberFormat("fr-FR");
  const jours = (d) => (d ? Math.floor((Date.now() - new Date(d)) / 86400000) : null);
  const activesRecent = ecoles.filter((e) => jours(e.derniere_activite) !== null && jours(e.derniere_activite) <= 30).length;
  const fmtActivite = (d) => {
    const j = jours(d);
    if (j === null) return "jamais";
    if (j === 0) return "aujourd'hui";
    if (j === 1) return "hier";
    return `il y a ${j} j`;
  };

  return (
    <div className="min-h-dscreen bg-creme">
      <header className="flex items-center justify-between border-b border-navy-900/10 bg-navy-900 px-6 py-4 text-creme">
        <div className="flex items-center gap-3">
          <Logo size={36} className="text-or-500" />
          <span className="font-display text-lg font-bold">GesSchool · <span className="text-or-500">Super-admin</span></span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/" className="text-creme/70 hover:text-creme">← Mon école</Link>
          <span className="hidden text-creme/60 sm:inline">{profil ? `${profil.prenom} ${profil.nom}` : ""}</span>
          <button onClick={deconnexion} className="rounded-lg border border-creme/20 px-3 py-1.5 text-xs text-creme/80 hover:bg-navy-800">Déconnexion</button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <Alerte ton="erreur">{erreur}</Alerte>

        <Onglets actif={onglet} onChange={setOnglet}
          items={[["ecoles", "Écoles clientes"], ["tarification", "💰 Tarification"], ["encarts", "📣 Encarts de connexion"]]} />

        {onglet === "tarification" ? (
          <Tarification nbEcolesReel={ecoles.length} onErreur={setErreur} />
        ) : onglet === "encarts" ? (
          <Encarts />
        ) : (
        <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <Kpi label="Écoles clientes" valeur={String(ecoles.length)} />
          <Kpi label="Abonnements actifs" valeur={String(actives)} ton="vert" />
          <Kpi label="Actives (30 j)" valeur={String(activesRecent)} ton="vert" />
          <Kpi label="Élèves (toutes écoles)" valeur={nf.format(totalEleves)} />
          <Kpi label="Comptes (personnel + parents)" valeur={nf.format(totalPersonnel + totalParents)} />
        </div>

        <Carte className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-navy-900/[0.03] text-navy-900/50">
              <tr>
                <th className="px-5 py-3 font-medium">École</th>
                <th className="px-5 py-3 font-medium">Élèves</th>
                <th className="px-5 py-3 font-medium">Personnel</th>
                <th className="px-5 py-3 font-medium">Parents</th>
                <th className="px-5 py-3 font-medium">Activité</th>
                <th className="px-5 py-3 font-medium">Plan</th>
                <th className="px-5 py-3 font-medium">Statut</th>
                <th className="px-5 py-3 font-medium">Échéance</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {ecoles.map((e) => (
                <tr key={e.ecole_id} className="border-t border-navy-900/5">
                  <td className="px-5 py-3 font-medium text-navy-900">{e.nom} <span className="text-xs text-navy-900/40">{e.sigle}</span></td>
                  <td className="px-5 py-3 font-mono text-navy-900/70">{e.effectif}</td>
                  <td className="px-5 py-3 text-navy-900/70">
                    <span className="font-mono">{e.nb_personnel ?? "—"}</span>
                    {e.nb_enseignants > 0 && <span className="ml-1 text-xs text-navy-900/40">· {e.nb_enseignants} ens.</span>}
                  </td>
                  <td className="px-5 py-3 font-mono text-navy-900/70">{e.nb_parents ?? "—"}</td>
                  <td className="px-5 py-3 text-xs">
                    <span className={jours(e.derniere_activite) !== null && jours(e.derniere_activite) <= 30 ? "text-emerald-700" : "text-navy-900/40"}>
                      {fmtActivite(e.derniere_activite)}
                    </span>
                  </td>
                  <td className="px-5 py-3">{e.plan_libelle || <span className="text-navy-900/30">—</span>}</td>
                  <td className="px-5 py-3">
                    {e.statut
                      ? <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TONS[e.statut] || TONS.expire}`}>{e.statut}</span>
                      : <span className="text-xs text-navy-900/30">aucun</span>}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs">{e.fin || "—"}</td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <button onClick={() => entrer(e.id)} className="text-xs font-medium text-emerald-700 hover:text-emerald-800">entrer</button>
                    <span className="mx-1.5 text-navy-900/20">·</span>
                    <button onClick={() => setEdit(e)} className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-creme hover:bg-navy-700">Gérer</button>
                  </td>
                </tr>
              ))}
              {ecoles.length === 0 && (
                <tr><td colSpan={9} className="px-5 py-8 text-center text-sm text-navy-900/40">Aucune école.</td></tr>
              )}
            </tbody>
          </table>
        </Carte>
        </div>
        )}
      </div>

      <ModaleEcole
        ecole={edit} plans={plans} onFermer={() => setEdit(null)}
        onAbonnement={(planId, statut, fin) => wrap(async () => { await api.definirAbonnement(edit.ecole_id, planId, statut, fin); setEdit(null); }, "Abonnement mis à jour.")}
        onModules={(mods) => wrap(async () => { await api.definirModules(edit.ecole_id, mods); setEdit(null); }, "Modules mis à jour.")}
        onDemonstration={(demo) => wrap(async () => { await api.marquerDemonstration(edit.ecole_id, demo); setEdit(null); },
          demo ? "École classée en démonstration." : "École reclassée en établissement réel.")}
      />
    </div>
  );
}

// Encarts partenaires de l'écran de connexion (migration 215). Réservés aux
// partenaires de l'éducation (choix du promoteur, 28/10/2026) ; ils
// alternent avec le conseil du mois, toutes les 7 secondes.
const ETATS_ENCART = {
  en_cours: ["En ligne", "bg-emerald-500/10 text-emerald-700"],
  a_venir: ["À venir", "bg-or-500/15 text-or-600"],
  termine: ["Terminé", "bg-navy-900/10 text-navy-900/60"],
  desactive: ["Désactivé", "bg-navy-900/10 text-navy-900/50"],
};
const aujourdhui = () => new Date().toISOString().slice(0, 10);
const NOUVEL_ENCART = () => ({ partenaire: "", message: "", lien: "", logo_url: "", debut: aujourdhui(), fin: "", actif: true, ordre: 0 });

function Encarts() {
  const toast = useToast();
  const confirmer = useConfirm();
  const [liste, setListe] = useState([]);
  const [edit, setEdit] = useState(null);
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const recharger = useCallback(async () => {
    setErreur("");
    try { setListe(await encartsApi.getEncarts()); }
    catch (e) { setErreur(e.message); }
  }, []);
  useEffect(() => { recharger(); }, [recharger]);

  async function enregistrer(e) {
    e.preventDefault();
    try {
      await encartsApi.enregistrerEncart(edit);
      setEdit(null); await recharger(); toast.succes("Encart enregistré.");
    } catch (err) { toast.erreur(err.message || "Enregistrement impossible."); }
  }
  async function supprimer(x) {
    if (!(await confirmer(`Supprimer l'encart de « ${x.partenaire} » ?`))) return;
    try { await encartsApi.supprimerEncart(x.id); await recharger(); toast.succes("Encart supprimé."); }
    catch (err) { toast.erreur(err.message); }
  }
  async function logo(file) {
    if (!file) return;
    setEnvoi(true);
    try { const url = await encartsApi.televerserLogoPartenaire(file); setEdit((x) => ({ ...x, logo_url: url })); }
    catch (err) { toast.erreur(err.message || "Envoi du logo impossible."); }
    finally { setEnvoi(false); }
  }
  const fmt = (d) => (d ? new Date(`${d}T00:00`).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "");

  return (
    <div className="space-y-4">
      <Alerte ton="erreur">{erreur}</Alerte>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-2xl text-sm text-navy-900/60">
          Sous la carte de connexion, pour toutes les écoles. Les partenaires en ligne alternent avec le
          conseil du mois, toutes les 7 secondes. Réservé aux partenaires de l&apos;éducation.
        </p>
        <Bouton onClick={() => setEdit(NOUVEL_ENCART())}>+ Nouvel encart</Bouton>
      </div>

      <Carte className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-navy-900/[0.03] text-navy-900/50">
            <tr>
              <th className="px-5 py-3 font-medium">Partenaire</th>
              <th className="px-5 py-3 font-medium">Message</th>
              <th className="px-5 py-3 font-medium">Période</th>
              <th className="px-5 py-3 font-medium">État</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {liste.map((x) => {
              const [lib, ton] = ETATS_ENCART[encartsApi.etatEncart(x, aujourdhui())];
              return (
                <tr key={x.id} className="border-t border-navy-900/5 align-top">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2 font-medium text-navy-900">
                      {x.logo_url && <img src={x.logo_url} alt="" className="h-7 w-7 rounded object-contain" />}
                      {x.partenaire}
                    </div>
                  </td>
                  <td className="max-w-md px-5 py-3 text-navy-900/70">{x.message}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-xs text-navy-900/60">
                    {fmt(x.debut)} → {x.fin ? fmt(x.fin) : "sans fin"}
                  </td>
                  <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${ton}`}>{lib}</span></td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <button onClick={() => setEdit({ ...x, lien: x.lien || "", logo_url: x.logo_url || "", fin: x.fin || "" })}
                      className="text-xs font-medium text-navy-700 hover:text-or-500">modifier</button>
                    <span className="mx-1.5 text-navy-900/20">·</span>
                    <button onClick={() => supprimer(x)} className="text-xs font-medium text-rose-700 hover:text-rose-800">supprimer</button>
                  </td>
                </tr>
              );
            })}
            {liste.length === 0 && (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-sm text-navy-900/40">
                Aucun encart : l&apos;écran de connexion affiche le conseil du mois seul.
              </td></tr>
            )}
          </tbody>
        </table>
      </Carte>

      <Modale ouvert={!!edit} onFermer={() => setEdit(null)} titre={edit?.id ? "Modifier l'encart" : "Nouvel encart"}>
        {edit && (
          <form onSubmit={enregistrer} className="space-y-4">
            <Champ label="Partenaire" required maxLength={80} value={edit.partenaire}
              onChange={(e) => setEdit({ ...edit, partenaire: e.target.value })} placeholder="Librairie du Plateau" />
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-navy-900/70">Message ({edit.message.length}/180)</span>
              <textarea required maxLength={180} rows={3} value={edit.message}
                onChange={(e) => setEdit({ ...edit, message: e.target.value })}
                placeholder="Livres au programme : -10 % pour les familles GesSchool."
                className="w-full rounded-xl border border-navy-900/15 bg-white px-4 py-2.5 text-sm text-navy-900 outline-none focus:border-or-500" />
            </label>
            <Champ label="Lien « En savoir plus » (facultatif, https://…)" type="url" pattern="https://.*"
              value={edit.lien} onChange={(e) => setEdit({ ...edit, lien: e.target.value })} placeholder="https://" />
            <div className="flex items-center gap-3">
              {edit.logo_url
                ? <img src={edit.logo_url} alt="" className="h-12 w-12 rounded-lg border border-navy-900/10 bg-white object-contain p-0.5" />
                : <span className="grid h-12 w-12 place-items-center rounded-lg border border-dashed border-navy-900/20 text-xs text-navy-900/40">logo</span>}
              <label className="cursor-pointer text-sm font-medium text-navy-700 hover:text-or-600">
                {envoi ? "Envoi…" : edit.logo_url ? "Changer le logo" : "Ajouter un logo (facultatif)"}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
                  onChange={(e) => logo(e.target.files?.[0])} />
              </label>
              {edit.logo_url && (
                <button type="button" onClick={() => setEdit({ ...edit, logo_url: "" })} className="text-xs text-rose-700">retirer</button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Champ label="Du" type="date" required value={edit.debut} onChange={(e) => setEdit({ ...edit, debut: e.target.value })} />
              <Champ label="Au (facultatif)" type="date" min={edit.debut} value={edit.fin} onChange={(e) => setEdit({ ...edit, fin: e.target.value })} />
            </div>
            <label className="flex items-center gap-2 text-sm text-navy-900/80">
              <input type="checkbox" checked={edit.actif} onChange={(e) => setEdit({ ...edit, actif: e.target.checked })} />
              Actif (décocher pour le suspendre sans le supprimer)
            </label>

            <div>
              <p className="mb-1.5 text-xs font-medium text-navy-900/60">Aperçu</p>
              <div className="rounded-2xl bg-navy-900 p-3">
                <div className="flex items-center gap-3 rounded-2xl bg-creme px-4 py-3">
                  {edit.logo_url && <img src={edit.logo_url} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-navy-900/10 bg-white object-contain p-0.5" />}
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-or-600">Partenaire · {edit.partenaire || "…"}</p>
                    <p className="mt-0.5 text-sm text-navy-900/80">
                      {edit.message || "Votre message"}
                      {edit.lien && <span className="font-semibold text-navy-700"> En savoir plus ›</span>}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Bouton type="button" variante="fantome" onClick={() => setEdit(null)}>Annuler</Bouton>
              <Bouton type="submit" disabled={envoi}>Enregistrer</Bouton>
            </div>
          </form>
        )}
      </Modale>
    </div>
  );
}

// Simulateur de tarification : construit les offres à partir des coûts réels.
// Aucun prix n'est deviné — tout découle des hypothèses saisies ici.
function Tarification({ nbEcolesReel, onErreur }) {
  const toast = useToast();
  const [h, setH] = useState(HYPOTHESES_DEFAUT);
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [reduction, setReduction] = useState(0.5); // offre Fondateur : réduction testée

  useEffect(() => {
    getHypotheses().then(setH).catch((e) => onErreur(e.message)).finally(() => setChargement(false));
  }, [onErreur]);

  const grille = calculerGrille(h);
  const offres = calculerGrilleOffres(h);
  const catalogue = offresCatalogue();
  const F = totalFixes(h);
  const echelle = simulerEchelle(h, "p400", [Number(h.nActuel) || 5, 10, 20, 50, Number(h.nCible) || 100]
    .filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b));
  const aAuj = echelle.find((r) => r.N === (Number(h.nActuel) || 5));
  const aCible = echelle.find((r) => r.N === (Number(h.nCible) || 100));
  const synthese = aAuj && aCible
    ? `Aujourd'hui à ${aAuj.N} école(s), il te faut au minimum ${fmtX(aAuj.plancherAnnuel)} XOF/an par école pour ne rien perdre ; à ${aCible.N} écoles, ${fmtX(aCible.plancherAnnuel)} XOF/an suffisent. L'écart, c'est ton salaire qui se dilue sur plus d'écoles.`
    : "";
  // Offre Fondateur : Premium (tout) ≤400 réduit, confronté aux planchers.
  const offreRef = offres.find((o) => o.code === "tout_p400");
  const prixReduitAnnuel = (offreRef?.prixAnnuel || 0) * (1 - reduction);
  // Plancher absolu = coût variable seul (indépendant de N) : en dessous, jamais
  // rentable, quel que soit le nombre d'écoles.
  const palier400 = (h.paliers || []).find((p) => p.code === "p400");
  const coutVarAnnuel = palier400
    ? 12 * ((Number(palier400.supportHeures) || 0) * (Number(h.tauxHoraire) || 0) + (Number(palier400.infra) || 0) + ((Number(palier400.onboardingHeures) || 0) * (Number(h.tauxHoraire) || 0)) / 12)
    : 0;
  const fondateur = {
    prixReduitAnnuel,
    okAuj: aAuj ? prixReduitAnnuel >= aAuj.plancherAnnuel : false,
    okCible: aCible ? prixReduitAnnuel >= aCible.plancherAnnuel : false,
    okJamais: prixReduitAnnuel >= coutVarAnnuel, // au moins au-dessus du variable
    coutVarAnnuel,
  };

  const majFixe = (k, v) => setH((s) => ({ ...s, fixes: { ...s.fixes, [k]: Number(v) || 0 } }));
  const maj = (k, v) => setH((s) => ({ ...s, [k]: v }));
  const majPalier = (i, k, v) =>
    setH((s) => ({ ...s, paliers: s.paliers.map((p, j) => (j === i ? { ...p, [k]: Number(v) || 0 } : p)) }));
  const majMult = (id, v) =>
    setH((s) => ({ ...s, multiplicateurs: { ...s.multiplicateurs, [id]: Number(v) || 0 } }));
  const offre = (f, p) => offres.find((o) => o.formule === f && o.palier === p);

  const enregistrer = async () => {
    setEnvoi(true);
    try { await setHypotheses(h); toast.succes("Hypothèses enregistrées."); }
    catch (e) { toast.erreur(e.message); }
    finally { setEnvoi(false); }
  };
  const genererOffres = async () => {
    setEnvoi(true);
    try { await appliquerOffres(catalogue); toast.succes(`${catalogue.length} offres publiées dans le catalogue.`); }
    catch (e) { toast.erreur(e.message); }
    finally { setEnvoi(false); }
  };

  if (chargement) return <Carte className="p-8 text-sm text-navy-900/50">Chargement…</Carte>;

  return (
    <div className="space-y-5">
      <Carte className="p-6">
        <h3 className="font-display text-lg font-semibold text-navy-900">Pourquoi pas « par élève »</h3>
        <p className="mt-1 text-sm text-navy-900/60">
          Facturer au prorata de l'effectif revient à indexer le prix sur une variable qui ne
          pilote pas tes coûts : une école de plus ne coûte presque rien en serveur. Ton coût
          dominant est le <b>temps humain</b> (onboarding + support). Le palier d'effectif sert
          d'approximation de cette charge — d'où un forfait, prévisible pour le client.
        </p>
        <p className="mt-2 font-mono text-xs text-navy-900/45">
          Prix = ( Fixes / N + Variable + Onboarding / 12 ) ÷ (1 − marge)
        </p>
      </Carte>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Carte className="p-6">
          <h3 className="mb-3 font-display text-base font-semibold text-navy-900">Coûts fixes mensuels</h3>
          <div className="space-y-2">
            {[["supabase", "Supabase (Pro, sauvegardes)"], ["domaine", "Domaine + DNS"],
              ["email", "E-mail transactionnel"], ["outils", "Outils (IA, design, supervision)"]].map(([k, lib]) => (
              <label key={k} className="flex items-center justify-between gap-3">
                <span className="text-sm text-navy-900/70">{lib}</span>
                <input type="number" value={h.fixes[k] ?? 0} onChange={(e) => majFixe(k, e.target.value)}
                  className="w-32 rounded-lg border border-navy-900/15 px-3 py-1.5 text-right font-mono text-sm outline-none focus:border-or-500" />
              </label>
            ))}
          </div>
          <label className="mt-3 flex items-center justify-between gap-3 border-t border-navy-900/10 pt-3">
            <span className="text-sm font-medium text-navy-900/80">Salaire fondateur / mois
              <span className="block text-[11px] font-normal text-navy-900/40">rémunère conception + maintenance</span></span>
            <input type="number" value={h.salaireFondateur ?? 0} onChange={(e) => maj("salaireFondateur", Number(e.target.value) || 0)}
              className="w-32 rounded-lg border border-navy-900/15 px-3 py-1.5 text-right font-mono text-sm outline-none focus:border-or-500" />
          </label>
          <p className="mt-3 border-t border-navy-900/10 pt-2 text-right text-sm">
            Fixes totaux <b className="font-mono text-navy-900">{fmtX(F + (Number(h.salaireFondateur) || 0))} XOF</b> / mois
          </p>
        </Carte>

        <Carte className="p-6">
          <h3 className="mb-3 font-display text-base font-semibold text-navy-900">Pilotage</h3>
          <div className="space-y-3">
            <Curseur label="Marge visée" valeur={h.margeVisee} min={0} max={0.9} pas={0.05}
              affichage={`${Math.round(h.margeVisee * 100)} %`} onChange={(v) => maj("margeVisee", v)} />
            <label className="flex items-center justify-between gap-3">
              <span className="text-sm text-navy-900/70">Taux horaire (XOF/h)</span>
              <input type="number" value={h.tauxHoraire} onChange={(e) => maj("tauxHoraire", Number(e.target.value) || 0)}
                className="w-32 rounded-lg border border-navy-900/15 px-3 py-1.5 text-right font-mono text-sm outline-none focus:border-or-500" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs text-navy-900/60">Écoles aujourd'hui <span className="text-navy-900/35">(réel : {nbEcolesReel})</span></span>
                <input type="number" min="1" value={h.nActuel ?? 5} onChange={(e) => maj("nActuel", Number(e.target.value) || 1)}
                  className="w-full rounded-lg border border-navy-900/15 px-3 py-1.5 text-right font-mono text-sm outline-none focus:border-or-500" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-navy-900/60">Objectif d'écoles</span>
                <input type="number" min="1" value={h.nCible ?? 100} onChange={(e) => maj("nCible", Number(e.target.value) || 1)}
                  className="w-full rounded-lg border border-navy-900/15 px-3 py-1.5 text-right font-mono text-sm outline-none focus:border-or-500" />
              </label>
            </div>
            <label className="flex items-center justify-between gap-3">
              <span className="text-sm text-navy-900/70">Écoles pour le calcul des offres</span>
              <input type="number" min="1" value={h.nbEcoles} onChange={(e) => maj("nbEcoles", Number(e.target.value) || 1)}
                className="w-32 rounded-lg border border-navy-900/15 px-3 py-1.5 text-right font-mono text-sm outline-none focus:border-or-500" />
            </label>
          </div>
          <p className="mt-3 text-xs text-navy-900/45">
            Ton salaire est un coût fixe : à 5 écoles il pèse lourd par école, à 100 il se dilue.
            C'est pourquoi le prix plancher chute avec l'échelle (tableau ci-dessous).
          </p>
        </Carte>
      </div>

      {/* Prix plancher selon l'échelle — répond à « quel prix minimum ? » */}
      <Carte className="overflow-hidden">
        <div className="border-b border-navy-900/10 px-5 py-3 text-sm font-medium text-navy-900/70">
          💡 Prix plancher par école selon ton échelle (palier ≤ 400 élèves)
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-navy-900/[0.03] text-navy-900/50">
            <tr>
              <th className="px-4 py-2.5 font-medium">Écoles</th>
              <th className="px-4 py-2.5 text-right font-medium">Élèves</th>
              <th className="px-4 py-2.5 text-right font-medium">Coût/école /mois</th>
              <th className="px-4 py-2.5 text-right font-medium">🔴 Plancher /an (marge 0)</th>
              <th className="px-4 py-2.5 text-right font-medium">🟢 Recommandé /an</th>
            </tr>
          </thead>
          <tbody>
            {echelle.map((r) => {
              const surligne = r.N === Number(h.nActuel) || r.N === Number(h.nCible);
              return (
                <tr key={r.N} className={`border-t border-navy-900/5 ${surligne ? "bg-or-500/10 font-medium" : ""}`}>
                  <td className="px-4 py-2.5 text-navy-900">
                    {r.N}
                    {r.N === Number(h.nActuel) && <span className="ml-2 rounded bg-navy-900/10 px-1.5 py-0.5 text-[10px]">aujourd'hui</span>}
                    {r.N === Number(h.nCible) && <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-700">objectif</span>}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-navy-900/60">{fmtX(r.eleves)}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-navy-900/60">{fmtX(r.coutParEcoleMois)}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-rose-700">{fmtX(r.plancherAnnuel)}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-emerald-700">{fmtX(r.prixRecommandeAnnuel)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="border-t border-navy-900/10 px-5 py-3 text-xs text-navy-900/55">
          {synthese}
        </p>
      </Carte>

      <Carte className="overflow-hidden">
        <div className="border-b border-navy-900/10 px-5 py-3 text-sm font-medium text-navy-900/70">
          1️⃣ Prix plancher par palier (coût + marge)
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-navy-900/[0.03] text-navy-900/50">
            <tr>
              <th className="px-4 py-2.5 font-medium">Palier</th>
              <th className="px-4 py-2.5 font-medium">Max élèves</th>
              <th className="px-4 py-2.5 font-medium">Support (h/mois)</th>
              <th className="px-4 py-2.5 font-medium">Onboarding (h)</th>
              <th className="px-4 py-2.5 text-right font-medium">Coût de revient</th>
              <th className="px-4 py-2.5 text-right font-medium">Prix / mois</th>
              <th className="px-4 py-2.5 text-right font-medium">Prix / an</th>
              <th className="px-4 py-2.5 text-right font-medium">Seuil</th>
            </tr>
          </thead>
          <tbody>
            {grille.map((l, i) => (
              <tr key={l.code} className="border-t border-navy-900/5">
                <td className="px-4 py-2.5 font-medium text-navy-900">{l.libelle}</td>
                <td className="px-4 py-2.5">
                  <input type="number" value={l.maxEleves} onChange={(e) => majPalier(i, "maxEleves", e.target.value)}
                    className="w-20 rounded-lg border border-navy-900/15 px-2 py-1 text-right font-mono text-xs outline-none focus:border-or-500" />
                </td>
                <td className="px-4 py-2.5">
                  <input type="number" step="0.5" value={l.supportHeures} onChange={(e) => majPalier(i, "supportHeures", e.target.value)}
                    className="w-20 rounded-lg border border-navy-900/15 px-2 py-1 text-right font-mono text-xs outline-none focus:border-or-500" />
                </td>
                <td className="px-4 py-2.5">
                  <input type="number" value={l.onboardingHeures} onChange={(e) => majPalier(i, "onboardingHeures", e.target.value)}
                    className="w-20 rounded-lg border border-navy-900/15 px-2 py-1 text-right font-mono text-xs outline-none focus:border-or-500" />
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-navy-900/60">{fmtX(l.coutRevient)}</td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold text-navy-900">{fmtX(l.prixMensuel)}</td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold text-or-600">{fmtX(l.prixAnnuel)}</td>
                <td className="px-4 py-2.5 text-right font-mono text-navy-900/50">
                  {l.seuilEcoles ? `${l.seuilEcoles} écoles` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-navy-900/10 px-5 py-3 text-xs text-navy-900/45">
          <b>Seuil</b> = nombre d'écoles sur ce palier nécessaire pour couvrir tes frais fixes.
        </p>
      </Carte>

      {/* 2) Multiplicateurs de valeur par formule */}
      <Carte className="p-6">
        <h3 className="mb-1 font-display text-base font-semibold text-navy-900">2️⃣ Premium par formule</h3>
        <p className="mb-4 text-xs text-navy-900/45">
          Les modules ne coûtent quasi rien à la marge : monter en gamme se paie sans coûter.
          Ce multiplicateur applique le premium au prix plancher.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {FORMULES.map((f) => (
            <div key={f.id} className="rounded-xl border border-navy-900/10 p-3">
              <p className="font-display text-sm font-semibold text-navy-900">{f.libelle}</p>
              <p className="mb-2 text-[11px] text-navy-900/45">{f.accroche}</p>
              <label className="flex items-center gap-2">
                <span className="text-xs text-navy-900/50">×</span>
                <input type="number" step="0.05" min="1" value={h.multiplicateurs?.[f.id] ?? 1}
                  onChange={(e) => majMult(f.id, e.target.value)}
                  className="w-20 rounded-lg border border-navy-900/15 px-2 py-1 text-right font-mono text-sm outline-none focus:border-or-500" />
              </label>
              <p className="mt-2 flex flex-wrap gap-1">
                {f.ajoute.map((m) => (
                  <span key={m} className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-700">+{m}</span>
                ))}
              </p>
            </div>
          ))}
        </div>
      </Carte>

      {/* 3) Catalogue commercial : prix FIXES par formule (≤ 800) + Campus */}
      <Carte className="overflow-hidden">
        <div className="border-b border-navy-900/10 px-5 py-3 text-sm font-medium text-navy-900/70">
          3️⃣ Catalogue commercial — prix fixes par formule (≤ 800 élèves)
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-navy-900/[0.03] text-navy-900/50">
            <tr>
              <th className="px-4 py-2.5 font-medium">Offre</th>
              <th className="px-4 py-2.5 font-medium">Modules</th>
              <th className="px-4 py-2.5 text-right font-medium">Prix / an</th>
              <th className="px-4 py-2.5 text-right font-medium">Marge à {aCible?.N} écoles</th>
            </tr>
          </thead>
          <tbody>
            {catalogue.map((o) => {
              const cout = aCible?.plancherAnnuel || 0; // coût/école à l'objectif (indépendant de la formule)
              const marge = o.devis ? null : o.prixAnnuel - cout;
              return (
                <tr key={o.code} className="border-t border-navy-900/5">
                  <td className="px-4 py-2.5 font-medium text-navy-900">{o.libelle}</td>
                  <td className="px-4 py-2.5 text-xs text-navy-900/50">{o.modules.length} modules</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-or-600">
                    {o.devis ? "sur devis" : `${fmtX(o.prixAnnuel)}`}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs">
                    {marge === null ? "—" : (
                      <span className={marge >= 0 ? "text-emerald-700" : "text-rose-700"}>
                        {marge >= 0 ? "+" : ""}{fmtX(marge)}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="border-t border-navy-900/10 px-5 py-3 text-xs text-navy-900/45">
          Prix fixes quelle que soit la taille jusqu'à 800 élèves ; au-delà, Campus sur devis.
          Marge estimée à ton objectif de {aCible?.N} écoles (coût/école {fmtX(aCible?.plancherAnnuel)}).
          « Publier les offres » crée ces {catalogue.length} lignes (modules débloqués à l'affectation).
        </p>
      </Carte>

      {/* 4) Offre Fondateur : Premium réduit pour les premiers clients */}
      <Carte className="p-6">
        <h3 className="mb-1 font-display text-base font-semibold text-navy-900">4️⃣ Offre Fondateur (premiers clients)</h3>
        <p className="mb-4 text-xs text-navy-900/45">
          Un prix Premium (≤ 400 élèves) réduit et bloqué à vie pour tes premiers clients.
          On vérifie qu'il reste au-dessus de tes planchers.
        </p>

        <div className="mb-4 max-w-sm">
          <Curseur label="Réduction offerte" valeur={reduction} min={0} max={0.9} pas={0.05}
            affichage={`−${Math.round(reduction * 100)} %`} onChange={setReduction} />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-navy-900/10 p-4">
            <p className="text-xs text-navy-900/50">Premium ≤ 400 — prix normal</p>
            <p className="font-mono text-lg font-semibold text-navy-900/70 line-through">{fmtX(offreRef?.prixAnnuel)} </p>
            <p className="text-xs text-navy-900/50">Prix Fondateur / an</p>
            <p className="font-mono text-2xl font-bold text-or-600">{fmtX(fondateur.prixReduitAnnuel)}</p>
          </div>
          <div className="space-y-2">
            <Verdict ok={fondateur.okJamais}
              texte={fondateur.okJamais ? "Couvre le coût variable par école" : "Sous le coût variable : perte à chaque école, quel que soit le nombre"} />
            <Verdict ok={fondateur.okCible}
              texte={fondateur.okCible
                ? `Rentable une fois à ${aCible?.N} écoles (plancher ${fmtX(aCible?.plancherAnnuel)})`
                : `Encore déficitaire même à ${aCible?.N} écoles (plancher ${fmtX(aCible?.plancherAnnuel)})`} />
            <Verdict ok={fondateur.okAuj}
              texte={fondateur.okAuj
                ? `Déjà rentable dès aujourd'hui (${aAuj?.N} écoles)`
                : `Déficitaire aujourd'hui (${aAuj?.N} écoles, plancher ${fmtX(aAuj?.plancherAnnuel)}) — investissement d'acquisition assumé`} />
          </div>
        </div>
        <p className="mt-3 text-xs text-navy-900/45">
          {fondateur.okCible && !fondateur.okAuj
            ? "👍 Bon compromis : tu investis au départ, l'offre devient rentable à l'échelle."
            : !fondateur.okJamais
              ? "🚫 Réduction trop forte : ce prix ne couvre jamais tes coûts, même à grande échelle."
              : fondateur.okAuj
                ? "✅ Prix prudent : rentable dès maintenant (peu d'effet 'cadeau')."
                : ""}
        </p>
      </Carte>

      <div className="flex flex-wrap justify-end gap-2">
        <Bouton variante="fantome" onClick={() => setH(HYPOTHESES_DEFAUT)}>Réinitialiser</Bouton>
        <Bouton variante="fantome" onClick={enregistrer} disabled={envoi}>Enregistrer les hypothèses</Bouton>
        <Bouton variante="or" onClick={genererOffres} disabled={envoi}>Publier les offres</Bouton>
      </div>
    </div>
  );
}

function Verdict({ ok, texte }) {
  return (
    <div className={`flex items-start gap-2 rounded-lg px-3 py-2 text-xs ${ok ? "bg-emerald-500/10 text-emerald-700" : "bg-rose-500/10 text-rose-700"}`}>
      <span className="mt-0.5">{ok ? "✅" : "⚠️"}</span>
      <span>{texte}</span>
    </div>
  );
}

const modulesDeFormuleCount = (f) => {
  let n = 0;
  for (const x of FORMULES) { n += x.ajoute.length; if (x.id === f.id) break; }
  return n;
};

function Curseur({ label, valeur, min, max, pas, affichage, onChange }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between text-sm text-navy-900/70">
        {label} <b className="font-mono text-navy-900">{affichage}</b>
      </span>
      <input type="range" min={min} max={max} step={pas} value={valeur}
        onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-or-500" />
    </label>
  );
}

const fmtX = (n) => new Intl.NumberFormat("fr-FR").format(Math.round(Number(n) || 0));

function Kpi({ label, valeur, ton }) {
  const tons = { navy: "text-navy-900", vert: "text-emerald-700" };
  return (
    <Carte className="p-5">
      <p className="text-sm text-navy-900/50">{label}</p>
      <p className={`mt-2 font-display text-2xl font-bold ${tons[ton] || tons.navy}`}>{valeur}</p>
    </Carte>
  );
}

// Espace propre à l'école (mig. 246) : son adresse <x>.gesprosn.org, le nom
// sous l'icône, et l'icône carrée fabriquée à partir du logo.
function EspaceEcole({ ecoleId }) {
  const toast = useToast();
  const [f, setF] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    let vivant = true;
    setF(null);
    espaceApi.espaceDeLEcole(ecoleId).then((d) => vivant && setF({
      sous_domaine: d.sous_domaine || "", nom_espace: d.nom_espace || "", icone_url: d.icone_url || "",
      logo_url: d.logo_url || "", nom: d.nom, sigle: d.sigle,
    })).catch((e) => vivant && toast.erreur(e.message));
    return () => { vivant = false; };
  }, [ecoleId, toast]);

  if (!f) return null;
  const maj = (k, v) => setF((x) => ({ ...x, [k]: v }));

  async function icone(source) {
    if (!source) return;
    setEnvoi(true);
    try {
      const blob = await espaceApi.fabriquerIcone(source);
      maj("icone_url", await espaceApi.televerserIcone(ecoleId, blob));
    } catch (e) { toast.erreur(e.message || "Icône impossible."); }
    finally { setEnvoi(false); }
  }

  async function enregistrer() {
    try {
      await espaceApi.definirEspace(ecoleId, f);
      toast.succes(f.sous_domaine ? `Espace enregistré : ${f.sous_domaine}.${espaceApi.DOMAINE}` : "Espace retiré.");
    } catch (e) { toast.erreur(e.message || "Enregistrement impossible."); }
  }

  return (
    <div className="border-t border-navy-900/10 pt-4">
      <p className="mb-2 text-sm font-medium text-navy-900/70">Espace de l&apos;école (adresse propre)</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs text-navy-900/50">Adresse</span>
          <div className="flex items-center rounded-lg border border-navy-900/15 bg-white focus-within:border-or-500">
            <input value={f.sous_domaine} onChange={(e) => maj("sous_domaine", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              placeholder="tuttank" className="w-full min-w-0 rounded-l-lg bg-transparent px-3 py-2.5 text-sm outline-none" />
            <span className="shrink-0 pr-3 text-sm text-navy-900/45">.{espaceApi.DOMAINE}</span>
          </div>
        </label>
        <Champ label="Nom affiché (sous l'icône)" value={f.nom_espace} onChange={(e) => maj("nom_espace", e.target.value)}
          placeholder={f.sigle || f.nom} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {f.icone_url
          ? <img src={f.icone_url} alt="Icône de l'appli" className="h-16 w-16 rounded-2xl border border-navy-900/10 shadow-sm" />
          : <span className="grid h-16 w-16 place-items-center rounded-2xl border border-dashed border-navy-900/20 text-[11px] text-navy-900/40">icône</span>}
        <div className="flex flex-col items-start gap-1 text-sm">
          {f.logo_url && (
            <button type="button" disabled={envoi} onClick={() => icone(f.logo_url)} className="font-medium text-navy-700 hover:text-or-600 disabled:opacity-50">
              {envoi ? "Fabrication…" : "Fabriquer l'icône à partir du logo de l'école"}
            </button>
          )}
          <label className="cursor-pointer text-navy-900/60 hover:text-or-600">
            Ou choisir une autre image (carrée, 512 px ou plus)
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => icone(e.target.files?.[0])} />
          </label>
        </div>
      </div>
      <p className="mt-2 text-xs text-navy-900/45">
        Ensuite : ajouter l&apos;adresse au site Netlify (Domain management) et une entrée CNAME dans Cloudflare
        (« DNS only »). Pour essayer avant : gesschool.{espaceApi.DOMAINE}/?espace={f.sous_domaine || "adresse"}
      </p>
      <div className="mt-2 flex justify-end">
        <Bouton variante="fantome" onClick={enregistrer} disabled={envoi}>Enregistrer l&apos;espace</Bouton>
      </div>
    </div>
  );
}

function ModaleEcole({ ecole, plans, onFermer, onAbonnement, onModules, onDemonstration }) {
  const [planId, setPlanId] = useState("");
  const [statut, setStatut] = useState("actif");
  const [fin, setFin] = useState("");
  const [mods, setMods] = useState(new Set());
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    if (!ecole) return;
    const p = plans.find((x) => x.code === ecole.plan_code);
    setPlanId(p?.id || plans[0]?.id || "");
    setStatut(ecole.statut || "actif");
    setFin(ecole.fin || "");
    setMods(new Set(ecole.modules || MODULES.map((m) => m.id)));
    setDemo(!!ecole.demonstration);
  }, [ecole, plans]);

  if (!ecole) return null;
  const toggle = (id) => setMods((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <Modale ouvert={!!ecole} onFermer={onFermer} titre={ecole.nom} large>
      <div className="space-y-5">
        {/* Abonnement */}
        <div>
          <p className="mb-2 text-sm font-medium text-navy-900/70">Abonnement</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs text-navy-900/50">Plan</span>
              <select value={planId} onChange={(e) => setPlanId(e.target.value)}
                className="w-full rounded-lg border border-navy-900/15 bg-white px-3 py-2.5 text-sm outline-none focus:border-or-500">
                {plans.map((p) => <option key={p.id} value={p.id}>{p.libelle}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs text-navy-900/50">Statut</span>
              <select value={statut} onChange={(e) => setStatut(e.target.value)}
                className="w-full rounded-lg border border-navy-900/15 bg-white px-3 py-2.5 text-sm outline-none focus:border-or-500">
                {api.STATUTS_ABO.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <Champ label="Échéance" type="date" value={fin} onChange={(e) => setFin(e.target.value)} />
          </div>
          <p className="mt-2 text-xs text-navy-900/40">Appliquer un plan active automatiquement ses modules.</p>
          <div className="mt-2 flex justify-end">
            <Bouton onClick={() => onAbonnement(planId, statut, fin)}>Appliquer le plan</Bouton>
          </div>
        </div>

        {/* Classement démonstration */}
        <div className="border-t border-navy-900/10 pt-4">
          <p className="mb-2 text-sm font-medium text-navy-900/70">Nature de l&apos;établissement</p>
          <label className="flex items-start justify-between gap-3 rounded-xl border border-navy-900/10 px-3 py-2.5 text-sm">
            <span>
              École de <b>démonstration</b>
              <span className="mt-0.5 block text-xs text-navy-900/45">
                Reste gérable normalement, mais sort des totaux consolidés du Pilotage de son
                promoteur : ses montants sont fictifs et écraseraient les vrais. Si le compte n&apos;a
                que des démos, la page se replie sur elles et l&apos;annonce.
              </span>
            </span>
            <input type="checkbox" className="mt-1 shrink-0" checked={demo} onChange={(e) => setDemo(e.target.checked)} />
          </label>
          <div className="mt-2 flex justify-end">
            <Bouton variante="fantome" onClick={() => onDemonstration(demo)}>Enregistrer la nature</Bouton>
          </div>
        </div>

        <EspaceEcole ecoleId={ecole.ecole_id} />

        {/* Modules (override fin) */}
        <div className="border-t border-navy-900/10 pt-4">
          <p className="mb-2 text-sm font-medium text-navy-900/70">Modules (ajustement fin)</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {MODULES.map((m) => (
              <label key={m.id} className="flex items-center justify-between rounded-lg border border-navy-900/10 px-3 py-2 text-sm">
                <span>{m.label}</span>
                <input type="checkbox" checked={mods.has(m.id)} onChange={() => toggle(m.id)} />
              </label>
            ))}
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <Bouton variante="fantome" onClick={onFermer}>Fermer</Bouton>
            <Bouton variante="or" onClick={() => onModules([...mods])}>Enregistrer les modules</Bouton>
          </div>
        </div>
      </div>
    </Modale>
  );
}
