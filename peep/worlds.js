/* Peep Seek – the worlds. Each one: its own map, its own living scenery and its own things to find. Difficulty climbs world by world. */
'use strict';
const WALK = () => { const r = R(); return r < .55 ? { t: 'walk', range: rr(30, 120), sp: rr(14, 30) } : r < .75 ? { t: 'hop' } : { t: 'idle' }; };
function P(x, y, extra) { return Object.assign(mkPerson(x, y), { a: WALK() }, extra || {}); }
function sc(add, k, n, x0, x1, y0, y1, f) { for (let i = 0; i < n; i++) add(k, Object.assign({ x: rr(x0, x1), y: rr(y0, y1) }, f ? f(i) : {})); }
function band(x, ry, rh, y0, y1, col) { if (y1 < ry || y0 > ry + rh) return; x.fillStyle = col; x.fillRect(-10, Math.max(y0, ry), 4000, Math.min(y1, ry + rh) - Math.max(y0, ry)); }
function tufts(x, ry, rh, W, seed, n, ok, col) { const T = rng(seed); x.strokeStyle = col || 'rgba(40,120,40,.45)'; x.lineWidth = 2; for (let i = 0; i < n; i++) { const tx = T() * W, ty = T() * 4000; if (ty < ry - 10 || ty > ry + rh + 10 || !ok(tx, ty)) continue; x.beginPath(); x.moveTo(tx - 4, ty); x.lineTo(tx - 2, ty - 6); x.moveTo(tx, ty); x.lineTo(tx, ty - 8); x.moveTo(tx + 4, ty); x.lineTo(tx + 2, ty - 6); x.stroke(); } }
const inEll = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;

