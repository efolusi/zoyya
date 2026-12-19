import type { Lang } from "./copy"

/** Size of the social card, the one every network accepts as a large image. */
export const OG_SIZE = { width: 1200, height: 630 } as const

/** Where each language's card is served (app/og/<lang>.png). */
export const OG_PATHS: Record<Lang, string> = { en: "/og/en.png", id: "/og/id.png" }
