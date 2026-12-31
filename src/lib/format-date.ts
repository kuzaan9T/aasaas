export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" });
