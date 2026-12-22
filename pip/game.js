// Pip's Big Swim – an original underwater adventure for Offline Arcade.
// A little fish escapes its aquarium and swims through six ocean worlds. Models built in Blender (see fishgame/blend), game in three.js.
import { THREE, $, V3, C, clamp, lerp, rnd, T, store, engine, cnv, ctex, particles, audio, toast, ICO, hubButtons, soundButton, qualityButton } from '../lib/kit.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeMusic2 } from '../lib/music2.js';
import { PIP as PIP_TH } from '../lib/music-themes.js';

const S = store('pip-save', { un: 1, stars: [], tut: 0, pearls: 0, best: [] }); if (!S.stars) S.stars = []; if (!S.best) S.best = [];
const A = audio(S); const MUS = makeMusic2(A, S, PIP_TH);
const TAU = Math.PI * 2, pick = a => a[Math.floor(Math.random() * a.length)], sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ================= levels ================= */
const LV = [
  { k: 'tank', he: 'האקווריום', en: 'The Aquarium', ic: '🏠', len: 290, sp: 12.5, mus: 'tank', bg: '#2fa8c4', fog: '#3aaec8', fd: .02, hemiS: '#fff6e0', hemiG: '#3a8a8a', sun: '#fff0d0', sunI: 2.2, caus: 1.1, floor: 'gravel', snow: '#ffffff', ev: [], hide: 'castle', danger: 'paw',
    schools: ['guppy', 'neon'], obs: ['prey', 'prey', 'friend', 'current', 'plants', 'plants', 'blocker', 'ship', 'arch', 'bubbles', 'diver'] },
  { k: 'reef', he: 'שונית האלמוגים', en: 'Coral Reef', ic: '🪸', len: 700, sp: 14, mus: 'reef', bg: '#12a2c4', fog: '#169cc0', fd: .02, hemiS: '#d8f6ff', hemiG: '#1a6a7a', sun: '#ffffff', sunI: 2.0, caus: 1.3, floor: 'sand', snow: '#e8ffff', ev: [], hide: 'anemone', danger: 'shark',
    schools: ['tang', 'parrot', 'butterfly'], obs: ['prey', 'prey', 'friend', 'current', 'whirl', 'split', 'coral', 'coral', 'puffer', 'lion', 'jelly', 'urchins', 'turtle', 'puffer'] },
  { k: 'kelp', he: 'יער האצות', en: 'Kelp Forest', ic: '🌿', len: 740, sp: 14.5, mus: 'kelp', bg: '#2a8a66', fog: '#2c8a6c', fd: .026, hemiS: '#f6ffd0', hemiG: '#1a5a3a', sun: '#fff2b0', sunI: 2.4, caus: 1.0, floor: 'rock', snow: '#f4ffe0', ev: [], hide: 'cave', danger: 'shark',
    schools: ['tang', 'guppy'], obs: ['prey', 'prey', 'friend', 'current', 'whirl', 'split', 'kelp', 'kelp', 'sunfish', 'jelly', 'sword', 'puffer'] },
  { k: 'wreck', he: 'הספינה הטבועה', en: 'The Shipwreck', ic: '⚓', len: 780, sp: 15.2, mus: 'wreck', bg: '#1d5266', fog: '#1f5468', fd: .03, hemiS: '#cfeeff', hemiG: '#1a3040', sun: '#d8f0ff', sunI: 1.8, caus: .8, floor: 'dark', snow: '#cfefff', ev: [], hide: 'cave', danger: 'hammer',
    schools: ['barracuda'], obs: ['prey', 'prey', 'friend', 'current', 'whirl', 'split', 'wreck', 'anchor', 'eel', 'lion', 'barra', 'octo', 'sword'] },
  { k: 'deep', he: 'התהום החשוכה', en: 'The Dark Deep', ic: '🌑', len: 800, sp: 15.2, mus: 'deep', bg: '#030916', fog: '#040c1c', fd: .05, hemiS: '#3a5a9a', hemiG: '#05080f', sun: '#6a8aff', sunI: .4, caus: 0, floor: 'silt', snow: '#7ffcff', ev: [], hide: 'cave', danger: 'shark', dark: 1,
    schools: ['lantern'], obs: ['prey', 'prey', 'friend', 'current', 'whirl', 'angler', 'angler', 'jelly', 'blob', 'vent'] },
  { k: 'ice', he: 'מתחת לקרח', en: 'Under the Ice', ic: '🧊', len: 840, sp: 16, mus: 'ice', bg: '#2a86c0', fog: '#2f8cc4', fd: .024, hemiS: '#e8f8ff', hemiG: '#1a4a7a', sun: '#eaf8ff', sunI: 1.8, caus: .9, floor: 'ice', snow: '#ffffff', ev: [], hide: 'icecave', danger: 'shark', ice: 1,
    schools: ['neon'], obs: ['prey', 'prey', 'friend', 'current', 'split', 'icicles', 'icicles', 'narwhal', 'jelly', 'puffer'] },
];
const LN = i => T(LV[i].he, LV[i].en);

/* ================= engine & scene ================= */
const E = engine(S, { fov: 62, far: 240, bloom: [.5, .6, .82], exposure: .92, vignette: .26, sat: 1.12, prHigh: 2 });
const { scene, camera, renderer } = E;
const hemi = new THREE.HemisphereLight('#ffffff', '#336677', 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(6, 30, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
{ const c = sun.shadow.camera; c.left = -14; c.right = 14; c.top = 18; c.bottom = -18; c.near = 1; c.far = 60; } sun.shadow.bias = -.0015; scene.add(sun, sun.target);
const lamp = new THREE.PointLight('#bfefff', 0, 14, 1.6); scene.add(lamp);
scene.fog = new THREE.FogExp2('#6cc6d4', .02);
const U = { uT: { value: 0 }, uCaus: { value: 1 }, uCam: { value: new THREE.Vector3() } };

/* caustics injected into standard materials (floor, rocks, props) */
const CAUS = `
float causF(vec2 p, float t){ vec2 q=p*.42; float c=0.; for(int i=0;i<3;i++){ float fi=float(i); q+=vec2(sin(q.y*1.7+t*.9+fi*1.3),cos(q.x*1.5-t*.7+fi*2.1))*.55; c+=abs(sin(q.x*2.1+q.y*1.6+t*.6+fi)); } return pow(max(0.,1.-c/3.),3.)*2.2; }`;
function causify(m, k = 1) {
  m.onBeforeCompile = sh => { sh.uniforms.uT = U.uT; sh.uniforms.uCaus = U.uCaus;
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP=(modelMatrix*vec4(transformed,1.)).xyz;\n#ifdef USE_INSTANCING\n vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#endif');
    sh.fragmentShader = 'uniform float uT; uniform float uCaus; varying vec3 vWP;' + CAUS + '\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 float cz=causF(vWP.xz,uT)*uCaus*${k.toFixed(2)}*clamp(normal.y*.5+.6,0.,1.)*smoothstep(-2.,6.,14.-vWP.y)*smoothstep(0.,1.,1.);
 totalEmissiveRadiance+=diffuseColor.rgb*cz*.3;`); };
  m.customProgramCacheKey = () => 'caus' + k; return m;
}
/* swimming wave for every fish model: tail (negative local z) sways side to side */
function swimify(m, amp = .22, freq = 7, len = 1.6, key = '') {
  m.userData.amp = { value: amp }; m.userData.freq = { value: freq };
  m.onBeforeCompile = sh => { sh.uniforms.uT = U.uT; sh.uniforms.uAmp = m.userData.amp; sh.uniforms.uFreq = m.userData.freq;
    sh.vertexShader = 'uniform float uT; uniform float uAmp; uniform float uFreq;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
 vec4 ipos=modelMatrix[3];
#ifdef USE_INSTANCING
 ipos=modelMatrix*instanceMatrix[3];
#endif
 float ph=ipos.x*.9+ipos.z*.37+ipos.y*.5;
 float kk=smoothstep(${(len * .25).toFixed(2)},${(-len * .75).toFixed(2)},transformed.z);
 transformed.x+=sin(uT*uFreq+transformed.z*1.7+ph)*uAmp*kk*kk + sin(uT*uFreq*.5+ph)*uAmp*.15;`); };
  m.customProgramCacheKey = () => 'swim' + len + key; return m;
}

/* ================= textures ================= */
function tex(w, h, f, rx = 1, ry = 1) { const c = cnv(w, h), x = c.getContext('2d'); f(x, w, h); const t = ctex(c, rx, ry); t.anisotropy = 4; return t; }
const FLOORT = {
  gravel: () => tex(512, 512, (x, w, h) => { x.fillStyle = '#9a8a74'; x.fillRect(0, 0, w, h); const P = ['#e0507e', '#2e9ae0', '#e8b42a', '#58b850', '#8060e0', '#d8d8e4', '#e8702a'];
    for (let i = 0; i < 1400; i++) { const r = 4 + Math.random() * 9; x.fillStyle = P[i % P.length]; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, r, r * .8, Math.random() * 3, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1.5, 0, TAU); x.fill(); } }, 14, 60),
  sand: () => tex(512, 512, (x, w, h) => { x.fillStyle = '#d6c08c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(200,170,120,${.15 + Math.random() * .15})`; x.lineWidth = 6; x.beginPath(); const y = Math.random() * h; x.moveTo(0, y); for (let k = 0; k <= 8; k++) x.lineTo(k * 64, y + Math.sin(k + i) * 10); x.stroke(); }
    for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${150 + Math.random() * 100},${130 + Math.random() * 90},90,.25)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 8, 30),
  rock: () => tex(512, 512, (x, w, h) => { x.fillStyle = '#6a6a4a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const r = 3 + Math.random() * 10; x.fillStyle = `hsl(${50 + Math.random() * 50},${12 + Math.random() * 14}%,${30 + Math.random() * 18}%)`; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, r, r * .7, Math.random() * 3, 0, TAU); x.fill(); } }, 8, 30),
  dark: () => tex(512, 512, (x, w, h) => { x.fillStyle = '#6a6250'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${60 + Math.random() * 80},${60 + Math.random() * 70},${50 + Math.random() * 40},.35)`; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }, 8, 30),
  silt: () => tex(512, 512, (x, w, h) => { x.fillStyle = '#1a1e2a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(80,100,140,${Math.random() * .3})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }, 8, 30),
  ice: () => tex(512, 512, (x, w, h) => { x.fillStyle = '#9ac8e8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 80; i++) { x.strokeStyle = `rgba(140,190,230,${.2 + Math.random() * .3})`; x.lineWidth = 1 + Math.random() * 3; x.beginPath(); let px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += rnd(-60, 60); py += rnd(-60, 60); x.lineTo(px, py); } x.stroke(); } }, 8, 30),
};
const glowT = tex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
const bubT = tex(64, 64, (x, w) => { x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 26, 0, TAU); x.stroke(); x.fillStyle = 'rgba(255,255,255,.18)'; x.fill(); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(22, 20, 7, 4, -.7, 0, TAU); x.fill(); });
glowT.wrapS = glowT.wrapT = bubT.wrapS = bubT.wrapT = THREE.ClampToEdgeWrapping;

/* ================= model loading ================= */
const MODELS = {}, SPEC = {
  pip: [.2, 8, 1.4], guppy: [.24, 9, 1.0], neon: [.18, 10, 1.0], tang: [.16, 6, 1.3], parrot: [.16, 5, 1.5], butterfly: [.14, 7, 1.0], lion: [.14, 4, 1.4], puffer: [.08, 7, 1.0],
  sunfish: [.08, 2.5, 1.6], shark: [.5, 3, 3.0], hammer: [.45, 3, 2.8], angler: [.12, 5, 1.2], lantern: [.18, 9, .9], blob: [.06, 3, 1.1], sword: [.2, 6, 1.8], barracuda: [.2, 6, 2.0], narwhal: [.35, 2.5, 2.8], dolphin: [.3, 3, 2.4],
};
const NAMES = ['ship', 'ruins', 'diver', 'pip', 'guppy', 'neon', 'tang', 'parrot', 'butterfly', 'lion', 'puffer', 'sunfish', 'shark', 'hammer', 'angler', 'lantern', 'blob', 'sword', 'barracuda', 'narwhal', 'dolphin', 'turtle', 'octopus', 'eel', 'paw', 'castle', 'chest', 'brain', 'branch', 'fan', 'anemone', 'clam', 'starfish', 'anchor', 'wreck'];
async function loadModels(onP) {
  const L = new GLTFLoader(); let n = 0;
  await Promise.all(NAMES.map(k => new Promise(res => L.load('pip/m/' + k + '.glb', g => {
    const root = g.scene; root.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
      const m = o.material; if (o.geometry.attributes.color) m.vertexColors = true;
      if (m.emissive && m.emissiveIntensity > 0 && m.emissive.r + m.emissive.g + m.emissive.b > .1) m.toneMapped = false;
      if (SPEC[k]) swimify(m, SPEC[k][0], SPEC[k][1], SPEC[k][2], k); else causify(m, .6);
    });
    MODELS[k] = root; onP(++n / NAMES.length); res();
  }, undefined, () => { MODELS[k] = new THREE.Group(); onP(++n / NAMES.length); res(); }))));
}
function model(k, s = 1) { const o = MODELS[k].clone(); o.scale.setScalar(s); return o; }
/* hero gets its own materials so its swim speed can change */
function heroModel() { const o = MODELS.pip.clone(); o.traverse(m => { if (m.isMesh) { const mm = m.material.clone(); swimify(mm, .2, 8, 1.4, 'hero'); m.material = mm; } }); return o; }
const heroMats = [];

/* ================= world ================= */
const W = { g: null, objs: [], pools: [], lv: 0, L: LV[0] };
const LANE = { x: 4.2, y0: 1.1, y1: 8.6 };
const R = { rng: Math.random };
const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); W.g.add(o); return o; };
/* instanced pool with ring-buffer reuse (old instances are always far behind the fish) */
class Pool { constructor(geo, mat, n, shadow = false) { this.m = new THREE.InstancedMesh(geo, mat, n); this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.n = n; this.i = 0; this.m.count = 0; this.m.castShadow = shadow; this.m.receiveShadow = true; this.m.frustumCulled = false; W.g.add(this.m); W.pools.push(this); }
  put(mtx) { const i = this.i % this.n; this.m.setMatrixAt(i, mtx); this.i++; this.m.count = Math.min(this.n, this.i); this.m.instanceMatrix.needsUpdate = true; return i; }
  hide(i) { this.m.setMatrixAt(i, ZERO); this.m.instanceMatrix.needsUpdate = true; } }
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), SC3 = new THREE.Vector3(), P3 = new THREE.Vector3();
const mtx = (x, y, z, s = 1, ry = 0, rx = 0, rz = 0, sy = s, sz = s) => M4.compose(P3.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), SC3.set(s, sy, sz));

/* kelp ribbon geometry (sways in the shader, per instance) */
function kelpGeo(h = 1, seg = 14) {
  const parts = []; const stem = new THREE.CylinderGeometry(.05, .08, h, 6, seg, true); stem.translate(0, h / 2, 0); parts.push(stem);
  for (let i = 2; i < seg; i++) { const y = i / seg * h, s = .42 * (1 - i / seg * .4); const lf = new THREE.PlaneGeometry(s * .55, s * 1.4, 1, 3); lf.translate(s * .3, 0, 0); lf.rotateZ(-.5); lf.rotateY(i * 2.4); lf.translate(0, y, 0); parts.push(lf); }
  const g = mergeGeometries(parts.map(p => p.toNonIndexed ? (p.index ? p.toNonIndexed() : p) : p)); return g;
}
function swayMat(col, opt = {}) { const m = new THREE.MeshStandardMaterial(Object.assign({ color: C(col), roughness: .6, side: THREE.DoubleSide }, opt));
  m.onBeforeCompile = sh => { sh.uniforms.uT = U.uT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
 vec4 ip=vec4(0.,0.,0.,1.);
#ifdef USE_INSTANCING
 ip=instanceMatrix[3];
#endif
 float hy=max(0.,position.y); float sw=sin(uT*1.3+ip.x*.5+ip.z*.3+hy*.35)*.12*hy+sin(uT*2.1+ip.z+hy)*.04*hy;
 transformed.x+=sw; transformed.z+=cos(uT*1.1+ip.x+hy*.3)*.05*hy;`); };
  m.customProgramCacheKey = () => 'sway' + col; return m; }
function kelpSway(x, z, y) { return Math.sin(U.uT.value * 1.3 + x * .5 + z * .3 + y * .35) * .12 * y; }

function rockGeo() { const g = new THREE.IcosahedronGeometry(1, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = P3.fromBufferAttribute(p, i); const n = 1 + Math.sin(v.x * 3.1) * .12 + Math.sin(v.y * 4.3 + v.z * 2) * .1 + Math.cos(v.z * 3.7) * .1; p.setXYZ(i, v.x * n, v.y * n * .8, v.z * n); } g.computeVertexNormals(); return g; }
const GEO = { rock: rockGeo(), pearl: new THREE.SphereGeometry(.2, 16, 12), kelp: null, plant: null, urchin: null, stalk: new THREE.CylinderGeometry(.18, .24, 1, 10, 1), ice: new THREE.ConeGeometry(.5, 1, 7, 1), cone: new THREE.ConeGeometry(.5, 1, 6) };
GEO.kelp = kelpGeo(1, 16);
{ const parts = [new THREE.IcosahedronGeometry(.32, 1)]; for (let i = 0; i < 40; i++) { const c = new THREE.ConeGeometry(.04, .5, 4); c.translate(0, .45, 0); const d = new THREE.Vector3(rnd(-1, 1), rnd(-.2, 1), rnd(-1, 1)).normalize(); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); parts.push(c.index ? c.toNonIndexed() : c); }
  GEO.urchin = mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p)); }

