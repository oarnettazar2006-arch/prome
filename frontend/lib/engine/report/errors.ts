// Refusals of POST /api/comptes-rendus that POST /api/appels does not have.
const ERRORS = {
  identifiant_invalide: [400, "Indiquez la machine du compte rendu."],
  machine_inconnue: [404, "Cette machine n'est pas dans le parc."],
} as const satisfies Record<string, readonly [number, string]>;

export class ReportError extends Error {
  readonly code: keyof typeof ERRORS;

  constructor(code: keyof typeof ERRORS) {
    super(code);
    this.code = code;
  }
}

export function reportError(error: ReportError): Response {
  const [status, message] = ERRORS[error.code];
  return Response.json({ error: { code: error.code, message } }, { status });
}
