import { describe, expect, it } from "vitest";
import { readIdea } from "@/lib/read-idea";

describe("readIdea", () => {
  it("finds one city and one amount", () => {
    expect(readIdea("A coffee shop in hargeisa. I have $3,000 to start.")).toEqual({ city: "Hargeisa", budget: "3000", currency: "USD" });
    expect(readIdea("Parcels in Nairobi, 50000 KES")).toEqual({ city: "Nairobi", budget: "50000", currency: "KES" });
    expect(readIdea("I have 800 dollars.")).toEqual({ budget: "800", currency: "USD" });
    expect(readIdea("I have USD 1000.50.")).toEqual({ budget: "1000.50", currency: "USD" });
  });

  it("does not guess between two amounts or two cities", () => {
    expect(readIdea("Sell bags for $6 with $1000 to start, in Mogadishu or Kismayo")).toEqual({});
  });

  it("ignores numbers without a currency and short forms it cannot be sure about", () => {
    expect(readIdea("80 bags a month for 3 families")).toEqual({});
    expect(readIdea("I have $3k")).toEqual({});
  });
});
