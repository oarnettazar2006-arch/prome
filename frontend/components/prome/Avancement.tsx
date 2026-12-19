"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import type { ApprentissageResponse, LeconJournal, SourceLecon } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { Cannelures } from "./Cannelures";
import { Chiffre } from "./Chiffre";
import { milliers } from "./depuis-api";
import { Picto, type PictoId } from "./Embleme";
import { Attente, Erreur } from "./Etats";
import { JournalCourbe } from "./JournalCourbe";

type Etat =
  | { statut: "charge" }
  | { statut: "erreur" }
  | { statut: "pret"; reponse: ApprentissageResponse };

const ORIGINE: Record<SourceLecon, string> = {
  trouvee_seule: "Trouvée par PROME, seul",
  regle_connue: "Idée du métier, mise à l'épreuve",
  correction: "Tirée d'une correction humaine",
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
function enPoints(ecart: number): string {
  return `${ecart < 0 ? "−" : "+"}${nombre(Math.abs(ecart) * 100, 1)}\u00a0pt`;
}

/** "2025-T1" becomes "T1 2025". */
function trimestreFr(trimestre: string): string {
  const [annee, t] = trimestre.split("-");
  return t ? `${t} ${annee}` : trimestre;
}

/** "2 gardées", "1 gardée", or nothing when there is none. */
function accord(n: number, singulier: string, pluriel: string): string | null {
  return n === 0 ? null : `${n} ${n > 1 ? pluriel : singulier}`;
}

/**
 * For the management: what PROME did on its own, and how far it got.
 * Read live from the engine (GET /api/apprentissage): nothing here is example data.
 */
export function Avancement() {
  const [etat, setEtat] = useState<Etat>({ statut: "charge" });
  const [essai, setEssai] = useState(0);

  useEffect(() => {
    let vivant = true;
    fetch("/api/apprentissage")
      .then((r) => (r.ok ? (r.json() as Promise<ApprentissageResponse>) : Promise.reject()))
      .then((reponse) => {
        if (vivant) setEtat({ statut: "pret", reponse });
      })
      .catch(() => {
        if (vivant) setEtat({ statut: "erreur" });
      });
    return () => {
      vivant = false;
    };
  }, [essai]);

  return (
    <section aria-labelledby="titre-avancement" className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <h2 id="titre-avancement" className="titre text-[clamp(30px,4vw,44px)]">
          Ce que PROME a fait
        </h2>
        <p className="etiquette text-secondaire">Calculé en direct par le moteur</p>
      </div>

      {etat.statut === "charge" ? (
        <Attente
          titre="PROME refait ses examens"
          detail="Il relit deux ans de visites. Quelques secondes au premier passage."
        />
      ) : null}
      {etat.statut === "erreur" ? (
        <Erreur
          detail="Le moteur n'a pas répondu. Relance le calcul."
          onReessayer={() => {
            setEtat({ statut: "charge" });
            setEssai((n) => n + 1);
          }}
        />
      ) : null}
      {etat.statut === "pret" ? <Bilan reponse={etat.reponse} /> : null}
    </section>
  );
}

type RegleProps = {
  lecon: LeconJournal;
  /** Where the figures come from: "calculé par l'app le … (GET …)". */
  source: string;
  ouvert: boolean;
  basculer: () => void;
  /** Place in the list, to stagger the entrance. */
  rang: number;
};

/**
 * One rule PROME kept: a wide button that says the rule and its two rates as
 * flutes. A click opens the reasons the engine gives: why, what is compared,
 * what it does not prove, and the last three months alone.
 */
function RegleGardee({ lecon, source, ouvert, basculer, rang }: RegleProps) {
  const id = useId();
  const { avant, apres, retest } = lecon;
  const mesuree = avant !== null && apres !== null;
  const cas = lecon.nbCasTestes === null ? "" : `${milliers(lecon.nbCasTestes)} cas, `;
  const sourceRegle = `${cas}${source}`;
  const delai = { "--i": rang + 3 } as CSSProperties;

  return (
    <li className="entre border-t border-trait first:border-t-0" style={delai}>
      <button
        type="button"
        aria-expanded={ouvert}
        aria-controls={id}
        onClick={basculer}
        title={`Source : ${sourceRegle}`}
        className="group -mx-4 flex min-h-14 w-[calc(100%+2rem)] flex-col gap-3 rounded-xl px-4 py-5 text-left transition-[background-color,transform] duration-[180ms] hover:bg-papier active:scale-[0.995]"
      >
        <span className="flex w-full items-start gap-4 border-l-[3px] border-keep pl-4">
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="etiquette text-keep-texte">Gardée · {ORIGINE[lecon.source]}</span>
            <span className="text-[19px] leading-snug font-semibold">{lecon.texte}</span>
          </span>
          {mesuree ? (
            <span className="flex shrink-0 flex-col items-end gap-0.5">
              <span className="monte titre text-[44px] text-keep-texte" style={delai}>
                {pourcent(apres)}
              </span>
              <span className="text-[13px] whitespace-nowrap text-secondaire tabular-nums">
                {pourcent(avant)} sans
              </span>
            </span>
          ) : null}
        </span>
        {mesuree ? (
          <Cannelures
            avant={avant}
            part={apres}
            libelle={`${pourcent(avant)} sans la leçon, ${pourcent(apres)} avec`}
            className="h-8"
          />
        ) : null}
        <span className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] text-secondaire">
          <span className="tabular-nums">
            {mesuree ? `${enPoints(apres - avant)} avec la leçon` : "Pas de mesure"}
            {lecon.nbCasTestes === null ? "" : ` · sur ${milliers(lecon.nbCasTestes)} cas`}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-texte">
            {ouvert ? "Masquer le détail" : "Voir le détail"}
            <ChevronDown
              aria-hidden
              className={cn("size-4 transition-transform duration-300", ouvert && "rotate-180")}
            />
          </span>
        </span>
      </button>

      <div id={id} className="pliant" data-ouvert={ouvert}>
        <div inert={!ouvert}>
          <div
            className={cn(
              "flex flex-col gap-5 pt-1 pb-7 pl-[19px] text-[15px] leading-normal",
              ouvert && "entre",
            )}
          >
            <p className="max-w-[60ch] text-[16px]">{lecon.motif}</p>

            {mesuree ? (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-secondaire">Sans</span>
                <Chiffre valeur={pourcent(avant, 1)} source={sourceRegle} />
                <span className="text-secondaire">Avec</span>
                <Chiffre valeur={pourcent(apres, 1)} source={sourceRegle} />
                {lecon.barre === null ? null : (
                  <span className="text-secondaire">
                    Barre à passer : {nombre(lecon.barre * 100, 1)}&nbsp;pt
                  </span>
                )}
              </p>
            ) : null}

            {retest ? (
              <div className="flex flex-col gap-2 border-t border-trait pt-4">
                <p className="etiquette text-secondaire">Les trois derniers mois seuls</p>
                <p className="tabular-nums">
                  {pourcent(retest.avant)} sans,{" "}
                  <strong className="font-semibold">{pourcent(retest.apres)} avec</strong>, sur{" "}
                  {milliers(retest.nbCas)} cas.{" "}
                  {retest.confirme === true
                    ? "Ils passent aussi la barre."
                    : retest.confirme === false
                      ? "Plus d'écart sur cette période."
                      : "Période trop courte pour conclure."}
                </p>
                {/* Drawn again at each opening: the flutes fill while the panel unfolds. */}
                <Cannelures
                  key={ouvert ? "ouvert" : "ferme"}
                  avant={retest.avant}
                  part={retest.apres}
                  libelle={`Trois derniers mois : ${pourcent(retest.avant)} sans la leçon, ${pourcent(retest.apres)} avec`}
                  className={cn(
                    "max-w-xl",
                    retest.apres < retest.avant
                      ? "[--cannelures-gain:var(--status-reject)]"
                      : retest.confirme !== true && "[--cannelures-gain:var(--surface-steel)]",
                  )}
                />
              </div>
            ) : null}

            <dl className="grid gap-x-6 gap-y-3 border-t border-trait pt-4 text-[14px] sm:grid-cols-[10.5rem_minmax(0,1fr)]">
              <dt className="etiquette text-secondaire">Ce qui est comparé</dt>
              <dd>{lecon.mesure}</dd>
              {lecon.limite ? (
                <>
                  <dt className="etiquette text-secondaire">Ce que ça ne prouve pas</dt>
                  <dd>{lecon.limite}</dd>
                </>
              ) : null}
              <dt className="etiquette text-secondaire">Origine</dt>
              <dd>{ORIGINE[lecon.source]}</dd>
            </dl>
          </div>
        </div>
      </div>
    </li>
  );
}

