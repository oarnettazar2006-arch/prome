import type { Metadata } from "next";
import { Coquille } from "@/components/prome/Coquille";
import { COQUILLE_DIRECTION } from "@/components/prome/DirectionDonnees";
import { DirectionPanneaux } from "@/components/prome/DirectionPanneaux";
import { MicButton } from "@/components/prome/MicButton";
import { TITRES } from "@/components/prome/titres";

export const metadata: Metadata = { title: TITRES.direction.fr };

// Logistics and management, on one screen: the decision on the left, four panels
// on the right (the facts, the reasoning, where the money goes, what it learned).
// A click on a panel makes it grow; the details live inside it.
export default function DirectionPage() {
  return (
    <Coquille {...COQUILLE_DIRECTION}>
      <DirectionPanneaux />
      <MicButton />
    </Coquille>
  );
}
