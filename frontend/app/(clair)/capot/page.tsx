import { Suspense, type CSSProperties, type ReactNode } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ChevronDown } from "lucide-react";
import { Chiffre } from "@/components/prome/Chiffre";
import { Coquille } from "@/components/prome/Coquille";
import { Attente, Erreur } from "@/components/prome/Etats";
import { RefaireExamen } from "@/components/prome/RefaireExamen";
import { Tete } from "@/components/prome/Tete";
import { CapotSchema, type EtapeCapot } from "@/components/prome/CapotSchema";
import { capotEn } from "@/components/prome/CapotTextes";
import styles from "@/components/prome/Capot.module.css";
import { milliers } from "@/components/prome/depuis-api";
import { TITRES } from "@/components/prome/titres";
import type {
  ControleHarness,
  DroitHarness,
  ExamenHarness,
  HarnessResponse,
  NiveauDroit,
  OutilHarness,
} from "@/lib/api/types";
import { harness } from "@/lib/harness/index";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: TITRES.capot.fr };

/** The AI models among the tools: they get their own step. */
const IA = new Set(["modeles-locaux", "claude"]);

/** The gap of a failed case names the results by their code: show the words instead. */
const RESULTATS: Record<string, string> = {
  resolu: "solved",
  piece_a_commander: "part to order",
  non_resolu: "not solved",
  devis_a_faire: "quote to make",
};

function ecartLisible(ecart: string): string {
  return capotEn(ecart).replace(/\b[a-z]+(?:_[a-z]+)*\b/g, (mot) => RESULTATS[mot] ?? mot);
}

/** One line that unfolds: a short label closed, the explanation open. One open per group. */
function Ligne({
  groupe,
  titre,
  fin,
  children,
}: {
  groupe: string;
  titre: string;
  fin?: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="flex items-start gap-3 border-t border-trait">
      <details name={groupe} className={cn(styles.ligne, "group min-w-0 flex-1")}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2 text-[15px] leading-snug font-medium [&::-webkit-details-marker]:hidden">
          {titre}
          <ChevronDown
            aria-hidden
            className="size-4 shrink-0 text-secondaire transition-transform duration-300 group-open:rotate-180"
          />
        </summary>
        <div className="flex flex-col gap-1 pb-3 text-[14px] leading-normal text-secondaire">
          {children}
        </div>
      </details>
      {fin ? <div className="shrink-0 py-2.5">{fin}</div> : null}
    </li>
  );
}

/** The short sentence that opens a panel. */
function Chapeau({ children }: { children: ReactNode }) {
  return <p className="max-w-[72ch] text-[16px] leading-normal">{children}</p>;
}

/** The three figures of the exam, read from the answer of the engine. */
function Chiffres({ examen }: { examen: ExamenHarness }) {
  const source = `${examen.cas} calls and dictations written by hand with their expected answer, measured by the app (GET /api/harness)`;
  const chiffres = [
    {
      valeur: `${examen.justes} of ${examen.cas}`,
      texte: "calls and dictations handled as expected.",
      detail: `Run again in ${examen.dureeMs} ms`,
    },
    {
      valeur: String(examen.mauvaisClients),
      texte: `customer ${examen.mauvaisClients > 1 ? "errors" : "error"} during the exam.`,
      detail: "When in doubt, it asks a question",
    },
    {
      valeur: String(examen.piecesInventees),
      texte: `made-up ${examen.piecesInventees > 1 ? "parts" : "part"} during the exam.`,
      detail: "A part comes from the catalogue",
    },
  ];
  return (
    <ul
      className="grid border-b border-trait md:grid-cols-3"
      style={{ "--taille-chiffre": "56px" } as CSSProperties}
    >
      {chiffres.map((c) => (
        <li
          key={c.detail}
          className="flex flex-col gap-1 border-t border-trait px-5 py-4 first:border-t-0 md:border-t-0 md:border-l md:px-8 md:first:border-l-0"
        >
          <div className="flex flex-wrap items-baseline gap-x-3">
            <Chiffre cle valeur={c.valeur} source={source} className="no-underline" />
            <span className="etiquette text-texte">Measured</span>
          </div>
          <p className="max-w-[30ch] text-[16px] leading-snug font-medium">{c.texte}</p>
          <p className="etiquette text-secondaire">{c.detail}</p>
        </li>
      ))}
    </ul>
  );
}

