// Static page generator: writes every storefront page as HTML into the Vite root.
// Mirrors the Shopify theme's sections, so each block here has a Liquid twin in ../theme/sections.
import fs from 'node:fs';
import path from 'node:path';
import { icon, starRow, logo, isoAssembly, JOINT_DETAIL, elevation, EMPTY_BAY, PERSON, dimLine } from '../src/lib/svg.js';
import { FINISHES, DEFAULT_CONFIG, price, money, monthly, describe, size, cm, parseConfig } from '../src/lib/shelf.js';
import { PRESETS } from '../src/data/presets.js';
import { REVIEWS, REVIEW_STATS, REVIEW_TOTAL, ROOMS, SHOWROOMS, SAMPLES, FAQ, PRODUCT_FAQ } from '../src/data/content.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const catalog = JSON.parse(fs.readFileSync(`${ROOT}/src/data/products.json`, 'utf8')).data.products.edges.map((e) => e.node);
const P = Object.fromEntries(catalog.map((p) => [p.handle, p]));
const meta = (p, k) => p.metafields.find((m) => m.key === k)?.value;
const visible = catalog.filter((p) => !p.tags.includes('hidden'));
const SITE = 'https://isaiahbjork.github.io/fold-and-grain/';

const pic = (name, { widths = [1000, 600], sizes = '(max-width: 760px) 50vw, 25vw', alt = '', lazy = true, cls = '', w = 1000, h = 1000, priority = false } = {}) => `<picture${cls ? ` class="${cls}"` : ''}>
<source type="image/avif" srcset="${widths.map((x) => `img/${name}-${x}.avif ${x}w`).join(', ')}" sizes="${sizes}">
<img src="img/${name}-${widths[0]}.webp" srcset="${widths.map((x) => `img/${name}-${x}.webp ${x}w`).join(', ')}" sizes="${sizes}" alt="${alt}" width="${w}" height="${h}"${lazy ? ' loading="lazy" decoding="async"' : ''}${priority ? ' fetchpriority="high"' : ''}>
</picture>`;
const imgName = (p, i = 0) => p.images.edges[i].node.url.replace('img/', '');
const fromPrice = (p) => +p.priceRange.minVariantPrice.amount;

