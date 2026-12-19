import { THREE, $, V3, C, clamp, lerp, rnd, rng, T, isTouch, store, engine, studioEnv, std, shadowAll, cnv, ctex, particles, audio, toast, ICO, hubButtons, soundButton, qualityButton, cutie } from '../lib/kit.js';
import { cloudUniforms, CLOUD_GLSL, setClouds } from '../lib/clouds.js';
import { makeBoard } from '../lib/ranks.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadMix, MixRig } from '../lib/mixchar.js';
import { loadClips, clipLayer, clipU, CLIPS } from '../lib/mixclips.js';
loadClips(); loadClips('lib/anim/zori.json'); loadClips('dash/anim.json');
const DASH_SIDE = -1; const DCL = { t: 0, w: 0, last: 0, id: null, d: 0 };
function dashPre(m) { const now = performance.now() / 1000, dt = Math.min(.05, now - (DCL.last || now)); DCL.last = now;
  if (state === 'intro') { const k = introT, NR = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
    if (k > 1.4 && k < 1.75) clipLayer(m, 'jump', .5 + (k - 1.4) / .35 * .45, .9, { only: NR });
    else if (k >= 1.75) clipLayer(m, 'run', clipU('run', k * 1.35), Math.min(1, (k - 1.75) * 5), { only: NR });
    return; }
  if (state === 'run' && !pl.dead) { DCL.rt = (DCL.rt || 0) + dt * (.9 + (pl.sp || 12) / 30); const onG = !pl.air && pl.y < .05 && !(pl.slide > 0); DCL.rw = (DCL.rw || 0) + ((onG ? 1 : 0) - (DCL.rw || 0)) * Math.min(1, dt * 10);
    if (DCL.rw > .01) clipLayer(m, 'run', clipU('run', DCL.rt), DCL.rw * .9); if (pl.air && pl.vy > 0) clipLayer(m, 'jump', .55, .6);
    const LG = ['Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase', 'Spine'];
    const lt = pl.lastLaneT || 9, ldx = LANES[pl.lane] - pl.x; if (onG && lt < .34 && Math.abs(ldx) > .08 && CLIPS.md_sl) { const w = Math.sin(Math.min(1, lt / .34) * Math.PI) * .8; clipLayer(m, ldx * DASH_SIDE > 0 ? 'md_sl' : 'md_sr', clipU('md_sl', DCL.rt * 1.6), w, { only: LG }); }
    if (DCL.hd > 0) { DCL.hd -= dt; const k = 1 - DCL.hd / .5; if (CLIPS.md_hard) clipLayer(m, 'md_hard', Math.min(1, k * 1.15), Math.sin(Math.min(1, k) * Math.PI) * .85, { hips: 1 }); }
    return; }
  let id = null; if (state === 'title') id = ['dance1', 'hiphop', 'dance2', 'rumba', 'dance3'][DCL.d % 5]; else if (state === 'over') id = 'fall';
  if (id !== DCL.id && id) { DCL.t = 0; } if (id) DCL.id = id; DCL.t += dt; if (state === 'title' && DCL.t > 9) { DCL.d++; } DCL.w += ((id ? 1 : 0) - DCL.w) * Math.min(1, dt * 5);
  if (DCL.id && DCL.w > .01) clipLayer(m, DCL.id, DCL.id === 'fall' ? Math.min(.35, clipU('fall', DCL.t, false)) : clipU(DCL.id, DCL.t), DCL.w, DCL.id === 'fall' ? { hips: 1 } : {}); }

const S = store('dash-save', { best: 0, coins: 0, char: 0, owned: [0], up: { mag: 0, jet: 0, x2: 0, shield: 0 }, tut: 0, runs: 0 });
const E = engine(S, { fov: 62, far: 320, bloom: [.3, .5, 1.02], exposure: 1.06, vignette: .22, sat: 1.16 });
const { scene, camera, renderer } = E; studioEnv(E, '#eaf4ff', '#8a8a7a', .55);
const A = audio(S); const FX = particles(E, 1600);
const BOUNCE_H = 5.2; const LW = 2.3, CH = 64, G = 34, TRAIN_H = 2.9, RAMP_L = 5, CAR_L = 11, CAR_GAP = .5, FLY_Y = 7, FLY_DUR = 7;
const LANES = [-LW, 0, LW];
const TAU = Math.PI * 2;
const TW = 9.2, PW = 3.4, PH = .32, XB = TW / 2 + PW; // track bed width, platform width/height, building line

/* ================= CHARACTERS ================= */
const CHARS = [
  { n: 'Remy', f: 'remy', price: 0, col: '#3a6ad8' },
  { n: 'Kai', f: 'kai', price: 400, col: '#e83a3a' },
  { n: 'Luna', f: 'luna', price: 900, col: '#ff6ab0', fem: 1 },
  { n: 'Rio', f: 'rio', price: 1800, col: '#8ad0c8' },
  { n: 'Zori', f: 'zori', price: 3500, col: '#ffb23a', fem: 1 },
  { n: 'AJ', f: 'aj', price: 5000, col: '#ff4a2a' },
  { n: 'Nia', f: 'nia', price: 7000, col: '#ffd23a', fem: 1 },
  { n: 'Ty', f: 'ty', price: 9000, col: '#b8c0c8' },
];
if (!(S.char < CHARS.length)) S.char = 0;
const UPS = [['mag', '🧲', T('מגנט', 'Magnet')], ['jet', '🎈', T('בלונים', 'Balloons')], ['x2', '✖️2', T('כפול מטבעות', 'Double coins')], ['shield', '🫧', T('בועת מגן', 'Shield bubble')]];
const upDur = k => k === 'fly' ? FLY_DUR : 8 + (S.up[k] || 0) * 3, upCost = k => 300 * Math.pow(2, S.up[k] || 0);
const PICON = { mag: '🧲', jet: '🎈', x2: '💰', shield: '🫧', fly: '🏮' };

/* ================= CURVED WORLD ================= */
// every surface bends down (and gently sideways) with distance from the camera – the classic endless-runner horizon
const BEND = { value: .0017 }, CURV = { value: 0 };
const bentM = new WeakSet();
function bendMat(m) { if (!m || bentM.has(m) || m.isShaderMaterial || m.isPointsMaterial || m.isLineBasicMaterial) return; bentM.add(m); const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); sh.uniforms.uBend = BEND; sh.uniforms.uCurv = CURV;
    const code = '\n{ float bz = max(0., -mvPosition.z - 7.); mvPosition.y -= bz * bz * uBend; mvPosition.x += bz * bz * uCurv; gl_Position = projectionMatrix * mvPosition; }\n';
    let v = sh.vertexShader; v = v.includes('#include <project_vertex>') ? v.replace('#include <project_vertex>', '#include <project_vertex>' + code) : v.replace('gl_Position = projectionMatrix * mvPosition;', 'gl_Position = projectionMatrix * mvPosition;' + code);
    sh.vertexShader = 'uniform float uBend;\nuniform float uCurv;\n' + v; };
  m.needsUpdate = true; }
function bendAll(o) { o.traverse(x => { if (x.material) [].concat(x.material).forEach(bendMat); }); return o; }

/* ================= ZONES ================= */
const ZONES = [
  { n: T('🍍 שוק הפירות', '🍍 Fruit Market'), skyA: '#3f9cff', skyB: '#fff0d8', fog: '#f4e2c8', sun: '#fff1da', sunI: 2.5, hemi: '#ffffff', hemiG: '#8a7a6a', bld: ['#f2c98a', '#e8a07a', '#8fd0c0', '#f4e4c8', '#d8b0d8', '#ffd27a', '#c8e0a8', '#f0b8a0', '#a8c8e0'], far: ['#c8b8a0', '#d8c0a8', '#b8c8c0'], tree: ['#3ab04a', '#5ac45a', '#2e9a3e', '#7ad04a'], acc: '#ff5a3a' },
  { n: T('🏮 שוק הלילה', '🏮 Night Market'), skyA: '#0a0a32', skyB: '#4a1a5a', fog: '#2a1640', sun: '#ffb8d8', sunI: .9, hemi: '#9a8aff', hemiG: '#3a1a3a', bld: ['#5a3a6a', '#3a4a7a', '#6a3a4a', '#2a5a6a', '#5a4a3a', '#4a2a5a', '#3a3a5a'], far: ['#2a2048', '#302858', '#261c40'], tree: ['#2a8a5a', '#3a9a6a', '#1a7a4a', '#2a6a5a'], acc: '#ff3a8a' },
  { n: T('🛶 השוק הצף', '🛶 Floating Market'), skyA: '#4a3f9e', skyB: '#ffb56e', fog: '#f7b483', sun: '#ffb070', sunI: 2.25, hemi: '#ffd8b8', hemiG: '#6a4a5a', bld: ['#c8604a', '#3f8a8a', '#e0a048', '#8a5a7a', '#d87a5a', '#5a7aa8', '#b84a4a'], far: ['#8a5a7a', '#7a5a8a', '#9a6a7a'], tree: ['#3a9a4a', '#5ab05a', '#2a8a3a', '#4aa04a'], acc: '#ffb23a' },
];
const ZL = CH * 9;
const zoneAt = z => Math.floor(Math.max(0, -z) / ZL) % ZONES.length;

/* ================= WORLD ================= */
scene.fog = new THREE.Fog('#cfe6ff', 70, 240); renderer.setClearColor('#cfe6ff');
const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: C('#3f9cff') }, b: { value: C('#e4f4ff') }, ...cloudUniforms('#ffffff', .85, .0012) }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: CLOUD_GLSL + 'uniform vec3 a; uniform vec3 b; varying vec3 vP; void main(){ vec3 d = normalize(vP); vec3 c = mix(b, a, smoothstep(-.02, .55, d.y)); gl_FragColor = vec4(cloudsAuto(c, d, a, b), 1.); }' });
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), skyM); scene.add(sky);
const hemi = new THREE.HemisphereLight('#ffffff', '#8a7a6a', .95); scene.add(hemi); const sun = new THREE.DirectionalLight('#fff4e0', 2.5); sun.castShadow = renderer.shadowMap.enabled; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 14, bottom: -12, near: 1, far: 60 }); sun.shadow.bias = -.0005; scene.add(sun, sun.target);
// clouds that travel with the camera
const cloudT = (() => { const c = cnv(256, 128), x = c.getContext('2d'); for (let i = 0; i < 14; i++) { const cx = 40 + Math.random() * 176, cy = 60 + Math.random() * 30, r = 22 + Math.random() * 30; const g = x.createRadialGradient(cx, cy, 2, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); } return ctex(c); })();
const clouds = new THREE.Group(); scene.add(clouds); for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, fog: false, depthWrite: false, transparent: true, opacity: .9 })); s.scale.set(60 + Math.random() * 50, 26 + Math.random() * 16, 1); s.position.set(rnd(-170, 170), rnd(55, 110), -rnd(80, 280)); s.userData.v = rnd(.5, 1.5); clouds.add(s); }

// textures
function noise(x, w, h, n, f) { for (let i = 0; i < n; i++) { x.fillStyle = f(); x.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 2, 2 + Math.random() * 2); } }
const trackT = (() => { const W = 512, H = 256; const c = cnv(W, H), x = c.getContext('2d');
  x.fillStyle = '#8a7a68'; x.fillRect(0, 0, W, H); const cs = 32; for (let j = 0; j < H / cs * 2; j++) for (let i = -1; i < W / cs + 1; i++) { const v = 150 + Math.random() * 40 | 0, w = cs * (.8 + Math.random() * .7); x.fillStyle = `rgb(${v + 12},${v},${v - 18})`; const ox = (j % 2) * cs / 2; x.beginPath(); x.roundRect(i * cs + ox + 1.5, j * cs / 2 + 1.5, w - 3, cs / 2 - 3, 5); x.fill(); }
  noise(x, W, H, 2600, () => `rgba(0,0,0,${Math.random() * .12})`); for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(60,40,20,.12)'; x.beginPath(); x.ellipse(Math.random() * W, Math.random() * H, 10 + Math.random() * 30, 6 + Math.random() * 14, 0, 0, 7); x.fill(); }
  return ctex(c, 1, CH / 4); })();
const trackM = std('#ffffff', { map: trackT, roughness: .9 });
const platT = (() => { const c = cnv(128, 128), x = c.getContext('2d'); x.fillStyle = '#ddd4c6'; x.fillRect(0, 0, 128, 128); noise(x, 128, 128, 600, () => `rgba(0,0,0,${Math.random() * .06})`); x.strokeStyle = '#bdb2a2'; x.lineWidth = 3; for (let i = 0; i <= 128; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); } return ctex(c, 2, CH / 4); })();
const platM = std('#ffffff', { map: platT, roughness: .9 }); const platG = new THREE.BoxGeometry(PW, PH, CH, 1, 1, 32);
const road = trackT, walk = platT; // used by the intro scene
const FS = 6.4; // one facade texture tile = 6.4 m (2x2 windows)
const facadeT = (() => { const c = cnv(256, 256), x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256); noise(x, 256, 256, 2400, () => `rgba(0,0,0,${Math.random() * .045})`);
  x.fillStyle = 'rgba(0,0,0,.07)'; x.fillRect(0, 122, 256, 8); x.fillRect(0, 250, 256, 6);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const X = i * 128 + 30, Y = j * 128 + 20, w = 68, h = 82, lit = i + j * 2 === 1 || i + j * 2 === 2 && Math.random() < .5;
    x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(X - 6, Y - 5, w + 13, h + 14); x.fillStyle = '#f8f4ec'; x.fillRect(X - 4, Y - 4, w + 8, h + 8);
    const g = x.createLinearGradient(X, Y, X + w * .6, Y + h); if (lit) { g.addColorStop(0, '#fff2c8'); g.addColorStop(1, '#ffc46a'); } else { g.addColorStop(0, '#d2ecff'); g.addColorStop(.45, '#6a8ab8'); g.addColorStop(1, '#2a3a5a'); } x.fillStyle = g; x.fillRect(X, Y, w, h);
    if (!lit && Math.random() < .5) { x.fillStyle = 'rgba(255,190,200,.55)'; x.fillRect(X, Y, w * .3, h); x.fillRect(X + w * .7, Y, w * .3, h); }
    x.fillStyle = '#f8f4ec'; x.fillRect(X + w / 2 - 2, Y, 4, h); x.fillRect(X, Y + h * .36, w, 4);
    x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.moveTo(X + 3, Y + h - 6); x.lineTo(X + w * .42, Y + 4); x.lineTo(X + w * .58, Y + 4); x.lineTo(X + 12, Y + h - 6); x.fill();
    x.fillStyle = '#e4ddd0'; x.fillRect(X - 9, Y + h + 4, w + 18, 7); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(X - 9, Y + h + 11, w + 18, 3); }
  return ctex(c); })();
