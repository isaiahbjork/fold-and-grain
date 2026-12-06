// Builds the Shopify theme's JS into ../theme/assets as flat, relatively-linked ES modules.
import { defineConfig } from 'vite';
import path from 'node:path';
export default defineConfig({
  base: './',
  publicDir: false,
  build: {
    outDir: path.resolve(import.meta.dirname, '../theme/assets'),
    emptyOutDir: false,
    target: 'es2020',
    cssCodeSplit: false,
    rollupOptions: {
      input: path.resolve(import.meta.dirname, 'theme-src/theme.js'),
      output: { entryFileNames: 'theme.js', chunkFileNames: 'fg-[name].js', assetFileNames: 'fg-[name][extname]' },
    },
    chunkSizeWarningLimit: 1200,
  },
});
