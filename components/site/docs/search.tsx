"use client"

import { useId, useState } from "react"

export type SearchItem = { title: string; description: string; path: string; group: string }

/** The items whose title, group or description hold every word of the query, in any case. At most `max`. */
export function filterItems(items: SearchItem[], query: string, max = 8): SearchItem[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return items.filter((item) => words.every((w) => `${item.title} ${item.group} ${item.description}`.toLowerCase().includes(w))).slice(0, max)
}

/**
 * The search of the docs: a labelled field and a list of links under it. It searches the title, group and
 * description of every docs page (not the page text). The count of results is read out in a polite live
 * region. Without JavaScript the field does nothing and the lists of the page still hold every link.
 */
export function DocsSearch({
  items,
  label,
  placeholder,
  none,
  count,
}: {
  items: SearchItem[]
  label: string
  placeholder: string
  /** The text when nothing fits. The query is never written back into the page. */
  none: string
  /** The text of the count; `{n}` is the number of results. */
  count: string
}) {
  const [query, setQuery] = useState("")
  const id = useId()
  const found = filterItems(items, query)
  const status = !query.trim() ? "" : found.length ? count.replace("{n}", String(found.length)) : none
  return (
    <div className="docs-search" role="search">
      <label className="docs-search-label" htmlFor={`${id}-q`}>
        {label}
      </label>
      <input
        id={`${id}-q`}
        className="docs-search-input"
        type="search"
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setQuery("")
        }}
      />
      <p className="docs-search-status" aria-live="polite">
        {status}
      </p>
      {found.length ? (
        <ul className="docs-search-results">
          {found.map((item) => (
            <li key={item.path}>
              <a href={item.path}>
                <b>{item.title}</b>
                <span className="t-small">
                  {item.group}: {item.description}
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
