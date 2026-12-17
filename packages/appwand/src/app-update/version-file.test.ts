import { describe, expect, it, vi } from 'vitest';
import { TEST_BUILD } from '../test-support.js';
import { builtAtOf, isNewBuildOut, versionFileCheck, versionFileOf } from './version-file.js';

function answer(body: unknown, ok = true): typeof fetch
{
    return vi.fn(async () => ({ ok, json: async () => body })) as unknown as typeof fetch;
}

describe('version file', () =>
{
    it('holds only what tells builds apart', () =>
    {
        expect(JSON.parse(versionFileOf(TEST_BUILD))).toEqual({ builtAt: TEST_BUILD.builtAt });
    });

    it('reads a build time out of a version file, and nothing out of anything else', () =>
    {
        expect(builtAtOf({ builtAt: 'x' })).toBe('x');
        expect(builtAtOf({ builtAt: '' })).toBeUndefined();
        expect(builtAtOf({ builtAt: 3 })).toBeUndefined();
        expect(builtAtOf(null)).toBeUndefined();
        expect(builtAtOf('x')).toBeUndefined();
    });

    it('finds a new build when the live file names another one', async () =>
    {
        expect(await isNewBuildOut('2026-12-16T10:00:00.000Z', '/', answer({ builtAt: '2026-12-17T10:00:00.000Z' }))).toBe(true);
    });

    it('finds none when the live file names this build', async () =>
    {
        expect(await isNewBuildOut('2026-12-16T10:00:00.000Z', '/', answer({ builtAt: '2026-12-16T10:00:00.000Z' }))).toBe(false);
    });

    it('finds none when it cannot be told: no file, no JSON, no connection', async () =>
    {
        expect(await isNewBuildOut('a', '/', answer({}, false))).toBe(false);
        expect(await isNewBuildOut('a', '/', answer({ other: 1 }))).toBe(false);
        expect(await isNewBuildOut('a', '/', vi.fn(async () =>
        {
            throw new Error('offline');
        }) as unknown as typeof fetch)).toBe(false);
    });

    it('asks past every cache, at the base of the app', async () =>
    {
        const fetchFile = answer({ builtAt: 'a' });
        await isNewBuildOut('a', '/app/', fetchFile);
        expect(fetchFile).toHaveBeenCalledWith('/app/version.json', { cache: 'no-store' });
    });

    it('reloads the page to take the new build', async () =>
    {
        const reload = vi.fn();
        await versionFileCheck(TEST_BUILD, { reload }).takeNewBuild();
        expect(reload).toHaveBeenCalledOnce();
    });
});
