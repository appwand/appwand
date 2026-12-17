import { describe, expect, it, vi } from 'vitest';
import { SKIP_WAITING, isNewBuildWaiting, registerWorker, takeNewBuild, workerCheck } from './worker.js';

interface FakeRegistration
{
    update: () => Promise<void>;
    installing: unknown;
    waiting: { postMessage: (message: unknown) => void } | null;
}

function container(registration: FakeRegistration | undefined, controller: object | null = {}): ServiceWorkerContainer
{
    const listeners = new Map<string, Array<() => void>>();
    return {
        controller,
        getRegistration: async () => registration,
        register: vi.fn(async () => undefined),
        addEventListener: (type: string, listener: () => void) => listeners.set(type, [...(listeners.get(type) ?? []), listener]),
        removeEventListener: () => undefined,
        dispatch: (type: string) => (listeners.get(type) ?? []).forEach((listener) => listener()),
    } as unknown as ServiceWorkerContainer;
}

describe('worker', () =>
{
    it('finds nothing where there is no service worker', async () =>
    {
        expect(await isNewBuildWaiting(undefined)).toBe(false);
        expect(await isNewBuildWaiting(container(undefined))).toBe(false);
    });

    it('finds a new build once a worker waits, while an old one serves the page', async () =>
    {
        const registration = { update: async () => undefined, installing: null, waiting: { postMessage: vi.fn() } };
        expect(await isNewBuildWaiting(container(registration))).toBe(true);
    });

    it('finds none for a page no worker serves, which came from the server', async () =>
    {
        const registration = { update: async () => undefined, installing: null, waiting: { postMessage: vi.fn() } };
        expect(await isNewBuildWaiting(container(registration, null))).toBe(false);
    });

    it('goes on with what it knows when the server cannot be asked', async () =>
    {
        const registration = {
            update: async () =>
            {
                throw new Error('offline');
            },
            installing: null,
            waiting: { postMessage: vi.fn() },
        };
        expect(await isNewBuildWaiting(container(registration))).toBe(true);
    });

    it('tells the waiting worker to take over, and reloads once it does', async () =>
    {
        const postMessage = vi.fn();
        const fake = container({ update: async () => undefined, installing: null, waiting: { postMessage } });
        const reload = vi.fn();
        await takeNewBuild(fake, reload);
        expect(postMessage).toHaveBeenCalledWith({ type: SKIP_WAITING });
        expect(reload).not.toHaveBeenCalled();
        (fake as unknown as { dispatch: (type: string) => void }).dispatch('controllerchange');
        expect(reload).toHaveBeenCalledOnce();
    });

    it('reloads at once when no worker waits any more', async () =>
    {
        const reload = vi.fn();
        await takeNewBuild(container({ update: async () => undefined, installing: null, waiting: null }), reload);
        expect(reload).toHaveBeenCalledOnce();
    });

    it('counts a build another window took as found', () =>
    {
        const fake = container(undefined);
        const found = vi.fn();
        const stop = workerCheck({ container: fake }).watch?.(found);
        (fake as unknown as { dispatch: (type: string) => void }).dispatch('controllerchange');
        expect(found).toHaveBeenCalledOnce();
        expect(stop).toBeTypeOf('function');
    });

    it('does not count the first worker taking the page that registered it', () =>
    {
        const fake = container(undefined, null);
        const found = vi.fn();
        workerCheck({ container: fake }).watch?.(found);
        const dispatch = (fake as unknown as { dispatch: (type: string) => void }).dispatch;
        dispatch('controllerchange');
        expect(found).not.toHaveBeenCalled();
        dispatch('controllerchange');
        expect(found).toHaveBeenCalledOnce();
    });

    it('registers the worker at the base, and survives a failure', async () =>
    {
        const fake = container(undefined);
        await registerWorker('/app/', fake);
        expect(fake.register).toHaveBeenCalledWith('/app/sw.js', { scope: '/app/' });
        const failing = { register: vi.fn(async () =>
        {
            throw new Error('no');
        }) } as unknown as ServiceWorkerContainer;
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        await expect(registerWorker('/', failing)).resolves.toBeUndefined();
        vi.restoreAllMocks();
    });
});
