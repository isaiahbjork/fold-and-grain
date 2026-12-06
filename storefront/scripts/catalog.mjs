// One catalogue, two outputs: src/data/products.json (shaped like a Storefront API response)
// and ../products.csv (Shopify's product import format). Run: node scripts/catalog.mjs
import fs from 'node:fs';
import path from 'node:path';
import { BASE, FINISHES, FITTED_SET } from '../src/lib/shelf.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const LIVE = 'https://isaiahbjork.github.io/fold-and-grain';
const VENDOR = 'Fold & Grain';
const fin = (k) => FINISHES[k].label;
const FABRICS = { oat: { label: 'Oat', swatch: '#C9BBA3' }, rust: { label: 'Rust', swatch: '#8E4528' }, fern: { label: 'Fern', swatch: '#4D5B38' } };

export const PRODUCTS = [
  {
    handle: 'module-shelf', title: 'Module Shelf', type: 'Shelving', rooms: ['living', 'study', 'bedroom'],
    tagline: 'Two to four bays, three to five levels. Grows when you move.',
    body: '<p>Solid FSC-certified oak sides and shelves, 22 mm thick, joined by oak wedges you tap home by hand. No screws, no Allen key, no particleboard. Add a bay when you move somewhere bigger, take one away when you don\'t need it.</p><p>Every bay is 60 cm wide, every level 38 cm tall, 34 cm deep. Doors and drawers hang on the same wedges and can be added later.</p>',
    images: ['shelf-natural', 'shelf-smoked', 'shelf-black', 'room-living', 'room-study'],
    variantImage: (o) => `shelf-${Object.keys(FINISHES).find((k) => fin(k) === o[2])}`,
    options: [['Width', ['2 bays', '3 bays', '4 bays']], ['Height', ['3 levels', '4 levels', '5 levels']], ['Finish', Object.keys(FINISHES).map(fin)]],
    variants: () => {
      const out = [];
      for (const b of [2, 3, 4]) for (const l of [3, 4, 5]) for (const f of Object.keys(FINISHES)) {
        out.push({ opts: [`${b} bays`, `${l} levels`, fin(f)], sku: `FG-MS-${b}${l}-${f.slice(0, 3).toUpperCase()}`, price: BASE[b][l] + FINISHES[f].perBay * b, grams: Math.round((b * l * 4.1 + (b + 1) * 3.6 * l / 4) * 1000) });
      }
      return out;
    },
    configurator: true, badge: 'Configurable', tags: ['badge:Bestseller'], swatches: Object.values(FINISHES).map((f) => f.swatch),
    seo: 'Modular solid oak shelf, no-tool assembly | Fold & Grain',
  },
  {
    handle: 'low-bench', title: 'Low Bench', type: 'Seating', rooms: ['living', 'entry', 'study'],
    tagline: 'A slab bench with a wedged stretcher. Seat, shoe shelf, plant stand.',
    body: '<p>A 28 mm oak top on two slab legs, held square by a stretcher that passes through both and locks with oak wedges. Seats two, carries 180 kg, and takes three minutes to put together.</p><p>120 × 36 cm, 44 cm high.</p>',
    images: ['bench-natural', 'bench-smoked', 'room-study'],
    variantImage: ([f]) => `bench-${f === fin('smoked') ? 'smoked' : 'natural'}`,
    options: [['Finish', [fin('natural'), fin('smoked')]]],
    variants: () => [['natural', 'FG-LB-NAT', 18], ['smoked', 'FG-LB-SMO', 3]].map(([f, sku, inv]) => ({ opts: [fin(f)], sku, price: 520, grams: 14500, inv })), stocked: true,
    swatches: [FINISHES.natural.swatch, FINISHES.smoked.swatch], seo: 'Solid oak low bench, flat-pack | Fold & Grain',
  },
  {
    handle: 'daybed', title: 'Daybed', type: 'Beds', rooms: ['bedroom', 'living'],
    tagline: 'A guest bed that looks like it meant to be a sofa.',
    body: '<p>An oak frame on six short legs, a 15 cm pocket-sprung mattress and two bolsters in washable woven covers. Takes a standard single mattress if you\'d rather bring your own.</p><p>200 × 90 cm, 42 cm to the top of the mattress.</p>',
    images: [...Object.keys(FABRICS).flatMap((k) => ['natural', 'smoked'].map((w) => `daybed-${k}-${w}`)), 'room-bedroom'],
    variantImage: ([fab, f]) => `daybed-${fab.toLowerCase()}-${f === fin('smoked') ? 'smoked' : 'natural'}`,
    options: [['Fabric', Object.values(FABRICS).map((f) => f.label)], ['Finish', [fin('natural'), fin('smoked')]]],
    variants: () => Object.entries(FABRICS).flatMap(([k, f]) => ['natural', 'smoked'].map((w) => ({ opts: [f.label, fin(w)], sku: `FG-DB-${k.slice(0, 3).toUpperCase()}-${w.slice(0, 3).toUpperCase()}`, price: 1450, grams: 52000 }))),
    tags: ['badge:Back in stock'], swatches: Object.values(FABRICS).map((f) => f.swatch), seo: 'Solid oak daybed with mattress | Fold & Grain',
  },
  {
    handle: 'side-table', title: 'Side Table', type: 'Tables', rooms: ['living', 'bedroom'],
    tagline: 'Two slabs, half-lapped, one top. Fits in a tote bag flat.',
    body: '<p>Two oak slabs slot into each other at a right angle and the top drops on. Nothing else. It packs flat to 7 cm and goes together in under a minute.</p><p>45 × 45 cm, 50 cm high.</p>',
    images: ['side-natural', 'side-smoked', 'side-black', 'room-bedroom-side'],
    variantImage: ([f]) => `side-${Object.keys(FINISHES).find((k) => fin(k) === f)}`,
    options: [['Finish', Object.keys(FINISHES).map(fin)]],
    variants: () => Object.keys(FINISHES).map((f) => ({ opts: [fin(f)], sku: `FG-ST-${f.slice(0, 3).toUpperCase()}`, price: 240, grams: 7800, inv: { natural: 22, smoked: 9, black: 2 }[f] })), stocked: true,
    swatches: Object.values(FINISHES).map((f) => f.swatch), seo: 'Solid oak side table, flat-pack | Fold & Grain',
  },
  {
    handle: 'textile-cushion', title: 'Textile Cushion', type: 'Textiles', rooms: ['living', 'bedroom', 'study'],
    tagline: 'Heavy woven cotton-linen, feather-free fill, 50 × 50 cm.',
    body: '<p>A 55/45 cotton-linen weave with a hidden zip and a recycled-fiber inner. The cover goes in the wash at 40°C (104°F).</p>',
    images: ['cushion-oat', 'cushion-rust', 'cushion-fern', 'cushions'],
    variantImage: ([c]) => `cushion-${c.toLowerCase()}`,
    options: [['Color', Object.values(FABRICS).map((f) => f.label)]],
    variants: () => Object.entries(FABRICS).map(([k, f]) => ({ opts: [f.label], sku: `FG-TC-${k.slice(0, 3).toUpperCase()}`, price: 85, grams: 900, inv: { oat: 40, rust: 4, fern: 16 }[k] })), stocked: true,
    swatches: Object.values(FABRICS).map((f) => f.swatch), seo: 'Cotton-linen cushion | Fold & Grain',
  },
  // Add-ons sold with a shelf configuration; hidden from collections.
  {
    handle: 'module-door', title: 'Module Door', type: 'Shelf add-on', rooms: [], hidden: true,
    tagline: 'Hangs on the shelf wedges. Finger-hole pull.', body: '<p>Solid oak door for one Module Shelf bay. Soft-close hinge pins into the wedge holes.</p>',
    images: ['shelf-natural'], options: [['Finish', Object.keys(FINISHES).map(fin)], ['Pricing', ['Single', 'Fitted set']]],
    variants: () => Object.keys(FINISHES).flatMap((f) => ['Single', 'Fitted set'].map((t) => ({ opts: [fin(f), t], sku: `FG-MD-${f.slice(0, 3).toUpperCase()}${t === 'Single' ? '' : '-SET'}`, price: t === 'Single' ? 95 : 95 * (1 - FITTED_SET.pct / 100), grams: 3200 }))), seo: 'Module Shelf door | Fold & Grain',
  },
  {
    handle: 'module-drawer', title: 'Module Drawer', type: 'Shelf add-on', rooms: [], hidden: true,
    tagline: 'A full-depth oak drawer on wooden runners.', body: '<p>Solid oak drawer for one Module Shelf bay, running on waxed oak runners.</p>',
    images: ['shelf-natural'], options: [['Finish', Object.keys(FINISHES).map(fin)], ['Pricing', ['Single', 'Fitted set']]],
    variants: () => Object.keys(FINISHES).flatMap((f) => ['Single', 'Fitted set'].map((t) => ({ opts: [fin(f), t], sku: `FG-MW-${f.slice(0, 3).toUpperCase()}${t === 'Single' ? '' : '-SET'}`, price: t === 'Single' ? 120 : 120 * (1 - FITTED_SET.pct / 100), grams: 4400 }))), seo: 'Module Shelf drawer | Fold & Grain',
  },
  {
    handle: 'wall-anchor-kit', title: 'Wall Anchor Kit', type: 'Accessory', rooms: [], hidden: true,
    tagline: 'Two oak cleats and steel angles. Any shelf over 3 levels should have one.',
    body: '<p>Two oak cleats that sit under the top shelf, two powder-coated steel angles, and screws with plugs for brick, block and stud walls. Ten minutes with a drill, and the shelf stays put when someone climbs it.</p>',
    images: ['anchor-kit'], options: [['Title', ['Default Title']]],
    variants: () => [{ opts: ['Default Title'], sku: 'FG-ANCHOR', price: 24, grams: 600, inv: 140 }], stocked: true, seo: 'Wall anchor kit for oak shelving | Fold & Grain',
  },
  {
    handle: 'oil-care-kit', title: 'Oil Care Kit', type: 'Accessory', rooms: [], hidden: true,
    tagline: 'A year of hardwax oil, a cotton cloth and a fine pad.',
    body: '<p>250 ml of the same plant-based hardwax oil we finish with, a lint-free cotton cloth, a 400-grit pad for rings and scratches, and an oak offcut to test on. Enough for one coat on a 4 × 5 shelf, or a year of touch-ups.</p>',
    images: ['care-kit'], options: [['Title', ['Default Title']]],
    variants: () => [{ opts: ['Default Title'], sku: 'FG-CARE', price: 38, grams: 700, inv: 90 }], stocked: true, seo: 'Hardwax oil care kit | Fold & Grain',
  },
  {
    handle: 'white-glove-assembly', title: 'White-Glove Assembly', type: 'Service', rooms: [], hidden: true, service: true,
    tagline: 'We build it, level it and fix it to the wall.',
    body: '<p>The delivery crew stays on: they build every piece in the order, level it on your floor, fit doors and drawers, anchor tall shelves to the wall and take all the packaging away. Added to white-glove delivery only.</p>',
    images: ['assembly'], options: [['Title', ['Default Title']]],
    variants: () => [{ opts: ['Default Title'], sku: 'FG-ASSEMBLY', price: 149, grams: 0 }], seo: 'White-glove assembly | Fold & Grain',
  },
  {
    handle: 'sample-set', title: 'Free Sample Set', type: 'Samples', rooms: [], hidden: true,
    tagline: 'Up to five 10 × 10 cm samples, mailed free.', body: '<p>Pick up to five wood and fabric samples. They arrive in a mailbox-size envelope within 3 business days.</p>',
    images: ['sample-set'], options: [['Title', ['Default Title']]],
    variants: () => [{ opts: ['Default Title'], sku: 'FG-SAMPLES', price: 0, grams: 300 }], seo: 'Free wood and fabric samples | Fold & Grain',
  },
];

