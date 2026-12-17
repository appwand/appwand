import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEST_BRAND } from '../test-support.js';
import { brandCss } from './brand-css.js';
import { makeBuild, packageVersion } from './build-info.js';
import { appwand, stageFromEnvironment } from './index.js';
import { buildWebManifest } from './manifest.js';
import { serviceWorkerSource } from './service-worker.js';
import { themeInitScript } from './theme-init.js';

const NAMES = { name: 'Test (pre)', shortName: 'Test (pre)' };

describe('manifest', () =>
{
    it('makes the app installable: standalone, opening at the base, with the three icons', () =>
    {
        const manifest = buildWebManifest(TEST_BRAND, NAMES, '/app/');
        expect(manifest).toMatchObject({ id: '/app/', start_url: '/app/', scope: '/app/', display: 'standalone', name: 'Test (pre)' });
        expect(manifest.icons.map((icon) => [icon.src, icon.sizes, icon.purpose])).toEqual([
            ['/app/icons/icon-192.png', '192x192', 'any'],
            ['/app/icons/icon-512.png', '512x512', 'any'],
            ['/app/icons/icon-maskable-512.png', '512x512', 'maskable'],
        ]);
    });

    it('takes its colours from the brand\'s theme colours', () =>
    {
        const manifest = buildWebManifest(TEST_BRAND, NAMES);
        expect(manifest.theme_color).toBe(TEST_BRAND.themeColors.light);
        expect(manifest.background_color).toBe(TEST_BRAND.themeColors.light);
    });
});

describe('theme-init.js', () =>
{
    function run(script: string, storage: Record<string, string>, prefersDark: boolean): { theme: string | null; accent: string | null; color: string | null }
    {
        document.documentElement.removeAttribute('data-theme');
        document.documentElement.removeAttribute('data-accent');
        document.head.innerHTML = '<meta name="theme-color" content="#f5f8fb" data-dark="#171a1f" data-light="#f5f8fb">';
        localStorage.clear();
        for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
        vi.stubGlobal('matchMedia', () => ({ matches: prefersDark }));
        new Function(script)();
        vi.unstubAllGlobals();
        return {
            theme: document.documentElement.getAttribute('data-theme'),
            accent: document.documentElement.getAttribute('data-accent'),
            color: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null,
        };
    }

    afterEach(() => localStorage.clear());

    it('follows the system when nothing is stored', () =>
    {
        const script = themeInitScript(TEST_BRAND);
        expect(run(script, {}, true)).toEqual({ theme: 'dark', accent: null, color: '#171a1f' });
        expect(run(script, {}, false)).toEqual({ theme: 'light', accent: null, color: '#f5f8fb' });
    });

    it('puts the stored pick before the system, under the app\'s prefix', () =>
    {
        const script = themeInitScript(TEST_BRAND);
        expect(run(script, { 'test-theme': 'light' }, true).theme).toBe('light');
        expect(run(script, { 'other-theme': 'light' }, true).theme).toBe('dark');
    });

    it('sets only an accent the brand lists', () =>
    {
        const script = themeInitScript(TEST_BRAND);
        expect(run(script, { 'test-accent': 'green' }, false).accent).toBe('green');
        expect(run(script, { 'test-accent': 'pink' }, false).accent).toBeNull();
    });
});

describe('brand stylesheet', () =>
{
    it('sets the roles on the root, and the dark text colour under the dark theme', () =>
    {
        const css = brandCss(TEST_BRAND);
        expect(css).toContain(':root {\n    --brand: #7376da;\n    --brand-on: #0d0e26;\n    --brand-text: #5a5dc9;\n}');
        expect(css).toContain("[data-theme='dark'] {\n    --brand-text: #8588e2;\n}");
    });

    it('has a block for each accent, with its own dark text colour', () =>
    {
        const css = brandCss(TEST_BRAND);
        expect(css).toContain("[data-accent='green'] {\n    --brand: #2f9e6b;");
        expect(css).toContain("[data-theme='dark'][data-accent='green'] {\n    --brand-text: #4fc08a;\n}");
        expect(css).toContain("[data-accent='orange']");
    });

    it('has no accent blocks when the brand lists none', () =>
    {
        const { accents: _accents, ...plain } = TEST_BRAND;
        expect(brandCss(plain)).not.toContain('data-accent');
    });
});

