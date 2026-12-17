import { defineConfig } from '@playwright/test';

const PORT = 4175;

/**
 * The browser check: the starter, built and served as a user gets it, at a phone width and a desktop width, in both
 * themes. `PLAYWRIGHT_CHANNEL=chrome` runs it in the installed Chrome; without it Playwright's own Chromium runs, which
 * `npx playwright install chromium` fetches once.
 */
export default defineConfig({
    testDir: 'e2e',
    workers: 1,
    reporter: 'list',
    use: {
        baseURL: `http://localhost:${PORT}`,
        channel: process.env['PLAYWRIGHT_CHANNEL'],
    },
    webServer: {
        command: 'node e2e/server.mjs',
        url: `http://localhost:${PORT}/`,
        timeout: 180_000,
        reuseExistingServer: false,
    },
    projects: [
        { name: 'phone', use: { viewport: { width: 375, height: 800 }, hasTouch: true } },
        { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    ],
});
