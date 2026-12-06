// Procedural oak / ash grain, rendered once in a fragment shader and saved as JPEG.
// Tools-only: the storefront ships the baked JPEGs, never this generator.
import * as THREE from 'three';

const frag = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform vec3 cLight; uniform vec3 cDark; uniform vec3 cPore;
uniform float uRings; uniform float uSeed; uniform float uFleck; uniform float uScale;
uniform float uPlanks; uniform float uPlankLen; uniform vec2 uStretch;
varying vec2 vUv;
float h(vec2 p){ p = fract(p*vec2(123.34,456.21)+uSeed); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),u.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n(p); p*=2.03; a*=.5; } return v; }
vec3 board(vec2 uv, float id){
  // x runs along the grain (board length), y across it
  float s = id*17.13;
  vec2 p = uv*uScale*uStretch;
  float warp = fbm(vec2(p.x*.25+s, p.y*.9))*1.6 + fbm(vec2(p.x*.05, p.y*.3+s))*2.4;
  float r = p.y*uRings + warp*1.2;
  float ring = fract(r);
  float late = smoothstep(.62,.86,ring) * (1.-smoothstep(.93,1.,ring));
  vec3 col = mix(cLight, cDark, late*.75);
  // fine fibre streaks along the grain
  float fib = n(vec2(p.x*1.2+s, r*14.)) * .6 + n(vec2(p.x*3., r*40.)) * .4;
  col *= .9 + .2*fib;
  // ring-porous oak: pores crowd the earlywood
  float pore = n(vec2(p.x*7.+s, r*55.));
  float early = 1.-smoothstep(.05,.35,ring);
  col = mix(col, cPore, smoothstep(.62,.9,pore)*(.25+.6*early));
  // medullary flecks: short, thin, lighter, along the grain
  float fl = n(vec2(p.x*2.2+s*3., r*9.));
  fl = smoothstep(.86,.97,fl) * uFleck;
  col = mix(col, cLight*1.07, fl*.45);
  col *= .93 + .14*fbm(p*vec2(.12,.4)+s);
  return col;
}
void main(){
  vec2 uv = vUv;
  if (uPlanks > 0.) {
    float row = floor(uv.y*uPlanks);
    float off = h(vec2(row, 3.1))*uPlankLen;
    float col = floor((uv.x+off)*1./uPlankLen);
    float id = row*31. + col;
    vec2 local = vec2(fract((uv.x+off)/uPlankLen), fract(uv.y*uPlanks));
    vec3 c = board(vec2(uv.x*2.+id, uv.y*uPlanks*.3 + id*.37), id);
    c *= .9 + .2*h(vec2(id, 7.7));
    float seam = smoothstep(0.,.006,local.y)*smoothstep(1.,.994,local.y);
    float end = smoothstep(0.,.002,local.x)*smoothstep(1.,.998,local.x);
    c *= mix(.55, 1., seam*end);
    gl_FragColor = vec4(c,1.);
  } else {
    gl_FragColor = vec4(board(uv, 0.), 1.);
  }
}`;

const FINISHES = {
  natural: { light: '#d4b08a', dark: '#b08861', pore: '#7a5534', rings: 9, fleck: 1 },
  smoked: { light: '#86603f', dark: '#563b28', pore: '#3a281c', rings: 9, fleck: .8 },
  black: { light: '#423c37', dark: '#221f1d', pore: '#121110', rings: 7, fleck: 0 },
  floor: { light: '#d8bf9e', dark: '#c0a07b', pore: '#8f714f', rings: 6, fleck: .6 },
  macro: { light: '#dcb68b', dark: '#b6875a', pore: '#6f4b2d', rings: 7, fleck: 1.2 },
};

const v3 = (hex) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

export function renderWood(name, { w = 1024, h = 1024, scale = 4, planks = 0, plankLen = .5, seed = .37, stretch = [1, 1] } = {}) {
  const f = FINISHES[name];
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const r = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true });
  const mat = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: frag,
    uniforms: {
      uRes: { value: new THREE.Vector2(w, h) },
      cLight: { value: v3(f.light) }, cDark: { value: v3(f.dark) }, cPore: { value: v3(f.pore) },
      uRings: { value: f.rings }, uSeed: { value: seed }, uFleck: { value: f.fleck }, uScale: { value: scale },
      uPlanks: { value: planks }, uStretch: { value: new THREE.Vector2(...stretch) }, uPlankLen: { value: plankLen },
    },
  });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  r.render(scene, new THREE.Camera());
  const url = canvas.toDataURL('image/jpeg', 0.86);
  r.dispose();
  return url;
}
