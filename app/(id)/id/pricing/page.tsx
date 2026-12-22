import { SitePage } from "@/components/site/chrome"
import { PricingPage } from "@/components/site/pages/pricing"
import { pageMetadata } from "@/lib/site/meta"

export const metadata = pageMetadata("id", "pricing")

export default function Page() {
  return (
    <SitePage lang="id" page="pricing">
      <PricingPage lang="id" />
    </SitePage>
  )
}
