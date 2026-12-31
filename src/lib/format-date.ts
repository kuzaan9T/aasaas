export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" });

/** With the time, in the time zone the user chose. */
export const formatTime = (date: Date, timeZone: string) =>
  `${date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: timeZone || "UTC" })}${timeZone ? "" : " UTC"}`;