const WORLDS = [
/* =============================== 1. SUNNY BAY =============================== */
{ id: 'bay', name: 'מפרץ השמש', en: 'Sunny Bay', e: '🏖️', W: 2000, H: 3000, seed: 101, base: '#9ade6a', per: 5, scale: 1.25, hearts: 10, hints: 3,
  FIND: [
    { n: 'אפרוחים', en: 'chicks', draw(x) { ell(x, 0, 2, 11, 9, '#ffd42a', 2.2); circ(x, 6, -7, 7, '#ffd42a', 2.2); poly(x, [12, -8, 17, -6, 12, -4], '#ff8a2a', 1.4); x.fillStyle = INK; x.beginPath(); x.arc(8, -8, 1.3, 0, TAU); x.fill(); x.beginPath(); x.ellipse(-3, 1, 5, 3, -.4, 0, TAU); x.fillStyle = '#ffb81a'; x.fill(); } },
    { n: 'גלידות', en: 'ice creams', draw(x) { poly(x, [-7, -2, 7, -2, 0, 16], '#e8b468', 2.2); line(x, -4, 3, 3, 8, 1.2); line(x, 4, 3, -3, 8, 1.2); circ(x, 0, -6, 8, '#ff8ac8', 2.2); circ(x, 2, -14, 3, '#ff4a5a', 1.4); } },
    { n: 'מפתחות', en: 'keys', draw(x) { x.beginPath(); x.arc(-7, 0, 7, 0, TAU); x.arc(-7, 0, 3, 0, TAU, true); F(x, '#ffcc2a', 2.2); rect(x, -1, -2.5, 17, 5, '#ffcc2a', 1, 2); rect(x, 10, 2, 3, 5, '#ffcc2a', 0, 1.6); rect(x, 5, 2, 3, 4, '#ffcc2a', 0, 1.6); } },
    { n: 'אבטיחים', en: 'watermelons', draw(x) { x.beginPath(); x.arc(0, -4, 13, 0, Math.PI); x.closePath(); F(x, '#4ab84a', 2.2); x.beginPath(); x.arc(0, -4, 10, 0, Math.PI); x.closePath(); x.fillStyle = '#ff4a5a'; x.fill(); x.fillStyle = INK; for (const [sx, sy] of [[-5, -1], [0, 2], [5, -1]]) { x.beginPath(); x.ellipse(sx, sy, 1, 1.8, 0, 0, TAU); x.fill(); } } },
    { n: 'מטוסי נייר', en: 'paper planes', draw(x) { poly(x, [-13, 2, 14, -8, -2, 8], '#ffffff', 2); poly(x, [-2, 8, 14, -8, 0, 2], '#d8e4ff', 2); poly(x, [0, 2, 14, -8, 2, 11], '#ffffff', 1.8); } },
    { n: 'גרביים', en: 'socks', draw(x) { x.beginPath(); x.moveTo(-5, -13); x.lineTo(5, -13); x.lineTo(5, 3); x.quadraticCurveTo(14, 4, 13, 10); x.quadraticCurveTo(12, 14, 0, 13); x.quadraticCurveTo(-6, 12, -5, 4); x.closePath(); F(x, '#ff5a6a', 2.2); x.fillStyle = '#ffffff'; x.fillRect(-4, -12, 8, 3); x.fillRect(-4, -6, 8, 3); } },
  ],
  ground(x, rx, ry, rw, rh) { const W = this.W;
    band(x, ry, rh, 0, 470, '#4ac4f4'); band(x, ry, rh, 440, 640, '#f6dc98'); band(x, ry, rh, 1150, 1300, '#7a8094'); band(x, ry, rh, 1300, 1900, '#e8dcc8'); band(x, ry, rh, 2620, 3000, '#e8f0f4');
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; for (let i = 0; i < 18; i++) for (let j = 0; j < 12; j++) { const wx = j * 180 + (i % 2) * 90, wy = 40 + i * 23; if (wy > ry - 20 && wy < ry + rh + 20) { x.beginPath(); x.arc(wx, wy, 14, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); } }
    x.beginPath(); x.moveTo(0, 450); for (let i = 0; i <= 40; i++) x.lineTo(i * 50, 446 + Math.sin(i * 1.3) * 10); x.lineTo(W, 470); x.lineTo(0, 470); x.closePath(); F(x, '#ffffff', 3);
    x.beginPath(); x.ellipse(850, 1060, 160, 70, 0, 0, TAU); F(x, '#ffe8b4', 3); x.beginPath(); x.roundRect(1150, 660, 800, 300, 30); F(x, '#f4d48a', 3);
    x.fillStyle = '#c8ccd8'; x.fillRect(0, 1150, W, 24); x.fillRect(0, 1284, W, 22); line(x, 0, 1174, W, 1174, 3); line(x, 0, 1284, W, 1284, 3); x.setLineDash([30, 24]); line(x, 0, 1229, W, 1229, 5, '#ffffff'); x.setLineDash([]);
    for (const cxw of [560, 1460]) for (let i = 0; i < 6; i++) { x.fillStyle = '#ffffff'; x.fillRect(cxw + i * 18, 1180, 10, 100); }
    x.beginPath(); x.ellipse(1000, 1660, 260, 125, 0, 0, TAU); F(x, '#d4c4a8', 3);
    x.fillStyle = '#9ade6a'; x.fillRect(0, 1460, W, 40); x.fillRect(0, 1860, W, 40); for (const yy of [1460, 1500, 1860, 1900]) line(x, 0, yy, W, yy, 3);
    x.fillStyle = '#b8a890'; x.fillRect(0, 1940, W, 44); for (let i = 0; i < 95; i++) { x.fillStyle = '#8a5a32'; x.fillRect(i * 22, 1944, 12, 36); } line(x, 0, 1952, W, 1952, 4, '#5a5a6a'); line(x, 0, 1972, W, 1972, 4, '#5a5a6a');
    x.beginPath(); x.ellipse(560, 2290, 330, 130, -.05, 0, TAU); F(x, '#5ad0f4', 4); for (let i = 0; i < 7; i++) { const lx = 320 + i * 80, ly = 2260 + (i % 2) * 60; x.beginPath(); x.arc(lx, ly, 11, .3, TAU - .3); x.lineTo(lx, ly); x.closePath(); F(x, '#4ab84a', 2); }
    x.beginPath(); x.roundRect(1240, 2080, 560, 300, 8); F(x, '#6ac85a', 3); line(x, 1520, 2080, 1520, 2380, 3, '#ffffff'); x.beginPath(); x.arc(1520, 2230, 50, 0, TAU); x.lineWidth = 3; x.strokeStyle = '#ffffff'; x.stroke();
    x.strokeStyle = '#f4e4c4'; x.lineWidth = 34; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 2470); x.bezierCurveTo(600, 2420, 1200, 2560, 2000, 2480); x.stroke(); x.lineCap = 'butt';
    x.beginPath(); x.roundRect(940, 2490, 360, 120, 30); F(x, '#f4dc98', 3); line(x, 0, 2620, W, 2620, 3);
    tufts(x, ry, rh, W, 77, 1600, (tx, ty) => (ty > 640 && ty < 1150) || (ty > 1990 && ty < 2620) && !inEll(tx, ty, 560, 2290, 340, 140), null); },
  build(add) { const W = this.W;
    for (let i = 0; i < 12; i++) add('boat', { x: rr(60, 1940), y: rr(120, 400), col: pick(['#ff4a5a', '#3a9aff', '#ffffff', '#ffcc2a']), sail: pick(['#ffcc2a', '#ff7ac0', '#7ae86a']), flip: R() < .5, r: 40, a: { t: 'drift', sp: rr(6, 14), ba: 3, rk: .06, x0: -60, x1: W + 60 } });
    sc(add, 'swimmer', 12, 80, 1920, 330, 425, () => ({ skin: pick(SKIN), hair: pick(HAIR), float: R() < .5 ? pick(['#ff7ac0', '#ffd42a', '#7ae86a']) : null, r: 14, a: { t: 'float', amp: 2.2, dx: 14 } }));
    add('lighthouse', { x: 1820, y: 330, r: 80, big: 1, live: 'beam' });
    sc(add, 'umbrella', 16, 60, 1940, 480, 600, () => ({ a: pick(['#ff4a5a', '#3a9aff', '#7ae86a', '#ff7ac0']), b: '#ffffff', r: 32 }));
    sc(add, 'towel', 16, 60, 1940, 470, 600, () => ({ a: pick(['#ffcc2a', '#3ac4ff', '#ff8a3a', '#b86aff']), b: '#ffffff', rot: rr(-.3, .3), r: 26, flat: 1 }));
    sc(add, 'sandcastle', 6, 80, 1900, 500, 600, () => ({ r: 28, flat: 1 })); sc(add, 'ball', 8, 60, 1940, 480, 610, () => ({ r: 12, a: { t: 'bounce', h: 16 } }));
    for (let i = 0; i < 10; i++) add('palm', { x: rr(20, 1980), y: rr(600, 640), r: 40, a: { t: 'sway', amp: .02 } });
    for (let i = 0; i < 30; i++) add('person', P(rr(40, 1960), rr(470, 620)));
    add('ferris', { x: 330, y: 850, r: 190, big: 1, live: 'ferris' }); add('carousel', { x: 850, y: 1060, r: 110, big: 1, live: 'carousel' });
    for (let i = 0; i < 9; i++) add('stall', { x: 1220 + (i % 5) * 160, y: i < 5 ? 760 : 900, c: pick(['#ff4a5a', '#3a9aff', '#b86aff', '#ff8a3a']), goods: [pick(['#ff7ac0', '#ffd42a']), pick(['#7ae86a', '#ff8a3a'])], r: 44 });
    for (const bx of [620, 140, 1100, 1700]) add('balloonCart', { x: bx, y: rr(1080, 1130), r: 30, a: { t: 'sway', amp: .05 } });
    for (let i = 0; i < 70; i++) add('person', P(rr(40, 1960), rr(660, 1140)));
    sc(add, 'flowers', 26, 30, 1970, 650, 1140, () => ({ c: pick([['#ff4a5a', '#ffd42a'], ['#ff7ac0', '#ffffff'], ['#b86aff', '#ffd42a']]), r: 20, flat: 1 }));
    sc(add, 'kite', 5, 80, 1920, 660, 1000, () => ({ c: pick(['#ff4a5a', '#3ac4ff', '#ffd42a']), r: 22, a: { t: 'sway', amp: .25, bob: 8 } }));
    sc(add, 'lamp', 10, 40, 1960, 640, 1140, () => ({ r: 14 }));
    for (let i = 0; i < 12; i++) add('car', { x: rr(60, 1940), y: i % 2 ? 1232 : 1270, col: pick(['#ff4a5a', '#3a9aff', '#ffcc2a', '#7ae86a', '#ffffff', '#b86aff']), flip: i % 2 === 0, r: 40, a: { t: 'drift', sp: rr(70, 120), x0: -80, x1: W + 80 } });
    for (let i = 0; i < 2; i++) add('car', { x: rr(200, 1800), y: 1232, col: '#ffb81a', bus: 1, r: 60, a: { t: 'drift', sp: 55, x0: -80, x1: W + 80 } });
    const houseCols = [['#ffe4c4', '#ff6a5a', '#3a9aff'], ['#c4e8ff', '#3a6ad8', '#ffcc2a'], ['#ffd4e4', '#b84a8a', '#7ae86a'], ['#e4ffd4', '#4a9a4a', '#ff8a3a'], ['#fff4b4', '#e8843a', '#3a9aff']];
    for (let row = 0; row < 2; row++) for (let i = 0; i < 12; i++) { const hc = pick(houseCols); add('house', { x: 90 + i * 165 + rr(-10, 10), y: 1440 + row * 400, w: rr(100, 130), h: rr(80, 110), wall: hc[0], roof: hc[1], door: hc[2], chim: R() < .5, r: 70, big: 1 }); }
    add('fountain', { x: 1000, y: 1660, r: 70, big: 1, live: 'fountainWater' });
    sc(add, 'table', 10, 150, 700, 1560, 1780, () => ({ c: pick(['#ff4a5a', '#3a9aff', '#7ae86a']), r: 30 }));
    sc(add, 'tree', 12, 1320, 1960, 1540, 1790, () => ({ s: rr(.8, 1.1), g: pick(['#5ac04a', '#4ab04a', '#6ad05a']), fruit: R() < .3 ? '#ff8a2a' : null, r: 40, a: { t: 'sway', amp: .012 } }));
    for (let i = 0; i < 12; i++) add('mailbox', { x: rr(40, 1960), y: pick([1460, 1860]), r: 12 });
    for (let i = 0; i < 20; i++) add('bush', { x: rr(30, 1970), y: pick([1470, 1870]) + rr(-6, 6), s: rr(.6, .9), fl: R() < .5 ? pick(['#ff7ac0', '#ffd42a']) : null, r: 22 });
    for (let i = 0; i < 70; i++) add('person', P(rr(40, 1960), rr(1510, 1840)));
    sc(add, 'bike', 10, 60, 1940, 1520, 1840, () => ({ c: pick(['#ff4a5a', '#3a9aff', '#7ae86a']), flip: R() < .5, r: 20, a: { t: 'walk', range: rr(80, 260), sp: rr(40, 70) } }));
    sc(add, 'cat', 6, 60, 1940, 1480, 1880, () => ({ c: pick(['#ff9a3a', '#5a5a6a', '#ffffff']), r: 14, a: { t: 'look' } }));
    sc(add, 'dog', 8, 60, 1940, 1500, 1880, () => ({ c: pick(['#c8864a', '#ffffff', '#5a3418']), flip: R() < .5, r: 16, a: { t: 'walk', range: rr(40, 110), sp: rr(35, 60), step: 14 } }));
    add('train', { x: 900, y: 1972, r: 120, big: 1, a: { t: 'drift', sp: 70, x0: -200, x1: W + 500 } });
    sc(add, 'tree', 22, 30, 1970, 2030, 2600, () => ({ s: rr(.9, 1.3), g: pick(['#5ac04a', '#4ab04a', '#6ad05a', '#3aa04a']), fruit: R() < .25 ? pick(['#ff4a5a', '#ff8a2a']) : null, r: 50, a: { t: 'sway', amp: .012 } }));
    add('bridge', { x: 560, y: 2290, w: 90, r: 50, big: 1, flat: 1 });
    sc(add, 'duck', 12, 330, 800, 2210, 2370, () => ({ flip: R() < .5, r: 14, a: { t: 'circle', rad: rr(14, 40), sp: rr(.3, .7) } }));
    for (const gx of [1250, 1790]) add('goal', { x: gx, y: 2230, flip: gx > 1500, r: 30, flat: 1 });
    for (let i = 0; i < 14; i++) add('person', P(rr(1270, 1770), rr(2100, 2370), { a: { t: 'walk', range: rr(60, 160), sp: rr(30, 55) }, shirt: i % 2 ? '#ff4a5a' : '#3a9aff' }));
    add('ball', { x: 1520, y: 2240, r: 12, a: { t: 'walk', range: 200, sp: 90 } });
    add('swing', { x: 1220, y: 2580, c: '#ff4a5a', r: 40 }); add('slide', { x: 1020, y: 2600, c: '#3ac4ff', r: 40 });
    sc(add, 'picnic', 6, 100, 900, 2470, 2600, () => ({ r: 36, flat: 1 })); sc(add, 'bench', 8, 80, 1920, 2440, 2600, () => ({ r: 28, flat: 1 }));
    sc(add, 'flowers', 20, 40, 1960, 2030, 2600, () => ({ c: pick([['#ff4a5a', '#ffd42a'], ['#ff7ac0', '#ffffff'], ['#b86aff', '#ffd42a']]), r: 20, flat: 1 }));
    sc(add, 'bush', 20, 30, 1970, 2030, 2600, () => ({ s: rr(.6, 1), fl: R() < .5 ? pick(['#ff7ac0', '#ffd42a', '#ffffff']) : null, r: 22 }));
    for (let i = 0; i < 50; i++) add('person', P(rr(40, 1960), rr(2400, 2610)));
    sc(add, 'dog', 6, 60, 1940, 2400, 2600, () => ({ c: pick(['#c8864a', '#ffffff', '#2a2a3a']), flip: R() < .5, r: 16, a: { t: 'walk', range: rr(40, 110), sp: rr(35, 60), step: 14 } }));
    add('pool', { x: 700, y: 2800, w: 760, h: 230, r: 300, big: 1, flat: 1 }); add('waterslide', { x: 1250, y: 2830, r: 90, big: 1 });
    sc(add, 'swimmer', 22, 350, 1060, 2700, 2900, () => ({ skin: pick(SKIN), hair: pick(HAIR), float: R() < .4 ? pick(['#ff7ac0', '#ffd42a', '#7ae86a', '#ff8a3a']) : null, r: 14, a: { t: 'float', amp: 2.2, dx: 14 } }));
    for (let i = 0; i < 10; i++) add('lounger', { x: 80 + i * 190 + rr(-20, 20), y: rr(2950, 2980), c: pick(['#ffffff', '#3ac4ff', '#ffcc2a']), r: 30, flat: 1 });
    for (let i = 0; i < 8; i++) add('umbrella', { x: 150 + i * 240, y: 2950, a: pick(['#ff4a5a', '#3a9aff', '#ffcc2a']), b: '#ffffff', r: 32 });
    for (let i = 0; i < 4; i++) add('veggies', { x: 1500 + (i % 2) * 260, y: 2730 + Math.floor(i / 2) * 110, t: ['carrot', 'cab', 'tom', 'carrot'][i], r: 60, flat: 1 });
    for (let i = 0; i < 30; i++) add('person', P(rr(40, 1960), rr(2650, 2990)));
    this.water = (x, y) => inEll(x, y, 560, 2290, 340, 140) || (Math.abs(x - 700) < 400 && Math.abs(y - 2800) < 130) || y < 440 || (y > 1170 && y < 1300) || (y > 1930 && y < 1990); } },

