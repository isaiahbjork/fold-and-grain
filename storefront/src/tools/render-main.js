// Offline render bench: product studio shots, room scenes, wood textures and GLB export.
// Driven by tools/render.mjs through Playwright. Never shipped to the storefront.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { renderWood } from './woodgen.js';
import { setLite, buildShelf, shelfMaterials, buildBench, buildSideTable, buildDaybed, buildCushion, fabricMaterial, woodBox } from '../three/furniture.js';
import { size } from '../lib/shelf.js';

const FABRIC = { oat: '#C4B59C', rust: '#8A4024', fern: '#4A5736' };
const LINEN = '#EEE8DE';

function texFromURL(url, repeat = 1) {
  return new Promise((res) => new THREE.TextureLoader().load(url, (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8; res(t);
  }));
}
const woodTex = {};
async function wood(finish) {
  if (!woodTex[finish]) woodTex[finish] = await texFromURL(`/textures/oak-${finish}.jpg`);
  return new THREE.MeshStandardMaterial({ map: woodTex[finish], roughness: 0.55 });
}

function makeRenderer(w, h) {
  const canvas = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: true });
  r.setPixelRatio(1); r.setSize(w, h, false);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.VSMShadowMap;
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  document.body.innerHTML = ''; document.body.appendChild(canvas);
  return r;
}
function envFor(r, scene, intensity = 0.6) {
  const pm = new THREE.PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = intensity;
}
function sun(scene, { pos = [-3, 5, 4], target = [0, 0.6, 0], intensity = 2.6, color = '#ffeedd', box = 3, radius = 6, bias = -0.0004 } = {}) {
  const l = new THREE.DirectionalLight(color, intensity);
  l.position.set(...pos); l.target.position.set(...target);
  l.castShadow = true; l.shadow.mapSize.set(4096, 4096);
  Object.assign(l.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 0.5, far: 30 });
  l.shadow.radius = radius; l.shadow.blurSamples = 24; l.shadow.bias = bias; l.shadow.normalBias = 0.01;
  scene.add(l, l.target);
  return l;
}
const out = (r, type = 'image/png', q) => r.domElement.toDataURL(type, q);

// ---- decor --------------------------------------------------------------------------
const ceramic = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
function vase(profile, c, scale = 1) {
  const pts = profile.map(([x, y]) => new THREE.Vector2(x * scale, y * scale));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), ceramic(c));
  m.castShadow = m.receiveShadow = true;
  return m;
}
const VASE_A = [[0, 0], [0.05, 0], [0.065, 0.04], [0.07, 0.1], [0.05, 0.17], [0.025, 0.2], [0.028, 0.24], [0.026, 0.245]];
const BOWL = [[0, 0], [0.04, 0], [0.09, 0.03], [0.11, 0.07], [0.105, 0.072]];
const JUG = [[0, 0], [0.06, 0], [0.075, 0.06], [0.07, 0.14], [0.045, 0.2], [0.04, 0.26], [0.045, 0.27]];

