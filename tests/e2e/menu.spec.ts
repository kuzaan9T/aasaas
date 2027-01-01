import { expect, test } from "@playwright/test";
import { addLaundry, expectNoSidewaysScroll, openSection, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

test("every page can be reached from the menu and has one main heading", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  for (const [name, heading] of [
    ["Overview", /^Good/], ["AI Assistant", "AI Assistant"], ["Business Plan", "Business Plan"], ["Boardroom", "Boardroom"], ["Finances", "Finances"], ["Simulator", "Simulator"],
    ["Tasks", "Tasks"], ["Risks", "Risks"], ["Business Profile", "Business profile"], ["Updates and documents", "Updates and documents"], ["History", "History"],
    ["AI Memory", "AI Memory"], ["Library", "Library"], ["Help", "Help"],
    ["Profile", "Your profile"], ["AI preferences", "AI preferences"], ["Notifications", "Notifications"], ["Appearance", "Appearance"], ["Security", "Security"], ["Usage", "Usage"],
  ] as const) {
    await openSection(page, name);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expectNoSidewaysScroll(page);
  }
  expect(problems).toEqual([]);
});

test("switching the business keeps the section and shows only the founder's own businesses", async ({ page, browser }) => {
  const other = await (await browser.newContext({ extraHTTPHeaders: visitor() })).newPage();
  await Promise.all([signUp(page), signUp(other)]);
  await Promise.all([addLaundry(page), addLaundry(other)]);
  await page.goto("/workspaces");
  await page.getByRole("button", { name: "Manage Laundry delivery" }).click();
  await page.getByRole("menuitem", { name: "Duplicate profile" }).click();
  await expect(page.getByText("has been duplicated")).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Laundry delivery", exact: true }).click();
  await page.waitForURL(/\/w\/[a-f0-9]{24}$/);
  await openSection(page, "Finances");
  await expect(page).toHaveURL(/finances$/);
  const before = page.url();
  const menu = page.getByRole("button", { name: "Open menu" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("button", { name: /Switch business/ }).click();
  await expect(page.getByRole("group", { name: "Your businesses" }).getByRole("menuitem")).toHaveCount(2);
  await page.getByRole("menuitem", { name: "Laundry delivery (copy)" }).click();
  await expect(page).not.toHaveURL(before);
  await expect(page).toHaveURL(/\/w\/[a-f0-9]{24}\/finances$/);
});

test("the sidebar stays small after a reload, and the drawer of a phone closes", async ({ page }, { project }) => {
  await signUp(page);
  await addLaundry(page);
  if (project.name === "phone") {
    await page.getByRole("button", { name: "Open menu" }).click();
    const drawer = page.getByRole("dialog", { name: "Menu" });
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
    await openSection(page, "Tasks");
    await expect(page).toHaveURL(/tasks$/);
    await expect(drawer).toBeHidden();
    await page.goBack(); // the drawer was opened on that page, but it stays closed
    await expect(page).not.toHaveURL(/tasks$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(drawer).toBeHidden();
    return;
  }
  const width = () => page.locator("aside").evaluate((element) => element.getBoundingClientRect().width);
  expect(await width()).toBe(240);
  await page.getByRole("button", { name: "Make the sidebar small" }).click();
  await expect.poll(width).toBe(68);
  await page.reload();
  expect(await width()).toBe(68);
  await page.getByRole("link", { name: "Tasks" }).click(); // the names are still there for a screen reader
  await expect(page).toHaveURL(/tasks$/);
});
