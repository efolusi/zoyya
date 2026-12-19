import { COPY, type Lang } from "../lib/landing/copy"

/** Every string leaf of an object, with its path (`hero.sub`, `plan.rows.0.title`). */
export function leaves(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]]
  if (Array.isArray(value)) return value.flatMap((item, index) => leaves(item, path ? `${path}.${index}` : String(index)))
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => leaves(item, path ? `${path}.${key}` : key))
  }
  return []
}

/** The shape of a copy object: its paths, in order, without the text. */
export function shape(lang: Lang): string[] {
  return leaves(COPY[lang]).map(([path]) => path)
}

/** The sentences of a text, cut after . ! or ?, so a rule can read one sentence at a time. */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
}
