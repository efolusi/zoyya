import { Icon } from "@efolusi/meridian"

/**
 * Three glyphs the design uses that Meridian 2.16.0 does not ship (`ban`, `circle-help`, `hash`): a Meridian
 * gap, sent to the design system through the zoyya coordinator. They stay here only until Meridian
 * carries them; then this table goes and the
 * three names come from Meridian's Icon like every other glyph. They are Lucide paths (ISC), the set
 * Meridian's own glyphs come from, drawn in the same span Meridian's Icon renders.
 */
const MERIDIAN_GAPS: Record<string, string[]> = {
  ban: ["M4.9 4.9 19.1 19.1", "M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0"],
  "circle-help": ["M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0", "M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3", "M12 17h.01"],
  hash: ["M4 9h16", "M4 15h16", "M10 3 8 21", "M16 3l-2 18"],
}

/** One glyph, at the design's stroke of 2. Decorative: the text beside it carries the meaning. */
export function I({ name, size }: { name: string; size: number }) {
  const paths = MERIDIAN_GAPS[name]
  if (!paths) return <Icon name={name} size={size} strokeWidth={2} />
  return (
    <span data-slot="icon" aria-hidden="true" data-size={size}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    </span>
  )
}
