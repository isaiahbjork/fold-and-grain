// Configurator controls. Price, delivery date, the SVG elevation and the cart all work without WebGL;
// the three.js stage is an enhancement loaded when the stage nears the viewport.
import { DEFAULT_CONFIG, FINISHES, FITTED_SET, ADDON, clampConfig, price, monthly, money, delivery, fmtDay, fmtCountdown, describe, size, cm, inch, isFitted, fitEveryBay, cycleFront, configCode, parseConfig, frontsText, cutoffText } from '../lib/shelf.js';
import { elevation } from '../lib/svg.js';
import { lockScroll, unlockScroll } from '../lib/lock.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Asset locations differ: static storefront serves textures/ and models/ folders, Shopify serves one flat assets/ folder.
const SHOP = window.FG?.assetBase;
const BASE = SHOP || import.meta.env.BASE_URL;
const modelURL = (c) => (window.FG?.modelBase ? `${window.FG.modelBase.replace(/\/?$/, '/')}shelf-${c.bays}x${c.levels}-${c.finish}.glb` : SHOP ? `${SHOP}shelf-${c.bays}x${c.levels}-${c.finish}.glb` : `${BASE}models/shelf-${c.bays}x${c.levels}-${c.finish}.glb`);

let onAdd = null;
export function initConfigurators(opts = {}) {
  onAdd = opts.onAdd;
  document.querySelectorAll('[data-configurator]').forEach(initOne);
}

