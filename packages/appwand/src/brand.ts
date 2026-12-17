/**
 * What an app is, in one object: its names, its colours, its theme colours, its storage prefix and whether it works
 * offline. The app keeps it in a plain file with no imports (`src/brand.ts`), so the Vite config can read it as well
 * as the app. The plugin writes the HTML, the manifest and the brand stylesheet from it, and `initAppwand` hands it
 * to the components, so the name and the colours are set once.
 */
export interface Brand
{
    /** The app's name: the title, the manifest's `name`, the Settings About and the frame's header. */
    name: string;
    /** The name on a home screen, where there is little room. */
    shortName: string;
    /** One sentence for the `description` meta and the manifest. */
    description: string;
    /** Prefixes what the app keeps in localStorage (`<prefix>-theme`, `<prefix>-accent`). */
    storagePrefix: string;
    /** Where the mark is served from. Defaults to `/mark.svg`. */
    markUrl?: string;
    /**
     * The colour of the page in each theme. The browser tints its own bars with it (`theme-color`), and the manifest
     * takes the light one as the splash colour.
     */
    themeColors: ThemeColors;
    /** The brand colour roles. */
    colors: BrandColors;
    /** Colours a user may pick instead of the brand colour, in Settings. None by default, and then Settings has no swatches. */
    accents?: AccentPreset[];
    /**
     * Whether the app works offline: a service worker that holds the app's own files. On by default. Off, the app
     * still tells the user when the connection is gone (the offline notice), and finds a new build by a version file.
     */
    offline?: boolean;
}

/** The colour of the page in each theme. */
export interface ThemeColors
{
    light: string;
    dark: string;
}

/**
 * The three brand colour roles. A colour that is seen, such as a mark, a ring or a fill, is held to 3:1 against the
 * page; text in the brand colour needs 4.5:1, which is why `text` is a step darker in light and `textDark` a step
 * lighter in dark.
 */
export interface BrandColors
{
    /** The brand colour: fills, rings, the mark. */
    color: string;
    /** The label on a fill of the brand colour. */
    on: string;
    /** Small text in the brand colour, on the light page. */
    text: string;
    /** Small text in the brand colour, on the dark page. */
    textDark: string;
}

/** A colour a user may pick instead of the brand colour: the same roles under an id and a name. */
export interface AccentPreset extends BrandColors
{
    /** What is stored, and the value of `data-accent` on `<html>`. */
    id: string;
    /** What the swatch is read as. */
    label: string;
}

/** Where a build runs: the app itself, its pre-release site, or a local copy. */
export type Stage = 'prod' | 'pre' | 'local';

const STAGE_SUFFIX: Record<Stage, string> = { prod: '', pre: ' (pre)', local: ' (local)' };

/** The app's name on its stage, such as `Starter (pre)`, so a pre-release or local copy is never taken for the app itself. */
export function stageName(name: string, stage: Stage): string
{
    return `${name}${STAGE_SUFFIX[stage]}`;
}

/** The path the mark is served from. */
export function markUrlOf(brand: Brand): string
{
    return brand.markUrl ?? '/mark.svg';
}

/** Whether the app works offline: yes unless it says no. */
export function worksOffline(brand: Brand): boolean
{
    return brand.offline !== false;
}
