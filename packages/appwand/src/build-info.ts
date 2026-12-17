/**
 * The build that runs: what the Vite plugin defines as `__APP_BUILD__`, and the app passes to `initAppwand`.
 * Settings' About shows `version · commit`; the new-build check compares `builtAt`.
 */
export interface AppBuild
{
    /** The app's name on its stage, such as `Starter (pre)`. */
    name: string;
    version: string;
    /** The short hash of the commit it was built from, or `dev`. */
    commit: string;
    /** When it was built, as an ISO date. */
    builtAt: string;
}

/** The name of the file the plugin emits with the build's details, which the version-file check reads. */
export const VERSION_FILE = 'version.json';

/** `version · commit`, as About shows it. */
export function describeBuild(build: AppBuild): string
{
    return `${build.version} · ${build.commit}`;
}
