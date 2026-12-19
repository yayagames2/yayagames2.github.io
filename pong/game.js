import { THREE, $, V3, C, clamp, lerp, rnd, T, isTouch, store, engine, studioEnv, std, shadowAll, cnv, ctex, particles, CONFETTI, audio, toast, ICO, hubButtons, soundButton, qualityButton } from '../lib/kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadMix, MixRig } from '../lib/mixchar.js';
import { loadClips, clipLayer, clipU, UPPER, CLIPS } from '../lib/mixclips.js';
loadClips(); loadClips('lib/anim/gest.json');
const PCL = { last: 0 };
function pongPre(m) { const now = performance.now() / 1000, dt = Math.min(.05, now - (PCL.last || now)); PCL.last = now; OP.cheerT = Math.max(0, (OP.cheerT || 0) - dt); const gk = OP.gk && CLIPS[OP.gk] ? OP.gk : 'cheer'; OP.cw = (OP.cw || 0) + ((OP.cheerT > 0 ? 1 : 0) - (OP.cw || 0)) * Math.min(1, dt * 6);
  if (OP.cw > .01) { if (gk === 'cheer') clipLayer(m, 'cheer', clipU('cheer', 1.7 - OP.cheerT + .3), OP.cw, { rel: 1, only: UPPER }); else clipLayer(m, gk, Math.min(1, (OP.g0 - OP.cheerT) / OP.g0 * .92 + .04), OP.cw * .92, { only: UPPER }); }
  else if (CLIPS.g_shift && (state === 'serve' || state === 'point') && !B.live) { OP.sw = Math.min(1, (OP.sw || 0) + dt * 2); OP.st = (OP.st || 0) + dt; clipLayer(m, 'g_shift', clipU('g_shift', OP.st), OP.sw * .55, { only: UPPER }); } else OP.sw = 0; }

/* ================= SETUP ================= */
const S = store('pong-save', { coins: 0, lvl: 0, mode: 'cpu', tour: 0, tro: {}, chal: {}, tut: 0, wins: 0, best: 0 });
const E = engine(S, { fov: 46, far: 120, bloom: [.32, .55, .86], exposure: 1.02, vignette: .3, sat: 1.1 });
const { scene, camera, renderer } = E; studioEnv(E, '#dfe6ff', '#141a38', .38);
const A = audio(S); const FX = particles(E, 900); const GL = particles(E, 260, true);
const TAU = Math.PI * 2, G = 9.81;
const TY = .76, HL = 1.37, HW = .7625, NH = .1525, R = .02; // table top height, half length, half width, net height, ball radius
const PZ = 1.62, AZ = -1.62; // player / opponent hit planes
const rgb = h => { const c = C(h); return [c.r, c.g, c.b]; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } };
const UP = V3(0, 1, 0); const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

const LV = [
  { n: T('מתחיל', 'Rookie'), spd: 2.1, react: .38, err: .26, pw: [.2, .4], spin: .1, smart: .12, reach: .56, mag: .32, hr: .27, hint: 1, pop: .36, miss: .78 },
  { n: T('מועדון', 'Club'), spd: 3.0, react: .26, err: .17, pw: [.33, .58], spin: .3, smart: .38, reach: .66, mag: .15, hr: .23, hint: 1, pop: .26, miss: .56 },
  { n: T('מקצוען', 'Pro'), spd: 4.0, react: .17, err: .1, pw: [.5, .78], spin: .6, smart: .62, reach: .77, mag: 0, hr: .19, hint: 0, pop: .16, miss: .38 },
  { n: T('אלוף', 'Champion'), spd: 4.9, react: .11, err: .068, pw: [.6, .92], spin: .78, smart: .8, reach: .84, mag: 0, hr: .17, hint: 0, pop: .1, miss: .26 },
  { n: T('אגדה', 'Legend'), spd: 5.8, react: .07, err: .045, pw: [.7, 1], spin: .92, smart: .92, reach: .9, mag: 0, hr: .16, hint: 0, pop: .07, miss: .18 },
];
const OPP = [['Leo', '🇧🇷', 'remy'], ['Mia', '🇸🇪', 'luna'], ['Kenji', '🇯🇵', 'kai'], ['Sofia', '🇪🇸', 'rio'], ['Wang', '🇨🇳', 'kai'], ['Max', '🇩🇪', 'remy'], ['Noa', '🇮🇱', 'luna'], ['Zoe', '🇫🇷', 'rio'], ['Raj', '🇮🇳', 'zori'], ['AJ', '🇺🇸', 'aj'], ['Nia', '🇰🇪', 'nia'], ['Ty', '🇬🇧', 'ty']];
const TOURS = [
  { n: T('גביע השכונה', 'Local Cup'), e: '🥉', lv: [0, 1, 1], pts: [7, 7, 11], prize: 60 },
  { n: T('האליפות הארצית', 'National Open'), e: '🥈', lv: [1, 2, 2], pts: [7, 11, 11], prize: 120 },
  { n: T('אליפות העולם', 'World Championship'), e: '🥇', lv: [2, 3, 4], pts: [11, 11, 11], prize: 250 },
];
const ROUNDS = [T('רבע גמר', 'Quarter-final'), T('חצי גמר', 'Semi-final'), T('גמר', 'Final')];
const WAVES = {
  big: { e: '🎯', n: T('מטרה ענקית', 'Giant target'), tg: [[0, -.8, .32]] },
  corners: { e: '📐', n: T('שתי הפינות!', 'Hit the corners!'), tg: [[-.5, -1.05, .2], [.5, -1.05, .2]] },
  move: { e: '↔️', n: T('המטרה זזה!', 'Moving target!'), tg: [[0, -.85, .22]], move: 1 },
  gold: { e: '🪙', n: T('מטבע זהב – 5 נקודות!', 'Gold coin – 5 points!'), tg: [[0, -1.1, .14]], gold: 1, col: '#ffc82a' },
  dbl: { e: '✨', n: T('נקודות כפולות!', 'Double points!'), tg: [[0, -.85, .26]], dbl: 1, col: '#b84aff' },
  shrink: { e: '⏳', n: T('המטרה מתכווצת – מהר!', 'Shrinking target – quick!'), tg: [[0, -.8, .36]], shrink: 1, col: '#2ac8ff' },
  chop: { e: '🌀', n: T('כדור חיתוך!', 'Chop ball!'), tg: [[-.35, -.8, .24], [.35, -.8, .24]], feed: 'chop' },
  smash: { e: '⚡', n: T('רק מכה חזקה נחשבת!', 'Only a smash counts!'), tg: [[0, -.9, .32]], smash: 1, col: '#ff3a3a' },
  trio: { e: '🎳', n: T('שלוש מטרות – תבחרו!', 'Three targets – pick one!'), tg: [[-.55, -.7, .17], [0, -1.12, .17], [.55, -.7, .17]] },
  fast: { e: '🔥', n: T('כדור טיל!', 'Rocket ball!'), tg: [[0, -.85, .28]], feed: 'fast', col: '#ff7a1a' },
  orbit: { e: '🪐', n: T('מטרה מסתובבת!', 'Orbiting target!'), tg: [[0, -.85, .2]], orbit: 1, col: '#3ae88a' },
  jack: { e: '💎', n: T('ג׳קפוט! יהלום קטן – 8 נקודות', 'Jackpot! Tiny diamond – 8 points'), tg: [[0, -1.18, .1]], gold: 8, col: '#5af0ff' },
};
const CHALS = [
  { n: T('חימום מטורף', 'Crazy warm-up'), e: '🎯', pool: ['big', 'corners', 'dbl', 'gold', 'trio', 'move'], sc: 1.15, th: [12, 22, 32] },
  { n: T('בהלת הזהב', 'Gold rush'), e: '🪙', pool: ['gold', 'corners', 'move', 'dbl', 'shrink', 'trio', 'big'], sc: 1.05, th: [14, 25, 36] },
  { n: T('סחרחורת', 'Twister'), e: '🪐', pool: ['orbit', 'move', 'shrink', 'trio', 'dbl', 'gold', 'corners'], sc: 1, th: [13, 24, 34] },
  { n: T('סערת מהירות', 'Speed storm'), e: '🔥', pool: ['fast', 'smash', 'move', 'gold', 'dbl', 'orbit', 'shrink'], sc: .95, th: [12, 22, 32] },
  { n: T('מלך החיתוכים', 'Chop king'), e: '🌀', pool: ['chop', 'fast', 'trio', 'orbit', 'jack', 'shrink', 'dbl'], sc: .92, th: [12, 22, 32] },
  { n: T('כאוס של אלופים', 'Champion chaos'), e: '👑', pool: ['jack', 'fast', 'smash', 'orbit', 'chop', 'shrink', 'gold', 'dbl', 'trio', 'move'], sc: .88, th: [12, 23, 34] },
];
const BALLS = 20;

/* ================= ARENA ================= */
const PRE_ARENA = new Set();
const hemi = new THREE.HemisphereLight('#cfdcff', '#1a1430', .55); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff6ea', 2.2); key.position.set(1.5, 7, 2.5); key.castShadow = renderer.shadowMap.enabled; key.shadow.mapSize.set(2048, 2048); { const c = key.shadow.camera; c.left = -3; c.right = 3; c.top = 4; c.bottom = -4; c.near = 1; c.far = 14; } key.shadow.bias = -.0004; key.shadow.normalBias = .02; scene.add(key);
const fill = new THREE.DirectionalLight('#9ab8ff', .55); fill.position.set(-3, 4, -3); scene.add(fill);
for (const [x, z] of [[-1.6, -1.8], [1.6, -1.8], [-1.6, 1.8], [1.6, 1.8]]) { const sp = new THREE.SpotLight('#ffffff', 26, 12, .55, .55, 1.6); sp.position.set(x, 6.2, z); sp.target.position.set(x * .2, TY, z * .3); scene.add(sp, sp.target); }
scene.children.forEach(o => PRE_ARENA.add(o)); scene.fog = new THREE.Fog('#070b1a', 14, 38); renderer.setClearColor('#070b1a');

// floor: sport floor with court lines
const floorTex = (() => { const c = cnv(1024, 1024), g = c.getContext('2d'); g.fillStyle = '#7a1e1a'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,200,180'},${rnd(.02, .06)})`; g.fillRect(rnd(0, 1024), rnd(0, 1024), rnd(2, 30), rnd(1, 3)); }
  g.fillStyle = '#2a3a8a'; g.fillRect(212, 112, 600, 800); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; g.strokeRect(212, 112, 600, 800); return ctex(c); })();
