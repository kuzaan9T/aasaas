import { expect, test } from "@playwright/test";
import { addLaundry, chooseInMenu, expectNoSidewaysScroll, openSection, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

test("a new business shows first steps with real progress, and the assistant answers on the same page", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  await openSection(page, "Overview");
  await expect(page.getByRole("heading", { name: /^Welcome, Test\. Let's build your business/ })).toBeVisible();
  const steps = page.getByRole("region", { name: "First steps" });
  await expect(steps.getByText("0 of 5 completed")).toBeVisible();
  await expect(steps.getByText("Still missing: target customers.")).toBeVisible();
  // Nothing empty and nothing that cannot be done yet.
  await expect(page.getByRole("heading", { name: "Needs your attention" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "Your day" })).toBeHidden();
  await expect(steps.getByRole("link", { name: "Review figures" })).toBeHidden();
  await expectNoSidewaysScroll(page);

  await steps.getByRole("link", { name: "Complete profile" }).click();
  await page.getByLabel("Target customers").fill("Families of five or more in Hodan.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await openSection(page, "Overview");
  await expect(steps.getByText("1 of 5 completed")).toBeVisible();

  // A suggestion is sent with one click. Opening the page has sent nothing.
  const asked: string[] = [];
  page.on("request", (request) => request.method() === "POST" && asked.push(request.url()));
  await page.waitForLoadState("networkidle");
  expect(asked).toEqual([]);
  await page.getByRole("button", { name: "What should I find out before I start?" }).click();
  const panel = page.getByRole("dialog", { name: "Project Manager" });
  await expect(panel.getByRole("article", { name: "Answer from Project Manager" })).toHaveCount(1, { timeout: 20_000 });
  await panel.getByLabel("Your question").fill("And what after that?");
  await panel.getByRole("button", { name: "Send" }).click();
  await expect(panel.getByRole("article", { name: "Answer from Project Manager" })).toHaveCount(2, { timeout: 20_000 });
  await expectNoSidewaysScroll(page);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  // The conversation is kept and can be continued from the dashboard.
  await page.reload();
  await page.getByRole("button", { name: "Continue last conversation" }).click();
  await expect(panel.getByRole("article")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await page.getByLabel("Ask about your business").fill("Is my city a good place?");
  await page.keyboard.press("Enter");
  await expect(panel.getByRole("article")).toHaveCount(1, { timeout: 20_000 });
  await panel.getByRole("link", { name: "Open full conversation" }).click();
  await expect(page).toHaveURL(/conversations\/[a-f0-9]{24}/);
  await chooseInMenu(page, "My businesses");
});
