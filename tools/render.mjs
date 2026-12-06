// Offline renders through Playwright + Vite dev server.
// usage: node tools/render.mjs [wood|studio|rooms|glb|all]
import { createServer } from '../storefront/node_modules/vite/dist/node/index.js';
import { chromium } from '../storefront/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const ROOT = path.resolve(import.meta.dirname, '../storefront');
const RAW = path.resolve(import.meta.dirname, '../renders-raw'); fs.mkdirSync(RAW, { recursive: true });
const CHROME = process.env.CHROME_PATH || `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const what = process.argv[2] || 'all'; const only = process.argv[3];
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5179 } }); await server.listen();
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
page.on('console', (m) => m.type() === 'error' && console.log('[page]', m.text()));
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://localhost:5179/render.html'); await page.waitForFunction(() => window.FG);
const save = (file, dataURL) => { fs.writeFileSync(file, Buffer.from(dataURL.split(',')[1], 'base64')); console.log('wrote', path.relative(ROOT + '/..', file)); };
const run = (fn, ...a) => page.evaluate(([fn, a]) => window.FG[fn](...a), [fn, a]);
const want = (k) => !only || only.split(',').includes(k);
if (what === 'wood' || what === 'all') {
  for (const f of ['natural', 'smoked', 'black']) if (want(f)) save(`${ROOT}/public/textures/oak-${f}.jpg`, await run('wood', f, { w: 2048, h: 1024, scale: 4, stretch: [2.2, 1.1] }));
  if (want('macro')) save(`${RAW}/oak-macro.jpg`, await run('wood', 'macro', { w: 1800, h: 2200, scale: 1.6, seed: 0.71 }));
}
if (what === 'studio' || what === 'all') {
  const jobs = {
    'shelf-natural': ['shelf', { cfg: { bays: 3, levels: 4, finish: 'natural', doors: 1, drawers: 1 }, finish: 'natural' }],
    'shelf-smoked': ['shelf', { cfg: { bays: 3, levels: 4, finish: 'smoked', doors: 1, drawers: 1 }, finish: 'smoked' }],
    'shelf-black': ['shelf', { cfg: { bays: 3, levels: 4, finish: 'black', doors: 1, drawers: 1 }, finish: 'black' }],
    'shelf-low': ['shelf', { cfg: { bays: 4, levels: 3, finish: 'natural', doors: 2, drawers: 2 }, finish: 'natural' }],
    'shelf-front': ['shelf', { cfg: { bays: 3, levels: 4, finish: 'natural', doors: 1, drawers: 1 }, finish: 'natural', cam: [0, 0.05] }],
    'bench': ['bench', {}], 'bench-smoked': ['bench', { finish: 'smoked' }],
    'side': ['side', {}], 'side-black': ['side', { finish: 'black' }],
    'daybed': ['daybed', { fabric: 'oat' }], 'daybed-fern': ['daybed', { fabric: 'fern', finish: 'smoked' }],
    'cushions': ['cushion', {}],
    'anchor-kit': ['anchor', { cam: [-0.5, 0.55] }], 'care-kit': ['care', { cam: [-0.45, 0.42] }], 'assembly': ['assembly', { cam: [-0.35, 0.18] }],
  };
  for (const [k, [kind, o]] of Object.entries(jobs)) if (want(k)) save(`${RAW}/${k}.jpg`, await run('studio', kind, o));
}
if (what === 'rooms' || what === 'all') {
  for (const [k, o] of Object.entries({ living: { w: 2400, h: 1350 }, bedroom: { w: 2400, h: 1350 }, study: { w: 2400, h: 1350 }, 'living-tall': { scene: 'living', w: 1200, h: 1500, cam: [1.2, 1.25, 6.6], look: [1.2, 1.0, 0], fov: 36, shift: null } })) if (want(k)) save(`${RAW}/room-${k}.jpg`, await run('roomScene', o.scene || k, o));
}
if (what === 'glb' || what === 'all') {
  for (const b of [2, 3, 4]) for (const l of [3, 4, 5]) for (const f of ['natural', 'smoked', 'black']) {
    const b64 = await run('glb', { bays: b, levels: l, finish: f, doors: 1, drawers: 1 }); // the default fronts: door bottom-left, drawer next to it
    fs.writeFileSync(`${ROOT}/public/models/shelf-${b}x${l}-${f}.glb`, Buffer.from(b64, 'base64'));
  }
  console.log('glb done');
}
await browser.close(); await server.close();
