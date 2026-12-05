import { $, clamp, lerp, rng, T, EN, store, audio, toast, ICO, hubButtons, soundButton } from '../lib/kit.js';

const S = store('crayon-save', { th: {}, tut: 0, tool: 'crayon', col: 0, size: 1 });
const A = audio(S);
const W = 1024, U = W / 1000, PI = Math.PI;

/* ================= PAGE ART (original line art, 1000-unit space) ================= */
const P = () => new Path2D();
const E = (cx, cy, rx, ry, r = 0) => { const p = P(); p.ellipse(cx, cy, rx, ry, r, 0, PI * 2); return p; };
const Ci = (cx, cy, r) => E(cx, cy, r, r);
const RR = (x, y, w, h, r) => { const p = P(); p.roundRect(x, y, w, h, r); return p; };
const PL = pts => { const p = P(); pts.forEach(([a, b], i) => i ? p.lineTo(a, b) : p.moveTo(a, b)); p.closePath(); return p; };
const BL = pts => { const p = P(), n = pts.length; const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let s = m(pts[n - 1], pts[0]); p.moveTo(s[0], s[1]); for (let i = 0; i < n; i++) { const c = pts[i], e = m(c, pts[(i + 1) % n]); p.quadraticCurveTo(c[0], c[1], e[0], e[1]); } p.closePath(); return p; };
const UN = (...ps) => { const p = P(); ps.forEach(q => p.addPath(q)); return p; };
const STAR = (cx, cy, R, r, n = 5) => { const pts = []; for (let i = 0; i < n * 2; i++) { const a = -PI / 2 + i * PI / n, q = i % 2 ? r : R; pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); } return PL(pts); };
const HEART = (cx, cy, s) => { const p = P(); p.moveTo(cx, cy + s * .35); p.bezierCurveTo(cx - s * 1.1, cy - s * .35, cx - s * .45, cy - s * 1.05, cx, cy - s * .45); p.bezierCurveTo(cx + s * .45, cy - s * 1.05, cx + s * 1.1, cy - s * .35, cx, cy + s * .35); return p; };
const ring = (cx, cy, R, r, n) => UN(Ci(cx, cy, R), ...Array.from({ length: n }, (_, i) => Ci(cx + Math.cos(i / n * PI * 2) * R, cy + Math.sin(i / n * PI * 2) * R, r)));
const cloud = (x, y, s = 1) => UN(E(x, y, 80 * s, 38 * s), Ci(x - 35 * s, y - 20 * s, 38 * s), Ci(x + 20 * s, y - 32 * s, 46 * s));
const grass = y => RR(-30, y, 1060, 1100 - y, 0);
function eye(x, cx, cy, rx = 18, ry = 24) { x.fillStyle = '#1e1b2e'; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, PI * 2); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - rx * .3, cy - ry * .35, rx * .38, 0, PI * 2); x.fill(); }
function smile(x, cx, cy, w, h = w * .55) { x.beginPath(); x.moveTo(cx - w, cy); x.quadraticCurveTo(cx, cy + h * 2, cx + w, cy); x.stroke(); }
const PAGES = [
  { id: 'lion', n: T('אריה', 'Lion'), parts: () => [grass(800), Ci(860, 140, 75), cloud(200, 160), E(770, 560, 120, 28, -.75), Ci(845, 470, 42), E(560, 620, 190, 130), RR(430, 650, 74, 150, 37), RR(610, 650, 74, 150, 37), ring(430, 390, 190, 72, 12), Ci(335, 255, 48), Ci(525, 255, 48), Ci(430, 395, 150), E(430, 455, 78, 56)],
    det(x) { eye(x, 380, 370); eye(x, 480, 370); x.fillStyle = '#1e1b2e'; x.beginPath(); x.moveTo(405, 425); x.quadraticCurveTo(430, 405, 455, 425); x.quadraticCurveTo(430, 455, 405, 425); x.fill(); smile(x, 430, 465, 34, 18); for (const [a, b] of [[385, 455], [372, 472], [475, 455], [488, 472]]) { x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); } } },
  { id: 'cat', n: T('חתולה', 'Kitty'), parts: () => [grass(840), Ci(200, 790, 85), E(740, 690, 40, 150, .55), E(520, 660, 170, 185), E(520, 710, 92, 118), E(445, 840, 60, 36), E(595, 840, 60, 36), PL([[355, 300], [380, 140], [470, 240]]), PL([[645, 300], [620, 140], [530, 240]]), Ci(500, 380, 170), PL([[385, 255], [395, 190], [440, 240]]), PL([[615, 255], [605, 190], [560, 240]])],
    det(x) { eye(x, 440, 370, 22, 30); eye(x, 560, 370, 22, 30); x.fillStyle = '#ff6a9a'; x.beginPath(); x.moveTo(485, 420); x.lineTo(515, 420); x.lineTo(500, 438); x.closePath(); x.fill(); x.fillStyle = '#1e1b2e'; smile(x, 485, 445, 15, 10); smile(x, 515, 445, 15, 10); for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(500 + s * 60, 430 + k * 14); x.lineTo(500 + s * 140, 420 + k * 24); x.stroke(); }
      x.beginPath(); x.moveTo(140, 760); x.quadraticCurveTo(200, 720, 260, 770); x.moveTo(130, 810); x.quadraticCurveTo(200, 770, 275, 820); x.moveTo(170, 860); x.quadraticCurveTo(220, 820, 270, 840); x.stroke(); } },
  { id: 'puppy', n: T('כלבלב', 'Puppy'), parts: () => [grass(830), UN(RR(80, 705, 230, 50, 25), Ci(80, 700, 36), Ci(80, 760, 36), Ci(310, 700, 36), Ci(310, 760, 36)), E(500, 690, 165, 150), RR(400, 760, 80, 110, 40), RR(520, 760, 80, 110, 40), Ci(500, 390, 175), E(565, 355, 62, 58), E(500, 480, 92, 66), E(330, 420, 58, 135, .3), E(670, 420, 58, 135, -.3), RR(395, 552, 210, 42, 21), Ci(500, 610, 26)],
    det(x) { eye(x, 440, 360); eye(x, 565, 360); x.fillStyle = '#1e1b2e'; x.beginPath(); x.ellipse(500, 448, 32, 22, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(490, 442, 7, 0, 7); x.fill(); x.fillStyle = '#1e1b2e'; smile(x, 500, 490, 34, 18); x.fillStyle = '#ff6a8a'; x.beginPath(); x.ellipse(500, 512, 18, 22, 0, 0, PI); x.fill(); x.stroke(); } },
  { id: 'fish', n: T('דגיגים', 'Fishy'), parts: () => [RR(-30, 850, 1060, 300, 0), BL([[90, 860], [60, 700], [110, 560], [80, 430], [130, 560], [150, 700], [130, 860]]), BL([[860, 860], [840, 720], [900, 620], [880, 520], [930, 620], [920, 740], [900, 860]]), PL([[700, 480], [890, 330], [860, 480], [890, 630]]), PL([[380, 330], [470, 220], [580, 335]]), PL([[420, 625], [490, 720], [560, 625]]), E(470, 480, 250, 165), E(380, 480, 38, 150), E(540, 480, 38, 158), Ci(290, 440, 40), Ci(230, 250, 30), Ci(190, 160, 20), Ci(780, 180, 36), E(600, 860, 70, 28), STAR(330, 870, 40, 18)],
    det(x) { eye(x, 290, 440, 18, 18); x.fillStyle = '#1e1b2e'; smile(x, 255, 510, 18, 6); x.beginPath(); x.arc(240, 245, 10, PI, PI * 1.5); x.stroke(); } },
  { id: 'fly', n: T('פרפר', 'Butterfly'), parts: () => [grass(860), ...[[150, 880], [850, 880], [500, 900]].flatMap(([a, b]) => [ring(a, b, 40, 30, 6), Ci(a, b, 22)]), E(320, 370, 210, 150, -.5), E(680, 370, 210, 150, .5), E(370, 600, 140, 110, .4), E(630, 600, 140, 110, -.4), Ci(270, 340, 65), Ci(730, 340, 65), Ci(360, 620, 48), Ci(640, 620, 48), E(500, 500, 38, 200), Ci(500, 270, 50)],
    det(x) { eye(x, 482, 262, 9, 12); eye(x, 518, 262, 9, 12); x.fillStyle = '#1e1b2e'; smile(x, 500, 285, 14, 8); x.beginPath(); x.moveTo(480, 228); x.quadraticCurveTo(440, 150, 400, 140); x.moveTo(520, 228); x.quadraticCurveTo(560, 150, 600, 140); x.stroke(); x.beginPath(); x.arc(400, 140, 14, 0, 7); x.arc(600, 140, 14, 0, 7); x.fill(); } },
  { id: 'turtle', n: T('צב', 'Turtle'), parts: () => { const hex = (cx, cy, r) => PL(Array.from({ length: 6 }, (_, i) => [cx + Math.cos(i * PI / 3) * r, cy + Math.sin(i * PI / 3) * r]));
      return [grass(780), Ci(150, 150, 70), cloud(700, 160, 1.1), E(780, 640, 70, 30, -.3), Ci(800, 560, 72), E(330, 740, 60, 45), E(630, 740, 60, 45), PL([[200, 650], [150, 620], [210, 615]]), (() => { const p = P(); p.ellipse(480, 640, 300, 250, 0, PI, PI * 2); p.closePath(); return p; })(), RR(170, 630, 620, 50, 25), hex(480, 520, 70), hex(350, 580, 55), hex(610, 580, 55), hex(480, 400, 45)]; },
    det(x) { eye(x, 820, 545, 14, 18); x.fillStyle = '#1e1b2e'; smile(x, 805, 585, 20, 12); } },
  { id: 'dino', n: T('דינוזאור', 'Dino'), parts: () => [grass(820), (() => { const p = P(); p.moveTo(720, 820); p.lineTo(760, 560); p.lineTo(800, 820); p.closePath(); return p; })(), UN(E(760, 520, 90, 30, .3), E(760, 520, 90, 30, -.5), E(760, 520, 30, 90)), ...[[300, 400], [370, 345], [450, 330], [530, 345], [600, 395]].map(([a, b]) => PL([[a - 40, b + 30], [a, b - 40], [a + 40, b + 30]])), BL([[180, 640], [250, 430], [450, 380], [620, 450], [690, 600], [640, 700], [400, 720], [120, 780], [60, 760]]), RR(300, 650, 80, 150, 40), RR(520, 650, 80, 150, 40), E(470, 600, 130, 75), BL([[600, 470], [640, 300], [700, 210], [820, 200], [860, 260], [800, 320], [700, 330], [690, 470]])],
    det(x) { eye(x, 770, 245, 15, 20); x.fillStyle = '#1e1b2e'; smile(x, 820, 285, 30, 10); x.beginPath(); x.arc(845, 240, 5, 0, 7); x.fill(); } },
  { id: 'car', n: T('מכונית', 'Race car'), parts: () => [RR(-30, 760, 1060, 400, 0), Ci(840, 150, 80), cloud(220, 170), BL([[100, 640], [120, 520], [300, 490], [400, 360], [640, 360], [750, 490], [900, 520], [920, 650], [860, 690], [140, 690]]), PL([[430, 390], [520, 390], [520, 485], [350, 485]]), PL([[550, 390], [630, 390], [710, 485], [550, 485]]), Ci(880, 570, 30), RR(110, 560, 50, 40, 12), Ci(280, 690, 95), Ci(720, 690, 95), Ci(280, 690, 45), Ci(720, 690, 45), STAR(500, 580, 50, 22)],
    det(x) { x.beginPath(); x.moveTo(535, 395); x.lineTo(535, 660); x.stroke(); x.beginPath(); x.moveTo(570, 520); x.lineTo(610, 520); x.stroke(); for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(60 + i * 170, 870); x.lineTo(140 + i * 170, 870); x.stroke(); } } },
  { id: 'rocket', n: T('טיל', 'Rocket'), parts: () => [...[[150, 180], [820, 120], [880, 520], [120, 600], [300, 880], [760, 860]].map(([a, b]) => STAR(a, b, 45, 20)), E(800, 780, 190, 45, -.35), Ci(800, 780, 110), PL([[440, 720], [500, 900], [560, 720]]), PL([[400, 520], [300, 720], [410, 680]]), PL([[600, 520], [700, 720], [590, 680]]), (() => { const p = P(); p.moveTo(400, 720); p.lineTo(400, 400); p.quadraticCurveTo(410, 200, 500, 100); p.quadraticCurveTo(590, 200, 600, 400); p.lineTo(600, 720); p.closePath(); return p; })(), (() => { const p = P(); p.moveTo(430, 250); p.quadraticCurveTo(460, 160, 500, 100); p.quadraticCurveTo(540, 160, 570, 250); p.closePath(); return p; })(), Ci(500, 400, 70), Ci(500, 400, 45), RR(400, 600, 200, 45, 10)],
    det(x) { } },
  { id: 'cake', n: T('קאפקייק', 'Cupcake'), parts: () => [RR(-30, 870, 1060, 300, 0), PL([[280, 560], [720, 560], [650, 860], [350, 860]]), ...[0, 1, 2, 3].map(i => PL([[330 + i * 110, 570], [370 + i * 110, 570], [345 + i * 85 + 50, 850], [315 + i * 85 + 50, 850]])), BL([[250, 580], [230, 470], [320, 400], [380, 300], [500, 250], [620, 300], [680, 400], [770, 470], [750, 580], [500, 610]]), Ci(500, 220, 55), ...[[360, 450, .5], [450, 360, -.4], [560, 420, .9], [640, 500, -.2], [420, 520, .1], [520, 330, .3]].map(([a, b, r]) => E(a, b, 26, 9, r)), HEART(150, 300, 60), HEART(850, 320, 55)],
    det(x) { x.beginPath(); x.moveTo(500, 168); x.quadraticCurveTo(520, 110, 560, 95); x.stroke(); eye(x, 460, 700, 14, 18); eye(x, 540, 700, 14, 18); x.fillStyle = '#1e1b2e'; smile(x, 500, 740, 30, 16); } },
  { id: 'free', n: T('דף חלק', 'Blank page'), parts: () => [], det() { } },
];

