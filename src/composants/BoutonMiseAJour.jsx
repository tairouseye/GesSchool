import { useState } from "react";
import { chercherEtInstaller } from "@/composants/MiseAJour.jsx";
import { MESSAGES_MAJ } from "@/lib/verifierMaj.js";

// « Vérifier les mises à jour », à côté du numéro de version (espace parent).
export default function BoutonMiseAJour() {
  const [etat, setEtat] = useState(null);
  const occupe = etat === "recherche" || etat === "installation";
  return (
    <div className="pt-1">
      <button type="button" disabled={occupe} onClick={() => chercherEtInstaller(setEtat)}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-navy-900/15 bg-white px-4 text-sm font-semibold text-navy-900 hover:bg-navy-900/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-or-500 disabled:opacity-60">
        <span aria-hidden="true">🔄</span> Vérifier les mises à jour
      </button>
      <p role="status" aria-live="polite" className="mx-auto mt-1 max-w-xs text-sm text-navy-900/70">{etat ? MESSAGES_MAJ[etat] : ""}</p>
    </div>
  );
}
