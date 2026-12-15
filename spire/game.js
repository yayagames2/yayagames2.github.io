import { makeBoard } from '../lib/ranks.js';
import { RoundedBoxGeometry } from '../lib/addons/geometries/RoundedBoxGeometry.js';
import { makeSfx } from './music.js';
import { makeMusic2 } from '../lib/music2.js';
import { SPIRE as SPIRE_TH } from '../lib/music-themes.js';
import { buildLook, thumb, ITEMS, CATS, RAR, BY, DEFAULT, price } from './wardrobe.js';
import { THREE, $, V3, C, clamp, lerp, rnd, rng, T, store, engine, studioEnv, std, shadowAll, cnv, ctex, particles, CONFETTI, audio, toast, ICO, hubButtons, qualityButton, cutie } from '../lib/kit.js';

/* ================= Spire Hop — climb spinning towers: power boxes, rising floods, enemies and bosses ================= */
const S = store('spire-save', { stars: {}, best: {}, world: 0, tut: 0, seen: {}, bank: 0, own: {}, look: null });
if (!S.look) S.look = Object.assign({}, DEFAULT); for (const k in DEFAULT) if (!BY[S.look[k]]) S.look[k] = DEFAULT[k]; if (!S.pengo) { if (S.look.char === 'hopper') { S.look.char = 'pengo'; if (S.look.hat === 'cap') S.look.hat = 'climb'; } S.pengo = 1; S.save(); }
const E = engine(S, { fov: 50, bloom: [.45, .5, .9], exposure: 1.08, bg: '#7ec8f2', vignette: .22, sat: 1.12 });
const { scene, camera } = E;
studioEnv(E);
const A = audio(S);
const FX = particles(E, 1600, true); const DUST = particles(E, 500, false, { tex: new THREE.TextureLoader().load('surf/m/spray.png') }); const TRL = particles(E, 400, true);
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } };

/* ---------- constants ---------- */
const R = 2.5, DEP = 1.1, RP = R + DEP * .55, FH = 1.7;
const SPEED = 4.4, JV = 9.4, G = 23, CLIMB = 3.6, HEAD = 1.15;
const TAU = Math.PI * 2;
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const pick = (R2, a) => a[Math.floor(R2() * a.length)];

/* ---------- worlds ---------- */
const WORLDS = [
  { k: 'ice', n: T('מגדל הקרח', 'Frost Spire'), ic: '❄️', sky: ['#3a7ad8', '#9ad4ff', '#eef9ff'], sun: '#fffbe8', brick: ['#86acd2', '#7298c2', '#94bcde', '#6f92b8'], mortar: '#c4dcf0', stone: ['#9fbcd8', '#86a6c6'], cap: '#ffffff', crumble: '#c8b49a', ccap: '#eef4ff', gem: '#3ae0ff', fog: '#cfe8ff', hill: ['#f4faff', '#d4e8f8', '#b4d0ec'], enemy: '#eef6ff', flood: { c: '#e8f6ff', e: '#9ad8ff', n: T('מפולת שלגים!', 'Avalanche!') }, fx: [[2.2, 2.4, 2.6]], chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]], boss: { n: T('גולם השלג', 'Snow Golem'), c: '#e8f4ff', c2: '#7ab8ff', hp: 3 } },
  { k: 'candy', n: T('מגדל הממתקים', 'Candy Spire'), ic: '🍭', sky: ['#ff6ab0', '#ffc0e0', '#fff4fa'], sun: '#fff0f6', brick: ['#ff9acb', '#ff80bc', '#ffb4d8', '#ff70b0'], mortar: '#fff0f8', stone: ['#7a4422', '#6a3a1c', '#86502a'], cap: '#ffc4e0', crumble: '#e8b06a', ccap: '#ffd98a', gem: '#ff3a8a', fog: '#ffe0f0', hill: ['#ffd6ea', '#bff0d4', '#fff0b0'], enemy: '#7ad85a', flood: { c: '#6a3418', e: '#3a1a08', n: T('מבול שוקולד!', 'Chocolate flood!') }, fx: [[2.6, 1.4, 2], [1.4, 2.4, 1.6], [2.6, 2.4, 1.2]], chords: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], boss: { n: T('מלך הגומי', 'Gummy King'), c: '#ff4a8a', c2: '#ffd24a', hp: 4 } },
  { k: 'jungle', n: T('מקדש הג׳ונגל', 'Jungle Temple'), ic: '🌿', sky: ['#2a8a5a', '#8ad8a0', '#eaffe0'], sun: '#fff8d8', brick: ['#a0a87c', '#8c946a', '#b0b88a', '#7c845c'], mortar: '#5c6448', stone: ['#9a7a56', '#86684a'], cap: '#4ac83a', crumble: '#b89a6a', ccap: '#9ab85a', gem: '#5aff6a', fog: '#c8eac0', hill: ['#3a9a4a', '#2a7a3a', '#5aaa4a'], enemy: '#ffcf2a', flood: { c: '#2a9ab8', e: '#0a4a6a', n: T('המים עולים!', 'The water is rising!') }, fx: [[1.2, 2.4, .8], [2.6, 2.4, .6]], chords: [[50, 53, 57], [48, 52, 55], [46, 50, 53], [45, 48, 52]], boss: { n: T('מלכת הדבורים', 'Queen Bee'), c: '#ffcf2a', c2: '#2a2a2a', hp: 4, fly: true } },
  { k: 'sunset', n: T('טירת השקיעה', 'Sunset Keep'), ic: '🌋', sky: ['#4a2a8a', '#ff7a4a', '#ffd28a'], sun: '#ffd080', brick: ['#c8946a', '#b4805a', '#d8a47a', '#a8744e'], mortar: '#6a4430', stone: ['#6a4a5a', '#5a3a4a'], cap: '#ffb84a', crumble: '#a87a5a', ccap: '#ff9a4a', gem: '#ffcf3a', fog: '#ffae88', hill: ['#5a3a7a', '#7a4a8a', '#3a2a5a'], enemy: '#3a2a4a', flood: { c: '#ff5a1a', e: '#ff3a00', n: T('הלבה עולה!', 'Lava is rising!') }, fx: [[2.6, 1.6, .5], [2.6, 2.2, .8]], chords: [[52, 55, 59], [48, 52, 55], [50, 53, 57], [47, 50, 54]], boss: { n: T('דרקון הלהבה', 'Ember Dragon'), c: '#ff5a2a', c2: '#ffd24a', hp: 5, fire: true } },
];
const LV_PER = 5, NLV = WORLDS.length * LV_PER;

/* ---------- lights / sky ---------- */
const hemi = new THREE.HemisphereLight(C('#eaf6ff'), C('#8a9ab0'), .85); scene.add(hemi);
const sun = new THREE.DirectionalLight(C('#fff4e0'), 2.4); sun.castShadow = true;
sun.shadow.mapSize.set(E.q === 'ultra' ? 2048 : 1024, E.q === 'ultra' ? 2048 : 1024);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 9, bottom: -7, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
scene.add(sun); scene.add(sun.target);
const rim = new THREE.DirectionalLight(C('#ffffff'), .9); scene.add(rim);
scene.fog = new THREE.Fog(C('#d4ecff'), 22, 75);
function skyTex(w) { const c = cnv(8, 512), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, w.sky[0]); gr.addColorStop(.55, w.sky[1]); gr.addColorStop(1, w.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, 8, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function glowTex(col = '#ffffff', soft = .5) { const c = cnv(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, col); gr.addColorStop(soft, col.length === 7 ? col + '55' : col); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function cloudTex() { const c = cnv(256, 128), g = c.getContext('2d'); const R2 = rng(9); for (let i = 0; i < 22; i++) { const x = 40 + R2() * 176, y = 50 + R2() * 40, r = 18 + R2() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.6, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const CLOUD = cloudTex(), GLOW = glowTex('#ffffff', .25);
/* ---------- living sky: drifting clouds, mist banks and bird flocks ---------- */
const AMB = (() => {
  const grp = new THREE.Group(); scene.add(grp); const clouds = [], mists = [], flocks = []; const R2 = Math.random;
  for (let i = 0; i < 24; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: CLOUD, transparent: true, depthWrite: false, fog: true })); const c = { s, a: R2() * TAU, r: 16 + R2() * 28, y: (R2() - .5) * 60, sp: (.008 + R2() * .02) * (R2() < .5 ? 1 : -1), o: .55 + R2() * .4 }; s.scale.set(10 + R2() * 10, 5 + R2() * 4, 1); grp.add(s); clouds.push(c); }
  for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: CLOUD, transparent: true, depthWrite: false, fog: false })); const m = { s, x: (R2() - .5) * 20, z: R + 3 + R2() * 4, y: (R2() - .5) * 12, vx: (.3 + R2() * .5) * (R2() < .5 ? 1 : -1), o: .16 + R2() * .14 }; s.scale.set(10 + R2() * 7, 3 + R2() * 2.5, 1); grp.add(s); mists.push(m); }
  const wingG = new THREE.BufferGeometry().setFromPoints([V3(0, 0, -.12), V3(0, 0, .12), V3(.55, .05, 0)]); wingG.computeVertexNormals();
  const bodyG = new THREE.SphereGeometry(.12, 8, 6); bodyG.scale(2.2, 1, 1);
  const birdM = new THREE.MeshBasicMaterial({ color: '#2a2a40', side: THREE.DoubleSide, fog: true });
  const newFlock = f => { f.dir = R2() < .5 ? 1 : -1; f.x = -f.dir * (34 + R2() * 10); f.y = 2 + R2() * 9; f.z = -(7 + R2() * 12); f.v = 3 + R2() * 3; f.wait = R2() * 4; f.g.scale.setScalar(1.4 + R2() * .6); };
  for (let k = 0; k < 4; k++) { const g = new THREE.Group(); const f = { g, birds: [] }; const n = 3 + Math.floor(R2() * 4); for (let i = 0; i < n; i++) { const b = new THREE.Group(); const body = new THREE.Mesh(bodyG, birdM); b.add(body); const wl = new THREE.Mesh(wingG, birdM), wr = new THREE.Mesh(wingG, birdM); wr.scale.x = -1; b.add(wl, wr); b.position.set(-i * .9 * (i % 2 ? 1 : .8), (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5, (R2() - .5)); b.ph = R2() * 6; b.wl = wl; b.wr = wr; g.add(b); f.birds.push(b); } newFlock(f); grp.add(g); flocks.push(f); }
  const balloons = []; { const cols = [['#ff4a5a', '#ffd24a'], ['#4a8aff', '#ffffff'], ['#7a3aff', '#ff8adc'], ['#2ac87a', '#ffe14a']];
    for (let i = 0; i < 4; i++) { const c = cnv(128, 64), g2 = c.getContext('2d'); for (let k = 0; k < 8; k++) { g2.fillStyle = cols[i][k % 2]; g2.fillRect(k * 16, 0, 16, 64); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const b = new THREE.Group(); const env = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 16), new THREE.MeshStandardMaterial({ map: tx, roughness: .6 })); env.scale.set(1, 1.18, 1); b.add(env);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(.55, .25, .7, 16), new THREE.MeshStandardMaterial({ color: C(cols[i][0]), roughness: .6 })); neck.position.y = -1.55; b.add(neck);
      const bask = new THREE.Mesh(new THREE.BoxGeometry(.5, .4, .5), new THREE.MeshStandardMaterial({ color: '#8a5a2a', roughness: .9 })); bask.position.y = -2.45; b.add(bask);
      for (const [x, z] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .7, 4), new THREE.MeshBasicMaterial({ color: '#3a2a1a' })); r.position.set(x, -2.0, z); b.add(r); }
      grp.add(b); balloons.push({ b, a: i / 4 * TAU + R2(), r: 20 + R2() * 12, y: (R2() - .3) * 30, sp: (.012 + R2() * .012) * (i % 2 ? 1 : -1), bob: R2() * 6 }); } }
  return {
    recolor(w) { const cc = C(w.k === 'sunset' ? '#ffd0b8' : w.k === 'candy' ? '#fff0f8' : '#ffffff'); clouds.forEach(c => c.s.material.color = cc); mists.forEach(m => m.s.material.color = C(w.fog)); birdM.color = C(w.k === 'ice' ? '#3a4a6a' : w.k === 'candy' ? '#7a3a6a' : w.k === 'jungle' ? '#1a3a2a' : '#2a1a2a'); },
    update(dt, cy, ca, t) {
      for (const c of clouds) { c.a += c.sp * dt; if (c.y < cy - 32) c.y += 64; if (c.y > cy + 32) c.y -= 64; c.s.position.copy(polar(c.a - ca * .85, c.r, c.y)); c.s.material.opacity = c.o; }
      for (const b of balloons) { b.a += b.sp * dt; b.y += dt * .25; if (b.y < cy - 26) b.y += 52; if (b.y > cy + 26) b.y -= 52; b.b.position.copy(polar(b.a - ca * .85, b.r, b.y + Math.sin(t * .5 + b.bob) * .5)); b.b.rotation.y = t * .1 + b.bob; }
      for (const m of mists) { m.x += m.vx * dt; if (m.x > 16) m.x = -16; if (m.x < -16) m.x = 16; const yy = cy + m.y; m.s.position.set(m.x, yy, m.z); m.s.material.opacity = m.o * (1 - Math.min(1, Math.abs(m.x) / 16)) * clamp((Math.abs(m.x) - 2) / 5, 0, 1); }
      for (const f of flocks) { if (f.wait > 0) { f.wait -= dt; f.g.visible = false; continue; } f.g.visible = true; f.x += f.dir * f.v * dt; if (Math.abs(f.x) > 46) newFlock(f); f.g.position.set(f.x, cy + f.y + Math.sin(t * .8 + f.z) * .6, f.z); f.g.rotation.y = f.dir > 0 ? 0 : Math.PI; for (const b of f.birds) { const fl = Math.sin(t * 11 + b.ph) * .7; b.wl.rotation.x = fl; b.wr.rotation.x = -fl; b.position.y += Math.sin(t * 2 + b.ph) * .002; } }
    }
  };
})();

/* ---------- textures: bricks with real relief (normal map) ---------- */
function normalFromHeight(hc, str = 3) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, out = cnv(w, h), og = out.getContext('2d'), od = og.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) * str, dy = (H(x, y - 1) - H(x, y + 1)) * str; const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; od.data[i] = (dx / l * .5 + .5) * 255; od.data[i + 1] = (-dy / l * .5 + .5) * 255; od.data[i + 2] = (1 / l * .5 + .5) * 255; od.data[i + 3] = 255; }
  og.putImageData(od, 0, 0); const t = new THREE.CanvasTexture(out); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function brickTex(w, cols, mortar, rows = 8, per = 4, seed = 5) {
  const c = cnv(512, 512), g = c.getContext('2d'), hc = cnv(512, 512), hg = hc.getContext('2d'), R2 = rng(seed);
  g.fillStyle = mortar; g.fillRect(0, 0, 512, 512); hg.fillStyle = '#000'; hg.fillRect(0, 0, 512, 512);
  const bh = 512 / rows, bw = 512 / per;
  for (let r = 0; r < rows; r++) for (let k = -1; k <= per; k++) {
    const x = k * bw + (r % 2) * bw / 2, y = r * bh, rx = x + 5, ry = y + 5, rw = bw - 10, rh = bh - 10, rad = Math.min(14, rh * .3);
    g.fillStyle = cols[Math.floor(R2() * cols.length)]; g.beginPath(); g.roundRect(rx, ry, rw, rh, rad); g.fill();
    const gr = g.createLinearGradient(0, ry, 0, ry + rh); gr.addColorStop(0, 'rgba(255,255,255,.28)'); gr.addColorStop(.35, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = gr; g.fill();
    for (let i = 0; i < 26; i++) { g.fillStyle = R2() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(rx + R2() * rw, ry + R2() * rh, 1 + R2() * 3, 0, 7); g.fill(); }
    if (R2() < .15) { g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; g.beginPath(); let px = rx + R2() * rw, py = ry + 4; g.moveTo(px, py); for (let j = 0; j < 4; j++) { px += (R2() - .5) * 18; py += rh / 5; g.lineTo(px, py); } g.stroke(); }
    const hgr = hg.createLinearGradient(0, ry, 0, ry + rh); hgr.addColorStop(0, '#9a9a9a'); hgr.addColorStop(.15, '#fff'); hgr.addColorStop(.85, '#e8e8e8'); hgr.addColorStop(1, '#7a7a7a'); hg.fillStyle = hgr; hg.beginPath(); hg.roundRect(rx, ry, rw, rh, rad); hg.fill();
  }
  const map = ctex(c, 1, 1); const nm = normalFromHeight(hc, 4); nm.anisotropy = map.anisotropy; return { map, nm };
}
function capTex(w) { const c = cnv(256, 256), g = c.getContext('2d'), R2 = rng(3); g.fillStyle = w.cap; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) { g.fillStyle = w.k === 'ice' ? `rgba(150,200,255,${R2() * .18})` : w.k === 'candy' ? ['#ff6aa8', '#6ad0ff', '#ffd24a', '#7ae07a'][i % 4] : w.k === 'jungle' ? `rgba(20,90,20,${R2() * .3})` : `rgba(120,40,0,${R2() * .2})`; const s = w.k === 'candy' ? 3 : 2 + R2() * 5; if (w.k === 'candy' && R2() < .9) continue; g.fillRect(R2() * 256, R2() * 256, s, w.k === 'candy' ? 7 : s); }
  return ctex(c, .7, .7); }

/* ---------- geometry helpers ---------- */
function arcGeo(r0, r1, a0, a1, h, bevel = .05) {
  const s = new THREE.Shape(), n = Math.max(3, Math.ceil((a1 - a0) / .07));
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; const x = Math.sin(a) * r1, y = Math.cos(a) * r1; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; s.lineTo(Math.sin(a) * r0, Math.cos(a) * r0); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(Math.PI / 2); return g;
}
const polar = (a, r, y) => V3(Math.sin(a) * r, y, Math.cos(a) * r);
let camA = 0;
const wp = (a, r, y) => polar(wrap(a - camA), r, y);
const col3 = (h, m = 2) => C(h).toArray().map(v => v * m);

