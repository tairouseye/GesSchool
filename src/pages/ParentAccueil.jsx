import { useEffect, useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contextes/AuthContext.jsx";
import { mesEnfants, lierParent, enfantSynthese, enfantMenuSemaine } from "@/lib/parent.js";
import { derniereAnnonce, couleurEnfant } from "@/lib/accueilParent.js";
import { gestesAFaire, lignesEnfant } from "@/lib/syntheseEnfant.js";
import { monChoixWhatsApp } from "@/lib/choixWhatsapp.js";
import { platsDuJour } from "@/lib/menuCantine.js";
import { Alerte, Bouton, Carte, Champ, Modale, EtatVide, SkeletonListe } from "@/composants/ui.jsx";
import { useToast } from "@/composants/Feedback.jsx";
import Photo from "@/composants/Photo.jsx";
import InvitePush from "@/composants/InvitePush.jsx";

//  L'ACCUEIL DU PARENT PRESSÉ (maquette validée le 20/12/2026) : l'essentiel
//  se lit sans défiler. D'abord ce qu'il y a À FAIRE, pour tous les enfants ;
//  puis une carte par enfant (devoirs, dernière note, horaires). Le reste —
//  écrire, WhatsApp, cantine, annonce — vient après.

//  Même clé que l'onglet « Mon enfant » (ParentLayout) : la carte touchée
//  devient l'enfant que cet onglet rouvre.
const CLE_DERNIER_ENFANT = "parent_dernier_enfant";
const ecrire = (v) => { try { localStorage.setItem(CLE_DERNIER_ENFANT, v); } catch { /* stockage bloqué */ } };
const ICONE_MESSAGE = <><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12h5" /></>;
const ICONE_WHATSAPP = <><path d="M4 20l1.3-4A8 8 0 1 1 8 18.8z" /><path d="M9 9.5c.3 2 1.8 3.8 4 4.5l1.2-1.2 2 .8-.4 1.8c-3.6.4-7.4-3.2-7-7l1.8-.4.8 2z" /></>;
const dateAnnonce = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
const TITRE = "font-display text-lg font-bold text-navy-900";
const LIEN_SECONDAIRE = "mt-3 flex min-h-12 items-center justify-center rounded-xl border border-navy-900/15 text-sm font-semibold text-navy-900";

export default function ParentAccueil() {
  const toast = useToast();
  const { profil } = useAuth();
  const [enfants, setEnfants] = useState([]);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(true);
  const [modale, setModale] = useState(false);
  //  Par enfant : sa synthèse (mig. 248) ; `null` si elle n'a pas pu être lue,
  //  absente tant qu'elle se charge.
  const [details, setDetails] = useState({});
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
        enfantSynthese(e.eleve_id).catch(() => null).then((d) => {
          if (n === lecture.current) setDetails((x) => ({ ...x, [e.eleve_id]: d }));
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
  const enCours = enfants.some((e) => details[e.eleve_id] === undefined);
  const { gestes, nombre, complet } = gestesAFaire(enfants, details);
  const plusieursEcoles = new Set(enfants.map((x) => x.ecole)).size > 1;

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
          <div className="flex items-baseline justify-between gap-3">
            <h1 className="min-w-0 truncate font-display text-xl font-bold text-navy-900">Bonjour{profil?.prenom ? `, ${profil.prenom}` : ""}</h1>
            <span className="shrink-0 text-sm text-navy-900/65">{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" })}</span>
          </div>

          <AFaire gestes={gestes} nombre={nombre} complet={complet} enCours={enCours} onReessayer={charger} />

          <section aria-labelledby="titre-enfants" className="space-y-2" data-tour="enfants">
            <h2 id="titre-enfants" className={TITRE}>{enfants.length > 1 ? "Mes enfants" : "Mon enfant"}</h2>
            <div className="grid gap-2.5 lg:grid-cols-2">
              {enfants.map((e) => <CarteEnfant key={e.eleve_id} enfant={e} detail={details[e.eleve_id]} avecEcole={plusieursEcoles} />)}
            </div>
          </section>

          {/*  Après l'essentiel : en tête, ce bandeau repoussait les enfants. */}
          <div className="empty:hidden lg:hidden"><InvitePush compact /></div>

          {/*  Les deux gestes les plus demandés, nommés par ce qu'ils font. Juste
               sous les priorités, pas en pied de page : le promoteur les veut à
               portée (09/11/2026). */}
          <div className="grid grid-cols-2 gap-2.5">
            <Geste to="/parent/messages" fond="bg-sky-50" trait="stroke-sky-600" titre="Écrire à l'école" sous="Direction, enseignants, caisse" icone={ICONE_MESSAGE} />
            <Geste to="/parent/whatsapp" fond="bg-emerald-50" trait="stroke-emerald-700" titre="WhatsApp" sous={aRepondu ? "Mes choix" : "Que voulez-vous recevoir ?"}
              pastille={choixWa && !aRepondu ? "Nouveau" : null} icone={ICONE_WHATSAPP} />
          </div>

          {/*  Le menu est celui de l'école : une carte par école, pas par enfant. */}
          {enfants.filter((e, i) => enfants.findIndex((x) => x.ecole === e.ecole) === i)
            .map((e) => <CarteCantine key={e.eleve_id} enfant={e} ecole={plusieursEcoles ? e.ecole : null} />)}

          {annonce && (
            <section aria-labelledby="titre-annonce" className="space-y-2">
              <h2 id="titre-annonce" className="font-display text-lg font-bold text-navy-900">Dernière annonce</h2>
              <Link to={`/parent/enfant/${enfantAnnonce?.eleve_id || enfants[0].eleve_id}/annonces`}
                onClick={() => enfantAnnonce && ecrire(enfantAnnonce.eleve_id)}
                className="block rounded-2xl bg-amber-50 p-4 text-navy-900 transition active:scale-[.98]">
                <span className="block text-sm font-semibold text-amber-800">{dateAnnonce(annonce.publie_le)}</span>
                <span className="mt-0.5 block font-semibold">{annonce.titre}</span>
                {annonce.contenu && <span className="mt-1 line-clamp-3 block text-sm text-navy-900/75">{annonce.contenu}</span>}
                <span className="mt-2 block text-sm font-semibold text-navy-700">Toutes les annonces →</span>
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

//  Les gestes attendus, une ligne chacun. « Rien à faire » ne s'écrit que si
//  TOUT a été lu : une panne ne doit pas rassurer un parent à tort.
const BOUTON_GESTE = { payer: "Payer", justifier: "Justifier", bulletin: "Voir", attente: "Voir" };
function AFaire({ gestes, nombre, complet, enCours, onReessayer }) {
  return (
    <section aria-labelledby="titre-a-faire" className="space-y-2">
      <h2 id="titre-a-faire" className={TITRE}>À faire{nombre > 0 ? ` (${nombre})` : ""}</h2>
      {gestes.length > 0 && (
        <Carte className="border-l-4 border-l-or-500">
          <ul className="divide-y divide-navy-900/10">
            {gestes.map((g) => (
              <li key={`${g.eleveId}-${g.type}`} className="flex items-center gap-3 py-1.5 pl-3 pr-2">
                <span className="min-w-0 flex-1 text-navy-900">
                  <span className="block font-bold leading-snug">{g.prenom} : {g.titre}</span>
                  <span className="line-clamp-2 text-sm leading-snug text-navy-900/70">{g.detail}</span>
                </span>
                <Link to={`/parent/enfant/${g.eleveId}/${g.rubrique}`} state={g.absenceId ? { justifier: g.absenceId } : undefined}
                  onClick={() => ecrire(g.eleveId)} aria-label={`${BOUTON_GESTE[g.type]} : ${g.prenom}, ${g.titre}`}
                  className={`flex min-h-11 min-w-[5.25rem] shrink-0 items-center justify-center rounded-xl px-3 text-sm font-semibold ${g.type === "payer" ? "bg-navy-900 text-creme" : "border border-navy-900/15 text-navy-900"}`}>
                  {BOUTON_GESTE[g.type]}
                </Link>
              </li>
            ))}
          </ul>
        </Carte>
      )}
      {enCours && gestes.length === 0 && <div role="status" aria-label="Chargement"><SkeletonListe lignes={1} /></div>}
      {!enCours && complet && gestes.length === 0 && (
        <p className="rounded-2xl bg-emerald-100 px-4 py-3 font-semibold text-emerald-900">✓ Rien à faire aujourd&apos;hui</p>
      )}
      {!enCours && !complet && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-2xl bg-navy-900/5 py-1.5 pl-4 pr-2 text-sm text-navy-900/80">
          <span>Certaines informations n&apos;ont pas pu être lues.</span>
          <button type="button" onClick={onReessayer} className="min-h-11 shrink-0 rounded-xl border border-navy-900/15 bg-white px-3 font-semibold text-navy-900">Réessayer</button>
        </div>
      )}
    </section>
  );
}

//  Le repas du jour (mig. 244) : pour tous les parents, abonnés ou non. La
//  carte n'existe que si l'école a publié un menu cette semaine ; un jour sans
//  menu le dit, la semaine reste à un toucher.
function CarteCantine({ enfant: e, ecole }) {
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
      {ecole && <p className="text-sm text-navy-900/65">{ecole}</p>}
      <p className={`mt-1.5 text-sm ${plats ? "font-semibold text-navy-900" : "text-navy-900/60"}`}>{plats || "Pas de menu publié pour aujourd'hui."}</p>
      <Link to={`/parent/menu/${e.eleve_id}`} className={LIEN_SECONDAIRE}>Voir le menu de la semaine</Link>
    </Carte>
  );
}

// Un geste de l'accueil : un lien dans l'appli, ou vers WhatsApp.
//  `pastille` : un mot court en haut à droite (« Nouveau ») — lot A, 17/12/2026 :
//  la grande carte d'invitation WhatsApp faisait doublon avec ce geste.
function Geste({ to, href, fond, trait, titre, sous, icone, pastille }) {
  const contenu = (
    <>
      {pastille && <span className="absolute right-2.5 top-2.5 rounded-full bg-emerald-700 px-2 py-0.5 text-sm font-bold text-white">{pastille}</span>}
      <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-white">
        <svg viewBox="0 0 24 24" className={`h-6 w-6 fill-none ${trait}`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{icone}</svg>
      </span>
      <span>
        <span className="block text-base font-bold">{titre}</span>
        <span className="block text-sm text-navy-900/60">{sous}</span>
      </span>
    </>
  );
  const classe = `relative flex min-h-[7rem] flex-col gap-2.5 rounded-2xl p-3.5 text-navy-900 transition active:scale-[.98] ${fond}`;
  return href
    ? <a href={href} target="_blank" rel="noreferrer" className={classe}>{contenu}</a>
    : <Link to={to} className={classe}>{contenu}</Link>;
}

//  Un enfant en trois lignes. Toute la carte se touche et ouvre sa fiche. Le
//  nom de l'école n'est rappelé que si les enfants sont dans des écoles
//  différentes. Pas d'état des paiements ici : il est dans « À faire ».
function CarteEnfant({ enfant: e, detail, avecEcole }) {
  const { fonce } = couleurEnfant(e.eleve_id);
  const initiales = `${(e.prenom?.[0] || "").toUpperCase()}${(e.nom?.[0] || "").toUpperCase()}`;
  const lignes = lignesEnfant(detail);
  return (
    <Link to={`/parent/enfant/${e.eleve_id}`} onClick={() => ecrire(e.eleve_id)}
      className="block rounded-2xl border border-navy-900/10 bg-white p-3 text-navy-900 transition active:scale-[.98]">
      <span className="flex items-center gap-2.5">
        {/*  La photo de SON enfant — et d'aucun autre : la policy de la
            migration 169 repose sur `_parent_possede`. Sans photo, les
            initiales colorées. */}
        <Photo bucket="eleves" valeur={e.photo} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover"
          fallback={<span aria-hidden="true" className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display text-sm font-bold text-white ${fonce}`}>{initiales}</span>} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-lg font-bold leading-tight">{e.prenom} <span className="font-sans text-sm font-medium text-navy-900/70">{e.classe}</span></span>
          {avecEcole && <span className="block truncate text-sm text-navy-900/70">{e.ecole}</span>}
        </span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-none stroke-navy-900/60" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
      </span>
      {lignes.length > 0 && (
        <span className="mt-2 block space-y-0.5">
          {lignes.map((l) => (
            <span key={l.cle} className="grid grid-cols-[6.75rem_1fr] gap-x-2 text-sm leading-snug">
              <span className="text-navy-900/65">{l.titre}</span>
              <span className="min-w-0">
                <span className="line-clamp-2 break-words">{l.texte}{l.fort && <b> {l.fort}</b>}</span>
                {l.plus && <span className="block text-navy-900/65">{l.plus}</span>}
              </span>
            </span>
          ))}
        </span>
      )}
      {detail === undefined && <span className="mt-2 block text-sm text-navy-900/65">Chargement…</span>}
      {detail === null && <span className="mt-2 block text-sm text-navy-900/65">Informations indisponibles pour le moment.</span>}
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
