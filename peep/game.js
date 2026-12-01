/* Peep Seek – engine: living worlds, tiled renderer, pan & zoom, finding, tray, progression. */
'use strict';
const $ = id => document.getElementById(id);
const LANG = window.OA_LANG || 'he', HE = LANG === 'he';
const T = (he, en) => HE ? he : (window.OA_TR ? window.OA_TR(en) : en);
const TF = (he, en, ...a) => T(he, en).replace(/\{(\d)\}/g, (_, d) => a[+d]);
const WN = w => T(w.name, w.en), FN = f => T(f.n, f.en || f.n);
const DRAW = { person, tree, palm, bush, house, car, boat, umbrella, towel, lamp, bench, flowers, duck, stall, balloonCart, rock, sandcastle, swing, slide, fountain, table, lounger, ring, picnic, hedge, lighthouse, ferris, carousel, train, pool, waterslide, swimmer, bridge, veggies, mailbox, cat, dog, ball, bike, kite, goal,
  pine, cabin, snowman, igloo, penguin, skier, sled, reindeer, cocoa, liftTower, liftChair, skater, bigRock, fish, coral, fanCoral, seaweed, turtle, octopus, jelly, sub, diver, wreck, chest, whale, crab, anemone, clam,
  crater, dome, hab, rocket, lolly, gingerHouse, cupHouse, gummy, coneTower, caneFence, cottonBush, marsh, castle, tent, knight, horse, windmill, dragon, well, timberHouse, wagon, sheep, banner, hay, acacia, giraffe, elephant, zebra, lion, hippo, flamingo, bird, campTent, campfire, astro, alien, rover, dish, ufo, solar, moonRock, spaceFlag, longneck, trex, stego, volcano, fern, jeep, explorer, hut, logPile, pterry, butterfly };
const VECTOR_LIVE = new Set(['pterry', 'butterfly', 'dragon', 'bird']);
let SAVE = { stars: {}, prog: {}, gold: {}, bank: 0, day: {} }; try { SAVE = Object.assign(SAVE, JSON.parse(localStorage.getItem('peepseek2') || '{}')); } catch (e) { }
for (const k of ['stars', 'prog', 'gold', 'day']) if (!SAVE[k] || typeof SAVE[k] !== 'object') SAVE[k] = {};
const saveGame = () => { try { localStorage.setItem('peepseek2', JSON.stringify(SAVE)); } catch (e) { } };

/* ---------- world state ---------- */
let WD = null, W = 2000, H = 3000, OBJ = [], SOBJ = [], DYN = [], ITEMS = [], FIND = [], PER = 5;
let got = [], hearts = 10, hints = 3, hintIt = null, foundN = 0, done = true, wi = 0, GOLD = null, combo = 0, lastFind = 0, idleT = 0, hintClock = 0, mileDone = 0;
function bb(o) { const k = o.k, r = k === 'ferris' ? o.r + 40 : k === 'pool' ? Math.max(o.w, o.h) : k === 'train' ? 420 : k === 'carousel' ? 180 : k === 'lighthouse' ? 290 : k === 'waterslide' ? 200 : k === 'wreck' ? 160 : k === 'whale' ? 130 : k === 'volcano' ? 260 : k === 'castle' ? 260 : k === 'giraffe' ? 70 : k === 'dragon' ? 80 : k === 'longneck' ? 120 : k === 'dome' ? (o.w || 90) + 20 : (o.r || 30) * 1.6 + 40;
  const up = k === 'castle' ? 480 : k === 'giraffe' ? 150 : k === 'volcano' ? 520 : k === 'rocket' || o.live === 'rocketLaunch' ? 200 : k === 'longneck' ? 200 : k === 'wreck' ? 200 : r * 1.6; return [o.x - r, o.y - up, o.x + r, o.y + r * .6]; }
function loadWorld(i, resume) { wi = i; WD = WORLDS[i]; W = WD.W; H = WD.H; R = rng(WD.seed); OBJ = []; const add = (k, o) => { o.k = k; OBJ.push(o); return o; }; WD.build(add);
  // people & scenery never stand in water
  const keepOut = new Set(['person', 'tree', 'bush', 'flowers', 'cat', 'dog', 'bench', 'picnic', 'bike', 'mailbox', 'lamp', 'umbrella', 'towel', 'palm', 'table']);
  OBJ = OBJ.filter(o => !(keepOut.has(o.k) && WD.water(o.x, o.y)));
  FIND = WD.FIND; PER = WD.per; ITEMS = []; const spots = [];
  const blockers = OBJ.filter(o => !o.flat && !o.a && !o.live && (o.r || 0) >= 20);
  for (let z = 0; z < FIND.length; z++) for (let n = 0; n < PER; n++) { let p, tries = 0;
    do { p = { x: rr(40, W - 40), y: rr(160, H - 30) }; tries++; } while (tries < 160 && (spots.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 110) || blockers.some(o => { const b = bb(o); return p.x > b[0] + 6 && p.x < b[2] - 6 && p.y > b[1] && p.y < o.y + 8; }) || OBJ.some(o => o.big && o.flat !== 1 && Math.hypot(o.x - p.x, o.y - (o.r || 0) * .5 - p.y) < (o.r || 0) * .6)));
    spots.push(p); const it = { k: 'item', t: z, x: p.x, y: p.y, rot: rr(-.6, .6), s: WD.scale * rr(.9, 1.1), found: false, r: 14 }; ITEMS.push(it); OBJ.push(it); }
  { let p, tries = 0; do { p = { x: rr(60, W - 60), y: rr(200, H - 60) }; tries++; } while (tries < 200 && spots.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 140)); GOLD = { k: 'item', t: -1, x: p.x, y: p.y, rot: rr(-.4, .4), s: WD.scale * .85, found: !!SAVE.gold[WD.id], r: 14 }; OBJ.push(GOLD); }
  OBJ.forEach(o => o.bb = bb(o)); OBJ.sort((a, b) => a.y - b.y);
  DYN = OBJ.filter(o => o.k !== 'item' && !o.flat); SOBJ = OBJ.filter(o => o.k === 'item' || o.flat);
  const RM = rng(WD.seed + 7); DYN.forEach((o, i) => { o.id = i; o.x0 = o.x; o.y0 = o.y; o.ph = o.ph ?? RM() * TAU; o.dir = o.flip ? -1 : 1; o.flip = false; o.face = 1; o.bob = 0; o.rot = 0; });
  got = FIND.map(() => 0); hearts = WD.hearts; hints = WD.hints; hintIt = null; foundN = 0; done = false; combo = 0; lastFind = 0; idleT = 0; hintClock = 0; mileDone = 0; cache.clear(); spr.clear();
  const pr = resume && SAVE.prog[WD.id]; if (pr) { (pr.f || []).forEach(k => { const it = ITEMS[k]; if (it && !it.found) { it.found = true; foundN++; got[it.t]++; } }); hearts = Math.max(1, pr.h ?? hearts); hints = pr.n ?? hints; hintClock = pr.c || 0; mileDone = Math.floor(foundN / ITEMS.length * 4); }
  buildTray(); layout(); cam.s = Math.max(minS, VW / 1000 * 1.45); cam.x = W / 2; cam.y = 600; clampCam(); hud(); }

