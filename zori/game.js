/* ZORI – Jungle Swing · original 3D vine-swinging platformer for Offline Arcade */
import * as THREE from 'three';
import { EffectComposer, RenderPass, UnrealBloomPass, OutputPass, ShaderPass, FXAAShader } from '../lib/postfx.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { loadMix, MixRig } from '../lib/mixchar.js';
import { makeMusic2 } from '../lib/music2.js';
import { ZORI as ZORI_TH } from '../lib/music-themes.js';
import { loadClips, clipLayer, clipU, CLIPS } from '../lib/mixclips.js';
loadClips(); loadClips('lib/anim/zori.json'); loadClips('lib/anim/gest.json'); loadClips('zori/moves.json');
const ZCL = { t: 0, w: 0, last: 0, id: null, d: 0 };
function gest(k, d) { if (CLIPS[k] && !(ZCL.gT > 0)) { ZCL.gk = k; ZCL.gT = ZCL.g0 = d; } }
function zoriPre(m) { const now = performance.now() / 1000, dt = Math.min(.05, now - (ZCL.last || now)); ZCL.last = now; ZCL.t += dt;
  if (state === 'title' || state === 'done') { let id = state === 'done' ? (ZCL.cel || (ZCL.cel = ['cheer', 'hiphop', 'cheer', 'rumba', 'g_happy'][Math.floor(Math.random() * (CLIPS.g_happy ? 5 : 4))])) : ['dance2', 'wave', 'hiphop', 'g_cocky', 'dance1', 'rumba'][ZCL.d % 6]; if (id !== ZCL.id) ZCL.t = 0; ZCL.id = id; if (state === 'title' && (ZCL.t > (id === 'wave' || id === 'g_cocky' ? 3 : 8) || !CLIPS[id])) ZCL.d++; ZCL.w += (1 - ZCL.w) * Math.min(1, dt * 5); clipLayer(m, id, clipU(id, ZCL.t), ZCL.w); return; }
  if (state !== 'play') return; ZCL.id = null; ZCL.cel = null; const UP = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'], ARMS = UP.slice(5);
  // landing detection
  if (P.ground && !ZCL.g && !P.vine && !P.zip) { const hs = Math.hypot(P.vel.x, P.vel.z); if (ZCL.vy < -15 && CLIPS.z_hard) { if (hs > RUN * .55) ZCL.rollT = .8; else ZCL.hardT = .7; } else if (ZCL.vy < -7) ZCL.landT = .42; if ((ZCL.airT || 0) > 1.3 && !P.dead && ZCL.vy > -15) gest('g_sigh', 1.6); } ZCL.rollT = P.ground ? Math.max(0, (ZCL.rollT || 0) - dt) : 0; ZCL.hardT = P.ground ? Math.max(0, (ZCL.hardT || 0) - dt) : 0; ZCL.g = P.ground && !P.vine && !P.zip; ZCL.vy = P.vel.y; ZCL.landT = Math.max(0, (ZCL.landT || 0) - dt);
  ZCL.airT = ZCL.g || P.vine || P.zip ? 0 : (ZCL.airT || 0) + dt; ZCL.hangT = P.vine || P.zip ? (ZCL.hangT || 0) + dt : 0;
  const sp = Math.hypot(P.vel.x, P.vel.z);
  if (P.vine || P.zip) clipLayer(m, 'hang', clipU('hang', ZCL.hangT), Math.min(1, ZCL.hangT * 6), { rel: 1, only: ARMS });
  else if (!P.ground && !P.dead) { if (P.vel.y > 0 && ZCL.airT < .7) clipLayer(m, 'jump', Math.min(1, .46 + ZCL.airT * .9), .85); else clipLayer(m, 'fallidle', clipU('fallidle', ZCL.airT), Math.min(.85, Math.max(0, ZCL.airT - .25) * 3)); }
  else if (ZCL.rollT > 0) clipLayer(m, 'z_roll', Math.min(1, (.8 - ZCL.rollT) / .8 * 1.05), Math.min(1, ZCL.rollT * 5), { hips: 1 });
  else if (ZCL.hardT > 0) clipLayer(m, 'z_hard', Math.min(1, (.7 - ZCL.hardT) / .7 * .75), Math.min(1, ZCL.hardT * 4), { hips: 1 });
  else if (ZCL.landT > 0 && sp < 3) clipLayer(m, 'land', .34 + (.42 - ZCL.landT) / .42 * .5, Math.min(1, ZCL.landT * 5), { hips: 1 });
  else if (ZRUN.a > .05) clipLayer(m, 'run', ((P.phase / (Math.PI * 2)) % 1 + 1) % 1, Math.min(1, ZRUN.a * 1.2));
  if (P.ground && !P.vine && !P.zip && (ZCL.raP || 0) > .6 && ZRUN.a < .3 && CLIPS.z_stop) ZCL.stopT = .45; ZCL.raP = ZRUN.a; ZCL.stopT = Math.max(0, (ZCL.stopT || 0) - dt); if (ZCL.stopT > 0 && P.ground && !P.vine) clipLayer(m, 'z_stop', .35 + (.45 - ZCL.stopT) / .45 * .6, Math.min(1, ZCL.stopT * 4) * (1 - ZRUN.a), { hips: 1 });
  ZCL.idleT = P.ground && !P.vine && !P.zip && sp < .3 && ZRUN.a < .05 ? (ZCL.idleT || 0) + dt : 0; if (ZCL.idleT > .15 && CLIPS.z_idle && !(ZCL.landT > 0) && !(ZCL.hardT > 0) && !(ZCL.rollT > 0) && !(ZCL.stopT > 0)) clipLayer(m, 'z_idle', clipU('z_idle', ZCL.idleT), Math.min(1, (ZCL.idleT - .15) * 3)); if (ZCL.idleT > 3) clipLayer(m, 'look', clipU('look', ZCL.idleT - 3), Math.min(.9, (ZCL.idleT - 3) * 2), { only: UP });
  ZCL.thrT = Math.max(0, (ZCL.thrT || 0) - dt); if (ZCL.thrT > 0) clipLayer(m, 'throw', .18 + (.55 - ZCL.thrT) / .55 * .4, Math.min(1, ZCL.thrT * 8), { rel: 1, only: UP });
  ZCL.hitT = Math.max(0, (ZCL.hitT || 0) - dt); if (ZCL.hitT > 0) clipLayer(m, 'hit', .1 + (.6 - ZCL.hitT) / .6 * .55, Math.min(1, ZCL.hitT * 6), { rel: 1, only: UP });
  ZCL.gT = Math.max(0, (ZCL.gT || 0) - dt); if (ZCL.gT > 0 && !(ZCL.hitT > 0) && !(ZCL.thrT > 0) && !P.vine && !P.zip) clipLayer(m, ZCL.gk, Math.min(.98, (ZCL.g0 - ZCL.gT) / ZCL.g0), Math.min(1, ZCL.gT * 3, (ZCL.g0 - ZCL.gT) * 4) * (ZRUN.a > .3 ? .55 : 1), { only: UP }); }

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const isTouch = (matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let R = rng(1);
const C = h => new THREE.Color(h);
const HDR = (h, k) => new THREE.Color(h).multiplyScalar(k);

/* ================= save / settings ================= */
const SAVE = { stars: {}, best: {}, unlocked: 1, diff: 'normal', q: isTouch ? 'high' : 'ultra', snd: true };
try { Object.assign(SAVE, JSON.parse(localStorage.getItem('zori-save') || '{}')); } catch (e) { }
const save = () => { try { localStorage.setItem('zori-save', JSON.stringify(SAVE)); } catch (e) { } };
const DIFF = {
  easy: { name: 'קל', lives: 5, hearts: 4, grab: 2.5, assist: 1, enemy: .7, extra: 0, gap: -.4 },
  normal: { name: 'רגיל', lives: 3, hearts: 3, grab: 1.9, assist: .7, enemy: 1, extra: 1, gap: 0 },
  hard: { name: 'קשה', lives: 2, hearts: 2, grab: 1.45, assist: .35, enemy: 1.35, extra: 2, gap: .35 }
};
const D = () => DIFF[SAVE.diff] || DIFF.normal;

/* ================= themes & levels ================= */
const THEMES = {
  sunrise: { name: 'חופת הזריחה', en: 'SUNRISE CANOPY', ic: '🌅', top: '#3f86d8', hor: '#ffd9a0', sun: '#fff1c8', sunI: 3.4, sunDir: [.4, .55, .7], hemiS: '#cfe8ff', hemiG: '#3c5a2a', hemiI: 1.15,
    fog: '#bfe0c8', fogN: 30, fogF: 190, hazard: 'mist', trees: 'broad', leaf: ['#2f8a3e', '#4aa83f', '#6fbf3a', '#2b7a4b'], plat: 'branch', fx: 'butterfly', grad: 'linear-gradient(160deg,#ffcf7a,#3f9a55)' },
  river: { name: 'נהר התנינים', en: 'CROCODILE RIVER', ic: '🐊', top: '#2f7fe0', hor: '#bfe8ff', sun: '#ffffff', sunI: 3.6, sunDir: [-.3, .75, .5], hemiS: '#bfe4ff', hemiG: '#2c5a3a', hemiI: 1.2,
    fog: '#a8d8e0', fogN: 35, fogF: 210, hazard: 'water', water: '#1f7f8a', trees: 'palm', leaf: ['#3b9a3a', '#58b545', '#2f7d3a'], plat: 'raft', fx: 'leaf', grad: 'linear-gradient(160deg,#7fd6ff,#1f7f8a)' },
  falls: { name: 'ערוץ המפלים', en: 'WATERFALL GORGE', ic: '💦', top: '#4f8fb0', hor: '#dff4f0', sun: '#f4fff8', sunI: 2.6, sunDir: [.2, .6, .75], hemiS: '#d0f0ff', hemiG: '#2a4a40', hemiI: 1.25,
    fog: '#cfe9e6', fogN: 18, fogF: 150, hazard: 'water', water: '#2f8f9a', trees: 'cliff', leaf: ['#2f8f5a', '#47a86a', '#1f6f4a'], plat: 'stone', fx: 'mist', extra: 'falls', grad: 'linear-gradient(160deg,#dff4f0,#2f8f9a)' },
  bamboo: { name: 'יער הבמבוק', en: 'BAMBOO SUNSET', ic: '🎋', top: '#5a3f9a', hor: '#ff9a6a', sun: '#ffb070', sunI: 3.2, sunDir: [-.6, .28, .7], hemiS: '#ffc8a8', hemiG: '#4a3a2a', hemiI: 1.05,
    fog: '#e8a080', fogN: 28, fogF: 170, hazard: 'mist', trees: 'bamboo', leaf: ['#7fbf3a', '#9ad04a', '#5fa83a'], plat: 'bamboo', fx: 'leaf', grad: 'linear-gradient(160deg,#ff9a6a,#5a3f9a)' },
  night: { name: 'לילה של גחליליות', en: 'FIREFLY NIGHT', ic: '✨', top: '#050a24', hor: '#1f3a6a', sun: '#9fb8ff', sunI: 1.1, sunDir: [-.4, .6, .6], hemiS: '#4a6ab0', hemiG: '#101a20', hemiI: .7,
    fog: '#0f1f3a', fogN: 22, fogF: 140, hazard: 'mist', trees: 'broad', leaf: ['#1f4a4a', '#245a50', '#183a3f'], plat: 'branch', fx: 'firefly', night: 1, extra: 'shrooms', grad: 'linear-gradient(160deg,#1f3a6a,#050a24)' },
  temple: { name: 'המקדש האבוד', en: 'LOST TEMPLE', ic: '🗿', top: '#6a8fb0', hor: '#ffe2a8', sun: '#ffd890', sunI: 3.2, sunDir: [.5, .45, .7], hemiS: '#ffe8c8', hemiG: '#4a4030', hemiI: 1.1,
    fog: '#e8d0a0', fogN: 26, fogF: 170, hazard: 'mist', trees: 'pillar', leaf: ['#5a8a3a', '#6f9a3f', '#4a7a33'], plat: 'stone', fx: 'dust', extra: 'ruins', grad: 'linear-gradient(160deg,#ffe2a8,#8a7a50)' },
  volcano: { name: 'רכס הלבה', en: 'VOLCANO RIDGE', ic: '🌋', top: '#1a0a12', hor: '#ff5a2a', sun: '#ff8a50', sunI: 2.2, sunDir: [.3, .35, .8], hemiS: '#ff9a7a', hemiG: '#2a0a05', hemiI: .9,
    fog: '#4a1a14', fogN: 20, fogF: 150, hazard: 'lava', trees: 'dead', leaf: ['#3a2a20'], plat: 'basalt', fx: 'ember', grad: 'linear-gradient(160deg,#ff5a2a,#1a0a12)' },
  storm: { name: 'פסגת הסערה', en: 'STORM SUMMIT', ic: '⛈️', top: '#1f2a3a', hor: '#6a7f8f', sun: '#cfe0ff', sunI: 1.6, sunDir: [.2, .7, .6], hemiS: '#8fa0b8', hemiG: '#1a2a20', hemiI: .95,
    fog: '#4a5a66', fogN: 16, fogF: 120, hazard: 'mist', trees: 'broad', leaf: ['#1f5a3a', '#2a6a40', '#174a30'], plat: 'branch', fx: 'rain', extra: 'storm', grad: 'linear-gradient(160deg,#6a7f8f,#1f2a3a)' }
};
/* segment scripts: each level is built from these pieces */
const LEVELS = [
  { th: 'sunrise', seed: 11, sway: .02, segs: ['start', 'ground:10', 'branches:3', 'ground:8', 'vines:2', 'ground:8', 'check', 'branches:4', 'vines:3', 'bounce:1', 'check', 'ground:6', 'branches:4', 'vines:3', 'bounce:1', 'ground:5', 'vines:2', 'ground:6', 'end'],
    tips: [[6, isTouch ? 'הזיזו את הג׳ויסטיק כדי לרוץ' : 'חיצים / WASD – ריצה'], [20, isTouch ? 'לחצו ״קפיצה״ כדי לקפוץ בין הענפים' : 'רווח – קפיצה'], [50, 'קפצו אל הליאנה כדי להיתפס בה!'], [56, 'קפיצה נוספת משחררת – בזמן תנופה קדימה'], [100, 'פטריית קפיצה – שגרו את עצמכם גבוה!']] },
  { th: 'river', seed: 22, sway: .025, segs: ['start', 'ground:8', 'logs:3', 'ground:6', 'vines:3', 'snake:10', 'check', 'logs:4', 'zigzag:4', 'vines:3', 'check', 'logs:3', 'vines:3', 'zigzag:3', 'snake:10', 'ground:6', 'end'],
    tips: [[16, 'הרפסודות זזות – תזמנו את הקפיצה'], [62, 'נחש! קפצו עליו מלמעלה או זרקו אבן'], [100, 'ענפים לסירוגין – קפצו ימינה ושמאלה']] },
  { th: 'falls', seed: 33, sway: .018, segs: ['start', 'ground:8', 'pillars:5', 'vines:4', 'check', 'ground:6', 'zip:34', 'crumble:4', 'vinesX:3', 'check', 'pillars:4', 'vines:3', 'zip:26', 'vinesX:3', 'ground:6', 'end'],
    tips: [[22, 'עמודים בגבהים שונים – קפצו למעלה ולמטה!'], [90, 'אומגה! קפצו אל הכבל כדי לגלוש'], [124, 'הסלעים מתפוררים – אל תתעכבו!']] },
  { th: 'bamboo', seed: 44, sway: .03, segs: ['start', 'ground:8', 'zigzag:5', 'wasp', 'vines:4', 'check', 'bounce:3', 'zip:28', 'snakes:16', 'vinesX:4', 'check', 'zigzag:4', 'vines:4', 'wasp', 'bounce:2', 'vinesX:3', 'ground:6', 'end'],
    tips: [[26, 'צרעות! זרקו עליהן אבנים']] },
  { th: 'night', seed: 55, sway: .02, segs: ['start', 'ground:8', 'bounce:3', 'vinesX:4', 'check', 'pillars:6', 'wasp', 'bounce:2', 'vines:4', 'snakes:14', 'check', 'vines:4', 'pillars:4', 'bounce:2', 'vinesX:4', 'ground:6', 'end'], tips: [[12, 'בחושך – עקבו אחרי הגחליליות ✨']] },
  { th: 'temple', seed: 66, sway: .016, segs: ['start', 'ground:8', 'crumble:5', 'vines:3', 'snakes:14', 'check', 'zip:30', 'gauntlet:5', 'pillars:5', 'vinesX:4', 'check', 'crumble:4', 'vines:4', 'zip:26', 'vinesX:3', 'ground:6', 'end'], tips: [] },
  { th: 'volcano', seed: 77, sway: .022, segs: ['start', 'ground:8', 'crumble:4', 'vinesX:4', 'check', 'bounce:2', 'logs:4', 'wasp', 'pillars:6', 'check', 'gauntlet:5', 'vinesX:5', 'check', 'logs:3', 'vinesX:4', 'crumble:4', 'ground:6', 'end'], tips: [[10, 'לבה! לא ליפול…']] },
  { th: 'storm', seed: 88, sway: .028, segs: ['start', 'ground:8', 'vinesX:5', 'check', 'zip:36', 'crumble:4', 'wasp', 'vinesX:6', 'check', 'bounce:2', 'snakes:12', 'zip:30', 'zigzag:5', 'vines:4', 'check', 'vinesX:4', 'zip:28', 'bounce:2', 'ground:6', 'end'], tips: [[8, 'סערה! הליאנות מתנדנדות חזק']] },
  { th: 'river', nm: 'מעבר הנחשים', ne: 'SNAKE PASS', seed: 99, sway: .03, segs: ['start', 'ground:8', 'snakes:18', 'logs:4', 'check', 'zigzag:6', 'snakes:16', 'vinesX:4', 'check', 'logs:5', 'snakes:14', 'check', 'zigzag:4', 'vinesX:4', 'snakes:12', 'ground:6', 'end'], tips: [[10, 'מלא נחשים! זרקו אבנים או קפצו עליהם']] },
  { th: 'falls', nm: 'קפיצת האמונה', ne: 'LEAP OF FAITH', seed: 111, sway: .02, segs: ['start', 'ground:8', 'pillars:7', 'check', 'vinesX:6', 'zip:40', 'check', 'pillars:6', 'crumble:5', 'vinesX:5', 'check', 'pillars:5', 'vinesX:4', 'zip:30', 'ground:6', 'end'], tips: [[10, 'קפיצות גבוהות ונמוכות – דיוק!']] },
  { th: 'night', nm: 'מערת הצרעות', ne: 'WASP HOLLOW', seed: 122, sway: .024, segs: ['start', 'ground:8', 'gauntlet:6', 'wasp', 'check', 'bounce:3', 'vinesX:5', 'wasp', 'check', 'gauntlet:6', 'zigzag:6', 'check', 'vines:4', 'bounce:2', 'vinesX:4', 'ground:6', 'end'], tips: [[10, 'נחיל צרעות! שמרו אבנים בכיס']] },
  { th: 'volcano', nm: 'לב הר הגעש', ne: 'HEART OF THE VOLCANO', seed: 133, sway: .03, segs: ['start', 'ground:8', 'crumble:5', 'pillars:6', 'check', 'vinesX:6', 'zip:34', 'gauntlet:6', 'check', 'logs:5', 'snakes:14', 'vinesX:6', 'zigzag:6', 'check', 'pillars:4', 'zip:28', 'vinesX:4', 'ground:6', 'end'], tips: [[8, 'האתגר האחרון! רק אלופים יגיעו לסוף 🏆']] }
];

/* ================= renderer ================= */
let Q = SAVE.q;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = Q !== 'low'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('stage').appendChild(renderer.domElement);
const maxAniso = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, .2, 900);
scene.add(camera);
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: renderer.capabilities.isWebGL2 && !isTouch ? 4 : 0 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .45, .55, .92); composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uWarm: { value: 0 }, uFlash: { value: 0 } },
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uWarm; uniform float uFlash; varying vec2 vUv;
  void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; vec2 d=vUv-.5; float r=length(d);
    c=mix(c,c*c*(3.0-2.0*c),.18); float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,1.12);
    c*=1.0-smoothstep(.38,.95,r)*.42; c+=vec3(uFlash); gl_FragColor=vec4(c,1.0); }` });
composer.addPass(grade);
const fxaa = new ShaderPass(FXAAShader); composer.addPass(fxaa);

/* lights */
const hemi = new THREE.HemisphereLight(0xffffff, 0x334422, 1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 140 });
sun.shadow.bias = -.0005; sun.shadow.normalBias = .4; scene.add(sun, sun.target);

/* sky */
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: C('#3f86d8') }, hor: { value: C('#ffd9a0') }, sunC: { value: C('#fff') }, sunDir: { value: new THREE.Vector3(0, .5, .8) }, night: { value: 0 }, time: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform vec3 top,hor,sunC,sunDir; uniform float night,time; varying vec3 vP;
  float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float v=0.0,a=.5; for(int i=0;i<5;i++){ v+=a*n2(p); p*=2.02; a*=.5; } return v; }
  void main(){ vec3 d=normalize(vP); float h=clamp(d.y,0.0,1.0);
    vec3 c=mix(hor,top,pow(smoothstep(-.05,.7,h),.8));
    float s=max(dot(d,normalize(sunDir)),0.0);
    c+=sunC*(pow(s,6.0)*.35+pow(s,64.0)*.6+pow(s,900.0)*(night>.5?3.0:8.0));
    if(d.y>0.0){ vec2 uv=d.xz/(d.y+.15)*1.4+vec2(time*.006,0.0); float n=fbm(uv);
      float cl=smoothstep(.55,.85,n)*smoothstep(0.0,.18,d.y)*(1.0-smoothstep(.55,.95,d.y));
      vec3 cc=mix(hor*1.05,vec3(1.0),.35)*(night>.5?.25:1.0); c=mix(c,cc,cl*.65);
      float st=step(.9975,h21(floor(d.xz/(d.y+.3)*380.0)))*smoothstep(.2,.8,d.y)*night; c+=vec3(st*2.2); }
    gl_FragColor=vec4(c,1.0); }` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), skyMat); sky.frustumCulled = false; scene.add(sky);
