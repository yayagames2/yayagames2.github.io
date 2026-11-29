// Offline leaderboard for Offline Arcade games: local rivals + the player's own scores (stored on this device only)
import { $, T } from './kit.js';

const CSS = `.oab-nm{background:linear-gradient(180deg,#fff6d8,#ffe9b0);border-radius:16px;padding:10px;margin:0 0 12px;text-align:center}.oab-nm .t{font-weight:900;color:#7a4a00;margin-bottom:8px;font-size:15px}.oab-in{display:flex;gap:8px}.oab-in input{flex:1;min-width:0;height:46px;border-radius:14px;border:2px solid #ffc94a;padding:0 12px;font:inherit;font-weight:800;font-size:17px;color:#1c2240;background:#fff;user-select:text;-webkit-user-select:text}.oab-in .btn{height:46px;padding:0 16px}
.oab-c{width:min(400px,100%);display:flex;flex-direction:column;gap:10px;max-height:88vh;color:#1c2240}.oab-l{list-style:none;margin:0;padding:0;overflow-y:auto;display:flex;flex-direction:column;gap:5px}
.oab-l li{display:grid;grid-template-columns:34px 30px 1fr auto;align-items:center;gap:6px;padding:8px 10px;border-radius:14px;background:#f0f4f8;font-weight:800;text-align:start}.oab-l .r{font-weight:900;color:#5a6a7a;text-align:center}.oab-l .a{font-size:20px}.oab-l .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.oab-l b{direction:ltr;font-weight:900;white-space:nowrap}
.oab-l li.g1{background:linear-gradient(90deg,#ffe58a,#fff3c4)}.oab-l li.g2{background:linear-gradient(90deg,#e4e9f0,#f4f7fa)}.oab-l li.g3{background:linear-gradient(90deg,#f3cfa8,#fbe8d6)}.oab-l li.me{outline:3px solid #ff9a1a;background:#fff2d6}.oab-l li.gap{display:block;background:none;text-align:center;padding:0;color:#9aa}
.oab-note{margin:0;font-size:12px;color:#7a8698;font-weight:700}`;

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* opts: { S, A, rivals: [[name, emoji, score]], fmt(score) -> text, mine?() -> score (single "best" row mode), minScore } */
export function makeBoard(opts) {
  const { S, A } = opts; const fmt = opts.fmt || (s => s.toLocaleString('en-US'));
  if (!document.getElementById('oab-css')) { const st = document.createElement('style'); st.id = 'oab-css'; st.textContent = CSS; document.head.appendChild(st); }
  const sh = document.createElement('div'); sh.className = 'sheet'; sh.hidden = true; sh.style.zIndex = 25;
  sh.innerHTML = `<div class="card oab-c"><h3>🏆 ${T('טבלת דירוג', 'Leaderboard')}</h3><ol class="oab-l"></ol><p class="oab-note"></p><button class="btn pri oab-x">${T('סגירה', 'Close')}</button></div>`; document.body.appendChild(sh);
  const list = sh.querySelector('.oab-l'); sh.querySelector('.oab-x').onclick = () => { sh.hidden = true; }; sh.onclick = e => { if (e.target === sh) sh.hidden = true; };
  const tone = () => { try { A && A.tone(880, .1, 'triangle', .07); A && A.tone(1320, .16, 'triangle', .06, .1); } catch (e) { } };
  const rivals = () => (typeof opts.rivals === 'function' ? opts.rivals() : opts.rivals).map(([n, a, s]) => ({ n, a, s }));
  function all() { let mine; if (opts.mine) { const s = opts.mine(); mine = s > 0 ? [{ n: S.name || T('אני', 'Me'), a: '⭐', s, me: 1, id: 1 }] : []; } else mine = (S.lb || []).map(e => ({ n: e.n, a: '⭐', s: e.s, me: 1, id: e.t })); return [...rivals(), ...mine].sort((x, y) => y.s - x.s); }
  const rankOf = sc => all().filter(e => e.s > sc).length + 1;
  function show(hiId) { const b = all(); let ix = b.findIndex(e => e.me && (hiId ? e.id === hiId : true));
    const row = (e, i) => `<li class="${i < 3 ? 'g' + (i + 1) : ''}${e.me ? ' me' : ''}${e.me && e.id === hiId ? ' hi' : ''}"><span class="r">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span><span class="a">${e.a}</span><span class="n">${esc(e.n)}</span><b>${fmt(e.s)}</b></li>`;
    let html = b.slice(0, 15).map(row).join(''); if (ix >= 15) html += `<li class="gap">⋯</li>` + row(b[ix], ix); list.innerHTML = html;
    sh.querySelector('.oab-note').textContent = opts.mine && !S.name ? T('כדי להופיע עם השם שלכם – סיימו שלב ושמרו שם', 'Finish and save your name to appear with it') : ''; sh.hidden = false;
    const me = list.querySelector('.hi') || list.querySelector('.me'); if (me) setTimeout(() => me.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80); }
  /* name box inside an end card: put it before the card's button row */
  let box = null, pend = 0;
  function offer(card, score) { if (!box) { box = document.createElement('div'); box.className = 'oab-nm'; box.innerHTML = `<div class="t"></div><div class="oab-in"><input maxlength="14" autocomplete="off" enterkeyhint="done"><button class="btn pri"></button></div>`;
      const inp = box.querySelector('input'); inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); inp.blur(); save(); } }); inp.addEventListener('keyup', e => e.stopPropagation()); box.querySelector('button').onclick = () => save(); }
    if (!score || score < (opts.minScore || 1)) { box.remove(); pend = 0; return; } pend = score; const r = opts.mine ? rivals().filter(e => e.s > score).length + 1 : rankOf(score);
    box.querySelector('.t').textContent = (r <= 3 ? '🏆 ' : '⭐ ') + T('מקום {r} בטבלה! כתבו את השם שלכם:', 'Rank #{r} on the board! Enter your name:').replace('{r}', Math.max(1, r));
    const inp = box.querySelector('input'); inp.value = S.name || ''; inp.placeholder = T('השם שלך', 'Your name'); box.querySelector('button').textContent = T('שמירה', 'Save');
    const rowEl = card.querySelector('.row'); card.insertBefore(box, rowEl || null); }
  function save(silent) { if (!pend || !box || !box.isConnected) return; const inp = box.querySelector('input'); const n = (inp.value || '').trim().slice(0, 14) || S.name || T('שחקן', 'Player'); S.name = n; const id = Date.now();
    if (!opts.mine) S.lb = [...(S.lb || []), { n, s: pend, t: id }].sort((a, b) => b.s - a.s).slice(0, 10); S.save(); pend = 0; box.remove(); if (!silent) { tone(); show(opts.mine ? 1 : id); } }
  /* call when leaving the end card: keeps the run if the player already has a name */
  function auto() { if (pend && box && box.isConnected && (S.name || box.querySelector('input').value.trim())) save(true); else if (box) box.remove(); pend = 0; }
  function chip(el) { if (!el) return; el.textContent = '🏆 ' + T('דירוג', 'Leaderboard'); el.onclick = () => { try { A && A.tone(700, .06, 'triangle', .05); } catch (e) { } show(); }; }
  return { show, offer, auto, chip, rankOf };
}
