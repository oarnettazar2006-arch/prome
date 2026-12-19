import type { Metadata } from "next";
import { BandeauRole, BandeauSimule } from "@/components/prome/Bandeaux";
import { MicButton } from "@/components/prome/MicButton";
import { PhoneFrame } from "@/components/prome/PhoneFrame";
import { TerrainScene } from "@/components/prome/TerrainScene";

export const metadata: Metadata = { title: "PROME · Technicien" };

// Technician space: a phone screen. On a computer it sits in a phone frame.
export default function TerrainPage() {
  return (
    <PhoneFrame>
      <BandeauSimule detail="Machine et visites réelles du jeu de données. Caméra et voix pas encore branchées." />
      <BandeauRole titre="Technicien" />
      <main className="flex flex-1 flex-col">
        <TerrainScene />
      </main>
      <MicButton auDessusDeLaBarre compact />
    </PhoneFrame>
  );
}
