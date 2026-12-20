import type { Metadata } from "next";
import { Coquille } from "@/components/prome/Coquille";
import { JournalCases } from "@/components/prome/JournalCases";
import { JournalCharge } from "@/components/prome/JournalDonnees";
import { TITRES } from "@/components/prome/titres";

export const metadata: Metadata = { title: TITRES.journal.fr };

// Night log: what PROME tested on its own, as six cases on one screen.
// A case opens on click, with its chart first and the reasons after.
export default function JournalPage() {
  return (
    <Coquille
      ici="/journal"
      titre="Night log"
      pour="What PROME tested on its own, overnight"
      simule="Calculated by the engine on every visit, on the event dataset."
      mention="Fictional company, live calculations"
    >
      <main className="flex flex-1 flex-col">
        <JournalCharge vue={(j) => <JournalCases j={j} />} />
      </main>
    </Coquille>
  );
}
