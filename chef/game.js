import { THREE, $, V3, C, clamp, lerp, rnd, T, store, engine, studioEnv, std, cnv, ctex, particles, CONFETTI, audio, toast, ICO, hubButtons, soundButton, qualityButton, starsHTML } from '../lib/kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* Busy Bistro – an Italian trattoria. You are the waiter: pick ready dishes from the kitchen pass,
   bring each one to the guest whose bubble shows it, clear the plates, and climb from trainee to maître d'. */
const S = store('bistro-save', { lv: 0, stars: {}, xp: 0, tut: 0, coins: 0 });
const E = engine(S, { fov: 34, bloom: [.25, .5, 1.3], exposure: 1.05, bg: '#3a1e14' });
const { scene, camera, renderer } = E; studioEnv(E, '#fff1dc', '#8a5a3a', .4);
const A = audio(S); const FX = particles(E, 700);
const NLV = 30;

/* ---------- menu ---------- */
const DISH = [
  ['pizza', '🍕', 'פיצה', 'Pizza'], ['pasta', '🍝', 'ספגטי', 'Spaghetti'], ['salad', '🥗', 'סלט', 'Salad'], ['brus', '🥖', 'ברוסקטה', 'Bruschetta'], ['soup', '🥣', 'מינסטרונה', 'Minestrone'],
  ['wine', '🍷', 'יין', 'Wine'], ['tira', '🍰', 'טירמיסו', 'Tiramisu'], ['risotto', '🍚', 'ריזוטו', 'Risotto'], ['steak', '🥩', 'סטייק', 'Steak'], ['gelato', '🍨', 'ג׳לטו', 'Gelato'],
  ['capp', '☕', 'קפוצ׳ינו', 'Cappuccino'], ['shrimp', '🍤', 'שרימפס', 'Shrimp'], ['ravioli', '🥟', 'רביולי', 'Ravioli'], ['lemon', '🍋', 'לימונדה', 'Lemonade'], ['cheese', '🧀', 'מגש גבינות', 'Cheese board'],
  ['panna', '🍮', 'פנה קוטה', 'Panna cotta'], ['olive', '🫒', 'אנטיפסטי', 'Antipasti']].map(([id, e, he, en]) => ({ id, e, n: T(he, en) }));
const RANKS = [
  { at: 0, n: T('מלצר מתלמד', 'Trainee waiter'), e: '🎓', cap: 2, spd: 3.3, vest: null, apron: '#e8dcc0', tie: null },
  { at: 5, n: T('מלצר', 'Waiter'), e: '🍽️', cap: 2, spd: 3.8, vest: null, apron: '#1c1c22', tie: '#1c1c22' },
  { at: 10, n: T('מלצר בכיר', 'Senior waiter'), e: '⭐', cap: 3, spd: 4.1, vest: '#b0202a', apron: '#1c1c22', tie: '#1c1c22' },
  { at: 17, n: T('אחראי משמרת', 'Head waiter'), e: '🏅', cap: 4, spd: 4.4, vest: '#5a1a2a', apron: '#1c1c22', tie: '#e8b830' },
  { at: 24, n: T('מאטרד׳', 'Maître d’'), e: '👑', cap: 5, spd: 4.8, vest: '#14141a', apron: '#14141a', tie: '#e8b830' }];
const rankOf = lv => { let r = 0; RANKS.forEach((R, i) => { if (lv >= R.at) r = i; }); return r; };
function level(i) { const f = i / (NLV - 1); return { i, f, tables: Math.min(8, 2 + Math.floor(i / 2)), menu: Math.min(DISH.length, 3 + i), patience: lerp(58, 21, Math.pow(f, .85)), every: lerp(15, 4.6, Math.pow(f, .8)), cook: lerp(3.2, 2.6, f), eat: lerp(9, 7, f), goal: 4 + Math.round(i * 1.05), fill: lerp(.45, .95, f), door: lerp(30, 16, f), tags: i < 3 }; }

/* ---------- room layout (x right, z toward the camera) ---------- */
const ROWZ = [-7.6, -4.2, -.8, 2.6], COLX = [-3.2, 3.2];
const SLOT = [[0, 2, 4], [1, 2, 2], [0, 1, 2], [1, 1, 6], [0, 3, 4], [1, 3, 4], [0, 0, 8], [1, 0, 6]].map(([c, r, n], k) => ({ k, x: COLX[c], z: ROWZ[r], n, side: c ? 1 : -1 }));
const PASSZ = 4.85, PASSX = i => -4.1 + i * 1.12, PITX = 4.6, DOOR = V3(0, 0, -10.4);
SLOT.forEach(s => { s.len = s.n / 2 * .95 + .5; s.inner = s.x - s.side * s.len / 2; s.stand = V3(s.inner - s.side * .45, 0, s.z); s.chairs = []; for (let i = 0; i < s.n / 2; i++) for (const sd of [-1, 1]) s.chairs.push({ x: s.x - s.len / 2 + .5 + i * .95 - .0 + .0, z: s.z + sd * .98, face: -sd }); s.chairs.sort((a, b) => Math.abs(a.x - s.inner) - Math.abs(b.x - s.inner)); });

/* ---------- materials / helpers ---------- */
const MC = {}; const M = (c, o) => MC[c + (o ? JSON.stringify(o) : '')] || (MC[c + (o ? JSON.stringify(o) : '')] = std(c, Object.assign({ roughness: .65 }, o || {})));
const G = { body: new THREE.CapsuleGeometry(.22, .3, 4, 12), dress: new THREE.ConeGeometry(.34, .5, 16, 1, true), head: new THREE.SphereGeometry(.26, 20, 14), hair: new THREE.SphereGeometry(.275, 18, 10, 0, Math.PI * 2, 0, Math.PI * .52), hairL: new THREE.CapsuleGeometry(.2, .3, 4, 10), eye: new THREE.SphereGeometry(.045, 8, 6), mouth: new THREE.TorusGeometry(.06, .016, 6, 12, Math.PI), arm: new THREE.CapsuleGeometry(.065, .26, 3, 8), hand: new THREE.SphereGeometry(.075, 8, 6), leg: new THREE.CapsuleGeometry(.075, .26, 3, 8), shoe: new THREE.SphereGeometry(.09, 8, 6), cap: new THREE.SphereGeometry(.285, 16, 8, 0, Math.PI * 2, 0, Math.PI * .45), brim: new THREE.CylinderGeometry(.42, .42, .03, 20), crown: new THREE.CylinderGeometry(.22, .25, .2, 18), beret: new THREE.SphereGeometry(.3, 16, 8), glass: new THREE.TorusGeometry(.075, .014, 6, 16), tie: new THREE.BoxGeometry(.07, .26, .03), bow: new THREE.ConeGeometry(.06, .12, 8), apron: new THREE.CylinderGeometry(.25, .32, .46, 16, 1, true, -1.1, 2.2), vest: new THREE.CylinderGeometry(.235, .235, .36, 16, 1, true, -1.2, 2.4), chefHat: new THREE.CylinderGeometry(.2, .17, .32, 16), puff: new THREE.SphereGeometry(.24, 14, 10) };
const SKIN = ['#f6d0b0', '#e8b890', '#c88a60', '#8a5a3a', '#5a3a26', '#f2c3a0'], HAIR = ['#2a1a10', '#5a3a1a', '#c8a050', '#8a2a10', '#1a1a1a', '#d8d0c8', '#7a4a2a'];
const OUT = [{ shirt: '#3a6ad8', pants: '#2a2a3a' }, { shirt: '#ff8ab0', dress: 1 }, { shirt: '#2a2a32', pants: '#2a2a32', tie: '#c82030' }, { shirt: '#f4d03a', pants: '#3a5a8a' }, { shirt: '#3ab08a', dress: 1 }, { shirt: '#ffffff', pants: '#7a5a3a', tie: '#2a4a9a' },
  { shirt: '#9a3ad8', dress: 1 }, { shirt: '#e85a2a', pants: '#1a2a4a' }, { shirt: '#5ad0ff', pants: '#ffffff' }, { shirt: '#2a5a3a', pants: '#c8b080', tie: '#e8c040' }, { shirt: '#ff5a5a', dress: 1 }, { shirt: '#8a8a94', pants: '#2a2a32', tie: '#1a1a1a' }];