const ALT = {
  'shelf-natural': 'Module Shelf in natural oak, three bays and four levels, with one door and one drawer',
  'shelf-front': 'Module Shelf seen straight on, natural oak',
  'shelf-low': 'Low four-bay Module Shelf used as a sideboard, two doors and two drawers',
  'shelf-smoked': 'Module Shelf in smoked oak',
  'shelf-black': 'Module Shelf in black-stained ash',
  'room-living': 'Living room with a natural oak Module Shelf, a Low Bench used as a coffee table, a Side Table and a boucle armchair',
  'room-bedroom': 'Bedroom with an oat Daybed, rust and fern cushions, and a small Module Shelf',
  'room-study': 'Study with a smoked oak Module Shelf as a credenza, an oak desk by the window and a smoked oak Low Bench',
  'room-bedroom-side': 'Natural oak Side Table at the end of a Daybed, with a ceramic vase and a bowl',
  'bench-natural': 'Low Bench in natural oak against a limewash wall', 'bench-smoked': 'Low Bench in smoked oak against a limewash wall',
  ...Object.fromEntries(['Oat', 'Rust', 'Fern'].flatMap((c) => [['natural', 'natural oak'], ['smoked', 'smoked oak']].map(([w, wl]) => [`daybed-${c.toLowerCase()}-${w}`, `Daybed in ${wl} with ${c.toLowerCase()} mattress and bolsters`]))),
  ...Object.fromEntries(['oat', 'rust', 'fern'].map((c) => [`cushion-${c}`, `Textile cushion in ${c} cotton-linen`])),
  'side-natural': 'Side Table in natural oak, two crossed slabs under a square top', 'side-smoked': 'Side Table in smoked oak',
  'side-black': 'Side Table in black-stained ash',
  daybed: 'Daybed in natural oak with oat mattress and bolsters', 'daybed-fern': 'Daybed in smoked oak with fern mattress and bolsters',
  cushions: 'Textile cushions in oat, rust and fern',
  'anchor-kit': 'Wall anchor kit in use: a black steel bracket fixing the top of an oak shelf to the wall, the spare bracket and plugs in a linen pouch',
  'care-kit': 'Oil care kit: a Fold & Grain tin of hardwax oil, a cotton cloth and a fine pad on an oak offcut',
  assembly: 'Two delivery crew lifting an oak side panel into place on a Module Shelf',
  'sample-set': 'Free samples: natural oak, smoked oak and black-stained ash boards with oat, rust and fern fabric',
};

