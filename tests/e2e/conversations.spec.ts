import { expect, test } from "@playwright/test";
import { addLaundry, expectNoSidewaysScroll, openSection, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

test("ask a what-if question about the finances and approve the new figures", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  await openSection(page, "Finances");
  await page.getByLabel("Product or service sold").fill("bag of laundry");
  await page.getByLabel("Price per sale").fill("5");
  for (const [name, units] of [["conservative", "50"], ["expected", "100"], ["optimistic", "200"]]) await page.getByLabel(`Sales per month: ${name}`).fill(units!);
  await page.getByRole("button", { name: "Save figures" }).click();
  await expect(page.getByText("Your figures have been saved.")).toBeVisible();

  const trigger = page.getByRole("button", { name: "Ask more about your finances" });
  await trigger.click();
  const panel = page.getByRole("dialog", { name: "Financial Analyst" });
  await panel.getByLabel("Your question").fill("What if I charge 4 dollars?");
  await panel.getByRole("button", { name: "Send" }).click();
  await expect(panel.getByText("A lower price needs more customers")).toBeVisible({ timeout: 20_000 });
  await expect(panel.getByRole("row", { name: /Price per sale/ })).toContainText("4.00");
  await expectNoSidewaysScroll(page);
  await panel.getByRole("button", { name: "Approve" }).click();
  await expect(panel.getByText("You approved these figures.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.getByLabel("Price per sale")).toHaveValue("4.00");

  // The history is kept, here and on a page of its own.
  await trigger.click();
  await expect(panel.getByText("You approved these figures.")).toBeVisible();
  await panel.getByRole("link", { name: "Open full conversation" }).click();
  await expect(page).toHaveURL(/conversations\/[a-f0-9]{24}/);
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Delete conversation" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete conversation" }).click();
  await expect(page.getByRole("heading", { name: "AI Assistant" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Earlier conversations" })).toBeHidden();
});

test("rename an agent, talk to it and decide what it remembers", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  await page.goto("/account/team");
  const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /Market Researcher/ }) });
  await card.getByText("Adjust the Market Researcher").click();
  await card.getByLabel("Display name").fill("Hodan");
  await card.getByLabel("Instructions").fill("Always name the city.");
  await card.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: /^Hodan/ })).toBeVisible();
  await expectNoSidewaysScroll(page);

  await openSection(page, "AI Assistant");
  await page.getByText("Meet your seven specialists").click();
  await page.getByRole("link", { name: /^Hodan/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hodan" })).toBeVisible(); // the page before it has a question box too
  await page.getByLabel("Your question").fill("Remember that I work alone");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Should your AI team remember this?")).toBeVisible({ timeout: 20_000 });
  await expect(page).toHaveURL(/conversations\/[a-f0-9]{24}/);
  await page.getByRole("button", { name: "Remember" }).click();
  await expect(page.getByText("Should your AI team remember this?")).toBeHidden();

  await openSection(page, "AI Memory");
  await expect(page.getByText("Works alone on weekdays.")).toBeVisible();
  await page.getByLabel("What should your AI team remember?").fill("My password is hunter22");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("This looks like a password")).toBeVisible();
  await page.getByLabel("What should your AI team remember?").fill("Closed on Fridays.");
  await page.getByLabel("About").selectOption({ label: "Laundry delivery" });
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("About Laundry delivery. Added by you")).toBeVisible();
  await page.getByLabel("Search notes").fill("friday");
  await expect(page.getByText("Works alone on weekdays.")).toBeHidden();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No notes match your search.")).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test("a question shows at once, and the answer appears while it is written", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  await openSection(page, "Overview");
  await page.getByLabel("Your question").fill("Explain it slowly");
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog", { name: "Project Manager" });
  await expect(panel.getByText(/^A lower price/)).toBeVisible();
  await expect(panel.getByRole("article")).toHaveCount(0); // it is not finished yet
  await expect(panel.getByRole("article")).toHaveText(/earn the same\./, { timeout: 20_000 });
  await panel.getByLabel("Your question").fill("And slowly again?");
  await page.keyboard.press("Enter");
  await expect(panel.getByText("And slowly again?")).toBeVisible({ timeout: 1_000 });
  await expect(panel.getByLabel("Your question")).toHaveValue("");
  await expect(panel.getByRole("article")).toHaveCount(2, { timeout: 20_000 });
  await expect(panel.getByText("And slowly again?")).toHaveCount(1);
});
