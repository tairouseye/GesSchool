import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { mesNotifications, marquerLue, marquerToutesLues, mesEnfants } from "@/lib/parent.js";
//  L'interrupteur de notifications est partagé avec l'espace étudiant.
import ActivationPush from "@/composants/ActivationPush.jsx";
import { Alerte, Bouton, EtatVide, SkeletonListe } from "@/composants/ui.jsx";

const fmt = (d) =>
  d ? new Date(d).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

const ICONE = (titre = "") => {
  if (/bulletin/i.test(titre)) return "🎓";
  if (/note/i.test(titre)) return "📘";
  if (/absence|retard/i.test(titre)) return "🚫";
  if (/facture/i.test(titre)) return "💳";
  return "🔔";
};

//  Où mène une alerte. Possible depuis que la rubrique d'un enfant est dans
//  l'adresse : avant, une alerte « Nouvelle facture » laissait le parent
//  chercher l'enfant, puis la tuile Paiements. Catégories posées par la base
//  (_notifier_parents, migration 112 et suivantes) ; inconnue → pas de lien.
const RUBRIQUE_DE = { note: "notes", bulletin: "bulletins", absence: "absences", facture: "paiements", transport: "transport", annonce: "annonces" };
function lienAlerte(n) {
  if (n.categorie === "message") return "/parent/messages";
  const r = RUBRIQUE_DE[n.categorie];
  return n.eleve_id && r ? `/parent/enfant/${n.eleve_id}/${r}` : null;
}

export default function ParentNotifications() {
  const [items, setItems] = useState([]);
  const [enfants, setEnfants] = useState([]);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(true);
  //  La liste n'a JAMAIS pu être lue : on ne dit pas « Aucune alerte ».
  const [echec, setEchec] = useState(false);
  const [action, setAction] = useState(null); // id en cours de marquage, ou "toutes"

  const recharger = async () => {
    // Les notifications portent `eleve_id` mais pas le nom de l'enfant :
    // la table `eleves` est fermée au parent. On le retrouve par
    // `mes_enfants`, qu'il a déjà le droit de lire.
    //  ⚠️ `allSettled` : les noms des enfants sont un complément. Leur échec
    //  ne doit pas empêcher d'afficher les alertes elles-mêmes.
    const [n, e] = await Promise.allSettled([mesNotifications(), mesEnfants()]);
    if (n.status === "fulfilled") {
      setItems(n.value); setEchec(false); setErreur("");
    } else {
      setErreur(n.reason?.message || "Erreur de chargement.");
      setEchec(true);
    }
    if (e.status === "fulfilled") setEnfants(e.value);
    setChargement(false);
  };

  // Marquer lu : l'échec se DIT (avant, la promesse rejetée était ignorée et
  // le bouton semblait sans effet).
  const marquer = async (cle, fn) => {
    setAction(cle); setErreur("");
    try { await fn(); await recharger(); }
    catch (er) { setErreur(er.message); }
    finally { setAction(null); }
  };

  useEffect(() => { recharger(); }, []);

  const nonLues = items.filter((n) => !n.lu).length;

  // ⚠️ Sans cela, un parent de trois enfants reçoit trois « Nouvelle note »
  // rigoureusement identiques et ne sait pas lesquelles concernent qui. Le
  // nom n'est affiché qu'à partir de deux enfants : avec un seul, il n'ajoute
  // rien et encombre.
  const nomEnfant = (eleveId) => {
    if (!eleveId || enfants.length < 2) return null;
    const e = enfants.find((x) => x.eleve_id === eleveId);
    return e ? `${e.prenom} ${e.nom}`.trim() : null;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900">Alertes</h1>
          <p className="text-sm text-navy-900/60">
            {chargement || echec ? "" : nonLues > 0 ? `${nonLues} nouvelle${nonLues > 1 ? "s" : ""}` : "Tout est à jour."}
          </p>
        </div>
        {nonLues > 0 && (
          <Bouton variante="fantome" disabled={action === "toutes"} onClick={() => marquer("toutes", marquerToutesLues)}>
            {action === "toutes" ? "…" : "Tout marquer comme lu"}
          </Bouton>
        )}
      </div>

      <Alerte ton="erreur">{erreur}</Alerte>

      <ActivationPush onErreur={setErreur} />

      {chargement ? (
        <div role="status" aria-label="Chargement des alertes"><SkeletonListe lignes={4} /></div>
      ) : echec && items.length === 0 ? (
        <EtatVide icone="📶" titre="Les alertes n'ont pas pu être chargées"
          action={<Bouton onClick={() => { setChargement(true); recharger(); }}>Réessayer</Bouton>}>
          Vérifiez votre connexion, puis réessayez.
        </EtatVide>
      ) : items.length === 0 ? (
        <EtatVide icone="🔔" titre="Aucune alerte">Vous n'avez aucune notification pour le moment.</EtatVide>
      ) : (
        <div className="space-y-2">
          {items.map((n) => (
            <LigneAlerte key={n.id} alerte={n} occupe={action === n.id} onLue={() => marquer(n.id, () => marquerLue(n.id))}>
              <span aria-hidden="true" className="text-xl">{ICONE(n.titre)}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-navy-900">{n.titre}</p>
                  {nomEnfant(n.eleve_id) ? (
                    <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-[13px] font-medium text-sky-700">
                      {nomEnfant(n.eleve_id)}
                    </span>
                  ) : enfants.length > 1 && !n.eleve_id ? (
                    // Une alerte d'établissement ne vise aucun enfant : le
                    // dire évite que l'absence de nom passe pour un oubli.
                    <span className="rounded-full bg-navy-900/5 px-2 py-0.5 text-[13px] font-medium text-navy-900/70">
                      Toute l&apos;école
                    </span>
                  ) : null}
                  {!n.lu && <span className="rounded-full bg-or-500/15 px-2 py-0.5 text-[13px] font-medium text-or-600">nouveau</span>}
                </div>
                {n.message && <p className="text-sm text-navy-900/70">{n.message}</p>}
                <p className="mt-1 text-sm text-navy-900/60">{fmt(n.created_at)}</p>
              </div>
            </LigneAlerte>
          ))}
        </div>
      )}
    </div>
  );
}

//  Toute la ligne se touche : elle ouvre la rubrique et marque l'alerte lue.
//  Deux boutons par alerte (« Voir », « marquer lu ») demandaient de viser.
//  Sans rubrique où aller, la toucher la marque simplement lue.
function LigneAlerte({ alerte: n, occupe, onLue, children }) {
  const classe = `flex w-full items-start gap-3 rounded-2xl border border-navy-900/10 bg-white p-4 text-left ${n.lu ? "" : "border-l-4 border-l-or-500"}`;
  const lien = lienAlerte(n);
  if (lien) {
    return (
      <Link to={lien} onClick={() => { if (!n.lu) marquerLue(n.id).catch(() => {}); }} className={`${classe} transition active:scale-[.98]`}>
        {children}<span aria-hidden="true" className="self-center text-xl text-navy-900/60">›</span>
      </Link>
    );
  }
  if (n.lu) return <div className={classe}>{children}</div>;
  return <button type="button" onClick={onLue} disabled={occupe} title="Marquer comme lue" className={`${classe} transition active:scale-[.98] disabled:opacity-50`}>{children}</button>;
}