function person(o = {}) { const g = new THREE.Group(), skin = M(o.skin || '#f2c3a0', { roughness: .5 }), shirt = M(o.shirt || '#ffffff');
  const body = new THREE.Mesh(G.body, shirt); body.position.y = .62; g.add(body);
  if (o.dress) { const d = new THREE.Mesh(G.dress, M(o.shirt, { side: THREE.DoubleSide })); d.position.y = .42; g.add(d); }
  const head = new THREE.Group(); head.position.y = 1.12; g.add(head); head.add(new THREE.Mesh(G.head, skin));
  if (o.hair) { const h = new THREE.Mesh(G.hair, M(o.hair, { roughness: .85 })); h.rotation.x = -.3; head.add(h); if (o.long) { const l = new THREE.Mesh(G.hairL, h.material); l.position.set(0, -.12, -.12); head.add(l); } }
  if (o.hat === 'cap') { const c = new THREE.Mesh(G.cap, M(o.hatC || '#2a4a9a')); c.rotation.x = -.2; head.add(c); }
  else if (o.hat === 'fedora') { const b = new THREE.Mesh(G.brim, M(o.hatC || '#3a2a1a')); b.position.y = .16; head.add(b); const c = new THREE.Mesh(G.crown, b.material); c.position.y = .27; head.add(c); }
  else if (o.hat === 'beret') { const c = new THREE.Mesh(G.beret, M(o.hatC || '#b02030')); c.scale.set(1, .35, 1); c.position.set(.04, .2, 0); c.rotation.z = -.2; head.add(c); }
  else if (o.hat === 'chef') { const c = new THREE.Mesh(G.chefHat, M('#ffffff')); c.position.y = .32; head.add(c); const p = new THREE.Mesh(G.puff, c.material); p.scale.set(1, .6, 1); p.position.y = .5; head.add(p); }
  const eyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(G.eye, M('#15131a', { roughness: .2 })); e.position.set(s * .095, .03, .235); head.add(e); eyes.push(e); if (o.glasses) { const gl = new THREE.Mesh(G.glass, M(o.glasses)); gl.position.set(s * .095, .03, .25); head.add(gl); } }
  const mouth = new THREE.Mesh(G.mouth, M('#6a1a24')); mouth.position.set(0, -.08, .24); mouth.rotation.z = Math.PI; head.add(mouth);
  if (o.tie) { const t = new THREE.Mesh(G.tie, M(o.tie)); t.position.set(0, .7, .215); t.rotation.x = -.12; g.add(t); }
  if (o.bow) for (const s of [-1, 1]) { const b = new THREE.Mesh(G.bow, M(o.bow, { roughness: .3 })); b.rotation.z = s * Math.PI / 2; b.position.set(s * .06, .88, .2); g.add(b); }
  if (o.vest) { const v = new THREE.Mesh(G.vest, M(o.vest, { side: THREE.DoubleSide })); v.position.y = .66; g.add(v); }
  if (o.apron) { const a = new THREE.Mesh(G.apron, M(o.apron, { side: THREE.DoubleSide, roughness: .8 })); a.position.y = .3; g.add(a); }
  const arms = []; for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * .25, .84, 0); const m = new THREE.Mesh(G.arm, shirt); m.position.y = -.17; a.add(m); const h = new THREE.Mesh(G.hand, skin); h.position.y = -.36; a.add(h); a.rotation.z = s * .18; g.add(a); arms.push(a); }
  const legs = []; for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * .1, .36, 0); const m = new THREE.Mesh(G.leg, M(o.dress ? o.skin || '#f2c3a0' : o.pants || '#2a2a3a')); m.position.y = -.15; l.add(m); const sh = new THREE.Mesh(G.shoe, M(o.shoe || '#2a1a14', { roughness: .4 })); sh.scale.set(1, .6, 1.4); sh.position.set(0, -.32, .04); l.add(sh); g.add(l); legs.push(l); }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return { g, head, eyes, mouth, arms, legs, ph: Math.random() * 9, mood: 0 }; }
function setMood(P, m) { P.mood = m; P.mouth.rotation.z = m < 0 ? 0 : Math.PI; P.mouth.position.y = m < 0 ? -.11 : -.08; P.mouth.scale.setScalar(m > 0 ? 1.4 : 1); }
function randGuest() { const o = Object.assign({}, OUT[(Math.random() * OUT.length) | 0]); o.skin = SKIN[(Math.random() * SKIN.length) | 0]; o.hair = HAIR[(Math.random() * HAIR.length) | 0]; o.long = o.dress ? Math.random() < .8 : Math.random() < .15;
  const h = Math.random(); if (h < .12) { o.hat = 'cap'; o.hatC = ['#2a4a9a', '#c83a2a', '#2a8a4a'][(Math.random() * 3) | 0]; } else if (h < .2) o.hat = 'fedora'; else if (h < .28) { o.hat = 'beret'; o.hatC = ['#b02030', '#1a1a2a', '#3a6a9a'][(Math.random() * 3) | 0]; }
  if (Math.random() < .18) o.glasses = '#1a1a1a'; if (Math.random() < .12) o.bow = '#c82030'; return o; }

/* emoji sprite textures */
const ETX = {}; function emojiTex(e) { if (ETX[e]) return ETX[e]; const c = cnv(128, 128), g = c.getContext('2d'); g.font = '96px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 64, 72); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return ETX[e] = t; }
const G_PLATE = new THREE.CylinderGeometry(.24, .18, .05, 22), M_PLATE = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .2, clearcoat: .6 }), G_CRUMB = new THREE.CircleGeometry(.13, 12), M_CRUMB = M('#b07a4a', { roughness: 1 });
function plate(dish, dirty) { const g = new THREE.Group(); const p = new THREE.Mesh(G_PLATE, M_PLATE); p.castShadow = true; g.add(p);
  if (dirty) { const c = new THREE.Mesh(G_CRUMB, M_CRUMB); c.rotation.x = -Math.PI / 2; c.position.y = .03; c.scale.set(1, .7, 1); g.add(c); }
  else if (dish) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(dish.e), depthWrite: false })); s.scale.setScalar(.46); s.position.y = .24; g.add(s); }
  return g; }

