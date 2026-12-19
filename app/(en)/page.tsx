import { LandingPage } from "@/components/features/landing/landing-page"
import { landingMetadata } from "@/lib/landing/metadata"

export const metadata = landingMetadata("en")

export default function HomePage() {
  return <LandingPage lang="en" />
}
