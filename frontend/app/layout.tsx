import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Langue } from "@/components/prome/Langue";
import "./globals.css";

// Self-hosted so that builds never depend on reaching Google Fonts.
// Barlow Condensed: titles, in capitals ("workshop plate"). Inter: everything else.
// JetBrains Mono: references and the night log.
const barlowCondensed = localFont({
  src: [{ path: "./fonts/barlow-condensed-latin-600-normal.woff2", weight: "600", style: "normal" }],
  variable: "--font-barlow-condensed",
});

const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
});

// The ten digits of Inter, placed in front of JetBrains Mono: a reference keeps
// its mono letters, and its zero loses the dot in the middle.
const chiffres = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-chiffres",
  weight: "100 900",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0030-0039" }],
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-jetbrains-mono",
  weight: "100 800",
});

export const metadata: Metadata = {
  title: "PROME",
  description:
    "PROME works beside every person at Brévane. Every breakdown makes Brévane smarter.",
  applicationName: "PROME",
  // Added to the home screen of a phone, PROME opens full screen, like an app.
  appleWebApp: { capable: true, title: "PROME", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#160b0a",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${barlowCondensed.variable} ${chiffres.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Langue />
      </body>
    </html>
  );
}
