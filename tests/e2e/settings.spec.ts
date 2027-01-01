import { createOTP } from "@better-auth/utils/otp";
import { type Page, expect, test } from "@playwright/test";
import { addLaundry, expectFirstBusiness, expectNoSidewaysScroll, logIn, logOut, openSection, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

test("a new user answers the welcome questions, and finds the answers in the account", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  await openSection(page, "Overview");
  await page.getByRole("link", { name: "Tell your AI team about yourself" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Tell your AI team about yourself" })).toBeVisible();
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
  await expect(page.getByRole("button", { name: "Skip this step" })).toBeVisible(); // also on the last step
  await page.getByText("Simple", { exact: true }).click();
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByRole("heading", { name: "Ask your AI team" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Tell your AI team about yourself" })).toBeHidden(); // asked once

  await openSection(page, "AI preferences");
  await expect(page.getByRole("radio", { name: "Beginner" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Simple" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Motorcycle" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Use my preferences" })).toBeChecked();
  await expect(page.getByLabel("Available capital")).toHaveValue("500");
  await openSection(page, "Profile");
  await expect(page.getByLabel("City")).toHaveValue("Hargeisa");
  await expect(page.getByLabel("Time zone")).not.toHaveValue("");
});

const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const LIGHT = "rgb(255, 255, 255)";
const DARK = "rgb(23, 23, 23)";

test("choose a dark theme, which stays everywhere in this browser", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" }); // a dark device alone changes nothing
  await signUp(page);
  expect(await background(page)).toBe(LIGHT);
  await openSection(page, "Appearance");
  await page.getByRole("radio", { name: "Dark" }).check();
  await expect.poll(() => background(page)).toBe(DARK);
  await expectNoSidewaysScroll(page);
  await page.reload();
  expect(await background(page)).toBe(DARK);
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  await addLaundry(page);
  await openSection(page, "Overview");
  expect(await background(page)).toBe(DARK);

  await openSection(page, "Appearance");
  const saved = page.waitForResponse((r) => r.url().endsWith("/account/appearance") && r.request().method() === "PUT");
  await page.getByRole("radio", { name: "Same as my device" }).check();
  await saved;
  await expect(page.locator("[data-theme=system]")).toBeAttached();
  expect(await background(page)).toBe(DARK);
  await page.emulateMedia({ colorScheme: "light" });
  expect(await background(page)).toBe(LIGHT);

  await page.emulateMedia({ colorScheme: "dark" });
  // The public pages and the login page follow the same choice, also after logging out.
  await openSection(page, "Appearance");
  await page.getByRole("radio", { name: "Dark" }).check();
  await expect(page.locator("[data-theme=dark]")).toBeAttached();
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(async () => (await page.context().cookies()).find((c) => c.name === "theme")?.value).toBe("dark");
  await logOut(page);
  for (const path of ["/login", "/", "/demo", "/privacy"]) {
    await page.goto(path);
    expect(await background(page), path).toBe(DARK);
  }
});

test("switch on two-step login, then log in with a code and with a backup code", async ({ page, browser }) => {
  const email = await signUp(page);
  await openSection(page, "Security");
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
  await expectFirstBusiness(phone);

  await logOut(phone);
  await logIn(phone, email);
  await phone.getByRole("button", { name: "Use a backup code" }).click();
  await phone.getByLabel("Backup code").fill(backup);
  await phone.getByRole("button", { name: "Confirm" }).click();
  await expectFirstBusiness(phone);

  await section.getByLabel("Your password").fill("correct-horse-battery");
  await section.getByRole("button", { name: "Switch off two-step login" }).click();
  await expect(section.getByRole("button", { name: "Set up two-step login" })).toBeVisible();
  await openSection(page, "Notifications");
  await expect(page.getByText("Two-step login was switched off")).toBeVisible();
});

test("the help page answers questions and leads to the right page", async ({ page }) => {
  await signUp(page);
  await openSection(page, "Help");
  await page.getByText("I reached a limit").click();
  await expect(page.getByText(/ask 40 questions per day/)).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole("link", { name: "Usage", exact: true }).filter({ visible: true }).last().click();
  await expect(page.getByRole("heading", { name: "Usage" })).toBeVisible();
});
