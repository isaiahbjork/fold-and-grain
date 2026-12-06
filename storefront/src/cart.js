// Cart drawer. On Shopify this talks to /cart/add.js and /cart.js; here it keeps the same line shape
// (variant id, quantity, properties) in localStorage so the static storefront behaves like the theme.
// Upsells, rewards, the gift, the honest offer and the removal downsell come from src/commerce (shared with the theme).
import catalog from './data/products.json';
import { delivery, fmtDay, money, fmtCountdown, FINISHES, price as shelfPrice } from './lib/shelf.js';
import { icon, EMPTY_BAY } from './lib/svg.js';
import { lockScroll, unlockScroll } from './lib/lock.js';
import { COMMERCE as C, merchTotal, tierState, giftAction, postAddOffer, gapPicks, downsellFor } from './commerce/rules.js';
import { tiersHTML, gapHTML, roomHTML, postAddHTML, downsellHTML } from './commerce/drawer-ui.js';

const KEY = 'fg-cart-v1';
const FREE_WG = C.tiers.find((t) => t.kind === 'ship').at;
const products = catalog.data.products.edges.map((e) => e.node);
export const byHandle = Object.fromEntries(products.map((p) => [p.handle, p]));
const imgFor = (url) => (url.startsWith('data:') ? url : `${url}-600.webp`);
export const WG_FEE = 79;
const card = (h) => { const p = byHandle[h]; return p && { key: h, handle: h, title: p.title, price: +p.variants.edges[0].node.price.amount, image: imgFor(p.images.edges[0].node.url) }; };

let state = load();
let postAdd = null; // { handle, kind, free } shown once after an add
let downsell = null; // { kind, finish } shown after a removal
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { lines: [], gift: false, note: '', hidePrices: false, code: '' }; } catch { return { lines: [], gift: false, note: '', code: '' }; } }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: the cart lives for this page only */ } }
function save() { reconcileGift(); persist(); render(); }

const norm = (l) => ({ handle: l.handle, title: l.title, unit: l.price, qty: l.qty, gift: !!l.gift });
const merch = () => merchTotal(state.lines.map(norm), C);
const assemblyFree = () => merch() >= (C.tiers.find((t) => t.kind === 'assembly')?.at ?? Infinity);
/** Unit price after rewards: the gift is free, assembly is free over the top tier. */
const unitOf = (l) => (l.gift ? 0 : l.handle === C.assembly && assemblyFree() ? 0 : l.price);
const subtotal = () => state.lines.reduce((s, l) => s + unitOf(l) * l.qty, 0);
/** White-glove is chosen per shelf; it is free once the goods (not the fee) pass the threshold. */
const wantsWG = () => state.lines.some((l) => l.props?.Delivery === 'White-glove');
const deliveryFee = () => (wantsWG() && merch() < FREE_WG ? WG_FEE : 0);
const count = () => state.lines.reduce((s, l) => s + l.qty, 0);
const finishOf = (l) => (l.config ? l.config.finish : l.finishKey || 'natural');
const giftTier = () => C.tiers.find((t) => t.kind === 'gift');

function reconcileGift() {
  const act = giftAction(state.lines.map(norm), merch(), C, state.giftDeclined);
  if (act?.add) {
    const g = card(act.add);
    state.lines.push({ key: `gift-${act.add}`, handle: act.add, title: g.title, price: g.price, qty: 1, gift: true, image: byHandle[act.add].images.edges[0].node.url });
    announce(`${g.title} added free. Your order is over ${money(giftTier().at)}.`);
  } else if (act?.remove) {
    state.lines = state.lines.filter((l) => !l.gift);
    announce('The free care kit left the cart because the total dropped below the reward.');
  }
  if (giftTier() && merch() < giftTier().at) state.giftDeclined = false; // earn it again, get it again
}

export function addLine(line, { open = true, offer = true } = {}) {
  const same = state.lines.find((l) => l.key === line.key);
  if (same) same.qty += line.qty || 1; else state.lines.push({ qty: 1, ...line });
  downsell = null;
  save();
  postAdd = offer ? postAddOffer(line.handle, state.lines.map(norm), merch(), C) : null;
  announce(`${line.title} added to cart. ${count()} item${count() === 1 ? '' : 's'}, ${money(subtotal())}.${postAdd ? ' A suggestion is at the top of the cart.' : ''}`);
  if (open) openCart(); else render();
}