/* ---------- build the trattoria ---------- */
const hemi = new THREE.HemisphereLight(C('#fff0dc'), C('#7a4a2a'), .55); scene.add(hemi);
const key = new THREE.DirectionalLight(C('#ffe8c8'), 2.1); key.position.set(-6, 16, 8); key.castShadow = true; key.shadow.mapSize.set(E.q === 'ultra' ? 2048 : 1024, E.q === 'ultra' ? 2048 : 1024); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 12, bottom: -12, near: 1, far: 50 }); key.shadow.bias = -.0006; key.shadow.normalBias = .03; scene.add(key);
const room = new THREE.Group(); scene.add(room);
function tiles(a, b, n) { const c = cnv(256, 256), g = c.getContext('2d'); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); g.strokeStyle = 'rgba(80,40,20,.25)'; g.lineWidth = 3; g.strokeRect(x * 64, y * 64, 64, 64); } return ctex(c, n, n * 1.4); }
function brick() { const c = cnv(256, 128), g = c.getContext('2d'); g.fillStyle = '#e8c8a0'; g.fillRect(0, 0, 256, 128); for (let r = 0; r < 4; r++) for (let k = -1; k < 5; k++) { const x = k * 64 + (r % 2) * 32; g.fillStyle = ['#c8683a', '#b85a30', '#d8784a'][(r + k + 9) % 3]; g.fillRect(x + 2, r * 32 + 2, 60, 28); } return ctex(c, 6, 2); }
const cloth = (() => { const c = cnv(128, 128), g = c.getContext('2d'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#ffffff' : '#d8283a'; g.fillRect(x * 16, y * 16, 16, 16); } const t = ctex(c, 1, 1); return t; })();
const M_CLOTH = new THREE.MeshStandardMaterial({ map: cloth, roughness: .8 }), M_WOOD = M('#7a4a26', { roughness: .6 }), M_WOOD2 = M('#5a3418', { roughness: .7 });
function buildRoom() {
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(13, 18.5), new THREE.MeshStandardMaterial({ map: tiles('#e8c8a0', '#c8683a', 6), roughness: .45 })); fl.rotation.x = -Math.PI / 2; fl.position.z = -1.6; fl.receiveShadow = true; room.add(fl);
  const wm = new THREE.MeshStandardMaterial({ map: brick(), roughness: .9 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(13, 3.2, .3), wm); back.position.set(0, 1.6, -10.9); back.receiveShadow = true; room.add(back);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(.3, 1.4, 18.5), wm); w.position.set(s * 6.55, .7, -1.6); w.receiveShadow = true; room.add(w); }
  // arched entrance
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, .32), M('#3a1e0e')); door.position.set(0, 1.2, -10.85); room.add(door); const arch = new THREE.Mesh(new THREE.TorusGeometry(1.15, .14, 8, 20, Math.PI), M('#e8d8b0')); arch.position.set(0, 2.4, -10.7); room.add(arch);
  const mat = new THREE.Mesh(new THREE.BoxGeometry(2, .02, 1), M('#8a1a2a')); mat.position.set(0, .01, -9.9); room.add(mat);
  // menu board & paintings on the back wall
  const mb = cnv(256, 160), mg = mb.getContext('2d'); mg.fillStyle = '#1e2a22'; mg.fillRect(0, 0, 256, 160); mg.strokeStyle = '#b08a4a'; mg.lineWidth = 10; mg.strokeRect(5, 5, 246, 150); mg.fillStyle = '#fff'; mg.font = 'bold 30px serif'; mg.textAlign = 'center'; mg.fillText('TRATTORIA', 128, 50); mg.font = '20px serif'; ['Pizza · Pasta', 'Vino · Dolci'].forEach((t, i) => mg.fillText(t, 128, 90 + i * 30));
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshStandardMaterial({ map: ctex(mb, 1, 1), roughness: .8 })); b.position.set(s * 3.6, 2.1, -10.74); room.add(b); }
  // plants & lamps
  for (const [x, z] of [[-5.9, -10], [5.9, -10], [-5.9, 4.2], [5.9, 1]]) { const pot = new THREE.Mesh(new THREE.CylinderGeometry(.32, .24, .5, 14), M('#b8582a')); pot.position.set(x, .25, z); pot.castShadow = true; room.add(pot); for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 8), M(['#3a8a3a', '#2a7a32', '#4a9a3a'][k % 3])); l.position.set(x + rnd(-.25, .25), .75 + k * .14, z + rnd(-.25, .25)); l.castShadow = true; room.add(l); } }
  // kitchen pass counter + kitchen behind
  const ctr = new THREE.Mesh(new RoundedBoxGeometry(9.6, .9, .9, 2, .08), M('#9aa4b0', { metalness: .7, roughness: .3 })); ctr.position.set(-.6, .45, 5.75); ctr.castShadow = ctr.receiveShadow = true; room.add(ctr);
  const top = new THREE.Mesh(new THREE.BoxGeometry(9.7, .06, 1), M('#d8dde4', { metalness: .8, roughness: .2 })); top.position.set(-.6, .93, 5.75); room.add(top);
  const heat = new THREE.Mesh(new THREE.BoxGeometry(9.4, .08, .5), new THREE.MeshBasicMaterial({ color: C('#ffb060').multiplyScalar(1.6) })); heat.position.set(-.6, 2.1, 5.75); room.add(heat);
  const kf = new THREE.Mesh(new THREE.PlaneGeometry(13, 3), new THREE.MeshStandardMaterial({ map: tiles('#f4f4f4', '#d8dde4', 3), roughness: .4 })); kf.rotation.x = -Math.PI / 2; kf.position.set(0, .005, 7.7); room.add(kf);
  const stove = new THREE.Mesh(new THREE.BoxGeometry(3, .9, .9), M('#3a3a42', { metalness: .6, roughness: .4 })); stove.position.set(1, .45, 8.1); room.add(stove);
  // pit (dish washing station)
  const sink = new THREE.Mesh(new RoundedBoxGeometry(1.3, .95, .9, 2, .08), M('#5aa0e0', { metalness: .3, roughness: .4 })); sink.position.set(PITX + .2, .48, 5.75); sink.castShadow = true; room.add(sink);
  const sb = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex('🧽'), depthWrite: false })); sb.scale.setScalar(.7); sb.position.set(PITX + .2, 1.5, 5.75); room.add(sb);
  for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(G_PLATE, M_PLATE); p.position.set(PITX + .2, .98 + k * .05, 5.75); room.add(p); }
}
/* tables */
const tables = SLOT.map(s => { const g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.visible = false; room.add(g);
  const top = new THREE.Mesh(new RoundedBoxGeometry(s.len, .1, 1.15, 2, .04), M_WOOD); top.position.y = .78; top.castShadow = top.receiveShadow = true; g.add(top);
  const cl = new THREE.Mesh(new THREE.BoxGeometry(s.len - .2, .012, .7), M_CLOTH); cl.position.y = .84; g.add(cl);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .78, 8), M_WOOD2); l.position.set(sx * (s.len / 2 - .15), .39, sz * .45); g.add(l); }
  const cand = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .22, 8), M('#fff8e0')); cand.position.set(0, .95, 0); g.add(cand); const fl = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), new THREE.MeshBasicMaterial({ color: C('#ffb040').multiplyScalar(3) })); fl.position.set(0, 1.09, 0); fl.scale.y = 1.6; g.add(fl);
  const bot = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .3, 10), M('#2a5a2a', { roughness: .2 })); bot.position.set(s.len / 2 - .45, .99, .05); g.add(bot);
  for (const c of s.chairs) { const ch = new THREE.Group(); ch.position.set(c.x - s.x, 0, c.z - s.z); ch.rotation.y = c.face > 0 ? 0 : Math.PI; const seat = new THREE.Mesh(new THREE.BoxGeometry(.48, .06, .44), M_WOOD); seat.position.y = .46; ch.add(seat); const bk = new THREE.Mesh(new THREE.BoxGeometry(.48, .6, .06), M_WOOD); bk.position.set(0, .78, -.22); ch.add(bk); for (const lx of [-.2, .2]) for (const lz of [-.18, .18]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .46, 6), M_WOOD2); l.position.set(lx, .23, lz); ch.add(l); } ch.traverse(m => { if (m.isMesh) m.castShadow = true; }); g.add(ch); }
  const hit = new THREE.Mesh(new THREE.BoxGeometry(s.len + .5, 1.6, 2.7), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = .8; hit.userData.t = s.k; g.add(hit);
  return { s, g, hit, group: null, dirty: [], k: s.k }; });

/* kitchen staff */
const chefs = [0, 1].map(i => { const P = person({ shirt: '#ffffff', pants: '#2a2a32', skin: SKIN[i * 2 + 1], hair: HAIR[i], hat: 'chef', apron: '#ffffff' }); P.g.position.set(i ? 1.4 : -2.8, 0, 6.85); P.g.rotation.y = Math.PI; room.add(P.g); return P; });

