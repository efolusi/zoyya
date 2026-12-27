import { llmsFullTxt } from "@/lib/seo/llms-full"

// Written once at build time, from the same data as the docs pages.
export const dynamic = "force-static"

export function GET() {
  return new Response(llmsFullTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
