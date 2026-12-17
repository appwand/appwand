import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import { touchStyles } from 'appwand';
import '@relayoutui/relayout';
import { LIST, SETTINGS } from '../router.js';

/** The first of the starter's two sections: what the shell gives an app, with a way into the other pages. */
@customElement('starter-home')
export class HomeView extends LitElement
{
    static override styles = [touchStyles, css`
        :host { display: block; min-height: 0; overflow-y: auto; }
        h1, h2, p { margin: 0; }
        h1 { font-size: 1.5rem; }
        h2 { font-size: 1rem; }
        p, li { color: var(--text-muted); }
        .card {
            border: 1px solid var(--border);
            border-radius: var(--radius-lg);
            background: var(--bg-elev);
            box-shadow: var(--shadow-card);
        }
        ul { margin: 0; padding-left: 1.25rem; }
        a { color: var(--brand-text); }
    `];

    override render()
    {
        return html`
            <rl-div class="rl-column rl-gap-l rl-padding-l">
                <h1>Welcome</h1>
                <p>This is the starter app on the Appwand shell. Everything around this page is the shell's: the header, the rail or the tabs, Settings and the messages.</p>
                <rl-div class="rl-column rl-gap-s rl-padding-l card">
                    <h2>Try it</h2>
                    <ul>
                        <li>Resize the window: the rail becomes a bar of tabs under 720px.</li>
                        <li>Open the <a href=${LIST}>list</a> and an item in it: the page itself never scrolls, only the section does.</li>
                        <li>Open <a href=${SETTINGS}>Settings</a> and switch the theme.</li>
                        <li>Go offline: a notice appears under the header.</li>
                    </ul>
                </rl-div>
            </rl-div>
        `;
    }
}

declare global
{
    interface HTMLElementTagNameMap { 'starter-home': HomeView; }
}
