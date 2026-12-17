import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import type { HtmlTagDescriptor, Plugin, ResolvedConfig } from 'vite';
import { stageName, worksOffline } from '../brand.js';
import type { Brand, Stage } from '../brand.js';
import type { AppBuild } from '../build-info.js';
import { VERSION_FILE } from '../build-info.js';
import { versionFileOf } from '../app-update/version-file.js';
import { brandCss } from './brand-css.js';
import { makeBuild } from './build-info.js';
import { ICON_FILES, buildWebManifest } from './manifest.js';
import { serviceWorkerSource } from './service-worker.js';
import { themeInitScript } from './theme-init.js';

export { brandCss } from './brand-css.js';
export { buildWebManifest } from './manifest.js';
export type { WebManifest } from './manifest.js';
export { serviceWorkerSource } from './service-worker.js';
export { themeInitScript } from './theme-init.js';

/** The files the plugin serves in development and writes into the build. */
export const MANIFEST_FILE = 'manifest.webmanifest';
export const THEME_INIT_FILE = 'theme-init.js';
export const BRAND_CSS_FILE = 'appwand-brand.css';
export const WORKER_FILE = 'sw.js';

/** What the plugin is given. */
export interface AppwandOptions
{
    /** The app's brand file. */
    brand: Brand;
    /** Where this build runs, which adds ` (pre)` or ` (local)` to the app's name. Defaults to `APPWAND_STAGE` in the environment, else `prod`. */
    stage?: Stage;
    /** The build's version. Defaults to the `version` in the app's package.json. */
    version?: string;
}

/** The stage the environment names. */
export function stageFromEnvironment(value: string | undefined): Stage
{
    return value === 'pre' || value === 'local' ? value : 'prod';
}

/** Files left out of the worker's precache: the worker itself, the version file and what isn't the app's. */
function isPrecached(file: string): boolean
{
    return file !== WORKER_FILE && file !== VERSION_FILE && !file.endsWith('.map') && !file.endsWith('.DS_Store');
}

/** Every file under `directory`, as a path relative to it with forward slashes, in a stable order. */
function listFiles(directory: string, root = directory): string[]
{
    const files: string[] = [];
    for (const entry of readdirSync(directory).sort())
    {
        const path = join(directory, entry);
        if (statSync(path).isDirectory()) files.push(...listFiles(path, root));
        else files.push(relative(root, path).split(sep).join('/'));
    }
    return files;
}

/** A name for the files as they are: the same files give the same name, so an unchanged app gets no new worker. */
function versionOfFiles(directory: string, files: string[]): string
{
    const hash = createHash('sha256');
    for (const file of files)
    {
        hash.update(file);
        hash.update(readFileSync(join(directory, file)));
    }
    return hash.digest('hex').slice(0, 12);
}

/**
 * Appwand's Vite plugin: writes the pieces that come from the app's brand file, so there is no second copy of the name or
 * the colours to keep in step.
 *
 * - The page: `%APP_NAME%`, `%APP_SHORT_NAME%` and `%APP_DESCRIPTION%` in index.html, and in `<head>` the theme-color
 *   `<meta>`, the manifest link, the icons, the brand stylesheet and the script that sets the theme before first paint.
 * - The files, served in development and written into the build: `manifest.webmanifest`, `theme-init.js`,
 *   `appwand-brand.css` and `version.json`.
 * - `__APP_BUILD__`, the build's name, version, commit and time, which the app gives `initAppwand`.
 * - For an app that works offline (`brand.offline`, on by default), `sw.js`, a worker that holds the build's own files.
 *
 * The icons are `public/icons/*.png`, which the `appwand-icons` script makes from the mark.
 */
