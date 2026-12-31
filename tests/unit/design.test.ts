import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

// These files need colours of their own: Google's logo, the drawing of the assistant, one colour
// for each specialist, the two samples under Appearance and downloads that open outside Aasaas.
const OWN_COLOURS = ["google-button.tsx", "orb.tsx", "adviser-mark.tsx", "theme-form.tsx", "library.ts"];

test("every page takes its colours from globals.css", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((file) => /\.tsx?$/.test(file) && !OWN_COLOURS.some((own) => file.endsWith(own)));
  expect(files.length).toBeGreaterThan(100);
  const wrong = files.filter((file) => /#[0-9a-f]{6}\b|-(teal|amber|orange|red|green|blue|gray|slate|zinc|stone|neutral)-\d{2,3}\b/i.test(readFileSync(`src/${file}`, "utf8")));
  expect(wrong).toEqual([]);
});