const shopT = (() => { const c = cnv(256, 128), x = c.getContext('2d'); x.fillStyle = '#3a3a44'; x.fillRect(0, 0, 256, 128); const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff0d0'); g.addColorStop(1, '#c89a6a'); x.fillStyle = g; x.fillRect(10, 18, 150, 104); x.fillRect(176, 18, 70, 110);
  const cols = ['#ff6a6a', '#ffd23a', '#6ad0ff', '#8ae06a', '#ff9ad0', '#b48aff']; for (let i = 0; i < 18; i++) { x.fillStyle = cols[i % 6]; const px = 18 + (i % 6) * 23, py = 60 + Math.floor(i / 6) * 20; x.beginPath(); x.arc(px, py, 7, 0, TAU); x.fill(); } x.fillStyle = '#5a3a2a'; x.fillRect(14, 70, 142, 4); x.fillRect(14, 90, 142, 4);
  x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(10, 18, 150, 6); x.fillStyle = '#2a2a30'; x.fillRect(206, 18, 4, 110); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.moveTo(20, 120); x.lineTo(70, 20); x.lineTo(90, 20); x.lineTo(40, 120); x.fill(); return ctex(c); })();
const MAT = { facade: std('#ffffff', { map: facadeT, vertexColors: true, roughness: .78 }), plain: std('#ffffff', { vertexColors: true, roughness: .82 }), metal: std('#ffffff', { vertexColors: true, metalness: .55, roughness: .35 }),
  shop: std('#ffffff', { map: shopT, vertexColors: true, roughness: .3, emissive: C('#ffffff'), emissiveMap: shopT, emissiveIntensity: .35 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), leaf: std('#ffffff', { vertexColors: true, roughness: .85, flatShading: true }) };
const shade = (c, k) => '#' + C(c).multiplyScalar(k).getHexString();
function uvBox(g, w, h, d, su0, sv0) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / 4); if (f === 2 || f === 3) { uv.setXY(i, .02, .55); continue; } const su = (f < 2 ? d : w) / su0, sv = h / sv0; uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); } }
function tint(g, c, k = 1) { if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, a = new Float32Array(n * 3), cc = C(c); for (let i = 0; i < n; i++) { a[i * 3] = cc.r * k; a[i * 3 + 1] = cc.g * k; a[i * 3 + 2] = cc.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return g; }
class Bk { constructor() { this.b = {}; } add(k, g) { (this.b[k] || (this.b[k] = [])).push(g); }
  box(k, w, h, d, x, y, z, c, uv, glow = 1) { const g = new THREE.BoxGeometry(w, h, d, 1, 1, !uv && d > 6 ? Math.ceil(d / 2) : 1); if (uv) uvBox(g, w, h, d, uv[0], uv[1]); g.translate(x, y, z); this.add(k, tint(g, c, glow)); }
  geo(k, g, x, y, z, c, glow = 1) { g.translate(x, y, z); this.add(k, tint(g, c, glow)); }
  build(par, shadow = false) { for (const k in this.b) { const geo = mergeGeometries(this.b[k]); this.b[k].forEach(g => g.dispose()); if (!geo) continue; const m = new THREE.Mesh(geo, MAT[k]); m.receiveShadow = k !== 'glow'; m.castShadow = shadow; par.add(m); } this.b = {}; } }

const pickR = (a, r) => a[Math.floor(r() * a.length)];
const AWN = ['#ff5a5a', '#2a9aff', '#2ab07a', '#ffb23a', '#a05aff', '#ff7ab0', '#1ab0b0'];
function building(bk, s, z, wd, h, dp, Z, r) { const c = pickR(Z.bld, r), x = s * (XB + dp / 2), zc = -z - wd / 2, fx = s * XB;
  bk.box('facade', dp, h, wd, x, h / 2, zc, c, [FS, FS]);
  bk.box('plain', dp + .6, .5, wd + .3, x - s * .05, h + .1, zc, shade(c, .72)); // cornice
  bk.box('plain', .18, h - 3.6, .35, fx - s * .09, (h + 3.6) / 2, zc - wd / 2 + .3, shade(c, .85)); // pilaster
  if (r() < .85) { const aw = pickR(AWN, r);
    bk.box('shop', .2, 3.1, wd - 1.4, fx - s * .1, 1.75, zc, '#ffffff', [FS, 3.1 * 2]);
    const ag = new THREE.BoxGeometry(1.4, .1, wd - 1.2); ag.rotateZ(s * .38); bk.geo('plain', ag, fx - s * .66, 3.55, zc, aw);
    bk.box('plain', .06, .42, wd - 1.2, fx - s * 1.3, 3.1, zc, shade(aw, .85)); // awning valance
    bk.box('glow', .14, .62, Math.min(wd * .5, 4.5), fx - s * .08, 4.35, zc, pickR(['#ff6a4a', '#ffd23a', '#5ad8ff', '#8aff7a', '#ff7ad8'], r), 1.5); }
  if (h > 10 && r() < .45) for (let y = 6.4; y < h - 2; y += 3.2) { bk.box('plain', .9, .14, wd * .62, fx - s * .45, y - 1.55, zc, '#f4f0ea'); bk.box('metal', .05, .55, wd * .62, fx - s * .88, y - 1.2, zc, '#3a3a44'); }
  if (r() < .55) { const tx = x + rnd(-1, 1), tz = zc + rnd(-1.5, 1.5); bk.geo('plain', new THREE.CylinderGeometry(.85, .85, 1.5, 12), tx, h + 1.7, tz, '#8a5a3a'); bk.geo('plain', new THREE.ConeGeometry(.95, .6, 12), tx, h + 2.75, tz, '#6a4a3a'); for (const [a, b] of [[-.5, -.5], [.5, .5], [-.5, .5], [.5, -.5]]) bk.box('metal', .08, .8, .08, tx + a, h + .6, tz + b, '#3a3a40'); }
  else bk.box('plain', 1.4, .8, 1.2, x + rnd(-1, 1), h + .7, zc + rnd(-1.5, 1.5), '#c8c8cc');
  if (r() < .3) bk.box('metal', .08, 3, .08, x, h + 1.8, zc, '#5a5a62'); }
function lamp(bk, s, z) { const x = s * (TW / 2 + .55); bk.box('metal', .14, 4.7, .14, x, PH + 2.35, z, '#3a3a46'); bk.box('metal', 1.0, .09, .09, x - s * .5, PH + 4.65, z, '#3a3a46'); bk.box('glow', .44, .14, .3, x - s * .95, PH + 4.55, z, '#fff2c8', 2.2); }
function tree(bk, s, z, Z, r) { const x = s * (XB - .9); bk.geo('plain', new THREE.CylinderGeometry(.13, .2, 2.4, 7), x, PH + 1.2, z, '#7a4a2a'); const n = 3 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) { const rr = .8 + r() * .55; bk.geo('leaf', new THREE.IcosahedronGeometry(rr, 1), x + rnd(-.6, .6), PH + 2.7 + rnd(-.2, .7), z + rnd(-.7, .7), pickR(Z.tree, r)); } }
function gantry(bk, z) { for (const s of [-1, 1]) { bk.box('metal', .22, 6.4, .22, s * (TW / 2 - .1), 3.2, z, '#5a5e6a'); bk.box('metal', .5, .3, .5, s * (TW / 2 - .1), .15, z, '#4a4e5a'); } bk.box('metal', TW, .26, .26, 0, 6.3, z, '#5a5e6a'); for (const L of LANES) bk.box('metal', .08, .32, .08, L, 6.05, z, '#2a2a30'); }
const flagG = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.32, 0, 0, 0, -.55, 0, .32, 0, 0], 3)); g.computeVertexNormals(); return g; })();
const lanG = new THREE.SphereGeometry(.2, 10, 8);
function bunting(bk, z, r) { const span = TW + 2 * PW - .6, n = 11, cols = ['#ff3a2a', '#ff8a1a', '#ffd23a', '#ff3a6a']; const off = Math.floor(r() * 4);
  bk.box('metal', span, .03, .03, 0, 6.25, z, '#2a2a30'); for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = -span / 2 + u * span, y = 6.0 - Math.sin(u * Math.PI) * .7; const g = lanG.clone(); g.scale(1, 1.25, 1); bk.geo('glow', g, x, y, z, cols[(i + off) % cols.length], 1.7); bk.box('metal', .2, .05, .2, x, y + .27, z, '#2a1a10'); } }
// a market stall on the sidewalk: counter, goods, striped awning leaning over the street, a hanging bulb
const fruitG = new THREE.IcosahedronGeometry(.11, 1), FRUIT = ['#ffd23a', '#ff5a2a', '#7ad03a', '#ff3a6a', '#ff9a1a', '#b05aff', '#3ab0ff'];
function stall(bk, s, z, Z, r) { const x = s * (TW / 2 + 1.5), c = pickR(AWN, r), wd = 3.2 + r() * .6;
  bk.box('plain', 1.1, .9, wd, x, PH + .45, z, shade(c, .55)); bk.box('plain', 1.25, .07, wd + .1, x, PH + .93, z, '#f4ece0');
  for (let i = 0; i < 9; i++) { const g = fruitG.clone(); bk.geo('plain', g, x + rnd(-.4, .4), PH + 1.05 + rnd(0, .06), z + rnd(-wd / 2 + .2, wd / 2 - .2), pickR(FRUIT, r)); }
  for (const e of [-1, 1]) bk.box('metal', .06, 2.3, .06, x + s * .55, PH + 1.15, z + e * (wd / 2 - .05), '#5a4a3a');
  const ag = new THREE.BoxGeometry(1.7, .06, wd + .3); ag.rotateZ(s * -.3); bk.geo('plain', ag, x - s * .25, PH + 2.35, z, c); const ag2 = new THREE.BoxGeometry(1.72, .065, (wd + .3) / 3); ag2.rotateZ(s * -.3); bk.geo('plain', ag2, x - s * .25, PH + 2.36, z, '#ffffff');
  bk.geo('glow', lanG.clone().scale(.5, .5, .5), x - s * .5, PH + 2.0, z, '#fff0b0', 2); }
function bridge(bk, z, Z) { const span = (XB + 3) * 2, BY = 13.4; bk.box('plain', span, .8, 3.4, 0, BY, z, shade(Z.acc, .85)); bk.box('plain', span, .25, 3.6, 0, BY + .52, z, '#e8e4dc');
  for (const o of [-1.65, 1.65]) { bk.box('metal', span, .08, .08, 0, BY + 1.5, z + o, '#ffffff'); for (let xx = -span / 2; xx <= span / 2; xx += 1.2) bk.box('metal', .06, .9, .06, xx, BY + 1.05, z + o, '#ffffff'); }
  for (const s of [-1, 1]) bk.box('plain', 1.0, BY, 1.4, s * (TW / 2 + PW - .8), BY / 2 - .3, z, '#c8c0b4'); bk.box('glow', 5, .55, .06, 0, BY, z + 1.73, Z.acc, 1.6); }

const coinFaceT = (() => { const c = cnv(128, 128), x = c.getContext('2d'); const g = x.createRadialGradient(54, 50, 6, 64, 64, 64); g.addColorStop(0, '#fff6b0'); g.addColorStop(.6, '#ffd23a'); g.addColorStop(1, '#d89a10'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#c88a10'; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 50, 0, TAU); x.stroke();
  x.fillStyle = '#fff2a0'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 15 : 34; x.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } x.fill(); x.strokeStyle = '#d8a020'; x.lineWidth = 3; x.stroke(); return ctex(c); })();
const coinG = new THREE.CylinderGeometry(.36, .36, .08, 22); { const uv = coinG.attributes.uv; for (let i = 0; i < 46; i++) uv.setXY(i, .06, .5); coinG.clearGroups(); } coinG.rotateX(Math.PI / 2);
const coinSide = new THREE.MeshStandardMaterial({ color: '#ffc81a', metalness: .9, roughness: .25, emissive: C('#a86a00'), emissiveIntensity: .4 }), coinFace = new THREE.MeshStandardMaterial({ map: coinFaceT, metalness: .55, roughness: .3, emissive: C('#ffffff'), emissiveMap: coinFaceT, emissiveIntensity: .3 });
const coinM = new THREE.MeshStandardMaterial({ map: coinFaceT, metalness: .75, roughness: .28, emissive: C('#ffffff'), emissiveMap: coinFaceT, emissiveIntensity: .35 }); const COIN_MAX = 200, _cq = new THREE.Quaternion(), _cs = V3(1, 1, 1), _c0 = V3(0, 0, 0), _cm = new THREE.Matrix4(); let coinRot = 0;

