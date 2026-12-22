import { SitePage } from "@/components/site/chrome"
import { PricingPage } from "@/components/site/pages/pricing"
import { pageMetadata } from "@/lib/site/meta"

export const metadata = pageMetadata("en", "pricing")

export default function Page() {
  return (
    <SitePage lang="en" page="pricing">
      <PricingPage lang="en" />
    </SitePage>
  )
}