export function quickAdd(handle, opts = {}) {
  const p = byHandle[handle]; const v = p.variants.edges[0].node;
  const finishKey = Object.entries(FINISHES).find(([, f]) => v.title.includes(f.label))?.[0];
  addLine({ key: v.id, handle, variantId: v.id, title: p.title, variant: v.title === 'Default Title' ? '' : v.title, price: +v.price.amount, image: p.images.edges[0].node.url, finishKey }, opts);
}
export function addSamples(names = ['Natural oak', 'Smoked oak', 'Black-stained ash']) {
  // one envelope per order: choosing again replaces the set rather than adding a second
  state.lines = state.lines.filter((l) => l.handle !== C.samples);
  addLine({ key: 'samples', handle: C.samples, title: 'Free Sample Set', price: 0, image: 'img/sample-set', props: { Samples: names.join(', ') } }, { offer: false });
}
function addSmallShelf(finish) {
  const cfg = { bays: 2, levels: 3, finish, doors: 0, drawers: 0 };
  addLine({ key: `shelf-2-3-${finish}-0-0-Curbside`, handle: C.shelf, title: 'Module Shelf', price: shelfPrice(cfg).total, image: `img/shelf-${finish}`, config: cfg, props: { Size: '2 bays × 3 levels', Finish: FINISHES[finish].label, Delivery: 'Curbside', _config: `2-3-${finish}-0-0` } }, { offer: false });
}

const live = () => document.querySelector('[data-cart-live]');
function announce(msg) { const el = live(); if (el) { el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 50); } }

// first-order code: offered as one plain line, applied only when the shopper taps it
export const offerState = () => ({ available: !!(C.offer?.on && C.offer.code), active: !!(C.offer?.on && C.offer.code && state.code === C.offer.code), code: C.offer?.code, pct: C.offer?.pct || 10 });
export const discountOf = (sub) => { const o = offerState(); return o.active && sub ? Math.round(sub * o.pct) / 100 : 0; };

