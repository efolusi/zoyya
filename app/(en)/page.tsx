import { SitePage } from "@/components/site/chrome"
import { HomePage } from "@/components/site/pages/home"
import { pageMetadata } from "@/lib/site/meta"

export const metadata = pageMetadata("en", "home")

export default function Page() {
  return (
    <SitePage lang="en" page="home" moments>
      <HomePage lang="en" />
    </SitePage>
  )
}
