/* Offline Arcade – Pro unlock (one-time Google Play purchase "pro_unlock").
   Loaded by the hub (index.html). Games run in same-origin iframes and ask the hub:
     parent.OA_PRO.level(game, i)   – may the player start level/world i (0-based)?
     parent.OA_PRO.mode(game, name) – may the player open a Pro mode (career, duel…)?
     parent.OA_PRO.easy(game, d)    – may the player pick difficulty d (0 = easy)?
   Every call returns true when allowed; otherwise it opens the Pro sheet and returns false.
   Everything is stored on this device only. */
(function () {
  var CFG = {
    LAUNCH: '',          // public launch day (YYYY-MM-DD). Empty = not launched yet → everything stays free.
    FREE_MONTH: 30,      // everyone who installs in the first 30 days after launch = founder (Pro free forever)
    TRIAL: 7,            // later installs: 7 days with everything open
    SKU: 'pro_unlock', PRICE: '₪9.90',
    DAILY: 3,            // creative / free-play games: plays per day without Pro
    DAILY_MIN: 10,       // open-world games: minutes per day without Pro
    FREE: ['backgammon', 'checkers', 'snakes', 'dominoes', 'memory', 'solitaire', 'capy'],
    LEVELS: { splash: 2, ron: 5, zori: 2, jeti: 2, kibo: 3, jam: 8, spot: 6, liar: 6, chef: 6, claim: 4, cub: 2, mosaic: 3, claw: 1, brawl: 1, robo: 1,
      treasure: 10, sushi: 10, momo: 10, drift: 1, mud: 1, wave: 1, ski: 1, peep: 1 },
    MODES: { surf: ['career'], pong: ['career'], puck: ['career'], ski: ['career', 'duel', 'race'] },
    CHARS: { tiara: 2, cub: 1, ski: 2 },   // characters 0..n-1 free, the rest need Pro
    EASY: ['sudoku', 'four', 'mines'],
    TASTE: ['2048', 'sky', 'slime', 'cake', 'squishy', 'salon', 'swirl', 'case', 'tiara', 'crayon', 'pet', 'garage', 'dash', 'chase', 'helix', 'bowl', 'scoot', 'goal', 'rise', 'numx'],
    TIMED: ['yaya', 'nyc']
  };
  if (window.__OA_LAUNCH) CFG.LAUNCH = window.__OA_LAUNCH;   // test hook only
  var DAY = 864e5;
  function T(he, en) { var l = window.OA_LANG || 'en'; return l === 'he' ? he : (window.OA_TR ? window.OA_TR(en) : en); }
  function g(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function s(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function ms(d) { var t = Date.parse((d || '') + 'T00:00:00'); return isNaN(t) ? NaN : t; }
  function first() { return g('oa-first') || today(); }

  function state() {
    if (g('oa-pro') === '1') return 'pro';
    var L = ms(CFG.LAUNCH); if (isNaN(L)) return 'open';
    if (ms(first()) < L + CFG.FREE_MONTH * DAY) return 'founder';
    if (Date.now() < ms(first()) + CFG.TRIAL * DAY) return 'trial';
    return 'free';
  }
  function full() { return state() !== 'free'; }
  function daysLeft() { return Math.max(0, Math.ceil((ms(first()) + CFG.TRIAL * DAY - Date.now()) / DAY)); }

  /* ---------- gates ---------- */
  function level(game, i) { if (full() || CFG.FREE.indexOf(game) >= 0 || !(game in CFG.LEVELS) || i < CFG.LEVELS[game]) return true; sheet('level'); return false; }
  function mode(game, m) { if (full() || !CFG.MODES[game] || CFG.MODES[game].indexOf(m) < 0) return true; sheet('mode'); return false; }
  function charLocked(game, i) { return !full() && (game in CFG.CHARS) && i >= CFG.CHARS[game]; }
  function char(game, i) { if (!charLocked(game, i)) return true; sheet('level'); return false; }
  function easy(game, d) { if (full() || CFG.EASY.indexOf(game) < 0 || !d) return true; sheet('level'); return false; }
  function tasteLog() { var o = null; try { o = JSON.parse(g('oa-taste') || 'null'); } catch (e) { } if (!o || o.day !== today()) o = { day: today(), n: {}, m: {} }; return o; }
  function canOpen(game) {               // hub calls this before opening a game
    if (full() || CFG.TASTE.indexOf(game) < 0) return true;
    var o = tasteLog(); if ((o.n[game] || 0) >= CFG.DAILY) { sheet('taste'); return false; }
    o.n[game] = (o.n[game] || 0) + 1; s('oa-taste', JSON.stringify(o)); return true;
  }
  function playsLeft(game) { if (full() || CFG.TASTE.indexOf(game) < 0) return -1; return Math.max(0, CFG.DAILY - (tasteLog().n[game] || 0)); }
  function minutesLeft(game) { if (full() || CFG.TIMED.indexOf(game) < 0) return -1; return Math.max(0, CFG.DAILY_MIN - (tasteLog().m[game] || 0)); }
  function useMinute(game) { var o = tasteLog(); o.m[game] = (o.m[game] || 0) + 1; s('oa-taste', JSON.stringify(o)); return minutesLeft(game); }

  /* ---------- Google Play billing (Digital Goods API inside the Play-installed app) ---------- */
  var svc = null;
  function service() {
    if (svc) return Promise.resolve(svc);
    if (!('getDigitalGoodsService' in window)) return Promise.reject(new Error('nodg'));
    return window.getDigitalGoodsService('https://play.google.com/billing').then(function (x) { if (!x) throw new Error('nodg'); svc = x; return x; });
  }
  // Purchases are verified + acknowledged by our Cloudflare function (/api/ack). Google only lists purchases that are still valid,
  // so a refunded / canceled purchase disappears and Pro is removed on the next online start.
  function ack(x, token) { if (!token) return Promise.resolve(false); return fetch('/api/ack', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: token, sku: CFG.SKU }) }).then(function (r) { return r.json(); }).then(function (j) { return !!(j && j.ok); }).catch(function () { return null; }); }
  function sync() {                       // on start (when online): acknowledge pending purchases and confirm / restore / revoke Pro
    var X;
    return service().then(function (x) { X = x; return x.listPurchases(); }).then(function (list) {
      var mine = (list || []).filter(function (p) { return p.itemId === CFG.SKU; });
      mine.forEach(function (p) { ack(X, p.purchaseToken); });
      return mine.length > 0;
    }).then(function (own) {
      if (own) s('oa-pro', '1'); else if (g('oa-pro') === '1') { try { localStorage.removeItem('oa-pro'); } catch (e) { } }
      refresh(); return own;
    }).catch(function () { return null; });
  }
  function price() {
    return service().then(function (x) { return x.getDetails([CFG.SKU]); }).then(function (d) {
      var p = d && d[0] && d[0].price; if (!p) return CFG.PRICE;
      try { return new Intl.NumberFormat(document.documentElement.lang || undefined, { style: 'currency', currency: p.currency }).format(+p.value); } catch (e) { return CFG.PRICE; }
    }).catch(function () { return CFG.PRICE; });
  }
  function buy() {
    if (!navigator.onLine) { msg(T('צריך אינטרנט כדי לקנות – אפשר לקנות לפני הטיסה 🙂', 'You need internet to buy – you can buy before the flight 🙂')); return; }
    if (!window.PaymentRequest) { msg(T('הרכישה זמינה באפליקציה מ-Google Play', 'Purchases are available in the Google Play app')); return; }
    service().then(function () {
      var req = new PaymentRequest([{ supportedMethods: 'https://play.google.com/billing', data: { sku: CFG.SKU } }],
        { total: { label: 'Total', amount: { currency: 'USD', value: '0' } } });
      return req.show();
    }).then(function (res) {
      var tok = res.details && res.details.purchaseToken; s('oa-pro', '1');
      return ack(null, tok).then(function () { return res.complete('success'); }).then(function () { close(); refresh(); thanks(); setTimeout(sync, 4000); });
    }).catch(function (e) {
      if (e && e.message === 'nodg') msg(T('הרכישה זמינה באפליקציה מ-Google Play', 'Purchases are available in the Google Play app'));
      else sync().then(function (own) { if (own) { close(); thanks(); } });
    });
  }
  function restore() {
    if (!navigator.onLine) { msg(T('צריך אינטרנט כדי לשחזר רכישה', 'You need internet to restore a purchase')); return; }
    sync().then(function (own) {
      if (own) { close(); thanks(); } else if (own === false) msg(T('לא נמצאה רכישה בחשבון Google הזה', 'No purchase found on this Google account'));
      else msg(T('הרכישה זמינה באפליקציה מ-Google Play', 'Purchases are available in the Google Play app'));
    });
  }

  /* ---------- UI ---------- */
  var css = '#oaPro{position:fixed;inset:0;z-index:9000;background:rgba(10,6,30,.72);display:grid;place-items:center;padding:18px;font-family:inherit}#oaPro[hidden]{display:none}' +
    '#oaPro .pc{background:linear-gradient(180deg,#2b1d6b,#140f2e);color:#fff;border:2px solid #ffb547;border-radius:26px;max-width:360px;width:100%;padding:22px 20px 18px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.5);max-height:92vh;overflow:auto}' +
    '#oaPro h2{margin:2px 0 4px;font-size:26px;font-weight:900;color:#ffcf5a}#oaPro .ps{opacity:.9;font-weight:700;margin:0 0 12px;line-height:1.4}' +
    '#oaPro ul{list-style:none;padding:0;margin:0 0 14px;text-align:start;display:grid;gap:7px;font-weight:700;font-size:15px}' +
    '#oaPro button{all:unset;cursor:pointer;display:block;box-sizing:border-box;width:100%;text-align:center;border-radius:999px;padding:13px 16px;font-weight:900;margin-top:8px}' +
    '#oaPro .pb{background:linear-gradient(180deg,#ffd45a,#ff8a1f);color:#2a1600;font-size:19px;box-shadow:0 4px 0 #b85a00}#oaPro .pr{background:rgba(255,255,255,.12);font-size:14px}#oaPro .pn{opacity:.75;font-size:14px;padding:8px}' +
    '#oaPro .pq{font-size:30px;font-weight:900;margin:10px 0}#oaPro input{all:unset;box-sizing:border-box;width:120px;background:#fff;color:#140f2e;border-radius:14px;padding:10px;font-size:24px;font-weight:900;text-align:center}' +
    '#oaPro .pm{min-height:20px;font-weight:800;color:#ffd0a0;margin-top:8px;font-size:14px}' +
    '#oaBadge{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;background:rgba(255,200,80,.16);border:1.5px solid rgba(255,200,80,.6);color:#ffd77a;border-radius:999px;padding:5px 12px;font-weight:900;font-size:13px;white-space:nowrap}' +
    '#oaBadge.pro{background:rgba(255,215,90,.2);color:#ffe08a}#oaBadge[hidden]{display:none}';
  var el = null, why = '', cssOn = false;
  function addCss() { if (cssOn) return; cssOn = true; var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }
  function build() {
    if (el) return el;
    addCss();
    el = document.createElement('div'); el.id = 'oaPro'; el.hidden = true; el.setAttribute('dir', window.OA_RTL ? 'rtl' : 'ltr');
    el.addEventListener('click', function (e) { if (e.target === el) close(); });
    document.body.appendChild(el); return el;
  }
  function head() {
    if (why === 'level') return T('השלב הבא פתוח ב-Pro', 'The next level is in Pro');
    if (why === 'mode') return T('המצב הזה פתוח ב-Pro', 'This mode is in Pro');
    if (why === 'taste') return T('נגמרו המשחקים להיום', 'That’s all for today');
    if (why === 'time') return T('נגמר הזמן להיום', 'Time’s up for today');
    if (why === 'warn') return T('הניסיון החינמי נגמר בקרוב', 'Your free trial ends soon');
    return T('פותחים את הכל', 'Unlock everything');
  }
  function sheet(reason) {
    why = reason || ''; build();
    var sub = why === 'taste' ? T('מחר יש עוד – או לפתוח הכל עכשיו ולשחק בלי הגבלה', 'More tomorrow – or unlock everything now and play without limits')
      : why === 'time' ? T('מחר יש עוד 10 דקות – או לפתוח הכל עכשיו', '10 more minutes tomorrow – or unlock everything now')
      : why === 'warn' ? T('טסים בקרוב? כדאי לפתוח עכשיו, כשיש אינטרנט', 'Flying soon? Unlock now, while you have internet')
      : T('כל המשחקים, כל השלבים, כל הפריטים – לתמיד', 'Every game, every level, every item – forever');
    el.innerHTML = '<div class="pc"><div style="font-size:44px">👑</div><h2>' + head() + '</h2><p class="ps">' + sub + '</p>' +
      '<ul><li>🎮 ' + T('כל 50+ המשחקים פתוחים', 'All 50+ games unlocked') + '</li><li>✈️ ' + T('עובד בלי אינטרנט – גם בטיסה', 'Works offline – even on a flight') + '</li>' +
      '<li>🚫 ' + T('בלי פרסומות ובלי מנוי', 'No ads, no subscription') + '</li><li>✨ ' + T('כל משחק חדש שנוסיף – כלול', 'Every new game we add – included') + '</li></ul>' +
      '<button class="pb" id="oaBuy">' + T('לפתוח הכל – ', 'Unlock all – ') + '<span id="oaPrice">' + CFG.PRICE + '</span></button>' +
      '<div style="font-size:12px;opacity:.75;margin-top:6px">' + T('תשלום חד־פעמי', 'One-time payment') + '</div>' +
      '<button class="pr" id="oaRestore">' + T('כבר קניתי – שחזור רכישה', 'Already bought – restore purchase') + '</button>' +
      '<button class="pn" id="oaLater">' + T('לא עכשיו', 'Not now') + '</button><div class="pm" id="oaMsg"></div></div>';
    el.hidden = false;
    price().then(function (p) { var x = document.getElementById('oaPrice'); if (x) x.textContent = p; });
    document.getElementById('oaBuy').onclick = function () { gate(buy); };
    document.getElementById('oaRestore').onclick = restore;
    document.getElementById('oaLater').onclick = close;
  }
  function gate(then) {                    // parent gate – keeps little kids from buying by accident
    var a = 3 + Math.floor(Math.random() * 6), b = 4 + Math.floor(Math.random() * 6);
    el.innerHTML = '<div class="pc"><div style="font-size:40px">👨‍👩‍👧</div><h2>' + T('רק להורים', 'Grown-ups only') + '</h2><p class="ps">' + T('כמה זה', 'What is') + '</p>' +
      '<div class="pq" dir="ltr">' + a + ' × ' + b + ' = ?</div><input id="oaAns" inputmode="numeric" maxlength="3" autocomplete="off">' +
      '<button class="pb" id="oaOk">' + T('המשך', 'Continue') + '</button><button class="pn" id="oaBack">' + T('ביטול', 'Cancel') + '</button><div class="pm" id="oaMsg"></div></div>';
    var inp = document.getElementById('oaAns'); setTimeout(function () { try { inp.focus(); } catch (e) { } }, 50);
    document.getElementById('oaOk').onclick = function () { if (+inp.value === a * b) { sheet(why); then(); } else { msg(T('לא נכון – נסו שוב', 'Not quite – try again')); inp.value = ''; } };
    document.getElementById('oaBack').onclick = function () { sheet(why); };
  }
  function thanks() {
    build(); el.innerHTML = '<div class="pc"><div style="font-size:50px">🎉</div><h2>' + T('תודה! הכל פתוח', 'Thank you! Everything is unlocked') + '</h2><p class="ps">' +
      T('תהנו מכל המשחקים – גם בלי אינטרנט', 'Enjoy every game – even offline') + '</p><button class="pb" id="oaOk">' + T('יאללה לשחק', 'Let’s play') + '</button></div>';
    el.hidden = false; document.getElementById('oaOk').onclick = close;
  }
  function msg(t) { var m = document.getElementById('oaMsg'); if (m) m.textContent = t; else { sheet(why); setTimeout(function () { msg(t); }, 0); } }
  function close() { if (el) el.hidden = true; }

  /* ---------- hub badge + once-a-day prompt ---------- */
  var badgeEl = null;
  function badge(node) { addCss(); badgeEl = node; node.onclick = function () { if (state() === 'pro' || state() === 'founder' || state() === 'open') return; sheet(''); }; refresh(); }
  function refresh() {
    if (!badgeEl) return; var st = state(); badgeEl.className = st === 'pro' || st === 'founder' ? 'pro' : '';
    badgeEl.hidden = st === 'open';
    badgeEl.textContent = st === 'pro' ? '👑 Pro' : st === 'founder' ? T('⭐ שחקן מייסד – Pro במתנה', '⭐ Founding player – Pro free')
      : st === 'trial' ? (daysLeft() === 1 ? T('🎁 יום אחרון חינם – הכל פתוח', '🎁 Last free day – everything open') : T('🎁 עוד ' + daysLeft() + ' ימים הכל פתוח', '🎁 ' + daysLeft() + ' days left – everything open'))
      : T('🔓 לפתוח הכל – ', '🔓 Unlock all – ') + CFG.PRICE;
  }
  function daily() {                       // call on the home screen only (never mid-game)
    var st = state(); if (st !== 'trial' && st !== 'free') return;
    if (g('oa-nag') === today()) return;
    var dl = daysLeft();
    if (st === 'trial' && dl > 2) return;  // during the trial: only near the end
    s('oa-nag', today()); setTimeout(function () { sheet(st === 'trial' ? 'warn' : ''); }, 1200);
  }

  window.OA_PRO = { cfg: CFG, state: state, full: full, daysLeft: daysLeft, level: level, mode: mode, easy: easy, char: char, charLocked: charLocked, canOpen: canOpen,
    playsLeft: playsLeft, minutesLeft: minutesLeft, useMinute: useMinute, sheet: sheet, badge: badge, refresh: refresh, daily: daily, sync: sync, restore: restore };
  if (navigator.onLine) setTimeout(sync, 2500);
})();
