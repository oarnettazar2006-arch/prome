"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Phone, PhoneOff, Play } from "lucide-react";
import type { AppelsResponse, MoteurDetail, OptionTechnicien, PropositionsResponse } from "@/lib/api/types";
import { useAppel } from "@/lib/client";
import { PIECES_PROBABLES } from "@/lib/mocks/decisions";
import { cn } from "@/lib/utils";
import { en } from "./anglais";
import { Cheminement } from "./Cheminement";
import { bilanDeLAppel, pasDeLAppel, LIBELLE_OPTION } from "./cheminement-donnees";
import { Chiffre } from "./Chiffre";
import { DecisionCard } from "./DecisionCard";
import { decisionDeLAppel } from "./decision-appel";
import type { StatutDecision } from "./decision";
import { Picto, type PictoId } from "./Embleme";
import { Vide } from "./Etats";
import { notifier } from "./notifs";
import { Ondes, Orbe } from "./Orbe";
import { Portrait } from "./Portrait";
import { QuestionAPoser } from "./QuestionAPoser";
import s from "./AppelC.module.css";

/** Calls typed in advance. They go to the same engine as a voice, word for word. */
const EXEMPLES = [
  {
    // Both voices, as a phone line gives them: the service picks up, the customer explains.
    nom: "Crêpes & Co, Nanterre",
    texte:
      "Brévane bonjour, service client, je vous écoute. Bonjour, c'est Crêpes et Co à Nanterre. Notre machine à glaçons ne fait plus de glace depuis ce matin, et on a du monde ce soir. Merci de votre appel, nous vous envoyons une équipe au plus vite.",
  },
  {
    nom: "A customer who forgets the city",
    texte: "Bonjour, c'est Crêpes et Co, notre machine à glaçons ne fait plus de glace.",
  },
];

// The pace of the simulated call: "Send" at about 6 s after the click, the full table at about 8 s.
const SONNERIE_MS = 600;
const PAR_MOT_MS = 100;
const PAR_LIGNE_MS = 250;

/** Who read the call, as the engine says it. */
const LECTEUR: Record<MoteurDetail, string> = {
  modele_local: "local AI, on the Mac",
  claude: "Claude, online",
  regles: "simple rules",
};

const STATUT_EN: Record<StatutDecision, string> = {
  en_attente: "To decide",
  acceptee: "Accepted",
  modifiee: "Edited",
  refusee: "Declined",
};

const SOURCE_PROPOSITIONS = "engine answer (POST /api/propositions), data/interventions";

