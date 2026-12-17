// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(new URL('../scripts/build-icons.mjs', import.meta.url));

interface IconScript
{
    ICONS: Array<{ file: string; size: number; share: number }>;
    markAspect(svg: string, file?: string): number;
    iconPage(svg: string, aspect: number, share: number, background: string): string;
    parseArguments(argv: string[]): Record<string, string>;
    findChrome(): string;
}

async function load(): Promise<IconScript>
{
    return await import(/* @vite-ignore */ SCRIPT) as IconScript;
}

/** The width and height a PNG file declares in its header. */
function pngSize(file: string): [number, number]
{
    const bytes = readFileSync(file);
    return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

const hasChrome = ((): boolean =>
{
    try
    {
        execFileSync(process.execPath, ['--input-type=module', '-e', `import { findChrome } from ${JSON.stringify(SCRIPT)}; findChrome();`], { stdio: 'ignore' });
        return process.platform === 'darwin';
    }
    catch (_)
    {
        return false;
    }
})();

describe('the icon script', () =>
{
    it('makes the four icons the manifest and the page name', async () =>
    {
        const { ICONS } = await load();
        expect(ICONS.map((icon) => [icon.file, icon.size])).toEqual([
            ['icon-192.png', 192], ['icon-512.png', 512], ['icon-maskable-512.png', 512], ['apple-touch-icon.png', 180],
        ]);
    });

    it('keeps the mark of the maskable icon inside the circle every launcher\'s mask keeps', async () =>
    {
        const { ICONS } = await load();
        const maskable = ICONS.find((icon) => icon.file === 'icon-maskable-512.png');
        // The safe circle has a radius of 40% of the icon, so a mark taller than 80% could be cut.
        expect(maskable?.share).toBeLessThan(0.8);
    });

    it('reads the proportions of the mark from its viewBox, and refuses a mark without one', async () =>
    {
        const { markAspect } = await load();
        expect(markAspect('<svg viewBox="0 0 64 32"></svg>')).toBe(2);
        expect(() => markAspect('<svg></svg>', 'mark.svg')).toThrow('No usable viewBox in mark.svg');
    });

    it('draws the mark inline, centred, on the colour it is given', async () =>
    {
        const { iconPage } = await load();
        const page = iconPage('<?xml version="1.0"?><svg viewBox="0 0 1 1"><path/></svg>', 1, 0.5, '#123456');
        expect(page).toContain('background:#123456');
        expect(page).toContain('<svg class="mark"');
        expect(page).not.toContain('<?xml');
        expect(page).toContain('width:256px;height:256px');
    });

    it('reads its options, with the usual places as the defaults, and refuses the rest', async () =>
    {
        const { parseArguments } = await load();
        expect(parseArguments([])).toEqual({ brand: 'src/brand.ts', mark: 'public/mark.svg', out: 'public/icons', background: 'light' });
        expect(parseArguments(['--out', 'x', '--background', 'dark'])).toMatchObject({ out: 'x', background: 'dark' });
        expect(() => parseArguments(['--nope', 'x'])).toThrow('Unknown or incomplete option');
        expect(() => parseArguments(['--background', 'green'])).toThrow('light or dark');
    });

    it.skipIf(!hasChrome)('renders the icons at their sizes with Chrome', () =>
    {
        const directory = mkdtempSync(join(tmpdir(), 'appwand-icons-test-'));
        try
        {
            writeFileSync(join(directory, 'brand.ts'), "export const brand = { themeColors: { light: '#ffffff', dark: '#000000' } };\n");
            writeFileSync(join(directory, 'mark.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#0d9488"/></svg>');
            execFileSync(process.execPath, [SCRIPT, '--brand', join(directory, 'brand.ts'), '--mark', join(directory, 'mark.svg'), '--out', join(directory, 'icons')], { stdio: 'ignore' });
            for (const [file, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['icon-maskable-512.png', 512], ['apple-touch-icon.png', 180]] as const)
            {
                expect(existsSync(join(directory, 'icons', file))).toBe(true);
                expect(pngSize(join(directory, 'icons', file))).toEqual([size, size]);
            }
        }
        finally
        {
            rmSync(directory, { recursive: true, force: true });
        }
    }, 120_000);
});
