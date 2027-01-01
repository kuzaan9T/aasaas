import { type Page, expect, test } from "@playwright/test";
import { addLaundry, expectNoSidewaysScroll, openSection, signUp, visitor } from "./helpers";

// Nothing is decided, paid or lost by accident.
test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

const QUESTION = "Should I buy machines or work with laundries?";
const working = { timeout: 40_000 };

/** Counts the changes that the browser sends to one address. */
function countPosts(page: Page, address: RegExp) {
  const sent: string[] = [];
  page.on("request", (request) => request.method() === "POST" && address.test(request.url()) && sent.push(request.url()));
  return sent;
}

test("'Decide later' keeps the decision open until the founder decides", async ({ page }) => {
  test.setTimeout(90_000);
  await signUp(page);
  await addLaundry(page);
  await openSection(page, "Boardroom");
  const started = countPosts(page, /\/boardroom$/);
  await page.getByLabel("What decision are you considering?").fill(QUESTION);
  await page.getByRole("button", { name: "Start debate" }).dblclick(); // an impatient founder pays once
  await expect(page.getByRole("heading", { name: "Make your decision" })).toBeVisible(working);
  expect(started).toHaveLength(1);

  // The open debate is shown once, not again in the list of previous debates.
  await openSection(page, "Boardroom");
  await expect(page.getByRole("link", { name: "Review and decide" })).toBeVisible();
  await expect(page.getByText(QUESTION)).toHaveCount(1);
  await page.goto("/account/notifications");
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(page.getByText("You are up to date.")).toBeVisible();
  await openSection(page, "Boardroom");
  await page.getByRole("link", { name: "Review and decide" }).click();
  await page.getByLabel("Notes or follow-up questions").fill("Ask my brother first");
  await page.getByRole("button", { name: "Decide later" }).click();
  await expect(page.getByText("You can decide at any time")).toBeVisible();
  await expect(page.getByText(/^You postponed this decision on/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Decide later" })).toBeHidden();
  await expectNoSidewaysScroll(page);

  // It can be found again, and it does not block the next question.
  await openSection(page, "Boardroom");
  await expect(page.getByLabel("What decision are you considering?")).toBeVisible();
  await expect(page.getByText("Waiting for your decision")).toBeVisible();
  await page.goto("/workspaces");
  await expect(page.getByText("1 postponed decision")).toBeVisible();
  await page.getByRole("link", { name: /^Laundry delivery/ }).click();
  await expect(page.getByText("A Boardroom decision is waiting for you.")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole("link", { name: "Review decision" }).click();

  await expect(page.getByLabel("Notes or follow-up questions")).toHaveValue("Ask my brother first");
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Recommendation approved. Added: 2 tasks.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your decision: approved" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve" })).toBeHidden();
  await openSection(page, "Tasks");
  await expect(page.getByText("0 of 2 tasks completed")).toBeVisible();
});

test("a new plan is never started by accident", async ({ page }) => {
  test.setTimeout(90_000);
  await signUp(page);
  await addLaundry(page);
  const started = countPosts(page, /\/runs$/);
  await page.getByRole("button", { name: "Start planning" }).dblclick();
  await page.getByLabel("How many hours a day can you work?").fill("Six", working);
  expect(started).toHaveLength(1);
  await page.getByRole("button", { name: "Continue planning" }).click();
  await expect(page.getByRole("heading", { name: "Your plan is ready for review" })).toBeVisible(working);

  // Another click on the same place after approving must not reach a paid button.
  const approve = page.getByRole("button", { name: "Approve" });
  await approve.scrollIntoViewIfNeeded();
  const box = (await approve.boundingBox())!;
  const at = [box.x + box.width / 2, box.y + box.height / 2] as const;
  await page.mouse.dblclick(...at);
  await expect(page.getByText(/^Plan approved\. Added: 2 tasks and \d risks?\.$/)).toBeVisible();
  const again = page.getByRole("button", { name: "Create a new version" });
  await expect(again).toBeVisible();
  await page.mouse.click(...at);
  await expect(page.getByRole("alertdialog")).toBeHidden();
  expect(started).toHaveLength(1);
  await page.keyboard.press("Escape"); // on a phone "Ask more" stands there, which only opens a panel

  await again.click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
  expect(started).toHaveLength(1);
  await again.click();
  await expect(page.getByRole("alertdialog")).toContainText("This counts as one plan towards your daily limit");
  await expectNoSidewaysScroll(page);
  await page.getByRole("alertdialog").getByRole("button", { name: "Create new version" }).click();
  await expect(page.getByRole("region", { name: "Progress" })).toBeVisible();
  expect(started).toHaveLength(2);
});

