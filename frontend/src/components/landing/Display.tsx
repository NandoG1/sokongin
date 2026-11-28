import type { ReactNode } from "react";

/** At display sizes with tight tracking, Plus Jakarta Sans's full stop and comma keep a wide
 * left side-bearing and read as "Anda ." — pull them back to the word. */
export function Display({ text }: { text: string }): ReactNode {
  return text.split(/([.,])/).map((part, i) =>
    part === "." || part === "," ? (
      <span key={i} style={{ marginLeft: "-0.07em" }}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}