/* ================= BUILD PAGE ================= */
const LINE = '#262236';
function buildPage(pg, w = W) { const u = w / 1000; const parts = pg.parts();
  const lab = document.createElement('canvas'); lab.width = lab.height = w; const lx = lab.getContext('2d', { willReadFrequently: true }); lx.fillStyle = 'rgb(0,0,0)'; lx.fillRect(0, 0, w, w); lx.setTransform(u, 0, 0, u, 0, 0);
  parts.forEach((p, i) => { lx.fillStyle = `rgb(${i + 1},0,0)`; lx.fill(p); });
  const line = document.createElement('canvas'); line.width = line.height = w; const L = line.getContext('2d'); L.setTransform(u, 0, 0, u, 0, 0);
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = w; const tx = tmp.getContext('2d'); tx.setTransform(u, 0, 0, u, 0, 0); tx.lineJoin = 'round'; tx.lineWidth = 19; tx.strokeStyle = LINE;
  for (const p of parts) { tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, w, w); tx.setTransform(u, 0, 0, u, 0, 0); tx.globalCompositeOperation = 'source-over'; tx.stroke(p); tx.globalCompositeOperation = 'destination-out'; tx.fill(p); tx.globalCompositeOperation = 'source-over';
    L.globalCompositeOperation = 'destination-out'; L.fill(p); L.globalCompositeOperation = 'source-over'; L.setTransform(1, 0, 0, 1, 0, 0); L.drawImage(tmp, 0, 0); L.setTransform(u, 0, 0, u, 0, 0); }
  L.strokeStyle = LINE; L.fillStyle = LINE; L.lineWidth = 9; L.lineCap = 'round'; L.lineJoin = 'round'; pg.det(L);
  if (w < W) return { line, lab };
  const d = lx.getImageData(0, 0, w, w).data, N = w * w, label = new Uint8Array(N); for (let i = 0; i < N; i++) label[i] = d[i * 4];
  // clean anti-alias seams: replace pixels that disagree with both horizontal or both vertical neighbours
  const out = label.slice(); for (let y = 1; y < w - 1; y++) for (let X = 1; X < w - 1; X++) { const i = y * w + X, v = label[i]; const l = label[i - 1], r = label[i + 1], t = label[i - w], b = label[i + w]; if ((v !== l && v !== r) || (v !== t && v !== b)) { const c = {}; let best = v, bc = 0; for (const q of [l, r, t, b, label[i - w - 1], label[i - w + 1], label[i + w - 1], label[i + w + 1]]) { c[q] = (c[q] || 0) + 1; if (c[q] > bc) { bc = c[q]; best = q; } } out[i] = best; } }
  return { line, label: out, n: parts.length + 1, masks: {} };
}
function maskOf(B, id) { if (B.masks[id]) return B.masks[id]; const c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d'); const im = x.createImageData(W, W); let x0 = W, y0 = W, x1 = 0, y1 = 0;
  for (let i = 0; i < W * W; i++) if (B.label[i] === id) { im.data[i * 4 + 3] = 255; const X = i % W, Y = (i / W) | 0; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
  x.putImageData(im, 0, 0); c.bb = [x0, y0, x1 + 1, y1 + 1]; return B.masks[id] = c; }

/* ================= COLORS, PATTERNS, STICKERS ================= */
const COLS = ['#ff3b3b', '#ff8a1f', '#ffd21f', '#9be22a', '#22b84a', '#14c8b4', '#45c4ff', '#2a6aff', '#7a4aff', '#c44aff', '#ff5fb0', '#ffb0d0', '#8a5230', '#d9a06a', '#ffd9b8', '#9aa0aa', '#1e1b2e', '#ffffff', 'rainbow'];
const grainCache = {};
function grain(hex) { if (grainCache[hex]) return grainCache[hex]; const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = hex; x.fillRect(0, 0, 96, 96); const r = rng(hex.length * 7 + parseInt(hex.slice(1), 16) % 997);
  for (let i = 0; i < 900; i++) { const v = r(); x.fillStyle = v < .5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.08)'; x.fillRect(r() * 96, r() * 96, 1 + r() * 2, 1); }
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { x.fillStyle = '#000'; x.fillRect(Math.floor(r() * 96), Math.floor(r() * 96), 1 + Math.floor(r() * 2), 1); }
  return grainCache[hex] = c; }
const PATS = ['rainbow', 'dots', 'stars', 'stripes', 'hearts', 'glitter', 'checks'];
function drawPattern(x, k, base, w, h) { const r = rng(7); x.fillStyle = base; x.fillRect(0, 0, w, h);
  if (k === 'rainbow') { const cs = ['#ff3b3b', '#ff8a1f', '#ffd21f', '#4fdc5a', '#45c4ff', '#7a4aff']; const bh = Math.max(14, h / 6); for (let i = 0; i * bh < h + bh; i++) { x.fillStyle = cs[i % 6]; x.fillRect(0, i * bh, w, bh + 1); } }
  if (k === 'dots') { x.fillStyle = '#ffffff'; for (let y = 0, j = 0; y < h + 30; y += 34, j++) for (let X = (j % 2) * 17; X < w + 30; X += 34) { x.beginPath(); x.arc(X, y, 9, 0, 7); x.fill(); } }
  if (k === 'stripes') { x.fillStyle = 'rgba(255,255,255,.85)'; for (let i = -h; i < w; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 18, 0); x.lineTo(i + 18 + h, h); x.lineTo(i + h, h); x.fill(); } }
  if (k === 'checks') { x.fillStyle = 'rgba(255,255,255,.8)'; for (let y = 0; y < h; y += 28) for (let X = ((y / 28) % 2) * 28; X < w; X += 56) x.fillRect(X, y, 28, 28); }
  if (k === 'stars' || k === 'hearts') { x.fillStyle = k === 'stars' ? '#ffe14a' : '#ffffff'; for (let y = 0, j = 0; y < h + 40; y += 52, j++) for (let X = (j % 2) * 26; X < w + 40; X += 52) { x.save(); x.translate(X, y); x.rotate((r() - .5) * .6); x.fill(k === 'stars' ? STAR(0, 0, 15, 6.5) : HEART(0, 4, 15)); x.restore(); } }
  if (k === 'glitter') { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, base); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, base); x.globalAlpha = .35; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalAlpha = 1; for (let i = 0; i < w * h / 90; i++) { x.fillStyle = ['#fff', '#ffe14a', '#ffffffaa', '#ffd0f0'][i % 4]; const s = r() < .1 ? 4 : 2; x.fillRect(r() * w, r() * h, s, s); } for (let i = 0; i < w * h / 2500; i++) { x.save(); x.translate(r() * w, r() * h); x.fillStyle = '#fff'; x.fill(STAR(0, 0, 9, 2, 4)); x.restore(); } } }
const STK = ['star', 'heart', 'flower', 'sun', 'rainbow', 'crown', 'smile', 'gem', 'note', 'paw'];
const stkCache = {};
function sticker(k) { if (stkCache[k]) return stkCache[k]; const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.translate(80, 80); x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = '#fff';
  const sf = (p, f) => { x.save(); x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 8; x.shadowOffsetY = 3; x.lineWidth = 12; x.stroke(p); x.restore(); x.fillStyle = f; x.fill(p); };
  const face = (y = 6) => { x.fillStyle = '#1e1b2e'; x.beginPath(); x.arc(-14, y - 6, 5, 0, 7); x.arc(14, y - 6, 5, 0, 7); x.fill(); x.lineWidth = 4; x.strokeStyle = '#1e1b2e'; x.beginPath(); x.arc(0, y, 12, .2, PI - .2); x.stroke(); };
  if (k === 'star') { sf(STAR(0, 4, 64, 28), '#ffd21f'); face(10); }
  if (k === 'heart') { sf(HEART(0, 18, 62), '#ff4f8a'); face(4); }
  if (k === 'flower') { const p = UN(...Array.from({ length: 6 }, (_, i) => Ci(Math.cos(i * PI / 3) * 36, Math.sin(i * PI / 3) * 36, 28))); sf(p, '#ff8ad0'); x.fillStyle = '#ffd21f'; x.fill(Ci(0, 0, 26)); }
  if (k === 'sun') { const p = STAR(0, 0, 70, 50, 12); sf(p, '#ffb21f'); x.fillStyle = '#ffd94a'; x.fill(Ci(0, 0, 44)); face(8); }
  if (k === 'rainbow') { const cs = ['#ff3b3b', '#ff8a1f', '#ffd21f', '#4fdc5a', '#45c4ff', '#7a4aff']; x.save(); x.shadowColor = 'rgba(0,0,0,.2)'; x.shadowBlur = 8; cs.forEach((c, i) => { x.strokeStyle = c; x.lineWidth = 11; x.beginPath(); x.arc(0, 40, 66 - i * 10, PI, 0); x.stroke(); }); x.restore(); x.fillStyle = '#fff'; x.fill(UN(Ci(-56, 44, 20), Ci(-36, 48, 16))); x.fill(UN(Ci(56, 44, 20), Ci(36, 48, 16))); }
  if (k === 'crown') { sf(PL([[-60, 40], [-66, -30], [-30, 0], [0, -50], [30, 0], [66, -30], [60, 40]]), '#ffc61f'); x.fillStyle = '#ff3b6a'; x.fill(Ci(0, 15, 11)); x.fillStyle = '#45c4ff'; x.fill(Ci(-35, 20, 8)); x.fill(Ci(35, 20, 8)); }
  if (k === 'smile') { sf(Ci(0, 0, 62), '#ffd94a'); face(10); x.fillStyle = '#ff9ab0'; x.fill(Ci(-34, 18, 9)); x.fill(Ci(34, 18, 9)); }
  if (k === 'gem') { sf(PL([[-50, -20], [-25, -50], [25, -50], [50, -20], [0, 55]]), '#4fd8ff'); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill(PL([[-25, -50], [0, -20], [-50, -20]])); }
  if (k === 'note') { const p = UN(E(-24, 34, 26, 20, -.4), RR(-4, -54, 12, 90, 4), PL([[-4, -54], [44, -38], [44, -18], [-4, -32]])); sf(p, '#7a4aff'); }
  if (k === 'paw') { const p = UN(E(0, 20, 34, 28), Ci(-38, -14, 15), Ci(-14, -38, 15), Ci(14, -38, 15), Ci(38, -14, 15)); sf(p, '#8a5230'); }
  return stkCache[k] = c; }

