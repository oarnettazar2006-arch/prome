// « Comment on répare une machine à glaçons qui ne fait plus de glace ? »
// A junior asks, the memory of the company answers: the parts that settled the same fault, and what colleagues wrote.
// No model writes here. Nothing is invented: every line of the answer is a past visit that can be opened.
import { getAllVisits, getMachine, getPart } from "../data/index.ts";
import type { PieceVue, QuestionResponse } from "../api/types.ts";
import { symptomSaid } from "./call/rules.ts";
import { brandsSaid, typesSaid } from "./call/vocabulary.ts";
import { RequestError } from "./errors.ts";
import { casesFromData } from "./parts.ts";
import { DEFAULT_DATE } from "./propositions.ts";
import { similarBreakdowns } from "./similar/index.ts";
import { sensesOf } from "./similar/senses.ts";

const MAX_LETTERS = 500;
const SHOWN = 3;
/** Under this, the breakdowns with the same meaning are too few: every breakdown of the machine type is counted. */
const ENOUGH = 10;

/** « Pompe de vidange Frigonord 142 » and « Pompe de vidange Kalda 100 » are one answer when no brand was said. */
function nameOf(ref: string, withBrand: boolean): string {
  const part = getPart(ref);
  if (!part || withBrand) return part?.libelle ?? ref;
  return part.libelle.replace(part.marque, "").replace(/\s+\d+$/, "").replace(/\s+/g, " ").trim();
}

export function repondre(body: unknown): QuestionResponse {
  const { texte, machineId } = (body ?? {}) as { texte?: unknown; machineId?: unknown };
  if (typeof texte !== "string" || texte.trim() === "" || texte.length > MAX_LETTERS)
    throw new RequestError("entree_invalide", `Pose ta question en quelques mots, ${MAX_LETTERS} lettres au plus.`);
  const here = typeof machineId === "string" ? getMachine(machineId) : null;

  const said = typesSaid(texte);
  // « Comment je répare ça ? », in front of a machine: that machine.
  const types = said.length > 0 ? said : here?.type ? [here.type] : [];
  const sameMachine = here !== null && (said.length === 0 || said.includes(here.type ?? ""));
  const marque = brandsSaid(texte)[0] ?? (sameMachine ? here.marque : null);
  const symptome = symptomSaid(texte);
  const compris = { type: types.length === 1 ? types[0] : null, marque, symptome };
  if (types.length === 0)
    return { compris, nbCas: 0, memePanne: false, pieces: [], exemples: [], question: "De quelle machine parles-tu ?" };

  const all = casesFromData().filter(
    (c) => c.date < DEFAULT_DATE && types.includes(c.type) && (marque === null || c.marque === marque),
  );
  const meant = symptome ? sensesOf(symptome, types[0]) : new Set<string>();
  const same = all.filter((c) => c.symptome && [...sensesOf(c.symptome, c.type)].some((s) => (meant as Set<string>).has(s)));
  const memePanne = same.length >= ENOUGH;
  const cases = memePanne ? same : all;

  const count = new Map<string, PieceVue>();
  for (const c of cases) {
    const libelle = nameOf(c.ref, marque !== null);
    const known = count.get(libelle) ?? { ref: marque !== null ? c.ref : null, libelle, cas: 0 };
    count.set(libelle, { ...known, cas: known.cas + 1 });
  }

  const found = symptome
    ? types.flatMap((type) => similarBreakdowns({ symptom: symptome, type, marque, before: DEFAULT_DATE }, null).list)
    : [];
  const wanted = new Set(found.slice(0, SHOWN).map((e) => e.visite));
  const reports = new Map(getAllVisits().filter((v) => wanted.has(v.id)).map((v) => [v.id, v.compteRendu]));

  return {
    compris,
    nbCas: cases.length,
    memePanne,
    pieces: [...count.values()].sort((a, b) => b.cas - a.cas || a.libelle.localeCompare(b.libelle, "fr")).slice(0, SHOWN),
    exemples: found.slice(0, SHOWN).map((e) => ({ ...e, compteRendu: reports.get(e.visite) ?? null })),
    question: symptome ? null : "Que fait la machine, ou que ne fait-elle plus ?",
  };
}
