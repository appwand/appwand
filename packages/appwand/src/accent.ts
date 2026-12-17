import type { AccentPreset } from './brand.js';
import { getBrand } from './runtime.js';
import { readSetting, writeSetting } from './storage.js';

/** Fired on `window` whenever the accent changes. Its detail is the id, or null for the brand colour. */
export const ACCENT_CHANGE = 'appwand-accent-change';

const SETTING = 'accent';

/** The presets the app offers, in the order Settings shows them. None unless the brand lists some. */
export function accentPresets(): AccentPreset[]
{
    return getBrand().accents ?? [];
}

/** Reads a stored value; anything but a preset's id (nothing stored, a stale value) is the brand colour, null. */
export function parseAccent(stored: string | null | undefined, presets: AccentPreset[]): string | null
{
    return presets.find((preset) => preset.id === stored)?.id ?? null;
}

/** The accent the user picked, or null for the brand colour. */
export function getAccent(): string | null
{
    return parseAccent(readSetting(SETTING), accentPresets());
}

function applyAccent(id: string | null): void
{
    if (id === null) document.documentElement.removeAttribute('data-accent');
    else document.documentElement.setAttribute('data-accent', id);
    window.dispatchEvent(new CustomEvent<string | null>(ACCENT_CHANGE, { detail: id }));
}

/** Shows an accent and keeps it. null goes back to the brand colour, and is kept as nothing. */
export function setAccent(id: string | null): void
{
    const accent = parseAccent(id, accentPresets());
    writeSetting(SETTING, accent);
    applyAccent(accent);
}

/** Shows the accent the user picked. Call it once, at start-up; the generated theme-init.js has done it before the first paint. */
export function initAccent(): void
{
    applyAccent(getAccent());
}
