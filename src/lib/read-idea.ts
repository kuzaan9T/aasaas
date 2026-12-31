import type { CURRENCIES } from "./workspace-schema";

type Found = { city?: string; budget?: string; currency?: (typeof CURRENCIES)[number] };

const CITIES = [
  "Mogadishu", "Muqdisho", "Hargeisa", "Hargeysa", "Kismayo", "Garowe", "Bosaso", "Baidoa", "Berbera", "Burao",
  "Galkayo", "Borama", "Beledweyne", "Jowhar", "Merca", "Nairobi", "Mombasa", "Garissa", "Addis Ababa", "Jijiga", "Djibouti",
];
const CURRENCY_WORDS = {
  USD: String.raw`\$|usd|dollars?`,
  KES: "kes|ksh",
  ETB: "etb|birr",
  SOS: "sos",
  DJF: "djf",
  EUR: "€|eur|euros?",
  GBP: "£|gbp|pounds?",
} as const;

/**
 * Finds the city and the money in a description, so nobody has to type them twice.
 * Simple rules, no AI. With two cities or two amounts it finds nothing: a question is better than a guess.
 */
export function readIdea(idea: string): Found {
  const found: Found = {};
  const cities = CITIES.filter((city) => new RegExp(String.raw`\b${city}\b`, "i").test(idea));
  if (cities.length === 1) found.city = cities[0];

  const number = String.raw`\d[\d,]*(?:\.\d{1,2})?`;
  const amounts = Object.entries(CURRENCY_WORDS).flatMap(([currency, words]) => {
    const pattern = new RegExp(String.raw`(?<![\w.])(?:${words})\s?(${number})(?![\d.]*\s?[kKmM]\b)|(?<![\d.,])(${number})\s?(?:${words})(?!\w)`, "gi");
    return [...idea.matchAll(pattern)].map((match) => ({ currency, amount: (match[1] ?? match[2] ?? "").replaceAll(",", "") }));
  });
  if (amounts.length === 1) {
    found.budget = amounts[0]!.amount;
    found.currency = amounts[0]!.currency as Found["currency"];
  }
  return found;
}
