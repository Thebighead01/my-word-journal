// Screenshots every Phase 1 screen at 5 widths, light and dark.
// Usage: node scripts/screenshots.mjs <outDir>   (static server on :4321)
import { chromium } from "@playwright/test";
import fs from "node:fs";

const out = process.argv[2] ?? "screenshots";
fs.mkdirSync(out, { recursive: true });
const widths = [360, 390, 768, 1024, 1440];
const base = "http://127.0.0.1:4321";
const browser = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});

for (const scheme of ["light", "dark"]) {
  for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 800 : 900 }, colorScheme: scheme, deviceScaleFactor: 2, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const shot = async (name) => {
      await page.waitForTimeout(350);
      await page.screenshot({ path: `${out}/${name}-${w}-${scheme}.png`, fullPage: true });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      if (overflow) console.log(`HORIZONTAL SCROLL: ${name} ${w} ${scheme}`);
    };
    await page.goto(`${base}/welcome/`);
    await page.getByRole("button", { name: "Email me a sign-in link" }).waitFor();
    await shot("1-welcome");
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByRole("button", { name: "Email me a sign-in link" }).click();
    await page.waitForURL(/onboarding/);
    await shot("2-onboarding-name");
    await page.getByLabel("Your name").fill("Adaeze");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("heading", { name: "Where are you?" }).waitFor();
    await shot("3-onboarding-timezone");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("heading", { name: "Which Bible do you read?" }).waitFor();
    await shot("4-onboarding-bible");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("switch", { name: "Daily reminder to write" }).click();
    await shot("5-onboarding-reminders");
    await page.getByRole("button", { name: "Open my journal" }).click();
    await page.waitForURL(/today/);
    await page.getByRole("heading", { level: 1 }).waitFor();
    await shot("6-today");
    await page.goto(`${base}/settings/`);
    await page.getByRole("heading", { name: "Settings" }).waitFor();
    await shot("7-settings");
    await ctx.close();
  }
}
await browser.close();