// trains
const SHARED = new Set(); const shG = g => (SHARED.add(g), g);
const carG = shG(new RoundedBoxGeometry(2.2, 2.55, CAR_L, 3, .3)), sideG = shG(new THREE.BoxGeometry(.03, 1.95, CAR_L - .9)), roofG = shG(new THREE.BoxGeometry(1.7, .12, CAR_L - 1.2)), acG = shG(new RoundedBoxGeometry(.95, .32, 1.6, 2, .08)), underG = shG(new THREE.BoxGeometry(1.8, .45, CAR_L - 1.4)), wheelG = shG(new THREE.CylinderGeometry(.34, .34, .16, 14).rotateZ(Math.PI / 2)), wsG = shG(new THREE.BoxGeometry(1.75, .95, .04)), hlG = shG(new THREE.SphereGeometry(.14, 12, 8)), signG = shG(new THREE.BoxGeometry(1.2, .24, .04)), coupG = shG(new THREE.BoxGeometry(.9, .55, CAR_GAP + .4));
const canopyG = shG(new THREE.BoxGeometry(2.5, .12, 1)), tukG = shG(new RoundedBoxGeometry(1.5, 1.3, 2.0, 3, .3)), tukRoofG = shG(new RoundedBoxGeometry(1.6, .12, 2.2, 2, .05)), woodM = std('#9a6a3a', { roughness: .8 });
const fruitM2 = ['#ffd23a', '#ff5a2a', '#7ad03a', '#ff3a6a', '#ff9a1a', '#b05aff'].map(c => ({ g: shG(new THREE.IcosahedronGeometry(.16, 1)), m: std(c, { roughness: .5 }) }));
const cargoG = shG(new RoundedBoxGeometry(2.3, 2.4, 1, 3, .12)), panelG = shG(new THREE.BoxGeometry(.03, 1.9, 1)), capG = shG(new THREE.BoxGeometry(2.1, .06, 1)), chassisG = shG(new THREE.BoxGeometry(1.9, .4, 1)), tyreG = shG(new THREE.CylinderGeometry(.46, .46, .3, 16).rotateZ(Math.PI / 2)), hubG = shG(new THREE.CylinderGeometry(.22, .22, .04, 12).rotateZ(Math.PI / 2)), cabG = shG(new RoundedBoxGeometry(2.2, 2.0, 2.3, 3, .25)), grilleG = shG(new THREE.BoxGeometry(1.4, .45, .06)), bumpG = shG(new RoundedBoxGeometry(2.25, .3, .2, 2, .08)), mirG = shG(new THREE.BoxGeometry(.08, .3, .18));
const rampShape = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(RAMP_L, 0); s.lineTo(RAMP_L, TRAIN_H); s.closePath(); return s; })();
const rampG = shG((() => { const g = new THREE.ExtrudeGeometry(rampShape, { depth: 2.0, bevelEnabled: false }); g.translate(-RAMP_L, 0, -1); g.rotateY(Math.PI / 2); return g; })());
const rampCapG = shG((() => { const g = new THREE.ShapeGeometry(rampShape); g.translate(-RAMP_L, 0, 0); g.rotateY(Math.PI / 2); return g; })());
const stripeYB = (() => { const c = cnv(64, 64), x = c.getContext('2d'); x.fillStyle = '#ffd23a'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#1a1a1a'; for (let i = -64; i < 128; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 16, 0); x.lineTo(i + 16 - 64, 64); x.lineTo(i - 64, 64); x.fill(); } return ctex(c, 1, 1); })();
const LIV = [['#e8403a', '#ffffff', '#ffd23a', '🍕', 'PIZZA'], ['#2a7aff', '#ffffff', '#ff5a3a', '🍦', 'GELATO'], ['#21a86a', '#f4f0e0', '#ffd23a', '🍉', 'FRESH'], ['#ff9a1a', '#2a2a3a', '#ffffff', '🥐', 'BAKERY'], ['#7a4aff', '#ffffff', '#5ad8ff', '🧸', 'TOYS'], ['#f4f4f0', '#e8403a', '#2a7aff', '🌷', 'FLOWERS']].map(([b, st, ac, em, wd]) => {
  const c = cnv(1024, 192), x = c.getContext('2d'); x.fillStyle = b; x.fillRect(0, 0, 1024, 192); x.fillStyle = st; x.fillRect(0, 150, 1024, 16); x.fillStyle = ac; x.fillRect(0, 170, 1024, 6);
  for (const X0 of [0, 512]) { x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.roundRect(X0 + 30, 22, 452, 118, 26); x.fill(); x.font = '96px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(em, X0 + 110, 86);
    x.font = '900 70px Arial,sans-serif'; x.lineWidth = 10; x.strokeStyle = shade(b, .45); x.strokeText(wd, X0 + 320, 88); x.fillStyle = st === '#2a2a3a' ? '#ffffff' : st; x.fillText(wd, X0 + 320, 88); }
  const cc = cnv(64, 16), cx2 = cc.getContext('2d'); for (let i = 0; i < 8; i++) { cx2.fillStyle = i % 2 ? '#ffffff' : b; cx2.fillRect(i * 8, 0, 8, 16); } const ct = ctex(cc, 1, 4); ct.center.set(.5, .5); ct.rotation = Math.PI / 2;
  return { body: std(b, { roughness: .45 }), side: std('#ffffff', { map: ctex(c), roughness: .5 }), roof: std(shade(b, .8), { roughness: .7 }), canopy: std('#ffffff', { map: ct, roughness: .7 }) }; });
const darkM = std('#2a2a32'), glassM = new THREE.MeshStandardMaterial({ color: '#1e2c3c', metalness: .6, roughness: .08 }), whiteM = std('#f4f4f4'), greyM = std('#8a8e98', { roughness: .6 }), rampM = std('#ffffff', { map: (() => { const c = cnv(128, 128), x = c.getContext('2d'); x.fillStyle = '#8a5a2a'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#c8904a'; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.save(); x.translate(i * 16 + 8, j * 16 + 8); x.rotate((i + j) % 2 ? .6 : -.6); x.fillRect(-6, -1.5, 12, 3); x.restore(); } x.fillStyle = '#5a3a1a'; x.fillRect(0, 0, 10, 128); x.fillRect(118, 0, 10, 128); return ctex(c, 1, 2); })(), roughness: .8, metalness: 0 }), rampCapM = std('#ffffff', { map: stripeYB, roughness: .5, side: THREE.DoubleSide });
const hlOn = new THREE.MeshBasicMaterial({ color: C('#fffbe0').multiplyScalar(3), toneMapped: false }), hlOff = new THREE.MeshBasicMaterial({ color: C('#ffe0a0').multiplyScalar(1.2), toneMapped: false }), signM = new THREE.MeshBasicMaterial({ color: C('#ffb23a').multiplyScalar(1.8), toneMapped: false });
const stripeM = (() => { const c = cnv(64, 16), x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#ff3a2a'; x.fillRect(i * 8, 0, 8, 16); } return new THREE.MeshStandardMaterial({ map: ctex(c, 3, 1), roughness: .5 }); })();
const _m4 = new THREE.Matrix4();
function compact(g) { const by = new Map(); g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(); const ms = []; g.traverse(o => { if (o.isMesh) ms.push(o); });
  for (const o of ms) { let geo = o.geometry.clone(); if (geo.index) geo = geo.toNonIndexed(); geo.applyMatrix4(_m4.multiplyMatrices(inv, o.matrixWorld)); for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(geo); }
  g.clear(); for (const [m, arr] of by) { const geo = mergeGeometries(arr); arr.forEach(a => a.dispose()); const mesh = new THREE.Mesh(geo, m); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); } return g; }
// parked: a long market stall block in the lane (walk on its canopy); moving: a tuk-tuk hauling a cart piled high with crates
function mkTrain(n, li, moving, rampOn) { const g = new THREE.Group(); const L = LIV[li % LIV.length];
  for (let k = 0; k < n; k++) { const z0 = -k * (CAR_L + CAR_GAP), add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z0 + z); o.scale.set(sx, sy, sz); g.add(o); return o; };
    if (!moving) { const cl = CAR_L - .3, cz = -CAR_L / 2;
      add(cargoG, L.body, 0, .55, cz, .95, .46, cl); for (const s of [-1, 1]) add(panelG, L.side, s * 1.1, .6, cz, 1, .45, cl - .4);
      for (let i = 0; i < Math.floor(cl / .5); i++) for (const s of [-1, 1]) add(fruitM2[(i * 3 + (s > 0 ? 1 : 0) + li) % fruitM2.length].g, fruitM2[(i * 3 + (s > 0 ? 1 : 0) + li) % fruitM2.length].m, s * .55 + rnd(-.15, .15), 1.18, cz - cl / 2 + .3 + i * .5);
      for (const s of [-1, 1]) for (const pz of [-.3, -cl / 2, -cl + .3]) add(postG, woodM, s * 1.0, 1.4, pz, 1, 2.8, 1);
      add(canopyG, L.canopy, 0, 2.82, cz, 1, 1, cl + .3); add(capG, L.roof, 0, 2.9, cz, 1.05, 1, cl);
      for (let i = 0; i < Math.floor(cl / 2.2); i++) add(hlG, hlOff, 0, 2.45, cz - cl / 2 + 1.1 + i * 2.2);
      if (k === 0) add(signG, signM, 0, 2.62, .1, 1.4, 1.4, 1); }
    else { if (k === 0) { add(tukG, L.body, 0, 1.05, -1.1); add(tukRoofG, darkM, 0, 2.0, -1.0); add(wsG, glassM, 0, 1.5, -.25, .7, .7, 1); for (const s of [-1, 1]) add(hlG, hlOn, s * .45, .8, -.15); add(tyreG, darkM, 0, .3, -.4, .8, .66, .66); }
      const cz = k === 0 ? -(2.4 + (CAR_L - 2.5) / 2) : -CAR_L / 2, cl = k === 0 ? CAR_L - 2.5 : CAR_L - .3;
      add(chassisG, woodM, 0, .55, cz, 1.05, .6, cl); for (const s of [-1, 1]) for (const wz of [cz + cl / 2 - .8, cz - cl / 2 + .8]) add(tyreG, darkM, s * .98, .4, wz, 1, .85, .85);
      for (let i = 0; i < Math.floor(cl / 1.05); i++) for (let j = 0; j < 2; j++) for (let h = 0; h < 2; h++) add(crateG, (i + j + h) % 2 ? crateM : crateM2, (j - .5) * 1.05, .98 + h * .95, cz - cl / 2 + .55 + i * 1.05, 1, .95, 1);
      add(capG, L.roof, 0, 2.89, cz, 1.05, 1, cl); }
    if (k < n - 1) add(coupG, darkM, 0, .7, -CAR_L - CAR_GAP / 2); }
  if (rampOn) { const r = new THREE.Mesh(rampG, rampM); g.add(r); for (const s of [-1, 1]) { const cp = new THREE.Mesh(rampCapG, rampCapM); cp.position.x = s * 1.005; g.add(cp); } for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.12, TRAIN_H * .5, .12), darkM); leg.position.set(s * .9, TRAIN_H * .25, RAMP_L * .5); g.add(leg); } }
  return compact(g); }
// bouncy stall awning: a striped canvas trampoline in front of a parked stall row
const padTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#ff3a5a'; g.fillRect(i * 16, 0, 16, 32); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const padM = new THREE.MeshStandardMaterial({ map: padTex, roughness: .55 }), padFrM = new THREE.MeshStandardMaterial({ color: '#ffd23a', roughness: .4, metalness: .3 }), padGlowM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe24a').multiplyScalar(1.6) });
function mkPad() { const g = new THREE.Group(); const dome = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 2.1, 20, 1, true, -Math.PI / 2, Math.PI), padM); dome.rotation.z = Math.PI / 2; dome.scale.set(.55, 1, 1); dome.position.y = .45; g.add(dome);
  for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(.12, .5, 2.4), padFrM); rail.position.set(s * 1.05, .25, 0); g.add(rail); } const edge = new THREE.Mesh(new THREE.BoxGeometry(2.2, .08, .1), padGlowM); edge.position.set(0, .05, 1.05); g.add(edge); const arrow = new THREE.Mesh(new THREE.ConeGeometry(.25, .4, 3), padGlowM); arrow.position.set(0, 1.05, 0); g.add(arrow); g.userData.arrow = arrow; return g; }