const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 18.6), new THREE.MeshStandardMaterial({ map: floorTex, roughness: .42, metalness: .05 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
// table
const tableTex = (() => { const c = cnv(512, 920), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 512, 920); gr.addColorStop(0, '#1a4aa8'); gr.addColorStop(1, '#123a8a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 920);
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(255,255,255,${rnd(.01, .035)})`; g.fillRect(rnd(0, 512), rnd(0, 920), 2, 2); } g.fillStyle = '#f4f6fa'; const e = 7; g.fillRect(0, 0, 512, e); g.fillRect(0, 920 - e, 512, e); g.fillRect(0, 0, e, 920); g.fillRect(512 - e, 0, e, 920); g.fillRect(256 - 1.5, 0, 3, 920);
  g.font = '900 30px Arial'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.18)'; g.save(); g.translate(256, 700); g.fillText('YAYA GAMES', 0, 0); g.restore(); g.save(); g.translate(256, 220); g.rotate(Math.PI); g.fillText('YAYA GAMES', 0, 0); g.restore(); return ctex(c); })();
const TBL = new THREE.Group(); scene.add(TBL);
{ const topM = new THREE.MeshPhysicalMaterial({ map: tableTex, roughness: .22, clearcoat: .75, clearcoatRoughness: .22 }); const sideM = std('#0b2258', { roughness: .4 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(HW * 2, .025, HL * 2), [sideM, sideM, topM, sideM, sideM, sideM]); top.position.y = TY - .0125; TBL.add(top);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + .002, .024, .004), std('#061436', { roughness: .6 })); seam.position.y = TY - .013; TBL.add(seam);
  const fr = std('#2b303a', { roughness: .32, metalness: .75 }), blk = std('#141418', { roughness: .7 }), chr = std('#c8ccd4', { roughness: .2, metalness: .9 });
  const bx = (w, h, d, x, y, z, m = fr, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.x = rx; TBL.add(b); return b; };
  // apron frame under the top
  for (const sx of [-1, 1]) bx(.035, .055, HL * 2 - .2, sx * (HW - .09), TY - .055, 0);
  for (const z of [-(HL - .1), -.07, .07, HL - .1]) bx(HW * 2 - .16, .045, .035, 0, TY - .05, z);
  // legs: square tubes on castors, with a stretcher and a diagonal brace to the middle
  for (const sz of [-1, 1]) { const z = sz * .98;
    for (const sx of [-1, 1]) { const x = sx * .6; bx(.045, TY - .13, .045, x, (TY - .13) / 2 + .07, z);
      const fk = bx(.04, .03, .05, x, .055, z, chr); const wh = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .028, 18), blk); wh.rotation.z = Math.PI / 2; wh.position.set(x, .036, z + .01 * sz); TBL.add(wh); const hb = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .03, 10), chr); hb.rotation.z = Math.PI / 2; hb.position.copy(wh.position); TBL.add(hb);
      const dz = sz * .5, len = Math.hypot(.98 - .5, TY - .2 - .25); const br = bx(.03, len, .03, x, (TY - .2 + .25) / 2, (z + dz) / 2); br.rotation.x = -sz * Math.atan2(.48, TY - .45); }
    bx(1.2, .04, .04, 0, .2, z); bx(1.2, .03, .03, 0, TY - .11, z); }
  // net: fine mesh, branded top tape, bottom cord
  const nc = cnv(1024, 96), g = nc.getContext('2d'); g.clearRect(0, 0, 1024, 96); g.strokeStyle = 'rgba(14,20,44,.92)'; g.lineWidth = 1; for (let x = .5; x <= 1024; x += 7) { g.beginPath(); g.moveTo(x, 16); g.lineTo(x, 94); g.stroke(); } for (let y = 16.5; y <= 94; y += 7) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.fillStyle = '#f6f7fa'; g.fillRect(0, 0, 1024, 16); g.fillStyle = '#1a3a8a'; g.font = '900 12px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let x = 128; x < 1024; x += 256) g.fillText('YAYA GAMES', x, 8.5); g.fillStyle = '#0e1430'; g.fillRect(0, 92, 1024, 4);
  const nt = ctex(nc); nt.anisotropy = 8; const net = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2 + .3, NH), new THREE.MeshStandardMaterial({ map: nt, transparent: true, alphaTest: .2, side: THREE.DoubleSide, roughness: .85 })); net.position.set(0, TY + NH / 2, 0); TBL.add(net);
  const pm = std('#1e2330', { metalness: .75, roughness: .28 }); for (const s of [-1, 1]) { const px = s * (HW + .15); const p = new THREE.Mesh(new THREE.CylinderGeometry(.011, .013, NH + .02, 12), pm); p.position.set(px, TY + NH / 2, 0); TBL.add(p); const cap = new THREE.Mesh(new THREE.SphereGeometry(.015, 12, 8), pm); cap.position.set(px, TY + NH + .012, 0); TBL.add(cap);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.16, .022, .034), pm); arm.position.set(s * (HW + .075), TY + .011, 0); TBL.add(arm); const cl = new THREE.Mesh(new THREE.BoxGeometry(.03, .06, .05), pm); cl.position.set(s * (HW + .005), TY - .02, 0); TBL.add(cl); const kn = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .02, 14), std('#d02a2a', { roughness: .4 })); kn.position.set(s * (HW - .02), TY - .06, 0); TBL.add(kn); }
  shadowAll(TBL, true, true); net.castShadow = false; }
// stadium LED boards: our own game posters, flipping like real ad boards
const ledTex = (() => { const c = cnv(1024, 64), g = c.getContext('2d'); const items = [['YAYA GAMES', '#ffb84a'], ['OFFLINE ARCADE', '#5ae8ff'], ['TABLE SMASH', '#ff6a3a'], ['YAYA GAMES', '#7aff7a']]; g.fillStyle = '#05081a'; g.fillRect(0, 0, 1024, 64);
  items.forEach(([t, col], i) => { g.fillStyle = col; g.font = '900 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128 + i * 256, 34); }); return ctex(c, 1, 1); })();
const LED = [], TILES = [], LEDG = { tex: null, n: 0, step: 0, next: 4 };
{ const bm = std('#0a0e20', { roughness: .6 }); const add = (w, x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const b = new THREE.Mesh(new THREE.BoxGeometry(w, .72, .06), bm); b.position.y = .36; g.add(b); const t = ledTex.clone(); t.needsUpdate = true; t.repeat.set(w / 4, 1); const l = new THREE.Mesh(new THREE.PlaneGeometry(w, .5), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); l.position.set(0, .4, .035); g.add(l); LED.push(t);
    const n = Math.max(1, Math.round(w / .8)), tw = w / n; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(tw - .02, .5), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); m.position.set(-w / 2 + tw * (i + .5), .4, .037); m.visible = false; g.add(m); TILES.push({ m, slot: 0, ph: TILES.length * .13 + Math.random() * .05, cur: -1 }); } g.userData.led = l; scene.add(g); };
  add(8, 0, -5.6, 0); add(11, -4, 0, Math.PI / 2); add(11, 4, 0, -Math.PI / 2); add(3, -2.6, 5.4, Math.PI); add(3, 2.6, 5.4, Math.PI); }
const LED_GAMES = ['capy', 'surf', 'ski', 'mud', 'wave', 'drift', 'brawl', 'jeti', 'zori', 'nyc', 'squishy', 'slime', 'cake', 'pong', 'puck', 'kibo', 'rise', 'peep', 'sushi', 'tiara', 'goal', 'robo', 'helix', 'bowl', 'scoot', 'chase', 'claw', 'garage'];
(async () => { try { const W = 256, H = 160, COLS = 8; const imgs = await Promise.all(LED_GAMES.map(k => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = 'art/p/' + k + '.jpg'; })));
  const ok = imgs.filter(Boolean); if (ok.length < 4) return; const rows = Math.ceil(ok.length / COLS); const c = cnv(W * COLS, 1024), g = c.getContext('2d'); g.fillStyle = '#05081a'; g.fillRect(0, 0, c.width, c.height);
  ok.forEach((im, i) => { const x = (i % COLS) * W, y = Math.floor(i / COLS) * H; const s = Math.max(W / im.width, H / im.height), dw = im.width * s, dh = im.height * s; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.drawImage(im, x + (W - dw) / 2, y + (H - dh) / 2, dw, dh); g.restore(); g.fillStyle = 'rgba(255,255,255,.06)'; for (let yy = y; yy < y + H; yy += 3) g.fillRect(x, yy, W, 1); });
  const tex = ctex(c); tex.anisotropy = 8; LEDG.tex = tex; LEDG.n = ok.length; LEDG.uh = H / 1024; LEDG.cols = COLS;
  TILES.forEach((T0, i) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(1 / COLS, LEDG.uh); T0.m.material.map = t; T0.m.material.needsUpdate = true; T0.slot = (i * 5) % LEDG.n; T0.m.visible = true; ledSlot(T0, T0.slot); T0.m.parent.userData.led.visible = false; }); } catch (e) { } })();
function ledSlot(T0, k) { const t = T0.m.material.map; t.offset.set((k % LEDG.cols) / LEDG.cols, 1 - (Math.floor(k / LEDG.cols) + 1) * LEDG.uh); T0.cur = k; }
function ledTick(t, dt) { if (!LEDG.tex) return; if (t > LEDG.next) { LEDG.next = t + 4.5; LEDG.step++; LEDG.t0 = t; }
  for (const T0 of TILES) { const k = (T0.slot + LEDG.step) % LEDG.n, lt = t - (LEDG.t0 || -9) - T0.ph * .35; let sy = 1; if (lt > 0 && lt < .36) { sy = Math.abs(Math.cos(lt / .36 * Math.PI)); if (lt > .18 && T0.cur !== k) ledSlot(T0, k); } else if (T0.cur !== k && lt >= .36) ledSlot(T0, k); T0.m.scale.y = Math.max(.02, sy); } }
// stands with crowd
const crowd = (() => { const n = S.q === 'low' ? 160 : 420; const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.19, .32, 4, 8), std('#ffffff', { roughness: .8 }), n); const head = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 10, 8), std('#ffffff', { roughness: .7 }), n);
  const d = new THREE.Object3D(), skins = ['#f2c3a0', '#c98e6a', '#8a5a3c', '#e8b088'], shirts = ['#ff5a3a', '#3a8aff', '#ffd23a', '#ffffff', '#2ac88a', '#a85aff', '#ff8ab8', '#1a1a2a']; const base = []; let i = 0;
  const tier = new THREE.MeshStandardMaterial({ color: '#141a34', roughness: .8 });
  for (const [x0, z0, w, ry, rows] of [[0, -7, 12, 0, 5], [-6.2, 0, 13, Math.PI / 2, 4], [6.2, 0, 13, -Math.PI / 2, 4]]) { for (let r = 0; r < rows; r++) { const st = new THREE.Mesh(new THREE.BoxGeometry(w, .4, .9), tier); const off = r * .9; const dx = Math.sin(ry) * -off, dz = Math.cos(ry) * -off; st.position.set(x0 + dx, .2 + r * .4, z0 + dz); st.rotation.y = ry; scene.add(st);
      for (let k = 0; k < w / .55 && i < n; k++) { if (Math.random() < .12) continue; const u = -w / 2 + .3 + k * .55 + rnd(-.08, .08); const x = x0 + Math.cos(ry) * u + dx, z = z0 - Math.sin(ry) * u + dz, y = .4 + r * .4 + .38; base.push([x, y, z, ry, rnd(0, 6)]); d.position.set(x, y, z); d.rotation.set(0, ry, 0); d.updateMatrix(); body.setMatrixAt(i, d.matrix); body.setColorAt(i, C(pick(shirts)).multiplyScalar(.55)); d.position.y += .4; d.updateMatrix(); head.setMatrixAt(i, d.matrix); head.setColorAt(i, C(pick(skins)).multiplyScalar(.75)); i++; } } }
  body.count = head.count = i; scene.add(body, head); return { body, head, base, cheer: 0 }; })();
/* ================= CHARACTER KIT: face portraits + a sprite crowd of our Mixamo friends ================= */
const KIT_FILES = ['remy', 'luna', 'kai', 'rio', 'zori', 'aj', 'nia', 'ty'];
const KIT_FR = [['cheer', .02], ['cheer', .06], ['cheer', .2], ['cheer', .38], ['cheer', .56], ['cheer', .74], ['wave', .3], ['wave', .7]]; // 0-1 calm, 2-5 cheer, 6-7 wave
const KIT = { por: {}, ready: false, cols: 16, cw: 128, ch: 256 };
const KIT_P = (async () => { try { await loadClips(); const srcs = await Promise.all(KIT_FILES.map(f => loadMix('lib/chars/' + f + '.glb')));
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#7a7a9a', 2.6)); const dl = new THREE.DirectionalLight('#ffffff', 2.4); dl.position.set(1.2, 3, 4); sc.add(dl); const dl2 = new THREE.DirectionalLight('#ffd8b0', .9); dl2.position.set(-2, 1, 2); sc.add(dl2);
  const cam = new THREE.OrthographicCamera(-.5, .5, 1.95, -.05, .1, 20); cam.position.set(0, 0, 5); const pc = new THREE.OrthographicCamera(-.19, .19, 1.82, 1.44, .1, 20); pc.position.set(0, 0, 5);
  const W = KIT.cols * KIT.cw, H = Math.ceil(KIT_FILES.length * KIT_FR.length / KIT.cols) * KIT.ch; const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); const prt = new THREE.WebGLRenderTarget(256, 256, { samples: 4 });
  const prev = renderer.getRenderTarget(), pac = renderer.autoClear, pcc = new THREE.Color(); renderer.getClearColor(pcc); const pca = renderer.getClearAlpha(), ptm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.autoClear = false; const px = new Uint8Array(256 * 256 * 4);
  KIT_FILES.forEach((f, ci) => { const src = srcs[ci]; if (!src) return; const Mx = new MixRig(src, 1.74); sc.add(Mx.holder); Mx.holder.updateMatrixWorld(true);
    KIT_FR.forEach(([clip, u], fi) => { clipLayer(Mx, clip, u, 1); Mx.apply(); Mx.holder.updateMatrixWorld(true); const cell = ci * KIT_FR.length + fi, col = cell % KIT.cols, row = Math.floor(cell / KIT.cols); rt.viewport.set(col * KIT.cw, row * KIT.ch, KIT.cw, KIT.ch); rt.scissor.copy(rt.viewport); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(sc, cam); });
    // face portrait (calm pose)
    clipLayer(Mx, 'cheer', .02, 1); Mx.apply(); Mx.holder.updateMatrixWorld(true); { const hp = V3(); (Mx.B.Head || Mx.B.Neck).getWorldPosition(hp); const ht = Mx.B.HeadTop_End ? Mx.B.HeadTop_End.getWorldPosition(V3()).y : hp.y + .2; const cy = (hp.y + ht) / 2 - .01, hh = Math.max(.17, (ht - hp.y) * .95); pc.left = hp.x - hh; pc.right = hp.x + hh; pc.top = cy + hh; pc.bottom = cy - hh; pc.updateProjectionMatrix(); } renderer.setRenderTarget(prt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, pc); renderer.readRenderTargetPixels(prt, 0, 0, 256, 256, px);
    const cv = cnv(256, 256), g = cv.getContext('2d'), id = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const s = ((255 - y) * 256 + x) * 4, d = (y * 256 + x) * 4; for (let k = 0; k < 4; k++) id.data[d + k] = px[s + k]; } g.putImageData(id, 0, 0); KIT.por[f] = cv.toDataURL('image/png');
    sc.remove(Mx.holder); });
  rt.scissorTest = false; renderer.setRenderTarget(prev); renderer.autoClear = pac; renderer.setClearColor(pcc, pca); renderer.toneMapping = ptm; prt.dispose();
  KIT.tex = rt.texture; KIT.rows = H / KIT.ch; KIT.ready = true; buildSpriteCrowd(); } catch (e) { console.warn('kit', e); } })();
function buildSpriteCrowd() { const b = crowd.base, n = b.length; const geo = new THREE.InstancedBufferGeometry(); const pl = new THREE.PlaneGeometry(1, 2); pl.translate(0, .95, 0); geo.index = pl.index; geo.setAttribute('position', pl.attributes.position); geo.setAttribute('uv', pl.attributes.uv);
  const P = new Float32Array(n * 3), D = new Float32Array(n * 4); const nv = KIT_FILES.length; for (let i = 0; i < n; i++) { const [x, y, z, ry, ph] = b[i]; P.set([x, y - .38, z], i * 3); D.set([Math.floor(Math.random() * nv), ph, Math.random() < .35 ? 0 : Math.random(), Math.random()], i * 4); }
  geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(P, 3)); geo.setAttribute('iDat', new THREE.InstancedBufferAttribute(D, 4)); geo.instanceCount = n;
  const mat = new THREE.ShaderMaterial({ transparent: false, uniforms: { map: { value: KIT.tex }, uT: { value: 0 }, uCheer: { value: 0 }, uGrid: { value: new THREE.Vector3(KIT.cols, KIT.rows, KIT_FR.length) }, uBr: { value: 1.05 } },
    vertexShader: `attribute vec3 iPos; attribute vec4 iDat; uniform float uT, uCheer; uniform vec3 uGrid; varying vec2 vUv; varying float vHue, vShade;
      void main() { float ph = iDat.y; float cheer = step(iDat.w * .92, uCheer); float fr; if (cheer > .5) fr = 2. + floor(mod(uT * 7. + ph * 4., 4.)); else if (iDat.w > .93) fr = 6. + floor(mod(uT * 2.2 + ph, 2.)); else fr = floor(mod(uT * .9 + ph, 2.));
        float cell = iDat.x * uGrid.z + fr; float col = mod(cell, uGrid.x), row = floor(cell / uGrid.x); vec2 u = uv; if (fract(ph * 7.31) > .5) u.x = 1. - u.x; vUv = vec2((col + u.x) / uGrid.x, (row + u.y) / uGrid.y); vHue = iDat.z;
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); float hop = cheer * max(0., sin(uT * 9. + ph * 3.)) * .16; vec3 w = iPos + right * position.x * .95 + vec3(0., position.y * .95 + hop, 0.); vShade = clamp(1.15 - iPos.y * .05, .75, 1.);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform sampler2D map; uniform float uBr; varying vec2 vUv; varying float vHue, vShade;
      vec3 rgb2hsv(vec3 c) { vec4 K = vec4(0., -1. / 3., 2. / 3., -1.); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g)); vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); float e = 1e-10; return vec3(abs(q.z + (q.w - q.y) / (6. * d + e)), d / (q.x + e), q.x); }
      vec3 hsv2rgb(vec3 c) { vec4 K = vec4(1., 2. / 3., 1. / 3., 3.); vec3 p = abs(fract(c.xxx + K.xyz) * 6. - K.www); return c.z * mix(K.xxx, clamp(p - K.xxx, 0., 1.), c.y); }
      void main() { vec4 t = texture2D(map, vUv); if (t.a < .5) discard; vec3 c = t.rgb / max(t.a, .001); vec3 h = rgb2hsv(c); bool skin = (h.x < .17 || h.x > .96) && h.y < .78; if (!skin && vHue > 0. && h.y > .18) { h.x = fract(h.x + vHue); h.y = min(1., h.y * 1.15); c = hsv2rgb(h); }
        gl_FragColor = vec4(c * uBr * vShade, 1.);
#include <colorspace_fragment>
}` });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; scene.add(m); crowd.spr = m; crowd.body.visible = crowd.head.visible = false; try { m.visible = VCUR === 'arena'; } catch (e) { } }
function crowdTick(t, dt) { const c = crowd; c.cheer = Math.max(0, c.cheer - dt * .5); if (c.spr) { c.spr.material.uniforms.uT.value = t; c.spr.material.uniforms.uCheer.value = Math.min(1, c.cheer); return; } if (S.q === 'low' && c.cheer <= 0) return; const d = new THREE.Object3D(); for (let i = 0; i < c.base.length; i++) { const [x, y, z, ry, ph] = c.base[i]; const j = c.cheer > 0 ? Math.max(0, Math.sin(t * 9 + ph * 3)) * .22 * Math.min(1, c.cheer) : Math.sin(t * 1.3 + ph) * .012; d.position.set(x, y + j, z); d.rotation.set(0, ry, 0); d.updateMatrix(); c.body.setMatrixAt(i, d.matrix); d.position.y += .4; d.updateMatrix(); c.head.setMatrixAt(i, d.matrix); } c.body.instanceMatrix.needsUpdate = c.head.instanceMatrix.needsUpdate = true; }
// big screen scoreboard on far wall
const scr = (() => { const c = cnv(512, 256), t = ctex(c); const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(0, 4.3, -8.2); scene.add(m); const fr = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.3, .1), std('#0a0e1a')); fr.position.set(0, 4.3, -8.27); scene.add(fr); return { c, t }; })();
/* ================= VENUES: arena, sunset beach (outdoor), NYC rooftop, neon arcade ================= */
const ARENA_OBJ = scene.children.filter(o => !PRE_ARENA.has(o) && o !== TBL);
const VEN = [{ k: 'arena', e: '🏟️', n: T('אצטדיון', 'Arena'), need: 0 }, { k: 'beach', e: '🌴', n: T('חוף בשקיעה', 'Sunset beach'), need: 3 }, { k: 'roof', e: '🌃', n: T('גג בניו יורק', 'NYC rooftop'), need: 8 }, { k: 'neon', e: '🕹️', n: T('ארקייד ניאון', 'Neon arcade'), need: 15 }];
const venOpen = v => window.__allVen || (S.wins || 0) >= v.need;
const VG = {}; let VCUR = 'arena';
const LIGHT0 = { hs: hemi.color.clone(), hg: hemi.groundColor.clone(), hi: hemi.intensity, kc: key.color.clone(), ki: key.intensity, kp: key.position.clone(), fc: fill.color.clone(), fi: fill.intensity };
const basic = (c, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color: c, toneMapped: false }, o));
function skyDome(stops, sunDir, sunCol) { const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { c0: { value: C(stops[0]) }, c1: { value: C(stops[1]) }, c2: { value: C(stops[2]) }, sd: { value: sunDir.clone().normalize() }, sc: { value: C(sunCol || '#000') } },
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 c0,c1,c2,sc,sd; varying vec3 vD; void main(){ float h = vD.y; vec3 c = h > 0. ? mix(c1, c0, pow(clamp(h*1.6,0.,1.), .7)) : mix(c1, c2, clamp(-h*4.,0.,1.)); float s = max(dot(vD, sd), 0.); c += sc * (pow(s, 10.) * .55 + pow(s, 200.) * 2.5); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' });
  const s = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), m); s.renderOrder = -10; s.frustumCulled = false; return s; }
function texC(w, h, fn, rep) { const c = cnv(w, h), x = c.getContext('2d'); fn(x, w, h); const t = ctex(c); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = 8; return t; }
function catenary(a, b, sag, n) { const pts = []; for (let i = 0; i <= n; i++) { const k = i / n; const p = a.clone().lerp(b, k); p.y -= Math.sin(k * Math.PI) * sag; pts.push(p); } return pts; }
function bulbs(g, lines, col, r = .045) { const pts = []; for (const [a, b, sag, n] of lines) { const P = catenary(a, b, sag, n); const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(catenary(a, b, sag, 30)), new THREE.LineBasicMaterial({ color: '#1a1a1a' })); g.add(ln); P.slice(1, -1).forEach(p => pts.push(p)); }
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), basic(col), pts.length); const d = new THREE.Object3D(); pts.forEach((p, i) => { d.position.copy(p); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); g.add(im); return im; }
function neonText(txt, col, w, h, font = 'italic 900 120px Arial') { const c = cnv(1024, 256), x = c.getContext('2d'); x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = col; for (const [b, a] of [[40, .9], [18, 1], [0, 1]]) { x.shadowBlur = b; x.fillStyle = b ? col : '#ffffff'; x.globalAlpha = a; x.fillText(txt, 512, 132); } const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic('#ffffff', { map: ctex(c), transparent: true, depthWrite: false })); return m; }

function buildBeach() { const g = new THREE.Group(); const sunDir = V3(0, .06, -1);
  const skyB = skyDome(['#2a2f7a', '#ff8a5a', '#ff9a6a'], sunDir, '#ffb060'); g.add(skyB);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40), basic('#ffe2a0', { fog: false })); sun.position.set(0, 4.6, -70); g.add(sun);
  // the sun really sets: over ~2½ minutes it sinks into the sea, the sky turns to dusk and the string lights take over
  const SU = skyB.material.uniforms, K0 = { c0: C('#2a2f7a'), c1: C('#ff8a5a'), c2: C('#ff9a6a'), sc: C('#ffb060') }, K1 = { c0: C('#0b0d2a'), c1: C('#6a2e5e'), c2: C('#2a1a38'), sc: C('#5a1a2a') }, fog0 = C('#e48a70'), fog1 = C('#3a2440');
  g.userData.sk = 0; const sunset = dt => { if (VCUR !== 'beach') return; const k = g.userData.sk = Math.min(1, g.userData.sk + dt / 150), e = k * k * (3 - 2 * k); sun.position.y = lerp(4.6, -5.2, e); sun.material.color.set('#ffe2a0').lerp(C('#ff6a3a'), e); SU.sd.value.set(0, lerp(.06, -.07, e), -1).normalize(); for (const n of ['c0', 'c1', 'c2', 'sc']) SU[n].value.copy(K0[n]).lerp(K1[n], e); seaM.uniforms.uK.value = e;
    scene.fog.color.copy(fog0).lerp(fog1, e); renderer.setClearColor(scene.fog.color); key.intensity = lerp(2.0, .55, e); key.color.set('#ffb070').lerp(C('#ff7a6a'), e); hemi.intensity = lerp(.7, .42, e); hemi.color.set('#ffc8a0').lerp(C('#8a7ab8'), e); fill.intensity = lerp(.45, .7, e); };
  // sea with a glittering sun path
  const seaM = new THREE.ShaderMaterial({ fog: false, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    uniforms: { uT: { value: 0 }, uK: { value: 0 } }, fragmentShader: 'uniform float uT; uniform float uK; varying vec3 vP; void main(){ float d = clamp(-vP.y / 70., 0., 1.); vec3 deep = mix(vec3(.10,.10,.28), vec3(.55,.30,.40), d); float w = sin(vP.x*2.1 + uT*1.3 + sin(vP.y*.9)*2.) * sin(vP.y*3.3 - uT*1.7); float path = exp(-pow(vP.x / (2.5 + d*6.), 2.)) * smoothstep(.0, .3, d); float gl = smoothstep(.55, .95, w) * (path * 1.6 + .12); vec3 c = deep * (1. - uK * .55) + vec3(1.,.62,.32) * (path * .35 + gl * 1.2) * (1. - uK * .85); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(220, 70, 1, 1), seaM); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -.08, -46); g.add(sea); g.userData.sea = seaM;
  // sand + wet sand line
  const sandT = texC(512, 512, (x, w, h) => { x.fillStyle = '#e2b884'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '120,80,40' : '255,240,210'},${rnd(.05, .2)})`; x.fillRect(rnd(0, w), rnd(0, h), 1.6, 1.6); } x.strokeStyle = 'rgba(150,100,60,.12)'; x.lineWidth = 3; for (let i = 0; i < 26; i++) { x.beginPath(); const y = rnd(0, h); for (let k = 0; k <= w; k += 16) x.lineTo(k, y + Math.sin(k * .04 + i) * 6); x.stroke(); } }, [10, 6]);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(90, 34), new THREE.MeshStandardMaterial({ map: sandT, roughness: .95 })); sand.rotation.x = -Math.PI / 2; sand.position.set(0, -.01, 4); sand.receiveShadow = true; g.add(sand);
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(220, 3), new THREE.MeshStandardMaterial({ color: '#9a6a4a', roughness: .3, metalness: .2 })); wet.rotation.x = -Math.PI / 2; wet.position.set(0, -.05, -12.6); g.add(wet);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(220, .35), basic('#ffe8d0', { transparent: true, opacity: .7 })); foam.rotation.x = -Math.PI / 2; foam.position.set(0, -.04, -14); g.add(foam); g.userData.foam = foam;
  // concrete court pad with painted border
  const padT = texC(512, 640, (x, w, h) => { x.fillStyle = '#8f8a82'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '60,60,60' : '255,255,255'},${rnd(.04, .1)})`; x.fillRect(rnd(0, w), rnd(0, h), 2, 2); } x.strokeStyle = 'rgba(80,70,60,.35)'; x.lineWidth = 2; for (let y = 0; y < h; y += 128) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } for (let k = 0; k < w; k += 128) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, h); x.stroke(); } x.strokeStyle = '#2a6ad8'; x.lineWidth = 14; x.strokeRect(20, 20, w - 40, h - 40); });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(6.4, .08, 8), [std('#8a857c'), std('#8a857c'), new THREE.MeshStandardMaterial({ map: padT, color: '#c8bfb4', roughness: .9 }), std('#8a857c'), std('#8a857c'), std('#8a857c')]); pad.position.y = .0; pad.receiveShadow = true; g.add(pad);
  // boardwalk behind
  const plankT = texC(512, 128, (x, w, h) => { for (let i = 0; i < 16; i++) { x.fillStyle = `hsl(28,${35 + rnd(-5, 5)}%,${38 + rnd(-6, 6)}%)`; x.fillRect(i * 32, 0, 31, h); } x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 16; i++) x.fillRect(i * 32 + 31, 0, 1, h); }, [14, 1]);
  const bw = new THREE.Mesh(new THREE.BoxGeometry(40, .16, 2.4), new THREE.MeshStandardMaterial({ map: plankT, roughness: .8 })); bw.position.set(0, .06, -8.4); bw.receiveShadow = true; g.add(bw);
  // palms
  const barkT = texC(64, 256, (x, w, h) => { x.fillStyle = '#7a5a3a'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 14) { x.fillStyle = 'rgba(40,24,10,.5)'; x.fillRect(0, y, w, 4); x.fillStyle = 'rgba(200,160,110,.25)'; x.fillRect(0, y + 5, w, 3); } }, [1, 3]);
  const leafT = texC(128, 512, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#2f7a2a'; for (let i = 0; i < 40; i++) { const y = 20 + i * 12, L = Math.sin(i / 40 * Math.PI) * 58 + 6; x.save(); x.translate(64, y); x.rotate(-.35); x.fillStyle = i % 2 ? '#3a8a2e' : '#2a6a24'; x.beginPath(); x.ellipse(-L / 2, 0, L / 2, 4.5, 0, 0, TAU); x.fill(); x.restore(); x.save(); x.translate(64, y); x.rotate(.35); x.fillStyle = i % 2 ? '#2a6a24' : '#3a8a2e'; x.beginPath(); x.ellipse(L / 2, 0, L / 2, 4.5, 0, 0, TAU); x.fill(); x.restore(); } x.fillStyle = '#5a7a2a'; x.fillRect(61, 10, 6, h - 20); });
  const barkM = new THREE.MeshStandardMaterial({ map: barkT, roughness: .9 }), leafM = new THREE.MeshStandardMaterial({ map: leafT, alphaTest: .5, side: THREE.DoubleSide, roughness: .7 });
  const leafG = (() => { const geo = new THREE.PlaneGeometry(.9, 2.6, 1, 10); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 1.3; p.setY(i, y); p.setZ(i, -Math.pow(y / 2.6, 2) * 1.3); } geo.rotateX(-Math.PI / 2); geo.computeVertexNormals(); return geo; })();
  const palm = (x0, z0, h, lean, rot) => { const pg = new THREE.Group(); pg.position.set(x0, 0, z0); pg.rotation.y = rot; let px = 0, py = 0; const N = 9; for (let i = 0; i < N; i++) { const k = i / N, seg = h / N; const r = .2 - k * .07; const c = new THREE.Mesh(new THREE.CylinderGeometry(r * .85, r, seg * 1.04, 10), barkM); const nx = Math.pow((i + .5) / N, 2) * lean; c.position.set(nx, py + seg / 2, 0); c.rotation.z = -lean * 2 * ((i + .5) / N) / h * 1.2; pg.add(c); py += seg; px = nx; }
    for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(leafG, leafM); l.position.set(px + lean * .08, py, 0); l.rotation.set(rnd(-.15, .25), i / 9 * TAU + rnd(-.2, .2), 0); pg.add(l); } for (let i = 0; i < 3; i++) { const cn = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), std('#5a3a1a', { roughness: .6 })); cn.position.set(px + Math.cos(i * 2.1) * .16, py - .12, Math.sin(i * 2.1) * .16); pg.add(cn); } g.add(pg); return pg; };
  const PALMS = [[-5.2, -6.5, 6.4, 1.1, .4], [5.6, -6.8, 7, -1.2, 2.6], [-7.4, -1.5, 5.6, .8, 1.2], [7.8, -2.2, 6, -.9, 3.3], [-9, -8.6, 7.4, 1.4, .9], [9.6, -9.2, 6.8, -1.3, 2.1], [-11, 3, 6.2, 1, 1.6], [11.4, 2.4, 6.6, -1, 4]];
  const tops = PALMS.map(a => { const p = palm(...a); return V3(a[0] + Math.cos(a[4]) * a[3], a[2] - .2, a[1] - Math.sin(a[4]) * a[3]); });
  // umbrellas + towels
  for (const [x0, z0, c1, c2] of [[-4.2, 3.2, '#ff4a5a', '#ffffff'], [4.6, 3.6, '#2a8aff', '#ffe24a'], [-6.4, -3.6, '#ffb02a', '#ffffff'], [6.8, -4.6, '#2ac88a', '#ffffff']]) { const ug = new THREE.Group(); ug.position.set(x0, 0, z0); const st = texC(256, 32, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? c2 : c1; x.fillRect(i * 32, 0, 32, h); } });
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.15, .45, 16, 1, true), new THREE.MeshStandardMaterial({ map: st, side: THREE.DoubleSide, roughness: .7 })); top.position.y = 2.1; ug.add(top); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 2.2, 6), std('#eee')); pole.position.y = 1.1; ug.add(pole); ug.rotation.z = rnd(-.12, .12);
    const tw = new THREE.Mesh(new THREE.BoxGeometry(.8, .01, 1.7), std(c1, { roughness: .9 })); tw.position.set(.7, .01, .3); tw.rotation.y = rnd(-.3, .3); ug.add(tw); g.add(ug); }
  // lifeguard tower
  { const lg = new THREE.Group(); lg.position.set(-9.5, 0, -11); const w = std('#f2efe6'), r = std('#e8402a'); for (const [x, z] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.1, 2.2, .1), w); l.position.set(x, 1.1, z); lg.add(l); } const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.6), r); cab.position.y = 2.75; lg.add(cab); const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, .6, 4), w); roof.position.y = 3.6; roof.rotation.y = Math.PI / 4; lg.add(roof); const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .35), new THREE.MeshBasicMaterial({ map: texC(256, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#e8402a'; x.font = '900 40px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('YAYA BEACH', 128, 34); }) })); sg.position.set(0, 2.85, .81); lg.add(sg); lg.rotation.y = .5; g.add(lg); }
  // string lights between palm tops, and seagulls
  bulbs(g, [[tops[0], tops[1], .9, 14], [tops[2], tops[0], .6, 8], [tops[1], tops[3], .6, 8]], '#ffd890', .05);
  // ---- seagulls: white body, grey wings with black tips; they glide, flap now and then, some swoop low over the beach ----
  const gullWingT = texC(128, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#dfe3ea'; x.beginPath(); x.moveTo(0, 18); x.quadraticCurveTo(70, 6, 128, 26); x.lineTo(128, 40); x.quadraticCurveTo(70, 46, 0, 46); x.fill(); x.fillStyle = '#1c1c22'; x.beginPath(); x.moveTo(96, 14); x.quadraticCurveTo(116, 16, 128, 26); x.lineTo(128, 40); x.lineTo(100, 42); x.fill(); x.fillStyle = '#ffffff'; x.fillRect(112, 30, 5, 5); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(0, 40, 90, 5); });
  const gullBodyM = std('#f4f4f2', { roughness: .8 }), gullWingM = new THREE.MeshStandardMaterial({ map: gullWingT, transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .8, emissive: C('#4a4a52'), emissiveMap: gullWingT }), beakM = std('#f2b62a');
  const mkGull = () => { const b = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), gullBodyM); body.scale.set(1, .85, 2.4); b.add(body); const head = new THREE.Mesh(new THREE.SphereGeometry(.065, 10, 8), gullBodyM); head.position.set(0, .04, .2); b.add(head); const beak = new THREE.Mesh(new THREE.ConeGeometry(.018, .09, 6), beakM); beak.rotation.x = Math.PI / 2; beak.position.set(0, .03, .29); b.add(beak);
    const tail = new THREE.Mesh(new THREE.PlaneGeometry(.12, .16), gullBodyM); tail.rotation.x = -Math.PI / 2; tail.position.set(0, 0, -.24); b.add(tail);
    const wings = []; for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(s * .05, .02, .02); const inner = new THREE.Mesh(new THREE.PlaneGeometry(.38, .2), gullWingM); inner.rotation.x = -Math.PI / 2; inner.position.x = s * .19; if (s < 0) inner.scale.x = -1; inner.material = gullWingM; const el = new THREE.Group(); el.position.x = s * .38; const outer = new THREE.Mesh(new THREE.PlaneGeometry(.42, .16), gullWingM); outer.rotation.x = -Math.PI / 2; outer.position.set(s * .2, 0, -.03); if (s < 0) outer.scale.x = -1; el.add(outer); sh.add(inner, el); b.add(sh); wings.push([sh, el, s]); }
    b.userData.wings = wings; b.scale.setScalar(1.35); return b; };
  const gulls = []; for (let i = 0; i < 7; i++) { const b = mkGull(); const low = i < 2; Object.assign(b.userData, { ph: rnd(0, TAU), r: low ? rnd(6, 9) : rnd(9, 20), h: low ? rnd(3, 4.5) : rnd(6, 12), cz: low ? -6 : rnd(-22, -12), sp: rnd(.1, .2) * (Math.random() < .5 ? -1 : 1), fl: 0, nf: rnd(0, 4) }); g.add(b); gulls.push(b); } g.userData.gulls = gulls;
  const gullTick = (t, dt) => { for (const b of gulls) { const u = b.userData, a = u.ph + t * u.sp; const x = Math.cos(a) * u.r, z = u.cz + Math.sin(a) * u.r * .55, y = u.h + Math.sin(t * .5 + u.ph) * .6; const dx = -Math.sin(a) * u.sp, dz = Math.cos(a) * u.sp * .55; b.position.set(x, y, z); b.rotation.set(0, Math.atan2(dx, dz), -Math.sign(u.sp) * .35);
    u.nf -= dt; if (u.nf <= 0) { u.fl = rnd(1, 2.4); u.nf = rnd(2.5, 6); } u.fl = Math.max(0, u.fl - dt); const flap = u.fl > 0 ? Math.sin(t * 11 + u.ph) : 0; for (const [sh, el, s] of u.wings) { sh.rotation.z = s * (flap * .55 + (u.fl > 0 ? 0 : .12)); el.rotation.z = s * (flap * .45 - (u.fl > 0 ? 0 : .18)); } } };
  // ---- dolphins: every few seconds a small pod leaps out of the sea and dives back in ----
  const dolph = (() => { const prof = []; for (let i = 0; i <= 16; i++) { const k = i / 16; const r = Math.sin(Math.pow(k, 1.4) * Math.PI) * .26 + (k > .92 ? 0 : .004); prof.push(new THREE.Vector2(Math.max(.006, r), k * 2.1 - 1.05)); } const geo = new THREE.LatheGeometry(prof, 14); geo.rotateX(Math.PI / 2); geo.scale(1, .82, 1);
    const p = geo.attributes.position, cols = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); const top = y > -.02; const c = C(top ? '#4a5a6e' : '#c8ccd4'); if (z > .8) c.lerp(C('#5a6878'), .5); cols.push(c.r, c.g, c.b); } geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals(); return geo; })();
  const dolM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .1 }), finM = std('#3e4c5e', { roughness: .4 });
  const finShape = (pts) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const q of pts.slice(1)) s.lineTo(...q); return new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }); };
  const dorsal = finShape([[0, 0], [-.28, 0], [-.34, .3], [-.2, .14]]); dorsal.translate(0, 0, -.01); dorsal.rotateY(-Math.PI / 2);
  const fluke = finShape([[0, 0], [.34, -.12], [.3, .02], [0, .05], [-.3, .02], [-.34, -.12]]); fluke.rotateX(Math.PI / 2);
  const flip = finShape([[0, 0], [.3, -.06], [.26, -.12], [0, -.05]]); flip.rotateX(Math.PI / 2);
  const mkDolphin = () => { const d = new THREE.Group(); const body = new THREE.Mesh(dolph, dolM); d.add(body); const snout = new THREE.Mesh(new THREE.CylinderGeometry(.035, .06, .22, 8), dolM); snout.rotation.x = Math.PI / 2; snout.position.set(0, -.04, 1.13); d.add(snout);
    const df = new THREE.Mesh(dorsal, finM); df.position.set(0, .2, .1); d.add(df); const tl = new THREE.Mesh(fluke, finM); tl.position.set(0, 0, -1.05); d.add(tl); for (const s of [-1, 1]) { const f = new THREE.Mesh(flip, finM); f.position.set(s * .16, -.12, .45); f.rotation.set(0, s * .4 + (s < 0 ? Math.PI : 0), s * -.5); d.add(f); }
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.025, 6, 4), std('#111')); e.position.set(s * .15, .02, .78); d.add(e); } d.visible = false; g.add(d); return d; };
  const DOL = [mkDolphin(), mkDolphin(), mkDolphin()];
  // splashes: white droplets + a foam ring where a dolphin breaks the surface
  const SPN = 160, spP = new Float32Array(SPN * 3), spV = new Float32Array(SPN * 3), spL = new Float32Array(SPN); let spI = 0; const spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.BufferAttribute(spP, 3));
  const dropT = texC(32, 32, (x) => { const r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 32, 32); });
  const spray = new THREE.Points(spG, new THREE.PointsMaterial({ map: dropT, size: .28, transparent: true, depthWrite: false, color: '#fff4ec' })); spray.frustumCulled = false; g.add(spray); for (let i = 0; i < SPN; i++) spP[i * 3 + 1] = -99;
  const ringT = texC(128, 128, (x) => { x.strokeStyle = 'rgba(255,245,235,.9)'; x.lineWidth = 7; x.beginPath(); x.arc(64, 64, 54, 0, TAU); x.stroke(); x.lineWidth = 3; x.globalAlpha = .5; x.beginPath(); x.arc(64, 64, 40, 0, TAU); x.stroke(); });
  const rings = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringT, transparent: true, depthWrite: false, opacity: 0, fog: false })); m.rotation.x = -Math.PI / 2; m.visible = false; g.add(m); rings.push({ m, t: 9 }); }
  const splash = (x, z, k = 1) => { for (let i = 0; i < 26 * k; i++) { const j = spI++ % SPN; spP[j * 3] = x + rnd(-.3, .3); spP[j * 3 + 1] = 0; spP[j * 3 + 2] = z + rnd(-.3, .3); spV[j * 3] = rnd(-1.2, 1.2); spV[j * 3 + 1] = rnd(2, 4.5) * k; spV[j * 3 + 2] = rnd(-1.2, 1.2); spL[j] = 1; } const r = rings.find(r => r.t > 1.5) || rings[0]; r.t = 0; r.m.position.set(x, -.05, z); r.m.visible = true; };
  const pod = { next: 3, list: [] };
  const dolTick = (t, dt) => { pod.next -= dt; if (pod.next <= 0 && !pod.list.length) { pod.next = rnd(7, 15); const n = 1 + Math.floor(Math.random() * 3), dir = Math.random() < .5 ? -1 : 1, z0 = rnd(-30, -19), x0 = rnd(-14, 14); for (let i = 0; i < n; i++) pod.list.push({ d: DOL[i], t: -i * rnd(.25, .5), x: x0 + i * dir * -1.2, z: z0 + rnd(-1.2, 1.2), dir, dur: rnd(1.4, 1.8), hgt: rnd(1.6, 2.6), len: rnd(4.5, 6), wet: 0 }); }
    for (const o of pod.list) { o.t += dt; const k = o.t / o.dur; const d = o.d; if (k < 0 || k > 1) { d.visible = false; if (k > 1 && !o.done) { o.done = 1; } continue; } if (!o.out) { o.out = 1; splash(o.x, o.z, 1); }
      const x = o.x + o.dir * (k - .5) * o.len, y = Math.sin(k * Math.PI) * o.hgt - .55, vy = Math.cos(k * Math.PI) * Math.PI * o.hgt / o.dur, vx = o.dir * o.len / o.dur; d.visible = true; d.position.set(x, y, o.z); d.rotation.set(0, o.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0); d.rotateX(-Math.atan2(vy, Math.abs(vx))); d.rotateZ(Math.sin(t * 3 + o.z) * .15);
      if (k > .9 && !o.inn) { o.inn = 1; splash(x + o.dir * .4, o.z, 1.2); } }
    if (pod.list.length && pod.list.every(o => o.done)) { pod.list.forEach(o => o.d.visible = false); pod.list = []; }
    for (let i = 0; i < SPN; i++) { if (spL[i] <= 0) continue; spL[i] -= dt * .9; spV[i * 3 + 1] -= 9.8 * dt; spP[i * 3] += spV[i * 3] * dt; spP[i * 3 + 1] += spV[i * 3 + 1] * dt; spP[i * 3 + 2] += spV[i * 3 + 2] * dt; if (spP[i * 3 + 1] < -.1 || spL[i] <= 0) { spL[i] = 0; spP[i * 3 + 1] = -99; } } spG.attributes.position.needsUpdate = true;
    for (const r of rings) { if (r.t > 1.5) { r.m.visible = false; continue; } r.t += dt; const s = .6 + r.t * 3; r.m.scale.set(s, s, 1); r.m.material.opacity = Math.max(0, .85 - r.t / 1.5); } };
  g.userData.env = { fog: ['#e48a70', 22, 90], hs: '#ffc8a0', hg: '#6a4a60', hi: .7, kc: '#ffb070', ki: 2.0, kp: [-1.5, 5, -7], fc: '#8a9aff', fi: .45 };
  g.userData.tick = (t, dt) => { seaM.uniforms.uT.value = t; sunset(dt); foam.position.z = -14 + Math.sin(t * .6) * .35; foam.material.opacity = .45 + Math.sin(t * .6 + 1) * .25; gullTick(t, dt); dolTick(t, dt); };
  return g; }

function buildRoof() { const g = new THREE.Group();
  g.add(skyDome(['#040614', '#2a1a4e', '#120a24'], V3(-.4, .25, -1), '#6a5aa8'));
  { const n = 500, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rnd(0, TAU), e = rnd(.12, 1.4); P[i * 3] = Math.cos(a) * Math.cos(e) * 75; P[i * 3 + 1] = Math.sin(e) * 75; P[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 75; } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.add(new THREE.Points(ge, new THREE.PointsMaterial({ color: '#ffffff', size: .22, fog: false, toneMapped: false }))); }
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), basic('#fff6dc', { fog: false })); moon.position.set(-26, 30, -60); moon.lookAt(0, 0, 0); g.add(moon);
  // rooftop floor + parapet
  const tileT = texC(512, 512, (x, w, h) => { x.fillStyle = '#3a3a42'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${rnd(.03, .08)})`; x.fillRect(rnd(0, w), rnd(0, h), 2, 2); } x.strokeStyle = 'rgba(10,10,14,.7)'; x.lineWidth = 4; for (let k = 0; k <= w; k += 128) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, h); x.moveTo(0, k); x.lineTo(w, k); x.stroke(); } }, [8, 8]);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshStandardMaterial({ map: tileT, roughness: .7, metalness: .1 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const court = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 7.4), new THREE.MeshStandardMaterial({ color: '#2a4a9a', roughness: .6 })); court.rotation.x = -Math.PI / 2; court.position.y = .004; court.receiveShadow = true; g.add(court);
  const line = basic('#ffffff'); for (const [w, h, x, z] of [[5.6, .06, 0, 3.67], [5.6, .06, 0, -3.67], [.06, 7.4, 2.77, 0], [.06, 7.4, -2.77, 0]]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#e8e8f0')); l.rotation.x = -Math.PI / 2; l.position.set(x, .006, z); g.add(l); }
  const brickT = texC(256, 128, (x, w, h) => { x.fillStyle = '#4a2a22'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = -1; c < 9; c++) { x.fillStyle = `hsl(${10 + rnd(-4, 4)},${40 + rnd(-8, 8)}%,${30 + rnd(-6, 6)}%)`; x.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); } }, [6, 1]);
  const brickM = new THREE.MeshStandardMaterial({ map: brickT, roughness: .9 }); for (const [w, x, z, ry] of [[18, 0, -9, 0], [18, -9, 0, Math.PI / 2], [18, 9, 0, Math.PI / 2], [18, 0, 9, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 1, .4), brickM); b.position.set(x, .5, z); b.rotation.y = ry; g.add(b); const cap = new THREE.Mesh(new THREE.BoxGeometry(w + .1, .08, .5), std('#8a8a90')); cap.position.set(x, 1.04, z); cap.rotation.y = ry; g.add(cap); }
  // skyline: windows glow at night
  const winT = texC(256, 512, (x, w, h) => { x.fillStyle = '#0c0e18'; x.fillRect(0, 0, w, h); for (let r = 0; r < 32; r++) for (let c = 0; c < 8; c++) { const on = Math.random(); x.fillStyle = on < .42 ? (Math.random() < .7 ? '#ffd890' : '#a8d8ff') : '#161a28'; x.fillRect(c * 32 + 7, r * 16 + 4, 18, 9); } });
  winT.wrapS = winT.wrapT = THREE.RepeatWrapping;
  const geos = []; const addB = (x, z, w, d, h) => { const bg = new THREE.BoxGeometry(w, h, d); const uv = bg.attributes.uv, n = bg.attributes.normal; for (let i = 0; i < uv.count; i++) { const ny = n.getY(i), nx = n.getX(i); if (Math.abs(ny) > .5) { uv.setXY(i, 0, 0); continue; } const sw = Math.abs(nx) > .5 ? d : w; uv.setXY(i, uv.getX(i) * sw / 8 + (x * .37 % 1), uv.getY(i) * h / 32); } bg.translate(x, h / 2 - 6, z); geos.push(bg); };
  for (let i = 0; i < 120; i++) { const a = rnd(0, TAU), r = rnd(20, 58); const x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 8 && Math.abs(x) < 14) continue; const h = rnd(10, 34) * (r < 30 ? .8 : 1.15); addB(x, z, rnd(3, 7), rnd(3, 7), h); }
  addB(-14, -34, 6, 6, 46); addB(-14, -34, 4, 4, 54); addB(-14, -34, 2.4, 2.4, 60);
  const city = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ map: winT, emissiveMap: winT, emissive: C('#ffffff'), emissiveIntensity: 1.25, color: '#5a607a', roughness: .8 })); g.add(city);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(.05, .25, 8, 8), std('#8a8aa0', { metalness: .6, roughness: .4 })); spire.position.set(-14, 58, -34); g.add(spire); const beacon = new THREE.Mesh(new THREE.SphereGeometry(.4, 12, 8), basic('#ff2a2a', { fog: false })); beacon.position.set(-14, 62.2, -34); g.add(beacon);
  // water tower
  { const wt = new THREE.Group(); wt.position.set(-6.2, 1, -6.4); const wood = texC(256, 64, (x, w, h) => { for (let i = 0; i < 32; i++) { x.fillStyle = `hsl(25,${30 + rnd(-5, 5)}%,${30 + rnd(-5, 5)}%)`; x.fillRect(i * 8, 0, 7, h); } }, [3, 1]); for (const [x, z] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.1, 2.2, .1), std('#2a2a2e', { metalness: .6 })); l.position.set(x, 1.1, z); wt.add(l); }
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 20), new THREE.MeshStandardMaterial({ map: wood, roughness: .9 })); tank.position.y = 3.3; wt.add(tank); for (const y of [2.5, 3.3, 4.1]) { const b = new THREE.Mesh(new THREE.TorusGeometry(1.12, .025, 6, 32), std('#222', { metalness: .7 })); b.rotation.x = Math.PI / 2; b.position.y = y; wt.add(b); } const cone = new THREE.Mesh(new THREE.ConeGeometry(1.25, .9, 20), std('#3a2a22')); cone.position.y = 4.85; wt.add(cone); g.add(wt); }
  // AC units
  for (const [x, z] of [[6.2, -6.5], [7.2, -4.6], [-7.4, 4.8]]) { const u = new THREE.Mesh(new THREE.BoxGeometry(1.2, .9, .9), std('#9a9aa4', { metalness: .4, roughness: .5 })); u.position.set(x, .45, z); g.add(u); const fan = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .02, 18), std('#2a2a30')); fan.position.set(x, .91, z); g.add(fan); }
  // neon signs on the back parapet
  const s1 = neonText('YAYA', '#ff3ad8', 3.6, .9); s1.position.set(-2.4, 2.0, -8.7); g.add(s1); const s2 = neonText('TABLE SMASH', '#2af0ff', 4.6, 1.15, 'italic 900 100px Arial'); s2.position.set(2.6, 2.0, -8.7); g.add(s2); g.userData.signs = [s1, s2];
  for (const x of [-2.4, 2.6]) { const fr = new THREE.Mesh(new THREE.BoxGeometry(x < 0 ? 3.6 : 4.6, .06, .06), std('#333')); fr.position.set(x, 1.45, -8.75); g.add(fr); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.1, .06), std('#333')); p.position.set(x + s * (x < 0 ? 1.5 : 2), 1.5, -8.8); g.add(p); } }
  // string bulbs over the court
  const poles = [V3(-4, 3.4, -5), V3(4, 3.4, -5), V3(-4, 3.4, 5), V3(4, 3.4, 5)]; for (const p of poles) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 3.4, 8), std('#222')); pl.position.set(p.x, 1.7, p.z); g.add(pl); }
  bulbs(g, [[poles[0], poles[3], .8, 16], [poles[1], poles[2], .8, 16], [poles[0], poles[1], .5, 10], [poles[2], poles[3], .5, 10]], '#ffcf7a', .055);
  // a small plane blinking across the sky
  const plane = new THREE.Group(); const pr = new THREE.Mesh(new THREE.SphereGeometry(.18, 8, 6), basic('#ff3a3a', { fog: false })), pw = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 6), basic('#ffffff', { fog: false })); pw.position.x = .8; plane.add(pr, pw); g.add(plane);
  g.userData.env = { fog: ['#160c2c', 26, 95], hs: '#6a78c8', hg: '#1a1022', hi: .7, kc: '#ffd8a0', ki: 1.9, kp: [1.2, 7, 2.5], fc: '#ff6ae0', fi: .5 };
  g.userData.tick = t => { beacon.visible = Math.sin(t * 3) > .2; const a = (t * .02) % 1; plane.position.set(lerp(-70, 70, a), 24 + Math.sin(a * 6) * 1.5, -50); pr.visible = Math.sin(t * 5) > 0; pw.visible = !pr.visible; s1.material.opacity = Math.sin(t * 13) > .97 ? .4 : 1; };
  return g; }

