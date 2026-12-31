export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" });

/** With the time, in the time zone the user chose. */
export const formatTime = (date: Date, timeZone: string) =>
  `${date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: timeZone || "UTC" })}${timeZone ? "" : " UTC"}`;

/** Follows the clock of the founder. Without a time zone nobody knows whether it is morning. */
export function greeting(now: Date, timeZone: string) {
  if (!timeZone) return "Welcome";
  const hour = Number(now.toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone }));
  return hour < 5 || hour >= 18 ? "Good evening" : hour < 12 ? "Good morning" : "Good afternoon";
}