// obstacles
const postG = shG(new THREE.BoxGeometry(.14, 1, .2)), boardG = shG(new THREE.BoxGeometry(2, .34, .14)), lampG = shG(new THREE.SphereGeometry(.09, 10, 8)), crateG = shG(new RoundedBoxGeometry(1, 1, 1, 2, .05));
const ylwGlow = new THREE.MeshBasicMaterial({ color: C('#ffc23a').multiplyScalar(2.2), toneMapped: false }), cartM = std('#2a8ad8', { roughness: .5 }), cartM2 = std('#ff5a3a', { roughness: .6, side: THREE.DoubleSide }), bannerM = std('#ffffff', { map: (() => { const c = cnv(256, 64), x = c.getContext('2d'); x.fillStyle = '#d8202a'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#ffd23a'; x.fillRect(0, 4, 256, 5); x.fillRect(0, 55, 256, 5); x.font = '30px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['🏮', '🍜', '🥭', '🍢', '🏮'].forEach((e, i) => x.fillText(e, 28 + i * 50, 33)); return ctex(c); })(), roughness: .7 });
const redGlow = new THREE.MeshBasicMaterial({ color: C('#ff3a2a').multiplyScalar(2.2), toneMapped: false }), crateM = std('#c8904a', { roughness: .85 }), crateM2 = std('#a8743a', { roughness: .85 });
const ybM = std('#ffffff', { map: stripeYB, roughness: .45 });

const chunks = []; let nextZ = 0; const mvBlock = [[0, 0], [0, 0], [0, 0]];
const laneBlocked = (ln, wz0, wz1 = wz0) => { const b = mvBlock[ln]; return wz1 < b[1] && wz0 > b[0]; }; // world-z range overlaps a reserved mover path
function buildChunk(z0, diff) { const g = new THREE.Group(); g.position.z = z0; scene.add(g); const r = rng((Math.floor(-z0 * 13) + runSeed) | 0); const Z = ZONES[zoneAt(z0 - CH / 2)]; const ch = { g, z0, obs: [], coins: [], pows: [], movers: [] }; const bk = new Bk();
  const rd = new THREE.Mesh(new THREE.PlaneGeometry(TW, CH, 1, 32), trackM); rd.rotation.x = -Math.PI / 2; rd.position.z = -CH / 2; rd.receiveShadow = true; g.add(rd);
  for (const s of [-1, 1]) { const pf = new THREE.Mesh(platG, platM); pf.position.set(s * (TW / 2 + PW / 2), PH / 2, -CH / 2); pf.receiveShadow = true; g.add(pf);
    bk.box('plain', .3, .02, CH, s * (TW / 2 + .2), PH + .011, -CH / 2, '#ffd23a'); bk.box('plain', .08, PH, CH, s * (TW / 2 + .04), PH / 2, -CH / 2, '#b8b0a2');
    for (let z = 0; z < CH;) { const wd = 7 + r() * 6, h = (Z === ZONES[2] ? 6 : 8) + r() * (Z === ZONES[1] ? 10 : 17), dp = 7 + r() * 4; building(bk, s, z, wd, h, dp, Z, r); z += wd + .3; }
    for (let z = r() * 10; z < CH; z += 16 + r() * 12) { const w = 10 + r() * 9, h = 24 + r() * 46; bk.box('facade', w, h, w, s * (XB + 17 + r() * 16), h / 2, -z - w / 2, pickR(Z.far, r), [FS * 1.2, FS * 1.2]); }
    for (let z = 1 + r() * 2; z < CH - 3; z += 4.2 + r() * 1.6) stall(bk, s, -z, Z, r);
    for (let z = 5 + r() * 9; z < CH; z += 18 + r() * 10) if (r() < .6) tree(bk, s, -z, Z, r);
    if (Z === ZONES[1]) for (let z = 6; z < CH - 16; z += 16) for (let i = 1; i < 8; i++) bk.geo('glow', new THREE.SphereGeometry(.16, 8, 6), s * (TW / 2 + .55 - s * .95), PH + 4.3 - Math.sin(i / 8 * Math.PI) * .7, -z - i * 2, i % 2 ? '#ff6a8a' : '#ffd27a', 1.6); }
  for (let z = 12; z < CH; z += 22) bunting(bk, -z, r);
  if (z0 < -60 && r() < .35) bridge(bk, -(14 + r() * 36), Z);
  bk.build(g); bendAll(g); const og = new THREE.Group(); g.add(og);
  if (z0 > -40) { chunks.push(ch); return ch; }
  // obstacle rows
  const gap = lerp(15, 9.5, diff); let z = 6 + r() * 4;
  const W = zz => z0 - zz; // local distance -> world z
  while (z < CH - 6) { const kinds = [0, 0, 0]; const roll = r(); const rowZ = W(z);
    const open = [0, 1, 2].filter(l => !laneBlocked(l, rowZ - 14, rowZ + 2));
    if (diff > .06 && roll < .1 + diff * .16 && open.length >= 2) { // a train rushing towards the player
      const ln = open[Math.floor(r() * open.length)], n = r() < .5 ? 2 : 1, L = n * CAR_L + (n - 1) * CAR_GAP, v = 8 + diff * 6; const slot = W(z); const dist = Math.max(12, pl.z - slot), tt = dist / Math.max(17.5, pl.sp), near0 = slot - v * tt;
      const tg = mkTrain(n, Math.floor(r() * LIV.length), true, false); tg.position.set(LANES[ln], 0, near0); scene.add(tg); bendAll(tg);
      const o = { k: 'train', lane: ln, z0: near0 - L, z1: near0, rampZ: null, v, g: tg, mover: true }; ch.obs.push(o); ch.movers.push(o); mvBlock[ln] = [near0 - L - 10, slot + 4];
      z += L * .5 + gap; continue; }
    if (roll < .3 + diff * .12) { // parked trains, some with ramps
      const n = r() < .25 + diff * .3 ? 2 : 1, cars = 1 + Math.floor(r() * (1 + diff * 2.2)), len = cars * CAR_L + (cars - 1) * CAR_GAP; const cand = open.filter(l => !laneBlocked(l, W(z + len + RAMP_L), W(z))).sort(() => r() - .5); const lanes = cand.slice(0, Math.min(n, Math.max(0, cand.length - (open.length < 3 ? 1 : 0))));
      let anyRamp = false; for (const ln of lanes) { const rampOn = r() < .5 || (lanes.length === 2 && !anyRamp && ln === lanes[1]); anyRamp = anyRamp || rampOn; const zN = z + (rampOn ? RAMP_L : 0); const t = mkTrain(cars, Math.floor(r() * LIV.length), false, false); t.position.set(LANES[ln], 0, -zN); og.add(t);
        if (rampOn) { const pd = mkPad(); pd.position.set(LANES[ln], 0, -(z + 2.2)); og.add(pd); }
        ch.obs.push({ k: 'train', lane: ln, z0: W(zN + len), z1: W(zN), rampZ: null, pad: rampOn ? W(z + .6) : null, padLen: len + RAMP_L + 3 });
        if (rampOn) { const D = len + RAMP_L + 3; for (let k = 1; k < 8; k++) { const u = k / 8; addCoin(ch, ln, z + 2.2 + u * D, BOUNCE_H * 4 * u * (1 - u) + 1.1); } } }
      z += len + RAMP_L + gap * .7; continue; }
    let free = open.length ? open[Math.floor(r() * open.length)] : 1; for (let ln = 0; ln < 3; ln++) { if (ln === free && r() < .85) continue; if (laneBlocked(ln, rowZ - 2, rowZ + 2)) continue; const q = r(); kinds[ln] = q < .42 ? 'hurdle' : q < .76 ? 'bar' : 'block'; }
    for (let ln = 0; ln < 3; ln++) { const k = kinds[ln]; if (!k) continue; const x = LANES[ln], o = new THREE.Group(); o.position.set(x, 0, -z); og.add(o);
      if (k === 'hurdle') { const cb = new THREE.Mesh(crateG, cartM); cb.scale.set(1.9, .45, .9); cb.position.y = .55; o.add(cb); for (const s of [-1, 1]) { const w = new THREE.Mesh(tyreG, darkM); w.scale.setScalar(.5); w.position.set(s * .95, .24, 0); o.add(w); } for (let i = 0; i < 7; i++) { const f = fruitM2[(i + ln) % fruitM2.length]; const m = new THREE.Mesh(f.g, f.m); m.position.set(-.75 + i * .25, .86 + (i % 2) * .06, rnd(-.2, .2)); o.add(m); } const um = new THREE.Mesh(new THREE.ConeGeometry(.9, .35, 10), cartM2); um.position.set(.7, 1.9, 0); o.add(um); const up = new THREE.Mesh(postG, woodM); up.scale.set(.4, 1.2, .4); up.position.set(.7, 1.3, 0); o.add(up); ch.obs.push({ k, lane: ln, z0: W(z) - .25, z1: W(z) + .25, top: 1.0 }); if (r() < .55) for (let c = -2; c <= 2; c++) addCoin(ch, ln, z + c * 1.4, 1.2 + (2.2 - Math.abs(c) * .5)); }
      else if (k === 'bar') { for (const s of [-1, 1]) { const p = new THREE.Mesh(postG, woodM); p.scale.y = 2.3; p.position.set(s * 1.02, 1.15, 0); o.add(p); } const b = new THREE.Mesh(boardG, bannerM); b.scale.set(1.05, 1.5, 1); b.position.y = 1.62; o.add(b); for (let i = -2; i <= 2; i++) { const lm = new THREE.Mesh(lampG, i % 2 ? redGlow : ylwGlow); lm.scale.set(1.6, 2, 1.6); lm.position.set(i * .4, 1.3, .1); o.add(lm); } ch.obs.push({ k, lane: ln, z0: W(z) - .25, z1: W(z) + .25, low: 1.3 }); for (let c = 0; c < 3; c++) addCoin(ch, ln, z - 1.6 + c * 1.6, .7); }
      else { const a = new THREE.Mesh(crateG, crateM); a.scale.set(1.6, .95, 1.2); a.position.y = .475; o.add(a); const b2 = new THREE.Mesh(crateG, crateM2); b2.scale.set(.8, .55, .8); b2.position.set(rnd(-.3, .3), 1.22, rnd(-.1, .1)); b2.rotation.y = rnd(-.4, .4); o.add(b2); ch.obs.push({ k: 'block', lane: ln, z0: W(z) - .7, z1: W(z) + .7, top: 1.0 }); }
    }
    for (let ln = 0; ln < 3; ln++) if (!kinds[ln] && !laneBlocked(ln, W(z + 2), W(z - 6)) && r() < .55) for (let c = 0; c < 5; c++) addCoin(ch, ln, z - 6 + c * 1.6, 1);
    if (r() < .08 + diff * .03) { const ln = [0, 1, 2].find(l => !kinds[l] && !laneBlocked(l, W(z - 7), W(z - 11))); if (ln != null) addPow(ch, ln, z - 9); }
    z += gap * (.8 + r() * .5); }
  compact(og); bendAll(og); chunks.push(ch); return ch; }
function addCoin(ch, ln, z, y) { if (!ch.cim) { ch.cim = new THREE.InstancedMesh(coinG, coinM, COIN_MAX); ch.cim.count = 0; ch.cim.frustumCulled = false; ch.g.add(ch.cim); } if (ch.coins.length >= COIN_MAX) return; const m = { position: V3(LANES[ln], y, -z), visible: true }; ch.coins.push({ m, lane: ln, z: ch.z0 - z, y, got: 0 }); ch.cim.count = ch.coins.length; }
function coinTick(dt) { coinRot += dt * 4; _cq.setFromAxisAngle(V3(0, 1, 0), coinRot); for (const ch of chunks) { if (!ch.cim) continue; ch.coins.forEach((c, i) => { _cm.compose(c.m.position, _cq, c.got ? _c0 : _cs); ch.cim.setMatrixAt(i, _cm); }); ch.cim.instanceMatrix.needsUpdate = true; } }
function addCoinW(ln, wz, y) { const ch = chunks.find(c => wz <= c.z0 && wz > c.z0 - CH); if (ch) addCoin(ch, ln, ch.z0 - wz, y); }
const POWS = ['mag', 'jet', 'x2', 'shield', 'fly', 'fly'];
const powTex = {}; function pTex(k) { if (powTex[k]) return powTex[k]; const c = cnv(128, 128), x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 10, 64, 64, 62); g.addColorStop(0, '#ffffff'); g.addColorStop(.7, k === 'fly' ? '#ffb07a' : '#8ad8ff'); g.addColorStop(1, k === 'fly' ? 'rgba(255,120,60,0)' : 'rgba(90,180,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.font = '64px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(PICON[k], 64, 70); return powTex[k] = ctex(c); }
function addPow(ch, ln, z) { const k = POWS[Math.floor(Math.random() * POWS.length)]; const mat = new THREE.SpriteMaterial({ map: pTex(k), depthWrite: false }); bendMat(mat); const m = new THREE.Sprite(mat); m.scale.setScalar(1.4); m.position.set(LANES[ln], 1.3, -z); ch.g.add(m); ch.pows.push({ m, k, lane: ln, z: ch.z0 - z, got: 0 }); }
function dropChunk(ch) { scene.remove(ch.g); for (const o of ch.movers) scene.remove(o.g); ch.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && o.geometry !== coinG && !SHARED.has(o.geometry)) o.geometry.dispose(); if (o.isSprite) o.material.dispose(); }); }

/* ================= PLAYER ================= */
let P = null, pg = null; const pl = { z: 0, lane: 1, x: 0, y: 0, vy: 0, slide: 0, air: false, sp: 12, dist: 0, coins: 0, dead: false, stumble: 0, pw: {}, ground: 0, lastLaneT: 0, prevLane: 1 };
// invisible joint skeleton (same layout as Skyrise) that drives a rigged character
let MX = null, rollG = null, tiltG = null, body = null, J = {}, JN = [], HIP0 = null; const ROTJ = {}, TGJ = {}; const hero = { ph: 0, land: 0, hipYc: .96, lastStep: 0, deadT: 0 };
const MXMAP = [['hips', 'Hips'], ['spine', 'Spine'], ['chest', 'Spine2'], ['neck', 'Neck'], ['head', 'Head'], ['shL', 'RightArm'], ['elL', 'RightForeArm'], ['haL', 'RightHand'], ['shR', 'LeftArm'], ['elR', 'LeftForeArm'], ['haR', 'LeftHand'], ['thL', 'RightUpLeg'], ['knL', 'RightLeg'], ['anL', 'RightFoot'], ['thR', 'LeftUpLeg'], ['knR', 'LeftLeg'], ['anR', 'LeftFoot']];
function mkSkel() { body = new THREE.Group(); J = {}; const grp = (n, par, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); J[n] = g; g.userData.base = g.position.clone(); return g; };
  const hips = grp('hips', body, 0, .96, 0), spine = grp('spine', hips, 0, .09, 0), chest = grp('chest', spine, 0, .18, 0), neck = grp('neck', chest, 0, .33, 0); grp('head', neck, 0, .1, 0);
  for (const s of [-1, 1]) { const k = s < 0 ? 'L' : 'R'; const sh = grp('sh' + k, chest, s * .185, .265, 0), el = grp('el' + k, sh, 0, -.29, 0); grp('ha' + k, el, 0, -.265, 0); const th = grp('th' + k, hips, s * .095, -.05, 0), kn = grp('kn' + k, th, 0, -.44, 0); grp('an' + k, kn, 0, -.41, 0); }
  JN = Object.keys(J); JN.forEach(n => { ROTJ[n] = [0, 0, 0]; TGJ[n] = [0, 0, 0]; }); HIP0 = J.hips.userData.base.clone(); }
function mannequin(col) { const ms = [], skin = std('#e8b890', { roughness: .6 }), shirt = std(col, { roughness: .6 }), pants = std('#2a3450', { roughness: .7 }); const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
  const add = (geo, m, j, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; J[j].add(o); o.castShadow = true; ms.push(o); };
  add(cap(.16, .28), shirt, 'spine', .16); add(new THREE.SphereGeometry(.13, 16, 12), skin, 'head', .1); for (const k of ['L', 'R']) { add(cap(.05, .2), shirt, 'sh' + k, -.14); add(cap(.045, .2), skin, 'el' + k, -.13); add(cap(.07, .3), pants, 'th' + k, -.22); add(cap(.06, .3), pants, 'kn' + k, -.2); add(new THREE.BoxGeometry(.1, .08, .24), darkM, 'an' + k, -.03); } return ms; }
