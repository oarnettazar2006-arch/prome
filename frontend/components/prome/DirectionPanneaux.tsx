"use client";

import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Avancement } from "@/components/prome/Avancement";
import { Cannelures } from "@/components/prome/Cannelures";
import { Cheminement } from "@/components/prome/Cheminement";
import { BILAN_DIRECTION, PAS_DIRECTION } from "@/components/prome/cheminement-donnees";
import { Chiffre } from "@/components/prome/Chiffre";
import { DecisionCard } from "@/components/prome/DecisionCard";
import { jourFr, milliers } from "@/components/prome/depuis-api";
import { CHIFFRES_DIRECTION, DECISION_DIRECTION } from "@/components/prome/DirectionDonnees";
import { DirectionIndicateurs } from "@/components/prome/DirectionIndicateurs";
import { Picto, type PictoId } from "@/components/prome/Embleme";
import { Pertes } from "@/components/prome/Pertes";
import type { PertesResponse } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type Id = "constat" | "pourquoi" | "pertes" | "fait";

const [MESURE] = CHIFFRES_DIRECTION;

type PanneauProps = {
  picto: PictoId;
  titre: string;
  /** The one thing the panel says while nothing is open. */
  resume: ReactNode;
  /** What the panel shows once it has grown. Always mounted. */
  corps: ReactNode;
  ouvert: boolean;
  /** Another panel is open: this one folds down to its title. */
  replie: boolean;
  basculer: () => void;
};

function Panneau({ picto, titre, resume, corps, ouvert, replie, basculer }: PanneauProps) {
  const id = useId();
  return (
    <section
      aria-label={titre}
      className={cn(
        // A closed panel never shrinks under its summary: if four summaries do not
        // fit, the column scrolls, never the page. The open one scrolls inside.
        "flex flex-col border-t border-trait first:border-t-0 md:transition-[flex-grow] md:duration-500 md:ease-out",
        replie ? "md:grow-0" : "md:grow md:basis-0",
        ouvert && "min-h-0 bg-surface",
      )}
    >
      <button
        type="button"
        aria-expanded={ouvert}
        aria-controls={id}
        onClick={basculer}
        className="group flex min-h-12 w-full shrink-0 items-center gap-3 px-5 text-left transition-colors duration-150 hover:bg-papier md:px-7"
      >
        <Picto id={picto} className="text-[20px]" />
        <span className="titre text-[19px]">{titre}</span>
        <span className="ml-auto inline-flex items-center gap-1.5 text-[13px] font-medium text-secondaire group-hover:text-texte">
          {ouvert ? "Réduire" : "Agrandir"}
          <ChevronDown
            aria-hidden
            className={cn("size-4 transition-transform duration-300", ouvert && "rotate-180")}
          />
        </span>
      </button>
      {!ouvert && !replie ? (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={basculer}
          className="flex flex-1 flex-col justify-center gap-2 px-5 pb-4 text-left md:px-7"
        >
          {resume}
        </button>
      ) : null}
      <div
        id={id}
        inert={!ouvert}
        className={cn("entre min-h-0 flex-1 overflow-y-auto px-5 pt-2 pb-8 md:px-7", !ouvert && "hidden")}
      >
        {corps}
      </div>
    </section>
  );
}

type EtatPertes = { statut: "charge" } | { statut: "erreur" } | { statut: "pret"; reponse: PertesResponse };

/**
 * The closed summary of the losses panel. The engine's rules: the total never
 * shows without its warning, and it is never presented as what PROME brings.
 */
function ResumePertes() {
  const [etat, setEtat] = useState<EtatPertes>({ statut: "charge" });

  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/pertes", { cache: "no-store", signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<PertesResponse>;
      })
      .then(
        (reponse) => !abort.signal.aborted && setEtat({ statut: "pret", reponse }),
        () => !abort.signal.aborted && setEtat({ statut: "erreur" }),
      );
    return () => abort.abort();
  }, []);

  if (etat.statut === "charge") {
    return <span className="text-[14px] text-secondaire">PROME relit une année de factures.</span>;
  }
  if (etat.statut === "erreur") {
    return (
      <span className="text-[14px] text-secondaire">
        Le moteur n&apos;a pas répondu. Agrandis le panneau pour relancer le calcul.
      </span>
    );
  }
  const { total, avertissement, periode } = etat.reponse;
  const source = `fichiers de Brévane, du ${jourFr(periode.debut)} au ${jourFr(periode.fin)} (GET /api/pertes)`;
  return (
    <span className="flex flex-col gap-1" style={{ "--taille-chiffre": "36px" } as CSSProperties}>
      <span className="flex flex-wrap items-baseline gap-x-3">
        <span className="chiffre-cle" title={`Source : ${source}`}>
          {`${milliers(Math.round(total.montant))}\u00a0€`}
        </span>
        <span className="text-[14px] font-medium">pertes constatées, pas ce que PROME rapporte</span>
      </span>
      <span className="text-[12.5px] leading-snug text-secondaire">{avertissement}</span>
    </span>
  );
}

