// Fold & Grain drawn assets: icon set (24px grid, 1.5 stroke, round joins), logo, iso assembly,
// click-joint detail, elevation drawing. Pure string builders: used at build time and in the browser.
import { addonCells } from './shelf.js';

export const ICONS = {
  oak: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.6"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3v4.2M17.8 8.6l-2.5 1.6"/>',
  wedge: '<path d="M3 9.5h18v5H3z"/><path d="M10.6 4h2.8l-.7 16h-1.4z"/><path d="M6 12h2M16 12h2"/>',
  moon: '<path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z"/><path d="M16 4.5v3M14.5 6h3M19.5 9.5v2M18.5 10.5h2"/>',
  van: '<path d="M2.5 6.5h11v9h-11z"/><path d="M13.5 9.5h4l3 3v3h-7"/><circle cx="6.5" cy="17" r="1.8"/><circle cx="16.5" cy="17" r="1.8"/>',
  star: '<path d="M12 3.2l2.6 5.5 6 .7-4.4 4.1 1.2 5.9L12 16.5l-5.4 2.9 1.2-5.9-4.4-4.1 6-.7z"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  menu: '<path d="M4 8h16M4 16h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  arrow: '<path d="M4 12h15M14 7l5 5-5 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  ar: '<path d="M12 3.5l7.5 4.2v8.6L12 20.5l-7.5-4.2V7.7z"/><path d="M4.5 7.7L12 12l7.5-4.3M12 12v8.5"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v4.5h-4.5"/>',
  ruler: '<path d="M3 15.5L15.5 3 21 8.5 8.5 21z"/><path d="M7 11.5l1.8 1.8M10 8.5l1.8 1.8M13 5.5l1.8 1.8"/>',
  swatch: '<path d="M4 20V6l4-2 4 16z"/><path d="M10.5 13.8l3-9.6 4.2 1.4-5 14.4"/><path d="M14.6 18.2l5.2-7.6 1.9 1.4-6 8"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12l2.3 2.3 4.2-4.6"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="M3 10h18M7 15h3"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  living: '<path d="M4 11V8.5A1.5 1.5 0 0 1 5.5 7h13A1.5 1.5 0 0 1 20 8.5V11"/><path d="M3 11.5h18v5H3zM5 16.5V19M19 16.5V19"/>',
  bedroom: '<path d="M3 18V6M3 13h18v5M21 13v-1.5A2.5 2.5 0 0 0 18.5 9H10v4"/><circle cx="6.5" cy="10.5" r="1.6"/>',
  study: '<path d="M3 13h18M5 13v7M19 13v7"/><path d="M13 13l2.5-6 3 1.4M15.5 7l-2-1.5"/><path d="M11 13H6.5v-3H11z"/>',
  entry: '<path d="M6 21V4h12v17M3 21h18"/><circle cx="14.5" cy="12.5" r=".6" fill="currentColor"/>',
  glove: '<path d="M7 21v-5L4.5 12.5a1.4 1.4 0 0 1 2.2-1.7L8 12.3V5.5a1.3 1.3 0 0 1 2.6 0V11V4.3a1.3 1.3 0 0 1 2.6 0V11V5.3a1.3 1.3 0 0 1 2.6 0V12V7.8a1.3 1.3 0 0 1 2.6 0V15c0 3.2-2 6-5 6z"/>',
};

export const icon = (name, cls = 'icon', label = '') =>
  `<svg class="${cls}" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} focusable="false">${ICONS[name]}</svg>`;

export const starRow = (n = 5, label) =>
  `<span class="stars" role="img" aria-label="${label || `${n} out of 5 stars`}">${Array.from({ length: 5 }, (_, i) => `<svg viewBox="0 0 24 24" aria-hidden="true" style="opacity:${i < Math.round(n) ? 1 : 0.25}"><path d="${'M12 3.2l2.6 5.5 6 .7-4.4 4.1 1.2 5.9L12 16.5l-5.4 2.9 1.2-5.9-4.4-4.1 6-.7z'}"/></svg>`).join('')}</span>`;

