/**
 * Splits a long text after a whole sentence, so a page can show the start and fold the rest.
 * `rest` is empty when the text is short, or when only a few words would be hidden.
 */
export function splitText(text: string, limit = 280): { start: string; rest: string } {
  if (text.length <= limit * 1.3) return { start: text, rest: "" };
  const ends = [...text.matchAll(/[.!?]["”)]?\s/g)].map((match) => match.index + match[0].length);
  // The last sentence that ends before the limit, or the first one when it is already longer.
  const cut = ends.filter((end) => end <= limit).at(-1) ?? ends[0];
  if (!cut || text.length - cut < 80) return { start: text, rest: "" };
  return { start: text.slice(0, cut).trim(), rest: text.slice(cut).trim() };
}
