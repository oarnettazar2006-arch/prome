import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Coquille } from "@/components/prome/Coquille";
import { Attente } from "@/components/prome/Etats";
import { TechnicienPoste } from "@/components/prome/TechnicienPoste";
import { DATE_PAR_DEFAUT, LIEN_JOURNEE, MACHINE_PAR_DEFAUT } from "@/components/prome/espaces";
import { TITRES } from "@/components/prome/titres";

export const metadata: Metadata = { title: TITRES.technicien.fr };

type Parametres = Promise<{ [cle: string]: string | string[] | undefined }>;

const SIMULE = "Engine answers copied on 19 Dec 2026. Camera and voice not plugged in yet.";

/** First value of a query parameter, trimmed and bounded. Empty or missing: the default. */
function lire(valeur: string | string[] | undefined, defaut: string): string {
  const texte = (Array.isArray(valeur) ? valeur[0] : valeur)?.trim() ?? "";
  return texte === "" ? defaut : texte.slice(0, 40);
}

// The address is only known at request time: the app waits inside <Suspense>,
// so the frame of the page is still prerendered (cacheComponents).
async function Poste({ searchParams }: { searchParams: Parametres }) {
  const parametres = await searchParams;
  // No machine asked: the technician's real day. The iPhone app opens this address.
  if (!parametres.machine) redirect(LIEN_JOURNEE);
  return (
    <TechnicienPoste
      machine={lire(parametres.machine, MACHINE_PAR_DEFAUT)}
      date={lire(parametres.date, DATE_PAR_DEFAUT)}
      simule={SIMULE}
    />
  );
}

// Technician space: a white phone screen under a band of material.
// On a real phone the app fills the screen, alone. On a computer it sits in a
// phone on the left, inside the same frame as the other screens, and the right
// column shows the three screens of a visit.
// It opens with the link of the QR code: /technicien?machine=EQ-242112&date=2026-12-01.
export default function TechnicienPage({ searchParams }: { searchParams: Parametres }) {
  return (
    <Coquille
      ici="/technicien"
      titre="Technician"
      pour="The technician's phone · one visit"
      simule={SIMULE}
      qui="Charlotte"
      telephoneNu
    >
      <Suspense
        fallback={
          <div className="px-5 py-8 md:px-8">
            <Attente titre="PROME opens the machine" />
          </div>
        }
      >
        <Poste searchParams={searchParams} />
      </Suspense>
    </Coquille>
  );
}