/* ================= STORAGE (IndexedDB for paintings) ================= */
const idb = (() => { let dbp; const open = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open('crayon-pals', 1); r.onupgradeneeded = () => r.result.createObjectStore('art'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  return { get: k => open().then(db => new Promise(res => { const t = db.transaction('art').objectStore('art').get(k); t.onsuccess = () => res(t.result); t.onerror = () => res(null); })).catch(() => null),
    set: (k, v) => open().then(db => new Promise(res => { const t = db.transaction('art', 'readwrite'); t.objectStore('art').put(v, k); t.oncomplete = res; t.onerror = res; })).catch(() => { }) }; })();

/* ================= STATE ================= */
const cv = $('cv'), cx = cv.getContext('2d'); let dpr = 1, VW = 0, VH = 0, land = false;
let B = null, page = null, paint = null, px = null, stickers = [], undo = [], dirty = true, state = 'title', rect = { x: 0, y: 0, s: 1 }, changed = false;
const tmp = document.createElement('canvas'); tmp.width = tmp.height = W; const tx = tmp.getContext('2d');
let tool = S.tool || 'crayon', col = S.col || 0, size = S.size ?? 1, pat = 'dots', stk = 'star', hue = 0;
const SIZES = [12, 26, 48];
const TOOLS = [['crayon', '🖍️'], ['brush', '🖌️'], ['fill', '🪣'], ['pattern', '🌈'], ['sticker', '⭐'], ['eraser', '🧽']];
function layout() { dpr = Math.min(devicePixelRatio || 1, 2.5); VW = innerWidth; VH = innerHeight; land = VW > VH * 1.15; document.body.classList.toggle('land', land); cv.width = VW * dpr; cv.height = VH * dpr; cv.style.width = VW + 'px'; cv.style.height = VH + 'px'; $('fin').width = VW; $('fin').height = VH;
  const box = $('box'), tl = $('tools'); const top = 64;
  if (land) { Object.assign(box.style, { top: '0', bottom: '0', right: '0', left: 'auto', width: '84px', height: 'auto' }); Object.assign(tl.style, { top: top + 'px', right: '88px', left: 'auto', bottom: '8px', width: 'auto' }); }
  else { Object.assign(box.style, { left: '0', right: '0', bottom: '0', top: 'auto', height: 'calc(84px + env(safe-area-inset-bottom))', width: 'auto' }); Object.assign(tl.style, { left: '0', right: '0', bottom: 'calc(88px + env(safe-area-inset-bottom))', top: 'auto' }); }
  const tw = land ? tl.offsetWidth + 92 : 0, th = land ? 0 : tl.offsetHeight + 92; const aw = VW - tw - 16, ah = VH - top - th - 12; const s = Math.min(aw, ah) / W; rect = { s, x: 8 + (aw - W * s) / 2, y: top + (ah - W * s) / 2 }; dirty = true; }
addEventListener('resize', layout);
let hintCol = false, acts = 0; const hintOff = () => { if (hintCol) { hintCol = false; const c = $('box').querySelector('.cr.sel'); if (c) c.classList.remove('blink'); } if (++acts === 14) $('doneBtn').classList.add('blink'); };
function renderTools() { $('tools').innerHTML = TOOLS.map(([k, ic]) => `<button class="tb" data-t="${k}" aria-pressed="${k === tool}">${ic}</button>`).join('') + (tool === 'crayon' || tool === 'brush' || tool === 'eraser' || tool === 'sticker' ? `<div class="sz">${SIZES.map((s, i) => `<button data-s="${i}" aria-pressed="${i === size}"><i style="width:${8 + i * 7}px;height:${8 + i * 7}px"></i></button>`).join('')}</div>` : '');
  const bx = $('box'); if (tool === 'pattern') bx.innerHTML = PATS.map(k => `<button class="sw2${k === pat ? ' sel' : ''}" data-p="${k}"><canvas width="62" height="62" data-pc="${k}"></canvas></button>`).join('');
  else if (tool === 'sticker') bx.innerHTML = STK.map(k => `<button class="sw2${k === stk ? ' sel' : ''}" data-k="${k}"><canvas width="62" height="62" data-sc="${k}"></canvas></button>`).join('');
  else bx.innerHTML = COLS.map((c, i) => `<button class="cr${i === col ? ' sel' + (hintCol ? ' blink' : '') : ''}${c === 'rainbow' ? ' rb2' : ''}" data-c="${i}" style="--c:${c}"></button>`).join('');
  bx.querySelectorAll('[data-pc]').forEach(c => { const x = c.getContext('2d'); drawPattern(x, c.dataset.pc, baseCol(), 62, 62); });
  bx.querySelectorAll('[data-sc]').forEach(c => c.getContext('2d').drawImage(sticker(c.dataset.sc), 2, 2, 58, 58));
  requestAnimationFrame(layout); }
const baseCol = () => COLS[col] === 'rainbow' ? '#ff5fb0' : COLS[col];
$('tools').onclick = e => { const b = e.target.closest('[data-t]'), s = e.target.closest('[data-s]'); A.ac(); if (b) { tool = b.dataset.t; S.tool = tool; A.tone(700, .05, 'triangle', .05); } if (s) { size = +s.dataset.s; S.size = size; A.tone(500 + size * 150, .05, 'sine', .05); } S.save(); renderTools(); };
$('box').onclick = e => { const c = e.target.closest('[data-c]'), p = e.target.closest('[data-p]'), k = e.target.closest('[data-k]'); A.ac(); if (c) { col = +c.dataset.c; S.col = col; S.save(); A.tone(520 + col * 25, .06, 'sine', .05); if (tool === 'fill' || tool === 'eraser') { } } if (p) { pat = p.dataset.p; A.tone(800, .06, 'triangle', .05); } if (k) { stk = k.dataset.k; A.tone(900, .06, 'triangle', .05); } renderTools(); };

/* ---------- open page ---------- */
async function openPage(i) { page = typeof i === 'object' ? i : PAGES[i]; $('loading').hidden = false; await new Promise(r => setTimeout(r, 20)); B = buildPage(page); paint = document.createElement('canvas'); paint.width = paint.height = W; px = paint.getContext('2d'); stickers = []; undo = []; changed = false;
  const saved = await idb.get(page.id); if (saved && saved.paint) { try { const bm = await createImageBitmap(saved.paint); px.drawImage(bm, 0, 0); } catch (e) { } stickers = saved.stk || []; }
  state = 'play'; hintCol = true; acts = 0; $('doneBtn').classList.remove('blink'); $('title').hidden = true; $('hud').hidden = $('tools').hidden = $('box').hidden = false; renderTools(); layout(); $('loading').hidden = true; dirty = true;
  A.startMusic({ chords: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], bpm: 92, lead: true, kick: false, vol: .5 });
  if (!S.tut) { S.tut = 1; S.save(); toast(T('בחרו צבע וצבעו! הצבע תמיד נשאר בתוך הקווים 🖍️', 'Pick a color and color! It always stays inside the lines 🖍️'), 5000); } }
function snapshot() { const c = document.createElement('canvas'); c.width = c.height = W; c.getContext('2d').drawImage(paint, 0, 0); undo.push({ c, stk: stickers.slice() }); if (undo.length > 10) undo.shift(); changed = true; }
$('undoBtn').onclick = () => { const u = undo.pop(); if (!u) { A.tone(200, .1, 'square', .03); return; } px.globalCompositeOperation = 'copy'; px.drawImage(u.c, 0, 0); px.globalCompositeOperation = 'source-over'; stickers = u.stk; dirty = true; A.tone(400, .08, 'triangle', .05); };
$('clrBtn').onclick = () => { $('cfT').textContent = T('למחוק את כל הציור?', 'Erase the whole picture?'); $('cfNo').textContent = T('לא', 'No'); $('cfYes').textContent = T('כן, למחוק', 'Yes, erase'); $('cfSheet').hidden = false; };
$('cfNo').onclick = () => $('cfSheet').hidden = true;
$('cfYes').onclick = () => { $('cfSheet').hidden = true; snapshot(); px.clearRect(0, 0, W, W); stickers = []; dirty = true; A.noise(.5, 'highpass', 2000, .7, .1); };

/* ---------- painting ---------- */
const toPage = (x, y) => [(x - rect.x) / rect.s, (y - rect.y) / rect.s];
const labAt = (X, Y) => { X = Math.round(X); Y = Math.round(Y); if (X < 0 || Y < 0 || X >= W || Y >= W) return -1; return B.label[Y * W + X]; };
let stroke = null;
function strokeStyleFor() { if (tool === 'eraser') return '#000'; const c = COLS[col]; if (c === 'rainbow') { hue = (hue + 3) % 360; return `hsl(${hue},95%,58%)`; } if (tool === 'crayon') return tx.createPattern(grain(c), 'repeat'); return c; }
function seg(a, b) { const m = maskOf(B, stroke.id); const w = SIZES[size] * (tool === 'eraser' ? 1.4 : 1); const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - w)), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - w)), x1 = Math.min(W, Math.ceil(Math.max(a[0], b[0]) + w)), y1 = Math.min(W, Math.ceil(Math.max(a[1], b[1]) + w)); if (x1 <= x0 || y1 <= y0) return;
  tx.globalCompositeOperation = 'source-over'; tx.clearRect(x0, y0, x1 - x0, y1 - y0); tx.lineCap = 'round'; tx.lineJoin = 'round'; tx.lineWidth = w; tx.strokeStyle = strokeStyleFor(); tx.beginPath(); tx.moveTo(a[0], a[1]); tx.lineTo(b[0] + .01, b[1]); tx.stroke();
  tx.globalCompositeOperation = 'destination-in'; tx.drawImage(m, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); tx.globalCompositeOperation = 'source-over';
  px.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over'; px.drawImage(tmp, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); px.globalCompositeOperation = 'source-over'; dirty = true; }
function fillRegion(id, k) { const m = maskOf(B, id), [x0, y0, x1, y1] = m.bb; const w = x1 - x0, h = y1 - y0; if (w <= 0) return; snapshot(); tx.clearRect(x0, y0, w, h); tx.save(); tx.translate(x0, y0);
  if (k) drawPattern(tx, k, baseCol(), w, h); else { const c = COLS[col]; if (c === 'rainbow') { const g = tx.createLinearGradient(0, 0, w, h); ['#ff3b3b', '#ff8a1f', '#ffd21f', '#4fdc5a', '#45c4ff', '#7a4aff'].forEach((q, i) => g.addColorStop(i / 5, q)); tx.fillStyle = g; } else tx.fillStyle = c; tx.fillRect(0, 0, w, h); } tx.restore();
  tx.globalCompositeOperation = 'destination-in'; tx.drawImage(m, x0, y0, w, h, x0, y0, w, h); tx.globalCompositeOperation = 'source-over'; fillAnim = { x0, y0, w, h, t: 0 }; dirty = true; }
let fillAnim = null;
const ptrs = new Map();
cv.addEventListener('pointerdown', e => { if (state !== 'play') return; A.ac(); cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, 1); if (ptrs.size > 1) { stroke = null; A.loopOff('scr'); return; } const p = toPage(e.clientX, e.clientY); const id = labAt(p[0], p[1]); if (id < 0) return;
  if (tool === 'fill' || tool === 'pattern') { hintOff(); if (fillAnim) commitFill(); fillRegion(id, tool === 'pattern' ? pat : null); A.tone(300, .25, 'sine', .08, 0, 900); A.noise(.25, 'bandpass', 1500, 1, .05); sparkle(e.clientX, e.clientY); return; }
  if (tool === 'sticker') { snapshot(); stickers.push({ k: stk, x: p[0], y: p[1], s: [.6, .9, 1.3][size], r: (Math.random() - .5) * .5 }); dirty = true; A.tone(880, .08, 'triangle', .07); A.tone(1320, .12, 'triangle', .05, .06); sparkle(e.clientX, e.clientY); return; }
  hintOff(); snapshot(); stroke = { id, last: p }; seg(p, p); A.loopOn('scr', 'bandpass', tool === 'crayon' ? 2600 : 1200, .9, tool === 'crayon' ? .045 : .02); });
cv.addEventListener('pointermove', e => { if (!stroke || !ptrs.has(e.pointerId)) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const ev of evs.length ? evs : [e]) { const p = toPage(ev.clientX, ev.clientY); seg(stroke.last, p); stroke.last = p; } const l = A.loop('scr'); if (l && l.fl) l.fl.frequency.value = (tool === 'crayon' ? 2200 : 1000) + Math.random() * 600; });
const up = e => { ptrs.delete(e.pointerId); if (stroke) { stroke = null; A.loopOff('scr'); } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
function commitFill() { const f = fillAnim; if (!f) return; px.drawImage(tmp, f.x0, f.y0, f.w, f.h, f.x0, f.y0, f.w, f.h); fillAnim = null; dirty = true; }

/* ---------- done / save ---------- */
async function save() { if (!page || !paint) return; commitFill(); const blob = await new Promise(r => paint.toBlob(r, 'image/png')); await idb.set(page.id, { paint: blob, stk: stickers }); const c = document.createElement('canvas'); c.width = c.height = 220; const x = c.getContext('2d'); compose(x, 220 / W); try { S.th[page.id] = c.toDataURL('image/jpeg', .82); } catch (e) { } S.save(); changed = false; }
$('doneBtn').onclick = async () => { A.ac(); $('doneBtn').classList.remove('blink'); A.voice('yay', 1.3); [523, 659, 784, 1047, 1319].forEach((f, i) => A.tone(f, .25, 'triangle', .07, i * .1)); confetti(); await save(); toast(T('איזה יופי! הציור נשמר בגלריה ⭐', 'Beautiful! Saved to your gallery ⭐'), 2600); };
$('galBtn').onclick = async () => { $('galBtn').classList.remove('blink'); if (state === 'learn' || state === 'mys') { A.ac(); A.tone(500, .06, 'triangle', .05); showTitle(); return; } if (changed) await save(); showTitle(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && changed) save(); });

/* ---------- rendering ---------- */
function compose(x, k) { x.save(); x.scale(k, k); x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); x.drawImage(paint, 0, 0); if (fillAnim) { const f = fillAnim, t = Math.min(1, f.t); x.save(); x.beginPath(); const cx0 = f.x0 + f.w / 2, cy0 = f.y0 + f.h / 2; x.arc(cx0, cy0, Math.hypot(f.w, f.h) * .55 * t, 0, 7); x.clip(); x.drawImage(tmp, f.x0, f.y0, f.w, f.h, f.x0, f.y0, f.w, f.h); x.restore(); }
  for (const s of stickers) { x.save(); x.translate(s.x, s.y); x.rotate(s.r); const z = 120 * s.s; x.drawImage(sticker(s.k), -z / 2, -z / 2, z, z); x.restore(); } x.drawImage(B.line, 0, 0); x.restore(); }
