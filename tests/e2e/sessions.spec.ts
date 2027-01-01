import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { type Page, expect, test } from "@playwright/test";
import { addLaundry, chooseInMenu, expectNoSidewaysScroll, logIn, register, signUp, visitor } from "./helpers";

// Who is logged in, and what happens to the founder's work when a session ends.
test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

const PUBLIC = ["/", "/demo", "/privacy", "/terms"];

/** Fills in the login form on the page that is already open. */
async function logInHere(page: Page, email: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}

test("every public page knows who is logged in, from the first moment", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner").getByRole("link", { name: "Log in" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open workspace" })).toHaveCount(0);

  const email = await signUp(page);
  for (const path of PUBLIC) {
    // What the server sends, before any script runs: there is no moment with the wrong button.
    const html = await (await page.request.get(path)).text();
    expect(html, path).toContain("Open workspace");
    expect(html, path).not.toContain('href="/login"');
    expect(html, path).not.toContain('href="/register"');
  }
  await page.goto("/demo");
  await expectNoSidewaysScroll(page);
  await page.getByRole("banner").getByRole("link", { name: "Open workspace" }).click();
  await expect(page.getByRole("heading", { name: "Your businesses" })).toBeVisible();

  // Logging out counts everywhere: on public pages, on private pages and with the Back button.
  await chooseInMenu(page, "Log out");
  await expect(page).toHaveURL(/login$/);
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Your businesses" })).toBeHidden();
  for (const path of PUBLIC) {
    await page.goto(path);
    await expect(page.getByRole("banner").getByRole("link", { name: "Log in" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open workspace" })).toHaveCount(0);
  }
  await logIn(page, email);
  await expect(page.getByRole("heading", { name: "Your businesses" })).toBeVisible();
});

test("logging in leads back to the page that asked for it, and never to another website", async ({ page, context }) => {
  const email = await signUp(page);
  await addLaundry(page);
  const wanted = `${new URL(page.url()).pathname.replace(/\/plan$/, "")}/boardroom?question=Should+I+buy+machines%3F`;

  await context.clearCookies();
  await page.goto(wanted);
  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(page.getByText("You will then return to the page you opened.")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await logInHere(page, email);
  await expect(page.getByLabel("What decision are you considering?")).toHaveValue("Should I buy machines?");

  // Somebody who is already logged in goes straight on.
  await page.goto(`/login?next=${encodeURIComponent(wanted)}`);
  await expect(page.getByLabel("What decision are you considering?")).toBeVisible();

  // A session that ended on the server is named as such.
  const cookie = (await context.cookies()).find((c) => c.name.endsWith("session_token"))!;
  await context.addCookies([{ ...cookie, value: "ended" }]);
  await page.goto(wanted);
  await expect(page.getByText("Your session has ended.")).toBeVisible();

  // Once through the form, and the other ways of writing it while logged in: login attempts are limited.
  await page.goto("/login?next=https%3A%2F%2Fevil.example");
  await logInHere(page, email);
  await expect(page).toHaveURL("http://localhost:3210/workspaces");
  for (const evil of ["//evil.example", "/\\evil.example", "/.//evil.example"]) {
    await page.goto(`/login?next=${encodeURIComponent(evil)}`);
    await expect(page, evil).toHaveURL("http://localhost:3210/workspaces");
  }
});

test("logging in with Google leads back as well", async ({ page, context }) => {
  const email = `${randomUUID()}@example.com`;
  await page.route("https://accounts.google.com/**", (route) => {
    const query = new URL(route.request().url()).searchParams;
    const back = new URL(query.get("redirect_uri")!);
    back.search = new URLSearchParams({ state: query.get("state")!, code: Buffer.from(email).toString("base64url") }).toString();
    return route.fulfill({ contentType: "text/html", body: `<script>location.replace(${JSON.stringify(back.href)})</script>` });
  });
  await page.goto("/register");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await page.waitForURL(/welcome/);
  await context.clearCookies();
  await page.goto("/account/usage?from=test");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page).toHaveURL(/\/account\/usage\?from=test$/);
  await expect(page.getByRole("heading", { name: "Usage" })).toBeVisible();
});

test("text survives a session that ends while it is written", async ({ page, context }) => {
  const email = await signUp(page);
  await addLaundry(page);
  await page.goto(page.url().replace(/\/plan$/, "/profile"));
  const customers = page.getByLabel("Target customers");
  await customers.fill("Families near the market");
  await context.clearCookies();
  await page.getByRole("button", { name: "Save changes" }).click();
  const ended = page.getByRole("alert").filter({ hasText: "Your session has ended." });
  await expect(ended).toBeVisible();
  await expect(customers).toHaveValue("Families near the market");
  await expectNoSidewaysScroll(page);

  const opened = context.waitForEvent("page");
  await ended.getByRole("link", { name: "Log in in a new tab" }).click();
  const tab = await opened;
  await logInHere(tab, email);
  await expect(tab.getByRole("heading", { name: "You are logged in" })).toBeVisible();
  await tab.close();

  await page.evaluate(() => window.dispatchEvent(new Event("focus"))); // the founder returns to the first tab
  await expect(ended).toBeHidden();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Your changes have been saved.")).toBeVisible();
  await page.reload();
  await expect(customers).toHaveValue("Families near the market");
});

test("a business that is half filled in survives a reload and a new login, but not a logout", async ({ page, context }) => {
  const email = await signUp(page);
  await page.goto("/workspaces/new");
  await page.getByLabel("Business name").fill("Tea stall");
  await page.getByLabel("Describe your business idea").fill("Sell tea and snacks next to the university.");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("City").fill("Burao");

  await context.clearCookies();
  await page.reload();
  await logInHere(page, email);
  await expect(page.getByText("We kept what you entered earlier.")).toBeVisible();
  await expect(page.getByLabel("City")).toHaveValue("Burao");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Business name")).toHaveValue("Tea stall");
  await expectNoSidewaysScroll(page);

  await chooseInMenu(page, "Log out");
  await expect(page).toHaveURL(/login$/);
  await logIn(page, email);
  await page.getByRole("link", { name: "Add your first business" }).click();
  await expect(page.getByLabel("Business name")).toHaveValue("");
  await expect(page.getByText("We kept what you entered earlier.")).toBeHidden();
});

test("a lost or old confirmation link is not a dead end", async ({ page }) => {
  const email = await register(page);
  await page.getByRole("button", { name: "Send the link again" }).click();
  await expect(page.getByRole("button", { name: "Link sent again" })).toBeDisabled();
  await expect.poll(async () => {
    const files = await readdir("test-results/mail");
    const emails = await Promise.all(files.map(async (file) => JSON.parse(await readFile(`test-results/mail/${file}`, "utf8"))));
    return emails.filter((e) => [e.to].flat().includes(email)).length;
  }).toBe(2);
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Use a different email address" }).click();
  await expect(page.getByLabel("Email")).toBeVisible();

  await page.goto("/api/auth/verify-email?token=old&callbackURL=%2Fwelcome");
  await expect(page.getByText("This confirmation link has expired or has already been used.")).toBeVisible();
});

test("a form that is filled in before the page is ready keeps its text", async ({ page }) => {
  let release = () => {};
  const ready = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js", async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto("/login", { waitUntil: "commit" });
  await page.getByLabel("Email").fill("early@example.com");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByLabel("Password").press("Enter"); // too early: nothing may happen
  await expect(page.getByLabel("Email")).toHaveValue("early@example.com");
  release();
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByText("The email or password is incorrect.")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue("early@example.com");
});
