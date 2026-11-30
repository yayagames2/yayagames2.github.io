import { THREE, $, V3, C, clamp, lerp, rnd, rng, T, store, engine, studioEnv, cnv, ctex, particles, CONFETTI, audio, toast, ICO, hubButtons, soundButton, qualityButton } from '../lib/kit.js';

const S = store('helix-save', { level: 1, best: 0, bestLv: 1, coins: 0, skin: 0, owned: [0], tut: 0 });
const E = engine(S, { fov: 46, far: 300, bloom: [.16, .4, .9], exposure: .92, vignette: .3, sat: 1.2 });
const { scene, camera, renderer } = E; studioEnv(E, '#ffffff', '#8a7ab8', .38);
const A = audio(S); const FX = particles(E, 1600); const GLOW = particles(E, 400, true);
const TAU = Math.PI * 2, NS = 12, W = TAU / NS, GAP = 3.4, R0 = .52, R1 = 2.15, TH = .36, BR = .34, BRAD = 1.33, GRAV = 30, BOUNCE = 9.8;

/* ================= THEMES ================= */
const THEMES = [
  { n: 'candy', w: T('ארץ הממתקים', 'Candy Land'), e: '🍭', top: '#ffb0e0', bot: '#6a4ae8', plat: ['#14b8b0', '#1a9ad0'], pole: '#ffe8f6', danger: '#ff1a3a' },
  { n: 'ocean', w: T('מעמקי הים', 'Deep Ocean'), e: '🐠', top: '#6ad8ff', bot: '#123a9a', plat: ['#ffb414', '#ff8a1a'], pole: '#eaf6ff', danger: '#e8103a' },
  { n: 'sunset', w: T('שמי השקיעה', 'Sunset Sky'), e: '🌅', top: '#ffb25a', bot: '#b82a6a', plat: ['#3a2a8a', '#5a32b8'], pole: '#fff0d8', danger: '#ff1a1a' },
  { n: 'neon', w: T('עיר הניאון', 'Neon City'), e: '🌃', top: '#2a0a5a', bot: '#05051a', plat: ['#10d8b8', '#e02ac0'], pole: '#b8b8ff', danger: '#ff2a2a' },
  { n: 'jungle', w: T('הג׳ונגל', 'The Jungle'), e: '🌴', top: '#c8ff9a', bot: '#148a5a', plat: ['#ff6a14', '#ffb414'], pole: '#ffffff', danger: '#c8102a' },
];
const theme = lv => THEMES[Math.floor((lv - 1) / 3) % THEMES.length];
const isBoss = lv => lv % 3 === 0, worldNo = lv => Math.floor((lv - 1) / 3) + 1;

