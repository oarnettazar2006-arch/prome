import type { Metadata } from "next";
import { AppelScene } from "@/components/prome/AppelScene";
import { BandeauRole, BandeauSimule } from "@/components/prome/Bandeaux";
import { MicButton } from "@/components/prome/MicButton";

export const metadata: Metadata = { title: "PROME · Service client et planning" };

// Customer service and planning. Stage scale: read from the back of the room.
export default function AppelPage() {
  return (
    <>
      <BandeauSimule detail="Appel d'exemple sur une vraie machine du jeu de données. Le moteur n'est pas encore branché." />
      <BandeauRole titre="Service client et planning" pour="Une décision à la fois" />
      <main data-echelle="scene" className="flex flex-1 flex-col pb-28">
        <AppelScene />
      </main>
      <MicButton />
    </>
  );
}