/* ---------- world root ---------- */
const TW = new THREE.Group(); scene.add(TW);
const SKY = new THREE.Group(); scene.add(SKY); // far scenery that slowly turns with the tower
let W = WORLDS[0], LV = null, M = null;
function buildMats(w) {
  const tb = brickTex(w, w.brick, w.mortar, 8, 4, 5), sb = brickTex(w, w.stone, 'rgba(0,0,0,.35)', 2, 3, 9);
  sb.map.repeat.set(.45, .45); sb.nm.repeat.set(.45, .45);
  const ct = capTex(w);
  return {
    tower: std('#ffffff', { map: tb.map, normalMap: tb.nm, normalScale: new THREE.Vector2(1.2, 1.2), roughness: .82 }), tmap: tb,
    trim: std(w.stone[0], { map: sb.map, normalMap: sb.nm, roughness: .7 }),
    ledge: std('#ffffff', { map: sb.map, normalMap: sb.nm, roughness: .75 }), cap: std('#ffffff', { map: ct, roughness: w.k === 'ice' ? .35 : .6 }),
    crumble: std(w.crumble, { roughness: .9, normalMap: sb.nm }), ccap: std(w.ccap, { roughness: .8 }),
    move: std('#ffd24a', { roughness: .4, metalness: .3 }), blink: new THREE.MeshPhysicalMaterial({ color: C('#b07aff'), emissive: C('#7a3aff'), emissiveIntensity: .5, roughness: .2, transparent: true, opacity: .9 }),
    ice: new THREE.MeshPhysicalMaterial({ color: C('#c8f2ff'), roughness: .05, clearcoat: 1, transparent: true, opacity: .82, emissive: C('#4ac8ff'), emissiveIntensity: .12 }),
    iceL: new THREE.MeshPhysicalMaterial({ color: C('#bfeaff'), roughness: .08, clearcoat: 1, clearcoatRoughness: .1, emissive: C('#3ab8ff'), emissiveIntensity: .18, sheen: .4, sheenColor: C('#ffffff') }),
    moss: std(w.k === 'ice' ? '#ffffff' : '#62c43a', { roughness: .95, ...(w.k === 'ice' ? { emissive: C('#cfe8ff'), emissiveIntensity: .15 } : {}) }), lava: new THREE.MeshBasicMaterial({ color: C('#ffb02a') }),
    choc: std('#6a3a1c', { roughness: .35 }), frost: std('#ffb4d8', { roughness: .35 }), red: std('#ff2a3a', { roughness: .35 }), leaf: std('#3aa83a', { roughness: .7, side: THREE.DoubleSide }), leaf2: std('#2a8a2a', { roughness: .7, side: THREE.DoubleSide }),
    snow: std('#ffffff', { roughness: .8, emissive: C('#dfefff'), emissiveIntensity: .12 }), pine: std('#2a7a4a', { roughness: .8 }), bark: std('#6a4a2a', { roughness: .9 }), banner: std('#c8202a', { roughness: .7, side: THREE.DoubleSide }), goldM: std('#ffc82a', { metalness: .8, roughness: .25 }), templeS: std('#8a8a68', { roughness: .9 }), moss2: std(w.k === 'ice' ? '#e8f4ff' : '#3e9a28', { roughness: .9 }), plank: std('#9a6a3a', { roughness: .85 }),
    gem: new THREE.MeshPhysicalMaterial({ color: C(w.gem), emissive: C(w.gem), emissiveIntensity: .7, roughness: .08, clearcoat: 1, metalness: .1 }),
    spike: std('#e8eef8', { roughness: .25, metalness: .75 }), wood: std('#9a6a3a', { roughness: .8 }), metal: std('#5a6478', { metalness: .7, roughness: .35 }),
    enemy: std(w.enemy, { roughness: .45 }), dark: std('#1c1830', { roughness: .4 }), white: std('#ffffff', { roughness: .25 }),
    spring: std('#ff4a5a', { roughness: .4 }), coil: std('#c8d0dc', { metalness: .8, roughness: .25 }),
    flag: std('#ff4a5a', { roughness: .6, side: THREE.DoubleSide }), flagOn: std('#ffd24a', { roughness: .4, emissive: C('#ffb000'), emissiveIntensity: .5, side: THREE.DoubleSide }),
    pole: std('#e8e8f0', { metalness: .6, roughness: .3 }), box: std('#ffc21a', { roughness: .35, metalness: .25, emissive: C('#ff8a00'), emissiveIntensity: .15 }), boxUsed: std('#9a8a7a', { roughness: .8 }),
    glowWin: new THREE.MeshBasicMaterial({ color: C(w.k === 'ice' ? '#bfe8ff' : '#ffcf6a') }),
    flood: new THREE.MeshPhysicalMaterial({ color: C(w.flood.c), emissive: C(w.flood.e), emissiveIntensity: w.k === 'sunset' ? 1.2 : .25, roughness: w.k === 'jungle' ? .05 : .5, clearcoat: w.k === 'jungle' ? 1 : 0, transparent: true, opacity: w.k === 'jungle' ? .85 : .97 }),
  };
}

/* ---------- hero ---------- */
let HERO = buildLook(S.look), SPIN = [];
const hero = new THREE.Group(); hero.add(HERO.g); HERO.g.scale.setScalar(.9); scene.add(hero);
function setLook() { hero.remove(HERO.g); HERO.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); HERO = buildLook(S.look); HERO.g.scale.setScalar(.9); hero.add(HERO.g); shadowAll(HERO.g, true, false); SPIN = []; HERO.g.traverse(o => { if (o.userData.spin) SPIN.push(o); }); }
setLook();
const shieldM = new THREE.Mesh(new THREE.SphereGeometry(.85, 24, 18), new THREE.MeshPhysicalMaterial({ color: C('#7ad8ff'), emissive: C('#3aa8ff'), emissiveIntensity: .6, transparent: true, opacity: .28, roughness: .1, depthWrite: false })); shieldM.position.y = .6; hero.add(shieldM); shieldM.visible = false;
const wings = new THREE.Group(); for (const s of [-1, 1]) { const wgg = new THREE.Mesh(new THREE.CircleGeometry(.34, 16, 0, Math.PI), new THREE.MeshPhysicalMaterial({ color: '#ffffff', emissive: C('#bfe8ff'), emissiveIntensity: .6, side: THREE.DoubleSide, transparent: true, opacity: .9 })); wgg.position.set(s * .12, .85, -.3); wgg.rotation.set(0, s * .9, s * .6); wings.add(wgg); } hero.add(wings); wings.visible = false;
const blob = new THREE.Mesh(new THREE.CircleGeometry(.32, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .25, depthWrite: false })); blob.rotation.x = -Math.PI / 2; scene.add(blob);

/* ---------- level generation (stages + endless) ---------- */
const WCH = 25; // endless: floors per world
const worldAt = f => Math.floor(Math.max(0, f) / WCH) % WORLDS.length;
const diffAt = f => Math.min(1.6, f / 110);
function featFor(wi, diff, first, st) {
  return {
    crumble: first ? .1 : Math.min(.55, .15 + diff * .35), ice: wi === 0 ? .14 : wi === 3 ? .06 : 0, move: wi >= 1 ? .1 + wi * .03 : st >= 3 ? .08 : 0, blink: wi >= 2 ? .1 : diff > 1 ? .08 : 0,
    roller: .14 + diff * .12, slime: wi >= 1 || diff > .5 ? .12 + diff * .08 : 0, spiky: wi >= 2 || (wi === 1 && st >= 2) || diff > .7 ? .1 + Math.max(0, diff - 1) * .1 : 0, flyer: wi >= 1 || st >= 2 ? .09 + diff * .1 : 0,
    cannon: wi >= 2 || (wi === 1 && st >= 3) || diff > .8 ? .07 + diff * .05 : 0, icicle: (wi === 0 && st >= 1) || wi === 3 ? .12 + Math.max(0, diff - 1) * .1 : 0,
  };
}
function makeL(o) {
  const L = Object.assign({ ledges: [], gems: [], ladders: [], spikes: [], enemies: [], springs: [], flags: [], boxes: [], icicles: [], cannons: [], segs: [], totalGems: 0 }, o);
  L.add = (f, ac, len, type = 'stone', extra = {}) => { const hw = len / 2 / RP; const l = Object.assign({ f, ac, base: ac, hw, type, y: f * FH, t0: 0, gone: false, ph: L.gen.R2() * 6, wi: L.endless ? worldAt(f) : L.wi }, extra); L.ledges.push(l); return l; };
  return L;
}
function genRange(L, f0, f1) {
  const g = L.gen, R2 = g.R2, add = L.add;
  for (let f = f0; f < f1; f++) {
    const wi = L.endless ? worldAt(f) : L.wi, diff = L.endless ? diffAt(f) : L.diff, st = L.endless ? Math.min(4, Math.floor(diff * 4)) : L.st;
    const feat = featFor(wi, diff, !L.endless && L.li === 0, st), prev = g.prev, dir = g.dir, cap = Math.min(1, diff);
    if (f < f1 - 2 && f > 2 && R2() < .1) {
      const la = prev.ac + (R2() - .5) * prev.hw; L.ladders.push({ ac: la, y0: (f - 1) * FH, y1: (f + 1) * FH, wi });
      const len = 2.4 + R2() * 1.2; g.prev = add(f + 1, la + dir * (len / 2 - .5) / RP, len, 'stone');
      L.gems.push({ a: la, y: f * FH + .4, wi }); f++; continue;
    }
    const cp = !L.endless && f % 8 === 0;
    let len = cp ? 3.6 : Math.max(1.4, 1.9 + R2() * 1.7 - cap * .5 - Math.max(0, diff - 1) * .3);
    const gap = -1.2 + R2() * (1.6 + cap * .6);
    const ac = prev.ac + dir * prev.hw + dir * (gap + len / 2) / RP;
    let type = 'stone';
    if (!cp && f > 1) { const r = R2(); let acc = 0; for (const k of ['crumble', 'ice', 'move', 'blink']) { acc += feat[k]; if (r < acc) { type = k; break; } } }
    const ex = {}; if (type === 'move') { ex.amp = (.7 + R2() * .5) / RP; ex.w = .8 + R2() * .6 + Math.max(0, diff - 1) * .5; len = Math.max(len, 2); } if (type === 'blink') { ex.per = 3.2 - Math.max(0, diff - 1) * .8; ex.off = R2() * 3.2; }
    const l = add(f, ac, len, type, ex);
    if (cp) { l.cp = true; L.flags.push({ l, a: ac, y: f * FH, on: false, wi }); }
    const solid = type === 'stone' && !cp && f > 2;
    const eMul = 1 + Math.max(0, diff - 1) * .8;
    if (solid && len > 2.6 && R2() < .18 + cap * .22) L.spikes.push({ l, len: .6 + R2() * .3, wi });
    else if (solid && len > 2.4 && R2() < (feat.roller + feat.slime + feat.spiky) * eMul) { const r = R2() * (feat.roller + feat.slime + feat.spiky); const kind = r < feat.roller ? 'roller' : r < feat.roller + feat.slime ? 'slime' : 'spiky'; L.enemies.push({ kind, l, a: ac, sp: (.8 + R2() * .7 + diff) * (R2() < .5 ? 1 : -1), alive: true, y: f * FH, ph: R2() * 6, wi }); }
    else if (solid && f < f1 - 3 && R2() < .07) L.springs.push({ l, a: ac + (R2() - .5) * l.hw, wi });
    if (f > 3 && R2() < feat.flyer * eMul) L.enemies.push({ kind: 'flyer', a: ac + (R2() - .5) * 2, y: f * FH + .9, base: f * FH + .9, sp: (1.2 + diff) * (R2() < .5 ? 1 : -1), amp: .5, alive: true, ph: R2() * 6, range: 1.4 + R2(), wi });
    if (f > 4 && R2() < feat.cannon * eMul) { const ca = ac + (R2() < .5 ? -1 : 1) * (l.hw + (.4 + R2() * .6) / RP); L.cannons.push({ a: ca, y: f * FH + .55, dir: R2() < .5 ? 1 : -1, per: Math.max(1.4, 3 - diff), t: R2() * 2, f, wi }); }
    if (f > 2 && R2() < feat.icicle) L.icicles.push({ a: ac + (R2() - .5) * l.hw, y: f * FH + FH * 2 - .35, f, state: 0, t: 0, wi });
    if (R2() < .5) { const n = 1 + Math.floor(R2() * 3); for (let i = 0; i < n; i++) L.gems.push({ a: ac + (i - (n - 1) / 2) * .55 / RP, y: f * FH + .55, wi }); }
    if (f > 1 && R2() < .18) { const bl = 1.8, side = -dir; const ba = ac + side * (l.hw + (1 + R2() * .7 + bl / 2) / RP); add(f, ba, bl, 'stone', { bonus: true }); for (let i = -1; i <= 1; i++) L.gems.push({ a: ba + i * .5 / RP, y: f * FH + .55, wi }); }
    if (f > 2 && f % 6 === 3) L.boxes.push({ a: ac + (R2() - .5) * l.hw * .6, y: f * FH + 2.05, f, used: false, kind: pickPower(R2, wi, L.endless), wi, chk: true });
    g.prev = l; if (R2() < .22) g.dir = -dir;
  }
  // power boxes must not sit inside the ledge above
  L.boxes = L.boxes.filter(b => !b.chk || (delete b.chk, !L.ledges.some(l => l.f === b.f + 1 && Math.abs(wrap(b.a - l.ac)) < l.hw + .5 / RP)) || b.mesh);
}
function genLevel(li) {
  const wi = Math.floor(li / LV_PER), st = li % LV_PER, w = WORLDS[wi], diff = li / (NLV - 1), boss = st === LV_PER - 1;
  const F = boss ? 10 + wi * 2 : Math.round(12 + li * 1.6);
  const L = makeL({ li, wi, st, w, F, boss, diff, time: Math.round(F * 2 + 24 + (boss ? 40 : 0)), gen: { R2: rng(li * 977 + 13), prev: { ac: 0, hw: .5 }, dir: 1 } });
  L.flood = !boss && (st >= 2 || (wi >= 1 && st >= 1)) ? { y: -3, sp: .3 + wi * .09 + st * .03, wait: 5 } : null;
  L.add(0, 0, TAU * RP, 'stone', { ring: true });
  genRange(L, 1, F);
  const prev = L.gen.prev, dir = L.gen.dir;
  if (boss) { L.goal = L.add(F, 0, TAU * RP, 'stone', { ring: true, arena: true }); L.goalA = prev.ac; L.bossDef = Object.assign({ hp: w.boss.hp }, w.boss); }
  else { L.goal = L.add(F, prev.ac + dir * (prev.hw + .2 / RP), 4.4, 'stone', { goal: true }); L.goalA = L.goal.ac; }
  L.totalGems = L.gems.length;
  return L;
}
function genEndless() {
  const L = makeL({ endless: true, li: -1, wi: 0, st: 0, w: WORLDS[0], F: WCH * 2, boss: false, diff: 0, time: 0, gen: { R2: rng((Date.now() & 0xffff) + 7), prev: { ac: 0, hw: .5 }, dir: 1 }, genTo: 0 });
  L.flood = { y: -3, sp: .32, wait: 7 };
  L.add(0, 0, TAU * RP, 'stone', { ring: true });
  genRange(L, 1, WCH); L.genTo = WCH;
  return L;
}
function pickPower(R2, wi, endless) { const pool = ['shield', 'wings', 'magnet', 'heart', 'fire', 'fire']; if (!endless) pool.push('clock'); else pool.push('heart', 'shield'); if (wi >= 2) pool.push('fire', 'shield'); return pick(R2, pool); }
const POW = { fire: { ic: '🔥', n: T('כדורי אש!', 'Fireballs!'), d: 20 }, shield: { ic: '🛡️', n: T('מגן!', 'Shield!'), d: 0 }, wings: { ic: '🪽', n: T('קפיצה כפולה!', 'Double jump!'), d: 20 }, magnet: { ic: '🧲', n: T('מגנט יהלומים!', 'Gem magnet!'), d: 18 }, clock: { ic: '⏱️', n: T('‎+10 שניות!', '+10 seconds!'), d: 0 }, heart: { ic: '❤️', n: T('לב נוסף!', 'Extra heart!'), d: 0 } };

