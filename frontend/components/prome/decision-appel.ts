// The decision of one real call, built from the two answers of the engine.
// The facts, the figures and the reasons are the engine's. Only the two sentences
// marked "house rule" are written here.

import type { AppelsResponse, OptionTechnicien, PropositionsResponse } from "@/lib/api/types";
import { en, enListe, enMachine } from "./anglais";
import { LIBELLE_OPTION } from "./cheminement-donnees";
import type { Decision, Preuve } from "./decision";
import { jourFr, milliers } from "./depuis-api";
import { noter } from "./langue-memoire";

/** `null` while nobody can be sent: the machine is unknown, or no technician fits. */
export function decisionDeLAppel(
  appel: AppelsResponse,
  p: PropositionsResponse,
  option: OptionTechnicien | undefined,
): Decision | null {
  const { client, machine, symptome } = appel.fiche;
  if (!machine || !option) return null;
  const { prenom } = option.techniciens[0];
  const source = `engine answer of ${jourFr(p.date)} (POST /api/propositions)`;

  const preuves: Preuve[] = [
    {
      texte: `Past breakdowns, ${enMachine(machine)}`,
      valeur: milliers(p.casSemblables),
      source: `data/interventions, ${source}`,
    },
    ...p.pieces.map((piece): Preuve => ({
      texte: en(piece.libelle),
      valeur: `${milliers(piece.casSemblables)} case${piece.casSemblables > 1 ? "s" : ""}`,
      source: `${piece.ref}, ${en(piece.disponibilite.texte)}, ${source}`,
    })),
    ...appel.gravite.raisons.map((raison): Preuve => ({
      texte: en(raison),
      valeur: appel.gravite.niveau,
      source: "severity rules of the call-out procedure (POST /api/appels)",
    })),
  ];

  return {
    id: `appel-${machine.id}-${option.type}`,
    salle: "appel",
    espace: "service_client",
    horodatage: null,
    contexte: [
      { label: machine.id, docId: `data/parc/parc_equipements.csv, row ${machine.id}` },
      ...(client
        ? [
            { label: client.nom, docId: `data/crm, customer ${client.id}` },
            {
              label: client.sousContrat ? "Under contract" : "No contract",
              docId: `data/contrats/contrats_maintenance.csv, customer ${client.id}`,
            },
          ]
        : []),
    ],
    detection: p.recurrence
      ? `Repeated breakdown: ${en(p.recurrence.motif)}.`
      : noter(
          `${enMachine(machine)}: ${symptome ? en(symptome) : "breakdown to be specified"}.`,
          `${[machine.type, machine.marque].filter(Boolean).join(" ")}\u00a0: ${symptome ?? "panne à préciser"}.`,
        ),
    critique: p.recurrence !== null,
    preuves,
    recommandation: [
      `Send ${prenom}.`,
      // en() already puts the planning checks in lower case inside the sentence.
      `${enListe(option.raisons).join(". ")}.`,
      option.limite ? `Note: ${en(option.limite)}` : null,
      // House rule: a part that keeps failing is a symptom, not the cause.
      p.recurrence?.regle === "piece_repetee"
        ? "Ask them to find the cause before changing one more."
        : null,
    ]
      .filter(Boolean)
      .join(" "),
    // House rule: every decision is checked again after 30 days.
    suivi: `In 30 days: no new breakdown on ${machine.id}.`,
    statut: "en_attente",
    regle_source:
      "Likely part on board first, then knowing the machine, then the level. Never a score per person.",
    retient: `The planner sends ${prenom} (${LIBELLE_OPTION[option.type].toLowerCase()}). The file carries the machine, the breakdown and the parts to take.`,
    retient_correction:
      "Reason noted for this call. PROME never draws a rule about a person: to teach it something, correct the part just below.",
  };
}
