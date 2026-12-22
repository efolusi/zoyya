"use client"

import { Button } from "@efolusi/meridian"
import { useEffect, useRef, useState } from "react"
import { I } from "./icon"
import { useTheme } from "@/components/shared/theme-provider"

/**
 * Writes a code block to the clipboard without its `$ ` prompts. "done" only when the browser took it;
 * "failed" when it was refused (an insecure origin, a denied permission) or there is no clipboard.
 */
export async function copyText(clipboard: Pick<Clipboard, "writeText"> | undefined, block: string): Promise<"done" | "failed"> {
  try {
    if (!clipboard) return "failed"
    await clipboard.writeText(block.replace(/^\$ /gm, ""))
    return "done"
  } catch {
    return "failed"
  }
}

/**
 * The copy button of a code window: Meridian's Button, size M, secondary. It copies the text of the element
 * named by `target`, without the `$ ` prompts. Its icon swaps to a check and its label to `copied` for
 * 1.6 s; the label sits in a live region, so a screen reader hears the change. When the clipboard is
 * refused (an insecure origin, a denied permission) it says so instead of claiming a copy.
 */
export function CopyButton({ target, label, copied, failed }: { target: string; label: string; copied: string; failed: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle")
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    const text = document.getElementById(target)?.innerText ?? ""
    setState(await copyText(navigator.clipboard, text))
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState("idle"), 1600)
  }

  return (
    <Button type="button" variant="secondary" size="md" className={`btn btn-m btn-secondary copy${state === "done" ? " done" : ""}`} onClick={copy}>
      <span className="ic-copy">
        <I name="copy" size={14} />
      </span>
      <span className="ic-done">
        <I name="check" size={14} />
      </span>
      <span className="lbl" aria-live="polite">
        {state === "done" ? copied : state === "failed" ? failed : label}
      </span>
    </Button>
  )
}

/** Marks a picture paused or playing: its flow lines stop under `.paused` (site.css). */
export function setPaused(picture: { classList: { toggle(name: string, force: boolean): unknown } } | null, paused: boolean) {
  picture?.classList.toggle("paused", paused)
}

/**
 * The pause control of a looping picture (WCAG 2.2.2: anything that moves for more than 5 s can be
 * paused). A toggle button: its name stays "Pause motion" and `aria-pressed` says whether it is on; the
 * icon shows what a press does next. It marks the picture named by `target` paused.
 */
export function PauseButton({ target, label }: { target: string; label: string }) {
  const [paused, setPausedState] = useState(false)
  function toggle() {
    const next = !paused
    setPaused(document.getElementById(target), next)
    setPausedState(next)
  }
  return (
    <button className="pause" type="button" aria-controls={target} aria-pressed={paused} onClick={toggle}>
      <I name={paused ? "play" : "pause"} size={16} />
      <span className="lbl">{label}</span>
    </button>
  )
}

/** The one script file of the site: the two moments of the home page (public/assets/moments), from the site itself. */
export const MOMENTS_SRC = "/assets/moments/moments.js"

/**
 * Loads the moments after React has hydrated the page. They split the statement into letters and lay a
 * stage over the dark section; done before hydration, React would find a page that is not the one it
 * rendered (error #418) and render it again.
 */
export function Moments() {
  useEffect(() => {
    if (document.querySelector(`script[src="${MOMENTS_SRC}"]`)) return
    const script = document.createElement("script")
    script.type = "module"
    script.src = MOMENTS_SRC
    document.body.append(script)
  }, [])
  return null
}

/** The theme switch: an icon button whose name says the theme it switches to. */
export function ThemeButton({ toLight, toDark }: { toLight: string; toDark: string }) {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === "dark"
  return (
    <button className="icon-btn theme-btn" type="button" aria-label={dark ? toLight : toDark} onClick={toggleTheme}>
      <I name={dark ? "sun" : "moon"} size={20} />
    </button>
  )
}

/**
 * The phone menu: the button and the panel it opens. Escape closes it and gives the focus back to the
 * button; so does a click outside it.
 */
export function MobileMenu({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpen(false)
      button.current?.focus()
    }
    const onClick = (event: MouseEvent) => {
      const at = event.target as Node
      if (!panel.current?.contains(at) && !button.current?.contains(at)) setOpen(false)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("click", onClick)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("click", onClick)
    }
  }, [open])

  return (
    <>
      <button
        ref={button}
        className="menu-btn"
        id="menu"
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls="mnav"
        onClick={() => setOpen(!open)}
      >
        <I name="menu" size={20} />
      </button>
      <div ref={panel} className="mnav" id="mnav" hidden={!open}>
        <div className="wrap">{children}</div>
      </div>
    </>
  )
}
