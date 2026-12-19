// The spaces of PROME. A space that is not ready does not show on the home page
// nor in the rail: set `pret` to false to hide it.

import type { PictoId } from "./Embleme";

export type EspaceConfig = {
  href: string;
  /** Path without the query, to mark the current space in the rail. */
  chemin: string;
  /** Short name, for the rail and the title of the screen. */
  nom: string;
  titre: string;
  pour: string;
  format: "Desktop" | "Phone" | "Large screen";
  picto: PictoId;
  pret: boolean;
};

/** The technician's day, computed live: Lucas, on duty that day. */
export const LIEN_JOURNEE = "/tournee?tech=E084";

/**
 * The earlier example, in three saved screens: the machine and the day travel in the address.
 * These two values are used when the address gives none.
 */
export const MACHINE_PAR_DEFAUT = "EQ-242112";
export const DATE_PAR_DEFAUT = "2026-12-01";
export const LIEN_TECHNICIEN = `/technicien?machine=${MACHINE_PAR_DEFAUT}&date=${DATE_PAR_DEFAUT}`;

export const ESPACES: EspaceConfig[] = [
  {
    href: "/appel",
    chemin: "/appel",
    nom: "Calls",
    titre: "Customer service and scheduling",
    pour: "During the call: the action plan and the technician to send.",
    format: "Desktop",
    picto: "appel",
    pret: true,
  },
  {
    href: "/equipe",
    chemin: "/equipe",
    nom: "Team",
    titre: "Team",
    pour: "Who is where today, until when, and who is free.",
    format: "Desktop",
    picto: "planning",
    pret: true,
  },
  {
    href: LIEN_JOURNEE,
    chemin: "/technicien",
    nom: "Technician",
    titre: "Technician",
    pour: "The day's visits, the brief, the van, the report.",
    format: "Phone",
    picto: "outil",
    pret: true,
  },
  {
    href: "/direction",
    chemin: "/direction",
    nom: "Management",
    titre: "Logistics and management",
    pour: "One decision, with its proof.",
    format: "Desktop",
    picto: "direction",
    pret: true,
  },
  {
    href: "/journal",
    chemin: "/journal",
    nom: "Log",
    titre: "Night log",
    pour: "The rules tested, kept or rejected.",
    format: "Large screen",
    picto: "journal",
    pret: true,
  },
  {
    href: "/capot",
    chemin: "/capot",
    nom: "Hood",
    titre: "Under the hood",
    pour: "The exam, the rights and the limits of PROME.",
    format: "Desktop",
    picto: "contrat",
    pret: true,
  },
];
