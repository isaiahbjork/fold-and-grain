// Fold & Grain Shopify theme runtime. Shares the configurator, drawings and section scripts with the
// static storefront (src/), and swaps the localStorage cart for Shopify's Ajax Cart API.
import { delivery, fmtDay, fmtCountdown, FINISHES, setDeliveryConfig, isFitted } from '../src/lib/shelf.js';
import { COMMERCE, merchTotal, tierState, giftAction, postAddOffer, gapPicks, downsellFor } from '../src/commerce/rules.js';
import { tiersHTML, gapHTML, roomHTML, postAddHTML, downsellHTML, offerHTML } from '../src/commerce/drawer-ui.js';
import { initExitOffer } from '../src/commerce/exit.js';
import { remember, renderRecent } from '../src/commerce/recent.js';
import { icon, EMPTY_BAY } from '../src/lib/svg.js';
import { lockScroll, unlockScroll } from '../src/lib/lock.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = window.FG.routes;
setDeliveryConfig(window.FG.delivery || {});
const fmt = (cents) => {
  const n = cents / 100;
  return (window.FG.money || '${{amount}}').replace(/\{\{\s*amount[a-z_]*\s*\}\}/, n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }));
};
const finishOf = (txt = '') => (/smoked/i.test(txt) ? 'smoked' : /black/i.test(txt) ? 'black' : 'natural');

