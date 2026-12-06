// Exit-intent offer: desktop only (fine pointer, wide screen), once per session, on product pages and the cart.
// The dialog is a native <dialog>: Esc closes it, focus returns to where it was. No animation under reduced motion.
import { lockScroll, unlockScroll } from '../lib/lock.js';
const SEEN = 'fg-exit-seen';
export function initExitOffer({ dialog, eligible = () => true, onAccept }) {
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const desktop = matchMedia('(pointer: fine) and (min-width: 1024px)');
  if (!desktop.matches) return;
  try { if (sessionStorage.getItem(SEEN)) return; } catch { /* ignore */ }
  let armed = false;
  setTimeout(() => { armed = true; }, 6000); // never on the way in
  const onOut = (e) => {
    if (!armed || e.relatedTarget || e.clientY > 6 || !desktop.matches || !eligible()) return;
    document.removeEventListener('mouseout', onOut);
    try { sessionStorage.setItem(SEEN, '1'); } catch { /* ignore */ }
    dialog.showModal(); lockScroll();
    dialog.querySelector('[data-exit-accept]')?.focus();
  };
  document.addEventListener('mouseout', onOut);
  dialog.addEventListener('close', unlockScroll);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('[data-exit-close]')) dialog.close();
    if (e.target.closest('[data-exit-accept]')) { dialog.close(); onAccept?.(); }
  });
}
