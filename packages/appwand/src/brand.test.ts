import { describe, expect, it } from 'vitest';
import { markUrlOf, stageName, worksOffline } from './brand.js';
import { TEST_BRAND } from './test-support.js';

describe('brand', () =>
{
    it('names the app on its stage', () =>
    {
        expect(stageName('Test', 'prod')).toBe('Test');
        expect(stageName('Test', 'pre')).toBe('Test (pre)');
        expect(stageName('Test', 'local')).toBe('Test (local)');
    });

    it('serves the mark from /mark.svg unless told otherwise', () =>
    {
        expect(markUrlOf(TEST_BRAND)).toBe('/mark.svg');
        expect(markUrlOf({ ...TEST_BRAND, markUrl: '/logo.svg' })).toBe('/logo.svg');
    });

    it('works offline unless the brand says no', () =>
    {
        expect(worksOffline(TEST_BRAND)).toBe(true);
        expect(worksOffline({ ...TEST_BRAND, offline: true })).toBe(true);
        expect(worksOffline({ ...TEST_BRAND, offline: false })).toBe(false);
    });
});
