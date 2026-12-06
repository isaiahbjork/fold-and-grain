// Module Shelf: the single source of truth for geometry, price and lead time.
// Used by the 3D configurator, the SVG elevation drawing, the cart and the offline render tools.

export const DIM = {
  T: 0.022, // board thickness, m
  BAY: 0.6, // upright centre-to-centre, m
  D: 0.34, // depth, m
  P: 0.38, // shelf pitch, m
  LIFT: 0.06, // bottom shelf off the floor, m
};

export const FINISHES = {
  natural: { label: 'Natural oak', swatch: '#D2A878', note: 'Clear hardwax oil', lead: 3, perBay: 0 },
  smoked: { label: 'Smoked oak', swatch: '#6E4F39', note: 'Fumed, then oiled', lead: 5, perBay: 30 },
  black: { label: 'Black-stained ash', swatch: '#2E2A27', note: 'Grain still shows', lead: 10, perBay: 45 },
};

export const BASE = { 2: { 3: 390, 4: 455, 5: 520 }, 3: { 3: 560, 4: 650, 5: 740 }, 4: { 3: 730, 4: 845, 5: 960 } };
export const ADDON = { door: 95, drawer: 120 };
/** Fitted set: when every bay has a door or a drawer, the fronts are 10% off (the "Fitted set" variant in Shopify). */
export const FITTED_SET = { pct: 10 };
/** Fronts are placed per cubby: { "bay_row": "door" | "drawer" }, row 0 is the bottom cubby.
 *  doors and drawers are counts derived from the map; a config with counts but no map (old carts, links,
 *  tools) gets the legacy layout: bottom row first, left to right, doors then drawers. */
export const cellKey = (bay, row) => `${bay}_${row}`;
export function legacyFronts(c) {
  const out = {}; let i = 0; const n = (c.doors || 0) + (c.drawers || 0);
  for (let row = 0; row < c.levels - 1 && i < n; row++) for (let b = 0; b < c.bays && i < n; b++, i++) out[cellKey(b, row)] = i < (c.doors || 0) ? 'door' : 'drawer';
  return out;
}
const count = (f, k) => Object.values(f).filter((v) => v === k).length;
/** Every bay has at least one front. */
export const isFitted = (c) => { const f = c.fronts || legacyFronts(c); return c.bays > 0 && [...Array(c.bays).keys()].every((b) => Object.keys(f).some((k) => +k.split('_')[0] === b)); };
/** Smallest change that fits every bay: each empty bay gets a door in its lowest cubby. */
export function fitEveryBay(c) {
  const f = { ...(c.fronts || legacyFronts(c)) };
  for (let b = 0; b < c.bays; b++) if (!Object.keys(f).some((k) => +k.split('_')[0] === b)) f[cellKey(b, 0)] = 'door';
  return clampConfig({ ...c, fronts: f });
}
/** Tap a cubby: empty -> door -> drawer -> empty. */
export function cycleFront(c, bay, row) {
  const f = { ...(c.fronts || legacyFronts(c)) }; const k = cellKey(bay, row);
  f[k] = !f[k] ? 'door' : f[k] === 'door' ? 'drawer' : undefined;
  if (!f[k]) delete f[k];
  return clampConfig({ ...c, fronts: f });
}
/** Compact code for URLs, cart keys and line properties: "00d10w" = door in bay 1 row 1, drawer in bay 2 row 1. */
export const frontsCode = (c) => Object.entries(c.fronts || {}).sort(([a], [b]) => (a.split('_')[1] - b.split('_')[1]) || (a.split('_')[0] - b.split('_')[0])).map(([k, v]) => k.replace('_', '') + (v === 'door' ? 'd' : 'w')).join('');
export function parseFronts(code = '') {
  const out = {}; for (const m of String(code).matchAll(/(\d)(\d)([dw])/g)) out[cellKey(+m[1], +m[2])] = m[3] === 'd' ? 'door' : 'drawer'; return out;
}
export const configCode = (c) => `${c.bays}-${c.levels}-${c.finish}-${c.doors}-${c.drawers}${Object.keys(c.fronts || {}).length ? `-${frontsCode(c)}` : ''}`;
export function parseConfig(str) {
  const [b, l, f, d, w, fr] = String(str).split('-');
  const base = { bays: +b || 3, levels: +l || 4, finish: FINISHES[f] ? f : 'natural', doors: +d || 0, drawers: +w || 0 };
  return clampConfig(fr ? { ...base, fronts: parseFronts(fr) } : base);
}
/** Where each front goes, in words, for cart lines and screen readers. */
export function frontsText(c) {
  const f = c.fronts || legacyFronts(c); const rows = c.levels - 1;
  const where = (k) => { const [b, r] = k.split('_').map(Number); const lvl = r === 0 ? 'bottom' : r === rows - 1 ? 'top' : rows === 3 ? 'middle' : `level ${r + 1}`; return `bay ${b + 1} ${lvl}`; };
  return ['door', 'drawer'].map((t) => { const ks = Object.keys(f).filter((k) => f[k] === t).map(where); return ks.length ? `${ks.length} ${t}${ks.length > 1 ? 's' : ''} (${ks.join(', ')})` : ''; }).filter(Boolean).join('; ');
}

