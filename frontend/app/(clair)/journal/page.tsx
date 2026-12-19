import { Fragment, Suspense } from "react";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ChevronDown } from "lucide-react";
import { Cannelures } from "@/components/prome/Cannelures";
import { Chiffre } from "@/components/prome/Chiffre";
import { Coquille } from "@/components/prome/Coquille";
import { milliers } from "@/components/prome/depuis-api";
import { Attente, Erreur } from "@/components/prome/Etats";
import { JournalCourbe } from "@/components/prome/JournalCourbe";
import { Tete } from "@/components/prome/Tete";
import type {
  ApprentissageResponse,
  LeconJournal,
  PointCourbe,
  SourceLecon,
  StatutLecon,
} from "@/lib/api/types";
import { apprentissage } from "@/lib/engine/learning/journal";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "PROME · Journal de nuit" };

const ORIGINE: Record<SourceLecon, string> = {
  trouvee_seule: "Trouvée par PROME, seul",
  regle_connue: "Idée du métier, mise à l'épreuve",
  correction: "Tirée d'une correction humaine",
};

/** The verdict of a rule: its word, the colour of the word and the colour of its tab. */
const VERDICT: Record<StatutLecon, { mot: string; texte: string; onglet: string }> = {
  gardee: { mot: "Gardée", texte: "text-keep-texte", onglet: "border-keep" },
  rejetee: { mot: "Rejetée", texte: "text-reject-texte", onglet: "border-reject" },
  pas_assez_de_cas: { mot: "Pas assez de cas", texte: "text-secondaire", onglet: "border-steel" },
  regle_humaine: { mot: "Règle humaine", texte: "text-secondaire", onglet: "border-steel" },
};

