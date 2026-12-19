#!/usr/bin/env node
// Vérifie l'app en ligne : la page d'accueil et /api/health répondent 200.
// Usage : node scripts/prod.mjs [--commit <sha>] [--attendre]
//   --commit <sha> : vérifie aussi que la prod sert ce commit (champ « commit » de /api/health).
//   --attendre     : réessaie toutes les 20 s, 6 min au plus (le temps d'un déploiement Vercel).
// URL lue dans AGENTS.md, partie 11 (« En ligne : `https://...` »), ou dans la variable PROD_URL.
// Écrit le résultat dans .kaoly-tmp/prod.txt. Code de sortie 1 si la prod ne répond pas comme prévu.
// Appelé par le skill kaoly-push (étape 10) et avant la soumission.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const racine = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).stdout?.trim() || process.cwd();
const args = process.argv.slice(2);
const iCommit = args.indexOf("--commit");
const commit = iCommit !== -1 ? (args[iCommit + 1] || "").trim() : "";
const attendre = args.includes("--attendre");

let url = process.env.PROD_URL || "";
if (!url) {
  try {
    const m = readFileSync(join(racine, "AGENTS.md"), "utf8").match(/En ligne : `(https?:\/\/[^`\s]+)`/);
    url = m ? m[1] : "";
  } catch { /* pas d'AGENTS.md */ }
}
if (!url) {
  console.log("URL absente : remplis AGENTS.md, partie 11 (En ligne : `https://...`), ou passe PROD_URL.");
  process.exit(1);
}
url = url.replace(/\/+$/, "");

async function lire(chemin) {
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(url + chemin, { signal: ctrl.signal, headers: { "cache-control": "no-cache" }, redirect: "follow" });
    return { statut: r.status, texte: await r.text() };
  } catch (e) {
    return { statut: 0, texte: String(e?.message || e) };
  } finally {
    clearTimeout(minuteur);
  }
}

async function essai() {
  const [accueil, sante] = await Promise.all([lire("/"), lire("/api/health")]);
  let servi = null;
  try { servi = JSON.parse(sante.texte).commit ?? null; } catch { servi = null; }
  const okCommit = !commit || servi === commit || (typeof servi === "string" && servi.length >= 7 && commit.length >= 7 && (servi.startsWith(commit) || commit.startsWith(servi)));
  return {
    ok: accueil.statut === 200 && sante.statut === 200 && okCommit,
    accueil: accueil.statut,
    sante: sante.statut,
    servi,
    okCommit,
  };
}

const limite = Date.now() + (attendre ? 6 * 60 * 1000 : 0);
let r = await essai();
while (!r.ok && Date.now() < limite) {
  console.log(`En attente : accueil ${r.accueil}, santé ${r.sante}, commit servi ${r.servi ?? "inconnu"}.`);
  await new Promise((ok) => setTimeout(ok, 20000));
  r = await essai();
}

const lignes = [
  `URL : ${url}`,
  `Accueil : ${r.accueil || "pas de réponse"}`,
  `Santé (/api/health) : ${r.sante || "pas de réponse"}`,
  `Commit servi : ${r.servi ?? "inconnu"}${commit ? ` (attendu : ${commit.slice(0, 7)})` : ""}`,
  r.ok ? "OK : l'app en ligne répond." : "ÉCHEC : l'app en ligne ne répond pas comme prévu. Priorité 1 (AGENTS.md, partie 6).",
];
if (!r.ok && commit && r.accueil === 200 && r.sante === 200 && !r.okCommit) {
  lignes.push("La prod répond mais sert un autre commit : déploiement en cours, bloqué ou en échec. Regarde l'onglet Deployments de Vercel.");
}
try {
  mkdirSync(join(racine, ".kaoly-tmp"), { recursive: true });
  writeFileSync(join(racine, ".kaoly-tmp", "prod.txt"), lignes.join("\n") + "\n", "utf8");
} catch { /* trace facultative */ }
console.log(lignes.join("\n"));
process.exit(r.ok ? 0 : 1);
