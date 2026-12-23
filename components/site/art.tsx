import type { ReactNode } from "react"
import { ART, type ArtName } from "./art-data"

/**
 * One isometric picture (tools/art.mjs draws them into art-data.ts). Its colours are CSS variables, so it is
 * drawn inline, not as an <img>. `label` is the sentence a screen reader says: what the picture shows,
 * never "illustration". `data-art` names the scene for the picture tests (test/art.test.ts, test/browser/).
 *
 * `children` are the picture's labels (chips). They stand in a frame of the picture's own ratio (art.css, made
 * by the same script), so a chip's place in per cent is the top of its leader in the drawing.
 */
export function Art({ name, label, children }: { name: ArtName; label: string; children?: ReactNode }) {
  const { svg } = ART[name]
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 100 100"
  const inner = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")
  const picture = (
    <svg
      role="img"
      data-art={name}
      aria-label={label}
      viewBox={viewBox}
      width="100%"
      height="100%"
      fill="none"
      stroke="var(--illo-ink)"
      strokeWidth={1.4}
      strokeLinejoin="round"
      strokeLinecap="round"
      xmlns="http://www.w3.org/2000/svg"
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  )
  if (!children) return picture
  return (
    <div className="art" data-art={name}>
      {picture}
      {children}
    </div>
  )
}