const blobT = (() => { const c = cnv(64, 64), x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return ctex(c); })();
const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); scene.add(blob);
let jetG = null, balG = null, flames = [];
function mkHero() { if (pg) scene.remove(pg); pg = new THREE.Group(); rollG = new THREE.Group(); rollG.position.y = .62; pg.add(rollG); const off = new THREE.Group(); off.position.y = -.62; rollG.add(off); tiltG = new THREE.Group(); off.add(tiltG);
  mkSkel(); body.rotation.y = Math.PI; tiltG.add(body); MX = null; hero.ph = 0; hero.land = 0; hero.deadT = 0;
  const fb = mannequin(CHARS[S.char].col); const mine = pg;
  loadMix('lib/chars/' + CHARS[S.char].f + '.glb').then(src => { if (!src || pg !== mine) return; MX = new MixRig(src, 1.7); MX.pre = dashPre; body.add(MX.holder); fb.forEach(m => m.visible = false); });
  P = { g: tiltG, legs: [J.thL, J.thR], arms: [J.shL, J.shR], update() { } };
  // a glowing paper sky lantern the hero hangs from
  jetG = new THREE.Group(); pg.add(jetG); flames = []; { const pap = new THREE.MeshStandardMaterial({ color: '#ffb84a', emissive: C('#ff8a1a'), emissiveIntensity: 1.3, roughness: .8, side: THREE.DoubleSide, transparent: true, opacity: .95 });
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(.75, .5, 1.35, 16, 1, true), pap); lan.position.y = 3.35; jetG.add(lan); const top = new THREE.Mesh(new THREE.CircleGeometry(.75, 16), pap); top.rotation.x = -Math.PI / 2; top.position.y = 4.02; jetG.add(top);
    const fire = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshBasicMaterial({ color: C('#fff0a0').multiplyScalar(3), toneMapped: false })); fire.position.y = 2.75; jetG.add(fire); flames.push(fire);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.5, .025, 6, 20), std('#5a3a1a')); rim.rotation.x = Math.PI / 2; rim.position.y = 2.68; jetG.add(rim);
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .95, 4), std('#e8e0d0')); st.position.set(s * .25, 2.2, 0); st.rotation.z = s * .45; jetG.add(st); } }
  jetG.visible = false;
  // balloon bunch for floaty jumps
  balG = new THREE.Group(); J.haR.add(balG); { const cols = ['#ff4a5a', '#ffd23a', '#4ab8ff', '#7ae05a', '#ff7ad0']; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; const b = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), new THREE.MeshStandardMaterial({ color: cols[i], roughness: .25, metalness: .05, emissive: C(cols[i]), emissiveIntensity: .15 })); b.scale.y = 1.18; b.position.set(Math.cos(a) * .2, 1.35 + (i % 2) * .22, Math.sin(a) * .2); balG.add(b);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, 1.3, 4), std('#ffffff')); str.position.set(Math.cos(a) * .1, .65 + (i % 2) * .1, Math.sin(a) * .1); str.rotation.set(Math.sin(a) * .15, 0, -Math.cos(a) * .15); balG.add(str); } } balG.visible = false;
  const bub = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 16), new THREE.MeshStandardMaterial({ color: '#7ad8ff', transparent: true, opacity: .22, emissive: C('#3a8aff'), emissiveIntensity: .5, depthWrite: false })); bub.position.y = .9; bub.visible = false; pg.add(bub); pg.userData.bub = bub;
  scene.add(pg); }
const _mq = new THREE.Quaternion(), _md = V3();
function driveMix() { if (!MX) return; body.getWorldQuaternion(_mq).invert(); for (const [j, b] of MXMAP) MX.from(b, J[j], _mq); MX.hips(_md.copy(J.hips.position).sub(HIP0)); MX.apply(); }
function animHero(t, dt) { const L = ['L', 'R']; JN.forEach(n => { const a = TGJ[n]; a[0] = a[1] = a[2] = 0; }); const sT = (n, x = 0, y = 0, z = 0) => { const a = TGJ[n]; a[0] = x; a[1] = y; a[2] = z; }, aT = (n, x = 0, y = 0, z = 0) => { const a = TGJ[n]; a[0] += x; a[1] += y; a[2] += z; };
  let hipY = .96, kS = 14; const st = state === 'title' || state === 'pause' && false ? 'idle' : state === 'over' ? 'dead' : pl.pw.fly > 0 ? 'fly' : pl.slide > 0 ? 'roll' : pl.air ? 'air' : 'run';
  if (st === 'run') { hero.ph += dt * Math.min(15.5, 8 + pl.sp * .2); const ph = hero.ph;
    L.forEach((k, i) => { const s = i ? 1 : -1, a = ph + (i ? Math.PI : 0), sa = Math.sin(a), ca = Math.cos(a); sT('th' + k, -sa * .85 - .1, 0, s * .02); sT('kn' + k, .12 + Math.max(0, ca) * 1.75 + (sa < 0 ? .15 : 0)); sT('an' + k, Math.max(0, -sa) * .65 - Math.max(0, sa) * .2);
      const sb = Math.sin(a + Math.PI); sT('sh' + k, -sb * .9 + .05, 0, s * .16); sT('el' + k, -1.35 - Math.max(0, sb) * .35); sT('ha' + k, 0, 0, s * .1); });
    hipY = .9 + Math.cos(2 * ph) * .04; sT('hips', 0, Math.sin(ph) * .16, Math.cos(ph) * .035); sT('spine', .2, -Math.sin(ph) * .08); sT('chest', .04, -Math.sin(ph) * .2); sT('head', -.12, Math.sin(ph) * .06);
    const sg = Math.sign(Math.sin(ph)); if (sg !== hero.lastStep) { hero.lastStep = sg; if (state === 'run') A.noise(.04, 'lowpass', 400 + Math.random() * 300, 1, .025); } }
  else if (st === 'idle') { const b = Math.sin(t * 1.7); L.forEach((k, i) => { const s = i ? 1 : -1; sT('sh' + k, .04 + b * .01, 0, s * .07); sT('el' + k, -.16); sT('ha' + k, 0, 0, s * .12); sT('th' + k, -.02, 0, s * .04); sT('kn' + k, .05); sT('an' + k, -.03); }); sT('chest', b * .015); sT('hips', 0, 0, Math.sin(t * .6) * .02); sT('head', Math.sin(t * .4) * .05, Math.sin(t * .31) * .25); }
  else if (st === 'air') { const up = pl.vy > 2; kS = 11; L.forEach((k, i) => { const s = i ? 1 : -1, lead = i === 0; sT('sh' + k, up ? (lead ? .6 : -1.5) : -1.0, 0, s * (up ? .35 : .6)); sT('el' + k, up ? -1.0 : -.55); sT('th' + k, up ? (lead ? -1.3 : .35) : (lead ? -.7 : -.15)); sT('kn' + k, up ? (lead ? 1.7 : .8) : (lead ? .9 : .6)); sT('an' + k, .35); }); sT('spine', up ? .2 : .05); sT('head', up ? -.15 : .05); }
  else if (st === 'roll') { kS = 24; L.forEach((k, i) => { const s = i ? 1 : -1; sT('th' + k, -2.05, 0, s * .12); sT('kn' + k, 2.35); sT('an' + k, .45); sT('sh' + k, -1.0, 0, s * .35); sT('el' + k, -1.9); }); sT('spine', .75); sT('chest', .35); sT('head', .35); hipY = .96; }
  else if (st === 'fly') { kS = 7; const w = Math.sin(t * 2.2); L.forEach((k, i) => { const s = i ? 1 : -1; sT('th' + k, -.25 + Math.sin(t * 3 + i * 3) * .3, 0, s * .1); sT('kn' + k, .5 + Math.sin(t * 3 + i * 3) * .3); sT('an' + k, .3); sT('sh' + k, -2.85, 0, s * .2); sT('el' + k, -.1); }); sT('spine', 0, 0, w * .06); sT('head', -.35, 0); hipY = 1.0; }
  else if (st === 'dead') { kS = 9; L.forEach((k, i) => { const s = i ? 1 : -1; sT('sh' + k, -.5, 0, s * 1.3); sT('el' + k, -.3); sT('th' + k, -.4 + i * .35); sT('kn' + k, .5); }); sT('spine', -.25); sT('head', -.45); }
  if (hero.land > 0 && st === 'run') { const la = hero.land; hipY -= .2 * la; L.forEach(k => { aT('th' + k, -.7 * la); aT('kn' + k, 1.3 * la); aT('an' + k, -.5 * la); }); aT('spine', .35 * la); } hero.land = Math.max(0, hero.land - dt * 4);
  if (pl.pw.jet > 0 && state === 'run' && st !== 'roll' && st !== 'fly') { sT('shR', -2.75, 0, .25); sT('elR', -.15); }
  const f = 1 - Math.exp(-dt * kS); for (const n of JN) { const r = ROTJ[n], tg = TGJ[n]; for (let a = 0; a < 3; a++) r[a] += (tg[a] - r[a]) * f; J[n].rotation.set(r[0], r[1], r[2]); }
  hero.hipYc += (hipY - hero.hipYc) * (1 - Math.exp(-dt * 16)); J.hips.position.y = hero.hipYc;
  if (st === 'roll') { const k = clamp((1 - pl.slide / .75) * 1.25, 0, 1); rollG.rotation.x = -TAU * (k * k * (3 - 2 * k)); } else if (st === 'dead') { hero.deadT += dt; rollG.rotation.x = lerp(rollG.rotation.x, 1.35, Math.min(1, dt * 7)); } else { if (rollG.rotation.x < -Math.PI) rollG.rotation.x += TAU; rollG.rotation.x = lerp(rollG.rotation.x, 0, Math.min(1, dt * 14)); }
  if (st === 'air' && pl.jumpFlip) { const k = clamp(pl.vy > 0 ? (1 - pl.vy / pl.jumpV) * .5 : .5 + Math.min(.5, -pl.vy / pl.jumpV * .5), 0, 1); rollG.rotation.x = -TAU * k; }
  jetG.visible = st === 'fly'; if (jetG.visible) { jetG.rotation.z = Math.sin(t * 2.2) * .08; jetG.rotation.x = Math.sin(t * 1.7) * .05; flames.forEach(f => f.scale.setScalar(.85 + Math.random() * .3)); if (Math.random() < .4) { const p = jetG.getWorldPosition(V3()); FX.emit(p.add(V3(rnd(-.4, .4), 2.7, 0)), V3(rnd(-.3, .3), -.5, 5), [2.6, 1.6, .5], rnd(.04, .08), .5, 0); } }
  balG.visible = pl.pw.jet > 0 && state === 'run'; if (balG.visible) balG.rotation.y = t * .4;
  driveMix(); }
// a cheeky market monkey bounds after you when you stumble (and grabs your cap when you crash)
const dog = (() => { const g = new THREE.Group(), M = new THREE.Group(); g.add(M); M.scale.setScalar(1.25); const fur = std('#8a5a32', { roughness: .85 }), lt = std('#e8c09a', { roughness: .7 }), dk = std('#1a1210', { roughness: .3 }), cap = std('#ff3a3a', { roughness: .5 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(.28, 16, 12), fur); body.scale.set(.9, .85, 1.15); body.position.y = .62; M.add(body); const belly = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 10), lt); belly.position.set(0, .58, -.14); belly.scale.set(1, 1, .6); M.add(belly);
  const head = new THREE.Group(); head.position.set(0, .98, -.18); M.add(head); head.add(new THREE.Mesh(new THREE.SphereGeometry(.21, 16, 12), fur)); const face = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 10), lt); face.scale.set(1.1, .9, .6); face.position.set(0, -.03, -.13); head.add(face);
  for (const sd of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), lt); ear.scale.set(.5, 1, 1); ear.position.set(sd * .21, .03, 0); head.add(ear); const e = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), dk); e.position.set(sd * .06, .03, -.21); head.add(e); }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), dk); nose.position.set(0, -.06, -.24); head.add(nose); const hat = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), cap); hat.position.y = .1; hat.visible = false; head.add(hat);
  const limbs = []; for (const [x, y, z, ln] of [[-.2, .78, -.12, .42], [.2, .78, -.12, .42], [-.16, .45, .12, .36], [.16, .45, .12, .36]]) { const p = new THREE.Group(); p.position.set(x, y, z); const l = new THREE.Mesh(new THREE.CapsuleGeometry(.055, ln, 4, 8), fur); l.position.y = -ln / 2; p.add(l); M.add(p); limbs.push(p); }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(.22, .035, 6, 16, Math.PI * 1.4), fur); tail.position.set(0, .8, .38); tail.rotation.y = Math.PI / 2; M.add(tail);
  g.userData.flap = (t, over) => { const k = t * 14; if (over) { hat.visible = true; const a = t * 2.5; M.position.set(Math.cos(a) * 1.1, Math.abs(Math.sin(t * 7)) * .35, Math.sin(a) * 1.1 - 1.2); M.rotation.y = -a; limbs[0].rotation.x = -2.6 + Math.sin(t * 10) * .4; limbs[1].rotation.x = -2.6 - Math.sin(t * 10) * .4; }
    else { hat.visible = false; M.position.set(0, Math.abs(Math.sin(k)) * .32, 0); M.rotation.set(Math.sin(k) * .15, 0, 0); limbs[0].rotation.x = limbs[1].rotation.x = Math.sin(k) * 1.1; limbs[2].rotation.x = limbs[3].rotation.x = -Math.sin(k) * 1.1; } tail.rotation.z = Math.sin(t * 6) * .3; };
  shadowAll(g); g.visible = false; scene.add(g); return g; })();



