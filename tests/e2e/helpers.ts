import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { type Locator, type Page, expect } from "@playwright/test";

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

/** A new user has no business yet, so the form for the first one opens. */
export const expectFirstBusiness = (page: Page) => expect(page.getByRole("heading", { name: "Add a business" })).toBeVisible();

/** A new user with a confirmed address. */
export async function signUp(page: Page) {
  const email = await register(page);
  await openEmailedLink(page, email, "Confirm");
  await expectFirstBusiness(page);
  return email;
}

export async function addLaundry(page: Page) {
  await page.goto("/workspaces/new");
  await page.getByLabel("Describe your business idea").fill("Collect laundry from homes and return it clean the next day.");
  await page.getByLabel("Business name").fill("Laundry delivery");
  await page.getByLabel("City").fill("Mogadishu");
  await page.getByLabel("Startup budget").fill("1000");
  await page.getByRole("button", { name: "Create business" }).click();
  await expect(page.getByRole("heading", { name: "Business Plan" })).toBeVisible();
}

/** Pages that are a tab of another page. */
const TABS: Record<string, string> = {
  Risks: "Tasks", Simulator: "Finances",
  Profile: "Settings", "AI preferences": "Settings", Notifications: "Settings", Appearance: "Settings", Security: "Settings", Usage: "Settings",
};

/** Right after a login the page can be visible before its script is ready. Then a founder clicks again. */
async function clickUntil(button: Locator, opened: Locator) {
  await expect(button).toBeVisible();
  await expect(async () => {
    if (await button.isVisible()) await button.click({ timeout: 2000 });
    await expect(opened).toBeVisible({ timeout: 2000 });
  }).toPass();
}

/** On a phone the menu is a drawer. An earlier drawer hides the button until it has closed. */
async function openMenu(page: Page) {
  if (page.viewportSize()!.width < 1024) await clickUntil(page.getByRole("button", { name: "Open menu" }), page.getByRole("dialog", { name: "Menu" }));
}

/** Opens a page with the menu, as a founder does: directly, behind "More" or as a tab. */
export async function openSection(page: Page, name: string) {
  const parent = TABS[name];
  await openMenu(page);
  const menu = page.getByRole("navigation", { name: /^(Business|Account) pages$/ });
  const link = menu.getByRole("link", { name: parent ?? name, exact: true });
  await expect(menu).toBeVisible();
  if (!(await link.isVisible())) await menu.getByRole("button", { name: "More" }).click();
  const path = await link.getAttribute("href");
  await link.click();
  if (!parent) return;
  await page.waitForURL((url) => url.pathname === path);
  await page.getByRole("navigation", { name: /^(Settings|Tasks and risks|Finances and simulator)$/ }).getByRole("link", { name, exact: true }).click();
}

export async function logOut(page: Page) {
  await openMenu(page);
  const item = page.getByRole("menuitem", { name: "Log out" });
  await clickUntil(page.getByRole("button", { name: /^Account menu/ }), item);
  await item.click();
  await expect(page).toHaveURL(/login$/);
}

export async function expectNoSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}
