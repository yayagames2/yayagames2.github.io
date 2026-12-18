import { THREE, $, V3, C, clamp, lerp, rnd, rng, T, EN, isTouch, store, engine, studioEnv, std, cnv, ctex, particles, audio, toast, ICO, hubButtons, soundButton, qualityButton } from '../lib/kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { carMerged } from '../lib/carkit.js';
import { glbCar, preloadGlbCars } from '../lib/glbcar.js';
preloadGlbCars();
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeMusic2 } from '../lib/music2.js';
import { CHASE as CHASE_TH } from '../lib/music-themes.js';

const S = store('chase-save', { stars: {}, side: 'rob', lvl: { rob: 0, cop: 0 }, car: { rob: 0, cop: 0 }, tut: 0, cash: 0, owned: null });
if (!Array.isArray(S.owned)) { S.owned = [0, 1]; if (S.car && S.car.rob > 1) S.owned.push(S.car.rob); }   // keep whatever car the player already drove
const E = engine(S, { fov: 62, far: 560, bloom: [.62, .55, .78], exposure: 1.25, vignette: .38, sat: 1.18 });
const { scene, camera, renderer } = E; studioEnv(E, '#4a5aa8', '#06070e', .35);
const A = audio(S); const FX = particles(E, 2600), FXA = particles(E, 1600, true); const MUS = makeMusic2(A, S, CHASE_TH);
addEventListener('pointerdown', () => { if (G.state === 'title' && !A.music.on) MUS.play('title', 1); });
/* ---- sound effects: coin bling, cash-register drawer, police radio voice ---- */
function sfxRaw(fn) { if (S.mute) return; const AC = A.ac && A.ac(); if (!AC) return; fn(AC, AC.currentTime + .01); }
function tn(AC, t, f, d, ty, v, f2) { const o = AC.createOscillator(), g = AC.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .05); }
function nzb(AC, t, d, type, f, q, v) { const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(); s.buffer = b; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = AC.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fl).connect(g).connect(AC.destination); s.start(t); }
const sfxBling = () => sfxRaw((AC, t) => { [2093, 2637, 3136, 4186].forEach((f, i) => { tn(AC, t + i * .055, f * (1 + (Math.random() - .5) * .01), .5, 'sine', .07); tn(AC, t + i * .055, f * 2.4, .14, 'sine', .02); }); nzb(AC, t, .25, 'highpass', 9000, 1, .04); });
const sfxCoin = () => sfxRaw((AC, t) => { tn(AC, t, 2637, .28, 'sine', .05); tn(AC, t + .04, 3520, .3, 'sine', .04); nzb(AC, t, .08, 'bandpass', 6500, 3, .05); });
const sfxRegister = () => sfxRaw((AC, t) => { // keys clack, drawer slides out with a thump, the bell rings, coins jingle
  [0, .06, .12].forEach(k => nzb(AC, t + k, .03, 'bandpass', 2200, 4, .12)); nzb(AC, t + .2, .28, 'lowpass', 900, .8, .18); tn(AC, t + .2, 140, .18, 'triangle', .1, 70); nzb(AC, t + .46, .06, 'lowpass', 400, 1, .22);
  [[2793, .5], [4186, .5]].forEach(([f, v], i) => { tn(AC, t + .24 + i * .1, f, 1.1, 'sine', .09 * v * 2); tn(AC, t + .24 + i * .1, f * 2.76, .35, 'sine', .025); });
  for (let k = 0; k < 7; k++) { const tt = t + .5 + k * .045 + Math.random() * .02; tn(AC, tt, 2400 + Math.random() * 2600, .12, 'sine', .03); nzb(AC, tt, .03, 'highpass', 7000, 1, .03); } });
let voices = []; const loadVoices = () => { try { voices = speechSynthesis.getVoices() || []; } catch (e) { } }; if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function radioVoice(txt) { if (S.mute || !('speechSynthesis' in window)) return; const lang = EN ? 'en' : 'he'; if (!voices.length) loadVoices(); const v = voices.find(x => x.lang && x.lang.toLowerCase().startsWith(lang)); if (!v) return;
  const st = A.loop('radio'); sfxRaw((AC, t) => { tn(AC, t, 1400, .09, 'square', .03); nzb(AC, t, .12, 'bandpass', 2000, 2, .09); }); if (!st) A.loopOn('radio', 'bandpass', 1900, 1.4, 0); const L = A.loop('radio'); if (L) L.g.gain.value = .045;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt.replace(/[^\p{L}\p{N}\s,.!?'’״-]/gu, ' ')); u.voice = v; u.lang = v.lang; u.rate = 1.12; u.pitch = .72; u.volume = 1;
    u.onend = u.onerror = () => { const l2 = A.loop('radio'); if (l2) l2.g.gain.value = 0; sfxRaw((AC, t) => { nzb(AC, t, .16, 'bandpass', 2200, 2, .1); tn(AC, t + .05, 1000, .08, 'square', .025); }); }; setTimeout(() => speechSynthesis.speak(u), 180); } catch (e) { } }
function radioQuiet() { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { } const l = A.loop('radio'); if (l) l.g.gain.value = 0; }
const TAU = Math.PI * 2; const wrapPi = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const LOW = S.q === 'low';

/* ================= DATA ================= */
const CARS = {
  rob: [{ n: 'Ember GT', k: 'g:ember', price: 0, d: T('קופה חזקה עם כנף – מאוזנת', 'Strong winged coupe – balanced'), max: 35, acc: 15, grip: 7, turn: 2.35, mass: 1.2, hp: 120 },
    { n: 'Pixie', k: 'g:pixie', price: 0, d: T('קטנה וזריזה – פונה הכי חד', 'Small and nimble – sharpest turns'), max: 34, acc: 15.5, grip: 8, turn: 2.55, mass: .9, hp: 90 },
    { n: 'Kaze 86', k: 'g:kaze', price: 8000, d: T('קלאסית ומחליקה – כיף בפניות', 'Classic and slidey – fun in turns'), max: 35.5, acc: 15, grip: 6.2, turn: 2.45, mass: 1, hp: 100 },
    { n: 'Rally X', k: 'g:rally', price: 15000, d: T('ראלי כבדה – מעיפה ניידות', 'Heavy rally car – knocks cops aside'), max: 33, acc: 14, grip: 7.6, turn: 2.2, mass: 1.6, hp: 170 },
    { n: 'Viper', k: 'g:viper', price: 30000, d: T('סופרקאר – מהירה מאוד', 'Supercar – very fast'), max: 37.5, acc: 16.5, grip: 6.4, turn: 2.45, mass: .95, hp: 95 },
    { n: 'Volt', k: 'g:volt', price: 50000, d: T('היפרקאר חשמלית – הכי מהירה', 'Electric hypercar – the fastest'), max: 38.5, acc: 17, grip: 6.6, turn: 2.4, mass: 1, hp: 100 }],
  cop: [{ n: 'Cruiser', k: 'police', c: '#ffffff', d: T('ניידת מאוזנת ויציבה', 'Balanced, steady patrol car'), max: 35, acc: 14.5, grip: 7, turn: 2.3, mass: 1.3, hp: 140 },
    { n: 'Interceptor', k: 'policeS', c: '#ffffff', d: T('ספורטיבית ומהירה במיוחד', 'Sporty and extra fast'), max: 38, acc: 16.5, grip: 6.4, turn: 2.4, mass: 1.1, hp: 110 },
    { n: 'Bulldog', k: 'policeV', c: '#ffffff', d: T('ג׳יפ ענק – מתנגשת הכי חזק', 'Huge SUV – hits the hardest'), max: 33, acc: 13, grip: 8, turn: 2.1, mass: 1.9, hp: 220 }],
};
const LV = {
  rob: [{ bags: 6, time: 210, heat: 1, maxH: 2, patrol: 2, spikes: 1, block: 0 }, { bags: 8, time: 240, heat: 1, maxH: 3, patrol: 2, spikes: 1, block: 0 }, { bags: 10, time: 270, heat: 2, maxH: 4, patrol: 3, spikes: 1, block: 0 },
    { bags: 12, time: 300, heat: 2, maxH: 4, patrol: 3, spikes: 1, block: 1 }, { bags: 14, time: 330, heat: 3, maxH: 5, patrol: 4, spikes: 1, block: 1 }, { bags: 16, time: 360, heat: 3, maxH: 5, patrol: 4, spikes: 1, block: 1 }],
  cop: [{ rob: 1, time: 120, rmax: 26, hp: 80 }, { rob: 1, time: 110, rmax: 27.5, hp: 100 }, { rob: 2, time: 180, rmax: 28, hp: 100 }, { rob: 2, time: 170, rmax: 29.5, hp: 120 }, { rob: 3, time: 240, rmax: 30, hp: 120 }, { rob: 3, time: 230, rmax: 31.5, hp: 140 }],
};
const COPCAR = { max: 32, acc: 13.5, grip: 7, turn: 2.3, mass: 1.35, hp: 999 }, CIVCAR = { max: 15, acc: 8, grip: 8, turn: 2.0, mass: .8, hp: 999 };
const CIVS = [['sedan', '#d8dce8'], ['sedan', '#2a5ad8'], ['taxi', '#ffc81a'], ['van', '#f4f4f4'], ['sedan', '#c8202a'], ['suv', '#2a2a32'], ['sedan', '#3a8a5a'], ['van', '#5a7ab8'], ['suv', '#8a8a96'], ['taxi', '#ffc81a'], ['sedan', '#ff8a2a'], ['sedan', '#6a3a8a']];

/* ================= CITY ================= */
const NB = 8, P = 52, W = 16, HW = W / 2, O = NB * P / 2, LANE = 3.9, EDGE = O + HW;
const RW = rng(77); const blocks = []; const PARKS = new Set(['3,3', '1,5', '6,1', '5,6', '2,1', '6,4']);
for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) { const x0 = i * P - O + HW, z0 = j * P - O + HW; blocks.push({ i, j, x0, x1: x0 + P - W, z0, z1: z0 + P - W, park: PARKS.has(i + ',' + j), trees: [] }); }
const blockAt = (i, j) => i >= 0 && j >= 0 && i < NB && j < NB ? blocks[i * NB + j] : null;
const nodeP = (i, j) => [i * P - O, j * P - O];
function solidAt(x, z) { const i = Math.floor((x + O) / P), j = Math.floor((z + O) / P); const b = blockAt(i, j); if (!b) return Math.abs(x) > EDGE || Math.abs(z) > EDGE; if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false; return !b.park; }
const nearNode = (x, z) => [clamp(Math.round((x + O) / P), 0, NB), clamp(Math.round((z + O) / P), 0, NB)];
// the bank: block (4,2), its doors face the street at z = -52; drive onto the gold pad to deposit
const BANKB = blockAt(4, 2), BANK = { x: (BANKB.x0 + BANKB.x1) / 2, z: 3 * P - O, door: [(BANKB.x0 + BANKB.x1) / 2, BANKB.z1 - 3.4], r: 9.5 };
// traffic lights at every crossing: axis 0 = traffic along x, axis 1 = along z. 16 s cycle, each node offset.
const DIRS0 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const SIG_T = 16, sigOff = (i, j) => ((i * 5 + j * 3) % 8) * 2;
function sig(i, j, axis, t = gt) { const p = (t + sigOff(i, j)) % SIG_T, q = axis ? (p + 8) % SIG_T : p; return q < 6.3 ? 'g' : q < 8 ? 'y' : 'r'; }
const LIMIT = 90;   // km/h shown on the speedo
const kmh = v => Math.abs(v) * 3.6 * 1.3;
// speed cameras: fixed spots on the side of the road
const CAMS = (() => { const R = rng(4242), out = []; while (out.length < 9) { const along = R() < .5, L = 1 + Math.floor(R() * (NB - 1)), s = Math.floor(R() * NB), u = s * P - O + P / 2, side = R() < .5 ? -1 : 1;
  const x = along ? L * P - O + side * (HW + .9) : u, z = along ? u : L * P - O + side * (HW + .9); if (Math.hypot(x - BANK.x, z - BANK.z) < 30 || out.some(c => Math.hypot(c.x - x, c.z - z) < 70)) continue; out.push({ x, z, along, side, t: -99 }); } return out; })();

