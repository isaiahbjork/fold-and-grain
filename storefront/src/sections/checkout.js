import { cartState, cartTotals, offerState, setCart, clearCart } from '../cart.js';
import { delivery, fmtDay, money, FINISHES } from '../lib/shelf.js';
// Checkout in three steps on one page: delivery details, payment, confirmation. The summary uses the cart's own
// totals (cartTotals), so the drawer and checkout always show the same numbers.
// state sales tax (base state rate; local add-ons are settled by Shopify Tax on the live store)
const TAX = { AL: 4, AZ: 5.6, AR: 6.5, CA: 7.25, CO: 2.9, CT: 6.35, DC: 6, FL: 6, GA: 4, HI: 4, ID: 6, IL: 6.25, IN: 7, IA: 6, KS: 6.5, KY: 6, LA: 4.45, ME: 5.5, MD: 6, MA: 6.25, MI: 6, MN: 6.875, MS: 7, MO: 4.225, NE: 5.5, NV: 6.85, NJ: 6.625, NM: 4.875, NY: 4, NC: 4.75, ND: 5, OH: 5.75, OK: 4.5, PA: 6, RI: 7, SC: 6, SD: 4.2, TN: 7, TX: 6.25, UT: 6.1, VT: 6, VA: 5.3, WA: 6.5, WV: 6, WI: 5, WY: 4 };
const thumb = (url) => (url.startsWith('data:') ? url : `${url}-600.webp`);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function initCheckout() {
  const root = document.querySelector('[data-co]');
  const st = cartState();
  const T = cartTotals();
  const off = offerState();
  const furniture = st.lines.filter((l) => l.price > 0);
  const slowest = furniture.reduce((m, l) => Math.max(m, FINISHES[l.config?.finish || l.finishKey || 'natural'].lead), 3);
  const fk = Object.entries(FINISHES).find(([, f]) => f.lead === slowest)[0];
  const d = delivery({ finish: fk });
  const opts = [
    ['wg', 'White-glove', 'Two people, the room of your choice, packaging taken away', T.wgFee ? money(T.wgFee) : 'Free'],
    ['curb', 'Curbside', 'Boxes left at your front door, each under 25 kg', 'Free'],
  ];
  const first = T.whiteGlove || !st.lines.length ? 'wg' : 'curb';
  const box = root.querySelector('[data-ship-options]');
  box.innerHTML = furniture.length ? opts.map(([v, t, s, c]) => `<label class="ship-opt"><input type="radio" name="ship" value="${v}" ${v === first ? 'checked' : ''} required><span><b>${t}</b> · arrives ${fmtDay(d.arrives, { weekday: 'long', month: 'short', day: 'numeric' })}<br><span class="small muted">${s}</span></span><span class="num">${c}</span></label>`).join('')
    : `<label class="ship-opt"><input type="radio" name="ship" value="post" checked required><span><b>Mailed free</b> · arrives in about 3 business days<br><span class="small muted">Samples come in a flat envelope that fits a mailbox</span></span><span class="num">Free</span></label>`;
  const sum = root.querySelector('[data-checkout-summary]');
  const fee = () => (root.querySelector('input[name="ship"]:checked')?.value === 'wg' ? T.wgFee : 0);
  let state = '';
  const taxable = () => T.subtotal - T.discount + fee();
  const tax = () => (state && TAX[state] ? Math.round(taxable() * TAX[state]) / 100 : 0);
  const total = () => taxable() + tax();
  const shipName = () => ({ wg: 'White-glove', curb: 'Curbside', post: 'Posted' }[root.querySelector('input[name="ship"]:checked')?.value] || '');
  const propsText = (l) => (l.props ? Object.entries(l.props).filter(([k]) => !k.startsWith('_')).map(([k, v]) => `${k}: ${k === 'Delivery' && shipName() ? shipName() : v}`).join(' · ') : l.variant || '');
  const paintSum = () => {
    if (!st.lines.length) { sum.innerHTML = `<h2 class="h4">Your cart is empty</h2><p class="small muted" style="margin:0">Add something first: <a class="link" href="module-shelf.html">build a shelf</a> or <a class="link" href="shop.html">shop the range</a>.</p>`; return; }
    sum.innerHTML = `<button type="button" class="co-sum__toggle" aria-expanded="false" data-sum-toggle><span>Order summary</span><b class="num">${money(total())}</b></button>
<div class="co-sum__body"><h2 class="h4 co-sum__h">Order summary</h2>
<ul class="co-lines">${st.lines.map((l) => `<li><span class="co-lines__img"><img src="${thumb(l.image)}" alt="" width="56" height="56">${l.qty > 1 ? `<i class="num">${l.qty}</i>` : ''}</span><span>${l.title}<br><span class="small muted">${propsText(l)}</span></span><span class="num">${!l.price ? 'Free' : T.unitOf(l) === l.price ? money(l.price * l.qty) : l.gift ? 'Gift' : 'Included'}</span></li>`).join('')}</ul>
<dl class="sums"><div><dt>Subtotal</dt><dd class="num">${money(T.subtotal)}</dd></div>${T.discount ? `<div><dt>First order (${off.code}, ${off.pct}%)</dt><dd class="num">−${money(T.discount)}</dd></div>` : ''}<div><dt>Delivery</dt><dd class="num">${fee() ? money(fee()) : 'Free'}</dd></div><div><dt>${state ? `Sales tax (${state}${TAX[state] ? `, ${TAX[state]}%` : ''})` : 'Sales tax'}</dt><dd class="${state ? 'num' : 'small muted'}">${state ? (tax() ? money(tax()) : 'None') : 'After your address'}</dd></div><div class="sums__total"><dt>Total</dt><dd class="num">${money(total())}</dd></div></dl>
<p class="small muted" style="margin:0">100-night trial, free collection. 10-year guarantee.</p></div>`;
  };
  box.addEventListener('change', paintSum);
  sum.addEventListener('click', (e) => { const t = e.target.closest('[data-sum-toggle]'); if (!t) return; const open = t.getAttribute('aria-expanded') !== 'true'; t.setAttribute('aria-expanded', String(open)); sum.classList.toggle('is-open', open); });
  paintSum();
  // gift note lives here now (not in the cart drawer)
  const gift = root.querySelector('[data-co-gift]'), giftBox = root.querySelector('[data-co-gift-box]'), note = root.querySelector('[data-co-note]'), hide = root.querySelector('[data-co-hide]');
  gift.checked = !!(st.gift && st.note); giftBox.hidden = !gift.checked; note.value = st.note || ''; hide.checked = !!st.hidePrices;
  gift.addEventListener('change', () => { giftBox.hidden = !gift.checked; setCart({ gift: gift.checked }); if (gift.checked) note.focus(); });
  note.addEventListener('input', () => setCart({ note: note.value }));
  hide.addEventListener('change', () => setCart({ hidePrices: hide.checked }));

  const steps = [...root.querySelectorAll('[data-step]')], marks = [...root.querySelectorAll('[data-step-i]')];
  const show = (n) => {
    steps.forEach((s) => { s.hidden = +s.dataset.step !== n; });
    marks.forEach((m) => { const i = +m.dataset.stepI; m.toggleAttribute('aria-current', i === n); if (i === n) m.setAttribute('aria-current', 'step'); m.classList.toggle('is-done', i < n); });
    window.scrollTo({ top: 0, behavior: 'instant' });
    root.querySelector(`[data-step="${n}"] [data-step-h]`)?.focus({ preventScroll: true });
    root.classList.toggle('is-done', n === 3);
  };
  const v = (id) => root.querySelector(`#${id}`)?.value.trim() || '';
  root.querySelector('#c-state')?.addEventListener('change', (e) => { state = e.target.value; paintSum(); });
  let details = null;
  // the shared form validator (forms.js) marks errors; it dispatches fg:valid when the form passes
  root.querySelector('[data-checkout]').addEventListener('fg:valid', () => {
    if (!st.lines.length) return;
    state = v('c-state'); paintSum();
    details = { name: `${v('c-first')} ${v('c-last')}`, first: v('c-first'), email: v('c-email'), addr: [v('c-addr'), v('c-addr2'), `${v('c-city')}, ${v('c-state')} ${v('c-zip')}`].filter(Boolean).join(', '), ship: root.querySelector('input[name="ship"]:checked')?.value };
    root.querySelector('[data-co-review]').innerHTML = `<dl class="sums co-review__dl"><div><dt>Contact</dt><dd>${esc(details.email)}</dd></div><div><dt>Deliver to</dt><dd>${esc(details.name)}, ${esc(details.addr)}</dd></div><div><dt>Method</dt><dd>${{ wg: 'White-glove', curb: 'Curbside', post: 'Posted' }[details.ship]}, arrives ${fmtDay(d.arrives, { weekday: 'long', month: 'short', day: 'numeric' })}</dd></div></dl>`;
    root.querySelector('[data-co-four]').textContent = `4 payments of ${money(Math.round(total() * 25) / 100)}, 0% APR`;
    root.querySelector('[data-co-place]').textContent = `Place order · ${money(total())}`;
    show(2);
  });
  root.querySelector('[data-co-back]').addEventListener('click', () => show(1));
  root.querySelectorAll('[data-express-pay]').forEach((b) => b.addEventListener('click', () => {
    const r = root.querySelector('[data-checkout] [data-form-result]');
    r.innerHTML = `<p class="notice">${b.dataset.expressPay} fills in your address and pays in one step on the live store. Here, fill in the form below and continue.</p>`;
  }));
  root.querySelector('[data-co-place]').addEventListener('click', () => {
    const n = `FG-${String(10400 + Math.floor((Date.now() / 1000) % 9000)).padStart(5, '0')}`;
    const ships = fmtDay(d.ships, { weekday: 'long', month: 'short', day: 'numeric' }), arrives = fmtDay(d.arrives, { weekday: 'long', month: 'long', day: 'numeric' });
    root.querySelector('[data-co-thanks]').textContent = `Thank you, ${details.first}. Order ${n} is in.`;
    root.querySelector('[data-co-done-lede]').textContent = `Everything arrives by ${arrives}. The confirmation goes to ${details.email}.`;
    root.querySelector('[data-co-timeline]').innerHTML = [
      ['Today', 'Your order is booked into the workshop queue.'],
      [fmtDay(d.start, { weekday: 'long', month: 'short', day: 'numeric' }), furniture.length ? 'Cut, oiled and packed in Grand Rapids. You can still change the finish or cancel until it ships.' : 'Your samples are cut and posted.'],
      [ships, 'It leaves the workshop. We email the tracking link.'],
      [arrives, details.ship === 'wg' ? 'The white-glove crew texts a 2-hour window that morning, carries it in and takes the boxes.' : 'Delivered to your door.'],
    ].map(([t, x], i) => `<li${i === 0 ? ' class="is-on"' : ''}><b>${t}</b><span>${x}</span></li>`).join('');
    sum.querySelector('[data-sum-toggle]')?.remove();
    clearCart();
    show(3);
  });
}