/* =============================== 2. SNOWY PEAKS =============================== */
{ id: 'snow', name: 'פסגות השלג', en: 'Snowy Peaks', e: '⛄', W: 2000, H: 2800, seed: 202, base: '#f2f7fd', per: 6, scale: 1.1, hearts: 8, hints: 3,
  FIND: [
    { n: 'כפפות', en: 'mittens', draw(x) { x.beginPath(); x.moveTo(-8, 12); x.lineTo(-9, -4); x.quadraticCurveTo(-9, -14, 0, -14); x.quadraticCurveTo(9, -14, 8, -4); x.lineTo(8, 12); x.closePath(); F(x, '#3a8aff', 2.2); ell(x, -11, -2, 4, 7, '#3a8aff', 2); rect(x, -9, 8, 18, 6, '#ffffff', 2, 1.8); } },
    { n: 'גזרים', en: 'carrots', draw(x) { poly(x, [-4, -8, 4, -8, 0, 14], '#ff8a2a', 2.2); line(x, -2, -2, 2, -1, 1.2); line(x, -1, 4, 2, 5, 1.2); line(x, 0, -8, -5, -16, 2.4, '#3aa83a'); line(x, 0, -8, 0, -17, 2.4, '#3aa83a'); line(x, 0, -8, 5, -16, 2.4, '#3aa83a'); } },
    { n: 'ספלי שוקו', en: 'cocoa mugs', draw(x) { rect(x, -9, -8, 16, 18, '#ff5a6a', 3, 2.2); x.beginPath(); x.arc(9, 1, 5, -1.3, 1.3); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); ell(x, -1, -8, 8, 2.5, '#8a4a2a', 1.6); circ(x, -3, -11, 2.6, '#ffffff', 1.2); circ(x, 2, -11, 2.6, '#ffffff', 1.2); } },
    { n: 'אוזניות חורף', en: 'earmuffs', draw(x) { x.beginPath(); x.arc(0, 0, 11, Math.PI, 0); x.lineWidth = 3.4; x.strokeStyle = INK; x.stroke(); circ(x, -11, 2, 6, '#ff7ac0', 2.2); circ(x, 11, 2, 6, '#ff7ac0', 2.2); } },
    { n: 'סוכריות מקל', en: 'candy canes', draw(x) { x.lineCap = 'round'; x.beginPath(); x.moveTo(2, 14); x.lineTo(2, -4); x.arc(-4, -4, 6, 0, Math.PI, true); x.lineWidth = 7; x.strokeStyle = INK; x.stroke(); x.lineWidth = 4.4; x.strokeStyle = '#ffffff'; x.stroke(); x.setLineDash([3, 3]); x.strokeStyle = '#ff3a4a'; x.stroke(); x.setLineDash([]); } },
    { n: 'אצטרובלים', en: 'pinecones', draw(x) { ell(x, 0, 0, 8, 12, '#a8643a', 2.2); for (let i = 0; i < 4; i++) { line(x, -7, -8 + i * 5, 7, -6 + i * 5, 1.2); } line(x, 0, -12, 0, -16, 2.4, '#5a3418'); } },
  ],
  ground(x, rx, ry, rw, rh) { const W = this.W; x.fillStyle = '#e4eefa';
    for (let i = 0; i < 40; i++) { const T = rng(500 + i), dx = T() * W, dy = T() * this.H; if (dy < ry - 120 || dy > ry + rh + 120) continue; x.beginPath(); x.ellipse(dx, dy, 120 + T() * 100, 26 + T() * 16, 0, 0, TAU); x.fill(); }
    x.beginPath(); x.moveTo(0, 120); x.lineTo(820, 900); x.lineTo(820, 1000); x.lineTo(0, 260); x.closePath(); x.fillStyle = '#ffffff'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(42,35,64,.25)'; x.stroke();
    x.beginPath(); x.ellipse(1300, 1200, 480, 210, 0, 0, TAU); F(x, '#cdeeff', 4); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 3; for (let i = 0; i < 12; i++) { const T = rng(900 + i); x.beginPath(); x.arc(1000 + T() * 600, 1080 + T() * 240, 30 + T() * 40, T() * 3, T() * 3 + 1.5); x.stroke(); }
    x.strokeStyle = '#d8e4f2'; x.lineWidth = 46; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 1700); x.bezierCurveTo(500, 1620, 1200, 1820, 2000, 1700); x.stroke(); x.beginPath(); x.moveTo(1000, 1760); x.lineTo(1000, 2800); x.stroke(); x.lineCap = 'butt';
    x.beginPath(); x.moveTo(1500, 2200); x.quadraticCurveTo(1800, 2100, 2000, 2150); x.lineTo(2000, 2400); x.quadraticCurveTo(1700, 2420, 1500, 2200); F(x, '#ffffff', 3);
    tufts(x, ry, rh, W, 88, 900, (tx, ty) => !inEll(tx, ty, 1300, 1200, 490, 220), 'rgba(140,170,210,.5)'); },
  build(add) { const W = this.W;
    // ski slope with a chairlift
    for (let i = 0; i < 7; i++) { const u = i / 6; add('liftTower', { x: 40 + u * 760, y: 180 + u * 760, r: 30 }); }
    for (let i = 0; i < 16; i++) add('liftChair', { x: 40, y: 60, r: 18, rider: R() < .7 ? pick(SHIRT) : null, a: { t: 'path', ax: 40, ay: 54, bx: 800, by: 814, sp: .035, ph: i / 16 } });
    for (let i = 0; i < 16; i++) add('skier', P(0, 0, { r: 26, ski: pick(['#ff4a5a', '#3a9aff', '#ffcc2a']), a: { t: 'path', ax: 60 + rr(0, 260), ay: 140 + rr(0, 80), bx: 700 + rr(0, 200), by: 950 + rr(0, 60), sp: rr(.05, .09), ph: R(), wig: 30 } }));
    sc(add, 'pine', 170, 0, W, 60, 2800, i => ({ s: rr(.8, 1.4), g: pick(['#2f8a5a', '#2a7a4a', '#3a9a6a']), r: 40, a: { t: 'sway', amp: .01 } }));
    sc(add, 'bigRock', 26, 0, W, 80, 2800, () => ({ s: rr(30, 70), snow: 1, r: 50 }));
    // frozen lake
    for (let i = 0; i < 26; i++) add('skater', P(0, 0, { a: { t: 'orbit', cx: 1300, cy: 1200, rx: rr(120, 400), ry: rr(60, 170), sp: rr(.15, .35) * (R() < .5 ? -1 : 1) }, hat: pick(['#ff4a5a', '#ffffff', '#3a9aff', '#ffcc2a']) }));
    sc(add, 'penguin', 10, 1050, 1550, 1100, 1300, () => ({ r: 16, scarf: R() < .4 ? pick(['#ff4a5a', '#3a9aff']) : null, a: { t: 'walk', range: rr(20, 60), sp: rr(10, 20), step: 10 } }));
    // village
    for (let i = 0; i < 9; i++) { const cx = 120 + i * 220 + rr(-20, 20); add('cabin', { x: cx, y: 1600 + rr(-10, 20), w: rr(100, 130), r: 70, big: 1 }); add('smoke', { x: cx + 30, y: 1560, r: 10, live: 'smoke', ph: R() }); }
    for (let i = 0; i < 8; i++) { const cx = 120 + i * 240 + rr(-20, 20); add('cabin', { x: cx, y: 2000 + rr(-10, 20), w: rr(100, 130), r: 70, big: 1 }); add('smoke', { x: cx + 30, y: 1960, r: 10, live: 'smoke', ph: R() }); }
    for (const cx of [400, 1600]) add('cocoa', { x: cx, y: 1790, r: 44 });
    sc(add, 'snowman', 30, 60, 1940, 1700, 2700, () => ({ c: pick(['#ff4a5a', '#3a9aff', '#7ae86a']), r: 30 }));
    for (let i = 0; i < 70; i++) add('person', P(rr(40, 1960), rr(1000, 1480), { hat: pick(['#ff4a5a', '#3a9aff', '#ffcc2a', '#ffffff']) }));
    for (let i = 0; i < 16; i++) add('skier', P(0, 0, { r: 26, ski: pick(['#7ae86a', '#ff7ac0', '#ffcc2a']), a: { t: 'path', ax: rr(900, 1500), ay: rr(80, 140), bx: rr(1100, 1900), by: rr(800, 960), sp: rr(.04, .08), ph: R(), wig: 40 } }));
    for (let i = 0; i < 8; i++) { const cx = 120 + i * 180 + rr(-20, 20); add('cabin', { x: cx, y: 2420 + rr(-10, 20), w: rr(90, 120), r: 70, big: 1 }); add('smoke', { x: cx + 30, y: 2380, r: 10, live: 'smoke', ph: R() }); }
    for (let i = 0; i < 110; i++) add('person', P(rr(40, 1960), rr(1640, 2780), { hat: pick(['#ff4a5a', '#3a9aff', '#ffcc2a', '#ffffff', '#7ae86a']) }));
    sc(add, 'reindeer', 12, 100, 1400, 2150, 2700, () => ({ flip: R() < .5, r: 30, a: { t: 'walk', range: rr(30, 90), sp: rr(10, 20), step: 6 } }));
    // sled hill
    for (let i = 0; i < 8; i++) add('sled', { x: 0, y: 0, r: 20, c: pick(['#c83a3a', '#3a6ad8', '#ffcc2a']), a: { t: 'path', ax: 1540 + rr(0, 60), ay: 2190, bx: 1960, by: 2360 + rr(-20, 20), sp: rr(.12, .2), ph: R() } });
    sc(add, 'igloo', 9, 1500, 1950, 2480, 2750, () => ({ r: 46, big: 1 }));
    sc(add, 'penguin', 30, 1300, 1960, 2450, 2790, () => ({ r: 16, scarf: R() < .3 ? pick(['#ff4a5a', '#ffcc2a']) : null, a: { t: 'walk', range: rr(20, 70), sp: rr(10, 22), step: 10 } }));
    for (const cx of [900, 1300]) add('cocoa', { x: cx, y: 2220, r: 44 });
    sc(add, 'bench', 14, 40, 1960, 1680, 2700, () => ({ r: 28, flat: 1 }));
    sc(add, 'lamp', 20, 40, 1960, 1680, 2700, () => ({ r: 14 }));
    this.water = (x, y) => false; } },