test("unsaved figures are not lost by a click on a link", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  await openSection(page, "Finances");
  const price = page.getByLabel("Price per sale");
  await price.fill("7");
  const asked: string[] = [];
  let answer = false;
  page.on("dialog", (dialog) => {
    asked.push(dialog.message());
    return answer ? dialog.accept() : dialog.dismiss();
  });
  await openSection(page, "Tasks");
  expect(asked).toEqual(["You have changes that are not saved. Leave this page without saving them?"]);
  await expect(page).toHaveURL(/finances$/);
  await expect(price).toHaveValue("7");
  await page.keyboard.press("Escape"); // on a phone the menu is still open
  // The Back button asks as well.
  await price.click();
  await page.evaluate(() => history.back());
  await expect.poll(() => asked.length).toBe(2);
  await expect(page).toHaveURL(/finances$/);
  await expect(price).toHaveValue("7");
  answer = true;
  await openSection(page, "Risks");
  await expect(page).toHaveURL(/risks$/);
  await openSection(page, "Tasks"); // nothing is unsaved here, so nothing is asked
  await expect(page).toHaveURL(/tasks$/);
  expect(asked).toHaveLength(3);
});

test("a cancelled debate leads on, and a missing page keeps one header", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  await openSection(page, "Boardroom");
  await page.getByLabel("What decision are you considering?").fill(QUESTION);
  // The stand-in AI answers fast. Cancelling through the API at once is the reliable way to stop it.
  const [response] = await Promise.all([page.waitForResponse((r) => /\/boardroom$/.test(r.url()) && r.request().method() === "POST"), page.getByRole("button", { name: "Start debate" }).click()]);
  const { id } = await response.json();
  const workspace = new URL(response.url()).pathname.replace(/\/boardroom$/, "");
  const cancelled = await page.request.post(`${workspace}/runs/${id}`, { data: { action: "cancel" }, headers: { origin: "http://localhost:3210" } });
  expect(cancelled.status()).toBe(200);
  await page.goto(`${workspace.replace("/api/v1/workspaces", "/w")}/boardroom/${id}`);
  await expect(page.getByText("You stopped this debate. No decision is needed.")).toBeVisible();
  await expect(page.getByText("queued")).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await page.getByRole("link", { name: "Ask this question again" }).click();
  await expect(page.getByLabel("What decision are you considering?")).toHaveValue(QUESTION);

  for (const path of ["/w/0123456789abcdef01234567", `${new URL(page.url()).pathname}/0123456789abcdef01234567`]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(1);
    await expectNoSidewaysScroll(page);
  }
});

test("actions say what happened, and a form names the field that needs attention", async ({ page }) => {
  await signUp(page);
  await addLaundry(page);
  await openSection(page, "Updates and documents");
  await page.getByLabel("Title").fill("New supplier");
  await page.getByRole("button", { name: "Save information" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Details: Enter at least 10 characters, or add an amount" })).toBeVisible();
  await expect(page.getByLabel("Details")).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Details").fill("A supplier in the harbour delivers soap.");
  await page.getByRole("button", { name: "Save information" }).click();
  await expect(page.getByText("Your information has been saved.")).toBeVisible();

  await openSection(page, "Tasks");
  await page.getByRole("button", { name: "Add a task" }).click();
  await page.getByLabel("Task", { exact: true }).fill("Call the supplier");
  await page.getByRole("button", { name: "Save task" }).click();
  await expect(page.getByText("The task has been added.")).toBeVisible();

  await page.goto("/workspaces");
  await page.getByRole("button", { name: "Manage Laundry delivery" }).click();
  await page.getByRole("menuitem", { name: "Duplicate profile" }).click();
  await expect(page.getByText("The profile of “Laundry delivery” has been duplicated.")).toBeVisible();
  await page.getByRole("button", { name: "Manage Laundry delivery (copy)" }).click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(page.getByText("“Laundry delivery (copy)” has been archived.")).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test("what the founder told us before is filled in for a new business", async ({ page }) => {
  await signUp(page);
  await openSection(page, "Profile");
  await page.getByLabel("City").fill("Hargeisa");
  await page.getByLabel("Country").fill("Somaliland");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Your profile has been saved.")).toBeVisible();
  await openSection(page, "AI preferences");
  await page.getByLabel("Available capital").fill("800");
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByText("Your preferences have been saved.")).toBeVisible();

  await page.goto("/workspaces/new");
  await page.getByLabel("Business name").fill("Tea stall");
  await page.getByLabel("Describe your business idea").fill("Sell tea and snacks next to the university.");
  await expect(page.getByText("We filled in what you told us in your profile.")).toBeVisible();
  await expect(page.getByLabel("City")).toHaveValue("Hargeisa");
  await expect(page.getByLabel("Country")).toHaveValue("Somaliland");
  await expect(page.getByLabel("Startup budget")).toHaveValue("800");
});

test("on a slow connection, a choice in the menu shows at once that the page is loading", async ({ page }) => {
  await signUp(page);
  await page.route("**/*_rsc*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2_500));
    await route.continue().catch(() => undefined); // the page may have cancelled it
  });
  await openSection(page, "Library");
  await expect(page.getByText("Loading…").first()).toBeVisible({ timeout: 2_000 });
  await expect(page).toHaveURL(/\/account\/library$/);
  await expect(page.getByText("Loading…")).toBeHidden();
});