/* ---------- motion ---------- */
function wrap(v, a, b) { const L = b - a; return a + ((v - a) % L + L) % L; }
function moveLive(t) { for (const o of DYN) { const a = o.a; if (!a) continue; const ph = o.ph;
  switch (a.t) {
    case 'walk': { const u = (t * a.sp / a.range + ph) % 2, f = u < 1 ? u : 2 - u; o.x = o.x0 + (f - .5) * a.range * 2 * o.dir; o.face = a.noflip ? 1 : (u < 1 ? 1 : -1) * o.dir; o.bob = a.step === 0 ? 0 : -Math.abs(Math.sin(t * (a.step || 9) + ph)) * (a.low ? 1.2 : 2.2); break; }
    case 'hop': o.bob = -Math.max(0, Math.sin(t * 6 + ph)) * 7; o.face = o.dir; break;
    case 'idle': o.bob = Math.sin(t * 2 + ph) * .8; o.face = o.dir; break;
    case 'look': o.face = Math.sin(t * .3 + ph) > 0 ? 1 : -1; break;
    case 'drift': o.x = wrap(o.x0 + t * a.sp * o.dir, a.x0, a.x1); o.face = a.sp * o.dir < 0 ? -1 : 1; o.bob = a.ba ? Math.sin(t * 1.6 + ph) * a.ba : Math.sin(t * 20 + ph) * .4; o.rot = a.rk ? Math.sin(t * 1.3 + ph) * a.rk : 0; break;
    case 'float': o.x = o.x0 + Math.sin(t * .5 + ph) * (a.dx || 0); o.bob = Math.sin(t * (a.sp || 2.4) + ph) * (a.amp || 2); break;
    case 'circle': { const q = t * a.sp + ph; o.x = o.x0 + Math.cos(q) * a.rad; o.y = o.y0 + Math.sin(q) * a.rad * .45; o.face = Math.sin(q) > 0 ? -1 : 1; o.bob = a.bobA ? Math.sin(t * 2 + ph) * a.bobA : Math.sin(t * 3 + ph); break; }
    case 'orbit': { const q = t * a.sp + ph; o.x = a.cx + Math.cos(q) * a.rx; o.y = a.cy + Math.sin(q) * a.ry; o.face = (Math.sin(q) * a.sp) > 0 ? -1 : 1; o.bob = 0; break; }
    case 'path': { const u = (t * a.sp + (a.ph || 0)) % 1; o.x = a.ax + (a.bx - a.ax) * u + (a.wig ? Math.sin(u * 18 + ph) * a.wig : 0); o.y = a.ay + (a.by - a.ay) * u; o.face = 1; o.bob = 0; break; }
    case 'sway': o.rot = Math.sin(t * (a.slow ? .5 : 1.2) + ph) * a.amp; o.bob = a.bob ? Math.sin(t * .9 + ph) * a.bob : 0; break;
    case 'bounce': o.bob = -Math.abs(Math.sin(t * 3.2 + ph)) * a.h; break;
    case 'fly': o.x = wrap(o.x0 + t * a.sp, a.x0, a.x1); o.bob = Math.sin(t * 1.5 + ph) * a.amp; o.face = a.sp < 0 ? -1 : 1; o.wing = t * (a.wing ? 16 : 6) + ph; break; } } }

/* ---------- rendering ---------- */
const cv = $('cv'), cx = cv.getContext('2d'), fx = $('fx'), fxx = fx.getContext('2d');
const TP = 256, cache = new Map(), spr = new Map(); let dpr = 1, VW = 0, VH = 0, TRAY = 0, dprCap = 2.5, slowAcc = 0, slowN = 0;
const cam = { x: 1000, y: 600, s: 1 }; let minS = .2, maxS = 3;
function goldChick(x) { ell(x, 0, 2, 11, 9, '#ffcf2a', 2.2); circ(x, 6, -7, 7, '#ffcf2a', 2.2); poly(x, [12, -8, 17, -6, 12, -4], '#ff8a2a', 1.4); x.fillStyle = INK; x.beginPath(); x.arc(8, -8, 1.3, 0, TAU); x.fill(); poly(x, [0, -14, 3, -20, 6, -14, 9, -19, 11, -13], '#ffe680', 1.4); x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(-4, -1, 2.2, 0, TAU); x.fill(); }
const itemDraw = t => t < 0 ? goldChick : FIND[t].draw;
function drawItem(x, it) { x.save(); x.translate(it.x, it.y); x.rotate(it.rot); x.scale(it.s, it.s); itemDraw(it.t)(x); x.restore(); }
function tile(k, tx, ty) { const key = k + ':' + tx + ':' + ty; let c = cache.get(key); if (c) { cache.delete(key); cache.set(key, c); return c; }
  const ls = Math.pow(2, k), ws = TP / ls; c = document.createElement('canvas'); c.width = c.height = TP; const x = c.getContext('2d'); x.scale(ls, ls); x.translate(-tx * ws, -ty * ws); x.lineJoin = 'round'; x.lineCap = 'round';
  const rx = tx * ws, ry = ty * ws; x.fillStyle = WD.base; x.fillRect(rx, ry, ws, ws); x.save(); x.beginPath(); x.rect(rx, ry, ws, ws); x.clip(); WD.ground(x, rx, ry, ws, ws); x.restore();
  for (const o of SOBJ) { const b = o.bb; if (b[2] < rx || b[0] > rx + ws || b[3] < ry || b[1] > ry + ws) continue; if (o.k === 'item') { if (!o.found) drawItem(x, o); } else DRAW[o.k](x, o); }
  cache.set(key, c); if (cache.size > 420) cache.delete(cache.keys().next().value); return c; }
function dropItemTiles(it) { for (const key of [...cache.keys()]) { const [k, tx, ty] = key.split(':').map(Number); const ws = TP / Math.pow(2, k); if (it.x + 40 > tx * ws && it.x - 40 < (tx + 1) * ws && it.y + 40 > ty * ws && it.y - 40 < (ty + 1) * ws) cache.delete(key); } }
function sprite(o, k) { const key = o.id + ':' + k; let c = spr.get(key); if (c) return c; const b = o.bb, w0 = b[2] - b[0], h0 = b[3] - b[1], ls = Math.min(Math.pow(2, k), 6, 2048 / w0, 2048 / h0);
  c = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(w0 * ls)); c.height = Math.max(2, Math.ceil(h0 * ls)); const x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; x.scale(ls, ls); x.translate(o.x0 - b[0], o.y0 - b[1]);
  DRAW[o.k](x, Object.assign({}, o, { x: 0, y: 0, flip: false })); c.ox = b[0] - o.x0; c.oy = b[1] - o.y0; c.w0 = w0; c.h0 = h0; spr.set(key, c); if (spr.size > 1600) spr.delete(spr.keys().next().value); return c; }