function buildNeon() { const g = new THREE.Group();
  const flT = texC(512, 512, (x, w, h) => { x.fillStyle = '#06040e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2af0ff'; x.lineWidth = 3; x.shadowColor = '#2af0ff'; x.shadowBlur = 10; for (let k = 0; k <= w; k += 64) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, h); x.moveTo(0, k); x.lineTo(w, k); x.stroke(); } }, [6, 7]);
  const flE = texC(512, 512, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2a6aff'; x.lineWidth = 3; for (let k = 0; k <= w; k += 64) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, h); x.moveTo(0, k); x.lineTo(w, k); x.stroke(); } }, [6, 7]);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 20), new THREE.MeshStandardMaterial({ map: flT, emissiveMap: flE, emissive: C('#ffffff'), emissiveIntensity: 1.2, roughness: .22, metalness: .4 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl); g.userData.floor = fl.material;
  const room = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 20), new THREE.MeshStandardMaterial({ color: '#140a2a', roughness: .8, side: THREE.BackSide })); room.position.y = 3.49; g.add(room);
  // neon tubes along the walls
  const tube = (w, h, d, x, y, z, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), basic(C(col).multiplyScalar(2.2))); m.position.set(x, y, z); g.add(m); return m; };
  const tubes = []; for (const [y, col] of [[.35, '#ff2ad8'], [3.4, '#2af0ff'], [6.2, '#ff2ad8']]) { tubes.push(tube(15.9, .05, .05, 0, y, -9.95, col), tube(.05, .05, 19.9, -7.95, y, 0, col), tube(.05, .05, 19.9, 7.95, y, 0, col)); }
  for (let i = -3; i <= 3; i++) tubes.push(tube(.05, 6, .05, i * 2.2, 3.4, -9.95, i % 2 ? '#7a3aff' : '#2af0ff'));
  // ceiling light panels
  for (let i = -1; i <= 1; i++) for (let k = -2; k <= 2; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .5), basic(C('#e8d8ff').multiplyScalar(1.4))); p.rotation.x = Math.PI / 2; p.position.set(i * 3.6, 6.95, k * 3.4); g.add(p); }
  // arcade cabinets along the sides, their screens show our games
  const cabs = []; const cabCols = ['#ff2ad8', '#2af0ff', '#ffe82a', '#7aff2a', '#ff7a1a', '#7a3aff'];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const cg = new THREE.Group(); const col = cabCols[(i + (s > 0 ? 3 : 0)) % cabCols.length]; cg.position.set(s * 7.1, 0, -7.5 + i * 2.6); cg.rotation.y = -s * Math.PI / 2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1.9, .9), std('#16121e', { roughness: .5 })); body.position.y = .95; cg.add(body); const side = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.9, .05), basic(C(col).multiplyScalar(1.8))); side.position.set(0, .95, .46); side.scale.set(1, 1, 1); cg.add(side); const side2 = side.clone(); side2.position.z = -.46; cg.add(side2);
    const scrn = new THREE.Mesh(new THREE.PlaneGeometry(.78, .6), basic('#2a2a4a')); scrn.position.set(0, 1.5, .47); scrn.rotation.x = -.18; cg.add(scrn); const marq = new THREE.Mesh(new THREE.BoxGeometry(1, .26, .3), basic(C(col).multiplyScalar(1.6))); marq.position.set(0, 2.0, .32); cg.add(marq);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1, .08, .4), std('#2a2440')); panel.position.set(0, 1.08, .6); panel.rotation.x = .25; cg.add(panel); const stick = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), basic('#ff2a2a')); stick.position.set(-.2, 1.2, .62); cg.add(stick); for (let b = 0; b < 3; b++) { const bt = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .02, 10), basic(cabCols[b])); bt.position.set(.08 + b * .1, 1.14, .62); bt.rotation.x = .25; cg.add(bt); }
    g.add(cg); cabs.push({ scrn, slot: (cabs.length * 3) % 28, ph: Math.random() * 6 }); }
  // giant poster wall + neon signs
  const big = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.5), basic('#1a1a3a')); big.position.set(0, 4.3, -9.9); g.add(big); const bf = new THREE.Mesh(new THREE.BoxGeometry(5.9, 3.8, .1), basic(C('#ff2ad8').multiplyScalar(1.6))); bf.position.set(0, 4.3, -9.97); g.add(bf);
  const s1 = neonText('ARCADE', '#ff2ad8', 3.4, .85); s1.position.set(-5.2, 5.4, -9.9); g.add(s1); const s2 = neonText('YAYA GAMES', '#2af0ff', 3.6, .9, 'italic 900 100px Arial'); s2.position.set(5.2, 5.4, -9.9); g.add(s2);
  const s3 = neonText('★ SMASH ★', '#ffe82a', 4, 1); s3.position.set(0, 1.4, -9.9); g.add(s3);
  // glowing rim around the table top (neon arcade only)
  const rim = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + .02, .012, HL * 2 + .02), basic(C('#2af0ff').multiplyScalar(2))); rim.position.y = TY - .026; g.add(rim);
  g.userData.env = { fog: ['#0a0418', 16, 42], hs: '#8a5aff', hg: '#14061e', hi: .65, kc: '#f0e8ff', ki: 1.9, kp: [1.5, 7, 2.5], fc: '#ff4ad8', fi: .7 };
  let bigK = 0, bigT = 0; const posterOn = (m, k) => { if (!LEDG.tex) return false; if (!m.userData.t) { const t = LEDG.tex.clone(); t.needsUpdate = true; t.repeat.set(1 / LEDG.cols, LEDG.uh); m.material.map = t; m.material.color.set('#ffffff'); m.material.needsUpdate = true; m.userData.t = t; } const t = m.userData.t; t.offset.set((k % LEDG.cols) / LEDG.cols, 1 - (Math.floor(k / LEDG.cols) + 1) * LEDG.uh); return true; };
  g.userData.tick = (t, dt) => { if (LEDG.tex) { for (const c of cabs) posterOn(c.scrn, (c.slot + Math.floor((t + c.ph) / 6)) % LEDG.n); bigT -= dt; if (bigT <= 0) { bigT = 3.5; bigK = (bigK + 1) % LEDG.n; posterOn(big, bigK); } }
    g.userData.floor.emissiveIntensity = .9 + Math.sin(t * 1.6) * .35; s3.material.opacity = Math.sin(t * 9) > .95 ? .35 : 1; };
  return g; }

function setVenue(k) { if (!VEN.some(v => v.k === k)) k = 'arena'; VCUR = k; const arena = k === 'arena'; ARENA_OBJ.forEach(o => o.visible = arena); if (crowd.spr) crowd.spr.visible = arena; if (crowd.body && !crowd.spr) { crowd.body.visible = crowd.head.visible = arena; }
  for (const v in VG) VG[v].visible = v === k; if (VG[k]) VG[k].userData.sk = 0; let env;
  if (!arena) { if (!VG[k]) { VG[k] = k === 'beach' ? buildBeach() : k === 'roof' ? buildRoof() : buildNeon(); shadowAll(VG[k], false, true); scene.add(VG[k]); } VG[k].visible = true; env = VG[k].userData.env; }
  if (env) { scene.fog.color.set(env.fog[0]); scene.fog.near = env.fog[1]; scene.fog.far = env.fog[2]; renderer.setClearColor(env.fog[0]); hemi.color.set(env.hs); hemi.groundColor.set(env.hg); hemi.intensity = env.hi; key.color.set(env.kc); key.intensity = env.ki; key.position.set(...env.kp); fill.color.set(env.fc); fill.intensity = env.fi; camera.far = 160; }
  else { scene.fog.color.set('#070b1a'); scene.fog.near = 14; scene.fog.far = 38; renderer.setClearColor('#070b1a'); hemi.color.copy(LIGHT0.hs); hemi.groundColor.copy(LIGHT0.hg); hemi.intensity = LIGHT0.hi; key.color.copy(LIGHT0.kc); key.intensity = LIGHT0.ki; key.position.copy(LIGHT0.kp); fill.color.copy(LIGHT0.fc); fill.intensity = LIGHT0.fi; camera.far = 120; }
  camera.updateProjectionMatrix(); }
function venTick(t, dt) { const g = VG[VCUR]; if (g && g.visible && g.userData.tick) g.userData.tick(t, dt); }
function drawScreen() { const g = scr.c.getContext('2d'); g.fillStyle = '#05081a'; g.fillRect(0, 0, 512, 256); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 30px Arial'; g.fillStyle = '#ffb84a'; g.fillText('TABLE SMASH', 256, 34);
  if (M) { g.font = '900 28px Arial'; g.fillStyle = '#fff'; g.fillText(M.names[0], 128, 92); g.fillText(M.names[1], 384, 92); g.font = '900 96px Arial'; g.fillStyle = '#ff6a2a'; g.fillText(M.sc[0], 128, 175); g.fillStyle = '#3a9aff'; g.fillText(M.sc[1], 384, 175); g.fillStyle = '#fff'; g.font = '900 60px Arial'; g.fillText(':', 256, 170); }
  scr.t.needsUpdate = true; }

