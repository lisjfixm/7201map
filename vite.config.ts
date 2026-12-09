import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    // GitHub Pages serves the app under /<repo-name>/; CI passes VITE_BASE.
    // Local dev / default build keeps root '/'.
    base: process.env.VITE_BASE ?? '/',
    build: {
      rollupOptions: {
        output: {
          // Split heavy vendor code so the mobile first paint does not wait on three.js.
          manualChunks(id: string) {
            if (!id.includes('node_modules')) {
              // DOM-only procedural canvas builders are three-free; split them
              // out of the SceneEngine chunk even though the material library
              // imports them statically.
              if (id.includes('materialCanvasBuilders')) return 'material-canvas-builders';
              // Wake-cutscene pose math is pure (no THREE import); keep it out
              // of the engine chunk the same way.
              if (id.includes('wakePose')) return 'wake-pose';
              // Pure aperture collection and raycast owner resolution are three-free
              // helpers shared by the engine; keep them out of the engine chunk too.
              if (id.includes('portalApertures')) return 'portal-apertures';
              if (id.includes('rayHitTarget')) return 'ray-hit-target';
              // Zone lighting color / IBL lookup tables are three-free pure data;
              // keep them out of the engine chunk the same way.
              if (id.includes('zoneLighting')) return 'zone-lighting';
              // Pure seeded RNG and creature shape tables are three-free; keep
              // them out of the engine chunk the same way.
              if (id.includes('seedRng')) return 'seed-rng';
              if (id.includes('creatureShape')) return 'creature-shape';
              // Pure portal animation thresholds / damp decisions and crosshair
              // label formatting are three-free; keep them out of the engine chunk.
              if (id.includes('portalAnimation')) return 'portal-animation';
              if (id.includes('crosshairLabels')) return 'crosshair-labels';
              return undefined;
            }
            if (id.includes('three')) return 'three-vendor';
            if (id.includes('react') || id.includes('react-dom')) return 'react-vendor';
            return undefined;
          },
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      allowedHosts: true as const,
    },
  };
});
