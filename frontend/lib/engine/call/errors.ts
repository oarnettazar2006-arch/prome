// Every refusal of POST /api/appels, with the sentence shown to the user.
const ERRORS = {
  requete_invalide: [400, "Envoyez un enregistrement ou un texte."],
  texte_vide: [400, "Aucun mot reçu. Parlez, puis raccrochez."],
  texte_trop_long: [413, "Le texte dépasse 2 000 caractères."],
  audio_trop_long: [413, "L'enregistrement est trop long. Envoyez le texte du micro du navigateur."],
  audio_illisible: [415, "Cet enregistrement n'est pas lisible."],
  voix_absente: [422, "Aucune voix audible. Rapprochez-vous du micro."],
  trop_de_demandes: [429, "Trop d'appels à la fois. Réessayez dans une minute."],
  mac_injoignable: [503, "Le Mac ne répond pas. Envoyez le texte du micro du navigateur."],
  mac_occupe: [503, "Le Mac travaille déjà pour un autre appel. Envoyez le texte du micro du navigateur."],
  erreur_interne: [500, "L'appel n'a pas pu être traité. Réessayez."],
} as const satisfies Record<string, readonly [number, string]>;

export type CallErrorCode = keyof typeof ERRORS;

export class CallError extends Error {
  readonly code: CallErrorCode;

  constructor(code: CallErrorCode) {
    super(code);
    this.code = code;
  }
}

/** The answer for any error. An unexpected one is logged by name only: never the words of a call. */
export function errorResponse(error: unknown): Response {
  const code = error instanceof CallError ? error.code : "erreur_interne";
  if (!(error instanceof CallError)) console.error("POST /api/appels:", error instanceof Error ? error.name : "unknown");
  const [status, message] = ERRORS[code];
  return Response.json({ error: { code, message } }, { status });
}
