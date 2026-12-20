import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BandeauRole, BandeauSimule } from "@/components/prome/Bandeaux";
import {
  BadgeEspace,
  BadgeMoteur,
  BadgeStatut,
  BadgeVerdict,
  PastilleGain,
} from "@/components/prome/badges";
import { Chiffre } from "@/components/prome/Chiffre";
import { DecisionCard } from "@/components/prome/DecisionCard";
import { Attente, Erreur, PromeNeSaitPas, Vide } from "@/components/prome/Etats";
import { MicButton } from "@/components/prome/MicButton";
import { Etapes, SourcesBar } from "@/components/prome/SourcesBar";
import { TITRES } from "@/components/prome/titres";
import { decisionAppel, decisionDirection } from "@/lib/mocks/decisions";

export const metadata: Metadata = { title: TITRES.design.fr };

const COULEURS: Array<{ nom: string; valeur: string; usage: string; clair?: boolean }> = [
  { nom: "bg-obsidian", valeur: "#0B0B0C", usage: "Dark background: technician, log, stage" },
  { nom: "surface-charcoal", valeur: "#16171A", usage: "Card on a dark background" },
  { nom: "bg-offwhite", valeur: "#F5F2EB", usage: "Light background: office", clair: true },
  { nom: "surface-white", valeur: "#FFFFFF", usage: "Card on a light background", clair: true },
  { nom: "surface-steel", valeur: "#9BA3AA", usage: "Neutral, Estimated outline", clair: true },
  { nom: "accent-vermilion", valeur: "#E84524", usage: "PROME reads or listens. Never a status", clair: true },
  { nom: "status-keep", valeur: "#17794B", usage: "Accept, kept, measured" },
  { nom: "status-edit", valeur: "#D97706", usage: "Edit", clair: true },
  { nom: "status-reject", valeur: "#C81E1E", usage: "Decline, rejected" },
];

function Partie({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-[24px] font-bold">{titre}</h2>
      {children}
    </section>
  );
}

function Planche({ theme, children }: { theme: "clair" | "sombre"; children: ReactNode }) {
  return (
    <div data-theme={theme} className="flex flex-col gap-4 rounded-xl border border-trait p-5">
      <p className="font-mono text-[13px] text-secondaire">
        {theme === "clair" ? "Light theme" : "Dark theme"}
      </p>
      {children}
    </div>
  );
}

// Reference page: every component and every state, in both themes.
export default function DesignPage() {
  return (
    <>
      <BandeauSimule detail="Reference page. The examples come from the dataset." />
      <BandeauRole titre="Design reference" pour="Components and states" />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-4 py-8 sm:px-8">
        <h1 className="text-[32px] leading-tight font-bold">PROME, the reference</h1>

        <Partie titre="Colours">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {COULEURS.map((c) => (
              <li key={c.nom} className="flex items-center gap-3 rounded-xl border border-trait bg-surface p-3">
                <span
                  aria-hidden
                  className="size-12 shrink-0 rounded-lg border border-trait"
                  style={{ backgroundColor: c.valeur }}
                />
                <span className="flex flex-col">
                  <span className="font-mono text-[14px] font-medium">
                    {c.nom} {c.valeur}
                  </span>
                  <span className="text-[14px] text-secondaire">{c.usage}</span>
                </span>
              </li>
            ))}
          </ul>
        </Partie>

        <Partie titre="Typography">
          <div className="flex flex-col gap-3 rounded-xl border border-trait bg-surface p-5">
            <p className="text-[32px] leading-tight font-bold tracking-tight">
              Title and decision, Inter 700, 32 px
            </p>
            <p className="text-[24px] leading-tight font-bold tracking-tight">
              Title and decision, Inter 700, 24 px
            </p>
            <p className="text-[16px] leading-normal">
              Body text, Inter 400, 16 px, line height 1.5. PROME is never a chat interface.
            </p>
            <p className="font-mono text-[14px] font-medium">
              Data and references, JetBrains Mono 500: EQ-242112, POMPE-FRI-100, €9,931, 71%
            </p>
            <div data-echelle="scene" className="flex flex-wrap items-end gap-4">
              <span className="chiffre-cle">About 300</span>
              <span className="texte">Stage scale: text 20 px, key figure 56 px.</span>
            </div>
          </div>
        </Partie>

        <Partie titre="Badges and tags">
          {(["clair", "sombre"] as const).map((theme) => (
            <Planche key={theme} theme={theme}>
              <div className="flex flex-wrap items-center gap-2">
                <BadgeEspace espace="service_client" />
                <BadgeEspace espace="technicien" />
                <BadgeEspace espace="logistique" />
                <BadgeEspace espace="direction" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <BadgeStatut statut="en_attente" />
                <BadgeStatut statut="acceptee" />
                <BadgeStatut statut="modifiee" />
                <BadgeStatut statut="refusee" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <BadgeVerdict verdict="gardee" />
                <BadgeVerdict verdict="rejetee" />
                <BadgeVerdict verdict="pas_assez_de_cas" />
                <PastilleGain type="mesure" />
                <PastilleGain type="estime" />
                <BadgeMoteur moteur="mac" />
                <BadgeMoteur moteur="cloud" />
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Chiffre
                  valeur="71%"
                  source="3,865 Paris breakdowns: lesson learned on year 1, checked on year 2 (GET /api/apprentissage)"
                />
                <span className="text-[14px] text-secondaire">
                  A figure shows its source on hover or on click.
                </span>
              </div>
            </Planche>
          ))}
        </Partie>

        <Partie titre="Sources and steps">
          {(["clair", "sombre"] as const).map((theme) => (
            <Planche key={theme} theme={theme}>
              <SourcesBar lues={["appels"]} enCours="historique" />
              <Etapes etapes={(decisionAppel.etapes ?? []).slice(0, 2)} />
            </Planche>
          ))}
        </Partie>

        <Partie titre="States">
          {(["clair", "sombre"] as const).map((theme) => (
            <Planche key={theme} theme={theme}>
              <div className="grid gap-4 md:grid-cols-2">
                <Vide titre="No decision yet" detail="It builds up during the call." />
                <Attente titre="PROME is preparing the decision" detail="2 of 4 sources read." />
                <Erreur
                  titre="It did not work"
                  detail="The call audio cannot be read. Bring the phone closer to the mic, then try again."
                />
                {/* What the operator would ask the customer: the call is in French. */}
                <PromeNeSaitPas
                  champ="client"
                  question="Quel est le nom de votre établissement, et dans quelle ville ?"
                />
              </div>
            </Planche>
          ))}
        </Partie>

        <Partie titre="Decision card">
          <Planche theme="clair">
            <DecisionCard decision={decisionDirection} />
          </Planche>
          <Planche theme="sombre">
            <DecisionCard decision={decisionAppel} tactile />
          </Planche>
        </Partie>

        <Partie titre="Mic button">
          {(["clair", "sombre"] as const).map((theme) => (
            <Planche key={theme} theme={theme}>
              <div className="flex justify-start">
                <MicButton flottant={false} />
              </div>
            </Planche>
          ))}
        </Partie>

        <Partie titre="Material: fluted glass">
          <div className="verre-cannele rounded-xl p-8">
            <p className="text-[20px] font-bold">Home, role banners, PROME analysing live</p>
            <p className="text-[16px]">Never inside a decision card.</p>
          </div>
        </Partie>
      </main>
    </>
  );
}
