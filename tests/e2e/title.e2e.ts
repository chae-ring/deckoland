import { expect, test } from '@playwright/test';

test('tapping the title goes straight to naming my Decko, then into my own village; returning players skip it', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/?test&title');
  const title = page.locator('#title');
  await expect(title).toBeVisible();
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#arrival')).toBeHidden();
  await expect(page.locator('.hud')).toBeHidden();
  await expect(page.locator('#title-start')).toHaveCount(0);
  await expect(title).toBeFocused();
  await page.waitForTimeout(2600);
  await page.screenshot({ path: info.outputPath('title.png') });

  // Tapping anywhere starts; the snowy meadow stays behind the setup while the logo and house leave.
  await page.mouse.click(420, 200);
  await expect(title).toHaveClass(/setup-mode/);
  await expect(page.locator('#arrival-identity')).toBeVisible();
  // Only the Decko's name and colour are asked: no village name, land, shape or accessory, and nothing to go back to.
  await expect(page.locator('#world-title-field')).toBeHidden();
  await expect(page.locator('#arrival-avatars')).toBeHidden();
  await expect(page.locator('#arrival-color')).toBeVisible();
  await expect(page.locator('#arrival-back')).toBeHidden();
  await expect(page.locator('#arrival-name')).toBeFocused();
  await page.waitForTimeout(600);
  await page.screenshot({ path: info.outputPath('character.png') });
  await page.locator('#arrival-name').fill('새싹');
  await page.locator('#world-submit').click();
  await expect(page.locator('#arrival')).toBeHidden();
  await expect(title).toBeHidden();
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

test('Start resumes the verified account founder before using local worlds', async ({ page }) => {
  const id = 'a'.repeat(32);
  const joins: unknown[] = [];
  await page.route('**/api/account', async (route) => {
    await route.fulfill({
      json: {
        available: true,
        signedIn: true,
        worlds: [
          { id: 'b'.repeat(32), title: '이웃 마을', name: '새싹', founder: false },
          { id, title: '솔숲', name: '새싹', founder: true },
        ],
      },
    });
  });
  await page.routeWebSocket(`**/village?room=${id}`, (socket) => {
    socket.onMessage((message) => joins.push(JSON.parse(String(message))));
  });
  await page.goto('/?test&title');
  await page.getByRole('button', { name: '시작하기', exact: true }).click();
  await expect
    .poll(() => joins[0])
    .toMatchObject({
      type: 'join',
      room: id,
      name: '새싹',
      create: false,
      account: true,
      resume: true,
    });
  await expect(page.locator('#arrival-identity')).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('deckoland-worlds'))).toBeNull();
});

test('the title always offers the world and invitation list before first-time setup', async ({ page }) => {
  await page.route('**/api/account', (route) =>
    route.fulfill({ json: { available: true, signedIn: false, worlds: [] } }),
  );
  await page.goto('/?test&title');
  await expect(page.getByRole('button', { name: '시작하기', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '월드 목록', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#title')).toBeHidden();
  await expect(page.locator('#arrival-library')).toBeVisible();
  await expect(page.locator('#arrival-code')).toBeVisible();
  await expect(page.locator('#account-sign-in')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('deckoland-worlds'))).toBeNull();
});
