"use client"

import { Button } from "@efolusi/meridian/forms/Button.js"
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

type Line = { style: { animation: string }; getBoundingClientRect(): unknown }

/**
 * Plays a picture's flow from its start again. A finished CSS animation is no longer listed by getAnimations, so
 * each flow line drops its animation, the layout is read once, and the stylesheet's animation starts anew.
 */
export function replay(picture: { querySelectorAll(selector: string): Iterable<Line> }) {
  const lines = [...picture.querySelectorAll(".flow-line")]
  for (const l of lines) l.style.animation = "none"
  lines[0]?.getBoundingClientRect()
  for (const l of lines) l.style.animation = ""
}

/**
 * The flow lines of the pictures run for under 5 s and come to rest on their finished frame (site.css), so no
 * pause control is needed (WCAG 2.2.2). This plays a picture again when the pointer comes onto it, when the
 * focus comes into its section, and when it is scrolled back into view.
 */
export function FlowReplay() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const pictures = [...document.querySelectorAll<HTMLElement>(".flow")]
    const off: (() => void)[] = []
    const seen = new WeakSet<Element>()
    const view = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        if (seen.has(e.target)) replay(e.target as HTMLElement)
        else seen.add(e.target)
      }
    })
    for (const picture of pictures) {
      const play = () => replay(picture)
      const area = picture.closest("section") ?? picture
      picture.addEventListener("pointerenter", play)
      area.addEventListener("focusin", play)
      view.observe(picture)
      off.push(() => {
        picture.removeEventListener("pointerenter", play)
        area.removeEventListener("focusin", play)
      })
    }
    return () => {
      view.disconnect()
      off.forEach((f) => f())
    }
  }, [])
  return null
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

/**
 * Escape closes a header tool's name (WCAG 1.4.13) and leaves the focus where it is; the name comes back once the
 * pointer leaves the tool or the focus moves on.
 */
export function TipDismiss() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      for (const tool of document.querySelectorAll<HTMLElement>(".head-tools .tool[data-tip]"))
        if (tool.matches(":hover, :focus-visible")) tool.dataset.tipClosed = ""
    }
    const reopen = (e: Event) => {
      const tool = e.target instanceof Element ? e.target.closest<HTMLElement>(".head-tools .tool[data-tip]") : null
      if (!tool || (e instanceof PointerEvent && e.relatedTarget instanceof Node && tool.contains(e.relatedTarget))) return
      delete tool.dataset.tipClosed
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("focusout", reopen)
    document.addEventListener("pointerout", reopen)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("focusout", reopen)
      document.removeEventListener("pointerout", reopen)
    }
  }, [])
  return null
}

/**
 * The theme switch: an icon button whose name says the theme it switches to. Both pairs of icon and name are in
 * the markup, and site.css shows the one that fits `data-theme` (set by the head script before the first paint)
 * or, without script, the device's theme. So the first frame is right, before hydration and without script. The
 * hidden pair is display: none, out of the accessibility tree, so the button has exactly one name. The tooltip
 * reads data-tip on a light page and data-tip-light on a dark one.
 */
export function ThemeButton({ toLight, toDark }: { toLight: string; toDark: string }) {
  const { toggleTheme } = useTheme()
  return (
    <button className="tool tool-icon theme-btn" type="button" data-tip={toDark} data-tip-light={toLight} onClick={toggleTheme}>
      <span className="theme-to-dark">
        <I name="moon" size={20} />
        <span className="sr-only">{toDark}</span>
      </span>
      <span className="theme-to-light">
        <I name="sun" size={20} />
        <span className="sr-only">{toLight}</span>
      </span>
    </button>
  )
}

/**
 * The phone menu: the button and the panel it opens. Escape closes it and gives the focus back to the
 * button; so does a click outside it. On open the focus moves to the first link, with its ring only when the
 * menu was opened by keyboard (header standard, 2026-12-26). Focus that leaves the header closes it, so a
 * focused control is never hidden under the panel. The button shows an X while the menu is open.
 */
export function MobileMenu({ open: openName, close: closeName, children }: { open: string; close: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const byKeyboard = useRef(false)

  useEffect(() => {
    if (!open) return
    panel.current?.querySelector<HTMLElement>("a[href]")?.focus({ focusVisible: byKeyboard.current } as FocusOptions)
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpen(false)
      button.current?.focus()
    }
    const onClick = (event: MouseEvent) => {
      const at = event.target as Node
      if (!panel.current?.contains(at) && !button.current?.contains(at)) setOpen(false)
    }
    const onFocus = (event: FocusEvent) => {
      const at = event.target as Node
      if (!panel.current?.contains(at) && !button.current?.contains(at)) setOpen(false)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("click", onClick)
    document.addEventListener("focusin", onFocus)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("click", onClick)
      document.removeEventListener("focusin", onFocus)
    }
  }, [open])

  return (
    <>
      <button
        ref={button}
        className="menu-btn"
        id="menu"
        type="button"
        aria-label={open ? closeName : openName}
        aria-expanded={open}
        aria-controls="mnav"
        onClick={(event) => {
          // a click by keyboard (Enter or Space) has no pointer position: detail is 0
          byKeyboard.current = event.detail === 0
          setOpen(!open)
        }}
      >
        <I name={open ? "x" : "menu"} size={20} />
      </button>
      <div ref={panel} className="mnav" id="mnav" hidden={!open}>
        <div className="wrap">{children}</div>
      </div>
    </>
  )
}
