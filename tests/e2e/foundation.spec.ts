import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { type Page, expect, test } from "@playwright/test";

const MAIL = "test-results/mail";
const password = "correct-horse-battery";

/** Login attempts are limited per address, so every visitor in these tests gets their own. */
const visitor = () => ({ "x-forwarded-for": `10.${[1, 2, 3].map(() => Math.floor(Math.random() * 250) + 1).join(".")}` });
test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

/** Opens the newest link that the app "emailed" to this address. */
async function openEmailedLink(page: Page, to: string, subject: string) {
  let link: string | undefined;
  await expect
    .poll(async () => {
      const files = (await readdir(MAIL).catch(() => [])).sort().reverse();
      const emails = await Promise.all(files.map(async (f) => JSON.parse(await readFile(`${MAIL}/${f}`, "utf8"))));
      const email = emails.find((e) => [e.to].flat().includes(to) && e.subject.startsWith(subject));
      return (link = email?.text.match(/https?:\S+/)?.[0]);
    })
    .toBeTruthy();
  await page.goto(link!);
}

async function register(page: Page) {
  const email = `${randomUUID()}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Your name").fill("Test Founder");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("New password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText("We sent a link");
  return email;
}

async function logIn(page: Page, email: string, pass = password) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(pass);
  await page.getByRole("button", { name: "Log in" }).click();
}

test("register, confirm, add a business, log out and find it again", async ({ page, browser }) => {
  const email = await register(page);
  await logIn(page, email);
  await expect(page.getByRole("alert").filter({ hasText: "not confirmed" })).toBeVisible();
  await openEmailedLink(page, email, "Confirm");
  await expect(page.getByRole("heading", { name: "Your businesses" })).toBeVisible();

  await page.getByRole("link", { name: "Add your first business" }).click();
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page.getByText("Enter a name")).toBeVisible();
  await page.getByLabel("Business name").fill("Laundry delivery");
  await page.getByLabel("What do you want to do?").fill("Collect laundry from homes and return it clean the next day.");
  await page.getByLabel("City").fill("Mogadishu");
  await page.getByLabel("Money available to start").fill("1000");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page.getByText("USD 1,000.00")).toBeVisible();
  const url = page.url();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/login/);
  await page.goto(url);
  await expect(page).toHaveURL(/login/);
  await logIn(page, email);
  await page.getByRole("link", { name: /Laundry delivery/ }).click();
  await expect(page.getByText("USD 1,000.00")).toBeVisible();

  // Another user opens the same address.
  const other = await (await browser.newContext({ extraHTTPHeaders: visitor() })).newPage();
  const otherEmail = await register(other);
  await openEmailedLink(other, otherEmail, "Confirm");
  await other.goto(url);
  await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();

  await page.getByRole("link", { name: "Business profile" }).click();
  await page.getByRole("button", { name: "Delete business" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete business" }).click();
  await expect(page.getByText("You have not added a business yet")).toBeVisible();
});

test("reset a forgotten password, then delete the account", async ({ page }) => {
  const email = await register(page);
  await openEmailedLink(page, email, "Confirm");
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/login/);

  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toBeVisible();
  await openEmailedLink(page, email, "Reset");
  await page.getByLabel("New password").fill("a-different-password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByRole("status")).toContainText("Your password was changed");

  await logIn(page, email);
  await expect(page.getByRole("alert").filter({ hasText: "not correct" })).toBeVisible();
  await logIn(page, email, "a-different-password");
  await expect(page.getByRole("heading", { name: "Your businesses" })).toBeVisible();

  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.getByLabel("Password").fill("a-different-password");
  await dialog.getByRole("button", { name: "Delete account" }).click();
  await expect(page).toHaveURL("/");
  await logIn(page, email, "a-different-password");
  await expect(page.getByRole("alert").filter({ hasText: "not correct" })).toBeVisible();
});
