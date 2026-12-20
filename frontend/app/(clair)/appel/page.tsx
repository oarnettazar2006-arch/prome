import type { Metadata } from "next";
import { AppelC } from "@/components/prome/AppelC";
import { Coquille } from "@/components/prome/Coquille";
import { TITRES } from "@/components/prome/titres";

export const metadata: Metadata = { title: TITRES.appel.fr };

// Customer service and planning. Stage scale: read from the back of the room.
// This screen has its own microphone: the floating one is left out, two would be one too many.
export default function AppelPage() {
  return (
    <Coquille
      ici="/appel"
      titre="Calls"
      pour="Customer service and scheduling · one decision at a time"
      mention="Fictional company, live calculations"
      simule="Real engine, on the event dataset. No real customer, no message sent."
    >
      {/* On a computer the screen holds in the window: the page never scrolls, a long
          column scrolls on its own. basis-0 + min-h-0 let main take what is left, no more. */}
      <main data-echelle="scene" className="flex flex-1 flex-col lg:min-h-0 lg:basis-0 lg:overflow-hidden">
        <AppelC />
      </main>
    </Coquille>
  );
}
