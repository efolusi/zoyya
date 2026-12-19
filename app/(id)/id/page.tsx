import { LandingPage } from "@/components/features/landing/landing-page"
import { landingMetadata } from "@/lib/landing/metadata"

export const metadata = landingMetadata("id")

export default function HomePageId() {
  return <LandingPage lang="id" />
}
