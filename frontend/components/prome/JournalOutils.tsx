// Night log helpers: formatting, verdicts and the "why" of a rule.
// No hooks, so server and client views can both use it.
import { Chiffre } from "@/components/prome/Chiffre";
import type { PictoId } from "@/components/prome/Embleme";
import { milliers } from "@/components/prome/depuis-api";
import { enD } from "@/components/prome/anglais-direction";
import type { LeconJournal, PointCourbe, SourceLecon, StatutLecon } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import type { JournalPrepare } from "./JournalDonnees";

/** "2 rules kept out of 6". */
export function titreJournal(j: JournalPrepare): string {
  return `${j.gardees} ${j.gardees > 1 ? "rules kept" : "rule kept"} out of ${j.lecons.length}`;
}

/** The small line that says when and on what the exams ran. */
export function surtitreJournal(j: JournalPrepare): string {
  return `Calculated on ${j.calculeLe}, in ${j.secondes}\u00a0s, on ${milliers(j.calcul.visitesLues)} visits`;
}

export const ORIGINE: Record<SourceLecon, string> = {
  trouvee_seule: "Found by PROME, alone",
  regle_connue: "Trade idea, put to the test",
  correction: "Drawn from a human correction",
};

/** The verdict of a rule: its word and the colour of the word. */
export const VERDICT: Record<StatutLecon, { mot: string; texte: string }> = {
  gardee: { mot: "Lesson kept", texte: "text-keep-texte" },
  rejetee: { mot: "Lesson rejected", texte: "text-reject-texte" },
  pas_assez_de_cas: { mot: "Not enough cases", texte: "text-secondaire" },
  regle_humaine: { mot: "Human rule", texte: "text-secondaire" },
};

/** The pictogram of a rule, from the woven set. Known rules by id, the others by origin. */
const PICTO_REGLE: Record<string, PictoId> = {
  "trouvee-autresMarques": "piece",
  "meme-technicien": "camion",
  "habitude-appareil": "outil",
  "niveau-technicien": "planning",
  "effet-domino": "alerte",
  "trois-pannes": "historique",
};
const PICTO_ORIGINE: Record<SourceLecon, PictoId> = {
  trouvee_seule: "onde",
  regle_connue: "journal",
  correction: "appel",
};
export function pictoRegle(lecon: LeconJournal): PictoId {
  return PICTO_REGLE[lecon.id] ?? PICTO_ORIGINE[lecon.source];
}

