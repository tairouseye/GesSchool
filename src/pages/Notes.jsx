import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/contextes/AuthContext.jsx";
import { EnTete } from "@/composants/Layout.jsx";
import { Bouton, Champ, Carte, Alerte, Modale, EtatVide, SansAnnee } from "@/composants/ui.jsx";
import * as api from "@/lib/bulletins.js";
import { getAnneeCourante, getClasses, getMatieres } from "@/lib/academique.js";
import { getMonEnseignant, getMesClasses, getMesMatieresParClasse, matieresAutorisees } from "@/lib/appel.js";
import { voitToutesClasses } from "@/lib/permissions.js";
import { periodeDeReference } from "@/lib/dashboard.js";
import { isoJour } from "@/lib/apercuEnfant.js";
import { useConfirm, useToast } from "@/composants/Feedback.jsx";
import { dateFr } from "@/lib/dates.js";
import { notesModifiees, nbModifiees, lireBrouillon, ecrireBrouillon, effacerBrouillon, erreurNote, lireNote, collerNotes } from "@/lib/saisieNotes.js";

const TYPES = ["devoir", "composition", "examen", "interro", "tp", "oral", "projet"];

// Phase 1 — Module 2 : saisie des notes.
// La dernière classe / matière saisie, par école, sur ce poste.
const cleDernier = (ecoleId) => `notes_dernier_${ecoleId}`;
function lireDernier(ecoleId) {
  try { return JSON.parse(localStorage.getItem(cleDernier(ecoleId)) || "{}") || {}; } catch { return {}; }
}
function ecrireDernier(ecoleId, v) {
  try { localStorage.setItem(cleDernier(ecoleId), JSON.stringify(v)); } catch { /* ignoré */ }
}