/** The folded-plane mark: a sheet folded along its diagonal, oak face over walnut face. */
export const LOGO_MARK = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M3 5h26L3 27z" fill="#C89B6D"/><path d="M29 5v22H9.5z" fill="#5B3A29"/><path d="M29 5L3 27" stroke="#F5F1EA" stroke-width="1.2"/></svg>`;
export const logo = (href = './') => `<a class="logo" href="${href}">${LOGO_MARK}<span>Fold<span class="amp">&amp;</span>Grain</span><span class="visually-hidden">, home</span></a>`;

// ---- isometric exploded assembly ----------------------------------------------------------
const C = Math.cos(Math.PI / 6), S = Math.sin(Math.PI / 6);
const K = 2.6; // px per cm
const prj = (x, y, z) => [(x - y) * C * K, ((x + y) * S - z) * K];
const pt = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

function isoBox([x0, y0, z0], [w, d, h], fills) {
  const x1 = x0 + w, y1 = y0 + d, z1 = z0 + h;
  const top = [prj(x0, y0, z1), prj(x1, y0, z1), prj(x1, y1, z1), prj(x0, y1, z1)];
  const front = [prj(x0, y1, z0), prj(x1, y1, z0), prj(x1, y1, z1), prj(x0, y1, z1)];
  const right = [prj(x1, y0, z0), prj(x1, y1, z0), prj(x1, y1, z1), prj(x1, y0, z1)];
  const poly = (ps, f) => `<polygon points="${ps.map(pt).join(' ')}" fill="${f}"/>`;
  return poly(right, fills[2]) + poly(front, fills[1]) + poly(top, fills[0]);
}

/**
 * Module of 1 bay x 4 levels. Every part is drawn assembled; data-dx/dy holds its exploded screen offset,
 * so the scroll story only animates transforms.
 */
export function isoAssembly() {
  const T = 2.2, W = 60, D = 34, P = 38, LIFT = 6, H = LIFT + 3 * P + T;
  const OAK = ['#E6C9A4', '#C89B6D', '#A77A4E'];
  const OAK2 = ['#DDBB92', '#BC8E61', '#9A6F45'];
  const WEDGE = ['#7A5135', '#5B3A29', '#47291b'];
  const parts = [];
  const off = (dx, dy, dz) => prj(dx, dy, dz).map((v, i) => v - prj(0, 0, 0)[i]);
  const add = (id, o, sz, fills, ex3, extra = {}) => parts.push({ id, svg: isoBox(o, sz, fills), o, sz, ex3, ex: off(...ex3), ...extra });
  add('side-l', [-T, 0, 0], [T, D, H], OAK2, [-34, 0, 6]);
  add('rail', [0, 0, H - T - 6], [W, 1.6, 5], OAK2, [0, -22, 22]);
  for (let i = 0; i < 4; i++) add(`shelf-${i}`, [0, 0, LIFT + i * P], [W, D, T], OAK, [0, 30 + i * 4, 14 + i * 10]);
  add('side-r', [W, 0, 0], [T, D, H], OAK2, [34, 0, 6]);
  for (let i = 0; i < 4; i++) for (const z of [D * 0.25, D * 0.75 - 4]) add(`wedge-${i}-${z > D / 2 ? 'f' : 'b'}`, [W + T, z, LIFT + i * P - 1.2], [1.4, 4, 4.6], WEDGE, [18, 0, 0], { wedge: true });
  // bounds over both states
  const xs = [], ys = [];
  for (const q of parts) for (const k of [0, 1]) for (const cx of [0, 1]) for (const cy of [0, 1]) for (const cz of [0, 1]) {
    const v = prj(q.o[0] + cx * q.sz[0] + k * q.ex3[0], q.o[1] + cy * q.sz[1] + k * q.ex3[1], q.o[2] + cz * q.sz[2] + k * q.ex3[2]);
    xs.push(v[0]); ys.push(v[1]);
  }
  const pad = 8, minX = Math.min(...xs) - pad, minY = Math.min(...ys) - pad, vw = Math.max(...xs) - minX + pad, vh = Math.max(...ys) - minY + pad;
  const g = parts.map((p) => `<g class="part${p.wedge ? ' wedge' : ''}" data-part="${p.id}" data-dx="${p.ex[0].toFixed(1)}" data-dy="${p.ex[1].toFixed(1)}" stroke="#2A2826" stroke-width="1.1" stroke-linejoin="round">${p.svg}</g>`).join('');
  return `<svg class="iso" viewBox="${minX.toFixed(0)} ${minY.toFixed(0)} ${vw.toFixed(0)} ${vh.toFixed(0)}" role="img" aria-labelledby="iso-t iso-d"><title id="iso-t">Exploded drawing of one Module Shelf bay</title><desc id="iso-d">Two side panels (A), four shelves (B) that drop into slots, a back rail, and eight oak wedges (C) that lock each shelf to the side panel.</desc>${g}</svg>`;
}

