/**
 * Used by tests only: reads a Content-Security-Policy and a page, and lists what the page would
 * need that the policy forbids. The page is HTML as React and Next write it: double-quoted attributes.
 * It covers the loads this site can make (scripts, styles, fonts, images, frames, plugins, forms,
 * the base address); a load it does not know is not reported, so a new kind of load needs a case here.
 */
export type Policy = Map<string, string[]>

export function parsePolicy(csp: string): Policy {
  const policy: Policy = new Map()
  for (const part of csp.split(';')) {
    const [name, ...sources] = part.trim().split(/\s+/)
    if (name) policy.set(name.toLowerCase(), sources)
  }
  return policy
}

const FALLBACK: Record<string, string[]> = {
  'script-src': ['default-src'],
  'script-src-attr': ['script-src', 'default-src'],
  'style-src': ['default-src'],
  'style-src-attr': ['style-src', 'default-src'],
  'font-src': ['default-src'],
  'img-src': ['default-src'],
  'media-src': ['default-src'],
  'manifest-src': ['default-src'],
  'frame-src': ['child-src', 'default-src'],
  'object-src': ['default-src'],
  'connect-src': ['default-src'],
}

/** The source list that governs a directive: its own, or the first fallback that is set. */
function sourcesOf(policy: Policy, directive: string): string[] | undefined {
  for (const name of [directive, ...(FALLBACK[directive] ?? [])]) {
    const sources = policy.get(name)
    if (sources) return sources
  }
  return undefined
}

/** True when the policy lets `directive` load `url`, a page-relative or absolute address. */
function allows(policy: Policy, directive: string, url: string): boolean {
  const sources = sourcesOf(policy, directive)
  if (!sources) return true
  if (sources.includes("'none'")) return false
  if (/^data:/i.test(url)) return sources.includes('data:')
  if (/^blob:/i.test(url)) return sources.includes('blob:')
  if (!/^[a-z][a-z0-9+.-]*:|^\/\//i.test(url)) return sources.includes("'self'")
  const { origin } = new URL(url.startsWith('//') ? `https:${url}` : url)
  // The site's own address counts as 'self'.
  if (origin === 'https://zoyya.efolusi.com') return sources.includes("'self'")
  const scheme = `${origin.split(':')[0]}:`
  return sources.includes(origin) || sources.includes(scheme)
}

function attributes(tag: string): Record<string, string> {
  const found: Record<string, string> = {}
  for (const m of tag.matchAll(/\s([a-zA-Z][\w:-]*)(?:="([^"]*)")?/g)) found[m[1].toLowerCase()] = m[2] ?? ''
  return found
}

const PRELOAD_AS: Record<string, string> = {
  script: 'script-src',
  style: 'style-src',
  font: 'font-src',
  image: 'img-src',
}

/** Everything the CSS text loads: @import (styles), url() in @font-face (fonts), any other url() (images). */
export function cssViolations(css: string, csp: string, where = 'css'): string[] {
  const policy = parsePolicy(csp)
  const out: string[] = []
  for (const m of css.matchAll(/@import\s+(?:url\()?["']?([^"');\s]+)/g)) {
    if (!allows(policy, 'style-src', m[1])) out.push(`${where}: @import ${m[1]} is not allowed by style-src`)
  }
  const fontBlocks = [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map((m) => m[0])
  const rest = fontBlocks.reduce((text, block) => text.replace(block, ''), css)
  for (const block of fontBlocks) {
    for (const m of block.matchAll(/url\(\s*["']?([^"')]+)/g)) {
      if (!allows(policy, 'font-src', m[1])) out.push(`${where}: font ${m[1]} is not allowed by font-src`)
    }
  }
  for (const m of rest.matchAll(/url\(\s*["']?([^"')]+)/g)) {
    if (!allows(policy, 'img-src', m[1])) out.push(`${where}: ${m[1]} is not allowed by img-src`)
  }
  return out
}

/** What the page at `html` needs that `csp` forbids. An empty list means the policy covers the page. */
export function violations(html: string, csp: string): string[] {
  const policy = parsePolicy(csp)
  const out: string[] = []
  const need = (directive: string, url: string, what: string) => {
    if (url && !allows(policy, directive, url)) out.push(`${directive}: ${what} ${url}`)
  }
  const inlineAllowed = (directive: string) => sourcesOf(policy, directive)?.includes("'unsafe-inline'") ?? true

  for (const m of html.matchAll(/<script\b([^>]*)>/g)) {
    const attrs = attributes(m[1])
    if (attrs.src !== undefined) need('script-src', attrs.src, '<script src>')
    else if (!/json/i.test(attrs.type ?? '') && !inlineAllowed('script-src')) out.push('script-src: inline <script>')
  }
  for (const m of html.matchAll(/<link\b([^>]*)>/g)) {
    const attrs = attributes(m[1])
    const rel = (attrs.rel ?? '').toLowerCase().split(/\s+/)
    const href = attrs.href ?? ''
    if (rel.includes('stylesheet')) need('style-src', href, '<link rel=stylesheet>')
    else if (rel.includes('modulepreload')) need('script-src', href, '<link rel=modulepreload>')
    else if (rel.includes('preload') || rel.includes('prefetch')) {
      const directive = PRELOAD_AS[attrs.as ?? '']
      if (directive) need(directive, href, `<link rel=preload as=${attrs.as}>`)
      else if (attrs.as) out.push(`unknown: <link rel=preload as=${attrs.as}> ${href}`)
    } else if (rel.some((r) => r === 'icon' || r === 'apple-touch-icon' || r === 'mask-icon')) {
      need('img-src', href, '<link rel=icon>')
    } else if (rel.includes('manifest')) need('manifest-src', href, '<link rel=manifest>')
  }
  if (/<style\b/.test(html) && !inlineAllowed('style-src')) out.push('style-src: inline <style>')
  if (/<[a-z][^>]*\sstyle="/.test(html) && !inlineAllowed('style-src-attr')) out.push('style-src-attr: a style attribute')
  if (/<[a-z][^>]*\son[a-z]+="/.test(html) && !inlineAllowed('script-src-attr')) {
    out.push('script-src-attr: an inline event handler')
  }
  for (const m of html.matchAll(/<img\b([^>]*)>/g)) {
    const attrs = attributes(m[1])
    need('img-src', attrs.src ?? '', '<img src>')
    for (const candidate of (attrs.srcset ?? '').split(',')) need('img-src', candidate.trim().split(/\s+/)[0], '<img srcset>')
  }
  for (const m of html.matchAll(/<(video|audio|source|track)\b([^>]*)>/g)) {
    need('media-src', attributes(m[2]).src ?? '', `<${m[1]} src>`)
  }
  for (const m of html.matchAll(/<(iframe|frame)\b([^>]*)>/g)) need('frame-src', attributes(m[2]).src ?? '', `<${m[1]} src>`)
  for (const m of html.matchAll(/<(object|embed)\b([^>]*)>/g)) {
    need('object-src', attributes(m[2]).src ?? attributes(m[2]).data ?? '', `<${m[1]}>`)
  }
  for (const m of html.matchAll(/<form\b([^>]*)>/g)) need('form-action', attributes(m[1]).action ?? '', '<form action>')
  for (const m of html.matchAll(/<base\b([^>]*)>/g)) need('base-uri', attributes(m[1]).href ?? '', '<base href>')
  return out
}
