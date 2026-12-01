import { THREE, $, V3, C, clamp, lerp, rnd, T, store, engine, std, particles, audio, toast, ICO, hubButtons, soundButton, qualityButton, cnv, ctex } from '../lib/kit.js';

/* =====================================================================
   PAPER SKY – a folded paper plane racing through a cardboard toy town.
   Hold = climb, let go = glide down, slide the finger = left / right.
   ===================================================================== */
const S = store('sky-save', { best: 0, coins: 0, skin: 'paper', owned: ['paper'], mis: null, runs: 0, tut: 0 });
if (!Array.isArray(S.owned)) S.owned = ['paper']; if (!S.owned.includes('paper')) S.owned.push('paper'); if (S.v !== 2) { S.v = 2; S.owned = ['paper']; S.skin = 'paper'; S.mis = null; } if (!S.owned.includes(S.skin)) S.skin = 'paper';
const E = engine(S, { fov: 68, bloom: [.35, .5, .9], exposure: 1.08, shadows: false, vignette: .22, sat: 1.12, far: 260 });
const { scene, camera, renderer } = E;
const A = audio(S);
const FX = particles(E, 1400, false);
const XMAX = 6.6, YMIN = 1.3, YMAX = 15.5, STREET = 9.6, CH = 30;

/* ---------------- sky, light, fog ---------------- */
scene.background = (() => { const c = cnv(4, 256), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#4aa8ff'); gr.addColorStop(.55, '#9ad8ff'); gr.addColorStop(1, '#e8f6ff'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = ctex(c); t.mapping = THREE.EquirectangularReflectionMapping; return t; })();
scene.fog = new THREE.Fog('#cfeaff', 70, 200);
scene.add(new THREE.HemisphereLight('#ffffff', '#c9a77a', 1.25));
const sun = new THREE.DirectionalLight('#fff3dc', 2.1); sun.position.set(-18, 30, 14); scene.add(sun);

/* ---------------- paper & cardboard textures ---------------- */
function paperNoise(g, w, h, a = .06) { const id = g.getImageData(0, 0, w, h); for (let i = 0; i < id.data.length; i += 4) { const n = (Math.random() - .5) * 255 * a; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; } g.putImageData(id, 0, 0); }
function cardTex() { const c = cnv(128, 128), g = c.getContext('2d'); g.fillStyle = '#c99a62'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(120,80,40,.25)'; g.lineWidth = 2; for (let x = 0; x < 128; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); } paperNoise(g, 128, 128, .08); return ctex(c, 1, 1); }
const CARD = cardTex();
// house facade: one tile = one floor of 2 windows (4m x 3m)
const FACADE = ['#f4d6a0', '#e78c6e', '#7fb8d8', '#f2efe6', '#a8d08a', '#d9a3c8', '#5f6f8a', '#e9b86a', '#c4685a'].map((col, k) => {
  const c = cnv(128, 96), g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 128, 96); paperNoise(g, 128, 96, .05);
  for (const wx of [18, 74]) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(wx + 3, 23, 36, 50); g.fillStyle = '#ffffff'; g.fillRect(wx, 20, 36, 50); g.fillStyle = k % 3 === 0 ? '#8fd0ff' : k % 3 === 1 ? '#bfe6ff' : '#a6d9f2'; g.fillRect(wx + 4, 24, 12, 19); g.fillRect(wx + 20, 24, 12, 19); g.fillRect(wx + 4, 47, 12, 19); g.fillRect(wx + 20, 47, 12, 19);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(wx + 5, 25, 4, 17); }
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 90, 128, 6);
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: .85, flatShading: true });
});
const ROOF = ['#d0603e', '#5a6f8f', '#e0884a', '#8aa04a', '#b04a5a'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .8, flatShading: true }));
const MCARD = new THREE.MeshStandardMaterial({ map: CARD, roughness: .9 });
const MWHITE = std('#fbfaf5', { roughness: .8, flatShading: true });
const MTREE = [std('#7ccf5a', { flatShading: true, roughness: .8 }), std('#5bbb4a', { flatShading: true, roughness: .8 }), std('#9edb6a', { flatShading: true, roughness: .8 })];
const MWATER = (() => { const c = cnv(128, 128), g = c.getContext('2d'); g.fillStyle = '#4fc9c4'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const y = rnd(0, 128), x = rnd(0, 100); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 5, x + 28, y); g.stroke(); } const t = ctex(c, 4, 12); return new THREE.MeshStandardMaterial({ map: t, roughness: .25, metalness: .05 }); })();
const MSTREET = (() => { const c = cnv(64, 64), g = c.getContext('2d'); g.fillStyle = '#e8c79a'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(120,80,40,.25)'; for (let i = 0; i < 64; i += 16) { g.strokeRect(0, i, 64, 16); g.strokeRect(i % 32, i, 32, 16); } paperNoise(g, 64, 64, .05); return new THREE.MeshStandardMaterial({ map: ctex(c, 2, 16), roughness: .9 }); })();
function uvBox(w, h, d) { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; const nrm = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)); const sx = nx > .5 ? d / 4 : w / 4, sy = ny > .5 ? d / 3 : h / 3; uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(sx)), uv.getY(i) * Math.max(1, Math.round(sy))); } return g; }
const BOX = new THREE.BoxGeometry(1, 1, 1);
const PRISM = (() => { const sh = new THREE.Shape(); sh.moveTo(-.5, 0); sh.lineTo(.5, 0); sh.lineTo(0, 1); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); g.rotateY(Math.PI / 2); return g; })(); // gable facing the street
const TREEG = new THREE.IcosahedronGeometry(1, 0);