function beamLive(x, o, t) { x.save(); x.translate(o.x, o.y - 234); x.globalAlpha = .28 + Math.sin(t * 1.2) * .08; x.fillStyle = '#fff6a8'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 260, t * 1.2 - .14, t * 1.2 + .14); x.closePath(); x.fill(); x.globalAlpha = 1; x.restore(); }
function fountainWaterLive(x, o, t) { x.save(); x.translate(o.x, o.y); x.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) { const u = (t * .9 + i / 14) % 1, d = i % 2 ? 1 : -1; x.globalAlpha = 1 - u * .6; x.beginPath(); x.arc(d * 46 * u, -56 - Math.sin(u * Math.PI) * 30 + u * 46, 3, 0, TAU); x.fill(); } x.globalAlpha = 1; x.restore(); }
function drawLive(c, t, k, x0, y0, x1, y1) {
  const list = DYN.filter(o => { const dx = o.x - o.x0, dy = o.y - o.y0; return o.bb[2] + dx > x0 && o.bb[0] + dx < x1 && o.bb[3] + dy > y0 - 40 && o.bb[1] + dy < y1 + 2000 * (o.live === 'rocketLaunch'); }).sort((a, b) => a.y - b.y);
  for (const o of list) {
    if (o.live) { if (o.live === 'beam') { c.save(); c.translate(0, 0); DRAW.lighthouse(c, o); c.restore(); beamLive(c, o, t); } else if (o.live === 'fountainWater') { DRAW.fountain(c, o); fountainWaterLive(c, o, t); } else LIVEFN[o.live](c, o, t); continue; }
    if (VECTOR_LIVE.has(o.k)) { DRAW[o.k](c, Object.assign({}, o, { y: o.y + o.bob, flip: o.face < 0 })); continue; }
    const sp = sprite(o, k); const rj = o.react ? Math.max(0, 1 - (t - o.react) / .7) : 0; c.save(); c.translate(o.x, o.y + (o.bob || 0) - Math.sin(rj * Math.PI) * 14); if (o.rot) c.rotate(o.rot); if (o.face < 0) c.scale(-1, 1); c.drawImage(sp, sp.ox, sp.oy, sp.w0, sp.h0); c.restore(); } }
function layout() { dpr = Math.min(devicePixelRatio || 1, dprCap); VW = innerWidth; VH = innerHeight; cv.width = fx.width = Math.round(VW * dpr); cv.height = fx.height = Math.round(VH * dpr);
  TRAY = $('tray').getBoundingClientRect().height; minS = Math.max(VW / W, (VH - TRAY) / H); maxS = VW / 1000 * 5; cam.s = clamp(cam.s, minS, maxS); clampCam(); }
function clampCam() { const hw = VW / 2 / cam.s, vis = (VH - TRAY) / cam.s; cam.x = W < hw * 2 ? W / 2 : clamp(cam.x, hw, W - hw); cam.y = H < vis ? H / 2 : clamp(cam.y, vis / 2, H - vis / 2); }
const s2w = (sx, sy) => [cam.x + (sx - VW / 2) / cam.s, cam.y + (sy - (VH - TRAY) / 2) / cam.s];
function render() { cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = WD ? WD.base : '#9ade6a'; cx.fillRect(0, 0, cv.width, cv.height); if (!WD) return;
  const ps = cam.s * dpr, k = clamp(Math.ceil(Math.log2(ps)), -3, 3), ws = TP / Math.pow(2, k); const [x0, y0] = s2w(0, 0), [x1, y1] = s2w(VW, VH);
  cx.setTransform(ps, 0, 0, ps, (VW / 2 - cam.x * cam.s) * dpr, ((VH - TRAY) / 2 - cam.y * cam.s) * dpr); cx.imageSmoothingEnabled = true; cx.lineJoin = 'round'; cx.lineCap = 'round';
  for (let ty = Math.floor(Math.max(0, y0) / ws); ty * ws < Math.min(H, y1); ty++) for (let tx = Math.floor(Math.max(0, x0) / ws); tx * ws < Math.min(W, x1); tx++) cx.drawImage(tile(k, tx, ty), tx * ws, ty * ws, ws + .5 / ps, ws + .5 / ps);
  const t = performance.now() / 1000; moveLive(t); drawLive(cx, t, clamp(k, -2, 3), x0, y0, x1, y1);
  if (hintIt && !hintIt.found) { cx.lineWidth = 5 / cam.s; cx.strokeStyle = '#ff3a6a'; cx.beginPath(); cx.arc(hintIt.x, hintIt.y, 26 + Math.sin(t * 6) * 6, 0, TAU); cx.stroke(); }
  for (const m of marks) { cx.globalAlpha = Math.max(0, 1 - m.t); const d = 12 / cam.s * (1 + m.t); line(cx, m.x - d, m.y - d, m.x + d, m.y + d, 5 / cam.s, '#ff4a5a'); line(cx, m.x + d, m.y - d, m.x - d, m.y + d, 5 / cam.s, '#ff4a5a'); cx.globalAlpha = 1; }
  for (const g of goodRings) { cx.globalAlpha = Math.max(0, 1 - g.t * 1.4); cx.lineWidth = 5 / cam.s; cx.strokeStyle = '#3ac46a'; cx.beginPath(); cx.arc(g.x, g.y, 18 + g.t * 40, 0, TAU); cx.stroke(); cx.globalAlpha = 1; } }

/* ---------- tray & HUD ---------- */
function iconCanvas(t, px = 76) { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; x.translate(px / 2, px / 2); x.scale(px / 38, px / 38); FIND[t].draw(x); return c; }
function buildTray() { const sl = $('slots'); sl.innerHTML = ''; sl.style.gridTemplateColumns = `repeat(${FIND.length},1fr)`; FIND.forEach((f, i) => { const d = document.createElement('div'); d.className = 'slot'; d.id = 'sl' + i; d.appendChild(iconCanvas(i)); const s = document.createElement('span'); s.id = 'sc' + i; d.appendChild(s); sl.appendChild(d); }); $('wName').textContent = WD.e + ' ' + WN(WD); }
function hud() { $('hN').textContent = hearts; $('hintN').textContent = hints + (SAVE.bank || 0); $('pTxt').textContent = foundN + '/' + ITEMS.length; $('pBar').style.width = foundN / ITEMS.length * 100 + '%'; FIND.forEach((f, i) => { $('sc' + i).textContent = got[i] + '/' + PER; $('sl' + i).classList.toggle('done', got[i] >= PER); }); }
function toast(t) { const el = $('toast'); el.textContent = t; el.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => el.style.opacity = 0, 1500); }

