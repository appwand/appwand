import { LitElement, html, css, nothing } from 'lit';
import type { TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import '@relayoutui/relayout';
import { drawIcon, icon } from '../icons.js';
import type { IconLike } from '../icons.js';
import { markUrlOf } from '../brand.js';
import { COMPACT_QUERY, MediaQueryController } from '../media-query-controller.js';
import { getBrand } from '../runtime.js';
import { TOAST_EVENT, TOAST_MS } from '../toast.js';
import type { ToastDetail } from '../toast.js';
import { touchStyles } from '../touch.js';
import './logo.js';
import './offline-notice.js';

/** The most sections the bar of tabs holds on a compact window: more don't fit a phone. */
export const MAX_TABS = 5;

/** A section of the app: an entry of the rail on a regular window, and a tab on a compact one. */
export interface FrameSection
{
    /** Where it goes: a hash route, such as `#/notes`. */
    href: string;
    label: string;
    /** One of the shell's icons by name, or a template the app drew. */
    icon: IconLike;
    current: boolean;
}

/**
 * Where the compact header's back arrow goes, and what it says to a screen reader. `icon` draws it as another sign,
 * such as a cross for Cancel. `follow` goes there in place of the link on a plain click, as when the page left should
 * leave the history too; a click with a modifier opens the link as any link does.
 */
export interface FrameBack
{
    href: string;
    label: string;
    icon?: IconLike;
    follow?: (href: string) => void;
}

/**
 * Where Settings opens, and whether it is open: a button in the header, on a regular window and a compact one alike.
 * `newBuild` puts a dot on it, which says a new version is ready (Settings' About).
 */
export interface FrameSettings
{
    href: string;
    current: boolean;
    newBuild: boolean;
}

/**
 * What the app sits in, filled with its `sections`. The frame is the whole window and never scrolls: the open section
 * scrolls inside it, so nothing slides under the header or the bar of tabs.
 *
 * A header runs across the top of both layouts, with the app's brand at its left and Settings at its right. On a
 * regular window the header holds the lockup, the `middle` slot, the `end` slot, Settings and the `account` slot, and
 * a rail of the sections runs down the left, each icon over its label; the rail only navigates. On a compact window,
 * 719px and under, the header holds the mark and the section's `heading` (or a back arrow in place of the mark), the
 * `actions` slot, the `end` slot and Settings, and a bar of tabs runs along the bottom with the sections, at most five
 * (`MAX_TABS`). Relayout lays out each structure, and `MediaQueryController` picks one, since Relayout has no breakpoints.
 *
 * The open section is the default slot. The `actions` slot goes in the compact header, for the open section's own
 * buttons, which a regular window shows in the section itself. The frame owns what is about the whole app and not a
 * section: Settings, the offline notice under the header, and the message at the bottom that a section asks for with a
 * `toast` event (`toast.ts`).
 */
@customElement('appwand-frame')
export class Frame extends LitElement
{
    static override styles = [touchStyles, css`
        *, *::before, *::after { box-sizing: border-box; }
        :host {
            display: block;
            height: 100%;
            overflow: hidden;
            padding-left: env(safe-area-inset-left);
            padding-right: env(safe-area-inset-right);
            background: var(--bg);
            color: var(--text);
        }
        a { color: inherit; text-decoration: none; }
        button { font: inherit; }

        /* ── Headers ── */
        .bar {
            flex: none;
            height: calc(48px + env(safe-area-inset-top));
            padding-top: env(safe-area-inset-top);
            background: var(--chrome);
            border-bottom: 1px solid var(--border);
        }
        .cbar {
            flex: none;
            min-height: calc(56px + env(safe-area-inset-top));
            padding-top: env(safe-area-inset-top);
            background: var(--chrome);
            border-bottom: 1px solid var(--border);
        }
        .cbar h1 { margin: 0; overflow: hidden; font-size: 1.125rem; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
        .mark { display: block; flex: none; width: 24px; height: auto; margin: 0 4px 0 8px; }
        .icon-btn {
            display: block;
            flex: none;
            width: 44px;
            height: 44px;
            padding: 0;
            border: none;
            border-radius: 8px;
            background: none;
            color: var(--text-muted);
            cursor: pointer;
        }
        .icon-btn:hover { background: var(--bg-sunken); color: var(--text); }
        .icon-btn[aria-current='page'] { color: var(--brand-text); }
        .icon-btn:focus-visible, .rail-item:focus-visible, .tab:focus-visible {
            outline: 2px solid var(--brand);
            outline-offset: 2px;
        }

        /* ── The open section ──
           It scrolls here, inside the frame, so the page never does. A section that fits never scrolls; one that has
           scroll areas of its own sets height: 100% and keeps its header and its footer in place. */
        .content {
            flex: 1 1 0;
            min-width: 0;
            min-height: 0;
            overflow-y: auto;
            overscroll-behavior: contain;
        }

        /* ── The rail of sections ── */
        .rail {
            flex: none;
            width: 76px;
            padding: 10px 0;
            background: var(--chrome);
            border-right: 1px solid var(--border);
        }
        .rail-item {
            display: block;
            width: 64px;
            padding: 6px 0;
            border-radius: 10px;
            color: var(--text-muted);
            font-size: 0.6875rem;
            line-height: 1.2;
        }
        .rail-item:hover { color: var(--text); }
        .rail-item .pill { width: 44px; height: 30px; border-radius: 15px; }
        .rail-item[aria-current='page'] { color: var(--brand-text); font-weight: 600; }
        .rail-item[aria-current='page'] .pill { background: color-mix(in srgb, var(--brand) 16%, transparent); }

        /* ── The bar of tabs ── */
        .tabs {
            flex: none;
            background: var(--chrome);
            border-top: 1px solid var(--border);
            padding-bottom: env(safe-area-inset-bottom);
        }
        .tab {
            display: block;
            padding: 8px 0 6px;
            color: var(--text-muted);
            font-size: 0.6875rem;
        }
        .tab .pill { width: 52px; height: 28px; border-radius: 14px; }
        .tab[aria-current='page'] { color: var(--brand-text); font-weight: 600; }
        .tab[aria-current='page'] .pill { background: color-mix(in srgb, var(--brand) 16%, transparent); }

        /*
         * On Settings, a new version is ready: a still dot at the corner of its icon, ringed in what is behind it so it
         * cuts the icon's lines cleanly. Relayout lets a frame's child scroll, which would clip it.
         */
        .dotted { position: relative; display: inline-block; overflow: visible; line-height: 0; }
        .dot {
            position: absolute;
            top: -3px;
            right: -3px;
            width: 7px;
            height: 7px;
            border: 1.5px solid var(--chrome);
            border-radius: 50%;
            background: var(--brand);
            box-sizing: content-box;
        }
        .icon-btn:hover .dot { border-color: var(--bg-sunken); }

        /* ── The message at the bottom ── */
        .toast {
            position: fixed;
            left: 50%;
            bottom: calc(24px + env(safe-area-inset-bottom));
            z-index: 80;
            display: flex;
            align-items: center;
            gap: 14px;
            max-width: calc(100vw - 32px);
            padding: 10px 16px;
            border-radius: 10px;
            background: var(--text);
            color: var(--bg);
            font-size: 0.875rem;
            box-shadow: var(--shadow-dialog);
            transform: translateX(-50%);
        }
        /* On a compact window it clears the bar of tabs. */
        .toast.up { bottom: calc(84px + env(safe-area-inset-bottom)); }
        .toast button { padding: 0; border: none; background: none; color: inherit; font-weight: 700; text-decoration: underline; cursor: pointer; }
        .toast button:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
    `];

    /** The app's sections, in the rail and in the tabs. */
    @property({ attribute: false }) sections: FrameSection[] = [];
    @property({ attribute: false }) settings: FrameSettings = { href: '#/settings', current: false, newBuild: false };
    /** The open section's name, for the compact header. */
    @property() heading = '';
    /** The compact header's back arrow (`FrameBack`). The mark shows without it. */
    @property({ attribute: false }) back: FrameBack | undefined;
    /** What the offline notice says, in the app's own words. */
    @property({ attribute: 'offline-message' }) offlineMessage = 'You are offline.';

    @state() private _message: ToastDetail | null = null;

    private readonly _compact = new MediaQueryController(this, COMPACT_QUERY);
    private _messageTimer: number | undefined;

    override connectedCallback(): void
    {
        super.connectedCallback();
        this.addEventListener(TOAST_EVENT, this._handleToast);
    }

    override disconnectedCallback(): void
    {
        this.removeEventListener(TOAST_EVENT, this._handleToast);
        window.clearTimeout(this._messageTimer);
        super.disconnectedCallback();
    }

    private readonly _handleToast = (event: Event): void =>
    {
        this._message = (event as CustomEvent<ToastDetail>).detail;
        window.clearTimeout(this._messageTimer);
        this._messageTimer = window.setTimeout(() =>
        {
            this._message = null;
        }, TOAST_MS);
    };

    /** The back link's plain click, given to its `follow` when it has one. */
    private _followBack(event: MouseEvent, back: FrameBack): void
    {
        if (!back.follow || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        back.follow(back.href);
    }

    // ── What every window has ──────────────────────────────────────────────────

    /** Settings' icon, with the dot when a new version is ready. */
    private _settingsIcon(): TemplateResult
    {
        if (!this.settings.newBuild) return icon('settings', '22px');
        return html`<span class="dotted">${icon('settings', '22px')}<span class="dot"></span></span>`;
    }

    /** Settings' button: in the header of a regular window and of a compact one. */
    private _renderSettings(): TemplateResult
    {
        const settings = this.settings;
        // The dot can't be seen by a screen reader, so the label says what it says.
        const label = settings.newBuild ? 'Settings, a new version is available' : 'Settings';
        return html`
            <a class="icon-btn" href=${settings.href} aria-current=${settings.current ? 'page' : 'false'} aria-label=${label} title="Settings">
                <rl-div class="rl-frame">${this._settingsIcon()}</rl-div>
            </a>`;
    }

    private _renderToast(): TemplateResult | typeof nothing
    {
        const message = this._message;
        if (!message) return nothing;
        return html`
            <div class="toast ${this._compact.matches ? 'up' : ''}" role="status">
                ${message.text}
                ${message.action ? html`<button type="button" @click=${() =>
                {
                    message.action?.run();
                    this._message = null;
                }}>${message.action.label}</button>` : nothing}
            </div>`;
    }

    // ── Regular window ─────────────────────────────────────────────────────────

    private _renderRailItem(section: FrameSection): TemplateResult
    {
        return html`
            <a class="rail-item" href=${section.href} aria-current=${section.current ? 'page' : 'false'}>
                <rl-div class="rl-column rl-align-center rl-gap-xs"><rl-div class="rl-frame pill">${drawIcon(section.icon, '20px')}</rl-div>${section.label}</rl-div>
            </a>`;
    }

    private _renderRegular(): TemplateResult
    {
        return html`
            <rl-div class="rl-column rl-height-full">
                <rl-div class="rl-row rl-nowrap rl-gap-m rl-padding-x-xl bar">
                    <appwand-logo></appwand-logo>
                    <rl-div class="rl-row rl-nowrap rl-width-fill"><slot name="middle"></slot></rl-div>
                    <slot name="end"></slot>
                    ${this._renderSettings()}
                    <slot name="account"></slot>
                </rl-div>
                <appwand-offline-notice message=${this.offlineMessage}></appwand-offline-notice>
                <rl-div class="rl-row rl-nowrap rl-align-stretch rl-height-fill">
                    <nav class="rail" aria-label="Sections">
                        <rl-div class="rl-column rl-align-center rl-gap-xs">${this.sections.map((section) => this._renderRailItem(section))}</rl-div>
                    </nav>
                    <div class="content"><slot></slot></div>
                </rl-div>
            </rl-div>
        `;
    }

    // ── Compact window ─────────────────────────────────────────────────────────

    private _renderTab(tab: FrameSection): TemplateResult
    {
        return html`
            <a class="tab rl-width-fill" href=${tab.href} aria-current=${tab.current ? 'page' : 'false'}>
                <rl-div class="rl-column rl-align-center rl-gap-xs"><rl-div class="rl-frame pill">${drawIcon(tab.icon, '20px')}</rl-div>${tab.label}</rl-div>
            </a>`;
    }

    private _renderCompact(): TemplateResult
    {
        const back = this.back;
        return html`
            <rl-div class="rl-column rl-height-full">
                <rl-div class="rl-row rl-nowrap rl-gap-xs rl-padding-x-s cbar">
                    ${back
                        ? html`<a class="icon-btn" href=${back.href} aria-label=${back.label} @click=${(event: MouseEvent) => this._followBack(event, back)}><rl-div class="rl-frame">${drawIcon(back.icon ?? 'back', '22px')}</rl-div></a>`
                        : html`<img class="mark" src=${markUrlOf(getBrand())} alt="" />`}
                    <h1 class="rl-width-fill">${this.heading}</h1>
                    <slot name="actions"></slot>
                    <slot name="end"></slot>
                    ${this._renderSettings()}
                </rl-div>
                <appwand-offline-notice message=${this.offlineMessage}></appwand-offline-notice>
                <div class="content"><slot></slot></div>
                <nav class="tabs" aria-label="Sections">
                    <rl-div class="rl-row rl-nowrap">${this.sections.slice(0, MAX_TABS).map((tab) => this._renderTab(tab))}</rl-div>
                </nav>
            </rl-div>
        `;
    }

    override render()
    {
        return html`${this._compact.matches ? this._renderCompact() : this._renderRegular()}${this._renderToast()}`;
    }
}

declare global
{
    interface HTMLElementTagNameMap { 'appwand-frame': Frame; }
}