/* ================= SKINS ================= */
const SKINS = [
  { n: T('בועי', 'Bubbles'), p: 0, acc: 'cat', c: '#ff5ab0', face: 1, tr: [3, .7, 1.8] },
  { n: T('שמשי', 'Sunny'), p: 150, acc: 'sprout', c: '#ffd23a', face: 1, tr: [3, 2.4, .4] },
  { n: T('ליים', 'Limey'), p: 250, acc: 'antenna', c: '#7aff4a', face: 2, tr: [1, 3, .6] },
  { n: T('פנדה', 'Panda'), p: 400, acc: 'bear', c: '#ffffff', face: 3, tr: [2.6, 2.6, 2.6] },
  { n: T('כדורסל', 'Hoops'), p: 550, acc: 'band', c: '#ff8a2a', pat: 'ball', tr: [3, 1.4, .3] },
  { n: T('אבטיח', 'Melon'), p: 700, acc: 'leaf', c: '#2ac84a', pat: 'melon', tr: [3, .6, .8] },
  { n: T('כוכב לכת', 'Planet'), p: 950, acc: 'antenna', c: '#9a6aff', pat: 'planet', ring: 1, tr: [1.6, 1, 3] },
  { n: T('דיסקו', 'Disco'), p: 1250, acc: 'shades', c: '#d8d8e8', pat: 'disco', metal: 1, tr: [2.4, 2.4, 3] },
  { n: T('אש', 'Blaze'), p: 1600, acc: 'horns', c: '#ff5a1a', pat: 'fire', glow: 1, tr: [3, 1.2, .2] },
  { n: T('גלקסיה', 'Galaxy'), p: 2000, acc: 'crown', c: '#1a1a5a', pat: 'galaxy', glow: 1, tr: [1.2, 1.6, 3] },
];
function skinCanvas(k, sz = 256) { const s = SKINS[k], c = cnv(sz * 2, sz), x = c.getContext('2d'), w = sz * 2, h = sz; x.fillStyle = s.c; x.fillRect(0, 0, w, h);
  if (s.pat === 'ball') { x.strokeStyle = '#3a1a00'; x.lineWidth = sz * .035; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); for (const cx of [w * .25, w * .75]) { x.moveTo(cx, 0); x.lineTo(cx, h); } x.stroke(); x.beginPath(); x.ellipse(w / 2, h / 2, w * .18, h * .5, 0, 0, TAU); x.stroke(); }
  if (s.pat === 'melon') { for (let i = 0; i < 14; i++) { x.fillStyle = '#0a6a2a'; x.beginPath(); const cx = i / 14 * w; x.moveTo(cx, 0); for (let y = 0; y <= h; y += 8) x.lineTo(cx + Math.sin(y * .08 + i) * 8 + 10, y); for (let y = h; y >= 0; y -= 8) x.lineTo(cx + Math.sin(y * .08 + i) * 8 - 2, y); x.fill(); } }
  if (s.pat === 'planet') { for (let i = 0; i < 9; i++) { x.fillStyle = ['#ff8ad8', '#6a3ad8', '#b88aff', '#ffd2f0'][i % 4]; x.fillRect(0, h * (.1 + i * .09), w, h * .05 + Math.sin(i) * 4); } }
  if (s.pat === 'disco') { const n = 24; for (let j = 0; j < n / 2; j++) for (let i = 0; i < n; i++) { const v = 140 + Math.random() * 115 | 0; x.fillStyle = `rgb(${v},${v},${v + 10})`; x.fillRect(i * w / n + 1, j * h / (n / 2) + 1, w / n - 2, h / (n / 2) - 2); } }
  if (s.pat === 'fire') { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe24a'); g.addColorStop(.5, '#ff6a1a'); g.addColorStop(1, '#c81a0a'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,240,120,${Math.random() * .5})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, Math.random() * 18 + 4, 0, TAU); x.fill(); } }
  if (s.pat === 'galaxy') { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1a0a4a'); g.addColorStop(.5, '#3a1a8a'); g.addColorStop(1, '#0a1a5a'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '255,120,220' : '120,200,255'},.25)`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, Math.random() * 40 + 10, 0, TAU); x.fill(); } for (let i = 0; i < 160; i++) { x.fillStyle = '#fff'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }
  // face on the front (u≈.75 faces +z after our rotation)
  const fx = w * .75, fy = h * .5;
  if (s.face === 3) { x.fillStyle = '#1a1a22'; for (const d of [-1, 1]) { x.beginPath(); x.ellipse(fx + d * sz * .09, fy - sz * .02, sz * .06, sz * .085, d * .5, 0, TAU); x.fill(); x.beginPath(); x.arc(fx + d * sz * .17, fy - sz * .3, sz * .07, 0, TAU); x.fill(); } }
  if (s.face && s.face2d) { for (const d of [-1, 1]) { x.fillStyle = s.face === 3 ? '#fff' : '#1a1a2a'; x.beginPath(); x.arc(fx + d * sz * .085, fy - sz * .03, sz * .04, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(fx + d * sz * .085 + sz * .012, fy - sz * .045, sz * .014, 0, TAU); x.fill(); }
    x.strokeStyle = '#1a1a2a'; x.lineWidth = sz * .022; x.lineCap = 'round'; x.beginPath(); x.arc(fx, fy + sz * .03, sz * .07, .25, Math.PI - .25); x.stroke();
    x.fillStyle = 'rgba(255,90,120,.45)'; for (const d of [-1, 1]) { x.beginPath(); x.ellipse(fx + d * sz * .16, fy + sz * .05, sz * .045, sz * .028, 0, 0, TAU); x.fill(); } }
  return c; }

/* ================= WORLD ================= */
const skyU = { a: { value: C('#ff9ad8') }, b: { value: C('#7a5aff') }, t: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 a; uniform vec3 b; uniform float t; varying vec3 vP; void main(){ vec3 n = normalize(vP); float h = n.y*.5+.5; float w = sin(n.x*6.+t*.3)*sin(n.z*5.-t*.2)*.04; vec3 c = mix(b, a, smoothstep(.15,.85,h+w)); gl_FragColor = vec4(c,1.); }' }));
scene.add(sky);
scene.add(new THREE.HemisphereLight('#ffffff', '#5a4a98', .55)); const sun = new THREE.DirectionalLight('#ffffff', 2.4); sun.position.set(4, 10, 8); sun.castShadow = renderer.shadowMap.enabled; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 6, bottom: -6, near: 1, far: 40 }); sun.shadow.bias = -.0008; scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight('#ffd8ff', 1.1); rim.position.set(-6, 3, -6); scene.add(rim);
// floating bokeh orbs
const orbs = new THREE.Group(); scene.add(orbs); const orbT = (() => { const c = cnv(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
for (let i = 0; i < 46; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: orbT, transparent: true, depthWrite: false, opacity: rnd(.15, .45), blending: THREE.AdditiveBlending })); const a = rnd(0, TAU), r = rnd(9, 26); s.position.set(Math.sin(a) * r, rnd(-30, 8), -Math.abs(Math.cos(a) * r) - 4); s.scale.setScalar(rnd(.6, 2.6)); s.userData.sp = rnd(.2, .7); orbs.add(s); }

// slice geometry (annular sector, extruded, bevelled)
const sliceGeo = (() => { const s = new THREE.Shape(), a0 = .012, a1 = W - .012, P = (r, a) => [r * Math.sin(a), -r * Math.cos(a)];
  s.moveTo(...P(R0, a0)); for (let i = 0; i <= 10; i++) s.lineTo(...P(R1, a0 + (a1 - a0) * i / 10)); for (let i = 10; i >= 0; i--) s.lineTo(...P(R0, a0 + (a1 - a0) * i / 10)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: TH - .1, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 3, curveSegments: 4 }); g.rotateX(-Math.PI / 2); g.translate(0, -(TH - .1) - .05, 0); g.computeVertexNormals(); return g; })();
const splatT = (() => { const c = cnv(128, 128), x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 34, 0, TAU); x.fill(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + Math.random() * .3, r = 36 + Math.random() * 20; x.beginPath(); x.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 5 + Math.random() * 7, 0, TAU); x.fill(); } return new THREE.CanvasTexture(c); })();
const splatG = new THREE.PlaneGeometry(.75, .75).rotateX(-Math.PI / 2);
let platM, platM2, dangerM, goalM, poleM;
function mkMats(th) {
  platM = new THREE.MeshPhysicalMaterial({ color: C(th.plat[0]), roughness: .28, clearcoat: 1, clearcoatRoughness: .1, metalness: .05 });
  platM2 = new THREE.MeshPhysicalMaterial({ color: C(th.plat[1]), roughness: .28, clearcoat: 1, clearcoatRoughness: .1, metalness: .05 });
  dangerM = new THREE.MeshPhysicalMaterial({ color: C(th.danger), emissive: C(th.danger), emissiveIntensity: .55, roughness: .3, clearcoat: 1 });
  goalM = new THREE.MeshPhysicalMaterial({ color: C('#ffffff'), emissive: C('#ffe27a'), emissiveIntensity: .35, roughness: .2, clearcoat: 1, metalness: .2 });
  const c = cnv(256, 256), x = c.getContext('2d'); x.fillStyle = th.pole; x.fillRect(0, 0, 256, 256); x.fillStyle = th.plat[0]; x.globalAlpha = .55;
  for (let i = -2; i < 4; i++) { x.beginPath(); x.moveTo(i * 128, 256); x.lineTo(i * 128 + 48, 256); x.lineTo(i * 128 + 48 + 256, 0); x.lineTo(i * 128 + 256, 0); x.fill(); } x.globalAlpha = 1;
  poleM = new THREE.MeshPhysicalMaterial({ map: ctex(c, 2, 10), roughness: .25, clearcoat: 1 }); }

