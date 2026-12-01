/* Peep Seek – shared drawing kit. Every picture is drawn from scratch in code (original art). */
'use strict';
const TAU = Math.PI * 2, INK = '#2a2340';
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let R = rng(1); const rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* ---------- drawing helpers: flat colour + thick outline ---------- */
let OL = 3;
function F(x, col, lw) { x.fillStyle = col; x.fill(); x.lineWidth = lw || OL; x.strokeStyle = INK; x.stroke(); }
function circ(x, cx, cy, r, col, lw) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); F(x, col, lw); }
function ell(x, cx, cy, rx, ry, col, lw) { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); F(x, col, lw); }
function rect(x, a, b, w, h, col, rad = 0, lw) { x.beginPath(); x.roundRect(a, b, w, h, rad); F(x, col, lw); }
function poly(x, pts, col, lw) { x.beginPath(); x.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.closePath(); F(x, col, lw); }
function line(x, a, b, c, d, lw, col) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.lineWidth = lw; x.strokeStyle = col || INK; x.stroke(); }

/* ---------- characters ---------- */
const SKIN = ['#ffd8b8', '#f0bc90', '#d8956a', '#a8683e', '#7a4a2a'], HAIR = ['#2a1a10', '#5a3418', '#e8b04a', '#c8502a', '#1a1a22', '#8a5a3a'];
const SHIRT = ['#ff5a6a', '#3a9aff', '#ffcc2a', '#7ad84a', '#b86aff', '#ff8a3a', '#2ac4c4', '#ff7ac0', '#ffffff'];
function person(x, o) { const s = o.s || 1; x.save(); x.translate(o.x, o.y); x.scale(s * (o.flip ? -1 : 1), s);
  if (!o.swim) { rect(x, -7, -14, 6, 14, o.pants, 2, 2.4); rect(x, 1, -14, 6, 14, o.pants, 2, 2.4); }
  rect(x, -10, -34, 20, 22, o.shirt, 7, 2.6);
  if (o.arm) { x.save(); x.translate(9, -30); x.rotate(-1.9); rect(x, -2.5, 0, 5, 14, o.skin, 2.5, 2.2); x.restore(); }
  circ(x, 0, -42, 9, o.skin, 2.6); x.beginPath(); x.arc(0, -44, 9.5, Math.PI * 1.05, Math.PI * 1.95); F(x, o.hair, 2.4);
  x.fillStyle = INK; x.beginPath(); x.arc(-3, -41, 1.3, 0, TAU); x.arc(3, -41, 1.3, 0, TAU); x.fill();
  if (o.hat) { ell(x, 0, -50, 12, 3.5, o.hat, 2.2); rect(x, -7, -58, 14, 8, o.hat, 3, 2.2); }
  if (o.balloon) { line(x, 9, -28, 16, -70, 1.4); circ(x, 16, -78, 9, o.balloon, 2.2); }
  x.restore(); }
function mkPerson(px, py, extra) { return Object.assign({ k: 'person', x: px, y: py, s: rr(.95, 1.15), skin: pick(SKIN), hair: pick(HAIR), shirt: pick(SHIRT), pants: pick(['#3a4a8a', '#2a2a3a', '#6a4a2a', '#4a7a9a', '#8a3a5a']), flip: R() < .5, arm: R() < .3, hat: R() < .25 ? pick(['#ff5a6a', '#ffcc2a', '#ffffff', '#3a9aff']) : null, balloon: R() < .08 ? pick(['#ff4a5a', '#3ac4ff', '#ffd42a', '#b86aff']) : null, r: 26 }, extra || {}); }

/* ---------- scenery pieces ---------- */
function tree(x, o) { x.save(); x.translate(o.x, o.y); const s = o.s; rect(x, -5 * s, -26 * s, 10 * s, 28 * s, '#8a5a32', 3); const g = o.g || '#5ac04a';
  circ(x, -14 * s, -36 * s, 18 * s, g); circ(x, 14 * s, -36 * s, 18 * s, g); circ(x, 0, -52 * s, 22 * s, g);
  x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(-6 * s, -58 * s, 7 * s, 0, TAU); x.fill(); if (o.fruit) for (let i = 0; i < 5; i++) circ(x, (i * 9 - 18) * s, (-40 - (i % 2) * 14) * s, 3.5 * s, o.fruit, 1.8); x.restore(); }
