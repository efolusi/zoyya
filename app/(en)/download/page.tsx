import { SitePage } from "@/components/site/chrome"
import { DownloadPage } from "@/components/site/pages/download"
import { pageMetadata } from "@/lib/site/meta"

export const metadata = pageMetadata("en", "download")

export default function Page() {
  return (
    <SitePage lang="en" page="download">
      <DownloadPage lang="en" />
    </SitePage>
  )
}