/* ---------- building ---------- */
const MATS = {}; const matsFor = wi => MATS[wi] || (MATS[wi] = buildMats(WORLDS[wi]));
const useW = wi => { W = WORLDS[wi]; M = matsFor(wi); };
function clearWorld() { for (const g of [TW, SKY]) while (g.children.length) { const c = g.children.pop(); c.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } }
let portal = null, floodMesh = null, bossObj = null;
function emissiveBox(c) { const m = new THREE.SpriteMaterial({ map: GLOW, color: C(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); return new THREE.Sprite(m); }
function applySky(wi) {
  const w = WORLDS[wi]; scene.background = skyTex(w); scene.fog.color = C(w.fog); hemi.color = C(w.sky[2]); hemi.groundColor = C(w.hill[1]).multiplyScalar(.6); sun.color = C(w.sun); rim.color = C(w.sky[1]);
  while (SKY.children.length) { const c = SKY.children.pop(); c.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  const HR = rng(wi * 31 + 1);
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU + HR() * .1, r = 34 + HR() * 18, h = 8 + HR() * 22; const m = new THREE.Mesh(w.k === 'candy' ? new THREE.SphereGeometry(4 + HR() * 5, 20, 12, 0, TAU, 0, Math.PI / 2).scale(1, h / 9, 1) : new THREE.ConeGeometry(4 + HR() * 7, h, 5 + Math.floor(HR() * 3)), w.k === 'candy' ? std(['#ff7ab8', '#7ae0a0', '#ffd24a', '#b48aff', '#6ad0ff'][i % 5], { roughness: .25 }) : std(w.hill[i % 3], { roughness: .95, flatShading: true })); m.position.copy(polar(a, r, w.k === 'candy' ? -6 : h / 2 - 7)); m.rotation.y = HR() * 3; if (w.k === 'ice' || w.k === 'jungle') { const cap = new THREE.Mesh(new THREE.ConeGeometry(2.4, h * .3, 5), std(w.k === 'ice' ? '#ffffff' : '#2a6a2a', { flatShading: true })); cap.position.y = h * .36; m.add(cap); } SKY.add(m); }
  const sea = new THREE.Mesh(new THREE.CircleGeometry(90, 48), std(w.k === 'sunset' ? '#ff7a3a' : w.k === 'candy' ? '#7a3a1c' : w.k === 'jungle' ? '#2a8a7a' : '#d8ecff', { roughness: .3, emissive: C(w.k === 'sunset' ? '#ff3a00' : '#000000'), emissiveIntensity: w.k === 'sunset' ? .5 : 0 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -5.5; SKY.add(sea);
  const sunS = emissiveBox(w.sun); sunS.scale.setScalar(22); sunS.position.set(-18, 20, -40); sunS.material.opacity = .9; SKY.add(sunS); SKY.sunS = sunS;
  // landmarks that ride along with the climb (parallax), one set per world
  const land = new THREE.Group(); SKY.add(land); SKY.land = land;
  if (w.k === 'candy') { const sw = (() => { const c = cnv(256, 256), g = c.getContext('2d'); const cols = ['#ff3a8a', '#ffffff', '#ffd24a', '#3ac8ff']; for (let k = 0; k < 24; k++) { g.fillStyle = cols[k % 4]; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 128, k / 24 * TAU, (k + 1) / 24 * TAU + .02); g.fill(); } return ctex(c); })();
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + HR() * .3, r = 26 + HR() * 14, h = 6 + HR() * 16, lp = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, h, 10), std('#ffffff', { roughness: .3 })); st.position.y = h / 2; lp.add(st); const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.6 + HR() * 1.5, 2.6, .6, 32), [std('#ffffff', { roughness: .2 }), std('#ffffff', { map: sw, roughness: .2 }), std('#ffffff', { map: sw, roughness: .2 })]); disc.rotation.x = Math.PI / 2; disc.position.y = h + 2.5; lp.add(disc); lp.position.copy(polar(a, r, -8)); lp.rotation.y = a + Math.PI; land.add(lp); }
    for (let i = 0; i < 6; i++) { const a = HR() * TAU; const cc = candyCane(2 + HR() * 1.2); cc.scale.setScalar(7 + HR() * 3); cc.position.copy(polar(a, 30 + HR() * 12, -8)); cc.rotation.y = HR() * TAU; land.add(cc); } }
  if (w.k === 'ice') { const c = cnv(64, 256), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(160,90,255,0)'); gr.addColorStop(.35, 'rgba(160,90,255,.55)'); gr.addColorStop(.7, 'rgba(60,255,170,.75)'); gr.addColorStop(1, 'rgba(60,255,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); const tx = ctex(c);
    for (let k = 0; k < 3; k++) { const geo = new THREE.PlaneGeometry(70, 16, 40, 1); const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * .12 + k * 2) * 5); const au = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, opacity: .55 })); au.position.copy(polar(Math.PI + (k - 1) * .9, 48, 16 + k * 3)); au.lookAt(0, 16, 0); au.userData.aurora = k; land.add(au); }
    for (let i = 0; i < 16; i++) { const a = HR() * TAU, r = 16 + HR() * 30, rad = 3 + HR() * 6, hh = 1 + HR() * 3; const fl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.08, hh, 6 + Math.floor(HR() * 3)), std(['#cfe6f8', '#b8d8f0', '#e4f2fc'][i % 3], { roughness: .6, flatShading: true })); fl.position.copy(polar(a, r, -6 - hh / 2 + HR() * 2.5)); fl.rotation.y = HR() * 3; const top = new THREE.Mesh(new THREE.CylinderGeometry(rad * .98, rad * .98, .4, fl.geometry.parameters.radialSegments), std('#ffffff', { roughness: .8, flatShading: true })); top.position.y = hh / 2 + .15; fl.add(top); land.add(fl); }
    for (let i = 0; i < 5; i++) { const a = HR() * TAU; const ig = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 12, 0, TAU, 0, Math.PI / 2), std('#f4faff', { roughness: .5 })); ig.position.copy(polar(a, 24 + HR() * 10, -5.4)); land.add(ig); } }
  if (w.k === 'jungle') { const py = new THREE.Group(); const pm = std('#8a8a62', { roughness: .95, flatShading: true }); for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(18 - k * 2.4, 2.2, 18 - k * 2.4), pm); b.position.y = k * 2.2; py.add(b); const mo = new THREE.Mesh(new THREE.BoxGeometry(18.2 - k * 2.4, .4, 18.2 - k * 2.4), std('#4a9a3a', { roughness: .9 })); mo.position.y = k * 2.2 + 1.2; py.add(mo); } const top = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), pm); top.position.y = 16.5; py.add(top); const eye = emissiveBox('#5aff6a'); eye.scale.setScalar(5); eye.position.y = 16.5; py.add(eye); py.position.copy(polar(Math.PI * .8, 52, -8)); land.add(py);
    for (let i = 0; i < 10; i++) { const a = HR() * TAU, r = 24 + HR() * 16, h = 10 + HR() * 12, t = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(.5, .9, h, 8), std('#6a4a2a', { roughness: .95 })); tr.position.y = h / 2; t.add(tr); for (let k = 0; k < 4; k++) { const cn = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6 + HR() * 1.4, 0), std(['#2a8a3a', '#3aa84a', '#1f7030'][k % 3], { roughness: .9, flatShading: true })); cn.position.set((HR() - .5) * 3, h + (HR() - .3) * 2, (HR() - .5) * 3); t.add(cn); } t.position.copy(polar(a, r, -8)); land.add(t); }
    const wf = (() => { const c = cnv(64, 256), g = c.getContext('2d'); for (let y = 0; y < 256; y += 4) { g.fillStyle = `rgba(255,255,255,${.35 + Math.random() * .5})`; g.fillRect(Math.random() * 64, y, 6 + Math.random() * 20, 3); } return ctex(c, 1, 3); })(); const fall = new THREE.Mesh(new THREE.PlaneGeometry(5, 40), new THREE.MeshBasicMaterial({ map: wf, transparent: true, opacity: .8, color: '#bff0ff', depthWrite: false })); fall.position.copy(polar(Math.PI * 1.25, 40, 8)); fall.lookAt(0, 8, 0); fall.userData.fall = 1; land.add(fall); }
  if (w.k === 'sunset') { const vol = new THREE.Mesh(new THREE.ConeGeometry(22, 30, 24, 1, true), std('#3a2440', { roughness: .95, flatShading: true })); vol.position.copy(polar(Math.PI, 60, 4)); land.add(vol); const crat = emissiveBox('#ff6a1a'); crat.scale.setScalar(16); crat.position.copy(polar(Math.PI, 60, 18)); crat.material.opacity = .9; land.add(crat); crat.userData.pulse = 1;
    for (let k = 0; k < 3; k++) { const lv = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 22), new THREE.MeshBasicMaterial({ color: '#ff7a1a', fog: false })); lv.position.copy(polar(Math.PI + (k - 1) * .12, 55, 6)); lv.lookAt(0, 6, 0); lv.rotation.z = (k - 1) * .35; land.add(lv); }
    for (let i = 0; i < 7; i++) { const a = Math.PI * .3 + HR() * Math.PI * 1.1, ct = new THREE.Group(), h = 6 + HR() * 9; const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, h, 10), std('#4a2a4a', { roughness: .9 })); tw.position.y = h / 2; ct.add(tw); const rf = new THREE.Mesh(new THREE.ConeGeometry(2, 3, 10), std('#2a1a3a', { roughness: .8 })); rf.position.y = h + 1.5; ct.add(rf); const win = emissiveBox('#ffb84a'); win.scale.setScalar(1.5); win.position.set(0, h * .7, 1.5); ct.add(win); ct.position.copy(polar(a, 34 + HR() * 12, -7)); land.add(ct); } }
  AMB.recolor(w);
}
/* ---------- themed world dressing: every world looks like its name ---------- */
const DG = { sph: new THREE.SphereGeometry(.1, 14, 10), cone: new THREE.ConeGeometry(.1, .2, 10), cyl: new THREE.CylinderGeometry(.1, .1, .1, 14), box: new THREE.BoxGeometry(.1, .1, .1), tor: new THREE.TorusGeometry(.1, .04, 10, 20), half: new THREE.SphereGeometry(.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2) };
const DMC = {}; const dm = (c, o = {}) => DMC[c + JSON.stringify(o)] || (DMC[c + JSON.stringify(o)] = std(c, Object.assign({ roughness: .45 }, o)));
function dmesh(geo, mat, parent, x, y, z, sx = 1, sy = sx, sz = sx) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m; }
let STRIPE = null; function stripeT() { if (STRIPE) return STRIPE; const c = cnv(64, 64), g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ff2a3a'; for (let i = -64; i < 128; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 11, 0); g.lineTo(i + 75, 64); g.lineTo(i + 64, 64); g.fill(); } STRIPE = ctex(c, 1, 3); return STRIPE; }
function candyCane(h = .9) { const g = new THREE.Group(); const m = std('#ffffff', { map: stripeT(), roughness: .25 }); const st = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, h, 12), m); st.position.y = h / 2; g.add(st); const hk = new THREE.Mesh(new THREE.TorusGeometry(.16, .06, 10, 18, Math.PI), m); hk.position.set(.16, h, 0); g.add(hk); return g; }
function cupcake() { const g = new THREE.Group(); dmesh(new THREE.CylinderGeometry(.17, .12, .2, 16), dm('#f4c88a'), g, 0, .1, 0); dmesh(DG.half, M.frost, g, 0, .2, 0, 1.9, 1.5, 1.9); dmesh(DG.sph, dm('#ff1a3a', { roughness: .2 }), g, 0, .37, 0, .55); for (let i = 0; i < 8; i++) { const a = i * 2.4; dmesh(DG.box, dm(['#ffd24a', '#4ac8ff', '#7ae07a', '#ffffff'][i % 4]), g, Math.sin(a) * .12, .3, Math.cos(a) * .12, .25, .12, .6).rotation.y = a; } return g; }
function snowPine(sc = 1) { const g = new THREE.Group(); dmesh(DG.cyl, M.bark, g, 0, .08, 0, .5, 1.6, .5); for (let i = 0; i < 3; i++) { dmesh(DG.cone, M.pine, g, 0, .28 + i * .2, 0, 2.2 - i * .55, 1.6, 2.2 - i * .55); dmesh(DG.cone, M.snow, g, 0, .34 + i * .2, 0, (2.2 - i * .55) * .7, .9, (2.2 - i * .55) * .7); } g.scale.setScalar(sc); return g; }
function snowman() { const g = new THREE.Group(); dmesh(DG.sph, M.snow, g, 0, .16, 0, 1.7); dmesh(DG.sph, M.snow, g, 0, .4, 0, 1.2); dmesh(DG.sph, M.snow, g, 0, .58, 0, .85); const n = dmesh(DG.cone, dm('#ff8a1a'), g, 0, .58, .1, .25, .7, .25); n.rotation.x = Math.PI / 2; for (const s of [-1, 1]) dmesh(DG.sph, M.dark, g, s * .035, .62, .075, .12); dmesh(DG.cyl, M.dark, g, 0, .7, 0, .7, .4, .7); dmesh(DG.cyl, M.dark, g, 0, .79, 0, .5, 1.1, .5); const sc = dmesh(DG.tor, dm('#ff3a4a'), g, 0, .5, 0, .9, .9, .9); sc.rotation.x = Math.PI / 2; return g; }
function fern(DRr) { const g = new THREE.Group(); const fg = new THREE.PlaneGeometry(.14, .55); fg.translate(0, .27, 0); for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(fg, i % 2 ? M.leaf : M.leaf2); f.rotation.y = i * 1.05; f.rotation.x = -.5 - DRr() * .3; g.add(f); } return g; }
function mushroom() { const g = new THREE.Group(); dmesh(DG.cyl, dm('#fff4e0'), g, 0, .08, 0, .5, 1.6, .5); dmesh(DG.half, dm('#e8302a'), g, 0, .15, 0, 1.6, 1.1, 1.6); for (let i = 0; i < 5; i++) { const a = i * 1.3; dmesh(DG.sph, dm('#ffffff'), g, Math.sin(a) * .1, .2 + (i % 2) * .03, Math.cos(a) * .1, .22); } return g; }
function brazier() { const g = new THREE.Group(); dmesh(DG.cyl, M.metal, g, 0, .12, 0, .4, 2.4, .4); dmesh(new THREE.CylinderGeometry(.2, .12, .14, 14), M.metal, g, 0, .3, 0); const f = dmesh(DG.cone, new THREE.MeshBasicMaterial({ color: '#ffb02a' }), g, 0, .46, 0, 1.3, 1.6, 1.3); f.userData.flame = 1; const gl = emissiveBox('#ff7a1a'); gl.scale.setScalar(1.4); gl.position.y = .45; gl.material.opacity = .7; g.add(gl); return g; }
function dressLedge(grp, l, b0, b1) {
  const span = b1 - b0, end = Math.random() < .5 ? b0 + .1 : b1 - .1, put = (o, a, r = R + DEP - .25) => { o.position.copy(polar(a, r, .05)); o.rotation.y = a; grp.add(o); return o; };
  if (W.k === 'candy') { const r = Math.random(); if (r < .22) put(cupcake(), end); else if (r < .4) { const cc = put(candyCane(.7 + Math.random() * .3), end, R + DEP - .12); cc.rotation.y += Math.PI / 2; } else if (r < .55) for (let i = 0; i < 3; i++) put(new THREE.Mesh(DG.half, dm(['#ff4a8a', '#7ae07a', '#ffd24a', '#b45aff'][Math.floor(Math.random() * 4)], { roughness: .2 })), end + (i - 1) * .07 * Math.sign(b1 - end), R + DEP - .2).scale.set(1.2, 1.4, 1.2);
    // chocolate drips are already there; add sprinkles on the frosting
  }
  else if (W.k === 'ice') { const r = Math.random(); if (r < .2) put(snowPine(.8 + Math.random() * .4), end); else if (r < .27 && span > .7) put(snowman(), end); else if (r < .45) for (let i = 0; i < 3; i++) put(new THREE.Mesh(DG.sph, M.snow), end + (i - 1) * .05, R + DEP - .2 - i * .08).scale.set(1.6, .6, 1.6); }
  else if (W.k === 'jungle') { const r = Math.random(); if (r < .35) put(fern(Math.random), end); else if (r < .5) put(mushroom(), end); else if (r < .6) { const b = put(new THREE.Group(), end); for (let i = 0; i < 4; i++) { const ba = new THREE.Mesh(new THREE.CapsuleGeometry(.04, .2, 4, 8), dm('#ffd84a')); ba.position.set((i - 1.5) * .06, .15, 0); ba.rotation.z = (i - 1.5) * .25; b.add(ba); } } }
  else if (W.k === 'sunset') { if (Math.random() < .45) { const n = 2 + Math.floor(span / .25); for (let i = 0; i < n; i++) { const a = b0 + (i + .5) / n * span + (Math.random() - .5) * .05; const cr = new THREE.Mesh(DG.box, M.lava); cr.position.copy(polar(a, R + DEP * (.4 + Math.random() * .5), .045)); cr.rotation.y = a + (Math.random() - .5) * 1.5; cr.scale.set(.25 + Math.random() * .5, .12, 1.8 + Math.random() * 2); grp.add(cr); } }
    const r = Math.random(); if (r < .18) put(brazier(), end); else if (r < .45) for (let a = b0 + .06; a < b1; a += .2) { const mer = new THREE.Mesh(DG.box, M.trim); mer.position.copy(polar(a, R + DEP + .02, .14)); mer.rotation.y = a; mer.scale.set(1.6, 2.2, 1.2); grp.add(mer); } }
}
/* tower-wall set pieces */
function templeFace(seg, a, y) { const g = new THREE.Group(); dmesh(DG.box, M.templeS, g, 0, 0, .05, 7, 7, 1.2); for (const s of [-1, 1]) { dmesh(DG.box, M.dark, g, s * .17, .12, .12, 1.4, .8, .3); dmesh(DG.sph, dm('#5aff6a', { emissive: C('#2aff4a'), emissiveIntensity: 1 }), g, s * .17, .12, .14, .35); } dmesh(DG.box, M.dark, g, 0, -.18, .12, 3, .5, .3); for (let i = -2; i <= 2; i++) dmesh(DG.box, M.templeS, g, i * .1, -.18, .14, .5, .7, .3); dmesh(DG.box, M.templeS, g, 0, .42, .08, 8, 1.4, 1.4); dmesh(DG.box, M.moss, g, 0, .5, .1, 8.2, .5, 1.5); g.position.copy(polar(a, R + .02, y)); g.rotation.y = a; seg.add(g); }
function castleBanner(seg, a, y) { const g = new THREE.Group(); dmesh(DG.cyl, M.goldM, g, 0, 0, .14, .25, 7, .25).rotation.z = Math.PI / 2; const geo = new THREE.PlaneGeometry(.55, 1.1, 1, 4); const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) if (pos.getY(i) < -.5) pos.setY(i, pos.getY(i) + (Math.abs(pos.getX(i)) < .01 ? .25 : 0)); geo.computeVertexNormals(); const b = new THREE.Mesh(geo, M.banner); b.position.set(0, -.56, .13); g.add(b);
  const em = dmesh(new THREE.CircleGeometry(.12, 5), M.goldM, g, 0, -.4, .14); em.rotation.z = Math.PI / 2; g.position.copy(polar(a, R + .02, y)); g.rotation.y = a; seg.add(g); }
function wallCandy(seg, a, y, DR) { const k = DR(); let o; if (k < .4) { o = candyCane(.8); o.rotation.z = (DR() - .5) * .8; } else if (k < .75) { o = new THREE.Group(); dmesh(new THREE.TorusGeometry(.22, .1, 12, 24), dm('#e8b06a'), o, 0, 0, .1); dmesh(new THREE.TorusGeometry(.22, .1, 12, 24, Math.PI * 2), dm(pick(DR, ['#ff7ab8', '#7a3a1c', '#ffffff', '#b45aff'])), o, 0, 0, .14, 1, 1, .5); }
  else { o = new THREE.Group(); const cm = dm(pick(DR, ['#ff3a6a', '#3ac8ff', '#ffd24a', '#7ae07a']), { roughness: .2 }); dmesh(DG.sph, cm, o, 0, 0, .14, 1.5, 1.2, 1); for (const s of [-1, 1]) dmesh(DG.cone, cm, o, s * .2, 0, .14, .8, 1, .8).rotation.z = s * Math.PI / 2; }
  o.position.copy(polar(a, R + .02, y)); o.rotation.y = a; seg.add(o); }

/* ---------- moss, bunting, milestone signs (poster look + things to see on the way up) ---------- */
const MOSS_G = { clump: new THREE.SphereGeometry(.16, 10, 7), drip: new THREE.CapsuleGeometry(.045, .16, 4, 8) };
function addMoss(grp, b0, b1) {
  const span = b1 - b0, len = span * (.45 + Math.random() * .45), s0 = b0 + Math.random() * (span - len), s1 = s0 + len;
  const pad = new THREE.Mesh(arcGeo(R + DEP * .3, R + DEP + .09, s0, s1, .05, .025), M.moss); pad.position.y = .085; pad.receiveShadow = true; grp.add(pad);
  const nc = 3 + Math.floor(len / .12); for (let i = 0; i < nc; i++) { const a = s0 + Math.random() * len, r = R + DEP * (.35 + Math.random() * .7); const c = new THREE.Mesh(MOSS_G.clump, Math.random() < .3 ? M.moss2 : M.moss); c.scale.set(.6 + Math.random() * .7, .35 + Math.random() * .25, .6 + Math.random() * .7); c.position.copy(polar(a, r, .1)); grp.add(c); }
  const nd = 2 + Math.floor(len / .1); for (let i = 0; i < nd; i++) { const a = s0 + (i + .5) / nd * len + (Math.random() - .5) * .04, L = .5 + Math.random() * 1.1; const d = new THREE.Mesh(MOSS_G.drip, i % 2 ? M.moss2 : M.moss); d.scale.set(1, L, 1); d.position.copy(polar(a, R + DEP + .075, .05 - .13 * L)); grp.add(d); }
}
const FLAG_G = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.13, 0, 0, .13, 0, 0, 0, -.3, 0], 3)); g.computeVertexNormals(); return g; })();
function addBunting(seg, a, y, span, DR) {
  const pts = []; const N = 14; for (let i = 0; i <= N; i++) { const t = i / N; pts.push(polar(a + span * t, R + .1, y - Math.sin(t * Math.PI) * .35)); }
  const cv = new THREE.CatmullRomCurve3(pts); const rope = new THREE.Mesh(new THREE.TubeGeometry(cv, 24, .018, 4, false), M.dark); seg.add(rope);
  const nf = Math.round(span * 9), cols = W.k === 'ice' ? ['#ff4a5a', '#ffffff', '#4a8aff', '#ffd24a'] : W.k === 'jungle' ? ['#ffd24a', '#ff6a3a', '#ff4a8a', '#ffffff'] : W.k === 'candy' ? ['#ff4a8a', '#4ac8ff', '#ffd24a', '#7ae07a'] : ['#ffd24a', '#ff4a3a', '#7a3aff', '#ffffff'];
  const im = new THREE.InstancedMesh(FLAG_G, new THREE.MeshStandardMaterial({ roughness: .6, side: THREE.DoubleSide }), nf); const o = new THREE.Object3D();
  for (let i = 0; i < nf; i++) { const t = (i + .5) / nf, p = cv.getPoint(t); o.position.copy(p); o.rotation.set(0, a + span * t, (DR() - .5) * .25); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C(cols[i % cols.length])); }
  seg.add(im);
}
function mileTex(m) { const c = cnv(256, 112), g = c.getContext('2d'); g.fillStyle = '#7a4e26'; g.fillRect(0, 0, 256, 112); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#8a5a2e' : '#6e4420'; g.fillRect(0, i * 28, 256, 3); } g.strokeStyle = '#3a2210'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 102); g.font = '900 64px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#3a2210'; g.strokeText(m + ' m', 128, 60); g.fillStyle = '#ffd24a'; g.fillText(m + ' m', 128, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function addMile(seg, f) { const m = f * 3, y = f * FH + 1.05, a = (f * 2.399) % TAU; const g = new THREE.Group(); const board = new THREE.Mesh(new THREE.BoxGeometry(1.3, .57, .08), [M.plank, M.plank, M.plank, M.plank, new THREE.MeshStandardMaterial({ map: mileTex(m), roughness: .8 }), M.plank]); board.position.z = .12; g.add(board);
  for (const s of [-1, 1]) { const peg = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .2, 8), M.metal); peg.rotation.x = Math.PI / 2; peg.position.set(s * .5, 0, .03); g.add(peg); }
  const st = emissiveBox('#ffe08a'); st.scale.setScalar(1.8); st.material.opacity = .35; st.position.z = .3; g.add(st); g.position.copy(polar(a, R + .02, y)); g.rotation.y = a; seg.add(g); }
