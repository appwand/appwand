import type { NewBuildCheck } from './new-build-check.js';

/** The message that tells a waiting worker to take over. The generated worker listens for it. */
export const SKIP_WAITING = 'SKIP_WAITING';

/** The page's service workers, or `undefined` where there are none, as on a page that isn't https. */
export function serviceWorkers(): ServiceWorkerContainer | undefined
{
    return 'serviceWorker' in navigator ? navigator.serviceWorker : undefined;
}

/** What the worker check can be given in place of the browser's own. */
export interface WorkerOptions
{
    /** Where the app is served from. Defaults to `/`; the worker is `<base>sw.js` and its scope is `<base>`. */
    base?: string;
    container?: ServiceWorkerContainer | undefined;
    reload?: () => void;
}

/** Registers the app's worker. A worker that can't be registered leaves the app as it is, with no new builds found. */
export async function registerWorker(base = '/', container: ServiceWorkerContainer | undefined = serviceWorkers()): Promise<void>
{
    if (!container) return;
    try
    {
        await container.register(`${base}sw.js`, { scope: base });
    }
    catch (error)
    {
        console.error('Registering the service worker failed:', error);
    }
}

/**
 * Whether a new build waits to take over from the one this page runs. Asks the server for the worker first, and when
 * that finds a new one, waits until it is installed or has failed. Offline the server isn't asked, and only a build
 * found before counts.
 */
export async function isNewBuildWaiting(container: ServiceWorkerContainer | undefined = serviceWorkers()): Promise<boolean>
{
    const registration = await container?.getRegistration();
    if (!container || !registration) return false;
    try
    {
        await registration.update();
    }
    catch (_)
    {
        // Offline, or the worker's file didn't load: nothing new is known, and the next check asks again.
    }
    const installing = registration.installing;
    if (installing) await installed(installing);
    // A page that no worker serves, as after a reload past the cache, came from the server: it is the newest build.
    return registration.waiting !== null && container.controller !== null;
}

/**
 * Update: reloads into the new build. A worker that waits is told to take over, and the page reloads once it serves
 * it. When none waits any more, another window has already taken the new build, which serves this page too: it
 * reloads at once.
 */
export async function takeNewBuild(container: ServiceWorkerContainer | undefined = serviceWorkers(), reload: () => void = () => location.reload()): Promise<void>
{
    const waiting = (await container?.getRegistration())?.waiting;
    if (!container || !waiting)
    {
        reload();
        return;
    }
    container.addEventListener('controllerchange', () => reload(), { once: true });
    waiting.postMessage({ type: SKIP_WAITING });
}

/** Resolves once `worker` is no longer installing: installed, or failed. */
function installed(worker: ServiceWorker): Promise<void>
{
    return new Promise((resolve) =>
    {
        const settle = (): void =>
        {
            if (worker.state === 'parsed' || worker.state === 'installing') return;
            worker.removeEventListener('statechange', settle);
            resolve();
        };
        worker.addEventListener('statechange', settle);
        settle();
    });
}

/**
 * The new-build check for an app with a service worker. A new build that another window takes counts as found too,
 * since its worker now serves this page. The first worker of an app, which takes the page that registered it, doesn't.
 */
export function workerCheck(options: WorkerOptions = {}): NewBuildCheck
{
    const container = 'container' in options ? options.container : serviceWorkers();
    const reload = options.reload ?? ((): void => location.reload());
    return {
        isNewBuildOut: () => isNewBuildWaiting(container),
        takeNewBuild: () => takeNewBuild(container, reload),
        watch: (found) =>
        {
            // The first worker takes a page no worker served (`clients.claim()`), which is no new build: only a page
            // that already had a worker counts when another takes over.
            let served = container?.controller != null;
            const handle = (): void =>
            {
                if (served) found();
                served = true;
            };
            container?.addEventListener('controllerchange', handle);
            return () => container?.removeEventListener('controllerchange', handle);
        },
    };
}
