import { Suspense } from "react";
import type { Metadata } from "next";
import { BandeauRole, BandeauSimule } from "@/components/prome/Bandeaux";
import { Attente } from "@/components/prome/Etats";
import { MicButton } from "@/components/prome/MicButton";
import { PhoneFrame } from "@/components/prome/PhoneFrame";
import { TechnicienScene } from "@/components/prome/TechnicienScene";
import { DATE_PAR_DEFAUT, MACHINE_PAR_DEFAUT } from "@/components/prome/espaces";

export const metadata: Metadata = { title: "PROME · Technicien" };

type Parametres = Promise<{ [cle: string]: string | string[] | undefined }>;

/** First value of a query parameter, trimmed and bounded. Empty or missing: the default. */
function lire(valeur: string | string[] | undefined, defaut: string): string {
  const texte = (Array.isArray(valeur) ? valeur[0] : valeur)?.trim() ?? "";
  return texte === "" ? defaut : texte.slice(0, 40);
}

// The address is only known at request time: this part waits inside <Suspense>,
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

// Technician space: a phone screen. On a computer it sits in a phone frame.
// It opens with the link of the QR code: /technicien?machine=EQ-242112&date=2026-12-01.
export default function TechnicienPage({ searchParams }: { searchParams: Parametres }) {
  return (
    <PhoneFrame>
      <BandeauSimule detail="Réponses du moteur copiées le 19/12/2026. Caméra et voix pas encore branchées." />
      <BandeauRole titre="Technicien" />
      <main className="flex flex-1 flex-col">
        <Suspense
          fallback={
            <div className="p-4">
              <Attente titre="PROME ouvre la machine" />
            </div>
          }
        >
          <Visite searchParams={searchParams} />
        </Suspense>
      </main>
      <MicButton auDessusDeLaBarre compact />
    </PhoneFrame>
  );
}
