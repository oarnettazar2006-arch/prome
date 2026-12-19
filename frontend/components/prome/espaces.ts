// The spaces of PROME. A space that is not ready does not show on the home page:
// set `pret` to false to hide it.

export type EspaceConfig = {
  href: string;
  titre: string;
  pour: string;
  format: "Ordinateur" | "Téléphone" | "Grand écran";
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
    titre: "Service client et planning",
    pour: "Pendant l'appel : le plan d'action et le technicien à envoyer.",
    format: "Ordinateur",
    pret: true,
  },
  {
    href: LIEN_TECHNICIEN,
    titre: "Technicien",
    pour: "La panne répétée, les pièces probables, le rapport.",
    format: "Téléphone",
    pret: true,
  },
  {
    href: "/direction",
    titre: "Logistique et direction",
    pour: "Une seule décision, avec sa preuve.",
    format: "Ordinateur",
    pret: true,
  },
  {
    href: "/journal",
    titre: "Journal de nuit",
    pour: "Les règles testées, gardées ou rejetées.",
    format: "Grand écran",
    pret: true,
  },
];