function palm(x, o) { x.save(); x.translate(o.x, o.y); x.beginPath(); x.moveTo(-5, 0); x.quadraticCurveTo(-2, -40, 8, -78); x.lineTo(15, -78); x.quadraticCurveTo(6, -40, 5, 0); x.closePath(); F(x, '#b8864a');
  for (let i = 0; i < 6; i++) { x.save(); x.translate(11, -80); x.rotate(i / 6 * TAU + .3); x.beginPath(); x.ellipse(22, 0, 24, 7, 0, 0, TAU); F(x, i % 2 ? '#4ab84a' : '#3aa83a', 2.4); x.restore(); } circ(x, 8, -76, 4, '#7a4a2a', 2); circ(x, 15, -74, 4, '#7a4a2a', 2); x.restore(); }
function bush(x, o) { x.save(); x.translate(o.x, o.y); const s = o.s; circ(x, -12 * s, -10 * s, 12 * s, o.g || '#4ab04a'); circ(x, 12 * s, -10 * s, 12 * s, o.g || '#4ab04a'); circ(x, 0, -17 * s, 14 * s, o.g || '#4ab04a'); if (o.fl) for (let i = 0; i < 4; i++) circ(x, (i * 8 - 12) * s, (-14 - (i % 2) * 6) * s, 3 * s, o.fl, 1.6); x.restore(); }
function house(x, o) { x.save(); x.translate(o.x, o.y); const w = o.w, h = o.h; rect(x, -w / 2, -h, w, h, o.wall, 2); poly(x, [-w / 2 - 10, -h, w / 2 + 10, -h, 0, -h - w * .45], o.roof);
  for (let i = 0; i < 2; i++) { const wx = -w / 2 + 12 + i * (w - 40); rect(x, wx, -h + 16, 16, 16, '#bfe8ff', 2, 2.4); line(x, wx + 8, -h + 16, wx + 8, -h + 32, 2); }
  rect(x, -9, -30, 18, 30, o.door, 3); circ(x, 5, -15, 1.6, '#ffd42a', 1.2); if (o.chim) rect(x, w / 4, -h - w * .38, 10, 20, '#c86a4a', 1, 2.4); x.restore(); }
function car(x, o) { x.save(); x.translate(o.x, o.y); if (o.flip) x.scale(-1, 1); const L = o.bus ? 110 : 60; rect(x, -L / 2, -26, L, 22, o.col, 8);
  if (o.bus) { for (let i = 0; i < 5; i++) rect(x, -L / 2 + 8 + i * 20, -40, 15, 13, '#bfe8ff', 3, 2.2); rect(x, -L / 2, -46, L, 24, o.col, 8); for (let i = 0; i < 5; i++) rect(x, -L / 2 + 8 + i * 20, -42, 15, 14, '#bfe8ff', 3, 2.2); }
  else { x.beginPath(); x.moveTo(-18, -26); x.lineTo(-12, -40); x.lineTo(14, -40); x.lineTo(22, -26); x.closePath(); F(x, o.col); rect(x, -11, -37, 11, 10, '#bfe8ff', 2, 2); rect(x, 3, -37, 11, 10, '#bfe8ff', 2, 2); }
  circ(x, -L / 2 + 14, -4, 8, '#2a2a3a'); circ(x, L / 2 - 14, -4, 8, '#2a2a3a'); circ(x, -L / 2 + 14, -4, 3, '#ccc', 1.5); circ(x, L / 2 - 14, -4, 3, '#ccc', 1.5); circ(x, L / 2 - 3, -18, 3, '#ffe86a', 1.5); x.restore(); }
function boat(x, o) { x.save(); x.translate(o.x, o.y); if (o.flip) x.scale(-1, 1); poly(x, [-34, -12, 34, -12, 24, 4, -24, 4], o.col); line(x, 0, -12, 0, -70, 3); poly(x, [2, -68, 2, -16, 34, -16], '#ffffff'); poly(x, [-2, -60, -2, -16, -24, -16], o.sail || '#ffcc2a'); x.restore(); }
function umbrella(x, o) { x.save(); x.translate(o.x, o.y); line(x, 0, 0, 0, -48, 3); x.beginPath(); x.arc(0, -46, 32, Math.PI, 0); x.closePath(); F(x, o.a);
  for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(0, -46); x.arc(0, -46, 32, Math.PI + i * 2 * Math.PI / 6, Math.PI + (i * 2 + 1) * Math.PI / 6); x.closePath(); F(x, o.b, 2); } x.restore(); }