function draw() { cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = '#fff6e8'; cx.fillRect(0, 0, VW, VH); if (state === 'learn') return drawLearn(); if (state === 'mys') return drawMys(); if (state !== 'play' || !B) return;
  cx.save(); cx.shadowColor = 'rgba(60,40,80,.18)'; cx.shadowBlur = 24; cx.shadowOffsetY = 6; cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect(rect.x - 6, rect.y - 6, W * rect.s + 12, W * rect.s + 12, 22); cx.fill(); cx.restore();
  cx.save(); cx.beginPath(); cx.roundRect(rect.x, rect.y, W * rect.s, W * rect.s, 16); cx.clip(); cx.translate(rect.x, rect.y); compose(cx, rect.s); cx.restore(); }
const fin = $('fin'), fx = fin.getContext('2d'); let conf = [];
function confetti() { const cols = ['#ff3b3b', '#ffd21f', '#45c4ff', '#4fdc5a', '#c44aff', '#ff8a1f']; for (let i = 0; i < 150; i++) conf.push({ x: VW / 2, y: VH * .4, vx: (Math.random() - .5) * 15, vy: -Math.random() * 14 - 4, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % 6], s: 7 + Math.random() * 6, life: 3, st: i % 3 === 0 }); }
function sparkle(x, y) { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; conf.push({ x, y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4 - 1, r: 0, vr: .2, c: ['#ffd21f', '#fff', '#ff8ad0'][i % 3], s: 8, life: .6, st: 1, ng: 1 }); } }
let last = performance.now();
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; A.tick();
  if (fillAnim) { fillAnim.t += dt / .35; dirty = true; if (fillAnim.t >= 1) commitFill(); }
  if (state === 'learn' || state === 'mys') { animT += dt; dirty = true; }
  if (dirty) { dirty = false; draw(); }
  fx.clearRect(0, 0, VW, VH); for (let i = conf.length - 1; i >= 0; i--) { const c = conf[i]; if (!c.ng) c.vy += .35; c.x += c.vx; c.y += c.vy; c.r += c.vr; c.life -= dt; if (c.life <= 0) { conf.splice(i, 1); continue; } fx.save(); fx.globalAlpha = Math.min(1, c.life * 2); fx.translate(c.x, c.y); fx.rotate(c.r); fx.fillStyle = c.c; if (c.st) fx.fill(STAR(0, 0, c.s, c.s * .45)); else fx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2); fx.restore(); } }

/* ---------- gallery ---------- */
const prevCache = {};
function previewOf(pg) { if (prevCache[pg.id]) return prevCache[pg.id]; const { line } = buildPage(pg, 220); const c = document.createElement('canvas'); c.width = c.height = 220; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 220, 220); x.drawImage(line, 0, 0); if (pg.id === 'free') { x.font = '80px serif'; x.textAlign = 'center'; x.fillText('✏️', 110, 140); } return prevCache[pg.id] = c.toDataURL(); }
function renderGal() { renderTabs(); if (TAB === 'learn') return renderLearnGal(); if (TAB === 'mys') return renderMysGal(); $('gal').innerHTML = PAGES.map((pg, i) => `<button class="pc" data-i="${i}"><img src="${S.th[pg.id] || ''}" data-p="${i}" alt=""><b>${pg.n}</b>${S.th[pg.id] ? '<span class="ok">⭐</span>' : ''}</button>`).join('');
  const imgs = [...$('gal').querySelectorAll('img')].filter(im => !im.getAttribute('src')); let k = 0; const step = () => { const im = imgs[k++]; if (!im) return; im.src = previewOf(PAGES[+im.dataset.p]); setTimeout(step, 0); }; setTimeout(step, 20); }
$('gal').onclick = e => { const lb = e.target.closest('[data-l]'), mb = e.target.closest('[data-m]'); if (lb) { A.ac(); A.tone(660, .06, 'triangle', .05); openLearn(+lb.dataset.l); return; } if (mb) { A.ac(); A.tone(660, .06, 'triangle', .05); openMys(+mb.dataset.m); return; } const b = e.target.closest('[data-i]'); if (!b) return; A.ac(); A.tone(660, .06, 'triangle', .05); openPage(+b.dataset.i); };
function showTitle() { state = 'title'; A.allOff(); A.stopMusic(); $('title').hidden = false; $('hud').hidden = $('tools').hidden = $('box').hidden = true; $('lt').hidden = true; $('lEnd').hidden = true; $('zbar').hidden = true; modeUI(); renderGal(); dirty = true; }
$('galBtn').innerHTML = ICO.grid('#3a5ad8'); $('undoBtn').innerHTML = ICO.undo('#3a5ad8'); $('homeT').innerHTML = ICO.home('#3a5ad8'); soundButton('sndBtn', S, A, '#3a5ad8'); hubButtons(['homeT'], A);
$('tSub').textContent = T('בחרו ציור, קחו צבע וצבעו – הצבע תמיד נשאר בפנים! אפשר גם דפוסים ומדבקות ✨', 'Pick a picture, grab a crayon and color – it always stays inside the lines! Patterns and stickers too ✨');
/* ================= MODES: coloring · learn to draw · mystery picture ================= */
let TAB = S.tab || 'color', animT = 0;
function renderTabs() { const tabs = [['color', '🖍️', T('צביעה', 'Coloring')], ['learn', '✏️', T('לומדים לצייר', 'Learn to draw')], ['mys', '❓', T('תמונת הפתעה', 'Mystery picture')]];
  $('tabs').innerHTML = tabs.map(([k, ic, n]) => `<button class="ctab t-${k}${k === TAB ? ' on' : ''}" data-tab="${k}"><span>${ic}</span><em>${n}</em></button>`).join('');
  $('tSub').textContent = TAB === 'learn' ? T('בוחרים חיה ומציירים אותה צעד אחרי צעד – פשוט עוקבים אחרי הנקודה! ✏️', 'Pick an animal and draw it step by step – just follow the dot! ✏️')
    : TAB === 'mys' ? T('צובעים כל משבצת לפי המספר שלה – ורק בסוף מגלים מה מסתתר בתמונה! 🎁', 'Color each square by its number – and only at the end discover what is hiding! 🎁')
    : T('בחרו ציור, קחו צבע וצבעו – הצבע תמיד נשאר בפנים! אפשר גם דפוסים ומדבקות ✨', 'Pick a picture, grab a crayon and color – it always stays inside the lines! Patterns and stickers too ✨'); }