export const DEFAULT_CONFIG = { bays: 3, levels: 4, finish: 'natural', doors: 1, drawers: 1, fronts: { '0_0': 'door', '1_0': 'drawer' } };

export function size(c) {
  const { T, BAY, D, P, LIFT } = DIM;
  return { w: c.bays * BAY + T, h: LIFT + (c.levels - 1) * P + T, d: D };
}
export const cm = (m) => Math.round(m * 100);
export const inch = (m) => Math.round((m * 100) / 2.54);

export function maxAddons(c) { return c.bays * (c.levels - 1); }

/** Drops fronts that no longer fit (fewer bays or levels) and recounts doors and drawers. */
export function clampConfig(c) {
  const out = { ...c };
  const src = out.fronts || legacyFronts(out);
  out.fronts = Object.fromEntries(Object.entries(src).filter(([k, v]) => { const [b, r] = k.split('_').map(Number); return v && b < out.bays && r < out.levels - 1; }));
  out.doors = count(out.fronts, 'door'); out.drawers = count(out.fronts, 'drawer');
  return out;
}

export function price(c) {
  const base = BASE[c.bays][c.levels];
  const finish = FINISHES[c.finish].perBay * c.bays;
  const full = c.doors * ADDON.door + c.drawers * ADDON.drawer;
  const saving = isFitted(c) ? Math.round(full * FITTED_SET.pct) / 100 : 0;
  const addons = full - saving;
  return { base, finish, addons, saving, total: base + finish + addons };
}

export const monthly = (total) => Math.ceil(total / 12);

/** Cubbies with a front, from the placement map. */
export function addonCells(c) {
  return Object.entries(c.fronts || legacyFronts(c)).map(([k, kind]) => { const [bay, row] = k.split('_').map(Number); return { bay, row, kind }; });
}

/** Flat list of parts in metres, centred on x = 0, standing on y = 0, front face at +z. */
export function parts(c) {
  const { T, BAY, D, P, LIFT } = DIM;
  const { w, h } = size(c);
  const x0 = -w / 2;
  const out = [];
  for (let i = 0; i <= c.bays; i++) {
    out.push({ key: `up${i}`, kind: 'upright', s: [T, h, D], p: [x0 + T / 2 + i * BAY, h / 2, 0] });
  }
  for (let b = 0; b < c.bays; b++) {
    const cx = x0 + T + b * BAY + (BAY - T) / 2;
    for (let l = 0; l < c.levels; l++) {
      out.push({ key: `sh${b}_${l}`, kind: 'shelf', s: [BAY - T, T, D], p: [cx, LIFT + l * P + T / 2, 0] });
    }
    out.push({ key: `rl${b}`, kind: 'rail', s: [BAY - T, 0.05, 0.016], p: [cx, h - T - 0.025, -D / 2 + 0.008] });
  }
  // the joint the copy sells: every shelf end passes through the outside panel as a tenon, locked by an oak wedge
  // (a 4-level shelf shows 8 of them, 4 a side)
  const TEN = 0.016; // how far the tenon stands proud of the side
  for (const side of [0, c.bays]) {
    const face = side ? x0 + c.bays * BAY + T : x0, dir = side ? 1 : -1;
    for (let l = 0; l < c.levels; l++) {
      const y = LIFT + l * P + T / 2;
      out.push({ key: `tn${side}_${l}`, kind: 'tenon', s: [TEN, T * 0.86, 0.09], p: [face + dir * TEN / 2, y, 0] });
      const top = l === c.levels - 1; // the top wedge stays below the top edge of the side
      out.push({ key: `wg${side}_${l}`, kind: 'wedge', s: [0.008, top ? 0.046 : 0.062, 0.016], p: [face + dir * (TEN - 0.006), top ? y - 0.012 : y + 0.004, 0] });
    }
  }
  for (const cell of addonCells(c)) {
    const cx = x0 + T + cell.bay * BAY + (BAY - T) / 2;
    const cy = LIFT + cell.row * P + T + (P - T) / 2;
    const fw = BAY - T - 0.006, fh = P - T - 0.006;
    out.push({ key: `${cell.kind}${cell.bay}_${cell.row}`, kind: cell.kind, s: [fw, fh, 0.018], p: [cx, cy, D / 2 - 0.009] });
    if (cell.kind === 'door') {
      out.push({ key: `pull${cell.bay}_${cell.row}`, kind: 'pull', s: [0.024, 0.024, 0.004], p: [cx + fw / 2 - 0.05, cy + fh / 2 - 0.05, D / 2 + 0.0005] });
    } else {
      out.push({ key: `pull${cell.bay}_${cell.row}`, kind: 'slot', s: [0.14, 0.012, 0.004], p: [cx, cy + fh / 2 - 0.03, D / 2 + 0.0005] });
    }
  }
  return out;
}

