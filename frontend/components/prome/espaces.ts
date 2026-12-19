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
  format: "Ordinateur" | "Téléphone" | "Grand écran";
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
    nom: "Appels",
    titre: "Service client et planning",
    pour: "Pendant l'appel : le plan d'action et le technicien à envoyer.",
    format: "Ordinateur",
    picto: "appel",
    pret: true,
  },
  {
    href: LIEN_TECHNICIEN,
    chemin: "/technicien",
    nom: "Technicien",
    titre: "Technicien",
    pour: "La panne répétée, les pièces probables, le rapport.",
    format: "Téléphone",
    picto: "outil",
    pret: true,
  },
  {
    href: "/direction",
    chemin: "/direction",
    nom: "Direction",
    titre: "Logistique et direction",
    pour: "Une seule décision, avec sa preuve.",
    format: "Ordinateur",
    picto: "direction",
    pret: true,
  },
  {
    href: "/journal",
    chemin: "/journal",
    nom: "Journal",
    titre: "Journal de nuit",
    pour: "Les règles testées, gardées ou rejetées.",
    format: "Grand écran",
    picto: "journal",
    pret: true,
  },
  {
    href: "/capot",
    chemin: "/capot",
    nom: "Capot",
    titre: "Sous le capot",
    pour: "L'examen, les droits et les limites de PROME.",
    format: "Ordinateur",
    picto: "contrat",
    pret: true,
  },
];
