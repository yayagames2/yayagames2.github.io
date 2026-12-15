/* Winter Festival for the Offline Arcade hub (15.12 – 15.1): falling snow, and a snowflake for every different game you play.
   7 snowflakes open a winter gift you send to a game you love. Up to 3 rounds. Everything stays on the device. */
(function () {
  const KEY = 'oa-winter', START = new Date(2026, 11, 15), END = new Date(2027, 0, 16), NEED = 7, ROUNDS = 3;
  const now = new Date(); if (now < START || now >= END) return;
  const TL = (he, en) => (typeof L === 'function' ? L(he, en) : en);
  const WALLET = { spire: ['spire-save', 'bank', 300, '💎'], capy: ['capy-save', 'oranges', 600, '🍊'], sky: ['sky-save', 'coins', 700, '🪙'], helix: ['helix-save', 'coins', 700, '🪙'], surf: ['surf-save', 'coins', 700, '🪙'], bowl: ['bowl-save', 'coins', 700, '🪙'], puck: ['puck-save', 'coins', 700, '🪙'], pong: ['pong-save', 'coins', 700, '🪙'], cub: ['cub-save', 'coins', 700, '🪙'], drift: ['drift-save', 'coins', 700, '🪙'], scoot: ['scoot-save', 'coins', 700, '🪙'], swirl: ['swirl-save', 'coins', 700, '🪙'] };
  const load = () => { try { return Object.assign({ round: 1, played: [], done: 0 }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { round: 1, played: [], done: 0 }; } };
  const save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
  const daysLeft = () => Math.max(1, Math.ceil((END - new Date()) / 864e5));
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const css = `
#wnSnow{position:fixed;inset:0;z-index:40;pointer-events:none}
.wn{position:relative;margin:14px max(4vw,14px) 4px;padding:14px 16px;border-radius:22px;overflow:hidden;color:#fff;background:linear-gradient(120deg,#1e3a8a,#3a6ad8 55%,#7ab8ff);box-shadow:0 8px 24px rgba(20,40,120,.35),inset 0 1px 0 rgba(255,255,255,.4);cursor:pointer}
.wn::before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 85% 20%,rgba(255,255,255,.35),transparent 40%),radial-gradient(circle at 10% 110%,rgba(255,255,255,.25),transparent 45%);pointer-events:none}
.wn h3{margin:0;font-size:18px;font-weight:900;display:flex;align-items:center;gap:8px}.wn h3 small{margin-inline-start:auto;font-size:12px;font-weight:800;background:rgba(0,0,0,.22);padding:3px 10px;border-radius:999px;white-space:nowrap}
.wn p{margin:4px 0 10px;font-size:13.5px;font-weight:700;opacity:.92;line-height:1.35}
.wn .fl{display:flex;gap:4px;justify-content:space-between}.wn .fl i{font-style:normal;flex:1;max-width:44px;aspect-ratio:1;display:grid;place-items:center;border-radius:12px;background:rgba(255,255,255,.14);font-size:22px;filter:grayscale(1) opacity(.45);transition:all .3s}
.wn .fl i.on{filter:none;background:rgba(255,255,255,.3);box-shadow:0 0 14px rgba(180,230,255,.8);animation:wnPop .5s}
@keyframes wnPop{40%{transform:scale(1.35)}}
.wn .go{margin-top:10px;width:100%;height:46px;border-radius:16px;font-weight:900;font-size:17px;background:linear-gradient(180deg,#fff27a,#ffb21a);color:#5a2a00;box-shadow:0 4px 0 #b86a00;animation:wnPulse 1.2s ease-in-out infinite}@keyframes wnPulse{50%{transform:scale(1.03)}}
.wnO{position:fixed;inset:0;z-index:320;background:radial-gradient(circle at 50% 40%,#3a6ad8,#0a1a4a 75%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#fff;text-align:center;padding:20px}
.wnO h2{margin:0;font-size:26px;font-weight:900}.wnO .gift{font-size:96px;animation:wnShake .5s ease-in-out infinite;filter:drop-shadow(0 10px 20px rgba(0,0,0,.4))}
@keyframes wnShake{25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}
.wnO .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:min(360px,100%)}.wnO .grid button{padding:10px 4px;border-radius:16px;background:rgba(255,255,255,.14);color:#fff;font-weight:800;font-size:13px;display:flex;flex-direction:column;align-items:center;gap:4px}.wnO .grid img{width:56px;height:56px;border-radius:12px;object-fit:cover}
.wnO .x{background:rgba(255,255,255,.18);color:#fff;border-radius:14px;padding:10px 22px;font-weight:800}
.wnT{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:330;background:#fff;color:#1e3a8a;font-weight:900;padding:10px 18px;border-radius:999px;box-shadow:0 8px 24px rgba(0,0,0,.25);animation:wnT 2.2s ease-out forwards;pointer-events:none;white-space:nowrap}
@keyframes wnT{0%{opacity:0;transform:translate(-50%,-10px) scale(.8)}12%{opacity:1;transform:translate(-50%,0) scale(1.05)}80%{opacity:1}100%{opacity:0}}`;
  function toast(t) { const d = document.createElement('div'); d.className = 'wnT'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2300); }
  function render() {
    let el = document.getElementById('wnCard'); const hero = document.getElementById('hero'); if (!hero) return;
    if (!el) { el = document.createElement('div'); el.id = 'wnCard'; el.className = 'wn'; hero.insertAdjacentElement('afterend', el); el.addEventListener('click', e => { if (e.target.closest('.go')) openGift(); }); }
    const o = load();
    if (o.done >= ROUNDS) { el.innerHTML = `<h3>❄️ ${esc(TL('פסטיבל החורף', 'Winter Festival'))}<small>⏳ ${daysLeft()} ${esc(TL('ימים', 'days'))}</small></h3><p>🏆 ${esc(TL('אספתם את כל מתנות החורף! חג שמח ⛄', 'You collected every winter gift! Happy holidays ⛄'))}</p>`; return; }
    const n = Math.min(NEED, o.played.length);
    el.innerHTML = `<h3>❄️ ${esc(TL('פסטיבל החורף', 'Winter Festival'))}<small>⏳ ${daysLeft()} ${esc(TL('ימים', 'days'))} · ${o.round}/${ROUNDS}</small></h3>
      <p>${esc(n >= NEED ? TL('אספתם 7 פתיתי שלג – המתנה מחכה לכם!', 'You collected 7 snowflakes – your gift is waiting!') : TL('שחקו ב־7 משחקים שונים ואספו פתיתי שלג – בסוף מחכה מתנת חורף!', 'Play 7 different games to collect snowflakes – a winter gift awaits!'))}</p>
      <div class="fl">${Array.from({ length: NEED }, (_, i) => `<i class="${i < n ? 'on' : ''}">❄️</i>`).join('')}</div>${n >= NEED ? `<button class="go">🎁 ${esc(TL('פתחו את מתנת החורף', 'Open the winter gift'))}</button>` : ''}`;
  }
  function played(id) {
    if (!id) return; const o = load(); if (o.done >= ROUNDS || o.played.length >= NEED || o.played.includes(id)) return;
    o.played.push(id); save(o); setTimeout(() => toast('❄️ +1 ' + TL('פתית שלג!', 'snowflake!') + ' (' + o.played.length + '/' + NEED + ')'), 300); render();
  }
  function openGift() {
    const games = (typeof GAMES !== 'undefined' ? GAMES : []).filter(g => WALLET[g.id]);
    const w = document.createElement('div'); w.className = 'wnO'; document.body.appendChild(w);
    w.innerHTML = `<h2>❄️ ${esc(TL('מתנת החורף!', 'Winter gift!'))}</h2><div class="gift">🎁</div><p style="font-weight:800;margin:0">${esc(TL('לאיזה משחק לשלוח את המתנה?', 'Which game gets the gift?'))}</p><div class="grid">${games.map(g => { const [, , amt, ic] = WALLET[g.id]; return `<button data-id="${g.id}"><img src="art/sq/${g.id}.jpg" alt="">${esc(g.name || g.id)}<b>${ic} ${amt}</b></button>`; }).join('')}</div><button class="x">${esc(TL('אחר כך', 'Later'))}</button>`;
    w.querySelector('.x').onclick = () => w.remove();
    w.querySelector('.grid').onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; const id = b.dataset.id, [k, f, amt, ic] = WALLET[id]; let s = {}; try { s = JSON.parse(localStorage.getItem(k) || '{}'); } catch (er) { } s[f] = (s[f] || 0) + amt; try { localStorage.setItem(k, JSON.stringify(s)); } catch (er) { }
      const o = load(); o.done++; o.round = Math.min(ROUNDS, o.done + 1); o.played = []; save(o);
      w.innerHTML = `<h2>🎉 ${esc(TL('קיבלתם', 'You got'))} <bdi>+${amt} ${ic}</bdi></h2><div class="gift" style="animation:none">⛄</div><p style="font-weight:800;margin:0">${esc(o.done >= ROUNDS ? TL('אספתם את כל מתנות החורף!', 'You collected every winter gift!') : TL('סבב חדש התחיל – עוד 7 משחקים למתנה הבאה ❄️', 'A new round started – 7 more games for the next gift ❄️'))}</p><button class="x">${esc(TL('יופי!', 'Great!'))}</button>`;
      w.querySelector('.x').onclick = () => w.remove(); render(); try { navigator.vibrate && navigator.vibrate([30, 40, 60]); } catch (er) { } };
  }
  function snow() {
    if (matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas'); c.id = 'wnSnow'; document.body.appendChild(c); const g = c.getContext('2d'); let W = 0, H = 0, dpr = 1;
    const rs = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px'; }; rs(); addEventListener('resize', rs);
    const F = Array.from({ length: 55 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: .8 + Math.random() * 2.4, v: 18 + Math.random() * 40, w: Math.random() * 6, a: .4 + Math.random() * .5 }));
    let last = performance.now();
    const tick = t => { requestAnimationFrame(tick); const dt = Math.min(.05, (t - last) / 1000); last = t; const wrap = document.getElementById('jetiWrap'); const on = !document.hidden && (!wrap || wrap.hidden); c.style.display = on ? '' : 'none'; if (!on) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (const f of F) { f.y += f.v * dt; f.x += Math.sin(t / 1000 + f.w) * 12 * dt; if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; } g.globalAlpha = f.a; g.fillStyle = '#fff'; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); } };
    requestAnimationFrame(tick);
  }
  function init() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    render(); snow();
    document.addEventListener('click', e => { const c = e.target.closest('[data-g]'); if (c && !e.target.closest('[data-fav]')) played(c.dataset.g); }, true);
    // re-insert the card if the home screen is rebuilt
    new MutationObserver(() => { if (!document.getElementById('wnCard')) render(); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init); else init();
})();
