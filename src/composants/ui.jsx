// GesSchool — primitives UI partagées (identité navy/or).
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { messageErreur } from "@/lib/erreurs.js";

// --- Indicateur clé (KPI) : valeur + libellé + sous-texte optionnel ---
// ton : navy | or | vert | rouge ; tonValeur : classe couleur explicite (prioritaire).
// `serie` (facultatif) : quelques valeurs dans l'ordre du temps, tracées en
// petite courbe sous le chiffre — la tendance se lit sans graphique.
export function Kpi({ label, valeur, suffixe, sous, ton, tonValeur, serie, chargement = false }) {
  const tons = { navy: "text-navy-900", or: "text-or-600", vert: "text-emerald-700", rouge: "text-rose-700" };
  const traits = { navy: "rgb(var(--navy-900))", or: "rgb(var(--or-500))", vert: "#10b981", rouge: "#e11d48" };
  return (
    <Carte className="p-5">
      <p className="text-sm font-medium text-navy-900/60">{label}</p>
      {chargement ? (
        <div className="mt-2 h-9 animate-pulse rounded bg-navy-900/5" />
      ) : (
        <p className={`mt-1.5 font-display text-3xl font-bold ${tonValeur || tons[ton] || tons.navy}`}>
          {valeur ?? "—"}{suffixe && <span className="ml-1 text-base font-normal text-navy-900/40">{suffixe}</span>}
        </p>
      )}
      {sous && !chargement && <p className="mt-1 text-xs font-medium text-navy-900/55">{sous}</p>}
      {serie?.length > 1 && !chargement && <Tendance serie={serie} couleur={traits[ton] || traits.or} />}
    </Carte>
  );
}