/* ---------------- the paper plane ---------------- */
const SKINS = [
  { id: 'paper', n: T('קלאסי', 'Classic'), cost: 0, base: '#fbfbf7', a: '#2b7bd8', b: '#ffffff', trail: [[1, 1, 1]] },
  { id: 'news', n: T('עיתון', 'Newspaper'), cost: 250, base: '#efece2', a: '#2a2a2a', b: '#9a9a9a', news: 1, trail: [[.9, .9, .85]] },
  { id: 'ice', n: T('קרח', 'Ice'), cost: 400, base: '#d9f5ff', a: '#5ac8ff', b: '#ffffff', trail: [[.6, 1, 1.4], [1.2, 1.4, 1.6]] },
  { id: 'fire', n: T('אש', 'Fire'), cost: 600, base: '#ffcf4a', a: '#ff4a1a', b: '#ffef9a', trail: [[2.4, .9, .2], [2.6, 1.8, .3]] },
  { id: 'duck', n: T('ברווזון', 'Duckling'), cost: 800, base: '#ffe14a', a: '#ff9a2a', b: '#fff3a0', duck: 1, trail: [[1.4, 1.3, .4]] },
  { id: 'space', n: T('חלל', 'Space'), cost: 1100, base: '#2a1f5a', a: '#b58aff', b: '#ffe86a', stars: 1, trail: [[1, .6, 2.4], [.6, .6, 2.2]] },
  { id: 'unicorn', n: T('חד־קרן', 'Unicorn'), cost: 1600, base: '#ffffff', a: '#ff7ac8', b: '#8ad8ff', horn: 1, trail: [[2.2, .6, 1.2], [1.6, 2, .6], [.6, 1.4, 2.4], [2.2, 2, .6]] },
];
function skinTex(sk) { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = sk.base; g.fillRect(0, 0, 256, 256); paperNoise(g, 256, 256, .04);
  if (sk.news) { g.fillStyle = '#3a3a3a'; for (let y = 10; y < 256; y += 9) for (let x = 8; x < 248; x += 42) g.fillRect(x, y, 30 + Math.random() * 6, 3); g.fillStyle = '#1a1a1a'; g.font = 'bold 30px serif'; g.fillText('DAILY', 70, 120); }
  else if (sk.stars) { for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${Math.random()})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } g.fillStyle = sk.a; g.fillRect(0, 110, 256, 14); g.fillStyle = sk.b; g.fillRect(0, 128, 256, 5); }
  else { g.fillStyle = sk.a; g.fillRect(0, 92, 256, 26); g.fillRect(0, 150, 256, 12); g.fillStyle = sk.b; g.fillRect(0, 120, 256, 8);
    if (sk.horn) { const cols = ['#ff7ac8', '#ffb35a', '#ffe14a', '#7cf08a', '#5ac8ff', '#b58aff']; cols.forEach((cc, i) => { g.fillStyle = cc; g.fillRect(0, 170 + i * 12, 256, 12); }); } }
  g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.stroke(); return ctex(c); }
function makePlane(sk) {
  const g = new THREE.Group(); const tex = skinTex(sk); const m = new THREE.MeshStandardMaterial({ map: tex, roughness: .7, side: THREE.DoubleSide, flatShading: true });
  // classic dart: nose, wing tips, tail and a folded keel
  const P = { n: [0, 0, -1.35], l: [-1.05, .12, .55], r: [1.05, .12, .55], t: [0, .02, .6], k: [0, -.34, .55], lf: [-.16, .03, .58], rf: [.16, .03, .58] };
  const tri = (a, b, c2, ua, ub, uc) => [...P[a], ...P[b], ...P[c2]];
  const pos = [].concat(tri('n', 't', 'l'), tri('n', 'r', 't'), tri('n', 'k', 't'), tri('n', 'lf', 'l'), tri('n', 'r', 'rf'));
  const uvs = [.5, 1, .5, 0, 0, 0, .5, 1, 1, 0, .5, 0, .5, 1, .5, 0, .5, 0, .5, 1, .45, 0, 0, 0, .5, 1, 1, 0, .55, 0];
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, m); g.add(body);
  // crisp fold line
  const fold = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1.95, 4), std(sk.a)); fold.rotation.x = Math.PI / 2; fold.position.set(0, .015, -.38); g.add(fold);
  if (sk.duck) { const head = new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 10), std(sk.base, { roughness: .6 })); head.position.set(0, .22, -.95); g.add(head); const bk = new THREE.Mesh(new THREE.ConeGeometry(.08, .22, 10), std('#ff8a1a')); bk.rotation.x = -Math.PI / 2; bk.position.set(0, .2, -1.18); g.add(bk);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), std('#1a1a1a', { roughness: .2 })); e.position.set(s * .1, .28, -1.08); g.add(e); } }
  if (sk.horn) { const h = new THREE.Mesh(new THREE.ConeGeometry(.06, .38, 10), std('#ffd86a', { emissive: '#ffb020', emissiveIntensity: .3 })); h.position.set(0, .2, -1.15); h.rotation.x = -.9; g.add(h); }
  g.userData.sk = sk; return g;
}
let plane = makePlane(SKINS[0]); scene.add(plane);
const shield = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffe86a', transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending })); shield.visible = false; plane.add(shield);
function setSkin(id) { const sk = SKINS.find(s => s.id === id) || SKINS[0]; const old = plane; plane = makePlane(sk); plane.position.copy(old.position); plane.rotation.copy(old.rotation); scene.remove(old); old.remove(shield); plane.add(shield); scene.add(plane); }
setSkin(S.skin);

/* ---------------- world: endless toy-town street ---------------- */
const chunks = []; let nextZ = 0; const items = [], obs = [], deco = [];
const ground = new THREE.Group(); scene.add(ground);
function addTree(gp, x, z, s) { const t = new THREE.Mesh(TREEG, MTREE[Math.floor(Math.random() * 3)]); t.scale.set(s, s * 1.1, s); t.position.set(x, 1.1 + s, z); t.rotation.set(rnd(0, 3), rnd(0, 3), 0); gp.add(t); const tr = new THREE.Mesh(BOX, MCARD); tr.scale.set(.3, 1.6, .3); tr.position.set(x, .8, z); gp.add(tr); }
function addHouse(gp, side, z, w, h, d) { const x = side * (STREET + d / 2 + rnd(0, .4)); const mat = FACADE[Math.floor(Math.random() * FACADE.length)];
  const body = new THREE.Mesh(uvBox(d, h, w), mat); body.position.set(x, h / 2, z); gp.add(body);
  const rm = ROOF[Math.floor(Math.random() * ROOF.length)]; const kind = Math.random();
  if (kind < .5) { const r = new THREE.Mesh(PRISM, rm); r.scale.set(d * 1.04, rnd(2.2, 3.6), w * 1.06); r.position.set(x, h, z); gp.add(r); const g2 = new THREE.Mesh(PRISM, mat); g2.scale.set(.3, r.scale.y * .86, w * .9); g2.position.set(x - side * (d * .52), h, z); gp.add(g2); }
  else if (kind < .8) { for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(BOX, mat); const sw = w * (1 - i * .28); st.scale.set(d * .25, 1.1, sw); st.position.set(x - side * d * .38, h + .55 + i * 1.1, z); gp.add(st); } }
  else { const c = new THREE.Mesh(BOX, MCARD); c.scale.set(d + .3, .35, w + .3); c.position.set(x, h + .18, z); gp.add(c); }
  const sill = new THREE.Mesh(BOX, MWHITE); sill.scale.set(.2, .25, w); sill.position.set(x - side * d / 2, h - .2, z); gp.add(sill);
  return h; }