function Bilan({ reponse }: { reponse: ApprentissageResponse }) {
  const { calcul, courbe, lecons, recherche } = reponse;
  /** The one rule whose reasons are open, or none. */
  const [ouverte, setOuverte] = useState<string | null>(null);

  const calculeLe = new Date(calcul.faitLe).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "Europe/Paris",
  });
  const source = `calculé par l'app le ${calculeLe} (GET /api/apprentissage)`;
  const gardees = lecons.filter((l) => l.statut === "gardee");
  const retenues = recherche.idees.filter((i) => i.retenue).length;
  const verdicts = [
    accord(gardees.length, "gardée", "gardées"),
    accord(lecons.filter((l) => l.statut === "rejetee").length, "rejetée", "rejetées"),
    accord(
      lecons.filter((l) => l.statut === "pas_assez_de_cas").length,
      "sans assez de cas",
      "sans assez de cas",
    ),
  ].filter((v): v is string => v !== null);

  const faits: Array<{
    picto: PictoId;
    nature: string;
    valeur: string;
    texte: string;
    detail: string;
    source: string;
  }> = [
    {
      picto: "historique",
      nature: "Relu",
      valeur: milliers(calcul.visitesLues),
      texte: "visites relues par le moteur.",
      detail: `en ${nombre(calcul.dureeMs / 1000, 1)}\u00a0s, le ${calculeLe}`,
      source: `visites lues dans les deux fichiers du jeu de données, sans doublon, ${source}`,
    },
    {
      picto: "outil",
      nature: "Essayé",
      valeur: String(recherche.nbEssais),
      texte: "idées essayées seul.",
      detail:
        retenues === 0
          ? "aucune retenue"
          : `${retenues} ${retenues > 1 ? "retenues" : "retenue"} pour l'examen`,
      source: `appris sur ${milliers(recherche.casAppris)} pannes, comparé sur ${milliers(recherche.casCompares)}, ${source}`,
    },
    {
      picto: "journal",
      nature: "Examiné",
      valeur: String(lecons.length),
      texte: `${lecons.length > 1 ? "règles passées" : "règle passée"} à l'examen.`,
      detail: verdicts.join(" · "),
      source: `une ligne par règle du journal, ${source}`,
    },
  ];

  const premier = courbe[0];
  const dernier = courbe[courbe.length - 1];
  const resume =
    premier && dernier
      ? `Pièce posée parmi les 3 probables, de ${trimestreFr(premier.trimestre)} à ${trimestreFr(dernier.trimestre)}. Dernier trimestre : ${pourcent(dernier.top3)} sans les leçons${dernier.top3AvecLecons === null ? "" : `, ${pourcent(dernier.top3AvecLecons)} avec`}.`
      : "";

  return (
    <div className="flex flex-col gap-12">
      {/* Three facts, shown like the three figures at the top of the screen. */}
      <ul
        className="grid border-y border-trait md:grid-cols-3"
        style={{ "--taille-chiffre": "clamp(56px, 5vw, 72px)" } as CSSProperties}
      >
        {faits.map((f, i) => (
          <li
            key={f.nature}
            className="entre flex flex-col gap-1.5 border-t border-trait pt-5 pb-6 first:border-t-0 md:border-t-0 md:border-l md:px-8 md:first:border-l-0 md:first:pl-0"
            style={{ "--i": i } as CSSProperties}
          >
            <p className="etiquette flex items-center gap-2.5 text-secondaire">
              <Picto id={f.picto} className="text-[30px] text-texte" />
              {f.nature}
            </p>
            <div className="monte" style={{ "--i": i } as CSSProperties}>
              <Chiffre cle valeur={f.valeur} source={f.source} className="no-underline" />
            </div>
            <p className="max-w-[28ch] text-[17px] leading-snug font-medium">{f.texte}</p>
            <p className="mt-auto pt-2 text-[13px] text-secondaire">{f.detail}</p>
          </li>
        ))}
      </ul>

      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
        <div className="entre flex flex-col gap-5" style={{ "--i": 3 } as CSSProperties}>
          <div className="flex flex-col gap-1">
            <h3 className="titre flex items-center gap-3 text-[26px]">
              <Picto id="direction" className="text-[28px]" />
              Courbe d&apos;apprentissage
            </h3>
            <p className="etiquette text-secondaire">
              Pannes dont la pièce posée était dans les 3 pièces probables, par trimestre
            </p>
          </div>
          <JournalCourbe points={courbe} resume={resume} source={source} />
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h3 className="titre flex items-center gap-3 text-[26px]">
              <Picto id="contrat" className="text-[28px]" />
              Ce qu&apos;il a gardé
            </h3>
            <p className="etiquette text-secondaire">
              {gardees.length === 0
                ? `Aucune règle gardée sur ${lecons.length} pour l'instant`
                : `${accord(gardees.length, "règle", "règles")} sur ${lecons.length} · ouvre une règle pour voir pourquoi`}
            </p>
          </div>

          {gardees.length > 0 ? (
            <ul className="flex flex-col border-y border-trait">
              {gardees.map((l, i) => (
                <RegleGardee
                  key={l.id}
                  lecon={l}
                  source={source}
                  rang={i}
                  ouvert={ouverte === l.id}
                  basculer={() => setOuverte((o) => (o === l.id ? null : l.id))}
                />
              ))}
            </ul>
          ) : null}

          <p className="max-w-[56ch] text-[15px] leading-snug text-secondaire">
            {recherche.phrase}
          </p>
          <Link
            href="/journal"
            className="group inline-flex min-h-11 items-center gap-2.5 self-start text-[15px] font-semibold underline decoration-1 underline-offset-[6px]"
          >
            <Picto id="journal" className="text-[22px]" />
            Ouvrir le journal de nuit
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform duration-200 group-hover:translate-x-1"
            />
          </Link>
        </div>
      </div>
    </div>
  );
}
