"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import type { Dossier, FicheMachine, JourneeResponse, VisiteDuJour } from "@/lib/api/types";
import { useDossiers } from "@/lib/client";
import { DEMO_SLOT } from "@/lib/client/routes";
import { cn } from "@/lib/utils";
import { en } from "./anglais";
import { jourFr } from "./depuis-api";
import { Embleme } from "./Embleme";
import { PhoneFrame } from "./PhoneFrame";
import { Portrait } from "./Portrait";
import { nom } from "./TourneeNoms";
import { BOUTON, BOUTON_CLAIR, Bloc, CHAMP, Compteur, demander, phrase } from "./TourneePieces";
import { BriefDeVisite, DemanderAProme, PiecesPourLaVisite, RapportDeVisite } from "./TourneeVisite";

type Mission = {
  id: string;
  creneau: string;
  client: string;
  ville: string | null;
  machine: FicheMachine | null;
  genre: string;
  priorite: string | null;
  symptome: string | null;
  piece: string | null;
  /** The planning file says that the part has not arrived. */
  attend: boolean;
  note: string | null;
  date: string;
  /** The planner accepted it from a call, a moment ago. */
  envoyee: boolean;
};
type Etape = "prevue" | "en_route" | "sur_place" | "finie";
type Suivi = { etape: Etape; a: string | null; bilan?: string };

const GENRES: Record<string, string> = {
  depannage: "Breakdown",
  revisite: "Return visit",
  preventive: "Preventive visit",
  controle_etancheite: "Leak check",
  installation: "Installation",
  visite_devis: "Visit before a quote",
};

const heures = (creneau: string) => creneau.replace("-", " to ");
const maintenant = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

const depuisPlanning = (v: VisiteDuJour, date: string): Mission => ({
  date,
  attend: v.statut === "en_attente_piece",
  id: v.id,
  // A visit sent from a call was checked on this slot: the planning file does not have it yet.
  creneau: v.creneau ?? DEMO_SLOT,
  client: v.client.nom,
  ville: v.client.ville,
  machine: v.machine,
  genre: GENRES[v.type] ?? v.type,
  priorite: v.priorite,
  symptome: null,
  piece: v.pieceAttendue?.libelle ?? null,
  note: v.note,
  envoyee: v.statut === "envoyee",
});
const depuisDossier = (d: Dossier): Mission => ({
  date: d.date,
  attend: false,
  id: `appel-${d.machine.id}`,
  creneau: d.creneau ?? DEMO_SLOT,
  client: d.client?.nom ?? d.machine.id,
  ville: d.client?.ville ?? null,
  machine: d.machine,
  genre: GENRES.depannage,
  priorite: d.gravite,
  symptome: d.symptome,
  piece: null,
  note: null,
  envoyee: true,
});

const nomMachine = (m: FicheMachine | null) => (m ? nom([m.type, m.marque].filter(Boolean).join(" ")) : "Machine to find on site");

