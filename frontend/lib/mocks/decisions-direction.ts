// Example answer of GET /api/decisions/direction, in the format of docs/API.md (v1.7).
// It is the answer of the engine itself, copied as it was served on 19.12.2026.
// Nothing is rewritten by hand: the wording and the figures are the engine's.
// The type comes straight from lib/api/types.ts: if the contract changes, the build fails here.

import type { DecisionDirectionResponse } from "@/lib/api/types";

export const decisionDirectionExemple: DecisionDirectionResponse = {
  moteur: "cloud",
  carte: {
    salle: "Direction",
    espace: "direction",
    contexte: [
      { label: "Visites de Paris", docId: "interventions_idf.csv" },
      { label: "Stock des camions", docId: "stock_vehicules.csv" },
      { label: "Prix des pièces", docId: "catalogue_pieces.csv" },
    ],
    detection:
      "Quand la pièce manque dans le camion, le technicien repart la commander et revient. Pour 3996 pièces demandées sur l'année, seules 25 % étaient à bord.",
    preuves: [
      { texte: "Pièces demandées vraiment à bord", valeur: "1004 sur 3996" },
      { texte: "Pièces prévues au kit vraiment à bord", valeur: "1004 sur 1184" },
      { texte: "Pièces à ajouter", valeur: "484 dans 44 camions" },
      { texte: "Remplacements dans l'année", valeur: "environ 10 662 € d'achat" },
    ],
    recommandation:
      "Acheter environ 10 000 € de pièces pour les camions de Paris, et éviter environ 300 retours par an.",
    gain: "Environ 300 retours évités par an (idéal 398, avec les ruptures 337). Simulation sur le passé.",
    gain_type: "estime",
    suivi:
      "Essai sur 10 camions pendant 4 semaines, comparés aux 34 autres : on compte les dépannages finis en « pièce à commander ».",
    statut: "en_attente",
    regle_source: "Liste choisie sur l'année 1, effet mesuré sur l'année 2.",
  },
  effets: {
    ideal: {
      retours: 398,
      phrase:
        "Sur l'année du 01.12.2025 au 30.11.2026, 398 dépannages ont fini en « pièce à commander » alors que la pièce de la liste manquait dans le camion. Si chaque pièce est remplacée aussitôt, ces 398 retours disparaissent.",
    },
    avecRuptures: {
      retours: 337,
      phrase:
        "Un camion n'a pas toujours la pièce de son kit : mesuré sur la même année, elle était à bord 1004 fois sur 1184 (85 %). 398 fois 85 % donne 337 retours évités.",
    },
    prudent: {
      retours: 300,
      phrase:
        "Le nombre varie d'une année à l'autre. Avec une marge statistique de 95 %, le bas de la fourchette est 301. On l'arrondit vers le bas à la cinquantaine : environ 300 retours évités par an. C'est le chiffre montré.",
    },
  },
  pieces: [
    { ref: "ELECV-INO-100", libelle: "Électrovanne d'arrivée d'eau Inoxa 100", metier: "cuisine", prixAchatHt: 27.07, nbCamions: 12, coutHt: 324.84, demandesAn1: 23, retoursEvites: 18 },
    { ref: "ELECV-KAL-100", libelle: "Électrovanne d'arrivée d'eau Kalda 100", metier: "frigoriste", prixAchatHt: 23.27, nbCamions: 32, coutHt: 744.64, demandesAn1: 49, retoursEvites: 63 },
    { ref: "SONDE-UNI-121", libelle: "Sonde de température NTC ", metier: "frigoriste", prixAchatHt: 8.56, nbCamions: 32, coutHt: 273.92, demandesAn1: 16, retoursEvites: 13 },
    { ref: "ELECV-INO-100", libelle: "Électrovanne d'arrivée d'eau Inoxa 100", metier: "frigoriste", prixAchatHt: 27.07, nbCamions: 32, coutHt: 866.24, demandesAn1: 49, retoursEvites: 58 },
    { ref: "CONDO-UNI-142", libelle: "Condensateur de démarrage ", metier: "frigoriste", prixAchatHt: 4.57, nbCamions: 32, coutHt: 146.24, demandesAn1: 8, retoursEvites: 4 },
    { ref: "ELECV-POL-100", libelle: "Électrovanne d'arrivée d'eau Polarys 100", metier: "cuisine", prixAchatHt: 23.15, nbCamions: 12, coutHt: 277.8, demandesAn1: 14, retoursEvites: 8 },
    { ref: "CONDO-UNI-135", libelle: "Condensateur de démarrage ", metier: "cuisine", prixAchatHt: 4.98, nbCamions: 12, coutHt: 59.76, demandesAn1: 3, retoursEvites: 2 },
    { ref: "SONDE-UNI-128", libelle: "Sonde de température NTC ", metier: "frigoriste", prixAchatHt: 6.43, nbCamions: 32, coutHt: 205.76, demandesAn1: 10, retoursEvites: 6 },
    { ref: "ELECV-GLA-100", libelle: "Électrovanne d'arrivée d'eau Glacéo 100", metier: "frigoriste", prixAchatHt: 26.67, nbCamions: 32, coutHt: 853.44, demandesAn1: 37, retoursEvites: 37 },
    { ref: "ELECV-POL-100", libelle: "Électrovanne d'arrivée d'eau Polarys 100", metier: "frigoriste", prixAchatHt: 23.15, nbCamions: 32, coutHt: 740.8, demandesAn1: 31, retoursEvites: 20 },
    { ref: "CONDO-UNI-121", libelle: "Condensateur de démarrage ", metier: "cuisine", prixAchatHt: 6.48, nbCamions: 12, coutHt: 77.76, demandesAn1: 3, retoursEvites: 2 },
    { ref: "ELECV-FRI-100", libelle: "Électrovanne d'arrivée d'eau Frigonord 100", metier: "frigoriste", prixAchatHt: 32.96, nbCamions: 32, coutHt: 1054.72, demandesAn1: 40, retoursEvites: 34 },
    { ref: "ELECV-GLA-100", libelle: "Électrovanne d'arrivée d'eau Glacéo 100", metier: "cuisine", prixAchatHt: 26.67, nbCamions: 12, coutHt: 320.04, demandesAn1: 12, retoursEvites: 13 },
    { ref: "CONDO-UNI-128", libelle: "Condensateur de démarrage ", metier: "cuisine", prixAchatHt: 6.69, nbCamions: 12, coutHt: 80.28, demandesAn1: 3, retoursEvites: 0 },
    { ref: "ELECV-THE-100", libelle: "Électrovanne d'arrivée d'eau Thermaline 100", metier: "frigoriste", prixAchatHt: 20.86, nbCamions: 32, coutHt: 667.52, demandesAn1: 24, retoursEvites: 24 },
    { ref: "ELECV-KAL-100", libelle: "Électrovanne d'arrivée d'eau Kalda 100", metier: "cuisine", prixAchatHt: 23.27, nbCamions: 12, coutHt: 279.24, demandesAn1: 10, retoursEvites: 22 },
    { ref: "POMPE-FRI-100", libelle: "Pompe de vidange Frigonord 100", metier: "cuisine", prixAchatHt: 41.37, nbCamions: 12, coutHt: 496.44, demandesAn1: 15, retoursEvites: 14 },
    { ref: "CONDO-UNI-121", libelle: "Condensateur de démarrage ", metier: "frigoriste", prixAchatHt: 6.48, nbCamions: 32, coutHt: 207.36, demandesAn1: 6, retoursEvites: 4 },
    { ref: "JOINT-UNI-149", libelle: "Joint de porte magnétique ", metier: "cuisine", prixAchatHt: 18.16, nbCamions: 12, coutHt: 217.92, demandesAn1: 6, retoursEvites: 0 },
    { ref: "POMPE-KAL-100", libelle: "Pompe de vidange Kalda 100", metier: "frigoriste", prixAchatHt: 49.56, nbCamions: 32, coutHt: 1585.92, demandesAn1: 42, retoursEvites: 35 },
    { ref: "ELECV-FRI-100", libelle: "Électrovanne d'arrivée d'eau Frigonord 100", metier: "cuisine", prixAchatHt: 32.96, nbCamions: 12, coutHt: 395.52, demandesAn1: 10, retoursEvites: 14 },
    { ref: "CONDO-UNI-142", libelle: "Condensateur de démarrage ", metier: "cuisine", prixAchatHt: 4.57, nbCamions: 12, coutHt: 54.84, demandesAn1: 1, retoursEvites: 7 },
  ],
  budget: { plafondHt: 10000, coutHt: 9931, nbCouples: 484, nbPieces: 15, nbCamions: 44 },
  mesures: {
    anneeApprentissage: { debut: "2024-12-01", fin: "2025-11-30" },
    anneeMesure: { debut: "2025-12-01", fin: "2026-11-30" },
    kitPresent: { servies: 1004, demandes: 1184, taux: 0.85 },
    demandePresente: { servies: 1004, demandes: 3996, taux: 0.25 },
    achatRemplacementsHt: 10662,
  },
  limites: [
    "Simulation sur le passé : les pièces sont choisies sur l'année 1 et mesurées sur l'année 2. Rien de l'année 2 ne sert au choix.",
    "Un retour évité est un dépannage de l'année 2 qui s'est fini en « pièce à commander » pour une pièce de la liste, dans le camion d'un technicien qui l'aurait reçue. On ne prouve pas que la visite suivante n'aurait pas eu lieu pour une autre raison.",
    "Paris seulement (site de Gennevilliers), techniciens encore en poste. Lyon n'est pas calculé.",
    "Le taux de présence en camion est mesuré sur l'année 2 pour les pièces déjà prévues aux kits. Il suppose que les pièces ajoutées se comportent comme elles.",
    "Il faut aussi remplacer les pièces utilisées : environ le même montant d'achat dans l'année.",
    "Le temps gagné ne devient de l'argent que s'il sert à faire plus de visites.",
    "Une même liste vaut pour tous les techniciens d'un métier : on ne prétend pas donner la bonne pièce à chaque technicien.",
  ],
};