/* =============================== 3. CORAL REEF =============================== */
{ id: 'reef', name: 'שונית האלמוגים', en: 'Coral Reef', e: '🐠', W: 2000, H: 2800, seed: 303, base: '#3ab0e0', per: 6, scale: 1.0, hearts: 7, hints: 2,
  FIND: [
    { n: 'כוכבי ים', en: 'starfish', draw(x) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5.5 : 13; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); F(x, '#ff8a3a', 2.2); x.fillStyle = '#ffd08a'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; x.beginPath(); x.arc(Math.cos(a) * 7, Math.sin(a) * 7, 1.4, 0, TAU); x.fill(); } } },
    { n: 'עוגנים', en: 'anchors', draw(x) { x.beginPath(); x.arc(0, -11, 3.5, 0, TAU); x.lineWidth = 2.6; x.strokeStyle = INK; x.stroke(); line(x, 0, -7, 0, 12, 3.4); line(x, -6, -3, 6, -3, 3); x.beginPath(); x.arc(0, 4, 10, .2, Math.PI - .2); x.lineWidth = 3.4; x.stroke(); } },
    { n: 'מטבעות זהב', en: 'gold coins', draw(x) { circ(x, 0, 0, 11, '#ffcc2a', 2.4); circ(x, 0, 0, 7, '#ffe27a', 1.6); line(x, 0, -4, 0, 4, 2.4, '#c8962a'); } },
    { n: 'בקבוקים', en: 'bottles', draw(x) { x.save(); x.rotate(.6); rect(x, -6, -6, 12, 18, 'rgba(140,220,180,.85)', 4, 2.2); rect(x, -3, -13, 6, 8, 'rgba(140,220,180,.85)', 2, 2); rect(x, -3.5, -16, 7, 4, '#a8643a', 1, 1.6); rect(x, -4, -2, 8, 9, '#fff4d8', 1, 1.2); x.restore(); } },
    { n: 'מסכות שנורקל', en: 'snorkel masks', draw(x) { rect(x, -12, -6, 24, 13, '#ff4a5a', 6, 2.2); rect(x, -9, -3, 8, 7, '#9ad8ff', 3, 1.6); rect(x, 1, -3, 8, 7, '#9ad8ff', 3, 1.6); x.beginPath(); x.moveTo(12, 0); x.lineTo(15, 0); x.lineTo(15, -16); x.lineWidth = 3.6; x.strokeStyle = INK; x.stroke(); x.lineWidth = 2; x.strokeStyle = '#ffcc2a'; x.stroke(); } },
    { n: 'סוסוני ים', en: 'seahorses', draw(x) { x.beginPath(); x.moveTo(2, -14); x.quadraticCurveTo(10, -12, 7, -6); x.quadraticCurveTo(-2, 0, 4, 6); x.quadraticCurveTo(8, 12, 0, 14); x.quadraticCurveTo(-4, 12, -1, 10); x.quadraticCurveTo(2, 8, -3, 4); x.quadraticCurveTo(-8, -2, -2, -8); x.lineTo(-10, -9); x.lineTo(-3, -12); x.closePath(); F(x, '#ffd42a', 2.2); x.fillStyle = INK; x.beginPath(); x.arc(2, -10, 1.3, 0, TAU); x.fill(); } },
  ],
  ground(x, rx, ry, rw, rh) { const W = this.W; const g = x.createLinearGradient(0, 0, 0, this.H); g.addColorStop(0, '#5ad4f4'); g.addColorStop(.55, '#2aa0dc'); g.addColorStop(1, '#1a6ab8'); x.fillStyle = g; x.fillRect(rx, ry, rw, rh);
    for (let i = 0; i < 26; i++) { const T = rng(700 + i), px = T() * W, py = T() * this.H; if (py < ry - 200 || py > ry + rh + 200) continue; x.beginPath(); x.ellipse(px, py, 70 + T() * 80, 34 + T() * 30, T(), 0, TAU); F(x, '#f4e2a8', 3); for (let k = 0; k < 10; k++) { x.fillStyle = 'rgba(200,170,110,.5)'; x.beginPath(); x.arc(px + (T() - .5) * 200, py + (T() - .5) * 80, 2, 0, TAU); x.fill(); } }
    x.beginPath(); x.moveTo(0, 2350); x.bezierCurveTo(500, 2250, 1100, 2450, 2000, 2300); x.lineTo(2000, 2800); x.lineTo(0, 2800); x.closePath(); x.fillStyle = 'rgba(10,40,100,.35)'; x.fill();
    x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 6; for (let i = 0; i < 30; i++) { const T = rng(800 + i), px = T() * W, py = T() * this.H; if (py < ry - 40 || py > ry + rh + 40) continue; x.beginPath(); x.moveTo(px - 60, py); x.quadraticCurveTo(px, py - 14, px + 60, py); x.stroke(); } },
  build(add) { const W = this.W;
    add('wreck', { x: 1450, y: 2500, r: 150, big: 1 }); add('chest', { x: 1560, y: 2560, r: 30 }); add('chest', { x: 300, y: 1300, r: 30 });
    add('whale', { x: 400, y: 380, r: 120, big: 1, a: { t: 'drift', sp: 18, x0: -200, x1: W + 200, ba: 6 } });
    for (let i = 0; i < 3; i++) add('sub', { x: rr(100, 1900), y: [900, 1700, 2250][i], r: 60, a: { t: 'drift', sp: rr(20, 35) * (i % 2 ? -1 : 1), x0: -100, x1: W + 100, ba: 4 } });
    // coral gardens
    const cc = ['#ff6a8a', '#ff9a3a', '#b86aff', '#ffcc2a', '#ff5a5a', '#5ad8b8'];
    for (let g = 0; g < 34; g++) { const gx = rr(80, 1920), gy = rr(250, 2700); for (let i = 0; i < 12; i++) { const k = pick(['coral', 'fanCoral', 'anemone', 'seaweed']); add(k, { x: gx + rr(-110, 110), y: gy + rr(-50, 50), c: pick(cc), s: rr(.8, 1.4), h: rr(50, 90), r: 30, a: k === 'seaweed' || k === 'anemone' ? { t: 'sway', amp: .12 } : null }); } }
    sc(add, 'seaweed', 140, 0, W, 200, 2800, () => ({ h: rr(50, 110), c: pick(['#3aa85a', '#2a984a', '#5ac06a']), r: 20, a: { t: 'sway', amp: .12 } }));
    sc(add, 'bigRock', 40, 0, W, 200, 2800, () => ({ s: rr(24, 60), c: pick(['#7a8ab0', '#6a7aa0', '#8a7aa8']), r: 40 }));
    // life
    const fc = [['#ff8a2a', '#ff8a2a', '#ffffff'], ['#ffd42a', '#3a6ad8', null], ['#3ac4ff', '#ffd42a', null], ['#ff5a8a', '#ff5a8a', '#ffffff'], ['#7ae86a', '#3a9a4a', null], ['#b86aff', '#ff7ac0', null]];
    for (let s = 0; s < 44; s++) { const f = pick(fc), sx = rr(0, W), sy = rr(150, 2700), sp = rr(25, 55) * (R() < .5 ? -1 : 1), n = 3 + Math.floor(R() * 6); for (let i = 0; i < n; i++) add('fish', { x: sx + i * 26 + rr(-6, 6), y: sy + rr(-26, 26), c: f[0], c2: f[1], stripe: f[2], s: rr(.7, 1.1), r: 18, a: { t: 'drift', sp, x0: -60, x1: W + 60, ba: 3 } }); }
    sc(add, 'turtle', 12, 100, 1900, 300, 2600, () => ({ r: 26, a: { t: 'circle', rad: rr(60, 140), sp: rr(.08, .16), spin: 1 } }));
    sc(add, 'jelly', 32, 60, 1940, 150, 2600, () => ({ c: pick(['#ff9ad8', '#c8a8ff', '#9ae8ff']), r: 20, a: { t: 'float', amp: 14, dx: 8, sp: .8 } }));
    sc(add, 'octopus', 10, 100, 1900, 600, 2650, () => ({ c: pick(['#ff6a6a', '#b86aff', '#ff9a3a']), r: 26, a: { t: 'float', amp: 6, dx: 4, sp: 1.2 } }));
    sc(add, 'crab', 34, 60, 1940, 300, 2700, () => ({ r: 18, a: { t: 'walk', range: rr(20, 60), sp: rr(12, 24), step: 6, noflip: 1 } }));
    sc(add, 'clam', 34, 60, 1940, 300, 2700, () => ({ r: 14 }));
    sc(add, 'diver', 18, 100, 1900, 300, 2600, () => ({ suit: pick(['#2a2a3a', '#3a5ad8', '#c83a5a']), fin: pick(['#ff4a5a', '#ffcc2a', '#7ae86a']), r: 30, a: { t: 'drift', sp: rr(10, 20) * (R() < .5 ? -1 : 1), x0: -60, x1: W + 60, ba: 5 } }));
    sc(add, 'bubbles', 24, 40, 1960, 400, 2780, () => ({ r: 4, live: 'bubbles', ph: R() }));
    this.water = (x, y) => false; } },

