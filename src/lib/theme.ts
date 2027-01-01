import { cookies } from "next/headers";
import { THEMES, type Theme } from "./founder-schema";

/** For pages before login: the theme this browser used last. Without one, light. */
export async function browserTheme(): Promise<Theme> {
  const saved = (await cookies()).get("theme")?.value ?? "";
  return Object.hasOwn(THEMES, saved) ? (saved as Theme) : "light";
}
