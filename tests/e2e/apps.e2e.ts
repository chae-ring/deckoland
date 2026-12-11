import { expect, test } from '@playwright/test';

test('the bag button opens the app collection: storage, toolbox, camera, and build mode on its way', async ({
  page,
}) => {
  await page.setViewportSize({ width: 400, height: 640 });
  await page.goto('/?test&app');
  await page.waitForFunction(() => window.deckoTest);
  await page.evaluate(() => window.deckoTest.act('home'));
  await page.waitForTimeout(2000);
  await page.locator('#app-village').click();
  await page.locator('#bagButton').click();
  await expect(page.locator('#tileBuild')).toBeDisabled();
  await page.locator('#tileTools').click();
  await expect(page.locator('#toolList').getByText('도끼')).toBeVisible();
  await expect(page.locator('#toolList').getByText('벤치')).toHaveCount(0);
  await page.locator('#toolList').getByText('맨손').click();
  await expect(page.locator('#drawer')).not.toBeVisible();
  await page.locator('#bagButton').click();
  await page.locator('#tileBag').click();
  await expect(page.locator('#bagFish')).toBeAttached();
  await page.locator('#closeModal').click();
  await page.locator('#bagButton').click();
  const download = page.waitForEvent('download');
  await page.locator('#tileCamera').click();
  expect((await download).suggestedFilename()).toMatch(/^deckoland-.*\.png$/);
});