function Lit({ outils }: { outils: OutilHarness[] }) {
  const branches = outils.filter((o) => o.etat === "branche" && !IA.has(o.id));
  const prevus = outils.filter((o) => o.etat === "prevu");
  const ligne = (o: OutilHarness, groupe: string) => (
    <Ligne
      key={o.id}
      groupe={groupe}
      titre={capotEn(o.nom)}
      fin={
        o.etat === "prevu" ? (
          <span className="etiquette text-secondaire">Planned</span>
        ) : o.lignes === null ? null : (
          <Chiffre
            valeur={`${milliers(o.lignes)} rows`}
            source="counted by the app when the page opens"
            className="text-[14px]"
          />
        )
      }
    >
      <p className="text-texte">{capotEn(o.usage)}</p>
      <p>{capotEn(o.systeme)}</p>
    </Ligne>
  );
  return (
    <div className="flex flex-col gap-6">
      <Chapeau>
        Today, PROME reads exported files. These are not live connections. It writes into no tool.
      </Chapeau>
      <div className="flex flex-col gap-2">
        <h3 className="etiquette border-l-[3px] border-keep pl-3">Used today</h3>
        <ul className="grid gap-x-10 md:grid-cols-2 lg:grid-cols-4">
          {branches.map((o) => ligne(o, "capot-lit"))}
        </ul>
      </div>
      {prevus.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="etiquette border-l-[3px] border-trait pl-3 text-secondaire">
            Planned, not connected yet
          </h3>
          <ul className="grid gap-x-10 md:grid-cols-2 lg:grid-cols-4">
            {prevus.map((o) => ligne(o, "capot-prevu"))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function Propose({ outils, controles }: { outils: OutilHarness[]; controles: number }) {
  const ia = outils.filter((o) => IA.has(o.id));
  return (
    <div className="flex flex-col gap-6">
      <Chapeau>
        The AI model proposes. {controles} checks written in the code set aside what does not hold.
      </Chapeau>
      <ul className="grid gap-x-10 gap-y-5 lg:grid-cols-2">
        {ia.map((o) => (
          <li key={o.id} className="flex flex-col gap-1 border-l-[3px] border-texte pl-4">
            <p className="text-[17px] leading-snug font-semibold">{capotEn(o.nom)}</p>
            <p className="etiquette text-secondaire">{capotEn(o.systeme)}</p>
            <p className="text-[15px] leading-normal">{capotEn(o.usage)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Controles({ controles }: { controles: ControleHarness[] }) {
  return (
    <div className="flex flex-col gap-6">
      <Chapeau>
        {controles.length} checks written in the code. The AI model proposes, they set aside what
        does not hold. Tap a check to see what it stops.
      </Chapeau>
      <ul className="grid gap-x-10 md:grid-cols-2 lg:grid-cols-3">
        {controles.map((c) => (
          <Ligne key={c.id} groupe="capot-controles" titre={capotEn(c.nom)}>
            <p>Stops: {capotEn(c.empeche).replace(/^./, (l) => l.toLowerCase())}</p>
          </Ligne>
        ))}
      </ul>
    </div>
  );
}

const NIVEAUX: { niveau: NiveauDroit; titre: string; onglet: string }[] = [
  { niveau: "seul", titre: "PROME does it alone", onglet: "border-keep" },
  { niveau: "humain", titre: "A person decides", onglet: "border-vermilion" },
  { niveau: "jamais", titre: "Never", onglet: "border-texte" },
];

function Droits({ droits }: { droits: DroitHarness[] }) {
  return (
    <div className="flex flex-col gap-6">
      <Chapeau>
        PROME proposes, a person decides. Each engine route asks for its right before acting. Tap a
        line to read the reason.
      </Chapeau>
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-3">
        {NIVEAUX.map(({ niveau, titre, onglet }) => (
          <div key={niveau} className="flex flex-col gap-2">
            <h3 className={cn("titre border-l-[3px] py-0.5 pl-3 text-[22px]", onglet)}>{titre}</h3>
            <ul className="flex flex-col">
              {droits
                .filter((d) => d.niveau === niveau)
                .map((d) => (
                  <Ligne key={d.action} groupe="capot-droits" titre={capotEn(d.action)}>
                    <p>{capotEn(d.raison)}</p>
                  </Ligne>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

/** One stroke per case, like the flutes of the glass. The failed ones stay visible, in vermilion. */
function Examen({ examen, heure }: { examen: ExamenHarness; heure: string }) {
  const colonnes = examen.familles.map((f) => `minmax(0, ${f.cas}fr)`).join(" ");
  const echecs = examen.echecs ?? [];
  const avant = examen.familles.map((_, i) =>
    examen.familles.slice(0, i).reduce((total, f) => total + f.cas, 0),
  );
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <Chapeau>
          It sits its exam again at every opening: {examen.cas} calls and dictations written by
          hand, traps included. One stroke per case. A failed case turns red. Last run at {heure}.
        </Chapeau>
        <RefaireExamen />
      </div>

      <ul
        key={examen.faitLe}
        className="grid gap-x-6 gap-y-3 lg:[grid-template-columns:var(--colonnes)]"
        style={{ "--colonnes": colonnes } as CSSProperties}
      >
        {examen.familles.map((f, i) => (
          <li
            key={f.nom}
            className="grid grid-cols-[9.5rem_1fr_2.5rem] items-center gap-x-3 lg:flex lg:flex-col lg:items-stretch lg:gap-2"
          >
            <span className="text-[14px] leading-tight lg:order-2 lg:text-[13px]">
              {capotEn(f.nom)}
            </span>
            <span aria-hidden className="flex h-6 gap-[5px] lg:order-1 lg:h-14 lg:justify-between">
              {Array.from({ length: f.cas }, (_, n) => (
                <span
                  key={n}
                  style={{ animationDelay: `${(avant[i] + n) * 14}ms` }}
                  className={cn(
                    "w-[6px] rounded-[1px] fill-mode-both motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-500",
                    n < f.justes ? "bg-texte" : "bg-vermilion",
                  )}
                />
              ))}
            </span>
            <span
              className={cn(
                "text-right font-mono text-[14px] lg:order-3 lg:text-left",
                f.justes < f.cas ? "text-vermilion-texte" : "text-secondaire",
              )}
            >
              {f.justes}/{f.cas}
            </span>
          </li>
        ))}
      </ul>

      <div className="grid gap-x-10 gap-y-4 lg:grid-cols-2">
        {echecs.length > 0 ? (
          <div className="flex flex-col gap-3">
            <h3 className="etiquette text-vermilion-texte">What it still misses</h3>
            <ul className="flex flex-col gap-3">
              {echecs.map((e) => (
                <li key={e.id} className="flex flex-col gap-1 border-l-[3px] border-vermilion pl-4">
                  {/* The words of the case stay as written: the engine reads French. */}
                  <p className="text-[16px] leading-snug font-medium" lang="fr">
                    « {e.dit} »
                  </p>
                  <p className="text-[14px] leading-normal text-secondaire">{ecartLisible(e.ecart)}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          // A clean sheet says why it is not a blind measure (PR 33: 57 of 60, PR 34: the three faults fixed).
          <div className="flex flex-col gap-1 border-l-[3px] border-keep pl-4">
            <p className="text-[16px] leading-snug font-medium">
              This exam found three faults on 19 Dec. They are fixed.
            </p>
            <p className="text-[14px] leading-normal text-secondaire">
              So the result is no longer a blind measure. A phrasing never seen can still slip
              past it.
            </p>
          </div>
        )}
        <p className="self-end text-[14px] leading-normal text-secondaire">
          This exam judges the rules and checks of PROME. It calls no AI model.
        </p>
      </div>
    </div>
  );
}

// The engine answers at request time: the rows are counted and the exam is sat again.
async function Capot() {
  await connection();
  let reponse: HarnessResponse | null = null;
  try {
    reponse = await harness();
  } catch {
    reponse = null;
  }
  if (reponse === null) {
    return (
      <div className="px-5 py-10 md:px-8">
        <Erreur
          titre="It did not work"
          detail="The exam could not run again. Reload the page to start it again."
        />
      </div>
    );
  }
  const { outils, droits, controles, examen } = reponse;
  const heure = new Date(examen.faitLe).toLocaleTimeString("en-GB", { timeZone: "Europe/Paris" });
  const fichiers = outils.filter((o) => o.etat === "branche" && !IA.has(o.id)).length;
  const prevus = outils.filter((o) => o.etat === "prevu").length;
  const humain = droits.filter((d) => d.niveau === "humain").length;
  const jamais = droits.filter((d) => d.niveau === "jamais").length;
  const etapes: EtapeCapot[] = [
    {
      id: "lit",
      picto: "historique",
      mot: "It reads",
      compte: `${fichiers} exported files, ${prevus} planned`,
      panneau: <Lit outils={outils} />,
    },
    {
      id: "propose",
      picto: "onde",
      mot: "AI proposes",
      compte: "Local first, Claude as backup",
      panneau: <Propose outils={outils} controles={controles.length} />,
    },
    {
      id: "controles",
      picto: "alerte",
      mot: "Checks stop it",
      compte: `${controles.length} checks in the code`,
      panneau: <Controles controles={controles} />,
    },
    {
      id: "droits",
      picto: "direction",
      mot: "A person decides",
      compte: `${humain} for a person, ${jamais} never`,
      panneau: <Droits droits={droits} />,
    },
    {
      id: "examen",
      picto: "outil",
      mot: "It sits an exam",
      compte: `${examen.justes}/${examen.cas} at ${heure}, every opening`,
      panneau: <Examen examen={examen} heure={heure} />,
    },
  ];
  return (
    <>
      <Chiffres examen={examen} />
      <section aria-label="Under the hood, step by step" className="w-full max-w-7xl px-5 pt-4 md:px-8">
        <CapotSchema etapes={etapes} ouverte="examen" />
      </section>
    </>
  );
}

// Under the hood: the proof first, then the path of a request, each step opening on a click.
export default function CapotPage() {
  return (
    <Coquille
      ici="/capot"
      titre="Under the hood"
      pour="What frames the AI"
      simule="Fictional company, exam calculated live"
      mention="Fictional company, live calculations"
    >
      <main className="flex flex-1 flex-col pb-12">
        <Tete
          surtitre="The rule of PROME"
          titre="When in doubt, it asks"
          className="md:min-h-[150px] md:py-6"
        />
        <Suspense
          fallback={
            <div className="px-5 py-10 md:px-8">
              <Attente
                titre="PROME is sitting its exam again"
                detail="It counts the rows it reads and runs its cases again."
              />
            </div>
          }
        >
          <Capot />
        </Suspense>
      </main>
    </Coquille>
  );
}