/* ---------- sound ---------- */
let AC = null; const ac = () => AC || (AC = new (window.AudioContext || window.webkitAudioContext)());
function tone(f, d, type = 'sine', v = .1, delay = 0) { try { const a = ac(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + delay; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .05); } catch (e) { } }

/* ---------- effects ---------- */
const flyers = [], parts = [], marks = [], goodRings = [], floats = [];
function flyToTray(it) { const sx = VW / 2 + (it.x - cam.x) * cam.s, sy = (VH - TRAY) / 2 + (it.y - cam.y) * cam.s; const r = $('sl' + it.t).getBoundingClientRect(); flyers.push({ t: 0, sx, sy, ex: r.left + r.width / 2, ey: r.top + r.height / 2 - 6, it, s0: cam.s * it.s }); }
function confetti(n = 170, y = VH * .35) { const cols = ['#ff4a5a', '#ffd42a', '#3ac4ff', '#7ae86a', '#b86aff', '#ff8a3a']; for (let i = 0; i < n; i++) parts.push({ x: VW / 2, y, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 3, c: cols[i % 6], r: Math.random() * TAU, life: 2.4 }); }
// little words of praise that float up and fade – never block the game
function floatTxt(txt, sx, sy, o = {}) { floats.push(Object.assign({ txt, x: sx, y: sy, t: 0, c: '#ffffff', size: 22, life: 1.3 }, o)); }
const w2s = (x, y) => [VW / 2 + (x - cam.x) * cam.s, (VH - TRAY) / 2 + (y - cam.y) * cam.s];
function drawFx(dt) { fxx.setTransform(dpr, 0, 0, dpr, 0, 0); fxx.clearRect(0, 0, VW, VH); fxx.lineJoin = 'round'; fxx.lineCap = 'round';
  for (let i = flyers.length - 1; i >= 0; i--) { const f = flyers[i]; f.t += dt * 1.6; const e = Math.min(1, f.t), q = e * e * (3 - 2 * e); const x = f.sx + (f.ex - f.sx) * q, y = f.sy + (f.ey - f.sy) * q - Math.sin(e * Math.PI) * 90; const sc = (f.s0 * (1 - q) + 1.3 * q) * (1 + Math.sin(e * Math.PI) * .6);
    fxx.save(); fxx.translate(x, y); fxx.scale(sc, sc); itemDraw(f.it.t)(fxx); fxx.restore(); if (f.t >= 1) { flyers.splice(i, 1); const sl = $('sl' + f.it.t); if (sl) { sl.classList.remove('pop'); void sl.offsetWidth; sl.classList.add('pop'); } tone(1320, .12, 'triangle', .08); } }
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += .2; p.life -= dt; fxx.save(); fxx.translate(p.x, p.y); fxx.rotate(p.r); fxx.fillStyle = p.c; fxx.fillRect(-5, -3, 10, 6); fxx.restore(); if (p.life <= 0) parts.splice(i, 1); }
  for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; const u = f.t / f.life; if (u >= 1) { floats.splice(i, 1); continue; } const pop = Math.min(1, f.t * 6), sc = (.6 + .4 * pop) * (1 + (u < .15 ? (.15 - u) * 2 : 0));
    fxx.save(); fxx.globalAlpha = u > .7 ? (1 - u) / .3 : 1; fxx.translate(f.x, f.y - u * 46); fxx.scale(sc, sc); fxx.font = `900 ${f.size}px system-ui,Rubik,Arial`; fxx.textAlign = 'center'; fxx.textBaseline = 'middle'; fxx.lineWidth = 6; fxx.strokeStyle = INK; fxx.strokeText(f.txt, 0, 0); fxx.fillStyle = f.c; fxx.fillText(f.txt, 0, 0); fxx.restore(); }
  for (let i = marks.length - 1; i >= 0; i--) { marks[i].t += dt * 1.8; if (marks[i].t > 1) marks.splice(i, 1); } for (let i = goodRings.length - 1; i >= 0; i--) { goodRings[i].t += dt; if (goodRings[i].t > .8) goodRings.splice(i, 1); } }

/* ---------- progress that survives leaving the game ---------- */
function saveProg() { if (!WD || done && foundN === ITEMS.length) return; SAVE.prog[WD.id] = { f: ITEMS.map((it, k) => it.found ? k : -1).filter(k => k >= 0), h: hearts, n: hints, c: Math.round(hintClock) }; saveGame(); }
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const DAY_GOAL = 15;
function dayState() { if (SAVE.day.d !== today()) SAVE.day = { d: today(), n: 0, done: false }; return SAVE.day; }
function dayTick() { const d = dayState(); if (d.done) return; d.n++; if (d.n >= DAY_GOAL) { d.done = true; SAVE.bank = (SAVE.bank || 0) + 2; setTimeout(() => { floatTxt(T('🎯 המשימה היומית הושלמה! +2 רמזים', '🎯 Daily mission done! +2 hints'), VW / 2, VH * .3, { c: '#7ae86a', size: 20, life: 2.4 }); confetti(80, VH * .3); [784, 988, 1175].forEach((f, i) => tone(f, .18, 'triangle', .08, i * .1)); hud(); }, 900); } }

/* ---------- characters that react when you tap them (no heart lost) ---------- */
const REACT = { person: ['👋', 660], skier: ['👋', 660], skater: ['👋', 660], explorer: ['👋', 660], knight: ['⚔️', 520], dog: ['🐶!', 900], cat: ['🐱', 1100], duck: ['🦆', 1000], penguin: ['🐧', 1000], reindeer: ['🦌', 600], alien: ['👽', 1300], astro: ['👨‍🚀', 700], rover: ['📡', 800], ufo: ['🛸', 1400],
  fish: ['🫧', 1200], turtle: ['🐢', 500], octopus: ['🐙', 600], crab: ['🦀', 900], diver: ['👌', 700], jelly: ['✨', 1300], whale: ['🐳', 300], trex: ['ROAR!', 220], longneck: ['🦕', 300], stego: ['🦖', 330], pterry: ['🦅', 900], gummy: ['🍬', 1200], horse: ['🐴', 500], sheep: ['🐑', 700], dragon: ['🔥', 250],
  giraffe: ['🦒', 600], elephant: ['🎺', 260], zebra: ['🦓', 700], lion: ['🦁', 200], hippo: ['🦛', 300], flamingo: ['🦩', 900], bird: ['🐦', 1500], butterfly: ['🦋', 1500], car: ['🚗 bip!', 500], boat: ['⛵', 500], sled: ['🛷', 800], swimmer: ['🏊', 700], bike: ['🔔', 1500] };
