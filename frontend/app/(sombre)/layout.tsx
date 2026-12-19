import type { ReactNode } from "react";

// Field theme: home, technician, night log.
export default function SombreLayout({ children }: { children: ReactNode }) {
  return (
    <div data-theme="sombre" className="flex min-h-dvh flex-1 flex-col">
      {children}
    </div>
  );
}
