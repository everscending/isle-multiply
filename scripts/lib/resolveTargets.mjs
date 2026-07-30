/**
 * No args -> every available asset name. Explicit args -> just those names,
 * in the given order; throws (rather than silently skipping) if any name
 * has no matching prompt.
 */
export function resolveTargets(args, availableNames) {
  if (args.length === 0) return [...availableNames];

  const available = new Set(availableNames);
  const unknown = args.filter((name) => !available.has(name));
  if (unknown.length > 0) {
    throw new Error(
      `error: no prompt found in assets/ASSET_PROMPTS.md for: ${unknown.join(", ")}`,
    );
  }
  return [...args];
}