function towel(x, o) { x.save(); x.translate(o.x, o.y); x.rotate(o.rot || 0); rect(x, -16, -26, 32, 52, o.a, 4, 2.4); for (let i = 0; i < 3; i++) { x.fillStyle = o.b; x.fillRect(-14, -18 + i * 16, 28, 6); } x.restore(); }
function lamp(x, o) { x.save(); x.translate(o.x, o.y); line(x, 0, 0, 0, -60, 4); rect(x, -8, -72, 16, 14, '#ffe86a', 4); x.restore(); }
function bench(x, o) { x.save(); x.translate(o.x, o.y); rect(x, -26, -18, 52, 8, '#c8864a', 2); rect(x, -26, -30, 52, 8, '#c8864a', 2); line(x, -20, -10, -20, 0, 3); line(x, 20, -10, 20, 0, 3); x.restore(); }
function flowers(x, o) { x.save(); x.translate(o.x, o.y); for (let i = 0; i < 5; i++) { const fx = i * 9 - 18, fy = -8 - (i % 2) * 6; line(x, fx, 0, fx, fy, 2, '#3a8a3a'); circ(x, fx, fy, 4, o.c[i % o.c.length], 1.6); } x.restore(); }
function duck(x, o) { x.save(); x.translate(o.x, o.y); if (o.flip) x.scale(-1, 1); ell(x, 0, -6, 13, 8, '#ffffff', 2.4); circ(x, 9, -14, 6, '#ffffff', 2.4); poly(x, [14, -14, 21, -12, 14, -11], '#ff9a2a', 1.6); x.fillStyle = INK; x.beginPath(); x.arc(10, -15, 1.2, 0, TAU); x.fill(); x.restore(); }
function stall(x, o) { x.save(); x.translate(o.x, o.y); rect(x, -40, -40, 80, 40, '#f4e4c4', 3); for (let i = 0; i < 5; i++) poly(x, [-44 + i * 18, -72, -26 + i * 18, -72, -26 + i * 18, -58, -44 + i * 18, -58], i % 2 ? '#ffffff' : o.c, 2.4);
  line(x, -40, -58, -40, 0, 3); line(x, 40, -58, 40, 0, 3); for (let i = 0; i < 4; i++) circ(x, -26 + i * 17, -40, 6, o.goods[i % o.goods.length], 2); x.restore(); }
function balloonCart(x, o) { x.save(); x.translate(o.x, o.y); rect(x, -14, -20, 28, 20, '#ff8a3a', 4); circ(x, -8, 2, 5, '#2a2a3a'); circ(x, 8, 2, 5, '#2a2a3a'); const cols = ['#ff4a5a', '#3ac4ff', '#ffd42a', '#7ae86a', '#b86aff', '#ff7ac0'];
  for (let i = 0; i < 7; i++) { const bx = (i - 3) * 9, by = -70 - Math.abs(i - 3) * -4 - (i % 2) * 10; line(x, 0, -20, bx, by + 9, 1.2); circ(x, bx, by, 9, cols[i % 6], 2.2); } x.restore(); }
function rock(x, o) { x.save(); x.translate(o.x, o.y); poly(x, [-o.s, 0, -o.s * .7, -o.s * .7, 0, -o.s, o.s * .8, -o.s * .6, o.s, 0], o.c || '#9aa0b0'); x.restore(); }
function sandcastle(x, o) { x.save(); x.translate(o.x, o.y); rect(x, -22, -20, 44, 20, '#f0cc80', 2); rect(x, -26, -36, 14, 36, '#f0cc80', 2); rect(x, 12, -36, 14, 36, '#f0cc80', 2); rect(x, -8, -44, 16, 26, '#f0cc80', 2); line(x, 0, -44, 0, -60, 2); poly(x, [0, -60, 12, -56, 0, -52], '#ff4a5a', 1.6); x.restore(); }
function swing(x, o) { x.save(); x.translate(o.x, o.y); line(x, -40, 0, -30, -60, 4); line(x, 40, 0, 30, -60, 4); line(x, -32, -60, 32, -60, 5); for (const sx of [-14, 14]) { line(x, sx - 6, -60, sx - 6, -18, 1.6); line(x, sx + 6, -60, sx + 6, -18, 1.6); rect(x, sx - 9, -20, 18, 5, o.c, 2, 2); } x.restore(); }
function slide(x, o) { x.save(); x.translate(o.x, o.y); line(x, -30, 0, -30, -60, 4); line(x, -14, 0, -14, -60, 4); for (let i = 1; i < 5; i++) line(x, -30, -i * 12, -14, -i * 12, 2.4); rect(x, -34, -66, 24, 8, '#ffcc2a', 2); x.beginPath(); x.moveTo(-12, -64); x.quadraticCurveTo(20, -50, 36, -2); x.lineTo(46, -2); x.quadraticCurveTo(28, -58, -12, -56); x.closePath(); F(x, o.c); x.restore(); }
function fountain(x, o) { x.save(); x.translate(o.x, o.y); ell(x, 0, 0, 70, 30, '#c8d0e0'); ell(x, 0, -4, 58, 22, '#6ad0ff'); rect(x, -8, -46, 16, 42, '#c8d0e0', 4); ell(x, 0, -46, 24, 8, '#c8d0e0'); ell(x, 0, -48, 18, 5, '#6ad0ff', 2);
  x.strokeStyle = '#ffffff'; x.lineWidth = 3; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(0, -56); x.quadraticCurveTo(d * 30, -86, d * 46, -10); x.stroke(); } x.restore(); }