/* ================= BALL ================= */
const ballTex = (() => { const c = cnv(256, 128), g = c.getContext('2d'); g.fillStyle = '#fff6ee'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#ff7a2a'; g.fillRect(0, 60, 256, 8); g.font = '900 26px Arial'; g.textAlign = 'center'; g.fillText('★', 64, 44); g.fillText('★', 192, 104); return ctex(c); })();
const ballM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: ballTex, roughness: .35, clearcoat: .6, sheen: .4 });
const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 14), ballM); ball.castShadow = true; ball.scale.setScalar(1.45); scene.add(ball);
const shadowTex = (() => { const c = cnv(64, 64), g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
const bShadow = new THREE.Mesh(new THREE.PlaneGeometry(.09, .09), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); bShadow.rotation.x = -Math.PI / 2; bShadow.renderOrder = 3; scene.add(bShadow);
const B = { p: V3(0, 1, 0), v: V3(), w: V3(), live: false, last: null, bP: 0, bA: 0, served: false, serve: false, firstB: null, held: null, net: false, tHit: 0 };
const trail = []; const TRN = 16;
function accel(p, v, w, out) { const sp = v.length(); out.set(0, -G, 0).addScaledVector(v, -.11 * sp); const mg = V3().crossVectors(w, v).multiplyScalar(.0038); return out.add(mg); }
const _a = V3();
function stepBall(dt, ev) { // physics with events: 'table'(side), 'net', 'floor'
  accel(B.p, B.v, B.w, _a); B.v.addScaledVector(_a, dt); const py = B.p.y, pz = B.p.z; B.p.addScaledVector(B.v, dt); B.w.multiplyScalar(Math.pow(.985, dt * 60 / 60));
  // net
  if (Math.sign(pz) !== Math.sign(B.p.z) && Math.abs(B.p.x) < HW + .16 && B.p.y < TY + NH + R && B.p.y > TY - .02) { B.p.z = Math.sign(pz) * (R + .002); B.v.z *= -.18; B.v.x *= .5; B.v.y = Math.min(B.v.y, .4); B.w.multiplyScalar(.3); ev && ev('net'); }
  // table
  if (B.p.y < TY + R && py >= TY + R - .001 && B.v.y < 0 && Math.abs(B.p.x) <= HW + R * .5 && Math.abs(B.p.z) <= HL + R * .5) { B.p.y = TY + R; B.v.y = -B.v.y * .89; const rv = V3(0, -R, 0); const vc = V3().crossVectors(B.w, rv).add(B.v); vc.y = 0; const J = vc.multiplyScalar(-.32); B.v.add(J); B.w.multiplyScalar(.62); ev && ev('table', B.p.z > 0 ? 'p' : 'a'); }
  // floor
  if (B.p.y < R) { B.p.y = R; if (B.v.y < 0) { B.v.y = -B.v.y * .62; B.v.x *= .8; B.v.z *= .8; ev && ev('floor'); } }
}
// predict / solve shots
const SIM = { p: V3(), v: V3(), w: V3() };
function simulate(p, v, w, maxT, fn) { const sv = [B.p.clone(), B.v.clone(), B.w.clone()]; B.p.copy(p); B.v.copy(v); B.w.copy(w); const dt = 1 / 240; let t = 0, stop = false; const ev = (k, s) => { if (fn(k, s, t) === true) stop = true; };
  while (t < maxT && !stop) { stepBall(dt, ev); t += dt; if (fn('step', null, t) === true) stop = true; } const out = { p: B.p.clone(), v: B.v.clone(), t }; B.p.copy(sv[0]); B.v.copy(sv[1]); B.w.copy(sv[2]); return out; }
function landing(p, v, w) { p = p.clone(); let land = null, netY = null, netHit = false; simulate(p, v, w, 2.5, (k, s, t) => { if (k === 'net') { netHit = true; return true; } if (k === 'step' && netY == null && Math.sign(B.p.z) !== Math.sign(p.z)) netY = B.p.y; if (k === 'table') { land = B.p.clone(); land.own = Math.sign(B.p.z) === Math.sign(p.z); return true; } if (k === 'floor') { land = B.p.clone(); land.y = -1; return true; } }); return { land, netY, netHit }; }
function solveShot(p0, tgt, T0, w) { p0 = p0.clone(); // returns velocity so the ball first bounces exactly at tgt (x,z), clearing the net; adds arc if needed
  let T = T0, best = null, bestE = 1e9; const clr = TY + NH + R + .02;
  for (let tries = 0; tries < 8; tries++) { const v = V3((tgt.x - p0.x) / T, (TY + R - p0.y) / T + .5 * G * T, (tgt.z - p0.z) / T);
    for (let it = 0; it < 14; it++) { const L = landing(p0, v, w); if (L.netHit || (L.netY != null && L.netY < clr) || (L.land && L.land.own)) break; if (!L.land || L.land.y < 0) { v.x *= .93; v.z *= .93; continue; }
      const dx = tgt.x - L.land.x, dz = tgt.z - L.land.z, e = Math.hypot(dx, dz); if (e < bestE) { bestE = e; best = v.clone(); } if (e < .012) return v; v.x += dx / T * .8; v.z += dz / T * .8; }
    if (bestE < .04) return best; T *= 1.1; }
  return best || V3((tgt.x - p0.x) / T0, (TY + R - p0.y) / T0 + .5 * G * T0 + .6, (tgt.z - p0.z) / T0); }
function spinFor(v, top, side) { const d = V3(v.x, 0, v.z).normalize(); return V3().crossVectors(UP, d).multiplyScalar(top).add(V3(0, side, 0)); }

/* ================= PADDLES: collectible skins ================= */
const PAD_WOOD = (() => { const c = cnv(256, 256), x = c.getContext('2d'); x.fillStyle = '#d9a866'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${Math.random() < .5 ? '120,70,30' : '255,230,190'},${rnd(.08, .22)})`; x.lineWidth = rnd(.6, 2.2); x.beginPath(); const y0 = rnd(0, 256); x.moveTo(0, y0); for (let k = 0; k <= 256; k += 32) x.lineTo(k, y0 + Math.sin(k * .03 + i) * rnd(1, 4)); x.stroke(); } const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
// handle canvas: wood or a coloured grip with accent stripes
const GRIPC = {};
function gripCanvas(sk) { const k = (sk.handle || 'wood') + (sk.acc || ''); if (GRIPC[k]) return GRIPC[k]; const c = cnv(128, 256), x = c.getContext('2d');
  if (!sk.handle || sk.handle === 'wood') { x.drawImage(PAD_WOOD.image, 0, 0, 128, 256); x.fillStyle = 'rgba(60,30,10,.85)'; x.fillRect(58, 0, 12, 256); x.fillStyle = 'rgba(255,240,210,.5)'; x.fillRect(46, 0, 5, 256); x.fillRect(77, 0, 5, 256); }
  else { const base = { black: '#15161c', white: '#eef0f6', gold: '#e8b23a' }[sk.handle] || sk.handle; const gr = x.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, base); gr.addColorStop(.5, sk.handle === 'gold' ? '#fff0b0' : base); gr.addColorStop(1, base); x.fillStyle = gr; x.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 256; y += 6) { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, y, 128, 2); } const a = sk.acc || '#ff3a3a'; x.fillStyle = a; x.fillRect(56, 0, 16, 256); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(44, 0, 4, 256); x.fillRect(80, 0, 4, 256); }
  return GRIPC[k] = c; }
const RAR = [{ k: 'c', n: T('רגיל', 'Common'), col: '#9fb0cc', dup: 15 }, { k: 'r', n: T('נדיר', 'Rare'), col: '#3aa0ff', dup: 30 }, { k: 'e', n: T('אפי', 'Epic'), col: '#c04aff', dup: 60 }, { k: 'l', n: T('אגדי', 'Legendary'), col: '#ffc82a', dup: 150 }];
// face painters (256×256 – the whole square maps onto the blade)
const hS = (x, cols) => cols.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * 256 / cols.length, 256, 256 / cols.length + 1); });
const vS = (x, cols) => cols.forEach((c, i) => { x.fillStyle = c; x.fillRect(i * 256 / cols.length, 0, 256 / cols.length + 1, 256); });
const star = (x, cx, cy, r, n = 5, ins = .45) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * ins : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
const disc = (x, cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
const glowLine = (xs, col, w, fn) => { for (const [x, k] of xs) { x.save(); x.strokeStyle = col; x.lineCap = 'round'; x.lineJoin = 'round'; if (k) { x.lineWidth = w * 2.6; x.globalAlpha = .35; x.shadowColor = col; x.shadowBlur = 14; fn(x); x.stroke(); x.globalAlpha = 1; } x.lineWidth = w; fn(x); x.stroke(); x.restore(); } };
const SKINS = [
  // ---- common ----
  { id: 'classic', r: 0, n: T('אדום קלאסי', 'Classic Red'), base: '#d81a1a' },
  { id: 'ocean', r: 0, n: T('כחול אוקיינוס', 'Ocean Blue'), base: '#1a5ad8', edge: '#0a1a4a', draw: x => { x.strokeStyle = 'rgba(140,210,255,.35)'; x.lineWidth = 5; for (let y = 20; y < 256; y += 30) { x.beginPath(); for (let k = 0; k <= 256; k += 8) x.lineTo(k, y + Math.sin(k * .06) * 6); x.stroke(); } } },
  { id: 'lime', r: 0, n: T('ליים חמוץ', 'Lime Zest'), base: '#7ad81a', edge: '#1c3a0a', handle: 'black', acc: '#7ad81a', draw: x => { x.fillStyle = 'rgba(20,80,0,.28)'; for (let i = -256; i < 512; i += 44) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 22, 0); x.lineTo(i + 22 - 256, 256); x.lineTo(i - 256, 256); x.fill(); } } },
  { id: 'bubble', r: 0, n: T('מסטיק ורוד', 'Bubblegum'), base: '#ff6ab8', edge: '#8a1a5a', handle: 'white', acc: '#ff6ab8', draw: x => { for (let y = 14; y < 256; y += 34) for (let k = (y / 34 % 2) * 17 + 8; k < 256; k += 34) disc(x, k, y, 7, 'rgba(255,255,255,.4)'); } },
  { id: 'sunset', r: 0, n: T('שקיעה', 'Sunset'), base: '#ff7a2a', edge: '#4a0a2a', draw: x => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#ffd23a'); g.addColorStop(.5, '#ff6a2a'); g.addColorStop(1, '#d81a6a'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } },
  { id: 'bolt', r: 0, n: T('ברק סגול', 'Purple Bolt'), base: '#6a2ad8', edge: '#ffd23a', handle: 'black', acc: '#ffd23a', draw: x => { x.fillStyle = '#ffd23a'; x.beginPath(); x.moveTo(150, 10); x.lineTo(80, 140); x.lineTo(128, 140); x.lineTo(96, 250); x.lineTo(186, 104); x.lineTo(136, 104); x.closePath(); x.fill(); } },
  // ---- rare: countries ----
  { id: 'il', r: 1, f: '🇮🇱', n: T('ישראל', 'Israel'), edge: '#0038b8', handle: 'white', acc: '#0038b8', draw: x => { hS(x, ['#fff']); x.fillStyle = '#0038b8'; x.fillRect(0, 30, 256, 30); x.fillRect(0, 196, 256, 30); x.strokeStyle = '#0038b8'; x.lineWidth = 9; for (const s of [1, -1]) { x.beginPath(); x.moveTo(128, 128 - 52 * s); x.lineTo(128 + 45, 128 + 26 * s); x.lineTo(128 - 45, 128 + 26 * s); x.closePath(); x.stroke(); } }, logo: '#0038b8' },
  { id: 'us', r: 1, f: '🇺🇸', n: T('ארה״ב', 'USA'), edge: '#1a2a6a', draw: x => { for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#fff' : '#c8102e'; x.fillRect(0, i * 256 / 13, 256, 256 / 13 + 1); } x.fillStyle = '#1a2a6a'; x.fillRect(0, 0, 118, 138); x.fillStyle = '#fff'; for (let r = 0; r < 7; r++) for (let c = 0; c < 6; c++) star(x, 12 + c * 19 + (r % 2) * 9, 12 + r * 19, 5.5); } },
  { id: 'br', r: 1, f: '🇧🇷', n: T('ברזיל', 'Brazil'), edge: '#00602a', handle: '#009c3b', acc: '#ffdf00', draw: x => { hS(x, ['#009c3b']); x.fillStyle = '#ffdf00'; x.beginPath(); x.moveTo(128, 22); x.lineTo(240, 128); x.lineTo(128, 234); x.lineTo(16, 128); x.fill(); disc(x, 128, 128, 56, '#002776'); x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.arc(128, 190, 82, -2.25, -.9); x.stroke(); x.fillStyle = '#fff'; for (let i = 0; i < 14; i++) star(x, rnd(90, 166), rnd(120, 170), 3.5); } },
  { id: 'ar', r: 1, f: '🇦🇷', n: T('ארגנטינה', 'Argentina'), edge: '#4a90d8', handle: 'white', acc: '#74acdf', draw: x => { hS(x, ['#74acdf', '#ffffff', '#74acdf']); x.fillStyle = '#f6b40e'; for (let i = 0; i < 16; i++) { x.save(); x.translate(128, 128); x.rotate(i / 16 * TAU); x.beginPath(); x.moveTo(-5, 18); x.lineTo(5, 18); x.lineTo(0, 36); x.fill(); x.restore(); } disc(x, 128, 128, 19, '#f6b40e'); disc(x, 122, 124, 2.5, '#8a5a0a'); disc(x, 134, 124, 2.5, '#8a5a0a'); }, logo: '#1a4a8a' },
  { id: 'jp', r: 1, f: '🇯🇵', n: T('יפן', 'Japan'), edge: '#bc002d', handle: 'white', acc: '#bc002d', draw: x => { hS(x, ['#fafafa']); disc(x, 128, 116, 58, '#bc002d'); }, logo: '#bc002d' },
  { id: 'fr', r: 1, f: '🇫🇷', n: T('צרפת', 'France'), edge: '#002395', draw: x => vS(x, ['#002395', '#ffffff', '#ed2939']), logo: '#1a1a3a' },
  { id: 'it', r: 1, f: '🇮🇹', n: T('איטליה', 'Italy'), edge: '#008c45', draw: x => vS(x, ['#008c45', '#f4f5f0', '#cd212a']), logo: '#1a3a1a' },
  { id: 'de', r: 1, f: '🇩🇪', n: T('גרמניה', 'Germany'), edge: '#111', handle: 'black', acc: '#ffce00', draw: x => hS(x, ['#111111', '#dd0000', '#ffce00']), logo: '#111' },
  { id: 'gb', r: 1, f: '🇬🇧', n: T('בריטניה', 'Great Britain'), edge: '#012169', draw: x => { hS(x, ['#012169']); x.save(); x.translate(128, 128); for (const [w, c] of [[50, '#fff'], [18, '#c8102e']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(-180, -180); x.lineTo(180, 180); x.moveTo(180, -180); x.lineTo(-180, 180); x.stroke(); } x.fillStyle = '#fff'; x.fillRect(-28, -140, 56, 280); x.fillRect(-140, -28, 280, 56); x.fillStyle = '#c8102e'; x.fillRect(-16, -140, 32, 280); x.fillRect(-140, -16, 280, 32); x.restore(); } },
  { id: 'es', r: 1, f: '🇪🇸', n: T('ספרד', 'Spain'), edge: '#aa151b', handle: '#aa151b', acc: '#f1bf00', draw: x => { hS(x, ['#aa151b', '#f1bf00', '#f1bf00', '#aa151b']); } , logo: '#aa151b' },
  { id: 'se', r: 1, f: '🇸🇪', n: T('שוודיה', 'Sweden'), edge: '#004b87', handle: '#006aa7', acc: '#fecc02', draw: x => { hS(x, ['#006aa7']); x.fillStyle = '#fecc02'; x.fillRect(0, 104, 256, 44); x.fillRect(78, 0, 44, 256); } },
  { id: 'in', r: 1, f: '🇮🇳', n: T('הודו', 'India'), edge: '#046a38', draw: x => { hS(x, ['#ff9933', '#ffffff', '#138808']); x.strokeStyle = '#000080'; x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 30, 0, TAU); x.stroke(); for (let i = 0; i < 24; i++) { x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(i / 24 * TAU) * 30, 128 + Math.sin(i / 24 * TAU) * 30); x.lineWidth = 1.5; x.stroke(); } }, logo: '#000080' },
  // ---- epic ----
  { id: 'ncyan', r: 2, n: T('ניאון טורקיז', 'Neon Cyan'), base: '#05060c', edge: '#0a3a44', edgeGlow: '#2af0ff', handle: 'black', acc: '#2af0ff', glow: 1, noPip: 1, draw: (x, e) => glowLine([[x, 1], [e, 0]], '#2af0ff', 4, g => { g.beginPath(); for (let r = 1; r <= 4; r++) { g.moveTo(128 + r * 26, 120); g.ellipse(128, 120, r * 26, r * 26, 0, 0, TAU); } }) },
  { id: 'npink', r: 2, n: T('ניאון ורוד', 'Neon Pink'), base: '#0a0410', edge: '#3a0a2a', edgeGlow: '#ff2ad8', handle: 'black', acc: '#ff2ad8', glow: 1, noPip: 1, draw: (x, e) => glowLine([[x, 1], [e, 0]], '#ff3ae0', 3.5, g => { g.beginPath(); const s = 30; for (let r = 0; r < 11; r++) for (let c = 0; c < 7; c++) { const cx = c * s * 1.5 + (r % 2) * s * .75 - 10, cy = r * s * .87 * .5 * 2 - 10; for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * s * .48, cy + Math.sin(a) * s * .48); } } }) },
  { id: 'nlime', r: 2, n: T('ניאון מעגלים', 'Neon Circuit'), base: '#040a04', edge: '#0a2a0a', edgeGlow: '#7aff2a', handle: 'black', acc: '#7aff2a', glow: 1, noPip: 1, draw: (x, e) => { const P = []; for (let i = 0; i < 16; i++) { let px = rnd(20, 236), py = rnd(20, 236); const seg = [[px, py]]; for (let k = 0; k < 4; k++) { if (k % 2) px = clamp(px + rnd(-70, 70), 10, 246); else py = clamp(py + rnd(-70, 70), 10, 246); seg.push([px, py]); } P.push(seg); } glowLine([[x, 1], [e, 0]], '#7aff3a', 3, g => { g.beginPath(); for (const s of P) s.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); }); for (const s of P) for (const [a, b] of [s[0], s[s.length - 1]]) { disc(x, a, b, 6, '#c8ff8a'); disc(e, a, b, 6, '#7aff3a'); } } },
  { id: 'carbon', r: 2, n: T('קרבון', 'Carbon'), base: '#18191e', edge: '#e81a2a', handle: 'black', acc: '#e81a2a', noPip: 1, draw: x => { for (let y = 0; y < 256; y += 16) for (let k = 0; k < 256; k += 16) { const g = x.createLinearGradient(k, y, k + 16, y + 16); const a = ((k + y) / 16) % 2; g.addColorStop(0, a ? '#2a2c34' : '#111216'); g.addColorStop(1, a ? '#121318' : '#30323a'); x.fillStyle = g; x.fillRect(k, y, 16, 16); } x.fillStyle = '#e81a2a'; x.fillRect(0, 150, 256, 10); } , logo: '#ff3a3a' },
  { id: 'galaxy', r: 2, n: T('גלקסיה', 'Galaxy'), base: '#070a24', edge: '#1a0a3a', edgeGlow: '#8a5aff', handle: 'black', acc: '#8a5aff', glow: 1, gi: 1.4, noPip: 1, draw: (x, e) => { for (const [cx, cy, r, c] of [[80, 90, 110, 'rgba(160,60,255,.55)'], [180, 160, 120, 'rgba(40,140,255,.5)'], [140, 60, 70, 'rgba(255,80,180,.45)']]) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } for (let i = 0; i < 160; i++) { const a = rnd(0, 256), b = rnd(0, 256), s = Math.random() < .1 ? 2.2 : 1; disc(x, a, b, s, '#fff'); disc(e, a, b, s, '#fff'); } } },
  { id: 'lava', r: 2, n: T('לבה', 'Lava'), base: '#1a1210', edge: '#2a0a04', edgeGlow: '#ff5a0a', handle: 'black', acc: '#ff5a0a', glow: 1, noPip: 1, draw: (x, e) => { for (let i = 0; i < 400; i++) disc(x, rnd(0, 256), rnd(0, 256), rnd(2, 8), `rgba(${rnd(30, 60) | 0},${rnd(20, 40) | 0},${rnd(16, 30) | 0},.6)`); const P = []; for (let i = 0; i < 9; i++) { let px = rnd(0, 256), py = rnd(0, 256), a = rnd(0, TAU); const s = [[px, py]]; for (let k = 0; k < 9; k++) { a += rnd(-.9, .9); px += Math.cos(a) * 18; py += Math.sin(a) * 18; s.push([px, py]); } P.push(s); } glowLine([[x, 1], [e, 0]], '#ff7a1a', 3.2, g => { g.beginPath(); for (const s of P) s.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); }); } },
  { id: 'camo', r: 2, n: T('הסוואה', 'Camo'), base: '#5a6a3a', edge: '#2a2a1a', handle: '#3a3a24', acc: '#8a7a4a', draw: x => { for (const c of ['#3a4a24', '#8a7a4a', '#24281a', '#6a7a4a']) for (let i = 0; i < 9; i++) { x.fillStyle = c; x.beginPath(); const cx = rnd(0, 256), cy = rnd(0, 256); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, r = rnd(14, 34); x.lineTo(cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r); } x.fill(); } } },
  { id: 'ice', r: 2, n: T('קרח', 'Ice'), base: '#a8e8ff', edge: '#ffffff', handle: 'white', acc: '#4ac8ff', draw: x => { const g = x.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, '#e8faff'); g.addColorStop(1, '#5ab8f0'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2.2; for (let i = 0; i < 7; i++) { const cx = rnd(30, 226), cy = rnd(30, 226), r = rnd(14, 30); x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.moveTo(cx + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55); x.lineTo(cx + Math.cos(a + .5) * r * .75, cy + Math.sin(a + .5) * r * .75); } x.stroke(); } }, logo: '#1a5a9a' },
  // ---- legendary ----
  { id: 'gold', r: 3, n: T('זהב 24K', 'Gold 24K'), base: '#ffd25a', edge: '#b8862a', edgeMetal: 1, handle: 'gold', acc: '#8a5a0a', metal: 1, noPip: 1, draw: x => { const g = x.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, '#fff0b0'); g.addColorStop(.45, '#f0b83a'); g.addColorStop(.55, '#ffe08a'); g.addColorStop(1, '#c8902a'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(140,90,10,.45)'; x.lineWidth = 2; for (let r = 30; r < 180; r += 14) { x.beginPath(); x.arc(128, 118, r, 0, TAU); x.stroke(); } x.fillStyle = 'rgba(140,90,10,.55)'; star(x, 128, 112, 34); }, logo: '#7a4a0a' },
  { id: 'holo', r: 3, n: T('יהלום הולוגרמי', 'Holo Diamond'), base: '#e8f4ff', edge: '#ffffff', handle: 'white', acc: '#c04aff', holo: 1, noPip: 1, draw: x => { for (let i = 0; i < 70; i++) { x.fillStyle = `hsl(${rnd(180, 320) | 0},70%,${rnd(78, 95) | 0}%)`; x.beginPath(); const cx = rnd(0, 256), cy = rnd(0, 256); x.moveTo(cx, cy); x.lineTo(cx + rnd(-50, 50), cy + rnd(-50, 50)); x.lineTo(cx + rnd(-50, 50), cy + rnd(-50, 50)); x.fill(); } }, logo: '#7a2ad8' },
  { id: 'rainbow', r: 3, n: T('ניאון קשת', 'Rainbow Neon'), base: '#111', edge: '#111', edgeGlow: '#ff2a2a', handle: 'black', acc: '#ffffff', glow: 1, gi: 1.3, scroll: 1, noPip: 1, noLogo: 1, draw: (x, e) => { for (let i = 0; i < 256; i += 4) { const c = `hsl(${i / 256 * 360},100%,55%)`; x.fillStyle = c; x.fillRect(i, 0, 4, 256); e.fillStyle = `hsl(${i / 256 * 360},100%,32%)`; e.fillRect(i, 0, 4, 256); } x.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < 256; y += 8) x.fillRect(0, y, 256, 3); },
    anim: (g, t) => { const m = g.userData.front; if (m.map) m.map.offset.x = .5 + t * .25 % 1; if (m.emissiveMap) m.emissiveMap.offset.x = m.map.offset.x; g.userData.tape.emissive.setHSL(t * .25 % 1, 1, .5); } },
  { id: 'capy', r: 3, n: T('קפיברה', 'Capybara'), base: '#f2b46a', edge: '#6a3a1a', acc: '#6a3a1a', draw: x => { const g = x.createRadialGradient(128, 110, 10, 128, 120, 170); g.addColorStop(0, '#ffe0a0'); g.addColorStop(1, '#f09a4a'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.fillStyle = '#9a5a2a'; x.beginPath(); x.ellipse(128, 118, 74, 62, 0, 0, TAU); x.fill(); disc(x, 72, 66, 16, '#8a4a22'); disc(x, 184, 66, 16, '#8a4a22'); disc(x, 72, 68, 8, '#5a2a12'); disc(x, 184, 68, 8, '#5a2a12'); x.fillStyle = '#b8743a'; x.beginPath(); x.ellipse(128, 140, 46, 32, 0, 0, TAU); x.fill(); x.fillStyle = '#3a1a0a'; x.beginPath(); x.ellipse(116, 132, 6, 9, 0, 0, TAU); x.ellipse(140, 132, 6, 9, 0, 0, TAU); x.fill(); disc(x, 96, 100, 11, '#1a0a04'); disc(x, 160, 100, 11, '#1a0a04'); disc(x, 99, 96, 4, '#fff'); disc(x, 163, 96, 4, '#fff'); disc(x, 80, 124, 9, 'rgba(255,120,120,.45)'); disc(x, 176, 124, 9, 'rgba(255,120,120,.45)'); x.strokeStyle = '#3a1a0a'; x.lineWidth = 3; x.beginPath(); x.arc(128, 152, 10, .3, Math.PI - .3); x.stroke(); disc(x, 128, 44, 13, '#ff8a2a'); disc(x, 128, 44, 6, '#ffd23a'); }, logo: '#6a3a1a' },
  { id: 'thunder', r: 3, n: T('סערת ברקים', 'Thunderstorm'), base: '#0a0c1a', edge: '#1a1a2a', edgeGlow: '#ffe82a', handle: 'black', acc: '#ffe82a', glow: 1, gi: 1.8, noPip: 1, draw: (x, e) => { const g = x.createRadialGradient(128, 60, 0, 128, 60, 200); g.addColorStop(0, '#2a3a6a'); g.addColorStop(1, '#05060e'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); for (const ox of [70, 170]) { const P = [[ox, 0]]; let px = ox, py = 0; while (py < 250) { px += rnd(-28, 28); py += rnd(18, 34); P.push([px, py]); } glowLine([[x, 1], [e, 0]], '#fff27a', 4, c => { c.beginPath(); P.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b)); }); } },
    anim: (g, t) => { const f = Math.sin(t * 23) > .93 || Math.sin(t * 3.1) > .985 ? 4 : 1.2; g.userData.front.emissiveIntensity = f; g.userData.tape.emissiveIntensity = 1.6 + f * .6; } },
];
const SK = {}; SKINS.forEach(s => SK[s.id] = s);
const OPP_SKIN = { id: 'opp', r: 0, base: '#1a1a1a', edge: '#c8102e', logo: 'rgba(255,90,60,.85)' };
const FLAG_SKIN = {}; SKINS.forEach(s => { if (s.f) FLAG_SKIN[s.f] = s; });
function skinFace(sk) { if (sk._f) return sk._f; const c = cnv(256, 256), x = c.getContext('2d'); const e = cnv(256, 256), y = e.getContext('2d'); y.fillStyle = '#000'; y.fillRect(0, 0, 256, 256);
  x.fillStyle = sk.base || '#d81a1a'; x.fillRect(0, 0, 256, 256); if (sk.draw) sk.draw(x, y);
  if (!sk.noPip) for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${rnd(.02, .06)})`; x.fillRect(rnd(0, 256), rnd(0, 256), 1.4, 1.4); }
  if (!sk.noLogo) { x.save(); x.translate(128, 210); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 3; x.fillStyle = sk.logo || 'rgba(255,215,90,.9)'; x.font = '900 21px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('YAYA', 0, 0); x.font = '800 8px Arial'; x.fillText('★ SMASH PRO ★', 0, 15); x.restore(); }
  return sk._f = { c, e }; }
function mkPaddle(sk) { sk = sk || SK.classic; const f = skinFace(sk); const g = new THREE.Group(); const sh = new THREE.Shape(); sh.absellipse(0, 0, .076, .081, 0, TAU);
  const wood = new THREE.MeshStandardMaterial({ map: PAD_WOOD, roughness: .55 }); PAD_WOOD.repeat.set(5, 5);
  const core = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .0052, bevelEnabled: false, curveSegments: 40 }), wood); core.position.z = -.0026; g.add(core);
  const mapT = tx => { const t = ctex(tx); t.repeat.set(1 / .162, 1 / .17); t.offset.set(.5, .5); if (sk.scroll) t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const map = mapT(f.c); const front = sk.metal ? new THREE.MeshPhysicalMaterial({ color: '#ffffff', map, metalness: .92, roughness: .26, clearcoat: .7, clearcoatRoughness: .2 })
    : sk.holo ? new THREE.MeshPhysicalMaterial({ color: '#ffffff', map, metalness: .35, roughness: .14, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [180, 820] })
    : new THREE.MeshPhysicalMaterial({ color: '#ffffff', map, roughness: sk.glow ? .4 : .55, sheen: .6, sheenColor: C(sk.base || '#d81a1a'), clearcoat: .25, clearcoatRoughness: .5 });
  if (sk.glow) { front.emissiveMap = mapT(f.e); front.emissive = C('#ffffff'); front.emissiveIntensity = sk.gi || 2.2; }
  const sponge = std(sk.sponge || sk.base || '#d81a1a', { roughness: .9 }); sponge.color.multiplyScalar(.75);
  const rub = (z, m) => { const r = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .0019, bevelEnabled: false, curveSegments: 40 }), [m, sponge]); r.position.z = z; g.add(r); return r; };
  rub(.0026, front);
  rub(-.0045, new THREE.MeshPhysicalMaterial({ color: sk.back || '#16161a', roughness: .6, sheen: .4, sheenColor: C('#444') }));
  // edge tape around the blade (glowing on neon skins)
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, k) => { const a = k / 48 * TAU; return V3(Math.cos(a) * .0768, Math.sin(a) * .0818, 0); }), true);
  const tapeM = std(sk.edge || '#1c1c22', { roughness: sk.edgeMetal ? .25 : .35, metalness: sk.edgeMetal ? .9 : .2 }); if (sk.edgeGlow) { tapeM.color.set(sk.edgeGlow).multiplyScalar(.5); tapeM.emissive = C(sk.edgeGlow); tapeM.emissiveIntensity = 2.6; }
  const tape = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, .0047, 6, true), tapeM); g.add(tape);
  // flared handle
  const hs = new THREE.Shape(); hs.moveTo(-.0135, -.062); hs.lineTo(.0135, -.062); hs.bezierCurveTo(.014, -.1, .0175, -.15, .0175, -.168); hs.quadraticCurveTo(.0175, -.176, .008, -.177); hs.lineTo(-.008, -.177); hs.quadraticCurveTo(-.0175, -.176, -.0175, -.168); hs.bezierCurveTo(-.0175, -.15, -.014, -.1, -.0135, -.062);
  const hg = new THREE.ExtrudeGeometry(hs, { depth: .016, bevelEnabled: true, bevelThickness: .004, bevelSize: .003, bevelSegments: 3, curveSegments: 16 }); hg.translate(0, 0, -.008); const grip = ctex(gripCanvas(sk)); grip.wrapS = grip.wrapT = THREE.RepeatWrapping; grip.repeat.set(1 / .04, 1 / .12); grip.offset.set(.5, 1.5);
  const gold = sk.handle === 'gold'; const h = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ map: grip, roughness: gold ? .25 : .5, metalness: gold ? .85 : 0 })); g.add(h);
  const fanM = !sk.handle || sk.handle === 'wood' ? wood : std(sk.edge || '#222', { roughness: .4, metalness: gold ? .9 : .2 });
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(.022, .016, .018, 20, 1, false, Math.PI, Math.PI), fanM); fan.rotation.z = Math.PI; fan.scale.z = .55; fan.position.y = -.066; g.add(fan);
  const lg = new THREE.Mesh(new THREE.PlaneGeometry(.016, .022), new THREE.MeshBasicMaterial({ map: (() => { const c = cnv(64, 96), x = c.getContext('2d'); x.fillStyle = sk.lab || RAR[sk.r || 0].col; x.beginPath(); if (x.roundRect) x.roundRect(4, 4, 56, 88, 10); else x.rect(4, 4, 56, 88); x.fill(); x.fillStyle = sk.r >= 2 ? '#1a1030' : '#fff'; x.font = '900 30px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Y', 32, 48); return ctex(c); })(), transparent: true })); lg.position.set(0, -.12, .0122); g.add(lg);
  g.userData = { sk, front, tape: tapeM }; return shadowAll(g, true, false); }
// 2D card art of a paddle (for packs and the album)
const ARTC = {};
function padArt(sk) { if (ARTC[sk.id]) return ARTC[sk.id]; const W = 220, H = 300, c = cnv(W, H), x = c.getContext('2d'); const f = skinFace(sk); const cx = W / 2, cy = 112, rx = 84, ry = 90;
  // handle
  const hc = gripCanvas(sk); x.save(); x.beginPath(); if (x.roundRect) x.roundRect(cx - 19, cy + ry - 22, 38, 112, [6, 6, 16, 16]); else x.rect(cx - 19, cy + ry - 22, 38, 112); x.clip(); x.drawImage(hc, 0, 0, 128, 256, cx - 22, cy + ry - 30, 44, 124); const hg = x.createLinearGradient(cx - 19, 0, cx + 19, 0); hg.addColorStop(0, 'rgba(0,0,0,.35)'); hg.addColorStop(.4, 'rgba(255,255,255,.18)'); hg.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = hg; x.fillRect(cx - 19, cy + ry - 22, 38, 112); x.restore();
  x.fillStyle = sk.lab || RAR[sk.r || 0].col; if (x.roundRect) { x.beginPath(); x.roundRect(cx - 8, cy + ry + 36, 16, 22, 4); x.fill(); } x.fillStyle = sk.r >= 2 ? '#1a1030' : '#fff'; x.font = '900 14px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Y', cx, cy + ry + 48);
  // blade thickness + face
  x.fillStyle = '#1a1a1e'; x.beginPath(); x.ellipse(cx + 3, cy + 5, rx, ry, 0, 0, TAU); x.fill();
  x.save(); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); x.clip(); x.drawImage(f.c, cx - rx * 1.07, cy - ry * 1.05, rx * 2.14, ry * 2.1);
  if (sk.glow) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = .55; x.drawImage(f.e, cx - rx * 1.07, cy - ry * 1.05, rx * 2.14, ry * 2.1); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  if (sk.holo) { const hg2 = x.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry); ['#ff9af0', '#9ae8ff', '#c8ff9a', '#ffe89a', '#c89aff'].forEach((col, i) => hg2.addColorStop(i / 4, col)); x.globalAlpha = .35; x.fillStyle = hg2; x.fillRect(cx - rx, cy - ry, rx * 2, ry * 2); x.globalAlpha = 1; }
  if (sk.metal) { x.globalAlpha = .4; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(cx - rx, cy - 10); x.lineTo(cx + 20, cy - ry); x.lineTo(cx + 50, cy - ry); x.lineTo(cx - rx, cy + 30); x.fill(); x.globalAlpha = 1; }
  const gl = x.createRadialGradient(cx - 30, cy - 40, 4, cx - 30, cy - 40, 120); gl.addColorStop(0, 'rgba(255,255,255,.32)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.fillRect(0, 0, W, H); x.restore();
  // edge
  x.save(); x.lineWidth = 7; if (sk.edgeGlow) { x.shadowColor = sk.edgeGlow; x.shadowBlur = 18; x.strokeStyle = sk.edgeGlow; } else x.strokeStyle = sk.edge || '#1c1c22'; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); x.stroke(); if (sk.edgeGlow) { x.shadowBlur = 0; x.lineWidth = 2.5; x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke(); } x.restore();
  return ARTC[sk.id] = c.toDataURL('image/png'); }
// collection save
if (!S.pk) S.pk = { own: { classic: 1 }, eq: 'classic', packs: 1, gold: 0, pity: 0, n: 0 }; if (!S.pk.own) S.pk.own = { classic: 1 };
const curSkin = () => SK[S.pk.eq] || SK.classic;
let pp = mkPaddle(curSkin()); scene.add(pp); const PP = { x: 0, y: 1.0, tx: 0, ty: 1.0, swing: 0, vx: 0, vy: 0 };
let ap = mkPaddle(OPP_SKIN); scene.add(ap);
function swapPad(old, sk) { const n = mkPaddle(sk); n.position.copy(old.position); n.quaternion.copy(old.quaternion); n.scale.copy(old.scale); n.visible = old.visible; scene.remove(old); scene.add(n); old.traverse(o => { if (o.geometry) o.geometry.dispose(); }); return n; }
function equipSkin(id) { if (!SK[id] || !S.pk.own[id]) return; S.pk.eq = id; S.save(); pp = swapPad(pp, SK[id]); }
function setOppSkin(sk) { if (ap.userData.sk === sk) return; ap = swapPad(ap, sk); }
function padAnim(t) { for (const g of [pp, ap]) { const sk = g.userData.sk; if (sk && sk.anim) sk.anim(g, t); } }

/* ================= OPPONENT ================= */
const OP = { g: new THREE.Group(), x: 0, tx: 0, M: null, plan: null, swingT: -1, hand: V3(-.35, 1.0, AZ - .1), pad: V3(), react: 0, load: null, step: 0 };
scene.add(OP.g); OP.g.position.set(0, 0, -2.05);
let OPTOK = 0;
function loadOpp(file) { if (OP.load === file && (OP.M || OP.pending)) return; OP.load = file; const tok = ++OPTOK; OP.pending = true; if (OP.M) { OP.g.remove(OP.M.holder); OP.M = null; }
  loadMix('lib/chars/' + file + '.glb').then(src => { if (tok !== OPTOK) return; OP.pending = false; if (!src) return; for (const c of [...OP.g.children]) OP.g.remove(c); const Mx = new MixRig(src, 1.74); Mx.pre = pongPre; Mx.holder.traverse(o => { if (o.isMesh) o.castShadow = true; }); OP.g.add(Mx.holder); OP.M = Mx; }); }
const _v1 = V3(), _v2 = V3(), _q = new THREE.Quaternion();
function posePlayerRig(dt, t) { const Mx = OP.M; if (!Mx) return; OP.cele = Math.max(0, (OP.cele || 0) - dt); OP.sad = Math.max(0, (OP.sad || 0) - dt); const sw = OP.swingT >= 0 ? OP.swingT / .32 : -1; const fore = OP.fore !== false;
  const tw = sw >= 0 ? (fore ? lerp(-.55, .45, ease(sw)) : lerp(.45, -.4, ease(sw))) : (OP.plan && OP.plan.ok ? (OP.plan.side < 0 ? -.3 : .3) : 0); OP.tw = lerp(OP.tw || 0, tw, Math.min(1, dt * 14));
  const bounce = OP.cele > 0 ? Math.max(0, Math.sin(OP.cele * 9)) * .1 : (state === 'play' || state === 'serve') ? Math.abs(Math.sin(t * 5)) * .02 : 0; const crouch = (OP.sad > 0 ? .05 : .13 + (sw >= 0 ? .04 : 0)) - bounce; const d = V3(0, -crouch, 0); Mx.hips(d); const stp = Math.sin(OP.step * 9) * Math.min(1, Math.abs(OP.x - OP.tx) * 3) * .08;
  for (const [sd, sx, ph] of [['Left', 1, 0], ['Right', -1, Math.PI]]) { const hip = Mx.restP[sd + 'UpLeg'].clone().add(d); Mx.legIK(sd, hip, V3(sx * .26 + Math.sin(OP.step * 9 + ph) * stp, Mx.ankleH + Math.max(0, Math.sin(OP.step * 9 + ph)) * stp * .6, .02), V3(0, .1, 1).normalize()); }
  const fw = OP.sad > 0 ? .55 : .34; Mx.aim('Spine', 'Spine1', V3(Math.sin(OP.tw) * .25, 1, fw).normalize()); Mx.aim('Spine1', 'Spine2', V3(Math.sin(OP.tw) * .5, 1, Math.cos(OP.tw) * .22).normalize());
  // right arm: IK toward paddle handle (character space)
  OP.g.updateMatrixWorld(); Mx.holder.updateMatrixWorld(); const inv = new THREE.Matrix4().copy(Mx.holder.matrixWorld).invert(); const handW = ap.localToWorld(V3(0, -.13, 0)); const hc = handW.clone().applyMatrix4(inv);
  const sh = Mx.restP.RightArm.clone().add(d.clone().multiplyScalar(.9)); const reach = sh.distanceTo(Mx.restP.RightForeArm) + Mx.restP.RightForeArm.distanceTo(Mx.restP.RightHand); const dv = hc.clone().sub(sh); if (dv.length() > reach * .98) hc.copy(sh).addScaledVector(dv.normalize(), reach * .98);
  Mx.limbIK('RightArm', 'RightForeArm', 'RightHand', sh, hc, V3(-.6, -.6, -.4).normalize());
  if (OP.cele > 0) { Mx.aim('LeftArm', 'LeftForeArm', V3(.35, .9, .2).normalize()); Mx.aim('LeftForeArm', 'LeftHand', V3(.05, 1, .1).normalize()); } else if (OP.sad > 0) { Mx.aim('LeftArm', 'LeftForeArm', V3(.2, -1, 0).normalize()); Mx.aim('LeftForeArm', 'LeftHand', V3(.1, -1, .1).normalize()); } else { Mx.aim('LeftArm', 'LeftForeArm', V3(.55 - OP.tw * .4, -.5, .55).normalize()); Mx.aim('LeftForeArm', 'LeftHand', V3(-.1, .15, 1).normalize()); }
  // head looks at the ball
  const bc = B.p.clone().applyMatrix4(inv); const hp = Mx.restP.Head.clone().add(d); const ld = bc.sub(hp).normalize(); ld.y = clamp(ld.y, -.6, .4); Mx.aim('Neck', 'Head', OP.sad > 0 ? V3(0, .6, .8).normalize() : V3(ld.x * .4, 1, .25).normalize()); Mx.apply(); gripPaddle(Mx); }
// the paddle sits in the opponent's hand: fingers curl round the handle, the blade follows the forearm
const GQ = new THREE.Quaternion(), GM = new THREE.Matrix4(), GX = V3(), GY = V3(), GZ = V3(), GA = V3(), GB = V3(), GC = V3();
function gripPaddle(Mx) { const H = Mx.B.RightHand, MD = Mx.B.RightHandMiddle1, FA = Mx.B.RightForeArm; if (!H || !MD || !FA) return;
  const cu = window.__curl || [1.15, 1.25, 1.1], ax = window.__cax || 'x', sg = window.__csg || 1;
  for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i <= 3; i++) { const b = Mx.B['RightHand' + f + i]; if (!b) continue; const q = new THREE.Quaternion().setFromAxisAngle(ax === 'x' ? V3(1, 0, 0) : ax === 'y' ? V3(0, 1, 0) : V3(0, 0, 1), sg * cu[i - 1] * (f === 'Index' ? .85 : 1)); b.quaternion.multiply(q); }
  for (let i = 1; i <= 3; i++) { const b = Mx.B['RightHandThumb' + i]; if (!b) continue; const t = window.__tcurl || [.0, .5, .5]; const q = new THREE.Quaternion().setFromAxisAngle(window.__tax ? V3(...window.__tax) : V3(0, 0, 1), t[i - 1]); b.quaternion.multiply(q); }
  Mx.holder.updateMatrixWorld(true); FA.getWorldPosition(GA); H.getWorldPosition(GB); MD.getWorldPosition(GC);
  const palm = GB.clone().lerp(GC, .55); GY.subVectors(GB, GA).normalize(); // blade continues along the forearm
  const gw = window.__gw || [.45, 1, -.3]; GY.multiplyScalar(gw[0]); GY.y += gw[1]; GY.x += gw[2]; GY.normalize(); // wrist cocked: blade stands up above the hand, face to the net
  GZ.set(0, 0, 1).addScaledVector(GY, -GY.z).normalize(); if (GZ.lengthSq() < 1e-4) GZ.set(1, 0, 0); GX.crossVectors(GY, GZ).normalize(); GZ.crossVectors(GX, GY).normalize();
  GM.makeBasis(GX, GY, GZ); GQ.setFromRotationMatrix(GM); ap.quaternion.copy(GQ); ap.position.copy(palm).addScaledVector(GY, .115); }


