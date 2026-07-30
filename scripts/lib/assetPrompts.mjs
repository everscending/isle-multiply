const STYLE_BLOCK_HEADING = /^## The style block/;
const ASSET_HEADING = /^\*\*([a-z][a-z0-9]*(?:-[a-z0-9]+)*)\*\*/;
const TRAILING_NOTE = /\s*\*\([^]*?\)\*\s*$/;

function blockquoteFrom(lines, startIndex) {
  const collected = [];
  let i = startIndex;
  while (i < lines.length && lines[i].startsWith(">")) {
    collected.push(lines[i].replace(/^>\s?/, ""));
    i += 1;
  }
  return collected.join(" ").trim();
}

/**
 * Parses assets/ASSET_PROMPTS.md into the style block plus a ready-to-send
 * prompt string per asset name (style block substituted in, blockquotes
 * joined to one line, trailing "*(Note: ...)*" asides stripped).
 */
export function parseAssetPrompts(markdown) {
  const lines = markdown.split("\n");

  const styleHeadingIndex = lines.findIndex((line) => STYLE_BLOCK_HEADING.test(line));
  if (styleHeadingIndex === -1) {
    throw new Error("error: no '## The style block' heading found in asset prompt pack");
  }
  const styleBlockStart = lines.findIndex(
    (line, i) => i > styleHeadingIndex && line.startsWith(">"),
  );
  const styleBlock = blockquoteFrom(lines, styleBlockStart);

  const prompts = {};
  for (let i = 0; i < lines.length; i += 1) {
    const match = lines[i].match(ASSET_HEADING);
    if (!match) continue;
    const name = match[1];
    const blockquoteStart = i + 1;
    if (!lines[blockquoteStart]?.startsWith(">")) continue;
    const raw = blockquoteFrom(lines, blockquoteStart);
    const withStyle = raw.replace("[style block]", styleBlock);
    prompts[name] = withStyle.replace(TRAILING_NOTE, "");
  }

  return { styleBlock, prompts };
}
