// Recently viewed: the last few product pages, stored on this device only. Shared by the static storefront and the theme.
const KEY = 'fg-recent-v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
export function remember(p) {
  if (!p?.handle) return;
  const list = [p, ...read().filter((x) => x.handle !== p.handle)].slice(0, 8);
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ }
}
export function renderRecent(root, current) {
  if (!root) return;
  const list = read().filter((x) => x.handle !== current).slice(0, 4);
  if (!list.length) { root.hidden = true; return; }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  root.querySelector('[data-recent-list]').innerHTML = list.map((p) => `<li><a href="${esc(p.url)}"><img src="${esc(p.image)}" alt="" width="120" height="120" loading="lazy"><span>${esc(p.title)}</span><span class="muted num">${esc(p.price)}</span></a></li>`).join('');
  root.hidden = false;
}
