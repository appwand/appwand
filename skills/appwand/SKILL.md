---
name: appwand
description: Build an installable web app (PWA) on Appwand, an app shell made of Lit components with a Vite plugin. It gives an app a frame (header, rail on a desktop, bar of tabs on a phone), a Settings page, a light, dark and system theme, tokens, new-build updates, an offline switch with a notice, and the manifest, icons and head tags from one brand file. Use when a project depends on `appwand` or has `appwand-frame` in its markup, when asked to start an installable app, or to add a frame, Settings, a theme, an update flow or offline support to one.
license: MIT, in LICENSE at https://github.com/appwand/appwand
---

# Appwand

An app on Appwand is its own sections inside Appwand's frame. The frame,
Settings, the theme, the update flow and the install pieces are the
shell's; the app writes the sections and one brand file.

## Start

Look first: the project may already use it (`appwand` in `package.json`,
`<appwand-frame>` in a component). To start an app, copy the `starter/`
folder of https://github.com/appwand/appwand and change its brand file,
its mark and its sections. Otherwise:

```sh
npm install appwand @relayoutui/relayout lit
```

The app needs Vite, TypeScript with `experimentalDecorators: true` and
`useDefineForClassFields: false`, and `"types": ["vite/client",
"appwand/client"]`. The sibling skill for Relayout
(`@relayoutui/relayout`) covers the `rl-` classes and `<rl-div>`.

## The files of an app

| File | What it holds |
|---|---|
| `src/brand.ts` | The brand: names, colours, theme colours, storage prefix, offline switch. Plain values and type-only imports, since the Vite config and the icon script read it too. |
| `vite.config.ts` | `plugins: [appwand({ brand })]` from `appwand/vite`. |
| `index.html` | The viewport (with `viewport-fit=cover` and `maximum-scale=1.0`), `<title>%APP_NAME%</title>`, the root element. The plugin adds the rest of the head. |
| `src/main.ts` | `import 'appwand/theme.css'`, `initAppwand({ brand, build: __APP_BUILD__ })`, then `await import('./app-shell.js')`, then `startAppUpdate(...)`. |
| `public/mark.svg` | The app's mark: one colour on transparency, a square `viewBox`. |
| `public/icons/*.png` | Made by `npx appwand-icons` (Chrome and macOS `sips`). Commit them. |

`initAppwand` goes first because the components read the brand when they
render, and the root element renders as soon as it is defined: import the
app's root element after it, as above.

## The frame

```html
<appwand-frame .sections=${sections} .settings=${settings} .back=${back}
               heading="Notes" offline-message="You are offline."
>${view}</appwand-frame>
```

- `sections`: `{ href, label, icon, current }[]`, hash routes such as
  `#/notes`. `icon` is a name from `ICON_NAMES` or a template the app drew.
  The rail shows all of them; the tabs show the first five (`MAX_TABS`).
- `settings`: `{ href, current, newBuild }`. `newBuild` puts the dot on
  Settings.
- `heading` and `back`: the compact header's title, and a back arrow
  (`{ href, label, icon?, follow? }`) in place of the mark for a page
  inside a section.
- Slots: the default slot is the open section; `middle` (regular header,
  after the brand), `end` (both headers, before Settings), `actions`
  (compact header, the section's own buttons), `account` (regular header,
  after Settings).
- The frame never scrolls. The open section scrolls in an area of its own,
  so a section needs no `overflow`. A section with scroll areas of its own
  sets `height: 100%` and scrolls inside.
- Messages: `toast(element, { text, action? })` from any view.
- Layouts switch at 720px (`COMPACT_QUERY`). Use `MediaQueryController`
  for the app's own switches.

## Settings

`<appwand-settings .newBuild=${newBuild} .sections=${sections}
@update-app=${...}>` is a page like the rest, reached by a link. It has
About (the name and `version · commit`, which turns into a notice with
Update when `newBuild` is set), Appearance, the app's own `sections`
(`{ title, rows: { icon, text, button? }[] }`), and an `account` slot under
`account-title`. Handle `update-app` with `takeNewBuildNow()`. A row's
button fires the event it names.

For accent colours, list presets in the brand's `accents` (`id`, `label`,
and the four colours of `BrandColors`): Settings then shows the swatches.
The app has none by default.

## New builds and offline

`startAppUpdate({ onChange, settingsHash, register })` finds out when a new
build is out: at start, when the app comes to the front, when Settings
opens and every 30 minutes. Keep what it reports in the app's store and
pass it to the frame and to Settings. It never reloads by itself.

The brand's `offline` (on by default) picks the strategy: on, a service
worker holds the build's own files and a new build is a waiting worker; off,
the app reads `version.json`. The offline notice shows either way: give it
the app's words with `offline-message`. Pass `register: false` in
development, where there is no worker.

## Colours and tokens

Read the tokens, never literal colours: `--bg`, `--bg-elev`, `--bg-sunken`,
`--chrome`, `--border`, `--text`, `--text-muted`, `--text-subtle`,
`--brand`, `--brand-on` (the label on a brand fill), `--brand-text` (small
text in the brand colour), `--danger`, `--success`, `--warning`, the
notice colours, `--shadow-card`, `--radius-sm` and `--radius-lg`. The
theme is `data-theme="light|dark"` on `<html>`; `setThemePreference`
changes it.

## Rules

- A component in a shadow root puts `touchStyles` first in its styles, and
  uses `<rl-div>` for every element that carries an `rl-` class.
- Sections are routes in the hash. Settings is one too.
- Nothing on the page scrolls except the open section: no `100vh`, no
  `position: fixed` bars of the app's own.
- Check the class names with `npx @relayoutui/relayout check src`.

## Check it

Build and look at it at a phone width (375px) and a desktop width (1280px),
in light and dark: the Relayout skill's `scripts/look.mjs` takes the
pictures. The starter's `e2e/` shows a browser check with Playwright: the
layouts, the locked page, Settings and the theme, the offline notice, and a
deploy while the app is open.
