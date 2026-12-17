import type { ReactiveController, ReactiveControllerHost } from 'lit';

/** Phones, and any window narrower than 720px, get the compact layout; from 720px up is the regular one. */
export const COMPACT_QUERY = '(max-width: 719px)';

/**
 * Tracks whether a CSS media query matches and re-renders the host when that changes, so a component can pick its
 * template by window size. Relayout has no breakpoint classes: this is how a component chooses between two layouts.
 *
 * ```ts
 * private readonly _compact = new MediaQueryController(this, COMPACT_QUERY);
 * // in render(): this._compact.matches
 * ```
 */
export class MediaQueryController implements ReactiveController
{
    /** Whether the query matches right now. */
    matches: boolean;

    private readonly _host: ReactiveControllerHost;
    private readonly _list: MediaQueryList;

    constructor(host: ReactiveControllerHost, query: string)
    {
        this._host = host;
        this._list = matchMedia(query);
        this.matches = this._list.matches;
        host.addController(this);
    }

    hostConnected(): void
    {
        // The window may have been resized while the host was detached.
        this.matches = this._list.matches;
        this._list.addEventListener('change', this._handleChange);
    }

    hostDisconnected(): void
    {
        this._list.removeEventListener('change', this._handleChange);
    }

    private readonly _handleChange = (event: MediaQueryListEvent): void =>
    {
        this.matches = event.matches;
        this._host.requestUpdate();
    };
}
