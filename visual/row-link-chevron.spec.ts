import { expect, test } from "@playwright/test";

test("a row link's chevron shows on row hover and keyboard focus without moving the row", async ({
  page
}) => {
  await page.goto("visual.html?page=row-link&theme=light");
  await expect(page.locator("[data-visual-loading]")).toHaveCount(0, { timeout: 30_000 });
  const row = page.locator('[data-example="row-link/default"] tbody tr').first();
  const link = row.locator("[data-row-link]");
  const chevron = row.locator("[data-row-link-chevron]");
  const box = () => chevron.evaluate((element) => element.getBoundingClientRect().toJSON());

  await expect(chevron).toHaveCSS("opacity", "0");
  const rest = await box();

  await row.hover();
  await expect(chevron).toHaveCSS("opacity", "1");
  expect(await box()).toEqual(rest);

  await page.mouse.move(0, 0);
  await expect(chevron).toHaveCSS("opacity", "0");
  await link.focus();
  await expect(chevron).toHaveCSS("opacity", "1");
});

test("a row button covers its row with the default cursor and shows its glyph on hover and focus", async ({
  page
}) => {
  await page.goto("visual.html?page=row-link&theme=light");
  await expect(page.locator("[data-visual-loading]")).toHaveCount(0, { timeout: 30_000 });
  const row = page.locator('[data-example="row-link/row-button"] tbody tr').first();
  const button = row.locator("[data-row-button]");
  const glyph = row.locator("[data-row-button-glyph]");
  if (await page.evaluate(() => matchMedia("(hover: none)").matches)) return;

  await expect(glyph).toHaveCSS("opacity", "0");
  await expect(row).toHaveCSS("cursor", "default");
  await row.hover({ position: { x: 300, y: 10 } });
  await expect(glyph).toHaveCSS("opacity", "1");
  const label = button.locator("span").first();
  await label.hover();
  await expect(label).toHaveCSS("text-decoration-line", "underline");
  await expect(label).toHaveCSS("cursor", "default");
  await page.mouse.move(0, 0);
  await button.focus();
  await expect(glyph).toHaveCSS("opacity", "1");
  await row.click({ position: { x: 300, y: 10 } });
  await expect(page.getByRole("dialog")).toBeVisible();
});
