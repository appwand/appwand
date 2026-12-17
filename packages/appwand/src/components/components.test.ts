import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COMPACT_QUERY } from '../media-query-controller.js';
import { TEST_BRAND, setUpAppwand, stubMatchMedia, tearDownAppwand } from '../test-support.js';
import type { MediaStub } from '../test-support.js';
import { setThemePreference } from '../theme.js';
import { toast } from '../toast.js';
import { MAX_TABS } from './frame.js';
import type { Frame, FrameSection } from './frame.js';
import type { OfflineNotice } from './offline-notice.js';
import { UPDATE_APP_EVENT } from './settings-page.js';
import type { SettingsPage } from './settings-page.js';
import './logo.js';
import './theme-toggle.js';

function sections(count: number): FrameSection[]
{
    return Array.from({ length: count }, (_value, index) => ({ href: `#/s${index}`, label: `Section ${index}`, icon: 'home' as const, current: index === 0 }));
}

async function mount<T extends HTMLElement>(tag: string, setUp?: (element: T) => void): Promise<T>
{
    const element = document.createElement(tag) as T;
    setUp?.(element);
    document.body.append(element);
    await (element as unknown as { updateComplete: Promise<boolean> }).updateComplete;
    return element;
}

function text(element: Element): string
{
    return (element.shadowRoot?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

describe('components', () =>
{
    let media: MediaStub;

    beforeEach(() =>
    {
        setUpAppwand();
        media = stubMatchMedia();
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    });

    afterEach(() =>
    {
        vi.useRealTimers();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        tearDownAppwand();
    });

    describe('appwand-logo', () =>
    {
        it('shows the brand\'s mark and name', async () =>
        {
            const logo = await mount('appwand-logo');
            expect(logo.shadowRoot?.querySelector('img')?.getAttribute('src')).toBe('/mark.svg');
            expect(text(logo)).toBe('Test');
        });
    });

    describe('appwand-offline-notice', () =>
    {
        it('shows nothing while there is a connection', async () =>
        {
            const notice = await mount<OfflineNotice>('appwand-offline-notice');
            expect(notice.shadowRoot?.querySelector('.notice')).toBeNull();
        });

        it('says so when the connection goes, in the app\'s words, and again when it is back', async () =>
        {
            const notice = await mount<OfflineNotice>('appwand-offline-notice', (element) =>
            {
                element.message = 'No connection: playing needs one.';
            });
            vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
            window.dispatchEvent(new Event('offline'));
            await notice.updateComplete;
            expect(text(notice)).toBe('No connection: playing needs one.');
            vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
            window.dispatchEvent(new Event('online'));
            await notice.updateComplete;
            expect(notice.shadowRoot?.querySelector('.notice')).toBeNull();
        });
    });

    describe('appwand-theme-toggle', () =>
    {
        it('offers the theme not on screen, and keeps up when it changes', async () =>
        {
            setThemePreference('light');
            const toggle = await mount('appwand-theme-toggle');
            const button = (): HTMLButtonElement => toggle.shadowRoot?.querySelector('button') as HTMLButtonElement;
            expect(button().getAttribute('aria-label')).toBe('Switch to the dark theme');
            button().click();
            await (toggle as unknown as { updateComplete: Promise<boolean> }).updateComplete;
            expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
            expect(button().getAttribute('aria-label')).toBe('Switch to the light theme');
        });
    });

    describe('appwand-frame', () =>
    {
        it('lays out a regular window: the lockup, a rail of every section, and Settings in the header', async () =>
        {
            const frame = await mount<Frame>('appwand-frame', (element) =>
            {
                element.sections = sections(7);
            });
            const root = frame.shadowRoot as ShadowRoot;
            expect(root.querySelector('appwand-logo')).not.toBeNull();
            expect(root.querySelectorAll('.rail-item')).toHaveLength(7);
            expect(root.querySelector('.tabs')).toBeNull();
            expect(root.querySelector('.bar a.icon-btn')?.getAttribute('href')).toBe('#/settings');
        });

        it('lays out a compact window: the mark and heading, at most five tabs, Settings in the header', async () =>
        {
            media.setMatches(COMPACT_QUERY, true);
            const frame = await mount<Frame>('appwand-frame', (element) =>
            {
                element.sections = sections(7);
                element.heading = 'Notes';
            });
            const root = frame.shadowRoot as ShadowRoot;
            expect(root.querySelector('.rail')).toBeNull();
            expect(root.querySelectorAll('.tab')).toHaveLength(MAX_TABS);
            expect(root.querySelector('.cbar img.mark')?.getAttribute('src')).toBe('/mark.svg');
            expect(root.querySelector('.cbar h1')?.textContent).toBe('Notes');
            expect(root.querySelector('.cbar a.icon-btn')?.getAttribute('href')).toBe('#/settings');
        });

        it('swaps the mark for a back arrow, which can leave the history too', async () =>
        {
            media.setMatches(COMPACT_QUERY, true);
            const follow = vi.fn();
            const frame = await mount<Frame>('appwand-frame', (element) =>
            {
                element.back = { href: '#/notes', label: 'Back to Notes', follow };
            });
            const back = frame.shadowRoot?.querySelector('.cbar a.icon-btn') as HTMLAnchorElement;
            expect(frame.shadowRoot?.querySelector('.cbar img.mark')).toBeNull();
            expect(back.getAttribute('aria-label')).toBe('Back to Notes');
            back.click();
            expect(follow).toHaveBeenCalledWith('#/notes');
        });

        it('marks the open section, and puts a dot on Settings only for a new build', async () =>
        {
            const frame = await mount<Frame>('appwand-frame', (element) =>
            {
                element.sections = sections(2);
            });
            const root = frame.shadowRoot as ShadowRoot;
            expect(root.querySelector('.rail-item[aria-current="page"]')?.getAttribute('href')).toBe('#/s0');
            expect(root.querySelector('.dot')).toBeNull();
            frame.settings = { href: '#/settings', current: false, newBuild: true };
            await frame.updateComplete;
            expect(root.querySelector('.dot')).not.toBeNull();
            expect(root.querySelector('.bar a.icon-btn')?.getAttribute('aria-label')).toBe('Settings, a new version is available');
        });

        it('holds the open section in an area that scrolls, in both layouts', async () =>
        {
            const frame = await mount<Frame>('appwand-frame');
            expect(frame.shadowRoot?.querySelectorAll('.content > slot:not([name])')).toHaveLength(1);
            media.setMatches(COMPACT_QUERY, true);
            await frame.updateComplete;
            expect(frame.shadowRoot?.querySelectorAll('.content > slot:not([name])')).toHaveLength(1);
        });

        it('shows the offline notice with the app\'s words', async () =>
        {
            const frame = await mount<Frame>('appwand-frame', (element) =>
            {
                element.offlineMessage = 'Offline: nothing to play.';
            });
            expect(frame.shadowRoot?.querySelector('appwand-offline-notice')?.getAttribute('message')).toBe('Offline: nothing to play.');
        });

        it('shows a message asked for with a toast, runs its action once, and takes it down after a while', async () =>
        {
            vi.useFakeTimers();
            const frame = await mount<Frame>('appwand-frame');
            const undo = vi.fn();
            const view = document.createElement('div');
            frame.append(view);
            toast(view, { text: 'Note deleted', action: { label: 'Undo', run: undo } });
            await frame.updateComplete;
            expect(frame.shadowRoot?.querySelector('.toast')?.textContent).toContain('Note deleted');
            (frame.shadowRoot?.querySelector('.toast button') as HTMLButtonElement).click();
            expect(undo).toHaveBeenCalledOnce();
            await frame.updateComplete;
            expect(frame.shadowRoot?.querySelector('.toast')).toBeNull();
            toast(view, { text: 'Again' });
            await frame.updateComplete;
            vi.advanceTimersByTime(6000);
            await frame.updateComplete;
            expect(frame.shadowRoot?.querySelector('.toast')).toBeNull();
        });
    });

    describe('appwand-settings', () =>
    {
        it('names the app and its build', async () =>
        {
            const settings = await mount<SettingsPage>('appwand-settings');
            expect(text(settings)).toContain('Test');
            expect(text(settings)).toContain('1.2.3 · abc1234');
            expect(settings.shadowRoot?.querySelector('.update')).toBeNull();
        });

        it('offers Update when a new build is ready, and says so with an event', async () =>
        {
            const settings = await mount<SettingsPage>('appwand-settings', (element) =>
            {
                element.newBuild = true;
            });
            const heard = vi.fn();
            settings.addEventListener(UPDATE_APP_EVENT, heard);
            expect(text(settings)).toContain('New version available');
            (settings.shadowRoot?.querySelector('.update') as HTMLButtonElement).click();
            expect(heard).toHaveBeenCalledOnce();
        });

        it('shows the theme pick, and a way back to the system\'s once one is made', async () =>
        {
            const settings = await mount<SettingsPage>('appwand-settings');
            expect(text(settings)).toContain('Following the system');
            expect(text(settings)).not.toContain('Use the system');
            setThemePreference('dark');
            await settings.updateComplete;
            expect(text(settings)).toContain('Dark');
            const back = [...(settings.shadowRoot?.querySelectorAll('button.btn') ?? [])].find((button) => button.textContent?.includes('Use the system'));
            (back as HTMLButtonElement).click();
            await settings.updateComplete;
            expect(text(settings)).toContain('Following the system');
        });

        it('has accent swatches only when the brand offers some, and picks one', async () =>
        {
            const settings = await mount<SettingsPage>('appwand-settings');
            const swatches = settings.shadowRoot?.querySelectorAll('.swatch') ?? [];
            expect(swatches).toHaveLength(3);
            (swatches[1] as HTMLButtonElement).click();
            await settings.updateComplete;
            expect(document.documentElement.getAttribute('data-accent')).toBe('green');
            expect(settings.shadowRoot?.querySelector('.swatch[aria-checked="true"]')?.getAttribute('aria-label')).toBe('Green');
            settings.remove();

            const { accents: _accents, ...plain } = TEST_BRAND;
            setUpAppwand(plain);
            const bare = await mount<SettingsPage>('appwand-settings');
            expect(bare.shadowRoot?.querySelector('.swatch')).toBeNull();
        });

        it('shows the app\'s own sections and fires the event of a row\'s button', async () =>
        {
            const settings = await mount<SettingsPage>('appwand-settings', (element) =>
            {
                element.sections = [{ title: 'Storage', rows: [{ icon: 'info', text: ['3 notes', '12 KB'], button: { label: 'Clear', event: 'clear-storage' } }] }];
            });
            const heard = vi.fn();
            settings.addEventListener('clear-storage', heard);
            expect(text(settings)).toContain('Storage');
            expect(text(settings)).toContain('3 notes');
            (settings.shadowRoot?.querySelector('button.btn[type="button"]:not([aria-label])') as HTMLButtonElement).click();
            expect(heard).toHaveBeenCalledOnce();
        });

        it('has an account part only when it has a title', async () =>
        {
            const settings = await mount<SettingsPage>('appwand-settings');
            expect(settings.shadowRoot?.querySelector('slot[name="account"]')).toBeNull();
            settings.accountTitle = 'Account';
            await settings.updateComplete;
            expect(settings.shadowRoot?.querySelector('slot[name="account"]')).not.toBeNull();
        });
    });
});
