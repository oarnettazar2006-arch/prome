"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Camera, Volume2 } from "lucide-react";
import { briefExemple as brief } from "@/lib/mocks/machines-brief";
import { propositionsExemple as propositions } from "@/lib/mocks/propositions";
import { Chiffre } from "./Chiffre";
import { Vide } from "./Etats";
import { jourFr } from "./depuis-api";
import { LIEN_TECHNICIEN } from "./espaces";

type Props = {
  /** Machine number, from `?machine=`. */
  machine: string;
  /** Day of the visit, "AAAA-MM-JJ", from `?date=`. */
  date: string;
};

/** Technician space: camera on top, probable parts, report, one big button. 56 px targets. */
export function TechnicienScene({ machine, date }: Props) {
  const [camera, setCamera] = useState(false);
  const [rapport, setRapport] = useState("");
  const [envoye, setEnvoye] = useState(false);
  const rapportId = useId();

  // The example data only knows one machine on one day. Anything else stays empty:
  // the engine will answer when this screen calls it.
  if (machine !== brief.machine.id || date !== propositions.date) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <h1 className="text-[24px] font-bold">Machine {machine}</h1>
        <p className="font-mono text-[14px] text-secondaire">Jour demandé : {jourFr(date)}</p>
        <Vide
          titre="Pas d'exemple pour cette machine ce jour-là"
          detail={`L'écran d'exemple connaît seulement la machine ${brief.machine.id} au ${jourFr(propositions.date)}. Il lira toutes les machines quand il appellera le moteur.`}
        />
        <Link
          href={LIEN_TECHNICIEN}
          className="inline-flex min-h-14 items-center justify-center rounded-lg border border-texte px-5 text-[16px] font-semibold"
        >
          Ouvrir la machine d&apos;exemple
        </Link>
      </div>
    );
  }

  function ecouter() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const voix = new SpeechSynthesisUtterance(brief.texteALire);
    voix.lang = "fr-FR";
    window.speechSynthesis.speak(voix);
  }

  const sourceCas = `Cas passés de ce type et de cette marque où cette pièce a servi, sur ${propositions.casSemblables} cas. Visites d'avant le ${jourFr(propositions.date)} (réponse du moteur, POST /api/propositions)`;

  return (
    <>
      <div className="flex flex-1 flex-col gap-6 pb-32">
        {/* Camera view, full width, with the alert on top. */}
        <div className="relative flex aspect-[4/3] w-full flex-col justify-end bg-charcoal">
          {propositions.recurrence ? (
            <p className="absolute inset-x-0 top-0 bg-vermilion px-4 py-3 text-[16px] leading-snug font-semibold text-ink">
              Cherche la cause. {propositions.recurrence.motif}.
            </p>
          ) : null}
          <div className="flex flex-col items-start gap-3 p-4">
            <p className="text-[16px] text-secondaire">
              {camera
                ? "La caméra sera branchée au moteur. Elle vise la machine, et seul le rapport est gardé."
                : "Caméra éteinte. C'est toi qui l'allumes."}
            </p>
            <button
              type="button"
              aria-pressed={camera}
              onClick={() => setCamera((c) => !c)}
              className="inline-flex min-h-14 items-center gap-2 rounded-lg border border-texte px-5 text-[16px] font-semibold"
            >
              <Camera aria-hidden className="size-5" />
              {camera ? "Couper la caméra" : "Allumer la caméra"}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-6 px-4">
          <section className="flex flex-col gap-3">
            <h1 className="text-[24px] font-bold">
              {[brief.machine.type, brief.machine.marque].filter(Boolean).join(" ") ||
                "Machine"}
            </h1>
            <p className="font-mono text-[14px] text-secondaire">
              {brief.machine.id} · visite du {jourFr(date)}
            </p>
            <p className="text-[16px] leading-normal">{brief.texteALire}</p>
            <button
              type="button"
              onClick={ecouter}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-lg border border-texte px-5 text-[16px] font-semibold"
            >
              <Volume2 aria-hidden className="size-5" />
              Écouter le brief
            </button>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-[20px] font-bold">Pièces probables</h2>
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
                    className="flex flex-col gap-1 border-t border-trait py-3 first:border-t-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[14px] font-medium">{p.ref}</span>
                      <Chiffre valeur={`${p.casSemblables} cas`} source={sourceCas} />
                    </div>
                    <span className="text-[16px]">{p.libelle}</span>
                    <span className="text-[14px] text-secondaire">{p.disponibilite.texte}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {brief.aDemander ? (
            <section className="flex flex-col gap-2 rounded-xl border border-trait p-4">
              <h2 className="text-[14px] font-medium text-secondaire">PROME te demande</h2>
              <p className="text-[16px] font-semibold">{brief.aDemander.phrase}</p>
              <p className="text-[14px] text-secondaire">{brief.aDemander.raison}</p>
            </section>
          ) : null}

          {brief.faits.tantQueTuEsLa ? (
            <section className="flex flex-col gap-2 rounded-xl border border-trait p-4">
              <h2 className="text-[14px] font-medium text-secondaire">Tant que tu es là</h2>
              <p className="text-[16px] font-semibold">{brief.faits.tantQueTuEsLa.phrase}</p>
            </section>
          ) : null}

          <section className="flex flex-col gap-3">
            <h2 className="text-[20px] font-bold">Rapport</h2>
            {envoye ? (
              <p role="status" className="text-[16px]">
                Rapport validé. Écran d&apos;exemple : rien n&apos;est parti chez Brévane.
              </p>
            ) : (
              <>
                <Vide
                  titre="Le rapport s'écrira tout seul"
                  detail="Avec ta voix et la caméra, quand le moteur sera branché. En attendant, tu peux l'écrire."
                />
                <label htmlFor={rapportId} className="text-[16px] font-semibold">
                  Ce que tu as fait
                </label>
                <textarea
                  id={rapportId}
                  rows={3}
                  value={rapport}
                  onChange={(e) => setRapport(e.target.value)}
                  className="w-full rounded-lg border border-input bg-transparent p-3 text-[16px]"
                />
              </>
            )}
          </section>
        </div>
      </div>

      {/* The one big button, fixed to the bottom of the screen. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-trait bg-fond p-4">
        <button
          type="button"
          disabled={envoye || rapport.trim() === ""}
          onClick={() => setEnvoye(true)}
          className="inline-flex min-h-16 w-full items-center justify-center rounded-xl bg-frost px-5 text-[18px] font-bold text-ink disabled:opacity-50"
        >
          {envoye ? "Envoyé" : "Valider et envoyer"}
        </button>
      </div>
    </>
  );
}