/* ================= WORLD DECOR ================= */
const decor = new THREE.Group(); scene.add(decor);
function mkProp(n, r) { const g = new THREE.Group(); const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .45 }, o || {}));
  if (n === 'candy') { if (r() < .5) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 2.4, 8), M('#ffffff')); g.add(st); const c = cnv(128, 128), x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ff4a9a' : '#ffffff'; x.beginPath(); x.moveTo(64, 64); x.arc(64, 64, 64, i * TAU / 8, (i + 1) * TAU / 8); x.fill(); } const l = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .25, 28), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: .25 })); l.rotation.x = Math.PI / 2; l.position.y = 1.4; g.add(l); } else { const b = new THREE.Mesh(new THREE.SphereGeometry(.55, 16, 12), M(['#ffd23a', '#7ad8ff', '#a07aff', '#7aff9a'][Math.floor(r() * 4)], { roughness: .2 })); b.scale.x = 1.4; g.add(b); for (const d of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(.3, .5, 8), b.material); w.rotation.z = d * Math.PI / 2; w.position.x = d * .95; g.add(w); } } }
  else if (n === 'ocean') { if (r() < .55) { const b = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#bff0ff', transparent: true, opacity: .35, roughness: .05, clearcoat: 1 })); g.add(b); } else { const col = ['#ff8a2a', '#ffd23a', '#ff5a8a'][Math.floor(r() * 3)]; const f = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), M(col, { roughness: .3 })); f.scale.set(1.5, .9, .6); g.add(f); const t = new THREE.Mesh(new THREE.ConeGeometry(.42, .6, 4), f.material); t.rotation.z = Math.PI / 2; t.position.x = -.95; g.add(t); const e = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), M('#111')); e.position.set(.5, .12, .25); g.add(e); g.userData.swim = 1; } }
  else if (n === 'sunset') { if (r() < .6) { const m = M('#fff0f4', { roughness: .9 }); for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(.6 + r() * .4, 14, 10), m); c.position.set((k - 1.5) * .7, Math.sin(k) * .2, 0); g.add(c); } } else { const b = new THREE.Mesh(new THREE.SphereGeometry(.55, 16, 12), M(['#ff5a5a', '#ffd23a', '#5ab0ff'][Math.floor(r() * 3)], { roughness: .2 })); b.scale.y = 1.2; g.add(b); const st = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, 1.4, 4), M('#ffffff')); st.position.y = -1.3; g.add(st); } }
  else if (n === 'neon') { const col = ['#10d8b8', '#e02ac0', '#5a8aff'][Math.floor(r() * 3)]; const t = r() < .5 ? new THREE.Mesh(new THREE.TorusGeometry(.8, .06, 8, 32), new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(2) })) : new THREE.Mesh(new THREE.BoxGeometry(.9, .9, .9), new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(1.8), wireframe: true })); g.add(t); g.userData.spin = 1; }
  else { if (r() < .6) { const l = new THREE.Mesh(new THREE.SphereGeometry(.7, 12, 8), M(['#3ab83a', '#2a9a4a', '#7ad83a'][Math.floor(r() * 3)], { roughness: .6 })); l.scale.set(1.5, .2, .7); l.rotation.z = r() - .5; g.add(l); } else { for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), M(['#ff5a8a', '#ffd23a'][k % 2])); p.position.set(Math.sin(k / 5 * TAU) * .3, Math.cos(k / 5 * TAU) * .3, 0); g.add(p); } const c = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), M('#ff9a1a')); g.add(c); g.userData.spin = 1; } }
  return g; }
function buildDecor(th, depth, lv) { while (decor.children.length) decor.remove(decor.children[0]); const r = rng(lv * 131 + 7); const n = Math.min(70, 14 + Math.floor(depth / 3));
  for (let i = 0; i < n; i++) { const g = mkProp(th.n, r); const a = (r() - .5) * 2.6, rad = 7 + r() * 9; g.position.set(Math.sin(a) * rad, 4 - r() * (depth + 10), -Math.abs(Math.cos(a)) * rad - 2); g.rotation.y = r() * TAU; g.scale.setScalar(.7 + r() * .9); g.userData.ph = r() * TAU; g.userData.by = g.position.y; decor.add(g); } }

/* ================= LEVEL ================= */
const tower = new THREE.Group(); scene.add(tower); let plats = [], debris = [], splats = [], pole = null;
let level = S.level, rot = 0, rotV = 0, state = 'title', curTheme = theme(level);
function buildLevel(lv) {
  for (const p of plats) tower.remove(p.g); plats = []; for (const d of debris) scene.remove(d.m); debris = []; splats = []; if (pole) tower.remove(pole);
  curTheme = theme(lv); mkMats(curTheme); skyU.a.value.set(curTheme.top); skyU.b.value.set(curTheme.bot); scene.fog = new THREE.Fog(C(curTheme.bot), 22, 70);
  const r = rng(lv * 7919 + 13), n = Math.min(10 + lv * 2, 46), dangerN = Math.min(6, 1 + Math.floor(lv / 2)), moveP = lv >= 5 ? Math.min(.35, .08 + lv * .015) : 0;
  for (let k = 0; k < n; k++) { const g = new THREE.Group(); g.position.y = -k * GAP; tower.add(g); const types = new Array(NS).fill(0);
    const gs = k === 0 ? 3 + Math.floor(r() * 6) : Math.floor(r() * NS), gl = k === 0 ? 3 : r() < Math.max(.25, .7 - lv * .05) ? 3 : 2; for (let i = 0; i < gl; i++) types[(gs + i) % NS] = 1;
    if (k > 1) { const dn = Math.min(NS - gl - 2, Math.floor(r() * (dangerN + 1)) + (lv > 3 ? 1 : 0)); let tries = 0; for (let i = 0; i < dn && tries < 50; tries++) { const j = Math.floor(r() * NS); if (types[j] || types[(j + 1) % NS] === 1 && r() < .5) continue; types[j] = 2; i++; } }
    const slices = types.map((t, i) => { if (t === 1) return { t, m: null }; const m = new THREE.Mesh(sliceGeo, t === 2 ? dangerM : (k % 2 ? platM2 : platM)); m.rotation.y = i * W; m.castShadow = m.receiveShadow = true; g.add(m); return { t, m }; });
    const mv = k > 2 && r() < moveP ? (r() < .5 ? -1 : 1) * (.5 + r() * .7) : 0; plats.push({ g, y: -k * GAP, slices, rp: (k === 0 ? 0 : r() * TAU), mv, done: false }); g.rotation.y = plats[k].rp; }
  // the very first platform: put the gap away from the ball so the player learns to spin
  // goal ring
  const gy = -n * GAP, gg = new THREE.Group(); gg.position.y = gy; tower.add(gg); const gs2 = []; for (let i = 0; i < NS; i++) { const m = new THREE.Mesh(sliceGeo, goalM); m.rotation.y = i * W; m.receiveShadow = true; gg.add(m); gs2.push({ t: 3, m }); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R1 + .15, .12, 10, 48), new THREE.MeshBasicMaterial({ color: '#ffe24a' })); ring.rotation.x = Math.PI / 2; ring.position.y = -.05; gg.add(ring);
  plats.push({ g: gg, y: gy, slices: gs2, rp: 0, mv: 0, goal: true, ring });
  pole = new THREE.Mesh(new THREE.CylinderGeometry(R0 - .02, R0 - .02, n * GAP + 12, 24), poleM); pole.position.y = gy / 2 + 2; pole.castShadow = pole.receiveShadow = true; tower.add(pole);
  totalFloors = n; buildDecor(curTheme, n * GAP, lv); if (isBoss(lv)) makeBoss(lv, gy, gg, gs2, ring); else boss = null; }
