import type { ReactiveController, ReactiveControllerHost } from 'lit';

/** Whether the browser has a connection. `navigator.onLine` is false only when it is sure there is none. */
export function isOnline(): boolean
{
    return navigator.onLine;
}

/** Calls `listener` each time the connection goes or comes back. Returns what stops it. */
export function onOnlineChange(listener: (online: boolean) => void): () => void
{
    const handleOnline = (): void => listener(true);
    const handleOffline = (): void => listener(false);
    addEventListener('online', handleOnline);
    addEventListener('offline', handleOffline);
    return () =>
    {
        removeEventListener('online', handleOnline);
        removeEventListener('offline', handleOffline);
    };
}

/** Tracks whether there is a connection and re-renders the host when that changes. */
export class OnlineController implements ReactiveController
{
    /** Whether there is a connection right now. */
    online = isOnline();

    private readonly _host: ReactiveControllerHost;
    private _stop: (() => void) | undefined;

    constructor(host: ReactiveControllerHost)
    {
        this._host = host;
        host.addController(this);
    }

    hostConnected(): void
    {
        this.online = isOnline();
        this._stop = onOnlineChange((online) =>
        {
            this.online = online;
            this._host.requestUpdate();
        });
    }

    hostDisconnected(): void
    {
        this._stop?.();
        this._stop = undefined;
    }
}
