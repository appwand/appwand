import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { initAppwand } from 'appwand';
import { brand } from './brand.js';
import { store } from './store/index.js';
import { newBuildFound } from './store/update-slice.js';
import type { StarterApp } from './app-shell.js';

const BUILD = { name: 'Starter', version: '0.0.1', commit: 'abc1234', builtAt: '2026-12-16T10:00:00.000Z' };

async function mount(hash: string): Promise<StarterApp>
{
    history.replaceState(null, '', hash);
    const app = document.createElement('starter-app');
    document.body.append(app);
    await app.updateComplete;
    return app;
}

function frameOf(app: StarterApp): { current: string[]; heading: string | null; settingsCurrent: boolean; newBuild: boolean; back: boolean; view: string }
{
    const frame = app.shadowRoot?.querySelector('appwand-frame') as HTMLElement & { sections: Array<{ label: string; current: boolean }>; settings: { current: boolean; newBuild: boolean }; back: unknown };
    return {
        current: frame.sections.filter((section) => section.current).map((section) => section.label),
        heading: frame.getAttribute('heading'),
        settingsCurrent: frame.settings.current,
        newBuild: frame.settings.newBuild,
        back: frame.back !== undefined,
        view: frame.firstElementChild?.localName ?? '',
    };
}

describe('starter-app', () =>
{
    beforeAll(async () =>
    {
        vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }));
        initAppwand({ brand, build: BUILD });
        await import('./app-shell.js');
    });

    afterEach(() =>
    {
        document.body.innerHTML = '';
        history.replaceState(null, '', '#');
    });

    it('shows Home, with Home open in the rail', async () =>
    {
        const app = await mount('#/home');
        expect(frameOf(app)).toMatchObject({ current: ['Home'], heading: 'Home', settingsCurrent: false, newBuild: false, back: false, view: 'starter-home' });
    });

    it('shows the list, and an item of it under List with a way back', async () =>
    {
        const list = frameOf(await mount('#/list'));
        expect(list).toMatchObject({ current: ['List'], view: 'starter-list', back: false });
        document.body.innerHTML = '';
        const item = frameOf(await mount('#/list/4'));
        expect(item).toMatchObject({ current: ['List'], heading: 'Item 4', view: 'starter-item', back: true });
    });

    it('shows Settings as a page, with no section open', async () =>
    {
        const app = await mount('#/settings');
        expect(frameOf(app)).toMatchObject({ current: [], settingsCurrent: true, view: 'appwand-settings' });
    });

    it('follows the hash', async () =>
    {
        const app = await mount('#/home');
        history.replaceState(null, '', '#/list');
        window.dispatchEvent(new HashChangeEvent('hashchange'));
        await app.updateComplete;
        expect(frameOf(app).view).toBe('starter-list');
    });

    it('puts the dot on Settings, and Update in its About, once a new build is found', async () =>
    {
        const app = await mount('#/settings');
        expect(frameOf(app).newBuild).toBe(false);
        store.dispatch(newBuildFound());
        await app.updateComplete;
        expect(frameOf(app).newBuild).toBe(true);
        const settings = app.shadowRoot?.querySelector('appwand-settings') as HTMLElement & { newBuild: boolean };
        expect(settings.newBuild).toBe(true);
    });
});