/* waiter */
let W = null; function buildWaiter() { if (W) room.remove(W.P.g); const R = RANKS[rankOf(S.lv)]; const P = person({ shirt: R.vest === '#14141a' ? '#14141a' : '#ffffff', pants: '#1c1c22', skin: '#e8b890', hair: '#2a1a10', apron: R.apron, vest: R.vest && R.vest !== '#14141a' ? R.vest : null, tie: R.tie && !R.vest ? R.tie : null, bow: R.vest ? R.tie : null });
  if (R.vest === '#14141a') { const sh = new THREE.Mesh(new THREE.BoxGeometry(.16, .3, .02), M('#ffffff')); sh.position.set(0, .68, .225); P.g.add(sh); }
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .03, 24), M('#c0c6ce', { metalness: .8, roughness: .25 })); tray.position.set(-.05, 1.08, .32); tray.visible = false; P.g.add(tray);
  P.g.scale.setScalar(1.18); const ring = new THREE.Mesh(new THREE.RingGeometry(.42, .55, 28), new THREE.MeshBasicMaterial({ color: C('#ffd24a').multiplyScalar(1.4), transparent: true, opacity: .85, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; P.g.add(ring); P.g.position.set(0, 0, PASSZ); room.add(P.g); W = { P, tray, carry: [], path: [], q: [], act: null, spd: R.spd, cap: R.cap, busy: 0, R }; }

/* ---------- camera fit (whole room above the kitchen pass bar) ---------- */
const LOOK = V3(0, 0, -1.9); function fit() { const w = innerWidth, h = innerHeight; const barH = ($('pass').hidden ? 0 : $('pass').offsetHeight + 20) + 4, topH = $('hud').hidden ? 20 : 78;
  const yBot = -1 + 2 * barH / h, yTop = 1 - 2 * topH / h, avail = yTop - yBot; const pts = [V3(-6.5, 0, -10.9), V3(6.5, 0, -10.9), V3(-6.5, 0, 6.3), V3(6.5, 0, 6.3), V3(-6.5, 2.6, -10.9), V3(6.5, 2.6, -10.9)];
  camera.clearViewOffset(); const place = (el, d) => { const dir = V3(0, Math.sin(el), Math.cos(el)); camera.position.copy(LOOK).addScaledVector(dir, d); camera.lookAt(LOOK); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); let mnY = 9, mxY = -9, mxX = 0; for (const p of pts) { const v = p.clone().project(camera); mnY = Math.min(mnY, v.y); mxY = Math.max(mxY, v.y); mxX = Math.max(mxX, Math.abs(v.x)); } return { mnY, mxY, mxX }; };
  let best = null; for (let el = 1.3; el >= .78; el -= .04) { let lo = 6, hi = 90; for (let it = 0; it < 24; it++) { const d = (lo + hi) / 2, r = place(el, d); if (r.mxX <= .985 && r.mxY - r.mnY <= avail) hi = d; else lo = d; } const r = place(el, hi); const sp = r.mxY - r.mnY; if (!best || sp > best.sp + .02) best = { el, d: hi, sp }; if (sp >= avail * .97) break; }
  const r = place(best.el, best.d); const want = yBot + (avail - (r.mxY - r.mnY)) * .5 - r.mnY; camera.setViewOffset(w, h, 0, -want / 2 * h, w, h); camera.updateProjectionMatrix(); }
E.onResize.push(() => fit());

/* ---------- game state ---------- */
let tutOn = false, tutSpawned = 0;
let state = 'title', L = level(0), t = 0, spawnT = 0, groups = [], pass = [], kq = [], coins = 0, hearts = 3, served = 0, angry = 0, gid = 0, tipsT = 0, tutStep = 0, lastWarn = 0;
const ov = $('ov'); const PJ = V3();
function scr(v) { PJ.copy(v).project(camera); return [(PJ.x + 1) / 2 * innerWidth, (1 - PJ.y) / 2 * innerHeight]; }
function popAt(v, txt, bad) { const [x, y] = scr(v); const el = document.createElement('div'); el.className = 'coinpop' + (bad ? ' bad' : ''); el.textContent = txt; el.style.left = x + 'px'; el.style.top = y + 'px'; ov.appendChild(el); setTimeout(() => el.remove(), 1100); }
function tip(txt) { let el = $('tipEl'); if (!txt) { if (el) el.remove(); return; } if (!el) { el = document.createElement('div'); el.id = 'tipEl'; el.className = 'tip'; document.body.appendChild(el); } el.textContent = txt; }

/* walking: aisle-based path (center aisle x=0, bottom aisle at the pass) */
function route(from, to) { const pts = []; const inBottom = p => p.z > 4.1; const inAisle = p => Math.abs(p.x) < .9;
  if (inBottom(from) && inBottom(to)) return [to.clone()];
  if (!inAisle(from)) pts.push(V3(0, 0, inBottom(from) ? PASSZ : from.z)); pts.push(V3(0, 0, inBottom(to) ? PASSZ : to.z)); pts.push(to.clone()); return pts; }
function walkStep(o, dt, sp) { if (!o.path.length) return true; const tg = o.path[0], p = o.g.position; const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz); const st = sp * dt;
  if (d <= st) { p.x = tg.x; p.z = tg.z; o.path.shift(); } else { p.x += dx / d * st; p.z += dz / d * st; const yaw = Math.atan2(dx, dz); o.g.rotation.y += ((yaw - o.g.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 14); } return !o.path.length; }
function animWalk(P, t, moving, carry) { const s = moving ? Math.sin(t * 11 + P.ph) : 0; P.legs[0].rotation.x = s * .55; P.legs[1].rotation.x = -s * .55; P.g.children[0].position.y = .62 + (moving ? Math.abs(s) * .03 : 0);
  if (carry) { P.arms.forEach(a => { a.rotation.x = lerp(a.rotation.x, -1.35, .3); a.rotation.z = lerp(a.rotation.z, a.position.x > 0 ? .1 : -.1, .3); }); } else P.arms.forEach((a, i) => { a.rotation.x = lerp(a.rotation.x, moving ? -s * .45 * (i ? -1 : 1) : 0, .3); a.rotation.z = lerp(a.rotation.z, (i ? 1 : -1) * .18, .3); }); }

/* ---------- guests ---------- */
function newGroup(force) { const free = tables.filter(tb => tb.g.visible && !tb.group && !tb.dirty.length); const maxSeats = Math.max(...tables.filter(tb => tb.g.visible).map(tb => tb.s.n));
  let n = Math.max(1, Math.round(maxSeats * rnd(L.fill * .5, L.fill) )); if (force) n = force; n = clamp(n, 1, Math.min(8, maxSeats)); if (!force && Math.random() < .3) n = Math.max(1, Math.min(n, 2 + ((Math.random() * 3) | 0)));
  const grp = { id: ++gid, n, ppl: [], table: null, st: 'door', wait: L.door, t: 0 };
  for (let i = 0; i < n; i++) { const P = person(randGuest()); P.g.scale.setScalar(.92); P.g.position.set(DOOR.x + (i % 3 - 1) * .5, 0, DOOR.z - Math.floor(i / 3) * .5); room.add(P.g); grp.ppl.push({ P, g: P.g, path: [], st: 'idle', dish: null, pat: 0, patMax: 1, eat: 0, served: false, bub: null, seat: null }); }
  groups.push(grp); A.tone(1320, .1, 'triangle', .05); A.tone(990, .12, 'triangle', .05, .1); return grp; }
function seatGroup(grp, tb) { grp.table = tb; tb.group = grp; grp.st = 'seating'; const chairs = tb.s.chairs.slice(0, grp.n);
  grp.ppl.forEach((d, i) => { const c = chairs[i]; d.seat = c; const end = V3(tb.s.stand.x, 0, c.z); d.path = [V3(0, 0, -9.4 + (i % 2) * .4), V3(0, 0, c.z), end, V3(c.x, 0, c.z)]; d.st = 'walk'; d.delay = i * .35; }); }
function order(d) { const menu = DISH.slice(0, L.menu); d.dish = menu[(Math.random() * menu.length) | 0]; d.patMax = L.patience * rnd(.9, 1.15); d.pat = d.patMax; d.st = 'wait'; kq.push({ d, dish: d.dish, t: tutOn ? 2.2 : L.cook * rnd(.8, 1.3) }); A.tone(700, .06, 'triangle', .04); }
function leave(grp, mad) { grp.st = 'leave'; const tb = grp.table; if (tb) { tb.group = null; const plates = grp.ppl.filter(d => d.served).length; if (plates) { tb.dirty = grp.ppl.filter(d => d.served).map(d => d.plateObj).filter(Boolean); } else tb.dirty = []; }
  // remove their unfinished orders from the kitchen
  kq = kq.filter(o => !grp.ppl.includes(o.d)); pass.forEach((p, i) => { if (p && grp.ppl.includes(p.d) && !p.claimed) { pass[i] = null; } }); renderPass();
  grp.ppl.forEach((d, i) => { if (d.bub) { d.bub.remove(); d.bub = null; } setMood(d.P, mad ? -1 : 1); d.st = 'out'; d.delay = i * .25; const p = d.g.position; d.path = [V3(tb ? tb.s.stand.x : p.x, 0, p.z), V3(0, 0, p.z), V3(0, 0, DOOR.z - .6)]; if (!tb) d.path = [V3(p.x, 0, DOOR.z - .8)]; });
  if (mad) { hearts--; angry++; A.voice('grr', .9); A.tone(160, .4, 'sawtooth', .06); popAt(V3(tb ? tb.s.x : 0, 2, tb ? tb.s.z : DOOR.z + 1), '💢 -❤️', true); try { navigator.vibrate && navigator.vibrate(120); } catch (e) { } if (hearts <= 0) setTimeout(() => endShift(false), 900); }
  else { const pay = grp.ppl.reduce((a, d) => a + (d.served ? 8 + Math.round(d.tip || 0) : 0), 0); coins += pay; served++; S.coins = (S.coins || 0) + pay; A.tone(1320, .08, 'triangle', .07); A.tone(1760, .12, 'triangle', .06, .08); A.voice('yay', 1.4); popAt(V3(tb.s.x, 2, tb.s.z), '🪙 +' + pay); if (served >= L.goal) setTimeout(() => endShift(true), 600); }
  hud(); }

/* ---------- kitchen pass ---------- */
const NSLOT = 7;
const passObj = []; function renderPass() { for (let i = 0; i < NSLOT; i++) { const p = pass[i]; const want = p && !p.claimed ? p.dish.id : null; if ((passObj[i] && passObj[i].userData.id) !== want) { if (passObj[i]) room.remove(passObj[i]); passObj[i] = null; if (want) { const o = plate(p.dish); o.position.set(PASSX(i), .97, 5.55); o.userData.id = want; room.add(o); passObj[i] = o; } } }
  $('slots').innerHTML = pass.map((p, i) => p ? `<button class="ps${p.claimed ? ' picked' : ''}${p.fresh ? ' new' : ''}" data-i="${i}">${p.dish.e}</button>` : `<div class="ps empty"></div>`).join(''); pass.forEach(p => { if (p) p.fresh = 0; }); }
function kitchen(dt) { for (const o of kq) o.t -= dt; for (let k = 0; k < kq.length; k++) { const o = kq[k]; if (o.t > 0) continue; const i = pass.indexOf(null); if (i < 0) break; pass[i] = { dish: o.dish, d: o.d, fresh: 1, claimed: 0 }; kq.splice(k--, 1); A.tone(1568, .05, 'square', .03); A.tone(2093, .08, 'square', .025, .05); renderPass(); if (L.i === 0 && tutStep === 1) { tutStep = 2; tip(T('👇 מנה מוכנה! לחצו עליה בפס המטבח כדי שהמלצר ייקח אותה', '👇 A dish is ready! Tap it on the kitchen pass to pick it up')); } } }

/* ---------- waiter actions (queue) ---------- */
function enqueue(a) { if (W.q.length >= 4) { A.tone(180, .1, 'square', .04); return; } if (a.type === 'pick') { const p = pass[a.i]; if (!p || p.claimed) return; const load = W.carry.length + W.q.filter(x => x.type === 'pick').length; if (load >= W.cap) { toast(T('הידיים מלאות! ✋ הגישו קודם', 'Hands full! ✋ Serve first'), 1200); A.tone(180, .12, 'square', .04); return; } p.claimed = 1; renderPass(); }
  W.q.push(a); A.tone(880, .05, 'triangle', .05); drawMarks(); }
function targetOf(a) { if (a.type === 'pick') return V3(PASSX(a.i), 0, PASSZ); if (a.type === 'pit') return V3(PITX, 0, PASSZ); const s = tables[a.t].s; return s.stand.clone(); }
function startNext() { if (W.act || !W.q.length) return; W.act = W.q.shift(); W.path = route(W.P.g.position, targetOf(W.act)); drawMarks(); }
function arrive(a) { const pos = W.P.g.position;
  if (a.type === 'pick') { const p = pass[a.i]; if (p && W.carry.length < W.cap) { W.carry.push({ type: 'food', dish: p.dish, obj: plate(p.dish) }); pass[a.i] = null; renderPass(); A.tone(990, .06, 'triangle', .06); W.P.g.rotation.y = 0; if (L.i === 0 && tutStep === 2) { tutStep = 3; tip(T('עכשיו לחצו על השולחן של מי שהזמין את המנה (הבועה מעל הראש) 👆', 'Now tap the table of the guest who ordered it (bubble above the head) 👆')); } } W.P.g.rotation.y = 0; }
  else if (a.type === 'pit') { const n = W.carry.length; if (n) { const dirty = W.carry.filter(c => c.type === 'dirty').reduce((s, c) => s + c.n, 0); W.carry.forEach(c => { if (c.obj.parent) c.obj.parent.remove(c.obj); }); W.carry = []; A.noise(.5, 'bandpass', 1800, 1.2, .1); if (dirty) { coins += dirty; popAt(V3(PITX, 1.6, 5.7), '🧽 +' + dirty); } } W.P.g.rotation.y = 0; if (L.i === 0 && tutStep === 5) { tutStep = 6; tutOn = false; spawnT = 1.5; tip(T('מעולה! עכשיו אתם מלצרים אמיתיים 😄 המשמרת מתחילה – תגישו לעוד 3 שולחנות', 'Great! You’re a real waiter now 😄 The shift starts – serve 3 more tables')); setTimeout(() => { if (tutStep === 6) tip(''); }, 4500); A.voice('yay', 1.3); } }
  else if (a.type === 'table') { const tb = tables[a.t]; const grp = tb.group; W.P.g.rotation.y = tb.s.side > 0 ? Math.PI / 2 : -Math.PI / 2; let did = 0;
    if (grp && (grp.st === 'eat' || grp.st === 'order')) { for (let k = 0; k < W.carry.length; k++) { const c = W.carry[k]; if (c.type !== 'food') continue; const d = grp.ppl.find(x => x.st === 'wait' && !x.served && x.dish && x.dish.id === c.dish.id && !x.claimedBy); if (!d) continue; d.claimedBy = 1; serveTo(d, c); W.carry.splice(k--, 1); did++; } }
    if (!did && tb.dirty.length && !grp) { let free = W.cap - W.carry.length; if (W.carry.some(c => c.type === 'dirty' && c.n < 4)) free += 1; let taken = 0;
      while (tb.dirty.length && (free > 0)) { let st = W.carry.find(c => c.type === 'dirty' && c.n < 4); if (!st) { if (W.carry.length >= W.cap) break; st = { type: 'dirty', n: 0, obj: new THREE.Group() }; W.carry.push(st); free--; } const pl = tb.dirty.pop(); if (pl && pl.parent) pl.parent.remove(pl); const sp = plate(null, true); sp.position.y = st.n * .06; st.obj.add(sp); st.n++; taken++; if (st.n >= 4 && W.carry.length >= W.cap) break; }
      if (taken) { did = 1; A.noise(.15, 'bandpass', 2600, 2, .06); A.tone(660, .05, 'triangle', .04); if (L.i === 0 && tutStep === 4) { tutStep = 5; tip(T('את הצלחות המלוכלכות מביאים לכיור 🧽 בצד ימין של הפס', 'Bring dirty plates to the sink 🧽 at the right of the pass')); } } else if (tb.dirty.length) toast(T('הידיים מלאות! ✋', 'Hands full! ✋'), 1000); }
    if (!did) { const food = W.carry.find(c => c.type === 'food'); if (food && grp) { toast(T('אף אחד בשולחן הזה לא הזמין את זה 🤔', 'Nobody at this table ordered that 🤔'), 1400); A.tone(220, .15, 'square', .04); grp.ppl.forEach(d => { if (d.st === 'wait') d.huh = .6; }); } } }
  layoutCarry(); }
function serveTo(d, c) { const tb = d.grp.table, s = tb.s; const tgt = V3(d.seat.x, .87, d.seat.z + d.seat.face * .45); const o = c.obj; const from = new THREE.Vector3(); o.getWorldPosition(from); if (o.parent) o.parent.remove(o); room.add(o); o.position.copy(from);
  d.fly = { o, from, to: tgt, t: 0 }; d.plateObj = o; d.served = true; d.st = 'eat'; d.eat = tutOn ? 3.5 : L.eat * rnd(.85, 1.15); const fr = d.pat / d.patMax; d.tip = Math.round(fr * 10); setMood(d.P, 1); if (d.bub) { d.bub.remove(); d.bub = null; }
  A.tone(1046, .08, 'triangle', .07); A.tone(1318, .12, 'triangle', .06, .07); popAt(V3(d.seat.x, 1.9, d.seat.z), fr > .66 ? T('גרציה! 😍', 'Grazie! 😍') : fr > .33 ? '😊' : '😐'); FX.burst(tgt.clone().setY(1.1), 10, CONFETTI, 2, .05, .6, 4);
  if (L.i === 0 && tutStep === 3) { tutStep = 4; tip(T('כשהאורחים הולכים – לחצו על השולחן כדי לפנות את הצלחות 🍽️', 'When guests leave, tap the table to clear the plates 🍽️')); } }
function layoutCarry() { const R = W.R; W.tray.visible = W.cap > 2 && W.carry.length > 0; const spots = W.cap > 2 ? [[.32, 1.02, .32], [-.05, 1.12, .32], [-.3, 1.12, .2], [.15, 1.12, .55], [-.25, 1.12, .55]] : [[.3, 1.0, .34], [-.3, 1.0, .34]];
  W.carry.forEach((c, i) => { const sp = spots[Math.min(i, spots.length - 1)]; if (c.obj.parent !== W.P.g) W.P.g.add(c.obj); c.obj.position.set(sp[0], sp[1], sp[2]); });
  $('hands').innerHTML = `✋ ` + Array.from({ length: W.cap }, (_, i) => { const c = W.carry[i]; return `<span class="${c ? 'f' : ''}">${c ? (c.type === 'food' ? c.dish.e : '🍽️') : ''}</span>`; }).join(''); }
function drawMarks() { ov.querySelectorAll('.mk').forEach(e => e.remove()); const all = (W.act ? [W.act] : []).concat(W.q); all.forEach((a, i) => { const el = document.createElement('div'); el.className = 'mk'; el.textContent = i + 1; el.dataset.k = i; a.el = el; ov.appendChild(el); }); }

/* ---------- input ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
renderer.domElement.addEventListener('pointerdown', e => { if (state !== 'play') return; A.ac(); ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera);
  const hits = ray.intersectObjects(tables.filter(tb => tb.g.visible).map(tb => tb.hit), false); if (hits.length) { const k = hits[0].object.userData.t; enqueue({ type: 'table', t: k }); return; }
  const fh = ray.intersectObject(room, true).find(h => h.point.z > 5.1 && h.point.x > PITX - .7); if (fh) enqueue({ type: 'pit' }); });
ov.addEventListener('pointerdown', e => { const b = e.target.closest('.bub'); if (!b || state !== 'play') return; e.stopPropagation(); enqueue({ type: 'table', t: +b.dataset.t }); });
$('slots').addEventListener('pointerdown', e => { const b = e.target.closest('.ps[data-i]'); if (!b || state !== 'play') return; A.ac(); enqueue({ type: 'pick', i: +b.dataset.i }); });
$('pit').addEventListener('pointerdown', () => { if (state === 'play') { A.ac(); enqueue({ type: 'pit' }); } });

/* ---------- per-frame ---------- */
function bubble(d, k) { const el = document.createElement('div'); el.className = 'bub'; el.dataset.t = k; el.innerHTML = `<span class="ring"></span>${d.dish.e}`; ov.appendChild(el); return el; }
function step(dt) { t += dt;
  // arrivals
  spawnT -= dt; const waiting = groups.filter(g => g.st === 'door').length; if (tutOn) { if (!tutSpawned && t > .8) { tutSpawned = 1; newGroup(1); } } else if (spawnT <= 0 && served + groups.length < L.goal + 6 && waiting < 3) { newGroup(); spawnT = L.every * rnd(.75, 1.25); }
  // seat waiting groups (first come, first served; smallest table that fits)
  for (const grp of groups) { if (grp.st !== 'door') continue; const tb = tables.filter(x => x.g.visible && !x.group && !x.dirty.length && x.s.n >= grp.n).sort((a, b) => a.s.n - b.s.n)[0]; if (tb) seatGroup(grp, tb); else { grp.wait -= dt; if (grp.wait <= 0) leave(grp, true); } }
  kitchen(dt);
  for (const grp of groups) { for (const d of grp.ppl) { d.grp = grp; const P = d.P;
      if (d.st === 'idle') { animWalk(P, t, false); P.g.rotation.y = Math.sin(t + P.ph) * .3; continue; }
      if (d.delay > 0) { d.delay -= dt; animWalk(P, t, false); continue; }
      if (d.st === 'walk') { const done = walkStep(d, dt, 3.1); animWalk(P, t, !done); if (done) { d.st = 'sit'; d.sitT = .6; P.g.rotation.y = d.seat.face > 0 ? 0 : Math.PI; } }
      else if (d.st === 'sit') { d.sitT -= dt; P.legs.forEach(l => l.rotation.x = lerp(l.rotation.x, -1.45, .25)); P.g.position.y = lerp(P.g.position.y, .1, .25); P.g.position.z = lerp(P.g.position.z, d.seat.z + d.seat.face * .05, .2); if (d.sitT <= 0) { d.st = 'menu'; d.menuT = rnd(1, 2.4); } }
      else if (d.st === 'menu') { d.menuT -= dt; P.head.rotation.x = .25; if (d.menuT <= 0) { P.head.rotation.x = 0; order(d); d.bub = bubble(d, grp.table.k); if (L.i === 0 && tutStep === 0) { tutStep = 1; tip(T('כל אורח מראה בבועה מה הוא הזמין. המטבח כבר מכין! 👨‍🍳', 'Each guest shows their order in a bubble. The kitchen is cooking! 👨‍🍳')); } } }
      else if (d.st === 'wait') { if (!tutOn) d.pat -= dt * (L.i === 0 ? .6 : 1); if (d.huh > 0) d.huh -= dt; const fr = clamp(d.pat / d.patMax, 0, 1); setMood(P, fr < .3 ? -1 : 0); P.head.rotation.z = fr < .3 ? Math.sin(t * 9) * .08 : 0; if (d.pat <= 0 && grp.st !== 'leave') { leave(grp, true); break; } }
      else if (d.st === 'eat') { if (d.fly) { const f = d.fly; f.t = Math.min(1, f.t + dt * 3); f.o.position.lerpVectors(f.from, f.to, f.t); f.o.position.y += Math.sin(f.t * Math.PI) * .5; if (f.t >= 1) { const sp = f.o.children[1]; if (sp) sp.scale.setScalar(.36); d.fly = null; } }
        d.eat -= dt; P.arms[1].rotation.x = -1 + Math.sin(t * 6 + d.P.ph) * .35; P.head.rotation.x = .12 + Math.sin(t * 6 + d.P.ph) * .06; if (d.eat <= 0) { d.st = 'done'; const sp = d.plateObj && d.plateObj.children[1]; if (sp) { d.plateObj.remove(sp); const cr = new THREE.Mesh(G_CRUMB, M_CRUMB); cr.rotation.x = -Math.PI / 2; cr.position.y = .03; cr.scale.set(1, .7, 1); d.plateObj.add(cr); } P.arms[1].rotation.x = 0; P.head.rotation.x = 0; } }
      else if (d.st === 'out') { const done = walkStep(d, dt, d.P.mood < 0 ? 4.2 : 2.8); P.legs.forEach(l => l.rotation.x = lerp(l.rotation.x, 0, .3)); P.g.position.y = lerp(P.g.position.y, 0, .3); animWalk(P, t, !done); if (done) { room.remove(P.g); d.gone = 1; } } }
    if (grp.st === 'seating' && grp.ppl.every(d => d.st !== 'walk' && d.st !== 'sit')) grp.st = 'order';
    if (grp.st === 'order' && grp.ppl.every(d => d.st === 'eat' || d.st === 'done')) grp.st = 'eat';
    if (grp.st === 'eat' && grp.ppl.every(d => d.st === 'done')) leave(grp, false); }
  groups = groups.filter(g => !(g.st === 'leave' && g.ppl.every(d => d.gone)));
  // waiter
  startNext(); if (W.act) { const done = walkStep({ g: W.P.g, path: W.path }, dt, W.spd); animWalk(W.P, t, !done, W.carry.length > 0); if (done) { const a = W.act; W.act = null; arrive(a); drawMarks(); } } else animWalk(W.P, t, false, W.carry.length > 0);
  chefs.forEach((c, i) => { c.g.position.x = (i ? 1.4 : -2.8) + Math.sin(t * .8 + i * 2) * .9; c.arms[0].rotation.x = -1 + Math.sin(t * 7 + i) * .3; });
  // dirty table tags
  if (L.i === 0 && tutStep === 4 && !tables.some(tb => tb.dirty.length)) { /* waiting for a table to get dirty */ }
  hudT -= dt; if (hudT <= 0) { hudT = .25; hud(); } }
let hudT = 0;
function overlay() { // bubbles + markers + table tags follow the 3D scene
  tutPointer();
  for (const grp of groups) for (const d of grp.ppl) if (d.bub) { const [x, y] = scr(V3(d.g.position.x, 1.7, d.g.position.z)); d.bub.style.left = x + 'px'; d.bub.style.top = y + 'px'; const fr = clamp(d.pat / d.patMax, 0, 1); d.bub.firstChild.style.setProperty('--p', fr * 360 + 'deg'); d.bub.firstChild.style.setProperty('--c', fr > .5 ? '#2fd36a' : fr > .25 ? '#ffb21a' : '#ff3b3b'); d.bub.classList.toggle('warn', fr < .25 || d.huh > 0); d.bub.classList.toggle('hl', L.i < 8 && W.carry.some(c => c.type === 'food' && c.dish.id === d.dish.id)); }
  const all = (W.act ? [W.act] : []).concat(W.q); all.forEach((a, i) => { if (!a.el) return; const p = targetOf(a); const [x, y] = scr(V3(a.type === 'table' ? tables[a.t].s.x : p.x, a.type === 'table' ? 1.3 : 1.6, a.type === 'table' ? tables[a.t].s.z : p.z)); a.el.style.left = x + 'px'; a.el.style.top = y + 'px'; a.el.textContent = i + 1; });
  tables.forEach(tb => { const want = tb.g.visible && (tb.dirty.length && !tb.group); if (want && !tb.tag) { tb.tag = document.createElement('div'); tb.tag.className = 'tag dirty'; tb.tag.textContent = '🍽️ ' + T('לפנות', 'Clear'); ov.appendChild(tb.tag); } if (!want && tb.tag) { tb.tag.remove(); tb.tag = null; } if (tb.tag) { const [x, y] = scr(V3(tb.s.x, 1.2, tb.s.z)); tb.tag.style.left = x + 'px'; tb.tag.style.top = y + 'px'; } });
  const dq = groups.filter(g => g.st === 'door'); let dt2 = $('doorTag'); if (dq.length) { if (!dt2) { dt2 = document.createElement('div'); dt2.id = 'doorTag'; dt2.className = 'tag'; ov.appendChild(dt2); } const mn = Math.min(...dq.map(g => g.wait)); dt2.className = 'tag' + (mn < 8 ? ' angry' : ''); dt2.textContent = `🚪 ${dq.reduce((a, g) => a + g.n, 0)} ${T('ממתינים', 'waiting')}${mn < 8 ? ' ⏳' : ''}`; const [x, y] = scr(V3(0, 2.6, DOOR.z + .4)); dt2.style.left = x + 'px'; dt2.style.top = y + 'px'; } else if (dt2) dt2.remove(); }
const handEl = $('hand'); let ringEl = null;
function pointAt(x, y, ringOnly) { if (x == null) { handEl.hidden = true; if (ringEl) ringEl.hidden = true; return; } handEl.hidden = !!ringOnly; handEl.style.left = x + 'px'; handEl.style.top = y + 'px'; if (!ringEl) { ringEl = document.createElement('div'); ringEl.className = 'hring'; document.body.appendChild(ringEl); } ringEl.hidden = false; ringEl.style.left = x + 'px'; ringEl.style.top = y + 'px'; }
function tutPointer() { if (!tutOn || state !== 'play') return pointAt(null); const busy = W.act || W.q.length; const elC = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const grp = groups[0];
  if (tutStep === 1 && grp) { const d = grp.ppl[0]; if (d && d.bub) { const [x, y] = elC(d.bub); return pointAt(x, y, 1); } }
  if (tutStep === 2 && !busy) { const i = pass.findIndex(p => p && !p.claimed); if (i >= 0) { const el = $('slots').querySelector(`.ps[data-i="${i}"]`); if (el) { const [x, y] = elC(el); return pointAt(x, y); } } }
  if (tutStep === 3 && !busy && grp && grp.table) { const [x, y] = scr(V3(grp.table.s.x, .9, grp.table.s.z)); return pointAt(x, y); }
  if (tutStep === 4 && !busy) { const tb = tables.find(x => x.dirty.length && !x.group); if (tb) { const [x, y] = scr(V3(tb.s.x, .9, tb.s.z)); return pointAt(x, y); } }
  if (tutStep === 5 && !busy) { const [x, y] = elC($('pit')); return pointAt(x, y); }
  pointAt(null); }
function hud() { $('coinTxt').textContent = '🪙 ' + coins; $('hearts').textContent = '❤️'.repeat(Math.max(0, hearts)) + '🖤'.repeat(Math.max(0, 3 - hearts)); $('goalI').style.width = Math.min(100, served / L.goal * 100) + '%'; $('lvInfo').textContent = `${T('שולחנות מרוצים', 'Happy tables')} ${served}/${L.goal}`; }

/* ---------- flow ---------- */
function clearAll() { groups.forEach(g => g.ppl.forEach(d => { room.remove(d.g); if (d.plateObj && d.plateObj.parent) d.plateObj.parent.remove(d.plateObj); if (d.bub) d.bub.remove(); })); groups = []; tables.forEach(tb => { tb.group = null; tb.dirty.forEach(p => p.parent && p.parent.remove(p)); tb.dirty = []; if (tb.tag) { tb.tag.remove(); tb.tag = null; } }); ov.innerHTML = ''; pass = Array(NSLOT).fill(null); kq = []; renderPass(); }
function play(i) { try{var _P=parent!==window&&parent.OA_PRO;if(_P&&!_P.level('chef',i))return;}catch(_e){} L = level(i); clearAll(); buildWaiter(); tables.forEach((tb, k) => tb.g.visible = k < L.tables); coins = 0; hearts = 3; served = 0; angry = 0; t = 0; spawnT = 1.2; tutStep = L.i === 0 ? 0 : 9; tip('');
  state = 'play'; $('title').hidden = true; $('endSheet').hidden = true; $('hud').hidden = $('goal').hidden = $('pass').hidden = $('hands').hidden = false; $('lvName').textContent = `${W.R.e} ${T('משמרת', 'Shift')} ${i + 1}`; renderPass(); layoutCarry(); hud(); fit();
  A.startMusic({ chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]], bpm: 132, lead: true, kick: true, vol: .75 });
  tutOn = i === 0; tutSpawned = 0;
  if (i === 0) { state = 'how'; $('hT').textContent = T('איך משחקים?', 'How to play'); $('hList').innerHTML = [['🫧', T('כל אורח מראה בבועה מעל הראש מה הוא הזמין', 'Each guest shows their order in a bubble above the head')], ['🍝', T('כשמנה מוכנה היא מופיעה בפס המטבח למטה – לוחצים עליה', 'When a dish is ready it appears on the kitchen pass below – tap it')], ['🪑', T('לוחצים על השולחן של מי שהזמין – המלצר מגיש', 'Tap the table of the guest who ordered it – the waiter serves')], ['🧽', T('אחרי הארוחה: לוחצים על השולחן לפנות, ואז על הכיור', 'After the meal: tap the table to clear, then the sink')], ['⏳', T('לא לתת לאורחים לחכות יותר מדי!', 'Don’t keep guests waiting too long!')]].map(([e, t]) => `<li><b>${e}</b><span>${t}</span></li>`).join(''); $('hGo').textContent = T('בואו ננסה! 👆', 'Let’s try! 👆'); $('howSheet').hidden = false; }
  else { const newT = L.tables > level(i - 1).tables, newM = L.menu > level(i - 1).menu; if (newT || newM) toast((newT ? T('🪑 שולחן חדש נפתח! ', '🪑 New table opened! ') : '') + (newM ? T('🍽️ מנה חדשה בתפריט: ', '🍽️ New dish: ') + DISH[L.menu - 1].e + ' ' + DISH[L.menu - 1].n : ''), 2600); } }
