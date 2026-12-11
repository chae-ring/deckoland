import { expect, test } from '@playwright/test';

test('the title screen starts the game straight in my own village, and returning players land in the same one', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/?test&title');
  const title = page.locator('#title');
  await expect(title).toBeVisible();
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#arrival')).toBeHidden();
  await expect(page.locator('.hud')).toBeHidden();
  await expect(page.locator('#title-start')).toBeFocused();
  await page.waitForTimeout(2600);
  await page.screenshot({ path: info.outputPath('title.png') });

  await page.keyboard.press('Enter');
  await expect(title).toBeHidden();
  // First time here: name the village before walking in, with nothing to go back to.
  await expect(page.locator('#arrival-identity')).toBeVisible();
  await expect(page.locator('#arrival-back')).toBeHidden();
  await expect(page.locator('#world-name')).toBeFocused();
  await expect(page.locator('#wizard-steps')).toContainText('1 / 3');
  await page.locator('#world-name').fill('포근한 마을');
  await page.locator('#wizard-next').click();
  await expect(page.locator('#wizard-steps')).toContainText('2 / 3');
  await expect(page.locator('#arrival-terrains input')).toHaveCount(6);
  await expect(page.locator('#arrival-terrains input').first()).toBeChecked();
  await page.locator('#arrival-terrains label').nth(3).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: info.outputPath('terrain.png') });
  await page.locator('#wizard-next').click();
  await expect(page.locator('#wizard-steps')).toContainText('3 / 3');
  await expect(page.locator('#arrival-avatars input')).toHaveCount(4);
  await page.screenshot({ path: info.outputPath('character.png') });
  await page.locator('#arrival-name').fill('새싹');
  await page.locator('#world-submit').click();
  await expect(page.locator('#arrival')).toBeHidden();
  await expect(page.locator('.hud')).toBeVisible();
  await expect(page.locator('#field canvas')).toBeFocused();
  const saved = await page.evaluate(() => localStorage.getItem('deckoland-worlds'));
  expect(JSON.parse(saved ?? 'null')).toBeTruthy();

  // Reloading goes into the saved village instead of making another one.
  await page.reload();
  await page.locator('#title').click();
  await expect(page.locator('.hud')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('deckoland-worlds'))).toBe(saved);
});
