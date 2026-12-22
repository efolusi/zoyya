import { ART, type ArtName } from "./art-data"

/**
 * One isometric picture (tools/art.mjs draws them into art-data.ts). Its colours are CSS variables, so it is
 * drawn inline, not as an <img>. `label` is the sentence a screen reader says: what the picture shows,
 * never "illustration".
 */
export function Art({ name, label }: { name: ArtName; label: string }) {
  const { svg } = ART[name]
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 100 100"
  const inner = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")
  return (
    <svg
      role="img"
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
}
