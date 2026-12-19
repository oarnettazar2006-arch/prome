"use client";

import { useState } from "react";
import Link from "next/link";
import { Embleme, Picto } from "./Embleme";
import { Vide } from "./Etats";
import { jourFr } from "./depuis-api";
import { LIEN_TECHNICIEN } from "./espaces";
import { TechnicienCompteRendu } from "./TechnicienCompteRendu";
import {
  ACTION_DISCRETE,
  MATERIEL_DICTE_EXEMPLE,
  QUESTIONS,
  TOUT_LE_MATERIEL,
  brief,
  propositions,
  vibrer,
} from "./TechnicienDonnees";
import { TechnicienVerdict } from "./TechnicienVerdict";

export type EcranTechnicien = "verdict" | "rapport" | "envoye";
type Ecran = EcranTechnicien;

type Props = {
  /** Machine number, from `?machine=`. */
  machine: string;
  /** Day of the visit, "AAAA-MM-JJ", from `?date=`. */
  date: string;
  /** The screen to show, when a parent drives the app. Without it the app drives itself. */
  ecran?: Ecran;
  /** Called each time the app moves to another screen. */
  onEcran?: (ecran: Ecran) => void;
  /** A still copy for a thumbnail: no entrance, no buzz, no live motion. */
  fige?: boolean;
};

/**
 * Technician space, on a phone: three screens, one big button each.
 * The verdict with the photo PROME asks for, the report in three spoken
 * answers, then the validated report. 56 px targets.
 */
export function TechnicienScene({ machine, date, ecran: impose, onEcran, fige = false }: Props) {
  const [interne, setInterne] = useState<Ecran>("verdict");
  // A new visit each time the report is validated then reopened: the screens start over.
  const [visite, setVisite] = useState(0);
  // The material ticked in the report, shown again once it is validated.
  const [materiel, setMateriel] = useState<string[]>(MATERIEL_DICTE_EXEMPLE);
  const utilise = TOUT_LE_MATERIEL.filter((m) => materiel.includes(m.id));
  const ecran = impose ?? interne;
  const entree = fige ? "" : "ecran-entre ";

  // The example data only knows one machine on one day. Anything else stays empty:
  // the engine will answer when this screen calls it.
  if (machine !== brief.machine.id || date !== propositions.date) {
    return (
      <div className="flex flex-1 flex-col gap-5 px-5 py-6">
        <p className="etiquette text-secondaire">Jour demandé : {jourFr(date)}</p>
        <h1 className="titre text-[34px]">Machine {machine}</h1>
        <Vide
          titre="Pas d'exemple pour cette machine ce jour-là"
          detail={`L'écran d'exemple connaît seulement la machine ${brief.machine.id} au ${jourFr(propositions.date)}. Il lira toutes les machines quand il appellera le moteur.`}
        />
        <Link href={LIEN_TECHNICIEN} className={ACTION_DISCRETE}>
          Ouvrir la machine d&apos;exemple
        </Link>
      </div>
    );
  }

  function aller(suivant: Ecran) {
    if (!fige) vibrer(suivant === "envoye" ? 14 : 8);
    setInterne(suivant);
    onEcran?.(suivant);
  }

  if (ecran === "envoye") {
    return (
      <div key="envoye" className={`${entree}flex flex-1 flex-col gap-4 px-5 pt-8 pb-8`}>
        <Embleme mouvement={fige ? undefined : "enroule"} className="text-[64px]" />
        <h1 role="status" className="titre mt-1 text-[44px]">
          Rapport validé.
        </h1>
        <ul className="flex flex-col border-t border-trait">
          {QUESTIONS.map((q) => (
            <li key={q.titre} className="flex flex-col gap-0.5 border-b border-trait py-2.5">
              <span className="etiquette text-keep-texte">
                {q.materiel ? "Matériel utilisé, noté dans le rapport" : q.court}
              </span>
              {q.materiel ? (
                <ul className="flex flex-col gap-1 pt-0.5">
                  {utilise.length === 0 ? (
                    <li className="text-[15px] text-secondaire">Aucun matériel coché</li>
                  ) : (
                    utilise.map((m) => (
                      <li key={m.id} className="flex min-w-0 items-center gap-2.5 text-[15px] leading-snug">
                        <Picto id={m.picto} className="shrink-0 text-[20px] text-keep-texte" />
                        <span className="truncate">{m.nom}</span>
                        <span className="etiquette shrink-0 text-secondaire">
                          {m.prevu ? "prévu" : "en plus"}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              ) : (
                <span className="line-clamp-2 text-[15px] leading-snug">{q.prises.join(" ")}</span>
              )}
            </li>
          ))}
        </ul>
        <p className="max-w-[32ch] text-[15px] leading-normal text-secondaire">
          Écran d&apos;exemple : rien n&apos;est parti chez Brévane.
        </p>
        <button
          type="button"
          onClick={() => {
            setVisite((v) => v + 1);
            aller("verdict");
          }}
          className={`${ACTION_DISCRETE} mt-auto self-start`}
        >
          Revoir la machine
        </button>
      </div>
    );
  }

  return ecran === "verdict" ? (
    <div key={`verdict-${visite}`} className={`${entree}flex min-h-0 flex-1 flex-col`}>
      <TechnicienVerdict fige={fige} onSuivant={() => aller("rapport")} />
    </div>
  ) : (
    <div key={`rapport-${visite}`} className={`${entree}flex min-h-0 flex-1 flex-col`}>
      <TechnicienCompteRendu
        fige={fige}
        onValider={(m) => {
          setMateriel(m);
          aller("envoye");
        }}
      />
    </div>
  );
}
