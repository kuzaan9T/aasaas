import { describe, expect, it } from "vitest";
import { formatMoney, moneyToInput, parseMoney } from "@/lib/money";

describe("parseMoney", () => {
  it.each([
    ["1000", 100_000],
    ["1,250.50", 125_050],
    ["0.1", 10],
    ["19.99", 1_999],
    [" 7 ", 700],
    ["0", 0],
  ])("reads %j as %i cents", (text, cents) => expect(parseMoney(text)).toBe(cents));

  it.each(["", "abc", "-5", "1.234", "1e5", "1,00", "12345678901"])("rejects %j", (text) =>
    expect(parseMoney(text)).toBeNull(),
  );

  it("survives a round trip through the edit form", () => {
    for (const cents of [0, 5, 10, 1_999, 125_050]) expect(parseMoney(moneyToInput(cents))).toBe(cents);
  });
});

it("formats with the currency code", () => {
  expect(formatMoney(125_050, "USD").replace(/\s/g, " ")).toBe("USD 1,250.50");
});
