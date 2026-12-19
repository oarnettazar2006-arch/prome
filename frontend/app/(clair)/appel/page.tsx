import type { Metadata } from "next";
import { AppelScene } from "@/components/prome/AppelScene";
import { Coquille } from "@/components/prome/Coquille";

export const metadata: Metadata = { title: "PROME · Service client et planning" };

// Customer service and planning. Stage scale: read from the back of the room.
// This screen has its own microphone: the floating one is left out, two would be one too many.
export default function AppelPage() {
  return (
    <Coquille
      ici="/appel"
      titre="Appels"
      pour="Service client et planning · une décision à la fois"
      mention="Entreprise fictive, calculs en direct"
      simule="Vrai moteur, sur le jeu de données de l'événement. Aucun vrai client, aucun message envoyé."
    >
      <main data-echelle="scene" className="flex flex-1 flex-col">
        <AppelScene />
      </main>
    </Coquille>
  );
}
