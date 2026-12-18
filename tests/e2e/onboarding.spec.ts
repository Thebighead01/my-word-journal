import { test, expect } from "@playwright/test";

// Runs in preview mode (no Supabase keys): sign-in is local.
test("a new person signs in, finishes onboarding and lands on today", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/welcome\/$/);

  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Enter an email address");

  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page).toHaveURL(/\/onboarding\/$/);

  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Enter a name");
  await page.getByLabel("Your name").fill("Ada");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByRole("heading", { name: "Where are you?" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByText("New International Version").click();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByRole("switch", { name: "Daily reminder to write" }).click();
  await expect(page.getByLabel("Remind me at")).toHaveValue("20:00");
  await page.getByRole("button", { name: "Open my journal" }).click();

  await expect(page).toHaveURL(/\/today\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ada.");

  // Settings keep what onboarding saved
  await page.getByRole("link", { name: "Settings" }).first().click();
  await expect(page.getByLabel("Your name")).toHaveValue("Ada");
  await expect(page.getByRole("radio", { name: /New International Version/ })).toBeChecked();
  await expect(page.getByRole("switch", { name: "Daily reminder to write" })).toHaveAttribute("aria-checked", "true");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/welcome\/$/);
});
