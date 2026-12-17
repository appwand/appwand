import 'appwand/theme.css';
import './styles/app.css';
import { initAppwand, startAppUpdate } from 'appwand';
import { brand } from './brand.js';
import { SETTINGS } from './router.js';
import { store } from './store/index.js';
import { newBuildFound } from './store/update-slice.js';

// The shell first: the components read the brand and the build when they render, and the app's root element renders as
// soon as it is defined.
initAppwand({ brand, build: __APP_BUILD__ });
await import('./app-shell.js');

// Finds out when a new build is out, and puts a dot on Settings and Update in its About. In development there is no
// service worker to register.
void startAppUpdate({
    onChange: () => store.dispatch(newBuildFound()),
    settingsHash: SETTINGS,
    register: import.meta.env.PROD,
});
