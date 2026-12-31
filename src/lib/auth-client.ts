import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

const MESSAGES: Record<string, string> = {
  INVALID_PASSWORD: "The password is incorrect.",
  INVALID_EMAIL: "Enter a valid email address.",
  INVALID_TOKEN: "This link has expired or has already been used. Please request a new link.",
  PASSWORD_TOO_SHORT: "Use at least 10 characters for your password.",
};

/** Our own words for a failed login action. The library's messages are written for developers. */
export function authMessage(error: { code?: string; status?: number }, fallback: string) {
  if (error.status === 429) return "Too many attempts. Please wait a moment and try again.";
  return MESSAGES[error.code ?? ""] ?? fallback;
}