let totalFloors = 0;
function makeBoss(lv, gy, gg, sl, ring) { ring.material.color.set('#ff3a3a'); const hp = 3 + Math.floor(lv / 6); const pal = THEMES[(worldNo(lv) - 1) % THEMES.length];
  // the boss is a grumpy giant blob hugging the pole just above the last floor; its ring has red spikes that spin
  const head = new THREE.Group(); head.position.y = gy + 1.35; tower.add(head); const bm = new THREE.MeshPhysicalMaterial({ color: C(pal.danger).lerp(C('#6a1aa8'), .45), roughness: .3, clearcoat: 1, emissive: C('#ff2a2a'), emissiveIntensity: 0 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(1.05, 32, 24), bm); b.scale.set(1, .82, .62); b.position.z = .2; head.add(b);
  for (const d of [-1, 1]) { const ew = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), WHT); ew.position.set(d * .3, .12, .84); ew.scale.z = .45; head.add(ew); const ep = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 8), BLK); ep.position.set(d * .27, .08, .93); head.add(ep); const br = new THREE.Mesh(new THREE.BoxGeometry(.34, .07, .06), BLK); br.position.set(d * .3, .38, .9); br.rotation.z = d * .38; head.add(br); const hn = new THREE.Mesh(new THREE.ConeGeometry(.14, .4, 10), new THREE.MeshStandardMaterial({ color: '#fff4d8', roughness: .4 })); hn.position.set(d * .62, .72, .1); hn.rotation.z = -d * .5; head.add(hn); }
  const mo = new THREE.Mesh(new THREE.TorusGeometry(.2, .05, 8, 16, Math.PI), BLK); mo.position.set(0, -.24, .86); head.add(mo); for (const d of [-1, 1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(.05, .1, 6), WHT); t.position.set(d * .1, -.19, .9); t.rotation.z = Math.PI; head.add(t); }
  for (const x of sl) x.t = 4; let k = 0; const nRed = Math.min(5, 2 + Math.floor(lv / 6)); while (k < nRed) { const j = Math.floor(Math.random() * NS); if (sl[j].t === 2 || j === 0 || j === 11) continue; sl[j].t = 2; sl[j].m.material = dangerM; k++; }
  boss = { head, bm, hp, max: hp, g: gg, sl, ring, hit: 0, spin: .7 + lv * .03 };
  const pl = plats[plats.length - 1]; pl.mv = boss.spin; pl.goal = false; pl.boss = true; }
function bossHit(p, smash) { const bs = boss; bs.hp -= smash ? 2 : 1; bs.hit = 1; shake = .45; flash = .5; A.tone(160, .3, 'square', .07, 0, 70); A.noise(.3, 'lowpass', 1200, 1, .2); A.voice('grr', .8 + Math.random() * .2);
  for (let i = 0; i < 40; i++) FX.emit(V3(rnd(-1, 1), bs.head.position.y, rnd(0, 1.2)), V3(rnd(-5, 5), rnd(2, 7), rnd(-2, 5)), [3, 1, .6], rnd(.08, .15), rnd(.5, 1), 12, 1, .97);
  bossHud(); combo('💥 ' + T('פגיעה!', 'HIT!') + (smash ? ' x2' : ''), true);
  // reshuffle the red spikes so every landing is a new puzzle
  for (const x of bs.sl) if (x.t === 2) { x.t = 4; x.m.material = goalM; } let k = 0, nRed = Math.min(6, 2 + Math.floor(level / 6) + (bs.max - bs.hp > 1 ? 1 : 0)); while (k < nRed) { const j = Math.floor(Math.random() * NS); if (bs.sl[j].t === 2) continue; bs.sl[j].t = 2; bs.sl[j].m.material = dangerM; k++; }
  p.mv = (p.mv > 0 ? -1 : 1) * (bs.spin + (bs.max - bs.hp) * .15);
  if (bs.hp <= 0) { const wp = new THREE.Vector3(); bs.head.getWorldPosition(wp); for (let i = 0; i < 160; i++) { const a = rnd(0, TAU); FX.emit(wp.clone().add(V3(rnd(-.5, .5), rnd(-.5, .5), .5)), V3(Math.sin(a) * rnd(2, 9), rnd(2, 10), Math.cos(a) * rnd(2, 7)), i % 2 ? [3, 2.2, .5] : CONFETTI[i % 5], rnd(.1, .2), rnd(1, 2), 10, 1, .98); } tower.remove(bs.head); explodePlat(p, true); p.done = true; shake = 1; flash = 1; A.voice('wow', 1.2); boss = null; $('bossBar').hidden = true; S.coins += 50; runCoins += 50; combo('🏆 ' + T('הבוס הובס! +50🪙', 'Boss defeated! +50🪙'), true); state = 'win'; setTimeout(() => win(true), 700); } }
function bossHud() { if (!boss) { $('bossBar').hidden = true; return; } $('bossBar').hidden = false; $('bossI').style.width = Math.max(0, boss.hp / boss.max * 100) + '%'; $('bossN').textContent = '👹 ' + T('בוס', 'Boss') + ' · ' + curTheme.w; }

