import { randomUUID } from "node:crypto";
import { type Page, expect, test } from "@playwright/test";
import { expectNoSidewaysScroll, logIn, logOut, openSection, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

const IDEA = "I want to open a bakery in Garowe. I have $2,500 and an oven.";
const field = (page: Page) => page.getByLabel("Your business idea");
const submit = (page: Page) => page.getByRole("button", { name: "Continue with this idea" }).click();

test("the photographs change without losing the idea, and load only when they are opened", async ({ page }) => {
  const photographs: string[] = [];
  page.on("request", (r) => r.resourceType() === "image" && photographs.push(r.url()));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("What business would you start?");
  await expect(page.getByRole("img", { name: /blue woven fabric/ })).toBeVisible();
  expect(photographs.filter((url) => /cafe|delivery/.test(url))).toEqual([]);

  // An example follows the photograph, but never replaces the visitor's own words.
  await page.getByRole("button", { name: "Try an example" }).click();
  await expect(field(page)).toHaveValue(/handwoven fabric/);
  await field(page).fill(IDEA);
  await page.getByRole("button", { name: "Next photograph" }).click();
  await expect(page.getByText("A coffee shop")).toBeVisible();
  await page.getByRole("button", { name: "Next photograph" }).click();
  await expect(page.getByText("A delivery business")).toBeVisible();
  await expect(field(page)).toHaveValue(IDEA);
  await expect(page.getByRole("button", { name: "Try an example" })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
});

test("an idea from the home page is still there after registering, and starts no AI work", async ({ page }) => {
  await page.goto("/");
  await submit(page);
  await expect(page.getByRole("alert").filter({ hasText: "Enter your business idea" })).toBeVisible();
  await field(page).fill(IDEA);
  await field(page).press("Enter");
  await expect(page).toHaveURL(/register/);
  await expect(page.getByText(IDEA)).toBeVisible();

  const email = await signUp(page);
  await expect(page).toHaveURL(/workspaces\/new/);
  await expect(page.getByLabel("Describe your business idea")).toHaveValue(IDEA);
  await expect(page.getByText("We filled in what we found in your description.")).toBeVisible();
  await expect(page.getByLabel("City")).toHaveValue("Garowe");
  await expect(page.getByLabel("Startup budget")).toHaveValue("2500");
  await page.getByLabel("Business name").fill("Garowe bakery");
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "Create business" }).click();
  // Research waits for the visitor's own click.
  await expect(page.getByRole("button", { name: "Start planning" })).toBeVisible();

  await page.goto("/workspaces");
  await expect(page.getByRole("link", { name: /Garowe bakery/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Continue with this idea" })).toHaveCount(0);

  // Existing users log in and arrive at their new idea as well.
  await logOut(page);
  await page.goto("/");
  await field(page).fill("Repair phones at the market in Garowe.");
  await submit(page);
  await expect(page).toHaveURL(/register/);
  await logIn(page, email);
  await expect(page.getByLabel("Describe your business idea")).toHaveValue("Repair phones at the market in Garowe.");
});

test("an idea from the home page survives registering with Google", async ({ page }) => {
  // Google itself is replaced: its login page sends the visitor straight back with a one-time code.
  const email = `${randomUUID()}@example.com`;
  await page.route("https://accounts.google.com/**", (route) => {
    const query = new URL(route.request().url()).searchParams;
    const back = new URL(query.get("redirect_uri")!);
    back.search = new URLSearchParams({ state: query.get("state")!, code: Buffer.from(email).toString("base64url") }).toString();
    return route.fulfill({ contentType: "text/html", body: `<script>location.replace(${JSON.stringify(back.href)})</script>` });
  });
  await page.goto("/");
  await field(page).fill(IDEA);
  await submit(page);
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page).toHaveURL(/workspaces\/new/);
  await expect(page.getByLabel("Describe your business idea")).toHaveValue(IDEA);
  await openSection(page, "Security");
  await expect(page.getByText(email).first()).toBeVisible();
  await expect(page.getByText("You log in with Google, so this account has no password.")).toBeVisible();
});

test("the film is downloaded only after a click, and a failure is explained", async ({ page, isMobile }) => {
  // The film is not in the repository, so the test answers for it.
  const films: string[] = [];
  await page.route("**/media/*.mp4", (route) => {
    films.push(new URL(route.request().url()).pathname);
    return route.fulfill({ status: 404 });
  });
  await page.goto("/#film");
  await expect(page.getByRole("heading", { name: "See Aasaas in two and a half minutes" })).toBeInViewport();
  const play = page.getByRole("button", { name: /^Play the film/ });
  await expect(play).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(films).toEqual([]);

  await play.click();
  await expect(page.getByRole("alert").filter({ hasText: "The film could not be played." })).toBeVisible();
  expect(films[0]).toBe(isMobile ? "/media/aasaas-film-720.mp4" : "/media/aasaas-film-1080.mp4");
  await expect(play).toBeVisible(); // to try again

  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy link to the film" }).click();
  await expect(page.getByText(/^Link copied/)).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL("/#film", page.url()).href);
});

test("the demo shows the product and says that it is an example", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Explore a demo" }).first().click();
  await expect(page.getByText("Illustrative example with sample data.")).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Should I buy two washing machines/ })).toBeInViewport();
  await expect(page.getByText("The Financial Analyst changed position. One response disagrees.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "At 100 sales per month, the estimated profit is USD 75.00" })).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test("the footer shows the current year and leads to the legal pages", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByText(`© ${new Date().getFullYear()} Aasaas`)).toBeVisible();
  await expect(footer.getByText("The photographs were made with AI.")).toBeVisible();
  for (const name of ["Privacy Policy", "Terms of Service"]) {
    await footer.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page).toHaveTitle(`${name} | Aasaas`);
    await expectNoSidewaysScroll(page);
  }
});

test("the home page leads to every part, and a password can be shown", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("The Aasaas overview with sample data.")).toBeVisible();
  await expect(page.getByRole("img", { name: /^The overview of a laundry business/ })).toBeVisible();
  await page.getByText("Can the AI be wrong?").click();
  await expect(page.getByText(/^Yes\. AI can make mistakes/)).toBeVisible();

  const footer = page.getByRole("contentinfo");
  for (const [name, heading] of [["How it works", /a plan you can act on/], ["Questions", /^Questions before/]] as const) {
    await footer.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { name: heading })).toBeInViewport();
  }
  await page.getByRole("banner").getByRole("link", { name: "Create account" }).click();
  await expect(page).toHaveURL(/register/);

  const password = page.getByLabel("New password");
  await password.fill("correct-horse-battery");
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue("correct-horse-battery");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Privacy Policy" })).toBeVisible();
  await expectNoSidewaysScroll(page);
});