function makeEnv() {
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
  es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat));
  const g = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial({ color: C('#2a3a26') })); g.rotation.x = -Math.PI / 2; g.position.y = -3; es.add(g);
  if (scene.environment) scene.environment.dispose();
  scene.environment = pm.fromScene(es, .04, .1, 200).texture; pm.dispose();
}

/* ================= procedural textures ================= */
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
function tex(c, srgb, rx, ry) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.repeat.set(rx || 1, ry || 1); return t; }
const TX = {};
function barkTex() {
  if (TX.bark) return TX.bark; const S = 256, c = cnv(S), g = c.getContext('2d');
  g.fillStyle = '#6b4a30'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { const x = Math.random() * S, w = 2 + Math.random() * 6; g.fillStyle = `rgba(${30 + Math.random() * 30 | 0},${18 + Math.random() * 18 | 0},10,${.25 + Math.random() * .35})`; g.fillRect(x, 0, w, S); }
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(255,230,190,${Math.random() * .07})`; g.fillRect(Math.random() * S, Math.random() * S, 2, 3 + Math.random() * 8); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(25,15,8,.55)'; g.lineWidth = 2; g.beginPath(); const y = Math.random() * S; g.ellipse(Math.random() * S, y, 6 + Math.random() * 6, 3 + Math.random() * 3, 0, 0, 7); g.stroke(); }
  return TX.bark = tex(c, true, 1, 3);
}
function stoneTex() {
  if (TX.stone) return TX.stone; const S = 256, c = cnv(S), g = c.getContext('2d');
  g.fillStyle = '#8f8a7c'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 5000; i++) { const v = Math.random() < .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * .08})`; g.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
  g.strokeStyle = 'rgba(40,36,30,.6)'; g.lineWidth = 3;
  for (let y = 0; y < S; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); for (let x = (y / 64 % 2) * 48; x < S; x += 96) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); } }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(70,110,50,${.15 + Math.random() * .25})`; g.beginPath(); g.arc(Math.random() * S, Math.random() * S, 4 + Math.random() * 12, 0, 7); g.fill(); }
  return TX.stone = tex(c, true);
}
function grassTex() {
  if (TX.grass) return TX.grass; const S = 256, c = cnv(S), g = c.getContext('2d');
  g.fillStyle = '#4a8a2e'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `hsla(${85 + Math.random() * 40},${45 + Math.random() * 25}%,${22 + Math.random() * 26}%,.6)`; g.fillRect(Math.random() * S, Math.random() * S, 2, 4 + Math.random() * 5); }
  return TX.grass = tex(c, true, 2, 2);
}
function bambooTex() {
  if (TX.bam) return TX.bam; const c = cnv(64, 256), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, '#5f8f2a'); gr.addColorStop(.45, '#b5d36a'); gr.addColorStop(1, '#4f7a22');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 64) { g.fillStyle = '#3f6a1a'; g.fillRect(0, y, 64, 5); g.fillStyle = 'rgba(255,255,220,.35)'; g.fillRect(0, y + 5, 64, 2); }
  return TX.bam = tex(c, true, 1, 4);
}
function leafCardTex() {
  if (TX.leaf) return TX.leaf; const c = cnv(128), g = c.getContext('2d');
  g.translate(64, 64);
  for (let i = 0; i < 7; i++) { g.save(); g.rotate(i / 7 * Math.PI * 2 + Math.random() * .3); g.fillStyle = `hsl(${100 + Math.random() * 30},55%,${30 + Math.random() * 15}%)`;
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(14, -30, 0, -60); g.quadraticCurveTo(-14, -30, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,255,200,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -55); g.stroke(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return TX.leaf = t;
}
function glowTex() {
  if (TX.glow) return TX.glow; const c = cnv(64), g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return TX.glow = new THREE.CanvasTexture(c);
}
function noiseTex() {
  if (TX.noise) return TX.noise; const S = 512, c = cnv(S), g = c.getContext('2d');
  g.fillStyle = '#0a0200'; g.fillRect(0, 0, S, S);
  const blob = (x, y, r, col) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } };
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) blob(Math.random() * S, Math.random() * S, 30 + Math.random() * 90, `rgba(${180 + Math.random() * 75 | 0},${50 + Math.random() * 60 | 0},0,.55)`);
  for (let i = 0; i < 40; i++) blob(Math.random() * S, Math.random() * S, 10 + Math.random() * 30, 'rgba(255,210,80,.55)');
  g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(10,2,0,.7)'; g.lineCap = 'round';
  for (let i = 0; i < 26; i++) { let x = Math.random() * S, y = Math.random() * S; g.lineWidth = 6 + Math.random() * 14; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (Math.random() - .5) * 120; y += (Math.random() - .5) * 120; g.lineTo(x, y); } g.stroke(); }
  return TX.noise = tex(c, true, 5, 24);
}
function letterTex(ch) {
  const c = cnv(128), g = c.getContext('2d');
  const gr = g.createRadialGradient(54, 48, 6, 64, 64, 60); gr.addColorStop(0, '#fff6b8'); gr.addColorStop(.6, '#ffc21f'); gr.addColorStop(1, '#b86a00');
  g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff1a0'; g.stroke();
  g.fillStyle = '#6a3500'; g.font = '900 72px system-ui,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ================= helpers ================= */
const tmpO = new THREE.Object3D(), tmpC = new THREE.Color(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3();
function instanced(geo, mat, list, shadow, recv) {
  if (!list.length) return null;
  const m = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((it, i) => { tmpO.position.set(it.x, it.y, it.z); tmpO.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0); const s = it.s || 1; tmpO.scale.set(it.sx || s, it.sy || s, it.sz || s); tmpO.updateMatrix(); m.setMatrixAt(i, tmpO.matrix); if (it.c) m.setColorAt(i, tmpC.set(it.c)); });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.castShadow = !!shadow; m.receiveShadow = !!recv; return m;
}

/* ================= world (rebuilt per level) ================= */
let W = null;
function clearWorld() {
  if (!W) return;
  W.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map && m.map.userData.own) m.map.dispose(); m.dispose(); }); });
  scene.remove(W.group); W = null;
}

function buildLevel(idx) {
  clearWorld();
  const L = LEVELS[idx], T = THEMES[L.th], d = D();
  R = rng(L.seed * 977 + 13);
  W = { idx, L, T, group: new THREE.Group(), plats: [], vines: [], zips: [], fruits: [], letters: [], enemies: [], checks: [], tips: L.tips.map(t => ({ z: t[0], txt: t[1], shown: false })), anim: [], len: 0, hazY: -14 };
  scene.add(W.group);
  const G = W.group, sway = L.sway, amp = 7;
  const xAt = z => Math.sin(z * sway) * amp + Math.sin(z * sway * 2.7 + 1) * 2;
  W.xAt = xAt;
  let z = 0, y = 0;
  const fruitCands = [];
  const P = (o) => { const p = Object.assign({ kind: 'ground', w: 6, d: 6, y: 0, x: 0, z: 0, solid: true }, o); p.x0 = p.x; p.y0 = p.y; W.plats.push(p); return p; };
  const fruitRow = (z0, z1, yy, n) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n, zz = lerp(z0, z1, t); W.fruits.push({ x: xAt(zz), y: yy, z: zz }); } };
  const gapX = d.gap;
  for (const s of L.segs) {
    const [k, a] = s.split(':'), n = +a || 0;
    if (k === 'start') { P({ kind: 'ground', x: xAt(z + 7), z: z + 7, w: 9, d: 14, y }); W.spawn = new THREE.Vector3(xAt(z + 3), y, z + 3); z += 14; }
    else if (k === 'ground') { const len = n; P({ kind: 'ground', x: xAt(z + len / 2), z: z + len / 2, w: 7, d: len, y }); fruitRow(z + 1, z + len - 1, y + 1.2, Math.max(2, len / 3 | 0)); z += len; }
    else if (k === 'check') { P({ kind: 'ground', x: xAt(z + 4), z: z + 4, w: 8, d: 8, y }); W.checks.push({ x: xAt(z + 4) + 2.6, y, z: z + 4, on: false }); z += 8; }
    else if (k === 'branches') {
      for (let i = 0; i < n; i++) { const gap = 2.3 + R() * .9 + gapX; z += gap; const dy = clamp((R() - .5) * 1.4, -.9, .8); const ny = y + dy; const dep = 3 + R() * 1.5;
        fruitCands.push(new THREE.Vector3(xAt(z - gap / 2), Math.max(y, ny) + 2.2, z - gap / 2));
        W.fruits.push({ x: xAt(z - gap / 2), y: Math.max(y, ny) + 2.0, z: z - gap / 2 });
        y = ny; P({ kind: 'branch', x: xAt(z + dep / 2) + (R() - .5) * 1.5, z: z + dep / 2, w: 2.6, d: dep, y }); z += dep; }
    }
    else if (k === 'vines') {
      const startZ = z; z += 3; const top = y;
      for (let i = 0; i < n; i++) { const vz = z + i * 7.2, vx = xAt(vz); const A = new THREE.Vector3(vx, top + 10.5 + (R() - .5), vz);
        W.vines.push({ A, len: 7.4, x: vx, z: vz, ph: R() * 6, cool: 0 });
        fruitCands.push(new THREE.Vector3(vx, top + 4.4, vz + 3.6));
        for (let f = 0; f < 3; f++) W.fruits.push({ x: xAt(vz + 2 + f * 1.4), y: top + 3.4 + Math.sin(f / 2 * Math.PI) * 1.4, z: vz + 2 + f * 1.4 }); }
      z += (n - 1) * 7.2 + 5.5;
      P({ kind: 'ground', x: xAt(z + 3.5), z: z + 3.5, w: 7, d: 7, y }); z += 7;
    }
    else if (k === 'bounce') {
      for (let i = 0; i < n; i++) { z += 2.5; P({ kind: 'bounce', x: xAt(z + 1.8), z: z + 1.8, w: 3.6, d: 3.6, y: y - .6 }); fruitCands.push(new THREE.Vector3(xAt(z + 6), y + 8.5, z + 6));
        for (let f = 0; f < 4; f++) W.fruits.push({ x: xAt(z + 3.5 + f * 1.3), y: y + 4.5 + Math.sin(f / 3 * Math.PI) * 2.5, z: z + 3.5 + f * 1.3 });
        z += 3.6 + 6 + gapX; }
      P({ kind: 'ground', x: xAt(z + 3.5), z: z + 3.5, w: 7, d: 7, y }); z += 7;
    }
    else if (k === 'logs') {
      for (let i = 0; i < n; i++) { z += 2.4 + gapX * .5; const p = P({ kind: T.plat === 'basalt' ? 'basalt' : 'raft', x: xAt(z + 1.75), z: z + 1.75, w: 3.4, d: 3.5, y: y - .3 });
        p.move = { amp: 2.6 + R() * 1.2, spd: (.7 + R() * .5) * (d.enemy * .6 + .4), ph: R() * 6 }; W.fruits.push({ x: p.x, y: y + 1, z: p.z }); z += 3.5; }
      z += 2.4; P({ kind: 'ground', x: xAt(z + 3.5), z: z + 3.5, w: 7, d: 7, y }); z += 7;
    }
    else if (k === 'crumble') {
      for (let i = 0; i < n; i++) { z += 2.2 + gapX * .5; y = y + clamp((R() - .5) * 1.2, -.5, .5); const p = P({ kind: 'crumble', x: xAt(z + 1.9), z: z + 1.9, w: 3, d: 3.8, y }); p.cr = { t: -1, fall: 0 };
        W.fruits.push({ x: p.x, y: y + 1.2, z: p.z }); z += 3.8; }
      z += 2.6; P({ kind: 'ground', x: xAt(z + 3.5), z: z + 3.5, w: 7, d: 7, y }); z += 7;
    }
    else if (k === 'zip') {
      const len = n, drop = len * .18;
      const a = new THREE.Vector3(xAt(z - 1), y + 4.6, z - 1), b = new THREE.Vector3(xAt(z + len), y - drop + 4.6, z + len);
      W.zips.push({ a, b, len: a.distanceTo(b) });
      for (let f = 1; f < 8; f++) { const t = f / 8; W.fruits.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) - 1.1, z: lerp(a.z, b.z, t) }); }
      fruitCands.push(new THREE.Vector3(lerp(a.x, b.x, .5), lerp(a.y, b.y, .5) - 1.0, lerp(a.z, b.z, .5)));
      z += len; y -= drop; P({ kind: 'ground', x: xAt(z + 4), z: z + 4, w: 7, d: 8, y }); z += 8;
    }
    else if (k === 'snake') {
      const len = n; P({ kind: 'ground', x: xAt(z + len / 2), z: z + len / 2, w: 7, d: len, y });
      const cnt = 1 + (d.extra > 1 ? 1 : 0);
      for (let i = 0; i < cnt; i++) W.enemies.push({ type: 'snake', x: xAt(z + len * (.4 + i * .3)), y, z: z + len * (.4 + i * .3), cx: xAt(z + len / 2), range: 2.6, ph: R() * 6, hp: 2, alive: true });
      fruitRow(z + 1, z + len - 1, y + 1.2, 3); z += len;
    }
    else if (k === 'pillars') {
      for (let i = 0; i < n; i++) { const gap = 2.2 + R() * .7 + gapX * .7; z += gap; const dy = i % 2 ? -(.9 + R() * .9) : .7 + R() * .6; const ny = clamp(y + dy, y - 1.8, y + 1.3); y = ny;
        P({ kind: T.plat === 'basalt' ? 'basalt' : 'branch', x: xAt(z + 1) + (R() - .5) * 1.2, z: z + 1, w: 2.1, d: 2, y }); W.fruits.push({ x: xAt(z + 1), y: y + 1.3, z: z + 1 }); z += 2; }
      z += 2.4; P({ kind: 'ground', x: xAt(z + 3.5), z: z + 3.5, w: 7, d: 7, y }); z += 7;
    }
    else if (k === 'zigzag') {
      for (let i = 0; i < n; i++) { const gap = 2.4 + R() * .6 + gapX * .6; z += gap; const side = i % 2 ? -1 : 1; const dep = 2.8;
        P({ kind: 'branch', x: xAt(z + dep / 2) + side * 2.6, z: z + dep / 2, w: 2.3, d: dep, y }); W.fruits.push({ x: xAt(z + dep / 2) + side * 2.6, y: y + 1.3, z: z + dep / 2 }); z += dep; }
      z += 2.4; P({ kind: 'ground', x: xAt(z + 3.5), z: z + 3.5, w: 7, d: 7, y }); z += 7;
    }
    else if (k === 'vinesX') {
      const top = y; z += 3;
      for (let i = 0; i < n; i++) { const sp = 7.3 + R() * .5 + gapX * .4; const vz = z, vx = xAt(vz) + (R() - .5) * 1.2; const hh = top + 10.5 + (R() - .5) * 1.6;
        W.vines.push({ A: new THREE.Vector3(vx, hh, vz), len: 7.4 + (R() - .5) * .5, x: vx, z: vz, ph: R() * 6, cool: 0 });
        for (let f = 0; f < 2; f++) W.fruits.push({ x: xAt(vz + 2.5 + f * 2), y: top + 3.8 + f * .6, z: vz + 2.5 + f * 2 }); fruitCands.push(new THREE.Vector3(vx, top + 4.6, vz + 3.8)); z += sp; }
      z += -1.7; P({ kind: 'ground', x: xAt(z + 3.5), z: z + 3.5, w: 7, d: 7, y }); z += 7;
    }
    else if (k === 'gauntlet') {
      for (let i = 0; i < n; i++) { z += 2.3 + gapX * .5; const p = P({ kind: 'crumble', x: xAt(z + 1.9), z: z + 1.9, w: 3, d: 3.6, y }); p.cr = { t: -1, fall: 0 }; W.fruits.push({ x: p.x, y: y + 1.2, z: p.z });
        if (i % 2 === 1) W.enemies.push({ type: 'wasp', hx: xAt(z + 1.9), hy: y + 3.2, hz: z + 1.9, x: 0, y: 0, z: 0, ph: R() * 6, hp: 1, alive: true }); z += 3.6; }
      z += 2.6; P({ kind: 'ground', x: xAt(z + 3.5), z: z + 3.5, w: 7, d: 7, y }); z += 7;
    }
    else if (k === 'snakes') {
      const len = n; P({ kind: 'ground', x: xAt(z + len / 2), z: z + len / 2, w: 7, d: len, y }); const cnt = Math.max(2, Math.round(len / 7)) + (d.extra > 1 ? 1 : 0);
      for (let i = 0; i < cnt; i++) { const zz = z + len * ((i + .6) / (cnt + .4)); W.enemies.push({ type: 'snake', x: xAt(zz), y, z: zz, cx: xAt(zz), range: 2.4 + R(), ph: R() * 6, hp: 2, alive: true }); }
      fruitRow(z + 1, z + len - 1, y + 1.2, Math.max(3, len / 3 | 0)); z += len;
    }
    else if (k === 'wasp') { for (let i = 0; i < 1 + d.extra; i++) W.enemies.push({ type: 'wasp', hx: xAt(z + 4 + i * 5), hy: y + 3.2, hz: z + 4 + i * 5, x: 0, y: 0, z: 0, ph: R() * 6, hp: 1, alive: true }); }
    else if (k === 'end') { P({ kind: 'ground', x: xAt(z + 8), z: z + 8, w: 11, d: 16, y }); W.end = new THREE.Vector3(xAt(z + 8), y, z + 8); z += 16; }
  }
  W.len = z;
  W.hazY = Math.min(...W.plats.map(p => p.y)) - 13;
  // letters: 4 spread along the level
  fruitCands.sort((a, b) => a.z - b.z);
  const want = 4; for (let i = 0; i < want; i++) { const c = fruitCands[Math.min(fruitCands.length - 1, Math.round((i + .5) / want * fruitCands.length - .5))]; if (c) W.letters.push({ ch: 'ZORI'[i], x: c.x, y: c.y + .6, z: c.z, got: false }); }
  W.fruitTotal = W.fruits.length;
  buildVisuals(); lushDecor(); buildBoss();
}

/* ================= visuals ================= */
/* ---- crocodiles (Crocodile River): low-poly, swim in the river, lunge at anyone who falls in ---- */
let CROCG = null;
function crocGeo() { if (CROCG) return CROCG;
  const g = (geo, f) => { f(geo); return geo.index ? geo.toNonIndexed() : geo; }, M = arr => mergeGeometries(arr.map(a => { a.deleteAttribute('uv'); return a; }));
  const body = [g(new THREE.SphereGeometry(1, 14, 8), x => { x.scale(.78, .36, 1.65); x.translate(0, -.04, 0); }),
    g(new THREE.BoxGeometry(.52, .12, 1.5), x => x.translate(0, -.2, 2.3)), // lower jaw
    g(new THREE.SphereGeometry(.42, 10, 6), x => { x.scale(1, .55, 1.2); x.translate(0, -.08, 1.45); })]; // neck
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) body.push(g(new THREE.ConeGeometry(.09, .2, 4), x => x.translate(s * .2, .38 - Math.abs(i - 4) * .012, -1.25 + i * .3)));
  for (const s of [-1, 1]) for (const zz of [.9, -.9]) body.push(g(new THREE.BoxGeometry(.18, .16, .5), x => { x.rotateY(s * .5); x.translate(s * .78, -.22, zz); }));
  const head = [g(new THREE.BoxGeometry(.74, .3, .8), x => x.translate(0, .02, .35)), g(new THREE.BoxGeometry(.52, .2, 1.15), x => x.translate(0, -.02, 1.2)),
    g(new THREE.SphereGeometry(.14, 8, 6), x => x.translate(-.22, .18, .2)), g(new THREE.SphereGeometry(.14, 8, 6), x => x.translate(.22, .18, .2))];
  const eyes = [g(new THREE.SphereGeometry(.1, 10, 8), x => x.translate(-.22, .24, .27)), g(new THREE.SphereGeometry(.1, 10, 8), x => x.translate(.22, .24, .27))];
  const dark = [g(new THREE.BoxGeometry(.03, .13, .03), x => x.translate(-.22, .25, .37)), g(new THREE.BoxGeometry(.03, .13, .03), x => x.translate(.22, .25, .37)),
    g(new THREE.SphereGeometry(.045, 6, 4), x => x.translate(-.1, .09, 1.72)), g(new THREE.SphereGeometry(.045, 6, 4), x => x.translate(.1, .09, 1.72))];
  const teeth = []; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) teeth.push(g(new THREE.ConeGeometry(.035, .14, 4), x => { x.rotateX(Math.PI); x.translate(s * .24, -.17, .5 + i * .17); }));
  const mouth = [g(new THREE.BoxGeometry(.44, .03, 1.3), x => x.translate(0, -.13, 2.3))];
  const tail = [g(new THREE.ConeGeometry(.5, 2.9, 7), x => { x.rotateX(-Math.PI / 2); x.scale(1, .55, 1); x.translate(0, -.06, -1.45); })];
  for (let i = 0; i < 7; i++) tail.push(g(new THREE.ConeGeometry(.08 - i * .006, .2, 4), x => x.translate(0, .24 - i * .03, -.3 - i * .36)));
  return CROCG = { body: M(body), head: M(head), eyes: M(eyes), dark: M(dark), teeth: M(teeth), mouth: M(mouth), tail: M(tail) }; }
function waveY(x, z, t) { const zl = z - W.len / 2; return Math.sin(x * .35 + t * 1.3) * .35 + Math.cos(zl * .27 + t * 1.1) * .3; }
function buildCrocs() {
  const GG = crocGeo(), R = rng(W.L.seed * 7 + 3);
  const mat = { body: new THREE.MeshStandardMaterial({ color: C('#3a6224'), roughness: .55, flatShading: true }), eyes: new THREE.MeshStandardMaterial({ color: C('#ffd23a'), emissive: C('#7a5a00'), roughness: .3 }),
    dark: new THREE.MeshStandardMaterial({ color: C('#10160c'), roughness: .5 }), teeth: new THREE.MeshStandardMaterial({ color: C('#f6f1dc'), roughness: .4 }), mouth: new THREE.MeshStandardMaterial({ color: C('#d9677a'), roughness: .6 }) };
  mat.head = mat.tail = mat.body;
  W.crocs = [];
  for (let z = 24; z < W.len - 12; z += 16 + R() * 12) {
    const side = R() < .5 ? -1 : 1, root = new THREE.Group(), s = 1.25 + R() * .35;
    root.add(new THREE.Mesh(GG.body, mat.body)); root.add(new THREE.Mesh(GG.mouth, mat.mouth));
    const head = new THREE.Group(); head.position.set(0, .02, 1.75); for (const k of ['head', 'eyes', 'dark', 'teeth']) head.add(new THREE.Mesh(GG[k], mat[k])); root.add(head);
    const tail = new THREE.Group(); tail.position.set(0, 0, -1.35); tail.add(new THREE.Mesh(GG.tail, mat.body)); root.add(tail);
    root.scale.setScalar(s); W.group.add(root);
    W.crocs.push({ root, head, tail, cx: W.xAt(z) + side * (1 + R() * 6), cz: z, r: 2.5 + R() * 4, w: (R() < .5 ? -1 : 1) * (.08 + R() * .1), ph: R() * 6.28, snap: 4 + R() * 8, open: 0 });
  }
}
function crocLunge(x, z) { if (!W.crocs || !W.crocs.length) return; let best = null, bd = 40;
  for (const c of W.crocs) { const d = Math.hypot(c.root.position.x - x, c.root.position.z - z); if (d < bd) { bd = d; best = c; } }
  if (best) best.lunge = { t: 0, x0: best.root.position.x, z0: best.root.position.z, x1: x, z1: z }; }
function updateCrocs(dt, t) { if (!W.crocs) return;
  for (const c of W.crocs) { let x, z, yaw, jaw = 0, up = 0;
    if (c.lunge) { const L = c.lunge; L.t += dt; const k = Math.min(1, L.t / .75), e = 1 - Math.pow(1 - k, 3);
      x = lerp(L.x0, L.x1, e); z = lerp(L.z0, L.z1, e); yaw = Math.atan2(L.x1 - L.x0, L.z1 - L.z0);
      jaw = L.t < .6 ? Math.min(1, L.t / .35) * .85 : Math.max(0, .85 - (L.t - .6) * 9); up = Math.sin(Math.min(1, L.t / 1.1) * Math.PI) * .55;
      if (L.t > .6 && !L.chomp) { L.chomp = 1; sfx.chomp(); }
      if (L.t > 1.6) { c.lunge = null; c.ph = Math.atan2(z - c.cz, x - c.cx); c.cx = x - Math.cos(c.ph) * c.r; c.cz = z - Math.sin(c.ph) * c.r; } }
    else { c.ph += c.w * dt; x = c.cx + Math.cos(c.ph) * c.r; z = c.cz + Math.sin(c.ph) * c.r; yaw = Math.atan2(-Math.sin(c.ph) * c.w, Math.cos(c.ph) * c.w);
      c.snap -= dt; if (c.snap < 0) { c.open += dt; jaw = Math.sin(Math.min(1, c.open / 1.4) * Math.PI) * .6; up = jaw * .25; if (c.open > 1.4) { c.open = 0; c.snap = 6 + Math.random() * 9; } } }
    const r = c.root; r.position.set(x, W.hazY + waveY(x, z, t) - .12 + Math.sin(t * 1.7 + c.cz) * .05 + up, z);
    r.rotation.set(-up * .35, yaw, Math.sin(t * 1.2 + c.cz) * .05);
    c.head.rotation.x = -jaw; c.tail.rotation.y = Math.sin(t * (c.lunge ? 9 : 2.2) + c.cz) * (c.lunge ? .45 : .28); }
}
function addMesh(geo, mat, x, y, z, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; W.group.add(m); return m; }
function buildVisuals() {
  const T = W.T, G = W.group, len = W.len;
  // atmosphere
  skyMat.uniforms.top.value.set(T.top); skyMat.uniforms.hor.value.set(T.hor); skyMat.uniforms.sunC.value.set(T.sun); skyMat.uniforms.night.value = T.night || 0;
  skyMat.uniforms.sunDir.value.set(...T.sunDir).normalize();
  scene.fog = new THREE.Fog(C(T.fog), T.fogN, T.fogF);
  hemi.color.set(T.hemiS); hemi.groundColor.set(T.hemiG); hemi.intensity = T.hemiI;
  sun.color.set(T.sun); sun.intensity = T.sunI;
  bloom.strength = T.night ? .75 : T.hazard === 'lava' ? .7 : .42;
  renderer.toneMappingExposure = T.night ? 1.15 : 1.0;
  makeEnv();
  heroLight.intensity = T.night ? 9 : T.extra === 'storm' ? 3 : 0;
  const barkM = new THREE.MeshStandardMaterial({ map: barkTex(), roughness: .92, color: T.trees === 'dead' ? C('#4a3a32') : C('#ffffff') });
  const stoneM = new THREE.MeshStandardMaterial({ map: stoneTex(), roughness: .88, color: T.plat === 'basalt' ? C('#4a4040') : C('#ffffff') });
  const grassM = new THREE.MeshStandardMaterial({ map: grassTex(), roughness: .95, color: C(T.night ? '#6f9a8a' : T.hazard === 'lava' ? '#7a5a40' : '#ffffff') });
  const dirtM = new THREE.MeshStandardMaterial({ color: C(T.hazard === 'lava' ? '#2a1a16' : '#5a3f2a'), roughness: 1 });
  const leafM = new THREE.MeshStandardMaterial({ roughness: .85, flatShading: true });
  const bamM = new THREE.MeshStandardMaterial({ map: bambooTex(), roughness: .6 });
  const H = W.hazY;
  /* --- platforms --- */
  for (const p of W.plats) {
    let m;
    if (p.kind === 'ground' || p.kind === 'check') {
      const top = (T.plat === 'stone' || T.plat === 'basalt') ? stoneM : grassM;
      const g = new RoundedBoxGeometry(p.w, 1.2, p.d, 3, .35); m = addMesh(g, [top, top, top, dirtM, top, top].length ? top : top, p.x, p.y - .6, p.z);
      const col = addMesh(new THREE.CylinderGeometry(p.w * .32, p.w * .18, p.y - H, 9, 1), T.plat === 'stone' || T.plat === 'basalt' ? stoneM : dirtM, p.x, (p.y + H) / 2 - 1, p.z, false);
      p.mesh = m;
    } else if (p.kind === 'branch') {
      if (T.plat === 'bamboo') { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, p.d + .4, 10), bamM); b.rotation.x = Math.PI / 2; b.position.set(-p.w / 2 + .35 + i * (p.w - .7) / 3, -.3, 0); b.castShadow = true; b.receiveShadow = true; g.add(b); } g.position.set(p.x, p.y, p.z); G.add(g); m = g;
        const pole = addMesh(new THREE.CylinderGeometry(.35, .4, p.y - H, 8), bamM, p.x, (p.y + H) / 2, p.z, false); }
      else { const g = new THREE.CylinderGeometry(p.w * .42, p.w * .5, p.d + .8, 12, 1); g.rotateX(Math.PI / 2); m = addMesh(g, barkM, p.x, p.y - p.w * .42, p.z); p.cw = p.w * .74;
        const moss = addMesh(new THREE.BoxGeometry(p.w * .7, .08, p.d), grassM, p.x, p.y - .02, p.z, false);
        const tr = addMesh(new THREE.CylinderGeometry(.7, 1.2, p.y - H - 1, 10), barkM, p.x, (p.y + H) / 2 - 1, p.z, false); }
      p.mesh = m;
    } else if (p.kind === 'raft') {
      const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, p.d, 10), T.trees === 'palm' ? barkM : bamM); b.rotation.x = Math.PI / 2; b.position.set(-p.w / 2 + .34 + i * (p.w - .68) / 4, -.32, 0); b.castShadow = true; b.receiveShadow = true; g.add(b); }
      g.position.set(p.x, p.y, p.z); G.add(g); p.mesh = g;
    } else if (p.kind === 'stone' || p.kind === 'crumble' || p.kind === 'basalt') {
      m = addMesh(new RoundedBoxGeometry(p.w, 1, p.d, 2, .18), stoneM, p.x, p.y - .5, p.z); p.mesh = m;
    } else if (p.kind === 'bounce') {
      const g = new THREE.Group();
      const capM = new THREE.MeshStandardMaterial({ color: C(T.night ? '#3ad6ff' : '#ff4f6a'), emissive: C(T.night ? '#20a8ff' : '#ff2050'), emissiveIntensity: T.night ? 1.6 : .35, roughness: .45 });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), capM); cap.scale.y = .55; cap.castShadow = true; g.add(cap);
      const dotM = new THREE.MeshStandardMaterial({ color: C('#fff6e8'), roughness: .6 });
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, r = i ? 1.15 : 0; const dd = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), dotM); dd.position.set(Math.cos(a) * r, i ? .78 : 1.02, Math.sin(a) * r); dd.scale.y = .4; g.add(dd); }
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(.5, .7, p.y - H, 10), new THREE.MeshStandardMaterial({ color: C('#efe2c8'), roughness: .8 })); stem.position.y = -(p.y - H) / 2; g.add(stem);
      g.position.set(p.x, p.y - .2, p.z); G.add(g); p.mesh = g; p.cap = cap;
    }
  }
  /* --- vines --- */
  const vineM = new THREE.MeshStandardMaterial({ color: C(T.night ? '#5aa060' : '#86a83a'), roughness: .75, emissive: C('#3a5a10'), emissiveIntensity: .35 });
  const vleafM = new THREE.MeshStandardMaterial({ map: leafCardTex(), transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .7 });
  for (const v of W.vines) {
    v.pts = []; for (let i = 0; i <= 10; i++) v.pts.push(new THREE.Vector3());
    v.curve = new THREE.CatmullRomCurve3(v.pts);
    v.mesh = new THREE.Mesh(new THREE.TubeGeometry(v.curve, 20, .12, 7), vineM); v.mesh.castShadow = true; G.add(v.mesh);
    // canopy blob the vine hangs from
    const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), leafM.clone()); blob.material.color.set(T.leaf[0]); blob.position.copy(v.A).add(V1.set(0, 1.4, 0)); blob.scale.set(1.4, .8, 1.2); blob.castShadow = true; G.add(blob);
    v.leaves = []; for (let i = 0; i < 5; i++) { const lf = new THREE.Mesh(new THREE.PlaneGeometry(.7, .7), vleafM); G.add(lf); v.leaves.push(lf); }
    v.tip = new THREE.Vector3(v.A.x, v.A.y - v.len, v.A.z); v.vel = new THREE.Vector3();
    updateVineShape(v, 0);
  }
  /* --- ziplines --- */
  const cableM = new THREE.MeshStandardMaterial({ color: C('#d8c8a0'), roughness: .5, metalness: .2 });
  for (const zl of W.zips) {
    const curve = new THREE.LineCurve3(zl.a, zl.b); G.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 2, .1, 8), cableM));
    for (const e of [zl.a, zl.b]) addMesh(new THREE.CylinderGeometry(.35, .5, e.y - W.hazY + 2, 8), barkM, e.x + 1.2, (e.y + W.hazY) / 2, e.z);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(.45, .09, 8, 18), new THREE.MeshStandardMaterial({ color: C('#ffb040'), emissive: C('#ff8000'), emissiveIntensity: .6 }));
    handle.position.copy(zl.a); G.add(handle); zl.handle = handle;
  }
  /* --- hazard floor --- */
  const hz = new THREE.PlaneGeometry(260, len + 260, 80, 80); hz.rotateX(-Math.PI / 2);
  let hzM;
  if (T.hazard === 'water') {
    hzM = new THREE.MeshStandardMaterial({ color: C(T.water), roughness: .08, metalness: .2, envMapIntensity: 1.2, transparent: true, opacity: .93 });
    hzM.onBeforeCompile = sh => { sh.uniforms.uT = { value: 0 }; W.waterU = sh.uniforms.uT;
      sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += sin(position.x*.35+uT*1.3)*.35+cos(position.z*.27+uT*1.1)*.3;')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = normalize(vec3(-cos(position.x*.35+uT*1.3)*.12, 1.0, sin(position.z*.27+uT*1.1)*.08));'); };
  } else if (T.hazard === 'lava') {
    const nt = noiseTex(); hzM = new THREE.MeshStandardMaterial({ color: C('#200400'), emissive: C('#ff5a10'), emissiveMap: nt, emissiveIntensity: 2.4, roughness: .9 }); W.lavaTex = nt;
  } else {
    hzM = new THREE.MeshStandardMaterial({ color: C(T.night ? '#081418' : '#1f3a26'), roughness: 1 });
  }
  const hzMesh = new THREE.Mesh(hz, hzM); hzMesh.position.set(0, W.hazY, len / 2); hzMesh.receiveShadow = true; G.add(hzMesh);
  if (T.hazard === 'water' && W.L.th === 'river' && !W.L.nm) buildCrocs();
  /* --- side forest / scenery --- */
  buildScenery(T, leafM, barkM, stoneM, bamM);
  /* --- fruits --- */
  const fg = new THREE.SphereGeometry(.32, 16, 12); fg.scale(.92, 1.1, .92);
  W.fruitMesh = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ color: C('#ff8a1a'), emissive: C('#ff5a00'), emissiveIntensity: .45, roughness: .35 }), W.fruits.length);
  W.fruitLeaf = new THREE.InstancedMesh(new THREE.ConeGeometry(.1, .3, 6).rotateZ(.8).translate(.08, .42, 0), new THREE.MeshStandardMaterial({ color: C('#3faa3a') }), W.fruits.length);
  W.fruitMesh.castShadow = true; G.add(W.fruitMesh, W.fruitLeaf); W.fruitMesh.frustumCulled = W.fruitLeaf.frustumCulled = false;
  W.fruits.forEach(f => { f.got = false; f.ph = R() * 6; });
  /* --- letters --- */
  for (const l of W.letters) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: letterTex(l.ch), depthWrite: false })); s.scale.set(1.25, 1.25, 1); s.position.set(l.x, l.y, l.z); G.add(s); l.spr = s;
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: HDR('#ffd25e', 2), blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.set(3, 3, 1); s.add(gl); gl.scale.set(2.4, 2.4, 1); }
  /* --- checkpoints (totems) --- */
  for (const c of W.checks) {
    const g = new THREE.Group(); g.position.set(c.x, c.y, c.z);
    const woodM = new THREE.MeshStandardMaterial({ map: barkTex(), color: C('#c08a5a'), roughness: .8 });
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new RoundedBoxGeometry(.9, .8, .9, 2, .12), woodM); b.position.y = .4 + i * .82; b.castShadow = true; g.add(b);
      const eye = new THREE.Mesh(new THREE.BoxGeometry(.55, .12, .05), new THREE.MeshBasicMaterial({ color: 0x221100 })); eye.position.set(0, .5 + i * .82, -.46); g.add(eye); }
    c.gem = new THREE.Mesh(new THREE.OctahedronGeometry(.32, 0), new THREE.MeshStandardMaterial({ color: C('#555'), emissive: C('#000'), roughness: .3, metalness: .4 })); c.gem.position.y = 2.95; g.add(c.gem);
    G.add(g); c.g = g;
  }
  /* --- end portal --- */
  if (W.end) {
    const g = new THREE.Group(); g.position.copy(W.end);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, .42, 14, 48), stoneM); ring.position.y = 2.9; ring.castShadow = true; g.add(ring);
    const core = new THREE.Mesh(new THREE.CircleGeometry(2.05, 48), new THREE.MeshBasicMaterial({ color: HDR('#7fffd0', 1.6), transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false })); core.position.y = 2.9; g.add(core);
    for (let i = 0; i < 2; i++) { const pil = new THREE.Mesh(new THREE.BoxGeometry(.9, 5.6, .9), stoneM); pil.position.set(i ? 2.9 : -2.9, 2.8, 0); pil.castShadow = true; g.add(pil); }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: HDR('#7fffd0', 1.2), transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.y = 30; g.add(beam);
    G.add(g); W.portal = { g, core, ring };
  }
  /* --- enemies --- */
  for (const e of W.enemies) {
    const g = new THREE.Group();
    if (e.type === 'snake') {
      const bm = new THREE.MeshStandardMaterial({ color: C(W.T.hazard === 'lava' ? '#c84a1a' : '#4fa83a'), roughness: .45 }); const sm = new THREE.MeshStandardMaterial({ color: C('#f2d24a'), roughness: .5 });
      e.segs = []; for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.26 - i * .015, 12, 10), i % 2 ? sm : bm); s.castShadow = true; g.add(s); e.segs.push(s); }
      const head = e.segs[0]; head.scale.set(1.25, 1, 1.5);
      [-1, 1].forEach(sd => { const ey = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0x000000 })); ey.position.set(sd * .14, .12, .2); head.add(ey);
        const ew = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); ew.position.set(sd * .14, .1, .16); head.add(ew); });
    } else {
      const body = new THREE.Mesh(new THREE.SphereGeometry(.34, 14, 10), new THREE.MeshStandardMaterial({ color: C('#ffc21f'), roughness: .4 })); body.scale.set(.9, .9, 1.3); g.add(body);
      for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.TorusGeometry(.3, .07, 6, 16), new THREE.MeshStandardMaterial({ color: C('#1a1a1a') })); st.position.z = -.15 + i * .18; g.add(st); }
      const wingM = new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: .55, side: THREE.DoubleSide });
      e.wings = [-1, 1].map(sd => { const w = new THREE.Mesh(new THREE.PlaneGeometry(.55, .3), wingM); w.position.set(sd * .35, .28, 0); g.add(w); return w; });
      const ey = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 })); ey.position.set(0, .1, .42); g.add(ey);
      g.traverse(o => o.castShadow = true);
    }
    G.add(g); e.g = g;
  }
  /* --- particles --- */
  buildParticles(T);
}

function buildScenery(T, leafM, barkM, stoneM, bamM) {
  const G = W.group, len = W.len, xAt = W.xAt, H = W.hazY;
  const trunks = [], blobs = [], bams = [], rocks = [], ferns = [], fronds = [];
  for (let z = -30; z < len + 60; z += 4 + R() * 4) {
    for (const side of [-1, 1]) {
      if (R() < .2) continue;
      const off = 11 + R() * 16, x = xAt(z) + side * off;
      if (T.trees === 'broad' || T.trees === 'cliff' || T.trees === 'pillar') {
        if (T.trees === 'pillar' && R() < .4) { rocks.push({ x, y: H + 10 + R() * 4, z, sx: 2.2, sy: 24 + R() * 10, sz: 2.2, c: '#c8b89a', ry: R() * 3 }); continue; }
        const h = 26 + R() * 14; trunks.push({ x, y: H + h / 2, z, sx: 1 + R() * .5, sy: h / 20, sz: 1 + R() * .5 });
        for (let k = 0; k < 4; k++) blobs.push({ x: x + (R() - .5) * 6, y: H + h - 1 + R() * 4, z: z + (R() - .5) * 6, s: 3 + R() * 2.5, sy: (3 + R() * 2) * .7, c: T.leaf[(R() * T.leaf.length) | 0], ry: R() * 6 });
      } else if (T.trees === 'palm') {
        const h = 18 + R() * 10, lean = side * (.1 + R() * .15);
        trunks.push({ x, y: H + h / 2, z, sx: .55, sy: h / 20, sz: .55, rz: -lean });
        const tx = x + Math.sin(lean) * h * .5;
        for (let k = 0; k < 7; k++) fronds.push({ x: tx, y: H + h, z, ry: k / 7 * 6.28 + R() * .3, rz: .9 + R() * .3, s: 1, c: T.leaf[(R() * T.leaf.length) | 0] });
      } else if (T.trees === 'bamboo') {
        for (let k = 0; k < 4; k++) { const h = 22 + R() * 14; bams.push({ x: x + (R() - .5) * 4, y: H + h / 2, z: z + (R() - .5) * 4, sx: 1, sy: h / 20, sz: 1, rz: (R() - .5) * .1 }); fronds.push({ x: x + (R() - .5) * 4, y: H + h, z: z + (R() - .5) * 4, ry: R() * 6, rz: 1.1, s: .7, c: T.leaf[(R() * T.leaf.length) | 0] }); }
      } else if (T.trees === 'dead') {
        const h = 14 + R() * 10; trunks.push({ x, y: H + h / 2, z, sx: .6, sy: h / 20, sz: .6, rz: (R() - .5) * .2 });
        for (let k = 0; k < 3; k++) trunks.push({ x: x + (R() - .5) * 2, y: H + h * (.6 + R() * .3), z, sx: .2, sy: .25, sz: .2, rz: (R() < .5 ? -1 : 1) * (.8 + R() * .5) });
        if (R() < .5) rocks.push({ x: x + (R() - .5) * 6, y: H + 2, z, s: 3 + R() * 4, c: '#3a2a26', ry: R() * 3 });
      }
      if (T.trees === 'cliff' && R() < .6) rocks.push({ x: xAt(z) + side * (20 + R() * 10), y: H + 12, z, sx: 9, sy: 30 + R() * 14, sz: 9, c: '#7a8a80', ry: R() * 3 });
    }
  }
  const trunkG = new THREE.CylinderGeometry(.7, 1.1, 20, 9, 1);
  const tm = instanced(trunkG, barkM, trunks, true, false); if (tm) G.add(tm);
  const blobG = new THREE.IcosahedronGeometry(1, 1);
  const lm = instanced(blobG, leafM, blobs, true, false); if (lm) G.add(lm);
  const bm = instanced(new THREE.CylinderGeometry(.28, .32, 20, 8), bamM, bams, true, false); if (bm) G.add(bm);
  const rm = instanced(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ map: stoneTex(), roughness: .9, flatShading: true }), rocks, true, true); if (rm) G.add(rm);
  // palm / bamboo fronds: long leaf planes
  if (fronds.length) {
    const fg = new THREE.PlaneGeometry(1.6, 6, 1, 4); fg.translate(0, 3, 0); const pa = fg.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setZ(i, -y * y * .05); pa.setX(i, pa.getX(i) * (1 - y / 7)); } fg.computeVertexNormals();
    const fm = instanced(fg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .7 }), fronds.map(f => ({ ...f, rx: 0 })), true, false);
    if (fm) { fronds.forEach((f, i) => { tmpO.position.set(f.x, f.y, f.z); tmpO.rotation.set(0, f.ry, 0); tmpO.rotateX(f.rz); tmpO.scale.setScalar(f.s); tmpO.updateMatrix(); fm.setMatrixAt(i, tmpO.matrix); }); G.add(fm); }
  }
  // decorative hanging vines from canopy near the path
  const hv = []; for (let z = 0; z < len; z += 3 + R() * 4) for (const side of [-1, 1]) if (R() < .55) hv.push({ x: W.xAt(z) + side * (5 + R() * 5), y: 9 + R() * 5, z, sx: 1, sy: .4 + R() * .5, sz: 1 });
  const hvm = instanced(new THREE.CylinderGeometry(.05, .05, 20, 4).translate(0, -10, 0), new THREE.MeshStandardMaterial({ color: C('#4a6a2a') }), hv, false, false); if (hvm) G.add(hvm);
  // ferns on ground platforms
  for (const p of W.plats) if (p.kind === 'ground' && T.hazard !== 'lava') for (let i = 0; i < p.d * .9; i++) { const side = R() < .5 ? -1 : 1; ferns.push({ x: p.x + side * (p.w / 2 - .4 - R() * .8), y: p.y, z: p.z + (R() - .5) * p.d, s: .5 + R() * .5, ry: R() * 6, c: T.leaf[(R() * T.leaf.length) | 0] }); }
  const fernG = mergeGeometries([0, 1, 2].map(k => { const g = new THREE.PlaneGeometry(1.3, 1.1); g.translate(0, .5, 0); g.rotateX(-.25); g.rotateY(k * Math.PI / 3); return g; }));
  const fm2 = instanced(fernG, new THREE.MeshStandardMaterial({ map: leafCardTex(), alphaTest: .45, side: THREE.DoubleSide, roughness: .8 }), ferns, false, false); if (fm2) G.add(fm2);
  // far silhouettes
  const far = []; for (let z = -60; z < len + 120; z += 18) for (const side of [-1, 1]) far.push({ x: W.xAt(z) + side * (60 + R() * 50), y: H + 20, z, sx: 10 + R() * 10, sy: 30 + R() * 30, sz: 10 + R() * 10, c: T.night ? '#0c1828' : T.hazard === 'lava' ? '#2a0e0c' : '#2f5a44' });
  const farM = instanced(new THREE.ConeGeometry(1, 2, 7), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), far, false, false); if (farM) G.add(farM);
  /* theme extras */
  if (T.extra === 'falls') {
    const fallM = new THREE.MeshBasicMaterial({ color: HDR('#e8fbff', 1.2), transparent: true, opacity: .55, depthWrite: false, map: (() => { const c = cnv(64, 256), g = c.getContext('2d'); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${.2 + Math.random() * .6})`; g.fillRect(Math.random() * 64, Math.random() * 256, 2 + Math.random() * 4, 30 + Math.random() * 80); } const t = tex(c, true, 2, 1); return t; })() });
    W.fallTex = fallM.map;
    for (let z = 20; z < len; z += 38) for (const side of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 44), fallM); m.position.set(W.xAt(z) + side * 17, H + 18, z); m.rotation.y = side > 0 ? -Math.PI / 2 + .3 : Math.PI / 2 - .3; G.add(m); }
  }
  if (T.extra === 'ruins') {
    for (let z = 15; z < len; z += 26) { const side = R() < .5 ? -1 : 1; const g = new THREE.Group(); const sM = new THREE.MeshStandardMaterial({ map: stoneTex(), color: C('#d8c8a8'), roughness: .9 });
      const head = new THREE.Mesh(new RoundedBoxGeometry(4, 5, 3.6, 2, .4), sM); head.position.y = 2.5; g.add(head);
      [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.BoxGeometry(.9, .5, .3), new THREE.MeshBasicMaterial({ color: HDR('#ffb040', 2) })); e.position.set(s * .9, 3.2, -1.82); g.add(e); });
      const nose = new THREE.Mesh(new THREE.BoxGeometry(.7, 1.4, .5), sM); nose.position.set(0, 2.2, -1.9); g.add(nose);
      g.position.set(W.xAt(z) + side * 10, -2, z); g.rotation.y = side * .5 + Math.PI; g.traverse(o => { o.castShadow = true; o.receiveShadow = true; }); G.add(g); }
  }
  if (T.extra === 'shrooms') {
    const sh = []; for (let z = 0; z < len; z += 2 + R() * 3) for (const side of [-1, 1]) if (R() < .5) sh.push({ x: W.xAt(z) + side * (6 + R() * 8), y: -2 + R() * 6, z, s: .5 + R() * .9, c: ['#3ad6ff', '#b46bff', '#4fffb0'][(R() * 3) | 0] });
    const m = instanced(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ emissive: C('#ffffff'), emissiveIntensity: .0, roughness: .4 }), sh, false, false);
    if (m) { m.material = new THREE.MeshBasicMaterial({ color: HDR('#ffffff', 1) }); sh.forEach((s, i) => m.setColorAt(i, tmpC.set(s.c).multiplyScalar(1.1))); m.instanceColor.needsUpdate = true; G.add(m); }
    const moon = new THREE.Mesh(new THREE.CircleGeometry(14, 32), new THREE.MeshBasicMaterial({ color: HDR('#e8f0ff', 1.6), fog: false })); moon.position.set(-80, 120, len + 200); moon.lookAt(0, 0, 0); G.add(moon);
  }
}