let STONEN = null; function stoneNoise() { if (STONEN) return STONEN; const c = cnv(256, 256), g = c.getContext('2d'), R2 = rng(77); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = 200 + R2() * 55 | 0; g.fillStyle = `rgba(${v - 40},${v - 40},${v - 40},${.08 + R2() * .18})`; g.beginPath(); g.arc(R2() * 256, R2() * 256, 1 + R2() * 6, 0, 7); g.fill(); } for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(80,80,80,.18)'; g.lineWidth = 1 + R2(); g.beginPath(); let x = R2() * 256, y = R2() * 256; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R2() - .5) * 30; y += (R2() - .5) * 30; g.lineTo(x, y); } g.stroke(); } STONEN = ctex(c, 1, 1); return STONEN; }
const BLOCKG = new RoundedBoxGeometry(1, 1, 1, 3, .12);
function blockWall(seg, y0, H, DR) {
  const rowH = FH / 2, rows = Math.ceil(H / rowH), per = 11, arc = TAU / per, n = rows * per;
  const im = new THREE.InstancedMesh(BLOCKG, std('#ffffff', { map: stoneNoise(), roughness: .82 }), n), o = new THREE.Object3D(), col = new THREE.Color();
  let k = 0; for (let r = 0; r < rows; r++) { const yy = y0 + (r + .5) * rowH, off = (r % 2) * arc / 2 + (DR() - .5) * .05; for (let i = 0; i < per; i++) { const a = off + i * arc + (DR() - .5) * .03, d = .34, out = DR() * .06;
      o.position.copy(polar(a, R - d / 2 + out - .01, yy + (DR() - .5) * .03)); o.rotation.set((DR() - .5) * .04, a, (DR() - .5) * .05); o.scale.set(arc * R * (.88 + DR() * .07), rowH * (.84 + DR() * .07), d); o.updateMatrix(); im.setMatrixAt(k, o.matrix);
      col.set(W.brick[Math.floor(DR() * W.brick.length)]).multiplyScalar(.8 + DR() * .32); im.setColorAt(k++, col); } }
  im.receiveShadow = true; im.castShadow = false; seg.add(im);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(R - .2, R - .2, H, 48, 1, true), std(W.mortar, { roughness: 1 })); core.position.y = y0 + H / 2; seg.add(core);
}
function buildTowerSeg(f0, f1, wi, crown) {
  useW(wi); const y0 = f0 === 0 ? -FH * 2 : f0 * FH - .7, y1 = f1 * FH - .7, H = y1 - y0;
  const seg = new THREE.Group(); seg.top = y1;
  const tg = new THREE.CylinderGeometry(R, R, H, 64, 1, true); tg.translate(0, H / 2 + y0, 0);
  const mat = M.tower.clone(); mat.map = M.tmap.map.clone(); mat.normalMap = M.tmap.nm.clone(); mat.map.needsUpdate = mat.normalMap.needsUpdate = true; mat.map.repeat.set(5, H / 3.4); mat.normalMap.repeat.set(5, H / 3.4); mat.map.offset.y = mat.normalMap.offset.y = (y0 / 3.4) % 1;
  if (S.q === 'low') { const tower = new THREE.Mesh(tg, mat); tower.receiveShadow = true; seg.add(tower); } else blockWall(seg, y0, H, rng(f0 * 13 + wi + 9));
  for (let f = Math.ceil(f0 / 4) * 4 + 2; f < f1 + 2; f += 4) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(R + .12, R + .12, .28, 64), M.trim); ring.position.y = f * FH - .7; ring.receiveShadow = true; seg.add(ring); }
  if (crown) { const crownY = y1 + FH * 6; const ext = new THREE.Mesh(new THREE.CylinderGeometry(R, R, FH * 6, 64, 1, true), mat); ext.position.y = y1 + FH * 3; seg.add(ext); const cr = new THREE.Mesh(new THREE.CylinderGeometry(R + .45, R + .2, .6, 64), M.trim); cr.position.y = crownY + .3; seg.add(cr);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; const b = new THREE.Mesh(new THREE.BoxGeometry(.6, .6, .5), M.trim); b.position.copy(polar(a, R + .25, crownY + .9)); b.rotation.y = a; b.castShadow = true; seg.add(b); }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(R + .2, 3.4, 32), std(W.k === 'candy' ? '#ff4a8a' : W.k === 'jungle' ? '#3a8a3a' : W.k === 'ice' ? '#4a7ac8' : '#a83a2a', { roughness: .5 })); roof.position.y = crownY + 3.3; seg.add(roof); }
  const winG = new THREE.CircleGeometry(.32, 16, 0, Math.PI); const winM = std('#141a30', { roughness: .3 }); const WR = rng(f0 * 7 + wi + 3);
  for (let i = 0; i < (f1 - f0) * .7; i++) { const a = WR() * TAU, y = y0 + 1 + WR() * (H - 2); const lit = WR() < .4, mt = lit ? M.glowWin : winM; const m = new THREE.Group(); const t = new THREE.Mesh(winG, mt); t.position.y = .32; const bx = new THREE.Mesh(new THREE.PlaneGeometry(.64, .64), mt); m.add(t, bx); const sill = new THREE.Mesh(new THREE.BoxGeometry(.8, .08, .14), M.trim); sill.position.set(0, -.34, .04); m.add(sill); m.position.copy(polar(a, R + .045, y)); m.rotation.y = a; seg.add(m); if (lit) { const gl = emissiveBox(W.k === 'ice' ? '#9ad8ff' : '#ffb84a'); gl.scale.setScalar(1.6); gl.position.copy(polar(a, R + .3, y + .05)); gl.material.opacity = .5; seg.add(gl); } }
  const DR = rng(f0 * 5 + wi + 2), n = (f1 - f0);
  if (W.k === 'jungle') { const vm = std('#3a9a3a', { roughness: .7, side: THREE.DoubleSide }); for (let i = 0; i < n * 1.2; i++) { const a = DR() * TAU, y = y0 + DR() * H, len = 1 + DR() * 2.5; const v = new THREE.Group(); for (let k = 0; k < len * 4; k++) { const lf = new THREE.Mesh(new THREE.CircleGeometry(.14, 6), vm); lf.position.set((DR() - .5) * .2, -k * .25, .02); lf.rotation.z = DR() * 3; v.add(lf); } v.position.copy(polar(a, R + .03, y)); v.rotation.y = a; seg.add(v); } }
  if (W.k === 'candy') { for (let i = 0; i < n; i++) { const a = DR() * TAU, y = y0 + DR() * H; const lp = new THREE.Group(); const stick = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .9, 8), M.white); stick.position.y = .45; const cd = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .1, 24), std(pick(DR, ['#ff4a8a', '#4ac8ff', '#ffd24a', '#7ae07a']), { roughness: .3 })); cd.rotation.x = Math.PI / 2; cd.position.y = 1; lp.add(stick, cd); lp.position.copy(polar(a, R + .1, y)); lp.rotation.y = a; lp.rotation.z = (DR() - .5) * .6; seg.add(lp); } }
  if (W.k === 'sunset') { for (let i = 0; i < n * .8; i++) { const a = DR() * TAU, y = y0 + DR() * H; const tc = new THREE.Group(); const hold = new THREE.Mesh(new THREE.BoxGeometry(.08, .3, .25), M.metal); const fl = emissiveBox('#ff8a2a'); fl.scale.setScalar(.9); fl.position.set(0, .28, .15); const core = new THREE.Mesh(new THREE.ConeGeometry(.07, .22, 8), new THREE.MeshBasicMaterial({ color: '#ffd24a' })); core.position.set(0, .25, .15); tc.add(hold, fl, core); tc.position.copy(polar(a, R + .05, y)); tc.rotation.y = a; seg.add(tc); } }
  if (W.k === 'ice') { for (let i = 0; i < n * .6; i++) { const a = DR() * TAU, y = y0 + DR() * H; const cr = new THREE.Mesh(new THREE.OctahedronGeometry(.18 + DR() * .2, 0), M.ice); cr.scale.y = 1.8; cr.position.copy(polar(a, R + .1, y)); cr.rotation.y = a; seg.add(cr); } }
  // ivy (jungle) / frost (ice) patches on the bricks
  if (W.k === 'jungle' || W.k === 'ice') for (let i = 0; i < n * (W.k === 'ice' ? .35 : .8); i++) { const a = DR() * TAU, y = y0 + 1 + DR() * (H - 2); const pg = new THREE.Group(); const k = 4 + Math.floor(DR() * 4); for (let j = 0; j < k; j++) { const c = new THREE.Mesh(MOSS_G.clump, j % 3 ? M.moss : M.moss2); c.scale.set(1 + DR() * 1.4, .7 + DR() * 1.2, .35); c.position.set((DR() - .5) * .7, (DR() - .5) * .5 - j * .04, 0); pg.add(c); } pg.position.copy(polar(a, R + .02, y)); pg.rotation.y = a; seg.add(pg); }
  // festive bunting strings every few floors
  for (let f = Math.ceil((f0 + 1) / 5) * 5 + 1; f < f1; f += 5) { if (W.k === 'sunset') { for (let k = 0; k < 2; k++) castleBanner(seg, DR() * TAU, f * FH + 1.3); } else if (W.k === "jungle") { templeFace(seg, DR() * TAU, f * FH + .95); templeFace(seg, DR() * TAU, f * FH - 1.6); } else addBunting(seg, DR() * TAU, f * FH + 1.35, .8 + DR() * .5, DR); }
  if (W.k === 'candy') for (let i = 0; i < n * .7; i++) wallCandy(seg, DR() * TAU, y0 + 1 + DR() * (H - 2), DR);
  if (W.k === 'ice') for (let f = Math.ceil(f0 / 4) * 4 + 2; f < f1 + 2; f += 4) { const sr = new THREE.Mesh(new THREE.TorusGeometry(R + .14, .09, 8, 64), M.snow); sr.rotation.x = Math.PI / 2; sr.scale.z = .6; sr.position.y = f * FH - .58; seg.add(sr); }
  if (W.k === 'sunset') for (let i = 0; i < n * .4; i++) { const a = DR() * TAU, y = y0 + 1 + DR() * (H - 2); const cr = new THREE.Group(); let px = 0, py = 0; for (let k = 0; k < 4; k++) { const len = .2 + DR() * .25, an = (DR() - .5) * 1.4 - Math.PI / 2; const c = new THREE.Mesh(DG.box, M.lava); c.scale.set(.25, len * 10, .2); c.position.set(px + Math.cos(an) * len / 2, py + Math.sin(an) * len / 2, 0); c.rotation.z = an + Math.PI / 2; cr.add(c); px += Math.cos(an) * len; py += Math.sin(an) * len; } cr.position.copy(polar(a, R + .015, y)); cr.rotation.y = a; seg.add(cr); }
  // height milestones (endless climb)
  if (LV && LV.endless) for (let f = Math.ceil(Math.max(1, f0) / 10) * 10; f < f1; f += 10) addMile(seg, f);
  TW.add(seg); LV.segs.push(seg);
}
// builds every entity created since the last call (stages: everything at once; endless: each new chunk)
const BUILT = {};
function buildNew() {
  const keys = ['ledges', 'ladders', 'spikes', 'enemies', 'springs', 'flags', 'boxes', 'cannons', 'icicles', 'gems'];
  for (const k of keys) { const arr = LV[k]; for (let i = BUILT[k] || 0; i < arr.length; i++) { const o = arr[i]; if (o.built) continue; o.built = true; useW(o.wi ?? (o.l ? o.l.wi : LV.wi)); buildOne(k, o); } BUILT[k] = arr.length; }
  useW(LV.endless ? curWi : LV.wi);
}
const GEMG = new THREE.OctahedronGeometry(.19, 0); GEMG.scale(1, 1.35, 1);
function buildOne(k, o) {
  if (k === 'ledges') return buildLedge(o);
  if (k === 'enemies') return buildEnemy(o);
  if (k === 'ladders') { const g = new THREE.Group(); const h = o.y1 - o.y0; for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.08, h, .08), M.wood); r.position.set(s * .27, h / 2, 0); g.add(r); } for (let y = .25; y < h; y += .34) { const rg = new THREE.Mesh(new THREE.BoxGeometry(.54, .06, .07), M.wood); rg.position.y = y; g.add(rg); } g.position.copy(polar(o.ac, R + .12, o.y0)); g.rotation.y = o.ac; shadowAll(g); o.mesh = g; TW.add(g); return; }
  if (k === 'spikes') { const g = new THREE.Group(); o.a0 = o.l.ac - o.len / RP / 2; o.a1 = o.l.ac + o.len / RP / 2; const n = Math.max(2, Math.round(o.len / .26)); for (let i = 0; i < n; i++) for (const rr of [R + .3, R + .62, R + .94]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.09, .4, 6), M.spike); c.position.copy(polar(o.a0 + (i + .5) * (o.len / RP) / n, rr, .2)); g.add(c); } g.position.y = o.l.y; shadowAll(g); o.mesh = g; TW.add(g); return; }
  if (k === 'springs') { const g = new THREE.Group(); const pad = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .1, 18), M.spring); pad.position.y = .32; const coil = new THREE.Mesh(new THREE.CylinderGeometry(.18, .22, .28, 12, 1, true), M.coil); coil.position.y = .14; g.add(pad, coil); g.position.copy(polar(o.a, RP, o.l.y)); g.rotation.y = o.a; shadowAll(g); o.mesh = g; o.pad = pad; TW.add(g); return; }
  if (k === 'flags') { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1.4, 8), M.pole); p.position.y = .7; const cl = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V3(0, 1.38, 0), V3(.55, 1.2, 0), V3(0, 1.02, 0)]), M.flag); cl.geometry.computeVertexNormals(); g.add(p, cl); g.position.copy(polar(o.a, R + DEP - .2, o.y)); g.rotation.y = o.a + Math.PI / 2; o.cloth = cl; o.mm = M; shadowAll(g); o.mesh = g; TW.add(g); return; }
  if (k === 'boxes') { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(.62, .62, .62), M.box); const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex(), transparent: true, depthWrite: false })); q.scale.setScalar(.5); q.position.z = .33; const gl = emissiveBox('#ffd24a'); gl.scale.setScalar(1.6); gl.material.opacity = .45; g.add(m, q, gl); g.position.copy(polar(o.a, RP, o.y + .31)); g.rotation.y = o.a; shadowAll(g); o.mesh = g; o.cube = m; o.q = q; o.glow = gl; o.mm = M; TW.add(g); return; }
  if (k === 'cannons') { const g = new THREE.Group(); const base2 = new THREE.Mesh(new THREE.CylinderGeometry(.3, .36, .3, 12), M.metal); base2.rotation.x = Math.PI / 2; base2.position.z = .1; const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.14, .17, .7, 12), M.dark); barrel.rotation.z = Math.PI / 2; barrel.position.set(o.dir * .3, 0, .3); g.add(base2, barrel); g.position.copy(polar(o.a, R + .05, o.y)); g.rotation.y = o.a; shadowAll(g); o.mesh = g; TW.add(g); return; }
  if (k === 'icicles') { const m = new THREE.Mesh(new THREE.ConeGeometry(.16, .7, 8), W.k === 'ice' ? M.ice : std('#6a4a3a', { roughness: .9 })); m.rotation.x = Math.PI; m.position.copy(polar(o.a, RP, o.y)); m.castShadow = true; o.mesh = m; o.col = W.k === 'ice' ? '#bfefff' : '#8a6a4a'; TW.add(m); return; }
  if (k === 'gems' && W.k === 'candy') { const m = new THREE.Group(); const cm = dm(pick(Math.random, ['#ff3a8a', '#ffb02a', '#3ac8ff', '#7ae07a', '#b45aff']), { roughness: .15, emissive: C('#ff4aa0'), emissiveIntensity: .15 }); dmesh(DG.sph, cm, m, 0, 0, 0, 1.6, 1.3, 1.3); for (const s of [-1, 1]) dmesh(DG.cone, cm, m, s * .2, 0, 0, .9, .8, .9).rotation.z = s * Math.PI / 2; m.position.copy(polar(o.a, RP, o.y)); o.mesh = m; o.got = false; o.gc = W.gem; TW.add(m); return; }
  if (k === 'gems') { const m = new THREE.Mesh(GEMG, M.gem); m.position.copy(polar(o.a, RP, o.y)); m.castShadow = true; o.mesh = m; o.got = false; o.gc = W.gem; TW.add(m); return; }
}
let curWi = 0;
function buildLevel(li) {
  clearWorld(); for (const k in BUILT) delete BUILT[k];
  LV = li === 'endless' ? genEndless() : genLevel(li); curWi = LV.wi; useW(LV.wi); bossObj = null; portal = null;
  applySky(LV.wi);
  if (LV.endless) { for (let c = 0; c < LV.genTo / WCH; c++) buildTowerSeg(c * WCH, (c + 1) * WCH, worldAt(c * WCH)); }
  else buildTowerSeg(0, LV.F + 1, LV.wi, true);
  buildNew();
  if (!LV.endless) {
    portal = new THREE.Group(); { const ring = new THREE.Mesh(new THREE.TorusGeometry(.75, .11, 14, 36), std('#ffd24a', { metalness: .7, roughness: .2, emissive: C('#ffa000'), emissiveIntensity: .7 })); ring.position.y = 1; const disc = new THREE.Mesh(new THREE.CircleGeometry(.68, 32), new THREE.MeshBasicMaterial({ color: C('#bff4ff'), transparent: true, opacity: .75, side: THREE.DoubleSide })); disc.position.y = 1; const gl = emissiveBox('#ffe88a'); gl.scale.setScalar(3.2); gl.position.y = 1; portal.add(ring, disc, gl); portal.position.copy(polar(LV.goalA, RP, LV.goal.y)); portal.rotation.y = LV.goalA; portal.disc = disc; portal.ring = ring; TW.add(portal); portal.visible = !LV.boss; }
    if (LV.boss) buildBoss();
  }
  floodMesh = null; if (LV.flood) { const fm = new THREE.Mesh(new THREE.CylinderGeometry(R + 3, R + 3, 30, 64), M.flood); fm.geometry.translate(0, -15, 0); const top = new THREE.Mesh(new THREE.CircleGeometry(R + 3, 64), M.flood); top.rotation.x = -Math.PI / 2; fm.add(top); floodMesh = fm; floodMesh.top = top; floodMesh.position.y = LV.flood.y; TW.add(fm); const fg = emissiveBox(W.flood.e); fg.scale.set(14, 3, 1); fg.position.set(0, .4, R + 3); fg.material.opacity = .45; fm.add(fg); floodMesh.glow = fg; }
  const isl = new THREE.Mesh(new THREE.CylinderGeometry(R + 4.5, R + 2, 5, 48), std(W.hill[1], { roughness: .9, flatShading: true })); isl.position.y = -3.2; isl.receiveShadow = true; TW.add(isl);
}
// endless: keep generating above, prune far below, switch worlds as you climb
function endlessTick() {
  const f = Math.floor(P.y / FH);
  if (f > LV.genTo - 16) { const f0 = LV.genTo, f1 = f0 + WCH; genRange(LV, f0, f1); LV.genTo = f1; buildTowerSeg(f0, f1, worldAt(f0)); buildNew(); LV.totalGems = LV.gems.length; }
  const wi = worldAt(f); if (wi !== curWi && f % WCH >= 1) { curWi = wi; useW(wi); if (state === 'play' && LV && LV.endless) MUS.play(themeOf(), 2); applySky(wi); if (floodMesh) { floodMesh.material = M.flood; floodMesh.top.material = M.flood; floodMesh.glow.material.color = C(W.flood.e); } banner(W.ic + ' ' + W.n, '#ffd24a'); SFX.world(); MUS.play(W.k, 2); }
  if (LV.flood) { const bf = P.best / FH; LV.flood.sp = .32 + Math.min(.8, bf / 130 * .8); }
  // prune far below the flood
  const cut = (LV.flood ? LV.flood.y : P.y - 30) - 14;
  if (LV._pr === undefined || tNow - LV._pr > 2) { LV._pr = tNow;
    for (const k of ['ledges', 'ladders', 'spikes', 'enemies', 'springs', 'flags', 'boxes', 'cannons', 'icicles', 'gems']) { const arr = LV[k]; let keep = []; for (const o of arr) { const y = o.y ?? o.y0 ?? (o.l && o.l.y) ?? 0; if (y < cut && !o.ring && o.mesh) { TW.remove(o.mesh); if (o.grp) TW.remove(o.grp); } else keep.push(o); } LV[k] = keep; BUILT[k] = keep.length; }
    LV.segs = LV.segs.filter(sg => { if (sg.top < cut - 5) { TW.remove(sg); sg.traverse(o => { if (o.geometry) o.geometry.dispose(); }); return false; } return true; });
  }
}
let QT = null; function qTex() { if (QT) return QT; const c = cnv(64, 64), g = c.getContext('2d'); g.font = '900 52px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#a85a00'; g.strokeText('?', 32, 35); g.fillStyle = '#fff'; g.fillText('?', 32, 35); QT = new THREE.CanvasTexture(c); QT.colorSpace = THREE.SRGBColorSpace; return QT; }
function buildLedge(l) {
  const grp = new THREE.Group(); grp.position.y = l.y; const a0 = l.ac - l.hw, a1 = l.ac + l.hw; l.grp = grp;
  if (l.ring) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(R + 2.6, R + 2.8, 1.2, 64), M.ledge); ring.position.y = -.6; grp.add(ring); const sn = new THREE.Mesh(new THREE.CylinderGeometry(R + 2.6, R + 2.6, .14, 64), M.cap); sn.position.y = -.05; grp.add(sn);
    if (l.arena) for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; const p = new THREE.Mesh(new THREE.BoxGeometry(.18, .7, .18), M.trim); p.position.copy(polar(a, R + 2.45, .35)); grp.add(p); } }
  else {
    const mat = l.type === 'crumble' ? M.crumble : l.type === 'ice' ? M.iceL : l.type === 'move' ? M.move : l.type === 'blink' ? M.blink : M.ledge;
    const logs = l.type === 'stone' && !l.bonus && (W.k === 'ice' || W.k === 'jungle') && ((l.f * 7919 + Math.round(l.ac * 100)) % 4 === 0);
    if (logs) { const b0 = a0 - l.base, b1 = a1 - l.base, nl = Math.max(3, Math.round((b1 - b0) * (R + DEP / 2) / .2)), lg = new THREE.CylinderGeometry(.095, .095, DEP + .15, 10); const im = new THREE.InstancedMesh(lg, M.wood, nl), o = new THREE.Object3D(), cc = new THREE.Color();
      for (let i = 0; i < nl; i++) { const a = b0 + (i + .5) / nl * (b1 - b0); o.position.copy(polar(a, R + DEP / 2 - .02, -.06 + (i % 2) * .012)); o.rotation.set(0, a, 0); o.rotateX(Math.PI / 2); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, cc.set(i % 3 ? '#9a6a3a' : '#87582c')); } im.castShadow = im.receiveShadow = true; grp.add(im);
      for (const rr of [R + .15, R + DEP - .12]) { const bm = new THREE.Mesh(arcGeo(rr - .035, rr + .035, b0, b1, .05, 0), M.dark); bm.position.y = -.14; grp.add(bm); }
      if (W.k === 'ice') { const sn = new THREE.Mesh(arcGeo(R - .05, R + DEP * .55, b0 + .02, b0 + (b1 - b0) * .45, .07, .04), M.snow); sn.position.y = .06; grp.add(sn); } }
    else { const body = new THREE.Mesh(arcGeo(R - .1, R + DEP, a0 - l.base, a1 - l.base, .34), mat); body.position.y = -.1; grp.add(body); }
    if (W.k === 'ice' && !logs && (l.type === 'stone' || l.type === 'crumble')) { const sl = new THREE.Mesh(arcGeo(R - .1, R + DEP + .16, a0 - l.base - .03, a1 - l.base + .03, .16, .08), M.snow); sl.position.y = .16; grp.add(sl); for (let a = a0 - l.base; a < a1 - l.base; a += .05 + Math.random() * .06) { const ic = new THREE.Mesh(DG.cone, M.iceL); ic.scale.set(.5 + Math.random() * .4, .8 + Math.random() * 1.6, .5 + Math.random() * .4); ic.rotation.x = Math.PI; ic.position.copy(polar(a, R + DEP + .1, -.15)); grp.add(ic); } }
    if (!logs && l.type !== 'ice' && l.type !== 'blink') { const cap = new THREE.Mesh(arcGeo(R - .1, R + DEP + .06, a0 - l.base - .01, a1 - l.base + .01, .1, .03), l.type === 'crumble' ? M.ccap : M.cap); grp.add(cap); }
    if (l.type === 'crumble') for (let i = 0; i < 3; i++) { const cr = new THREE.Mesh(new THREE.BoxGeometry(.04, .02, DEP * .7), M.dark); const a = (a0 - l.base) + (a1 - a0) * (i + .5) / 3; cr.position.copy(polar(a, R + DEP / 2, .11)); cr.rotation.y = a + (i - 1) * .4; grp.add(cr); }
    if (l.type === 'move') for (const s of [-1, 1]) { const ar = new THREE.Mesh(new THREE.ConeGeometry(.12, .25, 3), M.dark); ar.position.copy(polar((s > 0 ? a1 : a0) - l.base - s * .08, R + DEP * .6, .2)); ar.rotation.z = -s * Math.PI / 2; ar.rotation.y = (s > 0 ? a1 : a0) - l.base; grp.add(ar); }
    if (l.type !== 'move' && l.type !== 'blink') for (const a of [a0 + .08, a1 - .08]) { const br = new THREE.Mesh(new THREE.BoxGeometry(.16, .5, .6), l.type === 'crumble' ? M.crumble : M.trim); br.position.copy(polar(a - l.base, R + .3, -.45)); br.rotation.y = a - l.base; br.rotation.x = .5; grp.add(br); }
    // world dressing under/on ledges
    if (W.k === 'ice' && l.type !== 'ice') for (let a = a0 + .05; a < a1; a += .09) { if (Math.random() < .5) continue; const ic = new THREE.Mesh(new THREE.ConeGeometry(.05, .2 + Math.random() * .3, 5), M.ice); ic.rotation.x = Math.PI; ic.position.copy(polar(a - l.base, R + DEP - .05, -.5)); grp.add(ic); }
    if (W.k === 'candy' && l.type === 'stone') for (let a = a0 + .05; a < a1; a += .12) { const dr = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .12 + Math.random() * .15, 4, 8), M.cap); dr.position.copy(polar(a - l.base, R + DEP + .03, -.12)); grp.add(dr); }
    if ((W.k === 'jungle' || W.k === 'ice') && (l.type === 'stone' || l.type === 'crumble') && !l.ring && Math.random() < (W.k === 'ice' ? .55 : .7)) addMoss(grp, a0 - l.base, a1 - l.base);
    if (!l.ring && (l.type === 'stone' || l.type === 'crumble')) dressLedge(grp, l, a0 - l.base, a1 - l.base);
    if (W.k === 'jungle' && l.type === 'stone' && Math.random() < .6) { const fl = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), std(pick(Math.random, ['#ff5a8a', '#ffd24a', '#ff8a3a']), { roughness: .5 })); fl.position.copy(polar(a1 - l.base - .08, R + DEP - .1, .14)); grp.add(fl); }
  }
  grp.rotation.y = l.base; shadowAll(grp, true, true); l.mesh = grp; TW.add(grp);
}
function themedEnemy(e, g) {
  const k = W.k; let body = null;
  if (e.kind === 'roller') {
    if (k === 'candy') { body = new THREE.Group(); const d = new THREE.Mesh(new THREE.TorusGeometry(.26, .13, 14, 28), dm('#e8a85a')); d.rotation.y = Math.PI / 2; body.add(d); const fr = new THREE.Mesh(new THREE.TorusGeometry(.26, .135, 14, 28, Math.PI * 2), M.frost); fr.rotation.y = Math.PI / 2; fr.scale.set(1, 1, .55); fr.position.x = .05; body.add(fr); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; dmesh(DG.box, dm(['#ffd24a', '#4ac8ff', '#ffffff', '#7ae07a'][i % 4]), body, .14, Math.sin(a) * .26, Math.cos(a) * .26, .2, .5, .2).rotation.x = a; } body.position.y = .4; g.add(body); eyes(g, .5, .32, true); }
    else if (k === 'jungle') { body = new THREE.Mesh(new THREE.SphereGeometry(.36, 18, 14), dm('#7a4a22', { roughness: .95 })); body.position.y = .36; g.add(body); for (let i = 0; i < 3; i++) dmesh(DG.sph, M.dark, body, Math.sin(i * 2.1) * .12, .3, Math.cos(i * 2.1) * .12, .35); eyes(g, .45, .3, true); }
    else if (k === 'sunset') { body = new THREE.Mesh(new THREE.IcosahedronGeometry(.37, 1), dm('#3a2a2a', { roughness: .9, flatShading: true, emissive: C('#ff3a00'), emissiveIntensity: .25 })); body.position.y = .37; g.add(body); for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(DG.box, M.lava); c.scale.set(.3, .3, 2.5); c.position.set((Math.random() - .5) * .5, (Math.random() - .5) * .5, (Math.random() - .5) * .5).normalize().multiplyScalar(.34); c.lookAt(0, 0, 0); body.add(c); } eyes(g, .45, .32, true); }
    else { body = new THREE.Mesh(new THREE.SphereGeometry(.37, 20, 14), M.snow); body.position.y = .37; g.add(body); for (let i = 0; i < 5; i++) dmesh(DG.sph, dm('#cfe8ff'), body, (Math.random() - .5) * .5, (Math.random() - .5) * .5, (Math.random() - .5) * .5, .5).position.normalize().multiplyScalar(.33); eyes(g, .45, .32, true); const n = dmesh(DG.cone, dm('#ff8a1a'), g, 0, .38, .4, .3, .8, .3); n.rotation.x = Math.PI / 2; }
  } else if (e.kind === 'slime') {
    if (k === 'candy') { const col = ['#ff3a5a', '#3ad85a', '#ffb02a', '#b45aff'][Math.floor(Math.random() * 4)]; const gm = new THREE.MeshPhysicalMaterial({ color: C(col), roughness: .1, clearcoat: 1, transmission: E.q === 'low' ? 0 : .3, thickness: .4, transparent: true, opacity: .92 }); body = new THREE.Group(); dmesh(DG.sph, gm, body, 0, .25, 0, 2.8, 3, 2.4); dmesh(DG.sph, gm, body, 0, .58, 0, 2.2, 2, 2); for (const s of [-1, 1]) { dmesh(DG.sph, gm, body, s * .17, .76, 0, .8); dmesh(DG.sph, gm, body, s * .25, .3, .1, .9, 1.2, .9); dmesh(DG.sph, gm, body, s * .14, .04, .08, .9, .7, 1.1); } body.scale.y = .75; g.add(body); eyes(g, .62, .2, false); }
    else if (k === 'jungle') { body = new THREE.Group(); const fm = dm('#4ab83a', { roughness: .35 }); dmesh(DG.sph, fm, body, 0, .25, 0, 3.4, 2.4, 3); dmesh(DG.sph, dm('#d8f08a'), body, 0, .2, .14, 2.4, 1.6, 1.8); for (const s of [-1, 1]) { dmesh(DG.sph, fm, body, s * .17, .45, .1, 1.3); dmesh(DG.sph, fm, body, s * .3, .05, .1, 1.4, .5, 1.6); } body.scale.y = .75; g.add(body); eyes(g, .5, .22, false); }
    else if (k === 'sunset') { body = new THREE.Mesh(new THREE.SphereGeometry(.38, 20, 14), new THREE.MeshStandardMaterial({ color: C('#ff6a1a'), emissive: C('#ff3a00'), emissiveIntensity: .9, roughness: .3 })); body.scale.y = .75; body.position.y = .3; g.add(body); eyes(g, .38, .3, true); }
  } else if (e.kind === 'spiky') {
    const bc = k === 'candy' ? '#ff7ab8' : k === 'jungle' ? '#6a9a2a' : k === 'ice' ? '#9ad8ff' : '#3a3440', scm = k === 'candy' ? dm('#ffd24a') : k === 'jungle' ? dm('#5a3a1a') : k === 'ice' ? M.iceL : M.spike;
    body = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 12), dm(bc, { roughness: .4 })); body.position.y = .34; g.add(body); for (let i = 0; i < 14; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.07, .26, 6), scm); const v = V3(Math.random() - .5, Math.random() * .8, Math.random() - .5).normalize(); sp.position.copy(v.clone().multiplyScalar(.34)).add(V3(0, .34, 0)); sp.quaternion.setFromUnitVectors(V3(0, 1, 0), v); g.add(sp); } eyes(g, .4, .3, true);
  } else if (e.kind === 'flyer' && k !== 'jungle') {
    if (k === 'sunset') { body = new THREE.Mesh(new THREE.SphereGeometry(.26, 16, 12), dm('#2a1a2a', { roughness: .5 })); g.add(body); for (const s of [-1, 1]) dmesh(DG.cone, dm('#2a1a2a'), g, s * .14, .27, 0, .6, .8, .6); e.wl = []; const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(.55, .18); sh.lineTo(.48, -.02); sh.lineTo(.36, .06); sh.lineTo(.26, -.08); sh.lineTo(.14, .02); sh.lineTo(0, -.1); const wg = new THREE.ShapeGeometry(sh); const wm = dm('#4a2a3a', { side: THREE.DoubleSide }); for (const s of [-1, 1]) { const w = new THREE.Mesh(wg, wm); w.scale.x = s; w.position.set(s * .15, .05, 0); g.add(w); e.wl.push(w); } for (const s of [-1, 1]) dmesh(DG.sph, new THREE.MeshBasicMaterial({ color: '#ff3a2a' }), g, s * .09, .06, .23, .45); }
    else if (k === 'candy') { const cm = dm(['#ff3a6a', '#3ac8ff', '#b45aff'][Math.floor(Math.random() * 3)], { roughness: .15 }); body = new THREE.Group(); dmesh(DG.sph, cm, body, 0, 0, 0, 2.8, 2.3, 2.3); for (const s of [-1, 1]) dmesh(DG.cone, cm, body, s * .36, 0, 0, 1.4, 1.2, 1.4).rotation.z = s * Math.PI / 2; dmesh(DG.tor, dm('#ffffff'), body, 0, 0, 0, 2.2, 2.2, 1.2).rotation.y = Math.PI / 2; g.add(body); e.wl = []; for (const s of [-1, 1]) { const wgg = new THREE.Mesh(new THREE.CircleGeometry(.26, 12), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .7, side: THREE.DoubleSide, roughness: .1 })); wgg.position.set(s * .2, .25, -.05); g.add(wgg); e.wl.push(wgg); } eyes(g, .08, .22, true); }
    else { body = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), M.snow); g.add(body); dmesh(DG.cone, dm('#ffb02a'), g, 0, -.02, .3, .4, .5, .4).rotation.x = Math.PI / 2; e.wl = []; for (const s of [-1, 1]) { const wgg = new THREE.Mesh(new THREE.CircleGeometry(.3, 12), dm('#eef6ff', { side: THREE.DoubleSide })); wgg.scale.set(1.3, .7, 1); wgg.position.set(s * .25, .1, -.05); g.add(wgg); e.wl.push(wgg); } eyes(g, .1, .25, true); }
  }
  return body;
}
function buildEnemy(e) {
  const g = new THREE.Group(); let body = themedEnemy(e, g);
  if (body) { shadowAll(g); e.mesh = g; e.body = body; TW.add(g); return; }
  if (e.kind === 'roller') { body = new THREE.Mesh(new THREE.SphereGeometry(.36, 20, 14), M.enemy); body.position.y = .36; g.add(body); eyes(g, .45, .3, true); }
  else if (e.kind === 'slime') { body = new THREE.Mesh(new THREE.SphereGeometry(.38, 20, 14), new THREE.MeshPhysicalMaterial({ color: C(W.k === 'candy' ? '#7ad85a' : '#5ac8ff'), roughness: .15, clearcoat: 1, transparent: true, opacity: .9 })); body.scale.y = .75; body.position.y = .3; g.add(body); eyes(g, .38, .3, false); }
  else if (e.kind === 'spiky') { body = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 12), std('#5a3a7a', { roughness: .4 })); body.position.y = .34; g.add(body); for (let i = 0; i < 14; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.07, .26, 6), M.spike); const v = V3(Math.random() - .5, Math.random() * .8, Math.random() - .5).normalize(); sp.position.copy(v.clone().multiplyScalar(.34)).add(V3(0, .34, 0)); sp.quaternion.setFromUnitVectors(V3(0, 1, 0), v); g.add(sp); } eyes(g, .4, .3, true); }
  else if (e.kind === 'flyer') { body = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), std(W.k === 'jungle' ? '#ffcf2a' : W.k === 'sunset' ? '#3a2a4a' : W.k === 'candy' ? '#b45aff' : '#6a8ac8', { roughness: .4 })); g.add(body); if (W.k === 'jungle') for (const z of [-.08, .08]) { const st = new THREE.Mesh(new THREE.TorusGeometry(.29, .04, 6, 20), M.dark); st.position.x = z; st.rotation.y = Math.PI / 2; g.add(st); } e.wl = []; for (const s of [-1, 1]) { const wgg = new THREE.Mesh(new THREE.CircleGeometry(.3, 12), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .6, side: THREE.DoubleSide, roughness: .1 })); wgg.position.set(s * .2, .25, -.05); g.add(wgg); e.wl.push(wgg); } eyes(g, .1, .25, true); }
  shadowAll(g); e.mesh = g; e.body = body; TW.add(g);
}
function eyes(g, y, z, angry) { for (const s of [-1, 1]) { const ey = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), M.white); ey.position.set(s * .13, y, z); g.add(ey); const p = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), M.dark); p.position.set(s * .13, y, z + .07); g.add(p); if (angry) { const br = new THREE.Mesh(new THREE.BoxGeometry(.14, .03, .03), M.dark); br.position.set(s * .13, y + .11, z + .03); br.rotation.z = s * -.45; g.add(br); } } }