/* ================= MARKET LIFE: vendors behind the stalls and tourists strolling the walkways ================= */
const CROWD = []; const SKINS = ['#f2c3a0', '#c98e6a', '#8a5a3c', '#e0ac82', '#f6d0b0'], SHIRTS = ['#ff5a5a', '#2a9aff', '#ffd23a', '#3ad87a', '#ff8ad0', '#ffffff', '#ff9a1a', '#7a5aff', '#1ab0b0'];
const SAY = ['🍜', '🥭', '🍢', '🥥', '🍍', '🧋', '👋', '🌶️', '🍡', '💸'];
function mkPerson(i) { const vendor = i % 3 === 0, r = Math.random; const look = { skin: SKINS[i % SKINS.length], shirt: SHIRTS[(i * 5) % SHIRTS.length], hair: ['#1a1a1a', '#3a2a1a', '#ffd23a', '#8a4a2a'][i % 4], pants: ['#2a2a3a', '#3a4a6a', '#e8dcc8', '#4a3a2a'][i % 4] };
  if (vendor) Object.assign(look, i % 2 ? { hat: '#e8d8a8' } : { cap: SHIRTS[(i + 3) % SHIRTS.length] }); else Object.assign(look, r() < .35 ? { hat: '#f4e4b8' } : r() < .5 ? { cap: '#ffffff' } : {}, r() < .3 ? { glasses: '#111' } : {}, { long: r() < .4 });
  const P = cutie(look); const g = new THREE.Group(); g.add(P.g); P.g.scale.setScalar(vendor ? 1.35 : 1.25 + r() * .2); scene.add(g);
  let prop = null; if (!vendor) { const k = i % 4; if (k === 1) { prop = new THREE.Mesh(new THREE.BoxGeometry(.16, .11, .09), std('#1a1a22', { metalness: .5, roughness: .3 })); prop.position.set(0, -.3, .1); P.arms[0].add(prop); } else if (k === 2) { prop = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .3, 4), std('#f4f4f4')); prop.add(st); const cc = new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 8), std('#ffaadd', { roughness: .95 })); cc.position.y = .2; prop.add(cc); prop.position.set(0, -.36, .05); prop.rotation.x = Math.PI; P.arms[0].add(prop); } else if (k === 3) { prop = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .02, 16), std('#f0d080', { roughness: .8 })); const cone = new THREE.Mesh(new THREE.ConeGeometry(.17, .1, 16), prop.material); cone.position.y = .05; prop.add(cone); prop.position.set(0, .34, 0); P.head.add(prop); } }
  const bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, depthWrite: false, transparent: true })); bub.scale.setScalar(.7); bub.position.y = 2.25; bub.visible = false; g.add(bub);
  bendAll(g); return { P, g, vendor, bub, prop, side: i % 2 ? 1 : -1, z: 0, v: 0, ph: r() * 6, sayT: 2 + r() * 6, cheer: 0, flash: 0 }; }
function placePerson(q, z) { q.z = z; q.v = q.vendor ? 0 : (Math.random() < .5 ? -1 : 1) * (.7 + Math.random() * .6); q.x = q.side * (q.vendor ? TW / 2 + 2.2 : TW / 2 + .45 + Math.random() * .3); q.g.position.set(q.x, PH, z); q.g.rotation.y = q.vendor ? -q.side * Math.PI / 2 : q.v < 0 ? Math.PI : 0; q.bub.visible = false; }
const bubT = {}; function bubMap(e) { if (!bubT[e]) { const c = cnv(128, 128), x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(8, 8, 112, 92, 30); x.fill(); x.beginPath(); x.moveTo(44, 96); x.lineTo(64, 124); x.lineTo(80, 96); x.fill(); x.font = '64px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 58); bubT[e] = ctex(c); } return bubT[e]; }
function crowdInit() { if (!CROWD.length) for (let i = 0; i < 16; i++) CROWD.push(mkPerson(i)); CROWD.forEach((q, i) => placePerson(q, pl.z - 6 - i * 5.5 - Math.random() * 3)); }
function crowdTick(t, dt) { if (!CROWD.length) return; const big = state === 'run' && pl.air && pl.y > 2.2;
  for (const q of CROWD) { if (q.z > pl.z + 8) placePerson(q, pl.z - 80 - Math.random() * 12); const P = q.P, near = Math.abs(q.z - pl.z) < 14;
    if (!q.vendor) { q.z += q.v * dt; q.g.position.z = q.z; const w = Math.sin(t * 7 + q.ph); P.legs[0].rotation.x = w * .6; P.legs[1].rotation.x = -w * .6; P.arms[1].rotation.x = -w * .45; P.arms[0].rotation.x = q.prop && q.prop.isMesh && !q.prop.children.length ? -1.35 : w * .45; }
    else { const k = Math.sin(t * 3 + q.ph); P.arms[0].rotation.x = -1.2 + k * .5; P.arms[1].rotation.x = -.9 + Math.sin(t * 9 + q.ph) * .35; P.g.rotation.y = Math.sin(t * .8 + q.ph) * .3; }
    if (big && near && !q.cheer) { q.cheer = 1.4; P.setMood('happy'); q.g.rotation.y = -q.side * Math.PI / 2; } if (q.cheer > 0) { q.cheer -= dt; if (q.cheer <= 0) { q.cheer = 0; P.setMood('smile'); q.g.rotation.y = q.vendor ? -q.side * Math.PI / 2 : q.v < 0 ? Math.PI : 0; } }
    q.sayT -= dt; if (q.sayT <= 0) { if (q.bub.visible) { q.bub.visible = false; q.sayT = 3 + Math.random() * 6; } else { q.bub.material.map = bubMap(q.vendor ? SAY[Math.floor(Math.random() * 9)] : ['📸', '😍', '🤩', '🎈', '👀'][Math.floor(Math.random() * 5)]); q.bub.material.needsUpdate = true; q.bub.visible = true; q.sayT = 1.6; } }
    if (q.bub.visible) q.bub.scale.setScalar(.7 + Math.sin(t * 8) * .03);
    if (!q.vendor && q.prop && q.prop.isMesh && !q.prop.children.length && near && Math.random() < dt * .5) FX.burst(q.prop.getWorldPosition(V3()), 6, [[3, 3, 3]], .5, .12, .12, 0);
    P.update(t, dt); } }
/* ================= INTRO PRANK ================= */
const emoT = {}; function emo(e, sc = .7) { if (!emoT[e]) { const c = cnv(128, 128), x = c.getContext('2d'); x.font = '100px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 70); emoT[e] = ctex(c); } const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emoT[e], depthWrite: false })); sp.scale.setScalar(sc); return sp; }
const PRANKS = [
  { e: '🎈', col: '#ff3a5a', st: '#ff9ad0', v: { shirt: '#ffffff', hat: '#ffffff', hair: '#3a2a1a', pants: '#3a3a4a' } },
  { e: '🎈', col: '#2a9aff', st: '#8ad0ff', v: { shirt: '#5ab4ff', cap: '#ffffff', hair: '#1a1a1a', pants: '#2a3a6a' } },
  { e: '🎈', col: '#ffc21a', st: '#ffd27a', v: { shirt: '#ff8a1a', hat: '#ffffff', hair: '#ffd23a', pants: '#2a2a3a', long: true } },
  { e: '🎈', col: '#3ad87a', st: '#8ae0a8', v: { shirt: '#2ab06a', cap: '#ff3a6a', hair: '#5a3a1a', pants: '#3a3a4a' } },
];
function mkBalloon(col) { const g = new THREE.Group(); const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: .18, clearcoat: 1, sheen: .4 }); const b = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 16), m); b.scale.set(1, 1.18, 1); b.position.y = 1.15; g.add(b);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(.06, .1, 8), m); knot.position.y = .76; g.add(knot); const str = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .75, 4), std('#ffffff')); str.position.y = .37; g.add(str); shadowAll(g); return g; }
let IG = null, intro = null, introT = 0;
function clearIntro() { $('icap').hidden = $('iskip').hidden = true; if (IG) { scene.remove(IG); IG = null; } if (intro && intro.loot && intro.loot.parent) intro.loot.parent.remove(intro.loot); if (intro && intro.bal) scene.remove(intro.bal.g); intro = null; }
function buildIntro() { clearIntro(); const pr = PRANKS[Math.floor(Math.random() * PRANKS.length)]; const g = new THREE.Group(); IG = g; scene.add(g);
  const cx = -1.75, cz = .2; const tM = std(pr.st, { roughness: .5 });
  const tbl = new THREE.Mesh(new RoundedBoxGeometry(.9, .95, 1.7, 3, .08), tM); tbl.position.set(cx, .48, cz); g.add(tbl);
  const top = new THREE.Mesh(new RoundedBoxGeometry(1.05, .08, 1.85, 2, .03), whiteM); top.position.set(cx, .99, cz); g.add(top);
  for (const z of [-.8, .8]) { const po = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.4, 8), whiteM); po.position.set(cx - .38, 1.7, cz + z); g.add(po); }
  const aw = new THREE.Mesh(new THREE.BoxGeometry(1.25, .1, 2.1), stripeM); aw.position.set(cx - .1, 2.42, cz); aw.rotation.z = -.22; g.add(aw);
  const goods = []; const cols = ['#ff3a5a', '#2a9aff', '#ffc21a', '#3ad87a', '#b05aff']; for (let i = 0; i < 5; i++) { const bl = mkBalloon(cols[i]); bl.scale.setScalar(.75); bl.position.set(cx - .2 + rnd(-.1, .1), 1.0 + rnd(0, .25), cz - .7 + i * .35); bl.rotation.z = rnd(-.2, .2); g.add(bl); goods.push(bl); }
  const sign = emo('🎈', .7); sign.position.set(cx - .3, 2.85, cz); g.add(sign);
  const vend = cutie({ skin: '#f2c3a0', ...pr.v }); vend.g.position.set(cx - .85, .25, cz); vend.g.scale.setScalar(1.45); vend.g.rotation.y = Math.PI / 2; g.add(vend.g);
  const mad = emo('😊', .55); mad.position.set(cx - .85, 2.15, cz); mad.visible = false; g.add(mad);
  shadowAll(g); bendAll(g); intro = { pr, goods, vend, mad, loot: null, bal: null, flags: {}, cz };
}
function beginRun() { $('icap').hidden = $('iskip').hidden = true; state = 'run'; runT = 0; $('hud').hidden = false; A.startMusic({ chords: [[45, 52, 57], [41, 48, 53], [43, 50, 55], [40, 47, 52]], bpm: 132, lead: true, kick: true, vol: .55 });
  if (!S.tut) { S.tut = 1; S.save(); toast(isTouch ? T('החליקו ימינה/שמאלה להחליף מסלול · למעלה לקפוץ · למטה להתגלגל', 'Swipe left/right to switch lanes · up to jump · down to roll') : T('חצים: ימין/שמאל, למעלה לקפוץ, למטה להתגלגל', 'Arrows: left/right, up to jump, down to roll'), 4500); } }
const IEND = 2.7;
function stepIntro(t, dt) { introT += dt; const k = introT, I = intro, f = I.flags, s = Math.min(1, dt * 12);
  const turn = clamp((k - 1.75) / .4, 0, 1);
  pg.position.set(pl.x - .35 * (1 - turn), pl.y, pl.z + .2 * (1 - turn)); pg.rotation.y = lerp(Math.PI / 2, 0, turn * turn * (3 - 2 * turn)); pg.rotation.z = 0;
  P.legs.forEach((l, i) => l.rotation.x = k < 1.75 ? 0 : (i ? 1 : -1) * Math.sin(t * 16) * .9);
  const holding = k > .75 && k < 1.25, wow = k >= 1.25 && k < 1.75;
  P.arms.forEach((a, i) => { a.rotation.x = lerp(a.rotation.x, i === 0 && k > .5 && k < .8 ? -1.5 : i === 0 && holding ? -.45 : wow ? -2.8 : k < 1.75 ? -.15 : (i ? -1 : 1) * Math.sin(t * 16) * 1.1, s); a.rotation.z = lerp(a.rotation.z, (i ? 1 : -1) * (wow ? .5 : .25), s); });
  P.g.rotation.x = lerp(P.g.rotation.x, 0, s); P.g.position.z = 0;
  const hop = k > 1.4 && k < 1.75 ? Math.sin((k - 1.4) / .35 * Math.PI) * .55 : 0; P.g.position.y = hop; P.update(t, dt);
  if (k > .35) { I.vend.arms[0].rotation.x = lerp(I.vend.arms[0].rotation.x, k < .85 ? -1.5 : -.2, s); I.vend.update(t, dt); }
  if (k > .78 && !f.grab) { f.grab = 1; const gd = I.goods.pop(); IG.remove(gd); const l = mkBalloon(I.pr.col); l.position.set(.32, .78, -.05); pg.add(l); bendAll(l); I.loot = l; A.tone(1200, .06, 'sine', .07); A.tone(1700, .08, 'sine', .06, .06); I.mad.visible = true; }
  if (I.loot) I.loot.rotation.z = Math.sin(t * 3) * .15;
  if (k > 1.25 && !f.wh) { f.wh = 1; I.mad.visible = false; const l = I.loot; if (l) { const p = l.getWorldPosition(V3()); l.parent.remove(l); l.rotation.set(0, 0, 0); l.position.copy(p).add(V3(0, -.6, 0)); scene.add(l); I.bal = { g: l, v: V3(1.2, 3.2, -6) }; I.loot = null; }
    A.noise(.9, 'bandpass', 700, .6, .16, 0, 2200); for (let q = 0; q < 26; q++) FX.emit(V3(pl.x + rnd(-3, 3), rnd(.5, 3), pl.z + rnd(-1, 2)), V3(rnd(3, 6), rnd(-.5, 1), rnd(-6, -2)), [1.6, 1.6, 1.7], .05, .6, 0, .5);
    $('icapT').textContent = `💨 ${CHARS[S.char].n} ${T(CHARS[S.char].fem ? 'איבדה את הבלון ברוח – רוצו אחריו!' : 'איבד את הבלון ברוח – רוצו אחריו!', 'lost the balloon to the wind – chase it!')}`; $('icap').hidden = false; A.voice('aww', 1.2); }
  if (I.bal) stepBalloon(dt, t);
  if (k > 1.4 && !f.hop) { f.hop = 1; const h = emo('😮', .5); h.position.set(0, 1.85, 0); pg.add(h); f.hEmo = h; A.tone(500, .12, 'triangle', .06, 0, 900); }
  if (f.hEmo && k > 2.1) { pg.remove(f.hEmo); f.hEmo = null; }
  if (k >= IEND) { if (f.hEmo) { pg.remove(f.hEmo); f.hEmo = null; } I.chase = 0; beginRun(); } }
