import type { MetadataRoute } from "next"
import { ICON_VERSION, PAGE_META } from "@/lib/site/meta"

/**
 * /manifest.webmanifest: the icons of the favicon set (public/, from efolusi/efolusi) for an install or a
 * home screen. The colours are the light page colour of the site (lib/site/meta.ts, siteViewport).
 */
export default function manifest(): MetadataRoute.Manifest {
  const icon = (name: string) => `/${name}?v=${ICON_VERSION}`
  return {
    name: "Zoyya",
    short_name: "Zoyya",
    description: PAGE_META.home.en.description,
    start_url: "/",
    display: "browser",
    background_color: "#FCFBF9",
    theme_color: "#FCFBF9",
    icons: [
      { src: icon("icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: icon("icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: icon("icon-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
