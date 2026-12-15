// Spire Hop – original adaptive soundtrack (one theme per world + boss + title) and layered sound effects
const mf = n => 440 * Math.pow(2, (n - 69) / 12);

/* each theme: tempo, chord progression (8 bars), scale for melodies, instrument palette, groove */
const THEMES = {
  title: { bpm: 92, prog: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [57, 60, 64], [50, 53, 57], [52, 55, 59], [52, 56, 59]], scale: [69, 71, 72, 74, 76, 79, 81, 83, 84], lead: 'bell', pad: 'soft', drums: 'none', bass: 'soft', seed: 3 },
  ice: { bpm: 104, prog: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [57, 60, 64], [50, 53, 57], [52, 55, 59], [52, 56, 59]], scale: [69, 71, 72, 74, 76, 79, 81, 84, 86], lead: 'bell', pad: 'glass', drums: 'light', bass: 'pluck', seed: 11 },
  candy: { bpm: 124, prog: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62], [60, 64, 67], [52, 55, 59], [53, 57, 60], [55, 59, 65]], scale: [72, 74, 76, 79, 81, 84, 86, 88], lead: 'pulse', pad: 'soft', drums: 'bounce', bass: 'bounce', seed: 23 },
  jungle: { bpm: 108, prog: [[50, 53, 57], [48, 52, 55], [46, 50, 53], [48, 52, 55], [50, 53, 57], [53, 57, 60], [55, 58, 62], [52, 55, 59]], scale: [62, 64, 65, 67, 69, 72, 74, 76], lead: 'kalimba', pad: 'warm', drums: 'tribal', bass: 'deep', seed: 37 },
  sunset: { bpm: 120, prog: [[52, 55, 59], [48, 52, 55], [50, 53, 57], [47, 50, 54], [52, 55, 59], [55, 59, 62], [48, 52, 55], [47, 51, 54]], scale: [64, 66, 67, 69, 71, 74, 76, 79], lead: 'brass', pad: 'epic', drums: 'rock', bass: 'drive', seed: 41 },
  boss: { bpm: 140, prog: [[52, 55, 59], [53, 57, 60], [52, 55, 59], [50, 53, 57], [52, 55, 59], [53, 57, 60], [55, 58, 62], [52, 56, 59]], scale: [64, 65, 67, 69, 71, 72, 74, 76], lead: 'brass', pad: 'epic', drums: 'boss', bass: 'drive', seed: 59 },
};
function melody(th) { let a = th.seed * 7919 + 1; const R = () => (a = (a * 16807) % 2147483647) / 2147483647; const rh = [[0, 3, 6, 8, 10, 12, 14], [0, 2, 4, 6, 8, 12], [0, 4, 6, 7, 8, 11, 12, 14], [0, 3, 4, 8, 11, 12], [2, 4, 6, 8, 10, 12, 14]];
  const out = []; for (let b = 0; b < 8; b++) { const ch = th.prog[b], r = rh[b === 7 ? 1 : Math.floor(R() * rh.length)], bar = {}; let idx = Math.floor(th.scale.length / 2);
    for (const st of r) { if (st % 4 === 0) { const tone = ch[Math.floor(R() * 3)] + 12; let best = 0, bd = 99; th.scale.forEach((n, i) => { const d = Math.abs(((n - tone) % 12 + 12) % 12); const dd = Math.min(d, 12 - d) + Math.abs(i - idx) * .3; if (dd < bd) { bd = dd; best = i; } }); idx = best; } else idx = Math.max(0, Math.min(th.scale.length - 1, idx + Math.floor(R() * 5) - 2)); bar[st] = [th.scale[idx], st === r[r.length - 1] ? 3 : R() < .3 ? 2 : 1]; }
    out.push(bar); } // answer phrase: bars 4-7 echo 0-3 with a twist
  for (let b = 4; b < 7; b++) if (R() < .6) out[b] = Object.fromEntries(Object.entries(out[b - 4]).map(([k, v]) => [k, [v[0] + (R() < .3 ? 2 : 0), v[1]]]));
  return out; }
for (const k in THEMES) THEMES[k].mel = melody(THEMES[k]);

