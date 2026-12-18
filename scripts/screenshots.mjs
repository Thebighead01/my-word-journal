// Screenshots every screen at 5 widths, light and dark, with sample entries.
// Usage: node scripts/screenshots.mjs <outDir>   (static server on :4321)
import { chromium } from "@playwright/test";
import fs from "node:fs";

const out = process.argv[2] ?? "screenshots";
fs.mkdirSync(out, { recursive: true });
const widths = [360, 390, 768, 1024, 1440];
const base = "http://127.0.0.1:4321";
const browser = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});

const SAMPLES = [
  ["word", "Wait on me", "Wait on me. The door you keep knocking on will open in its season. Do not force it.", "2026-12-14T05:40:00Z"],
  ["dream", "The open gate", "I stood at a gate that had always been locked. It was open, and there was light on the road beyond it.", "2026-12-09T03:10:00Z"],
  ["prayer", "", "Lord, give Mama strength for the surgery on Thursday. Guide the doctors' hands.", "2026-12-02T21:30:00Z"],
  ["scripture", "Isaiah 43:19", "Behold, I will do a new thing; now it shall spring forth. This verse kept coming back all week.", "2026-11-27T06:00:00Z"],
  ["prophecy", "From Pastor Bisi", "You will build something that keeps what others would lose. Many will thank God for it.", "2026-11-15T18:20:00Z"],
  ["testimony", "Visa approved", "After two refusals, the visa came through this morning. Exactly as I prayed in October.", "2026-11-03T09:00:00Z"],
];

async function seed(page) {
  await page.evaluate(async (samples) => {
    const acct = JSON.parse(localStorage.getItem("mwj-preview-account"));
    const uid = acct.session.userId;
    const req = indexedDB.open(`mwj-journal-${uid}`);
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = rej; });
    const tx = db.transaction("entries", "readwrite");
    for (const [type, title, text, at] of samples) {
      tx.objectStore("entries").put({
        id: crypto.randomUUID(), userId: uid, type, title,
        bodyJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] },
        bodyText: text, entryAt: at, createdAt: at, updatedAt: at, deletedAt: null, version: 0, dirty: 1,
      });
    }
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  }, SAMPLES);
}

for (const scheme of ["light", "dark"]) {
  for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 800 : 900 }, colorScheme: scheme, deviceScaleFactor: 2, reducedMotion: "reduce", serviceWorkers: "block" });
    const page = await ctx.newPage();
    const shot = async (name, full = true) => {
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}/${name}-${w}-${scheme}.png`, fullPage: full });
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
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("heading", { name: "Which Bible do you read?" }).waitFor();
    await shot("3-onboarding-bible");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Open my journal" }).click();
    await page.waitForURL(/today/);
    await page.getByRole("heading", { level: 1 }).waitFor();
    await shot("4-today-empty");
    await seed(page);
    await page.goto(`${base}/today/`);
    await page.getByText("Wait on me").first().waitFor();
    await shot("5-today");
    await page.goto(`${base}/timeline/`);
    await page.getByRole("heading", { name: "December 2026" }).waitFor();
    await shot("6-timeline", w < 1024);
    await page.goto(`${base}/entry/?new=dream`);
    await page.getByRole("textbox", { name: "Entry" }).waitFor();
    await page.getByLabel("Title").fill("A river through the city");
    await page.getByRole("textbox", { name: "Entry" }).click();
    await page.keyboard.type("A wide river ran through the middle of Lagos, clear and quiet. People were drinking from it.");
    await page.keyboard.press("Enter");
    await page.keyboard.type("I knew it meant ");
    await page.getByRole("button", { name: "Italic" }).click();
    await page.keyboard.type("refreshing");
    await shot("7-editor", false);
    await page.goto(`${base}/settings/`);
    await page.getByRole("heading", { name: "Settings" }).waitFor();
    await shot("8-settings");
    await ctx.close();
  }
}
await browser.close();