/* =============================== 4. MOON BASE =============================== */
{ id: 'moon', name: 'בסיס הירח', en: 'Moon Base', e: '🚀', W: 2000, H: 2800, seed: 404, base: '#3e3274', per: 6, scale: .92, hearts: 6, hints: 2,
  FIND: [
    { n: 'כוכבי לכת', en: 'planets', draw(x) { circ(x, 0, 0, 8, '#ff9a5a', 2.2); x.beginPath(); x.ellipse(0, 0, 15, 4.5, -.35, 0, TAU); x.lineWidth = 2.4; x.strokeStyle = INK; x.stroke(); x.lineWidth = 1.4; x.strokeStyle = '#ffd42a'; x.stroke(); } },
    { n: 'מפתחות ברגים', en: 'wrenches', draw(x) { x.save(); x.rotate(-.7); rect(x, -2.5, -6, 5, 18, '#b8c0d8', 2, 2); x.beginPath(); x.arc(0, -10, 6, 0, TAU); F(x, '#b8c0d8', 2); rect(x, -2, -18, 4, 7, '#3e3274', 0, 0.01); x.restore(); } },
    { n: 'סוללות', en: 'batteries', draw(x) { rect(x, -6, -12, 12, 22, '#2a2a3a', 3, 2.2); rect(x, -6, -2, 12, 12, '#7ae86a', 2, 1.6); rect(x, -3, -15, 6, 4, '#c8c8d0', 1, 1.6); line(x, -2, -7, 2, -7, 1.6, '#ffffff'); line(x, 0, -9, 0, -5, 1.6, '#ffffff'); } },
    { n: 'גבינת ירח', en: 'moon cheese', draw(x) { poly(x, [-13, 8, 13, 8, 13, -4, -13, 0], '#ffd42a', 2.2); poly(x, [-13, 0, 13, -4, 6, -10], '#ffe57a', 2); circ(x, -4, 3, 2.4, '#e8b81a', 1.2); circ(x, 6, 2, 2, '#e8b81a', 1.2); } },
    { n: 'כוכבים מוזהבים', en: 'gold stars', draw(x) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 12; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); F(x, '#ffd42a', 2.2); } },
    { n: 'דונאטס', en: 'donuts', draw(x) { x.beginPath(); x.arc(0, 0, 11, 0, TAU); x.arc(0, 0, 4, 0, TAU, true); F(x, '#e8a868', 2.2); x.beginPath(); x.arc(0, -1, 9, 0, TAU); x.arc(0, -1, 4.5, 0, TAU, true); x.fillStyle = '#ff7ac0'; x.fill('evenodd'); for (const [a, b, c] of [[-5, -5, '#7ae86a'], [4, -6, '#3ac4ff'], [6, 2, '#ffffff']]) { x.fillStyle = c; x.fillRect(a, b, 3, 1.6); } } },
    { n: 'ברקים', en: 'lightning bolts', draw(x) { poly(x, [3, -14, -7, 1, 0, 1, -3, 14, 8, -3, 1, -3], '#ffe24a', 2.2); } },
  ],
  ground(x, rx, ry, rw, rh) { const W = this.W; x.fillStyle = '#4a3c86'; for (let i = 0; i < 30; i++) { const T = rng(1200 + i), px = T() * W, py = T() * this.H; if (py < ry - 200 || py > ry + rh + 200) continue; x.beginPath(); x.ellipse(px, py, 160 + T() * 140, 70 + T() * 50, T(), 0, TAU); x.fill(); }
    for (let i = 0; i < 150; i++) { const T = rng(1300 + i), px = T() * W, py = T() * this.H, r = 16 + T() * 50; if (py < ry - 80 || py > ry + rh + 80) continue; ell(x, px, py, r, r * .55, '#5a4a9a', 2.6); ell(x, px + 3, py + 3, r * .75, r * .38, '#3a2e6a', 0.01); }
    x.fillStyle = 'rgba(255,255,255,.55)'; const T = rng(77); for (let i = 0; i < 900; i++) { const px = T() * W, py = T() * this.H; if (py < ry || py > ry + rh) continue; x.fillRect(px, py, 2, 2); }
    x.strokeStyle = '#8a7ac8'; x.lineWidth = 30; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 1400); x.bezierCurveTo(600, 1300, 1300, 1500, 2000, 1380); x.stroke(); x.beginPath(); x.moveTo(1000, 0); x.bezierCurveTo(900, 900, 1100, 1900, 1000, 2800); x.stroke(); x.lineCap = 'butt';
    for (const [px, py] of [[400, 600], [1550, 700], [450, 2200], [1500, 2250]]) { if (py < ry - 160 || py > ry + rh + 160) continue; circ(x, px, py, 120, '#6a6ab0', 3); circ(x, px, py, 96, '#7a7ac0', 2); x.fillStyle = '#ffe24a'; x.font = 'bold 60px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('H', px, py); } },
  build(add) { const W = this.W;
    for (const [px, py] of [[400, 600], [1550, 700], [450, 2200], [1500, 2250]]) add('rocket', { x: px, y: py + 30, s: rr(1, 1.3), c: '#f4f4fa', c2: pick(['#ff4a5a', '#3a9aff', '#ffcc2a']), r: 80, big: 1, live: 'rocketLaunch', ph: R() * 4 });
    for (const [px, py, pl] of [[1000, 300, 1], [300, 1150, 1], [1700, 1150, 0], [1000, 1900, 1], [1750, 2600, 0], [250, 2650, 1]]) add('dome', { x: px, y: py, w: rr(80, 110), plants: pl, r: 100, big: 1 });
    for (let i = 0; i < 22; i++) add('hab', { x: rr(80, 1920), y: rr(150, 2750), c: pick(['#e8e8f4', '#d8e0f0', '#f4e8e0']), stripe: pick(['#ff4a5a', '#3a9aff', '#ffcc2a', '#7ae86a']), r: 50, big: 1 });
    sc(add, 'solar', 56, 60, 1940, 100, 2750, () => ({ r: 30 }));
    sc(add, 'dish', 22, 60, 1940, 100, 2750, () => ({ r: 30, a: { t: 'sway', amp: .25, slow: 1 } }));
    sc(add, 'moonRock', 80, 0, W, 60, 2800, () => ({ s: rr(16, 46), c: pick(['#9a8ac8', '#8a7ab8', '#aa9ad0']), r: 30 }));
    sc(add, 'spaceFlag', 18, 60, 1940, 100, 2750, () => ({ c: pick(['#ff7ac0', '#7ae86a', '#ffcc2a', '#3ac4ff']), r: 20 }));
    for (let i = 0; i < 160; i++) add('astro', { x: rr(40, 1960), y: rr(80, 2780), c: pick(['#ff4a5a', '#3a9aff', '#ffcc2a', '#7ae86a']), visor: pick(['#ffb84a', '#5ab8ff', '#ff7ac0']), r: 26, a: R() < .6 ? { t: 'walk', range: rr(30, 100), sp: rr(8, 16), step: 5, low: 1 } : { t: 'float', amp: 8, dx: 0, sp: 1 } });
    sc(add, 'alien', 80, 40, 1960, 80, 2780, () => ({ c: pick(['#7ae86a', '#ff9ad8', '#9ae8ff', '#ffd42a']), r: 26, a: { t: 'hop' } }));
    sc(add, 'rover', 26, 60, 1940, 120, 2760, () => ({ c: pick(['#e8e8f0', '#ffd42a', '#ff9a5a']), r: 40, a: { t: 'walk', range: rr(80, 240), sp: rr(20, 40), step: 0 } }));
    sc(add, 'ufo', 10, 100, 1900, 200, 2600, () => ({ c: pick(['#b8c0d8', '#ff9ad8', '#9ae8ff']), r: 44, a: { t: 'circle', rad: rr(80, 200), sp: rr(.2, .4), bobA: 6 } }));
    this.water = (x, y) => false; } },

/* =============================== 5. DINO VALLEY =============================== */
{ id: 'dino', name: 'עמק הדינוזאורים', en: 'Dino Valley', e: '🦕', W: 2200, H: 3000, seed: 505, base: '#6ac25a', per: 7, scale: .85, hearts: 5, hints: 2,
  FIND: [
    { n: 'ביצי דינו', en: 'dino eggs', draw(x) { ell(x, 0, 0, 9, 12, '#f4f0dc', 2.2); for (const [a, b] of [[-3, -4], [4, 1], [-2, 6]]) circ(x, a, b, 2.2, '#7ac86a', 1); } },
    { n: 'עצמות', en: 'bones', draw(x) { x.save(); x.rotate(-.5); rect(x, -10, -3, 20, 6, '#ffffff', 3, 2); for (const sx of [-1, 1]) { circ(x, sx * 11, -3.5, 4, '#ffffff', 2); circ(x, sx * 11, 3.5, 4, '#ffffff', 2); } x.restore(); } },
    { n: 'מצפנים', en: 'compasses', draw(x) { circ(x, 0, 0, 11, '#c8964a', 2.2); circ(x, 0, 0, 8, '#ffffff', 1.6); poly(x, [0, -7, 2.5, 0, -2.5, 0], '#ff4a5a', 1); poly(x, [0, 7, 2.5, 0, -2.5, 0], '#3a3a4a', 1); } },
    { n: 'בננות', en: 'bananas', draw(x) { x.beginPath(); x.moveTo(-12, -6); x.quadraticCurveTo(-4, 12, 12, 4); x.quadraticCurveTo(-2, 6, -8, -8); x.closePath(); F(x, '#ffe24a', 2.2); line(x, -12, -6, -13, -9, 2.4, '#5a3418'); } },
    { n: 'זכוכיות מגדלת', en: 'magnifying glasses', draw(x) { line(x, 5, 5, 13, 13, 4, '#8a5a32'); circ(x, -2, -2, 9, 'rgba(180,230,255,.8)', 2.6); } },
    { n: 'מאובנים', en: 'fossils', draw(x) { circ(x, 0, 0, 11, '#d8c8a8', 2.2); x.beginPath(); for (let i = 0; i < 40; i++) { const a = i * .35, r = 1 + i * .22; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.lineWidth = 1.6; x.strokeStyle = INK; x.stroke(); } },
    { n: 'מפות אוצר', en: 'treasure maps', draw(x) { rect(x, -11, -8, 22, 16, '#f4e2b4', 1, 2); circ(x, -11, -8, 2.5, '#d8c288', 1.4); circ(x, 11, 8, 2.5, '#d8c288', 1.4); x.setLineDash([2, 2]); line(x, -7, 4, 4, -3, 1.4, '#a85a32'); x.setLineDash([]); line(x, 3, -5, 7, -1, 1.8, '#ff4a5a'); line(x, 7, -5, 3, -1, 1.8, '#ff4a5a'); } },
  ],
  ground(x, rx, ry, rw, rh) { const W = this.W; x.fillStyle = '#5ab24a'; for (let i = 0; i < 40; i++) { const T = rng(1500 + i), px = T() * W, py = T() * this.H; if (py < ry - 200 || py > ry + rh + 200) continue; x.beginPath(); x.ellipse(px, py, 150 + T() * 150, 70 + T() * 50, T(), 0, TAU); x.fill(); }
    x.strokeStyle = INK; x.lineWidth = 116; x.lineCap = 'round'; const riv = () => { x.beginPath(); x.moveTo(-50, 900); x.bezierCurveTo(500, 700, 700, 1500, 1100, 1400); x.bezierCurveTo(1500, 1300, 1700, 2000, 2250, 1900); x.stroke(); };
    x.strokeStyle = '#e8d49a'; x.lineWidth = 150; riv(); x.strokeStyle = INK; x.lineWidth = 104; riv(); x.strokeStyle = '#4ab8e8'; x.lineWidth = 98; riv(); x.lineCap = 'butt';
    x.strokeStyle = '#c8a46a'; x.lineWidth = 40; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 2500); x.bezierCurveTo(700, 2400, 1500, 2700, 2200, 2550); x.stroke(); x.beginPath(); x.moveTo(300, 0); x.bezierCurveTo(400, 600, 200, 1100, 500, 2500); x.stroke(); x.lineCap = 'butt';
    tufts(x, ry, rh, W, 99, 1800, () => true, 'rgba(30,100,30,.5)'); },
  build(add) { const W = this.W;
    add('volcano', { x: 1800, y: 560, r: 240, big: 1, live: 'volcano' });
    sc(add, 'palm', 80, 0, W, 60, 3000, () => ({ r: 40, a: { t: 'sway', amp: .02 } }));
    sc(add, 'fern', 240, 0, W, 60, 3000, () => ({ s: rr(.8, 1.5), r: 30, a: { t: 'sway', amp: .04 } }));
    sc(add, 'tree', 60, 0, W, 60, 3000, () => ({ s: rr(1.1, 1.6), g: pick(['#3aa04a', '#4ab05a', '#2a903a']), fruit: R() < .3 ? '#ffe24a' : null, r: 60, a: { t: 'sway', amp: .012 } }));
    sc(add, 'bush', 80, 0, W, 60, 3000, () => ({ s: rr(.7, 1.2), g: pick(['#3a9a3a', '#4aa84a']), fl: R() < .4 ? pick(['#ff7ac0', '#ffd42a', '#ff8a3a']) : null, r: 22 }));
    sc(add, 'flowers', 70, 0, W, 60, 3000, () => ({ c: pick([['#ff4a5a', '#ffd42a'], ['#ff7ac0', '#ffffff'], ['#b86aff', '#ffd42a']]), r: 20, flat: 1 }));
    sc(add, 'bigRock', 50, 0, W, 60, 3000, () => ({ s: rr(24, 60), c: pick(['#9a8a7a', '#8a7a6a']), r: 40 }));
    for (let i = 0; i < 16; i++) add('longneck', { x: rr(100, 2100), y: rr(300, 2900), c: pick(['#7ac86a', '#8ab8e8', '#c8a8e8']), spot: '#5aa84a', flip: R() < .5, r: 110, a: { t: 'walk', range: rr(60, 160), sp: rr(5, 9), step: 2 } });
    for (let i = 0; i < 10; i++) add('trex', { x: rr(100, 2100), y: rr(300, 2900), c: pick(['#ff8a4a', '#e85a5a', '#8a9a3a']), flip: R() < .5, r: 70, a: { t: 'walk', range: rr(60, 180), sp: rr(14, 24), step: 4 } });
    for (let i = 0; i < 26; i++) add('stego', { x: rr(100, 2100), y: rr(300, 2900), c: pick(['#5ab8a8', '#a8b85a', '#d8a86a']), flip: R() < .5, r: 50, a: { t: 'walk', range: rr(40, 120), sp: rr(8, 14), step: 3 } });
    for (let i = 0; i < 16; i++) add('pterry', { x: rr(0, W), y: rr(100, 2900), r: 40, a: { t: 'fly', sp: rr(40, 80) * (R() < .5 ? -1 : 1), x0: -80, x1: W + 80, amp: 30 } });
    sc(add, 'butterfly', 60, 0, W, 100, 2950, () => ({ c: pick(['#ff7ac0', '#ffd42a', '#3ac4ff', '#ff8a3a']), r: 10, a: { t: 'fly', sp: rr(10, 25) * (R() < .5 ? -1 : 1), x0: -40, x1: W + 40, amp: 20, wing: 1 } }));
    for (let i = 0; i < 6; i++) add('jeep', { x: rr(0, W), y: 2520, flip: i % 2 === 0, r: 44, a: { t: 'drift', sp: rr(50, 80), x0: -100, x1: W + 100 } });
    sc(add, 'hut', 12, 60, 2140, 2560, 2980, () => ({ r: 60, big: 1 }));
    sc(add, 'logPile', 10, 60, 2140, 2560, 2980, () => ({ r: 40, flat: 1 }));
    for (let i = 0; i < 60; i++) add('explorer', P(rr(40, 2160), rr(2560, 2980), { shirt: pick(['#c8a86a', '#a8b86a', '#e8c88a', '#7aa86a']) }));
    for (let i = 0; i < 60; i++) add('explorer', P(rr(40, 2160), rr(100, 2400), { shirt: pick(['#c8a86a', '#a8b86a', '#e8c88a']) }));
    this.water = (x, y) => false; } },