/* particles: butterflies, leaves, fireflies, embers, rain, mist, dust */
function buildParticles(T) {
  const kind = T.fx, n = kind === 'rain' ? 1600 : kind === 'firefly' ? 260 : 220;
  const pos = new Float32Array(n * 3), data = [];
  for (let i = 0; i < n; i++) data.push({ x: (R() - .5) * 40, y: R() * 16 - 2, z: R() * 60 - 10, ph: R() * 6, sp: .5 + R() });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  let mat;
  if (kind === 'rain') { mat = new THREE.PointsMaterial({ color: HDR('#bcd4ff', 1), size: .08, transparent: true, opacity: .6, depthWrite: false }); }
  else { const col = { butterfly: '#ffd25e', leaf: '#9ad04a', firefly: '#c8ff6a', ember: '#ff7a2a', mist: '#ffffff', dust: '#ffe8b0' }[kind];
    mat = new THREE.PointsMaterial({ color: HDR(col, kind === 'firefly' || kind === 'ember' ? 3 : kind === 'mist' ? .5 : 1.2), size: kind === 'mist' ? 6 : kind === 'firefly' ? .35 : .22, map: glowTex(), transparent: true, depthWrite: false, blending: kind === 'mist' ? THREE.NormalBlending : THREE.AdditiveBlending, opacity: kind === 'mist' ? .25 : 1 }); }
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; W.group.add(pts);
  W.fx = { kind, pts, pos, data, n };
}
function updateParticles(dt, t) {
  const F = W.fx; if (!F) return; const cx = P.pos.x, cz = P.pos.z, cy = P.pos.y;
  for (let i = 0; i < F.n; i++) { const d = F.data[i];
    if (F.kind === 'rain') { d.y -= dt * 28; if (d.y < -6) d.y += 26; }
    else if (F.kind === 'ember') { d.y += dt * d.sp * 1.5; if (d.y > 18) d.y = -4; }
    else if (F.kind === 'leaf') { d.y -= dt * d.sp * .7; d.x += Math.sin(t + d.ph) * dt; if (d.y < -4) d.y = 16; }
    let wz = d.z + Math.floor((cz - d.z + 20) / 60) * 60; // wrap around player
    const k = i * 3; F.pos[k] = cx + d.x + (F.kind === 'butterfly' || F.kind === 'firefly' ? Math.sin(t * d.sp + d.ph) * 1.2 : 0);
    F.pos[k + 1] = cy + d.y + (F.kind === 'firefly' || F.kind === 'butterfly' ? Math.sin(t * 1.7 * d.sp + d.ph) * .6 : 0); F.pos[k + 2] = wz;
  }
  F.pts.geometry.attributes.position.needsUpdate = true;
}

