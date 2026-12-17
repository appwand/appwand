import type { AppBuild } from './dist/build-info.js';

/**
 * What the Vite plugin defines in an app: the build that runs. Add `"types": ["appwand/client"]` to the app's
 * tsconfig (or a `/// <reference types="appwand/client" />` line) to see it, and give it to `initAppwand`.
 */
declare global
{
    const __APP_BUILD__: AppBuild;
}