function reactAt(wx, wy) { const t = performance.now() / 1000; let best = null, bd = 1e9; for (const o of DYN) { if (!REACT[o.k]) continue; const r = (o.r || 20) * .85, cy = o.y + (o.bob || 0) - r * .9; const d = Math.hypot(o.x - wx, cy - wy); if (d < Math.max(r, 12 / cam.s) && d < bd) { bd = d; best = o; } }
  if (!best) return false; best.react = t; const [e, f] = REACT[best.k]; const [sx, sy] = w2s(best.x, best.y - (best.r || 20) * 2); floatTxt(e, sx, sy, { size: 24, life: 1 }); tone(f, .12, 'triangle', .07); tone(f * 1.25, .1, 'triangle', .05, .08); return true; }

/* ---------- input ---------- */
const ptrs = new Map(); let pinch0 = null, vel = { x: 0, y: 0 }, lastMove = 0, downAt = null, lastTap = 0, glideT = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); vel.x = vel.y = 0; glideT = null; if (ptrs.size === 1) downAt = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 }; else { downAt = null; const [a, b] = [...ptrs.values()]; pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), s: cam.s, w: s2w((a.x + b.x) / 2, (a.y + b.y) / 2) }; } });
cv.addEventListener('pointermove', e => { const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size >= 2 && pinch0) { const [a, b] = [...ptrs.values()]; cam.s = clamp(pinch0.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch0.d, minS, maxS); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; cam.x = pinch0.w[0] - (mx - VW / 2) / cam.s; cam.y = pinch0.w[1] - (my - (VH - TRAY) / 2) / cam.s; }
  else { cam.x -= dx / cam.s; cam.y -= dy / cam.s; const now = performance.now(), dt = Math.max(1, now - lastMove); vel.x = -dx / cam.s / dt * 16; vel.y = -dy / cam.s / dt * 16; lastMove = now; if (downAt) downAt.moved += Math.abs(dx) + Math.abs(dy); } clampCam(); });
const up = e => { if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = null; if (downAt && ptrs.size === 0 && downAt.moved < 10 && performance.now() - downAt.t < 450) tap(e.clientX, e.clientY); if (performance.now() - lastMove > 80) vel.x = vel.y = 0; downAt = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0015)); }, { passive: false });
function zoomAt(sx, sy, f) { const w = s2w(sx, sy); cam.s = clamp(cam.s * f, minS, maxS); cam.x = w[0] - (sx - VW / 2) / cam.s; cam.y = w[1] - (sy - (VH - TRAY) / 2) / cam.s; clampCam(); }
const COMBO = [null, null, T('רצף x2!', 'Streak x2!'), T('רצף x3! 🔥', 'Streak x3! 🔥'), T('רצף x4! 🔥🔥', 'Streak x4! 🔥🔥'), T('בלתי ניתן לעצירה! 🚀', 'Unstoppable! 🚀')];
const PRAISE = [T('יפה!', 'Nice!'), T('מעולה!', 'Great!'), T('עין חדה! 👀', 'Sharp eye! 👀'), T('אלופים!', 'Awesome!'), T('וואו!', 'Wow!')];
function found(it, sx, sy) { const now = performance.now() / 1000; combo = now - lastFind < 7 ? combo + 1 : 1; lastFind = now; idleT = 0; $('hint').parentElement.classList.remove('nudge');
  it.found = true; foundN++; got[it.t]++; dropItemTiles(it); goodRings.push({ x: it.x, y: it.y, t: 0 }); flyToTray(it); if (hintIt === it) hintIt = null;
  const p = 1046 * Math.pow(1.06, Math.min(combo - 1, 6)); tone(p, .1, 'triangle', .1); tone(p * 1.5, .14, 'triangle', .08, .08); if (navigator.vibrate) navigator.vibrate(25);
  if (combo >= 2) floatTxt(COMBO[Math.min(combo, 5)], sx, sy - 30, { c: '#ffd42a', size: 18 + Math.min(combo, 5) * 2 }); else if (Math.random() < .25) floatTxt(PRAISE[Math.floor(Math.random() * PRAISE.length)], sx, sy - 30, { size: 18 });
  const q = Math.floor(foundN / ITEMS.length * 4); if (q > mileDone && q < 4) { mileDone = q; setTimeout(() => { floatTxt([null, T('רבע דרך! 💪', 'A quarter done! 💪'), T('חצי דרך! 🎉', 'Halfway there! 🎉'), T('כמעט שם! 🏁', 'Almost there! 🏁')][q], VW / 2, VH * .32, { c: '#7ae86a', size: 26, life: 1.8 }); const b = $('prog'); b.classList.remove('glow'); void b.offsetWidth; b.classList.add('glow'); [659, 784, 1046].forEach((f, i) => tone(f, .16, 'triangle', .07, i * .09)); }, 700); }
  dayTick(); setTimeout(hud, 600); if (got[it.t] === PER) setTimeout(() => toast(TF('כל ה{0} נמצאו! ✨', 'All the {0} found! ✨', FN(FIND[it.t]))), 650); saveProg(); if (foundN === ITEMS.length) setTimeout(win, 900); }
function foundGold(sx, sy) { GOLD.found = true; SAVE.gold[WD.id] = 1; SAVE.bank = (SAVE.bank || 0) + 1; saveGame(); dropItemTiles(GOLD); goodRings.push({ x: GOLD.x, y: GOLD.y, t: 0 }); confetti(90, sy);
  floatTxt(T('✨ אפרוח הזהב! מדבקה + רמז', '✨ The golden chick! Sticker + hint'), VW / 2, VH * .3, { c: '#ffd42a', size: 22, life: 2.4 }); [784, 988, 1175, 1568].forEach((f, i) => tone(f, .2, 'triangle', .09, i * .09)); hud(); }
function tap(sx, sy) { if (done) return; ac(); const [wx, wy] = s2w(sx, sy); let best = null, bd = 1e9; for (const it of ITEMS) { if (it.found) continue; const d = Math.hypot(it.x - wx, it.y - wy); const lim = 15 * it.s + 12 / cam.s; if (d < lim && d < bd) { bd = d; best = it; } }
  if (best) return found(best, sx, sy);
  if (GOLD && !GOLD.found && Math.hypot(GOLD.x - wx, GOLD.y - wy) < 15 * GOLD.s + 12 / cam.s) return foundGold(sx, sy);
  const now = performance.now(); if (now - lastTap < 300) { zoomAt(sx, sy, cam.s < minS * 2.5 ? 2.2 : .5); lastTap = 0; return; } lastTap = now;
  setTimeout(() => { if (lastTap !== now || done) return; if (reactAt(wx, wy)) return; combo = 0; hearts--; marks.push({ x: wx, y: wy, t: 0 }); tone(180, .18, 'square', .06); if (navigator.vibrate) navigator.vibrate([20, 40, 20]); hud(); saveProg(); $('hearts').animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 250 }); if (hearts <= 0) noHearts(); }, 280); }