export function appwand(options: AppwandOptions): Plugin[]
{
    const { brand } = options;
    const stage = options.stage ?? stageFromEnvironment(process.env['APPWAND_STAGE']);
    const names = { name: stageName(brand.name, stage), shortName: stageName(brand.shortName, stage) };
    let build: AppBuild;
    let config: ResolvedConfig;

    const base = (): string => config.base.endsWith('/') ? config.base : `${config.base}/`;
    const manifest = (): string => JSON.stringify(buildWebManifest(brand, names, base()), null, 4);
    const themeInit = themeInitScript(brand);
    const css = brandCss(brand);
    const versionFile = (): string => versionFileOf(build);

    const served: Array<{ file: string; type: string; body: () => string }> = [
        { file: MANIFEST_FILE, type: 'application/manifest+json', body: manifest },
        { file: THEME_INIT_FILE, type: 'text/javascript', body: () => themeInit },
        { file: BRAND_CSS_FILE, type: 'text/css', body: () => css },
        { file: VERSION_FILE, type: 'application/json', body: versionFile },
    ];

    const placeholders = (): Record<string, string> => ({
        '%APP_NAME%': names.name,
        '%APP_SHORT_NAME%': names.shortName,
        '%APP_DESCRIPTION%': brand.description,
    });

    const headTags = (): HtmlTagDescriptor[] =>
    {
        const prefix = base();
        return [
            // The meta comes before the script, which reads it.
            { tag: 'meta', attrs: { name: 'theme-color', content: brand.themeColors.light, 'data-dark': brand.themeColors.dark, 'data-light': brand.themeColors.light }, injectTo: 'head-prepend' },
            { tag: 'script', attrs: { src: `${prefix}${THEME_INIT_FILE}` }, injectTo: 'head-prepend' },
            { tag: 'meta', attrs: { name: 'description', content: brand.description }, injectTo: 'head' },
            { tag: 'link', attrs: { rel: 'manifest', href: `${prefix}${MANIFEST_FILE}` }, injectTo: 'head' },
            { tag: 'link', attrs: { rel: 'apple-touch-icon', href: `${prefix}icons/${ICON_FILES.apple180}` }, injectTo: 'head' },
            { tag: 'meta', attrs: { name: 'mobile-web-app-capable', content: 'yes' }, injectTo: 'head' },
            { tag: 'meta', attrs: { name: 'apple-mobile-web-app-capable', content: 'yes' }, injectTo: 'head' },
            { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: names.shortName }, injectTo: 'head' },
            { tag: 'meta', attrs: { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' }, injectTo: 'head' },
            { tag: 'link', attrs: { rel: 'stylesheet', href: `${prefix}${BRAND_CSS_FILE}` }, injectTo: 'head' },
        ];
    };

    const core: Plugin = {
        name: 'appwand',
        config(userConfig)
        {
            const root = resolve(userConfig.root ?? process.cwd());
            build = makeBuild(root, names.name, options.version);
            return { define: { __APP_BUILD__: JSON.stringify(build) } };
        },
        configResolved(resolved)
        {
            config = resolved;
        },
        configureServer(server)
        {
            for (const { file, type, body } of served)
            {
                server.middlewares.use(`/${file}`, (_request, response) =>
                {
                    response.setHeader('Content-Type', type);
                    response.end(body());
                });
            }
        },
        generateBundle()
        {
            for (const { file, body } of served) this.emitFile({ type: 'asset', fileName: file, source: body() });
        },
        // The worker holds the build's files, public ones too, which are copied before the bundle is written: so it
        // is written last, from what is in the output folder.
        writeBundle(outputOptions)
        {
            if (!worksOffline(brand)) return;
            const directory = outputOptions.dir ? resolve(outputOptions.dir) : resolve(config.root, config.build.outDir);
            const files = listFiles(directory).filter(isPrecached);
            const source = serviceWorkerSource({
                cachePrefix: brand.storagePrefix,
                version: versionOfFiles(directory, files),
                base: base(),
                files: files.map((file) => `${base()}${file}`),
            });
            writeFileSync(join(directory, WORKER_FILE), source);
        },
    };

    // Before Vite's own %ENV% replacement, which would otherwise see the placeholders.
    const placeholderPlugin: Plugin = {
        name: 'appwand:placeholders',
        transformIndexHtml: {
            order: 'pre',
            handler: (html) => Object.entries(placeholders()).reduce((page, [key, value]) => page.replaceAll(key, value), html),
        },
    };

    // After Vite's own processing of the page, which would otherwise try to bundle the files the plugin serves.
    const tagsPlugin: Plugin = {
        name: 'appwand:head',
        transformIndexHtml: {
            order: 'post',
            handler: () => headTags(),
        },
    };

    return [core, placeholderPlugin, tagsPlugin];
}
