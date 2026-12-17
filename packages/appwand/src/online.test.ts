import { afterEach, describe, expect, it, vi } from 'vitest';
import { isOnline, onOnlineChange } from './online.js';

describe('online', () =>
{
    afterEach(() => vi.restoreAllMocks());

    it('reads the browser', () =>
    {
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
        expect(isOnline()).toBe(false);
    });

    it('tells a listener when the connection goes and comes back, until stopped', () =>
    {
        const heard: boolean[] = [];
        const stop = onOnlineChange((online) => heard.push(online));
        window.dispatchEvent(new Event('offline'));
        window.dispatchEvent(new Event('online'));
        stop();
        window.dispatchEvent(new Event('offline'));
        expect(heard).toEqual([false, true]);
    });
});