// ---------------------------------------------------------------- cart drawer (Ajax API)
// The rules and markup for rewards, the gift, post-add offer, downsell and the honest offer are shared with the
// static storefront (src/commerce). Prices in /cart.js are cents; the shared code works in dollars.
const FG = window.FG;
const C = { ...COMMERCE, ...(FG.commerce || {}) };
const CP = FG.cp || {}; // curated products by handle: { id, title, price (cents), image }
const fmtD = (d) => fmt(Math.round(d * 100));
const cardOf = (h) => CP[h] && { key: h, handle: h, title: CP[h].title, price: CP[h].price / 100, image: CP[h].image };
let cart = null;
let postAdd = null, downsell = null;
const drawer = document.querySelector('[data-drawer]');
const payNode = drawer.querySelector('[data-cart-pay]');
const live = document.querySelector('[data-cart-live]');
const say = (m) => { live.textContent = ''; setTimeout(() => { live.textContent = m; }, 40); };
const getCart = async () => (cart = await (await fetch(`${R.cart}.js`)).json());
async function post(url, body) {
  const r = await fetch(`${url}.js`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(j.description || j.message || 'Cart error'); return j;
}
const isGift = (it) => !!it.properties?._gift;
const furnitureTypes = (C.furnitureTypes || 'Shelving,Seating,Beds,Tables').split(',').map((x) => x.trim().toLowerCase());
const norm = (it) => ({ handle: it.handle, title: it.product_title, unit: it.original_price / 100, qty: it.quantity, gift: isGift(it), type: (it.product_type || '').toLowerCase() });
const lines = () => cart.items.map(norm);
const rules = () => ({ ...C, furniture: [...new Set([C.shelf, ...lines().filter((l) => furnitureTypes.includes(l.type)).map((l) => l.handle)])] });
const merch = () => merchTotal(lines(), C);
let giftDeclined = sessionStorage.getItem('fg-gift-declined') === '1';

/** Gift with purchase through the Ajax API. The price goes to $0 through an automatic discount (see PUSH_TO_SHOPIFY.md). */
async function reconcileGift() {
  const act = giftAction(lines(), merch(), C, giftDeclined);
  if (act?.add && CP[act.add]) {
    await post(R.cartAdd, { items: [{ id: CP[act.add].id, quantity: 1, properties: { _gift: '1' } }] }); await getCart();
    say(`${CP[act.add].title} added free.`);
  } else if (act?.remove) {
    const g = cart.items.find(isGift); if (g) { cart = await post(R.cartChange, { id: g.key, quantity: 0 }); say('The free gift left the cart because the total dropped below the reward.'); }
  }
  const gt = C.tiers.find((t) => t.kind === 'gift');
  if (gt && merch() < gt.at && giftDeclined) { giftDeclined = false; sessionStorage.removeItem('fg-gift-declined'); }
}

export async function addItems(items, { offer = true } = {}) {
  await post(R.cartAdd, { items });
  await getCart(); await reconcileGift();
  const added = cart.items.find((it) => it.variant_id === +items[0].id);
  downsell = null;
  postAdd = offer && added ? postAddOffer(added.handle, lines(), merch(), rules()) : null;
  render(); open();
  say(`Added to cart. ${cart.item_count} items, ${fmt(cart.total_price)}.`);
}
const addHandle = (h, opts) => CP[h] && addItems([{ id: CP[h].id, quantity: 1 }], opts);

// first-order code: a plain sentence in the cart (no countdown), applied at checkout through /discount/CODE
const offerOn = () => !!(C.offer?.on && C.offer.code);
const checkoutURL = () => (offerOn() ? `/discount/${encodeURIComponent(C.offer.code)}?redirect=${encodeURIComponent(R.checkout || '/checkout')}` : (R.checkout || '/checkout'));

function smallShelf(finish) {
  const vs = FG.shelf?.variants || [];
  const v = vs.find((x) => /^2\b/.test(x.options[0]) && /^3\b/.test(x.options[1]) && finishOf(x.options[2]) === finish);
  return v && { id: v.id, smallTitle: `A 2-bay, 3-level shelf in ${(x => x.toLowerCase())(v.options[2])}`, smallPrice: v.price / 100 };
}

function render() {
  document.querySelectorAll('[data-cart-count]').forEach((el) => { el.textContent = cart.item_count || ''; el.dataset.count = cart.item_count; });
  const body = drawer.querySelector('[data-cart-body]'), foot = drawer.querySelector('[data-cart-foot]'), pay = payNode;
  let ds = downsell && (downsell.kind === 'shelf' ? smallShelf(downsell.finish) : {});
  if (downsell?.kind === 'shelf' && !ds) { downsell = { kind: 'samples' }; ds = {}; } // no 2-bay variant: offer samples instead
  if (!cart.item_count) { body.innerHTML = downsellHTML(downsell, ds, fmtD) + document.getElementById('fg-empty-cart').innerHTML; foot.hidden = true; if (pay) pay.hidden = true; return; }
  foot.hidden = false; if (pay) pay.hidden = false;
  const ts = tierState(merch(), C);
  const slow = cart.items.reduce((m, it) => Math.max(m, FINISHES[finishOf(it.variant_title || it.properties?.Finish)].lead), 3);
  const d = delivery({ finish: Object.keys(FINISHES).find((k) => FINISHES[k].lead === slow) || 'natural' });
  const gt = C.tiers.find((t) => t.kind === 'gift');
  const picks = gapPicks(ts.gap, (C.gapPicks || []).map(cardOf).filter(Boolean), lines(), C);
  const room = ts.next ? [] : (FG.upsell || []).filter((h) => !cart.items.some((it) => it.handle === h)).slice(0, 2).map(cardOf).filter(Boolean);
  const pa = postAdd && cardOf(postAdd.handle);
  const suggestion = pa ? postAddHTML(postAdd, pa, fmtD) : picks.length && ts.next ? gapHTML(picks, ts, fmtD) : roomHTML(room, fmtD);
  body.innerHTML = `${downsellHTML(downsell, ds, fmtD)}
${cart.items.map((it, i) => `<div class="line${isGift(it) ? ' line--gift' : ''}"><img src="${it.image ? it.image.replace(/(\.[a-z]+)(\?|$)/, '_200x$1$2') : ''}" alt="" width="84" height="84" loading="lazy">
<div><div class="row"><h3>${it.product_title}${isGift(it) ? ' <span class="tag">Gift</span>' : ''}</h3><span class="num">${it.final_line_price < it.original_line_price ? `<s class="muted">${fmt(it.original_line_price)}</s> ${fmt(it.final_line_price)}` : fmt(it.final_line_price)}</span></div>
<p class="props">${isGift(it) && gt ? `Free with orders over ${fmtD(gt.at)}. It leaves the cart if the total drops below that.` : [it.product_has_only_default_variant ? '' : it.variant_title, ...Object.entries(it.properties || {}).filter(([k, v]) => !k.startsWith('_') && v).map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join(' · ')}</p>
<div class="row">${isGift(it) ? '<span></span>' : `<div class="stepper" role="group" aria-label="Quantity of ${it.product_title}"><button type="button" data-line="${i + 1}" data-qty="${it.quantity - 1}" aria-label="Decrease quantity">${icon('minus')}</button><output class="num">${it.quantity}</output><button type="button" data-line="${i + 1}" data-qty="${it.quantity + 1}" aria-label="Increase quantity">${icon('plus')}</button></div>`}<button class="link remove" type="button" data-line="${i + 1}" data-qty="0" aria-label="Remove ${it.product_title}">Remove</button></div></div></div>`).join('')}
${tiersHTML(ts, fmtD, gt && CP[gt.handle]?.image)}
${suggestion}
<details class="gift"${cart.note ? ' open' : ''}><summary>Is this a gift? <span aria-hidden="true">+</span></summary><label for="gift-note" class="visually-hidden">Gift note</label><textarea id="gift-note" maxlength="240" data-note placeholder="We'll handwrite this on a card">${cart.note || ''}</textarea>
<label><input type="checkbox" data-hide-prices ${cart.attributes?.['Hide prices'] === 'Yes' ? 'checked' : ''}> Leave prices off the delivery note</label></details>`;
  if (pay) body.append(pay); // express buttons + payment icons (rendered by Liquid) scroll with the cart
  foot.innerHTML = `<div class="totals"><span>Subtotal</span><span class="num">${fmt(cart.total_price)}</span></div>
${offerHTML(C.offer)}
<p class="small muted" style="margin:0">Everything arrives by <b style="color:var(--charcoal)">${fmtDay(d.arrives, { weekday: 'long', month: 'short', day: 'numeric' })}</b>. ${d.secsLeft != null ? `Order in <b class="num">${fmtCountdown(d.secsLeft)}</b> and it starts in the workshop today.` : `Orders placed now start in the workshop ${fmtDay(d.start, { weekday: 'long' })}.`}</p>
<a class="btn btn--block" href="${checkoutURL()}">Check out as guest</a>
<p class="small muted pay-line">Or 4 interest-free payments of <b class="num">${fmt(Math.round(cart.total_price / 4))}</b> with Shop Pay Installments.</p>`;
}
let lastFocus;
function open() { if (isOpen()) { render(); return; } lastFocus = document.activeElement; drawer.classList.add('is-open'); drawer.setAttribute('aria-hidden', 'false'); lockScroll(); render(); drawer.querySelector('[data-cart-body]').scrollTop = 0; setTimeout(() => drawer.querySelector('.drawer__panel').focus({ preventScroll: true }), 60); }
function close() { if (!isOpen()) return; drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true'); unlockScroll(); postAdd = null; downsell = null; lastFocus?.focus?.({ preventScroll: true }); }
const isOpen = () => drawer.classList.contains('is-open');

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-cart-open],[data-cart-close],[data-line],[data-quick-add],[data-up],[data-post-dismiss],[data-down-small],[data-down-samples],[data-down-dismiss],[data-samples-first]');
  if (!t) return;
  if (t.matches('[data-cart-open]')) { e.preventDefault(); await getCart(); open(); }
  else if (t.matches('[data-cart-close]')) close();
  else if (t.matches('[data-line]')) {
    const it = cart.items[+t.dataset.line - 1]; const qty = +t.dataset.qty;
    cart = await post(R.cartChange, { line: +t.dataset.line, quantity: qty });
    postAdd = null;
    if (!qty) { if (isGift(it)) { giftDeclined = true; sessionStorage.setItem('fg-gift-declined', '1'); } downsell = downsellFor({ handle: it.handle, finish: finishOf(it.variant_title || it.properties?.Finish), gift: isGift(it) }, rules()); }
    await reconcileGift(); render();
    say(qty ? `Cart updated. Subtotal ${fmt(cart.total_price)}.` : `${it.product_title} removed.${downsell ? ' A smaller option is suggested at the top of the cart.' : ''}`);
    (drawer.querySelector('[data-downsell] button') || drawer.querySelector('.drawer__panel')).focus();
  }
  else if (t.matches('[data-quick-add]')) { const h = t.dataset.quickAdd; if (/^\d+$/.test(h)) addItems([{ id: +h, quantity: 1 }]); else addHandle(h); }
  else if (t.matches('[data-up]')) { postAdd = null; addHandle(t.dataset.up, { offer: false }); }
  else if (t.matches('[data-post-dismiss]')) { postAdd = null; render(); drawer.querySelector('.drawer__panel').focus(); }
  else if (t.matches('[data-down-small]')) { const v = smallShelf(downsell?.finish || 'natural'); downsell = null; if (v) addItems([{ id: v.id, quantity: 1, properties: { Delivery: 'Kerbside' } }], { offer: false }); }
  else if (t.matches('[data-down-samples],[data-samples-first]')) { downsell = null; addSamples(); }
  else if (t.matches('[data-down-dismiss]')) { downsell = null; render(); drawer.querySelector('.drawer__panel').focus(); }
});
function addSamples() { const s = CP[C.samples]; if (s) addItems([{ id: s.id, quantity: 1, properties: { Samples: 'Natural oak, Smoked oak, Black-stained ash' } }], { offer: false }); }
document.addEventListener('keydown', (e) => {
  if (!drawer.classList.contains('is-open')) return;
  if (e.key === 'Escape') return close();
  if (e.key !== 'Tab') return;
  const f = [...drawer.querySelectorAll('button, a[href], input, textarea, iframe')].filter((x) => !x.disabled && x.offsetParent);
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
  else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
});
let noteT;
document.addEventListener('input', (e) => { if (e.target.matches('[data-note]')) { clearTimeout(noteT); noteT = setTimeout(() => post(R.cartUpdate, { note: e.target.value }), 500); } });
document.addEventListener('change', (e) => { if (e.target.matches('[data-hide-prices]')) post(R.cartUpdate, { attributes: { 'Hide prices': e.target.checked ? 'Yes' : '' } }); });
setInterval(() => { if (isOpen() && cart && !document.activeElement?.matches('textarea')) render(); }, 60000);

