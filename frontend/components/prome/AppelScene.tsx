"use client";

import { useEffect, useId, useState, type CSSProperties, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Phone, PhoneOff } from "lucide-react";
import type { AppelsResponse, MoteurDetail, OptionTechnicien } from "@/lib/api/types";
import { useAppel } from "@/lib/client";
import { appelExemple } from "@/lib/mocks/appels";
import { PIECES_PROBABLES } from "@/lib/mocks/decisions";
import { cn } from "@/lib/utils";
import { ChoixTechnicien } from "./ChoixTechnicien";
import { Cheminement } from "./Cheminement";
import { bilanDeLAppel, pasDeLAppel } from "./cheminement-donnees";
import { DecisionCard } from "./DecisionCard";
import { decisionDeLAppel } from "./decision-appel";
import { LIBELLE_STATUT, type StatutDecision } from "./decision";
import { jourFr } from "./depuis-api";
import { Vide } from "./Etats";
import { notifier } from "./notifs";
import { Ondes, Orbe } from "./Orbe";
import { PiecesProbables } from "./PiecesProbables";
import { QuestionAPoser } from "./QuestionAPoser";

/** Calls typed in advance. They go to the same engine as a voice, word for word. */
const EXEMPLES = [
  { nom: "Crêpes & Co, Nanterre", texte: appelExemple.transcription },
  {
    nom: "Un client qui oublie sa ville",
    texte: "Bonjour, c'est Crêpes et Co, notre machine à glaçons ne fait plus de glace.",
  },
];

const LECTEUR: Record<MoteurDetail, string> = {
  modele_local: "IA locale, sur le Mac",
  claude: "Claude, en ligne",
  regles: "règles simples",
};

/** The call row takes the colour of what the human decided. */
const TON_STATUT: Record<StatutDecision, { onglet: string; mot: string }> = {
  en_attente: { onglet: "border-vermilion", mot: "text-vermilion-texte" },
  acceptee: { onglet: "border-keep", mot: "text-keep-texte" },
  modifiee: { onglet: "border-edit", mot: "text-edit-texte" },
  refusee: { onglet: "border-reject", mot: "text-reject-texte" },
};

const secondes = (ms: number) =>
  ms < 100 ? "moins de 0,1\u00a0s" : `${(ms / 1000).toFixed(1).replace(".", ",")}\u00a0s`;