export function makeMusic(A, S) {
  let cur = null, lvl = 1;
  function seq(AC, bus, nb, M) {
    const th = THEMES[cur]; if (!th) return; const sp = 60 / th.bpm / 4; if (M.t < AC.currentTime - .3) M.t = AC.currentTime + .05;
    const o = (f, t, d, type, v, lp, at = .005, det = 0) => { const os = AC.createOscillator(), g = AC.createGain(); os.type = type; os.frequency.value = f; if (det) os.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * M.vol, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d); let n = os; if (lp) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; os.connect(fl); n = fl; } n.connect(g).connect(bus); os.start(t); os.stop(t + d + .05); return os; };
    const nz = (t, d, type, f, v, q = 1) => { const b = AC.createBufferSource(); b.buffer = nb; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = AC.createGain(); g.gain.setValueAtTime(v * M.vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); b.connect(fl).connect(g).connect(bus); b.start(t, Math.random()); b.stop(t + d + .02); };
    const kick = (t, v = .22) => { const os = o(150, t, .22, 'sine', v); os.frequency.setValueAtTime(150, t); os.frequency.exponentialRampToValueAtTime(40, t + .2); };
    const tom = (t, f, v = .12) => { const os = o(f, t, .25, 'sine', v); os.frequency.setValueAtTime(f, t); os.frequency.exponentialRampToValueAtTime(f * .55, t + .22); };
    while (M.t < AC.currentTime + .22) {
      const st = M.step % 16, bar = Math.floor(M.step / 16) % 8, ch = th.prog[bar], t = M.t + (st % 2 ? sp * .1 : 0), L = lvl;
      // pad
      if (st === 0) { const d = sp * 16; for (const n of ch) { if (th.pad === 'glass') { o(mf(n + 12), t, d, 'sine', .016, 0, .4); o(mf(n + 24), t, d * .6, 'triangle', .006, 0, .3); }
        else if (th.pad === 'epic') { o(mf(n), t, d, 'sawtooth', .012, 700 + L * 300, .3, -7); o(mf(n), t, d, 'sawtooth', .012, 700 + L * 300, .3, 7); }
        else if (th.pad === 'warm') { o(mf(n), t, d, 'triangle', .02, 1200, .5); o(mf(n + 12), t, d, 'sine', .01, 0, .5); }
        else { o(mf(n + 12), t, d, 'triangle', .014, 1600, .35); o(mf(n), t, d, 'sine', .012, 0, .35); } } }
      // arpeggio / texture
      const ap = [0, 1, 2, 1, 2, 0, 1, 2][st % 8];
      if (th.lead === 'bell' && (st % 2 === 0 || L >= 2)) { const n = ch[ap] + 24; o(mf(n), t, .5, 'sine', .022); o(mf(n) * 2.01, t, .25, 'sine', .006); }
      if (th.lead === 'pulse' && st % 2 === 0) o(mf(ch[ap] + 12), t, sp * 1.2, 'square', .012, 2600);
      if (th.lead === 'kalimba' && [0, 3, 6, 10, 12].includes(st)) { const n = ch[ap] + 24; o(mf(n), t, .35, 'sine', .03); o(mf(n) * 3, t, .08, 'sine', .008); }
      if (th.lead === 'brass' && st % 4 === 2 && L >= 1) o(mf(ch[ap] + 12), t, sp * 1.5, 'sawtooth', .012, 1800);
      // bass
      const bt = th.bass, r = ch[0] - 12;
      if (bt === 'soft' && st % 8 === 0) o(mf(r), t, sp * 7, 'sine', .07);
      if (bt === 'pluck' && [0, 6, 8, 14].includes(st)) { o(mf(r), t, sp * 2.5, 'triangle', .08); o(mf(r + 12), t, sp, 'sine', .02); }
      if (bt === 'bounce' && [0, 3, 6, 8, 10, 12, 14].includes(st)) o(mf(r + (st === 14 ? 7 : st === 6 ? 12 : 0)), t, sp * 1.2, 'square', .04, 700);
      if (bt === 'deep' && [0, 3, 8, 11].includes(st)) { o(mf(r), t, sp * 2.8, 'sine', .1); o(mf(r), t, sp * 1.2, 'triangle', .03, 500); }
      if (bt === 'drive' && st % 2 === 0) o(mf(r + (st % 8 === 6 ? 12 : 0)), t, sp * 1.6, 'sawtooth', .035, 500 + L * 120);
      // drums
      const dr = th.drums;
      if (dr !== 'none' && L >= 1) {
        if (dr === 'light') { if (st === 0 || st === 10) kick(t, .14); if (st === 4 || st === 12) nz(t, .08, 'highpass', 5000, .04); if (st % 2 === 0) nz(t, .025, 'highpass', 9000, .015); }
        if (dr === 'bounce') { if (st % 4 === 0) kick(t, .18); if (st === 4 || st === 12) { nz(t, .1, 'bandpass', 1600, .1, .8); nz(t + .012, .08, 'bandpass', 1400, .06); } if (st % 2) nz(t, .03, 'highpass', 8000, .02); }
        if (dr === 'tribal') { if (st === 0 || st === 7 || st === 10) tom(t, 110); if (st === 4 || st === 12) tom(t, 180, .1); if (st % 2 === 0) nz(t, .05, 'bandpass', 6000, .025, 2); if (st === 14) tom(t, 240, .08); }
        if (dr === 'rock' || dr === 'boss') { if (st === 0 || st === 8 || (dr === 'boss' && st % 4 === 0) || st === 10) kick(t, .2); if (st === 4 || st === 12) { nz(t, .16, 'bandpass', 1900, .13, .8); o(200, t, .08, 'triangle', .05); } nz(t, st % 2 ? .02 : .04, 'highpass', 8000, st % 2 ? .012 : .025); if (dr === 'boss' && st === 15) tom(t, 160); }
        if (L >= 3 && bar === 7 && st >= 12) tom(t, 120 + (st - 12) * 40, .1); // fill
      }
      // melody (from intensity 2, or always on title/boss)
      const lead = L >= 2 || cur === 'title' || cur === 'boss', m = th.mel[bar][st];
      if (lead && m) { const d = sp * (m[1] * 2 + .5); const n = m[0] + (th.lead === 'bell' || th.lead === 'kalimba' ? 0 : 0);
        if (th.lead === 'bell') { o(mf(n + 12), t, d + .4, 'sine', .03); o(mf(n + 24), t, .2, 'sine', .006); }
        else if (th.lead === 'pulse') { o(mf(n), t, d, 'square', .022, 3200, .01); o(mf(n + 12), t, d * .5, 'triangle', .01); }
        else if (th.lead === 'kalimba') { o(mf(n), t, d + .3, 'triangle', .035); o(mf(n) * 2, t, .15, 'sine', .01); }
        else { o(mf(n), t, d, 'sawtooth', .02, 2200, .02); o(mf(n) * 1.005, t, d, 'square', .008, 1800, .02); } }
      M.t += sp; M.step++;
    }
  }
  return {
    play(kind, l = 1) { if (S.mute) return; if (cur !== kind || !A.music.on) { cur = kind; A.stopMusic(); A.startMusic({ seq, bpm: THEMES[kind].bpm, vol: .85 }); A.music.step = 0; } lvl = l; },
    level(l) { lvl = l; },
    stop() { cur = null; A.stopMusic(); },
    get kind() { return cur; },
  };
}

