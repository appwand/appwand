import { describe, expect, it } from 'vitest';
import { itemHref, routeFromHash } from './router.js';

describe('routeFromHash', () =>
{
    it('opens Home for an empty or unknown hash', () =>
    {
        expect(routeFromHash('')).toEqual({ view: 'home' });
        expect(routeFromHash('#')).toEqual({ view: 'home' });
        expect(routeFromHash('#/nowhere')).toEqual({ view: 'home' });
    });

    it('reads the pages', () =>
    {
        expect(routeFromHash('#/home')).toEqual({ view: 'home' });
        expect(routeFromHash('#/list')).toEqual({ view: 'list' });
        expect(routeFromHash('#/settings')).toEqual({ view: 'settings' });
    });

    it('reads an item and its id', () =>
    {
        expect(routeFromHash('#/list/7')).toEqual({ view: 'item', id: '7' });
        expect(routeFromHash(itemHref('a b'))).toEqual({ view: 'item', id: 'a b' });
    });
});