$('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b || b.dataset.tab === TAB) return; A.ac(); A.tone(600, .06, 'triangle', .05); TAB = b.dataset.tab; S.tab = TAB; S.save(); renderGal(); };
function modeUI() { const l = state === 'learn' || state === 'mys'; for (const id of ['undoBtn', 'clrBtn', 'doneBtn']) $(id).hidden = l; $('skipBtn').hidden = state !== 'learn'; }

/* ---------- LEARN TO DRAW: very simple animals, one line at a time ---------- */
// shapes in 1000-space: e = ellipse/circle (colorable area), p = polygon (closed → colorable area, open → line), q = soft curve (line), d = dot (tap)
const e_ = (cx, cy, rx, ry, r = 0, z = 0) => ({ k: 'e', cx, cy, rx, ry: ry ?? rx, r, z });
const p_ = (pts, closed = true, z = 0) => ({ k: 'p', pts, closed, z });
const q_ = pts => ({ k: 'q', pts });
const d_ = (cx, cy, r = 20) => ({ k: 'd', cx, cy, r });
const LEARN = [
  { id: 'cat', n: T('חתול', 'Kitty'), steps: [
    [T('עיגול גדול – הראש', 'A big circle – the head'), [e_(500, 400, 165, 150, 0, 3)]],
    [T('שתי אוזניים משולשות', 'Two triangle ears'), [p_([[372, 318], [388, 168], [474, 258]], true, 2), p_([[628, 318], [612, 168], [526, 258]], true, 2)]],
    [T('גוף עגול למטה', 'A round body below'), [e_(500, 700, 150, 135, 0, 1)]],
    [T('זנב מתולתל', 'A curly tail'), [e_(690, 700, 38, 120, .55, 0)]],
    [T('לוחצים על העיניים', 'Tap the eyes'), [d_(440, 390, 22), d_(560, 390, 22)]],
    [T('אף קטן וחיוך', 'A little nose and a smile'), [p_([[482, 438], [518, 438], [500, 460]], true, 4), q_([[455, 470], [478, 495], [500, 470]]), q_([[500, 470], [522, 495], [545, 470]])]],
    [T('שפם!', 'Whiskers!'), [q_([[420, 455], [340, 440]]), q_([[420, 475], [340, 485]]), q_([[580, 455], [660, 440]]), q_([[580, 475], [660, 485]])]]] },
  { id: 'bunny', n: T('ארנב', 'Bunny'), steps: [
    [T('עיגול לראש', 'A circle for the head'), [e_(500, 450, 145, 135, 0, 3)]],
    [T('שתי אוזניים ארוכות', 'Two long ears'), [e_(435, 220, 45, 130, -.12, 2), e_(565, 220, 45, 130, .12, 2)]],
    [T('גוף עגול', 'A round body'), [e_(500, 730, 140, 125, 0, 1)]],
    [T('לוחצים על העיניים', 'Tap the eyes'), [d_(450, 430, 20), d_(550, 430, 20)]],
    [T('אף קטן', 'A tiny nose'), [e_(500, 485, 20, 15, 0, 4)]],
    [T('פה של ארנב', 'A bunny mouth'), [q_([[500, 500], [500, 525]]), q_([[470, 530], [485, 548], [500, 525]]), q_([[500, 525], [515, 548], [530, 530]])]],
    [T('כפות רגליים', 'Feet'), [e_(430, 850, 55, 32, 0, 2), e_(570, 850, 55, 32, 0, 2)]]] },
  { id: 'bear', n: T('דובי', 'Teddy'), steps: [
    [T('עיגול גדול לראש', 'A big circle for the head'), [e_(500, 420, 170, 160, 0, 3)]],
    [T('שתי אוזניים עגולות', 'Two round ears'), [e_(355, 285, 60, 60, 0, 2), e_(645, 285, 60, 60, 0, 2)]],
    [T('אליפסה לחוטם', 'An oval for the snout'), [e_(500, 485, 75, 55, 0, 4)]],
    [T('לוחצים על העיניים והאף', 'Tap the eyes and nose'), [d_(440, 395, 20), d_(560, 395, 20), d_(500, 462, 22)]],
    [T('חיוך', 'A smile'), [q_([[470, 500], [500, 525], [530, 500]])]],
    [T('גוף גדול', 'A big body'), [e_(500, 760, 165, 140, 0, 1)]],
    [T('בטן עגולה', 'A round tummy'), [e_(500, 780, 85, 80, 0, 2)]]] },
  { id: 'fish', n: T('דג', 'Fish'), steps: [
    [T('אליפסה גדולה – הגוף', 'A big oval – the body'), [e_(450, 500, 250, 160, 0, 2)]],
    [T('זנב משולש', 'A triangle tail'), [p_([[690, 500], [860, 370], [860, 630]], true, 1)]],
    [T('סנפיר למעלה', 'A fin on top'), [p_([[380, 355], [470, 250], [560, 360]], true, 1)]],
    [T('לוחצים על העין', 'Tap the eye'), [d_(320, 460, 26)]],
    [T('חיוך קטן', 'A little smile'), [q_([[260, 530], [290, 555], [320, 535]])]],
    [T('בועות!', 'Bubbles!'), [e_(220, 300, 30, 30, 0, 3), e_(170, 200, 20, 20, 0, 3)]]] },
  { id: 'chick', n: T('אפרוח', 'Chick'), steps: [
    [T('עיגול גדול – הגוף', 'A big circle – the body'), [e_(500, 640, 200, 180, 0, 1)]],
    [T('עיגול קטן – הראש', 'A small circle – the head'), [e_(500, 350, 130, 125, 0, 2)]],
    [T('מקור משולש', 'A triangle beak'), [p_([[485, 380], [560, 400], [485, 420]], true, 3)]],
    [T('לוחצים על העין', 'Tap the eye'), [d_(470, 330, 20)]],
    [T('כנף', 'A wing'), [e_(420, 650, 80, 55, -.4, 3)]],
    [T('רגליים', 'Legs'), [q_([[450, 815], [440, 880]]), q_([[550, 815], [560, 880]]), q_([[410, 885], [470, 885]]), q_([[530, 885], [590, 885]])]]] },
  { id: 'owl', n: T('ינשוף', 'Owl'), steps: [
    [T('אליפסה גדולה – הגוף', 'A big oval – the body'), [e_(500, 560, 220, 270, 0, 1)]],
    [T('אוזניים מחודדות', 'Pointy ears'), [p_([[330, 380], [340, 250], [420, 320]], true, 0), p_([[670, 380], [660, 250], [580, 320]], true, 0)]],
    [T('שתי עיניים גדולות', 'Two big eyes'), [e_(420, 440, 72, 72, 0, 2), e_(580, 440, 72, 72, 0, 2)]],
    [T('לוחצים על האישונים', 'Tap the pupils'), [d_(425, 445, 26), d_(575, 445, 26)]],
    [T('מקור קטן', 'A little beak'), [p_([[475, 500], [525, 500], [500, 545]], true, 3)]],
    [T('שתי כנפיים', 'Two wings'), [e_(300, 640, 50, 130, .2, 2), e_(700, 640, 50, 130, -.2, 2)]],
    [T('בטן עם נוצות', 'A feathery tummy'), [q_([[440, 640], [460, 665], [480, 640]]), q_([[520, 640], [540, 665], [560, 640]]), q_([[480, 700], [500, 725], [520, 700]])]]] },
];
function shapePath(s) { const p = P(); if (s.k === 'e') p.ellipse(s.cx, s.cy, s.rx, s.ry, s.r, 0, PI * 2); else if (s.k === 'd') p.arc(s.cx, s.cy, s.r, 0, PI * 2);
  else if (s.k === 'p') { s.pts.forEach(([a, b], i) => i ? p.lineTo(a, b) : p.moveTo(a, b)); if (s.closed) p.closePath(); }
  else if (s.k === 'q') { const t = s.pts; p.moveTo(t[0][0], t[0][1]); if (t.length === 2) p.lineTo(t[1][0], t[1][1]); else { for (let i = 1; i < t.length - 1; i++) { const m = i < t.length - 2 ? [(t[i][0] + t[i + 1][0]) / 2, (t[i][1] + t[i + 1][1]) / 2] : t[i + 1]; p.quadraticCurveTo(t[i][0], t[i][1], m[0], m[1]); } } }
  return p; }
function shapePts(s) { const out = []; if (s.k === 'd') return [[s.cx, s.cy]];
  if (s.k === 'e') { const n = Math.max(24, Math.round((s.rx + s.ry) / 9)); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, x = Math.cos(a) * s.rx, y = Math.sin(a) * s.ry; out.push([s.cx + x * Math.cos(s.r) - y * Math.sin(s.r), s.cy + x * Math.sin(s.r) + y * Math.cos(s.r)]); } return out; }
  let pts = s.pts; if (s.k === 'q' && pts.length > 2) { pts = []; const t = s.pts; let a = t[0]; for (let i = 1; i < t.length - 1; i++) { const m = i < t.length - 2 ? [(t[i][0] + t[i + 1][0]) / 2, (t[i][1] + t[i + 1][1]) / 2] : t[i + 1]; for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push([(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * t[i][0] + u * u * m[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * t[i][1] + u * u * m[1]]); } a = m; } }
  const seq = s.k === 'p' && s.closed ? [...pts, pts[0]] : pts; for (let i = 0; i < seq.length - 1; i++) { const [a, b] = [seq[i], seq[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 18)); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  if (!(s.k === 'p' && s.closed)) out.push(seq[seq.length - 1]); return out; }
// a learned animal becomes a normal coloring page: closed shapes = colorable areas (sorted by z), lines + dots = details
function learnPage(an, upto = an.steps.length) { const sh = an.steps.slice(0, upto).flatMap(s => s[1]);
  const areas = sh.filter(s => s.k === 'e' || (s.k === 'p' && s.closed)).sort((a, b) => (a.z || 0) - (b.z || 0)), lines = sh.filter(s => s.k === 'q' || (s.k === 'p' && !s.closed)), dots = sh.filter(s => s.k === 'd');
  return { id: 'learn-' + an.id, n: an.n, parts: () => areas.map(shapePath), det(x) { for (const s of lines) x.stroke(shapePath(s)); for (const s of dots) { x.fillStyle = '#1e1b2e'; x.fill(shapePath(s)); x.fillStyle = '#fff'; x.beginPath(); x.arc(s.cx - s.r * .3, s.cy - s.r * .35, s.r * .36, 0, 7); x.fill(); } } }; }
let LR = null; // { an, i (step), pts: [{p,on}], line canvas, kid strokes, drawing }
const LT = $('lt'), LE = $('lEnd');
function openLearn(i) { const an = LEARN[i]; LR = { an, idx: i, i: 0, line: null, kid: [], cur: null, done: false, fin: null }; state = 'learn'; $('title').hidden = true; $('hud').hidden = false; $('tools').hidden = $('box').hidden = true; LE.hidden = true; modeUI(); layout(); learnStep(0);
  A.startMusic({ chords: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], bpm: 88, lead: true, kick: false, vol: .4 }); }
function learnStep(k) { LR.i = k; LR.kid = []; const st = LR.an.steps[k]; if (!st) return learnDone();
  LR.line = k ? buildPage(learnPage(LR.an, k), 1000).line : null; LR.shapes = st[1].map(s => ({ s, pts: shapePts(s).map(p => ({ p, on: false })) }));
  LT.hidden = false; LT.innerHTML = `<b>${st[0]}</b><span>${LR.an.steps.map((_, j) => `<i class="${j < k ? 'ok' : j === k ? 'now' : ''}"></i>`).join('')}</span>`; dirty = true; }
function learnCover(a, b) { if (!LR || LR.done) return; const TOL = 62; for (const sh of LR.shapes) { if (sh.s.k === 'd') continue; for (const q of sh.pts) { if (q.on) continue; const [px, py] = q.p, vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1; const t = clamp(((px - a[0]) * vx + (py - a[1]) * vy) / L2, 0, 1); if (Math.hypot(a[0] + vx * t - px, a[1] + vy * t - py) < TOL) q.on = true; } } }
const learnRatio = () => { let n = 0, on = 0; for (const sh of LR.shapes) for (const q of sh.pts) { n++; if (q.on) on++; } return n ? on / n : 1; };
function learnCheck(final) { const r = learnRatio(); if (r >= .8 || (final && r >= .6)) { A.voice('yay', 1.4 + LR.i * .05); A.tone(784, .12, 'triangle', .07); A.tone(1175, .18, 'triangle', .06, .08); const c = LR.shapes[0].s, q = c.k === 'd' || c.k === 'e' ? [c.cx, c.cy] : c.pts[0]; sparkle(rect.x + q[0] * rect.s, rect.y + q[1] * rect.s); learnStep(LR.i + 1); } }
function learnDone() { LR.done = true; LR.line = buildPage(learnPage(LR.an), 1000).line; LT.hidden = true; A.voice('wow', 1.3); [523, 659, 784, 1047].forEach((f, j) => A.tone(f, .25, 'triangle', .07, j * .1)); confetti();
  S.learned = S.learned || {}; S.learned[LR.an.id] = 1; S.save(); LE.hidden = false; $('lColor').classList.add('blink'); $('lEndT').textContent = T(`כל הכבוד! ציירת ${LR.an.n} 🎉`, `Well done! You drew a ${LR.an.n} 🎉`); dirty = true; }
$('lColor').textContent = T('🖍️ לצבוע אותו', '🖍️ Color it'); $('lAgain').textContent = T('↩️ שוב', '↩️ Again');
$('lColor').onclick = () => { if (!LR) return; A.ac(); LE.hidden = true; const pg = learnPage(LR.an); LR = null; openPage(pg).then(modeUI); };
$('lAgain').onclick = () => { if (!LR) return; A.ac(); const i = LR.idx; openLearn(i); };
$('skipBtn').onclick = () => { if (state !== 'learn' || !LR || LR.done) return; A.ac(); A.tone(500, .08, 'triangle', .05); learnStep(LR.i + 1); };
function drawLearn() { if (!LR) return; const s = rect.s; cx.save(); cx.shadowColor = 'rgba(60,40,80,.18)'; cx.shadowBlur = 24; cx.shadowOffsetY = 6; cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect(rect.x - 6, rect.y - 6, W * s + 12, W * s + 12, 22); cx.fill(); cx.restore();
  cx.save(); cx.translate(rect.x, rect.y); cx.scale(s, s);
  // faint full animal in the corner as a target picture
  if (!LR.done) { if (!LR.prev) LR.prev = buildPage(learnPage(LR.an), 220).line; cx.globalAlpha = .9; cx.fillStyle = '#fff6e8'; cx.beginPath(); cx.roundRect(800, 20, 190, 190, 24); cx.fill(); cx.globalAlpha = .75; cx.drawImage(LR.prev, 805, 25, 180, 180); cx.globalAlpha = 1; }
  if (LR.line) cx.drawImage(LR.line, 0, 0, 1000 * (W / 1000), 1000 * (W / 1000));
  if (!LR.done) { const pulse = .5 + .5 * Math.sin(animT * 5);
    for (const sh of LR.shapes) { if (sh.s.k === 'd') { const d = sh.s, on = sh.pts[0].on; cx.fillStyle = on ? '#1e1b2e' : `rgba(255,122,58,${.35 + pulse * .35})`; cx.beginPath(); cx.arc(d.cx * W / 1000, d.cy * W / 1000, d.r * (on ? 1 : 1.5 + pulse * .4), 0, 7); cx.fill(); continue; }
      cx.save(); cx.scale(W / 1000, W / 1000); cx.setLineDash([18, 16]); cx.lineDashOffset = -animT * 60; cx.lineWidth = 16; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.strokeStyle = '#9cc8ff'; cx.stroke(shapePath(sh.s)); cx.setLineDash([]);
      cx.fillStyle = '#ff7a3a'; for (const q of sh.pts) if (q.on) { cx.beginPath(); cx.arc(q.p[0], q.p[1], 7, 0, 7); cx.fill(); } cx.restore(); }
    // kid's own strokes
    cx.save(); cx.scale(W / 1000, W / 1000); cx.strokeStyle = 'rgba(38,34,54,.85)'; cx.lineWidth = 13; cx.lineCap = 'round'; cx.lineJoin = 'round'; for (const k of LR.kid) { if (k.length < 2) continue; cx.beginPath(); cx.moveTo(k[0][0], k[0][1]); for (const q of k) cx.lineTo(q[0], q[1]); cx.stroke(); } cx.restore();
    // the guide dot runs along the first unfinished line to show the way
    const g = LR.shapes.find(sh => sh.s.k !== 'd' && sh.pts.some(q => !q.on)); if (g) { const n = g.pts.length, u = (animT * .55) % 1.25, j = Math.min(n - 1, Math.floor(Math.min(1, u) * n)), q = g.pts[j].p; cx.save(); cx.scale(W / 1000, W / 1000); cx.fillStyle = '#ff7a3a'; cx.shadowColor = 'rgba(255,122,58,.6)'; cx.shadowBlur = 18; cx.beginPath(); cx.arc(q[0], q[1], 17 + pulse * 4, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(q[0], q[1], 7, 0, 7); cx.fill(); cx.restore(); } }
  else { const k = Math.min(1, (animT % 2) / .4), b = 1 + Math.sin(animT * 4) * .015; cx.translate(W / 2, W / 2); cx.scale(b, b); cx.translate(-W / 2, -W / 2); }
  cx.restore(); }
// learn input
let lPtr = null;
cv.addEventListener('pointerdown', e => { if (state !== 'learn' || !LR || LR.done) return; A.ac(); cv.setPointerCapture(e.pointerId); const p = toPage(e.clientX, e.clientY).map(v => v * 1000 / W);
  for (const sh of LR.shapes) if (sh.s.k === 'd' && !sh.pts[0].on && Math.hypot(p[0] - sh.s.cx, p[1] - sh.s.cy) < Math.max(70, sh.s.r * 2.5)) { sh.pts[0].on = true; A.tone(880, .1, 'triangle', .07); sparkle(e.clientX, e.clientY); if (LR.shapes.every(z => z.s.k !== 'd' || z.pts[0].on) && LR.shapes.every(z => z.s.k === 'd')) { setTimeout(() => learnCheck(true), 250); } return; }
  lPtr = { id: e.pointerId, last: p }; LR.kid.push([p]); A.loopOn('scr', 'bandpass', 2600, .9, .04); });
cv.addEventListener('pointermove', e => { if (state !== 'learn' || !lPtr || e.pointerId !== lPtr.id || !LR) return; const p = toPage(e.clientX, e.clientY).map(v => v * 1000 / W); learnCover(lPtr.last, p); LR.kid[LR.kid.length - 1].push(p); lPtr.last = p; const r = learnRatio(); if (r >= .8) { lPtr = null; A.loopOff('scr'); learnCheck(false); } });
const lUp = e => { if (!lPtr || e.pointerId !== lPtr.id) return; lPtr = null; A.loopOff('scr'); if (state === 'learn' && LR && !LR.done) { if (LR.shapes.some(z => z.s.k !== 'd')) learnCheck(true); else if (LR.shapes.every(z => z.pts[0].on)) learnCheck(true); } };
cv.addEventListener('pointerup', lUp); cv.addEventListener('pointercancel', lUp);
function learnThumb(an) { const c = document.createElement('canvas'); c.width = c.height = 220; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 220, 220); x.drawImage(buildPage(learnPage(an), 220).line, 0, 0); return c.toDataURL('image/png'); }
const lthumb = {};
function renderLearnGal() { const L = S.learned || {}; $('gal').innerHTML = LEARN.map((an, i) => `<button class="pc" data-l="${i}"><img src="${lthumb[an.id] || ''}" data-lt="${i}" alt=""><b>${an.n} <small>· ${an.steps.length} ${T('צעדים', 'steps')}</small></b>${L[an.id] ? '<span class="ok">⭐</span>' : ''}</button>`).join('');
  const imgs = [...$('gal').querySelectorAll('[data-lt]')].filter(im => !im.getAttribute('src')); let k = 0; const st = () => { const im = imgs[k++]; if (!im) return; const an = LEARN[+im.dataset.lt]; im.src = lthumb[an.id] = learnThumb(an); setTimeout(st, 0); }; setTimeout(st, 20); }

/* ---------- MYSTERY PICTURE: color by number, the picture is a surprise until the end ---------- */
const MYS = [
  { id: 'berry', n: T('תות!', 'A strawberry!'), pal: ['#bfe8ff', '#ff3b4a', '#3ac24a', '#ffe14a'], rows: ['0000220000', '0002222000', '0011221100', '0111111110', '0131113110', '0111311110', '0011131100', '0001311000', '0000110000', '0000000000'] },
  { id: 'bug', n: T('פרת משה רבנו!', 'A ladybug!'), pal: ['#9be27a', '#ff3b3b', '#1e1b2e', '#ffffff'], rows: ['0000000000', '0003223000', '0002222000', '0011221100', '0121221210', '0111221110', '0121221210', '0011221100', '0001221000', '0000000000'] },
  { id: 'kitty', n: T('חתלתול!', 'A kitty!'), pal: ['#ffe9f3', '#ff9a3a', '#1e1b2e', '#ff6a9a', '#ffffff'], rows: ['000000000000', '010000000010', '011000000110', '011100001110', '011111111110', '114211112411', '112211112211', '111111111111', '111113311111', '111112211111', '011111111110', '001111111100'] },
  { id: 'chick', n: T('אפרוח!', 'A chick!'), pal: ['#bfe8ff', '#ffd21f', '#ff8a1f', '#1e1b2e', '#5ad04a'], rows: ['000000000000', '000011110000', '000111111000', '001113111000', '001111112200', '000111111000', '001111111100', '011111111110', '011111111110', '001111111100', '000200002000', '444444444444'] },
  { id: 'icecream', n: T('גלידה!', 'Ice cream!'), pal: ['#d8f0ff', '#ff8ac0', '#d9a06a', '#ff3b3b', '#a8703a', '#45c4ff'], rows: ['000003300000', '000011110000', '000115111000', '001111151100', '001511111100', '011111115110', '011111111110', '002424242400', '000242424000', '000024240000', '000002400000', '000000000000'] },
  { id: 'frog', n: T('צפרדע!', 'A frog!'), pal: ['#bfe8ff', '#4fc84a', '#ffffff', '#1e1b2e', '#ff6a9a', '#2a8a3a'], rows: ['000000000000', '002220022200', '023320023320', '011111111110', '111111111111', '141111111141', '111333333111', '111111111111', '011111111110', '001100001100', '555555555555', '055555555550'] },
  { id: 'rocket', n: T('טיל לחלל!', 'A space rocket!'), pal: ['#2a3a7a', '#f4f6fa', '#ff3b4a', '#45c4ff', '#ff8a1f', '#ffe14a'], rows: ['00000022000005', '00000222200000', '00002222220000', '00001111110000', '05001133110000', '00001333310000', '00001133110050', '00001111110000', '00021111112000', '00221111112200', '00200111100200', '00000444400000', '00000044000000', '00500000000500'] },
  { id: 'whale', n: T('לוויתן!', 'A whale!'), pal: ['#bfe8ff', '#2a5ad8', '#bfe0ff', '#1e1b2e', '#ffffff', '#3aa8ff'], rows: ['00004040000000', '00000440000000', '00000040000000', '00011111100011', '00111111110110', '01131111111100', '01111111111000', '01122222111000', '00112222110000', '00011111100000', '55555555555555', '55555555555555', '55555555555555', '55555555555555'] },
];
// bigger mystery pictures are drawn in code (unit space 0..1) and turned into number squares
const g_ = {
  rect: (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); },
  ell: (x, c, cx, cy, rx, ry, r = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, rx, ry ?? rx, r, 0, PI * 2); x.fill(); },
  poly: (x, c, pts) => { x.fillStyle = c; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); },
  line: (x, c, w, pts) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); },
};
const { rect: gR, ell: gE, poly: gP, line: gL } = g_;
const MYS2 = [
  // ---- medium ----
  { id: 'balloon', lvl: 1, N: 20, n: T('כדור פורח!', 'A hot air balloon!'), pal: ['#9fd8ff', '#ffffff', '#ff4a4a', '#ffd23a', '#3a7aff', '#a8703a', '#5ac84a'], draw(x) { const [sky, wh, red, yel, blu, br, gr] = this.pal;
    gR(x, sky, 0, 0, 1, 1); gE(x, wh, .18, .2, .13, .06); gE(x, wh, .26, .16, .08, .06); gE(x, wh, .82, .7, .12, .05); gE(x, wh, .76, .66, .07, .05); gR(x, gr, 0, .9, 1, .1);
    x.save(); x.beginPath(); x.ellipse(.5, .37, .27, .3, 0, 0, PI * 2); x.clip(); [red, yel, blu, yel, red].forEach((c, i) => gR(x, c, .23 + i * .108, 0, .108, 1)); x.restore();
    gP(x, red, [[.33, .58], [.67, .58], [.57, .7], [.43, .7]]); gL(x, br, .015, [[.44, .7], [.45, .76]]); gL(x, br, .015, [[.56, .7], [.55, .76]]); gR(x, br, .42, .75, .16, .1); } },
  { id: 'panda', lvl: 1, N: 20, n: T('פנדה!', 'A panda!'), pal: ['#c8eeb0', '#ffffff', '#1e1b2e', '#ff9ab8', '#3aa84a', '#7ad05a'], draw(x) { const [bg, wh, bk, pk, bam, lf] = this.pal;
    gR(x, bg, 0, 0, 1, 1); gR(x, bam, .08, 0, .06, 1); gR(x, bam, .86, 0, .06, 1); gE(x, lf, .19, .3, .08, .035, -.5); gE(x, lf, .81, .55, .08, .035, .5);
    gE(x, wh, .5, .84, .3, .2); gE(x, bk, .3, .3, .1); gE(x, bk, .7, .3, .1); gE(x, wh, .5, .5, .3, .26); gE(x, bk, .39, .48, .08, .1, .5); gE(x, bk, .61, .48, .08, .1, -.5); gE(x, wh, .4, .47, .03); gE(x, wh, .6, .47, .03);
    gE(x, bk, .5, .59, .05, .035); gE(x, pk, .3, .6, .045, .03); gE(x, pk, .7, .6, .045, .03); gE(x, bk, .27, .86, .09, .1); gE(x, bk, .73, .86, .09, .1); } },
  { id: 'boat', lvl: 1, N: 20, n: T('סירה בשקיעה!', 'A boat at sunset!'), pal: ['#ffb46a', '#ffe14a', '#3a8ad8', '#2a5aa8', '#ffffff', '#c8402a', '#ff8a5a'], draw(x) { const [sky, sun, sea, sea2, wh, hull, sky2] = this.pal;
    gR(x, sky2, 0, 0, 1, .3); gR(x, sky, 0, .3, 1, .35); gE(x, sun, .22, .6, .15); gR(x, sea, 0, .63, 1, .37); for (let i = 0; i < 4; i++) gR(x, sea2, .05 + i * .25, .78 + (i % 2) * .08, .14, .035);
    gR(x, hull, .48, .2, .025, .45); gP(x, wh, [[.51, .22], [.51, .6], [.76, .6]]); gP(x, wh, [[.47, .28], [.47, .6], [.27, .6]]); gP(x, hull, [[.22, .63], [.8, .63], [.72, .73], [.3, .73]]); } },
  { id: 'cupcake', lvl: 1, N: 20, n: T('קאפקייק!', 'A cupcake!'), pal: ['#ffe0ef', '#ff8ac0', '#3ac0c0', '#2a9a9a', '#ff3b3b', '#ffe14a', '#45a0ff'], draw(x) { const [bg, fr, cup, cup2, ch, s1, s2] = this.pal;
    gR(x, bg, 0, 0, 1, 1); gP(x, cup, [[.24, .52], [.76, .52], [.68, .92], [.32, .92]]); for (let i = 0; i < 5; i++) gP(x, cup2, [[.27 + i * .105, .52], [.32 + i * .105, .52], [.3 + i * .085 + .04, .92], [.33 + i * .085, .92]]);
    gE(x, fr, .5, .5, .32, .1); gE(x, fr, .5, .4, .26, .1); gE(x, fr, .5, .3, .18, .09); gE(x, ch, .5, .17, .07); gL(x, cup2, .015, [[.5, .12], [.55, .04]]);
    [[.38, .44, s1], [.6, .38, s2], [.47, .3, s1], [.66, .48, s1], [.33, .5, s2], [.55, .48, s2]].forEach(([a, b, c]) => gR(x, c, a, b, .05, .05)); } },
  // ---- hard ----
  { id: 'plane', lvl: 2, N: 30, n: T('מטוס בשמיים!', 'A plane in the sky!'), pal: ['#7ac4ff', '#b8e4ff', '#ffffff', '#ff4a4a', '#2a5ad8', '#ffd23a', '#c8d0dc', '#5a6a80'], draw(x) { const [s1, s2, wh, red, blu, sun, gry, dk] = this.pal;
    gR(x, s1, 0, 0, 1, .5); gR(x, s2, 0, .5, 1, .5); gE(x, sun, .85, .15, .09); [[.15, .75, .16], [.55, .86, .2], [.9, .72, .12], [.3, .25, .1]].forEach(([a, b, r]) => { gE(x, wh, a, b, r, r * .45); gE(x, wh, a - r * .4, b - r * .2, r * .5, r * .4); gE(x, wh, a + r * .3, b - r * .3, r * .55, r * .45); });
    gP(x, gry, [[.42, .5], [.62, .5], [.36, .78], [.27, .78]]); gP(x, gry, [[.45, .42], [.6, .42], [.42, .2], [.35, .2]]); gE(x, wh, .5, .46, .34, .075); gP(x, red, [[.16, .45], [.22, .45], [.13, .25], [.07, .25]]);
    gE(x, blu, .8, .44, .05, .04); for (let i = 0; i < 6; i++) gE(x, blu, .32 + i * .07, .44, .018, .022); gR(x, red, .2, .48, .6, .022); gE(x, dk, .52, .62, .05, .03); gE(x, dk, .48, .3, .04, .025); } },
  { id: 'reef', lvl: 2, N: 30, n: T('שונית אלמוגים!', 'A coral reef!'), pal: ['#3ab0ff', '#2a7ad8', '#ff8a1f', '#ffffff', '#1e1b2e', '#3ac24a', '#ff6aa8', '#f4d890', '#bfe8ff'], draw(x) { const [w1, w2, or, wh, bk, sw, co, sand, bub] = this.pal;
    gR(x, w1, 0, 0, 1, .55); gR(x, w2, 0, .55, 1, .45); gR(x, sand, 0, .86, 1, .14); gE(x, sand, .3, .87, .25, .05); 
    [[.1, .5], [.17, .58], [.86, .55]].forEach(([a, t]) => { gL(x, sw, .04, [[a, .9], [a + .04, t + .15], [a - .02, t + .05], [a + .03, t - .05]]); });
    gE(x, co, .7, .8, .1, .08); gE(x, co, .63, .73, .05, .07); gE(x, co, .77, .72, .04, .08); gE(x, co, .45, .84, .05, .04);
    const fish = (cx, cy, s, d) => { gP(x, or, [[cx - d * .16 * s, cy], [cx - d * .26 * s, cy - .08 * s], [cx - d * .26 * s, cy + .08 * s]]); gE(x, or, cx, cy, .16 * s, .1 * s); gR(x, wh, cx - .05 * s, cy - .1 * s, .035 * s, .2 * s); gR(x, wh, cx + .06 * s, cy - .09 * s, .03 * s, .18 * s); gE(x, bk, cx + d * .1 * s, cy - .02 * s, .02 * s); };
    fish(.42, .38, 1.3, 1); fish(.78, .22, .8, -1); fish(.22, .7, .7, 1); [[.55, .18, .025], [.58, .1, .018], [.3, .2, .02], [.9, .4, .02]].forEach(([a, b, r]) => gE(x, bub, a, b, r)); } },
  { id: 'castle', lvl: 2, N: 30, n: T('טירה!', 'A castle!'), pal: ['#a8dcff', '#b8bcc8', '#8a8ea0', '#ff4a6a', '#3a2a4a', '#8a5230', '#5ac84a', '#ffd23a', '#ffffff'], draw(x) { const [sky, st, st2, roof, win, door, gr, flag, wh] = this.pal;
    gR(x, sky, 0, 0, 1, 1); gE(x, wh, .2, .15, .1, .04); gE(x, wh, .75, .2, .12, .04); gR(x, gr, 0, .85, 1, .15);
    gR(x, st, .25, .45, .5, .42); for (let i = 0; i < 5; i++) gR(x, st, .25 + i * .11, .41, .06, .05); gR(x, st2, .1, .35, .16, .52); gR(x, st2, .74, .35, .16, .52); gR(x, st, .4, .28, .2, .2);
    gP(x, roof, [[.08, .36], [.28, .36], [.18, .14]]); gP(x, roof, [[.72, .36], [.92, .36], [.82, .14]]); gP(x, roof, [[.38, .29], [.62, .29], [.5, .08]]);
    gL(x, win, .01, [[.5, .08], [.5, .02]]); gP(x, flag, [[.505, .02], [.6, .04], [.505, .06]]); gE(x, door, .5, .8, .07, .09); gR(x, door, .43, .8, .14, .07); [[.18, .5], [.82, .5], [.5, .38], [.33, .58], [.67, .58]].forEach(([a, b]) => gR(x, win, a - .025, b, .05, .07)); } },
  { id: 'fox', lvl: 2, N: 30, n: T('שועל ביער!', 'A fox in the forest!'), pal: ['#dff3c8', '#2a8a4a', '#6a4028', '#ff8a2a', '#ffffff', '#1e1b2e', '#5ac84a', '#ffd23a'], draw(x) { const [sky, tree, trunk, fox, wh, bk, gr, sun] = this.pal;
    gR(x, sky, 0, 0, 1, 1); gE(x, sun, .85, .14, .07); [[.12, .6], [.88, .65], [.3, .5]].forEach(([a, t]) => { gR(x, trunk, a - .025, t, .05, .3); gP(x, tree, [[a - .14, t + .02], [a + .14, t + .02], [a, t - .3]]); }); gR(x, gr, 0, .84, 1, .16);
    gE(x, fox, .72, .72, .17, .07, -.6); gE(x, wh, .82, .6, .05, .04, -.6); gE(x, fox, .5, .72, .17, .14); gE(x, wh, .5, .76, .09, .1); gP(x, fox, [[.34, .38], [.38, .22], [.46, .34]]); gP(x, fox, [[.66, .38], [.62, .22], [.54, .34]]); gP(x, bk, [[.36, .3], [.38, .22], [.42, .3]]); gP(x, bk, [[.64, .3], [.62, .22], [.58, .3]]);
    gE(x, fox, .5, .48, .17, .13); gP(x, wh, [[.36, .5], [.5, .64], [.64, .5], [.5, .55]]); gE(x, bk, .44, .45, .022, .028); gE(x, bk, .56, .45, .022, .028); gE(x, bk, .5, .58, .025, .02); gE(x, bk, .42, .85, .04, .025); gE(x, bk, .58, .85, .04, .025); } },
  // ---- expert: long flights ----
  { id: 'city', lvl: 3, N: 40, n: T('עיר בשקיעה!', 'A city at sunset!'), pal: ['#ff9a5a', '#ff6a8a', '#8a5ad8', '#ffe14a', '#2a2a5a', '#3a3a7a', '#4a4a9a', '#ffd86a', '#1a4a8a', '#3a7ad8'], draw(x) { const [s1, s2, s3, sun, b1, b2, b3, win, w1, w2] = this.pal;
    gR(x, s3, 0, 0, 1, .2); gR(x, s2, 0, .2, 1, .2); gR(x, s1, 0, .4, 1, .3); gE(x, sun, .5, .6, .14);
    const bl = (a, w, t, c, seed) => { gR(x, c, a, t, w, .7 - t + .02); const r = rng(seed); for (let y = t + .03; y < .68; y += .05) for (let X = a + .02; X < a + w - .03; X += .045) if (r() < .55) gR(x, win, X, y, .022, .025); };
    bl(.0, .14, .38, b3, 1); bl(.15, .1, .5, b2, 2); bl(.27, .13, .3, b1, 3); bl(.42, .09, .46, b3, 4); bl(.52, .12, .25, b2, 5); bl(.66, .1, .42, b1, 6); bl(.77, .12, .33, b3, 7); bl(.9, .1, .48, b2, 8);
    gR(x, b1, .3, .2, .02, .1); gR(x, w1, 0, .7, 1, .3); for (let i = 0; i < 7; i++) gR(x, w2, .05 + i * .14, .76 + (i % 3) * .07, .08, .02); gR(x, sun, .44, .72, .12, .02); gR(x, sun, .47, .78, .06, .015); } },
  { id: 'space', lvl: 3, N: 40, n: T('הרפתקה בחלל!', 'A space adventure!'), pal: ['#14183a', '#ffffff', '#ffb04a', '#ff7a3a', '#c8c8d8', '#9a9ab0', '#ff4a5a', '#45c4ff', '#4fdc5a', '#2a3a7a'], draw(x) { const [bg, st, pl, pl2, mo, mo2, red, win, gr, neb] = this.pal;
    gR(x, bg, 0, 0, 1, 1); gE(x, neb, .3, .7, .3, .15, -.3); const r = rng(11); for (let i = 0; i < 40; i++) gR(x, st, r(), r(), .018, .018);
    gE(x, pl, .72, .3, .17); gR(x, pl2, .55, .25, .34, .03); gR(x, pl2, .55, .33, .34, .025); x.save(); x.translate(.72, .3); x.rotate(-.35); x.strokeStyle = st; x.lineWidth = .03; x.beginPath(); x.ellipse(0, 0, .3, .06, 0, 0, PI * 2); x.stroke(); x.restore();
    gE(x, mo, .18, .2, .1); gE(x, mo2, .15, .17, .025); gE(x, mo2, .22, .24, .02); gE(x, gr, .85, .82, .08);
    x.save(); x.translate(.36, .66); x.rotate(.5); gE(x, st, 0, 0, .07, .17); gP(x, red, [[-.07, -.06], [0, -.25], [.07, -.06]]); gE(x, win, 0, -.03, .035); gP(x, red, [[-.07, .06], [-.13, .17], [-.06, .14]]); gP(x, red, [[.07, .06], [.13, .17], [.06, .14]]); gP(x, pl, [[-.04, .16], [0, .29], [.04, .16]]); gP(x, pl2, [[-.02, .16], [0, .23], [.02, .16]]); x.restore(); } },
  { id: 'toucan', lvl: 3, N: 40, n: T('טוקן בג׳ונגל!', 'A toucan in the jungle!'), pal: ['#bfe8a0', '#2a8a4a', '#5ac84a', '#1e1b2e', '#ffffff', '#ff8a1f', '#ffd23a', '#7a4a28', '#ff5aa0', '#45c4ff'], draw(x) { const [bg, l1, l2, bk, wh, or, yel, br, pk, bl] = this.pal;
    gR(x, bg, 0, 0, 1, 1); const r = rng(5); for (let i = 0; i < 14; i++) { const a = r(), b = r(); gE(x, r() < .5 ? l1 : l2, a, b, .12, .045, r() * 3); }
    gL(x, br, .06, [[0, .78], [.5, .74], [1, .8]]); gE(x, pk, .1, .7, .045); gE(x, yel, .1, .7, .015); gE(x, pk, .9, .72, .04); gE(x, pk, .82, .2, .035);
    gE(x, bk, .42, .52, .14, .22, .2); gE(x, wh, .5, .36, .085, .09); gE(x, bl, .52, .32, .035); gE(x, bk, .52, .32, .018);
    gP(x, or, [[.56, .3], [.88, .38], [.6, .44]]); gP(x, yel, [[.56, .3], [.88, .38], [.6, .34]]); gR(x, bk, .58, .36, .01, .05); gP(x, bk, [[.33, .72], [.3, .9], [.4, .74]]); gE(x, pk, .44, .62, .05, .03); } },
];