/* ---------- layered sound effects on their own bus ---------- */
export function makeSfx(A, S) {
  let out = null;
  const ac = () => { const a = A.ac(); if (!a) return null; if (!out) { out = a.createGain(); out.connect(a.destination); } out.gain.value = S.mute ? 0 : .95; return a; };
  const o = (f, d, type, v, t0 = 0, f2 = 0, lp = 0, at = .004) => { const a = ac(); if (!a) return; const t = a.currentTime + t0, os = a.createOscillator(), g = a.createGain(); os.type = type; os.frequency.setValueAtTime(f, t); if (f2) os.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d); let n = os; if (lp) { const fl = a.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; os.connect(fl); n = fl; } n.connect(g).connect(out); os.start(t); os.stop(t + d + .05); };
  const nz = (d, type, f, v, t0 = 0, f2 = 0, q = 1) => { A.noise(d, type, f, q, v, t0, f2); };
  const arp = (notes, step, d, type, v, t0 = 0) => notes.forEach((n, i) => o(mf(n), d, type, v, t0 + i * step));
  return {
    jump() { o(300, .16, 'square', .035, 0, 760, 2400); o(600, .1, 'sine', .04, .02, 1200); nz(.08, 'highpass', 3000, .025, 0, 7000); },
    jump2() { o(520, .2, 'square', .03, 0, 1300, 3000); arp([84, 88, 91], .03, .12, 'sine', .035); nz(.25, 'bandpass', 2500, .04, 0, 8000, 2); },
    land() { o(160, .1, 'sine', .1, 0, 70); nz(.07, 'lowpass', 900, .07); },
    gem(n) { const b = 81 + (n % 8); arp([b, b + 4, b + 7, b + 12], .035, .18, 'sine', .05); o(mf(b + 19), .3, 'triangle', .012, .1); },
    crumble() { nz(.06, 'highpass', 2500, .08); nz(.5, 'lowpass', 500, .12, .04, 120); o(90, .4, 'sawtooth', .03, .03, 40, 300); },
    creak() { nz(.15, 'bandpass', 1400, .05, 0, 900, 6); o(220, .15, 'triangle', .02, 0, 180); },
    hurt() { o(420, .3, 'sawtooth', .05, 0, 110, 1500); nz(.2, 'lowpass', 1500, .12); o(70, .3, 'sine', .14, 0, 40); },
    stomp() { o(180, .18, 'square', .05, 0, 520, 2000); o(90, .15, 'sine', .14, 0, 45); nz(.12, 'highpass', 2500, .06); arp([79, 86], .06, .12, 'triangle', .04, .05); },
    spring() { o(160, .5, 'sine', .12, 0, 1400); o(320, .4, 'triangle', .04, .03, 2000); for (let i = 0; i < 5; i++) o(500 + i * 120, .06, 'sine', .02, .05 + i * .05); },
    climb() { o(700 + Math.random() * 120, .04, 'triangle', .025); nz(.03, 'highpass', 4000, .015); },
    flag() { arp([72, 76, 79, 84], .07, .3, 'triangle', .06); arp([60, 64, 67], .07, .4, 'sine', .04); nz(.6, 'highpass', 6000, .03, .2); },
    box() { o(260, .08, 'square', .06, 0, 0, 1800); arp([76, 83, 88, 95], .045, .14, 'square', .03, .04); o(mf(100), .4, 'sine', .015, .2); },
    power() { arp([72, 76, 79, 84, 88, 91, 96], .045, .2, 'square', .025); arp([60, 67, 72], .1, .5, 'sawtooth', .015); nz(.8, 'bandpass', 3000, .05, .1, 9000, 1.5); },
    fire() { nz(.25, 'bandpass', 1200, .09, 0, 300, 1.5); o(700, .15, 'sawtooth', .025, 0, 180, 2000); },
    boom() { o(110, .6, 'sine', .22, 0, 30); nz(.7, 'lowpass', 600, .2, 0, 80); nz(.15, 'highpass', 2000, .08); },
    cannon() { o(140, .25, 'sine', .15, 0, 45); nz(.3, 'lowpass', 900, .12, 0, 150); nz(.05, 'highpass', 3000, .05); },
    shieldPop() { o(1200, .35, 'sine', .06, 0, 300); arp([88, 84, 79], .05, .15, 'triangle', .03); nz(.25, 'highpass', 5000, .07); },
    bossHit() { o(240, .35, 'square', .08, 0, 70, 2000); o(60, .4, 'sine', .2, 0, 30); nz(.35, 'lowpass', 1600, .14); arp([79, 76], .12, .2, 'triangle', .05, .18); },
    roar() { nz(.9, 'bandpass', 380, .16, 0, 160, 2.5); o(95, .9, 'sawtooth', .06, 0, 55, 600); o(130, .8, 'square', .025, .05, 70, 500); },
    win() { arp([72, 76, 79, 84], .09, .3, 'square', .035); arp([60, 64, 67, 72], .09, .5, 'triangle', .07); arp([84, 88, 91, 96], .11, .9, 'sine', .04, .45); nz(1, 'highpass', 6000, .04, .45); o(65, .7, 'sine', .15, .45, 50); },
    fail() { arp([67, 63, 60, 55], .18, .45, 'triangle', .07); o(mf(43), 1, 'sawtooth', .03, .7, 0, 500); },
    fall() { o(900, .9, 'sine', .06, 0, 110); nz(.9, 'bandpass', 1200, .04, 0, 300, 2); },
    tick() { o(1300, .04, 'square', .03, 0, 0, 3000); },
    rumble() { nz(.7, 'lowpass', 160, .12); o(45, .7, 'sine', .06); },
    world() { nz(1.2, 'bandpass', 500, .08, 0, 6000, 1.2); arp([67, 74, 79, 86], .12, .6, 'triangle', .05, .3); o(mf(43), 1.2, 'sine', .1, .3); },
    sting() { arp([79, 84, 88], .06, .25, 'square', .03); o(mf(55), .4, 'sine', .08); },
    record() { arp([72, 76, 79, 84, 88, 91], .07, .35, 'square', .035); arp([48, 55, 60], .1, .8, 'sawtooth', .02, 0); nz(1.2, 'highpass', 7000, .05, .3); },
    tap() { o(880, .06, 'triangle', .04); o(1320, .08, 'sine', .02, .03); },
    whoosh() { nz(.35, 'bandpass', 600, .07, 0, 3000, 1); },
  };
}
