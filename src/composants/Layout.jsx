import { useEffect, useState, useRef, Suspense } from "react";
import { NavLink, Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import { ChargementPage, Modale } from "@/composants/ui.jsx";
import { useAuth } from "@/contextes/AuthContext.jsx";
import Cachet from "@/composants/Cachet.jsx";
import { LIBELLES_ROLES, peutVoir, accueilMetier } from "@/lib/permissions.js";
import { espacesAccessibles, espaceParDefaut, espaceParId, espacesDeRoute, routeCouvre, routeOuvrable, itemPourType, grouperItems,
         routeDAtterrissage, libelleItem } from "@/lib/espaces.js";
import Tour from "@/composants/Tour.jsx";
import { TOUR_STAFF } from "@/lib/tours.js";
import { sectionAide } from "@/lib/aidePages.js";
import { compterASigner } from "@/lib/documents.js";
import { compterDemandesEnAttente } from "@/lib/demandes.js";
import { Icone } from "@/composants/Icones.jsx";
import { etatPush, activerPush, desactiverPush, pushSupporte } from "@/lib/push.js";
import InvitePush from "@/composants/InvitePush.jsx";
import BandeauDemo from "@/composants/BandeauDemo.jsx";
import BandeauHorsLigne from "@/composants/BandeauHorsLigne.jsx";
import RechercheGlobale from "@/composants/RechercheGlobale.jsx";
import CentreNotifications from "@/composants/CentreNotifications.jsx";
import FenetreEncaisser from "@/composants/FenetreEncaisser.jsx";
import { EVENEMENT_ENCAISSER } from "@/lib/encaisser.js";
import { moduleActif } from "@/lib/modules.js";
import { compterNonLuesPersonnel } from "@/lib/notificationsPersonnel.js";
import InviteVisite from "@/composants/InviteVisite.jsx";
import GesProSignature from "@/composants/GesProSignature.jsx";
import { GestionBiometrie, InviteBiometrie } from "@/composants/Biometrie.jsx";

// Logo de l'école dans l'en-tête : image si l'école en a une, sinon le sceau (sigle).
function LogoEcole({ logoUrl, sigle, size }) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt=""
        className="shrink-0 rounded-lg bg-white object-contain"
        style={{ width: size, height: size, padding: 2 }}
      />
    );
  }
  return <Cachet size={size} sigle={sigle} className="text-or-500" />;
}

// Section repliable de la barre latérale. Pédagogie porte une vingtaine
// d'entrées : sans regroupement, la liste devient illisible.
//
// Elle s'ouvre d'office si la page courante s'y trouve — on ne cache jamais
// à l'utilisateur où il est. L'état est mémorisé par titre, pour que le menu
// se retrouve tel qu'on l'a laissé d'une visite à l'autre.
// L'état de repli est partagé par la barre latérale ET la grille de tuiles
// du téléphone : replier « Bibliothèque » sur mobile la retrouve repliée sur
// l'ordinateur. Une même clé, deux affichages.
const cleSection = (titre) => `menu_sec_${titre}`;
//  Repliées tant que l'utilisateur ne les a pas ouvertes (étape 5, P2-15) :
//  ce qui sert rarement ne doit pas repousser l'appel et les notes.
const REPLIEES_PAR_DEFAUT = new Set(["Plus d'outils", "Administration"]);
const sectionOuverte = (titre) => {
  if (!titre) return true;
  try { const v = localStorage.getItem(cleSection(titre)); if (v !== null) return v === "1"; }
  catch { /* navigation privée, stockage bloqué : on ouvre */ }
  return !REPLIEES_PAR_DEFAUT.has(titre);
};
const memoriserSection = (titre, ouvert) => {
  try { localStorage.setItem(cleSection(titre), ouvert ? "1" : "0"); } catch { /* ignoré */ }
};

function Section({ titre, actif, pastilles = 0, children }) {
  const [ouvert, setOuvert] = useState(() => sectionOuverte(titre));

  // Naviguer vers une page d'une section fermée doit la rouvrir.
  useEffect(() => { if (actif) setOuvert(true); }, [actif]);

  if (!titre) return children;

  const basculer = () => {
    setOuvert((o) => { memoriserSection(titre, !o); return !o; });
  };

  return (
    <div className="pt-1">
      <button onClick={basculer} aria-expanded={ouvert}
        className="flex w-full items-center gap-2 rounded-lg px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-creme/40 transition hover:text-creme/70">
        <span className={`inline-block transition-transform ${ouvert ? "rotate-90" : ""}`}>›</span>
        <span className="truncate">{titre}</span>
        {!ouvert && pastilles > 0 && (
          <span className="ml-auto grid h-4 min-w-4 place-items-center rounded-full bg-or-500 px-1 text-[10px] font-bold text-navy-900">
            {pastilles}
          </span>
        )}
      </button>
      {/* Décalé et souligné d'un filet : le sous-niveau doit se lire
          d'un coup d'œil, sans avoir à relire les intitulés. */}
      {ouvert && (
        <div className="ml-5 space-y-1 border-l border-creme/10 pl-1">{children}</div>
      )}
    </div>
  );
}

