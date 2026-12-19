"use client";

import { useEffect, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { APPEL } from "./fr/appel";
import { CAPOT } from "./fr/capot";
import { DIRECTION_FR } from "./fr/direction";
import { JOURNAL } from "./fr/journal";
import { SOCLE } from "./fr/socle";
import { TECHNICIEN } from "./fr/technicien";
import type { Lexique } from "./fr/types";
import { ORIGINES, propre } from "./langue-memoire";

/**
 * The FR/EN switch.
 * The interface is written in English, and English is what every visitor gets first.
 * In FR, this file reads each text on screen and shows its French wording instead:
 * the engine's own French sentence when the text came from the engine (`ORIGINES`),
 * else the wording of the lexicons in `fr/`. A text it does not know stays in English.
 * In EN it does nothing at all.
 */

export type Langue = "en" | "fr";

const CLE = "prome-langue";
let langue: Langue = "en";
const abonnes = new Set<() => void>();

function choisir(suivante: Langue) {
  if (suivante === langue) return;
  langue = suivante;
  try {
    sessionStorage.setItem(CLE, suivante);
  } catch {
    // Private browsing: the choice lasts until the page is reloaded.
  }
  abonnes.forEach((f) => f());
}

function sAbonner(f: () => void) {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
}

export function useLangue(): Langue {
  return useSyncExternalStore(
    sAbonner,
    () => langue,
    () => "en",
  );
}

// ─── Wording ────────────────────────────────────────────────────────────────

type Pret = { exact: Map<string, string>; motifs: [RegExp, string][] };

function preparer(lexique: Lexique): Pret {
  const exact = new Map<string, string>();
  for (const [anglais, francais] of Object.entries(lexique.exact)) exact.set(propre(anglais), francais);
  return { exact, motifs: lexique.motifs ?? [] };
}

const COMMUN = preparer(SOCLE);
const PAR_ECRAN: [string, Pret][] = [
  ["/appel", preparer(APPEL)],
  ["/technicien", preparer(TECHNICIEN)],
  ["/direction", preparer(DIRECTION_FR)],
  ["/journal", preparer(JOURNAL)],
  ["/capot", preparer(CAPOT)],
];

/**
 * The lexicon of the screen being read comes first, then the common one, then the others
 * (a component can be shared by two screens). A very short key of another screen
 * ("s", "in", "of") is not borrowed: it only makes sense where it was written.
 */
function exactFr(texte: string): string | undefined {
  const chemin = window.location.pathname;
  const ici = PAR_ECRAN.find(([debut]) => chemin.startsWith(debut))?.[1];
  const direct = ici?.exact.get(texte) ?? COMMUN.exact.get(texte);
  if (direct !== undefined || texte.length <= 3) return direct;
  for (const [, autre] of PAR_ECRAN) {
    if (autre === ici) continue;
    const emprunt = autre.exact.get(texte);
    if (emprunt !== undefined) return emprunt;
  }
  return undefined;
}

function motifsFr(): [RegExp, string][] {
  const chemin = window.location.pathname;
  const ici = PAR_ECRAN.find(([debut]) => chemin.startsWith(debut))?.[1];
  const autres = PAR_ECRAN.filter(([, p]) => p !== ici).flatMap(([, p]) => p.motifs);
  return [...(ici?.motifs ?? []), ...COMMUN.motifs, ...autres];
}

const MOIS_FR: Record<string, string> = {
  Jan: "janv.",
  Feb: "févr.",
  Mar: "mars",
  Apr: "avr.",
  May: "mai",
  Jun: "juin",
  Jul: "juil.",
  Aug: "août",
  Sep: "sept.",
  Oct: "oct.",
  Nov: "nov.",
  Dec: "déc.",
};

/** Figures the French way: 5 381, 806 596 €, 71 %, 14,5, 1 déc. 2026, T4. The values never change. */
function chiffresFr(texte: string): string {
  return texte
    .replace(/€\s?(\d[\d,.]*\d|\d)\s?(k|M)?(?![A-Za-z])/g, (_m, n: string, u?: string) => (u ? `${n}${u}€` : `${n}\u00a0€`))
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1\u202f")
    .replace(/(\d)\.(?=\d)/g, "$1,")
    .replace(/(\d)\s?%/g, "$1\u00a0%")
    .replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?= \d{4}\b)/g, (m) => MOIS_FR[m] ?? m)
    .replace(/\bQ([1-4])\b/g, "T$1");
}

function unMorceau(texte: string): string {
  const cle = propre(texte);
  return ORIGINES.get(cle) ?? exactFr(cle) ?? texte;
}

/** The French wording of one text, or null when there is nothing to change. */
function versFr(brut: string): string | null {
  const texte = propre(brut);
  if (!texte) return null;
  let francais = ORIGINES.get(texte);
  if (francais === undefined) {
    const exact = exactFr(texte);
    if (exact !== undefined) {
      francais = chiffresFr(exact);
    } else {
      for (const [motif, vers] of motifsFr()) {
        motif.lastIndex = 0;
        const trouve = motif.test(texte);
        motif.lastIndex = 0;
        if (!trouve) continue;
        francais = chiffresFr(
          texte.replace(motif, (...groupes: unknown[]) =>
            vers.replace(/\$(\d)/g, (_m, i: string) => unMorceau(String(groupes[Number(i)] ?? ""))),
          ),
        );
        break;
      }
      francais ??= chiffresFr(texte);
    }
  }
  if (francais === texte) return null;
  const debut = /^\s*/.exec(brut)?.[0] ?? "";
  const fin = /\s*$/.exec(brut)?.[0] ?? "";
  return debut + francais + fin;
}