// exit intent: desktop, once per session, product pages and the open cart
if (C.exit?.on !== false) initExitOffer({
  dialog: document.querySelector('[data-exit]'),
  eligible: () => (document.body.classList.contains('template-product') || isOpen() || document.body.classList.contains('template-cart')) && !(cart?.items || []).some((it) => it.handle === C.samples),
  onAccept: addSamples,
});
// recently viewed
const selfEl = document.querySelector('[data-recent-self]');
if (selfEl) { const me = JSON.parse(selfEl.textContent); renderRecent(document.querySelector('[data-recent]'), me.handle); remember(me); }
// "Pairs with": curated in the editor, else Shopify's complementary recommendations
document.querySelectorAll('[data-pairs-rec]').forEach(async (el) => {
  try { const html = await (await fetch(el.dataset.pairsRec)).text(); const doc = new DOMParser().parseFromString(html, 'text/html'); const inner = doc.querySelector('[data-pairs-inner]'); if (inner && inner.children.length) el.replaceChildren(...inner.children); else el.closest('[data-pairs]')?.setAttribute('hidden', ''); } catch { /* keep hidden */ }
});

// ---------------------------------------------------------------- header + menu
const header = document.querySelector('[data-header]');
addEventListener('scroll', () => header?.classList.toggle('is-scrolled', scrollY > 8), { passive: true });
const menu = document.getElementById('mobile-nav'), menuBtn = document.querySelector('[data-menu-open]');
const setMenu = (on) => { if (on === menu.classList.contains('is-open')) return; if (on) { menu.hidden = false; lockScroll(); } else unlockScroll(); requestAnimationFrame(() => menu.classList.toggle('is-open', on)); menuBtn.setAttribute('aria-expanded', String(on)); if (on) menu.querySelector('a,button').focus(); else { menuBtn.focus({ preventScroll: true }); setTimeout(() => { menu.hidden = !menu.classList.contains('is-open'); }, 450); } };
menuBtn?.addEventListener('click', () => setMenu(true));
menu?.querySelector('[data-menu-close]').addEventListener('click', () => setMenu(false));
menu?.addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));

