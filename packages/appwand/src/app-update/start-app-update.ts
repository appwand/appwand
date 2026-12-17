import { worksOffline } from '../brand.js';
import { getBrand, getBuild } from '../runtime.js';
import { connectAppUpdate } from './connect-app-update.js';
import type { NewBuildCheck } from './new-build-check.js';
import { versionFileCheck } from './version-file.js';
import { registerWorker, workerCheck } from './worker.js';

/** What `startAppUpdate` is given. */
export interface StartAppUpdateOptions
{
    /** Called with true once a new build is out. The app shows the dot on Settings and Update in About. */
    onChange: (newBuild: boolean) => void;
    /** The hash route of Settings, such as `#/settings`. Opening it checks. */
    settingsHash?: string;
    /** Where the app is served from. Defaults to `/`. */
    base?: string;
    /**
     * Whether to register the service worker, when the app has one. Off in development, where the plugin builds no
     * worker; on in a build. Defaults to on.
     */
    register?: boolean;
}

/** The new-build check the app's offline choice picks: the worker when it works offline, the version file when it doesn't. */
export function newBuildCheckFor(options: Pick<StartAppUpdateOptions, 'base'> = {}): NewBuildCheck
{
    const base = options.base ?? '/';
    return worksOffline(getBrand()) ? workerCheck({ base }) : versionFileCheck(getBuild(), { base });
}

/**
 * Starts the update flow the app's offline choice picks (`Brand.offline`): registers the worker when there is one,
 * then finds out when a new build is out (`connectAppUpdate`). Returns what stops it. Call it once, after the page has
 * loaded.
 */
export async function startAppUpdate(options: StartAppUpdateOptions): Promise<() => void>
{
    const base = options.base ?? '/';
    if (worksOffline(getBrand()) && options.register !== false) await registerWorker(base);
    return connectAppUpdate({ check: newBuildCheckFor({ base }), onChange: options.onChange, settingsHash: options.settingsHash });
}

/** What Update does: moves the page to the new build. */
export function takeNewBuildNow(options: Pick<StartAppUpdateOptions, 'base'> = {}): Promise<void>
{
    return newBuildCheckFor(options).takeNewBuild();
}
