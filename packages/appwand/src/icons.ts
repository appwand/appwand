import { html, svg } from 'lit';
import type { SVGTemplateResult, TemplateResult } from 'lit';

/**
 * The icons the shell draws, as strokes on a 24-unit grid in `currentColor`, so they take the colour of the text they
 * sit in and follow the theme. An emoji can't: it keeps its own colours in both. An app that needs more draws its own
 * the same way and gives the frame the result (`FrameSection.icon` takes a name or a template).
 */
const SHAPES = {
    back: svg`<path d="m15 18-6-6 6-6"/>`,
    close: svg`<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,
    check: svg`<path d="M20 6 9 17l-5-5"/>`,
    plus: svg`<path d="M5 12h14"/><path d="M12 5v14"/>`,
    settings: svg`<path d="M21 4h-7"/><path d="M10 4H3"/><path d="M21 12h-9"/><path d="M8 12H3"/><path d="M21 20h-5"/><path d="M12 20H3"/><path d="M14 2v4"/><path d="M8 10v4"/><path d="M16 18v4"/>`,
    home: svg`<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>`,
    list: svg`<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>`,
    grid: svg`<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/>`,
    search: svg`<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>`,
    user: svg`<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>`,
    download: svg`<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>`,
    sync: svg`<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>`,
    more: svg`<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>`,
    external: svg`<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>`,
    wifiOff: svg`<path d="M12 20h.01"/><path d="M8.5 16.43a5 5 0 0 1 7 0"/><path d="M5 12.86a10 10 0 0 1 5.17-2.69"/><path d="M19 12.86a10 10 0 0 0-2.01-1.55"/><path d="M2 8.82a15 15 0 0 1 4.18-2.52"/><path d="M22 8.82a15 15 0 0 0-8.1-3.78"/><path d="m2 2 20 20"/>`,
    warning: svg`<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>`,
    info: svg`<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>`,
} satisfies Record<string, SVGTemplateResult>;

export type IconName = keyof typeof SHAPES;

/** The names of the icons the shell draws. */
export const ICON_NAMES = Object.keys(SHAPES) as IconName[];

/** An icon as tall as the text around it, unless a size is given. */
export function icon(name: IconName, size = '1em'): TemplateResult
{
    return html`<svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width=${size}
        height=${size}
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        style="flex:none;display:block"
    >${SHAPES[name]}</svg>`;
}

/** An icon given as a name, or as a template the app drew itself. */
export type IconLike = IconName | TemplateResult;

/** Draws an {@link IconLike} at `size`. */
export function drawIcon(value: IconLike, size = '1em'): TemplateResult
{
    return typeof value === 'string' ? icon(value, size) : value;
}
