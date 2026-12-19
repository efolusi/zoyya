import { ogCardResponse } from "@/lib/landing/og-card"

// Built once at deploy time and served as a static file.
export const dynamic = "force-static"

export const GET = () => ogCardResponse("id")
