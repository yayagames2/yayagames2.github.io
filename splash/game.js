/* SPLASH DASH – an original inflatable obstacle-course race over a water park (Ya Ya Games) */
import { THREE, $, V3, C, clamp, lerp, rnd, rng, T, isTouch, store, engine, studioEnv, std, shadowAll, cnv, ctex, particles, CONFETTI, audio, toast, ICO, hubButtons, qualityButton } from '../lib/kit.js';
import { makeBoard } from '../lib/ranks.js';
import { makeMusic2 } from '../lib/music2.js';
import { SPLASH as SPLASH_TH } from '../lib/music-themes.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { loadMix, MixRig } from '../lib/mixchar.js';
import { loadClips, clipLayer, clipU, CLIPS } from '../lib/mixclips.js';
loadClips(); loadClips('lib/anim/zori.json'); loadClips('splash/anim.json');

const TAU = Math.PI * 2, TOPY = 1.0, G = 24, JV = 8.6, SPD = 6.6;
const S = store('splash-save', { stars: {}, best: {}, bestE: 0, char: 0, tut: 0 });
const E = engine(S, { fov: 60, far: 520, bloom: [.22, .5, 1.05], exposure: 1.05, vignette: .18, sat: 1.15 });
const { scene, camera, renderer } = E; studioEnv(E, '#eaf6ff', '#5ab8d8', .6);
scene.fog = new THREE.Fog(C('#bfe8fa'), 90, 380);
const A = audio(S);
const MUS = makeMusic2(A, S, SPLASH_TH);
addEventListener('pointerdown', () => { if (state === 'title' && !A.music.on) MUS.play('title', 1); });
const SPRAY = new THREE.TextureLoader().load('surf/m/spray.png');
const FX = particles(E, 1400, true), SPR = particles(E, 1400, false, { tex: SPRAY });
const LOW = S.q === 'low';

/* ================= textures ================= */
function normalFromHeight(hc, str = 3) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, out = cnv(w, h), og = out.getContext('2d'), od = og.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) * str, dy = (H(x, y - 1) - H(x, y + 1)) * str, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; od.data[i] = (dx / l * .5 + .5) * 255; od.data[i + 1] = (-dy / l * .5 + .5) * 255; od.data[i + 2] = (1 / l * .5 + .5) * 255; od.data[i + 3] = 255; }
  og.putImageData(od, 0, 0); const t = new THREE.CanvasTexture(out); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// puffy quilted cushion (inflatable pads)
const QUILT = (() => { const N = 256, c = cnv(N, N), g = c.getContext('2d'), hc = cnv(N, N), hg = hc.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); hg.fillStyle = '#000'; hg.fillRect(0, 0, N, N);
  const n = 4, s = N / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const cx = i * s + s / 2, cy = j * s + s / 2;
    const gr = g.createRadialGradient(cx - s * .12, cy - s * .15, 2, cx, cy, s * .72); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.7, 'rgba(225,225,232,1)'); gr.addColorStop(1, 'rgba(170,170,185,1)'); g.fillStyle = gr; g.fillRect(i * s, j * s, s, s);
    const hr = hg.createRadialGradient(cx, cy, 2, cx, cy, s * .7); hr.addColorStop(0, '#fff'); hr.addColorStop(.75, '#999'); hr.addColorStop(1, '#000'); hg.fillStyle = hr; hg.fillRect(i * s, j * s, s, s); }
  g.strokeStyle = 'rgba(90,90,110,.45)'; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, N); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(N, i * s); g.stroke(); }
  const map = ctex(c, 1, 1); const nm = normalFromHeight(hc, 5); return { map, nm }; })();
const QM = {}; function quiltMat(col, rx = 1, ry = 1) { const k = col + rx + ',' + ry; if (QM[k]) return QM[k]; const map = QUILT.map.clone(), nm = QUILT.nm.clone(); map.repeat.set(rx, ry); nm.repeat.set(rx, ry); map.needsUpdate = nm.needsUpdate = true;
  return QM[k] = new THREE.MeshPhysicalMaterial({ color: C(col), map, normalMap: nm, normalScale: new THREE.Vector2(.9, .9), roughness: .42, clearcoat: LOW ? 0 : .55, clearcoatRoughness: .25, sheen: LOW ? 0 : .35, sheenColor: C('#ffffff') }); }
const GLOSS = {}; function gloss(col, o = {}) { const k = col + JSON.stringify(o); return GLOSS[k] || (GLOSS[k] = new THREE.MeshPhysicalMaterial(Object.assign({ color: C(col), roughness: .28, clearcoat: LOW ? 0 : 1, clearcoatRoughness: .12 }, o))); }
function stripeTex(a, b, n = 8, vertical = false) { const c = cnv(128, 128), g = c.getContext('2d'); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; if (vertical) g.fillRect(i * 128 / n, 0, 128 / n + 1, 128); else g.fillRect(0, i * 128 / n, 128, 128 / n + 1); } return ctex(c); }
const STRIPE_RW = stripeTex('#ff3a4a', '#ffffff', 10, true), STRIPE_YB = stripeTex('#ffd02a', '#1a6ae0', 8, true);
// water: tileable wave normals + caustics for the pool floor
const WAVEN = (() => { const N = 256, hc = cnv(N, N), hg = hc.getContext('2d'), id = hg.createImageData(N, N), R2 = rng(9); const w = []; for (let i = 0; i < 14; i++) w.push([1 + Math.floor(R2() * 6), 1 + Math.floor(R2() * 6) * (R2() < .5 ? -1 : 1), R2() * TAU, .3 + R2() * .7]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [a, b, p, amp] of w) v += Math.sin((a * x + b * y) / N * TAU + p) * amp / (a + Math.abs(b)) * 2; const k = (y * N + x) * 4, c = clamp(128 + v * 40, 0, 255); id.data[k] = id.data[k + 1] = id.data[k + 2] = c; id.data[k + 3] = 255; }
  hg.putImageData(id, 0, 0); return normalFromHeight(hc, 2.2); })();
const CAUST = (() => { const N = 256, c = cnv(N, N), g = c.getContext('2d'), id = g.createImageData(N, N), R2 = rng(4), pts = []; for (let i = 0; i < 26; i++) pts.push([R2() * N, R2() * N]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let d1 = 1e9, d2 = 1e9; for (const [px, py] of pts) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) { const dx = x - px - ox * N, dy = y - py - oy * N, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const e = Math.sqrt(d2) - Math.sqrt(d1), v = clamp(255 - e * 26, 0, 255), k = (y * N + x) * 4; id.data[k] = id.data[k + 1] = id.data[k + 2] = v; id.data[k + 3] = 255; }
  g.putImageData(id, 0, 0); return ctex(c, 1, 1); })();
