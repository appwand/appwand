import type { AppBuild } from './build-info.js';
import type { Brand } from './brand.js';

let currentBrand: Brand | undefined;
let currentBuild: AppBuild | undefined;

/** Gives the modules the app's brand and build. `initAppwand` calls it. */
export function configureAppwand(brand: Brand, build: AppBuild): void
{
    currentBrand = brand;
    currentBuild = build;
}

/** The app's brand. Throws before `initAppwand` has run, since nothing can be named or kept without it. */
export function getBrand(): Brand
{
    if (!currentBrand) throw new Error('Appwand is not set up: call initAppwand({ brand, build }) at start-up.');
    return currentBrand;
}

/** The build that runs. */
export function getBuild(): AppBuild
{
    if (!currentBuild) throw new Error('Appwand is not set up: call initAppwand({ brand, build }) at start-up.');
    return currentBuild;
}

/** Forgets the brand and the build. For tests. */
export function resetAppwand(): void
{
    currentBrand = undefined;
    currentBuild = undefined;
}
