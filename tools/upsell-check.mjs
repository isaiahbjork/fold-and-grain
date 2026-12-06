// Walks the upsell / downsell flow on the built storefront and screenshots each state into review/.
// usage: node tools/upsell-check.mjs [baseURL]
import { preview } from '../storefront/node_modules/vite/dist/node/index.js';
import { chromium } from '../storefront/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../storefront');
const OUT = path.resolve(import.meta.dirname, '../review'); fs.mkdirSync(OUT, { recursive: true });
const CHROME = `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
let B = process.argv[2], server;
if (!B) { server = await preview({ root: ROOT, preview: { port: 4182 }, logLevel: 'error' }); B = 'http://localhost:4182/'; }
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errs = [];
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const log = (...a) => console.log(...a);
await p.goto(B + 'module-shelf.html', { waitUntil: 'networkidle' });
await p.evaluate(() => { const el = document.querySelector('#pdp-cfg'); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 96); });
await p.locator('input[name=bays][value="4"]').check({ force: true });
await p.locator('input[name=finish][value="smoked"]').check({ force: true });
log('fitted before:', await p.locator('[data-fitted-text]').innerText());
await p.locator('[data-fit]').click();
log('fitted after:', await p.locator('[data-fitted-text]').innerText(), '| price', await p.locator('[data-price]').first().innerText());
log('start-small:', await p.locator('[data-start-small-text]').innerText());
await p.waitForTimeout(800);
await p.screenshot({ path: `${OUT}/up-config.png` });
await p.locator('[data-add-config]').click(); await p.waitForTimeout(1500);
log('drawer:', (await p.locator('[data-cart-body]').innerText()).replace(/\s+/g, ' ').slice(0, 600));
log('foot:', (await p.locator('[data-cart-foot]').innerText()).replace(/\s+/g, ' ').slice(0, 300));
await p.screenshot({ path: `${OUT}/up-drawer.png` });
// accept assembly
await p.locator('[data-post-accept]').click(); await p.waitForTimeout(600);
log('after assembly:', (await p.locator('[data-cart-body] .tiers').innerText()).replace(/\s+/g, ' '));
await p.screenshot({ path: `${OUT}/up-drawer-2.png` });
// remove the shelf -> downsell
await p.locator('[data-rm="0"]').click(); await p.waitForTimeout(600);
log('downsell:', (await p.locator('[data-cart-body]').innerText()).replace(/\s+/g, ' ').slice(0, 300));
await p.screenshot({ path: `${OUT}/up-downsell.png` });
await p.locator('[data-down-small]').click(); await p.waitForTimeout(600);
log('after small:', (await p.locator('[data-cart-body]').innerText()).replace(/\s+/g, ' ').slice(0, 300));
await p.keyboard.press('Escape'); await p.waitForTimeout(300);
log('drawer closed:', !(await p.locator('[data-drawer]').evaluate((d) => d.classList.contains('is-open'))));
// exit intent
await p.waitForTimeout(6200);
await p.mouse.move(700, 300); await p.mouse.move(700, 2); await p.mouse.move(700, -20);
await p.evaluate(() => document.dispatchEvent(new MouseEvent('mouseout', { clientX: 700, clientY: 0, relatedTarget: null, bubbles: true })));
await p.waitForTimeout(600);
log('exit open:', await p.locator('[data-exit]').evaluate((d) => d.open));
await p.screenshot({ path: `${OUT}/up-exit.png` });
await p.keyboard.press('Escape');
// generic PDP: low stock + pairs
await p.goto(B + 'low-bench.html', { waitUntil: 'networkidle' });
await p.locator('input[value="Smoked oak"]').check({ force: true }); await p.waitForTimeout(300);
log('low stock:', await p.locator('[data-low-stock]').innerText(), '| recent visible:', await p.locator('[data-recent]').isVisible());
await p.screenshot({ path: `${OUT}/up-pdp.png` });
// checkout shows the discount
await p.goto(B + 'checkout.html', { waitUntil: 'networkidle' });
log('checkout:', (await p.locator('[data-checkout-summary]').innerText()).replace(/\s+/g, ' ').slice(-260));
console.log('errors:', errs);
await browser.close(); server?.httpServer.close();
