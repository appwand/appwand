import { afterEach, describe, expect, it, vi } from 'vitest';
import { APP_HEIGHT_PROPERTY, fitViewport, shownHeight } from './fit-viewport.js';

function stubWindow(values: { inner: number; outer: number; standalone?: boolean; touch?: number }): void
{
    vi.stubGlobal('innerHeight', values.inner);
    vi.stubGlobal('outerHeight', values.outer);
    Object.defineProperty(navigator, 'maxTouchPoints', { value: values.touch ?? 0, configurable: true });
    Object.defineProperty(navigator, 'standalone', { value: values.standalone, configurable: true });
}

describe('fitViewport', () =>
{
    afterEach(() =>
    {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
        document.documentElement.removeAttribute('style');
    });

    it('shows the height of the window in a browser tab', () =>
    {
        stubWindow({ inner: 700, outer: 800 });
        expect(shownHeight()).toBe(700);
    });

    it('shows the window\'s own height in an app on an iPhone\'s home screen', () =>
    {
        stubWindow({ inner: 700, outer: 800, standalone: true, touch: 5 });
        expect(shownHeight()).toBe(800);
    });

    it('keeps the height of a standalone app on a Mac, which has no touch screen', () =>
    {
        stubWindow({ inner: 700, outer: 800, standalone: true, touch: 0 });
        expect(shownHeight()).toBe(700);
    });

    it('sets the height on the page, and again after a resize', () =>
    {
        stubWindow({ inner: 700, outer: 800 });
        fitViewport();
        expect(document.documentElement.style.getPropertyValue(APP_HEIGHT_PROPERTY)).toBe('700px');
        vi.stubGlobal('innerHeight', 500);
        window.dispatchEvent(new Event('resize'));
        expect(document.documentElement.style.getPropertyValue(APP_HEIGHT_PROPERTY)).toBe('500px');
    });

    it('leaves a pinch-zoomed page alone', () =>
    {
        stubWindow({ inner: 700, outer: 800 });
        vi.stubGlobal('visualViewport', { scale: 2 });
        fitViewport();
        expect(document.documentElement.style.getPropertyValue(APP_HEIGHT_PROPERTY)).toBe('');
    });
});
