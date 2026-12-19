"use client";

import { useState } from "react";
import Image from "next/image";
import { Chiffre } from "./Chiffre";
import { Picto } from "./Embleme";
import { jourFr } from "./depuis-api";
import {
  BOUTON_PRINCIPAL,
  MATERIEL_A_PRENDRE,
  NOM_MACHINE,
  PHOTO_EXEMPLE,
  SOURCE_CAS,
  brief,
  propositions,
  vibrer,
} from "./TechnicienDonnees";
import styles from "./TechnicienScene.module.css";

/** Four white corners: the frame of a viewfinder, over the image. */
function Coins() {
  const coin = "absolute size-6 border-white/90";
  return (
    <>
      <span aria-hidden className={`${coin} top-3 left-3 border-t-[2.5px] border-l-[2.5px]`} />
      <span aria-hidden className={`${coin} top-3 right-3 border-t-[2.5px] border-r-[2.5px]`} />
      <span aria-hidden className={`${coin} bottom-3 left-3 border-b-[2.5px] border-l-[2.5px]`} />
      <span aria-hidden className={`${coin} right-3 bottom-3 border-r-[2.5px] border-b-[2.5px]`} />
    </>
  );
}

/** The hour of the shot, read on the clock of the browser. */
function heureDe(d: Date): string {
  return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

type Props = {
  /** Called by the big button once the photo is taken. */
  onSuivant?: () => void;
  /** A still copy for a thumbnail: the viewfinder does not move. */
  fige?: boolean;
};

/**
 * The verdict, "La photo d'abord": PROME asks for a photo of the part, and the
 * viewfinder is live in the square. A touch on the shutter flashes, the image
 * stands still with the hour of the shot. Then the repeated fault and the parts.
 */
export function TechnicienVerdict({ onSuivant, fige = false }: Props) {
  const [prise, setPrise] = useState<string | null>(null);
  const [eclair, setEclair] = useState(0);
  const demande = brief.aDemander;
  const repetee = brief.faits.pieceRepetee;

  function declencher() {
    vibrer(12);
    setPrise(heureDe(new Date()));
    setEclair((n) => n + 1);
  }

  function reprendre() {
    vibrer(8);
    setPrise(null);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-3 px-5 pt-3">
        {demande ? (
          <section className="flex flex-col gap-2">
            <h2 className="etiquette text-vermilion-texte">PROME te demande une photo</h2>
            <p className="text-[16px] leading-snug font-semibold">{demande.phrase}</p>

            {/* On a short phone the viewfinder gives up height first, so the button stays in view. */}
            <div className="relative mt-1 h-[214px] overflow-hidden bg-ink max-md:h-[clamp(150px,calc(100dvh-620px),214px)]">
              <Image
                src={PHOTO_EXEMPLE.src}
                alt={PHOTO_EXEMPLE.alt}
                fill
                sizes="390px"
                className={`object-cover object-[45%_55%] ${prise || fige ? styles.prise : styles.vise}`}
              />
              {/* Shade at the top and the bottom, so the white marks read on the photo. */}
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/45 to-transparent"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 to-transparent"
              />
              <Coins />

              {prise ? (
                <>
                  <p
                    role="status"
                    className="etiquette absolute bottom-4 left-5 inline-flex min-h-14 items-center text-white"
                  >
                    Prise à {prise}
                  </p>
                  <button
                    type="button"
                    onClick={reprendre}
                    className="absolute right-4 bottom-4 inline-flex min-h-14 items-center px-1 text-[15px] font-semibold text-white underline decoration-1 underline-offset-[5px]"
                  >
                    Reprendre
                  </button>
                </>
              ) : (
                <>
                  <p className="etiquette absolute top-4 left-5 inline-flex items-center gap-2 text-white">
                    <span
                      aria-hidden
                      className={`size-2 rounded-full bg-vermilion ${fige ? "" : styles.direct}`}
                    />
                    En direct
                  </p>
                  <button
                    type="button"
                    onClick={declencher}
                    aria-label="Prendre la photo"
                    className="absolute bottom-3 left-1/2 grid size-16 -translate-x-1/2 place-items-center rounded-full border-[3px] border-white transition-transform duration-150 active:scale-[0.92]"
                  >
                    <span aria-hidden className="size-[46px] rounded-full bg-white" />
                  </button>
                </>
              )}

              {eclair > 0 ? (
                <span
                  key={eclair}
                  aria-hidden
                  className={`pointer-events-none absolute inset-0 bg-white opacity-0 ${styles.eclair}`}
                />
              ) : null}
            </div>
            <p className="text-[12px] leading-snug text-secondaire">
              Image d&apos;exemple générée par IA
            </p>
          </section>
        ) : null}

        <section className="flex flex-col gap-0.5 border-t border-trait pt-3">
          <p className="etiquette text-secondaire">
            {NOM_MACHINE} · {jourFr(propositions.date)}
          </p>
          {repetee ? (
            <p className="titre text-[28px]">
              {repetee.piece} changée{" "}
              <span className="text-vermilion-texte">{repetee.fois} fois</span>
            </p>
          ) : null}
        </section>

        <section className="flex flex-col">
          <h2 className="etiquette text-secondaire">Matériel à prendre</h2>
          <ul className="flex flex-col">
            {MATERIEL_A_PRENDRE.map(({ materiel, casSemblables, ou }) => (
              <li
                key={materiel.id}
                className="flex min-h-14 items-center gap-3 border-t border-trait first:border-t-0"
              >
                <Picto id={materiel.picto} className="shrink-0 text-[24px]" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[15px] leading-tight">{materiel.nom}</span>
                  <span className="etiquette text-secondaire">{ou}</span>
                </span>
                <Chiffre
                  valeur={`${casSemblables} cas`}
                  source={SOURCE_CAS}
                  className="min-h-14 min-w-14 shrink-0 justify-end text-[14px] whitespace-nowrap"
                />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="sticky bottom-0 bg-fond px-5 pt-3 pb-6">
        {prise || !demande ? (
          <button
            type="button"
            onClick={() => {
              vibrer(8);
              onSuivant?.();
            }}
            className={BOUTON_PRINCIPAL}
          >
            Démarrer l&apos;intervention
          </button>
        ) : (
          <button type="button" onClick={declencher} className={BOUTON_PRINCIPAL}>
            <Picto id="camera" className="text-[22px]" />
            Prendre la photo
          </button>
        )}
      </div>
    </div>
  );
}