function endShift(win) { if (state !== 'play') return; state = 'end'; tutOn = false; pointAt(null); A.stopMusic(); tip(''); const st = win ? hearts : 0; const before = rankOf(S.lv);
  if (win) { if ((S.stars[L.i] || 0) < st) S.stars[L.i] = st; if (S.lv < L.i + 1) S.lv = Math.min(NLV, L.i + 1); S.save(); [523, 659, 784, 1047].forEach((f, k) => A.tone(f, .25, 'triangle', .08, k * .12)); for (let k = 0; k < 3; k++) setTimeout(() => FX.burst(V3(rnd(-3, 3), 2, rnd(-6, 2)), 50, CONFETTI, 5, .08, 1.6, 5), k * 250); } else { A.voice('aww', 1); S.save(); }
  const after = rankOf(S.lv);
  setTimeout(() => { $('eE').textContent = win ? (st === 3 ? '🏆' : '🍝') : '😵'; $('eT').textContent = win ? [T('המשמרת עברה!', 'Shift done!'), T('משמרת טובה!', 'Good shift!'), T('בראבו! משמרת מושלמת!', 'Bravo! Perfect shift!')][Math.max(0, st - 1)] : T('יותר מדי אורחים כועסים…', 'Too many angry guests…');
    [...$('eStars').children].forEach((e, k) => { e.classList.toggle('on', k < st); e.style.animationDelay = k * .25 + 's'; }); $('eStars').hidden = !win;
    $('eS').innerHTML = `<span>😊 ${served}</span><span>💢 ${angry}</span><span>🪙 ${coins}</span>`;
    const rk = $('eRank'); if (after > before) { rk.hidden = false; rk.innerHTML = `${RANKS[after].e} ${T('קידום!', 'Promotion!')} ${RANKS[after].n}<br><small>${T('אפשר להחזיק', 'Can carry')} ${RANKS[after].cap} · ${T('הליכה מהירה יותר', 'Walks faster')}</small>`; A.voice('wow', 1.2); } else rk.hidden = true;
    $('eNext').hidden = !win || L.i >= NLV - 1; $('eAgain').textContent = win ? T('שוב', 'Again') : T('לנסות שוב', 'Try again'); $('endSheet').hidden = false; }, 900); }
