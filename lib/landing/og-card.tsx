import { ImageResponse } from "next/og"
import { COPY, type Lang } from "./copy"
import { OG_SIZE } from "./og"
import { MARK_PATH, MARK_VIEWBOX } from "@/components/shared/brand-mark"

/**
 * The social card of one language: the mark, the name and the tagline of the
 * page (COPY[lang].meta.card). The mark is the one of components/shared/brand-mark.tsx.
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
      <svg viewBox={MARK_VIEWBOX} width={240} height={240} fill="#F8F4E6">
        <path d={MARK_PATH} fillRule="evenodd" clipRule="evenodd" />
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 132, fontWeight: 700, letterSpacing: -4, lineHeight: 1 }}>zoyya</div>
        <div style={{ fontSize: 40, opacity: 0.8, maxWidth: 700 }}>{COPY[lang].meta.card}</div>
      </div>
    </div>
  )
}

export function ogCardResponse(lang: Lang) {
  return new ImageResponse(<OgCard lang={lang} />, { ...OG_SIZE })
}