/* ================= MATCH STATE ================= */
let state = 'title', M = null, CH = null, slow = 1, shake = 0, msgT = 0;
function newMatch(o) { M = Object.assign({ sc: [0, 0], to: 11, server: Math.random() < .5 ? 0 : 1, serves: 0, rally: 0, lv: LV[S.lvl], names: [myName(), 'Leo'], flag: '🇧🇷', over: false, points: 0, longest: 0 }, o); }
function setHUD() { $('sb').hidden = false; $('nm0').textContent = M.names[0]; $('nm1').textContent = M.flag + ' ' + M.names[1]; $('sc0').textContent = M.sc[0]; $('sc1').textContent = M.sc[1]; $('sv0').classList.toggle('on', M.server === 0); $('sv1').classList.toggle('on', M.server === 1); $('gm').textContent = M.label || ''; drawScreen(); }
function popTxt(t, col) { const el = document.createElement('div'); el.textContent = t; el.style.cssText = `position:fixed;z-index:7;left:50%;top:58%;transform:translateX(-50%);font-weight:900;font-size:22px;color:${col};text-shadow:0 2px 6px #000;pointer-events:none;transition:all .6s ease-out;opacity:1`; document.body.appendChild(el); requestAnimationFrame(() => { el.style.top = '52%'; el.style.opacity = '0'; }); setTimeout(() => el.remove(), 700); }
function big(txt, sub, blue) { const d = document.createElement('div'); if (blue) d.className = 'b'; d.innerHTML = txt + (sub ? `<small>${sub}</small>` : ''); $('big').innerHTML = ''; $('big').appendChild(d); }
function hint(txt) { $('hint').hidden = !txt; if (txt) $('hintT').textContent = txt; }

/* ================= INPUT ================= */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); const PT = { on: false, x: 0, y: 0, hist: [], id: null, down: 0 };
function toPlane(cx, cy, z) { ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); const o = ray.ray.origin, d = ray.ray.direction; const t = (z - o.z) / d.z; return o.clone().addScaledVector(d, t); }
function swipe(ms = 110) { const h = PT.hist, now = performance.now(); let a = null; for (let i = h.length - 1; i >= 0; i--) { if (now - h[i].t > ms) { a = h[i]; break; } } if (!a) a = h[0]; const b = h[h.length - 1]; if (!a || !b || b.t - a.t < 8) return { vx: 0, vy: 0 }; const dt = (b.t - a.t) / 1000, sc = innerHeight; return { vx: (b.x - a.x) / dt / sc, vy: -(b.y - a.y) / dt / sc }; }
const stage = $('stage');
stage.addEventListener('pointerdown', e => { A.ac(); if (state !== 'play' && state !== 'serve' && state !== 'chal' && state !== 'point') return; PT.on = true; PT.id = e.pointerId; PT.down = performance.now(); PT.sy = e.clientY; PT.sx = e.clientX; try { stage.setPointerCapture(e.pointerId); } catch (er) { } mv(e); });
const mv = e => { if (!PT.on || e.pointerId !== PT.id) return; PT.x = e.clientX; PT.y = e.clientY; PT.hist.push({ t: performance.now(), x: e.clientX, y: e.clientY }); if (PT.hist.length > 24) PT.hist.shift(); { const q = swipe(90); if (Math.hypot(q.vx, q.vy) > Math.hypot(SWG.vx, SWG.vy) || performance.now() - SWG.t > 260) { SWG.vx = q.vx; SWG.vy = q.vy; SWG.t = performance.now(); } } const off = Math.min(80, innerHeight * .09); const p = toPlane(e.clientX, e.clientY - off, PZ); PP.tx = clamp(p.x, -1.25, 1.25); PP.ty = clamp(p.y, TY + .05, 1.28);
  if (state === 'serve' && M && M.server === 0 && !B.serve) { const s = swipe(); const dy = PT.sy - e.clientY; if (s.vy > .45 || dy > Math.max(35, innerHeight * .05)) playerServe({ vx: s.vx, vy: Math.max(s.vy, .9) }); } };
stage.addEventListener('pointermove', mv);
const upH = e => { if (e.pointerId !== PT.id) return; if (state === 'serve' && M && M.server === 0 && !B.serve && performance.now() - PT.down < 300 && Math.hypot(e.clientX - PT.sx, e.clientY - PT.sy) < 20) playerServe({ vx: 0, vy: 1.2 }); PT.on = false; PT.hist.length = 0; }; stage.addEventListener('pointerup', upH); stage.addEventListener('pointercancel', upH);
addEventListener('keydown', e => { if (e.code === 'Escape') pause(); });

/* ================= SHOTS ================= */
function sfxHit(pw) { A.noise(.035, 'bandpass', 2400 + pw * 1400, 1.4, .3 + pw * .25); A.tone(1500 + pw * 500, .04, 'sine', .14, 0, 900); }
function sfxBounce(net) { if (net) { A.noise(.08, 'lowpass', 500, 1, .22); return; } A.tone(2100, .025, 'sine', .14, 0, 1500); A.noise(.02, 'highpass', 3500, 1, .1); }
function crowdCheer(k = 1) { crowd.cheer = Math.min(2.5, crowd.cheer + k); A.noise(.9 + k * .5, 'bandpass', 900, .6, .06 + k * .04, 0, 1400); }
function hitBall(who, v, w, kind) { if (CH && who === 'p' && state === 'chal') startReplay(); B.kind = kind; B.v.copy(v); B.w.copy(w); B.last = who; B.bP = 0; B.bA = 0; B.net = false; B.tHit = 0; if (!B.serve) { M && M.rally++; } const pw = clamp(v.length() / 16, 0, 1); sfxHit(pw);
  if (kind === 'smash') { shake = .18; GL.burst(B.p, 14, [[3, 2.2, 1], [3, 1.4, .4]], 2.2, .05, .35, 0); if (who === 'p') { slowMo(.35, .45); } }
  if (M && M.rally >= 8 && Math.random() < .5) A.noise(.6, 'bandpass', 600, .8, .035, 0, 900); if (M && M.rally >= 6 && M.rally % 4 === 2) { $('rally').hidden = false; $('rally').textContent = '🔥 ' + T('ראלי ', 'RALLY ') + M.rally; } }
