import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const SHOTS = fileURLToPath(new URL('../.e2e/shots', import.meta.url));

test.beforeEach(async ({ request }, testInfo) =>
{
    // One width is enough for the update flow: it is the same on both.
    test.skip(testInfo.project.name !== 'desktop', 'The update flow is the same at both widths.');
    await request.post('/__reset');
});

test('holds the app for offline use once the worker is in charge, with no update dot on the first visit', async ({ page, context }) =>
{
    await page.goto('/');
    await expect(page.locator('appwand-frame')).toBeVisible();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await expect(page.locator('appwand-frame .dot')).toHaveCount(0);

    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('appwand-frame')).toBeVisible();
    await expect(page.locator('appwand-frame appwand-offline-notice .notice')).toBeVisible();
    await expect(page.locator('starter-home h1')).toHaveText('Welcome');
});

test('finds a new deploy, shows the dot and Update, and moves to it only when told', async ({ page, request }) =>
{
    await page.goto('/');
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await expect(page.locator('appwand-frame .dot')).toHaveCount(0);

    // Deploy while the app is open, then bring the app to the front.
    await request.post('/__swap');
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page.locator('appwand-frame .dot')).toHaveCount(1, { timeout: 20_000 });
    await expect(page.locator('appwand-frame a[aria-label="Settings, a new version is available"]')).toBeVisible();

    // The app never reloads by itself.
    await expect(page.locator('starter-home h1')).toHaveText('Welcome');

    await page.locator('appwand-frame a[aria-label^="Settings"]').click();
    const settings = page.locator('appwand-settings');
    await expect(settings).toContainText('New version available');
    await expect(settings).toContainText('Starter');
    await expect(settings).not.toContainText('Starter (pre)');
    await page.screenshot({ path: `${SHOTS}/desktop-settings-new-build.png` });

    await Promise.all([page.waitForNavigation(), settings.locator('.update').click()]);
    await page.waitForFunction(() => location.hash === '#/settings');
    await expect(page.locator('appwand-settings')).toContainText('Starter (pre)');
    await expect(page.locator('appwand-frame .dot')).toHaveCount(0);
    await expect(page.locator('appwand-settings')).not.toContainText('New version available');
});
