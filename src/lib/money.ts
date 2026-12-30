// Money is stored as whole cents. Decimal numbers such as 0.1 + 0.2 are not
// exact in JavaScript, but whole numbers are.

/** "1,250.50" -> 125050. Returns null when the text is not a valid amount. */
export function parseMoney(text: string): number | null {
  const clean = text.trim().replace(/,(?=\d{3}(\D|$))/g, "");
  const match = /^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

export function formatMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency, currencyDisplay: "code" }).format(cents / 100);
}

/** 125050 -> "1250.50", for editing in a form. */
export function moneyToInput(cents: number) {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}
