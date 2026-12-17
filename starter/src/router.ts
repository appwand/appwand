/** The pages of the starter. Settings is a page like the rest, reached by a link. */
export type Route =
    | { view: 'home' }
    | { view: 'list' }
    | { view: 'item'; id: string }
    | { view: 'settings' };

export const HOME = '#/home';
export const LIST = '#/list';
export const SETTINGS = '#/settings';

export function itemHref(id: string): string
{
    return `${LIST}/${id}`;
}

/** The page a hash names. An empty or unknown hash is Home. */
export function routeFromHash(hash: string): Route
{
    const [, first, second] = hash.split('/');
    if (first === 'settings') return { view: 'settings' };
    if (first === 'list' && second) return { view: 'item', id: decodeURIComponent(second) };
    if (first === 'list') return { view: 'list' };
    return { view: 'home' };
}