/** Click-joint detail: a shelf tenon through the side panel, an oak wedge driven through the tenon. */
export const JOINT_DETAIL = `<svg viewBox="0 0 320 220" role="img" aria-labelledby="jd-t"><title id="jd-t">Click-joint detail: the shelf tenon passes through the side panel and an oak wedge locks it</title>
<g stroke="#2A2826" stroke-width="1.5" stroke-linejoin="round" fill="none">
<rect x="150" y="20" width="34" height="180" fill="#C89B6D"/>
<path d="M20 98h130v28H20z" fill="#E6C9A4"/>
<path d="M150 104h62v16h-62z" fill="#E6C9A4"/>
<path d="M190 70l12 0-3 84h-6z" fill="#5B3A29"/>
<path d="M150 20v180M184 20v180" stroke-dasharray="0"/>
</g>
<g font-family="Satoshi, Arial" font-size="12" fill="#2A2826">
<text x="20" y="88">Shelf, 22 mm oak</text><text x="214" y="64">Oak wedge</text><text x="196" y="190">Side panel</text>
<path d="M210 66l-8 8" stroke="#2A2826"/>
</g></svg>`;

// ---- elevation drawing with a person for scale -------------------------------------------------
// Architectural line style: 1 px outlines, no fills, reeds drawn as fine lines, dimension lines with
// slash ticks, and a plan view underneath for the depth.
const INK = '#2A2826', SOFT = '#8B847B';
export const PERSON = (x, base, k) => {
  // a 175 cm figure in outline, drawn in cm and scaled by k
  const d = 'M-4.5 -151.5c-1 3-5 4.5-12 6.3-4.2 1.1-6.3 4-6.6 8.4l-2.4 37.5c-.2 3.3.4 9.3 1.4 13.8.5 2.3 3.6 2 3.6-.4l.2-12.6 1.9-30.5 1.4 30.5-2 22.5 2.5 74.5c.1 2.4-2.6 3.3-2.6 5.3 0 1 1 1.6 2.3 1.6h8.8c1.6 0 2-1.5 1.7-3.2l-1.5-77.6 1.7-.1 1.7.1-1.5 77.6c-.3 1.7.1 3.2 1.7 3.2h8.8c1.3 0 2.3-.6 2.3-1.6 0-2-2.7-2.9-2.6-5.3l2.5-74.5-2-22.5 1.4-30.5 1.9 30.5.2 12.6c0 2.4 3.1 2.7 3.6.4 1-4.5 1.6-10.5 1.4-13.8l-2.4-37.5c-.3-4.4-2.4-7.3-6.6-8.4-7-1.8-11-3.3-12-6.3';
  return `<g transform="translate(${x.toFixed(1)} ${base.toFixed(1)}) scale(${k.toFixed(3)})" fill="none" stroke="${INK}" stroke-width="${(1 / k).toFixed(2)}" stroke-linejoin="round" aria-hidden="true"><ellipse cx="0" cy="-163.5" rx="8.6" ry="10.8"/><path d="${d}"/></g>`;
};
const tick = (x, y) => `M${(x - 4).toFixed(1)} ${(y + 4).toFixed(1)}l8 -8`;
export function dimLine(x1, y1, x2, y2, label, { vertical = false } = {}) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const ext = vertical ? `M${x1 - 8} ${y1}h16M${x2 - 8} ${y2}h16` : `M${x1} ${y1 - 8}v16M${x2} ${y2 - 8}v16`;
  let o = `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}${tick(x1, y1)}${tick(x2, y2)}${ext}" stroke="${SOFT}" stroke-width="1" fill="none"/>`;
  o += vertical
    ? `<text x="${(mx + 10).toFixed(1)}" y="${my.toFixed(1)}" transform="rotate(-90 ${(mx + 10).toFixed(1)} ${my.toFixed(1)})" text-anchor="middle" dy="4">${label}</text>`
    : `<text x="${mx.toFixed(1)}" y="${(my + 18).toFixed(1)}" text-anchor="middle">${label}</text>`;
  return o;
}

