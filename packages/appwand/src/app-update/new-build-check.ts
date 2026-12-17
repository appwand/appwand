/**
 * How an app finds a build newer than the one it runs, and moves to it. There are two ways, and the app's offline
 * choice (`Brand.offline`) picks one:
 *
 * - a service worker, when the app works offline: the worker holds the app's files, so a deploy reaches an open app
 *   only through a new worker, and a new build is out once one waits (`worker.ts`);
 * - a version file, when it doesn't: each build puts `version.json` next to the app, and a build is out when the live
 *   file names another one (`version-file.ts`).
 *
 * The rest of the app doesn't know which: it sees this interface.
 */
export interface NewBuildCheck
{
    /** Whether a build other than the one that runs is ready. false when that can't be told now (offline): the next check asks again. */
    isNewBuildOut(): Promise<boolean>;
    /** Update: moves the page to the new build, which reloads it. */
    takeNewBuild(): Promise<void>;
    /**
     * Calls `found` when a new build turns up without a check having asked, as when another window of the app takes
     * it. Returns what stops it. Not every strategy has one.
     */
    watch?(found: () => void): () => void;
}