// the runaway balloon floats ahead of you down the street – keep chasing it!
function stepBalloon(dt, t) { const B = intro && intro.bal; if (!B) return; const g = B.g; const run = state === 'run';
  const tgt = run ? V3(Math.sin(t * .7) * 1.6, 6.2 + Math.sin(t * 1.3) * .5 + Math.max(0, runT - 18) * 1.4, pl.z - 26 - Math.min(14, runT * .6)) : null;
  if (tgt) B.v.lerp(tgt.sub(g.position).multiplyScalar(1.6), Math.min(1, dt * 2)); else B.v.y = Math.min(B.v.y + dt * 2, 4);
  g.position.addScaledVector(B.v, dt); g.rotation.z = Math.sin(t * 2) * .25; if (g.position.y > 40) { scene.remove(g); intro.bal = null; } }
function stepChase(t, dt) { const I = intro; if (!I) return; I.chase += dt; stepBalloon(dt, t); if (!IG) return; const v = I.vend;
  v.arms[0].rotation.x = -2.6 + Math.sin(t * 9) * .5; v.g.rotation.y = lerp(v.g.rotation.y, Math.PI, Math.min(1, dt * 4)); v.update(t, dt);
  if (pl.z < -90) { scene.remove(IG); IG = null; } }

/* ================= INPUT ================= */
const keys = {}; let tq = null;
addEventListener('keydown', e => { if (state === 'intro') { introT = Math.max(introT, IEND - .35); return; } if (state !== 'run') return; if (['ArrowLeft', 'KeyA'].includes(e.code)) act('l'); if (['ArrowRight', 'KeyD'].includes(e.code)) act('r'); if (['ArrowUp', 'KeyW', 'Space'].includes(e.code)) { act('u'); e.preventDefault(); } if (['ArrowDown', 'KeyS'].includes(e.code)) act('d'); if (e.code === 'Escape') pause(); });
const stage = $('stage');
addEventListener('pointerdown', e => { if (state === 'intro' && !e.target.closest('button')) { introT = Math.max(introT, IEND - .35); return; } if (state !== 'run' || e.target.closest('button')) return; A.ac(); tq = { x: e.clientX, y: e.clientY, done: false }; });
addEventListener('pointermove', e => { if (!tq || tq.done) return; const dx = e.clientX - tq.x, dy = e.clientY - tq.y; if (Math.hypot(dx, dy) > 28) { tq.done = true; if (Math.abs(dx) > Math.abs(dy)) act(dx > 0 ? 'r' : 'l'); else act(dy < 0 ? 'u' : 'd'); } });
addEventListener('pointerup', e => { if (tq && !tq.done && state === 'run') act('u'); tq = null; });
function act(k) { if (pl.dead) return; if (k === 'l' || k === 'r') { const nl = clamp(pl.lane + (k === 'l' ? -1 : 1), 0, 2); if (nl !== pl.lane) { pl.prevLane = pl.lane; pl.lane = nl; pl.lastLaneT = 0; A.noise(.12, 'bandpass', 2400, 1, .04, 0, 900); } }
  else if (k === 'u') { if (pl.pw.fly > 0) return; if (!pl.air) { pl.vy = pl.jumpV = pl.pw.jet > 0 ? 12.5 : 11.5; pl.jumpFlip = pl.pw.jet > 0 && Math.random() < .35; pl.air = true; pl.slide = 0; A.tone(400, .14, 'triangle', .07, 0, 820); } }
  else if (k === 'd') { if (pl.pw.fly > 0) return; if (pl.air) { pl.vy = Math.min(pl.vy, -16); pl.jumpFlip = false; } pl.slide = .75; A.noise(.3, 'lowpass', 900, 1, .08); } }


/* ================= ZONE LIGHTING ================= */
let curZone = -1; const _ca = C('#000'), _cb = C('#000');
const lerpC = (a, b, m) => _ca.set(a).lerp(_cb.set(b), m);
function zoneTick(dt) { const d = Math.max(0, -pl.z), zi = Math.floor(d / ZL), f = d / ZL - zi, A0 = ZONES[zi % 3], B0 = ZONES[(zi + 1) % 3], m = clamp((f - .9) / .1, 0, 1);
  skyM.uniforms.a.value.copy(lerpC(A0.skyA, B0.skyA, m)); skyM.uniforms.b.value.copy(lerpC(A0.skyB, B0.skyB, m)); const fc = lerpC(A0.fog, B0.fog, m); scene.fog.color.copy(fc); renderer.setClearColor(fc);
  sun.color.copy(lerpC(A0.sun, B0.sun, m)); sun.intensity = lerp(A0.sunI, B0.sunI, m); hemi.color.copy(lerpC(A0.hemi, B0.hemi, m)); hemi.groundColor.copy(lerpC(A0.hemiG, B0.hemiG, m));
  const on = state === 'run' || state === 'over' || state === 'pause'; CURV.value = on ? Math.sin(d / 150) * .0026 + Math.sin(d / 61) * .0009 : 0; BEND.value = on ? .0006 + Math.sin(d / 190 + 1) * .0011 : .0012;
  if (state === 'run' && zi !== curZone) { if (curZone >= 0) toast(ZONES[zi % 3].n, 1500); curZone = zi; } }

/* ================= GAME ================= */
let runSeed = 1; let state = 'title', mult = 1, camZ = 0, shake = 0, runT = 0;
function groundAt(x, z, lane) { return 0; let gnd = 0; for (const ch of chunks) for (const o of ch.obs) if (o.k === 'train' && o.lane === lane && z < o.z1 && z > o.z0) { const tz = o.rampZ; if (tz != null && z > tz) { const k = (o.z1 - z) / RAMP_L; gnd = Math.max(gnd, clamp(1 - k, 0, 1) * TRAIN_H); } else if (z <= (o.rampZ ?? o.z1)) gnd = Math.max(gnd, TRAIN_H); } return gnd; }
function reset() { for (const ch of chunks) dropChunk(ch); chunks.length = 0; nextZ = 0; mvBlock.forEach(b => { b[0] = b[1] = 0; }); curZone = -1; A.loopOff('jet'); Object.assign(pl, { z: 0, lane: 1, x: 0, y: 0, vy: 0, slide: 0, air: false, sp: 17.5, dist: 0, coins: 0, dead: false, stumble: 0, pw: {}, ground: 0, prevLane: 1, jumpFlip: false, wasFly: false, inv: 0 }); mult = 1 + Math.floor((S.runs || 0) / 10) * 0; while (nextZ > -CH * 4) { buildChunk(nextZ, 0); nextZ -= CH; } mkHero(); dog.visible = false; camZ = 4; clearIntro(); crowdInit(); }
function start(skip) { A.ac(); runSeed = Math.floor(Math.random() * 1e6); reset(); $('title').hidden = true; $('endSheet').hidden = true; $('pows').innerHTML = ''; updHud(); A.stopMusic();
  if (skip === true) { beginRun(); return; } buildIntro(); introT = 0; state = 'intro'; $('hud').hidden = true; $('iskip').textContent = T('הקישו כדי לדלג ⏩', 'Tap to skip ⏩'); $('iskip').hidden = false; }
function updHud() { $('scoreTxt').textContent = Math.floor(pl.dist * mult + pl.coins * 10); $('coinTxt').textContent = pl.coins; $('multTxt').textContent = 'x' + mult; }
function crash(why) { if (pl.inv > 0 || window.__god) return false; if (pl.pw.shield > 0) { pl.pw.shield = 0; pl.inv = 1.2; FX.burst(V3(pl.x, 1, pl.z), 30, [[.5, 1.6, 2.6], [1.6, 2.2, 2.6]], 5, .14, .6, 2); A.tone(900, .15, 'square', .05, 0, 300); toast(T('הבועה הצילה אתכם! 🫧', 'The bubble saved you! 🫧'), 1100); return false; }
  pl.dead = true; state = 'over'; A.loopOff('jet'); A.stopMusic(); A.noise(.5, 'lowpass', 500, 1, .45); A.tone(120, .4, 'sawtooth', .07, 0, 50); A.voice('aww', 1.1); shake = .6; try { navigator.vibrate && navigator.vibrate(150); } catch (e) { }
  dog.visible = true; dog.position.set(pl.x + (pl.lane < 2 ? 1.25 : -1.25), 0, pl.z + 4);
  const score = Math.floor(pl.dist * mult + pl.coins * 10); const nb = score > S.best; if (nb) S.best = score; S.coins += pl.coins * (pl.x2 ? 1 : 1); S.runs = (S.runs || 0) + 1; S.save();
  const rs = runSeed; setTimeout(() => { if (state !== 'over' || rs !== runSeed) return; $('eT').textContent = nb ? T('שיא חדש! 🏆', 'New record! 🏆') : T('אוי! נתקלתם 😵', 'Oops! You crashed 😵'); $('eP').innerHTML = T(`ניקוד: <b>${score}</b> · שיא: ${S.best}<br>🪙 +${pl.coins} (יש לכם ${S.coins})`, `Score: <b>${score}</b> · Best: ${S.best}<br>🪙 +${pl.coins} (you have ${S.coins})`); BRD.offer($('endSheet').querySelector('.card'), score); $('endSheet').hidden = false; if (nb) A.voice('yay', 1.2); }, 1200); return true; }
function step(dt) { if (state !== 'run') return; runT += dt; const d = Math.min(1, pl.dist / 3000); pl.sp = 17.5 + 20 * (1 - Math.exp(-pl.dist / 1300)); const v = pl.sp * dt; pl.z -= v; pl.dist += v; pl.inv = Math.max(0, (pl.inv || 0) - dt); for (const k in pl.pw) pl.pw[k] = Math.max(0, pl.pw[k] - dt);
  for (const ch of chunks) for (const o of ch.movers) { const dz = o.v * dt; o.z0 += dz; o.z1 += dz; o.g.position.z += dz; if (!o.horn && o.z1 > pl.z - 55 && o.z1 < pl.z) { o.horn = 1; A.tone(185, .55, 'sawtooth', .05); A.tone(233, .55, 'sawtooth', .04); } }
  while (nextZ > pl.z - CH * 3.5) { buildChunk(nextZ, Math.min(1, pl.dist / 2500)); nextZ -= CH; } while (chunks.length && chunks[0].z0 - CH > pl.z + 20) dropChunk(chunks.shift());
  const tx = LANES[pl.lane]; const ox = pl.x; pl.x = lerp(pl.x, tx, Math.min(1, dt * 14)); pl.lastLaneT += dt;
  const flying = pl.pw.fly > 0; if (pl.wasFly && !flying) { pl.inv = Math.max(pl.inv, 1.3); A.loopOff('jet'); const busy = ln => chunks.some(ch => ch.obs.some(o => o.k === 'train' && o.lane === ln && pl.z - 22 < o.z1 + 2 && pl.z > o.z0 - 2)); if (busy(pl.lane)) { const fr = [1, 0, 2].find(l => !busy(l)); if (fr != null) { pl.prevLane = pl.lane; pl.lane = fr; } } } pl.wasFly = flying;
  const gnd = groundAt(pl.x, pl.z, pl.lane); if (flying) { pl.y = lerp(pl.y, FLY_Y, Math.min(1, dt * 2.5)); pl.vy = 0; pl.air = true; pl.slide = 0; } else { pl.vy -= G * (pl.gMul || (pl.pw.jet > 0 && pl.vy < 6 ? .42 : 1)) * dt; pl.y += pl.vy * dt; } if (flying) { } else if (pl.y <= gnd) { if (pl.air && pl.vy < -6) { FX.burst(V3(pl.x, gnd + .1, pl.z), 8, [[.8, .8, .8]], 2, .1, .4, 4); hero.land = Math.min(1, -pl.vy / 22); if (pl.vy < -17) DCL.hd = .5; } pl.y = gnd; pl.vy = 0; pl.air = false; pl.jumpFlip = false; pl.gMul = 0; } else if (pl.y > gnd + .05 && !pl.air) { if (gnd < pl.y - .4) pl.air = true; else pl.y = gnd; }
  pl.slide = Math.max(0, pl.slide - dt);
  // bouncy awnings: run onto one and get flung high over the stall row
  if (!flying && pl.y < .8) for (const ch of chunks) for (const o of ch.obs) if (o.pad != null && !o.used && o.lane === pl.lane && pl.z < o.pad && pl.z > o.pad - 2.4 && Math.abs(LANES[o.lane] - pl.x) < .9) { o.used = 1; const tt = o.padLen / Math.max(14, pl.sp), gg = 8 * BOUNCE_H / (tt * tt); pl.gMul = gg / G; pl.vy = pl.jumpV = Math.sqrt(2 * gg * BOUNCE_H); pl.air = true; pl.slide = 0; pl.jumpFlip = true; pl.inv = Math.max(pl.inv, .2); A.tone(240, .25, 'sine', .08, 0, 900); A.noise(.2, 'bandpass', 600, 1, .08); FX.burst(V3(pl.x, .6, pl.z), 14, [[2.6, 1, 1.2], [2.6, 2.4, 1]], 4, .12, .5, 4); try { navigator.vibrate && navigator.vibrate(15); } catch (e) { } }
  // collisions
  const h = pl.slide > 0 ? .7 : 1.6; for (const ch of chunks) { if (!flying) for (const o of ch.obs) { if (pl.z > o.z1 + .5 || pl.z < o.z0 - .5) continue; const ox2 = LANES[o.lane]; if (Math.abs(ox2 - pl.x) > 1.25) continue; if (pl.z > o.z1 || pl.z < o.z0) continue; let hit = false;
      if (o.k === 'bar') hit = pl.y + h > o.low && pl.y < o.low + .5;
      else if (o.k === 'train') hit = pl.y < TRAIN_H + .2;
      else hit = pl.y < o.top - .15;
      if (hit && !(pl.inv > 0)) { if (Math.abs(ox2 - pl.x) > .55 && pl.lastLaneT < .35 && o.lane === pl.lane) { pl.lane = pl.prevLane; pl.stumble = 1.2; shake = .25; A.noise(.2, 'lowpass', 700, 1, .25); dog.visible = true; dog.position.set(pl.x, 0, pl.z + 7); if (pl.stumbleT > 0) { if (crash()) return; } pl.stumbleT = 6; pl.inv = .4; } else { pl.why = o.k + ' y' + pl.y.toFixed(2) + ' sl' + pl.slide.toFixed(2) + ' dz' + (pl.z - o.z1).toFixed(2); if (crash()) return; } } }
    for (const c of ch.coins) { if (c.got) continue; const near = pl.pw.mag > 0 && Math.abs(c.z - pl.z) < 9; if (near) { c.m.position.x = lerp(c.m.position.x, pl.x, dt * 8); c.m.position.y = lerp(c.m.position.y, pl.y + 1, dt * 8); c.m.position.z = lerp(c.m.position.z, pl.z - ch.z0, dt * 8); }
      const wx = c.m.position.x, wz = ch.z0 + c.m.position.z, wy = c.m.position.y; if (Math.abs(wz - pl.z) < .9 && Math.abs(wx - pl.x) < 1 && Math.abs(wy - (pl.y + .8)) < 1.4) { c.got = 1; c.m.visible = false; pl.coins += pl.pw.x2 > 0 ? 2 : 1; A.tone(1320 + (pl.coins % 5) * 80, .06, 'square', .035); A.tone(1980, .08, 'sine', .04, .04); FX.burst(V3(wx, wy, wz), 5, [[2.6, 2.2, .6]], 2, .07, .3, 3); } }
    for (const p of ch.pows) { if (p.got) continue; if (Math.abs(p.z - pl.z) < 1 && Math.abs(LANES[p.lane] - pl.x) < 1 && pl.y < 2.5) { p.got = 1; p.m.visible = false; pl.pw[p.k] = upDur(p.k); if (p.k === 'fly') skyCoins(); A.tone(660, .1, 'triangle', .07); A.tone(990, .15, 'triangle', .07, .08); A.tone(1320, .2, 'triangle', .06, .16); toast({ mag: T('🧲 מגנט מטבעות!', '🧲 Coin magnet!'), jet: T('🎈 בלונים – קפיצות מרחפות!', '🎈 Balloons – floaty jumps!'), x2: T('💰 מטבעות כפולים!', '💰 Double coins!'), shield: T('🫧 בועת מגן!', '🫧 Shield bubble!'), fly: T('🏮 פנס שמיים! מרחפים מעל השוק!', '🏮 Sky lantern! Float over the market!') }[p.k], 1200); } } }
  pl.stumbleT = Math.max(0, (pl.stumbleT || 0) - dt); if (pl.stumbleT <= 0) dog.visible = false;
  if (Math.floor(pl.dist / 500) + 1 > mult && mult < 9) { mult = Math.floor(pl.dist / 500) + 1; toast('✖️' + mult + ' ' + T('מכפיל ניקוד!', 'score multiplier!'), 1000); A.tone(880, .2, 'square', .04); }
  updHud(); const pw = Object.entries(pl.pw).filter(([k, v]) => v > 0); $('pows').innerHTML = pw.map(([k, v]) => `<span><i style="width:${v / upDur(k) * 100}%"></i>${PICON[k]}</span>`).join(''); }
