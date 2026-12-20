"use client";

import { useEffect, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { APPEL } from "./fr/appel";
import { CAPOT } from "./fr/capot";
import { DIRECTION_FR } from "./fr/direction";
import { EQUIPE } from "./fr/equipe";
import { JOURNAL } from "./fr/journal";
import { SOCLE } from "./fr/socle";
import { TECHNICIEN } from "./fr/technicien";
import { TOURNEE } from "./fr/tournee";
import type { Lexique } from "./fr/types";
import { ATTENTE, CLE_LANGUE, LANGUE_PAR_DEFAUT, ORIGINES, propre, type Langue } from "./langue-memoire";
import { TITRES } from "./titres";

/**
 * The FR/EN switch.
 * The interface is written in English, and French is what every visitor gets first.
 * In FR, this file reads each text on screen and shows its French wording instead:
 * the engine's own French sentence when the text came from the engine (`ORIGINES`),
 * else the wording of the lexicons in `fr/`. A text it does not know stays in English.
 * In EN it only puts the tab title in English.
 */

/** The choice kept by this tab, else the default. On the server: always the default. */
function choixDeLOnglet(): Langue {
  if (typeof window === "undefined") return LANGUE_PAR_DEFAUT;
  try {
    const garde = sessionStorage.getItem(CLE_LANGUE);
    return garde === "en" || garde === "fr" ? garde : LANGUE_PAR_DEFAUT;
  } catch {
    return LANGUE_PAR_DEFAUT;
  }
}

let langue: Langue = choixDeLOnglet();
const abonnes = new Set<() => void>();

function choisir(suivante: Langue) {
  if (suivante === langue) return;
  langue = suivante;
  try {
    sessionStorage.setItem(CLE_LANGUE, suivante);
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
    () => LANGUE_PAR_DEFAUT,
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
  ["/equipe", preparer(EQUIPE)],
  ["/tournee", preparer(TOURNEE)],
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

/** The wording of one whole text: the engine's own, a lexicon's, or a pattern's. Figures are left as they are. */
function connu(texte: string): string | undefined {
  const entier = ORIGINES.get(texte) ?? exactFr(texte);
  if (entier !== undefined) return entier;
  for (const [motif, vers] of motifsFr()) {
    motif.lastIndex = 0;
    const trouve = motif.test(texte);
    motif.lastIndex = 0;
    if (!trouve) continue;
    return texte.replace(motif, (...groupes: unknown[]) =>
      vers.replace(/\$(\d)/g, (_m, i: string) => unMorceau(String(groupes[Number(i)] ?? ""))),
    );
  }
  return undefined;
}

/** The variable part of a pattern can be a text of its own: a machine, a sentence, a source. */
function unMorceau(texte: string): string {
  const cle = propre(texte);
  return connu(cle) ?? parPhrases(cle) ?? texte;
}

/**
 * Several sentences that a screen put side by side: "Senior level. Same site as the customer."
 * Each one is known alone, with its full stop or without. One that is not known stays as it is.
 */
function parPhrases(texte: string): string | undefined {
  const phrases = texte.split(". ");
  if (phrases.length === 1 && !texte.endsWith(".")) return undefined;
  let change = false;
  const rendues = phrases.map((phrase, i) => {
    const finie = i < phrases.length - 1 || phrase.endsWith(".");
    const nue = finie && phrase.endsWith(".") ? phrase.slice(0, -1) : phrase;
    const avecPoint = finie ? connu(`${nue}.`) : undefined;
    const francais = avecPoint ?? connu(nue);
    if (francais !== undefined) change = true;
    return avecPoint ?? `${francais ?? nue}${finie ? "." : ""}`;
  });
  return change ? rendues.join(" ") : undefined;
}

/** The French wording of one text, or null when there is nothing to change. */
function versFr(brut: string): string | null {
  const texte = propre(brut);
  if (!texte) return null;
  const francais = ORIGINES.get(texte) ?? chiffresFr(connu(texte) ?? parPhrases(texte) ?? texte);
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

/**
 * True when React has taken over every text on screen. A block sent after the rest of the
 * page is taken over after it, and much later on a slow phone. React leaves a mark on each
 * element it holds. Should a new version rename that mark, the body has none: nothing to wait for.
 */
function toutRepris(): boolean {
  const marque = Object.keys(document.body).find((cle) => cle.startsWith("__reactFiber$"));
  if (!marque) return true;
  const marche = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = marche.nextNode(); n; n = marche.nextNode()) {
    const element = n.parentElement;
    if (element && !(marque in element) && n.nodeValue?.trim() && !element.closest("script,style,noscript")) return false;
  }
  return true;
}

let pagePrete = false;
/** Past this wait (ms), the French comes first: React draws the late block again by itself. */
const PATIENCE = 2000;

/**
 * Runs `suite` once the whole page has been received and React has taken it over.
 * A text changed earlier would not be the one React expects, and React would draw its block again.
 * Gives back what cancels the wait.
 */
function quandPagePrete(suite: () => void): () => void {
  if (pagePrete) {
    suite();
    return () => {};
  }
  let repos = 0;
  const auRepos = typeof window.requestIdleCallback === "function";
  const partir = () => {
    const limite = performance.now() + PATIENCE;
    const attendre = () => {
      repos = auRepos ? window.requestIdleCallback(essayer, { timeout: 200 }) : window.setTimeout(essayer, 60);
    };
    const essayer = () => {
      if (!toutRepris() && performance.now() < limite) return attendre();
      pagePrete = true;
      suite();
    };
    attendre();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", partir, { once: true });
  else partir();
  return () => {
    document.removeEventListener("DOMContentLoaded", partir);
    if (auRepos) window.cancelIdleCallback(repos);
    else window.clearTimeout(repos);
  };
}

/** Puts the screen in French and keeps it there. Gives back what returns to English. */
function tenirEnFr(): () => void {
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
}

/** The tab title comes in French from the server: in EN it is swapped, on each screen. */
function tenirTitreEnAnglais(): () => void {
  const poser = (de: Langue, vers: Langue) => {
    const titre = Object.values(TITRES).find((t) => t[de] === document.title);
    if (titre) document.title = titre[vers];
  };
  poser("fr", "en");
  const veille = new MutationObserver(() => poser("fr", "en"));
  veille.observe(document.head, { subtree: true, childList: true, characterData: true });
  return () => {
    veille.disconnect();
    poser("en", "fr");
  };
}

/** Mounted once, in the root layout. Renders nothing: it keeps the screen in the chosen language. */
export function Langue() {
  const choisie = useLangue();

  useEffect(() => {
    // While React takes the page over, `choisie` is still the default: the tab may have kept another one.
    if (choisie !== langue) return;
    document.documentElement.lang = choisie;
    if (choisie === "en") return tenirTitreEnAnglais();
    let lacher = () => {};
    const annuler = quandPagePrete(() => {
      lacher = tenirEnFr();
      document.documentElement.removeAttribute(ATTENTE);
    });
    return () => {
      annuler();
      lacher();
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
