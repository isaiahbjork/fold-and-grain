// Reviews page: filter by piece (also from ?product=), photos only, sort, and nine at a time.
const PAGE = 9;
export function initReviews() {
  document.querySelectorAll('[data-reviews]').forEach((root) => {
    if (!root.querySelector('[data-rf]')) return roomFilter(root); // the theme's reviews section: room tabs only
    const grid = root.querySelector('[data-review-grid]'); if (!grid) return;
    const cards = [...grid.querySelectorAll('.review')];
    const tabs = [...root.querySelectorAll('[data-rf]')];
    const photo = root.querySelector('[data-rphoto]'), sort = root.querySelector('[data-rsort]');
    const more = root.querySelector('[data-rmore]'), count = root.querySelector('[data-rcount]'), empty = root.querySelector('[data-review-empty]');
    let f = new URLSearchParams(location.search).get('product') || 'all'; if (!tabs.some((t) => t.dataset.rf === f)) f = 'all';
    let shown = PAGE;
    const paint = () => {
      tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.rf === f)));
      const key = sort.value;
      const order = [...cards].sort((a, b) => key === 'high' ? b.dataset.stars - a.dataset.stars || b.dataset.iso.localeCompare(a.dataset.iso)
        : key === 'low' ? a.dataset.stars - b.dataset.stars || b.dataset.iso.localeCompare(a.dataset.iso) : b.dataset.iso.localeCompare(a.dataset.iso));
      order.forEach((c) => grid.appendChild(c));
      const match = order.filter((c) => (f === 'all' || c.dataset.h === f) && (!photo.checked || c.hasAttribute('data-photo')));
      cards.forEach((c) => { c.hidden = true; });
      match.slice(0, shown).forEach((c) => { c.hidden = false; });
      more.hidden = match.length <= shown;
      empty.hidden = match.length > 0;
      const tab = tabs.find((t) => t.dataset.rf === f);
      count.textContent = match.length ? `Showing ${Math.min(shown, match.length)} of the ${match.length} most recent${f === 'all' ? '' : ` for the ${tab.firstChild.textContent.trim()}`}.` : '';
    };
    tabs.forEach((t) => t.addEventListener('click', () => { f = t.dataset.rf; shown = PAGE; paint(); }));
    photo.addEventListener('change', () => { shown = PAGE; paint(); });
    sort.addEventListener('change', paint);
    more.addEventListener('click', () => { const first = cards.filter((c) => !c.hidden).length; shown += PAGE; paint(); cards.filter((c) => !c.hidden)[first]?.querySelector('h3')?.setAttribute('tabindex', '-1'); cards.filter((c) => !c.hidden)[first]?.querySelector('h3')?.focus({ preventScroll: true }); });
    paint();
  });
}

function roomFilter(root) {
  const btns = [...root.querySelectorAll('[data-filter]')];
  const cards = [...root.querySelectorAll('.review[data-room]')];
  const empty = root.querySelector('[data-review-empty]');
  btns.forEach((b) => b.addEventListener('click', () => {
    btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    let n = 0;
    cards.forEach((c) => { const on = b.dataset.filter === 'all' || c.dataset.room === b.dataset.filter; c.hidden = !on; n += on; });
    if (empty) empty.hidden = n > 0;
  }));
}