/* ================= BALL ================= */
const ballG = new THREE.Group(); scene.add(ballG); let ballM = null, ringM = null, charG = null, eyes = [], feet = [];
const BLK = new THREE.MeshPhysicalMaterial({ color: '#15121c', roughness: .15, clearcoat: 1 }), WHT = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .2, clearcoat: .6 });
function buildChar(s) { const g = new THREE.Group(); eyes = []; feet = []; const body = new THREE.MeshPhysicalMaterial({ color: C(s.c), roughness: .3, clearcoat: 1 });
  for (const d of [-1, 1]) { const e = new THREE.Group(); e.position.set(d * .12, .06, BR * .86); const w = new THREE.Mesh(new THREE.SphereGeometry(.085, 16, 12), WHT); w.scale.set(1, 1.15, .55); e.add(w); const p = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 10), BLK); p.position.set(0, -.008, .04); e.add(p); const h = new THREE.Mesh(new THREE.SphereGeometry(.016, 8, 6), WHT); h.position.set(.018, .02, .07); e.add(h); g.add(e); eyes.push(e);
    const ch = new THREE.Mesh(new THREE.CircleGeometry(.04, 12), new THREE.MeshBasicMaterial({ color: '#ff5a8a', transparent: true, opacity: .5, depthWrite: false })); ch.position.set(d * .2, -.06, BR * .93); ch.rotation.y = d * .5; g.add(ch);
    const f = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), body); f.scale.set(1, .55, 1.4); f.position.set(d * .13, -BR * .92, .06); g.add(f); feet.push(f); }
  const m = new THREE.Mesh(new THREE.TorusGeometry(.05, .014, 6, 14, Math.PI), BLK); m.rotation.z = Math.PI; m.position.set(0, -.07, BR * .95); g.add(m);
  const a = s.acc, top = BR * .9;
  if (a === 'cat' || a === 'bear') for (const d of [-1, 1]) { const ear = a === 'cat' ? new THREE.Mesh(new THREE.ConeGeometry(.1, .18, 12), body) : new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 10), a === 'bear' ? BLK : body); ear.position.set(d * .19, top * .85, -.02); ear.rotation.z = -d * .35; g.add(ear); }
  if (a === 'sprout' || a === 'leaf') { const st = new THREE.Mesh(new THREE.CylinderGeometry(.015, .02, .14, 6), new THREE.MeshStandardMaterial({ color: a === 'leaf' ? '#5a3a1a' : '#3a9a2a' })); st.position.y = top + .04; g.add(st); for (const d of (a === 'sprout' ? [-1, 1] : [1])) { const l = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshStandardMaterial({ color: '#4ac83a', roughness: .5 })); l.scale.set(1.4, .35, .8); l.position.set(d * .08, top + .1, 0); l.rotation.z = d * .5; g.add(l); } }
  if (a === 'antenna') for (const d of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .2, 6), BLK); st.position.set(d * .1, top + .06, 0); st.rotation.z = -d * .35; g.add(st); const b = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 8), new THREE.MeshBasicMaterial({ color: C('#ffe24a').multiplyScalar(1.6) })); b.position.set(d * .14, top + .16, 0); g.add(b); }
  if (a === 'band') { const b = new THREE.Mesh(new THREE.TorusGeometry(BR * .86, .035, 8, 32), new THREE.MeshStandardMaterial({ color: '#ffffff' })); b.rotation.x = Math.PI / 2 - .25; b.position.y = .13; g.add(b); }
  if (a === 'shades') { const sh = new THREE.Mesh(new THREE.BoxGeometry(.36, .07, .04), BLK); sh.position.set(0, .07, BR * .93); g.add(sh); eyes.forEach(e => e.visible = false); }
  if (a === 'horns') for (const d of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(.05, .16, 10), new THREE.MeshBasicMaterial({ color: C('#ffd23a').multiplyScalar(1.4) })); h.position.set(d * .14, top * .9, 0); h.rotation.z = -d * .4; g.add(h); }
  if (a === 'crown') { for (let k = 0; k < 5; k++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(.045), new THREE.MeshBasicMaterial({ color: C('#ffe24a').multiplyScalar(1.5) })); const an = (k - 2) * .4; st.position.set(Math.sin(an) * .16, top + .06 - Math.abs(k - 2) * .02, Math.cos(an) * .04); g.add(st); } }
  return g; }
function mkBall() { if (ballM) ballG.remove(ballM); if (ringM) ballG.remove(ringM); if (charG) ballG.remove(charG); const s = SKINS[S.skin], t = new THREE.CanvasTexture(skinCanvas(S.skin)); t.colorSpace = THREE.SRGBColorSpace;
  ballM = new THREE.Mesh(new THREE.SphereGeometry(BR, 40, 28), new THREE.MeshPhysicalMaterial({ map: t, roughness: s.metal ? .15 : .25, metalness: s.metal ? .8 : 0, clearcoat: 1, clearcoatRoughness: .08, emissive: s.glow ? C(s.c) : C('#000'), emissiveIntensity: s.glow ? .35 : 0 }));
  ballM.rotation.y = Math.PI; ballM.castShadow = true; ballG.add(ballM);
  charG = buildChar(s); ballG.add(charG);
  ringM = null; if (s.ring) { ringM = new THREE.Mesh(new THREE.TorusGeometry(BR * 1.55, .035, 8, 40), new THREE.MeshStandardMaterial({ color: '#ffd8a8', roughness: .4 })); ringM.rotation.set(1.2, 0, .3); ballG.add(ringM); } }
const B = { y: 1.5, vy: 0, combo: 0, sq: 0, fever: 0, dead: false, lastP: 0 };
let blinkT = 2, boss = null;
let score = 0, lvScore = 0, camY = 3, shake = 0, passed = 0, runCoins = 0, flash = 0;

/* ================= FLOW ================= */
function resetBall() { B.y = plats.length ? 1.2 : 1.5; B.vy = 0; B.combo = 0; B.sq = 0; B.fever = 0; B.dead = false; passed = 0; camY = 3; ballG.position.set(0, B.y, BRAD); ballG.visible = true; }
function startLevel() { buildLevel(level); resetBall(); rot = 0; tower.rotation.y = 0; lvScore = score; $('lvA').textContent = level; $('lvB').textContent = level + 1; const c = curTheme.plat[0]; $('lvA').style.background = $('lvB').style.background = c; $('lvI').style.background = c; $('lvI').style.width = '0%'; $('score').textContent = score; $('lvB').textContent = isBoss(level) ? '👹' : level + 1; bossHud(); comboHud();
  if ((level - 1) % 3 === 0) worldBanner(); else if (isBoss(level)) { const b = $('wBan'); b.innerHTML = `<small>${curTheme.e} ${curTheme.w}</small><b>👹 ${T('קרב בוס!', 'Boss fight!')}</b><span>${T('נחתו על הטבעת כדי לפגוע בבוס – לא על האדום!', 'Land on the ring to hit the boss – not on red!')}</span>`; b.hidden = false; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); setTimeout(() => b.hidden = true, 3200); } }
function worldBanner() { const b = $('wBan'); b.innerHTML = `<small>${T('עולם', 'World')} ${worldNo(level)}</small><b>${curTheme.e} ${curTheme.w}</b>`; b.hidden = false; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); setTimeout(() => b.hidden = true, 2600); }
function play(fresh) { A.ac(); if (fresh) { score = 0; runCoins = 0; } state = 'play'; $('title').hidden = true; $('endSheet').hidden = true; $('pauseSheet').hidden = true; $('hud').hidden = false; $('lvbar').hidden = false; $('score').hidden = false; startLevel(); A.startMusic({ chords: [[48, 52, 55, 59], [45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 55]], bpm: 112, vol: .8 });
  if (!S.tut) { $('hint').hidden = false; $('hint').textContent = T('👈 גוררים כדי לסובב את המגדל 👉', '👈 Drag to spin the tower 👉'); } updCoins(); }
