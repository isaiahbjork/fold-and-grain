// Shop: type tabs plus room, finish and price filters and a sort. State mirrors into the URL (?type=&room=&finish=).
export function initShop() {
  const root = document.querySelector('[data-shop]');
  const grid = root.querySelector('[data-shop-grid]');
  const cards = [...grid.querySelectorAll('.card')];
  const tabs = [...root.querySelectorAll('[data-type-filter]')];
  const f = { room: root.querySelector('[data-f-room]'), finish: root.querySelector('[data-f-finish]'), price: root.querySelector('[data-f-price]'), sort: root.querySelector('[data-f-sort]') };
  const out = root.querySelector('[data-shop-count]'); const empty = root.querySelector('[data-shop-empty]'); const tile = root.querySelector('[data-shop-room]');
  const q = new URLSearchParams(location.search);
  let type = q.get('type') || 'all';
  for (const k of ['room', 'finish', 'price', 'sort']) if (q.get(k) && [...f[k].options].some((o) => o.value === q.get(k))) f[k].value = q.get(k);
  const apply = () => {
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.typeFilter === type)));
    const [lo, hi] = f.price.value === 'all' ? [0, Infinity] : f.price.value.split('-').map(Number);
    let n = 0;
    cards.forEach((c) => {
      const on = (type === 'all' || c.dataset.type === type) && (f.room.value === 'all' || c.dataset.roomTags.split(' ').includes(f.room.value))
        && (f.finish.value === 'all' || c.dataset.finish.split(' ').includes(f.finish.value)) && +c.dataset.price >= lo && +c.dataset.price < hi;
      c.hidden = !on; n += on;
      // show each card in the finish being filtered for, when it has that photograph
      if (on && f.finish.value !== 'all') c.querySelector(`[data-card-img$="-${f.finish.value}"]`)?.click();
    });
    const key = f.sort.value;
    [...cards].sort((a, b) => key === 'low' ? a.dataset.price - b.dataset.price : key === 'high' ? b.dataset.price - a.dataset.price : a.dataset.order - b.dataset.order).forEach((c) => grid.insertBefore(c, tile));
    const all = type === 'all' && f.room.value === 'all' && f.finish.value === 'all' && f.price.value === 'all';
    tile.hidden = !all;
    out.textContent = `${n} piece${n === 1 ? '' : 's'}`; empty.hidden = n > 0;
    const p = new URLSearchParams(); if (type !== 'all') p.set('type', type); if (f.room.value !== 'all') p.set('room', f.room.value); if (f.finish.value !== 'all') p.set('finish', f.finish.value); if (f.price.value !== 'all') p.set('price', f.price.value); if (f.sort.value !== 'featured') p.set('sort', f.sort.value);
    history.replaceState(null, '', p.size ? `?${p}` : location.pathname);
  };
  tabs.forEach((t) => t.addEventListener('click', () => { type = t.dataset.typeFilter; apply(); }));
  Object.values(f).forEach((el) => el.addEventListener('change', apply));
  root.querySelector('[data-shop-reset]').addEventListener('click', () => { type = 'all'; Object.values(f).forEach((el) => { el.selectedIndex = 0; }); apply(); });
  apply();
}