MYS.forEach(p => p.lvl = p.lvl || 0); MYS.push(...MYS2);
const cellCache = {};
function cellsOf(pic) { if (cellCache[pic.id]) return cellCache[pic.id]; const N = pic.N || pic.rows.length, cells = new Uint8Array(N * N);
  if (pic.rows) pic.rows.forEach((r, y) => [...r].forEach((ch, x) => cells[y * N + x] = +ch));
  else { const R = N * 8, c = document.createElement('canvas'); c.width = c.height = R; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(R, R); pic.draw(x); const d = x.getImageData(0, 0, R, R).data; const pal = pic.pal.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
    for (let y = 0; y < N; y++) for (let X = 0; X < N; X++) { const votes = new Array(pal.length).fill(0); for (const [ox, oy] of [[.5, .5], [.3, .3], [.7, .3], [.3, .7], [.7, .7]]) { const i = ((Math.floor((y + oy) * 8)) * R + Math.floor((X + ox) * 8)) * 4; let b = 0, bd = 1e9; pal.forEach((p, k) => { const dd = (p[0] - d[i]) ** 2 + (p[1] - d[i + 1]) ** 2 + (p[2] - d[i + 2]) ** 2; if (dd < bd) { bd = dd; b = k; } }); votes[b] += ox === .5 ? 1.5 : 1; } cells[y * N + X] = votes.indexOf(Math.max(...votes)); } }
  return cellCache[pic.id] = cells; }
