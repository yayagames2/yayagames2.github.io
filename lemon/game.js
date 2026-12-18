// Lemon Lane – a 2027 lemonade bar: take orders, mix fast, go viral (original game for Offline Arcade)
import { THREE, $, V3, C, clamp, lerp, rnd, rng, T, store, engine, studioEnv, std, cnv, ctex, particles, CONFETTI, audio, toast, ICO, hubButtons, soundButton } from '../lib/kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { loadMix, MixRig } from '../lib/mixchar.js';
import { makeMusic2 } from '../lib/music2.js';
import { LEMON as LEMON_TH } from '../lib/music-themes.js';

const S0 = () => ({ v: 3, started: 0, money: 0, level: 1, stars: {}, fol: 0, up: [], stats: { sold: 0, earned: 0, combo: 0, perfect: 0 }, tut: 0, fails: 0 });
const S = store('lemon-save', S0());
if (S.v !== 3) { const keep = { q: S.q, mute: S.mute }; for (const k of Object.keys(S)) if (k !== 'save') delete S[k]; Object.assign(S, S0(), keep); }
const A = audio(S); const MUS = makeMusic2(A, S, LEMON_TH);
const TAU = Math.PI * 2, pick = a => a[Math.floor(Math.random() * a.length)], fm = v => '$' + (Math.round(v * 100) / 100).toFixed(2), fm0 = v => '$' + Math.round(v).toLocaleString('en-US');
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/* ================= DATA ================= */
const ING = {
  lem: { e: '🍋', n: T('לימונדה', 'Lemonade'), c: '#fff1a0', col: '#ffe14a', lvl: 1 },
  ice: { e: '🧊', n: T('קרח', 'Ice'), c: '#dff4ff', lvl: 1, add: 0 },
  str: { e: '🍓', n: T('תות', 'Strawberry'), c: '#ffd6e0', col: '#ff4f7a', fruit: 1, add: 1, lvl: 3 },
  boba: { e: '🟤', n: T('בובה', 'Boba'), c: '#f0e0d0', add: 1, lvl: 5 },
  mint: { e: '🌿', n: T('נענע', 'Mint'), c: '#d6f8e4', col: '#45d68a', fruit: 1, add: .75, lvl: 7 },
  soda: { e: '🫧', n: T('סודה', 'Soda'), c: '#e0fbff', add: .75, lvl: 10 },
  blue: { e: '🫐', n: T('אוכמניות', 'Blueberry'), c: '#dcdcff', col: '#6a5cf0', fruit: 1, add: 1.25, lvl: 13 } };
const ORDER_K = ['lem', 'str', 'mint', 'blue', 'ice', 'boba', 'soda'];
const FRUITS = ['str', 'mint', 'blue'];
const LOCS = [{ k: 'street', e: '🏡', n: T('רחוב שקט', 'Quiet street'), from: 1, hot: 0, rich: 1 }, { k: 'park', e: '🌳', n: T('הפארק', 'The park'), from: 9, hot: 0, rich: 1.15 }, { k: 'beach', e: '🏖️', n: T('החוף', 'The beach'), from: 17, hot: 4, rich: 1.3 }];
const UPS = [{ k: 'lights', e: '💡', n: T('שרשרת אורות', 'String lights'), d: T('+10% טיפים', '+10% tips'), p: 40 },
  { k: 'slot1', e: '🪑', n: T('עמדת הזמנה רביעית', '4th order spot'), d: T('עוד לקוח בדלפק = יותר כסף', 'One more customer = more cash'), p: 90 },
  { k: 'dj', e: '🎧', n: T('עמדת DJ', 'DJ booth'), d: T('לקוחות סבלניים יותר', 'Customers are more patient'), p: 120 },
  { k: 'lounge', e: '🪴', n: T('פינת ישיבה', 'Lounge corner'), d: T('+25% טיפים', '+25% tips'), p: 150 },
  { k: 'robot', e: '🤖', n: T('רובוט מזיגה', 'Pour robot'), d: T('ממלא לימונדה מושלמת לבד', 'Pours perfect lemonade by itself'), p: 260 },
  { k: 'selfie', e: '📸', n: T('קיר סלפי', 'Selfie wall'), d: T('פי 2 עוקבים', '2× followers'), p: 180 },
  { k: 'kids', e: '🎈', n: T('הפעלה לילדים', 'Kids fun zone'), d: T('בובות מתנפחות ענקיות רוקדות ומביאות המון לקוחות וילדים', 'Giant dancing inflatables bring crowds of customers & kids'), p: 200 },
  { k: 'slot2', e: '🛋️', n: T('עמדת הזמנה חמישית', '5th order spot'), d: T('עוד לקוח בדלפק', 'One more customer'), p: 300, req: 'slot1' },
  { k: 'neon', e: '🌈', n: T('ניאון ענק', 'Giant neon'), d: T('FEVER מתמלא מהר יותר', 'FEVER fills faster'), p: 360 },
  { k: 'freezer', e: '❄️', n: T('מקפיא טורבו', 'Turbo freezer'), d: T('FEVER נמשך יותר זמן', 'FEVER lasts longer'), p: 220 }];
const RANKS = [T('מוכר מתחיל', 'Rookie'), T('בעל בר', 'Bar owner'), T('ברמן מהיר', 'Speedy barista'), T('אלוף השכונה', 'Block champ'), T('טרנד בעיר', 'City trend'), T('ויראלי', 'Viral'), T('אגדת הלימון', 'Lemon legend'), T('קיסר הלימונדה', 'Lemonade emperor')];
const rankOf = lv => RANKS[Math.min(RANKS.length - 1, Math.floor((lv - 1) / 4))];
const WX = { sun: { e: '☀️', n: T('שמשי', 'Sunny') }, hot: { e: '🔥', n: T('גל חום', 'Heatwave') }, cloud: { e: '⛅', n: T('מעונן', 'Cloudy') }, rain: { e: '🌧️', n: T('גשום', 'Rainy') } };
const has = k => S.up.includes(k), unl = k => ING[k].lvl <= S.level, loc = () => [...LOCS].reverse().find(l => S.level >= l.from) || LOCS[0];
const nSlots = () => 3 + (has('slot1') ? 1 : 0) + (has('slot2') ? 1 : 0);
const USERS = ['@noa.k', '@itay_22', '@maya.fun', '@dan.skate', '@lia_xo', '@omer.vibes', '@tamar.eats', '@yoni.surf', '@shira.b', '@ariel99', '@gal.fit', '@neta.art'], AVA = ['🧑', '👩', '👦', '👧', '🧔', '👱‍♀️', '🧑‍🦱', '👩‍🦰'];
const REV = { 5: [T('הלימונדה הכי טובה בעיר! 🍋🔥', 'Best lemonade in town! 🍋🔥'), T('וואו כמה מהר! ממליץ בחום', 'Wow so fast! Highly recommend'), T('הוייב פה מטורף 😍', 'The vibe here is insane 😍'), T('חוזרת כל יום 💛', 'Coming back every day 💛')],
  4: [T('טעים ממש, אחזור מחר', 'Really tasty, back tomorrow'), T('משקה מעולה, היה תור קטן', 'Great drink, short wait')], 3: [T('טעים אבל חיכיתי די הרבה', 'Tasty but I waited a while'), T('בסדר, הייתי שמח למהר יותר', 'OK, could be faster')],
  1: [T('חיכיתי ויצאתי בלי כלום 😤', 'Waited and left with nothing 😤'), T('תור ארוך מדי…', 'Way too slow…')] };
const BASE_PRICE = 3;
const priceOf = o => (BASE_PRICE + (o.fruit ? ING[o.fruit].add : 0) + (o.boba ? ING.boba.add : 0) + (o.soda ? ING.soda.add : 0)) * loc().rich;
function forecast(lv) { const R = rng(lv * 977 + 31), r = R(), L = loc(); const k = lv < 3 ? 'sun' : r < .08 ? 'rain' : r < .3 ? 'cloud' : r < .7 ? 'sun' : 'hot'; const tr = { rain: [16, 20], cloud: [20, 25], sun: [25, 30], hot: [31, 36] }[k];
  const temp = Math.round(tr[0] + R() * (tr[1] - tr[0])) + L.hot; return { k, temp, ak: k, at: temp }; }
const iceChance = t => t >= 30 ? .75 : t >= 24 ? .5 : .3;
// level tuning: the easier the first levels, the faster kids get hooked; a struggling player gets a gentle boost
function lvlCfg(lv = S.level) { const ease2 = Math.min(S.fails, 3) * .12; const every = Math.max(2.1, 4.6 - lv * .13) * (1 + ease2); const pat = Math.max(10, 19 - lv * .45) * (1 + ease2) * (has('dj') ? 1.3 : 1);
  const extras = ORDER_K.filter(k => k !== 'lem' && unl(k)).length; const avg = (BASE_PRICE + extras * .45) * loc().rich; const cust = Math.min(60 / every, 60 / 3.2) * Math.min(1, (3 + (nSlots() - 3) * .5) / 3);
  const exp = cust * avg * 1.12; return { every, pat, goal: [Math.round(exp * .5), Math.round(exp * .85), Math.round(exp * 1.25)], band: Math.max(.11, .2 - lv * .006) }; }
