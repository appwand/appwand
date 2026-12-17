/** A short message for the bottom of the app, with one thing to do about it, such as Undo. */
export interface ToastDetail
{
    text: string;
    action?: { label: string; run: () => void };
}

/** How long the frame shows a message, and so how long its action, such as Undo, can be pressed. */
export const TOAST_MS = 6000;

/** The event a message travels in. */
export const TOAST_EVENT = 'toast';

/** Shows a message at the bottom of the app, from any view in it. The frame shows it, and takes it down after a while. */
export function toast(from: HTMLElement, detail: ToastDetail): void
{
    from.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, { detail, bubbles: true, composed: true }));
}