let MY = null; // { pic, N, cells, fill, sel, done, revealT, z, ox, oy }
const mysProg = id => (S.mysP || {})[id] || '';
function openMys(i) { const pic = MYS[i], cells = cellsOf(pic), N = Math.round(Math.sqrt(cells.length)); const f = new Uint8Array(N * N); const pr = mysProg(pic.id); for (let k = 0; k < pr.length && k < f.length; k++) f[k] = pr[k] === '1' ? 1 : 0;
  MY = { pic, idx: i, N, cells, fill: f, sel: 0, done: f.every(v => v), revealT: f.every(v => v) ? 9 : -1, z: 1, ox: 0, oy: 0 }; MY.sel = nextNum(-1); state = 'mys'; $('title').hidden = true; $('hud').hidden = false; $('tools').hidden = true; $('box').hidden = MY.done; LE.hidden = true; LT.hidden = true; modeUI(); renderMysBox(); layout();
  $('zbar').hidden = N <= 14 || MY.done; if (N > 24 && !MY.done) { MY.z = 2; zoomTo(MY.z, W / 2, W / 2, true); }
  A.startMusic({ chords: [[57, 60, 64], [62, 65, 69], [64, 67, 71], [57, 60, 64]], bpm: 90, lead: true, kick: false, vol: .4 });
  if (!S.mysTut) { S.mysTut = 1; S.save(); toast(T('בוחרים מספר למטה וצובעים את כל המשבצות עם המספר הזה 👆', 'Pick a number below and color all the squares with that number 👆'), 5200); }
  else if (N > 14 && !S.zTut) { S.zTut = 1; S.save(); toast(T('בתמונות הגדולות צובעים בלחיצה על כל משבצת. שתי אצבעות מגדילות ומזיזות, או כפתורי ➕ ➖', 'In big pictures tap each square to color it. Pinch with two fingers to zoom and move, or use ➕ ➖'), 5600); } }
function clampView() { const m = MY; m.z = clamp(m.z, 1, Math.max(1, m.N / 7)); m.ox = clamp(m.ox, W - W * m.z, 0); m.oy = clamp(m.oy, W - W * m.z, 0); }
function zoomTo(z, px, py, abs) { const m = MY, z0 = m.z; m.z = abs ? z : z; const k = m.z / z0; m.ox = px - (px - m.ox) * k; m.oy = py - (py - m.oy) * k; clampView(); }
const leftOf = c => { let n = 0; for (let k = 0; k < MY.cells.length; k++) if (MY.cells[k] === c && !MY.fill[k]) n++; return n; };
function nextNum(from) { const P2 = MY.pic.pal.length; for (let j = 1; j <= P2; j++) { const c = (from + j + P2) % P2; if (leftOf(c)) return c; } return Math.max(0, from); }
function renderMysBox() { $('box').innerHTML = MY.pic.pal.map((c, i) => { const done = !leftOf(i); return `<button class="nb${i === MY.sel ? ' sel blink' : ''}${done ? ' dn' : ''}${MY.hintN === i && i !== MY.sel ? ' hint' : ''}" data-n="${i}" style="--c:${c}"><b>${done ? '✓' : i + 1}</b></button>`; }).join(''); }
$('box').addEventListener('click', e => { if (state !== 'mys') return; const b = e.target.closest('[data-n]'); if (!b) return; e.stopImmediatePropagation(); A.ac(); MY.sel = +b.dataset.n; A.tone(520 + MY.sel * 60, .07, 'sine', .06); renderMysBox(); }, true);
$('zIn').onclick = () => { if (!MY) return; A.ac(); A.tone(640, .05, 'sine', .05); zoomTo(MY.z * 1.6, W / 2, W / 2); };
$('zOut').onclick = () => { if (!MY) return; A.ac(); A.tone(440, .05, 'sine', .05); zoomTo(MY.z / 1.6, W / 2, W / 2); };
$('zFind').onclick = () => { if (!MY || MY.done) return; A.ac(); let best = -1; const N = MY.N; for (let k = 0; k < MY.cells.length; k++) if (!MY.fill[k] && MY.cells[k] === MY.sel) { best = k; break; } if (best < 0) return; const c = W / N, cxp = ((best % N) + .5) * c, cyp = (Math.floor(best / N) + .5) * c; MY.z = Math.max(MY.z, Math.min(N / 7, 3)); MY.ox = W / 2 - cxp * MY.z; MY.oy = W / 2 - cyp * MY.z; clampView(); MY.flash = { k: best, t: 0 }; A.tone(880, .1, 'triangle', .06); };
const mysLocal = (x, y) => { const [px, py] = toPage(x, y); return [(px - MY.ox) / MY.z, (py - MY.oy) / MY.z]; };
function mysCellAt(x, y) { const [px, py] = mysLocal(x, y), c = W / MY.N, X = Math.floor(px / c), Y = Math.floor(py / c); return X < 0 || Y < 0 || X >= MY.N || Y >= MY.N ? -1 : Y * MY.N + X; }
let mPtr = null, mCount = 0; const mPts = new Map(); let pinch = null;
function mysPaint(k, tap) { if (k < 0 || MY.done) return; if (MY.fill[k]) return; if (MY.cells[k] !== MY.sel) { if (tap) { A.tone(220, .08, 'sine', .04); MY.wrong = { k, t: 0 }; MY.hintN = MY.cells[k]; renderMysBox(); clearTimeout(MY.hT); MY.hT = setTimeout(() => { if (MY) { MY.hintN = -1; renderMysBox(); } }, 2200); } return; }
  MY.fill[k] = 1; MY.pop = MY.pop || []; MY.pop.push({ k, t: 0 }); mCount++; A.tone(500 + (mCount % 8) * 70, .05, 'triangle', .05);
  S.mysP = S.mysP || {}; S.mysP[MY.pic.id] = [...MY.fill].join(''); if (mCount % 6 === 0) S.save();
  if (!leftOf(MY.sel)) { A.tone(988, .12, 'triangle', .07); A.tone(1319, .16, 'triangle', .06, .08); if (MY.fill.every(v => v)) return mysReveal(); MY.sel = nextNum(MY.sel); renderMysBox(); } }
