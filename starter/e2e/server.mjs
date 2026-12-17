/**
 * The server of the browser check. It builds the starter twice, as two builds of one app (the second names itself
 * `Starter (pre)`, which changes its files), and serves one of them, as a static host does. `POST /__swap` puts the
 * second build live and `POST /__reset` the first, so a test can deploy while the app is open.
 */
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 4175;
const STARTER = fileURLToPath(new URL('..', import.meta.url));
const OUT = '.e2e';
const TYPES = {
    '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml',
};

function build(name, environment)
{
    execFileSync('npx', ['vite', 'build', '--outDir', `${OUT}/${name}`, '--emptyOutDir', '--logLevel', 'warn'], {
        cwd: STARTER,
        env: { ...process.env, ...environment },
        stdio: 'inherit',
    });
}

build('a', { APPWAND_STAGE: 'prod' });
build('b', { APPWAND_STAGE: 'pre' });

let live = 'a';

createServer(async (request, response) =>
{
    const url = new URL(request.url ?? '/', `http://localhost:${PORT}`);
    if (url.pathname === '/__swap' || url.pathname === '/__reset')
    {
        live = url.pathname === '/__swap' ? 'b' : 'a';
        response.writeHead(204).end();
        return;
    }
    const path = normalize(url.pathname === '/' ? '/index.html' : url.pathname).replace(/^(\.\.[/\\])+/, '');
    try
    {
        const body = await readFile(join(STARTER, OUT, live, path));
        response.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
        response.end(body);
    }
    catch (_)
    {
        response.writeHead(404).end('Not found');
    }
}).listen(PORT, () => console.log(`The starter is served at http://localhost:${PORT}/`));
