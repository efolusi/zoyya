import { SitePage } from "@/components/site/chrome"
import { DocsPage } from "@/components/site/pages/docs"
import { pageMetadata } from "@/lib/site/meta"

export const metadata = pageMetadata("en", "docs")

export default function Page() {
  return (
    <SitePage lang="en" page="docs">
      <DocsPage lang="en" />
    </SitePage>
  )
}