/** 7 becomes "00:07". */
function chrono(s: number): string {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Seconds since the microphone opened. Mounted again at each call, so it starts from zero. */
function Duree() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setS((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="tabular-nums">{chrono(s)}</span>;
}

/** The form filling up while the client talks. An empty cell stays empty: PROME never guesses. */
function FicheVivante({ appel }: { appel: AppelsResponse | null }) {
  const { client, machine, symptome } = appel?.fiche ?? { client: null, machine: null, symptome: null };
  const lignes: Array<[string, string | null]> = [
    ["Client", client && `${client.nom}, ${client.ville}`],
    ["Machine", machine && `${machine.type} ${machine.marque}`],
    ["Panne", symptome],
    ["Gravité", appel && symptome ? `${appel.gravite.niveau} · ${appel.gravite.raisons.join(", ")}` : null],
  ];
  return (
    <dl className="flex w-full max-w-[36rem] flex-col">
      {lignes.map(([nom, valeur]) => (
        <div key={nom} className="flex min-h-12 items-baseline gap-4 border-t border-trait py-2.5">
          <dt className="etiquette w-20 shrink-0 text-secondaire">{nom}</dt>
          <dd
            key={valeur ?? "vide"}
            className={cn("text-[17px] leading-snug", valeur ? "entre font-semibold" : "text-secondaire")}
          >
            {valeur ?? "en attente"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Customer service and planning. The live call on the left. In the middle the orb
 * and the form while PROME listens, then the question or the decision. On the
 * right, its line of reasoning. Everything comes from the engine, nothing is replayed.
 */
export function AppelScene() {
  const a = useAppel();
  const { etat, appel, propositions, texte, erreur } = a;
  // One number per call: the card and the pieces start afresh with it.
  const [numero, setNumero] = useState(0);
  const [statut, setStatut] = useState<StatutDecision>("en_attente");
  const [choix, setChoix] = useState<OptionTechnicien | null>(null);
  const champId = useId();

  function commencer(action: () => void) {
    setNumero((n) => n + 1);
    setStatut("en_attente");
    setChoix(null);
    action();
  }

  // What an older breakdown taught PROME has just helped on this one: say it.
  useEffect(() => {
    const lecon = propositions?.leconsAppliquees.find((l) => l.appliquee);
    if (!lecon) return;
    notifier({
      id: `lecon-${lecon.id}`,
      ton: "appris",
      titre: "Une leçon a servi sur cet appel",
      texte: lecon.texte,
      detail:
        lecon.id === PIECES_PROBABLES.lecon
          ? `Pièce posée parmi les 3 probables : ${PIECES_PROBABLES.sans} avant, ${PIECES_PROBABLES.avec} depuis. PROME l'a trouvée seul.`
          : undefined,
    });
  }, [propositions]);

  const ecoute = etat === "ecoute";
  const calcul = etat === "calcul";
  const enDirect = ecoute || calcul;
  const fini = !enDirect && appel !== null;

  const mots = texte.split(/\s+/).filter(Boolean);
  // The engine gives no loudness: the orb moves each time new words arrive.
  const niveau = ecoute ? 0.35 + ((mots.length * 37) % 50) / 100 : 0;
  const etatOrbe = ecoute ? "ecoute" : calcul ? "analyse" : "repos";

  const fiche = appel?.fiche ?? null;
  const client = fiche?.client ?? null;
  const panne = [fiche?.machine && `${fiche.machine.type} ${fiche.machine.marque}`, fiche?.symptome]
    .filter(Boolean)
    .join(", ");
  const question = appel?.questionsAPoser[0];
  const options = propositions?.options ?? [];
  const option = choix ?? options.find((o) => o.conseille) ?? options[0];
  const decision = fini && propositions ? decisionDeLAppel(appel, propositions, option) : null;
  const semblables = propositions?.pannesSemblables ?? [];

  function ecrire(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const ecrit = String(new FormData(e.currentTarget).get("appel") ?? "").trim();
    if (ecrit !== "") commencer(() => a.envoyerTexte(ecrit));
  }

  function decider(suivant: StatutDecision) {
    setStatut(suivant);
    if (suivant === "acceptee" && option) void a.choisirTechnicien(option);
  }

  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
      {/* The live island, in the top bar: what PROME is doing right now. */}
      {enDirect ? (
        <div className="pointer-events-none fixed top-[13px] left-[calc(50%+36px)] z-40 hidden -translate-x-1/2 md:block">
          <p className="ile">
            <Orbe etat={etatOrbe} niveau={niveau} className="text-[26px]" />
            <span>{ecoute ? "PROME écoute" : "PROME choisit"}</span>
            <Ondes actif={ecoute} niveau={niveau} className="text-[16px] text-vermilion" />
            {ecoute ? (
              <span className="font-medium text-frost/70">
                <Duree key={numero} />
              </span>
            ) : null}
          </p>
        </div>
      ) : null}

      <section
        aria-label="Appel en direct"
        className="flex flex-col border-b border-trait lg:border-r lg:border-b-0"
      >
        <div className="flex items-baseline justify-between gap-3 px-5 pt-5 pb-3">
          <h2 className="text-[15px] font-semibold">Appels en direct</h2>
          <p className="text-[13px] text-secondaire">{enDirect ? "1 en cours" : "Aucun en cours"}</p>
        </div>

        {/* The call, as one row: a vermilion tab while it waits for a decision. */}
        <div
          className={cn(
            "flex items-center gap-4 border-l-[3px] px-5 py-4 transition-colors duration-500",
            enDirect || fini ? "bg-papier" : "border-transparent",
            (enDirect || fini) && (decision ? TON_STATUT[statut].onglet : "border-vermilion"),
          )}
        >
          <Orbe etat={etatOrbe} niveau={niveau} className="text-[60px]" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p role="status" className="etiquette flex items-center gap-2.5">
              {ecoute ? (
                <span className="text-vermilion-texte">PROME écoute</span>
              ) : calcul ? (
                <span className="text-vermilion-texte">PROME choisit</span>
              ) : decision ? (
                <span className={TON_STATUT[statut].mot}>
                  {statut === "en_attente" ? "À décider" : LIBELLE_STATUT[statut]}
                </span>
              ) : fini ? (
                <span className="text-vermilion-texte">Une question à poser</span>
              ) : (
                <span className="text-secondaire">En attente d&apos;un appel</span>
              )}
            </p>
            <p className="truncate text-[17px] font-semibold">
              {client ? client.nom : enDirect || fini ? "Client à reconnaître" : "Prêt à écouter"}
            </p>
            <p className="text-[14px] leading-snug text-secondaire">
              {panne || "PROME reconnaît le client et la machine pendant l'appel."}
            </p>
          </div>
        </div>

        {/* One action at a time: pick up, then hang up. Always at the same place. */}
        <div className="flex flex-col gap-2 px-5 pt-4 pb-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
            <button
              type="button"
              onClick={ecoute ? a.raccrocher : () => commencer(a.decrocher)}
              disabled={calcul}
              className={cn(
                "inline-flex min-h-[52px] items-center gap-3 rounded-xl px-5 text-[17px] font-semibold transition-[transform,opacity] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40",
                ecoute ? "bg-vermilion-texte text-white" : "bg-ink text-frost",
              )}
            >
              {ecoute ? (
                <PhoneOff aria-hidden className="size-5" />
              ) : (
                <Phone aria-hidden className="size-5" />
              )}
              {ecoute ? "Raccrocher" : "Décrocher"}
            </button>
            {fini || erreur ? (
              <button
                type="button"
                onClick={() => commencer(a.recommencer)}
                className="inline-flex min-h-12 items-center px-3 text-[16px] font-semibold text-secondaire underline decoration-1 underline-offset-[6px]"
              >
                Effacer
              </button>
            ) : null}
          </div>
          {a.ecoute === "navigateur" ? (
            <p className="text-[13px] leading-snug text-secondaire">
              La voix passe par le service du navigateur (Google dans Chrome).
            </p>
          ) : a.ecoute === "mac" ? (
            <p className="text-[13px] leading-snug text-secondaire">
              La voix est écrite par le Mac de l&apos;équipe. Elle ne va nulle part ailleurs.
            </p>
          ) : null}
          {a.moteurDetail ? (
            <p className="text-[13px] leading-snug text-secondaire">
              Lecture de l&apos;appel : {LECTEUR[a.moteurDetail]}
            </p>
          ) : null}
          {erreur ? (
            <p role="alert" className="border-l-[3px] border-reject pl-3 text-[15px] leading-snug">
              {erreur.message}
            </p>
          ) : null}
          {a.arretMessage ? (
            <p role="status" className="text-[14px] leading-snug text-secondaire">
              {a.arretMessage}
            </p>
          ) : null}
        </div>

        {/* Running text, never chat bubbles. Each word lands in vermilion, then settles. */}
        {enDirect || mots.length > 0 ? (
          <div aria-live="polite" className="min-h-32 border-t border-trait px-5 py-5">
            <h2 className="mb-2 flex items-center gap-2.5 text-[13px] font-medium text-secondaire">
              Ce que dit le client
              <Ondes
                actif={ecoute}
                niveau={niveau}
                className={cn(
                  "text-[13px] transition-opacity duration-300",
                  ecoute ? "text-vermilion opacity-100" : "opacity-0",
                )}
              />
            </h2>
            <p className={cn("texte", mots.length === 0 && "text-secondaire")}>
              {mots.length === 0
                ? "Parle : le texte s'écrit ici."
                : mots.map((m, i) => (
                    <span key={i} className={ecoute ? "mot" : undefined}>
                      {m}{" "}
                    </span>
                  ))}
            </p>
            {a.incomplet ? (
              <p className="mt-2 text-[14px] text-secondaire">Quelques mots ont pu manquer.</p>
            ) : null}
            {appel?.refus?.map((r) => (
              <p key={`${r.champ}-${r.propose}`} className="mt-3 text-[14px] leading-snug text-secondaire">
                Écarté par Prome : « {r.propose} ». {r.raison}
              </p>
            ))}
          </div>
        ) : null}

        {fini && fiche?.symptome ? (
          <div className="entre border-t border-trait px-5 py-5">
            <h2 className="mb-3 text-[13px] font-medium text-secondaire">
              À savoir · gravité proposée {appel.gravite.niveau}
            </h2>
            <ul className="flex flex-col gap-2">
              {appel.gravite.raisons.map((r) => (
                <li key={r} className="border-l-[3px] border-vermilion pl-4 text-[16px] font-medium">
                  {r}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {decision && client ? (
          <figure
            className="entre flex flex-col gap-1.5 border-t border-trait px-5 py-5 max-lg:hidden"
            style={{ "--i": 2 } as CSSProperties}
          >
            <Image
              src="/brand/photos/cuisine-client.webp"
              alt="Cuisine professionnelle (image générée par IA)"
              width={960}
              height={720}
              sizes="(min-width: 80rem) 300px, 90vw"
              className="aspect-[16/8] w-full rounded-lg object-cover"
            />
            <figcaption className="text-[13px] leading-snug text-secondaire">
              {client.nom}, {client.ville}. Photo et portraits d&apos;exemple, générés par IA.
            </figcaption>
          </figure>
        ) : null}

        {/* The way in without a microphone: typed, or one of the two example calls. */}
        {!enDirect ? (
          <div
            className={cn(
              "flex flex-col gap-4 border-t border-trait px-5 py-5",
              // On a phone the decision comes right after the call: "Effacer" brings the field back.
              fini ? "max-lg:hidden" : "mt-auto",
            )}
          >
            <form onSubmit={ecrire} className="flex flex-col gap-2">
              <label htmlFor={champId} className="text-[13px] font-medium text-secondaire">
                Sans micro : écris ce que dit le client
              </label>
              <textarea
                id={champId}
                key={numero}
                name="appel"
                rows={3}
                maxLength={2000}
                className="w-full rounded-lg border border-input bg-transparent p-3 text-[16px] leading-snug"
              />
              <button
                type="submit"
                className="inline-flex min-h-12 items-center gap-2 self-start rounded-xl border-[1.5px] border-texte px-5 text-[16px] font-semibold transition-transform duration-150 active:scale-[0.97]"
              >
                Envoyer à PROME
              </button>
            </form>
            <div className="flex flex-col">
              <p className="text-[13px] font-medium text-secondaire">Appels d&apos;exemple, lus en vrai</p>
              {EXEMPLES.map((e) => (
                <button
                  key={e.nom}
                  type="button"
                  onClick={() => commencer(() => a.envoyerTexte(e.texte))}
                  className="inline-flex min-h-11 items-center gap-2 text-left text-[15px] font-medium underline decoration-trait decoration-1 underline-offset-[6px] transition-colors duration-150 hover:decoration-texte"
                >
                  {e.nom}
                  <ArrowRight aria-hidden className="size-4 text-secondaire" />
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <section
        aria-label="Décision"
        className="grid content-start gap-x-10 gap-y-10 px-5 py-8 md:px-10 md:py-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]"
      >
        <div className="@container flex min-w-0 flex-col gap-10">
          {!enDirect && !fini ? (
            <Vide
              titre="Pas encore de décision"
              detail="Elle se construit pendant l'appel : la machine, son historique, la pièce, le technicien."
            />
          ) : null}

          {enDirect ? (
            <div className="flex flex-col items-start gap-8">
              {question ? (
                <QuestionAPoser question={question} />
              ) : (
                <div role="status" className="flex flex-wrap items-center gap-x-8 gap-y-5">
                  <Orbe etat={etatOrbe} niveau={niveau} className="m-6 text-[128px]" />
                  <div className="flex flex-col gap-2">
                    <h2 className="titre text-[clamp(32px,8cqi,56px)]">
                      {ecoute ? "PROME écoute" : "PROME choisit"}
                    </h2>
                    <p className="texte max-w-[32ch] text-secondaire">
                      {ecoute
                        ? "Il remplit la fiche pendant que le client parle."
                        : "Il compare les pièces probables et les techniciens."}
                    </p>
                  </div>
                </div>
              )}
              <FicheVivante appel={appel} />
            </div>
          ) : null}

          {fini && question ? (
            <>
              <QuestionAPoser
                question={question}
                onRepondre={(reponse) => 
                  // A sentence of its own: glued to the last word, "glace" and "à Nanterre" read as a brand.
                  commencer(() => a.envoyerTexte(`${texte.replace(/[\s.]+$/, "")}. Réponse : ${reponse}`))
                }
              />
              <FicheVivante appel={appel} />
            </>
          ) : null}

          {decision ? (
            <DecisionCard
              key={numero}
              decision={decision}
              onDecide={decider}
              choix={
                option ? (
                  <ChoixTechnicien
                    options={options}
                    choisie={option}
                    onChoisir={setChoix}
                    fige={statut !== "en_attente"}
                  />
                ) : null
              }
            />
          ) : fini && !question ? (
            <Vide
              titre="Personne à proposer"
              detail={propositions?.raison ?? "Les propositions ne sont pas arrivées. La fiche reste à gauche."}
            />
          ) : null}

          {/* The file of the visit leaves with the click on "Accepter", not before. */}
          {statut === "acceptee" && option ? (
            <div role="status" className="entre -mt-4 flex flex-col items-start gap-1">
              {a.dossierEnCours ? (
                <p className="texte text-secondaire">Le dossier se prépare.</p>
              ) : a.dossier ? (
                <p className="texte">
                  Le dossier est sur le téléphone de {a.dossier.technicien?.prenom ?? option.techniciens[0].prenom}.
                </p>
              ) : a.erreurDossier ? (
                <p className="max-w-[60ch] text-[15px] text-secondaire">{a.erreurDossier.message}</p>
              ) : null}
              {a.lien ? (
                <Link
                  href={a.lien}
                  className="inline-flex min-h-[52px] items-center gap-3 rounded-xl bg-ink pr-4 pl-5 text-[17px] font-semibold text-frost transition-transform duration-150 active:scale-[0.97]"
                >
                  Voir la page de {option.techniciens[0].prenom}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
              ) : null}
            </div>
          ) : null}

          {fini && fiche && propositions && propositions.pieces.length > 0 ? (
            <PiecesProbables
              key={`pieces-${numero}`}
              pieces={propositions.pieces}
              fiche={fiche}
              lecon={propositions.leconsAppliquees.some(
                (l) => l.appliquee && l.id === PIECES_PROBABLES.lecon,
              )}
            />
          ) : null}

          {fini && semblables.length > 0 ? (
            <section aria-label="Pannes semblables" className="flex flex-col gap-3">
              <h3 className="text-[15px] font-semibold">Déjà entendu chez d&apos;autres clients</h3>
              <ul className="flex flex-col">
                {semblables.map((s) => (
                  <li
                    key={s.visite}
                    title={`Source : visite ${s.visite}`}
                    className="flex flex-col gap-0.5 border-t border-trait py-3"
                  >
                    <span className="text-[16px] leading-snug font-medium">« {s.motsDuClient} »</span>
                    <span className="text-[14px] leading-snug text-secondaire">
                      {jourFr(s.date)} · {s.machine.type} {s.machine.marque} · réglé avec : {s.piece.libelle}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <Cheminement
          pas={pasDeLAppel(appel, propositions)}
          enCours={enDirect}
          bilan={
            fini
              ? [
                  bilanDeLAppel(appel, propositions),
                  a.dureeMs !== null ? `Réponse affichée en ${secondes(a.dureeMs)}, réseau compris.` : null,
                ]
                  .filter(Boolean)
                  .join(" ")
              : undefined
          }
          className="pb-10 xl:border-l xl:border-trait xl:pl-6"
        />
      </section>
    </div>
  );
}
