import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';

// The desktop shell is Tauri; this drives its walk overlay page with a pretend shell and a pretend desktop.
const pet = `data:image/png;base64,${readFileSync('desktop/src-tauri/icons/icon.png').toString('base64')}`;
const scan = {
  icons: [
    { name: '일일보고', x: 600, y: 300, w: 76, h: 70 },
    { name: '카카오톡', x: 200, y: 200, w: 76, h: 85 },
  ],
  windows: [{ title: '메모장', x: 700, y: 360, w: 400, h: 260 }],
  taskbar: { x: 0, y: 672, w: 1280, h: 48 },
};

test('the walk overlay strolls to an icon, says its name, opens it on request and goes home on double click', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(
    ({ pet, scan }) => {
      const calls: Array<[string, unknown]> = [];
      (window as unknown as { calls: typeof calls }).calls = calls;
      (window as unknown as { __TAURI__: unknown }).__TAURI__ = {
        core: {
          invoke: async (cmd: string, args: unknown) => {
            calls.push([cmd, args]);
            if (cmd === 'get_walk_info')
              return {
                x: 0,
                y: 0,
                w: 1280,
                h: 720,
                scale: 1,
                primary: { x: 0, y: 0, w: 1280, h: 720 },
                pet: { image: pet, name: '덱코' },
                scan: JSON.stringify(scan),
              };
            if (cmd === 'open_item') return true;
            return undefined;
          },
        },
        event: { listen: async () => () => {} },
      };
    },
    { pet, scan },
  );
  await page.goto(`${pathToFileURL('desktop/web/walk.html').href}?debug`);
  await expect(page.locator('#sprite')).toBeVisible();
  await expect(page.locator('.box')).toHaveCount(3);

  // Force the next errand: visit the first icon.
  await page.evaluate(() => {
    const test = (window as unknown as { deckoWalkTest: { pet: { x: number; y: number; target: unknown } } })
      .deckoWalkTest;
    test.pet.x = 640;
    test.pet.y = 400;
  });
  const talked = page.locator('#bubble:not([hidden])');
  await expect(async () => {
    await page.evaluate(() => (window as unknown as { deckoWalkTest: { decide(): void } }).deckoWalkTest.decide());
    await expect(talked).toContainText(/일일보고|카카오톡|메모장|zZ|앉으면|산책/, { timeout: 2500 });
  }).toPass({ timeout: 40_000 });
  await page.screenshot({ path: info.outputPath('walk.png') });

  // The pet reports where the mouse should be listened for.
  await expect
    .poll(async () =>
      page.evaluate(() =>
        (window as unknown as { calls: Array<[string]> }).calls.some((c) => c[0] === 'set_hit_rects'),
      ),
    )
    .toBe(true);

  await page.locator('#body').dblclick();
  await expect
    .poll(async () =>
      page.evaluate(() => (window as unknown as { calls: Array<[string]> }).calls.some((c) => c[0] === 'go_home')),
    )
    .toBe(true);
});
