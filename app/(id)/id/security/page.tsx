import { SitePage } from "@/components/site/chrome"
import { SecurityPage } from "@/components/site/pages/security"
import { pageMetadata } from "@/lib/site/meta"

export const metadata = pageMetadata("id", "security")

export default function Page() {
  return (
    <SitePage lang="id" page="security">
      <SecurityPage lang="id" />
    </SitePage>
  )
}
