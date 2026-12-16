import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contextes/AuthContext.jsx";
import { EnTete } from "@/composants/Layout.jsx";
import { Alerte, Bouton, Carte, EtatVide, SkeletonListe } from "@/composants/ui.jsx";
import { useToast } from "@/composants/Feedback.jsx";
import { messageErreur } from "@/lib/erreurs.js";
import { SUJETS_WHATSAPP, libelleSujet, choixWhatsAppEcole, resumeChoix } from "@/lib/choixWhatsapp.js";

// Côté école — « Choix WhatsApp des parents » (mig. 244, maquette Tut'Tank du
// 16/12/2026) : combien de parents veulent chaque sujet, et qui. Rien n'est
// envoyé d'ici : c'est le résultat d'une enquête, à exporter si besoin.
const dateCourte = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

export default function ChoixWhatsApp() {
  const { ecole } = useAuth();
  const toast = useToast();
  const [lignes, setLignes] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [sujet, setSujet] = useState("");

  useEffect(() => {
    let vivant = true;
    choixWhatsAppEcole()
      .then((l) => vivant && setLignes(l))
      .catch((e) => vivant && setErreur(messageErreur(e)))
      .finally(() => vivant && setChargement(false));
    return () => { vivant = false; };
  }, []);

  const resume = useMemo(() => resumeChoix(lignes), [lignes]);
  const max = Math.max(1, ...resume.parSujet.map((s) => s.nombre));
  const reponses = lignes.filter((l) => l.repondu_le && (!sujet || (l.sujets || []).includes(sujet)));

  async function exporterExcel() {
    try {
      const XLSX = await import("xlsx");
      const donnees = reponses.map((l) => ({
        "Parent": `${l.prenom} ${l.nom}`.trim(),
        "Enfant(s)": l.enfants || "",
        "WhatsApp": l.whatsapp_numero || l.telephone || "",
        ...Object.fromEntries(SUJETS_WHATSAPP.map(([cle, lib]) => [lib, (l.sujets || []).includes(cle) ? "Oui" : ""])),
        "Autre": l.autre || "",
        "Répondu le": l.repondu_le ? new Date(l.repondu_le).toLocaleDateString("fr-FR") : "",
      }));
      const ws = XLSX.utils.json_to_sheet(donnees);
      ws["!cols"] = [{ wch: 24 }, { wch: 28 }, { wch: 16 }, ...SUJETS_WHATSAPP.map(() => ({ wch: 14 })), { wch: 30 }, { wch: 12 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Choix WhatsApp");
      XLSX.writeFile(wb, `choix-whatsapp-${ecole?.sigle || "ecole"}-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (e) {
      toast.erreur(e);
    }
  }

  return (
    <>
      <EnTete titre="Choix WhatsApp des parents"
        sousTitre="Ce que les parents souhaitent recevoir de l'école sur WhatsApp"
        action={<Link to="/annonces" className="text-sm font-semibold text-navy-700">‹ Annonces</Link>} />
      <div className="space-y-5 p-4 sm:p-8">
        <Alerte ton="erreur">{erreur}</Alerte>

        {chargement ? <SkeletonListe lignes={6} /> : resume.repondu === 0 && !erreur ? (
          <EtatVide icone="💬" titre="Aucune réponse pour l'instant">
            Les parents répondent depuis l&apos;accueil de leur espace (« Que voulez-vous recevoir sur WhatsApp ? »).
            {resume.total > 0 && <> {resume.total} parent{resume.total > 1 ? "s ont" : " a"} un compte et peu{resume.total > 1 ? "vent" : "t"} répondre.</>}
          </EtatVide>
        ) : !erreur && (
          <>
            <Carte className="p-5">
              <h2 className="font-display text-lg font-semibold text-navy-900">
                {resume.repondu} réponse{resume.repondu > 1 ? "s" : ""}
                <span className="text-sm font-normal text-navy-900/60"> sur {resume.total} parent{resume.total > 1 ? "s" : ""} ayant un compte</span>
              </h2>
              <ul className="mt-4 space-y-2">
                {resume.parSujet.map((s) => (
                  <li key={s.cle}>
                    <button type="button" onClick={() => setSujet(sujet === s.cle ? "" : s.cle)} aria-pressed={sujet === s.cle}
                      className={`grid w-full grid-cols-[minmax(8rem,14rem)_1fr_2.5rem] items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm ${sujet === s.cle ? "bg-emerald-50" : "hover:bg-navy-900/5"}`}>
                      <span className="text-navy-900">{s.libelle}</span>
                      <span className="h-3 rounded-full bg-navy-900/5">
                        <span className="block h-3 rounded-full bg-emerald-600" style={{ width: `${(s.nombre / max) * 100}%` }} />
                      </span>
                      <span className="text-right font-semibold text-navy-900">{s.nombre}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-navy-900/60">Touchez un sujet pour ne voir que les parents qui le souhaitent.</p>
            </Carte>

            <Carte className="overflow-x-auto p-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-900/10 px-4 py-3">
                <p className="text-sm font-semibold text-navy-900">
                  {sujet ? `${libelleSujet(sujet)} : ${reponses.length} parent${reponses.length > 1 ? "s" : ""}` : `${reponses.length} parent${reponses.length > 1 ? "s" : ""}`}
                  {sujet && <button type="button" onClick={() => setSujet("")} className="ml-2 text-xs font-semibold text-navy-700 underline">Tout voir</button>}
                </p>
                <Bouton onClick={exporterExcel} disabled={reponses.length === 0}>Télécharger en Excel</Bouton>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase text-navy-900/60">
                    <th className="px-4 py-2 font-semibold">Parent</th>
                    <th className="px-4 py-2 font-semibold">WhatsApp</th>
                    <th className="px-4 py-2 font-semibold">Souhaite</th>
                    <th className="px-4 py-2 font-semibold">Le</th>
                  </tr>
                </thead>
                <tbody>
                  {reponses.map((l) => (
                    <tr key={l.tuteur_id} className="border-t border-navy-900/5 align-top">
                      <td className="px-4 py-2.5">
                        <span className="font-medium text-navy-900">{l.prenom} {l.nom}</span>
                        {l.enfants && <span className="block text-xs text-navy-900/60">{l.enfants}</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-navy-900">{l.whatsapp_numero || l.telephone || "—"}</td>
                      <td className="px-4 py-2.5">
                        <span className="flex flex-wrap gap-1">
                          {(l.sujets || []).length === 0 && <span className="text-xs text-navy-900/60">Rien pour l&apos;instant</span>}
                          {(l.sujets || []).map((c) => <span key={c} className="rounded-full bg-navy-900/5 px-2 py-0.5 text-xs text-navy-900">{libelleSujet(c)}</span>)}
                        </span>
                        {l.autre && <span className="mt-1 block text-xs italic text-navy-900/70">« {l.autre} »</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-xs text-navy-900/60">{dateCourte(l.repondu_le)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Carte>
          </>
        )}
      </div>
    </>
  );
}