// Même section, en version TUILES (téléphone). L'espace Pédagogie compte une
// vingtaine d'entrées : déplié d'un bloc, il impose plusieurs écrans de
// défilement pour atteindre la dernière. On replie ce dont on ne se sert pas.
//
// Sur fond clair, contrairement à `Section` qui vit sur le navy de la barre
// latérale — d'où les couleurs distinctes, pour le même geste.
// CONTRÔLÉE, contrairement à `Section` : l'en-tête de l'espace affiche
// « tout replier » ou « tout déplier » selon l'état des sections. Si chacune
// gardait le sien, ce libellé se figerait au premier repli.
function SectionTuiles({ titre, ouvert, onBascule, pastilles = 0, nb = 0, children }) {
  if (!titre) return children;

  return (
    <>
      <button type="button" onClick={onBascule} aria-expanded={ouvert}
        className="mb-2 flex w-full items-center gap-2 py-1 text-left text-[11px] font-semibold uppercase tracking-wide text-navy-900/45 transition active:text-navy-900">
        <span className={`inline-block text-sm transition-transform ${ouvert ? "rotate-90" : ""}`}>›</span>
        <span className="truncate">{titre}</span>
        <span className="font-normal text-navy-900/25">{nb}</span>
        {/* Replier ne doit jamais escamoter une alerte en attente. */}
        {!ouvert && pastilles > 0 && (
          <span className="ml-auto grid h-4 min-w-4 place-items-center rounded-full bg-or-500 px-1 text-[10px] font-bold text-navy-900">
            {pastilles}
          </span>
        )}
      </button>
      {ouvert && children}
    </>
  );
}

