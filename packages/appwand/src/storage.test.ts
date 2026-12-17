import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readSetting, storageKey, writeSetting } from './storage.js';
import { setUpAppwand, tearDownAppwand } from './test-support.js';

describe('storage', () =>
{
    beforeEach(() => setUpAppwand());
    afterEach(() =>
    {
        vi.restoreAllMocks();
        tearDownAppwand();
    });

    it('keeps a setting under the app prefix', () =>
    {
        expect(storageKey('theme')).toBe('test-theme');
        writeSetting('theme', 'dark');
        expect(localStorage.getItem('test-theme')).toBe('dark');
        expect(readSetting('theme')).toBe('dark');
    });

    it('forgets a setting given null', () =>
    {
        writeSetting('theme', 'dark');
        writeSetting('theme', null);
        expect(readSetting('theme')).toBeNull();
    });

    it('reads nothing and writes nothing where storage is blocked, without throwing', () =>
    {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() =>
        {
            throw new Error('blocked');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() =>
        {
            throw new Error('blocked');
        });
        expect(readSetting('theme')).toBeNull();
        expect(() => writeSetting('theme', 'dark')).not.toThrow();
    });
});
