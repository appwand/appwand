import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { THEME_CHANGE, currentTheme, toggleTheme } from '../theme.js';
import type { Theme } from '../theme.js';
import { touchStyles } from '../touch.js';

/** A disc, half filled. One shape for both themes. */
const ICON = html`<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 256 256" aria-hidden="true"><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm8,16.37a86.4,86.4,0,0,1,16,3V212.67a86.4,86.4,0,0,1-16,3Zm32,9.26a87.81,87.81,0,0,1,16,10.54V195.83a87.81,87.81,0,0,1-16,10.54ZM40,128a88.11,88.11,0,0,1,80-87.63V215.63A88.11,88.11,0,0,1,40,128Zm160,50.54V77.46a87.82,87.82,0,0,1,0,101.08Z"></path></svg>`;

/** Switches between the light and the dark theme, and keeps the pick (`theme.ts`). */
@customElement('appwand-theme-toggle')
export class ThemeToggle extends LitElement
{
    static override styles = [touchStyles, css`
        :host { display: inline-flex; }
        button {
            display: grid;
            place-items: center;
            width: 34px;
            height: 34px;
            padding: 0;
            border: none;
            border-radius: 7px;
            background: none;
            color: var(--text-muted);
            cursor: pointer;
            transition: color 0.15s, background 0.15s;
        }
        button:hover { color: var(--text); background: var(--bg-sunken); }
        button:focus-visible { outline: 2px solid var(--brand); outline-offset: 1px; }
    `];

    @state() private _theme: Theme = currentTheme();

    override connectedCallback(): void
    {
        super.connectedCallback();
        this._theme = currentTheme();
        window.addEventListener(THEME_CHANGE, this._handleChange);
    }

    override disconnectedCallback(): void
    {
        window.removeEventListener(THEME_CHANGE, this._handleChange);
        super.disconnectedCallback();
    }

    private readonly _handleChange = (): void =>
    {
        this._theme = currentTheme();
    };

    override render()
    {
        const next = this._theme === 'dark' ? 'light' : 'dark';
        return html`
            <button type="button" aria-label="Switch to the ${next} theme" title="Switch to the ${next} theme" @click=${toggleTheme}>
                ${ICON}
            </button>
        `;
    }
}

declare global
{
    interface HTMLElementTagNameMap { 'appwand-theme-toggle': ThemeToggle; }
}
