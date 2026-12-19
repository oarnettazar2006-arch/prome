"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { briefExemple as brief } from "@/lib/mocks/machines-brief";
import { propositionsExemple as propositions } from "@/lib/mocks/propositions";
import { Chiffre } from "./Chiffre";
import { Embleme, Picto } from "./Embleme";
import { Vide } from "./Etats";
import { jourFr } from "./depuis-api";
import { LIEN_TECHNICIEN } from "./espaces";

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
  /** A still copy for a thumbnail: no entrance, no buzz. */
  fige?: boolean;
};

const BOUTON =
  "inline-flex min-h-16 w-full items-center justify-center rounded-2xl bg-ink px-5 text-[18px] font-semibold text-frost transition-transform duration-150 active:scale-[0.97] disabled:opacity-40";
const LIEN =
  "inline-flex min-h-14 items-center gap-2.5 text-[16px] font-semibold underline decoration-1 underline-offset-[6px]";

/** A short buzz on phones that have one. Silent everywhere else. */
function vibrer(ms: number) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(ms);
}

/** "changée 3 fois": the count is the alert, it takes the vermilion. */
function Motif({ texte }: { texte: string }) {
  const morceaux = texte.split(/(\d+\sfois)/);
  return (
    <>
      {morceaux.map((m, i) =>
        /^\d+\sfois$/.test(m) ? (
          <span key={i} className="text-vermilion-texte">
            {m}
          </span>
        ) : (
          m
        ),
      )}
    </>
  );
}

/**
 * Technician space, on a phone: three screens, one big button each.
 * The verdict on the machine, the report, then the confirmation. 56 px targets.
 */