function buildCity() { const root = new THREE.Group(); scene.add(root);
  // sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {},
    vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h=clamp(vP.y,0.,1.); vec3 c=mix(vec3(.16,.08,.22),vec3(.02,.03,.09),smoothstep(0.,.35,h)); c+=vec3(.25,.1,.05)*pow(1.-h,8.)*.6; gl_FragColor=vec4(c,1.); }' }));
  sky.renderOrder = -1; scene.add(sky); E.sky = sky;
  const sg = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 700; i++) { const a = RW() * TAU, y = .15 + RW() * .85, r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 470, y * 470, Math.sin(a) * r * 470); } sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#c8d8ff', size: 1.6, sizeAttenuation: false, fog: false })); scene.add(stars); E.stars = stars;
  const moon = new THREE.Mesh(new THREE.CircleGeometry(16, 32), new THREE.MeshBasicMaterial({ color: C('#fff4d8').multiplyScalar(1.6), fog: false })); moon.position.set(-200, 260, -340); moon.lookAt(0, 0, 0); scene.add(moon); E.moon = moon;
  scene.fog = new THREE.Fog('#0d1028', 60, 330);
  // ground
  const ac = cnv(512, 512), ax = ac.getContext('2d'); ax.fillStyle = '#25262e'; ax.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const v = 30 + Math.random() * 30; ax.fillStyle = `rgb(${v},${v},${v + 6})`; ax.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
  for (let i = 0; i < 14; i++) { ax.strokeStyle = 'rgba(10,10,14,.35)'; ax.lineWidth = 1 + Math.random() * 2; ax.beginPath(); let x = Math.random() * 512, y = Math.random() * 512; ax.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd(-40, 40); y += rnd(-40, 40); ax.lineTo(x, y); } ax.stroke(); }
  const gt = ctex(ac, 70, 70); const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshStandardMaterial({ map: gt, roughness: .42, metalness: .25, color: '#9aa0b8', envMapIntensity: .8 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
  // sidewalk slabs + parks
  const slabs = [], grass = []; for (const b of blocks) { const g = new THREE.BoxGeometry(b.x1 - b.x0, b.park ? .08 : .3, b.z1 - b.z0); g.translate((b.x0 + b.x1) / 2, b.park ? .04 : .15, (b.z0 + b.z1) / 2); (b.park ? grass : slabs).push(g); }
  const slabM = new THREE.Mesh(mergeGeometries(slabs), std('#6a6e7e', { roughness: .8 })); slabM.receiveShadow = true; root.add(slabM);
  const grassM = new THREE.Mesh(mergeGeometries(grass), std('#1e4a2a', { roughness: .95 })); grassM.receiveShadow = true; root.add(grassM);
  // trees in parks
  const tp = []; for (const b of blocks) if (b.park) { for (let k = 0; k < 9; k++) { const x = lerp(b.x0 + 4, b.x1 - 4, RW()), z = lerp(b.z0 + 4, b.z1 - 4, RW()); if (Math.abs(x - (b.x0 + b.x1) / 2) < 5 && Math.abs(z - (b.z0 + b.z1) / 2) < 5) continue; b.trees.push([x, z]); tp.push([x, z, .8 + RW() * .6]); } }
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.25, .35, 3, 6), std('#3a2a1e'), tp.length), crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.2, 1), std('#1a5a32', { roughness: .9, flatShading: true }), tp.length); const d = new THREE.Object3D();
  tp.forEach(([x, z, s], i) => { d.position.set(x, 1.5, z); d.scale.set(1, 1, 1); d.rotation.set(0, 0, 0); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix); d.position.y = 3.8 * s; d.scale.setScalar(s); d.rotation.y = i; d.updateMatrix(); crown.setMatrixAt(i, d.matrix); }); trunk.castShadow = crown.castShadow = true; root.add(trunk, crown);
  // fountains in park centres
  for (const b of blocks) if (b.park) { const f = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, .7, 20), std('#8a8ea0')); f.position.set((b.x0 + b.x1) / 2, .35, (b.z0 + b.z1) / 2); root.add(f); const w = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, .1, 20), new THREE.MeshBasicMaterial({ color: C('#3ab8ff').multiplyScalar(1.5) })); w.position.set(f.position.x, .72, f.position.z); root.add(w); b.trees.push([f.position.x, f.position.z, 3.8]); }
  // buildings
  const fc = cnv(512, 512), fx = fc.getContext('2d'), ec = cnv(512, 512), ex = ec.getContext('2d'); fx.fillStyle = '#5a5e70'; fx.fillRect(0, 0, 512, 512); ex.fillStyle = '#000'; ex.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const x = c * 64 + 16, y = r * 64 + 14; fx.fillStyle = '#141824'; fx.fillRect(x, y, 32, 38); fx.fillStyle = '#4a4e5e'; fx.fillRect(x - 2, y + 38, 36, 4);
    if (Math.random() < .34) { const k = Math.random(); ex.fillStyle = k < .7 ? `hsl(${34 + Math.random() * 12},85%,${42 + Math.random() * 18}%)` : k < .9 ? `hsl(${200 + Math.random() * 15},55%,${45 + Math.random() * 12}%)` : `hsl(${290 + Math.random() * 30},50%,45%)`; ex.globalAlpha = .35 + Math.random() * .65; ex.fillRect(x, y, 32, 38); ex.globalAlpha = 1; } }
  const P3 = [], N3 = [], U3 = [], C3 = []; const TW = 17;
  function quad(a, b, c, d, n, ua, ub, va, vb, col) { for (const [p, u, v] of [[a, ua, va], [b, ub, va], [c, ub, vb], [a, ua, va], [c, ub, vb], [d, ua, vb]]) { P3.push(...p); N3.push(...n); U3.push(u, v); C3.push(col.r, col.g, col.b); } }
  function addBox(x0, x1, y0, y1, z0, z1, col, uo) { const w = x1 - x0, l = z1 - z0, v0 = y0 / TW, v1 = y1 / TW;
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], uo / TW, (uo + l) / TW, v0, v1, col);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], uo / TW, (uo + l) / TW, v0, v1, col);
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], uo / TW, (uo + w) / TW, v0, v1, col);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], uo / TW, (uo + w) / TW, v0, v1, col);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], .004, .006, .994, .996, col); }
  const TINTS = ['#c8ccd8', '#a8b0c8', '#d8c8b8', '#9aa8b8', '#b8a8c8', '#c8d0c0', '#e0d8d0'].map(c => C(c));
  const neonP = [], neonC = [], NEON = ['#ff2a8a', '#2af0ff', '#9a5aff', '#ffb21f', '#3aff8a'].map(c => C(c)); const roofs = [];
  function neonBox(x0, x1, y, z0, z1, col) { const g = new THREE.BoxGeometry(x1 - x0 + .2, .35, z1 - z0 + .2).toNonIndexed(); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); const n = g.attributes.position.count; const ca = new Float32Array(n * 3); for (let i = 0; i < n; i++) ca.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(ca, 3)); g.deleteAttribute('uv'); neonP.push(g); }
  for (const b of blocks) { if (b.park || b === BANKB) continue; const cxb = (b.x0 + b.x1) / 2, czb = (b.z0 + b.z1) / 2, dc = Math.hypot(cxb, czb) / O; const split = RW() < .35 ? 1 : RW() < .5 ? 2 : 4; const lots = [];
    const m = 2.2, X0 = b.x0 + m, X1 = b.x1 - m, Z0 = b.z0 + m, Z1 = b.z1 - m, XM = (X0 + X1) / 2 + rnd(-3, 3), ZM = (Z0 + Z1) / 2 + rnd(-3, 3);
    if (split === 1) lots.push([X0, X1, Z0, Z1]); else if (split === 2) { if (RW() < .5) lots.push([X0, XM - .6, Z0, Z1], [XM + .6, X1, Z0, Z1]); else lots.push([X0, X1, Z0, ZM - .6], [X0, X1, ZM + .6, Z1]); } else lots.push([X0, XM - .6, Z0, ZM - .6], [XM + .6, X1, Z0, ZM - .6], [X0, XM - .6, ZM + .6, Z1], [XM + .6, X1, ZM + .6, Z1]);
    for (const [x0, x1, z0, z1] of lots) { const h = Math.round((10 + RW() * 30 + (1 - dc) * 45 * RW()) / 3) * 3; const col = TINTS[Math.floor(RW() * TINTS.length)], uo = Math.floor(RW() * 8) * 3; addBox(x0, x1, .3, h, z0, z1, col, uo);
      if (h > 30 && RW() < .6) { const ins = 2 + RW() * 3, h2 = h + Math.round(6 + RW() * 15); addBox(x0 + ins, x1 - ins, h, h2, z0 + ins, z1 - ins, col, uo); if (RW() < .5) neonBox(x0 + ins, x1 - ins, h2, z0 + ins, z1 - ins, NEON[Math.floor(RW() * 5)]); roofs.push([(x0 + x1) / 2, h2, (z0 + z1) / 2]); }
      else { if (RW() < .4) neonBox(x0, x1, h, z0, z1, NEON[Math.floor(RW() * 5)]); roofs.push([(x0 + x1) / 2, h, (z0 + z1) / 2]); } } }
  // skyline outside the walls
  for (let k = 0; k < 90; k++) { const a = k / 90 * TAU, r = EDGE + 40 + RW() * 60, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 10 + RW() * 14, h = 20 + RW() * 70; addBox(x - s, x + s, 0, h, z - s, z + s, TINTS[k % 7], 0); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(U3, 2)); bg.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3));
  const ft = ctex(fc), et = ctex(ec); const bm = new THREE.MeshStandardMaterial({ map: ft, emissiveMap: et, emissive: C('#ffffff'), emissiveIntensity: 1.5, vertexColors: true, roughness: .75, metalness: .15, envMapIntensity: .5 });
  const bmesh = new THREE.Mesh(bg, bm); bmesh.castShadow = bmesh.receiveShadow = true; root.add(bmesh);
  if (neonP.length) { const nm = new THREE.MeshBasicMaterial({ vertexColors: true }); nm.color.setScalar(2.4); root.add(new THREE.Mesh(mergeGeometries(neonP), nm)); }
  // rooftop billboards with our games
  { const cand = roofs.filter(([x, h, z]) => h > 14 && h < 44 && Math.hypot(x - BANK.x, z - BANK.z) > 40); const used = []; const fm = std('#1a1c24', { metalness: .6, roughness: .4 }); let n = 0;
    for (let k = 0; k < cand.length && n < 14; k++) { const [x, h, z] = cand[Math.floor(RW() * cand.length)]; if (used.some(u => Math.hypot(u[0] - x, u[1] - z) < 70)) continue; used.push([x, z]); const yaw = Math.floor(RW() * 4) * Math.PI / 2, g = new THREE.Group(); g.position.set(x, h, z); g.rotation.y = yaw; root.add(g);
      const am = new THREE.MeshBasicMaterial({ map: adTex(AD_IDS[n % AD_IDS.length]) }); am.color.setScalar(1.15); const pl = new THREE.Mesh(new THREE.PlaneGeometry(14, 8.75), am); pl.position.set(0, 9.2, .32); g.add(pl);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(14.8, 9.5, .5), fm); fr.position.set(0, 9.2, 0); g.add(fr); for (const sx of [-4.5, 4.5]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(.4, 5, .4), fm); lg.position.set(sx, 2.5, 0); g.add(lg); }
      const lb = new THREE.Mesh(new THREE.BoxGeometry(14.8, .25, .9), new THREE.MeshBasicMaterial({ color: C('#fff2d0').multiplyScalar(2.2) })); lb.position.set(0, 13.95, .5); g.add(lb); n++; } }
  // roof beacons (red aircraft lights)
  const rb = new THREE.InstancedMesh(new THREE.SphereGeometry(.45, 8, 6), new THREE.MeshBasicMaterial({ color: C('#ff2a2a').multiplyScalar(3) }), roofs.length); roofs.forEach(([x, y, z], i) => { d.position.set(x, y + .6, z); d.scale.setScalar(1); d.rotation.set(0, 0, 0); d.updateMatrix(); rb.setMatrixAt(i, d.matrix); }); root.add(rb); E.beacons = rb;
  // neon signs on facades
  const WORDS = ['PIZZA', 'HOTEL', 'CAFE', '24/7', 'ARCADE', 'YA YA', 'SUSHI', 'BANK', 'DINER', 'GYM'];
  const signTex = WORDS.map((w, i) => { const c = cnv(256, 96), x = c.getContext('2d'); const col = ['#ff2a8a', '#2af0ff', '#ffd23a', '#9a5aff', '#3aff8a'][i % 5]; x.font = '900 62px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = col; x.shadowBlur = 18; x.fillStyle = col; x.fillText(w, 128, 50); x.shadowBlur = 0; x.fillStyle = '#ffffff'; x.globalAlpha = .7; x.fillText(w, 128, 50); return ctex(c); });
  for (let k = 0; k < 34; k++) { const b = blocks[Math.floor(RW() * blocks.length)]; if (b.park || b === BANKB) continue; const side = Math.floor(RW() * 4), m = new THREE.MeshBasicMaterial({ map: signTex[k % WORDS.length], transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.color.setScalar(1.8); const s = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), m);
    const y = 5 + RW() * 6, t = lerp(.25, .75, RW()); if (side === 0) { s.position.set(lerp(b.x0, b.x1, t), y, b.z1 - 2.05); } else if (side === 1) { s.position.set(lerp(b.x0, b.x1, t), y, b.z0 + 2.05); s.rotation.y = Math.PI; } else if (side === 2) { s.position.set(b.x1 - 2.05, y, lerp(b.z0, b.z1, t)); s.rotation.y = Math.PI / 2; } else { s.position.set(b.x0 + 2.05, y, lerp(b.z0, b.z1, t)); s.rotation.y = -Math.PI / 2; }
    s.translateZ(.15); root.add(s); }
  // road markings
  const yel = [], wht = [], xw = [];
  for (let k = 0; k <= NB; k++) for (let s = 0; s < NB; s++) { const L = k * P - O, a = s * P - O + HW, b2 = (s + 1) * P - O - HW;
    for (const along of [0, 1]) { const seg = (u, v, len, wd, arr, off) => arr.push(along ? [L + off, (u + v) / 2, wd, len] : [(u + v) / 2, L + off, len, wd]);
      seg(a, b2, b2 - a, .18, yel, -.22); seg(a, b2, b2 - a, .18, yel, .22);
      for (let u = a + 2; u < b2 - 3; u += 7) for (const off of [-LANE, LANE]) seg(u, u + 3.2, 3.2, .16, wht, off); } }
  for (let i = 0; i <= NB; i++) for (let j = 0; j <= NB; j++) { const [nx, nz] = nodeP(i, j); for (let s = -3; s <= 3; s++) { const o = s * 2.1; if (j < NB) xw.push([nx + o, nz + HW + 1.6, 1.1, 2.6]); if (j > 0) xw.push([nx + o, nz - HW - 1.6, 1.1, 2.6]); if (i < NB) xw.push([nx + HW + 1.6, nz + o, 2.6, 1.1]); if (i > 0) xw.push([nx - HW - 1.6, nz + o, 2.6, 1.1]); } }
  const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
  const mk = (arr, col, y, add) => { const m = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: col, roughness: .6, emissive: col, emissiveIntensity: add || .08 }), arr.length); arr.forEach(([x, z, sx, sz], i) => { d.position.set(x, y, z); d.rotation.set(0, 0, 0); d.scale.set(sx, 1, sz); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.receiveShadow = true; root.add(m); };
  mk(yel, '#e8b81a', .02, .25); mk(wht, '#d8dce8', .02); mk(xw, '#c8ccd8', .02);
  // street lamps + light pools
  const lamps = []; for (const b of blocks) { if (b.park && RW() < .3) continue; for (const [x, z, ox, oz] of [[b.x0 + .9, b.z0 + .9, -1, -1], [b.x1 - .9, b.z0 + .9, 1, -1], [b.x0 + .9, b.z1 - .9, -1, 1], [b.x1 - .9, b.z1 - .9, 1, 1]]) lamps.push([x, z, ox, oz]); }
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.11, .15, 7.5, 6), std('#2a2c34', { metalness: .6, roughness: .4 }), lamps.length); const head = new THREE.InstancedMesh(new THREE.BoxGeometry(.9, .25, .5), new THREE.MeshBasicMaterial({ color: C('#ffe0a0').multiplyScalar(3) }), lamps.length);
  const pt = (() => { const c = cnv(128, 128), x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return ctex(c); })(); E.glowTex = pt;
  const pool = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: pt, color: C('#ffa860').multiplyScalar(.55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), lamps.length);
  lamps.forEach(([x, z, ox, oz], i) => { d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.position.set(x, 3.75, z); d.updateMatrix(); pole.setMatrixAt(i, d.matrix); d.position.set(x + ox * .6, 7.4, z + oz * .6); d.updateMatrix(); head.setMatrixAt(i, d.matrix); d.position.set(x + ox * 2.2, .05, z + oz * 2.2); d.scale.set(15, 1, 15); d.updateMatrix(); pool.setMatrixAt(i, d.matrix); });
  pole.castShadow = true; root.add(pole, head, pool);
  if (!LOW) { const cg = new THREE.ConeGeometry(2.9, 7.2, 18, 1, true); cg.translate(0, -3.6, 0); const cone = new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ color: C('#ffb070').multiplyScalar(.5), transparent: true, opacity: .032, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide }), lamps.length);
    lamps.forEach(([x, z, ox, oz], i) => { d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.position.set(x + ox * .6, 7.3, z + oz * .6); d.updateMatrix(); cone.setMatrixAt(i, d.matrix); }); root.add(cone); }
  { const hm = new THREE.MeshBasicMaterial({ map: pt, color: C('#c8d8ff').multiplyScalar(.55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const halo = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), hm); halo.position.copy(E.moon.position); halo.lookAt(0, 0, 0); halo.renderOrder = -1; scene.add(halo); E.moonHalo = halo; }
  // barrier walls at the city edge
  const wg = []; for (const s of [-1, 1]) { const a = new THREE.BoxGeometry(2 * EDGE + 2, 1.2, 1); a.translate(0, .6, s * (EDGE + .5)); wg.push(a); const b2 = new THREE.BoxGeometry(1, 1.2, 2 * EDGE + 2); b2.translate(s * (EDGE + .5), .6, 0); wg.push(b2); }
  root.add(new THREE.Mesh(mergeGeometries(wg), std('#c8c8d0', { roughness: .7 })));
  const stripe = []; for (let k = -EDGE; k < EDGE; k += 6) for (const s of [-1, 1]) { const a = new THREE.BoxGeometry(3, .25, 1.05); a.translate(k, 1.0, s * (EDGE + .5)); stripe.push(a); const b2 = new THREE.BoxGeometry(1.05, .25, 3); b2.translate(s * (EDGE + .5), 1.0, k); stripe.push(b2); }
  const sm = new THREE.MeshBasicMaterial({ color: C('#ff4a2a').multiplyScalar(1.5) }); root.add(new THREE.Mesh(mergeGeometries(stripe), sm));
  buildBank(root); buildSignals(root);
  return root; }

