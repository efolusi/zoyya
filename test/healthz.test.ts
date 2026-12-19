import { afterEach, describe, expect, it, vi } from "vitest"
import { GET, dynamic } from "../app/healthz/route"

afterEach(() => vi.unstubAllEnvs())

describe("GET /healthz", () => {
  it("says the site is up and which release it is", async () => {
    vi.stubEnv("RELEASE_SHA", "0123456789abcdef0123456789abcdef01234567")
    const res = GET()
    expect(res.status).toBe(200)
    expect(res.headers.get("content-type")).toMatch(/^application\/json/)
    expect(await res.json()).toEqual({ ok: true, release: "0123456789abcdef0123456789abcdef01234567" })
  })

  it("says dev for a build that did not come from CI", async () => {
    vi.stubEnv("RELEASE_SHA", "")
    expect(await GET().json()).toEqual({ ok: true, release: "dev" })
  })

  it("is never cached and never indexed, and is rendered on each request", () => {
    // A cached answer would show the old release after a deploy that did not land.
    expect(dynamic).toBe("force-dynamic")
    const res = GET()
    expect(res.headers.get("cache-control")).toBe("no-store")
    expect(res.headers.get("x-robots-tag")).toBe("noindex")
  })
})
