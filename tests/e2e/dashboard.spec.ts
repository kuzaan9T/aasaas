import { expect, test } from "@playwright/test";
import { addLaundry, expectNoSidewaysScroll, logOut, openSection, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

test("a new business shows one next step, and the assistant answers on the same page", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  await openSection(page, "Overview");
  await expect(page.getByRole("heading", { level: 1, name: /^Good (morning|afternoon|evening), Test$/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start planning" })).toHaveCount(1); // one main action
  // Nothing empty and nothing that cannot be done yet.
  await expect(page.getByRole("heading", { name: "Today’s priorities" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "Business snapshot" })).toBeHidden();
  await expectNoSidewaysScroll(page);

  await page.getByRole("link", { name: "Complete your business profile" }).click();
  await page.getByLabel("Target customers").fill("Families of five or more in Hodan.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Your changes have been saved.")).toBeVisible();
  await openSection(page, "Overview");
  await expect(page.getByRole("heading", { name: "Ask your AI team" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Complete your business profile" })).toBeHidden();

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
  await page.getByLabel("Your question").fill("Is my city a good place?");
  await page.keyboard.press("Enter");
  await expect(panel.getByRole("article")).toHaveCount(1, { timeout: 20_000 });
  await panel.getByRole("link", { name: "Open full conversation" }).click();
  await expect(page).toHaveURL(/conversations\/[a-f0-9]{24}/);
});

test("the next step starts no AI work, and a completed task can be undone", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  const sent: string[] = [];
  page.on("request", (request) => request.method() === "POST" && sent.push(request.url()));
  await openSection(page, "Overview");
  await page.getByRole("link", { name: "Start planning" }).click();
  await expect(page).toHaveURL(/plan$/);
  expect(sent).toEqual([]);

  await openSection(page, "Tasks");
  for (const title of ["Call the supplier", "Visit the market"]) {
    await page.getByRole("button", { name: "Add a task" }).click();
    await page.getByLabel("Task", { exact: true }).fill(title);
    await page.getByRole("button", { name: "Save task" }).click();
    await expect(page.getByRole("button", { name: `Complete ${title}` })).toBeVisible();
  }
  await openSection(page, "Overview");
  await page.getByRole("button", { name: "Complete Call the supplier" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: "Undo" })).toBeHidden();
  await page.getByRole("link", { name: "Call the supplier" }).click();
  await expect(page).toHaveURL(/tasks#task-/);
  await expect(page.getByText("0 of 2 tasks completed")).toBeVisible();
});

test("a question that was not sent is still there on another page, but not after logging out", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  await openSection(page, "Overview");
  await page.getByLabel("Your question").fill("Should I open on Fridays?");
  await openSection(page, "Tasks");
  await openSection(page, "AI Assistant");
  await expect(page.getByLabel("Your question")).toHaveValue("Should I open on Fridays?");
  await logOut(page);
  const kept = await page.evaluate(() => JSON.stringify({ ...sessionStorage }));
  expect(kept).not.toContain("Fridays");
});