export function elevation(c, { unit = 'cm', person = true } = {}) {
  const T = 2.2, BAY = 60, P = 38, LIFT = 6;
  const W = c.bays * BAY + T, H = LIFT + (c.levels - 1) * P + T, Dp = 34;
  const k = 1.55; // px per cm
  const mL = person ? 120 : 30, mT = 30, mR = 56;
  const planGap = 46, planH = Dp * k;
  const base = mT + 190 * k; // floor line, room for the 175 cm figure + headroom
  const vw = mL + W * k + mR, vh = base + 40 + planGap + planH + 34;
  const X = (cm) => mL + cm * k, Y = (cm) => base - cm * k;
  const fmt = (v) => (unit === 'cm' ? `${Math.round(v)} cm` : `${(v / 2.54).toFixed(1).replace(/\.0$/, '')} in`);
  let s = `<svg viewBox="0 0 ${vw.toFixed(0)} ${vh.toFixed(0)}" role="img" aria-label="Front elevation and plan: ${fmt(W)} wide, ${fmt(H)} high, ${fmt(Dp)} deep${person ? `, shown next to a ${fmt(175)} person` : ''}">`;
  s += `<line x1="0" x2="${vw}" y1="${base}" y2="${base}" stroke="${INK}" stroke-width="1"/>`;
  if (person) s += PERSON(mL - 62, base, k);
  const fronts = addonCells(c);
  s += `<g fill="none" stroke="${INK}" stroke-width="1">`;
  // sides, with the tenon ends and wedges on the two outside panels
  for (let i = 0; i <= c.bays; i++) s += `<rect x="${X(i * BAY).toFixed(1)}" y="${Y(H).toFixed(1)}" width="${(T * k).toFixed(1)}" height="${(H * k).toFixed(1)}"/>`;
  for (let b = 0; b < c.bays; b++) for (let l = 0; l < c.levels; l++) s += `<rect x="${X(b * BAY + T).toFixed(1)}" y="${Y(LIFT + l * P + T).toFixed(1)}" width="${((BAY - T) * k).toFixed(1)}" height="${(T * k).toFixed(1)}"/>`;
  for (const side of [0, c.bays]) for (let l = 0; l < c.levels; l++) { const x = side ? X(side * BAY + T) : X(0) - 1.6 * k, y = Y(LIFT + l * P + T * 0.9); s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(1.6 * k).toFixed(1)}" height="${(T * 0.8 * k).toFixed(1)}"/>`; }
  s += `</g><g fill="none" stroke="${INK}" stroke-width="1">`;
  for (const f of fronts) {
    const x = X(f.bay * BAY + T + 0.4), y = Y(LIFT + (f.row + 1) * P - 0.4), w = (BAY - T - 0.8) * k, h = (P - T - 0.8) * k;
    s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1"/>`;
    let reeds = '';
    if (f.kind === 'door') { for (let rx = x + 6; rx < x + w - 3; rx += 6) reeds += `M${rx.toFixed(1)} ${(y + 3).toFixed(1)}V${(y + h - 3).toFixed(1)}`; }
    else { for (let ry = y + 12; ry < y + h - 3; ry += 6) reeds += `M${(x + 3).toFixed(1)} ${ry.toFixed(1)}H${(x + w - 3).toFixed(1)}`; }
    s += `<path d="${reeds}" stroke="${SOFT}" stroke-width=".6" opacity=".7"/>`;
    s += f.kind === 'door' ? `<circle cx="${(x + w - 8 * k).toFixed(1)}" cy="${(y + 8 * k).toFixed(1)}" r="${(1.1 * k).toFixed(1)}" fill="#F5F1EA"/>` : `<rect x="${(x + w / 2 - 7 * k).toFixed(1)}" y="${(y + 3 * k).toFixed(1)}" width="${(14 * k).toFixed(1)}" height="${(1.1 * k).toFixed(1)}" rx="1" fill="#F5F1EA"/>`;
  }
  s += `</g>`;
  // dimension lines
  const dy = Y(H) - 18, dx = X(W) + 26;
  s += `<g font-size="12">`;
  s += dimLine(X(0), dy, X(W), dy, fmt(W)).replace(`y="${(dy + 18).toFixed(1)}"`, `y="${(dy - 8).toFixed(1)}"`);
  s += dimLine(dx, Y(H), dx, Y(0), fmt(H), { vertical: true });
  if (person) s += `<text x="${(mL - 62).toFixed(1)}" y="${(base + 22).toFixed(1)}" text-anchor="middle" fill="${SOFT}">${fmt(175)}</text>`;
  // plan view: the same width, and the depth
  const py = base + 40 + planGap;
  s += `<text x="${X(0)}" y="${(py - 12).toFixed(1)}" fill="${SOFT}">Plan</text>`;
  s += `<rect x="${X(0).toFixed(1)}" y="${py.toFixed(1)}" width="${(W * k).toFixed(1)}" height="${planH.toFixed(1)}" fill="none" stroke="${INK}" stroke-width="1"/>`;
  for (let i = 1; i < c.bays; i++) s += `<path d="M${X(i * BAY + T / 2).toFixed(1)} ${py}v${planH.toFixed(1)}" stroke="${SOFT}" stroke-width=".8" stroke-dasharray="3 3"/>`;
  s += dimLine(dx, py, dx, py + planH, fmt(Dp), { vertical: true });
  s += `<text x="${X(W)}" y="${(base + 22).toFixed(1)}" text-anchor="end" fill="${SOFT}">Bay ${fmt(BAY)} · level ${fmt(P)} · 22 mm oak</text>`;
  return s + `</g></svg>`;
}

/** Empty-cart / 404 illustration: one empty bay with a single wedge on the floor. */
export const EMPTY_BAY = `<svg viewBox="0 0 200 170" aria-hidden="true" focusable="false"><g stroke="#2A2826" stroke-width="1.5" stroke-linejoin="round"><path d="M10 160h180" /><rect x="50" y="18" width="7" height="142" fill="#C89B6D"/><rect x="143" y="18" width="7" height="142" fill="#C89B6D"/><rect x="57" y="18" width="86" height="7" fill="#E6C9A4"/><rect x="57" y="146" width="86" height="7" fill="#E6C9A4"/><path d="M112 160l4-10h5l-1 10z" fill="#5B3A29"/></g><path d="M70 92c8-6 18-6 26 0s18 6 26 0" stroke="#C89B6D" stroke-width="1.5" fill="none" stroke-dasharray="3 5"/></svg>`;