/**
 * The direction screen, "four panels" (proposal B), plus where the money goes.
 * The decision holds the wide panel on the left. On the right, four panels say
 * one thing each. A click makes a panel grow: it takes the wide column, the
 * decision steps to the narrow one, the other panels fold down to their titles.
 */
export function DirectionPanneaux() {
  const [actif, setActif] = useState<Id | null>(null);
  const basculer = (id: Id) => setActif((a) => (a === id ? null : id));

  const panneaux: Array<Omit<PanneauProps, "ouvert" | "replie" | "basculer"> & { id: Id }> = [
    {
      id: "constat",
      picto: "stock",
      titre: "Le constat",
      resume: (
        <span className="flex flex-col gap-1" style={{ "--taille-chiffre": "40px" } as CSSProperties}>
          <span className="flex flex-wrap items-baseline gap-x-3">
            <span className="chiffre-cle" title={`Source : ${MESURE.source}`}>
              {MESURE.valeur}
            </span>
            <span className="etiquette text-secondaire">{MESURE.nature}</span>
          </span>
          <span className="text-[15px] leading-snug font-medium">{MESURE.texte}</span>
          {/* Short windows (1280 x 720): the four summaries keep only their words. */}
          <Cannelures
            part={MESURE.part}
            libelle={MESURE.detail}
            className="mt-1 h-4 [@media(max-height:780px)]:hidden"
          />
        </span>
      ),
      corps: (
        <div className="flex flex-col gap-8">
          <ul
            className="grid gap-y-5 sm:grid-cols-3 sm:gap-x-6"
            style={{ "--taille-chiffre": "40px" } as CSSProperties}
          >
            {CHIFFRES_DIRECTION.map((c) => (
              <li key={c.nature} className="flex flex-col gap-1">
                <p className="etiquette text-secondaire">{c.nature}</p>
                <Chiffre cle valeur={c.valeur} source={c.source} className="no-underline" />
                <p className="text-[14px] leading-snug font-medium">{c.texte}</p>
                <div className="mt-auto flex flex-col gap-1 pt-2">
                  <Cannelures part={c.part} libelle={c.detail} className="h-5" />
                  <p className="text-[12.5px] leading-snug text-secondaire">{c.detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <DirectionIndicateurs colonnes className="border-t border-trait pt-6" />
        </div>
      ),
    },
    {
      id: "pourquoi",
      picto: "direction",
      titre: "Pourquoi",
      resume: (
        <span className="flex flex-col gap-1.5">
          <span className="etiquette text-secondaire [@media(max-height:780px)]:hidden">
            {PAS_DIRECTION.length} étapes
          </span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] leading-snug font-medium">
            {PAS_DIRECTION.map((p, i) => (
              <span key={p.cle} className="inline-flex items-center gap-2">
                {i > 0 ? <ArrowRight aria-hidden className="size-3.5 text-secondaire" /> : null}
                {p.titre}
              </span>
            ))}
          </span>
        </span>
      ),
      corps: <Cheminement pas={PAS_DIRECTION} bilan={BILAN_DIRECTION} />,
    },
    {
      id: "pertes",
      picto: "contrat",
      titre: "Où part l'argent",
      resume: <ResumePertes />,
      // The panel already carries the title: the block's own heading stays for screen readers only.
      corps: <Pertes className="[&>div:first-child]:sr-only" />,
    },
    {
      id: "fait",
      picto: "journal",
      titre: "Ce qu'il a appris",
      resume: (
        <span className="flex flex-col gap-1">
          <span className="etiquette text-secondaire">Calculé en direct par le moteur</span>
          <span className="text-[15px] leading-snug font-medium">
            Ce qu&apos;il a relu, essayé et gardé seul, et sa courbe d&apos;apprentissage.
          </span>
        </span>
      ),
      corps: <Avancement />,
    },
  ];

  return (
    <main className="flex flex-1 flex-col pb-28 md:h-[calc(100dvh-4rem)] md:flex-none md:pb-24">
      <div
        className={cn(
          "grid flex-1 border-b border-trait md:min-h-0 md:transition-[grid-template-columns] md:duration-500 md:ease-out",
          actif === null
            ? "md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"
            : "md:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)]",
        )}
      >
        <section aria-label="La décision" className="min-h-0 overflow-y-auto px-5 py-6 md:px-10 md:py-8">
          <DecisionCard decision={DECISION_DIRECTION} />
        </section>
        <div className="flex min-h-0 flex-col border-t border-trait bg-papier md:overflow-y-auto md:border-t-0 md:border-l">
          {panneaux.map(({ id, ...p }) => (
            <Panneau
              key={id}
              {...p}
              ouvert={actif === id}
              replie={actif !== null && actif !== id}
              basculer={() => basculer(id)}
            />
          ))}
        </div>
      </div>
    </main>
  );
}