function mysReveal() { MY.done = true; MY.revealT = 0; MY.z = 1; MY.ox = MY.oy = 0; S.mysD = S.mysD || {}; S.mysD[MY.pic.id] = 1; S.save(); $('box').hidden = true; $('zbar').hidden = true; layout(); setTimeout(() => $('galBtn').classList.add('blink'), 2500);
  setTimeout(() => { A.voice('wow', 1.3); [523, 659, 784, 1047, 1319].forEach((f, i) => A.tone(f, .25, 'triangle', .07, i * .1)); confetti(); toast(T('ההפתעה: ', 'Surprise: ') + MY.pic.n, 3200); }, 700); }
cv.addEventListener('pointerdown', e => { if (state !== 'mys' || !MY || MY.done) return; A.ac(); cv.setPointerCapture(e.pointerId); mPts.set(e.pointerId, [e.clientX, e.clientY]);
  if (mPts.size === 2) { mPtr = null; const [a, b] = [...mPts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; return; } if (mPts.size > 2) return;
  mPtr = e.pointerId; mysPaint(mysCellAt(e.clientX, e.clientY), true); });
cv.addEventListener('pointermove', e => { if (state !== 'mys' || !MY || !mPts.has(e.pointerId)) return; mPts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && mPts.size === 2) { const [a, b] = [...mPts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const pm = toPage(m[0], m[1]); MY.ox += (m[0] - pinch.m[0]) / rect.s; MY.oy += (m[1] - pinch.m[1]) / rect.s; zoomTo(MY.z * d / Math.max(20, pinch.d), pm[0], pm[1]); pinch = { d, m }; return; }
  if (mPtr !== e.pointerId) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (MY.pic.lvl) return; for (const ev of evs.length ? evs : [e]) mysPaint(mysCellAt(ev.clientX, ev.clientY), false); });
const mUp = e => { mPts.delete(e.pointerId); if (mPts.size < 2) pinch = null; if (mPtr === e.pointerId) { mPtr = null; S.save(); } }; cv.addEventListener('pointerup', mUp); cv.addEventListener('pointercancel', mUp);
cv.addEventListener('wheel', e => { if (state !== 'mys' || !MY || MY.done) return; e.preventDefault(); const p = toPage(e.clientX, e.clientY); zoomTo(MY.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), p[0], p[1]); }, { passive: false });
function drawMysGrid(x, m, size, opts = {}) { const N = m.N, c = size / N, pal = m.pic.pal, rv = opts.reveal ?? 0, vis = opts.vis || [0, 0, N, N];
  for (let Y = vis[1]; Y < vis[3]; Y++) for (let X = vis[0]; X < vis[2]; X++) { const k = Y * N + X, px = X * c, py = Y * c; if (m.fill[k] || opts.all) { x.fillStyle = pal[m.cells[k]]; x.fillRect(px - .5, py - .5, c + 1, c + 1); if (rv < .5 && c * (opts.scr || 1) > 10) { x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(px + c * .12, py + c * .12, c * .3, c * .14); } } else { x.fillStyle = '#fff'; x.fillRect(px, py, c, c); } }
  if (rv < 1) { x.globalAlpha = 1 - rv; x.strokeStyle = 'rgba(120,110,150,.35)'; x.lineWidth = Math.max(.6 / (opts.scr || 1), c * .03); x.beginPath(); for (let i = vis[0]; i <= vis[2]; i++) { x.moveTo(i * c, vis[1] * c); x.lineTo(i * c, vis[3] * c); } for (let i = vis[1]; i <= vis[3]; i++) { x.moveTo(vis[0] * c, i * c); x.lineTo(vis[2] * c, i * c); } x.stroke(); x.globalAlpha = 1; }
  if (!opts.thumb && !m.done) { const scr = c * (opts.scr || 1), big = scr >= 15; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${Math.round(c * .46)}px system-ui,sans-serif`; const pulse = .5 + .5 * Math.sin(animT * 6);
    for (let Y = vis[1]; Y < vis[3]; Y++) for (let X = vis[0]; X < vis[2]; X++) { const k = Y * N + X; if (m.fill[k]) continue; const px = X * c, py = Y * c, me = m.cells[k] === m.sel; if (me) { x.fillStyle = `rgba(255,214,58,${.28 + pulse * .22})`; x.fillRect(px + c * .05, py + c * .05, c * .9, c * .9); }
      if (big) { x.fillStyle = me ? '#3a2a10' : '#a49cb8'; x.fillText(m.cells[k] + 1, px + c / 2, py + c / 2 + 1); } else if (me) { x.fillStyle = '#c08a10'; x.beginPath(); x.arc(px + c / 2, py + c / 2, c * .18, 0, 7); x.fill(); } } } }
function drawMys() { if (!MY) return; const s = rect.s, size = W;
  let rv = 0, sc = 1; if (MY.done) { MY.revealT = Math.min(9, MY.revealT + 1 / 60); rv = Math.min(1, MY.revealT / .8); sc = 1 + Math.sin(Math.min(1, MY.revealT / .9) * PI) * .06; }
  cx.save(); cx.shadowColor = MY.done ? 'rgba(255,200,40,.55)' : 'rgba(60,40,80,.18)'; cx.shadowBlur = MY.done ? 40 : 24; cx.shadowOffsetY = 6; cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect(rect.x - 6, rect.y - 6, W * s + 12, W * s + 12, 22); cx.fill(); cx.restore();
  cx.save(); cx.beginPath(); cx.roundRect(rect.x, rect.y, W * s, W * s, 16); cx.clip(); cx.translate(rect.x + W * s / 2, rect.y + W * s / 2); cx.scale(sc, sc); cx.translate(-W * s / 2, -W * s / 2); cx.scale(s, s); cx.translate(MY.ox, MY.oy); cx.scale(MY.z, MY.z);
  const N = MY.N, c = W / N, vis = [Math.max(0, Math.floor(-MY.ox / MY.z / c)), Math.max(0, Math.floor(-MY.oy / MY.z / c)), Math.min(N, Math.ceil((W - MY.ox) / MY.z / c)), Math.min(N, Math.ceil((W - MY.oy) / MY.z / c))];
  drawMysGrid(cx, MY, size, { reveal: rv, vis, scr: s * MY.z });
  if (MY.pop) { for (let i = MY.pop.length - 1; i >= 0; i--) { const p = MY.pop[i]; p.t += 1 / 60; if (p.t > .35) { MY.pop.splice(i, 1); continue; } const X = (p.k % N) * c, Y = Math.floor(p.k / N) * c, g = Math.sin(p.t / .35 * PI) * c * .18; cx.fillStyle = MY.pic.pal[MY.cells[p.k]]; cx.fillRect(X - g, Y - g, c + g * 2, c + g * 2); } }
  if (MY.wrong) { MY.wrong.t += 1 / 60; const k = MY.wrong.k; if (MY.wrong.t > .4) MY.wrong = null; else { cx.strokeStyle = 'rgba(255,90,90,.8)'; cx.lineWidth = c * .08; cx.strokeRect((k % N) * c + Math.sin(MY.wrong.t * 60) * c * .06, Math.floor(k / N) * c, c, c); } }
  if (MY.flash) { MY.flash.t += 1 / 60; const k = MY.flash.k; if (MY.flash.t > 1.2) MY.flash = null; else { cx.strokeStyle = '#ff7a3a'; cx.lineWidth = c * .14; const g = c * (.3 + Math.sin(MY.flash.t * 12) * .15); cx.strokeRect((k % N) * c - g, Math.floor(k / N) * c - g, c + g * 2, c + g * 2); } }
  cx.restore();
  if (MY.z > 1.02 && !MY.done) { const mw = 70, mx = rect.x + W * s - mw - 8, my = rect.y + 8; cx.save(); cx.globalAlpha = .9; cx.fillStyle = '#fff'; cx.fillRect(mx - 2, my - 2, mw + 4, mw + 4); cx.strokeStyle = '#3a5ad8'; cx.lineWidth = 2; cx.strokeRect(mx - 2, my - 2, mw + 4, mw + 4); const k = mw / W; cx.strokeRect(mx + (-MY.ox / MY.z) * k, my + (-MY.oy / MY.z) * k, W / MY.z * k, W / MY.z * k); cx.restore(); }
  if (MY.done && MY.revealT > .8) { cx.save(); const a = Math.min(1, (MY.revealT - .8) / .4); cx.globalAlpha = a; cx.textAlign = 'center'; cx.font = '900 34px system-ui,sans-serif'; cx.fillStyle = '#ff7a3a'; cx.strokeStyle = '#fff'; cx.lineWidth = 8; const ty = Math.min(VH - 30, rect.y + W * s + 50); cx.strokeText(MY.pic.n, VW / 2, ty); cx.fillText(MY.pic.n, VW / 2, ty); cx.restore(); } }
function mysThumb(pic, all) { const cells = cellsOf(pic), N = Math.round(Math.sqrt(cells.length)); const pr = mysProg(pic.id), fill = new Uint8Array(N * N); for (let k = 0; k < fill.length; k++) fill[k] = pr[k] === '1' ? 1 : 0;
  const c = document.createElement('canvas'); c.width = c.height = 220; const x = c.getContext('2d'); drawMysGrid(x, { pic, N, cells, fill, done: all }, 220, { thumb: 1, all, reveal: all ? 1 : 0, scr: 1 });
  if (!all) { x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(0, 0, 220, 220); x.font = '900 120px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = ['#c44aff', '#2a8aff', '#ff7a3a', '#e0302a'][pic.lvl || 0]; x.fillText('?', 110, 118); } return c.toDataURL('image/png'); }
const LV = () => [T('קל 🙂', 'Easy 🙂'), T('בינוני 😎', 'Medium 😎'), T('מאתגר 🔥', 'Hard 🔥'), T('מומחה 🏆 – לטיסה ארוכה', 'Expert 🏆 – for a long flight')];
function renderMysGal() { const D = S.mysD || {}; let h = '', lv = -1; MYS.forEach((pic, i) => { if (pic.lvl !== lv) { lv = pic.lvl; h += `<h3 class="lvh">${LV()[lv]}</h3>`; } const N = pic.N || pic.rows.length, pr = mysProg(pic.id), done = !!D[pic.id], pc = done ? 100 : Math.round((pr.split('1').length - 1) / (N * N) * 100);
    h += `<button class="pc" data-m="${i}"><img data-mt="${i}" alt=""><b>${done ? pic.n : T('הפתעה', 'Surprise') + ' #' + (i + 1)} <small>· ${N}×${N}</small></b>${done ? '<span class="ok">⭐</span>' : pc ? `<span class="pg"><i style="width:${pc}%"></i></span>` : ''}</button>`; });
  $('gal').innerHTML = h; const imgs = [...$('gal').querySelectorAll('[data-mt]')]; let k = 0; const st = () => { const im = imgs[k++]; if (!im) return; const pic = MYS[+im.dataset.mt]; im.src = mysThumb(pic, !!D[pic.id]); setTimeout(st, 0); }; setTimeout(st, 20); }

setTimeout(() => { layout(); showTitle(); $('loading').hidden = true; requestAnimationFrame(frame); window.__crOK = true; }, 20);
window.__cr = { fillId(id, c, k) { col = c; fillRegion(id, k || null); commitFill(); }, addStk(k, x, y, sz) { stickers.push({ k, x, y, s: sz, r: 0 }); dirty = true; }, art() { const c = document.createElement('canvas'); c.width = 720; c.height = 491; const x = c.getContext('2d'); x.translate(0, -(720 - 491) / 2 - 20); compose(x, 720 / W); return c.toDataURL('image/jpeg', .85); }, openPage, get B() { return B; }, PAGES, setTool(t) { tool = t; renderTools(); }, setCol(c) { col = c; renderTools(); }, set pat(v) { pat = v; }, set stk(v) { stk = v; }, get state() { return state; }, rect: () => rect };
window.__crx = { LEARN, MYS, openLearn, openMys, get LR() { return LR; }, get MY() { return MY; }, rect: () => rect, get state() { return state; } };
