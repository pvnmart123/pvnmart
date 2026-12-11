import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PVN Mart — A to Z Mobile Mart",
    short_name: "PVN Mart",
    description:
      "Fresh groceries, aged rice, cold-pressed oils, A2 bilona ghee, and daily household essentials delivered from Turakapeta, L.N. Peta (532458).",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F6F0",
    theme_color: "#123D2B",
    icons: [
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/favicon.ico",
        sizes: "48x48 32x32 16x16",
        type: "image/x-icon",
      },
    ],
  };
}