function table(x, o) { x.save(); x.translate(o.x, o.y); line(x, 0, -4, 0, -24, 3); ell(x, 0, -26, 18, 7, '#ffffff'); line(x, 0, -60, 0, -26, 2.4); x.beginPath(); x.arc(0, -56, 26, Math.PI, 0); x.closePath(); F(x, o.c); rect(x, -32, -16, 10, 14, '#c8864a', 2, 2); rect(x, 22, -16, 10, 14, '#c8864a', 2, 2); x.restore(); }
function lounger(x, o) { x.save(); x.translate(o.x, o.y); poly(x, [-30, -6, 14, -6, 30, -22, 34, -18, 18, -2, -30, -2], o.c); line(x, -24, -2, -24, 4, 3); line(x, 14, -2, 14, 4, 3); x.restore(); }
function ring(x, o) { x.save(); x.translate(o.x, o.y); x.beginPath(); x.arc(0, 0, 16, 0, TAU); x.arc(0, 0, 8, 0, TAU, true); F(x, o.c, 2.4); x.restore(); }
function picnic(x, o) { x.save(); x.translate(o.x, o.y); rect(x, -36, -24, 72, 48, '#ff6a6a', 3, 2.4); x.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) x.fillRect(-34 + i * 17, -22 + j * 15, 17, 15); rect(x, -12, -14, 24, 16, '#c8864a', 4, 2.4); circ(x, 22, 6, 6, '#ff4a5a', 2); x.restore(); }
function hedge(x, o) { x.save(); x.translate(o.x, o.y); rect(x, -o.w / 2, -18, o.w, 22, '#4ab04a', 9); x.restore(); }

/* big landmarks */
function lighthouse(x, o) { x.save(); x.translate(o.x, o.y); poly(x, [-70, 0, -50, -40, 0, -56, 60, -36, 80, 0], '#8a90a0'); poly(x, [-30, -40, 30, -40, 20, -220, -20, -220], '#ffffff');
  for (let i = 0; i < 3; i++) { const y0 = -60 - i * 56; poly(x, [-28 + i * 3.5, y0, 28 - i * 3.5, y0, 26 - i * 3.5 - 2, y0 - 26, -26 + i * 3.5 + 2, y0 - 26], '#ff4a5a', 2.6); }
  rect(x, -26, -250, 52, 32, '#ffe86a', 4); line(x, -26, -234, 26, -234, 2.4); poly(x, [-32, -250, 32, -250, 0, -282], '#ff4a5a'); rect(x, -10, -70, 20, 30, '#3a9aff', 8); x.restore(); }