/** What the van holds, corrected by the person who drives it. */
function Camion({
  jour,
  corrections,
  onCorriger,
}: {
  jour: JourneeResponse;
  corrections: Record<string, number>;
  onCorriger: (ref: string, quantite: number) => void;
}) {
  const champ = useId();
  const [cherche, setCherche] = useState("");
  const [tout, setTout] = useState(false);
  const lignes = useMemo(() => {
    const connues = new Map(jour.camion.map((p) => [p.ref, p]));
    const noms = new Map(jour.catalogue.map((p) => [p.ref, p.libelle]));
    for (const ref of Object.keys(corrections))
      if (!connues.has(ref)) connues.set(ref, { ref, libelle: noms.get(ref) ?? ref, quantite: 0, cible: 0 });
    return [...connues.values()]
      .map((p) => ({ ...p, nom: nom(p.libelle), prevu: p.quantite, reel: corrections[p.ref] ?? p.quantite }))
      .filter((p) => p.prevu > 0 || p.ref in corrections);
  }, [jour, corrections]);
  const mots = cherche.trim().toLowerCase();
  const dedans = mots ? lignes.filter((p) => `${p.nom} ${p.libelle} ${p.ref}`.toLowerCase().includes(mots)) : lignes;
  const presentes = new Set(lignes.map((p) => p.ref));
  const aAjouter =
    mots.length < 3
      ? []
      : jour.catalogue
          .filter((p) => !presentes.has(p.ref) && `${nom(p.libelle)} ${p.libelle} ${p.ref}`.toLowerCase().includes(mots))
          .slice(0, 5);
  const visibles = tout || mots ? dedans : dedans.slice(0, 5);
  const total = lignes.reduce((s, p) => s + p.reel, 0);
  const changees = lignes.filter((p) => p.reel !== p.prevu).length;

  return (
    <Bloc
      picto="camion"
      titre="My van"
      aide={`${total} parts, as PROME reads them in the stock file. Wrong? Correct it.`}
    >
      <label htmlFor={champ} className="sr-only">
        Find or add a part
      </label>
      <input
        id={champ}
        value={cherche}
        onChange={(e) => setCherche(e.target.value)}
        placeholder="Find or add a part: pump, gasket…"
        className={CHAMP}
      />
      <ul className="flex flex-col">
        {visibles.map((p) => (
          <li key={p.ref} className="flex items-center justify-between gap-3 border-t border-trait py-2 first:border-t-0">
            <span className="min-w-0 text-[15px] leading-snug">
              {p.nom}
              <span className="block text-[13px] text-secondaire">{p.ref}</span>
              {p.reel !== p.prevu ? (
                <span className="block text-[13px] text-vermilion-texte">Corrected by you, PROME had {p.prevu}</span>
              ) : null}
            </span>
            <Compteur nom={p.nom} valeur={p.reel} onChange={(n) => onCorriger(p.ref, n)} />
          </li>
        ))}
        {aAjouter.map((p) => (
          <li key={p.ref} className="flex items-center justify-between gap-3 border-t border-trait py-2">
            <span className="min-w-0 text-[15px] leading-snug text-secondaire">{nom(p.libelle)}</span>
            <button type="button" onClick={() => onCorriger(p.ref, 1)} className={BOUTON_CLAIR}>
              Add
            </button>
          </li>
        ))}
      </ul>
      {mots && visibles.length === 0 && aAjouter.length === 0 ? (
        <p className="text-[14px] text-secondaire">No part with this name in the catalogue.</p>
      ) : null}
      {!mots && dedans.length > 5 ? (
        <button type="button" onClick={() => setTout((t) => !t)} className="min-h-11 self-start text-[15px] font-semibold underline underline-offset-4">
          {tout ? "Show less" : `See all ${dedans.length} references`}
        </button>
      ) : null}
      <p className="text-[13px] leading-snug text-secondaire">
        {changees > 0 ? `${changees} correction${changees > 1 ? "s" : ""} kept on this phone. ` : ""}
        Nothing is written in Brévane&apos;s stock.
      </p>
    </Bloc>
  );
}

