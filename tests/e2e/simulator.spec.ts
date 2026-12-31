import { expect, test } from "@playwright/test";
import { addLaundry, expectNoSidewaysScroll, openSection, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

test("simulate a price, save it, take it to the Boardroom and apply it", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  await openSection(page, "Simulator");
  await expect(page.getByRole("link", { name: "Add your figures" })).toBeVisible();
  await openSection(page, "Finances");
  await page.getByLabel("Product or service sold").fill("order");
  await page.getByLabel("Price per sale").fill("12");
  for (const [name, units] of [["conservative", "30"], ["expected", "60"], ["optimistic", "90"]]) await page.getByLabel(`Sales per month: ${name}`).fill(units!);
  await page.getByRole("button", { name: "Save figures" }).click();
  await expect(page.getByText("Your figures have been saved.")).toBeVisible();

  // Moving a value calculates in the browser. Nothing is sent, so nothing can cost money.
  await page.getByRole("link", { name: "Simulate a change" }).click();
  const apply = page.getByRole("button", { name: "Apply to my business" });
  await expect(apply).toBeDisabled();
  await page.waitForLoadState("networkidle");
  const sent: string[] = [];
  page.on("request", (request) => request.method() !== "GET" && sent.push(request.url()));
  await page.getByLabel("Price per order", { exact: true }).fill("15");
  await expect(page.getByRole("row", { name: /Revenue per month/ })).toContainText(/720\.00.*900\.00/);
  await expect(page.getByText("That is an assumption")).toBeVisible();
  await page.getByRole("slider", { name: "Expected sales per month" }).press("ArrowRight");
  await expect(page.getByText("That is an assumption")).toBeHidden();
  await page.getByLabel("Expected sales per month", { exact: true }).fill("60");
  await page.getByLabel("Add a cost").fill("Washing machine");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByLabel("Washing machine", { exact: true }).fill("800");
  await expect(page.getByRole("row", { name: /Cash after 12 months/ })).toContainText("11,000.00");
  await expectNoSidewaysScroll(page);
  expect(sent).toEqual([]);

  await page.getByLabel("Name of this scenario").fill("Higher price");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("“Higher price” has been saved.")).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(apply).toBeDisabled();
  await page.getByRole("button", { name: "Open Higher price" }).click();
  await expect(page.getByLabel("Washing machine", { exact: true })).toHaveValue("800.00");

  // The question is filled in, but the founder decides whether to send it.
  await page.getByRole("link", { name: "Ask the Financial Analyst" }).click();
  await expect(page.getByLabel("Your question")).toHaveValue(/What if I change this: price per sale from USD\s12\.00 to USD\s15\.00, a new cost: Washing machine/);
  await page.goBack();
  await page.getByRole("button", { name: "Open Higher price" }).click();
  await expect(page.getByRole("link", { name: "Discuss in Boardroom" })).toHaveAttribute("href", /boardroom\?question=Should/);

  await apply.click();
  await expect(page).toHaveURL(/finances$/);
  await expect(page.getByLabel("Price per sale")).toHaveValue("15.00");
});
