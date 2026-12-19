import { Fragment } from "react"
import type { SessionLine } from "@/lib/landing/copy"

/**
 * One line of a command or of inline code, each word on one line of its box. A hyphen is a place
 * where a browser may break a line, which would cut `--only` in two; a word that cannot break
 * is taken out of that rule. The spaces stay plain text, so copying the text copies the command
 * as typed.
 */
export function Words({ line }: { line: string }) {
  return line.split(" ").map((word, index) => (
    <Fragment key={index}>
      {index > 0 ? " " : null}
      <span className="kl-word">{word}</span>
    </Fragment>
  ))
}

/** Text with `backticks` rendered as inline code. A backtick is never left in the page. */
export function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, index) =>
        index % 2 === 1 ? (
          <code key={index} className="kl-ic">
            <Words line={part} />
          </code>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  )
}

/**
 * A terminal session: the commands a person types, each with a `$` prompt, and what the machine
 * printed under them. A line never wraps (`white-space: pre`): a wrapped command would read as a
 * line of output. A line wider than the box scrolls inside the box, which shows a shadow at the
 * edge where more is hidden. The prompt is not part of the command: it is hidden from screen
 * readers and from selection, so copying a command leaves it out. The last line of output a
 * person is meant to read is `key`, set apart by colour and weight (never by colour alone: it is
 * the line the page talks about).
 */
export function Session({ lines, label }: { lines: readonly SessionLine[]; label: string }) {
  return (
    <div className="kl-cmd" role="group" aria-label={label}>
      <pre className="kl-code kl-code--session" tabIndex={0}>
        <code>
          {lines.map((line, index) =>
            line.kind === "cmd" ? (
              <span key={index} className="kl-line">
                <span className="kl-prompt" aria-hidden="true">
                  ${" "}
                </span>
                {line.text}
              </span>
            ) : (
              <span key={index} className={line.key ? "kl-out kl-out--key" : "kl-out"}>
                {line.text}
              </span>
            ),
          )}
        </code>
      </pre>
    </div>
  )
}
