import { type Page, expect, test } from "@playwright/test";
import { addLaundry, expectNoSidewaysScroll, logIn, logOut, openSection, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

/** On a phone the list of reports opens on request. */
async function openReport(page: Page, name: string) {
  const list = page.getByText("Choose another report");
  if (await list.isVisible()) await list.click();
  await page.getByRole("link", { name }).filter({ visible: true }).click();
  await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
}

// The demonstration from the project plan: idea, plan, debate, decision, real price, updated plan.
test("a founder plans a business, decides, and updates the plan with a real quotation", async ({ page }) => {
  test.setTimeout(150_000);
  const working = { timeout: 40_000 };
  const open = (name: string) => openSection(page, name);
  const email = await signUp(page);
  await addLaundry(page);

  await page.getByRole("button", { name: "Start planning" }).click();
  await page.getByLabel("How many hours a day can you work?").fill("Six hours", working);
  await page.getByRole("button", { name: "Continue planning" }).click();
  await expect(page.getByRole("heading", { name: "Your plan is ready for review" })).toBeVisible(working);
  await openReport(page, "Market research");
  for (const part of await page.locator("article details:not([open]) > summary").all()) await part.click();
  await expect(page.getByRole("link", { name: "City laundry prices" }).first()).toHaveAttribute("href", "https://example.com/laundry");
  await expect(page.getByText("Half of all families want delivery.")).toContainText("Unverified assumption");
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("button", { name: "Create a new version" })).toBeVisible();

  await open("Finances");
  await expect(page.getByText("The break-even point is 30 sales per month")).toBeVisible();
  await page.getByLabel("Price per sale (USD)").fill("2");
  await expect(page.getByText("The business cannot break even at this price")).toBeVisible();
  await page.getByLabel("Price per sale (USD)").fill("6");
  await page.getByRole("button", { name: "Save figures" }).click();
  await expect(page.getByText("Your figures have been saved.")).toBeVisible();
  await expectNoSidewaysScroll(page);

  await open("Boardroom");
  await page.getByLabel("What decision are you considering?").fill("Should I buy machines or work with laundries?");
  await page.getByRole("button", { name: "Start debate" }).click();
  await expect(page.getByRole("heading", { name: "Make your decision" })).toBeVisible(working);
  await expect(page.getByText("The advisers disagree about quality control.")).toBeVisible();
  // Both advisers, their replies and the kind of evidence are readable without opening anything.
  await expect(page.getByRole("heading", { name: "Operations Planner" })).toHaveCount(2);
  await expect(page.getByText("Disagrees with the Financial Analyst").first()).toBeVisible();
  await expect(page.getByText("Position maintained")).toHaveCount(2);
  await expect(page.getByRole("heading", { name: "Where the advisers stand" })).toBeVisible();
  await expect(page.getByText("Web source").first()).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("heading", { name: "Your decision: approved" })).toBeVisible();

  await open("Tasks");
  await expect(page.getByText("0 of 4 tasks completed")).toBeVisible();
  await page.getByRole("button", { name: "Complete Run a one-week trial" }).click();
  await expect(page.getByText('Complete "Interview ten families" first.')).toBeVisible();
  await page.getByRole("button", { name: "Complete Interview ten families" }).click();
  await expect(page.getByText("1 of 4 tasks completed")).toBeVisible();
  await expect(page.getByText("Interview ten families", { exact: true })).toBeHidden(); // completed tasks have a list of their own
  await page.getByRole("link", { name: "Completed" }).click();
  await expect(page.getByRole("button", { name: "Reopen Interview ten families" })).toBeVisible();
  await expectNoSidewaysScroll(page);

  await open("Updates and documents");
  await page.getByLabel("File").setInputFiles({ name: "quote.txt", mimeType: "text/plain", buffer: Buffer.from("Two washing machines: USD 750.50") });
  await page.getByRole("button", { name: "Upload document" }).click();
  await page.getByRole("link", { name: "Review and use" }).click(working);
  await expect(page.getByLabel("Amount 1", { exact: true })).toHaveValue("750.50");
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Save information" }).click();
  await expect(page.getByRole("heading", { name: "Your plan update is ready for review" })).toBeVisible(working);
  await openReport(page, "Financial plan");
  await expect(page.getByText("The new price is included.")).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("button", { name: "Create a new version" })).toBeVisible();
  await open("Finances");
  await expect(page.getByLabel("Price per sale (USD)")).toHaveValue("6.00");
  await expect(page.getByText("Confirmed amount")).toHaveCount(1);

  await open("Risks");
  await page.getByLabel("Status of Clothes get lost").selectOption("mitigated");
  await open("History");
  await expect(page.getByText("Approved the plan update")).toBeVisible();
  await expect(page.getByRole("link", { name: "Should I buy machines or work with laundries?" })).toBeVisible();
  await expectNoSidewaysScroll(page);

  // Everything is still there after logging in again.
  await logOut(page);
  await logIn(page, email);
  await expect(page.getByRole("link", { name: "View next task" })).toBeVisible();
  await expect(page.getByRole("link", { name: "23 sales" })).toBeVisible(); // the break-even point, as on the Finances page
  await expectNoSidewaysScroll(page);

  await open("Finances");
  await expect(page.getByRole("heading", { name: /^At 100 sales per month, the estimated profit is USD/ })).toBeVisible();
  await expect(page.getByText("Break-even: 23 sales")).toBeVisible();
  const chart = page.getByRole("slider", { name: "Month" });
  await chart.press("ArrowLeft");
  await expect(page.getByText("Cash balance after 11 months")).toBeVisible();
  await chart.press("ArrowRight");
  await page.getByText("View all figures").click();
  const cells = (name: string) => page.getByRole("row", { name }).getByRole("cell");
  const amount = async (name: string) => Number((await cells(name).nth(1).innerText()).replace(/[^\d.-]/g, ""));
  expect(await amount("Cash balance after 12 months")).toBeCloseTo((await amount("Startup budget")) + (await amount("Net cash flow after 12 months")), 2);
  await expectNoSidewaysScroll(page);
});