// GesSchool — shell applicatif responsive, organisé par ESPACES d'usage.
// Desktop : sidebar (menu latéral dense). Mobile : barre de navigation basse
// (espaces) + sous-modules en tuiles colorées.
export default function Layout() {
  const { ecole, profil, roles, deconnexion, estPromoteur, modulesActifs, estSuperAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);      // (desktop, hérité — non utilisé en mobile)
  //  Mobile : grille de tuiles de l'espace. Qui a un accueil de métier arrive
  //  sur ses gestes du jour ; la grille reste à un toucher (▦).
  const [tuiles, setTuiles] = useState(() => !accueilMetier(roles));
  const [compte, setCompte] = useState(false);  // mobile : panneau compte / déconnexion
  const [bio, setBio] = useState(false);        // fenêtre « Connexion par empreinte »
  const [profilOuvert, setProfilOuvert] = useState(false); // desktop : menu du compte (pied de barre)
  const [pushEtat, setPushEtat] = useState(null); // 'actif' | 'inactif' | 'refuse' | 'non_supporte'
  const [pushMsg, setPushMsg] = useState("");
  const [tour, setTour] = useState(false);
  const [recherche, setRecherche] = useState(false); // fenêtre de recherche globale (Ctrl+K)
  const [cloche, setCloche] = useState(false);         // panneau des notifications du personnel
  const [encaisser, setEncaisser] = useState(null);    // fenêtre « Encaisser » : { eleve } quand ouverte
  const [nonLues, setNonLues] = useState(0);
  const [aSigner, setASigner] = useState(0);
  const [demandes, setDemandes] = useState(0);
  const sigle = ecole?.sigle || "GS";

  // Compteurs d'attente affichés en pastille sur les menus concernés
  // (rafraîchis à chaque navigation). Le staff n'avait aucun signal : une
  // demande de document arrivait sans que personne ne le sache.
  useEffect(() => {
    compterASigner().then(setASigner).catch(() => {});
    compterDemandesEnAttente(ecole?.id).then(setDemandes).catch(() => {});
    compterNonLuesPersonnel(profil?.id, ecole?.id).then(setNonLues).catch(() => {});
  }, [location.pathname, ecole?.id, profil?.id]);

  //  Cloche (mig. 219) : recomptée à chaque navigation, et toutes les deux
  //  minutes tant que l'onglet est visible — une déclaration de paiement
  //  doit se voir sans recharger la page.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") compterNonLuesPersonnel(profil?.id, ecole?.id).then(setNonLues).catch(() => {});
    }, 120000);
    return () => clearInterval(t);
  }, [profil?.id, ecole?.id]);

  const pastille = (cle) => (cle === "signatures" ? aSigner : cle === "demandes" ? demandes : 0);

  // Notifications push (staff) : état chargé au montage (pour la sidebar
  // desktop) et rafraîchi à l'ouverture du menu Compte (mobile).
  useEffect(() => { etatPush().then(setPushEtat).catch(() => setPushEtat("non_supporte")); }, [compte]);
  const iOS = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const installee = typeof window !== "undefined" && (window.navigator.standalone || window.matchMedia?.("(display-mode: standalone)").matches);
  const basculerPush = async () => {
    setPushMsg("");
    try {
      if (pushEtat === "actif") { await desactiverPush(); setPushEtat("inactif"); }
      else { await activerPush(); setPushEtat("actif"); setPushMsg("Notifications activées ✓"); }
    } catch (e) { setPushMsg(e.message || "Action impossible."); }
  };

  // Visite guidée : PROPOSÉE au premier accès (voir InviteVisite), plus lancée
  // d'office par-dessus le tableau de bord.
  const fermerTour = () => { setTour(false); localStorage.setItem("tour_staff_v1", "done"); };

  // Menus d'un espace : uniquement les pages RÉELLEMENT ouvrables (rôle,
  // module actif, statut promoteur) — même critère que la garde de route,
  // pour ne jamais proposer un lien qui mènerait à un refus.
  const menusDe = (e) => (e?.items || []).filter((it) => !it.horsMenu && routeOuvrable(it, roles, estPromoteur, modulesActifs) && itemPourType(it, ecole));

  //  Libellé d'un item pour CET établissement : « Élèves » ou « Étudiants »,
  //  et « Notes (classes) » ou « Notes (UE) » quand les deux paliers
  //  cohabitent. La règle vit dans espaces.js, avec son explication.
  const libItem = (it) => libelleItem(it, ecole);

  // Espaces accessibles (par rôle), restreints à ceux qui ont au moins un menu.
  const accessibles = espacesAccessibles(roles, estPromoteur).filter((e) => menusDe(e).length > 0);
  const [espaceId, setEspaceId] = useState(() => espaceParDefaut(roles, estPromoteur)?.id);

  // Synchronise l'espace courant avec la route (si la route appartient à un
  // espace accessible non encore sélectionné, on bascule dessus).
  useEffect(() => {
    const candidats = espacesDeRoute(location.pathname).filter((e) =>
      accessibles.some((a) => a.id === e.id)
    );
    if (candidats.length && !candidats.some((e) => e.id === espaceId)) {
      setEspaceId(candidats[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const espaceCourant = espaceParId(espaceId) || accessibles[0] || espaceParDefaut(roles, estPromoteur);
  const items = menusDe(espaceCourant)
    // « À signer » ne s'affiche que s'il reste des documents en attente.
    .filter((it) => it.cle !== "signatures" || aSigner > 0);

  //  Recherche globale : Ctrl+K (⌘K sur Mac) depuis n'importe quel écran,
  //  ou « / » quand on n'est pas déjà en train d'écrire dans un champ.
  useEffect(() => {
    const touche = (e) => {
      const dansUnChamp = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setRecherche(true); }
      else if (e.key === "/" && !dansUnChamp) { e.preventDefault(); setRecherche(true); }
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, []);

  //  Fenêtre « Encaisser » (lot 3) : ouverte par un événement, pour que
  //  n'importe quel écran puisse la demander sans la monter lui-même. Seuls
  //  les rôles qui ouvrent Paiements l'obtiennent ; la RLS reste le verrou.
  const peutEncaisser = peutVoir(roles, "paiements") && moduleActif(modulesActifs, "paiements");
  useEffect(() => {
    if (!peutEncaisser) return undefined;
    const ouvrir = (e) => setEncaisser({ eleve: e.detail?.eleve || null });
    window.addEventListener(EVENEMENT_ENCAISSER, ouvrir);
    return () => window.removeEventListener(EVENEMENT_ENCAISSER, ouvrir);
  }, [peutEncaisser]);

  //  Les écrans proposés par la recherche : ceux du menu, tous espaces
  //  confondus, une seule fois chacun.
  const pagesRecherche = (() => {
    const vus = new Set();
    return accessibles.flatMap((e) => menusDe(e).map((it) => ({ to: it.to, label: libItem(it), espace: e.label, icone: it.icone, aide: it.aide })))
      .filter((p) => (vus.has(p.to) ? false : vus.add(p.to)));
  })();

  //  🔴 LA GRILLE CACHAIT LA PAGE (audit du 30/11/2026, P1-12). Sur
  //  téléphone, elle ne se fermait que par `ouvrirTuile`. Une page ouverte
  //  autrement — résultat de recherche, notification, lien, bouton retour —
  //  se chargeait DESSOUS : l'adresse changeait, l'écran non, et l'on
  //  croyait que la recherche ne marchait pas.
  //  Règle : tout changement d'adresse ferme la grille, sauf celui que
  //  provoque `changerEspace`, qui l'ouvre exprès (`garderTuiles`). Le
  //  premier affichage n'est pas un changement : la grille d'accueil reste.
  const cheminVu = useRef(location.pathname);
  const garderTuiles = useRef(false);
  useEffect(() => {
    const avant = cheminVu.current;
    if (avant === location.pathname) return;
    cheminVu.current = location.pathname;
    //  « / » n'est qu'un aiguillage : il renvoie aussitôt vers l'accueil du
    //  rôle (RedirectionAccueil). Ce n'est pas un geste de l'utilisateur, la
    //  grille d'arrivée doit rester ouverte.
    if (avant === "/") return;
    if (garderTuiles.current) { garderTuiles.current = false; return; }
    setTuiles(false);
  }, [location.pathname]);

  const changerEspace = (e) => {
    setEspaceId(e.id);
    setMenu(false);
    // Mobile : on atterrit sur la grille de tuiles de l'espace. Desktop :
    // les tuiles sont masquées, on ouvre directement la 1re page.
    setTuiles(true);
    //  ⚠️ PAS `menusDe(e)[0]` : la première entrée du menu est souvent un
    //  utilitaire (« À signer », Membres), et « À signer » est même masqué
    //  quand il n'y a rien à signer — on atterrissait donc sur une page
    //  absente du menu. `routeDAtterrissage` applique ici la règle que la
    //  connexion applique déjà : du travail d'abord.
    const cible = routeDAtterrissage(e, roles, estPromoteur, modulesActifs, ecole) || e.accueil;
    //  Seulement si l'adresse va vraiment changer : sinon le drapeau
    //  resterait levé et garderait la grille au changement suivant.
    if (cible !== location.pathname) garderTuiles.current = true;
    navigate(cible);
  };

  // Ouvrir une page depuis une tuile (mobile) : referme la grille.
  const ouvrirTuile = (to) => { setTuiles(false); navigate(to); };

  // Sections repliées de la grille de tuiles. L'état vit ICI, et non dans
  // chaque section : l'en-tête doit savoir si tout est replié pour proposer
  // le bon libellé. Semé depuis le stockage local, partagé avec la barre
  // latérale (même clé) — replier sur le téléphone vaut pour l'ordinateur.
  const [repliees, setRepliees] = useState(() => new Set());
  const semerReplis = (titres) =>
    setRepliees(new Set(titres.filter((t) => !sectionOuverte(t))));
  const basculerSection = (titre) =>
    setRepliees((s) => {
      const n = new Set(s);
      const ferme = !n.has(titre);
      if (ferme) n.add(titre); else n.delete(titre);
      memoriserSection(titre, !ferme);
      return n;
    });
  const basculerToutes = (titres) => {
    const toutReplie = titres.every((t) => repliees.has(t));
    titres.forEach((t) => memoriserSection(t, toutReplie));
    setRepliees(toutReplie ? new Set() : new Set(titres));
  };

  // --- Swipe animé entre espaces (mobile) : carrousel des grilles de tuiles ---
  const idxEspace = Math.max(0, accessibles.findIndex((e) => e.id === espaceCourant?.id));
  const pisteRef = useRef(null);
  const [larg, setLarg] = useState(0);          // largeur d'une page (px)
  const [dragX, setDragX] = useState(0);        // décalage sous le doigt (px)
  const [glisse, setGlisse] = useState(false);  // doigt posé → transition off
  const drag = useRef({ x: 0, y: 0, dir: null });

  useEffect(() => {
    const el = pisteRef.current;
    if (!el) return;
    const mesurer = () => setLarg(el.clientWidth);
    mesurer();
    window.addEventListener("resize", mesurer);
    return () => window.removeEventListener("resize", mesurer);
  }, [tuiles, accessibles.length]);

  const menusVisibles = (e) => menusDe(e).filter((it) => it.cle !== "signatures" || aSigner > 0);

  // À chaque ouverture du panneau, relire ce que l'utilisateur avait replié.
  // Sans cela, son choix serait perdu dès qu'il ouvre un module et revient.
  useEffect(() => {
    if (!tuiles) return;
    semerReplis([...new Set(
      accessibles.flatMap((e) => grouperItems(menusVisibles(e)).map((s) => s.groupe).filter(Boolean))
    )]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tuiles]);

  const onTouchStart = (e) => { drag.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, dir: null }; setGlisse(true); };
  const onTouchMove = (e) => {
    const t = e.touches[0];
    const dx = t.clientX - drag.current.x, dy = t.clientY - drag.current.y;
    if (!drag.current.dir) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      drag.current.dir = Math.abs(dx) > Math.abs(dy) ? "h" : "v"; // verrouille la direction
    }
    if (drag.current.dir === "h") {
      // Résistance élastique aux extrémités.
      const bord = (dx > 0 && idxEspace === 0) || (dx < 0 && idxEspace === accessibles.length - 1);
      setDragX(bord ? dx * 0.3 : dx);
    }
  };
  const onTouchEnd = () => {
    setGlisse(false);
    const seuil = Math.max(50, larg * 0.22);
    let ni = idxEspace;
    if (dragX < -seuil && idxEspace < accessibles.length - 1) ni = idxEspace + 1;
    else if (dragX > seuil && idxEspace > 0) ni = idxEspace - 1;
    setDragX(0);
    if (ni !== idxEspace) changerEspace(accessibles[ni]);
  };

  const initiales = `${(profil?.prenom?.[0] || "").toUpperCase()}${(profil?.nom?.[0] || "").toUpperCase()}` || "•";

  return (
    // h-[100dvh] : hauteur RÉELLEMENT visible sur iOS Safari (la barre d'adresse
    // rétrécit la fenêtre) — évite que la barre du bas passe sous le navigateur.
    <div className="flex h-[100dvh] overflow-hidden bg-fond text-navy-900">
      {/* Sidebar : desktop uniquement (sur mobile → barre basse + tuiles) */}
      <aside className="hidden w-64 flex-col bg-navy-900 text-creme lg:flex">
        <div className="flex items-center gap-3 px-6 py-5">
          <LogoEcole logoUrl={ecole?.logo_url} sigle={sigle} size={40} />
          <div className="min-w-0">
            <p className="truncate font-display text-base font-bold leading-none">{ecole?.nom || "GesSchool"}</p>
            <p className="text-xs text-creme/60">{sigle}</p>
          </div>
        </div>

        {/* Recherche globale */}
        <div className="flex gap-2 px-3 pb-3">
          <button type="button" onClick={() => setRecherche(true)}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-sm text-creme/60 transition hover:bg-white/10 hover:text-creme">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            Rechercher…
            <kbd className="ml-auto whitespace-nowrap rounded bg-white/10 px-1.5 text-[10px] text-creme/60">Ctrl K</kbd>
          </button>
          <button type="button" onClick={() => setCloche(true)} aria-label={nonLues ? `Notifications : ${nonLues} non lues` : "Notifications"}
            className="relative grid w-10 shrink-0 place-items-center rounded-lg bg-white/5 text-creme/70 transition hover:bg-white/10 hover:text-creme">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
            {nonLues > 0 && (
              <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{nonLues > 9 ? "9+" : nonLues}</span>
            )}
          </button>
        </div>

        {/* Sélecteur d'espace (si accès à plusieurs) */}
        {accessibles.length > 1 ? (
          <div className="px-3 pb-2" data-tour="espaces">
            <p className="mb-1 px-1 text-[10px] uppercase tracking-wide text-creme/40">Espace</p>
            <div className="grid grid-cols-2 gap-1">
              {accessibles.map((e) => (
                <button
                  key={e.id}
                  onClick={() => changerEspace(e)}
                  className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                    e.id === espaceCourant?.id ? "bg-or-500 text-navy-900" : "bg-navy-800/60 text-creme/80 hover:bg-navy-800"
                  }`}
                >
                  <span>{e.icone}</span>
                  <span className="truncate">{e.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="px-5 pb-2" data-tour="espaces">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-800/60 px-3 py-1 text-xs text-creme/70">
              {espaceCourant?.icone} {espaceCourant?.label}
            </span>
          </div>
        )}

        <nav className="mt-1 flex-1 space-y-1 overflow-y-auto px-3" data-tour="menu">
          {/*  Un menu vide ne doit pas ressembler à une panne. Le cas se
               produit quand tout ce qui était ouvert à ce rôle est masqué :
               module désactivé, palier non couvert, ou « À signer » seul et
               rien a signer. On le DIT, au lieu de laisser un bandeau noir. */}
          {items.length === 0 && (
            <p className="px-4 py-3 text-xs leading-relaxed text-creme/50">
              Aucun écran n&apos;est ouvert ici pour votre rôle.
              Demandez au promoteur de vérifier vos accès, ou les modules actifs
              de l&apos;établissement.
            </p>
          )}
          {grouperItems(items).map((sec, si) => (
            <Section key={sec.groupe || `libre-${si}`} titre={sec.groupe}
              actif={sec.items.some((x) => routeCouvre(x.to, location.pathname))}
              pastilles={sec.items.reduce((n, x) => n + pastille(x.cle), 0)}>
          {sec.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              title={item.aide}
              onClick={() => setMenu(false)}
              className={({ isActive }) =>
                //  Page active : fond à peine éclairci et filet or à gauche
                //  (maquette de refonte), au lieu du bloc doré plein.
                `flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm transition ${
                  isActive ? "bg-white/10 font-semibold text-white shadow-[inset_3px_0_0_rgb(var(--or-500))]" : "text-creme/80 hover:bg-white/5"
                }`
              }
            >
              <span className="w-5 text-center">{item.icone}</span>
              {libItem(item)}
              {pastille(item.cle) > 0 && (
                <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-or-500 px-1 text-[10px] font-bold text-navy-900">
                  {pastille(item.cle)}
                </span>
              )}
            </NavLink>
          ))}
            </Section>
          ))}
        </nav>

        {/*  Le pied de la barre tient en UNE ligne (audit de prise en main,
             03/11/2026) : il empilait nom, notifications, aide, empreinte,
             déconnexion, signature et version — environ 355 px, plus que le
             menu lui-même. Sur un portable de 768 px, il restait quatre
             lignes de menu. Tout cela s'ouvre désormais d'un clic sur le nom. */}
        <div className="relative border-t border-navy-800 px-3 py-3" data-tour="profil">
          {profilOuvert && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setProfilOuvert(false)} aria-hidden="true" />
              <div className="absolute inset-x-3 bottom-full z-50 mb-2 rounded-2xl bg-white p-3 text-navy-900 shadow-2xl" role="menu">
                {/* Activation des notifications sur cet appareil (desktop) */}
                {pushSupporte() && (
                  <button onClick={basculerPush}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-navy-900/80 hover:bg-creme">
                    <span>🔔 Notifications</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${pushEtat === "actif" ? "bg-emerald-500/15 text-emerald-700" : "bg-or-500/20 text-or-600"}`}>
                      {pushEtat === "actif" ? "ON" : "Activer"}
                    </span>
                  </button>
                )}
                {pushMsg && <p className="px-3 text-[11px] text-navy-900/60">{pushMsg}</p>}
                {estSuperAdmin && (
                  <Link to="/super-admin" onClick={() => setProfilOuvert(false)}
                    className="mt-1 block rounded-lg bg-or-500/15 px-3 py-2 text-sm font-medium text-or-600 hover:bg-or-500/25">
                    🛠️ Console super-admin
                  </Link>
                )}
          {/*  ⚠️ LE MANUEL DOIT ETRE ATTEIGNABLE, sinon il n'existe pas.
               Il a longtemps vecu dans `docs/`, c'est-a-dire nulle part pour
               une directrice. Il est desormais servi avec l'application et
               accessible a TOUS les roles : une enseignante en a autant
               besoin qu'un promoteur.
               ⚠️ ON POINTE VERS `aide.html`, ET NON VERS LE MANUEL : celui-ci
               fait plus de mille lignes. La page d'aide laisse choisir son
               guide de role — une enseignante qui cherche comment faire
               l'appel n'a pas a traverser la comptabilite.
               `target="_blank"` pour ne pas perdre le travail en cours. */}
                <a href="aide.html" target="_blank" rel="noopener noreferrer" onClick={() => setProfilOuvert(false)}
                  className="mt-1 block rounded-lg px-3 py-2 text-sm text-navy-900/80 hover:bg-creme">
                  📖 Aide &amp; mode d&apos;emploi
                </a>
                <button onClick={() => { setProfilOuvert(false); setTour(true); }}
                  className="mt-1 w-full rounded-lg px-3 py-2 text-left text-sm text-navy-900/80 hover:bg-creme">❓ Visite guidée</button>
                <button onClick={() => { setProfilOuvert(false); setBio(true); }}
                  className="mt-1 w-full rounded-lg px-3 py-2 text-left text-sm text-navy-900/80 hover:bg-creme">👆 Connexion par empreinte</button>
                <button onClick={deconnexion}
                  className="mt-2 w-full rounded-lg bg-navy-900 px-3 py-2 text-sm font-semibold text-creme hover:bg-navy-800">Déconnexion</button>
                <div className="mt-3 border-t border-navy-900/10 pt-2">
                  <GesProSignature ton="clair" avecContacts />
                </div>
              </div>
            </>
          )}
          <div className="flex items-center gap-2">
            <button onClick={() => setProfilOuvert((o) => !o)} aria-expanded={profilOuvert} aria-haspopup="menu"
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-navy-800">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy-800 text-xs font-bold text-or-500">{initiales}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-creme/90">{profil ? `${profil.prenom} ${profil.nom}` : "—"}</span>
                <span className="block truncate text-xs text-creme/50">{LIBELLES_ROLES[roles[0]] || roles[0] || "utilisateur"}</span>
              </span>
              <span className={`text-xs text-creme/40 transition-transform ${profilOuvert ? "rotate-180" : ""}`} aria-hidden="true">▲</span>
            </button>
            <button data-tour="aide" onClick={() => setTour(true)} title="Visite guidée" aria-label="Aide et visite guidée"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-creme/20 text-sm text-creme/70 hover:bg-navy-800">?</button>
          </div>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Barre du haut (mobile) : école + compte + bouton grille */}
        <div className="flex items-center gap-2.5 border-b border-navy-900/10 bg-navy-900 px-4 py-3 text-creme lg:hidden">
          <LogoEcole logoUrl={ecole?.logo_url} sigle={sigle} size={26} />
          <span className="truncate font-display font-bold">{ecole?.nom || "GesSchool"}</span>
          <button onClick={() => setCloche(true)} aria-label={nonLues ? `Notifications : ${nonLues} non lues` : "Notifications"}
            className="relative ml-auto grid h-9 w-9 place-items-center rounded-xl bg-navy-800 text-creme/80">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
            {nonLues > 0 && (
              <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{nonLues > 9 ? "9+" : nonLues}</span>
            )}
          </button>
          <button onClick={() => setRecherche(true)} aria-label="Rechercher"
            className="grid h-9 w-9 place-items-center rounded-xl bg-navy-800 text-creme/80">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          </button>
          <button onClick={() => setCompte(true)} aria-label="Mon compte"
            className="grid h-9 w-9 place-items-center rounded-full bg-navy-800 text-xs font-bold text-or-500">{initiales}</button>
          <button onClick={() => setTuiles((t) => !t)} aria-label="Menu des modules"
            className={`grid h-9 w-9 place-items-center rounded-xl text-lg ${tuiles ? "bg-or-500 text-navy-900" : "bg-navy-800 text-creme/80"}`}>▦</button>
        </div>

        {/* Panneau Compte (mobile) : profil, super-admin, aide, déconnexion */}
        {compte && (
          <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setCompte(false)}>
            <div className="absolute right-3 top-14 w-64 rounded-2xl border border-navy-900/10 bg-white p-4 text-navy-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}>
              <p className="font-display font-bold leading-tight">{profil ? `${profil.prenom} ${profil.nom}` : "—"}</p>
              <p className="text-xs text-navy-900/50">{LIBELLES_ROLES[roles[0]] || roles[0] || "utilisateur"}</p>
              {/* Notifications push sur ce téléphone */}
              <div className="mt-3 rounded-lg border border-navy-900/10 p-2.5">
                {pushSupporte() ? (
                  <button onClick={basculerPush}
                    className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm ${pushEtat === "actif" ? "text-emerald-700" : "text-navy-900/80"}`}>
                    <span>🔔 Notifications {pushEtat === "actif" ? "activées" : "sur ce téléphone"}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${pushEtat === "actif" ? "bg-emerald-500/15 text-emerald-700" : "bg-or-500/20 text-or-600"}`}>
                      {pushEtat === "actif" ? "ON" : "Activer"}
                    </span>
                  </button>
                ) : iOS && !installee ? (
                  <p className="px-1 text-xs text-navy-900/60">
                    📲 Pour recevoir les notifications sur iPhone : <b>Partager → Sur l'écran d'accueil</b>, puis rouvrez l'application depuis l'icône.
                  </p>
                ) : (
                  <p className="px-1 text-xs text-navy-900/45">Notifications non disponibles sur cet appareil.</p>
                )}
                {pushMsg && <p className="mt-1 px-1 text-[11px] text-navy-900/60">{pushMsg}</p>}
              </div>
              <button type="button" onClick={() => { setCompte(false); setBio(true); }}
                className="mt-2 flex w-full items-center justify-between rounded-lg border border-navy-900/10 px-3 py-2 text-sm text-navy-900/80">
                <span>👆 Connexion par empreinte</span>
                <span className="rounded-full bg-or-500/20 px-2 py-0.5 text-[10px] font-bold text-or-600">Gérer</span>
              </button>

              <div className="mt-3 space-y-1.5">
                {estSuperAdmin && (
                  <Link to="/super-admin" onClick={() => setCompte(false)}
                    className="block rounded-lg bg-or-500/15 px-3 py-2 text-center text-sm font-medium text-or-600">🛠️ Console super-admin</Link>
                )}
                <a href="aide.html" target="_blank" rel="noopener noreferrer"
                  onClick={() => setCompte(false)}
                  className="block rounded-lg border border-navy-900/15 px-3 py-2 text-center text-sm text-navy-900/80">📖 Aide &amp; mode d&apos;emploi</a>
                <button onClick={() => { setCompte(false); setTour(true); }}
                  className="w-full rounded-lg border border-navy-900/15 px-3 py-2 text-sm text-navy-900/80">❓ Visite guidée</button>
                <button onClick={deconnexion}
                  className="w-full rounded-lg bg-navy-900 px-3 py-2 text-sm font-semibold text-creme">Déconnexion</button>
              </div>
              <div className="mt-3 border-t border-navy-900/10 pt-2">
                <GesProSignature ton="clair" avecSlogan={false} avecContacts={false} />
              </div>
            </div>
          </div>
        )}

        {/* Connexion par empreinte ou visage (maquette, écran ③). */}
        <Modale ouvert={bio} onFermer={() => setBio(false)} titre="👆 Connexion par empreinte ou visage">
          {bio && <GestionBiometrie />}
        </Modale>

        <main className="relative flex-1 overflow-auto">
          <BandeauHorsLigne />
          {/* Bannière d'invitation : mobile uniquement (desktop = interrupteur sidebar). */}
          <div className="px-4 pt-4 empty:hidden sm:px-8"><BandeauDemo /></div>
          <div className="px-4 pt-4 empty:hidden sm:px-8 lg:hidden"><InvitePush /></div>
          <div className="px-4 pt-4 empty:hidden sm:px-8"><InviteBiometrie /></div>
          <Suspense fallback={<ChargementPage />}>
            <Outlet />
          </Suspense>

          {/* Carrousel de tuiles (mobile) : swipe animé d'un espace à l'autre.
              La piste contient une grille par espace ; elle suit le doigt puis
              se cale sur l'espace voisin au relâchement. */}
          {tuiles && (
            <div ref={pisteRef} className="absolute inset-0 z-20 overflow-hidden bg-creme lg:hidden"
              onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
              <div className="flex h-full"
                style={{
                  width: larg ? accessibles.length * larg : "100%",
                  transform: `translateX(${-(idxEspace * larg) + dragX}px)`,
                  transition: glisse ? "none" : "transform .28s cubic-bezier(.22,.61,.36,1)",
                }}>
                {accessibles.map((e) => {
                  const sections = grouperItems(menusVisibles(e));
                  const titres = sections.map((s) => s.groupe).filter(Boolean);
                  return (
                  <div key={e.id} className="h-full shrink-0 overflow-auto p-4" style={{ width: larg || "100%" }}>
                    <div className="mb-1 flex items-baseline justify-between gap-2">
                      <p className="font-display text-lg font-bold text-navy-900">{e.icone} {e.label}</p>
                      {/* Replier six sections une à une, c'est six gestes. */}
                      {titres.length > 1 && (
                        <button type="button" onClick={() => basculerToutes(titres)}
                          className="shrink-0 text-xs font-medium text-navy-900/45 underline-offset-2 active:text-navy-900 active:underline">
                          {titres.every((t) => repliees.has(t)) ? "Tout déplier" : "Tout replier"}
                        </button>
                      )}
                    </div>
                    <p className="mb-4 text-xs text-navy-900/50">
                      {accessibles.length > 1 && (
                        <span className="lg:hidden">Glissez ← → pour changer d&apos;espace · </span>
                      )}
                      <span className="lg:hidden">Touchez un module pour l&apos;ouvrir.</span>
                      <span className="hidden lg:inline">Cliquez un module pour l&apos;ouvrir.</span>
                    </p>
                    {sections.map((sec, si) => (
                    <div key={sec.groupe || `g${si}`} className={si ? "mt-4" : ""}>
                    <SectionTuiles titre={sec.groupe} nb={sec.items.length}
                      ouvert={!repliees.has(sec.groupe)}
                      onBascule={() => basculerSection(sec.groupe)}
                      pastilles={sec.items.reduce((n, x) => n + pastille(x.cle), 0)}>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                      {sec.items.map((item) => (
                        <button key={item.to} onClick={() => ouvrirTuile(item.to)}
                          className="group relative flex min-h-[100px] flex-col items-start justify-between rounded-2xl border border-white/5 bg-navy-800 p-4 text-left shadow-md ring-1 ring-inset ring-white/5 transition active:scale-[.98]">
                          <Icone name={item.cle} className="h-7 w-7 text-or-500" />
                          <span className="text-sm font-semibold text-creme">
                            {libItem(item)}
                            {/*  Une phrase pour les noms qui se ressemblent
                                 (Cahier de textes, Avancement, Programmation…). */}
                            {item.aide && <span className="mt-1 block text-[11px] font-normal leading-snug text-creme/55">{item.aide}</span>}
                          </span>
                          {pastille(item.cle) > 0 && (
                            <span className="absolute right-2.5 top-2.5 grid h-5 min-w-5 place-items-center rounded-full bg-or-500 px-1.5 text-[11px] font-bold text-navy-900 shadow">
                              {pastille(item.cle)}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                    </SectionTuiles>
                    </div>
                    ))}
                  </div>
                  );
                })}
              </div>
              {/* Points indicateurs d'espace */}
              {accessibles.length > 1 && (
                <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
                  {accessibles.map((e, i) => (
                    <span key={e.id} className={`h-1.5 rounded-full transition-all ${i === idxEspace ? "w-4 bg-or-500" : "w-1.5 bg-navy-900/20"}`} />
                  ))}
                </div>
              )}
            </div>
          )}
        </main>

        {/* Barre de navigation basse (mobile) : les espaces */}
        {accessibles.length > 1 && (
          <nav className="grid flex-none border-t border-white/10 bg-navy-900 text-creme lg:hidden"
            style={{ gridTemplateColumns: `repeat(${accessibles.length}, minmax(0, 1fr))`, paddingBottom: "env(safe-area-inset-bottom)" }}
            role="tablist" aria-label="Espaces">
            {accessibles.map((e) => {
              const actif = e.id === espaceCourant?.id;
              return (
                <button key={e.id} onClick={() => changerEspace(e)} role="tab" aria-selected={actif}
                  className={`flex flex-col items-center gap-1 py-2 ${actif ? "text-or-500" : "text-creme/60"}`}>
                  <span className="text-xl leading-none">{e.icone}</span>
                  <span className="text-[10px] font-semibold">{e.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Mobile : au-dessus de la barre des espaces (au-dessus des tuiles aussi,
          qui recouvrent le contenu). Desktop : en bas, à droite de la sidebar,
          loin des toasts (en bas à droite). */}
      <InviteVisite cle="tour_staff_v1" onLancer={() => setTour(true)}
        className={`inset-x-3 lg:inset-x-auto lg:bottom-6 lg:left-[17.5rem] lg:w-96 ${
          accessibles.length > 1 ? "bottom-[calc(4.5rem+env(safe-area-inset-bottom))]" : "bottom-[calc(1rem+env(safe-area-inset-bottom))]"
        }`} />
      <Tour steps={TOUR_STAFF} ouvert={tour} onFermer={fermerTour} />
      <RechercheGlobale ouvert={recherche} onFermer={() => setRecherche(false)} pages={pagesRecherche} />
      <CentreNotifications ouvert={cloche} onFermer={() => setCloche(false)} onChange={setNonLues} />
      <FenetreEncaisser ouvert={!!encaisser} eleve={encaisser?.eleve} onFermer={() => setEncaisser(null)} />
    </div>
  );
}

// En-tête de page réutilisable (responsive).
//  Le « ? » ouvre la section du mode d'emploi consacrée à CET écran
//  (src/lib/aidePages.js), dans un nouvel onglet pour ne pas perdre la saisie.
export function EnTete({ titre, sousTitre, action }) {
  const ancre = sectionAide(useLocation().pathname);
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-900/10 bg-white px-4 py-4 sm:px-8 sm:py-5">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="font-display text-xl font-bold text-navy-900 sm:text-2xl">{titre}</h1>
          {ancre && (
            <a href={`mode-emploi.html#${ancre}`} target="_blank" rel="noopener noreferrer"
              title="Aide sur cet écran" aria-label={`Aide : ${titre}`}
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-navy-900/15 text-xs font-semibold text-navy-900/50 transition hover:border-or-500 hover:text-navy-900">?</a>
          )}
        </div>
        {sousTitre && <p className="text-sm text-navy-900/50">{sousTitre}</p>}
      </div>
      {action}
    </header>
  );
}
