import type { MetadataRoute } from "next";

// Added to the home screen of a phone or installed from the browser, PROME opens
// in its own window, without the address bar: the technician uses it like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PROME",
    short_name: "PROME",
    description: "Chaque panne rend Brévane plus intelligente.",
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#160b0a",
    icons: [
      { src: "/brand/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Technicien", url: "/tournee?tech=E084" },
      { name: "Appels", url: "/appel" },
      { name: "Direction", url: "/direction" },
    ],
  };
}
