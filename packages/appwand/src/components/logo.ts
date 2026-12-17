import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { markUrlOf } from '../brand.js';
import { getBrand } from '../runtime.js';
import { touchStyles } from '../touch.js';

/**
 * The lockup: the app's mark (the brand's `markUrl`) beside its name set as text. The mark is one colour on
 * transparency, so the one file serves both themes; the name takes the page's text colour and is what a screen reader
 * gets, so the image is decorative.
 *
 * Everything is sized off the element's own font-size, which keeps the mark and the name tied to each other at any
 * size: set `font-size` on the element. The mark is drawn a little taller than the cap height so it leads the pair.
 * `stacked` puts the name under a larger mark.
 */
@customElement('appwand-logo')
export class AppwandLogo extends LitElement
{
    static override styles = [touchStyles, css`
        :host {
            display: inline-flex;
            align-items: center;
            gap: 0.375em;
            font-size: 1.125rem;
            color: var(--text);
            text-decoration: none;
        }
        :host([stacked]) {
            flex-direction: column;
            gap: 0.5em;
        }
        img {
            display: block;
            flex: none;
            width: auto;
            height: 1.333em;
        }
        :host([stacked]) img { height: 2.75em; }
        .word {
            font-weight: 600;
            line-height: 1;
            letter-spacing: -0.01em;
            white-space: nowrap;
        }
    `];

    @property({ type: Boolean, reflect: true }) stacked = false;

    override render()
    {
        const brand = getBrand();
        return html`<img src=${markUrlOf(brand)} alt="" /><span class="word" translate="no">${brand.name}</span>`;
    }
}

declare global
{
    interface HTMLElementTagNameMap { 'appwand-logo': AppwandLogo; }
}
