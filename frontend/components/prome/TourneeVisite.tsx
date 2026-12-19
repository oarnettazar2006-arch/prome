"use client";

import { useEffect, useId, useState, type ChangeEvent, type FormEvent } from "react";
import type { CompteRenduPiece, FicheMachine, PropositionsResponse, QuestionResponse } from "@/lib/api/types";
import { useBrief, useCompteRendu } from "@/lib/client";
import { en } from "./anglais";
import { jourFr } from "./depuis-api";
import { nom, pluriel } from "./TourneeNoms";
import { BOUTON, BOUTON_CLAIR, Bloc, CHAMP, Compteur, demander, phrase } from "./TourneePieces";

/** What the technician must know before ringing the bell: this machine, then the rest of the place. */
export function BriefDeVisite({ machine, date }: { machine: FicheMachine; date: string }) {
  const { brief, erreur, lecture, lectureImpossible, lire, arreter } = useBrief(machine.id, date);
  const faits = brief?.faits;
  const repetee = faits?.pieceRepetee;
  const ailleurs = faits?.tantQueTuEsLa;
  return (
    <Bloc picto="historique" titre="Brief" aide="Every line comes from a past visit. No AI writes here.">
      {erreur ? (
        <p role="alert" className="text-[15px]">
          {erreur.message}
        </p>
      ) : !brief || !faits ? (
        <p className="text-[15px] text-secondaire">The brief is coming.</p>
      ) : (
        <>
          {repetee ? (
            <p className="border-l-[3px] border-vermilion pl-3 text-[17px] leading-snug font-semibold">
              {nom(repetee.piece)}: replaced {repetee.fois} times, last on {jourFr(repetee.derniere)}. Find the cause before changing
              it again.
            </p>
          ) : null}
          <ul className="flex flex-col gap-1.5 text-[15px] leading-snug">
            <li>
              {brief.nbVisites === 0
                ? "First visit on this machine since December 2024."
                : `This machine: ${pluriel(brief.nbVisites, "visit")} by ${pluriel(brief.nbTechniciens, "technician")} since December 2024.`}
            </li>
            {faits.panneNonReglee ? <li>Still open: the breakdown of {jourFr(faits.panneNonReglee)} was never settled.</li> : null}
            {ailleurs ? (
              <li>
                Same place: the {nom(ailleurs.type ?? "machine").toLowerCase()} broke down {ailleurs.nbPannes} times in 12 months.
                Have a look while you are there.
              </li>
            ) : null}
          </ul>
          {brief.visites.length > 0 ? (
            <details className="text-[14px]">
              <summary className="min-h-11 content-center font-semibold">Last visits</summary>
              <ul className="flex flex-col gap-2 pt-1">
                {[...brief.visites].reverse().map((v) => (
                  <li key={v.source} title={`Source: visit ${v.source}`} className="leading-snug">
                    <span className="font-semibold">
                      {jourFr(v.date)}
                      {v.technicien ? `, ${v.technicien}` : ""}
                    </span>
                    <br />
                    <span lang="fr" data-langue-fixe className="text-secondaire">
                      {v.compteRendu ?? "Aucun compte rendu."}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
          <button type="button" onClick={lecture ? arreter : lire} className={BOUTON_CLAIR}>
            {lecture ? "Stop" : "Listen to the brief, in French"}
          </button>
          {lectureImpossible ? <p className="text-[13px] text-secondaire">This device has no French voice.</p> : null}
        </>
      )}
    </Bloc>
  );
}

/** The parts that settled this kind of breakdown, and whether the van has them. */
export function PiecesPourLaVisite({
  machine,
  symptome,
  date,
  combien,
}: {
  machine: FicheMachine;
  symptome: string | null;
  date: string;
  combien: (ref: string) => number;
}) {
  const [reponse, setReponse] = useState<PropositionsResponse | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  useEffect(() => {
    const abandon = new AbortController();
    demander<PropositionsResponse>(
      "/api/propositions",
      { fiche: { client: null, machine, symptome }, date },
      abandon.signal,
    ).then(setReponse, (cause) => !abandon.signal.aborted && setErreur(phrase(cause)));
    return () => abandon.abort();
  }, [machine, symptome, date]);
  const pieces = reponse?.pieces ?? [];
  return (
    <Bloc picto="piece" titre="Likely parts" aide="Counted on past breakdowns of this type and this brand.">
      {erreur ? <p role="alert">{erreur}</p> : null}
      {!reponse && !erreur ? <p className="text-[15px] text-secondaire">PROME is counting.</p> : null}
      {reponse && pieces.length === 0 ? <p className="text-[15px] text-secondaire">{en(reponse.raison) || "No past case."}</p> : null}
      <ul className="flex flex-col">
        {pieces.map((p) => {
          const aBord = combien(p.ref);
          return (
            <li key={p.ref} className="flex items-baseline justify-between gap-3 border-t border-trait py-2.5 first:border-t-0">
              <span className="min-w-0 text-[15px] leading-snug font-medium">
                {nom(p.libelle)}
                <span className={aBord > 0 ? "block text-keep-texte" : "block font-normal text-secondaire"}>
                  {aBord > 0 ? `In your van: ${aBord}` : `Not in your van. ${p.magasin.site} warehouse: ${p.magasin.quantite}`}
                </span>
              </span>
              <span className="shrink-0 text-[13px] text-secondaire tabular-nums">{p.casSemblables} cases</span>
            </li>
          );
        })}
      </ul>
    </Bloc>
  );
}

const RESULTATS: Record<string, string> = {
  resolu: "Fixed",
  piece_a_commander: "Part to order",
  non_resolu: "Not fixed",
  devis_a_faire: "Quote to write",
};

const duree = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`);

/** The end of the visit: one spoken sentence, the parts used, the photos. The technician approves. */
export function RapportDeVisite({
  machineId,
  combien,
  onValider,
}: {
  machineId: string;
  combien: (ref: string) => number;
  onValider: (utilisees: { ref: string; libelle: string; nombre: number }[], photos: number) => void;
}) {
  const r = useCompteRendu(machineId);
  const champ = useId();
  const [photos, setPhotos] = useState<string[]>([]);
  const [ajustees, setAjustees] = useState<Record<string, number>>({});
  const cr = r.compteRendu;
  const dites = cr ? [cr.piece, ...cr.autresPieces].filter((p): p is CompteRenduPiece => p !== null) : [];
  const aPreciser = dites.filter((p) => p.ref === null && p.candidats.length > 0);
  const utilisees = dites.flatMap((p) => (p.ref ? [{ ref: p.ref, libelle: p.libelle, nombre: ajustees[p.ref] ?? 1 }] : []));

  function ecrire(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const texte = String(new FormData(e.currentTarget).get("rapport") ?? "").trim();
    if (texte) r.envoyerTexte(texte);
  }
  function photographier(e: ChangeEvent<HTMLInputElement>) {
    const prises = [...(e.target.files ?? [])].map((f) => URL.createObjectURL(f));
    setPhotos((avant) => [...avant, ...prises]);
    e.target.value = "";
  }

  return (
    <Bloc picto="micro" titre="Report" aide="Say what you did, in French. PROME fills in the report, you approve it.">
      {r.etat === "ecoute" ? (
        <button type="button" onClick={r.terminer} className={BOUTON}>
          I am done
        </button>
      ) : (
        <button type="button" onClick={r.dicter} disabled={r.etat === "calcul"} className={cr ? BOUTON_CLAIR : BOUTON}>
          {r.etat === "calcul" ? "PROME writes the report" : cr ? "Dictate again" : "Dictate the report"}
        </button>
      )}
      {r.etat === "ecoute" ? (
        <p aria-live="polite" lang="fr" data-langue-fixe className="text-[16px] leading-snug">
          {r.texte || "…"}
        </p>
      ) : null}
      {r.erreur ? (
        <p role="alert" className="border-l-[3px] border-reject pl-3 text-[15px]">
          {r.erreur.message}
        </p>
      ) : null}

      {!cr && r.etat !== "ecoute" && r.etat !== "calcul" ? (
        <form onSubmit={ecrire} className="flex flex-col gap-2">
          <label htmlFor={champ} className="text-[13px] text-secondaire">
            No microphone: type it
          </label>
          <textarea
            id={champ}
            name="rapport"
            rows={2}
            maxLength={2000}
            lang="fr"
            defaultValue="Pompe de vidange changée, le bac était entartré, une heure dix."
            className={`${CHAMP} py-2.5`}
          />
          <button type="submit" className={BOUTON_CLAIR}>
            Write the report
          </button>
        </form>
      ) : null}

      {cr ? (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[15px] leading-snug">
            <dt className="text-secondaire">Outcome</dt>
            <dd className="font-semibold">{cr.resultat ? (RESULTATS[cr.resultat] ?? cr.resultat) : "Not said"}</dd>
            <dt className="text-secondaire">Cause</dt>
            <dd lang="fr" data-langue-fixe>
              {cr.cause ?? "…"}
            </dd>
            <dt className="text-secondaire">Time</dt>
            <dd>{cr.dureeMin ? duree(cr.dureeMin) : "Not said"}</dd>
          </dl>
          <p lang="fr" data-langue-fixe className="border-l-[3px] border-trait pl-3 text-[15px] leading-snug">
            {cr.texte}
          </p>
          {cr.questionsAPoser[0] ? (
            <p lang="fr" data-langue-fixe className="text-[15px] font-semibold text-vermilion-texte">
              {cr.questionsAPoser[0]}
            </p>
          ) : null}
          {aPreciser.flatMap((p) =>
            p.candidats.map((c) => (
              <button key={c.ref} type="button" onClick={() => r.choisirPiece(c.ref)} className={`${BOUTON_CLAIR} justify-between text-left`}>
                <span>{nom(c.libelle)}</span>
                <span className="text-[13px] font-normal text-secondaire">In your van: {combien(c.ref)}</span>
              </button>
            )),
          )}

          {utilisees.length > 0 ? (
            <div className="flex flex-col gap-1">
              <h3 className="text-[15px] font-semibold">Parts used</h3>
              {utilisees.map((p) => (
                <div key={p.ref} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 text-[15px] leading-snug">{nom(p.libelle)}</span>
                  <Compteur nom={nom(p.libelle)} valeur={p.nombre} onChange={(n) => setAjustees((a) => ({ ...a, [p.ref]: n }))} />
                </div>
              ))}
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <label className={`${BOUTON_CLAIR} cursor-pointer focus-within:outline-2`}>
              Add photos
              <input type="file" accept="image/*" capture="environment" multiple onChange={photographier} className="sr-only" />
            </label>
            {photos.length > 0 ? (
              <ul className="grid grid-cols-3 gap-2">
                {photos.map((src, i) => (
                  <li key={src}>
                    {/* A local preview: the file never leaves the phone, so there is nothing to optimise. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Photo ${i + 1} of the visit`} className="aspect-square w-full rounded-lg object-cover" />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <button
            type="button"
            disabled={aPreciser.length > 0}
            onClick={() => {
              r.valider();
              onValider(utilisees, photos.length);
            }}
            className={BOUTON}
          >
            {aPreciser.length > 0 ? "Pick the part first" : "Approve the report"}
          </button>
        </div>
      ) : null}
    </Bloc>
  );
}

