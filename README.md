# Appwand

The app shell for installable web apps. It gives an app the parts every
installable app needs, so the app starts with its own screens.

- **A frame** that fills the window and never scrolls: a header with the
  app's mark and name at the left and Settings at the right, a rail of
  sections beside the page on a desktop, and a bar of tabs under it on a
  phone.
- **A Settings page** with About, the theme (System, Light or Dark) and,
  when the app offers them, accent colours.
- **Tokens and a locked page**: neutrals for light and dark, the brand
  colour roles, touch and safe-area rules, and the height fix for an app on
  an iPhone's home screen.
- **New builds**: the app finds out when a new build is out, puts a dot on
  Settings, and reloads into it only when the user presses Update.
- **Offline**: a service worker that holds the app's own files, which each
  app switches on or off, and a notice for the moment the connection is
  gone, which every app has.
- **The install pieces** from one brand file: the page's head, the web
  manifest, the browser's colours and the icons, made from the app's mark.

It is built with [Lit](https://lit.dev), lays out with
[Relayout](https://relayout.net) and builds with [Vite](https://vite.dev).

## Use it

```sh
npm install appwand @relayoutui/relayout lit
```

The app's brand is one plain file, `src/brand.ts`:

```ts
import type { Brand } from 'appwand';

export const brand: Brand = {
    name: 'Notes',
    shortName: 'Notes',
    description: 'Notes that work offline.',
    storagePrefix: 'notes',
    themeColors: { light: '#f5f8fb', dark: '#171a1f' },
    colors: { color: '#0d9488', on: '#031a18', text: '#0b766c', textDark: '#34c3b3' },
    offline: true,
};
```

The Vite plugin writes the page, the manifest and the brand stylesheet
from it:

```ts
// vite.config.ts
import { appwand } from 'appwand/vite';
import { defineConfig } from 'vite';
import { brand } from './src/brand.js';

export default defineConfig({ plugins: [appwand({ brand })] });
```

`index.html` keeps the viewport and the title, and `src/main.ts` starts
the shell before the app's root element is defined:

```html
<title>%APP_NAME%</title>
<starter-app></starter-app>
```

```ts
import 'appwand/theme.css';
import { initAppwand, startAppUpdate } from 'appwand';
import { brand } from './brand.js';

initAppwand({ brand, build: __APP_BUILD__ });
await import('./app-shell.js');
void startAppUpdate({ onChange: () => store.dispatch(newBuildFound()) });
```

The app's root element puts its sections in the frame:

```ts
html`<appwand-frame
    .sections=${sections}
    .settings=${{ href: '#/settings', current, newBuild }}
    heading="Notes"
>${view}</appwand-frame>`
```

Icons come from the app's mark, `public/mark.svg`:

```sh
npx appwand-icons
```

## The starter

[starter/](starter) is a small app on the shell: two sections, a page
inside one of them, and Settings. Copy it to start an app.

## For an AI assistant

[skills/appwand/SKILL.md](skills/appwand/SKILL.md) tells an assistant how
to build on Appwand: the files, the frame's properties and slots, the
rules, and how to check the result at a phone and a desktop width.

---

Licensed under the MIT License. See [LICENSE](LICENSE) for full terms.
