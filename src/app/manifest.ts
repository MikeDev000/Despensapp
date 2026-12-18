import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mi Despensa",
    short_name: "Despensapp",
    description:
      "Controla tu alacena y planifica tus compras.",
    start_url: "/alacena",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F8FAF5",
    theme_color: "#00452A",
    lang: "es-MX",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
