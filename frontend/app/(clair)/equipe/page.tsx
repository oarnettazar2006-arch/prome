import type { Metadata } from "next";
import { Coquille } from "@/components/prome/Coquille";
import { Equipe } from "@/components/prome/Equipe";
import { TITRES } from "@/components/prome/titres";

export const metadata: Metadata = { title: TITRES.equipe.fr };

// The planner sees where the technicians are planned today, and asks without calling anybody.
export default function EquipePage() {
  return (
    <Coquille
      ici="/equipe"
      titre="Team"
      pour="Scheduling · who is where, until when"
      mention="Fictional company, live calculations"
      simule="Real engine, on the event dataset. No message is sent to anyone."
    >
      <main className="flex flex-1 flex-col lg:min-h-0 lg:basis-0 lg:overflow-hidden">
        <Equipe />
      </main>
    </Coquille>
  );
}
