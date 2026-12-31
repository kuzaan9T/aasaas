import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll } from "./helpers";

test("the home page shows the product and says that it is an example", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("An example we wrote.")).toBeVisible();
  await page.getByRole("link", { name: "See a debate" }).click();
  await expect(page.getByRole("heading", { name: /^Should I buy two washing machines/ })).toBeInViewport();
  await expect(page.getByText("The Financial Analyst changed position. One reply disagrees.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "At 100 sales a month you earn USD 75.00" })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole("link", { name: "Create an account" }).first().click();
  await expect(page).toHaveURL(/register/);
});