/* ---------- boss ---------- */
function buildBoss() {
  const d = LV.bossDef, g = new THREE.Group(), cm = std(d.c, { roughness: .35 }), c2 = std(d.c2, { roughness: .4 });
  let body;
  if (W.k === 'ice') { body = new THREE.Group(); const b1 = new THREE.Mesh(new THREE.SphereGeometry(.75, 24, 18), cm); b1.position.y = .75; const b2 = new THREE.Mesh(new THREE.SphereGeometry(.55, 24, 18), cm); b2.position.y = 1.7; body.add(b1, b2); for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.18, .6, 4, 10), cm); arm.position.set(s * .8, 1.2, 0); arm.rotation.z = s * .8; body.add(arm); } const hat = new THREE.Mesh(new THREE.ConeGeometry(.45, .8, 5), c2); hat.position.y = 2.45; body.add(hat); }
  else if (W.k === 'candy') { body = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(.95, 28, 20), new THREE.MeshPhysicalMaterial({ color: C(d.c), roughness: .1, clearcoat: 1, transparent: true, opacity: .92 })); b.scale.y = .85; b.position.y = .85; body.add(b); const cr = new THREE.Group(); for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.12, .4, 5), c2); sp.position.copy(polar(i / 5 * TAU, .35, 1.85)); cr.add(sp); } const band = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .16, 20), c2); band.position.y = 1.65; cr.add(band); body.add(cr); }
  else if (W.k === 'jungle') { body = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(.7, 24, 18), cm); b.scale.set(1, .9, 1.25); b.position.y = 1; body.add(b); for (const z of [-.25, .1, .45]) { const st = new THREE.Mesh(new THREE.TorusGeometry(.66, .08, 8, 24), c2); st.position.set(0, 1, z); body.add(st); } const cr = new THREE.Mesh(new THREE.ConeGeometry(.3, .4, 5), std('#ffd24a', { metalness: .8, roughness: .2 })); cr.position.y = 1.75; body.add(cr); g.wings = []; for (const s of [-1, 1]) { const wgg = new THREE.Mesh(new THREE.CircleGeometry(.8, 16), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .55, side: THREE.DoubleSide })); wgg.position.set(s * .6, 1.6, -.2); body.add(wgg); g.wings.push(wgg); } }
  else { body = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(.8, 24, 18), cm); b.position.y = .9; b.scale.z = 1.2; const head = new THREE.Mesh(new THREE.SphereGeometry(.5, 20, 16), cm); head.position.set(0, 1.7, .5); body.add(b, head); for (const s of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(.1, .45, 8), c2); horn.position.set(s * .25, 2.15, .4); horn.rotation.z = -s * .3; body.add(horn); const wgg = new THREE.Mesh(new THREE.CircleGeometry(.9, 3), std('#a82a1a', { side: THREE.DoubleSide })); wgg.position.set(s * .9, 1.4, -.1); wgg.rotation.y = s * .6; body.add(wgg); } }
  g.add(body); const eyeG = new THREE.Group(); eyes(eyeG, 0, 0, true); eyeG.scale.setScalar(2); eyeG.position.set(0, W.k === 'ice' ? 1.75 : W.k === 'jungle' ? 1.15 : W.k === 'sunset' ? 1.78 : 1.05, W.k === 'ice' ? .45 : W.k === 'jungle' ? .8 : W.k === 'sunset' ? .9 : .85); g.add(eyeG);
  shadowAll(g); TW.add(g);
  bossObj = { g, body, hp: d.hp, max: d.hp, a: LV.goalA + 2.6 / RP, y: LV.goal.y, vy: 0, dir: 1, t: 2, inv: 0, fly: !!d.fly, fire: !!d.fire, state: 'walk', dead: false, h: W.k === 'jungle' ? 1.6 : 2 };
}
const SHOTS = []; // projectiles {a,y,dir,sp,mesh,kind}
const WAVES = []; // floor shockwaves {a,dir,y,t}
function shot(a, y, dir, sp, c, big = false) { const m = new THREE.Mesh(new THREE.SphereGeometry(big ? .3 : .2, 12, 10), new THREE.MeshBasicMaterial({ color: C(c) })); const gl = emissiveBox(c); gl.scale.setScalar(big ? 1.8 : 1.2); m.add(gl); m.position.copy(polar(a, RP, y)); TW.add(m); SHOTS.push({ a, y, dir, sp, mesh: m, life: 6, foe: true, r: big ? .45 : .35 }); }