function buildChunk(z0) {
  const gp = new THREE.Group(); gp.position.z = 0; scene.add(gp);
  // street + canal
  const st = new THREE.Mesh(BOX, MSTREET); st.scale.set(STREET * 2, .4, CH); st.position.set(0, -.2, z0 - CH / 2); gp.add(st);
  const wa = new THREE.Mesh(BOX, MWATER); wa.scale.set(7, .3, CH); wa.position.set(0, -.05, z0 - CH / 2); gp.add(wa);
  for (const s of [-1, 1]) { const edge = new THREE.Mesh(BOX, MCARD); edge.scale.set(.4, .5, CH); edge.position.set(s * 3.7, .1, z0 - CH / 2); gp.add(edge); }
  for (const s of [-1, 1]) { let z = z0; while (z > z0 - CH) { const w = rnd(4, 6.5), h = rnd(9, 19), d = rnd(5, 7); addHouse(gp, s, z - w / 2, w, h, d); z -= w + rnd(0, .25); } }
  if (Math.random() < .8) for (const s of [-1, 1]) addTree(gp, s * rnd(6.4, 8.4), z0 - rnd(4, 26), rnd(.75, 1.05));
  chunks.push({ g: gp, z0 });
}

/* ---------------- obstacles ---------------- */
// every obstacle = a group + list of world AABBs (min/max) used for collisions
function wallMat() { return FACADE[Math.floor(Math.random() * FACADE.length)]; }
function boxAt(gp, list, mat, x0, x1, y0, y1, z, d) { if (x1 - x0 < .05 || y1 - y0 < .05) return; const m = new THREE.Mesh(uvBox(x1 - x0, y1 - y0, d), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); gp.add(m); list.push({ x0, x1, y0, y1, z0: z - d / 2, z1: z + d / 2 }); return m; }
function diff() { return clamp(G.dist / 2600, 0, 1); }
function gapSize() { const k = diff(); return { w: lerp(6.2, 3.3, k), h: lerp(5.4, 3.1, k) }; }
function obsPassage(z) { // a house-bridge across the street with one window to fly through
  const gp = new THREE.Group(); scene.add(gp); const L = []; const mat = wallMat(); const { w, h } = gapSize(); const gx = rnd(-XMAX + w / 2 + .3, XMAX - w / 2 - .3), gy = rnd(YMIN + h / 2 + .4, 12.5 - h / 2); const d = 2.6, W = STREET + .5, TOP = 21;
  boxAt(gp, L, mat, -W, gx - w / 2, 0, TOP, z, d); boxAt(gp, L, mat, gx + w / 2, W, 0, TOP, z, d); boxAt(gp, L, mat, gx - w / 2, gx + w / 2, gy + h / 2, TOP, z, d); boxAt(gp, L, mat, gx - w / 2, gx + w / 2, 0, gy - h / 2, z, d);
  const fr = std('#ffffff', { roughness: .7 }); for (const [x, y, sx, sy] of [[gx, gy + h / 2, w + .5, .4], [gx, gy - h / 2, w + .5, .4], [gx - w / 2, gy, .4, h + .5], [gx + w / 2, gy, .4, h + .5]]) { const b = new THREE.Mesh(BOX, fr); b.scale.set(sx, sy, d + .3); b.position.set(x, y, z); gp.add(b); }
  const r = new THREE.Mesh(BOX, ROOF[Math.floor(Math.random() * ROOF.length)]); r.scale.set(W * 2, .8, d + .8); r.position.set(0, TOP + .4, z); gp.add(r);
  coinLine(V3(gx, gy, z + 18), V3(gx, gy, z - 3), 6); obs.push({ g: gp, L, z, gate: 1, passed: false, ax: gx, ay: gy }); }
function obsBridge(z) { // a low canal bridge + a high walkway: fly between them
  const gp = new THREE.Group(); scene.add(gp); const L = []; const k = diff(); const gapH = lerp(5.2, 3.2, k); const y0 = rnd(2.6, 10.5 - gapH); const d = 2.2, W = STREET + .5;
  const deck = boxAt(gp, L, MCARD, -W, W, 0, y0, z, d); const rail = new THREE.Mesh(BOX, MWHITE); rail.scale.set(W * 2, .3, .2); rail.position.set(0, y0 + .15, z + d / 2); gp.add(rail);
  boxAt(gp, L, wallMat(), -W, W, y0 + gapH, 21, z, d); const lip = new THREE.Mesh(BOX, MWHITE); lip.scale.set(W * 2, .35, d + .3); lip.position.set(0, y0 + gapH, z); gp.add(lip);
  coinLine(V3(rnd(-3, 3), y0 + gapH / 2, z + 16), V3(0, y0 + gapH / 2, z - 3), 6); obs.push({ g: gp, L, z, gate: 1, passed: false, ay: y0 + gapH / 2 }); }
function obsTowers(z) { // narrow alleys between tall cardboard towers
  const gp = new THREE.Group(); scene.add(gp); const L = []; const k = diff(); const n = k < .4 ? 2 : 3; const W = STREET + .5; const gw = lerp(3.6, 2.5, k); const d = 3;
  const slots = []; let free = W * 2 - n * gw; const cuts = [0]; for (let i = 0; i < n; i++) cuts.push(Math.random()); cuts.sort(); let x = -W; const xs = [];
  const seg = free / (n + 1); for (let i = 0; i <= n; i++) { const x1 = x + seg * rnd(.7, 1.3) * (i === n ? 0 : 1) + (i === n ? (W - x) : 0); const xe = i === n ? W : Math.min(W - gw, x + seg * rnd(.75, 1.25)); boxAt(gp, L, wallMat(), x, xe, 0, 21, z, d); if (i < n) { xs.push(xe + gw / 2); x = xe + gw; } }
  const gx = xs[Math.floor(Math.random() * xs.length)]; coinLine(V3(gx, rnd(4, 9), z + 16), V3(gx, rnd(4, 9), z - 3), 6); obs.push({ g: gp, L, z, gate: 1, passed: false, ax: gx }); }
