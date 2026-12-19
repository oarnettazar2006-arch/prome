import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted so that builds never depend on reaching Google Fonts.
// Inter: titles and text. JetBrains Mono: data, references and the night log.
const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-jetbrains-mono",
  weight: "100 800",
});

export const metadata: Metadata = {
  title: "PROME",
  description:
    "PROME travaille à côté de chaque personne de Brévane. Chaque panne rend Brévane plus intelligente.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
