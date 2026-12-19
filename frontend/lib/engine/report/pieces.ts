// « La pompe » to a catalogue reference, through the brand of the machine and its own history.
// Several references possible: they are listed, never chosen.
import { getAllVisits, getMachine, getParts, getPart, getVisitsOfMachine, norm } from "../../data/index.ts";
import type { Machine, Part } from "../../data/index.ts";
import type { CompteRenduPiece, PieceCandidate } from "../../api/types.ts";
import { dateParlee, familleDe, refsChangees } from "../recurrence.ts";
import { EXPORT_DAY } from "../severity.ts";
import { editDistance } from "../call/vocabulary.ts";

/** What a technician says, by family of part. Longest words first. */
const WORDS: [word: string, families: string[]][] = [
  ["ventilateur evaporateur", ["VEVAP"]],
  ["ventilo evaporateur", ["VEVAP"]],
  ["ventilateur condenseur", ["VCOND"]],
  ["ventilo condenseur", ["VCOND"]],
  ["ventilateur", ["VEVAP", "VCOND"]],
  ["ventilo", ["VEVAP", "VCOND"]],
  ["pompe de vidange", ["POMPE"]],
  ["pompe", ["POMPE"]],
  // Whisper often drops the last letter of a short word.
  ["pomp", ["POMPE"]],
  ["electrovanne", ["ELECV"]],
  ["electro vanne", ["ELECV"]],
  ["compresseur", ["COMP"]],
  ["regulateur", ["REGUL"]],
  ["carte de commande", ["REGUL"]],
  ["carte electronique", ["REGUL"]],
  ["resistance de degivrage", ["RESIS"]],
  ["resistance", ["RESIS", "GENVA"]],
  ["sonde", ["SONDE"]],
  ["thermostat", ["THERM"]],
  ["joint", ["JOINT"]],
  ["detendeur", ["DETEN"]],
  ["filtre", ["FILTR"]],
  ["recharge de fluide", ["FLUID"]],
  ["fluide", ["FLUID"]],
  ["contacteur", ["CONTA"]],
  ["condensateur", ["CONDO"]],
  ["charniere", ["CHARN"]],
  ["bras de lavage", ["BRAS"]],
  ["surchauffeur", ["SURCH"]],
  ["generateur de vapeur", ["GENVA"]],
  ["moteur d extraction", ["MOTEX"]],
]; // prettier-ignore

/** One word of the dictation is the word of the list, give or take one letter: Whisper writes « détendeux ». */
const sameWord = (said: string, word: string): boolean => {
  const plural = said.length > 4 && said.endsWith("s") ? said.slice(0, -1) : said;
  if (said === word || plural === word) return true;
  if (word.length < 6) return false;
  const room = word.length >= 13 ? 2 : 1;
  return editDistance(plural, word) <= room || editDistance(said, word) <= room;
};

/** What was said, word by word: each group is one spoken part, with every family it may mean (« le ventilateur »: two). */
export function groupsSaid(text: string): string[][] {
  const tokens = norm(text).split(" ").filter(Boolean);
  const out: string[][] = [];
  for (let i = 0; i < tokens.length; i++) {
    for (const [word, families] of WORDS) {
      const parts = word.split(" ");
      if (parts.every((p, k) => tokens[i + k] !== undefined && sameWord(tokens[i + k], p))) {
        if (!out.some((g) => g.join() === families.join())) out.push(families);
        i += parts.length - 1;
        break;
      }
    }
  }
  return out;
}

/** A reference read out loud or written in full: « POMPE-FRI-142 ». */
export function refSaid(text: string): Part | null {
  for (const m of text.matchAll(/\b([A-Za-z]{4,5})[-\s]([A-Za-z]{3})[-\s](\d{3})\b/g)) {
    const part = getPart(`${m[1]}-${m[2]}-${m[3]}`.toUpperCase());
    if (part) return part;
  }
  return null;
}

// ---------- catalogue and history ----------

