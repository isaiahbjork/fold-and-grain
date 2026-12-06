// Procedural Fold & Grain furniture. Real dimensions in metres; wood UVs are world-scaled
// so the grain never stretches, and runs along each board's longest side.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { parts as shelfParts } from '../lib/shelf.js';

const TEX_ALONG = 2.0, TEX_ACROSS = 1.0; // metres covered by the (non-tiling) 2:1 texture

/** Rounded box whose UVs are projected per face in world units, grain along the long axis. */
let LITE = false; // plain boxes for GLB export (AR files stay small)
export const setLite = (on) => { LITE = on; };
export function woodBox(w, h, d, r = 0.0025, grain = null) {
  const g = LITE ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  const dims = [w, h, d];
  const long = grain ?? dims.indexOf(Math.max(...dims)); // 0 x, 1 y, 2 z
  const lenA = dims[long], lenX = Math.max(...dims.filter((_, i) => i !== long));
  const su = Math.random() * Math.max(0, 1 - lenA / TEX_ALONG) + lenA / TEX_ALONG / 2;
  const sv = Math.random() * Math.max(0, 1 - lenX / TEX_ACROSS) + lenX / TEX_ACROSS / 2;
  for (let i = 0; i < pos.count; i++) {
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const n = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))];
    const face = n.indexOf(Math.max(...n));
    // the axis that is neither the face normal nor the grain becomes "across"
    let across = [0, 1, 2].find((a) => a !== face && a !== long);
    let along = long === face ? [0, 1, 2].find((a) => a !== face && a !== across) : long;
    uv.setXY(i, p[along] / TEX_ALONG + su, p[across] / TEX_ACROSS + sv);
  }
  uv.needsUpdate = true;
  return g;
}

const loader = new THREE.TextureLoader();
const texCache = new Map();
export function woodTexture(url, renderer) {
  if (texCache.has(url)) return texCache.get(url);
  const t = loader.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  texCache.set(url, t);
  return t;
}

/** Contact shading for the shelf grid, computed in the shader from the shelf's own dimensions:
 *  boards darken softly where they meet, and the inside of each cubby darkens towards the back.
 *  Costs a few ALU ops per pixel and no extra pass. Update with setShelfAO(cfg) whenever the size changes. */
