import { ErrorsPage } from "@/components/site/docs/pages"
import { ERRORS_PAGE, docMetadata } from "@/lib/docs/site"

export const metadata = docMetadata("id", ERRORS_PAGE)

export default function Page() {
  return <ErrorsPage lang="id" />
}
