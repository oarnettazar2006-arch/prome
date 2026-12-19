// Everything Prome reads, in one list, with the rows counted now.
// « branche » means used today. For the company's tools: the files of the event, an export and not a live connection.
// « prevu » means not connected: nothing is read, nothing is simulated.
import type { OutilHarness } from "../api/types.ts";
import { countRows } from "../data/index.ts";
import { macState, type MacState } from "../engine/call/mac.ts";
import { isClaudeReady } from "../engine/claude.ts";

type Connected = Omit<OutilHarness, "etat" | "droit">;

const thousands = (n: number): string => n.toLocaleString("fr-FR");

/** What the Mac can do for this caller, at the time of the request. */
const MAC_NOW: Record<MacState, string> = {
  ready: "Le Mac répond en ce moment.",
  busy: "Le Mac est réservé à la scène en ce moment : des règles simples répondent.",
  away: "Le Mac ne répond pas en ce moment : le secours prend le relais.",
};

function connected(mac: MacState): Connected[] {
  const rows = countRows();
  return [
    {
      id: "historique",
      nom: "Historique des visites",
      systeme: "App terrain de Paris et bons papier de Lyon, fichiers exportés",
      lignes: rows.visits,
      usage: "Trouver les pièces probables, les pannes semblables et le brief. Une visite du jour même ou d'après n'est jamais lue.",
    },
    {
      id: "clients",
      nom: "Clients",
      systeme: "Sellsy à Paris, EBP à Lyon, fichiers exportés",
      lignes: rows.clients,
      usage: "Reconnaître l'établissement qui appelle.",
    },
    {
      id: "parc",
      nom: "Parc de machines",
      systeme: "Fichier du parc, deux sites, exporté",
      lignes: rows.machines,
      usage: "Reconnaître la machine en panne chez ce client.",
    },
    {
      id: "contrats",
      nom: "Contrats de maintenance",
      systeme: "Fichier des contrats des deux sites, exporté",
      lignes: rows.contracts,
      usage:
        "Tenir le délai promis : une panne sous contrat n'est jamais au dernier niveau. Montrer pendant l'appel un contrat échu, et compter ceux que personne n'a renouvelés.",
    },
    {
      id: "factures",
      nom: "Factures",
      systeme: "Sage à Paris, EBP à Lyon, fichiers exportés",
      lignes: rows.invoices,
      usage: "Trouver les visites jamais facturées, et vérifier la règle de calcul sur les vrais montants. Les factures de vente ne sont pas lues.",
    },
    {
      id: "journal-appels",
      nom: "Journal des appels",
      systeme: "Aircall, fichier exporté",
      lignes: rows.calls,
      usage: "Savoir quels clients au contrat échu appellent encore. Seules les dates de leurs appels sont lues, aucun numéro.",
    },
    {
      id: "stock-magasins",
      nom: "Stock des deux magasins",
      systeme: "Inventaire de Gennevilliers et de Vénissieux, fichier exporté",
      lignes: rows.stores,
      usage: "Dire où se trouve chaque pièce. Le fichier ne dit pas si elle est déjà réservée.",
    },
    {
      id: "stock-camions",
      nom: "Stock des camions",
      systeme: "Inventaire de novembre 2026, fichier exporté",
      lignes: rows.vanStock,
      usage: "Savoir quel technicien a la pièce à bord, et quoi ajouter aux camions.",
    },
    {
      id: "catalogue",
      nom: "Catalogue des pièces",
      systeme: "Références et prix, fichier exporté",
      lignes: rows.parts,
      usage: "Nommer une pièce et connaître son prix. Une référence absente n'est jamais proposée.",
    },
    {
      id: "planning",
      nom: "Planning de la semaine",
      systeme: "Visites prévues du 1er au 5 décembre 2026, fichier exporté",
      lignes: rows.planning,
      usage: "Écarter un technicien déjà pris sur le créneau.",
    },
    {
      id: "equipe",
      nom: "Équipe et présences",
      systeme: "Fichiers du personnel, exportés",
      lignes: rows.presence,
      usage: `Savoir lesquels des ${thousands(rows.technicians)} techniciens du fichier sont présents ce jour. Personne n'est noté.`,
    },
    {
      id: "modeles-locaux",
      nom: "Modèles d'IA locaux",
      systeme: "Whisper, Ministral et bge-m3, sur le Mac de l'équipe",
      lignes: null,
      usage: `Écrire la voix, lire l'appel et la dictée, retrouver des pannes dites autrement. ${MAC_NOW[mac]}`,
    },
    {
      id: "claude",
      nom: "Claude, le secours en ligne",
      systeme: "Service d'Anthropic, hors de l'entreprise",
      lignes: null,
      usage: `Lire un appel fini ou une dictée, seulement quand le Mac est éteint ou injoignable. Il reçoit ces mots, et pour un appel la liste des types et des marques de machines. Aucune fiche client. ${
        isClaudeReady() ? "Il est disponible en ce moment." : "Il n'est pas disponible en ce moment : des règles simples répondent."
      }`,
    },
  ];
}

interface Planned {
  id: string;
  nom: string;
  systeme: string;
  /** What Prome would read there. */
  reads: string;
  proposes: string;
  /** What stays with a person. */
  human: string;
}

const PLANNED: Planned[] = [
  {
    id: "teams",
    nom: "Teams",
    systeme: "Microsoft Teams, les canaux internes",
    reads: "les messages des canaux de travail",
    proposes: "un rappel quand une machine citée a déjà été dépannée",
    human: "écrire et envoyer le message",
  },
  {
    id: "messagerie",
    nom: "Outlook, ou une autre messagerie",
    systeme: "Outlook, que les équipes de Brévane disent utiliser. Ailleurs, ce serait par exemple Gmail",
    reads: "les demandes de dépannage reçues par courriel",
    proposes: "une fiche, comme pour un appel, et un brouillon de réponse",
    human: "relire et envoyer la réponse",
  },
  {
    id: "telephone",
    nom: "Téléphone de l'entreprise",
    systeme: "Aircall, le standard",
    reads: "la voix de l'appel, si l'appelant est prévenu",
    proposes: "la fiche pendant la conversation",
    human: "parler au client et accepter la fiche",
  },
  {
    id: "planning-direct",
    nom: "Planning en direct",
    systeme: "Le planning partagé de l'équipe",
    reads: "les créneaux pris et libérés dans la journée",
    proposes: "un technicien libre, avec la pièce à bord",
    human: "choisir le technicien et poser la visite",
  },
];

/** Asks the Mac if it is there, then counts the rows. */
export async function tools(): Promise<OutilHarness[]> {
  return [
    ...connected(await macState()).map((tool) => ({ ...tool, etat: "branche" as const, droit: "lecture" as const })),
    ...PLANNED.map(({ id, nom, systeme, reads, proposes, human }) => ({
      id,
      nom,
      systeme,
      etat: "prevu" as const,
      droit: "lecture" as const,
      lignes: null,
      usage: `Pas encore branché. Lirait : ${reads}. Proposerait : ${proposes}. Resterait à une personne : ${human}.`,
    })),
  ];
}
