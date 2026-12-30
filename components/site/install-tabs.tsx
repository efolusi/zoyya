"use client"

import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { Win } from "./parts"
import { ARCHES, ATTEST_NOTE, KINDS, linesOf, type Arch, type Kind } from "@/lib/install"
import type { Lang } from "@/lib/site/i18n"

/** The choice lives in the address (#linux-rpm-arm64), so a link keeps it and nothing is stored on the device. */
export function hashOf(kind: Kind, arch: Arch): string {
  return `#linux-${kind}-${arch}`
}

function read(): { kind?: Kind; arch?: Arch } {
  const m = /^#linux-(deb|rpm|archive)-(amd64|arm64)$/.exec(window.location.hash)
  return m ? { kind: m[1] as Kind, arch: m[2] as Arch } : {}
}

function save(kind: Kind, arch: Arch) {
  try {
    history.replaceState(history.state, "", hashOf(kind, arch))
  } catch {
    // a sandboxed frame may refuse: the choice lasts for this view only
  }
}

/**
 * The Linux install, as tabs (ARIA tabs pattern: one tab stop, arrow keys, Home and End, automatic activation)
 * and a processor switch. The first render is Debian and amd64, as the server sent it; the last choice comes
 * back from the address after mount.
 */
export function InstallTabs({ lang }: { lang: Lang }) {
  const t = (en: string, id: string) => (lang === "en" ? en : id)
  const [kind, setKind] = useState<Kind>("deb")
  const [arch, setArch] = useState<Arch>("amd64")
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    const v = read()
    if (v.kind) setKind(v.kind)
    if (v.arch) setArch(v.arch)
  }, [])

  function pick(k: Kind, a: Arch) {
    setKind(k)
    setArch(a)
    save(k, a)
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const i = KINDS.indexOf(kind)
    const next =
      e.key === "ArrowRight" ? (i + 1) % KINDS.length
      : e.key === "ArrowLeft" ? (i + KINDS.length - 1) % KINDS.length
      : e.key === "Home" ? 0
      : e.key === "End" ? KINDS.length - 1
      : -1
    if (next < 0) return
    e.preventDefault()
    pick(KINDS[next], arch)
    tabs.current[next]?.focus()
  }

  const names: Record<Kind, string> = {
    deb: t("Debian and Ubuntu", "Debian dan Ubuntu"),
    rpm: t("Fedora and RHEL", "Fedora dan RHEL"),
    archive: t("Any Linux", "Linux apa pun"),
  }

  return (
    <div className="install">
      <div className="install-bar">
        <div className="install-tabs" role="tablist" aria-label={t("Linux distribution", "Distribusi Linux")} onKeyDown={onKey}>
          {KINDS.map((k, i) => (
            <button
              key={k}
              ref={(el) => {
                tabs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`install-tab-${k}`}
              aria-selected={k === kind}
              aria-controls="install-panel"
              tabIndex={k === kind ? 0 : -1}
              onClick={() => pick(k, arch)}
            >
              {names[k]}
            </button>
          ))}
        </div>
        <div className="install-arch" role="group" aria-label={t("Processor", "Prosesor")}>
          {ARCHES.map((a) => (
            <button key={a} type="button" aria-pressed={a === arch} onClick={() => pick(kind, a)}>
              {a}
            </button>
          ))}
        </div>
      </div>
      <div role="tabpanel" id="install-panel" aria-labelledby={`install-tab-${kind}`}>
        <Win lang={lang} icon="terminal" name={t("Terminal", "Terminal")} copy="pkg-cmd">
          <pre id="pkg-cmd" className="nowrap" tabIndex={0} aria-label={`${names[kind]}, ${arch}`} data-kind={kind} data-arch={arch}>
            {linesOf(kind, arch).map((line, n, all) => (
              <span key={n}>
                <span className="p">$</span> {line}
                {n < all.length - 1 ? "\n" : null}
              </span>
            ))}
          </pre>
        </Win>
        <p className="t-small install-note">{ATTEST_NOTE[lang]}</p>
      </div>
    </div>
  )
}