/* ================= lush decoration (grass, flowers, bushes, light shafts) ================= */
function lushDecor() { const T = W.T, G = W.group, r = rng(W.L.seed * 31 + 7); const grounds = W.plats.filter(p => p.kind === 'ground' || p.kind === 'check'); if (!grounds.length) return;
  const lava = T.hazard === 'lava', stony = T.plat === 'stone' || T.plat === 'basalt'; const leafC = T.leaf.map(c => C(c));
  const tuft = new THREE.ConeGeometry(.05, .45, 3); tuft.translate(0, .22, 0); const bush = new THREE.IcosahedronGeometry(.42, 0), flower = new THREE.SphereGeometry(.08, 6, 5), fern = new THREE.ConeGeometry(.28, .9, 5); fern.translate(0, .45, 0);
  const N = { t: 0, b: 0, f: 0, n: 0 }; const T1 = [], B1 = [], F1 = [], N1 = [];
  for (const p of grounds) { const area = p.w * p.d; const edge = () => { const sd = r() < .5 ? -1 : 1; return [p.x + sd * (p.w * .28 + r() * p.w * .2), p.z + (r() - .5) * p.d * .92]; };
    if (!lava) for (let i = 0; i < area * 1.6; i++) { const [x, z] = r() < .7 ? edge() : [p.x + (r() - .5) * p.w * .9, p.z + (r() - .5) * p.d * .92]; T1.push([x, p.y, z, .6 + r() * .9, r() * 6]); }
    for (let i = 0; i < area * .05 + 1; i++) { const [x, z] = edge(); B1.push([x, p.y, z, .7 + r() * .9, r() * 6]); }
    if (!lava && !T.night) for (let i = 0; i < area * .18; i++) { const [x, z] = edge(); F1.push([x, p.y + .12, z, 1, 0]); }
    if (!stony && !lava) for (let i = 0; i < area * .05; i++) { const [x, z] = edge(); N1.push([x, p.y, z, .8 + r() * .7, r() * 6]); } }
  const inst = (geo, mat, L, cols) => { if (!L.length) return; const im = new THREE.InstancedMesh(geo, mat, L.length); const o = new THREE.Object3D(); L.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.scale.set(q[3], q[3] * (.8 + (i % 5) * .1), q[3]); o.rotation.set(((i % 7) - 3) * .06, q[4], ((i % 5) - 2) * .07); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (cols) im.setColorAt(i, cols(i)); }); im.receiveShadow = true; im.castShadow = geo === bush || geo === fern; G.add(im); };
  const gm = new THREE.MeshStandardMaterial({ roughness: .9, color: '#ffffff' }); inst(tuft, gm, T1, i => leafC[i % leafC.length].clone().multiplyScalar(T.night ? .7 : 1.15));
  inst(bush, new THREE.MeshStandardMaterial({ roughness: .85, flatShading: true }), B1, i => (lava ? C('#3a2a24') : leafC[(i + 1) % leafC.length].clone().multiplyScalar(.9)));
  const FC = ['#ff5a7a', '#ffd23a', '#ffffff', '#c07aff', '#ff8a3a'].map(c => C(c)); inst(flower, new THREE.MeshStandardMaterial({ roughness: .5, emissive: C('#331a00'), emissiveIntensity: .2 }), F1, i => FC[i % FC.length]);
  inst(fern, new THREE.MeshStandardMaterial({ roughness: .8, flatShading: true }), N1, i => leafC[(i + 2) % leafC.length]);
  // sun shafts through the canopy
  if (!T.night && T.extra !== 'storm') { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(.3, 'rgba(255,240,200,.9)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 256); const hg = x.createLinearGradient(0, 0, 64, 0); hg.addColorStop(0, 'rgba(0,0,0,1)'); hg.addColorStop(.5, 'rgba(0,0,0,0)'); hg.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = hg; x.fillRect(0, 0, 64, 256);
    const tx = new THREE.CanvasTexture(c); const sm = new THREE.MeshBasicMaterial({ map: tx, color: C(T.sun), transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); const sd = new THREE.Vector3(...T.sunDir).normalize();
    for (let z = 10; z < W.len; z += 14 + r() * 10) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(2 + r() * 2.5, 30), sm); const x0 = W.xAt(z) + (r() - .5) * 14; sh.position.set(x0, 8, z); sh.lookAt(x0 + sd.x * 10, 8 + sd.y * 10, z + sd.z * 10); sh.rotateX(Math.PI / 2); sh.rotation.y += r(); G.add(sh); } } }

