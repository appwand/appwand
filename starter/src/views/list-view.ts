import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import { touchStyles } from 'appwand';
import '@relayoutui/relayout';
import { itemHref } from '../router.js';

/** How many items the list has: enough to scroll inside the frame on any screen. */
export const ITEM_COUNT = 30;

/** The second section: a long list, which scrolls inside the frame while the header and the tabs stay put. */
@customElement('starter-list')
export class ListView extends LitElement
{
    static override styles = [touchStyles, css`
        :host { display: block; min-height: 0; overflow-y: auto; }
        ul { margin: 0; padding: 0; list-style: none; }
        a {
            display: block;
            padding: 14px 20px;
            border-bottom: 1px solid var(--border);
            color: var(--text);
            text-decoration: none;
        }
        a:hover { background: var(--bg-sunken); }
        a:focus-visible { outline: 2px solid var(--brand); outline-offset: -2px; }
    `];

    override render()
    {
        const ids = Array.from({ length: ITEM_COUNT }, (_value, index) => String(index + 1));
        return html`<ul>${ids.map((id) => html`<li><a href=${itemHref(id)}>Item ${id}</a></li>`)}</ul>`;
    }
}

declare global
{
    interface HTMLElementTagNameMap { 'starter-list': ListView; }
}
