import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACCENT_CHANGE, accentPresets, getAccent, initAccent, parseAccent, setAccent } from './accent.js';
import { resetAppwand } from './runtime.js';
import { TEST_BRAND, setUpAppwand, tearDownAppwand } from './test-support.js';

describe('accent', () =>
{
    beforeEach(() => setUpAppwand());
    afterEach(() => tearDownAppwand());

    it('offers the presets the brand lists, and none when it lists none', () =>
    {
        expect(accentPresets().map((preset) => preset.id)).toEqual(['green', 'orange']);
        resetAppwand();
        const { accents: _accents, ...plain } = TEST_BRAND;
        setUpAppwand(plain);
        expect(accentPresets()).toEqual([]);
    });

    it('reads only a preset as an accent', () =>
    {
        expect(parseAccent('green', TEST_BRAND.accents ?? [])).toBe('green');
        expect(parseAccent('pink', TEST_BRAND.accents ?? [])).toBeNull();
        expect(parseAccent(null, TEST_BRAND.accents ?? [])).toBeNull();
    });

    it('shows and keeps a pick, and forgets it for the brand colour', () =>
    {
        setAccent('green');
        expect(document.documentElement.getAttribute('data-accent')).toBe('green');
        expect(localStorage.getItem('test-accent')).toBe('green');
        expect(getAccent()).toBe('green');
        setAccent(null);
        expect(document.documentElement.hasAttribute('data-accent')).toBe(false);
        expect(localStorage.getItem('test-accent')).toBeNull();
    });

    it('ignores an accent the brand does not list', () =>
    {
        setAccent('pink');
        expect(document.documentElement.hasAttribute('data-accent')).toBe(false);
        expect(getAccent()).toBeNull();
    });

    it('shows the stored accent at start-up', () =>
    {
        localStorage.setItem('test-accent', 'orange');
        initAccent();
        expect(document.documentElement.getAttribute('data-accent')).toBe('orange');
    });

    it('tells the window what changed', () =>
    {
        const heard: Array<string | null> = [];
        window.addEventListener(ACCENT_CHANGE, (event) => heard.push((event as CustomEvent<string | null>).detail));
        setAccent('orange');
        setAccent(null);
        expect(heard).toEqual(['orange', null]);
    });
});
