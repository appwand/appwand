#!/usr/bin/env node
/**
 * Builds the app's PNG icons from its mark: the manifest's 192 px and 512 px icons, a maskable 512 px one, and the
 * 180 px icon iOS uses for Add to Home Screen. Each is the mark on the page colour of the brand's light theme (or
 * its dark theme, with --background dark).
 *
 * The maskable icon keeps the mark inside the circle every launcher's mask keeps (the central 80% of the icon), so a
 * crop touches none of it. The others aren't cropped, and hold the mark larger, with half the margin.
 *
 * Rendering is done by headless Chrome, the renderer the artwork has to survive anyway. Set CHROME_PATH if it isn't in
 * a usual place. Shrinking the 512 px picture to the smaller sizes uses macOS's sips.
 *
 * Usage, from the app's folder:
 *
 *     npx appwand-icons [--brand src/brand.ts] [--mark public/mark.svg] [--out public/icons] [--background light|dark]
 *
 * The brand file is read as the app reads it: a module that exports `brand` (src/brand.ts), which Node loads as
 * TypeScript, so keep it to plain values and type-only imports.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * The mark's height as a share of the icon. In the maskable icon the mark is a disc inside the 40%-radius safe circle
 * with a little to spare. The plain icons aren't cropped, and halve that margin: with the maskable one's, the disc
 * looked small.
 */
export const MASKABLE_MARK_SHARE = 0.74;
export const PLAIN_MARK_SHARE = 0.87;

/** The icons, by the file names the manifest and the page's tags use (the plugin's `ICON_FILES`). */
export const ICONS = [
    { file: 'icon-192.png', size: 192, share: PLAIN_MARK_SHARE },
    { file: 'icon-512.png', size: 512, share: PLAIN_MARK_SHARE },
    { file: 'icon-maskable-512.png', size: 512, share: MASKABLE_MARK_SHARE },
    { file: 'apple-touch-icon.png', size: 180, share: PLAIN_MARK_SHARE },
];

/**
 * Chrome won't shoot anything smaller than about 300 px: a 180 px icon came out as a 300 px picture (or, in a small
 * window, as the corner of a wider page, a plain square). So every icon is drawn at this size, and the ones that are
 * smaller are shrunk from it.
 */
export const CANVAS = 512;

const CHROME_CANDIDATES = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
].filter(Boolean);

export function findChrome()
{
    const found = CHROME_CANDIDATES.find((candidate) => fs.existsSync(candidate));
    if (!found) throw new Error('Chrome not found. Set CHROME_PATH to its executable.');
    return found;
}

/** The mark's width over its height, from its viewBox. */
export function markAspect(svg, file = 'the mark')
{
    const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1];
    const [, , width, height] = (viewBox ?? '').split(/\s+/).map(Number);
    if (!(width > 0 && height > 0)) throw new Error(`No usable viewBox in ${file}`);
    return width / height;
}

/**
 * The page drawn for one icon. The mark is inline rather than an <img>: an image loads after the page, and a
 * screenshot taken before it arrived gave the smaller icons as plain squares.
 */
export function iconPage(svg, aspect, share, background)
{
    const height = CANVAS * share;
    const mark = svg.replace(/<\?xml[^>]*>/, '').replace(/<svg\b/, '<svg class="mark"');
    return `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;width:${CANVAS}px;height:${CANVAS}px;overflow:hidden;background:${background}}
.mark{position:absolute;left:50%;top:50%;width:${height * aspect}px;height:${height}px;transform:translate(-50%,-50%)}
</style>${mark}`;
}

/** Resizes a PNG in place with macOS's sips, which is what this script already assumes for Chrome's path. */
function shrink(file, size)
{
    try
    {
        execFileSync('sips', ['-z', String(size), String(size), file], { stdio: 'ignore' });
    }
    catch (error)
    {
        throw new Error(`Couldn't shrink ${file} to ${size} px: this needs macOS's sips. ${error.message}`);
    }
}

function render(chrome, scratch, outDir, svg, aspect, background, { file, size, share })
{
    const html = path.join(scratch, `${file}.html`);
    fs.writeFileSync(html, iconPage(svg, aspect, share, background));
    const out = path.join(outDir, file);
    execFileSync(chrome, [
        '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
        '--virtual-time-budget=2000', `--window-size=${CANVAS},${CANVAS}`, `--screenshot=${out}`, pathToFileURL(html).href,
    ], { stdio: 'ignore' });
    if (size < CANVAS) shrink(out, size);
    console.log(`${path.relative(process.cwd(), out)}  ${size}x${size}`);
}

/** The options of the command line: `--name value` pairs. */
export function parseArguments(argv)
{
    const options = { brand: 'src/brand.ts', mark: 'public/mark.svg', out: 'public/icons', background: 'light' };
    for (let index = 0; index < argv.length; index += 2)
    {
        const name = argv[index]?.replace(/^--/, '');
        const value = argv[index + 1];
        if (!name || !(name in options) || value === undefined) throw new Error(`Unknown or incomplete option: ${argv[index]}`);
        options[name] = value;
    }
    if (options.background !== 'light' && options.background !== 'dark') throw new Error('--background is light or dark.');
    return options;
}

async function main()
{
    const options = parseArguments(process.argv.slice(2));
    const { brand } = await import(pathToFileURL(path.resolve(options.brand)).href);
    if (!brand?.themeColors) throw new Error(`${options.brand} has to export a brand with themeColors.`);
    const markFile = path.resolve(options.mark);
    const svg = fs.readFileSync(markFile, 'utf8');
    const aspect = markAspect(svg, markFile);
    const outDir = path.resolve(options.out);
    const chrome = findChrome();
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'appwand-icons-'));
    fs.mkdirSync(outDir, { recursive: true });
    try
    {
        for (const icon of ICONS) render(chrome, scratch, outDir, svg, aspect, brand.themeColors[options.background], icon);
    }
    finally
    {
        fs.rmSync(scratch, { recursive: true, force: true });
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href)
{
    main().catch((error) =>
    {
        console.error(error.message);
        process.exit(1);
    });
}
