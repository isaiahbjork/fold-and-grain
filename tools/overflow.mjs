import { preview } from '../storefront/node_modules/vite/dist/node/index.js';
import { chromium } from '../storefront/node_modules/playwright/index.mjs';
const CHROME = `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const server = await preview({ root: new URL('../storefront', import.meta.url).pathname, preview: { port: 4180 }, logLevel: 'error' });
const b = await chromium.launch({ executablePath: CHROME });
for (const w of [390, 1440]) for (const p of process.argv.slice(2)) {
  const pg = await b.newPage({ viewport: { width: w, height: 800 } });
  await pg.goto(`http://localhost:4180/${p}.html`, { waitUntil: 'networkidle' });
  const r = await pg.evaluate(() => { const W = document.documentElement.clientWidth; const out = []; document.querySelectorAll('body *').forEach((el) => { const b = el.getBoundingClientRect(); if (b.right > W + 1 && b.width && !el.closest('.rooms__track,.drawer')) out.push(`${el.tagName}.${el.className?.baseVal ?? el.className} ${Math.round(b.right)}`); }); return [document.documentElement.scrollWidth, W, out.slice(0, 8)]; });
  console.log(w, p, JSON.stringify(r));
  await pg.close();
}
await b.close(); server.httpServer.close();
