import { cn } from "@/lib/utils";
import { LIBELLE_SOURCE, type Etape, type SourceId } from "./decision";

const ORDRE: SourceId[] = ["appels", "historique", "stock", "contrats"];

type Props = {
  /** Sources PROME has really read so far. */
  lues?: SourceId[];
  /** The source being read right now, if any. */
  enCours?: SourceId | null;
};

/** The four sources. At rest: 25 % opacity. Being read: pulsing vermilion halo. */
export function SourcesBar({ lues = [], enCours = null }: Props) {
  return (
    <ul aria-label="Sources lues par PROME" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {ORDRE.map((s) => {
        const active = enCours === s;
        const lue = lues.includes(s);
        return (
          <li
            key={s}
            className={cn(
              "flex min-h-14 items-center gap-2 rounded-lg border px-3 font-mono text-[14px] transition-opacity duration-300",
              active && "source-lue border-vermilion opacity-100",
              !active && lue && "border-vermilion opacity-100",
              !active && !lue && "border-trait opacity-25",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "size-2 shrink-0 rounded-full",
                active || lue ? "bg-vermilion" : "bg-steel",
              )}
            />
            <span>{LIBELLE_SOURCE[s]}</span>
            <span className="sr-only">
              {active ? ", en cours de lecture" : lue ? ", lue" : ", pas encore lue"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function milliers(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
}

/** The real steps PROME took, in order. Unknown counts and durations are left out, never guessed. */
export function Etapes({ etapes }: { etapes: Etape[] }) {
  if (etapes.length === 0) return null;
  return (
    <ol
      aria-label="Ce que PROME vient de faire"
      className="flex flex-col gap-2 font-mono"
      style={{ fontSize: "calc(var(--taille-texte) * 0.8)" }}
    >
      {etapes.map((e) => (
        <li
          key={`${e.source}-${e.action}`}
          className="flex flex-wrap items-baseline gap-x-3 border-l-2 border-vermilion pl-3"
        >
          <span className="text-secondaire">{LIBELLE_SOURCE[e.source]}</span>
          <span>{e.action}</span>
          {e.lignes !== null ? (
            <span className="text-secondaire">{milliers(e.lignes)} lignes lues</span>
          ) : null}
          {e.dureeMs !== null ? (
            <span className="text-secondaire">{milliers(e.dureeMs)} ms</span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
