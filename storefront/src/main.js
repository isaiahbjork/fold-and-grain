import './styles/main.css';
import { initCart, addLine, addSamples, isCartOpen, cartState } from './cart.js';
import { initExitOffer } from './commerce/exit.js';
import { remember, renderRecent } from './commerce/recent.js';
import { initForms } from './forms.js';
import { lockScroll, unlockScroll } from './lib/lock.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const page = document.body.dataset.page;

// header shadow once scrolled
const header = document.querySelector('[data-header]');
const onScroll = () => header?.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// mobile menu with focus return and Escape
const menu = document.getElementById('mobile-nav');
const menuBtn = document.querySelector('[data-menu-open]');
function setMenu(open) {
  if (open === menu.classList.contains('is-open')) return;
  if (open) { menu.hidden = false; lockScroll(); } else unlockScroll();
  requestAnimationFrame(() => menu.classList.toggle('is-open', open));
  menuBtn.setAttribute('aria-expanded', String(open));
  if (open) menu.querySelector('a, button')?.focus();
  else { menuBtn.focus({ preventScroll: true }); setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 450); }
}
menuBtn?.addEventListener('click', () => setMenu(true));
menu?.querySelector('[data-menu-close]')?.addEventListener('click', () => setMenu(false));
menu?.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

initCart();

// samples-first links (PDP fallback) and the exit-intent offer
document.addEventListener('click', (e) => { if (e.target.closest('[data-samples-first]')) addSamples(); });
initExitOffer({
  dialog: document.querySelector('[data-exit]'),
  eligible: () => (['pdp', 'pdp-shelf', 'checkout'].includes(page) || isCartOpen()) && !cartState().lines.some((l) => l.handle === 'sample-set'),
  onAccept: () => addSamples(),
});
// recently viewed: remember this product, show the others
const self = document.querySelector('[data-recent-self]');
if (self) { const me = JSON.parse(self.textContent); renderRecent(document.querySelector('[data-recent]'), me.handle); remember(me); }
initForms();
// product cards: a swatch swaps the card to that finish's photograph
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-card-img]'); if (!b) return;
  const card = b.closest('.card'); const n = b.dataset.cardImg;
  card.querySelectorAll('[data-card-img]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  const img = card.querySelector('.card__img img'), src = card.querySelector('.card__img source');
  if (src) src.srcset = `img/${n}-1000.avif 1000w, img/${n}-600.avif 600w`;
  if (img) { img.srcset = `img/${n}-1000.webp 1000w, img/${n}-600.webp 600w`; img.src = `img/${n}-1000.webp`; }
});
// tab rows fade at the edge only while there is more to scroll
document.querySelectorAll('.ix-tabs').forEach((el) => {
  const upd = () => { el.classList.toggle('is-scrollable', el.scrollWidth > el.clientWidth + 2); el.classList.toggle('at-end', el.scrollLeft + el.clientWidth >= el.scrollWidth - 4); };
  el.addEventListener('scroll', upd, { passive: true }); new ResizeObserver(upd).observe(el); upd();
});

// Lenis smooth scroll only where motion is welcome and on fine pointers
if (!reduced && matchMedia('(pointer: fine)').matches && (page === 'home' || page === 'pdp-shelf')) {
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  idle(async () => {
    const { default: Lenis } = await import('lenis');
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    window.__lenis = lenis;
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      const el = document.querySelector(a.getAttribute('href'));
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -80 }); history.replaceState(null, '', a.getAttribute('href')); }
    });
  });
}

// The configurator's controls load as it nears the viewport, so on the home page they stay out of first load.
const cfgEl = document.querySelector('[data-configurator]');
if (cfgEl) {
  const io = new IntersectionObserver((ents) => { if (!ents.some((e) => e.isIntersecting)) return; io.disconnect(); import('./configurator/ui.js').then((m) => { m.initConfigurators({ onAdd: ({ line }) => addLine(line) }); m.arFromLink(); }); }, { rootMargin: '900px 0px' });
  io.observe(cfgEl);
}
if (document.querySelector('[data-rooms]')) import('./sections/rooms.js').then((m) => m.initRooms());
if (document.querySelector('[data-assembly]')) import('./sections/assembly.js').then((m) => m.initAssembly(reduced));
if (document.querySelector('[data-samples]')) import('./sections/samples.js').then((m) => m.initSamples());
if (document.querySelector('[data-reviews]')) import('./sections/reviews.js').then((m) => m.initReviews());
if (document.querySelector('[data-shop]')) import('./sections/shop.js').then((m) => m.initShop());
if (document.querySelector('[data-product-form]')) import('./sections/product.js').then((m) => m.initProduct());
if (document.querySelector('[data-checkout]')) import('./sections/checkout.js').then((m) => m.initCheckout());
