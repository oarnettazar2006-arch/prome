import { Suspense, type CSSProperties } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ChevronDown } from "lucide-react";
import { Chiffre } from "@/components/prome/Chiffre";
import { Coquille } from "@/components/prome/Coquille";
import { Embleme } from "@/components/prome/Embleme";
import { Attente, Erreur } from "@/components/prome/Etats";
import { RefaireExamen } from "@/components/prome/RefaireExamen";
import { milliers } from "@/components/prome/depuis-api";
import type {
  ControleHarness,
  DroitHarness,
  ExamenHarness,
  HarnessResponse,
  NiveauDroit,
  OutilHarness,
} from "@/lib/api/types";
import { harness } from "@/lib/harness/index";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "PROME · Sous le capot" };

/** The engine writes "Prome", the screens write "PROME". */
function prome(texte: string): string {
  return texte.replace(/\bProme\b/g, "PROME");
}

/** The gap of a failed case names the results by their code: show the words instead. */
const RESULTATS: Record<string, string> = {
  resolu: "résolu",
  piece_a_commander: "pièce à commander",
  non_resolu: "non résolu",
  devis_a_faire: "devis à faire",
};

function ecartLisible(ecart: string): string {
  return prome(ecart).replace(/\b[a-z]+(?:_[a-z]+)*\b/g, (mot) => RESULTATS[mot] ?? mot);
}

function Titre({ id, titre, detail }: { id: string; titre: string; detail: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 id={id} className="titre text-[34px]">
        {titre}
      </h2>
      <p className="max-w-[68ch] text-[17px] leading-normal text-secondaire">{detail}</p>
    </div>
  );
}

/** The three figures of the exam, read from the answer of the engine. */
function Chiffres({ examen }: { examen: ExamenHarness }) {
  const source = `${examen.cas} appels et dictées écrits à la main avec leur réponse attendue, mesuré par l'app (GET /api/harness)`;
  const chiffres = [
    {
      valeur: `${examen.justes} sur ${examen.cas}`,
      texte: "appels et dictées traités comme attendu.",
      detail: `Refait en ${examen.dureeMs} ms`,
    },
    {
      valeur: String(examen.mauvaisClients),
      texte: `${examen.mauvaisClients > 1 ? "erreurs" : "erreur"} de client pendant l'examen.`,
      detail: "Dans le doute, il pose une question",
    },
    {
      valeur: String(examen.piecesInventees),
      texte: `${examen.piecesInventees > 1 ? "pièces inventées" : "pièce inventée"} pendant l'examen.`,
      detail: "Une pièce vient du catalogue",
    },
  ];
  return (
    <ul
      className="grid border-b border-trait md:grid-cols-3"
      style={{ "--taille-chiffre": "64px" } as CSSProperties}
    >
      {chiffres.map((c) => (
        <li
          key={c.detail}
          className="flex flex-col gap-1 border-t border-trait px-5 py-6 first:border-t-0 md:border-t-0 md:border-l md:px-8 md:first:border-l-0"
        >
          <div className="flex flex-wrap items-baseline gap-x-3">
            <Chiffre cle valeur={c.valeur} source={source} className="no-underline" />
            <span className="etiquette text-texte">Mesuré</span>
          </div>
          <p className="max-w-[26ch] text-[17px] leading-snug font-medium">{c.texte}</p>
          <p className="etiquette text-secondaire">{c.detail}</p>
        </li>
      ))}
    </ul>
  );
}

