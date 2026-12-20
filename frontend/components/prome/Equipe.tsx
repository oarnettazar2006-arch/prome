"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { EquipeResponse, MembreEquipe, ReponseEquipe, VisiteEquipe } from "@/lib/engine/equipe";
import { cn } from "@/lib/utils";
import { Embleme } from "./Embleme";
import { Attente, Erreur } from "./Etats";
import { useLangue } from "./Langue";
import { noter } from "./langue-memoire";

const JOUR_PAR_DEFAUT = "2026-12-01";
const CRENEAUX = ["08:00-10:00", "10:00-12:00", "13:30-15:30", "15:30-17:30"];
const JOURS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SOURCE = "Source: interventions_planifiees.csv and planning_techniciens.csv";

const METIER = { froid: "Refrigeration", cuisine: "Kitchen" } as const;
const TYPE: Record<string, string> = { depannage: "Call-out", revisite: "Return visit", preventive: "Maintenance" };
const MACHINE: Record<string, string> = {
  "Chambre froide positive": "Cold room",
  "Chambre froide négative": "Freezer room",
  "Machine à glaçons": "Ice machine",
  "Armoire réfrigérée": "Refrigerated cabinet",
  "Vitrine réfrigérée": "Refrigerated display",
  "Saladette / table réfrigérée": "Refrigerated counter",
  "Lave-vaisselle à capot": "Hood dishwasher",
  "Groupe de condensation": "Condensing unit",
  "Hotte d'extraction": "Extraction hood",
  "Four mixte": "Combi oven",
  "Cellule de refroidissement": "Blast chiller",
  "Fourneau / plaque": "Stove / hotplate",
};

/** "2026-12-01" becomes "Tue 1". */
const jourCourt = (date: string) => `${JOURS[new Date(`${date}T00:00:00Z`).getUTCDay()]} ${Number(date.slice(8))}`;

/** Two questions to tap. The first one is about a visit that is really on screen. */
function exemples(membres: MembreEquipe[]): string[] {
  const avecVille = membres.filter((m) => m.visites.some((v) => v.ville));
  const m = avecVille.find((x) => x.prenom === "Charlotte") ?? avecVille[0];
  const ville = m?.visites.find((v) => v.ville)?.ville;
  return [...(m ? [`Quand ${m.prenom} finit l'intervention à ${ville} ?`] : []), "Qui est libre à 14 h ?"];
}

function Visite({ visite, preuve }: { visite: VisiteEquipe; preuve: boolean }) {
  const lieu = (machine: string | null) => [visite.ville, machine].filter(Boolean).join(" · ");
  const machine = visite.machine ? (MACHINE[visite.machine] ?? visite.machine) : null;
  return (
    <div
      id={visite.id}
      className={cn("flex min-w-0 flex-col gap-0.5 border-l-[3px] py-1 pl-3", preuve ? "border-vermilion bg-papier" : "border-ink")}
    >
      <span className="text-[14px] leading-snug font-semibold break-words">{visite.client}</span>
      <span className="text-[13px] leading-snug text-secondaire">{noter(lieu(machine), lieu(visite.machine))}</span>
      <span className="text-[13px] leading-snug text-secondaire">
        {TYPE[visite.type] ?? visite.type}
        {visite.attendPiece ? <span className="text-edit-texte"> · waiting for a part</span> : null}
      </span>
    </div>
  );
}

function Ligne({ membre, preuves }: { membre: MembreEquipe; preuves: Set<string> }) {
  const { prenom, matricule, metier, visites, creneauxLibres } = membre;
  return (
    <div
      role="row"
      className="flex flex-col gap-2 border-t border-trait px-5 py-3 md:grid md:grid-cols-[168px_repeat(4,minmax(0,1fr))] md:gap-4 md:px-8 md:py-2.5"
    >
      <div role="rowheader" className="flex items-baseline gap-2 md:flex-col md:gap-0">
        <span className="text-[17px] leading-tight font-semibold">{prenom}</span>
        <span className="text-[13px] text-secondaire tabular-nums">
          {METIER[metier]} · {matricule}
        </span>
      </div>
      {CRENEAUX.map((creneau) => {
        const ici = visites.filter((v) => v.creneau === creneau);
        return (
          <div key={creneau} role="cell" className={cn("flex min-w-0 flex-col gap-1.5", ici.length === 0 && "max-md:hidden")}>
            {ici.length > 0 ? (
              <>
                <span className="text-[13px] font-medium tabular-nums md:hidden">{creneau}</span>
                {ici.map((v) => (
                  <Visite key={v.id} visite={v} preuve={preuves.has(v.id)} />
                ))}
              </>
            ) : (
              <span className="py-1 text-[14px] text-secondaire">Free</span>
            )}
          </div>
        );
      })}
      {/* On a phone the free slots hold on one line. */}
      {creneauxLibres.length > 0 ? (
        <p className="text-[13px] text-secondaire tabular-nums md:hidden">
          {creneauxLibres.length === CRENEAUX.length ? "Free all day" : `Free: ${creneauxLibres.join(", ")}`}
        </p>
      ) : null}
    </div>
  );
}

