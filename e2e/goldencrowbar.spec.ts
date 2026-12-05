import { expect, test } from "./support/test";

test("visitors can view the 2026 and 2025 Golden Crowbar winners without voting controls", async ({ page }) => {
  await page.goto("/goldencrowbar");

  await expect(page.getByRole("heading", { level: 1, name: "Golden Crowbar Winners" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Golden Crowbar 2026" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "Rhys Beaudry & Joel Freund" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "Chris Perry" })).toBeVisible();

  await expect(page.getByRole("heading", { level: 2, name: "Golden Crowbar 2025" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "Matt Laird & Andrew Slootweg" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "Dan Padeanu" })).toBeVisible();

  await expect(page.getByRole("radio")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cast my vote" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Sign in to vote" })).toHaveCount(0);

  await page.goto("/goldencrowbar/2025");
  await expect(page.getByRole("heading", { level: 1, name: "Golden Crowbar 2025" })).toBeVisible();
  await expect(page.getByRole("link", { name: "← All Golden Crowbar winners" })).toHaveAttribute("href", "/goldencrowbar");
});
