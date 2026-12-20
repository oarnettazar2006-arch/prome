import type { Lexique } from "./types";

// Night log: JournalCases, JournalDonnees, JournalOutils, JournalGraphiques,
// JournalCourbe, RefaireExamen and app/(clair)/journal/page.tsx.
// French wording taken from the site before PR 57 (git diff 566be86 facccb0).
const SOURCE_APP = String.raw`calculated by the app on (.+) \(GET /api/apprentissage\)`;

export const JOURNAL: Lexique = {
  exact: {
    // Page
    "PROME · Night log": "PROME · Journal de nuit",
    "Night log": "Journal de nuit",
    "What PROME tested on its own, overnight": "Journal de nuit · ce que PROME a testé seul",
    "Calculated by the engine on every visit, on the event dataset.":
      "Calculé par le moteur à chaque ouverture, sur le jeu de données de l'événement.",

    // Loading and error
    "PROME is running its exams again": "PROME refait ses examens",
    "It rereads two years of visits. A few seconds the first time.":
      "Il relit deux ans de visites. Quelques secondes au premier passage.",
    "The exams could not be calculated. Reload the page to run them again.":
      "Le calcul des examens a échoué. Recharge la page pour le relancer.",

    // Re-run button
    "Exam running": "Examen en cours",
    "Run the exam again": "Refaire l'examen",

    // Header
    "Curve,": "Courbe,",
    ":": "\u00a0:",
    with: "avec",
    without: "sans",
    "ideas tried alone": "idées essayées seul",

    // Rule grid
    "Rules tested over two years": "Règles testées sur deux ans",
    "Lesson kept": "Gardée",
    "Lesson rejected": "Rejetée",
    "Not enough cases": "Pas assez de cas",
    "Human rule": "Règle humaine",
    Open: "Ouvrir",
    "No measure": "Sans mesure",

    // Opened panel
    "Back to the log": "Retour au journal",
    of: "sur",
    "Previous rule": "Règle précédente",
    "Next rule": "Règle suivante",
    "Esc to close": "Échap pour fermer",
    "Learning curve": "Courbe d'apprentissage",
    "Breakdowns whose fitted part was among the 3 likely parts":
      "Pannes dont la pièce posée était dans les 3 pièces probables",
    "PROME learns its lessons on year one: they count from year two.":
      "PROME apprend ses leçons sur la première année : elles comptent à partir de la deuxième.",
    "What PROME searched alone": "Ce que PROME a cherché seul",
    "trials, gap of each idea on year one": "essais, écart de chaque idée sur la première année",
    "Learned on": "Appris sur",
    "breakdowns, compared on": "pannes, comparé sur",
    ". Bar to clear:": ". Barre à passer :",
    "times the uncertainty, for": "fois l'incertitude, pour",
    "trials.": "essais.",
    "Gaps measured on year one. Only the kept idea sits the year two exam.":
      "Écarts mesurés sur la première année. Seule l'idée retenue passe l'examen de la deuxième.",

    // One rule
    "No measure for this rule.": "Pas de mesure pour cette règle.",
    "Why this verdict": "Pourquoi ce verdict",
    "No measure.": "Pas de mesure.",
    Without: "Sans",
    With: "Avec",
    on: "sur",
    cases: "cas",
    "What is compared:": "Ce qui est comparé :",
    "What it does not prove:": "Ce que ça ne prouve pas :",
    "Found by PROME, alone": "Trouvée par PROME, seul",
    "Trade idea, put to the test": "Idée du métier, mise à l'épreuve",
    "Drawn from a human correction": "Tirée d'une correction humaine",

    // Quarter table
    Quarter: "Trimestre",
    "No lesson": "Sans leçon",
    Breakdowns: "Pannes",
    "not yet": "pas encore",

    // Charts
    "Without the rule": "Sans la règle",
    "With the rule": "Avec la règle",
    "Lessons count": "Les leçons comptent",
    "Quarters of the curve": "Trimestres de la courbe",
    "Last quarter ·": "Dernier trimestre ·",
    "lessons not learned yet": "leçons pas encore apprises",
    breakdowns: "pannes",
    "Not yet": "Pas encore",
    "with the kept lessons": "avec les leçons gardées",
    "without the lessons": "sans les leçons",
    "Without the lessons": "Sans les leçons",
    "With the kept lessons": "Avec les leçons gardées",
    "Hover a quarter, or move through them with the arrow keys.":
      "Survole un trimestre, ou parcours-les avec les flèches.",
    Q1: "T1",
    Q2: "T2",
    Q3: "T3",
    Q4: "T4",
  },
  motifs: [
    // One idea tried alone, read by a screen reader (JournalGraphiques).
    [/^(.+): ([−+]?[\d.,]+ pts?), kept$/, "$1 : $2, gardée"],
    [/^(.+): ([−+]?[\d.,]+ pts?)$/, "$1 : $2"],
    // Title and small line of the header
    [/^(\d+) rules kept out of (\d+)$/, "$1 règles gardées sur $2"],
    [/^(\d+) rule kept out of (\d+)$/, "$1 règle gardée sur $2"],
    [/^Calculated on (.+), in (.+?)\s*s, on (.+) visits$/, "Calculé le $1, en $2\u00a0s, sur $3 visites"],

    // Sources (title attributes and source strings)
    [new RegExp(`^Source: (.+) breakdowns, (.+), ${SOURCE_APP}$`), "Source : $1 pannes, $2, calculé par l'app le $3 (GET /api/apprentissage)"],
    [new RegExp(`^Source: (.+) cases, ${SOURCE_APP}$`), "Source : $1 cas, calculé par l'app le $2 (GET /api/apprentissage)"],
    [new RegExp(`^Source: ${SOURCE_APP}$`), "Source : calculé par l'app le $1 (GET /api/apprentissage)"],
    [new RegExp(`^(.+) breakdowns, (.+), ${SOURCE_APP}$`), "$1 pannes, $2, calculé par l'app le $3 (GET /api/apprentissage)"],
    [new RegExp(`^(.+) cases, ${SOURCE_APP}$`), "$1 cas, calculé par l'app le $2 (GET /api/apprentissage)"],
    [new RegExp(`^${SOURCE_APP}$`), "calculé par l'app le $1 (GET /api/apprentissage)"],

    // Opened panel
    [/^The (\d+) rules$/, "Les $1 règles"],
    [/^Round (\d+): the other ideas, tried again with the kept idea$/, "Tour $1 : les autres idées, essayées de nouveau avec l'idée retenue"],
    [/^, bar at (.+?)\s*pt$/, ", barre à $1\u00a0pt"],

    // Charts
    [/^(.+) without the rule, (.+) with it$/, "$1 sans la règle, $2 avec"],
    [/^Without the rule: (.+)\. With the rule: (.+)\. Gap (.+)\.$/, "Sans la règle : $1. Avec la règle : $2. Écart $3."],
    [/^gap (.+)$/, "écart $1"],
    [/^([^:]+): (.+) without the lessons, lessons not learned yet, (.+) breakdowns$/, "$1 : $2 sans les leçons, leçons pas encore apprises, $3 pannes"],
    [/^([^:]+): (.+) without the lessons, (.+) with, gap ([^,]+), (.+) breakdowns$/, "$1 : $2 sans les leçons, $3 avec, écart $4, $5 pannes"],
    [/^Part fitted among the 3 probable ones, from (.+) to (.+)\. Last quarter: (.+) without the lessons, (.+) with them\.$/, "Pièce posée parmi les 3 probables, de $1 à $2. Dernier trimestre : $3 sans les leçons, $4 avec."],
    [/^Part fitted among the 3 probable ones, from (.+) to (.+)\. Last quarter: (.+) without the lessons\.$/, "Pièce posée parmi les 3 probables, de $1 à $2. Dernier trimestre : $3 sans les leçons."],
  ],
};
