/** Reads the answer from JSON that is still being written, for example `{"answer":"You could st`. */
export function partialAnswer(json: string) {
  // Only complete characters: an escape such as \n can arrive in two halves.
  const written = /^\s*\{\s*"answer"\s*:\s*"((?:[^"\\]|\\u[0-9a-fA-F]{4}|\\[^u])*)/.exec(json)?.[1];
  if (!written) return "";
  try {
    return (JSON.parse(`"${written}"`) as string).replace(/[\uD800-\uDBFF]$/, "");
  } catch {
    return "";
  }
}
