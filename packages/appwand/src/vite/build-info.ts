import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AppBuild } from '../build-info.js';

/** The short hash of the commit checked out in `cwd`, or `dev` where there is no git. */
export function currentCommit(cwd: string): string
{
    try
    {
        return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    }
    catch (_)
    {
        return 'dev';
    }
}

/** The `version` of the package.json in `cwd`, or `0.0.0` where there is none. */
export function packageVersion(cwd: string): string
{
    try
    {
        const { version } = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8')) as { version?: unknown };
        return typeof version === 'string' ? version : '0.0.0';
    }
    catch (_)
    {
        return '0.0.0';
    }
}

/** This build: made now, from the commit checked out, under the name the stage gives the app. */
export function makeBuild(cwd: string, name: string, version?: string): AppBuild
{
    return {
        name,
        version: version ?? packageVersion(cwd),
        commit: currentCommit(cwd),
        builtAt: new Date().toISOString(),
    };
}
