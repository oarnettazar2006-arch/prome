import type { ReactNode } from "react";

/**
 * The technician space is a phone screen. On a computer it sits in a centred
 * phone frame, 430 px wide at most. The transform makes the frame the anchor of
 * anything `fixed` inside it (the big bottom button, the mic), so they stay in the frame.
 */
export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 justify-center md:items-center md:py-6">
      <div className="relative w-full md:h-[860px] md:max-h-[calc(100dvh-48px)] md:max-w-[430px] md:[transform:translateZ(0)] md:overflow-hidden md:rounded-[36px] md:border md:border-trait">
        <div className="flex min-h-dvh flex-col md:h-full md:min-h-0 md:overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