const gid = (t, n) => `gid://shopify/${t}/${n}`;
let vid = 4400100;
const products = PRODUCTS.map((p, i) => {
  const vs = p.variants();
  const min = Math.min(...vs.map((v) => v.price));
  return {
    id: gid('Product', 8800100 + i), handle: p.handle, title: p.title, vendor: VENDOR, productType: p.type,
    description: p.body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), descriptionHtml: p.body,
    tags: [...p.rooms.map((r) => `room:${r}`), p.hidden ? 'hidden' : 'catalog', p.configurator ? 'configurator' : null, ...(p.tags || [])].filter(Boolean),
    priceRange: { minVariantPrice: { amount: min.toFixed(2), currencyCode: 'USD' } },
    options: p.options.map(([name, values]) => ({ name, values })),
    images: { edges: p.images.map((n) => ({ node: { url: `img/${n}`, altText: ALT[n] || p.title, width: 1000, height: n.startsWith('room') ? 562 : 1000 } })) },
    variants: { edges: vs.map((v) => ({ node: { id: gid('ProductVariant', vid++), image: p.variantImage ? { url: `img/${p.variantImage(v.opts)}`, altText: ALT[p.variantImage(v.opts)] || p.title } : null, sku: v.sku, title: v.opts.join(' / '), availableForSale: true, quantityAvailable: p.stocked ? v.inv : null, price: { amount: v.price.toFixed(2), currencyCode: 'USD' }, selectedOptions: v.opts.map((value, k) => ({ name: p.options[k][0], value })) } })) },
    metafields: [
      { namespace: 'fg', key: 'tagline', value: p.tagline },
      { namespace: 'fg', key: 'swatches', value: JSON.stringify(p.swatches || []) },
      { namespace: 'fg', key: 'badge', value: p.badge || '' },
    ],
  };
});
fs.mkdirSync(`${ROOT}/src/data`, { recursive: true });
fs.writeFileSync(`${ROOT}/src/data/products.json`, JSON.stringify({ data: { products: { edges: products.map((node) => ({ node })) } } }, null, 1));

