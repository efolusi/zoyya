"use client"

import { languageCookie } from "@efolusi/meridian/lang"
import { useEffect } from "react"
import type { Lang } from "@/lib/site/i18n"

/**
 * Remembers the language of the page a reader opened, so the picker at `/` sends them back to it next time:
 * a reader in Indonesia who opened /en on purpose gets /en again. The language rule of every Efolusi site
 * keeps the choice on the reader's side: the page's own script writes the cookie `lang` when it loads, and no
 * page answer carries Set-Cookie, so a cache may keep the page (lib/lang-route.ts).
 */
export function RememberLanguage({ lang }: { lang: Lang }) {
  useEffect(() => {
    document.cookie = languageCookie(lang)
  }, [lang])
  return null
}