export const SHELF_AO = { uX0: { value: -0.9 }, uW: { value: 1.8 }, uH: { value: 1.2 }, uBay: { value: 0.6 }, uP: { value: 0.38 }, uT: { value: 0.022 }, uLift: { value: 0.06 }, uD: { value: 0.34 }, uOn: { value: 1 } };
export function setShelfAO({ w, h }, dim) {
  SHELF_AO.uX0.value = -w / 2; SHELF_AO.uW.value = w; SHELF_AO.uH.value = h;
  if (dim) { SHELF_AO.uBay.value = dim.BAY; SHELF_AO.uP.value = dim.P; SHELF_AO.uT.value = dim.T; SHELF_AO.uLift.value = dim.LIFT; SHELF_AO.uD.value = dim.D; }
}
function withShelfAO(mat) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, SHELF_AO);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAoP; varying vec3 vAoN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvAoP = (modelMatrix * vec4(transformed, 1.0)).xyz; vAoN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vAoP; varying vec3 vAoN;
uniform float uX0, uW, uH, uBay, uP, uT, uLift, uD, uOn;`).replace('#include <map_fragment>', `#include <map_fragment>
{
  float lx = vAoP.x - uX0, ly = vAoP.y - uLift;
  float inX = step(uT * 0.5, lx) * step(lx, uW - uT * 0.5);
  float inY = step(0.0015, ly) * step(vAoP.y, uH - 0.0015);
  float inZ = step(vAoP.z, uD * 0.5 - 0.004);
  float inside = inX * inY * inZ * uOn;
  float cx = mod(lx, uBay); float dx = min(abs(cx - uT), abs(uBay - cx));
  float cy = mod(ly, uP);  float dy = min(abs(cy - uT), abs(uP - cy));
  vec3 n = abs(vAoN);
  float k = n.y * (1.0 - smoothstep(0.0, 0.075, dx)) + n.x * (1.0 - smoothstep(0.0, 0.075, dy));
  float back = mix(0.80, 1.0, smoothstep(-uD * 0.5, uD * 0.45, vAoP.z));
  diffuseColor.rgb *= mix(1.0, (1.0 - 0.30 * k) * back, inside);
}`);
  };
  return mat;
}

/** Reeded fronts, as photographed: a tangent-space normal map of one rounded reed, tiled every 15 mm.
 *  Doors and drawers both run their reeds across the texture's V axis (vertical reeds on doors, horizontal on drawers). */
let _flute;
export function fluteNormal() {
  if (_flute) return _flute;
  const H = 64, c = document.createElement('canvas'); c.width = 4; c.height = H;
  const x = c.getContext('2d'); const img = x.createImageData(4, H);
  for (let j = 0; j < H; j++) {
    const t = (j + 0.5) / H; // 0..1 across one reed; a 12% flat groove between reeds
    const g = 0.06; let slope = 0;
    if (t > g && t < 1 - g) { const u = (t - g) / (1 - 2 * g) * 2 - 1; slope = -u / Math.sqrt(Math.max(0.04, 1 - u * u)) * 0.55; }
    const n = [0, slope, 1]; const l = Math.hypot(...n);
    for (let i = 0; i < 4; i++) { const o = (j * 4 + i) * 4; img.data[o] = 128; img.data[o + 1] = Math.round((n[1] / l * 0.5 + 0.5) * 255); img.data[o + 2] = Math.round((n[2] / l * 0.5 + 0.5) * 255); img.data[o + 3] = 255; }
  }
  x.putImageData(img, 0, 0);
  _flute = new THREE.CanvasTexture(c);
  _flute.wrapS = _flute.wrapT = THREE.RepeatWrapping; _flute.repeat.set(1, 1 / 0.015);
  _flute.colorSpace = THREE.NoColorSpace; _flute.minFilter = THREE.LinearMipmapLinearFilter; _flute.anisotropy = 8;
  _flute.userData.mimeType = 'image/png';
  return _flute;
}

// Each finish is matched to its studio photograph: the texture carries the grain, the tint carries the tone,
// so the 3D and the photos read as the same oiled board (natural is a pale, slightly grey oak, not orange pine).
const TINT = { natural: 0xede4d0, smoked: 0xf2ece6, black: 0xffffff };
export function shelfMaterials(finishTex, { ao = false, finish = 'natural', flutes = true } = {}) {
  const tint = TINT[finish] ?? 0xffffff;
  const mk = (o = {}) => { const m = new THREE.MeshStandardMaterial({ map: finishTex, color: tint, roughness: finish === 'black' ? 0.7 : 0.64, metalness: 0, ...o }); if (ao) withShelfAO(m); return m; };
  const wood = mk();
  const front = flutes ? mk({ normalMap: fluteNormal(), normalScale: new THREE.Vector2(0.9, 0.9) }) : wood;
  // end grain of tenons and wedges reads a shade darker than the faces
  const end = new THREE.MeshStandardMaterial({ map: finishTex, color: new THREE.Color(tint).multiplyScalar(0.84), roughness: 0.72, metalness: 0 });
  return {
    upright: wood, shelf: wood, rail: wood, door: front, drawer: front, tenon: wood, wedge: end,
    peg: new THREE.MeshStandardMaterial({ color: 0x4a3324, roughness: 0.6 }),
    pull: new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 }),
    slot: new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 }),
  };
}

export function partGeometry(part) {
  const [w, h, d] = part.s;
  if (part.kind === 'peg') return new THREE.CylinderGeometry(0.008, 0.008, 0.004, 20).rotateZ(Math.PI / 2);
  if (part.kind === 'pull') return new THREE.CylinderGeometry(0.012, 0.012, 0.004, 28).rotateX(Math.PI / 2);
  if (part.kind === 'slot') return new RoundedBoxGeometry(w, h, d, 2, 0.0055);
  if (part.kind === 'tenon') return woodBox(w, h, d, 0.0015, 2);
  if (part.kind === 'wedge') { // tapered: wider at the top, where it was tapped home
    const g = woodBox(w, h, d, 0.001, 1); const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const t = (pos.getY(i) + h / 2) / h; pos.setZ(i, pos.getZ(i) * (0.6 + 0.4 * t)); }
    pos.needsUpdate = true; g.computeVertexNormals(); return g;
  }
  const grain = part.kind === 'door' || part.kind === 'drawer' ? (part.kind === 'drawer' ? 0 : 1) : null;
  return woodBox(w, h, d, part.kind === 'rail' ? 0.002 : 0.003, grain);
}

/** Static shelf (no animation) for renders and GLB export. */
export function buildShelf(config, mats) {
  const g = new THREE.Group();
  g.name = 'ModuleShelf';
  for (const p of shelfParts(config)) {
    const m = new THREE.Mesh(partGeometry(p), mats[p.kind]);
    m.position.set(...p.p);
    m.name = p.key;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

// ---- the rest of the range ------------------------------------------------------------

/** Upholstery: cloth sheen instead of a plastic highlight, a fine slubbed weave in the colour map and the
 *  bump, and almost no specular. Shared by the daybed, the bolsters and the cushions. */
export function fabricMaterial(color) {
  const t = fabricTexture();
  return new THREE.MeshPhysicalMaterial({
    color, map: t, bumpMap: t, bumpScale: 1.2, roughness: 1, metalness: 0,
    sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.45),
    specularIntensity: 0.15,
  });
}
/** Oiled oak for the rest of the range, tinted like the shelf so every piece reads as the same board. */
export function woodMaterial(tex, finish = 'natural') {
  const tint = { natural: 0xede4d0, smoked: 0xf2ece6, black: 0xffffff }[finish] ?? 0xffffff;
  return new THREE.MeshStandardMaterial({ map: tex, color: tint, roughness: finish === 'black' ? 0.7 : 0.62, metalness: 0 });
}

let _fabric;
function fabricTexture() {
  if (_fabric) return _fabric;
  const N = 512, c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d');
  x.fillStyle = '#f4f1ec';
  x.fillRect(0, 0, N, N);
  // plain weave: warp and weft threads with uneven thickness, plus linen slubs
  let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i += 2) {
    x.fillStyle = `rgba(60,50,40,${0.05 + rnd() * 0.07})`; x.fillRect(0, i, N, 1);
    x.fillStyle = `rgba(60,50,40,${0.04 + rnd() * 0.06})`; x.fillRect(i, 0, 1, N);
  }
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(40,30,20,${0.04 + rnd() * 0.08})`; x.fillRect(rnd() * N, rnd() * N, 6 + rnd() * 26, 1 + (rnd() > 0.7)); }
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(255,255,255,${0.10 + rnd() * 0.15})`; x.fillRect(rnd() * N, rnd() * N, 5 + rnd() * 18, 1); }
  _fabric = new THREE.CanvasTexture(c);
  _fabric.wrapS = _fabric.wrapT = THREE.RepeatWrapping;
  _fabric.colorSpace = THREE.SRGBColorSpace; _fabric.anisotropy = 8;
  return _fabric;
}

/** A dense rounded box with soft, upholstered faces: rounded edges, a slight crown on top, sides that
 *  bulge a little, and low wrinkles. UVs are world-scaled (1 unit = 25 cm of cloth). */
function softBox(w, h, d, { r = 0.04, crown = 0.008, bulge = 0.006, wrinkle = 0.0035, seed = 1, seg = [48, 6, 24] } = {}) {
  const g = new THREE.BoxGeometry(w, h, d, ...seg);
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  const hw = w / 2, hh = h / 2, hd = d / 2, v = new THREE.Vector3(), inner = new THREE.Vector3();
  const n2 = (a, b) => Math.sin(a * 7.1 + seed) * Math.cos(b * 5.3 - seed) + 0.5 * Math.sin(a * 17.3 + b * 11.1 + seed * 2);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
    uv.setXY(i, (ny > 0.5 ? v.x : nx > 0.5 ? v.z : v.x) / 0.25, (ny > 0.5 ? v.z : v.y) / 0.25);
    inner.set(THREE.MathUtils.clamp(v.x, -hw + r, hw - r), THREE.MathUtils.clamp(v.y, -hh + r, hh - r), THREE.MathUtils.clamp(v.z, -hd + r, hd - r));
    const dir = v.clone().sub(inner); const len = dir.length();
    if (len > 1e-6) v.copy(inner).addScaledVector(dir.divideScalar(len), r);
    const fx = v.x / hw, fz = v.z / hd, fy = v.y / hh;
    if (v.y > 0) v.y += crown * (1 - fx ** 4) * (1 - fz ** 4) * Math.max(0, fy) + wrinkle * n2(v.x, v.z) * Math.max(0, fy);
    const side = 1 - fy * fy;
    v.x += Math.sign(v.x) * bulge * side * (Math.abs(fx) > 0.9 ? 1 : 0.4) * (1 - fz ** 6);
    v.z += Math.sign(v.z) * bulge * side * (Math.abs(fz) > 0.9 ? 1 : 0.4) * (1 - fx ** 6);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Bolster: a cylinder with softly rounded ends and a little slack in the cover. Lies along z. */
function bolsterGeo(len, rad) {
  const pts = [], er = rad * 0.35, n = 10;
  pts.push(new THREE.Vector2(0.0001, -len / 2));
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI / 2; pts.push(new THREE.Vector2(rad - er + Math.cos(a) * er, -len / 2 + er + Math.sin(a) * er)); }
  for (let i = 1; i < 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(rad * (1 + 0.025 * Math.sin(t * Math.PI)), -len / 2 + er + t * (len - 2 * er))); }
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push(new THREE.Vector2(rad - er + Math.cos(a) * er, len / 2 - er + Math.sin(a) * er)); }
  pts.push(new THREE.Vector2(0.0001, len / 2));
  const g = new THREE.LatheGeometry(pts, 48);
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (2 * Math.PI * rad) / 0.25, pos.getY(i) / 0.25);
  g.rotateX(Math.PI / 2);
  return g;
}

function add(g, geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}

/** Low Bench: slab top on two slab legs, a stretcher wedged through both. 120 × 44 × 36 cm */
export function buildBench(wood) {
  const g = new THREE.Group(); g.name = 'LowBench';
  const T = 0.028, W = 1.2, H = 0.44, D = 0.36;
  add(g, woodBox(W, T, D, 0.004), wood, 0, H - T / 2, 0);
  for (const s of [-1, 1]) add(g, woodBox(T, H - T, D - 0.04, 0.003, 1), wood, s * (W / 2 - 0.12), (H - T) / 2, 0);
  add(g, woodBox(W - 0.18, 0.07, T, 0.003), wood, 0, 0.13, 0);
  for (const s of [-1, 1]) add(g, woodBox(0.016, 0.05, 0.05, 0.002, 1), wood, s * (W / 2 - 0.12 + (s > 0 ? 0.028 : -0.028)), 0.13, 0);
  return g;
}

/** Side Table: square top on two half-lapped slabs that cross. 45 × 50 × 45 cm */
export function buildSideTable(wood) {
  const g = new THREE.Group(); g.name = 'SideTable';
  const T = 0.024, S = 0.45, H = 0.5;
  add(g, woodBox(S, T, S, 0.004), wood, 0, H - T / 2, 0);
  add(g, woodBox(S - 0.08, H - T, T, 0.003, 1), wood, 0, (H - T) / 2, 0);
  add(g, woodBox(T, H - T, S - 0.08, 0.003, 1), wood, 0, (H - T) / 2, 0);
  return g;
}

/** Daybed, as photographed: a low oak platform (a 9 cm apron) on six square legs set in from the ends and
 *  the front, a 15 cm mattress that sits inside the frame's footprint, and two bolsters across the ends.
 *  200 × 90 cm, seat at 42 cm. */
export function buildDaybed(wood, fabric) {
  const g = new THREE.Group(); g.name = 'Daybed';
  const W = 2.0, D = 0.9, T = 0.028, APRON = 0.09, TOP = 0.27; // top of the apron
  for (const z of [-1, 1]) add(g, woodBox(W, APRON, T, 0.003), wood, 0, TOP - APRON / 2, z * (D / 2 - T / 2));
  for (const x of [-1, 1]) add(g, woodBox(T, APRON, D - 2 * T, 0.003), wood, x * (W / 2 - T / 2), TOP - APRON / 2, 0);
  const LEG = 0.055, LEGH = TOP - APRON + 0.01;
  for (const x of [-1, 0, 1]) for (const z of [-1, 1]) add(g, woodBox(LEG, LEGH, LEG, 0.003, 1), wood, x * (W / 2 - 0.16), LEGH / 2, z * (D / 2 - 0.075));
  add(g, woodBox(W - 2 * T, 0.018, D - 2 * T, 0.001), wood, 0, TOP - 0.03, 0); // slatted deck, mostly hidden
  const mat = add(g, softBox(W - 0.03, 0.15, D - 0.03, { r: 0.045, crown: 0.01, bulge: 0.007, wrinkle: 0.003, seed: 2 }), fabric, 0, TOP - 0.018 + 0.075, 0);
  mat.name = 'Mattress';
  const bol = bolsterGeo(D - 0.14, 0.1);
  for (const x of [-1, 1]) { const b = add(g, bol, fabric, x * (W / 2 - 0.15), TOP - 0.018 + 0.15 + 0.095, 0); b.name = 'Bolster'; }
  return g;
}

/** Textile cushion, 50 × 50 cm, piped edge implied by a soft bevel. */
export function buildCushion(fabric, s = 0.5) {
  const g = new THREE.Group(); g.name = 'Cushion';
  const geo = new RoundedBoxGeometry(s, s, 0.16, 8, 0.075);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (s / 2), y = p.getY(i) / (s / 2);
    const pinch = 1 - 0.55 * Math.max(Math.abs(x), Math.abs(y)) ** 3;
    p.setZ(i, p.getZ(i) * pinch);
  }
  geo.computeVertexNormals();
  add(g, geo, fabric, 0, 0, 0);
  return g;
}
