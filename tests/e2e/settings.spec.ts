import { createOTP } from "@better-auth/utils/otp";
import { type Page, expect, test } from "@playwright/test";
import { addLaundry, chooseInMenu, expectNoSidewaysScroll, logIn, openEmailedLink, openSection, register, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

test("a new user answers the welcome questions, and finds the answers in the account", async ({ page }) => {
  const email = await register(page);
  await openEmailedLink(page, email, "Confirm");
  await expect(page.getByRole("heading", { name: "Welcome to Aasaas, Test Founder" })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByLabel("City").fill("Hargeisa");
  await page.getByLabel("Preferred currency").selectOption("KES");
  await page.getByRole("button", { name: "Save and continue" }).click();

  await expect(page.getByRole("heading", { name: "Your experience and resources" })).toBeFocused();
  await expect(page.getByLabel("Currency")).toHaveValue("KES");
  await page.getByText("Beginner", { exact: true }).click();
  await page.getByLabel("Available capital").fill("lots");
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page.getByText("Enter a valid amount")).toBeVisible();
  await page.getByLabel("Available capital").fill("500");
  await page.getByText("Motorcycle", { exact: true }).click();
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Save and continue" }).click();

  await page.getByRole("button", { name: "Skip this step" }).click();
  await page.getByText("Simple", { exact: true }).click();
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByRole("heading", { name: "Your businesses" })).toBeVisible();

  await chooseInMenu(page, "Founder preferences");
  await expect(page.getByRole("radio", { name: "Beginner" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Simple" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Motorcycle" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Use my preferences" })).toBeChecked();
  await expect(page.getByLabel("Available capital")).toHaveValue("500");
  await chooseInMenu(page, "My profile");
  await expect(page.getByLabel("City")).toHaveValue("Hargeisa");
  await expect(page.getByLabel("Time zone")).not.toHaveValue("");
});

const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const PUBLIC = "rgb(255, 255, 255)";
const LIGHT = "rgb(255, 255, 255)";
const DARK = "rgb(27, 28, 27)";

test("choose a dark theme, which stays and never reaches the public pages", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" }); // a dark device alone changes nothing
  await signUp(page);
  expect(await background(page)).toBe(LIGHT);
  await chooseInMenu(page, "Appearance");
  await page.getByRole("radio", { name: "Dark" }).check();
  await expect.poll(() => background(page)).toBe(DARK);
  await expectNoSidewaysScroll(page);
  await page.reload();
  expect(await background(page)).toBe(DARK);
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  await addLaundry(page);
  await openSection(page, "Overview");
  expect(await background(page)).toBe(DARK);

  await chooseInMenu(page, "Appearance");
  const saved = page.waitForResponse((r) => r.url().endsWith("/account/appearance") && r.request().method() === "PUT");
  await page.getByRole("radio", { name: "Same as my device" }).check();
  await saved;
  await expect(page.locator("[data-theme=system]")).toBeAttached();
  expect(await background(page)).toBe(DARK);
  await page.emulateMedia({ colorScheme: "light" });
  expect(await background(page)).toBe(LIGHT);

  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  expect(await background(page)).toBe(PUBLIC);
});

test("switch on two-step login, then log in with a code and with a backup code", async ({ page, browser }) => {
  const email = await signUp(page);
  await chooseInMenu(page, "Security & privacy");
  const section = page.locator("section", { has: page.getByRole("heading", { name: "Two-step login" }) });
  await section.getByLabel("Your password").fill("wrong-password");
  await section.getByRole("button", { name: "Set up two-step login" }).click();
  await expect(section.getByText("The password is incorrect.")).toBeVisible();
  await section.getByLabel("Your password").fill("correct-horse-battery");
  await section.getByRole("button", { name: "Set up two-step login" }).click();
  await expect(section.getByRole("img", { name: "QR code for your authenticator app" })).toBeVisible();
  await expectNoSidewaysScroll(page);

  // The same key that a phone reads from the picture.
  const key = (await section.getByRole("link", { name: "open it here" }).getAttribute("href"))!;
  const bits = [...new URL(key).searchParams.get("secret")!].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const code = () => createOTP(new TextDecoder().decode(Uint8Array.from(bits.match(/.{8}/g)!, (b) => parseInt(b, 2)))).totp();
  await section.getByLabel("2. Enter the six-digit code").fill("000000");
  await section.getByRole("button", { name: "Switch on" }).click();
  await expect(section.getByText("This code is not correct.")).toBeVisible();
  await section.getByLabel("2. Enter the six-digit code").fill(await code());
  await section.getByRole("button", { name: "Switch on" }).click();
  const codes = section.getByRole("region", { name: "Backup codes" });
  await expect(codes.getByRole("listitem")).toHaveCount(10);
  const backup = await codes.getByRole("listitem").first().innerText();
  await expect(section.getByRole("button", { name: "Switch off two-step login" })).toBeVisible();
  await expectNoSidewaysScroll(page);

  const phone = await (await browser.newContext({ extraHTTPHeaders: visitor() })).newPage();
  await logIn(phone, email);
  await expect(phone.getByRole("heading", { name: "Confirm that it is you" })).toBeVisible();
  await expect(phone.getByLabel("Six-digit code")).toBeFocused();
  await phone.goto("/workspaces");
  await expect(phone).toHaveURL(/login/);
  await logIn(phone, email);
  await phone.getByLabel("Six-digit code").fill(await code());
  await phone.getByRole("button", { name: "Confirm" }).click();
  await expect(phone.getByRole("heading", { name: "Your businesses" })).toBeVisible();

  await chooseInMenu(phone, "Log out");
  await expect(phone).toHaveURL(/login/);
  await logIn(phone, email);
  await phone.getByRole("button", { name: "Use a backup code" }).click();
  await phone.getByLabel("Backup code").fill(backup);
  await phone.getByRole("button", { name: "Confirm" }).click();
  await expect(phone.getByRole("heading", { name: "Your businesses" })).toBeVisible();

  await section.getByLabel("Your password").fill("correct-horse-battery");
  await section.getByRole("button", { name: "Switch off two-step login" }).click();
  await expect(section.getByRole("button", { name: "Set up two-step login" })).toBeVisible();
  await chooseInMenu(page, "Notifications");
  await expect(page.getByText("Two-step login was switched off")).toBeVisible();
});

test("the help page answers questions and leads to the right page", async ({ page }) => {
  await signUp(page);
  await chooseInMenu(page, "Help & support");
  await page.getByText("I reached a limit").click();
  await expect(page.getByText(/ask 40 questions per day/)).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole("link", { name: "Usage", exact: true }).filter({ visible: true }).last().click();
  await expect(page.getByRole("heading", { name: "Usage" })).toBeVisible();
});