function showTitle() { state = 'title'; $('bossBar').hidden = true; $('cmb').hidden = true; A.stopMusic(); $('title').hidden = false; $('hud').hidden = true; $('lvbar').hidden = true; $('score').hidden = true; $('endSheet').hidden = true; $('pauseSheet').hidden = true; $('hint').hidden = true; $('tBest').textContent = S.best; $('tCoins').textContent = S.coins; $('goBtn').textContent = T('שלב ', 'Level ') + S.level + ' ▶'; buildLevel(S.level); level = S.level; resetBall(); }
function updCoins() { $('coinTxt').textContent = S.coins; }
function die() { if (B.dead) return; B.dead = true; state = 'dead'; ballG.visible = false; shake = .5; flash = 1; A.noise(.4, 'lowpass', 900, 1, .25); A.tone(300, .5, 'sawtooth', .07, 0, 80);
  const s = SKINS[S.skin]; for (let i = 0; i < 60; i++) FX.emit(V3(0, B.y, BRAD), V3(rnd(-5, 5), rnd(1, 7), rnd(-1, 6)), s.tr.map(v => v / 3), rnd(.08, .16), rnd(.6, 1.2), 14, 1, .97);
  if (score > S.best) S.best = score; S.save();
  setTimeout(() => { $('eE').textContent = '💥'; $('eT').textContent = T('אופס! נגעתם באדום', 'Oops! You hit red'); const pct = Math.round(passed / totalFloors * 100); $('eP').innerHTML = `${T('שלב', 'Level')} ${level} · ${pct}%<br>${T('ניקוד', 'Score')}: ${score} · 🏆 ${S.best}`; $('eAgain').textContent = T('שוב! 🔄', 'Retry! 🔄'); $('endSheet').hidden = false; score = lvScore; }, 900); }
function win(fromBoss) { if (state === 'win' && !fromBoss) return; state = 'win'; const gain = 10 + level * 2; S.coins += gain; runCoins += gain; A.tone(660, .15, 'triangle', .08); A.tone(880, .15, 'triangle', .08, .12); A.tone(1320, .35, 'triangle', .08, .24); A.voice('yay', 1.4);
  for (let i = 0; i < 140; i++) { const a = rnd(0, TAU); FX.emit(V3(Math.sin(a) * 1.5, B.y + .2, Math.cos(a) * 1.5), V3(Math.sin(a) * rnd(1, 4), rnd(5, 11), Math.cos(a) * rnd(1, 4)), CONFETTI[i % 5], rnd(.08, .14), rnd(1.4, 2.4), 9, 1, .985); }
  combo(T('שלב הושלם!', 'Level complete!') + ` +${gain}🪙`, true); level++; if (level > S.level) S.level = level; if (level > S.bestLv) S.bestLv = level; if (score > S.best) S.best = score; S.save(); updCoins();
  setTimeout(() => { if (state === 'win') { state = 'play'; startLevel(); } }, 1800); }
function comboHud() { const el = $('cmb'); if (B.combo >= 2) { el.hidden = false; el.textContent = 'x' + B.combo + (B.combo >= 3 ? ' 🔥' : ''); el.classList.toggle('hot', B.combo >= 3); el.style.transform = 'scale(' + (1 + Math.min(.6, B.combo * .06)) + ')'; } else el.hidden = true; }
function combo(txt, f) { const d = document.createElement('div'); d.textContent = txt; if (f) d.className = 'f'; $('combo').appendChild(d); setTimeout(() => d.remove(), 1000); }
function explodePlat(p, smash) { p.done = true; const wp = new THREE.Vector3(); p.slices.forEach((s, si) => { if (!s.m) return; const a = si * W + W / 2 + rot + p.rp; s.m.getWorldPosition(wp); const q = new THREE.Quaternion(); s.m.getWorldQuaternion(q); p.g.remove(s.m); s.m.position.copy(wp); s.m.quaternion.copy(q); s.m.material = s.m.material.clone(); s.m.material.transparent = true; scene.add(s.m);
    const out = V3(Math.sin(a), 0, Math.cos(a)); debris.push({ m: s.m, v: out.multiplyScalar(rnd(4, 8) * (smash ? 1.4 : 1)).add(V3(0, rnd(2, 6), 0)), av: V3(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)), life: 1.1 }); });
  if (p.ring) p.ring.visible = false;
  const col = C(curTheme.plat[p.y / -GAP % 2 ? 1 : 0] || curTheme.plat[0]); const c3 = [col.r * 2.4, col.g * 2.4, col.b * 2.4];
  for (let i = 0; i < (smash ? 40 : 18); i++) { const a = rnd(0, TAU), r = rnd(R0, R1); FX.emit(V3(Math.sin(a + rot) * r, p.y, Math.cos(a + rot) * r), V3(Math.sin(a) * rnd(2, 6), rnd(1, 5), Math.cos(a) * rnd(2, 6)), c3, rnd(.06, .13), rnd(.4, .8), 14, 1, .96); }
  const sw = new THREE.Mesh(new THREE.RingGeometry(R1 * .9, R1 * 1.05, 48), new THREE.MeshBasicMaterial({ color: smash ? C('#ffb03a').multiplyScalar(2) : C('#ffffff').multiplyScalar(1.5), transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide })); sw.rotation.x = -Math.PI / 2; sw.position.y = p.y; scene.add(sw); waves.push({ m: sw, t: 0 }); }
const waves = [];

/* ================= INPUT ================= */
let drag = null; const keys = {};
$('stage').addEventListener('pointerdown', e => { if (state !== 'play' && state !== 'title') return; drag = { x: e.clientX, id: e.pointerId }; A.ac(); });
addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x; drag.x = e.clientX; const k = 3.6 / Math.min(innerWidth, 700); rot += dx * k; rotV = dx * k * 60; if (state === 'play' && !S.tut && Math.abs(dx) > 2) { S.tut = 1; S.save(); $('hint').hidden = true; } });
addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) drag = null; }); addEventListener('pointercancel', () => drag = null);
addEventListener('keydown', e => { keys[e.key] = 1; }); addEventListener('keyup', e => { keys[e.key] = 0; });