function obsCrane(z) { // a crane arm with a swinging hook
  const gp = new THREE.Group(); scene.add(gp); const L = []; const side = Math.random() < .5 ? -1 : 1;
  const mast = boxAt(gp, L, MCARD, side * (STREET - 1.2), side * (STREET - 1.2) + 1.2 * side, 0, 19, z, 1.2); if (side < 0) { L.pop(); boxAt(gp, L, MCARD, -STREET - .1, -STREET + 1.1, 0, 19, z, 1.2); }
  const arm = new THREE.Mesh(BOX, MCARD); arm.scale.set(STREET * 2, .8, .8); arm.position.set(0, 18.5, z); gp.add(arm);
  const hook = new THREE.Group(); hook.position.set(0, 18.1, z); gp.add(hook); const rope = new THREE.Mesh(BOX, std('#3a3a3a')); rope.scale.set(.08, 9, .08); rope.position.y = -4.5; hook.add(rope);
  const ball = new THREE.Mesh(new THREE.TorusGeometry(.9, .35, 10, 18), std('#4a4a4a', { roughness: .6, flatShading: true })); ball.position.y = -9.6; hook.add(ball);
  obs.push({ g: gp, L, z, hook, ph: rnd(0, 6), sp: rnd(1.1, 1.6) + diff() * .8, gate: 0 }); }
function obsBird(z) { const gp = new THREE.Group(); scene.add(gp); const b = new THREE.Group(); gp.add(b);
  const bd = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 0), std('#2a2a3a', { flatShading: true })); bd.scale.set(1, .8, 1.4); b.add(bd); const bel = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 0), std('#ffffff', { flatShading: true })); bel.position.set(0, -.1, -.25); b.add(bel);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(.16, .5, 6), std('#ff7a5a', { flatShading: true })); bk.rotation.x = Math.PI / 2; bk.position.set(0, .05, .95); b.add(bk);
  const wings = [-1, 1].map(s => { const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, .06, .55), std('#2a2a3a', { flatShading: true })); w.geometry.translate(s * .6, 0, 0); w.position.set(s * .35, .1, 0); b.add(w); return w; });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), std('#ffffff')); e.position.set(s * .25, .25, .55); b.add(e); }
  b.position.set(rnd(-XMAX, XMAX), rnd(3, 12), z); obs.push({ g: gp, L: [], z, bird: b, wings, ph: rnd(0, 6), vx: (Math.random() < .5 ? -1 : 1) * rnd(1.5, 3), gate: 0 }); }

/* ---------------- collectibles ---------------- */
const COING = new THREE.CylinderGeometry(.55, .55, .14, 18); COING.rotateX(Math.PI / 2);
const MCOIN = std('#ffd23a', { metalness: .35, roughness: .3, emissive: '#d08a00', emissiveIntensity: .45 });
const STARG = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .32 : .75, a = i / 10 * Math.PI * 2 + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 1 }); g.center(); return g; })();
const MSTAR = std('#ffb020', { emissive: '#ff8a00', emissiveIntensity: .45, roughness: .35 });
const GEMG = new THREE.OctahedronGeometry(.7, 0); const MGEM = new THREE.MeshStandardMaterial({ color: '#5af0ff', emissive: '#1aa0d0', emissiveIntensity: .5, roughness: .1, metalness: .2, flatShading: true });
const RINGG = new THREE.TorusGeometry(2.4, .32, 12, 36); const MRING = std('#ff7a3d', { emissive: '#ff5a1a', emissiveIntensity: .8, roughness: .4 });
function addItem(kind, p) { const m = new THREE.Mesh(kind === 'coin' ? COING : kind === 'star' ? STARG : kind === 'gem' ? GEMG : RINGG, kind === 'coin' ? MCOIN : kind === 'star' ? MSTAR : kind === 'gem' ? MGEM : MRING); m.position.copy(p); scene.add(m); items.push({ kind, m, got: false, ph: Math.random() * 6 }); }
function coinLine(a, b, n) { for (let i = 0; i < n; i++) addItem('coin', a.clone().lerp(b, i / (n - 1))); }
function coinArc(z) { const x = rnd(-XMAX + 1, XMAX - 1), y = rnd(3, 11), n = 7; for (let i = 0; i < n; i++) { const t = i / (n - 1); addItem('coin', V3(x + Math.sin(t * Math.PI) * rnd(-2, 2), y + Math.sin(t * Math.PI) * 2.2, z - i * 2.6)); } }

/* ---------------- spawning ---------------- */
let spawnZ = 0, nextObs = 0, nextRing = 0;
function spawnAhead(zTo) {
  while (nextZ > zTo - 30) { buildChunk(nextZ); nextZ -= CH; }
  while (spawnZ > zTo) { const z = spawnZ;
    if (z <= nextObs) { const k = diff(), r = Math.random(); if (G.dist < 120) { obsBridge(z); } else if (r < .38) obsPassage(z); else if (r < .62) obsBridge(z); else if (r < .82) obsTowers(z); else if (r < .92 && G.dist > 300) obsCrane(z); else obsPassage(z);
      if (G.dist > 500 && Math.random() < .25 + k * .3) obsBird(z - rnd(14, 24)); nextObs = z - lerp(54, 34, k) - rnd(0, 10); }
    else if (z <= nextRing) { addItem('ring', V3(rnd(-XMAX + 2.5, XMAX - 2.5), rnd(4, 11), z)); nextRing = z - rnd(380, 520); }
    else if (Math.random() < .5) coinArc(z);
    if (Math.random() < .12) addItem('star', V3(rnd(-XMAX + 1, XMAX - 1), rnd(3, 12), z - 8));
    if (Math.random() < .035 + diff() * .03) addItem('gem', V3(rnd(-XMAX + 1, XMAX - 1), rnd(2.5, 12.5), z - 12));
    spawnZ -= 22; }
}
function cleanup(zPast) {
  for (let i = chunks.length - 1; i >= 0; i--) if (chunks[i].z0 - CH > zPast) { scene.remove(chunks[i].g); dispose(chunks[i].g); chunks.splice(i, 1); }
  for (let i = obs.length - 1; i >= 0; i--) if (obs[i].z > zPast + 4) { scene.remove(obs[i].g); dispose(obs[i].g); obs.splice(i, 1); }
  for (let i = items.length - 1; i >= 0; i--) if (items[i].m.position.z > zPast + 4 || items[i].got && !items[i].m.visible) { scene.remove(items[i].m); items.splice(i, 1); }
}
function dispose(g) { g.traverse(m => { if (m.isMesh && m.geometry !== BOX && m.geometry !== PRISM && m.geometry !== TREEG && m.geometry !== COING) { if (m.geometry.type === 'BoxGeometry' && m.geometry.parameters && m.geometry !== BOX) m.geometry.dispose(); } }); }
// decorative paper clouds
for (let i = 0; i < 14; i++) { const c = new THREE.Group(); for (let j = 0; j < 4; j++) { const p = new THREE.Mesh(TREEG, std('#ffffff', { flatShading: true, roughness: .9 })); p.scale.setScalar(rnd(2, 3.6)); p.position.set(j * 2.6 - 4, rnd(-.6, .6), rnd(-1, 1)); c.add(p); } c.position.set(rnd(-40, 40), rnd(26, 40), -rnd(20, 200)); scene.add(c); deco.push(c); }