function slowMo(f, d) { slow = f; setTimeout(() => slow = 1, d * 1000); }
// ---- player stroke: the swipe decides everything ----
// direction of the swipe = where on the table the ball goes (precise), swipe speed = power,
// slow swipe = high lob, fast swipe = low hard drive, fast swipe on a high ball = smash downward, swipe down = chop
const SWG = { vx: 0, vy: 0, t: -1e9 };
function strokeNow() { const s = swipe(130), now = performance.now(); const sp = Math.hypot(s.vx, s.vy), sp2 = Math.hypot(SWG.vx, SWG.vy); return (now - SWG.t < 260 && sp2 > sp) ? { vx: SWG.vx, vy: SWG.vy } : s; }
const AIM = (() => { const g = new THREE.Mesh(new THREE.RingGeometry(.05, .075, 32), new THREE.MeshBasicMaterial({ color: '#ffe24a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); g.rotation.x = -Math.PI / 2; g.renderOrder = 4; scene.add(g); return { g, t: 0 }; })();
function showAim(p) { AIM.g.position.set(p.x, TY + .004, p.z); AIM.t = .9; }
let HITQ = .5;
function playerShot() { const s = strokeNow(); const perfect = HITQ < .38, edge = HITQ > .8; const sp = Math.hypot(s.vx, s.vy); const hi = B.p.y > TY + .32; let kind, p, tx, tz, Tf, top, side;
  if (sp < .38) { kind = 'block'; p = .35; tx = clamp(PP.x * .6, -.6, .6); tz = -.95; Tf = .6; top = -25; side = 0; }
  else if (s.vy < -.3 && Math.abs(s.vy) > Math.abs(s.vx) * .7) { kind = 'chop'; p = clamp((sp - .3) / 2.4, .15, 1); const ang = Math.atan2(s.vx, -s.vy); tz = -(.45 + p * .5); tx = clamp(B.p.x + Math.tan(clamp(ang, -1.1, 1.1)) * (B.p.z - tz) * .55, -.72, .72); Tf = lerp(.9, .6, p); top = 90 + p * 60; side = clamp(s.vx * 20, -50, 50); }
  else { p = clamp((sp - .38) / 2.7, 0, 1); const ang = Math.atan2(s.vx, Math.max(.2, s.vy)); tz = -(.48 + p * .78); tx = clamp(B.p.x + Math.tan(clamp(ang, -1.15, 1.15)) * (B.p.z - tz) * .55, -.73, .73);
    if (p > .5 && hi) { kind = 'smash'; Tf = .22; top = -120; tz = -(.75 + p * .45); } else if (p < .22) { kind = 'lob'; Tf = lerp(1.0, .85, p / .22); top = -15; } else { kind = p > .7 ? 'power' : 'drive'; Tf = lerp(.6, .24, Math.pow((p - .22) / .78, .85)); top = -(40 + 130 * p); }
    side = clamp(s.vx * 22, -55, 55); }
  if (CH && CH.def.smash && kind !== 'smash' && kind !== 'power') tz = Math.max(tz, -.9);
  if (p > .94) { tz -= (p - .94) * 6 * Math.random(); } // over-hit can sail long
  if (edge && kind !== 'block') { tx += rnd(-.12, .12); tz += rnd(-.1, .15); Tf *= 1.12; } if (perfect && kind !== 'lob' && kind !== 'block') Tf *= .88;
  const tgt = V3(tx, 0, tz); const w0 = spinFor(V3(tx - B.p.x, 0, tz - B.p.z), top, side); const v = solveShot(B.p, tgt, Tf, w0); const L = landing(B.p, v, w0); if (L.land && L.land.y > 0) showAim(L.land);
  hitBall('p', v, w0, kind); PP.swing = 1; PP.fx = clamp(tx - PP.x, -.6, .6); { const L = Math.hypot(s.vx, s.vy) || 1; PP.sd = sp < .38 ? { x: 0, y: .25, p: .3 } : { x: s.vx / L, y: s.vy / L, p: clamp(sp / 2.2, .4, 1.2) }; } if (kind === 'power' || kind === 'smash') setTimeout(() => popTxt(Math.round(v.length() * 3.6 * 1.6) + ' km/h', '#ffe24a'), 220); if (perfect && p > .3) { popTxt(T('מושלם!', 'PERFECT!'), '#7aff7a'); A.tone(2200, .05, 'sine', .08); } else if (edge && p > .2) popTxt(T('בקצה', 'Edge'), '#ffb84a'); buzz(kind === 'smash' ? 45 : 12 + p * 20);
  const k = kind === 'smash' ? 1 : kind === 'power' ? .7 : kind === 'lob' ? .15 : .35 + p * .3; shake = Math.max(shake, .02 + k * .07); if (k > .5 && kind !== 'smash') { slow = .08; setTimeout(() => slow = 1, 70); }
  GL.burst(B.p, 6 + Math.round(k * 16), [[3, 2.6, 1.6], [2.6, 1.8, .8]], .8 + k * 2, .03 + k * .03, .25, 0);
  if (kind === 'smash') big('SMASH!', '', false); else if (kind === 'lob') A.noise(.25, 'bandpass', 900, 1, .05, 0, 1600); else if (kind === 'power') A.noise(.18, 'bandpass', 1400, .8, .08, 0, 600);
  return kind; }
// ---- opponent: varied, readable shot types ----
function aiShot() { const lv = M.lv; const hi = B.p.y > TY + .34; const smart = Math.random() < lv.smart; const away = PP.x > 0 ? -1 : 1;
  const fx = B.svFx; B.svFx = null; const errK = fx ? fx.err : 1; const popK = lv.pop + (fx ? fx.pop : 0) + (B.kind === 'power' ? .08 : 0);
  const r = Math.random(); let kind; if (!hi && Math.random() < popK) kind = 'float'; else if (hi && Math.random() < .35 + lv.smart * .5) kind = 'smash'; else if (r < .12 + lv.spin * .12) kind = 'push'; else if (r < .3 + lv.spin * .15) kind = 'loop'; else if (r < .36) kind = 'lob'; else kind = 'drive';
  const pw = rnd(lv.pw[0], lv.pw[1]); let tx = smart ? away * rnd(.25, .68) : rnd(-.6, .6), tz, Tf, top, side = rnd(-1, 1) * 45 * lv.spin;
  if (kind === 'float') { tz = rnd(.45, .8); Tf = rnd(1.0, 1.12); top = -5; tx = rnd(-.35, .35); } else if (kind === 'smash') { tz = rnd(.75, 1.15); Tf = lerp(.42, .3, pw); top = -120; } else if (kind === 'push') { tz = rnd(.3, .55); Tf = rnd(.85, 1.0); top = 100; } else if (kind === 'loop') { tz = rnd(.85, 1.2); Tf = lerp(1.0, .75, pw); top = -170 * (.5 + lv.spin * .5); } else if (kind === 'lob') { tz = rnd(.9, 1.2); Tf = rnd(.95, 1.05); top = -20; } else { tz = rnd(.6, 1.2); Tf = lerp(.95, .45, pw); top = -(40 + pw * 100) * (.5 + lv.spin * .5); }
  const e = lv.err * (1 + pw * .8) * (kind === 'float' ? .3 : errK); tx += rnd(-e, e); tz += rnd(-e, e) * 1.2; if (Math.random() < lv.err * .45) { if (Math.random() < .5) tz += rnd(.2, .45); else tx += Math.sign(tx || 1) * rnd(.15, .35); }
  const w0 = spinFor(V3(tx - B.p.x, 0, tz - B.p.z), top, side); let v = solveShot(B.p, V3(tx, 0, tz), Tf, w0); if (Math.random() < lv.err * .3) v.y -= rnd(.5, 1.0); hitBall('a', v, w0, kind); OP.swingT = 0; OP.fore = B.p.x <= OP.g.position.x; if (kind === 'smash') shake = Math.max(shake, .05);
  if (kind === 'float' && !CH) { hint(T('💥 כדור גבוה! החליקו מהר למעלה = סמאש', '💥 High ball! Swipe up fast = SMASH')); setTimeout(() => { if (state === 'play') hint(''); }, 1500); } }
// serves
function serveSolve(p0, side, tx, tz2, top, sideS = 0) { let best = null; for (let t1 = .1; t1 <= .37; t1 += .03) for (let z1f = .35; z1f <= .96; z1f += .061) { const z1 = side * z1f * HL; const x1 = lerp(p0.x, tx, (z1 - p0.z) / (tz2 - p0.z)); const v = V3((x1 - p0.x) / t1, (TY + R - p0.y) / t1 + .5 * G * t1, (z1 - p0.z) / t1); const w = spinFor(v, top, sideS); let nb = 0, l2 = null, ok = true;
    simulate(p0, v, w, 2.2, (k, s) => { if (k === 'net') { ok = false; return true; } if (k === 'table') { nb++; if (nb === 1 && s !== (side > 0 ? 'p' : 'a')) { ok = false; return true; } if (nb === 2) { l2 = B.p.clone(); return true; } } if (k === 'floor') { ok = false; return true; } });
    if (!ok || !l2 || Math.sign(l2.z) === side) continue; const err = Math.hypot(l2.x - tx, l2.z - tz2); if (!best || err < best.err) best = { err, v, w }; } return best; }
function anyServe(p0, side, tx, tz, top, sideS = 0) { for (const [x, z, sp] of [[tx, tz, top], [tx * .5, tz, top * .5], [0, side * -.9, -30]]) { for (const h of [0, .08, .16, .26]) { const q = p0.clone(); q.y += h; const r = serveSolve(q, side, x, z, sp, sideS); if (r) { p0.y = q.y; return r; } } } const v = V3(0, 1.6, side * -4.2); return { v, w: V3(), err: 9 }; }
// serve types: each one troubles the opponent in a different way
const SV = [{ k: 'fast', e: '🚀', n: T('מהירה', 'Fast') }, { k: 'short', e: '🪶', n: T('קצרה', 'Short') }, { k: 'curve', e: '🌀', n: T('סיבוב צד', 'Sidespin') }, { k: 'kick', e: '💫', n: T('טופספין', 'Topspin') }];
function playerServe(s) { if (B.serve || state !== 'serve') return; B.serve = true; const pw = clamp(Math.hypot(s.vx, s.vy) / 2.4, .15, 1); const ang = Math.atan2(s.vx, Math.max(.2, s.vy)); const ty = S.sv || 'fast';
  let tz = -(.55 + pw * .65), top = -40 - pw * 50, sd = 0, fx = { react: 0, err: 1.2, pop: 0 };
  if (ty === 'fast') { tz = -(1.0 + pw * .2); top = -60 - pw * 40; fx = { react: .1, err: 1.35, pop: .04 }; }
  else if (ty === 'short') { tz = -(.32 + pw * .18); top = 95; fx = { react: .03, err: 1.25, pop: .22 }; }
  else if (ty === 'curve') { tz = -(.7 + pw * .4); top = -20; sd = (ang >= 0 ? 1 : -1) * 170; fx = { react: .08, err: 2.4, pop: .12 }; B.curveT = 1.6; }
  else if (ty === 'kick') { tz = -(.85 + pw * .3); top = -110; fx = { react: .12, err: 1.5, pop: .06 }; }
  const tx = clamp(PP.x + Math.tan(clamp(ang, -1, 1)) * (PZ - tz) * .5, -.62, .62); B.p.set(clamp(PP.x, -.7, .7), TY + .3, PZ - .2); const sol = anyServe(B.p, 1, tx, tz, top, sd);
  { const L = Math.hypot(s.vx, s.vy) || 1; PP.sd = { x: s.vx / L, y: s.vy / L, p: .8 }; } B.svFx = M && !CH ? fx : null; svPick(false); hint(''); B.live = true; B.held = null; hitBall('p', sol.v, sol.w, 'serve'); PP.swing = 1; state = 'play'; M.rally = 0; }
const svEl = document.createElement('div'); svEl.id = 'svPick'; svEl.hidden = true; document.body.appendChild(svEl);
function svPick(on) { svEl.hidden = !on; if (!on) return; svEl.innerHTML = SV.map(v => `<button data-k="${v.k}" class="${(S.sv || 'fast') === v.k ? 'on' : ''}"><b>${v.e}</b>${v.n}</button>`).join(''); }
svEl.addEventListener('pointerdown', e => e.stopPropagation()); svEl.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; S.sv = b.dataset.k; S.save(); A.tone(900, .05, 'triangle', .05); svPick(true); };
function aiServe() { B.serve = true; const lv = M.lv; const tx = rnd(-.55, .55), tz = rnd(.6, 1.15); B.p.set(clamp(OP.g.position.x - .3, -.7, .7), TY + .3, -(HL + .2)); const sol = anyServe(B.p, -1, tx, tz, -30 - lv.spin * 60);
  B.live = true; B.held = null; hitBall('a', sol.v, sol.w, 'serve'); OP.swingT = 0; state = 'play'; M.rally = 0; }

/* ================= RULES ================= */
function onEvent(k, side) { if (!B.live) return; if (k === 'table') { sfxBounce(); FX.emit(B.p.clone(), V3(0, .3, 0), [1, 1, 1], .05, .2, 0, .5);
    if (CH && B.last === 'p' && side === 'a' && !B.chk) { B.chk = 1; chalLand(B.p); }
    if (B.serve) { // serve: first bounce must be on server's side, then the other side
      const sv = B.last === 'p' ? 'p' : 'a'; if (!B.firstB) { B.firstB = side; if (side !== sv) return fault(sv, T('הגשה לא חוקית', 'Bad serve')); return; } if (side === sv) return fault(sv, T('הגשה לא חוקית', 'Bad serve')); B.serve = false; B.firstB = null; }
    const recv = B.last === 'p' ? 'a' : 'p'; if (side === B.last) return fault(B.last, T('נגע בצד שלך', 'Own side!')); if (side === recv) { if (recv === 'p') { B.bP++; if (B.bP >= 2) return win('a', T('קפיצה כפולה', 'Double bounce')); } else { B.bA++; if (B.bA >= 2) return win('p', T('קפיצה כפולה', 'Double bounce')); } } }
  else if (k === 'net') { sfxBounce(true); B.net = true; }
  else if (k === 'floor') { const recv = B.last === 'p' ? 'a' : 'p'; const bounced = recv === 'p' ? B.bP : B.bA; if (bounced >= 1 && !B.serve) return win(B.last, recv === 'p' ? T('לא החזרת', 'Missed!') : T('נקודה!', 'Winner!')); return fault(B.last, B.net ? T('ברשת', 'Net!') : T('בחוץ', 'Out!')); } }
function fault(who, why) { win(who === 'p' ? 'a' : 'p', why); }
function win(who, why) { if (!B.live) return; (window.__why = window.__why || []).push([who, why, B.last, B.bP, B.bA, OP.plan ? OP.plan.ok : null]); B.live = false; B.serve = false; B.firstB = null; if (CH) { chalBallDone(); return; } const i = who === 'p' ? 0 : 1; { const pk = L => L[Math.floor(Math.random() * L.length)]; OP.gk = i === 1 ? pk(['cheer', 'g_happy', 'g_cocky', 'cheer']) : pk(['g_annoyed', 'g_angry', 'g_no', 'g_sigh']); OP.g0 = OP.cheerT = i === 1 ? 1.7 : 1.6; } M.sc[i]++; M.points++; M.longest = Math.max(M.longest, M.rally); $('rally').hidden = true;
  if (i === 0) { OP.sad = 1.4; big(T('נקודה!', 'POINT!'), why, false); crowdCheer(M.rally > 6 ? 2 : 1); A.tone(880, .12, 'triangle', .06); A.tone(1320, .18, 'triangle', .06, .1); } else { OP.cele = 1.3; big(T('נקודה ליריב', 'Their point'), why, true); A.tone(330, .2, 'triangle', .05); crowdCheer(.6); }
  setHUD(); state = 'point'; msgT = 1.7; const [a, b] = M.sc; const to = M.to; if ((a >= to || b >= to) && Math.abs(a - b) >= 2) { M.over = true; msgT = 2.2; return; }
  M.serves++; const per = (a >= to - 1 && b >= to - 1) ? 1 : 2; if (M.serves >= per) { M.serves = 0; M.server = 1 - M.server; } }
function nextPoint() { if (M.over) return endMatch(); setHUD(); { const [a, b] = M.sc, to = M.to; let tag = ''; if (a >= to - 1 && b >= to - 1 && a === b) tag = T('שוויון!', 'DEUCE!'); else if ((a >= to - 1 || b >= to - 1) && a !== b) tag = a > b ? T('נקודת ניצחון שלך! 🔥', 'YOUR MATCH POINT! 🔥') : T('נקודת ניצחון ליריב 😬', 'MATCH POINT – THEM 😬'); if (tag) { const sb = $('sub'); sb.hidden = false; sb.textContent = tag; clearTimeout(nextPoint.t); nextPoint.t = setTimeout(() => sb.hidden = true, 2200); A.tone(660, .15, 'triangle', .05); A.tone(880, .2, 'triangle', .05, .15); } } B.live = false; B.v.set(0, 0, 0); B.w.set(0, 0, 0); state = 'serve'; if (M.server === 0) { B.held = 'p'; svPick(true); hint(isTouch ? T('בחרו הגשה והחליקו למעלה ☝️', 'Pick a serve, then swipe up ☝️') : T('בחרו הגשה וגררו למעלה', 'Pick a serve, then drag up')); } else { B.held = 'a'; svPick(false); hint(''); OP.serveT = .9 + rnd(0, .5); } }

/* ================= CHALLENGES ================= */
const TGT = []; { const tm = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .85, depthWrite: false, toneMapped: false }); for (let i = 0; i < 3; i++) { const g = new THREE.Group(); const r1 = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 48), tm('#ffffff')); const r2 = new THREE.Mesh(new THREE.RingGeometry(.42, .62, 40), tm('#ff5a2a')); const r3 = new THREE.Mesh(new THREE.CircleGeometry(.2, 32), tm('#ffe24a')); g.add(r1, r2, r3); g.rotation.x = -Math.PI / 2; g.position.y = TY + .003; g.visible = false; scene.add(g); TGT.push(g); } }
const machine = (() => { const g = new THREE.Group(); const b = new THREE.Mesh(new RoundedBoxGeometry(.36, .3, .3, 3, .05), std('#ff5a2a', { roughness: .35, metalness: .3 })); b.position.y = .15; g.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .2, 16), std('#222', { metalness: .6 })); n.rotation.x = Math.PI / 2; n.position.set(0, .2, .2); g.add(n); const hop = new THREE.Mesh(new THREE.CylinderGeometry(.16, .1, .2, 18, 1, true), new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', transmission: .6, roughness: .1, transparent: true, opacity: .6 })); hop.position.y = .4; g.add(hop); const st = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .5, 8), std('#333')); st.position.y = -.25; g.add(st); g.position.set(0, TY + .55, -(HL + .25)); g.visible = false; scene.add(shadowAll(g)); return g; })();
function startChal(i) { const def = CHALS[i]; CH = { i, def, n: 0, hits: 0, score: 0, t: 0, feedT: 1.2, w: null, wk: '', wn: 0, streak: 0, best: 0 }; M = null; TGT.forEach(g => g.visible = false); machine.visible = true; OP.g.visible = false; ap.visible = false; $('sb').hidden = true; chalHUD(); state = 'chal'; B.live = false; ball.visible = false; }
const TCOL = ['#ff5a2a', '#ffe24a']; function setWave() { const def = CH.def; let k; do k = def.pool[Math.floor(Math.random() * def.pool.length)]; while (k === CH.wk && def.pool.length > 1); CH.wk = k; const w = CH.w = WAVES[k]; CH.wn++; CH.wt = 0;
  TGT.forEach((g, j) => { const tg = w.tg[j]; g.visible = !!tg; if (tg) { const r = tg[2] * def.sc; g.position.x = w.gold && !w.tg[1] ? rnd(-.45, .45) : tg[0]; g.position.z = tg[1]; g.scale.setScalar(r); g.userData.tg = [g.position.x, tg[1], r]; g.userData.r0 = r; g.children[1].material.color.set(w.col || TCOL[0]); g.children[2].material.color.set(w.gold ? '#ffffff' : TCOL[1]); } });
  big(`${w.e} ${w.n}`, T(`אתגר ${CH.wn} מתוך ${BALLS / 2}`, `Challenge ${CH.wn} of ${BALLS / 2}`), !!w.dbl); A.tone(784, .1, 'triangle', .07); A.tone(1047, .1, 'triangle', .07, .09); A.tone(1568, .18, 'triangle', .07, .18); crowdCheer(.4); chalHUD(); }
function chalHUD() { const s = $('sub'); s.hidden = false; const w = CH.w; const m = comboM(); s.innerHTML = `${w ? w.e + ' ' + w.n : CH.def.e + ' ' + CH.def.n} · 🎯 <b>${CH.score}</b> · ⚪ ${Math.min(BALLS, CH.n)}/${BALLS}${m > 1 ? ` · <b style="color:#ff8a1a">🔥 x${m}</b>` : ''}`; }
function comboM() { return CH.streak >= 6 ? 3 : CH.streak >= 3 ? 2 : 1; }
function chalFeed() { const d = CH.w || CH.def; CH.got = 0; CH.wt = 0; TGT.forEach(g => { if (g.visible && g.userData.r0) { g.scale.setScalar(g.userData.r0); g.userData.tg[2] = g.userData.r0; } }); ball.visible = true; B.serve = false; B.firstB = null; B.chk = 0; B.p.copy(machine.position).add(V3(0, -.05, .25)); const tx = d.feed === 'easy' ? rnd(-.15, .15) : rnd(-.45, .45), tz = d.feed === 'easy' ? rnd(.75, .95) : rnd(.6, 1.15); const T0 = d.feed === 'easy' ? .95 : d.feed === 'fast' ? .52 : .75; const top = d.feed === 'chop' ? 110 : -40;
  const w0 = spinFor(V3(tx, 0, tz - B.p.z), top, 0); const v = solveShot(B.p.clone(), V3(tx, 0, tz), T0, w0); B.live = true; hitBall('a', v, w0, 'feed'); B.bA = 0; CH.n++; CH.feedT = 99; chalHUD(); A.noise(.12, 'lowpass', 700, 1, .15); }
/* ---- challenge replay cam: after your shot the camera flies to the landing zone in slow motion, then IN / OUT ---- */
const RP = { on: false, k: 0, t: 0, res: null, resT: 0, sl: 1, el: null, rel: null, cp: V3(), lp: V3() };
function rpUI() { if (RP.el) return; const st = document.createElement('style'); st.textContent = '#rpTag{position:fixed;top:calc(108px + env(safe-area-inset-top,0px));left:14px;z-index:8;font-size:22px;font-weight:900;line-height:1;font-family:inherit;letter-spacing:3px;color:#fff;background:rgba(0,0,0,.55);padding:8px 14px 8px 12px;border-radius:10px;pointer-events:none;opacity:0;transition:opacity .2s}#rpTag i{display:inline-block;width:11px;height:11px;border-radius:50%;background:#ff2a2a;margin-right:8px;vertical-align:1px;animation:rpB .8s infinite}@keyframes rpB{50%{opacity:.2}}#rpRes{position:fixed;left:50%;top:40%;z-index:8;transform:translate(-50%,-50%) scale(.3);font-family:inherit;font-weight:900;font-size:min(30vw,150px);letter-spacing:4px;pointer-events:none;opacity:0;transition:transform .35s cubic-bezier(.2,1.8,.4,1),opacity .2s;text-shadow:0 6px 0 rgba(0,0,0,.35),0 0 30px currentColor}#rpRes.on{opacity:1;transform:translate(-50%,-50%) scale(1)}'; document.head.appendChild(st);
  RP.el = document.createElement('div'); RP.el.id = 'rpTag'; RP.el.innerHTML = '<i></i>REPLAY'; document.body.appendChild(RP.el); RP.rel = document.createElement('div'); RP.rel.id = 'rpRes'; document.body.appendChild(RP.rel); }
function startReplay() { rpUI(); RP.on = true; RP.t = 0; RP.res = null; RP.resT = 0; RP.sl = .32; RP.el.style.opacity = 1; RP.rel.className = ''; }
function replayResult(ok) { if (!RP.on || RP.res) return; RP.res = ok ? 'IN' : 'OUT'; RP.resT = 0; RP.rel.textContent = RP.res; RP.rel.style.color = ok ? '#4dff7a' : '#ff4a4a'; RP.rel.className = 'on'; if (ok) A.tone(880, .15, 'triangle', .08); else A.tone(180, .3, 'sawtooth', .06, 0, 90); }
function replayTick(dt) { if (!RP.on && RP.k <= 0) return; RP.t += dt; if (RP.res) { RP.resT += dt; RP.sl = lerp(RP.sl, 1, Math.min(1, dt * 3)); if (RP.resT > 1.15) { RP.on = false; RP.el.style.opacity = 0; RP.rel.className = ''; } } else if (RP.t > 3.5 || !CH) replayResult(false);
  RP.k = clamp(RP.k + (RP.on ? dt * 5 : -dt * 3), 0, 1); if (!RP.on && RP.k <= 0) RP.sl = 1; }
function replayCam() { if (RP.k <= 0) return; const e = RP.k * RP.k * (3 - 2 * RP.k); const bx = clamp(B.p.x, -.9, .9), bz = clamp(B.p.z, -HL - .2, .6); RP.cp.lerp(_rpv.set(bx * .55 + 1.25, TY + .95, bz + 1.35), RP.t < .05 ? 1 : .2); RP.lp.lerp(_rpl.set(bx, TY + .02, Math.min(bz, -.2) - .15), RP.t < .05 ? 1 : .25); camera.position.lerp(RP.cp, e); _rpd.set(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(2).add(camera.position); _rpd.lerp(RP.lp, e); camera.lookAt(_rpd); }
const _rpv = V3(), _rpl = V3(), _rpd = V3();
function chalLand(p) { const d = CH.w || CH.def; let got = 0; TGT.forEach(g => { if (!g.visible) return; const tg = g.userData.tg, r = tg[2]; const dd = Math.hypot(p.x - g.position.x, p.z - g.position.z); if (dd < r) { const sp = B.v.length(); if (d.smash && sp < 9) { big(T('חזק יותר!', 'Harder!'), '', true); return; } let pts = dd < r * .2 ? 3 : dd < r * .62 ? 2 : 1; if (d.gold) pts = d.gold === 1 ? 5 : d.gold; got = Math.max(got, pts); } });
  replayResult(got > 0); if (got) { const base = got; CH.streak++; CH.best = Math.max(CH.best, CH.streak); CH.got = 1; got *= (d.dbl ? 2 : 1) * comboM(); CH.score += got; CH.hits++; big(base >= 5 ? (d.gold === 8 ? '💎 +' + got : '🪙 +' + got) : base === 3 ? T('בול!', 'BULLSEYE!') + ' +' + got : '+' + got, comboM() > 1 ? `🔥 COMBO x${comboM()}` : (d.dbl ? '✨ x2' : ''), false); A.tone(1047, .12, 'triangle', .07); A.tone(1568, .2, 'triangle', .07, .08); crowdCheer(got === 3 ? 1.5 : .7); GL.burst(p.clone().setY(TY + .05), 18, [[3, 2.4, .8], [3, 1.2, .4]], 1.5, .05, .6, 2); } chalHUD(); }
function chalBallDone() { replayResult(false); if (!CH.got && CH.streak) { if (CH.streak >= 3) big(T('הרצף נשבר 💔', 'Streak lost 💔'), '', true); CH.streak = 0; chalHUD(); } if (CH.n >= BALLS) { state = 'point'; msgT = 1.4; CH.done = true; } else { CH.feedT = 1.1; state = 'chal'; } }
function endChal() { const d = CH.def; const st = CH.score >= d.th[2] ? 3 : CH.score >= d.th[1] ? 2 : CH.score >= d.th[0] ? 1 : 0; const k = 'c' + CH.i; const prev = S.chal[k] || 0; if (st > prev) S.chal[k] = st; const coins = st * 10 + (st > prev ? 10 : 0); S.coins += coins; if (st >= 2) givePack(false); S.save();
  showEnd(st ? '⭐'.repeat(st) : '🎯', `${d.e} ${d.n}`, [[T('ניקוד', 'Score'), CH.score], [T('פגיעות', 'Hits'), CH.hits + '/' + BALLS], [T('רצף שיא', 'Best streak'), '🔥 ' + CH.best], ['🪙', '+' + coins]].concat(st >= 2 ? [['🎴', '+1 ' + T('חבילת מחבטים', 'paddle pack')]] : []), `⭐ ${d.th[0]} · ⭐⭐ ${d.th[1]} · ⭐⭐⭐ ${d.th[2]}`, st > 0 && CH.i < CHALS.length - 1 ? T('לאתגר הבא ▶', 'Next challenge ▶') : T('שוב 🔁', 'Again 🔁'), () => startGame(st > 0 && CH.i < CHALS.length - 1 ? CH.i + 1 : CH.i)); if (st) { A.voice('yay', 1.2); confetti(); } }

/* ================= GAME LOOP ================= */
let last = performance.now(), tAcc = 0;
function physics(dt) { const sub = 4, h = dt / sub; for (let i = 0; i < sub; i++) { if (!B.live) break; stepBall(h, onEvent); B.tHit += h; checkHits(); } }
function checkHits() { if (!B.live) return; const lv = M ? M.lv : LV[1];
  // player hit window
  if (B.last !== 'p' && B.v.z > 0 && B.bP >= 1 && B.p.z > .45 && B.p.z < PZ + .3 && ((B.v.y < 0 && B.p.y < TY + .32) || B.p.z > PZ - .35)) { const d = Math.hypot(B.p.x - PP.x, B.p.y - PP.y); const swg = performance.now() - SWG.t < 220 && Math.hypot(SWG.vx, SWG.vy) > .8 ? 1.35 : 1; const hr = (CH ? .23 : lv.hr) * swg; if (d < hr) { HITQ = d / hr; playerShot(); return; } }
  // opponent hit (follows its plan)
  if (!CH && B.last === 'p' && B.v.z < 0 && B.bA >= 1 && OP.plan && OP.plan.ok && B.p.z < OP.plan.p.z + .06) { const d = Math.abs(OP.g.position.x + OP.plan.side - B.p.x); if (d < .22 + lv.reach * .3) { aiShot(); OP.plan = null; } else OP.plan.ok = false; } }
function planAI() { // predict where the ball will be when it reaches the AI hit plane after one bounce on AI side
  const lv = M.lv; let bounced = false, hit = null; simulate(B.p, B.v, B.w, 2.2, (k, s) => { if (k === 'table' && s === 'a') bounced = true; if (k === 'net' || k === 'floor') return true; if (k === 'step' && bounced && B.v.z < 0 && B.p.y > TY - .05 && (B.p.z < AZ + .15 || (B.v.y < 0 && B.p.y < TY + .3 && B.p.z < -.45))) { hit = B.p.clone(); return true; } if (k === 'step' && bounced && B.p.z < -HL - .9) return true; });
  if (!hit) { OP.plan = { ok: false }; return; } const side = hit.x < OP.g.position.x + .05 ? -.4 : .32; OP.plan = { ok: true, p: hit, side, tx: clamp(hit.x - side, -2.2, 2.2) }; OP.react = lv.react + (B.svFx ? B.svFx.react : 0);
  const beat = (B.kind === 'smash' && Math.random() < lv.miss) || (B.kind === 'power' && Math.random() < lv.miss * .4); if (beat) { OP.plan.side += (Math.random() < .5 ? -1 : 1) * .7; OP.react += .12; } }
function oppTick(dt, t) { if (CH) return; const lv = M ? M.lv : LV[1]; if (B.live && B.last === 'p' && !OP.plan) planAI(); if (B.last === 'a' || !B.live) { OP.plan = null; }
  let tx = OP.plan && OP.plan.ok ? OP.plan.tx : B.held === 'a' ? .3 : clamp(B.p.x * .4, -.5, .5); if (OP.react > 0) { OP.react -= dt; tx = OP.g.position.x; }
  const dx = tx - OP.g.position.x, mvs = Math.min(Math.abs(dx), lv.spd * dt); OP.g.position.x += Math.sign(dx) * mvs; const tz = OP.plan && OP.plan.ok ? clamp(OP.plan.p.z - .62, -2.4, -1.55) : -2.05; OP.g.position.z = lerp(OP.g.position.z, tz, Math.min(1, dt * lv.spd * .9)); if (mvs > .001) OP.step += dt; OP.x = OP.g.position.x; OP.tx = tx;
  // paddle: ready position, swing toward the ball when it approaches
  const ready = V3(OP.g.position.x - .36, TY + .3, OP.g.position.z + .75); let pad = ready.clone(), rotY = 0, rotZ = .3;
  if (OP.plan && OP.plan.ok && B.live) { const dz = B.p.z - OP.plan.p.z; const k = clamp(1 - dz / 1.6, 0, 1); pad.lerp(V3(B.p.x, B.p.y, OP.plan.p.z - .04), k * k); rotZ = OP.plan.side < 0 ? .5 : -.3; }
  if (OP.swingT >= 0) { OP.swingT += dt; const s = OP.swingT / .32; if (s >= 1) OP.swingT = -1; else { const ft = Math.sin(s * Math.PI); pad.add(V3(Math.sin(s * Math.PI) * .25 * (rotZ > 0 ? 1 : -1), ft * .18, ft * .25)); rotY = ft * .6; } }
  if (B.held === 'a') { pad.set(OP.g.position.x - .3, TY + .22, -(HL + .25)); }
  OP.pad.lerp(pad, Math.min(1, dt * 18)); ap.position.copy(OP.pad); ap.rotation.set(-.2, Math.PI + rotY, rotZ);
  if (B.held === 'a' && state === 'serve') { OP.serveT -= dt; B.p.set(OP.pad.x, OP.pad.y + .05 + Math.max(0, Math.sin(t * 3)) * .04, OP.pad.z + .1); if (OP.serveT <= 0 && !B.serve) { B.p.y += .1; aiServe(); } }
  posePlayerRig(dt, t); }
function playerTick(dt, t) { const lv = M ? M.lv : LV[1]; let tx = PP.tx, ty = PP.ty;
  // aim assist: pull the paddle toward the incoming ball
  if (B.live && B.last !== 'p' && B.v.z > 0 && lv.mag > 0 && !CH) { const k = lv.mag * clamp(1 - (PZ - B.p.z) / 2.4, 0, 1); tx = lerp(tx, B.p.x, k); ty = lerp(ty, clamp(B.p.y, TY + .08, 1.4), k * .6); }
  if (CH && B.live && B.v.z > 0) { const k = .35 * clamp(1 - (PZ - B.p.z) / 2.4, 0, 1); tx = lerp(tx, B.p.x, k); }
  const ox = PP.x, oy = PP.y; PP.x = lerp(PP.x, tx, Math.min(1, dt * 22)); PP.y = lerp(PP.y, ty, Math.min(1, dt * 22)); PP.vx = (PP.x - ox) / dt; PP.vy = (PP.y - oy) / dt; PP.swing = Math.max(0, PP.swing - dt * 4.5); AIM.t = Math.max(0, AIM.t - dt); AIM.g.material.opacity = Math.min(1, AIM.t * 2) * .9; AIM.g.scale.setScalar(1 + (.9 - AIM.t) * .6);
  PP.z = lerp(PP.z || PZ, B.live && B.last !== 'p' && B.v.z > 0 && B.bP >= 1 ? clamp(B.p.z + .04, .5, PZ) : PZ, Math.min(1, dt * 14)); const sw = Math.sin(PP.swing * Math.PI); const SD = PP.sd || { x: 0, y: 1, p: .6 }, su = PP.swing > 0 ? 1 - PP.swing : 1, sa = PP.swing > 0 ? 1 : 0, sOff = (su - .35) * .62 * SD.p * sa; pp.position.set(PP.x + SD.x * sOff, PP.y + SD.y * sOff * .7 + sw * .06, PP.z - sw * .32); PP.bh = lerp(PP.bh ?? 0, PP.x < -.08 ? 1 : PP.x > .08 ? -1 : PP.bh ?? 0, Math.min(1, dt * 6)); PP.tvx = lerp(PP.tvx || 0, clamp(PP.vx, -12, 12), Math.min(1, dt * 10)); PP.tvy = lerp(PP.tvy || 0, clamp(PP.vy, -12, 12), Math.min(1, dt * 10)); pp.rotation.set(-.35 - sw * (SD.y >= 0 ? .55 + SD.y * .6 : -.5 * -SD.y) - PP.tvy * .035, clamp(-PP.x * .25 + PP.tvx * .035 + SD.x * sw * .7, -1, 1), PP.bh * .7 - PP.tvx * .03 - SD.x * sw * 1.1);
  if (B.held === 'p') { B.p.set(PP.x, PP.y + .16 + Math.abs(Math.sin(t * 3)) * .05, PZ - .12); B.v.set(0, 0, 0); } }
let CAMX = 0;
function camTick(dt) { if (window.__camOv) { window.__camOv(camera, dt); return; } const asp = innerWidth / innerHeight; const port = asp < 1; const z = port ? 3.35 : 2.9, y = port ? 1.85 : 1.62; const fov = port ? 66 : 48; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  let want = state === 'title' ? Math.sin(performance.now() / 4000) * 1.2 : PP.x * .25; if (state !== 'title' && B.live && B.p.z > 0) want = lerp(want, clamp(B.p.x, -1.2, 1.2) * (port ? .75 : .45), clamp(B.p.z / 1.4, 0, 1)); CAMX = lerp(CAMX, want, Math.min(1, dt * (port ? 5 : 3.5))); const fx = CAMX; camera.position.set(fx + (Math.random() - .5) * shake, y + (Math.random() - .5) * shake, z); camera.lookAt(fx * .6, TY + (port ? .2 : .12), port ? -1.0 : -.55); replayCam(); shake = Math.max(0, shake - dt * .8); }
function loop(now) { requestAnimationFrame(loop); if (!svEl.hidden && (state !== 'serve' || !M || M.server !== 0 || B.serve)) svEl.hidden = true; let dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000; A.tick(); replayTick(dt); const pdt = dt * slow * (RP.on || RP.k > 0 ? RP.sl : 1);
  if (state === 'play' || state === 'serve' || state === 'chal' || state === 'point') {
    if (state === 'play') physics(pdt); else if (state === 'point') { if (B.live === false && ball.visible) { const ev = () => { }; for (let i = 0; i < 4; i++) stepBall(pdt / 4, ev); } msgT -= dt; if (msgT <= 0) { if (CH) { if (CH.done) endChal(); else state = 'chal'; } else nextPoint(); } }
    if (state === 'chal') { physicsChal(pdt); }
    playerTick(dt, t); oppTick(pdt, t);
    if (state === 'play' && B.live && B.tHit > 4) { const side = B.p.z > 0 ? 'p' : 'a'; win(side === 'p' ? 'a' : 'p', T('הכדור נעצר', 'Dead ball')); } }
  else if (state === 'title') { titleTick(dt, t); }
  ball.position.copy(B.p); { const wl = B.w.length(); if (wl > .5) ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(B.w.clone().divideScalar(wl), wl * pdt * .16)); if (B.curveT > 0) { B.curveT -= pdt; const a = t * 40; FX.emit(B.p.clone().add(V3(Math.cos(a) * .035, Math.sin(a) * .035, 0)), V3(), [1.6, .6, 2.2], .02, .35, 0, .5); } }
  const onT = Math.abs(B.p.x) < HW && Math.abs(B.p.z) < HL; const gy = onT && B.p.y > TY ? TY + .002 : .002; bShadow.position.set(B.p.x, gy, B.p.z); const hgt = B.p.y - gy; bShadow.scale.setScalar(1 + hgt * 1.4); bShadow.material.opacity = clamp(1 - hgt * .6, .15, 1) * (ball.visible ? 1 : 0);
  trail.unshift(B.p.clone()); if (trail.length > TRN) trail.pop(); const sp = B.v.length(); if (B.live && sp > 6 && ball.visible) for (let i = 2; i < trail.length; i += 3) GL.emit(trail[i], V3(), sp > 13 ? [2.4, 1.2, .5] : [1.2, 1.3, 1.6], .022 * (1 - i / TRN) + .006, .06, 0, .5);
  if (CH && CH.w && TGT[0].visible) { const w = CH.w, g = TGT[0]; CH.wt = (CH.wt || 0) + dt; if (w.move) g.position.x = Math.sin(t * 1.4) * .5; if (w.orbit) { g.position.x = Math.sin(t * 1.8) * .42; g.position.z = -.85 + Math.cos(t * 1.8) * .26; } if (w.move || w.orbit) { g.userData.tg[0] = g.position.x; g.userData.tg[1] = g.position.z; } if (w.shrink && B.live) { const r = g.userData.r0 * Math.max(.35, 1 - CH.wt * .45); g.scale.setScalar(r); g.userData.tg[2] = r; } if (w.gold) g.rotation.z += dt * 2; }
  LED.forEach(tx => tx.offset.x = (t * .05) % 1); ledTick(t, dt); crowdTick(t, dt); padAnim(t); venTick(t, dt); camTick(dt); FX.update(dt); GL.update(dt); E.render(); }
function physicsChal(dt) { if (!B.live) { CH.feedT -= dt; if (CH.feedT <= 0 && CH.n < BALLS && CH.n % 2 === 0 && CH.ann !== CH.n) { CH.ann = CH.n; setWave(); CH.feedT = 1.5; return; } if (CH.feedT <= 0 && CH.n < BALLS) chalFeed(); else if (CH.feedT <= 0 && CH.n >= BALLS && !CH.done) { CH.done = true; state = 'point'; msgT = .6; } return; } const sub = 4, h = dt / sub; for (let i = 0; i < sub; i++) { if (!B.live) break; stepBall(h, chalEvent); B.tHit += h; checkHits(); } if (B.live && B.tHit > 4) { B.live = false; chalBallDone(); } }
function chalEvent(k, side) { if (!B.live) return; if (k === 'table') { sfxBounce(); if (B.last === 'a' && side === 'p') B.bP++; if (B.last === 'p' && side === 'a' && !B.chk) { B.chk = 1; chalLand(B.p); } if (B.last === 'p' && side === 'a') { B.live = false; setTimeout(() => { if (CH) chalBallDone(); }, 350); } if (B.last === 'p' && side === 'p') { B.live = false; chalBallDone(); } } else if (k === 'net') sfxBounce(true); else if (k === 'floor') { B.live = false; chalBallDone(); } }

/* ================= FLOW ================= */
let pendTour = null;
/* ================= QUICK MATCH: opponent draw (split screen + spinning roulette) ================= */
const LANDS = { '🇧🇷': ['ברזיל', 'Brazil'], '🇸🇪': ['שוודיה', 'Sweden'], '🇯🇵': ['יפן', 'Japan'], '🇪🇸': ['ספרד', 'Spain'], '🇨🇳': ['סין', 'China'], '🇩🇪': ['גרמניה', 'Germany'], '🇮🇱': ['ישראל', 'Israel'], '🇫🇷': ['צרפת', 'France'], '🇮🇳': ['הודו', 'India'], '🇺🇸': ['ארה״ב', 'USA'], '🇰🇪': ['קניה', 'Kenya'], '🇬🇧': ['בריטניה', 'UK'] };
let QOPP = null, revealOn = false;
function revealOpp(o, done) { revealOn = true; const css = document.createElement('style'); css.textContent = `
#vsR{position:fixed;inset:0;z-index:60;overflow:hidden;font-family:inherit;color:#fff;direction:ltr}
#vsR .hf{position:absolute;top:0;bottom:0;width:62%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;transition:transform .55s cubic-bezier(.2,1.3,.4,1)}
#vsR .L{left:0;background:linear-gradient(135deg,#0a3aa8,#1a7aff 60%,#5ac8ff);clip-path:polygon(0 0,100% 0,62% 100%,0 100%);transform:translateX(-105%);padding-right:22%}
#vsR .R{right:0;background:linear-gradient(225deg,#a8102a,#ff3a4a 60%,#ff9a5a);clip-path:polygon(38% 0,100% 0,100% 100%,0 100%);transform:translateX(105%);padding-left:22%}
#vsR.in .hf{transform:none}
#vsR .bar{position:absolute;left:50%;top:-10%;bottom:-10%;width:14px;margin-left:-7px;background:linear-gradient(#fff,#ffe24a,#fff);transform:rotate(12deg) scaleY(0);box-shadow:0 0 28px #ffe24a,0 0 60px #fff;transition:transform .45s .35s ease-out}
#vsR.in .bar{transform:rotate(12deg) scaleY(1)}
#vsR .vs{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(0) rotate(-12deg);font-size:min(22vw,120px);font-weight:900;font-style:italic;letter-spacing:-4px;background:linear-gradient(#fff 30%,#ffd23a 60%,#ff8a1a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 6px 0 #1a1030) drop-shadow(0 0 18px rgba(255,210,60,.8));transition:transform .5s .55s cubic-bezier(.2,1.8,.4,1)}
#vsR.in .vs{transform:translate(-50%,-50%) scale(1) rotate(-12deg)}
#vsR .ring{width:min(34vw,170px);height:min(34vw,170px);border-radius:50%;border:5px solid #fff;box-shadow:0 0 0 5px rgba(0,0,0,.25),0 10px 30px rgba(0,0,0,.45),inset 0 0 30px rgba(0,0,0,.35);background:radial-gradient(circle at 50% 35%,#ffffff55,#0000 60%),#1a1030;overflow:hidden;display:grid;place-items:center;position:relative}
#vsR .ring img{width:118%;height:118%;object-fit:cover;object-position:50% 20%}
#vsR .ring .me{font-size:min(17vw,84px)}
#vsR .R .ring.spin img{filter:blur(2px) brightness(1.2)}
#vsR .R .ring.hit{animation:vsHit .6s ease-out;border-color:#ffe24a;box-shadow:0 0 0 6px #ffe24a,0 0 50px #ffe24a}
@keyframes vsHit{0%{transform:scale(1.35)}60%{transform:scale(.94)}100%{transform:scale(1)}}
#vsR .nm,#vsR .sub,#vsR .cap{direction:rtl;unicode-bidi:plaintext}
#vsR .nm{font-size:min(7.5vw,34px);font-weight:900;text-shadow:0 3px 0 rgba(0,0,0,.35);min-height:1.2em;text-align:center}
#vsR .sub{font-size:min(4.4vw,19px);font-weight:700;opacity:.95;background:rgba(0,0,0,.25);padding:5px 14px;border-radius:99px;min-height:1.2em}
#vsR .R .nm,#vsR .R .sub{opacity:0;transform:translateY(18px);transition:all .35s cubic-bezier(.2,1.6,.4,1)}
#vsR .R.got .nm,#vsR .R.got .sub{opacity:1;transform:none}
#vsR .cap{position:absolute;left:0;right:0;bottom:7%;text-align:center;font-size:min(5vw,22px);font-weight:800;text-shadow:0 2px 8px #000;letter-spacing:1px}
#vsR .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
#vsR.out{transition:opacity .4s;opacity:0}`;
  document.head.appendChild(css); const el = document.createElement('div'); el.id = 'vsR';
  el.innerHTML = `<div class="hf L"><div class="ring"><span class="me">🏓</span></div><div class="nm meN"></div><div class="sub">${LV[S.lvl].n}</div></div><div class="hf R"><div class="ring spin"><img alt=""></div><div class="nm"></div><div class="sub"></div></div><div class="bar"></div><div class="vs">VS</div><div class="cap">${T('🎲 מגרילים יריב…', '🎲 Drawing your opponent…')}</div><div class="flash"></div>`;
  document.body.appendChild(el); el.querySelector('.meN').textContent = myName(); const img = el.querySelector('.R img'), ring = el.querySelector('.R .ring'), R = el.querySelector('.R'), cap = el.querySelector('.cap'), fl = el.querySelector('.flash');
  const faces = KIT_FILES.filter(f => KIT.por[f]); const face = f => KIT.por[f] || ''; let k = Math.floor(Math.random() * Math.max(1, faces.length));
  const show = f => { if (KIT.por[f]) img.src = face(f); else img.removeAttribute('src'); };
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in'))); A.noise(.5, 'bandpass', 600, .8, .12, 0, 2400); setTimeout(() => A.tone(110, .5, 'sawtooth', .08, 0, 55), 550);
  const TOTAL = 2600; let tt = 0; const t0 = performance.now() + 700; const steps = []; { let d = 55; while (tt < TOTAL) { steps.push(tt); tt += d; d *= 1.085; } }
  let si = 0; const tick = () => { const now = performance.now() - t0; while (si < steps.length && now >= steps[si]) { si++; if (faces.length) { k = (k + 1 + Math.floor(Math.random() * (faces.length - 1))) % faces.length; show(faces[k]); } A.tone(900 + si * 18, .04, 'square', .05); ring.style.transform = `scale(${1 + .06 * (si % 2)})`; }
    if (si < steps.length) { requestAnimationFrame(tick); return; }
    show(o[2]); ring.style.transform = ''; ring.classList.remove('spin'); ring.classList.add('hit'); R.classList.add('got'); R.querySelector('.nm').textContent = o[0]; const ln = LANDS[o[1]]; R.querySelector('.sub').textContent = o[1] + ' ' + (ln ? T(ln[0], ln[1]) : ''); cap.textContent = T('🔥 זה היריב שלך!', '🔥 Your opponent!');
    fl.style.transition = 'none'; fl.style.opacity = .85; requestAnimationFrame(() => { fl.style.transition = 'opacity .5s'; fl.style.opacity = 0; }); A.tone(523, .18, 'triangle', .12); A.tone(784, .35, 'triangle', .12, .12); A.noise(.6, 'lowpass', 300, .8, .18); crowdCheer(1.6); if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) { }
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); css.remove(); revealOn = false; done(); }, 420); }, 1700); };
  requestAnimationFrame(tick); }
function startGame(chal) { if (!chal && S.mode === 'cpu' && !QOPP) { if (revealOn) return; $('title').hidden = true; $('endSheet').hidden = true; const last = startGame.lastOpp; let o; if (PCH) o = PCH.o; else do { o = pick(OPP); } while (OPP.length > 1 && o === last); startGame.lastOpp = o; loadOpp(o[2]); revealOpp(o, () => { QOPP = o; startGame(); }); return; } try{var _P=parent!==window&&parent.OA_PRO;if(!chal&&S.mode==='tour'&&_P&&!_P.mode('pong','career'))return;}catch(_e){} $('title').hidden = true; $('endSheet').hidden = true; $('hud').hidden = false; $('sub').hidden = true; $('rally').hidden = true; TGT.forEach(g => g.visible = false); machine.visible = false; CH = null; ap.visible = true; OP.g.visible = true; ball.visible = true; A.ac();
  if (S.mode === 'chal') { startChal(chal != null ? chal : S.chalSel || 0); hint(T('החזירו את הכדור אל המטרות! החליקו למעלה דרך הכדור', 'Return the ball onto the targets! Swipe up through the ball')); setTimeout(() => hint(''), 3500); return; }
  if (S.mode === 'tour') { const tr = TOURS[S.tour], rd = S.round || 0; const o = OPP[(S.tour * 3 + rd + 2) % OPP.length]; newMatch({ lv: LV[tr.lv[rd]], names: [myName(), o[0]], flag: o[1], to: tr.pts[rd], label: `${tr.e} ${ROUNDS[rd]}` }); loadOpp(o[2]); }
  else { const o = PCH ? PCH.o : QOPP || OPP[(S.wins + S.lvl) % OPP.length]; QOPP = null; if (PCH) newMatch({ lv: LV[S.lvl], names: [myName(), o[0]], flag: o[1], to: 5, label: '⚡ ' + T('אתגר מחבט', 'Paddle challenge') }); else newMatch({ lv: LV[S.lvl], names: [myName(), o[0]], flag: o[1], to: [11, 7, 5][S.short || 0], label: LV[S.lvl].n }); loadOpp(o[2]); }
  $('sub').hidden = false; $('sub').textContent = `${M.label} · ${T('משחק עד', 'Game to')} ${M.to}`; setTimeout(() => { if (state !== 'title') $('sub').hidden = true; }, 3000);
  setOppSkin(FLAG_SKIN[M.flag] && Math.random() < .75 ? FLAG_SKIN[M.flag] : OPP_SKIN); OP.g.position.x = 0; OP.plan = null; setHUD(); state = 'point'; msgT = .8; M.serves = 0; big(M.flag + ' ' + M.names[1], M.lv.n, true); A.voice('wow', 1.1);
  if ((S.tut || 0) < 2) { S.tut = 2; S.save(); setTimeout(showHelp, 600); } }
function endMatch() { state = 'done'; const won = M.sc[0] > M.sc[1]; hint(''); let coins = won ? 20 + S.lvl * 10 : 5; let title = won ? T('ניצחת! 🏆', 'You win! 🏆') : T('הפסד הפעם', 'Not this time'); let goTxt = T('משחק נוסף 🔁', 'Play again 🔁'), goFn = () => startGame(); let note = '';
  if (!won) S.losses = (S.losses || 0) + 1;
  if (won) { S.wins++; crowdCheer(2.5); confetti(); A.voice('yay', 1.2); [0, 4, 7, 12].forEach((k, i) => A.tone(523 * Math.pow(2, k / 12), .25, 'triangle', .07, i * .1)); }
  if (S.mode === 'tour') { const tr = TOURS[S.tour]; const rd = S.round || 0; if (won) { if (rd < 2) { S.round = rd + 1; goTxt = T('לסיבוב הבא ▶', 'Next round ▶'); note = T('עליתם ל', 'You reached the ') + ROUNDS[rd + 1] + '!'; coins += 10; } else { S.round = 0; S.tro[S.tour] = 1; M._champ = 1; coins += tr.prize; title = tr.e + ' ' + T('אלופים!', 'Champions!'); note = T('זכיתם ב', 'You won the ') + tr.n + '!'; if (S.tour < TOURS.length - 1) { S.tour++; goTxt = T('לטורניר הבא ▶', 'Next tournament ▶'); } } }
    else { S.round = 0; note = T('הטורניר נגמר – נסו שוב מההתחלה!', 'Tournament over – try again from the start!'); goTxt = T('נסו שוב 🔁', 'Try again 🔁'); } }
  else if (won && S.lvl < LV.length - 1) { note = T('נסו את הרמה הבאה: ', 'Try the next level: ') + LV[S.lvl + 1].n; }
  S.coins += coins; S.best = Math.max(S.best, M.longest); const pkW = won ? 1 : 0; if (pkW) givePack(false); if (M._champ) givePack(true); S.save();
  showEnd(won ? '🏆' : '🏓', title, [[M.names[0], M.sc[0]], [M.flag + ' ' + M.names[1], M.sc[1]], [T('ראלי הכי ארוך', 'Longest rally'), M.longest], ['🪙', '+' + coins], ['📊 ' + T('המאזן שלך', 'Your record'), `${S.wins} ${T('ניצחונות', 'W')} · ${S.losses || 0} ${T('הפסדים', 'L')}`]].concat(pkW || M._champ ? [['🎴', (pkW ? '+1 ' + T('חבילת מחבטים', 'paddle pack') : '') + (M._champ ? ' ✨+1 ' + T('חבילת זהב', 'gold pack') : '')]] : []), note, goTxt, goFn); if (S.mode === 'cpu') { if (PCH) pchResult(won); else setTimeout(pchOffer, 1700); } }
