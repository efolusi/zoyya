import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

// The tests that read a rendered page in headless Chrome (test/browser/). They need the built site running and
// SITE_URL pointing at it, so they are apart from `pnpm test`; CI runs them after the build.
export default defineConfig({
  test: {
    include: ["test/browser/**/*.e2e.ts"],
    environment: "node",
    testTimeout: 600_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
})
