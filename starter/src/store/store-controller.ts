import type { ReactiveController, ReactiveControllerHost } from 'lit';
import type { AppStore, RootState } from './index.js';

/** Re-renders a component when the part of the state it reads changes. */
export class StoreController<T> implements ReactiveController
{
    private readonly _host: ReactiveControllerHost;
    private readonly _store: AppStore;
    private readonly _select: (state: RootState) => T;
    private _unsubscribe: (() => void) | undefined;

    /** What the component reads: the selected part of the state. */
    value: T;

    constructor(host: ReactiveControllerHost, store: AppStore, select: (state: RootState) => T)
    {
        this._host = host;
        this._store = store;
        this._select = select;
        this.value = select(store.getState());
        host.addController(this);
    }

    hostConnected(): void
    {
        this.value = this._select(this._store.getState());
        this._unsubscribe = this._store.subscribe(() =>
        {
            const next = this._select(this._store.getState());
            if (next === this.value) return;
            this.value = next;
            this._host.requestUpdate();
        });
    }

    hostDisconnected(): void
    {
        this._unsubscribe?.();
        this._unsubscribe = undefined;
    }
}
