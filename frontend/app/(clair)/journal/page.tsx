import type { Metadata } from "next";
import { Coquille } from "@/components/prome/Coquille";
import { JournalCases } from "@/components/prome/JournalCases";
import { JournalCharge } from "@/components/prome/JournalDonnees";

export const metadata: Metadata = { title: "PROME · Journal de nuit" };

// Night log: what PROME tested on its own, as six cases on one screen.
// A case opens on click, with its chart first and the reasons after.
export default function JournalPage() {
  return (
    <Coquille
      ici="/journal"
      titre="Journal"
      pour="Journal de nuit · ce que PROME a testé seul"
      simule="Calculé par le moteur à chaque ouverture, sur le jeu de données de l'événement."
    >
      <main className="flex flex-1 flex-col">
        <JournalCharge vue={(j) => <JournalCases j={j} />} />
      </main>
    </Coquille>
  );
}
