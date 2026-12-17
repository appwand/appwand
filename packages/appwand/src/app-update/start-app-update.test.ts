import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TEST_BRAND, setUpAppwand, tearDownAppwand } from './../test-support.js';
import { newBuildCheckFor, startAppUpdate } from './start-app-update.js';

describe('startAppUpdate', () =>
{
    beforeEach(() => vi.useFakeTimers());
    afterEach(() =>
    {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        tearDownAppwand();
    });

    it('picks the service worker for an app that works offline', () =>
    {
        setUpAppwand();
        expect(newBuildCheckFor().watch).toBeTypeOf('function');
    });

    it('picks the version file for an app that does not', async () =>
    {
        setUpAppwand({ ...TEST_BRAND, offline: false });
        expect(newBuildCheckFor().watch).toBeUndefined();
        const fetchFile = vi.fn(async () => ({ ok: true, json: async () => ({ builtAt: 'later' }) }));
        vi.stubGlobal('fetch', fetchFile);
        const onChange = vi.fn();
        const stop = await startAppUpdate({ onChange });
        await vi.advanceTimersByTimeAsync(0);
        expect(fetchFile).toHaveBeenCalledWith('/version.json', { cache: 'no-store' });
        expect(onChange).toHaveBeenCalledWith(true);
        stop();
    });
});