/** 7 becomes "00:07". */
function chrono(sec: number): string {
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

/** Seconds since the call started. Mounted again at each call, so it starts from zero. */
function Duree() {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSec((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="tabular-nums">{chrono(sec)}</span>;
}

const motsDe = (texte: string) => texte.split(/\s+/).filter(Boolean);

// ---------- The criteria, read in the reasons of the engine ----------

type Critere = { cle: string; libelle: string; picto: PictoId; rang: number };

/** What a fragment of reason says, and what it shows in its cell. */
type Fait = { critere: Critere; detail?: React.ReactNode; texte: string };

const CRITERES: Array<{ motif: RegExp; critere: Critere }> = [
  { motif: /^(Pièce probable à bord|A en camion)/, critere: { cle: "piece", libelle: "Likely part on board", picto: "camion", rang: 0 } },
  { motif: /dépannages? terminés? sur ce type de machine/, critere: { cle: "habitude", libelle: "Call-outs on this machine type", picto: "outil", rang: 1 } },
  { motif: /^Niveau /, critere: { cle: "niveau", libelle: "Level", picto: "direction", rang: 2 } },
  { motif: /^A déjà fait une visite sur cette machine/, critere: { cle: "deja", libelle: "Has visited this machine", picto: "historique", rang: 3 } },
  { motif: /^Libre sur le créneau/, critere: { cle: "libre", libelle: "Free in the slot", picto: "planning", rang: 4 } },
  { motif: /^Aucune visite planifiée/, critere: { cle: "aucune", libelle: "No visit planned that day", picto: "planning", rang: 5 } },
  { motif: /^Même site que le client/, critere: { cle: "site", libelle: "Same site as the customer", picto: "lieu", rang: 6 } },
  { motif: /^Présent ce jour/, critere: { cle: "present", libelle: "On duty that day", picto: "contrat", rang: 7 } },
];

const NIVEAU_EN: Record<string, string> = { senior: "Senior", confirmé: "Experienced", junior: "Junior" };

/** A fact with no figure still says itself in its cell: a word, not a bare mark. */
const MOT_DU_FAIT: Record<string, string> = {
  deja: "Has been on this machine",
  libre: "Free",
  aucune: "No other visit",
  site: "Same site",
  present: "On duty",
};

/** The reasons of one option, cut on commas, each one matched to a criterion. */
function faitsDe(option: OptionTechnicien): Fait[] {
  const fragments = option.raisons.flatMap((r) => r.split(/,\s*/)).map((f) => f.trim()).filter(Boolean);
  return fragments.map((f): Fait => {
    const trouve = CRITERES.find((c) => c.motif.test(f));
    // A reason the table does not know still gets its own row, in the engine's words.
    const critere = trouve?.critere ?? { cle: f, libelle: en(f), picto: "journal" as PictoId, rang: 8 };
    let detail: React.ReactNode;
    if (critere.cle === "piece") {
      detail = en(f.split(/\s*:\s*/)[1] ?? "");
    } else if (critere.cle === "habitude") {
      const m = f.match(/(\d+) dépannages?.*en (\d+) mois/);
      if (m) {
        detail = (
          <span className="inline-flex items-baseline gap-1.5">
            <Chiffre valeur={m[1]} source={`${en(f)}, ${SOURCE_PROPOSITIONS}`} className="text-[17px]" />
            <span className="text-[12.5px] text-secondaire">in {m[2]} months</span>
          </span>
        );
      }
    } else if (critere.cle === "niveau") {
      const mot = f.replace(/^Niveau\s+/, "").toLowerCase();
      detail = NIVEAU_EN[mot] ?? en(f);
    } else {
      // A reason the table does not know has its sentence as the row label: "Yes" is enough.
      detail = MOT_DU_FAIT[critere.cle] ?? "Yes";
    }
    return { critere, detail: detail || "Yes", texte: en(f) };
  });
}

/** The one word under a first name: why this person is on the table. */
function motDe(option: OptionTechnicien): string {
  if (option.type === "niveau") {
    const niveau = faitsDe(option).find((f) => f.critere.cle === "niveau");
    if (niveau && typeof niveau.detail === "string") return niveau.detail;
  }
  return LIBELLE_OPTION[option.type];
}

/** Facts worth saying about one person of a pair: not the planning checks everyone passes. */
const CONTROLES = new Set(["site", "present", "libre", "aucune"]);
function atoutsDe(option: OptionTechnicien): Fait[] {
  return faitsDe(option).filter((f) => !CONTROLES.has(f.critere.cle));
}

// ---------- The decision table ----------

function TableDecision({
  options,
  choisie,
  onChoisir,
  fige,
}: {
  options: OptionTechnicien[];
  choisie: OptionTechnicien;
  onChoisir: (o: OptionTechnicien) => void;
  fige: boolean;
}) {
  const faits = options.map(faitsDe);
  const criteres = [
    ...new Map(faits.flat().map((f) => [f.critere.cle, f.critere])).values(),
  ].sort((x, y) => x.rang - y.rang);

  // The rows arrive one by one. Mounted again at each call (key), so it starts from zero.
  const [vues, setVues] = useState(0);
  useEffect(() => {
    if (vues >= criteres.length) return;
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setVues(calme ? criteres.length : (v) => v + 1), calme ? 0 : PAR_LIGNE_MS);
    return () => clearTimeout(t);
  }, [vues, criteres.length]);

  const colonnes = { "--n": options.length } as CSSProperties;
  const grille =
    "grid grid-cols-[repeat(var(--n),minmax(0,1fr))] md:grid-cols-[minmax(10rem,16rem)_repeat(var(--n),minmax(0,1fr))]";

  return (
    <div role="table" aria-label="Who to send, compared" style={colonnes} className="flex min-w-0 flex-col">
      {/* The people: one column each. The advised one carries an ember rule. */}
      <div role="row" className={grille}>
        <span role="columnheader" className="hidden self-end md:block">
          <span className="etiquette text-secondaire">Why each one</span>
        </span>
        {options.map((o) => {
          const { prenom, matricule } = o.techniciens[0];
          const actif = o === choisie;
          return (
            <span key={matricule} role="columnheader" className="flex">
              <button
                type="button"
                aria-pressed={actif}
                disabled={fige}
                onClick={() => onChoisir(o)}
                className={cn(
                  "flex w-full min-w-0 flex-col items-start gap-1.5 border-t-[3px] px-2 pt-2.5 pb-3 text-left transition-colors duration-200 md:px-4",
                  o.conseille ? "border-vermilion" : "border-transparent",
                  actif ? "bg-papier" : "hover:bg-papier/60",
                  fige && !actif && "opacity-50",
                )}
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <Portrait prenom={prenom} className="text-[44px] md:text-[56px]" />
                  {o.conseille ? (
                    <span className="etiquette text-vermilion-texte">Advised</span>
                  ) : null}
                </span>
                <span className="text-[17px] leading-tight font-semibold md:text-[21px]">{prenom}</span>
                <span className="text-[12.5px] leading-tight text-secondaire md:text-[14px]">{motDe(o)}</span>
              </button>
            </span>
          );
        })}
      </div>

      {/* One row per criterion the engine gave for at least one of them. */}
      {criteres.slice(0, vues).map((c) => (
        <div key={c.cle} role="row" className={cn(grille, s.ligne, "border-t border-trait")}>
          <span
            role="rowheader"
            className="col-span-full flex items-center gap-2 pt-2 text-[13px] text-secondaire md:col-span-1 md:py-2 md:text-[14px] md:text-texte"
          >
            <Picto id={c.picto} className="size-[20px] shrink-0" />
            {c.libelle}
          </span>
          {options.map((o, i) => {
            const fait = faits[i].find((f) => f.critere.cle === c.cle);
            return (
              <span
                key={o.techniciens[0].matricule}
                role="cell"
                title={fait ? fait.texte : "Not stated by the engine"}
                className={cn(
                  "flex min-h-10 min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 px-2 py-1.5 md:px-4",
                  o === choisie && "bg-papier",
                )}
              >
                {fait ? (
                  <>
                    <span aria-hidden className="block h-[3px] w-6 shrink-0 bg-ink" />
                    <span className="sr-only">Yes. </span>
                    {fait.detail ? (
                      <span className="min-w-0 text-[13px] leading-snug font-medium md:text-[14px]">{fait.detail}</span>
                    ) : null}
                  </>
                ) : (
                  <span className="text-[12.5px] leading-snug text-secondaire md:text-[13px]">Not stated</span>
                )}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ---------- The pair: a mentor and a second, on a repeated breakdown ----------

function Personne({
  role,
  options,
  choisie,
  autre,
  onChoisir,
}: {
  role: string;
  options: OptionTechnicien[];
  choisie: OptionTechnicien;
  autre: OptionTechnicien;
  onChoisir: (o: OptionTechnicien) => void;
}) {
  const atouts = atoutsDe(choisie);
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="etiquette text-secondaire">{role}</span>
      <div role="radiogroup" aria-label={role} className="flex gap-1">
        {options.map((o) => {
          const { prenom, matricule } = o.techniciens[0];
          const actif = o === choisie;
          return (
            <button
              key={matricule}
              type="button"
              role="radio"
              aria-checked={actif}
              aria-label={prenom}
              disabled={o === autre}
              onClick={() => onChoisir(o)}
              className={cn(
                "grid size-11 place-items-center rounded-full transition-opacity duration-150 disabled:opacity-25",
                actif ? "ring-2 ring-ink ring-offset-2" : "opacity-60 hover:opacity-100",
              )}
            >
              <Portrait prenom={prenom} className="text-[36px]" />
            </button>
          );
        })}
      </div>
      <p className="text-[15px] font-semibold">{choisie.techniciens[0].prenom}</p>
      <ul className="flex flex-col gap-0.5">
        {atouts.map((f) => (
          <li key={f.critere.cle} className="flex items-start gap-1.5 text-[12.5px] leading-snug text-secondaire">
            <Picto id={f.critere.picto} className="mt-px size-[15px] shrink-0" />
            {f.texte}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- The one-line form, in the band ----------

function Fiche({ appel, revele }: { appel: AppelsResponse | null; revele: number }) {
  const f = appel?.fiche;
  const cases: Array<{ picto: PictoId; nom: string; valeur: React.ReactNode | null }> = [
    { picto: "lieu", nom: "Customer", valeur: f?.client ? `${f.client.nom}, ${f.client.ville}` : null },
    { picto: "froid", nom: "Machine", valeur: f?.machine ? `${en(f.machine.type)} ${f.machine.marque}` : null },
    { picto: "alerte", nom: "Breakdown", valeur: f?.symptome ? en(f.symptome) : null },
    {
      picto: "historique",
      nom: "Severity",
      valeur:
        appel && f?.symptome ? (
          <span
            title={`${appel.gravite.raisons.map(en).join(". ")}. Source: severity rules of the repair procedure (POST /api/appels)`}
          >
            <span className="text-vermilion-texte">{appel.gravite.niveau}</span>
            <span className="font-normal text-secondaire"> · {en(appel.gravite.raisons[0])}</span>
          </span>
        ) : null,
    },
  ];
  return (
    <dl className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
      {cases.map((c, i) => {
        const visible = i < revele && c.valeur !== null;
        return (
          <div key={c.nom} className="flex min-h-7 min-w-0 items-center gap-2">
            <Picto id={c.picto} className={cn("size-[20px] shrink-0", !visible && "opacity-35")} />
            <dt className="sr-only">{c.nom}</dt>
            <dd
              key={visible ? "plein" : "vide"}
              className={cn("min-w-0 text-[14px] leading-tight", visible ? "entre font-semibold" : "text-secondaire")}
            >
              {visible ? c.valeur : c.nom}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

// ---------- The screen ----------

type Sim = { exemple: number; phase: "sonne" | "parle" | "fini"; mots: number };

/**
 * Proposal C of the call screen, "decision table". The call is a thin band on top:
 * the orb, the clock, the customer's words, then the form in one line. The rest of
 * the screen serves the decision: three technicians side by side, one row per
 * criterion read in the engine's reasons. One button sends the selected one.
 * Same engine, same calls and same notifications as AppelScene.
 */
export function AppelC() {
  const a = useAppel();
  const { etat, appel, propositions, texte, erreur, envoyerTexte, recommencer } = a;
  const [numero, setNumero] = useState(0);
  const [statut, setStatut] = useState<StatutDecision>("en_attente");
  const [choix, setChoix] = useState<OptionTechnicien | null>(null);
  const [binome, setBinome] = useState(false);
  const [mentor, setMentor] = useState<OptionTechnicien | null>(null);
  const [second, setSecond] = useState<OptionTechnicien | null>(null);
  const [detail, setDetail] = useState<null | "chemin" | "decision">(null);
  const [sim, setSim] = useState<Sim | null>(null);
  const detailId = useId();

  function commencer(action: () => void) {
    setNumero((n) => n + 1);
    setStatut("en_attente");
    setChoix(null);
    setBinome(false);
    setMentor(null);
    setSecond(null);
    setDetail(null);
    setSim(null);
    action();
  }

  function jouer(i: number) {
    commencer(recommencer);
    setSim({ exemple: i, phase: "sonne", mots: 0 });
  }

  // The simulated call: it rings, picks up by itself, then the words of the call arrive one by one.
  // The sentence leaves for the engine at pick up: the form fills from its real answer.
  useEffect(() => {
    if (!sim || sim.phase === "fini") return;
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const total = motsDe(EXEMPLES[sim.exemple].texte).length;
    if (sim.phase === "sonne") {
      const t = setTimeout(() => {
        envoyerTexte(EXEMPLES[sim.exemple].texte);
        setSim({ ...sim, phase: calme ? "fini" : "parle", mots: calme ? total : 0 });
      }, calme ? 0 : SONNERIE_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(
      () => setSim(sim.mots + 1 >= total ? { ...sim, mots: total, phase: "fini" } : { ...sim, mots: sim.mots + 1 }),
      PAR_MOT_MS,
    );
    return () => clearTimeout(t);
  }, [sim, envoyerTexte]);

  // What an older breakdown taught PROME has just helped on this one: say it,
  // once the simulated customer has finished talking.
  const enSimulation = sim !== null && sim.phase !== "fini";
  useEffect(() => {
    const lecon = propositions?.leconsAppliquees.find((l) => l.appliquee);
    if (!lecon || enSimulation) return;
    notifier({
      id: `lecon-${lecon.id}`,
      ton: "appris",
      titre: "A lesson helped on this call",
      texte: en(lecon.texte),
      detail:
        lecon.id === PIECES_PROBABLES.lecon
          ? `Part fitted among the 3 likely parts: ${PIECES_PROBABLES.sans.replace(/\s/g, "")} before, ${PIECES_PROBABLES.avec.replace(/\s/g, "")} since. PROME found it alone.`
          : undefined,
    });
  }, [propositions, enSimulation]);

  const sonne = sim?.phase === "sonne";
  const simParle = sim?.phase === "parle";
  const simEnCours = sonne || simParle;
  const ecoute = etat === "ecoute";
  const calcul = etat === "calcul";
  const enDirect = ecoute || calcul || simEnCours;
  const fini = !enDirect && appel !== null;

  const motsSim = sim ? motsDe(EXEMPLES[sim.exemple].texte) : [];
  const mots = sim ? motsSim.slice(0, sim.mots) : motsDe(texte);
  const niveau = ecoute || simParle ? 0.35 + ((mots.length * 37) % 50) / 100 : 0;
  const etatOrbe = ecoute || simParle ? "ecoute" : calcul ? "analyse" : "repos";
  // During the simulation the form fills with the words: customer, machine, breakdown, then severity.
  const part = sim && sim.phase !== "fini" ? sim.mots / Math.max(1, motsSim.length) : 1;
  const revele = sim?.phase === "sonne" ? 0 : part >= 1 ? 4 : part >= 0.8 ? 3 : part >= 0.6 ? 2 : part >= 0.35 ? 1 : 0;

  const question = appel?.questionsAPoser[0];
  const options = propositions?.options ?? [];
  const recurrence = propositions?.recurrence ?? null;
  const pairePossible = recurrence !== null && options.length >= 2;
  const mentorPar = mentor ?? options.find((o) => o.type === "habitude") ?? options[1];
  const secondPar =
    second ?? options.find((o) => o.type === "niveau" && o !== mentorPar) ?? options.find((o) => o !== mentorPar);
  const enBinome = binome && pairePossible && mentorPar !== undefined && secondPar !== undefined;
  const option = enBinome ? mentorPar : (choix ?? options.find((o) => o.conseille) ?? options[0]);
  const decision = fini && propositions && appel ? decisionDeLAppel(appel, propositions, option) : null;
  const decide = statut !== "en_attente";

  function decider(suivant: StatutDecision) {
    setStatut(suivant);
    if (suivant === "acceptee" && option) void a.choisirTechnicien(option);
  }

  const prenom = option?.techniciens[0].prenom ?? "";
  const libelleEnvoi = enBinome
    ? `Send ${mentorPar.techniciens[0].prenom} with ${secondPar.techniciens[0].prenom}`
    : `Send ${prenom}`;

  return (
    <div className="flex flex-1 flex-col lg:min-h-0">
      {/* ---------- The call, as a thin band ---------- */}
      <section aria-label="The call" className="flex flex-col gap-2 border-b border-trait px-5 py-3 md:px-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Orbe etat={etatOrbe} niveau={niveau} className={cn("text-[40px]", sonne && s.sonne)} />
          <p role="status" className="etiquette flex min-w-[9.5rem] items-center gap-2">
            {sonne ? (
              <span className="text-vermilion-texte">Incoming call</span>
            ) : ecoute || simParle ? (
              <span className="text-vermilion-texte">PROME is listening</span>
            ) : calcul ? (
              <span className="text-vermilion-texte">PROME is choosing</span>
            ) : decision ? (
              <span className={statut === "en_attente" ? "text-vermilion-texte" : "text-texte"}>
                {STATUT_EN[statut]}
              </span>
            ) : fini ? (
              <span className="text-vermilion-texte">{question ? "One question to ask" : "Call understood"}</span>
            ) : (
              <span className="text-secondaire">Waiting for a call</span>
            )}
            {enDirect ? (
              <span className="font-medium text-secondaire">
                <Duree key={numero} />
              </span>
            ) : null}
          </p>

          {/* The words of the call, as heard: never translated. */}
          <p aria-live="polite" className="flex min-w-0 flex-1 basis-[18rem] items-center gap-2 text-[14.5px] leading-snug">
            {mots.length > 0 ? (
              <>
                <Ondes actif={ecoute || simParle} niveau={niveau} className="shrink-0 text-[14px] text-vermilion" />
                <span lang="fr" className={cn("min-w-0", fini ? "line-clamp-1 text-secondaire" : "line-clamp-6 md:line-clamp-3")}>
                  «&nbsp;
                  {mots.map((m, i) => (
                    <span key={i} className={ecoute || simParle ? "mot" : undefined}>
                      {m}{" "}
                    </span>
                  ))}
                  »
                </span>
              </>
            ) : sonne ? (
              <span className="text-secondaire">Ringing. PROME picks up by itself.</span>
            ) : null}
          </p>

          {/* One way in at a time: the example calls first, the microphone after. */}
          <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
            {!enDirect ? (
              <>
                <button
                  type="button"
                  onClick={() => jouer(0)}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold transition-transform duration-150 active:scale-[0.97]",
                    // Once a decision is on screen, the send button is the only big one.
                    appel || erreur
                      ? "px-3 text-[14px] font-medium underline decoration-trait decoration-1 underline-offset-[6px]"
                      : "rounded-xl bg-ink px-4 text-frost",
                  )}
                >
                  <Play aria-hidden className="size-4" />
                  {appel || erreur ? "Play the call again" : "Play an example call"}
                </button>
                <button
                  type="button"
                  onClick={() => jouer(1)}
                  className="inline-flex min-h-11 items-center px-3 text-[14px] font-medium underline decoration-trait decoration-1 underline-offset-[6px] hover:decoration-texte"
                >
                  {EXEMPLES[1].nom}
                </button>
              </>
            ) : null}
            {!simEnCours ? (
              <button
                type="button"
                onClick={ecoute ? a.raccrocher : () => commencer(a.decrocher)}
                disabled={calcul}
                className="inline-flex min-h-11 items-center gap-2 px-3 text-[14px] font-medium text-secondaire disabled:opacity-40"
              >
                {ecoute ? <PhoneOff aria-hidden className="size-4" /> : <Phone aria-hidden className="size-4" />}
                {ecoute ? "Hang up" : "Pick up (microphone)"}
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <Fiche appel={appel} revele={revele} />
          {appel ? (
            <div className="flex flex-wrap items-center gap-x-1">
              {recurrence && fini ? (
                <span
                  title={`${en(recurrence.motif)}. Source: engine answer (POST /api/propositions)`}
                  className="mr-3 inline-flex items-center gap-1.5 text-[13px] font-semibold whitespace-nowrap text-vermilion-texte"
                >
                  <Picto id="historique" className="size-[18px]" />
                  Repeated breakdown
                </span>
              ) : null}
              <button
                type="button"
                aria-expanded={detail === "chemin"}
                aria-controls={detailId}
                onClick={() => setDetail((d) => (d === "chemin" ? null : "chemin"))}
                className="inline-flex min-h-11 items-center gap-1.5 px-2 text-[13.5px] font-semibold whitespace-nowrap"
              >
                <Picto id="journal" className="size-[18px]" />
                How PROME reasoned
                <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-300", detail === "chemin" && "rotate-180")} />
              </button>
            </div>
          ) : null}
        </div>
        {/* Where the voice goes, and who read the call: small, but always said. */}
        {a.ecoute || a.moteurDetail || a.arretMessage ? (
          <p className="flex flex-wrap gap-x-4 gap-y-0.5 text-[12px] leading-snug text-secondaire">
            {a.ecoute === "navigateur" ? (
              <span>The voice goes through the browser&apos;s service (Google in Chrome).</span>
            ) : a.ecoute === "mac" ? (
              <span>The voice is written by the team&apos;s Mac. It goes nowhere else.</span>
            ) : null}
            {a.moteurDetail ? <span>Call read by: {LECTEUR[a.moteurDetail]}</span> : null}
            {a.arretMessage ? <span role="status">{en(a.arretMessage)}</span> : null}
          </p>
        ) : null}
        {erreur ? (
          <p role="alert" className="border-l-[3px] border-reject pl-3 text-[14px] leading-snug">
            {en(erreur.message)}
          </p>
        ) : null}
      </section>

      {/* ---------- The decision ---------- */}
      <div
        className={cn(
          "grid flex-1 lg:min-h-0 lg:grid-rows-[minmax(0,1fr)]",
          detail ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]" : "lg:grid-cols-1",
        )}
      >
        <section aria-label="Decision" className="flex min-w-0 flex-col lg:min-h-0">
          <div className="flex min-h-0 flex-1 flex-col px-5 pt-3 md:px-8 lg:overflow-y-auto">
            {decision && option ? (
              <>
                <h2 className="titre mb-1 text-[22px]">Who to send</h2>
                <TableDecision
                  key={numero}
                  options={options}
                  choisie={option}
                  onChoisir={(o) => {
                    setBinome(false);
                    setChoix(o);
                  }}
                  fige={decide}
                />
              </>
            ) : fini && question ? (
              <div className="flex flex-col gap-4 py-4">
                <QuestionAPoser
                  question={question}
                  onRepondre={(reponse) =>
                    // The engine reads French: the answer joins the call as a sentence of its own.
                    commencer(() => envoyerTexte(`${texte.replace(/[\s.]+$/, "")}. Réponse : ${reponse}`))
                  }
                />
              </div>
            ) : fini ? (
              <Vide
                titre="Nobody to suggest"
                detail={en(propositions?.raison) || "The proposals did not arrive. The form stays in the band above."}
              />
            ) : ecoute && question ? (
              // The customer is still on the line: ask now, the answer will be heard.
              <div className="py-4">
                <QuestionAPoser question={question} />
              </div>
            ) : enDirect ? (
              <div className="flex flex-1 flex-col items-start justify-center gap-2 py-8">
                <p className="titre text-[28px] text-secondaire">{sonne ? "Picking up" : "Filling the form"}</p>
                <p className="max-w-[44ch] text-[15px] leading-snug text-secondaire">
                  Three technicians will appear here, side by side, with the reasons of the engine.
                </p>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-start justify-center gap-3 py-8">
                <p className="titre text-[34px]">The decision table</p>
                <p className="max-w-[48ch] text-[15px] leading-snug text-secondaire">
                  Play an example call. PROME fills the form while the customer speaks, then compares three
                  technicians here, one row per reason.
                </p>
                <button
                  type="button"
                  onClick={() => jouer(0)}
                  className="mt-2 inline-flex min-h-12 items-center gap-2.5 rounded-xl bg-ink px-5 text-[16px] font-semibold text-frost transition-transform duration-150 active:scale-[0.97]"
                >
                  <Play aria-hidden className="size-[18px]" />
                  Play: {EXEMPLES[0].nom}
                </button>
              </div>
            )}
          </div>

          {/* ---------- Send, and the pair ---------- */}
          {decision && option ? (
            <div className="entre grid gap-x-10 gap-y-4 border-t border-trait px-5 py-3 md:px-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <button
                    type="button"
                    onClick={() => decider("acceptee")}
                    disabled={decide}
                    className="inline-flex min-h-14 items-center gap-3 rounded-xl bg-ink pr-5 pl-6 text-[18px] font-semibold text-frost transition-transform duration-150 active:scale-[0.97] disabled:opacity-50"
                  >
                    {libelleEnvoi}
                    <ArrowRight aria-hidden className="size-5" />
                  </button>
                  {!decide ? (
                    <>
                      <button
                        type="button"
                        onClick={() => decider("refusee")}
                        className="inline-flex min-h-11 items-center px-3 text-[14px] font-medium text-secondaire underline decoration-trait decoration-1 underline-offset-[6px]"
                      >
                        Decline
                      </button>
                      {/* The engine compares three people at most. Anyone else: the planner writes the name. */}
                      <button
                        type="button"
                        onClick={() => setDetail("decision")}
                        className="inline-flex min-h-11 items-center px-3 text-[14px] font-medium text-secondaire underline decoration-trait decoration-1 underline-offset-[6px]"
                      >
                        Send someone else
                      </button>
                      <button
                        type="button"
                        aria-expanded={detail === "decision"}
                        aria-controls={detailId}
                        onClick={() => setDetail((d) => (d === "decision" ? null : "decision"))}
                        className="inline-flex min-h-11 items-center px-3 text-[14px] font-medium text-secondaire underline decoration-trait decoration-1 underline-offset-[6px]"
                      >
                        Edit or see details
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => commencer(recommencer)}
                      className="inline-flex min-h-11 items-center px-3 text-[14px] font-medium text-secondaire underline decoration-trait decoration-1 underline-offset-[6px]"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div role="status" className="text-[14px] leading-snug">
                  {statut === "acceptee" ? (
                    a.dossierEnCours ? (
                      <span className="text-secondaire">The file is being prepared.</span>
                    ) : a.dossier ? (
                      <span>The file is on {a.dossier.technicien?.prenom ?? prenom}&apos;s phone.</span>
                    ) : a.erreurDossier ? (
                      <span className="text-secondaire">{en(a.erreurDossier.message)}</span>
                    ) : null
                  ) : statut === "refusee" ? (
                    <span className="text-secondaire">Declined. Nobody is sent.</span>
                  ) : statut === "modifiee" ? (
                    <span className="text-secondaire">Edited. Your reason is noted for this call.</span>
                  ) : (
                    <span className="text-secondaire">
                      {option.conseille && !enBinome ? "PROME advises " : "You pick "}
                      {enBinome ? mentorPar.techniciens[0].prenom : prenom}. Pick another column to change.
                    </span>
                  )}
                  {statut === "acceptee" && a.lien ? (
                    <Link href={a.lien} className="ml-3 inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-[6px]">
                      Open {prenom}&apos;s page
                      <ArrowRight aria-hidden className="size-4" />
                    </Link>
                  ) : null}
                </div>
              </div>

              {pairePossible && mentorPar && secondPar && recurrence ? (
                <div className="flex flex-col gap-2 xl:border-l xl:border-trait xl:pl-8">
                  <button
                    type="button"
                    aria-pressed={binome}
                    disabled={decide}
                    onClick={() => setBinome((b) => !b)}
                    className="inline-flex min-h-11 items-center gap-2.5 self-start text-[15px] font-semibold"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-5 place-items-center rounded-[4px] border-[1.5px] border-ink",
                        binome && "bg-ink",
                      )}
                    >
                      {binome ? <span className="block h-[2px] w-2.5 bg-frost" /> : null}
                    </span>
                    Send a pair: a mentor and a second
                  </button>
                  <p className="text-[12.5px] leading-snug text-secondaire">
                    House rule: a repeated breakdown is a good case to learn on. {en(recurrence.motif)}.
                  </p>
                  {binome ? (
                    <div className="entre flex flex-col gap-2">
                      <div className="grid grid-cols-2 gap-6">
                        <Personne
                          role="Mentor"
                          options={options}
                          choisie={mentorPar}
                          autre={secondPar}
                          onChoisir={setMentor}
                        />
                        <Personne
                          role="Second, learns this case"
                          options={options}
                          choisie={secondPar}
                          autre={mentorPar}
                          onChoisir={setSecond}
                        />
                      </div>
                      <p className="text-[12.5px] leading-snug text-secondaire">
                        The pair is noted on this screen. The engine records the first technician.
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        {/* ---------- The detail, on a click only ---------- */}
        <aside
          id={detailId}
          aria-label="Details"
          hidden={!detail}
          className="border-t border-trait px-5 py-4 md:px-8 lg:min-h-0 lg:overflow-y-auto lg:border-t-0 lg:border-l lg:px-6"
        >
          {detail === "chemin" ? (
            <Cheminement
              pas={pasDeLAppel(appel, propositions as PropositionsResponse | null)}
              enCours={enDirect}
              bilan={
                fini && appel
                  ? [
                      bilanDeLAppel(appel, propositions),
                      a.dureeMs !== null ? `Answer shown in ${a.dureeMs < 100 ? "less than 0.1" : (a.dureeMs / 1000).toFixed(1)}\u00a0s, network included.` : null,
                    ]
                      .filter(Boolean)
                      .join(" ")
                  : undefined
              }
            />
          ) : null}
          {detail === "decision" && decision ? (
            <DecisionCard key={numero} compact decision={decision} onDecide={decider} />
          ) : null}
        </aside>
      </div>
    </div>
  );
}