/* ================= boss (end of every 4th level) ================= */
let BOSS = null;
function buildBoss() { BOSS = null; if ((W.idx + 1) % 4 !== 0 || !W.end) return; const lava = W.T.hazard === 'lava', night = W.T.night; const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: lava ? '#5a2a1a' : night ? '#2a2a4a' : '#4a3a2e', roughness: .9 }), skin = new THREE.MeshStandardMaterial({ color: lava ? '#ff7a3a' : '#9a7a66', roughness: .8, emissive: lava ? C('#ff3a00') : C('#000000'), emissiveIntensity: lava ? .6 : 0 }), eye = new THREE.MeshBasicMaterial({ color: '#ffdd33' });
  const S2 = (r2, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r2, 18, 14), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o; };
  S2(1.5, fur, 0, 2.2, 0, 1.2, 1.1, .95); S2(1.0, skin, 0, 2.1, .9, 1, 1.1, .5); const head = S2(.95, fur, 0, 3.75, .3); S2(.6, skin, 0, 3.55, 1.0, 1.1, .8, .7); S2(.14, eye, -.32, 3.95, 1.05); S2(.14, eye, .32, 3.95, 1.05);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(1.0, .16, .3), fur); brow.position.set(0, 4.15, .95); g.add(brow); const crown = new THREE.Mesh(new THREE.CylinderGeometry(.55, .65, .45, 8, 1, true), new THREE.MeshStandardMaterial({ color: '#ffcf3a', metalness: .9, roughness: .25, side: THREE.DoubleSide })); crown.position.set(0, 4.75, .2); g.add(crown);
  const arms = []; for (const sd of [-1, 1]) { const a = new THREE.Group(); a.position.set(sd * 1.7, 3.0, 0); g.add(a); const up = new THREE.Mesh(new THREE.CapsuleGeometry(.45, 1.4, 6, 10), fur); up.position.y = -1.0; up.castShadow = true; a.add(up); const fist = new THREE.Mesh(new THREE.SphereGeometry(.55, 12, 10), skin); fist.position.y = -1.9; a.add(fist); arms.push(a); }
  for (const sd of [-1, 1]) S2(.6, fur, sd * .8, .6, 0, 1, 1.2, 1);
  const rockM = new THREE.MeshStandardMaterial({ color: '#6a6058', roughness: .95 }); const rock = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3, 1.2, 9), rockM); rock.position.y = -.6; rock.receiveShadow = true; g.add(rock);
  const pos = W.end.clone().add(new THREE.Vector3(-7.5, 3.2, 12)); g.position.copy(pos); g.scale.setScalar(1.35); g.rotation.y = Math.atan2(W.end.x - pos.x, W.end.z - pos.z); W.group.add(g);
  const pil = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.6, pos.y - W.hazY, 9), rockM); pil.position.set(pos.x, (pos.y + W.hazY) / 2 - 1.2, pos.z); W.group.add(pil);
  const d = D(); BOSS = { g, arms, head, hp: Math.round(6 + d.enemy * 2), max: 0, awake: false, t: 1.5, nuts: [], hitT: 0, dead: false, pos, hit: pos.clone().add(new THREE.Vector3(0, 3.4, 0)) }; BOSS.max = BOSS.hp; }
const nutM = new THREE.MeshStandardMaterial({ color: '#6a4424', roughness: .8 });
function bossBar() { let el = document.getElementById('bossBar'); if (!el) { el = document.createElement('div'); el.id = 'bossBar'; el.style.cssText = 'position:fixed;z-index:30;top:calc(env(safe-area-inset-top) + 56px);left:50%;transform:translateX(-50%);width:min(70vw,340px);height:18px;border-radius:10px;background:rgba(0,0,0,.55);border:2px solid #ffcf3a;overflow:hidden;direction:ltr;pointer-events:none'; el.innerHTML = '<i style="position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#ff3a3a,#ffb21a);transition:width .25s"></i><span style="position:absolute;inset:0;display:grid;place-items:center;font-weight:900;font-size:12px;color:#fff;text-shadow:0 1px 2px #000">🦍👑</span>'; document.body.appendChild(el); }
  el.hidden = !(BOSS && BOSS.awake && !BOSS.dead && state === 'play'); if (BOSS) el.querySelector('i').style.width = (BOSS.hp / BOSS.max * 100) + '%'; }
function updateBoss(dt, t) { if (!BOSS) { bossBar(); return; } const B2 = BOSS;
  if (B2.dead) { B2.g.scale.multiplyScalar(Math.max(0, 1 - dt * 1.5)); if (B2.g.scale.x < .05) B2.g.visible = false; bossBar(); return; }
  if (!B2.awake && P.pos.z > W.end.z - 16 && state === 'play') { B2.awake = true; toast('🦍👑 !!!', 1500); sfx.stomp(); }
  B2.arms.forEach((a, i) => a.rotation.x = Math.sin(t * 2 + i * 3) * .25 - (B2.throwA > 0 && i === 1 ? 2.2 * B2.throwA : 0)); B2.head.rotation.y = Math.sin(t * .8) * .2; B2.g.position.y = B2.pos.y + Math.abs(Math.sin(t * 2)) * .1;
  B2.hitT = Math.max(0, B2.hitT - dt); B2.g.children.forEach(c => { if (c.material && c.material.emissive && !c.material.userData.keep) c.material.emissiveIntensity = B2.hitT > 0 ? 1.5 : (W.T.hazard === 'lava' ? .6 : 0); });
  if (B2.awake && state === 'play' && !P.dead) { B2.t -= dt; B2.throwA = Math.max(0, (B2.throwA || 0) - dt * 2); if (B2.t <= 0) { const d = D(); B2.t = (2.6 - Math.min(1, d.enemy - .7)) * (.8 + Math.random() * .4); B2.throwA = 1;
      const from = B2.pos.clone().add(new THREE.Vector3(-1.5, 5.2, -1.5)); const to = P.pos.clone().add(new THREE.Vector3(P.vel.x * .5, .6, P.vel.z * .5)); const ft = 1.2; const v = to.clone().sub(from).divideScalar(ft); v.y += 9 * ft / 2;
      const m = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 8), nutM); m.position.copy(from); m.castShadow = true; W.group.add(m); B2.nuts.push({ m, v, life: 3 }); sfx.throw(); } }
  for (let i = B2.nuts.length - 1; i >= 0; i--) { const n = B2.nuts[i]; n.v.y -= 9 * dt; n.m.position.addScaledVector(n.v, dt); n.m.rotation.x += dt * 8; n.life -= dt; const dd = n.m.position.distanceTo(V1.set(P.pos.x, P.pos.y + .9, P.pos.z));
    if (dd < .9 && !P.dead) { hurt(V1.set(n.v.x * .2, 5, n.v.z * .2)); n.life = 0; burst(n.m.position.x, n.m.position.y, n.m.position.z, '#c8a070', 10, 4); }
    if (n.life <= 0 || n.m.position.y < W.hazY) { W.group.remove(n.m); B2.nuts.splice(i, 1); } }
  for (let i = stones.length - 1; i >= 0; i--) { const s2 = stones[i]; if (s2.m.position.distanceTo(B2.hit) < 2.2) { W.group.remove(s2.m); stones.splice(i, 1); B2.hp--; B2.hitT = .18; burst(B2.hit.x, B2.hit.y + 1, B2.hit.z, '#ffffff', 14, 5); sfx.hit();
      if (B2.hp <= 0) { B2.dead = true; burst(B2.hit.x, B2.hit.y + 1, B2.hit.z, '#ffd21f', 60, 8); sfx.pop(); P.fruit += 10; toast('🏆 🦍💥 +10 🥭', 2200); updateHud(); for (const n of B2.nuts) W.group.remove(n.m); B2.nuts.length = 0; } } }
  bossBar(); }

/* ================= vines simulation ================= */
function updateVineShape(v, t) {
  // free vine sways; held vine stretches to hero hand
  const A = v.A;
  if (v === P.vine) v.tip.copy(handPos(V3));
  else { const sx = Math.sin(t * .9 + v.ph) * .5, sz = Math.cos(t * .7 + v.ph) * .4;
    v.tip.x += ((A.x + sx) - v.tip.x) * .08; v.tip.z += ((A.z + sz) - v.tip.z) * .08; v.tip.y += ((A.y - v.len) - v.tip.y) * .08; }
  for (let i = 0; i <= 10; i++) { const k = i / 10; v.pts[i].set(lerp(A.x, v.tip.x, k), lerp(A.y, v.tip.y, k), lerp(A.z, v.tip.z, k));
    const sag = Math.sin(k * Math.PI) * (v === P.vine ? .15 : .35); v.pts[i].x += sag * .4; v.pts[i].z -= sag * .2; }
  v.curve.needsUpdate = true; v.mesh.geometry.dispose(); v.mesh.geometry = new THREE.TubeGeometry(v.curve, 16, .12, 7);
  v.leaves.forEach((lf, i) => { const p = v.pts[2 + i * 1.6 | 0]; lf.position.copy(p); lf.rotation.set(.4, i * 1.3 + t * .2, .2); });
}

/* ================= hero: ZORI ================= */
const HERO = (() => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = .92;
  const skin = new THREE.MeshPhysicalMaterial({ color: C('#c98a5a'), roughness: .55, sheen: .4, sheenColor: C('#ff9a7a') });
  const tunic = new THREE.MeshStandardMaterial({ color: C('#2f9a5a'), roughness: .7 });
  const tunic2 = new THREE.MeshStandardMaterial({ color: C('#57c27a'), roughness: .7 });
  const hairM = new THREE.MeshStandardMaterial({ color: C('#2a1a12'), roughness: .6 });
  const bandM = new THREE.MeshStandardMaterial({ color: C('#ff8a1a'), roughness: .5, emissive: C('#ff5a00'), emissiveIntensity: .15 });
  const beadM = new THREE.MeshStandardMaterial({ color: C('#3ad6ff'), roughness: .2, metalness: .3, emissive: C('#1aa8ff'), emissiveIntensity: .6 });
  const M = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; return o; };
  // torso + leaf tunic
  const torso = M(new THREE.CapsuleGeometry(.2, .32, 6, 14), tunic, 0, .32, 0); torso.scale.set(1.15, 1, .8); body.add(torso);
  const belt = M(new THREE.TorusGeometry(.2, .035, 6, 20), bandM, 0, .1, 0); belt.rotation.x = Math.PI / 2; belt.scale.set(1.15, .8, 1); body.add(belt);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; const lf = M(new THREE.ConeGeometry(.07, .26, 4), i % 2 ? tunic : tunic2, Math.sin(a) * .2, -.05, Math.cos(a) * .15); lf.rotation.x = Math.PI; body.add(lf); }
  const neck = M(new THREE.CylinderGeometry(.06, .07, .1, 10), skin, 0, .62, 0); body.add(neck);
  const bead = M(new THREE.OctahedronGeometry(.05, 0), beadM, 0, .52, .16); body.add(bead);
  // head
  const head = new THREE.Group(); head.position.y = .82; body.add(head);
  const skull = M(new THREE.SphereGeometry(.17, 22, 16), skin); skull.scale.set(1, 1.05, 1); head.add(skull);
  const hair = M(new THREE.SphereGeometry(.185, 22, 14, 0, Math.PI * 2, 0, Math.PI * .55), hairM, 0, .02, -.015); head.add(hair);
  const tail = M(new THREE.CapsuleGeometry(.055, .3, 4, 8), hairM, 0, -.02, -.2); tail.rotation.x = .5; head.add(tail);
  const band = M(new THREE.TorusGeometry(.175, .028, 6, 26), bandM, 0, .05, 0); band.rotation.x = Math.PI / 2 - .12; head.add(band);
  const feather = M(new THREE.ConeGeometry(.045, .32, 6), new THREE.MeshStandardMaterial({ color: C('#ff3b5c'), roughness: .5 }), .14, .2, -.08); feather.rotation.z = -.5; head.add(feather);
  [-1, 1].forEach(s => { const w = M(new THREE.SphereGeometry(.042, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * .065, .02, .145); head.add(w);
    const p = M(new THREE.SphereGeometry(.024, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1a0e08 }), s * .065, .02, .175); head.add(p);
    const paint = M(new THREE.BoxGeometry(.06, .012, .01), bandM, s * .1, -.04, .15); paint.rotation.z = s * .3; head.add(paint); });
  // limbs
  function limb(len, r, mat) { const g = new THREE.Group(); const m = M(new THREE.CapsuleGeometry(r, len, 4, 10), mat, 0, -len / 2 - r * .5, 0); g.add(m); return g; }
  const armL = limb(.24, .055, skin), armR = limb(.24, .055, skin); armL.position.set(.26, .56, 0); armR.position.set(-.26, .56, 0);
  const foreL = limb(.22, .048, skin), foreR = limb(.22, .048, skin); foreL.position.y = -.31; foreR.position.y = -.31; armL.add(foreL); armR.add(foreR);
  [foreL, foreR].forEach(f => { const br = M(new THREE.TorusGeometry(.055, .018, 6, 14), bandM, 0, -.2, 0); br.rotation.x = Math.PI / 2; f.add(br); });
  const handL = new THREE.Object3D(), handR = new THREE.Object3D(); handL.position.y = -.33; handR.position.y = -.33; foreL.add(handL); foreR.add(handR);
  body.add(armL, armR);
  const legL = limb(.3, .07, skin), legR = limb(.3, .07, skin); legL.position.set(.1, 0, 0); legR.position.set(-.1, 0, 0);
  const shinL = limb(.3, .06, skin), shinR = limb(.3, .06, skin); shinL.position.y = -.4; shinR.position.y = -.4; legL.add(shinL); legR.add(shinR);
  [shinL, shinR].forEach(s => { const f = M(new THREE.BoxGeometry(.1, .06, .22), new THREE.MeshStandardMaterial({ color: C('#6a3a1a') }), 0, -.42, .04); s.add(f); });
  const shorts = M(new THREE.CylinderGeometry(.2, .22, .18, 14), new THREE.MeshStandardMaterial({ color: C('#7a4a22'), roughness: .8 }), 0, -.02, 0); shorts.scale.z = .8; body.add(shorts);
  body.add(legL, legR);
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { root, body, head, armL, armR, foreL, foreR, legL, legR, shinL, shinR, handL, handR, tail };
})();
scene.add(HERO.root);
// real (Mixamo) Zori driven by the procedural rig; the cartoon body stays until the model has loaded
let ZMX = null; const _zq = new THREE.Quaternion(), _z0 = new THREE.Vector3();
const ZMAP = [['body', 'Hips'], ['head', 'Head'], ['armL', 'LeftArm'], ['foreL', 'LeftForeArm'], ['handL', 'LeftHand'], ['armR', 'RightArm'], ['foreR', 'RightForeArm'], ['handR', 'RightHand'], ['legL', 'LeftUpLeg'], ['shinL', 'LeftLeg'], ['legR', 'RightUpLeg'], ['shinR', 'RightLeg']];
loadMix('lib/chars/rosalet.glb').then(src => { if (!src) return; ZMX = new MixRig(src, 1.72); ZMX.pre = zoriPre; HERO.root.add(ZMX.holder); HERO.root.traverse(o => { if (o.isMesh && !ZMX.meshes.includes(o)) o.visible = false; }); });
const _zx = new THREE.Vector3(1, 0, 0), _zz = new THREE.Vector3(0, 0, 1), _za = new THREE.Quaternion(), _zb = new THREE.Quaternion(), ZRUN = { a: 0 };
// fwd: swing forward (radians), side: outward tilt; built in character space on top of the rest pose (arms first hang down)
function zSet(b, fwd, side, corr) { _za.setFromAxisAngle(_zx, -fwd); if (side) _za.multiply(_zb.setFromAxisAngle(_zz, side)); if (corr) _za.multiply(corr); ZMX.set(b, _za.clone().multiply(ZMX.restW[b])); }
function zoriRun(am) { const ph = P.phase; // realistic run cycle
  const lean = .16 * am; ZMX.set('Spine', _za.setFromAxisAngle(_zx, lean).clone().multiply(ZMX.restW.Spine)); ZMX.set('Head', _za.setFromAxisAngle(_zx, -lean * .6).clone().multiply(ZMX.restW.Head));
  [['Left', 0, 1], ['Right', Math.PI, -1]].forEach(([sd, o, s]) => { const a = ph + o, sn = Math.sin(a), cs = Math.cos(a);
    const th = (.62 * sn + .12) * am, kn = (.35 + 1.25 * Math.max(0, cs)) * am; zSet(sd + 'UpLeg', th, 0); zSet(sd + 'Leg', th - kn, 0); zSet(sd + 'Foot', th - kn + .25 * am * Math.max(0, -sn), 0);
    const ar = -.75 * sn * am; const cr = s > 0 ? ARM_LC : ARM_RC; zSet(sd + 'Arm', ar, s * .12, cr); zSet(sd + 'ForeArm', ar + 1.35 * am + .15, s * .12, cr); zSet(sd + 'Hand', ar + 1.35 * am + .15, s * .12, cr); });
  ZMX.hips(_z0.set(0, -.03 * am + Math.abs(Math.cos(ph)) * .035 * am, 0)); ZMX.apply(); _z0.set(0, 0, 0); }