// Petite courbe de tendance (sans axes) : décorative, la valeur est déjà écrite.
function Tendance({ serie, couleur }) {
  const max = Math.max(...serie), min = Math.min(...serie);
  const h = (v) => (max === min ? 14 : 26 - ((v - min) / (max - min)) * 24);
  const pts = serie.map((v, i) => `${(i * 100) / (serie.length - 1)},${h(v)}`).join(" ");
  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" className="mt-3 h-7 w-full" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={couleur} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// --- Onglets soulignés : passent à la ligne pour rester tous visibles (pas
// de scroll latéral sur mobile). Accessibles (role/aria-selected). items : [[cle, label], …]
// Chaque onglet porte son propre filet : replié sur deux lignes, l'onglet
// actif reste repérable.
export function Onglets({ items, actif, onChange }) {
  return (
    <div className="flex flex-wrap gap-x-6 border-b border-navy-900/10" role="tablist">
      {items.map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={actif === k} onClick={() => onChange(k)}
          className={`-mb-px border-b-2 py-2.5 text-sm font-medium transition ${actif === k ? "border-or-500 text-navy-900" : "border-transparent text-navy-900/60 hover:text-navy-900"}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

// --- Bouton-icône : zone tactile confortable (~36 px) + libellé accessible ---
export function IconeBouton({ children, className = "", ...props }) {
  return (
    <button type="button"
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-navy-900/40 transition hover:bg-navy-900/5 hover:text-navy-900 ${className}`}
      {...props}>
      {children}
    </button>
  );
}

// --- Tuile « À traiter » : cliquable (lien OU bouton), colorée si active ---
// ton : rouge | or | navy. Rend un <Link> si `to`, sinon un <button onClick>.
export function TuileAlerte({ to, onClick, label, valeur, sousTexte, actif = false, ton = "navy", chargement = false }) {
  const cadre = {
    rouge: actif ? "border-rose-300 bg-rose-50" : "border-navy-900/10 bg-white",
    or: actif ? "border-or-500/40 bg-or-500/5" : "border-navy-900/10 bg-white",
    navy: actif ? "border-navy-800/30 bg-navy-900/5" : "border-navy-900/10 bg-white",
  };
  const chiffre = actif
    ? (ton === "rouge" ? "text-rose-700" : ton === "or" ? "text-or-600" : "text-navy-900")
    : "text-navy-900/30";
  const cls = `block rounded-2xl border p-5 text-left transition hover:border-navy-900/30 ${cadre[ton]}`;
  const inner = (
    <>
      <p className="text-sm font-medium text-navy-900/60">
        {label}
        {actif && !chargement && <span className="ml-1.5 align-middle text-xs" title="À traiter" aria-label="à traiter">⚠️</span>}
      </p>
      {chargement ? (
        <div className="mt-2 h-8 w-16 animate-pulse rounded bg-navy-900/10" />
      ) : (
        <p className={`mt-1 font-display text-3xl font-bold ${chiffre}`}>{valeur ?? 0}</p>
      )}
      {sousTexte && <p className="mt-1 text-xs text-navy-900/45">{sousTexte}</p>}
    </>
  );
  return to
    ? <Link to={to} className={cls}>{inner}</Link>
    : <button type="button" onClick={onClick} className={`${cls} w-full`}>{inner}</button>;
}

export function Bouton({ children, variante = "primaire", className = "", ...props }) {
  const variantes = {
    primaire: "bg-navy-900 text-creme hover:bg-navy-800 disabled:opacity-50",
    or: "bg-or-500 text-navy-900 hover:bg-or-400 disabled:opacity-50",
    fantome: "border border-navy-900/15 bg-white text-navy-900 hover:border-navy-900/40 disabled:opacity-50",
    danger: "bg-rose-600 text-white hover:bg-rose-500 disabled:opacity-50",
  };
  return (
    <button
      className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition max-lg:min-h-11 ${variantes[variante]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Champ({ label, className = "", ...props }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-navy-900/70">{label}</span>}
      <input
        className={`w-full rounded-lg border border-navy-900/15 bg-white px-4 py-2.5 text-sm text-navy-900 outline-none transition focus:border-or-500 focus:ring-2 focus:ring-or-500/20 ${className}`}
        {...props}
      />
    </label>
  );
}

// Champ mot de passe avec bouton « œil » pour révéler/masquer la saisie.
// NB : ne révèle QUE ce que l'on tape ; un mot de passe enregistré est haché
// et ne peut jamais être réaffiché.
export function ChampMotDePasse({ label, className = "", type, ...props }) {
  const [voir, setVoir] = useState(false);
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-navy-900/70">{label}</span>}
      <div className="relative">
        <input
          type={voir ? "text" : "password"}
          className={`w-full rounded-lg border border-navy-900/15 bg-white px-4 py-2.5 pr-12 text-sm text-navy-900 outline-none transition focus:border-or-500 focus:ring-2 focus:ring-or-500/20 ${className}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVoir((v) => !v)}
          aria-label={voir ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          title={voir ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          className="absolute right-0.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg text-navy-900/40 transition hover:bg-navy-900/5 hover:text-navy-900/70"
        >
          {voir ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 3l18 18" />
              <path d="M10.6 10.6a3 3 0 004.2 4.2" />
              <path d="M9.9 5.1A9.5 9.5 0 0112 5c6.5 0 10 7 10 7a17.2 17.2 0 01-3.3 4.1M6.6 6.6A17.3 17.3 0 002 12s3.5 7 10 7a9.6 9.6 0 004.1-.9" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
    </label>
  );
}

// Sans année scolaire courante, la plupart des pages n'ont rien à afficher.
// Mieux vaut le dire que de laisser un écran vide inexplicable.
export function SansAnnee() {
  return (
    <Carte className="p-8">
      <p className="font-display text-base font-semibold text-navy-900">Aucune année scolaire ouverte</p>
      <p className="mt-1 text-sm text-navy-900/60">
        Cette page a besoin d'une année scolaire courante. Le promoteur peut en ouvrir une
        depuis <b>Pilotage → Passage d'année</b>.
      </p>
    </Carte>
  );
}

// Champ de recherche : même apparence partout, avec effacement rapide.
export function Recherche({ valeur, onChange, placeholder = "Rechercher…", className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-900/40"
        fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input
        type="search" value={valeur} onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder} aria-label={placeholder}
        className="w-full rounded-lg border border-navy-900/15 bg-white py-2.5 pl-9 pr-8 text-sm outline-none transition focus:border-or-500"
      />
      {valeur && (
        <button type="button" onClick={() => onChange("")} aria-label="Effacer la recherche"
          className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-navy-900/30 hover:bg-navy-900/5 hover:text-navy-900/60">✕</button>
      )}
    </div>
  );
}

// Filtre texte simple et tolérant (accents et casse ignorés).
export function filtreTexte(liste, q, champs) {
  const t = (v) => String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const r = t(q).trim();
  if (!r) return liste;
  return liste.filter((it) => champs.some((f) => t(typeof f === "function" ? f(it) : it[f]).includes(r)));
}

// Les attributs restants sont transmis au conteneur (id, aria-*, onClick…) :
// sans cela, une ancre ou un libellé d'accessibilité posé sur une Carte était
// silencieusement perdu.
// Bord fin, sans ombre (refonte) : sur le fond gris des pages, le blanc suffit
// à détacher la carte ; les ombres empilées alourdissaient les écrans chargés.
export function Carte({ children, className = "", ...props }) {
  return (
    <div className={`rounded-2xl border border-navy-900/10 bg-white ${className}`} {...props}>
      {children}
    </div>
  );
}

// Badge / pastille d'état — primitive réutilisable du design system.
// `ton` : neutre | navy | or | success | warning | danger | info.
export function Badge({ children, ton = "neutre", className = "" }) {
  const tons = {
    neutre: "bg-navy-900/5 text-navy-900/70 ring-navy-900/10",
    navy: "bg-navy-900/10 text-navy-900 ring-navy-900/15",
    or: "bg-or-500/15 text-or-600 ring-or-500/25",
    success: "bg-success-50 text-success-600 ring-success-500/25",
    warning: "bg-warning-50 text-warning-600 ring-warning-500/25",
    danger: "bg-danger-50 text-danger-600 ring-danger-500/25",
    info: "bg-info-50 text-info-600 ring-info-500/25",
  };
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tons[ton] || tons.neutre} ${className}`}>
      {children}
    </span>
  );
}

// Tableau réutilisable, cohérent et responsive (design system).
// `columns` : [{ key, label, align?, render?, hideMobile?, className?, tdClassName? }]
//   - align "right" applique automatiquement mono + tabular-nums (chiffres alignés) ;
//   - render(row, i) permet des cellules riches (badges, actions…) ;
//   - hideMobile masque la colonne sous `sm`.
// Le composant fournit son propre « chrome » (carte + défilement horizontal mobile).
export function Table({ columns, rows, keyField = "id", onRowClick, className = "" }) {
  const al = (a) => (a === "right" ? "text-right" : a === "center" ? "text-center" : "text-left");
  return (
    <div className={`overflow-x-auto rounded-2xl border border-navy-900/10 bg-white ${className}`}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-navy-900/10 bg-navy-900/[0.03] text-xs uppercase tracking-wide text-navy-900/60">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`px-4 py-3 font-semibold ${al(c.align)} ${c.hideMobile ? "hidden sm:table-cell" : ""} ${c.className || ""}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={row[keyField] ?? i}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`border-b border-navy-900/5 align-top last:border-0 ${onRowClick ? "cursor-pointer hover:bg-navy-900/[0.03]" : "hover:bg-navy-900/[0.02]"}`}
            >
              {columns.map((c) => (
                <td key={c.key} className={`px-4 py-3.5 ${al(c.align)} ${c.align === "right" ? "font-mono tabular-nums" : ""} ${c.hideMobile ? "hidden sm:table-cell" : ""} ${c.tdClassName || ""}`}>
                  {c.render ? c.render(row, i) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const FOCALISABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
// Modales ouvertes, la plus récente en dernier : seule celle du dessus réagit
// au clavier (une confirmation ouverte depuis une modale ne ferme plus les
// deux d'un seul Échap).
const pileModales = [];

export function Modale({ ouvert, onFermer, titre, children, large = false }) {
  const ref = useRef(null);
  //  ⚠️ `onFermer` PASSE PAR UNE REF, et l'effet ne dépend que de `ouvert`.
  //  Avec `[ouvert, onFermer]`, un `onFermer={() => …}` écrit en ligne relançait
  //  l'effet à chaque rendu du parent — donc à chaque frappe dans un champ de la
  //  modale — et `focus()` reprenait le curseur au champ en cours de saisie.
  const fermer = useRef(onFermer);
  fermer.current = onFermer;
  // Élément qui avait le focus avant l'ouverture, pour le lui rendre ensuite.
  // Lu au rendu, avant qu'un `autoFocus` du contenu ne le déplace.
  const declencheur = useRef(null);
  if (ouvert && !declencheur.current) declencheur.current = document.activeElement;

  // Échap ferme ; Tab reste DANS la boîte (sans quoi le clavier parcourt la
  // page masquée derrière) ; à la fermeture, le focus revient au déclencheur.
  useEffect(() => {
    if (!ouvert) return;
    const moi = {};
    pileModales.push(moi);
    const onKey = (e) => {
      if (pileModales[pileModales.length - 1] !== moi) return;
      if (e.key === "Escape") { fermer.current?.(); return; }
      const boite = ref.current;
      if (e.key !== "Tab" || !boite) return;
      const elements = [...boite.querySelectorAll(FOCALISABLES)].filter((n) => n.getClientRects().length > 0);
      if (!elements.length) { e.preventDefault(); boite.focus(); return; }
      const premier = elements[0];
      const dernier = elements[elements.length - 1];
      const actif = document.activeElement;
      if (!boite.contains(actif)) { e.preventDefault(); (e.shiftKey ? dernier : premier).focus(); }
      else if (e.shiftKey && (actif === premier || actif === boite)) { e.preventDefault(); dernier.focus(); }
      else if (!e.shiftKey && actif === dernier) { e.preventDefault(); premier.focus(); }
    };
    document.addEventListener("keydown", onKey);
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      pileModales.splice(pileModales.indexOf(moi), 1);
      const el = declencheur.current;
      declencheur.current = null;
      if (el?.isConnected && typeof el.focus === "function") el.focus();
    };
  }, [ouvert]);

  if (!ouvert) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/40 p-2 backdrop-blur-[2px] sm:p-4" onClick={onFermer}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={typeof titre === "string" ? titre : undefined}
        tabIndex={-1}
        className={`flex max-h-[92dvh] w-full ${large ? "max-w-2xl" : "max-w-lg"} flex-col rounded-2xl bg-white shadow-xl outline-none`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-navy-900/10 px-6 py-4">
          <h3 className="font-display text-lg font-semibold text-navy-900">{titre}</h3>
          <button onClick={onFermer} aria-label="Fermer" className="text-navy-900/40 hover:text-navy-900">✕</button>
        </div>
        {/* contenu scrollable : occupe la hauteur restante, bas toujours atteignable */}
        <div className="min-h-0 flex-1 overflow-auto p-6" style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}>{children}</div>
      </div>
    </div>
  );
}

// État vide homogène (liste sans données) : icône + titre + explication + action.
export function EtatVide({ icone = "📭", titre, children, action, className = "" }) {
  return (
    <div className={`grid place-items-center rounded-2xl border border-dashed border-navy-900/15 bg-white/60 px-6 py-12 text-center ${className}`}>
      <div className="text-4xl">{icone}</div>
      {titre && <p className="mt-3 font-display text-lg font-semibold text-navy-900">{titre}</p>}
      {children && <p className="mt-1 max-w-md text-sm text-navy-900/50">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// Écran de secours pendant le chargement paresseux d'une page (React.lazy).
export function ChargementPage() {
  return (
    <div className="grid min-h-[45vh] place-items-center p-8" role="status" aria-label="Chargement">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-navy-900/15 border-t-or-500" />
    </div>
  );
}

// Bloc « squelette » animé pour les chargements.
export function Skeleton({ className = "" }) {
  return <div className={`animate-pulse rounded-lg bg-navy-900/10 ${className}`} />;
}

// Liste de cartes-squelettes (remplace « Chargement… »).
export function SkeletonListe({ lignes = 5, className = "" }) {
  return (
    <div className={`space-y-2 ${className}`} aria-hidden="true">
      {Array.from({ length: lignes }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border border-navy-900/10 bg-white p-4">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-1/5" />
          </div>
          <Skeleton className="h-6 w-16" />
        </div>
      ))}
    </div>
  );
}

// Bandeau d'information, d'avertissement ou d'erreur.
//
// 🔴 IL TRADUIT LES MESSAGES TECHNIQUES, et c'est le cœur du correctif.
// `messageErreur` n'était branché que sur les toasts (Feedback.jsx) : la même
// panne annonçait « Vous n'avez pas les droits pour cette action. » dans un
// toast et `new row violates row-level security policy for table "factures"`
// dans un bandeau — 152 appels à `setErreur(e.message)` dans 68 pages. Une
// directrice lisait la seconde phrase, qui en prime nomme les tables.
//
// On traduit ICI plutôt qu'aux 152 appels : un seul endroit, et tout
// `setErreur` à venir est correct sans que personne ait à y penser. L'état
// garde le message brut, utile au diagnostic ; seul l'affichage est traduit.
//
// Deux garde-fous : uniquement sur le ton « erreur » (un bandeau d'info n'est
// pas une panne), et uniquement sur du texte (les enfants peuvent être du JSX).
// ⚠️ Les phrases françaises de l'application passent par là aussi : voir
// l'en-tête de `erreurs.js` et `test/erreurs.test.mjs`, qui vérifient qu'aucune
// règle ne les réécrit.
export function Alerte({ ton = "erreur", children }) {
  if (!children) return null;
  const contenu = ton === "erreur" && typeof children === "string" ? messageErreur(children) : children;
  const tons = {
    erreur: "border-rose-300 bg-rose-50 text-rose-700",
    succes: "border-emerald-300 bg-emerald-50 text-emerald-700",
    // « or » = avertissement : à surveiller, mais rien n'est cassé.
    or: "border-or-500/40 bg-or-500/10 text-or-600",
    info: "border-navy-900/15 bg-creme text-navy-900/70",
  };
  // Annoncé aux lecteurs d'écran sans déplacer le focus : une erreur de façon
  // assertive (elle interrompt), le reste poliment.
  return (
    <div role={ton === "erreur" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${tons[ton]}`}>{contenu}</div>
  );
}
