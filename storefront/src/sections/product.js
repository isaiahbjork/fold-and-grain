import { byHandle, addLine } from '../cart.js';
import { delivery, fmtDay, fmtCountdown, money, FINISHES, cutoffText } from '../lib/shelf.js';
// Generic product form: options -> variant, quantity stepper, delivery date, low stock, sticky add to cart.
const LOW_STOCK = 5;
export function initProduct() {
  const root = document.querySelector('[data-product]');
  const p = byHandle[root.dataset.product];
  const form = root.querySelector('[data-product-form]');
  const out = form.querySelector('[data-qty] output');
  let qty = 1;
  const variant = () => {
    const vals = [...form.querySelectorAll('fieldset')].map((f) => f.querySelector('input:checked').value);
    return p.variants.edges.map((e) => e.node).find((v) => vals.every((x, i) => v.selectedOptions[i].value === x));
  };
  const paint = () => {
    const v = variant();
    const fk = Object.entries(FINISHES).find(([, f]) => v.title.includes(f.label))?.[0] || 'natural';
    const d = delivery({ finish: fk });
    const lead = FINISHES[fk].lead;
    form.querySelector('.price-big').textContent = money(+v.price.amount * qty);
    form.querySelector('[data-stock] strong').textContent = p.handle === 'textile-cushion' ? 'In stock, posted in 1 to 2 days.' : lead <= 3 ? 'In stock, ships in 3 days.' : `Finished to order, ships in ${lead} business days.`;
    form.querySelector('[data-stock]').classList.toggle('is-made', lead > 3);
    form.querySelector('[data-eta]').textContent = `Arrives by ${fmtDay(d.arrives, { weekday: 'long', month: 'long', day: 'numeric' })}.`;
    const soft = p.handle === 'textile-cushion'; // posted, not made in the workshop
    form.querySelector('[data-cutoff]').innerHTML = d.secsLeft != null ? `Order in <b>${fmtCountdown(d.secsLeft)}</b> ${soft ? 'and it ships today' : "to ship from today's batch"}.` : soft ? `Orders placed now are mailed <b>${fmtDay(d.start, { weekday: 'long' })}</b>.` : `Orders placed now start <b>${fmtDay(d.start, { weekday: 'long' })}</b>. Daily cut-off ${cutoffText()}.`;
    out.textContent = qty;
    form.querySelector('[data-four]').textContent = money(Math.round(+v.price.amount * qty * 25) / 100);
    const eta = form.querySelector('[data-risk-eta]'); if (eta) eta.textContent = `Arrives by ${fmtDay(d.arrives)}`;
    // real scarcity only: tracked stock under the threshold
    const low = form.querySelector('[data-low-stock]');
    const n = v.quantityAvailable;
    low.hidden = !(n != null && n > 0 && n <= LOW_STOCK && lead <= 3); // never next to "finished to order"
    if (!low.hidden) low.textContent = `Only ${n} left in ${v.title.toLowerCase()}.`;
    const sp = document.querySelector('[data-sticky-pdp] [data-sticky-price]'); if (sp) sp.textContent = money(+v.price.amount * qty);
    form.querySelector('[data-step="-1"]').disabled = qty <= 1;
  };
  // gallery: the variant's photo (slide 0), rooms, details, 3D and the drawing; thumbnails, arrows, swipe, keys
  const media = document.querySelector('[data-media]');
  const keys = (v) => ({ finish: Object.entries(FINISHES).find(([, f]) => v.title.includes(f.label))?.[0] || 'natural', fabric: ['oat', 'rust', 'fern'].find((k) => v.title.toLowerCase().includes(k)) });
  let stage3d = null, loading3d = null, at = 0;
  const slides = media ? [...media.querySelectorAll('[data-slide]')] : [];
  const thumbs = media ? [...media.querySelectorAll('[data-go]')] : [];
  const go = async (i, { focusThumb = false } = {}) => {
    if (!slides.length) return;
    at = (i + slides.length) % slides.length;
    slides.forEach((sl, j) => { sl.classList.toggle('is-on', j === at); sl.setAttribute('aria-hidden', String(j !== at)); });
    thumbs.forEach((t, j) => t.setAttribute('aria-pressed', String(j === at)));
    if (focusThumb) thumbs[at].focus();
    thumbs[at].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const sl = slides[at];
    sl.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
    media.querySelector('[data-gal-n]').textContent = at + 1;
    media.querySelector('[data-media-cap]').textContent = sl.dataset.kind === 'photo' ? (variant().image?.altText || p.title) : sl.dataset.cap;
    if (sl.dataset.kind === '3d' && !stage3d) {
      const host = sl.querySelector('[data-3d-host]');
      loading3d ||= import('../product/viewer3d.js').then((m) => m.createProductStage(host, p.handle, keys(variant()), { texURL: (f) => (window.FG?.assetBase ? `${window.FG.assetBase}oak-${f}.jpg` : `${import.meta.env.BASE_URL}textures/oak-${f}.jpg`), reduced: matchMedia('(prefers-reduced-motion: reduce)').matches }));
      stage3d = await loading3d; stage3d?.set(keys(variant()));
    }
  };
  media?.addEventListener('click', (e) => {
    const t = e.target.closest('[data-go]'); if (t) go(+t.dataset.go);
    const st = e.target.closest('[data-gal-step]'); if (st) go(at + +st.dataset.galStep);
  });
  media?.querySelector('[data-gallery] .pgal__thumbs, .pgal__thumbs')?.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); go(at + d, { focusThumb: true });
  });
  // swipe between pictures on touch (not on the 3D slide, where a drag turns the model)
  const main = media?.querySelector('.pgal__main'); let sx = null, sy = 0;
  main?.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' || slides[at]?.dataset.kind === '3d') return; sx = e.clientX; sy = e.clientY; });
  main?.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) go(at + (dx < 0 ? 1 : -1)); });
  const showMedia = (jump = false) => {
    if (!media) return; const v = variant(); const url = v.image?.url;
    if (url) media.querySelectorAll('[data-ph]').forEach((ph) => {
      const on = ph.dataset.ph === url; if (on) ph.classList.add('is-warm'); ph.classList.toggle('is-on', on); ph.setAttribute('aria-hidden', String(!on));
      const img = ph.querySelector('img'); if (on) { img.loading = 'eager'; img.alt = v.image.altText; }
      else img.alt = '';
    });
    // the first thumbnail (and the 3D one) follow the chosen variant
    if (url) media.querySelectorAll('[data-thumb-photo] img, .pgal__thumb:has(.pgal__t3d) img').forEach((img) => { const n = url.replace('img/', ''); img.src = `img/${n}-600.webp`; img.srcset = ''; img.closest('picture')?.querySelector('source')?.remove(); });
    if (jump && slides[at]?.dataset.kind !== 'photo' && slides[at]?.dataset.kind !== '3d') go(0);
    else if (slides[at]?.dataset.kind === 'photo') media.querySelector('[data-media-cap]').textContent = v.image?.altText || p.title;
    stage3d?.set(keys(v));
  };
  // warm the other photos once the visitor shows intent, so a swatch click swaps instantly
  const warm = () => media?.querySelectorAll('[data-ph]').forEach((ph) => ph.classList.add('is-warm'));
  form.addEventListener('pointerover', warm, { once: true });
  form.addEventListener('focusin', warm, { once: true });
  form.addEventListener('change', () => { paint(); showMedia(true); });
  form.querySelector('[data-qty]').addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (!b) return; qty = Math.max(1, Math.min(9, qty + +b.dataset.step)); paint(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const v = variant();
    const fk = Object.entries(FINISHES).find(([, f]) => v.title.includes(f.label))?.[0];
    addLine({ key: v.id, handle: p.handle, variantId: v.id, title: p.title, variant: v.title, price: +v.price.amount, qty, image: v.image?.url || p.images.edges[0].node.url, finishKey: fk });
  });
  paint(); showMedia(); setInterval(paint, 60000);
  // sticky add to cart on small screens once the buy row scrolls away
  const sticky = document.querySelector('[data-sticky-pdp]');
  if (sticky) {
    const btn = sticky.querySelector('[data-sticky-add]');
    btn.addEventListener('click', () => form.requestSubmit());
    // scroll position, not IntersectionObserver: a jump past the row (anchor link, restore) never "intersects"
    const row = form.querySelector('[data-atc-row]'); let raf = 0;
    const check = () => { raf = 0; const on = row.getBoundingClientRect().bottom < 0; if (on === sticky.classList.contains('is-on')) return; sticky.classList.toggle('is-on', on); sticky.setAttribute('aria-hidden', String(!on)); btn.tabIndex = on ? 0 : -1; };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(check); }, { passive: true }); check();
  }
}
