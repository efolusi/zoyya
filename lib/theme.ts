/** Where the person's own theme choice is kept (components/shared/theme-provider.tsx). */
export const THEME_STORAGE_KEY = "zoyya_theme"

/**
 * Runs first in <body>, before the first paint. It sets the theme the provider will set after hydration:
 * the stored choice, else the device's. Without it a device in dark mode paints light first. The theme
 * switch offers light and dark only, so there is no "system" value to store. Storage can be blocked: the
 * script then falls back to the device's theme.
 *
 * It also marks <html> for the motion layer (components/site/site.css): `m-enter` lets the hero enter
 * once, and `mo-js` tells the moments (public/assets/moments) that a script runs; `mo-safe` follows after
 * 2.5 s and shows everything a moment could still hide. Without script none is set and the page stands
 * as written.
 */
export const THEME_SCRIPT = `(function(){try{var t=null;try{var v=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(v==="light"||v==="dark")t=v}catch(e){}if(!t)t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var r=document.documentElement;r.setAttribute("data-theme",t);r.style.colorScheme=t;r.classList.add("m-enter","mo-js");setTimeout(function(){r.classList.add("mo-safe")},2500)}catch(e){}})()`