/* ---------- state ---------- */
const P = { a: 0, y: 0, vs: 0, vy: 0, ground: null, climb: null, face: 1, coyote: 0, buf: 0, inv: 0, hearts: 3, best: 0, cp: null, land: 0, pw: {}, air2: 0, shield: false, fireCD: 0, stomps: 0 };
let cdN = 3, state = 'title', timeLeft = 60, gems = 0, hurtCount = 0, li = 0, camY = 0, tNow = 0, countT = 0, lastTick = 0, shake = 0;
const inp = { l: false, r: false, j: false, jp: false, f: false };
function resetPlayer(toCp) {
  const l = toCp && P.cp ? P.cp : LV.ledges[0];
  P.a = l.ring ? (LV.ledges[1] ? LV.ledges[1].ac - .3 : 0) : l.ac; P.y = l.y; P.vs = 0; P.vy = 0; P.ground = l; P.climb = null; P.inv = 1.4;
  if (!toCp) { P.best = 0; P.cp = null; camY = P.y; camA = P.a; P.pw = {}; P.shield = false; P.stomps = 0; }
}
function startLevel(i) {
  li = i; if (i !== 'endless') { S.lastLv = i; S.save(); } SHOTS.length = 0; WAVES.length = 0; buildLevel(i); P.hearts = 3; gems = 0; hurtCount = 0; timeLeft = LV.time; resetPlayer(false);
  $('title').hidden = true; $('endSheet').hidden = true; $('pauseSheet').hidden = true; $('hud').hidden = false; $('ctl').hidden = false; $('prog').hidden = !!LV.endless; $('bF').hidden = true; $('pwBar').hidden = true; $('bossBar').hidden = true;
  $('lvName').textContent = LV.endless ? '♾️ ' + T('אינסופי', 'Endless') : W.ic + ' ' + (i % LV_PER + 1) + '/' + LV_PER; syncHud(); $('timeN').classList.remove('low');
  state = 'count'; countT = 3; cdN = 3; showCount(3); introT = INTRO;
  introTips();
  MUS.play(themeOf(), 1);
}
function introTips() {
  const seen = S.seen || (S.seen = {}); const tips = [];
  if (LV.endless) { tips.push(T('♾️ מצב אינסופי – כל העולמות ברצף!<br>טפס כמה שיותר גבוה – וזה רק נהיה קשה יותר 🔥', '♾️ Endless – every world in one tower!<br>Climb as high as you can – it only gets harder 🔥')); }
  else if (li === 0 && !seen.basic) { tips.push(T('◀ ▶ רצים סביב המגדל · קפוץ לקומה שמעל<br>רצפות סדוקות נופלות – אל תתעכב! 🧗', '◀ ▶ run around the tower · JUMP to the floor above<br>Cracked floors crumble – keep moving! 🧗')); seen.basic = 1; }
  else if (LV.boxes.length && !seen.box) { tips.push(T('❓ קפוץ מתחת לקופסה הזהובה וקבל כוח מיוחד!', '❓ Jump into a golden box from below for a power-up!')); seen.box = 1; }
  else if (LV.flood && !seen.flood) { tips.push('⚠️ ' + W.flood.n + '<br>' + T('תטפס מהר – אל תיתן לה לתפוס אותך!', 'Climb fast – don’t let it catch you!')); seen.flood = 1; }
  else if (LV.boss && !seen['boss' + LV.wi]) { tips.push('👑 ' + LV.bossDef.n + '<br>' + T('קפוץ על הראש שלו כדי לנצח!', 'Jump on its head to win!')); seen['boss' + LV.wi] = 1; }
  else if (LV.enemies.some(e => e.kind === 'spiky') && !seen.spiky) { tips.push(T('🦔 על הקוצני אי אפשר לקפוץ – תתחמק ממנו או תירה עליו אש!', '🦔 Spiky foes can’t be stomped – dodge them or use fire!')); seen.spiky = 1; }
  else if (LV.cannons.length && !seen.cannon) { tips.push(T('💣 תותחים יורים סביב המגדל – קפוץ מעל הכדורים!', '💣 Cannons fire around the tower – jump over the shots!')); seen.cannon = 1; }
  S.save(); if (tips.length) showTip(tips[0], 5200);
}
function showCount(n) { const el = $('cd'); el.hidden = false; el.innerHTML = `<span>${n > 0 ? n : T('קדימה!', 'GO!')}</span>`; A.tone(n > 0 ? 520 : 880, .18, 'triangle', .09); if (n <= 0) setTimeout(() => el.hidden = true, 700); }
let tipT = 0; function showTip(h, ms) { const t = $('tip'); t.innerHTML = h; t.hidden = false; t.style.opacity = 1; clearTimeout(tipT); tipT = setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.hidden = true, 400); }, ms); }
function syncHud() { $('hearts').textContent = '❤️'.repeat(Math.max(0, P.hearts)) + '🤍'.repeat(Math.max(0, 3 - P.hearts)); $('gemN').textContent = '💎 ' + gems + (LV.endless ? '' : '/' + LV.totalGems); }
const metersOf = y => Math.max(0, Math.floor(y / FH * 3));
function banner(txt, col = '#fff') { const b = $('banner'); b.textContent = txt; b.style.color = col; b.hidden = false; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); clearTimeout(b._t); b._t = setTimeout(() => b.hidden = true, 1500); }

/* ---------- sounds ---------- */
const SFX = makeSfx(A, S), MUS = makeMusic2(A, S, SPIRE_TH);
const themeOf = () => LV && LV.boss && bossObj && bossObj.awake && !bossObj.dead ? 'boss' : WORLDS[LV && LV.endless ? curWi : LV ? LV.wi : 0].k;

/* ---------- physics ---------- */
const ledgeOn = l => !l.gone && !l.fall && !(l.type === 'blink' && !l.vis);
const onLedge = (l, a) => { if (!ledgeOn(l)) return false; if (l.ring) return true; return Math.abs(wrap(a - l.ac)) <= l.hw + .06; };
function ledgeBelow(prevY, ny, a) { let best = null; for (const l of LV.ledges) { if (!ledgeOn(l)) continue; if (prevY >= l.y - .001 && ny <= l.y && onLedge(l, a)) { if (!best || l.y > best.y) best = l; } } return best; }
function hurt(kb = 1, why) {
  if (P.inv > 0 || state !== 'play') return;
  if (P.shield) { P.shield = false; P.inv = 1.2; SFX.shieldPop(); FX.burst(hero.position.clone().add(V3(0, .6, 0)), 24, [[.8, 2, 2.8]], 3, .1, .6, 2); P.vy = Math.max(P.vy, 5); return; }
  P.hearts--; hurtCount++; P.inv = 1.6; P.vy = 6.5; P.ground = null; P.climb = null; P.vs = -P.face * 4 * kb; SFX.hurt(); buzz([30, 40, 30]); E.grade.uniforms.uFlash.value = .25; shake = .35; HERO.setMood('sad'); setTimeout(() => HERO.setMood('smile'), 900); syncHud();
  if (P.hearts <= 0) fail(why || T('נגמרו הלבבות', 'Out of hearts'));
}
function givePower(k) {
  const p = POW[k]; SFX.power(); banner(p.ic + ' ' + p.n, '#ffd24a'); buzz(20);
  if (k === 'shield') P.shield = true; else if (k === 'clock') timeLeft += 10; else if (k === 'heart') { P.hearts = Math.min(3, P.hearts + 1); syncHud(); } else P.pw[k] = p.d;
  if (k === 'fire') $('bF').hidden = false;
}
function step(dt) {
  const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0); if (dir) P.face = dir;
  if (P.inv > 0) P.inv -= dt; if (inp.jp) { P.buf = .14; inp.jp = false; } P.buf -= dt;
  for (const k in P.pw) { P.pw[k] -= dt; if (P.pw[k] <= 0) { delete P.pw[k]; if (k === 'fire') $('bF').hidden = true; } }
  // fire
  P.fireCD -= dt; if (inp.f && P.pw.fire && P.fireCD <= 0) { P.fireCD = .32; SFX.fire(); const m = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb02a' })); const gl = emissiveBox('#ff6a00'); gl.scale.setScalar(1.3); m.add(gl); TW.add(m); SHOTS.push({ a: P.a, y: P.y + .6, dir: P.face, sp: 11, mesh: m, life: 1.4, foe: false, r: .4, vy: 0, bounce: true }); }
  // ladder
  if (P.climb) { const d = P.climb; P.a = wrap(P.a + wrap(d.ac - P.a) * Math.min(1, dt * 12)); P.y += CLIMB * dt; if (Math.floor(P.y * 3) !== Math.floor((P.y - CLIMB * dt) * 3)) SFX.climb(); if (P.y >= d.y1) { P.y = d.y1; P.climb = null; const l = LV.ledges.find(q => Math.abs(q.y - d.y1) < .01 && onLedge(q, P.a)); P.ground = l || null; P.vy = 0; } return; }
  const ice = P.ground && P.ground.type === 'ice'; const acc = ice ? 3 : P.ground ? 22 : 12;
  P.vs = lerp(P.vs, dir * SPEED, Math.min(1, acc * dt)); P.a = wrap(P.a + P.vs / RP * dt);
  if (P.ground && P.ground.type === 'move') P.a = wrap(P.a + P.ground.dA);
  if (P.ground) { P.coyote = .1; P.air2 = P.pw.wings ? 1 : 0; if (!onLedge(P.ground, P.a)) P.ground = null; } else P.coyote -= dt;
  if (P.buf > 0) {
    const lad = P.ground && LV.ladders.find(d => Math.abs(d.y0 - P.y) < .05 && Math.abs(wrap(P.a - d.ac)) < .5 / RP);
    if (lad) { P.climb = lad; P.ground = null; P.buf = 0; P.vs = 0; return; }
    else if (P.ground || P.coyote > 0) { P.vy = JV; P.ground = null; P.coyote = 0; P.buf = 0; SFX.jump(); FX.burst(hero.position.clone(), 6, [[2.4, 2.4, 2.4]], 1.2, .1, .4, 4); }
    else if (P.air2 > 0) { P.air2 = 0; P.vy = JV * .9; P.buf = 0; SFX.jump2(); FX.burst(hero.position.clone().add(V3(0, .3, 0)), 14, [[2.6, 2.6, 2.6], [1.6, 2.4, 2.8]], 2, .09, .5, 1); }
  }
  if (!P.ground) {
    P.vy -= G * dt; if (!inp.j && P.vy > 3) P.vy -= G * dt * 1.2;
    const ny = P.y + P.vy * dt;
    // head-butt power boxes
    if (P.vy > 0) for (const b of LV.boxes) if (!b.used && b.mesh && Math.abs(wrap(P.a - b.a)) * RP < .55 && P.y + HEAD <= b.y + .05 && ny + HEAD >= b.y) { b.used = true; b.bump = .3; P.vy = -1; b.cube.material = b.mm.boxUsed; b.q.visible = false; b.glow.visible = false; SFX.box(); FX.burst(wp(b.a, RP, b.y + .8), 20, [[2.6, 2.2, .6], [2.6, 2.6, 2.6]], 2.4, .1, .7, 5); setTimeout(() => givePower(b.kind), 180); }
    if (P.vy <= 0) { const l = ledgeBelow(P.y, ny, P.a); if (l) { P.y = l.y; P.vy = 0; P.ground = l; landOn(l); } else P.y = ny; } else P.y = ny;
  } else P.y = P.ground.y;
  if (P.ground) for (const s of LV.springs) if (s.l === P.ground && Math.abs(wrap(P.a - s.a)) < .45 / RP) { P.vy = JV * 1.62; P.ground = null; SFX.spring(); s.boing = .4; buzz(15); }
  if (P.ground) for (const s of LV.spikes) if (s.l === P.ground && wrap(P.a - s.a0) > -.05 && wrap(P.a - s.a1) < .05) { hurt(); break; }
  // enemies
  for (const e of LV.enemies) { if (!e.alive) continue; const da = wrap(P.a - e.a) * RP, dy = P.y - e.y; const rad = e.kind === 'flyer' ? .55 : .62;
    if (Math.abs(da) < rad && dy > -.9 && dy < .9) { if (P.vy < -1 && dy > .3 && e.kind !== 'spiky') { killEnemy(e); P.vy = JV * .75; P.ground = null; P.air2 = P.pw.wings ? 1 : 0; } else hurt(); } }
  // projectiles (both sides)
  for (const s of SHOTS) { if (s.dead) continue; if (s.foe) { if (Math.abs(wrap(P.a - s.a)) * RP < s.r + .2 && Math.abs(P.y + .55 - s.y) < .6) { s.dead = true; hurt(); } } else { for (const e of LV.enemies) if (e.alive && Math.abs(wrap(e.a - s.a)) * RP < .5 && Math.abs(e.y + .3 - s.y) < .7) { killEnemy(e); s.dead = true; } for (const c of LV.cannons) if (!c.dead && Math.abs(wrap(c.a - s.a)) * RP < .5 && Math.abs(c.y - s.y) < .6) { c.dead = true; s.dead = true; SFX.boom(); FX.burst(wp(c.a, RP, c.y), 20, [[2.6, 1.4, .4], [1, 1, 1]], 3, .14, .8, 6); TW.remove(c.mesh); } if (bossObj && !bossObj.dead && Math.abs(wrap(bossObj.a - s.a)) * RP < .9 && Math.abs(bossObj.y + 1 - s.y) < 1.2) { s.dead = true; bossDamage(); } } }
  // waves
  for (const wv of WAVES) if (P.ground && P.ground.arena && Math.abs(wrap(P.a - wv.a)) * RP < .45) { hurt(); }
  // icicles: trigger when below
  for (const ic of LV.icicles) { if (ic.state === 0 && Math.abs(wrap(P.a - ic.a)) * RP < 1.2 && P.y < ic.y && P.y > ic.y - FH * 2.6) { ic.state = 1; ic.t = 0; } if (ic.state === 2 && Math.abs(wrap(P.a - ic.a)) * RP < .4 && Math.abs(P.y + .9 - ic.cy) < .7) { ic.state = 3; hurt(); } }
  // gems (+magnet)
  for (const d of LV.gems) { if (d.got) continue; const dA = Math.abs(wrap(P.a - d.a)) * RP, dY = Math.abs(P.y + .55 - d.y); if (P.pw.magnet && dA < 3 && dY < 2.5) { d.a += wrap(P.a - d.a) * Math.min(1, dt * 6); d.y = lerp(d.y, P.y + .55, Math.min(1, dt * 6)); } if (dA < .5 && dY < .65) { d.got = true; gems++; SFX.gem(gems); FX.burst(wp(d.a, RP, d.y), 12, [col3(d.gc || W.gem, 2.4)], 2, .09, .6, 3); TW.remove(d.mesh); syncHud(); } }
  for (const f of LV.flags) if (!f.on && P.ground === f.l) { f.on = true; f.cloth.material = f.mm.flagOn; P.cp = f.l; SFX.flag(); banner('🚩 ' + T('נקודת שמירה', 'Checkpoint')); }
  // flood
  if (LV.flood && P.y < LV.flood.y + .1) { hurt(1, W.flood.n); if (state === 'play') { const up = LV.ledges.filter(l => ledgeOn(l) && l.y > LV.flood.y + 1).sort((a, b) => a.y - b.y)[0]; if (up) { P.a = up.ring ? P.a : wrap(up.ac); P.y = up.y; P.ground = up; P.vy = 0; } } }
  // boss
  if (bossObj && !bossObj.dead) { const b = bossObj; const da = wrap(P.a - b.a) * RP, dy = P.y - b.y; if (Math.abs(da) < 1 && dy > -.8 && dy < b.h + .4) { if (P.vy < -1 && dy > b.h * .55 && b.inv <= 0) { bossDamage(); P.vy = JV * .95; P.ground = null; } else if (b.inv <= 0) hurt(1.6); } }
  // goal
  if (portal && portal.visible && P.ground === LV.goal && Math.abs(wrap(P.a - LV.goalA)) < .7 / RP) win();
  P.best = Math.max(P.best, P.ground ? P.ground.y : 0);
  if (P.cp && P.y < P.cp.y - FH * 1.6 && !LV.flood) { SFX.fall(); resetPlayer(true); P.best = P.y; banner('🚩 ' + T('חוזרים לנקודת השמירה', 'Back to checkpoint')); }
}
function killEnemy(e) { e.alive = false; e.dieT = 0; P.stomps++; SFX.stomp(); buzz(15); FX.burst(wp(e.a, RP, e.y + .4), 18, [[2.6, 2.6, 2.6], ...W.fx], 3, .12, .8, 6); gems += 1; LV.totalGems += 1; syncHud(); if (P.stomps % 3 === 0) banner(['💥 ' + T('בום!', 'Boom!'), '⭐ ' + T('אלוף!', 'Champ!'), '🔥 ' + T('אין עליך!', 'Unstoppable!')][(P.stomps / 3 - 1) % 3]); }
function bossDamage() {
  const b = bossObj; if (b.inv > 0 || b.dead) return; b.hp--; b.inv = 1.2; SFX.bossHit(); shake = .4; buzz([30, 30, 60]); E.grade.uniforms.uFlash.value = .2; FX.burst(wp(b.a, RP, b.y + 1.5), 30, [[2.6, 2.6, 2.6], col3(LV.bossDef.c)], 4, .14, .9, 6);
  $('bossFill').style.width = (b.hp / b.max * 100) + '%';
  if (b.hp <= 0) { b.dead = true; SFX.boom(); setTimeout(SFX.win, 300); banner('🏆 ' + LV.bossDef.n + ' ' + T('הובס!', 'defeated!'), '#ffd24a'); for (let i = 0; i < 8; i++) { const a = b.a + (i - 3.5) * .3; LV.gems.push({ a, y: LV.goal.y + .6, got: false, built: true, gc: W.gem }); const d = LV.gems[LV.gems.length - 1]; const m = new THREE.Mesh(new THREE.OctahedronGeometry(.19, 0), M.gem); m.position.copy(polar(a, RP, d.y)); d.mesh = m; TW.add(m); } LV.totalGems += 8; syncHud(); portal.visible = true; portal.scale.setScalar(.01); setTimeout(() => $('bossBar').hidden = true, 900); }
}
function landOn(l) {
  P.land = .18; SFX.land(); FX.burst(hero.position.clone().setY(l.y + .05), 5, [[2.2, 2.2, 2.2]], 1, .08, .4, 3);
  { const hp = hero.position, k = Math.min(1, Math.abs(P.vyLand || 6) / 12); for (let i = 0; i < 10 + k * 10; i++) { const a = Math.random() * Math.PI * 2, sp = rnd(.8, 2) * (.6 + k); DUST.emit(V3(hp.x + Math.cos(a) * .2, l.y + .08, hp.z + Math.sin(a) * .2), V3(Math.cos(a) * sp, rnd(.2, .8), Math.sin(a) * sp), [1.7, 1.68, 1.62], rnd(.14, .28), rnd(.35, .6), .8, .75, .9); } }
  if (l.type === 'crumble' && !l.t0) { l.t0 = tNow; SFX.creak(); }
  if (l.arena && bossObj && !bossObj.awake) { bossObj.awake = true; $('bossBar').hidden = false; $('bossName').textContent = LV.bossDef.n; $('bossFill').style.width = '100%'; SFX.roar(); shake = .6; banner('👑 ' + LV.bossDef.n, '#ff5a5a'); MUS.play('boss', 3); }
}

