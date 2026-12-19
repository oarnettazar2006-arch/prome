"use client";

import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { Fuite, PertesResponse } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { Cannelures } from "./Cannelures";
import { Chiffre } from "./Chiffre";
import { enD } from "./anglais-direction";
import { jourFr, milliers } from "./depuis-api";
import { Attente, Erreur } from "./Etats";

type Etat = { statut: "charge" } | { statut: "erreur" } | { statut: "pret"; reponse: PertesResponse };

/** Lines shown when a list opens. The engine sends the 20 largest. */
const LIGNES_VISIBLES = 5;

/** 806596 becomes "€806,596". */
export function euros(montant: number): string {
  return `€${milliers(Math.round(montant))}`;
}

/** A line that opens on its explanation. The closed content leaves the tab order. */
function Ligne({ tete, montant, children }: { tete: ReactNode; montant: string; children: ReactNode }) {
  const [ouvert, setOuvert] = useState(false);
  const id = useId();
  return (
    <li className="border-t border-trait">
      <button
        type="button"
        aria-expanded={ouvert}
        aria-controls={id}
        onClick={() => setOuvert((o) => !o)}
        className="group flex min-h-14 w-full items-center gap-3 py-2 text-left"
      >
        <span className="flex min-w-0 flex-1 flex-col">{tete}</span>
        <span className="titre shrink-0 text-[24px] tabular-nums">{montant}</span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 text-secondaire transition-transform duration-200 group-hover:text-texte",
            ouvert && "rotate-180",
          )}
        />
      </button>
      <div id={id} className="pliant" data-ouvert={ouvert} inert={!ouvert}>
        <div>
          <div className="flex flex-col gap-2 pb-4 text-[14px] leading-snug">{children}</div>
        </div>
      </div>
    </li>
  );
}

/** One leak: what it is, how it was counted, what the figure does not prove, the first step. */
function LigneFuite({ fuite }: { fuite: Fuite }) {
  const { nom, montant, nombre, unite, formule, limite, premierPas, source } = fuite;
  const aujourdhui = premierPas.etat === "aujourdhui";
  return (
    <Ligne
      montant={euros(montant)}
      tete={
        <>
          <span className="text-[16px] leading-snug font-medium">{enD(nom)}</span>
          <span className="text-[13px] text-secondaire">
            {milliers(nombre)} {enD(unite)}
          </span>
        </>
      }
    >
      <p>{enD(formule)}</p>
      <p className="text-secondaire">{enD(limite)}</p>
      <p className={cn("border-l-[3px] pl-3", aujourdhui ? "border-keep" : "border-trait")}>
        <span className={cn("font-semibold", aujourdhui ? "text-keep-texte" : "text-secondaire")}>
          {aujourdhui ? "Today: " : "Planned: "}
        </span>
        {enD(premierPas.texte)}
      </p>
      <p className="text-[12.5px] break-words text-secondaire">Source: {source.join(", ")}</p>
    </Ligne>
  );
}

type LigneListe = { cle: string; client: string; detail: string; montant: number };

/** One list for Monday: how many, for how much, then the largest lines. */
function ListeLundi({
  titre,
  nombre,
  montant,
  note,
  lignes,
}: {
  titre: string;
  nombre: number;
  montant: number;
  note: string;
  lignes: LigneListe[];
}) {
  const visibles = lignes.slice(0, LIGNES_VISIBLES);
  return (
    <Ligne
      montant={euros(montant)}
      tete={
        <span className="flex items-center gap-3">
          <span className="titre w-[3.2rem] shrink-0 text-[24px] tabular-nums">{milliers(nombre)}</span>
          <span className="text-[16px] leading-snug font-medium">{enD(titre)}</span>
        </span>
      }
    >
      <p className="text-secondaire">{enD(note)}</p>
      <p className="etiquette pt-1">
        The {visibles.length} largest amounts, out of {milliers(nombre)}
      </p>
      <ul className="flex flex-col">
        {visibles.map((l) => (
          <li key={l.cle} className="flex items-baseline justify-between gap-4 border-t border-trait py-2">
            <span className="flex min-w-0 flex-col">
              <span className="font-medium">{l.client}</span>
              <span className="text-[13px] text-secondaire">{l.detail}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">{euros(l.montant)}</span>
          </li>
        ))}
      </ul>
    </Ligne>
  );
}

/** Where the losses figures come from, shown on hover. */
export function sourcePertes(periode: { debut: string; fin: string }): string {
  return `Brévane's files, from ${jourFr(periode.debut)} to ${jourFr(periode.fin)} (GET /api/pertes)`;
}