/* ---------------- game state ---------------- */
const G = { st: 'title', dist: 0, speed: 26, coins: 0, stars: 0, gems: 0, gates: 0, rings: 0, vy: 0, tx: 0, turbo: 0, hold: false, dead: 0, nearT: 0 };
const MPOOL = [
  { k: 'gates', n: 10, ic: '🏙️', t: n => T(`לעבור ${n} מעברים בלי להתרסק`, `Fly through ${n} gaps without crashing`), r: 60 },
  { k: 'gates', n: 20, ic: '🏙️', t: n => T(`לעבור ${n} מעברים בריצה אחת`, `Fly through ${n} gaps in one run`), r: 120 },
  { k: 'coins', n: 30, ic: '🪙', t: n => T(`לאסוף ${n} מטבעות בריצה אחת`, `Collect ${n} coins in one run`), r: 50 },
  { k: 'coins', n: 80, ic: '🪙', t: n => T(`לאסוף ${n} מטבעות בריצה אחת`, `Collect ${n} coins in one run`), r: 120 },
  { k: 'rings', n: 2, ic: '🔥', t: n => T(`לטוס דרך ${n} טבעות טורבו`, `Fly through ${n} turbo rings`), r: 70 },
  { k: 'rings', n: 5, ic: '🔥', t: n => T(`לטוס דרך ${n} טבעות טורבו`, `Fly through ${n} turbo rings`), r: 150 },
  { k: 'stars', n: 5, ic: '⭐', t: n => T(`לאסוף ${n} כוכבים בריצה אחת`, `Collect ${n} stars in one run`), r: 80 },
  { k: 'gems', n: 1, ic: '💎', t: () => T('למצוא יהלום', 'Find a diamond'), r: 90 },
  { k: 'dist', n: 800, ic: '✈️', t: n => T(`לטוס ${n} מטר`, `Fly ${n} meters`), r: 80 },
  { k: 'dist', n: 2000, ic: '✈️', t: n => T(`לטוס ${n} מטר`, `Fly ${n} meters`), r: 200 },
];
function newMission(not) { const pool = MPOOL.map((m, i) => i).filter(i => !(not || []).includes(i)); return pool[Math.floor(Math.random() * pool.length)]; }
if (!Array.isArray(S.mis) || S.mis.length !== 3 || S.mis.some(i => !MPOOL[i])) { const a = newMission(); const b = newMission([a]); S.mis = [a, b, newMission([a, b])]; S.save(); }
const misTxt = i => { const m = MPOOL[i]; return m.t(m.n); };
function misVal(m) { return m.k === 'gates' ? G.gates : m.k === 'coins' ? G.coins : m.k === 'rings' ? G.rings : m.k === 'stars' ? G.stars : m.k === 'gems' ? G.gems : Math.floor(G.dist); }
const misDone = new Set();
function checkMissions() { S.mis.forEach((mi, j) => { if (misDone.has(j)) return; const m = MPOOL[mi]; if (misVal(m) >= m.n) { misDone.add(j); S.coins += m.r; G.bonus = (G.bonus || 0) + m.r; A.tone(880, .12, 'triangle', .09); A.tone(1320, .2, 'triangle', .09, .12); toast('✅ ' + misTxt(mi) + '  +' + m.r + ' 🪙', 2600); hudMis(); } }); }
function hudMis() { $('mis').innerHTML = S.mis.map((mi, j) => { const m = MPOOL[mi]; return `<span class="${misDone.has(j) ? 'done' : ''}">${m.ic} ${Math.min(misVal(m), m.n)}/${m.n}</span>`; }).join(''); }

/* ---------------- input: hold = climb, slide = steer ---------------- */
let ptr = null;
const stage = $('stage');
stage.addEventListener('pointerdown', e => { if (G.st !== 'play') return; A.ac(); ptr = { id: e.pointerId, x0: e.clientX, tx0: G.tx }; G.hold = true; $('hint').hidden = true; });
addEventListener('pointermove', e => { if (!ptr || e.pointerId !== ptr.id) return; if (Math.abs(e.clientX - (ptr.lx ?? ptr.x0)) > 1.5) G.steerT = .2; ptr.lx = e.clientX; G.tx = clamp(ptr.tx0 + (e.clientX - ptr.x0) / innerWidth * 2.2 * XMAX, -XMAX, XMAX); });
const up = e => { if (ptr && e.pointerId === ptr.id) { ptr = null; G.hold = false; } };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
const KEY = {}; addEventListener('keydown', e => { KEY[e.code] = 1; if (e.code === 'Space' || e.code === 'ArrowUp') G.hold = true; }); addEventListener('keyup', e => { KEY[e.code] = 0; if (e.code === 'Space' || e.code === 'ArrowUp') G.hold = false; });

