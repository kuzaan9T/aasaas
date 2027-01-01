import { expect, type Locator, test } from "@playwright/test";
import sharp from "sharp";
import { expectFirstBusiness, expectNoSidewaysScroll, logIn, openEmailedLink, openSection, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

/** The page refreshes after saving. The message must still be there afterwards. */
async function staysVisible(message: Locator) {
  await expect(message).toBeVisible();
  await message.page().waitForTimeout(1000);
  await expect(message).toBeVisible({ timeout: 1 });
}

test("fill in the profile and the preferences, and find them again", async ({ page }) => {
  await signUp(page);
  await openSection(page, "Profile");
  await expect(page.getByRole("heading", { name: "Your profile" })).toBeVisible();
  const photo = await sharp({ create: { width: 600, height: 400, channels: 3, background: "#004d4d" } }).jpeg().toBuffer();
  await page.getByLabel("Add a photo").setInputFiles({ name: "me.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(page.getByRole("button", { name: "Remove photo" })).toBeVisible();
  await page.getByLabel("Change photo").setInputFiles({ name: "me.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") });
  await expect(page.getByText("This photo could not be read")).toBeVisible();
  await page.getByLabel("Profession").fill("Nurse");
  await page.getByLabel("Preferred currency").selectOption("KES");
  await page.getByLabel("Your name").fill("Amina Yusuf");
  await page.context().setOffline(true); // the connection is lost while saving, and the button works again
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Your name could not be saved. Please try again.")).toBeVisible();
  await page.context().setOffline(false);
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Your profile has been saved.")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.reload(); // one button saves the name and the other answers
  await expect(page.getByLabel("Your name")).toHaveValue("Amina Yusuf");
  await expect(page.getByLabel("Profession")).toHaveValue("Nurse");

  await openSection(page, "AI preferences");
  await page.getByText("Beginner", { exact: true }).click();
  await page.getByText("Motorcycle", { exact: true }).click();
  await page.getByLabel("Other skills, separated by commas").fill("Sewing, Henna");
  await page.getByLabel("Available capital").fill("lots");
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByText("Enter a valid amount")).toBeVisible();
  await page.getByLabel("Available capital").fill("500");
  await page.getByRole("button", { name: "Save preferences" }).click();
  await staysVisible(page.getByText("Your preferences have been saved."));
  await expectNoSidewaysScroll(page);
  await page.reload();
  await expect(page.getByRole("radio", { name: "Beginner" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Motorcycle" })).toBeChecked();
  await expect(page.getByLabel("Other skills, separated by commas")).toHaveValue("Sewing, Henna");
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(page.getByLabel("Available capital")).toHaveValue("");
  await expect(page.getByRole("radio", { name: "Beginner" })).not.toBeChecked();

  await page.goto("/account/team");
  const critic = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Critic" }) });
  await critic.getByText("Adjust the Critic").click();
  await critic.getByLabel("Instructions").fill("Be direct.");
  await critic.getByRole("button", { name: "Save" }).click();
  await staysVisible(critic.getByText("Saved. The next work of this specialist"));
  await critic.getByRole("button", { name: "Restore defaults" }).click();
  await expect(critic.getByLabel("Instructions")).toHaveValue("");

  await page.goto("/workspaces/new");
  await page.getByLabel("Business name").fill("Tea stall");
  await page.getByLabel("Describe your business idea").fill("Sell tea and snacks next to the university.");
  await expect(page.getByLabel("Currency")).toHaveValue("KES");
});

test("change the email address, log out another device and download the data", async ({ page, browser }) => {
  const email = await signUp(page);
  const phone = await (await browser.newContext({ extraHTTPHeaders: visitor() })).newPage();
  await logIn(phone, email);
  await expectFirstBusiness(phone);

  await openSection(page, "Security");
  await expect(page.getByText("This device")).toBeVisible();
  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page.getByRole("button", { name: "Log out all other devices" })).toBeHidden();
  await phone.goto("/workspaces");
  await expect(phone).toHaveURL(/login/);

  const file = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download my data" }).click();
  expect((await file).suggestedFilename()).toBe("aasaas-my-data.json");
  await expectNoSidewaysScroll(page);

  const newEmail = `new-${email}`;
  await page.getByLabel("New email address").fill(newEmail);
  await page.getByRole("button", { name: "Change email address" }).click();
  await expect(page.getByText("Open the link we sent to your current address")).toBeVisible();
  await openEmailedLink(page, email, "Approve your new");
  await openEmailedLink(page, newEmail, "Confirm");
  await page.goto("/account/security");
  await expect(page.getByText(newEmail).first()).toBeVisible();
});
