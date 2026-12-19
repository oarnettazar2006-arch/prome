// The technician picks a reference in the draft. Prome never picks for them.
import type { CompteRendu, CompteRenduPiece } from "../api/types.ts";

const TO_CONFIRM = "(référence à confirmer)";

/** The draft with this reference chosen, in its fields and in its text. A reference nobody offered changes nothing. */
export function choosePart(report: CompteRendu, ref: string): CompteRendu {
  const all = [report.piece, ...report.autresPieces];
  const offers = (p: CompteRenduPiece | null) => p?.candidats.some((c) => c.ref === ref) ?? false;
  // The part still to confirm first: the same reference may also be offered by a part already settled.
  const index = [all.findIndex((p) => p?.certitude === "a_confirmer" && offers(p)), all.findIndex(offers)].find((i) => i >= 0);
  if (index === undefined) return report;

  const piece = all[index]!;
  const before = `${piece.libelle} ${piece.ref ? `(${piece.ref})` : TO_CONFIRM}`;
  // « Ventilateur évaporateur ou Ventilateur condenseur »: the choice also says which one it was.
  const libelle = piece.libelle.includes(" ou ") ? piece.candidats.find((c) => c.ref === ref)!.libelle : piece.libelle;
  const chosen: CompteRenduPiece = { ...piece, ref, libelle, certitude: "sure" };
  const [first, ...others] = all.map((p, i) => (i === index ? chosen : p));
  return {
    ...report,
    piece: first,
    autresPieces: others.filter((p) => p !== null),
    texte: report.texte.replace(before, `${libelle} (${ref})`),
    questionsAPoser: report.questionsAPoser.filter((q) => !(q.startsWith("Quelle référence") && q.includes(ref))),
  };
}