/* ---------------- run lifecycle ---------------- */
function clearWorld() { for (const c of chunks) scene.remove(c.g); chunks.length = 0; for (const o of obs) scene.remove(o.g); obs.length = 0; for (const it of items) scene.remove(it.m); items.length = 0; FX.list.length = 0; }
function resetRun() { clearWorld(); Object.assign(G, { dist: 0, speed: 26, coins: 0, stars: 0, gems: 0, gates: 0, rings: 0, vy: 0, tx: 0, turbo: 0, hold: false, dead: 0, bonus: 0, nearT: 0 }); misDone.clear();
  plane.position.set(0, 6, 0); plane.rotation.set(0, 0, 0); plane.visible = true; shield.visible = false; nextZ = 30; spawnZ = -40; nextObs = -70; nextRing = -260; spawnAhead(-160); }
function start() { A.ac(); resetRun(); G.st = 'count'; $('title').hidden = true; $('over').hidden = true; $('hud').hidden = $('score').hidden = $('mis').hidden = false; hudMis(); hud(); camSnap();
  let n = 3; $('cd').hidden = false; $('cd').textContent = n; A.tone(660, .1, 'triangle', .08); const iv = setInterval(() => { n--; if (n > 0) { $('cd').textContent = n; A.tone(660, .1, 'triangle', .08); } else { clearInterval(iv); $('cd').hidden = true; G.st = 'play'; A.tone(990, .18, 'triangle', .09); A.loopOn('wind', 'bandpass', 700, .6, .04, .3); startMusic();
    if (S.tut < 3) { $('hint').hidden = false; $('hint').textContent = T('👆 החזיקו כדי לעלות · עזבו כדי לרדת · החליקו לצדדים – המטוס נשאר בגובה', '👆 Hold to climb · release to glide down · slide sideways to steer at the same height'); S.tut++; S.save(); } } }, 650); }
function startMusic() { A.startMusic({ chords: [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]], bpm: 128, lead: true, kick: true, vol: .7 }); }
function crash() { if (G.st !== 'play') return; G.st = 'dead'; $('hint').hidden = true; G.dead = 0; A.loopOff('wind'); A.stopMusic(); A.noise(.5, 'lowpass', 1800, 1, .3, 0, 300); A.tone(220, .4, 'sawtooth', .07, 0, 80); FX.burst(plane.position, 40, [[1, 1, 1], [.9, .9, .85], [.5, .7, 1]], 6, .22, 1.4, 6); E.grade.uniforms.uFlash.value = .4; navigator.vibrate && navigator.vibrate(120);
  const d = Math.floor(G.dist); const rec = d > S.best; if (rec) S.best = d; S.coins += G.coins + G.stars * 5 + G.gems * 25; S.runs++;
  // completed missions get replaced
  const keep = S.mis.slice(); misDone.forEach(j => { keep[j] = newMission(S.mis); }); S.mis = keep; S.save();
  setTimeout(() => { $('oT').textContent = rec ? T('🏆 שיא חדש!', '🏆 New record!') : T('💥 התרסקת!', '💥 Crashed!'); $('oDist').textContent = d + 'm'; $('oCoins').textContent = '+' + (G.coins + G.stars * 5 + G.gems * 25 + (G.bonus || 0));
    $('oNew').textContent = misDone.size ? T('✅ משימות שהושלמו: ', '✅ Missions done: ') + misDone.size : ''; $('over').hidden = false; $('mis').hidden = true; }, 1300); }
function showTitle() { G.st = 'title'; A.loopOff('wind'); A.stopMusic(); $('title').hidden = false; $('hud').hidden = $('score').hidden = $('mis').hidden = $('turbo').hidden = $('hint').hidden = true; $('over').hidden = true;
  $('vBest').textContent = S.best + 'm'; $('vCoins').textContent = S.coins; $('mList').innerHTML = S.mis.map(mi => { const m = MPOOL[mi]; return `<div><i>${m.ic}</i>${m.t(m.n)}<em>+${m.r} 🪙</em></div>`; }).join('');
  if (!chunks.length) { resetRun(); } plane.position.set(0, 6, 0); }

