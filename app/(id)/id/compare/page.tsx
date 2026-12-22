import { SitePage } from "@/components/site/chrome"
import { ComparePage } from "@/components/site/pages/compare"
import { pageMetadata } from "@/lib/site/meta"

export const metadata = pageMetadata("id", "compare")

export default function Page() {
  return (
    <SitePage lang="id" page="compare">
      <ComparePage lang="id" />
    </SitePage>
  )
}
