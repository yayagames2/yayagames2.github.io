// Offline Arcade – adaptive soundtrack engine v2 (no audio files: everything is synthesized live)
// Songs have sections (verse / chorus / breakdown), seeded melodies with motifs and variations, real drum kits with fills,
// several instruments (steel drum, marimba, bells, ukulele, flute, synth, brass…) and an intensity level 0..3 the game can drive.
const mf = n => 440 * Math.pow(2, (n - 69) / 12);
const rngf = s => { let a = (s * 7919 + 13) >>> 0 || 1; return () => (a = (a * 16807) % 2147483647) / 2147483647; };

/* --- melody writer: 8-bar sections built from a 2-bar motif, answered and varied --- */
const RH = { calm: [[0, 4, 6, 8, 12], [0, 6, 8, 12], [0, 4, 8, 10, 12], [0, 3, 6, 8, 12, 14]], busy: [[0, 2, 4, 6, 8, 10, 12, 14], [0, 3, 6, 8, 10, 12, 14], [0, 2, 3, 6, 8, 11, 12, 14], [0, 4, 6, 7, 8, 10, 12]], bounce: [[0, 3, 6, 8, 11, 14], [0, 2, 6, 8, 10, 14], [0, 3, 4, 8, 11, 12]] };
function nearestIdx(scale, tone, from) { let best = 0, bd = 99; scale.forEach((n, i) => { const d = Math.abs(((n - tone) % 12 + 12) % 12); const dd = Math.min(d, 12 - d) + Math.abs(i - from) * .35; if (dd < bd) { bd = dd; best = i; } }); return best; }
function writeSection(sec, scale, style, seed) { const R = rngf(seed), rh = RH[style] || RH.calm, bars = [];
  const motif = []; for (let b = 0; b < 2; b++) { const r = rh[Math.floor(R() * rh.length)]; let idx = Math.floor(scale.length / 2); const bar = {}; for (const st of r) { if (st % 4 === 0) idx = nearestIdx(scale, sec.prog[b][Math.floor(R() * 3)] + 12, idx); else idx = Math.max(0, Math.min(scale.length - 1, idx + Math.floor(R() * 5) - 2)); bar[st] = [idx, R() < .25 ? 2 : 1]; } motif.push(bar); }
  for (let b = 0; b < 8; b++) { const src = motif[b % 2], bar = {}; const shift = b < 2 ? 0 : b < 4 ? (R() < .5 ? 2 : 1) : b < 6 ? 0 : -1;
    for (const k in src) { let [idx, len] = src[k]; idx = Math.max(0, Math.min(scale.length - 1, idx + shift)); if (+k % 4 === 0) idx = nearestIdx(scale, sec.prog[b][0] + 12 + (R() < .5 ? 4 : 0), idx); bar[k] = [scale[idx], len]; }
    if (b === 7) { const last = Math.max(...Object.keys(bar).map(Number)); for (const k of Object.keys(bar)) if (+k > 8) delete bar[k]; bar[8] = [scale[nearestIdx(scale, sec.prog[7][0] + 12, 3)], 3]; }
    if (b === 3 && R() < .6) { delete bar[14]; delete bar[12]; }
    bars.push(bar); }
  return bars; }