/* ---------- win / fail ---------- */
function win() {
  if (state !== 'play') return; state = 'won'; SFX.win(); buzz([20, 40, 20, 40, 60]); HERO.setMood('happy');
  for (let i = 0; i < 80; i++) FX.emit(hero.position.clone().add(V3(0, 1, 0)), V3(rnd(-3, 3), rnd(3, 8), rnd(-1, 3)), CONFETTI[i % 5], .14, 2, 8);
  const st = 1 + (gems >= LV.totalGems * .6 ? 1 : 0) + (timeLeft >= LV.time * .3 ? 1 : 0);
  S.stars[li] = Math.max(S.stars[li] || 0, st); S.best[li] = Math.max(S.best[li] || 0, gems); S.save();
  setTimeout(() => showEnd(true, st), 1400);
}
function fail(why) { if (state !== 'play') return; state = 'lost'; if (LV.endless) { const m = metersOf(P.best); LV.newRec = m > (S.bestH || 0); S.bestH = Math.max(S.bestH || 0, m); S.bestG = Math.max(S.bestG || 0, gems); S.save(); } SFX.fail(); HERO.setMood('sad'); setTimeout(() => showEnd(false, 0, why), 1100); }
function showEnd(ok, st, why) {
  MUS.stop(); S.bank = (S.bank || 0) + gems; S.save(); $('ctl').hidden = true; $('bossBar').hidden = true;
  $('eIc').textContent = ok ? (LV.boss ? '👑' : '🏆') : '😵'; $('eT').textContent = ok ? (LV.boss ? T('ניצחת את הבוס!', 'Boss defeated!') : T('טיפסת עד הפסגה!', 'You reached the top!')) : why;
  $('eStars').hidden = !ok; [...$('eStars').children].forEach((s, i) => { s.className = i < st ? 'on' : ''; s.style.animationDelay = (i * .25) + 's'; });
  $('eP').innerHTML = ok ? `💎 ${gems}/${LV.totalGems} · ⏱ ${Math.ceil(timeLeft)}${T(' שנ׳ נותרו', 's left')}` + (st < 3 ? '<br><small>' + (gems < LV.totalGems * .6 ? T('אסוף 60% מהיהלומים לכוכב', 'Collect 60% of gems for a star') + ' · ' : '') + (timeLeft < LV.time * .3 ? T('סיים מהר יותר לכוכב', 'Finish faster for a star') : '') + '</small>' : '') : T('אל תוותר – כל ניסיון אתה מגיע רחוק יותר! 💪', "Don't give up – every try gets you higher! 💪");
  $('eNext').hidden = !ok || li >= NLV - 1 || LV.endless;
  if (LV.endless) { const m = metersOf(P.best); $('eIc').textContent = LV.newRec ? '👑' : '🏔️'; $('eT').textContent = m + T(' מטר!', ' meters!'); $('eStars').hidden = true; $('eP').innerHTML = (LV.newRec ? '🎉 ' + T('שיא גובה חדש!', 'New height record!') : T('השיא שלך: ', 'Your best: ') + S.bestH + T(' מ׳', 'm')) + '<br>💎 ' + gems + ' · ' + WORLDS[curWi].ic + ' ' + WORLDS[curWi].n + '<br><small>' + why + '</small>'; }
  if (LV.endless) BRD.offer($('endSheet').querySelector('.card'), metersOf(P.best)); else BRD.offer($('endSheet').querySelector('.card'), 0);
  { let b = $('eBank'); if (!b) { b = document.createElement('p'); b.id = 'eBank'; b.style.cssText = 'margin:0 0 10px;font-weight:900;color:#c04aff'; $('eP').after(b); } b.textContent = gems ? `+${gems} 💎 ${T('נוספו לארון – יש לך', 'added to your wardrobe – you have')} ${S.bank} 💎` : ''; }
  $('endSheet').hidden = false;
}