// ---- delivery -------------------------------------------------------------
// Orders placed before 2 pm New York time on a business day start processing that day.
// Defaults for the static storefront; the Shopify theme overrides them from theme settings via setDeliveryConfig().
const DC = { cutoffHour: 14, tz: 'America/New_York', transit: 4, holidays: ['2026-11-26', '2026-12-25', '2027-01-01', '2027-01-18', '2027-02-15', '2027-05-31', '2027-07-05'] };
export function setDeliveryConfig(o = {}) {
  for (const k of ['cutoffHour', 'tz', 'transit']) if (o[k] != null && o[k] !== '') DC[k] = o[k];
  if (Array.isArray(o.holidays) && o.holidays.length) DC.holidays = o.holidays.map((x) => String(x).trim()).filter(Boolean);
  if (o.leads) for (const k of Object.keys(FINISHES)) if (o.leads[k]) FINISHES[k].lead = +o.leads[k];
}
const ymd = (d) => d.toISOString().slice(0, 10);
const isBiz = (d) => d.getUTCDay() % 6 !== 0 && !DC.holidays.includes(ymd(d));
function addBiz(d, n) { const x = new Date(d); while (n > 0) { x.setUTCDate(x.getUTCDate() + 1); if (isBiz(x)) n--; } return x; }

/** New York wall-clock parts for an instant. */
function nyParts(now) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: DC.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const o = Object.fromEntries(f.formatToParts(now).map((p) => [p.type, p.value]));
  return { y: +o.year, m: +o.month, d: +o.day, hh: +o.hour, mm: +o.minute, ss: +o.second };
}


/** "2 pm ET": the cut-off in the configured time zone, for copy. */
export function cutoffText() {
  const h = DC.cutoffHour % 12 || 12, ap = DC.cutoffHour < 12 ? 'am' : 'pm';
  const tz = new Intl.DateTimeFormat('en-US', { timeZone: DC.tz, timeZoneName: 'short' }).formatToParts(new Date()).find((x) => x.type === 'timeZoneName')?.value || '';
  return `${h} ${ap} ${tz.replace(/^E[SD]T$/, 'ET').replace(/^P[SD]T$/, 'PT').replace(/^C[SD]T$/, 'CT').replace(/^M[SD]T$/, 'MT')}`.trim();
}

export function leadDays(c) {
  return FINISHES[c.finish].lead;
}

export function delivery(c, now = new Date()) {
  const t = nyParts(now);
  let day = new Date(Date.UTC(t.y, t.m - 1, t.d));
  const beforeCutoff = isBiz(day) && t.hh < DC.cutoffHour;
  if (!beforeCutoff) day = addBiz(day, 1);
  const start = day; // first processing day
  const ships = addBiz(start, leadDays(c) - 1);
  const arrives = addBiz(ships, DC.transit);
  // countdown to the next cutoff
  const secsNow = t.hh * 3600 + t.mm * 60 + t.ss;
  let secsLeft = null;
  if (beforeCutoff) secsLeft = DC.cutoffHour * 3600 - secsNow;
  return { start, ships, arrives, secsLeft, beforeCutoff };
}

export const fmtDay = (d, opts = { weekday: 'short', month: 'short', day: 'numeric' }) =>
  d.toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' });

export function fmtCountdown(secs) {
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}

export const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function describe(c) {
  const s = size(c);
  const bits = [`${c.bays} bays`, `${c.levels} levels`, FINISHES[c.finish].label];
  if (c.doors) bits.push(`${c.doors} door${c.doors > 1 ? 's' : ''}`);
  if (c.drawers) bits.push(`${c.drawers} drawer${c.drawers > 1 ? 's' : ''}`);
  return { title: bits.join(' · '), dims: `W ${cm(s.w)} × H ${cm(s.h)} × D ${cm(s.d)} cm` };
}