const typeBrandUses = new Map<string, Map<string, number>>();

/** How often each reference was changed, by type and brand of machine, over the whole history. */
function usesFor(machine: Machine): Map<string, number> {
  const key = `${machine.type}|${machine.marque}`;
  let counts = typeBrandUses.get(key);
  if (counts) return counts;
  counts = new Map();
  for (const v of getAllVisits()) {
    if (!v.machineId || getMachine(v.machineId)?.type !== machine.type) continue;
    for (const ref of refsChangees(v)) {
      const part = getPart(ref);
      if (!part || (part.marque !== "" && part.marque !== machine.marque)) continue;
      counts.set(ref, (counts.get(ref) ?? 0) + 1);
    }
  }
  typeBrandUses.set(key, counts);
  return counts;
}

function familyLabel(part: Part): string {
  return part.libelle
    .replace(/\s+\d+$/, "")
    .replace(new RegExp(`\\s+${part.marque}$`), "")
    .trim();
}

/** Parts of a family that fit the brand of the machine (the parts without brand fit every machine). */
function fitting(family: string, machine: Machine): Part[] {
  return getParts().filter((p) => p.famille === family && (p.marque === "" || p.marque === machine.marque));
}

/** The references changed on this machine in a family, most recent first, with their last date. */
function history(family: string, machineId: string): { ref: string; date: string }[] {
  const last = new Map<string, string>();
  for (const v of getVisitsOfMachine(machineId)) {
    if (!v.date || v.date >= EXPORT_DAY) continue;
    for (const ref of refsChangees(v)) {
      if (familleDe(ref) === family && (last.get(ref) ?? "") < v.date) last.set(ref, v.date);
    }
  }
  return [...last].map(([ref, date]) => ({ ref, date })).sort((a, b) => b.date.localeCompare(a.date));
}

/** Where the part is found: one reference when the machine says so, several when it does not. */
export function resolvePiece(family: string, machine: Machine, said: Part | null): CompteRenduPiece | null {
  const fits = fitting(family, machine);
  const any = said && familleDe(said.ref) === family ? said : (fits[0] ?? null);
  if (!any) return null;
  const libelle = familyLabel(any);
  const asked = (p: Part, raison: string): PieceCandidate => ({ ref: p.ref, libelle: p.libelle, raison });

  if (said && familleDe(said.ref) === family)
    return { ref: said.ref, libelle, certitude: "sure", candidats: [asked(said, "Référence dite par le technicien")] };

  const past = history(family, machine.id).filter((h) => getPart(h.ref));
  if (past.length === 1) {
    const p = getPart(past[0].ref)!;
    return {
      ref: p.ref,
      libelle,
      certitude: "sure",
      candidats: [asked(p, `Déjà posée sur cette machine ${dateParlee(past[0].date, EXPORT_DAY)}`)],
    };
  }
  if (past.length > 1) {
    return {
      ref: null,
      libelle,
      certitude: "a_confirmer",
      candidats: past.slice(0, 3).map((h) => asked(getPart(h.ref)!, `Posée sur cette machine ${dateParlee(h.date, EXPORT_DAY)}`)),
    };
  }
  if (fits.length === 1) {
    return { ref: fits[0].ref, libelle, certitude: "sure", candidats: [asked(fits[0], "Seule référence de cette marque")] };
  }
  const counts = usesFor(machine);
  const ranked = fits
    .map((p) => ({ p, n: counts.get(p.ref) ?? 0 }))
    .sort((a, b) => b.n - a.n || a.p.ref.localeCompare(b.p.ref))
    .slice(0, 3);
  return {
    ref: null,
    libelle,
    certitude: "a_confirmer",
    candidats: ranked.map(({ p, n }) =>
      asked(p, n > 0 ? `Souvent posée sur ${machine.type?.toLowerCase() ?? "ce type de machine"} ${machine.marque ?? ""}`.trim() : "Référence de cette marque"),
    ),
  };
}