function Reponse({ reponse, onChoisir }: { reponse: ReponseEquipe; onChoisir: (matricule: string) => void }) {
  const langue = useLangue();
  const question = reponse.genre === "question";
  return (
    <div className="entre flex gap-4 border-l-[3px] border-vermilion pl-4">
      <Embleme className="mt-0.5 shrink-0 text-[28px] max-md:hidden" />
      <div className="flex min-w-0 flex-col gap-2">
        <p className="etiquette text-vermilion-texte">{question ? "PROME asks" : "PROME answers"}</p>
        <p lang={langue} className="max-w-[80ch] text-[18px] leading-snug font-semibold md:text-[20px]">
          {reponse[langue]}
        </p>
        {reponse.choix.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {reponse.choix.map((c) => (
              <button
                key={c.matricule}
                type="button"
                onClick={() => onChoisir(c.matricule)}
                className="flex min-h-11 flex-col items-start justify-center rounded-lg border border-ink px-4 py-1.5 text-left transition-colors hover:bg-papier"
              >
                <span className="text-[15px] font-semibold tabular-nums">
                  {c.prenom} · {c.matricule}
                </span>
                <span lang={langue} className="text-[13px] text-secondaire tabular-nums">
                  {c[langue]}
                </span>
              </button>
            ))}
          </div>
        ) : null}
        {reponse.preuves.length > 0 ? (
          <ul aria-label="Planned visits behind this answer" className="flex flex-col gap-0.5 text-[14px] leading-snug text-secondaire">
            {reponse.preuves.map(({ matricule, prenom, visite }) => (
              <li key={visite.id} className="tabular-nums">
                {prenom} {matricule} · {visite.creneau} · {visite.client}
                {visite.ville ? `, ${visite.ville}` : ""} · {visite.id}
              </li>
            ))}
          </ul>
        ) : null}
        {reponse.libres.length > 0 ? (
          <p className="max-w-[110ch] text-[14px] leading-relaxed text-secondaire">
            {reponse.libres.map((l) => `${l.prenom}\u00a0${l.matricule}`).join(", ")}
          </p>
        ) : null}
      </div>
    </div>
  );
}

type Jour = { date: string; essai: number; equipe: EquipeResponse | null };

/**
 * The day of the team. On top, one question to PROME; under it, one line for each
 * technician and the four slots of the planning. Nothing is sent to anybody.
 */
