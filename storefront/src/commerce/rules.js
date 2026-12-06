// Upsell / downsell rules shared by the static storefront cart (src/cart.js) and the Shopify runtime (theme-src/theme.js).
// Both adapters hand in the same normalised cart: lines [{ handle, title, unit, qty, gift, image }] in dollars.
// Nothing here touches the DOM, so the rules stay identical in both places.

/** Static defaults; on Shopify every value comes from theme settings (window.FG.commerce). */
export const COMMERCE = {
  // one quiet reward: free white-glove delivery. (The theme can add more tiers in settings.)
  tiers: [
    { at: 1000, kind: 'ship', label: 'White-glove delivery, free', short: 'Free white-glove' },
  ],
  offer: { on: true, code: 'FIRSTHOME', pct: 10, minutes: 15 },
  assembly: 'white-glove-assembly',
  care: 'oil-care-kit',
  anchor: 'wall-anchor-kit',
  samples: 'sample-set',
  shelf: 'module-shelf',
  furniture: ['module-shelf', 'low-bench', 'daybed', 'side-table'],
  gapPicks: ['wall-anchor-kit', 'oil-care-kit', 'textile-cushion', 'side-table', 'low-bench'],
  exit: { on: true },
};

export const isService = (l, C) => l.handle === C.assembly;
/** What counts toward the reward tiers: real goods, not the gift and not the assembly service. */
export const merchTotal = (lines, C) => lines.reduce((s, l) => s + (l.gift || isService(l, C) ? 0 : l.unit * l.qty), 0);

export function tierState(merch, C) {
  const tiers = C.tiers.filter((t) => t.at > 0).sort((a, b) => a.at - b.at);
  const max = tiers.at(-1)?.at || 1;
  const next = tiers.find((t) => merch < t.at) || null;
  return { tiers, max, next, gap: next ? next.at - merch : 0, pct: Math.min(100, (merch / max) * 100), reached: tiers.filter((t) => merch >= t.at) };
}

/** Gift with purchase: add at the threshold, remove below it. A gift the shopper removed stays removed. */
export function giftAction(lines, merch, C, declined) {
  const t = C.tiers.find((x) => x.kind === 'gift' && x.handle);
  if (!t) return null;
  const has = lines.some((l) => l.gift);
  if (merch >= t.at && !has && !declined) return { add: t.handle };
  if (merch < t.at && has) return { remove: true };
  return null;
}

/** One relevant add-on after an add to cart: assembly for the shelf, else the care kit. Null if nothing fits. */
export function postAddOffer(addedHandle, lines, merch, C) {
  const inCart = new Set(lines.map((l) => l.handle));
  const assemblyTier = C.tiers.find((t) => t.kind === 'assembly');
  if (addedHandle === C.shelf && C.assembly && !inCart.has(C.assembly)) { // assembly is offered with the shelf only
    return { handle: C.assembly, kind: 'assembly', free: assemblyTier && merch >= assemblyTier.at };
  }
  const giftTier = C.tiers.find((t) => t.kind === 'gift');
  const careIsFree = giftTier && giftTier.handle === C.care && merch >= giftTier.at;
  if (C.care && !inCart.has(C.care) && !careIsFree && addedHandle !== C.samples) return { handle: C.care, kind: 'care' };
  return null;
}

/** Up to two pieces that close the gap to the next reward: the cheapest that clear it, else the closest below. */
export function gapPicks(gap, products, lines, C) {
  if (!gap) return [];
  const inCart = new Set(lines.map((l) => l.handle));
  const pool = products.filter((p) => !inCart.has(p.handle) && p.price > 0);
  const over = pool.filter((p) => p.price >= gap).sort((a, b) => a.price - b.price);
  const under = pool.filter((p) => p.price < gap).sort((a, b) => b.price - a.price);
  return [...over, ...under].slice(0, 2);
}

/** Removal downsell: a smaller start for the shelf, a free sample set for anything else. */
export function downsellFor(removed, C) {
  if (!removed || removed.gift || removed.handle === C.samples || removed.handle === C.assembly) return null;
  if (removed.handle === C.shelf) return { kind: 'shelf', finish: removed.finish || 'natural' };
  if (C.furniture.includes(removed.handle) || removed.handle === 'textile-cushion') return { kind: 'samples' };
  return null;
}

// ---- honest first-order offer: one real code, one start time, never restarts ----------------------------
const OFFER_KEY = 'fg-offer-v1';
export function offerClock(C) {
  const o = C.offer || {};
  let st = null;
  try { st = JSON.parse(localStorage.getItem(OFFER_KEY)); } catch { /* private mode */ }
  const ms = (o.minutes || 15) * 60000;
  return {
    on: !!o.on && !!o.code,
    started: !!st,
    start() { if (!st && o.on) { st = { t: Date.now() }; try { localStorage.setItem(OFFER_KEY, JSON.stringify(st)); } catch { /* ignore */ } } },
    left() { return st ? Math.max(0, st.t + ms - Date.now()) : ms; },
    active() { return !!o.on && !!o.code && (!st || st.t + ms > Date.now()); },
    code: o.code, pct: o.pct || 10,
  };
}
export const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
