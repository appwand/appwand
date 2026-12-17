import { readSetting, writeSetting } from './storage.js';

/** What the user picked. *System* follows the OS and is the default. */
export type ThemePreference = 'system' | 'light' | 'dark';

/** What is on screen: the value of `<html data-theme>`. */
export type Theme = 'light' | 'dark';

/** Fired on `window` whenever the theme on screen or the pick changes. */
export const THEME_CHANGE = 'appwand-theme-change';

/** The detail of {@link THEME_CHANGE}. */
export interface ThemeChange
{
    preference: ThemePreference;
    theme: Theme;
}

const SETTING = 'theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

/** Reads a stored value; anything but `dark` or `light` (nothing stored, a stale value) is *System*. */
export function parseThemePreference(stored: string | null | undefined): ThemePreference
{
    return stored === 'dark' || stored === 'light' ? stored : 'system';
}

/** The theme a pick shows, given whether the system prefers dark. */
export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): Theme
{
    if (preference === 'system') return systemPrefersDark ? 'dark' : 'light';
    return preference;
}

/** The user's pick: *System* when they haven't made one, or storage is unavailable. */
export function getThemePreference(): ThemePreference
{
    return parseThemePreference(readSetting(SETTING));
}

/** The theme the page is showing now. */
export function currentTheme(): Theme
{
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function applyTheme(preference: ThemePreference): void
{
    const theme = resolveTheme(preference, matchMedia(DARK_QUERY).matches);
    document.documentElement.setAttribute('data-theme', theme);
    // The browser tints its own bars with the page colour of the theme on screen: the <meta> carries both
    // (data-light, data-dark), as the plugin writes it, and theme-init.js picks the one before the first paint.
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const color = meta?.dataset[theme];
    if (color) meta?.setAttribute('content', color);
    window.dispatchEvent(new CustomEvent<ThemeChange>(THEME_CHANGE, { detail: { preference, theme } }));
}

/** Shows a pick and keeps it. *System* is kept as nothing, so the system decides again. */
export function setThemePreference(preference: ThemePreference): void
{
    writeSetting(SETTING, preference === 'system' ? null : preference);
    applyTheme(preference);
}

/** Switches to the theme not on screen and keeps it as the pick. Returns it. */
export function toggleTheme(): Theme
{
    const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
    setThemePreference(next);
    return next;
}

/**
 * Shows the user's pick, or the system's theme when they haven't picked, and then follows the system for as long as
 * the pick is *System*. Call it once, at start-up. The generated theme-init.js has already set the attribute before the
 * first paint, so this only makes the page's other state agree with it.
 */
export function initTheme(): void
{
    applyTheme(getThemePreference());
    matchMedia(DARK_QUERY).addEventListener('change', () =>
    {
        const preference = getThemePreference();
        if (preference === 'system') applyTheme(preference);
    });
}
