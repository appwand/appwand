import type { Brand } from 'appwand';

/**
 * What the starter is, in one place: the Vite plugin writes the title, the manifest, the browser's colours and the
 * brand stylesheet from it, and `initAppwand` gives it to the components. Keep this file to plain values and type-only
 * imports, so the Vite config and the icon script can read it too.
 *
 * To let users pick another colour in Settings, list presets in `accents`:
 *
 *     accents: [{ id: 'orange', label: 'Orange', color: '#e8710a', on: '#1d0c00', text: '#b45309', textDark: '#f59e4b' }]
 */
export const brand: Brand = {
    name: 'Starter',
    shortName: 'Starter',
    description: 'A small app on the Appwand shell: the frame, two sections and Settings.',
    storagePrefix: 'starter',
    themeColors: { light: '#f5f8fb', dark: '#171a1f' },
    colors: { color: '#0d9488', on: '#031a18', text: '#0b766c', textDark: '#34c3b3' },
    // The app works offline: a service worker holds its own files. Set this to false for an app that needs the network
    // anyway; it then finds a new build by a version file, and still says when the connection is gone.
    offline: true,
};
