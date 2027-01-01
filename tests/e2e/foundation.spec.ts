import { expect, test } from "@playwright/test";
import { addLaundry, chooseInMenu, confirmEmail, expectNoSidewaysScroll, logIn, openEmailedLink, openSection, register, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

test("register, confirm, add a business, log out and find it again", async ({ page, browser }) => {
  const email = await register(page);
  await logIn(page, email);
  await expect(page.getByRole("alert").filter({ hasText: "not confirmed" })).toBeVisible();
  await openEmailedLink(page, email, "Confirm");
  await expect(page.getByRole("link", { name: "tell the AI team about yourself" })).toBeVisible();

  await page.getByRole("link", { name: "Add your first business" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Enter a business name")).toBeVisible();
  await addLaundry(page);
  await openSection(page, "Overview");
  // The city and the budget were saved, so only the customers are missing.
  await expect(page.getByText("Still missing: target customers.")).toBeVisible();
  const url = page.url();

  await expectNoSidewaysScroll(page);

  await chooseInMenu(page, "Log out");
  await expect(page).toHaveURL(/login/);
  await page.goto(url);
  await expect(page).toHaveURL(/login/);
  await logIn(page, email);
  await page.getByRole("link", { name: /Laundry delivery/ }).click();
  await expect(page.getByText("Still missing: target customers.")).toBeVisible();

  // Another user opens the same address.
  const other = await (await browser.newContext({ extraHTTPHeaders: visitor() })).newPage();
  const otherEmail = await register(other);
  await confirmEmail(other, otherEmail);
  await other.goto(url);
  await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();

  await openSection(page, "Business profile");
  await page.getByRole("button", { name: "Delete business" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete business" }).click();
  await expect(page.getByText("You have not added a business yet")).toBeVisible();
});

test("continue with Google asks only for the name and email, and explains a failure", async ({ page }) => {
  await page.route("https://accounts.google.com/**", (route) => route.fulfill({ body: "Google" }));
  await page.goto("/register");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await page.waitForURL("https://accounts.google.com/**");
  const query = new URL(page.url()).searchParams;
  expect(query.get("redirect_uri")).toBe("http://localhost:3210/api/auth/callback/google");
  expect(query.get("scope")?.split(" ").sort()).toEqual(["email", "openid", "profile"]);
  expect(query.get("state")).toBeTruthy();

  await page.goto("/api/auth/callback/google?error=access_denied&state=unknown");
  await expect(page).toHaveURL(/\/login\?/);
  await expect(page.getByRole("alert").filter({ hasText: "Google login was unsuccessful" })).toBeVisible();
});

test("a password never ends up in the address, even without JavaScript", async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false, extraHTTPHeaders: visitor() })).newPage();
  await page.goto("/login");
  await page.getByLabel("Email").fill("someone@example.com");
  await page.getByLabel("Password").fill("correct-horse-battery");
  // The button waits for the script, and Enter sends nothing. If a form is sent anyway, it is not with the address.
  await expect(page.getByRole("button", { name: "Log in", exact: true })).toBeDisabled();
  await page.getByLabel("Password").press("Enter");
  await page.waitForLoadState();
  expect(page.url()).toBe("http://localhost:3210/login");
  await expect(page.locator("form")).toHaveAttribute("method", "post");
});

test("reset a forgotten password, then delete the account", async ({ page }) => {
  const email = await register(page);
  await confirmEmail(page, email);
  await chooseInMenu(page, "Log out");
  await expect(page).toHaveURL(/login/);

  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible(); // both pages have an email field
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toBeVisible();
  await openEmailedLink(page, email, "Reset");
  await page.getByLabel("New password").fill("a-different-password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByRole("status")).toContainText("Your password has been changed");

  await logIn(page, email);
  await expect(page.getByRole("alert").filter({ hasText: "is incorrect" })).toBeVisible();
  await logIn(page, email, "a-different-password");
  await expect(page.getByRole("heading", { name: "Your businesses" })).toBeVisible();

  await chooseInMenu(page, "Security & privacy");
  await page.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.getByLabel("Password").fill("a-different-password");
  await dialog.getByRole("button", { name: "Delete account" }).click();
  await expect(page).toHaveURL("/");
  await logIn(page, email, "a-different-password");
  await expect(page.getByRole("alert").filter({ hasText: "is incorrect" })).toBeVisible();
});
