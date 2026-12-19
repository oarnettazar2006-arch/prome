import { cn } from "@/lib/utils";
import { en } from "./anglais";
import { LIBELLE_SOURCE, type Etape, type SourceId } from "./decision";

const ORDRE: SourceId[] = ["appels", "historique", "stock", "contrats"];

type Props = {
  /** Sources PROME has really read so far. */
  lues?: SourceId[];
  /** The source being read right now, if any. */
  enCours?: SourceId | null;
};

/** The four sources, as a plain list. Not read yet: faded. Read: a vermilion tab. */
export function SourcesBar({ lues = [], enCours = null }: Props) {
  return (
    <ul aria-label="Sources read by PROME" className="flex flex-col">
      {ORDRE.map((s) => {
        const active = enCours === s;
        const lue = lues.includes(s);
        return (
          <li
            key={s}
            className={cn(
              "flex min-h-9 items-center justify-between gap-3 border-l-[3px] pl-4 transition-[opacity,border-color] duration-500",
              active || lue ? "border-vermilion opacity-100" : "border-trait opacity-40",
            )}
          >
            <span className="text-[16px] font-medium">{LIBELLE_SOURCE[s]}</span>
            <span
              aria-hidden
              className={cn("etiquette", active ? "animate-pulse text-vermilion-texte" : "text-secondaire")}
            >
              {active ? "reading" : lue ? "read" : ""}
            </span>
            <span className="sr-only">
              {active ? ", being read" : lue ? ", read" : ", not read yet"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function milliers(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** The real steps PROME took, in order. Unknown counts and durations are left out, never guessed. */
export function Etapes({ etapes }: { etapes: Etape[] }) {
  if (etapes.length === 0) return null;
  return (
    <ol aria-label="What PROME just did" className="flex flex-col gap-3">
      {etapes.map((e) => (
        <li key={`${e.source}-${e.detail}`} className="entre flex flex-col gap-0.5">
          <span className="etiquette text-vermilion-texte">
            {LIBELLE_SOURCE[e.source]}
            {e.lignes !== null ? ` · ${milliers(e.lignes)} rows read` : ""}
            {e.dureeMs !== null ? ` · ${milliers(e.dureeMs)} ms` : ""}
          </span>
          <span className="text-[15px] leading-snug">{en(e.detail)}</span>
        </li>
      ))}
    </ol>
  );
}
