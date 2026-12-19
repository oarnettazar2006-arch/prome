// Next.js calls `register` once when a server starts, before it answers anyone.
// Prome reads its files and passes its exams here, so the first call of the day is not a slow one.
// In development nothing is prepared: see lib/shared.ts. `PROME_PREPARE=0` turns it off.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  if (process.env.PROME_PREPARE === "0") return;
  try {
    const { prepare } = await import("./lib/engine/learning/journal");
    const { pertes } = await import("./lib/engine/pertes");
    prepare();
    pertes();
  } catch {
    // The routes compute the same thing at the first request: a failure here must not stop the server.
    console.error("Prome: preparation at startup failed, the first request will compute.");
  }
}
