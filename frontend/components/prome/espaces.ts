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

/**
 * The technician screen opens with the link of the QR code: the machine and the day
 * travel in the address, so the phone can ask the engine again on its own.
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
    href: LIEN_TECHNICIEN,
    chemin: "/technicien",
    nom: "Technician",
    titre: "Technician",
    pour: "The repeated breakdown, the likely parts, the report.",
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