export function Equipe() {
  const [date, setDate] = useState(JOUR_PAR_DEFAUT);
  const [essai, setEssai] = useState(0);
  const [jour, setJour] = useState<Jour | null>(null);
  const [texte, setTexte] = useState("");
  const [reponse, setReponse] = useState<ReponseEquipe | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [souci, setSouci] = useState<string | null>(null);
  const derniere = useRef(0);

  useEffect(() => {
    let garde = true;
    fetch(`/api/equipe?date=${date}`)
      .then((r) => (r.ok ? (r.json() as Promise<EquipeResponse>) : null))
      .catch(() => null)
      .then((equipe) => {
        if (garde) setJour({ date, essai, equipe });
      });
    return () => {
      garde = false;
    };
  }, [date, essai]);

  // On a computer the list scrolls on its own: it goes to the visit that proves the answer.
  useEffect(() => {
    const preuve = reponse?.preuves[0]?.visite.id;
    if (preuve && window.matchMedia("(min-width: 1024px)").matches) document.getElementById(preuve)?.scrollIntoView({ block: "center" });
  }, [reponse]);

  async function demander(question: string) {
    if (!question.trim()) return;
    const tour = ++derniere.current;
    setTexte(question);
    setOccupe(true);
    setSouci(null);
    let recue: ReponseEquipe | null = null;
    let statut = 0;
    try {
      const r = await fetch("/api/equipe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ texte: question, date }),
      });
      statut = r.status;
      if (r.ok) recue = (await r.json()) as ReponseEquipe;
    } catch {
      // The message under the question says it.
    }
    if (tour !== derniere.current) return;
    setOccupe(false);
    setReponse(recue);
    if (!recue) setSouci(statut === 429 ? "Too many questions at once. Try again in a minute." : "PROME could not answer. Try again.");
  }

  function changerJour(nouveau: string) {
    derniere.current++;
    setDate(nouveau);
    setReponse(null);
    setSouci(null);
    setOccupe(false);
  }

  function envoyer(e: FormEvent) {
    e.preventDefault();
    void demander(texte);
  }

  const pret = jour?.date === date && jour.essai === essai ? jour : null;
  const equipe = pret?.equipe ?? null;
  const preuves = new Set(reponse?.preuves.map((p) => p.visite.id));
  const enVisite = equipe?.membres.filter((m) => m.visites.length > 0).length ?? 0;

  return (
    <div className="flex flex-1 flex-col lg:min-h-0">
      <section aria-label="Ask PROME" className="flex flex-col gap-3 border-b border-trait px-5 py-4 md:px-8">
        <form onSubmit={envoyer} className="flex flex-col gap-2 md:flex-row md:items-center">
          <label htmlFor="question-equipe" className="titre shrink-0 text-[26px] md:pr-3">
            Ask about the team
          </label>
          <Input
            id="question-equipe"
            lang="fr"
            value={texte}
            maxLength={300}
            autoComplete="off"
            placeholder="Quand Charlotte finit l'intervention ?"
            onChange={(e) => setTexte(e.target.value)}
            className="h-12 rounded-lg px-4 text-[16px] md:text-[16px]"
          />
          <button
            type="submit"
            disabled={occupe || !texte.trim()}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-ink px-6 text-[16px] font-semibold text-frost transition-[background-color,scale] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-papier disabled:text-secondaire"
          >
            {occupe ? "Reading the planning" : "Ask PROME"}
            <ArrowRight aria-hidden className="size-4" />
          </button>
        </form>

        <div className="flex flex-col gap-x-6 gap-y-1 md:flex-row md:flex-wrap md:items-center">
          {equipe
            ? exemples(equipe.membres).map((q) => (
                <button
                  key={q}
                  type="button"
                  lang="fr"
                  onClick={() => void demander(q)}
                  className="inline-flex min-h-11 items-center text-left text-[15px] font-medium underline decoration-trait underline-offset-[6px] hover:decoration-texte"
                >
                  {q}
                </button>
              ))
            : null}
          <div className="flex flex-wrap items-center gap-x-3 md:ml-auto">
            <button
              type="button"
              disabled
              aria-describedby="envoi-prevu"
              className="min-h-11 cursor-not-allowed rounded-lg border border-trait bg-papier px-4 text-[14px] font-medium text-secondaire"
            >
              Send the question to their phone
            </button>
            <span id="envoi-prevu" className="etiquette text-secondaire">
              Planned, with Teams
            </span>
          </div>
        </div>

        <div aria-live="polite">
          {souci ? <p className="text-[15px] text-reject-texte">{souci}</p> : null}
          {reponse ? <Reponse key={reponse.fr} reponse={reponse} onChoisir={(m) => void demander(`${texte.trim()} ${m}`)} /> : null}
        </div>
      </section>

      <section aria-label="The day of the team" className="flex flex-1 flex-col lg:min-h-0">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-2 md:px-8">
          <div role="group" aria-label="Day, December 2026" className="flex gap-1">
            {(jour?.equipe?.dates ?? [JOUR_PAR_DEFAUT]).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={d === date}
                onClick={() => changerJour(d)}
                className={cn(
                  "min-h-11 rounded-lg px-3 text-[14px] font-semibold tabular-nums transition-colors",
                  d === date ? "bg-ink text-frost" : "text-secondaire hover:bg-papier hover:text-texte",
                )}
              >
                {jourCourt(d)}
              </button>
            ))}
          </div>
          {equipe ? (
            <p title={SOURCE} className="text-[14px] text-secondaire tabular-nums">
              Paris, December 2026 · {equipe.membres.length} technicians at work, {enVisite} with visits · planned times
            </p>
          ) : null}
        </div>

        {!pret ? (
          <div className="px-5 py-6 md:px-8">
            <Attente titre="PROME is reading the planning" />
          </div>
        ) : !equipe ? (
          <div className="px-5 py-6 md:px-8">
            <Erreur detail="The planning did not load." onReessayer={() => setEssai((n) => n + 1)} />
          </div>
        ) : (
          <div role="table" aria-label="Planned visits by technician" className="flex flex-col lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <div
              role="row"
              className="sticky top-0 z-10 hidden grid-cols-[168px_repeat(4,minmax(0,1fr))] gap-4 border-t border-trait bg-white px-8 py-2 md:grid"
            >
              <span role="columnheader" className="etiquette text-secondaire">
                Technician
              </span>
              {CRENEAUX.map((c) => (
                <span key={c} role="columnheader" className="text-[14px] font-semibold tabular-nums">
                  {c}
                </span>
              ))}
            </div>
            {equipe.membres.map((m) => (
              <Ligne key={m.matricule} membre={m} preuves={preuves} />
            ))}
            <p className="border-t border-trait px-5 py-3 text-[13px] text-secondaire md:px-8">{SOURCE}</p>
          </div>
        )}
      </section>
    </div>
  );
}
