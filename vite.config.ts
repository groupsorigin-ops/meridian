import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.join(projectRoot, 'dist');
const workspaceSource = [
  'src/components',
  'src/types/epc.ts',
  'src/utils/api.ts',
  'server/app.ts',
  'netlify/functions/api.ts',
];

export default defineConfig(({command}) => {
  const missingSource = workspaceSource.filter((entry) => !fs.existsSync(path.join(projectRoot, entry)));
  if (missingSource.length > 0) {
    if (command === 'build') {
      console.warn(`Publishing the Meridian status page; missing workspace source: ${missingSource.join(', ')}`);
    }
    return {
      root: path.join(projectRoot, 'recovery'),
      build: {outDir: outputDir, emptyOutDir: true},
    };
  }

  return {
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
          const srcAssets = path.join(projectRoot, 'src/assets');
          const distAssets = path.join(outputDir, 'src/assets');
          if (fs.existsSync(outputDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': projectRoot,
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