/* ================= STEP ================= */
const sliceAt = p => { const a = ((-(rot + p.g.rotation.y - 0) % TAU) + TAU) % TAU; return p.slices[Math.floor(a / W) % NS]; };
function step(dt) {
  if (keys.ArrowLeft) rot -= 3.4 * dt; if (keys.ArrowRight) rot += 3.4 * dt;
  tower.rotation.y = rot; for (const p of plats) if (p.mv && !p.done) { p.rp += p.mv * dt; p.g.rotation.y = p.rp; }
  if (state !== 'play') return;
  const y0 = B.y; B.vy -= GRAV * dt; B.y += B.vy * dt;
  for (let i = 0; i < plats.length; i++) { const p = plats[i]; if (p.done) continue; const top = p.y;
    if (y0 - BR >= top - .001 && B.y - BR < top && B.vy < 0) { const s = sliceAt(p);
      if (p.goal) { B.y = top + BR; B.vy = BOUNCE * .7; bounceFx(p, s); win(); return; }
      if (p.boss) { if (s.t === 2 && B.combo < 3) { B.y = top + BR; die(); return; } B.y = top + BR; B.vy = BOUNCE * 1.15; bounceFx(p, s); bossHit(p, B.combo >= 3); B.combo = 0; if (state !== 'play') return; continue; }
      if (s.t === 1) { // fall through
        explodePlat(p, false); B.combo++; passed++; const add = B.combo * (1 + Math.floor(level / 4)); score += add; S.coins += 1; runCoins++; updCoins(); $('score').textContent = score;
        A.noise(.16, 'bandpass', 900 + B.combo * 200, 2, .08); A.tone(400 + B.combo * 90, .08, 'triangle', .04);
        comboHud(); if (B.combo === 5) { combo('⚡ ' + T('מושלם!', 'PERFECT!') + ' x5', true); A.tone(1320, .2, 'triangle', .06); } if (B.combo === 3) { combo('🔥 ' + T('אש!', 'FEVER!'), true); A.tone(880, .25, 'sawtooth', .05, 0, 1400); }
        else if (B.combo >= 2) combo('+' + add);
        continue; }
      if (B.combo >= 3) { // smash through anything
        explodePlat(p, true); passed++; score += 5 * B.combo; $('score').textContent = score; shake = .3; flash = .6; A.noise(.35, 'lowpass', 1400, 1, .22); A.tone(140, .3, 'square', .07, 0, 60); combo('💥 ' + T('ריסוק!', 'SMASH!') + ' +' + 5 * B.combo, true);
        B.y = top + BR; B.vy = BOUNCE * .75; B.combo = 0; B.sq = 1; comboHud(); continue; }
      if (s.t === 2) { B.y = top + BR; die(); return; }
      B.y = top + BR; B.vy = BOUNCE; bounceFx(p, s); if (B.combo >= 2) combo(T('כל הכבוד!', 'Nice!')); B.combo = 0; comboHud(); } }
  const pct = clamp(passed / totalFloors, 0, 1); $('lvI').style.width = pct * 100 + '%';
}
function bounceFx(p, s) { B.sq = 1; A.tone(520 + Math.random() * 40, .07, 'sine', .07); A.noise(.05, 'lowpass', 600, 1, .05);
  const col = SKINS[S.skin].tr; for (let i = 0; i < 10; i++) FX.emit(V3(rnd(-.2, .2), B.y - BR + .05, BRAD + rnd(-.2, .2)), V3(rnd(-1.6, 1.6), rnd(1.2, 3), rnd(-1.2, 1.6)), col.map(v => v / 3), rnd(.05, .09), rnd(.3, .55), 9);
  if (s && s.m && splats.length < 60) { const m = new THREE.Mesh(splatG, new THREE.MeshBasicMaterial({ map: splatT, color: C(SKINS[S.skin].c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); const inv = new THREE.Matrix4().copy(s.m.matrixWorld).invert(); const lp = V3(rnd(-.08, .08), p.y + .006, BRAD).applyMatrix4(inv); m.position.copy(lp); m.position.y = .006; m.rotation.y = rnd(0, TAU); m.scale.setScalar(rnd(.75, 1)); s.m.add(m); splats.push(m); } }

/* ================= LOOP ================= */
let last = performance.now();
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.04, (now - last) / 1000); last = now; const t = now / 1000; A.tick();
  if (state === 'title') { rot += dt * .35; B.vy -= GRAV * dt; B.y += B.vy * dt; if (B.y - BR < 0 && B.vy < 0) { B.y = BR; B.vy = BOUNCE * .92; B.sq = 1; } }
  if (state === 'win') { B.vy -= GRAV * dt; B.y += B.vy * dt; const gt = plats[plats.length - 1].y; if (B.y - BR < gt && B.vy < 0) { B.y = gt + BR; B.vy = BOUNCE * .6; B.sq = 1; } }
  if (state !== 'pause') step(dt);
  // ball pose: squash & stretch, fever flames
  B.sq = Math.max(0, B.sq - dt * 5); const st = clamp(Math.abs(B.vy) / 25, 0, .25); const sq = B.sq * .35;
  ballG.position.set(0, B.y - sq * BR * .5, BRAD); ballG.scale.set(1 + sq * .5, 1 - sq + st * .4, 1 + sq * .5 - st * .2);
  if (ringM) ringM.rotation.z += dt * .6;
  blinkT -= dt; const bl = blinkT < .12 ? .15 : 1; if (blinkT < 0) blinkT = 1.5 + Math.random() * 3; for (const e of eyes) { e.scale.y = bl; const fe = B.combo >= 3 ? .75 : 1; e.children[1] && e.children[1].scale.setScalar(fe); }
  feet.forEach((f, i) => { f.rotation.x = B.vy > 0 ? -.5 : .4 + Math.sin(t * 20 + i * 3) * (B.vy < -8 ? .4 : 0); });
  if (charG) charG.rotation.z = Math.sin(t * 3) * .04;
  for (const g of decor.children) { const u = g.userData; g.position.y = u.by + Math.sin(t * .6 + u.ph) * .4; if (u.spin) g.rotation.z += dt * .4; if (u.swim) g.position.x += Math.sin(t * .5 + u.ph) * dt * .6; }
  if (boss) { boss.hit = Math.max(0, boss.hit - dt * 3); boss.bm.emissiveIntensity = boss.hit * 1.5; boss.head.scale.setScalar(1 + boss.hit * .12 + Math.sin(t * 3) * .03); boss.head.rotation.y = -rot + Math.sin(t * .7) * .15; }
  if (state === 'play' || state === 'win') { const s = SKINS[S.skin], c = B.combo >= 3 ? [3, 1.4, .3] : s.tr; if (Math.random() < (B.combo >= 3 ? 1 : .5)) { (B.combo >= 3 ? GLOW : FX).emit(V3(rnd(-.12, .12), B.y + rnd(-.1, .1), BRAD + rnd(-.1, .1)), V3(rnd(-.3, .3), B.combo >= 3 ? rnd(1, 3) : rnd(.2, .8), rnd(-.3, .3)), c.map(v => v / (B.combo >= 3 ? 1.5 : 3)), B.combo >= 3 ? rnd(.18, .3) : rnd(.06, .1), B.combo >= 3 ? .35 : .4, 0, .9); } }
  for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; const k = w.t / .45; w.m.scale.setScalar(1 + k * 1.2); w.m.material.opacity = .8 * (1 - k); if (k >= 1) { scene.remove(w.m); waves.splice(i, 1); } }
  for (let i = debris.length - 1; i >= 0; i--) { const d = debris[i]; d.life -= dt; d.m.scale.multiplyScalar(1 - dt * .6); d.v.y -= 16 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.av.x * dt; d.m.rotation.z += d.av.z * dt; d.m.material.opacity = clamp(d.life / .6, 0, 1); if (d.life <= 0) { scene.remove(d.m); debris.splice(i, 1); } }
  for (const p of plats) if (p.goal && p.ring) p.ring.material.color.setHSL((t * .3) % 1, .9, .6);
  dangerM && (dangerM.emissiveIntensity = .45 + Math.sin(t * 6) * .2);
  // camera follows the ball downward only
  const ty = Math.min(camY, B.y); camY = lerp(camY, ty, Math.min(1, dt * 8)); shake = Math.max(0, shake - dt * 1.5); flash = Math.max(0, flash - dt * 2.5); E.grade.uniforms.uFlash.value = flash * .35;
  const sx = (Math.random() - .5) * shake * .4, sy = (Math.random() - .5) * shake * .4;
  if (state === 'title') { camera.position.set(0 + sx, 3.4, 8.6); camera.lookAt(0, .2, 0); }
  else { const land = innerWidth > innerHeight; camera.position.set(sx, camY + (land ? 3.4 : 4.6) + sy, land ? 8.8 : 9.6); camera.lookAt(0, camY - (land ? 2.2 : 1.6), 0); }
  sun.position.set(4, camY + 10, 8); sun.target.position.set(0, camY - 2, 0); sky.position.copy(camera.position); skyU.t.value = t;
  for (const o of orbs.children) { o.position.y += o.userData.sp * dt; if (o.position.y > camY + 10) o.position.y = camY - 30; if (o.position.y < camY - 32) o.position.y = camY + 8; }
  FX.update(dt); GLOW.update(dt); E.render(); }

