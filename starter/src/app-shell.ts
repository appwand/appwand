import { LitElement, html, css } from 'lit';
import type { TemplateResult } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { takeNewBuildNow, touchStyles } from 'appwand';
import type { FrameBack, FrameSection, SettingsSection } from 'appwand';
import { HOME, LIST, SETTINGS, routeFromHash } from './router.js';
import type { Route } from './router.js';
import { store } from './store/index.js';
import { StoreController } from './store/store-controller.js';
import './views/home-view.js';
import './views/item-view.js';
import './views/list-view.js';

/** The pieces of Settings that are the app's own. The shell adds About and Appearance. */
const SETTINGS_SECTIONS: SettingsSection[] = [
    { title: 'Data', rows: [{ icon: 'info', text: 'The starter keeps nothing on a server.' }] },
];

/** The starter: the shell's frame around two sections and Settings, picked by the hash. */
@customElement('starter-app')
export class StarterApp extends LitElement
{
    static override styles = [touchStyles, css`:host { display: block; height: 100%; }`];

    private readonly _newBuild = new StoreController(this, store, (state) => state.update.newBuild);

    @state() private _route: Route = routeFromHash(location.hash);

    override connectedCallback(): void
    {
        super.connectedCallback();
        this._route = routeFromHash(location.hash);
        window.addEventListener('hashchange', this._handleHashChange);
    }

    override disconnectedCallback(): void
    {
        window.removeEventListener('hashchange', this._handleHashChange);
        super.disconnectedCallback();
    }

    private readonly _handleHashChange = (): void =>
    {
        this._route = routeFromHash(location.hash);
    };

    private get _sections(): FrameSection[]
    {
        const view = this._route.view;
        return [
            { href: HOME, label: 'Home', icon: 'home', current: view === 'home' },
            { href: LIST, label: 'List', icon: 'list', current: view === 'list' || view === 'item' },
        ];
    }

    private get _heading(): string
    {
        const route = this._route;
        switch (route.view)
        {
            case 'home': return 'Home';
            case 'list': return 'List';
            case 'item': return `Item ${route.id}`;
            case 'settings': return 'Settings';
        }
    }

    private get _back(): FrameBack | undefined
    {
        return this._route.view === 'item' ? { href: LIST, label: 'Back to the list' } : undefined;
    }

    private _renderView(): TemplateResult
    {
        const route = this._route;
        switch (route.view)
        {
            case 'home': return html`<starter-home></starter-home>`;
            case 'list': return html`<starter-list></starter-list>`;
            case 'item': return html`<starter-item .itemId=${route.id}></starter-item>`;
            case 'settings':
                return html`<appwand-settings
                    .newBuild=${this._newBuild.value}
                    .sections=${SETTINGS_SECTIONS}
                    @update-app=${() => void takeNewBuildNow()}
                ></appwand-settings>`;
        }
    }

    override render()
    {
        return html`
            <appwand-frame
                .sections=${this._sections}
                .settings=${{ href: SETTINGS, current: this._route.view === 'settings', newBuild: this._newBuild.value }}
                .back=${this._back}
                heading=${this._heading}
                offline-message="You are offline. Pages you have opened still work."
            >${this._renderView()}</appwand-frame>
        `;
    }
}

declare global
{
    interface HTMLElementTagNameMap { 'starter-app': StarterApp; }
}