function showTitle() { state = 'title'; tutOn = false; pointAt(null); $('howSheet').hidden = true; A.stopMusic(); clearAll(); tip(''); buildWaiter(); tables.forEach((tb, k) => tb.g.visible = k < Math.max(2, level(Math.min(S.lv, NLV - 1)).tables));
  $('title').hidden = false; $('hud').hidden = $('goal').hidden = $('pass').hidden = $('hands').hidden = true; $('endSheet').hidden = $('pauseSheet').hidden = true; renderTitle(); fit(); }
function renderTitle() { const r = rankOf(S.lv), R = RANKS[r], nx = RANKS[r + 1]; const pr = nx ? (S.lv - R.at) / (nx.at - R.at) : 1;
  $('rank').innerHTML = `<i>${R.e}</i><div>${R.n}<small>${nx ? T('עוד {n} משמרות לקידום', '{n} more shifts to promotion').replace('{n}', nx.at - S.lv) : T('הדרגה הכי גבוהה!', 'Top rank!')}</small><div class="rbar"><b style="width:${pr * 100}%"></b></div></div>`;
  const cur = Math.min(S.lv, NLV - 1); $('goBtn').textContent = '▶ ' + T('משמרת', 'Shift') + ' ' + (cur + 1);
  let h = ''; for (let i = 0; i < NLV; i++) { const un = i <= S.lv; h += `<button class="lb ${un ? '' : 'lock'}${i === cur ? ' cur' : ''}" data-i="${i}" ${un ? '' : 'disabled'}>${un ? i + 1 : '🔒'}<small>${un && S.stars[i] ? starsHTML(S.stars[i]) : ''}</small></button>`; } $('lgrid').innerHTML = h; }
