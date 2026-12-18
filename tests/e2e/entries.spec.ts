import { test, expect } from "@playwright/test";
import { signUp } from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

test("write an entry; it autosaves and is still there after a reload", async ({ page }) => {
  await signUp(page);
  await page.getByRole("link", { name: "Dream" }).click();
  await expect(page).toHaveURL(/\/entry\/\?id=/);
  await expect(page.getByRole("radio", { name: "Dream" })).toBeChecked();

  await page.getByLabel("Title").fill("The open gate");
  await page.getByRole("textbox", { name: "Entry" }).click();
  await page.keyboard.type("I stood at a gate that had always been locked. It was open.");
  await page.getByRole("button", { name: "Bold" }).click();
  await page.keyboard.type(" Walk through.");
  await expect(page.getByRole("status").filter({ hasText: "Saved on this phone" })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Title")).toHaveValue("The open gate");
  await expect(page.getByRole("textbox", { name: "Entry" })).toContainText("It was open.");
  await expect(page.getByRole("textbox", { name: "Entry" }).locator("strong")).toHaveText("Walk through.");

  await page.getByRole("link", { name: "Timeline" }).click();
  await expect(page.getByRole("heading", { name: /December|January/ }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /The open gate/ })).toBeVisible();
});

test("backfill an old entry by changing its date", async ({ page }) => {
  await signUp(page);
  await page.goto("/entry/?new=1");
  await page.getByRole("textbox", { name: "Entry" }).click();
  await page.keyboard.type("Copied from my 2024 paper diary.");
  await page.getByRole("button", { name: /Change date/ }).click();
  await page.getByLabel("When you received this").fill("2024-03-14T06:30");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("button", { name: /14 March 2024/ })).toBeVisible();
  await page.getByRole("link", { name: "Timeline" }).click();
  await expect(page.getByRole("heading", { name: "March 2024" })).toBeVisible();
});

test("move to the bin, undo, then restore from the bin", async ({ page }) => {
  await signUp(page);
  await page.goto("/entry/?new=prayer");
  await page.getByRole("textbox", { name: "Entry" }).click();
  await page.keyboard.type("Lord, open the door for the visa.");
  await page.getByRole("button", { name: "Move to bin" }).click();
  await expect(page.getByText("Moved to the bin")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("link", { name: /open the door for the visa/ })).toBeVisible();

  await page.getByRole("link", { name: /open the door for the visa/ }).click();
  await page.getByRole("button", { name: "Move to bin" }).click();
  await page.getByRole("link", { name: /Bin \(1\)/ }).click();
  await expect(page.getByText("30 days left")).toBeVisible();
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(page.getByText("The bin is empty.")).toBeVisible();
});

test("an empty entry that is left is not kept", async ({ page }) => {
  await signUp(page);
  await page.goto("/entry/?new=1");
  await expect(page.getByRole("textbox", { name: "Entry" })).toBeVisible();
  await page.getByRole("link", { name: "Timeline" }).click();
  await expect(page.getByText("Your timeline is empty")).toBeVisible();
});

test("the app opens and saves entries with no connection", async ({ page, context }) => {
  await signUp(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload(); // let the service worker take control
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);

  await context.setOffline(true);
  await page.goto("/today/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ada.");
  await page.goto("/entry/?new=word");
  await page.getByRole("textbox", { name: "Entry" }).click();
  await page.keyboard.type("Written with no signal.");
  await expect(page.getByRole("status").filter({ hasText: "Saved on this phone" })).toBeVisible();
  await page.goto("/timeline/");
  await expect(page.getByRole("link", { name: /Written with no signal/ })).toBeVisible();
  await context.setOffline(false);
});
