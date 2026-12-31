import { expect, type Page, test } from "@playwright/test";
import { expectNoSidewaysScroll, signUp, visitor } from "./helpers";

test.beforeEach(({ context }) => context.setExtraHTTPHeaders(visitor()));

/** What a visitor recognises: the bar, the logo, the page, the text, the main button and the font. */
const look = (page: Page) =>
  page.evaluate(() => {
    const style = (selector: string) => getComputedStyle(document.querySelector(selector) as Element);
    const names = ["--background", "--foreground", "--primary", "--brand", "--button", "--button-foreground", "--border", "--radius"];
    const logo = document.querySelector("header a")?.getBoundingClientRect();
    return {
      frame: style("body > div:has(> header)").backgroundColor,
      logo: [style("header a").color, style("header a svg path + path").fill, logo?.x, logo?.y, logo?.height],
      page: style("main").fontFamily,
      names: names.map((name) => style(":root").getPropertyValue(name)),
    };
  });

test("the same look before and after login", async ({ page }) => {
  await page.goto("/");
  const home = await look(page);
  expect(home.frame).toBe("rgb(16, 17, 16)");
  for (const path of ["/demo", "/login", "/register", "/forgot-password", "/reset-password", "/privacy", "/terms", "/no-such-page"]) {
    await page.goto(path);
    expect(await look(page), path).toEqual(home);
    await expectNoSidewaysScroll(page);
  }
  await signUp(page);
  await expect(page.getByRole("button", { name: /Test/ })).toBeVisible();
  expect(await look(page), "after login").toEqual(home);
});