/* =============================== 6. CANDY LAND =============================== */
{ id: 'candy', name: 'ארץ הממתקים', en: 'Candy Land', e: '🍭', W: 2200, H: 3000, seed: 606, base: '#ffd8ec', per: 7, scale: .82, hearts: 5, hints: 2,
  FIND: [
    { n: 'דובדבנים', en: 'cherries', draw(x) { x.beginPath(); x.moveTo(-6, 4); x.quadraticCurveTo(-2, -10, 4, -14); x.moveTo(6, 4); x.quadraticCurveTo(4, -8, 4, -14); x.lineWidth = 2.2; x.strokeStyle = '#3a8a3a'; x.stroke(); circ(x, -6, 6, 6.5, '#ff2a4a', 2); circ(x, 6, 6, 6.5, '#ff2a4a', 2); ell(x, 8, -13, 5, 2.5, '#5ac04a', 1.4); } },
    { n: 'סוכריות עטופות', en: 'wrapped candies', draw(x) { poly(x, [-8, 0, -15, -7, -15, 7], '#ffd42a', 2); poly(x, [8, 0, 15, -7, 15, 7], '#ffd42a', 2); circ(x, 0, 0, 8.5, '#3ac4ff', 2.2); x.save(); x.beginPath(); x.arc(0, 0, 8.5, 0, TAU); x.clip(); line(x, -9, 6, 6, -9, 3, '#ffffff'); x.restore(); } },
    { n: 'עוגיות', en: 'cookies', draw(x) { circ(x, 0, 0, 11, '#d8a050', 2.2); for (const [a, b] of [[-4, -4], [4, -2], [-2, 4], [5, 5], [-6, 2]]) circ(x, a, b, 1.8, '#5a3418', 0.01); } },
    { n: 'סוכריות ג׳לי', en: 'jelly beans', draw(x) { x.beginPath(); x.moveTo(-11, 2); x.quadraticCurveTo(-12, -9, -2, -6); x.quadraticCurveTo(4, -4, 8, -8); x.quadraticCurveTo(14, -4, 10, 4); x.quadraticCurveTo(0, 12, -11, 2); F(x, '#7ae86a', 2.2); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(-4, -2, 3, 1.6, -.3, 0, TAU); x.fill(); } },
    { n: 'מקרונים', en: 'macarons', draw(x) { ell(x, 0, -5, 12, 5.5, '#b8e8ff', 2); rect(x, -11, -2, 22, 4, '#ffffff', 2, 1.6); ell(x, 0, 5, 12, 5.5, '#b8e8ff', 2); } },
    { n: 'תולעי גומי', en: 'gummy worms', draw(x) { x.lineCap = 'round'; x.beginPath(); x.moveTo(-12, 6); x.bezierCurveTo(-6, -10, 2, 12, 12, -6); x.lineWidth = 8; x.strokeStyle = INK; x.stroke(); x.lineWidth = 5; x.strokeStyle = '#ff8a2a'; x.stroke(); x.setLineDash([4, 4]); x.strokeStyle = '#ffe24a'; x.stroke(); x.setLineDash([]); } },
    { n: 'כרטיסי זהב', en: 'golden tickets', draw(x) { x.beginPath(); x.moveTo(-13, -7); x.lineTo(13, -7); x.lineTo(13, -2); x.arc(13, 0, 2, -Math.PI / 2, Math.PI / 2, true); x.lineTo(13, 7); x.lineTo(-13, 7); x.lineTo(-13, 2); x.arc(-13, 0, 2, Math.PI / 2, -Math.PI / 2, true); x.closePath(); F(x, '#ffd42a', 2.2); x.fillStyle = '#c8962a'; x.fillRect(-7, -2, 14, 1.6); x.fillRect(-7, 2, 9, 1.6); } },
  ],
  ground(x, rx, ry, rw, rh) { const W = this.W; x.fillStyle = '#c8f4dc'; for (let i = 0; i < 36; i++) { const T = rng(2100 + i), px = T() * W, py = T() * this.H; if (py < ry - 200 || py > ry + rh + 200) continue; x.beginPath(); x.ellipse(px, py, 150 + T() * 140, 70 + T() * 50, T(), 0, TAU); x.fill(); }
    const riv = () => { x.beginPath(); x.moveTo(-50, 600); x.bezierCurveTo(600, 400, 900, 1100, 1300, 1000); x.bezierCurveTo(1700, 900, 1900, 1300, 2250, 1250); x.stroke(); };
    x.lineCap = 'round'; x.strokeStyle = '#fff4e0'; x.lineWidth = 150; riv(); x.strokeStyle = INK; x.lineWidth = 106; riv(); x.strokeStyle = '#8a4a2a'; x.lineWidth = 100; riv(); x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 8; riv();
    const cols = ['#ff4a5a', '#ff9a2a', '#ffe24a', '#7ae86a', '#3ac4ff', '#b86aff']; for (let i = 0; i < 6; i++) { x.strokeStyle = cols[i]; x.lineWidth = 10; x.beginPath(); x.moveTo(0, 1600 + i * 10); x.bezierCurveTo(700, 1500 + i * 10, 1500, 1760 + i * 10, 2200, 1620 + i * 10); x.stroke(); } x.lineCap = 'butt';
    const T = rng(31); for (let i = 0; i < 2600; i++) { const px = T() * W, py = T() * this.H, c = cols[Math.floor(T() * 6)]; if (py < ry || py > ry + rh) continue; x.save(); x.translate(px, py); x.rotate(T() * 3); x.fillStyle = c; x.fillRect(-3, -1, 6, 2.4); x.restore(); } },
  build(add) { const W = this.W, cc = ['#ff7ac0', '#7ae86a', '#3ac4ff', '#ffd42a', '#ff9a2a', '#b86aff'];
    sc(add, 'lolly', 80, 0, W, 60, 3000, () => ({ s: rr(.7, 1.3), c: pick(cc), r: 40, a: { t: 'sway', amp: .02 } }));
    for (let i = 0; i < 10; i++) add('gingerHouse', { x: 110 + i * 210 + rr(-20, 20), y: 1960 + rr(-10, 10), w: rr(100, 130), r: 70, big: 1 });
    for (let i = 0; i < 10; i++) add('cupHouse', { x: 110 + i * 210 + rr(-20, 20), y: 2420 + rr(-10, 10), c: pick(['#ffb8d8', '#b8e8ff', '#fff0a8', '#c8f4b8']), f: pick(['#ffffff', '#ffd8ec', '#fff4c8']), r: 60, big: 1 });
    sc(add, 'coneTower', 10, 80, W - 80, 150, 1450, () => ({ c1: pick(cc), c2: pick(cc), c3: pick(cc), r: 60, big: 1 }));
    sc(add, 'cottonBush', 90, 0, W, 60, 3000, () => ({ c: pick(['#ffb8e8', '#b8e8ff', '#fff0b8', '#d8c8ff']), r: 22 }));
    sc(add, 'marsh', 40, 0, W, 60, 3000, () => ({ r: 24 })); sc(add, 'caneFence', 40, 0, W, 1780, 2950, () => ({ r: 40, flat: 1 }));
    for (let i = 0; i < 50; i++) add('person', P(rr(40, W - 40), rr(100, 1550)));
    for (let i = 0; i < 180; i++) add('gummy', { x: rr(30, W - 30), y: rr(80, 2980), c: pick(['#ff4a5a', '#ffd42a', '#7ae86a', '#ff9a2a', '#3ac4ff']), r: 20, a: R() < .5 ? { t: 'walk', range: rr(20, 80), sp: rr(10, 22), step: 8 } : { t: 'hop' } });
    for (let i = 0; i < 70; i++) add('person', P(rr(40, W - 40), rr(1700, 2980)));
    for (let i = 0; i < 2; i++) add('train', { x: rr(0, W), y: 1640, r: 120, big: 1, a: { t: 'drift', sp: 60, x0: -200, x1: W + 500 } });
    for (let i = 0; i < 8; i++) add('boat', { x: rr(0, W), y: rr(560, 1250), col: pick(['#ff7ac0', '#ffd42a', '#7ae86a']), sail: pick(['#ffffff', '#ffd8ec']), flip: R() < .5, r: 40, a: { t: 'float', amp: 3, dx: 30, sp: 1.4 } });
    sc(add, 'balloonCart', 6, 80, W - 80, 1700, 2900, () => ({ r: 30, a: { t: 'sway', amp: .05 } }));
    this.water = () => false; } },

