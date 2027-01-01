import { describe, expect, it } from "vitest";
import { loginPath, safePath } from "@/lib/return-to";

describe("the page to return to after logging in", () => {
  it.each(["/workspaces", "/w/0123456789abcdef01234567/boardroom?question=Should%20I%3F", "/welcome?error=TOKEN_EXPIRED"])("accepts our own page %s", (path) => {
    expect(safePath(path)).toBe(path);
  });

  it.each([
    "https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example", "/.//evil.example", "javascript:alert(1)",
    "workspaces", "", undefined, null, ["/workspaces"], `/${"a".repeat(1001)}`,
    "/login", "/login?next=/login", "/register", "/api/auth/sign-out",
  ])("refuses %s", (value) => {
    expect(safePath(value)).toBeNull();
  });

  it("travels in the address of the login page", () => {
    expect(loginPath()).toBe("/login");
    const url = new URL(loginPath("/w/1/boardroom?question=A&B", true), "http://x");
    expect(url.searchParams.get("next")).toBe("/w/1/boardroom?question=A&B");
    expect(url.searchParams.get("ended")).toBe("1");
  });
});
