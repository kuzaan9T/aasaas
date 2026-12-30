import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, logIn, openEmailedLink, register, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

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

  await expectNoSidewaysScroll(page);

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

test("a password never ends up in the address, even without JavaScript", async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false, extraHTTPHeaders: visitor() })).newPage();
  await logIn(page, "someone@example.com");
  await page.waitForLoadState();
  expect(page.url()).not.toContain("password");
});

test("reset a forgotten password, then delete the account", async ({ page }) => {
  const email = await register(page);
  await openEmailedLink(page, email, "Confirm");
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/login/);

  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible(); // both pages have an email field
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