/** One stroke per case, like the flutes of the glass. The failed ones stay visible, in vermilion. */
function Examen({ examen }: { examen: ExamenHarness }) {
  const heure = new Date(examen.faitLe).toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris" });
  const colonnes = examen.familles.map((f) => `minmax(0, ${f.cas}fr)`).join(" ");
  const echecs = examen.echecs ?? [];
  const avant = examen.familles.map((_, i) =>
    examen.familles.slice(0, i).reduce((total, f) => total + f.cas, 0),
  );
  return (
    <section aria-labelledby="titre-examen" className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <Titre
          id="titre-examen"
          titre="Il repasse son examen à chaque ouverture"
          detail={`${examen.cas} appels et dictées écrits à la main, pièges compris. Un trait par cas. Un cas raté passe en rouge. Dernier passage à ${heure}.`}
        />
        <RefaireExamen />
      </div>

      <ul
        key={examen.faitLe}
        className="grid gap-x-6 gap-y-3 lg:[grid-template-columns:var(--colonnes)]"
        style={{ "--colonnes": colonnes } as CSSProperties}
      >
        {examen.familles.map((f, i) => (
          <li
            key={f.nom}
            className="grid grid-cols-[9.5rem_1fr_2.5rem] items-center gap-x-3 lg:flex lg:flex-col lg:items-stretch lg:gap-2"
          >
            <span className="text-[15px] leading-tight lg:order-2 lg:text-[14px]">{f.nom}</span>
            <span aria-hidden className="flex h-7 gap-[5px] lg:order-1 lg:h-20 lg:justify-between">
              {Array.from({ length: f.cas }, (_, n) => (
                <span
                  key={n}
                  style={{ animationDelay: `${(avant[i] + n) * 14}ms` }}
                  className={cn(
                    "w-[6px] rounded-[1px] fill-mode-both motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-500",
                    n < f.justes ? "bg-texte" : "bg-vermilion",
                  )}
                />
              ))}
            </span>
            <span
              className={cn(
                "text-right font-mono text-[14px] lg:order-3 lg:text-left",
                f.justes < f.cas ? "text-vermilion-texte" : "text-secondaire",
              )}
            >
              {f.justes}/{f.cas}
            </span>
          </li>
        ))}
      </ul>

      {echecs.length > 0 ? (
        <div className="flex flex-col gap-4">
          <h3 className="etiquette text-vermilion-texte">Ce qu&apos;il rate encore</h3>
          <ul className="grid gap-x-10 gap-y-5 lg:grid-cols-3">
            {echecs.map((e) => (
              <li key={e.id} className="flex flex-col gap-1 border-l-[3px] border-vermilion pl-4">
                <p className="text-[17px] leading-snug font-medium">« {e.dit} »</p>
                <p className="text-[15px] leading-normal text-secondaire">{ecartLisible(e.ecart)}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        // A clean sheet says why it is not a blind measure (PR 33: 57 of 60, PR 34: the three faults fixed).
        <div className="flex max-w-[68ch] flex-col gap-1 border-l-[3px] border-keep pl-4">
          <p className="text-[17px] leading-snug font-medium">
            Cet examen a trouvé trois défauts le 19 décembre. Ils sont corrigés.
          </p>
          <p className="text-[15px] leading-normal text-secondaire">
            Le résultat n&apos;est donc plus une mesure à l&apos;aveugle. Une tournure jamais vue
            peut encore lui échapper.
          </p>
        </div>
      )}

      <p className="max-w-[68ch] text-[15px] leading-normal text-secondaire">
        Cet examen juge les règles et les contrôles de PROME. Il n&apos;appelle aucun modèle
        d&apos;IA.
      </p>
    </section>
  );
}

const NIVEAUX: { niveau: NiveauDroit; titre: string; onglet: string }[] = [
  { niveau: "seul", titre: "PROME le fait seul", onglet: "border-keep" },
  { niveau: "humain", titre: "Une personne décide", onglet: "border-vermilion" },
  { niveau: "jamais", titre: "Jamais", onglet: "border-texte" },
];

function Droits({ droits }: { droits: DroitHarness[] }) {
  return (
    <section aria-labelledby="titre-droits" className="flex flex-col gap-8">
      <Titre
        id="titre-droits"
        titre="Il propose, une personne décide"
        detail="Chaque route du moteur demande son droit avant d'agir. Touche une ligne pour lire la raison."
      />
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-3">
        {NIVEAUX.map(({ niveau, titre, onglet }) => (
          <div key={niveau} className="flex flex-col gap-3">
            <h3 className={cn("titre border-l-[3px] py-1 pl-4 text-[24px]", onglet)}>{titre}</h3>
            <ul className="flex flex-col">
              {droits
                .filter((d) => d.niveau === niveau)
                .map((d) => (
                  <li key={d.action} className="border-t border-trait first:border-t-0">
                    <details className="group">
                      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-[16px] leading-snug [&::-webkit-details-marker]:hidden">
                        {prome(d.action)}
                        <ChevronDown
                          aria-hidden
                          className="size-4 shrink-0 text-secondaire transition-transform duration-300 group-open:rotate-180"
                        />
                      </summary>
                      <p className="pb-3 text-[15px] leading-normal text-secondaire">
                        {prome(d.raison)}
                      </p>
                    </details>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function Controles({ controles }: { controles: ControleHarness[] }) {
  return (
    <section aria-labelledby="titre-controles" className="flex flex-col gap-8">
      <Titre
        id="titre-controles"
        titre="Ce qui l'arrête"
        detail={`${controles.length} contrôles écrits dans le code. Le modèle d'IA propose, ils écartent ce qui ne tient pas.`}
      />
      <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {controles.map((c) => (
          <li key={c.id} className="flex flex-col gap-1 border-t border-trait pt-3">
            <p className="text-[17px] leading-snug font-semibold">{prome(c.nom)}</p>
            <p className="text-[15px] leading-normal text-secondaire">
              Empêche : {prome(c.empeche).replace(/^./, (l) => l.toLowerCase())}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Outil({ outil }: { outil: OutilHarness }) {
  const prevu = outil.etat === "prevu";
  return (
    <li
      className={cn(
        "grid gap-x-8 gap-y-1 border-t border-trait py-4 first:border-t-0 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)_13rem] lg:items-baseline",
        prevu && "text-secondaire",
      )}
    >
      <div className="flex flex-col gap-0.5">
        <p className={cn("text-[17px] leading-snug", prevu ? "font-medium" : "font-semibold")}>
          {outil.nom}
        </p>
        <p className="text-[14px] leading-normal text-secondaire">{prome(outil.systeme)}</p>
      </div>
      <p className="text-[15px] leading-normal">{prome(outil.usage)}</p>
      <div className="lg:text-right">
        {prevu ? (
          <span className="etiquette">Prévu</span>
        ) : outil.lignes === null ? null : (
          <Chiffre
            valeur={`${milliers(outil.lignes)} lignes`}
            source="compté par l'app à l'ouverture de la page"
            className="text-[14px]"
          />
        )}
      </div>
    </li>
  );
}

function Outils({ outils }: { outils: OutilHarness[] }) {
  const branches = outils.filter((o) => o.etat === "branche");
  const prevus = outils.filter((o) => o.etat === "prevu");
  return (
    <section aria-labelledby="titre-outils" className="flex flex-col gap-8">
      <Titre
        id="titre-outils"
        titre="Ce qu'il lit"
        detail="Aujourd'hui, PROME lit des fichiers exportés. Ce ne sont pas des connexions en direct. Il n'écrit dans aucun outil."
      />
      <div className="flex flex-col gap-2">
        <h3 className="etiquette border-l-[3px] border-keep pl-4">Utilisés aujourd&apos;hui</h3>
        <ul className="flex flex-col">
          {branches.map((o) => (
            <Outil key={o.id} outil={o} />
          ))}
        </ul>
      </div>
      {prevus.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="etiquette border-l-[3px] border-trait pl-4 text-secondaire">
            Prévus, pas encore branchés
          </h3>
          <ul className="flex flex-col">
            {prevus.map((o) => (
              <Outil key={o.id} outil={o} />
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

// The engine answers at request time: the rows are counted and the exam is sat again.
async function Capot() {
  await connection();
  let reponse: HarnessResponse | null = null;
  try {
    reponse = await harness();
  } catch {
    reponse = null;
  }
  if (reponse === null) {
    return (
      <div className="px-5 py-10 md:px-8">
        <Erreur detail="L'examen n'a pas pu être refait. Recharge la page pour le relancer." />
      </div>
    );
  }
  return (
    <>
      <Chiffres examen={reponse.examen} />
      <div className="flex w-full max-w-7xl flex-col gap-20 px-5 py-12 md:px-8">
        <Examen examen={reponse.examen} />
        <Droits droits={reponse.droits} />
        <Controles controles={reponse.controles} />
        <Outils outils={reponse.outils} />
      </div>
    </>
  );
}

// Under the hood: the proof first, then what PROME may do, what stops it, and what it reads.
export default function CapotPage() {
  return (
    <Coquille
      ici="/capot"
      titre="Sous le capot"
      pour="Ce qui encadre l'IA"
      simule="Entreprise fictive, examen calculé en direct"
    >
      <main className="flex flex-1 flex-col pb-20">
        <div className="matiere matiere-voile flex min-h-44 flex-col justify-end overflow-hidden px-5 py-6 md:px-8">
          <Embleme className="emb-filigrane top-1/2 -right-16 -mt-60 text-[480px]" />
          <p className="etiquette opacity-90">La règle de PROME</p>
          <p className="titre mt-1 text-[40px] sm:text-[48px]">Quand il doute, il demande</p>
        </div>
        <Suspense
          fallback={
            <div className="px-5 py-10 md:px-8">
              <Attente
                titre="PROME repasse son examen"
                detail="Il compte les lignes qu'il lit et refait ses cas."
              />
            </div>
          }
        >
          <Capot />
        </Suspense>
      </main>
    </Coquille>
  );
}
