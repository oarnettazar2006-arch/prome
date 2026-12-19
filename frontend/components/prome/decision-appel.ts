// The decision of one real call, built from the two answers of the engine.
// The facts, the figures and the reasons are the engine's. Only the two sentences
// marked "house rule" are written here.

import type { AppelsResponse, OptionTechnicien, PropositionsResponse } from "@/lib/api/types";
import { LIBELLE_OPTION } from "./cheminement-donnees";
import type { Decision, Preuve } from "./decision";
import { jourFr, milliers } from "./depuis-api";

/** `null` while nobody can be sent: the machine is unknown, or no technician fits. */
export function decisionDeLAppel(
  appel: AppelsResponse,
  p: PropositionsResponse,
  option: OptionTechnicien | undefined,
): Decision | null {
  const { client, machine, symptome } = appel.fiche;
  if (!machine || !option) return null;
  const { prenom } = option.techniciens[0];
  const source = `réponse du moteur au ${jourFr(p.date)} (POST /api/propositions)`;

  const preuves: Preuve[] = [
    {
      texte: `Pannes passées, ${machine.type} ${machine.marque}`,
      valeur: milliers(p.casSemblables),
      source: `data/interventions, ${source}`,
    },
    ...p.pieces.map((piece): Preuve => ({
      texte: piece.libelle,
      valeur: `${milliers(piece.casSemblables)} cas`,
      source: `${piece.ref}, ${piece.disponibilite.texte}, ${source}`,
    })),
    ...appel.gravite.raisons.map((raison): Preuve => ({
      texte: raison,
      valeur: appel.gravite.niveau,
      source: "règles de gravité de la procédure de dépannage (POST /api/appels)",
    })),
  ];

  return {
    id: `appel-${machine.id}-${option.type}`,
    salle: "appel",
    espace: "service_client",
    horodatage: null,
    contexte: [
      { label: machine.id, docId: `data/parc/parc_equipements.csv, ligne ${machine.id}` },
      ...(client
        ? [
            { label: client.nom, docId: `data/crm, client ${client.id}` },
            {
              label: client.sousContrat ? "Sous contrat" : "Sans contrat",
              docId: `data/contrats/contrats_maintenance.csv, client ${client.id}`,
            },
          ]
        : []),
    ],
    detection: p.recurrence
      ? `Panne répétée : ${p.recurrence.motif}.`
      : `${machine.type} ${machine.marque} : ${symptome ?? "panne à préciser"}.`,
    critique: p.recurrence !== null,
    preuves,
    recommandation: [
      `Envoyer ${prenom}.`,
      // The engine lists the planning checks with capitals: here they sit inside a sentence.
      `${option.raisons.join(". ").replace(/, (Présent|Libre)/g, (m) => m.toLowerCase())}.`,
      option.limite ? `À savoir : ${option.limite}` : null,
      // House rule: a part that keeps failing is a symptom, not the cause.
      p.recurrence?.regle === "piece_repetee"
        ? "Lui demander de chercher la cause avant de changer encore la même pièce."
        : null,
    ]
      .filter(Boolean)
      .join(" "),
    // House rule: every decision is checked again after 30 days.
    suivi: `Dans 30 jours : aucune nouvelle panne sur ${machine.id}.`,
    statut: "en_attente",
    regle_source:
      "Pièce probable à bord d'abord, puis l'habitude de la machine et le niveau. Jamais de score par personne.",
    retient: `Le planning envoie ${prenom} (${LIBELLE_OPTION[option.type].toLowerCase()}). Le dossier porte la machine, la panne et les pièces à prendre.`,
    retient_correction:
      "Raison notée pour cet appel. PROME ne tire jamais de règle sur une personne : pour lui apprendre quelque chose, corrige la pièce juste en dessous.",
  };
}
