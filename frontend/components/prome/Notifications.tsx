"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Embleme } from "./Embleme";
import { toutLire, useNotifs, type Notif, type TonNotif } from "./notifs";

const TON: Record<TonNotif, { onglet: string; mot: string }> = {
  appris: { onglet: "border-keep", mot: "text-keep-texte" },
  retenu: { onglet: "border-keep", mot: "text-keep-texte" },
  a_tester: { onglet: "border-edit", mot: "text-edit-texte" },
};

/** How long a new notification stays on screen before it folds into the bell. */
const DUREE_MS = 8000;

function Ligne({ n }: { n: Notif }) {
  return (
    <div className={cn("flex flex-col gap-0.5 border-l-[3px] pl-3", TON[n.ton].onglet)}>
      <p className={cn("etiquette", TON[n.ton].mot)}>{n.titre}</p>
      <p className="text-[15px] leading-snug font-medium text-texte">{n.texte}</p>
      {n.detail ? <p className="text-[13px] leading-snug text-secondaire">{n.detail}</p> : null}
    </div>
  );
}

/**
 * The bell of the top bar: what PROME learned or kept, as it happens.
 * A new item drops in under the bar for a few seconds, then waits in the list.
 */
export function Notifications() {
  const notifs = useNotifs();
  const [ouvert, setOuvert] = useState(false);
  const [vue, setVue] = useState<string | null>(null);
  const racine = useRef<HTMLDivElement>(null);

  const nonLues = notifs.filter((n) => !n.lue).length;
  const derniere = notifs[0];
  const enAvant = !ouvert && derniere && !derniere.lue && derniere.id !== vue ? derniere : null;

  // The newest one leaves the screen on its own. It stays unread in the list.
  useEffect(() => {
    if (!enAvant) return;
    const t = setTimeout(() => setVue(enAvant.id), DUREE_MS);
    return () => clearTimeout(t);
  }, [enAvant]);

  useEffect(() => {
    if (!ouvert) return;
    function fermer(e: KeyboardEvent | PointerEvent) {
      if (e instanceof KeyboardEvent) {
        if (e.key === "Escape") setOuvert(false);
        return;
      }
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    }
    document.addEventListener("keydown", fermer);
    document.addEventListener("pointerdown", fermer);
    return () => {
      document.removeEventListener("keydown", fermer);
      document.removeEventListener("pointerdown", fermer);
    };
  }, [ouvert]);

  function basculer() {
    // Opening the list is reading it.
    if (!ouvert) toutLire();
    setOuvert(!ouvert);
  }

  return (
    <div ref={racine} className="relative">
      <button
        type="button"
        aria-expanded={ouvert}
        aria-label={
          nonLues > 0
            ? `Ce que PROME a appris : ${nonLues} nouveauté${nonLues > 1 ? "s" : ""}`
            : "Ce que PROME a appris"
        }
        onClick={basculer}
        className="relative grid size-11 place-items-center rounded-full text-texte transition-[background-color,transform] duration-150 hover:bg-papier active:scale-[0.94]"
      >
        <Bell aria-hidden className="size-5" strokeWidth={1.75} />
        {nonLues > 0 ? (
          <span
            key={nonLues}
            aria-hidden
            className="monte absolute top-1 right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-vermilion px-1 text-[11px] leading-none font-semibold text-white"
          >
            {nonLues}
          </span>
        ) : null}
      </button>

      {ouvert ? (
        <section
          aria-label="Ce que PROME a appris"
          className="toast absolute top-full right-0 z-50 mt-2 flex w-[min(24rem,calc(100vw-2.5rem))] flex-col gap-4 rounded-2xl border border-trait bg-surface p-5 shadow-[0_24px_60px_-24px_rgba(17,18,20,0.45)]"
        >
          <h2 className="flex items-center gap-2.5 text-[15px] font-semibold">
            <Embleme className="text-[20px]" />
            Ce que PROME a appris
          </h2>
          {notifs.length === 0 ? (
            <p className="text-[15px] leading-snug text-secondaire">
              Rien de nouveau pour l&apos;instant. PROME te prévient dès qu&apos;un cas lui apprend
              quelque chose.
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {notifs.map((n) => (
                <li key={n.id}>
                  <Ligne n={n} />
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/journal"
            className="inline-flex min-h-11 items-center self-start text-[14px] font-medium text-secondaire underline decoration-1 underline-offset-4"
          >
            Toutes les règles testées, dans le journal
          </Link>
        </section>
      ) : null}

      <div aria-live="polite" className="contents">
        {enAvant ? (
          <div
            key={enAvant.id}
            className="toast absolute top-full right-0 z-50 mt-2 flex w-[min(24rem,calc(100vw-2.5rem))] items-start gap-2 rounded-2xl border border-trait bg-surface py-4 pr-2 pl-5 shadow-[0_24px_60px_-24px_rgba(17,18,20,0.45)]"
          >
            <div className="min-w-0 flex-1">
              <Ligne n={enAvant} />
            </div>
            <button
              type="button"
              aria-label="Fermer"
              onClick={() => setVue(enAvant.id)}
              className="-mt-2 grid size-11 shrink-0 place-items-center rounded-full text-secondaire transition-colors duration-150 hover:text-texte"
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