$('hint').onclick = () => { if (done) return; if (!hints && SAVE.bank > 0) { SAVE.bank--; hints++; } if (!hints) { floatTxt(T('רמז חינם יגיע בקרוב ⏳', 'A free hint is on its way ⏳'), VW / 2, VH * .3, { size: 18 }); return; } const left = ITEMS.filter(i => !i.found); if (!left.length) return; hints--; idleT = 0; $('hint').parentElement.classList.remove('nudge');
  hintIt = left.sort((a, b) => Math.hypot(a.x - cam.x, a.y - cam.y) - Math.hypot(b.x - cam.x, b.y - cam.y))[0]; glideT = { x0: cam.x, y0: cam.y, s0: cam.s, x: hintIt.x, y: hintIt.y, s: clamp(VW / 1000 * 3, minS, maxS), t: 0 }; hud(); saveProg(); tone(880, .1, 'sine', .08); tone(1320, .12, 'sine', .06, .1); };
$('back').onclick = () => { saveProg(); done = true; showMenu(); };
// gentle help: after a while with no find, the magnifier starts to glow; a free hint refills every few minutes
const HINT_EVERY = 150;
function helpTick(dt) { if (done || !$('sheet').hidden) return; idleT += dt; hintClock += dt; if (idleT > 30 && hints + (SAVE.bank || 0) > 0) $('hint').parentElement.classList.add('nudge');
  if (hintClock >= HINT_EVERY) { hintClock = 0; if (hints < WD.hints + 2) { hints++; hud(); const r = $('hint').getBoundingClientRect(); floatTxt(T('+1 🔍 רמז חינם', '+1 🔍 free hint'), r.left + r.width / 2, r.bottom + 26, { size: 15, c: '#7ae86a', life: 1.8 }); tone(1175, .12, 'sine', .06); saveProg(); } } }

/* ---------- menu, unlocking, resume, reset ---------- */
const LVLN = [T('קל', 'Easy'), T('בינוני', 'Medium'), T('מאתגר', 'Tricky'), T('קשה', 'Hard'), T('מומחה', 'Expert'), T('אלוף', 'Champion'), T('גאון', 'Genius'), T('אגדה', 'Legend')];
const TEASE = { snow: ['בעולם הבא: פינגווינים על אגם קפוא… ⛸️', 'Next: penguins on a frozen lake… ⛸️'], reef: ['בעולם הבא: לווייתן וצוללות מתחת למים… 🐳', 'Next: a whale and submarines under the sea… 🐳'], moon: ['בעולם הבא: רקטות שממריאות לחלל… 🚀', 'Next: rockets blasting into space… 🚀'], dino: ['בעולם הבא: הר געש ודינוזאורים ענקיים… 🌋', 'Next: a volcano and giant dinosaurs… 🌋'],
  candy: ['בעולם הבא: נהר של שוקולד ודובוני גומי… 🍫', 'Next: a chocolate river and gummy bears… 🍫'], kingdom: ['בעולם הבא: דרקונים מעל טירה… 🐉', 'Next: dragons over a castle… 🐉'], safari: ['בעולם הבא: ג׳ירפות, פילים ואריות… 🦁', 'Next: giraffes, elephants and lions… 🦁'] };
function sheet(html) { $('card').innerHTML = html; $('sheet').hidden = false; }
const unlocked = i => i === 0 || (SAVE.stars[WORLDS[i - 1].id] || 0) > 0;
const totalStars = () => Object.values(SAVE.stars).reduce((a, b) => a + b, 0);
function showMenu() { $('sheet').hidden = true; $('menu').hidden = false; $('game').hidden = true; const d = dayState();
  const stk = stickerCount();
  $('mTop').innerHTML = `<div class="mission">🎯 <b>${T('משימה יומית', 'Daily mission')}</b> · ${d.done ? T('הושלמה! ✅ +2 רמזים', 'Done! ✅ +2 hints') : TF('מצאו {0} חפצים היום', 'Find {0} things today', DAY_GOAL)}<div class="mbar"><i style="width:${Math.min(1, d.n / DAY_GOAL) * 100}%"></i></div><small>${Math.min(d.n, DAY_GOAL)}/${DAY_GOAL}${SAVE.bank ? ' · 🔍 ' + TF('{0} רמזים בבנק', '{0} hints saved', SAVE.bank) : ''}</small></div>
    <button class="albumBtn" id="albumBtn">📒 ${T('אלבום המדבקות', 'Sticker album')} <b>${stk.got}/${stk.all}</b></button>`;
  $('albumBtn').onclick = showAlbum;
  $('worlds').innerHTML = WORLDS.map((w, i) => { const st = SAVE.stars[w.id] || 0, pr = SAVE.prog[w.id], open = unlocked(i), gold = SAVE.gold[w.id];
    const sub = !open ? '🔒 ' + TF('סיימו את "{0}" כדי לפתוח', 'Finish "{0}" to unlock', WN(WORLDS[i - 1])) : pr && pr.f && pr.f.length ? '▶ ' + TF('באמצע: {0}/{1}', 'In progress: {0}/{1}', pr.f.length, w.FIND.length * w.per) : TF('{0} סוגים · {1} חפצים', '{0} kinds · {1} items', w.FIND.length, w.FIND.length * w.per) + ' · ' + LVLN[i];
    const canReset = st || (pr && pr.f && pr.f.length) || gold;
    return `<div class="wcard${open ? '' : ' locked'}" data-i="${i}" role="button" style="--wc:${w.base}"><span class="we">${open ? w.e : '🔒'}</span><b>${WN(w)}${gold ? ' <span title="gold">🐥</span>' : ''}</b><small>${sub}</small><span class="ws">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</span><span class="wdots">${canReset ? `<button class="rs" data-r="${i}" aria-label="reset">↺</button>` : ''}${'●'.repeat(i + 1)}${'○'.repeat(WORLDS.length - 1 - i)}</span></div>`; }).join('')
    + `<button class="resetAll" id="resetAll">↺ ${T('איפוס כל המשחק (לשחקן חדש)', 'Reset the whole game (for a new player)')}</button>`;
  $('worlds').querySelectorAll('.wcard').forEach(b => b.onclick = e => { if (e.target.closest('.rs')) return; const i = +b.dataset.i; if (!unlocked(i)) { b.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 260 }); tone(220, .12, 'square', .04); return; } startWorld(i); });
  $('worlds').querySelectorAll('.rs').forEach(b => b.onclick = e => { e.stopPropagation(); confirmReset(+b.dataset.r); });
  $('resetAll').onclick = () => confirmReset(-1); }
