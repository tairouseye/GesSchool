// Moyenne de la classe et meilleure moyenne (mig. 250), sur le bulletin de
// l'école ET sur celui du parent : un seul composant, pour qu'ils ne divergent pas.
// `repere` vient de `reperesClasse` ; `null` = l'école ne l'affiche pas.
import { fmtMoyenne as fr } from "@/lib/presentationBulletin.js";

export default function ReperesClasse({ repere, bareme = 20 }) {
  if (!repere) return null;
  const cases = [
    [`Moyenne de la classe${repere.niveau ? ` (${repere.niveau})` : ""}`, repere.moyenne],
    ["Meilleure moyenne", repere.meilleure],
  ];
  return (
    <div className="mt-4 grid grid-cols-2 gap-4">
      {cases.map(([titre, v]) => (
        <div key={titre} className="rounded-xl border border-navy-900/15 p-4">
          <p className="text-sm text-navy-900/60">{titre}</p>
          <p className="font-display text-xl font-bold text-navy-900">{fr(v)}<span className="text-sm font-normal">/{bareme}</span></p>
        </div>
      ))}
    </div>
  );
}
