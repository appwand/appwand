import { initAccent } from './accent.js';
import type { AppBuild } from './build-info.js';
import type { Brand } from './brand.js';
import { fitViewport } from './fit-viewport.js';
import { configureAppwand } from './runtime.js';
import { initTheme } from './theme.js';

/** What `initAppwand` is given. */
export interface InitAppwandOptions
{
    /** The app's brand file. */
    brand: Brand;
    /** The build that runs: what the plugin defines as `__APP_BUILD__`. */
    build: AppBuild;
}

/**
 * Sets the shell up: gives the components the app's brand and build, shows the user's theme and accent and follows the
 * system's theme, and keeps the page on the screen on an iPhone's home screen. Call it once, first thing at start-up,
 * before any component renders.
 */
export function initAppwand(options: InitAppwandOptions): void
{
    configureAppwand(options.brand, options.build);
    initTheme();
    initAccent();
    fitViewport();
}