// ---------------------------------------------------------------------------- layout
const NAV = [['shop.html', 'Shop'], ['module-shelf.html', 'Build a shelf'], ['rooms.html', 'Rooms'], ['materials.html', 'Materials'], ['trade.html', 'Trade'], ['showrooms.html', 'Showrooms']];
const header = (cur) => `<a class="skip-link" href="#main">Skip to content</a>
<div class="announce"><div class="container"><p style="margin:0">Free white-glove over $1,000<span class="announce__more"> · 100-night trial</span> · <a href="materials.html#samples">Free samples</a></p></div></div>
<header class="site-header" data-header>
<div class="container">
${logo('index.html')}
<nav class="nav" aria-label="Main">${NAV.map(([h, t]) => `<a href="${h}"${h === cur ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<div class="header-actions">
<button class="icon-btn" type="button" data-cart-open aria-label="Open cart" aria-haspopup="dialog">${icon('bag')}<span class="cart-count" data-cart-count aria-hidden="true"></span></button>
<span class="visually-hidden" aria-live="polite" data-cart-live></span>
<button class="icon-btn menu-btn" type="button" data-menu-open aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav">${icon('menu')}</button>
</div>
</div>
</header>
<div class="mobile-nav" id="mobile-nav" role="dialog" aria-modal="true" aria-label="Menu" data-lenis-prevent hidden>
<div class="top">${logo('index.html')}<button class="icon-btn" type="button" data-menu-close aria-label="Close menu">${icon('close')}</button></div>
<div class="mnav__tiles">${[['module-shelf', 'Module Shelf', 'shelf-natural', 'module-shelf.html'], ['daybed', 'Daybed', 'daybed-oat-natural', 'daybed.html'], ['low-bench', 'Low Bench', 'bench-natural', 'low-bench.html'], ['side-table', 'Side Table', 'side-natural', 'side-table.html']].map(([h, t, img, href]) => `<a class="mnav__tile" href="${href}">${pic(img, { widths: [600], sizes: '45vw', alt: '', w: 300, h: 300 })}<span>${t}<small class="num">${h === 'module-shelf' ? 'from ' : ''}${money(fromPrice(P[h]))}</small></span></a>`).join('')}</div>
<nav aria-label="Mobile">${NAV.map(([h, t]) => `<a href="${h}"${h === cur ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<a href="reviews.html">Reviews</a></nav>
<div class="mnav__foot"><a class="chip-btn" href="materials.html#samples">${icon('oak')} Free samples</a><a class="chip-btn" href="showrooms.html">${icon('pin')} Visit a showroom</a></div>
<p class="muted small" style="margin:0">Workshop team on (616) 555-0137, 8 am to 6 pm ET · 100-night trial · Free white-glove over $1,000</p>
</div>`;

const footer = () => `<footer class="site-footer">
<div class="container">
<div class="footer-grid">
<div class="newsletter">
<form data-newsletter novalidate>
<label for="nl-email">A letter from the workshop, once a month.</label>
<div style="display:flex;gap:8px;margin-top:14px"><input id="nl-email" type="email" name="email" autocomplete="email" placeholder="you@example.com" required aria-describedby="nl-note"><button class="btn btn--light" type="submit">Sign up</button></div>
<p id="nl-note" data-form-msg>New finishes, restock dates, the odd care tip. Never a countdown sale.</p>
</form>
</div>
<div><h2>Shop</h2><ul><li><a href="module-shelf.html">Module Shelf</a></li><li><a href="low-bench.html">Low Bench</a></li><li><a href="daybed.html">Daybed</a></li><li><a href="side-table.html">Side Table</a></li><li><a href="textile-cushion.html">Cushions</a></li><li><a href="materials.html#samples">Free samples</a></li></ul></div>
<div><h2>Help</h2><ul><li><a href="materials.html#care">Care guides</a></li><li><a href="module-shelf.html#faq">Assembly FAQ</a></li><li><a href="reviews.html">Reviews</a></li><li><a href="trade.html">Trade program</a></li><li><a href="materials.html#delivery">Delivery &amp; returns</a></li></ul></div>
<div><h2>Showrooms</h2>${SHOWROOMS.map((s) => `<address style="margin-bottom:16px"><b style="color:#fff;font-weight:500">${s.city}</b><br>${s.street}<br>${s.hours.join('<br>')}</address>`).join('')}</div>
</div>
<div class="footer-base"><span>© 2026 Fold &amp; Grain Furniture Co., Grand Rapids, MI. Names, reviews and figures on this site are illustrative.</span><span><a href="privacy.html">Privacy</a> · <a href="terms.html">Terms</a></span></div>
</div>
</footer>`;

const drawer = () => `<div class="drawer" data-drawer aria-hidden="true">
<div class="drawer__scrim" data-cart-close></div>
<section class="drawer__panel" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabindex="-1" data-lenis-prevent>
<div class="drawer__head"><h2 id="cart-title" class="h4">Your cart</h2><button class="icon-btn" type="button" data-cart-close aria-label="Close cart">${icon('close')}</button></div>
<div class="drawer__body" data-cart-body></div>
<div class="drawer__foot" data-cart-foot></div>
</section>
</div>`;

// Exit-intent offer (desktop, once per session, product pages and the cart). Theme twin: snippets/exit-offer.liquid
const exitDialog = () => `<dialog class="exit" data-exit aria-labelledby="exit-t" aria-describedby="exit-d" data-lenis-prevent>
<div class="exit__chips" aria-hidden="true">${SAMPLES.slice(0, 3).map((x) => `<span style="background:${x.css}"></span>`).join('')}</div>
<div class="exit__body"><h2 class="h3" id="exit-t">Live with the wood first.</h2>
<p id="exit-d">Three 10 × 10 cm samples, natural, smoked and black-stained, mailed free in a flat envelope that fits a mailbox. They arrive in 3 business days, and the shelf can wait for them.</p>
<div class="exit__btns"><button class="btn" type="button" data-exit-accept>Order 3 free wood samples</button><button class="link" type="button" data-exit-close>No thanks</button></div></div>
<button class="icon-btn exit__x" type="button" data-exit-close aria-label="Close">${icon('close')}</button>
</dialog>`;

function page({ file, title, desc, body, cur = '', pageId, preload = '', image = 'img/full/room-living.jpg' }) {
  // section headings without full stops (the hero line keeps its one)
  body = body.replace(/(<h[123][^>]*class="h[123][^"]*"[^>]*>)([^<]*?)\.(<\/h[123]>)/g, '$1$2$3');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#F5F1EA">
<link rel="canonical" href="${SITE}${file === 'index.html' ? '' : file}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:image" content="${SITE}${image}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/CabinetGrotesk-800.woff2" as="font" type="font/woff2" crossorigin>
${preload}
<script type="module" src="/src/main.js"></script>
</head>
<body data-page="${pageId}">
${header(cur)}
<main id="main">
${body}
</main>
${footer()}
${drawer()}
${exitDialog()}
</body>
</html>
`;
  fs.writeFileSync(`${ROOT}/${file}`, html);
}

// ---------------------------------------------------------------------------- sections
const stackTitle = (text) => {
  let i = 0;
  return text.split(' ').map((w) => `<span class="stack-word">${[...w].map((ch) => `<span class="stack-letter" style="--i:${i++}">${ch}</span>`).join('')}</span>`).join(' ');
};

const heroSection = () => `<section class="hero" aria-labelledby="hero-title">
<picture>
<source media="(max-width: 760px)" type="image/avif" srcset="img/hero-living-tall-600.avif 600w, img/hero-living-tall-900.avif 900w" sizes="100vw">
<source media="(max-width: 760px)" type="image/webp" srcset="img/hero-living-tall-600.webp 600w, img/hero-living-tall-900.webp 900w" sizes="100vw">
<source type="image/avif" srcset="img/hero-living-1000.avif 1000w, img/hero-living-1600.avif 1600w, img/hero-living-2400.avif 2400w" sizes="100vw">
<img src="img/hero-living-1600.webp" srcset="img/hero-living-1000.webp 1000w, img/hero-living-1600.webp 1600w, img/hero-living-2400.webp 2400w" sizes="100vw" alt="A natural oak Module Shelf with books and ceramics and a smoked oak side table, in late window light" width="2400" height="1350" fetchpriority="high">
</picture>
<div class="container">
<div class="hero__copy">
<h1 id="hero-title" class="h1" aria-label="Furniture that moves house with you."><span aria-hidden="true">${stackTitle('Furniture that moves house with you.')}</span></h1>
<p class="lede">Solid FSC-certified oak that packs flat and clicks back together in ten minutes. Start with one shelf. Add a bay when you move, take one away when you don't need it.</p>
<div class="hero__ctas"><a class="btn" href="module-shelf.html">Shop the Module Shelf ${icon('arrow')}</a><a class="btn btn--ghost" href="#builds">Start from a build</a></div>
<p class="hero__proof">${starRow(5, 'Rated 4.8 out of 5')} <span><b>4.8</b> from 2,416 reviews · 96% assembled in under 15 minutes</span></p>
</div>
</div>
</section>`;

const USPS = [
  ['oak', 'Solid oak, not veneer', '22 mm boards, oiled, end grain on show.'],
  ['wedge', 'No-tool assembly', 'Oak wedges tap home by hand. No Allen key.'],
  ['moon', '100-night trial', 'Live with it. Free collection if it isn\'t right.'],
  ['van', 'Free white-glove over $1,000', 'Two people, room of your choice, packaging gone.'],
];
const uspStrip = () => `<section class="usps" aria-label="Why Fold &amp; Grain"><div class="container"><ul>${USPS.map(([i, t, d]) => `<li>${icon(i)}<div><strong>${t}</strong><span>${d}</span></div></li>`).join('')}</ul></div></section>`;

const quickCard = (h, idx, img) => {
  const p = P[h];
  return `<div class="hot-card" id="hc-${idx}" role="dialog" aria-label="${p.title}" hidden>
${pic(img || imgName(p), { widths: [600], sizes: '84px', alt: '' })}
<div><h3>${p.title}</h3><p class="price">${p.handle === 'module-shelf' ? 'From ' : ''}${money(fromPrice(p))}</p>
${p.handle === 'module-shelf' ? `<a class="btn btn--sm" href="module-shelf.html">Configure</a>` : `<button class="btn btn--sm" type="button" data-quick-add="${p.handle}">Quick add</button> <a class="link small" href="${p.handle}.html" style="margin-left:6px">Details</a>`}</div>
</div>`;
};

// Phones show each 16:9 room as a 4:3 crop (object-position px%); hotspots are re-placed for that crop, and any
// that fall outside it are left to the desktop view.
const CROP = (16 / 9) / (4 / 3);
const mobileX = (x, px = 50) => x * CROP - px * (CROP - 1);
const roomsSection = (headTag = 'h2', { head = true, listHref = 'rooms.html#room-list' } = {}) => {
  let n = 0;
  return `<section class="section${head ? '' : ' section--flush'}" aria-labelledby="rooms-title"><div class="container">
${head ? `<div class="section-head"><div><${headTag} id="rooms-title" class="h2">Three rooms, one kit of parts.</${headTag}></div><p class="lede">Tap a dot to see what's in the picture and add it from there. Everything shown ships in 3 to 10 business days.</p></div>` : `<h2 id="rooms-title" class="visually-hidden">Room lookbook</h2>`}
<div class="rooms" data-rooms>
<div class="rooms__track" data-rooms-track tabindex="0" aria-label="Room lookbook, use the buttons below to switch rooms">
${ROOMS.map((r, ri) => `<figure class="room" id="room-${r.id}" aria-label="${r.name}" style="margin:0;--px:${r.px ?? 50}%">
${pic(`room-${r.id}`, { widths: [1600, 900], sizes: '(max-width: 760px) 135vw, (max-width: 1440px) 100vw, 1330px', alt: r.alt, w: 1600, h: 900 })}
${r.spots.map((s) => { const idx = n++; const mx = mobileX(s.x, r.px); return `<button class="hotspot${mx < 7 || mx > 93 ? ' hotspot--wide' : ''}" type="button" style="--x:${s.x}%;--y:${s.y}%;--mx:${mx.toFixed(1)}%" aria-expanded="false" aria-controls="hc-${idx}" aria-label="${P[s.h].title}, ${money(fromPrice(P[s.h]))}${s.h === 'module-shelf' ? ' and up' : ''}" data-hot="${idx}" data-x="${s.x}" data-y="${s.y}"></button>${quickCard(s.h, idx, s.img)}`; }).join('')}
<figcaption class="room__label">${r.name} · ${r.caption}</figcaption>
</figure>`).join('')}
</div>
<div class="rooms__controls"><div class="rooms__dots ix-tabs" role="group" aria-label="Choose a room">${ROOMS.map((r, i) => `<button type="button" data-room-go="${i}" aria-current="${i === 0}"><span class="ix-n num" aria-hidden="true">0${i + 1}</span>${r.name}</button>`).join('')}</div><a class="link rooms__list" href="${listHref}">See every room as a list</a></div>
</div>
</div></section>`;
};

const seg = (name, legend, opts, val) => `<fieldset><legend>${legend}</legend><div class="seg">${opts.map(([v, b, len]) => `<label><input type="radio" name="${name}" value="${v}"${v == val ? ' checked' : ''}><span class="opt"><span><b>${b}</b><br><small data-len="${len}">${cm(len)} cm</small></span></span></label>`).join('')}</div></fieldset>`;

// Risk reversal at the buy box: delivery date, returns window, guarantee. One calm row.
const riskRow = (eta, soft = false) => `<ul class="risk" aria-label="Delivery, returns and guarantee"><li>${icon('van')}<span>${eta}</span></li><li>${icon('moon')}<span>100 nights to decide, ${soft ? 'free returns' : 'free collection'}</span></li><li>${icon(soft ? 'check' : 'shield')}<span>${soft ? 'Cover washes at 40°C (104°F)' : '10-year guarantee'}</span></li></ul>`;
// "Pairs with": curated per product (theme: a product_list setting, falling back to complementary recommendations)
const PAIRS = { 'module-shelf': ['wall-anchor-kit', 'oil-care-kit', 'side-table'], 'low-bench': ['textile-cushion', 'oil-care-kit', 'side-table'], daybed: ['textile-cushion', 'side-table', 'oil-care-kit'], 'side-table': ['oil-care-kit', 'textile-cushion', 'low-bench'], 'textile-cushion': ['daybed', 'low-bench', 'oil-care-kit'] };
const PAIR_NOTE = { 'wall-anchor-kit': 'For shelves of 4 levels and up', 'oil-care-kit': 'A year of upkeep', 'side-table': 'Same oak, same finishes', 'textile-cushion': 'Washable cotton-linen', 'low-bench': 'Seat, shoe shelf, plant stand', daybed: 'Guest bed by night' };
const pairsHTML = (handle, heading = 'Pairs with') => `<section class="pairs" aria-labelledby="pairs-${handle}"><h2 class="h4" id="pairs-${handle}">${heading}</h2><ul>${PAIRS[handle].map((h) => { const q = P[h]; const pr = +q.variants.edges[0].node.price.amount; const hasPage = !q.tags.includes('hidden'); return `<li>${pic(imgName(q), { widths: [600], sizes: '96px', alt: '', w: 96, h: 96 })}<div><p class="pairs__t">${hasPage ? `<a href="${h}.html">${q.title}</a>` : q.title}</p><p class="small muted">${PAIR_NOTE[h] || ''}</p><p class="num">${money(pr)}</p></div><button class="btn btn--ghost btn--sm" type="button" data-quick-add="${h}" aria-label="Add ${q.title}, ${money(pr)}">Add</button></li>`; }).join('')}</ul></section>`;
const recentHTML = (p) => `<section class="recent section--tight" data-recent hidden aria-labelledby="recent-t"><div class="container"><h2 id="recent-t" class="h4">Recently viewed</h2><ul class="recent__list" data-recent-list></ul></div>
<script type="application/json" data-recent-self>${JSON.stringify({ handle: p.handle, title: p.title, url: `${p.handle}.html`, image: `img/${imgName(p)}-600.webp`, price: p.variants.edges.length > 1 ? `from ${money(fromPrice(p))}` : money(fromPrice(p)) })}</script></section>`;
const REVIEW_COUNT = Object.fromEntries(Object.entries(REVIEW_STATS).map(([k, v]) => [k, v.count])); // sums to 2,416
const badgeOf = (p) => p.tags.find((t) => t.startsWith('badge:'))?.slice(6);

const configurator = ({ id = 'build', heading = 'h2', standalone = false, head = '' } = {}) => {
  const c = DEFAULT_CONFIG; const pr = price(c); const d = describe(c);
  return `<div class="config__grid" data-configurator id="${id}-cfg">
<div>
<div class="stage" data-stage>
<picture class="stage__poster"><source media="(max-width: 980px)" type="image/avif" srcset="img/config-poster-sq-800.avif"><source media="(max-width: 980px)" type="image/webp" srcset="img/config-poster-sq-800.webp"><source type="image/avif" srcset="img/config-poster-600.avif 600w, img/config-poster-1000.avif 1000w" sizes="58vw"><img src="img/config-poster-1000.webp" srcset="img/config-poster-600.webp 600w, img/config-poster-1000.webp 1000w" sizes="58vw" alt="Module Shelf, 3 bays by 4 levels in natural oak with a door and a drawer" width="1000" height="800"${standalone ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}></picture>
<p class="stage__hint" data-hint hidden>${icon('rotate', 'icon')} <span>Drag to turn it<span class="stage__hint-more"> · tap a cubby for a door or drawer</span></span></p>
<button class="chip-btn stage__load" type="button" data-load3d hidden>${icon('ar')} View in 3D</button>
<div class="stage__hud">
<span class="stage__dims num" data-dims aria-hidden="true">${d.dims}</span>
<div class="stage__btns"><button class="chip-btn" type="button" data-ar>${icon('ar')} View in your room</button></div>
</div>
<div class="drawing stage__scale" data-drawing id="${id}-scale" hidden>
<div class="drawing__head"><h2 class="drawing__t">Front elevation, to scale <span>next to a <b data-len="1.75" style="font-weight:inherit">69 in</b> person</span></h2><div class="unit-toggle" role="group" aria-label="Units"><button type="button" aria-pressed="false" data-unit="cm">cm</button><button type="button" aria-pressed="true" data-unit="in">in</button></div></div>
<div class="drawing__svg" data-elevation>${elevation(c)}</div>
</div>
<div class="stage__views" role="group" aria-label="Viewer"><button type="button" aria-pressed="true" data-view="3d">3D</button><button type="button" aria-pressed="false" data-view="scale" aria-controls="${id}-scale">To scale</button></div>
</div>
</div>
<form class="panel" data-config-form aria-label="Configure your Module Shelf">
${standalone ? head : `<div><p class="eyebrow">The Module Shelf</p><${heading} class="h2" id="${id}-title">Build your shelf.</${heading}><p class="edit" style="font-size:1.25rem;margin-top:12px">Every bay is 60 cm. Every level is 38 cm. The rest is up to you.</p></div>`}
${seg('bays', 'Width <span data-w>182 cm</span>', [2, 3, 4].map((b) => [b, `${b} bays`, size({ bays: b, levels: 3 }).w]), c.bays)}
${seg('levels', 'Height <span data-h>122 cm</span>', [3, 4, 5].map((l) => [l, `${l} levels`, size({ bays: 2, levels: l }).h]), c.levels)}
<fieldset><legend>Finish <span data-finish-note>${FINISHES[c.finish].note}</span></legend><div class="swatches">${Object.entries(FINISHES).map(([k, f]) => `<label class="swatch"><input type="radio" name="finish" value="${k}"${k === c.finish ? ' checked' : ''}><span class="sw"><i style="--c:${f.swatch}"></i>${f.label}</span></label>`).join('')}</div></fieldset>
<fieldset><legend>Doors and drawers <span data-fronts-sum>1 door · 1 drawer</span></legend>
<div class="fronts-wrap"><div class="fronts" data-fronts role="group" aria-label="Cubbies, top row first. Each tap changes open, door, drawer." style="--bays:${c.bays};--rows:${c.levels - 1}"></div>
<ul class="fronts__key small"><li><i class="k-door" aria-hidden="true"></i><span><b>Door</b> $95, finger-hole pull</span></li><li><i class="k-drawer" aria-hidden="true"></i><span><b>Drawer</b> $120, waxed oak runners</span></li><li class="muted">Tap a cubby here or on the shelf. Fronts fit later too.</li></ul></div>
<div class="fitted" data-fitted><p data-fitted-text tabindex="-1"><b>Fit every bay</b> with a door or drawer and all the fronts are 10% off.</p><button type="button" class="btn btn--ghost btn--sm" data-fit>Fit every bay</button></div>
<span class="visually-hidden" aria-live="polite" data-cfg-live></span>
</fieldset>
<div class="buybox">
<div class="buybox__price"><div><span class="visually-hidden">Price</span><span class="price-big num" data-price aria-live="polite">${money(pr.total)}</span></div><div class="buybox__fin">or 4 × <b data-four>${money(Math.round(pr.total * 25) / 100)}</b> interest-free<br>or <b data-monthly>${money(monthly(pr.total))}/mo</b> with Shop Pay</div></div>
<p class="summary-line" data-summary>${d.title}</p>
<div class="stock" data-stock><span class="dot" aria-hidden="true"></span><div><strong data-stock-title>In stock, ships in 3 days.</strong><br><span data-eta aria-live="polite">Arrives by …</span></div></div>
<p class="cutoff" data-cutoff></p>
<label style="display:flex;gap:10px;align-items:flex-start;font-size:.9375rem"><input type="checkbox" name="whiteglove" checked style="margin-top:4px;width:18px;height:18px;accent-color:#5B3A29"> <span><b style="font-weight:500">White-glove delivery</b> <span data-wg-note>free on this order</span>: two people carry it to the room you choose and take the packaging away.</span></label>
<button class="btn btn--block" type="submit" data-add-config>Add configuration to cart</button>
<p class="share-row"><button type="button" class="link" data-share>Copy a link to this build</button><span class="small muted" data-share-msg aria-live="polite"></span></p>
${riskRow('<span data-risk-eta>Arrives in about a week</span>')}
<p class="start-small" data-start-small hidden><span data-start-small-text></span></p>
</div>
</form>
</div>`;
};

const assemblySection = () => `<section class="assembly" data-assembly aria-labelledby="asm-title">
<div class="container"><div class="assembly__pin" data-assembly-pin>
<div>
<h2 id="asm-title" class="h2">Ten minutes.<br>No tools.</h2>
<p class="assembly__timer" aria-hidden="true" data-timer>0:00</p>
<ol data-steps>
<li data-at="0"><b>Stand the two sides up.</b><span>They're labeled A, slots facing in. Lean them on the wall.</span></li>
<li data-at="0.25"><b>Drop the shelves into the slots.</b><span>Each shelf (B) has a tenon at both ends that passes through the side.</span></li>
<li data-at="0.6"><b>Tap the oak wedges home.</b><span>Push a wedge (C) through each tenon with your palm. You'll hear it click.</span></li>
<li data-at="0.9"><b>Hang doors and drawers.</b><span>Their pins sit in the same wedge holes. Add more any time.</span></li>
</ol>
</div>
<div class="assembly__art">${isoAssembly()}<div class="iso-legend"><span>A · Side panel ×2</span><span>B · Shelf ×4</span><span>C · Oak wedge ×8</span></div></div>
</div></div>
</section>`;

const materialsSection = (headTag = 'h2') => `<section class="section" id="materials" aria-labelledby="mat-title"><div class="container"><div class="materials__grid">
<figure class="materials__img" style="margin:0">${pic('oak-macro', { widths: [900, 600], sizes: '(max-width: 860px) 100vw, 50vw', alt: 'Close-up of oiled quarter-sawn white oak: an oak wedge driven through a tenon, straight grain and the pale ray fleck quarter-sawn oak is known for', w: 900, h: 1117 })}<figcaption>White oak, quarter-sawn, hardwax oil. The wedge is the only fixing.</figcaption></figure>
<div class="materials__copy">
<${headTag} id="mat-title" class="h2">Oak you can sand back in twenty years.</${headTag}>
<p class="lede" style="margin-top:20px">Every board is solid, FSC-certified white oak from Pennsylvania and Wisconsin mills, dried for six weeks and finished in our Grand Rapids workshop. A scratch is a sanding job, not a write-off.</p>
<div style="margin-top:28px">
<div class="claim"><b>22 mm</b><span>Solid boards throughout. No veneer, no MDF core, no plastic fixings.</span></div>
<div class="claim"><b>FSC</b><span>We buy only FSC-certified white oak, from two mills in Pennsylvania and Wisconsin, and keep the paperwork for every batch.</span></div>
<div class="claim"><b>0 VOC</b><span>Plant-based hardwax oil. Safe for a child's room the day it arrives.</span></div>
</div>
<div class="samples" id="samples" data-samples>
<h3 class="h4">Order free samples</h3>
<p class="small muted" style="margin:6px 0 12px">Pick up to five. They arrive in an envelope in 3 business days.</p>
<div class="sample-list" role="group" aria-label="Samples">${SAMPLES.map((s, i) => `<div class="sample"><input type="checkbox" id="smp-${i}" value="${s.name}"><label for="smp-${i}"><span class="chip" style="background:${s.css}"></span>${s.name}</label></div>`).join('')}</div>
<div class="samples__bar"><span class="small" data-sample-count aria-live="polite">0 of 5 chosen</span><button class="btn btn--sm" type="button" data-sample-add disabled>Add samples to cart, free</button></div>
</div>
</div>
</div></div></section>`;

const reviewCard = (r) => `<article class="review" data-room="${r.room}" data-h="${r.h}" data-stars="${r.stars}" data-iso="${r.iso}"${r.photo ? ' data-photo' : ''}>
${r.photo ? pic(r.photo, { widths: [700], sizes: '(max-width: 620px) 100vw, 33vw', alt: r.photoAlt, w: 700, h: 525 }) : ''}
<div class="review__body">
${starRow(r.stars)}
<h3 class="h4">${r.title}</h3>
<blockquote><p style="margin:0">${r.text}</p></blockquote>
<p class="review__meta"><span>${r.roomLabel}</span>${r.mins == null ? '' : `<span class="review__mins">${r.mins < 2 ? 'No assembly' : `<b class="num">${r.mins}</b> min build`}</span>`}<span>${r.product}</span></p>
<footer><b>${r.name}</b>, ${r.city} · ${r.date}</footer>
${r.reply ? `<div class="reply"><b>Reply from ${r.reply.by}:</b> ${r.reply.text}</div>` : ''}
</div>
</article>`;
const breakdown = (st, label) => `<div class="rbd"><p class="rbd__avg"><b class="num">${st.avg.toFixed(1)}</b><span>${starRow(Math.round(st.avg), `Rated ${st.avg} out of 5`)}<span class="small muted">${st.count.toLocaleString('en-US')} ${label}</span></span></p>
<ul class="rbd__bars" aria-label="Rating breakdown">${st.dist.map((pc, i) => `<li><span>${5 - i} star</span><i style="--w:${pc}%" aria-hidden="true"></i><span class="num">${pc}%</span></li>`).join('')}</ul></div>`;
const byDate = (a, b) => b.iso.localeCompare(a.iso);
// Home: three photographed reviews and the totals. Product pages: that product's reviews only, with its own breakdown.
// Reviews page: everything, filterable by product, sortable, photos-only, and paged.
const reviewsSection = (mode = 'home', handle = null) => {
  if (mode === 'home') {
    const pick = REVIEWS.filter((r) => r.photo);
    return `<section class="section reviews-home" aria-labelledby="rev-title"><div class="container">
<div class="section-head"><div><p class="eyebrow">Reviews</p><h2 id="rev-title" class="h2">Photographed in their homes, not ours.</h2></div>
<div class="reviews__stat"><div class="stat"><b>4.8</b><span>from ${REVIEW_TOTAL.count.toLocaleString('en-US')} reviews</span></div><div class="stat"><b>96%</b><span>assembled in under 15 min*</span></div></div></div>
<div class="review-cols review-cols--3">${pick.map(reviewCard).join('')}</div>
<p class="small muted" style="margin-top:24px">*Of 1,284 reviewers who timed their build, Jan–Nov 2026. <a class="link" href="reviews.html">Read all ${REVIEW_TOTAL.count.toLocaleString('en-US')} reviews</a></p>
</div></section>`;
  }
  if (mode === 'product') {
    const st = REVIEW_STATS[handle]; const own = REVIEWS.filter((r) => r.h === handle).sort((a, b) => !!b.photo - !!a.photo || byDate(a, b));
    return `<section class="section reviews-pdp" id="reviews" aria-labelledby="rev-title"><div class="container reviews-pdp__grid">
<div class="reviews-pdp__side"><p class="eyebrow">Reviews</p><h2 id="rev-title" class="h3">What owners say</h2>${breakdown(st, 'reviews')}<a class="btn btn--ghost btn--sm" href="reviews.html?product=${handle}">All ${st.count.toLocaleString('en-US')} reviews</a></div>
<div class="review-cols review-cols--2">${own.map(reviewCard).join('')}</div>
</div></section>`;
  }
  const all = [...REVIEWS].sort(byDate);
  const prods = [['all', 'All pieces'], ...Object.keys(REVIEW_STATS).map((h) => [h, P[h].title.replace('Textile ', '')])];
  return `<section class="section reviews-all" aria-labelledby="rev-title" data-reviews><div class="container">
<h2 id="rev-title" class="visually-hidden">All reviews</h2>
<div class="reviews-all__top">${breakdown(REVIEW_TOTAL, 'reviews across the range')}<p class="small muted">We reply to every review under four stars, in public, and say what we changed. The 96% figure is from the 1,284 reviewers who timed their build, Jan–Nov 2026.</p></div>
<div class="reviews-all__bar"><div class="tabs ix-tabs" role="group" aria-label="Filter by piece">${prods.map(([h, t], i) => `<button type="button" aria-pressed="${i === 0}" data-rf="${h}">${t}${h === 'all' ? '' : ` <span class="num muted">${REVIEW_STATS[h].count.toLocaleString('en-US')}</span>`}</button>`).join('')}</div>
<div class="reviews-all__tools"><label class="check-pill"><input type="checkbox" data-rphoto> With photos</label><label class="select-pill"><span class="visually-hidden">Sort reviews</span><select data-rsort><option value="new">Most recent</option><option value="high">Highest rated</option><option value="low">Lowest rated</option></select></label></div></div>
<p class="small muted" data-rcount aria-live="polite"></p>
<div class="review-cols review-cols--3" data-review-grid>${all.map(reviewCard).join('')}</div>
<p class="small muted" data-review-empty hidden>No reviews match that yet.</p>
<div class="reviews-all__more"><button type="button" class="btn btn--ghost" data-rmore>Show more reviews</button></div>
</div></section>`;
};

const tradeBand = () => `<section class="trade-band section--tight" aria-labelledby="trade-title"><div class="container">
<h2 id="trade-title" class="h2">Interior designers get 15% and a dedicated rep.</h2>
<div class="side"><p>Trade pricing on every order, CAD and SketchUp files for each module, sample boxes for clients, and one person who answers the phone. Approval takes two business days.</p><a class="btn btn--light" href="trade.html">Apply for trade ${icon('arrow')}</a></div>
</div></section>`;

// each swatch on a card swaps the card to that finish's own photograph
const CARD_IMGS = { 'module-shelf': ['shelf-natural', 'shelf-smoked', 'shelf-black'], 'low-bench': ['bench-natural', 'bench-smoked'], daybed: ['daybed-oat-natural', 'daybed-rust-natural', 'daybed-fern-natural'], 'side-table': ['side-natural', 'side-smoked', 'side-black'], 'textile-cushion': ['cushion-oat', 'cushion-rust', 'cushion-fern'] };
const CARD_NAMES = { 'module-shelf': ['Natural oak', 'Smoked oak', 'Black-stained ash'], 'low-bench': ['Natural oak', 'Smoked oak'], daybed: ['Oat', 'Rust', 'Fern'], 'side-table': ['Natural oak', 'Smoked oak', 'Black-stained ash'], 'textile-cushion': ['Oat', 'Rust', 'Fern'] };
const productCard = (p) => {
  const sw = JSON.parse(meta(p, 'swatches') || '[]');
  const imgs = CARD_IMGS[p.handle] || [];
  const TYPE = { 'module-shelf': 'shelving', 'low-bench': 'seating', daybed: 'beds', 'side-table': 'tables', 'textile-cushion': 'textiles' };
  const fin = [...new Set(p.variants.edges.map((e) => Object.keys(FINISHES).find((k) => e.node.title.includes(FINISHES[k].label))).filter(Boolean))];
  return `<article class="card" data-type="${TYPE[p.handle]}" data-room-tags="${p.tags.filter((t) => t.startsWith('room:')).map((t) => t.slice(5)).join(' ')}" data-finish="${fin.join(' ')}" data-price="${fromPrice(p)}" data-order="${visible.indexOf(p) * 2}">
<div class="card__img">${pic(imgName(p), { alt: p.images.edges[0].node.altText })}${meta(p, 'badge') ? `<span class="badge">${meta(p, 'badge')}</span>` : ''}</div>
<div class="dots" role="group" aria-label="${p.title}: ${sw.length} ${p.handle === 'daybed' || p.handle === 'textile-cushion' ? 'colors' : 'finishes'}">${sw.map((c, i) => imgs[i] ? `<button type="button" style="--c:${c}" data-card-img="${imgs[i]}" aria-label="${CARD_NAMES[p.handle][i]}" aria-pressed="${i === 0}"></button>` : `<i style="--c:${c}"></i>`).join('')}</div>
<h3><a href="${p.handle}.html">${p.title}</a></h3>
<p class="price" style="margin:0">${p.handle === 'module-shelf' ? 'From ' : ''}${money(fromPrice(p))}</p>
<p class="small muted" style="margin:0">${meta(p, 'tagline')}</p>
</article>`;
};

const ALT_SHELF = { natural: 'Module Shelf in natural oak, three bays by four levels, with a door and a drawer', smoked: 'Module Shelf in smoked oak, three bays by four levels, with a door and a drawer', black: 'Module Shelf in black-stained ash, three bays by four levels, with a door and a drawer' };
const configSection = () => `<section class="config section" id="build" aria-labelledby="build-title"><div class="container">${configurator({ id: 'build' })}</div></section>`;

const DETAILS = {
  'low-bench': [['detail-bench-joint', 'The stretcher passes through the leg and an oak wedge locks it', 'The joint: stretcher through the leg, one oak wedge'], ['detail-bench-end', 'End of the 28 mm oak seat over a slab leg', 'A 28 mm seat, the grain running the full length']],
  daybed: [['detail-daybed-leg', 'Corner of the oak platform and one of its six square legs, set back from the edge', 'Six legs, set back so the frame seems to float'], ['detail-daybed-bolster', 'An oat cotton-linen bolster resting on the mattress', 'Cotton-linen covers zip off and wash at 40°C (104°F)']],
  'side-table': [['detail-side-base', 'The two oak slabs half-lapped into a cross at the base', 'Two slabs, half-lapped into a cross. No fixings'], ['detail-side-top', 'Edge of the oak top over the slab base', 'A 24 mm top with the end grain on show']],
  'textile-cushion': [['detail-cushion-weave', 'Close-up of the oat cotton-linen weave', 'A heavy plain weave with linen slubs, not see-through'], ['detail-cushion-edge', 'The flanged edge and corner of the cushion', 'A 1 cm flange edge, zip hidden underneath']],
};
const HAS_3D = new Set(['low-bench', 'daybed', 'side-table']);
const SPECS = {
  'module-shelf': [['Sizes', '2, 3 or 4 bays wide (122, 182, 242 cm) by 3, 4 or 5 levels high (84, 122, 160 cm). 34 cm deep.'], ['Modules', 'Every bay is 60 cm on center, every level 38 cm. Bays and levels can be added later.'], ['Materials', 'Solid FSC-certified white oak, 22 mm boards, plant-based hardwax oil. Black-stained finish on solid ash.'], ['Doors and drawers', 'Reeded fronts in the same wood. Doors have a finger-hole pull; drawers run on waxed oak runners. Any cubby, any time.'], ['Load', '25 kg per shelf, 12 kg per drawer, spread evenly.'], ['Assembly', 'About 10 minutes for a 3 × 4, alone. No tools: oak wedges lock every shelf.'], ['In the box', 'Side panels, shelves, wedges, fronts, a wall strap with fixings for plaster, drywall and brick, and a one-page sheet.'], ['Packaging', 'Flat, in 2 to 4 boxes, each under 25 kg. Recycled cardboard, no foam.'], ['Care', 'A damp cloth day to day. A thin coat of hardwax oil once a year.'], ['Guarantee', '10 years on every joint and board. 100-night trial.']],
  'low-bench': [['Dimensions', '120 cm wide, 36 cm deep, 44 cm high (47¼ × 14¼ × 17¼ in).'], ['Weight', '14 kg. Takes 180 kg spread along the seat.'], ['Materials', 'Solid FSC-certified white oak, 28 mm seat and legs, plant-based hardwax oil. Natural or smoked oak.'], ['Assembly', 'About three minutes: the stretcher passes through both legs and two oak wedges lock it. No tools.'], ['In the box', 'Seat, two legs, the stretcher and two oak wedges.'], ['Packaging', 'One flat box, 126 × 40 × 10 cm, 16 kg.'], ['Care', 'A damp cloth day to day; a fresh coat of oil once a year.'], ['Guarantee', '10 years. 100-night trial.']],
  daybed: [['Dimensions', '200 cm long, 90 cm deep, seat at 42 cm; 62 cm to the top of the bolsters.'], ['Mattress', '15 cm pocket-sprung single, 90 × 190 cm, firm. Any standard single up to 20 cm fits the frame.'], ['Materials', 'Solid FSC-certified white oak frame on six legs. Covers in 55% cotton, 45% linen, 420 g/m², in oat, rust or fern.'], ['Load', 'Two adults sitting, one sleeping. 250 kg spread.'], ['Assembly', 'About ten minutes: four frame parts, the slat deck, then the mattress. No tools.'], ['In the box', 'Frame in four parts, slat deck, mattress (rolled) and two bolsters.'], ['Packaging', 'Three boxes: frame 205 × 30 × 14 cm (24 kg), deck 95 × 60 × 12 cm, mattress roll.'], ['Care', 'Wipe the oak. Covers zip off and wash at 40°C (104°F), low spin.'], ['Guarantee', '10 years on the frame, 5 on the mattress. 100-night trial.']],
  'side-table': [['Dimensions', '45 × 45 cm top, 50 cm high (17¾ × 17¾ × 19¾ in).'], ['Weight', '9 kg. Takes 25 kg: a lamp, books and a coffee.'], ['Materials', 'Solid FSC-certified white oak, 24 mm top and base, plant-based hardwax oil. Black-stained finish on solid ash.'], ['Assembly', 'None to speak of: the two slabs half-lap into a cross and the top sits on it. No fixings.'], ['Packaging', 'One flat box, 52 × 52 × 9 cm, 11 kg. It packs to 7 cm.'], ['Care', 'Takes a hot mug; use a coaster for a wet glass. Oil once a year.'], ['Guarantee', '10 years. 100-night trial.']],
  'textile-cushion': [['Dimensions', '50 × 50 cm, about 16 cm deep when plumped.'], ['Cover', '55% cotton, 45% linen, 420 g/m² plain weave, with a 1 cm flange edge and a hidden zip.'], ['Inner', 'Recycled polyester fiber, 900 g, feather-free.'], ['Colors', 'Oat, rust and fern, woven from the same yarn as the Daybed covers.'], ['Care', 'Cover washes at 40°C (104°F). Line dry.'], ['Delivery', 'Mailed free in 3 to 5 business days. 100-night trial.']],
};

// Named builds, rendered by the configurator's own 3D. Each opens the configurator set up that way.
const presetCard = (pr) => { const c = parseConfig(pr.code); const t = price(c).total; return `<article class="card card--preset" data-type="shelving" data-room-tags="${pr.room}" data-finish="${c.finish}" data-price="${t}" data-order="${PRESETS.indexOf(pr) + 1}">
<div class="card__img">${pic(`preset-${pr.id}`, { widths: [600, 1000], sizes: '(max-width: 760px) 50vw, 25vw', alt: `Module Shelf, ${pr.note}` })}<span class="badge">${c.bays} × ${c.levels}</span></div>
<h3><a href="module-shelf.html?config=${pr.code}">${pr.name}</a></h3>
<p class="price" style="margin:0">${money(t)}</p>
<p class="small muted" style="margin:0">${pr.note}</p>
</article>`; };
const presetsSection = () => `<section class="section presets" id="builds" aria-labelledby="builds-title"><div class="container">
<div class="section-head"><div><h2 id="builds-title" class="h2">Start from a build, change anything</h2></div><p class="lede">Four ways people set up the Module Shelf. Each opens the configurator with that build loaded, so you can move a door, add a bay or change the oak.</p></div>
<div class="cards">${PRESETS.map(presetCard).join('')}</div>
<div class="presets__own"><p>Or start with an empty frame: pick the width, the height, the oak and where every door goes.</p><a class="btn" href="module-shelf.html">Build your own ${icon('arrow')}</a></div>
</div></section>`;
// Home keeps a short materials note; the full story and the samples live on the Materials page.
const materialsTeaser = () => `<section class="section mat-teaser" aria-labelledby="mat-title"><div class="container mat-teaser__grid">
<figure class="mat-teaser__img">${pic('oak-macro', { widths: [900, 600], sizes: '(max-width: 860px) 100vw, 40vw', alt: 'Close-up of oiled quarter-sawn white oak: an oak wedge driven through a tenon', w: 900, h: 1117 })}</figure>
<div><h2 id="mat-title" class="h2">Oak you can sand back in twenty years</h2>
<p class="lede" style="margin-top:18px">Solid white oak, 22 mm thick, oiled in Grand Rapids. No veneer, no MDF core, no plastic fixings, so a scratch is a sanding job, not a write-off.</p>
<div class="hero__ctas"><a class="btn btn--ghost" href="materials.html">Materials and care</a><a class="link" href="materials.html#samples">Order free samples</a></div></div>
</div></section>`;
// The Module Shelf page gets the assembly as four steps; the scroll-driven version lives on the home page.
const assemblyCompact = () => `<section class="section asm-compact" aria-labelledby="asmc-title"><div class="container">
<div class="section-head"><div><h2 id="asmc-title" class="h2">Ten minutes, no tools</h2></div><p class="lede">96% of the reviewers who timed it built a 3 × 4 in under 15 minutes, alone.</p></div>
<ol class="asm-compact__steps">${[['Stand the sides up', 'Labeled A, slots facing in. Lean them on the wall.'], ['Drop in the shelves', 'Each shelf has a tenon at both ends that passes through the side.'], ['Tap the wedges home', 'One oak wedge through each tenon, with your palm. It clicks.'], ['Hang the fronts', 'Doors and drawers pin into any cubby, now or later.']].map(([t, d], i) => `<li><span class="num">0${i + 1}</span><b>${t}</b><p>${d}</p></li>`).join('')}</ol>
</div></section>`;
// Rooms page: each room as a spread, picture with hotspots beside its shopping list (not the home slider).
let spreadN = 100;
const roomSpread = (r) => `<section class="spread" data-rooms aria-labelledby="sp-${r.id}"><div class="container spread__grid">
<figure class="room" id="room-${r.id}" style="margin:0;--px:${r.px ?? 50}%">
${pic(`room-${r.id}`, { widths: [1600, 900], sizes: '(max-width: 980px) 100vw, 64vw', alt: r.alt, w: 1600, h: 900 })}
${r.spots.map((sp) => { const idx = spreadN++; const mx = mobileX(sp.x, r.px); return `<button class="hotspot${mx < 7 || mx > 93 ? ' hotspot--wide' : ''}" type="button" style="--x:${sp.x}%;--y:${sp.y}%;--mx:${mx.toFixed(1)}%" aria-expanded="false" aria-controls="hc-${idx}" aria-label="${P[sp.h].title}, ${money(fromPrice(P[sp.h]))}" data-hot="${idx}" data-x="${sp.x}" data-y="${sp.y}"></button>${quickCard(sp.h, idx, sp.img)}`; }).join('')}
</figure>
<div class="spread__list"><h2 class="h3" id="sp-${r.id}">${r.name}</h2><p class="small muted" style="margin:6px 0 14px">${r.caption}</p>
<ul>${[...new Map(r.spots.map((sp) => [sp.h, sp])).values()].map((sp) => { const q = P[sp.h]; return `<li>${pic(sp.img || imgName(q), { widths: [600], sizes: '64px', alt: '', w: 64, h: 64 })}<div><a href="${sp.h}.html">${q.title}</a><span class="num muted">${sp.h === 'module-shelf' ? 'from ' : ''}${money(fromPrice(q))}</span></div>${sp.h === 'module-shelf' ? '<a class="btn btn--ghost btn--sm" href="module-shelf.html">Configure</a>' : `<button class="btn btn--ghost btn--sm" type="button" data-quick-add="${sp.h}" aria-label="Add ${q.title}, ${money(fromPrice(q))}">Add</button>`}</li>`; }).join('')}</ul></div>
</div></section>`;

// ---------------------------------------------------------------------------- pages
const heroPreload = `<link rel="preload" as="image" type="image/avif" media="(min-width: 761px)" imagesrcset="img/hero-living-1000.avif 1000w, img/hero-living-1600.avif 1600w, img/hero-living-2400.avif 2400w" imagesizes="100vw" fetchpriority="high">`;

page({
  file: 'index.html', pageId: 'home', title: 'Fold & Grain · Solid oak furniture that moves house with you',
  desc: 'Modular solid-oak shelving, benches, a daybed and side tables. Flat-packed, no-tool assembly in 10 minutes, 100-night trial, free white-glove delivery over $1,000.',
  preload: heroPreload,
  body: [heroSection(), uspStrip(),
    `<section class="section" aria-labelledby="range-title"><div class="container"><div class="section-head"><div><h2 id="range-title" class="h2">Four pieces, one set of wedges</h2></div><p class="lede">Every piece shares the same joint and the same three finishes. <a class="link" href="shop.html">Shop everything</a></p></div><div class="cards">${visible.slice(0, 4).map(productCard).join('')}</div></div></section>`,
    presetsSection(), roomsSection(), assemblySection(), materialsTeaser(), reviewsSection('home'), tradeBand()].join('\n'),
});

page({
  file: 'module-shelf.html', pageId: 'pdp-shelf', cur: 'module-shelf.html', title: 'Module Shelf, solid oak, configurable · Fold & Grain',
  desc: 'Configure a solid oak Module Shelf: 2 to 4 bays, 3 to 5 levels, three finishes, doors and drawers. Live price and delivery date. View it in your room in AR.',
  image: 'img/full/shelf-natural.jpg',
  preload: `<link rel="preload" as="image" type="image/avif" media="(max-width: 980px)" href="img/config-poster-sq-800.avif" fetchpriority="high"><link rel="preload" as="image" type="image/avif" media="(min-width: 981px)" imagesrcset="img/config-poster-600.avif 600w, img/config-poster-1000.avif 1000w" imagesizes="58vw" fetchpriority="high">`,
  body: `<div class="container"><nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> / <a href="shop.html">Shelving</a> / <span aria-current="page">Module Shelf</span></nav>
</div>
<section class="config config--pdp" style="background:var(--linen)" aria-label="Configurator"><div class="container">${configurator({ id: 'pdp', standalone: true, head: `<div class="panel__head">${badgeOf(P['module-shelf']) ? `<p class="badge-inline">${badgeOf(P['module-shelf'])}</p>` : ''}<h1 class="pdp-title">Module Shelf</h1><p class="lede">${meta(P['module-shelf'], 'tagline')}</p><a class="rating-link" href="#reviews">${starRow(5, 'Rated 4.8 out of 5')} <span><b>4.8</b> · 1,302 reviews</span></a></div>` })}
<div class="shelf-photos" aria-label="Photographs of the Module Shelf">
<figure class="shelf-photos__studio">${Object.keys(FINISHES).map((f, i) => `<div data-shelf-photo="${f}"${i ? ' hidden' : ''}>${pic(`shelf-${f}`, { widths: [1000, 600], sizes: '(max-width: 760px) 80vw, 22vw', alt: ALT_SHELF[f] })}</div>`).join('')}<figcaption>In <span data-shelf-photo-label>${FINISHES.natural.label.toLowerCase()}</span>, 3 × 4 with a door and a drawer</figcaption></figure>
<figure>${pic('room-living', { widths: [900, 1600], sizes: '(max-width: 760px) 80vw, 38vw', alt: 'A natural oak Module Shelf in a living room with a Low Bench and an armchair', w: 1600, h: 900 })}<figcaption>Living room, natural oak</figcaption></figure>
<figure>${pic('room-study', { widths: [900, 1600], sizes: '(max-width: 760px) 80vw, 38vw', alt: 'A smoked oak Module Shelf used as a credenza in a study', w: 1600, h: 900 })}<figcaption>Study, smoked oak as a credenza</figcaption></figure>
</div>
${pairsHTML('module-shelf', 'Pairs with your shelf')}</div></section>
<section class="section--tight inscale" aria-labelledby="scale-title"><div class="container split">
<div><h2 id="scale-title" class="h2">How big is it, really?</h2><p class="lede" style="margin-top:16px">Switch the viewer above to <i>To scale</i> and the front elevation redraws with every change, next to a 175 cm person. Next to a person, a 4-level shelf comes up to about chest height, so the top is a surface you use, not storage you climb for.</p>
<ul class="list-check" style="margin-top:28px">
<li>${icon('ruler')}<span><b style="font-weight:500">Each bay is 60 cm wide.</b> Two bays fit a standard alcove; four make a 242 cm wall unit.</span></li>
<li>${icon('wedge')}<span><b style="font-weight:500">Reconfigure later.</b> Extra bays ship with one side panel, since they share the one next door.</span></li>
<li>${icon('glove')}<span><b style="font-weight:500">White-glove</b> is free over $1,000, otherwise $79. Two people carry it to the room you choose; add assembly and they build it there too.</span></li></ul></div>
<figure style="margin:0">${pic('scale', { widths: [900, 600], sizes: '(max-width: 860px) 100vw, 36vw', alt: 'A woman reaching to put a book on the top shelf of a natural oak Module Shelf that comes up to her chest', w: 900, h: 1117 })}<figcaption class="small muted" style="margin-top:8px">Three bays in natural oak. The top shelf sits at chest height, in reach without a step.</figcaption></figure>
</div></section>
${assemblyCompact()}
<section class="section" id="faq" aria-labelledby="faq-title"><div class="container split">
<div><p class="eyebrow">Questions</p><h2 id="faq-title" class="h2">Assembly, delivery, the trial.</h2><p class="lede" style="margin-top:16px">Still unsure? Call or email the workshop team, 8 am to 6 pm ET. They built these.</p><figure class="joint-fig">${JOINT_DETAIL}<figcaption>The whole joint: a tenon through the side, an oak wedge through the tenon.</figcaption></figure></div>
<div class="faq">${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
</div></section>
${specSection('module-shelf', 'Module Shelf')}
${reviewsSection('product', 'module-shelf')}
${recentHTML(P['module-shelf'])}
<div class="sticky-buy" data-sticky-buy aria-hidden="true"><div><b data-sticky-price>${money(price(DEFAULT_CONFIG).total)}</b><small data-sticky-eta>Ships in 3 days</small></div><a class="btn btn--sm" href="#pdp-cfg" tabindex="-1">Back to your shelf</a></div>`,
});

for (const p of visible.filter((x) => x.handle !== 'module-shelf')) {
  const v0 = p.variants.edges[0].node;
  const sw = JSON.parse(meta(p, 'swatches') || '[]');
  const dims = { 'low-bench': [120, 44, 36], daybed: [200, 42, 90], 'side-table': [45, 50, 45], 'textile-cushion': [50, 50, 16] }[p.handle];
  page({
    file: `${p.handle}.html`, pageId: 'pdp', cur: 'shop.html', title: `${p.title} · Fold & Grain`, desc: `${p.title}: ${meta(p, 'tagline')} ${money(fromPrice(p))}.`, image: `img/full/${imgName(p)}.jpg`,
    body: `<div class="container"><nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> / <a href="shop.html">Shop</a> / <span aria-current="page">${p.title}</span></nav>
<div class="pdp" data-product="${p.handle}">
${productMedia(p, dims)}
<div class="pdp__info">
<div>${badgeOf(p) ? `<p class="badge-inline">${badgeOf(p)}</p>` : ''}<h1>${p.title}</h1><p class="lede" style="margin-top:10px">${meta(p, 'tagline')}</p></div>
<a class="rating-link" href="#reviews">${starRow(Math.round(REVIEW_STATS[p.handle].avg), `Rated ${REVIEW_STATS[p.handle].avg} out of 5`)} <span><b>${REVIEW_STATS[p.handle].avg}</b> · ${REVIEW_COUNT[p.handle].toLocaleString('en-US')} reviews</span></a>
<form data-product-form>
${p.options.filter((o) => o.name !== 'Title').map((o, oi) => `<fieldset style="border:0;padding:0;margin:0 0 18px"><legend style="font-weight:500;margin-bottom:10px">${o.name}</legend><div class="swatches">${o.values.map((v, vi) => `<label class="swatch"><input type="radio" name="opt${oi}" value="${v}"${vi === 0 ? ' checked' : ''}><span class="sw"><i style="--c:${swatchFor(v, sw[vi])}"></i>${v}</span></label>`).join('')}</div></fieldset>`).join('')}
<div class="buybox">
<div class="buybox__price"><span class="price-big num">${money(+v0.price.amount)}</span><div class="buybox__fin">or 4 × <b data-four>${money(Math.round(+v0.price.amount * 25) / 100)}</b> <span class="nowrap">interest-free</span><br>with Shop Pay Installments</div></div>
<div class="stock" data-stock><span class="dot" aria-hidden="true"></span><div><strong>In stock, ships in 3 days.</strong><br><span data-eta>Arrives by …</span></div></div>
<p class="cutoff" data-cutoff></p>
<p class="low-stock" data-low-stock hidden></p>
<div style="display:flex;gap:12px;align-items:center" data-atc-row><div class="stepper" data-qty><button type="button" data-step="-1" aria-label="Decrease quantity">${icon('minus')}</button><output aria-live="polite" aria-label="Quantity">1</output><button type="button" data-step="1" aria-label="Increase quantity">${icon('plus')}</button></div><button class="btn" style="flex:1" type="submit">Add to cart</button></div>
${riskRow('<span data-risk-eta>Arrives in about a week</span>', p.handle === 'textile-cushion')}
<p class="start-small">Not sure about the ${p.handle === 'textile-cushion' ? 'color' : 'finish'}? <button type="button" class="link" data-samples-first>Get three free samples first</button>, mailed in an envelope.</p>
</div>
</form>
${pairsHTML(p.handle)}
<div class="pdp__desc">${p.descriptionHtml}</div>
<div class="faq">${(PRODUCT_FAQ[p.handle] || FAQ.slice(0, 3)).map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
</div>
</div></div>
${specSection(p.handle, p.title)}
${reviewsSection('product', p.handle)}
${recentHTML(p)}
<div class="sticky-buy sticky-buy--pdp" data-sticky-pdp aria-hidden="true"><div><b class="num" data-sticky-price>${money(+v0.price.amount)}</b><small>${p.title}</small></div><button class="btn btn--sm" type="button" tabindex="-1" data-sticky-add>Add to cart</button></div>`,
  });
}


// Product gallery: the variant's own photograph (swapped live), the room it lives in, detail crops from the
// studio masters, the 3D view and a to-scale drawing. One main stage, a thumbnail strip, swipe and arrow keys.
function variantImgs(p) { return [...new Set(p.variants.edges.map((e) => e.node.image?.url).filter(Boolean))]; }
function productMedia(p, dims) {
  const imgs = variantImgs(p); const first = p.variants.edges[0].node.image?.url || p.images.edges[0].node.url;
  const alt = (u) => p.variants.edges.find((e) => e.node.image?.url === u)?.node.image.altText || p.title;
  const rooms = p.images.edges.map((e) => e.node).filter((n) => !imgs.includes(n.url));
  const slides = [
    { kind: 'photo', cap: alt(first), thumb: first.replace('img/', ''), html: `<div class="pmedia__photos">${(imgs.length ? imgs : [first]).map((u) => `<div class="pmedia__ph${u === first ? ' is-on' : ''}" data-ph="${u}"${u === first ? '' : ' aria-hidden="true"'}>${pic(u.replace('img/', ''), { widths: [1000, 600], sizes: '(max-width: 980px) 100vw, 56vw', alt: u === first ? alt(first) : '', lazy: u !== first, priority: u === first })}</div>`).join('')}</div>` },
    ...rooms.map((n) => { const isRoom = n.url.includes('room'); return { kind: isRoom ? 'room' : 'detail', cap: n.altText, thumb: n.url.replace('img/', ''), thumbW: isRoom ? 900 : 600, html: pic(n.url.replace('img/', ''), { widths: isRoom ? [1600, 900] : [1000, 600], sizes: '(max-width: 980px) 100vw, 56vw', alt: n.altText, w: isRoom ? 1600 : 1000, h: isRoom ? 900 : 1000 }) }; }),
    ...(DETAILS[p.handle] || []).map(([n, a, c]) => ({ kind: 'detail', cap: c, thumb: n, thumbW: 500, html: pic(n, { widths: [800, 500], sizes: '(max-width: 980px) 100vw, 56vw', alt: a, w: 800, h: 800 }) })),
    ...(HAS_3D.has(p.handle) ? [{ kind: '3d', cap: 'Drag to turn it. It follows the finish and fabric you pick.', thumb: first.replace('img/', ''), html: '<div class="pmedia__3d" data-3d-host></div>' }] : []),
    ...(p.handle !== 'textile-cushion' ? [{ kind: 'scale', cap: `To scale, next to a 175 cm person. ${dims[0]} × ${dims[2]} cm, ${dims[1]} cm high.`, html: `<div class="pgal__scale">${scaleDrawing(dims, p.handle)}</div>` }] : []),
  ];
  const thumb = (sl, i) => {
    const inner = sl.kind === 'scale' ? `<span class="pgal__tscale" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M8 33V12M8 33h26M15 33V22h16v11M15 27h16"/><circle cx="8" cy="8" r="2.6"/></svg></span>`
      : pic(sl.thumb, { widths: [sl.thumbW || 600], sizes: '80px', alt: '', w: 80, h: 80 }) + (sl.kind === '3d' ? '<span class="pgal__t3d" aria-hidden="true">3D</span>' : '');
    const label = { photo: 'Photo', room: 'In a room', detail: 'Detail', '3d': '3D view', scale: 'To scale' }[sl.kind];
    return `<button type="button" class="pgal__thumb" data-go="${i}" aria-label="${label}${sl.kind === 'detail' ? `: ${sl.cap}` : ''}" aria-pressed="${i === 0}"${sl.kind === 'photo' ? ' data-thumb-photo' : ''}>${inner}</button>`;
  };
  return `<div class="pgal" data-media data-gallery>
<div class="pgal__main" aria-roledescription="carousel" aria-label="${p.title} pictures">
${slides.map((sl, i) => `<div class="pgal__slide pgal__slide--${sl.kind}${i === 0 ? ' is-on' : ''}" data-slide="${i}" data-kind="${sl.kind}" data-cap="${sl.cap.replace(/"/g, '&quot;')}"${i ? ' aria-hidden="true"' : ''}>${sl.html}</div>`).join('')}
<button type="button" class="pgal__nav pgal__nav--prev" data-gal-step="-1" aria-label="Previous picture">${icon('arrow')}</button><button type="button" class="pgal__nav pgal__nav--next" data-gal-step="1" aria-label="Next picture">${icon('arrow')}</button>
<p class="pgal__count num" aria-hidden="true"><span data-gal-n>1</span> / ${slides.length}</p>
</div>
<p class="pgal__cap" data-media-cap aria-live="polite">${slides[0].cap}</p>
<div class="pgal__thumbs" role="group" aria-label="Choose a picture">${slides.map(thumb).join('')}</div>
</div>`;
}
// Full specification block under every product page (theme: product metafields).
function specSection(handle, title) {
  return `<section class="section--tight specs" id="specs" aria-labelledby="specs-t"><div class="container specs__grid">
<div><h2 class="h3" id="specs-t">Specifications</h2><p class="small muted" style="margin-top:10px">${title}. Everything you need to measure, plan and care for it.</p></div>
<dl class="specs__list">${SPECS[handle].map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
</div></section>`;
}
function swatchFor(v, fallback) {
  const m = { 'Natural oak': FINISHES.natural.swatch, 'Smoked oak': FINISHES.smoked.swatch, 'Black-stained ash': FINISHES.black.swatch, Oat: '#C9BBA3', Rust: '#8E4528', Fern: '#4D5B38' };
  return m[v] || fallback || '#ccc';
}
// Product drawings in the same line style as the shelf's: front elevation next to a 175 cm person, plus a plan.
function scaleDrawing([w, h, d], handle) {
  const k = 1.6, mL = 150, mT = 24, base = mT + 190 * k, planGap = 50, planH = d * k;
  const vw = mL + w * k + 64, vh = base + 34 + planGap + planH + 20;
  const X = (x) => mL + x * k, Y = (y) => base - y * k, R = (x, y, ww, hh, extra = '') => `<rect x="${X(x).toFixed(1)}" y="${Y(y + hh).toFixed(1)}" width="${(ww * k).toFixed(1)}" height="${(hh * k).toFixed(1)}"${extra}/>`;
  let body = '';
  if (handle === 'low-bench') {
    body = R(0, h - 2.8, w, 2.8) + R(12 - 1.4, 0, 2.8, h - 2.8) + R(w - 12 - 1.4, 0, 2.8, h - 2.8) + R(12 + 1.4, 9.5, w - 24 - 2.8, 7) + R(12 - 3.2, 10.5, 1.8, 5) + R(w - 12 + 1.4, 10.5, 1.8, 5);
  } else if (handle === 'daybed') {
    body = [5, w / 2 - 2.5, w - 10].map((x) => R(x, 0, 5, 14)).join('') + R(0, 14, w, 12) + R(1.5, 26, w - 3, 15, ' rx="6"') + `<circle cx="${X(13).toFixed(1)}" cy="${Y(51).toFixed(1)}" r="${(10 * k).toFixed(1)}"/><circle cx="${X(w - 13).toFixed(1)}" cy="${Y(51).toFixed(1)}" r="${(10 * k).toFixed(1)}"/>`;
  } else if (handle === 'side-table') {
    body = R(0, h - 2.4, w, 2.4) + R(4, 0, w - 8, h - 2.4) + `<path d="M${X(w / 2 - 1.2).toFixed(1)} ${Y(h - 2.4).toFixed(1)}V${Y(0).toFixed(1)}M${X(w / 2 + 1.2).toFixed(1)} ${Y(h - 2.4).toFixed(1)}V${Y(0).toFixed(1)}" stroke-dasharray="3 3"/>`;
  } else body = R(0, 0, w, h);
  const py = base + 34 + planGap;
  return `<svg viewBox="0 0 ${vw.toFixed(0)} ${vh.toFixed(0)}" role="img" aria-label="${w} cm wide, ${h} cm high, ${d} cm deep, drawn next to a 175 cm person" font-size="13"><line x1="0" x2="${vw}" y1="${base}" y2="${base}" stroke="#2A2826" stroke-width="1"/>
${PERSON(mL - 80, base, k)}<text x="${mL - 80}" y="${base + 22}" text-anchor="middle" fill="#8B847B">175 cm</text>
<g fill="none" stroke="#2A2826" stroke-width="1">${body}</g>
${dimLine(X(0), Y(h) - 22, X(w), Y(h) - 22, `${w} cm`).replace(`y="${(Y(h) - 22 + 18).toFixed(1)}"`, `y="${(Y(h) - 30).toFixed(1)}"`)}${dimLine(X(w) + 28, Y(h), X(w) + 28, Y(0), `${h} cm`, { vertical: true })}
<text x="${X(0)}" y="${py - 12}" fill="#8B847B">Plan</text><rect x="${X(0)}" y="${py}" width="${(w * k).toFixed(1)}" height="${planH.toFixed(1)}" fill="none" stroke="#2A2826" stroke-width="1"${handle === 'daybed' ? ' rx="2"' : ''}/>${dimLine(X(w) + 28, py, X(w) + 28, py + planH, `${d} cm`, { vertical: true })}</svg>`;
}

const sel = (attr, label, opts) => `<label class="select-pill"><span class="visually-hidden">${label}</span><select ${attr} aria-label="${label}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
page({
  file: 'shop.html', pageId: 'shop', cur: 'shop.html', title: 'Shop · Fold & Grain', desc: 'Solid oak shelving, seating, a daybed, side tables and textiles, plus ready-made shelf builds. Filter by room, finish and price.',
  body: `<section class="page-hero page-hero--tight container"><h1 class="h1">Everything we make</h1><p class="lede" style="margin-top:16px">Five pieces and four ready-made shelf builds, all on the same joint, so a shelf from the study can become a bedside unit in the next apartment.</p></section>
<section class="container" style="padding-bottom:96px" data-shop>
<div class="shop-bar">
<div class="tabs ix-tabs" role="group" aria-label="Filter by type">${[['all', 'All'], ['shelving', 'Shelving'], ['seating', 'Seating'], ['beds', 'Beds'], ['tables', 'Tables'], ['textiles', 'Textiles']].map(([k, l], i) => `<button type="button" aria-pressed="${i === 0}" data-type-filter="${k}">${l}</button>`).join('')}</div>
<div class="shop-bar__tools">
${sel('data-f-room', 'Room', [['all', 'Any room'], ['living', 'Living room'], ['bedroom', 'Bedroom'], ['study', 'Study'], ['entry', 'Entryway']])}
${sel('data-f-finish', 'Finish', [['all', 'Any finish'], ['natural', 'Natural oak'], ['smoked', 'Smoked oak'], ['black', 'Black-stained ash']])}
${sel('data-f-price', 'Price', [['all', 'Any price'], ['0-300', 'Under $300'], ['300-1000', '$300 to $1,000'], ['1000-99999', '$1,000 and up']])}
${sel('data-f-sort', 'Sort', [['featured', 'Featured'], ['low', 'Price, low to high'], ['high', 'Price, high to low']])}
</div></div>
<h2 class="visually-hidden">Products</h2><p class="small muted" data-shop-count aria-live="polite">${visible.length + PRESETS.length} pieces</p>
<div class="cards" data-shop-grid style="margin-top:12px">${visible.map(productCard).join('')}${PRESETS.map(presetCard).join('')}<a class="cards__room" href="rooms.html" data-shop-room>${pic('room-study', { widths: [1600, 900], sizes: '(max-width: 1100px) 33vw, 75vw', alt: '', w: 1600, h: 900 })}<span>Shop by room ${icon('arrow')}</span></a></div>
<div class="empty" data-shop-empty hidden>${EMPTY_BAY}<h2 class="h3">Nothing matches all of that</h2><p class="muted">Try another finish or price, or start from the Module Shelf, which comes in every finish.</p><button class="btn btn--ghost" type="button" data-shop-reset>Clear filters</button></div>
</section>`,
});

page({
  file: 'rooms.html', pageId: 'rooms', cur: 'rooms.html', title: 'Rooms · Fold & Grain', desc: 'Shop the look: three rooms furnished with Fold & Grain oak, every piece tagged with price and quick add.',
  body: `<section class="page-hero page-hero--tight container"><h1 class="h1">Shop the look</h1><p class="lede" style="margin-top:16px">Three rooms, one kit of parts. Tap a dot in a picture, or add straight from the list with it.</p></section>
${ROOMS.map(roomSpread).join('')}
<section class="section--tight"><div class="container rooms-cta"><p class="h3">Building a room around one piece?</p><div class="hero__ctas" style="margin:0"><a class="btn" href="module-shelf.html">Build a shelf</a><a class="btn btn--ghost" href="showrooms.html">See it in a showroom</a></div></div></section>`,
});

page({
  file: 'materials.html', pageId: 'materials', cur: 'materials.html', title: 'Materials & care · Fold & Grain', desc: 'Solid FSC-certified white oak, plant-based hardwax oil, cotton-linen textiles. How to care for them, and free samples.',
  body: `<section class="page-hero container"><h1 class="h1">Three woods, three fabrics, one oil.</h1></section>
<figure class="container page-figure">${pic('flatlay', { widths: [1600, 900], sizes: '(max-width: 1440px) 100vw, 1330px', alt: 'Flat-lay on linen: natural oak, smoked oak and black-stained ash boards, oat, rust and fern cotton-linen, an oak wedge and a tin of hardwax oil', w: 1600, h: 900, lazy: false, priority: true })}<figcaption>Natural oak, smoked oak, black-stained ash. Oat, rust and fern cotton-linen. One hardwax oil for all three woods.</figcaption></figure>
${materialsSection('h2')}
<section class="section" id="care" style="background:var(--linen-2)" aria-labelledby="care-title"><div class="container">
<div class="section-head"><div><p class="eyebrow">Care guides</p><h2 id="care-title" class="h2">Ten minutes a year.</h2></div><p class="lede">Oiled oak wants a damp cloth most days and a fresh coat of oil about once a year. That's it.</p></div>
<div class="review-grid">${[
    ['Everyday', 'Wipe with a cloth wrung out in warm water. Dry it off. No sprays with silicone, they stop the oil soaking in later.'],
    ['Once a year', 'Rub a thin coat of our hardwax oil in with the grain, wait 15 minutes, buff off the excess. A 250 ml tin does a 4-bay shelf twice.'],
    ['Marks and rings', 'A white ring is moisture under the oil: a warm hairdryer lifts most. Scratches: 240-grit paper with the grain, then re-oil the patch.'],
    ['Smoked oak', 'The color goes all the way through, so sanding won\'t reveal pale wood. Use the same oil.'],
    ['Black-stained ash', 'Re-oil with the tinted black oil we send with the shelf. Sand lightly: the stain is about 1 mm deep.'],
    ['Textiles', 'Covers unzip and wash at 40°C (104°F), low spin. Line dry and put back slightly damp for no creases.'],
  ].map(([t, d]) => `<article class="review"><div class="review__body"><h3 class="h4">${t}</h3><p style="margin:0">${d}</p></div></article>`).join('')}</div>
</div></section>
<section class="section" id="delivery" aria-labelledby="del-title"><div class="container split">
<div><h2 id="del-title" class="h2">Delivery and returns.</h2><p class="lede" style="margin-top:16px">You see a real arrival date before you pay, and you have 100 nights to change your mind.</p></div>
<dl class="facts">
<div><dt>Curbside</dt><dd>Free on every order. Flat boxes under 25 kg each, left at your front door. Natural oak ships in 3 business days, smoked in 5, black-stained ash in 10, then 2 to 4 days in transit.</dd></div>
<div><dt>White-glove</dt><dd>$79, free over $1,000. Two people carry everything to the room you choose and take the packaging away. Add assembly for $149 and they build it there too.</dd></div>
<div><dt>100-night trial</dt><dd>Live with it. If it isn't right, book a free collection: flat-packed, no original box needed, refunded in full within 5 business days of pick-up.</dd></div>
<div><dt>Damage</dt><dd>Photograph it and email us within 7 days. We send the replacement part first and collect the damaged one later.</dd></div>
<div><dt>Guarantee</dt><dd>10 years on every joint and board. Sanding back a scratch is on us for the first year.</dd></div>
</dl>
</div></section>`,
});

page({
  file: 'trade.html', pageId: 'trade', cur: 'trade.html', title: 'Trade program for interior designers · Fold & Grain', desc: 'Interior designers and architects get 15% off, a dedicated rep, CAD files and client sample boxes.',
  body: `<section class="page-hero container"><h1 class="h1">15% off, and one person who picks up.</h1></section>
<section class="section--tight"><div class="container split">
<div><ul class="list-check">
<li>${icon('check')}<span><b style="font-weight:500">15% off every order</b>, stacking with free white-glove over $1,000.</span></li>
<li>${icon('check')}<span><b style="font-weight:500">A named rep</b> with a direct line, who can hold stock for a project for 30 days.</span></li>
<li>${icon('check')}<span><b style="font-weight:500">CAD, SketchUp and Revit files</b> for every module and finish.</span></li>
<li>${icon('check')}<span><b style="font-weight:500">Client sample boxes</b>: all six finishes and fabrics, mailed free, as often as you need them.</span></li>
<li>${icon('check')}<span><b style="font-weight:500">Net-30 invoicing</b> after your first three orders.</span></li></ul>
<figure class="trade-quote"><blockquote class="edit">"Our rep held twelve smoked-oak bays for a restaurant fit-out while the landlord dithered. Nobody else would."</blockquote><figcaption class="small muted">Interior designer, Chicago</figcaption></figure></div>
<form class="form-grid" data-demo-form novalidate aria-labelledby="trade-form-title">
<h2 id="trade-form-title" class="h3 full">Apply in two minutes</h2>
<p class="small muted full" style="margin:0">Fields marked <span class="req" style="color:var(--rust)">required</span> are needed to check your business. Everything else is optional.</p>
${field('t-name', 'Full name', 'text', true, 'name')}
${field('t-company', 'Studio or company', 'text', true, 'organization')}
${field('t-email', 'Work email', 'email', true, 'email')}
${field('t-site', 'Website or portfolio', 'url', false, 'url', 'Helps us approve you faster.')}
${field('t-phone', 'Phone', 'tel', false, 'tel', 'Only if you\'d rather your rep called than emailed.')}
<div class="field"><label for="t-type">Type of practice <span class="req">required</span></label><select id="t-type" required><option value="">Choose one</option><option>Residential interiors</option><option>Hospitality</option><option>Architecture</option><option>Workplace</option><option>Home staging</option></select></div>
<div class="field full"><label for="t-project">Current project <span class="opt">optional</span></label><textarea id="t-project" rows="3" placeholder="Rooms, quantities, dates"></textarea></div>
<div class="full"><button class="btn" type="submit">Send application</button></div>
<div class="full" data-form-result aria-live="polite"></div>
</form>
</div></section>`,
});

function field(id, label, type, req, ac, hint = '') {
  return `<div class="field"><label for="${id}">${label} ${req ? '<span class="req">required</span>' : '<span class="opt">optional</span>'}</label><input id="${id}" type="${type}" ${req ? 'required' : ''} autocomplete="${ac}"${hint ? ` aria-describedby="${id}-h"` : ''}>${hint ? `<span class="hint" id="${id}-h">${hint}</span>` : ''}</div>`;
}

page({
  file: 'showrooms.html', pageId: 'showrooms', cur: 'showrooms.html', title: 'Showrooms · Fold & Grain', desc: 'Visit Fold & Grain in Grand Rapids or Brooklyn. Build a shelf yourself in ten minutes, then have it delivered.',
  body: `<section class="page-hero container"><h1 class="h1">Come and build one yourself.</h1><p class="lede" style="margin-top:16px">Both showrooms keep a flat-packed shelf by the door. Most visitors put it together before they've taken their coat off.</p></section>
<figure class="container page-figure">${pic('showroom', { widths: [1600, 900], sizes: '(max-width: 1440px) 100vw, 1330px', alt: 'The Grand Rapids showroom: Module Shelves in natural oak, smoked oak and black-stained ash along a whitewashed brick wall, finish samples on a low oak table and a flat-packed shelf by the door', w: 1600, h: 900, lazy: false, priority: true })}<figcaption>Grand Rapids: every finish side by side, samples on the table, a flat-packed shelf waiting by the door.</figcaption></figure>
<section class="section--tight"><div class="container split">
<div style="display:grid;gap:16px">${SHOWROOMS.map((s) => `<article class="showroom"><h2 class="h3">${s.city}</h2><p class="muted" style="margin:0">${s.note}</p><dl><dt>Where</dt><dd>${s.street}</dd><dt>Hours</dt><dd>${s.hours.join('<br>')}</dd><dt>Parking</dt><dd>${s.parking}</dd><dt>Phone</dt><dd><a href="tel:${s.tel.replace(/\D/g, '')}">${s.tel}</a></dd></dl></article>`).join('')}</div>
<form class="form-grid" data-demo-form novalidate aria-labelledby="visit-title" style="align-content:start">
<h2 id="visit-title" class="h3 full">Book a 30-minute visit</h2>
<p class="small muted full" style="margin:0">Walk-ins are welcome. A booking gets you a workshop person and the finishes you want laid out.</p>
<div class="field full"><label for="v-where">Showroom <span class="req">required</span></label><select id="v-where" required>${SHOWROOMS.map((s) => `<option>${s.city}</option>`).join('')}</select></div>
${field('v-date', 'Date', 'date', true, 'off')}
<div class="field"><label for="v-time">Time <span class="req">required</span></label><select id="v-time" required><option value="">Choose</option><option>10:00</option><option>11:30</option><option>1:00</option><option>2:30</option><option>4:00</option></select></div>
${field('v-name', 'Name', 'text', true, 'name')}
${field('v-email', 'Email', 'email', true, 'email', 'For the confirmation and a reminder the day before.')}
<div class="full"><button class="btn" type="submit">Book the visit</button></div>
<div class="full" data-form-result aria-live="polite"></div>
</form>
</div></section>`,
});

page({
  file: 'reviews.html', pageId: 'reviews', title: 'Reviews · Fold & Grain', desc: '2,416 reviews, 4.8 average. Photographed in customers\' homes, filtered by room, with our replies.',
  body: `<section class="page-hero page-hero--tight container"><h1 class="h1">4.8 from 2,416 homes</h1><p class="lede" style="margin-top:16px">Photographed in their homes, filtered by the piece you're looking at, with our replies.</p></section>${reviewsSection('all')}`,
});

const US_STATES = 'AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming'.split('|').map((x) => [x.slice(0, 2), x.slice(3)]);
const EXPRESS = `<div class="express" role="group" aria-label="Express checkout"><button type="button" class="express__btn express__btn--shop" data-express-pay="Shop Pay">Shop<b>Pay</b></button><button type="button" class="express__btn express__btn--apple" data-express-pay="Apple Pay">Apple Pay</button><button type="button" class="express__btn express__btn--gpay" data-express-pay="Google Pay"><b>G</b>Pay</button></div>`;
page({
  file: 'checkout.html', pageId: 'checkout', title: 'Checkout · Fold & Grain', desc: 'Guest checkout: express pay, a real arrival date, an optional phone number and gift options.',
  body: `<section class="container checkout" style="padding-block:28px 96px" data-co>
<ol class="co-steps" aria-label="Checkout steps"><li data-step-i="1" aria-current="step"><span class="num">1</span>Delivery</li><li data-step-i="2"><span class="num">2</span>Payment</li><li data-step-i="3"><span class="num">3</span>Confirmed</li></ol>
<div class="co-grid">
<div class="co-main">
<div class="co-step" data-step="1">
<h1 class="h2">Delivery details</h1>
<div class="co-express"><p class="small muted">Express checkout</p>${EXPRESS}<p class="co-or"><span>or check out as a guest</span></p></div>
<form class="form-grid" data-checkout novalidate aria-label="Delivery details">
${field('c-email', 'Email', 'email', true, 'email', 'Order confirmation and delivery updates go here.')}
${field('c-phone', 'Phone', 'tel', false, 'tel', 'Only for the delivery crew to text a 2-hour window on the day.')}
${field('c-first', 'First name', 'text', true, 'given-name')}
${field('c-last', 'Last name', 'text', true, 'family-name')}
<div class="field full"><label for="c-addr">Street address <span class="req">required</span></label><input id="c-addr" required autocomplete="address-line1"></div>
${field('c-addr2', 'Apartment, floor, buzzer', 'text', false, 'address-line2', 'Tell the crew about stairs and whether there is an elevator.')}
${field('c-city', 'City', 'text', true, 'address-level2')}
<div class="field"><label for="c-state">State <span class="req">required</span></label><div class="select"><select id="c-state" required autocomplete="address-level1"><option value="">Choose</option>${US_STATES.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div></div>
${field('c-zip', 'ZIP code', 'text', true, 'postal-code')}
<fieldset class="full" style="border:0;padding:0;margin:0"><legend style="font-weight:500;margin-bottom:10px">Delivery <span class="req" style="font-size:.78rem;color:var(--rust)">required</span></legend>
<div style="display:grid;gap:8px" data-ship-options></div></fieldset>
<div class="full co-gift"><label class="co-check"><input type="checkbox" data-co-gift> This is a gift</label><div data-co-gift-box hidden><label for="c-note" class="small">Gift note, handwritten on a card</label><textarea id="c-note" rows="3" maxlength="240" data-co-note></textarea><label class="co-check small"><input type="checkbox" data-co-hide> Leave prices off the delivery note</label></div></div>
<div class="full"><button class="btn btn--block" type="submit">Continue to payment</button></div>
<div class="full" data-form-result aria-live="polite"></div>
</form>
</div>
<div class="co-step" data-step="2" hidden>
<h2 class="h2" tabindex="-1" data-step-h>Payment</h2>
<div class="co-review" data-co-review></div>
<fieldset class="co-pay"><legend class="visually-hidden">Payment method</legend>
<label class="ship-opt"><input type="radio" name="pay" value="card" checked><span><b>Card</b><br><span class="small muted">Visa, Mastercard, Amex or Discover, entered on Shopify's secure payment page</span></span><span></span></label>
<label class="ship-opt"><input type="radio" name="pay" value="installments"><span><b>Shop Pay Installments</b><br><span class="small muted" data-co-four></span></span><span></span></label>
<label class="ship-opt"><input type="radio" name="pay" value="express"><span><b>Apple Pay or Google Pay</b><br><span class="small muted">Confirm on your phone or with Touch ID</span></span><span></span></label>
</fieldset>
<button class="btn btn--block" type="button" data-co-place>Place order</button>
<p class="small muted" style="margin-top:12px">You can cancel free of charge until your order leaves the workshop.</p>
<button class="link" type="button" data-co-back>Back to delivery details</button>
</div>
<div class="co-step co-done" data-step="3" hidden>
<span class="co-done__mark" aria-hidden="true">${icon('check')}</span>
<h2 class="h2" tabindex="-1" data-step-h data-co-thanks>Thank you. Your order is in.</h2>
<p class="lede" data-co-done-lede></p>
<ol class="co-timeline" data-co-timeline></ol>
<div class="hero__ctas"><a class="btn" href="index.html">Back to the shop</a><a class="btn btn--ghost" href="materials.html#care">How to care for oak</a></div>
<p class="small muted" style="margin-top:20px">This site isn't connected to a payment provider, so nothing was charged and no email was sent.</p>
</div>
</div>
<aside class="co-sum" aria-label="Order summary" data-checkout-summary></aside>
</div></section>`,
});

page({
  file: '404.html', pageId: '404', title: 'Page not found · Fold & Grain', desc: 'This page has moved house.',
  body: `<section class="container not-found"><div class="split" style="align-items:center"><div><p class="eyebrow">404</p><h1 class="h1">This page moved house.</h1><p class="lede" style="margin-top:16px">Unlike our furniture, it didn't come back together. Try the shop, or build a shelf while you're here.</p><div class="hero__ctas"><a class="btn" href="index.html">Back to the homepage</a><a class="btn btn--ghost" href="module-shelf.html">Build a shelf</a></div></div><div>${EMPTY_BAY}</div></div></section>`,
});

const legal = (file, title, h1, items) => page({
  file, pageId: 'legal', title: `${title} · Fold & Grain`, desc: `${title} for Fold & Grain Furniture Co.`,
  body: `<section class="page-hero container"><h1 class="h1">${h1}</h1><p class="lede" style="margin-top:16px">Last updated November 2026. Plain English first. Questions go to the workshop team, hello@foldandgrain.com, 8 am to 6 pm ET.</p></section>
<section class="section--tight"><div class="container"><dl class="facts facts--wide">${items.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl></div></section>`,
});
legal('privacy.html', 'Privacy', 'Privacy, briefly.', [
  ['What we keep', 'Your name, address, email and order, so we can make and deliver it. A phone number only if you give one, and only for the delivery crew.'],
  ['What stays on your device', 'Your cart, recently viewed pieces and whether you have seen a pop-up. These live in your browser, not on our servers.'],
  ['What we never do', 'Sell or rent your details, or add you to a list you did not tick.'],
  ['Payments', 'Card details go straight to the payment provider at checkout. We never see or store them.'],
  ['Your rights', 'Ask for a copy of your data, or for us to delete it, and we will do it within 30 days.'],
]);
legal('terms.html', 'Terms', 'Terms of sale.', [
  ['Prices', 'In US dollars, including the fronts and finish you chose. Tax is added at checkout.'],
  ['Delivery dates', 'The date we show is our promise. If we miss it by more than two business days, delivery is refunded.'],
  ['The 100-night trial', 'Return anything within 100 nights of delivery for a full refund. We collect it free.'],
  ['Guarantee', '10 years on every joint and board against defects in materials and making.'],
  ['Trade accounts', 'Trade pricing applies to approved accounts and cannot be combined with other codes.'],
]);

fs.writeFileSync(`${ROOT}/public/favicon.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#F5F1EA"/><path d="M3 5h26L3 27z" fill="#C89B6D"/><path d="M29 5v22H9.5z" fill="#5B3A29"/></svg>`);
console.log('pages written');
