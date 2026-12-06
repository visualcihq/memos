// Screenshots the timeline and the calendar of a Memos instance seeded by
// seed.mjs, at desktop and phone widths in light and dark, for VisualCI.
//
//   node scripts/visualci/shoot.mjs <base-url> <out-dir>
//
// Writes <out-dir>/<light|dark>/<desktop|phone>/<page>.png. Needs the
// `playwright` package and a Chromium it can launch (the Playwright container
// has both).
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const [base, outDir] = process.argv.slice(2);
// The admin seed.mjs created.
const USERNAME = "ada";
const PASSWORD = "visualci-Demo-Password-1";
const SIZES = { desktop: { width: 1280, height: 900 }, phone: { width: 390, height: 844 } };
const PAGES = {
  home: "/",
  "calendar-month": "/calendar/2026/11",
  "calendar-day": "/calendar/2026/11/12",
};

const browser = await chromium.launch();
let failed = 0;
for (const theme of ["light", "dark"]) {
  for (const [size, viewport] of Object.entries(SIZES)) {
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: 1,
      isMobile: size === "phone",
      hasTouch: size === "phone",
      colorScheme: theme,
      reducedMotion: "reduce",
      timezoneId: "UTC",
      locale: "en-US",
    });
    // The memos are dated November 2026: "today" is the 28th, so relative times don't change.
    await context.clock.setFixedTime(new Date("2026-11-28T12:00:00Z"));
    // The welcome guide opens over the timeline for a new account.
    await context.addInitScript((user) => {
      for (const key of [user, `users/${user}`]) localStorage.setItem(`memos-welcome-guide-dismissed:${key}`, "1");
    }, USERNAME);
    const page = await context.newPage();
    await page.goto(`${base}/auth`);
    await page.getByRole("textbox", { name: "Username" }).fill(USERNAME);
    await page.getByRole("textbox", { name: "Password" }).fill(PASSWORD);
    await page.locator("button[type='submit']").click();
    await page.waitForURL((url) => !url.pathname.startsWith("/auth"), { timeout: 30_000 });
    mkdirSync(join(outDir, theme, size), { recursive: true });
    for (const [name, path] of Object.entries(PAGES)) {
      try {
        await page.goto(`${base}${path}`);
        await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
        await page.getByText("Standup: shipped the export fix").first().waitFor({ timeout: 30_000 }).catch(() => {});
        if (await page.getByRole("dialog").isVisible()) await page.keyboard.press("Escape");
        await page.evaluate(() => document.fonts.ready);
        await page.mouse.move(viewport.width - 1, viewport.height - 1);
        await page.waitForTimeout(700);
        await page.screenshot({ path: join(outDir, theme, size, `${name}.png`), fullPage: true, animations: "disabled", caret: "hide" });
        console.log(`${theme}/${size}/${name}`);
      } catch (e) {
        failed++;
        console.log(`failed: ${theme}/${size}/${name}: ${String(e).split("\n")[0]}`);
      }
    }
    await context.close();
  }
}
await browser.close();
console.log(`done, ${failed} failed`);
if (failed) process.exit(1);
