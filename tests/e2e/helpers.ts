import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { type Page, expect } from "@playwright/test";

const MAIL = "test-results/mail";
const password = "correct-horse-battery";

/** Login attempts are limited per address, so every visitor in these tests gets their own. */
export const visitor = () => ({ "x-forwarded-for": `10.${[1, 2, 3].map(() => Math.floor(Math.random() * 250) + 1).join(".")}` });

/** Opens the newest link that the app "emailed" to this address. */
export async function openEmailedLink(page: Page, to: string, subject: string) {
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

export async function register(page: Page) {
  const email = `${randomUUID()}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Your name").fill("Test Founder");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("New password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText("confirmation link");
  return email;
}

export async function logIn(page: Page, email: string, pass = password) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(pass);
  await page.getByRole("button", { name: "Log in" }).click();
}

/** Confirms the address and leaves the optional welcome steps. */
export async function confirmEmail(page: Page, email: string) {
  await openEmailedLink(page, email, "Confirm");
  await skipWelcome(page);
}

export async function skipWelcome(page: Page) {
  await page.waitForURL(/welcome/);
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Skip setup" }).click();
}

/** A new user with a confirmed address, on the page that lists their businesses. */
export async function signUp(page: Page) {
  const email = await register(page);
  await confirmEmail(page, email);
  await expect(page.getByRole("heading", { name: "Your businesses" })).toBeVisible();
  return email;
}

/** Fills in the guided form, up to and including "Create business". */
export async function addLaundry(page: Page) {
  const next = () => page.getByRole("button", { name: "Continue" }).click();
  await page.goto("/workspaces/new");
  await page.getByLabel("Business name").fill("Laundry delivery");
  await page.getByLabel("Describe your business idea").fill("Collect laundry from homes and return it clean the next day.");
  await next();
  await page.getByLabel("City").fill("Mogadishu");
  await page.getByLabel("Startup budget").fill("1000");
  await next();
  await next();
  await expect(page.getByText("USD 1,000.00")).toBeVisible();
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page.getByRole("heading", { name: "Laundry delivery" })).toBeVisible();
}

/** Chooses an item of the menu behind the user's name. */
export async function chooseInMenu(page: Page, name: string) {
  await page.getByRole("button", { name: /^Account menu/ }).click();
  await page.getByRole("menuitem", { name }).click();
}

/** Opens a page of the business. On a phone the sections are behind one button. */
export async function openSection(page: Page, name: string) {
  const nav = page.getByRole("navigation", { name: "Business pages" });
  const menu = nav.getByRole("button", { name: "All sections" });
  if (await menu.isVisible()) await menu.click();
  await nav.getByRole("link", { name, exact: true }).click();
}

/** Opens a panel that is closed on a phone. On a larger screen it is always open. */
export async function unfold(page: Page, title: string) {
  const button = page.getByRole("button", { name: title });
  if (await button.isVisible()) await button.click();
}

export async function expectNoSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}
