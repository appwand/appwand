import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_CHANGE, currentTheme, getThemePreference, initTheme, parseThemePreference, resolveTheme, setThemePreference, toggleTheme } from './theme.js';
import type { ThemeChange } from './theme.js';
import { setUpAppwand, stubMatchMedia, tearDownAppwand } from './test-support.js';
import type { MediaStub } from './test-support.js';

const DARK = '(prefers-color-scheme: dark)';

describe('theme', () =>
{
    let media: MediaStub;

    beforeEach(() =>
    {
        setUpAppwand();
        media = stubMatchMedia();
    });

    afterEach(() =>
    {
        tearDownAppwand();
        vi.unstubAllGlobals();
    });

    it('reads only light and dark as a pick, anything else as the system', () =>
    {
        expect(parseThemePreference('dark')).toBe('dark');
        expect(parseThemePreference('light')).toBe('light');
        expect(parseThemePreference('sepia')).toBe('system');
        expect(parseThemePreference(null)).toBe('system');
    });

    it('resolves the system to what the system prefers, and a pick to itself', () =>
    {
        expect(resolveTheme('system', true)).toBe('dark');
        expect(resolveTheme('system', false)).toBe('light');
        expect(resolveTheme('light', true)).toBe('light');
        expect(resolveTheme('dark', false)).toBe('dark');
    });

    it('follows the system until the user picks', () =>
    {
        media.setMatches(DARK, true);
        initTheme();
        expect(currentTheme()).toBe('dark');
        media.setMatches(DARK, false);
        expect(currentTheme()).toBe('light');
        setThemePreference('dark');
        media.setMatches(DARK, false);
        expect(currentTheme()).toBe('dark');
    });

    it('keeps a pick under the app prefix, and forgets it for the system', () =>
    {
        setThemePreference('dark');
        expect(localStorage.getItem('test-theme')).toBe('dark');
        expect(getThemePreference()).toBe('dark');
        setThemePreference('system');
        expect(localStorage.getItem('test-theme')).toBeNull();
        expect(getThemePreference()).toBe('system');
    });

    it('toggles to the theme not on screen and keeps it', () =>
    {
        initTheme();
        expect(toggleTheme()).toBe('dark');
        expect(currentTheme()).toBe('dark');
        expect(toggleTheme()).toBe('light');
        expect(localStorage.getItem('test-theme')).toBe('light');
    });

    it('tints the browser bar with the colour of the theme on screen', () =>
    {
        document.head.innerHTML = '<meta name="theme-color" content="#f5f8fb" data-dark="#171a1f" data-light="#f5f8fb">';
        setThemePreference('dark');
        expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#171a1f');
        setThemePreference('light');
        expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#f5f8fb');
    });

    it('tells the window what changed', () =>
    {
        const heard: ThemeChange[] = [];
        window.addEventListener(THEME_CHANGE, (event) => heard.push((event as CustomEvent<ThemeChange>).detail));
        setThemePreference('dark');
        expect(heard.at(-1)).toEqual({ preference: 'dark', theme: 'dark' });
    });

    it('goes on with the system when storage is blocked', () =>
    {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() =>
        {
            throw new Error('blocked');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() =>
        {
            throw new Error('blocked');
        });
        expect(getThemePreference()).toBe('system');
        setThemePreference('dark');
        expect(currentTheme()).toBe('dark');
        vi.restoreAllMocks();
    });
});
