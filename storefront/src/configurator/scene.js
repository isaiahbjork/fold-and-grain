// Live three.js shelf. Procedural parts from lib/shelf.js; every change eases parts in, out and into place.
// Renders on demand only: the loop runs while something moves and sleeps otherwise.
// Direct manipulation: tap a cubby to cycle open / door / drawer, and drag the two dimension handles
// (width along the top, height up the side) to add or remove bays and levels. Both have keyboard twins.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { parts as shelfParts, size, FINISHES, DIM } from '../lib/shelf.js';
import { partGeometry, shelfMaterials, setShelfAO } from '../three/furniture.js';

const ease = (t) => 1 - Math.pow(1 - t, 3);
const LIMITS = { bays: [2, 4], levels: [3, 5] };

export async function createStage(host, initial, { reduced = false, texURL = (f) => `./textures/oak-${f}.jpg`, onCell = null, onResize = null, fmtLen = (m) => `${Math.round(m * 100)} cm` } = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Interactive 3D view of your shelf. Drag to turn it, tap a cubby to add a door or a drawer. The cubby buttons in the form do the same.');
  host.prepend(canvas);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
  } catch { canvas.remove(); return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.86;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#EEE8DE');
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;
  // soft window light from the left, like the studio photographs; the front faces sit a stop under the sides
  const sun = new THREE.DirectionalLight('#fff3e6', 1.75);
  sun.position.set(-2.6, 5.2, 2.8); // high enough that the cast shadow tucks in behind, not off to the side
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 1, far: 12 });
  sun.shadow.radius = 12; sun.shadow.blurSamples = 16; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.01;
  scene.add(sun);
  const fill = new THREE.HemisphereLight('#f6efe6', '#cbbba6', 0.35); scene.add(fill);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // contact shadow: a soft dark pool right under the footprint, so the shelf sits on the floor instead of hovering
  const cs = document.createElement('canvas'); cs.width = cs.height = 128; const cg = cs.getContext('2d');
  const grad = cg.createRadialGradient(64, 64, 8, 64, 64, 64); grad.addColorStop(0, 'rgba(40,30,20,.55)'); grad.addColorStop(.55, 'rgba(40,30,20,.22)'); grad.addColorStop(1, 'rgba(40,30,20,0)');
  cg.fillStyle = grad; cg.fillRect(0, 0, 128, 128);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cs), transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = 0.001; contact.renderOrder = -1; scene.add(contact);

  // textures: load the chosen finish first, the others on idle
  const loader = new THREE.TextureLoader();
  const tex = {};
  const loadTex = (f) => tex[f] || (tex[f] = new Promise((res) => loader.load(texURL(f), (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.userData.mimeType = 'image/jpeg'; res(t);
  }, undefined, () => res(null))));
  const mats = {};
  const matsFor = async (f) => mats[f] || (mats[f] = shelfMaterials(await loadTex(f), { ao: true, finish: f }));
  let M = await matsFor(initial.finish);
  (window.requestIdleCallback || setTimeout)(() => Object.keys(FINISHES).forEach(matsFor));

  const group = new THREE.Group(); group.name = 'ModuleShelf'; scene.add(group);
  const live = new Map(); // key -> { mesh, part, from, to, t0 }
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false; controls.enableZoom = false;
  controls.minPolarAngle = 0.95; controls.maxPolarAngle = 1.52;
  controls.minAzimuthAngle = -1.05; controls.maxAzimuthAngle = 1.05;
  controls.rotateSpeed = 0.7;
  // OrbitControls sets touch-action: none; a vertical swipe on the (sticky) viewer must still scroll the page on phones
  canvas.style.touchAction = 'pan-y';

  const HOME = new THREE.Vector3(Math.sin(-0.42), 0.17, Math.cos(-0.42)).normalize(); // the framing every change returns to
  const view = { target: new THREE.Vector3(), dist: 4, fromT: new THREE.Vector3(), fromD: 4, fromDir: HOME.clone(), t0: -1 };
  const DUR = reduced ? 1 : 650;
  let running = false, visible = true, pageVisible = !document.hidden;
  let dragging = null; // a dimension handle in use: the camera holds still so the handle tracks the edge
  let current = null, shown = null, sizeAnim = null;

  function fit(cfg, instant) {
    const s = size(cfg);
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const fov = THREE.MathUtils.degToRad(camera.fov);
    // room around the shelf for the dimension lines and their handles
    const needH = (s.h + 0.62) / (2 * Math.tan(fov / 2));
    const needW = (s.w + 0.62) / (2 * Math.tan(fov / 2) * aspect);
    view.fromT.copy(controls.target); view.fromD = camera.position.distanceTo(controls.target);
    view.fromDir.copy(camera.position).sub(controls.target).normalize();
    view.target.set(0, s.h * 0.5 + 0.02, 0); view.dist = Math.max(needH, needW) * 1.04 + s.d + 0.4;
    if (instant) {
      controls.target.copy(view.target);
      camera.position.copy(view.target).addScaledVector(HOME, view.dist);
      view.t0 = -1;
    } else view.t0 = performance.now();
  }

  // ---- dimension lines + handles ------------------------------------------------------
  const dimMat = new THREE.LineBasicMaterial({ color: 0x5a544d, transparent: true, opacity: 0.85, depthTest: false });
  const dimGeo = new THREE.BufferGeometry(); dimGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(36), 3));
  const dims = new THREE.LineSegments(dimGeo, dimMat); dims.renderOrder = 10; dims.frustumCulled = false; scene.add(dims);
  if (window.__fgCapture) dims.visible = false; // poster and preset renders: the wood only
  const OFF = 0.07, TICK = 0.025;
  function setDims(s) {
    const a = dimGeo.attributes.position.array; const z = s.d / 2, xl = -s.w / 2, xr = s.w / 2, yt = s.h + OFF, xs = xr + OFF;
    const segs = [
      [xl, yt, z, xr, yt, z], [xl, yt - TICK, z, xl, yt + TICK, z], [xr, yt - TICK, z, xr, yt + TICK, z], // width, along the top
      [xs, 0, z, xs, s.h, z], [xs - TICK, 0, z, xs + TICK, 0, z], [xs - TICK, s.h, z, xs + TICK, s.h, z], // height, up the right side
    ];
    segs.flat().forEach((v, i) => { a[i] = v; }); dimGeo.attributes.position.needsUpdate = true;
  }
  const ui = document.createElement('div'); ui.className = 'dimh'; ui.setAttribute('data-dimh', '');
  // each dimension label is also its handle: drag the width sideways, the height up or down
  ui.innerHTML = `<button type="button" class="dimh__k num" data-k="bays"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8l-4 4 4 4M17 8l4 4-4 4M3 12h18"/></svg><span></span></button>
<button type="button" class="dimh__k num" data-k="levels"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7l4-4 4 4M8 17l4 4 4-4M12 3v18"/></svg><span></span></button>`;
  host.appendChild(ui);
  const knob = { bays: ui.querySelector('[data-k="bays"]'), levels: ui.querySelector('[data-k="levels"]') };
  const lab = { w: knob.bays.querySelector('span'), h: knob.levels.querySelector('span') };
  const v3 = new THREE.Vector3();
  const toPx = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * canvas.clientWidth, (-v3.y * 0.5 + 0.5) * canvas.clientHeight]; };
  // side labels sit right of their line, or left of it when the stage is too narrow (phones)
  const place = (el, [x, y], side = false) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${side ? '10px' : '-50%'}, -50%)`; };
  // phones: no room beside the shelf, so the height label rides above the top of its line instead of over the wood
  const placeH = (el, s, z, xs) => { const [x, y] = toPx(xs, s.h / 2, z); if (x + el.offsetWidth + 18 <= canvas.clientWidth) return place(el, [x, y], true); const [tx, ty] = toPx(xs, s.h, z); el.style.transform = `translate(${Math.min(tx, canvas.clientWidth - el.offsetWidth / 2 - 6).toFixed(1)}px, ${(ty - 22).toFixed(1)}px) translate(-50%, -50%)`; };
  // the dimension lines follow the parts as they ease, so lines and labels never jump ahead of the wood
  const shownSize = () => shown || size(current);
  function placeUI() {
    if (!current) return;
    const s = shownSize();
    const z = s.d / 2, yt = s.h + OFF, xs = s.w / 2 + OFF;
    place(knob.bays, toPx(0, yt, z)); placeH(knob.levels, s, z, xs);
  }
  function labels() {
    const s = size(current);
    lab.w.textContent = fmtLen(s.w); lab.h.textContent = fmtLen(s.h);
    knob.bays.setAttribute('aria-label', `Width ${fmtLen(s.w)}, ${current.bays} bays. Drag sideways, or use the arrow keys, to add or remove a bay.`);
    knob.levels.setAttribute('aria-label', `Height ${fmtLen(s.h)}, ${current.levels} levels. Drag up or down, or use the arrow keys, to add or remove a level.`);
  }
  for (const [k, el] of Object.entries(knob)) {
    el.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return;
      e.preventDefault(); const [lo, hi] = LIMITS[k]; const n = Math.max(lo, Math.min(hi, current[k] + d));
      if (n !== current[k]) onResize?.({ [k]: n });
    });
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId);
      const s = size(current); const z = s.d / 2;
      // screen pixels per step: a bay moves the (centred) right edge half a bay; a level lifts the top one pitch
      const a = toPx(s.w / 2, s.h, z), b = k === 'bays' ? toPx(s.w / 2 + DIM.BAY / 2, s.h, z) : toPx(s.w / 2, s.h + DIM.P, z);
      dragging = { k, x: e.clientX, y: e.clientY, start: current[k], step: Math.max(12, Math.hypot(b[0] - a[0], b[1] - a[1])) };
      host.classList.add('is-resizing', 'was-turned'); el.classList.add('is-drag');
    });
    el.addEventListener('pointermove', (e) => {
      if (!dragging || dragging.k !== k) return;
      const delta = k === 'bays' ? (e.clientX - dragging.x) : (dragging.y - e.clientY);
      const [lo, hi] = LIMITS[k]; const n = Math.max(lo, Math.min(hi, dragging.start + Math.round(delta / dragging.step)));
      if (n !== current[k]) onResize?.({ [k]: n });
    });
    const end = () => { if (!dragging || dragging.k !== k) return; dragging = null; host.classList.remove('is-resizing'); el.classList.remove('is-drag'); fit(current, false); kick(); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  // ---- tap a cubby ----------------------------------------------------------------------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const frontPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -DIM.D / 2);
  const hl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }));
  hl.renderOrder = 5; hl.visible = false; scene.add(hl);
  function cellAt(clientX, clientY) {
    if (!current) return null;
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    // the cubby a pointer means is where the ray crosses the shelf's front plane
    const p = ray.ray.intersectPlane(frontPlane, new THREE.Vector3()); if (!p) return null;
    const s = size(current); const x0 = -s.w / 2;
    const bay = Math.floor((p.x - x0 - DIM.T / 2) / DIM.BAY), row = Math.floor((p.y - DIM.LIFT - DIM.T / 2) / DIM.P);
    if (bay < 0 || bay >= current.bays || row < 0 || row > current.levels - 2 || p.x < x0 || p.x > -x0) return null;
    return { bay, row };
  }
  function highlight(c) {
    const was = hl.visible;
    hl.visible = !!c;
    if (c) {
      const s = size(current); const x0 = -s.w / 2;
      hl.scale.set(DIM.BAY - DIM.T - 0.012, DIM.P - DIM.T - 0.012, 1);
      hl.position.set(x0 + DIM.T + c.bay * DIM.BAY + (DIM.BAY - DIM.T) / 2, DIM.LIFT + c.row * DIM.P + DIM.T + (DIM.P - DIM.T) / 2, DIM.D / 2 + 0.012);
    }
    canvas.style.cursor = c ? 'pointer' : '';
    if (was || c) kick();
  }
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || dragging) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
    if (moved > 6 || dt > 600) return;
    const c = cellAt(e.clientX, e.clientY);
    if (c) { onCell?.(c.bay, c.row); host.classList.add('was-turned'); }
  });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) highlight(cellAt(e.clientX, e.clientY)); });
  canvas.addEventListener('pointerleave', () => highlight(null));

  function sync(cfg, instant = false) {
    current = cfg;
    setShelfAO(size(cfg), DIM);
    labels();
    const now = performance.now();
    const want = new Map(shelfParts(cfg).map((p) => [p.key, p]));
    for (const [k, L] of live) {
      if (!want.has(k)) { // leave: shrink and drop
        L.from = { p: L.mesh.position.clone(), s: L.mesh.scale.clone() };
        L.to = { p: L.mesh.position.clone().add(new THREE.Vector3(0, 0.12, 0.15)), s: new THREE.Vector3(0.001, 0.001, 0.001) };
        L.t0 = now; L.leaving = true;
      }
    }
    let i = 0;
    for (const [k, p] of want) {
      const L = live.get(k);
      const target = { p: new THREE.Vector3(...p.p), s: new THREE.Vector3(1, 1, 1) };
      const delay = instant ? 0 : Math.min(240, i++ * 6);
      if (L && !L.leaving) {
        const sameSize = L.part.s.every((v, j) => Math.abs(v - p.s[j]) < 1e-6);
        if (!sameSize) { // rebuild geometry, start scaled to the old size
          const ratio = new THREE.Vector3(...L.part.s.map((v, j) => (v * L.mesh.scale.getComponent(j)) / p.s[j]));
          L.mesh.geometry.dispose(); L.mesh.geometry = partGeometry(p); L.mesh.scale.copy(ratio);
        }
        L.mesh.material = M[p.kind];
        L.from = { p: L.mesh.position.clone(), s: L.mesh.scale.clone() }; L.to = target; L.t0 = now + delay; L.part = p;
      } else {
        if (L) { group.remove(L.mesh); L.mesh.geometry.dispose(); }
        const mesh = new THREE.Mesh(partGeometry(p), M[p.kind]);
        mesh.name = p.key;
        mesh.castShadow = mesh.receiveShadow = true;
        const start = { p: target.p.clone().add(new THREE.Vector3(0, instant ? 0 : 0.35, 0)), s: instant ? target.s.clone() : new THREE.Vector3(0.001, 0.001, 0.001) };
        mesh.position.copy(start.p); mesh.scale.copy(start.s);
        group.add(mesh);
        live.set(k, { mesh, part: p, from: start, to: target, t0: now + delay });
      }
    }
    const to = size(cfg);
    sizeAnim = { from: { ...(shown || to) }, to, t0: instant ? -1 : now };
    if (instant) { shown = { ...to }; setDims(shown); contact.scale.set(to.w + 0.16, (to.d + 0.2) * 1.6, 1); }
    if (!dragging) fit(cfg, instant);
    highlight(null);
    kick();
  }

  function step(now) {
    let busy = false;
    for (const [k, L] of live) {
      if (L.t0 < 0) continue;
      const t = Math.min(1, Math.max(0, (now - L.t0) / DUR));
      const e = ease(t);
      L.mesh.position.lerpVectors(L.from.p, L.to.p, e);
      L.mesh.scale.lerpVectors(L.from.s, L.to.s, e);
      if (t < 1) busy = true;
      else { L.t0 = -1; if (L.leaving) { group.remove(L.mesh); L.mesh.geometry.dispose(); live.delete(k); } }
    }
    if (sizeAnim && sizeAnim.t0 >= 0) {
      const t = Math.min(1, Math.max(0, (now - sizeAnim.t0) / DUR)); const e = ease(t);
      shown = { w: THREE.MathUtils.lerp(sizeAnim.from.w, sizeAnim.to.w, e), h: THREE.MathUtils.lerp(sizeAnim.from.h, sizeAnim.to.h, e), d: sizeAnim.to.d };
      setDims(shown); contact.scale.set(shown.w + 0.16, (shown.d + 0.2) * 1.6, 1);
      if (t >= 1) sizeAnim.t0 = -1; else busy = true;
    }
    if (view.t0 >= 0) {
      const t = Math.min(1, (now - view.t0) / (DUR * 1.3)); const e = ease(t);
      const dir = view.fromDir.clone().lerp(HOME, e).normalize(); // a turned shelf eases back to the home angle
      controls.target.lerpVectors(view.fromT, view.target, e);
      const d = THREE.MathUtils.lerp(view.fromD, view.dist, e);
      camera.position.copy(controls.target).addScaledVector(dir, d);
      if (t >= 1) view.t0 = -1; else busy = true;
    }
    return busy;
  }

  let lastInteract = 0;
  controls.addEventListener('start', () => { host.classList.add('was-turned'); });
  controls.addEventListener('change', () => { lastInteract = performance.now(); kick(); });
  function loop(now) {
    if (!visible || !pageVisible) { running = false; return; }
    const busy = step(now);
    controls.update();
    renderer.render(scene, camera);
    placeUI();
    if (busy || now - lastInteract < 600) requestAnimationFrame(loop); else running = false;
  }
  function kick() { if (!running && visible && pageVisible) { running = true; requestAnimationFrame(loop); } }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (current) fit(current, true);
    kick();
  }
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(host);
  document.addEventListener('visibilitychange', () => { pageVisible = !document.hidden; if (pageVisible) kick(); });

  resize();
  sync(initial, true);
  // let the stage settle a frame before the poster fades out
  renderer.render(scene, camera); placeUI();

  let pending = null;
  return {
    async update(cfg) {
      pending = cfg;
      const m = await matsFor(cfg.finish);
      if (pending !== cfg) return;
      M = m;
      sync(cfg, reduced);
    },
    /** cm / in switch: relabel the dimension lines. */
    relabel() { if (current) { labels(); placeUI(); } },
    /** A square thumbnail of the shelf as it stands now, for the cart line. */
    snapshot(px = 168) {
      try {
        const vis = [dims.visible, hl.visible]; dims.visible = false; hl.visible = false;
        step(performance.now() + 5000); controls.update(); renderer.render(scene, camera);
        const src = renderer.domElement, s = Math.min(src.width, src.height);
        const c = document.createElement('canvas'); c.width = c.height = px;
        const g = c.getContext('2d'); g.fillStyle = '#EEE8DE'; g.fillRect(0, 0, px, px);
        g.drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, px, px);
        [dims.visible, hl.visible] = vis; renderer.render(scene, camera);
        const url = c.toDataURL('image/webp', 0.82);
        kick();
        return url.startsWith('data:image/webp') ? url : c.toDataURL('image/jpeg', 0.82);
      } catch { return null; }
    },
    /** The shelf exactly as configured (finish, oak texture, fronts and reeds) as a binary glTF, for AR. */
    async exportGLB() {
      step(performance.now() + 5000);
      const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
      const out = new THREE.Group(); out.name = 'ModuleShelf';
      for (const L of live.values()) { if (L.leaving) continue; const m = new THREE.Mesh(L.mesh.geometry, L.mesh.material); m.position.copy(L.mesh.position); m.name = L.part.key; out.add(m); }
      const ab = await new GLTFExporter().parseAsync(out, { binary: true, maxTextureSize: 1024 });
      return new Blob([ab], { type: 'model/gltf-binary' });
    },
    renderer, scene, camera,
  };
}
