import { VERSION_FILE } from '../build-info.js';
import type { AppBuild } from '../build-info.js';
import type { NewBuildCheck } from './new-build-check.js';

/** The file's text for `build`: only what tells builds apart. */
export function versionFileOf(build: Pick<AppBuild, 'builtAt'>): string
{
    return JSON.stringify({ builtAt: build.builtAt });
}

/** The build a version file names, or `undefined` when `value` isn't one. */
export function builtAtOf(value: unknown): string | undefined
{
    if (typeof value !== 'object' || value === null) return undefined;
    const { builtAt } = value as Record<string, unknown>;
    return typeof builtAt === 'string' && builtAt !== '' ? builtAt : undefined;
}

/** What the version-file check can be given in place of the browser's own. */
export interface VersionFileOptions
{
    /** Where the app is served from. Defaults to `/`. */
    base?: string;
    fetchFile?: typeof fetch;
    reload?: () => void;
}

/**
 * Whether the build that is live is another one than `own`, asking the server past every cache. false when that
 * can't be told now (offline, or no version file): the next check asks again.
 */
export async function isNewBuildOut(own: string, base = '/', fetchFile: typeof fetch = fetch): Promise<boolean>
{
    try
    {
        const response = await fetchFile(`${base}${VERSION_FILE}`, { cache: 'no-store' });
        if (!response.ok) return false;
        const live = builtAtOf(await response.json());
        return live !== undefined && live !== own;
    }
    catch (_)
    {
        // Offline, or an answer that isn't JSON: nothing is known, and the next check asks again.
        return false;
    }
}

/** The new-build check for an app without a service worker: it asks for the version file, and Update reloads the page. */
export function versionFileCheck(build: AppBuild, options: VersionFileOptions = {}): NewBuildCheck
{
    const { base = '/', fetchFile = fetch, reload = () => location.reload() } = options;
    return {
        isNewBuildOut: () => isNewBuildOut(build.builtAt, base, fetchFile),
        takeNewBuild: async () =>
        {
            reload();
        },
    };
}
