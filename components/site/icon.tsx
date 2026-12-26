import { Icon, type IconGlyph } from "@efolusi/meridian/icons/Icon.js"
import { archiveGlyph } from "@efolusi/meridian/icons/archive.js"
import { bookOpenGlyph } from "@efolusi/meridian/icons/book-open.js"
import { botGlyph } from "@efolusi/meridian/icons/bot.js"
import { bugGlyph } from "@efolusi/meridian/icons/bug.js"
import { checkGlyph } from "@efolusi/meridian/icons/check.js"
import { chevronDownGlyph } from "@efolusi/meridian/icons/chevron-down.js"
import { circleAlertGlyph } from "@efolusi/meridian/icons/circle-alert.js"
import { circleCheckGlyph } from "@efolusi/meridian/icons/circle-check.js"
import { clockGlyph } from "@efolusi/meridian/icons/clock.js"
import { cloudGlyph } from "@efolusi/meridian/icons/cloud.js"
import { codeGlyph } from "@efolusi/meridian/icons/code.js"
import { copyGlyph } from "@efolusi/meridian/icons/copy.js"
import { cpuGlyph } from "@efolusi/meridian/icons/cpu.js"
import { downloadGlyph } from "@efolusi/meridian/icons/download.js"
import { eyeGlyph } from "@efolusi/meridian/icons/eye.js"
import { fileGlyph } from "@efolusi/meridian/icons/file.js"
import { fileTextGlyph } from "@efolusi/meridian/icons/file-text.js"
import { fingerprintGlyph } from "@efolusi/meridian/icons/fingerprint.js"
import { folderGlyph } from "@efolusi/meridian/icons/folder.js"
import { githubGlyph } from "@efolusi/meridian/icons/github.js"
import { globeGlyph } from "@efolusi/meridian/icons/globe.js"
import { hardDriveGlyph } from "@efolusi/meridian/icons/hard-drive.js"
import { infoGlyph } from "@efolusi/meridian/icons/info.js"
import { keyGlyph } from "@efolusi/meridian/icons/key.js"
import { laptopGlyph } from "@efolusi/meridian/icons/laptop.js"
import { layersGlyph } from "@efolusi/meridian/icons/layers.js"
import { linkGlyph } from "@efolusi/meridian/icons/link.js"
import { lockGlyph } from "@efolusi/meridian/icons/lock.js"
import { menuGlyph } from "@efolusi/meridian/icons/menu.js"
import { monitorGlyph } from "@efolusi/meridian/icons/monitor.js"
import { moonGlyph } from "@efolusi/meridian/icons/moon.js"
import { networkGlyph } from "@efolusi/meridian/icons/network.js"
import { playGlyph } from "@efolusi/meridian/icons/play.js"
import { refreshCwGlyph } from "@efolusi/meridian/icons/refresh-cw.js"
import { shieldCheckGlyph } from "@efolusi/meridian/icons/shield-check.js"
import { slidersHorizontalGlyph } from "@efolusi/meridian/icons/sliders-horizontal.js"
import { smartphoneGlyph } from "@efolusi/meridian/icons/smartphone.js"
import { sunGlyph } from "@efolusi/meridian/icons/sun.js"
import { tableGlyph } from "@efolusi/meridian/icons/table.js"
import { terminalGlyph } from "@efolusi/meridian/icons/terminal.js"
import { triangleAlertGlyph } from "@efolusi/meridian/icons/triangle-alert.js"
import { userGlyph } from "@efolusi/meridian/icons/user.js"
import { usersGlyph } from "@efolusi/meridian/icons/users.js"
import { xGlyph } from "@efolusi/meridian/icons/x.js"

/**
 * The glyphs the site draws, imported one by one so a page ships only these: Meridian 2.18.0 draws a bare name
 * only inside its IconNames wrapper, which brings every glyph. test/icon.test.tsx holds this table to the names
 * the pages pass.
 */
export const GLYPHS: Record<string, IconGlyph> = {
  archive: archiveGlyph,
  "book-open": bookOpenGlyph,
  bot: botGlyph,
  bug: bugGlyph,
  check: checkGlyph,
  "chevron-down": chevronDownGlyph,
  "circle-alert": circleAlertGlyph,
  "circle-check": circleCheckGlyph,
  clock: clockGlyph,
  cloud: cloudGlyph,
  code: codeGlyph,
  copy: copyGlyph,
  cpu: cpuGlyph,
  download: downloadGlyph,
  eye: eyeGlyph,
  file: fileGlyph,
  "file-text": fileTextGlyph,
  fingerprint: fingerprintGlyph,
  folder: folderGlyph,
  github: githubGlyph,
  globe: globeGlyph,
  "hard-drive": hardDriveGlyph,
  info: infoGlyph,
  key: keyGlyph,
  laptop: laptopGlyph,
  layers: layersGlyph,
  link: linkGlyph,
  lock: lockGlyph,
  menu: menuGlyph,
  monitor: monitorGlyph,
  moon: moonGlyph,
  network: networkGlyph,
  play: playGlyph,
  "refresh-cw": refreshCwGlyph,
  "shield-check": shieldCheckGlyph,
  "sliders-horizontal": slidersHorizontalGlyph,
  smartphone: smartphoneGlyph,
  sun: sunGlyph,
  table: tableGlyph,
  terminal: terminalGlyph,
  "triangle-alert": triangleAlertGlyph,
  user: userGlyph,
  users: usersGlyph,
  x: xGlyph,
}

/**
 * Three glyphs the design uses that Meridian 2.18.0 does not ship (`ban`, `circle-help`, `hash`): a Meridian
 * gap, sent to the design system through the zoyya coordinator. They stay here only until Meridian carries them.
 * They are Lucide paths (ISC), the set Meridian's own glyphs come from, drawn in the same span Meridian's Icon
 * renders.
 */
export const MERIDIAN_GAPS: Record<string, string[]> = {
  ban: ["M4.9 4.9 19.1 19.1", "M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0"],
  "circle-help": ["M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0", "M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3", "M12 17h.01"],
  hash: ["M4 9h16", "M4 15h16", "M10 3 8 21", "M16 3l-2 18"],
}

/** One glyph, at the design's stroke of 2. Decorative: the text beside it carries the meaning. */
export function I({ name, size }: { name: string; size: number }) {
  const glyph = GLYPHS[name]
  if (glyph) return <Icon name={glyph} size={size} strokeWidth={2} />
  const paths = MERIDIAN_GAPS[name] ?? []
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
