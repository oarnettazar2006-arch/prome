// What Prome may do, in one list. Every route calls `allow` before it acts: an action that is not here does not run,
// and lib/harness/harness.test.mjs fails if a route forgets to ask.
import type { ChampDecision, DroitHarness, NiveauDroit } from "../api/types.ts";
import { RequestError } from "../engine/errors.ts";

const RIGHTS = {
  // ---------- alone: read, compute, propose ----------
  dire_son_etat: {
    action: "Dire qui calcule, et avec quels droits",
    niveau: "seul",
    raison: "Chacun peut vérifier ce que fait Prome.",
  },
  remplir_fiche: {
    action: "Écouter un appel et proposer une fiche, avec sa gravité",
    niveau: "seul",
    raison: "C'est une proposition. Un doute donne une question, jamais un choix au hasard.",
  },
  proposer_visite: {
    action: "Proposer des pièces et des techniciens",
    niveau: "seul",
    raison: "Prome lit l'historique et les stocks. Il ne réserve rien.",
  },
  preparer_brief: {
    action: "Préparer le brief du technicien",
    niveau: "seul",
    raison: "Chaque phrase vient d'une visite passée.",
  },
  rediger_brouillon: {
    action: "Écrire le brouillon d'un compte rendu dicté",
    niveau: "seul",
    raison: "Le brouillon reste à valider par le technicien.",
  },
  tester_lecon: {
    action: "Tester une leçon sur les visites passées",
    niveau: "seul",
    raison: "L'examen se refait à chaque demande. Une leçon sans effet est écartée.",
  },
  calculer_achat: {
    action: "Calculer quelles pièces ajouter aux camions",
    niveau: "seul",
    raison: "Prome montre le prix et l'effet simulé. Il n'achète rien.",
  },
  calculer_pertes: {
    action: "Compter où l'entreprise perd de l'argent",
    niveau: "seul",
    raison: "Prome compte dans les fichiers et montre sa méthode. Il ne facture rien et n'écrit à personne.",
  },
  montrer_dossier: {
    action: "Montrer au technicien les dossiers acceptés",
    niveau: "seul",
    raison: "Il montre seulement ce qu'une personne a accepté.",
  },

  // ---------- a person decides ----------
  accepter_dossier: {
    action: "Accepter un dossier et le partager avec le technicien",
    niveau: "humain",
    raison: "Le planificateur accepte ou corrige. Prome n'accepte rien lui-même.",
  },
  reserver_mac: {
    action: "Réserver le Mac à l'ordinateur de scène",
    niveau: "humain",
    raison: "Il faut la clé de l'équipe. Pendant ce temps, le public est lu par des règles simples.",
  },
  choisir_technicien: {
    action: "Choisir le technicien",
    niveau: "humain",
    raison: "Le planning connaît les personnes. Prome ne tire aucune règle de ce choix.",
  },
  changer_gravite: {
    action: "Changer une gravité",
    niveau: "humain",
    raison: "Aucun fichier ne contient la bonne réponse. La consigne de la personne s'affiche comme telle.",
  },
  corriger_piece: {
    action: "Corriger une pièce proposée",
    niveau: "humain",
    raison: "La correction passe le même examen que les leçons de Prome.",
  },
  valider_compte_rendu: {
    action: "Valider un compte rendu",
    niveau: "humain",
    raison: "Le technicien était sur place. Aucune route ne valide à sa place.",
  },
  acheter_pieces: {
    action: "Acheter des pièces",
    niveau: "humain",
    raison: "L'argent est décidé par la présidente. Aucune route ne commande.",
  },
  envoyer_facture: {
    action: "Envoyer une facture",
    niveau: "humain",
    raison: "Prome montre ce qui reste à facturer, avec la date limite. Aucune route n'envoie de facture.",
  },
  envoyer_proposition: {
    action: "Proposer de nouveau un contrat",
    niveau: "humain",
    raison: "Prome montre l'ancien contrat pendant l'appel. La personne au téléphone décide. Aucune route n'envoie de proposition.",
  },
  envoyer_message: {
    action: "Envoyer un message à un client ou à un collègue",
    niveau: "humain",
    raison: "Aucune route n'envoie de message aujourd'hui.",
  },

  // ---------- never ----------
  noter_personne: {
    action: "Noter une personne",
    niveau: "jamais",
    raison: "Les techniciens sont comparés par groupes. Aucun taux individuel ne sort du moteur.",
  },
  effacer_historique: {
    action: "Effacer ou modifier l'historique",
    niveau: "jamais",
    raison: "Les fichiers sont lus. Aucun code du moteur n'écrit dedans.",
  },
  ecrire_outil: {
    action: "Écrire dans un outil de l'entreprise",
    niveau: "jamais",
    raison: "Aujourd'hui, l'accès commun aux outils ne sait que lire.",
  },
} as const satisfies Record<string, DroitHarness>;

type At<N extends NiveauDroit> = {
  [K in keyof typeof RIGHTS]: (typeof RIGHTS)[K]["niveau"] extends N ? K : never;
}[keyof typeof RIGHTS];
/** What Prome does by itself. */
export type Alone = At<"seul">;
/** What only a person decides. */
export type ByHuman = At<"humain">;

/** The action behind each correction a person sends to POST /api/decisions. */
export const CORRECTION = {
  gravite: "changer_gravite",
  piece: "corriger_piece",
  technicien: "choisir_technicien",
} as const satisfies Record<ChampDecision, ByHuman>;

/**
 * Called by a route before it acts. An action of a person needs `"humain"`: the request then carries that person's
 * decision. There is no login yet: this says who decides, it does not prove who is at the keyboard.
 */
export function allow(action: Alone): void;
export function allow(action: ByHuman, decidedBy: "humain"): void;
export function allow(action: string, decidedBy?: "humain"): void {
  const right: DroitHarness | undefined = Object.hasOwn(RIGHTS, action) ? RIGHTS[action as keyof typeof RIGHTS] : undefined;
  if (right?.niveau === "seul" || (right?.niveau === "humain" && decidedBy === "humain")) return;
  throw new RequestError("action_interdite", "Prome n'a pas le droit de faire cela.", 403);
}

export const rightOf = (action: string): DroitHarness | null =>
  Object.hasOwn(RIGHTS, action) ? RIGHTS[action as keyof typeof RIGHTS] : null;
export const rights = (): DroitHarness[] => Object.values(RIGHTS);
