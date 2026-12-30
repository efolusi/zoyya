import { Badge } from "@efolusi/meridian/display/Badge.js"
import { Button } from "@efolusi/meridian/forms/Button.js"
import type { ReactNode } from "react"
import { CopyButton } from "./controls"
import { I } from "./icon"
import { GH_CLI_URL } from "@/lib/addresses"
import { ATTEST_LINK, ATTEST_NOTE } from "@/lib/install"
import type { Lang } from "@/lib/site/i18n"

/** The label of a part that is not built yet, in the language of the page. */
export const SOON: Record<Lang, string> = { en: "Coming soon", id: "Segera hadir" }

/** Meridian's Badge, as the design draws "Coming soon": an olive pill with a clock. `text` replaces the label. */
export function Soon({ lang, text }: { lang: Lang; text?: string }) {
  return (
    <Badge variant="soon" className="badge badge-soon" data-soon="">
      <I name="clock" size={12} />
      {text ?? SOON[lang]}
    </Badge>
  )
}

/** Meridian's Badge, as the design draws a part that works today: green, with a check. */
export function Ready({ children }: { children: ReactNode }) {
  return (
    <Badge variant="success" className="badge badge-ready">
      <I name="circle-check" size={12} />
      {children}
    </Badge>
  )
}

/** A large button with an icon: Meridian's Button, drawn as the design. */
export function Btn({ href, icon, kind, children }: { href: string; icon: string; kind: "primary" | "secondary"; children: ReactNode }) {
  return (
    <Button href={href} variant={kind} className={`btn btn-${kind}`}>
      <I name={icon} size={18} />
      {children}
    </Button>
  )
}

/** The words of the copy button in each language. */
export function copyWords(lang: Lang) {
  return lang === "en"
    ? { label: "Copy", copied: "Copied", failed: "Copy failed" }
    : { label: "Salin", copied: "Disalin", failed: "Gagal menyalin" }
}

/** A dark code window: its name in the bar, an optional copy button and badge, and the text. */
export function Win({
  lang,
  icon,
  name,
  copy,
  badge,
  className = "",
  soon = false,
  children,
}: {
  lang: Lang
  icon: string
  name: string
  copy?: string
  badge?: ReactNode
  className?: string
  /** The window shows a part that is not built yet; its badge says so (test/pages.test.ts reads the mark). */
  soon?: boolean
  children: ReactNode
}) {
  return (
    <div className={`win ${className}`.trim()} data-ui="" data-soon-block={soon ? "" : undefined}>
      <div className={badge ? "bar bar--badge" : "bar"}>
        <span className="name">
          <I name={icon} size={14} />
          {name}
        </span>
        {copy || badge ? (
          <span className="bar-end">
            {badge}
            {copy ? <CopyButton target={copy} {...copyWords(lang)} /> : null}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  )
}

/** The note beside an install block: the attestation check is optional, and where its tool comes from. */
export function AttestNote({ lang, className }: { lang: Lang; className?: string }) {
  return (
    <p className={className}>
      {ATTEST_NOTE[lang]}{" "}
      <a className="link" href={GH_CLI_URL}>
        {ATTEST_LINK[lang]}
      </a>
    </p>
  )
}

/** A brand logo, as an image: the logo is the owner's trademark (public/brands/icons-credits.json). */
export function Brand({ name, title, size, named = false }: { name: string; title: string; size: number; named?: boolean }) {
  // `named`: the name stands in text beside the logo, so the logo says nothing more to a screen reader
  // eslint-disable-next-line @next/next/no-img-element -- a small SVG served as is: nothing to optimise
  return <img src={`/brands/${name}.svg`} alt={named ? "" : title} width={size} height={size} loading="lazy" />
}
