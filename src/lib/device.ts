/** "Chrome on Windows" from the long text a browser sends about itself. */
export function describeDevice(userAgent: string | null | undefined) {
  const ua = userAgent ?? "";
  const find = (names: [RegExp, string][]) => names.find(([pattern]) => pattern.test(ua))?.[1];
  // The order matters: Edge and Opera also call themselves Chrome, and Chrome calls itself Safari.
  const browser = find([[/Edg/, "Edge"], [/OPR|Opera/, "Opera"], [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"]]);
  const system = find([[/Android/, "Android"], [/iPhone|iPad/, "iOS"], [/Windows/, "Windows"], [/Mac OS/, "macOS"], [/Linux/, "Linux"]]);
  return [browser, system].filter(Boolean).join(" on ") || "Unknown device";
}
