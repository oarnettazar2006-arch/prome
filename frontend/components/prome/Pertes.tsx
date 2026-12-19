"use client";

import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { Fuite, PertesResponse } from "@/lib/api/types";
import { cn } from "@/lib/utils";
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

/** Thin vertical flutes, the matter of every bar (the glass of the logo). */
function flutes(couleur: string, trait = 1.5, pas = 3.5): string {
  return `repeating-linear-gradient(90deg, ${couleur} 0 ${trait}px, transparent ${trait}px ${pas}px)`;
}

/** Return visits in ember, the other leaks in ink and grey. Order of GET /api/pertes. */
const TEINTES_FUITES: Record<string, { couleur: string; opacite: number }> = {
  deplacements_retour: { couleur: "var(--accent-vermilion)", opacite: 1 },
  main_oeuvre_retour: { couleur: "var(--accent-vermilion)", opacite: 0.5 },
  jamais_facture: { couleur: "var(--text-ink)", opacite: 0.85 },
  contrats_echus: { couleur: "var(--surface-steel)", opacite: 1 },
};

/**
 * The four leaks on one fluted bar, laid on a graduated rule in euros (a tick
 * every €50,000, a figure every €200,000). Hover or focus a leak to read it.
 */
function Repartition({
  fuites,
  total,
  source,
  libelle,
}: {
  fuites: Fuite[];
  total: number;
  source: string;
  libelle: string;
}) {
  const [actif, setActif] = useState<string | null>(null);
  const somme = fuites.reduce((s, f) => s + f.montant, 0) || 1;
  const echelle = Math.max(total, somme);
  const pas = 50_000;
  const graduations = Array.from({ length: Math.floor(echelle / pas) + 1 }, (_, k) => k * pas);
  const lue = fuites.find((f) => f.id === actif) ?? null;
  return (
    <figure className="flex flex-col gap-1" aria-label={libelle}>
      <div className="flex h-11 w-full">
        {fuites.map((f, k) => {
          const t = TEINTES_FUITES[f.id] ?? { couleur: "var(--surface-steel)", opacite: 1 };
          return (
            <button
              key={f.id}
              type="button"
              title={`${enD(f.nom)}: ${euros(f.montant)}. Source: ${source}`}
              aria-label={`${enD(f.nom)}: ${euros(f.montant)}`}
              onMouseEnter={() => setActif(f.id)}
              onMouseLeave={() => setActif(null)}
              onFocus={() => setActif(f.id)}
              onBlur={() => setActif(null)}
              className="entre h-full min-w-[6px] border-r-2 border-white transition-opacity duration-150 last:border-r-0"
              style={
                {
                  width: `${(f.montant / echelle) * 100}%`,
                  background: flutes(t.couleur),
                  opacity: actif !== null && actif !== f.id ? 0.3 : t.opacite,
                  "--i": k,
                } as CSSProperties
              }
            />
          );
        })}
      </div>
      <div aria-hidden className="relative h-6">
        <span className="absolute inset-x-0 top-0 border-t border-texte/70" />
        {graduations.map((g) => (
          <span
            key={g}
            className={cn(
              "absolute top-0 border-l",
              g % 200_000 === 0 ? "h-2.5 border-texte/70" : "h-1.5 border-secondaire/50",
            )}
            style={{ left: `${(g / echelle) * 100}%` }}
          />
        ))}
        {graduations
          .filter((g) => g % 200_000 === 0)
          .map((g) => (
            <span
              key={g}
              className="absolute top-3 text-[11px] text-secondaire tabular-nums"
              style={{
                left: `${(g / echelle) * 100}%`,
                transform: g === 0 ? "none" : g / echelle > 0.95 ? "translateX(-100%)" : "translateX(-50%)",
              }}
            >
              {g === 0 ? "€0" : `€${g / 1000}k`}
            </span>
          ))}
      </div>
      <figcaption className="min-h-[20px] text-[13px] leading-snug">
        {lue ? (
          <>
            <span className="font-semibold">{euros(lue.montant)}</span> {enD(lue.nom)},{" "}
            {milliers(lue.nombre)} {enD(lue.unite)}
          </>
        ) : (
          <span className="text-secondaire">
            <span className="mr-1 inline-block h-2.5 w-3 align-middle" style={{ background: flutes("var(--accent-vermilion)") }} />
            Return visits
            <span className="mr-1 ml-4 inline-block h-2.5 w-3 align-middle" style={{ background: flutes("var(--text-ink)") }} />
            Other leaks. Hover a leak to read it.
          </span>
        )}
      </figcaption>
    </figure>
  );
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
          <div style={{ "--taille-chiffre": "clamp(60px, 15cqi, 104px)" } as CSSProperties}>
            <Chiffre cle valeur={euros(total.montant)} source={source} className="no-underline" />
          </div>
          <p className="text-[17px] leading-snug font-semibold">
            slips away in one year, at Brévane&apos;s rates. {pourcent} has one cause: going back to the
            customer.
          </p>
          <Repartition
            fuites={fuites}
            total={total.montant}
            source={source}
            libelle={`${pourcent} of the total comes from return visits, that is ${euros(partRetours.montant)}`}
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
