import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { touchStyles } from 'appwand';
import '@relayoutui/relayout';

/** A page inside the list: the compact header shows a back arrow for it, in place of the mark. */
@customElement('starter-item')
export class ItemView extends LitElement
{
    static override styles = [touchStyles, css`
        :host { display: block; min-height: 0; overflow-y: auto; }
        h1, p { margin: 0; }
        h1 { font-size: 1.5rem; }
        p { color: var(--text-muted); }
    `];

    @property() itemId = '';

    override render()
    {
        return html`
            <rl-div class="rl-column rl-gap-m rl-padding-l">
                <h1>Item ${this.itemId}</h1>
                <p>A page of its own, opened from the list. On a phone the header's back arrow returns to the list.</p>
            </rl-div>
        `;
    }
}

declare global
{
    interface HTMLElementTagNameMap { 'starter-item': ItemView; }
}
