import type { NewBuildCheck } from './new-build-check.js';

/** How often an app left on screen asks whether a new build is out. */
export const CHECK_EVERY_MS = 30 * 60 * 1000;

/** What `connectAppUpdate` is given. */
export interface ConnectAppUpdateOptions
{
    check: NewBuildCheck;
    /** Called with true once a new build is out. It stays out: the app never reloads by itself, the user presses Update. */
    onChange: (newBuild: boolean) => void;
    /** The hash route of Settings, such as `#/settings`. Opening it checks, since Update is there. */
    settingsHash?: string;
    /** Defaults to {@link CHECK_EVERY_MS}. */
    everyMs?: number;
}

/**
 * Finds out when a new build is out: once, at the start; each time the app comes to the front, shown again or its
 * window clicked; each time Settings opens, since Update is there and an app in use on a phone never leaves the front;
 * and every 30 minutes while it is on screen. Returns what stops it. Once a build is found the checks stop, since
 * nothing more can be learnt.
 */
export function connectAppUpdate(options: ConnectAppUpdateOptions): () => void
{
    const { check, onChange, settingsHash, everyMs = CHECK_EVERY_MS } = options;
    let found = false;
    let asking = false;
    let stopped = false;

    const markFound = (): void =>
    {
        if (found) return;
        found = true;
        onChange(true);
        stop();
    };

    const ask = async (): Promise<void> =>
    {
        if (found || asking || stopped) return;
        asking = true;
        try
        {
            if (await check.isNewBuildOut()) markFound();
        }
        finally
        {
            asking = false;
        }
    };

    const askWhenShown = (): void =>
    {
        if (document.visibilityState === 'visible') void ask();
    };

    const askOnSettings = (): void =>
    {
        if (settingsHash && location.hash.startsWith(settingsHash)) void ask();
    };

    document.addEventListener('visibilitychange', askWhenShown);
    // A window partly on screen behind others stays visible, so bringing it forward changes no visibility: its focus does.
    window.addEventListener('focus', askWhenShown);
    window.addEventListener('hashchange', askOnSettings);
    const timer = window.setInterval(askWhenShown, everyMs);
    const stopWatching = check.watch?.(markFound);

    function stop(): void
    {
        stopped = true;
        document.removeEventListener('visibilitychange', askWhenShown);
        window.removeEventListener('focus', askWhenShown);
        window.removeEventListener('hashchange', askOnSettings);
        window.clearInterval(timer);
        stopWatching?.();
    }

    void ask();
    return stop;
}