function confirmReset(i) { const w = WORLDS[i]; $('menu').hidden = false;
  sheet(`<h2>↺ ${i < 0 ? T('לאפס את כל המשחק?', 'Reset the whole game?') : TF('לאפס את "{0}"?', 'Reset "{0}"?', WN(w))}</h2><p>${i < 0 ? T('כל הכוכבים, ההתקדמות, המדבקות והעולמות הפתוחים יימחקו – מתאים לשחקן חדש.', 'All stars, progress, stickers and unlocked worlds will be cleared – perfect for a new player.') : T('ההתקדמות, הכוכבים והמדבקות של העולם הזה יימחקו, ואפשר לשחק בו שוב מההתחלה.', 'This world’s progress, stars and stickers will be cleared so you can play it again from the start.')}</p><button class="go" id="yesR">${T('כן, לאפס', 'Yes, reset')}</button><p><button class="go alt" id="noR">${T('ביטול', 'Cancel')}</button></p>`);
  $('noR').onclick = () => { $('sheet').hidden = true; }; $('yesR').onclick = () => { if (i < 0) SAVE = { stars: {}, prog: {}, gold: {}, bank: 0, day: SAVE.day }; else { delete SAVE.stars[w.id]; delete SAVE.prog[w.id]; delete SAVE.gold[w.id]; } saveGame(); tone(520, .12, 'triangle', .06); showMenu(); }; }
function startWorld(i, fresh) { try{var _P=parent!==window&&parent.OA_PRO;if(_P&&!_P.level('peep',i))return;}catch(_e){} ac(); const pr = SAVE.prog[WORLDS[i].id];
  if (!fresh && pr && pr.f && pr.f.length) { $('menu').hidden = true; $('game').hidden = false; loadWorld(i, true); const tot = ITEMS.length;
    sheet(`<h2>${WD.e} ${WN(WD)}</h2><p style="font-size:18px">${TF('מצאתם כבר {0} מתוך {1}!', 'You already found {0} of {1}!', foundN, tot)}</p><div class="mbar big"><i style="width:${foundN / tot * 100}%"></i></div><p style="font-size:14px">❤️ ${hearts} · 🔍 ${hints}</p><button class="go" id="goBtn">▶ ${T('המשך מאיפה שעצרתם', 'Continue where you left off')}</button><p><button class="go alt" id="freshBtn">↺ ${T('להתחיל מחדש', 'Start over')}</button></p>`);
    $('goBtn').onclick = () => { $('sheet').hidden = true; tone(660, .1, 'triangle', .08); tone(990, .14, 'triangle', .08, .1); }; $('freshBtn').onclick = () => { delete SAVE.prog[WORLDS[i].id]; saveGame(); startWorld(i, true); }; return; }
  $('menu').hidden = true; $('game').hidden = false; loadWorld(i, false);
  const minis = FIND.map((f, k) => `<canvas id="mi${k}"></canvas>`).join('');
  sheet(`<h2>${WD.e} ${WN(WD)}</h2><p>${TF('מסתתרים כאן {0} חפצים – {1} מכל סוג.', '{0} things are hiding here – {1} of each kind.', ITEMS.length, PER)}<br>${T('גוללים לכל הכיוונים, מגדילים בשתי אצבעות (או הקשה כפולה) ולוחצים על כל חפץ שמוצאים!', 'Scroll around, pinch (or double-tap) to zoom in, and tap every one you find!')}</p><div class="mini">${minis}</div><p style="font-size:13.5px">✨ ${T('בכל עולם מסתתר גם אפרוח זהב סודי!', 'Every world also hides a secret golden chick!')}<br>👋 ${T('אפשר ללחוץ על הדמויות – הן מגיבות!', 'Tap the characters – they react!')}</p><p style="font-size:14px">❤️ ${TF('{0} לבבות', '{0} hearts', hearts)} · 🔍 ${TF('{0} רמזים', '{0} hints', hints)} · ${LVLN[i]}</p><button class="go" id="goBtn">${T('יאללה! 🔎', 'Let\'s go! 🔎')}</button>`);
  FIND.forEach((f, k) => { const c = $('mi' + k), src = iconCanvas(k, 80); c.width = c.height = 80; c.getContext('2d').drawImage(src, 0, 0); }); $('goBtn').onclick = () => { $('sheet').hidden = true; tone(660, .1, 'triangle', .08); tone(990, .14, 'triangle', .08, .1); }; }
function win() { done = true; confetti(); [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'triangle', .09, i * .12)); const st = hearts >= WD.hearts * .75 ? 3 : hearts >= WD.hearts * .35 ? 2 : 1; const before = SAVE.stars[WD.id] || 0; SAVE.stars[WD.id] = Math.max(before, st); delete SAVE.prog[WD.id]; saveGame();
  const newStk = Math.max(0, SAVE.stars[WD.id] - before), nxW = WORLDS[wi + 1], tz = nxW && TEASE[nxW.id];
  const nx = nxW ? `<p style="font-size:14px;margin:6px 0">${T(tz[0], tz[1])}</p><button class="go" id="nextBtn">${T('לעולם הבא', 'Next world')} ${nxW.e}</button>` : `<p>🏆 ${T('סיימתם את כל העולמות! אתם אלופי החיפוש!', 'You finished every world – search champions!')}</p>`;
  setTimeout(() => { sheet(`<h2>🎉 ${T('מצאתם הכל!', 'You found them all!')}</h2><p style="font-size:34px;margin:4px 0">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</p><p>${ITEMS.length}/${ITEMS.length} · ${TF('נשארו {0} לבבות', '{0} hearts left', hearts)}</p>${newStk ? `<p>📒 ${TF('קיבלתם {0} מדבקות חדשות לאלבום!', 'You earned {0} new stickers for the album!', newStk)}</p><div class="stkRow" id="stkRow"></div>` : ''}${!GOLD.found ? `<p style="font-size:13px">🐥 ${T('אפרוח הזהב עוד מסתתר כאן…', 'The golden chick is still hiding here…')}</p>` : ''}${nx}<p><button class="go alt" id="menuBtn">${T('כל העולמות', 'All worlds')}</button></p>`);
    if (newStk) for (let k = before; k < SAVE.stars[WD.id]; k++) $('stkRow').appendChild(stickerCanvas(STK[WD.id][k], 64, true));
    if (nxW) $('nextBtn').onclick = () => startWorld(wi + 1); $('menuBtn').onclick = showMenu; }, 1400); }
function noHearts() { done = true; saveProg(); sheet(`<h2>💔 ${T('נגמרו הלבבות', 'Out of hearts')}</h2><p>${TF('מצאתם {0} מתוך {1}. רוצים להמשיך?', 'You found {0} of {1}. Keep going?', foundN, ITEMS.length)}</p><button class="go" id="moreBtn">${T('עוד 3 לבבות ❤️', '3 more hearts ❤️')}</button><p><button class="go alt" id="menuBtn">${T('כל העולמות', 'All worlds')}</button></p>`); $('moreBtn').onclick = () => { hearts = 3; done = false; $('sheet').hidden = true; hud(); saveProg(); }; $('menuBtn').onclick = showMenu; }