function pose(t, dt) { if (!P) return; if (state === 'intro') { stepIntro(t, dt); driveMix(); blob.position.set(pg.position.x, .02, pg.position.z); return; } if (intro && state === 'run') stepChase(t, dt);
  pg.position.set(pl.x, pl.y, pl.z); pg.userData.bub.visible = pl.pw.shield > 0; const s = Math.min(1, dt * 14);
  tiltG.position.set(0, 0, 0); tiltG.rotation.x = lerp(tiltG.rotation.x, 0, s); pg.rotation.z = lerp(pg.rotation.z, (LANES[pl.lane] - pl.x) * -.1, s);
  if (state === 'title') pg.rotation.y = Math.PI + .55 + Math.sin(t * .6) * .3; else pg.rotation.y = lerp(pg.rotation.y, (LANES[pl.lane] - pl.x) * -.25, s);
  animHero(t, dt); const gnd = state === 'run' || state === 'over' ? groundAt(pl.x, pl.z, pl.lane) : 0; blob.position.set(pl.x, gnd + .03, pl.z); const hh = clamp((pl.y - gnd) * .18, 0, .85); blob.scale.setScalar(1 - hh * .6); blob.material.opacity = 1 - hh;
  if (dog.visible) { dog.position.x = lerp(dog.position.x, pl.x + (state === 'over' ? 0 : pl.lane < 2 ? .8 : -.8), dt * 4); dog.position.z = lerp(dog.position.z, pl.z + (state === 'over' ? 1.2 : 3.2), dt * 2.5); dog.userData.flap(t, state === 'over'); dog.position.y = 0; } }
function skyCoins() { let ln = pl.lane; A.loopOn('jet', 'bandpass', 420, .7, .06); for (let d = 34; d < FLY_DUR * pl.sp * .95; d += 2.4) { if ((d / 2.4 | 0) % 11 === 0 && d > 20) ln = clamp(ln + (Math.random() < .5 ? -1 : 1), 0, 2); addCoinW(ln, pl.z - d, FLY_Y + .9); } }
function pause() { if (state !== 'run') return; state = 'pause'; $('pauseSheet').hidden = false; }
function showTitle() { state = 'title'; A.stopMusic(); reset(); $('title').hidden = false; $('hud').hidden = true; $('endSheet').hidden = $('pauseSheet').hidden = $('shopSheet').hidden = true; $('tBest').textContent = S.best; $('tCoins').textContent = S.coins; }
function renderShop() { $('chars').innerHTML = CHARS.map((c, i) => { const own = S.owned.includes(i); return `<button class="ci${S.char === i ? ' on' : ''}" data-c="${i}"><span class="dot" style="background:${c.col}"></span><b>${c.n}</b><small>${own ? (S.char === i ? T('נבחר ✔', 'Selected ✔') : T('בחרו', 'Select')) : '🪙 ' + c.price}</small></button>`; }).join('');
  $('ups').innerHTML = UPS.map(([k, ic, n]) => `<button class="ui" data-u="${k}"><b>${ic} ${n}</b><small>${T('רמה', 'Lvl')} ${S.up[k] || 0}/5 · ${upDur(k)}${T('ש׳', 's')}</small><span>${(S.up[k] || 0) >= 5 ? 'MAX' : '🪙 ' + upCost(k)}</span></button>`).join(''); $('shopCoins').textContent = S.coins; }
$('chars').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; const i = +b.dataset.c, c = CHARS[i]; if (!S.owned.includes(i)) { if (S.coins < c.price) { toast(T('צריך עוד מטבעות 🪙', 'Need more coins 🪙')); A.tone(200, .1, 'sine', .05); return; } S.coins -= c.price; S.owned.push(i); A.voice('yay', 1.3); } S.char = i; S.save(); renderShop(); mkHero(); $('tCoins').textContent = S.coins; };
$('ups').onclick = e => { const b = e.target.closest('[data-u]'); if (!b) return; const k = b.dataset.u; if ((S.up[k] || 0) >= 5) return; const cst = upCost(k); if (S.coins < cst) { toast(T('צריך עוד מטבעות 🪙', 'Need more coins 🪙')); return; } S.coins -= cst; S.up[k] = (S.up[k] || 0) + 1; S.save(); A.tone(880, .1, 'triangle', .06); A.tone(1320, .14, 'triangle', .06, .08); renderShop(); $('tCoins').textContent = S.coins; };
$('goBtn').onclick = () => start(); $('shopBtn').onclick = () => { A.ac(); renderShop(); $('shopSheet').hidden = false; }; $('shopClose').onclick = () => $('shopSheet').hidden = true;
const BRD = makeBoard({ S, A, minScore: 100, rivals: [['DashKing', '👑', 64200], ['נועה', '⚡', 43800], ['Zoomer', '🛹', 31500], ['איתי', '🐶', 22400], ['Luna', '🌙', 16300], ['RoofRunner', '🏙️', 11900], ['מאיה', '🌸', 8700], ['Turbo', '🚀', 6200], ['עומר', '🎧', 4400], ['Pixel', '👾', 3000], ['טל', '🍩', 1900], ['Kiki', '🐱', 1100], ['יונתן', '⚽', 500]] }); BRD.chip($('lbBtn'));
$('eAgain').onclick = () => { BRD.auto(); start(); }; $('eMenu').onclick = () => { BRD.auto(); showTitle(); }; $('pauseBtn').onclick = () => pause(); $('pGo').onclick = () => { $('pauseSheet').hidden = true; state = 'run'; }; $('pMenu').onclick = () => showTitle();
$('pauseBtn').innerHTML = ICO.pause('#ffffff'); $('homeT').innerHTML = ICO.home('#ffffff'); soundButton('sndBtn', S, A, '#1c2240'); qualityButton('qBtn', S); hubButtons(['homeT'], A);
$('goBtn').textContent = T('לרוץ! 🏃', 'RUN! 🏃'); $('shopBtn').textContent = T('🛍️ חנות ודמויות', '🛍️ Shop & characters'); $('shopT').textContent = T('חנות', 'Shop'); $('charsT').textContent = T('דמויות', 'Characters'); $('upsT').textContent = T('שדרוגים', 'Upgrades'); $('shopClose').textContent = T('סגירה', 'Close'); $('eAgain').textContent = T('שוב! 🏃', 'Again! 🏃'); $('eMenu').textContent = T('תפריט', 'Menu'); $('pT').textContent = T('הפסקה', 'Paused'); $('pGo').textContent = T('המשך ▶', 'Resume ▶'); $('pMenu').textContent = T('תפריט', 'Menu'); $('bestL').textContent = T('שיא', 'Best');
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
let last = performance.now();
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.04, (now - last) / 1000) * (window.__fast || 1); last = now; const t = now / 1000; A.tick(); step(dt); pose(t, dt); crowdTick(t, dt);
  for (const ch of chunks) { for (const p of ch.pows) if (!p.got) p.m.position.y = 1.3 + Math.sin(t * 3) * .15; } coinTick(dt); zoneTick(dt);
  shake = Math.max(0, shake - dt * 2); const camTX = pl.x * .7; if (state === 'title') { camera.position.set(pl.x + 2.6, 2.3, pl.z + 4.2); camera.lookAt(pl.x - .3, 1.3, pl.z - 3); } else if (state === 'intro') { const m = clamp((introT - 1.8) / (IEND - 1.8), 0, 1), q = m * m * (3 - 2 * m); camera.fov = 58; camera.updateProjectionMatrix(); camera.position.set(lerp(pl.x + 2.5, pl.x * .7, q), lerp(2.0, 3.4, q), lerp(pl.z + 3.9, pl.z + 6.2, q)); camera.lookAt(lerp(-.85, 0, q), lerp(1.05, 1.2, q), lerp(pl.z + .1, pl.z - 6, q)); } else { camera.fov = lerp(camera.fov, 64 + (pl.sp - 17.5) * .55 + (pl.pw && pl.pw.jet > 0 ? 8 : 0), Math.min(1, dt * 3)); camera.updateProjectionMatrix(); camZ = pl.z + 6.2; camera.position.set(lerp(camera.position.x, camTX, Math.min(1, dt * 6)) + (Math.random() - .5) * shake, lerp(camera.position.y, 3.4 + pl.y * (pl.pw.fly > 0 ? .92 : .6), Math.min(1, dt * 5)), camZ); camera.lookAt(camTX * .6, 1.2 + pl.y * (pl.pw.fly > 0 ? .85 : .5), pl.z - 6); const fov = 64 + (pl.sp - 12) * .45; if (Math.abs(camera.fov - fov) > .2) { camera.fov = fov; camera.updateProjectionMatrix(); } }
  sun.position.set(pl.x + 6, 14, pl.z + 6); sun.target.position.set(pl.x, 0, pl.z - 4); sky.position.copy(camera.position); clouds.position.set(camera.position.x, 0, camera.position.z); clouds.children.forEach(c => { c.position.x += c.userData.v * dt; if (c.position.x > 190) c.position.x = -190; }); FX.update(dt); E.render(); }
setTimeout(() => { E.resize(); showTitle(); $('loading').hidden = true; requestAnimationFrame(loop); window.__dashOK = true; }, 30);
window.__da = { info() { renderer.info.autoReset = false; renderer.info.reset(); renderer.render(scene, camera); const r = [renderer.info.render.calls, renderer.info.render.triangles]; renderer.info.autoReset = true; return r; }, power(k) { pl.pw[k] = upDur(k); if (k === 'fly') skyCoins(); }, get chunksN() { return chunks.length; }, sim(sec, useBot = 1) { for (let t = 0; t < sec && state === 'run'; t += 1 / 60) { if (useBot) this.bot(); step(1 / 60); } return [state, Math.round(pl.dist), pl.coins, pl.why]; }, bot() { if (state !== 'run') return; for (const ch of chunks) for (const o of ch.obs) { if (o.lane !== pl.lane) continue; const dz = pl.z - o.z1; if (dz < 0 || dz > (o.k === 'train' ? (o.mover ? 9 + o.v * .6 : 9) : 4.5) * (pl.sp + (o.v || 0)) / 12) continue; if (o.k === 'train' && (o.pad == null || o.mover) && pl.y < TRAIN_H - .3) { const free = [0, 1, 2].filter(l => Math.abs(l - pl.lane) === 1 && !chunks.some(c2 => c2.obs.some(q => q.lane === l && q.z1 > pl.z - 30 && q.z0 < pl.z + 2 && (q.k === 'train' && (q.pad == null || q.mover) || q.k === 'block')))); if (free.length) act(free[0] < pl.lane ? 'l' : 'r'); } else if (o.k === 'bar') act('d'); else if (o.k !== 'train') act('u'); } }, start, get pl() { return pl; }, get state() { return state; }, act, get chunks() { return chunks; }, showTitle, get introT() { return introT; }, set introT(v) { introT = v; }, get intro() { return intro; } };
window.__md = { pl, act, start, beginRun, get state() { return state; }, DCL, camera };
