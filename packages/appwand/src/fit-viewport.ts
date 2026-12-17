/** What iOS also moves the page for: a text field with focus, which it brings above the keyboard. */
const TEXT_ENTRY = 'input, textarea, [contenteditable="true"]';

/** The custom property the page's height is set in; theme.css sizes the body with it. */
export const APP_HEIGHT_PROPERTY = '--appwand-app-height';

/**
 * The height the app is shown at. An app added to an iPhone's home screen takes the whole window, under the
 * translucent status bar, but until the first turn of the phone iOS leaves the bar out of `innerHeight`, which would
 * leave a strip under the tab bar: the window's own height is right there. `standalone` is iOS's own, true in such an
 * app, and true too in an app added to a Mac's Dock, whose window height counts its title bar: there, as in a browser
 * tab, `innerHeight` is the height shown. Only the iPhone and the iPad have a touch screen.
 */
export function shownHeight(): number
{
    const homeScreen = (navigator as Navigator & { standalone?: boolean }).standalone === true && navigator.maxTouchPoints > 0;
    return homeScreen ? Math.max(innerHeight, outerHeight) : innerHeight;
}

/**
 * Keeps the app on the screen in an app added to an iPhone's home screen. The page never scrolls itself, but iOS can
 * still move it, as it does to bring a focused text field above the keyboard, so it goes back to the top once moved.
 * The page takes the height shown (`--appwand-app-height`), again after each turn. A focused text field is left where
 * iOS put it, until it loses focus, and a pinch-zoomed page is left alone. Call it once, at start-up.
 */
export function fitViewport(): void
{
    const root = document.documentElement;
    const fit = (): void =>
    {
        // Pinch-zoomed, innerHeight is the zoomed height, and moving the page is the point.
        if (window.visualViewport && window.visualViewport.scale !== 1) return;
        root.style.setProperty(APP_HEIGHT_PROPERTY, `${shownHeight()}px`);
        const moved = scrollX !== 0 || scrollY !== 0;
        if (moved && !document.activeElement?.closest(TEXT_ENTRY)) scrollTo(0, 0);
    };

    fit();
    addEventListener('resize', fit);
    addEventListener('scroll', fit);
    // A turn while a field had focus left the page where iOS put it: it goes back once the field lets go. After the
    // event, so that focus moving on to another field still counts as a field.
    addEventListener('focusout', () => setTimeout(fit));
}