/* ================= 3D ================= */
const E = engine(S, { fov: 42, far: 260, bloom: [.32, .5, .92], exposure: 1, vignette: .18, sat: 1.12, prHigh: 2, msaa: 1 });
const { scene, camera, renderer } = E; studioEnv(E, '#fff6e0', '#a8c8e8', .5);
const MAXAN = renderer.capabilities.getMaxAnisotropy();
const FX = particles(E, 1400, false), FXA = particles(E, 500, true);
const hemi = new THREE.HemisphereLight('#cfe8ff', '#d8c49a', .7); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff2d8', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 10; sc.bottom = -8; sc.near = 1; sc.far = 80; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
const skyU = { uTop: { value: C('#3a8ae8') }, uHor: { value: C('#bfe6ff') }, uSun: { value: V3(0, .5, -1) }, uSunC: { value: C('#fff2c0') } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSun; uniform vec3 uSunC; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+.05,0.,1.); vec3 c = mix(uHor,uTop,pow(h,.42)); float s = max(0.,dot(normalize(vP),normalize(uSun))); c += uSunC*(pow(s,600.)*2.5+pow(s,8.)*.35); gl_FragColor = vec4(c,1.); }' }));
sky.renderOrder = -10; scene.add(sky);
scene.fog = new THREE.Fog('#cfe8ff', 40, 140);
const world = new THREE.Group(); scene.add(world);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), std('#8ccf5a', { roughness: .95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

/* ---------- textures ---------- */
function tex(w, h, f, rx = 1, ry = 1) { const c = cnv(w, h), x = c.getContext('2d'); f(x, w, h); const t = ctex(c, rx, ry); t.anisotropy = MAXAN; return t; }
const emojiFont = s => `${s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
const tileT = tex(512, 512, (x, w, h) => { x.fillStyle = '#b8aa98'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = `hsl(28,${14 + Math.random() * 8}%,${62 + Math.random() * 7}%)`; x.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); } }, 10, 1);
const plazaT = tex(512, 512, (x, w, h) => { x.fillStyle = '#d9d2c6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = `hsl(${32 + Math.random() * 10},${10 + Math.random() * 8}%,${82 + Math.random() * 6}%)`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }, 6, 2);
const grassT = tex(512, 512, (x, w, h) => { x.fillStyle = '#68b444'; x.fillRect(0, 0, w, h); for (let i = 0; i < 14000; i++) { x.fillStyle = `hsla(${86 + Math.random() * 26},${42 + Math.random() * 18}%,${36 + Math.random() * 18}%,.5)`; x.fillRect(Math.random() * w, Math.random() * h, 1, 2 + Math.random() * 3); } }, 70, 70);
const sandT = tex(256, 256, (x, w, h) => { x.fillStyle = '#f2dcae'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2400; i++) { x.fillStyle = `hsl(38,${40 + Math.random() * 20}%,${70 + Math.random() * 20}%)`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } }, 30, 30);
const woodT = tex(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = `hsl(28,${40 + Math.random() * 10}%,${48 + Math.random() * 10}%)`; x.fillRect(i * 32, 0, 31, h); } x.fillStyle = 'rgba(60,30,10,.35)'; for (let i = 0; i < 8; i++) x.fillRect(i * 32 + 30, 0, 2, h); }, 8, 1);
const terrT = tex(512, 512, (x, w, h) => { x.fillStyle = '#f6f3ee'; x.fillRect(0, 0, w, h); const cs = ['#ffcf3a', '#ff8fb8', '#7fdcc4', '#c8c0b8', '#ffb07a']; for (let i = 0; i < 520; i++) { x.fillStyle = pick(cs); x.globalAlpha = .7; x.beginPath(); const r = 1.5 + Math.random() * 5; x.ellipse(Math.random() * w, Math.random() * h, r, r * rnd(.5, 1), Math.random() * 3, 0, TAU); x.fill(); } x.globalAlpha = 1; }, 3, 1);
function emojiTex(e, bub = true) { const c = cnv(160, 160), x = c.getContext('2d'); if (bub) { x.fillStyle = '#fff'; x.beginPath(); x.arc(80, 72, 62, 0, TAU); x.fill(); x.beginPath(); x.moveTo(62, 124); x.lineTo(80, 154); x.lineTo(96, 124); x.fill(); }
  x.font = emojiFont(bub ? 76 : 120); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 80, bub ? 76 : 82); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const EMO = {}; const emo = e => EMO[e] || (EMO[e] = new THREE.SpriteMaterial({ map: emojiTex(e), depthWrite: false, transparent: true }));
const glow = (col, k = 2.2) => { const m = new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(k) }); return m; };

/* ---------- the bar (a modern kiosk) ---------- */
const RB = (w, h, d, r = .05) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
const kiosk = new THREE.Group(); world.add(kiosk); const props = {};
function part(geo, mat, x, y, z, par = kiosk, sh = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; par.add(m); return m; }
const KM = { body: std('#93e6cf', { roughness: .5 }), body2: std('#5fd2b5', { roughness: .5 }), white: std('#fbfaf6', { roughness: .3 }), yel: std('#ffd23a', { roughness: .38 }), pink: std('#ff8fb8', { roughness: .45 }),
  dark: std('#23263a', { roughness: .45 }), terr: new THREE.MeshStandardMaterial({ map: terrT, roughness: .25 }), wood: new THREE.MeshStandardMaterial({ map: woodT, roughness: .7, color: '#e8c49a' }), chrome: std('#e8ecf2', { metalness: .9, roughness: .18 }) };
const CT = 1.12; // counter top (kiosk group sits on the plaza, y .12)
kiosk.position.y = .12;
{ part(RB(4.1, .06, 2.6, .03), KM.terr, 0, .02, -.5);
  part(RB(3.6, 2.8, .2, .06), KM.body, 0, 1.45, -1.62); // back wall
  for (const s of [-1, 1]) { part(RB(.3, 2.8, 2.1, .08), KM.body2, s * 1.68, 1.45, -.62); }
  part(RB(4.2, .34, 2.6, .14), KM.yel, 0, 3.0, -.55); part(RB(4.22, .08, 2.62, .04), KM.white, 0, 2.84, -.55); // roof + white band
  part(RB(3.06, 1.04, .52, .06), KM.white, 0, .56, .2); // counter body
  part(RB(3.2, .08, .72, .035), KM.terr, 0, CT - .04, .22); // terrazzo top
  const sl = new THREE.InstancedMesh(RB(.075, .88, .05, .03), KM.yel, 30); const mm = new THREE.Matrix4(); for (let i = 0; i < 30; i++) { mm.makeTranslation(-1.45 + i * .1, .56, .48); sl.setMatrixAt(i, mm); } sl.castShadow = true; kiosk.add(sl); // fluted front
  part(RB(3.2, .06, .34, .02), KM.wood, 0, 1.45, -1.38); // shelf
  // glowing LED edge under the roof
  const led = part(new THREE.BoxGeometry(4.1, .035, .035), glow('#ff6ab0', 2.4), 0, 2.78, .74, kiosk, false); props.led = led;
  // shelf jars
  for (let i = 0; i < 9; i++) { const c = ['#ffe14a', '#ff4f7a', '#45d68a', '#6a5cf0', '#ffb000'][i % 5]; const j = part(new THREE.CylinderGeometry(.08, .08, .2, 16), new THREE.MeshStandardMaterial({ color: c, roughness: .2, transparent: true, opacity: .85 }), -1.3 + i * .32, 1.58, -1.38); j.castShadow = false; }
}
// menu screen behind the vendor
const menuC = cnv(1024, 300), menuX = menuC.getContext('2d'), menuT = new THREE.CanvasTexture(menuC); menuT.colorSpace = THREE.SRGBColorSpace; menuT.anisotropy = MAXAN;
const menuM = new THREE.MeshBasicMaterial({ map: menuT }); menuM.color.setScalar(1.15);
{ part(RB(2.6, .74, .06, .03), KM.dark, 0, 2.07, -1.5); const p = new THREE.Mesh(new THREE.PlaneGeometry(2.48, .62), menuM); p.position.set(0, 2.07, -1.465); kiosk.add(p); }
function paintMenu() { const x = menuX, W = 1024, H = 300; const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1a1638'); g.addColorStop(1, '#2a1650'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 40px Rubik,Arial,sans-serif'; x.shadowColor = '#ff4f9a'; x.shadowBlur = 18; x.fillStyle = '#fff'; x.fillText('MENU', W / 2, 34); x.shadowBlur = 0;
  const items = [['lem', '🍋', 'LEMONADE', BASE_PRICE * loc().rich]]; for (const k of ['str', 'mint', 'blue', 'boba', 'soda']) if (unl(k)) items.push([k, ING[k].e, { str: '+ STRAWBERRY', mint: '+ MINT', blue: '+ BLUEBERRY', boba: '+ BOBA', soda: '+ SODA' }[k], ING[k].add]);
  items.forEach((it, i) => { const col = i < 3 ? 0 : 1, row = i % 3, cx = col ? 770 : 270, cy = 98 + row * 74; x.font = emojiFont(44); x.fillText(it[1], cx - 200, cy); x.font = '800 34px Rubik,Arial,sans-serif'; x.textAlign = 'left'; x.fillStyle = '#fff'; x.fillText(it[2], cx - 150, cy); x.textAlign = 'right'; x.fillStyle = '#ffd60a'; x.fillText((i ? '+' : '') + fm(it[3]), cx + 220, cy); x.textAlign = 'center'; });
  if (items.length === 1) { x.font = '700 30px Rubik,Arial,sans-serif'; x.fillStyle = 'rgba(255,255,255,.55)'; x.fillText('+ 🧊 ICE FREE', W / 2 + 140, 98); }
  menuT.needsUpdate = true; }
// rooftop neon sign
{ const c = cnv(1024, 300), x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  const neonTxt = (t, X, Y, f, col, glowC) => { x.font = f; x.shadowColor = glowC; x.shadowBlur = 30; x.strokeStyle = col; x.lineWidth = 10; x.strokeText(t, X, Y); x.shadowBlur = 12; x.lineWidth = 4; x.strokeStyle = '#fff'; x.strokeText(t, X, Y); x.shadowBlur = 0; };
  // lemon outline
  x.save(); x.translate(150, 150); x.shadowColor = '#ffd60a'; x.shadowBlur = 30; x.strokeStyle = '#ffe14a'; x.lineWidth = 12; x.beginPath(); x.ellipse(0, 0, 95, 70, -.35, 0, TAU); x.stroke(); x.lineWidth = 6; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(i * 1.047 - .35) * 62, Math.sin(i * 1.047 - .35) * 44); x.stroke(); } x.strokeStyle = '#fff'; x.lineWidth = 3; x.shadowBlur = 8; x.beginPath(); x.ellipse(0, 0, 95, 70, -.35, 0, TAU); x.stroke(); x.restore();
  neonTxt('LEMON', 600, 100, 'italic 900 128px Rubik,Arial,sans-serif', '#ffd60a', '#ffb000'); neonTxt('LANE', 600, 222, 'italic 900 118px Rubik,Arial,sans-serif', '#ff4f9a', '#ff2a7a');
  const m = new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true, depthWrite: false }); m.color.setScalar(1.6); props.neonM = m;
  const g = new THREE.Group(); g.position.set(0, 3.7, -.2); kiosk.add(g); part(RB(2.9, .9, .1, .05), KM.dark, 0, 0, -.06, g); const p = new THREE.Mesh(new THREE.PlaneGeometry(2.8, .82), m); g.add(p); props.sign = g;
  for (const s of [-1, 1]) part(new THREE.CylinderGeometry(.03, .03, .4, 8), KM.chrome, s * 1.1, -.55, -.06, g); }
// plants by the kiosk
function plant(x, z, s = 1) { const g = new THREE.Group(); (props.plants = props.plants || []).push(g); g.position.set(x, 0, z); g.scale.setScalar(s); kiosk.add(g); part(new THREE.CylinderGeometry(.26, .2, .55, 20), KM.white, 0, .275, 0, g); part(new THREE.CylinderGeometry(.24, .24, .03, 20), std('#5a3a22'), 0, .54, 0, g, false);
  const lm = std('#2f9a54', { roughness: .6 }); for (let i = 0; i < 9; i++) { const l = part(new THREE.SphereGeometry(.2, 12, 8), lm, 0, 0, 0, g); l.scale.set(1, .2, .55); const a = i * 2.4, r = .22 + (i % 3) * .06; l.position.set(Math.cos(a) * r, .68 + (i % 4) * .14, Math.sin(a) * r); l.rotation.set(rnd(-.6, .6), -a, rnd(.2, .7)); } }
plant(-2.25, .5); plant(2.25, .5, .9);
// counter gear (changes during play)
const glassM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, transmission: .85, thickness: .05, transparent: true, opacity: .4, clearcoat: 1 });
const DISP = {}; // juice dispensers
function dispenser(k, x) { const g = new THREE.Group(); g.position.set(x, CT, -.02); kiosk.add(g); part(new THREE.CylinderGeometry(.13, .14, .06, 24), KM.chrome, 0, .03, 0, g);
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .42, 24, 1, true), glassM); jar.position.y = .29; g.add(jar);
  const jm = new THREE.MeshStandardMaterial({ color: ING[k].col || '#ffe14a', roughness: .25, emissive: C(ING[k].col || '#ffe14a'), emissiveIntensity: .18, transparent: true, opacity: .9 }); const j = new THREE.Mesh(new THREE.CylinderGeometry(.112, .112, 1, 24), jm); j.geometry.translate(0, .5, 0); j.position.y = .08; j.scale.y = .36; g.add(j);
  part(new THREE.CylinderGeometry(.125, .125, .04, 24), KM.chrome, 0, .52, 0, g); const tap = part(new THREE.BoxGeometry(.05, .04, .1), KM.chrome, 0, .1, .15, g); DISP[k] = { g, j, tap }; g.visible = false; }
dispenser('lem', -1.15); dispenser('str', -.85); dispenser('mint', -.55); dispenser('blue', -.25);
{ const b = new THREE.Group(); b.position.set(.62, CT, -.05); kiosk.add(b); part(new THREE.CylinderGeometry(.14, .12, .2, 20, 1, true), KM.chrome, 0, .1, 0, b); props.ice = [];
  for (let i = 0; i < 10; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, .05), new THREE.MeshPhysicalMaterial({ color: '#e8f8ff', roughness: .08, transmission: .6, transparent: true, opacity: .85 })); c.position.set(rnd(-.08, .08), .14 + (i % 3) * .025, rnd(-.08, .08)); c.rotation.set(rnd(0, 1), rnd(0, 1), 0); b.add(c); props.ice.push(c); } }
{ const b = new THREE.Group(); b.position.set(.95, CT, -.05); kiosk.add(b); const jar = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .26, 20, 1, true), glassM); jar.position.y = .13; b.add(jar); props.boba = b;
  const bm = std('#3a2414', { roughness: .2 }); for (let i = 0; i < 26; i++) part(new THREE.SphereGeometry(.022, 8, 6), bm, rnd(-.07, .07), .03 + Math.random() * .12, rnd(-.07, .07), b, false); b.visible = false; }
{ const t = new THREE.Group(); t.position.set(1.25, CT, .3); t.rotation.y = -.5; kiosk.add(t); part(new THREE.CylinderGeometry(.02, .05, .14, 10), KM.chrome, 0, .07, 0, t); const sc2 = part(RB(.26, .18, .02, .01), KM.dark, 0, .2, 0, t); sc2.rotation.x = -.5;
  const sc3 = new THREE.Mesh(new THREE.PlaneGeometry(.23, .15), glow('#21d9a0', 1.2)); sc3.position.set(0, .2, .012); sc3.rotation.x = -.5; t.add(sc3); }
// cup on the counter that mirrors the one being mixed
const cupG = new THREE.CylinderGeometry(.055, .042, .15, 18, 1, true), cupM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .1, transmission: .5, transparent: true, opacity: .55, side: THREE.DoubleSide });
function cupMesh() { const g = new THREE.Group(); g.add(new THREE.Mesh(cupG, cupM)); const jm = new THREE.MeshStandardMaterial({ color: '#ffe14a', roughness: .3, emissive: C('#ffb000'), emissiveIntensity: .12 }); const j = new THREE.Mesh(new THREE.CylinderGeometry(.05, .04, .13, 18), jm); j.position.y = -.005; g.add(j); g.userData.j = j;
  const lid = new THREE.Mesh(new THREE.SphereGeometry(.056, 18, 8, 0, TAU, 0, Math.PI / 2), cupM); lid.position.y = .075; g.add(lid); const st = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .22, 6), std('#ff4f9a')); st.position.set(.012, .15, 0); st.rotation.z = .15; g.add(st);
  const bb = new THREE.Group(); for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.012, 6, 5), std('#3a2414')); b.position.set(rnd(-.025, .025), -.06, rnd(-.025, .025)); bb.add(b); } bb.visible = false; g.add(bb); g.userData.b = bb; return g; }
const mixCup = cupMesh(); mixCup.position.set(0, CT + .08, .28); mixCup.visible = false; kiosk.add(mixCup);
function tintCup(g, o) { const col = o.fruit ? ING[o.fruit].col : '#ffe14a'; const j = g.userData.j; j.visible = !!o.lem; j.material.color.set(col); j.material.emissive.set(col); if (o.soda) j.material.color.lerp(C('#ffffff'), .25); g.userData.b.visible = !!o.boba; }
// floor pads where customers order
const padM = new THREE.MeshBasicMaterial({ color: C('#ffd60a').multiplyScalar(1.3), transparent: true, opacity: .55 }); const pads = [];
for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.RingGeometry(.26, .32, 40), padM.clone()); p.rotation.x = -Math.PI / 2; p.position.y = .012; kiosk.add(p); pads.push(p); }
const slotPos = (i, n = nSlots()) => V3((i - (n - 1) / 2) * (n > 4 ? .82 : .9), 0, 1.28 + (n > 3 && i % 2 ? .25 : 0));
function placePads() { const n = nSlots(); pads.forEach((p, i) => { p.visible = i < n; if (i < n) { const q = slotPos(i, n); p.position.x = q.x; p.position.z = q.z; } }); }

/* ---------- upgrade props ---------- */
const UPG = {};
// every upgrade sits where a portrait phone can see it (x within about ±2.6 m of the bar)
const UFOCUS = { lights: [0, 2.6, .9], slot1: [.9, .9, 1.4], slot2: [-.9, .9, 1.4], dj: [1.45, 3.5, .35], lounge: [-2.2, .9, .65], robot: [-1.3, 1.45, .2], selfie: [2.25, 1.2, .45], kids: [0, 2.0, 2.2, 9.5], neon: [0, 3.1, .5], freezer: [1.15, 1.7, -1.05] };
function buildUpgrades() { for (const k in UPG) { kiosk.remove(UPG[k]); delete UPG[k]; } placePads(); paintMenu();
  for (const k of FRUITS) DISP[k].g.visible = unl(k); DISP.lem.g.visible = true; props.boba.visible = unl('boba');
  props.plants[0].visible = !has('lounge'); props.plants[1].visible = !has('selfie');
  if (has('lights')) { const g = new THREE.Group(), wire = new THREE.LineBasicMaterial({ color: '#2a2a33' }), cols = ['#ffe08a', '#ff9ab8', '#8ad8ff', '#b8ff9a'];
    const strand = (a, b, sag, n) => { const pts = []; for (let i = 0; i <= n; i++) { const u = i / n, p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * sag; pts.push(p); if (i % 2 === 0 && i > 0 && i < n) { const bl = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), glow(cols[(i / 2) % 4], 2.6)); bl.position.copy(p).add(V3(0, -.06, 0)); g.add(bl); } } g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire)); };
    // scalloped garland along the front of the roof + two strands out over the plaza to poles
    for (let k = 0; k < 3; k++) strand(V3(-2.1 + k * 1.4, 2.74, .86), V3(-.7 + k * 1.4, 2.74, .86), .22, 8);
    for (const s of [-1, 1]) { strand(V3(s * 2.1, 2.74, .86), V3(s * 2.55, 2.45, 2.75), .3, 10); part(new THREE.CylinderGeometry(.035, .045, 2.5, 8), KM.dark, s * 2.55, 1.25, 2.75, g); part(new THREE.SphereGeometry(.07, 10, 8), glow('#ffe08a', 2.4), s * 2.55, 2.52, 2.75, g, false); }
    kiosk.add(g); UPG.lights = g; }
  if (has('dj')) { const g = new THREE.Group(); g.position.set(1.45, 3.17, .32); g.rotation.y = -.2; part(RB(.95, .3, .5, .04), KM.dark, 0, .15, 0, g); for (const s of [-1, 1]) { const d = part(new THREE.CylinderGeometry(.15, .15, .03, 28), std('#111', { roughness: .25 }), s * .23, .31, 0, g); props['disc' + s] = d; part(new THREE.CylinderGeometry(.03, .03, .035, 8), glow('#ff4f9a'), s * .23, .33, 0, g, false); }
    part(new THREE.BoxGeometry(.9, .04, .02), glow('#21d9a0', 2.2), 0, .22, .26, g, false); props.djSp = [];
    for (const s of [-1, 1]) { const sp = new THREE.Group(); sp.position.set(s * .72, 0, -.05); g.add(sp); part(RB(.36, .62, .34, .04), KM.dark, 0, .31, 0, sp); for (const [y, r] of [[.43, .09], [.2, .12]]) { const c = part(new THREE.CylinderGeometry(r, r, .03, 22), std('#4a4a55', { metalness: .6, roughness: .3 }), 0, y, .17, sp); c.rotation.x = Math.PI / 2; } props.djSp.push(sp); }
    kiosk.add(g); UPG.dj = g; }
  if (has('freezer')) { const g = new THREE.Group(); g.position.set(1.15, 0, -1.08); part(RB(.7, 1.9, .5, .05), KM.white, 0, .95, 0, g); const gl = new THREE.Mesh(new THREE.PlaneGeometry(.56, 1.6), new THREE.MeshBasicMaterial({ color: C('#bfeaff').multiplyScalar(1.3), transparent: true, opacity: .85 })); gl.position.set(0, 1.0, .255); g.add(gl);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const b = part(new THREE.CylinderGeometry(.04, .04, .16, 10), std(['#ffe14a', '#ff4f7a', '#45d68a', '#6a5cf0'][(r + i) % 4], { roughness: .3 }), -.18 + i * .12, .38 + r * .38, .2, g, false); } part(new THREE.BoxGeometry(.62, .06, .02), glow('#8ad8ff', 2), 0, 1.86, .26, g, false); kiosk.add(g); UPG.freezer = g; }
  if (has('lounge')) { const g = new THREE.Group(); g.position.set(-2.2, 0, .65); part(new THREE.CylinderGeometry(.34, .34, .05, 24), KM.terr, 0, .74, 0, g); part(new THREE.CylinderGeometry(.04, .18, .72, 10), KM.dark, 0, .36, 0, g);
    for (const [x, z, m] of [[-.55, .15, KM.pink], [.5, .25, KM.yel]]) { const st = new THREE.Group(); st.position.set(x, 0, z); g.add(st); part(new THREE.CylinderGeometry(.19, .19, .08, 18), m, 0, .5, 0, st); part(new THREE.CylinderGeometry(.03, .03, .48, 8), KM.chrome, 0, .25, 0, st); }
    part(new THREE.CylinderGeometry(.025, .025, 2.2, 8), KM.white, 0, 1.1, 0, g); const cg = new THREE.ConeGeometry(1.05, .4, 16, 1, true); const cols = [], pos = cg.attributes.position; for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)); const cc = C(Math.floor(((a + Math.PI) / TAU) * 16) % 2 ? '#ffffff' : '#ff8fb8'); cols.push(cc.r, cc.g, cc.b); } cg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    part(cg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide }), 0, 2.2, 0, g); const cup = cupMesh(); cup.position.set(.1, .84, .05); tintCup(cup, { lem: 1, fruit: 'str' }); g.add(cup); kiosk.add(g); UPG.lounge = g; }
  if (has('robot')) { const g = new THREE.Group(); g.position.set(-1.42, CT, .2); g.scale.setScalar(1.35); part(new THREE.CylinderGeometry(.08, .09, .06, 16), KM.dark, 0, .03, 0, g); const a1 = new THREE.Group(); a1.position.y = .06; g.add(a1); part(RB(.06, .24, .06, .02), KM.white, 0, .12, 0, a1); const a2 = new THREE.Group(); a2.position.y = .24; a1.add(a2); part(RB(.05, .2, .05, .02), KM.white, 0, .1, 0, a2); part(new THREE.SphereGeometry(.035, 10, 8), glow('#21d9a0', 2.4), 0, .21, 0, a2, false); a2.rotation.z = -1; a1.rotation.z = .3; props.arm = [a1, a2]; kiosk.add(g); UPG.robot = g; }
  if (has('selfie')) { const g = new THREE.Group(); g.position.set(2.25, 0, .4); g.rotation.y = -.3; part(RB(1.15, 2.0, .1, .05), KM.pink, 0, 1.0, 0, g); const c = cnv(512, 880), x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = emojiFont(190); x.fillText('🍋', 256, 330); x.shadowColor = '#fff'; x.shadowBlur = 20; x.strokeStyle = '#fff'; x.lineWidth = 12;
    for (const s of [-1, 1]) { x.beginPath(); for (let i = 0; i < 4; i++) { x.moveTo(256 + s * 105, 300 + i * 22); x.quadraticCurveTo(256 + s * (170 + i * 14), 230 + i * 30, 256 + s * (215 + i * 8), 260 + i * 40); } x.stroke(); } x.shadowBlur = 0; x.fillStyle = '#fff'; x.font = '900 62px Rubik,Arial,sans-serif'; x.fillText('#Lemon', 256, 620); x.fillText('Lane', 256, 690); x.font = emojiFont(60); x.fillText('📸✨', 256, 790);
    const m = new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true }); m.color.setScalar(1.2); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.72), m); p.position.set(0, 1.02, .056); g.add(p); kiosk.add(g); UPG.selfie = g; }
  props.dancers = []; if (has('kids')) { const g = new THREE.Group(); props.dancers.push(airDancer(-2.25, 2.15, '#ffb000', '#ff4f9a', 0), airDancer(2.25, 2.15, '#2ee6a8', '#7a2cf0', 2.2)); for (const d of props.dancers) { kiosk.remove(d.g); g.add(d.g); } kiosk.add(g); UPG.kids = g; }
  if (has('neon')) { const g = new THREE.Group(); const m = glow('#ff4f9a', 2.6), m2 = glow('#21d9a0', 2.4); const tube = (a, b, mm) => { const d = b.clone().sub(a), L = d.length(); const t = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, L, 8), mm); t.position.copy(a).add(b).multiplyScalar(.5); t.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); g.add(t); };
    for (const s of [-1, 1]) { tube(V3(s * 1.86, .1, .46), V3(s * 1.86, 2.78, .46), m); } tube(V3(-2.12, 3.2, .78), V3(2.12, 3.2, .78), m2); tube(V3(-1.55, .08, .5), V3(1.55, .08, .5), m2);
    const c = cnv(512, 512), x = c.getContext('2d'); x.font = emojiFont(380); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🍋', 256, 270); const lm = new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true }); lm.color.setScalar(1.5); const lp = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), lm); lp.position.set(-1.75, 4.05, -.1); lp.rotation.z = .3; g.add(lp); props.bigLemon = lp; kiosk.add(g); UPG.neon = g; } }
// wacky waving inflatable tube dancers (kids' fun zone upgrade)
function airDancer(x, z, col, col2, ph) { const g = new THREE.Group(); g.position.set(x, 0, z); const segs = [], arms = [];
  part(RB(.7, .45, .7, .08), KM.dark, 0, .225, 0, g); part(new THREE.CylinderGeometry(.24, .26, .08, 20), KM.chrome, 0, .49, 0, g);
  const tm = new THREE.MeshStandardMaterial({ color: col, roughness: .55, emissive: C(col), emissiveIntensity: .12 }), am = new THREE.MeshStandardMaterial({ color: col2, roughness: .55, emissive: C(col2), emissiveIntensity: .12 });
  let par = new THREE.Group(); par.position.y = .5; g.add(par); const N = 7, L = .42;
  for (let i = 0; i < N; i++) { const s = new THREE.Group(); if (i) s.position.y = L; par.add(s); const r = .22 - i * .008; const m = new THREE.Mesh(new THREE.CylinderGeometry(r * .97, r, L + .02, 18, 1, true), tm); m.position.y = L / 2; m.castShadow = true; s.add(m);
    if (i === 4) for (const sd of [-1, 1]) { let ap = new THREE.Group(); ap.position.set(sd * r * .9, L * .6, 0); ap.rotation.z = sd * -1.2; s.add(ap); const ac = []; for (let j = 0; j < 3; j++) { const a = new THREE.Group(); if (j) a.position.y = .3; ap.add(a); const am2 = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, .31, 12, 1, true), am); am2.position.y = .15; a.add(am2); ac.push(a); ap = a; } arms.push({ sd, ch: ac }); }
    if (i === N - 1) { // face + hair
      const fz = r * .92; for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 10), std('#ffffff', { roughness: .3 })); e.position.set(sd * .075, L * .62, fz); s.add(e); const pu = new THREE.Mesh(new THREE.SphereGeometry(.032, 10, 8), std('#111')); pu.position.set(sd * .075, L * .62, fz + .045); s.add(pu); }
      const mo = new THREE.Mesh(new THREE.TorusGeometry(.085, .018, 8, 16, Math.PI), std('#2a0a14')); mo.position.set(0, L * .4, fz + .01); mo.rotation.z = Math.PI; s.add(mo);
      for (let k = 0; k < 7; k++) { const h = new THREE.Mesh(new THREE.ConeGeometry(.05, .26, 8), am); const a = k / 7 * TAU; h.position.set(Math.cos(a) * .1, L + .1, Math.sin(a) * .1); h.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); s.add(h); } }
    segs.push(s); par = s; }
  kiosk.add(g); return { g, segs, arms, ph, flop: rnd(2, 5), fT: 0 }; }
function danceTick(t, dt) { const port = innerWidth < innerHeight; for (const d of props.dancers || []) { d.g.position.x = Math.sign(d.g.position.x || 1) * (port ? 1.9 : 2.25); d.g.position.z = port ? 2.55 : 2.15; d.flop -= dt; if (d.flop < 0 && d.fT <= 0) { d.fT = 1.1; d.flop = rnd(3.5, 6.5); } let f = 0; if (d.fT > 0) { d.fT -= dt; const u = 1 - d.fT / 1.1; f = u < .45 ? Math.sin(u / .45 * Math.PI / 2) : Math.max(0, 1 - (u - .45) / .55 * 1.4); }
    const w = 3.2; d.segs.forEach((s, i) => { const A = .05 + i * .035; s.rotation.z = Math.sin(t * w + i * .7 + d.ph) * A + (i === 2 ? f * 1.5 * (d.ph > 1 ? -1 : 1) : 0) + (i === 3 ? f * .4 : 0); s.rotation.x = Math.cos(t * w * .8 + i * .55 + d.ph) * A * .6; });
    for (const a of d.arms) a.ch.forEach((c, j) => { c.rotation.z = Math.sin(t * 5.2 + j * .9 + d.ph + (a.sd > 0 ? 1.5 : 0)) * (.55 + j * .2); c.rotation.x = Math.cos(t * 3.4 + j + d.ph) * .3; }); } }
function updProps() { DISP.lem.j.scale.y = .3; for (const k of FRUITS) DISP[k].j.scale.y = .3; }
/* ---------- locations ---------- */
const deco = new THREE.Group(); world.add(deco); let seaM = null, fountain = null;
function addM(geo, mat, x, y, z, par = deco, sh = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; par.add(m); return m; }
function tree(x, z, s = 1, kind = 'round') { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); deco.add(g);
  if (kind === 'palm') { for (let i = 0; i < 7; i++) addM(new THREE.CylinderGeometry(.13 - i * .01, .15 - i * .01, .55, 8), std('#a8784a', { roughness: .9 }), Math.sin(i * .3) * .15 * i * .3, .28 + i * .52, 0, g);
    for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(.25, 2.2, 4, 1), std('#3a9a3a', { roughness: .8 })); lf.scale.set(1, 1, .25); lf.position.set(.6, 3.7, 0); const p = new THREE.Group(); p.position.set(0, 0, 0); p.rotation.y = k * TAU / 7; lf.rotation.z = -1.25; lf.position.set(.9, 3.6, 0); lf.castShadow = true; p.add(lf); g.add(p); } return g; }
  addM(new THREE.CylinderGeometry(.13, .18, 1.6, 8), std('#8a5a32', { roughness: .9 }), 0, .8, 0, g); const leaf = std(pick(['#4aa84a', '#5ab84a', '#3a9a4a']), { roughness: .85 });
  for (let i = 0; i < 5; i++) addM(new THREE.IcosahedronGeometry(rnd(.65, .95), 1), leaf, rnd(-.5, .5), 2.1 + rnd(0, .9), rnd(-.5, .5), g); return g; }
function house(x, z, col, roof) { const g = new THREE.Group(); g.position.set(x, 0, z); deco.add(g); const w = rnd(5, 6.4), d = 4.5, h = rnd(3, 3.6);
  addM(new THREE.BoxGeometry(w, h, d), std(col, { roughness: .85 }), 0, h / 2, 0, g); const r = new THREE.Mesh(new THREE.CylinderGeometry(.01, w * .62, 1.8, 4, 1), std(roof, { roughness: .7 })); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, d / w * 1.3); r.position.y = h + .9; r.castShadow = true; g.add(r);
  const winM = new THREE.MeshStandardMaterial({ color: '#bfe6ff', roughness: .1, metalness: .3, emissive: C('#ffcf7a'), emissiveIntensity: 0 }); g.userData.win = winM;
  for (const wx of [-w / 3.2, w / 3.2]) { addM(new THREE.BoxGeometry(.9, .9, .05), winM, wx, h * .6, d / 2 + .02, g, false); addM(new THREE.BoxGeometry(1.05, .08, .1), std('#ffffff'), wx, h * .6 - .5, d / 2 + .05, g, false); }
  addM(new THREE.BoxGeometry(.9, 1.7, .06), std(pick(['#c8503a', '#3a6ac8', '#3a9a5a', '#7a4ac8'])), 0, .85, d / 2 + .03, g, false); return g; }
function lamp(x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); deco.add(g); addM(new THREE.CylinderGeometry(.05, .07, 3.4, 8), std('#2a3a3a', { metalness: .6, roughness: .4 }), 0, 1.7, 0, g); const h = addM(new THREE.SphereGeometry(.18, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: C('#ffcf7a'), emissiveIntensity: 0 }), 0, 3.45, 0, g, false); (deco.userData.lamps = deco.userData.lamps || []).push(h.material); return g; }
function buildLoc() { curLoc = loc().k; for (const c of [...deco.children]) deco.remove(c); deco.userData = {}; seaM = null; fountain = null; const L = loc().k, R = rng(L.length * 31 + 7);
  // the sidewalk the customers walk on
  const sw = addM(new THREE.BoxGeometry(80, .12, 3.4), new THREE.MeshStandardMaterial({ map: L === 'beach' ? woodT : tileT, roughness: .8 }), 0, .06, 3.3, deco, false); sw.material.map.repeat.set(L === 'beach' ? 20 : 20, 1);
  addM(new THREE.BoxGeometry(80, .18, .25), std('#c8c0b0'), 0, .09, 5.1, deco, false);
  addM(new THREE.BoxGeometry(12, .12, 4.4), new THREE.MeshStandardMaterial({ map: plazaT, roughness: .75 }), 0, .06, -.6, deco, false); addM(new THREE.BoxGeometry(12.2, .14, .12), std('#c8c0b0'), 0, .07, -2.86, deco, false);
  addM(new THREE.BoxGeometry(80, .05, 8), std(L === 'beach' ? '#e0c890' : '#4a4e58', { roughness: .9 }), 0, .025, 9.2, deco, false);
  if (L !== 'beach') for (let i = -8; i <= 8; i++) addM(new THREE.BoxGeometry(2.2, .02, .18), std('#fff6d0'), i * 5, .06, 9.2, deco, false);
  ground.material.map = L === 'beach' ? sandT : grassT; ground.material.color.set('#ffffff'); ground.material.needsUpdate = true;
  if (L === 'street') { const cols = ['#ffd8b0', '#bfe0ff', '#ffc8d8', '#d8f0c0', '#fff0b0', '#e0d0ff'], roofs = ['#c8503a', '#5a6a8a', '#8a4a3a', '#3a7a6a'];
    [-17, -10, 9, 16, 23, -24].forEach((x, i) => house(x, -9 - (i % 2) * 1.5, cols[i % cols.length], roofs[i % roofs.length]));
    for (let x = -30; x <= 30; x += 1.2) if (Math.abs(x) > 3.2) { addM(new THREE.BoxGeometry(.1, .8, .06), std('#ffffff'), x, .4, -3.2, deco); } addM(new THREE.BoxGeometry(60, .08, .05), std('#ffffff'), 0, .62, -3.2, deco); addM(new THREE.BoxGeometry(60, .08, .05), std('#ffffff'), 0, .3, -3.2, deco);
    [-12, -7.5, 7.5, 12, 19, -19].forEach(x => tree(x, -4.5 - R() * 2, rnd(.9, 1.2))); [-12, 12, -20, 20].forEach(x => lamp(x, 1.4));
    for (let x = -44; x <= 44; x += 8.5) { house(x + rnd(-1, 1), -21 - R() * 3, cols[(Math.abs(x) | 0) % cols.length], roofs[(Math.abs(x) | 0) % roofs.length]); tree(x + 4, -16 - R() * 3, rnd(1, 1.4)); } }
  if (L === 'park') { for (let i = 0; i < 26; i++) { const x = rnd(-34, 34), z = rnd(-26, -4); if (Math.abs(x) < 4 && z > -9) continue; tree(x, z, rnd(.9, 1.5)); }
    fountain = new THREE.Group(); fountain.position.set(-7, 0, -6); deco.add(fountain); addM(new THREE.CylinderGeometry(1.8, 1.9, .5, 32), std('#d8d0c0'), 0, .25, 0, fountain); const w = addM(new THREE.CylinderGeometry(1.6, 1.6, .05, 32), new THREE.MeshStandardMaterial({ color: '#5ab8e8', roughness: .05, metalness: .3 }), 0, .45, 0, fountain, false); addM(new THREE.CylinderGeometry(.18, .25, 1.4, 12), std('#d8d0c0'), 0, .7, 0, fountain); addM(new THREE.CylinderGeometry(.6, .4, .15, 20), std('#d8d0c0'), 0, 1.4, 0, fountain);
    for (const [x, z, r] of [[5, -5, .3], [9, -7, -.2], [-12, -4, .1]]) { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = r; deco.add(b); addM(new THREE.BoxGeometry(1.8, .08, .5), std('#b8783a'), 0, .5, 0, b); addM(new THREE.BoxGeometry(1.8, .4, .06), std('#b8783a'), 0, .8, -.24, b); for (const s of [-.8, .8]) addM(new THREE.BoxGeometry(.06, .5, .5), std('#333'), s, .25, 0, b); }
    for (let i = 0; i < 40; i++) addM(new THREE.SphereGeometry(.09, 6, 5), std(pick(['#ff5a8a', '#ffd23a', '#ffffff', '#b87aff'])), rnd(-30, 30), .12, rnd(-3, -1.5), deco, false);
    [-9, 9, -18, 18].forEach(x => lamp(x, 1.4)); }
  if (L === 'beach') { seaM = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, transparent: true, vertexShader: 'uniform float t; varying vec2 vU; varying float vH; void main(){ vU = uv; vec3 p = position; float h = sin(p.x*.25 + t*1.2)*.12 + sin(p.y*.4 - t*1.6)*.08; p.z += h; vH = h; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: 'uniform float t; varying vec2 vU; varying float vH; void main(){ vec3 deep = vec3(.05,.35,.6), sh = vec3(.2,.75,.85); float k = smoothstep(.0,.55,vU.y); vec3 c = mix(deep, sh, k); float foam = smoothstep(.93,.99,vU.y + sin(vU.x*60. + t*2.)*.01 + vH*.3); c = mix(c, vec3(1.), foam*.9) + vH*.6; gl_FragColor = vec4(c, 1.); }' });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(300, 60, 120, 40), seaM); sea.rotation.x = -Math.PI / 2; sea.position.set(0, .05, -42); deco.add(sea);
    for (let i = 0; i < 12; i++) { const x = rnd(-30, 30), z = rnd(-11, -4); if (Math.abs(x) < 4) continue; tree(x, z, rnd(.9, 1.2), 'palm'); }
    for (const [x, z, col] of [[-6, -7, '#ff5a5a'], [7, -8, '#3a8aff'], [13, -6, '#ffd23a'], [-13, -8, '#3ac46a']]) { const g = new THREE.Group(); g.position.set(x, 0, z); deco.add(g); addM(new THREE.CylinderGeometry(.03, .03, 2.2, 6), std('#ffffff'), 0, 1.1, 0, g); const c = addM(new THREE.ConeGeometry(1.3, .45, 12, 1, true), std(col, { side: THREE.DoubleSide }), 0, 2.2, 0, g); addM(new THREE.BoxGeometry(.7, .05, 1.8), std(pick(['#ff8ac8', '#8ad8ff', '#fff'])), .9, .04, .3, g, false); }
    const lt = new THREE.Group(); lt.position.set(-17, 0, -10); deco.add(lt); for (const [a, b] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) addM(new THREE.BoxGeometry(.1, 2.4, .1), std('#ffffff'), a, 1.2, b, lt); addM(new THREE.BoxGeometry(1.6, 1.2, 1.6), std('#ff4a3a'), 0, 3, 0, lt); addM(new THREE.ConeGeometry(1.3, .6, 4), std('#ffffff'), 0, 3.9, 0, lt).rotation.y = Math.PI / 4; }
  // clouds
  const cm = new THREE.SpriteMaterial({ map: tex(128, 64, (x) => { for (let i = 0; i < 7; i++) { const g = x.createRadialGradient(20 + i * 15, 36 + Math.sin(i) * 6, 2, 20 + i * 15, 36, 26); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 64); } }), transparent: true, depthWrite: false, fog: false });
  deco.userData.clouds = []; for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(cm.clone()); s.position.set(rnd(-90, 90), rnd(26, 46), rnd(-120, -60)); s.scale.set(rnd(26, 44), rnd(10, 16), 1); deco.add(s); deco.userData.clouds.push(s); } }


/* ---------- people (our Mixamo characters) ---------- */
const PEOPLE = [['remy', 1.76], ['kai', 1.7], ['aj', 1.32], ['ty', 1.4], ['nia', 1.62]], VENDOR = ['rio', 1.62];
const SRC = {}; let srcReady = 0; [...PEOPLE, VENDOR].forEach(([k]) => loadMix('lib/chars/' + k + '.glb').then(s => { if (s) { SRC[k] = s; srcReady++; } }));
const FREE = {}, walkers = []; let vendor = null;
const FWD = V3(0, .1, 1).normalize(), _v = V3(), _p = V3();
const GY = .12; // everyone walks on the plaza / sidewalk (12 cm above the grass)
function getRig(k, h) { const f = FREE[k]; if (f && f.length) { const m = f.pop(); world.add(m.holder); return m; } const m = new MixRig(SRC[k], h); m.k = k; m.holder.traverse(o => { if (o.isMesh) { o.castShadow = true; } }); world.add(m.holder); return m; }
function freeRig(m) { world.remove(m.holder); (FREE[m.k] = FREE[m.k] || []).push(m); }
// planted-foot gait: the stance foot slides back exactly as fast as the body moves, so feet don't skate
function legs(m, ph, amp, d) { const sc = m.hipsH / .95, L = .52 * sc;
  for (const [sd, o] of [['Left', 0], ['Right', .5]]) { const u = ((ph + o) % 1 + 1) % 1; let z, y;
    if (u < .5) { z = L / 2 - (u / .5) * L; y = 0; } else { const s = (u - .5) / .5, e = s * s * (3 - 2 * s); z = -L / 2 + e * L; y = Math.sin(s * Math.PI) * .1 * sc; }
    const hip = m.restP[sd + 'UpLeg'].clone().add(d); m.legIK(sd, hip, V3(m.restP[sd + 'Foot'].x * .9, m.ankleH + y * amp, z * amp + .02), FWD); m.set(sd + 'Foot', m.restW[sd + 'Foot']); } }
const dir = (x, y, z) => V3(x, y, z).normalize();
function poseWalker(w, dist, dt) { const m = w.mx, sc = m.hipsH / .95; w.ph += dist / (2 * .52 * sc); const amp = w.mv, s = Math.sin(w.ph * TAU);
  const d = V3(0, (-.04 + Math.cos(w.ph * TAU * 2) * .018) * amp - (1 - amp) * .015, 0); m.hips(d); legs(m, w.ph, amp, d);
  const idle = 1 - amp, t = performance.now() / 1000 + w.seed;
  m.aim('Spine', 'Spine1', dir(Math.sin(t * .9) * .03 * idle, 1, .04));
  m.aim('LeftArm', 'LeftForeArm', dir(.14, -1, -s * .42 * amp)); m.aim('LeftForeArm', 'LeftHand', dir(.05, -1, .25 - s * .35 * amp));
  if (w.phoneLow) { m.aim('RightArm', 'RightForeArm', dir(-.2, -.78, .58)); m.aim('RightForeArm', 'RightHand', dir(.18, .3, .93)); m.aim('LeftArm', 'LeftForeArm', dir(.2, -.8, .55)); m.aim('LeftForeArm', 'LeftHand', dir(-.25, .3, .92)); }
  else if (w.phone) { m.aim('RightArm', 'RightForeArm', dir(-.35, .25, .9)); m.aim('RightForeArm', 'RightHand', dir(.25, .85, -.2)); }
  else if (w.cup) { const sip = w.sip > 0 ? 1 : 0; m.aim('RightArm', 'RightForeArm', dir(-.12, -.9, .35 + sip * .2)); m.aim('RightForeArm', 'RightHand', sip ? dir(.25, .9, .25) : dir(-.05, .35, .95)); }
  else if (w.st === 'wait' && w.pat / w.pat0 < .3) { m.aim('RightArm', 'RightForeArm', dir(-.3, -.75, .55)); m.aim('RightForeArm', 'RightHand', dir(.9, .1, .3)); m.aim('LeftArm', 'LeftForeArm', dir(.3, -.75, .55)); m.aim('LeftForeArm', 'LeftHand', dir(-.9, .15, .3)); }
  else { m.aim('RightArm', 'RightForeArm', dir(-.14, -1, s * .42 * amp)); m.aim('RightForeArm', 'RightHand', dir(-.05, -1, .25 + s * .35 * amp)); }
  if (w.phoneLow) m.aim('Neck', 'Head', dir(0, .7, .7)); else if (w.st === 'wait' || w.st === 'crowd') m.aim('Neck', 'Head', dir(Math.sin(t * .7) * .14, 1, .1)); m.apply();
  const hb = m.B.RightHand; if (w.cup) { hb.getWorldPosition(_v); w.cup.position.copy(_v).add(V3(0, -.03, 0)); w.cup.rotation.y = w.yaw; }
  if (w.phone) { hb.getWorldPosition(_v); if (w.phoneLow) { w.phone.position.copy(_v).add(V3(Math.sin(w.yaw) * .05, .04, Math.cos(w.yaw) * .05)); w.phone.rotation.set(0, w.yaw, 0); w.phone.rotateX(-1.1); } else { w.phone.position.copy(_v).add(V3(0, .06, 0)); w.phone.rotation.set(0, w.yaw + Math.PI, 0); } } }
function poseVendor(dt) { const m = vendor; if (!m) return; const t = G.vt += dt; m.hips(V3(Math.sin(t * .8) * .01, 0, 0)); legs(m, 0, 0, V3());
  const mk = G.mixA, sv = G.serveA; m.aim('Spine', 'Spine1', dir(0, 1, .08 + (sv > 0 || mk > 0 ? .18 : 0)));
  if (sv > 0) { const reach = ease(clamp(1 - sv / .45, 0, 1)); m.aim('RightArm', 'RightForeArm', dir(-.2, -.45 + reach * .25, .75)); m.aim('RightForeArm', 'RightHand', dir(-.1, -.05 + reach * .15, 1)); m.aim('LeftArm', 'LeftForeArm', dir(.2, -.95, .25)); m.aim('LeftForeArm', 'LeftHand', dir(-.2, -.5, .85)); }
  else if (mk > 0) { const p = Math.sin(t * 16) * .15, sx = G.mixX; m.aim('RightArm', 'RightForeArm', dir(-.25 + sx * .3, -.55, .6)); m.aim('RightForeArm', 'RightHand', dir(sx * .5, -.35 + p, .8)); m.aim('LeftArm', 'LeftForeArm', dir(.3, -.6, .55)); m.aim('LeftForeArm', 'LeftHand', dir(-.3, -.3, .85)); }
  else { m.aim('RightArm', 'RightForeArm', dir(-.15, -.95, .25)); m.aim('RightForeArm', 'RightHand', dir(.2, -.5, .85)); m.aim('LeftArm', 'LeftForeArm', dir(.15, -.95, .25)); m.aim('LeftForeArm', 'LeftHand', dir(-.2, -.5, .85)); }
  if (G.happyV > 0) { G.happyV -= dt; m.aim('RightArm', 'RightForeArm', dir(-.5, .8, .2)); m.aim('RightForeArm', 'RightHand', dir(-.1, 1, .1)); }
  m.apply(); }
const phoneG = new THREE.BoxGeometry(.075, .15, .012), phoneM = std('#1a1a22', { roughness: .3, metalness: .5 }), phoneGlowM = new THREE.MeshStandardMaterial({ color: '#223', emissive: C('#7ac8ff'), emissiveIntensity: 1.4, roughness: .3 });
const starM = emo('✨');

/* ================= GAME STATE ================= */
const G = { state: 'load', t: 0, fc: null, spawnAcc: 0, slots: [], cup: null, combo: 0, mixA: 0, mixX: 0, serveA: 0, vt: 0, happyV: 0, day: null, endT: 0, amb: 0, pouring: 0, fever: 0, feverT: 0, evT: 0, cfg: null, money: 0 };
const DAYLEN = 60, LANE = [3.0, 3.75], EDGE = 16;
function newDayStats() { return { served: 0, rev: 0, tips: 0, left: 0, fol0: S.fol, best: 0, perfect: 0, fevers: 0, revs: [] }; }
function spawnWalker(shopper, inf = false, key = null) { const ks = PEOPLE.filter(([k]) => SRC[k] && (!inf || k === 'nia')); if (!ks.length) return null; if (walkers.length >= 26 && !shopper) return null;
  const kidsK = ks.filter(x => x[0] === 'aj' || x[0] === 'ty'); const [k, h] = (key && ks.find(x => x[0] === key)) || (shopper && !inf && has('kids') && kidsK.length && Math.random() < .45 ? pick(kidsK) : pick(ks)), dirx = Math.random() < .5 ? 1 : -1, m = getRig(k, h), z = LANE[dirx > 0 ? 0 : 1] + rnd(-.15, .15);
  const w = { mx: m, x: -dirx * (shopper ? rnd(6.5, 8) : EDGE), z, dx: dirx, spd: shopper ? rnd(1.55, 1.8) : rnd(1.1, 1.45), mv: 1, ph: rnd(0, 1), seed: rnd(0, 50), st: 'walk', shopper, decided: !shopper, yaw: dirx * Math.PI / 2, bub: null, bubT: 0, cup: null, sip: 0, pat: 0, pat0: 1, slot: -1, inf, ord: null, el: null, phone: null };
  if (inf) { w.phone = new THREE.Mesh(phoneG, phoneM); world.add(w.phone); w.star = new THREE.Sprite(starM); w.star.scale.set(.4, .4, 1); world.add(w.star); }
  m.holder.position.set(w.x, GY, w.z); walkers.push(w); if (shopper) claim(w); return w; }
function bubble(w, e, t = 2) { if (!w.bub) { w.bub = new THREE.Sprite(emo(e)); w.bub.scale.set(.5, .5, 1); world.add(w.bub); } w.bub.material = emo(e); w.bub.visible = true; w.bubT = t; }
function removeWalker(w) { freeRig(w.mx); for (const o of [w.bub, w.cup, w.phone, w.star]) if (o) world.remove(o); if (w.el) w.el.remove(); walkers.splice(walkers.indexOf(w), 1); }
const freeSlot = () => { const n = nSlots(), c = []; for (let i = 0; i < n; i++) if (!G.slots[i]) c.push(i); return c.length ? pick(c) : -1; };
function claim(w) { const i = freeSlot(); if (i < 0) { w.shopper = false; return; } w.st = 'go'; w.slot = i; G.slots[i] = w; w.ord = makeOrder(w.inf); w.pat0 = w.pat = G.cfg.pat * (w.inf ? .55 : 1) * rnd(.92, 1.08); }
function makeOrder(inf) { const o = { lem: 1, fruit: null, ice: 0, boba: 0, soda: 0 }, temp = G.fc.at; const fr = FRUITS.filter(unl);
  if (fr.length && Math.random() < (inf ? 1 : .6)) o.fruit = pick(fr); if (Math.random() < (inf ? .8 : iceChance(temp))) o.ice = 1;
  if (unl('boba') && Math.random() < (inf ? .7 : .38)) o.boba = 1; if (unl('soda') && Math.random() < (inf ? .6 : .32)) o.soda = 1; return o; }
const same = (a, b) => !!a && !!b && !!a.lem === !!b.lem && (a.fruit || null) === (b.fruit || null) && !!a.ice === !!b.ice && !!a.boba === !!b.boba && !!a.soda === !!b.soda;
function stepWalkers(dt) { const fz = G.fever > 0; for (const w of [...walkers]) { const m = w.mx; let tx = w.x + w.dx * 5, tz = w.z, want = w.spd;
    if (w.bubT > 0) { w.bubT -= dt; if (w.bubT <= 0 && w.bub) w.bub.visible = false; }
    if (w.sip > 0) w.sip -= dt; else if (w.cup && Math.random() < dt * .25) w.sip = .9;
    if (w.st === 'walk') { if (Math.abs(w.x) > EDGE + 1 && Math.sign(w.x) === w.dx) { removeWalker(w); continue; } }
    else if (w.st === 'watch' || w.st === 'film') { tx = w.x; tz = w.z; want = 0; }
    else if (w.st === 'crowd') { tx = w.cx; tz = w.cz; const dd = Math.hypot(tx - w.x, tz - w.z); want = dd > .05 ? Math.min(w.spd, dd * 2.5 + .3) : 0; }
    else if (w.st === 'go' || w.st === 'wait') { const q = slotPos(w.slot); tx = q.x; tz = q.z; const dd = Math.hypot(tx - w.x, tz - w.z); want = dd > .05 ? Math.min(w.spd, dd * 2.5 + .3) : 0; if (dd < .06 && w.st === 'go') { w.st = 'wait'; orderEl(w); }
      if (w.st === 'wait' && G.state === 'day' && !fz) { w.pat -= dt; if (w.pat <= 0) leaveAngry(w); } }
    else if (w.st === 'leave') { tx = w.dx * (EDGE + 3); tz = w.z0; if (Math.abs(w.z - w.z0) > .1) tx = w.x + w.dx * 1.2; if (Math.abs(w.x) > EDGE + 1) { removeWalker(w); continue; } }
    const ddx = tx - w.x, ddz = tz - w.z, dl = Math.hypot(ddx, ddz); let mv = 0, moved = 0;
    if (dl > .02 && want > 0) { moved = Math.min(dl, want * dt); w.x += ddx / dl * moved; w.z += ddz / dl * moved; mv = 1; const yaw = Math.atan2(ddx, ddz); let dy = yaw - w.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; w.yaw += dy * Math.min(1, dt * 8); }
    else if (w.st === 'wait' || w.st === 'crowd') { let dy = Math.PI - w.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; w.yaw += dy * Math.min(1, dt * 6); }
    w.mv = lerp(w.mv, mv, Math.min(1, dt * 8)); m.holder.position.set(w.x, GY, w.z); m.holder.rotation.y = w.yaw; poseWalker(w, moved, dt);
    if ((w.bub && w.bub.visible) || w.star || w.el) { const hb = m.B.Head; hb.getWorldPosition(_v); if (w.bub && w.bub.visible) w.bub.position.set(_v.x, _v.y + .42, _v.z); if (w.star) { w.star.position.set(_v.x + .22, _v.y + .25, _v.z); }
      if (w.el) { _p.set(_v.x, _v.y + .28 + (w.slot % 2) * .42, _v.z).project(camera); w.el.style.left = clamp((_p.x * .5 + .5) * innerWidth, w.el.offsetWidth / 2 + 6, innerWidth - w.el.offsetWidth / 2 - 6).toFixed(1) + 'px'; w.el.style.top = ((-_p.y * .5 + .5) * innerHeight).toFixed(1) + 'px'; const f = clamp(w.pat / w.pat0, 0, 1); w.pi.style.width = (f * 100).toFixed(1) + '%'; w.pi.style.background = fz ? '#ffd60a' : f > .5 ? '#21d9a0' : f > .25 ? '#ffb000' : '#ff3a5a'; } } } }
function ordHTML(w) { const o = w.ord; const ks = ORDER_K.filter(k => k === 'lem' ? o.lem : FRUITS.includes(k) ? o.fruit === k : o[k]);
  return (w.inf ? `<div class="tag">⭐ VIP · ×3</div>` : '') + `<div class="oc">${ks.map(k => `<span class="ch" style="--c:${ING[k].c}">${ING[k].e}</span>`).join('')}</div><div class="pt"><i></i></div>`; }
function orderEl(w) { const el = document.createElement('div'); el.className = 'ord' + (w.inf ? ' inf' : ''); el.innerHTML = ordHTML(w);
  w.pi = el.querySelector('.pt i'); el.onclick = () => serveTo(w); $('orders').appendChild(el); w.el = el; markOrders(); if (!S.tut) tutStep(); }
function dropOrder(w) { if (w.el) { w.el.remove(); w.el = null; } if (w.slot >= 0 && G.slots[w.slot] === w) G.slots[w.slot] = null; w.slot = -1; }
function leaveAngry(w) { dropOrder(w); w.st = 'leave'; w.z0 = LANE[w.dx > 0 ? 0 : 1]; bubble(w, '😤', 2); G.day.left++; G.combo = 0; showCombo(); S.fol = Math.max(0, S.fol - (w.inf ? 10 : 1)); addFever(-.25);
  G.day.revs.push({ s: 1, inf: w.inf }); popAt(w, '😤', 'bad'); A.tone(220, .2, 'sawtooth', .04); A.tone(165, .3, 'sawtooth', .04, .12); hud(); }

/* ---------- hands-on mixing ---------- */
function newCup() { const lo = rnd(.52, .74), c = { fill: 0, lo, hi: lo + G.cfg.band, lem: 0, perfect: 0, fruit: null, ice: 0, boba: 0, soda: 0 }; if (has('robot')) { c.fill = (c.lo + c.hi) / 2; c.lem = 1; c.perfect = 1; } return c; }
function pourStart() { if (G.state !== 'day') return; A.ac(); if (!G.cup) G.cup = newCup(); const c = G.cup; if (c.lem && c.fill >= c.lo) { return; } G.pouring = 1; G.pourT = performance.now(); G.mixX = -.6; }
let pourAcc = 0;
function pourTick() { const c = G.cup; if (!G.pouring || !c) return; const now = performance.now(), dt = Math.min(.25, (now - G.pourT) / 1000); G.pourT = now; c.fill += dt / 1.05; G.mixA = .2; pourAcc += dt; if (pourAcc > .07) { pourAcc = 0; A.noise(.08, 'lowpass', 500 + c.fill * 900, 1, .05); }
  if (c.fill >= 1) { G.pouring = 0; spill(); return; } drawCup(); }
function pourEnd() { if (!G.pouring) return; pourTick(); if (!G.pouring) return; G.pouring = 0; const c = G.cup; if (!c) return;
  if (c.fill < c.lo) { pop2(T('עוד קצת…', 'A bit more…'), 'mid'); A.tone(440, .06, 'sine', .03); }
  else if (c.fill <= c.hi) { c.lem = 1; c.perfect = 1; pop2('PERFECT! ✨', 'perf'); [1047, 1319, 1568].forEach((f, i) => A.tone(f, .09, 'triangle', .05, i * .05)); try { navigator.vibrate && navigator.vibrate(15); } catch (e) { } }
  else { c.lem = 1; c.perfect = 0; pop2(T('כמעט! 👌', 'Almost! 👌'), 'ok'); A.tone(660, .08, 'triangle', .04); }
  renderBar(); markOrders(); }
function spill() { pop2(T('💦 נשפך!', '💦 Spilled!'), 'bad'); A.noise(.4, 'lowpass', 1400, 1, .1); A.tone(180, .2, 'sine', .05); FX.emit(V3(0, CT + .35, .3), V3(0, .5, .6), [2.6, 2.4, .6], .06, .6, 9); for (let i = 0; i < 14; i++) FX.emit(V3(rnd(-.1, .1), CT + .3, .3), V3(rnd(-1, 1), rnd(.5, 1.5), rnd(0, 1)), [2.4, 2.2, .5], .04, .7, 8);
  G.cup = newCup(); renderBar(); markOrders(); }
function tapIng(k) { if (G.state !== 'day') return; A.ac(); if (k === 'lem') return; if (!G.cup) G.cup = newCup(); const c = G.cup;
  if (ING[k].fruit) { c.fruit = c.fruit === k ? null : k; A.noise(.12, 'lowpass', 700, 2, .09); A.tone(330, .06, 'sine', .04); G.mixX = -.3; }
  else { c[k] = c[k] ? 0 : 1; if (k === 'ice') { [1400, 1100, 1700].forEach((f, i) => A.tone(f, .05, 'sine', .05, i * .05)); } else if (k === 'boba') { [500, 620, 560].forEach((f, i) => A.tone(f, .05, 'triangle', .05, i * .05)); } else A.noise(.35, 'highpass', 5000, 1, .05); G.mixX = .4; }
  G.mixA = .35; FX.emit(V3(G.mixX, CT + .45 + .12, .1), V3(rnd(-.4, .4), rnd(.6, 1.2), rnd(0, .5)), [2.4, 2.2, .6], .04, .5, 6); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { }
  renderBar(); markOrders(); }
function trashCup() { if (!G.cup) return; G.cup = null; A.noise(.15, 'bandpass', 1200, 1, .05); renderBar(); markOrders(); }
function markOrders() { for (const w of walkers) if (w.el) w.el.classList.toggle('ok', same(G.cup, w.ord)); }
function serveBest() { if (!G.cup || !G.cup.lem) { highlightLem(); return; } const ms = G.slots.filter(w => w && w.st === 'wait' && same(G.cup, w.ord)); if (!ms.length) { pop2(T('🤔 אף אחד לא הזמין את זה', '🤔 Nobody ordered this'), 'bad'); A.tone(180, .15, 'square', .03); G.slots.forEach(w => { if (w && w.el) { w.el.classList.remove('shk'); void w.el.offsetWidth; w.el.classList.add('shk'); } }); return; }
  ms.sort((a, b) => a.pat / a.pat0 - b.pat / b.pat0); serveTo(ms[0]); }
function serveTo(w) { if (G.state !== 'day' || w.st !== 'wait') return; A.ac(); if (!G.cup || !same(G.cup, w.ord)) { if (w.el) { w.el.classList.remove('shk'); void w.el.offsetWidth; w.el.classList.add('shk'); } A.tone(180, .15, 'square', .03); if (!G.cup || !G.cup.lem) highlightLem(); return; }
  const o = G.cup, d = G.day, f = clamp(w.pat / w.pat0, 0, 1), fast = f > .5 || G.fever > 0; G.combo = fast ? G.combo + 1 : 0; if (G.combo > d.best) d.best = G.combo;
  const mult = (G.fever > 0 ? 2 : 1) * (w.inf ? 3 : 1) * (G.viralT > 0 ? 1.5 : 1), price = priceOf(o) * mult; const tip = f > .3 || G.fever > 0 ? priceOf(o) * (.05 + .22 * f + (o.perfect ? .1 : 0)) * (1 + Math.min(G.combo, 10) * .06) * (1 + (has('lounge') ? .25 : 0) + (has('lights') ? .1 : 0)) * mult * (G.goldT > 0 ? 2 : 1) : 0;
  G.money += price + tip; S.money += price + tip; d.rev += price; d.tips += tip; d.served++; S.stats.sold++; if (o.perfect) { d.perfect++; S.stats.perfect++; }
  const stars = f > .66 || G.fever > 0 ? 5 : f > .4 ? 4 : 3; d.revs.push({ s: stars, inf: w.inf }); let fol = stars >= 4 ? (has('selfie') ? 2 : 1) : 0; if (w.inf) fol = Math.round(20 + S.fol * .1); S.fol += fol;
  addFever((fast ? .12 : .04) + (o.perfect ? .05 : 0) + (w.inf ? .3 : 0));
  dropOrder(w); w.st = 'leave'; w.z0 = LANE[w.dx > 0 ? 0 : 1]; w.cup = cupMesh(); tintCup(w.cup, o); world.add(w.cup); bubble(w, stars === 5 ? pick(['😍', '🤩', '😋']) : stars === 4 ? '😋' : '🙂', 2.2);
  G.cup = has('robot') ? newCup() : null; G.serveA = .45; if (stars === 5) G.happyV = .6;
  popAt(w, '+' + fm(price), G.fever > 0 ? 'fev' : ''); if (tip > .005) setTimeout(() => popAt(w, '+' + fm(tip) + ' 💛', 'tip', .25), 200);
  if (w.inf) { msg('⭐ VIP ' + T('מרוצה! +', 'happy! +') + fol + ' ❤️', 2000); FX.burst(V3(w.x, 2, w.z), 60, CONFETTI, 3, .05, 1.4, 4); A.voice('yay', 1.3); }
  A.tone(1568, .08, 'square', .03); A.tone(2093, .25, 'sine', .05, .06); A.noise(.05, 'highpass', 6000, 1, .03); if (G.combo >= 2) [784, 988, 1175, 1568].slice(0, Math.min(4, G.combo)).forEach((fq, i) => A.tone(fq, .1, 'triangle', .05, .1 + i * .06));
  showCombo(true); renderBar(); markOrders(); hud(); if (!S.tut) { S.tut = 1; S.save(); toast(T('🔥 מעולה! הגשה מהירה ממלאת את ה-FEVER', '🔥 Great! Fast serves fill FEVER'), 2600); } }
function showCombo(b) { const el = $('combo'); el.hidden = G.combo < 2; if (G.combo >= 2) { el.textContent = '🔥 COMBO ×' + G.combo; if (b) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } } }
function highlightLem() { const b = document.querySelector('.ib[data-k="lem"]'); if (b) { b.classList.add('hint'); setTimeout(() => b.classList.remove('hint'), 1600); } }
let tutN = 0; function tutStep() { if (tutN++) return; toast(T('👆 מחזיקים את 🍋 עד הקו הירוק בכוס, מוסיפים מה שבבועה ולוחצים ✅', '👆 Hold 🍋 until the green line, add what the bubble shows, tap ✅'), 5600); highlightLem(); }

/* ---------- FEVER & surprises ---------- */
function addFever(v) { if (G.fever > 0 || G.state !== 'day') return; G.feverT = clamp(G.feverT + v * (has('neon') ? 1.3 : 1), 0, 1); if (G.feverT >= 1) startFever(); feverBar(); }
function startFever() { G.fever = has('freezer') ? 10 : 7.5; G.feverT = 0; G.day.fevers++; $('fever').hidden = false; msg('🌟 FEVER ×2!', 1600); MUS.sting('win'); A.voice('yay', 1.4); FX.burst(V3(0, 2.6, .8), 90, CONFETTI, 3.4, .05, 1.6, 4); if (E.bloom) E.bloom.strength = .42; feverBar(); }
function endFever() { G.fever = 0; $('fever').hidden = true; if (E.bloom) E.bloom.strength = .32; feverBar(); }
function feverBar() { $('fvI').style.width = (G.fever > 0 ? G.fever / (has('freezer') ? 10 : 7.5) * 100 : G.feverT * 100).toFixed(1) + '%'; $('fvB').classList.toggle('on', G.fever > 0); }
const EVS = [
  { k: 'rush', min: 2, run() { msg('🚌 ' + T('אוטובוס הגיע! לחץ!', 'Bus just arrived! Rush!'), 1800); let n = 0; for (let i = 0; i < 4; i++) setTimeout(() => { if (G.state === 'day' && freeSlot() >= 0) spawnWalker(true); }, 250 + i * 450); A.tone(300, .15, 'square', .04); A.tone(300, .15, 'square', .04, .25); } },
  { k: 'vip', min: 4, ok: () => freeSlot() >= 0, run() { if (spawnWalker(true, true)) msg('⭐ VIP ' + T('בדרך – משלם ×3!', 'incoming – pays ×3!'), 1800); } },
  { k: 'change', min: 3, ok: () => G.slots.some(w => w && w.st === 'wait'), run() { const ws = G.slots.filter(w => w && w.st === 'wait' && !w.inf); if (!ws.length) return; const w = pick(ws), o = w.ord; const opts = ['ice', ...(unl('boba') ? ['boba'] : []), ...(unl('soda') ? ['soda'] : []), ...FRUITS.filter(unl).map(k => 'f:' + k)];
      const ch = pick(opts); if (ch.startsWith('f:')) { const k = ch.slice(2); o.fruit = o.fruit === k ? null : k; } else o[ch] = o[ch] ? 0 : 1; w.pat = Math.min(w.pat0, w.pat + 3); if (w.el) { w.el.innerHTML = ordHTML(w); w.pi = w.el.querySelector('.pt i'); w.el.classList.remove('chg'); void w.el.offsetWidth; w.el.classList.add('chg'); } bubble(w, '🔄', 1.6); pop2(T('🔄 שינה את ההזמנה!', '🔄 Changed the order!'), 'mid'); markOrders(); A.tone(520, .08, 'triangle', .05); A.tone(390, .1, 'triangle', .05, .08); } },
  { k: 'gold', min: 6, run() { G.goldT = 6; msg('💰 ' + T('6 שניות של טיפים כפולים!', '6 seconds of double tips!'), 1800); } }];
function eventTick(dt) { if (S.level < 2 || G.t > .9) return; G.evT -= dt; if (G.evT > 0) return; G.evT = rnd(12, 17); const ok = EVS.filter(e => S.level >= e.min && (!e.ok || e.ok())); if (ok.length) pick(ok).run(); }

/* ---------- influencer promotion ---------- */
const promoCost = () => 25 + S.level * 5;
const VIRAL = 25;
function startCine() { G.cine = { t: 0, ph: 0, v: 300 + Math.floor(Math.random() * 400) }; for (const id of ['bar', 'fvB', 'hud', 'clockBar']) show(id, 0); show('cine', 1); $('cineSkip').textContent = T('דלג ⏭', 'Skip ⏭');
  const inf = spawnWalker(false, true); if (inf) { inf.x = 1.45; inf.z = 2.35; inf.st = 'film'; inf.yaw = 0; inf.mv = 0; G.cine.inf = inf; }
  cineCap('📱 ' + T('משפיענית מצלמת סטורי בבר שלך!', 'An influencer is filming a story at your bar!')); A.tone(660, .1, 'sine', .05); A.tone(990, .14, 'sine', .05, .1); MUS.level(2); }
function cineCap(t) { const c = $('cineCap'); c.textContent = t; c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); }
function cineTick(dt) { const c = G.cine; if (!c) return; c.t += dt; c.v += Math.floor(dt * (c.t < 2.8 ? 900 : 2600) * rnd(.6, 1.4)); $('cineV').textContent = c.v.toLocaleString('en-US');
  if (Math.random() < dt * 9) heart(); if (c.ph === 0 && c.t > 2.8) { c.ph = 1; cineCap('📲 ' + T('כל העיר רואה את הסטורי!', 'The whole town sees the story!'));
    const order = ['remy', 'aj', 'kai', 'ty', 'nia', 'kai', 'remy']; for (let i = 0; i < 7; i++) { const w = spawnWalker(false, false, order[i]); if (!w) break; const port = innerWidth < innerHeight; w.x = (port ? -2.6 + i * .87 : -4.2 + i * 1.4) + rnd(-.2, .2); w.z = LANE[i % 2] + rnd(-.1, .1); w.st = 'watch'; w.yaw = rnd(-.5, .5); w.mv = 0; w.phone = new THREE.Mesh(phoneG, phoneGlowM); world.add(w.phone); w.phoneLow = 1; setTimeout(() => bubble(w, pick(['😍', '🤩', '🍋', '❤️', '😮'])), 300 + i * 160); (c.watch = c.watch || []).push(w); }
    A.tone(1200, .05, 'sine', .04); [0, 1, 2, 3].forEach(i => A.tone(1500 + i * 120, .04, 'sine', .03, .2 + i * .15)); }
  if (c.ph === 1 && c.t > 5.6) { c.ph = 2; cineCap('🏃 ' + T('כולם רצים לבר!', 'Everyone rushes to the bar!')); for (const w of c.watch || []) { w.phoneLow = 0; if (w.phone) { world.remove(w.phone); w.phone = null; } w.st = 'crowd'; w.spd = rnd(1.7, 2.1); w.cx = rnd(-1.8, 1.8); w.cz = rnd(2.2, 2.9); G.rushQ.push(w); } c.watch = []; A.voice('yay', 1.3); }
  if (c.t > 6.9) endCine(); }
function endCine() { const c = G.cine; if (!c) return; G.cine = null; show('cine', 0); for (const id of ['bar', 'fvB', 'hud', 'clockBar']) show(id, 1); $('hearts').innerHTML = '';
  for (const w of c.watch || []) if (w.st === 'watch') { w.phoneLow = 0; if (w.phone) { world.remove(w.phone); w.phone = null; } w.st = 'crowd'; w.spd = rnd(1.7, 2.1); w.cx = rnd(-1.8, 1.8); w.cz = rnd(2.2, 2.9); G.rushQ.push(w); }
  if (!c.watch) for (let i = 0; i < 6; i++) { const w = spawnWalker(false, false, ['remy', 'aj', 'kai', 'ty', 'nia', 'kai'][i]); if (!w) break; w.x = (i % 2 ? 1 : -1) * rnd(5, 8); w.st = 'crowd'; w.spd = rnd(1.7, 2.1); w.cx = rnd(-1.8, 1.8); w.cz = rnd(2.2, 2.9); G.rushQ.push(w); }
  if (c.inf && c.inf.st === 'film') { c.inf.shopper = true; claim(c.inf); if (c.inf.st !== 'go') { c.inf.st = 'leave'; c.inf.z0 = LANE[0]; } }
  const fol = 12 + S.level * 3; S.fol += fol; G.viralT = VIRAL; msg('🔥 VIRAL! +' + fol + ' ❤️', 1800); FX.burst(V3(0, 2.6, 1.2), 80, CONFETTI, 3.2, .05, 1.5, 4); MUS.level(3); hud(); }
$('cineSkip').onclick = () => { A.ac(); endCine(); };
function heart() { const h = document.createElement('i'); h.textContent = pick(['❤️', '💛', '😍', '🍋', '🔥', '💖']); h.style.left = rnd(62, 92) + '%'; h.style.animationDuration = rnd(1.4, 2.2) + 's'; $('hearts').appendChild(h); setTimeout(() => h.remove(), 2300); }
function rushTick() { while (G.rushQ.length && freeSlot() >= 0) { const w = G.rushQ.shift(); if (!w || walkers.indexOf(w) < 0) continue; w.shopper = true; claim(w); } }

/* ================= UI ================= */
function cupSVG(c) { const col = c && (c.fill > 0) ? (c.fruit ? ING[c.fruit].col : '#ffe14a') : null; const top = 22, bot = 100, H = bot - top; const lvl = c ? bot - H * clamp(c.fill, 0, 1) : bot;
  let s = `<defs><clipPath id="cc"><path d="M14 22 L70 22 L64 100 L20 100 Z"/></clipPath></defs><g clip-path="url(#cc)"><rect x="0" y="0" width="84" height="106" fill="rgba(255,255,255,.16)"/>`;
  if (c && !c.lem) { const y1 = bot - H * c.hi, y2 = bot - H * c.lo; s += `<rect x="0" y="${y1}" width="84" height="${y2 - y1}" fill="#21d9a0" opacity=".45"/><line x1="0" x2="84" y1="${y1}" y2="${y1}" stroke="#21d9a0" stroke-width="2" stroke-dasharray="4 3"/><line x1="0" x2="84" y1="${y2}" y2="${y2}" stroke="#21d9a0" stroke-width="2" stroke-dasharray="4 3"/>`; }
  if (col) s += `<rect x="0" y="${lvl}" width="84" height="${bot - lvl + 6}" fill="${col}" opacity=".95"/>` + (c.soda ? [20, 34, 48, 60, 28, 54].map((x, i) => `<circle cx="${x}" cy="${Math.max(lvl + 6, 44 + (i * 13) % 46)}" r="${2 + i % 3}" fill="#fff" opacity=".8"/>`).join('') : '');
  if (c && c.boba) s += [24, 32, 40, 48, 56, 28, 36, 44, 52].map((x, i) => `<circle cx="${x}" cy="${i < 5 ? 94 : 87}" r="4.2" fill="#3a2414"/>`).join('');
  if (c && c.ice) s += [[24, 40, 12], [42, 36, -10], [56, 46, 20], [32, 54, 5]].map(([x, y, r]) => `<rect x="${x}" y="${Math.max(y, lvl - 6)}" width="13" height="13" rx="3" fill="#e8f8ff" opacity=".9" stroke="#bfe6ff" transform="rotate(${r} ${x + 6} ${y + 6})"/>`).join('');
  s += `</g><path d="M14 22 L70 22 L64 100 L20 100 Z" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`;
  if (c && c.lem) s += `<path d="M10 20 Q42 4 74 20 Z" fill="rgba(255,255,255,.55)" stroke="#fff" stroke-width="2.5"/><rect x="46" y="0" width="5" height="34" rx="2" fill="#ff4f9a" transform="rotate(12 48 20)"/>` + (c.perfect ? `<text x="18" y="16" font-size="16">✨</text>` : '');
  if (c && c.fruit) s += `<text x="66" y="30" font-size="22" text-anchor="middle">${ING[c.fruit].e}</text>`; if (!c || c.fill <= 0) s += `<text x="42" y="66" font-size="12" font-weight="800" fill="#fff" text-anchor="middle">${T('החזק 🍋', 'hold 🍋')}</text>`; return s; }
function drawCup() { $('cupSvg').innerHTML = cupSVG(G.cup); }
function renderBar() { const c = G.cup; drawCup(); const ks = ORDER_K.filter(unl);
  $('ings').innerHTML = ks.map(k => { const on = c && (k === 'lem' ? c.lem : ING[k].fruit ? c.fruit === k : c[k]); return `<button class="ib${on ? ' on' : ''}${k === 'lem' ? ' hold' : ''}" data-k="${k}"><b>${ING[k].e}</b>${k === 'lem' ? `<i class="hb">${T('החזק', 'HOLD')}</i>` : ''}<span>${ING[k].n}</span></button>`; }).join('');
  $('ings').style.setProperty('--n', ks.length); $('ings').style.setProperty('--c', Math.min(4, ks.length)); const ok = c && c.lem; $('serve').disabled = !ok; $('serveP').textContent = ok ? fm(priceOf(c) * (G.fever > 0 ? 2 : 1)) : ''; $('serveT').textContent = T('הגשה', 'Serve'); $('trash').hidden = !c; }
$('ings').addEventListener('pointerdown', e => { const b = e.target.closest('.ib'); if (!b) return; e.preventDefault(); if (b.dataset.k === 'lem') { try { b.setPointerCapture(e.pointerId); } catch (er) { } pourStart(); b.classList.add('on'); } else tapIng(b.dataset.k); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('ings').addEventListener(ev, e => { if (G.pouring) pourEnd(); });
$('cupSvg').addEventListener('pointerdown', e => { e.preventDefault(); try { $('cupSvg').setPointerCapture(e.pointerId); } catch (er) { } pourStart(); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('cupSvg').addEventListener(ev, () => { if (G.pouring) pourEnd(); });
$('serve').onclick = () => serveBest(); $('trash').onclick = () => trashCup();
function hud() { $('money').textContent = fm(S.money); $('dayT').textContent = '⭐ ' + T('שלב ', 'Level ') + S.level; $('fol').textContent = '❤️ ' + Math.round(S.fol).toLocaleString('en-US');
  if (G.state === 'day' && G.cfg) { $('clockI').style.width = (G.t * 100).toFixed(1) + '%'; const g = G.cfg.goal, m = G.money, st = m >= g[2] ? 3 : m >= g[1] ? 2 : m >= g[0] ? 1 : 0; $('goalT').innerHTML = `<b>${fm0(m)}</b> / ${fm0(g[Math.min(2, st)])} ${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i>`; $('secT').textContent = Math.ceil((1 - G.t) * DAYLEN) + 's'; $('viralT').hidden = !(G.viralT > 0); if (G.viralT > 0) $('viralT').textContent = '🔥 VIRAL ' + Math.ceil(G.viralT) + 's'; } }
function popAt(w, txt, cls, dy = 0) { const el = document.createElement('div'); el.className = 'pop ' + cls; el.textContent = txt; $('pops').appendChild(el); const t0 = performance.now(); const hb = w.mx.B.Head; hb.getWorldPosition(_v); const wp = _v.clone().add(V3(0, .5 + dy, 0));
  const f = () => { const u = (performance.now() - t0) / 1200; if (u >= 1) { el.remove(); return; } const s = wp.clone().add(V3(0, u * .6, 0)).project(camera); el.style.left = (s.x * .5 + .5) * innerWidth + 'px'; el.style.top = (-s.y * .5 + .5) * innerHeight + 'px'; el.style.opacity = 1 - Math.max(0, u - .6) / .4; requestAnimationFrame(f); }; f(); }
function pop2(txt, cls) { const el = document.createElement('div'); el.className = 'pop2 ' + cls; el.textContent = txt; $('bar').appendChild(el); setTimeout(() => el.remove(), 900); }
let msgT = 0; function msg(s, ms = 1600) { const m = $('msg'); m.textContent = s; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove('on'), ms); }

/* ---------- level card / upgrades ---------- */
let upView = 0;
function starsOf(lv) { return S.stars[lv] || 0; }
function newAt(lv) { return ORDER_K.filter(k => ING[k].lvl === lv).map(k => ING[k]).concat(LOCS.filter(l => l.from === lv && lv > 1)); }
function renderCard() { const el = $('prep'), cfg = lvlCfg(), L = loc(), wx = WX[G.fc.k], nw = newAt(S.level);
  if (upView) { el.innerHTML = `<div class="ph"><h2>⚡ ${T('שדרוגים', 'Upgrades')}</h2><span class="mny">${fm(S.money)}</span></div><div class="pbody">${UPS.filter(u => !u.req || has(u.req)).map(u => `<div class="it"><span class="e">${u.e}</span><span class="n">${u.n}<small>${u.d}</small></span>${has(u.k) ? '<button class="bb own" disabled>✅</button>' : `<button class="bb" data-up="${u.k}" ${S.money < u.p ? 'disabled' : ''}>${fm0(u.p)}</button>`}</div>`).join('')}</div><div class="pfoot"><button class="btn" id="backB">↩ ${T('חזרה', 'Back')}</button></div>`; return; }
  el.innerHTML = `<div class="lvh"><div class="lvn">${T('שלב', 'Level')} ${S.level}</div><div class="lvs">${[0, 1, 2].map(i => `<span class="${i < starsOf(S.level) ? 'on' : ''}">★</span>`).join('')}</div><small>${L.e} ${L.n} · ${wx.e} ${G.fc.temp}° · ${rankOf(S.level)}</small></div>
    ${nw.length ? `<div class="nw">${nw.map(n => `<div><b>${n.e}</b>${T('חדש!', 'New!')} ${n.n}</div>`).join('')}</div>` : ''}
    <div class="gl">${cfg.goal.map((g, i) => `<div><span>${'★'.repeat(i + 1)}</span><b>${fm0(g)}</b></div>`).join('')}</div>
    <button class="promo${G.promo ? ' on' : ''}" id="promoB" ${!G.promo && S.money < promoCost() ? 'disabled' : ''}><b>📱</b><span>${G.promo ? T('הקידום הוזמן! ✅', 'Promotion booked! ✅') : T('קידום אצל משפיענית', 'Influencer promotion')}<small>${T('סטורי ויראלי → המון לקוחות, משקאות ×1.5 למשך 25 שניות + עוקבים', 'Viral story → crowds, drinks ×1.5 for 25s + followers')}</small></span>${G.promo ? '' : `<em>${fm0(promoCost())}</em>`}</button>
    <div class="hint">⏱️ ${T('60 שניות. מגישים מהר = קומבו ו-FEVER פי 2!', '60 seconds. Serve fast = combo & FEVER ×2!')}</div>
    <div class="pfoot"><button class="btn" id="upB">⚡ ${T('שדרוגים', 'Upgrades')}</button><button class="btn pri" id="openB">▶ ${T('יאללה!', 'Go!')}</button></div>`; }
$('prep').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; A.ac();
  if (b.id === 'upB') { upView = 1; A.tone(700, .04, 'triangle', .04); renderCard(); return; } if (b.id === 'backB') { upView = 0; renderCard(); return; }
  if (b.dataset.up) { const u = UPS.find(x => x.k === b.dataset.up); if (S.money < u.p) return; S.money -= u.p; S.up.push(u.k); S.save(); buildUpgrades(); renderCard(); hud(); G.focus = { k: u.k, t: 2.8 }; show('prep', 0); setTimeout(() => { const f = UFOCUS[u.k]; celebrate(u.e + ' ' + u.n + '!'); if (f) FX.burst(V3(f[0], f[1] + .12, f[2]), 60, CONFETTI, 2.6, .05, 1.3, 4); }, 700); return; }
  if (b.id === 'promoB') { if (G.promo || S.money < promoCost()) return; S.money -= promoCost(); S.save(); G.promo = 1; A.tone(880, .08, 'triangle', .05); A.tone(1320, .12, 'triangle', .05, .08); renderCard(); hud(); return; }
  if (b.id === 'openB') openBar(); });
function celebrate(t) { msg(t); A.voice('yay', 1.3); [784, 988, 1175, 1568].forEach((f, i) => A.tone(f, .16, 'triangle', .06, i * .08)); FX.burst(V3(0, 2.4, .8), 60, CONFETTI, 3, .05, 1.4, 4); }

/* ---------- flow ---------- */
const show = (id, on) => { $(id).hidden = !on; };
const HIDE_PLAY = [['bar', 0], ['clockBar', 0], ['combo', 0], ['fvB', 0], ['goalT', 0], ['secT', 0], ['fever', 0], ['money', 1], ['fol', 1], ['viralT', 0]];
function showTitle() { G.state = 'title'; for (const [id, on] of [['title', 1], ['hud', 0], ['prep', 0], ['rep', 0], ...HIDE_PLAY]) show(id, on);
  $('tSub').textContent = T('בר הלימונדה הכי טרנדי בעיר', 'The trendiest lemonade bar in town'); $('playB').textContent = '▶ ' + T('שלב ', 'Level ') + S.level; $('newB').hidden = !S.started; $('newB').textContent = '🔄 ' + T('משחק חדש', 'New game');
  $('tStat').textContent = S.started ? '⭐ ' + Object.values(S.stars).reduce((a, b) => a + b, 0) + ' · ❤️ ' + Math.round(S.fol) + ' · ' + rankOf(S.level) : T('מוזגים, מערבבים, מגישים – כמה שיותר מהר!', 'Pour, mix, serve – as fast as you can!'); G.fc = forecast(S.level); applyWeather(G.fc.k); MUS.play('title', 1); }
function startPrep() { G.state = 'prep'; G.t = 0; G.cup = null; upView = 0; for (const [id, on] of [['title', 0], ['rep', 0], ['hud', 1], ...HIDE_PLAY]) show(id, on);
  G.fc = forecast(S.level); applyWeather(G.fc.k); if (!S.started) { S.started = 1; S.save(); } if (curLoc !== loc().k) buildLoc(); buildUpgrades(); renderCard(); show('prep', 1); MUS.play('prep', 1); hud(); }
let curLoc = null;
function openBar() { G.cfg = lvlCfg(); G.day = newDayStats(); G.money = 0; G.state = 'day'; G.t = 0; G.spawnAcc = G.cfg.every * .7; G.endT = 0; G.combo = 0; G.slots = []; G.fever = 0; G.feverT = 0; G.goldT = 0; G.evT = rnd(9, 13);
  G.viralT = 0; G.rushQ = []; G.cine = null; G.cup = has('robot') ? newCup() : null; show('prep', 0); for (const [id] of HIDE_PLAY) show(id, !['combo', 'fever', 'money', 'fol', 'viralT'].includes(id)); showCombo(); renderBar(); feverBar(); applyWeather(G.fc.ak);
  MUS.play('day', 1); if (G.promo) { G.promo = 0; startCine(); } else { msg(T('שלב ', 'Level ') + S.level + '! 🍋'); A.tone(1047, .1, 'triangle', .07); A.tone(1319, .2, 'triangle', .07, .1); } hud(); }
function endDay() { G.state = 'end'; endFever(); G.cine = null; show('cine', 0); show('hud', 1); for (const w of G.rushQ || []) { if (walkers.indexOf(w) >= 0) { w.st = 'leave'; w.z0 = LANE[w.dx > 0 ? 0 : 1]; } } G.rushQ = []; G.viralT = 0; for (const [id, on] of HIDE_PLAY) show(id, on); const d = G.day; G.cup = null; mixCup.visible = false; G.pouring = 0;
  const g = G.cfg.goal, m = G.money, st = m >= g[2] ? 3 : m >= g[1] ? 2 : m >= g[0] ? 1 : 0, lv = S.level, prev = starsOf(lv); S.stats.earned += m; if (d.best > S.stats.combo) S.stats.combo = d.best;
  if (st > prev) S.stars[lv] = st; if (st) { S.level++; S.fails = 0; } else S.fails++; S.save();
  const pool = [...d.revs].sort(() => Math.random() - .5), rv = []; const bad = pool.find(r => r.s === 1), inf = pool.find(r => r.inf); if (inf) rv.push(inf); if (bad && !rv.includes(bad)) rv.push(bad); for (const r of pool) if (rv.length < 2 && !rv.includes(r)) rv.push(r); rv.sort((a, b) => b.s - a.s); const usedT = new Set();
  const revHTML = rv.map(r => `<div class="rv"><span class="av">${r.inf ? '⭐' : pick(AVA)}</span><div><b>${r.inf ? '@lemon.queen ✨' : pick(USERS)}</b> <span class="st">${'★'.repeat(r.s)}${'☆'.repeat(5 - r.s)}</span><div>${(() => { let tx = pick(REV[r.s]); for (let i = 0; i < 4 && usedT.has(tx); i++) tx = pick(REV[r.s]); usedT.add(tx); return tx; })()}</div></div></div>`).join('');
  const dF = Math.round(S.fol - d.fol0);
  $('rep').innerHTML = `<div class="card2"><h2>${st ? (st === 3 ? T('מושלם!', 'Perfect!') : T('כל הכבוד!', 'Well done!')) : T('כמעט! 💪', 'So close! 💪')}</h2>
    <div class="bigst">${[0, 1, 2].map(i => `<span class="${i < st ? 'on' : ''}" style="animation-delay:${.25 + i * .3}s">★</span>`).join('')}</div>
    <div class="profit" style="color:#0fae80">+${fm(m)}</div>
    <div class="kp"><div><b>${d.served}</b>${T('הוגשו', 'served')}</div><div><b>${d.perfect}</b>✨ ${T('מזיגות מושלמות', 'perfect pours')}</div><div><b>×${d.best}</b>🔥 ${T('קומבו', 'combo')}</div></div>
    <div class="rr"><span>❤️ ${T('עוקבים חדשים', 'New followers')}</span><b>${dF >= 0 ? '+' : ''}${dF}</b></div>${d.fevers ? `<div class="rr"><span>🌟 FEVER</span><b>×${d.fevers}</b></div>` : ''}${d.left ? `<div class="rr"><span>😤 ${T('עזבו בלי משקה', 'Left without a drink')}</span><b>${d.left}</b></div>` : ''}
    ${!st ? `<div class="hint">💡 ${T('צריך ', 'You need ')}${fm0(g[0])} ${T('לכוכב אחד. טיפ: מזיגה בקו הירוק = טיפ גדול יותר', 'for one star. Tip: pouring inside the green line = bigger tips')}</div>` : ''}
    ${revHTML}
    <div class="pfoot"><button class="btn" id="upR">⚡ ${T('שדרוגים', 'Upgrades')}</button><button class="btn pri" id="nextB">${st ? '▶ ' + T('שלב ', 'Level ') + S.level : '🔁 ' + T('עוד פעם', 'Try again')}</button></div></div>`;
  show('rep', 1); MUS.play('report', 1); if (st) { setTimeout(() => { MUS.sting('win'); }, 300); [0, 1, 2].slice(0, st).forEach(i => setTimeout(() => A.tone(880 + i * 220, .18, 'triangle', .07), 300 + i * 300)); if (st === 3) setTimeout(() => FX.burst(V3(0, 2.4, 1), 90, CONFETTI, 3.4, .05, 1.6, 4), 1100); } else A.voice('aww', 1); hud(); }
$('rep').addEventListener('click', e => { if (e.target.closest('#nextB')) { A.tone(800, .05, 'triangle', .04); startPrep(); } if (e.target.closest('#upR')) { startPrep(); upView = 1; renderCard(); } });
$('playB').onclick = () => { A.ac(); startPrep(); };
let newArm = 0; $('newB').onclick = () => { const n = performance.now(); if (n - newArm > 2500) { newArm = n; toast(T('לחצו שוב כדי להתחיל מחדש (ההתקדמות תימחק)', 'Tap again to start over (progress will be lost)')); return; }
  const keep = { q: S.q, mute: S.mute }; for (const k of Object.keys(S)) if (k !== 'save') delete S[k]; Object.assign(S, S0(), keep); S.save(); buildLoc(); buildUpgrades(); updProps(); startPrep(); };
$('homeB').innerHTML = ICO.home('#fff'); $('homeB').onclick = () => { if (G.state === 'day') { toast(T('עוד רגע נגמר השלב ⏱️', 'The level is almost over ⏱️')); return; } showTitle(); };
$('homeT').innerHTML = ICO.home('#fff'); hubButtons(['homeT'], A); soundButton('sndB', S, A, '#fff');
/* ---------- weather + time of day ---------- */
let wxK = 'sun', rainOn = 0;
function applyWeather(k, t) { wxK = k; rainOn = k === 'rain' ? 1 : 0; }
const SKY = { sun: ['#1a6ae0', '#9fd2ff'], hot: ['#2a78ea', '#ffd8a0'], cloud: ['#6a84a8', '#c4d0dc'], rain: ['#465668', '#7f8c9c'] };
function lightTick(t, dt) { const k = wxK, eve = smooth(.72, 1, t), morn = 1 - smooth(0, .18, t); const [top, hor] = SKY[k];
  const cT = C(top).lerp(C('#3a3a8a'), eve * .55), cH = C(hor).lerp(C('#ffb070'), eve * .75).lerp(C('#ffe0b8'), morn * .4); skyU.uTop.value.copy(cT); skyU.uHor.value.copy(cH); scene.fog.color.copy(cH);
  const a = lerp(-1.1, 1.1, t), el = .25 + Math.sin(t * Math.PI) * .75; const sd = V3(Math.sin(a) * 30, el * 30 + 4, 18); sun.position.copy(sd); sun.target.position.set(0, 0, 0); skyU.uSun.value.copy(sd).normalize();
  const dim = k === 'rain' ? .35 : k === 'cloud' ? .6 : 1; sun.intensity = (2.1 * (1 - eve * .55)) * dim; sun.color.copy(C('#fff2d8').lerp(C('#ffa060'), eve)); hemi.intensity = .55 + (1 - dim) * .3; skyU.uSunC.value.copy(C('#fff2c0').multiplyScalar(dim));
  const night = smooth(.8, 1, t); (deco.userData.lamps || []).forEach(m => m.emissiveIntensity = night * 2.2); if (props.neonM) props.neonM.color.setScalar(1.4 + night * 1.2);
  if (deco.userData.clouds) for (const c of deco.userData.clouds) { c.position.x += dt * 1.2; if (c.position.x > 100) c.position.x = -100; c.material.opacity = k === 'rain' || k === 'cloud' ? .95 : .7; c.material.color.set(k === 'rain' ? '#9aa4b0' : '#ffffff'); }
  if (rainOn) for (let i = 0; i < 6; i++) FXA.emit(V3(camera.position.x + rnd(-12, 12), 9, rnd(-4, 9)), V3(-.5, -16, 0), [.6, .7, .9], .035, .7, 0, .6); }
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };


/* ---------- camera ---------- */
let camOff = 0;
function camTick(dt, t) { const port = innerWidth < innerHeight, ttl = G.state === 'title';
  let p, l; if (ttl) { const a = Math.sin(t * .05) * .5; p = port ? V3(Math.sin(a) * 9, 3.2, 12.5 + Math.cos(a) * 1.5) : V3(Math.sin(a) * 8, 2.6, 9 + Math.cos(a) * 1.2); l = V3(0, port ? 2.6 : 2.3, 0); } else if (port) { p = V3(0, 6.0, 15.2); l = V3(0, 1.55, .45); } else { p = V3(0, 3.5, 11.6); l = V3(0, 1.85, .3); }
  if (G.focus) { const f = UFOCUS[G.focus.k] || [0, 1.5, .5]; p = V3(f[0] * .7, f[1] + 1.1, f[2] + (f[3] ? f[3] * (port ? 1.3 : 1) : port ? 4.6 : 3.6)); l = V3(f[0], f[1] - .1, f[2]); }
  if (G.cine) { const c = G.cine; if (c.ph === 0) { p = port ? V3(1.45, 1.75, 4.9) : V3(.7, 1.55, 5.6); l = port ? V3(1.45, 1.45, 2.35) : V3(1.3, 1.3, 2.35); } else if (c.ph === 1) { p = port ? V3(0, 1.9, 9.6) : V3(-1.2, 1.9, 9.2); l = V3(0, 1.15, 3.35); } }
  if (window.__pcam) { p = V3(...window.__pcam[0]); l = V3(...window.__pcam[1]); camera.position.copy(p); }
  camera.position.lerp(p, Math.min(1, dt * (ttl ? 1 : G.cine ? 4.5 : 2.5))); camera.lookAt(l); camera.fov = port ? 50 : 42;
  const want = G.state === 'prep' && !G.focus ? 1 : 0; camOff = lerp(camOff, want, Math.min(1, dt * 4)); const W = innerWidth, H = innerHeight;
  if (camOff > .01) { const landP = !port && W >= 700; const ox = landP ? (document.documentElement.dir === 'rtl' ? -1 : 1) * W * .22 * camOff : 0, oy = port || !landP ? H * .28 * camOff : 0; camera.setViewOffset(W, H, ox, oy, W, H); } else camera.clearViewOffset(); camera.updateProjectionMatrix(); }

/* ================= LOOP ================= */
let last = performance.now();
function loop(now) { requestAnimationFrame(loop); const rdt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000; A.tick(); pourTick(); logic(rdt, t);
  camTick(rdt, t); FX.update(rdt, 0); FXA.update(rdt, 0); E.render(); }
let hudAcc = 0;
function logic(dt, t) {
  if (G.state === 'day' && G.cine) { cineTick(dt); }
  else if (G.state === 'day') { G.t += dt / DAYLEN; if (G.viralT > 0) G.viralT -= dt; rushTick(); if (G.fever > 0) { G.fever -= dt; if (G.fever <= 0) endFever(); else feverBar(); } if (G.goldT > 0) G.goldT -= dt;
    if (G.t < 1) { G.spawnAcc += dt * (G.t < .1 ? 1.6 : 1) * (G.viralT > 0 ? 2.2 : 1) * (has('kids') ? 1.22 : 1); if (G.spawnAcc >= G.cfg.every && freeSlot() >= 0 && srcReady) { G.spawnAcc = 0; spawnWalker(true); } eventTick(dt);
      G.amb += dt; if (walkers.length < 14 && G.amb > 2.5) { G.amb = 0; spawnWalker(false); } }
    else { G.t = 1; if (!G.endT) { msg('⏱️ ' + T('נגמר הזמן!', 'Time!'), 1200); A.tone(880, .3, 'square', .04); for (const w of [...G.slots]) if (w) { dropOrder(w); w.st = 'leave'; w.z0 = LANE[w.dx > 0 ? 0 : 1]; } G.pouring = 0; } G.endT += dt; if (G.endT > 1.3) endDay(); }
    MUS.level(G.fever > 0 || G.combo >= 4 ? 3 : G.slots.filter(Boolean).length >= 2 ? 2 : 1); hudAcc += dt; if (hudAcc > .2) { hudAcc = 0; hud(); } }
  else { G.amb += dt; if (srcReady && walkers.length < 6 && G.amb > 3) { G.amb = 0; spawnWalker(false); } }
  if (!vendor && SRC[VENDOR[0]]) { vendor = new MixRig(SRC[VENDOR[0]], VENDOR[1]); vendor.holder.position.set(0, .17, -.5); vendor.holder.traverse(o => { if (o.isMesh) o.castShadow = true; }); world.add(vendor.holder); }
  if (G.focus) { G.focus.t -= dt; if (G.focus.t <= 0) { G.focus = null; if (G.state === 'prep') show('prep', 1); } }
  G.mixA = Math.max(0, G.mixA - dt); G.serveA = Math.max(0, G.serveA - dt);
  stepWalkers(dt); poseVendor(dt); mixCup.visible = !!G.cup && G.cup.fill > 0 && G.state === 'day'; if (G.cup) tintCup(mixCup, G.cup);
  lightTick(G.state === 'day' || G.state === 'end' ? G.t * .95 : G.state === 'title' ? .82 : .05, dt); if (seaM) seaM.uniforms.t.value = t;
  if (fountain && Math.random() < .6) FX.emit(V3(fountain.position.x, 1.55, fountain.position.z), V3(rnd(-.6, .6), rnd(2, 3), rnd(-.6, .6)), [1.6, 2.2, 2.6], .05, .9, 6);
  if (G.fever > 0 && Math.random() < dt * 14) FX.emit(V3(rnd(-2, 2), rnd(2.4, 3.4), rnd(0, 1.2)), V3(rnd(-.3, .3), rnd(-.2, .4), 0), [2.6, 2.1, .4], .06, 1.1, -1);
  if (props.disc1) { props.disc1.rotation.y += dt * 4; props['disc-1'].rotation.y -= dt * 4; if (Math.random() < dt * 2.5) FX.emit(V3(rnd(.8, 2.1), 3.95, .3), V3(rnd(-.2, .2), .7, .2), [2.6, .8, 2], .07, 1.3, -.2); const bt = 1 + Math.max(0, Math.sin(t * 8.4)) * .06; (props.djSp || []).forEach(sp => sp.scale.set(bt, bt, bt)); }
  if (props.arm && UPG.robot) { props.arm[0].rotation.z = .3 + Math.sin(t * 1.3) * .15; props.arm[1].rotation.z = -1 + Math.sin(t * 2.1) * .3; }
  if (props.bigLemon && UPG.neon) props.bigLemon.rotation.z = .3 + Math.sin(t * 1.5) * .08;
  danceTick(t, dt);
  const pulse = .5 + .5 * Math.sin(t * 3); pads.forEach((p, i) => { p.material.opacity = G.slots[i] ? .25 : .35 + pulse * .35; });
}

/* ================= BOOT ================= */
buildLoc(); buildUpgrades(); updProps();
document.addEventListener('visibilitychange', () => { if (document.hidden) { A.stopMusic(); A.allOff(); } else if (MUS.kind && !S.mute) MUS.play(MUS.kind, 1); });
addEventListener('pointerdown', () => { if (!A.music.on && MUS.kind) MUS.play(MUS.kind, 1); });
setTimeout(() => { E.resize(); showTitle(); $('loading').hidden = true; requestAnimationFrame(loop); window.__lemonOK = true; }, 30);
window.__lm = { sim(sec, st = .05) { for (let k = 0; k < sec / st; k++) logic(st, performance.now() / 1000 + k * st); }, G, S, walkers, startPrep, openBar, endDay, showTitle, buildLoc, buildUpgrades, tapIng, serveBest, serveTo, renderBar, newCup, lvlCfg, startFever, EVS, startCine, endCine, pourPerfect() { G.cup = G.cup || newCup(); G.cup.fill = (G.cup.lo + G.cup.hi) / 2; G.cup.lem = 1; G.cup.perfect = 1; renderBar(); markOrders(); }, get vendor() { return vendor; } };
