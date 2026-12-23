import { spawn, type ChildProcess } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

// A headless Chrome driven over the DevTools protocol, with no package beyond Node's own WebSocket: the tests in
// this folder read what the browser computed on a real page. --headless=new never shows a window. Taken from the
// cops site (test/browser/chrome.ts) and kept the same but for the view's scale and motion.

const CHROME_PATHS: Record<string, string> = {
  darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  linux: "/usr/bin/google-chrome",
}

type Message = { id?: number; method?: string; params?: Record<string, unknown>; sessionId?: string; result?: unknown; error?: { message: string } }

/** A width, a theme, and optionally a device scale (2 for the pictures at 2x) and motion left on. */
export type View = { width: number; theme: "light" | "dark"; scale?: number; motion?: boolean }

export class Tab {
  constructor(
    private chrome: Chrome,
    readonly sessionId: string,
    private targetId: string,
  ) {}
  send<T = Record<string, unknown>>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    return this.chrome.send<T>(method, params, this.sessionId)
  }
  /** The value of an expression on the page; a promise is awaited. */
  async ev<T>(expression: string): Promise<T> {
    const r = await this.send<{ result: { value: T }; exceptionDetails?: { exception?: { description?: string }; text: string } }>("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  /** One key, pressed and let go, as a keyboard sends it. */
  async key(key: string, code: string, keyCode: number, shift = false) {
    const text = key === "Enter" ? "\r" : undefined
    const modifiers = shift ? 8 : 0
    await this.send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key, code, windowsVirtualKeyCode: keyCode, modifiers, ...(text ? { text } : {}) })
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: keyCode, modifiers })
  }
  tab() {
    return this.key("Tab", "Tab", 9)
  }
  /** Holds the pseudo-classes (hover, active, focus, focus-visible) on every element that matches `selector`. */
  async force(selector: string, states: string[]) {
    await this.send("DOM.enable")
    await this.send("CSS.enable")
    const { root } = await this.send<{ root: { nodeId: number } }>("DOM.getDocument", { depth: 0 })
    const { nodeIds } = await this.send<{ nodeIds: number[] }>("DOM.querySelectorAll", { nodeId: root.nodeId, selector })
    for (const nodeId of nodeIds) await this.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: states })
    return nodeIds.length
  }
  close() {
    return this.chrome.send("Target.closeTarget", { targetId: this.targetId })
  }
}

export class Chrome {
  private id = 0
  private pending = new Map<number, (m: Message) => void>()
  private listeners = new Set<(m: Message) => void>()
  private constructor(
    private ws: WebSocket,
    private child: ChildProcess,
    private profile: string,
  ) {
    ws.addEventListener("message", (e) => {
      const m = JSON.parse(String(e.data)) as Message
      if (m.id && this.pending.has(m.id)) {
        this.pending.get(m.id)!(m)
        this.pending.delete(m.id)
      } else this.listeners.forEach((f) => f(m))
    })
  }

  static async start(): Promise<Chrome> {
    const path = process.env.CHROME_PATH ?? CHROME_PATHS[process.platform]
    if (!path) throw new Error(`no Chrome for ${process.platform}: set CHROME_PATH`)
    const profile = mkdtempSync(join(tmpdir(), "zoyya-site-browser-"))
    const child = spawn(path, ["--headless=new", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--mute-audio", "about:blank"], { stdio: "ignore" })
    let port = 0
    for (let i = 0; i < 300 && !port; i++) {
      await new Promise((r) => setTimeout(r, 100))
      try {
        port = parseInt(readFileSync(join(profile, "DevToolsActivePort"), "utf8"), 10) || 0
      } catch {
        // Chrome has not written the file yet
      }
    }
    if (!port) throw new Error("Chrome did not open its debugging port")
    const version = (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()) as { webSocketDebuggerUrl: string }
    const ws = new WebSocket(version.webSocketDebuggerUrl)
    await new Promise((r) => ws.addEventListener("open", r, { once: true }))
    return new Chrome(ws, child, profile)
  }

  send<T>(method: string, params: Record<string, unknown> = {}, sessionId?: string): Promise<T> {
    return new Promise((resolve, reject) => {
      const id = ++this.id
      this.pending.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result as T)))
      this.ws.send(JSON.stringify({ id, method, params, sessionId }))
    })
  }

  /** Opens `url` at a width and a theme, with reduced motion unless `motion` is set, and waits for the load and the fonts. */
  async open(url: string, view: View): Promise<Tab> {
    const { targetId } = await this.send<{ targetId: string }>("Target.createTarget", { url: "about:blank" })
    const { sessionId } = await this.send<{ sessionId: string }>("Target.attachToTarget", { targetId, flatten: true })
    const tab = new Tab(this, sessionId, targetId)
    await tab.send("Page.enable")
    await tab.send("Emulation.setDeviceMetricsOverride", { width: view.width, height: view.width < 600 ? 844 : 900, deviceScaleFactor: view.scale ?? 1, mobile: view.width < 600 })
    await tab.send("Emulation.setEmulatedMedia", {
      features: [
        { name: "prefers-color-scheme", value: view.theme },
        { name: "prefers-reduced-motion", value: view.motion ? "no-preference" : "reduce" },
      ],
    })
    const loaded = new Promise<void>((resolve) => {
      const f = (m: Message) => {
        if (m.sessionId === sessionId && m.method === "Page.loadEventFired") {
          this.listeners.delete(f)
          resolve()
        }
      }
      this.listeners.add(f)
    })
    await tab.send("Page.navigate", { url })
    await loaded
    await tab.ev("document.fonts.ready.then(() => 1)")
    return tab
  }

  async stop() {
    this.ws.close()
    this.child.kill()
    await new Promise((r) => setTimeout(r, 200))
    rmSync(this.profile, { recursive: true, force: true })
  }
}
