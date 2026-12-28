import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { periodeDeReference } from "@/lib/dashboard.js";
import { isoJour } from "@/lib/apercuEnfant.js";
import { useAuth } from "@/contextes/AuthContext.jsx";
import { EnTete } from "@/composants/Layout.jsx";
import { Bouton, Carte, Alerte, Modale, EtatVide, SansAnnee, Onglets, SkeletonListe } from "@/composants/ui.jsx";
import * as api from "@/lib/bulletins.js";
import SceauVerification from "@/composants/SceauVerification.jsx";
import { codeBulletin } from "@/lib/verification.js";
import { getAnneeCourante, getClasses, getMatieres, getSignataires, getNiveaux,
         getResponsablesCycle } from "@/lib/academique.js";
import { getMonEnseignant, getMesClasses } from "@/lib/appel.js";
import { voitToutesClasses } from "@/lib/permissions.js";
import { actions as actionsCircuit, etatGlobal, etatSignatures, qualitesSignables,
         bulletinsPerimes, planPeriode, LIBELLES, EXPLICATIONS, TON } from "@/lib/circuitBulletin.js";
import { Badge } from "@/composants/ui.jsx";
import { useConfirm, useToast } from "@/composants/Feedback.jsx";
import { GESPRO } from "@/lib/gespro.js";
import { DECISIONS_FIN, DISTINCTIONS, completerConseil } from "@/lib/conseil.js";
import { dateFr } from "@/lib/dates.js";
import RecapAnnuel from "@/composants/RecapAnnuel.jsx";
import ReperesClasse from "@/composants/ReperesClasse.jsx";

// Signataire du bulletin : le responsable pédagogique en priorité, sinon le
// directeur / la directrice, sinon le premier signataire déclaré.
export function signatairePedagogique(liste) {
  const f = (re) => liste.find((s) => re.test(`${s.fonction || ""}`));
  return f(/p[ée]dagog/i) || f(/directeur|directrice|principal/i) || liste[0] || null;
}

