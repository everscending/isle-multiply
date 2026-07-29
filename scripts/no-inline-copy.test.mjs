import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// ADR-0004: content/narrator.ts is the single source of player-facing copy;
// screens hold no literal player-facing strings. This is a general structural
// rule, not a check against today's known strings — any future JSX text node
// added to a listed screen must fail this test.
//
// Scoped to IslandScreen.tsx for now — that's this ticket's acceptance
// criterion. Add a screen here once it gets the same treatment; TitleScreen
// and ChartScreen still hold literal strings and are not yet covered.

const SCREEN_FILES = [join(import.meta.dirname, "..", "src", "screens", "IslandScreen.tsx")];

/** Paren-balanced bodies of every `return (...)` in the file — i.e. the JSX trees. */
function returnedJsxBlocks(source) {
  const blocks = [];
  const opener = /return \(/g;
  let m;
  while ((m = opener.exec(source))) {
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    while (i < source.length && depth > 0) {
      if (source[i] === "(") depth++;
      else if (source[i] === ")") depth--;
      i++;
    }
    blocks.push(source.slice(start, i - 1));
  }
  return blocks;
}

/** Direct JSX text children: `>...text...<` with no braces or angle brackets inside. */
function inlineTextNodes(source) {
  const jsx = returnedJsxBlocks(source).join("\n");
  const matches = [...jsx.matchAll(/>([^<>{}]+)</g)].map((m) => m[1].trim());
  return matches.filter((text) => /[A-Za-z]/.test(text));
}

describe("screens hold no literal player-facing strings (ADR-0004)", () => {
  for (const file of SCREEN_FILES) {
    it(`rejects any inline JSX text in ${file.split("/").slice(-2).join("/")}`, () => {
      const offenders = inlineTextNodes(readFileSync(file, "utf8"));
      expect(offenders).toEqual([]);
    });
  }
});
