import { afterEach, describe, expect, it } from 'vitest';
import { configureAppwand, getBrand, getBuild, resetAppwand } from './runtime.js';
import { TEST_BRAND, TEST_BUILD } from './test-support.js';

describe('runtime', () =>
{
    afterEach(() => resetAppwand());

    it('says what is missing before the shell is set up', () =>
    {
        expect(() => getBrand()).toThrow(/initAppwand/);
        expect(() => getBuild()).toThrow(/initAppwand/);
    });

    it('hands out the brand and the build it was given', () =>
    {
        configureAppwand(TEST_BRAND, TEST_BUILD);
        expect(getBrand()).toBe(TEST_BRAND);
        expect(getBuild()).toBe(TEST_BUILD);
    });
});
