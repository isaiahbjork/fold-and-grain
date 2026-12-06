// Page scroll lock for the cart drawer, the mobile menu and dialogs. Shared by the static site and the Shopify theme.
// - The root stops scrolling (overflow: hidden), and the scrollbar's width is kept so nothing shifts sideways.
// - Lenis (desktop smooth scroll) is stopped; scroll areas inside the overlay carry data-lenis-prevent so they still take the wheel.
// - Older iOS ignores overflow on the root for touch, so touchmove outside an allowed scroll area is cancelled.
// - The scroll position never changes, so closing returns the page exactly where it was.
let depth = 0;
let y = 0;
const ALLOW = '[data-lock-scroll], .drawer__body, .mobile-nav, dialog[open]';

function guard(e) {
  if (!depth) return;
  if (e.touches && e.touches.length > 1) return; // pinch zoom stays allowed
  if (e.target.closest?.(ALLOW)) return;
  e.preventDefault();
}

export function lockScroll() {
  if (depth++) return;
  y = window.scrollY;
  const root = document.documentElement;
  const sbw = window.innerWidth - root.clientWidth;
  root.classList.add('is-locked');
  root.style.overflow = 'hidden';
  if (sbw > 0) document.body.style.paddingRight = `${sbw}px`;
  window.__lenis?.stop();
  document.addEventListener('touchmove', guard, { passive: false });
}

export function unlockScroll() {
  if (!depth || --depth) return;
  const root = document.documentElement;
  root.classList.remove('is-locked');
  root.style.overflow = '';
  document.body.style.paddingRight = '';
  document.removeEventListener('touchmove', guard);
  if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' });
  window.__lenis?.start();
}

export const isLocked = () => depth > 0;