const ARM_LC = new THREE.Quaternion().setFromAxisAngle(_zz, -Math.PI / 2 + .12), ARM_RC = new THREE.Quaternion().setFromAxisAngle(_zz, Math.PI / 2 - .12);
function zoriAir() { const up = P.vel.y > 0, C2 = [ARM_LC, ARM_RC];
  if (P.vine || P.zip) { const sw = clamp(P.vel.z * .05, -.5, .5); ZMX.set('Spine', _za.setFromAxisAngle(_zx, -sw * .4).clone().multiply(ZMX.restW.Spine));
    [['Left', 1], ['Right', -1]].forEach(([sd, s2], i) => { zSet(sd + 'Arm', 2.95, s2 * .12, C2[i]); zSet(sd + 'ForeArm', 3.05, s2 * .08, C2[i]); zSet(sd + 'Hand', 3.05, s2 * .08, C2[i]); const th = P.zip ? 1.1 : .25 + sw + (i ? .15 : 0), kn = P.zip ? 1.5 : .5 + (i ? .2 : 0); zSet(sd + 'UpLeg', th, 0); zSet(sd + 'Leg', th - kn, 0); zSet(sd + 'Foot', th - kn + .3, 0); });
    ZMX.hips(_z0.set(0, 0, 0)); ZMX.apply(); return; }
  ZMX.set('Spine', _za.setFromAxisAngle(_zx, up ? .05 : .15).clone().multiply(ZMX.restW.Spine));
  [['Left', 1], ['Right', -1]].forEach(([sd, s2], i) => { const lead = i === 0;
    if (up) { zSet(sd + 'Arm', lead ? 2.3 : .9, s2 * .35, C2[i]); zSet(sd + 'ForeArm', lead ? 2.6 : 1.9, s2 * .3, C2[i]); zSet(sd + 'Hand', lead ? 2.6 : 1.9, s2 * .3, C2[i]); const th = lead ? 1.15 : -.25, kn = lead ? 1.5 : .7; zSet(sd + 'UpLeg', th, 0); zSet(sd + 'Leg', th - kn, 0); zSet(sd + 'Foot', th - kn + .4, 0); }
    else { zSet(sd + 'Arm', .7, s2 * 1.0, C2[i]); zSet(sd + 'ForeArm', 1.2, s2 * 1.0, C2[i]); zSet(sd + 'Hand', 1.2, s2 * 1.0, C2[i]); const th = lead ? .65 : .1, kn = lead ? .9 : .5; zSet(sd + 'UpLeg', th, 0); zSet(sd + 'Leg', th - kn, 0); zSet(sd + 'Foot', th - kn + .35, 0); } });
  ZMX.hips(_z0.set(0, 0, 0)); ZMX.apply(); }
function driveZori() { if (!ZMX) return; const sp = Math.hypot(P.vel.x, P.vel.z); ZMX.k = Math.min(1, (1 / 60) * 16); ZRUN.a += ((P.ground && !P.vine && !P.zip && sp > .5 ? Math.min(1, sp / RUN) : 0) - ZRUN.a) * .25;
  if (P.vine || P.zip || (!P.ground && !P.dead)) { zoriAir(); return; }
  if (ZRUN.a > .05) { zoriRun(ZRUN.a); return; }
  HERO.root.getWorldQuaternion(_zq).invert(); for (const [j, b] of ZMAP) ZMX.from(b, HERO[j], _zq); ZMX.hips(_z0); ZMX.apply(); }
const heroLight = new THREE.PointLight(0xbfe8ff, 0, 14, 1.6); scene.add(heroLight);
const pose = { al: 0, ar: 0, alz: .15, arz: .15, el: -.3, er: -.3, ll: 0, lr: 0, sl: 0, sr: 0, lean: 0 };
function handPos(out) { HERO.root.updateMatrixWorld(true); if (ZMX && ZMX.B && ZMX.B.LeftHand && HERO.root.visible !== undefined) { ZMX.B.LeftHand.getWorldPosition(V1); ZMX.B.RightHand.getWorldPosition(V2); return out.copy(V1).add(V2).multiplyScalar(.5).add(_hUp.set(0, .07, 0)); } HERO.handL.getWorldPosition(V1); HERO.handR.getWorldPosition(V2); return out.copy(V1).add(V2).multiplyScalar(.5); }
const _hUp = new THREE.Vector3();

/* ================= player state ================= */
const P = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), prevY: 0, ground: false, plat: null, coyote: 0, buf: 0, face: 0, vine: null, ropeL: 0, zip: null, zipT: 0, zipV: 0,
  hearts: 3, lives: 3, inv: 0, fruit: 0, letters: 0, cp: null, time: 0, phase: 0, dead: false, throwCD: 0, squash: 0 };
const inp = { x: 0, y: 0, jump: false, jumpHeld: false, throw: false };
const keys = {};
let state = 'title', curLevel = 0;

function startLevel(i) { try{var _P=parent!==window&&parent.OA_PRO;if(_P&&!_P.level('zori',i))return;}catch(_e){}
  curLevel = i; stones.length = 0; bursts.length = 0; buildLevel(i); const d = D();
  P.hearts = d.hearts; P.lives = d.lives; P.fruit = 0; P.letters = 0; P.time = 0; P.cp = W.spawn.clone();
  respawn(true); state = 'play';
  showScreens(); updateHud();
  const T = W.T, NM = W.L.nm || T.name; $('banN').textContent = 'שלב ' + (i + 1) + ' · ' + (W.L.ne || T.en); $('banT').textContent = T.ic + ' ' + NM; flashBanner();
  $('lvName').textContent = (i + 1) + ' · ' + NM;
  ac(); resize();
}
function respawn(first) {
  P.pos.copy(P.cp); P.vel.set(0, 0, 0); P.vine = null; P.zip = null; P.ground = true; P.prevY = P.pos.y; P.inv = first ? 0 : 1.5; P.dead = false; P.face = 0;
  camPos.set(P.pos.x, P.pos.y + 4, P.pos.z - 9); HERO.root.visible = true;
}
function hurt(knock) { ZCL.hitT = .6; setTimeout(() => { if (!P.dead) gest(Math.random() < .5 ? 'g_annoyed' : 'g_no', 1.5); }, 550);
  if (P.inv > 0 || state !== 'play') return;
  P.hearts--; P.inv = 1.4; sfx.hurt(); buzz([40, 30, 60]); flashHurt();
  if (knock) { P.vel.add(knock); P.ground = false; }
  if (P.hearts <= 0) loseLife(); updateHud();
}
function fell() { if (P.dead) return; P.dead = true; crocLunge(P.pos.x, P.pos.z); MUS.muffle(true); setTimeout(() => MUS.muffle(false), 1400); window.__lastFall = P.pos.z; sfx.splash(); burst(P.pos.x, W.hazY + .5, P.pos.z, W.T.hazard === 'lava' ? '#ff7a2a' : W.T.hazard === 'water' ? '#bff4ff' : '#cfe8d0', 30, 6);
  setTimeout(() => { if (state !== 'play') return; P.hearts--; flashHurt(); if (P.hearts <= 0) loseLife(); else respawn(); updateHud(); }, 700); }
function loseLife() {
  P.lives--; if (P.lives <= 0) { state = 'over'; showScreens(); sfx.lose(); return; }
  P.hearts = D().hearts; toast('💔 נשארו ' + P.lives + ' חיים', 1600); respawn();
}

/* ================= physics ================= */
const GRAV = 26, JUMP = 10.2, RUN = 7.6;
const landRing = new THREE.Mesh(new THREE.RingGeometry(.42, .6, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55, depthWrite: false })); landRing.rotation.x = -Math.PI / 2; landRing.renderOrder = 5; landRing.visible = false; scene.add(landRing);
function jumpAssist(d) { // steer a platform jump so it lands on the next platform ahead
  let best = null; for (const p of W.plats) { if (!p.solid || p === P.plat || p.kind === 'bounce') continue; const front = p.z - p.d / 2; if (front < P.pos.z - .5 || front - P.pos.z > 9.5 || Math.abs(p.y - P.pos.y) > 3) continue; if (P.plat && p.z <= P.plat.z) continue; if (!best || p.z < best.z) best = p; }
  if (!best) return; const dh = best.y - P.pos.y, disc = JUMP * JUMP - 2 * GRAV * dh; if (disc <= 0) return; const t = (JUMP + Math.sqrt(disc)) / GRAV;
  const tz = clamp(P.pos.z + Math.max(P.vel.z, 2) * t, best.z - best.d / 2 + 1, best.z + best.d / 2 - .9); const tx = best.move ? best.x0 + Math.sin((W.t + t) * best.move.spd + best.move.ph) * best.move.amp : best.x;
  const vz = (tz - P.pos.z) / t, vx = (tx - P.pos.x) / t; if (vz > RUN * 1.45 || Math.abs(vx) > RUN * 1.3) return; const a = Math.max(.55, d.assist);
  P.vel.z = lerp(P.vel.z, vz, a); P.vel.x = lerp(P.vel.x, vx, a); P.bounceLock = t * .75; P.assistJ = true; }