function initOne(root) {
  let cfg = clampConfig({ ...DEFAULT_CONFIG });
  let unit = 'in'; // a US store: inches first, centimeters one tap away
  let stage = null; // 3D controller once loaded
  const form = root.querySelector('[data-config-form]');
  const $ = (s) => root.querySelector(s);
  const txt = (s, v) => { const el = $(s); if (el) el.textContent = v; };
  const html = (s, v) => { const el = $(s); if (el) el.innerHTML = v; };
  // Shopify: real variant ids and prices from the section's JSON
  const dataEl = root.previousElementSibling?.matches?.('[data-config-data]') ? root.previousElementSibling : null;
  const shop = dataEl ? JSON.parse(dataEl.textContent) : null;
  if (shop?.leads) for (const k of Object.keys(FINISHES)) if (shop.leads[k]) FINISHES[k].lead = shop.leads[k];
  const priceOf = (c) => {
    if (!shop) return price(c);
    const v = shop.variants[`${c.bays}-${c.levels}-${c.finish}`];
    const base = v ? v.price / 100 : price(c).base;
    const fit = isFitted(c);
    const unit = (k, dflt) => (shop[k][c.finish]?.price ?? dflt) / 100;
    const full = c.doors * unit('door', 9500) + c.drawers * unit('drawer', 12000);
    const set = fit && shop.doorSet ? c.doors * unit('doorSet', 8550) + c.drawers * unit('drawerSet', 10800) : full;
    return { base, finish: 0, addons: set, saving: full - set, total: base + set };
  };

  // start from whatever the form has checked (Shopify: the selected variant)
  if (form.bays?.value) cfg = clampConfig({ ...cfg, bays: +form.bays.value, levels: +form.levels.value, finish: form.finish.value });
  const fromURL = new URLSearchParams(location.search).get('config');
  if (fromURL) {
    cfg = parseConfig(fromURL);
    form.bays.value = cfg.bays; form.levels.value = cfg.levels; form.finish.value = cfg.finish;
  }
  const fmtLen = (m) => (unit === 'cm' ? `${cm(m)} cm` : `${inch(m)} in`);
  // per-cubby doors and drawers: a small front map of the shelf, top row first, mirrors the 3D (tap either)
  const frontsEl = $('[data-fronts]');
  const ROWNAME = (r, rows) => (r === 0 ? 'bottom' : r === rows - 1 ? 'top' : rows === 3 ? 'middle' : `level ${r + 1}`);
  function paintFronts() {
    if (!frontsEl) return;
    const rows = cfg.levels - 1;
    frontsEl.style.setProperty('--bays', cfg.bays); frontsEl.style.setProperty('--rows', rows);
    const focused = document.activeElement?.closest?.('[data-cell]')?.dataset.cell;
    let h = '';
    for (let r = rows - 1; r >= 0; r--) for (let b = 0; b < cfg.bays; b++) {
      const k = `${b}_${r}`, v = cfg.fronts[k];
      const next = !v ? 'door' : v === 'door' ? 'drawer' : 'nothing';
      h += `<button type="button" class="front-cell${v ? ` is-${v}` : ''}" data-cell="${k}" aria-label="Bay ${b + 1}, ${ROWNAME(r, rows)} cubby: ${v || 'open'}. Tap for ${next === 'nothing' ? 'an open cubby' : `a ${next}`}."><span aria-hidden="true"></span></button>`;
    }
    frontsEl.innerHTML = h;
    if (focused) frontsEl.querySelector(`[data-cell="${focused}"]`)?.focus();
    txt('[data-fronts-sum]', cfg.doors + cfg.drawers ? [cfg.doors && `${cfg.doors} door${cfg.doors > 1 ? 's' : ''}`, cfg.drawers && `${cfg.drawers} drawer${cfg.drawers > 1 ? 's' : ''}`].filter(Boolean).join(' · ') : 'All open');
  }
  frontsEl?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cell]'); if (!b) return;
    const [bay, row] = b.dataset.cell.split('_').map(Number);
    setCell(bay, row);
  });
  function setCell(bay, row) {
    cfg = cycleFront(cfg, bay, row); paint();
    const v = cfg.fronts[`${bay}_${row}`];
    say(`Bay ${bay + 1}, ${ROWNAME(row, cfg.levels - 1)}: ${v || 'open'}. Total ${money(priceOf(cfg).total)}.`);
  }
  function resizeTo(next) {
    cfg = clampConfig({ ...cfg, ...next }); setForm(); paint();
    say(`${cfg.bays} bays by ${cfg.levels} levels, ${describe(cfg).dims}. Total ${money(priceOf(cfg).total)}.`);
  }

  let painted = false;
  function paint() {
    const pr = priceOf(cfg); const d = describe(cfg); const s = size(cfg); const del = delivery(cfg);
    txt('[data-price]', money(pr.total));
    txt('[data-monthly]', `${money(monthly(pr.total))}/mo`);
    txt('[data-four]', money(Math.round(pr.total * 25) / 100));
    txt('[data-risk-eta]', `Arrives by ${fmtDay(del.arrives)}`);
    txt('[data-summary]', d.title);
    txt('[data-dims]', unit === 'cm' ? d.dims : `W ${inch(s.w)} × H ${inch(s.h)} × D ${inch(s.d)} in`);
    txt('[data-w]', fmtLen(s.w));
    txt('[data-h]', fmtLen(s.h));
    root.querySelectorAll('[data-len]').forEach((el) => { el.textContent = fmtLen(+el.dataset.len); });
    txt('[data-finish-note]', FINISHES[cfg.finish].note);
    const lead = FINISHES[cfg.finish].lead;
    const stock = $('[data-stock]');
    stock.classList.toggle('is-made', lead > 3);
    txt('[data-stock-title]', lead <= 3 ? `In stock, ships in ${lead} days.` : lead <= 5 ? `Finished to order, ships in ${lead} business days.` : `Stained to order, ships in ${lead} business days.`);
    txt('[data-eta]', `Arrives by ${fmtDay(del.arrives, { weekday: 'long', month: 'long', day: 'numeric' })}, white-glove.`);
    html('[data-cutoff]', del.secsLeft != null
      ? `Order in <b>${fmtCountdown(del.secsLeft)}</b> to start in the workshop today (cut-off ${cutoffText()}).`
      : `Orders placed now start in the workshop <b>${fmtDay(del.start, { weekday: 'long', month: 'short', day: 'numeric' })}</b>. Daily cut-off is ${cutoffText()}.`);
    // fitted set: every bay gets a front, fronts 10% off
    const fitEl = $('[data-fitted]');
    if (fitEl) {
      const fit = isFitted(cfg), next = fitEveryBay(cfg), canFit = true;
      const save = fit ? pr.saving : priceOf(next).saving;
      fitEl.classList.toggle('is-on', fit);
      fitEl.hidden = !fit && !canFit;
      html('[data-fitted-text]', fit
        ? `<b>Fitted set.</b> Every bay has a front, so doors and drawers are ${FITTED_SET.pct}% off. You save ${money(save)}.`
        : `<b>Fit every bay</b> with a door or drawer and all the fronts are ${FITTED_SET.pct}% off.`);
      const fb = $('[data-fit]'); if (fb) { fb.hidden = fit; fb.textContent = `Fit all ${cfg.bays} bays, save ${money(save)}`; }
    }
    // start-small fallback under the buy box
    const ss = $('[data-start-small]');
    if (ss) {
      const small = clampConfig({ ...cfg, bays: 2, levels: 3, fronts: {} });
      ss.hidden = cfg.bays <= 2;
      html('[data-start-small-text]', `Not ready for ${cfg.bays} bays? <button type="button" class="link" data-go-small>Start with 2 bays for ${money(priceOf(small).total)}</button> and add bays when you move. Every bay fits later.`);
    }
    txt('[data-wg-note]', pr.total >= 1000 ? 'free on this order' : `$79, free over $1,000 (${money(1000 - pr.total)} to go)`);
    html('[data-elevation]', elevation(cfg, { unit }));
    paintFronts();
    const sticky = document.querySelector('[data-sticky-price]');
    if (sticky) { sticky.textContent = money(pr.total); document.querySelector('[data-sticky-eta]').textContent = `Arrives by ${fmtDay(del.arrives)}`; }
    stage?.update(cfg);
    // the studio photo under the configurator follows the finish
    document.querySelectorAll('[data-shelf-photo]').forEach((el) => { el.hidden = el.dataset.shelfPhoto !== cfg.finish; });
    const spl = document.querySelector('[data-shelf-photo-label]'); if (spl) spl.textContent = FINISHES[cfg.finish].label.toLowerCase();
    root.dataset.config = configCode(cfg);
    // tint the cubby map like the chosen wood
    frontsEl?.setAttribute('data-finish', cfg.finish);
    // the address bar always holds this exact build, so it can be bookmarked or shared
    if (root.id === 'pdp-cfg' && painted) { const u = new URL(location.href); u.searchParams.set('config', root.dataset.config); u.searchParams.delete('ar'); history.replaceState(null, '', u); }
    painted = true;
  }

  form.addEventListener('change', (e) => {
    if (!['bays', 'levels', 'finish'].includes(e.target.name)) return;
    cfg = clampConfig({ ...cfg, [e.target.name]: e.target.name === 'finish' ? e.target.value : +e.target.value });
    paint();
  });
  const setForm = () => { form.bays.value = cfg.bays; form.levels.value = cfg.levels; form.finish.value = cfg.finish; };
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-fit]')) { cfg = clampConfig(fitEveryBay(cfg)); paint(); $('[data-fitted-text]')?.focus?.(); say(`Fitted set: ${cfg.doors} doors, ${cfg.drawers} drawers. Fronts ${FITTED_SET.pct}% off. Total ${money(priceOf(cfg).total)}.`); }
    if (e.target.closest('[data-share]')) {
      const u = new URL(location.href); u.pathname = u.pathname.replace(/[^/]*$/, 'module-shelf.html'); u.search = `?config=${root.dataset.config}`; u.hash = '';
      const msg = $('[data-share-msg]');
      (navigator.clipboard?.writeText(u.href) || Promise.reject()).then(() => { msg.textContent = 'Link copied. It opens this exact build.'; }, () => { msg.textContent = u.href; });
    }
    if (e.target.closest('[data-go-small]')) { cfg = clampConfig({ ...cfg, bays: 2, levels: 3, fronts: {} }); setForm(); paint(); root.querySelector('input[name=bays]:checked')?.focus(); say(`Now 2 bays by 3 levels, ${money(priceOf(cfg).total)}.`); }
  });
  const say = (m) => { const el = $('[data-cfg-live]'); if (el) { el.textContent = ''; setTimeout(() => { el.textContent = m; }, 40); } };
  // a removal downsell elsewhere can ask for a smaller configuration
  addEventListener('fg:config', (e) => { cfg = clampConfig({ ...cfg, ...e.detail }); setForm(); paint(); });
  root.querySelectorAll('[data-unit]').forEach((b) => b.addEventListener('click', () => {
    unit = b.dataset.unit;
    root.querySelectorAll('[data-unit]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    paint();
  }));
  // 3D / to-scale switch: one sticky viewer, so nothing can scroll underneath it
  const viewEl = root.querySelector('[data-stage]'), scaleEl = root.querySelector('[data-drawing]');
  root.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
    const on = b.dataset.view === 'scale';
    root.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    viewEl?.classList.toggle('is-scale', on); if (scaleEl) scaleEl.hidden = !on;
  }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pr = priceOf(cfg);
    const wg = form.whiteglove.checked;
    const props = { Size: `${cfg.bays} bays × ${cfg.levels} levels`, Finish: FINISHES[cfg.finish].label };
    if (cfg.doors + cfg.drawers) props.Fronts = frontsText(cfg);
    if (isFitted(cfg)) props['Fitted set'] = `fronts ${FITTED_SET.pct}% off`;
    props.Delivery = wg ? 'White-glove' : 'Curbside';
    props._config = root.dataset.config;
    const btn = $('[data-add-config]'); btn.disabled = true;
    try {
      const thumb = stage?.snapshot?.() || `img/shelf-${cfg.finish}`; // the shelf as configured, not a stock photo
      await onAdd?.({ cfg: { ...cfg, fronts: { ...cfg.fronts } }, props, total: pr.total, shop,
        line: { key: `shelf-${root.dataset.config}-${props.Delivery}`, handle: 'module-shelf', title: 'Module Shelf', price: pr.total, image: thumb, props, config: { ...cfg } } });
    } finally { btn.disabled = false; }
  });

  // live countdown (minute resolution is enough and stays calm for screen readers)
  setInterval(paint, 60000);
  paint();

  // ---- 3D stage ----
  const stageEl = root.querySelector('[data-stage]');
  const loadBtn = stageEl.querySelector('[data-load3d]');
  let starting = false;
  const start3D = async () => {
    if (stage || starting) return;
    starting = true;
    loadBtn.hidden = true;
    const { createStage } = await import('./scene.js');
    stage = await createStage(stageEl, cfg, {
      reduced, texURL: (f) => (SHOP ? `${SHOP}oak-${f}.jpg` : `${BASE}textures/oak-${f}.jpg`),
      onCell: (bay, row) => setCell(bay, row),
      onResize: (next) => resizeTo(next),
      fmtLen: (m) => fmtLen(m),
    });
    if (stage) { stageEl.classList.add('is-live'); stageEl.querySelector('[data-hint]').hidden = false; }
  };
  const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
  if (!webgl) { /* poster + elevation + price still work */ }
  else if (reduced) { loadBtn.hidden = false; loadBtn.addEventListener('click', start3D); root.addEventListener('change', start3D, { once: true }); } // any option change shows the live model, so the picture always matches the choice
  else {
    stageEl.querySelector('[data-hint]').hidden = false;
    const io = new IntersectionObserver((ents) => {
      if (ents.some((x) => x.isIntersecting)) {
        io.disconnect();
        // WebGL waits for the first sign of a person (pointer, touch, scroll, key): the poster render
        // carries first paint, and the 160 KB three.js chunk never competes with it.
        const evs = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown'];
        const go = () => { evs.forEach((e) => removeEventListener(e, go, true)); (window.requestIdleCallback || ((f) => setTimeout(f, 1)))(start3D, { timeout: 600 }); };
        evs.forEach((e) => addEventListener(e, go, { capture: true, passive: true, once: true }));
        root.addEventListener('change', go, { once: true });
      }
    }, { rootMargin: '300px 0px' });
    io.observe(stageEl);
  }

  // ---- AR ----
  root.querySelector('[data-ar]').addEventListener('click', () => openAR(cfg, stage));

  // sticky buy bar on the PDP when the buy box scrolls away
  const sticky = document.querySelector('[data-sticky-buy]');
  if (sticky && root.id === 'pdp-cfg') {
    // scroll position, not IntersectionObserver: a jump past the buy box (anchor, restore, fast flick) never "intersects"
    const box = root.querySelector('.buybox'); let raf = 0;
    const check = () => {
      raf = 0; const on = box.getBoundingClientRect().bottom < 0;
      if (on === sticky.classList.contains('is-on')) return;
      sticky.classList.toggle('is-on', on); sticky.setAttribute('aria-hidden', String(!on));
      sticky.querySelector('a').tabIndex = on ? 0 : -1;
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(check); }, { passive: true }); check();
  }
}

