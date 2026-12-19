import type { ReactNode } from "react";

// Office theme: customer service and planning, logistics and management.
export default function ClairLayout({ children }: { children: ReactNode }) {
  return (
    <div data-theme="clair" className="flex min-h-dvh flex-1 flex-col">
      {children}
    </div>
  );
}
