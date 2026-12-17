import type { Brand } from '../brand.js';

/** One icon of the web app manifest. */
export interface ManifestIcon
{
    src: string;
    sizes: string;
    type: string;
    purpose: 'any' | 'maskable';
}

/** The parts of the web app manifest the shell sets (https://developer.mozilla.org/docs/Web/Manifest). */
export interface WebManifest
{
    id: string;
    name: string;
    short_name: string;
    description: string;
    start_url: string;
    scope: string;
    display: 'standalone';
    background_color: string;
    theme_color: string;
    icons: ManifestIcon[];
}

/** The names of the icon files the icon script writes into `public/icons/`. */
export const ICON_FILES = {
    any192: 'icon-192.png',
    any512: 'icon-512.png',
    maskable512: 'icon-maskable-512.png',
    apple180: 'apple-touch-icon.png',
} as const;

/** The names the app shows on its stage: `name` and `shortName` are the brand's, with the stage's suffix. */
export interface StagedNames
{
    name: string;
    shortName: string;
}

/**
 * The manifest that makes the app installable: standalone, opening at `base`. The icons are the ones the icon script
 * builds from the mark. The maskable one has its art inside the central circle that every launcher's mask keeps, so
 * none of it is cut off.
 */
export function buildWebManifest(brand: Brand, names: StagedNames, base = '/'): WebManifest
{
    return {
        id: base,
        name: names.name,
        short_name: names.shortName,
        description: brand.description,
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: brand.themeColors.light,
        theme_color: brand.themeColors.light,
        icons: [
            { src: `${base}icons/${ICON_FILES.any192}`, sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: `${base}icons/${ICON_FILES.any512}`, sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: `${base}icons/${ICON_FILES.maskable512}`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
    };
}
