import { useEffect, useState } from "react";
import { useAuth } from "@/contextes/AuthContext.jsx";
import { Carte, ChampMotDePasse, Bouton, Alerte } from "@/composants/ui.jsx";
import { useToast } from "@/composants/Feedback.jsx";
import GesProSignature from "@/composants/GesProSignature.jsx";
import { GestionBiometrie } from "@/composants/Biometrie.jsx";
import { telephoneDuCompte } from "@/lib/connexionTelephone.js";
import { monChoixSms, choisirSms } from "@/lib/sms.js";

// Espace parent — « Mon compte » : changer son mot de passe.
// La session étant active, Supabase autorise la mise à jour directe
// (definirMotDePasse → auth.updateUser) sans redemander l'ancien mot de passe.
export default function ParentCompte() {
  const { utilisateur, definirMotDePasse } = useAuth();
  const toast = useToast();
  const [mdp, setMdp] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);

  const trop_court = mdp.length > 0 && mdp.length < 8;
  const discordent = confirmation.length > 0 && mdp !== confirmation;
  const valide = mdp.length >= 8 && mdp === confirmation;

  async function soumettre(e) {
    e.preventDefault();
    setErreur("");
    if (!valide) return;
    setEnCours(true);
    try {
      const { error } = await definirMotDePasse(mdp);
      if (error) throw error;
      setMdp("");
      setConfirmation("");
      toast.succes("Mot de passe modifié. Il sera demandé à la prochaine connexion.");
    } catch (err) {
      setErreur(err.message || "Modification impossible.");
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-navy-900">Mon compte</h1>
        <p className="text-sm text-navy-900/50">Gérez vos informations de connexion.</p>
      </div>

      <Carte className="p-6">
        <p className="text-sm text-navy-900/70">
          {/*  Un compte ouvert par le numéro (mig. 221) porte une adresse
               technique : on montre le numéro, pas l'adresse. */}
          Connecté avec <span className="font-medium text-navy-900">
            {telephoneDuCompte(utilisateur?.email) ? `le ${telephoneDuCompte(utilisateur?.email)}` : utilisateur?.email}
          </span>
        </p>
      </Carte>

      {/* Connexion par empreinte ou visage (maquette, écran ④). */}
      <Carte className="p-6">
        <h2 className="mb-3 font-display text-base font-semibold text-navy-900">👆 Connexion par empreinte ou visage</h2>
        <GestionBiometrie />
      </Carte>

      <ChoixSms />

      {/*  Replié : on change rarement de mot de passe, et il occupait tout
           l'écran à l'ouverture (audit du 20/12/2026). */}
      <Carte className="px-6 py-2">
       <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-display text-base font-semibold text-navy-900 [&::-webkit-details-marker]:hidden">
          Changer mon mot de passe <span aria-hidden="true" className="transition group-open:rotate-90">›</span>
        </summary>
        <p className="mt-1 text-sm text-navy-900/50">Au moins 8 caractères. Choisissez-en un que vous retiendrez.</p>
        <form onSubmit={soumettre} className="mt-4 max-w-sm space-y-4">
          <div>
            <ChampMotDePasse
              label="Nouveau mot de passe"
              autoComplete="new-password"
              value={mdp}
              onChange={(e) => setMdp(e.target.value)}
              placeholder="••••••••"
            />
            {trop_court && <p className="mt-1 text-sm text-rose-700">8 caractères minimum.</p>}
          </div>
          <div>
            <ChampMotDePasse
              label="Confirmer le mot de passe"
              autoComplete="new-password"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="••••••••"
            />
            {discordent && <p className="mt-1 text-sm text-rose-700">Les deux mots de passe ne correspondent pas.</p>}
          </div>
          {erreur && <Alerte ton="erreur">{erreur}</Alerte>}
          <Bouton type="submit" disabled={!valide || enCours}>
            {enCours ? "Enregistrement…" : "Modifier le mot de passe"}
          </Bouton>
        </form>
        <div className="h-4" />
       </details>
      </Carte>

      <GesProSignature ton="clair" avecSlogan={false} avecContacts avecMiseAJour className="pt-2" />
    </div>
  );
}

// Le parent choisit de recevoir, ou non, les SMS de l'école (mig. 243).
// Par défaut il les reçoit — si l'école les a activés.
function ChoixSms() {
  const toast = useToast();
  const [recevoir, setRecevoir] = useState(null);
  useEffect(() => { monChoixSms().then(setRecevoir).catch(() => setRecevoir(null)); }, []);
  if (recevoir === null) return null;
  async function basculer(v) {
    const avant = recevoir;
    setRecevoir(v);
    try { await choisirSms(v); toast.succes(v ? "Vous recevrez les SMS de l'école." : "Vous ne recevrez plus de SMS de l'école."); }
    catch (e) { setRecevoir(avant); toast.erreur(e.message); }
  }
  return (
    <Carte className="p-6">
      <h2 className="font-display text-base font-semibold text-navy-900">📱 SMS de l&apos;école</h2>
      <p className="mt-1 text-sm text-navy-900/50">
        Absence de votre enfant, rappel de paiement, bulletin disponible : l&apos;école peut aussi vous prévenir par SMS.
      </p>
      <label className="mt-3 flex min-h-11 items-center gap-3 text-sm font-medium text-navy-900">
        <input type="checkbox" className="h-5 w-5" checked={recevoir} onChange={(e) => basculer(e.target.checked)} />
        Recevoir les SMS de l&apos;école
      </label>
    </Carte>
  );
}
