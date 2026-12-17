import { describe, expect, it, vi } from 'vitest';
import { LitElement } from 'lit';
import { createAppStore } from './index.js';
import { StoreController } from './store-controller.js';
import { newBuildFound } from './update-slice.js';

describe('update slice', () =>
{
    it('starts with no new build, and holds the one that is found', () =>
    {
        const store = createAppStore();
        expect(store.getState().update.newBuild).toBe(false);
        store.dispatch(newBuildFound());
        expect(store.getState().update.newBuild).toBe(true);
    });
});

describe('StoreController', () =>
{
    class Host extends LitElement {}
    customElements.define('store-test-host', Host);

    it('re-renders its host when what it reads changes, and only then', () =>
    {
        const store = createAppStore();
        const host = new Host();
        const requestUpdate = vi.spyOn(host, 'requestUpdate');
        const controller = new StoreController(host, store, (state) => state.update.newBuild);
        document.body.append(host);
        expect(controller.value).toBe(false);
        store.dispatch(newBuildFound());
        expect(controller.value).toBe(true);
        expect(requestUpdate).toHaveBeenCalledOnce();
        store.dispatch(newBuildFound());
        expect(requestUpdate).toHaveBeenCalledOnce();
        host.remove();
        store.dispatch({ type: 'other' });
        expect(requestUpdate).toHaveBeenCalledOnce();
    });
});