// ---------------------------------------------------------------- sections
window.FG.assetBase = window.FG.assets?.texture; // flat assets folder on the Shopify CDN
if (document.querySelector('[data-configurator]')) {
  import('../src/configurator/ui.js').then((m) => m.initConfigurators({
    onAdd: ({ cfg, props, shop }) => {
      const v = shop.variants[`${cfg.bays}-${cfg.levels}-${cfg.finish}`];
      const bundle = `${Date.now().toString(36)}`;
      const items = [{ id: v.id, quantity: 1, properties: { ...props, _bundle: bundle } }];
      const set = isFitted(cfg) && shop.doorSet; // fitted set: every bay has a front, so the 10%-off variants
      const door = (set ? shop.doorSet : shop.door)[cfg.finish], drawer = (set ? shop.drawerSet : shop.drawer)[cfg.finish];
      if (cfg.doors && door) items.push({ id: door.id, quantity: cfg.doors, properties: { _bundle: bundle, 'For shelf': props.Size } });
      if (cfg.drawers && drawer) items.push({ id: drawer.id, quantity: cfg.drawers, properties: { _bundle: bundle, 'For shelf': props.Size } });
      return addItems(items);
    },
  }));
}
if (document.querySelector('[data-rooms]')) import('../src/sections/rooms.js').then((m) => m.initRooms());
if (document.querySelector('[data-reviews]')) import('../src/sections/reviews.js').then((m) => m.initReviews());
if (document.querySelector('[data-assembly]')) import('../src/sections/assembly.js').then((m) => m.initAssembly(reduced));
document.querySelectorAll('[data-samples]').forEach((root) => {
  const boxes = [...root.querySelectorAll('input[type=checkbox]')], max = +root.dataset.max || 5;
  const count = root.querySelector('[data-sample-count]'), add = root.querySelector('[data-sample-add]');
  const paint = () => { const n = boxes.filter((b) => b.checked).length; boxes.forEach((b) => { b.disabled = !b.checked && n >= max; }); count.textContent = `${n} of ${max} chosen`; add.disabled = !n; };
  root.addEventListener('change', paint); paint();
  add.addEventListener('click', () => addItems([{ id: +root.dataset.variant, quantity: 1, properties: { Samples: boxes.filter((b) => b.checked).map((b) => b.value).join(', ') } }]));
});
// generic product form: variant from options, live delivery date, quantity stepper, Ajax add
document.querySelectorAll('[data-product-form]').forEach((form) => {
  const variants = JSON.parse(form.querySelector('[data-variants]').textContent);
  const idInput = form.querySelector('[data-variant-input]'), qtyIn = form.querySelector('[name=quantity]'), out = form.querySelector('[data-qty] output');
  const paint = () => {
    const vals = [...form.querySelectorAll('fieldset')].map((f) => f.querySelector('input:checked').value);
    const v = variants.find((x) => vals.every((val, i) => x.options[i] === val)) || variants[0];
    if (idInput.value !== String(v.id)) { idInput.value = v.id; idInput.dispatchEvent(new Event('change', { bubbles: true })); } // payment_terms follows the id input
    form.querySelector('[data-price]').textContent = fmt(v.price * +qtyIn.value);
    const low = form.querySelector('[data-low-stock]'), n = lowMap[v.id];
    if (low) { low.hidden = !n; if (n) low.textContent = (FG.lowStockText || 'Only [count] left in [variant].').replace('[count]', n).replace('[variant]', v.title.toLowerCase()); }
    const eta = form.querySelector('[data-risk-eta]');
    const sp = document.querySelector('[data-sticky-pdp] [data-sticky-price]'); if (sp) sp.textContent = fmt(v.price * +qtyIn.value);
    const fk = finishOf(v.title), lead = FINISHES[fk].lead, d = delivery({ finish: fk });
    form.querySelector('[data-stock-title]').textContent = lead <= 3 ? `In stock, ships in ${lead} days.` : `Finished to order, ships in ${lead} working days.`;
    form.querySelector('[data-stock]').classList.toggle('is-made', lead > 3);
    form.querySelector('[data-eta]').textContent = `Arrives by ${fmtDay(d.arrives, { weekday: 'long', month: 'long', day: 'numeric' })}.`;
    form.querySelector('[data-cutoff]').innerHTML = d.secsLeft != null ? `Order in <b>${fmtCountdown(d.secsLeft)}</b> to ship from today's batch.` : `Orders placed now start in the workshop <b>${fmtDay(d.start, { weekday: 'long' })}</b>.`;
    if (eta) eta.textContent = `Arrives by ${fmtDay(d.arrives)}`;
    out.textContent = qtyIn.value;
  };
  const lowMap = JSON.parse(form.querySelector('[data-low]')?.textContent || '{}'); // only variants at or under the threshold
  // live media: the variant's own photo, and the 3D model recoloured to the same finish and fabric
  const media = document.querySelector('[data-media]');
  const keysOf = (v) => ({ finish: finishOf(v.title), fabric: ['oat', 'rust', 'fern'].find((k) => v.title.toLowerCase().includes(k)) });
  let stage3d = null, loading3d = null;
  const showMedia = () => {
    if (!media) return;
    const vals = [...form.querySelectorAll('fieldset')].map((f) => f.querySelector('input:checked').value);
    const v = variants.find((x) => vals.every((val, i) => x.options[i] === val)) || variants[0];
    const id = v.featured_media?.id;
    if (id) media.querySelectorAll('[data-ph]').forEach((ph) => { const on = ph.dataset.ph === String(id); if (on) ph.classList.add('is-warm'); ph.classList.toggle('is-on', on); ph.setAttribute('aria-hidden', String(!on)); const img = ph.querySelector('img'); if (img && on) img.loading = 'eager'; });
    const cap = media.querySelector('[data-media-cap]'); if (cap && v.featured_media?.alt) cap.textContent = v.featured_media.alt;
    stage3d?.set(keysOf(v));
    return v;
  };
  const warm = () => media?.querySelectorAll('[data-ph]').forEach((ph) => ph.classList.add('is-warm'));
  form.addEventListener('pointerover', warm, { once: true }); form.addEventListener('focusin', warm, { once: true });
  media?.querySelectorAll('[data-pview]').forEach((b) => b.addEventListener('click', async () => {
    const is3d = b.dataset.pview === '3d';
    media.querySelectorAll('[data-pview]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    media.classList.toggle('is-3d', is3d);
    const host = media.querySelector('[data-3d-host]'); host.hidden = !is3d;
    if (is3d && !stage3d) {
      loading3d ||= import('../src/product/viewer3d.js').then((m) => m.createProductStage(host, media.dataset.handle, keysOf(showMedia()), { texURL: (f) => `${FG.assets?.texture || ''}oak-${f}.jpg`, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches }));
      stage3d = await loading3d; showMedia();
    }
  }));
  form.addEventListener('change', (e) => { if (e.target !== idInput) { paint(); showMedia(); } });
  const sticky = document.querySelector('[data-sticky-pdp]');
  if (sticky) {
    const btn = sticky.querySelector('[data-sticky-add]');
    btn.addEventListener('click', () => form.requestSubmit());
    // scroll position, not IntersectionObserver: a jump past the row (anchor link, restore) never "intersects"
    const row = form.querySelector('[data-atc-row]'); let raf = 0;
    const check = () => { raf = 0; const on = row.getBoundingClientRect().bottom < 0; if (on === sticky.classList.contains('is-on')) return; sticky.classList.toggle('is-on', on); sticky.setAttribute('aria-hidden', String(!on)); btn.tabIndex = on ? 0 : -1; };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(check); }, { passive: true }); check();
  }
  form.querySelector('[data-qty]').addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (!b) return; qtyIn.value = Math.max(1, +qtyIn.value + +b.dataset.step); paint(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); addItems([{ id: +idInput.value, quantity: +qtyIn.value }]); });
  paint();
});
getCart().then(render).catch(() => {});
void EMPTY_BAY;