export default function Notes() {
  const { ecoleId, roles, profil, utilisateur } = useAuth();
  const toutVoir = voitToutesClasses(roles);
  const confirmer = useConfirm();
  const toast = useToast();
  // Afficher aussi les évaluations archivées, pour pouvoir les réactiver.
  const [voirArchivees, setVoirArchivees] = useState(false);
  const [mesMatieres, setMesMatieres] = useState({});
  const [annee, setAnnee] = useState(null);
  const [classes, setClasses] = useState([]);
  const [periodes, setPeriodes] = useState([]);
  const [matieres, setMatieres] = useState([]);
  const [classeId, setClasseId] = useState("");
  const [periodeId, setPeriodeId] = useState("");
  const [matiereId, setMatiereId] = useState("");
  //  `?classe=&matiere=&periode=` : « Ma journée » ouvre l'évaluation à compléter.
  const [params] = useSearchParams();
  const [evaluations, setEvaluations] = useState([]);
  const [evalActive, setEvalActive] = useState(null);
  const [erreur, setErreur] = useState("");
  const [modale, setModale] = useState(false);
  //  Des notes tapées mais pas encore enregistrées (signalé par la grille).
  const [aPerdre, setAPerdre] = useState(false);
  //  Règle de l'école pour un élève absent à une évaluation (mig. 239).
  const [absZero, setAbsZero] = useState(false);

  //  Changer de classe, de période, de matière ou d'évaluation démonte la
  //  grille : on demande d'abord, au lieu de perdre la saisie en silence.
  const siRienAPerdre = (action) => async (...args) => {
    if (aPerdre) {
      const ok = await confirmer({
        titre: "Notes non enregistrées",
        message: "Des notes saisies n'ont pas été enregistrées. Si vous continuez, elles seront perdues.",
        confirmer: "Continuer sans enregistrer",
      });
      if (!ok) return;
      if (evalActive) effacerBrouillon(evalActive.id);
      setAPerdre(false);
    }
    action(...args);
  };

  useEffect(() => {
    (async () => {
      try {
        const an = await getAnneeCourante(ecoleId);
        setAnnee(an);
        const [per, mat] = await Promise.all([
          api.getPeriodes(ecoleId, an?.id),
          getMatieres(ecoleId),
        ]);
        api.getNotationConfig(ecoleId).then((c) => setAbsZero(c.absence_non_justifiee === "zero")).catch(() => {});
        // L'enseignant ne saisit des notes que dans SES classes, et pour les
        // seules matières qu'il y enseigne.
        let cls;
        if (toutVoir) {
          cls = await getClasses(ecoleId, an?.id);
        } else {
          const ens = await getMonEnseignant(ecoleId, profil?.id, utilisateur?.email);
          cls = await getMesClasses(ecoleId, an?.id, ens?.id);
          setMesMatieres(await getMesMatieresParClasse(ecoleId, an?.id, ens?.id));
        }
        setClasses(cls);
        setPeriodes(per);
        setMatieres(mat);
        const perVoulue = per.find((p) => p.id === params.get("periode"));
        //  Sans période demandée : celle en cours (même règle que le tableau
        //  de bord), et non plus toujours la première de l'année.
        const perDefaut = perVoulue || periodeDeReference(per, isoJour(new Date())).reference;
        if (perDefaut) setPeriodeId(perDefaut.id);
        if (cls.some((c) => c.id === params.get("classe"))) {
          setClasseId(params.get("classe"));
          if (params.get("matiere")) setMatiereId(params.get("matiere"));
        } else {
          //  Sans lien : la dernière classe et la dernière matière saisies sur
          //  ce poste, ou la seule classe de l'enseignant (test du 09/11/2026 :
          //  trois listes à choisir avant de voir le moindre tableau).
          const dernier = lireDernier(ecoleId);
          const classe = cls.find((c) => c.id === dernier.classe) || (cls.length === 1 ? cls[0] : null);
          if (classe) {
            setClasseId(classe.id);
            if (classe.id === dernier.classe && dernier.matiere) setMatiereId(dernier.matiere);
          }
        }
      } catch (e) {
        setErreur(e.message);
      }
    })();
  }, [ecoleId, profil?.id, utilisateur?.email, toutVoir]);

  useEffect(() => {
    if (classeId) ecrireDernier(ecoleId, { classe: classeId, matiere: matiereId });
  }, [ecoleId, classeId, matiereId]);

  // Matières proposées pour la classe choisie (restreintes pour un enseignant).
  const matieresVisibles = matieresAutorisees(matieres, mesMatieres, classeId, toutVoir);

  // Changer de classe peut rendre la matière choisie interdite → on la vide.
  useEffect(() => {
    if (matiereId && !matieresVisibles.some((m) => m.id === matiereId)) setMatiereId("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classeId, matieresVisibles.length]);

  const chargerEvals = useCallback(async () => {
    if (!classeId || !periodeId || !matiereId) {
      setEvaluations([]);
      return;
    }
    setErreur("");
    try {
      setEvaluations(await api.getEvaluations(ecoleId, classeId, periodeId, matiereId, { archivees: voirArchivees }));
    } catch (e) {
      setErreur(e.message);
    }
  }, [ecoleId, classeId, periodeId, matiereId, voirArchivees]);

  // Archiver retire des moyennes SANS perdre les notes ; c'est réversible.
  async function basculerArchive(ev, actif) {
    try {
      await api.archiverEvaluation(ev.id, actif);
      toast.succes(actif ? "Évaluation réactivée." : "Évaluation archivée — retirée des moyennes.");
      if (evalActive?.id === ev.id) setEvalActive(null);
      chargerEvals();
    } catch (e) { toast.erreur(e); }
  }

  // Supprimer : la base REFUSE dès qu'une note existe et dit combien
  // (migration 160). On n'anticipe pas ce refus côté écran — ce serait une
  // seconde règle à maintenir, et c'est la base qui fait foi.
  async function retirer(ev) {
    const quoi = `${ev.type}${ev.libelle ? ` — ${ev.libelle}` : ""}`;
    if (!(await confirmer({
      titre: "Supprimer l'évaluation",
      message: `« ${quoi} » sera définitivement supprimée. Si elle porte déjà des notes, la suppression sera refusée : archivez-la plutôt.`,
      confirmer: "Supprimer",
    }))) return;
    try {
      await api.supprimerEvaluation(ev.id);
      toast.succes("Évaluation supprimée.");
      if (evalActive?.id === ev.id) setEvalActive(null);
      chargerEvals();
    } catch (e) { toast.erreur(e); }
  }

  useEffect(() => {
    setEvalActive(null);
    chargerEvals();
  }, [chargerEvals]);

  const pret = classeId && periodeId && matiereId;
  //  🔒 Période clôturée par la direction (mig. 239) : tout est en lecture.
  const perActive = periodes.find((p) => p.id === periodeId);
  const fermee = !!perActive?.cloturee;

  return (
    <>
      <EnTete titre="Saisie des notes" sousTitre={annee ? `Année ${annee.libelle}` : ""} />
      <div className="space-y-5 p-8">
        <Alerte ton="erreur">{erreur}</Alerte>
        {!annee && <SansAnnee />}

        {/* Sélecteurs */}
        <div className="flex flex-wrap gap-3">
          <Selecteur label="Classe" value={classeId} onChange={siRienAPerdre(setClasseId)} options={classes.map((c) => [c.id, c.libelle])} />
          <Selecteur label="Période" value={periodeId} onChange={siRienAPerdre(setPeriodeId)} options={periodes.map((p) => [p.id, p.libelle])} />
          <Selecteur label="Matière" value={matiereId} onChange={siRienAPerdre(setMatiereId)} options={matieresVisibles.map((m) => [m.id, m.libelle])} />
        </div>

        {fermee && (
          <p className="rounded-xl border border-navy-900/10 bg-navy-900/[0.03] px-4 py-2.5 text-sm text-navy-900/70">
            🔒 <b>{perActive.libelle}</b> est clôturée par la direction : les notes se consultent mais ne se modifient plus.
            Pour une correction, demandez à la direction de rouvrir la période.
          </p>
        )}

        {!pret ? (
          <Carte className="p-8 text-sm text-navy-900/50">
            Choisissez une classe, une période et une matière.
            {classes.length === 0 && (toutVoir
              ? " (Aucune classe — créez-en dans « Niveaux & classes ».)"
              : " (Aucune classe ne vous est affectée cette année — voyez avec la direction.)")}
            {classes.length > 0 && matieres.length === 0 && " (Aucune matière — ajoutez-en dans « Niveaux & classes ».)"}
          </Carte>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Évaluations */}
            <Carte className="p-5 lg:col-span-1">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display font-semibold text-navy-900">Évaluations</h3>
                <div className="flex items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-navy-900/50">
                    <input type="checkbox" checked={voirArchivees} onChange={(e) => setVoirArchivees(e.target.checked)} />
                    archivées
                  </label>
                  <Bouton variante="fantome" className="px-3 py-1.5 text-xs" onClick={() => setModale(true)} disabled={fermee}>
                    + Ajouter
                  </Bouton>
                </div>
              </div>
              {evaluations.length === 0 ? (
                <p className="text-sm text-navy-900/40">Aucune évaluation.</p>
              ) : (
                <ul className="space-y-2">
                  {evaluations.map((ev) => (
                    <li key={ev.id} className={ev.actif === false ? "opacity-60" : ""}>
                      <button
                        onClick={() => { if (evalActive?.id !== ev.id) siRienAPerdre(setEvalActive)(ev); }}
                        className={`w-full rounded-xl border p-3 text-left text-sm transition ${
                          evalActive?.id === ev.id ? "border-or-500 bg-or-500/10" : "border-navy-900/10 hover:border-navy-900/30"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium capitalize text-navy-900">
                            {ev.type}
                            {ev.actif === false && (
                              <span className="ml-2 rounded-full bg-navy-900/10 px-2 py-0.5 text-[10px] font-medium text-navy-900/60">
                                archivée
                              </span>
                            )}
                          </span>
                          <span className="font-mono text-xs text-navy-900/50">/{ev.bareme} · coef {ev.coefficient}</span>
                        </div>
                        {ev.libelle && <p className="text-xs text-navy-900/50">{ev.libelle}</p>}
                        {ev.date_eval && <p className="font-mono text-[11px] text-navy-900/40">{dateFr(ev.date_eval)}</p>}
                      </button>
                      {!fermee && <div className="mt-1 flex justify-end gap-3 px-1">
                        {ev.actif === false ? (
                          <button onClick={() => basculerArchive(ev, true)} className="text-[11px] font-medium text-emerald-700 hover:underline">
                            réactiver
                          </button>
                        ) : (
                          <button onClick={() => basculerArchive(ev, false)} className="text-[11px] text-navy-900/50 hover:text-navy-900">
                            archiver
                          </button>
                        )}
                        <button onClick={() => retirer(ev)} className="text-[11px] text-rose-700 hover:underline">
                          supprimer
                        </button>
                      </div>}
                    </li>
                  ))}
                </ul>
              )}
            </Carte>

            {/* Grille de notes */}
            <div className="lg:col-span-2">
              {evalActive ? (
                <GrilleNotes
                  ecoleId={ecoleId}
                  classeId={classeId}
                  anneeId={annee.id}
                  evaluation={evalActive}
                  onErreur={setErreur}
                  onModifie={setAPerdre}
                  fermee={fermee}
                  absZero={absZero}
                />
              ) : (
                <Carte className="grid h-full place-items-center p-10 text-sm text-navy-900/40">
                  Sélectionnez une évaluation pour saisir les notes.
                </Carte>
              )}
            </div>
          </div>
        )}
      </div>

      <ModaleEvaluation
        ouvert={modale}
        onFermer={() => setModale(false)}
        onCreer={async (ev) => {
          setErreur("");
          try {
            await api.creerEvaluation(ecoleId, { ...ev, classe_id: classeId, periode_id: periodeId, matiere_id: matiereId });
            setModale(false);
            chargerEvals();
          } catch (e) {
            setErreur(e.message);
          }
        }}
      />
    </>
  );
}

function Selecteur({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-navy-900/50">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-xl border border-navy-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-or-500"
      >
        <option value="">— Choisir —</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
}

function GrilleNotes({ ecoleId, classeId, anneeId, evaluation, onErreur, onModifie, fermee = false, absZero = false }) {
  const [eleves, setEleves] = useState([]);
  const [valeurs, setValeurs] = useState({}); // eleve_id -> {valeur, absent}
  //  Ce qui est en base (lu ou enregistré) : la référence du « non enregistré ».
  const [initiales, setInitiales] = useState({});
  const [chargement, setChargement] = useState(true);
  const [enregistre, setEnregistre] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [brouillonRendu, setBrouillonRendu] = useState(false);

  useEffect(() => {
    let vivant = true;
    (async () => {
      setChargement(true);
      setEnregistre(false);
      setBrouillonRendu(false);
      try {
        const els = await api.getElevesClasse(ecoleId, classeId, anneeId);
        const notes = await api.getNotesEvaluation(evaluation.id);
        if (!vivant) return;
        setEleves(els);
        const v = {};
        for (const n of notes) v[n.eleve_id] = { valeur: n.valeur ?? "", absent: n.absent };
        setInitiales(v);
        //  Une saisie quittée sans enregistrer (clic dans le menu, onglet
        //  fermé) est rendue telle quelle — seulement si elle diffère encore
        //  de ce qui est en base.
        const b = lireBrouillon(evaluation.id);
        if (b && notesModifiees(v, b.valeurs)) { setValeurs(b.valeurs); setBrouillonRendu(true); }
        else { setValeurs(v); effacerBrouillon(evaluation.id); }
      } catch (e) {
        if (vivant) onErreur(e.message);
      } finally {
        if (vivant) setChargement(false);
      }
    })();
    return () => { vivant = false; };
  }, [ecoleId, classeId, anneeId, evaluation.id, onErreur]);

  const modifie = !chargement && notesModifiees(initiales, valeurs);
  const nbNonEnregistrees = modifie ? nbModifiees(initiales, valeurs) : 0;

  //  Le parent doit savoir s'il y a des notes à perdre avant de changer de
  //  classe, de matière ou d'évaluation.
  useEffect(() => { onModifie?.(modifie); }, [modifie, onModifie]);
  useEffect(() => () => onModifie?.(false), [onModifie]);

  //  Brouillon sur ce poste, et avertissement du navigateur à la fermeture.
  useEffect(() => {
    if (chargement) return;
    if (modifie) ecrireBrouillon(evaluation.id, valeurs);
    else effacerBrouillon(evaluation.id);
  }, [modifie, valeurs, chargement, evaluation.id]);
  useEffect(() => {
    if (!modifie) return;
    const avertir = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", avertir);
    return () => window.removeEventListener("beforeunload", avertir);
  }, [modifie]);

  function abandonnerBrouillon() {
    effacerBrouillon(evaluation.id);
    setValeurs(initiales);
    setBrouillonRendu(false);
  }

  const maj = (eleveId, patch) => {
    setEnregistre(false);
    setValeurs((s) => ({ ...s, [eleveId]: { ...s[eleveId], ...patch } }));
  };

  //  ⌨️ Au clavier (lot 5.1) : Entrée ou ↓ passe à l'élève suivant, ↑ au
  //  précédent. On saisit une classe entière sans toucher la souris.
  const allerA = (i) => {
    const el = document.querySelector(`[data-note-index="${i}"]`);
    if (el) { el.focus(); el.select?.(); }
  };
  const auClavier = (i) => (ev) => {
    if (ev.key === "Enter" || ev.key === "ArrowDown") { ev.preventDefault(); allerA(i + 1); }
    else if (ev.key === "ArrowUp") { ev.preventDefault(); allerA(i - 1); }
  };
  //  📋 Coller une colonne d'Excel : la première case reçoit la première
  //  valeur, et ainsi de suite vers le bas (« abs » = absent).
  const [colle, setColle] = useState("");
  const coller = (i) => (ev) => {
    const cases = collerNotes(ev.clipboardData?.getData("text") ?? "");
    if (!cases) return;                       // un simple nombre : collage ordinaire
    ev.preventDefault();
    const cibles = eleves.slice(i, i + cases.length);
    setEnregistre(false);
    setValeurs((s) => {
      const n = { ...s };
      cibles.forEach((e, k) => { n[e.id] = { ...n[e.id], ...cases[k] }; });
      return n;
    });
    const reste = cases.length - cibles.length;
    setColle(`${cibles.length} note${cibles.length > 1 ? "s" : ""} collée${cibles.length > 1 ? "s" : ""}${reste > 0 ? ` — ${reste} valeur${reste > 1 ? "s" : ""} en trop ignorée${reste > 1 ? "s" : ""} (plus d'élèves dans la liste)` : ""}. Vérifiez, puis enregistrez.`);
  };

  async function enregistrer() {
    if (eleves.some((e) => { const v = valeurs[e.id] || {}; return !v.absent && erreurNote(v.valeur, evaluation.bareme); })) return;
    setEnCours(true);
    onErreur("");
    try {
      const notes = eleves.map((e) => {
        const v = valeurs[e.id] || {};
        return {
          eleve_id: e.id,
          absent: !!v.absent,
          valeur: v.absent ? null : lireNote(v.valeur),   // « 12,5 » accepté
        };
      });
      await api.enregistrerNotes(ecoleId, evaluation.id, notes);
      //  Ce qui vient d'être enregistré devient la nouvelle référence.
      setInitiales(valeurs);
      effacerBrouillon(evaluation.id);
      setBrouillonRendu(false);
      setEnregistre(true);
    } catch (e) {
      onErreur(e.message);
    } finally {
      setEnCours(false);
    }
  }

  //  Une note hors barème est signalée sous sa case et bloque l'enregistrement :
  //  la base la refuserait de toute façon (mig. 236), mais avec la saisie entière.
  const erreurDe = (id) => { const v = valeurs[id] || {}; return v.absent ? null : erreurNote(v.valeur, evaluation.bareme); };
  const nbErreurs = eleves.filter((e) => erreurDe(e.id)).length;

  if (chargement) return <Carte className="p-8 text-sm text-navy-900/50">Chargement…</Carte>;

  return (
    <Carte className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-navy-900/10 px-5 py-3">
        <p className="text-sm font-medium text-navy-900">
          {eleves.length} élève(s) · barème /{evaluation.bareme}
        </p>
        <div className="flex items-center gap-3">
          {modifie
            ? <span className="text-xs font-semibold text-or-600">● {nbNonEnregistrees} note{nbNonEnregistrees > 1 ? "s" : ""} non enregistrée{nbNonEnregistrees > 1 ? "s" : ""}</span>
            : enregistre && <span className="text-xs text-emerald-700">✓ Enregistré</span>}
          <Bouton onClick={enregistrer} disabled={fermee || enCours || nbErreurs > 0}>{fermee ? "🔒 Clôturée" : enCours ? "…" : "Enregistrer"}</Bouton>
        </div>
      </div>
      {nbErreurs > 0 && (
        <p className="border-b border-rose-300 bg-rose-50 px-5 py-2.5 text-sm text-rose-700">
          {nbErreurs} note{nbErreurs > 1 ? "s sont" : " est"} hors barème (de 0 à {evaluation.bareme}) : corrigez-{nbErreurs > 1 ? "les" : "la"} pour enregistrer.
        </p>
      )}
      {brouillonRendu && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-or-500/30 bg-or-500/10 px-5 py-2.5 text-sm text-navy-900">
          <span>Une saisie non enregistrée a été retrouvée sur ce poste. Vérifiez-la puis enregistrez.</span>
          <button onClick={abandonnerBrouillon} className="text-xs font-medium text-rose-700 hover:underline">
            Abandonner cette saisie
          </button>
        </div>
      )}
      {colle && (
        <p className="border-b border-emerald-300 bg-emerald-50 px-5 py-2 text-sm text-emerald-800">📋 {colle}</p>
      )}
      {eleves.length > 0 && !fermee && (
        <p className="border-b border-navy-900/5 px-5 py-2 text-xs text-navy-900/50">
          ⌨️ <b>Entrée</b> passe à l&apos;élève suivant. 📋 Vous pouvez <b>coller une colonne d&apos;Excel</b> dans la première case : les notes se répartissent vers le bas (« abs » = absent).
        </p>
      )}
      {eleves.length > 0 && (
        <p className="border-b border-navy-900/5 px-5 py-2 text-xs text-navy-900/50">
          {absZero
            ? "Élève absent : sa note compte 0, sauf si l'absence de ce jour est justifiée en vie scolaire (règle de l'école)."
            : "Élève absent : cette évaluation ne compte pas dans sa moyenne (règle de l'école)."}
        </p>
      )}
      {eleves.length === 0 ? (
        <EtatVide icone="✎" titre="Aucun élève inscrit">Inscrivez des élèves dans cette classe pour saisir les notes.</EtatVide>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="bg-navy-900/[0.03] text-navy-900/50">
            <tr>
              <th className="px-5 py-2 font-medium">Élève</th>
              <th className="px-5 py-2 text-center font-medium">Absent</th>
              <th className="px-5 py-2 text-right font-medium">Note /{evaluation.bareme}</th>
            </tr>
          </thead>
          <tbody>
            {eleves.map((e, i) => {
              const v = valeurs[e.id] || {};
              const err = erreurDe(e.id);
              return (
                <tr key={e.id} className="border-t border-navy-900/5">
                  <td className="px-5 py-2 font-medium text-navy-900">{e.prenom} {e.nom}</td>
                  <td className="px-5 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={!!v.absent}
                      disabled={fermee}
                      onChange={(ev) => maj(e.id, { absent: ev.target.checked })}
                    />
                  </td>
                  <td className="px-5 py-2 text-right">
                    <input
                      inputMode="decimal"
                      disabled={fermee || v.absent}
                      value={v.absent ? "" : v.valeur ?? ""}
                      //  Plus rien n'est effacé en silence (lot 5.5) : ce qui
                      //  n'est pas un nombre est signalé sous la case.
                      onChange={(ev) => maj(e.id, { valeur: ev.target.value })}
                      onKeyDown={auClavier(i)}
                      onPaste={coller(i)}
                      data-note-index={i}
                      placeholder="—"
                      aria-invalid={err ? true : undefined}
                      aria-label={`Note de ${e.prenom} ${e.nom}`}
                      className={`w-20 rounded-lg border bg-white px-2 py-1 text-right font-mono text-sm outline-none disabled:bg-creme ${err ? "border-rose-500 text-rose-700 focus:border-rose-500" : "border-navy-900/15 focus:border-or-500"}`}
                    />
                    {err && <p className="mt-0.5 text-[11px] font-medium text-rose-700">{err}</p>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Carte>
  );
}

function ModaleEvaluation({ ouvert, onFermer, onCreer }) {
  const [f, setF] = useState({ type: "devoir", libelle: "", bareme: "20", coefficient: "1", date_eval: "" });
  const maj = (k, v) => setF((s) => ({ ...s, [k]: v }));
  //  Le coefficient n'est plus nettoyé en silence (lot 5.5) : on dit ce qui ne va pas.
  const coef = lireNote(f.coefficient);
  const erreurCoef = coef === null ? null : Number.isNaN(coef) || coef <= 0 ? "Tapez un nombre, par exemple 1, 2 ou 0,5." : null;
  return (
    <Modale ouvert={ouvert} onFermer={onFermer} titre="Nouvelle évaluation">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (erreurCoef) return;
          onCreer({
            type: f.type,
            libelle: f.libelle.trim() || null,
            bareme: Number(f.bareme) || 20,
            coefficient: coef || 1,
            date_eval: f.date_eval || null,
          });
        }}
      >
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-navy-900/70">Type</span>
          <select
            value={f.type} onChange={(e) => maj("type", e.target.value)}
            className="w-full rounded-xl border border-navy-900/15 bg-white px-4 py-2.5 text-sm capitalize outline-none focus:border-or-500"
          >
            {TYPES.map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
          </select>
        </label>
        <Champ label="Libellé (optionnel)" value={f.libelle} onChange={(e) => maj("libelle", e.target.value)} placeholder="Devoir n°1" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-navy-900/70">Noté sur</span>
            <select value={f.bareme} onChange={(e) => maj("bareme", e.target.value)}
              className="w-full rounded-xl border border-navy-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-or-500">
              {["5", "10", "20", "30", "40", "50", "100"].map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </label>
          <div>
            <Champ label="Coefficient" value={f.coefficient} inputMode="decimal" onChange={(e) => maj("coefficient", e.target.value)} />
            {erreurCoef && <p className="mt-1 text-xs text-rose-700">{erreurCoef}</p>}
          </div>
          <Champ label="Date" type="date" value={f.date_eval} onChange={(e) => maj("date_eval", e.target.value)} />
        </div>
        <div className="flex justify-end gap-2">
          <Bouton type="button" variante="fantome" onClick={onFermer}>Annuler</Bouton>
          <Bouton type="submit" disabled={!!erreurCoef}>Créer</Bouton>
        </div>
      </form>
    </Modale>
  );
}
