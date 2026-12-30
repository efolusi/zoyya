import { themeInitScript } from "@efolusi/meridian/theme"

/**
 * Runs first in <body>, before the first paint. The theme part is Meridian's own (themeInitScript): the choice
 * its ThemeToggle stores (localStorage `efolusi-theme`, then the `efolusi_theme` cookie), else the device's. The
 * header's theme button is that ThemeToggle, so the script and the button read one contract.
 *
 * It also marks <html> for the motion layer (components/site/site.css): `m-enter` lets the hero enter
 * once, and `mo-js` tells the moments (public/assets/moments) that a script runs; `mo-safe` follows after
 * 2.5 s and shows everything a moment could still hide. Without script none is set and the page stands
 * as written.
 */
export const THEME_SCRIPT = `${themeInitScript()}(function(){try{var r=document.documentElement;r.classList.add("m-enter","mo-js");setTimeout(function(){r.classList.add("mo-safe")},2500)}catch(e){}})()`
