import type { Metadata } from "next";
import { AppelScene } from "@/components/prome/AppelScene";
import { Coquille } from "@/components/prome/Coquille";
import { MicButton } from "@/components/prome/MicButton";

export const metadata: Metadata = { title: "PROME · Service client et planning" };

// Customer service and planning. Stage scale: read from the back of the room.
export default function AppelPage() {
  return (
    <Coquille
      ici="/appel"
      titre="Appels"
      pour="Service client et planning · une décision à la fois"
      simule="Appel d'exemple sur une vraie machine du jeu de données. Le moteur n'est pas encore branché."
    >
      <main data-echelle="scene" className="flex flex-1 flex-col">
        <AppelScene />
      </main>
      <MicButton />
    </Coquille>
  );
}
