// Renders the named shelf builds and the configurator poster from the live 3D stage itself, so the pictures and
// the configurator are the same object. Needs the Vite dev server: node tools/presets.mjs [http://localhost:5181/]
import { chromium } from '../storefront/node_modules/playwright/index.mjs';
import { PRESETS } from '../storefront/src/data/presets.js';
import { execFileSync } from 'node:child_process';
const BASE = process.argv[2] || 'http://localhost:5181/';
const RAW = new URL('../renders-raw/', import.meta.url).pathname;
const CHROME = `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const b = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
async function grab(query, file, { w = 1440, h = 900, square = false } = {}) {
  const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await pg.addInitScript(() => { window.__fgCapture = true; });
  await pg.goto(`${BASE}module-shelf.html${query}`, { waitUntil: 'networkidle' });
  await pg.addStyleTag({ content: `.stage__hud,.stage__hint,.stage__views,.dimh{visibility:hidden!important}${square ? '#pdp-cfg .stage{aspect-ratio:1/1!important}' : ''}` });
  await pg.mouse.move(200, 200); await pg.mouse.move(300, 300);
  await pg.waitForSelector('#pdp-cfg .stage.is-live', { timeout: 20000 });
  await pg.waitForTimeout(1800);
  await pg.locator('#pdp-cfg .stage').screenshot({ path: `${RAW}${file}.png` });
  await pg.close(); console.log('wrote', file);
}
for (const p of PRESETS) await grab(`?config=${p.code}`, `preset-${p.id}`, { square: true });
await grab('', 'config-poster');
await grab('', 'config-poster-sq', { w: 430, h: 900 });
await b.close();
execFileSync('python3', [new URL('./presets_img.py', import.meta.url).pathname], { stdio: 'inherit' });
