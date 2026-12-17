import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHECK_EVERY_MS, connectAppUpdate } from './connect-app-update.js';
import type { NewBuildCheck } from './new-build-check.js';

function check(answers: boolean[]): NewBuildCheck & { asked: () => number }
{
    let asked = 0;
    return {
        isNewBuildOut: async () => answers[Math.min(asked++, answers.length - 1)] ?? false,
        takeNewBuild: async () => undefined,
        asked: () => asked,
    };
}

async function settle(): Promise<void>
{
    await vi.advanceTimersByTimeAsync(0);
}

describe('connectAppUpdate', () =>
{
    beforeEach(() => vi.useFakeTimers());
    afterEach(() =>
    {
        vi.useRealTimers();
        history.replaceState(null, '', '#');
    });

    it('asks once at the start and says so when a new build is out', async () =>
    {
        const onChange = vi.fn();
        const stop = connectAppUpdate({ check: check([true]), onChange });
        await settle();
        expect(onChange).toHaveBeenCalledWith(true);
        stop();
    });

    it('asks again when the app comes to the front, and every 30 minutes', async () =>
    {
        const asking = check([false]);
        const stop = connectAppUpdate({ check: asking, onChange: vi.fn() });
        await settle();
        expect(asking.asked()).toBe(1);
        window.dispatchEvent(new Event('focus'));
        await settle();
        expect(asking.asked()).toBe(2);
        await vi.advanceTimersByTimeAsync(CHECK_EVERY_MS);
        expect(asking.asked()).toBe(3);
        stop();
    });

    it('asks when Settings opens, and not for other routes', async () =>
    {
        const asking = check([false]);
        const stop = connectAppUpdate({ check: asking, onChange: vi.fn(), settingsHash: '#/settings' });
        await settle();
        history.replaceState(null, '', '#/notes');
        window.dispatchEvent(new HashChangeEvent('hashchange'));
        await settle();
        expect(asking.asked()).toBe(1);
        history.replaceState(null, '', '#/settings');
        window.dispatchEvent(new HashChangeEvent('hashchange'));
        await settle();
        expect(asking.asked()).toBe(2);
        stop();
    });

    it('stops asking once a build is found, and says so only once', async () =>
    {
        const asking = check([true]);
        const onChange = vi.fn();
        connectAppUpdate({ check: asking, onChange });
        await settle();
        window.dispatchEvent(new Event('focus'));
        await vi.advanceTimersByTimeAsync(CHECK_EVERY_MS);
        expect(asking.asked()).toBe(1);
        expect(onChange).toHaveBeenCalledOnce();
    });

    it('takes a build the check turns up by itself as found', async () =>
    {
        let found: () => void = () => undefined;
        const watching: NewBuildCheck = { ...check([false]), watch: (callback) =>
        {
            found = callback;
            return () => undefined;
        } };
        const onChange = vi.fn();
        const stop = connectAppUpdate({ check: watching, onChange });
        await settle();
        found();
        expect(onChange).toHaveBeenCalledWith(true);
        stop();
    });

    it('does not ask while a check is still out', async () =>
    {
        let resolve: (value: boolean) => void = () => undefined;
        let asked = 0;
        const slow: NewBuildCheck = {
            isNewBuildOut: () =>
            {
                asked++;
                return new Promise<boolean>((done) =>
                {
                    resolve = done;
                });
            },
            takeNewBuild: async () => undefined,
        };
        const stop = connectAppUpdate({ check: slow, onChange: vi.fn() });
        window.dispatchEvent(new Event('focus'));
        await settle();
        expect(asked).toBe(1);
        resolve(false);
        stop();
    });
});
