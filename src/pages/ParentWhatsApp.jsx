import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alerte, Bouton, Carte, Champ, SkeletonListe } from "@/composants/ui.jsx";
import { useToast } from "@/composants/Feedback.jsx";
import { messageErreur } from "@/lib/erreurs.js";
import { SUJETS_WHATSAPP, monChoixWhatsApp, enregistrerChoixWhatsApp } from "@/lib/choixWhatsapp.js";

// Espace parent — « Mes choix WhatsApp » (mig. 244, maquette Tut'Tank du
// 16/12/2026) : le parent coche ce qu'il souhaite recevoir de l'école sur
// WhatsApp. Une enquête : rien ne part automatiquement, on le dit.
export default function ParentWhatsApp() {
  const toast = useToast();
  const navigate = useNavigate();
  const [chargement, setChargement] = useState(true);
  const [numero, setNumero] = useState("");
  const [sujets, setSujets] = useState([]);
  const [autre, setAutre] = useState("");
  const [dejaRepondu, setDejaRepondu] = useState(false);
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    let vivant = true;
    monChoixWhatsApp()
      .then((c) => {
        if (!vivant || !c) return;
        setNumero(c.numero || "");
        setSujets(c.sujets || []);
        setAutre(c.autre || "");
        setDejaRepondu(Boolean(c.repondu_le));
      })
      .catch((e) => vivant && setErreur(messageErreur(e)))
      .finally(() => vivant && setChargement(false));
    return () => { vivant = false; };
  }, []);

  const basculer = (cle) => setSujets((s) => (s.includes(cle) ? s.filter((x) => x !== cle) : [...s, cle]));

  async function enregistrer(e) {
    e.preventDefault();
    setErreur(""); setEnCours(true);
    try {
      await enregistrerChoixWhatsApp({ numero, sujets, autre });
      toast.succes("Merci ! Vos choix sont transmis à l'école.");
      navigate("/parent");
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <Link to="/parent" className="text-sm font-semibold text-navy-700">‹ Accueil</Link>
        <h1 className="mt-1 font-display text-xl font-bold text-navy-900">Mes choix WhatsApp</h1>
        <p className="text-sm text-navy-900/60">Que voulez-vous recevoir de l&apos;école sur WhatsApp ? Cochez ce qui vous intéresse.</p>
      </div>

      {chargement ? <SkeletonListe lignes={4} /> : (
        <form onSubmit={enregistrer} className="space-y-3">
          <Carte className="p-4">
            <Champ label="Mon numéro WhatsApp" type="tel" inputMode="tel" autoComplete="tel"
              value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="77 123 45 67" />
          </Carte>

          <fieldset className="space-y-2">
            <legend className="sr-only">Ce que je veux recevoir</legend>
            {SUJETS_WHATSAPP.map(([cle, libelle]) => {
              const coche = sujets.includes(cle);
              return (
                <label key={cle}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-medium text-navy-900 transition ${coche ? "border-emerald-500 bg-emerald-50" : "border-navy-900/15 bg-white"}`}>
                  <input type="checkbox" checked={coche} onChange={() => basculer(cle)}
                    className="h-5 w-5 shrink-0 accent-emerald-600" />
                  {libelle}
                </label>
              );
            })}
          </fieldset>

          <Carte className="p-4">
            <Champ label="Autre chose ? (facultatif)" value={autre} maxLength={300}
              onChange={(e) => setAutre(e.target.value)} placeholder="Ex. : les devoirs de la semaine" />
          </Carte>

          <Alerte ton="erreur">{erreur}</Alerte>
          <Bouton type="submit" disabled={enCours} className="min-h-12 w-full !bg-emerald-700 hover:!bg-emerald-800">
            {enCours ? "Enregistrement…" : dejaRepondu ? "Mettre à jour mes choix" : "Enregistrer mes choix"}
          </Bouton>
          <p className="text-center text-xs text-navy-900/60">Vos choix aident l&apos;école à savoir quoi vous envoyer. Vous pouvez les changer à tout moment.</p>
        </form>
      )}
    </div>
  );
}