/* =============================== 7. THE KINGDOM =============================== */
{ id: 'kingdom', name: 'הממלכה', en: 'The Kingdom', e: '🏰', W: 2200, H: 3000, seed: 707, base: '#8ac85a', per: 6, scale: .8, hearts: 5, hints: 2,
  FIND: [
    { n: 'כתרים', en: 'crowns', draw(x) { poly(x, [-12, 7, 12, 7, 13, -8, 6, -1, 0, -11, -6, -1, -13, -8], '#ffd42a', 2.2); circ(x, 0, 2, 2.4, '#ff4a5a', 1.2); } },
    { n: 'מגינים', en: 'shields', draw(x) { x.beginPath(); x.moveTo(-10, -11); x.lineTo(10, -11); x.lineTo(10, 0); x.quadraticCurveTo(8, 9, 0, 13); x.quadraticCurveTo(-8, 9, -10, 0); x.closePath(); F(x, '#3a6ad8', 2.2); line(x, 0, -11, 0, 12, 2.6, '#ffd42a'); line(x, -10, -2, 10, -2, 2.6, '#ffd42a'); } },
    { n: 'שיקויים', en: 'potions', draw(x) { circ(x, 0, 4, 9, '#b86aff', 2.2); rect(x, -3.5, -10, 7, 8, '#e8e0f8', 1, 1.8); rect(x, -4.5, -13, 9, 4, '#a8643a', 1, 1.6); circ(x, -3, 2, 2, 'rgba(255,255,255,.7)', .01); } },
    { n: 'פרסות', en: 'horseshoes', draw(x) { x.beginPath(); x.arc(0, 0, 11, Math.PI * .05, Math.PI * .95, true); x.lineWidth = 8; x.strokeStyle = INK; x.stroke(); x.lineWidth = 5; x.strokeStyle = '#b8c0d0'; x.stroke(); } },
    { n: 'נוצות', en: 'feathers', draw(x) { x.save(); x.rotate(.6); x.beginPath(); x.moveTo(0, 14); x.quadraticCurveTo(-10, 0, 0, -14); x.quadraticCurveTo(10, 0, 0, 14); F(x, '#ff5a6a', 2); line(x, 0, 16, 0, -12, 1.6); x.restore(); } },
    { n: 'גביעים', en: 'goblets', draw(x) { x.beginPath(); x.moveTo(-9, -12); x.lineTo(9, -12); x.quadraticCurveTo(9, 0, 0, 2); x.quadraticCurveTo(-9, 0, -9, -12); F(x, '#ffcc2a', 2.2); rect(x, -1.6, 2, 3.2, 7, '#ffcc2a', 0, 1.6); ell(x, 0, 11, 7, 2.4, '#ffcc2a', 1.8); } },
    { n: 'תפוחים', en: 'apples', draw(x) { circ(x, -3, 2, 8, '#ff3a3a', 2); circ(x, 3, 2, 8, '#ff3a3a', 2); line(x, 0, -6, 1, -12, 2, '#5a3418'); ell(x, 5, -10, 4, 2, '#5ac04a', 1.4); } },
    { n: 'פעמונים', en: 'bells', draw(x) { x.beginPath(); x.moveTo(-10, 6); x.quadraticCurveTo(-9, -12, 0, -12); x.quadraticCurveTo(9, -12, 10, 6); x.closePath(); F(x, '#ffcc2a', 2.2); circ(x, 0, 8, 3, '#c8962a', 1.6); circ(x, 0, -14, 2.4, '#ffcc2a', 1.4); } },
  ],
  ground(x, rx, ry, rw, rh) { const W = this.W; x.fillStyle = '#7ab84a'; for (let i = 0; i < 36; i++) { const T = rng(3100 + i), px = T() * W, py = T() * this.H; if (py < ry - 200 || py > ry + rh + 200) continue; x.beginPath(); x.ellipse(px, py, 150 + T() * 140, 70 + T() * 50, T(), 0, TAU); x.fill(); }
    x.beginPath(); x.roundRect(760, 200, 680, 680, 120); F(x, '#4ab8e8', 4); x.beginPath(); x.roundRect(830, 270, 540, 540, 90); F(x, '#9ad86a', 3); x.fillStyle = '#c8b48a'; x.fillRect(1060, 790, 80, 100); line(x, 1060, 790, 1060, 890, 3); line(x, 1140, 790, 1140, 890, 3);
    x.strokeStyle = '#d8c08a'; x.lineWidth = 50; x.lineCap = 'round'; x.beginPath(); x.moveTo(1100, 890); x.lineTo(1100, 2900); x.stroke(); x.beginPath(); x.moveTo(0, 1660); x.bezierCurveTo(700, 1600, 1500, 1720, 2200, 1650); x.stroke(); x.lineCap = 'butt';
    x.beginPath(); x.roundRect(150, 1080, 700, 420, 40); F(x, '#e8d8a8', 3); x.beginPath(); x.ellipse(500, 1290, 300, 140, 0, 0, TAU); x.lineWidth = 4; x.strokeStyle = '#ffffff'; x.stroke();
    x.beginPath(); x.roundRect(1350, 1080, 700, 420, 40); F(x, '#c8c0b0', 3); for (let i = 0; i < 24; i++) for (let j = 0; j < 14; j++) { x.strokeStyle = 'rgba(42,35,64,.15)'; x.lineWidth = 1.5; x.strokeRect(1360 + i * 28, 1090 + j * 28, 28, 28); }
    const fc = ['#e8c84a', '#9ad85a', '#c8a050', '#b8e06a']; for (let i = 0; i < 8; i++) { const fx0 = (i % 4) * 550, fy0 = 2600 + Math.floor(i / 4) * 200; if (fy0 > ry + rh + 20 || fy0 + 190 < ry - 20) continue; x.fillStyle = fc[i % 4]; x.fillRect(fx0 + 10, fy0, 530, 190); for (let k = 0; k < 9; k++) line(x, fx0 + 10, fy0 + 10 + k * 21, fx0 + 540, fy0 + 10 + k * 21, 2, 'rgba(42,35,64,.2)'); x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(fx0 + 10, fy0, 530, 190); }
    tufts(x, ry, rh, W, 71, 1500, (tx, ty) => !(tx > 760 && tx < 1440 && ty > 200 && ty < 880) && !(ty > 2600), 'rgba(40,110,30,.45)'); },
  build(add) { const W = this.W;
    add('castle', { x: 1100, y: 760, r: 220, big: 1 }); for (const bx of [900, 1300]) add('banner', { x: bx, y: 840, c: '#ff4a5a', r: 20 });
    for (let i = 0; i < 10; i++) add('tent', { x: 200 + (i % 5) * 150, y: i < 5 ? 1130 : 1490, c: pick(['#ff4a5a', '#3a6ad8', '#7ae86a', '#b86aff', '#ffcc2a']), f: pick(['#ffd42a', '#ffffff']), r: 50, big: 1 });
    for (let i = 0; i < 8; i++) add('horse', { x: rr(250, 750), y: rr(1230, 1350), c: pick(['#a8743a', '#ffffff', '#3a2a22', '#c8a86a']), rider: mkPerson(0, 0), r: 40, a: { t: 'walk', range: rr(80, 200), sp: rr(30, 60), step: 6 } });
    for (let i = 0; i < 12; i++) add('stall', { x: 1420 + (i % 6) * 110, y: i < 6 ? 1180 : 1420, c: pick(['#ff4a5a', '#3a9aff', '#b86aff']), goods: [pick(['#ff7ac0', '#ffd42a']), pick(['#7ae86a', '#ff8a3a'])], r: 44 });
    sc(add, 'well', 3, 1400, 2000, 1250, 1350, () => ({ r: 34 }));
    for (let row = 0; row < 2; row++) for (let i = 0; i < 11; i++) add('timberHouse', { x: 100 + i * 200 + rr(-15, 15), y: 2000 + row * 350, w: rr(90, 120), roof: pick(['#c8643a', '#8a4a2a', '#5a6ad8']), r: 60, big: 1 });
    for (let i = 0; i < 4; i++) add('windmill', { x: 250 + i * 560, y: 2580, r: 60, big: 1, live: 'windmill', ph: R() * 6 });
    sc(add, 'sheep', 46, 20, W - 20, 2620, 2990, () => ({ flip: R() < .5, r: 18, a: { t: 'walk', range: rr(20, 60), sp: rr(6, 12), step: 5 } }));
    sc(add, 'hay', 24, 20, W - 20, 2620, 2990, () => ({ r: 20 }));
    for (let i = 0; i < 6; i++) add('wagon', { x: rr(0, W), y: 1660, flip: i % 2 === 0, r: 60, a: { t: 'drift', sp: rr(30, 45), x0: -150, x1: W + 150 } });
    for (let i = 0; i < 70; i++) add('knight', P(rr(40, W - 40), rr(900, 2950), { plume: pick(['#ff4a5a', '#3a9aff', '#ffcc2a', '#7ae86a']), shield: pick(['#3a6ad8', '#ff4a5a', '#7ae86a', '#ffcc2a']) }));
    for (let i = 0; i < 120; i++) add('person', P(rr(40, W - 40), rr(900, 2950)));
    sc(add, 'banner', 30, 40, W - 40, 900, 2500, () => ({ c: pick(['#3a6ad8', '#ff4a5a', '#7ae86a', '#b86aff']), r: 20 }));
    sc(add, 'tree', 50, 0, W, 60, 3000, () => ({ s: rr(.9, 1.3), g: pick(['#4ab04a', '#3aa04a', '#5ac05a']), fruit: R() < .4 ? '#ff3a3a' : null, r: 50, a: { t: 'sway', amp: .012 } }));
    sc(add, 'bush', 60, 0, W, 60, 3000, () => ({ s: rr(.6, 1), fl: R() < .4 ? pick(['#ff7ac0', '#ffd42a']) : null, r: 22 }));
    sc(add, 'flowers', 50, 0, W, 60, 2580, () => ({ c: pick([['#ff4a5a', '#ffd42a'], ['#ff7ac0', '#ffffff'], ['#b86aff', '#ffd42a']]), r: 20, flat: 1 }));
    for (let i = 0; i < 3; i++) add('dragon', { x: rr(0, W), y: rr(150, 2400), c: pick(['#5ac86a', '#b86aff', '#ff7a5a']), r: 60, a: { t: 'fly', sp: rr(50, 80) * (R() < .5 ? -1 : 1), x0: -150, x1: W + 150, amp: 30 } });
    sc(add, 'duck', 10, 780, 1420, 220, 860, () => ({ flip: R() < .5, r: 14, a: { t: 'circle', rad: rr(14, 30), sp: rr(.3, .6) } }));
    this.water = () => false; } },

