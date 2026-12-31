import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({ plugins: [twoFactorClient()] });

const MESSAGES: Record<string, string> = {
  INVALID_PASSWORD: "The password is incorrect.",
  INVALID_EMAIL: "Enter a valid email address.",
  INVALID_TOKEN: "This link has expired or has already been used. Please request a new link.",
  INVALID_CODE: "This code is not correct. Enter the newest code, and check that the clock of your phone is right.",
  INVALID_BACKUP_CODE: "This backup code is not correct or has already been used.",
  INVALID_TWO_FACTOR_COOKIE: "This login has expired. Please enter your email and password again.",
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: "Too many wrong codes. Please enter your email and password again.",
  ACCOUNT_TEMPORARILY_LOCKED: "Too many wrong codes. Please wait 15 minutes and try again.",
  PASSWORD_TOO_SHORT: "Use at least 10 characters for your password.",
};

/** Our own words for a failed login action. The library's messages are written for developers. */
export function authMessage(error: { code?: string; status?: number }, fallback: string) {
  return MESSAGES[error.code ?? ""] ?? (error.status === 429 ? "Too many attempts. Please wait a moment and try again." : fallback);
}