export function makeMusic2(A, S, THEMES) {
  for (const k in THEMES) { const th = THEMES[k]; th.form = th.form || ['A', 'A', 'B', 'A', 'B', 'B', 'C', 'A']; th.sec = th.sec || { A: { prog: th.prog } }; for (const sk in th.sec) { const s = th.sec[sk]; s.mel = writeSection(s, th.scale, th.style || 'calm', (th.seed || 1) * 31 + sk.charCodeAt(0)); s.mel2 = writeSection(s, th.scale, th.style || 'calm', (th.seed || 1) * 57 + sk.charCodeAt(0) + 7); } }
  let cur = null, lvl = 1, chain = null, muff = 0;
  function bus(AC, out) { if (!chain || chain.ctx !== AC) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 20000; f.Q.value = .7; const g = AC.createGain(); g.gain.value = 1; f.connect(g).connect(out); chain = { ctx: AC, f, g, out }; } return chain.f; }
  function seq(AC, out, nb, M) {
    const th = THEMES[cur]; if (!th) return; const sp = 60 / th.bpm / 4, B = bus(AC, out); if (M.t < AC.currentTime - .3) M.t = AC.currentTime + .05;
    const o = (f, t, d, type, v, lp, at = .005, det = 0, dst = B) => { const os = AC.createOscillator(), g = AC.createGain(); os.type = type; os.frequency.value = f; if (det) os.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * M.vol, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d); let n = os; if (lp) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; os.connect(fl); n = fl; } n.connect(g).connect(dst); os.start(t); os.stop(t + d + .05); return os; };
    const nz = (t, d, type, f, v, q = 1) => { const b = AC.createBufferSource(); b.buffer = nb; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = AC.createGain(); g.gain.setValueAtTime(v * M.vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); b.connect(fl).connect(g).connect(B); b.start(t, Math.random()); b.stop(t + d + .02); };
    const kick = (t, v = .22) => { const os = o(155, t, .24, 'sine', v); os.frequency.setValueAtTime(155, t); os.frequency.exponentialRampToValueAtTime(42, t + .2); nz(t, .02, 'highpass', 3000, v * .15); };
    const snare = (t, v = .1) => { nz(t, .14, 'bandpass', 1800, v, .7); nz(t, .08, 'highpass', 5000, v * .5); o(190, t, .07, 'triangle', v * .4); };
    const clap = (t, v = .09) => { for (let i = 0; i < 3; i++) nz(t + i * .011, .06, 'bandpass', 1300, v, 1.2); };
    const hat = (t, v = .02, open) => nz(t, open ? .14 : .03, 'highpass', 8500, v);
    const tom = (t, f, v = .12) => { const os = o(f, t, .25, 'sine', v); os.frequency.setValueAtTime(f, t); os.frequency.exponentialRampToValueAtTime(f * .55, t + .22); };
    const shaker = (t, v = .012) => nz(t, .05, 'bandpass', 7000, v, 2);
    const crash = (t, v = .05) => nz(t, 1.2, 'highpass', 6000, v);
    // instruments
    const INS = {
      steel: (n, t, d, v) => { const f = mf(n); o(f, t, .55, 'sine', v); o(f * 2.01, t, .3, 'sine', v * .45); o(f * 3.98, t, .14, 'sine', v * .2); o(f * .5, t, .2, 'sine', v * .15); },
      marimba: (n, t, d, v) => { const f = mf(n); o(f, t, .5, 'sine', v); o(f * 3.93, t, .07, 'sine', v * .3); o(f * 9.2, t, .02, 'sine', v * .08); },
      bell: (n, t, d, v) => { const f = mf(n); o(f, t, 1.4, 'sine', v); o(f * 2.76, t, .5, 'sine', v * .3); o(f * 5.4, t, .2, 'sine', v * .12); },
      kalimba: (n, t, d, v) => { const f = mf(n); o(f, t, .45, 'triangle', v); o(f * 3, t, .09, 'sine', v * .25); },
      pluck: (n, t, d, v) => { const f = mf(n); o(f, t, .35, 'triangle', v, 2400); o(f * 2, t, .12, 'sawtooth', v * .12, 3000); nz(t, .015, 'bandpass', 3000, v * .2); },
      flute: (n, t, d, v) => { const f = mf(n), os = o(f, t, d + .15, 'sine', v, 0, .05); const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 5.5; lg.gain.value = f * .006; l.connect(lg).connect(os.frequency); l.start(t); l.stop(t + d + .2); o(f * 2, t, d, 'sine', v * .12, 0, .06); nz(t, .08, 'bandpass', f * 2, v * .15, 3); },
      synth: (n, t, d, v) => { const f = mf(n); o(f, t, d, 'sawtooth', v * .55, 2600, .01, -8); o(f, t, d, 'sawtooth', v * .55, 2600, .01, 8); o(f / 2, t, d, 'square', v * .2, 1200); },
      chip: (n, t, d, v) => { const f = mf(n); o(f, t, d, 'square', v * .6, 3400, .005); o(f * 2, t, d * .5, 'triangle', v * .2); },
      brass: (n, t, d, v) => { const f = mf(n); const os = AC.createOscillator(), g = AC.createGain(), fl = AC.createBiquadFilter(); os.type = 'sawtooth'; os.frequency.value = f; fl.type = 'lowpass'; fl.frequency.setValueAtTime(500, t); fl.frequency.linearRampToValueAtTime(2600, t + .06); fl.frequency.exponentialRampToValueAtTime(1100, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * M.vol, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + d + .1); os.connect(fl).connect(g).connect(B); os.start(t); os.stop(t + d + .15); },
      organ: (n, t, d, v) => { const f = mf(n); o(f, t, d, 'sine', v, 0, .01); o(f * 2, t, d, 'sine', v * .5, 0, .01); o(f * 3, t, d, 'sine', v * .25, 0, .01); },
      whistle: (n, t, d, v) => { const f = mf(n + 12); const os = o(f, t, d + .1, 'sine', v * .8, 0, .03); os.frequency.setValueAtTime(f * .97, t); os.frequency.linearRampToValueAtTime(f, t + .05); },
    };
    const play = (ins, n, t, d, v) => (INS[ins] || INS.pluck)(n, t, d, v);
    while (M.t < AC.currentTime + .22) {
      const st = M.step % 16, barAll = Math.floor(M.step / 16), secI = Math.floor(barAll / 8) % th.form.length, bar = barAll % 8, cyc = Math.floor(barAll / (8 * th.form.length));
      const skey = th.form[secI], sec = th.sec[skey] || th.sec.A, ch = sec.prog[bar], L = lvl, brk = skey === 'C', swing = th.swing ? (st % 2 ? sp * th.swing : 0) : 0, t = M.t + swing;
      const secStart = bar === 0 && st === 0, lastBar = bar === 7;
      if (secStart && L >= 2 && !brk) crash(t, .045);
      // pad
      if (st === 0 && th.pad !== 'none') { const d = sp * 16; for (const n of ch) { const p = th.pad;
          if (p === 'glass') { o(mf(n + 12), t, d, 'sine', .015, 0, .4); o(mf(n + 24), t, d * .6, 'triangle', .005, 0, .3); }
          else if (p === 'strings') { o(mf(n), t, d, 'sawtooth', .009, 900 + L * 250, .5, -9); o(mf(n), t, d, 'sawtooth', .009, 900 + L * 250, .5, 9); }
          else if (p === 'warm') { o(mf(n), t, d, 'triangle', .018, 1200, .5); o(mf(n + 12), t, d, 'sine', .009, 0, .5); }
          else if (p === 'organ') { o(mf(n), t, d, 'sine', .012, 0, .2); o(mf(n + 12), t, d, 'sine', .006, 0, .2); }
          else { o(mf(n + 12), t, d, 'triangle', .013, 1600, .35); o(mf(n), t, d, 'sine', .011, 0, .35); } } }
      // rhythm guitar / ukulele strum or arpeggio texture
      if (th.strum && L >= 1 && !brk && [2, 6, 10, 14].includes(st)) for (let i = 0; i < 3; i++) INS.pluck(ch[i] + 12, t + i * .012, .2, .018);
      if (th.arp && (L >= 1 || brk)) { const ap = [0, 1, 2, 1, 2, 0, 1, 2][st % 8], every = L >= 3 ? 1 : 2; if (st % every === 0) play(th.arp, ch[ap] + 24 + (st >= 8 && cyc % 2 ? 12 : 0), t, sp * 2, (th.arpV || .02) * (brk ? 1.3 : 1)); }
      // bass
      if (L >= 1 && !(brk && bar < 6)) { const bt = th.bass, r = ch[0] - 12, nxt = (sec.prog[(bar + 1) % 8] || ch)[0] - 12;
        if (bt === 'soft' && st % 8 === 0) o(mf(r), t, sp * 7, 'sine', .07);
        if (bt === 'pluck' && [0, 6, 8, 14].includes(st)) { o(mf(r), t, sp * 2.5, 'triangle', .08); o(mf(r + 12), t, sp, 'sine', .02); }
        if (bt === 'bounce' && [0, 3, 6, 8, 10, 12, 14].includes(st)) o(mf(r + (st === 14 ? 7 : st === 6 ? 12 : 0)), t, sp * 1.2, 'square', .04, 700);
        if (bt === 'deep' && [0, 3, 8, 11].includes(st)) { o(mf(r), t, sp * 2.8, 'sine', .1); o(mf(r), t, sp * 1.2, 'triangle', .03, 500); }
        if (bt === 'drive' && st % 2 === 0) o(mf(r + (st % 8 === 6 ? 12 : 0)), t, sp * 1.6, 'sawtooth', .035, 500 + L * 120);
        if (bt === 'reggae' && [2, 6, 10, 14].includes(st)) { o(mf(r + (st === 14 ? 7 : 0)), t, sp * 1.8, 'sine', .09); o(mf(r), t, sp, 'triangle', .02, 600); }
        if (bt === 'walk' && st % 4 === 0) { const w = [0, 4, 7, 9][st / 4]; o(mf(r + (st === 12 ? (nxt - r > 0 ? nxt - r - 1 : 9) : w)), t, sp * 3.5, 'triangle', .07, 900); }
        if (bt === 'tuba' && st % 4 === 0) o(mf(r + (st % 8 ? 7 : 0)), t, sp * 2.5, 'sawtooth', .04, 600); }
      // drums
      const dr = brk ? (bar >= 6 && L >= 2 ? 'build' : 'none') : th.drums;
      if (dr !== 'none' && L >= 1) {
        if (dr === 'light') { if (st === 0 || st === 10) kick(t, .13); if (st === 4 || st === 12) nz(t, .08, 'highpass', 5000, .04); if (st % 2 === 0) hat(t, .013); }
        if (dr === 'pop') { if (st === 0 || st === 8 || (L >= 3 && st === 10)) kick(t, .2); if (st === 4 || st === 12) (th.clap ? clap(t) : snare(t)); if (L >= 2) { if (st % 2 === 0) hat(t, st % 4 === 2 ? .024 : .014, L >= 3 && st === 14); } }
        if (dr === 'dembow') { if (st === 0 || st === 8) kick(t, .2); if ([3, 6, 11, 14].includes(st)) snare(t, .08); if (L >= 2 && st % 2 === 0) hat(t, .016); if (L >= 2) shaker(t + sp * .5, .01); }
        if (dr === 'bounce') { if (st % 4 === 0) kick(t, .18); if (st === 4 || st === 12) clap(t, .08); if (st % 2) hat(t, .018); }
        if (dr === 'tribal') { if (st === 0 || st === 7 || st === 10) tom(t, 110); if (st === 4 || st === 12) tom(t, 180, .1); if (st % 2 === 0) shaker(t, .02); if (st === 14) tom(t, 240, .08); }
        if (dr === 'rock' || dr === 'boss') { if (st === 0 || st === 8 || st === 10 || (dr === 'boss' && st % 4 === 0)) kick(t, .2); if (st === 4 || st === 12) snare(t, .12); hat(t, st % 2 ? .012 : .022); if (dr === 'boss' && st === 15) tom(t, 160); }
        if (dr === 'march') { if (st % 4 === 0) kick(t, .16); if (st % 4 === 2 || (st >= 12 && st % 2 === 0)) snare(t, .06); }
        if (dr === 'build') { if (st % (bar === 7 ? 1 : 2) === 0) snare(t, .03 + st * .004); if (st % 4 === 0) kick(t, .14); }
        if (lastBar && L >= 2 && dr !== 'build' && st >= 12) { if (th.drums === 'tribal') tom(t, 120 + (st - 12) * 40, .1); else snare(t, .05 + (st - 12) * .015); }
      }
      // melody: from intensity 2 (or always for themes marked lead:'always'); counter-melody at 3
      const lead = (L >= 2 || th.leadAlways) && !(brk && bar < 4), mel = (cyc % 2 && sec.mel2 && skey !== 'A') ? sec.mel2 : sec.mel, m = mel[bar][st];
      if (lead && m) { const d = sp * (m[1] * 2 + .5); play(th.lead, m[0] + (th.leadOct || 0), t, d, th.leadV || .03); if (L >= 3 && th.lead2) play(th.lead2, m[0] + (th.lead2Oct ?? -12), t + .01, d, (th.leadV || .03) * .5); }
      M.t += sp; M.step++;
    }
  }
  const api = {
    get kind() { return cur; },
    play(kind, l = 1) { if (S.mute) { cur = kind; return; } if (cur !== kind || !A.music.on) { cur = kind; A.stopMusic(); A.startMusic({ seq, bpm: THEMES[kind].bpm, vol: THEMES[kind].vol || .85 }); A.music.step = 0; } lvl = l; },
    level(l) { lvl = l; },
    stop() { cur = null; A.stopMusic(); },
    // underwater / muffled
    muffle(on) { muff = on ? 1 : 0; const c = chain; if (!c) return; const t = c.ctx.currentTime; c.f.frequency.cancelScheduledValues(t); c.f.frequency.setTargetAtTime(on ? 420 : 20000, t, on ? .05 : .25); c.g.gain.setTargetAtTime(on ? .75 : 1, t, .1); },
    // one-shot jingles on top of the music
    sting(kind) { const AC = A.ac && A.ac(); if (!AC) return; const t = AC.currentTime + .02; const o = (f, d, ty, v, t0 = 0) => { const os = AC.createOscillator(), g = AC.createGain(); os.type = ty; os.frequency.value = f; g.gain.setValueAtTime(0, t + t0); g.gain.linearRampToValueAtTime(v, t + t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t + t0 + d); os.connect(g).connect(AC.destination); os.start(t + t0); os.stop(t + t0 + d + .05); };
      if (S.mute) return;
      if (kind === 'win') { [[72, 0], [76, .12], [79, .24], [84, .36], [84, .62], [88, .74]].forEach(([n, d]) => { o(mf(n), .35, 'triangle', .09, d); o(mf(n) * 2, .2, 'sine', .03, d); }); o(mf(48), 1.1, 'sine', .08, .36); }
      if (kind === 'lose') [[67, 0], [63, .2], [60, .4], [55, .62]].forEach(([n, d]) => o(mf(n), .4, 'triangle', .08, d));
      if (kind === 'cp') [[79, 0], [84, .08], [88, .16]].forEach(([n, d]) => o(mf(n), .22, 'sine', .07, d));
      if (kind === 'splash') [[72, 0], [67, .1], [60, .2]].forEach(([n, d]) => o(mf(n), .25, 'sine', .05, d));
    },
  };
  return api;
}
// chord progression from names: P('F Dm Bb C') → triads around MIDI 45–60
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function P(s) { return s.trim().split(/\s+/).map(c => { const m = c.match(/^([A-G])([#b]?)(m?)(7?)$/); let r = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); r = ((r % 12) + 12) % 12; let root = 48 + r; if (root > 56) root -= 12; const ch = [root, root + (m[3] ? 3 : 4), root + 7]; if (m[4]) ch[2] = root + 10; return ch; }); }
// scale from key: S2('G', 'pent'|'major'|'minor'|'dorian'|'mpent', from MIDI octave)
const MODES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], pent: [0, 2, 4, 7, 9], mpent: [0, 3, 5, 7, 10], mixo: [0, 2, 4, 5, 7, 9, 10] };
export function SC(key, mode = 'pent', lo = 64, n = 9) { const r = NOTE[key[0]] + (key[1] === '#' ? 1 : key[1] === 'b' ? -1 : 0), iv = MODES[mode], out = []; for (let o = 0; out.length < n && o < 120; o += 12) for (const i of iv) { const v = 12 + r + i + o; if (v >= lo && out.length < n) out.push(v); } return out; }