const TILE = (() => { const c = cnv(128, 128), g = c.getContext('2d'); g.fillStyle = '#4ab8dc'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#7ad4ee'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); return ctex(c, 1, 1); })();
function textTex(txt, bg, fg, w = 512, h = 128, font = 84) { const c = cnv(w, h), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.font = `900 ${font}px Rubik,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeText(txt, w / 2, h / 2 + 4); g.fillStyle = fg; g.fillText(txt, w / 2, h / 2 + 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/* ================= lights, sky, water ================= */
const hemi = new THREE.HemisphereLight(C('#e4f6ff'), C('#2a8ab0'), 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(C('#fff2d8'), 2.7); sun.castShadow = true; sun.shadow.mapSize.set(S.q === 'ultra' ? 2048 : 1024, S.q === 'ultra' ? 2048 : 1024);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
const SKY = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: C('#1f7ae0') }, mid: { value: C('#7cc8f4') }, hor: { value: C('#e6f8ff') } },
  vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 hor; varying vec3 vP; void main(){ float h=normalize(vP).y; vec3 c=h>0.?mix(mid,top,smoothstep(.05,.7,h)):hor; c=mix(hor,c,smoothstep(-.02,.12,h)); gl_FragColor=vec4(c,1.); }' }));
scene.add(SKY);
const CLOUDT = (() => { const c = cnv(256, 128), g = c.getContext('2d'); for (let i = 0; i < 22; i++) { const x = 40 + Math.random() * 176, y = 50 + Math.random() * 40, r = 18 + Math.random() * 30; const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const CLOUDS = []; for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: CLOUDT, transparent: true, depthWrite: false, fog: false, opacity: .9 })); const a = Math.random() * TAU, r = 200 + Math.random() * 180; s.position.set(Math.sin(a) * r, 40 + Math.random() * 60, Math.cos(a) * r); s.scale.set(90 + Math.random() * 60, 40 + Math.random() * 20, 1); scene.add(s); CLOUDS.push(s); }
const SUNS = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = cnv(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(.18, 'rgba(255,250,220,.9)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
SUNS.scale.setScalar(120); scene.add(SUNS);
const WN1 = WAVEN.clone(); WN1.needsUpdate = true; WN1.wrapS = WN1.wrapT = THREE.RepeatWrapping;
// custom pool water: layered ripples, fresnel sky reflection, sharp sun glints, turquoise shallows over the pool and deep blue outside
const WU = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uN: { value: null }, uSun: { value: V3(-160, 120, -260).normalize() }, uTop: { value: C('#2a72cc') }, uHor: { value: C('#9fd8f2') }, uDeep: { value: C('#05547e') }, uShal: { value: C('#0aa8cc') }, uC: { value: null }, uSunC: { value: C('#fff6e0') } }]); WU.uN.value = WN1; const CAW = CAUST.clone(); CAW.needsUpdate = true; WU.uC.value = CAW;
const waterM = new THREE.ShaderMaterial({ uniforms: WU, transparent: true, fog: true, depthWrite: false,
  vertexShader: `varying vec3 vWP;
#include <fog_pars_vertex>
void main(){ vec4 wp=modelMatrix*vec4(position,1.); vWP=wp.xyz; vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `uniform float uT; uniform sampler2D uN; uniform vec3 uSun; uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uDeep; uniform vec3 uShal; uniform vec3 uSunC; uniform sampler2D uC; varying vec3 vWP;
#include <fog_pars_fragment>
vec3 nm(vec2 uv){ return texture2D(uN,uv).xyz*2.-1.; }
void main(){ vec2 uv=vWP.xz;
  vec3 a=nm(uv*.09+vec2(uT*.021,uT*.034)), b=nm(uv*.17-vec2(uT*.03,-uT*.019)), c=nm(uv*.035+vec2(-uT*.012,uT*.015)), d=nm(uv*.5+vec2(uT*.08,uT*.05));
  vec3 n=normalize(vec3(a.x+b.x*.8+c.x*1.6+d.x*.35, 3.2, a.y+b.y*.8+c.y*1.6+d.y*.35));
  vec3 V=normalize(cameraPosition-vWP); float ndv=max(dot(n,V),0.); float fres=.02+.98*pow(1.-ndv,5.);
  vec3 Rf=reflect(-V,n); vec3 sky=mix(uHor,uTop,smoothstep(.0,.55,Rf.y)); sky+=vec3(1.)*smoothstep(.55,.95,sin(Rf.x*6.+uT*.05)*sin(Rf.z*5.)*.5+.5)*.08*step(0.,Rf.y);
  float sd=max(dot(Rf,uSun),0.); float sp=pow(sd,900.)*9.+pow(sd,90.)*.55;
  float glit=step(.985,fract(sin(dot(floor(uv*14.),vec2(12.9898,78.233))+floor(uT*6.))*43758.5453))*pow(sd,12.)*3.;
  float pool=1.-smoothstep(19.5,23.,abs(vWP.x));
  vec3 base=mix(uDeep,uShal,pool*(.85+.15*a.x));
  float ca=texture2D(uC,uv*.12+n.xz*.08+vec2(uT*.015,-uT*.01)).r*texture2D(uC,uv*.09-vec2(uT*.012,uT*.008)).r; float crest=pow(ca,2.2)*(.35+.25*pool);
  vec3 col=mix(base,sky,clamp(fres*1.1,0.,1.))+uSunC*(sp+glit)+vec3(.75,.95,1.)*crest;
  float alpha=mix(.97,clamp(.72+fres*.4+sp+crest,0.,1.),pool);
  gl_FragColor=vec4(col,alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
const WATER = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), waterM); WATER.rotation.x = -Math.PI / 2; WATER.renderOrder = 2; scene.add(WATER);
// foam around anything that floats
const FOAMT = (() => { const c = cnv(256, 64), g = c.getContext('2d'), R2 = rng(21); for (let i = 0; i < 900; i++) { const x = R2() * 256, y = 32 + (R2() + R2() + R2() - 1.5) * 26, r = 1 + R2() * 4, a = (1 - Math.abs(y - 32) / 34) * .8; g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
const foamM = new THREE.MeshBasicMaterial({ map: FOAMT, transparent: true, depthWrite: false, opacity: .85, fog: true });
const FOAMS = [];
function foamStrip(par, x, z, len, rotY) { const t = FOAMT.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, len / 2.5), 1); const m = new THREE.Mesh(new THREE.PlaneGeometry(len, .75), foamM.clone()); m.material.map = t; m.rotation.set(-Math.PI / 2, 0, rotY); m.position.set(x, .035, z); m.renderOrder = 3; par.add(m); FOAMS.push(t); return m; }
function foamRect(par, cx, cz, w, l) { foamStrip(par, cx - w / 2, cz, l + .4, Math.PI / 2); foamStrip(par, cx + w / 2, cz, l + .4, Math.PI / 2); foamStrip(par, cx, cz - l / 2, w + .4, 0); foamStrip(par, cx, cz + l / 2, w + .4, 0); }
function foamRing(par, x, z, r, y = .035) { const t = FOAMT.clone(); t.needsUpdate = true; t.repeat.set(Math.max(2, Math.round(r * 2.5)), 1); const g = new THREE.RingGeometry(r - .3, r + .45, 48, 1); const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const px = pos.getX(i), py = pos.getY(i), a = Math.atan2(py, px) / TAU + .5, rr = Math.hypot(px, py); uv.setXY(i, a, (rr - (r - .3)) / .75); }
  const m = new THREE.Mesh(g, foamM.clone()); m.material.map = t; m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 3; par.add(m); FOAMS.push(t); return m; }
const deep = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshBasicMaterial({ color: C('#0a5a8a'), fog: true })); deep.rotation.x = -Math.PI / 2; deep.position.y = -6; scene.add(deep);
const CA1 = CAUST.clone(); CA1.needsUpdate = true; CA1.repeat.set(5, 30);
let poolFloor = null;

/* ================= small geometry helpers ================= */
const add = (geo, mat, par, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); par.add(m); return m; };
const GEO = { sph: new THREE.SphereGeometry(1, 32, 22), cyl: new THREE.CylinderGeometry(1, 1, 1, 32), cylLo: new THREE.CylinderGeometry(1, 1, 1, 14), tor: new THREE.TorusGeometry(1, .18, 16, 48), cap: new THREE.CapsuleGeometry(.5, 1, 6, 16), box: new THREE.BoxGeometry(1, 1, 1) };
const RBG = {}; const rbox = (w, h, l, r = .35) => { const k = [w, h, l, r].join(); return RBG[k] || (RBG[k] = new RoundedBoxGeometry(w, h, l, 4, Math.min(r, w / 2 - .01, h / 2 - .01, l / 2 - .01))); };

/* ================= time of day: day / lagoon / sunset / dusk / night / neon ================= */
const ENVS = {
  day: { sky: ['#1f7ae0', '#7cc8f4', '#e6f8ff'], fog: ['#bfe8fa', 90, 380], hemi: ['#e4f6ff', '#2a8ab0', 1.0], sun: ['#fff2d8', 2.7], lp: [-18, 34, 14], sunS: [-160, 120, -260], sunC: '#ffffff', sunSc: 120,
    water: { top: '#2a72cc', hor: '#9fd8f2', deep: '#05547e', shal: '#0aa8cc', sunC: '#fff6e0' }, deep: '#0a5a8a', pool: .5, poolC: '#9af0ff', cloud: ['#ffffff', .9], env: ['#eaf6ff', '#5ab8d8', .6], exp: 1.05, bloom: .22 },
  lagoon: { sky: ['#1688d0', '#86e4dc', '#fff2d4'], fog: ['#d2f0e4', 80, 360], hemi: ['#fff4dc', '#1aa89a', 1.05], sun: ['#ffe2b0', 2.8], lp: [-26, 28, 10], sunS: [-220, 90, -220], sunC: '#fff4d0', sunSc: 130,
    water: { top: '#1a86b8', hor: '#bfeee0', deep: '#036a66', shal: '#14d8b4', sunC: '#fff0d0' }, deep: '#06605a', pool: .6, poolC: '#8affe0', cloud: ['#fffaf0', .8], env: ['#fff6e6', '#3ac8b0', .6], exp: 1.06, bloom: .24, palms: 1 },
  sunset: { sky: ['#2a2468', '#ff7a5a', '#ffcf7a'], fog: ['#f2a07a', 70, 330], hemi: ['#ffc8a0', '#4a2a6a', .85], sun: ['#ff9a50', 2.6], lp: [-36, 13, -4], sunS: [-70, 20, -300], sunC: '#ffb060', sunSc: 200,
    water: { top: '#5a3a8a', hor: '#ffb47a', deep: '#123a6a', shal: '#2a86a8', sunC: '#ffc070' }, deep: '#1a2a5a', pool: .5, poolC: '#7ad8ff', cloud: ['#ffa8a0', .85], env: ['#ffc49a', '#5a3a7a', .55], exp: 1.0, bloom: .34, lights: 'warm' },
  dusk: { sky: ['#10163e', '#5a3a9a', '#ff8ab8'], fog: ['#5a3e80', 60, 300], hemi: ['#9a8ae8', '#1a1440', .8], sun: ['#c8a8ff', 1.4], lp: [-30, 22, 6], sunS: [90, 10, -300], sunC: '#ff8ac8', sunSc: 170,
    water: { top: '#2a2a6a', hor: '#c87ab8', deep: '#0e1e4a', shal: '#1a6a9a', sunC: '#ffb0e0' }, deep: '#101a40', pool: 1.1, poolC: '#5ae0ff', cloud: ['#b88ad0', .55], env: ['#8a7ac8', '#1a1440', .42], exp: 1.02, bloom: .36, lights: 'party', stars: .45, towers: 1, pl: 1.2 },
  night: { sky: ['#02040e', '#08142e', '#18305a'], fog: ['#0a1630', 60, 280], hemi: ['#5a7ac0', '#04081a', .62], sun: ['#a8c4ff', 1.15], lp: [-20, 30, 8], sunS: [-120, 150, -260], sunC: '#dfe8ff', sunSc: 0, moon: 1,
    water: { top: '#0a1838', hor: '#1a3260', deep: '#021428', shal: '#0a5a8a', sunC: '#cfe0ff' }, deep: '#020a18', pool: 1.5, poolC: '#2af0ff', cloud: ['#3a4a6a', .35], env: ['#3a5a9a', '#050c1c', .36], exp: 1.0, bloom: .42, lights: 'warm', stars: 1, towers: 1, pl: 2.2 },
  neon: { sky: ['#06021a', '#2a0a4a', '#7a1a6a'], fog: ['#1a0a2a', 60, 280], hemi: ['#a868e0', '#0a0418', .62], sun: ['#ff9ae8', 1.05], lp: [-20, 30, 8], sunS: [0, 40, -300], sunC: '#ffffff', sunSc: 0,
    water: { top: '#2a0a4a', hor: '#8a2a8a', deep: '#0a0420', shal: '#3a1a8a', sunC: '#ffb0ff' }, deep: '#08021a', pool: 1.5, poolC: '#ff4ae0', cloud: ['#5a2a7a', .3], env: ['#7a3ab0', '#0a0418', .36], exp: 1.0, bloom: .46, lights: 'neon', stars: .8, towers: 1, fw: 1, pl: 2.4 },
};
let ENV = ENVS.day, ENVK = 'day'; const ENVMAP = {};
const STARS = (() => { const n = 1400, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, y = .06 + Math.pow(Math.random(), .7) * .94, r = Math.sqrt(1 - y * y); p[i * 3] = Math.cos(a) * r * 440; p[i * 3 + 1] = y * 440; p[i * 3 + 2] = Math.sin(a) * r * 440; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const s = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 1.7, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); return s; })();
const MOON = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = cnv(256, 256), g = c.getContext('2d'); let gr = g.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(200,220,255,.5)'); gr.addColorStop(1, 'rgba(200,220,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  gr = g.createRadialGradient(118, 118, 4, 128, 128, 40); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#dfe6f4'); g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 40, 0, TAU); g.fill(); g.fillStyle = 'rgba(150,165,195,.35)'; for (const [x, y, r] of [[112, 116, 9], [140, 136, 7], [126, 146, 5], [146, 112, 4]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } return ctex(c); })(), transparent: true, depthWrite: false, fog: false }));
MOON.scale.setScalar(70); MOON.visible = false; scene.add(MOON);
const PLIGHT = new THREE.PointLight(C('#ffe6c0'), 0, 22, 1.4); scene.add(PLIGHT);
function setEnv(k) { const e = ENVS[k] || ENVS.day; ENV = e; ENVK = k;
  SKY.material.uniforms.top.value.set(e.sky[0]); SKY.material.uniforms.mid.value.set(e.sky[1]); SKY.material.uniforms.hor.value.set(e.sky[2]);
  scene.fog.color.set(e.fog[0]); scene.fog.near = e.fog[1]; scene.fog.far = e.fog[2];
  hemi.color.set(e.hemi[0]); hemi.groundColor.set(e.hemi[1]); hemi.intensity = e.hemi[2]; sun.color.set(e.sun[0]); sun.intensity = e.sun[1];
  WU.uSun.value.set(...e.sunS).normalize(); WU.uTop.value.set(e.water.top); WU.uHor.value.set(e.water.hor); WU.uDeep.value.set(e.water.deep); WU.uShal.value.set(e.water.shal); WU.uSunC.value.set(e.water.sunC);
  deep.material.color.set(e.deep); SUNS.material.color.set(e.sunC); SUNS.visible = e.sunSc > 0; SUNS.scale.setScalar(e.sunSc || 1); MOON.visible = !!e.moon;
  for (const c of CLOUDS) { c.material.color.set(e.cloud[0]); c.material.opacity = e.cloud[1]; }
  STARS.visible = !!e.stars; STARS.material.opacity = e.stars || 0;
  if (!ENVMAP[k]) { const f = e.env[2] / .6; studioEnv(E, e.env[0], e.env[1], e.env[2], [[-6, 6, 5, 6, 4, 2.4 * f], [7, 5, -3, 5, 5, 1.2 * f], [0, 6.9, 0, 10, 10, .8 * f]]); ENVMAP[k] = scene.environment; } scene.environment = ENVMAP[k];
  renderer.toneMappingExposure = e.exp; if (E.bloom) E.bloom.strength = e.bloom; PLIGHT.intensity = e.pl || 0; fwT = 1.5; }
let fwT = 0;
function fireworks(dt) { if (!ENV.fw || !ME) return; fwT -= dt; if (fwT > 0) return; fwT = .35 + Math.random() * 1.0;
  const P = [[1.9, .35, 1.6], [.35, 1.7, 1.9], [1.9, 1.6, .3], [1.8, .4, .4], [.4, 1.9, .7], [1.9, 1, 1.9]], c = P[Math.floor(Math.random() * P.length)], c2 = P[Math.floor(Math.random() * P.length)];
  const o = V3(ME.p.x + rnd(-50, 50), rnd(22, 40), ME.p.z - rnd(75, 150)); const n = LOW ? 40 : 80;
  for (let i = 0; i < n; i++) { const v = V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(10, 14)); FX.emit(o, v, i % 3 ? c : c2, rnd(.45, .7), rnd(1.2, 1.9), 3.5, 1, .975); }
  setTimeout(() => A.noise(.5, 'lowpass', 220, .7, .05), 300); }
// string lights, light towers and pool lamps for the evening courses
function buildLights(par, z0, z1) { if (!ENV.lights && !ENV.towers) return;
  const pal = ENV.lights === 'neon' ? ['#ff4ae0', '#3af0ff', '#ffe04a', '#7a5aff'] : ENV.lights === 'party' ? ['#ff5a7a', '#ffd04a', '#5ae0ff', '#8aff7a', '#c88aff'] : ['#ffd27a', '#ffc45a', '#ffe0a0'];
  const pts = [], wires = [];
  const span = (a, b, sag, n) => { let prev = null; for (let i = 0; i <= n; i++) { const t = i / n, p = V3().lerpVectors(a, b, t); p.y -= Math.sin(t * Math.PI) * sag; if (i > 0 && i < n) pts.push(p); if (prev) wires.push(prev, p); prev = p; } };
  const poleM = std('#3a3f4a', { metalness: .6, roughness: .4 });
  if (ENV.lights) { for (const s of [-1, 1]) { let prev = null; for (let z = z0 - 4; z > z1; z -= 14) { const top = V3(s * 23.4, 7.2, z); const p = add(GEO.cylLo, poleM, par, top.x, 3.6, z); p.scale.set(.09, 7.2, .09); if (prev) span(prev, top, 1.1, 10); prev = top; } }
    for (let z = z0 - 25; z > z1; z -= 46) { for (const sx of [-1, 1]) { const p2 = add(GEO.cylLo, poleM, par, sx * 23.9, 5.4, z); p2.scale.set(.1, 10.8, .1); } span(V3(-23.9, 10.8, z), V3(23.9, 10.8, z), 1.4, 30); } }
  if (pts.length) { const bm = new THREE.MeshBasicMaterial({ color: C('#ffffff').multiplyScalar(2.6), toneMapped: false }); const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.14, 8, 6), bm, pts.length); const o = new THREE.Object3D();
    pts.forEach((p, i) => { o.position.copy(p); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C(pal[i % pal.length])); }); im.frustumCulled = false; par.add(im);
    const wg = new THREE.BufferGeometry().setFromPoints(wires); par.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#1a1a22' }))); }
  if (ENV.towers) for (const s of [-1, 1]) for (let z = z0 - 20; z > z1; z -= 70) { const g = new THREE.Group(); add(GEO.cylLo, poleM, g, 0, 12, 0).scale.set(.35, 24, .35); const head = add(new THREE.BoxGeometry(5, 2.6, .6), std('#2a2e38', { metalness: .5 }), g, 0, 24.5, 0);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) add(new THREE.PlaneGeometry(1.3, 1), new THREE.MeshBasicMaterial({ color: C('#fff6e0').multiplyScalar(3), toneMapped: false }), g, -1.6 + i * 1.6, 24 + j * 1.1, .32);
    g.position.set(s * 42, 1, z); g.rotation.y = s > 0 ? -Math.PI / 2 - .25 : Math.PI / 2 + .25; head.rotation.x = .3; par.add(g); } }

/* ================= course: colliders, hazards, modules ================= */
let COL = [], HZ = [], MODS = [], CPS = [], COURSE = null, WORLD = new THREE.Group(); scene.add(WORLD);
let tNow = 0, gameT = 0, ts = 1, slowT = 0;
const PADC = ['#1a8ae0', '#ffd02a', '#ff3a5a', '#2ac87a', '#ff8a1a', '#b45aff'];
function padMesh(par, cx, cz, w, l, col, top = TOPY, h = 1.5) { if (top - h < .05) foamRect(par, cx, cz, w, l); const m = new THREE.Mesh(rbox(w, h, l, .42), quiltMat(col, Math.max(1, Math.round(w / 2.2)), Math.max(1, Math.round(l / 2.2)))); m.position.set(cx, top - h / 2, cz); m.castShadow = m.receiveShadow = true; par.add(m);
  // inflatable side bumpers
  for (const s of [-1, 1]) { const b = new THREE.Mesh(GEO.cylLo, gloss(s > 0 ? '#ffffff' : '#ffffff')); b.material = new THREE.MeshPhysicalMaterial({ map: STRIPE_RW, roughness: .3, clearcoat: LOW ? 0 : .8 }); b.scale.set(.2, l - .5, .2); b.rotation.x = Math.PI / 2; b.position.set(cx + s * (w / 2 - .05), top - .02, cz); b.castShadow = true; par.add(b); }
  return m; }
function addBox(x0, x1, z0, z1, top, o = {}) { const c = Object.assign({ k: 'box', x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), top, bot: top - 1.6 }, o); COL.push(c); return c; }
// a checkpoint pad + flags (the course is built toward -z)
function cpPad(par, z, w = 8, l = 4.5, col = '#ffffff') { const cz = z - l / 2; padMesh(par, 0, cz, w, l, col); const c = addBox(-w / 2, w / 2, z, z - l, TOPY, { cp: CPS.length }); const cp = { z: cz, x: 0, w, idx: CPS.length, flags: [] }; CPS.push(cp);
  for (const s of [-1, 1]) { const g = new THREE.Group(); add(GEO.cylLo, gloss('#e8eef4', { metalness: .6 }), g, 0, 1.3, 0).scale.set(.05, 2.6, .05); const fl = add(new THREE.PlaneGeometry(.9, .55), new THREE.MeshStandardMaterial({ color: '#ff3a5a', side: THREE.DoubleSide, roughness: .6 }), g, .45, 2.35, 0); cp.flags.push(fl); g.position.set(s * (w / 2 - .4), TOPY, cz); par.add(g); }
  return l; }
function arch(par, z, txt, cols) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(5.2, .55, 20, 64, Math.PI), new THREE.MeshPhysicalMaterial({ map: stripeTex(cols[0], cols[1], 14, true), roughness: .3, clearcoat: LOW ? 0 : .8 })); t.castShadow = true; g.add(t);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.2, .3), [gloss(cols[1]), gloss(cols[1]), gloss(cols[1]), gloss(cols[1]), new THREE.MeshStandardMaterial({ map: textTex(txt, cols[0], '#ffffff', 512, 110, 80) }), new THREE.MeshStandardMaterial({ map: textTex(txt, cols[0], '#ffffff', 512, 110, 80) })]); sign.position.y = 5.1; sign.castShadow = true; g.add(sign);
  g.position.set(0, TOPY - .3, z); par.add(g); g.traverse(o => { if (o.material) { o.material = [].concat(o.material).map(m => { const c = m.clone(); c.transparent = true; return c; }); if (o.material.length === 1) o.material = o.material[0]; } }); ARCHES.push(g); return g; }
let ARCHES = [];

// --- module builders: each returns its length along -z and registers colliders/hazards/updates
const MB = {
  start(par, z, o) { const l = 11; padMesh(par, 0, z - l / 2, 12, l, '#1a8ae0'); addBox(-6, 6, z, z - l, TOPY, { cp: CPS.length }); CPS.push({ z: z - l / 2 - 2, x: 0, w: 12, idx: CPS.length, flags: [] }); arch(par, z - l + .6, 'START', ['#1a8ae0', '#ffffff']);
    // start tower behind
    const tw = new THREE.Group(); add(rbox(12, 5, 3, .5), quiltMat('#ff3a5a', 4, 2), tw, 0, 2.5, 0).castShadow = true; add(new THREE.BoxGeometry(11, 1.4, .2), new THREE.MeshStandardMaterial({ map: textTex('SPLASH DASH', '#0b3a6a', '#ffd84a', 1024, 128, 96) }), tw, 0, 3.4, 1.55); tw.position.set(0, TOPY - 2.4, z + 16); par.add(tw); return l; },
  finish(par, z, o) { const l = 12; padMesh(par, 0, z - l / 2, 12, l, '#ffd02a'); addBox(-6, 6, z, z - l, TOPY, { finish: 1 }); const a = arch(par, z - 1.2, 'FINISH', ['#ff3a5a', '#ffffff']); COURSE.finishZ = z - 1.2;
    const line = add(new THREE.PlaneGeometry(12, .8), new THREE.MeshStandardMaterial({ map: (() => { const c = cnv(256, 32), g = c.getContext('2d'); for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i * 8, j * 8, 8, 8); } return ctex(c); })(), roughness: .6 }), par, 0, TOPY + .02, z - 1.2); line.rotation.x = -Math.PI / 2;
    // podium + confetti cannons
    for (const s of [-1, 1]) { const cn = new THREE.Group(); add(GEO.cyl, gloss('#2a2a3a', { metalness: .7 }), cn, 0, .45, 0).scale.set(.35, .9, .35); add(GEO.tor, gloss('#ffd02a'), cn, 0, .95, 0).scale.set(.38, .38, .9); cn.rotation.x = Math.PI / 2; cn.position.set(s * 5.2, TOPY, z - 1.2); par.add(cn); }
    return l; },
  balls(par, z, o) { const n = o.n || 4, r = 1.6, gap = o.gap || .8, step = 2 * r + gap; let zz = z - gap - r + .25;
    for (let i = 0; i < n; i++) { const x = (o.zig ? (i % 2 ? 1.0 : -1.0) : 0), cy = .42, b = { k: 'ball', c: V3(x, cy, zz), r, y0: cy, ph: i * 1.7 }; COL.push(b);
      const m = new THREE.Mesh(GEO.sph, new THREE.MeshPhysicalMaterial({ color: C(i % 2 ? '#ff2a3a' : '#ff4a2a'), roughness: .25, clearcoat: LOW ? 0 : 1, clearcoatRoughness: .08, sheen: LOW ? 0 : .3, sheenColor: C('#ffb0b0') })); m.scale.setScalar(r); m.castShadow = true; m.receiveShadow = true; par.add(m); b.mesh = m; b.foam = foamRing(par, x, zz, Math.sqrt(Math.max(.1, r * r - cy * cy)));
      const band = new THREE.Mesh(GEO.tor, gloss('#ffffff')); band.scale.set(r * 1.005, r * 1.005, .35); band.rotation.x = Math.PI / 2; m.add(band); band.scale.set(1.005, 1.005, .22);
      MODS.push(dt => { b.c.y = b.y0 + Math.sin(tNow * 1.3 + b.ph) * .06; m.position.copy(b.c); b.foam.scale.setScalar(1 + Math.sin(tNow * 1.3 + b.ph) * .04); m.rotation.z = Math.sin(tNow * .9 + b.ph) * .04; });
      zz -= step; }
    return n * step + gap * .5; },
  sweeper(par, z, o) { const R0 = 6.6, cz = z - R0, w = o.w || 1.1, arms = o.arms || 1; const disc = { k: 'disc', cx: 0, cz, r: R0, top: TOPY, w: 0 }; COL.push(disc);
    foamRing(par, 0, cz, R0 + .1); const base = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0 + .1, 1.4, 64), quiltMat('#2ac87a', 6, 1)); base.position.set(0, TOPY - .7, cz); base.castShadow = base.receiveShadow = true; par.add(base);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R0, .28, 16, 80), new THREE.MeshPhysicalMaterial({ map: STRIPE_YB, roughness: .3, clearcoat: LOW ? 0 : .8 })); ring.rotation.x = Math.PI / 2; ring.position.set(0, TOPY, cz); par.add(ring);
    const post = new THREE.Mesh(GEO.cyl, new THREE.MeshPhysicalMaterial({ map: STRIPE_RW, roughness: .3, clearcoat: LOW ? 0 : .8 })); post.scale.set(.7, 2.6, .7); post.position.set(0, TOPY + 1.3, cz); post.castShadow = true; par.add(post); COL.push({ k: 'post', x: 0, z: cz, r: .7, y0: TOPY - 1, y1: TOPY + 2.6 });
    const hub = new THREE.Group(); hub.position.set(0, TOPY, cz); par.add(hub);
    const bars = []; for (let k = 0; k < arms; k++) { const arm = new THREE.Group(); arm.rotation.y = k * Math.PI; hub.add(arm); const hy = o.high && k % 2 ? 1.5 : .55; const bar = new THREE.Mesh(GEO.cyl, new THREE.MeshPhysicalMaterial({ color: C('#ff3a5a'), roughness: .3, clearcoat: LOW ? 0 : 1 })); bar.scale.set(.3, R0 - .7, .3); bar.rotation.z = Math.PI / 2; bar.position.set((R0 - .7) / 2 + .7, hy, 0); bar.castShadow = true; arm.add(bar);
      for (let i = 1; i < 6; i++) { const ri = new THREE.Mesh(GEO.tor, gloss('#ffffff')); ri.scale.set(.31, .31, .5); ri.rotation.y = Math.PI / 2; ri.position.set(.7 + i * (R0 - .7) / 6, hy, 0); arm.add(ri); }
      const tip = add(GEO.sph, gloss('#ffd02a'), arm, R0 - .05, hy, 0); tip.scale.setScalar(.42); bars.push({ arm, hy, a: k * Math.PI }); }
    const W = (o.sp || 1.0) * (o.dir || 1); let ang = 0;
    for (const b of bars) { const hz = { a: V3(), b: V3(), r: .33, vel: p => V3(-W * (p.z - cz), 0, W * (p.x - 0)), low: b.hy < 1 }; HZ.push(hz); b.hz = hz; }
    MODS.push(dt => { ang += W * dt; hub.rotation.y = ang; for (const b of bars) { const a = ang + b.a; b.hz.a.set(Math.cos(a) * .7, TOPY + b.hy, cz - Math.sin(a) * .7); b.hz.b.set(Math.cos(a) * (R0 - .05), TOPY + b.hy, cz - Math.sin(a) * (R0 - .05)); } });
    COURSE.aiHint.push({ z0: z, z1: z - 2 * R0, kind: 'sweep' });
    return 2 * R0; },
  punch(par, z, o) { const L = o.len || 18, W2 = 1.4, n = o.n || 3; padMesh(par, 0, z - L / 2, W2 * 2, L, '#ffd02a'); addBox(-W2, W2, z, z - L, TOPY);
    const sides = o.both ? [1, -1] : [1]; const gloves = [];
    for (const s of sides) { const wall = new THREE.Mesh(rbox(.8, 3.6, L - 1, .35), quiltMat('#1a8ae0', 1, 6)); wall.position.set(s * (W2 + 1.2), TOPY + .8, z - L / 2); wall.castShadow = wall.receiveShadow = true; par.add(wall); addBox(s * (W2 + .8), s * (W2 + 1.6), z - .5, z - L + .5, TOPY + 2.6, { solid: 1 }); }
    for (let i = 0; i < n; i++) { const s = sides[i % sides.length], gz = z - L * (i + 1) / (n + 1), g = new THREE.Group(); par.add(g);
      const arm = add(GEO.cyl, gloss('#c8d0dc', { metalness: .6, roughness: .3 }), g, 0, 0, 0); arm.rotation.z = Math.PI / 2; const glove = new THREE.Group(); g.add(glove);
      const gm = gloss('#ff2a3a'); add(GEO.sph, gm, glove, 0, 0, 0).scale.set(.62, .55, .55); add(GEO.sph, gm, glove, s * .1, .3, .28).scale.set(.32, .26, .26); { const cf = add(GEO.cyl, gloss('#ffffff'), glove, s * .5, 0, 0); cf.scale.set(.5, .28, .5); cf.rotation.z = Math.PI / 2; }
      g.position.set(s * (W2 + .8), TOPY + 1.05, gz); const gl = { s, g, glove, arm, gz, ph: i * 1.3 + (o.ph || 0), per: o.per || 2.6, ext: 0, prev: 0, hz: { a: V3(), b: V3(), r: .62, vel: null, pow: 1.3 } };
      gl.hz.vel = () => V3(-gl.s * Math.max(0, (gl.ext - gl.prev) / Math.max(1e-3, gl.dt || .016)), 0, 0); HZ.push(gl.hz); gloves.push(gl); }
    MODS.push(dt => { for (const gl of gloves) { const u = ((gameT + gl.ph) % gl.per) / gl.per; const e = u < .62 ? 0 : u < .7 ? (u - .62) / .08 : u < .84 ? 1 : 1 - (u - .84) / .16; gl.prev = gl.ext; gl.ext = e * (W2 * 2 + .4); gl.dt = dt; gl.warn = u > .45 && u < .62;
      gl.glove.position.x = -gl.s * gl.ext; gl.glove.scale.setScalar(gl.warn ? 1 + Math.sin(tNow * 40) * .04 : 1); gl.arm.scale.set(.12, Math.max(.01, gl.ext), .12); gl.arm.position.x = -gl.s * gl.ext / 2; gl.hz.a.set(gl.s * (W2 + .8) - gl.s * gl.ext, TOPY + 1.05, gl.gz); gl.hz.b.copy(gl.hz.a); gl.hz.live = gl.ext > .3 && gl.ext >= gl.prev; } });
    COURSE.aiHint.push({ z0: z, z1: z - L, kind: 'punch', gloves }); return L; },
  stones(par, z, o) { const n = o.n || 5, r = 1.3, step = 3.25; let zz = z - .8 - r; const st = [];
    for (let i = 0; i < n; i++) { const x = (i % 2 ? 1 : -1) * (o.spread || 1.5), d = { k: 'disc', cx: x, cz: zz, r, top: TOPY - .05, base: TOPY - .05, w: 0, tx: 0, tz: 0, load: 0, sink: 0 }; COL.push(d); st.push(d);
      const m = new THREE.Group(); add(GEO.cyl, quiltMat(PADC[(i + 1) % PADC.length], 2, 1), m, 0, -.45, 0).scale.set(r, .9, r); const rim = add(GEO.tor, gloss('#ffffff'), m, 0, 0, 0); rim.scale.set(r, r, .9); rim.rotation.x = Math.PI / 2; shadowAll(m); par.add(m); d.mesh = m; d.foam = foamRing(par, x, zz, r + .05); zz -= step; }
    MODS.push(dt => { for (const d of st) { d.sink = d.load > 0 ? Math.min(o.sinkMax || .75, d.sink + dt * (o.sinkSp || .28)) : Math.max(0, d.sink - dt * .5); d.top = d.base - d.sink + Math.sin(tNow * 1.6 + d.cx * 3 + d.cz) * .04; d.tx *= .9; d.tz *= .9; d.load = 0;
      d.mesh.position.set(d.cx, d.top, d.cz); d.mesh.rotation.set(d.tz * 6, 0, -d.tx * 6); d.foam.material.opacity = .85 + d.sink * .2; d.foam.scale.setScalar(1 + d.sink * .25); } });
    COURSE.aiHint.push({ z0: z, z1: zz + r, kind: 'stones', st }); return z - (zz + step) + r + .8; },
  logs(par, z, o) { const n = o.n || 3, r = 1.0, gap = .55, step = 2 * r + gap, L = 6; let zz = z - gap - r; const lg = [];
    for (let i = 0; i < n; i++) { const cy = TOPY - .5, w = (o.sp || 2.0) * (i % 2 && o.alt ? -1 : 1), d = { k: 'log', x0: -L / 2, x1: L / 2, y: cy, z: zz, r, w }; COL.push(d); lg.push(d);
      const m = new THREE.Mesh(GEO.cyl, new THREE.MeshPhysicalMaterial({ map: stripeTex(PADC[i % PADC.length], '#ffffff', 12, false), roughness: .3, clearcoat: LOW ? 0 : .8 })); m.scale.set(r, L, r); m.rotation.z = Math.PI / 2; m.position.set(0, cy, zz); m.castShadow = m.receiveShadow = true; par.add(m); d.mesh = m; for (const s2 of [-1, 1]) foamStrip(par, 0, zz + s2 * .87, L + .3, 0);
      for (const s of [-1, 1]) { const cap = add(GEO.cyl, gloss('#ffffff'), par, s * (L / 2 + .06), cy, zz); cap.scale.set(r * 1.06, .12, r * 1.06); cap.rotation.z = Math.PI / 2; } zz -= step; }
    MODS.push(dt => { for (const d of lg) d.mesh.rotation.x += d.w * dt; });
    return n * step + gap; },
  hammers(par, z, o) { const L = o.len || 18, W2 = 2.0, n = o.n || 3; padMesh(par, 0, z - L / 2, W2 * 2, L, '#ff8a1a'); addBox(-W2, W2, z, z - L, TOPY);
    const py = TOPY + 6.2, len = 4.6; const gan = new THREE.Group(); par.add(gan); for (const s of [-1, 1]) for (const zz of [z - .8, z - L + .8]) { const p = add(GEO.cylLo, gloss('#e8eef4', { metalness: .5 }), gan, s * 3.4, TOPY + 3.1, zz); p.scale.set(.18, 6.4, .18); }
    for (const s of [-1, 1]) { const b = add(GEO.cylLo, new THREE.MeshPhysicalMaterial({ map: STRIPE_YB, roughness: .3 }), gan, s * 3.4, py, z - L / 2); b.scale.set(.22, L - 1.6, .22); b.rotation.x = Math.PI / 2; }
    const hs = []; for (let i = 0; i < n; i++) { const hz0 = z - L * (i + 1) / (n + 1), piv = new THREE.Group(); piv.position.set(0, py, hz0); par.add(piv); const bar = add(new THREE.BoxGeometry(6.8, .25, .25), gloss('#e8eef4', { metalness: .5 }), par, 0, py, hz0);
      const rod = add(GEO.cylLo, gloss('#2a2a3a', { metalness: .6 }), piv, 0, -len / 2, 0); rod.scale.set(.07, len, .07); const head = new THREE.Group(); head.position.y = -len; piv.add(head);
      const hm = add(GEO.cyl, new THREE.MeshPhysicalMaterial({ map: stripeTex(PADC[(i * 2) % PADC.length], '#ffffff', 6, false), roughness: .3, clearcoat: LOW ? 0 : .9 }), head, 0, 0, 0); hm.scale.set(.75, 1.9, .75); hm.rotation.z = Math.PI / 2; hm.castShadow = true;
      for (const s of [-1, 1]) add(GEO.sph, gloss('#ffffff'), head, s * .95, 0, 0).scale.set(.2, .76, .76);
      const h = { piv, hz0, A: o.amp || 1.0, w: o.sp || 1.9, ph: i * 1.9, hz: { a: V3(), b: V3(), r: .78, pow: 1.4, vel: null } }; h.hz.vel = () => V3(Math.cos(h.th) * h.dth * len, Math.sin(h.th) * h.dth * len, 0); HZ.push(h.hz); hs.push(h); }
    MODS.push(dt => { for (const h of hs) { const t = gameT * h.w + h.ph; h.th = h.A * Math.sin(t); h.dth = h.A * h.w * Math.cos(t); h.piv.rotation.z = h.th; const hx = Math.sin(h.th) * len, hy = py - Math.cos(h.th) * len; h.hz.a.set(hx - Math.cos(h.th) * .9, hy - Math.sin(h.th) * .9, h.hz0); h.hz.b.set(hx + Math.cos(h.th) * .9, hy + Math.sin(h.th) * .9, h.hz0); } });
    COURSE.aiHint.push({ z0: z, z1: z - L, kind: 'hammers', hs }); return L; },
  spinner(par, z, o) { const R0 = 5.4, cz = z - R0, W = (o.sp || .7) * (o.dir || 1); const disc = { k: 'disc', cx: 0, cz, r: R0, top: TOPY, w: W }; COL.push(disc); foamRing(par, 0, cz, R0 + .05);
    const g = new THREE.Group(); g.position.set(0, TOPY, cz); par.add(g); const base = add(new THREE.CylinderGeometry(R0, R0, 1.2, 64), new THREE.MeshPhysicalMaterial({ map: stripeTex('#b45aff', '#ffffff', 16, true), roughness: .35, clearcoat: LOW ? 0 : .7 }), g, 0, -.6, 0); base.castShadow = base.receiveShadow = true;
    const top = add(new THREE.CircleGeometry(R0 - .05, 64), quiltMat('#ffd02a', 4, 4), g, 0, .005, 0); top.rotation.x = -Math.PI / 2; top.receiveShadow = true;
    const posts = []; const np = o.posts || 3; for (let i = 0; i < np; i++) { const a = i / np * TAU, pr = 2.9; const pm = add(GEO.cap, gloss(PADC[i % PADC.length]), g, Math.cos(a) * pr, 1.1, Math.sin(a) * pr); pm.scale.set(1.2, 1, 1.2); pm.castShadow = true; const pc = { k: 'post', x: 0, z: 0, r: .62, y0: TOPY - 1, y1: TOPY + 2.2, a, pr }; COL.push(pc); posts.push(pc); }
    let ang = 0; MODS.push(dt => { ang += W * dt; g.rotation.y = -ang; for (const p of posts) { p.x = Math.cos(p.a + ang) * p.pr; p.z = cz + Math.sin(p.a + ang) * p.pr; } });
    return 2 * R0; },
  // --- new obstacles (courses 9–13) ---
  // trampolines over open water: land on one and you are launched to the next
  tramp(par, z, o) { const n = o.n || 4, r = 1.55, step = o.step || 6.1; let zz = z - .5 - r; const st = [];
    for (let i = 0; i < n; i++) { const x = o.zig ? (i % 2 ? 1.5 : -1.5) : 0, top = TOPY - .25, d = { k: 'disc', cx: x, cz: zz, r, top, w: 0, bounce: o.bounce || 12.4, sq: 0 }; COL.push(d); st.push(d);
      const g = new THREE.Group(); g.position.set(x, top, zz); par.add(g); const rim = add(GEO.tor, new THREE.MeshPhysicalMaterial({ map: stripeTex(PADC[i % PADC.length], '#ffffff', 16, true), roughness: .3, clearcoat: LOW ? 0 : .8 }), g, 0, 0, 0); rim.scale.set(r, r, 2.2); rim.rotation.x = Math.PI / 2; rim.castShadow = true;
      const mat = add(new THREE.CircleGeometry(r - .12, 40), new THREE.MeshStandardMaterial({ color: '#1b1f2e', roughness: .55 }), g, 0, .02, 0); mat.rotation.x = -Math.PI / 2; mat.receiveShadow = true;
      const dot = add(new THREE.RingGeometry(.35, .6, 32), new THREE.MeshStandardMaterial({ color: '#ffd02a', roughness: .5 }), g, 0, .03, 0); dot.rotation.x = -Math.PI / 2;
      for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4, lg = add(GEO.cylLo, gloss('#c8d0dc', { metalness: .6 }), par, x + Math.cos(a) * (r - .1), top - 1, zz + Math.sin(a) * (r - .1)); lg.scale.set(.08, 2, .08); }
      d.g = g; d.mat = mat; d.dot = dot; foamRing(par, x, zz, .5); zz -= step; }
    MODS.push(dt => { for (const d of st) { d.sq = Math.max(0, d.sq - dt * 3); const k = Math.sin(d.sq * Math.PI) * d.sq; d.mat.position.y = d.dot.position.y = .02 - k * .35; } });
    COURSE.aiHint.push({ z0: z, z1: zz + step - r - 1, kind: 'stones', st, air: 1 }); return z - (zz + step - r) + .5; },
  // narrow wobbly beam that rocks side to side
  wobble(par, z, o) { const L = o.len || 16, w = o.w || 1.5, amp = o.amp || 9, sp = o.sp || 1.5; const c = addBox(-w / 2, w / 2, z, z - L, TOPY, { px: 0 });
    const g = new THREE.Group(); g.position.set(0, TOPY - .55, z - L / 2); par.add(g); const beam = add(rbox(w, 1.1, L, .45), quiltMat('#ff3a5a', 1, Math.round(L / 2)), g, 0, 0, 0); beam.castShadow = beam.receiveShadow = true;
    const stripe = add(new THREE.PlaneGeometry(.18, L - .6), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .5 }), g, 0, .56, 0); stripe.rotation.x = -Math.PI / 2;
    for (const zz of [z - .6, z - L + .6]) { const pv = add(GEO.cyl, gloss('#ffd02a'), par, 0, TOPY - 1.3, zz); pv.scale.set(.5, 1.6, .5); }
    foamStrip(par, 0, z - L / 2, L, Math.PI / 2);
    MODS.push(dt => { const a = Math.sin(gameT * sp); c.px = a * amp; g.rotation.z = -a * .13; });
    COURSE.aiHint.push({ z0: z, z1: z - L, kind: 'beam' }); return L; },
  // conveyor belts: one pushes you back, the others sideways off the edge
  conveyor(par, z, o) { const L = o.len || 18, W = 6, n = (o.dirs || ['b', 'l', 'r']).length, seg = L / n, sp = o.sp || 2.4;
    padMesh(par, 0, z - L / 2, W + .8, L, '#3a4050');
    (o.dirs || ['b', 'l', 'r']).forEach((d, i) => { const za = z - i * seg, zb = za - seg + .25, cvx = d === 'l' ? -sp : d === 'r' ? sp : 0, cvz = d === 'b' ? sp : 0; addBox(-W / 2, W / 2, za, zb, TOPY + .03, { cvx, cvz });
      const t = (() => { const c = cnv(128, 128), g = c.getContext('2d'); g.fillStyle = '#1b2230'; g.fillRect(0, 0, 128, 128); g.fillStyle = d === 'b' ? '#ffd02a' : '#3ad8ff'; for (let k = 0; k < 2; k++) { g.beginPath(); const y = k * 64 + 14; g.moveTo(24, y + 34); g.lineTo(64, y); g.lineTo(104, y + 34); g.lineTo(104, y + 50); g.lineTo(64, y + 16); g.lineTo(24, y + 50); g.fill(); } const tt = ctex(c); tt.wrapS = tt.wrapT = THREE.RepeatWrapping; return tt; })();
      const belt = add(new THREE.PlaneGeometry(W, seg - .25), new THREE.MeshStandardMaterial({ map: t, roughness: .6, emissive: C(d === 'b' ? '#ffd02a' : '#3ad8ff'), emissiveMap: t, emissiveIntensity: .25 }), par, 0, TOPY + .035, (za + zb) / 2); belt.rotation.x = -Math.PI / 2;
      if (d === 'b') { belt.rotation.z = Math.PI; t.repeat.set(W / 2, (seg - .25) / 2); } else { belt.rotation.z = d === 'l' ? Math.PI / 2 : -Math.PI / 2; belt.geometry = new THREE.PlaneGeometry(seg - .25, W); t.repeat.set((seg - .25) / 2, W / 2); }
      for (const zz of [za - .1, zb + .1]) { const rl = add(GEO.cylLo, gloss('#c8d0dc', { metalness: .7 }), par, 0, TOPY, zz); rl.scale.set(.16, W + .4, .16); rl.rotation.z = Math.PI / 2; }
      MODS.push(dt => { t.offset.y -= dt * sp / 2; }); });
    return L; },
  // water cannons blast across the pad
  cannons(par, z, o) { const L = o.len || 16, W2 = 2.4, n = o.n || 3; padMesh(par, 0, z - L / 2, W2 * 2, L, '#2ac87a'); addBox(-W2, W2, z, z - L, TOPY); const jets = [];
    for (let i = 0; i < n; i++) { const s = o.both ? (i % 2 ? -1 : 1) : 1, gz = z - L * (i + 1) / (n + 1), g = new THREE.Group(); g.position.set(s * (W2 + 1.3), TOPY, gz); par.add(g);
      const post = add(GEO.cylLo, gloss('#e8eef4', { metalness: .5 }), g, 0, -.6, 0); post.scale.set(.25, 3, .25); const body = add(GEO.cyl, gloss('#1a6ae0'), g, 0, .85, 0); body.scale.set(.5, 1.1, .5); body.rotation.z = Math.PI / 2;
      const nozM = new THREE.MeshStandardMaterial({ color: '#ffd02a', emissive: C('#ff2a2a'), emissiveIntensity: 0, roughness: .3 }); const noz = add(GEO.cyl, nozM, g, -s * .7, .85, 0); noz.scale.set(.34, .4, .34); noz.rotation.z = Math.PI / 2;
      const jm = new THREE.MeshStandardMaterial({ color: '#dff8ff', emissive: C('#7ad8ff'), emissiveIntensity: .35, transparent: true, opacity: .8, roughness: .1, depthWrite: false }); const jet = add(GEO.cylLo, jm, g, 0, .85, 0); jet.rotation.z = Math.PI / 2; jet.visible = false;
      const j = { s, g, gz, noz, nozM, jet, ph: i * 1.1 + (o.ph || 0), per: o.per || 2.8, ext: 0, prev: 0, warn: false, hz: { a: V3(), b: V3(), r: .5, pow: 1.15, vel: null, live: false } };
      j.hz.vel = () => V3(-j.s * 8.5, 0, 0); HZ.push(j.hz); jets.push(j); }
    MODS.push(dt => { for (const j of jets) { const u = ((gameT + j.ph) % j.per) / j.per; j.warn = u > .4 && u < .6; const on = u >= .6 && u < .86; const grow = on ? Math.min(1, (u - .6) / .05) : 0; j.prev = j.ext; j.ext = on ? 1 : 0;
        j.nozM.emissiveIntensity = j.warn ? (Math.sin(tNow * 30) > 0 ? 1.4 : .2) : 0; j.noz.scale.x = j.warn ? .38 + Math.sin(tNow * 40) * .03 : .34;
        const len = grow * (W2 * 2 + 2.2); j.jet.visible = len > .05; j.jet.scale.set(.32 + Math.sin(tNow * 50) * .03, len, .32); j.jet.position.x = -j.s * (len / 2 + .9);
        j.hz.live = on && grow > .5; j.hz.a.set(j.s * (W2 + .4), TOPY + .85, j.gz); j.hz.b.set(j.s * (W2 + .4) - j.s * len, TOPY + .85, j.gz);
        if (on && Math.random() < .6) SPR.emit(V3(j.hz.b.x, TOPY + .85, j.gz), V3(-j.s * rnd(1, 3), rnd(.5, 2.5), rnd(-1, 1)), [2.4, 2.6, 2.8], rnd(.15, .3), .5, 9); } });
    COURSE.aiHint.push({ z0: z, z1: z - L, kind: 'punch', gloves: jets }); return L; },
  // trapdoor tiles: a warning flash, then the tile flips open
  flip(par, z, o) { const rows = o.rows || 5, ts = 2.2, gp = .14, per = o.per || 3.2, open = 1.05, warn = .7; const tiles = [];
    for (let r = 0; r < rows; r++) { const tz = z - gp - ts / 2 - r * (ts + gp); const row = [];
      for (let cI = 0; cI < 3; cI++) { const tx = (cI - 1) * (ts + gp); const c = addBox(tx - ts / 2, tx + ts / 2, tz + ts / 2, tz - ts / 2, TOPY, { off: false });
        const piv = new THREE.Group(); piv.position.set(tx - ts / 2, TOPY, tz); par.add(piv); const m = new THREE.MeshPhysicalMaterial({ color: C(PADC[(r + cI * 2) % PADC.length]), roughness: .35, clearcoat: LOW ? 0 : .7, emissive: C('#ff1a1a'), emissiveIntensity: 0 });
        const tile = add(rbox(ts, .5, ts, .18), m, piv, ts / 2, -.25, 0); tile.castShadow = tile.receiveShadow = true;
        const t = { c, piv, m, tx, tz, ph: (r * .37 + cI / 3) * per + (o.ph || 0), u: 0 }; row.push(t); tiles.push(t); }
      }
    // frame around the grid
    const fw = 3 * ts + 2 * gp + .3, fl = rows * (ts + gp) + gp; for (const s of [-1, 1]) { const b = add(GEO.cylLo, new THREE.MeshPhysicalMaterial({ map: STRIPE_RW, roughness: .3 }), par, s * fw / 2, TOPY - .2, z - fl / 2); b.scale.set(.18, fl, .18); b.rotation.x = Math.PI / 2; }
    foamRect(par, 0, z - fl / 2, fw, fl);
    MODS.push(dt => { for (const t of tiles) { const u = ((gameT + t.ph) % per + per) % per; t.u = u; const isWarn = u >= per - open - warn && u < per - open, isOpen = u >= per - open; t.c.off = isOpen && u > per - open + .08;
        const tgt = isOpen ? 1.35 : 0; t.piv.rotation.z = lerp(t.piv.rotation.z, -tgt, Math.min(1, dt * (isOpen ? 14 : 6))); t.m.emissiveIntensity = isWarn ? (Math.sin(tNow * 22) > 0 ? .9 : .1) : 0; t.piv.position.y = TOPY + (isWarn ? Math.sin(tNow * 50) * .02 : 0); } });
    COURSE.aiHint.push({ z0: z, z1: z - fl, kind: 'flip', tiles, per, open, warn, ts, gp }); return fl + .1; },
  // pistons rising and sinking out of the water
  pistons(par, z, o) { const n = o.n || 6, r = 1.2, step = o.step || 2.9, sp = o.sp || 1.5, amp = o.amp || .5; let zz = z - .6 - r; const st = [];
    for (let i = 0; i < n; i++) { const x = (i % 2 ? 1 : -1) * (o.spread || 1.1), base = TOPY - .25, ph = i * (o.ph || 1.25), d = { k: 'disc', cx: x, cz: zz, r, top: base, w: 0 }; COL.push(d); st.push(d);
      const g = new THREE.Group(); g.position.set(x, base, zz); par.add(g); const col = add(GEO.cyl, new THREE.MeshPhysicalMaterial({ map: stripeTex(PADC[(i + 3) % PADC.length], '#ffffff', 10, false), roughness: .3, clearcoat: LOW ? 0 : .7 }), g, 0, -2.2, 0); col.scale.set(r, 4.4, r); col.castShadow = true;
      const cap = add(new THREE.CircleGeometry(r - .02, 40), quiltMat('#ffffff', 2, 2), g, 0, .005, 0); cap.rotation.x = -Math.PI / 2; cap.receiveShadow = true; const rim = add(GEO.tor, gloss('#ffd02a'), g, 0, 0, 0); rim.scale.set(r, r, .7); rim.rotation.x = Math.PI / 2;
      foamRing(par, x, zz, r + .05); d.g = g; d.base = base; d.ph = ph; zz -= step; }
    MODS.push(dt => { for (const d of st) { d.top = d.base + amp * Math.sin(gameT * sp + d.ph); d.g.position.y = d.top; } });
    COURSE.aiHint.push({ z0: z, z1: zz + step - r - 1, kind: 'stones', st, air: 1 }); return z - (zz + step - r) + .6; },
};
// course recipes: 8 handcrafted levels
const LEVELS = [
  { n: T('קפיצה לבריכה', 'Pool Party'), ic: '🏖️', g: 'linear-gradient(150deg,#3ad8ff,#1a8ae0)', mods: [['balls', { n: 3 }], ['sweeper', { sp: .75 }], ['stones', { n: 4, sinkSp: .18 }], ['balls', { n: 3 }]], ai: .55 },
  { n: T('הגלגלים המתגלגלים', 'Rolling Rollers'), ic: '🌀', g: 'linear-gradient(150deg,#ffd84a,#ff8a1a)', mods: [['logs', { n: 2, sp: 1.5 }], ['punch', { n: 3, per: 2.8 }], ['balls', { n: 3 }], ['spinner', { sp: .6 }]], ai: .6 },
  { n: T('אבני הקפיצה', 'Hop Stones'), ic: '🪨', g: 'linear-gradient(150deg,#7ae07a,#1a9a5a)', mods: [['stones', { n: 5 }], ['sweeper', { sp: 1.0 }], ['balls', { n: 4 }], ['hammers', { n: 3, sp: 1.7 }]], ai: .64 },
  { n: T('הפטישים המתנדנדים', 'Swing Hammers'), ic: '🔨', g: 'linear-gradient(150deg,#ff9a6a,#e0302a)', mods: [['hammers', { n: 3 }], ['logs', { n: 3, sp: 2 }], ['spinner', {}], ['punch', { n: 3, per: 2.6 }], ['balls', { n: 4 }]], ai: .68 },
  { n: T('אגרופי בוקסינג', 'Boxing Alley'), ic: '🥊', g: 'linear-gradient(150deg,#ff6a8a,#b41a5a)', mods: [['punch', { n: 4, both: 1, per: 2.4 }], ['balls', { n: 4, zig: 1 }], ['sweeper', { arms: 2, sp: .9 }], ['stones', { n: 5 }], ['logs', { n: 3, sp: 2.1 }]], ai: .72 },
  { n: T('הדיסק המסתובב', 'Spin Cycle'), ic: '💫', g: 'linear-gradient(150deg,#c88aff,#6a2ad8)', mods: [['stones', { n: 6, sinkSp: .38 }], ['hammers', { n: 4, sp: 2.1 }], ['logs', { n: 3, sp: 2.3, alt: 1 }], ['spinner', { posts: 4, sp: .9 }], ['punch', { n: 4, both: 1, per: 2.3 }]], ai: .76 },
  { n: T('סערה בבריכה', 'Splash Storm'), ic: '🌊', g: 'linear-gradient(150deg,#5ae0e0,#1a6aa8)', mods: [['sweeper', { arms: 2, sp: 1.15 }], ['punch', { n: 4, both: 1, per: 2.1 }], ['balls', { n: 5, zig: 1 }], ['hammers', { n: 4, sp: 2.3 }], ['stones', { n: 6, sinkSp: .4 }], ['logs', { n: 3, sp: 2.4, alt: 1 }]], ai: .8 },
  { n: T('גמר האלופים', 'Champions Final'), ic: '🏆', g: 'linear-gradient(150deg,#ffe46a,#ff3a5a)', mods: [['balls', { n: 5, zig: 1 }], ['logs', { n: 3, sp: 2.5, alt: 1 }], ['sweeper', { arms: 2, sp: 1.25 }], ['stones', { n: 6, sinkSp: .42 }], ['punch', { n: 5, both: 1, per: 2 }], ['hammers', { n: 4, sp: 2.4 }], ['spinner', { posts: 4, sp: 1.0 }]], ai: .85 },
  { n: T('לגונת הטרמפולינות', 'Trampoline Lagoon'), ic: '🤸', env: 'lagoon', g: 'linear-gradient(150deg,#5af0c8,#0a9a8a)', mods: [['tramp', { n: 3 }], ['wobble', { len: 14, amp: 7 }], ['balls', { n: 3 }], ['tramp', { n: 4, zig: 1 }], ['pistons', { n: 5, sp: 1.2 }]], ai: .74 },
  { n: T('תותחי השקיעה', 'Sunset Cannons'), ic: '🌅', env: 'sunset', g: 'linear-gradient(150deg,#ffb04a,#e0306a)', mods: [['cannons', { n: 3 }], ['conveyor', { dirs: ['b', 'l', 'r'], sp: 2.2 }], ['stones', { n: 5 }], ['cannons', { n: 4, both: 1, per: 2.6 }], ['tramp', { n: 3, zig: 1 }]], ai: .77 },
  { n: T('לילה זוהר', 'Glow Night'), ic: '🌙', env: 'night', g: 'linear-gradient(150deg,#2a4a9a,#060c2a)', mods: [['flip', { rows: 4 }], ['pistons', { n: 6 }], ['sweeper', { sp: 1.0 }], ['cannons', { n: 3, both: 1 }], ['flip', { rows: 5, per: 2.9 }]], ai: .79 },
  { n: T('ריצת דמדומים', 'Twilight Run'), ic: '🌆', env: 'dusk', g: 'linear-gradient(150deg,#ff8ac0,#4a2a9a)', mods: [['conveyor', { dirs: ['l', 'b', 'r', 'b'], len: 22, sp: 2.5 }], ['wobble', { len: 16, amp: 9, sp: 1.7 }], ['hammers', { n: 3, sp: 2.1 }], ['pistons', { n: 6, sp: 1.7 }], ['tramp', { n: 4, zig: 1 }], ['flip', { rows: 4, per: 2.8 }]], ai: .82 },
  { n: T('גמר חצות ניאון', 'Neon Midnight Final'), ic: '🎆', env: 'neon', g: 'linear-gradient(150deg,#ff4ae0,#2a0a6a)', mods: [['tramp', { n: 4, zig: 1 }], ['cannons', { n: 4, both: 1, per: 2.4 }], ['flip', { rows: 5, per: 2.7 }], ['wobble', { len: 16, amp: 10, sp: 1.9 }], ['pistons', { n: 7, sp: 1.8 }], ['conveyor', { dirs: ['r', 'b', 'l'], sp: 2.8 }], ['punch', { n: 4, both: 1, per: 2.2 }]], ai: .86 },
];
const ENDLESS_POOL = [['balls', d => ({ n: 3 + Math.floor(d * 3), zig: d > .4 ? 1 : 0 })], ['sweeper', d => ({ sp: .8 + d * .6, arms: d > .5 ? 2 : 1 })], ['punch', d => ({ n: 3 + Math.floor(d * 2), both: d > .4 ? 1 : 0, per: 2.8 - d * .8 })], ['stones', d => ({ n: 4 + Math.floor(d * 3), sinkSp: .25 + d * .2 })], ['logs', d => ({ n: 2 + Math.floor(d * 2), sp: 1.6 + d * 1.2, alt: d > .5 ? 1 : 0 })], ['hammers', d => ({ n: 3 + Math.floor(d * 2), sp: 1.8 + d * .7 })], ['spinner', d => ({ sp: .7 + d * .5, posts: d > .5 ? 4 : 3 })], ['tramp', d => ({ n: 3 + Math.floor(d * 2), zig: d > .4 ? 1 : 0 })], ['wobble', d => ({ len: 12 + d * 4, amp: 6 + d * 4 })], ['conveyor', d => ({ sp: 2 + d * .8 })], ['cannons', d => ({ n: 3 + Math.floor(d * 2), both: d > .4 ? 1 : 0, per: 3 - d * .6 })], ['flip', d => ({ rows: 3 + Math.floor(d * 2), per: 3.3 - d * .5 })], ['pistons', d => ({ n: 4 + Math.floor(d * 3), sp: 1.2 + d * .6 })]];

/* ================= scenery (stands, crowd, palms, buoys) ================= */
let SCEN = null;
function buildScenery(len) { if (SCEN) { scene.remove(SCEN); SCEN.traverse(o => { if (o.geometry && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose(); }); } SCEN = new THREE.Group(); scene.add(SCEN);
  const z0 = 20, z1 = -len - 30, L = z0 - z1, zc = (z0 + z1) / 2;
  poolFloor = new THREE.Mesh(new THREE.PlaneGeometry(44, L), new THREE.MeshStandardMaterial({ map: (() => { const t = TILE.clone(); t.needsUpdate = true; t.repeat.set(11, L / 4); return t; })(), emissive: C('#9af0ff'), emissiveIntensity: .5, emissiveMap: CA1, roughness: .8 })); poolFloor.rotation.x = -Math.PI / 2; poolFloor.position.set(0, -3, zc); SCEN.add(poolFloor); CA1.repeat.set(4, L / 10);
  // pool deck + walls
  for (const s of [-1, 1]) { const deck = add(new THREE.BoxGeometry(14, 1.6, L), std('#f4e8d4', { roughness: .85 }), SCEN, s * 29, .3, zc); deck.receiveShadow = true; const edge = add(new THREE.BoxGeometry(.6, .5, L), std('#ffffff', { roughness: .5 }), SCEN, s * 22.1, 1.15, zc); edge.receiveShadow = true;
    // bleachers with crowd
    for (let k = 0; k < 4; k++) { const st = add(new THREE.BoxGeometry(3, .7 + k * 1.2, L - 10), std(k % 2 ? '#1a6ae0' : '#1a8ae0', { roughness: .7 }), SCEN, s * (31 + k * 3), 1.1 + (.7 + k * 1.2) / 2, zc); st.receiveShadow = true; }
    // shade sails
    for (let z = z0 - 10; z > z1 + 10; z -= 26) { const sail = add(new THREE.ConeGeometry(7, 2.2, 3), std(['#ff3a5a', '#ffd02a', '#ffffff'][Math.abs(Math.round(z / 26)) % 3], { roughness: .6, side: THREE.DoubleSide }), SCEN, s * 36, 12, z); sail.rotation.y = .4; const pole = add(GEO.cylLo, std('#dfe6ee', { metalness: .6 }), SCEN, s * 33, 6, z); pole.scale.set(.15, 12, .15); }
  }
  buildCrowd(SCEN, z0, L); if (L < 1500) buildLights(SCEN, z0, z1);
  // palms
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, p = new THREE.Group(), h = 7 + Math.random() * 4; for (let k = 0; k < 7; k++) { const seg = add(GEO.cylLo, std('#9a6a3a', { roughness: .9 }), p, Math.sin(k * .3) * .3 * k / 6, k * h / 7 + h / 14, 0); seg.scale.set(.32 - k * .025, h / 7 + .05, .32 - k * .025); }
    const fg = new THREE.PlaneGeometry(.9, 4.2, 1, 6); fg.translate(0, 2.1, 0); const pos = fg.attributes.position; for (let j = 0; j < pos.count; j++) pos.setZ(j, -Math.pow(pos.getY(j) / 4.2, 2) * 1.6); fg.computeVertexNormals(); const lm = std('#2aa84a', { roughness: .7, side: THREE.DoubleSide });
    for (let k = 0; k < 8; k++) { const f = new THREE.Mesh(fg, lm); f.position.y = h; f.rotation.set(-.9, k / 8 * TAU, 0, 'YXZ'); p.add(f); } p.position.set(s * (24 + Math.random() * 4), 1, z0 - 8 - i * (L - 20) / 16); p.rotation.y = Math.random() * 3; shadowAll(p, true, false); SCEN.add(p); }
  // lane buoys
  const bg = new THREE.SphereGeometry(.22, 12, 8), bmR = gloss('#ff3a4a'), bmW = gloss('#ffffff'); for (const s of [-1, 1]) for (let z = z0; z > z1; z -= 1.1) { const b = new THREE.Mesh(bg, (Math.round(z / 1.1) % 2) ? bmR : bmW); b.position.set(s * 10.5, .08, z); SCEN.add(b); }
  // giant floating rings + ducks for fun
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, r = add(GEO.tor, new THREE.MeshPhysicalMaterial({ map: stripeTex(PADC[i % PADC.length], '#ffffff', 8, true), roughness: .3, clearcoat: LOW ? 0 : .8 }), SCEN, s * (13 + Math.random() * 5), .15, z0 - 10 - Math.random() * (L - 20)); r.scale.set(1.3, 1.3, 2.2); r.rotation.x = Math.PI / 2; }
  for (let i = 0; i < 8; i++) { const d = new THREE.Group(), y = gloss('#ffd02a'); add(GEO.sph, y, d, 0, .5, 0).scale.set(.9, .7, 1.1); add(GEO.sph, y, d, 0, 1.25, .55).scale.setScalar(.5); const bk = add(GEO.sph, gloss('#ff8a1a'), d, 0, 1.18, 1.0); bk.scale.set(.28, .12, .3); for (const s of [-1, 1]) add(GEO.sph, gloss('#111'), d, s * .2, 1.38, .95).scale.setScalar(.08);
    d.position.set((i % 2 ? 1 : -1) * (12 + Math.random() * 7), 0, z0 - 15 - Math.random() * (L - 30)); d.rotation.y = Math.random() * TAU; d.userData.bob = Math.random() * 6; shadowAll(d, true, false); SCEN.add(d); DUCKS.push(d); }
}
const CROWD_T = { value: 0 }, DUCKS = [];
// ---- crowd: seated fans facing the pool, waving arms, flags, bouncing when hyped ----
const CROWD_H = { value: 1 };
const CR_SHIRT = ['#ff3a4a', '#ffd02a', '#1a8ae0', '#2ac87a', '#ff8a1a', '#b45aff', '#ffffff', '#ff6ab0', '#3ad8ff', '#26324a', '#e8f04a', '#ff5a2a'];
const CR_SHORT = ['#1a2a4a', '#34343e', '#2a5aa8', '#e8e0d0', '#4a3a2a', '#1a6a5a'];
const CR_SKIN = ['#f2c8a8', '#e3ad86', '#c48a5e', '#8e5a38', '#5e3a24', '#ffe0c8'];
const CR_HAIR = ['#2a1a10', '#4a2a14', '#151515', '#c89a4a', '#8a3a1a', '#f0d890', '#2a1a10', '#151515'];
const CR_CAP = ['#ff3a4a', '#1a8ae0', '#ffd02a', '#ffffff', '#2ac87a'];
function crowdMat(kind) { const m = new THREE.MeshStandardMaterial({ roughness: kind === 'skin' ? .6 : .75, side: kind === 'flag' ? THREE.DoubleSide : THREE.FrontSide });
  const arm = kind === 'arm' || kind === 'flag' || kind === 'pole';
  m.onBeforeCompile = sh => { sh.uniforms.uT = CROWD_T; sh.uniforms.uH = CROWD_H;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute float aPh; attribute float aUp; attribute float aSide; uniform float uT; uniform float uH;
float crHype(){ return clamp(.35 + .65 * sin(uT * .55 + aPh * 1.7), 0., 1.) * uH; }
vec3 crArm(vec3 p){ float hy = crHype(); float up = clamp(aUp * (.45 + .55 * hy), 0., 1.); float wave = sin(uT * 7. + aPh * 5.) * .4 * up;
  float phi = mix(2.8, .3 + wave, up); float th = -aSide * phi; float c = cos(th), s = sin(th); p = vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z);
  float b = .35 * up + .15 * sin(uT * 4. + aPh) * up; float cb = cos(b), sb = sin(b); return vec3(p.x, p.y * cb - p.z * sb, p.y * sb + p.z * cb); }`)
      .replace('#include <beginnormal_vertex>', arm ? '#include <beginnormal_vertex>\n objectNormal = crArm(objectNormal);' : '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${kind === 'flag' ? 'transformed.z += sin(uT * 10. + position.x * 9. + aPh) * .07 * position.x;' : ''}
${arm ? 'transformed = crArm(transformed);' : ''}
transformed.y += max(0., sin(uT * 7. + aPh * 3.)) * .24 * crHype() * step(.25, aUp);`); };
  return m; }
function buildCrowd(par, z0, L) {
  const max = LOW ? 380 : 980, keep = Math.min(.9, max / Math.max(1, 8 * (L - 13) / 1.07)); const spots = []; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) for (let z = z0 - 6.5; z > z0 - L + 6.5; z -= .95 + Math.random() * .25) if (Math.random() < keep) spots.push([s, k, z]);
  while (spots.length > max) spots.splice(Math.floor(Math.random() * spots.length), 1);
  const n = spots.length, nFlag = Math.floor(n * .14);
  const G = { torso: new THREE.CylinderGeometry(.2, .25, .56, 10), hips: new THREE.BoxGeometry(.48, .2, .5), head: new THREE.SphereGeometry(.19, 14, 10), hair: new THREE.SphereGeometry(.205, 14, 8, 0, TAU, 0, 1.45), arm: new THREE.CylinderGeometry(.065, .055, .52, 6), pole: new THREE.CylinderGeometry(.018, .018, 1.25, 5), flag: new THREE.PlaneGeometry(.6, .38, 6, 1), hand: new THREE.SphereGeometry(.08, 8, 6), eye: new THREE.SphereGeometry(.032, 6, 4) };
  G.arm.translate(0, .26, 0); G.hand.translate(0, .56, 0); G.pole.translate(0, .62 + .1, 0); G.flag.translate(.3, 1.12, 0);
  const parts = { torso: [n, 'cloth'], hips: [n, 'cloth'], head: [n, 'skin'], hair: [n, 'cloth'], arm: [n * 2, 'arm'], hand: [n * 2, 'arm'], eye: [n * 2, 'cloth'], pole: [nFlag, 'pole'], flag: [nFlag, 'flag'] };
  const IM = {}, AT = {}; for (const k in parts) { const [cnt, kind] = parts[k]; if (!cnt) continue; IM[k] = new THREE.InstancedMesh(G[k], crowdMat(kind), cnt); AT[k] = { ph: new Float32Array(cnt), up: new Float32Array(cnt), sd: new Float32Array(cnt), i: 0 }; }
  const F = new THREE.Object3D(), P = new THREE.Matrix4(), M = new THREE.Matrix4(), cc = new THREE.Color(), pk = a => a[Math.floor(Math.random() * a.length)];
  const put = (k, x, y, z, col, ph, up, sd) => { const im = IM[k], at = AT[k]; if (!im) return; const i = at.i++; P.makeTranslation(x, y, z); M.multiplyMatrices(F.matrix, P); im.setMatrixAt(i, M); im.setColorAt(i, cc.set(col)); at.ph[i] = ph; at.up[i] = up; at.sd[i] = sd; };
  spots.forEach(([s, k, z], j) => { const top = 1.8 + k * 1.2; F.position.set(s * (31 + k * 3 + (Math.random() - .5) * .5), top, z); F.rotation.set(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0); F.scale.setScalar(.92 + Math.random() * .22); F.updateMatrix();
    const ph = Math.random() * 6.28, wav = Math.random(), up = wav < .3 ? 0 : wav < .55 ? .5 : 1, skin = pk(CR_SKIN), shirt = pk(CR_SHIRT), flag = AT.flag && AT.flag.i < nFlag && Math.random() < .16;
    put('hips', 0, .1, .08, pk(CR_SHORT), ph, up, 0); put('torso', 0, .48, 0, shirt, ph, up, 0); put('head', 0, .95, 0, skin, ph, up, 0);
    put('hair', 0, .99, -.025, Math.random() < .25 ? pk(CR_CAP) : pk(CR_HAIR), ph, up, 0);
    put('arm', .27, .7, 0, shirt, ph, flag ? 1 : up, 1); put('arm', -.27, .7, 0, shirt, ph + .4, up, -1); put('hand', .27, .7, 0, skin, ph, flag ? 1 : up, 1); put('hand', -.27, .7, 0, skin, ph + .4, up, -1); put('eye', .07, .98, .165, '#1a1420', ph, up, 0); put('eye', -.07, .98, .165, '#1a1420', ph, up, 0);
    if (flag) { const fc = pk(['#ff3a4a', '#ffd02a', '#1a8ae0', '#2ac87a', '#ff6ab0', '#ffffff']); put('pole', .27, .7, 0, '#eeeeee', ph, 1, 1); put('flag', .27, .7, 0, fc, ph, 1, 1); } });
  for (const k in IM) { const im = IM[k], at = AT[k]; im.count = at.i; im.geometry.setAttribute('aPh', new THREE.InstancedBufferAttribute(at.ph, 1)); im.geometry.setAttribute('aUp', new THREE.InstancedBufferAttribute(at.up, 1)); im.geometry.setAttribute('aSide', new THREE.InstancedBufferAttribute(at.sd, 1));
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; par.add(im); }
  // fun big signs along the bleachers
  const SIGNS = ['GO GO GO!', 'SPLASH!', 'WOW!', 'JUMP!', 'YOU GOT THIS', 'CHAMP!'];
  for (let i = 0, zz = z0 - 14; zz > z0 - L + 14; zz -= 22, i++) { const s = i % 2 ? 1 : -1, b = add(new THREE.PlaneGeometry(4.2, .8), new THREE.MeshStandardMaterial({ map: textTex(SIGNS[i % SIGNS.length], ['#ff3a5a', '#1a8ae0', '#ffd02a', '#2ac87a'][i % 4], '#ffffff', 512, 128, 64), side: THREE.DoubleSide }), par, s * 29.35, 1.5, zz); b.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; } }


/* ================= racers ================= */
const CHARS = [{ id: 'remy', n: 'Remy' }, { id: 'luna', n: 'Luna' }, { id: 'kai', n: 'Kai' }, { id: 'nia', n: 'Nia' }, { id: 'aj', n: 'AJ' }, { id: 'rio', n: 'Rio' }, { id: 'ty', n: 'Ty' }, { id: 'zori', n: 'Zori' }, { id: 'leo', n: 'Leo' }, { id: 'max', n: 'Max' }, { id: 'zoe', n: 'Zoe' }, { id: 'ruth', n: 'Ruth' }, { id: 'chad', n: 'Chad' }, { id: 'erika', n: 'Erika' }];
const RCOL = ['#ffd24a', '#ff4a6a', '#3ac8ff', '#7ae07a', '#b45aff', '#ff8a1a', '#ffffff', '#5ae0c8'];
const MSRC = {}; const mixReady = id => MSRC[id] || (MSRC[id] = loadMix('lib/chars/' + id + '.glb'));
let RACERS = [], ME = null;
function tagTex(txt, col) { const c = cnv(256, 64), g = c.getContext('2d'); g.font = '900 38px Rubik,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(10,40,80,.75)'; const w = g.measureText(txt).width + 34; g.beginPath(); g.roundRect(128 - w / 2, 8, w, 48, 24); g.fill(); g.fillStyle = col; g.fillText(txt, 128, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function makeRacer(ci, isMe, slot) { const ch = CHARS[ci]; const r = { ci, me: isMe, name: ch.n, col: isMe ? '#ffd24a' : RCOL[(ci + 1) % RCOL.length], p: V3(), v: V3(), face: Math.PI, st: 'idle', stT: 0, onG: false, coy: 0, dived: false, inv: 0, cp: 0, prog: 0, best: 0, done: false, place: 0, finT: 0, falls: 0, spin: 0, g: null, slot,
    root: new THREE.Group(), body: new THREE.Group(), rig: null, an: { cur: 'idle', prev: null, x: 1, t: 0, tp: 0 }, ai: { skill: .7, jumpT: 0, tx: 0, stuck: 0, lastProg: 0, waitT: 0, react: 0 } };
  r.root.add(r.body); scene.add(r.root);
  // placeholder until the 3D character arrives
  const ph = new THREE.Group(); add(GEO.cap, std(r.col), ph, 0, .9, 0).scale.set(.6, .7, .6); r.body.add(ph); r.ph = ph;
  const sh = new THREE.Mesh(new THREE.CircleGeometry(.45, 20), new THREE.MeshBasicMaterial({ color: 0x002a4a, transparent: true, opacity: .25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; scene.add(sh); r.shadow = sh;
  if (!isMe) { const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex(ch.n, r.col), transparent: true, depthWrite: false })); tag.scale.set(1.6, .4, 1); tag.position.y = 2.25; r.root.add(tag); r.tag = tag; }
  else { const ar = new THREE.Mesh(new THREE.ConeGeometry(.16, .3, 4), new THREE.MeshBasicMaterial({ color: '#ffd24a' })); ar.rotation.x = Math.PI; ar.position.y = 2.25; r.root.add(ar); r.arrow = ar; }
  mixReady(ch.id).then(src => { if (!src || !RACERS.includes(r)) return; r.rig = new MixRig(src, 1.62); r.rig.pre = m => animPre(r, m); r.body.add(r.rig.holder); r.ph.visible = false; });
  return r; }
const rp = a => a[Math.floor(Math.random() * a.length)];
function setSt(r, st) { if (r.st !== st) { r.st = st; r.stT = 0; if (st === 'getup') r.gk = Math.random() < .4 && CLIPS.kip ? 'kip' : 'getup'; } }
function setAnim(r, id) { const a = r.an; if (a.cur === id) return; a.prev = a.cur; a.tp = a.t; a.cur = id; a.t = 0; a.x = 0; }
const CLIPMAP = { run: 'run', jump: 'jump', air: 'fallidle', fall: 'fallidle', swim: 'swim', getup: 'getup', cheer: 'cheer', dance: 'dance1', dance2: 'dance2', land: 'land', idle: 'land', hit: 'hit', hiphop: 'hiphop', rumba: 'rumba', brk: 'brk', cart: 'cart', kip: 'kip', hard: 'sd_hard', roll: 'sd_roll', stop: 'sd_stop', stand: 'sd_idle' };
function sampleU(id, t, r) { const c = CLIPMAP[id] || id; if (id === 'idle') return .999; if (id === 'jump') return clamp(.38 + (r.v.y < 0 ? .25 : 0) + t * .2, 0, .75); if (id === 'kip') return clipU(c, t * 3.2, false); if (id === 'getup' || id === 'land' || id === 'hit') return clipU(c, t, false); if (id === 'hard') return clipU(c, t * 1.45, false); if (id === 'roll') return clipU(c, t * 1.25, false); if (id === 'stop') return clipU(c, t * 1.1, false); if (id === 'stand') return clipU(c, t); return clipU(c, t * (id === 'run' ? clamp(Math.hypot(r.v.x, r.v.z) / 5.2, .6, 1.5) : 1)); }
function animPre(r, m) { const a = r.an; if (a.prev && a.x < 1) clipLayer(m, CLIPMAP[a.prev] || a.prev, sampleU(a.prev, a.tp, r), 1, LYING[a.prev] ? { hips: 1 } : {}); clipLayer(m, CLIPMAP[a.cur] || a.cur, sampleU(a.cur, a.t, r), a.prev && a.x < 1 ? a.x : 1, LYING[a.cur] ? { hips: 1 } : {}); }
const LYING = { hard: 1, roll: 1, stop: 1, fall: 0, swim: 1, getup: 1, kip: 1, brk: 1, cart: 1, hiphop: 1, rumba: 1, cheer: 1, dance: 1, dance2: 1 };

/* ================= physics ================= */
const _v = V3(), _w = V3();
function ground(p, maxUp = .5) { let best = null; const px = p.x, pz = p.z;
  for (const c of COL) { let y = null, sx = 0, sz = 0, cx = 0, cz = 0, slip = 0;
    if (c.k === 'box') { if (c.solid || c.off) continue; if (px < c.x0 - .12 || px > c.x1 + .12 || pz < c.z0 - .12 || pz > c.z1 + .12) continue; y = c.top; if (c.px) sx = c.px; if (c.cvx || c.cvz) { cx = c.cvx || 0; cz = c.cvz || 0; } }
    else if (c.k === 'ball') { const dx = px - c.c.x, dz = pz - c.c.z, d = Math.hypot(dx, dz); if (d > c.r * .95) continue; y = c.c.y + Math.sqrt(c.r * c.r - d * d); const k = G * .2 * Math.pow(d / c.r, 2); if (d > 1e-3) { sx = dx / d * k; sz = dz / d * k; } slip = .35; }
    else if (c.k === 'log') { if (px < c.x0 || px > c.x1) continue; const dz = pz - c.z; if (Math.abs(dz) > c.r * .86) continue; y = c.y + Math.sqrt(c.r * c.r - dz * dz); sz = G * .42 * dz / c.r; cz = c.w * c.r; slip = .55; }
    else if (c.k === 'disc') { const dx = px - c.cx, dz = pz - c.cz; if (dx * dx + dz * dz > c.r * c.r) continue; y = c.top + (c.tx || 0) * dx + (c.tz || 0) * dz; if (c.tx || c.tz) { sx = -(c.tx || 0) * G * 2.2; sz = -(c.tz || 0) * G * 2.2; } if (c.w) { cx = -c.w * dz; cz = c.w * dx; } }
    else continue;
    if (y > p.y + maxUp) continue; if (!best || y > best.y) best = { y, sx, sz, cx, cz, slip, c }; }
  return best; }
function solids(r) { const p = r.p; for (const c of COL) {
    if (c.k === 'post') { if (p.y > c.y1 || p.y + 1.6 < c.y0) continue; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + .34; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; const vn = r.v.x * dx / d + r.v.z * dz / d; if (vn < 0) { r.v.x -= dx / d * vn * 1.6; r.v.z -= dz / d * vn * 1.6; } } }
    else if (c.k === 'ball') { const cy = p.y + .85, dx = p.x - c.c.x, dy = cy - c.c.y, dz = p.z - c.c.z, d = Math.hypot(dx, dy, dz), m = c.r + .36; if (d < m && d > 1e-4 && p.y < c.c.y + c.r * .55) { const hx = dx / d, hz = dz / d, push = m - d; p.x += hx * push; p.z += hz * push; const vn = r.v.x * hx + r.v.z * hz; if (vn < 0) { r.v.x -= hx * vn * 1.8; r.v.z -= hz * vn * 1.8; } } }
    else if (c.k === 'log') { if (p.x < c.x0 - .3 || p.x > c.x1 + .3) continue; const cy = p.y + .7, dy = cy - c.y, dz = p.z - c.z, d = Math.hypot(dy, dz), m = c.r + .34; if (d < m && d > 1e-4 && p.y < c.y + c.r * .5) { p.z = c.z + dz / d * m * (Math.abs(dz) / d > .2 ? 1 : 1); if ((r.v.z) * dz < 0) r.v.z *= -.3; } }
    else if (c.k === 'box' && c.solid) { if (p.y > c.top || p.y + 1.6 < c.bot) continue; const x0 = c.x0 - .34, x1 = c.x1 + .34, z0 = c.z0 - .34, z1 = c.z1 + .34; if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) { const dl = p.x - x0, dr = x1 - p.x; if (dl < dr) { p.x = x0; r.v.x = Math.min(0, r.v.x); } else { p.x = x1; r.v.x = Math.max(0, r.v.x); } } } } }
// segment–segment squared distance (closest points), for hazards vs the racer's body
function segDist(p1, q1, p2, q2, out) { const d1 = _v.subVectors(q1, p1), d2 = _w.subVectors(q2, p2), r = V3().subVectors(p1, p2); const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r); let s, t;
  if (a <= 1e-6 && e <= 1e-6) { s = t = 0; } else if (a <= 1e-6) { s = 0; t = clamp(f / e, 0, 1); } else { const c = d1.dot(r); if (e <= 1e-6) { t = 0; s = clamp(-c / a, 0, 1); } else { const b = d1.dot(d2), den = a * e - b * b; s = den !== 0 ? clamp((b * f - c * e) / den, 0, 1) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); } } }
  const c1 = p1.clone().addScaledVector(d1, s), c2 = p2.clone().addScaledVector(d2, t); out.a = c1; out.b = c2; return c1.distanceToSquared(c2); }
const HIT = {};
function hazards(r) { if (r.inv > 0 || r.st === 'swim' || r.done) return; const low = r.st === 'dive' || r.st === 'belly'; const a = V3(r.p.x, r.p.y + (low ? .25 : .35), r.p.z), b = V3(r.p.x, r.p.y + (low ? .55 : 1.45), r.p.z);
  for (const h of HZ) { if (h.live === false) continue; const rr = h.r + .32; const d2 = segDist(a, b, h.a, h.b, HIT); if (d2 > rr * rr) continue;
    const hv = h.vel ? h.vel(HIT.a) : V3(); const n = V3(HIT.a.x - HIT.b.x, 0, HIT.a.z - HIT.b.z); if (n.lengthSq() < 1e-4) n.set(hv.x, 0, hv.z); n.normalize(); const sp = hv.length();
    if (sp < .4) { r.p.addScaledVector(n, rr - Math.sqrt(d2)); continue; }
    fling(r, V3(n.x * 4.5 + hv.x * 1.15, 0, n.z * 4.5 + hv.z * 1.15).multiplyScalar(h.pow || 1), 6.5 + Math.random() * 2); return; } }
function fling(r, hv, up) { const s = hv.length(); if (s > 13) hv.multiplyScalar(13 / s); r.v.set(hv.x, up, hv.z); setSt(r, 'flung'); r.spin = (Math.random() < .5 ? -1 : 1) * (8 + Math.random() * 6); r.inv = .8; r.onG = false;
  SFX.bonk(r.me ? 1 : .35); if (r.me) { shake = .45; slowMo(.75); banner(pick(HIT_TXT)); buzz(40); } }
function splash(r) { setSt(r, 'swim'); r.falls++; r.v.set(0, 0, 0); r.p.y = -.25; SFX.splash(r.me ? 1 : .3);
  for (let i = 0; i < (r.me ? 46 : 18); i++) SPR.emit(V3(r.p.x + rnd(-.3, .3), .1, r.p.z + rnd(-.3, .3)), V3(rnd(-2.2, 2.2), rnd(3, 7.5), rnd(-2.2, 2.2)), [2.2, 2.6, 2.8], rnd(.22, .45), rnd(.6, 1.1), 14); ring(r.p);
  if (r.me) { CROWD_H.value = 1.9; MUS.muffle(true); banner(pick(SPLASH_TXT), T('חוזרים לנקודת הבדיקה…', 'Back to the checkpoint…')); buzz(60); $('fallN').textContent = '💦 ' + r.falls; if (MODE === 'endless') { hearts--; syncHearts(); } } }
function respawn(r) { const cp = CPS[Math.min(r.cp, CPS.length - 1)]; const off = r.me ? 0 : ((r.slot % 3) - 1) * 1.4; r.p.set(clamp(cp.x + off, -cp.w / 2 + 1, cp.w / 2 - 1), TOPY + .02, cp.z + (r.me ? 0 : ((r.slot / 3) | 0) * .8)); r.v.set(0, 0, 0); r.inv = 1.4; setSt(r, 'idle'); r.face = Math.PI; r.dived = false; if (r.me) MUS.muffle(false);
  if (r.me) { $('fade').style.opacity = .85; setTimeout(() => $('fade').style.opacity = 0, 120); } }
function stepRacer(r, dt, inX, inZ, jump, dive) {
  r.stT += dt; r.inv = Math.max(0, r.inv - dt); if (r.done) { r.v.multiplyScalar(Math.pow(.02, dt)); r.p.addScaledVector(r.v, dt); const g = ground(r.p); if (g) r.p.y = g.y; return; }
  if (r.st === 'swim') { r.p.y = -.35 + Math.sin(tNow * 3 + r.slot) * .05; if (r.stT > (r.me ? 1.35 : 1.6)) respawn(r); return; }
  const g = ground(r.p, r.onG ? .55 : .3); const ctrl = r.st === 'flung' || r.st === 'belly' || r.st === 'getup' ? 0 : 1;
  // movement
  const tgx = inX * SPD * ctrl, tgz = inZ * SPD * ctrl; const acc = r.onG ? (g && g.slip ? 16 : 42) : (r.st === 'dive' ? 2 : 13);
  if (r.st !== 'flung') { r.v.x += clamp(tgx - r.v.x, -acc * dt, acc * dt); r.v.z += clamp(tgz - r.v.z, -acc * dt, acc * dt); }
  if (r.st === 'belly') { r.v.x *= Math.pow(.15, dt); r.v.z *= Math.pow(.15, dt); if (r.stT > .45) setSt(r, 'getup'); }
  if (r.st === 'getup' && r.stT > .55) setSt(r, 'idle');
  if (r.onG && g) { r.v.x += g.sx * dt; r.v.z += g.sz * dt; r.p.x += g.cx * dt; r.p.z += g.cz * dt; if (g.c.k === 'disc' && g.c.load !== undefined) { g.c.load++; g.c.tx += (r.p.x - g.c.cx) * .0015; g.c.tz += (r.p.z - g.c.cz) * .0015; } }
  // jump / dive
  r.coy = r.onG ? .12 : Math.max(0, r.coy - dt);
  if (jump && ctrl && r.coy > 0 && r.st !== 'dive') { r.v.y = JV; r.onG = false; r.coy = 0; setSt(r, 'air'); SFX.jump(r.me ? 1 : .25); if (r.me) for (let i = 0; i < 8; i++) SPR.emit(V3(r.p.x, r.p.y + .05, r.p.z), V3(rnd(-1.5, 1.5), rnd(.2, 1), rnd(-1.5, 1.5)), [2.4, 2.4, 2.4], .25, .45, 3); }
  if (dive && ctrl && !r.dived && r.st !== 'dive') { const fx = Math.sin(r.face), fz = Math.cos(r.face); r.v.x = fx * 9.2; r.v.z = fz * 9.2; r.v.y = r.onG ? 5.2 : Math.max(r.v.y, 3.2); r.onG = false; r.dived = true; setSt(r, 'dive'); SFX.whoosh(r.me ? 1 : .25); }
  r.v.y -= G * dt; r.p.addScaledVector(r.v, dt);
  if (r.st === 'flung') r.spin *= Math.pow(.6, dt);
  // land
  const g2 = ground(r.p, .6); if (g2 && g2.c.bounce && r.v.y <= 0 && r.p.y <= g2.y + .02 && g2.y - r.p.y < .7) { r.p.y = g2.y + .01; r.v.y = g2.c.bounce; r.onG = false; r.dived = false; r.coy = 0; if (r.st !== 'air') setSt(r, 'air'); g2.c.sq = 1; SFX.boing(r.me ? 1 : .25); if (r.me) for (let i = 0; i < 6; i++) SPR.emit(V3(r.p.x, r.p.y + .05, r.p.z), V3(rnd(-1.4, 1.4), rnd(.3, 1.2), rnd(-1.4, 1.4)), [2.4, 2.4, 2.4], .25, .4, 3); }
  else if (g2 && r.v.y <= 0 && r.p.y <= g2.y + .02 && g2.y - r.p.y < .7) { r.p.y = g2.y; if (!r.onG) { if (r.st === 'dive') setSt(r, 'belly'); else if (r.st === 'flung') { setSt(r, 'getup'); r.v.multiplyScalar(.3); } else if (r.v.y < -4) { SFX.land(r.me ? .8 : .2); if (r.me) for (let i = 0; i < 6; i++) SPR.emit(V3(r.p.x, r.p.y + .05, r.p.z), V3(rnd(-1.4, 1.4), rnd(.3, 1.2), rnd(-1.4, 1.4)), [2.4, 2.4, 2.4], .3, .5, 3); } r.dived = false; }
    if (!r.onG && r.v.y < -11 && CLIPS.sd_hard && r.st === 'air') { const hs0 = Math.hypot(r.v.x, r.v.z); if (hs0 > 4.2) r.rollT = .95; else r.hardT = .62; } r.v.y = 0; r.onG = true; if (r.st === 'air') setSt(r, 'idle'); if (g2.c.cp !== undefined && g2.c.cp > r.cp) { r.cp = g2.c.cp; if (r.me) { cpReached(g2.c.cp); } } }
  else { r.onG = false; if (r.st === 'idle') setSt(r, 'air'); }
  solids(r); hazards(r);
  if (r.p.y < -.15) splash(r);
  if (Math.abs(r.p.x) > 30) r.p.x = Math.sign(r.p.x) * 30;
  // facing
  const hs = Math.hypot(r.v.x, r.v.z); if (r.st !== 'flung' && hs > .6 && (ctrl || r.st === 'dive')) { const tf = Math.atan2(r.v.x, r.v.z); let d = tf - r.face; d = Math.atan2(Math.sin(d), Math.cos(d)); r.face += d * Math.min(1, dt * 14); }
  r.prog = Math.max(r.prog, -r.p.z);
  if (COURSE && r.p.z < COURSE.finishZ && r.onG && !r.done && MODE !== 'endless') finishRacer(r); }

/* ================= AI ================= */
function aiInput(r, dt) { const ai = r.ai; let ix = 0, iz = -1, jump = false, dive = false; const z = r.p.z;
  if (r.st === 'swim' || r.done) return [0, 0, false, false];
  // steer toward a line through the course; stones/balls need their centers
  let tx = ai.tx; for (const h of COURSE.aiHint) if (z <= h.z0 + 1 && z >= h.z1 - 1) { if (h.kind === 'punch' || h.kind === 'hammers') tx = clamp(tx, -.6, .6); if (h.kind === 'stones') { let nx; if (h.air && !r.onG && r.v.y < 2) { nx = h.st.filter(d => d.cz < z + 1.2).reduce((a, d) => !a || Math.hypot(d.cx - r.p.x, d.cz - z) < Math.hypot(a.cx - r.p.x, a.cz - z) ? d : a, null); if (nx) iz = clamp((nx.cz - z) * 1.1, -1, .35); } nx = nx || h.st.find(d => d.cz < z - .3) || h.st[h.st.length - 1]; tx = nx.cx; } if (h.kind === 'beam') tx = 0; if (h.kind === 'flip') { const safe = t => { const lim = h.per - h.open - h.warn; return t.u < lim ? lim - t.u : -1; }; const ahead = h.tiles.filter(t => t.tz < z - .2 && t.tz > z - 2.8); if (ahead.length) { const b = ahead.reduce((a, t) => safe(t) > safe(a) ? t : a); tx = b.tx; if (safe(b) < .5) iz = 0; } } }
  for (const c of COL) if (c.k === 'ball' && c.c.z < z && c.c.z > z - 4.5) { tx = c.c.x; break; }
  ix = clamp((tx - r.p.x) * .8, -1, 1); for (const h of COURSE.aiHint) if (h.kind === 'beam' && z <= h.z0 + .5 && z >= h.z1) ix = clamp(-r.p.x * 2.2 - r.v.x * .35, -1, 1);
  // wait for punch gloves / hammers when they are about to swing through
  for (const h of COURSE.aiHint) { if (z > h.z0 + 1 || z < h.z1 - 1) continue;
    if (h.kind === 'punch') for (const gl of h.gloves) { const dz = z - gl.gz; if (dz > .4 && dz < 2.4 && (gl.warn || gl.ext > .2)) { iz = 0; ix *= .3; } }
    if (h.kind === 'hammers') for (const hh of h.hs) { const dz = z - hh.hz0; if (dz > .6 && dz < 2.6 && Math.abs(Math.sin(hh.th)) < .55 && Math.random() < ai.skill) iz = .15; } }
  // jump over gaps / onto taller things / over low sweeper bars
  ai.jumpT -= dt; if (r.onG && ai.jumpT <= 0) { const fx = r.v.x * .14, fz = Math.min(-1.2, r.v.z * .16); const ahead = ground(V3(r.p.x + fx, r.p.y, r.p.z + fz), 1.2); const ahead2 = ground(V3(r.p.x + fx * 1.6, r.p.y, r.p.z + fz * 1.6), 1.2);
    if (!ahead || ahead.y > r.p.y + .3 || (!ahead2 && Math.random() < .5)) { jump = Math.random() < .55 + ai.skill * .45; ai.jumpT = .35; }
    for (const h of HZ) { if (h.live === false || !h.vel) continue; const mid = V3().addVectors(h.a, h.b).multiplyScalar(.5); const near = Math.abs(mid.z - r.p.z) < 2.2; if (!near) continue; const d2 = segDist(V3(r.p.x, r.p.y + .5, r.p.z), V3(r.p.x, r.p.y + .5, r.p.z), h.a, h.b, HIT); const v = h.vel(HIT.b); const toMe = V3(r.p.x - HIT.b.x, 0, r.p.z - HIT.b.z); if (d2 < 2.6 && v.dot(toMe) > 0 && h.a.y < r.p.y + 1) { if (Math.random() < ai.skill) { jump = true; ai.jumpT = .5; } } } }
  // occasional dive across the last gap to the finish or when stuck
  if (!r.onG && r.v.y < -1 && !r.dived && !COURSE.aiHint.some(h => h.air && z <= h.z0 + 1 && z >= h.z1 - 1) && !ground(V3(r.p.x, r.p.y, r.p.z - 1.5), 3) && Math.random() < ai.skill * .08) dive = true;
  // stuck guard
  ai.stuck += dt; if (r.prog > ai.lastProg + .6) { ai.lastProg = r.prog; ai.stuck = 0; } if (ai.stuck > 7) { ai.stuck = 0; r.cp = Math.min(CPS.length - 1, r.cp + 1); splash(r); }
  // stepping stones: aim at the next stone, take off from the edge of the current one and steer the jump onto its centre
  for (const h of COURSE.aiHint) { if (h.kind !== 'stones' || z > h.z0 + 3 || z < h.z1 - 1.5) continue;
    if (r.onG) ai.st = h.st.find(d => d.cz < z - .6 && d.top > TOPY - .6) || h.st.find(d => d.cz < z - .6) || null;
    const tg = ai.st; if (!tg) { if (r.onG) { ix = clamp(-r.p.x * .5, -1, 1); iz = -1; } break; } const dx = tg.cx - r.p.x, dz = tg.cz - z, d = Math.hypot(dx, dz) || 1;
    ai.hopT = (ai.hopT || 0) - dt; if (r.onG) { ix = dx / d; iz = dz / d; jump = d < 3.9 && d > 1.5 && ai.hopT <= 0; if (jump) ai.hopT = .3; }
    else { const fall = Math.max(.05, r.p.y - tg.top), tl = (r.v.y + Math.sqrt(Math.max(0, r.v.y * r.v.y + 2 * G * fall))) / G; const k = 1 / Math.max(.18, tl) / SPD; ix = clamp(dx * k, -1, 1); iz = clamp(dz * k, -1, 1); jump = false; }
    return [ix, iz, jump, false]; }
  // rubber band (keeps races close and exciting)
  if (ME && MODE !== 'endless') { const gap = r.prog - ME.prog; const k = gap > 16 ? .86 : gap > 9 ? .95 : gap < -14 ? 1.3 : gap < -7 ? 1.22 : gap < -2 ? 1.12 : 1.04; ix *= Math.min(k, 1.1); iz *= k * (.9 + ai.skill * .1); }
  return [ix, iz, jump, dive]; }

/* ================= input ================= */
const inp = { x: 0, y: 0, jump: false, dive: false, jQ: 0, dQ: 0 }; const keys = {};
addEventListener('keydown', e => { keys[e.code] = 1; if (e.code === 'Space' || e.code === 'KeyW' && false) { inp.jQ = .15; e.preventDefault(); } if (e.code === 'ShiftLeft' || e.code === 'KeyX' || e.code === 'KeyE') inp.dQ = .15; if (e.code === 'Escape' && state === 'race') pause(); });
addEventListener('keyup', e => { keys[e.code] = 0; });
const joy = $('joy'), knob = joy.querySelector('i'); let joyId = null, jc = { x: 0, y: 0 };
function joyMove(e) { const r = joy.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = e.clientX - cx, dy = e.clientY - cy; const m = r.width * .42, d = Math.hypot(dx, dy); if (d > m) { dx *= m / d; dy *= m / d; } jc.x = dx / m; jc.y = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; }
joy.addEventListener('pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); joyMove(e); A.ac(); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) joyMove(e); });
const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = null; jc.x = jc.y = 0; knob.style.transform = ''; }; joy.addEventListener('pointerup', joyEnd); joy.addEventListener('pointercancel', joyEnd);
for (const [id, k] of [['bJump', 'jQ'], ['bDive', 'dQ']]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); inp[k] = .18; b.classList.add('on'); A.ac(); }); const up = () => b.classList.remove('on'); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up); }
function readInput(dt) { let x = jc.x, y = jc.y; if (keys.ArrowLeft || keys.KeyA) x = -1; if (keys.ArrowRight || keys.KeyD) x = 1; if (keys.ArrowUp || keys.KeyW) y = -1; if (keys.ArrowDown || keys.KeyS) y = 1; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
  inp.x = x; inp.y = y; inp.jump = inp.jQ > 0; inp.dive = inp.dQ > 0; inp.jQ = Math.max(0, inp.jQ - dt); inp.dQ = Math.max(0, inp.dQ - dt); }

/* ================= audio ================= */
const SFX = {
  jump(v = 1) { A.tone(340, .16, 'sine', .09 * v, 0, 720); },
  land(v = 1) { A.noise(.12, 'lowpass', 600, 1, .12 * v); A.tone(140, .1, 'sine', .08 * v, 0, 90); },
  whoosh(v = 1) { A.noise(.35, 'bandpass', 900, 1.2, .14 * v, 0, 2600); },
  bonk(v = 1) { A.tone(180, .25, 'square', .07 * v, 0, 60); A.tone(520, .08, 'triangle', .1 * v, 0, 260); A.noise(.15, 'lowpass', 1400, 1, .12 * v); },
  splash(v = 1) { A.noise(.7, 'lowpass', 2400, .7, .28 * v, 0, 300); A.noise(.35, 'highpass', 3000, .7, .1 * v, .05); A.tone(420, .2, 'sine', .05 * v, .02, 140); },
  crowd(v = 1, d = 1.6) { A.noise(d, 'bandpass', 1100, .6, .1 * v); A.noise(d * .8, 'bandpass', 2200, .9, .05 * v, .1); },
  whistle() { for (let i = 0; i < 6; i++) A.tone(2600 + (i % 2) * 120, .05, 'sine', .07, i * .05); },
  beep(f = 660) { A.tone(f, .14, 'triangle', .1); },
  boing(v = 1) { A.tone(180, .32, 'sine', .12 * v, 0, 520); A.tone(90, .2, 'triangle', .06 * v, 0, 200); },
  win() { [523, 659, 784, 1046].forEach((f, i) => A.tone(f, .22, 'triangle', .1, i * .12)); },
};
function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } }

/* ================= game flow ================= */
let state = 'title', MODE = 'level', LI = 0, hearts = 3, shake = 0, raceT = 0, introT = 0, cdN = 0, finOrder = 0, camP = V3(0, 8, 14), camL = V3(), endlessD = 0, nextGenZ = 0;
const pick = a => a[Math.floor(Math.random() * a.length)];
const HIT_TXT = [T('בום!', 'BOOM!'), T('אאוץ\'!', 'OUCH!'), T('איזה מעוף!', 'WHAT A FLIGHT!'), T('פלופ!', 'FLOP!')];
const SPLASH_TXT = [T('ספלאש!', 'SPLASH!'), T('לבריכה!', 'IN THE POOL!'), T('איזו נפילה!', 'WHAT A WIPEOUT!'), T('פלאפ!', 'SPLOOSH!')];
function banner(h, sub = '') { const b = $('banner'); b.innerHTML = h + (sub ? `<small>${sub}</small>` : ''); b.hidden = false; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); clearTimeout(banner.t); banner.t = setTimeout(() => b.hidden = true, 1600); }
function tip(h, ms = 3200) { const t = $('tip'); t.querySelector('span').innerHTML = h; t.hidden = false; t.style.opacity = 1; clearTimeout(tip.t); tip.t = setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.hidden = true, 400); }, ms); }
function slowMo(d) { slowT = d; $('slowmo').style.opacity = 1; }
function ring(p) { const m = new THREE.Mesh(new THREE.RingGeometry(.3, .55, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, .04, p.z); scene.add(m); RINGS.push({ m, t: 0 }); }
const RINGS = [];
function clearCourse() { for (const r of RACERS) { scene.remove(r.root); scene.remove(r.shadow); } RACERS = []; ME = null; WORLD.traverse(o => { if (o.geometry && !Object.values(GEO).includes(o.geometry) && !Object.values(RBG).includes(o.geometry)) o.geometry.dispose(); }); scene.remove(WORLD); WORLD = new THREE.Group(); scene.add(WORLD); COL = []; HZ = []; MODS = []; CPS = []; ARCHES = []; }
function buildCourse(recipe) { COURSE = { aiHint: [], finishZ: -1e9, len: 0 }; let z = 0; z -= MB.start(WORLD, z, {});
  for (const [k, o] of recipe) { z -= cpPad(WORLD, z, 8, 3.2, '#ffffff'); z -= MB[k](WORLD, z, o); } z -= cpPad(WORLD, z, 8, 3.2, '#ffffff'); z -= MB.finish(WORLD, z, {}); COURSE.len = -z; }
function genEndlessChunk() { const d = clamp(endlessD / 900, 0, 1); const [k, fn] = pick(ENDLESS_POOL); nextGenZ -= cpPad(WORLD, nextGenZ, 8, 3.2, '#ffffff'); nextGenZ -= MB[k](WORLD, nextGenZ, fn(d)); COURSE.len = -nextGenZ; }
function startRace(mode, li) { if (mode === 'level') { try { var _P = parent !== window && parent.OA_PRO; if (_P && !_P.level('splash', li || 0)) return; } catch (_e) { } } MODE = mode; LI = li || 0; setEnv(mode === 'level' ? (LEVELS[LI].env || 'day') : 'day'); clearCourse(); hearts = 3; finOrder = 0; raceT = 0; gameT = 0;
  if (mode === 'endless') { COURSE = { aiHint: [], finishZ: -1e9, len: 0 }; nextGenZ = -MB.start(WORLD, 0, {}); endlessD = 0; for (let i = 0; i < 4; i++) genEndlessChunk(); }
  else buildCourse(LEVELS[LI].mods);
  buildScenery(mode === 'endless' ? 4000 : COURSE.len);
  const me = S.char % CHARS.length; ME = makeRacer(me, true, 0); RACERS.push(ME);
  if (mode !== 'endless') { const others = CHARS.map((c, i) => i).filter(i => i !== me).sort(() => Math.random() - .5); for (let k = 0; k < (LOW ? 3 : 5); k++) { const r = makeRacer(others[k % others.length], false, k + 1); r.ai.skill = clamp(LEVELS[LI].ai + .14 + rnd(-.1, .08), .55, .97); RACERS.push(r); } }
  RACERS.forEach((r, i) => { r.onG = true; r.p.set(((i % 3) - 1) * 2.4, TOPY, -3.2 - Math.floor(i / 3) * 2.2); r.face = Math.PI; r.cp = 0; r.ai.tx = rnd(-1.5, 1.5); });
  $('title').hidden = true; $('lvSheet').hidden = true; $('endSheet').hidden = true; $('pauseSheet').hidden = true; $('hud').hidden = false; $('prog').hidden = mode === 'endless'; $('joy').hidden = false; $('btns').hidden = false;
  $('fallN').textContent = mode === 'endless' ? '' : '💦 0'; syncHearts(); buildProg();
  state = 'intro'; introT = 0; A.stopMusic(); A.allOff(); }
function syncHearts() { if (MODE === 'endless') $('fallN').textContent = '❤️'.repeat(Math.max(0, hearts)) + '🤍'.repeat(Math.max(0, 3 - hearts)); }
function buildProg() { const p = $('prog'); p.querySelectorAll('i').forEach(e => e.remove()); for (const r of RACERS) { const d = document.createElement('i'); d.style.background = r.col; if (r.me) d.className = 'me'; p.appendChild(d); r.dot = d; } }
function cpReached(i) { const cp = CPS[i]; if (cp && cp.flags) cp.flags.forEach(f => f.material.color.set('#ffd24a')); if (i > 0) { SFX.beep(880); A.tone(1320, .12, 'triangle', .07, .08); toast('🚩 ' + T('נקודת בדיקה!', 'Checkpoint!'), 1000); } if (MODE === 'endless') { endlessD = ME.prog; } }
function finishRacer(r) { r.done = true; r.finT = raceT; r.place = ++finOrder; r.celeb = CLIPS.hiphop ? (r.place === 1 ? rp(['cheer', 'cart', 'brk', 'hiphop']) : rp(['dance', 'dance2', 'hiphop', 'rumba', 'cheer'])) : null; setAnim(r, r.celeb || 'cheer'); if (r.me) { CROWD_H.value = 2.2; SFX.win(); SFX.crowd(1.2, 2.4); for (let i = 0; i < 120; i++) FX.emit(V3(rnd(-5, 5), TOPY + rnd(3, 6), r.p.z + rnd(-1, 1)), V3(rnd(-3, 3), rnd(2, 7), rnd(-3, 3)), pick(CONFETTI), .14, rnd(1.6, 2.6), 6); setTimeout(endRace, 1800); } }
function endRace() { if (state !== 'race') return; state = 'end'; MUS.stop(); MUS.muffle(false); const r = ME; const place = r.place || placeOf(r);
  $('hud').hidden = true; $('joy').hidden = true; $('btns').hidden = true; $('prog').hidden = true;
  const es = $('endSheet'); es.classList.toggle('low', MODE !== 'endless'); es.hidden = MODE !== 'endless'; if (MODE !== 'endless') setTimeout(() => { if (state === 'end') es.hidden = false; }, 1400);
  if (MODE === 'endless') { const m = Math.floor(ME.prog); S.bestE = Math.max(S.bestE || 0, m); S.save(); $('eIc').textContent = '🌊'; $('eT').textContent = T('ההרפתקה נגמרה!', 'Splashed out!'); $('eStars').style.display = 'none';
    $('eRes').innerHTML = `<span>📏 ${m} ${T('מ׳', 'm')}</span><span>👑 ${S.bestE} ${T('מ׳', 'm')}</span>`; $('eNext').hidden = true; BRD.offer(es.querySelector('.card'), m); return; }
  const st = place === 1 ? 3 : place <= 3 ? 2 : 1; S.stars[LI] = Math.max(S.stars[LI] || 0, st); const bt = S.best[LI]; if (!bt || r.finT < bt) S.best[LI] = +r.finT.toFixed(1); S.save();
  $('eIc').textContent = place === 1 ? '🏆' : place === 2 ? '🥈' : place === 3 ? '🥉' : '🎉'; $('eT').textContent = place === 1 ? T('ניצחון!', 'You won!') : T('סיימת במקום ', 'You finished ') + place + (EN() ? ordSuf(place) : '');
  $('eStars').style.display = ''; [...$('eStars').children].forEach((s, i) => s.classList.toggle('on', i < st));
  $('eRes').innerHTML = `<span>⏱️ ${r.finT.toFixed(1)}${T('ש׳', 's')}</span><span>💦 ${r.falls}</span><span>🏅 ${place}/${RACERS.length}</span>`; $('eNext').hidden = LI >= LEVELS.length - 1; }
const EN = () => T('he', 'en') === 'en'; const ordSuf = n => ['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)];
function placeOf(r) { if (r.done) return r.place; let p = finOrder + 1; for (const o of RACERS) if (o !== r && !o.done && o.prog > r.prog) p++; return p; }
function pause() { if (state !== 'race') return; state = 'pause'; $('pauseSheet').hidden = false; $('pT').textContent = T('הפסקה', 'Paused'); }
function showTitle() { state = 'title'; setEnv('day'); clearCourse(); buildCourse([['balls', { n: 3 }], ['sweeper', { sp: .8 }]]); buildScenery(COURSE.len); ME = makeRacer(S.char % CHARS.length, true, 0); RACERS.push(ME); ME.p.set(0, TOPY, -5); ME.face = 0; setAnim(ME, 'dance');
  for (let k = 0; k < 2; k++) { const r = makeRacer((S.char + 1 + k * 3) % CHARS.length, false, k + 1); r.p.set(k ? 2.6 : -2.6, TOPY, -6.2); r.face = 0; setAnim(r, CLIPS.hiphop ? rp(k ? ['cheer', 'rumba', 'brk'] : ['dance2', 'hiphop', 'cart']) : (k ? 'cheer' : 'dance2')); r.tag.visible = false; RACERS.push(r); }
  $('title').hidden = false; $('hud').hidden = true; $('joy').hidden = true; $('btns').hidden = true; $('prog').hidden = true; $('endSheet').hidden = true; $('pauseSheet').hidden = true; $('lvSheet').hidden = true; renderTitle(); MUS.muffle(false); MUS.play('title', 1); }
function renderTitle() { $('tSub').textContent = T('מסלול מכשולים מתנפח מעל הבריכה – אל תיפלו למים!', 'An inflatable obstacle race over the pool – don\'t fall in!');
  $('chN').textContent = CHARS[S.char % CHARS.length].n; const tot = Object.values(S.stars).reduce((a, b) => a + b, 0);
  $('playBtn').textContent = '▶ ' + T('שחק', 'Play') + (tot ? `  ⭐ ${tot}/${LEVELS.length * 3}` : ''); $('endlessBtn').innerHTML = '♾️ ' + T('מרוץ אינסופי', 'Endless run') + (S.bestE ? `<small>👑 ${S.bestE}${T(' מ׳', 'm')}</small>` : '');
  $('sndChip').textContent = S.mute ? '🔇' : '🔊'; }
function openLevels() { const g = $('lvgrid'); $('lvT').textContent = T('בחרו מסלול', 'Pick a course'); $('lvStars').textContent = '⭐ ' + Object.values(S.stars).reduce((a, b) => a + b, 0);
  g.innerHTML = LEVELS.map((L, i) => { const un = i === 0 || (S.stars[i - 1] || 0) > 0, st = S.stars[i] || 0; return `<button class="lvc ${un ? '' : 'lock'}" data-i="${i}" style="--g:${L.g}"><span class="n">${i + 1}</span><span class="ic">${un ? L.ic : '🔒'}</span><b>${L.n}</b><small>${'★'.repeat(st)}${'☆'.repeat(3 - st)}${S.best[i] ? ' · ' + S.best[i] + T('ש׳', 's') : ''}</small></button>`; }).join('');
  $('lvSheet').hidden = false; }
$('lvgrid').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; A.ac(); const i = +b.dataset.i; if (b.classList.contains('lock')) { toast(T('סיימו את המסלול הקודם כדי לפתוח 🔒', 'Finish the previous course to unlock 🔒')); return; } SFX.beep(); startRace('level', i); };
$('lvBack').onclick = () => { $('lvSheet').hidden = true; };
$('playBtn').onclick = () => { A.ac(); SFX.beep(); openLevels(); };
$('endlessBtn').onclick = () => { A.ac(); SFX.beep(); startRace('endless'); };
$('chL').onclick = () => { A.ac(); S.char = (S.char + CHARS.length - 1) % CHARS.length; S.save(); showTitle(); };
$('chR').onclick = () => { A.ac(); S.char = (S.char + 1) % CHARS.length; S.save(); showTitle(); };
$('sndChip').onclick = () => { A.setMute(!S.mute); S.save(); renderTitle(); };
$('pauseBtn').innerHTML = '⏸'; $('pauseBtn').onclick = () => { A.ac(); pause(); };
$('pGo').textContent = '▶ ' + T('המשך', 'Resume'); $('pGo').onclick = () => { $('pauseSheet').hidden = true; state = 'race'; };
$('pRe').textContent = '↻ ' + T('מההתחלה', 'Restart'); $('pRe').onclick = () => startRace(MODE, LI);
$('pMenu').textContent = '🏠 ' + T('תפריט', 'Menu'); $('pMenu').onclick = showTitle;
$('eMenu').textContent = '🏠'; $('eMenu').onclick = () => { showTitle(); };
$('eAgain').textContent = '↻ ' + T('שוב', 'Again'); $('eAgain').onclick = () => startRace(MODE, LI);
$('eNext').textContent = T('למסלול הבא ›', 'Next course ›'); $('eNext').onclick = () => startRace('level', Math.min(LEVELS.length - 1, LI + 1));
const BRD = makeBoard({ S, A, minScore: 20, fmt: v => v + ' ' + T('מ׳', 'm'), rivals: [['SplashKing', '👑', 940], ['נועה', '🐬', 610], ['Luna', '🌙', 455], ['יונתן', '🦆', 330], ['Kai', '🏄', 260], ['מאיה', '🌸', 190], ['Rio', '🌴', 120], ['עידו', '🐙', 80]] });
BRD.chip($('lbChip')); qualityButton('qBtn', S); $('homeT').innerHTML = ICO.home('#0b3a6a'); hubButtons(['homeT'], A);

/* ================= per-frame ================= */
function stepRace(dt) {
  readInput(dt); raceT += dt; gameT += dt;
  for (const f of MODS) f(dt);
  for (const r of RACERS) { if (r.me && window.__sdBot) { const [ix, iz, j, d] = aiInput(r, dt); stepRacer(r, dt, ix, iz, j, d); } else if (r.me) { const c = 1; stepRacer(r, dt, inp.x * c, inp.y * c, inp.jump, inp.dive); if (inp.jump) inp.jQ = 0; if (inp.dive) inp.dQ = 0; } else { const [ix, iz, j, d] = aiInput(r, dt); stepRacer(r, dt, ix, iz, j, d); } }
  // racers bump each other
  for (let i = 0; i < RACERS.length; i++) for (let j = i + 1; j < RACERS.length; j++) { const a = RACERS[i], b = RACERS[j]; if (a.st === 'swim' || b.st === 'swim') continue; const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, dy = b.p.y - a.p.y, d = Math.hypot(dx, dz); if (d < .7 && d > 1e-3 && Math.abs(dy) < 1.2) { const k = (.7 - d) / 2 / d; a.p.x -= dx * k; a.p.z -= dz * k; b.p.x += dx * k; b.p.z += dz * k; } }
  // endless: keep building ahead, lose hearts
  if (state === 'race') MUS.level(MODE === 'endless' ? (ME.prog > 150 ? 3 : 2) : (ME.prog / COURSE.len > .72 ? 3 : 2));
  if (MODE === 'endless') { if (-nextGenZ - ME.prog < 70) genEndlessChunk(); if (hearts <= 0 && ME.st === 'swim' && ME.stT > 1) endRace(); }
  // HUD
  if (MODE !== 'endless') { $('placeN').textContent = placeOf(ME); $('placeOf').textContent = '/' + RACERS.length; for (const r of RACERS) if (r.dot) r.dot.style.left = (clamp(r.prog / COURSE.len, 0, 1) * 100) + '%'; $('timeN').textContent = raceT.toFixed(1); }
  else { $('placeN').textContent = Math.floor(ME.prog); $('placeOf').textContent = T(' מ׳', ' m'); $('timeN').textContent = raceT.toFixed(0) + 's'; }
  // AI that already finished do not block; when everyone but me finished, keep going
  if (MODE !== 'endless' && ME.done) { /* end handled in finishRacer */ }
}
const _ft = V3();
function animRacers(dt) { for (const r of RACERS) { const a = r.an; a.t += dt; a.tp += dt; a.x = Math.min(1, a.x + dt / .16);
    if (state === 'race' || state === 'end' || state === 'count' || state === 'intro') { const hs = Math.hypot(r.v.x, r.v.z);
      const id = r.done ? (r.celeb || (r.place === 1 ? 'cheer' : 'dance')) : r.st === 'swim' ? 'swim' : r.st === 'flung' ? 'fall' : r.st === 'getup' ? (r.gk || 'getup') : r.st === 'belly' ? 'fall' : r.st === 'dive' ? 'jump' : !r.onG ? (r.v.y > 0 ? 'jump' : 'air') : r.rollT > 0 ? 'roll' : r.hardT > 0 ? 'hard' : hs > .8 ? 'run' : r.stopT > 0 ? 'stop' : CLIPS.sd_idle ? 'stand' : 'idle'; if (state !== 'title') setAnim(r, id);
      if (r.rollT > 0) r.rollT -= dt; if (r.hardT > 0) r.hardT -= dt; if (r.stopT > 0) r.stopT -= dt; if (r.onG && r.st === 'idle' && (r.hsP || 0) > 4 && hs < .8 && CLIPS.sd_stop) r.stopT = .55; if (!r.onG || r.st !== 'idle') { r.rollT = Math.min(r.rollT || 0, 0); r.hardT = r.st === 'idle' ? r.hardT : 0; } r.hsP = hs; }
    r.root.position.copy(r.p); r.root.rotation.y = r.face;
    const flip = r.st === 'flung' ? r.stT * r.spin : 0; r.body.rotation.set(r.st === 'dive' || r.st === 'belly' ? 1.25 : (r.st === 'flung' ? flip * .5 : 0), 0, r.st === 'flung' ? flip : 0); r.body.position.y = r.st === 'swim' ? -.95 : r.st === 'dive' || r.st === 'belly' ? .35 : 0;
    if (r.rig) r.rig.apply();
    if (r.rig && r.rig.B.LeftToeBase) { const M = r.rig; const ok = r.onG && (r.st === 'idle' || r.st === 'air') && !r.done; let want = 0;
      if (ok) { r.root.updateMatrixWorld(true); if (M.toe0 == null) M.toe0 = Math.min(M.restP.LeftToeBase.y, M.restP.RightToeBase.y, M.restP.LeftFoot.y * .6) * M.holder.scale.y; let lo = 1e9; for (const b of ['LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot']) { M.B[b].getWorldPosition(_ft); lo = Math.min(lo, _ft.y - (b.endsWith('Foot') ? (M.restP[b].y - M.toe0) * M.holder.scale.y : 0)); } want = clamp(r.p.y + .04 - (lo - M.toe0), -.2, .25); }
      r.footOff = lerp(r.footOff || 0, want, Math.min(1, dt * 12)); if (Math.abs(r.footOff) > .001) { r.body.position.y += r.footOff; } }
    const gy = ground(r.p, .2); r.shadow.visible = !!gy && r.st !== 'swim'; if (gy) { r.shadow.position.set(r.p.x, gy.y + .03, r.p.z); r.shadow.scale.setScalar(clamp(1 - (r.p.y - gy.y) * .25, .35, 1)); }
    if (r.arrow) { r.arrow.visible = state === 'race' || state === 'count'; r.arrow.position.y = 2.25 + Math.sin(tNow * 5) * .08; }
    if (r.tag) r.tag.visible = state !== 'title' && camera.position.distanceTo(r.p) > 5.5; if (!r.me) { const cd = camera.position.distanceTo(r.p); r.root.visible = state === 'title' || cd > 3.6; }
    if (r.st === 'swim' && Math.random() < .3) SPR.emit(V3(r.p.x + rnd(-.4, .4), .05, r.p.z + rnd(-.4, .4)), V3(rnd(-.6, .6), rnd(.6, 1.6), rnd(-.6, .6)), [2.4, 2.6, 2.8], rnd(.12, .22), .5, 5);
    if (r.onG && Math.hypot(r.v.x, r.v.z) > 3 && Math.random() < .08) SPR.emit(V3(r.p.x, r.p.y + .03, r.p.z), V3(rnd(-.5, .5), rnd(.3, .9), rnd(-.5, .5)), [2.2, 2.4, 2.6], .14, .35, 3); } }
let camY0 = 0;
function camTick(dt) { if (window.__sdCam) { const q = window.__sdCam; camera.position.set(q[0], q[1], q[2]); camera.lookAt(q[3], q[4], q[5]); return; } const port = innerHeight > innerWidth; const fov = port ? 70 : 56; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  let tp, tl; if (state === 'title') { const a = tNow * .18; tp = V3(Math.sin(a) * 9, TOPY + 4.2, -5 + Math.cos(a) * 9); tl = V3(0, TOPY + 1.2, -5.5); }
  else if (state === 'intro') { const L = MODE === 'endless' ? 60 : COURSE.len, k = clamp(introT / 3.2, 0, 1), e = k * k * (3 - 2 * k); const z = lerp(-L - 6, 6, e); tp = V3(Math.sin(k * 2.4) * 10, TOPY + lerp(26, 5.5, e), z + lerp(-4, 7, e)); tl = V3(0, TOPY, z - lerp(14, 5, e)); }
  else if (!ME) { tp = camP.clone(); tl = camL.clone(); }
  else if (state === 'end' && MODE !== 'endless' && ME.done) { const p = ME.p; camY0 = lerp(camY0, Math.max(TOPY, p.y), Math.min(1, dt * 3)); const sw = Math.sin(tNow * .35) * 1.6; tp = V3(p.x * .5 + sw, camY0 + (port ? 3.4 : 2.4), p.z - (port ? 9.4 : 7.2)); tl = V3(p.x * .5, camY0 + (port ? -1.9 : -.2), p.z + 1); }
  else { const p = ME.p, back = port ? 8.4 : 7.4, up = port ? 4.6 : 3.8; camY0 = lerp(camY0, Math.max(TOPY, p.y), Math.min(1, dt * 3)); tp = V3(p.x * .72, camY0 + up, p.z + back); tl = V3(p.x * .88, camY0 + .9, p.z - 5.5); }
  const k = state === 'intro' || state === 'title' ? 1 : Math.min(1, dt * (state === 'count' ? 3 : 6)); camP.lerp(tp, k); camL.lerp(tl, k); let sx = 0, sy = 0; if (shake > 0) { shake -= dt; sx = rnd(-1, 1) * shake * .5; sy = rnd(-1, 1) * shake * .5; }
  camera.position.set(camP.x + sx, camP.y + sy, camP.z); camera.lookAt(camL);
  // see-through arches: fade a gate while the camera flies through it so it never hides the course
  for (const g of ARCHES) { const d = Math.abs(camera.position.z - g.position.z), pz = ME ? ME.p.z : 1e9, thru = state !== 'title' && pz < g.position.z + 2.5 && camera.position.z > g.position.z - 1.5; const tgt = state === 'title' ? 1 : thru ? .1 : clamp((d - 1.2) / 5.5, .1, 1); const o = Math.round(lerp(g.userData.o ?? 1, tgt, Math.min(1, dt * 8)) * 50) / 50; if (g.userData.o !== o) { g.userData.o = o; g.traverse(m => { if (m.material) [].concat(m.material).forEach(x => { x.opacity = o; x.depthWrite = o > .95; }); }); g.visible = o > .09 || d > 1; } }
  const fp = state === 'title' ? V3(0, 0, -5) : ME ? ME.p : V3(); sun.position.set(fp.x - 18, 34, fp.z + 14); sun.target.position.set(fp.x, 0, fp.z); SKY.position.set(camera.position.x, 0, camera.position.z); SUNS.position.set(camera.position.x + ENV.sunS[0], ENV.sunS[1], camera.position.z + ENV.sunS[2]); MOON.position.copy(SUNS.position); STARS.position.set(camera.position.x, 0, camera.position.z);
  const lp = ENV.lp; sun.position.set(fp.x + lp[0], lp[1], fp.z + lp[2]); PLIGHT.position.set(fp.x, (ME ? ME.p.y : TOPY) + 5, fp.z + 2.5); }
let last = performance.now();
function frame(now) { requestAnimationFrame(frame); let rdt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden) return;
  if (slowT > 0) { slowT -= rdt; ts = lerp(ts, .3, .3); if (slowT <= 0) $('slowmo').style.opacity = 0; } else ts = lerp(ts, 1, .15); const dt = rdt * ts; tNow += dt;
  if (state === 'intro') { introT += rdt; if (introT > 3.2) { state = 'count'; cdN = 3; countT = 0; showCd(3); } for (const f of MODS) f(dt); gameT += dt * 0; }
  else if (state === 'count') { countT += rdt; for (const f of MODS) f(dt); if (countT > 1) { countT = 0; cdN--; showCd(cdN); if (cdN <= 0) { state = 'race'; SFX.whistle(); MUS.muffle(false); MUS.play(MODE === 'endless' ? 'endless' : 'race', 2); if (!S.tut) { tip(T('🕹️ ג׳ויסטיק לריצה · ⤒ קפיצה · 🤿 צלילה קדימה<br>אל תיפלו לבריכה!', '🕹️ Joystick to run · ⤒ Jump · 🤿 Dive forward<br>Don\'t fall in the pool!'), 4500); S.tut = 1; S.save(); } } } }
  else if (state === 'race') stepRace(dt);
  else if (state === 'end' || state === 'title') { for (const f of MODS) f(dt); for (const r of RACERS) if (!r.me && state === 'end') { const [ix, iz, j, d] = aiInput(r, dt); stepRacer(r, dt, ix, iz, j, d); } }
  animRacers(dt); camTick(rdt);
  // water & world animation
  WU.uT.value = tNow; for (const f of FOAMS) f.offset.x += dt * .05; CA1.offset.x += dt * .03; CA1.offset.y -= dt * .02; CROWD_T.value = tNow; CROWD_H.value = lerp(CROWD_H.value, 1, Math.min(1, dt * .6)); fireworks(dt);
  for (const d of DUCKS) { d.position.y = Math.sin(tNow * 1.5 + d.userData.bob) * .08; d.rotation.z = Math.sin(tNow * 1.2 + d.userData.bob) * .06; }
  for (let i = RINGS.length - 1; i >= 0; i--) { const r = RINGS[i]; r.t += dt; const s = 1 + r.t * 5; r.m.scale.setScalar(s); r.m.material.opacity = Math.max(0, .8 - r.t * .9); if (r.t > .9) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); RINGS.splice(i, 1); } }
  if (Math.random() < (ENV.lights ? .05 : .15) && ME && state === 'race') { /* ambient sparkles on water */ FX.emit(V3(ME.p.x + rnd(-12, 12), .05, ME.p.z + rnd(-20, 4)), V3(0, .2, 0), [2.6, 2.6, 2.4], .07, .6, 0); }
  FX.update(dt); SPR.update(dt, -.1); A.tick(); E.render(); }
let countT = 0;
function showCd(n) { const el = $('cd'); el.hidden = false; el.innerHTML = `<span>${n > 0 ? n : T('צא!', 'GO!')}</span>`; SFX.beep(n > 0 ? 560 : 980); if (n <= 0) setTimeout(() => el.hidden = true, 700); }

window.__sd = { trace(sec, k) { if (state !== 'race' && state !== 'end') state = 'race'; const out = []; const r = RACERS[k]; let last = ''; for (let i = 0; i < sec * 60; i++) { if (state === 'race') stepRace(1 / 60); tNow += 1 / 60; if (r.p.z < (window.__trZ0 || -43) && r.p.z > (window.__trZ1 || -64) && i % (window.__trN || 4) === 0) { const t = r.ai.st; out.push([r.p.x.toFixed(1), r.p.z.toFixed(1), r.p.y.toFixed(2), r.onG ? 'G' : 'A', r.st[0], t ? t.cx.toFixed(1) + ',' + t.cz.toFixed(1) + ',' + t.top.toFixed(2) : '-'].join(' ')); } } return out; }, simLog(sec) { const out = []; for (let i = 0; i < sec * 60; i++) { if (state === 'race') stepRace(1 / 60); tNow += 1 / 60; if (i % 60 === 0) out.push(RACERS.filter(r => !r.me).map(r => r.prog.toFixed(0) + r.st[0] + r.falls).join(' ')); } return out; }, sim(sec) { if (state !== 'race' && state !== 'end') { state = 'race'; } for (let i = 0; i < sec * 60; i++) { if (state === 'race') stepRace(1 / 60); else for (const r of RACERS) if (!r.me) { const [ix, iz, j, d] = aiInput(r, 1 / 60); stepRacer(r, 1 / 60, ix, iz, j, d); } tNow += 1 / 60; } return RACERS.map(r => (r.me ? 'ME' : '') + r.prog.toFixed(0) + '/f' + r.falls + (r.done ? '/P' + r.place : '')); }, get state() { return state; }, get ME() { return ME; }, get R() { return RACERS; }, get COL() { return COL; }, get HZ() { return HZ; }, get C() { return COURSE; }, start: startRace, go() { state = 'race'; $('cd').hidden = true; }, inp, step: stepRace };
E.resize(); showTitle(); requestAnimationFrame(frame); $('loading').hidden = true;
