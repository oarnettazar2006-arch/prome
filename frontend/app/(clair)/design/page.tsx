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
import { decisionAppel, decisionDirection } from "@/lib/mocks/decisions";

export const metadata: Metadata = { title: "PROME · Référence de design" };

const COULEURS: Array<{ nom: string; valeur: string; usage: string; clair?: boolean }> = [
  { nom: "bg-obsidian", valeur: "#0B0B0C", usage: "Fond sombre : technicien, journal, scène" },
  { nom: "surface-charcoal", valeur: "#16171A", usage: "Carte sur fond sombre" },
  { nom: "bg-offwhite", valeur: "#F5F2EB", usage: "Fond clair : bureau", clair: true },
  { nom: "surface-white", valeur: "#FFFFFF", usage: "Carte sur fond clair", clair: true },
  { nom: "surface-steel", valeur: "#9BA3AA", usage: "Neutre, contour Estimé", clair: true },
  { nom: "accent-vermilion", valeur: "#E84524", usage: "PROME lit ou écoute. Jamais un statut", clair: true },
  { nom: "status-keep", valeur: "#17794B", usage: "Accepter, gardée, mesuré" },
  { nom: "status-edit", valeur: "#D97706", usage: "Modifier", clair: true },
  { nom: "status-reject", valeur: "#C81E1E", usage: "Refuser, rejetée" },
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
      <p className="font-mono text-[13px] text-secondaire">Thème {theme}</p>
      {children}
    </div>
  );
}

// Reference page: every component and every state, in both themes.
export default function DesignPage() {
  return (
    <>
      <BandeauSimule detail="Page de référence. Les exemples viennent du jeu de données." />
      <BandeauRole titre="Référence de design" pour="Composants et états" />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-4 py-8 sm:px-8">
        <h1 className="text-[32px] leading-tight font-bold">PROME, la référence</h1>

        <Partie titre="Couleurs">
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

        <Partie titre="Typographie">
          <div className="flex flex-col gap-3 rounded-xl border border-trait bg-surface p-5">
            <p className="text-[32px] leading-tight font-bold tracking-tight">
              Titre et décision, Inter 700, 32 px
            </p>
            <p className="text-[24px] leading-tight font-bold tracking-tight">
              Titre et décision, Inter 700, 24 px
            </p>
            <p className="text-[16px] leading-normal">
              Corps de lecture, Inter 400, 16 px, interligne 1,5. PROME n&apos;est jamais une
              interface de chat.
            </p>
            <p className="font-mono text-[14px] font-medium">
              Données et références, JetBrains Mono 500 : EQ-242112, POMPE-FRI-100, 9 931 €, 71 %
            </p>
            <div data-echelle="scene" className="flex flex-wrap items-end gap-4">
              <span className="chiffre-cle">Environ 300</span>
              <span className="texte">Échelle scène : texte 20 px, chiffre clé 56 px.</span>
            </div>
          </div>
        </Partie>

        <Partie titre="Badges et pastilles">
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
                  valeur="71 %"
                  source="3 865 pannes de Paris : leçon apprise sur l'année 1, vérifiée sur l'année 2 (GET /api/apprentissage)"
                />
                <span className="text-[14px] text-secondaire">
                  Un chiffre montre sa source au survol ou au clic.
                </span>
              </div>
            </Planche>
          ))}
        </Partie>

        <Partie titre="Sources et étapes">
          {(["clair", "sombre"] as const).map((theme) => (
            <Planche key={theme} theme={theme}>
              <SourcesBar lues={["appels"]} enCours="historique" />
              <Etapes etapes={(decisionAppel.etapes ?? []).slice(0, 2)} />
            </Planche>
          ))}
        </Partie>

        <Partie titre="États">
          {(["clair", "sombre"] as const).map((theme) => (
            <Planche key={theme} theme={theme}>
              <div className="grid gap-4 md:grid-cols-2">
                <Vide titre="Pas encore de décision" detail="Elle se construit pendant l'appel." />
                <Attente titre="PROME prépare la décision" detail="2 sources lues sur 4." />
                <Erreur detail="Le son de l'appel est illisible. Rapproche le téléphone du micro, puis relance." />
                <PromeNeSaitPas
                  champ="client"
                  question="Quel est le nom de votre établissement, et dans quelle ville ?"
                />
              </div>
            </Planche>
          ))}
        </Partie>

        <Partie titre="Carte de décision">
          <Planche theme="clair">
            <DecisionCard decision={decisionDirection} />
          </Planche>
          <Planche theme="sombre">
            <DecisionCard decision={decisionAppel} tactile />
          </Planche>
        </Partie>

        <Partie titre="Bouton micro">
          {(["clair", "sombre"] as const).map((theme) => (
            <Planche key={theme} theme={theme}>
              <div className="flex justify-start">
                <MicButton flottant={false} />
              </div>
            </Planche>
          ))}
        </Partie>

        <Partie titre="Matière : verre cannelé">
          <div className="verre-cannele rounded-xl p-8">
            <p className="text-[20px] font-bold">Accueil, bannières de rôle, PROME analyse en direct</p>
            <p className="text-[16px]">Jamais à l&apos;intérieur d&apos;une carte de décision.</p>
          </div>
        </Partie>
      </main>
    </>
  );
}