// ---- Shopify CSV ----
const H = ['Handle', 'Title', 'Body (HTML)', 'Vendor', 'Product Category', 'Type', 'Tags', 'Published', 'Option1 Name', 'Option1 Value', 'Option2 Name', 'Option2 Value', 'Option3 Name', 'Option3 Value', 'Variant SKU', 'Variant Grams', 'Variant Inventory Tracker', 'Variant Inventory Qty', 'Variant Inventory Policy', 'Variant Fulfillment Service', 'Variant Price', 'Variant Compare At Price', 'Variant Requires Shipping', 'Variant Taxable', 'Image Src', 'Image Position', 'Image Alt Text', 'Variant Image', 'Gift Card', 'SEO Title', 'SEO Description', 'Variant Weight Unit', 'Status'];
const esc = (s) => { s = String(s ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const rows = [H];
for (const p of PRODUCTS) {
  const vs = p.variants();
  const n = Math.max(vs.length, p.images.length);
  for (let k = 0; k < n; k++) {
    const v = vs[k]; const img = p.images[k];
    const r = Object.fromEntries(H.map((h) => [h, '']));
    r.Handle = p.handle;
    if (k === 0) Object.assign(r, { Title: p.title, 'Body (HTML)': p.body, Vendor: VENDOR, 'Product Category': p.type === 'Textiles' ? 'Home & Garden > Decor > Throw Pillows' : 'Furniture', Type: p.type, Tags: [...p.rooms.map((x) => `room:${x}`), p.hidden ? 'hidden' : '', p.configurator ? 'configurator' : '', ...(p.tags || [])].filter(Boolean).join(', '), Published: p.hidden ? 'FALSE' : 'TRUE', 'Gift Card': 'FALSE', 'SEO Title': p.seo, 'SEO Description': p.tagline, Status: 'active' });
    if (v) {
      p.options.forEach(([name], j) => { if (k === 0) r[`Option${j + 1} Name`] = name; r[`Option${j + 1} Value`] = v.opts[j]; });
      Object.assign(r, { 'Variant SKU': v.sku, 'Variant Grams': v.grams, 'Variant Inventory Tracker': 'shopify', 'Variant Inventory Qty': p.handle === 'sample-set' ? 500 : (v.inv ?? 24), 'Variant Inventory Policy': p.stocked ? 'deny' : 'continue', 'Variant Fulfillment Service': 'manual', 'Variant Price': v.price.toFixed(2), 'Variant Requires Shipping': p.service ? 'FALSE' : 'TRUE', 'Variant Taxable': p.handle === 'sample-set' ? 'FALSE' : 'TRUE', 'Variant Compare At Price': '', 'Variant Weight Unit': 'kg'  });
      if (p.variantImage) r['Variant Image'] = `${LIVE}/img/full/${p.variantImage(v.opts)}.jpg`;
    }
    if (img) Object.assign(r, { 'Image Src': `${LIVE}/img/full/${img}.jpg`, 'Image Position': k + 1, 'Image Alt Text': ALT[img] || p.title });
    rows.push(H.map((h) => esc(r[h])));
  }
}
fs.writeFileSync(path.resolve(ROOT, '../products.csv'), rows.map((r) => r.join(',')).join('\n') + '\n');
console.log('products:', products.length, 'csv rows:', rows.length - 1);
