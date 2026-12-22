import { SitePage } from "@/components/site/chrome"
import { ComparePage } from "@/components/site/pages/compare"
import { pageMetadata } from "@/lib/site/meta"

export const metadata = pageMetadata("en", "compare")

export default function Page() {
  return (
    <SitePage lang="en" page="compare">
      <ComparePage lang="en" />
    </SitePage>
  )
}
