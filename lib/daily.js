/* Daily gift for the Offline Arcade hub: come back every day, keep the streak, send the coins to a game you love. */
(function () {
  const KEY = 'oa-daily', REW = [50, 80, 120, 160, 220, 300, 500];
  const TL = (he, en) => (typeof L === 'function' ? L(he, en) : en);
  // games that have their own coin wallet (save key + field)
  const WALLET = { spire: ['spire-save', 'bank'], sky: ['sky-save', 'coins'], helix: ['helix-save', 'coins'], dash: ['dash-save', 'coins'], surf: ['surf-save', 'coins'], capy: ['capy-save', 'oranges'], bowl: ['bowl-save', 'coins'], puck: ['puck-save', 'coins'], pong: ['pong-save', 'coins'], cub: ['cub-save', 'coins'], drift: ['drift-save', 'coins'], scoot: ['scoot-save', 'coins'], swirl: ['swirl-save', 'coins'] };
  const day = d => { const x = d || new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
  function state() { const o = load(), today = day(), y = new Date(); y.setDate(y.getDate() - 1); const yest = day(y);
    if (o.last === today) return { claimed: true, streak: o.streak || 1 };
    const streak = o.last === yest ? (o.streak % 7) + 1 : 1; return { claimed: false, streak }; }
  const css = `.dg-btn{position:relative}.dg-btn i{position:absolute;top:2px;right:2px;width:10px;height:10px;border-radius:50%;background:#ff3b4e;box-shadow:0 0 0 2px #000;animation:dgp 1s ease-in-out infinite}@keyframes dgp{50%{transform:scale(1.3)}}
.dg{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.dg .bx{width:min(420px,100%);max-height:92vh;overflow:auto;border-radius:26px;padding:20px 16px;background:linear-gradient(180deg,#2a1a5a,#14102e);color:#fff;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.6),inset 0 0 0 1px rgba(255,255,255,.12);font-family:inherit}
.dg h3{margin:0;font-size:24px}.dg p{margin:6px 0 12px;opacity:.85;font-weight:700;font-size:14px}
.dg .days{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin:8px 0 14px;direction:ltr}
.dg .d{border-radius:12px;padding:6px 2px;background:rgba(255,255,255,.08);font-size:11px;font-weight:800;display:flex;flex-direction:column;align-items:center;gap:2px}.dg .d b{font-size:16px}.dg .d.done{background:rgba(80,220,120,.25)}.dg .d.now{background:linear-gradient(180deg,#ffd84a,#ff8a1f);color:#3a1a00;transform:scale(1.08);box-shadow:0 0 18px rgba(255,200,60,.6)}.dg .d.big{grid-column:span 1}
.dg .chest{font-size:84px;line-height:1;margin:6px 0;cursor:pointer;animation:dgs 1.1s ease-in-out infinite;filter:drop-shadow(0 10px 18px rgba(255,190,60,.45))}@keyframes dgs{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg) scale(1.06)}}
.dg .chest.open{animation:dgo .6s ease-out forwards}@keyframes dgo{50%{transform:scale(1.35)}100%{transform:scale(1)}}
.dg .amt{font-size:40px;font-weight:900;color:#ffd84a;text-shadow:0 0 20px rgba(255,200,60,.7);margin:4px 0}
.dg .gl{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 12px}
.dg .g{border-radius:14px;overflow:hidden;background:#000;position:relative;aspect-ratio:16/11;border:2px solid transparent;padding:0;cursor:pointer}.dg .g img{width:100%;height:100%;object-fit:cover;display:block}.dg .g span{position:absolute;left:0;right:0;bottom:0;padding:3px 4px;font-size:11px;font-weight:800;background:linear-gradient(0deg,rgba(0,0,0,.85),transparent);color:#fff;text-align:center}
.dg .g:active{transform:scale(.95)}
.dg .btn2{height:50px;min-width:180px;padding:0 22px;border-radius:999px;border:0;font:inherit;font-weight:900;font-size:18px;color:#3a1a00;background:linear-gradient(180deg,#ffe27a,#ffb01a);box-shadow:0 5px 0 #b86a00;cursor:pointer}
.dg .x{background:rgba(255,255,255,.12);color:#fff;box-shadow:none;font-size:15px;height:42px;min-width:120px;margin-top:8px}
.dg .cf{position:fixed;width:9px;height:13px;border-radius:2px;pointer-events:none;z-index:201;animation:dgc 1.1s ease-out forwards}@keyframes dgc{to{transform:translate(var(--dx),var(--dy)) rotate(var(--r));opacity:0}}`;
  function tone(f, d, v) { try { const A = window.__dgAC || (window.__dgAC = new (window.AudioContext || window.webkitAudioContext)()); const o = A.createOscillator(), g = A.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v || .08, A.currentTime); g.gain.exponentialRampToValueAtTime(.0001, A.currentTime + d); o.connect(g).connect(A.destination); o.start(); o.stop(A.currentTime + d + .05); } catch (e) { } }
  function confetti(n) { const cols = ['#ffd84a', '#ff5a8a', '#5ab0ff', '#7aff9a', '#c87aff']; for (let k = 0; k < n; k++) { const d = document.createElement('i'); d.className = 'cf'; const a = Math.random() * Math.PI * 2, r = 80 + Math.random() * 160; d.style.left = innerWidth / 2 + 'px'; d.style.top = innerHeight * .4 + 'px'; d.style.background = cols[k % 5]; d.style.setProperty('--dx', Math.cos(a) * r + 'px'); d.style.setProperty('--dy', Math.sin(a) * r + 80 + 'px'); d.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg'); document.querySelector('.dg').appendChild(d); setTimeout(() => d.remove(), 1100); } }
  function games() { const list = (typeof GAMES !== 'undefined' ? GAMES : []).filter(g => WALLET[g.id]); return list; }
  function credit(id, amt) { const [k, f] = WALLET[id]; let o = {}; try { o = JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { } o[f] = (o[f] || 0) + amt; try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) { } return o[f]; }
  function open(auto) { const st = state(); const wrap = document.createElement('div'); wrap.className = 'dg'; document.body.appendChild(wrap); const close = () => { wrap.remove(); dot(); };
    wrap.onclick = e => { if (e.target === wrap) close(); };
    const daysHTML = REW.map((r, i) => `<div class="d ${i + 1 < st.streak || (st.claimed && i + 1 === st.streak) ? 'done' : ''} ${!st.claimed && i + 1 === st.streak ? 'now' : ''}"><small>${TL('יום', 'Day')} ${i + 1}</small><b>${i === 6 ? '👑' : '🪙'}</b>${r}</div>`).join('');
    if (st.claimed) { wrap.innerHTML = `<div class="bx"><h3>🎁 ${TL('המתנה היומית', 'Daily gift')}</h3><div class="days">${daysHTML}</div><p>${TL('כבר קיבלתם את המתנה של היום. חזרו מחר כדי להמשיך את הרצף! 🔥', 'You already got today’s gift. Come back tomorrow to keep your streak! 🔥')}</p><button class="btn2 x">${TL('סגירה', 'Close')}</button></div>`; wrap.querySelector('.x').onclick = close; return; }
    const amt = REW[st.streak - 1];
    wrap.innerHTML = `<div class="bx"><h3>🎁 ${TL('המתנה היומית', 'Daily gift')}</h3><p>${TL('נכנסים כל יום – והמתנה גדלה! רצף של 7 ימים = 👑', 'Come back every day and the gift grows! A 7-day streak = 👑')}</p><div class="days">${daysHTML}</div><div class="chest">🎁</div><p>${TL('לחצו על המתנה לפתיחה', 'Tap the gift to open')}</p></div>`;
    const ch = wrap.querySelector('.chest'); ch.onclick = () => { ch.classList.add('open'); ch.textContent = st.streak === 7 ? '👑' : '💰'; [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .25), i * 90)); confetti(40);
      setTimeout(() => { const bx = wrap.querySelector('.bx'); bx.innerHTML = `<h3>🎉 ${TL('יום', 'Day')} ${st.streak}!</h3><div class="amt">🪙 ${amt}</div><p>${TL('לאיזה משחק לשלוח את המטבעות?', 'Which game gets the coins?')}</p><div class="gl">${games().map(g => `<button class="g" data-id="${g.id}"><img src="${g.art}" alt=""><span>${g.name}</span></button>`).join('')}</div>`;
        bx.querySelector('.gl').onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; const id = b.dataset.id, g = games().find(x => x.id === id); const tot = credit(id, amt); save({ last: day(), streak: st.streak }); tone(1046, .2); tone(1568, .3);
          bx.innerHTML = `<h3>✅ ${TL('נשלח!', 'Sent!')}</h3><div class="amt">🪙 +${amt}</div><p>${g ? g.name : ''} · ${TL('יש לכם עכשיו', 'You now have')} ${tot}</p><p>${TL('חזרו מחר למתנה גדולה יותר 🔥', 'Come back tomorrow for a bigger gift 🔥')}</p><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn2 x" id="dgC">${TL('סגירה', 'Close')}</button><button class="btn2" id="dgP">▶ ${TL('לשחק', 'Play')}</button></div>`;
          bx.querySelector('#dgC').onclick = close; bx.querySelector('#dgP').onclick = () => { close(); location.href = id + '.html'; }; confetti(26); }; }, 650); }; }
  function dot() { const b = document.getElementById('dgBtn'); if (b) b.querySelector('i').hidden = state().claimed; }
  function init() { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const nav = document.getElementById('langBtn'); if (nav) { const b = document.createElement('button'); b.className = 'ibtn dg-btn'; b.id = 'dgBtn'; b.setAttribute('aria-label', 'Daily gift'); b.innerHTML = '🎁<i></i>'; nav.parentNode.insertBefore(b, nav); b.onclick = () => open(false); }
    dot(); // auto-open once a day, after the intro is gone
    if (!state().claimed) { const tryOpen = () => { const intro = document.getElementById('intro'); if (intro && !intro.hidden) return setTimeout(tryOpen, 700); if (!document.querySelector('.dg')) open(true); }; setTimeout(tryOpen, 1500); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__daily = { open, state, credit };
})();
