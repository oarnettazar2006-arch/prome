// The spaces of PROME. A space that is not ready does not show on the home page:
// set `pret` to false to hide it.

export type EspaceConfig = {
  href: string;
  titre: string;
  pour: string;
  format: "Ordinateur" | "Téléphone" | "Grand écran";
  pret: boolean;
};

export const ESPACES: EspaceConfig[] = [
  {
    href: "/appel",
    titre: "Service client et planning",
    pour: "Pendant l'appel : le plan d'action et le technicien à envoyer.",
    format: "Ordinateur",
    pret: true,
  },
  {
    href: "/terrain",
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
