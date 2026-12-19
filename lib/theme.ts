/** Where the person's own theme choice is kept (components/shared/theme-provider.tsx). */
export const THEME_STORAGE_KEY = "zoyya_theme"

/**
 * Runs in <head> before the first paint and sets the theme the provider will set
 * after hydration: the stored choice, else the device's. Without it a device in
 * dark mode paints light first. The theme switch offers light and dark only, so
 * there is no "system" value to store. Storage can be blocked: the script then
 * falls back to the device's theme.
 */
export const THEME_SCRIPT = `(function(){try{var t=null;try{var v=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(v==="light"||v==="dark")t=v}catch(e){}if(!t)t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var r=document.documentElement;r.setAttribute("data-theme",t);r.style.colorScheme=t}catch(e){}})()`
