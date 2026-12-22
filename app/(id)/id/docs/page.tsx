import { SitePage } from "@/components/site/chrome"
import { DocsPage } from "@/components/site/pages/docs"
import { pageMetadata } from "@/lib/site/meta"

export const metadata = pageMetadata("id", "docs")

export default function Page() {
  return (
    <SitePage lang="id" page="docs">
      <DocsPage lang="id" />
    </SitePage>
  )
}