function showEnd(e, t, rows, p, goTxt, goFn) { $('eE').textContent = e; $('eT').textContent = t; $('eRes').innerHTML = rows.map(([a, b], i) => `<li class="${i === 0 ? 'w' : ''}"><span>${a}</span><b>${b}</b></li>`).join(''); $('eP').textContent = p || ''; $('eGo').textContent = goTxt; $('eGo').onclick = () => { $('endSheet').hidden = true; goFn(); }; setTimeout(() => $('endSheet').hidden = false, 700); updEndPack(); state = 'done'; $('coinTxt').textContent = S.coins; }
function confetti() { for (let i = 0; i < 90; i++) FX.emit(V3(rnd(-2, 2), 3.2, rnd(-2, 1)), V3(rnd(-.6, .6), rnd(-.5, .6), rnd(-.6, .6)), CONFETTI[i % CONFETTI.length], rnd(.04, .07), rnd(2, 3.4), 1.6, 1, .97); }
function pause() { if (state === 'title' || state === 'done') return; state0 = state; state = 'pause'; $('pauseSheet').hidden = false; } let state0 = 'play';
function resume() { $('pauseSheet').hidden = true; state = state0; last = performance.now(); }
function showHelp() { $('helpSheet').hidden = false; }

/* ================= TITLE ================= */
const MODES = [['cpu', '🏓', T('משחק מהיר', 'Quick match')], ['tour', '🏆', T('קריירה', 'Career')], ['chal', '🎯', T('אתגרים', 'Challenges')]];
const myName = () => { const n = (S.name || '').trim(); return n || T('אתה', 'You'); };
(() => { const pan = document.querySelector('#title .tpan'); if (!pan || $('pName')) return; const row = document.createElement('label'); row.className = 'nameRow'; row.style.cssText = 'display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.1);border:1.5px solid rgba(255,255,255,.22);border-radius:14px;padding:6px 12px;margin:2px 0 8px'; row.innerHTML = '<span style="font-size:18px">✏️</span><input id="pName" maxlength="12" autocomplete="off" spellcheck="false" style="flex:1;min-width:0;background:none;border:0;outline:none;color:#fff;font:inherit;font-weight:800;font-size:17px">'; pan.insertBefore(row, $('modeSeg')); const inp = $('pName'); inp.placeholder = T('כתבו את השם שלכם', 'Type your name'); inp.value = S.name || ''; inp.addEventListener('input', () => { S.name = inp.value.replace(/[<>]/g, '').slice(0, 12); S.save(); }); inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); }); })();
function renderTitle() { $('tTro').textContent = Object.keys(S.tro).length; $('tCoins').textContent = S.coins; $('tRec').textContent = `✅ ${S.wins || 0} · ❌ ${S.losses || 0}`; renderVen(); updLkBtn(); $('modeSeg').innerHTML = MODES.map(([k, ic, n]) => `<button class="${S.mode === k ? 'on' : ''}" data-m="${k}"><span>${ic}</span>${n}</button>`).join('');
  const o = $('optRow'), inf = $('modeInfo');
  if (S.mode === 'cpu') { inf.textContent = T('בחרו רמת יריב:', 'Pick your opponent level:'); o.innerHTML = LV.map((l, i) => `<button class="${S.lvl === i ? 'on' : ''}" data-l="${i}">${l.n}<small>${'●'.repeat(i + 1)}</small></button>`).join('') + `<div class="ptsRow"><span>🎯 ${T('משחק עד:', 'Game to:')}</span>${[11, 7, 5].map((n, i) => `<button class="${(S.short || 0) === i ? 'on' : ''}" data-p="${i}">${n}</button>`).join('')}<small>${T('הקישו כדי להחליף', 'tap to change')}</small></div>`; $('goBtn').textContent = T('🏓 בואו נשחק!', '🏓 Let’s play!'); }
  else if (S.mode === 'tour') { const tr = TOURS[S.tour], rd = S.round || 0; inf.innerHTML = `${tr.e} <b>${tr.n}</b> · ${T('פרס', 'Prize')} ${tr.prize} 🪙`; o.innerHTML = `<div class="bracket" style="width:100%">${ROUNDS.map((r, i) => `<div class="${i < rd ? 'dn' : i === rd ? 'cur' : ''}">${r}<br>${OPP[(S.tour * 3 + i + 2) % OPP.length][1]} ${OPP[(S.tour * 3 + i + 2) % OPP.length][0]}<br><small>${LV[tr.lv[i]].n}</small></div>`).join('')}</div>` + TOURS.map((t, i) => `<button class="${i === S.tour ? 'on' : ''} ${i > 0 && !S.tro[i - 1] ? 'lk' : ''}" data-t="${i}">${S.tro[i] ? '🏆' : t.e} ${t.n}</button>`).join(''); $('goBtn').textContent = rd ? T('▶ המשך טורניר', '▶ Continue tournament') : T('🏆 התחל טורניר', '🏆 Start tournament'); }
  else { inf.textContent = T('20 כדורים · כל 2 כדורים אתגר חדש מפתיע · רצף פגיעות = קומבו x2 ו־x3!', '20 balls · a surprise challenge every 2 balls · hit streaks = x2 & x3 combo!'); o.innerHTML = CHALS.map((c, i) => { const lk = i > 0 && !(S.chal['c' + (i - 1)] > 0); const st = S.chal['c' + i] || 0; return `<button class="${(S.chalSel || 0) === i ? 'on' : ''} ${lk ? 'lk' : ''}" data-c="${i}">${c.e} ${c.n}<small>${'★'.repeat(st)}${'☆'.repeat(3 - st)}</small></button>`; }).join(''); $('goBtn').textContent = T('🎯 לאתגר!', '🎯 Start challenge!'); } }
$('modeSeg').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; A.ac(); S.mode = b.dataset.m; S.save(); A.tone(700, .05, 'triangle', .05); renderTitle(); };
$('optRow').onclick = e => { const b = e.target.closest('button'); if (!b) return; A.ac(); A.tone(760, .05, 'triangle', .05);
  if (b.dataset.l != null) S.lvl = +b.dataset.l; else if (b.dataset.p != null) { S.short = +b.dataset.p; toast(T('🎯 משחק עד ', '🎯 Game to ') + [11, 7, 5][S.short] + T(' – נשמר', ' – saved')); } else if (b.dataset.t != null) { const i = +b.dataset.t; if (i > 0 && !S.tro[i - 1]) { toast(T('🔒 זכו קודם בטורניר הקודם', '🔒 Win the previous tournament first')); return; } if (i !== S.tour) { S.tour = i; S.round = 0; } } else if (b.dataset.c != null) { const i = +b.dataset.c; if (i > 0 && !(S.chal['c' + (i - 1)] > 0)) { toast(T('🔒 קבלו לפחות כוכב באתגר הקודם', '🔒 Get at least one star in the previous challenge')); return; } S.chalSel = i; }
  S.save(); renderTitle(); };
$('goBtn').onclick = () => startGame();
function showTitle() { state = 'title'; CH = null; M = null; $('title').hidden = false; ['hud', 'sb', 'sub', 'rally', 'hint', 'endSheet', 'pauseSheet'].forEach(id => $(id).hidden = true); TGT.forEach(g => g.visible = false); machine.visible = false; OP.g.visible = true; ap.visible = true; ball.visible = true; B.live = false; B.held = null; renderTitle(); drawScreen(); if (!OP.M) loadOpp('remy'); }
let titleRally = 0;
function titleTick(dt, t) { // attract mode: the cub-style demo rally between two paddles
  titleRally -= dt; if (!B.live && titleRally <= 0) { B.p.set(0, TY + .3, HL - .1); const tgt = V3(rnd(-.4, .4), 0, -rnd(.6, 1.1)); const w0 = spinFor(V3(tgt.x, 0, tgt.z - B.p.z), -60, 0); B.v.copy(solveShot(B.p, tgt, .7, w0)); B.w.copy(w0); B.live = true; B.last = 'p'; titleRally = 99; }
  if (B.live) { for (let i = 0; i < 4; i++) stepBall(dt / 4, (k) => { if (k === 'table') sfxBounceQuiet(); if (k === 'floor' || k === 'net') { B.live = false; titleRally = .5; } });
    if (B.v.z < 0 && B.p.z < AZ + .1 && B.p.y > TY) { const tgt = V3(rnd(-.45, .45), 0, rnd(.6, 1.1)); const w0 = spinFor(V3(tgt.x - B.p.x, 0, tgt.z - B.p.z), -70, 0); B.v.copy(solveShot(B.p, tgt, .75, w0)); B.w.copy(w0); OP.swingT = 0; }
    if (B.v.z > 0 && B.p.z > PZ - .1 && B.p.y > TY) { const tgt = V3(rnd(-.45, .45), 0, -rnd(.6, 1.1)); const w0 = spinFor(V3(tgt.x - B.p.x, 0, tgt.z - B.p.z), -70, 0); B.v.copy(solveShot(B.p, tgt, .75, w0)); B.w.copy(w0); PP.swing = 1; } }
  PP.tx = clamp(B.p.x, -1, 1); PP.ty = clamp(B.p.y, TY + .1, 1.3); playerTick(dt, t); OP.plan = B.v.z < 0 ? { ok: true, p: V3(B.p.x, B.p.y, AZ), side: -.38, tx: B.p.x + .38 } : null; oppTickTitle(dt, t); }
function sfxBounceQuiet() { }
function oppTickTitle(dt, t) { const tx = OP.plan ? OP.plan.tx : 0; OP.g.position.x = lerp(OP.g.position.x, tx, Math.min(1, dt * 3)); OP.step += dt * Math.min(1, Math.abs(tx - OP.g.position.x) * 4); const pad = V3(OP.g.position.x - .36, TY + .3, -(HL + .3)); if (OP.plan) pad.lerp(V3(B.p.x, B.p.y, AZ - .04), clamp(1 - (B.p.z - AZ) / 1.6, 0, 1)); OP.pad.lerp(pad, Math.min(1, dt * 14)); ap.position.copy(OP.pad); ap.rotation.set(-.2, Math.PI, .3); posePlayerRig(dt, t); }

/* ================= PADDLE PACKS: golden cards you open to win new paddles ================= */
const PK_PRICE = 120, PKG_PRICE = 400;
const PK_ODDS = [60, 28, 10, 2], PKG_ODDS = [0, 55, 35, 10];
function rollPack(gold) { const P = S.pk, out = []; P.n = (P.n || 0) + 1; P.pity = (P.pity || 0) + 1;
  for (let i = 0; i < 3; i++) { const w = gold ? PKG_ODDS : PK_ODDS; let r = Math.random() * 100, rar = 0; for (let k = 0; k < 4; k++) { if (r < w[k]) { rar = k; break; } r -= w[k]; }
    if (i === 2 && gold && out.every(o => o.sk.r < 2)) rar = Math.max(rar, 2);
    if (i === 2 && P.pity >= 14 && out.every(o => o.sk.r < 3)) rar = 3;
    const pool = SKINS.filter(s => s.r === rar), fresh = pool.filter(s => !P.own[s.id] && !out.some(o => o.sk === s)); const sk = fresh.length && Math.random() < .65 ? pick(fresh) : pick(pool);
    const dup = !!P.own[sk.id] || out.some(o => o.sk === sk); if (rar === 3) P.pity = 0; out.push({ sk, dup }); }
  out.sort((a, b) => a.sk.r - b.sk.r); let coins = 0; for (const o of out) { if (o.dup) { o.coins = RAR[o.sk.r].dup; coins += o.coins; } else P.own[o.sk.id] = 1; } S.coins += coins; S.save(); return out; }
