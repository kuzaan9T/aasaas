/** Keeps a small choice of this browser, such as the theme, for a year. Never for anything private. */
export const remember = (name: "theme" | "sidebar" | "business", value: string) => {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
};