let arDialog;
let arURL = null;
async function openAR(cfg, stage) {
  if (!arDialog) {
    arDialog = document.createElement('dialog');
    arDialog.className = 'ar-dialog';
    arDialog.setAttribute('data-lenis-prevent', '');
    arDialog.addEventListener('close', unlockScroll);
    arDialog.setAttribute('aria-labelledby', 'ar-title');
    arDialog.innerHTML = `<div class="ar-dialog__head"><div><h2 id="ar-title" class="h4">View in your room</h2><p class="small muted" data-ar-sub></p></div><button class="icon-btn" type="button" data-ar-close aria-label="Close"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<div class="ar-dialog__body"><div class="ar-dialog__mv" data-mv></div><aside class="ar-dialog__qr" data-ar-qr hidden></aside></div>
<p class="small muted ar-dialog__note" data-ar-note></p>`;
    document.body.appendChild(arDialog);
    arDialog.querySelector('[data-ar-close]').addEventListener('click', () => arDialog.close());
    arDialog.addEventListener('click', (e) => { if (e.target === arDialog) arDialog.close(); });
  }
  const d = describe(cfg);
  arDialog.querySelector('[data-ar-sub]').textContent = `${d.title}. ${d.dims}, at real size.`;
  const mvWrap = arDialog.querySelector('[data-mv]');
  mvWrap.innerHTML = `<div class="ar-dialog__loading"><span class="ar-spin" aria-hidden="true"></span><span>Building your shelf in 3D…</span></div>`;
  arDialog.showModal(); lockScroll();
  // the AR model is the shelf exactly as configured: exported from the live stage (same oak, reeds, doors and
  // drawers). Without the live stage it falls back to the pre-exported model for that size and finish.
  let src = modelURL(cfg);
  if (stage?.exportGLB) { try { const blob = await stage.exportGLB(); if (arURL) URL.revokeObjectURL(arURL); arURL = URL.createObjectURL(blob); src = arURL; } catch { /* keep the file */ } }
  await import('@google/model-viewer');
  mvWrap.innerHTML = `<model-viewer src="${src}" alt="Module Shelf, ${d.title}, in 3D" ar ar-modes="webxr scene-viewer quick-look" ar-scale="fixed" ar-placement="floor" camera-controls interaction-prompt="none" touch-action="pan-y" shadow-intensity="1" shadow-softness=".8" exposure="1" tone-mapping="neutral" environment-image="neutral" camera-orbit="-22deg 80deg auto" min-camera-orbit="-70deg 50deg auto" max-camera-orbit="70deg 92deg auto" style="width:100%;height:100%;background:#EEE8DE"><div slot="progress-bar"></div><div slot="poster" class="ar-dialog__loading"><span class="ar-spin" aria-hidden="true"></span><span>Loading…</span></div><button slot="ar-button" class="btn ar-btn">Place it in your room</button></model-viewer>`;
  const mv = mvWrap.querySelector('model-viewer');
  const note = arDialog.querySelector('[data-ar-note]');
  const qr = arDialog.querySelector('[data-ar-qr]');
  note.textContent = 'Drag to turn it. Shown at real size, so it sits on your floor the way it will arrive.';
  mv.addEventListener('load', async () => {
    if (!mv.canActivateAR && matchMedia('(pointer: coarse)').matches) { qr.hidden = true; note.textContent = 'To place it in your room, open this page in Safari on iPhone or iPad, or in Chrome on an Android phone with ARCore.'; return; }
    if (mv.canActivateAR) { qr.hidden = true; note.textContent = 'Tap “Place it in your room” and point your phone at the floor. It appears at real size.'; return; }
    // desktop: hand the exact configuration to a phone with a QR code (generated on the device, nothing sent anywhere)
    const link = new URL(location.href); link.search = ''; link.hash = ''; link.searchParams.set('config', configCode(cfg)); link.searchParams.set('ar', '1');
    const { default: qrcode } = await import('qrcode-generator');
    const q = qrcode(0, 'M'); q.addData(link.href); q.make();
    qr.innerHTML = `<div class="ar-dialog__code">${q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div><p><b>Point your phone's camera here.</b> It opens this exact shelf, ready to place in your room.</p><p class="small muted">Works on iPhone and iPad (iOS 12+) and on Android phones with ARCore.</p>`;
    qr.querySelector('svg')?.setAttribute('aria-label', 'QR code that opens this shelf on your phone');
    qr.querySelector('svg')?.setAttribute('role', 'img');
    qr.hidden = false;
    note.textContent = 'Drag to turn it. This preview is the shelf exactly as you built it.';
  }, { once: true });
}

/** A phone that arrives from the desktop QR code (?ar=1) lands with the AR view one tap away. */
export function arFromLink() {
  if (!new URLSearchParams(location.search).has('ar')) return;
  const btn = document.querySelector('[data-configurator] [data-ar]');
  btn?.scrollIntoView({ block: 'center' });
  btn?.classList.add('is-pulse');
}
