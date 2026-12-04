import { useEffect, useState } from "react";
import { useAuth } from "@/contextes/AuthContext.jsx";
import { Alerte } from "@/composants/ui.jsx";
import { CadreAccueil, Gestes, AFaire, Reperes } from "@/composants/AccueilMetier.jsx";
import { statsPedagogie, donneesAppelsDuJour } from "@/lib/dashboard.js";
import { classesSansAppel } from "@/lib/maJournee.js";
import { getAnneeCourante } from "@/lib/academique.js";
import { vieScolaireDuJour } from "@/lib/viescolaire.js";
import { peutVoir } from "@/lib/permissions.js";
import { moduleActif } from "@/lib/modules.js";

const pl = (n, mot, motPl = `${mot}s`) => `${n} ${n > 1 ? motPl : mot}`;

//  L'ACCUEIL DU SURVEILLANT (étape 5 de l'audit de l'espace École, P2-16,
//  04/12/2026). Il arrivait sur la première page venue, sans « à faire ».
//  Sur le modèle des autres métiers : ce qui l'attend aujourd'hui — classes
//  sans appel, retards, justificatifs —, puis ses gestes.
export default function AccueilSurveillant() {
  const { ecoleId, profil, roles, modulesActifs } = useAuth();
  const [d, setD] = useState({ stats: null, jour: null, sansAppel: [] });
  const [erreur, setErreur] = useState("");
  const ouvert = (cle) => peutVoir(roles, cle) && moduleActif(modulesActifs, cle);

  useEffect(() => {
    let vivant = true;
    const maj = (x) => { if (vivant) setD((v) => ({ ...v, ...x })); };
    (async () => {
      try {
        const annee = await getAnneeCourante(ecoleId);
        const [stats, jour] = await Promise.all([statsPedagogie(ecoleId, annee?.id), vieScolaireDuJour(ecoleId)]);
        maj({ stats, jour });
        donneesAppelsDuJour(ecoleId, annee?.id).then((a) => a && maj({ sansAppel: classesSansAppel(a) })).catch(() => {});
      } catch (e) { if (vivant) setErreur(e.message); }
    })();
    return () => { vivant = false; };
  }, [ecoleId]);

  const { stats: s, jour, sansAppel } = d;
  const lignes = !s || !jour ? [] : [
    ouvert("appel") && sansAppel.length > 0 && {
      to: `/appel?classe=${sansAppel[0].id}`, ton: "rouge", bouton: "Faire l'appel",
      titre: `${pl(sansAppel.length, "classe")} sans appel : ${sansAppel.slice(0, 3).map((c) => c.libelle).join(", ")}${sansAppel.length > 3 ? "…" : ""}` },
    ouvert("vie_scolaire") && jour.retards > 0 && {
      to: "/vie-scolaire", ton: "or", bouton: "Voir", titre: `${pl(jour.retards, "retard")} aujourd'hui` },
    ouvert("assiduite") && s.justifEnAttente > 0 && {
      to: "/assiduite", ton: "bleu", bouton: "Examiner", titre: `${pl(s.justifEnAttente, "justificatif")} d'absence déposé${s.justifEnAttente > 1 ? "s" : ""} par les parents` },
    ouvert("assiduite") && s.absNonJustif > 0 && {
      to: "/assiduite", ton: "rouge", bouton: "Relancer", titre: pl(s.absNonJustif, "absence non justifiée", "absences non justifiées") },
  ].filter(Boolean);

  const gestes = [
    ouvert("appel") && { titre: "Feuille de présence", sous: "Faire ou corriger un appel", icone: "appel", fond: "vert", to: "/appel" },
    ouvert("vie_scolaire") && { titre: "Vie scolaire", sous: "Absences, retards, incidents", icone: "vie_scolaire", fond: "bleu", to: "/vie-scolaire" },
    ouvert("assiduite") && { titre: "Assiduité", sous: "Justificatifs et relances", icone: "assiduite", fond: "violet", to: "/assiduite" },
    ouvert("messagerie") && { titre: "Messages", sous: "Parents et équipe", icone: "messagerie", fond: "jaune", to: "/messagerie" },
  ].filter(Boolean);

  return (
    <CadreAccueil prenom={profil?.prenom}>
      <Alerte ton="erreur">{erreur}</Alerte>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <AFaire titre="À faire aujourd'hui" chargement={(!s || !jour) && !erreur} lignes={lignes} />
        {s && jour && (
          <Reperes titre="Aujourd'hui" to="/vie-scolaire" lien="Ouvrir la vie scolaire"
            lignes={[
              ["Élèves absents", jour.absents, jour.absents > 0 ? "text-rose-700" : ""],
              ["Élèves en retard", jour.retards, jour.retards > 0 ? "text-or-600" : ""],
              ["Absences cette semaine", s.absSemaine],
            ]} />
        )}
      </div>
      <Gestes items={gestes} colonnes="sm:grid-cols-2" />
    </CadreAccueil>
  );
}