/* ================= UI ================= */
function renderShop() { $('shopCoins').textContent = S.coins; $('skins').innerHTML = SKINS.map((s, i) => { const own = S.owned.includes(i); return `<button class="sk ${S.skin === i ? 'on' : ''}" data-k="${i}"><canvas data-c="${i}" width="112" height="112"></canvas><b>${s.n}</b><small>${own ? (S.skin === i ? T('נבחר ✔', 'Selected ✔') : T('בחרו', 'Select')) : '🪙 ' + s.p}</small></button>`; }).join('');
  $('skins').querySelectorAll('canvas').forEach(cv => { const k = +cv.dataset.c, src = skinCanvas(k, 128), x = cv.getContext('2d'); x.save(); x.beginPath(); x.arc(56, 56, 54, 0, TAU); x.clip(); x.drawImage(src, 64, 0, 128, 128, 0, 0, 112, 112); if (SKINS[k].acc !== 'shades') { for (const d of [-1, 1]) { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(56 + d * 14, 50, 9, 11, 0, 0, TAU); x.fill(); x.fillStyle = '#15121c'; x.beginPath(); x.arc(56 + d * 14, 52, 5.5, 0, TAU); x.fill(); } } else { x.fillStyle = '#15121c'; x.fillRect(32, 44, 48, 11); } x.strokeStyle = '#15121c'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.arc(56, 66, 7, .3, Math.PI - .3); x.stroke(); const g = x.createRadialGradient(40, 36, 4, 56, 56, 60); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = g; x.fillRect(0, 0, 112, 112); x.restore(); }); }
$('skins').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const i = +b.dataset.k, s = SKINS[i]; if (!S.owned.includes(i)) { if (S.coins < s.p) { toast(T('צריך עוד מטבעות 🪙', 'Need more coins 🪙')); A.tone(200, .1, 'sine', .05); return; } S.coins -= s.p; S.owned.push(i); A.voice('yay', 1.3); } S.skin = i; S.save(); mkBall(); renderShop(); $('tCoins').textContent = S.coins; };
$('goBtn').onclick = () => { level = S.level; play(true); }; $('shopBtn').onclick = () => { A.ac(); renderShop(); $('shopSheet').hidden = false; }; $('shopClose').onclick = () => $('shopSheet').hidden = true;
$('eAgain').onclick = () => { $('endSheet').hidden = true; play(false); }; $('eMenu').onclick = () => showTitle();
function pause() { if (state !== 'play') return; state = 'pause'; $('pauseSheet').hidden = false; }
$('pauseBtn').onclick = pause; $('pGo').onclick = () => { $('pauseSheet').hidden = true; state = 'play'; last = performance.now(); }; $('pMenu').onclick = () => showTitle();
$('pauseBtn').innerHTML = ICO.pause('#ffffff'); $('homeT').innerHTML = ICO.home('#ffffff'); soundButton('sndBtn', S, A, '#2a1a4a'); qualityButton('qBtn', S); hubButtons(['homeT'], A);
$('shopBtn').textContent = T('🎨 כדורים', '🎨 Balls'); $('shopT').textContent = T('כדורים', 'Balls'); $('shopClose').textContent = T('סגירה', 'Close'); $('eMenu').textContent = T('תפריט', 'Menu'); $('pT').textContent = T('הפסקה', 'Paused'); $('pGo').textContent = T('המשך ▶', 'Resume ▶'); $('pMenu').textContent = T('תפריט', 'Menu');
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
mkBall();
setTimeout(() => { E.resize(); showTitle(); $('loading').hidden = true; requestAnimationFrame(loop); }, 30);
window.__hx = { get state() { return state; }, get B() { return B; }, get plats() { return plats; }, get rot() { return rot; }, set rot(v) { rot = v; }, play, step, sliceAt, win, die, get level() { return level; }, set level(v) { level = v; }, get boss() { return boss; }, startLevel, mkBall };
