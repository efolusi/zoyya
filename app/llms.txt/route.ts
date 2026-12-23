import { llmsTxt } from "@/lib/seo/llms"

// Written once at build time, from the same data as the pages.
export const dynamic = "force-static"

export function GET() {
  return new Response(llmsTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
