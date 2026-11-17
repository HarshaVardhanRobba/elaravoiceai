// Sign up, create an agent, create a meeting. This creates real records in the
// database, Polar and Stream named in .env, so it runs only when E2E_FULL=1.
// Never point it at the live site.
import { expect, test } from "@playwright/test";

test.skip(!process.env.E2E_FULL, "set E2E_FULL=1 to run against your development services");

test("a new user can create an agent and a meeting", async ({ page }) => {
  const id = Date.now();
  const email = `e2e-${id}@example.com`;
  const password = `Pw-${id}-test`;
  const agentName = `E2E Tutor ${id}`;

  await test.step("sign up", async () => {
    await page.goto("/sign-up");
    await page.getByLabel("Name").fill("E2E User");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByLabel("Confirm Password").fill(password);
    await page.getByRole("button", { name: "Sign up", exact: true }).click();
    // Signing up usually signs you in, which skips past the sign-in page.
    await page.waitForURL(/\/(sign-in|meetings)/);
    if (page.url().includes("/sign-in")) {
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(password);
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await page.waitForURL(/\/meetings/);
    }
  });

  await test.step("create an agent", async () => {
    await page.goto("/agents?page=1");
    await page.getByRole("button", { name: "New Agent" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill(agentName);
    await dialog.getByLabel("Instructions").fill("Explain physics simply.");
    await dialog.getByRole("button", { name: "Create" }).click();
    await expect(dialog).toBeHidden();
    await page.reload();
    await expect(page.getByText(agentName).first()).toBeVisible();
  });

  await test.step("create a meeting", async () => {
    await page.goto("/meetings?page=1");
    await page.getByRole("button", { name: "New Meeting" }).click();
    await page.getByLabel("Name").fill(`E2E Lesson ${id}`);
    await page.getByRole("button", { name: "Select an Agent" }).click();
    await page.getByRole("option", { name: agentName }).click();
    await page.getByRole("button", { name: "Create", exact: true }).click();
    await expect(page.getByRole("link", { name: "Start Meeting" })).toBeVisible();
  });
});
