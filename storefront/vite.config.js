import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const pages = fs.readdirSync(import.meta.dirname).filter((f) => f.endsWith('.html') && f !== 'render.html');
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    rollupOptions: { input: Object.fromEntries(pages.map((f) => [f.replace('.html', ''), path.resolve(import.meta.dirname, f)])) },
    chunkSizeWarningLimit: 1200,
  },
});
