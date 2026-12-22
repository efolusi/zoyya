import { SitePage } from "@/components/site/chrome"
import { SecurityPage } from "@/components/site/pages/security"
import { pageMetadata } from "@/lib/site/meta"

export const metadata = pageMetadata("en", "security")

export default function Page() {
  return (
    <SitePage lang="en" page="security">
      <SecurityPage lang="en" />
    </SitePage>
  )
}