function books(n, rng, palette) {
  const g = new THREE.Group();
  let x = 0;
  for (let i = 0; i < n; i++) {
    const h = 0.19 + rng() * 0.08, t = 0.018 + rng() * 0.022, d = 0.15 + rng() * 0.05;
    const m = new THREE.Mesh(new RoundedBoxGeometry(t, h, d, 1, 0.002), new THREE.MeshStandardMaterial({ color: palette[Math.floor(rng() * palette.length)], roughness: 0.8 }));
    m.position.set(x + t / 2, h / 2, 0); m.castShadow = m.receiveShadow = true;
    g.add(m); x += t + 0.002;
  }
  g.userData.width = x;
  return g;
}
function stack(n, rng, palette) {
  const g = new THREE.Group(); let y = 0;
  for (let i = 0; i < n; i++) {
    const t = 0.02 + rng() * 0.02, w = 0.22 + rng() * 0.05, d = 0.16 + rng() * 0.03;
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, t, d, 1, 0.002), new THREE.MeshStandardMaterial({ color: palette[i % palette.length], roughness: 0.8 }));
    m.position.set((rng() - 0.5) * 0.02, y + t / 2, 0); m.rotation.y = (rng() - 0.5) * 0.15; m.castShadow = m.receiveShadow = true;
    g.add(m); y += t;
  }
  return g;
}
function plant(rng, { height = 1.1, leaves = 46, potColor = '#E4DCCF', leafColor = '#4F6038' } = {}) {
  const g = new THREE.Group();
  g.add(vase([[0, 0], [0.13, 0], [0.16, 0.3], [0.165, 0.32], [0.15, 0.32]], potColor));
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(0.05, 0.06, 0, 0.16); leafShape.quadraticCurveTo(-0.05, 0.06, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 6);
  const mats = [0, 1, 2].map((i) => new THREE.MeshStandardMaterial({ color: new THREE.Color(leafColor).offsetHSL(0, 0, (i - 1) * 0.05), roughness: 0.7, side: THREE.DoubleSide }));
  const stemMat = new THREE.MeshStandardMaterial({ color: '#6b5a42', roughness: 0.8 });
  for (let s = 0; s < 3; s++) {
    const a = (s / 3) * Math.PI * 2 + rng();
    const top = new THREE.Vector3(Math.cos(a) * 0.12, height * (0.75 + rng() * 0.25), Math.sin(a) * 0.12);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(top.x * 0.3, top.y * 0.6, top.z * 0.3), top);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.008, 6), stemMat); stem.castShadow = true; g.add(stem);
    for (let i = 0; i < leaves / 3; i++) {
      const t = 0.25 + rng() * 0.75; const p = curve.getPoint(t);
      const l = new THREE.Mesh(leafGeo, mats[Math.floor(rng() * 3)]);
      l.position.copy(p); l.scale.setScalar(0.8 + rng() * 0.7);
      l.rotation.set(-0.4 - rng() * 0.9, rng() * Math.PI * 2, (rng() - 0.5) * 1.2, 'YXZ');
      l.castShadow = true; g.add(l);
    }
  }
  return g;
}
function frame(w, h, art) {
  const g = new THREE.Group();
  const f = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.025, 1, 0.003), new THREE.MeshStandardMaterial({ color: '#3a2a20', roughness: 0.6 }));
  f.castShadow = true; g.add(f);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, h - 0.05), new THREE.MeshStandardMaterial({ map: art, roughness: 0.9 }));
  p.position.z = 0.0131; g.add(p);
  return g;
}
function artTexture() {
  const c = document.createElement('canvas'); c.width = 600; c.height = 800; const x = c.getContext('2d');
  x.fillStyle = '#efe7da'; x.fillRect(0, 0, 600, 800);
  x.fillStyle = '#c3733f'; x.beginPath(); x.arc(300, 330, 170, Math.PI, 0); x.fill();
  x.fillStyle = '#5f6e45'; x.fillRect(130, 330, 340, 26);
  x.fillStyle = '#2a2826'; x.fillRect(130, 520, 160, 8);
  x.strokeStyle = '#2a2826'; x.lineWidth = 3; x.beginPath(); x.arc(380, 560, 60, 0, Math.PI * 2); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function plasterTexture(base = '#ECE5DA') {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() > 0.5 ? '255,255,255' : '90,70,50'},${Math.random() * 0.018})`; const s = 1 + Math.random() * 6; x.fillRect(Math.random() * 512, Math.random() * 512, s, s * 0.6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t;
}
function rugTexture(c1 = '#d8ccb6', c2 = '#c9b99d') {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = c1; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = c2; x.lineWidth = 10;
  for (let i = 30; i < 512; i += 60) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); }
  for (let i = 0; i < 20000; i++) { x.fillStyle = `rgba(60,40,20,${Math.random() * 0.06})`; x.fillRect(Math.random() * 512, Math.random() * 512, 1, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function mulberry(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Window occluder: a wall with panes cut out, standing between the sun and the room. */
function windowCaster(scene, { x = -2.2, z = 1.2, w = 1.6, h = 2.0, sill = 0.6, rotY = Math.PI / 2 } = {}) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const bar = (bw, bh, px, py) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.05), m); b.position.set(px, py, 0); b.castShadow = true; g.add(b); };
  const big = 8;
  bar(big, big, -w / 2 - big / 2, h / 2 + sill); bar(big, big, w / 2 + big / 2, h / 2 + sill);
  bar(w, big, 0, sill + h + big / 2); bar(w, big, 0, sill - big / 2);
  bar(0.06, h, 0, sill + h / 2); bar(w, 0.05, 0, sill + h * 0.62);
  g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
}

function decorateShelf(shelf, cfg, rng) {
  const { w } = size(cfg); const P = 0.38, LIFT = 0.06, T = 0.022, BAY = 0.6;
  const palette = ['#d8cbb3', '#a5532f', '#5f6e45', '#2a2826', '#e9e1d2', '#8c6b4f', '#c2a27c'];
  const items = new THREE.Group();
  for (let b = 0; b < cfg.bays; b++) {
    for (let l = 0; l < cfg.levels; l++) {
      const y = LIFT + l * P + T; const cx = -w / 2 + T + b * BAY + (BAY - T) / 2;
      const occupied = l < 2 && (b + l * cfg.bays) < (cfg.doors + cfg.drawers);
      if (occupied) continue;
      const pick = (b * 7 + l * 3 + Math.floor(rng() * 3)) % 5;
      if (l === cfg.levels - 1) { // top: objects only, lower
        if (b % 2 === 0) { const v = vase(VASE_A, ['#2a2826', '#e8e0d3', '#b9603a'][b % 3]); v.position.set(cx - 0.12, y, 0.02); items.add(v); const s = stack(2, rng, palette); s.position.set(cx + 0.1, y, 0); items.add(s); }
        else { const j = vase(JUG, '#d9d0c2'); j.position.set(cx, y, 0); items.add(j); }
        continue;
      }
      if (pick === 0 || pick === 3) { const bk = books(9 + Math.floor(rng() * 6), rng, palette); bk.position.set(cx - 0.25, y, -0.02); items.add(bk); }
      else if (pick === 1) { const bk = books(6, rng, palette); bk.position.set(cx - 0.25, y, -0.02); items.add(bk); const bw = vase(BOWL, '#e6ddce'); bw.position.set(cx + 0.14, y, 0.02); items.add(bw); }
      else if (pick === 2) { const s = stack(4, rng, palette); s.position.set(cx - 0.08, y, 0); items.add(s); const v = vase(VASE_A, '#b9603a', 0.8); v.position.set(cx + 0.16, y, 0); items.add(v); }
      else { const v = vase(JUG, '#2f2b28', 0.9); v.position.set(cx + 0.1, y, 0); items.add(v); }
    }
  }
  shelf.add(items);
}

async function room(scene, { floorW = 9, wallZ = -0.2, wallColor = '#ECE5DA', floorRepeat = 1 } = {}) {
  const floorTex = await texFromURL(renderWood('floor', { w: 2048, h: 2048, planks: 14, plankLen: 0.33, scale: 3 }), floorRepeat); floorTex.anisotropy = 16;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(floorW, floorW), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = wallZ + floorW / 2; floor.receiveShadow = true; scene.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(floorW, 4), new THREE.MeshStandardMaterial({ map: plasterTexture(wallColor), roughness: 0.95 }));
  wall.position.set(0, 2, wallZ); wall.receiveShadow = true; scene.add(wall);
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(floorW, 0.08, 0.015), new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.8 }));
  skirting.position.set(0, 0.04, wallZ + 0.0075); skirting.receiveShadow = true; scene.add(skirting);
  return { floor, wall };
}

// ---- add-on products (small studio objects) --------------------------------------------
function mesh(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; }
const steel = () => new THREE.MeshStandardMaterial({ color: '#8d8a86', metalness: 0.85, roughness: 0.38 });
/** Wall anchor kit: two oak cleats, two powder-coated steel angles, screws and wall plugs. */
function anchorKit(wm) {
  const g = new THREE.Group(), st = steel(), dark = new THREE.MeshStandardMaterial({ color: '#2f2c2a', metalness: 0.4, roughness: 0.5 });
  const plug = new THREE.MeshStandardMaterial({ color: '#e9e3d6', roughness: 0.7 });
  for (const s of [-1, 1]) {
    const cleat = mesh(woodBox(0.16, 0.022, 0.045, 0.003), wm); cleat.position.set(s * 0.1, 0.011, -0.06 + s * 0.01); cleat.rotation.y = s * 0.08; g.add(cleat);
    const a = new THREE.Group();
    { const m1 = mesh(new RoundedBoxGeometry(0.05, 0.003, 0.03, 2, 0.001), dark); m1.position.set(0, 0.0015, 0); a.add(m1); }
    { const m2 = mesh(new RoundedBoxGeometry(0.003, 0.05, 0.03, 2, 0.001), dark); m2.position.set(-0.0235, 0.025, 0); a.add(m2); }
    a.position.set(s * 0.09, 0, 0.06); a.rotation.y = s * 0.5; g.add(a);
  }
  for (let i = 0; i < 4; i++) {
    const sc = mesh(new THREE.CylinderGeometry(0.0022, 0.0018, 0.045, 12).rotateZ(Math.PI / 2), st); sc.position.set(-0.07 + i * 0.03, 0.003, 0.13 + (i % 2) * 0.01); sc.rotation.y = 0.3 - i * 0.12; g.add(sc);
    const hd = mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.002, 16).rotateZ(Math.PI / 2), st); hd.position.copy(sc.position).add(new THREE.Vector3(-0.023 * Math.cos(sc.rotation.y), 0.0015, 0.023 * Math.sin(sc.rotation.y))); hd.rotation.y = sc.rotation.y; g.add(hd);
    const pl = mesh(new THREE.CylinderGeometry(0.004, 0.0032, 0.03, 12).rotateZ(Math.PI / 2), plug); pl.position.set(0.05 + i * 0.022, 0.004, 0.15 - (i % 2) * 0.012); pl.rotation.y = -0.2 + i * 0.1; g.add(pl);
  }
  return g;
}
/** Oil care kit: a tin of hardwax oil, a folded cotton cloth, a fine sanding pad and an oak offcut. */
function careKit(wm) {
  const g = new THREE.Group();
  const tin = new THREE.MeshStandardMaterial({ color: '#e7e1d5', metalness: 0.35, roughness: 0.45 });
  const band = new THREE.MeshStandardMaterial({ color: '#5B3A29', roughness: 0.6 });
  const lid = new THREE.MeshStandardMaterial({ color: '#b9b4ab', metalness: 0.8, roughness: 0.3 });
  const t = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 48), tin); t.position.set(-0.05, 0.05, -0.02); g.add(t);
  const b = mesh(new THREE.CylinderGeometry(0.0505, 0.0505, 0.04, 48), band); b.position.set(-0.05, 0.05, -0.02); g.add(b);
  const l = mesh(new THREE.CylinderGeometry(0.051, 0.051, 0.008, 48), lid); l.position.set(-0.05, 0.103, -0.02); g.add(l);
  const cloth = mesh(new RoundedBoxGeometry(0.13, 0.02, 0.1, 4, 0.008), fabricMaterial('#D9CFBF')); cloth.position.set(0.08, 0.01, 0.04); cloth.rotation.y = 0.35; g.add(cloth);
  const pad = mesh(new RoundedBoxGeometry(0.07, 0.012, 0.045, 3, 0.004), new THREE.MeshStandardMaterial({ color: '#8E4528', roughness: 0.95 })); pad.position.set(0.075, 0.026, 0.035); pad.rotation.y = 0.15; g.add(pad);
  const off = mesh(woodBox(0.14, 0.018, 0.05, 0.002), wm); off.position.set(-0.02, 0.009, 0.1); off.rotation.y = -0.25; g.add(off);
  return g;
}
function mallet(wm) {
  const g = new THREE.Group();
  const head = mesh(woodBox(0.07, 0.07, 0.13, 0.006, 2), wm); head.position.set(0, 0.035, 0); g.add(head);
  const handle = mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.26, 20).rotateX(Math.PI / 2), wm); handle.position.set(0.0, 0.035, 0); handle.rotation.y = Math.PI / 2; handle.position.x = 0.16; g.add(handle);
  return g;
}

// ---- public API ---------------------------------------------------------------------------
window.FG = {
  async wood(name, opts) { return renderWood(name, opts); },

  async studio(kind, { w = 1400, h = 1400, finish = 'natural', fabric = 'oat', cfg, cam, bg = LINEN, transparent = false } = {}) {
    const r = makeRenderer(w, h);
    const scene = new THREE.Scene();
    if (!transparent) scene.background = new THREE.Color(bg);
    envFor(r, scene, 0.75);
    sun(scene, { pos: [-2.5, 4.5, 3.5], intensity: 2.4, box: 2.5, radius: 14 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.2 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const wm = await wood(finish);
    let obj, target, dist, fov = 30;
    if (kind === 'shelf') {
      obj = buildShelf(cfg, shelfMaterials(wm.map, { finish })); const s = size(cfg);
      target = new THREE.Vector3(0, s.h / 2, 0); dist = Math.max(s.w, s.h) * 2.25 + 0.8;
    } else if (kind === 'bench') { obj = buildBench(wm); target = new THREE.Vector3(0, 0.22, 0); dist = 3.4; }
    else if (kind === 'side') { obj = buildSideTable(wm); target = new THREE.Vector3(0, 0.25, 0); dist = 1.75; }
    else if (kind === 'daybed') { obj = buildDaybed(wm, fabricMaterial(FABRIC[fabric])); target = new THREE.Vector3(0, 0.25, 0); dist = 5.3; }
    else if (kind === 'cushion') {
      obj = new THREE.Group();
      ['oat', 'rust', 'fern'].forEach((f, i) => { const c = buildCushion(fabricMaterial(FABRIC[f])); c.position.set((i - 1) * 0.5, 0.25, -Math.abs(i - 1) * 0.12); c.rotation.set(-0.12, (i - 1) * -0.3, (i - 1) * 0.06); obj.add(c); });
      target = new THREE.Vector3(0, 0.26, 0); dist = 3.1;
    }
    else if (kind === 'anchor') { obj = anchorKit(wm); target = new THREE.Vector3(-0.035, 0.015, 0.03); dist = 0.85; }
    else if (kind === 'care') { obj = careKit(wm); target = new THREE.Vector3(0.01, 0.045, 0.02); dist = 0.66; }
    else if (kind === 'assembly') {
      obj = new THREE.Group();
      const c = { bays: 2, levels: 3, finish, doors: 0, drawers: 0 };
      const sh = buildShelf(c, shelfMaterials(wm.map)); sh.position.x = -0.12; obj.add(sh);
      const m = mallet(wm); m.position.set(0.42, 0.035, 0.36); m.rotation.y = -0.9; obj.add(m);
      for (let i = 0; i < 3; i++) { const wdg = mesh(woodBox(0.016, 0.05, 0.05, 0.002, 1), wm); wdg.position.set(0.3 + i * 0.07, 0.008, 0.5 - i * 0.03); wdg.rotation.set(0, 0.4 * i, Math.PI / 2); obj.add(wdg); }
      target = new THREE.Vector3(0.14, 0.36, 0.1); dist = 3.7;
    }
    scene.add(obj);
    const camera = new THREE.PerspectiveCamera(fov, w / h, 0.05, 50);
    const [az, el] = cam ?? [-0.42, 0.16];
    camera.position.set(target.x + Math.sin(az) * dist * Math.cos(el), target.y + Math.sin(el) * dist, Math.cos(az) * dist * Math.cos(el));
    camera.lookAt(target);
    r.render(scene, camera);
    return out(r, transparent ? 'image/png' : 'image/jpeg', 0.92);
  },

  async roomScene(name, { w = 2400, h = 1350, ...over } = {}) {
    const r = makeRenderer(w, h);
    r.toneMappingExposure = 0.9;
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#e4d8c6');
    envFor(r, scene, 0.5);
    const rng = mulberry(name.length * 99 + 7);
    const S = { ...SCENES[name], ...over };
    await room(scene, S.room || {});
    const sunL = sun(scene, S.sun);
    if (S.window) windowCaster(scene, S.window);
    await S.build(scene, rng);
    const camera = new THREE.PerspectiveCamera(S.fov ?? 32, w / h, 0.05, 50);
    camera.position.set(...S.cam); camera.lookAt(new THREE.Vector3(...S.look));
    if (S.shift) camera.setViewOffset(w, h, S.shift[0] * w, S.shift[1] * h, w, h);
    r.render(scene, camera);
    return out(r, 'image/jpeg', 0.93);
  },

  async glb(cfg, finish = cfg.finish) {
    const wm = await wood(finish); wm.map.userData.mimeType = 'image/jpeg';
    setLite(true); const shelf = buildShelf(cfg, shelfMaterials(wm.map, { finish })); setLite(false);
    const scene = new THREE.Scene(); scene.add(shelf);
    const ab = await new GLTFExporter().parseAsync(scene, { binary: true, maxTextureSize: 512 });
    let s = ''; const u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
    return btoa(s);
  },
};

const SCENES = {
  // Hero: left half is quiet wall for the headline; shelf and bench sit right.
  living: {
    room: { wallColor: '#E4D8C6' },
    sun: { pos: [-4.5, 3.4, 3.2], target: [0.6, 1.0, -0.2], intensity: 2.5, color: '#ffe6c7', box: 4.5, radius: 3 },
    window: { x: -2.4, z: 0.9, w: 1.3, h: 1.9, sill: 0.5, rotY: Math.PI / 2 - 0.35 },
    cam: [1.0, 1.15, 4.7], look: [1.0, 0.95, 0], fov: 36, shift: [-0.2, 0],
    async build(scene, rng) {
      const cfg = { bays: 3, levels: 4, finish: 'natural', doors: 1, drawers: 1 };
      const shelf = buildShelf(cfg, shelfMaterials((await wood('natural')).map));
      decorateShelf(shelf, cfg, rng); shelf.position.set(1.15, 0, -0.2 + 0.17 + 0.01); scene.add(shelf);
      const p = plant(rng, { height: 1.6, leaves: 90 }); p.position.set(2.75, 0, 0.25); scene.add(p);
      const side = buildSideTable(await wood('smoked')); side.position.set(2.15, 0, 0.35); scene.add(side);
      const j = vase(JUG, '#2f2b28', 0.9); j.position.set(2.1, 0.5, 0.35); scene.add(j);
      const rug = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.01, 2.0, 1, 0.004), new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }));
      rug.position.set(1.0, 0.005, 1.35); rug.receiveShadow = true; scene.add(rug);
      const art = frame(0.5, 0.66, artTexture()); art.position.set(0.95, 1.22 + 0.33 + 0.12 - 0.02, -0.12); art.rotation.x = -0.06; scene.add(art);
    },
  },
  // Bedroom: daybed + side table, rust bolsters, late light.
  bedroom: {
    room: { wallColor: '#E2D5C2' },
    sun: { pos: [-4, 3.0, 2.6], target: [0, 0.8, -0.2], intensity: 2.5, color: '#ffd9b0', box: 4.5, radius: 3 },
    window: { x: -2.3, z: 0.6, w: 1.2, h: 1.8, sill: 0.55, rotY: Math.PI / 2 - 0.3 },
    cam: [0.4, 1.05, 4.3], look: [0.25, 0.6, 0], fov: 36,
    async build(scene, rng) {
      const db = buildDaybed(await wood('natural'), fabricMaterial(FABRIC.oat)); db.position.set(0.2, 0, 0.3); scene.add(db);
      const c1 = buildCushion(fabricMaterial(FABRIC.rust), 0.45); c1.position.set(-0.35, 0.66, -0.0); c1.rotation.set(-0.35, 0.2, 0.05); scene.add(c1);
      const c2 = buildCushion(fabricMaterial(FABRIC.fern), 0.42); c2.position.set(0.1, 0.64, -0.02); c2.rotation.set(-0.4, -0.15, -0.06); scene.add(c2);
      const side = buildSideTable(await wood('natural')); side.position.set(1.65, 0, 0.2); scene.add(side);
      const bw = vase(BOWL, '#e6ddce'); bw.position.set(1.6, 0.5, 0.15); scene.add(bw);
      const v = vase(VASE_A, '#b9603a'); v.position.set(1.75, 0.5, 0.28); scene.add(v);
      const cfg = { bays: 2, levels: 3, finish: 'natural', doors: 0, drawers: 0 };
      const sh = buildShelf(cfg, shelfMaterials((await wood('natural')).map)); decorateShelf(sh, cfg, rng); sh.position.set(-1.65, 0, -0.02); scene.add(sh);
      const art = frame(0.9, 0.6, artTexture()); art.position.set(0.2, 1.45, -0.18); scene.add(art);
      const p = plant(rng, { height: 1.2 }); p.position.set(2.5, 0, 0.0); scene.add(p);
    },
  },
  // Study: low wide smoked shelf as a credenza.
  study: {
    room: { wallColor: '#DDD0BC' },
    sun: { pos: [-4, 3.6, 3], target: [0, 0.6, -0.2], intensity: 2.5, color: '#ffeacc', box: 4.5, radius: 3 },
    window: { x: -2.2, z: 0.8, w: 1.4, h: 2.0, sill: 0.5, rotY: Math.PI / 2 - 0.4 },
    cam: [0.0, 1.1, 3.9], look: [0.1, 0.6, 0], fov: 36,
    async build(scene, rng) {
      const cfg = { bays: 4, levels: 3, finish: 'smoked', doors: 2, drawers: 2 };
      const sh = buildShelf(cfg, shelfMaterials((await wood('smoked')).map)); decorateShelf(sh, cfg, rng); sh.position.set(0.1, 0, -0.2 + 0.18); scene.add(sh);
      const art = frame(0.7, 0.95, artTexture()); art.position.set(-0.45, 0.84 + 0.48, -0.15); art.rotation.x = -0.05; scene.add(art);
      const p = plant(rng, { height: 1.3 }); p.position.set(1.75, 0, 0.3); scene.add(p);
      const bench = buildBench(await wood('smoked')); bench.position.set(-0.9, 0, 1.0); bench.rotation.y = 0.3; scene.add(bench);
      const c = buildCushion(fabricMaterial(FABRIC.fern), 0.4); c.position.set(-1.1, 0.52, 0.95); c.rotation.set(-1.45, 0.2, 0.3); scene.add(c);
    },
  },
};
