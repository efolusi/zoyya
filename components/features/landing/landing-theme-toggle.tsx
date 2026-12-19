"use client"

import { useTheme } from "@/components/shared/theme-provider"

/**
 * Light/dark switch. Two choices only, as in every Efolusi product: there is no
 * "system" option. A first visit starts in the device's theme (the script in
 * <head>, lib/theme.ts); after the person switches, their choice is kept.
 * The icon shows the theme the button switches to.
 */
export function LandingThemeToggle({ labelToLight, labelToDark }: { labelToLight: string; labelToDark: string }) {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === "dark"
  return (
    <button type="button" onClick={toggleTheme} aria-label={dark ? labelToLight : labelToDark} className="kl-iconbtn">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </>
        ) : (
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        )}
      </svg>
    </button>
  )
}
