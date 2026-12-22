import { SitePage } from "@/components/site/chrome"
import { DownloadPage } from "@/components/site/pages/download"
import { pageMetadata } from "@/lib/site/meta"

export const metadata = pageMetadata("id", "download")

export default function Page() {
  return (
    <SitePage lang="id" page="download">
      <DownloadPage lang="id" />
    </SitePage>
  )
}
