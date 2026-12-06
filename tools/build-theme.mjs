// Assemble the Shopify theme: JS bundle, CSS, fonts, textures, GLBs, generated SVG snippets, theme.zip.
import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process';
const HERE = import.meta.dirname, SF = path.resolve(HERE, '../storefront'), TH = path.resolve(HERE, '../theme');
const A = `${TH}/assets`;
for (const f of fs.readdirSync(A)) fs.rmSync(`${A}/${f}`);
execSync('npx vite build -c vite.theme.config.js --logLevel warn', { cwd: SF, stdio: 'inherit' });
for (const f of fs.readdirSync(A)) if (/draco|basis/.test(f)) fs.rmSync(`${A}/${f}`); // only for compressed models; ours are plain GLB
let css = fs.readFileSync(`${SF}/src/styles/main.css`, 'utf8').replace(/url\('\/fonts\/([^']+)'\)/g, "url('$1')");
fs.writeFileSync(`${A}/theme.css`, `/* Fold & Grain theme. Source: storefront/src/styles/main.css */\n${css}`);
for (const f of fs.readdirSync(`${SF}/public/fonts`)) fs.copyFileSync(`${SF}/public/fonts/${f}`, `${A}/${f}`);
for (const f of fs.readdirSync(`${SF}/public/textures`)) fs.copyFileSync(`${SF}/public/textures/${f}`, `${A}/${f}`);
for (const f of fs.readdirSync(`${SF}/public/models`)) fs.copyFileSync(`${SF}/public/models/${f}`, `${A}/${f}`);
const svg = await import(`${SF}/src/lib/svg.js`);
const icons = Object.keys(svg.ICONS);
fs.writeFileSync(`${TH}/snippets/icon.liquid`, `{%- comment -%} Fold & Grain icon set: 24px grid, 1.5 stroke, round joins. Usage: {% render 'icon', name: 'oak' %}. Generated from storefront/src/lib/svg.js {%- endcomment -%}\n<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">\n{%- case name -%}\n${icons.map((n) => `{%- when '${n}' -%}${svg.ICONS[n]}`).join('\n')}\n{%- endcase -%}\n</svg>\n`);
fs.writeFileSync(`${TH}/snippets/iso-assembly.liquid`, `{%- comment -%} Exploded assembly drawing, generated from storefront/src/lib/svg.js {%- endcomment -%}\n${svg.isoAssembly()}\n`);
fs.writeFileSync(`${TH}/snippets/joint-detail.liquid`, svg.JOINT_DETAIL + '\n');
// Preload links go through the import map too (import.meta.resolve), so a chunk is fetched once, at its versioned URL.
const entry = `${A}/theme.js`;
fs.writeFileSync(entry, fs.readFileSync(entry, 'utf8').replace(/function\((\w+),(\w+)\)\{return new URL\(\1,\2\)\.href\}/,
  (_, a, b) => `function(${a},${b}){const u=new URL(${a},${b}).href;try{return import.meta.resolve?import.meta.resolve(u):u}catch{return u}}`));
// Import map so the chunks' `./theme.js` import resolves to the same versioned URL the layout loads (one instance).
const js = fs.readdirSync(A).filter((f) => f.endsWith('.js')).sort();
const jsList = ['theme.js', ...js.filter((f) => f !== 'theme.js')].join(',');
const im = fs.readFileSync(`${TH}/snippets/fg-importmap.liquid`, 'utf8').replace(/assign fg_js = '[^']*'/, `assign fg_js = '${jsList}'`);
fs.writeFileSync(`${TH}/snippets/fg-importmap.liquid`, im);
fs.rmSync(path.resolve(HERE, '../theme.zip'), { force: true });
execSync(`cd "${TH}" && zip -qr ../theme.zip layout config locales sections snippets templates assets -x '.*'`);
const kb = (p) => Math.round(fs.statSync(p).size / 1024);
console.log('theme.zip', kb(path.resolve(HERE, '../theme.zip')), 'KB;', fs.readdirSync(A).length, 'assets');