/** English words of a jury, put into the French of the files. Longest first. */
const MOTS: [RegExp, string][] = [
  [/ice (machine|maker)/gi, "machine à glaçons"],
  [/no longer makes ice|(doesn't|does not|won't) make ice|stopped making ice/gi, "ne fait plus de glace"],
  [/dish ?washer/gi, "lave-vaisselle"],
  [/(cold room|walk-in)/gi, "chambre froide"],
  [/display (case|fridge)/gi, "vitrine réfrigérée"],
  [/\b(fridge|refrigerator)\b/gi, "armoire réfrigérée"],
  [/\boven\b/gi, "four"],
  [/no longer cools?|(is not|isn't|not) cooling/gi, "ne refroidit plus"],
  [/no longer heats?|(is not|isn't|not) heating/gi, "ne chauffe plus"],
  [/\b(leaks|leaking|is leaking)\b/gi, "fuit"],
];
const enFrancais = (texte: string) => MOTS.reduce((t, [motif, mot]) => t.replace(motif, mot), texte);

const EXEMPLES = ["Comment réparer une machine à glaçons qui ne fait plus de glace ?", "Le lave-vaisselle fuit, par quoi je commence ?"];

/** For a junior: the memory of the company answers. Every line is a past visit. */
export function DemanderAProme({ machineId }: { machineId: string | null }) {
  const champ = useId();
  const [reponse, setReponse] = useState<QuestionResponse | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [texte, setTexte] = useState("");

  async function poser(question: string) {
    if (!question.trim() || enCours) return;
    setTexte(question);
    setEnCours(true);
    setErreur(null);
    try {
      setReponse(await demander<QuestionResponse>("/api/questions", { texte: enFrancais(question), machineId: machineId ?? undefined }));
    } catch (cause) {
      setErreur(phrase(cause));
    } finally {
      setEnCours(false);
    }
  }

  return (
    <Bloc picto="outil" titre="Ask PROME" aide="How did the others repair it? The answer comes from past visits, never made up.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void poser(texte);
        }}
        className="flex flex-col gap-2"
      >
        <label htmlFor={champ} className="sr-only">
          Your question
        </label>
        <input
          id={champ}
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          maxLength={500}
          placeholder="How do I repair an ice machine that no longer makes ice?"
          className={CHAMP}
        />
        <button type="submit" disabled={enCours || !texte.trim()} className={BOUTON_CLAIR}>
          {enCours ? "PROME is reading the visits" : "Ask"}
        </button>
      </form>
      {!reponse && !erreur ? (
        <div className="flex flex-col">
          {EXEMPLES.map((q) => (
            <button
              key={q}
              type="button"
              lang="fr"
              data-langue-fixe
              onClick={() => void poser(q)}
              className="min-h-11 text-left text-[14px] leading-snug underline decoration-trait underline-offset-4"
            >
              {q}
            </button>
          ))}
        </div>
      ) : null}
      {erreur ? <p role="alert">{erreur}</p> : null}
      {reponse ? (
        <div role="status" className="flex flex-col gap-3 text-[15px] leading-snug">
          {reponse.nbCas > 0 ? (
            <p>
              <span className="font-semibold">
                {reponse.nbCas} past repairs{reponse.memePanne ? " of the same breakdown" : " on this type of machine"}.
              </span>{" "}
              Check in this order:
            </p>
          ) : (
            <p>No past repair found.</p>
          )}
          <ol className="flex flex-col">
            {reponse.pieces.map((p, i) => (
              <li key={p.libelle} className="flex items-baseline gap-3 border-t border-trait py-2">
                <span aria-hidden className="titre w-5 text-[20px]">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 font-medium">{nom(p.libelle)}</span>
                <span className="text-[13px] text-secondaire tabular-nums">
                  {p.cas} of {reponse.nbCas}
                </span>
              </li>
            ))}
          </ol>
          {reponse.exemples.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className="font-semibold">What colleagues wrote</h3>
              {reponse.exemples.map((e) => (
                <p key={e.visite} title={`Source: visit ${e.visite}`} className="border-l-[3px] border-trait pl-3 text-[14px]">
                  <span className="text-secondaire">{jourFr(e.date)}</span>
                  <br />
                  <span lang="fr" data-langue-fixe>
                    {e.compteRendu ?? e.motsDuClient}
                  </span>
                  <br />
                  <span className="font-semibold">
                    Fixed on {jourFr(e.piece.poseeLe)} with: {nom(e.piece.libelle)}
                  </span>
                </p>
              ))}
            </div>
          ) : null}
          {reponse.question ? (
            <p lang="fr" data-langue-fixe className="font-semibold text-vermilion-texte">
              {reponse.question}
            </p>
          ) : null}
        </div>
      ) : null}
    </Bloc>
  );
}
