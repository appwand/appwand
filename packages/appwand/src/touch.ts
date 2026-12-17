import { css } from 'lit';

/**
 * The app doesn't zoom: a pinch threw its layout off. On every element, a touch may pan and scroll and nothing else.
 * Every element, because WebKit starts touch-action afresh at each scroll container, and iOS blocks a pinch only where a
 * finger lands on a restricted element; iOS ignores user-scalable=no. A rule on the page doesn't reach into a shadow
 * root, so every component puts this sheet first in its styles, and theme.css has the same rule for the page itself.
 * maximum-scale=1.0 in the viewport meta does the same on Android, and keeps iOS from zooming into a focused text field.
 * Double-tap doesn't zoom either, and taps come at once: WebKit gives a page at device width and its first scale no
 * double-tap gesture. A component that needs a drag sets touch-action: none on that element after this sheet.
 * ⌘/Ctrl + and − on a computer are the browser's zoom and still work, and so does iOS's own Zoom, in its accessibility
 * settings, over the whole screen.
 */
export const touchStyles = css`
    :host, * { touch-action: pan-x pan-y; }
`;
