import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function emitPrecacheManifestPlugin(): Plugin {
  return {
    name: 'wordglimpse-precache-manifest',
    closeBundle() {
      const outDir = join(process.cwd(), 'dist');
      const assetsDir = join(outDir, 'assets');
      let assetUrls: string[] = [];
      try {
        assetUrls = readdirSync(assetsDir)
          .filter((name) => !name.endsWith('.map'))
          .sort()
          .map((name) => `/assets/${name}`);
      } catch {
        assetUrls = [];
      }
      const manifest = {
        version: `1.0.0-${String(assetUrls.length)}`,
        assets: ['/', '/index.html', '/manifest.webmanifest', '/icons/icon.svg', ...assetUrls],
      };
      writeFileSync(join(outDir, 'precache-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss(), emitPrecacheManifestPlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
