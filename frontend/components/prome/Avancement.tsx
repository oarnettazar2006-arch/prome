"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ApprentissageResponse, PointCourbe, SourceLecon } from "@/lib/api/types";
import { Cannelures } from "./Cannelures";
import { Chiffre } from "./Chiffre";
import { milliers } from "./depuis-api";
import { Attente, Erreur } from "./Etats";

type Etat =
  | { statut: "charge" }
  | { statut: "erreur" }
  | { statut: "pret"; reponse: ApprentissageResponse };

const ORIGINE: Record<SourceLecon, string> = {
  trouvee_seule: "Trouvée par PROME, seul",
  regle_connue: "Idée du métier, mise à l'épreuve",
  correction: "Tirée d'une correction humaine",
};

/** 0.5679 becomes "57 %". */
function pourcent(part: number): string {
  return `${Math.round(part * 100)}\u00a0%`;
}

/** "2025-T1" becomes "T1 2025". */
function trimestreFr(trimestre: string): string {
  const [annee, t] = trimestre.split("-");
  return t ? `${t} ${annee}` : trimestre;
}

/**
 * The learning curve: two lines, labelled at their end. Grey: without the lessons.
 * Green: with the lessons PROME kept, from the quarter it had learned them.
 */
function Courbe({ points, source }: { points: PointCourbe[]; source: string }) {
  if (points.length < 2) return null;
  const L = 520;
  const H = 150;
  const marge = { haut: 14, bas: 26, gauche: 4, droite: 54 };
  const valeurs = points.flatMap((p) =>
    p.top3AvecLecons === null ? [p.top3] : [p.top3, p.top3AvecLecons],
  );
  const min = Math.min(...valeurs) - 0.03;
  const max = Math.max(...valeurs) + 0.03;
  const x = (i: number) =>
    marge.gauche + (i * (L - marge.gauche - marge.droite)) / (points.length - 1);
  const y = (v: number) => marge.haut + ((max - v) * (H - marge.haut - marge.bas)) / (max - min);
  const ligne = (serie: Array<[number, number]>) =>
    serie.map(([i, v], k) => `${k === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");

  const sans = points.map((p, i): [number, number] => [i, p.top3]);
  const avec = points.flatMap((p, i): Array<[number, number]> =>
    p.top3AvecLecons === null ? [] : [[i, p.top3AvecLecons]],
  );
  const dernier = points[points.length - 1];
  const finSans = sans[sans.length - 1];
  const finAvec = avec[avec.length - 1];
  const resume = `Pièce posée parmi les 3 probables, de ${trimestreFr(points[0].trimestre)} à ${trimestreFr(dernier.trimestre)}. Dernier trimestre : ${pourcent(dernier.top3)} sans les leçons${dernier.top3AvecLecons === null ? "" : `, ${pourcent(dernier.top3AvecLecons)} avec`}.`;

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-[13px] leading-snug text-secondaire">
        Pannes dont la pièce posée était dans les 3 pièces probables, par trimestre.
      </figcaption>
      <svg viewBox={`0 0 ${L} ${H}`} role="img" aria-label={resume} className="w-full max-w-[520px]">
        <title>{`${resume} Source : ${source}`}</title>
        <line
          x1={marge.gauche}
          x2={L - marge.droite}
          y1={H - marge.bas}
          y2={H - marge.bas}
          stroke="var(--line)"
        />
        <path d={ligne(sans)} fill="none" stroke="var(--surface-steel)" strokeWidth="2" />
        {avec.length > 1 ? (
          <path d={ligne(avec)} fill="none" stroke="var(--status-keep)" strokeWidth="2.5" />
        ) : null}
        <circle cx={x(finSans[0])} cy={y(finSans[1])} r="3.5" fill="var(--surface-steel)" />
        <text
          x={x(finSans[0]) + 9}
          y={y(finSans[1]) + 4}
          fontSize="13"
          fill="var(--text-muted)"
          fontWeight="500"
        >
          {pourcent(finSans[1])}
        </text>
        {finAvec ? (
          <>
            <circle cx={x(finAvec[0])} cy={y(finAvec[1])} r="4" fill="var(--status-keep)" />
            <text
              x={x(finAvec[0]) + 9}
              y={y(finAvec[1]) + 4}
              fontSize="13"
              fill="var(--keep-text)"
              fontWeight="600"
            >
              {pourcent(finAvec[1])}
            </text>
          </>
        ) : null}
        <text x={marge.gauche} y={H - 8} fontSize="12" fill="var(--text-muted)">
          {trimestreFr(points[0].trimestre)}
        </text>
        <text
          x={L - marge.droite}
          y={H - 8}
          fontSize="12"
          fill="var(--text-muted)"
          textAnchor="end"
        >
          {trimestreFr(dernier.trimestre)}
        </text>
      </svg>
      <p className="flex flex-wrap gap-x-5 text-[13px] text-secondaire">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="h-0.5 w-5 bg-steel" />
          Sans les leçons
        </span>
        <span className="inline-flex items-center gap-2 text-keep-texte">
          <span aria-hidden className="h-[3px] w-5 bg-keep" />
          Avec les leçons gardées
        </span>
      </p>
    </figure>
  );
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

function Bilan({ reponse }: { reponse: ApprentissageResponse }) {
  const { calcul, courbe, lecons, recherche } = reponse;
  const calculeLe = new Date(calcul.faitLe).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "Europe/Paris",
  });
  const source = `calculé par l'app le ${calculeLe} (GET /api/apprentissage)`;
  const gardees = lecons.filter((l) => l.statut === "gardee");
  const rejetees = lecons.filter((l) => l.statut === "rejetee").length;
  const tropCourt = lecons.filter((l) => l.statut === "pas_assez_de_cas").length;
  const retenues = recherche.idees.filter((i) => i.retenue).length;
  const secondes = (calcul.dureeMs / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 });

  const faits = [
    {
      valeur: milliers(calcul.visitesLues),
      texte: `visites relues en ${secondes}\u00a0s.`,
    },
    {
      valeur: String(recherche.nbEssais),
      texte: `idées essayées seul. ${retenues} retenue${retenues > 1 ? "s" : ""}.`,
    },
    {
      valeur: String(lecons.length),
      texte: `règles passées à l'examen. ${gardees.length} gardée${gardees.length > 1 ? "s" : ""}, ${rejetees} rejetée${rejetees > 1 ? "s" : ""}${tropCourt > 0 ? `, ${tropCourt} sans assez de cas` : ""}.`,
    },
  ];

  return (
    <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="flex flex-col gap-8">
        <ul className="flex flex-col">
          {faits.map((f, i) => (
            <li
              key={f.texte}
              className="entre flex items-center gap-4 border-t border-trait py-1.5 first:border-t-0"
              style={{ "--i": i } as CSSProperties}
            >
              <span
                className="w-[7.5rem] shrink-0"
                style={{ "--taille-chiffre": "36px" } as CSSProperties}
              >
                <Chiffre cle valeur={f.valeur} source={source} className="no-underline" />
              </span>
              <span className="text-[16px] leading-snug">{f.texte}</span>
            </li>
          ))}
        </ul>
        <Courbe points={courbe} source={source} />
      </div>

      <div className="flex flex-col gap-5">
        <h3 className="text-[15px] font-semibold">Ce qu&apos;il a gardé</h3>
        {gardees.length === 0 ? (
          <p className="text-[15px] text-secondaire">Aucune règle gardée pour l&apos;instant.</p>
        ) : (
          <ul className="flex flex-col gap-5">
            {gardees.map((l, i) => (
              <li
                key={l.id}
                className="entre flex flex-col gap-1 border-l-[3px] border-keep pl-4"
                style={{ "--i": i + 1 } as CSSProperties}
              >
                <p className="text-[17px] leading-snug font-semibold">{l.texte}</p>
                {l.avant !== null && l.apres !== null ? (
                  <p className="flex flex-wrap items-baseline gap-x-2 text-[15px]">
                    <span className="text-secondaire">{pourcent(l.avant)} sans,</span>
                    <span className="font-semibold text-keep-texte">{pourcent(l.apres)} avec</span>
                    {l.nbCasTestes !== null ? (
                      <span className="text-secondaire">
                        sur {milliers(l.nbCasTestes)} cas.
                      </span>
                    ) : null}
                  </p>
                ) : null}
                {l.avant !== null && l.apres !== null ? (
                  <Cannelures
                    avant={l.avant}
                    part={l.apres}
                    libelle={`${pourcent(l.avant)} sans la leçon, ${pourcent(l.apres)} avec`}
                    className="my-1 max-w-md"
                  />
                ) : null}
                <p className="text-[13px] text-secondaire">{ORIGINE[l.source]}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="max-w-[56ch] text-[14px] leading-snug text-secondaire">{recherche.phrase}</p>
        <Link
          href="/journal"
          className="group inline-flex min-h-11 items-center gap-2 self-start text-[15px] font-semibold underline decoration-1 underline-offset-[6px]"
        >
          Ouvrir le journal de nuit
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform duration-200 group-hover:translate-x-1"
          />
        </Link>
      </div>
    </div>
  );
}
