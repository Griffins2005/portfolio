import type { MetadataRoute } from "next";
import { defaultDescription, siteName, siteShortName } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteName} — Portfolio`,
    short_name: siteShortName,
    description: defaultDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#f4ead8",
    theme_color: "#9b1c1c",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