/* ---------- input ---------- */
function hold(id, k) { const el = $(id); const on = e => { e.preventDefault(); A.ac(); inp[k] = true; if (k === 'j') inp.jp = true; el.classList.add('on'); }; const off = () => { inp[k] = false; el.classList.remove('on'); }; el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off); }
hold('bL', 'l'); hold('bR', 'r'); hold('bJ', 'j'); hold('bF', 'f');
addEventListener('keydown', e => { if (e.repeat) return; if (e.key === 'ArrowLeft' || e.key === 'a') inp.l = true; if (e.key === 'ArrowRight' || e.key === 'd') inp.r = true; if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') { inp.j = true; inp.jp = true; A.ac(); } if (e.key === 'f' || e.key === 'x') inp.f = true; });
addEventListener('keyup', e => { if (e.key === 'ArrowLeft' || e.key === 'a') inp.l = false; if (e.key === 'ArrowRight' || e.key === 'd') inp.r = false; if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') inp.j = false; if (e.key === 'f' || e.key === 'x') inp.f = false; });

/* ---------- frame ---------- */
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; tNow += dt; A.tick();
  if (state === 'count') { countT -= dt; const n = Math.max(0, Math.ceil(countT)); if (n !== cdN) { cdN = n; showCount(n); if (n === 0) state = 'play'; } }
  if (state === 'play') {
    acc += dt; while (acc > 1 / 120) { step(1 / 120); acc -= 1 / 120; if (state !== 'play') break; }
    const te = $('timeN');
    if (LV.endless) { endlessTick(); const m = metersOf(P.best); te.textContent = '🏔️ ' + m + T(' מ׳', 'm'); if (S.bestH && m > S.bestH && !LV.rec) { LV.rec = true; banner('👑 ' + T('שיא גובה חדש!', 'New height record!'), '#ffd24a'); SFX.record(); } const ms = Math.floor(m / 100); if (ms > (LV.ms || 0)) { LV.ms = ms; if (ms > 0) { banner('🏔️ ' + ms * 100 + T(' מטר!', ' meters!')); SFX.sting(); } } }
    else { timeLeft -= dt; if (timeLeft <= 10 && Math.ceil(timeLeft) !== lastTick) { lastTick = Math.ceil(timeLeft); SFX.tick(); }
      if (timeLeft <= 0) { timeLeft = 0; fail(T('נגמר הזמן', "Time's up")); }
      te.textContent = '⏱ ' + Math.ceil(timeLeft); te.classList.toggle('low', timeLeft <= 10); }
    syncPw(); { let lv = 2; if (LV.flood && P.y - LV.flood.y < FH * 3) lv = 3; if (MUS.kind === 'boss') lv = 3; MUS.level(lv); }
  }
  if (LV) updateWorld(dt);
  updateCam(dt); AMB.update(dt, camY, camA, tNow);
  E.grade.uniforms.uFlash.value = Math.max(0, E.grade.uniforms.uFlash.value - dt * 1.5);
  FX.update(dt); DUST.update(dt); TRL.update(dt); E.render();
}
function syncPw() { const k = Object.keys(P.pw)[0]; const el = $('pwBar'); if (!k && !P.shield) { el.hidden = true; return; } el.hidden = false; el.innerHTML = (P.shield ? '🛡️ ' : '') + Object.keys(P.pw).map(k => POW[k].ic + ' ' + Math.ceil(P.pw[k])).join(' · '); }
function updateWorld(dt) {
  const play = state === 'play';
  for (const l of LV.ledges) {
    if (l.type === 'move' && !l.fall) { const na = l.base + Math.sin(tNow * l.w + l.ph) * l.amp; l.dA = wrap(na - l.ac); l.ac = na; l.mesh.rotation.y = na; }
    if (l.type === 'blink') { const ph = ((tNow + l.off) % l.per) / l.per; l.vis = ph < .62; const warn = ph > .5 && ph < .62; l.mesh.visible = l.vis; if (l.vis) l.mesh.children[0].material.opacity = warn ? .35 + .5 * Math.abs(Math.sin(tNow * 25)) : .9; if (!l.vis && P.ground === l) P.ground = null; }
    if (l.gone && !l.back) continue;
    if (l.t0 && !l.fall) { const k = tNow - l.t0; l.mesh.position.x = Math.sin(tNow * 60) * .04 * Math.min(1, k * 2); if (k > 1.15) { l.fall = true; l.vy = 0; SFX.crumble(); FX.burst(wp(l.ac, R + DEP / 2, l.y), 14, [col3(W.crumble, 1.4)], 2, .14, .9, 8); if (P.ground === l) P.ground = null; } }
    if (l.fall && !l.gone) { l.vy -= 18 * dt; l.mesh.position.y += l.vy * dt; l.mesh.rotation.z += dt * .4; if (l.mesh.position.y < l.y - 8) { l.gone = true; l.back = tNow + 3.2; l.mesh.visible = false; } }
    if (l.gone && l.back && tNow > l.back) { l.gone = l.fall = false; l.t0 = 0; l.back = 0; l.pop = 0; l.mesh.visible = true; l.mesh.position.set(0, l.y, 0); l.mesh.rotation.set(0, l.base, 0); }
    if (l.pop !== undefined && l.pop < 1) { l.pop = Math.min(1, l.pop + dt * 3); const k = l.pop; l.mesh.scale.setScalar(.3 + .7 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * .12); }
  }
  for (const e of LV.enemies) {
    if (!e.alive) { if (e.mesh.parent) { e.dieT += dt; e.mesh.scale.y = Math.max(.05, 1 - e.dieT * 6); if (e.dieT > .3) TW.remove(e.mesh); } continue; }
    if (e.kind === 'flyer') { e.a += e.sp / RP * dt * .6; const c0 = e.c0 ?? (e.c0 = e.a); if (Math.abs(wrap(e.a - c0)) * RP > e.range) e.sp = -e.sp; e.y = e.base + Math.sin(tNow * 2.2 + e.ph) * e.amp; e.mesh.position.copy(polar(e.a, RP + .1, e.y)); e.mesh.rotation.y = e.a + (e.sp > 0 ? Math.PI / 2 : -Math.PI / 2); e.wl.forEach((w2, i) => w2.rotation.y = (i ? 1 : -1) * (.5 + Math.sin(tNow * 40) * .6)); continue; }
    if (!ledgeOn(e.l)) { e.alive = false; e.dieT = 0; continue; }
    e.a += e.sp / RP * dt; const lim = e.l.hw - .35 / RP; const d = wrap(e.a - e.l.ac); if (Math.abs(d) > lim) { e.a = e.l.ac + Math.sign(d) * lim; e.sp = -e.sp; }
    let hop = 0; if (e.kind === 'slime') { hop = Math.abs(Math.sin(tNow * 3 + e.ph)) * .6; e.body.scale.set(1 + (.6 - hop) * .3, .75 - (.6 - hop) * .2, 1 + (.6 - hop) * .3); }
    e.y = e.l.y + hop; e.mesh.position.copy(polar(e.a, RP, e.y)); e.mesh.rotation.y = e.a + (e.sp > 0 ? Math.PI / 2 : -Math.PI / 2); if (e.kind !== 'slime') e.body.rotation.x += e.sp * dt * 3;
  }
  for (const c of LV.cannons) { if (c.dead || !play) continue; c.t += dt; if (c.t > c.per && Math.abs(P.y - c.y) < FH * 3) { c.t = 0; shot(c.a + c.dir * .3 / RP, c.y, c.dir, 4.2, '#2a2a3a'); SFX.cannon(); FX.burst(wp(c.a + c.dir * .4 / RP, RP, c.y), 8, [[1.4, 1.4, 1.4]], 1.5, .14, .5, -1); c.mesh.position.copy(polar(c.a - c.dir * .05, R + .05, c.y)); } else c.mesh.position.lerp(polar(c.a, R + .05, c.y), dt * 6); }
  for (const ic of LV.icicles) { if (ic.state === 1) { ic.t += dt; ic.mesh.position.copy(polar(ic.a + Math.sin(tNow * 50) * .01, RP, ic.y)); if (ic.t > .6) { ic.state = 2; ic.vy = 0; ic.cy = ic.y; } } else if (ic.state >= 2) { ic.vy -= 20 * dt; ic.cy += ic.vy * dt; ic.mesh.position.copy(polar(ic.a, RP, ic.cy)); const floor = LV.ledges.find(l => ledgeOn(l) && l.y < ic.cy && l.y > ic.cy - .5 && onLedge(l, ic.a)); if (floor || ic.cy < ic.y - FH * 4) { FX.burst(wp(ic.a, RP, ic.cy), 10, [col3(ic.col || '#8a6a4a', 1.5)], 2, .1, .5, 6); SFX.creak(); ic.state = 0; ic.mesh.position.copy(polar(ic.a, RP, ic.y)); ic.mesh.scale.setScalar(.01); ic.grow = 0; } } if (ic.grow !== undefined && ic.grow < 1) { ic.grow = Math.min(1, ic.grow + dt * .5); ic.mesh.scale.setScalar(Math.max(.01, ic.grow)); if (ic.grow < 1) ic.state = -1; else ic.state = 0; } }
  for (let i = SHOTS.length - 1; i >= 0; i--) { const s = SHOTS[i]; s.life -= dt; if (!s.dead && play) { s.a = wrap(s.a + s.dir * s.sp / RP * dt); if (s.bounce) { s.vy -= 18 * dt; s.y += s.vy * dt; const fl = LV.ledges.find(l => ledgeOn(l) && s.y - .17 <= l.y && s.y > l.y - .3 && onLedge(l, s.a)); if (fl) { s.y = fl.y + .17; s.vy = 5; } } s.mesh.position.copy(polar(s.a, RP, s.y)); } if (s.dead || s.life <= 0) { TW.remove(s.mesh); SHOTS.splice(i, 1); } }
  for (let i = WAVES.length - 1; i >= 0; i--) { const wv = WAVES[i]; wv.t += dt; wv.a = wrap(wv.a + wv.dir * 5 / RP * dt); wv.mesh.position.copy(polar(wv.a, RP, wv.y + .2)); wv.mesh.scale.y = 1 + Math.sin(wv.t * 20) * .2; if (wv.t > 2.2) { TW.remove(wv.mesh); WAVES.splice(i, 1); } }
  for (const s of LV.springs) { if (s.boing > 0) { s.boing -= dt; s.pad.position.y = .32 + Math.sin(s.boing * 30) * .1; } s.mesh.visible = ledgeOn(s.l); }
  for (const s of LV.spikes) s.mesh.visible = !s.l.fall && !s.l.gone;
  for (const b of LV.boxes) { if (b.bump > 0) { b.bump -= dt; b.mesh.position.y = b.y + .31 + Math.sin((.3 - b.bump) / .3 * Math.PI) * .3; } if (!b.used) b.q.material.rotation = Math.sin(tNow * 3) * .2; }
  for (const d of LV.gems) if (!d.got && d.mesh) { d.mesh.rotation.y += dt * 2.5; d.mesh.position.copy(polar(d.a, RP, d.y + Math.sin(tNow * 3 + d.a * 5) * .08)); }
  if (portal && portal.visible) { if (portal.scale.x < 1) portal.scale.setScalar(Math.min(1, portal.scale.x + dt * 2)); portal.ring.rotation.z += dt; portal.disc.material.opacity = .55 + Math.sin(tNow * 4) * .2; if (Math.random() < .35) FX.emit(wp(LV.goalA, RP, LV.goal.y + 1), V3(rnd(-.5, .5), rnd(.5, 1.5), rnd(-.5, .5)), [2.6, 2.2, .8], .1, 1, -.5); }
  for (const f of LV.flags) f.cloth.rotation.y = Math.sin(tNow * 4 + f.a) * .25;
  if (LV.flood && floodMesh) { const fl = LV.flood; if (play) { if (fl.wait > 0) fl.wait -= dt; else { const gap = P.y - fl.y; const sp = fl.sp * (gap > FH * 6 ? 1.8 : 1); fl.y += sp * dt; if (gap < FH * 2.2 && Math.random() < dt * 2) SFX.rumble(); } } floodMesh.position.y = fl.y + Math.sin(tNow * 2) * .05; floodMesh.glow.material.opacity = .35 + Math.sin(tNow * 3) * .1; if (Math.random() < .4) FX.emit(V3(rnd(-4, 4), fl.y + .1, rnd(1, 4)), V3(rnd(-.3, .3), rnd(.5, 1.5), 0), col3(W.flood.e, 1.6), .12, .8, -.5); const warnEl = $('floodWarn'); const gap = P.y - fl.y; warnEl.hidden = !(play && gap < FH * 2.5); }
  if (bossObj) updateBoss(dt);
  if (W.k === 'sunset') { if (Math.random() < .6) FX.emit(V3(rnd(-8, 8), camY - rnd(4, 7), rnd(-2, 7)), V3(rnd(-.3, .3), rnd(.8, 1.8), 0), Math.random() < .5 ? [2.8, 1.2, .2] : [2.8, 2, .5], rnd(.05, .1), 6, 0); }
  else if (W.k === 'jungle') { if (Math.random() < .3) FX.emit(V3(rnd(-7, 7), camY + rnd(-5, 6), rnd(-1, 7)), V3(rnd(-.3, .3), rnd(-.2, .3), rnd(-.2, .2)), Math.random() < .6 ? [1.8, 2.8, .6] : [2.8, 2.6, 1], rnd(.06, .1), 4, 0); }
  else if (Math.random() < .5) FX.emit(V3(rnd(-9, 9), camY + rnd(6, 10), rnd(-2, 8)), V3(rnd(-.4, .4), -rnd(.6, 1.4), 0), W.fx[Math.floor(Math.random() * W.fx.length)], W.k === 'candy' ? .1 : .08, 7, 0);
}
function updateBoss(dt) {
  const b = bossObj; b.g.visible = !b.dead || b.g.scale.x > .05;
  if (b.dead) { b.g.scale.multiplyScalar(Math.max(0, 1 - dt * 3)); b.g.rotation.y += dt * 8; return; }
  if (b.inv > 0) { b.inv -= dt; b.body.visible = Math.floor(tNow * 16) % 2 === 0; } else b.body.visible = true;
  const play = state === 'play' && b.awake; const rage = 1 + (b.max - b.hp) * .25;
  if (play) {
    b.t -= dt; const toP = wrap(P.a - b.a);
    if (b.state === 'walk') { b.dir = Math.sign(toP) || 1; b.a = wrap(b.a + b.dir * 1.4 * rage / RP * dt); if (b.fly) b.y = LV.goal.y + 2.4 + Math.sin(tNow * 2) * .3;
      if (b.t <= 0) { b.t = 2.6 / rage; const r = Math.random(); if (b.fly) { b.state = 'dive'; b.st = 0; } else if (r < .45 || W.k === 'ice') { b.state = 'throw'; b.st = 0; } else { b.state = 'jump'; b.vy = 9; b.st = 0; } } }
    else if (b.state === 'throw') { b.st += dt; if (b.st > .5 && !b.thrown) { b.thrown = true; const d = Math.sign(toP) || 1; shot(b.a + d * .6 / RP, b.y + (b.fly ? 0 : 1.2), d, 5 + rage, b.fire || W.k === 'sunset' ? '#ff6a1a' : W.k === 'ice' ? '#ffffff' : LV.bossDef.c2, true); if (b.fire && Math.random() < .5) shot(b.a - d * .6 / RP, b.y + 1.2, -d, 5 + rage, '#ff6a1a', true); SFX.cannon(); } if (b.st > 1) { b.state = 'walk'; b.thrown = false; } }
    else if (b.state === 'jump') { b.vy -= 22 * dt; b.y += b.vy * dt; if (b.y <= LV.goal.y) { b.y = LV.goal.y; b.state = 'walk'; SFX.boom(); shake = .5; for (const d of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(.35, .12, 8, 16), new THREE.MeshBasicMaterial({ color: C(LV.bossDef.c2) })); m.rotation.y = Math.PI / 2; TW.add(m); WAVES.push({ a: b.a + d * .9 / RP, dir: d, y: LV.goal.y, t: 0, mesh: m }); } FX.burst(wp(b.a, RP, b.y), 24, [[2, 2, 2]], 3, .14, .7, 6); } }
    else if (b.state === 'dive') { b.st += dt; if (b.st < .6) { b.y = lerp(b.y, LV.goal.y + 2.6, dt * 4); } else if (b.st < 1.3) { b.a = wrap(b.a + Math.sign(toP) * 3 / RP * dt); b.y = lerp(b.y, LV.goal.y + .1, dt * 6); } else if (b.st < 2.4) { b.y = LV.goal.y + .1; } else { b.state = 'walk'; if (Math.random() < .6) { b.state = 'throw'; b.st = 0; } } }
  }
  b.g.position.copy(polar(b.a, RP + .2, b.y)); b.g.rotation.y = b.a + (b.dir > 0 ? Math.PI / 2 : -Math.PI / 2) * .7;
  b.body.position.y = Math.abs(Math.sin(tNow * 6)) * .08; if (b.g.wings) b.g.wings.forEach((w2, i) => w2.rotation.y = (i ? 1 : -1) * (.4 + Math.sin(tNow * 40) * .5));
}
const CAM = { y: 0 };
let introT = 0; const INTRO = 2.4;
function updateCam(dt) {
  if (!LV) return;
  const target = state === 'title' ? tNow * .2 : P.a;
  camA = state === 'title' ? target : camA + wrap(target - camA) * Math.min(1, dt * 14);
  TW.rotation.y = -camA; SKY.rotation.y = -camA * .85;
  const port = innerHeight > innerWidth;
  const ty = (state === 'title' ? -1.6 + Math.sin(tNow * .3) * .3 : P.y + (LV.boss && P.ground && P.ground.arena ? .8 : 0)) + (port ? 1.6 : 1.1);
  camY = lerp(camY, ty, Math.min(1, dt * 4));
  const asp = innerWidth / innerHeight, vf = port ? 52 : 44; if (camera.fov !== vf) { camera.fov = vf; camera.updateProjectionMatrix(); }
  const tv = Math.tan(vf * Math.PI / 360), th = tv * asp; const boss = LV.boss && P.y > LV.goal.y - FH * 2; const dist = Math.max((boss ? 4.4 : 3.7) / th, (boss ? 4.2 : 3.5) / tv) + R + DEP;
  let sx = 0, sy = 0; if (shake > 0) { shake -= dt; sx = (Math.random() - .5) * shake * .6; sy = (Math.random() - .5) * shake * .6; }
  if (introT > 0 && state !== 'title') { introT = Math.max(0, introT - dt); const k = introT / INTRO, e = Math.pow(k, 2.2), top = LV.endless ? 40 : Math.max(12, LV.F * FH - P.y + 6), o = e * Math.PI * 1.35, dd = dist * (1 + 1.1 * e);
    camera.position.set(Math.sin(o) * dd, camY + dist * .2 + top * e, Math.cos(o) * dd); camera.lookAt(0, camY + top * e * .8, 0); }
  else { camera.position.set(sx, camY + dist * .2 + sy, dist); camera.lookAt(0, camY, 0); }
  sun.position.set(7, camY + 14, 18); sun.target.position.set(0, camY, 0); rim.position.set(-8, camY + 4, -6);
  if (SKY.sunS) SKY.sunS.position.y = camY + 16;
  if (SKY.land) { SKY.land.position.y = camY * .82; for (const o of SKY.land.children) { if (o.userData.aurora !== undefined) o.material.opacity = .4 + Math.sin(tNow * .6 + o.userData.aurora) * .2; if (o.userData.fall) o.material.map.offset.y -= dt * .6; if (o.userData.pulse) o.material.opacity = .75 + Math.sin(tNow * 2) * .2; } }
  // hero
  const hp = state === 'title' ? polar(0, RP + .25, 0) : polar(wrap(P.a - camA), RP, P.y); hero.position.copy(hp);
  const running = Math.abs(P.vs) > .5 && P.ground; const air = !P.ground && !P.climb;
  hero.rotation.y = state === 'title' ? .3 : P.climb ? Math.PI : lerp(hero.rotation.y, P.face > 0 ? Math.PI / 2 : -Math.PI / 2, Math.min(1, dt * 16));
  const t = tNow * 13;
  HERO.legs.forEach((l, i) => l.rotation.x = P.climb ? Math.sin(t + i * Math.PI) * .6 : air ? (i ? -.9 : .5) : running ? Math.sin(t + i * Math.PI) * .8 : lerp(l.rotation.x, 0, .2));
  HERO.arms.forEach((a, i) => { a.rotation.x = P.climb ? -2.6 + Math.sin(t + i * Math.PI) * .4 : air ? -2.2 : running ? Math.sin(t + i * Math.PI + Math.PI) * .9 : lerp(a.rotation.x, 0, .2); });
  if (P.land > 0) P.land -= dt; HERO.g.scale.set(.9 * (1 + Math.max(0, P.land) * .8), .9 * (1 - Math.max(0, P.land) * .9), .9);
  HERO.update(tNow, dt); HERO.g.visible = !(P.inv > 0 && Math.floor(tNow * 14) % 2 === 0 && state === 'play');
  HERO.tail.rotation.x = Math.sin(tNow * 9) * .3 + (running ? .6 : 0); if (HERO.cape) HERO.cape.rotation.x = (running ? .5 : air ? .8 : .1) + Math.sin(tNow * 10) * .08; for (const o of SPIN) o.rotation.y += dt * (air ? 30 : 8);
  shieldM.visible = P.shield; shieldM.scale.setScalar(1 + Math.sin(tNow * 5) * .04); wings.visible = !!P.pw.wings; wings.children.forEach((w2, i) => w2.rotation.z = (i ? 1 : -1) * (.6 + Math.sin(tNow * (air ? 30 : 6)) * .3));
  if (P.pw.fire && Math.random() < .3) FX.emit(hp.clone().add(V3(rnd(-.2, .2), 1.3, 0)), V3(0, 1, 0), [2.6, 1.2, .3], .08, .4, -1);
  if (air && state === 'play' && Math.random() < .7) { const wc = (W && W.fx && W.fx[0]) || [2, 2, 2.4]; TRL.emit(hp.clone().add(V3(rnd(-.12, .12), .7 + rnd(-.2, .2), rnd(-.12, .12))), V3(rnd(-.2, .2), rnd(-.3, .1), rnd(-.2, .2)), Math.random() < .6 ? [2.6, 1.9, .7] : wc, rnd(.08, .14), rnd(.3, .55), 0, .9); }
  if (running && Math.random() < .25) FX.emit(hp.clone().add(V3(0, .05, 0)), V3(-P.face * .5, .4, 0), [1.8, 1.8, 1.8], .07, .4, 1);
  let gy = -1e9; for (const l of LV.ledges) if (ledgeOn(l) && l.y <= P.y + .01 && l.y > gy && onLedge(l, P.a)) gy = l.y;
  blob.visible = gy > -1e8; if (blob.visible) { blob.position.set(hp.x, gy + .03, hp.z); blob.scale.setScalar(1 - Math.min(.7, (P.y - gy) * .2)); }
  if (state !== 'title' && !LV.endless) { const p = clamp(P.y / (LV.F * FH), 0, 1); $('progBar').style.height = (p * 100) + '%'; $('progMe').style.bottom = (p * 100) + '%'; if (LV.flood) { const fp = clamp(LV.flood.y / (LV.F * FH), 0, 1); $('progFlood').style.height = (fp * 100) + '%'; $('progFlood').style.background = W.flood.c; } else $('progFlood').style.height = '0'; }
}

/* ---------- leaderboard (endless height) ---------- */
const BRD = makeBoard({ S, A, minScore: 10, fmt: v => v + ' ' + T('מ׳', 'm'), rivals: [['SkyClimber', '🧗', 1260], ['נועה', '🦊', 880], ['TowerKing', '👑', 655], ['יונתן', '🐸', 490], ['Luna', '🌙', 372], ['מאיה', '🌸', 281], ['Hopper', '🐰', 198], ['עומר', '⚡', 134], ['Pip', '🐧', 83], ['דניאל', '🚀', 42]] });


/* ---------- wardrobe: buy with gems, collectible cards ---------- */
const owned = it => it.d.free || S.own[it.id];
const focusOf = c => c === 'hat' || c === 'glasses' ? 'head' : c === 'shoes' ? 'feet' : c === 'gloves' ? 'hands' : 'body';
const escH = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let lkTab = 'char', lkArm = null;
function cardHTML(i, btn) { const R0 = RAR[i.r]; return `<div class="pc up r${i.r}" data-id="${i.id}" style="--rc:${R0.col};--rg:${R0.col}88"><div class="in"><div class="bk">SPIRE</div><div class="fr"><img alt=""><b>${escH(i.n)}</b><i>${R0.n}</i></div></div>${btn || ''}</div>`; }
function lkBtn(i) { const eq = S.look[i.cat] === i.id; if (eq) return `<button class="pb on">✓ ${T('בשימוש', 'Wearing')}</button>`; if (owned(i)) return `<button class="pb own">${T('ללבוש', 'Wear')}</button>`; const pr = price(i); return `<button class="pb buy${S.bank < pr ? ' poor' : ''}${lkArm === i.id ? ' arm' : ''}">${lkArm === i.id ? T('לקנות? ', 'Buy? ') : ''}💎 ${pr}</button>`; }
function renderLocker() {
  $('lkBank').textContent = '💎 ' + (S.bank || 0); $('lkT').textContent = '👕 ' + T('הארון שלי', 'My wardrobe');
  $('lkTabs').innerHTML = CATS.map(c => `<button data-c="${c.k}" aria-pressed="${c.k === lkTab}">${c.ic}<span>${c.n}</span></button>`).join('');
  const list = ITEMS.filter(i => i.cat === lkTab).sort((a, b) => (owned(b) ? 1 : 0) - (owned(a) ? 1 : 0) || a.r - b.r);
  $('lkGrid').innerHTML = list.map(i => cardHTML(i, lkBtn(i))).join('');
  const have = ITEMS.filter(i => owned(i)).length; $('lkCount').textContent = T('באוסף: ', 'Collected: ') + have + '/' + ITEMS.length;
  const left = ITEMS.filter(i => !owned(i)).length; $('lkPack').disabled = !left || S.bank < PACK; $('lkPack').innerHTML = `🎁 ${T('חבילת הפתעה', 'Mystery pack')}<small>💎 ${PACK}</small>`;
  // thumbnails, a few per frame so the screen opens instantly
  const imgs = [...$('lkGrid').querySelectorAll('.pc')]; let k = 0; const step = () => { for (let n = 0; n < 3 && k < imgs.length; n++, k++) { const el = imgs[k], i = BY[el.dataset.id]; el.querySelector('img').src = thumb(Object.assign({}, S.look, { [i.cat]: i.id }), focusOf(i.cat)); } if (k < imgs.length && !$('locker').hidden) requestAnimationFrame(step); }; requestAnimationFrame(step);
  $('lkMe').src = thumb(S.look, 'body');
}
const PACK = 150;
function openLocker() { A.ac(); A.tone(660, .06, 'triangle', .05); lkArm = null; $('locker').hidden = false; renderLocker(); }
$('lkBack').onclick = () => { $('locker').hidden = true; renderTitle(); };
$('lkTabs').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; lkTab = b.dataset.c; lkArm = null; A.tone(700, .05, 'triangle', .05); renderLocker(); $('lkGrid').scrollTop = 0; };
$('lkGrid').onclick = e => { const card = e.target.closest('.pc'); if (!card) return; const i = BY[card.dataset.id];
  if (owned(i)) { if (S.look[i.cat] !== i.id) { S.look[i.cat] = i.id; S.save(); setLook(); A.tone(880, .08, 'triangle', .06); A.tone(1320, .12, 'triangle', .05, .06); } renderLocker(); return; }
  const pr = price(i); if (S.bank < pr) { toast('💎 ' + T('צריך עוד ', 'You need ') + (pr - S.bank) + T(' יהלומים – אסוף אותם במגדלים!', ' more gems – collect them on the towers!')); A.tone(200, .12, 'sine', .05); return; }
  if (lkArm !== i.id) { lkArm = i.id; A.tone(600, .05, 'triangle', .05); renderLocker(); return; }
  S.bank -= pr; S.own[i.id] = 1; S.look[i.cat] = i.id; lkArm = null; S.save(); setLook(); reveal(i, false); };
$('lkPack').onclick = () => { const pool = ITEMS.filter(i => !owned(i)); if (!pool.length || S.bank < PACK) return; const W2 = [60, 28, 10, 2]; let tot = 0; pool.forEach(i => tot += W2[i.r]); let r = Math.random() * tot, got = pool[0]; for (const i of pool) { r -= W2[i.r]; if (r <= 0) { got = i; break; } } S.bank -= PACK; S.own[got.id] = 1; S.save(); reveal(got, true); };
function reveal(i, pack) {
  const o = $('lkReveal'); const R0 = RAR[i.r]; o.style.setProperty('--rc', R0.col); o.innerHTML = `<div class="rays"></div><h2>${pack ? '🎁 ' + T('מה יצא לך?', 'What did you get?') : '🎉 ' + T('חדש באוסף!', 'New in your collection!')}</h2>${cardHTML(i, '')}<p></p><div class="row"><button class="btn" id="rvClose">${T('סגירה', 'Close')}</button><button class="btn pri" id="rvWear">${T('ללבוש עכשיו', 'Wear it now')}</button></div>`;
  const card = o.querySelector('.pc'); card.classList.remove('up'); card.classList.add('rvc', 'tilt'); card.querySelector('img').src = thumb(Object.assign({}, S.look, { [i.cat]: i.id }), focusOf(i.cat)); o.hidden = false;
  o.querySelector('p').innerHTML = `<b style="color:${R0.col}">${R0.n}</b> · ${CATS.find(c => c.k === i.cat).ic} ${CATS.find(c => c.k === i.cat).n}`;
  A.noise(.3, 'highpass', 2200, .7, .1);
  setTimeout(() => { card.classList.add('up'); const base = [523, 587, 659, 784][i.r]; [0, 4, 7, 12, 16].slice(0, 2 + i.r).forEach((st, k) => A.tone(base * Math.pow(2, st / 12), .22 + i.r * .05, 'triangle', .06, k * .07)); if (i.r >= 2) A.noise(.8, 'bandpass', 1600, .5, .06, 0, 3200); buzz([30, 40, 60]); for (let k = 0; k < 40; k++) { const b = document.createElement('i'); b.className = 'cf2'; b.style.cssText = `left:${50 + (Math.random() - .5) * 20}%;top:45%;background:${[R0.col, '#fff', '#ff6a9a', '#5ad8ff'][k % 4]};--dx:${(Math.random() - .5) * 600}px;--dy:${-200 - Math.random() * 400}px;--r:${Math.random() * 720}deg`; o.appendChild(b); setTimeout(() => b.remove(), 1400); } }, pack ? 900 : 300);
  $('rvClose').onclick = () => { o.hidden = true; renderLocker(); };
  $('rvWear').onclick = () => { S.look[i.cat] = i.id; S.save(); setLook(); o.hidden = true; renderLocker(); };
}
addEventListener('pointermove', e => { const c = document.querySelector('#lkReveal .pc.tilt'); if (!c || $('lkReveal').hidden) return; const r = c.getBoundingClientRect(); const mx = clamp((e.clientX - r.left) / r.width, -.3, 1.3), my = clamp((e.clientY - r.top) / r.height, -.3, 1.3); c.style.setProperty('--mx', mx * 100 + '%'); c.style.setProperty('--my', my * 100 + '%'); c.style.setProperty('--h', Math.round(mx * 300)); c.querySelector('.in').style.transform = `rotateY(${180 + (mx - .5) * 24}deg) rotateX(${(.5 - my) * 18}deg)`; });

/* ---------- title / menus ---------- */
let tab = S.world | 0;
const unlocked = i => i === 0 || (S.stars[i - 1] || 0) > 0;
function renderTitle() {
  $('tabs').innerHTML = WORLDS.map((w, k) => `<button data-k="${k}" aria-pressed="${k === tab}">${w.ic} ${w.n}</button>`).join('');
  let h = ''; for (let j = 0; j < LV_PER; j++) { const i = tab * LV_PER + j, un = unlocked(i), st = S.stars[i] || 0, boss = j === LV_PER - 1; h += `<button class="lb ${un ? '' : 'lock'} ${boss ? 'boss' : ''}" data-i="${i}" ${un ? '' : 'disabled'}>${un ? (boss ? '👑' : j + 1) : '🔒'}<small>${un ? '★'.repeat(st) + '☆'.repeat(3 - st) : ''}</small></button>`; }
  $('lgrid').innerHTML = h; const tot = Object.values(S.stars).reduce((a, b) => a + b, 0); $('tStars').textContent = '⭐ ' + tot + '/' + NLV * 3; $('lvStars').textContent = '⭐ ' + tot; $('lvT').textContent = T('שלבים', 'Levels');
  $('tHeight').textContent = S.bestH ? '🏔️ ' + S.bestH + T(' מ׳', 'm') : ''; $('tBank').textContent = '💎 ' + (S.bank || 0);
  const nxt = (() => { for (let i = 0; i < NLV; i++) if (!S.stars[i]) return unlocked(i) ? i : -1; return -1; })(); $('playBtn').textContent = '▶ ' + T('שחק', 'Play');
  $('endlessBtn').innerHTML = '♾️ ' + T('מצב אינסופי', 'Endless climb') + (S.bestH ? `<small>👑 ${S.bestH}${T(' מ׳', 'm')}</small>` : '');
  $('lkChip').innerHTML = '👕 ' + T('ארון', 'Wardrobe') + ` <small>💎 ${S.bank || 0}</small>`;
  $('tWorld').textContent = tab > 0 && !unlocked(tab * LV_PER) ? T('סיים את העולם הקודם כדי לפתוח', 'Finish the previous world to unlock') : '';
}
$('tabs').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; A.ac(); A.tone(660, .05, 'triangle', .06); tab = +b.dataset.k; S.world = tab; S.save(); renderTitle(); buildLevel(tab * LV_PER); resetPlayer(false); };
$('endlessBtn').onclick = () => { A.ac(); $('lvSheet').hidden = true; startLevel('endless'); };
$('playBtn').onclick = () => { A.ac(); A.tone(660, .06, 'triangle', .06); $('lvSheet').hidden = false; renderTitle(); };
$('lvBack').onclick = () => { $('lvSheet').hidden = true; };
$('lgrid').onclick = e => { const b = e.target.closest('[data-i]'); if (!b || b.disabled) return; A.ac(); $('lvSheet').hidden = true; startLevel(+b.dataset.i); };
function showTitle(lv) { state = 'title'; $('lvSheet').hidden = !lv; MUS.play('title', 0); for (const id of ['hud', 'ctl', 'prog', 'endSheet', 'pauseSheet', 'bossBar', 'pwBar', 'floodWarn']) $(id).hidden = true; $('title').hidden = false; renderTitle(); SHOTS.length = 0; WAVES.length = 0; buildLevel(tab * LV_PER); resetPlayer(false); P.y = 0; P.a = 0; HERO.setMood('smile'); }
function syncSnd() { $('sndChip').textContent = (S.mute ? '🔇 ' : '🔊 ') + T('צלילים', 'Sound'); }
$('sndChip').onclick = () => { A.ac(); A.setMute(!S.mute); S.save(); syncSnd(); if (S.mute) MUS.stop(); else MUS.play(state === 'title' ? 'title' : themeOf(), 2); };
qualityButton('qBtn', S); BRD.chip($('lbChip')); $('lkChip').onclick = openLocker;
$('pauseBtn').innerHTML = ICO.pause('#1d3a7a');
$('pauseBtn').onclick = () => { if (state !== 'play' && state !== 'count') return; state = 'paused'; MUS.stop(); $('pT').textContent = T('הפסקה', 'Paused'); $('pP').textContent = LV.endless ? '🏔️ ' + metersOf(P.best) + T(' מ׳', 'm') : W.n + ' · ' + (li % LV_PER + 1); $('pauseSheet').hidden = false; };
$('pGo').textContent = T('המשך', 'Resume'); $('pGo').onclick = () => { $('pauseSheet').hidden = true; state = 'play'; MUS.play(themeOf(), 2); };
$('pRe').textContent = T('מחדש', 'Restart'); $('pRe').onclick = () => startLevel(li);
$('pMenu').textContent = T('שלבים', 'Levels'); $('pMenu').onclick = () => showTitle(true);
$('eMenu').textContent = T('שלבים', 'Levels'); $('eMenu').onclick = () => { BRD.auto(); showTitle(!LV.endless); };
$('eAgain').textContent = T('שוב', 'Again'); $('eAgain').onclick = () => { BRD.auto(); startLevel(li); };
$('eNext').textContent = T('הבא ▶', 'Next ▶'); $('eNext').onclick = () => { const n = li + 1; tab = Math.floor(n / LV_PER); S.world = tab; startLevel(n); };
$('bJ').textContent = T('קפוץ', 'JUMP'); $('bF').textContent = '🔥';
$('floodWarn').textContent = '⚠️';
$('homeT').innerHTML = ICO.home('#1d3a7a'); hubButtons(['homeT'], A);
addEventListener('visibilitychange', () => { if (document.hidden && (state === 'play' || state === 'count')) $('pauseBtn').onclick(); });
E.resize();

(function sparks() { const el = $('tSpark'); let h = ''; for (let i = 0; i < 14; i++) h += `<i style="left:${8 + Math.random() * 84}%;top:${3 + Math.random() * 50}%;--s:${10 + Math.random() * 18}px;--d:${1.6 + Math.random() * 2.4}s;--l:${Math.random() * 3}s"></i>`;
  for (let i = 0; i < 5; i++) h += `<u style="left:${i % 2 ? 80 + Math.random() * 12 : 4 + Math.random() * 12}%;top:${12 + Math.random() * 45}%;--s:${22 + Math.random() * 16}px;--d:${2 + Math.random() * 2}s;--l:${-Math.random() * 3}s"></u>`; el.innerHTML = h; })();
syncSnd(); showTitle(); requestAnimationFrame(frame); $('loading').hidden = true;
window.__sp = { mus: () => [A.music.on, A.music.step, MUS.kind, A.ctx && A.ctx.state], go() { state = 'play'; $('cd').hidden = true; }, sim(dt) { tNow += dt; if (state === 'play') { step(dt); if (LV.endless) endlessTick(); else { timeLeft -= dt; if (timeLeft <= 0) fail('time'); } } updateWorld(dt); }, get counts() { return Object.fromEntries(['ledges', 'enemies', 'gems', 'segs'].map(k => [k, LV[k].length])).concat ? 0 : Object.fromEntries(['ledges', 'enemies', 'gems', 'segs'].map(k => [k, LV[k].length])); }, get curWi() { return curWi; }, get time() { return timeLeft; }, get hurt() { return hurtCount; }, get state() { return state; }, P, inp, get LV() { return LV; }, start: startLevel, step, get gems() { return gems; }, give: givePower, get boss() { return bossObj; } };
