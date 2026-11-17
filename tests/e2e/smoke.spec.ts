// Pages and endpoints a signed-out visitor can reach. Writes no data.
import { expect, test } from "@playwright/test";

test("landing page leads to sign-up", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Create your first agent" }).click();

  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
});

test("sign-up form refuses to submit when empty", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByRole("button", { name: "Sign up", exact: true }).click();

  await expect(page).toHaveURL(/\/sign-up$/);
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
});

for (const path of ["/agents", "/meetings"]) {
  test(`${path} sends a signed-out visitor to sign-in`, async ({ page }) => {
    await page.goto(path);

    await expect(page).toHaveURL(/\/sign-in$/);
  });
}

test("health endpoint answers", async ({ request }) => {
  const response = await request.get("/api/webhook");

  expect(await response.json()).toEqual({ status: "warm" });
});

test("API refuses a signed-out request", async ({ request }) => {
  const response = await request.get("/api/trpc/agents.getMany", {
    params: { input: JSON.stringify({ page: 1 }) },
  });

  expect(response.status()).toBe(401);
});