// Phase 1 — Module 2 : bulletins (calcul + aperçu imprimable PDF).
export default function Bulletins() {
  const { ecoleId, ecole, roles, profil, utilisateur } = useAuth();
  const toutVoir = voitToutesClasses(roles);
  const [annee, setAnnee] = useState(null);
  const [classes, setClasses] = useState([]);
  const [periodes, setPeriodes] = useState([]);
  const [matieres, setMatieres] = useState([]);
  //  « Une classe » ou « Toutes les classes » (direction seulement, lot 3).
  const [vue, setVue] = useState("classe");
  const [classeId, setClasseId] = useState("");
  const [periodeId, setPeriodeId] = useState("");
  const [resultats, setResultats] = useState(null);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);
  const [bulletinActif, setBulletinActif] = useState(null);
  const [pvOuvert, setPvOuvert] = useState(false);
  const [publication, setPublication] = useState("");
  const [enPublication, setEnPublication] = useState(false);
  const [notation, setNotation] = useState(api.DEFAUT_NOTATION);
  const [signataire, setSignataire] = useState(null);
  //  Circuit du bulletin et PV du conseil (mig. 166).
  const [etat, setEtat] = useState(null);
  //  Les bulletins arrêtés ou diffusés qui ne correspondent plus aux notes
  //  (null = pas encore vérifié, ou rien d'arrêté à vérifier).
  const [perimes, setPerimes] = useState(null);
  //  Bulletins arrêtés ou diffusés : leur contenu est figé (mig. 236).
  const figes = (etat?.valide || 0) + (etat?.publie || 0);
  const [niveaux, setNiveaux] = useState([]);
  const [responsables, setResponsables] = useState([]);
  //  Décisions et distinctions déjà enregistrées (PV, conseil) — étape 4.
  const [conseil, setConseil] = useState({});
  const [conseilOuvert, setConseilOuvert] = useState(false);
  const confirmer = useConfirm();
  const toast = useToast();

  async function rechargerConseil() {
    if (!classeId || !periodeId) { setConseil({}); return; }
    try { setConseil(await api.getConseil(classeId, periodeId)); } catch { setConseil({}); }
  }

  //  🔒 Clôture de la période (mig. 239) : plus aucune note ne s'y écrit.
  async function basculerCloture() {
    const p = periodes.find((x) => x.id === periodeId);
    if (!p) return;
    const fermer = !p.cloturee;
    if (!(await confirmer({
      titre: fermer ? `Clôturer « ${p.libelle} » ?` : `Rouvrir « ${p.libelle} » ?`,
      message: fermer
        ? "Plus aucune note ni évaluation ne pourra être ajoutée, modifiée ou supprimée dans cette période, pour toutes les classes. Les bulletins restent à enregistrer, valider et publier. Vous pourrez la rouvrir."
        : "Les enseignants pourront de nouveau saisir et corriger les notes de cette période. Pensez à recalculer et ré-enregistrer les bulletins après une correction.",
      confirmer: fermer ? "Clôturer" : "Rouvrir",
    }))) return;
    try {
      await api.cloturerPeriode(p.id, fermer);
      setPeriodes(await api.getPeriodes(ecoleId, annee?.id));
      toast.succes(fermer ? `« ${p.libelle} » est clôturée.` : `« ${p.libelle} » est rouverte.`);
    } catch (e) { toast.erreur(e.message); }
  }

  //  ⚠️ CE BOUTON NE PUBLIE PLUS. Il ENREGISTRE les bulletins calculés, qui
  //  naissent en brouillon — invisibles du parent (mig. 166). La diffusion
  //  est un acte distinct, plus bas. Garder l intitule « Publier » ici
  //  aurait fait croire a l ecole que les familles voient le bulletin.
  async function enregistrer() {
    if (!resultats) return;
    setErreur(""); setPublication("");
    setEnPublication(true);
    try {
      const n = await api.publierBulletins(ecoleId, classeId, periodeId, resultats);
      setPublication(`${n} bulletin(s) enregistre(s). Ils restent en brouillon : utilisez « Publier aux parents » pour les diffuser.`);
      await rechargerEtat();
    } catch (e) { setErreur(e.message); }
    finally { setEnPublication(false); }
  }

  async function rechargerEtat() {
    if (!classeId || !periodeId) { setEtat(null); return; }
    try { setEtat(await api.etatBulletins(classeId, periodeId)); }
    catch { setEtat(null); }
  }

  async function avancer(statut, label) {
    try {
      const n = await api.avancerBulletins(classeId, periodeId, statut);
      toast.succes(`${n} bulletin(s) — ${label}.`);
      await rechargerEtat();
    } catch (e) { toast.erreur(e.message); }
  }

  async function signer(qualite) {
    try {
      let id = etat?.conseilId;
      if (!id) id = await api.ouvrirConseil(ecoleId, classeId, periodeId, new Date().toISOString().slice(0, 10));
      await api.signerConseil(id, qualite);
      toast.succes("Signature apposee.");
      await rechargerEtat();
    } catch (e) { toast.erreur(e.message); }
  }

  useEffect(() => {
    (async () => {
      try {
        const an = await getAnneeCourante(ecoleId);
        setAnnee(an);
        const [per, mat, cfg] = await Promise.all([
          api.getPeriodes(ecoleId, an?.id),
          getMatieres(ecoleId),
          api.getNotationConfig(ecoleId),
        ]);
        // Un enseignant n'établit les bulletins que de SES classes.
        const cls = toutVoir
          ? await getClasses(ecoleId, an?.id)
          : await getMesClasses(ecoleId, an?.id, (await getMonEnseignant(ecoleId, profil?.id, utilisateur?.email))?.id);
        setClasses(cls);
        setPeriodes(per);
        setMatieres(mat);
        setNotation(cfg);
        //  La période en cours (même règle que Notes et l'accueil), et la
        //  seule classe d'un enseignant qui n'en a qu'une.
        const perDefaut = periodeDeReference(per, isoJour(new Date())).reference || per[0];
        if (perDefaut) setPeriodeId(perDefaut.id);
        if (cls.length === 1) setClasseId(cls[0].id);
        try { setSignataire(signatairePedagogique(await getSignataires(ecoleId))); } catch { /* facultatif */ }
        //  Pour savoir si JE suis responsable du cycle de la classe : la
        //  reponse ne se deduit pas du role (tout compte `direction` couvre
        //  l ecole entiere), elle vient de la table de designation.
        try {
          const [niv, resp] = await Promise.all([
            getNiveaux(ecoleId), getResponsablesCycle(ecoleId)]);
          setNiveaux(niv); setResponsables(resp);
        } catch { /* le circuit s affichera sans la designation */ }
      } catch (e) {
        setErreur(e.message);
      }
    })();
  }, [ecoleId, profil?.id, utilisateur?.email, toutVoir]);

  useEffect(() => { rechargerEtat(); rechargerConseil(); }, [classeId, periodeId]); // eslint-disable-line react-hooks/exhaustive-deps

  //  🔴 LE BULLETIN PUBLIÉ EST UN INSTANTANÉ, LES NOTES SONT VIVANTES.
  //  L'espace parent sert les deux : une note corrigée après diffusion
  //  laisse l'ancienne moyenne dans « Bulletins » et montre la correction
  //  dans « Notes ». Cet écran affichait déjà les deux chiffres côte à côte
  //  sans jamais les comparer ; il les compare maintenant, tout seul —
  //  attendre un clic sur « Calculer » reviendrait à exiger qu'on devine.
  //
  //  ⚠️ On ne calcule QUE si quelque chose a été arrêté ou diffusé : un
  //  brouillon périmé n'est pas un problème, et le calcul coûte quatre
  //  requêtes. Et on exige `matieres` : sans elles, le calcul rendrait des
  //  moyennes vides et l'écran crierait à l'écart pour rien.
  useEffect(() => {
    let vivant = true;
    const arretes = (etat?.valide || 0) + (etat?.publie || 0);
    if (!classeId || !periodeId || !annee?.id || matieres.length === 0 || arretes === 0) {
      setPerimes(null);
      return undefined;
    }
    (async () => {
      try {
        const [res, enregistres] = await Promise.all([
          api.calculerBulletins(ecoleId, classeId, annee.id, periodeId, matieres, notation),
          api.bulletinsEnregistres(classeId, periodeId),
        ]);
        if (vivant) setPerimes(bulletinsPerimes({ calculs: res.eleves, enregistres }));
      } catch {
        //  Un échec de vérification ne doit pas masquer l'écran : on se
        //  tait plutôt que d'afficher une alerte dont on n'est pas sûr.
        if (vivant) setPerimes(null);
      }
    })();
    return () => { vivant = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ecoleId, classeId, periodeId, annee?.id, matieres.length, notation?.bareme, etat?.valide, etat?.publie]);

  async function calculer() {
    if (!classeId || !periodeId) return;
    setErreur("");
    setChargement(true);
    setResultats(null);
    try {
      const res = await api.calculerBulletins(ecoleId, classeId, annee.id, periodeId, matieres, notation);
      setResultats(res);
    } catch (e) {
      setErreur(e.message);
    } finally {
      setChargement(false);
    }
  }

  const classe = classes.find((c) => c.id === classeId);
  const periode = periodes.find((p) => p.id === periodeId);
  //  classe -> niveau -> cycle, puis la table de designation. La base refait
  //  ce meme chemin dans `signer_conseil` : ici on ne fait que decider quoi
  //  PROPOSER, la verification qui compte est la-bas.
  const cycleDeLaClasse = niveaux.find((n) => n.id === classe?.niveau_id)?.cycle_id || null;
  const estResponsableDuCycle = Boolean(
    cycleDeLaClasse && responsables.some(
      (r) => r.cycle_id === cycleDeLaClasse && r.profil_id === profil?.id));

  return (
    <>
      <EnTete titre="Bulletins" sousTitre={annee ? `Année ${annee.libelle}` : ""} />
      <div className="space-y-5 p-8">
        <Alerte ton="erreur">{erreur}</Alerte>
        {!annee && <SansAnnee />}

        {toutVoir && (
          <Onglets actif={vue} onChange={setVue}
            items={[["classe", "Une classe"], ["toutes", "Toutes les classes"]]} />
        )}

        {vue === "toutes" && toutVoir ? (
          <VueToutesClasses
            ecoleId={ecoleId} classes={classes} annee={annee} periodes={periodes}
            periodeId={periodeId} setPeriodeId={setPeriodeId}
            matieres={matieres} notation={notation} confirmer={confirmer} toast={toast}
            onOuvrir={(id) => { setClasseId(id); setVue("classe"); }}
          />
        ) : (<>
        <div className="flex flex-wrap items-end gap-3">
          <Sel label="Classe" value={classeId} onChange={setClasseId} options={classes.map((c) => [c.id, c.libelle])} />
          <Sel label="Période" value={periodeId} onChange={setPeriodeId} options={periodes.map((p) => [p.id, p.libelle])} />
          <Bouton onClick={calculer} disabled={!classeId || !periodeId || chargement}>
            {chargement ? "Calcul…" : "Calculer les bulletins"}
          </Bouton>
          {toutVoir && periode && (
            <Bouton variante="fantome" onClick={basculerCloture}>
              {periode.cloturee ? "🔓 Rouvrir la période" : "🔒 Clôturer la période"}
            </Bouton>
          )}
        </div>

        {periode?.cloturee && (
          <p className="rounded-xl border border-navy-900/10 bg-navy-900/[0.03] px-4 py-2.5 text-sm text-navy-900/70">
            🔒 <b>{periode.libelle}</b> est clôturée{periode.cloturee_le ? ` depuis le ${dateFr(periode.cloturee_le)}` : ""} :
            les notes ne se modifient plus. Les bulletins, eux, s&apos;enregistrent, se valident et se publient normalement.
          </p>
        )}

        {publication && <Alerte ton="succes">{publication}</Alerte>}

        {/*  Le circuit vit en dehors du calcul : une classe deja enregistree
             s affiche meme sans avoir recalcule (mig. 166). */}
        {etat && (etat.brouillon + etat.valide + etat.publie) > 0 && (
          <PanneauCircuit
            etat={etat}
            perimes={perimes}
            peutAvancer={toutVoir}
            estResponsableDuCycle={estResponsableDuCycle}
            roles={roles}
            profilId={profil?.id}
            onAvancer={avancer}
            onSigner={signer}
            onRetirerSignature={async () => {
              try { await api.retirerSignature(etat.conseilId, profil?.id); await rechargerEtat(); }
              catch (e) { toast.erreur(e.message); }
            }}
            confirmer={confirmer}
          />
        )}

        {resultats && (
          <Carte className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-900/10 px-6 py-3 text-sm text-navy-900/60">
              <span>
                {classe?.libelle} · {periode?.libelle} · {resultats.effectif} élève(s) ·{" "}
                {resultats.nbEvaluations} évaluation(s)
              </span>
              {resultats.eleves.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <Bouton variante="fantome" onClick={() => setConseilOuvert(true)}>
                    🧑‍⚖️ {resultats.derniere ? "Conseil de fin d'année" : "Conseil de classe"}
                  </Bouton>
                  <Bouton onClick={() => setPvOuvert(true)}>🧾 Imprimer le PV</Bouton>
                  {/*  Un bulletin validé ne se modifie plus (mig. 236) : on ne
                       propose pas un geste que la base refusera. */}
                  <Bouton variante="or" onClick={enregistrer} disabled={enPublication || figes > 0}>
                    {enPublication ? "Enregistrement…" : "💾 Enregistrer les bulletins"}
                  </Bouton>
                </div>
              )}
            </div>
            {figes > 0 && (
              <p className="border-b border-navy-900/10 bg-navy-900/[0.03] px-6 py-2.5 text-sm text-navy-900/70">
                🔒 {figes} bulletin{figes > 1 ? "s sont validés ou publiés : ils ne se modifient" : " est validé ou publié : il ne se modifie"} plus.
                Pour corriger, la direction choisit <b>Rouvrir pour correction</b> (ou <b>Retirer de l'espace parent</b>) dans le circuit ci-dessus, puis enregistre et valide à nouveau.
              </p>
            )}
            {resultats.sansCoefficient?.length > 0 && (
              <div className="border-b border-or-500/30 bg-or-500/10 px-6 py-2.5 text-sm text-navy-900">
                ⚠️ {resultats.sansCoefficient.length > 1 ? "Ces matières n'ont" : "Cette matière n'a"} pas de coefficient pour cette classe :{" "}
                <b>{resultats.sansCoefficient.join(", ")}</b>. {resultats.sansCoefficient.length > 1 ? "Elles comptent" : "Elle compte"} pour 1 dans la moyenne générale.{" "}
                <Link to="/parametres/structure" className="font-medium text-navy-700 underline hover:text-or-600">Régler les coefficients</Link>
              </div>
            )}
            {resultats.eleves.length === 0 ? (
              <EtatVide icone="🎓" titre="Aucun élève inscrit">Aucun élève inscrit dans cette classe pour cette période.</EtatVide>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-navy-900/[0.03] text-navy-900/50">
                  <tr>
                    <th className="px-6 py-3 font-medium">Rang</th>
                    <th className="px-6 py-3 font-medium">Élève</th>
                    <th className="px-6 py-3 text-right font-medium">Moyenne</th>
                    <th className="px-6 py-3 font-medium">Mention</th>
                    {resultats.derniere && <th className="px-6 py-3 text-right font-medium">Moy. annuelle</th>}
                    <th className="px-6 py-3 font-medium">Conseil</th>
                    <th className="px-6 py-3 text-right font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {resultats.eleves.map((r) => (
                    <tr key={r.eleve.id} className="border-t border-navy-900/5 hover:bg-creme/60">
                      <td className="px-6 py-3 font-mono text-navy-900/60">{r.rang ?? "—"}{r.exAequo && <span className="ml-1 font-sans text-[11px] text-navy-900/50">ex aequo</span>}</td>
                      <td className="px-6 py-3 font-medium text-navy-900">{r.eleve.prenom} {r.eleve.nom}</td>
                      <td className="px-6 py-3 text-right font-mono font-semibold">
                        {r.moyenne != null ? r.moyenne.toFixed(2) : "—"}
                      </td>
                      <td className="px-6 py-3">{r.mention}</td>
                      {resultats.derniere && (
                        <td className="px-6 py-3 text-right font-mono">
                          {r.annuel?.moyenne != null ? r.annuel.moyenne.toFixed(2) : "—"}
                          {r.annuel?.rang != null && <span className="ml-1 font-sans text-[11px] text-navy-900/50">({api.rangLisible(r.annuel.rang, r.annuel.exAequo)})</span>}
                        </td>
                      )}
                      <td className="px-6 py-3 text-xs text-navy-900/70">
                        {[conseil[r.eleve.id]?.distinction, conseil[r.eleve.id]?.decision].filter(Boolean).join(" · ") || <span className="text-navy-900/30">—</span>}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <button onClick={() => setBulletinActif(r)} className="text-sm text-navy-700 hover:text-or-500">
                          Bulletin →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Carte>
        )}
        </>)}
      </div>

      <ModaleBulletin
        resultat={bulletinActif} notation={notation}
        ecole={ecole} classe={classe} periode={periode} annee={annee}
        ecoleId={ecoleId} classeId={classeId} periodeId={periodeId} effectif={resultats?.effectif}
        signataire={signataire} derniere={!!resultats?.derniere}
        onFermer={() => { setBulletinActif(null); rechargerConseil(); }}
        onErreur={setErreur}
      />

      <ModaleConseil
        ouvert={conseilOuvert} onFermer={() => setConseilOuvert(false)}
        resultats={resultats} conseil={conseil} notation={notation}
        classe={classe} periode={periode} classeId={classeId} periodeId={periodeId}
        onEnregistre={async () => { await rechargerConseil(); await rechargerEtat(); }}
        toast={toast}
      />

      <ModalePV
        ouvert={pvOuvert} onFermer={() => setPvOuvert(false)}
        ecole={ecole} classe={classe} periode={periode} annee={annee}
        resultats={resultats} signataire={signataire} conseil={conseil}
      />
    </>
  );
}

// Procès-verbal du conseil de classe : tableau imprimable des résultats.
function ModalePV({ ouvert, onFermer, ecole, classe, periode, annee, resultats, signataire, conseil = {} }) {
  if (!resultats) return null;
  const eleves = [...(resultats.eleves || [])].sort((a, b) => (a.rang || 999) - (b.rang || 999));
  const moys = eleves.map((r) => Number(r.moyenne)).filter((n) => !isNaN(n));
  //  Option « moyenne de la classe » : une moyenne par niveau (CI et CP séparés).
  const parNiveau = api.reperesParNiveau(eleves);
  const moyClasse = moys.length ? (moys.reduce((s, n) => s + n, 0) / moys.length).toFixed(2) : "—";
  return (
    <Modale ouvert={ouvert} onFermer={onFermer} titre="PV du conseil de classe" large>
      <div className="zone-impression text-navy-900">
        <div className="mb-4 flex items-center gap-3 border-b border-navy-900/15 pb-3">
          {ecole?.logo_url && <img src={ecole.logo_url} alt="" className="h-12 w-12 object-contain" />}
          <div>
            <p className="font-display text-lg font-bold">{ecole?.nom}</p>
            <p className="text-xs text-navy-900/50">{[ecole?.ville, ecole?.pays].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
        <h1 className="text-center font-display text-xl font-bold uppercase tracking-wide">Procès-verbal du conseil de classe</h1>
        <p className="mt-1 text-center text-sm text-navy-900/60">
          Classe {classe?.libelle} · {periode?.libelle} · Année {annee?.libelle} · {resultats.effectif} élève(s) · Moyenne de classe&nbsp;:{" "}
          <b>{parNiveau.length > 1 ? parNiveau.map((n) => `${n.niveau || "autres"} ${n.moyenne.toFixed(2)}`).join(" · ") : moyClasse}</b>
        </p>
        <table className="mt-4 w-full border-collapse text-sm">
          <thead>
            <tr className="border-y border-navy-900/25 text-navy-900/60">
              <th className="px-2 py-2 text-left">Rang</th>
              <th className="px-2 py-2 text-left">Élève</th>
              <th className="px-2 py-2 text-right">Moyenne</th>
              <th className="px-2 py-2 text-left">Mention</th>
              {resultats.derniere && <th className="px-2 py-2 text-right">Moy. annuelle</th>}
              <th className="px-2 py-2 text-left">Décision / Observations</th>
            </tr>
          </thead>
          <tbody>
            {eleves.map((r) => (
              <tr key={r.eleve.id} className="border-b border-navy-900/10">
                <td className="px-2 py-2">{r.rang ?? "—"}{r.exAequo ? " ex aequo" : ""}</td>
                <td className="px-2 py-2 font-medium">{r.eleve.nom} {r.eleve.prenom}</td>
                <td className="px-2 py-2 text-right font-mono">{r.moyenne != null ? Number(r.moyenne).toFixed(2) : "—"}</td>
                <td className="px-2 py-2">{r.mention || ""}</td>
                {resultats.derniere && (
                  <td className="px-2 py-2 text-right font-mono">
                    {r.annuel?.moyenne != null ? r.annuel.moyenne.toFixed(2) : "—"}
                    {r.annuel?.rang != null ? ` (${api.rangLisible(r.annuel.rang, r.annuel.exAequo)})` : ""}
                  </td>
                )}
                <td className="px-2 py-2">
                  {[conseil[r.eleve.id]?.distinction, conseil[r.eleve.id]?.decision].filter(Boolean).join(" · ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-12 flex justify-between text-sm">
          <div>Le professeur principal<br /><span className="text-navy-900/30">_____________________</span></div>
          <div className="text-right">
            {signataire?.fonction || "La Direction"}{signataire?.nom ? ` — ${signataire.nom}` : ""}<br /><br />
            <span className="text-navy-900/30">_____________________</span>
          </div>
        </div>
      </div>
      <div className="no-print mt-5 flex justify-end">
        <Bouton onClick={() => window.print()}>Imprimer / PDF</Bouton>
      </div>
    </Modale>
  );
}

//  Étape 4 (mig. 239) : la DÉCISION de fin d'année et la DISTINCTION sont
//  deux listes. Une valeur saisie autrefois hors liste reste affichée.
const avecValeur = (liste, v) => ["", ...liste, ...(v && !liste.includes(v) ? [v] : [])];

function SelectConseil({ value, onChange, liste, disabled, className = "" }) {
  return (
    <select value={value || ""} onChange={(e) => onChange(e.target.value)} disabled={disabled}
      className={`rounded-lg border border-navy-900/15 bg-white px-2 py-1.5 ${className.includes("text-") ? "" : "text-sm"} outline-none focus:border-or-500 disabled:opacity-50 ${className}`}>
      {avecValeur(liste, value).map((d) => <option key={d} value={d}>{d || "—"}</option>)}
    </select>
  );
}

function ModaleBulletin({ resultat, notation, ecole, classe, periode, annee, ecoleId, classeId, periodeId, effectif, signataire, derniere = false, onFermer, onErreur }) {
  const [appGen, setAppGen] = useState("");
  const [decision, setDecision] = useState("");
  const [distinction, setDistinction] = useState("");
  const [appMat, setAppMat] = useState({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  // Règle d'affichage et compteurs : lus en base, jamais déduits ici.
  const [afficheAbs, setAfficheAbs] = useState(false);
  const [abs, setAbs] = useState(null);

  //  🔴 LA FENÊTRE S'OUVRAIT VIDE. Corriger une seule appréciation puis
  //  enregistrer effaçait toutes les autres, et la décision du conseil :
  //  on enregistrait ce que la fenêtre montrait, c'est-à-dire rien. On relit
  //  donc ce qui est en base, et l'on n'autorise l'enregistrement qu'une fois
  //  cette lecture faite (`relu`).
  const [relu, setRelu] = useState(false);
  //  Validé ou publié : contenu figé (mig. 236). On ne propose pas d enregistrer.
  const [statut, setStatut] = useState(null);
  const fige = statut === "valide" || statut === "publie";
  useEffect(() => {
    if (!resultat) return;
    let vivant = true;
    setAppGen(""); setDecision(""); setDistinction(""); setAppMat({}); setMsg(""); setRelu(false); setStatut(null);
    api.getAppreciations(resultat.eleve.id, periodeId)
      .then((a) => {
        if (!vivant) return;
        setAppGen(a.appreciation_generale); setDecision(a.decision); setDistinction(a.distinction); setAppMat(a.parMatiere); setStatut(a.statut);
        setRelu(true);
      })
      .catch((e) => { if (vivant) onErreur(`Appréciations déjà saisies illisibles : ${e.message}. Rouvrez le bulletin avant de l'enregistrer.`); });
    return () => { vivant = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultat, periodeId]);

  useEffect(() => {
    if (!resultat || !classeId || !periodeId) { setAfficheAbs(false); setAbs(null); return; }
    let vivant = true;
    (async () => {
      try {
        const montre = await api.afficheAbsences(classeId);
        if (!vivant) return;
        setAfficheAbs(montre);
        if (!montre) { setAbs(null); return; }
        // Un seul appel pour toute la classe, même si la modale n'en affiche
        // qu'un élève : la liste est déjà en mémoire et l'on passe d'un
        // bulletin à l'autre sans relancer de requête.
        const par = await api.absencesClassePeriode(classeId, periodeId);
        if (!vivant) return;
        // `{}` = période non datée → on laisse `null`, qui veut dire
        // « on ne sait pas », et non « zéro ».
        setAbs(Object.keys(par).length ? (par[resultat.eleve.id] || { absences: 0, justifiees: 0, retards: 0 }) : null);
      } catch { if (vivant) { setAfficheAbs(false); setAbs(null); } }
    })();
    return () => { vivant = false; };
  }, [resultat, classeId, periodeId]);

  if (!resultat) return null;
  const majMat = (id, v) => setAppMat((s) => ({ ...s, [id]: v }));

  async function publier() {
    if (!relu || fige) return;   // jamais avant d'avoir relu l'existant, jamais un bulletin figé
    setSaving(true); setMsg(""); onErreur("");
    try {
      await api.publierUnBulletin(ecoleId, classeId, periodeId, resultat, {
        effectif, appreciation_generale: appGen, decision, distinction, appreciations: appMat,
      });
      //  ⚠️ CE MESSAGE DISAIT « visible par le parent » : c'est devenu faux.
      //  L'upsert n'envoie pas `statut` (mig. 166), donc un bulletin déjà
      //  publié RESTE publié — corriger une appréciation ne le retire pas
      //  des familles — mais un bulletin neuf naît en brouillon. Annoncer
      //  une diffusion qui n'a pas eu lieu serait le pire des messages :
      //  celui qui rassure à tort.
      setMsg("Bulletin enregistré ✓ — la diffusion aux familles se fait depuis le panneau « Circuit ».");
    } catch (e) { onErreur(e.message); }
    finally { setSaving(false); }
  }

  return (
    <Modale ouvert={!!resultat} onFermer={onFermer} titre={`Bulletin — ${resultat.eleve.prenom} ${resultat.eleve.nom}`} large>
      {/* Saisie des appréciations (non imprimée) */}
      <div className="no-print mb-5 space-y-3 rounded-xl border border-navy-900/10 bg-creme/40 p-4">
        <p className="text-sm font-medium text-navy-900/70">Appréciations par matière</p>
        <div className="space-y-1.5">
          {resultat.lignes.map((l) => (
            <div key={l.matiere_id} className="flex items-center gap-2">
              <span className="w-40 shrink-0 text-sm text-navy-900/70">{l.matiere}</span>
              <input value={appMat[l.matiere_id] || ""} onChange={(e) => majMat(l.matiere_id, e.target.value)}
                placeholder="Appréciation…"
                className="flex-1 rounded-lg border border-navy-900/15 bg-white px-3 py-1.5 text-sm outline-none focus:border-or-500" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-navy-900/70">Appréciation générale</span>
            <textarea value={appGen} onChange={(e) => setAppGen(e.target.value)} rows={2}
              placeholder="Conseil de classe…"
              className="w-full rounded-lg border border-navy-900/15 bg-white px-3 py-2 text-sm outline-none focus:border-or-500" />
          </label>
          <div className="space-y-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-navy-900/70">Distinction</span>
              <SelectConseil value={distinction} onChange={setDistinction} liste={DISTINCTIONS} className="w-full" />
            </label>
            {/*  La décision de passage se prend au DERNIER conseil de l'année ;
                 une décision déjà saisie ailleurs reste visible. */}
            {(derniere || decision) && (
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-navy-900/70">Décision de fin d'année</span>
                <SelectConseil value={decision} onChange={setDecision} liste={DECISIONS_FIN} className="w-full" />
              </label>
            )}
          </div>
        </div>
        {msg && <p className="text-sm text-emerald-700">{msg}</p>}
        {fige && (
          <p className="text-sm text-navy-900/70">
            🔒 Ce bulletin est {statut === "publie" ? "publié" : "validé"} : il ne se modifie plus. Pour le corriger,
            la direction le rouvre depuis le circuit de la classe.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Bouton variante="or" onClick={publier} disabled={saving || !relu || fige}>{saving ? "Enregistrement…" : !relu ? "Lecture…" : fige ? "🔒 Validé" : "💾 Enregistrer"}</Bouton>
        </div>
      </div>

      <BulletinImprimable ecole={ecole} classe={classe} periode={periode} annee={annee}
        resultat={resultat} appGen={appGen} decision={decision} distinction={distinction} appMat={appMat} notation={notation}
        signataire={signataire} afficheAbs={afficheAbs} abs={abs} />
      <div className="no-print mt-5 flex justify-end gap-2">
        <Bouton variante="fantome" onClick={onFermer}>Fermer</Bouton>
        <Bouton onClick={() => window.print()}>Imprimer / PDF</Bouton>
      </div>
    </Modale>
  );
}

// Le conseil de classe en un seul tableau (étape 4) : une ligne par élève,
// distinction à chaque période, décision de passage à la dernière. Le
// bouton « Proposer » remplit les cases vides à partir des moyennes ; le
// conseil corrige. Les bulletins validés ou publiés restent figés.
function ModaleConseil({ ouvert, onFermer, resultats, conseil, notation, classe, periode, classeId, periodeId, onEnregistre, toast }) {
  const [lignes, setLignes] = useState([]);
  const [enCours, setEnCours] = useState(false);
  const derniere = !!resultats?.derniere;

  useEffect(() => {
    if (!ouvert || !resultats) return;
    setLignes(resultats.eleves.map((r) => {
      const c = conseil[r.eleve.id] || {};
      return {
        eleve_id: r.eleve.id, nom: `${r.eleve.prenom} ${r.eleve.nom}`.trim(),
        rang: r.rang, exAequo: r.exAequo, moyenne: r.moyenne,
        annuelle: r.annuel?.moyenne ?? null, rangAnnuel: r.annuel?.rang ?? null, exAequoAnnuel: !!r.annuel?.exAequo,
        decision: c.decision || "", distinction: c.distinction || "",
        fige: c.statut === "valide" || c.statut === "publie",
      };
    }));
  }, [ouvert, resultats, conseil]);

  if (!ouvert || !resultats) return null;
  const maj = (id, k, v) => setLignes((s) => s.map((l) => (l.eleve_id === id ? { ...l, [k]: v } : l)));
  const nbFiges = lignes.filter((l) => l.fige).length;
  const seuil = Number(notation?.moyenne_passage) || (Number(notation?.bareme) || 20) / 2;

  function proposer() {
    setLignes((s) => completerConseil(s, { derniere, seuil, bareme: Number(notation?.bareme) || 20 }));
  }

  async function enregistrer() {
    setEnCours(true);
    try {
      const n = await api.enregistrerConseil(classeId, periodeId, lignes);
      toast.succes(`Conseil enregistré : ${n} bulletin(s). Ils restent en brouillon jusqu'à leur validation.`);
      await onEnregistre?.();
      onFermer();
    } catch (e) { toast.erreur(e.message); }
    finally { setEnCours(false); }
  }

  return (
    <Modale ouvert={ouvert} onFermer={onFermer} large
      titre={`${derniere ? "Conseil de fin d'année" : "Conseil de classe"} — ${classe?.libelle || ""} · ${periode?.libelle || ""}`}>
      <p className="mb-3 text-sm text-navy-900/60">
        {derniere
          ? <>Choisissez pour chaque élève sa <b>distinction</b> et sa <b>décision de fin d&apos;année</b>. Le passage d&apos;année les reprendra : les redoublants y seront déjà cochés.</>
          : <>Choisissez la <b>distinction</b> de chaque élève pour cette période.</>}
        {" "}« Proposer » remplit les cases vides à partir des moyennes
        {derniere ? ` (admis à partir de ${seuil} de moyenne annuelle)` : ""} ; vous corrigez ensuite.
      </p>
      {nbFiges > 0 && (
        <p className="mb-3 rounded-lg bg-navy-900/[0.04] px-3 py-2 text-sm text-navy-900/70">
          🔒 {nbFiges} bulletin{nbFiges > 1 ? "s sont validés ou publiés" : " est validé ou publié"} : {nbFiges > 1 ? "ils restent" : "il reste"} tel{nbFiges > 1 ? "s" : ""} quel{nbFiges > 1 ? "s" : ""}.
        </p>
      )}
      <div className="max-h-[60vh] overflow-auto rounded-xl border border-navy-900/10">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-white text-navy-900/50">
            <tr className="border-b border-navy-900/10">
              {/*  En fin d'année, le rang qui compte est l'annuel (à côté de la
                   moyenne annuelle) : une colonne de moins, et la décision tient
                   sans défilement. */}
              {!derniere && <th className="px-3 py-2 font-medium">Rang</th>}
              <th className="px-3 py-2 font-medium">Élève</th>
              <th className="px-3 py-2 text-right font-medium">{derniere ? "Trim." : "Moyenne"}</th>
              {derniere && <th className="px-3 py-2 text-right font-medium">Annuelle</th>}
              <th className="px-3 py-2 font-medium">Distinction</th>
              {derniere && <th className="px-3 py-2 font-medium">Décision</th>}
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.eleve_id} className={`border-b border-navy-900/5 ${l.fige ? "opacity-60" : ""}`}>
                {!derniere && <td className="px-3 py-2 font-mono text-navy-900/60">{l.rang ?? "—"}</td>}
                <td className="px-3 py-2 font-medium text-navy-900">{l.fige && "🔒 "}{l.nom}</td>
                <td className="px-3 py-2 text-right font-mono">{l.moyenne != null ? l.moyenne.toFixed(2) : "—"}</td>
                {derniere && (
                  <td className="px-3 py-2 text-right font-mono font-semibold">
                    {l.annuelle != null ? l.annuelle.toFixed(2) : "—"}
                    {l.rangAnnuel != null && <span className="ml-1 font-sans text-[11px] font-normal text-navy-900/50">{api.rangLisible(l.rangAnnuel, l.exAequoAnnuel)}</span>}
                  </td>
                )}
                <td className="px-3 py-2">
                  <SelectConseil value={l.distinction} onChange={(v) => maj(l.eleve_id, "distinction", v)} liste={DISTINCTIONS} disabled={l.fige} className="w-36 text-xs" />
                </td>
                {derniere && (
                  <td className="px-3 py-2">
                    <SelectConseil value={l.decision} onChange={(v) => maj(l.eleve_id, "decision", v)} liste={DECISIONS_FIN} disabled={l.fige} className="w-48 text-xs" />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-wrap justify-between gap-2">
        <Bouton variante="fantome" onClick={proposer}>✨ Proposer selon les moyennes</Bouton>
        <div className="flex gap-2">
          <Bouton variante="fantome" onClick={onFermer}>Annuler</Bouton>
          <Bouton variante="or" onClick={enregistrer} disabled={enCours || nbFiges === lignes.length}>
            {enCours ? "Enregistrement…" : "💾 Enregistrer le conseil"}
          </Bouton>
        </div>
      </div>
    </Modale>
  );
}

function Sel({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-navy-900/50">{label}</span>
      <select
        value={value} onChange={(e) => onChange(e.target.value)}
        className="rounded-xl border border-navy-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-or-500"
      >
        <option value="">— Choisir —</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

// Document bulletin (réutilisé pour l'aperçu ET l'impression PDF).
function BulletinImprimable({ ecole, classe, periode, annee, resultat, appGen = "", decision = "", distinction = "", appMat = {}, notation = api.DEFAUT_NOTATION, signataire = null, afficheAbs = false, abs = null }) {
  const totalCoef = resultat.lignes.reduce((s, l) => s + l.coef, 0);
  return (
    <div className="zone-impression relative overflow-hidden rounded-xl border border-navy-900/10 bg-white p-8">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {ecole?.logo_url && <img src={ecole.logo_url} alt="" className="h-14 w-14 shrink-0 object-contain" />}
          <div>
            <p className="font-display text-xl font-bold text-navy-900">Bulletin scolaire</p>
            <p className="text-sm text-navy-900/50">{ecole?.nom} — {periode?.libelle} · {annee?.libelle}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-display text-lg font-semibold text-navy-900">{resultat.eleve.prenom} {resultat.eleve.nom}</p>
          <p className="text-sm text-navy-900/50">Classe {classe?.libelle}</p>
          <p className="font-mono text-xs text-navy-900/40">{resultat.eleve.matricule}</p>
        </div>
      </div>

      <table className="mt-6 w-full text-left text-sm">
        <thead className="border-b border-navy-900/15 text-navy-900/50">
          <tr>
            <th className="py-2 font-medium">Matière</th>
            <th className="py-2 text-center font-medium">Moyenne</th>
            <th className="py-2 text-center font-medium">Coef.</th>
            <th className="py-2 text-center font-medium">Pts</th>
            <th className="py-2 font-medium">Appréciation</th>
          </tr>
        </thead>
        <tbody>
          {resultat.lignes.map((l) => (
            <tr key={l.matiere_id} className="border-b border-navy-900/5">
              <td className="py-2 font-medium text-navy-900">{l.matiere}</td>
              <td className="py-2 text-center font-mono">{l.moyenne != null ? l.moyenne.toFixed(2) : "—"}</td>
              <td className="py-2 text-center font-mono text-navy-900/60">{l.coef}</td>
              <td className="py-2 text-center font-mono text-navy-900/60">
                {l.moyenne != null ? (l.moyenne * l.coef).toFixed(2) : "—"}
              </td>
              <td className="py-2 text-xs text-navy-900/70">{appMat[l.matiere_id] || ""}</td>
            </tr>
          ))}
          {resultat.lignes.length === 0 && (
            <tr><td colSpan={5} className="py-3 text-navy-900/40">Aucune note saisie.</td></tr>
          )}
        </tbody>
      </table>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-navy-900 p-4 text-creme">
          <p className="text-xs text-creme/60">Moyenne générale</p>
          <p className="font-display text-2xl font-bold">
            {resultat.moyenne != null ? resultat.moyenne.toFixed(2) : "—"}<span className="text-sm font-normal">/{notation.bareme}</span>
          </p>
        </div>
        {notation.afficher_rang !== false && (
          <div className="rounded-xl bg-or-500 p-4 text-navy-900">
            <p className="text-xs text-navy-900/60">Rang</p>
            <p className="font-display text-2xl font-bold">{resultat.rang ?? "—"}</p>
            {resultat.exAequo && <p className="text-[11px] text-navy-900/50">ex aequo</p>}
          </div>
        )}
        <div className="rounded-xl border border-navy-900/15 p-4">
          <p className="text-xs text-navy-900/50">Mention</p>
          <p className="font-display text-xl font-bold text-navy-900">{resultat.mention}</p>
        </div>
      </div>

      {/* Moyenne de la classe et meilleure moyenne, si l'école l'a choisi (mig. 250). */}
      <ReperesClasse repere={resultat.repere} bareme={notation.bareme} />

      {/* Absences : à partir du collège seulement. La règle vient de la base
          (`bulletin_affiche_absences`, mig. 163) — ce composant et celui de
          l'espace parent la consomment, aucun des deux ne la redérive.
          `abs` à null = période non datée : on le dit, on n'écrit pas 0. */}
      {afficheAbs && (
        <div className="mt-4 rounded-xl border border-navy-900/15 p-4 text-sm">
          {!abs ? (
            <p className="text-navy-900/50">
              Absences non comptabilisées : les dates de la période ne sont pas renseignées
              (Structure académique → Découpage de l&apos;année).
            </p>
          ) : (
            <p className="text-navy-900/80">
              <b className="text-navy-900/50">Absences :</b> {abs.absences} demi-journée{abs.absences > 1 ? "s" : ""}
              {abs.absences > 0 && (
                <span className="text-navy-900/55">, dont {abs.justifiees} justifiée{abs.justifiees > 1 ? "s" : ""}</span>
              )}
              {abs.retards > 0 && <span className="text-navy-900/55"> · {abs.retards} retard{abs.retards > 1 ? "s" : ""}</span>}
            </p>
          )}
        </div>
      )}

      {/* Récapitulatif de l'année : sur le bulletin de la dernière période (mig. 239). */}
      {resultat.annuel && <RecapAnnuel annuel={resultat.annuel} bareme={notation.bareme} afficherRang={notation.afficher_rang !== false} />}

      {((notation.afficher_appreciations !== false && appGen) || (notation.afficher_decision !== false && decision) || distinction) && (
        <div className="mt-6 space-y-2 rounded-xl border border-navy-900/10 bg-creme/40 p-4 text-sm">
          {notation.afficher_appreciations !== false && appGen && <p className="text-navy-900/80"><b className="text-navy-900/50">Appréciation générale :</b> {appGen}</p>}
          {distinction && <p className="text-navy-900/80"><b className="text-navy-900/50">Distinction :</b> {distinction}</p>}
          {notation.afficher_decision !== false && decision && <p className="text-navy-900/80"><b className="text-navy-900/50">Décision du conseil :</b> {decision}</p>}
        </div>
      )}

      {/* Signature du responsable pédagogique (Paramètres → Signataires) */}
      <div className="mt-8 flex items-start justify-between gap-6">
        <p className="text-xs text-navy-900/40">
          Fait à {ecole?.ville || "—"}, le {new Date().toLocaleDateString("fr-FR")}
        </p>
        <div className="w-56 text-center">
          <p className="text-xs font-medium text-navy-900/60">{signataire?.fonction || "Le Responsable pédagogique"}</p>
          {signataire?.signature_url
            ? <img src={signataire.signature_url} alt="" className="mx-auto my-1 h-16 object-contain" />
            : <div className="my-1 h-16" />}
          <p className="border-t border-navy-900/20 pt-1 text-sm font-medium text-navy-900">{signataire?.nom || ""}</p>
        </div>
      </div>

      <div className="mt-6 flex items-end justify-between text-xs text-navy-900/40">
        <span>Total coefficients : <span className="font-mono">{totalCoef}</span></span>
        <span>{ecole?.nom} · {ecole?.sigle}</span>
      </div>
      <SceauVerification code={codeBulletin(resultat.eleve.id, periode?.id)} reference={periode?.libelle} />
      {GESPRO.afficherBranding && (
        <p className="mt-2 text-center text-[9px] text-navy-900/30">Solution développée par {GESPRO.nom}</p>
      )}
    </div>
  );
}

// =====================================================================
//  Le circuit du bulletin, et les deux signatures du PV (mig. 166)
//
//  Points 6 et 7 de la visite. Ce panneau répond à UNE question que
//  l'école se posait sans pouvoir y répondre : « est-ce que les parents
//  voient ce bulletin ? » Jusqu'ici, écrire un bulletin le rendait
//  aussitôt visible, sans relecture possible.
// =====================================================================
function PanneauCircuit({ etat, perimes, peutAvancer, estResponsableDuCycle, roles, profilId,
                          onAvancer, onSigner, onRetirerSignature, confirmer }) {
  const compte = { brouillon: etat.brouillon, valide: etat.valide, publie: etat.publie };
  const { etat: global, total, melange } = etatGlobal(compte);
  const actes = actionsCircuit({ compte, peutAvancer, conseilComplet: etat.conseilComplet });
  const sign = etatSignatures(etat.signatures);
  const maSignature = (etat.signatures || []).find((x) => x.profil_id === profilId);
  const signables = qualitesSignables({
    roles, estResponsableDuCycle,
    dejaSignePar: maSignature ? [maSignature.qualite] : [],
  });

  return (
    <Carte className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-lg font-semibold text-navy-900">Circuit</h3>
          {melange ? (
            <Badge ton="warning">{total} bulletins, états mélangés</Badge>
          ) : (
            <Badge ton={TON[global] || "neutre"}>{LIBELLES[global]} — {total} bulletin(s)</Badge>
          )}
        </div>
        {etat.publie > 0 && (
          <span className="text-xs text-navy-900/50">
            {etat.consultes} consulté(s) par les familles sur {etat.publie} publié(s)
          </span>
        )}
      </div>

      {/* La seule question qui compte pour l'école : le parent le voit-il ? */}
      <p className="mt-1.5 text-sm text-navy-900/60">
        {melange
          ? "Certains bulletins de cette classe sont visibles des familles, d'autres non."
          : EXPLICATIONS[global]}
      </p>

      {melange && (
        <div className="mt-2 flex flex-wrap gap-2 text-xs text-navy-900/50">
          {etat.brouillon > 0 && <span>{etat.brouillon} brouillon</span>}
          {etat.valide > 0 && <span>· {etat.valide} validé(s)</span>}
          {etat.publie > 0 && <span>· {etat.publie} publié(s)</span>}
        </div>
      )}

      {/*  🔴 LE BULLETIN NE DIT PLUS LA MÊME CHOSE QUE LES NOTES.
           Le bulletin est un instantané ; les notes, elles, continuent de
           vivre. Une correction après diffusion fait donc diverger l'onglet
           « Notes » et l'onglet « Bulletins » de l'espace parent, sans que
           personne en soit averti. On nomme les élèves concernés : « 3
           bulletins » n'aide pas à agir, trois noms oui. */}
      {perimes && perimes.nb > 0 && (
        <div className="mt-4 rounded-xl border border-rose-300 bg-rose-50 p-4">
          <p className="text-sm font-semibold text-rose-700">
            ⚠️ {perimes.nb} bulletin(s) ne correspondent plus aux notes actuelles
          </p>
          <p className="mt-1 text-sm text-rose-700/90">
            {perimes.publies > 0
              ? `${perimes.publies} ${perimes.publies > 1 ? "sont visibles" : "est visible"} des familles avec une valeur dépassée.`
              : "Ils ont été arrêtés avant la dernière correction de note."}
            {perimes.consultes > 0 && (
              <>
                {" "}
                <b>{perimes.consultes} famille(s) {perimes.consultes > 1 ? "ont" : "a"} déjà consulté</b> le chiffre dépassé.
              </>
            )}
          </p>
          <ul className="mt-2.5 space-y-1 text-sm text-rose-700/90">
            {perimes.detail.slice(0, 8).map((d) => (
              <li key={d.eleve_id} className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium">{d.nom}</span>
                {d.ecarts.map((e) => (
                  <span key={e.champ} className="text-xs">
                    {e.champ === "moyenne" ? "moyenne" : "rang"}{" "}
                    <span className="font-mono tabular-nums">{e.stocke ?? "—"}</span>
                    {" → "}
                    <span className="font-mono font-semibold tabular-nums">{e.calcule ?? "—"}</span>
                  </span>
                ))}
                {d.consulte && <span className="text-xs text-rose-700/90">· déjà lu</span>}
              </li>
            ))}
            {perimes.detail.length > 8 && (
              <li className="text-xs text-rose-700/90">… et {perimes.detail.length - 8} autre(s)</li>
            )}
          </ul>
          {/*  Dire le geste exact. Depuis la mig. 236, un bulletin validé ou
               publié est FIGÉ : réenregistrer ne passe plus, il faut le rouvrir. */}
          <p className="mt-2.5 text-xs text-rose-700/90">
            Pour corriger : <b>Rouvrir pour correction</b> (ou <b>Retirer de l'espace parent</b> s'il est publié),
            puis <b>Calculer les bulletins</b>, <b>Enregistrer les bulletins</b>, et valider à nouveau.
          </p>
        </div>
      )}

      {/* --- Le procès-verbal et ses deux signatures --- */}
      <div className="mt-4 rounded-xl border border-navy-900/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-navy-900/70">Procès-verbal du conseil de classe</span>
          <Badge ton={sign.complet ? "success" : "warning"}>
            {sign.complet ? "Signé" : `${sign.manquantes} signature(s) manquante(s)`}
          </Badge>
        </div>
        <ul className="mt-2.5 space-y-1.5">
          {sign.detail.map((d) => (
            <li key={d.qualite} className="flex flex-wrap items-center gap-2 text-sm">
              <span className={d.signature ? "text-emerald-700" : "text-navy-900/30"}>
                {d.signature ? "✓" : "○"}
              </span>
              <span className="text-navy-900/60">{d.label}</span>
              {d.signature ? (
                <span className="text-navy-900/80">
                  — {d.signature.nom || "signé"}
                  <span className="ml-1 text-xs text-navy-900/40">
                    {d.signature.signe_le ? new Date(d.signature.signe_le).toLocaleDateString("fr-FR") : ""}
                  </span>
                </span>
              ) : signables.includes(d.qualite) ? (
                <button type="button" onClick={() => onSigner(d.qualite)}
                  className="rounded-full border border-or-500/50 bg-or-500/10 px-2.5 py-0.5 text-xs font-medium text-or-600 hover:bg-or-500/20">
                  Signer
                </button>
              ) : null}
            </li>
          ))}
        </ul>
        {maSignature && (
          <button type="button"
            onClick={async () => {
              if (await confirmer("Retirer votre signature de ce procès-verbal ?")) onRetirerSignature();
            }}
            className="mt-2 text-xs text-rose-700 hover:underline">
            retirer ma signature
          </button>
        )}
        {!signables.length && !maSignature && !sign.complet && (
          /* ⚠️ Dire POURQUOI on ne peut pas signer. Un bouton absent sans
             explication passe pour une panne. */
          <p className="mt-2 text-xs text-navy-900/40">
            Les signatures appartiennent au responsable pédagogique du cycle de cette classe
            et au responsable de la gestion. Un responsable se désigne dans
            Structure → Responsables de cycle.
          </p>
        )}
      </div>

      {/* --- Faire avancer --- */}
      {actes.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {actes.map((a) => (
            <Bouton key={a.cle}
              variante={a.cle === "publier" ? "or" : a.cle === "retirer" || a.cle === "rouvrir" ? "fantome" : "primaire"}
              onClick={async () => {
                //  Un avertissement se CONFIRME : publier sans PV signé, ou
                //  retirer un bulletin que des familles ont déjà lu, ne doit
                //  pas partir sur un simple clic.
                if (a.bloque && !await confirmer(`${a.bloque}\n\nContinuer ?`)) return;
                onAvancer(a.statut, a.cle === "publier" ? "publié(s) aux parents"
                  : a.cle === "valider" ? "validé(s)"
                  : a.cle === "rouvrir" ? "rouvert(s) pour correction" : "retiré(s) de l'espace parent");
              }}>
              {a.cle === "publier" ? "📤 " : a.cle === "retirer" || a.cle === "rouvrir" ? "↩️ " : "✓ "}{a.label}
            </Bouton>
          ))}
          {actes.some((a) => a.cle === "publier" && a.bloque) && (
            <span className="text-xs text-amber-700">PV non signé</span>
          )}
        </div>
      )}
      {!peutAvancer && (
        <p className="mt-3 text-xs text-navy-900/40">
          Seule la direction arrête et diffuse les bulletins.
        </p>
      )}
    </Carte>
  );
}

// =====================================================================
//  Toutes les classes d'une période (lot 3 de l'audit du 31/10/2026)
//
//  Valider puis publier une période se faisait classe par classe : plus de
//  soixante clics par trimestre pour douze classes. Cette vue montre l'état
//  de chaque classe et fait le geste pour toutes celles qui sont PRÊTES.
//  Le tri entre « prête » et « à reprendre » est dans `planPeriode`
//  (circuitBulletin.js) ; l'écriture reste `avancer_bulletins`, classe par
//  classe, avec ses droits (mig. 166/185) : aucune écriture en masse côté base.
// =====================================================================
function VueToutesClasses({ ecoleId, classes, annee, periodes, periodeId, setPeriodeId,
                            matieres, notation, confirmer, toast, onOuvrir }) {
  const [lignes, setLignes] = useState(null);
  const [enCours, setEnCours] = useState(false);
  //  Faux tant que la vérification des notes n'est pas revenue : rien ne se
  //  publie sur un contrôle qui n'a pas encore eu lieu.
  const [verifie, setVerifie] = useState(false);
  const [tour, setTour] = useState(0); // relance la lecture après une action

  useEffect(() => {
    let vivant = true;
    setLignes(null); setVerifie(false);
    if (!periodeId || !annee?.id || classes.length === 0) { setLignes([]); return undefined; }
    api.etatBulletinsPeriode(ecoleId, classes, annee.id, periodeId, matieres, notation,
      (premiers) => { if (vivant) setLignes(premiers); })
      .then((l) => { if (vivant) { setLignes(l); setVerifie(true); } })
      .catch((e) => { if (vivant) { setLignes([]); toast.erreur(e.message); } });
    return () => { vivant = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ecoleId, periodeId, annee?.id, classes, matieres.length, notation?.bareme, tour]);

  const plan = planPeriode(lignes || []);
  const noms = (cs) => cs.map((c) => c.libelle).join(", ");

  //  Classe par classe, en continuant si l'une échoue : le compte rendu dit
  //  ce qui est passé et ce qui a échoué, nommément.
  async function avancerTout(cs, statut, verbe) {
    setEnCours(true);
    const ok = []; const ko = [];
    let n = 0;
    for (const c of cs) {
      try { n += await api.avancerBulletins(c.id, periodeId, statut); ok.push(c); }
      catch (e) { ko.push(`${c.libelle} (${e.message})`); }
    }
    setEnCours(false);
    if (ok.length) toast.succes(`${n} bulletin(s) ${verbe} — ${ok.length} classe(s).`);
    if (ko.length) toast.erreur(`Échec : ${ko.join(" ; ")}`);
    setTour((t) => t + 1);
  }

  async function valider() {
    if (!(await confirmer({
      titre: "Valider les bulletins",
      message: `Les bulletins de ${plan.aValider.length} classe(s) seront arrêtés : ${noms(plan.aValider)}. Les familles ne les voient pas encore.`,
      confirmer: "Valider",
    }))) return;
    avancerTout(plan.aValider, "valide", "validé(s)");
  }

  async function publier() {
    const message = [
      `Les bulletins de ${plan.aPublier.length} classe(s) seront visibles des familles : ${noms(plan.aPublier)}.`,
      plan.sansPV.length ? ` ⚠️ PV non signé pour : ${noms(plan.sansPV)}.` : "",
      plan.exclues.length ? ` Non publiées (à reprendre dans la classe) : ${plan.exclues.map((x) => x.classe.libelle).join(", ")}.` : "",
    ].join("");
    if (!(await confirmer({ titre: "Publier aux parents", message, confirmer: "Publier" }))) return;
    avancerTout(plan.aPublier, "publie", "publié(s) aux parents");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <Sel label="Période" value={periodeId} onChange={setPeriodeId} options={periodes.map((p) => [p.id, p.libelle])} />
        {lignes && (
          <div className="flex flex-wrap gap-2">
            <Bouton onClick={valider} disabled={enCours || plan.aValider.length === 0}>
              ✓ Valider {plan.aValider.length} classe(s) en brouillon
            </Bouton>
            <Bouton variante="or" onClick={publier} disabled={enCours || !verifie || plan.aPublier.length === 0}>
              {verifie ? `📤 Publier ${plan.aPublier.length} classe(s) validée(s)` : "Contrôle des notes…"}
            </Bouton>
          </div>
        )}
      </div>

      {verifie && plan.exclues.length > 0 && (
        <Alerte ton="or">
          {plan.exclues.length} classe(s) ne partiront pas avec la publication groupée :{" "}
          {plan.exclues.map((x) => `${x.classe.libelle} (${x.raison})`).join(" · ")}. Ouvrez-les pour les reprendre.
        </Alerte>
      )}

      <Carte className="overflow-hidden">
        {lignes === null ? (
          <div className="p-4"><SkeletonListe lignes={6} /></div>
        ) : lignes.length === 0 ? (
          <EtatVide icone="🎓" titre="Aucune classe">Choisissez une période.</EtatVide>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-navy-900/[0.03] text-navy-900/60">
                <tr>
                  <th className="px-5 py-3 font-medium">Classe</th>
                  <th className="px-5 py-3 font-medium">État</th>
                  <th className="px-5 py-3 font-medium">PV</th>
                  <th className="px-5 py-3 font-medium">Contrôle des notes</th>
                  <th className="px-5 py-3 text-right font-medium">Lus</th>
                  <th className="px-5 py-3"><span className="sr-only">Ouvrir</span></th>
                </tr>
              </thead>
              <tbody>
                {lignes.map(({ classe, etat, perimes, erreur }) => {
                  const g = etat ? etatGlobal(etat) : { total: 0 };
                  const sign = etat ? etatSignatures(etat.signatures) : null;
                  return (
                    <tr key={classe.id} className="border-t border-navy-900/5 hover:bg-creme/60">
                      <td className="px-5 py-3 font-medium text-navy-900">{classe.libelle}</td>
                      <td className="px-5 py-3">
                        {erreur ? <span className="text-xs text-rose-700">lecture impossible</span>
                          : g.total === 0 ? <span className="text-xs text-navy-900/55">Rien d&apos;enregistré</span>
                          : g.melange ? <Badge ton="warning">{g.total} · états mélangés</Badge>
                          : <Badge ton={TON[g.etat] || "neutre"}>{LIBELLES[g.etat]} · {g.total}</Badge>}
                      </td>
                      <td className="px-5 py-3 text-xs">
                        {g.total === 0 ? "" : sign?.complet
                          ? <span className="text-emerald-700">✓ signé</span>
                          : <span className="text-amber-700">{sign?.manquantes ?? 2} signature(s) manquante(s)</span>}
                      </td>
                      <td className="px-5 py-3 text-xs">
                        {!verifie && etat && (etat.valide + etat.publie) > 0 ? <span className="text-navy-900/55">vérification…</span>
                          : perimes === undefined ? <span className="text-navy-900/40">—</span>
                          : perimes === null ? <span className="text-rose-700">vérification impossible</span>
                          : perimes.nb > 0 ? <span className="font-medium text-rose-700">⚠️ {perimes.nb} écart(s)</span>
                          : <span className="text-emerald-700">✓ à jour</span>}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-navy-900/60">
                        {etat?.publie ? `${etat.consultes}/${etat.publie}` : ""}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button type="button" onClick={() => onOuvrir(classe.id)} className="text-sm text-navy-700 hover:text-or-600">Ouvrir →</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Carte>
      <p className="text-xs text-navy-900/55">
        Une classe sans bulletin enregistré se prépare dans « Une classe » : Calculer, puis Enregistrer.
        La publication groupée n&apos;envoie que des classes entièrement validées dont les bulletins correspondent aux notes.
      </p>
    </div>
  );
}