function nombre(valeur: number, decimales: number): string {
  return valeur.toLocaleString("fr-FR", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

/** 0.5679 becomes "57 %" (or "56,8 %" with one decimal). */
function pourcent(part: number, decimales = 0): string {
  return `${nombre(part * 100, decimales)}\u00a0%`;
}

/** 0.0637 becomes "+6,4 pt". */
function points(ecart: number): string {
  const v = nombre(Math.abs(ecart) * 100, 1);
  return `${ecart < 0 ? "−" : "+"}${v}\u00a0pt`;
}

/** "2025-T1" becomes "T1 2025". */
function trimestreFr(trimestre: string): string {
  const [annee, t] = trimestre.split("-");
  return t ? `${t} ${annee}` : trimestre;
}

function compter(lecons: LeconJournal[], statut: StatutLecon): number {
  return lecons.filter((l) => l.statut === statut).length;
}

/** "2 gardées", "1 gardée", or nothing when there is none. */
function accord(n: number, singulier: string, pluriel: string): string | null {
  return n === 0 ? null : `${n} ${n > 1 ? pluriel : singulier}`;
}

const REPLI =
  "inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-[14px] font-medium text-secondaire [&::-webkit-details-marker]:hidden";

function Chevron() {
  return (
    <ChevronDown
      aria-hidden
      className="size-4 shrink-0 transition-transform duration-300 group-open:rotate-180"
    />
  );
}

function Trimestres({ points: lignes }: { points: PointCourbe[] }) {
  return (
    <table className="w-full border-collapse text-left text-[14px] tabular-nums">
      <thead>
        <tr className="text-secondaire">
          <th scope="col" className="py-2 pr-3 font-medium">
            Trimestre
          </th>
          <th scope="col" className="py-2 pr-3 text-right font-medium">
            Sans leçon
          </th>
          <th scope="col" className="py-2 pr-3 text-right font-medium">
            Avec
          </th>
          <th scope="col" className="py-2 text-right font-medium">
            Pannes
          </th>
        </tr>
      </thead>
      <tbody>
        {lignes.map((p) => (
          <tr key={p.trimestre} className="border-t border-trait">
            <th scope="row" className="py-2 pr-3 font-medium">
              {trimestreFr(p.trimestre)}
            </th>
            <td className="py-2 pr-3 text-right">{pourcent(p.top3)}</td>
            <td className="py-2 pr-3 text-right font-semibold">
              {p.top3AvecLecons === null ? (
                <span className="font-normal text-secondaire">pas encore</span>
              ) : (
                <span className="text-keep-texte">{pourcent(p.top3AvecLecons)}</span>
              )}
            </td>
            <td className="py-2 text-right text-secondaire">{milliers(p.nbCas)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** One rule: its verdict, its text, the two rates as flutes. The reasons open on click. */
function Regle({ lecon, calculeLe }: { lecon: LeconJournal; calculeLe: string }) {
  const verdict = VERDICT[lecon.statut];
  const { avant, apres } = lecon;
  const mesuree = avant !== null && apres !== null;
  const cas = lecon.nbCasTestes === null ? "" : `${milliers(lecon.nbCasTestes)} cas, `;
  const source = `${cas}calculé par l'app le ${calculeLe} (GET /api/apprentissage)`;
  // The gap takes the colour of what it proves: kept, lost, or not proven.
  const gain =
    lecon.statut === "gardee"
      ? ""
      : mesuree && apres < avant
        ? "[--cannelures-gain:var(--status-reject)]"
        : "[--cannelures-gain:var(--surface-steel)]";

  return (
    <li className="border-t border-trait first:border-t-0">
      <details className="group">
        <summary className="grid cursor-pointer list-none items-start gap-x-8 gap-y-3 py-5 lg:grid-cols-[minmax(0,1fr)_14rem] [&::-webkit-details-marker]:hidden">
          <span className={cn("flex min-h-11 flex-col gap-1 border-l-[3px] pl-4", verdict.onglet)}>
            <span className={cn("etiquette", verdict.texte)}>{verdict.mot}</span>
            <span className="text-[17px] leading-snug font-medium">{lecon.texte}</span>
            <span className="flex items-center gap-1.5 text-[13px] text-secondaire">
              <span className="group-open:hidden">Voir pourquoi</span>
              <span className="hidden group-open:inline">Masquer</span>
              <Chevron />
            </span>
          </span>
          {mesuree ? (
            <span className="flex flex-col gap-2 max-lg:pl-[19px]" title={`Source : ${source}`}>
              <span className="flex items-baseline justify-between gap-3 text-[14px] tabular-nums">
                <span>
                  {pourcent(avant)} sans,{" "}
                  <strong className={cn("font-semibold", lecon.statut === "gardee" && "text-keep-texte")}>
                    {pourcent(apres)} avec
                  </strong>
                </span>
                <span className="text-secondaire">{points(apres - avant)}</span>
              </span>
              <Cannelures
                part={apres}
                avant={avant}
                libelle={`${pourcent(avant)} sans la règle, ${pourcent(apres)} avec`}
                className={gain}
              />
              {lecon.nbCasTestes === null ? null : (
                <span className="text-[13px] text-secondaire">
                  sur {milliers(lecon.nbCasTestes)} cas
                  {lecon.barre === null ? "" : ` · barre à ${nombre(lecon.barre * 100, 1)}\u00a0pt`}
                </span>
              )}
            </span>
          ) : (
            <span className="text-[13px] text-secondaire max-lg:pl-[19px]">Pas de mesure.</span>
          )}
        </summary>
        <div className="flex max-w-[68ch] flex-col gap-2 pb-6 pl-[19px] text-[15px] leading-normal">
          {mesuree ? (
            <p className="flex flex-wrap items-center gap-x-3">
              <span className="text-secondaire">Sans</span>
              <Chiffre valeur={pourcent(avant, 1)} source={source} />
              <span className="text-secondaire">Avec</span>
              <Chiffre valeur={pourcent(apres, 1)} source={source} />
            </p>
          ) : null}
          <p>{lecon.motif}</p>
          <p className="text-secondaire">Ce qui est comparé : {lecon.mesure}</p>
          {lecon.limite ? (
            <p className="text-secondaire">Ce que ça ne prouve pas : {lecon.limite}</p>
          ) : null}
          <p className="etiquette text-secondaire">{ORIGINE[lecon.source]}</p>
        </div>
      </details>
    </li>
  );
}

// The engine computes the exams at request time: nothing is written ahead.
async function Journal() {
  await connection();
  let reponse: ApprentissageResponse | null = null;
  try {
    reponse = apprentissage();
  } catch {
    reponse = null;
  }
  if (reponse === null) {
    return (
      <div className="px-5 py-10 md:px-8">
        <Erreur detail="Le calcul des examens a échoué. Recharge la page pour le relancer." />
      </div>
    );
  }

  const { calcul, courbe, lecons, recherche } = reponse;
  const calculeLe = new Date(calcul.faitLe).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "Europe/Paris",
  });
  const MOTEUR = `calculé par l'app le ${calculeLe} (GET /api/apprentissage)`;
  const secondes = nombre(calcul.dureeMs / 1000, 1);

  const gardees = compter(lecons, "gardee");
  const verdicts = [
    accord(gardees, "gardée", "gardées"),
    accord(compter(lecons, "rejetee"), "rejetée", "rejetées"),
    accord(compter(lecons, "pas_assez_de_cas"), "sans assez de cas", "sans assez de cas"),
    accord(compter(lecons, "regle_humaine"), "règle humaine", "règles humaines"),
  ].filter((v): v is string => v !== null);
  const retenues = recherche.idees.filter((i) => i.retenue).length;

  const CHIFFRES = [
    {
      valeur: milliers(calcul.visitesLues),
      nature: "Relu",
      texte: "visites relues par le moteur.",
      detail: `en ${secondes}\u00a0s, à chaque ouverture de cette page`,
      source: `visites lues dans les deux fichiers du jeu de données, sans doublon, ${MOTEUR}`,
    },
    {
      valeur: String(recherche.nbEssais),
      nature: "Essayé",
      texte: "idées essayées seul, sur la première année.",
      detail:
        retenues === 0
          ? "aucune retenue"
          : `${retenues} ${retenues > 1 ? "retenues" : "retenue"} pour l'examen`,
      source: `appris sur ${milliers(recherche.casAppris)} pannes, comparé sur ${milliers(recherche.casCompares)}, ${MOTEUR}`,
    },
    {
      valeur: String(lecons.length),
      nature: "Examiné",
      texte: `${lecons.length > 1 ? "règles passées" : "règle passée"} à l'examen.`,
      detail: verdicts.join(" · "),
      source: `une ligne par règle du journal, ${MOTEUR}`,
    },
  ];

  const dernier = courbe[courbe.length - 1];
  const premier = courbe[0];
  const resume =
    dernier && premier
      ? `Pièce posée parmi les 3 probables, de ${trimestreFr(premier.trimestre)} à ${trimestreFr(dernier.trimestre)}. Dernier trimestre : ${pourcent(dernier.top3)} sans les leçons${dernier.top3AvecLecons === null ? "" : `, ${pourcent(dernier.top3AvecLecons)} avec`}.`
      : "";
  const sourceDernier = dernier
    ? `${milliers(dernier.nbCas)} pannes, ${trimestreFr(dernier.trimestre)}, ${MOTEUR}`
    : MOTEUR;

  return (
    <>
      <Tete
        surtitre={`Calculé le ${calculeLe}, en ${secondes}\u00a0s, sur ${milliers(calcul.visitesLues)} visites`}
        titre={`${gardees} ${gardees > 1 ? "règles gardées" : "règle gardée"} sur ${lecons.length}`}
      />

      <ul
        className="grid border-b border-trait md:grid-cols-3"
        style={{ "--taille-chiffre": "64px" } as CSSProperties}
      >
        {CHIFFRES.map((c, i) => (
          <li
            key={c.nature}
            className="flex flex-col gap-1 border-t border-trait px-5 py-6 first:border-t-0 md:border-t-0 md:border-l md:px-8 md:first:border-l-0"
          >
            <div
              className="monte flex flex-wrap items-baseline gap-x-3"
              style={{ "--i": i } as CSSProperties}
            >
              <Chiffre cle valeur={c.valeur} source={c.source} className="no-underline" />
              <span className="etiquette text-texte">{c.nature}</span>
            </div>
            <p className="max-w-[26ch] text-[17px] leading-snug font-medium">{c.texte}</p>
            <p className="text-[13px] text-secondaire">{c.detail}</p>
          </li>
        ))}
      </ul>

      <div className="grid border-b border-trait xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        {/* The one black panel of the screen: its colours come from the dark theme. */}
        <section
          data-theme="sombre"
          aria-labelledby="titre-courbe"
          className="flex flex-col gap-6 bg-fond px-5 py-9 text-texte md:px-8 md:py-10"
        >
          <div className="flex flex-col gap-1">
            <h2 id="titre-courbe" className="titre text-[28px]">
              Courbe d&apos;apprentissage
            </h2>
            <p className="etiquette text-secondaire">
              Pannes dont la pièce posée était dans les 3 pièces probables
            </p>
          </div>

          {dernier ? (
            <dl
              className="grid grid-cols-2 border-y border-trait"
              style={{ "--taille-chiffre": "72px" } as CSSProperties}
            >
              <div className="flex flex-col py-4 pr-4">
                <dd className="text-keep-texte">
                  {dernier.top3AvecLecons === null ? (
                    <span className="chiffre-cle text-secondaire">pas encore</span>
                  ) : (
                    <Chiffre
                      cle
                      valeur={pourcent(dernier.top3AvecLecons)}
                      source={sourceDernier}
                      className="no-underline"
                    />
                  )}
                </dd>
                <dt className="text-[15px] leading-snug">
                  avec les leçons gardées
                  <span className="block text-[13px] text-secondaire">
                    {trimestreFr(dernier.trimestre)}
                  </span>
                </dt>
              </div>
              <div className="flex flex-col border-l border-trait py-4 pl-5">
                <dd>
                  <Chiffre
                    cle
                    valeur={pourcent(dernier.top3)}
                    source={sourceDernier}
                    className="no-underline"
                  />
                </dd>
                <dt className="text-[15px] leading-snug">
                  sans les leçons
                  <span className="block text-[13px] text-secondaire">
                    {milliers(dernier.nbCas)} pannes
                  </span>
                </dt>
              </div>
            </dl>
          ) : null}

          <figure className="flex flex-col gap-4">
            <JournalCourbe points={courbe} resume={resume} />
            <figcaption className="flex flex-wrap gap-x-6 gap-y-1 text-[13px]">
              <span className="inline-flex items-center gap-2 text-secondaire">
                <span aria-hidden className="h-0.5 w-5 bg-secondaire" />
                Sans les leçons
              </span>
              <span className="inline-flex items-center gap-2 text-keep-texte">
                <span aria-hidden className="h-[3px] w-5 bg-keep-texte" />
                Avec les leçons gardées
              </span>
            </figcaption>
          </figure>

          <p className="max-w-[52ch] text-[15px] leading-normal text-secondaire">
            PROME apprend ses leçons sur la première année : elles comptent à partir de la deuxième.
          </p>

          <details className="group mt-auto border-t border-trait pt-1">
            <summary className={REPLI}>
              <span className="group-open:hidden">Voir les chiffres par trimestre</span>
              <span className="hidden group-open:inline">Masquer les chiffres par trimestre</span>
              <Chevron />
            </summary>
            <div className="entre pb-2">
              <Trimestres points={courbe} />
            </div>
          </details>
        </section>

        <section
          aria-labelledby="titre-regles"
          className="flex flex-col gap-4 px-5 py-9 md:px-8 md:py-10"
        >
          <div className="flex flex-col gap-1">
            <h2 id="titre-regles" className="titre text-[28px]">
              Règles testées sur deux ans
            </h2>
            <p className="etiquette text-secondaire">{verdicts.join(" · ")}</p>
          </div>
          <ul className="flex flex-col border-t border-trait">
            {lecons.map((l) => (
              <Regle key={l.id} lecon={l} calculeLe={calculeLe} />
            ))}
          </ul>
        </section>
      </div>

      <section
        aria-labelledby="titre-recherche"
        className="grid gap-x-16 gap-y-6 px-5 py-10 md:px-8 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
      >
        <div className="flex flex-col gap-3">
          <h2 id="titre-recherche" className="titre text-[28px]">
            Ce que PROME a cherché seul
          </h2>
          <p className="max-w-[40ch] text-[19px] leading-snug font-medium">{recherche.phrase}</p>
          <p className="text-[13px] leading-normal text-secondaire">
            Appris sur {milliers(recherche.casAppris)} pannes, comparé sur{" "}
            {milliers(recherche.casCompares)}. Barre à passer : {nombre(recherche.barre, 1)} fois
            l&apos;incertitude, pour {recherche.nbEssais} essais.
          </p>
        </div>

        <details className="group border-t border-trait pt-1 xl:border-t-0 xl:pt-0">
          <summary className={REPLI}>
            <span className="group-open:hidden">Voir les {recherche.nbEssais} essais</span>
            <span className="hidden group-open:inline">Masquer les essais</span>
            <Chevron />
          </summary>
          <ul className="entre flex flex-col text-[15px]">
            {recherche.idees.map((i, k) => (
              <Fragment key={`${i.tour}-${i.id}`}>
                {k > 0 && recherche.idees[k - 1].tour !== i.tour ? (
                  <li className="etiquette border-t border-trait pt-6 pb-2.5 text-texte">
                    Tour {i.tour} : les autres idées, essayées de nouveau avec l&apos;idée retenue
                  </li>
                ) : null}
                <li className="flex items-baseline justify-between gap-x-4 border-t border-trait py-2.5">
                  <span className={i.retenue ? "font-semibold" : "text-secondaire"}>
                    {i.texte}
                    {i.retenue ? ". Retenue." : ""}
                  </span>
                  <span
                    className={cn(
                      "whitespace-nowrap tabular-nums",
                      i.retenue && "font-semibold text-keep-texte",
                    )}
                  >
                    {points(i.ecart)}
                  </span>
                </li>
              </Fragment>
            ))}
          </ul>
          <p className="pt-3 text-[13px] leading-normal text-secondaire">
            Écarts mesurés sur la première année. Seule l&apos;idée retenue passe l&apos;examen de
            la deuxième.
          </p>
        </details>
      </section>
    </>
  );
}

// Night log: what PROME tested on its own. Same frame as the other computer
// screens: the head band, three figures, one black panel for the curve, the rules.
export default function JournalPage() {
  return (
    <Coquille
      ici="/journal"
      titre="Journal"
      pour="Journal de nuit · ce que PROME a testé seul"
      simule="Calculé par le moteur à chaque ouverture, sur le jeu de données de l'événement."
    >
      <main className="flex flex-1 flex-col pb-16">
        <Suspense
          fallback={
            <div className="px-5 py-10 md:px-8">
              <Attente
                titre="PROME refait ses examens"
                detail="Il relit deux ans de visites. Quelques secondes au premier passage."
              />
            </div>
          }
        >
          <Journal />
        </Suspense>
      </main>
    </Coquille>
  );
}