function platAt(p, x, z, r) { const hw = (p.cw || p.w) / 2; return x > p.x - hw - r && x < p.x + hw + r && z > p.z - p.d / 2 - r && z < p.z + p.d / 2 + r; }
function step(dt) {
  const d = D();
  P.time += dt; P.inv = Math.max(0, P.inv - dt); P.throwCD -= dt;
  // world anim: moving & crumbling platforms
  for (const p of W.plats) {
    if (p.move) { const nx = p.x0 + Math.sin(W.t * p.move.spd + p.move.ph) * p.move.amp; p.dx = nx - p.x; p.x = nx; if (p.mesh) p.mesh.position.x = p.x; }
    if (p.cr) { if (p.cr.t >= 0) { p.cr.t += dt; if (p.mesh) { p.mesh.position.x = p.x + Math.sin(p.cr.t * 60) * .05; }
        if (p.cr.t > 1.15) { p.solid = false; p.cr.fall += dt * 18; p.mesh.position.y -= p.cr.fall * dt; p.mesh.rotation.x += dt * .8; }
        if (p.cr.t > 3.6) { p.cr.t = -1; p.cr.fall = 0; p.solid = true; p.mesh.position.set(p.x, p.y - .5, p.z); p.mesh.rotation.set(0, 0, 0); } } }
  }
  // input → camera space (camera looks +Z: screen-right = world -X)
  let ix = inp.x + ((keys.ArrowRight || keys.KeyD) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA) ? 1 : 0);
  let iz = -inp.y + ((keys.ArrowUp || keys.KeyW) ? 1 : 0) - ((keys.ArrowDown || keys.KeyS) ? 1 : 0);
  const im = Math.hypot(ix, iz); if (im > 1) { ix /= im; iz /= im; }
  const wx = -ix, wz = iz;
  if (inp.jump) { P.buf = .2; inp.jump = false; }
  P.buf -= dt;
  if (P.dead) return;

  if (P.zip) { // ---- zipline
    const zl = P.zip; P.zipV = Math.min(17, P.zipV + 14 * dt); P.zipT += P.zipV * dt / zl.len;
    const t = Math.min(1, P.zipT); V1.lerpVectors(zl.a, zl.b, t); zl.handle.position.copy(V1);
    P.pos.set(V1.x, V1.y - 2.05, V1.z); P.vel.subVectors(zl.b, zl.a).normalize().multiplyScalar(P.zipV);
    if (P.buf > 0 || t >= 1) { P.buf = 0; P.zip = null; P.vel.y = 5; P.vel.multiplyScalar(t >= 1 ? .38 : .7); P.vel.y = 5; sfx.jump(); }
    else return;
  }
  if (P.vine) { // ---- swinging
    const v = P.vine, A = v.A;
    P.vel.y -= GRAV * dt;
    // pump along input direction
    P.vel.x += wx * 7 * dt; P.vel.z += wz * 9 * dt;
    P.pos.addScaledVector(P.vel, dt);
    const hand = V1.set(P.pos.x, P.pos.y + 1.78, P.pos.z);
    V2.subVectors(hand, A); const dist = V2.length();
    if (dist > P.ropeL) { V2.multiplyScalar(1 / dist); hand.copy(A).addScaledVector(V2, P.ropeL); P.pos.set(hand.x, hand.y - 1.78, hand.z);
      const vr = P.vel.dot(V2); if (vr > 0) P.vel.addScaledVector(V2, -vr); }
    P.vel.multiplyScalar(1 - .08 * dt);
    P.face = Math.atan2(P.vel.x, Math.max(.5, P.vel.z)) * .6;
    if (P.buf > 0) { P.buf = 0; releaseVine(); }
    return;
  }
  // ---- normal movement
  P.bounceLock = Math.max(0, (P.bounceLock || 0) - dt);
  const acc = P.ground ? 60 : P.bounceLock > 0 ? 3 : 22, max = RUN;
  const tvx = wx * max, tvz = wz * max;
  const k = Math.min(1, acc * dt / max);
  P.vel.x += (tvx - P.vel.x) * k; P.vel.z += (tvz - P.vel.z) * k;
  if (im > .1) P.face = Math.atan2(wx, wz);
  if (P.buf > 0 && (P.ground || P.coyote > 0)) { P.vel.y = JUMP; P.ground = false; P.coyote = 0; P.buf = 0; sfx.jump(); if (wz > .15 || P.vel.z > 2) jumpAssist(d); P.plat = null; }
  if (!inp.jumpHeld && !keys.Space && P.vel.y > 3 && !P.bounced && !P.assistJ) P.vel.y -= GRAV * .9 * dt; // short hop
  P.vel.y -= GRAV * dt; P.vel.y = Math.max(P.vel.y, -34);
  P.prevY = P.pos.y;
  if (P.ground && P.plat && P.plat.dx) P.pos.x += P.plat.dx;
  P.pos.addScaledVector(P.vel, dt);
  // landing
  const was = P.ground; P.ground = false;
  for (const p of W.plats) {
    if (!p.solid || Math.abs(p.z - P.pos.z) > p.d / 2 + 2) continue;
    if (!platAt(p, P.pos.x, P.pos.z, was ? .1 : (P.prevY > p.y + .05 || P.coyote <= 0) ? .5 : 0)) continue;
    if (P.prevY >= p.y - .75 && P.pos.y <= p.y + .02 && P.vel.y <= 0) { // forgiving: edges and slightly-low landings still count
      P.pos.y = p.y; P.ground = true; P.plat = p; P.bounced = false; P.assistJ = false; P.target = null; if (!was && !platAt(p, P.pos.x, P.pos.z, 0)) { P.pos.x = clamp(P.pos.x, p.x - (p.cw || p.w) / 2 + .2, p.x + (p.cw || p.w) / 2 - .2); P.pos.z = clamp(P.pos.z, p.z - p.d / 2 + .2, p.z + p.d / 2 - .2); }
      if (!was && P.vel.y < -6) { sfx.land(); P.squash = .2; }
      P.vel.y = 0;
      if (p.kind === 'bounce') { P.vel.y = 17.5; P.ground = false; P.bounced = true; sfx.boing(); p.squish = .3; P.squash = .25;
        let nx = null; for (const q of W.plats) if (q !== p && q.z - q.d / 2 > p.z + p.d / 2 - .1 && (!nx || q.z < nx.z)) nx = q;
        if (nx && nx.z - p.z < 16) { const ty = nx.y + (nx.kind === 'bounce' ? 0 : 0), dh = ty - p.y, disc = 17.5 * 17.5 - 4 * 13 * dh;
          if (disc > 0) { const ft = (17.5 + Math.sqrt(disc)) / 26, tz = nx.kind === 'bounce' ? nx.z : nx.z - nx.d / 2 + 2.2;
            const a = Math.max(.65, d.assist); P.vel.z = lerp(P.vel.z, (tz - P.pos.z) / ft, a); P.vel.x = lerp(P.vel.x, (nx.x - P.pos.x) / ft, a); P.target = null; P.bounceLock = ft * .8; } } }
      if (p.cr && p.cr.t < 0) { p.cr.t = 0; sfx.crack(); }
      break;
    }
  }
  if (P.ground) P.coyote = .2; else P.coyote -= dt;
  if (P.ground && P.plat && P.plat.kind !== 'bounce' && !P.plat.cr) { const sp = P.plat, hw = (sp.cw || sp.w) / 2; P.safe = { p: sp, x: clamp(P.pos.x, sp.x - hw + Math.min(.8, hw * .5), sp.x + hw - Math.min(.8, hw * .5)), z: clamp(P.pos.z, sp.z - sp.d / 2 + Math.min(.8, sp.d * .25), sp.z + sp.d / 2 - Math.min(.8, sp.d * .25)) }; }
  if (SAVE.diff === 'easy' && P.safe && !P.ground && !P.vine && !P.zip && !P.dead && P.vel.y < 0 && P.pos.y < P.safe.p.y - 3 && !W.plats.some(q => q.solid && q.y < P.pos.y && platAt(q, P.pos.x, P.pos.z, .4))) { // easy mode: you can't fall – a bubble lifts you back
    burst(P.pos.x, P.pos.y + 1, P.pos.z, '#bff6ff', 22, 4); P.pos.set(P.safe.x, P.safe.p.y + .02, P.safe.z); P.vel.set(0, 0, 0); P.ground = true; P.plat = P.safe.p; P.prevY = P.pos.y; P.coyote = .2; P.inv = Math.max(P.inv || 0, .8); burst(P.pos.x, P.pos.y + 1, P.pos.z, '#bff6ff', 28, 3.5); sfx.boing(); }
  { let lp = null; if (!P.ground && !P.vine && !P.zip) for (const p of W.plats) { if (!p.solid || p.y > P.pos.y + .05 || !platAt(p, P.pos.x, P.pos.z, .3)) continue; if (!lp || p.y > lp.y) lp = p; }
    landRing.visible = !!lp; if (lp) { landRing.position.set(P.pos.x, lp.y + .04, P.pos.z); const h = clamp((P.pos.y - lp.y) / 6, 0, 1); landRing.scale.setScalar(1.3 - h * .5); landRing.material.opacity = .7 - h * .35; } }
  if (!P.ground && was === true) P.plat = null;
  // grab vine (airborne)
  if (!P.ground) {
    const hand = V1.set(P.pos.x, P.pos.y + 1.6, P.pos.z);
    if (P.target) { const tv = P.target, ty = clamp(hand.y, tv.A.y - tv.len, tv.A.y - 2.2); V2.set(tv.A.x - hand.x, ty - hand.y, tv.A.z - hand.z); const dd = V2.length();
      if (dd < 5 && dd > .2) { P.vel.addScaledVector(V2.normalize(), 22 * d.assist * dt); } }
    for (const v of W.vines) { if (v.cool > 0) continue;
      const A = v.A, B = V2.set(A.x, A.y - v.len, A.z);
      const t = clamp((hand.y - B.y) / (A.y - B.y), 0, 1); V3.set(lerp(B.x, A.x, t), lerp(B.y, A.y, t), lerp(B.z, A.z, t));
      if (V3.distanceTo(hand) < d.grab && hand.y < A.y - 2) { grabVine(v); return; } }
    for (const zl of W.zips) { V3.copy(zl.a); const hy = P.pos.y + 1.8 - zl.a.y; if (V3.distanceTo(V1.set(P.pos.x, P.pos.y + 1.8, P.pos.z)) < d.grab + .6 || (Math.hypot(P.pos.x - zl.a.x, P.pos.z - zl.a.z) < 3.1 && hy > -2.8 && hy < 1.2)) { P.zip = zl; P.zipT = 0; P.zipV = Math.max(6, P.vel.length()); sfx.zip(); return; } }
  }
  if (P.pos.y < W.hazY + 1.2) fell();
}
function grabVine(v) { landRing.visible = false;
  P.vine = v; P.target = null; const hand = V1.set(P.pos.x, P.pos.y + 1.78, P.pos.z); P.ropeL = Math.max(3, hand.distanceTo(v.A));
  P.vel.z = Math.max(P.vel.z, 5.5); sfx.grab(); buzz(12);
}
function releaseVine() {
  const v = P.vine, d = D(); P.vine = null; v.cool = .6; P.ground = false; P.bounced = false;
  const i = W.vines.indexOf(v), nx = W.vines[i + 1];
  let target = null;
  if (nx && nx.z - v.z < 12) target = V2.set(nx.A.x, nx.A.y - nx.len * .62, nx.A.z);
  else { // landing platform ahead
    let best = null; for (const p of W.plats) if (p.z - p.d / 2 > v.z && (!best || p.z < best.z)) best = p;
    if (best) target = V2.set(best.x, best.y + 1.2, best.z - best.d / 2 + 2.2);
  }
  const vz0 = Math.max(P.vel.z, 0);
  P.target = (nx && nx.z - v.z < 12) ? nx : null;
  if (target && P.vel.z > -1) {
    const t = .62, hand = V1.set(P.pos.x, P.pos.y + 1.6, P.pos.z);
    const nvx = (target.x - hand.x) / t, nvz = (target.z - hand.z) / t, nvy = (target.y - hand.y + .5 * GRAV * t * t) / t;
    const a = d.assist; P.vel.x = lerp(P.vel.x, nvx, a); P.vel.z = lerp(vz0 + 2, nvz, a); P.vel.y = lerp(Math.max(P.vel.y, 5) + 3, nvy, a);
  } else { P.vel.y = Math.max(P.vel.y, 5) + 3; P.vel.z += 2; }
  sfx.whoosh();
}

/* ================= enemies, collectibles, projectiles ================= */
const stones = [];
const stoneMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(.16, 0), new THREE.MeshStandardMaterial({ color: C('#8a8070'), roughness: .9 }));
function throwStone() { ZCL.thrT = .55;
  if (P.throwCD > 0 || state !== 'play' || P.dead) return; P.throwCD = .35;
  const m = stoneMesh.clone(); handPos(V1); m.position.copy(V1); W.group.add(m);
  const dir = new THREE.Vector3(Math.sin(P.face), .12, Math.cos(P.face)).normalize();
  // aim assist toward nearest enemy in front
  let best = null, bd = 18; for (const e of W.enemies) { if (!e.alive) continue; V2.copy(e.g.position).sub(V1); const dd = V2.length(); if (dd < bd && V2.normalize().dot(dir) > .6) { bd = dd; best = V2.clone(); } }
  if (!best && BOSS && !BOSS.dead && BOSS.awake) { V2.copy(BOSS.hit).add(V3.set(0, .8, 0)).sub(V1); if (V2.length() < 26) best = V2.clone(); }
  if (best) dir.copy(best).add(V3.set(0, .1, 0)).normalize();
  stones.push({ m, v: dir.multiplyScalar(24), life: 1.3 }); sfx.throw();
}
function updateEnemies(dt) {
  const d = D();
  for (const e of W.enemies) {
    if (!e.alive) { if (e.g.visible) { e.g.scale.multiplyScalar(1 - dt * 5); if (e.g.scale.x < .05) e.g.visible = false; } continue; }
    if (e.type === 'snake') {
      e.ph += dt * 1.8 * d.enemy; const hx = e.cx + Math.sin(e.ph * .6) * e.range, dir = Math.cos(e.ph * .6);
      e.x = hx; e.g.position.set(0, 0, 0);
      const sg = dir > 0 ? 1 : -1; e.segs.forEach((s, i) => { s.position.set(hx - sg * i * .27, e.y + .22 + (i === 0 ? .16 : 0), e.z + Math.sin(e.ph * 5 - i * .8) * .16 * Math.min(1, i)); });
      e.segs[0].rotation.y = sg > 0 ? Math.PI / 2 : -Math.PI / 2;
      const hp = e.segs[0].position; e.hit = hp;
    } else {
      e.ph += dt; const toP = V1.set(P.pos.x, P.pos.y + 1, P.pos.z);
      const home = V2.set(e.hx + Math.sin(e.ph * 1.3) * 2, e.hy + Math.sin(e.ph * 2.1) * .6, e.hz + Math.cos(e.ph) * 1.5);
      if (!e.p) e.p = home.clone();
      const chase = toP.distanceTo(e.p) < 11 && state === 'play';
      const tgt = chase ? toP : home; e.p.lerp(tgt, Math.min(1, dt * (chase ? 1.1 * d.enemy : 1.5)));
      e.g.position.copy(e.p); e.g.lookAt(toP.x, e.p.y, toP.z); e.wings.forEach((w, i) => w.rotation.x = Math.sin(W.t * 50 + i) * .8); e.hit = e.p;
    }
    // collisions with player
    const hp = e.hit, dx = hp.x - P.pos.x, dz = hp.z - P.pos.z, dy = hp.y - (P.pos.y + .8);
    if (dx * dx + dz * dz < .9 && Math.abs(dy) < 1.1 && !P.dead) {
      if (P.vel.y < -2 && P.pos.y > hp.y - .2) { killEnemy(e); P.vel.y = 11; P.ground = false; sfx.stomp(); }
      else hurt(V1.set(-dx * 2, 5, -dz * 2 - 1.2));
    }
  }
  for (let i = stones.length - 1; i >= 0; i--) {
    const s = stones[i]; s.v.y -= 9 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 10; s.life -= dt; let hit = false;
    for (const e of W.enemies) if (e.alive && e.hit && s.m.position.distanceTo(e.hit) < .8) { e.hp--; hit = true; burst(e.hit.x, e.hit.y, e.hit.z, '#ffffff', 8, 3); if (e.hp <= 0) killEnemy(e); else sfx.hit(); break; }
    if (hit || s.life <= 0) { W.group.remove(s.m); stones.splice(i, 1); }
  }
}
function killEnemy(e) { if (Math.random() < .6) gest(Math.random() < .5 ? 'g_cocky' : 'g_happy', 1.4); e.alive = false; burst(e.hit.x, e.hit.y, e.hit.z, e.type === 'snake' ? '#7fe05a' : '#ffd21f', 18, 5); sfx.pop(); P.fruit += 2; toast('+2 🥭', 700); updateHud(); }

function updateCollect(dt, t) {
  const fm = W.fruitMesh, fl = W.fruitLeaf, hx = P.pos.x, hy = P.pos.y + 1, hz = P.pos.z;
  for (let i = 0; i < W.fruits.length; i++) {
    const f = W.fruits[i];
    if (!f.got) { const dx = f.x - hx, dy = f.y - hy, dz = f.z - hz; if (dx * dx + dy * dy + dz * dz < 1.6 && !P.dead) { f.got = true; P.fruit++; sfx.fruit(); burst(f.x, f.y, f.z, '#ffb040', 6, 2.5); updateHud(); } }
    if (f.got) { tmpO.scale.setScalar(0); } else { tmpO.scale.setScalar(1); }
    tmpO.position.set(f.x, f.y + Math.sin(t * 2.4 + f.ph) * .12, f.z); tmpO.rotation.set(0, t * 2 + f.ph, 0); tmpO.updateMatrix(); fm.setMatrixAt(i, tmpO.matrix); fl.setMatrixAt(i, tmpO.matrix);
  }
  fm.instanceMatrix.needsUpdate = fl.instanceMatrix.needsUpdate = true;
  for (const l of W.letters) {
    if (l.got) continue; l.spr.position.y = l.y + Math.sin(t * 2 + l.x) * .2;
    if (Math.hypot(l.x - hx, l.spr.position.y - hy, l.z - hz) < 1.5 && !P.dead) { l.got = true; P.letters++; W.group.remove(l.spr); sfx.letter(); burst(l.x, l.y, l.z, '#ffd25e', 26, 4); toast('אות ' + l.ch + '!', 900); updateHud(); }
  }
  for (const c of W.checks) {
    if (!c.on && Math.abs(P.pos.z - c.z) < 3 && Math.abs(P.pos.x - c.x) < 5 && P.ground) { c.on = true; P.cp = new THREE.Vector3(c.x - 2.4, c.y, c.z); c.gem.material.color.set('#7fffd0'); c.gem.material.emissive.set('#20ffa0'); c.gem.material.emissiveIntensity = 2.5; sfx.check(); toast('✔ נקודת שמירה', 1200); }
    c.gem.rotation.y += dt * 2;
  }
  if (W.portal) { W.portal.ring.rotation.z += dt * .4; W.portal.core.material.opacity = .45 + Math.sin(t * 3) * .12;
    const pdx = P.pos.x - W.end.x, pdz = P.pos.z - W.end.z;
    if (state === 'play' && !P.dead && Math.abs(pdx) < 4.2 && pdz > -2.6 && P.pos.y > W.end.y - 2.5) { if (BOSS && !BOSS.dead) { if (pdz > -2.6) { P.pos.z = W.end.z - 2.6; if (P.vel.z > 0) P.vel.z = 0; } if (!W.lockT || W.lockT < t) { W.lockT = t + 2; toast('🔒 🦍👑 → 🪨🪨🪨', 1500); } } else levelDone(); } }
  for (const tip of W.tips) if (!tip.shown && P.pos.z > tip.z) { tip.shown = true; toast(tip.txt, 3200); }
}

