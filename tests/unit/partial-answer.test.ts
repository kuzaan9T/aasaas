import { expect, test } from "vitest";
import { partialAnswer } from "@/lib/partial-answer";

test("reads an answer at every moment while it is being written", () => {
  const answer = 'Ask "ten" families.\n\nPath C:\\new, price 5 €, thanks 😀.';
  const json = JSON.stringify({ answer, summary: "Not shown" }).replace("€", "\\u20ac");
  let last = "";
  for (let end = 0; end <= json.length; end++) {
    const now = partialAnswer(json.slice(0, end));
    expect(answer.startsWith(now), json.slice(0, end)).toBe(true);
    expect(now.length).toBeGreaterThanOrEqual(last.length);
    last = now;
  }
  expect(last).toBe(answer);
  expect(partialAnswer('{"summary":"x","answer":"y"}')).toBe("");
});
