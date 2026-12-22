import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    include: ["**/*.test.ts"],
    // zoyya-cli is the command line, checked out by CI at the commit cli-version.json pins; the site
    // tests read its Go source and must never run anything that is in it.
    exclude: ["**/node_modules/**", "**/.next/**", "**/.open-next/**", "zoyya-cli/**"],
    environment: "node",
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
})