describe('service worker', () =>
{
    const source = serviceWorkerSource({ cachePrefix: 'test', version: 'abc', base: '/', files: ['/index.html', '/assets/app.js'] });

    it('holds exactly the files it is given, in a cache named by the version', () =>
    {
        expect(source).toContain('const CACHE = "test-shell-abc";');
        expect(source).toContain('const FILES = ["/index.html","/assets/app.js"];');
    });

    it('is valid JavaScript that waits to take over until told', () =>
    {
        expect(() => new Function(source)).not.toThrow();
        expect(source).toContain("'SKIP_WAITING'");
        expect(source).toContain('self.skipWaiting()');
        expect(source).not.toMatch(/install'[\s\S]{0,200}skipWaiting/);
    });

    it('answers a navigation with the app\'s own page', () =>
    {
        expect(source).toContain("request.mode === 'navigate'");
        expect(source).toContain("caches.match(BASE + 'index.html')");
    });
});

describe('build info', () =>
{
    it('reads the version from package.json, and falls back where there is none', () =>
    {
        const directory = mkdtempSync(join(tmpdir(), 'appwand-'));
        try
        {
            expect(packageVersion(directory)).toBe('0.0.0');
            writeFileSync(join(directory, 'package.json'), JSON.stringify({ version: '3.4.5' }));
            expect(packageVersion(directory)).toBe('3.4.5');
            const build = makeBuild(directory, 'Test (local)');
            expect(build).toMatchObject({ name: 'Test (local)', version: '3.4.5', commit: 'dev' });
            expect(Number.isNaN(Date.parse(build.builtAt))).toBe(false);
        }
        finally
        {
            rmSync(directory, { recursive: true, force: true });
        }
    });

    it('reads the stage from the environment', () =>
    {
        expect(stageFromEnvironment('pre')).toBe('pre');
        expect(stageFromEnvironment('local')).toBe('local');
        expect(stageFromEnvironment('nonsense')).toBe('prod');
        expect(stageFromEnvironment(undefined)).toBe('prod');
    });
});

describe('plugin', () =>
{
    const plugins = appwand({ brand: TEST_BRAND, stage: 'pre', version: '9.9.9' });
    const [core, placeholders, head] = plugins;

    it('gives the three plugins in order', () =>
    {
        expect(plugins.map((plugin) => plugin.name)).toEqual(['appwand', 'appwand:placeholders', 'appwand:head']);
    });

    it('defines the build with the stage\'s name', () =>
    {
        const config = (core?.config as (config: { root?: string }) => { define: Record<string, string> })({ root: tmpdir() });
        const build = JSON.parse(config.define['__APP_BUILD__'] ?? '{}') as { name: string; version: string };
        expect(build).toMatchObject({ name: 'Test (pre)', version: '9.9.9' });
    });

    it('puts the brand into the page\'s placeholders', () =>
    {
        const hook = placeholders?.transformIndexHtml as { handler: (html: string) => string };
        expect(hook.handler('<title>%APP_NAME%</title><b>%APP_SHORT_NAME%</b><i>%APP_DESCRIPTION%</i>'))
            .toBe('<title>Test (pre)</title><b>Test (pre)</b><i>An app for tests.</i>');
    });

    it('writes the head tags, the meta before the script that reads it', () =>
    {
        (core?.configResolved as (config: unknown) => void)({ base: '/', root: tmpdir(), build: { outDir: 'dist' } });
        const hook = head?.transformIndexHtml as { handler: () => Array<{ tag: string; attrs: Record<string, string> }> };
        const tags = hook.handler();
        const prepended = tags.slice(0, 2);
        expect(prepended.map((tag) => tag.tag)).toEqual(['meta', 'script']);
        expect(prepended[0]?.attrs).toMatchObject({ name: 'theme-color', 'data-dark': '#171a1f', 'data-light': '#f5f8fb' });
        const hrefs = tags.map((tag) => tag.attrs['href'] ?? tag.attrs['src']).filter(Boolean);
        expect(hrefs).toEqual(['/theme-init.js', '/manifest.webmanifest', '/icons/apple-touch-icon.png', '/appwand-brand.css']);
    });

    it('writes a worker holding the build, without the worker, the version file or the maps', () =>
    {
        const directory = mkdtempSync(join(tmpdir(), 'appwand-build-'));
        try
        {
            mkdirSync(join(directory, 'assets'));
            for (const file of ['index.html', 'assets/app.js', 'assets/app.js.map', 'version.json', 'mark.svg'])
            {
                writeFileSync(join(directory, file), file);
            }
            (core?.configResolved as (config: unknown) => void)({ base: '/', root: directory, build: { outDir: 'dist' } });
            (core?.writeBundle as unknown as (options: { dir: string }) => void)({ dir: directory });
            const worker = readFileSync(join(directory, 'sw.js'), 'utf8');
            expect(worker).toContain('"/assets/app.js"');
            expect(worker).toContain('"/index.html"');
            expect(worker).toContain('"/mark.svg"');
            expect(worker).not.toContain('app.js.map');
            expect(worker).not.toContain('version.json');
        }
        finally
        {
            rmSync(directory, { recursive: true, force: true });
        }
    });

    it('writes no worker for an app that does not work offline', () =>
    {
        const [offlineCore] = appwand({ brand: { ...TEST_BRAND, offline: false } });
        const directory = mkdtempSync(join(tmpdir(), 'appwand-build-'));
        try
        {
            (offlineCore?.configResolved as (config: unknown) => void)({ base: '/', root: directory, build: { outDir: 'dist' } });
            (offlineCore?.writeBundle as unknown as (options: { dir: string }) => void)({ dir: directory });
            expect(() => readFileSync(join(directory, 'sw.js'))).toThrow();
        }
        finally
        {
            rmSync(directory, { recursive: true, force: true });
        }
    });
});