$('lgrid').onclick = e => { const b = e.target.closest('[data-i]'); if (!b || b.disabled) return; A.ac(); play(+b.dataset.i); };
$('goBtn').onclick = () => { A.ac(); play(Math.min(S.lv, NLV - 1)); };
$('mapBtn').onclick = () => { if (state !== 'play') return; state = 'pause'; A.stopMusic(); $('pauseSheet').hidden = false; };
$('pGo').onclick = () => { $('pauseSheet').hidden = true; state = 'play'; A.startMusic(); }; $('pMenu').onclick = () => showTitle();
$('hGo').onclick = () => { A.ac(); $('howSheet').hidden = true; state = 'play'; tip(T('האורח הראשון מגיע… 🚪', 'The first guest is arriving… 🚪')); };
$('eMap').onclick = () => showTitle(); $('eAgain').onclick = () => play(L.i); $('eNext').onclick = () => play(L.i + 1);
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') $('mapBtn').onclick(); });
$('mapBtn').innerHTML = ICO.pause ? ICO.pause('#e8442a') : ICO.grid('#e8442a'); $('homeT').innerHTML = ICO.home('#ffffff'); soundButton('sndBtn', S, A, '#e8442a'); qualityButton('qBtn', S); hubButtons(['homeT'], A);
$('tSub').textContent = T('אתם המלצר בטרטוריה! קחו מנות מהמטבח, הגישו לכל אורח את מה שהזמין, פנו צלחות – ותתקדמו ממתלמד למאטרד׳.', 'You’re the waiter at the trattoria! Grab dishes from the kitchen, serve each guest what they ordered, clear plates – and rise from trainee to maître d’.');
$('passL').textContent = T('🍝 פס המטבח – לחצו על מנה', '🍝 KITCHEN PASS – tap a dish'); $('pitL').textContent = T('כיור', 'Sink');
$('eMap').textContent = T('תפריט', 'Menu'); $('eNext').textContent = T('הבאה ▶', 'Next ▶'); $('pT').textContent = T('הפסקה', 'Paused'); $('pGo').textContent = T('ממשיכים', 'Resume'); $('pMenu').textContent = T('תפריט', 'Menu');

/* ---------- loop ---------- */
let last = performance.now();
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden) return;
  if (state === 'play') step(dt); else if (state === 'title') { t += dt; animWalk(W.P, t, false, false); W.P.g.rotation.y = Math.sin(t * .6) * .4; chefs.forEach((c, i) => { c.g.position.x = (i ? 1.4 : -2.8) + Math.sin(t * .8 + i * 2) * .9; }); }
  if (state === 'play' || state === 'pause' || state === 'end') overlay(); FX.update(dt, 0); A.tick(); E.render(); }
buildRoom(); buildWaiter(); pass = Array(NSLOT).fill(null);
setTimeout(() => { E.resize(); showTitle(); $('loading').hidden = true; requestAnimationFrame(frame); window.__chefOK = true; }, 20);
window.__bis = { play, get W() { return W; }, get groups() { return groups; }, get pass() { return pass; }, tables, enqueue, newGroup, get state() { return state; }, S, set hearts(v) { hearts = v; }, endShift, level, fit, camera, E, get tut() { return [tutOn, tutStep, W.carry.length, tables.map(t => t.dirty.length).join(""), groups.length, spawnT]; }, ff: sec => { for (let i = 0; i < sec * 30; i++) step(1 / 30); } };
