import { Suspense } from "react";
import type { Metadata } from "next";
import { Coquille } from "@/components/prome/Coquille";
import { Attente } from "@/components/prome/Etats";
import { Tournee } from "@/components/prome/Tournee";
import { TITRES } from "@/components/prome/titres";

export const metadata: Metadata = { title: TITRES.tournee.fr };

type Parametres = Promise<{ [cle: string]: string | string[] | undefined }>;

/** Lucas, on duty that day. */
const TECHNICIEN = "E084";

const un = (valeur: string | string[] | undefined) => (Array.isArray(valeur) ? valeur[0] : valeur)?.trim().slice(0, 40) || null;

async function Jour({ searchParams }: { searchParams: Parametres }) {
  const { tech, date, machine } = await searchParams;
  return <Tournee technicien={un(tech) ?? TECHNICIEN} date={un(date)} machine={un(machine)} />;
}

// The technician's day. On a real phone it fills the screen, alone: this is the page the phone app opens.
// /tournee?tech=E084, and /tournee?tech=E073&machine=EQ-242112 for a visit the planner has just sent.
export default function TourneePage({ searchParams }: { searchParams: Parametres }) {
  return (
    <Coquille
      ici="/technicien"
      titre="Technician"
      pour="The technician's day, on the phone"
      mention="Fictional company, live calculations"
      simule="Planning, brief, likely parts and van are read by the engine when the page opens."
      telephoneNu
    >
      <div className="flex flex-1 flex-col md:items-center md:justify-center md:bg-papier md:py-6">
        <Suspense fallback={<Attente />}>
          <Jour searchParams={searchParams} />
        </Suspense>
      </div>
    </Coquille>
  );
}