function ferris(x, o) { x.save(); x.translate(o.x, o.y); const r = o.r; poly(x, [-r * .5, r + 40, -8, 0, 8, 0, r * .5, r + 40], '#9aa4c0');
  x.beginPath(); x.arc(0, 0, r, 0, TAU); x.lineWidth = 7; x.strokeStyle = INK; x.stroke(); x.lineWidth = 4; x.strokeStyle = '#ff7ac0'; x.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(x, 0, 0, Math.cos(a) * r, Math.sin(a) * r, 2.4); }
  circ(x, 0, 0, 14, '#ffcc2a'); const cols = ['#ff4a5a', '#3ac4ff', '#ffd42a', '#7ae86a', '#b86aff', '#ff8a3a'];
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; const cx = Math.cos(a) * r, cy = Math.sin(a) * r; line(x, cx, cy, cx, cy + 12, 2); rect(x, cx - 14, cy + 10, 28, 22, cols[i % 6], 6); rect(x, cx - 9, cy + 13, 18, 8, '#bfe8ff', 2, 1.8); } x.restore(); }
function carousel(x, o) { x.save(); x.translate(o.x, o.y); ell(x, 0, 0, 110, 30, '#ffcc2a'); for (let i = 0; i < 7; i++) { const px = -90 + i * 30; line(x, px, -4, px, -110, 3); }
  const hc = ['#ffffff', '#ff7ac0', '#3ac4ff', '#ffd42a', '#ffffff', '#b86aff', '#7ae86a']; for (let i = 0; i < 7; i++) { const px = -90 + i * 30, py = -36 - (i % 2) * 18; ell(x, px, py, 13, 8, hc[i], 2.4); circ(x, px + 11, py - 8, 6, hc[i], 2.2); }
  ell(x, 0, -112, 112, 22, '#ff4a5a'); poly(x, [-112, -112, 112, -112, 0, -170], '#ff4a5a'); for (let i = 0; i < 6; i++) poly(x, [-112 + i * 37.3, -112, -93 + i * 37.3, -112, 0, -170], i % 2 ? '#ffffff' : '#ff4a5a', 2.2); circ(x, 0, -174, 8, '#ffcc2a'); x.restore(); }
function train(x, o) { x.save(); x.translate(o.x, o.y); const cols = ['#ff4a5a', '#3a9aff', '#ffcc2a', '#7ae86a'];
  for (let k = 0; k < 4; k++) { const bx = -k * 96; rect(x, bx - 44, -46, 88, 40, cols[k], 8); for (let i = 0; i < 3; i++) rect(x, bx - 34 + i * 25, -40, 18, 14, '#bfe8ff', 3, 2.2); circ(x, bx - 28, -4, 9, '#2a2a3a'); circ(x, bx + 28, -4, 9, '#2a2a3a'); }
  rect(x, 44, -70, 30, 64, '#ff4a5a', 6); rect(x, 74, -40, 40, 34, '#ff4a5a', 8); rect(x, 92, -64, 14, 26, '#2a2a3a', 2); circ(x, 108, -22, 5, '#ffe86a', 2); circ(x, 60, -4, 11, '#2a2a3a'); circ(x, 98, -4, 11, '#2a2a3a');
  for (let i = 0; i < 3; i++) circ(x, 100 - i * 10, -82 - i * 16, 9 + i * 3, '#ffffff', 2.2); x.restore(); }
function pool(x, o) { x.save(); x.translate(o.x, o.y); rect(x, -o.w / 2 - 14, -o.h / 2 - 14, o.w + 28, o.h + 28, '#f4f0e8', 24); rect(x, -o.w / 2, -o.h / 2, o.w, o.h, '#5ad4ff', 18);
  x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); const yy = -o.h / 2 + 30 + i * (o.h - 60) / 8; for (let k = 0; k <= 10; k++) { const xx = -o.w / 2 + 20 + k * (o.w - 40) / 10; k ? x.lineTo(xx, yy + Math.sin(k * 1.7 + i) * 4) : x.moveTo(xx, yy); } x.stroke(); }
  for (let i = 1; i < 4; i++) { x.setLineDash([12, 10]); line(x, -o.w / 2 + 10, -o.h / 2 + i * o.h / 4, o.w / 2 - 10, -o.h / 2 + i * o.h / 4, 3, '#ffffff'); } x.setLineDash([]); x.restore(); }
function waterslide(x, o) { x.save(); x.translate(o.x, o.y); for (const lx of [-50, 50]) line(x, lx, 0, lx, -150, 6); rect(x, -60, -160, 120, 16, '#ffcc2a', 4); line(x, -40, -160, -40, -186, 3); poly(x, [-40, -186, -10, -178, -40, -170], '#ff4a5a', 2);
  x.beginPath(); x.moveTo(40, -150); x.bezierCurveTo(160, -150, 160, -40, 60, -40); x.bezierCurveTo(10, -40, 0, 30, 70, 40); x.lineWidth = 26; x.strokeStyle = INK; x.stroke(); x.lineWidth = 19; x.strokeStyle = '#3a9aff'; x.stroke(); x.restore(); }
