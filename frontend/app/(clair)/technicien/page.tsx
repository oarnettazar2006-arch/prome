import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Coquille } from "@/components/prome/Coquille";
import { Embleme } from "@/components/prome/Embleme";
import { Attente } from "@/components/prome/Etats";
import { MicButton } from "@/components/prome/MicButton";
import { PhoneFrame } from "@/components/prome/PhoneFrame";
import { TechnicienNotice } from "@/components/prome/TechnicienNotice";
import { TechnicienScene } from "@/components/prome/TechnicienScene";
import { DATE_PAR_DEFAUT, MACHINE_PAR_DEFAUT } from "@/components/prome/espaces";

export const metadata: Metadata = { title: "PROME · Technicien" };

type Parametres = Promise<{ [cle: string]: string | string[] | undefined }>;

/** First value of a query parameter, trimmed and bounded. Empty or missing: the default. */
function lire(valeur: string | string[] | undefined, defaut: string): string {
  const texte = (Array.isArray(valeur) ? valeur[0] : valeur)?.trim() ?? "";
  return texte === "" ? defaut : texte.slice(0, 40);
}

// The address is only known at request time: these parts wait inside <Suspense>,
// so the rest of the page is still prerendered (cacheComponents).
async function Visite({ searchParams }: { searchParams: Parametres }) {
  const parametres = await searchParams;
  return (
    <TechnicienScene
      machine={lire(parametres.machine, MACHINE_PAR_DEFAUT)}
      date={lire(parametres.date, DATE_PAR_DEFAUT)}
    />
  );
}

async function Machine({ searchParams }: { searchParams: Parametres }) {
  const parametres = await searchParams;
  return <>{lire(parametres.machine, MACHINE_PAR_DEFAUT)}</>;
}

const SIMULE = "Réponses du moteur copiées le 19/12/2026. Caméra et voix pas encore branchées.";

// Technician space: a white phone screen under a band of material.
// On a real phone the app fills the screen, alone. On a computer it sits in a
// phone on the left, inside the same frame as the other screens, and the right
// column explains what the technician sees.
// It opens with the link of the QR code: /technicien?machine=EQ-242112&date=2026-12-01.
export default function TechnicienPage({ searchParams }: { searchParams: Parametres }) {
  return (
    <Coquille
      ici="/technicien"
      titre="Technicien"
      pour="Le téléphone du technicien · une visite"
      simule={SIMULE}
      qui="Charlotte"
      telephoneNu
    >
      {/* On a computer the two columns fill the window under the bar: the page
          itself never scrolls, only the explanations if the window is short. */}
      <div className="flex flex-1 flex-col md:grid md:h-[calc(100dvh-65px)] md:flex-none md:grid-cols-[minmax(22.5rem,2fr)_minmax(0,3fr)]">
        <div className="flex flex-1 flex-col md:min-h-0 md:items-center md:justify-center md:border-r md:border-trait md:bg-papier">
          <PhoneFrame>
            <header className="matiere flex h-[94px] shrink-0 items-end justify-between gap-4 px-5 pb-2 before:absolute before:inset-0 before:-z-10 before:bg-gradient-to-t before:from-black/50 before:to-transparent">
              <Link
                href="/"
                aria-label="Accueil de PROME"
                className="etiquette inline-flex min-h-11 items-center gap-2.5"
              >
                <Embleme className="text-[20px]" />
                <Suspense fallback="Technicien">
                  <Machine searchParams={searchParams} />
                </Suspense>
              </Link>
              <p role="note" title={SIMULE} className="etiquette inline-flex min-h-11 items-center">
                Données simulées
              </p>
            </header>
            <main className="flex flex-1 flex-col overflow-x-clip">
              <Suspense
                fallback={
                  <div className="px-5 py-8">
                    <Attente titre="PROME ouvre la machine" />
                  </div>
                }
              >
                <Visite searchParams={searchParams} />
              </Suspense>
            </main>
            <MicButton auDessusDeLaBarre compact />
          </PhoneFrame>
        </div>
        <TechnicienNotice className="hidden md:flex md:min-h-0 md:overflow-y-auto" />
      </div>
    </Coquille>
  );
}