/** The card everything starts from: where, when, what, and the next thing to do. */
function Intervention({
  mission,
  suivi,
  onEtape,
  onSuivante,
}: {
  mission: Mission;
  suivi: Suivi;
  onEtape: (etape: Etape) => void;
  /** Only when another visit is still open. */
  onSuivante?: () => void;
}) {
  const { date } = mission;
  async function telecharger() {
    if (!mission.machine) return;
    const brief = await demander<{ texteALire: string; visites: { date: string; compteRendu: string | null }[] }>(
      `/api/machines/${encodeURIComponent(mission.machine.id)}/brief?date=${date}`,
    ).catch(() => null);
    const lignes = [
      `PROME · ${mission.client}${mission.ville ? `, ${mission.ville}` : ""}`,
      `${date} · ${mission.creneau} · ${mission.machine.id}`,
      "",
      brief?.texteALire ?? "Brief indisponible. Réessaie.",
      "",
      ...(brief?.visites ?? []).map((v) => `${v.date} : ${v.compteRendu ?? "aucun compte rendu"}`),
    ];
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(new Blob([lignes.join("\n")], { type: "text/plain;charset=utf-8" }));
    lien.download = `prome-brief-${mission.machine.id}.txt`;
    lien.click();
    URL.revokeObjectURL(lien.href);
  }
  return (
    <section aria-label="Your visit" className="flex flex-col gap-4 px-5 py-5">
      <div className="flex flex-col gap-1.5">
        <p className="etiquette text-vermilion-texte">
          {mission.envoyee ? "New, sent by the planner" : "Your visit"} · {heures(mission.creneau)}
        </p>
        <h1 className="titre text-[34px]">{mission.client}</h1>
        <p className="text-[16px] leading-snug">
          {mission.ville ? `${mission.ville}. ` : ""}
          {mission.genre}
          {mission.priorite ? `, ${mission.priorite}` : ""}. {nomMachine(mission.machine)}
          {mission.symptome ? `: ${en(mission.symptome)}` : ""}.
        </p>
        {mission.piece ? (
          <p className="text-[15px] font-semibold">
            {mission.attend ? "Part not delivered yet, call the warehouse first" : "Take with you"}: {nom(mission.piece)}
          </p>
        ) : null}
        {mission.note ? (
          <p lang="fr" data-langue-fixe className="text-[14px] leading-snug text-secondaire">
            {mission.note}
          </p>
        ) : null}
      </div>
      {suivi.etape === "finie" ? (
        <>
          <p
            role="status"
            // The report is approved far below: bring its summary back on screen.
            ref={(bloc) => bloc?.scrollIntoView({ block: "center" })}
            className="border-l-[3px] border-keep pl-3 text-[16px] leading-snug font-semibold text-keep-texte"
          >
            Report approved at {suivi.a}. {suivi.bilan}
          </p>
          {onSuivante ? (
            <button type="button" onClick={onSuivante} className={BOUTON}>
              Next visit
            </button>
          ) : null}
        </>
      ) : (
        <>
          {suivi.a ? (
            <p role="status" className="text-[15px] font-semibold">
              {suivi.etape === "en_route" ? `On your way since ${suivi.a}.` : `On site since ${suivi.a}.`}
            </p>
          ) : null}
          {suivi.etape !== "sur_place" ? (
            <button type="button" onClick={() => onEtape(suivi.etape === "prevue" ? "en_route" : "sur_place")} className={BOUTON}>
              {suivi.etape === "prevue" ? "I am on my way" : "I have arrived"}
            </button>
          ) : null}
          {mission.machine ? (
            <button type="button" onClick={() => void telecharger()} className={BOUTON_CLAIR}>
              Download the brief
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}

type Props = {
  technicien: string;
  /** `null`: the next day with a visit. */
  date: string | null;
  /** The machine of a visit that has just been sent, from the link of the call. */
  machine: string | null;
};

/**
 * The technician's day, on a phone. Everything is read from the engine when it opens:
 * the planning, the brief, the likely parts, the van. The person says what changed.
 */
export function Tournee({ technicien, date, machine }: Props) {
  const [qui, setQui] = useState(technicien);
  const [reponse, setReponse] = useState<{ de: string; jour: JourneeResponse | null; erreur: string | null } | null>(null);
  const [choisie, setChoisie] = useState<string | null>(null);
  const [corrections, setCorrections] = useState<Record<string, Record<string, number>>>({});
  const [suivis, setSuivis] = useState<Record<string, Suivi>>({});
  const { dossiers } = useDossiers(qui);
  // The link of the call is for the person it was sent to.
  const envoyee = qui === technicien ? machine : null;

  useEffect(() => {
    const abandon = new AbortController();
    const suite = new URLSearchParams({ ...(date && { date }), ...(envoyee && { machine: envoyee }) });
    demander<JourneeResponse>(`/api/techniciens/${encodeURIComponent(qui)}?${suite}`, undefined, abandon.signal).then(
      (jour) => setReponse({ de: qui, jour, erreur: null }),
      (cause) => !abandon.signal.aborted && setReponse({ de: qui, jour: null, erreur: phrase(cause) }),
    );
    return () => abandon.abort();
  }, [qui, date, envoyee]);

  const jour = reponse?.de === qui ? reponse.jour : null;
  const missions = useMemo(() => {
    if (!jour) return [];
    const nouvelles = dossiers.map(depuisDossier);
    const lien = jour.visiteEnvoyee;
    if (lien && !nouvelles.some((m) => m.id === lien.id)) nouvelles.push(depuisPlanning(lien, jour.date));
    return [...nouvelles, ...jour.visites.map((v) => depuisPlanning(v, jour.date))].sort((a, b) =>
      `${a.date} ${a.creneau}`.localeCompare(`${b.date} ${b.creneau}`),
    );
  }, [jour, dossiers]);

  const cle = (m: Mission) => `${qui} ${m.id}`;
  const suiviDe = (m: Mission): Suivi => suivis[cle(m)] ?? { etape: "prevue", a: null };
  const ouverte = (m: Mission) => suiviDe(m).etape !== "finie";
  const mission =
    missions.find((m) => m.id === choisie) ??
    missions.find((m) => m.envoyee && ouverte(m)) ??
    missions.find(ouverte) ??
    missions[0] ??
    null;

  const miennes = corrections[qui];
  const combien = useCallback(
    (ref: string) => miennes?.[ref] ?? jour?.camion.find((p) => p.ref === ref)?.quantite ?? 0,
    [miennes, jour],
  );
  const corriger = (ref: string, quantite: number) =>
    setCorrections((c) => ({ ...c, [qui]: { ...c[qui], [ref]: Math.max(0, quantite) } }));
  const noter = (m: Mission, etape: Etape, bilan?: string) =>
    setSuivis((s) => ({ ...s, [cle(m)]: { etape, a: maintenant(), bilan } }));

  return (
    <PhoneFrame>
      <header className="matiere flex h-[104px] shrink-0 items-end justify-between gap-3 px-5 pb-3 text-white">
        <span className="inline-flex min-w-0 items-center gap-3">
          <Portrait prenom={jour?.technicien.prenom ?? "PROME"} className="size-11 shrink-0" />
          <span className="flex min-w-0 flex-col">
            <label className="sr-only" htmlFor="tournee-qui">
              Technician
            </label>
            <select
              id="tournee-qui"
              value={qui}
              onChange={(e) => {
                setQui(e.target.value);
                setChoisie(null);
              }}
              className="min-h-8 max-w-[11rem] bg-transparent text-[18px] font-semibold text-white"
            >
              {(jour?.collegues ?? []).some((c) => c.matricule === qui) ? null : (
                <option value={qui}>{jour?.technicien.prenom ?? qui}</option>
              )}
              {(jour?.collegues ?? []).map((c) => (
                <option key={c.matricule} value={c.matricule} className="text-ink">
                  {c.prenom} · {c.matricule}
                </option>
              ))}
            </select>
            <span className="text-[13px] text-white/80">{jour ? jourFr(mission?.date ?? jour.date) : "Your day"}</span>
          </span>
        </span>
        <Embleme className="mb-2 shrink-0 text-[24px]" />
      </header>

      <main className="flex flex-1 flex-col overflow-x-clip pb-8">
        {reponse?.de === qui && reponse.erreur ? (
          <p role="alert" className="px-5 py-6 text-[16px]">
            {reponse.erreur}
          </p>
        ) : !jour ? (
          <p className="px-5 py-6 text-[16px] text-secondaire">PROME is reading your day.</p>
        ) : (
          <>
            {mission ? (
              <Intervention
                mission={mission}
                suivi={suiviDe(mission)}
                onEtape={(e) => noter(mission, e)}
                onSuivante={missions.some((m) => m.id !== mission.id && ouverte(m)) ? () => setChoisie(null) : undefined}
              />
            ) : (
              <section className="flex flex-col gap-2 px-5 py-6">
                <h1 className="titre text-[34px]">No visit yet today</h1>
                <p className="text-[15px] leading-snug text-secondaire">
                  A visit accepted by the planner appears here. Until then, check your van.
                </p>
              </section>
            )}

            {missions.length > 1 ? (
              <nav aria-label="Your day" className="flex gap-2 overflow-x-auto px-5 pb-5">
                {missions.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={m.id === mission?.id}
                    onClick={() => setChoisie(m.id)}
                    className={cn(
                      "flex min-h-14 shrink-0 flex-col items-start justify-center rounded-xl border px-3 text-left text-[13px] leading-tight",
                      m.id === mission?.id ? "border-ink bg-papier" : "border-trait",
                    )}
                  >
                    <span className="font-semibold">{heures(m.creneau)}</span>
                    <span className="max-w-[10rem] truncate text-secondaire">{ouverte(m) ? m.client : `Done: ${m.client}`}</span>
                  </button>
                ))}
              </nav>
            ) : null}

            {mission?.machine ? (
              <>
                {suiviDe(mission).etape === "sur_place" ? (
                  <RapportDeVisite
                    key={`rapport-${cle(mission)}`}
                    machineId={mission.machine.id}
                    combien={combien}
                    onValider={(utilisees, photos) => {
                      for (const p of utilisees) corriger(p.ref, combien(p.ref) - p.nombre);
                      // Stay on this visit: the technician reads the summary before the next one.
                      setChoisie(mission.id);
                      const pieces = utilisees.map((p) => `${p.nombre} ${nom(p.libelle).toLowerCase()}`).join(", ");
                      noter(mission, "finie", `${pieces ? `Used: ${pieces}. ` : ""}${photos ? `${photos} photo${photos > 1 ? "s" : ""}. ` : ""}Your van is up to date.`);
                    }}
                  />
                ) : null}
                <BriefDeVisite key={`brief-${cle(mission)}`} machine={mission.machine} date={mission.date} />
                <PiecesPourLaVisite
                  key={`pieces-${cle(mission)}`}
                  machine={mission.machine}
                  symptome={mission.symptome}
                  date={mission.date}
                  combien={combien}
                />
              </>
            ) : null}
            <Camion key={`camion-${qui}`} jour={jour} corrections={miennes ?? {}} onCorriger={corriger} />
            <DemanderAProme key={`question-${mission?.id ?? qui}`} machineId={mission?.machine?.id ?? null} />
            <p className="px-5 pt-2 text-[13px] leading-snug text-secondaire">
              Live calculations on the data of a fictional company. Your report, photos and corrections stay on this phone: PROME
              writes in no company tool yet.
            </p>
          </>
        )}
      </main>
    </PhoneFrame>
  );
}
