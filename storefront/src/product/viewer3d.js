// Product 3D view for the bench, daybed and side table (the cushion has photographs only).
// Same procedural geometry as the renders; finish and fabric are swapped on the live materials,
// so every option on the page recolours the model instantly. Loaded only when "3D" is pressed.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildBench, buildDaybed, buildSideTable, fabricMaterial, woodMaterial } from '../three/furniture.js';

export const FABRIC_3D = { oat: '#C4B59C', rust: '#8A4024', fern: '#4A5736' };
const FRAME = {
  'low-bench': { target: [0, 0.22, 0], dist: 3.0 },
  daybed: { target: [0, 0.26, 0], dist: 4.6 },
  'side-table': { target: [0, 0.25, 0], dist: 1.7 },
  'textile-cushion': { target: [0, 0.25, 0], dist: 2.1 },
};

export async function createProductStage(host, handle, state, { texURL = (f) => `./textures/oak-${f}.jpg`, reduced = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Interactive 3D view. Drag to turn it. It changes with the finish and fabric you pick.');
  host.append(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' }); } catch { canvas.remove(); return null; }
  const coarse = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.88;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#EEE8DE');
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.62;
  scene.add(new THREE.HemisphereLight('#f6efe6', '#cbbba6', 0.35));
  const sun = new THREE.DirectionalLight('#fff3e6', 1.8); sun.position.set(-3.6, 3.8, 2.2); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 12 });
  sun.shadow.radius = 12; sun.shadow.blurSamples = 16; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.01; scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.14 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const loader = new THREE.TextureLoader(); const tex = {};
  const loadTex = (f) => tex[f] || (tex[f] = new Promise((res) => loader.load(texURL(f), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; res(t); }, undefined, () => res(null))));
  const wood = woodMaterial(await loadTex(state.finish || 'natural'), state.finish || 'natural');
  const fabric = fabricMaterial(FABRIC_3D[state.fabric || 'oat']);

  let obj;
  if (handle === 'low-bench') obj = buildBench(wood);
  else if (handle === 'side-table') obj = buildSideTable(wood);
  else obj = buildDaybed(wood, fabric);
  scene.add(obj);

  const f = FRAME[handle] || FRAME['low-bench'];
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
  const target = new THREE.Vector3(...f.target);
  camera.position.set(target.x - f.dist * 0.55, target.y + f.dist * 0.42, target.z + f.dist * 0.72);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, enableZoom: false, minPolarAngle: 0.7, maxPolarAngle: 1.5, rotateSpeed: 0.7 });
  controls.target.copy(target);
  canvas.style.touchAction = 'pan-y'; // vertical swipes still scroll the page
  // frame the piece from its own bounds, so every product sits centred whatever the stage's shape
  const sphere = new THREE.Box3().setFromObject(obj).getBoundingSphere(new THREE.Sphere());
  target.copy(sphere.center); controls.target.copy(target);
  const DIR = new THREE.Vector3(-0.55, 0.3, 0.78).normalize();
  const frame = () => { const fv = THREE.MathUtils.degToRad(camera.fov); const fh = 2 * Math.atan(Math.tan(fv / 2) * camera.aspect); camera.position.copy(target).addScaledVector(DIR, (sphere.radius / Math.sin(Math.min(fv, fh) / 2)) * 1.06); };

  let running = false, visible = true, last = performance.now();
  const loop = () => { controls.update(); renderer.render(scene, camera); if (performance.now() - last < 900) requestAnimationFrame(loop); else running = false; };
  const kick = () => { last = performance.now(); if (!running && visible && !document.hidden) { running = true; requestAnimationFrame(loop); } };
  controls.addEventListener('change', kick);
  const resize = () => { const { width, height } = host.getBoundingClientRect(); if (!width) return; renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); frame(); kick(); };
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(host);
  resize();
  if (!reduced) { // a short settle turn so it reads as 3D
    const a0 = performance.now();
    const spin = () => { const t = Math.min(1, (performance.now() - a0) / 1400); obj.rotation.y = -0.5 * (1 - (1 - t) ** 3) + 0.5; kick(); if (t < 1) requestAnimationFrame(spin); };
    obj.rotation.y = 0.5; requestAnimationFrame(spin);
  }

  return {
    async set({ finish, fabric: fab }) {
      if (finish) { const t = await loadTex(finish); if (t) { const m = woodMaterial(t, finish); wood.map = t; wood.color.copy(m.color); wood.roughness = m.roughness; wood.needsUpdate = true; } }
      if (fab && FABRIC_3D[fab]) { fabric.color.set(FABRIC_3D[fab]); fabric.sheenColor.set(FABRIC_3D[fab]).lerp(new THREE.Color('#ffffff'), 0.45); }
      kick();
    },
  };
}
