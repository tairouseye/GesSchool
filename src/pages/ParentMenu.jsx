import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alerte, Bouton, Carte, SkeletonListe } from "@/composants/ui.jsx";
import { messageErreur } from "@/lib/erreurs.js";
import { enfantMenuSemaine } from "@/lib/parent.js";
import { lundiDe, decalerSemaine, libelleSemaine, joursAffiches, jourIso } from "@/lib/menuCantine.js";

// Espace parent — menu de la cantine, semaine par semaine (mig. 244,
// maquette Tut'Tank du 16/12/2026). Pour tous les parents, abonnés à la
// cantine ou non. Le jour même est surligné ; les flèches changent de semaine.
export default function ParentMenu() {
  const { id } = useParams();
  const [lundi, setLundi] = useState(() => lundiDe());
  const [menu, setMenu] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [essai, setEssai] = useState(0);

  useEffect(() => {
    let vivant = true;
    setChargement(true); setErreur("");
    enfantMenuSemaine(id, lundi)
      .then((m) => vivant && setMenu(m))
      .catch((e) => vivant && setErreur(messageErreur(e)))
      .finally(() => vivant && setChargement(false));
    return () => { vivant = false; };
  }, [id, lundi, essai]);

  const cetteSemaine = lundi === lundiDe();
  const aujourdhui = jourIso();
  const jours = joursAffiches(menu);
  const vide = jours.every((j) => !j.plats);
  const fleche = "grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy-900/5 text-xl font-bold text-navy-900";

  return (
    <div className="space-y-4">
      <div>
        <Link to="/parent" className="text-sm font-semibold text-navy-700">‹ Accueil</Link>
        <h1 className="mt-1 font-display text-xl font-bold text-navy-900">Menu de la cantine</h1>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button type="button" className={fleche} onClick={() => setLundi((l) => decalerSemaine(l, -1))} aria-label="Semaine précédente">‹</button>
        <div className="text-center">
          <p className="font-semibold text-navy-900">{libelleSemaine(lundi)}</p>
          {!cetteSemaine && (
            <button type="button" onClick={() => setLundi(lundiDe())} className="text-sm font-semibold text-navy-700 underline">Revenir à cette semaine</button>
          )}
        </div>
        <button type="button" className={fleche} onClick={() => setLundi((l) => decalerSemaine(l, 1))} aria-label="Semaine suivante">›</button>
      </div>

      {erreur ? (
        <Carte className="space-y-3 p-4">
          <Alerte ton="erreur">{erreur}</Alerte>
          <Bouton variante="fantome" onClick={() => setEssai((n) => n + 1)}>Réessayer</Bouton>
        </Carte>
      ) : chargement ? <SkeletonListe lignes={5} /> : vide ? (
        <Carte className="p-5 text-center text-sm text-navy-900/70">L&apos;école n&apos;a pas encore publié le menu de cette semaine.</Carte>
      ) : (
        <Carte className="divide-y divide-navy-900/5 px-2 py-1">
          {jours.map((j) => {
            const auj = cetteSemaine && j.jour === aujourdhui;
            return (
              <div key={j.jour} className={`grid grid-cols-[3.25rem_1fr] gap-3 px-2 py-3 text-sm ${auj ? "my-1 rounded-xl border-0 bg-amber-50" : ""}`}>
                <span className={`pt-0.5 text-sm font-bold uppercase ${auj ? "text-amber-800" : "text-navy-900/60"}`}>{j.libelle.slice(0, 3)}</span>
                <span className="text-navy-900">
                  {auj && <span className="block text-sm font-bold text-amber-800">Aujourd&apos;hui</span>}
                  {j.plats || <span className="italic text-navy-900/60">Pas encore publié</span>}
                </span>
              </div>
            );
          })}
        </Carte>
      )}
    </div>
  );
}
