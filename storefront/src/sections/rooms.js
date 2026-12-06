// Shop-the-room lookbook: scroll-snap track, room buttons, hotspots that open a mini product card.
export function initRooms() {
  document.querySelectorAll('[data-rooms]').forEach((root) => {
    const track = root.querySelector('[data-rooms-track]');
    let open = null;
    const close = () => { if (!open) return; open.btn.setAttribute('aria-expanded', 'false'); open.card.hidden = true; open = null; };
    if (track) slider(root, track, close);
    hotspots(root, () => open, (o) => { open = o; }, close);
    document.addEventListener('click', (e) => { if (open && !open.card.contains(e.target)) close(); });
  });
}
// the home lookbook is a scroll-snap slider; the Rooms page shows each room as a spread with the same hotspots
function slider(root, track, close) {
    const rooms = [...track.children];
    const btns = [...root.querySelectorAll('[data-room-go]')];
    const go = (i) => { close(); track.scrollTo({ left: rooms[i].offsetLeft - track.offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); btns.forEach((b, j) => b.setAttribute('aria-current', String(i === j))); };
    btns.forEach((b, i) => b.addEventListener('click', () => go(i)));
    track.addEventListener('scroll', () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      btns.forEach((b, j) => b.setAttribute('aria-current', String(i === j)));
    }, { passive: true });
    track.addEventListener('keydown', (e) => {
      const i = btns.findIndex((b) => b.getAttribute('aria-current') === 'true');
      if (e.key === 'ArrowRight' && i < rooms.length - 1) { e.preventDefault(); go(i + 1); }
      if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); go(i - 1); }
    });
}
function hotspots(root, getOpen, setOpen, close) {
    root.querySelectorAll('[data-hot]').forEach((btn) => {
      const card = document.getElementById(btn.getAttribute('aria-controls'));
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (getOpen()?.btn === btn) return close();
        close();
        const x = +btn.dataset.x, y = +btn.dataset.y;
        card.style.left = x > 60 ? `calc(${x}% - 290px)` : `calc(${x}% + 26px)`;
        card.style.top = y > 55 ? `calc(${y}% - 130px)` : `calc(${y}% - 20px)`;
        card.hidden = false; btn.setAttribute('aria-expanded', 'true'); setOpen({ btn, card });
        card.querySelector('a, button')?.focus({ preventScroll: true });
      });
      card.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); btn.focus(); } });
    });
}
