import { CommandsIndexPage } from "@/components/site/docs/pages"
import { COMMANDS_PAGE, docMetadata } from "@/lib/docs/site"

export const metadata = docMetadata("en", COMMANDS_PAGE)

export default function Page() {
  return <CommandsIndexPage lang="en" />
}