/* ================= ADS: our own games + the Ya Ya Games logo ================= */
const AD_IDS = ['yaya-logo', 'splash', 'capy', 'spire', 'kibo', 'surf', 'drift', 'garage', 'ski', 'mud', 'robo', 'rise'];
function yayaLogo(x, W, H, big) { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); const cx = W / 2, cy = H * (big ? .42 : .5);
  for (let k = 0; k < 30; k++) { const a0 = k / 30 * TAU, a1 = a0 + TAU / 60; x.fillStyle = ['rgba(255,138,31,.22)', 'rgba(255,47,106,.2)', 'rgba(42,138,255,.2)'][k % 3]; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, W, a0, a1); x.fill(); }
  const rg = x.createRadialGradient(cx, cy, 0, cx, cy, W * .6); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,.85)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
  const fs = H * (big ? .36 : .5), L = [['Y', '#ffe36a', '#ff8a1f'], ['A', '#ff8ac8', '#ff2f6a'], [' '], ['Y', '#7ae8ff', '#2a8aff'], ['A', '#c8a0ff', '#7a3aff']]; x.font = `900 ${fs}px Rubik, system-ui, sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'center';
  const ws = L.map(l => l[0] === ' ' ? fs * .22 : x.measureText(l[0]).width + fs * .04), tw = ws.reduce((a, b) => a + b, 0); let px = cx - tw / 2;
  L.forEach((l, i) => { if (l[0] !== ' ') { const g = x.createLinearGradient(px, cy - fs / 2, px + ws[i], cy + fs / 2); g.addColorStop(0, l[1]); g.addColorStop(1, l[2]); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillText(l[0], px + ws[i] / 2, cy + fs * .06); x.fillStyle = g; x.fillText(l[0], px + ws[i] / 2, cy); } px += ws[i]; });
  x.fillStyle = '#fff'; x.font = `900 ${fs * .2}px Rubik, system-ui, sans-serif`; x.fillText('G  A  M  E  S', cx, cy + fs * .62);
  if (big) { const g = x.createLinearGradient(cx - W * .3, 0, cx + W * .3, 0); g.addColorStop(0, '#ff3b5c'); g.addColorStop(.5, '#ff8a3a'); g.addColorStop(1, '#ffd35a'); x.fillStyle = g; x.font = `900 ${H * .11}px Rubik, system-ui, sans-serif`; x.fillText('OFFLINE ARCADE', cx, H * .86); } }
const AD_TEX = {};
function adTex(id) { if (AD_TEX[id]) return AD_TEX[id]; const W = 1024, H = 640, c = cnv(W, H), x = c.getContext('2d'); yayaLogo(x, W, H, true); const t = ctex(c); AD_TEX[id] = t; if (id === 'yaya-logo') return t;
  const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0, W, H); const bw = 300, bh = 120, bx = 24, by = H - bh - 22; x.save(); x.beginPath(); x.roundRect ? x.roundRect(bx, by, bw, bh, 22) : x.rect(bx, by, bw, bh); x.clip(); const bc = cnv(bw, bh); yayaLogo(bc.getContext('2d'), bw, bh, false); x.drawImage(bc, bx, by); x.restore(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 4; x.beginPath(); x.roundRect ? x.roundRect(bx, by, bw, bh, 22) : x.rect(bx, by, bw, bh); x.stroke(); t.needsUpdate = true; };
  im.src = 'art/p/' + id + '.jpg'; return t; }

/* ================= BANK ================= */
const billTex = (() => { const c = cnv(256, 128), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 256, 128); g.addColorStop(0, '#5ad07a'); g.addColorStop(1, '#2a9a4a'); x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  x.strokeStyle = '#e8ffe8'; x.lineWidth = 6; x.strokeRect(8, 8, 240, 112); x.fillStyle = '#e8ffe8'; x.beginPath(); x.ellipse(128, 64, 38, 40, 0, 0, TAU); x.fill(); x.fillStyle = '#1a7a3a'; x.font = '900 62px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', 128, 68);
  x.font = '900 26px system-ui'; x.fillStyle = '#e8ffe8'; x.fillText('100', 40, 34); x.fillText('100', 216, 98); return ctex(c); })();
function buildBank(root) { const b = BANKB, cx = (b.x0 + b.x1) / 2, fz = b.z1 - 2, bz = b.z0 + 2, W2 = b.x1 - b.x0 - 4, D = fz - bz;
  const stone = std('#e2d8c2', { roughness: .7 }), stone2 = std('#c8bca2', { roughness: .75 }), goldM = new THREE.MeshStandardMaterial({ color: '#ffc83a', metalness: .9, roughness: .25, emissive: C('#7a5000'), emissiveIntensity: .5 });
  const box = (w, h, d, x, y, z, m) => { const ms = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); ms.position.set(x, y, z); ms.castShadow = ms.receiveShadow = true; root.add(ms); return ms; };
  box(W2, 13, D - 3, cx, .3 + 6.5, bz + (D - 3) / 2, stone);                      // hall
  for (let k = 0; k < 3; k++) box(W2 + 2 - k * 1.4, .5, 4.2 - k * 1.1, cx, .55 + k * .5, fz - 1.3 + k * .0 - (2.1 - (4.2 - k * 1.1) / 2), stone2); // steps
  const colG = new THREE.CylinderGeometry(.62, .72, 9.6, 16); for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(colG, stone); c.position.set(cx - W2 / 2 + 2.2 + k * (W2 - 4.4) / 5, 1.8 + 4.8, fz - 1.4); c.castShadow = true; root.add(c); }
  box(W2 + .6, 1.4, 3.6, cx, 12.1, fz - 1.6, stone2);                               // entablature
  const tri = new THREE.Shape(); tri.moveTo(-W2 / 2 - .3, 0); tri.lineTo(W2 / 2 + .3, 0); tri.lineTo(0, 4.2); tri.closePath(); const pg = new THREE.ExtrudeGeometry(tri, { depth: 3.4, bevelEnabled: false }); const ped = new THREE.Mesh(pg, stone); ped.position.set(cx, 12.8, fz - 3.3); ped.castShadow = true; root.add(ped);
  // gold "BANK" lettering + dollar medallion
  const sc = cnv(512, 64), sx = sc.getContext('2d'); sx.fillStyle = '#ffd24a'; sx.font = '900 54px system-ui'; sx.textAlign = 'center'; sx.textBaseline = 'middle'; sx.shadowColor = '#ffb21f'; sx.shadowBlur = 14; sx.fillText('★  B A N K  ★', 256, 34);
  const sm = new THREE.MeshBasicMaterial({ map: ctex(sc), transparent: true }); sm.color.setScalar(2.2); const sign = new THREE.Mesh(new THREE.PlaneGeometry(W2 - 2, (W2 - 2) / 8), sm); sign.position.set(cx, 12.1, fz + .22); root.add(sign);
  const md = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, .3, 28), goldM); md.rotation.x = Math.PI / 2; md.position.set(cx, 14.4, fz + .25); root.add(md);
  const dc = cnv(128, 128), dx = dc.getContext('2d'); dx.fillStyle = '#7a4a00'; dx.font = '900 100px system-ui'; dx.textAlign = 'center'; dx.textBaseline = 'middle'; dx.fillText('$', 64, 70); const dm = new THREE.MeshBasicMaterial({ map: ctex(dc), transparent: true }); const dl = new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), dm); dl.position.set(cx, 14.4, fz + .42); root.add(dl);
  // warm glowing doors + windows
  const dg = new THREE.MeshBasicMaterial({ color: C('#ffcf7a').multiplyScalar(1.6) }); box(6, 6.2, .2, cx, 1.8 + 3.1, fz - 3.05, dg); box(6.8, .4, .4, cx, 8.1, fz - 3, goldM);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(.15, 3.2, 2.2, cx + s * (W2 / 2 + .02), 7, bz + 5 + k * ((D - 10) / 2), dg);
  // gold roof rim
  const rim = new THREE.MeshBasicMaterial({ color: C('#ffb21f').multiplyScalar(2.2) }); box(W2 + .3, .3, .3, cx, 13.3, bz + .2, rim); for (const s of [-1, 1]) box(.3, .3, D - 3, cx + s * (W2 / 2 + .1), 13.3, bz + (D - 3) / 2, rim);
  // the deposit pad on the street in front
  const pc = cnv(256, 256), px = pc.getContext('2d'); px.strokeStyle = '#ffd24a'; px.lineWidth = 14; px.setLineDash([26, 16]); px.beginPath(); px.arc(128, 128, 110, 0, TAU); px.stroke(); px.setLineDash([]); px.fillStyle = 'rgba(255,200,60,.22)'; px.beginPath(); px.arc(128, 128, 100, 0, TAU); px.fill();
  px.fillStyle = '#ffe27a'; px.font = '900 120px system-ui'; px.textAlign = 'center'; px.textBaseline = 'middle'; px.fillText('$', 128, 136);
  const pm = new THREE.MeshBasicMaterial({ map: ctex(pc), transparent: true, depthWrite: false }); pm.color.setScalar(.85); const pad = new THREE.Mesh(new THREE.CircleGeometry(BANK.r - 1.2, 40), pm); pad.rotation.x = -Math.PI / 2; pad.position.set(BANK.x, .06, BANK.z); root.add(pad);
  const bmat = new THREE.MeshBasicMaterial({ color: C('#ffb21f').multiplyScalar(.7), transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const bc = new THREE.CylinderGeometry(BANK.r - 1.5, BANK.r - 1.5, 26, 32, 1, true); bc.translate(0, 13, 0); const beam = new THREE.Mesh(bc, bmat); beam.position.set(BANK.x, 0, BANK.z); root.add(beam);
  const sky = new THREE.CylinderGeometry(1.6, 1.6, 140, 12, 1, true); sky.translate(0, 70, 0); const sb = new THREE.Mesh(sky, bmat.clone()); sb.material.opacity = .1; sb.position.set(cx, 0, (bz + fz) / 2); root.add(sb);
  const coin = new THREE.Group(); coin.position.set(cx, 40, (bz + fz) / 2); root.add(coin); const cm2 = new THREE.MeshBasicMaterial({ color: C('#ffc21a').multiplyScalar(1.7), fog: false }); const cd = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, .9, 40), cm2); cd.rotation.x = Math.PI / 2; coin.add(cd);
  const cf = cnv(256, 256), cx2 = cf.getContext('2d'); cx2.fillStyle = '#ffd23a'; cx2.beginPath(); cx2.arc(128, 128, 124, 0, TAU); cx2.fill(); cx2.strokeStyle = '#b87a00'; cx2.lineWidth = 12; cx2.beginPath(); cx2.arc(128, 128, 104, 0, TAU); cx2.stroke(); cx2.fillStyle = '#8a5a00'; cx2.font = '900 160px system-ui'; cx2.textAlign = 'center'; cx2.textBaseline = 'middle'; cx2.fillText('$', 128, 138);
  const fm2 = new THREE.MeshBasicMaterial({ map: ctex(cf), fog: false }); fm2.color.setScalar(1.6); for (const sgn of [1, -1]) { const f = new THREE.Mesh(new THREE.CircleGeometry(4.9, 40), fm2); f.position.z = sgn * .47; if (sgn < 0) f.rotation.y = Math.PI; coin.add(f); }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: E.glowTex, color: C('#ffb21f').multiplyScalar(.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); glow.position.copy(coin.position); root.add(glow); E.bankGlow = glow;
  E.bankPad = pad; E.bankBeam = beam; E.bankCoin = coin; }

/* ================= TRAFFIC LIGHTS + SPEED CAMERAS ================= */
const SIGS = []; let sigBulbs = null, sigLast = [];
function buildSignals(root) { const d = new THREE.Object3D(), poles = [], heads = [];
  for (let i = 0; i <= NB; i++) for (let j = 0; j <= NB; j++) for (const [dx, dz] of DIRS0) { const fi = i - dx, fj = j - dz; if (fi < 0 || fj < 0 || fi > NB || fj > NB) continue;   // traffic arriving from (fi,fj) heading (dx,dz)
    const [nx, nz] = nodeP(i, j), rx = -dz, rz = dx, px = nx - dx * (HW + 1.2) + rx * (HW + 1.2), pz = nz - dz * (HW + 1.2) + rz * (HW + 1.2);
    const hx = px - rx * 5.2, hz = pz - rz * 5.2; poles.push([px, pz, hx, hz, Math.atan2(-dx, -dz)]); SIGS.push({ i, j, axis: dx ? 0 : 1 }); }
  const n = poles.length; const pm = std('#2a2c34', { metalness: .6, roughness: .45 });
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.14, .18, 7.8, 6), pm, n), arm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .16, .16), pm, n), head = new THREE.InstancedMesh(new THREE.BoxGeometry(1.05, 3.0, .6), std('#14151a', { roughness: .6 }), n);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.4, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), n * 3);
  poles.forEach(([px, pz, hx, hz, yaw], k) => { d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.position.set(px, 4.2, pz); d.updateMatrix(); pole.setMatrixAt(k, d.matrix);
    d.position.set((px + hx) / 2, 7.6, (pz + hz) / 2); d.rotation.y = Math.atan2(hx - px, hz - pz) + Math.PI / 2; d.scale.set(5.3, 1, 1); d.updateMatrix(); arm.setMatrixAt(k, d.matrix);
    d.scale.set(1, 1, 1); d.rotation.set(0, yaw, 0); d.position.set(hx, 6.2, hz); d.updateMatrix(); head.setMatrixAt(k, d.matrix);
    const fx = Math.sin(yaw) * .3, fz = Math.cos(yaw) * .3; for (let q = 0; q < 3; q++) { d.position.set(hx + fx, 7.15 - q * .95, hz + fz); d.updateMatrix(); bulbs.setMatrixAt(k * 3 + q, d.matrix); bulbs.setColorAt(k * 3 + q, C('#111')); } });
  pole.castShadow = head.castShadow = true; root.add(pole, arm, head, bulbs); sigBulbs = bulbs;
  // speed cameras: a pole with a box + a round 90 sign, and a flash bulb
  const lc = cnv(128, 128), lx = lc.getContext('2d'); lx.fillStyle = '#fff'; lx.beginPath(); lx.arc(64, 64, 60, 0, TAU); lx.fill(); lx.strokeStyle = '#e8141a'; lx.lineWidth = 16; lx.beginPath(); lx.arc(64, 64, 52, 0, TAU); lx.stroke(); lx.fillStyle = '#111'; lx.font = '900 54px system-ui'; lx.textAlign = 'center'; lx.textBaseline = 'middle'; lx.fillText(String(LIMIT), 64, 68);
  const lm = new THREE.MeshBasicMaterial({ map: ctex(lc), transparent: true, side: THREE.DoubleSide }); lm.color.setScalar(1.3); const cm = std('#d8dce4', { metalness: .4, roughness: .4 });
  for (const c of CAMS) { const g = new THREE.Group(); g.position.set(c.x, 0, c.z); g.rotation.y = c.along ? (c.side > 0 ? -Math.PI / 2 : Math.PI / 2) : (c.side > 0 ? Math.PI : 0); root.add(g);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, 4.6, 6), pm); p.position.y = 2.3; g.add(p); const bx = new THREE.Mesh(new THREE.BoxGeometry(.7, .6, 1.1), cm); bx.position.set(0, 4.5, .2); g.add(bx);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.2, 14), new THREE.MeshBasicMaterial({ color: '#2a3a5a' })); lens.position.set(0, 4.5, .76); g.add(lens);
    const s = new THREE.Mesh(new THREE.CircleGeometry(.75, 24), lm); s.position.set(0, 3.2, .2); g.add(s);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(.45, 10, 8), new THREE.MeshBasicMaterial({ color: C('#ffffff').multiplyScalar(4) })); fl.position.set(0, 4.5, .9); fl.visible = false; g.add(fl); c.flash = fl; } }
function updSignals() { if (!sigBulbs) return; let dirty = false; SIGS.forEach((s, k) => { const st = sig(s.i, s.j, s.axis); if (sigLast[k] === st) return; sigLast[k] = st; dirty = true;
    sigBulbs.setColorAt(k * 3, st === 'r' ? new THREE.Color(4, .35, .25) : new THREE.Color(.12, .03, .03)); sigBulbs.setColorAt(k * 3 + 1, st === 'y' ? new THREE.Color(4, 2.6, .2) : new THREE.Color(.12, .09, .02)); sigBulbs.setColorAt(k * 3 + 2, st === 'g' ? new THREE.Color(.3, 4, 1.3) : new THREE.Color(.02, .1, .05)); });
  if (dirty) sigBulbs.instanceColor.needsUpdate = true; }

/* ================= LIGHTS ================= */
const hemi = new THREE.HemisphereLight('#5a6ac8', '#141018', 1.1); scene.add(hemi);
const moonL = new THREE.DirectionalLight('#9ab0ff', .9); moonL.position.set(-60, 120, -80); moonL.castShadow = true; const SC = moonL.shadow.camera; SC.left = SC.bottom = -55; SC.right = SC.top = 55; SC.near = 10; SC.far = 300; moonL.shadow.mapSize.setScalar(S.q === 'ultra' ? 2048 : 1024); moonL.shadow.bias = -.0005; scene.add(moonL, moonL.target);
const headL = new THREE.SpotLight('#fff0d0', 22, 50, .5, .7, 1.2); scene.add(headL, headL.target);
const copL = [new THREE.PointLight('#ff2a2a', 0, 22, 1.4), new THREE.PointLight('#2a6aff', 0, 22, 1.4)]; copL.forEach(l => scene.add(l));
buildCity(); cityProps();

/* ================= STREET PROPS – Kenney Racing Kit (CC0) ================= */
async function cityProps() { try { const { M } = await import('./m/rk.js'); const LD = new GLTFLoader(), G0 = {};
  await Promise.all(Object.keys(M).map(n => new Promise(res => { const bin = Uint8Array.from(atob(M[n]), c => c.charCodeAt(0)); LD.parse(bin.buffer, '', g => { const r0 = g.scene.children[0]; r0.position.set(0, 0, 0); g.scene.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g.scene), c = bb.getCenter(V3()); r0.position.set(-c.x, -bb.min.y, -c.z); g.scene.updateMatrixWorld(true); G0[n] = g.scene; res(); }, () => res()); })));
  const R = rng(919), L = {}, put = (n, x, z, yaw, sc) => (L[n] = L[n] || []).push(new THREE.Matrix4().compose(V3(x, .3, z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), yaw), V3(sc, sc, sc)));
  const inst = (n, mats, tweak) => { const src = G0[n.split('#')[0]]; if (!src || !mats.length) return; src.traverse(m => { if (!m.isMesh) return; const mt = m.material.clone(); let geo = m.geometry; if (tweak && tweak(mt)) { geo = geo.clone(); const uv = geo.attributes.uv; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < uv.count; i++) { u0 = Math.min(u0, uv.getX(i)); u1 = Math.max(u1, uv.getX(i)); v0 = Math.min(v0, uv.getY(i)); v1 = Math.max(v1, uv.getY(i)); } for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - u0) / (u1 - u0 || 1), (uv.getY(i) - v0) / (v1 - v0 || 1)); } const im = new THREE.InstancedMesh(geo, mt, mats.length); const t = new THREE.Matrix4(); mats.forEach((Mx, i) => { t.multiplyMatrices(Mx, m.matrixWorld); im.setMatrixAt(i, t); }); im.castShadow = true; im.receiveShadow = true; scene.add(im); }); };
  const town = blocks.filter(b => !b.park && b !== BANKB);
  // road works: white/red barriers + cones along the curb
  for (let k = 0; k < 14; k++) { const b = town[Math.floor(R() * town.length)], sd = Math.floor(R() * 4), t = .3 + R() * .3; const along = sd < 2, len = (along ? b.x1 - b.x0 : b.z1 - b.z0);
    for (let q = -2; q <= 2; q++) { const u = t * len + q * 2.05, e = .7; let x, z, yaw; if (sd === 0) { x = b.x0 + u; z = b.z0 + e; yaw = 0; } else if (sd === 1) { x = b.x0 + u; z = b.z1 - e; yaw = Math.PI; } else if (sd === 2) { x = b.x0 + e; z = b.z0 + u; yaw = -Math.PI / 2; } else { x = b.x1 - e; z = b.z0 + u; yaw = Math.PI / 2; }
      if (Math.abs(q) === 2) put('rk-pylon', x, z, R() * 6, 7); else put(q === 0 ? 'rk-barrierRed' : 'rk-barrierWhite', x, z, yaw, 8); } }
  // lit billboards outside the city wall, facing in – original ads
  const ADS = AD_IDS.map(adTex);
  const bb = ADS.map(() => []); let ai = 0; for (let k = -O + 26; k < O; k += 52) for (const [x, z, yaw] of [[k, EDGE + 12, Math.PI], [k, -EDGE - 12, 0], [EDGE + 12, k, -Math.PI / 2], [-EDGE - 12, k, Math.PI / 2]]) { if (R() < .35) continue; bb[ai++ % ADS.length].push([x, z, yaw]); }
  for (const [k, n] of Object.entries(L)) inst(k, n, k.includes('light') ? (mt => { if (mt.name === 'red') { mt.emissive = C('#ff2a1a'); mt.emissiveIntensity = 2.2; } }) : null);
  bb.forEach((list, i) => { L['b' + i] = list.map(([x, z, yaw]) => new THREE.Matrix4().compose(V3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), yaw), V3(32, 32, 32)));
    inst('rk-billboardLow', L['b' + i]); const src = G0['rk-billboardLow']; let tk = null; src.traverse(m => { if (m.isMesh && m.material.name === 'tankco') tk = m; }); if (!tk) return; const box = new THREE.Box3(), pa = tk.geometry.attributes.position, ix = tk.geometry.index, vv = V3(); for (let q = 0; q < (ix ? ix.count : pa.count); q++) box.expandByPoint(vv.fromBufferAttribute(pa, ix ? ix.getX(q) : q).applyMatrix4(tk.matrixWorld)); const sz = box.getSize(V3()), ct = box.getCenter(V3());
    const pg = new THREE.PlaneGeometry(Math.max(sz.x, .3), Math.max(sz.y, .2)); pg.translate(ct.x, ct.y, box.max.z + .004); const am = new THREE.MeshBasicMaterial({ map: ADS[i] }); am.color.setScalar(1.6); const im = new THREE.InstancedMesh(pg, am, L['b' + i].length); L['b' + i].forEach((Mx, q) => im.setMatrixAt(q, Mx)); scene.add(im); });
} catch (e) { console.warn('props', e); } }

/* ================= CARS ================= */
function geoBox(w, h, l, x, y, z, col, r = 0) { let g = r ? new RoundedBoxGeometry(w, h, l, 2, r) : new THREE.BoxGeometry(w, h, l); g = g.index ? g.toNonIndexed() : g; g.translate(x, y, z); g.deleteAttribute('uv'); const c = C(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function wheelG(x, z, r = .38) { let g = new THREE.CylinderGeometry(r, r, .32, 12).toNonIndexed(); g.rotateZ(Math.PI / 2); g.translate(x, r, z); g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([.05, .05, .06], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const GL = '#141c2a', WH = '#ffffff', DK = '#16161a', CH = '#b8bcc8';
function carGeo(k) { const B = [], L = []; const H = (w, l, x, z, y = .62) => L.push(geoBox(w, .16, .08, x, y, z, '#fff2d0')), Tl = (w, x, z, y = .66) => L.push(geoBox(w, .14, .08, x, y, z, '#ff1a1a'));
  if (k === 'sport' || k === 'policeS') { B.push(geoBox(2.0, .55, 4.5, 0, .55, 0, k === 'policeS' ? DK : WH, .22), geoBox(1.6, .46, 1.9, 0, 1.02, -.35, GL, .18), geoBox(1.62, .07, 1.5, 0, 1.25, -.4, k === 'policeS' ? WH : WH), geoBox(1.9, .08, .45, 0, 1.0, -2.05, k === 'policeS' ? WH : DK), geoBox(.12, .3, .12, -.7, .85, -2.05, DK), geoBox(.12, .3, .12, .7, .85, -2.05, DK));
    if (k === 'policeS') B.push(geoBox(2.04, .3, 1.6, 0, .6, -.2, WH, .1)); H(.45, 0, -.65, 2.24, .6); H(.45, 0, .65, 2.24, .6); Tl(.5, -.65, -2.26); Tl(.5, .65, -2.26); }
  else if (k === 'muscle') { B.push(geoBox(2.05, .72, 4.6, 0, .62, 0, WH, .2), geoBox(1.7, .55, 2.0, 0, 1.22, -.3, GL, .16), geoBox(1.72, .07, 1.6, 0, 1.5, -.35, WH), geoBox(.7, .2, 1.2, 0, 1.05, 1.2, DK), geoBox(2.08, .16, .25, 0, .45, 2.3, CH), geoBox(2.08, .16, .25, 0, .45, -2.3, CH)); H(.4, 0, -.68, 2.31); H(.4, 0, .68, 2.31); Tl(.6, -.6, -2.31); Tl(.6, .6, -2.31); }
  else if (k === 'van') { B.push(geoBox(2.1, 1.75, 4.9, 0, 1.15, 0, WH, .2), geoBox(1.9, .7, .1, 0, 1.55, 2.42, GL), geoBox(.06, .6, 2.6, -1.06, 1.55, .2, GL), geoBox(.06, .6, 2.6, 1.06, 1.55, .2, GL), geoBox(2.12, .3, 4.92, 0, .42, 0, '#5a5e6a')); H(.4, 0, -.7, 2.46, .75); H(.4, 0, .7, 2.46, .75); Tl(.3, -.85, -2.46, .9); Tl(.3, .85, -2.46, .9); }
  else if (k === 'suv' || k === 'policeV') { B.push(geoBox(2.15, 1.0, 4.7, 0, .85, 0, k === 'policeV' ? DK : WH, .2), geoBox(1.95, .66, 3.0, 0, 1.68, -.3, GL, .14), geoBox(1.97, .08, 2.8, 0, 2.03, -.3, WH), geoBox(2.2, .25, .3, 0, .5, 2.38, CH)); if (k === 'policeV') B.push(geoBox(2.18, .5, 2.4, 0, .95, -.1, WH, .1)); H(.45, 0, -.7, 2.36, .9); H(.45, 0, .7, 2.36, .9); Tl(.4, -.75, -2.36, 1.0); Tl(.4, .75, -2.36, 1.0); }
  else { const pol = k === 'police'; B.push(geoBox(2.0, .68, 4.5, 0, .6, 0, pol ? DK : WH, .22), geoBox(1.75, .56, 2.25, 0, 1.18, -.2, GL, .18), geoBox(1.77, .07, 1.95, 0, 1.47, -.25, WH)); if (pol) B.push(geoBox(2.04, .42, 2.0, 0, .66, -.15, WH, .1), geoBox(2.05, .2, .3, 0, .45, 2.28, DK)); H(.42, 0, -.65, 2.26); H(.42, 0, .65, 2.26); Tl(.45, -.65, -2.26); Tl(.45, .65, -2.26); if (k === 'taxi') L.push(geoBox(.8, .3, .4, 0, 1.68, -.2, '#ffd23a')); }
  const len = k === 'van' ? 1.65 : 1.45; for (const x of [-.9, .9]) for (const z of [-len, len]) B.push(wheelG(x * (k === 'van' || k.includes('V') || k === 'suv' ? 1.05 : 1), z, k === 'suv' || k === 'policeV' ? .45 : .38));
  return { body: mergeGeometries(B), lights: mergeGeometries(L) }; }
const POLO = { body: '#16161a', doors: '#ffffff', roofC: '#ffffff' };
const GEO = { sport: carMerged('corsa'), muscle: carMerged('hammer'), sedan: carMerged('sedan'), taxi: carMerged('sedan', { taxi: 1 }), van: carMerged('van'), suv: carMerged('suv'), police: carMerged('sedan', POLO), policeS: carMerged('corsa', POLO), policeV: carMerged('suv', POLO) };
const LIGHTM = new THREE.MeshBasicMaterial({ vertexColors: true }); LIGHTM.color.setScalar(3);
const matCache = {}; const bodyMat = c => matCache[c] || (matCache[c] = new THREE.MeshStandardMaterial({ color: C(c), vertexColors: true, roughness: .28, metalness: .55, envMapIntensity: 1.3 }));
const BEAMG = new THREE.PlaneGeometry(6, 14); BEAMG.rotateX(-Math.PI / 2); BEAMG.translate(0, .06, 9.2);
const beamTex = (() => { const c = cnv(64, 128), x = c.getContext('2d'); const g = x.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, 'rgba(255,240,200,.9)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(24, 128); x.lineTo(40, 128); x.lineTo(64, 0); x.lineTo(0, 0); x.fill(); const r = x.createRadialGradient(32, 128, 0, 32, 128, 40); return ctex(c); })();
const BEAMM = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 });
const barR = new THREE.MeshBasicMaterial({ color: '#ff2020' }), barB = new THREE.MeshBasicMaterial({ color: '#2050ff' });
const poolG = new THREE.PlaneGeometry(13, 13); poolG.rotateX(-Math.PI / 2); poolG.translate(0, .07, 0);
const poolM = new THREE.MeshBasicMaterial({ map: null, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 });
const cars = [];
function makeCar(kind, color, role, st) { const g = new THREE.Group(); if (kind.startsWith('g:')) { const gc = glbCar(kind.slice(2)); g.add(gc.root); g.userData.glb = gc; } else { const body = new THREE.Mesh(GEO[kind].body, bodyMat(color)); body.castShadow = !LOW; g.add(body); g.add(new THREE.Mesh(GEO[kind].lights, LIGHTM)); } const beam = new THREE.Mesh(BEAMG, BEAMM); g.add(beam);
  const pol = kind.startsWith('police'); if (pol) { const y = GEO[kind].H + .16; const r = new THREE.Mesh(new THREE.BoxGeometry(.55, .2, .32), barR), b = new THREE.Mesh(new THREE.BoxGeometry(.55, .2, .32), barB); r.position.set(-.33, y, -.2); b.position.set(.33, y, -.2); g.add(r, b); g.userData.bars = [r, b]; g.add(new THREE.Mesh(new THREE.BoxGeometry(1.3, .1, .4), new THREE.MeshStandardMaterial({ color: '#222' }))).position.set(0, y - .1, -.2);
    if (!poolM.map) poolM.map = E.glowTex; const pl = new THREE.Mesh(poolG, poolM.clone()); g.add(pl); g.userData.pool = pl; }
  scene.add(g); const c = { g, kind, role, st: { ...st }, x: 0, z: 0, a: 0, vx: 0, vz: 0, vf: 0, vs: 0, hp: st.hp, maxHp: st.hp, flat: 0, nitro: 1, loose: 0, roll: 0, pol, dead: 0, ctl: { gas: 0, brk: 0, steer: 0, hb: 0, nit: 0 }, siren: pol };
  cars.push(c); return c; }
const barOffR = new THREE.MeshBasicMaterial({ color: '#5a1418' }), barOffB = new THREE.MeshBasicMaterial({ color: '#142a5a' });
function setSiren(c, on) { c.siren = on; const b = c.g.userData.bars; if (b) { b[0].material = on ? barR : barOffR; b[1].material = on ? barB : barOffB; } }
function removeCar(c) { scene.remove(c.g); const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); }
function place(c, x, z, a) { c.x = x; c.z = z; c.a = a; c.vx = c.vz = 0; c.g.position.set(x, 0, z); c.g.rotation.set(0, a, 0); }

/* ================= PHYSICS ================= */
let shake = 0, gt = 0;
function drive(c, dt) { const k = c.ctl, st = c.st, fx = Math.sin(c.a), fz = Math.cos(c.a); let vf = c.vx * fx + c.vz * fz, vs = c.vx * -fz + c.vz * fx;
  const nit = k.nit && c.nitro > 0; if (nit) c.nitro = Math.max(0, c.nitro - dt * .32); const flat = c.flat > 0; if (flat) c.flat -= dt; const dmg = c.hp < c.maxHp * .25 ? .82 : 1;
  const max = st.max * (nit ? 1.32 : 1) * (flat ? .55 : 1) * dmg;
  if (k.gas && !c.loose) vf += st.acc * (nit ? 1.8 : 1) * Math.max(.05, 1 - Math.max(0, vf) / max) * dt; else vf -= vf * .4 * dt;
  if (k.brk && !c.loose) { if (vf > .5) vf -= 30 * dt; else vf = Math.max(-11, vf - 10 * dt); }
  if (vf > max) vf += (max - vf) * 1.6 * dt;
  const dr = c.role === 'me' && !c.loose && !flat && Math.abs(k.steer) > .7 && vf > 14 && (k.gas || k.hb); c.drift = dr ? Math.min(1, (c.drift || 0) + dt * 3.2) : Math.max(0, (c.drift || 0) - dt * 2.4);
  const sf = clamp(vf / 4, -1, 1) * (1 - .36 * Math.min(1, Math.abs(vf) / 40)); c.a -= (c.loose ? 0 : k.steer) * st.turn * sf * dt * (k.hb ? 1.4 : 1) * (1 + .25 * c.drift) + (flat ? Math.sin(gt * 13 + c.x) * .25 * dt * Math.min(1, vf / 10) : 0);
  if (c.spin) { c.a += c.spin * dt; c.spin *= Math.exp(-2.5 * dt); if (Math.abs(c.spin) < .2) c.spin = 0; }
  const wx = fx * vf - fz * vs, wz = fz * vf + fx * vs, fx2 = Math.sin(c.a), fz2 = Math.cos(c.a); vf = wx * fx2 + wz * fz2; vs = -wx * fz2 + wz * fx2;
  const grip = k.hb ? 1.4 : st.grip * (flat ? .5 : 1) * (c.loose ? .5 : 1) * (1 - .6 * (c.drift || 0)); vs *= Math.exp(-grip * dt); if (c.drift > .3 && vf > 10) vf += st.acc * .25 * c.drift * dt;
  c.vx = fx2 * vf - fz2 * vs; c.vz = fz2 * vf + fx2 * vs; c.x += c.vx * dt; c.z += c.vz * dt; c.vf = vf; c.vs = vs; if (c.loose > 0) c.loose -= dt; }
function hitWalls(c, dt) { const fx = Math.sin(c.a), fz = Math.cos(c.a); let worst = 0, nx = 0, nz = 0, px = 0, pz = 0;
  for (const o of [1.35, -1.35]) { let x = c.x + fx * o, z = c.z + fz * o; const r = 1.15; const ci = Math.floor((x + O) / P), cj = Math.floor((z + O) / P);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const b = blockAt(i, j); if (!b) continue;
      if (b.park) { for (const [tx, tz, tr] of b.trees) { const dx = x - tx, dz = z - tz, d = Math.hypot(dx, dz), R = r + (tr ? 3.6 - (tr > 3 ? 0 : 3.2) : .4); const RR = tr > 3 ? 3.8 : 1.4; if (d < RR && d > .01) { const pen = RR - d; c.x += dx / d * pen; c.z += dz / d * pen; x += dx / d * pen; z += dz / d * pen; const vn = c.vx * dx / d + c.vz * dz / d; if (vn < 0) { c.vx -= 1.3 * vn * dx / d; c.vz -= 1.3 * vn * dz / d; if (-vn > worst) { worst = -vn; nx = dx / d; nz = dz / d; px = x; pz = z; } } } } continue; }
      const qx = clamp(x, b.x0, b.x1), qz = clamp(z, b.z0, b.z1); let dx = x - qx, dz = z - qz, d = Math.hypot(dx, dz);
      if (d === 0) { const opts = [[x - b.x0, -1, 0], [b.x1 - x, 1, 0], [z - b.z0, 0, -1], [b.z1 - z, 0, 1]].sort((p, q) => p[0] - q[0]); dx = opts[0][1]; dz = opts[0][2]; d = 0; const pen = opts[0][0] + r; c.x += dx * pen; c.z += dz * pen; x += dx * pen; z += dz * pen; const vn = c.vx * dx + c.vz * dz; if (vn < 0) { c.vx -= 1.3 * vn * dx; c.vz -= 1.3 * vn * dz; } continue; }
      if (d < r) { dx /= d; dz /= d; const pen = r - d; c.x += dx * pen; c.z += dz * pen; x += dx * pen; z += dz * pen; const vn = c.vx * dx + c.vz * dz; if (vn < 0) { c.vx -= 1.25 * vn * dx; c.vz -= 1.25 * vn * dz; if (-vn > worst) { worst = -vn; nx = dx; nz = dz; px = qx; pz = qz; } const tang = c.vx * -dz + c.vz * dx; c.vx -= -dz * tang * .4 * dt * 5; c.vz -= dx * tang * .4 * dt * 5; } } }
    const lim = EDGE - r; if (Math.abs(x) > lim) { const s = Math.sign(x); c.x -= s * (Math.abs(x) - lim); if (c.vx * s > 0) { if (Math.abs(c.vx) > worst) { worst = Math.abs(c.vx); nx = -s; nz = 0; px = s * EDGE; pz = z; } c.vx *= -.25; } }
    if (Math.abs(z) > lim) { const s = Math.sign(z); c.z -= s * (Math.abs(z) - lim); if (c.vz * s > 0) { if (Math.abs(c.vz) > worst) { worst = Math.abs(c.vz); nx = 0; nz = -s; px = x; pz = s * EDGE; } c.vz *= -.25; } } }
  if (worst > 3) impact(c, worst, px, pz, nx, nz, null); }
function hitCars() { for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) { const a = cars[i], b = cars[j]; if (a.ghost || b.ghost) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 > 4.4 * 4.4 || d2 < 1e-4) continue;
    // oriented: approximate cars as 2 circles each
    let best = null; for (const oa of [1.25, -1.25]) for (const ob of [1.25, -1.25]) { const ax = a.x + Math.sin(a.a) * oa, az = a.z + Math.cos(a.a) * oa, bx = b.x + Math.sin(b.a) * ob, bz = b.z + Math.cos(b.a) * ob; const ex = bx - ax, ez = bz - az, d = Math.hypot(ex, ez); if (d < 2.15 && (!best || d < best.d)) best = { d, ex, ez, ax, az }; }
    if (!best) continue; const d = best.d || .01, nx = best.ex / d, nz = best.ez / d, pen = 2.15 - d, ma = a.st.mass, mb = b.st.mass, tot = ma + mb;
    a.x -= nx * pen * mb / tot; a.z -= nz * pen * mb / tot; b.x += nx * pen * ma / tot; b.z += nz * pen * ma / tot;
    const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv >= 0) continue; const jimp = -(1.35) * rv / (1 / ma + 1 / mb); a.vx -= jimp * nx / ma; a.vz -= jimp * nz / ma; b.vx += jimp * nx / mb; b.vz += jimp * nz / mb;
    const sp = -rv; if (sp > 3) { a.spin = (a.spin || 0) + rnd(-1, 1) * sp * .12 / ma; b.spin = (b.spin || 0) + rnd(-1, 1) * sp * .12 / mb; impact(a, sp, best.ax + nx * 1.05, best.az + nz * 1.05, nx, nz, b); } } }
function impact(c, sp, x, z, nx, nz, other) { const me = G.me; const nearMe = me && (c === me || other === me);
  if (sp > 5) for (let k = 0; k < Math.min(26, sp * 1.5); k++) FXA.emit(V3(x, .6 + Math.random(), z), V3(nx * rnd(2, 9) + rnd(-4, 4), rnd(1, 6), nz * rnd(2, 9) + rnd(-4, 4)), [3, 1.7, .5], rnd(.12, .25), rnd(.25, .6), 12);
  for (const q of [c, other]) if (q && q.role === 'civ') q.loose = 2.5;
  if (nearMe) { shake = Math.max(shake, Math.min(1.2, sp / 14)); const vol = Math.min(.35, sp / 50); A.noise(.35, 'lowpass', 900, 1, vol, 0, 200); A.tone(90, .3, 'square', vol * .4, 0, 40); if (sp > 9) A.noise(.5, 'highpass', 2500, 1, vol * .5); try { navigator.vibrate && navigator.vibrate(Math.min(80, sp * 4)); } catch (e) { } }
  if (G.state === 'play') { const dmg = sp > 4 ? (sp - 3) * 1.6 : 0;
    if (G.side === 'rob') { if (c === me || other === me) { const o = c === me ? other : c; if (o && o.role === 'civ' && sp > 5 && Math.abs(me.vf) > 5) offense('crash'); else if (o && o.pol && G.heat === 0 && sp > 3 && Math.abs(me.vf) > 5) offense('hitcop'); me.hp = Math.max(0, me.hp - (o ? (o.pol ? Math.max(0, sp - 4) * .6 : Math.max(0, sp - 4) * .25) : Math.max(0, sp - 7) * .35) / me.st.mass); if (o && o.pol && sp > 6) pop(T('בום! 💥', 'BAM! 💥'), 'sm'); } }
    else { for (const [p, q] of [[c, other], [other, c]]) if (p && p.role === 'rob' && q === me && !p.caught) { p.hp = Math.max(0, p.hp - dmg * 2.2 * me.st.mass); if (sp > 6) pop(sp > 14 ? T('מכה אדירה! 💥', 'MASSIVE HIT! 💥') : T('בום! 💥', 'BAM! 💥'), sp > 14 ? 'gold' : 'sm'); } } } }

/* ---------- skid marks ---------- */
const SKN = LOW ? 260 : 700, skid = new THREE.InstancedMesh((() => { const g = new THREE.PlaneGeometry(.34, 1); g.rotateX(-Math.PI / 2); return g; })(), new THREE.MeshBasicMaterial({ color: '#050507', transparent: true, opacity: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), SKN);
skid.count = SKN; skid.frustumCulled = false; { const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < SKN; i++) skid.setMatrixAt(i, z); } scene.add(skid); let skI = 0; const skO = new THREE.Object3D();
function skidMark(c) { const fx = Math.sin(c.a), fz = Math.cos(c.a); for (const s of [-.85, .85]) { const x = c.x - fx * 1.45 + fz * s, z = c.z - fz * 1.45 - fx * s, key = s < 0 ? 'skL' : 'skR', p = c[key];
    if (p && Math.hypot(x - p[0], z - p[1]) < 3) { const L = Math.hypot(x - p[0], z - p[1]); if (L < .5) continue; skO.position.set((x + p[0]) / 2, .045, (z + p[1]) / 2); skO.rotation.set(0, Math.atan2(x - p[0], z - p[1]), 0); skO.scale.set(1, 1, L + .1); skO.updateMatrix(); skid.setMatrixAt(skI, skO.matrix); skI = (skI + 1) % SKN; skid.instanceMatrix.needsUpdate = true; }
    c[key] = [x, z]; } }

/* ================= ROAD NAV ================= */
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function assignPath(c) { const gi = (c.x + O) / P, gj = (c.z + O) / P; const ri = Math.round(gi), rj = Math.round(gj); const dX = Math.abs(c.x - (ri * P - O)), dZ = Math.abs(c.z - (rj * P - O)); const fx = Math.sin(c.a), fz = Math.cos(c.a);
  if (dZ <= dX) { let s = fx >= 0 ? 1 : -1; let ni = s > 0 ? Math.floor(gi) + 1 : Math.ceil(gi) - 1; if (ni > NB || ni < 0) { s = -s; ni = clamp(ri + s, 0, NB); } c.nb = [ni, clamp(rj, 0, NB)]; c.dir = [s, 0]; }
  else { let s = fz >= 0 ? 1 : -1; let nj = s > 0 ? Math.floor(gj) + 1 : Math.ceil(gj) - 1; if (nj > NB || nj < 0) { s = -s; nj = clamp(rj + s, 0, NB); } c.nb = [clamp(ri, 0, NB), nj]; c.dir = [0, s]; } c.ndir = null; }
function chooseDir(c, scorer) { const [i, j] = c.nb, opts = DIRS.filter(([dx, dz]) => !(dx === -c.dir[0] && dz === -c.dir[1]) && i + dx >= 0 && i + dx <= NB && j + dz >= 0 && j + dz <= NB); if (!opts.length) return [-c.dir[0], -c.dir[1]];
  if (scorer) { opts.sort((a, b) => scorer(b) - scorer(a)); return opts[0]; } const st = opts.find(o => o[0] === c.dir[0] && o[1] === c.dir[1]); return st && Math.random() < .5 ? st : opts[Math.floor(Math.random() * opts.length)]; }
function laneTarget(c, lane, desired, scorer) { if (!c.nb) assignPath(c); const [ni, nj] = c.nb, [nx, nz] = nodeP(ni, nj), [dx, dz] = c.dir; const along = (nx - c.x) * dx + (nz - c.z) * dz;
  if (along < 16 && !c.ndir) c.ndir = chooseDir(c, scorer); if (along < 4) { c.dir = c.ndir || c.dir; c.nb = [ni + c.dir[0], nj + c.dir[1]]; c.ndir = null; return laneTarget(c, lane, desired, scorer); }
  const rx = -dz, rz = dx; let tx, tz, sp = desired;
  if (c.ndir && along < 13 && (c.ndir[0] !== dx || c.ndir[1] !== dz)) { const [ex, ez] = c.ndir; tx = nx + ex * 8 + -ez * lane; tz = nz + ez * 8 + ex * lane; sp = Math.min(desired, lane > 2 ? 7 : desired * .62); }
  else { const lx = nx + rx * lane, lz = nz + rz * lane; const proj = (c.x - lx) * dx + (c.z - lz) * dz; tx = lx + dx * (proj + 11); tz = lz + dz * (proj + 11); }
  return [tx, tz, sp]; }
function steerTo(c, tx, tz, sp) { const want = Math.atan2(tx - c.x, tz - c.z), diff = wrapPi(want - c.a); const k = c.ctl; k.steer = clamp(-diff * 2.6, -1, 1); const v = c.vf;
  if (c.stuck > 1.1) { k.gas = 0; k.brk = 1; k.steer = -k.steer; if (c.stuck > 2.2) c.stuck = 0; return; } k.gas = v < sp ? 1 : 0; k.brk = v > sp + 3 || (Math.abs(diff) > 1.3 && v > 14) ? 1 : 0; }
function los(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 4); for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(lerp(ax, bx, t), lerp(az, bz, t))) return false; } return true; }
function aheadBlocked(c, dist) { const fx = Math.sin(c.a), fz = Math.cos(c.a); for (const o of cars) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, al = dx * fx + dz * fz; if (al < 2 || al > dist) continue; if (Math.abs(dx * -fz + dz * fx) < 2.6) return al; } return 0; }

/* ================= GAME STATE ================= */
const G = { state: 'title', side: 'rob', lvl: 0, me: null, cops: [], robs: [], civs: [], bags: [], picks: [], spikes: [], bills: [], crimes: [], offT: {}, carry: 0, banked: 0, cashCarry: 0, cashBank: 0, bounty: 0, depT: 0, maxHeat: 0, pursuits: 0, heat: 1, timeL: 0, got: 0, need: 0, caught: 0, bust: 0, spotT: 0, heatT: 0, spikeT: 0, blockT: 0, ts: 1, slowT: 0, spk: 3 };
const inp = { l: 0, r: 0, gas: 0, brk: 0, nit: 0 }; const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'KeyE' || e.code === 'KeyQ') useSpikes(); if (e.code === 'Escape') pause(); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', e => keys[e.code] = false);
for (const [id, k] of [['bL', 'l'], ['bR', 'r'], ['bGas', 'gas'], ['bBrk', 'brk'], ['bNit', 'nit']]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); A.ac(); try { b.setPointerCapture(e.pointerId); } catch (er) { } inp[k] = 1; b.classList.add('on'); }); const off = () => { inp[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); }
$('bSpk').addEventListener('pointerdown', e => { e.preventDefault(); A.ac(); useSpikes(); });

/* ---------- world objects ---------- */
const bagGeo = (() => { const g = [geoBox(1, 1, 1, 0, 0, 0, '#fff')]; return null; })();
const beamCyl = new THREE.CylinderGeometry(1.1, 1.1, 60, 12, 1, true); beamCyl.translate(0, 30, 0);
function makePick(kind, x, z) { const g = new THREE.Group(); const col = kind === 'bag' ? '#3aff6a' : kind === 'nit' ? '#3ae8ff' : '#ffb23a';
  if (kind === 'bag') { const vis = new THREE.Group(); vis.scale.setScalar(1.35); g.add(vis);
    const prof = [[0, 0], [.75, .05], [1.05, .35], [1.12, .75], [1.0, 1.15], [.7, 1.45], [.32, 1.62], [.26, 1.7]].map(([x, y]) => new THREE.Vector2(x, y)); const sack = new THREE.Mesh(new THREE.LatheGeometry(prof, 20), std('#c8a46a', { roughness: .85 })); sack.position.y = .15; vis.add(sack);
    const top = new THREE.Mesh(new THREE.ConeGeometry(.42, .55, 14, 1, true), std('#b48e56', { roughness: .85, side: THREE.DoubleSide })); top.rotation.x = Math.PI; top.position.y = 2.05; vis.add(top);
    const rope = new THREE.Mesh(new THREE.TorusGeometry(.3, .07, 6, 14), std('#7a4a1a')); rope.rotation.x = Math.PI / 2; rope.position.y = 1.82; vis.add(rope);
    const dc = cnv(128, 128), dx = dc.getContext('2d'); dx.fillStyle = '#ffffff'; dx.beginPath(); dx.arc(64, 64, 58, 0, TAU); dx.fill(); dx.strokeStyle = '#1a9a4a'; dx.lineWidth = 6; dx.stroke(); dx.fillStyle = '#1a8a3a'; dx.font = '900 88px system-ui'; dx.textAlign = 'center'; dx.textBaseline = 'middle'; dx.fillText('$', 64, 70); const dTex = ctex(dc);
    for (const sgn of [1, -1]) { const dl = new THREE.Mesh(new THREE.CircleGeometry(.55, 24), new THREE.MeshStandardMaterial({ map: dTex, transparent: true, roughness: .6, emissive: C('#1a4a2a'), emissiveIntensity: .3 })); dl.position.set(0, .95, sgn * 1.14); if (sgn < 0) dl.rotation.y = Math.PI; vis.add(dl); }
    const nTex = billTex;
    const edge = new THREE.MeshStandardMaterial({ color: '#cfe8cf', roughness: .9 }), face = new THREE.MeshStandardMaterial({ map: nTex, roughness: .7, emissive: C('#1a4a2a'), emissiveIntensity: .25 }), band = std('#ffd23a', { roughness: .5 });
    for (const [x, z, r, h] of [[1.5, .2, .4, .45], [-1.4, -.3, -.3, .3], [1.25, -.9, 1.1, .22]]) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.3, h, .62), [edge, edge, face, edge, edge, edge]); st.position.set(x, h / 2, z); st.rotation.y = r; vis.add(st); const bd = new THREE.Mesh(new THREE.BoxGeometry(.18, h + .02, .64), band); bd.position.copy(st.position); bd.rotation.y = r; vis.add(bd); }
    const coinM = std('#ffc21a', { metalness: .9, roughness: .25, emissive: C('#7a5000'), emissiveIntensity: .4 }); for (let k = 0; k < 3; k++) { const cn = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .08, 18), coinM); cn.rotation.x = Math.PI / 2; cn.position.set(Math.cos(k * 2.1) * 1.7, 2.3 + k * .25, Math.sin(k * 2.1) * 1.7); cn.userData.coin = k; vis.add(cn); } }
  else { const s = new THREE.Mesh(kind === 'nit' ? new THREE.CylinderGeometry(.45, .45, 1.4, 12) : new THREE.TorusGeometry(.55, .2, 8, 16), new THREE.MeshStandardMaterial({ color: col, emissive: C(col), emissiveIntensity: 1.5, metalness: .5, roughness: .3 })); s.position.y = 1.2; g.add(s); }
  const bm = new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(.6), transparent: true, opacity: kind === 'bag' ? .22 : .14, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); const beam = new THREE.Mesh(beamCyl, bm); g.add(beam);
  const pl = new THREE.Mesh(poolG, new THREE.MeshBasicMaterial({ map: E.glowTex, color: C(col).multiplyScalar(.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pl.scale.setScalar(.6); g.add(pl);
  g.position.set(x, 0, z); scene.add(g); return { g, kind, x, z, t: Math.random() * 6 }; }
function randRoadSpot(minD = 0, from = null) { for (let k = 0; k < 200; k++) { const along = Math.random() < .5, L = Math.floor(Math.random() * (NB + 1)), s = Math.floor(Math.random() * NB), u = lerp(s * P - O + HW + 4, (s + 1) * P - O - HW - 4, Math.random()), off = (Math.random() < .5 ? -1 : 1) * rnd(1, 5.5);
  const x = along ? L * P - O + off : u, z = along ? u : L * P - O + off; if (from && Math.hypot(x - from[0], z - from[1]) < minD) continue; return [x, z, along]; } return [0, 0, true]; }
const spikeGeo = (() => { const g = []; g.push(geoBox(12, .1, 1.1, 0, .05, 0, '#2a2a30')); for (let i = 0; i < 16; i++) { let c = new THREE.ConeGeometry(.16, .5, 5).toNonIndexed(); c.translate(-5.6 + i * .75, .3, 0); c.deleteAttribute('uv'); const n = c.attributes.position.count, a = new Float32Array(n * 3); for (let q = 0; q < n; q++) a.set([.75, .78, .85], q * 3); c.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.push(c); } return mergeGeometries(g); })();
const warnM = new THREE.MeshBasicMaterial({ color: '#ff8a1a' });
function placeSpikes(target, dist = 62) { const fx = Math.sin(target.a), fz = Math.cos(target.a); const alongZ = Math.abs(fz) > Math.abs(fx); let x, z;
  if (alongZ) { const li = Math.round((target.x + O) / P); x = li * P - O; if (Math.abs(target.x - x) > HW) return null; z = clamp(target.z + Math.sign(fz) * dist, -O + 2, O - 2); const nj = Math.round((z + O) / P); if (Math.abs(z - (nj * P - O)) < HW + 2) z += (z > nj * P - O ? 1 : -1) * (HW + 3 - Math.abs(z - (nj * P - O))); }
  else { const lj = Math.round((target.z + O) / P); z = lj * P - O; if (Math.abs(target.z - z) > HW) return null; x = clamp(target.x + Math.sign(fx) * dist, -O + 2, O - 2); const ni = Math.round((x + O) / P); if (Math.abs(x - (ni * P - O)) < HW + 2) x += (x > ni * P - O ? 1 : -1) * (HW + 3 - Math.abs(x - (ni * P - O))); }
  const g = new THREE.Group(); const m = new THREE.Mesh(spikeGeo, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .8, roughness: .35 })); m.scale.x = .05; g.add(m); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(.35, .9, 8), new THREE.MeshStandardMaterial({ color: '#ff6a0a', emissive: C('#ff6a0a'), emissiveIntensity: 1.2 })); w.position.set(s * 6.6, .45, 0); g.add(w); }
  const pl = new THREE.Mesh(poolG, new THREE.MeshBasicMaterial({ map: E.glowTex, color: C('#ff6a0a').multiplyScalar(.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(pl);
  g.position.set(x, 0, z); g.rotation.y = alongZ ? 0 : Math.PI / 2; scene.add(g); const sp = { g, x, z, alongZ, life: 30, hit: new Set(), grow: 0 }; G.spikes.push(sp); return sp; }
function spikeHit(c, sp) { const lx = sp.alongZ ? c.x - sp.x : c.z - sp.z, lz = sp.alongZ ? c.z - sp.z : c.x - sp.x; return Math.abs(lx) < 6.2 && Math.abs(lz) < 1.6; }

/* ---------- helicopter ---------- */
const heli = (() => { const g = new THREE.Group(); const bm = std('#1a1e2a', { metalness: .5, roughness: .4 }); const b = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), bm); b.scale.set(1, .85, 1.6); g.add(b); const tail = new THREE.Mesh(new THREE.CylinderGeometry(.18, .35, 5, 8), bm); tail.rotation.x = Math.PI / 2; tail.position.set(0, .3, -4); g.add(tail);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), new THREE.MeshStandardMaterial({ color: '#2a4a6a', metalness: .9, roughness: .1 })); glass.scale.set(1, .8, 1); glass.position.set(0, .2, 1.3); g.add(glass);
  const rot = new THREE.Mesh(new THREE.BoxGeometry(11, .06, .35), std('#0a0a0a')); rot.position.y = 1.55; g.add(rot); const rot2 = rot.clone(); rot2.rotation.y = Math.PI / 2; g.add(rot2); const tr = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.8, .2), std('#0a0a0a')); tr.position.set(.25, .4, -6.4); g.add(tr);
  const blink = new THREE.Mesh(new THREE.SphereGeometry(.18, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2020' })); blink.position.set(0, -1.2, 0); g.add(blink); const sk = new THREE.Mesh(new THREE.BoxGeometry(2.4, .1, 3), bm); sk.position.y = -1.35; g.add(sk);
  const coneG = new THREE.ConeGeometry(9, 1, 32, 1, true); coneG.translate(0, -.5, 0); const cone = new THREE.Mesh(coneG, new THREE.MeshBasicMaterial({ color: C('#fff6d8').multiplyScalar(.5), transparent: true, opacity: .05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  const spot = new THREE.Mesh(poolG, new THREE.MeshBasicMaterial({ map: E.glowTex, color: C('#fff4d8').multiplyScalar(.45), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); spot.scale.setScalar(1.45);
  const L = new THREE.SpotLight('#fff4d8', 0, 90, .26, .5, 1); scene.add(g, cone, spot, L, L.target); g.visible = cone.visible = spot.visible = false;
  return { g, rot, rot2, tr, blink, cone, spot, L, on: false, x: 0, z: 0, tx: 0, tz: 0, y: 34 }; })();
function heliShow(v) { heli.on = v; heli.g.visible = heli.cone.visible = heli.spot.visible = v; heli.L.intensity = v ? 32 : 0; if (!v) A.loopOff('heli'); }

/* ================= ROUND SETUP ================= */
function clearRound() { { const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < SKN; i++) skid.setMatrixAt(i, z); skid.instanceMatrix.needsUpdate = true; } for (const c of [...cars]) removeCar(c); for (const p of [...G.bags, ...G.picks]) scene.remove(p.g); for (const s of G.spikes) scene.remove(s.g); G.bags = []; G.picks = []; G.spikes = []; G.cops = []; G.robs = []; G.civs = []; G.me = null; heliShow(false); }
function spawnCiv(near) { const [x, z, along] = randRoadSpot(near ? 50 : 0, near); const t = CIVS[Math.floor(Math.random() * CIVS.length)]; const c = makeCar(t[0], t[1], 'civ', { ...CIVCAR, max: rnd(11, 15) });
  const dirS = Math.random() < .5 ? 1 : -1; const a = along ? (dirS > 0 ? 0 : Math.PI) : (dirS > 0 ? Math.PI / 2 : -Math.PI / 2); const li = along ? Math.round((x + O) / P) * P - O : x, lj = along ? z : Math.round((z + O) / P) * P - O;
  const fx = Math.sin(a), fz = Math.cos(a), rx = -fz, rz = fx; place(c, along ? li + rx * LANE : x, along ? z : lj + rz * LANE, a); assignPath(c); c.want = rnd(10, 13.5); G.civs.push(c); return c; }
function respawnCiv(c, near) { const [x, z, along] = randRoadSpot(70, near); for (let k = 0; k < 20; k++) { const [x2, z2, al2] = randRoadSpot(70, near); if (Math.hypot(x2 - near[0], z2 - near[1]) < 150) { const a = al2 ? (Math.random() < .5 ? 0 : Math.PI) : (Math.random() < .5 ? Math.PI / 2 : -Math.PI / 2); const li = al2 ? Math.round((x2 + O) / P) * P - O : x2, lj = al2 ? z2 : Math.round((z2 + O) / P) * P - O; const fx = Math.sin(a), fz = Math.cos(a); place(c, al2 ? li - fz * LANE : x2, al2 ? z2 : lj + fx * LANE, a); assignPath(c); c.loose = 0; c.spin = 0; return; } } }
function spawnCop(near, far = [75, 125], mode = 'chase') { let best = null; for (let k = 0; k < 40; k++) { const i = Math.floor(Math.random() * (NB + 1)), j = Math.floor(Math.random() * (NB + 1)); const [x, z] = nodeP(i, j), d = Math.hypot(x - near[0], z - near[1]); if (d > far[0] && d < far[1]) { best = [x, z]; break; } } if (!best) best = nodeP(0, 0);
  const kinds = ['police', 'police', 'policeS', 'policeV']; const k = kinds[Math.floor(Math.random() * (G.heat >= 3 ? 4 : 2))]; const c = makeCar(k, '#ffffff', 'cop', { ...COPCAR, max: COPCAR.max + G.heat * .6 + (k === 'policeS' ? 1.5 : 0), mass: k === 'policeV' ? 1.9 : 1.35 });
  place(c, best[0], best[1], Math.atan2(near[0] - best[0], near[1] - best[1])); c.mode = mode; c.stuck = 0; if (mode === 'patrol') { setSiren(c, false); c.st.max = COPCAR.max; assignPath(c); c.want = rnd(11, 13.5); } G.cops.push(c); return c; }
function startRound(side, lvl) { clearRound(); G.side = side; G.lvl = lvl; const L = LV[side][lvl]; G.cfg = L; const cs = CARS[side][S.car[side] || 0];
  const me = makeCar(cs.k, cs.c, 'me', cs); G.me = me; { const ug = new THREE.Mesh(poolG, new THREE.MeshBasicMaterial({ map: E.glowTex, color: C(side === 'rob' ? '#2af0ff' : '#5a7aff').multiplyScalar(.75), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); ug.scale.set(.42, 1, .62); me.g.add(ug); } const [sx, sz] = nodeP(4, 4); place(me, sx - LANE, sz + 14, 0); me.nitro = 1;
  G.timeL = L.time; G.got = 0; G.caught = 0; G.bust = 0; G.spotT = 0; G.heatT = 0; G.spikeT = 14; G.blockT = 30; G.spk = 3; G.ts = 1; G.slowT = 0; G.dmgTaken = 0; G.maxSpd = 0; G.lostCount = 0;
  const nCiv = LOW ? 14 : 24; for (let i = 0; i < nCiv; i++) spawnCiv([me.x, me.z]);
  G.carry = 0; G.banked = 0; G.cashCarry = 0; G.cashBank = 0; G.bounty = 0; G.crimes = []; G.offT = {}; G.depT = 0; G.maxHeat = 0; G.pursuits = 0; G.bagV = 500 + lvl * 250; me.nodeK = -1; me.px = me.x; me.pz = me.z; for (const b of G.bills) scene.remove(b.m); G.bills = []; hideCrime();
  if (side === 'rob') { G.need = L.bags; G.heat = 0; const from = [me.x, me.z]; const pts = []; for (let i = 0; i < L.bags; i++) { for (let k = 0; k < 80; k++) { const [x, z] = randRoadSpot(45, from); if (Math.hypot(x - BANK.x, z - BANK.z) > 30 && pts.every(p => Math.hypot(p[0] - x, p[1] - z) > 42)) { pts.push([x, z]); break; } } } for (const [x, z] of pts) G.bags.push(makePick('bag', x, z));
    for (let i = 0; i < L.patrol; i++) spawnCop([me.x, me.z], [70, 170], 'patrol'); }
  else { G.need = L.rob; G.heat = 0; for (let i = 0; i < Math.min(2, L.rob); i++) spawnRobber(i); G.spk = 3; heliShow(true); heli.x = me.x; heli.z = me.z - 30; }
  for (let i = 0; i < 4; i++) { const [x, z] = randRoadSpot(40, [me.x, me.z]); G.picks.push(makePick(i % 2 ? 'fix' : 'nit', x, z)); }
  $('bSpk').hidden = side !== 'cop'; updSpk(); }
function spawnRobber(i) { const me = G.me, L = G.cfg; const [x, z, along] = randRoadSpot(90, [me.x, me.z]); const kinds = ['g:kaze', 'g:ember', 'g:pixie', 'g:viper', 'g:rally', 'g:volt'], cols = ['#ff3a2a', '#ffd21a', '#1a1a1a', '#9a4aff']; const c = makeCar(kinds[(G.caught + i) % 6], cols[(G.caught + i) % 4], 'rob', { max: L.rmax, acc: 14, grip: 7, turn: 2.3, mass: 1.1, hp: L.hp });
  place(c, x, z, along ? 0 : Math.PI / 2); assignPath(c); c.bust = 0; c.stuck = 0; G.robs.push(c); return c; }

/* ================= AI ================= */
function lightSp(c) { if (!c.nb || !c.dir) return 99; const [ni, nj] = c.nb, [nx, nz] = nodeP(ni, nj), [dx, dz] = c.dir; const along = (nx - c.x) * dx + (nz - c.z) * dz; if (along < HW + .4 || along > HW + 18) return 99;
  const st = sig(ni, nj, dx ? 0 : 1); if (st === 'g' || (st === 'y' && along < HW + 7)) return 99; return Math.max(0, (along - HW - 2.6) * .85); }
function laneDrive(c, want) { const [tx, tz, sp] = laneTarget(c, LANE, want); const blk = aheadBlocked(c, 13), ls = lightSp(c); steerTo(c, tx, tz, Math.min(blk ? Math.max(0, (blk - 5) * .8) : sp, ls)); if ((ls < .8 || (blk && blk < 6.5)) && c.vf > .5) { c.ctl.gas = 0; c.ctl.brk = 1; } }
function aiCiv(c, dt) { if (c.loose > 0) { c.ctl.gas = 0; c.ctl.brk = 1; c.ctl.steer = 0; if (c.loose <= dt * 2) assignPath(c); return; }
  laneDrive(c, c.want); if (Math.abs(c.vf) < .5 && lightSp(c) > 50) c.idle = (c.idle || 0) + dt; else c.idle = 0;
  if (c.idle > 6 && G.me) { c.idle = 0; if (Math.hypot(c.x - G.me.x, c.z - G.me.z) > 60) respawnCiv(c, [G.me.x, G.me.z]); else { assignPath(c); c.a += Math.PI; c.vx = c.vz = 0; assignPath(c); } } }
function aiCop(c, dt, target) { if (c.mode === 'block') { c.ctl.gas = 0; c.ctl.brk = 1; if (Math.hypot(target.x - c.x, target.z - c.z) < 26) c.mode = 'chase'; return; }
  if (c.mode === 'patrol') { if (c.loose > 0) { c.ctl.gas = 0; c.ctl.brk = 1; c.ctl.steer = 0; if (c.loose <= dt * 2) assignPath(c); return; } laneDrive(c, c.want || 12.5); return; }
  if (c.mode === 'search') { const [tx, tz, sp] = laneTarget(c, LANE, 13); steerTo(c, tx, tz, sp); return; }
  const d = Math.hypot(target.x - c.x, target.z - c.z), lead = Math.min(1.1, d / 30); const px = target.x + target.vx * lead, pz = target.z + target.vz * lead;
  if (d < 70 && los(c.x, c.z, px, pz)) { c.wp = null; steerTo(c, px, pz, 60); }
  else { const [ti, tj] = nearNode(target.x, target.z); if (!c.wp || Math.hypot(nodeP(...c.wp)[0] - c.x, nodeP(...c.wp)[1] - c.z) < 8) { const [ci, cj] = nearNode(c.x, c.z); const base = c.wp && Math.hypot(nodeP(...c.wp)[0] - c.x, nodeP(...c.wp)[1] - c.z) < 8 ? c.wp : [ci, cj];
      if (Math.hypot(nodeP(...base)[0] - c.x, nodeP(...base)[1] - c.z) > 10) c.wp = base; else { const opts = DIRS.map(([dx, dz]) => [base[0] + dx, base[1] + dz]).filter(([i, j]) => i >= 0 && j >= 0 && i <= NB && j <= NB); opts.sort((a, b) => (Math.abs(a[0] - ti) + Math.abs(a[1] - tj) + Math.random() * .5) - (Math.abs(b[0] - ti) + Math.abs(b[1] - tj) + Math.random() * .5)); c.wp = opts[0]; } }
    const [wx, wz] = nodeP(...c.wp); steerTo(c, wx, wz, 40); }
  if (Math.abs(c.vf) < 2 && c.ctl.gas) c.stuck = (c.stuck || 0) + dt; else if (c.stuck < 1.1) c.stuck = 0; else c.stuck += dt; }
function aiRob(c, dt, chaser) { if (c.caught) { c.ctl.gas = 0; c.ctl.brk = 1; c.ctl.steer = 0; return; }
  const sc = d => { const [i, j] = c.nb; const [x, z] = nodeP(i + d[0], j + d[1]); return Math.hypot(x - chaser.x, z - chaser.z) + Math.random() * 40; };
  const [tx, tz, sp] = laneTarget(c, 2.2, c.st.max, sc); const dd = Math.hypot(chaser.x - c.x, chaser.z - c.z); let sx = 0; if (dd < 22) sx = Math.sin(gt * 2.3 + c.x) * 3;
  steerTo(c, tx + sx, tz + sx, c.flat > 0 ? c.st.max * .6 : (dd > 90 ? c.st.max * .62 : c.st.max)); const blk = aheadBlocked(c, 9); if (blk && c.vf > 10) c.ctl.steer = clamp(c.ctl.steer + (Math.sin(c.x) > 0 ? .8 : -.8), -1, 1);
  if (Math.abs(c.vf) < 2 && c.ctl.gas) c.stuck = (c.stuck || 0) + dt; else if (c.stuck < 1.1) c.stuck = 0; else c.stuck += dt; if (c.stuck > 2.2) { c.stuck = 0; assignPath(c); } }

/* ================= HUD / FX ================= */
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function pop(txt, cls = '') { const d = document.createElement('div'); d.textContent = txt; if (cls) d.className = cls; $('msg').innerHTML = ''; $('msg').appendChild(d); }
function updSpk() { $('spkN').textContent = G.spk; $('bSpk').classList.toggle('dim', G.spk <= 0); }
function useSpikes() { if (G.state !== 'play' || G.side !== 'cop' || G.spk <= 0) return; const tgt = nearestRob(); if (!tgt) return; const sp = placeSpikes(tgt, 48); if (!sp) { toast(T('הגנב לא על כביש – נסו שוב', 'The robber is off-road – try again'), 1200); return; } G.spk--; updSpk(); pop(T('🚧 דוקרנים הונחו לפני הגנב!', '🚧 Spikes laid ahead of the robber!'), 'blue sm'); A.tone(500, .1, 'square', .06); A.tone(700, .12, 'square', .06, .1); }
function nearestRob() { let b = null, bd = 1e9; for (const r of G.robs) { if (r.caught) continue; const d = Math.hypot(r.x - G.me.x, r.z - G.me.z); if (d < bd) { bd = d; b = r; } } return b; }
const mini = $('mini'), mx = mini.getContext('2d');
function drawMini() { const me = G.me; if (!me) return; const sc = .62, fx = Math.sin(me.a), fz = Math.cos(me.a), rx = -fz, rz = fx; const a = sc * rx, b = -sc * fx, c = sc * rz, d = -sc * fz, e = 116 - (a * me.x + c * me.z), f = 116 - (b * me.x + d * me.z);
  const to = (x, z) => { let X = a * x + c * z + e - 116, Y = b * x + d * z + f - 116; const L = Math.hypot(X, Y); if (L > 104) { X *= 104 / L; Y *= 104 / L; } return [X + 116, Y + 116, L > 104]; };
  mx.setTransform(1, 0, 0, 1, 0, 0); mx.clearRect(0, 0, 232, 232); mx.save(); mx.beginPath(); mx.arc(116, 116, 114, 0, TAU); mx.clip(); mx.fillStyle = 'rgba(10,14,34,.9)'; mx.fillRect(0, 0, 232, 232);
  mx.setTransform(a, b, c, d, e, f); mx.fillStyle = '#4a5070'; for (let k = 0; k <= NB; k++) { mx.fillRect(k * P - O - HW, -EDGE, W, 2 * EDGE); mx.fillRect(-EDGE, k * P - O - HW, 2 * EDGE, W); } mx.fillStyle = '#1e5a32'; for (const bl of blocks) if (bl.park) mx.fillRect(bl.x0, bl.z0, bl.x1 - bl.x0, bl.z1 - bl.z0);
  mx.setTransform(1, 0, 0, 1, 0, 0); const dot = (x, z, col, r, edgeShow = true) => { const [X, Y, out] = to(x, z); if (out && !edgeShow) return; mx.fillStyle = col; mx.beginPath(); mx.arc(X, Y, out ? r * .8 : r, 0, TAU); mx.fill(); };
  for (const s of G.spikes) dot(s.x, s.z, '#ff8a1a', 5, false); for (const p of G.picks) dot(p.x, p.z, p.kind === 'nit' ? '#3ae8ff' : '#ffb23a', 4, false);
  if (G.route && G.state === 'play') { const r = G.route, pts = [[me.x, me.z], [r.wx, r.wz]]; if (r.wn) { let [i, j] = r.wn; const [ti, tj] = nearNode(r.tx, r.tz); let g = 0; while ((i !== ti || j !== tj) && g++ < 20) { if (i !== ti) i += Math.sign(ti - i); else j += Math.sign(tj - j); pts.push(nodeP(i, j)); } pts.push([r.tx, r.tz]); }
    mx.save(); mx.setLineDash([7, 5]); mx.strokeStyle = 'rgba(255,214,58,.95)'; mx.lineWidth = 4; mx.lineCap = 'round'; mx.beginPath(); pts.forEach(([x, z], k) => { const X = a * x + c * z + e, Y = b * x + d * z + f; k ? mx.lineTo(X, Y) : mx.moveTo(X, Y); }); mx.stroke(); mx.restore(); }
  if (G.side === 'rob') { for (const c of CAMS) dot(c.x, c.z, 'rgba(255,255,255,.75)', 3.2, false); const [BX, BY] = to(BANK.x, BANK.z), pul = G.carry ? 1 + Math.sin(gt * 6) * .18 : 1; mx.fillStyle = '#ffb21f'; mx.strokeStyle = '#fff'; mx.lineWidth = 2; mx.beginPath(); mx.arc(BX, BY, 12 * pul, 0, TAU); mx.fill(); mx.stroke(); mx.fillStyle = '#3a2400'; mx.font = '900 16px system-ui'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillText('$', BX, BY + 1); }
  for (const bg of G.bags) dot(bg.x, bg.z, '#3aff6a', 7); const blinkP = Math.floor(gt * 6) % 2;
  for (const cp of G.cops) dot(cp.x, cp.z, blinkP ? '#ff3a3a' : '#3a7aff', 6); for (const r of G.robs) if (!r.caught) dot(r.x, r.z, '#ff3a3a', 8);
  if (heli.on) { const [X, Y] = to(heli.x, heli.z); mx.strokeStyle = 'rgba(255,240,200,.7)'; mx.lineWidth = 2; mx.beginPath(); mx.arc(X, Y, 9, 0, TAU); mx.stroke(); }
  mx.fillStyle = '#fff'; mx.beginPath(); mx.moveTo(116, 104); mx.lineTo(124, 124); mx.lineTo(116, 120); mx.lineTo(108, 124); mx.closePath(); mx.fill(); mx.restore(); }
const bustRing = new THREE.Mesh(new THREE.RingGeometry(3, 3.6, 48), new THREE.MeshBasicMaterial({ color: C('#ff2a3a').multiplyScalar(1.6), transparent: true, depthWrite: false, side: THREE.DoubleSide })); bustRing.rotation.x = -Math.PI / 2; bustRing.visible = false; scene.add(bustRing); let ringV = -1;
const arrow = (() => { const sh = new THREE.Shape(); sh.moveTo(0, 1.1); sh.lineTo(.9, -.2); sh.lineTo(.35, -.2); sh.lineTo(.35, -.9); sh.lineTo(-.35, -.9); sh.lineTo(-.35, -.2); sh.lineTo(-.9, -.2); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: .18, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, 0, 0); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: C('#ffd23a').multiplyScalar(1.3), transparent: true, opacity: .9 })); })(); scene.add(arrow); arrow.visible = false;
let hudT = 0;
function hud(dt) { hudT -= dt; if (hudT > 0) return; hudT = .1; const me = G.me;
  if (G.side === 'rob') { $('objTxt').textContent = `🏦 ${G.banked}/${G.need}`; $('objSub').textContent = T('הופקדו בבנק', 'banked'); $('carryTxt').textContent = '💰 ' + fmtM(G.cashCarry); $('carrySub').textContent = G.carry ? T('בידיים – לבנק!', 'carrying – bank it!') : T('בידיים', 'carrying'); $('carryP').classList.toggle('hot', G.carry > 0);
    if (G.heat > 0) { $('heatTxt').innerHTML = '★'.repeat(G.heat) + `<span class="off">${'★'.repeat(5 - G.heat)}</span>`; $('heatSub').textContent = T('מרדף!', 'PURSUIT!'); $('heatP').classList.add('chase'); } else { $('heatTxt').textContent = T('😇 נקי', '😇 Clean'); $('heatSub').textContent = T('אין מרדף', 'no pursuit'); $('heatP').classList.remove('chase'); }
    // the traffic light ahead of us
    const fx = Math.sin(me.a), fz = Math.cos(me.a), ax = Math.abs(fx) > Math.abs(fz) ? 0 : 1, sg = ax ? Math.sign(fz) : Math.sign(fx); let st = null;
    if (ax === 0) { const j = Math.round((me.z + O) / P); if (Math.abs(me.z - (j * P - O)) < HW) { const i = sg > 0 ? Math.floor((me.x + O) / P + .16) + 1 : Math.ceil((me.x + O) / P - .16) - 1, dd = (i * P - O - me.x) * sg; if (i >= 0 && i <= NB && dd > HW - 1 && dd < 62) st = sig(i, j, 0); } }
    else { const i = Math.round((me.x + O) / P); if (Math.abs(me.x - (i * P - O)) < HW) { const j = sg > 0 ? Math.floor((me.z + O) / P + .16) + 1 : Math.ceil((me.z + O) / P - .16) - 1, dd = (j * P - O - me.z) * sg; if (j >= 0 && j <= NB && dd > HW - 1 && dd < 62) st = sig(i, j, 1); } }
    $('sigW').hidden = !st; if (st) $('sigW').className = 'sigw ' + st;
    const bx = BANK.x - me.x, bz = BANK.z - me.z, bd = Math.hypot(bx, bz), lat = bx * -fz + bz * fx, fw = bx * fx + bz * fz; $('bankA').style.transform = `rotate(${Math.atan2(lat, fw) * 180 / Math.PI}deg)`; $('bankD').textContent = bd < BANK.r ? T('כאן!', 'here!') : Math.round(bd) + 'm'; $('bankC').classList.toggle('hot', G.carry > 0); }
  else { $('objTxt').textContent = `🦹 ${G.caught}/${G.need}`; $('objSub').textContent = T('נתפסו', 'caught'); const r = nearestRob(); $('heatTxt').innerHTML = r ? `🎯 ${Math.round(Math.hypot(r.x - me.x, r.z - me.z))}m` : '—'; $('heatSub').textContent = r ? T('כוח גנב: ', 'Robber: ') + Math.round(r.hp / r.maxHp * 100) + '%' : ''; }
  $('timeTxt').textContent = fmt(Math.max(0, G.timeL)); $('timeTxt').style.color = G.timeL < 20 ? '#ff6a6a' : ''; $('hpI').style.width = Math.round(me.hp / me.maxHp * 100) + '%';
  const kv = Math.round(kmh(me.vf)); $('spdTxt').textContent = kv; $('spdTxt').classList.toggle('over', G.side === 'rob' && kv > LIMIT); $('limW').hidden = G.side !== 'rob'; $('nitI').style.width = Math.round(me.nitro * 100) + '%'; $('bNit').classList.toggle('dim', me.nitro <= .02);
  const bustV = G.side === 'rob' ? G.bust : Math.max(0, ...G.robs.map(r => r.bust || 0)), evade = G.side === 'rob' && G.heat > 0 && bustV < .02 && G.spotT > .6 ? clamp(G.spotT / 5, 0, 1) : 0; $('bustW').hidden = bustV < .02 && !evade; $('bustW').classList.toggle('ev', !!evade);
  if (evade) { $('bustI').style.width = Math.round(evade * 100) + '%'; $('bustS').textContent = T('🔍 נעלמים מהם… אל תיתפסו בעין!', '🔍 Losing them… stay out of sight!'); bustRing.visible = false; return; } const q = Math.round(bustV * 24) / 24; if (q !== ringV) { ringV = q; bustRing.geometry.dispose(); bustRing.geometry = new THREE.RingGeometry(3, 3.7, 48, 1, Math.PI / 2, -Math.max(.001, q) * TAU); } bustRing.visible = G.side === 'rob' && bustV > .02 && G.state === 'play'; bustRing.position.set(me.x, .15, me.z); $('bustI').style.width = Math.round(bustV * 100) + '%'; $('bustS').textContent = G.side === 'rob' ? T('🚨 השוטר תופס אותך! סעו מהר כדי לברוח!', '🚨 The cop is catching you! Drive fast to escape!') : T('🚔 תופסים את הגנב…', '🚔 Catching the robber…'); }

/* ================= GAME LOOP ================= */
let camPos = V3(0, 30, 60), camLook = V3(), camYaw = 0;
function controls(dt) { const me = G.me, k = me.ctl; if (window.__bot) { let b = null, bd = 1e9; for (const p of (G.side === 'rob' ? G.bags : G.robs)) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < bd) { bd = d; b = p; } } if (b) aiCop(me, dt, { x: b.x, z: b.z, vx: b.vx || 0, vz: b.vz || 0 }); k.nit = 0; return; } const L = inp.l || keys.ArrowLeft || keys.KeyA, R = inp.r || keys.ArrowRight || keys.KeyD; const tgt = (R ? 1 : 0) - (L ? 1 : 0); me.steerS = me.steerS || 0; me.steerS += clamp(tgt - me.steerS, -dt * (tgt ? 9 : 12), dt * (tgt ? 9 : 12)); k.steer = me.steerS; k.gas = inp.gas || keys.ArrowUp || keys.KeyW ? 1 : 0; k.brk = inp.brk || keys.ArrowDown || keys.KeyS ? 1 : 0; k.hb = keys.ShiftLeft || keys.ShiftRight || (k.brk && k.gas) ? 1 : 0; if (k.hb) k.brk = 0; k.nit = inp.nit || keys.Space ? 1 : 0; }
function sim(dt) { const me = G.me; gt += dt; const play = G.state === 'play';
  if (play) { controls(dt); G.timeL -= dt; me.nitro = Math.min(1, me.nitro + dt * .035); }
  else if (G.state === 'count' || G.state === 'end') { me.ctl.gas = me.ctl.steer = 0; me.ctl.brk = 0; me.ctl.nit = 0; if (G.state === 'count') { me.vx = me.vz = 0; me.vf = me.vs = 0; } }
  // AI
  const chaseTarget = G.side === 'rob' ? me : null;
  for (const c of G.civs) aiCiv(c, dt);
  for (const c of G.cops) aiCop(c, dt, chaseTarget || G.robs[0] || me);
  for (const r of G.robs) aiRob(r, dt, me);
  for (const c of cars) drive(c, dt); hitCars(); for (const c of cars) hitWalls(c, dt);
  for (const c of cars) { c.g.position.set(c.x, 0, c.z); c.g.rotation.y = c.a; const lean = c.g.userData.spr ? 0 : clamp(c.vs * .012, -.08, .08); c.g.rotation.z = -lean; c.g.rotation.x = c.g.userData.spr ? 0 : clamp(-(c.vf - (c.pvf || 0)) * .02, -.05, .05); c.pvf = c.vf;
    if (Math.abs(c.vs) > 3.6 && Math.abs(c.vf) > 6 && (c.role === 'me' || c.pol)) skidMark(c); else { c.skL = c.skR = null; }
    if (Math.abs(c.vs) > 4.5 && Math.abs(c.vf) > 6 && Math.random() < (c.drift > .3 ? .95 : .5)) for (const s of [-1, 1]) FX.emit(V3(c.x - Math.sin(c.a) * 1.6 + Math.cos(c.a) * s * .9, .3, c.z - Math.cos(c.a) * 1.6 - Math.sin(c.a) * s * .9), V3(rnd(-.5, .5), rnd(.5, 1.2), rnd(-.5, .5)), [.6, .6, .66], rnd(1, 1.6), rnd(.6, 1.1), -.3, .28, .97);
    if (c.flat > 0 && Math.abs(c.vf) > 4 && Math.random() < .6) FXA.emit(V3(c.x + rnd(-1, 1), .25, c.z + rnd(-1, 1)), V3(rnd(-3, 3), rnd(1, 4), rnd(-3, 3)), [3, 1.8, .6], .14, .35, 10);
    if (c.hp < c.maxHp * .3 && c.hp < 900 && Math.random() < .3) FX.emit(V3(c.x + Math.sin(c.a) * 1.6, 1.2, c.z + Math.cos(c.a) * 1.6), V3(rnd(-.4, .4), rnd(1.5, 2.5), rnd(-.4, .4)), [.18, .18, .2], rnd(1.4, 2.2), 1.4, -.5, .45, .98); }
  if (play) { if (me.drift > .45 && Math.abs(me.vs) > 3.5) { G.driftT = (G.driftT || 0) + dt; me.nitro = Math.min(1, me.nitro + dt * .09); if (G.driftT > .5 && !G.driftOn) { G.driftOn = 1; $('drift').hidden = false; } if (G.driftOn) $('driftN').textContent = (G.driftT).toFixed(1) + 's'; }
    else if (G.driftT) { if (G.driftOn) { $('drift').hidden = true; if (G.driftT > 1) { pop(T('🔥 דריפט! ', '🔥 DRIFT! ') + G.driftT.toFixed(1) + 's', 'gold sm'); A.tone(990, .1, 'triangle', .06); A.tone(1320, .14, 'triangle', .06, .08); } } G.driftT = 0; G.driftOn = 0; } }
  if (me.ctl.nit && me.nitro > 0 && me.vf > 3) { for (const s of [-.5, .5]) FXA.emit(V3(me.x - Math.sin(me.a) * 2.4 + Math.cos(me.a) * s, .5, me.z - Math.cos(me.a) * 2.4 - Math.sin(me.a) * s), V3(-Math.sin(me.a) * 8 + rnd(-1, 1), rnd(0, 1), -Math.cos(me.a) * 8 + rnd(-1, 1)), Math.random() < .5 ? [.6, 1.6, 3] : [2.2, .8, 3], rnd(.35, .6), .22, 0); }
  // civ recycle
  for (const c of G.civs) if (Math.hypot(c.x - me.x, c.z - me.z) > 170) respawnCiv(c, [me.x, me.z]);
  // spikes
  for (let i = G.spikes.length - 1; i >= 0; i--) { const s = G.spikes[i]; s.life -= dt; if (s.grow < 1) { s.grow = Math.min(1, s.grow + dt * 2.2); s.g.children[0].scale.x = Math.max(.05, s.grow); } s.g.children[1].material.emissiveIntensity = 1 + Math.sin(gt * 12) * .8;
    for (const c of cars) if (!c.pol && c.role !== 'civ' && !s.hit.has(c) && spikeHit(c, s)) { s.hit.add(c); c.flat = 5.5; FXA.burst(V3(c.x, .4, c.z), 30, [[3, 1.8, .5], [3, 3, 2]], 7, .18, .5, 10); A.noise(.25, 'highpass', 3000, 1, .25); A.noise(.6, 'bandpass', 900, 2, .15, .05); A.tone(160, .4, 'square', .06, 0, 60); if (c === me) { pop(T('💥 פנצ׳ר! הצמיגים נוקבו!', '💥 Flat tires!'), ''); shake = 1; } else if (c.role === 'rob') pop(T('💥 הגנב עלה על הדוקרנים!', '💥 Robber hit the spikes!'), 'blue'); }
    if (s.life <= 0 || Math.hypot(s.x - me.x, s.z - me.z) > 220) { scene.remove(s.g); G.spikes.splice(i, 1); } }
  // pickups
  for (const p of [...G.bags, ...G.picks]) { p.t += dt; const it = p.g.children[0]; it.rotation.y = p.t * (p.kind === 'bag' ? 1.2 : 2); it.position.y = (p.kind === 'bag' ? .1 : 1.2) + Math.sin(p.t * 3) * .2; if (p.kind === 'bag') for (const ch of it.children) if (ch.userData.coin != null) { ch.rotation.z = p.t * 4 + ch.userData.coin; ch.position.y = 2.3 + ch.userData.coin * .25 + Math.sin(p.t * 3 + ch.userData.coin) * .2; } }
  if (play) { for (let i = G.bags.length - 1; i >= 0; i--) { const p = G.bags[i]; if (Math.hypot(p.x - me.x, p.z - me.z) < 4.2) { scene.remove(p.g); G.bags.splice(i, 1); G.got++; FXA.burst(V3(p.x, 1.2, p.z), 40, [[.6, 3, 1], [3, 2.6, .6]], 6, .25, .9, 8); [0, 4, 7, 12].forEach((k2, j) => A.tone(880 * Math.pow(2, k2 / 12), .15, 'triangle', .07, j * .05)); A.noise(.25, 'highpass', 6000, 1, .08);
        G.carry++; G.cashCarry += G.bagV; sfxBling(); pop('+' + fmtM(G.bagV) + ' 💰', 'gold'); if (!S.bankTip) { S.bankTip = 1; S.save(); setTimeout(() => toast(T('💡 הכסף עוד לא שלכם – הביאו אותו לבנק 🏦 (הסימן הזהוב במפה). אם נתפסים, מה שבידיים הולך!', '💡 The cash isn’t yours yet – bring it to the bank 🏦 (gold mark on the map). Get busted and you lose what you carry!'), 6500), 900); } } }
    for (let i = G.picks.length - 1; i >= 0; i--) { const p = G.picks[i]; if (Math.hypot(p.x - me.x, p.z - me.z) < 3.8) { scene.remove(p.g); G.picks.splice(i, 1); if (p.kind === 'nit') { me.nitro = Math.min(1, me.nitro + .6); pop(T('⚡ ניטרו!', '⚡ NITRO!'), 'blue sm'); A.noise(.5, 'bandpass', 800, 2, .12, 0, 3000); } else { me.hp = Math.min(me.maxHp, me.hp + me.maxHp * .45); pop(T('🔧 תוקן!', '🔧 Repaired!'), 'gold sm'); A.tone(660, .1, 'triangle', .07); A.tone(990, .15, 'triangle', .07, .1); }
        setTimeout(() => { if (G.state === 'play') { const [x, z] = randRoadSpot(60, [G.me.x, G.me.z]); G.picks.push(makePick(p.kind, x, z)); } }, 9000); } } }
  updSignals(); updBills(dt); if (MUS.kind && G.state === 'play') { MUS.level(G.side === 'rob' ? (G.heat > 0 ? (G.heat >= 3 || G.bust > .3 ? 3 : 2) : (G.carry > 0 ? 2 : 1)) : 2); if (!S.mute && !A.music.on && A.ctx && A.ctx.state === 'running') MUS.play(MUS.kind, 1); } if (E.bankPad) { E.bankPad.rotation.z = gt * .6; E.bankCoin.rotation.y = gt * 1.4; E.bankCoin.position.y = 40 + Math.sin(gt * 1.6) * 1.2; E.bankGlow.position.y = E.bankCoin.position.y; E.bankGlow.quaternion.copy(camera.quaternion); E.bankBeam.material.opacity = .05 + Math.sin(gt * 3) * .025 + (G.carry > 0 ? .06 : 0); }
  if (crimeT > 0) { crimeT -= dt; if (crimeT <= 0) $('crime').hidden = true; } if (radioT > 0) { radioT -= dt; if (radioT <= 0) $('radio').hidden = true; }
  // police logic
  if (G.side === 'rob' && play) robLogic(dt); if (G.side === 'cop' && play) copLogic(dt);
  if (play && G.timeL <= 0) lose(G.side === 'rob' ? T('נגמר הזמן! ⏰', 'Time’s up! ⏰') : T('הגנבים ברחו! ⏰', 'The robbers got away! ⏰'));
  // helicopter
  if (heli.on) { const tg = G.side === 'rob' ? me : (nearestRob() || me); const hs = G.side === 'rob' ? 19 + G.heat * 1.5 : 60; const dx = tg.x + tg.vx * .8 - heli.x, dz = tg.z + tg.vz * .8 - heli.z, dd = Math.hypot(dx, dz); if (dd > .5) { const m = Math.min(dd, hs * dt); heli.x += dx / dd * m; heli.z += dz / dd * m; }
    const hy = 30 + Math.sin(gt * .7) * 2; heli.g.position.set(heli.x - 6, hy, heli.z - 8); heli.g.rotation.set(clamp(dd * .01, 0, .25), Math.atan2(dx, dz), 0); heli.rot.rotation.y = heli.rot2.rotation.y = gt * 28; heli.rot2.rotation.y += Math.PI / 2; heli.tr.rotation.x = gt * 40; heli.blink.visible = Math.floor(gt * 2) % 2 === 0;
    const sx = heli.x + Math.sin(gt * 1.3) * 3, sz = heli.z + Math.cos(gt * 1.1) * 3; heli.spot.position.set(sx, .02, sz); const top = heli.g.position.clone(); top.y -= 1.2; const h = top.y; heli.cone.position.copy(top); heli.cone.scale.set(1, h, 1); heli.cone.lookAt(sx, 0, sz); heli.cone.rotateX(-Math.PI / 2); heli.L.position.copy(top); heli.L.target.position.set(sx, 0, sz);
    const hd = Math.hypot(heli.x - me.x, heli.z - me.z); A.loopOn('heli', 'lowpass', 220, 1, .0, 13); const hl = A.loop('heli'); if (hl) hl.g.gain.value = clamp(.22 - hd / 400, .02, .2) * (G.state === 'title' ? .4 : 1); }
  // FX + lights
  FX.update(dt); FXA.update(dt); const ph = Math.floor(gt * 7) % 4; barR.color.setScalar(0).r = ph < 2 ? 3 : .25; barB.color.setRGB(0, .12, ph >= 2 ? 3 : .3);
  const cl = [...cars].filter(c => c.pol && c.siren).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
  for (const c of cars) if (c.g.userData.pool) { const pm = c.g.userData.pool.material; pm.color.set(ph < 2 ? '#ff2020' : '#2050ff'); pm.opacity = c.siren ? .45 : 0; }
  copL.forEach((l, i) => { const c = cl[i >> 0]; if (c) { l.position.set(c.x, 2.4, c.z); l.color.set(ph < 2 ? (i ? '#ff2020' : '#ff2020') : '#2050ff'); l.intensity = 14; } else l.intensity = 0; });
  // police edge glow
  const dc = cl[0] && cl[0] !== me ? Math.hypot(cl[0].x - me.x, cl[0].z - me.z) : (G.side === 'cop' ? 30 : 999); const eo = G.state === 'title' ? 0 : clamp(1 - dc / 55, 0, .85); $('edge').style.opacity = eo; $('edge').style.boxShadow = `inset 0 0 90px 30px ${ph < 2 ? 'rgba(255,30,40,.75)' : 'rgba(40,90,255,.75)'}`;
  // audio
  if (G.state === 'play' || G.state === 'count') { const sp = Math.abs(me.vf); const e1 = A.loop('eng'), e2 = A.loop('eng2'); if (e1) e1.osc.frequency.value = 55 + sp * 4.2 + (me.ctl.nit ? 40 : 0); if (e2) e2.osc.frequency.value = 28 + sp * 2.1; const sk = A.loop('skid'); if (sk) sk.g.gain.value = Math.abs(me.vs) > 4.5 && sp > 6 ? .07 : 0;
    const sir = A.loop('sir'); if (sir) { sir.osc.frequency.value = 720 + 260 * Math.sin(gt * 5.2); sir.g.gain.value = G.side === 'cop' ? .022 : clamp(.05 - dc / 1500, 0, .045); } }
  // camera
  updCam(dt); }
/* ---------- crimes, pursuit, bank ---------- */
const CRIME = { red: [T('🚦 נסיעה באור אדום', '🚦 Ran a red light'), 500], speed: [T('📸 מהירות מופרזת', '📸 Speeding'), 400], crash: [T('💥 תאונה – פגעתם ברכב', '💥 Crash – you hit a car'), 700], hitcop: [T('🚓 פגיעה בניידת', '🚓 Rammed a police car'), 1500] };
const fmtM = v => '$' + Math.round(v).toLocaleString('en-US');
function dirName(c) { const a = Math.atan2(c.vx, c.vz), s = Math.abs(c.vf) < 2 ? -1 : Math.round(((a + TAU) % TAU) / (Math.PI / 2)) % 4; return s < 0 ? T('עומד', 'stopped') : [T('צפונה', 'north'), T('מזרחה', 'east'), T('דרומה', 'south'), T('מערבה', 'west')][s]; }
function streetName(x, z) { const [i, j] = nearNode(x, z), onX = Math.abs(z - (j * P - O)) < HW + 1; return onX ? T('בשדרה ' + (j + 1), 'on Avenue ' + (j + 1)) : T('ברחוב ' + (i + 1), 'on Street ' + (i + 1)); }
let radioT = 0; function radio(txt) { radioVoice(txt); const r = $('radio'); r.textContent = '📻 ' + txt; r.hidden = false; r.classList.remove('on'); void r.offsetWidth; r.classList.add('on'); radioT = 4.5; }
let crimeT = 0; function showCrime(a, b) { $('crimeA').textContent = a; $('crimeB').textContent = b; const el = $('crime'); el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); crimeT = 3.2; }
function hideCrime() { $('crime').hidden = true; crimeT = 0; $('radio').hidden = true; radioT = 0; radioQuiet(); }
function offense(type, extra) { if (G.state !== 'play' || G.side !== 'rob' || window.__noCrime) return; if (gt - (G.offT[type] || -99) < 4) return; G.offT[type] = gt; const me = G.me;
  G.crimes.push(type); G.bounty += CRIME[type][1]; const title = CRIME[type][0] + (extra ? ' – ' + extra : '');
  if (G.heat === 0) { showCrime(title, T('🚨 המשטרה בדרך!', '🚨 Police on the way!')); startPursuit(type); }
  else { showCrime(title, T('➕ עוד עבירה ברשימה', '➕ Added to your record')); G.spotT = 0; G.heatT += 12; }
  A.tone(1200, .08, 'square', .05); A.tone(900, .08, 'square', .05, .1); }
function startPursuit(type) { const me = G.me, L = G.cfg; MUS.play('pursuit', 2); G.heat = L.heat; G.pursuits++; G.spotT = 0; G.heatT = 0; G.spikeT = 12; G.blockT = 26; G.maxHeat = Math.max(G.maxHeat, G.heat);
  for (const c of G.cops) { c.mode = 'chase'; setSiren(c, true); c.wp = null; c.st.max = COPCAR.max + G.heat * .6; }
  const car = CARS.rob[S.car.rob || 0].n; setTimeout(() => G.state === 'play' && radio(T(`מוקד לכל הניידות: ${car} ${streetName(me.x, me.z)}, נוסע ${dirName(me)}. לעצור אותו!`, `Dispatch to all units: ${car} ${streetName(me.x, me.z)}, heading ${dirName(me)}. Stop that car!`)), 700);
  A.tone(700, .25, 'triangle', .06); A.tone(1000, .25, 'triangle', .06, .25); }
function endPursuit() { const me = G.me, L = G.cfg; MUS.play('cruise', 1); G.heat = 0; G.bust = 0; G.spotT = 0; heliShow(false); pop(T('😎 התחמקתם! המרדף נגמר', '😎 You got away! Pursuit over'), 'gold'); A.voice('yay', .9);
  radio(T('מוקד: איבדנו אותו. כל הניידות חוזרות לסיור.', 'Dispatch: we lost him. All units back to patrol.'));
  for (const c of G.cops) if (c.mode === 'block') { c.mode = 'gone'; } else { c.mode = 'patrol'; setSiren(c, false); c.st.max = COPCAR.max; c.want = rnd(11, 13.5); assignPath(c); }
  for (let i = G.cops.length - 1; i >= 0; i--) { const c = G.cops[i]; if (c.mode === 'gone' || (G.cops.length > L.patrol && Math.hypot(c.x - me.x, c.z - me.z) > 60)) { removeCar(c); G.cops.splice(i, 1); } } }
function crimeWatch(dt) { const me = G.me, sp = kmh(me.vf);
  // red lights: checked when we roll into a crossing
  const [ri, rj] = nearNode(me.x, me.z), [nx, nz] = nodeP(ri, rj), inside = Math.abs(me.x - nx) < HW && Math.abs(me.z - nz) < HW, key = inside ? ri * 20 + rj : -1;
  if (inside && me.nodeK !== key) { const axis = Math.abs(me.px - nx) >= HW - .01 ? 0 : 1, toward = axis ? (nz - me.pz) * me.vz : (nx - me.px) * me.vx;
    if (toward > 0 && Math.abs(me.vf) > 4 && sig(ri, rj, axis) === 'r' && sig(ri, rj, axis, gt - .8) === 'r') offense('red'); }
  me.nodeK = key; me.px = me.x; me.pz = me.z;
  // speed cameras
  for (const c of CAMS) { if (c.flash) c.flash.visible = gt - c.t < .12; if (sp > LIMIT && gt - c.t > 5 && Math.hypot(c.x - me.x, c.z - me.z) < 13) { c.t = gt; A.noise(.08, 'highpass', 5000, 1, .12); flash(.35); offense('speed', Math.round(sp) + T(' קמ״ש', ' km/h')); } }
  // a patrol car that sees you speeding
  if (G.heat === 0 && sp > LIMIT + 6) for (const c of G.cops) if (c.mode === 'patrol' && Math.hypot(c.x - me.x, c.z - me.z) < 48 && los(c.x, c.z, me.x, me.z)) { offense('speed', Math.round(sp) + T(' קמ״ש', ' km/h')); break; } }
const billG = new THREE.PlaneGeometry(1.1, .55), billM = new THREE.MeshBasicMaterial({ map: billTex, side: THREE.DoubleSide, transparent: true });
function flyBills(n, from) { const [tx, tz] = BANK.door; for (let k = 0; k < n; k++) { const m = new THREE.Mesh(billG, billM); m.position.set(from.x, 1.4, from.z); scene.add(m); G.bills.push({ m, t: -k * .07, x0: from.x + rnd(-.8, .8), z0: from.z + rnd(-.8, .8), x1: tx + rnd(-2, 2), z1: tz + rnd(-.5, .5), y1: 4 + rnd(0, 2), h: 5 + rnd(0, 3), sp: rnd(6, 12) }); } }
function updBills(dt) { for (let i = G.bills.length - 1; i >= 0; i--) { const b = G.bills[i]; b.t += dt; const u = clamp(b.t / .85, 0, 1); if (b.t < 0) { b.m.visible = false; continue; } b.m.visible = true;
    b.m.position.set(lerp(b.x0, b.x1, u), lerp(1.4, b.y1, u) + Math.sin(u * Math.PI) * b.h, lerp(b.z0, b.z1, u)); b.m.rotation.set(b.t * b.sp, b.t * b.sp * .7, b.t * 3); b.m.scale.setScalar(1 - u * .5); if (u >= 1) { scene.remove(b.m); G.bills.splice(i, 1); } } }
function bankTick(dt) { const me = G.me, d = Math.hypot(me.x - BANK.x, me.z - BANK.z);
  if (d < BANK.r && G.carry > 0) { if (!G.inBank) { G.inBank = 1; sfxRegister(); G.depT = .55; } G.depT -= dt; if (G.depT <= 0) { G.depT = .32; sfxCoin(); G.carry--; G.banked++; G.cashCarry -= G.bagV; G.cashBank += G.bagV; S.cash = (S.cash || 0) + G.bagV; S.save(); flyBills(6, me);
      pop(T('🏦 הופקד! ', '🏦 Banked! ') + '+' + fmtM(G.bagV), 'gold sm');
      if (G.banked >= G.need) setTimeout(win, 500); } } else { G.depT = .15; if (d > BANK.r + 2) G.inBank = 0; } }
function robLogic(dt) { const me = G.me, L = G.cfg; crimeWatch(dt); bankTick(dt); if (G.state !== 'play') return;
  for (let i = G.cops.length - 1; i >= 0; i--) { const c = G.cops[i]; if (Math.hypot(c.x - me.x, c.z - me.z) > 210) { removeCar(c); G.cops.splice(i, 1); } }
  if (G.heat === 0) { // calm: police just patrol the streets
    if (G.cops.filter(c => c.mode === 'patrol').length < L.patrol) spawnCop([me.x, me.z], [90, 170], 'patrol');
    G.bust = Math.max(0, G.bust - dt / 1.4); heliShow(false); if (me.hp <= 0 && !window.__nobust) lose(T('הרכב התרסק – נגרר! 🚔', 'Car wrecked – towed! 🚔'), true); return; }
  // ---- pursuit ----
  G.maxHeat = Math.max(G.maxHeat, G.heat);
  const want = [0, 1, 2, 2, 3, 4][G.heat]; if (G.cops.filter(c => c.mode === 'chase' || c.mode === 'search').length < want) { const c = spawnCop([me.x, me.z]); c.mode = 'chase'; }
  for (const c of G.cops) if (c.mode === 'patrol') { c.mode = 'chase'; setSiren(c, true); }
  let seen = false; for (const c of G.cops) { const d = Math.hypot(c.x - me.x, c.z - me.z); if (d < 46 && los(c.x, c.z, me.x, me.z)) seen = true; }
  const inLight = heli.on && Math.hypot(heli.x - me.x, heli.z - me.z) < 10; if (inLight) seen = true;
  if (seen) { G.spotT = 0; for (const c of G.cops) if (c.mode === 'search') { c.mode = 'chase'; setSiren(c, true); } }
  else { G.spotT += dt; if (G.spotT > 5) { G.spotT = 0; G.heat--; G.lostCount++; if (G.heat <= 0) { endPursuit(); return; } pop(T('😎 הם מאבדים אתכם!', '😎 They are losing you!'), 'gold sm'); radio(T('מוקד: אין קשר עין. ממשיכים לחפש באזור.', 'Dispatch: no visual. Keep searching the area.'));
      for (const c of G.cops) if (Math.hypot(c.x - me.x, c.z - me.z) > 60) { c.mode = 'search'; assignPath(c); } } }
  G.heatT += dt; if (G.heatT > 60 && G.heat < G.cfg.maxH) { G.heatT = 0; G.heat++; pop(T('🚨 רמת המרדף עלתה!', '🚨 Heat level up!'), 'sm'); radio(T('מוקד: שולחים תגבורת!', 'Dispatch: sending backup!')); }
  heliShow(G.heat >= 3 && G.cfg.maxH >= 3 ? true : false);
  for (let i = G.cops.length - 1; i >= 0; i--) { const c = G.cops[i]; if (G.cops.length > want + 1 && c.mode === 'search' && Math.hypot(c.x - me.x, c.z - me.z) > 90) { removeCar(c); G.cops.splice(i, 1); } }
  // spikes & roadblocks
  if (G.cfg.spikes && G.heat >= 2) { G.spikeT -= dt; if (G.spikeT <= 0 && me.vf > 10) { const s = placeSpikes(me, 70 + Math.random() * 20); G.spikeT = s ? rnd(22, 30) : 2; if (s) { pop(T('⚠️ דוקרנים על הכביש לפניכם!', '⚠️ Spike strip ahead!'), 'sm'); radio(T('ניידת 4: פורסים דוקרנים לפניו!', 'Unit 4: laying spikes ahead of him!')); A.tone(880, .12, 'square', .05); A.tone(660, .12, 'square', .05, .14); } } }
  if (G.cfg.block && G.heat >= 3) { G.blockT -= dt; if (G.blockT <= 0 && me.vf > 12) { const s = placeSpikes(me, 90); G.blockT = s ? rnd(28, 36) : 3; if (s) { for (const k of [-1, 1]) { const c = spawnCop([s.x, s.z], [0, 1], 'block'); const off = 4.5 * k; place(c, s.x + (s.alongZ ? off : 0), s.z + (s.alongZ ? 2.8 : 0) + (s.alongZ ? 0 : off), s.alongZ ? Math.PI / 2 + k * .5 : k * .5); c.x += s.alongZ ? 0 : 2.8; c.mode = 'block'; } pop(T('🚧 מחסום משטרתי!', '🚧 Police roadblock!'), ''); radio(T('מוקד: מחסום מוכן. הוא לא יעבור!', 'Dispatch: roadblock set. He won’t get through!')); } } }
  // bust meter
  let close = false, nearC = 1e9; for (const c of G.cops) { const dd = Math.hypot(c.x - me.x, c.z - me.z); if (c.mode === 'chase') nearC = Math.min(nearC, dd); if (dd < 5.6 && c.mode === 'chase') close = true; } if (nearC < 25 && !S.bustTip) { S.bustTip = 1; S.save(); toast(T('🚔 שימו לב: אם ניידת נוגעת בכם כשאתם כמעט עומדים – מד התפיסה מתמלא, ואחרי 3 שניות נתפסים! הדרך לברוח: לא לעצור ולהמשיך לנסוע.', '🚔 Heads up: if a cop car touches you while you are almost stopped, the catch meter fills – 3 seconds and you are busted! To escape: keep moving.'), 6000); } if (close && Math.abs(me.vf) < 6 && !window.__nobust) G.bust = Math.min(1, G.bust + dt / 3.4); else G.bust = Math.max(0, G.bust - dt / 1.1);
  if (G.bust >= 1) lose(T('נתפסתם! 🚔', 'BUSTED! 🚔'), true); else if (me.hp <= 0 && !window.__nobust) lose(T('הרכב התרסק – נתפסתם! 🚔', 'Car wrecked – BUSTED! 🚔'), true); }
function copLogic(dt) { const me = G.me;
  for (const r of G.robs) { if (r.caught) continue; const d = Math.hypot(r.x - me.x, r.z - me.z); if ((d < 8 && Math.abs(r.vf) < 6) || r.hp <= 0) r.bust = Math.min(1, r.bust + dt / (r.hp <= 0 ? .4 : 1.4)); else r.bust = Math.max(0, r.bust - dt / 2);
    if (r.bust >= 1) { r.caught = 1; G.caught++; r.siren = false; slow(1.4); flash(.6); pop(T('🚔 נתפס! עבודה מצוינת!', '🚔 CAUGHT! Great job!'), 'blue'); A.voice('yay', 1); [0, 4, 7, 12].forEach((k2, j) => A.tone(523 * Math.pow(2, k2 / 12), .2, 'triangle', .07, j * .08));
      setTimeout(() => { removeCar(r); G.robs.splice(G.robs.indexOf(r), 1); if (G.state !== 'play') return; if (G.caught >= G.need) win(); else if (G.robs.length + G.caught < G.need) { spawnRobber(0); pop(T('😜 גנב חדש נמלט!', '😜 Another robber is fleeing!'), 'sm'); } }, 1500); } }
  me.hp = Math.max(me.maxHp * .15, me.hp); }
function updCam(dt) { const me = G.me; if (!me) return; const sp = Math.abs(me.vf); if (G.state === 'title' && window.__cam) { const q = window.__cam; camera.position.set(...q.p); camera.lookAt(...q.l); camera.fov = q.f || 50; camera.updateProjectionMatrix(); return; }
  if (G.state === 'title') { const t = gt * .12; const tg = G.robs[0] || me; camLook.lerp(V3(tg.x, 1.5, tg.z), 1 - Math.exp(-3 * dt)); camPos.lerp(V3(tg.x - Math.sin(tg.a + Math.sin(t) * .9) * 16, 7.5 + Math.sin(t * .7) * 2, tg.z - Math.cos(tg.a + Math.sin(t) * .9) * 16), 1 - Math.exp(-2.5 * dt)); camera.position.copy(camPos); camera.lookAt(camLook); camera.fov = 58; camera.updateProjectionMatrix(); return; }
  if (G.state === 'end' && G.endOrbit) { const t = gt * .35, oa = me.g.userData.spr ? me.a + Math.PI + Math.sin(t) * .7 : t; camPos.lerp(V3(me.x + Math.sin(oa) * 14, 6, me.z + Math.cos(oa) * 14), 1 - Math.exp(-2 * dt)); camLook.lerp(V3(me.x, 1, me.z), 1 - Math.exp(-4 * dt)); camClip(me); }
  else { const vh = sp > 3 ? Math.atan2(me.vx, me.vz) : me.a; const blend = me.vf < -1 ? me.a : vh; camYaw += wrapPi(lerp(me.a, me.a + wrapPi(blend - me.a), .35) - camYaw) * (1 - Math.exp(-(me.g.userData.spr ? 6.5 : 4.5) * dt)); const spr = true, dist = (spr ? 7.4 : 9.5) + sp * (spr ? .028 : .07), hgt = (spr ? 2.85 : 3.6) + sp * (spr ? .012 : .025);
    const want = V3(me.x - Math.sin(camYaw) * dist, hgt, me.z - Math.cos(camYaw) * dist); camPos.lerp(want, 1 - Math.exp(-7 * dt)); camLook.lerp(V3(me.x + Math.sin(me.a) * 6, 1.1, me.z + Math.cos(me.a) * 6), 1 - Math.exp(-9 * dt)); }
  camClip(me);
  camera.position.copy(camPos); if (shake > 0) { camera.position.x += rnd(-1, 1) * shake * .5; camera.position.y += rnd(-1, 1) * shake * .35; shake = Math.max(0, shake - dt * 2.2); } camera.lookAt(camLook);
  const fov = 62 + Math.min(16, sp * .32) + (me.ctl.nit && me.nitro > 0 ? 9 : 0); camera.fov = lerp(camera.fov, fov, 1 - Math.exp(-4 * dt)); camera.updateProjectionMatrix();
  // lights follow
  moonL.position.set(me.x - 40, 110, me.z - 55); moonL.target.position.set(me.x, 0, me.z); headL.position.set(me.x + Math.sin(me.a) * 1.8, 1.0, me.z + Math.cos(me.a) * 1.8); headL.target.position.set(me.x + Math.sin(me.a) * 20, 0, me.z + Math.cos(me.a) * 20);
  E.sky.position.copy(camera.position); E.stars.position.copy(camera.position);
  // objective arrow
  let tg = null, bd = 1e9; const toBank = G.side === 'rob' && G.carry > 0 && (G.bags.length === 0 || G.carry >= 4 || G.banked + G.carry >= G.need); if (toBank) { tg = BANK; bd = Math.hypot(BANK.x - me.x, BANK.z - me.z); } else for (const p of G.side === 'rob' ? G.bags : G.robs.filter(r => !r.caught)) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < bd) { bd = d; tg = p; } } G.toBank = toBank; arrow.visible = !!tg && G.state === 'play' && bd > 14; arrow.material.color.copy(toBank ? C('#ffb21f').multiplyScalar(1.6) : C('#ffd23a').multiplyScalar(1.3));
  G.route = null; if (tg) { const [wx, wz, wn] = routeTo(me, tg.x, tg.z); G.route = { wx, wz, wn, tx: tg.x, tz: tg.z }; arrow.position.set(me.x, 2.7 + Math.sin(gt * 4) * .12, me.z); arrow.lookAt(wx, 2.7, wz); if (Math.hypot(camPos.x - me.x, camPos.z - me.z) < 6) arrow.visible = false; } }
function routeTo(me, tx, tz) { if (Math.hypot(tx - me.x, tz - me.z) < 50 && los(me.x, me.z, tx, tz)) return [tx, tz, null];
  const [ti, tj] = nearNode(tx, tz), gi = (me.x + O) / P, gj = (me.z + O) / P, ri = clamp(Math.round(gi), 0, NB), rj = clamp(Math.round(gj), 0, NB); const ok = ([i, j]) => i >= 0 && j >= 0 && i <= NB && j <= NB; const man = ([i, j]) => Math.abs(i - ti) + Math.abs(j - tj);
  let best = null, bs = 1e9; const near = Math.hypot(me.x - (ri * P - O), me.z - (rj * P - O)) < 11;
  const cands = near ? DIRS.map(([dx, dz]) => [ri + dx, rj + dz]).filter(ok) : (Math.abs(me.z - (rj * P - O)) < Math.abs(me.x - (ri * P - O)) ? [[Math.floor(gi), rj], [Math.ceil(gi), rj]] : [[ri, Math.floor(gj)], [ri, Math.ceil(gj)]]).filter(ok);
  if (near && man([ri, rj]) === 0) return [tx, tz, [ri, rj]];
  for (const c of cands) { const [x, z] = nodeP(...c); const sc = man(c) + Math.hypot(x - me.x, z - me.z) / P * .9; if (sc < bs) { bs = sc; best = c; } } if (!best) return [tx, tz, null]; const [x, z] = nodeP(...best); return [x, z, best]; }
function camClip(me) { const fx = camPos.x, fz = camPos.z, L = Math.hypot(fx - me.x, fz - me.z); if (L < 2) return; let ok = L; for (let s = 1.2; s <= L + .6; s += .6) { const t = Math.min(1, s / L); if (solidAt(lerp(me.x, fx, t), lerp(me.z, fz, t))) { ok = Math.max(2.2, s - 1.4); break; } }
  if (ok < L) { camPos.x = me.x + (fx - me.x) * ok / L; camPos.z = me.z + (fz - me.z) * ok / L; camPos.y = Math.max(camPos.y, 3.6 + (L - ok) * .45); } }
function slow(t) { G.slowT = t; } function flash(v) { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = v; requestAnimationFrame(() => { f.style.transition = 'opacity .6s'; f.style.opacity = 0; }); }

/* ================= FLOW ================= */
function setStars(n) { [...$('eStars').children].forEach((e, k) => { e.classList.toggle('on', k < n); e.style.animationDelay = k * .25 + 's'; }); }
function begin() { const side = S.side, lvl = S.lvl[side] || 0; startRound(side, lvl); $('title').hidden = true; ['hud', 'mini', 'spd', 'cL', 'cR', 'bNit'].forEach(id => $(id).hidden = false); $('carryP').hidden = $('bankC').hidden = S.side !== 'rob'; $('drift').hidden = true; G.driftT = 0; G.driftOn = 0; $('sigW').hidden = true; $('jail').hidden = true; $('endSheet').hidden = $('pauseSheet').hidden = true;
  G.state = 'count'; let n = 3; camPos.set(G.me.x, 14, G.me.z - 26); camYaw = G.me.a; A.loopTone('eng', 'sawtooth', 55, .035); A.loopTone('eng2', 'square', 28, .018); A.loopOn('skid', 'bandpass', 2400, 7, 0); A.loopTone('sir', 'triangle', 720, 0);
  MUS.play(G.side === 'rob' ? 'cruise' : 'cop', 1); G.inBank = 0;
  pop(G.side === 'rob' ? T(`הביאו ${G.need} שקי כסף לבנק 🏦`, `Bring ${G.need} money bags to the bank 🏦`) : T(`עצרו ${G.need === 1 ? 'את הגנב' : G.need + ' גנבים'}! נגחו בהם עד שייעצרו`, (G.need > 1 ? `Bust ${G.need} robbers! Ram them until they stop` : 'Bust the robber! Ram them until they stop')), 'sm');
  if (G.side === 'rob') setTimeout(() => G.state === 'play' && radio(T('המשטרה בסיור. סעו לפי החוק – אדום עוצרים, עד 90 קמ״ש – ואף אחד לא ירדוף אחריכם.', 'Police are on patrol. Drive by the rules – stop on red, max 90 km/h – and nobody chases you.')), 2600);
  const tick = () => { if (G.state !== 'count') return; if (n > 0) { $('cd').innerHTML = `<b>${n}</b>`; A.tone(440, .15, 'square', .06); n--; setTimeout(tick, 800); } else { $('cd').innerHTML = `<b>GO!</b>`; A.tone(880, .4, 'square', .07); G.state = 'play'; setTimeout(() => $('cd').innerHTML = '', 800);
    if (!S.tut) { S.tut = 1; S.save(); setTimeout(() => toast(isTouch ? T('⏩ גז · ◀ ▶ היגוי · ⏪ בלם/רוורס · ⚡ ניטרו', '⏩ gas · ◀ ▶ steer · ⏪ brake/reverse · ⚡ nitro') : T('חיצים/WASD · רווח = ניטרו · Shift = החלקה' + (G.side === 'cop' ? ' · E = קוצים' : ''), 'Arrows/WASD · Space = nitro · Shift = drift' + (G.side === 'cop' ? ' · E = spikes' : '')), 4500), 600); } } }; setTimeout(tick, 600); }
function win() { if (G.state !== 'play') return; G.state = 'end'; MUS.sting('win'); MUS.level(1); G.endOrbit = 1; slow(1.6); flash(.8); const tl = G.timeL / G.cfg.time, hp = G.me.hp / G.me.maxHp; const stars = tl > .33 && hp > .4 ? 3 : tl > .15 ? 2 : 1; const k = G.side + G.lvl; if ((S.stars[k] || 0) < stars) S.stars[k] = stars; if (G.lvl < 5 && (S.lvl[G.side] || 0) <= G.lvl) S.lvl[G.side] = G.lvl + 1; S.save();
  pop(G.side === 'rob' ? T('🏦 הכסף בבנק!', '🏦 THE CASH IS BANKED!') : T('🚔 העיר בטוחה!', '🚔 CITY SAFE!'), 'gold'); [0, 4, 7, 12, 16].forEach((k2, i) => A.tone(523 * Math.pow(2, k2 / 12), .3, 'triangle', .08, i * .1)); A.voice('yay', 1.2);
  setTimeout(() => endSheet(true, stars), 2200); }
function lose(msg, busted) { if (G.state !== 'play') return; G.state = 'end'; MUS.sting('lose'); MUS.level(1); G.endOrbit = 1; slow(1.6); flash(.5); pop(msg, busted ? '' : 'sm'); A.tone(300, .5, 'sawtooth', .08, 0, 120); A.voice('aww', .9); hideCrime(); if (busted) { for (const c of G.cops) { c.ctl.gas = 0; } }
  G.lost = G.side === 'rob' && busted ? G.cashCarry : 0; if (G.side === 'rob' && busted) { setTimeout(() => radioVoice(T('ניידת שבע למוקד. החשוד בידינו. סוף.', 'Unit seven to dispatch. Suspect in custody. Over.')), 600); setTimeout(jail, 1400); setTimeout(() => endSheet(false, 0), 5200); } else setTimeout(() => endSheet(false, 0), 2200); }
function jail() { if (G.state !== 'end') return; const j = $('jail'); $('jT').textContent = T('נתפסתם!', 'Busted!'); $('jL').textContent = G.lost > 0 ? T('💸 הכסף שבידיים הוחרם: ', '💸 Cash you carried was taken: ') + fmtM(G.lost) : T('לא היה כסף בידיים – יופי!', 'You carried no cash – nice!');
  $('jB').textContent = T('🏦 בבנק שלכם נשאר: ', '🏦 Still safe in your bank: ') + fmtM(S.cash || 0); j.hidden = false; j.classList.remove('on'); void j.offsetWidth; j.classList.add('on'); [0, 3, 7].forEach((k, i) => A.tone(392 * Math.pow(2, -k / 12), .35, 'triangle', .06, i * .22)); A.noise(.4, 'lowpass', 500, 1, .12, .55); }
function endSheet(ok, stars) { if (G.state !== 'end') return; A.loopOff('sir'); A.loopOff('skid'); $('jail').hidden = true; $('eT').textContent = ok ? (G.side === 'rob' ? T('הכסף בבנק! 🏦', 'Cash banked! 🏦') : T('כל הגנבים נתפסו! 🚔', 'All robbers caught! 🚔')) : (G.side === 'rob' ? (G.timeL <= 0 ? T('נגמר הזמן ⏰', 'Time’s up ⏰') : T('נתפסתם… 🚔', 'Busted… 🚔')) : T('הגנבים ברחו… ⏰', 'They got away… ⏰')); setStars(stars);
  $('eP').textContent = ok ? T(`שלב ${G.lvl + 1} הושלם!`, `Level ${G.lvl + 1} complete!`) : T('נסו שוב – אתם יכולים!', 'Try again – you’ve got this!');
  const cnt = k => G.crimes.filter(c => c === k).length, rap = ['red', 'speed', 'crash', 'hitcop'].filter(k => cnt(k)).map(k => CRIME[k][0].split(' ')[0] + '×' + cnt(k)).join('  ');
  const rows = G.side === 'rob' ? [[T('🏦 הופקד בבנק', '🏦 Banked'), fmtM(G.cashBank) + ` (${G.banked}/${G.need})`], ...(G.lost > 0 ? [[T('💸 הוחרם', '💸 Taken'), fmtM(G.lost)]] : []), [T('🚨 עבירות', '🚨 Offenses'), rap || T('אפס – נהג למופת 😇', 'none – model driver 😇')], [T('⭐ מרדף הכי חם', '⭐ Top heat'), G.maxHeat ? '★'.repeat(G.maxHeat) : '—'], [T('😎 התחמקויות', '😎 Escapes'), G.lostCount], [T('💰 סה״כ בבנק שלכם', '💰 Your bank total'), fmtM(S.cash || 0)]] : [[T('גנבים שנתפסו', 'Robbers caught'), `${G.caught}/${G.need}`], [T('זמן שנשאר', 'Time left'), fmt(Math.max(0, G.timeL))]];
  $('eRes').innerHTML = rows.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join(''); $('eNext').hidden = !ok || G.lvl >= 5; $('endSheet').hidden = false; }
$('eAgain').onclick = () => { $('endSheet').hidden = true; begin(); }; $('eNext').onclick = () => { S.lvl[G.side] = Math.min(5, G.lvl + 1); S.save(); $('endSheet').hidden = true; begin(); }; $('eMap').onclick = () => showTitle();
function pause() { if (G.state !== 'play' && G.state !== 'count') return; G.prev = G.state; G.state = 'pause'; $('pauseSheet').hidden = false; A.allOff(); }
$('pauseBtn').onclick = pause; $('pGo').onclick = () => { $('pauseSheet').hidden = true; G.state = G.prev === 'count' ? 'play' : G.prev; A.loopTone('eng', 'sawtooth', 55, .035); A.loopTone('eng2', 'square', 28, .018); A.loopOn('skid', 'bandpass', 2400, 7, 0); A.loopTone('sir', 'triangle', 720, 0); };
$('pRestart').onclick = () => { $('pauseSheet').hidden = true; begin(); }; $('pMap').onclick = () => { $('pauseSheet').hidden = true; showTitle(); };
function renderTitle() { const side = S.side; $('sides').innerHTML = [['rob', '🦹', T('גנבים', 'Robbers'), T('אוספים כסף ומפקידים בבנק', 'Grab cash & bank it')], ['cop', '🚓', T('שוטרים', 'Cops'), T('רודפים ותופסים', 'Chase & catch')]].map(([k, ic, n, d]) => `<button class="${k}${side === k ? ' on' : ''}" data-s="${k}"><i>${ic}</i>${n}<small>${d}</small></button>`).join('');
  $('brief').textContent = side === 'rob' ? T('אספו שקי כסף והביאו אותם לבנק 🏦 – רק כסף שבבנק נשאר שלכם. המשטרה רודפת רק אחרי עבירה: אור אדום 🚦, מהירות מעל 90 📸 או תאונה 💥. נתפסתם? הכסף שבידיים הולך.', 'Grab money bags and bring them to the bank 🏦 – only banked cash is yours. Police only chase after an offense: red light 🚦, over 90 km/h 📸 or a crash 💥. Busted? You lose what you carry.') : T('רדפו אחרי הגנבים ונגחו בהם עד שייתפסו. יש לכם מסוק עם זרקור ודוקרנים להניח לפניהם!', 'Chase the robbers and bump them until they stop. You have a searchlight chopper and spike strips!');
  const un = S.lvl[side] || 0; $('lvls').innerHTML = LV[side].map((l, i) => { const st = S.stars[side + i] || 0, lock = i > Math.max(un, ...Object.keys(S.stars).filter(k => k.startsWith(side) && S.stars[k]).map(k => +k.slice(3) + 1)); return `<button class="${i === un ? 'on' : ''}${lock ? ' lock' : ''}" data-l="${i}">${lock ? '🔒' : i + 1}<small>${'★'.repeat(st)}${'☆'.repeat(3 - st)}</small></button>`; }).join('');
  const cs = CARS[side][S.car[side] || 0]; $('vName').textContent = cs.n; $('vDesc').textContent = cs.d; const bars = [[T('מהירות', 'Speed'), (cs.max - 30) / 9], [T('תאוצה', 'Accel'), (cs.acc - 11) / 6.5], [T('אחיזה', 'Grip'), (cs.grip - 4) / 4.5], [T('חוזק', 'Toughness'), cs.hp / 220]]; $('vBars').innerHTML = bars.map(([n, v]) => `<span>${n}</span><i><b style="width:${Math.round(clamp(v, .08, 1) * 100)}%"></b></i>`).join('');
  $('cashW').hidden = side !== 'rob'; $('cashL').textContent = T('הבנק שלכם', 'Your bank'); $('cashT').textContent = fmtM(S.cash || 0); const own = side !== 'rob' || S.owned.includes(S.car.rob || 0), pr = cs.price || 0; $('vsel').classList.toggle('locked', !own); $('vPrice').hidden = own; $('vPrice').textContent = '🔒 ' + fmtM(pr);
  $('goBtn').classList.toggle('buy', !own); $('goBtn').disabled = !own && (S.cash || 0) < pr; $('goBtn').textContent = !own ? ((S.cash || 0) >= pr ? T('🔓 קנייה: ', '🔓 Buy: ') + fmtM(pr) : T('חסר עוד ', 'Need ') + fmtM(pr - (S.cash || 0)) + T(' בבנק', ' more')) : side === 'rob' ? T('💰 יוצאים לעבודה!', '💰 Hit the streets!') : T('🚨 יוצאים למרדף!', '🚨 Start the chase!'); }
$('sides').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; A.ac(); S.side = b.dataset.s; S.save(); A.tone(S.side === 'cop' ? 900 : 500, .1, 'square', .05); renderTitle(); attract(); };
$('lvls').onclick = e => { const b = e.target.closest('[data-l]'); if (!b || b.classList.contains('lock')) return; S.lvl[S.side] = +b.dataset.l; S.save(); A.tone(700, .08, 'triangle', .05); renderTitle(); };
$('vPrev').onclick = () => { const n = CARS[S.side].length; S.car[S.side] = ((S.car[S.side] || 0) + n - 1) % n; S.save(); renderTitle(); attract(); }; $('vNext').onclick = () => { const n = CARS[S.side].length; S.car[S.side] = ((S.car[S.side] || 0) + 1) % n; S.save(); renderTitle(); attract(); };
$('goBtn').onclick = () => { A.ac(); const cs = CARS[S.side][S.car[S.side] || 0]; if (S.side === 'rob' && !S.owned.includes(S.car.rob || 0)) { if ((S.cash || 0) < cs.price) return; S.cash -= cs.price; S.owned.push(S.car.rob || 0); S.save(); [0, 4, 7, 12].forEach((k, i) => A.tone(660 * Math.pow(2, k / 12), .15, 'triangle', .07, i * .07)); toast(T('🚗 ' + cs.n + ' שלכם!', '🚗 The ' + cs.n + ' is yours!'), 1800); renderTitle(); return; } begin(); };
function attract() { clearRound(); G.side = 'cop'; G.cfg = LV.cop[1]; G.heat = 2; const side = S.side, cs = CARS[side][S.car[side] || 0]; const [sx, sz] = nodeP(4, 4);
  const hero = makeCar(cs.k, cs.c, 'me', cs); G.me = hero; place(hero, sx - LANE, sz + 10, 0); hero.hp = 999; for (let i = 0; i < (LOW ? 10 : 18); i++) spawnCiv([sx, sz]);
  if (side === 'rob') { const r = G.me; r.role = 'rob'; G.robs = [r]; r.st.max = 26; assignPath(r); for (let i = 0; i < 2; i++) { const c = spawnCop([r.x, r.z], [16, 40]); c.st.max = 25; } }
  else { const r = makeCar('g:ember', '#ff3a2a', 'rob', { max: 26, acc: 13, grip: 7, turn: 2.3, mass: 1.1, hp: 999 }); place(r, sx - LANE, sz + 26, 0); assignPath(r); G.robs = [r]; G.cops = [hero]; hero.mode = 'chase'; hero.stuck = 0; }
  heliShow(true); heli.x = sx; heli.z = sz; }
function showTitle() { G.state = 'title'; A.allOff(); radioQuiet(); MUS.play('title', 1); $('title').hidden = false; ['hud', 'mini', 'spd', 'cL', 'cR', 'bNit', 'bSpk', 'endSheet', 'pauseSheet', 'bustW', 'jail', 'crime', 'radio'].forEach(id => $(id).hidden = true); $('cd').innerHTML = ''; $('msg').innerHTML = ''; G.endOrbit = 0; renderTitle(); attract(); }
function titleSim(dt) { // attract mode: hero is AI too
  const me = G.me; const r = G.robs[0]; if (S.side === 'rob') { aiRob(me, dt, G.cops[0] || me); for (const c of G.cops) aiCop(c, dt, me); } else { aiRob(r, dt, me); aiCop(me, dt, r); }
  me.ctl.nit = 0; }
$('pauseBtn').innerHTML = ICO.pause('#ffffff'); $('homeT').innerHTML = ICO.home('#ffffff'); soundButton('sndBtn2', S, A, '#14162a'); qualityButton('qBtn', S); hubButtons(['homeT'], A);
$('pT').textContent = T('הפסקה', 'Paused'); $('pMap').textContent = T('תפריט', 'Menu'); $('pRestart').textContent = T('מהתחלה', 'Restart'); $('pGo').textContent = T('ממשיכים ▶', 'Resume ▶'); $('eMap').textContent = T('תפריט', 'Menu'); $('eAgain').textContent = T('שוב', 'Again'); $('eNext').textContent = T('השלב הבא ◀', 'Next level ▶');
let last = performance.now();
function loop(now) { requestAnimationFrame(loop); let dt = Math.min(.05, (now - last) / 1000) * (window.__fast || 1); last = now; A.tick(); if (G.state === 'pause') { E.render(); return; }
  if (G.slowT > 0) { G.slowT -= dt; dt *= .3; } const n = Math.ceil(dt / (1 / 60)); const h = dt / n;
  for (let i = 0; i < n; i++) { if (G.state === 'title') { titleSim(h); simTitle(h); } else sim(h); }
  if (G.state !== 'title') { hud(dt); drawMini(); } for (const c of cars) if (c.g.userData.spr) c.g.userData.spr.update(camera, c.g.rotation.y); E.render(); }
function simTitle(dt) { gt += dt; updSignals(); const me = G.me; for (const c of G.civs) aiCiv(c, dt); for (const c of cars) drive(c, dt); hitCars(); for (const c of cars) hitWalls(c, dt); for (const c of cars) { c.g.position.set(c.x, 0, c.z); c.g.rotation.y = c.a; } for (const c of G.civs) if (Math.hypot(c.x - me.x, c.z - me.z) > 150) respawnCiv(c, [me.x, me.z]);
  const tg = G.robs[0] || me; heli.x = lerp(heli.x, tg.x, dt * .8); heli.z = lerp(heli.z, tg.z, dt * .8); const hy = 28; heli.g.position.set(heli.x - 6, hy, heli.z - 8); heli.rot.rotation.y = gt * 28; heli.rot2.rotation.y = gt * 28 + Math.PI / 2; heli.spot.position.set(tg.x, .02, tg.z); const top = heli.g.position.clone(); top.y -= 1.2; heli.cone.position.copy(top); heli.cone.scale.set(1, top.y, 1); heli.cone.lookAt(tg.x, 0, tg.z); heli.cone.rotateX(-Math.PI / 2); heli.L.position.copy(top); heli.L.target.position.set(tg.x, 0, tg.z);
  const ph = Math.floor(gt * 7) % 4; barR.color.setRGB(ph < 2 ? 3 : .25, 0, 0); barB.color.setRGB(0, .12, ph >= 2 ? 3 : .3); for (const c of cars) if (c.g.userData.pool) c.g.userData.pool.material.color.set(ph < 2 ? '#ff2020' : '#2050ff');
  const cl = cars.filter(c => c.pol); copL.forEach((l, i) => { const c = cl[i]; if (c) { l.position.set(c.x, 2.4, c.z); l.color.set(ph < 2 ? '#ff2020' : '#2050ff'); l.intensity = 14; } else l.intensity = 0; });
  moonL.position.set(me.x - 40, 110, me.z - 55); moonL.target.position.set(me.x, 0, me.z); headL.position.set(me.x, 1, me.z); headL.target.position.set(me.x + Math.sin(me.a) * 20, 0, me.z + Math.cos(me.a) * 20); FX.update(dt); FXA.update(dt); updCam(dt); E.sky.position.copy(camera.position); E.stars.position.copy(camera.position); $('edge').style.opacity = 0; }
setTimeout(() => { E.resize(); showTitle(); $('loading').hidden = true; requestAnimationFrame(loop); window.__chOK = true; }, 30);
window.__ch = { G, inp, cars, begin, S, showTitle, lose, BANK, CAMS, sig, offense, MUS, sim: (s) => { for (let i = 0; i < s * 60; i++) sim(1 / 60); } };