// ─── Screen ─────────────────────────────────────────────────────────────────

const ATTRIBUTS = ["title", "aria-label", "placeholder", "alt"];
type Paire = { en: string; fr: string };
const textes = new WeakMap<Text, Paire>();
const attributs = new WeakMap<Element, Record<string, Paire>>();

/** What a customer said, code and the switch itself are never touched. */
function horsJeu(element: Element | null): boolean {
  return !element || element.closest("[data-langue-fixe],script,style,noscript,textarea,code") !== null;
}

function texteEnFr(noeud: Text) {
  const valeur = noeud.nodeValue ?? "";
  if (textes.get(noeud)?.fr === valeur) return;
  if (horsJeu(noeud.parentElement)) return;
  const fr = versFr(valeur);
  if (fr === null) return;
  textes.set(noeud, { en: valeur, fr });
  noeud.nodeValue = fr;
}

function attributsEnFr(element: Element) {
  if (horsJeu(element)) return;
  for (const nom of ATTRIBUTS) {
    const valeur = element.getAttribute(nom);
    if (!valeur) continue;
    const connus = attributs.get(element);
    if (connus?.[nom]?.fr === valeur) continue;
    const fr = versFr(valeur);
    if (fr === null) continue;
    attributs.set(element, { ...connus, [nom]: { en: valeur, fr } });
    element.setAttribute(nom, fr);
  }
}

function texteEnAnglais(noeud: Text) {
  const paire = textes.get(noeud);
  if (!paire) return;
  if (noeud.nodeValue === paire.fr) noeud.nodeValue = paire.en;
  textes.delete(noeud);
}

function attributsEnAnglais(element: Element) {
  const connus = attributs.get(element);
  if (!connus) return;
  for (const [nom, paire] of Object.entries(connus)) {
    if (element.getAttribute(nom) === paire.fr) element.setAttribute(nom, paire.en);
  }
  attributs.delete(element);
}

function parcourir(racine: Node, surTexte: (n: Text) => void, surElement: (e: Element) => void) {
  if (racine.nodeType === Node.TEXT_NODE) {
    surTexte(racine as Text);
    return;
  }
  if (racine.nodeType !== Node.ELEMENT_NODE) return;
  surElement(racine as Element);
  const marche = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = marche.nextNode(); n; n = marche.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) surTexte(n as Text);
    else surElement(n as Element);
  }
}

/** Mounted once, in the root layout. Renders nothing: it keeps the screen in the chosen language. */
export function Langue() {
  const choisie = useLangue();

  // The choice of this tab comes back after a reload, once the page has settled.
  useEffect(() => {
    let gardee: string | null = null;
    try {
      gardee = sessionStorage.getItem(CLE);
    } catch {
      gardee = null;
    }
    if (gardee !== "fr") return;
    const minuteur = window.setTimeout(() => choisir("fr"), 1200);
    return () => window.clearTimeout(minuteur);
  }, []);

  useEffect(() => {
    document.documentElement.lang = choisie;
    if (choisie !== "fr") return;
    parcourir(document.body, texteEnFr, attributsEnFr);
    const veille = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "characterData") {
          if (m.target.nodeType === Node.TEXT_NODE) texteEnFr(m.target as Text);
        } else if (m.type === "attributes") {
          attributsEnFr(m.target as Element);
        } else {
          m.addedNodes.forEach((n) => parcourir(n, texteEnFr, attributsEnFr));
        }
      }
    });
    veille.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRIBUTS,
    });
    return () => {
      veille.disconnect();
      parcourir(document.body, texteEnAnglais, attributsEnAnglais);
    };
  }, [choisie]);

  return null;
}

/** The switch itself: EN and FR side by side, the current one on white. One 44 px target. */
export function BoutonLangue({ className }: { className?: string }) {
  const choisie = useLangue();
  return (
    <button
      type="button"
      data-langue-fixe
      onClick={() => choisir(choisie === "fr" ? "en" : "fr")}
      aria-label={
        choisie === "fr" ? "Langue : français. Passer en anglais" : "Language: English. Switch to French"
      }
      className={cn(
        "grid h-11 w-[64px] shrink-0 grid-cols-2 items-center rounded-full border border-white/30 p-[3px] text-[11px] font-semibold tracking-[0.04em] text-white/75 transition-[border-color,transform] duration-150 hover:border-white/70 active:scale-[0.96]",
        className,
      )}
    >
      {(["en", "fr"] as const).map((code) => (
        <span
          key={code}
          aria-hidden
          className={cn(
            "grid h-full place-items-center rounded-full uppercase transition-colors duration-150",
            choisie === code && "bg-white text-ink",
          )}
        >
          {code}
        </span>
      ))}
    </button>
  );
}
