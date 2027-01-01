import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { addLaundry, expectNoSidewaysScroll, openSection, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

test("follow a notification, find the plan in the library and see the usage", async ({ page }) => {
  test.setTimeout(90_000); // a complete plan and three more pages
  await signUp(page);
  await addLaundry(page);
  await openSection(page, "Business Plan");
  await page.getByRole("button", { name: "Start planning" }).click();
  await expect(page.getByLabel("How many hours a day can you work?")).toBeVisible({ timeout: 20_000 });
  await page.reload();
  const bell = page.getByRole("link", { name: "Notifications, 1 unread" });
  await bell.click();
  await page.getByRole("link", { name: /The Project Manager has questions for you/ }).click();
  await page.getByLabel("How many hours a day can you work?").fill("Six");
  await page.getByRole("button", { name: "Continue planning" }).click();
  await expect(page.getByRole("heading", { name: "Your plan is ready for review" })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText(/^Plan approved\. Added: 2 tasks/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Create a new version" })).toBeVisible();

  await page.goto("/account/notifications");
  await expect(page.getByText("Your plan has a high risk")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Filter" }).click();
  await page.getByRole("menuitem", { name: "Risks" }).click();
  await expect(page.getByRole("button", { name: "Filter: Risks" })).toBeVisible();
  await expect(page.getByText("Your business plan is ready for review")).toBeHidden();
  await page.getByRole("button", { name: "Actions for Your plan has a high risk" }).click();
  await page.getByRole("menuitem", { name: "Mark as read" }).click();
  await expect(page.getByText("Marked as read.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Actions for/ })).toBeHidden();
  await page.getByRole("link", { name: "All", exact: true }).click();
  await expect(page.getByText("Your business plan is ready for review")).toBeVisible();
  await expect(page.getByText("You are up to date.")).toBeVisible();
  await page.getByLabel("New high risks by email").check();
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Your notification settings have been saved.")).toBeVisible();

  await openSection(page, "Library");
  await page.getByLabel("Type").selectOption({ label: "Business plan" });
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("status")).toHaveText("1 item");
  await page.getByRole("link", { name: /Business plan, version 1/ }).click();
  await expect(page.getByRole("heading", { name: "Business plan: Laundry delivery" })).toBeVisible();
  await expect(page.getByText("[Unverified assumption]").first()).toBeVisible();
  await expectNoSidewaysScroll(page);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download" }).click();
  expect(await readFile(await (await download).path(), "utf8")).toContain("Market research: Competitors");

  await openSection(page, "Usage");
  await expect(page.getByRole("row", { name: /Plans and plan updates/ })).toContainText("1");
  await expect(page.getByText("1 of 15")).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test("archive, restore and duplicate a business", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  await page.goto("/workspaces");
  await page.getByRole("button", { name: "Manage Laundry delivery" }).click();
  await page.getByRole("menuitem", { name: "Duplicate profile" }).click();
  await expect(page.getByRole("link", { name: /^Laundry delivery \(copy\)/ })).toBeVisible();
  await page.getByRole("button", { name: "Manage Laundry delivery (copy)" }).click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(page.getByRole("link", { name: /^Laundry delivery \(copy\)/ })).toBeHidden();
  await page.getByLabel("Show").selectOption({ label: "Archived" });
  await page.getByRole("button", { name: "Apply" }).click();
  await page.getByRole("link", { name: /Laundry delivery \(copy\)/ }).click();
  await expect(page.getByText("This business is archived.")).toBeVisible();
  await page.getByRole("button", { name: "Restore business" }).click();
  await expect(page.getByText("This business is archived.")).toBeHidden();
  await page.goto("/workspaces?q=laundry"); // with few businesses the list needs no search field
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(2);
  await page.getByLabel("Search your businesses").fill("copy");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(1);
  await expectNoSidewaysScroll(page);
});
