import { vi } from 'vitest';
import type { AppBuild } from './build-info.js';
import type { Brand } from './brand.js';
import { configureAppwand, resetAppwand } from './runtime.js';

/** A brand for tests, with two accents. */
export const TEST_BRAND: Brand = {
    name: 'Test',
    shortName: 'Test',
    description: 'An app for tests.',
    storagePrefix: 'test',
    themeColors: { light: '#f5f8fb', dark: '#171a1f' },
    colors: { color: '#7376da', on: '#0d0e26', text: '#5a5dc9', textDark: '#8588e2' },
    accents: [
        { id: 'green', label: 'Green', color: '#2f9e6b', on: '#06180f', text: '#1e7a50', textDark: '#4fc08a' },
        { id: 'orange', label: 'Orange', color: '#e8710a', on: '#1d0c00', text: '#b45309', textDark: '#f59e4b' },
    ],
};

export const TEST_BUILD: AppBuild = { name: 'Test', version: '1.2.3', commit: 'abc1234', builtAt: '2026-12-16T10:00:00.000Z' };

/** Gives the modules a brand and a build, and forgets them after the test. */
export function setUpAppwand(brand: Brand = TEST_BRAND, build: AppBuild = TEST_BUILD): void
{
    configureAppwand(brand, build);
}

export function tearDownAppwand(): void
{
    resetAppwand();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-accent');
    document.head.innerHTML = '';
    document.body.innerHTML = '';
}

/** A controllable `matchMedia`: `setMatches(query, value)` changes a query's answer and tells whoever listens. */
export interface MediaStub
{
    setMatches(query: string, value: boolean): void;
}

export function stubMatchMedia(initial: Record<string, boolean> = {}): MediaStub
{
    const state = new Map<string, boolean>(Object.entries(initial));
    const lists = new Map<string, Set<(event: MediaQueryListEvent) => void>>();
    vi.stubGlobal('matchMedia', (query: string) =>
    {
        const listeners = lists.get(query) ?? new Set();
        lists.set(query, listeners);
        return {
            get matches() { return state.get(query) ?? false; },
            media: query,
            addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.add(listener),
            removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.delete(listener),
        };
    });
    return {
        setMatches(query, value)
        {
            state.set(query, value);
            for (const listener of lists.get(query) ?? []) listener({ matches: value, media: query } as MediaQueryListEvent);
        },
    };
}
