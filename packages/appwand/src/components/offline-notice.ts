import { LitElement, html, css, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { icon } from '../icons.js';
import { OnlineController } from '../online.js';
import { touchStyles } from '../touch.js';

/**
 * A slim notice that the connection is gone, and nothing when it is there. Every app has it, whether or not it has
 * a service worker: an app that works offline says what still works, one that doesn't says what can't be done. The
 * frame puts it under its header. `message` is the app's own words.
 */
@customElement('appwand-offline-notice')
export class OfflineNotice extends LitElement
{
    static override styles = [touchStyles, css`
        :host { display: block; flex: none; }
        .notice {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 6px 16px;
            border-bottom: 1px solid var(--notice-border);
            background: var(--notice-bg);
            color: var(--notice-text);
            font-size: 0.8125rem;
            line-height: 1.3;
        }
    `];

    /** What the notice says. */
    @property() message = 'You are offline.';

    private readonly _online = new OnlineController(this);

    override render()
    {
        if (this._online.online) return nothing;
        return html`<div class="notice" role="status">${icon('wifiOff', '16px')}<span>${this.message}</span></div>`;
    }
}

declare global
{
    interface HTMLElementTagNameMap { 'appwand-offline-notice': OfflineNotice; }
}
