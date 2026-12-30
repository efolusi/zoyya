import { ImageResponse } from "next/og"
import type { Lang } from "./i18n"
import { CARD, OG_SIZE } from "./meta"
import { MARK_COLOURS, MARK_PATH, MARK_VIEWBOX } from "@/components/shared/brand-mark"

/**
 * The social card of one language: the mark, the name and the tagline of the
 * page (COPY[lang].meta.card). The mark is the one of components/shared/brand-mark.tsx, in its
 * full form, dark (#C3C88A, public/brand/zoyya-dark.svg), because the card is dark.
 */
export function OgCard({ lang }: { lang: Lang }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 56,
        background: "#2C1709",
        color: "#F8F4E6",
      }}
    >
      <svg viewBox={MARK_VIEWBOX} width={240} height={240} fill={MARK_COLOURS.dark}>
        <path d={MARK_PATH} fillRule="evenodd" clipRule="evenodd" />
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 132, fontWeight: 700, letterSpacing: -4, lineHeight: 1 }}>Zoyya</div>
        <div style={{ fontSize: 40, opacity: 0.8, maxWidth: 700 }}>{CARD[lang]}</div>
      </div>
    </div>
  )
}

export function ogCardResponse(lang: Lang) {
  return new ImageResponse(<OgCard lang={lang} />, { ...OG_SIZE })
}
