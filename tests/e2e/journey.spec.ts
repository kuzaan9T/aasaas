import { expect, test } from "@playwright/test";
import { addLaundry, expectNoSidewaysScroll, logIn, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

// The demonstration from the project plan: idea, plan, debate, decision, real price, updated plan.
test("a founder plans a business, decides, and updates the plan with a real quotation", async ({ page }) => {
  test.setTimeout(150_000);
  const working = { timeout: 40_000 };
  const open = (name: string) => page.getByRole("navigation", { name: "Business pages" }).getByRole("link", { name, exact: true }).click();
  const email = await signUp(page);
  await addLaundry(page);

  await page.getByRole("link", { name: "Plan this business" }).click();
  await page.getByRole("button", { name: "Start planning" }).click();
  await page.getByLabel("How many hours a day can you work?").fill("Six hours", working);
  await page.getByRole("button", { name: "Continue planning" }).click();
  await expect(page.getByRole("heading", { name: "Your plan is ready for review" })).toBeVisible(working);
  await page.getByRole("link", { name: "Market research" }).click();
  await expect(page.getByRole("link", { name: "City laundry prices" }).first()).toHaveAttribute("href", "https://example.com/laundry");
  await expect(page.getByText("Half of all families want delivery.")).toContainText("Assumption");
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("button", { name: "Plan again" })).toBeVisible();

  await open("Finances");
  await expect(page.getByText("You break even at 30 sales a month")).toBeVisible();
  await page.getByLabel("Price of one sale (USD)").fill("2");
  await expect(page.getByText("you never break even")).toBeVisible();
  await page.getByLabel("Price of one sale (USD)").fill("6");
  await page.getByRole("button", { name: "Save figures" }).click();
  await expect(page.getByText("Your figures were saved.")).toBeVisible();
  await expectNoSidewaysScroll(page);

  await open("Boardroom");
  await page.getByLabel("What do you need to decide?").fill("Should I buy machines or work with laundries?");
  await page.getByRole("button", { name: "Start the debate" }).click();
  await expect(page.getByRole("heading", { name: "You decide" })).toBeVisible(working);
  await expect(page.getByText("The advisers disagree about quality control.")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("heading", { name: "Your decision: approved" })).toBeVisible();

  await open("Tasks");
  await expect(page.getByText("0 of 4 tasks completed")).toBeVisible();
  await page.getByLabel("Status of Run a one-week trial").selectOption("completed");
  await expect(page.getByText('Complete "Interview ten families" first.')).toBeVisible();
  await page.getByLabel("Status of Interview ten families").selectOption("completed");
  await expect(page.getByText("1 of 4 tasks completed")).toBeVisible();
  await expectNoSidewaysScroll(page);

  await open("New information");
  await page.getByLabel("File").setInputFiles({ name: "quote.txt", mimeType: "text/plain", buffer: Buffer.from("Two washing machines: USD 750.50") });
  await page.getByRole("button", { name: "Upload and read" }).click();
  await page.getByRole("link", { name: "Check and use" }).click(working);
  await expect(page.getByLabel("Amount 1", { exact: true })).toHaveValue("750.50");
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Confirm and save" }).click();
  await expect(page.getByRole("heading", { name: "Your plan has a proposed update" })).toBeVisible(working);
  await page.getByRole("link", { name: "Finances" }).last().click();
  await expect(page.getByText("The new price is included.")).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("button", { name: "Plan again" })).toBeVisible();
  await open("Finances");
  await expect(page.getByLabel("Price of one sale (USD)")).toHaveValue("6.00");
  await expect(page.getByText("Confirmed amount")).toHaveCount(1);

  await open("Risks");
  await page.getByLabel("Status of Clothes get lost").selectOption("mitigated");
  await open("History");
  await expect(page.getByText("Approved the plan update")).toBeVisible();
  await expect(page.getByRole("link", { name: "Should I buy machines or work with laundries?" })).toBeVisible();
  await expectNoSidewaysScroll(page);

  // Everything is still there after logging in again.
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/login/);
  await logIn(page, email);
  await page.getByRole("link", { name: /Laundry delivery/ }).click();
  await expect(page.getByText("1 of 4 tasks completed")).toBeVisible();

  // The dashboard shows the same results as the Finances page.
  await expect(page.getByRole("heading", { name: /^At 100 sales a month you earn USD/ })).toBeVisible();
  await expect(page.getByText("Break-even: 23 sales")).toBeVisible();
  const chart = page.getByRole("slider", { name: "Month" });
  await chart.press("ArrowLeft");
  await expect(page.getByText("After 11 months")).toBeVisible();
  await expectNoSidewaysScroll(page);
});
