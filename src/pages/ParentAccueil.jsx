import { useEffect, useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contextes/AuthContext.jsx";
import { mesEnfants, lierParent, enfantEcheancier, enfantFactures, enfantDeclarations, enfantEmploi, enfantNotes, enfantMenuSemaine } from "@/lib/parent.js";
import { annoncesEnfant } from "@/lib/annonces.js";
import { pastillePaiement, aPayerAccueil, prochainCours, derniereAnnonce, couleurEnfant, TONS_PASTILLE } from "@/lib/accueilParent.js";
import { coursDuJour, dernieresNotes } from "@/lib/apercuEnfant.js";
import { monChoixWhatsApp } from "@/lib/choixWhatsapp.js";
import { platsDuJour } from "@/lib/menuCantine.js";
import { Alerte, Bouton, Carte, Champ, Modale, EtatVide, SkeletonListe } from "@/composants/ui.jsx";
import { useToast } from "@/composants/Feedback.jsx";
import Photo from "@/composants/Photo.jsx";

//  L'ACCUEIL D'UN ENFANT (maquette du 06/11/2026, après celle de Mme Kane) : le
//  parent ouvre l'appli vite, pour une seule question : « y a-t-il quelque
//  chose à faire ? ». D'où, dans l'ordre : l'enfant affiché, ses rubriques
//  principales, ce qui demande un geste, sa journée et ses dernières notes.

//  Même clé que l'onglet « Mon enfant » (ParentLayout) : la carte touchée
//  devient l'enfant que cet onglet rouvre.
const CLE_DERNIER_ENFANT = "parent_dernier_enfant";
const ecrire = (v) => { try { localStorage.setItem(CLE_DERNIER_ENFANT, v); } catch { /* stockage bloqué */ } };
const lire = () => { try { return localStorage.getItem(CLE_DERNIER_ENFANT); } catch { return null; } };
const ICONE_MESSAGE = <><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12h5" /></>;
const ICONE_WHATSAPP = <><path d="M4 20l1.3-4A8 8 0 1 1 8 18.8z" /><path d="M9 9.5c.3 2 1.8 3.8 4 4.5l1.2-1.2 2 .8-.4 1.8c-3.6.4-7.4-3.2-7-7l1.8-.4.8 2z" /></>;
const dateAnnonce = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
const fmt = (n) => new Intl.NumberFormat("fr-FR").format(Math.round(Number(n) || 0));
const LIEN_SECONDAIRE = "mt-3 flex min-h-12 items-center justify-center rounded-xl border border-navy-900/15 text-sm font-semibold text-navy-900";

export default function ParentAccueil() {
  const toast = useToast();
  const { profil } = useAuth();
  const [enfants, setEnfants] = useState([]);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(true);
  const [modale, setModale] = useState(false);
  //  Par enfant : { echeancier, factures, annonces, declarations, emploi, notes } — chacun peut manquer
  //  (rubrique en panne) sans empêcher la carte de s'afficher.
  const [details, setDetails] = useState({});
  //  L'enfant affiché : le dernier consulté, à défaut le premier.
  const [choisi, setChoisi] = useState(lire);
  const lecture = useRef(0);
  //  Le questionnaire WhatsApp (mig. 244) : null tant qu'on ne sait pas ; une
  //  panne ne fait pas apparaître l'invitation à tort.
  const [choixWa, setChoixWa] = useState(null);
  useEffect(() => { monChoixWhatsApp().then((c) => setChoixWa(c || {})).catch(() => {}); }, []);

  //  ⚠️ « Aucun enfant rattaché » N'EST AFFICHÉ QU'APRÈS UNE RÉPONSE RÉUSSIE.
  //  Un échec réseau l'affichait sous le message d'erreur : un parent pouvait
  //  croire ses enfants détachés et ressaisir un code.
  const [echec, setEchec] = useState(false);
  const charger = useCallback(async () => {
    setErreur("");
    const n = ++lecture.current;
    try {
      const liste = await mesEnfants();
      setEnfants(liste);
      setEchec(false);
      liste.forEach((e) => {
        Promise.allSettled([enfantEcheancier(e.eleve_id), enfantFactures(e.eleve_id), annoncesEnfant(e.eleve_id), enfantDeclarations(e.eleve_id), enfantEmploi(e.eleve_id), enfantNotes(e.eleve_id)])
          .then(([ech, fac, ann, dec, edt, not]) => {
            if (n !== lecture.current) return;
            const v = (r) => (r.status === "fulfilled" ? r.value : undefined);
            setDetails((d) => ({ ...d, [e.eleve_id]: { echeancier: v(ech), factures: v(fac), annonces: v(ann), declarations: v(dec), emploi: v(edt), notes: v(not) } }));
          });
      });
    } catch (e) {
      setErreur(e.message);
      setEchec(true);
    } finally {
      setChargement(false);
    }
  }, []);
  const reessayer = () => { setChargement(true); charger(); };

  useEffect(() => { charger(); }, [charger]);

  const annonce = derniereAnnonce(enfants.map((e) => ({ annonces: details[e.eleve_id]?.annonces })));
  //  WhatsApp ouvre le QUESTIONNAIRE, plus la conversation avec l'école
  //  (demande de Tut'Tank du 16/12/2026) : le parent dit ce qu'il veut recevoir.
  const aRepondu = Boolean(choixWa?.repondu_le);
  const enfantAnnonce = annonce && enfants.find((e) => (details[e.eleve_id]?.annonces || []).some((a) => a.id === annonce.id));
  const enfant = enfants.find((e) => e.eleve_id === choisi) || enfants[0];
  const detail = enfant ? details[enfant.eleve_id] : undefined;
  const choisir = (id) => { setChoisi(id); ecrire(id); };
  //  ⚠️ TOUS LES ENFANTS, PAS SEULEMENT CELUI AFFICHÉ : un retard ne doit pas
  //  se cacher derrière le choix de l'enfant.
  //  Une ligne par enfant, jamais un total : deux enfants peuvent être dans
  //  deux écoles, avec deux devises.
  const priorites = enfants.flatMap((e) => {
    const p = aPayerAccueil(details[e.eleve_id]);
    return p ? [{ enfant: e, ...p }] : [];
  });

  return (
    <div className="space-y-5">
      <Alerte ton="erreur">{erreur}</Alerte>

      {chargement ? (
        <div role="status" aria-label="Chargement de vos enfants"><SkeletonListe lignes={2} /></div>
      ) : echec && enfants.length === 0 ? (
        <EtatVide icone="📶" titre="Vos enfants n'ont pas pu être chargés"
          action={<Bouton onClick={reessayer}>Réessayer</Bouton>}>
          Vérifiez votre connexion, puis réessayez.
        </EtatVide>
      ) : enfants.length === 0 ? (
        <EtatVide icone="👪" titre="Aucun enfant rattaché"
          action={<Bouton onClick={() => setModale(true)}>+ Ajouter un enfant</Bouton>}>
          Saisissez le <strong>code</strong> remis par l'établissement pour suivre la scolarité de votre enfant.
        </EtatVide>
      ) : (
        <>
          <div>
            <h1 className="font-display text-2xl font-bold text-navy-900">Bonjour{profil?.prenom ? `, ${profil.prenom}` : ""}</h1>
            <p className="mt-0.5 text-sm text-navy-900/60">Les informations importantes, en un coup d&apos;œil.</p>
          </div>

          <section aria-label={enfants.length > 1 ? "Mes enfants" : "Mon enfant"} className="space-y-2.5" data-tour="enfants">
            {enfants.length > 1 && (
              <div role="group" aria-label="Choisir un enfant" className="flex gap-2 overflow-x-auto pb-1">
                {enfants.map((e) => (
                  <button key={e.eleve_id} type="button" aria-pressed={e.eleve_id === enfant.eleve_id} onClick={() => choisir(e.eleve_id)}
                    className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${e.eleve_id === enfant.eleve_id ? "border-navy-900 bg-navy-900 text-creme" : "border-navy-900/15 bg-white text-navy-900"}`}>
                    {e.prenom}
                  </button>
                ))}
              </div>
            )}
            <CarteEnfant enfant={enfant} detail={detail} />
          </section>

          <OngletsEnfant enfant={enfant} />

          {choixWa && !aRepondu && <InvitationWhatsApp />}

          {/*  CE QUI DEMANDE UN GESTE, D'ABORD. Rien à faire : le bloc n'existe
               pas, l'accueil reste celui d'un parent tranquille. */}
          {priorites.length > 0 && (
            <section aria-labelledby="titre-priorites" className="space-y-2.5">
              <h2 id="titre-priorites" className="font-display text-lg font-bold text-navy-900">À faire en priorité</h2>
              {priorites.map((p) => <CartePriorite key={p.enfant.eleve_id} {...p} compact={priorites.length > 1} />)}
            </section>
          )}

          {/*  Les deux gestes les plus demandés, nommés par ce qu'ils font. Juste
               sous les priorités, pas en pied de page : le promoteur les veut à
               portée (09/11/2026). */}
          <div className="grid grid-cols-2 gap-2.5">
            <Geste to="/parent/messages" fond="bg-sky-50" trait="stroke-sky-600" titre="Écrire à l'école" sous="Direction, enseignants, caisse" icone={ICONE_MESSAGE} />
            <Geste to="/parent/whatsapp" fond="bg-emerald-50" trait="stroke-emerald-700" titre="WhatsApp" sous={aRepondu ? "Mes choix" : "Que voulez-vous recevoir ?"} icone={ICONE_WHATSAPP} />
          </div>

          <CarteAujourdhui enfant={enfant} emploi={detail?.emploi} />
          <CarteCantine enfant={enfant} />
          <CarteNotes enfant={enfant} notes={detail?.notes} />

          {annonce && (
            <section aria-labelledby="titre-annonce" className="space-y-2">
              <h2 id="titre-annonce" className="font-display text-lg font-bold text-navy-900">Dernière annonce</h2>
              <Link to={`/parent/enfant/${enfantAnnonce?.eleve_id || enfants[0].eleve_id}/annonces`}
                onClick={() => enfantAnnonce && ecrire(enfantAnnonce.eleve_id)}
                className="block rounded-2xl bg-amber-50 p-4 text-navy-900 transition active:scale-[.98]">
                <span className="block text-xs font-semibold text-amber-800">{dateAnnonce(annonce.publie_le)}</span>
                <span className="mt-0.5 block font-semibold">{annonce.titre}</span>
                {annonce.contenu && <span className="mt-1 line-clamp-3 block text-sm text-navy-900/75">{annonce.contenu}</span>}
                <span className="mt-2 block text-xs font-semibold text-navy-700">Toutes les annonces →</span>
              </Link>
            </section>
          )}

          <button type="button" onClick={() => setModale(true)}
            className="flex min-h-11 w-full items-center justify-center rounded-2xl border border-dashed border-navy-900/25 text-sm font-medium text-navy-900/70">
            + Ajouter un enfant
          </button>
        </>
      )}

      <ModaleAjout
        ouvert={modale}
        onFermer={() => setModale(false)}
        onLie={async () => { setModale(false); toast.succes("Enfant ajouté à votre compte."); await charger(); }}
      />
    </div>
  );
}

//  Le montant d'un enfant et le bouton qui mène à ses paiements. Un paiement
//  déclaré attend la caisse : on le dit, et le bouton ne pousse plus à payer.
//  `compact` : dès deux enfants, une ligne chacun. Deux grandes cartes
//  repoussaient « Mes enfants » sous le bas de l'écran.
function CartePriorite({ enfant: e, montant, texte, declaree, compact }) {
  const lien = {
    to: `/parent/enfant/${e.eleve_id}/paiements`,
    onClick: () => ecrire(e.eleve_id),
    "aria-label": `${declaree ? "Voir les paiements" : "Payer"} pour ${e.prenom}`,
  };
  const tonLien = declaree ? "border border-navy-900/15 text-navy-900" : "bg-navy-900 text-creme";
  const attente = "Votre paiement déclaré attend la validation de l'école.";
  if (compact) {
    return (
      <Carte className="flex items-center gap-3 border-l-4 border-l-or-500 p-3">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-navy-900/70">{e.prenom}</span>
          <span className="block font-display text-xl font-bold text-navy-900">{fmt(montant)} <span className="text-xs font-semibold">{e.devise || "XOF"}</span></span>
          <span className="block text-xs text-navy-900/70">{declaree ? attente : texte}</span>
        </span>
        <Link {...lien} className={`flex min-h-11 shrink-0 items-center rounded-xl px-4 text-sm font-semibold ${tonLien}`}>
          {declaree ? "Voir" : "Payer"}
        </Link>
      </Carte>
    );
  }
  return (
    <Carte className="border-t-4 border-t-or-500 p-4">
      <p className="text-sm font-semibold text-navy-900/70">À régler pour {e.prenom}</p>
      <p className="mt-1 font-display text-3xl font-bold text-navy-900">{fmt(montant)} <span className="text-sm font-semibold">{e.devise || "XOF"}</span></p>
      <p className="mt-0.5 text-sm text-navy-900/70">{texte}</p>
      {declaree && <p className="mt-2 rounded-lg bg-or-500/10 px-3 py-2 text-sm text-navy-900">{attente}</p>}
      <Link {...lien} className={`mt-3 flex min-h-12 items-center justify-center rounded-xl text-sm font-semibold ${tonLien}`}>
        {declaree ? "Voir les paiements" : "Voir les options de paiement"}
      </Link>
    </Carte>
  );
}

//  Les rubriques les plus ouvertes, à un toucher. Les autres sont sur la fiche
//  de l'enfant.
const ONGLETS = [["Paiements", "paiements"], ["Notes", "notes"], ["Emploi du temps", "emploi"]];
function OngletsEnfant({ enfant: e }) {
  const classe = "flex min-h-11 flex-1 shrink-0 items-center justify-center whitespace-nowrap rounded-xl px-3.5 text-sm font-semibold";
  return (
    <nav aria-label={`Rubriques de ${e.prenom}`} className="flex gap-1 overflow-x-auto rounded-2xl border border-navy-900/10 bg-white p-1">
      <span aria-current="page" className={`${classe} bg-navy-900 text-creme`}>Accueil</span>
      {ONGLETS.map(([label, cle]) => (
        <Link key={cle} to={`/parent/enfant/${e.eleve_id}/${cle}`} onClick={() => ecrire(e.eleve_id)} className={`${classe} text-navy-900/80`}>{label}</Link>
      ))}
    </nav>
  );
}

//  La journée de l'enfant. Sans emploi du temps saisi, la carte n'existe pas :
//  « pas de cours » serait faux.
function CarteAujourdhui({ enfant: e, emploi }) {
  if (!Array.isArray(emploi) || emploi.length === 0) return null;
  const jour = new Date().toLocaleDateString("fr-FR", { weekday: "long" });
  const cours = prochainCours(emploi);
  return (
    <Carte className="p-4">
      <h2 className="font-display font-semibold text-navy-900">Aujourd&apos;hui · {jour}</h2>
      <p className="mt-2 flex items-center gap-2 text-sm text-navy-900">
        <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${cours ? "bg-emerald-600" : "bg-navy-900/25"}`} />
        {cours || (coursDuJour(emploi).termine ? "Les cours sont terminés pour aujourd'hui." : "Pas de cours aujourd'hui.")}
      </p>
      <Link to={`/parent/enfant/${e.eleve_id}/emploi`} onClick={() => ecrire(e.eleve_id)} className={LIEN_SECONDAIRE}>Voir l&apos;emploi du temps</Link>
    </Carte>
  );
}

//  ⚠️ LES DERNIÈRES NOTES, JAMAIS UNE MOYENNE GÉNÉRALE : l'officielle est sur le
//  bulletin, pondérée par les coefficients des matières. Une moyenne calculée
//  ici pourrait la contredire.
function CarteNotes({ enfant: e, notes }) {
  const recentes = dernieresNotes(notes, 3);
  if (recentes.length === 0) return null;
  return (
    <Carte className="p-4">
      <h2 className="font-display font-semibold text-navy-900">Notes récentes</h2>
      <ul className="mt-2 divide-y divide-navy-900/5 text-sm">
        {recentes.map((n, i) => (
          <li key={i} className="flex items-baseline justify-between gap-3 py-1.5">
            <span className="min-w-0 truncate text-navy-900/80">{n.matiere}</span>
            <span className="shrink-0 font-mono font-semibold text-navy-900">{n.valeur}/{n.bareme}</span>
          </li>
        ))}
      </ul>
      <Link to={`/parent/enfant/${e.eleve_id}/notes`} onClick={() => ecrire(e.eleve_id)} className={LIEN_SECONDAIRE}>Voir ses résultats</Link>
    </Carte>
  );
}

//  L'invitation au questionnaire WhatsApp, tant que le parent n'a pas répondu.
function InvitationWhatsApp() {
  return (
    <section aria-labelledby="titre-invitation-wa" className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-sky-50 p-4">
      <h2 id="titre-invitation-wa" className="font-display font-bold text-navy-900">💬 Que voulez-vous recevoir sur WhatsApp ?</h2>
      <p className="mt-1 text-sm text-navy-900/70">Cochez ce qui vous intéresse : l&apos;école saura quoi vous envoyer.</p>
      <Link to="/parent/whatsapp" className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white">
        Répondre (30 secondes)
      </Link>
    </section>
  );
}

//  Le repas du jour (mig. 244) : pour tous les parents, abonnés ou non. La
//  carte n'existe que si l'école a publié un menu cette semaine ; un jour sans
//  menu le dit, la semaine reste à un toucher.
function CarteCantine({ enfant: e }) {
  const [menu, setMenu] = useState(null);
  useEffect(() => {
    let vivant = true;
    setMenu(null);
    enfantMenuSemaine(e.eleve_id).then((m) => vivant && setMenu(m)).catch(() => {});
    return () => { vivant = false; };
  }, [e.eleve_id]);
  if (!menu || menu.length === 0) return null;
  const plats = platsDuJour(menu);
  const jour = new Date().toLocaleDateString("fr-FR", { weekday: "long" });
  return (
    <Carte className="p-4">
      <h2 className="font-display font-semibold text-navy-900">🍽️ Aujourd&apos;hui à la cantine · {jour}</h2>
      <p className={`mt-1.5 text-sm ${plats ? "font-semibold text-navy-900" : "text-navy-900/60"}`}>{plats || "Pas de menu publié pour aujourd'hui."}</p>
      <Link to={`/parent/menu/${e.eleve_id}`} className={LIEN_SECONDAIRE}>Voir le menu de la semaine</Link>
    </Carte>
  );
}

// Un geste de l'accueil : un lien dans l'appli, ou vers WhatsApp.
function Geste({ to, href, fond, trait, titre, sous, icone }) {
  const contenu = (
    <>
      <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-white">
        <svg viewBox="0 0 24 24" className={`h-6 w-6 fill-none ${trait}`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{icone}</svg>
      </span>
      <span>
        <span className="block text-sm font-bold">{titre}</span>
        <span className="block text-xs text-navy-900/60">{sous}</span>
      </span>
    </>
  );
  const classe = `flex min-h-[7rem] flex-col gap-2.5 rounded-2xl p-3.5 text-navy-900 transition active:scale-[.98] ${fond}`;
  return href
    ? <a href={href} target="_blank" rel="noreferrer" className={classe}>{contenu}</a>
    : <Link to={to} className={classe}>{contenu}</Link>;
}

//  L'enfant affiché : qui il est, sa classe, et si les paiements sont à jour.
//  Toute la carte se touche et ouvre sa fiche, avec toutes ses rubriques.
function CarteEnfant({ enfant: e, detail }) {
  const { fonce } = couleurEnfant(e.eleve_id);
  const pastille = detail ? pastillePaiement(detail.echeancier, detail.factures) : null;
  const initiales = `${(e.prenom?.[0] || "").toUpperCase()}${(e.nom?.[0] || "").toUpperCase()}`;
  return (
    <Link to={`/parent/enfant/${e.eleve_id}`} onClick={() => ecrire(e.eleve_id)}
      className="flex min-h-[4.5rem] items-center gap-3 rounded-2xl border border-navy-900/10 bg-white p-3 text-navy-900 transition active:scale-[.98]">
      {/*  La photo de SON enfant — et d'aucun autre : la policy de la
          migration 169 repose sur `_parent_possede`. Sans photo, les
          initiales colorées. */}
      <Photo bucket="eleves" valeur={e.photo} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover"
        fallback={
          <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl font-display font-bold text-white ${fonce}`}>
            {initiales}
          </span>
        } />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display font-bold">{e.prenom} {e.nom}</span>
        <span className="block truncate text-sm text-navy-900/60">{[e.classe, e.ecole].filter(Boolean).join(" · ")}</span>
        {pastille && <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONS_PASTILLE[pastille.ton]}`}>{pastille.texte}</span>}
      </span>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-none stroke-navy-900/40" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
    </Link>
  );
}

// Rattache un (autre) enfant via un code — y compris dans un AUTRE établissement.
function ModaleAjout({ ouvert, onFermer, onLie }) {
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);

  async function lier(e) {
    e.preventDefault();
    setErreur(""); setEnCours(true);
    try {
      await lierParent(code.trim());
      setCode("");
      await onLie();
    } catch (err) {
      setErreur(/invalide/i.test(err.message) ? "Code invalide. Vérifiez auprès de l'établissement." : err.message);
    } finally {
      setEnCours(false);
    }
  }

  return (
    <Modale ouvert={ouvert} onFermer={onFermer} titre="Ajouter un enfant">
      <form onSubmit={lier} className="space-y-4">
        <p className="text-sm text-navy-900/60">
          Saisissez le <strong>code parent</strong> remis par l'établissement. Vous pouvez ajouter plusieurs enfants,
          <strong> même dans des écoles différentes</strong> : ils apparaîtront tous ici, chacun avec son établissement.
        </p>
        <Champ
          label="Code parent"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="EX. 3F9A2B7C"
          className="font-mono tracking-widest"
        />
        <Alerte ton="erreur">{erreur}</Alerte>
        <Bouton type="submit" className="w-full" disabled={enCours || !code.trim()}>
          {enCours ? "Liaison…" : "Ajouter"}
        </Bouton>
      </form>
    </Modale>
  );
}
