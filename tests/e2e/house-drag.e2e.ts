import { expect, test } from '@playwright/test';

test('dragging the sitting Decko out of the app window sends it for a walk', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 640 });
  await page.goto('/?test&app');
  await page.waitForFunction(() => window.deckoTest);
  await page.evaluate(() => window.deckoTest.act('home'));
  await page.waitForTimeout(2500);
  await expect(page.getByRole('button', { name: '산책가기' })).toBeVisible();
  // A short drag only lifts the Decko; it settles back and nothing happens.
  await page.mouse.move(210, 440);
  await page.mouse.down();
  await page.mouse.move(220, 455, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('#note')).not.toContainText('산책');
  // Pulling it far enough starts the walk (the browser preview only says it needs the desktop app).
  await page.mouse.move(210, 440);
  await page.mouse.down();
  await page.mouse.move(150, 200, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('#note')).toContainText('산책은 데스크톱 앱에서 할 수 있어요');
});

test('settings can rename the Decko', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 640 });
  await page.goto('/?test&app');
  await page.waitForFunction(() => window.deckoTest);
  await page.evaluate(() => window.deckoTest.act('home'));
  await page.waitForTimeout(2500);
  await page.locator('#appSettingsButton').click();
  await page.locator('#appName').fill('몽글이');
  await page.getByRole('button', { name: '바꾸기' }).click();
  await expect(page.locator('#appRenameStatus')).toHaveText('이름을 바꿨어요.');
  await page.locator('#appSettingsClose').click();
  await page.locator('#appSettingsButton').click();
  await expect(page.locator('#appName')).toHaveValue('몽글이');
});
