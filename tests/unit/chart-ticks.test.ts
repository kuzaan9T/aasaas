import { describe, expect, it } from "vitest";
import { chartTicks } from "@/lib/chart-ticks";

describe("chartTicks", () => {
  it("covers the range with round amounts and always includes zero", () => {
    expect(chartTicks(18_000, 318_000)).toEqual([0, 100_000, 200_000, 300_000, 400_000]);
    expect(chartTicks(-82_000, 218_000)).toEqual([-100_000, 0, 100_000, 200_000, 300_000]);
    expect(chartTicks(-50_000, -10_000)).toContain(0);
  });

  it("copes with a business without any figures", () => {
    expect(chartTicks(0, 0)).toEqual([0]);
  });
});
