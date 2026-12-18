import { expect, type Page } from "@playwright/test";

/** Signs in (preview mode) and finishes onboarding with defaults. */
export async function signUp(page: Page, name = "Ada") {
  await page.goto("/welcome/");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await page.getByLabel("Your name").fill(name);
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Open my journal" }).click();
  await expect(page).toHaveURL(/\/today\/$/);
}