export function TechnicienScene({ machine, date, ecran: impose, onEcran, fige = false }: Props) {
  const [interne, setInterne] = useState<Ecran>("verdict");
  const ecran = impose ?? interne;
  const entree = fige ? "" : "ecran-entre ";
  const [camera, setCamera] = useState(false);
  const [rapport, setRapport] = useState("");
  const rapportId = useId();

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
        <Link href={LIEN_TECHNICIEN} className={LIEN}>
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

  function ecouter() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const voix = new SpeechSynthesisUtterance(brief.texteALire);
    voix.lang = "fr-FR";
    window.speechSynthesis.speak(voix);
  }

  const nomMachine =
    [brief.machine.type, brief.machine.marque].filter(Boolean).join(" ") || "Machine";
  const sourceCas = `Cas passés de ce type et de cette marque où cette pièce a servi, sur ${propositions.casSemblables} cas. Visites d'avant le ${jourFr(propositions.date)} (réponse du moteur, POST /api/propositions)`;

  if (ecran === "envoye") {
    return (
      <div key="envoye" className={`${entree}flex flex-1 flex-col justify-center gap-4 px-5 py-10`}>
        <Embleme mouvement="enroule" className="text-[72px]" />
        <h1 role="status" className="titre mt-2 text-[44px]">
          Rapport validé.
        </h1>
        <p className="max-w-[30ch] text-[17px] leading-normal text-secondaire">
          Écran d&apos;exemple : rien n&apos;est parti chez Brévane.
        </p>
        <button
          type="button"
          onClick={() => {
            setRapport("");
            setCamera(false);
            aller("verdict");
          }}
          className={`${LIEN} self-start`}
        >
          Revoir la machine
        </button>
      </div>
    );
  }

  return (
    <>
      {ecran === "verdict" ? (
        <div key="verdict" className={`${entree}flex flex-1 flex-col gap-6 px-5 pt-6 pb-36`}>
          <div className="flex flex-col gap-3">
            <p className="etiquette text-secondaire">
              {nomMachine} · {jourFr(date)}
            </p>
            <h1 className="titre text-[36px]">
              {propositions.recurrence ? (
                <Motif texte={`${propositions.recurrence.motif}.`} />
              ) : (
                nomMachine
              )}
            </h1>
          </div>

          {brief.aDemander ? (
            <section className="flex flex-col gap-1 border-l-[3px] border-vermilion pl-4">
              <h2 className="etiquette text-vermilion-texte">PROME te demande</h2>
              <p className="text-[17px] leading-snug font-semibold">{brief.aDemander.phrase}</p>
              <p className="text-[15px] leading-snug text-secondaire">{brief.aDemander.raison}</p>
            </section>
          ) : null}

          <section className="flex flex-col gap-1">
            <h2 className="etiquette text-secondaire">Pièces probables</h2>
            {propositions.pieces.length === 0 ? (
              <Vide
                titre="Pas de pièce probable"
                detail={propositions.raison ?? "Le moteur n'a pas de cas passé pour cette machine."}
              />
            ) : (
              <ul className="flex flex-col">
                {propositions.pieces.map((p) => (
                  <li
                    key={p.ref}
                    className="flex items-center justify-between gap-3 border-t border-trait py-2 first:border-t-0"
                  >
                    <div className="flex min-w-0 flex-col">
                      <span className="text-[16px] leading-snug font-medium">{p.libelle}</span>
                      <span className="etiquette text-secondaire">
                        {p.ref} · {p.disponibilite.texte}
                      </span>
                    </div>
                    <Chiffre
                      valeur={`${p.casSemblables} cas`}
                      source={sourceCas}
                      className="shrink-0 text-[14px] whitespace-nowrap"
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <button type="button" onClick={ecouter} className={`${LIEN} self-start`}>
            <Picto id="onde" className="text-[22px]" />
            Écouter le brief
          </button>
        </div>
      ) : (
        <div key="rapport" className={`${entree}flex flex-1 flex-col gap-6 px-5 pt-6 pb-36`}>
          <div className="flex flex-col gap-3">
            <label htmlFor={rapportId} className="etiquette text-secondaire">
              Compte rendu · {brief.machine.id}
            </label>
            <textarea
              id={rapportId}
              rows={5}
              value={rapport}
              placeholder="Ce que tu as fait, en quelques mots."
              onChange={(e) => setRapport(e.target.value)}
              className="w-full resize-none border-0 border-b border-trait bg-transparent pb-3 text-[22px] leading-snug outline-none placeholder:text-secondaire/70 focus-visible:border-texte"
            />
            <p className="text-[14px] leading-snug text-secondaire">
              Le rapport s&apos;écrira tout seul, avec ta voix et la caméra, quand le moteur sera
              branché.
            </p>
          </div>

          {brief.faits.tantQueTuEsLa ? (
            <section className="flex flex-col gap-1 border-l-[3px] border-keep pl-4">
              <h2 className="etiquette text-keep-texte">Tant que tu es là</h2>
              <p className="text-[17px] leading-snug font-semibold">
                {brief.faits.tantQueTuEsLa.phrase}
              </p>
            </section>
          ) : null}

          <div className="flex flex-col">
            <button
              type="button"
              aria-pressed={camera}
              onClick={() => setCamera((c) => !c)}
              className={`${LIEN} self-start`}
            >
              <Picto id="camera" className="text-[22px]" />
              {camera ? "Couper la caméra" : "Allumer la caméra"}
            </button>
            <p className="text-[14px] leading-snug text-secondaire">
              {camera
                ? "La caméra sera branchée au moteur. Elle vise la machine, et seul le rapport est gardé."
                : "Caméra éteinte. C'est toi qui l'allumes."}
            </p>
          </div>

          <button type="button" onClick={() => aller("verdict")} className={`${LIEN} self-start text-secondaire`}>
            Revoir le verdict
          </button>
        </div>
      )}

      {/* The one big button, fixed to the bottom of the screen. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-trait bg-fond p-4">
        {ecran === "verdict" ? (
          <button type="button" onClick={() => aller("rapport")} className={BOUTON}>
            Démarrer l&apos;intervention
          </button>
        ) : (
          <button
            type="button"
            disabled={rapport.trim() === ""}
            onClick={() => aller("envoye")}
            className={BOUTON}
          >
            Valider et envoyer
          </button>
        )}
      </div>
    </>
  );
}
