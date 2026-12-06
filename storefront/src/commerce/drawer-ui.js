// Cart drawer pieces shared by the static storefront and the Shopify theme. Each returns an HTML string.
// `fmt` formats dollars; product-like objects are { handle, title, price, image (ready URL), id? }.
import { icon } from '../lib/svg.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** One quiet bar. With a single reward it is a sentence and a line; with more, pins and a small legend. */
export function tiersHTML(ts, fmt, giftImg) {
  if (!ts.tiers.length) return '';
  if (ts.tiers.length === 1) {
    const t = ts.tiers[0];
    const head = ts.next ? `<b class="num">${fmt(ts.gap)}</b> away from ${esc(t.short.toLowerCase())} delivery.` : `${icon('check')} ${esc(t.label.replace(/, free$/i, ''))} is free on this order.`;
    return `<div class="tiers tiers--one${ts.next ? '' : ' is-done'}"><p class="tiers__head" data-tiers-head>${head}</p><div class="tiers__track" role="progressbar" aria-label="Progress to free white-glove delivery" aria-valuemin="0" aria-valuemax="${t.at}" aria-valuenow="${Math.round(Math.min(t.at, t.at * ts.pct / 100))}"><i style="width:${ts.pct}%"></i></div></div>`;
  }
  const head = ts.next
    ? `Add <b class="num">${fmt(ts.gap)}</b> for ${ts.next.kind === 'gift' ? 'a free ' + esc(ts.next.label.replace(/, free$/i, '')) : esc(ts.next.short.toLowerCase())}.`
    : '<b>Every reward unlocked.</b>';
  return `<div class="tiers">
<p class="tiers__head" data-tiers-head>${head}</p>
<div class="tiers__track" role="progressbar" aria-label="Progress to order rewards" aria-valuemin="0" aria-valuemax="${ts.max}" aria-valuenow="${Math.round(Math.min(ts.max, ts.max * ts.pct / 100))}" aria-valuetext="${ts.reached.length} of ${ts.tiers.length} rewards unlocked"><i style="width:${ts.pct}%"></i>${ts.tiers.map((t) => `<span class="tiers__pin${ts.reached.includes(t) ? ' is-on' : ''}" style="left:${(t.at / ts.max) * 100}%"></span>`).join('')}</div>
<ol class="tiers__list">${ts.tiers.map((t) => {
    const on = ts.reached.includes(t);
    const art = t.kind === 'gift' && giftImg ? `<img src="${giftImg}" alt="" width="32" height="32" loading="lazy">` : `<span class="tiers__ic">${icon(t.kind === 'ship' ? 'van' : 'glove')}</span>`;
    return `<li class="${on ? 'is-on' : ''}">${art}<span><b>${esc(t.short)}</b><small class="num">${on ? `${icon('check')} unlocked` : `over ${fmt(t.at)}`}</small></span></li>`;
  }).join('')}</ol></div>`;
}

export function gapHTML(picks, ts, fmt) {
  if (!picks.length || !ts.next) return '';
  return `<div class="upsell"><h3>Closes the gap</h3><ul>${picks.map((p) => `<li><img src="${p.image}" alt="" width="56" height="56" loading="lazy"><span>${esc(p.title)}<br><span class="muted num">${fmt(p.price)}</span></span><button class="btn btn--ghost btn--sm" type="button" data-up="${p.key}" aria-label="Add ${esc(p.title)}, ${fmt(p.price)}">Add</button></li>`).join('')}</ul></div>`;
}

export function roomHTML(picks, fmt) {
  if (!picks.length) return '';
  return `<div class="upsell"><h3>Goes with it</h3><ul>${picks.map((p) => `<li><img src="${p.image}" alt="" width="56" height="56" loading="lazy"><span>${esc(p.title)}<br><span class="muted num">${fmt(p.price)}</span></span><button class="btn btn--ghost btn--sm" type="button" data-up="${p.key}" aria-label="Add ${esc(p.title)}">Add</button></li>`).join('')}</ul></div>`;
}

const POST_COPY = {
  assembly: (p, free) => ({ eyebrow: 'Rather not lift a finger?', text: `${esc(p.title)}: the crew stays on, builds it, levels it and fixes tall shelves to the wall.`, cta: free ? 'Add assembly, on us' : `Add for ${p.priceText}` }),
  care: (p) => ({ eyebrow: 'Keeps the oak looking new', text: `${esc(p.title)}: a year of the same hardwax oil we finish with, a cotton cloth and a fine pad.`, cta: `Add for ${p.priceText}` }),
};
/** Shown once, right after an add to cart. Never blocks checkout; "No thanks" or Esc dismisses it. */
export function postAddHTML(offer, p, fmt) {
  if (!offer || !p) return '';
  const c = POST_COPY[offer.kind]({ ...p, priceText: fmt(p.price) }, offer.free);
  return `<div class="post-add" role="group" aria-labelledby="post-add-t" data-post-add>
<img src="${p.image}" alt="" width="72" height="72" loading="lazy">
<div><p class="post-add__eyebrow" id="post-add-t">${c.eyebrow}</p><p class="post-add__text">${c.text}</p>
<div class="post-add__btns"><button class="btn btn--sm" type="button" data-up="${p.key}" data-post-accept>${c.cta}</button><button class="link" type="button" data-post-dismiss>No thanks</button></div></div></div>`;
}

/** After removing the shelf: start smaller. After removing other furniture: samples first. */
export function downsellHTML(ds, d, fmt) {
  if (!ds || !d) return '';
  const body = ds.kind === 'shelf'
    ? `<p><b>Start smaller?</b> ${esc(d.smallTitle)} is ${fmt(d.smallPrice)}. Every bay you add later fits the first one.</p><div class="downsell__btns"><button class="btn btn--sm btn--ghost" type="button" data-down-small>Add 2 bays for ${fmt(d.smallPrice)}</button><button class="link" type="button" data-down-samples>or free samples first</button></div>`
    : '<p><b>Not sure yet?</b> Live with the wood first: three 10 × 10 cm samples, mailed free.</p><div class="downsell__btns"><button class="btn btn--sm btn--ghost" type="button" data-down-samples>Send 3 free samples</button></div>';
  return `<div class="downsell" data-downsell>${body}<button class="icon-btn downsell__x" type="button" data-down-dismiss aria-label="Dismiss suggestion">${icon('close')}</button></div>`;
}

/** The first-order code, as a plain sentence. No countdown: the footer promises "never a countdown sale". */
export function offerHTML(offer) {
  if (!offer?.on || !offer.code) return '';
  return `<p class="offer" data-offer>First order? <span class="code">${esc(offer.code)}</span> takes ${offer.pct || 10}% off at checkout.</p>`;
}

/** Express checkout row + accepted payments. On Shopify the theme renders the real buttons and icons in Liquid. */
export function expressHTML() {
  return `<div class="express" aria-label="Express checkout"><button type="button" class="express__btn" data-express>Shop Pay</button><button type="button" class="express__btn" data-express>Apple Pay</button><button type="button" class="express__btn" data-express>Google Pay</button></div>
${payIconsHTML()}`;
}
export const installmentsHTML = (fmt, total) => `<p class="small muted pay-line">Or 4 interest-free payments of <b class="num">${fmt(Math.round((total / 4) * 100) / 100)}</b> with Shop Pay Installments.</p>`;
export const payIconsHTML = () => `<ul class="pay-icons" aria-label="We accept">${['Visa', 'Mastercard', 'Amex', 'Apple Pay', 'Shop Pay'].map((n) => `<li>${n}</li>`).join('')}</ul>`;
