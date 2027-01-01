import { expect, type Page, test } from "@playwright/test";
import { expectNoSidewaysScroll, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

/** The colours, the corners and the font, which are the same on every page. */
const colours = (page: Page) =>
  page.evaluate(() => {
    const names = ["--background", "--foreground", "--primary", "--brand", "--button", "--button-foreground", "--border", "--radius"];
    const root = getComputedStyle(document.documentElement);
    return [getComputedStyle(document.querySelector("main") as Element).fontFamily, ...names.map((name) => root.getPropertyValue(name))];
  });

/** What a visitor recognises: the black bar and the logo in it. */
const look = (page: Page) =>
  page.evaluate(() => {
    const style = (selector: string) => getComputedStyle(document.querySelector(selector) as Element);
    const logo = document.querySelector("header a")?.getBoundingClientRect();
    return {
      frame: style("header").backgroundColor,
      logo: [style("header a").color, style("header a svg path + path").fill, logo?.x, logo?.y, logo?.height],
    };
  });

test("the same look before and after login", async ({ page }) => {
  await page.goto("/");
  const home = await look(page);
  const names = await colours(page);
  expect(home.frame).toBe("rgb(16, 16, 16)");
  for (const path of ["/demo", "/login", "/register", "/forgot-password", "/reset-password", "/privacy", "/terms", "/no-such-page"]) {
    await page.goto(path);
    expect(await look(page), path).toEqual(home);
    expect(await colours(page), path).toEqual(names);
    await expectNoSidewaysScroll(page);
  }
  await signUp(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await colours(page), "after login").toEqual(names);
});
