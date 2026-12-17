import { appwand } from 'appwand/vite';
import { defineConfig } from 'vite';
import { brand } from './src/brand.js';

export default defineConfig({
    plugins: [appwand({ brand })],
    build: {
        target: 'es2022',
    },
});
