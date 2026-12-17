import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/** Where the pictures go, to read: the starter's `.e2e/shots`, whatever folder the check runs from. */
const SHOTS = fileURLToPath(new URL('../.e2e/shots', import.meta.url));

async function openApp(page: Page, hash = '#/home'): Promise<void>
{
    await page.goto(`/${hash}`);
    await expect(page.locator('appwand-frame')).toBeVisible();
}

for (const scheme of ['light', 'dark'] as const)
{
    test.describe(`in the ${scheme} theme`, () =>
    {
        test.use({ colorScheme: scheme });

        test('follows the system theme until a pick is made, and paints the page with it', async ({ page }, testInfo) =>
        {
            await openApp(page);
            await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
            const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
            expect(background).toBe(scheme === 'dark' ? 'rgb(23, 26, 31)' : 'rgb(245, 248, 251)');
            await page.screenshot({ path: `${SHOTS}/${testInfo.project.name}-${scheme}-home.png` });
        });

        test('tints the browser bar with the theme', async ({ page }) =>
        {
            await openApp(page);
            await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', scheme === 'dark' ? '#171a1f' : '#f5f8fb');
        });
    });
}

test('lays out the rail on a desktop and the bar of tabs on a phone', async ({ page }, testInfo) =>
{
    await openApp(page);
    const compact = testInfo.project.name === 'phone';
    await expect(page.locator('appwand-frame .rail')).toHaveCount(compact ? 0 : 1);
    await expect(page.locator('appwand-frame .tabs')).toHaveCount(compact ? 1 : 0);
    await expect(page.locator('appwand-frame .bar')).toHaveCount(compact ? 0 : 1);
    await expect(page.locator('appwand-frame .cbar')).toHaveCount(compact ? 1 : 0);
});

test('puts the brand at the top left and Settings at the top right of the header', async ({ page }, testInfo) =>
{
    await openApp(page);
    const viewport = page.viewportSize();
    const header = page.locator(testInfo.project.name === 'phone' ? 'appwand-frame .cbar' : 'appwand-frame .bar');
    const headerBox = await header.boundingBox();
    const markBox = await page.locator(testInfo.project.name === 'phone' ? 'appwand-frame .cbar img.mark' : 'appwand-frame appwand-logo img').boundingBox();
    const settingsBox = await page.locator('appwand-frame a[aria-label^="Settings"]').boundingBox();
    expect(headerBox?.y).toBe(0);
    expect(markBox?.x).toBeLessThan(40);
    expect(markBox?.y).toBeLessThan(40);
    expect((settingsBox?.x ?? 0) + (settingsBox?.width ?? 0)).toBeGreaterThan((viewport?.width ?? 0) - 40);
});

test('never scrolls the page: the section scrolls inside the frame, and the header stays', async ({ page }) =>
{
    await openApp(page, '#/list');
    const settingsLink = page.locator('appwand-frame a[aria-label^="Settings"]');
    const headerBefore = await settingsLink.boundingBox();
    const contentScroll = (): Promise<number> => page.evaluate(() =>
    {
        const frame = document.querySelector('starter-app')?.shadowRoot?.querySelector('appwand-frame');
        return (frame?.shadowRoot?.querySelector('.content') as HTMLElement).scrollTop;
    });

    await page.mouse.move(200, 400);
    await page.mouse.wheel(0, 600);
    await expect.poll(contentScroll).toBeGreaterThan(0);

    // Nothing moves the page itself, and nothing sticks out of it.
    await page.evaluate(() => window.scrollTo(0, 500));
    const state = await page.evaluate(() => ({
        pageScroll: window.scrollY,
        pageOverflows: document.documentElement.scrollHeight > document.documentElement.clientHeight,
        sidewaysOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    }));
    expect(state).toEqual({ pageScroll: 0, pageOverflows: false, sidewaysOverflow: false });
    expect(await settingsLink.boundingBox()).toEqual(headerBefore);
});

test('moves between the sections, an item and back', async ({ page }, testInfo) =>
{
    const compact = testInfo.project.name === 'phone';
    await openApp(page);
    await page.locator(compact ? 'appwand-frame .tab' : 'appwand-frame .rail-item', { hasText: 'List' }).click();
    await expect(page).toHaveURL(/#\/list$/);
    await expect(page.locator('starter-list')).toBeVisible();
    await page.locator('starter-list').getByRole('link', { name: 'Item 3', exact: true }).click();
    await expect(page).toHaveURL(/#\/list\/3$/);
    await expect(page.locator('starter-item h1')).toHaveText('Item 3');
    if (compact)
    {
        await expect(page.locator('appwand-frame .cbar h1')).toHaveText('Item 3');
        await expect(page.locator('appwand-frame .cbar img.mark')).toHaveCount(0);
        await page.locator('appwand-frame a[aria-label="Back to the list"]').click();
        await expect(page).toHaveURL(/#\/list$/);
    }
    await expect(page.locator('appwand-frame [aria-current="page"]').first()).toContainText('List');
});

test('opens Settings as a page: About, the theme, and a pick that outlasts a reload', async ({ page }, testInfo) =>
{
    await openApp(page);
    await page.locator('appwand-frame a[aria-label^="Settings"]').click();
    await expect(page).toHaveURL(/#\/settings$/);
    const settings = page.locator('appwand-settings');
    await expect(settings).toContainText('Starter');
    await expect(settings).toContainText(/0\.0\.1 · \w+/);
    await expect(settings.getByText('Following the system')).toBeVisible();
    await expect(page.locator('appwand-settings .swatch')).toHaveCount(0);

    const before = await page.locator('html').getAttribute('data-theme');
    await settings.locator('appwand-theme-toggle button').click();
    const after = before === 'dark' ? 'light' : 'dark';
    await expect(page.locator('html')).toHaveAttribute('data-theme', after);
    await expect(settings).toContainText(after === 'dark' ? 'Dark' : 'Light');
    await page.screenshot({ path: `${SHOTS}/${testInfo.project.name}-settings-${after}.png` });

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', after);

    await page.locator('appwand-settings button', { hasText: "Use the system's" }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', before ?? 'light');
    await expect(page.locator('appwand-settings').getByText('Following the system')).toBeVisible();
});

test('says so when the connection goes, and when it is back', async ({ page, context }) =>
{
    await openApp(page);
    const notice = page.locator('appwand-frame appwand-offline-notice .notice');
    await expect(notice).toHaveCount(0);
    await context.setOffline(true);
    await expect(notice).toContainText('You are offline. Pages you have opened still work.');
    await context.setOffline(false);
    await expect(notice).toHaveCount(0);
});

test('installs: a manifest, icons and a theme-color on the page', async ({ page, request }) =>
{
    await openApp(page);
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');
    const manifest = await (await request.get('/manifest.webmanifest')).json();
    expect(manifest).toMatchObject({ name: 'Starter', display: 'standalone', start_url: '/', scope: '/' });
    for (const icon of manifest.icons) expect((await request.get(icon.src)).status()).toBe(200);
    expect((await request.get('/icons/apple-touch-icon.png')).status()).toBe(200);
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/icons/apple-touch-icon.png');
    await expect(page).toHaveTitle('Starter');
});