/* ---------------- per-frame ---------------- */
const tmpV = V3(); let tPrev = performance.now(), T0 = 0;
function hud() { $('dist').textContent = Math.floor(G.dist) + 'm'; $('cTxt').textContent = '🪙 ' + G.coins; $('sTxt').textContent = '⭐ ' + G.stars; $('dTxt').textContent = '💎 ' + G.gems; }
function popTxt(p, txt) { tmpV.copy(p).project(camera); if (tmpV.z > 1) return; const el = document.createElement('div'); el.className = 'pop'; el.textContent = txt; el.style.left = ((tmpV.x * .5 + .5) * innerWidth) + 'px'; el.style.top = ((-tmpV.y * .5 + .5) * innerHeight) + 'px'; document.body.appendChild(el); setTimeout(() => el.remove(), 900); }
function camSnap() { camera.position.set(plane.position.x * .65, plane.position.y + 2.1, plane.position.z + 6.4); camera.lookAt(plane.position.x * .8, plane.position.y + .4, plane.position.z - 8); }
function hitAABB(p, r, b) { const x = clamp(p.x, b.x0, b.x1), y = clamp(p.y, b.y0, b.y1), z = clamp(p.z, b.z0, b.z1); const dx = p.x - x, dy = p.y - y, dz = p.z - z; return dx * dx + dy * dy + dz * dz < r * r; }
function step(dt, t) {
  const p = plane.position;
  if (G.st === 'play') {
    G.speed = Math.min(58, 26 + G.dist * .012) * (G.turbo > 0 ? 1.5 : 1);
    const dz = G.speed * dt; p.z -= dz; G.dist += dz;
    // vertical: hold → climb, release → gentle glide down
    const kx = (KEY.ArrowLeft ? -1 : 0) + (KEY.ArrowRight ? 1 : 0); if (kx) G.tx = clamp(G.tx + kx * dt * 12, -XMAX, XMAX);
    // sliding sideways = level flight (the finger is down, but it's steering, not climbing)
    G.steerT = Math.max(0, (G.steerT || 0) - dt); const steering = G.hold && G.steerT > 0;
    G.vy = steering ? lerp(G.vy, 0, Math.min(1, dt * 6)) : G.hold ? lerp(G.vy, 8.5, Math.min(1, dt * 5)) : lerp(G.vy, -6.2, Math.min(1, dt * 2.1));
    p.y = clamp(p.y + G.vy * dt, YMIN, YMAX); if (p.y <= YMIN + .01 && G.vy < 0) G.vy *= .3; if (p.y >= YMAX - .01 && G.vy > 0) G.vy = 0;
    const vx = (G.tx - p.x) * Math.min(1, dt * 9); p.x += vx;
    plane.rotation.z = lerp(plane.rotation.z, -vx / Math.max(dt, .001) * .045, Math.min(1, dt * 8)); plane.rotation.x = lerp(plane.rotation.x, G.vy * .045, Math.min(1, dt * 6));
    plane.rotation.y = lerp(plane.rotation.y, -vx / Math.max(dt, .001) * .02, Math.min(1, dt * 6));
    // trail
    const sk = plane.userData.sk; if (Math.random() < .9) { const tc = sk.trail[Math.floor(Math.random() * sk.trail.length)]; for (const s of [-1, 1]) { tmpV.set(s * .95, .1, .6).applyQuaternion(plane.quaternion).add(p); FX.emit(tmpV, V3(rnd(-.2, .2), rnd(-.1, .2), rnd(2, 4)), tc, sk.trail.length > 1 ? .16 : .1, .5, 0, .7); } }
    if (G.turbo > 0) { G.turbo -= dt; $('turboI').style.width = clamp(G.turbo / 4, 0, 1) * 100 + '%'; if (G.turbo <= 0) { $('turbo').hidden = true; shield.visible = false; A.loopOff('turbo'); } shield.material.opacity = .16 + .08 * Math.sin(t * 12); }
    // collectibles
    for (const it of items) { if (it.got) continue; const m = it.m; const dzz = m.position.z - p.z; if (dzz < -3 || dzz > 3) continue;
      const mag = G.turbo > 0 && it.kind !== 'ring' ? 3.2 : 1.35; const d2 = m.position.distanceToSquared(p);
      if (it.kind === 'ring') { if (Math.abs(dzz) < 1.2 && Math.hypot(m.position.x - p.x, m.position.y - p.y) < 2.4) { it.got = true; G.rings++; G.turbo = 4; $('turbo').hidden = false; shield.visible = true; A.noise(.5, 'bandpass', 900, 1, .14, 0, 3000); A.tone(523, .1, 'triangle', .08); A.tone(784, .2, 'triangle', .08, .1); A.loopOn('turbo', 'bandpass', 1400, 2, .03, 6); popTxt(m.position, 'TURBO!'); m.material = m.material.clone(); it.fade = 1; } continue; }
      if (d2 < mag * mag) { it.got = true; m.visible = false; if (it.kind === 'coin') { G.coins++; A.tone(1320 + (G.coins % 5) * 80, .07, 'square', .045); FX.burst(m.position, 6, [[2.4, 2, .4]], 2, .1, .4, 0); }
        else if (it.kind === 'star') { G.stars++; A.tone(988, .1, 'triangle', .08); A.tone(1480, .2, 'triangle', .08, .08); FX.burst(m.position, 16, [[2.4, 1.8, .3], [2.6, 2.4, 1]], 3, .14, .6, 0); popTxt(m.position, '⭐ +5'); }
        else { G.gems++; [0, 4, 7, 12].forEach((k, j) => A.tone(1046 * Math.pow(2, k / 12), .14, 'triangle', .08, j * .06)); FX.burst(m.position, 26, [[.6, 2.4, 2.6], [2, 2.6, 2.8]], 4, .16, .8, 0); popTxt(m.position, '💎 +25'); }
        hud(); } }
    // obstacles
    const R = .5; for (const o of obs) { const dzz = o.z - p.z; if (dzz > 4 || dzz < -30) continue;
      if (o.hook) { const a = Math.sin(t * o.sp + o.ph) * .55; o.hook.rotation.z = a; const hx = Math.sin(a) * 9.6, hy = 18.1 - Math.cos(a) * 9.6; if (Math.hypot(p.x - hx, p.y - hy, p.z - o.z) < 1.35 && G.turbo <= 0) { crash(); return; } }
      if (o.bird) { o.bird.position.x += o.vx * dt; if (Math.abs(o.bird.position.x) > XMAX) o.vx *= -1; o.bird.rotation.y = o.vx > 0 ? Math.PI / 2 : -Math.PI / 2; o.wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(t * 14 + o.ph) * .7); if (o.bird.position.distanceTo(p) < 1.1 && G.turbo <= 0) { crash(); return; } }
      if (Math.abs(dzz) < 3) for (const b of o.L) if (hitAABB(p, R, b)) { if (G.turbo > 0) { G.turbo = 0; $('turbo').hidden = true; shield.visible = false; A.loopOff('turbo'); A.noise(.3, 'highpass', 2000, 1, .12); E.grade.uniforms.uFlash.value = .25; p.z -= 3; } else { crash(); return; } }
      if (o.gate && !o.passed && dzz > 1.6) { o.passed = true; G.gates++; A.tone(660, .05, 'sine', .04); } }
    if (Math.floor(G.dist / 10) !== Math.floor((G.dist - G.speed * dt) / 10)) hud();
    checkMissions(); if (Math.random() < .1) hudMis();
    spawnAhead(p.z - 190); cleanup(p.z + 12);
    
  } else if (G.st === 'dead') { G.dead += dt; plane.rotation.x += dt * 5; plane.rotation.z += dt * 7; p.y = Math.max(.6, p.y - dt * (4 + G.dead * 8)); plane.scale.setScalar(Math.max(.35, 1 - G.dead * .4)); }
  else { // title / countdown: idle bobbing
    p.y = 6 + Math.sin(t * 1.4) * .4; plane.rotation.z = Math.sin(t * .9) * .12; plane.rotation.x = Math.sin(t * 1.4) * .05; plane.scale.setScalar(1);
    if (G.st === 'title') { p.z -= dt * 10; spawnAhead(p.z - 190); cleanup(p.z + 12); } }
  // items spin
  for (const it of items) { if (it.kind === 'coin') it.m.rotation.y = t * 3 + it.ph; else if (it.kind === 'star') { it.m.rotation.y = t * 2 + it.ph; it.m.position.y += Math.sin(t * 2 + it.ph) * .006; } else if (it.kind === 'gem') { it.m.rotation.y = t * 1.6; it.m.rotation.x = Math.sin(t + it.ph) * .3; } else if (it.kind === 'ring') { it.m.rotation.z = t * .8; if (it.fade) { it.fade -= dt * 2; it.m.scale.setScalar(1 + (1 - Math.max(0, it.fade)) * .8); it.m.material.transparent = true; it.m.material.opacity = Math.max(0, it.fade); if (it.fade <= 0) it.m.visible = false; } } }
  for (const c of deco) { if (c.position.z > p.z + 30) c.position.z -= 230; }
  // camera behind the plane
  const cx = p.x * .65, cy = p.y + 2.1 + (G.st === 'dead' ? G.dead * 1.5 : 0), cz = p.z + 6.4 + (G.turbo > 0 ? 1.2 : 0);
  camera.position.x = lerp(camera.position.x, cx, Math.min(1, dt * 6)); camera.position.y = lerp(camera.position.y, cy, Math.min(1, dt * 5)); camera.position.z = cz;
  camera.lookAt(p.x * .8, p.y + .4, p.z - 8); camera.fov = lerp(camera.fov, 68 + (G.turbo > 0 ? 10 : 0) + (G.speed - 26) * .15, Math.min(1, dt * 3)); camera.updateProjectionMatrix();
  sun.position.set(p.x - 18, 30, p.z + 14); sun.target.position.set(p.x, 0, p.z - 10); sun.target.updateMatrixWorld();
  MWATER.map.offset.y -= dt * .05;
  E.grade.uniforms.uFlash.value = Math.max(0, E.grade.uniforms.uFlash.value - dt * 1.5);
}
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(1 / 25, (now - tPrev) / 1000); tPrev = now; T0 += dt; if (G.st !== 'paused') step(dt, T0); FX.update(dt); A.tick(); E.render(); }