/* bursts */
const bursts = [];
function burst(x, y, z, col, n, sp) {
  const pos = new Float32Array(n * 3), vel = []; for (let i = 0; i < n; i++) { pos.set([x, y, z], i * 3); vel.push(new THREE.Vector3((Math.random() - .5) * sp, Math.random() * sp, (Math.random() - .5) * sp)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: HDR(col, 2.2), size: .28, map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.frustumCulled = false; W.group.add(m); bursts.push({ m, vel, life: .8 });
}
function updateBursts(dt) {
  for (let i = bursts.length - 1; i >= 0; i--) { const b = bursts[i]; b.life -= dt; const pa = b.m.geometry.attributes.position;
    for (let k = 0; k < b.vel.length; k++) { b.vel[k].y -= 6 * dt; pa.setXYZ(k, pa.getX(k) + b.vel[k].x * dt, pa.getY(k) + b.vel[k].y * dt, pa.getZ(k) + b.vel[k].z * dt); }
    pa.needsUpdate = true; b.m.material.opacity = Math.max(0, b.life / .8);
    if (b.life <= 0) { W.group.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); bursts.splice(i, 1); } }
}

/* ================= hero animation ================= */
function animateHero(dt, t) {
  const h = HERO; let T;
  const sp = Math.hypot(P.vel.x, P.vel.z);
  if (P.vine) { const sw = clamp(P.vel.z * .06, -.6, .6);
    T = { al: -2.85, ar: -2.85, alz: .05, arz: .05, el: -.1, er: -.1, ll: -.5 + sw, lr: -.2 + sw, sl: .6, sr: .3, lean: -sw * .6 }; }
  else if (P.zip) T = { al: -2.9, ar: -2.6, alz: .1, arz: .2, el: -.1, er: -.2, ll: -1, lr: -.9, sl: .9, sr: .8, lean: .1 };
  else if (!P.ground) { const up = P.vel.y > 0; T = { al: up ? -2.2 : -1.2, ar: up ? -1.6 : -1.0, alz: .6, arz: .6, el: -.6, er: -.6, ll: up ? -1.1 : -.4, lr: up ? .2 : -.2, sl: up ? 1.5 : .6, sr: up ? .5 : .5, lean: .15 }; }
  else if (sp > .5) { P.phase += dt * sp * 1.55; const s = Math.sin(P.phase), am = clamp(sp / RUN, 0, 1);
    T = { al: -s * 1.1 * am, ar: s * 1.1 * am, alz: .15, arz: .15, el: -.4 - .8 * am, er: -.4 - .8 * am, ll: s * 1.0 * am, lr: -s * 1.0 * am, sl: (.2 + Math.max(0, Math.sin(P.phase + 1.6)) * 1.3) * am, sr: (.2 + Math.max(0, -Math.sin(P.phase + 1.6)) * 1.3) * am, lean: .25 * am }; }
  else { const b = Math.sin(t * 2) * .04; T = { al: b, ar: -b, alz: .15, arz: .15, el: -.25, er: -.25, ll: 0, lr: 0, sl: 0, sr: 0, lean: 0 }; }
  const k = Math.min(1, dt * 14); for (const key in T) pose[key] += (T[key] - pose[key]) * k;
  h.armL.rotation.set(pose.al, 0, pose.alz); h.armR.rotation.set(pose.ar, 0, -pose.arz); h.foreL.rotation.x = pose.el; h.foreR.rotation.x = pose.er;
  h.legL.rotation.x = pose.ll; h.legR.rotation.x = pose.lr; h.shinL.rotation.x = pose.sl; h.shinR.rotation.x = pose.sr;
  h.body.rotation.x = pose.lean; h.tail.rotation.x = .5 + Math.min(1, sp / 6) * .6 + Math.sin(t * 9) * .08 * Math.min(1, sp / 4);
  P.squash = Math.max(0, P.squash - dt); const sq = 1 - P.squash * .6; h.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  h.root.position.copy(P.pos); let fy = P.face; if (P.vine || P.zip) fy = 0; if (state === 'title' || state === 'done') fy = Math.PI;
  const df = Math.atan2(Math.sin(fy - h.root.rotation.y), Math.cos(fy - h.root.rotation.y)); h.root.rotation.y += df * Math.min(1, dt * 12); driveZori();
  h.root.visible = !(P.inv > 0 && Math.floor(t * 16) % 2 === 0);
}

/* ================= camera ================= */
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(); const CAMS = { k: 0, air: 0, side: 1, was: 0, fly: 0 };
function updateCamera(dt) {
  // cinematic side view while swinging / flying between branches, smoothly back behind on the ground
  CAMS.air = P.ground ? 0 : CAMS.air + dt; if (P.vine || P.zip) CAMS.fly = 1; else if (P.ground || P.dead) CAMS.fly = 0; const want = !P.dead && (P.vine || P.zip || CAMS.fly || CAMS.air > .95) ? 1 : 0; CAMS.k += (want - CAMS.k) * Math.min(1, dt * (want ? 1.6 : 3.2)); const sk = CAMS.k * CAMS.k * (3 - 2 * CAMS.k);
  if (want && !CAMS.was) CAMS.side = (W.xAt(P.pos.z + 12) - P.pos.x) > .5 ? -1 : 1; CAMS.was = want;
  const back = lerp(P.vine || P.zip ? 9.6 : 7.3, 5.2, sk), up = lerp(P.vine ? 4.2 : 3.6, 2.6, sk);
  const tx = lerp(P.pos.x, W.xAt(P.pos.z + 4), .3);
  V1.set(tx + CAMS.side * 7.2 * sk, Math.max(P.pos.y, (P.cp ? P.cp.y : 0) - 2) + up, P.pos.z - back);
  camPos.lerp(V1, Math.min(1, dt * 4.5));
  V2.set(P.pos.x * .7 + W.xAt(P.pos.z + 10) * .3 - CAMS.side * 1.2 * sk, P.pos.y + 1.4 - .3 * sk, P.pos.z + 6 - 2.5 * sk); if (sk > .02) { let tg = P.vine ? P.vine.A : null; if (!tg && CAMS.fly) { let bd = 14; for (const v of W.vines) { const dz = v.A.z - P.pos.z; if (dz > 1 && dz < bd && Math.abs(v.A.x - P.pos.x) < 6) { bd = dz; tg = v.A; } } } if (tg) { CAMS.tg = CAMS.tg || new THREE.Vector3(); CAMS.tg.lerp(tg, CAMS.tgOK ? Math.min(1, dt * 4) : 1); CAMS.tgOK = 1; V2.lerp(V1.set(CAMS.tg.x, (CAMS.tg.y * .55 + P.pos.y * .45) + .4, CAMS.tg.z), .42 * sk); V1.set(0, 0, 0); } else CAMS.tgOK = 0; }
  camLook.lerp(V2, Math.min(1, dt * 6));
  camera.position.copy(camPos); camera.lookAt(camLook);
  const fov = 60 + clamp(P.vel.length() - 8, 0, 12) * .5; if (Math.abs(camera.fov - fov) > .1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  sun.position.set(P.pos.x + W.T.sunDir[0] * 60, P.pos.y + W.T.sunDir[1] * 60, P.pos.z + W.T.sunDir[2] * 60 - 20); sun.target.position.set(P.pos.x, P.pos.y, P.pos.z + 6);
  sky.position.copy(camera.position); heroLight.position.set(P.pos.x, P.pos.y + 2.5, P.pos.z - 1.5);
}

/* ================= audio ================= */
let AC = null, master = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = SAVE.snd ? .8 : 0; master.connect(AC.destination); } catch (e) { } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, type = 'sine', v = .15, t0 = 0, f2 = 0) { const a = ac(); if (!a) return; const t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + .05); }
let nb = null; function noise(d, v, f, q, type = 'bandpass', t0 = 0, f2 = 0) { const a = ac(); if (!a) return; if (!nb) { nb = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const ch = nb.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
  const t = a.currentTime + t0, s = a.createBufferSource(); s.buffer = nb; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = q; const g = a.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fl).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + d + .05); }
const sfx = {
  jump() { tone(420, .16, 'triangle', .12, 0, 760); }, land() { noise(.12, .2, 300, 1); }, grab() { noise(.1, .25, 2200, 2); tone(520, .08, 'square', .05); },
  whoosh() { noise(.35, .28, 500, 1, 'bandpass', 0, 2600); tone(300, .25, 'sine', .06, 0, 700); }, boing() { tone(180, .4, 'sine', .25, 0, 640); tone(360, .3, 'triangle', .08, .02, 900); },
  fruit() { tone(880 + Math.random() * 80, .1, 'triangle', .1); tone(1320, .12, 'sine', .07, .05); }, letter() { [660, 880, 1100, 1320].forEach((f, i) => tone(f, .25, 'triangle', .12, i * .07)); },
  hurt() { tone(220, .3, 'sawtooth', .1, 0, 90); }, splash() { noise(.6, .35, 900, .6, 'lowpass', 0, 200); }, check() { [523, 659, 784].forEach((f, i) => tone(f, .3, 'sine', .12, i * .1)); },
  chomp() { tone(140, .18, 'square', .14, 0, 60); noise(.09, .35, 900, 1.2); noise(.06, .3, 2400, 2, 'bandpass', .05); },
  zip() { noise(1.2, .1, 3000, 4); tone(600, .2, 'square', .04, 0, 300); }, crack() { noise(.25, .3, 700, 1.5); }, throw() { noise(.12, .2, 1600, 1, 'bandpass', 0, 600); },
  hit() { tone(700, .08, 'square', .08, 0, 300); }, pop() { tone(300, .2, 'triangle', .15, 0, 900); noise(.15, .2, 2000, 1); }, stomp() { tone(160, .2, 'sine', .25, 0, 60); noise(.1, .2, 500, 1); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .4, 'triangle', .13, i * .12)); tone(1568, .8, 'sine', .08, .6); }, lose() { [392, 330, 262].forEach((f, i) => tone(f, .4, 'triangle', .12, i * .2)); },
  thunder() { noise(2.2, .5, 400, .5, 'lowpass', 0, 60); }
};
const ZA = { ac, music: { on: false, t: 0, step: 0 }, startMusic(cfg) { if (!ac()) return; Object.assign(ZA.music, cfg || {}); if (ZA.music.on) return; ZA.music.on = true; ZA.music.t = AC.currentTime + .1; }, stopMusic() { ZA.music.on = false; ZA.music.seq = null; } };
const MUS = makeMusic2(ZA, { get mute() { return !SAVE.snd; } }, ZORI_TH); let ZBUS = null, ZNB = null;
setInterval(() => { const M = ZA.music; if (!AC || !M.on || !M.seq) return; if (!ZBUS || ZBUS.context !== AC) { ZBUS = AC.createGain(); ZBUS.gain.value = .6; ZBUS.connect(master); ZNB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const ch = ZNB.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; } M.seq(AC, ZBUS, ZNB, M); }, 50);
let musSt = ''; addEventListener('pointerdown', () => ac(), { passive: true });
function musTick() { if (!AC) return; const st = (SAVE.snd ? '' : 'mute:') + (state === 'play' || state === 'pause' ? 'play:' + (W && W.L ? W.L.th : 'sunrise') : state === 'done' || state === 'over' ? 'end' : 'title');
  if (st !== musSt) { musSt = st; if (st === 'end') MUS.stop(); else if (!SAVE.snd) MUS.stop(); else if (st === 'title') MUS.play('title', 1); else MUS.play(W.L.th in ZORI_TH ? W.L.th : 'sunrise', 2); }
  if (st.startsWith('play') && SAVE.snd) MUS.level(state === 'pause' ? 0 : (W.len && P.pos.z / W.len > .72) || P.lives <= 1 ? 3 : 2); }
function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } }

/* ================= UI ================= */
function showScreens() {
  $('title').hidden = state !== 'title'; $('map').hidden = state !== 'map';
  $('hud').hidden = !(state === 'play' || state === 'pause'); $('touch').hidden = !(state === 'play' && isTouch);
  $('pause').hidden = state !== 'pause'; $('done').hidden = state !== 'done'; $('over').hidden = state !== 'over';
}
function updateHud() {
  if (!W) return; const d = D(); $('hHearts').textContent = '❤️'.repeat(Math.max(0, P.hearts)) + '🤍'.repeat(Math.max(0, d.hearts - P.hearts));
  $('hLives').textContent = '×' + P.lives; $('hFruit').textContent = P.fruit + '/' + W.fruitTotal;
  [...$('hLet').children].forEach((el, i) => el.classList.toggle('on', !!(W.letters[i] && W.letters[i].got)));
}
let toastT = 0; function toast(m, ms) { const el = $('toast'); el.textContent = m; el.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => el.style.opacity = 0, ms || 1400); }
function flashBanner() { const b = $('banner'); b.style.opacity = 1; setTimeout(() => b.style.opacity = 0, 2400); }
function flashHurt() { const h = $('hurt'); h.style.transition = 'none'; h.style.opacity = .9; requestAnimationFrame(() => { h.style.transition = 'opacity .5s'; h.style.opacity = 0; }); }
function levelDone() {
  state = 'done'; sfx.win(); buzz([30, 40, 30, 40, 60]);
  const fr = P.fruit / Math.max(1, W.fruitTotal), stars = 1 + (P.letters >= 4 ? 1 : 0) + (fr >= .7 ? 1 : 0);
  const k = curLevel + 1, prev = SAVE.stars[k] || 0; SAVE.stars[k] = Math.max(prev, stars); SAVE.unlocked = Math.max(SAVE.unlocked, Math.min(LEVELS.length, k + 1)); save();
  $('doneT').textContent = curLevel === LEVELS.length - 1 ? '🏆 סיימת את המסע!' : 'שלב ' + k + ' הושלם!';
  $('dF').textContent = P.fruit + '/' + W.fruitTotal; $('dL').textContent = P.letters + '/4'; $('dT').textContent = Math.floor(P.time / 60) + ':' + String(Math.floor(P.time % 60)).padStart(2, '0');
  $('dHint').textContent = stars < 3 ? (P.letters < 4 ? '⭐ אספו את כל 4 האותיות לכוכב נוסף' : '') + (fr < .7 ? (P.letters < 4 ? ' · ' : '') + '⭐ אספו 70% מהפירות לכוכב נוסף' : '') : 'מושלם! 3 כוכבים';
  $('nextBtn').hidden = curLevel >= LEVELS.length - 1;
  const st = [...$('doneS').children]; st.forEach(s => s.classList.remove('on')); st.forEach((s, i) => { if (i < stars) setTimeout(() => { s.classList.add('on'); tone(700 + i * 200, .2, 'triangle', .12); }, 400 + i * 350); });
  showScreens();
}
function renderMap() {
  $('lvGrid').innerHTML = LEVELS.map((L, i) => { const T = THEMES[L.th], st = SAVE.stars[i + 1] || 0, lock = i + 1 > SAVE.unlocked;
    return `<button class="lv${lock ? ' lock' : ''}" data-i="${i}" style="background:${T.grad}"><span class="n">${i + 1}</span><span class="ic">${T.ic}</span><b>${L.nm || T.name}</b><span class="st">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</span></button>`; }).join('');
}
$('lvGrid').onclick = e => { const b = e.target.closest('.lv'); if (!b || b.classList.contains('lock')) { if (b) toast('🔒 סיימו את השלב הקודם', 1200); return; } ac(); sfx.jump(); startLevel(+b.dataset.i); };
$('playBtn').onclick = () => { ac(); sfx.jump(); renderMap(); state = 'map'; showScreens(); };
$('mapBack').onclick = () => { state = 'title'; showScreens(); };
function syncDiff() { [...$('diffSeg').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.d === SAVE.diff)); }
$('diffSeg').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; SAVE.diff = b.dataset.d; save(); syncDiff(); sfx.fruit(); };
syncDiff();
const QL = { ultra: 'אולטרה', high: 'גבוהה', low: 'חסכונית' };
function syncBtns() { const s = SAVE.snd ? '🔊 צלילים' : '🔇 שקט', q = '✨ ' + QL[Q]; $('sndBtn').textContent = s; $('sndBtn2').textContent = s; $('qBtn').textContent = q; $('qBtn2').textContent = q; if (master) master.gain.value = SAVE.snd ? .8 : 0; }
const toggleSnd = () => { SAVE.snd = !SAVE.snd; save(); ac(); syncBtns(); };
const toggleQ = () => { Q = { ultra: 'high', high: 'low', low: 'ultra' }[Q]; SAVE.q = Q; save(); applyQuality(); syncBtns(); };
$('sndBtn').onclick = toggleSnd; $('sndBtn2').onclick = toggleSnd; $('qBtn').onclick = toggleQ; $('qBtn2').onclick = toggleQ;
$('pBtn').onclick = () => { if (state === 'play') { state = 'pause'; showScreens(); } };
$('resBtn').onclick = () => { state = 'play'; showScreens(); last = performance.now(); };
$('rstBtn').onclick = () => startLevel(curLevel);
$('toMap').onclick = () => { renderMap(); state = 'map'; showScreens(); };
$('nextBtn').onclick = () => startLevel(Math.min(LEVELS.length - 1, curLevel + 1));
$('againBtn').onclick = () => startLevel(curLevel);
$('mapBtn2').onclick = () => { renderMap(); state = 'map'; showScreens(); };
$('retryBtn').onclick = () => startLevel(curLevel);
$('mapBtn3').onclick = () => { renderMap(); state = 'map'; showScreens(); };
$('keysTxt').textContent = isTouch ? '' : 'מקשים: חיצים / WASD · רווח – קפיצה · F – זריקה · P – הפסקה';
if (window.parent !== window) { ['homeT', 'homeP'].forEach(id => { $(id).hidden = false; $(id).onclick = () => { try { if (AC) AC.suspend(); } catch (e) { } window.parent.postMessage('skyplay-home', '*'); }; }); }
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') { state = 'pause'; showScreens(); } });

/* input */
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space') { if (!e.repeat) inp.jump = true; e.preventDefault(); } if (e.code === 'KeyF' || e.code === 'KeyJ') throwStone(); if (e.code === 'KeyP' || e.code === 'Escape') { if (state === 'play') { state = 'pause'; showScreens(); } else if (state === 'pause') { state = 'play'; showScreens(); } } if (e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; });
(() => { const joy = $('joy'), th = $('thumb'); let id = null, cx = 0, cy = 0;
  const mv = e => { let dx = e.clientX - cx, dy = e.clientY - cy; const m = Math.hypot(dx, dy), mx = 50; if (m > mx) { dx *= mx / m; dy *= mx / m; } th.style.transform = `translate(${dx}px,${dy}px)`; inp.x = dx / mx; inp.y = dy / mx; };
  joy.addEventListener('pointerdown', e => { id = e.pointerId; joy.setPointerCapture(id); const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; mv(e); ac(); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
  const end = e => { if (e.pointerId === id) { id = null; inp.x = inp.y = 0; th.style.transform = ''; } }; joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  const bj = $('bJump'); bj.addEventListener('pointerdown', e => { e.preventDefault(); inp.jump = true; inp.jumpHeld = true; bj.classList.add('on'); ac(); });
  const ju = () => { inp.jumpHeld = false; bj.classList.remove('on'); }; bj.addEventListener('pointerup', ju); bj.addEventListener('pointercancel', ju);
  const bt = $('bThrow'); bt.addEventListener('pointerdown', e => { e.preventDefault(); throwStone(); bt.classList.add('on'); }); bt.addEventListener('pointerup', () => bt.classList.remove('on'));
})();

/* ================= loop ================= */
let last = performance.now(), flashK = 0, nextBolt = 6;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; musTick();
  if (W) {
    W.t = (W.t || 0) + dt;
    skyMat.uniforms.time.value = W.t;
    if (state === 'play') { const sub = 3; for (let i = 0; i < sub; i++) step(dt / sub); updateEnemies(dt); updateCollect(dt, W.t); updateBoss(dt, W.t); } else bossBar();
    for (const v of W.vines) { v.cool = Math.max(0, v.cool - dt); updateVineShape(v, W.t); }
    for (const p of W.plats) if (p.cap && p.squish > 0) { p.squish -= dt; p.cap.scale.y = .55 * (1 - Math.sin(p.squish / .3 * Math.PI) * .35); }
    updateCrocs(dt, W.t); if (W.waterU) W.waterU.value = W.t; if (W.lavaTex) W.lavaTex.offset.y -= dt * .02; if (W.fallTex) W.fallTex.offset.y += dt * 1.4;
    updateParticles(dt, W.t); updateBursts(dt); animateHero(dt, W.t); updateCamera(dt);
    if (W.T.extra === 'storm') { nextBolt -= dt; if (nextBolt <= 0) { nextBolt = 5 + Math.random() * 7; flashK = 1; setTimeout(() => sfx.thunder(), 300 + Math.random() * 900); } }
    flashK = Math.max(0, flashK - dt * 3); grade.uniforms.uFlash.value = flashK * .35;
  }
  if (window.__artCam) window.__artCam(camera);
  composer.render();
}

/* ================= resize / quality ================= */
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h); const pr = renderer.getPixelRatio(); fxaa.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr)); camera.aspect = w / h; camera.updateProjectionMatrix(); }
function applyQuality() {
  const dpr = devicePixelRatio || 1, pr = Q === 'ultra' ? Math.min(dpr, 2) : Q === 'high' ? Math.min(dpr, 1.5) : Math.min(dpr, 1);
  renderer.setPixelRatio(pr); composer.setPixelRatio(pr);
  const sh = Q !== 'low'; if (renderer.shadowMap.enabled !== sh) { renderer.shadowMap.enabled = sh; scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); }
  const ms = Q === 'ultra' ? 2048 : 1024; if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  bloom.enabled = Q !== 'low'; resize();
}
addEventListener('resize', resize);
applyQuality(); syncBtns();
// backdrop for the title screen: level 1 scenery
buildLevel(0); P.cp = W.spawn.clone(); respawn(true);
camPos.set(P.pos.x, 4, P.pos.z - 9);
state = 'title'; showScreens();
requestAnimationFrame(frame);
setTimeout(() => { $('loading').hidden = true; }, 300);
window.__zoriOK = true;
window.__z = { ZCL, gest, startLevel, respawn, grabVine, P, get W() { return W; }, get state() { return state; }, keys, inp, releaseVine, step, get BOSS() { return BOSS; }, get state() { return state; }, SAVE, updateCollect };
