import { LitElement, html, css, nothing } from 'lit';
import type { TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { when } from 'lit/directives/when.js';
import '@relayoutui/relayout';
import { ACCENT_CHANGE, accentPresets, getAccent, setAccent } from '../accent.js';
import { describeBuild } from '../build-info.js';
import { markUrlOf } from '../brand.js';
import { drawIcon } from '../icons.js';
import type { IconLike } from '../icons.js';
import { getBrand, getBuild } from '../runtime.js';
import { THEME_CHANGE, getThemePreference, setThemePreference } from '../theme.js';
import type { ThemePreference } from '../theme.js';
import { touchStyles } from '../touch.js';
import './theme-toggle.js';

/** The event the Update button fires. The app handles it with `takeNewBuildNow()`. */
export const UPDATE_APP_EVENT = 'update-app';

/** A row of an app's own section in Settings. */
export interface SettingsRow
{
    icon: IconLike;
    /** What the row says. Several lines for a list, such as what is stored. */
    text: string | string[];
    /** A button at the end: its label, and the event it fires. */
    button?: { label: string; event: string };
}

/** A section of Settings that is the app's own, such as the app's Storage. */
export interface SettingsSection
{
    title: string;
    rows: SettingsRow[];
}

const THEME_NAMES: Record<ThemePreference, string> = { system: 'Following the system', light: 'Light', dark: 'Dark' };

/**
 * Settings, a page of its own on a phone and on a regular window alike: About, then Appearance, then the app's own
 * `sections`, then the `account` slot when the app has an account. About names the app and the build that runs; when
 * `newBuild` is set, a newer one is ready, and About turns into a notice with Update. Appearance has the theme, with a
 * button back to the system's setting once the user has picked one, and the accent colours when the brand offers some.
 *
 * It acts through events, which the app handles: `update-app`, and the event a section's button names.
 */
@customElement('appwand-settings')
export class SettingsPage extends LitElement
{
    static override styles = [touchStyles, css`
        *, *::before, *::after { box-sizing: border-box; }
        :host {
            display: block;
            min-height: 0;
            overflow-y: auto;
            background: var(--bg);
            color: var(--text);
        }
        h2 {
            margin: 0;
            padding: 16px 20px 4px;
            color: var(--text-muted);
            font-size: 0.6875rem;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
        }
        /* A row is an rl-row. */
        .row { min-height: 52px; padding: 0 20px; color: var(--text); font-size: 1rem; }
        .glyph { color: var(--text-muted); }
        .who { min-width: 0; padding: 8px 0; overflow-wrap: anywhere; }
        .detail { color: var(--text-muted); font-size: 0.875rem; }
        .btn {
            flex: none;
            min-height: 32px;
            padding: 0 12px;
            border: 1px solid var(--border);
            border-radius: 7px;
            background: none;
            color: var(--text);
            font: inherit;
            font-size: 0.8125rem;
            cursor: pointer;
        }
        .btn:hover { background: var(--bg-sunken); }
        .btn:focus-visible { outline: 2px solid var(--brand); outline-offset: -2px; }
        /* About, and the notice it turns into when a new build is ready: the brand's tint. */
        .about { padding-top: 10px; padding-bottom: 10px; }
        .about.notice { background: color-mix(in oklch, var(--brand) 12%, var(--bg)); }
        .mark { display: block; flex: none; width: 20px; height: auto; }
        .build { color: var(--text-muted); font-size: 0.875rem; }
        .offer { flex: none; font-size: 0.875rem; white-space: nowrap; }
        .update {
            height: 32px;
            padding: 0 14px;
            border: none;
            border-radius: 7px;
            background: var(--brand);
            color: var(--brand-on);
            font: inherit;
            font-size: 0.8125rem;
            cursor: pointer;
        }
        .update:hover { opacity: 0.85; }
        .update:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
        /* The accent swatches: a ring marks the one in use. */
        .swatches { flex: none; }
        .swatch {
            width: 28px;
            height: 28px;
            padding: 0;
            border: 2px solid transparent;
            border-radius: 50%;
            background-clip: content-box;
            cursor: pointer;
        }
        .swatch { box-shadow: inset 0 0 0 2px var(--bg); }
        .swatch[aria-checked='true'] { border-color: var(--text); }
        .swatch:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
    `];

    /** Whether a newer build than the one that runs is ready, which About offers with Update. */
    @property({ type: Boolean }) newBuild = false;
    /** The app's own sections, shown after Appearance. */
    @property({ attribute: false }) sections: SettingsSection[] = [];
    /** The title of the account part, which the `account` slot fills. Without one there is no such part. */
    @property({ attribute: 'account-title' }) accountTitle = '';

    @state() private _preference: ThemePreference = 'system';
    @state() private _accent: string | null = null;

    override connectedCallback(): void
    {
        super.connectedCallback();
        this._readChoices();
        window.addEventListener(THEME_CHANGE, this._readChoices);
        window.addEventListener(ACCENT_CHANGE, this._readChoices);
    }

    override disconnectedCallback(): void
    {
        window.removeEventListener(THEME_CHANGE, this._readChoices);
        window.removeEventListener(ACCENT_CHANGE, this._readChoices);
        super.disconnectedCallback();
    }

    private readonly _readChoices = (): void =>
    {
        this._preference = getThemePreference();
        this._accent = getAccent();
    };

    private _fire(name: string): void
    {
        this.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true }));
    }

    private _renderRow(row: SettingsRow): TemplateResult
    {
        const text = Array.isArray(row.text) ? row.text.map((line) => html`<div>${line}</div>`) : row.text;
        const button = row.button;
        return html`
            <rl-div class="rl-row rl-nowrap rl-gap-l row">
                <span class="glyph">${drawIcon(row.icon, '20px')}</span>
                <span class="rl-width-fill">${text}</span>
                ${button ? html`<button class="btn" type="button" @click=${() => this._fire(button.event)}>${button.label}</button>` : nothing}
            </rl-div>`;
    }

    /** The app, and the version and commit of its build; on the right, when a newer build is ready, a line on it over Update. */
    private _renderAbout(): TemplateResult
    {
        const build = getBuild();
        return html`
            <h2>About</h2>
            <rl-div class="rl-row rl-nowrap rl-gap-l row about ${classMap({ notice: this.newBuild })}">
                <img class="mark" src=${markUrlOf(getBrand())} alt="" />
                <rl-div class="rl-column rl-width-fill">
                    <span>${build.name}</span>
                    <span class="build">${describeBuild(build)}</span>
                </rl-div>
                ${when(this.newBuild, () => html`
                    <rl-div class="rl-column rl-align-end rl-gap-xs offer" role="status">
                        <span>New version available</span>
                        <button class="update" type="button" @click=${() => this._fire(UPDATE_APP_EVENT)}>Update</button>
                    </rl-div>`)}
            </rl-div>`;
    }

    private _renderTheme(): TemplateResult
    {
        const preference = this._preference;
        return html`
            <rl-div class="rl-row rl-nowrap rl-gap-l row">
                <rl-div class="rl-column rl-width-fill who"><span>Theme</span><span class="detail">${THEME_NAMES[preference]}</span></rl-div>
                ${preference === 'system' ? nothing : html`<button class="btn" type="button" @click=${() => setThemePreference('system')}>Use the system's</button>`}
                <appwand-theme-toggle></appwand-theme-toggle>
            </rl-div>`;
    }

    private _renderSwatch(id: string | null, label: string, color: string): TemplateResult
    {
        return html`<button class="swatch" type="button" role="radio" aria-checked=${this._accent === id ? 'true' : 'false'} aria-label=${label} title=${label} style="background-color: ${color}" @click=${() => setAccent(id)}></button>`;
    }

    /** The colours the brand offers instead of its own, when it offers any. */
    private _renderAccents(): TemplateResult | typeof nothing
    {
        const presets = accentPresets();
        if (presets.length === 0) return nothing;
        return html`
            <rl-div class="rl-row rl-nowrap rl-gap-l row">
                <span class="rl-width-fill">Accent</span>
                <rl-div class="rl-row rl-gap-s swatches" role="radiogroup" aria-label="Accent">
                    ${this._renderSwatch(null, 'Default', getBrand().colors.color)}
                    ${presets.map((preset) => this._renderSwatch(preset.id, preset.label, preset.color))}
                </rl-div>
            </rl-div>`;
    }

    override render()
    {
        return html`
            ${this._renderAbout()}

            <h2>Appearance</h2>
            ${this._renderTheme()}
            ${this._renderAccents()}

            ${this.sections.map((section) => html`
                <h2>${section.title}</h2>
                ${section.rows.map((row) => this._renderRow(row))}
            `)}

            ${this.accountTitle ? html`<h2>${this.accountTitle}</h2><slot name="account"></slot>` : nothing}
        `;
    }
}

declare global
{
    interface HTMLElementTagNameMap { 'appwand-settings': SettingsPage; }
}