function givePack(gold, n = 1) { if (gold) S.pk.gold = (S.pk.gold || 0) + n; else S.pk.packs = (S.pk.packs || 0) + n; S.save(); }
const pkCss = document.createElement('style'); pkCss.textContent = `
#pkO,#lkO{position:fixed;inset:0;z-index:70;color:#fff;font-family:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(circle at 50% 42%,#2a1a6a 0,#0a0820 60%,#04030c 100%);padding:max(14px,env(safe-area-inset-top)) 14px max(14px,env(safe-area-inset-bottom))}
#pkO[hidden],#lkO[hidden]{display:none}
#pkO{z-index:72}
#pkO .rays{position:absolute;left:50%;top:44%;width:180vmax;height:180vmax;margin:-90vmax 0 0 -90vmax;background:repeating-conic-gradient(from 0deg,rgba(255,220,120,.08) 0 8deg,transparent 8deg 20deg);animation:pkSpin 22s linear infinite;pointer-events:none}
@keyframes pkSpin{to{transform:rotate(360deg)}}
#pkO .pack{position:relative;width:min(56vw,210px);aspect-ratio:7/10;border-radius:18px;cursor:pointer;transform-style:preserve-3d;animation:pkFloat 2.4s ease-in-out infinite;box-shadow:0 20px 60px rgba(0,0,0,.55),0 0 60px rgba(140,90,255,.45);background:linear-gradient(135deg,#3a1aa8,#7a3aff 45%,#2a8aff);overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}
#pkO .pack.g{background:linear-gradient(135deg,#a8700a,#ffd84a 40%,#fff2b0 52%,#e8a82a 64%,#8a5a0a);box-shadow:0 20px 60px rgba(0,0,0,.55),0 0 80px rgba(255,200,60,.7);color:#3a2204}
#pkO .pack::after{content:"";position:absolute;inset:-50%;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.55) 50%,transparent 60%);animation:pkShine 2.2s ease-in-out infinite}
@keyframes pkShine{from{transform:translateX(-60%)}to{transform:translateX(60%)}}
@keyframes pkFloat{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-10px) rotate(2deg)}}
#pkO .pack .lg{font-weight:900;font-style:italic;font-size:min(9vw,34px);line-height:.95;text-align:center;text-shadow:0 3px 0 rgba(0,0,0,.25)}
#pkO .pack .ic{font-size:min(16vw,62px)}
#pkO .pack .tp{position:absolute;left:0;right:0;top:0;height:16%;background:repeating-linear-gradient(90deg,rgba(255,255,255,.25) 0 6px,transparent 6px 12px);border-bottom:2px dashed rgba(255,255,255,.6);transition:transform .5s cubic-bezier(.3,1.4,.5,1),opacity .5s}
#pkO .pack.shake{animation:pkShake .5s linear}
@keyframes pkShake{0%,100%{transform:rotate(0)}20%{transform:rotate(-6deg) scale(1.04)}40%{transform:rotate(6deg) scale(1.08)}60%{transform:rotate(-5deg) scale(1.1)}80%{transform:rotate(4deg) scale(1.12)}}
#pkO .pack.open .tp{transform:translate(40%,-160%) rotate(28deg);opacity:0}
#pkO .pack.gone{transition:transform .45s ease-in,opacity .45s;transform:translateY(60vh) scale(.6)!important;opacity:0;animation:none}
#pkO .tip,#lkO .tip{margin-top:18px;font-weight:900;font-size:18px;text-shadow:0 2px 8px #000;animation:pkPulse 1.2s ease-in-out infinite;text-align:center}
@keyframes pkPulse{50%{opacity:.55}}
.pc{position:relative;width:min(46vw,190px);aspect-ratio:7/10;perspective:900px}
.pc .in{position:absolute;inset:0;transition:transform .7s cubic-bezier(.3,1.3,.5,1);transform-style:preserve-3d}
.pc.up .in{transform:rotateY(180deg)}
.pc .bk,.pc .fr{position:absolute;inset:0;border-radius:16px;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.pc .bk{background:linear-gradient(135deg,#2a1a7a,#5a2ad8);border:4px solid #ffd84a;display:grid;place-items:center;font-weight:900;font-style:italic;font-size:26px;color:#ffd84a;text-shadow:0 2px 0 #3a1a00}
.pc .fr{transform:rotateY(180deg);background:linear-gradient(160deg,#2a3048,#141828);border:4px solid var(--rc);box-shadow:0 0 0 2px rgba(0,0,0,.4),0 0 30px var(--rg);display:flex;flex-direction:column;align-items:center;padding:6px 6px 8px}
.pc .fr img{flex:1;min-height:0;width:100%;object-fit:contain;filter:drop-shadow(0 8px 10px rgba(0,0,0,.5))}
.pc .fr b{font-size:clamp(13px,3.6vw,17px);font-weight:900;line-height:1.1;text-align:center;direction:rtl;unicode-bidi:plaintext}
.pc .fr i{font-style:normal;font-size:11.5px;font-weight:900;padding:2px 10px;border-radius:99px;background:var(--rc);color:#10142a;margin-top:3px}
.pc .bd{position:absolute;top:8px;inset-inline-start:8px;font-size:11px;font-weight:900;padding:2px 8px;border-radius:99px;background:#ff3a5a;color:#fff;z-index:2}
.pc .bd.d{background:#ffd84a;color:#3a2204}
.pc.r3 .fr::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.45) 45%,rgba(255,180,255,.35) 50%,rgba(160,255,255,.35) 55%,transparent 70%);background-size:250% 100%;animation:pkHolo 2.2s linear infinite;mix-blend-mode:overlay;pointer-events:none}
@keyframes pkHolo{from{background-position:120% 0}to{background-position:-120% 0}}
#pkO .deal{display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap;max-width:640px}
#pkO .deal .pc{animation:pkIn .45s cubic-bezier(.3,1.5,.5,1) both}
@keyframes pkIn{from{transform:translateY(40vh) scale(.5) rotate(-20deg);opacity:0}}
#pkO .deal.three .pc{width:min(29vw,170px)}
#pkO .burst{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 46%,var(--bc,#fff) 0,transparent 55%)}
#pkO .burst.on{animation:pkBurst .9s ease-out}
@keyframes pkBurst{0%{opacity:1}100%{opacity:0}}
#pkO .row,#lkO .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px}
#pkO .row button,#lkO .row button{height:48px;padding:0 18px;border-radius:999px;font:inherit;font-weight:900;font-size:16px;border:0;color:#fff;background:rgba(255,255,255,.14);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.25)}
#pkO .row button.p,#lkO .row button.p{background:linear-gradient(180deg,#ffd45a,#ff8a1f);color:#2a1200;box-shadow:0 5px 0 #8a3a04}
#pkO .row button.g,#lkO .row button.g{background:linear-gradient(135deg,#a8700a,#ffd84a 45%,#fff2b0 55%,#e8a82a);color:#3a2204;box-shadow:0 5px 0 #6a4204}
#pkO .sum{margin-top:10px;font-weight:900;font-size:16px;text-align:center;min-height:22px}
#lkO{justify-content:flex-start;background:linear-gradient(180deg,#141a3a,#070a1c)}
#lkO .hd{width:min(720px,100%);display:flex;align-items:center;gap:10px}
#lkO .hd h2{flex:1;margin:0;font-size:22px;font-weight:900}
#lkO .hd .x{width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:22px;font-weight:900}
#lkO .cur{width:min(720px,100%);display:flex;align-items:center;gap:14px;margin:8px 0 4px;background:rgba(255,255,255,.06);border-radius:18px;padding:8px 12px}
#lkO .cur img{height:96px;filter:drop-shadow(0 6px 8px rgba(0,0,0,.5))}
#lkO .cur div{flex:1;min-width:0;font-weight:800;line-height:1.35}
#lkO .cur b{font-size:19px;display:block}
#lkO .grid{width:min(720px,100%);flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:9px;padding:6px 2px 10px;-webkit-overflow-scrolling:touch}
#lkO .it{position:relative;border-radius:14px;padding:5px 4px 6px;background:linear-gradient(160deg,#252b44,#151a2e);border:3px solid var(--rc);display:flex;flex-direction:column;align-items:center;gap:2px;font-weight:800;font-size:11.5px;text-align:center;line-height:1.1;color:#fff}
#lkO .it img{width:100%;aspect-ratio:3/4;object-fit:contain}
#lkO .it.lk img{filter:brightness(0) opacity(.45)}
#lkO .it.lk{border-color:rgba(255,255,255,.12)}
#lkO .it.on{box-shadow:0 0 0 3px #fff,0 0 18px var(--rc)}
#lkO .it .q{position:absolute;top:30%;left:0;right:0;font-size:30px;font-weight:900;opacity:.55}
#lkO .odds{width:min(720px,100%);font-size:11.5px;font-weight:700;opacity:.7;text-align:center;margin-top:4px}
#lkO .row{margin-top:8px;gap:8px}
#lkO .row button{height:42px;font-size:14px;padding:0 14px}
@media (orientation:landscape) and (max-height:520px){#lkO .cur img{height:64px}#lkO .grid{grid-template-columns:repeat(auto-fill,minmax(84px,1fr))}.pc{width:min(30vh,150px)}#pkO .deal.three .pc{width:min(26vh,130px)}#pkO .pack{width:min(34vh,170px)}}
`; document.head.appendChild(pkCss);
const pkO = document.createElement('div'); pkO.id = 'pkO'; pkO.hidden = true; document.body.appendChild(pkO);
const lkO = document.createElement('div'); lkO.id = 'lkO'; lkO.hidden = true; document.body.appendChild(lkO);
for (const el of [pkO, lkO]) { el.addEventListener('pointerdown', e => e.stopPropagation()); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const skName = sk => (sk.f ? sk.f + ' ' : '') + sk.n;
function cardHTML(sk, badge) { const R = RAR[sk.r]; return `<div class="pc r${sk.r}" style="--rc:${R.col};--rg:${R.col}88">${badge || ''}<div class="in"><div class="bk">YAYA</div><div class="fr"><img src="${padArt(sk)}" alt=""><b>${esc(skName(sk))}</b><i>${R.n}</i></div></div></div>`; }
function pkSfx(k) { if (k === 'tear') { A.noise(.35, 'highpass', 2200, .7, .12); } else if (k === 'flip') { A.tone(660, .06, 'triangle', .06); A.noise(.12, 'bandpass', 3000, 1, .05); } else { const r = k; const base = [523, 587, 659, 784][r]; [0, 4, 7, 12, 16].slice(0, 2 + r).forEach((s, i) => A.tone(base * Math.pow(2, s / 12), .22 + r * .05, 'triangle', .05 + r * .015, i * .07)); if (r >= 2) A.noise(.8, 'bandpass', 1600, .5, .05 + r * .02, 0, 3200); } }
let pkBusy = false;
const pkCss2 = document.createElement('style'); pkCss2.textContent = `
#pkO .pw{position:relative;width:min(58vw,230px);aspect-ratio:7/10;animation:pkFloat 2.4s ease-in-out infinite;touch-action:none;z-index:3}
#pkO .pw .pack{position:absolute;inset:0;animation:none;z-index:3}
#pkO .pw .pb{position:absolute;inset:0;border-radius:18px;background:linear-gradient(#0a0620,#24104a);z-index:1}
#pkO .pw.g .pb{background:linear-gradient(#3a2402,#7a5208)}
#pkO .pw .stk{position:absolute;left:7%;right:7%;top:9%;bottom:5%;z-index:2}
#pkO .bkc{position:absolute;inset:0;border-radius:13px;background:linear-gradient(135deg,#2a1a7a,#5a2ad8);border:3px solid #ffd84a;display:grid;place-items:center;font-weight:900;font-style:italic;font-size:22px;color:#ffd84a;text-shadow:0 2px 0 #3a1a00;box-shadow:0 6px 14px rgba(0,0,0,.45)}
#pkO .tl{position:absolute;left:4%;right:4%;top:17%;height:0;border-top:2px dashed rgba(255,255,255,.75);z-index:4;pointer-events:none}
#pkO .rip{position:absolute;left:0;top:-3px;height:4px;width:0;background:#fff;box-shadow:0 0 10px #fff,0 0 22px var(--rc,#ffd84a);border-radius:4px}
#pkO .swh{position:absolute;top:8%;left:50%;font-size:30px;z-index:5;pointer-events:none;animation:pkSwipe 1.4s ease-in-out infinite}
@keyframes pkSwipe{0%{transform:translateX(-140%);opacity:0}20%{opacity:1}80%{opacity:1}100%{transform:translateX(60%);opacity:0}}
#pkO .beam{position:absolute;left:8%;right:8%;bottom:82%;height:170%;transform-origin:50% 100%;transform:scaleY(0);opacity:0;background:linear-gradient(to top,var(--rc,#fff),rgba(255,255,255,.0));filter:blur(8px);mix-blend-mode:screen;z-index:2;pointer-events:none;clip-path:polygon(20% 100%,80% 100%,100% 0,0 0)}
#pkO .rays{background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--rc,#ffdc78) 14%,transparent) 0 8deg,transparent 8deg 20deg)}
#pkO .bit{position:fixed;width:10px;height:6px;border-radius:2px;z-index:80;pointer-events:none}
#pkO .spk{position:fixed;width:8px;height:8px;border-radius:50%;z-index:85;pointer-events:none;box-shadow:0 0 10px currentColor;background:currentColor}
#pkO .hand{position:absolute;left:50%;bottom:max(6%,env(safe-area-inset-bottom));width:min(26vw,120px);aspect-ratio:7/10;transform:translateX(-50%);z-index:6;touch-action:none}
#pkO .hand .bkc{transition:transform .25s}
#pkO .dim{position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,rgba(255,220,120,.18) 0,rgba(0,0,0,.86) 46%);opacity:0;pointer-events:none;z-index:7;transition:opacity .4s}
#pkO .dim.on{opacity:1}
#pkO .fly{position:fixed;z-index:9;margin:0;pointer-events:none}
#pkO .deal{perspective:900px}
#pkO .deal .pc.slot{visibility:hidden;animation:none}
#pkO .pc.shk{animation:pkTrem .08s linear infinite}
@keyframes pkTrem{0%{transform:translate(1px,-1px) rotate(.6deg)}50%{transform:translate(-1px,1px) rotate(-.6deg)}100%{transform:translate(1px,1px) rotate(.4deg)}}
#pkO .pc.glo .bk{box-shadow:0 0 30px var(--rc),0 0 60px var(--rc)}
.pc.tilt{transition:transform .12s}
.pc.tilt .fr::before{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;mix-blend-mode:overlay;background:radial-gradient(circle at var(--mx,50%) var(--my,30%),rgba(255,255,255,.55),transparent 42%),linear-gradient(115deg,hsla(var(--h,0),100%,70%,.35),hsla(calc(var(--h,0) + 120),100%,70%,.35),hsla(calc(var(--h,0) + 240),100%,70%,.35))}
#pkO .skip{position:absolute;top:max(12px,env(safe-area-inset-top));inset-inline-end:14px;z-index:12;font-weight:800;font-size:12px;opacity:.6}
`; document.head.appendChild(pkCss2);
const pkWait = ms => new Promise(r => setTimeout(r, ms));
const pkAnim = (el, kf, o) => { try { return el.animate(kf, Object.assign({ fill: 'forwards', easing: 'cubic-bezier(.2,.8,.3,1)' }, o)).finished.catch(() => { }); } catch (e) { return Promise.resolve(); } };
function pkBits(x, y, cols, n = 26, spd = 1) { for (let i = 0; i < n; i++) { const b = document.createElement('div'); b.className = 'bit'; b.style.background = pick(cols); b.style.left = x + 'px'; b.style.top = y + 'px'; pkO.appendChild(b); const a = rnd(-Math.PI, 0), d = rnd(60, 200) * spd; pkAnim(b, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 260}px) rotate(${rnd(-720, 720)}deg)`, opacity: 0 }], { duration: rnd(900, 1500), easing: 'cubic-bezier(.2,.6,.5,1)' }).then(() => b.remove()); } }
function pkSparks(x, y, col, n = 22, R = 160) { for (let i = 0; i < n; i++) { const s = document.createElement('div'); s.className = 'spk'; s.style.color = col; s.style.left = x + 'px'; s.style.top = y + 'px'; pkO.appendChild(s); const a = rnd(0, TAU), d = rnd(R * .4, R); pkAnim(s, [{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d - 4}px,${Math.sin(a) * d - 4}px) scale(.2)`, opacity: 0 }], { duration: rnd(600, 1200) }).then(() => s.remove()); } }
const ctr = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
// holographic tilt: cards follow your finger / the phone
let pkTiltOn = false; function pkTilt(e) { const cards = pkO.querySelectorAll('.pc.tilt'); cards.forEach(c => { const r = c.getBoundingClientRect(); const mx = clamp((e.clientX - r.left) / r.width, -.3, 1.3), my = clamp((e.clientY - r.top) / r.height, -.3, 1.3); c.style.setProperty('--mx', mx * 100 + '%'); c.style.setProperty('--my', my * 100 + '%'); c.style.setProperty('--h', Math.round(mx * 200 + my * 100)); if (!c.classList.contains('fly')) c.style.transform = `rotateY(${(mx - .5) * 18}deg) rotateX(${(.5 - my) * 14}deg)`; }); }
pkO.addEventListener('pointermove', pkTilt);
addEventListener('deviceorientation', e => { if (pkO.hidden || e.gamma == null) return; const r = innerWidth / 2, t = innerHeight / 2; pkTilt({ clientX: r + e.gamma * 8, clientY: t + (e.beta - 45) * 6 }); });
function openPack(gold, after) { if (pkBusy) return; const P = S.pk; if (gold ? !(P.gold > 0) : !(P.packs > 0)) return; if (gold) P.gold--; else P.packs--; S.save(); pkBusy = true; A.ac();
  if (pkO._ac) pkO._ac.abort(); pkO._ac = new AbortController(); const sig = { signal: pkO._ac.signal }; const res = rollPack(gold); const top = Math.max(...res.map(o => o.sk.r)); const RC = RAR[top].col; pkO.hidden = false; pkO.style.setProperty('--rc', '#ffdc78');
  pkO.innerHTML = `<div class="rays"></div><div class="burst"></div><div class="dim"></div><div class="skip">${T('הקשה כפולה = דילוג', 'Double-tap = skip')}</div>
  <div class="pw ${gold ? 'g' : ''}"><div class="pb"></div><div class="stk">${res.map((_, i) => `<div class="bkc" style="transform:translate(${(i - 1) * 2}px,${i * -2}px) rotate(${(i - 1) * 2}deg)">YAYA</div>`).join('')}</div>
  <div class="beam"></div><div class="pack ${gold ? 'g' : ''}"><div class="tp"></div><div class="ic">🏓</div><div class="lg">${gold ? 'GOLD<br>' : ''}PADDLE<br>PACK</div><div style="font-weight:900;font-size:12px;opacity:.85">YAYA ★ SMASH</div></div><div class="tl"><div class="rip"></div></div><div class="swh">👉</div></div>
  <div class="tip">${T('👉 החליקו על הפס כדי לקרוע!', '👉 Swipe across the strip to rip it!')}</div>`;
  const pw = pkO.querySelector('.pw'), pack = pw.querySelector('.pack'), rip = pw.querySelector('.rip'), burst = pkO.querySelector('.burst'), dim = pkO.querySelector('.dim'); let stage = 0, skip = false, prog = 0, sx = null, lastTick = 0;
  const flash = col => { burst.style.setProperty('--bc', col); burst.classList.remove('on'); void burst.offsetWidth; burst.classList.add('on'); };
  const setProg = p => { prog = clamp(p, 0, 1); rip.style.width = prog * 100 + '%'; pw.style.transform = `rotate(${Math.sin(prog * 40) * prog * 2}deg)`; if (performance.now() - lastTick > 45 && prog > 0) { lastTick = performance.now(); A.noise(.05, 'highpass', 2600 + prog * 2000, .9, .05); buzz(6); } };
  pw.addEventListener('pointerdown', e => { if (stage) return; sx = e.clientX; pw.style.animation = 'none'; pw.querySelector('.swh')?.remove(); });
  pkO.addEventListener('pointermove', e => { if (stage || sx == null) return; setProg(Math.abs(e.clientX - sx) / pw.offsetWidth * 1.25); if (prog >= .92) tear(); }, sig);
  pkO.addEventListener('pointerup', async () => { if (stage || sx == null) return; sx = null; if (prog > .3) tear(); else { // a plain tap: the strip rips by itself
      pw.style.animation = 'none'; const sw = pw.querySelector('.swh'); if (sw) sw.remove(); for (let k = 0; k <= 10 && !stage; k++) { setProg(k / 10); await pkWait(30); } tear(); } }, sig);
  pkO.addEventListener('dblclick', () => { skip = true; }, sig);
  // zig-zag tear between the strip and the body
  const zig = (() => { const pts = []; for (let i = 0; i <= 20; i++) pts.push([i * 5, 17 + (i % 2 ? -1.6 : 1.4) + rnd(-.5, .5)]); return pts; })();
  async function tear() { if (stage) return; stage = 1; pkO.querySelector('.tip').textContent = ''; const sw = pw.querySelector('.swh'); if (sw) sw.remove(); pw.querySelector('.tl').remove(); pw.style.animation = 'none'; pw.style.transform = '';
    const body = 'polygon(' + zig.map(([x, y]) => `${x}% ${y}%`).join(',') + ',100% 100%,0% 100%)', strip = 'polygon(0% 0%,100% 0%,' + zig.slice().reverse().map(([x, y]) => `${x}% ${y}%`).join(',') + ')';
    const st = pack.cloneNode(true); st.style.clipPath = strip; pw.appendChild(st); pack.style.clipPath = body; pack.querySelector('.tp').remove();
    A.noise(.45, 'highpass', 2000, .7, .16); buzz([20, 30, 40]); const [cx, cy, r] = ctr(pw); pkBits(cx, r.top + r.height * .17, gold ? ['#ffe08a', '#fff6c8', '#e8a82a'] : ['#c8b0ff', '#8ad8ff', '#ffffff'], 34);
    pkAnim(st, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(70%,-140%) rotate(38deg)', opacity: 0 }], { duration: 700 });
    // light pours out of the pack in the colour of the best card inside
    pkO.style.setProperty('--rc', RC); const beam = pw.querySelector('.beam'); A.tone(260, top >= 3 ? 1.6 : .9, 'sine', .06, 0, top >= 3 ? 1400 : 900);
    await pkAnim(beam, [{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'scaleY(.6)', opacity: .7, offset: .5 }, { transform: 'scaleY(1)', opacity: 1 }], { duration: skip ? 50 : top >= 3 ? 1300 : top >= 2 ? 950 : 650 });
    if (top >= 2 && !skip) { pw.style.animation = 'pkTrem .07s linear infinite'; await pkWait(top >= 3 ? 700 : 400); pw.style.animation = 'none'; }
    flash(RC); // cards slide up out of the opening
    const stk = pw.querySelector('.stk'); await pkAnim(stk, [{ transform: 'translateY(0)' }, { transform: 'translateY(-72%)' }], { duration: skip ? 50 : 650, easing: 'cubic-bezier(.3,1.2,.5,1)' }); A.noise(.2, 'bandpass', 1800, 1, .06);
    // move the stack into the hand, drop the empty pack
    const sr = stk.getBoundingClientRect(); const hand = document.createElement('div'); hand.className = 'hand'; hand.innerHTML = res.map((_, i) => `<div class="bkc" style="transform:translate(${(i - 1) * 2}px,${i * -2}px) rotate(${(i - 1) * 3}deg)">YAYA</div>`).join(''); pkO.appendChild(hand);
    const hr = hand.getBoundingClientRect(); pkAnim(hand, [{ transform: `translate(calc(-50% + ${sr.left + sr.width / 2 - (hr.left + hr.width / 2)}px),${sr.top + sr.height / 2 - (hr.top + hr.height / 2)}px) scale(${sr.width / hr.width})` }, { transform: 'translate(-50%,0) scale(1)' }], { duration: skip ? 50 : 600 }); stk.style.visibility = 'hidden';
    pkAnim(pw, [{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: 'translateY(70vh) rotate(14deg)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.5,0,.9,.6)' }).then(() => pw.remove());
    // empty slots where the drawn cards will land
    const deal = document.createElement('div'); deal.className = 'deal three'; deal.innerHTML = res.map(o => cardHTML(o.sk, o.dup ? `<span class="bd d">${T('כפול', 'Dup')} +${o.coins}🪙</span>` : `<span class="bd">${T('חדש!', 'NEW!')}</span>`)).join(''); pkO.insertBefore(deal, pkO.querySelector('.tip'));
    const slots = [...deal.querySelectorAll('.pc')]; slots.forEach(c => { c.classList.add('slot', 'up'); c.querySelector('.bd').style.display = 'none'; });
    await pkWait(skip ? 0 : 450); stage = 2; let n = 0; const tip = pkO.querySelector('.tip'); tip.textContent = T('👆 הקישו או החליקו כדי לשלוף קלף', '👆 Tap or swipe to draw a card');
    let drawing = false; const draw = async () => { if (drawing || n >= res.length) return; drawing = true; tip.textContent = ''; const i = n++; const o = res[i], slot = slots[i]; const backs = hand.querySelectorAll('.bkc'); const src = backs[backs.length - 1]; const s0 = src.getBoundingClientRect(); src.remove();
      const fly = slot.cloneNode(true); fly.classList.remove('slot', 'up'); fly.classList.add('fly'); fly.style.visibility = 'visible'; const t0 = slot.getBoundingClientRect(); fly.style.left = t0.left + 'px'; fly.style.top = t0.top + 'px'; fly.style.width = t0.width + 'px'; pkO.appendChild(fly);
      const from = `translate(${s0.left - t0.left}px,${s0.top - t0.top}px) scale(${s0.width / t0.width})`; pkSfx('flip');
      if (o.sk.r >= 3 && !skip) { // legendary: lights down, spotlight, slow spin with gold sparks
        dim.classList.add('on'); const cxw = innerWidth / 2 - t0.width / 2 - t0.left, cyw = innerHeight * .42 - t0.height / 2 - t0.top; const mid = `translate(${cxw}px,${cyw}px) scale(1.55)`;
        await pkAnim(fly, [{ transform: from }, { transform: mid }], { duration: 650 }); fly.classList.add('glo', 'shk'); A.noise(1.2, 'bandpass', 500, .7, .05, 0, 1600); await pkWait(900); fly.classList.remove('shk');
        fly.classList.add('up'); flash('#ffd84a'); pkSfx(3); buzz([40, 60, 120]); A.noise(2.2, 'bandpass', 900, .6, .14, 0, 1400); const [x, y] = [innerWidth / 2, innerHeight * .42]; for (let k = 0; k < 4; k++) setTimeout(() => pkSparks(x, y, k % 2 ? '#ffd84a' : '#fff6c8', 26, 220), k * 260);
        await pkAnim(fly, [{ transform: mid + ' rotateY(0)' }, { transform: mid + ' rotateY(360deg)' }], { duration: 1400, easing: 'cubic-bezier(.3,0,.3,1)' }); await pkWait(700); dim.classList.remove('on');
        await pkAnim(fly, [{ transform: mid }, { transform: 'translate(0,0) scale(1)' }], { duration: 500 }); }
      else { if (o.sk.r >= 2 && !skip) { fly.style.transform = from; fly.classList.add('shk', 'glo'); A.noise(.5, 'bandpass', 700, .8, .04, 0, 1500); await pkWait(550); fly.classList.remove('shk'); }
        const p = pkAnim(fly, [{ transform: from + ' rotate(-8deg)' }, { transform: `translate(${(s0.left - t0.left) * .4}px,${(s0.top - t0.top) * .4 - 60}px) scale(1.12) rotate(6deg)`, offset: .55 }, { transform: 'translate(0,0) scale(1) rotate(0)' }], { duration: skip ? 60 : 620 });
        setTimeout(() => { fly.classList.add('up'); }, skip ? 0 : 120); await p; await pkWait(skip ? 0 : 280); }
      const [x, y] = ctr(slot); flash(RAR[o.sk.r].col); if (o.sk.r < 3) pkSfx(o.sk.r); if (o.sk.r >= 1) pkSparks(x, y, RAR[o.sk.r].col, 10 + o.sk.r * 8, 90 + o.sk.r * 30);
      slot.classList.remove('slot'); slot.style.visibility = 'visible'; slot.querySelector('.bd').style.display = ''; if (o.sk.r >= 2) slot.classList.add('tilt'); fly.remove(); drawing = false;
      if (n >= res.length) { hand.remove(); setTimeout(done, skip ? 100 : 500); } else { if (skip) draw(); else tip.textContent = T('👆 עוד קלף!', '👆 Next card!'); } };
    pkO.onclick = () => { if (stage === 2) draw(); }; let hy = null; hand.addEventListener('pointerdown', e => hy = [e.clientX, e.clientY]); pkO.addEventListener('pointerup', e => { if (stage === 2 && hy && Math.hypot(e.clientX - hy[0], e.clientY - hy[1]) > 30) draw(); hy = null; }, sig);
    if (skip) draw(); else pkO.addEventListener('dblclick', () => { if (stage === 2) { skip = true; draw(); } }, sig); }
  function done() { stage = 3; const tip = pkO.querySelector('.tip'); if (tip) tip.remove(); const sk = pkO.querySelector('.skip'); if (sk) sk.remove(); const coins = res.reduce((a, o) => a + (o.coins || 0), 0);
    const sum = document.createElement('div'); sum.className = 'sum'; sum.textContent = (res.some(o => !o.dup) ? T('מחבטים חדשים נוספו לאוסף! ', 'New paddles added to your album! ') : '') + (coins ? `+${coins} 🪙` : ''); pkO.appendChild(sum);
    const row = document.createElement('div'); row.className = 'row'; const newBest = res.filter(o => !o.dup).sort((a, b) => b.sk.r - a.sk.r)[0];
    row.innerHTML = (newBest ? `<button class="p" data-a="eq">${T('השתמש ב', 'Use ')}${esc(newBest.sk.n)}</button>` : '') + (S.pk.packs > 0 ? `<button data-a="more">🎴 ${T('עוד חבילה', 'Another pack')} (${S.pk.packs})</button>` : '') + (S.pk.gold > 0 ? `<button class="g" data-a="gold">✨ ${T('חבילת זהב', 'Gold pack')} (${S.pk.gold})</button>` : '') + `<button data-a="x">${T('סגור', 'Close')}</button>`; pkO.appendChild(row);
    pkO.onclick = null; row.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; e.stopPropagation(); A.tone(760, .05, 'triangle', .05); const a = b.dataset.a; pkBusy = false;
      if (a === 'eq') { equipSkin(newBest.sk.id); toast(T('🏓 המחבט החדש בידיים שלך!', '🏓 Your new paddle is ready!')); closePk(after); }
      else if (a === 'more') openPack(false, after); else if (a === 'gold') openPack(true, after); else closePk(after); }; }
}
function closePk(after) { if (pkO._ac) pkO._ac.abort(); pkO.hidden = true; pkO.innerHTML = ''; pkBusy = false; if (!lkO.hidden) renderLocker(); after && after(); renderTitleSafe(); }
function renderTitleSafe() { if (state === 'title') renderTitle(); updEndPack(); }
function openLocker() { A.ac(); lkO.hidden = false; renderLocker(); }
function renderLocker() { const P = S.pk, own = SKINS.filter(s => P.own[s.id]).length, cur = curSkin(); const R = RAR[cur.r];
  lkO.innerHTML = `<div class="hd"><h2>🎴 ${T('המחבטים שלי', 'My paddles')} <small style="opacity:.7">${own}/${SKINS.length}</small></h2><span style="font-weight:900">🪙 ${S.coins}</span><button class="x" data-a="x">✕</button></div>
  <div class="cur"><img src="${padArt(cur)}" alt=""><div><b>${esc(skName(cur))}</b><span style="color:${R.col}">${R.n}</span><br><small style="opacity:.75">${T('הקישו על מחבט באוסף כדי לשחק איתו', 'Tap a paddle in the album to play with it')}</small></div></div>
  <div class="row">${P.packs > 0 ? `<button class="p" data-a="open">🎴 ${T('פתח חבילה', 'Open pack')} (${P.packs})</button>` : ''}${P.gold > 0 ? `<button class="g" data-a="gold">✨ ${T('פתח חבילת זהב', 'Open gold pack')} (${P.gold})</button>` : ''}<button data-a="buy">🎴 ${T('קנה חבילה', 'Buy pack')} ${PK_PRICE}🪙</button><button data-a="buyg">✨ ${T('חבילת זהב', 'Gold pack')} ${PKG_PRICE}🪙</button></div>
  <div class="grid">${SKINS.map(s => { const o = !!P.own[s.id], RR = RAR[s.r]; return `<button class="it ${o ? '' : 'lk'} ${S.pk.eq === s.id ? 'on' : ''}" style="--rc:${RR.col}" data-s="${s.id}"><img src="${padArt(s)}" alt="">${o ? '' : '<span class="q">?</span>'}<span>${o ? esc(skName(s)) : RR.n}</span></button>`; }).join('')}</div>
  <div class="odds">${T('זוכים בחבילות מניצחונות, טורנירים ואתגרים. סיכוי לכל קלף: רגיל 60% · נדיר 28% · אפי 10% · אגדי 2%. חבילת זהב: נדיר 55% · אפי 35% · אגדי 10%, ולפחות קלף אפי אחד. מחבט כפול = מטבעות.', 'Win packs from victories, tournaments and challenges. Odds per card: Common 60% · Rare 28% · Epic 10% · Legendary 2%. Gold pack: Rare 55% · Epic 35% · Legendary 10%, at least one Epic. Duplicates turn into coins.')}</div>`;
  lkO.onclick = e => { const b = e.target.closest('[data-a],[data-s]'); if (!b) return; A.tone(760, .05, 'triangle', .05);
    if (b.dataset.s) { const s = SK[b.dataset.s]; if (!P.own[s.id]) { toast(T('🔒 עוד לא באוסף – פתחו חבילות!', '🔒 Not in your album yet – open packs!')); return; } equipSkin(s.id); renderLocker(); return; }
    const a = b.dataset.a; if (a === 'x') { lkO.hidden = true; renderTitleSafe(); }
    else if (a === 'open') openPack(false); else if (a === 'gold') openPack(true);
    else if (a === 'buy' || a === 'buyg') { const pr = a === 'buy' ? PK_PRICE : PKG_PRICE; if (S.coins < pr) { toast(T('אין מספיק מטבעות – נצחו עוד משחקים 🪙', 'Not enough coins – win more matches 🪙')); return; } S.coins -= pr; givePack(a === 'buyg'); A.tone(988, .12, 'triangle', .06); renderLocker(); openPack(a === 'buyg'); } }; }
// title chip + end-of-match pack button
(() => { const tr = document.querySelector('#title .trow'); if (!tr || $('lkBtn')) return; const b = document.createElement('button'); b.className = 'chip'; b.id = 'lkBtn'; b.style.cssText = 'position:relative;background:linear-gradient(135deg,#ffd84a,#ff8a1f);color:#2a1200'; tr.insertBefore(b, tr.firstChild); b.onclick = () => openLocker(); })();
function updLkBtn() { const b = $('lkBtn'); if (!b) return; const n = (S.pk.packs || 0) + (S.pk.gold || 0); b.innerHTML = `🎴 ${T('מחבטים', 'Paddles')}` + (n ? ` <span style="position:absolute;top:-6px;inset-inline-end:-6px;background:#ff2a4a;color:#fff;border-radius:99px;min-width:20px;height:20px;font-size:12px;display:grid;place-items:center;padding:0 5px;box-shadow:0 2px 6px rgba(0,0,0,.4)">${n}</span>` : ''); }
function updEndPack() { const card = document.querySelector('#endSheet .card'); if (!card) return; let b = $('ePack'); const n = (S.pk.packs || 0) + (S.pk.gold || 0); if (!n) { if (b) b.remove(); return; } if (!b) { b = document.createElement('button'); b.id = 'ePack'; b.className = 'btn'; b.style.cssText = 'width:100%;margin-top:10px;background:linear-gradient(135deg,#ffd84a,#ff8a1f);color:#2a1200;box-shadow:0 5px 0 #8a3a04'; card.appendChild(b); b.onclick = () => openPack(!(S.pk.packs > 0)); } b.textContent = `🎴 ${T('פתחו חבילת מחבטים', 'Open a paddle pack')} (${n})`; }

/* ================= VENUES picker ================= */
(() => { const pan = document.querySelector('#title .tpan'); if (!pan || $('venRow')) return; const r = document.createElement('div'); r.id = 'venRow'; r.className = 'opt'; pan.insertBefore(r, $('goBtn')); r.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; A.ac(); const v = VEN.find(v => v.k === b.dataset.v); if (!venOpen(v)) { toast(`🔒 ${T('נפתח אחרי', 'Unlocks after')} ${v.need} ${T('ניצחונות', 'wins')} (${S.wins}/${v.need})`); return; } A.tone(700, .05, 'triangle', .05); S.venue = v.k; S.save(); setVenue(v.k); renderVen(); }; })();
function renderVen() { const r = $('venRow'); if (!r) return; r.innerHTML = VEN.map(v => { const op = venOpen(v); return `<button class="${S.venue === v.k || (!S.venue && v.k === 'arena') ? 'on' : ''} ${op ? '' : 'lk'}" data-v="${v.k}">${v.e} ${v.n}<small>${op ? '' : '🔒 ' + v.need + ' ' + T('ניצחונות', 'wins')}</small></button>`; }).join(''); }

/* ================= PADDLE CHALLENGE: after a quick match – win one more short match to earn a rare paddle ================= */
let PCH = null;
const pcCss = document.createElement('style'); pcCss.textContent = `
#pcO{position:fixed;inset:0;z-index:71;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff;text-align:center;padding:max(14px,env(safe-area-inset-top)) 16px max(14px,env(safe-area-inset-bottom));background:radial-gradient(circle at 50% 40%,rgba(90,40,200,.95),rgba(6,4,20,.97) 62%);overflow:hidden}
#pcO[hidden]{display:none}
#pcO .rays{position:absolute;left:50%;top:40%;width:180vmax;height:180vmax;margin:-90vmax 0 0 -90vmax;background:repeating-conic-gradient(from 0deg,rgba(255,210,90,.1) 0 7deg,transparent 7deg 18deg);animation:pkSpin 18s linear infinite;pointer-events:none}
#pcO h2{margin:0;font-size:clamp(26px,7vw,40px);font-weight:900;font-style:italic;color:#ffd84a;text-shadow:0 3px 0 #7a3a00,0 0 24px rgba(255,200,60,.6);animation:pcPop .5s cubic-bezier(.3,1.6,.5,1) both;position:relative}
@keyframes pcPop{from{transform:scale(.3) rotate(-8deg);opacity:0}}
#pcO .pc{width:min(42vw,190px);animation:pcFloat 2.6s ease-in-out infinite;position:relative}
#pcO .pc .in{transform:rotateY(180deg)}
@keyframes pcFloat{50%{transform:translateY(-8px) rotate(2deg)}}
#pcO p{margin:0;font-weight:800;font-size:16px;line-height:1.4;max-width:420px;position:relative}
#pcO .vs{font-weight:900;font-size:15px;background:rgba(255,255,255,.12);padding:6px 14px;border-radius:99px;position:relative}
#pcO .row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;position:relative}
#pcO .row button{height:52px;padding:0 22px;border-radius:999px;border:0;font:inherit;font-weight:900;font-size:17px;color:#fff;background:rgba(255,255,255,.14)}
#pcO .row button.p{background:linear-gradient(180deg,#ffd45a,#ff8a1f);color:#2a1200;box-shadow:0 5px 0 #8a3a04;animation:pkPulse 1.2s ease-in-out infinite}
@media (orientation:landscape) and (max-height:520px){#pcO .pc{width:min(26vh,130px)}#pcO{gap:6px}}`; document.head.appendChild(pcCss);
const pcO = document.createElement('div'); pcO.id = 'pcO'; pcO.hidden = true; document.body.appendChild(pcO); pcO.addEventListener('pointerdown', e => e.stopPropagation());
function pchPrize() { const own = S.pk.own; let pool = SKINS.filter(s => !own[s.id] && s.r === (Math.random() < .7 ? 1 : 2)); if (!pool.length) pool = SKINS.filter(s => !own[s.id] && s.r >= 1); if (!pool.length) pool = SKINS.filter(s => !own[s.id]); return pool.length ? pick(pool) : null; }
function pchOffer() { if (S.mode !== 'cpu' || state !== 'done') return; const sk = pchPrize(); if (!sk) return; const o = OPP[(Math.random() * OPP.length) | 0]; const R0 = RAR[sk.r];
  pcO.innerHTML = `<div class="rays"></div><h2>⚡ ${T('אתגר מחבט!', 'Paddle challenge!')}</h2>${cardHTML(sk, '')}<p>${T('נצחו במשחק אחד עד 5 וזכו במחבט ה', 'Win one match to 5 and the ')}<span style="color:${R0.col}">${R0.n}</span> ${T('', 'paddle')} <b>${esc(skName(sk))}</b> ${T('שלכם!', 'is yours!')}</p><div class="vs">${o[1]} ${esc(o[0])} · ${LV[S.lvl].n}</div><div class="row"><button class="p" data-a="go">🔥 ${T('אני בפנים!', 'I’m in!')}</button><button data-a="no">${T('לא עכשיו', 'Not now')}</button></div>`;
  pcO.querySelector('.pc').classList.add('up', 'tilt'); pcO.hidden = false; A.tone(660, .15, 'triangle', .07); A.tone(990, .25, 'triangle', .07, .12); buzz(30);
  pcO.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; A.ac(); pcO.hidden = true; if (b.dataset.a === 'go') { PCH = { sk, o }; $('endSheet').hidden = true; startGame(); } }; }
function pchResult(won) { const c = PCH; PCH = null; if (!c) return; if (!won) { setTimeout(() => toast(T('😅 המחבט חמק הפעם – אתגר חדש יופיע אחרי המשחק הבא', '😅 The paddle got away – a new challenge comes after your next match')), 900); return; }
  S.pk.own[c.sk.id] = 1; S.save(); const R0 = RAR[c.sk.r];
  setTimeout(() => { pcO.innerHTML = `<div class="rays"></div><h2>🏆 ${T('זכיתם במחבט!', 'You won the paddle!')}</h2>${cardHTML(c.sk, `<span class="bd">${T('חדש!', 'NEW!')}</span>`)}<p><b>${esc(skName(c.sk))}</b> · <span style="color:${R0.col}">${R0.n}</span></p><div class="row"><button class="p" data-a="eq">🏓 ${T('שחקו איתו עכשיו', 'Use it now')}</button><button data-a="x">${T('סגור', 'Close')}</button></div>`;
    const card = pcO.querySelector('.pc'); card.classList.add('tilt'); pcO.hidden = false; setTimeout(() => { card.classList.add('up'); pkSfx(c.sk.r); confetti(); buzz([40, 60, 90]); }, 500);
    pcO.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; pcO.hidden = true; if (b.dataset.a === 'eq') { equipSkin(c.sk.id); toast(T('🏓 המחבט החדש בידיים שלך!', '🏓 Your new paddle is ready!')); } }; }, 1200); }

/* ================= BOOT ================= */
$('pauseBtn').innerHTML = ICO.pause('#ffffff'); $('homeT').innerHTML = ICO.home('#ffffff'); soundButton('sndBtn', S, A, '#1c2240'); qualityButton('qBtn', S); hubButtons(['homeT'], A);
$('pauseBtn').onclick = () => pause(); $('pGo').onclick = () => resume(); $('pMenu').onclick = () => { $('pauseSheet').hidden = true; showTitle(); }; $('eMenu').onclick = () => { $('endSheet').hidden = true; showTitle(); };
$('pT').textContent = T('הפסקה', 'Paused'); $('pMenu').textContent = T('תפריט', 'Menu'); $('pGo').textContent = T('המשך ▶', 'Resume ▶'); $('eMenu').textContent = T('תפריט', 'Menu');
$('helpBtn').textContent = T('❓ איך משחקים', '❓ How to play'); $('helpBtn').onclick = () => { A.ac(); showHelp(); }; $('hX').textContent = T('הבנתי! 🏓', 'Got it! 🏓'); $('hX').onclick = () => $('helpSheet').hidden = true; $('hT').textContent = T('איך משחקים', 'How to play');
$('hB').innerHTML = T('☝️ <b>המחבט זז עם האצבע</b> – שימו אותו מול הכדור.<br>🎯 <b>הכיוון של ההחלקה = לאן הכדור טס</b>: החליקו ישר, אלכסון שמאלה או אלכסון ימינה – הכדור נוחת בדיוק לשם (העיגול הצהוב מראה איפה).<br>🐢 <b>החלקה איטית</b> = כדור גבוה ורך (לוב).<br>⚡ <b>החלקה מהירה</b> = מכה חזקה ושטוחה; על כדור גבוה = סמאש!<br>⬇️ <b>החלקה למטה</b> = חיתוך עם ספין אחורי.<br>✋ <b>מחבט עומד</b> = חסימה רכה.<br>🎾 הגשה: החליקו למעלה כשהכדור מעל המחבט.<br>⚠️ מכה מהירה מדי עלולה לעוף החוצה!',
  '☝️ <b>The paddle follows your finger</b> – put it in front of the ball.<br>🎯 <b>The direction of your swipe = where the ball goes</b>: swipe straight, diagonally left or right – the ball lands exactly there (the yellow ring shows where).<br>🐢 <b>Slow swipe</b> = high soft ball (lob).<br>⚡ <b>Fast swipe</b> = hard flat shot; on a high ball = SMASH!<br>⬇️ <b>Swipe down</b> = chop with backspin.<br>✋ <b>Still paddle</b> = soft block.<br>🎾 Serve: swipe up while the ball floats over your paddle.<br>⚠️ Swipe too fast and the ball may fly out!') + '<br>' + T('🎾 <b>4 סוגי הגשה</b>: 🚀 מהירה, 🪶 קצרה, 🌀 סיבוב צד, 💫 טופספין – הגשה טובה מבלבלת את היריב והוא מחזיר כדור גבוה. אז החליקו מהר = 💥 סמאש!', '🎾 <b>4 serve types</b>: 🚀 Fast, 🪶 Short, 🌀 Sidespin, 💫 Topspin – a tricky serve makes the opponent pop the ball up. Then swipe fast = 💥 SMASH!');
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
setVenue(S.venue || 'arena'); if (window.__testGift && !S.pk.tg) { S.pk.tg = 1; givePack(false, 4); givePack(true, 2); S.coins += 600; S.save(); }
setTimeout(() => { E.resize(); showTitle(); $('loading').hidden = true; $('coinTxt').textContent = S.coins; requestAnimationFrame(loop); window.__pongOK = true; }, 30);
window.__pong = { serveSolve, simulate, playerServe, SWG, get state() { return state; }, set state(v) { state = v; }, B, PP, OP, get M() { return M; }, get CH() { return CH; }, startGame, LV, S, playerShot, swipe, PT, camera, solveShot, landing, endMatch };
Object.assign(window.__pong, { VG, equipSkin, openPack, givePack, setVenue, openLocker, SKINS, rollPack, get pp() { return pp; } });