/* ---------- sticker album: one sticker per star + the golden chick, for every world ---------- */
const SK = (k, o, s, dy, dx = 0) => ({ k, o, s, dy, dx });
const PPL = { skin: '#ffd8b8', hair: '#5a3418', shirt: '#3a9aff', pants: '#3a4a8a' };
const STK = {
  bay: [SK('duck', {}, 2.2, 8), SK('dog', { c: '#c8864a' }, 1.9, 12), SK('boat', { col: '#ff4a5a', sail: '#ffcc2a' }, .85, 34)],
  snow: [SK('penguin', { scarf: '#ff4a5a' }, 1.9, 18), SK('snowman', { c: '#ff4a5a' }, .8, 40), SK('reindeer', {}, .9, 28)],
  reef: [SK('fish', { c: '#ff8a2a', c2: '#ff8a2a', stripe: '#ffffff' }, 1.9, 0), SK('turtle', {}, 1.25, 0), SK('octopus', { c: '#ff6a6a' }, 1.25, 12)],
  moon: [SK('astro', { c: '#ff4a5a', visor: '#ffb84a' }, 1.15, 32), SK('alien', { c: '#7ae86a' }, 1, 36), SK('ufo', { c: '#b8c0d8' }, .8, 6)],
  dino: [SK('trex', { c: '#ff8a4a' }, .5, 56, -14), SK('stego', { c: '#5ab8a8' }, .85, 18), SK('longneck', { c: '#8ab8e8', spot: '#5a8ad8' }, .3, 82, -4)],
  candy: [SK('gummy', { c: '#ff4a5a' }, 1.6, 26), SK('lolly', { c: '#ff7ac0', s: .5 }, 1, 34), SK('cupHouse', { c: '#ffb8d8' }, .48, 36)],
  kingdom: [SK('dragon', { c: '#5ac86a', wing: 1.2 }, .55, 14), SK('knight', Object.assign({ plume: '#ff4a5a', shield: '#3a6ad8' }, PPL), 1.1, 30), SK('horse', { c: '#a8743a' }, .75, 26)],
  safari: [SK('giraffe', {}, .4, 76, -14), SK('elephant', {}, .72, 24), SK('lion', {}, 1.05, 20)],
};
function stickerCanvas(sk, px, on) { const c = document.createElement('canvas'); c.width = c.height = px * 2; c.style.width = c.style.height = px + 'px'; const x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; x.scale(px * 2 / 80, px * 2 / 80);
  x.fillStyle = on ? '#ffffff' : '#e8e4f0'; x.beginPath(); x.arc(40, 40, 37, 0, TAU); x.fill(); x.lineWidth = 3; x.strokeStyle = on ? INK : '#c8c0d8'; x.stroke();
  if (!on) { x.fillStyle = '#b8b0c8'; x.font = '900 30px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 40, 42); return c; }
  x.save(); x.beginPath(); x.arc(40, 40, 35, 0, TAU); x.clip(); x.translate(40, 40); x.scale(sk.s, sk.s); x.translate(sk.dx || 0, sk.dy); if (sk.gold) goldChick(x); else DRAW[sk.k](x, Object.assign({ x: 0, y: 0 }, sk.o)); x.restore(); return c; }
function stickerCount() { let got = 0, all = 0; for (const w of WORLDS) { all += 4; got += Math.min(3, SAVE.stars[w.id] || 0) + (SAVE.gold[w.id] ? 1 : 0); } return { got, all }; }
function showAlbum() { const s = stickerCount();
  sheet(`<h2>📒 ${T('אלבום המדבקות', 'Sticker album')}</h2><p style="margin:2px 0 8px">${s.got}/${s.all} · ${T('כוכב = מדבקה, ואפרוח הזהב = מדבקה מיוחדת', 'Each star = a sticker, the golden chick = a special one')}</p><div class="album" id="album"></div><button class="go" id="closeAlb">${T('סגירה', 'Close')}</button>`);
  const al = $('album'); WORLDS.forEach(w => { const row = document.createElement('div'); row.className = 'arow'; const h = document.createElement('div'); h.className = 'aname'; h.textContent = w.e + ' ' + WN(w); row.appendChild(h); const g = document.createElement('div'); g.className = 'agrid';
    STK[w.id].forEach((sk, k) => g.appendChild(stickerCanvas(sk, 46, (SAVE.stars[w.id] || 0) > k))); g.appendChild(stickerCanvas({ gold: 1, s: 2.1, dy: 4 }, 46, !!SAVE.gold[w.id])); row.appendChild(g); al.appendChild(row); });
  $('closeAlb').onclick = () => { $('sheet').hidden = true; }; }

/* ---------- loop ---------- */
let last = performance.now();
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if ($('game').hidden) return;
  if (glideT) { glideT.t = Math.min(1, glideT.t + dt * 1.4); const q = glideT.t * glideT.t * (3 - 2 * glideT.t); cam.x = glideT.x0 + (glideT.x - glideT.x0) * q; cam.y = glideT.y0 + (glideT.y - glideT.y0) * q; cam.s = glideT.s0 + (glideT.s - glideT.s0) * q; clampCam(); if (glideT.t >= 1) glideT = null; }
  if (!ptrs.size && (Math.abs(vel.x) > .02 || Math.abs(vel.y) > .02)) { cam.x += vel.x * dt * 60; cam.y += vel.y * dt * 60; vel.x *= .92; vel.y *= .92; clampCam(); }
  helpTick(dt); render(); drawFx(dt);
  // slower phones: drop the render resolution a notch so the world stays smooth
  slowAcc += dt; slowN++; if (slowAcc > 2) { const avg = slowAcc / slowN; slowAcc = 0; slowN = 0; if (avg > .03 && dprCap > 1.01 && !glideT && !ptrs.size) { dprCap = Math.max(1, Math.min(dprCap, devicePixelRatio || 1) - .5); spr.clear(); layout(); } } }
addEventListener('resize', () => { if (WD) layout(); });
$('mSub').textContent = T('8 עולמות חיים – בכל אחד מחפשים דברים אחרים, וכל עולם קשה יותר מהקודם', '8 living worlds – each hides different things, and each one is harder than the last'); $('back').textContent = document.documentElement.dir === 'rtl' ? '→' : '←';
if ($('homeBtn')) $('homeBtn').onclick = () => { try { AC && AC.suspend(); } catch (e) { } if (window.parent !== window) window.parent.postMessage('skyplay-home', '*'); else location.href = 'index.html'; };
showMenu(); requestAnimationFrame(frame);
window.__seek = { get ITEMS() { return ITEMS; }, cam, tap, s2w, get minS() { return minS; }, startWorld, get DYN() { return DYN; } };