function buildWorld(i) {
  if (W.g) { scene.remove(W.g); W.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); }
  W.g = new THREE.Group(); scene.add(W.g); W.objs = []; W.pools = []; W.lv = i; const L = W.L = LV[i]; W.pearlsN = 0; W.pearls = [];
  scene.background = C(L.bg); scene.fog.color.set(L.fog); scene.fog.density = L.fd; hemi.color.set(L.hemiS); hemi.groundColor.set(L.hemiG); hemi.intensity = L.dark ? .55 : 1.1;
  sun.color.set(L.sun); sun.intensity = L.sunI; U.uCaus.value = L.caus; lamp.intensity = L.dark ? 7 : 0;
  E.bloom.strength = L.dark ? .95 : .55; E.grade.uniforms.uVig.value = L.dark ? .5 : .26;
  const len = L.len + 400;
  // floor
  const fg = new THREE.PlaneGeometry(90, len + 200, 60, Math.round(len / 6)); fg.rotateX(-Math.PI / 2); const fp = fg.attributes.position;
  for (let k = 0; k < fp.count; k++) { const x = fp.getX(k), z = fp.getZ(k); const ax = Math.abs(x); let y = Math.sin(x * .25 + z * .07) * .35 + Math.sin(z * .19) * .25; y += sm(6, 30, ax) * (2 + Math.sin(z * .05 + x * .1) * 3) * (L.k === 'tank' ? 0 : 1); fp.setY(k, y); }
  fg.computeVertexNormals(); const ft = FLOORT[L.floor](); const floor = new THREE.Mesh(fg, causify(new THREE.MeshStandardMaterial({ map: ft, roughness: .95 }), 1.4)); floor.receiveShadow = true; add(floor, 0, 0, -len / 2 + 60);
  // overhead surface / ice ceiling
  const sg = new THREE.PlaneGeometry(200, len + 300, 1, 1); sg.rotateX(Math.PI / 2);
  const surf = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uT: U.uT, uC: { value: C(L.ice ? '#f4fbff' : L.dark ? '#0a1a3a' : '#e8fbff') }, uDark: { value: L.dark ? .15 : 1 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: CAUS + 'uniform float uT; uniform vec3 uC; uniform float uDark; varying vec3 vW; void main(){ float c=causF(vW.xz*.6,uT*1.3); float d=length(vW.xz-cameraPosition.xz); float f=exp(-d*.02); gl_FragColor=vec4(uC*(.4+c*.7)*uDark, (.3+c*.3)*f); }' }));
  add(surf, 0, L.k === 'tank' ? 11.5 : L.ice ? 11 : 15, -len / 2 + 60); W.surfY = surf.position.y;
  // god rays
  if (!L.dark) { const rm = new THREE.MeshBasicMaterial({ map: tex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); const g2 = x.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, w, h); }),
      color: C(L.sun).multiplyScalar(.9), transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    W.rays = []; for (let k = 0; k < 9; k++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(rnd(2, 5), 26), rm); r.rotation.set(0, rnd(-.6, .6), rnd(-.35, -.15)); W.g.add(r); W.rays.push({ r, ox: rnd(-14, 14), oz: rnd(-10, 50), ph: rnd(0, 6) }); } } else W.rays = [];
  // pools
  W.P = {
    pearl: new Pool(GEO.pearl, new THREE.MeshStandardMaterial({ color: C('#fff6fb'), roughness: .12, metalness: .2, emissive: C('#ffd6f0'), emissiveIntensity: L.dark ? .22 : .5 }), 400, false),
    rock: new Pool(GEO.rock, causify(new THREE.MeshStandardMaterial({ color: C(L.k === 'tank' ? '#e8e2d6' : L.dark ? '#2a3040' : L.ice ? '#cfe6f6' : L.k === 'wreck' ? '#5a5a52' : L.k === 'kelp' ? '#6a7a5a' : '#a89a80'), roughness: .9, flatShading: true }), .9), 320, true),
    kelp: new Pool(GEO.kelp, swayMat(L.k === 'tank' ? '#3ad86a' : L.k === 'kelp' ? '#8a9a2a' : L.dark ? '#2a4a5a' : '#3aa85a', L.k === 'kelp' ? { emissive: C('#2a3a0a'), emissiveIntensity: .3 } : {}), 900, false),
    plantB: new Pool(GEO.kelp, swayMat('#ff6ab8', { emissive: C('#5a1040'), emissiveIntensity: .3 }), 300, false),
    urchin: new Pool(GEO.urchin, new THREE.MeshStandardMaterial({ color: C('#3a1a4a'), roughness: .5 }), 160, true),
    ice: new Pool(GEO.ice, new THREE.MeshPhysicalMaterial({ color: C('#dff4ff'), roughness: .1, transmission: .0, transparent: true, opacity: .88, emissive: C('#5aa8d8'), emissiveIntensity: .25 }), 300, false),
    stalk: new Pool(GEO.stalk, causify(new THREE.MeshStandardMaterial({ color: C('#c8a07a'), roughness: .8 }), .8), 120, true),
  };
  if (L.k === 'tank') buildTank(len);
  W.genD = 34; W.decoD = -40; W.d0 = 0; W.schD = undefined; W.lastK = ''; W.rideDone = 0; W.letI = 0; W.letZ = [];
}
/* the aquarium: glass side walls with a cosy room behind them */
function buildTank(len) {
  const room = tex(1024, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f6e6cc'); g.addColorStop(1, '#d8b88a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#8ad0f0'; x.fillRect(120, 60, 260, 200); x.fillStyle = '#2a8ac8'; x.fillRect(120, 200, 260, 60); x.strokeStyle = '#fff'; x.lineWidth = 14; x.strokeRect(120, 60, 260, 200); x.beginPath(); x.moveTo(250, 60); x.lineTo(250, 260); x.stroke();
    x.fillStyle = '#c84a5a'; x.beginPath(); x.roundRect(520, 300, 360, 150, 40); x.fill(); x.fillStyle = '#e86a7a'; x.beginPath(); x.roundRect(540, 250, 320, 90, 30); x.fill();
    x.fillStyle = '#ffd86a'; x.beginPath(); x.arc(940, 160, 50, 0, TAU); x.fill(); x.fillStyle = '#8a5a3a'; x.fillRect(935, 200, 10, 240);
    x.fillStyle = '#7a4a2a'; x.fillRect(0, 440, w, 72); for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(255,${200 + Math.random() * 55},150,.4)`; x.beginPath(); x.arc(Math.random() * w, Math.random() * 300, 6 + Math.random() * 16, 0, TAU); x.fill(); } }, 1, 1);
  room.wrapS = THREE.RepeatWrapping; room.repeat.set(len / 60, 1);
  const glass = new THREE.MeshPhysicalMaterial({ color: C('#bff6e8'), roughness: .05, metalness: 0, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false });
  for (const sx of [-1, 1]) { const gp = new THREE.Mesh(new THREE.PlaneGeometry(len + 200, 12), glass); gp.rotation.y = Math.PI / 2; add(gp, sx * 9, 6, -len / 2 + 60);
    const rp = new THREE.Mesh(new THREE.PlaneGeometry(len + 200, 30), new THREE.MeshBasicMaterial({ map: room, fog: false, color: C('#cfe8e0') })); rp.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2; add(rp, sx * 26, 10, -len / 2 + 60);
    // silicone edge + reflections
    const edge = new THREE.Mesh(new THREE.BoxGeometry(.25, .25, len + 200), new THREE.MeshStandardMaterial({ color: C('#1a3a3a'), roughness: .4 })); add(edge, sx * 9, 11.7, -len / 2 + 60); add(edge.clone(), sx * 9, .1, -len / 2 + 60); }
  const led = new THREE.Mesh(new THREE.PlaneGeometry(1.1, len + 200), new THREE.MeshBasicMaterial({ color: C('#d8f4ff').multiplyScalar(.85), fog: true })); led.rotation.x = Math.PI / 2; add(led, 0, 11.95, -len / 2 + 60);
  scene.fog.density = .019;
}

/* ================= objects, patterns & colliders ================= */
const sph = (x, y, z, r) => ({ t: 0, x, y, z, r }), cyl = (x, z, r, y0, y1, sway = 0) => ({ t: 1, x, z, r, y0, y1, sway });
function obj(o, z, upd, col = []) { const e = { o, z, upd, col, alive: true }; W.objs.push(e); return e; }
function objS(sz, o, z, upd, col) { const e = obj(o, z, upd, col); e.sz = sz; return e; }
function pearl(x, y, z) { const i = W.P.pearl.put(mtx(x, y, z, 1)); W.pearls.push({ x, y, z, i, got: false }); W.pearlsN++; }
function pearlArc(z, len = 14, n = 7) { const x0 = rnd(-LANE.x, LANE.x) * .8, y0 = rnd(2, 7), x1 = clamp(x0 + rnd(-4, 4), -LANE.x, LANE.x), y1 = clamp(y0 + rnd(-3, 3), 1.6, 7.6);
  for (let k = 0; k < n; k++) { const t = k / (n - 1); pearl(lerp(x0, x1, t), lerp(y0, y1, t) + Math.sin(t * Math.PI) * 1.2, z - t * len); } return len + 4; }
function pearlRing(x, y, z, r = 1.3, n = 8) { for (let k = 0; k < n; k++) { const a = k / n * TAU; pearl(x + Math.cos(a) * r, y + Math.sin(a) * r, z); } }
/* jellyfish: translucent glowing bell + soft wavy tentacles */
const jellyBell = new THREE.SphereGeometry(.8, 24, 12, 0, TAU, 0, Math.PI * .55);
function jellyMat(col) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uC: { value: C(col) } },
  vertexShader: 'uniform float uT; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec3 p=position; vec4 ip=modelMatrix[3]; float pu=sin(uT*3.+ip.x+ip.z)*.12; p.xz*=1.+pu*(1.-p.y); p.y*=1.-pu*.5; vY=p.y; vec4 mv=modelViewMatrix*vec4(p,1.); vV=-mv.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 uC; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); f=pow(f,1.6); gl_FragColor=vec4(uC*(.35+f*1.6)+vec3(.3)*f*f, .25+f*.6); }' }); return m; }
function jelly(x, y, z, col) { const g = new THREE.Group(); const m = jellyMat(col); g.add(new THREE.Mesh(jellyBell, m));
  const tm = new THREE.LineBasicMaterial({ color: C(col).multiplyScalar(1.4), transparent: true, opacity: .7, blending: THREE.AdditiveBlending });
  const lines = []; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, r = .45, pts = []; for (let j = 0; j < 12; j++) pts.push(new THREE.Vector3(Math.cos(a) * r, -j * .22, Math.sin(a) * r)); const lg = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.Line(lg, tm); g.add(l); lines.push({ l, a }); }
  const core = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(2.2), transparent: true, opacity: .55 })); core.position.y = .15; g.add(core);
  add(g, x, y, z); const by = y, ph = rnd(0, 6), c = [sph(x, y + .2, z, .85), cyl(x, z, .45, y - 2.4, y)];
  return obj(g, z, (dt, t) => { const yy = by + Math.sin(t * 1.1 + ph) * .9; g.position.y = yy; c[0].y = yy + .2; c[1].y0 = yy - 2.4; c[1].y1 = yy;
    for (const L of lines) { const p = L.l.geometry.attributes.position; for (let j = 0; j < 12; j++) { p.setX(j, Math.cos(L.a) * .45 + Math.sin(t * 2.4 + j * .6 + L.a) * .06 * j); p.setZ(j, Math.sin(L.a) * .45 + Math.cos(t * 2 + j * .5 + L.a) * .05 * j); } p.needsUpdate = true; } }, c); }
/* hide spots */
function caveSpot(x, z, ice = false) { const g = new THREE.Group();
  const rm = causify(new THREE.MeshStandardMaterial({ color: C(ice ? '#d8f0ff' : W.L.dark ? '#2a3040' : '#7a7466'), roughness: .9, flatShading: true, emissive: C(ice ? '#3a7ab0' : '#000000'), emissiveIntensity: ice ? .25 : 0 }), .8);
  const r1 = new THREE.Mesh(GEO.rock, rm); r1.scale.set(3.4, 3.2, 2.6); r1.position.set(0, 1.4, -.8); r1.castShadow = true; g.add(r1);
  for (const sx of [-1, 1]) { const r2 = new THREE.Mesh(GEO.rock, rm); r2.scale.set(1.4, 2.4, 1.6); r2.position.set(sx * 2.4, .9, .4); r2.rotation.y = sx; g.add(r2); }
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1.25, 28), new THREE.MeshBasicMaterial({ map: tex(128, 128, (c, w) => { const gr = c.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#000'); gr.addColorStop(.7, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false }));
  hole.scale.y = .85; hole.position.set(0, 1.6, 1.85); g.add(hole); add(g, x, 0, z);
  return { g, hide: new THREE.Vector3(x, 1.6, z + 1.2), r: 2.4, col: [sph(x, 3.6, z - .8, 2.2), sph(x - 2.4, 1, z + .4, 1.1), sph(x + 2.4, 1, z + .4, 1.1)] }; }
function hideSpot(x, z) { const k = W.L.hide;
  if (k === 'castle') { const c = model('castle', .62); c.rotation.y = 0; add(c, x, 0, z); const s = .62; return { g: c, hide: new THREE.Vector3(x, 1.0, z + 1.2), r: 2.3, col: [cyl(x - 2.3 * s, z - 1.5 * s, .6 * s, 0, 4.5 * s), cyl(x + 2.3 * s, z - 1.5 * s, .6 * s, 0, 4.5 * s), cyl(x, z - .4 * s, 1.05 * s, 2.2 * s, 6 * s)] }; }
  if (k === 'anemone') { const c = model('anemone', 1.5); add(c, x, 0, z); return { g: c, hide: new THREE.Vector3(x, 1.6, z), r: 2.1, col: [] }; }
  return caveSpot(x, z, k === 'icecave'); }

/* ---------- patterns (each returns how much track it used) ---------- */
function plantsCurtain(z, kind = 'tank') {
  const gx = rnd(-LANE.x + 1.2, LANE.x - 1.2), gw = kind === 'kelp' ? 2.3 : 2.6, low = Math.random() < .35; const col = [];
  for (let x = -LANE.x - 1.5; x <= LANE.x + 1.5; x += .85) { if (Math.abs(x - gx) < gw / 2) continue; const h = low ? rnd(3.2, 4.2) : rnd(8.5, 10.5), zz = z + rnd(-.4, .4), xx = x + rnd(-.2, .2);
    const pool = kind === 'tank' && Math.random() < .4 ? W.P.plantB : W.P.kelp; pool.put(mtx(xx, 0, zz, 1, rnd(0, 6), 0, 0, h)); col.push(cyl(xx, zz, .32, 0, h * .96, 1)); }
  obj(null, z, null, col); if (low) pearlArc(z + 2, 4, 4); else pearlRing(gx, rnd(3, 6.5), z, 1, 6); return 16;
}
function shipP(z) { const sd = Math.random() < .5 ? -1 : 1, s = .9, o = model('ship', s); o.rotation.set(0, sd * .25, sd * .32); add(o, sd * 3.2, .9, z - 4); const col = [];
  for (let k = -3; k <= 3; k += 1.5) col.push(sph(sd * 3.1 - Math.sin(sd * .25) * k, 1.3, z - 4 + k, 1.6)); col.push(cyl(sd * 3.6, z - 5.1, .25, 0, 5.4 * s), cyl(sd * 3.5, z - 3.1, .25, 0, 4.6 * s));
  obj(o, z, (dt, t) => { if (Math.random() < dt * 5) FXB.emit(V3(sd * 3.2 + rnd(-.6, .6), 2.2, z - 4 + rnd(-3, 3)), V3(0, rnd(1.5, 2.5), 0), [1, 1, 1], rnd(.1, .2), 2.5, -.4, .9); }, col);
  for (let k = 0; k < 6; k++) pearl(-sd * rnd(1, 3), 2 + k * .5, z - 1 - k * 1.2); return 14; }
function archP(z) { const x = rnd(-1.8, 1.8), s = .95, o = model('ruins', s); add(o, x, 0, z); const c = [cyl(x - 1.9 * s, z, .55 * s, 0, 4.9 * s), cyl(x + 1.9 * s, z, .55 * s, 0, 4.9 * s), sph(x, 5.2 * s, z, .7), sph(x - 1.5, 5.2 * s, z, .7), sph(x + 1.5, 5.2 * s, z, .7), sph(x + 3.4, .45, z - .8, .5)];
  obj(o, z, null, c); for (let k = 0; k < 5; k++) pearl(x, 2.4, z + 4 - k * 2); return 12; }
function diverP(z) { const x = rnd(-LANE.x + .8, LANE.x - .8), s = 1.35, o = model('diver', s); o.rotation.y = rnd(-.5, .5); add(o, x, 0, z); const c = [cyl(x, z, .75, 0, 2.3 * s), sph(x, 2.75 * s, z, .7 * s)];
  obj(o, z, (dt, t) => { if (Math.random() < dt * 4) FXB.emit(V3(x, 4.2 * s / 1.35 + .4, z), V3(rnd(-.2, .2), rnd(1.5, 2.4), 0), [1, 1, 1], rnd(.1, .22), 3, -.4, .9); o.rotation.z = Math.sin(t * 1.4) * .03; }, c); pearlArc(z - 3, 8, 5); return 10; }
function blocker(z) { const x = (Math.random() < .5 ? -1 : 1) * rnd(1.8, 3.2);
  if (Math.random() < .5) { const s = .62; const c = model('castle', s); add(c, x, 0, z); obj(c, z, null, [cyl(x - 2.3 * s, z - 1.5 * s, .6 * s, 0, 4.5 * s), cyl(x + 2.3 * s, z - 1.5 * s, .6 * s, 0, 4.5 * s), cyl(x - 2.3 * s, z + 1.5 * s, .6 * s, 0, 4.5 * s), cyl(x + 2.3 * s, z + 1.5 * s, .6 * s, 0, 4.5 * s), cyl(x, z - .4 * s, 1.05 * s, 0, 6 * s), cyl(x, z, 1.5 * s, 0, 2.6 * s)]); }
  else { const s = 1.3; const c = model('chest', s); c.rotation.y = rnd(-.5, .5); add(c, x, 0, z); obj(c, z, (dt, t) => { if (Math.random() < dt * 6) FXB.emit(V3(x + rnd(-.5, .5), 1.6, z + rnd(-.3, .3)), V3(rnd(-.2, .2), rnd(1.5, 2.5), 0), [1, 1, 1], rnd(.12, .25), 3, -.4, .8); }, [cyl(x, z, 1.0 * s, 0, 1.6 * s)]); }
  pearlArc(z - 4, 10, 6); return 18; }
function bubbleColumn(z) { const x = rnd(-LANE.x + 1, LANE.x - 1); const st = new THREE.Mesh(new THREE.CylinderGeometry(.35, .45, .4, 14), new THREE.MeshStandardMaterial({ color: C('#7a8a9a'), roughness: .9 })); add(st, x, .2, z);
  const e = obj(st, z, (dt, t) => { for (let k = 0; k < 3; k++) if (Math.random() < dt * 22) FXB.emit(V3(x + rnd(-.3, .3), .5, z + rnd(-.3, .3)), V3(rnd(-.3, .3), rnd(3.5, 5.5), rnd(-.2, .2)), [1, 1, 1], rnd(.1, .26), 2.4, -.6, .9); }); e.push = { x, z, r: 1.1 };
  for (let k = 0; k < 4; k++) pearl(x, 3 + k * 1.3, z); return 14; }
function school(z) { const k = pick(W.L.schools); makeSchool(k, k === 'barracuda' ? 9 : 12, z); return 6; }
function corals(z) { const n = 2 + Math.floor(Math.random() * 2); const col = [];
  for (let k = 0; k < n; k++) { const x = rnd(-LANE.x, LANE.x), zz = z - k * 4.5, t = Math.random();
    if (t < .4) { const s = rnd(1.3, 2.1), c = model('brain', s); add(c, x, 0, zz); col.push(sph(x, s * .25, zz, s * 1.1)); }
    else if (t < .75) { const s = rnd(1.6, 2.4), c = model('branch', s); c.rotation.y = rnd(0, 6); add(c, x, 0, zz); col.push(cyl(x, zz, .9 * s * .6, 0, 3.2 * s * .9)); }
    else { const s = rnd(1.6, 2.2), c = model('fan', s); c.rotation.y = rnd(-.4, .4); add(c, x, .3, zz); col.push(sph(x, 1.5 * s, zz, 1.1 * s), sph(x - .8 * s, 1 * s, zz, .7 * s), sph(x + .8 * s, 1 * s, zz, .7 * s)); } }
  obj(null, z, null, col); pearlArc(z - 2, 10, 6); return 14; }
function puffer(z) { const x = rnd(-LANE.x + .5, LANE.x - .5), y = rnd(2, 7), o = model('puffer', .7); o.rotation.y = rnd(-1, 1) + Math.PI * .5; add(o, x, y, z); const c = sph(x, y, z, .7); let inf = 0, ph = rnd(0, 6);
  objS(2, o, z, (dt, t) => { const near = Math.abs(F.p.z - z) < 9; inf = clamp(inf + (near ? dt * 2.2 : -dt), 0, 1); const s = .7 * (1 + inf * .9); o.scale.setScalar(s); o.position.y = y + Math.sin(t * 1.3 + ph) * .4; c.y = o.position.y; c.r = .78 * s / .7 * .9; o.rotation.y += dt * .3;
    if (near && inf > .98 && !o.userData.puff) { o.userData.puff = 1; sfx.puff(); } }, [c]); pearlRing(x > 0 ? x - 3 : x + 3, y, z, 1.1, 6); return 12; }
function lion(z) { const x0 = rnd(-LANE.x, LANE.x), y = rnd(2, 7), o = model('lion', .8); add(o, x0, y, z); const c = [sph(x0, y, z, 1.0)], ph = rnd(0, 6);
  objS(2, o, z, (dt, t) => { const x = x0 + Math.sin(t * .5 + ph) * 2.2; o.position.x = x; o.rotation.y = Math.cos(t * .5 + ph) > 0 ? -Math.PI / 2 : Math.PI / 2; c[0].x = x; }, c); return 12; }
function jellyP(z) { const n = 2 + Math.floor(Math.random() * 3), col = W.L.dark ? pick(['#b06aff', '#4affd8', '#ff6ad0']) : W.L.ice ? '#8ad8ff' : '#ff8ad0'; for (let k = 0; k < n; k++) jelly(rnd(-LANE.x, LANE.x), rnd(4, 8), z - k * 3.5, col); pearlArc(z - 3, 9, 5); return 6 + n * 3.5; }
function urchins(z) { const col = []; const n = 6 + Math.floor(Math.random() * 5); for (let k = 0; k < n; k++) { const x = rnd(-LANE.x - .5, LANE.x + .5), zz = z - rnd(0, 8), s = rnd(1, 1.6); W.P.urchin.put(mtx(x, .3 * s, zz, s, rnd(0, 6))); col.push(sph(x, .35 * s, zz, .55 * s)); }
  obj(null, z, null, col); for (let k = 0; k < 6; k++) pearl(rnd(-3, 3), 1.6, z - k * 1.4); return 12; }
function turtle(z) { const x = (Math.random() < .5 ? -1 : 1) * rnd(2, 3.5), y = rnd(3, 6.5), o = model('turtle', .9); o.rotation.y = Math.PI; add(o, x, y, z); let used = false;
  const e = obj(o, z, (dt, t) => { o.position.z -= dt * 3; e.z = o.position.z; o.position.y = y + Math.sin(t * .8) * .4; o.rotation.z = Math.sin(t * 1.6) * .12;
    if (!used && F.p.distanceTo(o.position) < 1.9) { used = true; F.boost = Math.max(F.boost, 2.2); F.energy = 1; toast(T('🐢 התור של הצב! טורבו מלא', '🐢 Turtle ride! Turbo full')); sfx.yay(); } }); return 10; }
function kelpCurtain(z) { return plantsCurtain(z, 'kelp'); }
function sunfish(z) { const dir = Math.random() < .5 ? -1 : 1, y = rnd(3, 6.5), o = model('sunfish', 1.0); o.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; add(o, -dir * 12, y, z); const c = [sph(0, y, z, 1.7), sph(0, y + 1.6, z, .7), sph(0, y - 1.6, z, .7)];
  obj(o, z, (dt, t) => { o.position.x += dir * dt * 2.4; for (const q of c) q.x = o.position.x; if (Math.abs(o.position.x) > 16) o.position.x = -dir * 12; }, c); pearlArc(z - 3, 8, 5); return 14; }
function swordfish(z) { const y = rnd(2.2, 7), dir = Math.random() < .5 ? -1 : 1, o = model('sword', .9); o.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; o.visible = false; add(o, -dir * 16, y, z);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(14, .18), new THREE.MeshBasicMaterial({ color: C('#ff3a3a'), transparent: true, opacity: 0, depthWrite: false, fog: false })); add(line, 0, y, z); const c = [sph(-99, y, z, .55), sph(-99, y, z, .45)]; let st = 0, tt = 0;
  objS(3, o, z, (dt, t) => { if (!st && F.p.z - z < 22 && F.p.z > z) { st = 1; tt = 0; sfx.warn(); }
    if (st === 1) { tt += dt; line.material.opacity = (Math.sin(tt * 18) * .5 + .5) * .55; if (tt > 1.1) { st = 2; o.visible = true; line.material.opacity = 0; sfx.whoosh(); } }
    if (st === 2) { o.position.x += dir * dt * 26; c[0].x = o.position.x; c[1].x = o.position.x + dir * 1.3; if (Math.abs(o.position.x) > 18) { st = 3; o.visible = false; c[0].x = c[1].x = -99; } } }, c); return 12; }
function wreckP(z) { const sd = Math.random() < .5 ? -1 : 1, o = model('wreck', 1); o.rotation.set(0, 0, sd * .35); add(o, sd * 4.6, .6, z - 7); const col = []; for (let k = -6; k <= 6; k += 2) col.push(sph(sd * 4.4, 1.2, z - 7 + k, 2.5)); obj(o, z, null, col); pearlArc(z, 14, 7); return 20; }
function anchorP(z) { const x = rnd(-LANE.x + .5, LANE.x - .5), o = model('anchor', 1.2); add(o, x, rnd(.5, 2.5), z); const ch = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 20, 6), new THREE.MeshStandardMaterial({ color: C('#4a3a34'), roughness: .7, metalness: .5 })); add(ch, x, o.position.y + 13.9, z);
  obj(o, z, (dt, t) => { o.rotation.y = Math.sin(t * .4) * .3; }, [cyl(x, z, .55, 0, 20), sph(x, o.position.y + 1.1, z, 1.5)]); pearlRing(x + (x > 0 ? -2.6 : 2.6), rnd(3, 6), z, 1, 6); return 12; }
function eelP(z) { const sd = Math.random() < .5 ? -1 : 1, y = rnd(1.8, 6.5), rk = new THREE.Mesh(GEO.rock, W.P.rock.m.material); rk.scale.set(2.6, 2.6, 2.6); add(rk, sd * 7.2, y, z);
  const e = model('eel', 1.1); e.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2; add(e, sd * 6.2, y, z); const c = [sph(-99, y, z, .55), sph(-99, y, z, .45)]; let st = 0, tt = 0;
  obj(rk, z, (dt, t) => { if (!st && F.p.z - z < 12) { st = 1; } if (st === 1) { tt += dt; const k = tt < .5 ? sm(0, .5, tt) : tt < 1.6 ? 1 : 1 - sm(1.6, 2.4, tt); const x = sd * (6.2 - 4.8 * k); e.position.x = x; e.position.y = y + Math.sin(t * 8) * .1 * k; c[0].x = x - sd * 1.4; c[1].x = x - sd * .4; if (tt < .1) sfx.hiss(); } }, c); return 12; }
function barraP(z) { const dir = Math.random() < .5 ? -1 : 1, gy = rnd(2.5, 6.5), n = 9, fish = [], col = [];
  for (let k = 0; k < n; k++) { const y = 1.4 + k * .85; if (Math.abs(y - gy) < 1.2) continue; const o = model('barracuda', .55); o.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; add(o, -dir * 14 + rnd(-1, 1), y, z + rnd(-.6, .6)); fish.push(o); col.push(sph(-99, y, z, .55)); }
  obj(null, z, (dt, t) => { if (F.p.z - z > 30) return; for (let k = 0; k < fish.length; k++) { const o = fish[k]; o.position.x += dir * dt * 3.2; if (Math.abs(o.position.x) > 16) o.position.x = -dir * 14; col[k].x = o.position.x; col[k].z = o.position.z; } }, col); return 14; }
function octoP(z) { const x = rnd(-6, 6), o = model('octopus', .8); o.rotation.y = rnd(-.6, .6); add(o, x, .3, z); obj(o, z, (dt, t) => { o.position.y = .4 + Math.abs(Math.sin(t * 1.5)) * .5; o.scale.y = .8 * (1 + Math.sin(t * 3) * .05); }); pearlArc(z, 10, 6); return 10; }
function anglerP(z) { const x = rnd(-LANE.x + 1, LANE.x - 1), y = rnd(2, 6.5), o = model('angler', 1.0); add(o, x, y, z); const c = [sph(x, y, z, 1.05)]; const bl = new THREE.PointLight('#8affe8', 6, 7, 2); bl.position.set(0, 1.3, 1.4); o.add(bl); let st = 0, tt = 0;
  objS(3, o, z, (dt, t) => { o.position.y = y + Math.sin(t + x) * .3; if (!st && F.p.z - z < 7) { st = 1; sfx.chomp(); } if (st === 1 && tt < 1) { tt += dt * 3; o.position.z = z + Math.sin(Math.min(1, tt) * Math.PI) * 1.8; o.position.x = lerp(x, F.p.x, Math.sin(Math.min(1, tt) * Math.PI) * .35); }
    c[0].x = o.position.x; c[0].y = o.position.y; c[0].z = o.position.z; }, c); pearlRing(x, y + 1.3, z + 3, .8, 5); return 12; }
function blobP(z) { const x = rnd(-LANE.x, LANE.x), y = rnd(2, 6), o = model('blob', 1); o.rotation.y = Math.PI * .5; add(o, x, y, z); const c = [sph(x, y, z, .95)]; objS(2, o, z, (dt, t) => { o.position.y = y + Math.sin(t * .6) * .3; c[0].y = o.position.y; o.rotation.z = Math.sin(t) * .1; }, c); return 10; }
function ventP(z) { const col = []; for (let k = 0; k < 3; k++) { const x = rnd(-LANE.x, LANE.x), zz = z - k * 4, h = rnd(3, 6); W.P.stalk.put(mtx(x, h / 2, zz, 2.4, rnd(0, 6), 0, 0, h, 2.4)); col.push(cyl(x, zz, .6, 0, h + .3));
    obj(null, zz, (dt, t) => { if (Math.random() < dt * 14) FXA.emit(V3(x + rnd(-.2, .2), h + .2, zz), V3(rnd(-.2, .2), rnd(1.5, 3), 0), [2.4, 1.2, .5], rnd(.15, .3), 1.6, -.4, .9); }); }
  obj(null, z, null, col); W.P.stalk.m.material.color.set('#2a2630'); W.P.stalk.m.material.emissive = C('#ff5a1a'); W.P.stalk.m.material.emissiveIntensity = .12; pearlArc(z - 2, 10, 6); return 14; }
function icicles(z) { const gx = rnd(-LANE.x + 1.2, LANE.x - 1.2), col = [], fall = [];
  for (let x = -LANE.x - 1; x <= LANE.x + 1; x += 1.1) { if (Math.abs(x - gx) < 1.4) continue; const h = rnd(4, 7.5), zz = z + rnd(-.5, .5); const i = W.P.ice.put(mtx(x, W.surfY - h / 2, zz, rnd(.8, 1.2), rnd(0, 6), Math.PI, 0, h)); const c = cyl(x, zz, .4, W.surfY - h, W.surfY); col.push(c); if (Math.random() < .25) fall.push({ i, x, zz, h, c, y: W.surfY - h / 2, v: 0, on: false }); }
  obj(null, z, (dt, t) => { for (const f of fall) { if (!f.on && F.p.z - z < 14) f.on = true; if (f.on && f.y > -2) { f.v += 18 * dt; f.y -= f.v * dt; W.P.ice.m.setMatrixAt(f.i, mtx(f.x, f.y, f.zz, 1, 0, Math.PI, 0, f.h)); W.P.ice.m.instanceMatrix.needsUpdate = true; f.c.y0 = f.y - f.h / 2; f.c.y1 = f.y + f.h / 2; } } }, col);
  pearlRing(gx, rnd(2, 4), z, 1, 6); return 14; }
function narwhalP(z) { const dir = Math.random() < .5 ? -1 : 1, y = rnd(2.5, 6.5), o = model('narwhal', .9); o.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; add(o, -dir * 14, y, z); const c = [sph(-99, y, z, 1.2), sph(-99, y, z, .3), sph(-99, y, z, .3)];
  obj(o, z, (dt, t) => { if (F.p.z - z > 34) return; o.position.x += dir * dt * 3.4; if (Math.abs(o.position.x) > 16) o.position.x = -dir * 14; c[0].x = o.position.x; c[1].x = o.position.x + dir * 2.6; c[2].x = o.position.x + dir * 3.6; o.position.y = y + Math.sin(t) * .3; for (const q of c) q.y = o.position.y + .1; }, c); return 14; }

/* ================= eat & grow, friends, powers, surprises ================= */
const glowM = new THREE.SpriteMaterial({ map: glowT, color: C('#7affa0'), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const PREY = { tank: ['neon', 'guppy'], reef: ['guppy', 'neon'], kelp: ['guppy', 'neon'], wreck: ['neon', 'guppy'], deep: ['lantern'], ice: ['neon'] };
const EMO = {}; function emoTex(e) { if (EMO[e]) return EMO[e]; return EMO[e] = tex(96, 96, (x, w) => { x.font = '76px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 48, 54); }); }
function emoSprite(e, s = 1) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emoTex(e), transparent: true, depthWrite: false, fog: false })); sp.scale.setScalar(s); return sp; }
/* little fish Pip can eat – they try to scurry away */
function preyP(z) { const k = pick(PREY[W.L.k]), n = 4 + Math.floor(Math.random() * 4), cx = rnd(-LANE.x + 1, LANE.x - 1), cy = rnd(2.2, 6.8);
  const tag = emoSprite('😋', 1.3); add(tag, cx, cy + 1.8, z); obj(tag, z, (dt, t) => { tag.position.y = cy + 1.8 + Math.sin(t * 5) * .15; tag.material.opacity = clamp((tag.position.z - F.p.z + 30) / 10, 0, 1) * clamp((F.p.z - tag.position.z) / 3, 0, 1); });
  for (let i = 0; i < n; i++) { const o = model(k, rnd(.3, .36)); o.rotation.y = Math.PI; const gl = new THREE.Sprite(glowM); gl.scale.setScalar(5.5); o.add(gl); const x = cx + rnd(-1.3, 1.3), y = cy + rnd(-.9, .9), zz = z - i * 1.1; add(o, x, y, zz); const ph = rnd(0, 6), sp = o.position;
    const e = obj(o, zz, (dt, t) => { if (!e.alive) return; const dx = sp.x - F.p.x, dy = sp.y - F.p.y, dz = sp.z - F.p.z, d = Math.hypot(dx, dy, dz);
      if (d < 3.5 && dz < 2) { sp.x = clamp(sp.x + Math.sign(dx || 1) * dt * 1.4, -LANE.x - .5, LANE.x + .5); sp.y = clamp(sp.y + Math.sign(dy || 1) * dt * 1, 1, 8.8); sp.z -= dt * 1.5; }
      else { sp.x += Math.sin(t * 2 + ph) * dt * .6; sp.y += Math.cos(t * 1.7 + ph) * dt * .4; }
      e.z = sp.z; if (G.st === 'play' && (d < 1.05 * F.sc + .45 || ((F.pow === 'magnet' || F.pow === 'ride') && d < 5 && (sp.lerp(F.p, dt * 4), 0)))) eat(e, 1); }); e.prey = 1; }
  return 8; }
/* a friend stuck in a bubble – touch to free it and it joins your school */
function friendP(z) { const x = rnd(-LANE.x + .8, LANE.x - .8), y = rnd(2.2, 7), g = new THREE.Group(), k = pick(PREY[W.L.k]);
  const f = model(k, .3); f.rotation.y = Math.PI * .5; g.add(f); const b = new THREE.Mesh(new THREE.SphereGeometry(.9, 24, 16), new THREE.MeshPhysicalMaterial({ color: C('#cfffff'), transparent: true, opacity: .28, roughness: .05, emissive: C('#4adfff'), emissiveIntensity: .35, depthWrite: false })); g.add(b);
  const help = emoSprite('🆘', .7); help.position.y = 1.35; g.add(help); add(g, x, y, z);
  const e = obj(g, z, (dt, t) => { g.position.y = y + Math.sin(t * 1.5) * .35; f.rotation.y = Math.PI * .5 + Math.sin(t * 3) * .5; help.position.y = 1.35 + Math.sin(t * 5) * .08;
    if (e.alive && G.st === 'play' && F.p.distanceTo(g.position) < 1.25 * F.sc + .3) { e.alive = false; W.g.remove(g); joinFriend(k, g.position); } }); return 8; }
const friendsG = new THREE.Group(); scene.add(friendsG); const TRAIL = []; let trailI = 0;
function joinFriend(k, p) { if (F.friends.length >= 8) { addScore(50, p, '🐟 +' + 50 * F.mult); return; } const o = model(k, .26); o.position.copy(p); friendsG.add(o); F.friends.push(o); F.saved++;
  sfx.yay(); burstAt(p, 18, [[.8, 1, 1], [1, 1, 1]], 2.5); pop(T('🐟 חבר הצטרף!', '🐟 A friend joined!'), p, 'good'); addScore(30, null); combo(2); updHUD(); }
function loseFriend() { const o = F.friends.pop(); if (!o) return; const v = V3(rnd(-4, 4), rnd(2, 5), rnd(4, 8)); friendsG.remove(o); W.g.add(o); obj(o, o.position.z, dt => { o.position.addScaledVector(v, dt); o.rotation.z += dt * 8; }); pop(T('😢 חבר ברח', '😢 A friend swam off'), F.p, 'bad'); updHUD(); }
function clearFriends() { for (const o of F.friends) friendsG.remove(o); F.friends = []; TRAIL.length = 0; trailI = 0; }
function updFriends(dt, t) { TRAIL[trailI % 240] = F.p.clone(); trailI++;
  F.friends.forEach((o, i) => { const back = Math.min(trailI - 1, (i + 1) * 7), q = TRAIL[(trailI - 1 - back + 2400) % 240]; if (!q) return; const side = (i % 2 ? 1 : -1) * (.55 + (i >> 1) * .25);
    P3.set(q.x + side, q.y + Math.sin(t * 2 + i) * .3, q.z + .6); o.position.lerp(P3, 1 - Math.exp(-dt * 10)); o.rotation.set(0, Math.PI, Math.sin(t * 3 + i) * .1); }); }
/* eating */
function eat(e, food) { if (!e.alive) return; e.alive = false; if (e.o) W.g.remove(e.o); const p = e.o ? e.o.position.clone() : F.p.clone();
  F.food += food; sfx.chomp(); F.mouth = .25; burstAt(p, food > 1 ? 22 : 8, [[1, 1, 1], [1, .9, .6]], food > 1 ? 3 : 1.5); combo(1); addScore(food > 1 ? 60 : 15, p, food > 1 ? '😋 +' + 60 * F.mult : null); F.ate++;
  const st = F.food >= 30 ? 4 : F.food >= 16 ? 3 : F.food >= 6 ? 2 : 1; if (st > F.stage) { F.stage = st; sfx.yay(); pop(T('💪 נוני גדל!', '💪 Noni grew!'), F.p, 'big'); if (st === 2) setTimeout(() => toast(T('😋 עוד קצת ותוכל לאכול גם דגים גדולים!', '😋 A bit more and you can eat bigger fish too!'), 2200), 900); burstAt(F.p, 30, [[1, 1, .5], [.6, 1, 1]], 3.5); } updHUD(); }
/* combo & score */
function combo(n) { F.combo += n; F.comboT = 5; const m = Math.min(4, 1 + Math.floor(F.combo / 8)); if (m > F.mult) { F.mult = m; pop('×' + m + ' 🔥', F.p, 'combo'); sfx.win(); } updHUD(); }
function comboBreak() { if (F.mult > 1) pop(T('הקומבו נשבר', 'Combo lost'), F.p, 'bad'); F.combo = 0; F.mult = 1; updHUD(); }
function addScore(v, p, label) { F.score += v * F.mult; if (label && p) pop(label, p, 'good'); $('scoreC').textContent = F.score; }
function nearMiss(p) { combo(2); addScore(15, p, T('😮 כמעט!', '😮 Close one!')); sfx.whoosh(); }
/* floating texts */
const POPV = V3(); function pop(txt, p, cls = '') { const el = document.createElement('div'); el.className = 'fpop ' + cls; el.textContent = txt; POPV.copy(p).project(camera);
  el.style.left = clamp((POPV.x * .5 + .5) * innerWidth, 70, innerWidth - 70) + 'px'; el.style.top = clamp((-POPV.y * .5 + .5) * innerHeight - 50, 120, innerHeight - 160) + 'px'; $('pops').appendChild(el); setTimeout(() => el.remove(), 1300); }
/* power-ups: shield, magnet, giant */
const POW = { shield: { e: '🛡️', he: 'מגן', en: 'Shield', t: 10 }, magnet: { e: '🧲', he: 'מגנט', en: 'Magnet', t: 9 }, giant: { e: '💪', he: 'ענק', en: 'Giant', t: 6 }, ride: { e: '🐬', he: 'רכיבה', en: 'Ride', t: 6.5 } };
function powerP(z) { const k = pick(['shield', 'magnet', 'giant']), x = rnd(-LANE.x + .8, LANE.x - .8), y = rnd(2.4, 7), g = new THREE.Group();
  const orb = new THREE.Mesh(new THREE.SphereGeometry(.75, 24, 16), new THREE.MeshBasicMaterial({ color: C(k === 'shield' ? '#5ad8ff' : k === 'magnet' ? '#ff6a8a' : '#ffd23a').multiplyScalar(1.6), transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(orb);
  const ic = emoSprite(POW[k].e, 1.0); g.add(ic); add(g, x, y, z);
  const e = obj(g, z, (dt, t) => { g.position.y = y + Math.sin(t * 2) * .3; orb.scale.setScalar(1 + Math.sin(t * 6) * .08); if (e.alive && G.st === 'play' && F.p.distanceTo(g.position) < 1.3 * F.sc + .3) { e.alive = false; W.g.remove(g); givePower(k); } }); return 6; }
/* N-O-N-I letters hidden in air bubbles – collect all four for a bonus */
const LETS = () => [...T('נוני', 'NONI')];
const LTX = {}; function letTex(ch) { return LTX[ch] || (LTX[ch] = tex(128, 128, (x, w) => { x.font = '900 92px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.strokeStyle = '#0a3a5a'; x.lineJoin = 'round'; x.strokeText(ch, 64, 70); const g = x.createLinearGradient(0, 24, 0, 110); g.addColorStop(0, '#fff6a0'); g.addColorStop(1, '#ffb020'); x.fillStyle = g; x.fillText(ch, 64, 70); })); }
function letterP(z, i) { const edge = Math.random() < .5, x = edge ? (Math.random() < .5 ? -1 : 1) * (LANE.x - .5) : rnd(-2, 2), y = edge ? rnd(2.5, 6) : rnd(6.8, 7.8), g = new THREE.Group();
  const orb = new THREE.Mesh(new THREE.SphereGeometry(.95, 28, 18), new THREE.MeshBasicMaterial({ color: C('#bff4ff').multiplyScalar(1.4), transparent: true, opacity: .26, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(orb);
  const hl = emoSprite('⚪', .28); hl.position.set(-.38, .42, .5); hl.material.opacity = .7; g.add(hl);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: letTex(LETS()[i]), transparent: true, depthWrite: false, fog: false })); sp.scale.setScalar(1.15); g.add(sp); add(g, x, y, z);
  const e = obj(g, z, (dt, t) => { g.position.y = y + Math.sin(t * 1.8 + i) * .3; orb.scale.setScalar(1 + Math.sin(t * 4 + i) * .07); sp.material.rotation = Math.sin(t * 2 + i) * .15;
    if (e.alive && G.st === 'play' && F.p.distanceTo(g.position) < 1.25 * F.sc + .35) { e.alive = false; W.g.remove(g); gotLetter(i, g.position); } }); return 6; }
function gotLetter(i, p) { F.lets |= 1 << i; burstAt(p, 26, [[1, 1, .7], [.8, 1, 1]], 4); sfx.pop(); const n = [0, 1, 2, 3].filter(k => F.lets >> k & 1).length;
  [0, 4, 7].slice(0, 1 + Math.min(2, n - 1)).forEach((st, k) => A.tone(659 * Math.pow(2, (st + n * 2) / 12), .16, 'sine', .04, k * .07)); pop('🫧 ' + LETS()[i], p, 'big'); updLets();
  if (F.lets === 15) { setTimeout(() => { if (G.st !== 'play') return; sfx.win(); addScore(500, F.p, '🎉 ' + T('נוני! +500', 'NONI! +500')); if (F.hp < 3) { F.hp++; pop('❤️ +1', F.p, 'good'); } else givePower('shield'); updHUD(); $('lets').classList.add('full'); }, 350); } }
function updLets() { const L = LETS(); $('lets').innerHTML = '🫧' + L.map((c, k) => `<i class="${F.lets >> k & 1 ? 'on' : ''}">${c}</i>`).join(''); $('lets').classList.toggle('full', F.lets === 15); }
let shieldM = null, rideM = null;
const rideK = () => ['reef', 'kelp'].includes(W.L.k) ? 'turtle' : 'dolphin';
/* a rare friendly ride: dolphin (or turtle) inside a big bubble */
function rideP(z) { const k = rideK(), x = rnd(-LANE.x + 1, LANE.x - 1), y = rnd(3, 6.5), g = new THREE.Group();
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1.25, 28, 18), new THREE.MeshBasicMaterial({ color: C('#8ae8ff').multiplyScalar(1.5), transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(orb);
  const m = model(k, k === 'turtle' ? .45 : .3); m.rotation.y = -Math.PI / 2; g.add(m); const ic = emoSprite('✨', .8); ic.position.set(.9, 1.1, 0); g.add(ic); add(g, x, y, z);
  const e = obj(g, z, (dt, t) => { g.position.y = y + Math.sin(t * 2) * .35; m.rotation.y = -Math.PI / 2 + Math.sin(t * 1.5) * .5; orb.scale.setScalar(1 + Math.sin(t * 5) * .06); ic.material.rotation = t;
    if (e.alive && G.st === 'play' && F.p.distanceTo(g.position) < 1.6 * F.sc + .4) { e.alive = false; W.g.remove(g); givePower('ride'); } }); return 8; }
function givePower(k) { if (F.pow === 'ride') endPower(); F.pow = k; F.powT = POW[k].t; sfx.turbo(); burstAt(F.p, 24, [[1, 1, .6], [.6, 1, 1]], 3);
  if (k === 'ride') { const a = rideK(); rideM = model(a, a === 'turtle' ? .8 : .72); rideM.rotation.y = Math.PI; rideM.position.set(0, a === 'turtle' ? -.7 : -.68, .35); heroRig.add(rideM); sfx.yay(); shake = .3;
    pop(a === 'turtle' ? T('🐢 יאללה עם הצב!', '🐢 Turtle ride!') : T('🐬 יאללה עם הדולפין!', '🐬 Dolphin ride!'), F.p, 'big'); }
  else pop(POW[k].e + ' ' + T(POW[k].he + '!', POW[k].en + '!'), F.p, 'big');
  if (!shieldM) { shieldM = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshBasicMaterial({ color: C('#7ae8ff'), transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false })); heroRig.add(shieldM); } shieldM.visible = k === 'shield';
  $('pow').hidden = false; $('powI').textContent = k === 'ride' && rideK() === 'turtle' ? '🐢' : POW[k].e; }
function endPower() { F.pow = null; F.powT = 0; if (shieldM) shieldM.visible = false; $('pow').hidden = true;
  if (rideM) { const r = rideM; rideM = null; const wp = V3(); r.getWorldPosition(wp); heroRig.remove(r); r.scale.multiplyScalar(heroRig.scale.x); r.position.copy(wp); r.rotation.set(0, Math.PI, 0); if (W.g) W.g.add(r); else scene.add(r);
    if (G.st === 'play') pop(T('👋 תודה, חבר!', '👋 Thanks, buddy!'), F.p, 'good');
    let tt = 0; obj(r, wp.z, dt => { tt += dt; r.position.y -= dt * (2.5 + tt * 2); r.position.x += dt * 3; r.position.z -= dt * 22; r.rotation.z = -tt * .6; if (tt > 3) r.visible = false; }); } }
/* surprises: ocean currents, whirlpools, split paths */
function currentP(z) { const x = rnd(-LANE.x + 1.2, LANE.x - 1.2), y = rnd(2.5, 6.5), g = new THREE.Group(), len = 16;
  const tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: U.uT },
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uT; varying vec2 vU; void main(){ float s=fract(vU.y*6.+uT*2.2); float a=smoothstep(0.,.2,s)*smoothstep(1.,.6,s); float e=smoothstep(0.,.15,vU.y)*smoothstep(1.,.85,vU.y); gl_FragColor=vec4(vec3(.5,1.,.95)*1.3,a*e*(.18+.25*pow(sin(vU.x*6.283*4.),2.))); }' });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, len, 24, 1, true), tm); tube.rotation.x = -Math.PI / 2; g.add(tube); const ar = emoSprite('⏩', 1.1); ar.position.set(0, 1.9, len / 2); g.add(ar); add(g, x, y, z - len / 2);
  const e = obj(g, z, (dt, t) => { const dz = F.p.z - g.position.z; if (G.st === 'play' && Math.abs(dz) < len / 2 && Math.hypot(F.p.x - x, F.p.y - y) < 1.6) { F.boost = Math.max(F.boost, .45); F.tx = lerp(F.tx, x, dt * 3); F.ty = lerp(F.ty, y, dt * 3); if (!e.used) { e.used = 1; sfx.turbo(); pop(T('🌊 זרם!', '🌊 Current!'), F.p, 'good'); combo(1); } if (G.chase) G.chase.gap += dt * 7; } });
  for (let k = 0; k < 6; k++) pearl(x, y, z - 2 - k * 2.4); return len + 2; }
function whirlP(z) { const x = rnd(-2.5, 2.5), y = rnd(3, 6), g = new THREE.Group();
  const wm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: U.uT },
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uT; varying vec2 vU; void main(){ vec2 p=vU-.5; float r=length(p)*2.; float a=atan(p.y,p.x); float s=sin(a*5.+r*14.-uT*7.); float m=smoothstep(1.,.2,r)*smoothstep(0.,.15,r); gl_FragColor=vec4(vec3(.6,.95,1.),m*(.25+.35*max(0.,s))); }' });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), wm); g.add(disc); const core = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), new THREE.MeshBasicMaterial({ color: C('#bfffff'), transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(core); add(g, x, y, z);
  const e = obj(g, z, (dt, t) => { disc.rotation.z -= dt * 2; const dz = Math.abs(F.p.z - z); if (G.st === 'play' && dz < 7) { const k = (1 - dz / 7) * 7; F.tx = lerp(F.tx, x, clamp(dt * k * .5, 0, .2)); F.ty = lerp(F.ty, y, clamp(dt * k * .5, 0, .2)); F.whirl = .3; if (!e.warn) { e.warn = 1; pop(T('🌀 מערבולת!', '🌀 Whirlpool!'), g.position, 'bad'); A.noise(.8, 'bandpass', 300, 1.5, .1, 0, 900); } } });
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; pearl(x + Math.cos(a) * 1.6, y + Math.sin(a) * 1.6, z); } const sd = Math.random() < .5 ? -1 : 1; W.P.urchin.put(mtx(x + sd * 2.6, .4, z - 1, 1.4)); obj(null, z - 1, null, [sph(x + sd * 2.6, .45, z - 1, .8)]); return 12; }
function splitP(z) { const len = 14, rich = Math.random() < .5 ? -1 : 1, col = [];
  for (let k = 0; k <= len; k += 1.4) { const h = 9.5; W.P.rock.put(mtx(rnd(-.15, .15), h / 2, z - k, .9, rnd(0, 6), 0, 0, h / 2)); col.push(cyl(0, z - k, .95, 0, h)); }
  obj(null, z, null, col); const sign = emoSprite('💎', 1.3); add(sign, rich * 2.4, 7.6, z + 1.5); obj(sign, z, (dt, t) => { sign.position.y = 7.6 + Math.sin(t * 3) * .2; });
  for (let k = 0; k < 10; k++) pearl(rich * rnd(1.8, 3.4), rnd(2.5, 6.5), z - 1 - k * 1.3); const ch = model('chest', .9); add(ch, rich * 2.6, 0, z - len + 2);
  const sx = -rich * rnd(1.8, 3.2), sy = rnd(2.5, 6); if (Math.random() < .6) { const o = model('puffer', .7); add(o, sx, sy, z - len / 2); objS(2, o, z - len / 2, null, [sph(sx, sy, z - len / 2, .75)]); }
  return len + 3; }
/* the shark chase at the end of every ocean level */
function startChase() { const L = W.L; const sh = model(L.danger === 'hammer' ? 'hammer' : 'shark', 1.15); sh.rotation.y = Math.PI; sh.position.set(F.p.x, F.p.y, F.p.z + 18); W.g.add(sh); G.chase = { gap: 12, sh, bite: 0 };
  MUS.play('chase', 3); sfx.shark(); const al = $('alert'); al.hidden = false; al.textContent = T('🦈 הכריש רודף! טורבו ושחו מהר!', '🦈 The shark is chasing! Turbo & swim fast!'); setTimeout(() => { if (G.chase) al.hidden = true; }, 2600); $('chase').hidden = false; }
function updChase(dt, t, base, spd) { const c = G.chase; if (!c) return; const shSp = base * 1.13; c.gap += (spd - shSp) * dt; c.gap = clamp(c.gap, 0, 16); c.bite = Math.max(0, c.bite - dt);
  const sh = c.sh; sh.position.set(lerp(sh.position.x, F.p.x, dt * 2), lerp(sh.position.y, F.p.y - .2, dt * 2), F.p.z + c.gap + 2.6); sh.rotation.set(0, Math.PI + (F.p.x - sh.position.x) * .1, Math.sin(t * 2) * .05); sh.scale.setScalar(1.15 * (1 + Math.sin(t * 9) * .015));
  $('chaseFill').style.width = (clamp(c.gap / 14, 0, 1) * 100) + '%'; $('chase').classList.toggle('near', c.gap < 5);
  if (c.gap < 2 && c.bite <= 0) { c.bite = 1.5; sfx.chomp(); shake = .7; hit(V3(0, .5, 1), true); c.gap = 7.5; }
  if (Math.random() < dt * (c.gap < 5 ? 2 : .6)) A.tone(82, .3, 'triangle', .045, 0, 70); }
function endChase(ok) { const c = G.chase; if (!c) return; G.chase = null; $('chase').hidden = true; if (ok) { MUS.play(W.L.mus, 2); [0, 4, 7, 12].forEach((n, i) => A.tone(392 * Math.pow(2, n / 12), i === 3 ? .5 : .16, 'triangle', .05, i * .11)); } else MUS.level(2); const sh = c.sh; obj(sh, sh.position.z, dt => { sh.position.y -= dt * 4; sh.position.z += dt * 6; sh.rotation.x += dt * .4; });
  if (ok) { toast(T('😅 ניצלת מהכריש!', '😅 You escaped the shark!'), 1800); sfx.phew(); addScore(200, F.p, '🦈 +' + 200 * F.mult); } }
/* small edible / danger badges above creatures */
function updBadges(dt, t) { for (const e of W.objs) { if (!e.alive || !e.sz || !e.o) continue; const can = F.stage > e.sz, o = e.o;
    // once Pip is bigger, the creature shrinks, trembles, glows green and gets a 😋 – clearly food now
    const cur = o.scale.x, base = e.lastSet !== undefined && Math.abs(cur - e.lastSet) < 1e-6 ? e.baseS : cur; e.baseS = base;
    e.shr = lerp(e.shr || 1, can ? .5 : 1, dt * 3); const sc = base * e.shr; o.scale.setScalar(sc); e.lastSet = sc;
    for (const c of e.col) if (c.t === 0) { c.r0 = c.r0 || c.r; c.r = c.r0 * e.shr; }
    if (can && !e.badge) { e.badge = emoSprite('😋', 1); e.glow = new THREE.Sprite(glowM); o.add(e.glow); o.add(e.badge); if (!G.eatHint) { G.eatHint = 1; pop(T('😋 עכשיו אתה גדול מהם – תאכל אותם!', '😋 You\'re bigger now – eat them!'), F.p, 'big'); } }
    if (e.badge) { e.badge.visible = e.glow.visible = can; const k = 1 / Math.max(.05, o.scale.x); e.badge.scale.setScalar(k * (1.1 + Math.sin(t * 8) * .15)); e.badge.position.y = 1.8 * k * .6 + .9 / Math.max(.05, o.scale.y); e.glow.scale.setScalar(k * 3.2); if (can) { o.position.x += Math.sin(t * 40) * .015; } } } }
const PAT = { prey: preyP, friend: friendP, power: powerP, current: currentP, whirl: whirlP, split: splitP, plants: plantsCurtain, blocker, ship: shipP, arch: archP, diver: diverP, bubbles: bubbleColumn, pearls: z => pearlArc(z, 16, 8), school, coral: corals, puffer, lion, jelly: jellyP, urchins, turtle, kelp: kelpCurtain, sunfish, sword: swordfish, wreck: wreckP, anchor: anchorP, eel: eelP, barra: barraP, octo: octoP, angler: anglerP, blob: blobP, vent: ventP, icicles, narwhal: narwhalP };

/* ---------- instanced schools of friendly fish ---------- */
function makeSchool(k, n, z, side = false) { const src = MODELS[k], g = new THREE.Group(), ims = []; const s = k === 'barracuda' ? .45 : k === 'neon' ? .28 : .36;
  src.traverse(m => { if (!m.isMesh) return; const im = new THREE.InstancedMesh(m.geometry, m.material, n); im.frustumCulled = false; im.castShadow = false; g.add(im); ims.push(im); });
  const fish = []; for (let i = 0; i < n; i++) fish.push({ o: V3(rnd(-1.6, 1.6), rnd(-1, 1), rnd(-2, 2)), ph: rnd(0, 6) });
  const sd = Math.random() < .5 ? -1 : 1, cx = sd * (side ? rnd(5.5, 9) : rnd(3, 6)), cy = rnd(3, 7.5); add(g, cx, cy, z); let dir = Math.random() < .6 ? -1 : 1;
  obj(g, z, (dt, t) => { if (Math.abs(F.p.z - g.position.z) > 50) return; g.position.z += dir * dt * 2.5; g.position.x = cx + Math.sin(t * .3) * 1.5;
    for (let i = 0; i < n; i++) { const f = fish[i]; const x = f.o.x + Math.sin(t * .9 + f.ph) * .5, y = f.o.y + Math.sin(t * 1.3 + f.ph * 2) * .3, zz = f.o.z + Math.cos(t * .7 + f.ph) * .4; M4.compose(P3.set(x, y, zz), Q.setFromEuler(EU.set(0, dir < 0 ? Math.PI : 0, Math.sin(t + f.ph) * .1)), SC3.setScalar(s)); for (const im of ims) im.setMatrixAt(i, M4); }
    for (const im of ims) im.instanceMatrix.needsUpdate = true; }); }

/* side decor: rocks, kelp forests, corals – no collisions */
function decorate(z0, z1) { const L = W.L;
  for (let z = z0; z > z1; z -= 2.2) for (const sd of [-1, 1]) { const x = sd * rnd(6.5, 22);
    if (L.k === 'tank') { for (let k = 0; k < 2; k++) if (Math.random() < .6) (Math.random() < .45 ? W.P.plantB : W.P.kelp).put(mtx(sd * rnd(5.4, 8.6), 0, z + rnd(-1, 1), rnd(.8, 1.3), rnd(0, 6), 0, 0, rnd(2.5, 9)));
      if (Math.random() < .3) W.P.rock.put(mtx(sd * rnd(5.5, 8.6), 0, z + rnd(-1, 1), rnd(.3, .8), rnd(0, 6), 0, 0, rnd(.25, .5)));
      if (Math.random() < .1) { const k = pick(['ship', 'ruins', 'diver', 'castle', 'chest', 'clam', 'starfish', 'brain', 'fan']); const sc = { ship: .55, ruins: .7, diver: 1.1, castle: .45, chest: 1, clam: .7, starfish: .6, brain: .9, fan: 1.2 }[k]; const c = model(k, sc); c.rotation.y = k === 'ship' ? rnd(-.3, .3) : rnd(-.8, .8) + (sd > 0 ? -.6 : .6); add(c, sd * rnd(6.6, 7.8), k === 'ship' ? .5 : 0, z); }
      if (Math.random() < .12) { const x = sd * rnd(5.5, 8.5), zz = z; obj(null, zz, (dt) => { if (Math.random() < dt * 9) FXB.emit(V3(x + rnd(-.15, .15), .3, zz + rnd(-.15, .15)), V3(rnd(-.15, .15), rnd(2.6, 4), 0), [1, 1, 1], rnd(.08, .18), 3.4, -.5, .95); }); }
      continue; }
    if (Math.random() < .55) W.P.rock.put(mtx(x, rnd(-.4, .4), z + rnd(-1, 1), rnd(.6, 2.4), rnd(0, 6), rnd(-.3, .3)));
    if (L.k === 'kelp') { for (let k = 0; k < 2; k++) W.P.kelp.put(mtx(sd * rnd(5.5, 20), 0, z + rnd(-1, 1), rnd(1, 1.6), rnd(0, 6), 0, 0, rnd(9, 15))); }
    else if (Math.random() < .35 && !L.ice) W.P.kelp.put(mtx(x + rnd(-1, 1), 0, z, rnd(.8, 1.2), rnd(0, 6), 0, 0, rnd(3, L.dark ? 4 : 7)));
    if (L.k === 'reef' && Math.random() < .45) { const c = model(pick(['brain', 'branch', 'fan', 'anemone', 'brain']), rnd(1, 2.4)); c.rotation.y = rnd(0, 6); add(c, sd * rnd(6.5, 16), 0, z + rnd(-1, 1)); }
    if (L.k === 'wreck' && Math.random() < .04) { const c = model('wreck', rnd(.8, 1.3)); c.rotation.set(rnd(-.2, .2), rnd(0, 6), rnd(-.4, .4)); add(c, sd * rnd(13, 22), .5, z); }
    if (L.k === 'wreck' && Math.random() < .05) { const c = model('octopus', .7); add(c, sd * rnd(6.5, 10), .3, z); }
    if (L.ice && Math.random() < .3) W.P.ice.put(mtx(sd * rnd(6, 18), W.surfY - 3, z, rnd(1.5, 3.5), rnd(0, 6), Math.PI, 0, rnd(4, 9)));
    if (L.dark && Math.random() < .2) { const c = model(pick(['lantern', 'blob']), .5); c.rotation.y = rnd(0, 6); add(c, sd * rnd(6.5, 12), rnd(2, 8), z); }
    if (Math.random() < .03 && !L.ice) { const c = model(pick(['clam', 'starfish']), .8); c.rotation.y = rnd(0, 6); add(c, sd * rnd(6, 9), .2, z); }
  } }

/* ================= particles ================= */
const FXB = particles(E, 900, false, { tex: bubT }), FXA = particles(E, 700, true);
/* drifting marine snow around the camera (wraps in the shader) */
const SNOW = (() => { const n = 900, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random() * 40; g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uCam: U.uCam, uC: { value: C('#ffffff') }, uTex: { value: glowT }, uA: { value: .5 } },
    vertexShader: 'uniform float uT; uniform vec3 uCam; varying float vA; void main(){ vec3 p=position; p.y-=uT*.25; p.x+=sin(uT*.3+position.z)*.6; vec3 b=uCam+vec3(-20.,-14.,-34.); vec3 q=mod(p-b,40.)+b; vec4 mv=modelViewMatrix*vec4(q,1.); float d=-mv.z; vA=smoothstep(36.,6.,d)*smoothstep(.5,2.5,d); gl_PointSize=clamp(90./d,1.,9.)*(fract(position.x*7.)*.8+.4); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 uC; uniform sampler2D uTex; uniform float uA; varying float vA; void main(){ gl_FragColor=vec4(uC,texture2D(uTex,gl_PointCoord).a*vA*uA); }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); return m; })();

/* ================= sound ================= */
const sfx = { // soft, bubbly, kid-friendly
  pearl(k = 0) { const f = [784, 880, 988, 1175, 1319, 1568][k % 6]; A.tone(f * .5, .12, 'sine', .035, 0, f * .75); A.tone(f, .16, 'sine', .022, .03); },
  bonk() { A.tone(330, .22, 'sine', .07, 0, 170); A.tone(220, .18, 'triangle', .025, .02, 140); },
  turbo() { A.noise(.5, 'bandpass', 700, 1.2, .06, 0, 1800); A.tone(330, .35, 'sine', .03, 0, 660); },
  warn() { for (let i = 0; i < 2; i++) A.tone(440, .14, 'sine', .04, i * .2, 392); },
  shark() { for (let i = 0; i < 3; i++) { A.tone(98, .28, 'triangle', .06, i * .45); A.tone(104, .28, 'triangle', .05, i * .45 + .22); } },
  chomp() { A.tone(392, .08, 'sine', .05, 0, 587); A.tone(523, .1, 'sine', .04, .07, 784); },
  hide() { A.tone(520, .3, 'sine', .03, 0, 380); },
  phew() { A.tone(523, .2, 'sine', .04, 0, 392); },
  yay() { [0, 4, 7].forEach((n, i) => A.tone(784 * Math.pow(2, n / 12), .18, 'sine', .03, i * .06)); },
  puff() { A.tone(300, .25, 'sine', .05, 0, 600); },
  whoosh() { A.noise(.4, 'bandpass', 600, 1, .07, 0, 1600); },
  hiss() { A.noise(.3, 'bandpass', 2000, 1, .03); },
  splash() { A.noise(.6, 'lowpass', 1800, .8, .18, 0, 300); A.tone(260, .3, 'sine', .04, .05, 520); },
  win() { [0, 4, 7, 12].forEach((n, i) => A.tone(523 * Math.pow(2, n / 12), .3, 'sine', .05, i * .1)); },
  lose() { [7, 4, 0].forEach((n, i) => A.tone(392 * Math.pow(2, n / 12), .3, 'sine', .045, i * .18)); },
  pop() { A.tone(700, .06, 'sine', .035, 0, 1100); },
};

/* ================= the hero ================= */
const F = { o: null, p: V3(0, 4, 0), v: V3(), tx: 0, ty: 4, hp: 3, inv: 0, boost: 0, energy: 1, pearls: 0, hits: 0, hidden: false, dz: 0, spin: 0, stage: 1, food: 0, sc: 1, score: 0, combo: 0, mult: 1, comboT: 0, friends: [], saved: 0, ate: 0, pow: null, powT: 0, mouth: 0, whirl: 0 };
const heroRig = new THREE.Group(); scene.add(heroRig);
function setupHero() { F.o = heroModel(); F.o.scale.setScalar(.5); F.o.rotation.y = Math.PI; heroRig.add(F.o); F.o.traverse(m => { if (m.isMesh) heroMats.push(m.material); }); }
const camPos = V3(0, 6, 8), camLook = V3(0, 4, -10); let shake = 0;

/* ================= input ================= */
const keys = {}; addEventListener('keydown', e => { keys[e.code] = 1; if (e.code === 'Space') turbo(); if (e.code === 'ArrowUp' || e.code === 'Space') pushJump(); }); addEventListener('keyup', e => keys[e.code] = 0);
let drag = null; const cvs = renderer.domElement;
cvs.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, sy: e.clientY, id: e.pointerId }; A.ac(); TUT.moved += 0; });
addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id || G.st !== 'play') return; const k = 9.5 / Math.min(innerWidth, innerHeight * .7); const dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k;
  F.tx = clamp(F.tx + dx, -LANE.x, LANE.x); F.ty = clamp(F.ty - dy, LANE.y0, LANE.y1); TUT.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; });
addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) { if (G.st === 'outro' && G.outA === 1 && drag.sy - e.clientY > 40) pushJump(); drag = null; } }); addEventListener('pointercancel', () => drag = null);
function turbo() { if (G.st !== 'play' || F.hidden) return; if (F.energy < .99) { toast(T('⚡ הטורבו נטען…', '⚡ Turbo charging…'), 900); return; } F.boost = 1.6; F.energy = 0; sfx.turbo(); TUT.turbo = 1; burstAt(F.p, 18, [[1, 1, 1]], 3); }
function burstAt(p, n, cols, sp = 2) { for (let k = 0; k < n; k++) FXB.emit(p, V3(rnd(-1, 1), rnd(-.4, 1), rnd(-1, 1)).multiplyScalar(sp), pick(cols), rnd(.1, .24), rnd(.6, 1.2), -1.5, 1, .92); }

/* ================= game state ================= */
const G = { st: 'title', lv: 0, d: 0, speed: 8, sm: 1, t: 0, end: 0, ev: null, evI: 0, tut: false, done: false };
const TUT = { step: -1, moved: 0, turbo: 0, t: 0, base: 0, pearl0: 0 };
function startLevel(i) {
  G.lv = i; buildWorld(i); G.d = 0; G.t = 0; G.speed = LV[i].sp; G.sm = 1; G.ev = null; G.evI = 0; G.done = false; G.endT = 0; G.chaseDone = 0; G.endSpawned = 0; G.eatHint = 0;
  F.p.set(0, 4, 0); F.tx = 0; F.ty = 4; F.v.set(0, 0, 0); F.hp = 3; F.inv = 0; F.boost = 0; F.energy = 1; F.pearls = 0; F.hits = 0; F.hidden = false; F.spin = 0; heroRig.visible = true; heroRig.scale.setScalar(1);
  F.stage = 1; F.food = 0; F.sc = 1; F.score = 0; F.combo = 0; F.mult = 1; F.ate = 0; F.saved = 0; F.lets = 0; clearFriends(); endPower(); if (G.chase) { G.chase = null; } $('chase').hidden = true; $('scoreC').textContent = 0; G.powN = 0;
  camPos.set(0, 6.5, 7); camLook.set(0, 4, -10);
  G.tut = false; TUT.step = G.tut ? 0 : -1; TUT.moved = 0; TUT.turbo = 0; TUT.t = 0; G.tutLen = 0;
  if (G.tut) W.genD = 99999; // the tutorial places its own things
  W.letZ = [.17, .37, .57, .74].map(f => levelLen() * f + rnd(-15, 15)); W.letI = 0; updLets();
  decorate(20, -110); W.decoD = -110;
  $('alert').hidden = true; $('tip').hidden = true; $('hand').hidden = true; arrowTo(null);
  G.st = 'play'; showHUD(1); updHUD(); MUS.play(LV[i].mus, 2); MUS.muffle(false);
  if (!G.tut) toast(LV[i].ic + ' ' + LN(i), 2200); else tutStep(0);
}
const levelLen = () => G.endless ? G.eLen : LV[G.lv].len + G.tutLen;
/* ================= Open Ocean: endless mode (unlocked after the last level) ================= */
const endlessOpen = () => (S.stars[LV.length - 1] || 0) > 0;
function startEndless() { A.ac(); sheet(null); $('title').hidden = true; fade(1, .25); setTimeout(() => { if (OUT) OUT.visible = false; SNOW.uniforms.uA.value = .5;
  const o = [1, 2, 3, 4, 5]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  G.endless = 1; G.eSeg = 0; G.eTot = 0; G.eOrder = o; G.eLen = 520; startLevel(o[0]); applyEndless(); fade(0, .5); }, 260); }
function applyEndless() { G.speed = LV[G.lv].sp * Math.min(1.6, 1 + G.eSeg * .08); $('prog').hidden = true; $('distP').hidden = false;
  toast('🌊 ' + T('האוקיינוס הפתוח – קטע ', 'Open Ocean – stage ') + (G.eSeg + 1) + (G.eSeg ? T(' · מהר יותר!', ' · faster!') : ''), 2200); }
function nextSeg() { const c = { hp: F.hp, score: F.score + F.friends.length * 100, stage: F.stage, food: F.food, pearls: F.pearls, ate: F.ate, saved: F.saved, hits: F.hits };
  G.eTot += G.d; G.eSeg++; G.st = 'trans'; fade(1, .3); sfx.yay();
  setTimeout(() => { startLevel(G.eOrder[G.eSeg % G.eOrder.length]); Object.assign(F, c); F.sc = 1 + (F.stage - 1) * .28; updHUD(); applyEndless(); fade(0, .5); }, 320); }
function endlessOver() { const dist = Math.round(G.eTot + G.d), rec = F.score > (S.eBest || 0); S.eBest = Math.max(S.eBest || 0, F.score); S.eDist = Math.max(S.eDist || 0, dist); S.pearls = (S.pearls || 0) + F.pearls; S.save();
  $('eT').textContent = '🌊 ' + T('האוקיינוס הפתוח', 'Open Ocean'); $('eStars').innerHTML = '';
  $('eP').innerHTML = `<b class="big">⭐ ${F.score}</b>${rec ? ' ' + T('🏆 שיא חדש!', '🏆 New record!') : ''}<br>📏 ${dist} ${T('מטר', 'm')} &nbsp; 🌊 ${G.eSeg + 1}<br>✨ ${F.pearls} &nbsp; 😋 ${F.ate} &nbsp; 🐟 ${F.saved}<br>🏆 ${T('שיא', 'Best')}: ${S.eBest} · ${S.eDist} ${T('מטר', 'm')}`;
  $('eNext').hidden = true; sheet('endSheet'); MUS.play('title', 1); }
function stream() { // spawn content ahead and drop what's behind
  const L = W.L; const ahead = G.d + 95;
  const sp = G.speed * (1 + Math.min(.25, G.d / 3000));
  while (W.genD < ahead && W.genD < levelLen() - 14) { const evNear = false;
    let k = G.chase && Math.random() < .3 ? 'current' : pick(L.obs); if (k === W.lastK && L.obs.length > 2) k = pick(L.obs); W.lastK = k; const used = PAT[k](-W.genD); const gap = Math.max(sp * rnd(2.4, 2.9), used * .75);
    W.powN = (W.powN || 0) + 1; if (W.letI < 4 && W.genD >= W.letZ[W.letI]) letterP(-(W.genD + gap * .5), W.letI++); else if (W.powN % 5 === 0 && !G.tut) { if (!W.rideDone && W.powN >= 10 && W.L.k !== 'tank' && !G.chase) { W.rideDone = 1; rideP(-(W.genD + gap * .5)); } else powerP(-(W.genD + gap * .5)); } else if (Math.random() < .7) preyP(-(W.genD + gap * .45)); else pearlArc(-(W.genD + gap * .5), 6, 4);
    if (G.chase && Math.random() < .5) currentP(-(W.genD + gap * .4)); W.genD += gap; }
  if (W.schD === undefined) W.schD = G.d + 30; while (W.schD < ahead) { if (L.schools.length) makeSchool(pick(L.schools), 10, -W.schD, true); W.schD += rnd(30, 50); }
  if (-W.decoD < ahead + 30) { decorate(W.decoD, W.decoD - 40); W.decoD -= 40; }
  for (const e of W.objs) if (e.alive && e.z - F.p.z > 40 && (!e.o || e.o.position.z - F.p.z > 40)) { e.alive = false; if (e.o) W.g.remove(e.o); }
  if (W.objs.length > 260) W.objs = W.objs.filter(e => e.alive);
}
/* ---------- collisions ---------- */
function collide() { if (F.hidden) return; const fr = .48 * F.sc * (F.pow === 'giant' ? 1.7 : 1), p = F.p, nm = 1.1;
  for (const e of W.objs) { if (!e.alive || !e.col.length) continue; if (Math.abs(e.z - p.z) > 30 && !e.upd) continue;
    for (const c of e.col) { let d2, rr, n;
      if (c.t === 0) { const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z; d2 = dx * dx + dy * dy + dz * dz; rr = c.r + fr; n = [dx, dy, dz]; }
      else { if (p.y < c.y0 - fr || p.y > c.y1 + fr) continue; const sx = c.sway ? kelpSway(c.x, c.z, p.y - c.y0) : 0; const dx = p.x - (c.x + sx), dz = p.z - c.z; d2 = dx * dx + dz * dz; rr = c.r + fr; n = [dx, 0, dz]; }
      if (d2 < rr * rr) { if (e.sz && F.stage > e.sz) { eat(e, 4); break; } if (F.pow === 'giant' || F.pow === 'ride') { smash(e); break; } if (F.inv > 0) continue; return hit(V3(...n)); }
      if (!e.nm && d2 < (rr + nm) * (rr + nm) && n[2] > -.2 && n[2] < .6 && F.inv <= 0) { e.nm = 1; nearMiss(p); } } } }
function smash(e) { e.alive = false; if (e.o) W.g.remove(e.o); else for (const c of e.col) burstAt(V3(c.x, c.t ? F.p.y : c.y, c.z), 6, [[1, 1, 1]], 2); sfx.bonk(); shake = .35; burstAt(F.p, 20, [[1, .9, .5], [1, 1, 1]], 4); addScore(25, F.p, '💥 +' + 25 * F.mult); combo(1); }
function hit(n, bite = false) { if (G.tut) { F.inv = 1; n.y = 0; F.tx = clamp(F.tx + Math.sign(n.x || 1) * 1.6, -LANE.x, LANE.x); sfx.bonk(); shake = .3; return; }
  comboBreak(); if (G.chase && !bite) G.chase.gap -= 3.5;
  if (F.pow === 'shield') { endPower(); F.inv = 1.2; sfx.pop(); burstAt(F.p, 26, [[.6, 1, 1]], 4); pop(T('🛡️ המגן הציל אותך!', '🛡️ The shield saved you!'), F.p, 'good'); F.tx = clamp(F.tx + Math.sign(n.x || 1) * 1.4, -LANE.x, LANE.x); return; }
  if (F.friends.length) { loseFriend(); F.inv = 1.4; F.spin = .6; shake = .4; sfx.bonk(); F.tx = clamp(F.tx + Math.sign(n.x || 1) * 1.6, -LANE.x, LANE.x); return; }
  F.hp--; F.hits++; F.inv = 1.8; F.spin = 1; shake = .55; E.grade.uniforms.uFlash.value = .6; sfx.bonk();
  F.tx = clamp(F.tx + Math.sign(n.x || (Math.random() - .5)) * 1.8, -LANE.x, LANE.x); F.ty = clamp(F.ty + (n.y > 0 ? 1 : -1) * 1, LANE.y0, LANE.y1);
  burstAt(F.p, 14, [[1, 1, .6], [1, .8, .3]], 2.5); updHUD(); if (F.hp <= 0) fail(); }
function collect() { const p = F.p, mr = F.boost > 0 ? 1.6 : 1.0;
  for (const q of W.pearls) { if (q.got || Math.abs(q.z - p.z) > 2) continue; const dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z; if (dx * dx + dy * dy + dz * dz < mr * mr) { q.got = true; W.P.pearl.hide(q.i); F.pearls++; sfx.pearl(F.pearls); FXA.burst(V3(q.x, q.y, q.z), 6, [[2.4, 2.2, 2.4], [2.4, 1.6, 2.2]], 1.5, .18, .5, 0); updHUD(); } } }

/* ================= danger events: hide from the shark / the cat ================= */
function startEvent(tut = false) { const L = W.L; const x = clamp(rnd(-3, 3), -3, 3), ahead = tut ? 26 : 24;
  const spot = hideSpot(x, F.p.z - ahead); G.ev = { st: 'warn', t: 0, dur: tut ? 999 : 4.4, spot, tut, kind: L.danger };
  obj(spot.g, spot.g.position.z, null, spot.col);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.85, 40), new THREE.MeshBasicMaterial({ color: C('#7fffb0').multiplyScalar(2), transparent: true, opacity: .8, depthWrite: false, fog: false, side: THREE.DoubleSide })); ring.position.copy(spot.hide); ring.position.z += .4; W.g.add(ring); G.ev.ring = ring;
  if (L.danger === 'paw') { const pw = model('paw', 1.1); pw.rotation.x = Math.PI; add(pw, x, 22, spot.hide.z - 1); G.ev.foe = pw; }
  else { const sh = model(L.danger === 'hammer' ? 'hammer' : 'shark', 1.0); if (L.dark) sh.traverse(m => { if (m.isMesh && m.material.vertexColors) { m.material = m.material.clone(); swimify(m.material, .5, 3, 3, 'darkshark'); m.material.color.set('#6a7a9a'); } });
    const dir = Math.random() < .5 ? -1 : 1; sh.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; add(sh, -dir * 17, 6, spot.hide.z - 8); G.ev.foe = sh; G.ev.dir = dir; }
  MUS.level(3); sfx.shark(); $('alert').hidden = tut; $('alert').textContent = L.danger === 'paw' ? T('🐱 חתול! מהר להתחבא בטירה!', '🐱 A cat! Hide in the castle!') : T('🦈 כריש! מהר להתחבא!', '🦈 Shark! Hide quickly!');
}
function updEvent(dt, t) { const ev = G.ev; if (!ev) return; ev.t += dt; const s = ev.spot, foe = ev.foe;
  if (ev.ring) { ev.ring.scale.setScalar(1 + Math.sin(t * 6) * .08); ev.ring.material.opacity = ev.st === 'warn' ? .8 : 0; ev.ring.lookAt(camera.position); }
  arrowTo(ev.st === 'warn' ? s.hide : null);
  if (ev.st === 'warn') { G.sm = lerp(G.sm, ev.tut ? .25 : .55, dt * 2);
    if (ev.kind !== 'paw') { foe.position.x += ev.dir * dt * 1.6; foe.position.z = s.hide.z - 8; foe.position.y = 6 + Math.sin(ev.t * 1.5) * .5; }
    else foe.position.y = lerp(foe.position.y, 15, dt);
    if (F.p.distanceTo(s.hide) < s.r) { ev.st = 'hide'; ev.t = 0; F.hidden = true; sfx.hide(); MUS.muffle(true); $('alert').textContent = T('🤫 שששש… מתחבאים', '🤫 Shhh… hiding'); }
    else if (ev.t > ev.dur || F.p.z < s.hide.z - 2.5) { ev.st = 'attack'; ev.t = 0; } }
  else if (ev.st === 'hide') { G.sm = lerp(G.sm, 0, dt * 4); F.tx = lerp(F.tx, s.hide.x, dt * 5); F.ty = lerp(F.ty, s.hide.y, dt * 5);
    const k = clamp(ev.t / 4, 0, 1);
    if (ev.kind === 'paw') { const sw = Math.sin(ev.t * 2.2) * 3; foe.position.set(s.hide.x + sw, ev.t < 3 ? lerp(foe.position.y, 3.4, dt * 3) : lerp(foe.position.y, 24, dt * 2), s.hide.z - .5); foe.rotation.z = Math.sin(ev.t * 2.2) * .4; if (ev.t > .9 && !ev.sw) { ev.sw = 1; sfx.whoosh(); } }
    else { foe.position.x = ev.dir * lerp(-14, 22, k); foe.position.z = s.hide.z - 3; foe.position.y = 5.6 + Math.sin(ev.t * 2) * .3; foe.rotation.y = (ev.dir > 0 ? Math.PI / 2 : -Math.PI / 2) + (k > .4 && k < .6 ? Math.sin(ev.t * 6) * .35 : 0);
      if (k > .42 && !ev.sniff) { ev.sniff = 1; toast('❓', 900); } }
    if (ev.t > (ev.kind === 'paw' ? 4.2 : 4.4)) endEvent(true); }
  else if (ev.st === 'attack') { G.sm = lerp(G.sm, .5, dt * 3);
    if (ev.kind === 'paw') { foe.position.lerp(V3(F.p.x, F.p.y + 1.2, F.p.z), dt * 6); }
    else { foe.position.lerp(V3(F.p.x - ev.dir * 1.5, F.p.y, F.p.z - .5), dt * 5); }
    if (ev.t > .55 && !ev.bit) { ev.bit = 1; sfx.chomp(); F.hidden = false; hit(V3(ev.dir || 1, .5, 0)); }
    if (ev.t > 1.6) endEvent(false); } }
function endEvent(ok) { const ev = G.ev; G.ev = null; F.hidden = false; MUS.muffle(false); MUS.level(2); $('alert').hidden = true; arrowTo(null); if (ev.ring) W.g.remove(ev.ring);
  if (ev.foe) { const foe = ev.foe; const e = obj(foe, foe.position.z, (dt) => { foe.position.x += (ev.dir || 0) * dt * 12; foe.position.y += ev.kind === 'paw' ? dt * 14 : 0; }); }
  if (ok) { toast(T('😅 פיו! הוא עבר', '😅 Phew! It swam away'), 1600); sfx.phew(); F.pearls += 5; updHUD(); }
  F.ty = clamp(F.ty + 1.5, LANE.y0, LANE.y1); G.sm = 1; if (ev.tut) tutStep(5); }
/* screen arrow pointing at the hide spot */
const AV = V3(); function arrowTo(p) { const el = $('arrow'); if (!p) { el.hidden = true; return; } AV.copy(p).project(camera); const on = Math.abs(AV.x) < .85 && Math.abs(AV.y) < .85 && AV.z < 1;
  el.hidden = false; const x = (clamp(AV.x, -.85, .85) * .5 + .5) * innerWidth, y = (-clamp(AV.y, -.85, .85) * .5 + .5) * innerHeight; el.style.transform = `translate(${x}px,${y - (on ? 60 : 0)}px) translate(-50%,-50%) ${on ? '' : `rotate(${Math.atan2(-AV.y, AV.x) * 180 / Math.PI + 90}deg)`}`; el.textContent = on ? '⬇️' : '⬆️'; }

/* ================= tutorial (first time only) ================= */
function tutStep(n) { TUT.step = n; TUT.t = 0; const tip = $('tip'), hand = $('hand'); hand.className = ''; hand.hidden = true; $('turboBtn').classList.remove('pulse');
  const say = (he, en) => { tip.hidden = false; tip.textContent = T(he, en); tip.classList.remove('pop'); void tip.offsetWidth; tip.classList.add('pop'); };
  if (n === 0) { say('👆 גררו את האצבע על המסך כדי לשחות', '👆 Drag your finger to swim'); hand.hidden = false; hand.className = 'drag'; }
  if (n === 1) { say('✨ אספו את הפנינים!', '✨ Collect the pearls!'); TUT.pearl0 = F.pearls; TUT.zEnd = F.p.z - 26; for (let k = 0; k < 7; k++) pearl(Math.sin(k * .7) * 2.2, 4 + Math.cos(k * .6) * 1.4, F.p.z - 14 - k * 1.7); sfx.pop(); }
  if (n === 2) { say('🌿 אל תתנגשו בצמחים – עברו ברווח', '🌿 Don\'t bump the plants – swim through the gap'); const z = F.p.z - 22; plantsCurtain(z); TUT.zEnd = z - 2; }
  if (n === 3) { say('😋 אכלו דגים קטנים כדי לגדול!', '😋 Eat little fish to grow!'); TUT.ate0 = F.ate; const z = F.p.z - 16; preyP(z); preyP(z - 8); TUT.zEnd = z - 16; }
  if (n === 4) { say('⚡ לחצו על הטורבו כדי לשחות מהר', '⚡ Tap turbo to swim fast'); F.energy = 1; $('turboBtn').classList.add('pulse'); hand.hidden = false; hand.className = 'tap'; }
  if (n === 5) { say('🎉 מעולה! עכשיו לבד – הגיעו לסוף האקווריום', '🎉 Great! Now on your own – reach the end of the tank'); S.tut = 1; S.save(); G.tutLen = G.d + 10; W.genD = G.d + 30; setTimeout(() => { if (TUT.step === 5) { $('tip').hidden = true; TUT.step = -1; G.tut = false; } }, 3200); }
}
function updTut(dt) { if (TUT.step < 0 || TUT.step >= 4.5) return; TUT.t += dt;
  if (TUT.step === 0) { G.sm = .45; if (TUT.moved > 7 && TUT.t > 1.2) { sfx.yay(); tutStep(1); } }
  else if (TUT.step === 1) { G.sm = .6; if (F.p.z < TUT.zEnd) { if (F.pearls - TUT.pearl0 >= 3) sfx.yay(); tutStep(2); } }
  else if (TUT.step === 2) { G.sm = .6; if (F.p.z < TUT.zEnd) { sfx.yay(); tutStep(3); } }
  else if (TUT.step === 3) { G.sm = .55; if (F.ate - TUT.ate0 >= 4 || F.p.z < TUT.zEnd) { sfx.yay(); tutStep(4); } }
  else if (TUT.step === 4) { G.sm = .4; if (TUT.turbo && TUT.t > .8) { TUT.step = 4.5; setTimeout(() => tutStep(5), 1400); } } }

/* ================= level end: the great escape (aquarium) & the current gate (ocean) ================= */
let OUT = null;
function buildOut() { OUT = new THREE.Group(); OUT.visible = false; scene.add(OUT);
  const M = (c, r = .7, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(c), roughness: r }, o));
  const box = (w, h, d, m, x, y, z, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; b.castShadow = b.receiveShadow = true; OUT.add(b); return b; };
  // ---- cosy room ----
  const wood = M('#ffffff', .65, { map: tex(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = `hsl(28,${48 + Math.random() * 10}%,${42 + Math.random() * 10}%)`; x.fillRect(0, i * 32, w, 31); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, i * 32 + 30, w, 2); x.fillRect(Math.random() * w, i * 32, 2, 31); } }, 3, 4) });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 16), wood); fl.rotation.x = -Math.PI / 2; fl.position.z = 2; fl.receiveShadow = true; OUT.add(fl);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40), M('#ffffff', .95, { map: tex(256, 256, (x, w) => { for (let r = 128; r > 0; r -= 16) { x.fillStyle = ['#ff8a7a', '#ffd27a', '#7ad8c8', '#fff4e0'][(r / 16) % 4]; x.beginPath(); x.arc(128, 128, r, 0, TAU); x.fill(); } }) })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, .01, 3.2); OUT.add(rug);
  const paper = M('#ffffff', .9, { map: tex(256, 256, (x, w, h) => { x.fillStyle = '#d8f0e4'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(i * 32, 0, 12, h); } x.fillStyle = 'rgba(255,170,150,.45)'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc((i * 61) % w, (i * 97) % h, 3, 0, TAU); x.fill(); } }, 3, 2) });
  const wb = (w, h, x, y) => box(w, h, .4, paper, x, y, -6); wb(8, 8, -6, 4); wb(8, 8, 6, 4); wb(4, 1.5, 0, .75); wb(4, 3.5, 0, 6.25);
  for (const sx of [-1, 1]) box(.4, 8, 16, paper, sx * 6, 4, 2); box(12.4, .4, 16, M('#fff8ee', .9), 0, 8, 2);
  const trim = M('#ffffff', .5); box(12, .5, .1, trim, 0, .25, -5.78); for (const sx of [-1, 1]) box(.1, .5, 16, trim, sx * 5.78, .25, 2);
  // window frame, open shutters, sill and curtains
  const fw = M('#f4f0e8', .45); for (const [w, h, x, y] of [[4.5, .25, 0, 1.45], [4.5, .25, 0, 4.55], [.25, 3.3, -2.12, 3], [.25, 3.3, 2.12, 3]]) box(w, h, .6, fw, x, y, -6);
  box(4.8, .14, .9, fw, 0, 1.38, -5.6); const glassM = new THREE.MeshPhysicalMaterial({ color: C('#d8f4ff'), transparent: true, opacity: .25, roughness: .05, depthWrite: false });
  for (const sx of [-1, 1]) { const sh = new THREE.Group(); const pane = new THREE.Mesh(new THREE.BoxGeometry(2, 3, .08), glassM); pane.position.x = sx * 1; sh.add(pane); for (const [w, h, x, y] of [[2, .12, 1, 1.45], [2, .12, 1, -1.45], [.12, 3, 0, 0], [.12, 3, 2, 0], [2, .08, 1, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .12), fw); b.position.set(sx * x, y, 0); sh.add(b); } sh.position.set(sx * 2.05, 3, -6.3); sh.rotation.y = sx * -1.9; OUT.add(sh); }
  const curM = new THREE.MeshStandardMaterial({ color: C('#ff8a7a'), roughness: .8, side: THREE.DoubleSide }); OUT.curt = [];
  for (const sx of [-1, 1]) { const g = new THREE.PlaneGeometry(1.4, 4.6, 14, 10); const c = new THREE.Mesh(g, curM); c.position.set(sx * 2.7, 3.2, -5.55); c.castShadow = true; c.userData.base = g.attributes.position.array.slice(); OUT.add(c); OUT.curt.push(c); }
  box(5.8, .12, .12, M('#8a5a3a', .5), 0, 5.5, -5.5);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.22, .16, .35, 16), M('#e8784a', .6)); pot.position.set(-1.6, 1.62, -5.5); OUT.add(pot); for (let k = 0; k < 6; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), M('#4ab85a', .6)); lf.scale.set(1, 1.8, .5); lf.position.set(-1.6 + Math.sin(k) * .15, 1.95 + k * .03, -5.5 + Math.cos(k) * .1); lf.rotation.z = (k - 2.5) * .35; OUT.add(lf); }
  const boat = model('ship', .045); boat.position.set(1.5, 1.47, -5.5); boat.rotation.y = 1.2; OUT.add(boat);
  // shelf with books + lamp
  box(.5, .1, 3, M('#8a5a3a', .6), -5.5, 4.2, 1); const BK = ['#e85a5a', '#5a8ae8', '#ffd23a', '#5ac88a', '#c86ae8']; for (let k = 0; k < 9; k++) { const h = rnd(.45, .7); box(.36, h, rnd(.12, .2), M(BK[k % 5], .7), -5.5, 4.25 + h / 2, -.2 + k * .26); }
  const lampG = new THREE.Mesh(new THREE.SphereGeometry(.28, 16, 12), new THREE.MeshBasicMaterial({ color: C('#ffe2a0').multiplyScalar(1.6) })); lampG.position.set(-5.4, 4.62, 2.3); OUT.add(lampG); const lampL = new THREE.PointLight('#ffcf8a', 6, 9, 1.5); lampL.position.copy(lampG.position); OUT.add(lampL);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ map: tex(160, 120, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8ad0f0'); g.addColorStop(1, '#1a7ab0'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.font = '64px sans-serif'; x.textAlign = 'center'; x.fillText('🐠', 80, 88); x.strokeStyle = '#c8a050'; x.lineWidth = 10; x.strokeRect(0, 0, w, h); }) })); pic.position.set(-4, 5, -5.75); OUT.add(pic);
  // ---- the aquarium on its cabinet ----
  box(2.4, 1.2, 4.4, M('#7a4a2a', .55), 0, .6, -1); const trimB = M('#1a2a30', .35, { metalness: .4 });
  { const gm = new THREE.Mesh(new THREE.BoxGeometry(2, 2.1, 4), new THREE.MeshPhysicalMaterial({ color: C('#e0fff8'), transparent: true, opacity: .16, roughness: .03, depthWrite: false })); gm.position.set(0, 2.3, -1); OUT.add(gm); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.06, 2.12, .06, trimB, sx * 1, 2.3, -1 + sz * 2); for (const y of [1.25, 3.35]) { for (const sx of [-1, 1]) box(.06, .06, 4.04, trimB, sx * 1, y, -1); for (const sz of [-1, 1]) box(2.04, .06, .06, trimB, 0, y, -1 + sz * 2); }
  { const wm = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.72, 3.94), new THREE.MeshStandardMaterial({ color: C('#3ac8e0'), transparent: true, opacity: .38, roughness: .1, depthWrite: false })); wm.position.set(0, 2.14, -1); OUT.add(wm); }
  const wsurf = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 3.94, 12, 24), new THREE.MeshStandardMaterial({ color: C('#bff4ff'), transparent: true, opacity: .5, roughness: .05, metalness: .2 })); wsurf.rotation.x = -Math.PI / 2; wsurf.position.set(0, 3.0, -1); OUT.add(wsurf); OUT.wsurf = wsurf; wsurf.userData.base = wsurf.geometry.attributes.position.array.slice();
  const grav = new THREE.Mesh(new THREE.BoxGeometry(1.94, .18, 3.94), M('#ffffff', .9, { map: FLOORT.gravel() })); grav.position.set(0, 1.33, -1); OUT.add(grav);
  const cs = model('castle', .14); cs.position.set(-.5, 1.4, .3); OUT.add(cs); const sh2 = model('ship', .14); sh2.position.set(.45, 1.5, -1.8); OUT.add(sh2);
  for (let k = 0; k < 7; k++) { const pl = new THREE.Mesh(GEO.kelp, swayMat(k % 2 ? '#3ad86a' : '#ff6ab8')); pl.scale.set(.5, rnd(.5, 1.3), .5); pl.position.set(rnd(-.85, .85), 1.4, rnd(-2.8, .8)); OUT.add(pl); }
  const ledL = new THREE.PointLight('#bfefff', 5, 4, 1.6); ledL.position.set(0, 3.3, -1); OUT.add(ledL);
  // ---- outside: wooden deck, golden-hour sea and sky ----
  const deckM = M('#8a6a4a', .85); for (let k = 0; k < 10; k++) box(5, .14, .42, deckM, 0, -1.1, -6.5 - k * .46); for (const sx of [-1, 1]) for (const z of [-6.6, -10.4]) box(.3, 4, .3, deckM, sx * 2.3, -3, z);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 260, 120, 60), new THREE.ShaderMaterial({ uniforms: { uT: U.uT }, fog: false, side: THREE.DoubleSide,
    vertexShader: 'uniform float uT; varying vec3 vW; varying float vH; void main(){ vec3 p=position; float h=sin(p.x*.22+uT*1.2)*.22+sin(p.y*.31+uT*.9)*.18+sin((p.x+p.y)*.6+uT*2.)*.06; p.z+=h; vH=h; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: CAUS + 'uniform float uT; varying vec3 vW; varying float vH; void main(){ vec3 V=normalize(cameraPosition-vW); if(!gl_FrontFacing){ float c=causF(vW.xz*.5,uT*1.4); gl_FragColor=vec4(vec3(.45,.85,.95)+c*.35,1.); return; } float fr=pow(1.-max(V.y,0.),3.); vec3 deep=vec3(.02,.32,.52), shal=vec3(.1,.62,.78); vec3 c=mix(deep,shal,clamp(vH*2.+.5,0.,1.)); vec3 sky=vec3(.95,.72,.55); c=mix(c,sky,fr*.6); vec3 L=normalize(vec3(.15,.12,-1.)); vec3 R=reflect(-V,vec3(0.,1.,0.)); float gl=pow(max(dot(R,L),0.),180.); c+=vec3(1.,.85,.55)*gl*3.; c+=vec3(1.)*smoothstep(.3,.42,vH)*.35; float d=length(vW.xz-vec2(0.,-17.6)); gl_FragColor=vec4(c,1.); }' }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, -3, -130); OUT.add(sea);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vP; void main(){ vec3 d=normalize(vP); float h=d.y; vec3 c=mix(vec3(1.,.76,.55),vec3(.42,.66,.95),clamp(h*2.6,0.,1.)); c=mix(c,vec3(.22,.45,.85),clamp(h*1.2-.3,0.,1.)); float s=max(dot(d,normalize(vec3(.15,.1,-1.))),0.); c+=vec3(1.,.7,.4)*pow(s,8.)*.6+vec3(1.,.9,.7)*pow(s,200.)*2.; if(h<0.) c=vec3(.05,.35,.55); gl_FragColor=vec4(c,1.); }' })); OUT.add(sky);
  const sunD = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: C('#fff0c0').multiplyScalar(3), fog: false, depthWrite: false })); sunD.scale.setScalar(60); sunD.position.set(30, 18, -200); OUT.add(sunD);
  const cloudT = tex(256, 128, (x, w, h) => { for (let i = 0; i < 9; i++) { const g = x.createRadialGradient(40 + i * 22, 70 + Math.sin(i) * 14, 0, 40 + i * 22, 70 + Math.sin(i) * 14, 40); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } });
  for (let k = 0; k < 9; k++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, color: C('#fff2e6'), transparent: true, opacity: .85, fog: false, depthWrite: false })); c.scale.set(rnd(30, 55), rnd(12, 20), 1); c.position.set(rnd(-120, 120), rnd(22, 55), rnd(-190, -150)); OUT.add(c); }
  const isl = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 12, 0, TAU, 0, Math.PI / 2), M('#4a8a4a', .9)); isl.scale.y = .45; isl.position.set(-50, -3.2, -140); OUT.add(isl);
  const lh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.5, 10, 16), M('#ffffff', .6)); lh.position.set(-46, 5, -140); OUT.add(lh); for (let k = 0; k < 3; k++) { const s2 = new THREE.Mesh(new THREE.CylinderGeometry(1.25 - k * .15, 1.32 - k * .15, 1.3, 16), M('#e84a4a', .6)); s2.position.set(-46, 1 + k * 3, -140); OUT.add(s2); }
  const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: C('#ffe080').multiplyScalar(2.5), fog: false, depthWrite: false })); beacon.scale.setScalar(6); beacon.position.set(-46, 10.6, -140); OUT.add(beacon);
  OUT.gulls = []; const gullT = tex(64, 32, (x) => { x.strokeStyle = '#2a2a3a'; x.lineWidth = 4; x.beginPath(); x.moveTo(4, 20); x.quadraticCurveTo(18, 4, 32, 18); x.quadraticCurveTo(46, 4, 60, 20); x.stroke(); });
  for (let k = 0; k < 5; k++) { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: gullT, transparent: true, fog: false, depthWrite: false })); g.scale.set(3, 1.5, 1); g.position.set(rnd(-40, 40), rnd(10, 24), rnd(-90, -50)); g.userData.v = rnd(2, 4) * (Math.random() < .5 ? -1 : 1); OUT.add(g); OUT.gulls.push(g); }
  OUT.lt = new THREE.DirectionalLight('#ffd9a8', 2.6); OUT.lt.position.set(3, 8, -14); OUT.lt.castShadow = true; OUT.add(OUT.lt); OUT.add(new THREE.HemisphereLight('#fff2e0', '#d8a878', .85));
  // ---- under the sea: the first look at the ocean ----
  const U2 = new THREE.Group(); OUT.add(U2); OUT.under = U2;
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(120, 120, 40, 40), causify(new THREE.MeshStandardMaterial({ map: FLOORT.sand(), roughness: .95 }), 2)); sand.rotation.x = -Math.PI / 2; { const p = sand.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * .2) * .6 + Math.cos(p.getY(i) * .17) * .5 + Math.abs(p.getX(i)) * .06); sand.geometry.computeVertexNormals(); }
  sand.position.set(0, -16, -50); U2.add(sand);
  for (let k = 0; k < 26; k++) { const kk = pick(['brain', 'branch', 'fan', 'anemone', 'brain', 'branch']); const c = model(kk, rnd(1.2, 2.6)); c.rotation.y = rnd(0, 6); const sd = Math.random() < .5 ? -1 : 1; c.position.set(sd * rnd(3, 22), -16, -18 - rnd(0, 55)); U2.add(c); }
  for (let k = 0; k < 30; k++) { const kp = new THREE.Mesh(GEO.kelp, swayMat('#3aa85a')); kp.scale.set(1, rnd(5, 11), 1); kp.position.set((Math.random() < .5 ? -1 : 1) * rnd(4, 25), -16, -20 - rnd(0, 55)); U2.add(kp); }
  const rm = new THREE.MeshBasicMaterial({ color: C('#fff6d8'), transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, map: tex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) });
  for (let k = 0; k < 10; k++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(rnd(1.5, 4), 18), rm); r.position.set(rnd(-14, 14), -10, -20 - rnd(0, 40)); r.rotation.set(0, rnd(-.5, .5), rnd(-.3, -.15)); U2.add(r); }
  OUT.welcome = []; for (let k = 0; k < 14; k++) { const f = model(pick(['tang', 'guppy', 'neon', 'parrot']), rnd(.3, .45)); f.userData.ph = rnd(0, TAU); f.userData.r = rnd(2.2, 4); f.userData.y = rnd(-1.5, 1.5); f.visible = false; U2.add(f); OUT.welcome.push(f); }
  const tt = model('turtle', 1.2); tt.position.set(6, -9, -34); tt.rotation.y = -1.9; U2.add(tt); OUT.turtle = tt;
  OUT.rings = []; for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.RingGeometry(.8, 1.1, 48), new THREE.MeshBasicMaterial({ color: C('#ffffff'), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); r.rotation.x = -Math.PI / 2; r.position.set(0, -2.9, -17.6); OUT.add(r); OUT.rings.push(r); }
  const netT = tex(256, 256, (x, w) => { x.strokeStyle = '#d8c8a0'; x.lineWidth = 5; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, w); x.stroke(); x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); } });
  const net = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 16, 0, TAU, 0, Math.PI * .6), new THREE.MeshStandardMaterial({ map: netT, transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .9 })); net.visible = false; U2.add(net); OUT.net = net;
  OUT.fam = [tintClone(.8, '#ffb0c8'), tintClone(.4, '#fff0a0'), tintClone(.42, '#d8c0ff'), tintClone(.38, '#b0ffd0')]; for (const f of OUT.fam) { f.visible = false; U2.add(f); }
  OUT.pos = V3(); }
function outAmbient(dt, t) { if (!OUT || !OUT.visible) return;
  for (const c of OUT.curt) { const p = c.geometry.attributes.position, b = c.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; p.setZ(i, Math.sin(x * 9) * .08 + Math.sin(t * 1.8 + y * 1.2 + x * 2) * .12 * (1 - (y + 2.3) / 4.6)); } p.needsUpdate = true; c.geometry.computeVertexNormals(); }
  { const p = OUT.wsurf.geometry.attributes.position, b = OUT.wsurf.userData.base; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(b[i * 3] * 6 + t * 3) * .02 + Math.sin(b[i * 3 + 1] * 4 - t * 2.4) * .02 + (G.outA === 1 ? Math.sin(Math.hypot(b[i * 3] - heroRig.position.x, b[i * 3 + 1] + heroRig.position.z + 1) * 9 - t * 10) * .015 * (G.kick > 0 ? 3 : 1) : 0)); p.needsUpdate = true; }
  for (const g of OUT.gulls) { g.position.x += g.userData.v * dt; if (Math.abs(g.position.x) > 60) g.position.x *= -.98; g.scale.y = 1.5 * (.7 + Math.abs(Math.sin(t * 6 + g.position.z)) * .5); }
  if (G.outA === 1 && Math.random() < dt * 8) FXB.emit(V3(.6, 1.5, -2.6), V3(rnd(-.05, .05), rnd(.8, 1.2), 0), [1, 1, 1], rnd(.03, .06), 1.6, -.2, .98);
  OUT.rings.forEach((r, i) => { if (!G.splT) return; const k = G.ot - i * .18; if (k < 0) return; r.scale.setScalar(1 + k * 2.5); r.material.opacity = camera.position.y > -2.9 && i < 2 ? Math.max(0, .35 - k * .3) : 0; });
  const under = camera.position.y < -3.05; if (under !== OUT.wasUnder) { OUT.wasUnder = under; if (under) { scene.fog.color.set('#1590b8'); scene.fog.density = .04; scene.background = C('#1590b8'); } else { scene.fog.density = .002; scene.background = C('#ffd2a8'); } } }
/* ================= story: intro comic & homecoming ================= */
function tintClone(s, col) { const o = MODELS.pip.clone(); o.traverse(m => { if (m.isMesh) { const mm = m.material.clone(); swimify(mm, .2, 7, 1.4, 'fam' + col); if (mm.vertexColors) mm.color.set(col); m.material = mm; } }); o.scale.setScalar(s); return o; }
function setUnder(col = '#1590b8', d = .04) { OUT.wasUnder = true; scene.fog.color.set(col); scene.fog.density = d; scene.background = C(col); }
const CINE = { shots: [], i: 0, t: 0, done: null, dur: 2.8 };
function playCine(shots, done) { if (!OUT) buildOut(); G.st = 'cine'; CINE.shots = shots; CINE.i = -1; CINE.done = done; showHUD(0); $('title').hidden = true; sheet(null); W.g && (W.g.visible = false); OUT.visible = true; SNOW.uniforms.uA.value = .35; CINE.sparkle = 0; hemi.intensity = .2; sun.intensity = 0; E.bloom.strength = .35; $('cine').hidden = false; nextShot(); }
function nextShot() { const C2 = CINE; if (C2.i >= 0 && C2.shots[C2.i].end) C2.shots[C2.i].end(); C2.i++; C2.t = 0; if (C2.i >= C2.shots.length) return endCine();
  const sh = C2.shots[C2.i]; for (const f of OUT.fam) f.visible = false; for (const f of OUT.welcome) f.visible = false; OUT.net.visible = false; heroRig.visible = true; heroRig.scale.setScalar(.55); sh.setup();
  const tx = $('cineText'); tx.textContent = sh.text(); CINE.dur = clamp(1.6 + tx.textContent.length * .04, 2.6, 4.6); tx.classList.remove('in'); void tx.offsetWidth; tx.classList.add('in'); $('cineDots').innerHTML = C2.shots.map((s, k) => `<i class="${k === C2.i ? 'on' : ''}"></i>`).join(''); $('cineNext').textContent = C2.i === C2.shots.length - 1 ? T('יאללה! ▶', "Let's go! ▶") : T('המשך ▶', 'Next ▶'); sfx.pop(); }
function endCine() { $('cine').hidden = true; const d = CINE.done; CINE.done = null; fade(1, .25); setTimeout(() => { OUT.visible = false; if (W.g) W.g.visible = true; d && d(); fade(0, .5); }, 260); }
function updCine(dt, t) { const sh = CINE.shots[CINE.i]; if (!sh) return; CINE.t += dt; sh.upd(dt, t, CINE.t); $('cineBar').style.width = Math.min(100, CINE.t / CINE.dur * 100) + '%'; if (CINE.t > CINE.dur) nextShot(); }
function famSwim(t, c, k = 1) { OUT.fam.forEach((f, i) => { const a = t * .9 * k + i * 2.1, r = i === 0 ? 1.6 : 1.1 + i * .35; f.visible = true; f.position.set(c.x + Math.cos(a) * r, c.y + Math.sin(t * 1.3 + i) * .4 + (i === 0 ? .3 : -.2), c.z + Math.sin(a) * r); f.rotation.set(0, -a, Math.sin(t * 3 + i) * .1); }); }
const INTRO = [
  { text: () => T('🏝️ נוני גר עם המשפחה בלגונת הקשת.', '🏝️ Noni lived with his family in the Rainbow Lagoon.'),
    setup() { setUnder('#2ab0d0', .03); heroRig.position.set(0, -8, -30); camera.position.set(3, -7, -24); },
    upd(dt, t, k) { const c = V3(Math.sin(t * .5) * .5, -8, -30 - k * .6); heroRig.position.copy(c).add(V3(Math.cos(t * 1.2) * .8, Math.sin(t * 2) * .3, 0)); heroRig.rotation.set(0, -t * 1.2 + Math.PI / 2, 0); famSwim(t, c);
      camera.position.lerp(V3(c.x + 3.2, c.y + 1.2, c.z + 5), dt * 2); camera.lookAt(c.x, c.y, c.z); } },
  { text: () => T('🌪️ סערה! נוני נסחף ישר לרשת של דייגים!', '🌪️ A storm! Noni was swept right into a fishing net!'),
    setup() { setUnder('#0b2436', .05); heroRig.position.set(-6, -7, -40); camera.position.set(0, -6, -32); OUT.net.visible = true; OUT.net.position.set(4, -7, -42); OUT.net.scale.setScalar(.3); },
    upd(dt, t, k) { const fl = Math.random() < .03 ? 1 : 0; if (fl) { scene.fog.color.set('#9ad8ff'); scene.background = C('#9ad8ff'); A.noise(.4, 'lowpass', 400, 1, .15); } else if (Math.random() < .3) { scene.fog.color.set('#0b2436'); scene.background = C('#0b2436'); }
      heroRig.position.set(-6 + k * 4.4, -7 + Math.sin(k * 5) * 1.2, -40 - Math.sin(k * 2) * .5); heroRig.rotation.set(Math.sin(k * 7) * .8, Math.PI / 2 + Math.sin(k * 4) * .6, k * 5); for (let i = 0; i < 3; i++) FXB.emit(V3(rnd(-8, 8), rnd(-10, -4), -40 + rnd(-3, 3)), V3(rnd(6, 12), rnd(-1, 1), 0), [1, 1, 1], rnd(.05, .12), .8, 0, 1);
      OUT.net.scale.setScalar(Math.min(1.3, .3 + k * .7)); OUT.net.rotation.set(Math.sin(t) * .2, -.6, Math.sin(t * 1.3) * .2); OUT.net.position.lerp(heroRig.position, dt * .8); camera.position.set(Math.sin(t * 9) * .08, -6 + Math.sin(t * 11) * .08, -32); camera.lookAt(0, -7, -40); },
    end() { OUT.net.visible = false; } },
  { text: () => T('🏠 נוני תקוע באקווריום… אבל החלון פתוח!', '🏠 Noni is stuck in a tank… but the window is open!'),
    setup() { OUT.wasUnder = false; scene.fog.density = .002; scene.fog.color.set('#ffd2a8'); scene.background = C('#ffd2a8'); heroRig.position.set(0, 2.6, .2); heroRig.rotation.set(0, 0, 0); camera.position.set(2.6, 3.2, 3.2); },
    upd(dt, t, k) { heroRig.position.set(Math.sin(t * .8) * .2, 2.55 + Math.sin(t * 2) * .08, -1.6 - Math.min(1, k * .6) * .6); heroRig.rotation.set(0, Math.sin(t * .6) * .15, 0); for (const c of OUT.curt) c.rotation.y = Math.sin(t * 1.5) * .05;
      camera.position.lerp(V3(1.1, 3.1, 1.6), dt * 1.4); camera.lookAt(0, 2.9, -6); if (k > .8 && !CINE.sparkle) { CINE.sparkle = 1; sfx.yay(); } } },
];
const HOME = [
  { text: () => T('🌈 לגונת הקשת! נוני חזר הביתה!', '🌈 The Rainbow Lagoon! Noni is home!'),
    setup() { setUnder('#2ab8d8', .026); heroRig.position.set(0, -7.5, -20); camera.position.set(1, -6.6, -15); MUS.play('title', 1); },
    upd(dt, t, k) { heroRig.position.set(Math.sin(t) * .3, -7.5 + Math.sin(t * 2) * .2, -20 - k * 2.2); heroRig.rotation.set(0, Math.sin(t * .8) * .2, 0); camera.position.lerp(V3(heroRig.position.x + 1.2, -6.8, heroRig.position.z + 4.6), dt * 2); camera.lookAt(heroRig.position.x, -7.6, heroRig.position.z - 6);
      if (Math.random() < dt * 20) FXA.emit(V3(rnd(-10, 10), rnd(-14, -3), heroRig.position.z - rnd(4, 20)), V3(0, rnd(.3, .8), 0), pick([[2.4, .6, .6], [2.4, 2, .4], [.6, 2.4, .8], [.6, 1.2, 2.4], [1.8, .6, 2.4]]), rnd(.12, .25), 2, 0, 1); } },
  { text: () => T('💖 אמא! אחים! וכל החברים חוגגים!', '💖 Mum! Siblings! And all his friends celebrate!'),
    setup() { setUnder('#36c0dc', .024); heroRig.position.set(0, -7.5, -40); camera.position.set(2.5, -6.6, -34); for (const f of OUT.welcome) f.visible = true; sfx.win(); },
    upd(dt, t, k) { const c = V3(0, -7.5, -40); heroRig.position.set(Math.sin(t * 2) * .2, c.y + Math.abs(Math.sin(t * 4)) * .4, c.z); heroRig.rotation.set(0, Math.sin(t * 1.5) * .5, Math.sin(t * 6) * .15); famSwim(t, c, 1.6);
      OUT.welcome.forEach((w, i) => { const a = -t * .8 + i * .45, r = 3.4 + (i % 3) * .6; w.position.set(c.x + Math.cos(a) * r, c.y + 1 + Math.sin(t * 2 + i) * 1.2, c.z + Math.sin(a) * r); w.rotation.y = -a + Math.PI; });
      if (Math.random() < dt * 12) FXA.emit(c.clone().add(V3(rnd(-1.5, 1.5), rnd(0, 1.5), rnd(-1, 1))), V3(rnd(-.5, .5), rnd(.8, 1.6), 0), [2.6, .8, 1.4], rnd(.15, .3), 1.6, -.3, .98);
      camera.position.lerp(V3(c.x + 3.4 * Math.cos(t * .25), c.y + 1.6, c.z + 5.5), dt * 1.5); camera.lookAt(c.x, c.y + .2, c.z); } },
];
function banner(a, b = '') { const e = $('banner'); e.innerHTML = ''; const h = document.createElement('b'); h.textContent = a; e.appendChild(h); if (b) { const s2 = document.createElement('span'); s2.textContent = b; e.appendChild(s2); } e.hidden = false; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); clearTimeout(banner.t); banner.t = setTimeout(() => e.hidden = true, 3600); }
function beginOutro() { G.st = 'outro'; G.ot = 0; showHUD(0); $('alert').hidden = true; arrowTo(null); $('tip').hidden = true; MUS.level(1);
  if (W.L.k === 'tank') { G.outA = 0; G.push = 0; G.fly = null; fade(1, .35); setTimeout(() => { if (!OUT) buildOut(); W.g.visible = false; OUT.visible = true; scene.fog.density = .002; scene.fog.color.set('#ffd2a8'); scene.background = C('#ffd2a8'); hemi.intensity = .2; sun.intensity = 0; E.bloom.strength = .28; OUT.wasUnder = false; G.splT = 0; for (const f of OUT.welcome) f.visible = false; for (const r of OUT.rings) r.material.opacity = 0; SNOW.uniforms.uA.value = 0;
      heroRig.position.set(0, 2.6, 1.1); heroRig.rotation.set(0, 0, 0); heroRig.visible = true; heroRig.scale.setScalar(.55); camera.position.set(.7, 3.7, 4.3); camera.lookAt(0, 2.8, -6); G.ot = 0; G.outA = 1; fade(0, .4);
      const tip = $('tip'); tip.hidden = false; tip.textContent = T('⬆️ לחצו על החץ 3 פעמים – תדחפו את נוני לים!', '⬆️ Tap the arrow 3 times – push Noni into the sea!'); tip.classList.remove('pop'); void tip.offsetWidth; tip.classList.add('pop'); $('jumpBtn').hidden = false; $('jumpBtn').dataset.n = '3'; }, 380); }
  else { G.outA = 9; sfx.whoosh(); } }
function pushJump() { if (G.st !== 'outro' || G.outA !== 1) return; G.push++; A.ac(); $('jumpBtn').dataset.n = String(Math.max(0, 3 - G.push)); sfx.whoosh(); burstAt(heroRig.position.clone().add(V3(0, 0, -.4)), 5, [[1, 1, 1]], 1); G.kick = .35;
  if (G.push >= 3) { G.outA = 2; G.ot = 0; $('jumpBtn').hidden = true; $('tip').hidden = true; G.fly = { p: V3(0, 3.0, -2.5), v: V3(0, 5.2, -8.5) }; sfx.splash(); sfx.yay(); for (let i = 0; i < 26; i++) FXB.emit(V3(rnd(-.4, .4), 3.05, -2.5 + rnd(-.3, .3)), V3(rnd(-1.5, 1.5), rnd(2, 4.5), rnd(-3, 1)), [.75, .95, 1], rnd(.05, .12), 1.1, 9, 1); } }
const camTmp = V3();
function outro(dt, t) { G.ot += dt; if (G.outA === 0) return;
  if (G.outA === 1) { // in the little tank: each push swims Pip toward the front glass
    const tz = 1.1 - G.push * 1.15; G.kick = Math.max(0, (G.kick || 0) - dt); const hp = heroRig.position; hp.z = lerp(hp.z, tz, dt * 6); hp.y = 2.6 + Math.sin(t * 3) * .12 + G.push * .12; hp.x = Math.sin(t * 2) * .15;
    heroRig.rotation.set(G.kick * .6, Math.sin(t * 2) * .2, Math.sin(t * 5) * .08); for (const m of heroMats) { m.userData.freq.value = G.kick > 0 ? 18 : 9; }
    camTmp.set(hp.x * .5 + .6, hp.y + 1.1, hp.z + 3.2); camera.position.lerp(camTmp, dt * 3); camera.lookAt(hp.x * .3, hp.y + .2, hp.z - 6); return; }
  if (G.outA === 2) { // the leap – chase cam behind Noni, swinging to the side in slow motion at the window
    const f = G.fly, win = f.p.z < -4.2 && f.p.z > -8.5; const ts = win ? .32 : 1; const d2 = dt * ts; f.v.y -= 9.8 * d2; f.p.addScaledVector(f.v, d2); heroRig.position.copy(f.p);
    heroRig.rotation.set(-Math.atan2(f.v.y, -f.v.z) * .9, 0, Math.sin(t * 9) * .1); for (const m of heroMats) m.userData.freq.value = 16;
    G.sw = lerp(G.sw || 0, win ? 1 : 0, dt * 3); const dir = f.v.clone().normalize(); camTmp.copy(f.p).addScaledVector(dir, -2.6 * (1 - G.sw * .5)).add(V3(.5 + G.sw * .7, .9 + G.sw * .4, G.sw * .4));
    camera.position.lerp(camTmp, 1 - Math.exp(-dt * 6)); if (camera.position.z > -6.9 && camera.position.z < -5.1) { camera.position.x = clamp(camera.position.x, -1.6, 1.6); camera.position.y = clamp(camera.position.y, 1.8, 4.2); } camera.lookAt(f.p.x - G.sw * .3, f.p.y, f.p.z - 3 * (1 - G.sw * .5));
    if (Math.random() < dt * 40) FXA.emit(f.p.clone().add(V3(rnd(-.2, .2), rnd(-.2, .2), .4)), V3(rnd(-.3, .3), rnd(-.3, .3), rnd(.3, .8)), [2.2, 2.4, 2.6], rnd(.04, .1), .6, 0, .95);
    if (Math.random() < dt * 10) FXB.emit(f.p.clone(), V3(rnd(-.5, .5), rnd(-.5, .2), rnd(.5, 1.5)), [.75, .95, 1], rnd(.04, .08), .8, 9, .98);
    if (win && !G.wee) { G.wee = 1; pop(T('🌊 ימה!', '🌊 To the sea!'), f.p, 'big'); }
    if (f.p.y < -2.9 && !G.spl) { G.spl = 1; G.ot = 0; G.splT = 1; sfx.splash(); shake = .4;
      for (let i = 0; i < 70; i++) { const a = rnd(0, TAU), r = rnd(.2, 1.2); FXA.emit(V3(f.p.x + Math.cos(a) * r * .5, -2.85, f.p.z + Math.sin(a) * r * .5), V3(Math.cos(a) * rnd(1.5, 3.5), rnd(3, 8), Math.sin(a) * rnd(1.5, 3.5)), [.9, 1.2, 1.4], rnd(.06, .16), 1.3, 9, 1); }
      for (let i = 0; i < 12; i++) FXB.emit(V3(f.p.x + rnd(-.6, .6), -2.8, f.p.z + rnd(-.6, .6)), V3(rnd(-1, 1), rnd(1, 3), rnd(-1, 1)), [1, 1, 1], rnd(.08, .16), .8, 6, 1);
      for (const r of OUT.rings) r.position.set(f.p.x, -2.9, f.p.z); f.v.set(0, -5, -6); G.outA = 3; }
    return; }
  if (G.outA === 3) { // dive under the surface
    const f = G.fly; f.v.y = lerp(f.v.y, -1.2, dt * 2); f.v.z = lerp(f.v.z, -4, dt * 2); f.p.addScaledVector(f.v, dt); heroRig.position.copy(f.p); heroRig.rotation.set(-Math.atan2(f.v.y, -f.v.z) * .8, 0, Math.sin(t * 6) * .15);
    if (Math.random() < dt * 50) FXB.emit(f.p.clone().add(V3(rnd(-.3, .3), .2, .4)), V3(rnd(-.4, .4), rnd(1, 2.5), rnd(-.2, .6)), [1, 1, 1], rnd(.06, .16), 1.4, -1.2, .96);
    camTmp.set(f.p.x + 1.2, G.ot < .5 ? -1.2 : f.p.y + 1.6, f.p.z + 4.2); camera.position.lerp(camTmp, 1 - Math.exp(-dt * (G.ot < .5 ? 2 : 5))); camera.lookAt(f.p.x, f.p.y, f.p.z - 4);
    if (f.p.y < -7.5 || G.ot > 2.2) { G.outA = 4; G.ot = 0; for (const fw of OUT.welcome) fw.visible = true; sfx.yay(); banner(T('🌊 ההרפתקה מתחילה!', '🌊 The adventure begins! Good luck, Noni!'), T('בהצלחה נוני! 💪', '')); MUS.play('reef', 1); }
    return; }
  if (G.outA === 4) { // the ocean says hello: a school swirls around Noni, a turtle cruises by
    const f = G.fly; f.p.z -= dt * 3; f.p.y = -7.5 + Math.sin(t * 1.5) * .3; f.p.x = Math.sin(t * .8) * .6; heroRig.position.copy(f.p); heroRig.rotation.set(0, Math.sin(t * 1.2) * .3, Math.sin(t * 3) * .12); for (const m of heroMats) m.userData.freq.value = 11;
    OUT.welcome.forEach((w, i) => { const u = w.userData, a = t * 1.3 + u.ph; w.position.set(f.p.x + Math.cos(a) * u.r, f.p.y + u.y + Math.sin(t * 2 + i) * .3, f.p.z + Math.sin(a) * u.r); w.rotation.y = -a; });
    OUT.turtle.position.z += dt * 1.2; OUT.turtle.position.x -= dt * .6;
    camTmp.set(f.p.x + 2.4 - G.ot * .4, f.p.y + 1.3, f.p.z + 5.2); camera.position.lerp(camTmp, 1 - Math.exp(-dt * 2.5)); camera.lookAt(f.p.x, f.p.y + .2, f.p.z - 2);
    if (G.ot > 3.3) fade(1, .9); if (G.ot > 4.3 && !G.fin) { G.fin = 1; heroRig.visible = false; finishLevel(); } return; }
  { const k = G.ot; F.p.z -= dt * (14 + k * 30); F.p.y = lerp(F.p.y, 4.5, dt * 2); heroRig.position.copy(F.p); heroRig.rotation.z += dt * 6; if (k > .2) fade(1, .9); if (k > 1.25 && !G.fin) { G.fin = 1; finishLevel(); } camFollow(dt, 3); } }
function gateAt(z) { const g = new THREE.Group(); const tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT }, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uT; varying vec2 vU; void main(){ float s=sin(vU.x*60.-uT*8.)*.5+.5; float e=smoothstep(0.,.5,vU.y)*smoothstep(1.,.5,vU.y); gl_FragColor=vec4(vec3(.5,1.,.95)*(1.2+s*1.5),e*(.35+s*.5)); }' });
  const tor = new THREE.Mesh(new THREE.TorusGeometry(3.2, .55, 16, 64), tm); g.add(tor); const core = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.MeshBasicMaterial({ color: C('#8affe8'), transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); g.add(core);
  add(g, 0, 4.6, z); obj(g, z, (dt, t) => { tor.rotation.z += dt * 1.5; if (Math.random() < dt * 30) { const a = rnd(0, TAU); FXA.emit(V3(Math.cos(a) * 3.2, 4.6 + Math.sin(a) * 3.2, z), V3(-Math.sin(a) * 2, Math.cos(a) * 2, rnd(1, 3)), [.6, 2.4, 2.2], rnd(.15, .3), 1, 0, 1); } }); }
function tankEnd(z) { // end glass of the aquarium with a sign
  const gp = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), new THREE.MeshPhysicalMaterial({ color: C('#bff6e8'), transparent: true, opacity: .2, roughness: .05, depthWrite: false, side: THREE.DoubleSide })); add(gp, 0, 6, z - 6);
  const arr = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: tex(128, 128, (x, w) => { x.font = '100px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⬆️', 64, 70); }), transparent: true, depthWrite: false })); add(arr, 0, 6, z - 5.6);
  obj(arr, z, (dt, t) => { arr.position.y = 6 + Math.sin(t * 4) * .4; }); }
function finishLevel() { const i = G.lv; const pct = W.pearlsN ? F.pearls / W.pearlsN : 1; const st = 1 + (pct >= .45 || F.stage >= 3 ? 1 : 0) + (F.hits === 0 ? 1 : 0); F.score += F.friends.length * 100;
  S.stars[i] = Math.max(S.stars[i] || 0, st); if (!S.lets) S.lets = []; if (F.lets === 15) S.lets[i] = 1; const rec = F.score > (S.best[i] || 0); S.best[i] = Math.max(S.best[i] || 0, F.score); clearFriends(); endPower(); S.un = Math.max(S.un, Math.min(LV.length, i + 2)); S.pearls = (S.pearls || 0) + F.pearls; S.save();
  G.st = 'end'; fade(0, .5); sfx.win(); MUS.play('title', 1);
  const last = i === LV.length - 1; $('eT').textContent = last ? T('🏆 הגעתם הביתה! כל האוקיינוס עבר!', '🏆 You made it! The whole ocean is done!') : i === 0 ? T('🌊 בריחה מושלמת! נוני באוקיינוס!', '🌊 Great escape! Noni is in the ocean!') : T('🎉 השלב הושלם!', '🎉 Level complete!');
  $('eStars').innerHTML = [0, 1, 2].map(k => `<i class="${k < st ? 'on' : ''}" style="animation-delay:${.2 + k * .25}s">★</i>`).join('');
  $('eP').innerHTML = `<b class="big">⭐ ${F.score}</b>${rec ? ' ' + T('🏆 שיא חדש!', '🏆 New record!') : ''}<br>✨ ${F.pearls} &nbsp; 😋 ${F.ate} &nbsp; 🐟 ${F.saved} &nbsp; 💪 ${F.stage}/4<br>${F.hits ? '💥 ' + F.hits : T('❤️ בלי מכות!', '❤️ No bumps!')}<br>🫧 ${LETS().map((c, k) => F.lets >> k & 1 ? c : '·').join(' ')}${F.lets === 15 ? ' ✅' : ''}`;
  $('eNext').hidden = last; $('eNext').textContent = last ? '' : T('לשלב הבא ▶ ', 'Next ▶ ') + LV[i + 1].ic; if (last) { fade(0, .3); playCine(HOME, () => { G.st = 'end'; sheet('endSheet'); MUS.play('title', 1); }); } else sheet('endSheet'); }
function fail() { endChase(false); F.score += F.friends.length * 100; clearFriends(); endPower(); G.st = 'fail'; sfx.lose(); MUS.stop(); showHUD(0); $('alert').hidden = true; arrowTo(null); setTimeout(() => G.endless ? endlessOver() : sheet('failSheet'), 700); }

/* ================= HUD / menus ================= */
function sheet(id) { $('jumpBtn').hidden = true; for (const s of ['lvSheet', 'endSheet', 'failSheet', 'pauseSheet']) $(s).hidden = s !== id; }
function showHUD(on) { $('distP').hidden = !on || !G.endless; $('hud').hidden = !on; $('turboBtn').hidden = !on; $('prog').hidden = !on; $('hud2').hidden = !on; if (!on) { $('chase').hidden = true; $('pow').hidden = true; } }
function updHUD() { $('hearts').textContent = G.tut ? '❤️❤️❤️' : '❤️'.repeat(Math.max(0, F.hp)) + '🤍'.repeat(Math.max(0, 3 - F.hp)); $('scoreC').textContent = F.score;
  const nx = [6, 16, 30], f0 = [0, 6, 16, 30][F.stage - 1], f1 = nx[F.stage - 1]; $('growL').textContent = F.stage; $('growFill').style.width = (F.stage >= 4 ? 100 : clamp((F.food - f0) / (f1 - f0), 0, 1) * 100) + '%';
  $('friendC').textContent = F.friends.length; $('friends').hidden = !F.friends.length; $('combo').hidden = F.mult < 2; $('combo').textContent = '×' + F.mult + ' 🔥'; }
let fadeT = 0; function fade(to, s) { const el = $('fade'); el.style.transition = `opacity ${s}s`; el.style.opacity = to; }
function showTitle() { G.endless = 0; G.st = 'title'; showHUD(0); sheet(null); $('title').hidden = false; $('tip').hidden = true; $('hand').hidden = true; buildWorld(Math.max(0, Math.min(S.un - 1, LV.length - 1))); decorate(20, -110); W.genD = 20; for (let k = 0; k < 6; k++) stream0();
  heroRig.visible = true; F.p.set(0, 4.2, 0); heroRig.position.copy(F.p); if (OUT) OUT.visible = false; W.g.visible = true; SNOW.uniforms.uA.value = .5; fade(0, .4); MUS.play('title', 1);
  $('tStars').textContent = S.stars.reduce((a, b) => a + (b || 0), 0); }
function stream0() { const L = W.L; W.genD += PAT[pick(L.schools.length ? ['school', 'pearls'] : ['pearls'])](-W.genD) + 4; }
function lvGrid() { $('lvGrid').innerHTML = LV.map((l, i) => { const lock = i >= S.un, st = S.stars[i] || 0; return `<button class="lv ${lock ? 'lock' : ''}" data-i="${i}" style="--c:${l.bg}"><span class="ic">${lock ? '🔒' : l.ic}</span><b>${i + 1}. ${LN(i)}</b><span class="st">${'★'.repeat(st)}${'☆'.repeat(3 - st)}${S.lets && S.lets[i] ? ' 🫧' : ''}</span></button>`; }).join('');
  const eo = endlessOpen(); $('lvGrid').insertAdjacentHTML('beforeend', `<button class="lv endless ${eo ? '' : 'lock'}" id="endlessBtn"><span class="ic">${eo ? '🌊' : '🔒'}</span><b>${T('האוקיינוס הפתוח – אינסופי', 'Open Ocean – endless')}</b><span class="st">${eo ? (S.eBest ? '🏆 ' + S.eBest + ' · ' + (S.eDist || 0) + T(' מ׳', 'm') : T('כמה רחוק תגיעו?', 'How far can you go?')) : T('רק למי שסיים את כל השלבים', 'Finish all levels to unlock')}</span></button>`);
  $('endlessBtn').onclick = () => { if (!endlessOpen()) { toast(T('🔒 סיימו את כל 6 השלבים כדי לפתוח', '🔒 Finish all 6 levels to unlock')); return; } startEndless(); };
  for (const b of $('lvGrid').querySelectorAll('.lv:not(.endless)')) b.onclick = () => { const i = +b.dataset.i; if (i >= S.un) { toast(T('🔒 סיימו את השלב הקודם קודם', '🔒 Finish the previous level first')); return; } go(i); }; }
function go(i) { G.endless = 0; A.ac(); sheet(null); $('title').hidden = true; if (i === 0 && !S.story) { S.story = 1; S.save(); fade(1, .25); setTimeout(() => { fade(0, .4); playCine(INTRO, () => go(0)); }, 260); return; } fade(1, .25); setTimeout(() => { if (OUT) OUT.visible = false; SNOW.uniforms.uA.value = .5; G.jumped = G.spl = G.fin = G.wee = G.sw = 0; startLevel(i); fade(0, .5); }, 260); }

/* ================= main update ================= */
function camFollow(dt, k = 4) { const p = F.p, ch = G.chase ? 1 : 0, gs = (F.sc - 1) * 2 + (F.pow === 'giant' ? 1.6 : F.pow === 'ride' ? 1.3 : 0); G.camC = lerp(G.camC || 0, ch, dt * 1.5); const cc = G.camC; camPos.lerp(P3.set(p.x * .6 + 1.7 * (1 - cc), p.y * .55 + 3.0 + cc * 3.4 + gs * .4, p.z + 4.7 + cc * 6.5 + gs), 1 - Math.exp(-dt * k)); camLook.lerp(P3.set(p.x * .8 + .2, p.y * .75 + 1.0, p.z - 9), 1 - Math.exp(-dt * k * 1.4));
  camera.position.copy(camPos); if (shake > 0) { camera.position.x += rnd(-1, 1) * shake * .3; camera.position.y += rnd(-1, 1) * shake * .3; } camera.lookAt(camLook); }
function update(dt, t) { G.t += dt;
  // speed
  const base = G.speed * (1 + Math.min(.25, G.d / 3000)); F.boost = Math.max(0, F.boost - dt); F.energy = Math.min(1, F.energy + dt / 7);
  const spd = base * G.sm * (F.boost > 0 ? 1.9 : 1) * (F.pow === 'giant' ? 1.15 : F.pow === 'ride' ? 1.55 : 1); G.d += spd * dt; F.p.z = -G.d;
  if (F.pow) { F.powT -= dt; $('powFill').style.width = (clamp(F.powT / POW[F.pow].t, 0, 1) * 100) + '%'; if (F.powT <= 0) endPower(); }
  if (F.comboT > 0) { F.comboT -= dt; if (F.comboT <= 0 && F.mult > 1) { F.combo = 0; F.mult = 1; updHUD(); } }
  F.sc = lerp(F.sc, 1 + (F.stage - 1) * .28, dt * 3); F.mouth = Math.max(0, F.mouth - dt); F.whirl = Math.max(0, F.whirl - dt);
  if (F.pow === 'magnet' || F.pow === 'ride') for (const q of W.pearls) { if (q.got || Math.abs(q.z - F.p.z) > 8) continue; const dx = F.p.x - q.x, dy = F.p.y - q.y, dz = F.p.z - q.z; if (dx * dx + dy * dy + dz * dz < 36) { q.x += dx * dt * 5; q.y += dy * dt * 5; q.z += dz * dt * 5; W.P.pearl.m.setMatrixAt(q.i, mtx(q.x, q.y, q.z, 1)); W.P.pearl.m.instanceMatrix.needsUpdate = true; } }
  // steering
  if (keys.ArrowLeft || keys.KeyA) F.tx -= dt * 7; if (keys.ArrowRight || keys.KeyD) F.tx += dt * 7; if (keys.ArrowUp || keys.KeyW) F.ty += dt * 6; if (keys.ArrowDown || keys.KeyS) F.ty -= dt * 6;
  F.tx = clamp(F.tx, -LANE.x, LANE.x); F.ty = clamp(F.ty, LANE.y0, LANE.y1);
  // bubble columns lift you up
  for (const e of W.objs) if (e.push && Math.abs(e.push.z - F.p.z) < 1.6 && Math.abs(e.push.x - F.p.x) < e.push.r) { F.ty = Math.min(LANE.y1, F.ty + dt * 9); if (Math.random() < dt * 4) sfx.pop(); }
  const ax = (F.tx - F.p.x) * 26 - F.v.x * 9, ay = (F.ty - F.p.y) * 26 - F.v.y * 9; F.v.x += ax * dt; F.v.y += ay * dt; F.p.x += F.v.x * dt; F.p.y += F.v.y * dt;
  F.inv = Math.max(0, F.inv - dt); shake = Math.max(0, shake - dt * 1.6); F.spin = Math.max(0, F.spin - dt * 1.4);
  heroRig.position.copy(F.p); heroRig.rotation.set(F.v.y * .07, -F.v.x * .08, -F.v.x * .1 + F.spin * Math.PI * 2 * 0); F.o.rotation.z = F.spin * TAU * 2;
  heroRig.visible = F.inv <= 0 || Math.floor(t * 14) % 2 === 0 || F.hidden || F.pow === 'giant' || F.pow === 'ride'; if (F.pow === 'ride' && Math.random() < dt * 30) FXA.emit(V3(F.p.x + rnd(-.3, .3), F.p.y - .5, F.p.z + 1.2), V3(rnd(-.5, .5), rnd(.5, 1.5), 3), [1.6, 2.2, 2.6], rnd(.1, .22), .9, -.3, .95);
  const tsc = F.sc * (F.pow === 'giant' ? 1.7 : 1) * (1 + F.mouth * .6); heroRig.scale.setScalar(lerp(heroRig.scale.x, tsc, dt * 8)); if (F.whirl > 0) F.o.rotation.z += dt * 9;
  for (const m of heroMats) { m.userData.freq.value = F.boost > 0 ? 16 : F.hidden ? 3 : 8 + Math.abs(F.v.x) * .6; m.userData.amp.value = F.boost > 0 ? .28 : .2; }
  if (F.boost > 0 && Math.random() < dt * 40) FXB.emit(V3(F.p.x + rnd(-.2, .2), F.p.y, F.p.z + .7), V3(rnd(-.4, .4), rnd(0, .6), rnd(1, 3)), [1, 1, 1], rnd(.08, .16), .8, -1, .95);
  else if (Math.random() < dt * 3) FXB.emit(V3(F.p.x, F.p.y + .2, F.p.z - .3), V3(rnd(-.1, .1), rnd(.8, 1.4), 0), [1, 1, 1], rnd(.06, .1), 2, -.3, .98);
  // world
  stream(); for (const e of W.objs) if (e.alive && e.upd) e.upd(dt, t);
  collect(); collide(); updTut(dt); updFriends(dt, t); updBadges(dt, t); updChase(dt, t, base, spd);
  const L = W.L; if (!G.tut && !G.chase && !G.chaseDone && L.k !== 'tank' && G.d > levelLen() - L.sp * 15) { G.chaseDone = 1; startChase(); }
  if (!G.endSpawned && W.genD >= levelLen() - 12 && !G.tut) { G.endSpawned = 1; if (L.k === 'tank') tankEnd(-levelLen()); else gateAt(-levelLen()); }
  if (!G.tut && G.d >= levelLen()) { G.endSpawned = 0; endChase(true); if (G.endless) nextSeg(); else beginOutro(); }
  if (G.endless && (G.dT = (G.dT || 0) + dt) > .25) { G.dT = 0; $('distP').textContent = '📏 ' + Math.round(G.eTot + G.d) + T(' מ׳', 'm'); }
  if (G.ev) G.endSpawned = G.endSpawned || 0;
  if (L.k === 'tank' && G.d > levelLen() - 12) F.ty = Math.min(LANE.y1, F.ty + dt * 4);
  // progress bar
  const pr = clamp(G.d / levelLen(), 0, 1); $('progFish').style.insetInlineStart = (pr * 100) + '%'; $('progFill').style.width = (pr * 100) + '%';
  $('turboBtn').style.setProperty('--e', (F.energy * 360) + 'deg'); $('turboBtn').classList.toggle('ready', F.energy >= .99);
  camFollow(dt);
}
function ambient(dt, t) { // rays, lamp, sun shadow follow
  lamp.position.set(F.p.x, F.p.y + 2.2, F.p.z + 2.5); sun.position.set(F.p.x + 6, 30, F.p.z + 8); sun.target.position.set(F.p.x, 0, F.p.z - 6);
  for (const r of W.rays || []) { r.r.position.set(camera.position.x + r.ox, W.surfY - 11, camera.position.z - r.oz); r.r.material.opacity = .13 + Math.sin(t * .6 + r.ph) * .05; }
  U.uCam.value.copy(camera.position); }
let last = performance.now();
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; U.uT.value += dt; const t = U.uT.value; A.tick();
  if (G.st === 'play') update(dt, t);
  else if (G.st === 'cine') { updCine(dt, t); outAmbient(dt, t); }
  else if (G.st === 'outro') { outro(dt, t); outAmbient(dt, t); for (const e of W.objs) if (e.alive && e.upd) e.upd(dt, t); }
  else if (G.st === 'title' || G.st === 'end' || G.st === 'fail' || G.st === 'pause') { if (G.st === 'title') { F.p.x = Math.sin(t * .5) * 1.4; F.p.y = 4.2 + Math.sin(t * .9) * .5; F.p.z -= dt * 2.5; heroRig.position.copy(F.p); heroRig.rotation.set(0, Math.cos(t * .5) * -.25, 0); stream(); G.d = -F.p.z; for (const e of W.objs) if (e.alive && e.upd) e.upd(dt, t);
      camPos.lerp(P3.set(F.p.x + 2.8, F.p.y + .6, F.p.z - 3.2), 1 - Math.exp(-dt * 2)); camera.position.copy(camPos); camera.lookAt(F.p.x, F.p.y + .1, F.p.z); } }
  if (G.st !== 'cine' && (G.st !== 'outro' || G.outA !== 1)) ambient(dt, t);
  FXB.update(dt); FXA.update(dt); E.render(); }

/* ================= boot ================= */
async function boot() {
  E.resize(); addEventListener('resize', () => { camera.fov = innerHeight > innerWidth ? 74 : 60; camera.updateProjectionMatrix(); }); camera.fov = innerHeight > innerWidth ? 74 : 60; camera.updateProjectionMatrix();
  await loadModels(p => { const b = $('ldBar'); if (b) b.style.width = (p * 100) + '%'; });
  setupHero(); $('loading').remove();
  $('homeT').innerHTML = ICO.home('#ffffff'); soundButton('sndBtn', S, A, '#ffffff'); qualityButton('qBtn', S); hubButtons(['homeT'], A);
  $('playBtn').textContent = T('▶ שחקו', '▶ Play'); $('lvBtn').textContent = T('🗺️ שלבים', '🗺️ Levels'); $('tSub').textContent = T('הבריחה הגדולה מהאקווריום', 'The great aquarium escape');
  $('playBtn').onclick = () => go(Math.min(S.un - 1, LV.length - 1)); $('lvBtn').onclick = () => { lvGrid(); sheet('lvSheet'); }; $('lvClose').onclick = () => sheet(null); $('lvT').textContent = T('🗺️ בחרו מקום באוקיינוס', '🗺️ Pick a place in the ocean'); $('lvClose').textContent = T('סגור', 'Close');
  $('eMenu').textContent = T('תפריט', 'Menu'); $('eAgain').textContent = T('שוב ↻', 'Again ↻'); $('eMenu').onclick = () => { sheet(null); showTitle(); }; $('eAgain').onclick = () => G.endless ? startEndless() : go(G.lv); $('eNext').onclick = () => go(G.lv + 1);
  $('fT').textContent = T('😵 אוי! נוני צריך לנוח', '😵 Oops! Noni needs a rest'); $('fP').textContent = T('נסו שוב – אתם יכולים!', 'Try again – you can do it!'); $('fMenu').textContent = T('תפריט', 'Menu'); $('fAgain').textContent = T('נסו שוב ↻', 'Try again ↻'); $('fMenu').onclick = () => { sheet(null); showTitle(); }; $('fAgain').onclick = () => go(G.lv);
  $('pauseBtn').onclick = () => { if (G.st !== 'play') return; G.st = 'pause'; MUS.muffle(true); sheet('pauseSheet'); }; $('pT').textContent = T('⏸ הפסקה', '⏸ Paused'); $('pGo').textContent = T('המשך ▶', 'Resume ▶'); $('pMenu').textContent = T('תפריט', 'Menu');
  $('pGo').onclick = () => { sheet(null); G.st = 'play'; MUS.muffle(false); }; $('pMenu').onclick = () => { sheet(null); showTitle(); };
  $('turboBtn').onpointerdown = e => { e.stopPropagation(); A.ac(); turbo(); };
  $('cine').onclick = e => { if (e.target.id === 'cineSkip') { CINE.i = CINE.shots.length - 1; nextShot(); return; } if (CINE.t > .15) nextShot(); }; $('cineSkip').textContent = T('דלג ⏭', 'Skip ⏭');
  $('storyBtn').textContent = T('📖 הסיפור', '📖 Story'); $('storyBtn').onclick = () => { A.ac(); playCine(INTRO, () => showTitle()); };
  $('jumpBtn').onpointerdown = e => { e.stopPropagation(); pushJump(); };
  addEventListener('pointerdown', () => { A.ac(); if (G.st === 'title' && !G.tm) { G.tm = 1; MUS.play('title', 1); } }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.st === 'play') $('pauseBtn').onclick(); });
  showTitle(); requestAnimationFrame(loop);
}
window.__pip = { sim(sec) { for (let i = 0; i < sec * 30; i++) { U.uT.value += 1 / 30; if (G.st === 'play') update(1 / 30, U.uT.value); else if (G.st === 'cine') updCine(1 / 30, U.uT.value); else if (G.st === 'outro') { outro(1 / 30, U.uT.value); outAmbient(1 / 30, U.uT.value); } FXB.update(1 / 30); FXA.update(1 / 30); } return { st: G.st, d: +G.d.toFixed(1), hp: F.hp, pearls: F.pearls, tut: TUT.step, ev: G.ev && G.ev.st }; }, G, F, W, S, camera, THREE, scene, renderer, E, finishLevel, startEndless, givePower, letterP, lvGrid, fail, playCine, INTRO, HOME, nextShot, CINE, PAT, startChase, givePower, eat, startLevel, go, startEvent, tutStep, TUT, get st() { return G.st; } };
boot();
