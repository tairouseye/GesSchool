// Récapitulatif de l'année, imprimé sur le bulletin de la DERNIÈRE période
// (étape 4, mig. 239). Partagé par le bulletin de l'école et celui de
// l'espace parent : les deux doivent montrer exactement la même chose.
//
// annuel = { moyenne, rang, exAequo, mention, recap: [{ libelle, moyenne }] }

const fmt = (x) => (x == null || Number.isNaN(Number(x)) ? "—" : Number(x).toFixed(2));

export default function RecapAnnuel({ annuel, bareme = 20, afficherRang = true }) {
  if (!annuel) return null;
  const recap = annuel.recap || [];
  const rang = annuel.rang == null ? null : `${annuel.rang}${annuel.rang === 1 ? "er" : "e"}${annuel.exAequo ? " ex aequo" : ""}`;
  return (
    <div className="mt-4 rounded-xl border border-navy-900/15 p-4 text-sm">
      <p className="mb-2 font-medium text-navy-900">Récapitulatif de l&apos;année</p>
      <div className="flex flex-wrap items-stretch gap-2">
        {recap.map((p, i) => (
          <div key={`${p.libelle}-${i}`} className="min-w-24 rounded-lg bg-navy-900/[0.04] px-3 py-2">
            <p className="text-[11px] text-navy-900/50">{p.libelle}</p>
            <p className="font-mono font-semibold text-navy-900">{fmt(p.moyenne)}</p>
          </div>
        ))}
        <div className="min-w-32 rounded-lg bg-navy-900 px-3 py-2 text-creme">
          <p className="text-[11px] text-creme/60">Moyenne annuelle</p>
          <p className="font-mono font-bold">{fmt(annuel.moyenne)}<span className="text-xs font-normal">/{bareme}</span></p>
        </div>
        {afficherRang && rang && (
          <div className="rounded-lg bg-or-500 px-3 py-2 text-navy-900">
            <p className="text-[11px] text-navy-900/60">Rang annuel</p>
            <p className="font-mono font-bold">{rang}</p>
          </div>
        )}
        {annuel.mention && annuel.mention !== "—" && (
          <div className="rounded-lg border border-navy-900/15 px-3 py-2">
            <p className="text-[11px] text-navy-900/50">Mention</p>
            <p className="font-semibold text-navy-900">{annuel.mention}</p>
          </div>
        )}
      </div>
    </div>
  );
}
