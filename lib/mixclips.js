// Mixamo motion clips (pre-baked world-space deltas from the T-pose) layered on top of a MixRig.
import * as THREE from 'three';
export const CLIPS = {}; const busy = {};
export function loadClips(url = 'lib/anim/mix.json') {
  return busy[url] || (busy[url] = fetch(url).then(r => r.json()).then(j => { const dec = (s, sc) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const a = new Int16Array(u.buffer), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] / sc; return f; };
    for (const k in j) { const c = j[k]; const o = { n: c.n, fps: c.fps, len: (c.n - 1) / c.fps, b: {}, h: dec(c.h, 10000) }; for (const b in c.b) o.b[b] = dec(c.b[b], 32767); CLIPS[k] = o; } return CLIPS; }).catch(() => CLIPS));
}
export const UPPER = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'];
export const ARMS = ['LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'];
export function clipLen(id) { const c = CLIPS[id]; return c ? c.len : 1; }
export function clipU(id, t, loop = true) { const L = clipLen(id); return loop ? ((t / L) % 1 + 1) % 1 : Math.min(1, Math.max(0, t / L)); }
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _h = new THREE.Quaternion(), _hp = new THREE.Quaternion();
function samp(c, b, u, out) { const a = c.b[b]; if (!a) return null; const fl = u * (c.n - 1), i0 = Math.floor(fl), i1 = Math.min(c.n - 1, i0 + 1), k = fl - i0; out.set(a[i0 * 4], a[i0 * 4 + 1], a[i0 * 4 + 2], a[i0 * 4 + 3]); _q2.set(a[i1 * 4], a[i1 * 4 + 1], a[i1 * 4 + 2], a[i1 * 4 + 3]); return out.slerp(_q2, k).normalize(); }
// mx: MixRig (call after the game set its procedural targets, before mx.apply()). u: 0..1 clip time. w: weight.
// opt.only: bone list; opt.rel: keep the game's body/hips orientation and apply the clip relative to the hips;
// opt.hips: also blend the clip's hips height (returns a character-space y offset to add to the game's hips delta).
export function clipLayer(mx, id, u, w, opt = {}) { const c = CLIPS[id]; if (!c || !mx || w <= .001) return 0; w = Math.min(1, w);
  if (opt.rel) { samp(c, 'Hips', u, _h); _h.invert(); const tp = mx.T.Hips; _hp.copy(tp || mx.restW.Hips).multiply(_q2.copy(mx.restW.Hips).invert()); }
  for (const b of mx.order) { if (opt.only && !opt.only.includes(b)) continue; if (opt.rel && b === 'Hips') continue; if (!samp(c, b, u, _q)) continue;
    if (opt.rel) _q.premultiply(_h).premultiply(_hp); _q.multiply(mx.restW[b]);
    if (mx.T[b]) mx.T[b].slerp(_q, w); else if (w > .5) mx.set(b, _q); }
  if (opt.hips) { const fl = u * (c.n - 1), i0 = Math.floor(fl), off = c.h[i0 * 3 + 1] * mx.hipsH; const d = (mx._hd || new THREE.Vector3()).clone(); d.y = d.y * (1 - w) + off * w; mx.hips(d); return off; } return 0; }
