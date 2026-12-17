import { getBrand } from './runtime.js';

/** The key a setting is kept under: the app's prefix, so two apps on one origin never share a setting. */
export function storageKey(name: string): string
{
    return `${getBrand().storagePrefix}-${name}`;
}

/** What is kept for a setting, or null when nothing is or storage is unavailable (private mode). */
export function readSetting(name: string): string | null
{
    try
    {
        return localStorage.getItem(storageKey(name));
    }
    catch (_)
    {
        return null;
    }
}

/** Keeps a setting, or forgets it when `value` is null. A blocked storage lets the choice hold until the page closes. */
export function writeSetting(name: string, value: string | null): void
{
    try
    {
        if (value === null) localStorage.removeItem(storageKey(name));
        else localStorage.setItem(storageKey(name), value);
    }
    catch (_)
    {
        // Storage is blocked: the choice applies for this visit.
    }
}
