import { useEffect, useState } from "react";
import { registerSW } from "virtual:pwa-register";
import { chercherMaj } from "@/lib/verifierMaj.js";

// GesSchool — « Une nouvelle version est disponible ».
//
// Demandé par le promoteur (27/10/2026) : prévenir l'utilisateur d'une mise à
// jour. Avant, le service worker se remplaçait en silence (autoUpdate) et
// l'écran restait sur l'ancienne version jusqu'à une ou deux actualisations —
// sans que personne sache qu'il y avait du neuf.
//
// Désormais (registerType « prompt », vite.config.js) la nouvelle version se
// télécharge, ATTEND, et ce bandeau propose de l'installer. « Plus tard » la
// laisse en attente : elle s'installera d'elle-même à la prochaine ouverture
// de l'appli. On vérifie au démarrage, au retour sur l'onglet et toutes les
// 30 minutes : une appli de téléphone reste ouverte des jours.
//
// 🔴 LE BOUTON RESTAIT SUR « … » (signalé le 01/11/2026). `updateSW(true)`
// envoie SKIP_WAITING puis attend l'événement « controlling » pour
// recharger. Cet événement ne vient pas si la nouvelle version a déjà été
// activée ailleurs (un autre onglet, une réouverture) ou si plus aucune
// version n'attend : la page restait figée. Désormais on parle DIRECTEMENT à
// la version en attente, on recharge au changement de contrôleur, et un
// filet recharge de toute façon au bout de 6 secondes.

//  Plus vite depuis le 17/12/2026 (« la mise à jour prend du temps ») :
//  vérification toutes les 5 minutes et au retour du réseau ; et sur la page
//  de connexion, où il n'y a rien à perdre, elle s'installe d'elle-même.
const INTERVALLE = 5 * 60 * 1000;
//  …sauf si quelqu'un est en train d'y taper (le rechargement effacerait).
const surConnexion = () => typeof window !== "undefined" && /^#\/connexion/.test(window.location.hash || "")
  && !document.querySelector("input:focus");
const FILET = 6000;
let miseAJour = null;            // un seul enregistrement (StrictMode monte deux fois)
let enregistrement = null;       // la ServiceWorkerRegistration, pour joindre la version en attente
const abonnes = new Set();

function enregistrer() {
  if (miseAJour || typeof window === "undefined") return;
  miseAJour = registerSW({
    immediate: true,
    onNeedRefresh() {
      if (surConnexion()) { installer(); return; }
      abonnes.forEach((f) => f(true));
    },
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      enregistrement = reg;
      const verifier = () => { if (navigator.onLine) reg.update().catch(() => {}); };
      setInterval(verifier, INTERVALLE);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") verifier();
      });
      window.addEventListener("online", verifier);
    },
  });
}

// Installe la version en attente, puis recharge — quoi qu'il arrive.
function installer() {
  let fait = false;
  const recharger = () => { if (!fait) { fait = true; window.location.reload(); } };
  navigator.serviceWorker?.addEventListener("controllerchange", recharger, { once: true });
  const attente = enregistrement?.waiting;
  if (attente) attente.postMessage({ type: "SKIP_WAITING" });
  else if (miseAJour) miseAJour(true).catch?.(() => {});
  //  Plus rien n'attend (déjà activée ailleurs) : la page n'a qu'à se recharger.
  if (!attente && !navigator.serviceWorker?.controller) recharger();
  setTimeout(recharger, FILET);
}

// Bouton « Vérifier les mises à jour » : cherche, télécharge et installe
// aussitôt. `suivre` reçoit chaque étape (clés de MESSAGES_MAJ).
export async function chercherEtInstaller(suivre) {
  suivre("recherche");
  enregistrement ||= await navigator.serviceWorker?.getRegistration().catch(() => null);
  const r = await chercherMaj(enregistrement, { enLigne: navigator.onLine, controlee: !!navigator.serviceWorker?.controller });
  if (r !== "prete") { suivre(r); return; }
  suivre("installation");
  installer();
}

export default function MiseAJour() {
  const [dispo, setDispo] = useState(false);
  const [masque, setMasque] = useState(false);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    abonnes.add(setDispo);
    enregistrer();
    return () => { abonnes.delete(setDispo); };
  }, []);

  if (!dispo || masque) return null;
  return (
    <div role="status" aria-live="polite"
      className="no-print fixed inset-x-4 bottom-4 z-[60] mx-auto flex max-w-md flex-wrap items-center gap-3 rounded-2xl bg-navy-900 px-4 py-3 text-creme shadow-xl sm:inset-x-auto sm:right-6">
      <span className="text-xl" aria-hidden>🔄</span>
      <p className="min-w-0 flex-1 text-sm">
        <b>Une nouvelle version est disponible.</b>
        <span className="block text-xs text-creme/70">{enCours ? "Installation… la page va se recharger." : "La mise à jour prend quelques secondes."}</span>
      </p>
      <div className="flex gap-2">
        {!enCours && (
          <button type="button" onClick={() => setMasque(true)}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-creme/70 hover:text-creme">
            Plus tard
          </button>
        )}
        <button type="button" disabled={enCours}
          onClick={() => { setEnCours(true); installer(); }}
          className="rounded-lg bg-or-500 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-or-400 disabled:opacity-60">
          {enCours ? "Installation…" : "Mettre à jour"}
        </button>
      </div>
    </div>
  );
}
