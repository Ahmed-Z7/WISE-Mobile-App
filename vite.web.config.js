// The website. The phone app keeps its own build (vite.config.js); both share src/data.
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { fileURLToPath } from 'node:url';

const at = path => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: at('./web'),
  base: process.env.WISE_BASE || '/',
  plugins: [
    // The website only ever shows the demo home, so the live database client is left out of its bundle.
    { name: 'wise-no-live', enforce: 'pre', resolveId: (id, from) => (id === './supabase' && from?.includes('/src/data/') ? at('./web/src/no-live.js') : null) },
    preact(),
  ],
  build: { outDir: at('./dist-web'), emptyOutDir: true, chunkSizeWarningLimit: 900, target: 'es2020', cssTarget: ['chrome111', 'safari16.4', 'firefox113'] },
});
