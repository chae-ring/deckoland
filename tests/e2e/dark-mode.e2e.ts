import { expect, test } from '@playwright/test';

test('the app window settings tab switches night mode and remembers it', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 640 });
  await page.goto('/?test&app');
  await page.waitForFunction(() => window.deckoTest);
  await expect(page.locator('#appSettings')).toBeHidden();
  await page.evaluate(() => window.deckoTest.act('home'));
  await expect(page.locator('#appSettingsButton')).toBeVisible();
  await page.click('#appSettingsButton');
  await expect(page.locator('#appSettingsPanel')).toBeVisible();
  // Update history is a plain list; checking for updates only exists in the packaged app.
  await page.click('#tab-update');
  await expect(page.locator('#changelog li').first()).toContainText('v1.0.2');
  await expect(page.locator('#updateTools')).toBeHidden();
  await page.click('#tab-general');
  await page.locator('#darkMode').check();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('the skill tree sits left of the settings and opens a centred list', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 640 });
  await page.goto('/?test&app');
  await page.waitForFunction(() => window.deckoTest);
  await page.evaluate(() => window.deckoTest.act('home'));
  await expect(page.locator('#skillButton')).toBeVisible();
  const skill = (await page.locator('#skillButton').boundingBox())!;
  const gear = (await page.locator('#appSettingsButton').boundingBox())!;
  expect(skill.x + skill.width).toBeLessThanOrEqual(gear.x);
  await page.click('#skillButton');
  await expect(page.locator('#skillPanel')).toBeVisible();
  await expect(page.locator('#skillPanel')).toContainText('코인 더 빨리 쌓기');
  await page.keyboard.press('Escape');
  await expect(page.locator('#skillPanel')).toBeHidden();
});