// ---- drawer ----
const drawer = () => document.querySelector('[data-drawer]');
let lastFocus;
export function openCart() {
  const d = drawer();
  if (d.classList.contains('is-open')) { render(); return; }
  lastFocus = document.activeElement;
  d.classList.add('is-open'); d.setAttribute('aria-hidden', 'false');
  lockScroll();
  render();
  d.querySelector('.drawer__body').scrollTop = 0;
  setTimeout(() => d.querySelector('.drawer__panel').focus({ preventScroll: true }), 60);
}
export const isCartOpen = () => !!drawer()?.classList.contains('is-open');
function closeCart() {
  const d = drawer(); if (!d.classList.contains('is-open')) return;
  d.classList.remove('is-open'); d.setAttribute('aria-hidden', 'true');
  unlockScroll();
  postAdd = null; downsell = null;
  lastFocus?.focus?.({ preventScroll: true });
}
function trap(e) {
  if (e.key === 'Escape') return closeCart();
  if (e.key !== 'Tab') return;
  const f = [...drawer().querySelectorAll('button, a[href], input, textarea, [tabindex="0"]')].filter((x) => !x.disabled && x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

const lineETA = (l) => `Arrives by ${fmtDay(delivery({ finish: finishOf(l) }).arrives)}`;
function linePrice(l) {
  const u = unitOf(l);
  if (u === l.price) return money(l.price * l.qty);
  return `<s class="muted">${money(l.price * l.qty)}</s> ${l.gift ? 'Free' : 'Included'}`;
}
const smallShelf = (finish) => ({ smallTitle: `A 2-bay, 3-level shelf in ${FINISHES[finish].label.toLowerCase()}`, smallPrice: shelfPrice({ bays: 2, levels: 3, finish, doors: 0, drawers: 0 }).total });

function render() {
  document.querySelectorAll('[data-cart-count]').forEach((el) => { el.textContent = count() || ''; el.dataset.count = count(); });
  const body = document.querySelector('[data-cart-body]'); const foot = document.querySelector('[data-cart-foot]');
  if (!body) return;
  const sub = subtotal();
  const ds = downsell && smallShelf(downsell.finish || 'natural');
  if (!state.lines.length) {
    body.innerHTML = `${downsellHTML(downsell, ds, money)}<div class="empty">${EMPTY_BAY}<h3 class="h3">An empty bay.</h3><p class="muted" style="margin:0">Nothing in your cart yet. Most people start with a shelf, or with free samples.</p><a class="btn" href="module-shelf.html">Build a shelf</a><a class="link" href="materials.html#samples">Order free samples</a></div>`;
    foot.innerHTML = '';
    foot.hidden = true;
    return;
  }
  foot.hidden = false;
  const lines = state.lines.map(norm);
  const ts = tierState(merch(), C);
  const latest = state.lines.reduce((best, l) => { const d = delivery({ finish: finishOf(l) }); return !best || d.arrives > best.arrives ? d : best; }, null);
  const cut = latest.secsLeft != null ? `Order in <b class="num">${fmtCountdown(latest.secsLeft)}</b> and it starts in the workshop today.` : `Orders placed now start in the workshop ${fmtDay(latest.start, { weekday: 'long' })}.`;
  const gt = giftTier();
  const picks = gapPicks(ts.gap, C.gapPicks.map(card).filter(Boolean), lines, C).slice(0, 1);
  const room = ts.next ? [] : ['textile-cushion', 'side-table', 'low-bench'].filter((h) => !state.lines.some((l) => l.handle === h)).slice(0, 1).map(card);
  const pa = postAdd && card(postAdd.handle);
  const suggestion = pa ? postAddHTML(postAdd, pa, money) : picks.length && ts.next ? gapHTML(picks, ts, money) : roomHTML(room, money);
  const onlySamples = state.lines.every((l) => l.handle === C.samples);
  body.innerHTML = `
${downsellHTML(downsell, ds, money)}
${state.lines.map((l, i) => `<div class="line${l.gift ? ' line--gift' : ''}">
<img src="${imgFor(l.image)}" alt="" width="84" height="84" loading="lazy">
<div><div class="row"><h3>${l.title}${l.gift ? ' <span class="tag">Gift</span>' : ''}</h3><span class="num">${l.price ? linePrice(l) : 'Free'}</span></div>
<p class="props">${l.gift ? `Free with orders over ${money(gt.at)}. It leaves the cart if the total drops below that.` : l.props ? Object.entries(l.props).filter(([k]) => !k.startsWith('_')).map(([k, v]) => `${k}: ${v}`).join(' · ') : l.variant || ''}</p>
<div class="row">${l.gift || l.handle === C.samples ? '<span></span>' : `<div class="stepper" role="group" aria-label="Quantity of ${l.title}"><button type="button" data-q="${i}" data-d="-1" aria-label="Decrease quantity">${icon('minus')}</button><output class="num">${l.qty}</output><button type="button" data-q="${i}" data-d="1" aria-label="Increase quantity">${icon('plus')}</button></div>`}<button class="link remove" type="button" data-rm="${i}" aria-label="Remove ${l.title}">Remove</button></div>
${l.handle === C.assembly ? '<p class="eta">Booked with your white-glove delivery</p>' : l.price ? `<p class="eta">${lineETA(l)}</p>` : '<p class="eta">Mailed free in an envelope, arrives in about 3 business days</p>'}
</div></div>`).join('')}
${onlySamples ? '' : tiersHTML(ts, money, null)}
${onlySamples ? '' : suggestion}`;
  const fee = deliveryFee();
  const off = offerState(); const disc = discountOf(sub); // the same sum checkout shows
  const total = sub - disc + fee;
  foot.innerHTML = `<dl class="sums"><div><dt>Subtotal</dt><dd class="num">${money(sub)}</dd></div>${disc ? `<div><dt>First order, <span class="code">${off.code}</span> <button type="button" class="link small" data-code-off>Remove</button></dt><dd class="num">−${money(disc)}</dd></div>` : ''}${wantsWG() ? `<div><dt>White-glove delivery</dt><dd class="num">${fee ? money(fee) : 'Free'}</dd></div>` : ''}<div class="sums__total"><dt>Total</dt><dd class="num">${money(total)}</dd></div></dl>
${off.available && !off.active && sub ? `<p class="offer">First order? <button type="button" class="link" data-code-on>Use ${off.code} for ${off.pct}% off</button></p>` : ''}
<p class="small muted" style="margin:0">${onlySamples ? 'Samples are mailed free and arrive in about 3 business days.' : `Everything arrives by <b style="color:var(--charcoal)">${fmtDay(latest.arrives, { weekday: 'long', month: 'short', day: 'numeric' })}</b>. ${cut}`}</p>
<a class="btn btn--block" href="checkout.html">Check out</a>`;
}

export function initCart() {
  reconcileGift(); persist(); render();
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-cart-open],[data-cart-close],[data-q],[data-rm],[data-up],[data-quick-add],[data-post-dismiss],[data-down-small],[data-down-samples],[data-down-dismiss],[data-express],[data-code-on],[data-code-off]');
    if (!t) return;
    if (t.matches('[data-cart-open]')) openCart();
    else if (t.matches('[data-cart-close]')) closeCart();
    else if (t.matches('[data-q]')) {
      const l = state.lines[+t.dataset.q]; l.qty = Math.max(0, l.qty + +t.dataset.d);
      if (!l.qty) { state.lines.splice(+t.dataset.q, 1); downsell = downsellFor({ handle: l.handle, finish: finishOf(l) }, C); }
      postAdd = null;
      save(); announce(`Quantity updated. Subtotal ${money(subtotal())}.`);
      drawer().querySelector(`[data-q="${t.dataset.q}"][data-d="${t.dataset.d}"]`)?.focus();
    } else if (t.matches('[data-rm]')) {
      const [l] = state.lines.splice(+t.dataset.rm, 1);
      if (l.gift) state.giftDeclined = true;
      downsell = downsellFor({ handle: l.handle, finish: finishOf(l), gift: l.gift }, C); postAdd = null;
      save(); announce(`${l.title} removed.${downsell ? ' A smaller option is suggested at the top of the cart.' : ''}`);
      (drawer().querySelector('[data-downsell] button') || drawer().querySelector('.drawer__panel')).focus();
    } else if (t.matches('[data-up]')) { postAdd = null; quickAdd(t.dataset.up, { offer: false }); }
    else if (t.matches('[data-quick-add]')) quickAdd(t.dataset.quickAdd);
    else if (t.matches('[data-post-dismiss]')) { postAdd = null; render(); drawer().querySelector('.drawer__panel').focus(); }
    else if (t.matches('[data-down-small]')) { const f = downsell?.finish || 'natural'; downsell = null; addSmallShelf(f); }
    else if (t.matches('[data-down-samples]')) { downsell = null; addSamples(); }
    else if (t.matches('[data-down-dismiss]')) { downsell = null; render(); drawer().querySelector('.drawer__panel').focus(); }
    else if (t.matches('[data-express]')) { location.href = 'checkout.html'; }
    else if (t.matches('[data-code-on]')) { state.code = C.offer.code; save(); announce(`${C.offer.code} applied: ${C.offer.pct}% off.`); drawer().querySelector('[data-code-off]')?.focus(); }
    else if (t.matches('[data-code-off]')) { state.code = ''; save(); announce('Code removed.'); drawer().querySelector('[data-code-on]')?.focus(); }
  });
  document.addEventListener('keydown', (e) => { if (drawer()?.classList.contains('is-open')) trap(e); });
  document.addEventListener('input', (e) => { if (e.target.matches('[data-gift-note]')) { state.note = e.target.value; persist(); } });
  document.addEventListener('change', (e) => { if (e.target.matches('[data-gift-hide]')) { state.hidePrices = e.target.checked; persist(); } });
  document.addEventListener('toggle', (e) => { if (e.target.matches?.('[data-gift]')) { state.gift = e.target.open; persist(); } }, true);
  setInterval(() => { if (isCartOpen() && !document.activeElement?.matches('textarea')) render(); }, 60000);
}

export const cartState = () => state;
/** Checkout reads the cart's own numbers, so the two can never disagree. White-glove is free once the
 *  goods (not services, not the fee) pass the threshold. */
export const cartTotals = () => ({ subtotal: subtotal(), unitOf, fee: deliveryFee(), whiteGlove: wantsWG(), wgFee: merch() < FREE_WG ? WG_FEE : 0, discount: discountOf(subtotal()) });
export function setCart(patch) { Object.assign(state, patch); persist(); }
export function clearCart() { state.lines = []; state.code = ''; state.note = ''; state.gift = false; persist(); render(); }
