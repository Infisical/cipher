import { expect, test } from "@playwright/test";

test("confirmText input clears and disables action on reopen after cancel and confirm", async ({
  page
}, info) => {
  test.skip(info.project.name !== "desktop");

  await page.goto("visual.html?page=alert-dialog&theme=light");
  await expect(page.locator("[data-visual-loading]")).toHaveCount(0, { timeout: 30_000 });

  const trigger = page.locator("main").getByRole("button", { name: "Delete project" });
  const dialog = page.getByRole("alertdialog");
  const input = dialog.locator('[data-slot="alert-dialog-confirm"] input');
  const cancel = dialog.locator('[data-slot="alert-dialog-cancel"]');
  const action = dialog.locator('[data-slot="alert-dialog-action"]');

  // First open: empty, focused, action disabled
  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await expect(action).toHaveAttribute("aria-disabled", "true");

  // Type confirmation text -> action enables
  await input.fill("payments-api");
  await expect(action).not.toHaveAttribute("aria-disabled", "true");

  // Close via Cancel and reopen -> must be cleared, focused, and action disabled
  await cancel.click();
  await expect(dialog).toBeHidden();

  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await expect(action).toHaveAttribute("aria-disabled", "true");

  // Type confirmation text, confirm via Action (closes via open={false} after timer), and reopen
  await input.fill("payments-api");
  await expect(action).not.toHaveAttribute("aria-disabled", "true");
  await action.click();
  await expect(dialog).toBeHidden({ timeout: 5_000 });

  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await expect(action).toHaveAttribute("aria-disabled", "true");
});
