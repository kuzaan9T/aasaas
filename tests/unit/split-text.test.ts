import { describe, expect, it } from "vitest";
import { splitText } from "@/lib/split-text";

const sentence = "Water arrives by truck twice a week, and nobody has confirmed the price. ";

describe("splitText", () => {
  it("leaves a short text alone", () => {
    expect(splitText("Start small.")).toEqual({ start: "Start small.", rest: "" });
  });

  it("cuts after a whole sentence and loses nothing", () => {
    const text = sentence.repeat(9).trim();
    const { start, rest } = splitText(text);
    expect(start.length).toBeLessThanOrEqual(280);
    expect(start.endsWith("price.")).toBe(true);
    expect(`${start} ${rest}`).toBe(text);
  });

  it("does not cut inside an amount, and does not hide only a few words", () => {
    expect(splitText(`${"word ".repeat(70)}costs USD 1.50 each`).rest).toBe("");
    expect(splitText(`${"a".repeat(400)}. Short end.`).rest).toBe("");
  });
});