function nomClient({ nom, ville }: { nom: string; ville: string | null }): string {
  return ville ? `${nom}, ${ville}` : nom;
}

/**
 * Where the company loses money, counted live on its own files (`GET /api/pertes`).
 * A block without any page frame: it takes the width it is given, one column when
 * narrow, two when wide. The total never shows without the sentence that limits it.
 */
export function Pertes({ className }: { className?: string }) {
  const [etat, setEtat] = useState<Etat>({ statut: "charge" });
  const [essai, setEssai] = useState(0);
  const titreId = useId();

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
  }, [essai]);

  return (
    <section aria-labelledby={titreId} className={cn("@container flex flex-col gap-6", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h2 id={titreId} className="titre text-[23px]">
          The money that slips away
        </h2>
        <p className="etiquette text-secondaire">Calculated live by the engine</p>
      </div>
      {etat.statut === "charge" ? (
        <Attente titre="PROME is reading the invoices" detail="One year of visits, in Paris and Lyon." />
      ) : null}
      {etat.statut === "erreur" ? (
        <Erreur
          detail="The engine did not answer. Run the calculation again."
          onReessayer={() => {
            setEtat({ statut: "charge" });
            setEssai((n) => n + 1);
          }}
        />
      ) : null}
      {etat.statut === "pret" ? <Compte reponse={etat.reponse} /> : null}
    </section>
  );
}

function Compte({ reponse }: { reponse: PertesResponse }) {
  const { total, partRetours, fuites, avertissement, periode, aFaireLundi, controle } = reponse;
  const { visitesAFacturer, contratsAReproposer, contratsARenouveler } = aFaireLundi;
  const pourcent = `${Math.round(partRetours.part * 100)}%`;
  const source = sourcePertes(periode);

  return (
    <div className="grid gap-x-14 gap-y-10 @4xl:grid-cols-2">
      <div className="entre flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <div style={{ "--taille-chiffre": "clamp(52px, 13cqi, 84px)" } as CSSProperties}>
            <Chiffre cle valeur={euros(total.montant)} source={source} className="no-underline" />
          </div>
          <p className="text-[17px] leading-snug font-semibold">
            slips away in one year, at Brévane&apos;s rates. {pourcent} has one cause: going back to the
            customer.
          </p>
          <Cannelures
            part={partRetours.part}
            libelle={`${pourcent} of the total comes from return visits, that is ${euros(partRetours.montant)}`}
            className="h-5 text-vermilion"
          />
          <p className="max-w-[62ch] text-[13px] leading-snug text-secondaire">{enD(avertissement)}</p>
        </div>
        <ul className="flex flex-col border-b border-trait">
          {fuites.map((f) => (
            <LigneFuite key={f.id} fuite={f} />
          ))}
        </ul>
        <p className="max-w-[62ch] text-[13px] leading-snug text-secondaire">{enD(controle.texte)}</p>
      </div>

      <div className="entre flex flex-col gap-4" style={{ "--i": 2 } as CSSProperties}>
        <div className="flex flex-col gap-1">
          <h3 className="titre text-[30px]">What to do on Monday</h3>
          <p className="text-[15px] leading-snug text-secondaire">
            PROME draws up the lists. A person checks, then sends.
          </p>
        </div>
        <ul className="flex flex-col border-b border-trait">
          <ListeLundi
            {...visitesAFacturer}
            lignes={visitesAFacturer.lignes.map((l) => ({
              cle: l.visite,
              client: nomClient(l.client),
              detail: `Visit on ${jourFr(l.date)}, to invoice before ${jourFr(l.dateLimite)}`,
              montant: l.montantHt,
            }))}
          />
          <ListeLundi
            {...contratsAReproposer}
            lignes={contratsAReproposer.lignes.map((l) => ({
              cle: l.contrat,
              client: nomClient(l.client),
              detail: `${l.formule}, ended on ${jourFr(l.depuis)}. Last call on ${jourFr(l.dernierAppel)}`,
              montant: l.prixAnnuelHt,
            }))}
          />
          <ListeLundi
            {...contratsARenouveler}
            lignes={contratsARenouveler.lignes.map((l) => ({
              cle: l.contrat,
              client: nomClient(l.client),
              detail: `${l.formule}, ends on ${jourFr(l.echeance)}. Offer before ${jourFr(l.proposerAvant)}`,
              montant: l.prixAnnuelHt,
            }))}
          />
        </ul>
      </div>
    </div>
  );
}