export function nombre(valeur: number, decimales: number): string {
  return valeur.toLocaleString("en-GB", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

/** 0.5679 becomes "57%" (or "56.8%" with one decimal). */
export function pourcent(part: number, decimales = 0): string {
  return `${nombre(part * 100, decimales)}%`;
}

/** 0.0637 becomes "+6.4 pt". */
export function points(ecart: number): string {
  const v = nombre(Math.abs(ecart) * 100, 1);
  return `${ecart < 0 ? "−" : "+"}${v}\u00a0pt`;
}

/** "2025-T1" becomes "Q1 2025". */
export function trimestreFr(trimestre: string): string {
  const [annee, t] = trimestre.split("-");
  return t ? `${t.replace(/^T/, "Q")} ${annee}` : trimestre;
}

export function compter(lecons: LeconJournal[], statut: StatutLecon): number {
  return lecons.filter((l) => l.statut === statut).length;
}

/** "2 gardées", "1 gardée", or nothing when there is none. */
export function accord(n: number, singulier: string, pluriel: string): string | null {
  return n === 0 ? null : `${n} ${n > 1 ? pluriel : singulier}`;
}

/** Where the figures of one rule come from. */
export function sourceRegle(lecon: LeconJournal, calculeLe: string): string {
  const cas = lecon.nbCasTestes === null ? "" : `${milliers(lecon.nbCasTestes)} cases, `;
  return `${cas}calculated by the app on ${calculeLe} (GET /api/apprentissage)`;
}

/** The gap of a rule, or null when it was not measured. */
export function ecartRegle(lecon: LeconJournal): number | null {
  return lecon.avant === null || lecon.apres === null ? null : lecon.apres - lecon.avant;
}

/** Tone of a gap: a gain the exam kept, a loss, or nothing proven. */
export type Ton = "gain" | "perte" | "neutre";
export function tonRegle(lecon: LeconJournal): Ton {
  const ecart = ecartRegle(lecon);
  if (ecart === null) return "neutre";
  if (lecon.statut === "gardee") return "gain";
  return ecart < 0 ? "perte" : "neutre";
}

/** Colour of the gap: green when kept, red when lost, grey when not proven. */
export function couleurEcart(lecon: LeconJournal): string {
  const ton = tonRegle(lecon);
  return ton === "gain" ? "text-keep-texte" : ton === "perte" ? "text-reject-texte" : "text-secondaire";
}

/** "Sans 56,8 %  Avec 71,3 %", each figure with its source. */
export function SansAvec({ lecon, calculeLe }: { lecon: LeconJournal; calculeLe: string }) {
  const { avant, apres } = lecon;
  if (avant === null || apres === null) {
    return <p className="text-[14px] text-secondaire">No measure.</p>;
  }
  const source = sourceRegle(lecon, calculeLe);
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 text-[14px] tabular-nums">
      <span className="text-secondaire">Without</span>
      <Chiffre valeur={pourcent(avant, 1)} source={source} />
      <span className="text-secondaire">With</span>
      <Chiffre
        valeur={pourcent(apres, 1)}
        source={source}
        className={lecon.statut === "gardee" ? "text-keep-texte" : undefined}
      />
      {lecon.nbCasTestes === null ? null : (
        <span className="text-secondaire">
          on {milliers(lecon.nbCasTestes)} cases
          {lecon.barre === null ? "" : `, bar at ${nombre(lecon.barre * 100, 1)}\u00a0pt`}
        </span>
      )}
    </p>
  );
}

/** Why this verdict: the reason, what is compared, what it does not prove, where it comes from. */
export function Motifs({ lecon, className }: { lecon: LeconJournal; className?: string }) {
  return (
    <div className={cn("flex max-w-[68ch] flex-col gap-2 text-[14px] leading-normal", className)}>
      <p>{enD(lecon.motif)}</p>
      <p className="text-secondaire">What is compared: {enD(lecon.mesure)}</p>
      {lecon.limite ? (
        <p className="text-secondaire">What it does not prove: {enD(lecon.limite)}</p>
      ) : null}
      <p className="etiquette text-secondaire">{ORIGINE[lecon.source]}</p>
    </div>
  );
}

/** The curve as a table, quarter by quarter. */
export function Trimestres({ points: lignes }: { points: PointCourbe[] }) {
  return (
    <table className="w-full border-collapse text-left text-[13px] tabular-nums">
      <thead>
        <tr className="text-secondaire">
          <th scope="col" className="py-1.5 pr-3 font-medium">
            Quarter
          </th>
          <th scope="col" className="py-1.5 pr-3 text-right font-medium">
            No lesson
          </th>
          <th scope="col" className="py-1.5 pr-3 text-right font-medium">
            With
          </th>
          <th scope="col" className="py-1.5 text-right font-medium">
            Breakdowns
          </th>
        </tr>
      </thead>
      <tbody>
        {lignes.map((p) => (
          <tr key={p.trimestre} className="border-t border-trait">
            <th scope="row" className="py-1.5 pr-3 font-medium">
              {trimestreFr(p.trimestre)}
            </th>
            <td className="py-1.5 pr-3 text-right">{pourcent(p.top3)}</td>
            <td className="py-1.5 pr-3 text-right font-semibold">
              {p.top3AvecLecons === null ? (
                <span className="font-normal text-secondaire">not yet</span>
              ) : (
                <span className="text-keep-texte">{pourcent(p.top3AvecLecons)}</span>
              )}
            </td>
            <td className="py-1.5 text-right text-secondaire">{milliers(p.nbCas)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