/* ---------------- hangar ---------------- */
const THUMBS = {};
function makeThumbs() { const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(172, 120); r.outputColorSpace = THREE.SRGBColorSpace; const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#b0a090', 1.6)); const dl = new THREE.DirectionalLight('#ffffff', 1.6); dl.position.set(2, 4, 3); sc.add(dl); const cam = new THREE.PerspectiveCamera(35, 172 / 120, .1, 20); cam.position.set(1.75, 1.15, 1.45); cam.lookAt(0, -.05, -.4);
  for (const sk of SKINS) { const pl = makePlane(sk); pl.rotation.y = -.5; sc.add(pl); r.render(sc, cam); THUMBS[sk.id] = r.domElement.toDataURL(); sc.remove(pl); } r.dispose(); }
function renderHangar() { $('hP').textContent = '🪙 ' + S.coins; $('hGrid').innerHTML = SKINS.map(sk => { const own = S.owned.includes(sk.id); return `<button class="sk${own ? '' : ' lock'}" data-sk="${sk.id}" aria-pressed="${S.skin === sk.id}"><img src="${THUMBS[sk.id] || ''}" alt=""><b>${sk.n}</b><small>${own ? (S.skin === sk.id ? T('✓ נבחר', '✓ Selected') : T('בחירה', 'Select')) : '🪙 ' + sk.cost}</small></button>`; }).join(''); }
$('hGrid').onclick = e => { const b = e.target.closest('[data-sk]'); if (!b) return; A.ac(); const sk = SKINS.find(s => s.id === b.dataset.sk); if (S.owned.includes(sk.id)) { S.skin = sk.id; setSkin(sk.id); A.tone(880, .08, 'triangle', .06); }
  else if (S.coins >= sk.cost) { S.coins -= sk.cost; S.owned.push(sk.id); S.skin = sk.id; setSkin(sk.id); [0, 4, 7, 12].forEach((k, j) => A.tone(660 * Math.pow(2, k / 12), .14, 'triangle', .08, j * .07)); toast('🎉 ' + sk.n + '!'); }
  else { A.tone(200, .15, 'square', .05); toast(T('צריך עוד ', 'You need ') + (sk.cost - S.coins) + ' 🪙'); } S.save(); renderHangar(); $('vCoins').textContent = S.coins; };

/* ---------------- UI wiring ---------------- */
$('tSub').textContent = T('מטוס נייר טס בין בתי העיר – כמה רחוק תגיעו?', 'A paper plane racing through a toy town – how far can you fly?');
$('lBest').textContent = T('שיא', 'Best'); $('lCoins').textContent = T('מטבעות', 'Coins'); $('playBtn').textContent = T('▶ טסים!', '▶ Fly!'); $('hangarBtn').textContent = T('✈️ האנגר', '✈️ Hangar');
$('oL1').textContent = T('מרחק', 'Distance'); $('oL2').textContent = T('מטבעות', 'Coins'); $('oMenu').textContent = T('תפריט', 'Menu'); $('oAgain').textContent = T('↻ שוב', '↻ Again');
$('hT').textContent = T('✈️ האנגר – אוסף המטוסים', '✈️ Hangar – plane collection'); $('hClose').textContent = T('סגירה', 'Close'); $('pT').textContent = T('הפסקה', 'Paused'); $('pMenu').textContent = T('תפריט', 'Menu'); $('pGo').textContent = T('ממשיכים ▶', 'Resume ▶');
$('playBtn').onclick = start; $('oAgain').onclick = start; $('oMenu').onclick = showTitle;
$('hangarBtn').onclick = () => { A.ac(); renderHangar(); $('hangarSheet').hidden = false; }; $('hClose').onclick = () => $('hangarSheet').hidden = true;
$('pauseBtn').innerHTML = ICO.pause('#1c3a6a'); $('pauseBtn').onclick = () => { if (G.st !== 'play') return; G.st = 'paused'; G.hold = false; ptr = null; A.loopOff('wind'); $('pauseSheet').hidden = false; };
$('pGo').onclick = () => { $('pauseSheet').hidden = true; G.st = 'play'; A.loopOn('wind', 'bandpass', 700, .6, .04, .3); }; $('pMenu').onclick = () => { $('pauseSheet').hidden = true; showTitle(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && G.st === 'play') $('pauseBtn').onclick(); });
$('homeT').innerHTML = ICO.home('#1c3a6a'); soundButton('sndBtn', S, A, '#1c3a6a'); qualityButton('qBtn', S); hubButtons(['homeT'], A);
E.resize(); resetRun(); camSnap(); showTitle(); makeThumbs(); requestAnimationFrame(frame); $('loading').hidden = true;
window.__sky = { G, S, start, crash, get plane() { return plane; }, setSkin, obs, items };
