// Captures the live 3D stage's first frame as the poster, so the swap from image to WebGL is invisible.
import { preview } from '../storefront/node_modules/vite/dist/node/index.js';
import { chromium } from '../storefront/node_modules/playwright/index.mjs';
const CHROME = `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const server = await preview({ root: new URL('../storefront', import.meta.url).pathname, preview: { port: 4181 }, logLevel: 'error' });
const b = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const [w, h, name] of [[1440, 900, 'config-poster'], [430, 900, 'config-poster-sq']]) {
  const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await pg.goto('http://localhost:4181/module-shelf.html', { waitUntil: 'networkidle' });
  await pg.waitForSelector('#pdp-cfg .stage.is-live', { timeout: 20000 });
  await pg.waitForTimeout(1500);
  await pg.addStyleTag({ content: '.stage__hud,.stage__hint{visibility:hidden!important}' });
  await pg.locator('#pdp-cfg .stage').screenshot({ path: new URL(`../renders-raw/${name}.png`, import.meta.url).pathname });
  await pg.close();
}
await b.close(); server.httpServer.close(); console.log('posters done');