function swimmer(x, o) { x.save(); x.translate(o.x, o.y); ell(x, 0, 4, 18, 8, 'rgba(255,255,255,.55)', 1.5); circ(x, 0, -4, 9, o.skin, 2.4); x.beginPath(); x.arc(0, -6, 9.5, Math.PI * 1.05, Math.PI * 1.95); F(x, o.hair, 2.2); if (o.float) { x.beginPath(); x.arc(0, 6, 15, 0, TAU); x.arc(0, 6, 8, 0, TAU, true); F(x, o.float, 2.2); } x.restore(); }
function bridge(x, o) { x.save(); x.translate(o.x, o.y); rect(x, -o.w / 2, -26, o.w, 52, '#c8864a', 6); for (let i = 1; i < o.w / 16; i++) line(x, -o.w / 2 + i * 16, -26, -o.w / 2 + i * 16, 26, 2); rect(x, -o.w / 2, -34, o.w, 8, '#a86a3a', 3, 2.4); rect(x, -o.w / 2, 26, o.w, 8, '#a86a3a', 3, 2.4); x.restore(); }
function veggies(x, o) { x.save(); x.translate(o.x, o.y); rect(x, -60, -30, 120, 60, '#a8784a', 10); for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) { const vx = -50 + j * 20, vy = -18 + i * 18; if (o.t === 'carrot') { poly(x, [vx - 3, vy, vx + 3, vy, vx, vy + 9], '#ff8a2a', 1.6); line(x, vx, vy, vx, vy - 7, 2.4, '#3aa83a'); } else circ(x, vx, vy, 6, o.t === 'cab' ? '#7ad84a' : '#ff4a4a', 1.8); } x.restore(); }
function mailbox(x, o) { x.save(); x.translate(o.x, o.y); line(x, 0, 0, 0, -30, 4); rect(x, -10, -44, 20, 16, '#3a9aff', 6); x.restore(); }
function cat(x, o) { x.save(); x.translate(o.x, o.y); ell(x, 0, -8, 12, 8, o.c, 2.2); circ(x, 10, -16, 7, o.c, 2.2); poly(x, [5, -21, 7, -28, 10, -22], o.c, 1.6); poly(x, [11, -22, 14, -28, 15, -20], o.c, 1.6); x.beginPath(); x.moveTo(-12, -8); x.quadraticCurveTo(-22, -16, -18, -26); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); x.restore(); }
function ball(x, o) { x.save(); x.translate(o.x, o.y); circ(x, 0, -10, 10, '#ffffff', 2.4); for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(0, -10); x.arc(0, -10, 10, i * TAU / 3, i * TAU / 3 + TAU / 6); x.closePath(); F(x, ['#ff4a5a', '#3a9aff', '#ffd42a'][i], 1.6); } x.restore(); }
function bike(x, o) { x.save(); x.translate(o.x, o.y); if (o.flip) x.scale(-1, 1); x.lineWidth = 2.4; x.strokeStyle = INK; for (const wx of [-16, 16]) { x.beginPath(); x.arc(wx, -10, 10, 0, TAU); x.stroke(); } poly(x, [-16, -10, -2, -10, 8, -26, -6, -26], 'rgba(0,0,0,0)', 1); line(x, -16, -10, -6, -26, 3, o.c); line(x, -6, -26, 8, -26, 3, o.c); line(x, 8, -26, 16, -10, 3, o.c); line(x, -2, -10, 8, -26, 3, o.c); line(x, -16, -10, -2, -10, 3, o.c); rect(x, -10, -31, 9, 4, INK, 2, 1); line(x, 8, -26, 12, -34, 2.4); x.restore(); }
function kite(x, o) { x.save(); x.translate(o.x, o.y); poly(x, [0, -22, 14, 0, 0, 22, -14, 0], o.c, 2.4); line(x, 0, -22, 0, 22, 1.6); line(x, -14, 0, 14, 0, 1.6); x.beginPath(); x.moveTo(0, 22); x.quadraticCurveTo(10, 40, -4, 56); x.lineWidth = 1.6; x.strokeStyle = INK; x.stroke(); x.restore(); }
function dog(x, o) { x.save(); x.translate(o.x, o.y); if (o.flip) x.scale(-1, 1); ell(x, 0, -10, 16, 9, o.c, 2.4); circ(x, 14, -20, 8, o.c, 2.4); ell(x, 10, -22, 3, 7, '#5a3418', 1.6); for (const lx of [-10, -4, 6, 11]) line(x, lx, -4, lx, 2, 3); x.fillStyle = INK; x.beginPath(); x.arc(21, -20, 1.8, 0, TAU); x.fill(); x.restore(); }