/* =============================== 8. SAFARI =============================== */
{ id: 'safari', name: 'ספארי פראי', en: 'Wild Safari', e: '🦒', W: 2400, H: 3000, seed: 808, base: '#e0c86a', per: 7, scale: .76, hearts: 4, hints: 2,
  FIND: [
    { n: 'משקפות', en: 'binoculars', draw(x) { rect(x, -11, -6, 9, 15, '#2a2a3a', 3, 2); rect(x, 2, -6, 9, 15, '#2a2a3a', 3, 2); rect(x, -3, -2, 6, 6, '#5a5a6a', 1, 1.6); circ(x, -6.5, 9, 4, '#9ad8ff', 1.6); circ(x, 6.5, 9, 4, '#9ad8ff', 1.6); } },
    { n: 'מצלמות', en: 'cameras', draw(x) { rect(x, -12, -7, 24, 16, '#5a5a6a', 3, 2.2); rect(x, -6, -11, 8, 5, '#5a5a6a', 1, 1.6); circ(x, 1, 1, 6, '#2a2a3a', 2); circ(x, 1, 1, 3, '#5ab8ff', 1); rect(x, 7, -5, 3, 2, '#ff4a5a', 0, .01); } },
    { n: 'מימיות', en: 'water bottles', draw(x) { ell(x, 0, 2, 9, 11, '#3a8a5a', 2.2); rect(x, -3, -13, 6, 6, '#c8c8d0', 1, 1.6); x.strokeStyle = '#a8743a'; x.lineWidth = 2; x.beginPath(); x.moveTo(-9, -2); x.quadraticCurveTo(0, -18, 9, -2); x.stroke(); } },
    { n: 'כובעי ספארי', en: 'safari hats', draw(x) { ell(x, 0, 4, 15, 5, '#e8d4a0', 2); x.beginPath(); x.moveTo(-8, 4); x.quadraticCurveTo(-8, -10, 0, -10); x.quadraticCurveTo(8, -10, 8, 4); x.closePath(); F(x, '#e8d4a0', 2); rect(x, -8, -1, 16, 3, '#8a5a32', 1, 1.2); } },
    { n: 'משקפי שמש', en: 'sunglasses', draw(x) { ell(x, -6, 0, 6, 5, '#2a2a3a', 2); ell(x, 6, 0, 6, 5, '#2a2a3a', 2); line(x, -1, -1, 1, -1, 2); line(x, -12, -2, -15, -5, 2); line(x, 12, -2, 15, -5, 2); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(-9, -3, 3, 1.4); x.fillRect(3, -3, 3, 1.4); } },
    { n: 'בוטנים', en: 'peanuts', draw(x) { x.save(); x.rotate(.5); ell(x, 0, -5, 6, 7, '#e0b46a', 2); ell(x, 0, 5, 6, 7, '#e0b46a', 2); ell(x, 0, 0, 5, 3, '#e0b46a', .01); for (let i = -1; i <= 1; i++) line(x, -3, i * 4, 3, i * 4, 1, 'rgba(120,80,30,.6)'); x.restore(); } },
    { n: 'נעצי מפה', en: 'map pins', draw(x) { x.beginPath(); x.moveTo(0, 13); x.quadraticCurveTo(-11, 0, -9, -6); x.arc(0, -6, 9, Math.PI, 0); x.quadraticCurveTo(11, 0, 0, 13); F(x, '#ff3a4a', 2.2); circ(x, 0, -6, 3.5, '#ffffff', 1.4); } },
  ],
  ground(x, rx, ry, rw, rh) { const W = this.W; for (let i = 0; i < 50; i++) { const T = rng(4100 + i), px = T() * W, py = T() * this.H; if (py < ry - 200 || py > ry + rh + 200) continue; x.fillStyle = T() < .5 ? '#c8b85a' : '#b8c45a'; x.beginPath(); x.ellipse(px, py, 150 + T() * 160, 70 + T() * 60, T(), 0, TAU); x.fill(); }
    for (const [cx, cy, a, b] of [[700, 900, 260, 120], [1750, 1900, 300, 140], [600, 2500, 220, 100]]) { if (cy + b + 40 < ry || cy - b - 40 > ry + rh) continue; x.beginPath(); x.ellipse(cx, cy, a + 30, b + 22, 0, 0, TAU); x.fillStyle = '#b8945a'; x.fill(); x.beginPath(); x.ellipse(cx, cy, a, b, 0, 0, TAU); F(x, '#5ab8e0', 4); }
    x.strokeStyle = '#c8a050'; x.lineWidth = 44; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 1500); x.bezierCurveTo(800, 1380, 1600, 1640, 2400, 1480); x.stroke(); x.beginPath(); x.moveTo(0, 2780); x.bezierCurveTo(800, 2700, 1600, 2880, 2400, 2760); x.stroke(); x.lineCap = 'butt';
    tufts(x, ry, rh, W, 61, 2400, () => true, 'rgba(140,110,30,.55)'); },
  build(add) { const W = this.W; this.water = (px, py) => inEll(px, py, 700, 900, 290, 140) || inEll(px, py, 1750, 1900, 330, 160) || inEll(px, py, 600, 2500, 250, 120);
    sc(add, 'acacia', 70, 0, W, 60, 3000, () => ({ s: rr(.8, 1.4), r: 60, a: { t: 'sway', amp: .008 } }));
    sc(add, 'bush', 70, 0, W, 60, 3000, () => ({ s: rr(.6, 1.1), g: pick(['#7aa83a', '#8ab84a']), r: 22 }));
    sc(add, 'bigRock', 40, 0, W, 60, 3000, () => ({ s: rr(24, 70), c: pick(['#b8987a', '#a8886a']), r: 40 }));
    for (let i = 0; i < 22; i++) add('giraffe', { x: rr(60, W - 60), y: rr(150, 2950), flip: R() < .5, r: 60, a: { t: 'walk', range: rr(60, 160), sp: rr(8, 14), step: 3 } });
    for (let i = 0; i < 16; i++) add('elephant', { x: rr(60, W - 60), y: rr(150, 2950), flip: R() < .5, r: 50, a: { t: 'walk', range: rr(60, 140), sp: rr(6, 10), step: 2 } });
    for (let h = 0; h < 8; h++) { const hx = rr(100, W - 100), hy = rr(200, 2900), sp = rr(10, 18); for (let i = 0; i < 6; i++) add('zebra', { x: hx + rr(-80, 80), y: hy + rr(-40, 40), flip: R() < .5, r: 30, a: { t: 'walk', range: rr(60, 120), sp, step: 6 } }); }
    for (let i = 0; i < 16; i++) add('lion', { x: rr(60, W - 60), y: rr(150, 2950), lie: R() < .6, flip: R() < .5, r: 30, a: { t: 'idle' } });
    for (const [cx, cy, n] of [[700, 900, 4], [1750, 1900, 5], [600, 2500, 3]]) { for (let i = 0; i < n; i++) add('hippo', { x: cx + rr(-150, 150), y: cy + rr(-50, 50), r: 26, a: { t: 'float', amp: 3, dx: 20, sp: .8 } }); for (let i = 0; i < 10; i++) { const a = rr(0, TAU); add('flamingo', { x: cx + Math.cos(a) * rr(220, 300), y: cy + Math.sin(a) * rr(100, 140), r: 22, a: { t: 'idle' } }); } }
    sc(add, 'bird', 40, 0, W, 100, 2950, () => ({ r: 12, a: { t: 'fly', sp: rr(40, 90) * (R() < .5 ? -1 : 1), x0: -60, x1: W + 60, amp: 14 } }));
    for (let i = 0; i < 8; i++) add('jeep', { x: rr(0, W), y: i < 4 ? 1500 : 2770, flip: i % 2 === 0, r: 44, a: { t: 'drift', sp: rr(45, 70), x0: -100, x1: W + 100 } });
    for (let c = 0; c < 4; c++) { const cx = 300 + c * 600, cy = rr(2000, 2300); for (let i = 0; i < 4; i++) add('campTent', { x: cx + rr(-120, 120), y: cy + rr(-60, 60), c: pick(['#c8a86a', '#a8b86a', '#e8c88a']), r: 40 }); add('campfire', { x: cx, y: cy + 80, r: 20, live: 'fire', ph: R() }); }
    for (let i = 0; i < 90; i++) add('explorer', P(rr(40, W - 40), rr(150, 2950), { shirt: pick(['#c8a86a', '#a8b86a', '#e8c88a', '#7aa86a', '#ffffff']) }));
  } },
];
