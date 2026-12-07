import { THREE, $, V3, C, clamp, lerp, rnd, rng, T, EN, store, engine, std, particles, audio, toast, ICO, hubButtons, qualityButton, isTouch } from '../lib/kit.js';
import { cloudUniforms, CLOUD_GLSL, setClouds } from '../lib/clouds.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadMix, MixRig } from '../lib/mixchar.js';
import { loadClips, clipLayer, clipU } from '../lib/mixclips.js';
loadClips();
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
let RAFTM = null; try { const gl = await new GLTFLoader().loadAsync('capy/m/raft.glb'); RAFTM = gl.scene.getObjectByName('Capy_Raft'); const bk = new THREE.TextureLoader().load('capy/m/Bark_NormalTree.jpg'); bk.colorSpace = THREE.SRGBColorSpace; bk.wrapS = bk.wrapT = THREE.RepeatWrapping; bk.repeat.set(1, 1); const M = { BARK: std('#e8cba8', { map: bk, roughness: .85 }), ENDWOOD: std('#e0b47a', { roughness: .8 }), ROPE: std('#e2cf98', { roughness: .9 }), FLAG: std('#ff4a3a', { roughness: .6, side: THREE.DoubleSide }) }; RAFTM && RAFTM.traverse(m => { if (m.isMesh) { const n = (m.material.name || '').toUpperCase().replace(/\..*/, ''); m.material = M[n] || M.BARK; m.castShadow = true; m.receiveShadow = true; } }); } catch (e) { RAFTM = null; }
const S = store('capy-save', { best: 0, oranges: 0, raft: 0, rafts: [0], char: 0, cards: {}, tut: 0, runs: 0 });
const LOWQ = S.q === 'low', FOGK = LOWQ ? .6 : 1; // saver: shorter view distance = far fewer things to draw
const E = engine(S, { fov: 64, far: 520, bloom: [.32, .5, 1.02], exposure: 1.06, vignette: .24, sat: 1.12 });
const { scene, camera, renderer } = E;
const A = audio(S); const TXL = new THREE.TextureLoader(); const FX = particles(E, 2200, false, { tex: TXL.load('surf/m/spray.png') }); const NRM = TXL.load('surf/m/waternormals.jpg'); NRM.wrapS = NRM.wrapT = THREE.RepeatWrapping; const GLOW = particles(E, 700, true);
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } };
const TAU = Math.PI * 2, sstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

/* ================= WORLDS ================= */
const WORLDS = [
  { id: 'jungle', n: T('קניון המפלים', 'Waterfall Canyon'), e: '🌴', top: '#2f8ef0', hor: '#d8f2ff', sun: '#fff1d2', sunI: 3.0, sunD: [.45, .8, .35], hemi: ['#cfeeff', '#3a5a2a', 1.1], fog: '#b9e2f0', fn: 70, ff: 300,
    wA: '#0d6f6a', wB: '#35d6c4', ground: ['#3f8a2a', '#2c6a22', '#6a9a3a'], chan: 'stone' },
  { id: 'ice', n: T('מערת הקרח', 'Crystal Ice Cave'), e: '❄️', top: '#0a1a3a', hor: '#3a6aa8', sun: '#bfe4ff', sunI: 1.4, sunD: [-.3, .9, .2], hemi: ['#9ad8ff', '#0a1a3a', 1.25], fog: '#14305a', fn: 30, ff: 170,
    wA: '#0a3a7a', wB: '#4ac8ff', ground: ['#cfe8ff', '#a8cfee', '#e8f6ff'], chan: 'ice', cave: 1 },
  { id: 'desert', n: T('קניון השקיעה', 'Sunset Canyon'), e: '🌅', top: '#5a4aa8', hor: '#ffb070', sun: '#ffc48a', sunI: 2.6, sunD: [-.7, .32, -.6], hemi: ['#ffd8b0', '#8a3a1a', 1.0], fog: '#f2a878', fn: 60, ff: 280,
    wA: '#1a5a7a', wB: '#4ab8c8', ground: ['#d87a3a', '#b85a2a', '#e8a05a'], chan: 'sand' },
  { id: 'swamp', n: T('ביצת הגחליליות', 'Firefly Swamp'), e: '🏮', top: '#060a1e', hor: '#2a3a5a', sun: '#a8c0ff', sunI: .9, sunD: [.3, .7, -.6], hemi: ['#7a9ad8', '#1a2a1a', 1.25], fog: '#16263a', fn: 34, ff: 200,
    wA: '#0a3a30', wB: '#3aa88a', ground: ['#2a4a22', '#1f3a1a', '#3a5a2a'], chan: 'wood', night: 1 },
];
const WLEN = 650;
const worldAt = s => Math.floor(Math.max(0, s) / WLEN) % WORLDS.length;

/* ================= PATH ================= */
const DROP0 = 380, DGL = 17, DH = 11; // waterfall drops: start, gap length, height
const isDrop = k => k >= 0 && k % 4 !== 1; // no drop inside the ice cave
const dropStart = k => k * WLEN + DROP0;
function dropAt(s) { const k = Math.floor((s - DROP0) / WLEN); if (!isDrop(k)) return null; const d = dropStart(k); return s >= d - 30 && s <= d + DGL + 25 ? d : null; }
function dropOff(s) { const k0 = Math.floor((s - DROP0) / WLEN); let off = 0; for (let k = 0; k <= k0; k++) { if (!isDrop(k)) continue; const d = dropStart(k), x = clamp((s - d) / DGL, 0, 1); off -= DH * (x * x * (3 - 2 * x)); } return off; }
const inGap = s => { const d = dropAt(s); return d !== null && s > d && s < d + DGL; };
// forks: once per world (not in the ice cave) the river splits into two channels around an island and joins again
const FORKS_ON = false; // the river fork is switched off
const FORK0 = 470, FL = 140, FRAMP = 30, FD = 10; let BR = 0;
function forkAt(s) { if (!FORKS_ON) return null; const w = Math.floor(s / WLEN), f0 = w * WLEN + FORK0; if (w < 0 || WORLDS[w % WORLDS.length].cave || s < f0 || s > f0 + FL) return null; return f0; }
function forkProx(s) { if (!FORKS_ON) return 0; let k = 0; for (const w of [Math.floor(s / WLEN), Math.floor((s + 80) / WLEN)]) { if (w < 0 || WORLDS[w % WORLDS.length].cave) continue; const f0 = w * WLEN + FORK0; k = Math.max(k, sstep(f0 - 70, f0 - 25, s) * (1 - sstep(f0 + FL + 5, f0 + FL + 30, s))); } return k; }
const thAt = s => TH - .4 * forkProx(s);
function islandY(s) { const b0 = BR; BR = 1; const F = frame(s, FI), lim = Math.min(thAt(s), Math.asin(Math.min(1, forkOff(s) / R))); const y = surf(F, -lim).y + .1; BR = b0; return y; }
const FI = { p: V3(), t: V3(), sd: V3(), up: V3(), bank: 0 };
function forkOff(s) { const f0 = forkAt(s); if (f0 === null) return 0; const x = s - f0; return FD * sstep(0, FRAMP, x) * (1 - sstep(FL - FRAMP, FL, x)); }
const _c0 = V3(), _c1 = V3();
function cen(s, o = V3()) { cen0(s, o); if (BR) { const off = forkOff(s); if (off > 0) { cen0(s + .6, _c0); cen0(s - .6, _c1); const tx = _c0.x - _c1.x, tz = _c0.z - _c1.z, l = Math.hypot(tx, tz) || 1; o.x += -tz / l * BR * off; o.z += tx / l * BR * off; } } return o; }
function cen0(s, o = V3()) { return o.set(16 * Math.sin(s * .0105) + 7 * Math.sin(s * .026 + 1.3) + 2.4 * Math.sin(s * .057 + .4), -.15 * s + 4 * Math.sin(s * .017 + .7) + 1.3 * Math.sin(s * .044) + dropOff(s), -s); }
const FH = V3(), FW = V3();
const _a = V3(), _b = V3(), _t1 = V3(), _t0 = V3(), UP = V3(0, 1, 0);
function tan(s, o = V3()) { cen(s + .6, _a); cen(s - .6, _b); return o.subVectors(_a, _b).normalize(); }
function frame(s, F) { F = F || { p: V3(), t: V3(), sd: V3(), up: V3(), bank: 0 }; cen(s, F.p); tan(s, F.t); F.sd.crossVectors(F.t, UP).normalize(); F.up.crossVectors(F.sd, F.t).normalize();
  const t1 = tan(s + 3, _t1), t0 = tan(s - 3, _t0); const k = (t1.x - t0.x) * F.sd.x + (t1.y - t0.y) * F.sd.y + (t1.z - t0.z) * F.sd.z; F.k = k / 6; F.bank = clamp(-k * 2.6, -.3, .3);
  const cb = Math.cos(F.bank), sb = Math.sin(F.bank); const sx = F.sd.clone(), ux = F.up.clone(); F.sd.copy(sx).multiplyScalar(cb).addScaledVector(ux, sb); F.up.copy(ux).multiplyScalar(cb).addScaledVector(sx, -sb); return F; }
const R = 3.3, TH = 1.42, WA = 1.02;
const surf = (F, a, lift = 0, o = V3()) => o.copy(F.p).addScaledVector(F.sd, (R - lift) * Math.sin(a)).addScaledVector(F.up, R - (R - lift) * Math.cos(a));
const nrm = (F, a, o = V3()) => o.copy(F.up).multiplyScalar(Math.cos(a)).addScaledVector(F.sd, -Math.sin(a));

/* ================= TEXTURES ================= */
function canvasTex(w, h, draw, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const R1 = rng(7);
function speck(g, w, h, n, cols, r0, r1) { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = .15 + R1() * .35; g.beginPath(); g.arc(R1() * w, R1() * h, r0 + R1() * (r1 - r0), 0, TAU); g.fill(); } g.globalAlpha = 1; }
const CHAN_TEX = {
  stone: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#7d8a7a'; g.fillRect(0, 0, w, h); const rows = 8; for (let r = 0; r < rows; r++) { const y = r * h / rows, off = (r % 2) * 32; for (let x = -64; x < w; x += 64) { const sh = 110 + R1() * 40 | 0; g.fillStyle = `rgb(${sh - 8},${sh + 4},${sh - 14})`; g.fillRect(x + off + 2, y + 2, 60, h / rows - 4); } }
    g.strokeStyle = 'rgba(30,40,30,.55)'; g.lineWidth = 3; for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(0, r * h / rows); g.lineTo(w, r * h / rows); g.stroke(); } speck(g, w, h, 500, ['#3f6a2a', '#5a8a3a', '#2a3a2a', '#c8d0c0'], 1, 6); }, 2, 1),
  ice: canvasTex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#bfe6ff'); gr.addColorStop(1, '#7ab8f0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.6;
    for (let i = 0; i < 60; i++) { let x = R1() * w, y = R1() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R1() - .5) * 70; y += (R1() - .5) * 70; g.lineTo(x, y); } g.stroke(); } speck(g, w, h, 300, ['#ffffff', '#9ad8ff'], 1, 4); }, 2, 1),
  sand: canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < h; y += 8) { const k = Math.sin(y * .05) * 18 + R1() * 14; g.fillStyle = `rgb(${200 + k | 0},${120 + k * .6 | 0},${70 + k * .3 | 0})`; g.fillRect(0, y, w, 8); } speck(g, w, h, 700, ['#8a3a1a', '#f0c080', '#a84a20'], 1, 4); }, 2, 1),
  wood: canvasTex(512, 512, (g, w, h) => { const n = 8; for (let i = 0; i < n; i++) { const x = i * w / n, k = R1() * 20; g.fillStyle = `rgb(${70 + k | 0},${52 + k | 0},${36 + k * .5 | 0})`; g.fillRect(x, 0, w / n, h); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 4; g.strokeRect(x, -4, w / n, h + 8);
    g.strokeStyle = 'rgba(255,220,160,.08)'; g.lineWidth = 2; for (let k2 = 0; k2 < 6; k2++) { g.beginPath(); g.moveTo(x + 6 + R1() * (w / n - 12), 0); g.bezierCurveTo(x + R1() * w / n, h * .3, x + R1() * w / n, h * .7, x + 6 + R1() * (w / n - 12), h); g.stroke(); } } speck(g, w, h, 300, ['#2a5a2a', '#4a8a3a'], 1, 5); }, 1, 1),
};
const CH_ROCK = (() => { const L = new THREE.TextureLoader(); const mk = f => { const t = L.load('capy/m/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 1.6); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }; return { stone: mk('Chan_Stone.jpg'), sand: mk('Chan_Sand.jpg') }; })();
const CHAN_MAT = { stone: std('#ffffff', { map: LOWQ ? CHAN_TEX.stone : CH_ROCK.stone, roughness: .62, vertexColors: true }), ice: new THREE.MeshPhysicalMaterial({ color: '#d8f0ff', map: CHAN_TEX.ice, roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .1, emissive: C('#123a6a'), emissiveIntensity: .35 }),
  sand: std('#ffffff', { map: LOWQ ? CHAN_TEX.sand : CH_ROCK.sand, roughness: .7, vertexColors: true }), wood: std('#ffffff', { map: CHAN_TEX.wood, roughness: .6, vertexColors: true }) };
CHAN_MAT.ice.vertexColors = true; if (!LOWQ) { CHAN_MAT.stone.color.setScalar(1.25); CHAN_MAT.sand.color.setScalar(1.0); }
const RIM_MAT = { stone: std(LOWQ ? '#8a9488' : '#7d8870', { roughness: .8 }), ice: std('#e6f6ff', { roughness: .25, emissive: C('#1a4a8a'), emissiveIntensity: .25 }), sand: std('#c8743a', { roughness: .9 }), wood: std('#4a3424', { roughness: .8 }) };
const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });

/* ================= SKY / LIGHT / FOG ================= */
const CLU = cloudUniforms('#ffffff', .85, .0012);
const SKYT = [new THREE.TextureLoader().load('capy/m/sky_field.jpg'), new THREE.TextureLoader().load('capy/m/sky_fire.jpg')]; SKYT.forEach(t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; });
const skyU = { hF: { value: SKYT[0] }, hR: { value: SKYT[1] }, kF: { value: 0 }, kR: { value: 0 }, oF: { value: 0 }, oR: { value: 0 }, ...CLU, a: { value: C('#2f8ef0') }, b: { value: C('#d8f2ff') }, sd: { value: V3(.4, .8, .3).normalize() }, sc: { value: C('#fff1d2') }, st: { value: 0 }, uT: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: CLOUD_GLSL + `uniform sampler2D hF,hR; uniform float kF,kR,oF,oR; uniform vec3 a,b,sd,sc; uniform float st,uT; varying vec3 vD; float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
  void main(){ float t=clamp(vD.y*1.5+.08,0.,1.); vec3 c=mix(b,a,pow(t,.65)); float s=max(dot(vD,sd),0.); c+=sc*(pow(s,700.)*8.+pow(s,14.)*.45);
   vec3 q=floor(vD*260.); float st0=step(.9965,h(q))*st*smoothstep(.0,.3,vD.y)*(.6+.4*sin(uT*3.+h(q+1.)*30.)); c+=vec3(st0);
   float cl=sin(vD.x*9.+uT*.02)*sin(vD.z*7.-vD.y*4.)*.5+.5; c=mix(c,clouds(c,vD),1.-st);
   float az=atan(vD.z,vD.x)/6.2832+.5, el=asin(clamp(vD.y,0.,1.))/1.5708; if(kF>.001){ vec3 h=texture2D(hF,vec2(az+oF,el)).rgb; c=mix(c,h*1.05,kF*smoothstep(.02,.16,vD.y)); }
   if(kR>.001){ vec3 h=texture2D(hR,vec2(az+oR,el)).rgb; c=mix(c,h,kR*smoothstep(.26,.46,vD.y)); } gl_FragColor=vec4(c,1.); }` }));
sky.renderOrder = -1; scene.add(sky);
const hemi = new THREE.HemisphereLight('#cfeeff', '#3a5a2a', 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1d2', 3); sun.castShadow = true; sun.shadow.mapSize.set(S.q === 'ultra' ? 2048 : 1024, S.q === 'ultra' ? 2048 : 1024);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 80 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
scene.fog = new THREE.Fog('#b9e2f0', 70, 300);
const envScene = new THREE.Scene(); const envSky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: C('#2f8ef0') }, b: { value: C('#d8f2ff') }, g: { value: C('#3f8a2a') } },
  vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 a,b,g; varying vec3 vD; void main(){ vec3 c=vD.y>0.?mix(b,a,pow(vD.y,.6)):mix(b,g*.6,clamp(-vD.y*3.,0.,1.)); gl_FragColor=vec4(c,1.); }' })); envScene.add(envSky);
const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null;
function bakeEnv(w) { envSky.material.uniforms.a.value.set(w.top); envSky.material.uniforms.b.value.set(w.hor); envSky.material.uniforms.g.value.set(w.ground[0]); if (envRT) envRT.dispose(); envRT = pmrem.fromScene(envScene, .02); scene.environment = envRT.texture; }
const curW = { top: C('#000'), hor: C('#000'), sun: C('#000'), fog: C('#000'), hA: C('#000'), hB: C('#000'), wA: C('#000'), wB: C('#000') }; let curWi = -1, envBaked = -1;
function applyWorld(s, snap) { const i = worldAt(s), w = WORLDS[i], into = (s % WLEN) / WLEN; const nx = WORLDS[(i + 1) % WORLDS.length]; const bl = clamp((into - .9) / .1, 0, 1);
  const mix = (k, a, b) => { const c = C(a).lerp(C(b), bl); if (snap) curW[k].copy(c); else curW[k].lerp(c, .05); };
  mix('top', w.top, nx.top); mix('hor', w.hor, nx.hor); mix('sun', w.sun, nx.sun); mix('fog', w.fog, nx.fog); mix('hA', w.hemi[0], nx.hemi[0]); mix('hB', w.hemi[1], nx.hemi[1]); mix('wA', w.wA, nx.wA); mix('wB', w.wB, nx.wB);
  skyU.a.value.copy(curW.top); skyU.b.value.copy(curW.hor); skyU.sc.value.copy(curW.sun); scene.fog.color.copy(curW.fog); hemi.color.copy(curW.hA); hemi.groundColor.copy(curW.hB); sun.color.copy(curW.sun);
  const k = snap ? 1 : .05; sun.intensity = lerp(sun.intensity, lerp(w.sunI, nx.sunI, bl), k); hemi.intensity = lerp(hemi.intensity, lerp(w.hemi[2], nx.hemi[2], bl), k);
  scene.fog.near = lerp(scene.fog.near, lerp(w.fn, nx.fn, bl) * FOGK, k); scene.fog.far = lerp(scene.fog.far, lerp(w.ff, nx.ff, bl) * FOGK, k); skyU.st.value = lerp(skyU.st.value, lerp(w.night ? 1 : 0, nx.night ? 1 : 0, bl), k);
  const sd = V3(...w.sunD).lerp(V3(...nx.sunD), bl).normalize(); skyU.sd.value.lerp(sd, snap ? 1 : .05).normalize();
  const hk = id => (w.id === id ? 1 - bl : 0) + (nx.id === id ? bl : 0); skyU.kF.value = lerp(skyU.kF.value, hk('jungle') * .9, k); skyU.kR.value = lerp(skyU.kR.value, hk('desert') * .85, k); const su = Math.atan2(skyU.sd.value.z, skyU.sd.value.x) / TAU + .5; skyU.oF.value = .6 - su; skyU.oR.value = .654 - su;
  WU.uA.value.copy(curW.wA); WU.uB.value.copy(curW.wB); WU.uSky.value.copy(curW.top); WU.uHor.value.copy(curW.hor); WU.uSun.value.copy(curW.sun); WU.uSunD.value.copy(skyU.sd.value); WU.uFog.value.copy(scene.fog.color); WU.uFogN.value = scene.fog.near; WU.uFogF.value = scene.fog.far;
  const wi = bl > .5 ? (i + 1) % WORLDS.length : i; if (wi !== envBaked) { envBaked = wi; bakeEnv(WORLDS[wi]); }
  if (i !== curWi) { const first = curWi < 0; curWi = i; if (!first && G.state === 'run') { worldBanner(w); const lv = Math.floor(G.dist / WLEN) + 1; setTimeout(() => { pop('⚡ ' + T('שלב {n} – מהר יותר!', 'Level {n} – faster!').replace('{n}', lv), 'gold'); A.tone(440, .25, 'sawtooth', .04, 0, 880); }, 900); } } }

/* ================= WATER ================= */
const WU = { uFev: { value: 0 }, uNrm: { value: NRM }, uT: { value: 0 }, uA: { value: C('#0d6f6a') }, uB: { value: C('#35d6c4') }, uSky: { value: C('#2f8ef0') }, uHor: { value: C('#d8f2ff') }, uSun: { value: C('#fff') }, uSunD: { value: V3(0, 1, 0) }, uFog: { value: C('#fff') }, uFogN: { value: 70 }, uFogF: { value: 300 } };
const waterMat = new THREE.ShaderMaterial({ uniforms: WU, transparent: true, depthWrite: false,
  vertexShader: `uniform float uT; varying vec2 vUv; varying vec3 vW; varying vec3 vN; void main(){ vUv=uv; float e=1.-smoothstep(.55,1.,abs(uv.x)); vec3 pp=position+normal*e*(sin(uv.y*1.35-uT*7.+uv.x*2.2)*.055+sin(uv.y*.62+uv.x*4.3-uT*4.2)*.045); vec4 w=modelMatrix*vec4(pp,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float uFev; uniform sampler2D uNrm; uniform float uT; uniform vec3 uA,uB,uSky,uHor,uSun,uSunD,uFog; uniform float uFogN,uFogF; varying vec2 vUv; varying vec3 vW; varying vec3 vN;
  float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  void main(){ vec2 q=vec2(vUv.x*4.5, vUv.y*.55-uT*2.4); float f=n2(q)*.55+n2(q*2.3+3.1)*.3+n2(q*5.7-1.7)*.15;
   float sk=smoothstep(.78,.97,n2(vec2(vUv.x*22.,vUv.y*.22-uT*1.6)))*(.5+.5*n2(vec2(vUv.x*3.,vUv.y*.05-uT)));
   vec2 tq=vec2(vUv.x*1.6, vUv.y*.085-uT*.55); vec3 t1=texture2D(uNrm,tq).rgb*2.-1., t2=texture2D(uNrm,tq*2.7+vec2(.37,uT*.21)).rgb*2.-1.; vec2 tn=(t1.xy+t2.xy*.7);
   vec3 v=normalize(cameraPosition-vW); vec3 n=normalize(vN+vec3((f-.5)*.3+tn.x*.32,0.,(n2(q+7.3)-.5)*.3+tn.y*.32));
   float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.); vec3 r=reflect(-v,n); vec3 sky=mix(uHor,uSky,clamp(r.y*1.5,0.,1.));
   float dep=1.-abs(vUv.x); vec3 base=mix(uA,uB,f*.75+.12+(1.-dep)*.35); if(uFev>.01){ vec3 rb=.55+.45*cos(6.2832*(vUv.y*.035-uT*.45+vUv.x*.25+vec3(0.,.33,.67))); base=mix(base,rb*1.15,uFev*.7); } sky=mix(sky,uSky,.35); vec3 col=mix(base,sky,clamp(fr*.8,0.,.45)); col+=uSun*(pow(max(dot(r,uSunD),0.),160.)*3.5+pow(max(dot(r,uSunD),0.),900.)*6.); col+=vec3(.06,.1,.1)*smoothstep(.25,.9,tn.x+tn.y);
   vec2 cq=vec2(vUv.x*5.5+tn.x*.35, vUv.y*.7-uT*1.9); float c1=n2(cq), c2=n2(cq*1.7+vec2(4.1,uT*.6)); float cau=pow(1.-abs(c1*2.-1.),7.)+pow(1.-abs(c2*2.-1.),9.)*.7; col+=uSun*vec3(.42,.6,.55)*cau*dep*.55;
   vec2 fp=vec2(vUv.x*7., vUv.y*.5-uT*2.6); float b1=n2(fp*1.3+f), b2=n2(fp*3.7+3.3), b3=n2(fp*9.+7.1); float det=b1*.5+b2*.33+b3*.17;
   float edge=smoothstep(.68,.99,abs(vUv.x)); float foam=clamp(edge*(.45+f*.8)+sk*.3,0.,1.)*mix(.5,1.,smoothstep(.3,.62,det)); foam=clamp(foam,0.,1.);
   vec3 fc=mix(vec3(.82,.93,.96),vec3(.98,1.,1.),smoothstep(.25,.7,det))+uSun*pow(b3,8.)*.6; col=mix(col,fc,foam*.8);
   float d=length(cameraPosition-vW); col=mix(col,uFog,smoothstep(uFogN,uFogF,d)); gl_FragColor=vec4(col,.66+dep*.14+foam*.22); }` });

/* ================= SHARED GEOMETRY BUILDERS ================= */
const vcol = (geo, c) => { const n = geo.attributes.position.count, a = new Float32Array(n * 3), cc = C(c); for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
const prep = g => { const ng = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(ng.attributes)) if (!['position', 'normal', 'color'].includes(k)) ng.deleteAttribute(k); return ng; };
const tf = (g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { g.applyMatrix4(new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V3(...s))); return g; };
const jitter = (g, k, seed = 1) => { const r = rng(seed), p = g.attributes.position; for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i) * (1 + (r() - .5) * k), p.getY(i) * (1 + (r() - .5) * k), p.getZ(i) * (1 + (r() - .5) * k)); } g.computeVertexNormals(); return g; };
const merge = parts => { const g = mergeGeometries(parts.map(([geo, col]) => vcol(prep(geo), col))); g.computeVertexNormals(); return g; };
const VCM = std('#ffffff', { vertexColors: true, roughness: .75 });
const VCM_GLOW = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, emissive: C('#ffffff'), emissiveIntensity: 0 });
function palmGeo(seed) { const r = rng(seed), parts = []; let x = 0, y = 0, lean = .12 + r() * .18; for (let i = 0; i < 6; i++) { const seg = tf(new THREE.CylinderGeometry(.22 - i * .02, .26 - i * .02, 1.3, 8), [x, y + .65, 0], [0, 0, -lean * i * .35]); parts.push([seg, i % 2 ? '#7a5a3a' : '#8a6a44']); x += Math.sin(lean * i * .35) * 1.3; y += Math.cos(lean * i * .35) * 1.25; }
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + r() * .3; const fr = tf(new THREE.ConeGeometry(.42, 3.4, 4, 1), [x + Math.cos(a) * 1.4, y - .35, Math.sin(a) * 1.4], [0, 0, 0], [1, 1, .18]); fr.rotateY(0); const m = new THREE.Matrix4().makeRotationY(-a).multiply(new THREE.Matrix4().makeRotationZ(-1.25 - r() * .3));
    const g2 = new THREE.ConeGeometry(.45, 3.4, 4, 1); g2.scale(1, 1, .16); g2.translate(0, 1.7, 0); g2.applyMatrix4(m); g2.translate(x, y, 0); parts.push([g2, k % 2 ? '#2f9a3a' : '#3fb04a']); }
  parts.push([tf(new THREE.SphereGeometry(.35, 8, 6), [x, y - .1, 0]), '#6a4a2a']); return merge(parts); }
function bushGeo(seed, cols) { const r = rng(seed), parts = []; for (let i = 0; i < 5; i++) parts.push([tf(new THREE.IcosahedronGeometry(.7 + r() * .6, 1), [(r() - .5) * 1.6, .4 + r() * .5, (r() - .5) * 1.6]), cols[i % cols.length]]); return merge(parts); }
function rockGeo(seed, col, sc = 1) { return merge([[jitter(new THREE.IcosahedronGeometry(1, 1), .45, seed).scale(sc * 1.3, sc * .9, sc), col]]); }
function crystalGeo(seed) { const r = rng(seed), parts = []; for (let i = 0; i < 6; i++) { const h = 1.2 + r() * 2.6; const g = new THREE.ConeGeometry(.22 + r() * .25, h, 6, 1); g.translate(0, h / 2, 0); g.rotateZ((r() - .5) * .9); g.rotateX((r() - .5) * .9); g.translate((r() - .5) * 1.2, 0, (r() - .5) * 1.2); parts.push([g, i % 2 ? '#7ae8ff' : '#b89aff']); } return merge(parts); }
function mesaGeo(seed) { const r = rng(seed), parts = [], h = 5 + r() * 9, w = 3 + r() * 4; for (let i = 0; i < 5; i++) { const g = jitter(new THREE.CylinderGeometry(w * (1 - i * .06), w * (1.05 - i * .06), h / 5, 9, 1), .12, seed + i); g.translate(0, h / 5 * (i + .5), 0); parts.push([g, ['#c8642a', '#e08a44', '#b0502a', '#d87a3a', '#f0a060'][i]]); } return merge(parts); }
function cactusGeo(seed) { const r = rng(seed), parts = [[tf(new THREE.CapsuleGeometry(.32, 2.4, 4, 8), [0, 1.5, 0]), '#3a8a3a']]; for (const s of [-1, 1]) if (r() < .8) { parts.push([tf(new THREE.CapsuleGeometry(.2, .7, 4, 8), [s * .55, 1.4 + r() * .6, 0], [0, 0, s * 1.57]), '#3a8a3a']); parts.push([tf(new THREE.CapsuleGeometry(.2, .9, 4, 8), [s * .85, 1.9 + r() * .4, 0]), '#45a045']); } return merge(parts); }
function treeGeo(seed) { const r = rng(seed), parts = []; parts.push([tf(new THREE.CylinderGeometry(.25, .45, 4.5, 7), [0, 2.25, 0], [r() * .2, 0, r() * .2]), '#2a2018']); for (let i = 0; i < 4; i++) parts.push([tf(new THREE.CylinderGeometry(.06, .1, 2.2, 5), [Math.cos(i * 1.6) * .5, .9, Math.sin(i * 1.6) * .5], [Math.sin(i * 1.6) * .6, 0, -Math.cos(i * 1.6) * .6]), '#2a2018']);
  for (let i = 0; i < 4; i++) parts.push([tf(new THREE.IcosahedronGeometry(1.4 + r() * .7, 1), [(r() - .5) * 2, 4.6 + r() * 1.2, (r() - .5) * 2], [0, 0, 0], [1, .7, 1]), i % 2 ? '#1f3a22' : '#2a4a2a']); return merge(parts); }
function lanternGeo() { return merge([[tf(new THREE.CylinderGeometry(.06, .08, 3.2, 6), [0, 1.6, 0]), '#2a2018'], [tf(new THREE.CylinderGeometry(.04, .04, .8, 5), [.35, 3.1, 0], [0, 0, 1.57]), '#2a2018']]); }
const lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(.34, 14, 10), new THREE.MeshBasicMaterial({ color: C('#ffb050').multiplyScalar(4.5) }));
function waterfallMat() { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: WU.uT },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float uT; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } void main(){ float x=floor(vUv.x*40.); float sp=.6+h(vec2(x,1.))*.8; float l=fract(vUv.y*3.+uT*sp+h(vec2(x,2.)));
   float a=smoothstep(.0,.25,l)*smoothstep(1.,.6,l); vec3 c=mix(vec3(.55,.85,.95),vec3(1.),a); float edge=smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x); float mist=smoothstep(.25,0.,vUv.y); gl_FragColor=vec4(c,(.55+a*.4)*edge+mist*.5); }` }); }
const WF_MAT = waterfallMat(); const WF_MAT2 = waterfallMat(); WF_MAT2.side = THREE.DoubleSide;
const DECO = {}; function decoGeos() { DECO.palm = [palmGeo(3), palmGeo(9), palmGeo(17)]; DECO.bush = [bushGeo(4, ['#2f8a2a', '#3fa040', '#4ab84a']), bushGeo(8, ['#2a7a3a', '#5ab04a'])]; DECO.rock = [rockGeo(5, '#8a8a80'), rockGeo(11, '#7a7a70')];
  DECO.crystal = [crystalGeo(2), crystalGeo(6), crystalGeo(13)]; DECO.iceRock = [rockGeo(21, '#e8f6ff'), rockGeo(23, '#cfe6ff')]; DECO.mesa = [mesaGeo(3), mesaGeo(7), mesaGeo(12)]; DECO.cactus = [cactusGeo(1), cactusGeo(5)]; DECO.sandRock = [rockGeo(31, '#c86a3a'), rockGeo(33, '#e0904a')];
  DECO.tree = [treeGeo(2), treeGeo(8)]; DECO.lantern = [lanternGeo()]; DECO.reed = [merge([0, 1, 2, 3, 4, 5].map(i => [tf(new THREE.CylinderGeometry(.03, .05, 1.8 + (i % 3) * .5, 4), [Math.cos(i) * .3, .9, Math.sin(i * 2) * .3], [(i - 2.5) * .08, 0, 0]), i % 2 ? '#3a5a2a' : '#5a7a3a'])), ]; }
decoGeos();
const CRYSTAL_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .15, metalness: .1, emissive: C('#4a9aff'), emissiveIntensity: 1.6, transparent: true, opacity: .92 });

/* ================= CAPYBARA ================= */
let FURT = null; function furTex() { if (FURT) return FURT; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const x = Math.random() * 256, y = Math.random() * 256, l = 4 + Math.random() * 9, v = 90 + Math.random() * 90 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1 + Math.random(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 2, y + l); g.stroke(); }
  FURT = new THREE.CanvasTexture(c); FURT.wrapS = FURT.wrapT = THREE.RepeatWrapping; FURT.repeat.set(3, 3); return FURT; }
function capyModel(baby) { const g = new THREE.Group(); const ft = furTex(); const fur = new THREE.MeshPhysicalMaterial({ color: baby ? '#b88458' : '#a06a44', roughness: .9, sheen: 1, sheenRoughness: .5, sheenColor: C('#f0c89a'), bumpMap: ft, bumpScale: .6 });
  const furL = new THREE.MeshPhysicalMaterial({ color: baby ? '#c8956a' : '#b98058', roughness: .9, sheen: .8, sheenColor: C('#f5d2a8'), bumpMap: ft, bumpScale: .4 });
  const dark = std('#4a2c1a', { roughness: .8 }), blk = std('#120c08', { roughness: .1 }), wht = new THREE.MeshBasicMaterial({ color: '#ffffff' }), pink = std('#e88a8a', { roughness: .6 });
  // round, soft body with a lighter belly
  const body = new THREE.Mesh(new THREE.SphereGeometry(.5, 32, 24), fur); body.scale.set(1.02, .82, 1.18); body.position.y = .42; g.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 18), furL); belly.scale.set(.84, .5, .95); belly.position.set(0, .26, .02); g.add(belly);
  // big cute head
  const head = new THREE.Group(); head.position.set(0, .78, .46); g.add(head);
  const hm = new THREE.Mesh(new THREE.SphereGeometry(.4, 32, 24), fur); hm.scale.set(.94, .88, 1.04); head.add(hm);
  const sn = new THREE.Mesh(new THREE.SphereGeometry(.27, 28, 20), furL); sn.scale.set(.9, .66, .74); sn.position.set(0, -.1, .31); head.add(sn);
  for (let k = 0; k < 3; k++) { const tf = new THREE.Mesh(new THREE.ConeGeometry(.035, .14, 6), fur); tf.position.set((k - 1) * .05, .33, .04 - Math.abs(k - 1) * .02); tf.rotation.set(-.35, 0, (k - 1) * -.45); head.add(tf); }
  const eyes = [], pupils = [], brows = [], ears = [], cheeks = [];
  for (const s of [-1, 1]) { const ns = new THREE.Mesh(new THREE.SphereGeometry(.024, 10, 8), blk); ns.scale.set(1.5, .7, .6); ns.position.set(s * .07, -.02, .505); head.add(ns);
    const eg = new THREE.Group(); eg.position.set(s * .17, .11, .345); eg.rotation.y = s * .3; head.add(eg); eyes.push(eg);
    const sc = new THREE.Mesh(new THREE.SphereGeometry(.082, 18, 14), wht); sc.scale.z = .55; eg.add(sc);
    const pu = new THREE.Group(); pu.position.z = .03; eg.add(pu); pupils.push(pu);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 12), blk); ir.scale.z = .55; pu.add(ir);
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(.019, 8, 6), wht); h1.position.set(.02, .025, .035); pu.add(h1); const h2 = new THREE.Mesh(new THREE.SphereGeometry(.009, 6, 5), wht); h2.position.set(-.018, -.02, .035); pu.add(h2);
    const br = new THREE.Mesh(new THREE.CapsuleGeometry(.012, .07, 3, 6), dark); br.rotation.z = Math.PI / 2; br.position.set(s * .17, .225, .315); head.add(br); brows.push(br);
    const ear = new THREE.Group(); ear.position.set(s * .21, .27, -.06); head.add(ear); ears.push(ear); const eo = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 10), dark); eo.scale.set(1, 1.1, .5); ear.add(eo);
    const ei = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), pink); ei.scale.set(1, 1.1, .3); ei.position.z = .025; ear.add(ei);
    const ck = new THREE.Mesh(new THREE.CircleGeometry(.055, 16), new THREE.MeshBasicMaterial({ color: '#ff7a6a', transparent: true, opacity: .3, depthWrite: false })); ck.position.set(s * .25, -.03, .27); ck.lookAt(s * .6, -.03, .9); head.add(ck); cheeks.push(ck); }
  const mouth = new THREE.Group(); mouth.position.set(0, -.19, .465); head.add(mouth);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(.055, .011, 6, 14, Math.PI), blk); smile.rotation.z = Math.PI; mouth.add(smile);
  const open = new THREE.Group(); const om = new THREE.Mesh(new THREE.SphereGeometry(.06, 14, 10), std('#3a1410', { roughness: .5 })); om.scale.set(1, .8, .4); open.add(om); const tg = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), pink); tg.scale.set(1.2, .6, .5); tg.position.set(0, -.025, .015); open.add(tg); open.visible = false; mouth.add(open);
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(.05, .03, .012), wht); teeth.position.set(0, -.005, .03); mouth.add(teeth);
  const legs = []; for (const [x, z] of [[-.28, .32], [.28, .32], [-.3, -.35], [.3, -.35]]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.095, .12, 4, 8), dark); l.position.set(x, .1, z); g.add(l); legs.push(l); }
  let yuzu = null; if (!baby) { yuzu = new THREE.Group(); const o = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 16), new THREE.MeshPhysicalMaterial({ color: '#ffa21a', roughness: .45, clearcoat: .6, clearcoatRoughness: .4 })); o.scale.y = .9; yuzu.add(o);
    const lf = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 6), std('#3aa03a', { roughness: .5 })); lf.scale.set(1.4, .25, .7); lf.position.set(.05, .12, 0); lf.rotation.z = -.4; yuzu.add(lf); yuzu.position.set(0, .4, -.06); head.add(yuzu); }
  g.traverse(m => { if (m.isMesh && m.material !== wht) m.castShadow = true; });
  return { g, head, body, legs, yuzu, ph: Math.random() * 6, face: { eyes, pupils, brows, ears, cheeks, smile, open, teeth }, ex: 'neutral', exT: 0, blink: 2 + Math.random() * 3 }; }
// faces: happy (squinty smile), laugh (open mouth), scared (big eyes, worried brows), neutral
function faceTick(h, dt, t) { const F = h.face; if (!F) return; h.exT = Math.max(0, h.exT - dt); const e = h.exT > 0 ? h.ex : 'neutral'; h.blink -= dt; const bl = h.blink < 0 ? Math.max(.08, Math.abs(h.blink + .07) / .07) : 1; if (h.blink < -.14) h.blink = 2 + Math.random() * 3.5;
  const eyY = e === 'happy' ? .38 : e === 'laugh' ? .3 : e === 'scared' ? 1.22 : 1, puS = e === 'scared' ? .72 : 1;
  F.eyes.forEach((g, i) => { const y = lerp(g.scale.y, eyY * bl, Math.min(1, dt * 18)); g.scale.set(e === 'scared' ? 1.15 : 1, y, 1); });
  F.pupils.forEach(p => p.scale.setScalar(lerp(p.scale.x, puS, dt * 10)));
  F.brows.forEach((b, i) => { const s = i ? 1 : -1; const tz = Math.PI / 2 + (e === 'scared' ? s * -.45 : e === 'laugh' || e === 'happy' ? s * .2 : 0); b.rotation.z = lerp(b.rotation.z, tz, dt * 10); b.position.y = lerp(b.position.y, e === 'scared' ? .255 : e === 'laugh' ? .245 : .225, dt * 10); });
  F.ears.forEach((ear, i) => { ear.rotation.z = Math.sin(t * 9 + i * 2) * (e === 'neutral' ? .04 : .18) + (i ? -1 : 1) * (e === 'scared' ? .35 : 0); ear.rotation.x = Math.sin(t * 13 + i) * (Math.random() < .004 ? .5 : .03); });
  const openM = e === 'laugh' || e === 'scared'; F.open.visible = openM; F.smile.visible = !openM; F.teeth.visible = !openM || e === 'laugh'; F.open.scale.setScalar(e === 'laugh' ? 1.25 : .75); F.smile.scale.set(e === 'happy' ? 1.35 : 1, e === 'happy' ? 1.3 : 1, 1);
  F.cheeks.forEach(c => c.material.opacity = lerp(c.material.opacity, e === 'happy' || e === 'laugh' ? .6 : .3, dt * 6)); }
function setExpr(e, t = 1) { for (const h of [hero, ...babies]) if (h && h.face && !(h.ex === 'scared' && h.exT > .3 && e !== 'scared')) { h.ex = e; h.exT = t; } }

/* ================= MORE CRITTERS ================= */
const CHARS = [{ id: 'capy', n: T('קפיברה', 'Capybara'), e: '🐹' }, { id: 'otter', n: T('לוטרה', 'Otter'), e: '🦦' }, { id: 'panda', n: T('פנדה אדומה', 'Red panda'), e: '🦊' }, { id: 'frog', n: T('צפרדע', 'Frog'), e: '🐸' }];
const furM = (c, sh) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .8, sheen: .7, sheenRoughness: .6, sheenColor: C(sh || c).lerp(C('#ffffff'), .35) });
function eyesOn(head, x, y, z, r = .05) { const blk = std('#100c0a', { roughness: .12 }), wh = new THREE.MeshBasicMaterial({ color: '#ffffff' }); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), blk); e.position.set(s * x, y, z); head.add(e); const h = new THREE.Mesh(new THREE.SphereGeometry(r * .3, 6, 5), wh); h.position.set(s * x + r * .3, y + r * .45, z + r * .7); head.add(h); } }
function blush(head, x, y, z, r = .05) { for (const s of [-1, 1]) { const ck = new THREE.Mesh(new THREE.CircleGeometry(r, 14), new THREE.MeshBasicMaterial({ color: '#ff8a8a', transparent: true, opacity: .4, depthWrite: false })); ck.position.set(s * x, y, z); ck.lookAt(s * x * 3, y, z + 1); head.add(ck); } }
function critterModel(kind, baby) { if (!kind || kind === 'capy') return capyModel(baby); const g = new THREE.Group(), legs = []; let head, body, acc = null;
  if (kind === 'otter') { const fur = furM(baby ? '#8a5a3a' : '#6a4430', '#a87a50'), cream = furM('#ecd8b8'), dark = std('#3a2418', { roughness: .7 });
    body = new THREE.Mesh(new THREE.SphereGeometry(.46, 30, 22), fur); body.scale.set(.9, .85, 1.3); body.position.y = .46; g.add(body); const bel = new THREE.Mesh(new THREE.SphereGeometry(.4, 24, 18), cream); bel.scale.set(.75, .7, 1.1); bel.position.set(0, .4, .14); g.add(bel);
    head = new THREE.Group(); head.position.set(0, .86, .42); g.add(head); const hm = new THREE.Mesh(new THREE.SphereGeometry(.31, 30, 22), fur); hm.scale.set(1, .9, .95); head.add(hm); const mz = new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16), cream); mz.scale.set(1.25, .8, .8); mz.position.set(0, -.08, .2); head.add(mz);
    const ns = new THREE.Mesh(new THREE.SphereGeometry(.065, 14, 10), std('#1a100c', { roughness: .2 })); ns.scale.set(1.3, .8, .8); ns.position.set(0, -.01, .36); head.add(ns); eyesOn(head, .13, .07, .25, .045); blush(head, .2, -.08, .24);
    for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 10), dark); ear.scale.set(1, .9, .6); ear.position.set(s * .24, .19, -.04); head.add(ear); for (const k of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .22, 4), std('#f6f0e6')); w.rotation.z = Math.PI / 2 + k * .15; w.position.set(s * .2, -.06 + k * .02, .3); head.add(w); } }
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(.11, .55, 6, 12), fur); tail.scale.set(1, .55, 1); tail.rotation.x = Math.PI / 2 + .25; tail.position.set(0, .22, -.72); g.add(tail);
    for (const [x, z] of [[-.25, .3], [.25, .3], [-.26, -.32], [.26, -.32]]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .12, 4, 8), dark); l.position.set(x, .1, z); g.add(l); legs.push(l); }
    if (!baby) { acc = new THREE.Group(); const sh = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10, 0, TAU, 0, Math.PI / 2), std('#ffd8e0', { roughness: .3 })); sh.scale.set(1, .5, 1.2); acc.add(sh); acc.position.set(0, .72, .42); acc.rotation.x = -.5; g.add(acc); } }
  else if (kind === 'panda') { const fur = furM(baby ? '#e0703a' : '#c8502a', '#f0905a'), wh = furM('#fff6ea'), dark = std('#4a1a10', { roughness: .7 });
    body = new THREE.Mesh(new THREE.SphereGeometry(.45, 30, 22), fur); body.scale.set(.95, .85, 1.2); body.position.y = .45; g.add(body); const chest = new THREE.Mesh(new THREE.SphereGeometry(.36, 22, 16), dark); chest.scale.set(.8, .7, .9); chest.position.set(0, .34, .2); g.add(chest);
    head = new THREE.Group(); head.position.set(0, .88, .38); g.add(head); const hm = new THREE.Mesh(new THREE.SphereGeometry(.33, 30, 22), fur); hm.scale.set(1.1, .92, .95); head.add(hm);
    const mz = new THREE.Mesh(new THREE.SphereGeometry(.17, 22, 16), wh); mz.scale.set(1.2, .8, .9); mz.position.set(0, -.1, .22); head.add(mz); const ns = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 10), std('#140c08', { roughness: .2 })); ns.position.set(0, -.05, .37); head.add(ns);
    for (const s of [-1, 1]) { const br = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 10), wh); br.scale.set(1.3, .7, .5); br.position.set(s * .14, .17, .25); head.add(br); const ck = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10), wh); ck.scale.set(1, .8, .6); ck.position.set(s * .22, -.06, .2); head.add(ck);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(.12, .18, 12), fur); ear.position.set(s * .23, .27, -.02); ear.rotation.z = -s * .35; head.add(ear); const ein = new THREE.Mesh(new THREE.ConeGeometry(.08, .12, 12), wh); ein.position.set(s * .225, .26, .03); ein.rotation.z = -s * .35; head.add(ein); }
    eyesOn(head, .12, .06, .27, .05); blush(head, .23, -.12, .26);
    const tail = new THREE.Group(); for (let k = 0; k < 6; k++) { const sgm = new THREE.Mesh(new THREE.SphereGeometry(.17 - k * .012, 18, 14), k % 2 ? dark : fur); sgm.position.set(0, .3 + k * .14, -.62 - k * .06 + k * k * .012); tail.add(sgm); } g.add(tail); acc = tail;
    for (const [x, z] of [[-.25, .28], [.25, .28], [-.26, -.3], [.26, -.3]]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.085, .12, 4, 8), dark); l.position.set(x, .1, z); g.add(l); legs.push(l); } }
  else { const skin = new THREE.MeshPhysicalMaterial({ color: baby ? '#7ad84a' : '#5ac83a', roughness: .35, clearcoat: .6, clearcoatRoughness: .3 }), belly = std('#e0f4a8', { roughness: .5 });
    body = new THREE.Mesh(new THREE.SphereGeometry(.5, 30, 22), skin); body.scale.set(1.05, .7, 1.05); body.position.y = .38; g.add(body); const bl = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 16), belly); bl.scale.set(.9, .6, .9); bl.position.set(0, .3, .16); g.add(bl);
    head = new THREE.Group(); head.position.set(0, .7, .28); g.add(head); const hm = new THREE.Mesh(new THREE.SphereGeometry(.36, 30, 22), skin); hm.scale.set(1.15, .72, .95); head.add(hm);
    for (const s of [-1, 1]) { const eb = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 16), skin); eb.position.set(s * .2, .2, .08); head.add(eb); const ew = new THREE.Mesh(new THREE.SphereGeometry(.1, 18, 14), std('#ffffff', { roughness: .2 })); ew.position.set(s * .2, .23, .15); head.add(ew); const pu = new THREE.Mesh(new THREE.SphereGeometry(.055, 14, 10), std('#100c0a', { roughness: .1 })); pu.position.set(s * .2, .24, .24); head.add(pu); }
    const sm = new THREE.Mesh(new THREE.TorusGeometry(.17, .016, 6, 20, Math.PI), std('#2a4a1a')); sm.rotation.z = Math.PI; sm.position.set(0, -.04, .33); head.add(sm); blush(head, .26, -.02, .3, .06);
    for (const [x, z, sx] of [[-.36, -.1, 1.6], [.36, -.1, 1.6], [-.22, .34, 1], [.22, .34, 1]]) { const l = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), skin); l.scale.set(sx * .9, .5, 1.3); l.position.set(x, .08, z); g.add(l); legs.push(l); }
    if (!baby) { acc = new THREE.Group(); const lf = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 8), std('#3aa03a', { roughness: .5 })); lf.scale.set(1.3, .18, .9); acc.add(lf); acc.position.set(0, .28, -.02); head.add(acc); } }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return { g, head, body, legs, yuzu: acc, ph: Math.random() * 6 }; }

/* ================= RAFTS ================= */
const RAFTS = [{ n: T('רפסודת עצים', 'Log raft'), e: '🪵', y: .18 }, { n: T('עלה לוטוס', 'Lily pad'), e: '🪷', y: .18 }, { n: T('ברווזון', 'Rubber duck'), e: '🦆', y: .16, ring: 1 }, { n: T('אבטיח', 'Watermelon'), e: '🍉', y: .32 },
  { n: T('דונאט', 'Donut float'), e: '🍩', y: .2, ring: 1 }, { n: T('פלמינגו', 'Flamingo float'), e: '🦩', y: .18, ring: 1 }, { n: T('צב ים', 'Sea turtle'), e: '🐢', y: .33 }, { n: T('ספל תה', 'Teacup'), e: '☕', y: .16 }, { n: T('בננה', 'Banana boat'), e: '🍌', y: .5 }, { n: T('ענן', 'Fluffy cloud'), e: '☁️', y: .42 },
  { n: T('חד־קרן', 'Unicorn float'), e: '🦄', y: .16, ring: 1 }, { n: T('ספינת פיראטים', 'Pirate ship'), e: '🏴‍☠️', y: .5 }];
function raftModel2(i) { const g = new THREE.Group();
  if (i === 4) { const dough = new THREE.Mesh(new THREE.TorusGeometry(.82, .36, 22, 44), std('#d89a5a', { roughness: .7 })); dough.rotation.x = Math.PI / 2; dough.position.y = .24; g.add(dough);
    const icing = new THREE.Mesh(new THREE.TorusGeometry(.82, .37, 22, 44, TAU), new THREE.MeshPhysicalMaterial({ color: '#ff8ac8', roughness: .3, clearcoat: .8 })); icing.rotation.x = Math.PI / 2; icing.position.y = .31; icing.scale.set(1, 1, .7); g.add(icing);
    const cols = ['#ffffff', '#ffe24a', '#4ac8ff', '#7aff8a', '#b07aff']; for (let k = 0; k < 40; k++) { const a = k / 40 * TAU * 3.1, rr = .82 + Math.sin(k * 2.3) * .2; const sp = new THREE.Mesh(new THREE.CapsuleGeometry(.018, .07, 2, 4), std(cols[k % 5], { roughness: .4 })); sp.position.set(Math.cos(a) * rr, .58, Math.sin(a) * rr); sp.rotation.set(Math.PI / 2, 0, a * 3); g.add(sp); } }
  else if (i === 5) { const pink = new THREE.MeshPhysicalMaterial({ color: '#ff7aa8', roughness: .28, clearcoat: 1, clearcoatRoughness: .2 }), pale = new THREE.MeshPhysicalMaterial({ color: '#ffd0e0', roughness: .35, clearcoat: .8 }), blk = std('#1a1418', { roughness: .4 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.8, .34, 22, 44), pink); ring.rotation.x = Math.PI / 2; ring.position.y = .26; g.add(ring);
    // folded wings on both sides and a fluffy tail at the back
    for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(.5, 20, 14), pink); w.scale.set(.32, .42, 1); w.position.set(sd * .98, .52, -.05); w.rotation.set(-.15, 0, sd * .35); g.add(w); const tip = new THREE.Mesh(new THREE.SphereGeometry(.3, 14, 10), std('#ff4f8a', { roughness: .4 })); tip.scale.set(.25, .3, .9); tip.position.set(sd * 1.02, .58, -.42); tip.rotation.z = sd * .35; g.add(tip); }
    for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.12, .5, 10), pink); f.position.set((k - 1) * .16, .62, -1.08); f.rotation.set(-1.1, 0, (k - 1) * .35); g.add(f); }
    // S-shaped neck that thins toward the head
    const nc = new THREE.CatmullRomCurve3([V3(0, .3, .82), V3(0, .75, 1.12), V3(0, 1.2, .9), V3(0, 1.62, .82), V3(0, 1.9, .98)]); const ng = new THREE.TubeGeometry(nc, 40, 1, 14); const np = ng.attributes.position, cp = V3(); for (let a = 0; a <= 40; a++) { nc.getPointAt(a / 40, cp); const r = lerp(.17, .1, a / 40); for (let b = 0; b <= 14; b++) { const k = a * 15 + b; np.setXYZ(k, cp.x + (np.getX(k) - cp.x) * r, cp.y + (np.getY(k) - cp.y) * r, cp.z + (np.getZ(k) - cp.z) * r); } } ng.computeVertexNormals(); g.add(new THREE.Mesh(ng, pink));
    const hd = new THREE.Mesh(new THREE.SphereGeometry(.19, 20, 16), pink); hd.scale.set(.95, 1, 1.15); hd.position.set(0, 1.98, 1.04); g.add(hd);
    // bent beak: pale base, black hooked tip
    const bk1 = new THREE.Mesh(new THREE.CylinderGeometry(.075, .095, .26, 12), pale); bk1.position.set(0, 1.93, 1.28); bk1.rotation.x = 1.75; g.add(bk1); const bk2 = new THREE.Mesh(new THREE.ConeGeometry(.075, .2, 12), blk); bk2.position.set(0, 1.8, 1.38); bk2.rotation.x = 2.75; g.add(bk2);
    for (const sd of [-1, 1]) { const eW = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 10), std('#ffffff', { roughness: .2 })); eW.position.set(sd * .12, 2.03, 1.13); g.add(eW); const e = new THREE.Mesh(new THREE.SphereGeometry(.033, 10, 8), blk); e.position.set(sd * .14, 2.04, 1.17); g.add(e); const ch = new THREE.Mesh(new THREE.CircleGeometry(.045, 12), new THREE.MeshBasicMaterial({ color: '#ff3a7a', transparent: true, opacity: .45, depthWrite: false })); ch.position.set(sd * .16, 1.95, 1.17); ch.lookAt(sd * 2, 1.9, 3); g.add(ch); } }
  else if (i === 6) { const shell = new THREE.Mesh(new THREE.SphereGeometry(1.0, 28, 16, 0, TAU, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: canvasTex(256, 256, (cg, w, h) => { cg.fillStyle = '#3a8a4a'; cg.fillRect(0, 0, w, h); cg.strokeStyle = '#1f5a2a'; cg.lineWidth = 8; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { const cx = x * 48 + (y % 2) * 24, cy = y * 56; cg.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; cg.lineTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26); } cg.closePath(); cg.stroke(); } }, 2, 1), roughness: .45, clearcoat: .5 }));
    shell.scale.set(1.05, .3, 1.25); shell.position.y = .04; const rim = new THREE.Mesh(new THREE.TorusGeometry(1.03, .07, 8, 40), std('#c8b878', { roughness: .6 })); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1.22, 1); rim.position.y = .05; g.add(rim); g.add(shell); const skin = std('#8ac86a', { roughness: .6 }); const hd = new THREE.Mesh(new THREE.SphereGeometry(.26, 18, 14), skin); hd.scale.set(1.25, 1.05, 1.35); hd.position.set(0, .3, 1.42); g.add(hd); const nk = new THREE.Mesh(new THREE.CylinderGeometry(.2, .24, .4, 14), skin); nk.rotation.x = 1.25; nk.position.set(0, .16, 1.2); g.add(nk); const sm = new THREE.Mesh(new THREE.TorusGeometry(.12, .02, 6, 14, Math.PI), std('#2a3a1a')); sm.position.set(0, .26, 1.76); sm.rotation.z = Math.PI; g.add(sm); const tl = new THREE.Mesh(new THREE.ConeGeometry(.1, .32, 10), skin); tl.rotation.x = -Math.PI / 2; tl.position.set(0, .06, -1.36); g.add(tl); for (const s of [-1, 1]) { const ew = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 10), std('#ffffff', { roughness: .2 })); ew.position.set(s * .15, .44, 1.66); g.add(ew); const e = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), std('#111')); e.position.set(s * .15, .45, 1.73); g.add(e);
      for (const z of [.6, -.6]) { const fl = new THREE.Mesh(new THREE.SphereGeometry(.22, 14, 8), skin); fl.scale.set(2.0, .3, .85); fl.position.set(s * 1.12, .05, z); fl.rotation.y = s * z * .6; g.add(fl); } } }
  else if (i === 7) { const pts = [V3(0, 0, 0), V3(.62, 0, 0), V3(.78, .1, 0), V3(.92, .62, 0), V3(.95, .66, 0), V3(.88, .66, 0), V3(.74, .14, 0), V3(.6, .06, 0), V3(0, .06, 0)].map(v => new THREE.Vector2(v.x, v.y)); const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .15, clearcoat: 1, side: THREE.DoubleSide })); cup.position.y = .02; g.add(cup);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(.92, .9, .08, 36, 1, true), std('#4aa8ff', { roughness: .3, side: THREE.DoubleSide })); band.position.y = .52; g.add(band); const hnd = new THREE.Mesh(new THREE.TorusGeometry(.22, .06, 10, 20, Math.PI * 1.2), cup.material); hnd.position.set(1.0, .38, 0); hnd.rotation.z = -Math.PI * .6; g.add(hnd);
    const tea = new THREE.Mesh(new THREE.CircleGeometry(.72, 30), std('#c87a3a', { roughness: .2 })); tea.rotation.x = -Math.PI / 2; tea.position.y = .2; g.add(tea); }
  else if (i === 8) { const bc = new THREE.CatmullRomCurve3([V3(0, .72, -1.45), V3(0, .3, -.9), V3(0, .2, -.1), V3(0, .28, .75), V3(0, .62, 1.45)]); const NS = 48, NR = 18; const bg = new THREE.TubeGeometry(bc, NS, 1, NR); const bp = bg.attributes.position, cp = V3();
    for (let a = 0; a <= NS; a++) { bc.getPointAt(a / NS, cp); const tt = a / NS, r = .5 * Math.pow(Math.sin(Math.PI * (.04 + .92 * tt)), .55); for (let b = 0; b <= NR; b++) { const k = a * (NR + 1) + b; const fr = (b / NR) * 5 % 1; const rr = r * (1 - .045 * Math.pow(Math.sin(fr * Math.PI), 2)); bp.setXYZ(k, cp.x + (bp.getX(k) - cp.x) * rr * 1.25, cp.y + (bp.getY(k) - cp.y) * rr * .8, cp.z + (bp.getZ(k) - cp.z) * rr); } } bg.computeVertexNormals();
    const peel = new THREE.MeshPhysicalMaterial({ color: '#ffd93a', roughness: .35, clearcoat: .7, clearcoatRoughness: .25, map: canvasTex(64, 256, (cg, w, h) => { const gr = cg.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c8b020'); gr.addColorStop(.12, '#fff2a0'); gr.addColorStop(.5, '#ffffff'); gr.addColorStop(.88, '#fff2a0'); gr.addColorStop(1, '#c8b020'); cg.fillStyle = gr; cg.fillRect(0, 0, w, h); cg.fillStyle = 'rgba(120,80,0,.25)'; for (let k = 0; k < 14; k++) { cg.beginPath(); cg.arc(Math.random() * w, h * (.15 + Math.random() * .7), 1.5 + Math.random() * 2.5, 0, TAU); cg.fill(); } }) });
    const ban = new THREE.Mesh(bg, peel); g.add(ban);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.05, .085, .26, 10), std('#5a5020', { roughness: .7 })); const sp0 = bc.getPointAt(1), st0 = bc.getTangentAt(1); stem.position.copy(sp0).addScaledVector(st0, .1); stem.quaternion.setFromUnitVectors(UP, st0); g.add(stem);
    const tipB = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), std('#4a2e14')); tipB.position.copy(bc.getPointAt(0)).addScaledVector(bc.getTangentAt(0), -.03); g.add(tipB);
    for (const sd of [-1, 1]) { const hdl = new THREE.Mesh(new THREE.TorusGeometry(.12, .025, 8, 16, Math.PI), std('#2a2a30', { roughness: .4 })); hdl.position.set(sd * .36, .62, .55); hdl.rotation.y = Math.PI / 2; g.add(hdl);
} }
  else if (i === 10) { const wht = new THREE.MeshPhysicalMaterial({ color: '#fbf6ff', roughness: .3, clearcoat: 1 }); const ring = new THREE.Mesh(new THREE.TorusGeometry(.82, .33, 20, 40), wht); ring.rotation.x = Math.PI / 2; ring.position.y = .24; g.add(ring);
    const rb = ['#ff5a7a', '#ffa94a', '#ffe24a', '#5ad87a', '#4ab0ff', '#a07aff']; for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.TorusGeometry(.82, .335, 8, 40, TAU / 14), std(rb[k], { roughness: .35 })); st.rotation.set(Math.PI / 2, 0, -Math.PI / 2 - .9 + k * .28 - TAU / 28); st.position.y = .24; st.scale.setScalar(1.005); g.add(st); }
    const neck = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, .3, .9), V3(0, .95, 1.15), V3(0, 1.45, 1.05)]), 20, .2, 12), wht); g.add(neck); const hd = new THREE.Mesh(new THREE.SphereGeometry(.3, 18, 14), wht); hd.scale.set(.9, .85, 1.25); hd.position.set(0, 1.5, 1.15); g.add(hd);
    const sn = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 10), std('#ffc8e0', { roughness: .5 })); sn.position.set(0, 1.42, 1.46); g.add(sn); const horn = new THREE.Mesh(new THREE.ConeGeometry(.08, .48, 14), new THREE.MeshPhysicalMaterial({ color: '#ffd24a', metalness: .6, roughness: .25, emissive: C('#7a5a00') })); horn.position.set(0, 1.86, 1.24); horn.rotation.x = .45; g.add(horn);
    for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), std('#111')); e.position.set(sd * .2, 1.58, 1.34); g.add(e); const ear = new THREE.Mesh(new THREE.ConeGeometry(.07, .2, 8), wht); ear.position.set(sd * .16, 1.78, 1.04); g.add(ear); }
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), std(rb[k], { roughness: .5 })); m.position.set(0, 1.72 - k * .16, .98 - k * .05); g.add(m); } }
  else if (i === 11) { const wood = std('#8a5a2e', { roughness: .7 }), dk = std('#5a3818', { roughness: .8 });
    const hg = new THREE.BoxGeometry(1.5, .6, 2.6, 6, 3, 12); const hp = hg.attributes.position; for (let k = 0; k < hp.count; k++) { let x = hp.getX(k), y = hp.getY(k), z = hp.getZ(k); const yb = clamp((y + .3) / .6, 0, 1); let w = .55 + .45 * Math.pow(yb, .7); if (z > .3) w *= 1 - Math.pow((z - .3) / 1.0, 2) * .92; if (z < -1.0) w *= .9; x *= w; if (y < 0) y -= (1 - Math.abs(x) / .75) * .12; if (z > .3 && y > 0) y += (z - .3) * .2; hp.setXYZ(k, x, y, z); } hg.computeVertexNormals();
    const hull = new THREE.Mesh(hg, wood); hull.position.y = .18; g.add(hull); const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.52, .07, 1.6), std('#d8a83a', { metalness: .4, roughness: .4 })); stripe.position.set(0, .34, -.35); g.add(stripe);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.36, .05, 2.0), std('#c8935a', { roughness: .8 })); deck.position.set(0, .47, -.15); g.add(deck);
    for (const sd of [-1, 1]) { const can = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, .42, 10), std('#2a2a2e', { metalness: .6, roughness: .4 })); can.rotation.z = Math.PI / 2; can.position.set(sd * .74, .3, -.5); g.add(can); }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 1.9, 10), dk); mast.position.set(0, 1.35, .95); g.add(mast);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .85, 6, 4), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (cg, w, h) => { cg.fillStyle = '#f4ead2'; cg.fillRect(0, 0, w, h); cg.fillStyle = '#1a1a1a'; cg.beginPath(); cg.arc(64, 54, 24, 0, TAU); cg.fill(); cg.fillRect(50, 66, 28, 20); cg.fillStyle = '#f4ead2'; cg.beginPath(); cg.arc(55, 54, 7, 0, TAU); cg.arc(73, 54, 7, 0, TAU); cg.fill(); cg.fillRect(56, 78, 4, 8); cg.fillRect(68, 78, 4, 8); cg.strokeStyle = '#1a1a1a'; cg.lineWidth = 9; cg.lineCap = 'round'; cg.beginPath(); cg.moveTo(32, 92); cg.lineTo(96, 116); cg.moveTo(96, 92); cg.lineTo(32, 116); cg.stroke(); }), side: THREE.DoubleSide, roughness: .9 }));
    const pp = sail.geometry.attributes.position; for (let k = 0; k < pp.count; k++) pp.setZ(k, Math.cos(pp.getX(k) * 2.6) * .14); sail.geometry.computeVertexNormals(); sail.position.set(0, 1.5, 1.0); g.add(sail); const fl = new THREE.Mesh(new THREE.PlaneGeometry(.34, .22), std('#111', { side: THREE.DoubleSide })); fl.position.set(.17, 2.24, .95); g.add(fl); }
  else { const wh = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .9, sheen: 1, sheenColor: C('#cfe8ff') }); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; const c = new THREE.Mesh(new THREE.SphereGeometry(.38 + (k % 3) * .06, 18, 14), wh); c.position.set(Math.cos(a) * .62, .2 + (k % 2) * .08, Math.sin(a) * .8); g.add(c); }
    const mid = new THREE.Mesh(new THREE.SphereGeometry(.55, 20, 14), wh); mid.scale.set(1, .45, 1.2); mid.position.y = .16; g.add(mid); }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g; }
function raftModel(i) { if (i >= 4) return raftModel2(i); const g = new THREE.Group();
  if (i === 0 && RAFTM) { g.add(RAFTM.clone()); }
  else if (i === 0) { const wood = std('#9a6a3a', { roughness: .75 }), wood2 = std('#86582e', { roughness: .8 }), rope = std('#d8c08a', { roughness: .9 }); for (let k = 0; k < 5; k++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, 2.1, 12), k % 2 ? wood : wood2); lg.rotation.x = Math.PI / 2; lg.position.set((k - 2) * .3, .1, 0); g.add(lg);
    for (const z of [-.95, .95]) { const cap = new THREE.Mesh(new THREE.CircleGeometry(.15, 12), std('#d8b080')); cap.position.set((k - 2) * .3, .1, z * 1.106); if (z < 0) cap.rotation.y = Math.PI; g.add(cap); } }
    for (const z of [-.6, .6]) { const r = new THREE.Mesh(new THREE.BoxGeometry(1.55, .06, .1), rope); r.position.set(0, .24, z); g.add(r); } }
  else if (i === 1) { const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.2, .1, 40, 1, false, .25, TAU - .5), std('#3faa4a', { roughness: .55 })); pad.position.y = .07; g.add(pad); const vein = std('#2a8a3a'); for (let k = 0; k < 7; k++) { const v = new THREE.Mesh(new THREE.BoxGeometry(.03, .02, 1.1), vein); v.position.y = .13; v.rotation.y = k / 7 * TAU + .3; v.translateZ(.55); g.add(v); }
    const fl = new THREE.Group(); for (let k = 0; k < 8; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), std(k % 2 ? '#ff8ac8' : '#ffb0dc', { roughness: .4 })); p.scale.set(.6, .35, 1.3); p.position.set(Math.sin(k / 8 * TAU) * .1, .05, Math.cos(k / 8 * TAU) * .1); p.rotation.y = k / 8 * TAU; p.rotation.x = -.5; fl.add(p); } fl.position.set(.7, .12, -.6); g.add(fl); }
  else if (i === 2) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.85, .34, 20, 40), new THREE.MeshPhysicalMaterial({ color: '#ffd21a', roughness: .3, clearcoat: 1 })); ring.rotation.x = Math.PI / 2; ring.position.y = .25; g.add(ring);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 16), ring.material); hd.position.set(0, .7, 1.0); g.add(hd); const bk = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 10), std('#ff7a1a', { roughness: .4 })); bk.scale.set(1.3, .5, 1.4); bk.position.set(0, .62, 1.33); g.add(bk);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), std('#111')); e.position.set(s * .14, .8, 1.27); g.add(e); } }
  else { const rind = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, .32, 40, 1, false, -Math.PI / 2, Math.PI), std('#2a8a3a', { roughness: .5 })); rind.position.y = .14; g.add(rind); const red = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, .34, 40, 1, false, -Math.PI / 2, Math.PI), std('#ff4a5a', { roughness: .45 })); red.position.y = .15; g.add(red);
    const flat = new THREE.Mesh(new THREE.BoxGeometry(2.3, .3, .03), std('#ff5a6a')); flat.position.set(0, .14, 0); g.add(flat); g.children.forEach(m => m.position.z -= 0); for (let k = 0; k < 9; k++) { const sd = new THREE.Mesh(new THREE.SphereGeometry(.045, 6, 5), std('#1a120a')); sd.scale.set(.7, .3, 1); sd.position.set((k % 3 - 1) * .45 + (k > 5 ? .2 : 0), .33, .25 + Math.floor(k / 3) * .25); g.add(sd); } g.position.z = -.3; const w = new THREE.Group(); w.add(g); g.position.z = -.4; return w; }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g; }

/* ================= RIDER ================= */
const rider = new THREE.Group(); scene.add(rider); const tilt = new THREE.Group(); rider.add(tilt);
const shield = new THREE.Mesh(new THREE.SphereGeometry(1.35, 24, 16), new THREE.MeshBasicMaterial({ color: C('#7af0ff').multiplyScalar(1.6), transparent: true, opacity: .25, depthWrite: false })); shield.position.y = .55; shield.visible = false; rider.add(shield);
let raft = null, hero = null; const babies = []; const SEATS = [[-.42, .2, -.6], [.42, .2, -.6], [0, .2, -.88], [0, .8, -.05]];
const balloon = new THREE.Group(); { const env = new THREE.Mesh(new THREE.SphereGeometry(1.05, 28, 20), new THREE.MeshPhysicalMaterial({ map: canvasTex(256, 64, (g, w, h) => { const cs = ['#ff4a5a', '#ffd24a', '#3ac8ff', '#7aff8a', '#ff8ad8', '#ffffff']; for (let i = 0; i < 12; i++) { g.fillStyle = cs[i % 6]; g.fillRect(i * w / 12, 0, w / 12 + 1, h); } }, 1, 1), roughness: .4, clearcoat: .6 })); env.scale.set(1, 1.15, 1); env.position.y = 3.4; balloon.add(env);
  const bsk = new THREE.Mesh(new THREE.CylinderGeometry(.22, .17, .2, 12), std('#a8743a')); bsk.position.y = 2.05; balloon.add(bsk); for (const [x, z] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) { const rp2 = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 2.6, 4), std('#e8d8b0')); rp2.position.set(x * .9, 1.5, z * .9); rp2.lookAt(0, 3.2, 0); rp2.rotateX(Math.PI / 2); balloon.add(rp2); } balloon.visible = false; rider.add(balloon); }
const magIcon = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex('🧲'), depthWrite: false })); magIcon.scale.setScalar(.6); magIcon.position.set(0, 2.1, 0); magIcon.visible = false; rider.add(magIcon);
const RY = () => (RAFTS[S.raft || 0] || RAFTS[0]).y; const CK = () => (CHARS[S.char || 0] || CHARS[0]).id;
function buildRider() { if (raft) tilt.remove(raft); if (hero) tilt.remove(hero.g); raft = raftModel(S.raft || 0); tilt.add(raft); hero = critterModel(CK(), false); hero.g.position.set(0, RY(), S.raft === 7 ? 0 : (RAFTS[S.raft || 0] || {}).ring ? .05 : .25); if ((RAFTS[S.raft || 0] || {}).ring) hero.legs.forEach(l => l.visible = false); tilt.add(hero.g); while (babies.length) tilt.remove(babies.pop().g); syncBabies(); }
function syncBabies() { while (babies.length > G.babies) { const b = babies.pop(); tilt.remove(b.g); } while (babies.length < G.babies) { const b = critterModel(CK(), true); b.g.scale.setScalar(.46); const st = SEATS[babies.length]; const rg = (RAFTS[S.raft || 0] || {}).ring; b.g.position.set(st[0] * (S.raft === 7 ? .75 : 1), rg ? (babies.length === 3 ? .78 : .5) : st[1] + RY() - .18, st[2] * (S.raft === 7 ? .6 : 1) * (rg ? 1.1 : 1)); tilt.add(b.g); babies.push(b); }
  const el = $('babies'); el.innerHTML = G.babies ? `${'🐾'.repeat(G.babies)}<small>×${1 + G.babies}</small>` : ''; }


/* ================= NATURE KIT (Quaternius Stylized Nature MegaKit, CC0) ================= */
const NK = {}; let nkReady = false;
const NK_TEX = { Bark_NormalTree: 'Bark_NormalTree.jpg', Bark_DeadTree: 'Bark_DeadTree.jpg', Leaves_NormalTree: 'Leaves_NormalTree_C.png', Leaves_Pine: 'Leaf_Pine_C.png', Leaves_TwistedTree: 'Leaves_TwistedTree_C.png', Leaves: 'Leaves.png', Flowers: 'Flowers.png', Grass: 'Grass.png', Rocks: 'Rocks_Diffuse.jpg', RocksDesert: 'Rocks_Desert_Diffuse.jpg', Mushrooms: 'Mushrooms.jpg', PathRocks: 'PathRocks_Diffuse.jpg' };
const nkMats = {}; function nkMat(name, vc) { const k = name + (vc ? '+' : ''); if (nkMats[k]) return nkMats[k]; const t = new THREE.TextureLoader().load('capy/m/' + NK_TEX[name]); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  const cut = /Leaves|Flowers|Grass/.test(name); return nkMats[k] = new THREE.MeshStandardMaterial({ map: t, vertexColors: !!vc, roughness: .85, alphaTest: cut ? .4 : 0, side: cut ? THREE.DoubleSide : THREE.FrontSide }); }
function h2f(h) { const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e === 0 ? s * Math.pow(2, -14) * f / 1024 : e === 31 ? 0 : s * Math.pow(2, e - 15) * (1 + f / 1024); }
async function loadNK() { if (LOWQ) return; try { const { H, B } = await import('./m/nk.js'); const bin = Uint8Array.from(atob(B), c => c.charCodeAt(0)).buffer;
  for (const name in H) { const { mn, sc, pr } = H[name]; const parts = []; let nV = 0, nI = 0; for (const q of pr) { nV += q.n; nI += q.i; }
    const P = new Float32Array(nV * 3), N = new Int8Array(nV * 3), U = new Float32Array(nV * 2), Cc = new Uint8Array(nV * 3).fill(255), I = new Uint16Array(nI); const g = new THREE.BufferGeometry(); let v0 = 0, i0 = 0; const mats = [];
    pr.forEach((q, mi) => { const pq = new Uint16Array(bin, q.p, q.n * 3); for (let i = 0; i < q.n * 3; i++) P[v0 * 3 + i] = mn[i % 3] + pq[i] * sc[i % 3]; N.set(new Int8Array(bin, q.nr, q.n * 3), v0 * 3); const uh = new Uint16Array(bin, q.uv, q.n * 2); for (let i = 0; i < q.n * 2; i++) U[v0 * 2 + i] = h2f(uh[i]);
      if (q.c != null) Cc.set(new Uint8Array(bin, q.c, q.n * 3), v0 * 3); const ix = new Uint16Array(bin, q.ix, q.i); for (let i = 0; i < q.i; i++) I[i0 + i] = ix[i] + v0; if (v0 + q.n > 65535) console.warn('nk big', name);
      g.addGroup(i0, q.i, mi); mats.push(q.m); v0 += q.n; i0 += q.i; });
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
    NK[name] = { g, mats, h: sc[1] * 65535 }; }
  for (const n in NK_TEX) nkMat(n, true); nkReady = true; } catch (e) { console.warn('nk', e); } }
loadNK();
function nkMesh(name, list, desert) { const m = NK[name]; if (!m) return null; const mats = m.mats.map(n => nkMat(desert && n === 'Rocks' ? 'RocksDesert' : n, true)); const im = new THREE.InstancedMesh(m.g, mats, list.length); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  list.forEach(([p, ry, sc], i) => { M.compose(p, Q.setFromEuler(E.set(0, ry, 0)), V3(sc, sc, sc)); im.setMatrixAt(i, M); }); im.receiveShadow = true; return im; }
// what grows where: [model, weight, scale min, scale max, near rim?]
const NK_SET = {
  jungle: { far: [['CommonTree_3', 2, .8, 1.2], ['CommonTree_5', 3, .8, 1.2], ['Pine_5', 2, .7, 1], ['Rock_Medium_1', 1, .7, 1.3], ['Bush_Common_Flowers', 2, 1, 1.5], ['Plant_1_Big', 1, 1, 1.4]],
    rim: [['Flower_3_Group', 3, .6, .9], ['Flower_4_Group', 2, .5, .8], ['Fern_1', 3, .6, 1], ['Grass_Common_Tall', 4, .6, 1], ['Clover_2', 2, .7, 1], ['Plant_7_Big', 2, .8, 1.2], ['Mushroom_Common', 1, .7, 1.1], ['Pebble_Round_2', 2, 1, 2], ['Rock_Medium_2', 1, .35, .55]] },
  desert: { far: [['Rock_Medium_1', 3, 1.2, 2.4], ['Rock_Medium_3', 3, 1.2, 2.2], ['Bush_Common', 2, .9, 1.3], ['DeadTree_5', .5, .35, .5]],
    rim: [['Grass_Wispy_Tall', 4, .5, .9], ['Bush_Common', 2, .4, .6], ['Rock_Medium_2', 2, .3, .5], ['Pebble_Round_2', 3, 1, 2.2]] },
  swamp: { far: [['DeadTree_5', 1, .4, .6], ['Pine_5', 3, .8, 1.1], ['Mushroom_Common', 2, 2.2, 3.2], ['Rock_Medium_2', 1, .8, 1.2]],
    rim: [['Fern_1', 4, .6, 1], ['Mushroom_Common', 3, .8, 1.4], ['Grass_Wispy_Tall', 3, .6, 1], ['Clover_2', 2, .7, 1], ['Mushroom_Laetiporus', .5, .9, 1.3]] } };
function nkPick(arr, r) { let tot = 0; for (const a of arr) tot += a[1]; let x = r() * tot; for (const a of arr) if ((x -= a[1]) <= 0) return a; return arr[0]; }

/* ================= CHUNKS ================= */
const CH = 20, RINGS = 16, NA = 26; const chunks = new Map(); const objs = [];
const F0 = frame(0), F1 = frame(0);
const skipSeg = (s0, i) => inGap(s0 + (i + .5) * CH / RINGS);
function noise1(x) { return Math.sin(x * 1.7) * .5 + Math.sin(x * .63 + 1.3) * .35 + Math.sin(x * 3.1 + .7) * .15; }
function buildChunk(ci) { const s0 = ci * CH, wi = worldAt(s0 + CH / 2), W = WORLDS[wi], grp = new THREE.Group(); const r = rng(ci * 7919 + 17);
  const lip = [[0, 0], [.22, .26], [.85, .3], [1.05, .05], [1.7, -.7]], far = [4, 9, 16, 26, 40, 60], farY = W.cave ? [0, 0, 0, 0, 0, 0] : W.id === 'desert' ? [-.4, .5, 2.5, 7, 14, 24] : [-.6, 0, 1.6, 4.5, 9, 16];
  const fk = forkAt(s0) !== null || forkAt(s0 + CH) !== null;
  for (const fb of fk ? [-1, 1] : [0]) { BR = fb;
  // channel
  { const pos = [], nor = [], uv = [], idx = [], col = []; for (let i = 0; i <= RINGS; i++) { const s = s0 + i * CH / RINGS; frame(s, F0); const lim = fb ? Math.asin(Math.min(1, forkOff(s) / R)) : 9; for (let j = 0; j <= NA; j++) { let a = -thAt(s) + 2 * thAt(s) * j / NA; if (a * fb < 0 && Math.abs(a) > lim) a = Math.sign(a) * lim; const p = surf(F0, a), n = nrm(F0, a); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(j / NA * 2.4, s / 6.5); const u = Math.abs(a) / thAt(s), wet = 1 - sstep(.66, .76, u), line = sstep(.68, .74, u) * (1 - sstep(.74, .84, u)), moss = sstep(.86, 1, u) * (W.chan === 'stone' ? 1 : W.chan === 'wood' ? .7 : 0); const k = W.chan === 'ice' ? 1 - wet * .1 : 1 - wet * .18 - line * .1; col.push(k * (1 - moss * .45), k * (1 - moss * .12), k * (1 - moss * .55)); } }
    for (let i = 0; i < RINGS; i++) { if (skipSeg(s0, i)) continue; for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, CHAN_MAT[W.chan]); m.receiveShadow = true; grp.add(m); }
  // water film
  { const NW = 14, pos = [], nor = [], uv = [], idx = []; for (let i = 0; i <= RINGS; i++) { const s = s0 + i * CH / RINGS; frame(s, F0); const limW = fb ? Math.asin(Math.min(1, forkOff(s) / R)) : 9; for (let j = 0; j <= NW; j++) { const u = -1 + 2 * j / NW; let a = u * WA; if (a * fb < 0 && Math.abs(a) > limW) a = Math.sign(a) * limW; const p = surf(F0, a, .06), n = nrm(F0, a); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(u, s); } }
    for (let i = 0; i < RINGS; i++) { if (skipSeg(s0, i)) continue; for (let j = 0; j < NW; j++) { const a = i * (NW + 1) + j, b = a + NW + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, waterMat); m.renderOrder = 2; grp.add(m); }
  // rims + ground (both sides)
  for (const side of [-1, 1]) { const inner = fb !== 0 && side === -fb; const rimPos = [], rimIdx = [], gPos = [], gCol = [], gIdx = []; const NL = lip.length, NF = far.length;
    for (let i = 0; i <= RINGS; i++) { const s = s0 + i * CH / RINGS; frame(s, F0); const fo = forkOff(s), kL = inner ? sstep(2.6, 4.8, fo) : 1; const lp = surf(F0, side * (inner ? Math.min(thAt(s), Math.asin(Math.min(1, fo / R))) : thAt(s))); for (const [dx, dy] of lip) { const p = lp.clone().addScaledVector(F0.sd, side * dx * kL).addScaledVector(F0.up, dy * kL); rimPos.push(p.x, p.y, p.z); }
      const base = inner ? lp.clone().addScaledVector(F0.sd, side * 1.2 * kL).addScaledVector(F0.up, .1 + .2 * kL) : lp.clone().addScaledVector(F0.sd, side * 1.7).addScaledVector(F0.up, -.7); gPos.push(base.x, base.y, base.z); const gc = inner ? C(W.id === 'desert' ? '#9a5a32' : W.id === 'swamp' ? '#3a2a1a' : '#6a4a2a') : C(W.ground[0]); gCol.push(gc.r, gc.g, gc.b);
      cen(s, _a); const flatSd = V3().crossVectors(tan(s, _b), UP).normalize();
      for (let k = 0; k < NF; k++) { const d = far[k]; const nn = noise1(s * .09 + k * 3.7 + side * 11) ; const p = base.clone().addScaledVector(flatSd, side * d); p.y = base.y + farY[k] + nn * (k > 1 ? 1.6 + k * .5 : .3); if (inner) { const cc = cen0(s, V3()), t = (k + 1) / NF; p.copy(base).lerp(_t0.set(cc.x, base.y, cc.z), Math.min(1, t * 1.15)); p.y = base.y + Math.sin(Math.min(1, t * 1.15) * Math.PI * .5) * 1.2 * sstep(2.6, 6, fo) + nn * .2 * sstep(2.6, 5, fo); if (fo < 3) { p.copy(base); p.y -= 1.6 * (1 - sstep(2.6, 3, fo)); } } gPos.push(p.x, p.y, p.z);
        const c = C(W.ground[(k + (nn > .2 ? 1 : 0)) % 3]).multiplyScalar(.85 + nn * .12); if (inner) c.lerp(C(W.id === 'desert' ? '#9a5a32' : W.id === 'swamp' ? '#3a2a1a' : '#6a4a2a'), k < 1 ? .85 : k < 2 ? .45 : .1); gCol.push(c.r, c.g, c.b); } }
    for (let i = 0; i < RINGS; i++) { if (!skipSeg(s0, i)) for (let j = 0; j < NL - 1; j++) { const a = i * NL + j, b = a + NL; side < 0 ? rimIdx.push(a, b, a + 1, a + 1, b, b + 1) : rimIdx.push(a, a + 1, b, a + 1, b + 1, b); }
      const NG = NF + 1; for (let j = 0; j < NG - 1; j++) { const a = i * NG + j, b = a + NG; side < 0 ? gIdx.push(a, b, a + 1, a + 1, b, b + 1) : gIdx.push(a, a + 1, b, a + 1, b + 1, b); } }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rimPos, 3)); rg.setIndex(rimIdx); rg.computeVertexNormals(); const rm = new THREE.Mesh(rg, RIM_MAT[W.chan]); rm.receiveShadow = true; rm.castShadow = false; grp.add(rm);
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(gCol, 3)); gg.setIndex(gIdx); gg.computeVertexNormals(); const gm = new THREE.Mesh(gg, groundMat); gm.receiveShadow = true; grp.add(gm); }
  }
  BR = G.state === 'run' ? G.brv : 1;
  // waterfall drop: falling water sheet down the gap + rocky cliff sides
  { const d = dropAt(s0 + CH / 2) ?? dropAt(s0) ?? dropAt(s0 + CH); if (d !== null && d + DGL > s0 && d < s0 + CH && !grp.userData.fall) { const NS = 18, NWF = 10, pos = [], uv = [], idx = [];
    for (let i = 0; i <= NS; i++) { const s = d + DGL * i / NS; frame(s, F0); for (let j = 0; j <= NWF; j++) { const u = -1 + 2 * j / NWF; const p = F0.p.clone().addScaledVector(F0.sd, u * 2.6).addScaledVector(F0.up, .3 - Math.abs(u) * .2); pos.push(p.x, p.y, p.z); uv.push((u + 1) / 2, 1 - i / NS); } }
    for (let i = 0; i < NS; i++) for (let j = 0; j < NWF; j++) { const a = i * (NWF + 1) + j, b = a + NWF + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const wf = new THREE.Mesh(g, WF_MAT2); wf.renderOrder = 3; grp.add(wf);
    for (const side of [-1, 1]) for (let k = 0; k < 4; k++) { const ss = d + k * DGL / 3; frame(ss, F1); const nkR = nkReady && NK['Rock_Medium_' + (1 + k % 3)]; const rk = nkR ? new THREE.Mesh(nkR.g, nkR.mats.map(n => nkMat(W.id === 'desert' ? 'RocksDesert' : n, true))) : new THREE.Mesh(DECO.rock[k % 2], VCM); if (nkR) rk.scale.set(1.5, 1.9, 1.5); else rk.scale.set(1.9, 2.4, 1.9); rk.position.copy(F1.p).addScaledVector(F1.sd, side * (R + 4.2)).addScaledVector(F1.up, -.2); rk.rotation.y = k * 1.3; rk.castShadow = true; grp.add(rk); }
    grp.userData.fall = d; } }
  // cave shell
  if (W.cave) { const NC = 18, pos = [], idx = []; for (let i = 0; i <= RINGS; i++) { const s = s0 + i * CH / RINGS; frame(s, F0); for (let j = 0; j <= NC; j++) { const a = -2.2 + 4.4 * j / NC; const rr = 9 + Math.sin(j * 1.7 + s * .3) * .8 + Math.sin(s * .11 + j) * .6; const p = F0.p.clone().addScaledVector(F0.sd, Math.sin(a) * rr).addScaledVector(F0.up, 2 - Math.cos(a) * rr * .85 + rr * .5); pos.push(p.x, p.y, p.z); } }
    for (let i = 0; i < RINGS; i++) for (let j = 0; j < NC; j++) { const a = i * (NC + 1) + j, b = a + NC + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, CAVE_MAT)); }
  // decorations
  const inst = {}; const put = (kind, k, p, rotY, sc) => { const key = kind + k; (inst[key] = inst[key] || { kind, k, list: [] }).list.push([p.clone(), rotY, sc]); };
  const gY = (s, side, d) => { const lp = surf(frame(s, F0), side * thAt(s)); const by = lp.y - .7, dd = d - 1.7; if (dd <= 0) return by; const xs = [0, ...far], ys = [0, ...far.map((f, k) => farY[k] + noise1(s * .09 + k * 3.7 + side * 11) * (k > 1 ? 1.6 + k * .5 : .3))]; for (let k = 1; k < xs.length; k++) if (dd <= xs[k]) return by + lerp(ys[k - 1], ys[k], (dd - xs[k - 1]) / (xs[k] - xs[k - 1])); return by + ys[ys.length - 1]; };
  const KS = nkReady && NK_SET[W.id]; if (KS) { const L = {}; const add = (e, p, rot) => { const sc = e[2] + r() * (e[3] - e[2]); (L[e[0]] = L[e[0]] || []).push([p, rot, sc]); };
    for (let n = 0; n < 5; n++) { const s = s0 + r() * CH, side = r() < .5 ? -1 : 1; BR = fk ? side : 0; frame(s, F1); const flatSd = V3().crossVectors(F1.t, UP).normalize(); const d = 5 + Math.pow(r(), 1.4) * 24; const p = surf(F1, side * thAt(s)).addScaledVector(flatSd, side * d); p.y = gY(s, side, d) - .15; add(nkPick(KS.far, r), p, r() * TAU); }
    for (let n = 0; n < 10; n++) { const s = s0 + r() * CH, side = r() < .5 ? -1 : 1; BR = fk ? side : 0; frame(s, F1); const flatSd = V3().crossVectors(F1.t, UP).normalize(); const d = 1.9 + r() * 3.6; const p = surf(F1, side * thAt(s)).addScaledVector(flatSd, side * d); p.y = gY(s, side, d) - .05; add(nkPick(KS.rim, r), p, r() * TAU); }
    if (fk) { const f0 = forkAt(s0) ?? forkAt(s0 + CH); const tipS = f0 + 11.5; if (tipS >= s0 && tipS < s0 + CH) { const y = islandY(tipS); BR = G.state === 'run' ? G.brv : 1; const c = cen0(tipS, V3()); c.y = y + .25; add(['Rock_Medium_3', 0, .55, .55], c, .4); const t2 = cen0(tipS + 3, V3()); t2.y = y + .55; add(['Rock_Medium_1', 0, .5, .5], t2, 2.1); const t3 = cen0(tipS + 6, V3()); t3.y = y + .75; add(['Bush_Common_Flowers', 0, .8, .8], t3, 1); add(['Fern_1', 0, .8, .8], cen0(tipS + 4.5, V3()).setY(y + .7), 0); }
      for (let n = 0; n < 7; n++) { const s = s0 + r() * CH, fo = forkOff(s); if (fo < 5) continue; const y = islandY(s); BR = G.state === 'run' ? G.brv : 1; const c = cen0(s, V3()), sd = V3().crossVectors(tan(s, _b), UP).normalize(); c.addScaledVector(sd, (r() - .5) * Math.max(0, fo - 5)); c.y = y + 1.2 * sstep(2.2, 6, fo) - .05; const tr = W.id === 'desert' ? (r() < .6 ? 'Bush_Common' : 'DeadTree_5') : W.id === 'swamp' ? (r() < .5 ? 'Pine_5' : 'DeadTree_5') : (r() < .6 ? 'CommonTree_5' : 'Pine_5'); add([tr, 0, tr === 'DeadTree_5' ? .22 : tr === 'Bush_Common' ? 1 : .5, tr === 'DeadTree_5' ? .3 : tr === 'Bush_Common' ? 1.4 : .7], c, r() * TAU); } }
    if (fk) for (let n = 0; n < 20; n++) { const s = s0 + r() * CH, fo = forkOff(s); if (fo < 4) continue; const y = islandY(s); BR = G.state === 'run' ? G.brv : 1; const c = cen0(s, V3()), sd = V3().crossVectors(tan(s, _b), UP).normalize(); const u = (r() - .5) * (fo - 3) * 1.5; const p = c.addScaledVector(sd, u); p.y = y + 1.1 * sstep(2.2, 6, fo) * Math.cos(u / Math.max(1, fo - 3) * 1.2) - .05; add(nkPick(KS.rim, r), p, r() * TAU); }
    BR = G.state === 'run' ? G.brv : 1;
    for (const k in L) { const im = nkMesh(k, L[k], W.id === 'desert'); if (!im) continue; im.castShadow = false; grp.add(im); } }
  const ND = KS ? (W.id === 'jungle' ? 4 : W.id === 'desert' ? 5 : 5) : W.cave ? 7 : 9; for (let n = 0; n < ND; n++) { const s = s0 + r() * CH, side = r() < .5 ? -1 : 1; BR = fk ? side : 0; frame(s, F1); const flatSd = V3().crossVectors(F1.t, UP).normalize(); const d = (W.cave ? 4.2 : 3.6) + Math.pow(r(), 1.6) * (W.cave ? 3 : 22);
    const p = surf(F1, side * thAt(s)).addScaledVector(flatSd, side * d); p.y -= W.cave ? .3 : .55; const rot = r() * TAU, sc = .8 + r() * .7;
    if (W.id === 'jungle') put(KS ? 'palm' : d < 7 && r() < .5 ? 'bush' : r() < .25 ? 'rock' : 'palm', (r() * 3) | 0, p, rot, sc);
    else if (W.id === 'ice') put(r() < .6 ? 'crystal' : 'iceRock', (r() * 3) | 0, p, rot, sc);
    else if (W.id === 'desert') put(d > 12 && r() < .55 ? 'mesa' : r() < .55 || KS ? 'cactus' : 'sandRock', (r() * 3) | 0, p, rot, d > 12 ? sc * 1.3 : sc);
    else put(r() < .45 ? 'tree' : r() < .5 ? 'reed' : 'lantern', 0, p, rot, sc); }
  BR = G.state === 'run' ? G.brv : 1;
  if (W.cave) for (let n = 0; n < 4; n++) { const s = s0 + r() * CH, a = (r() - .5) * 3.6; frame(s, F1); const p = F1.p.clone().addScaledVector(F1.sd, Math.sin(a) * 8.6).addScaledVector(F1.up, 2 - Math.cos(a) * 7.3 + 4.3); put('crystal', (r() * 3) | 0, p, r() * TAU, .6 + r() * .5); }
  for (const key in inst) { const { kind, k, list } = inst[key]; const geos = DECO[kind]; const geo = geos[k % geos.length]; const mat = kind === 'crystal' ? CRYSTAL_MAT : VCM; const im = new THREE.InstancedMesh(geo, mat, list.length); const M = new THREE.Matrix4();
    list.forEach(([p, ry, sc], i) => { M.compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(kind === 'crystal' && W.cave && p.y > 0 ? 0 : 0, ry, 0)), V3(sc, sc, sc)); im.setMatrixAt(i, M); }); im.castShadow = false; im.receiveShadow = true; grp.add(im);
    if (kind === 'lantern') list.forEach(([p, ry, sc]) => { const b = lanternBulb.clone(); b.position.copy(p).add(V3(Math.cos(-ry) * .35 * sc, 3.1 * sc - .35, Math.sin(-ry) * .35 * sc)); b.scale.setScalar(sc); grp.add(b); }); }
  // waterfalls (jungle) on far slopes
  if (W.id === 'jungle' && ci % 3 === 1 && !fk) { const s = s0 + CH * .5, side = ci % 2 ? 1 : -1; frame(s, F1); const flatSd = V3().crossVectors(F1.t, UP).normalize(); const p = surf(F1, side * thAt(s)).addScaledVector(flatSd, side * 24); const wf = new THREE.Mesh(new THREE.PlaneGeometry(6, 16), WF_MAT); wf.position.copy(p).add(V3(0, 6, 0)); wf.lookAt(F1.p.x, wf.position.y, F1.p.z); grp.add(wf);
    const cliff = new THREE.Mesh(DECO.rock[0], VCM); cliff.scale.set(6, 9, 4); cliff.position.copy(p).addScaledVector(flatSd, side * 3).add(V3(0, 4, 0)); grp.add(cliff); }
  scene.add(grp); const ch = { ci, grp, objs: [] }; chunks.set(ci, ch);
  if (G.state !== 'title' && s0 > 50) spawnObjects(ch, r, W);
  if (G.state !== 'title' && !W.cave && !fk) { const d = dropAt(s0 + CH / 2); if (d !== null && d - 9 >= s0 && d - 9 < s0 + CH) { addSpec(ch, d - 8, -1, r); addSpec(ch, d - 5, 1, r); } else if (s0 > 200 && r() < .14) addSpec(ch, s0 + 4 + r() * 12, r() < .5 ? -1 : 1, r); }
  return ch; }
const CAVE_MAT = std('#2a4a7a', { roughness: .6, side: THREE.DoubleSide, emissive: C('#0a1a3a'), emissiveIntensity: .6, flatShading: true });
/* ================= SPECTATORS (our Mixamo friends) ================= */
const MIXSRC = {}, SPECS = []; const SPEC_FILES = ['kai', 'luna', 'rio', 'zori'];
function loadSpecs() { if (S.q === 'low') return; SPEC_FILES.forEach(f => loadMix('lib/chars/' + f + '.glb').then(src => { if (src) MIXSRC[f] = src; })); }
function addSpec(ch, s, side, r) { const keys = Object.keys(MIXSRC); if (!keys.length) return; try { const Mx = new MixRig(MIXSRC[keys[(r() * keys.length) | 0]], 1.62); frame(s, F1); const lp = surf(F1, side * thAt(s)); const p = lp.clone().addScaledVector(F1.sd, side * .6).addScaledVector(F1.up, .3);
    Mx.holder.position.copy(p); const look = F1.p.clone().addScaledVector(F1.up, 1.2); look.y = p.y; Mx.holder.lookAt(look); Mx.k = .25; scene.add(Mx.holder); const sp = { Mx, s, ph: r() * 6, k: 0, clip: ['cheer', 'dance1', 'wave', 'dance2', 'cheer', 'dance3'][(r() * 6) | 0] }; Mx.pre = m => { if (!sp.shock) clipLayer(m, sp.clip, clipU(sp.clip, sp.t + sp.ph), 1); }; SPECS.push(sp); (ch.specs = ch.specs || []).push(sp); } catch (e) { } }
const _sl = V3();
function poseSpecs(t) { for (const sp of SPECS) { const d = sp.s - G.s; if (d < -25 || d > 70) continue; const M = sp.Mx, P = M.restP, shock = G.state === 'run' && d < 16 && d > -6; sp.shock = shock; sp.t = t;
  if (shock) { const hd = P.Head; for (const [sd, sg2] of [['Left', 1], ['Right', -1]]) { M.limbIK(sd + 'Arm', sd + 'ForeArm', sd + 'Hand', P[sd + 'Arm'], V3(hd.x + sg2 * .12, hd.y + .04, hd.z + .03), V3(sg2, .3, -.5).normalize()); } M.aim('Spine', 'Spine1', V3(0, 1, -.22).normalize()); }
  else { const w = Math.sin(t * 7 + sp.ph); for (const [sd, sg2] of [['Left', 1], ['Right', -1]]) { M.aim(sd + 'Arm', sd + 'ForeArm', V3(sg2 * .5, .85, .1).normalize()); M.aim(sd + 'ForeArm', sd + 'Hand', V3(sg2 * (.15 + w * sg2 * .3), 1, .15).normalize()); } M.aim('Spine', 'Spine1', V3(Math.sin(t * 3 + sp.ph) * .08, 1, .05).normalize()); }
  M.holder.updateMatrixWorld(true); _sl.copy(rp); M.holder.worldToLocal(_sl); const ld = _sl.sub(P.Head).normalize(); ld.y = clamp(ld.y, -.5, .35); if (ld.z < .1) ld.z = .1; M.aim('Neck', 'Head', ld.normalize()); M.apply(); } }
function dropChunk(ch) { (ch.specs || []).forEach(sp => { scene.remove(sp.Mx.holder); const i = SPECS.indexOf(sp); if (i >= 0) SPECS.splice(i, 1); }); scene.remove(ch.grp); ch.grp.traverse(m => { if (m.isMesh && m.geometry && !Object.values(DECO).some(a => a.includes(m.geometry)) && m.geometry !== lanternBulb.geometry && !SHARED_GEOS.has(m.geometry)) m.geometry.dispose(); }); for (const o of ch.objs) { const i = objs.indexOf(o); if (i >= 0) objs.splice(i, 1); } chunks.delete(ch.ci); }

/* ================= OBJECTS (obstacles / pickups) ================= */
const SHARED_GEOS = new Set();
const sg = g => (SHARED_GEOS.add(g), g);
const G_ORANGE = sg(new THREE.SphereGeometry(.2, 18, 14)), M_ORANGE = new THREE.MeshPhysicalMaterial({ color: '#ffa01a', roughness: .35, clearcoat: .7, emissive: C('#ff6a00'), emissiveIntensity: .25 });
const G_LEAF = sg(new THREE.SphereGeometry(.08, 8, 6)), M_LEAF = std('#3aa03a');
// orange + leaf baked into one mesh (one draw call per orange instead of two)
const G_ORANGE1 = sg((() => { const tint = (g, h) => { g = g.toNonIndexed(); const c = C(h), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const lf = G_LEAF.clone().scale(1.4, .3, .7).translate(.05, .2, 0); return mergeGeometries([tint(G_ORANGE, '#ffa01a'), tint(lf, '#3aa03a')]); })());
const M_ORANGE1 = new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: .35, clearcoat: .7, emissive: C('#ff6a00'), emissiveIntensity: .1 });
const G_LOG = sg(new THREE.CylinderGeometry(.32, .32, 3.4, 14)), M_LOG = std('#7a5230', { roughness: .85 }), G_LOGEND = sg(new THREE.CircleGeometry(.32, 14)), M_LOGEND = std('#d8b080');
const PADT = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); for (let k = 0; k < 3; k++) { const y = 30 + k * 80; x.lineWidth = 22; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,240,90,1)'; x.beginPath(); x.moveTo(18, y + 48); x.lineTo(64, y); x.lineTo(110, y + 48); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; return t; })();
const G_PAD = new THREE.PlaneGeometry(1.1, 2.4).rotateX(-Math.PI / 2), M_PAD = new THREE.MeshBasicMaterial({ map: PADT, color: C('#ffffff').multiplyScalar(1.5), transparent: true, alphaTest: .05, depthWrite: false, fog: false, side: THREE.DoubleSide });
const G_ROCK = sg(DECO.rock[0]), G_RING = sg(new THREE.TorusGeometry(1.05, .12, 12, 40)), M_RING = new THREE.MeshBasicMaterial({ color: C('#5af0ff').multiplyScalar(2.2) });
const G_RAMP = sg(new THREE.BoxGeometry(2.4, .5, 2.6)), M_RAMP = std('#b07a40', { roughness: .7 });
const G_ICE = sg(crystalGeo(41)), G_BARREL = sg(new THREE.CylinderGeometry(.42, .42, 1.0, 16)), M_BARREL = std('#6a4a2a', { roughness: .7 }), G_HOOP = sg(new THREE.TorusGeometry(.43, .04, 6, 20)), M_HOOP = std('#2a2a2a', { metalness: .6, roughness: .4 });
const G_BUBBLE = sg(new THREE.SphereGeometry(.62, 24, 18)), M_BUBBLE = new THREE.MeshPhysicalMaterial({ color: '#bff4ff', roughness: .05, transmission: 0, transparent: true, opacity: .32, clearcoat: 1, emissive: C('#3ad8ff'), emissiveIntensity: .45, depthWrite: false });
const G_BRAKE = sg(new THREE.TorusGeometry(2.6, .55, 16, 40)); const M_BRAKE = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: canvasTex(256, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ff4a5a' : '#ffffff'; g.fillRect(i * w / 8, 0, w / 8, h); } }, 1, 1), roughness: .35, clearcoat: 1 });
function splitTex(risky) { const k = 'split' + risky; const ETX = emojiTex.c || (emojiTex.c = {}); if (ETX[k]) return ETX[k]; const c = document.createElement('canvas'); c.width = 384; c.height = 128; const x = c.getContext('2d');
  const rr = (X, col) => { x.fillStyle = col; x.beginPath(); x.roundRect(X, 8, 180, 112, 26); x.fill(); }; const L = risky < 0; rr(4, L ? '#ff4a6a' : '#2ac86a'); rr(200, L ? '#2ac86a' : '#ff4a6a'); x.font = '900 46px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  x.fillText(L ? '🍊🍊🍊' : '✅', 94, 50); x.font = '900 30px system-ui'; x.fillText(L ? T('מסוכן', 'Risky') : T('בטוח', 'Safe'), 94, 96); x.font = '900 46px system-ui'; x.fillText(L ? '✅' : '🍊🍊🍊', 290, 50); x.font = '900 30px system-ui'; x.fillText(L ? T('בטוח', 'Safe') : T('מסוכן', 'Risky'), 290, 96);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return ETX[k] = t; }
function forkSignTex(risky) { const k = 'fork' + risky; const ETX = emojiTex.c || (emojiTex.c = {}); if (ETX[k]) return ETX[k]; const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = risky ? '#ff8a1a' : '#2aa86a'; x.strokeStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.roundRect(6, 6, 244, 148, 30); x.fill(); x.stroke(); x.font = '78px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(risky ? '🎁' : '🍊', 128, 66); x.font = '900 30px system-ui'; x.fillStyle = '#fff'; x.fillText(risky ? T('אוצר!', 'Treasure!') : T('רגיל', 'Normal'), 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return ETX[k] = t; }
function chestModel() { const g = new THREE.Group(); const gold = new THREE.MeshPhysicalMaterial({ color: '#ffc21a', metalness: .7, roughness: .3, emissive: C('#6a4000'), emissiveIntensity: .4 }), wood = std('#8a4a1a', { roughness: .7 });
  const box = new THREE.Mesh(sg(new THREE.BoxGeometry(1.1, .6, .75)), wood); box.position.y = .35; g.add(box); const lid = new THREE.Mesh(sg(new THREE.CylinderGeometry(.375, .375, 1.1, 16, 1, false, 0, Math.PI)), wood); lid.rotation.z = Math.PI / 2; lid.position.y = .65; g.add(lid);
  for (const x of [-.4, 0, .4]) { const b = new THREE.Mesh(sg(new THREE.BoxGeometry(.1, .64, .78)), gold); b.position.set(x, .35, 0); g.add(b); } const lk = new THREE.Mesh(sg(new THREE.BoxGeometry(.18, .22, .08)), gold); lk.position.set(0, .55, .4); g.add(lk);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex('✨'), depthWrite: false, transparent: true })); halo.scale.setScalar(1.6); halo.position.y = 1.4; g.add(halo); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g; }
function emojiTex(e) { const ETX = emojiTex.c || (emojiTex.c = {}); if (ETX[e]) return ETX[e]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.font = '92px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return ETX[e] = t; }
const PW = { balloon: { e: '🎈', n: T('כדור פורח', 'Hot-air balloon'), d: 5 }, magnet: { e: '🧲', n: T('מגנט תפוזים', 'Orange magnet'), d: 9 }, shield: { e: '🫧', n: T('בועת מגן', 'Bubble shield'), d: 0 }, rocket: { e: '🚀', n: T('רקטה!', 'Rocket!'), d: 3 }, giant: { e: '🦸', n: T('קפיברה ענקית!', 'Giant capy!'), d: 5 }, rainbow: { e: '🌈', n: T('נהר קשת! ×2', 'Rainbow river! ×2'), d: 3 } };
const PW_W = [['balloon', 3], ['magnet', 2], ['shield', 2], ['rocket', 2], ['giant', 2], ['rainbow', 1]];
function power(k) { A.tone(660, .15, 'triangle', .08); A.tone(990, .2, 'triangle', .07, .1); A.tone(1320, .25, 'triangle', .06, .2); buzz([10, 20, 10]); pop(PW[k].e + ' ' + PW[k].n, 'gold');
  if (k === 'balloon') { G.fly = PW.balloon.d; G.trick = 0; G.flip = 0; } else if (k === 'magnet') G.mag = PW.magnet.d; else if (k === 'rocket') { G.rocket = PW.rocket.d; G.boost = Math.max(G.boost, PW.rocket.d); setExpr('laugh', 3); A.noise(1.2, 'bandpass', 600, .6, .2, 0, 2400); G.shake = .35; } else if (k === 'giant') { G.giant = PW.giant.d; setExpr('happy', 2); A.tone(160, .5, 'sawtooth', .06, 0, 90); } else if (k === 'rainbow') startFever(); else G.shield = true; }
function pwHud() { const el = $('pw'); const parts = []; if (G.fly > 0) parts.push('🎈 ' + Math.ceil(G.fly)); if (G.mag > 0) parts.push('🧲 ' + Math.ceil(G.mag)); if (G.shield) parts.push('🫧'); if (G.rocket > 0) parts.push('🚀 ' + Math.ceil(G.rocket)); if (G.giant > 0) parts.push('🦸 ' + Math.ceil(G.giant)); if (G.fev > 0) parts.push('🌈 ' + Math.ceil(G.fev)); const h = parts.join(' · '); if (el.textContent !== h) el.textContent = h; el.hidden = !h; }
function placeOn(obj, s, a, lift, F) { F = frame(s, F); surf(F, a, lift + .06, obj.position); const n = nrm(F, a); const x = V3().crossVectors(n, F.t).normalize(); const m = new THREE.Matrix4().makeBasis(x, n, F.t); obj.quaternion.setFromRotationMatrix(m); return F; }
function mkObstacle(type, W) { const g = new THREE.Group();
  if (type === 'log') { const l = new THREE.Mesh(G_LOG, M_LOG); l.rotation.z = Math.PI / 2; l.position.y = .3; g.add(l); for (const s of [-1, 1]) { const e = new THREE.Mesh(G_LOGEND, M_LOGEND); e.position.set(s * 1.7, .3, 0); e.rotation.y = s * Math.PI / 2; g.add(e); }
    if (W.id === 'ice') l.material = std('#bfe6ff', { roughness: .15, emissive: C('#1a4a8a'), emissiveIntensity: .3 }); }
  else if (type === 'rock') { const nr = nkReady && W.id !== 'ice' && W.id !== 'swamp' && NK['Rock_Medium_' + (1 + ((Math.random() * 3) | 0))]; const m = nr ? new THREE.Mesh(nr.g, nr.mats.map(n => nkMat(W.id === 'desert' ? 'RocksDesert' : n, true))) : new THREE.Mesh(W.id === 'ice' ? G_ICE : G_ROCK, W.id === 'ice' ? CRYSTAL_MAT : VCM); if (nr) { m.scale.set(.42, .5, .42); m.rotation.y = Math.random() * TAU; } else if (W.id === 'ice') m.scale.setScalar(.55); else { m.scale.set(.75, .9, .75); m.position.y = .35; } g.add(m);
    if (W.id === 'desert' && !nr) m.material = std('#c86a3a', { roughness: .9 }); if (W.id === 'swamp') { m.geometry = G_BARREL; m.material = M_BARREL; m.scale.set(1, 1, 1); m.position.y = .5; for (const y of [.2, .8]) { const h = new THREE.Mesh(G_HOOP, M_HOOP); h.rotation.x = Math.PI / 2; h.position.y = y; g.add(h); } } }
  else if (type === 'ramp') { const m = new THREE.Mesh(G_RAMP, M_RAMP); m.position.y = .05; m.rotation.x = -.32; g.add(m); for (const s of [-1, 1]) { const ar = new THREE.Mesh(sg(new THREE.ConeGeometry(.22, .5, 3)), new THREE.MeshBasicMaterial({ color: C('#ffe24a').multiplyScalar(1.8) })); ar.rotation.x = -Math.PI / 2 - .32; ar.position.set(s * .6, .42, .2); g.add(ar); } }
  else if (type === 'ring') { const m = new THREE.Mesh(G_RING, M_RING); m.position.y = 1.15; g.add(m); }
  else if (type === 'pad') { const m = new THREE.Mesh(G_PAD, M_PAD); m.position.y = .08; m.renderOrder = 4; g.add(m); }
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; } }); return g; }
function spawnObjects(ch, r, W) { const s0 = ch.ci * CH; const add = (type, s, a, w, extra = {}) => { let mesh;
    if (type === 'orange') { mesh = new THREE.Group(); mesh.add(new THREE.Mesh(G_ORANGE1, M_ORANGE1)); }
    else if (type === 'baby') { const b = critterModel(CK(), true); mesh = new THREE.Group(); b.g.scale.setScalar(.5); mesh.add(b.g); const pad = new THREE.Mesh(sg(new THREE.CylinderGeometry(.55, .55, .06, 24)), std('#3faa4a')); pad.position.y = .02; mesh.add(pad); const hl = new THREE.Mesh(sg(new THREE.TorusGeometry(.7, .05, 8, 30)), new THREE.MeshBasicMaterial({ color: C('#ffe24a').multiplyScalar(2) })); hl.rotation.x = Math.PI / 2; hl.position.y = .1; mesh.add(hl); mesh.userData.b = b; }
    else if (type === 'power') { mesh = new THREE.Group(); const bub = new THREE.Mesh(G_BUBBLE, M_BUBBLE); mesh.add(bub); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(PW[extra.kind].e), depthWrite: false })); sp.scale.setScalar(.95); mesh.add(sp); mesh.children.forEach(c => c.position.y = 1.0); }
    else if (type === 'sign') { mesh = new THREE.Group(); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: forkSignTex(extra.risky), depthWrite: false })); sp.scale.set(4.6, 2.9, 1); sp.position.y = 5.2; mesh.add(sp); }
    else if (type === 'chest') { mesh = chestModel(); }
    else if (type === 'arrow') { mesh = new THREE.Group(); const m = new THREE.Mesh(G_PAD, new THREE.MeshBasicMaterial({ map: PADT, color: C(extra.col).multiplyScalar(1.4), transparent: true, alphaTest: .05, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.position.y = .09; m.rotation.y = extra.yaw + Math.PI; m.scale.setScalar(1.5); m.renderOrder = 4; mesh.add(m); }
    else if (type === 'brake') { mesh = new THREE.Group(); const ring = new THREE.Mesh(G_BRAKE, M_BRAKE); ring.position.y = 1.2; mesh.add(ring); }
    else mesh = mkObstacle(type, W);
    const lift = extra.h || 0; BR = extra.br || 0; placeOn(mesh, s, a, lift + (type === 'orange' ? .55 : 0)); BR = G.state === 'run' ? G.brv : 1; scene.add(mesh); const o = { type, s, a, w, h: lift, mesh, done: false, ch, kind: extra.kind, br: extra.br || 0 }; objs.push(o); ch.objs.push(o); return o; };
  if (s0 <= INTRO_S && INTRO_S < s0 + CH) add('brake', INTRO_S, 0, 0);
  // forks: a sign above each way in, then two channels – the risky one has obstacles, lots of oranges and a treasure chest
  { const w = Math.floor(s0 / WLEN), f0 = w * WLEN + FORK0, risky = (w * 7 + 3) % 3 === 0 ? -1 : 1; if (FORKS_ON && !WORLDS[w % WORLDS.length].cave) {
    for (let k = 0; k < 4; k++) { const as = f0 - 16 + k * 5; if (as >= s0 && as < s0 + CH) for (const sd of [-1, 1]) add('arrow', as, sd * .5, 0, { yaw: -sd * .45, col: sd === risky ? '#ffb02a' : '#4ae08a' }); }
    const sgS = f0 + 13; if (sgS >= s0 && sgS < s0 + CH) { add('sign', sgS, 0, 0, { risky: risky < 0, br: -1 }); add('sign', sgS, 0, 0, { risky: risky > 0, br: 1 }); }
    if (s0 + CH > f0 && s0 < f0 + FL) { for (let x = s0 + 1; x < s0 + CH; x += 1.8) { if (forkOff(x) < 3.2) continue; const k = Math.round((x - s0) / 1.8);
        if (k % 2 === 0) add('orange', x, risky * Math.sin(x * .25) * .55, .3, { br: risky }); if (k % 3 === 0) add('orange', x, Math.sin(x * .18 + 1) * .7, .3, { br: -risky }); }
      { const x = s0 + 3 + r() * 6; if (forkOff(x) > 3.2 && x < f0 + FL - 20) { const p = r(); if (p < .4) add('rock', x, (r() - .5) * 1.4, .36, { br: -risky }); else if (p < .7) add('log', x, (r() < .5 ? -1 : 1) * (.35 + r() * .2), .62, { br: -risky }); else if (p < .85) add('pad', x, (r() - .5) * 1.1, .45, { br: -risky }); else add('ramp', x, (r() - .5) * .6, .55, { br: -risky }); } }
      for (let x = s0 + 4; x < s0 + CH; x += 7) { if (forkOff(x) < 3.2 || x > f0 + FL - 42) continue; add(r() < .5 ? 'rock' : 'log', x + r() * 2, (r() < .5 ? -1 : 1) * (.35 + r() * .5), r() < .5 ? .36 : .62, { br: risky }); }
      const cs = f0 + FL - 36; if (cs >= s0 && cs < s0 + CH) add('chest', cs, 0, .55, { br: risky }); return; } } }
  if (s0 < INTRO_S + 12) { const a = (r() - .5) * 1.4; for (let k = 0; k < 6; k++) add('orange', s0 + 3 + k * 2.6, a + Math.sin(k * .8) * .5, .3); if (ch.ci % 3 === 1) add('ring', s0 + 18, -a * .6, .45); return; }
  for (const ds of [s0 - 14, s0, s0 + CH, s0 + CH + 14]) { const d = dropAt(ds); if (d !== null && s0 < d + DGL + 14 && s0 + CH > d - 14) return; }
  const nearFork = (() => { const w = Math.floor((s0 + 170) / WLEN), f0 = w * WLEN + FORK0; return FORKS_ON && !WORLDS[w % WORLDS.length].cave && s0 + CH > f0 - 160 && s0 < f0 + FL; })(); if (s0 > 240 && r() < .06 && !nearFork) { let x = r() * PW_W.reduce((t, w) => t + w[1], 0), kind = 'balloon'; for (const [k, w] of PW_W) if ((x -= w) <= 0) { kind = k; break; } add('power', s0 + 6 + r() * 8, (r() - .5) * 1.2, .45, { kind }); }
  const pat = r(); const sA = s0 + 2 + r() * 6, sB = s0 + 11 + r() * 6;
  // obstacle
  if (pat < .32) add('log', sA, (r() < .5 ? -1 : 1) * (.35 + r() * .2), .62);
  else if (pat < .62) { const a = (r() - .5) * 1.4; add('rock', sA, a, .36); if (r() < .35) add('rock', sA + 3, a > 0 ? a - 1.05 : a + 1.05, .36); }
  else if (pat < .72 && s0 > 120) add('ramp', sA, (r() - .5) * .6, .55);
  else if (pat < .8) add('ring', sA, (r() - .5) * 1.2, .45);
  else if (pat < .92 && s0 > 80) { const a = (r() - .5) * 1.2; add('pad', sA, a, .45); if (r() < .5) add('pad', sA + 7, a + (r() - .5) * .6, .45); }
  if (s0 > 500 && r() < Math.min(.6, (s0 - 500) / 2500)) { const a2 = (r() < .5 ? -1 : 1) * (.2 + r() * .7); add(r() < .5 ? 'rock' : 'log', s0 + 12 + r() * 5, a2, r() < .5 ? .36 : .62); }
  // oranges: line or arc up a wall
  const style = r(); if (style < .45) { const a = (r() - .5) * 1.6; for (let k = 0; k < 5; k++) add('orange', sB + k * 1.6, a, .3); }
  else if (style < .8) { const dir = r() < .5 ? -1 : 1; for (let k = 0; k < 6; k++) add('orange', sB + k * 1.5, dir * (k / 5) * 1.15, .3); }
  else { for (let k = 0; k < 5; k++) add('orange', sB + k * 1.3, 0, .3, { h: Math.sin(k / 4 * Math.PI) * 1.8 }); }
  const guar = ch.ci === 8 || ch.ci === 30 || ch.ci === 60; if ((guar || r() < .1) && G.babies < 4) add('baby', s0 + 17 + r() * 2, guar ? 0 : (r() - .5) * 1.4, .45); }

/* ================= GAME STATE ================= */
const G = { state: 'title', s: 0, a: 0, ta: 0, av: 0, h: 0, vh: 0, air: false, spd: 0, base: 15.6, boost: 0, inv: 0, score: 0, or: 0, babies: 0, t: 0, flip: 0, flipV: 0, dist: 0, trick: 0, best: 0, crash: 0, roll: 0, intro: false, fall: null, wall: null, wallCd: 0, fly: 0, mag: 0, shield: false, warned: -1, letters: 0, nextL: 215, lPend: null };
const FR = frame(0);
function reset() { for (const ch of [...chunks.values()]) dropChunk(ch); objs.forEach(o => scene.remove(o.mesh)); objs.length = 0; Object.assign(G, { dist: 0, s: 2, a: 0, ta: 0, av: 0, h: 0, vh: 0, air: false, spd: 0, boost: 0, inv: 0, score: 0, or: 0, babies: 0, flip: 0, flipV: 0, trick: 0, crash: 0, roll: 0, intro: false, fall: null, wall: null, wallCd: 0, fly: 0, mag: 0, shield: false, warned: -1, letters: 0, nextL: 215, lPend: null, dip: 0, br: 1, brv: 1, slow: 1, fkPop: -1, chain: 0, chainT: 0, fev: 0, rocket: 0, giant: 0, gT: 0, gNext: 0, gRec: [], gPass: 0 }); curWi = -1; ltrHud(); applyWorld(0, true); syncBabies(); if (rider) rider.scale.setScalar(1); WU.uFev.value = 0; }
function ensureChunks() { const c0 = Math.floor(G.s / CH) - (G.state === 'title' || window.__camOv ? 5 : 1), c1 = Math.floor((G.s + (G.state === 'title' ? 140 : LOWQ ? 150 : 200)) / CH); for (const [ci, ch] of chunks) if (ci < c0 || ci > c1 + 2) { ch.objs.forEach(o => scene.remove(o.mesh)); dropChunk(ch); } for (let ci = Math.max(0, c0); ci <= c1; ci++) if (!chunks.has(ci)) buildChunk(ci); }

/* ================= INPUT ================= */
const inp = { down: false, x0: 0, a0: 0, t0: 0, moved: 0, keys: {} };
const tpad = $('tpad');
const STEER = 3.0; // radians across the full screen width
tpad.addEventListener('pointerdown', e => { A.ac(); try { tpad.setPointerCapture(e.pointerId); } catch (er) { } inp.down = true; inp.id = e.pointerId; inp.x0 = e.clientX; inp.y0 = e.clientY; inp.t0 = performance.now(); inp.jumped = false; inp.a0 = G.ta; inp.lastX = e.clientX; });
tpad.addEventListener('pointermove', e => { if (!inp.down || e.pointerId !== inp.id) return; inp.lastX = e.clientX; if (G.wall && G.wall.lock > 0) return; G.ta = clamp(inp.a0 + (e.clientX - inp.x0) / Math.min(innerWidth, 760) * STEER, -1.3, 1.3); if (Math.abs(inp.a0 + (e.clientX - inp.x0) / Math.min(innerWidth, 760) * STEER) > 1.3) { inp.a0 = G.ta - (e.clientX - inp.x0) / Math.min(innerWidth, 760) * STEER; } const dy = e.clientY - inp.y0; if (!inp.jumped && dy < -45 && Math.abs(dy) > Math.abs(e.clientX - inp.x0) * 1.2) { inp.jumped = true; jump(); } if (dy > 0) inp.y0 = Math.min(inp.y0 + dy, e.clientY); });
const up = e => { if (!inp.down || (e && e.pointerId !== inp.id)) return; inp.down = false; };
tpad.addEventListener('pointerup', up); tpad.addEventListener('pointercancel', () => inp.down = false);
addEventListener('keydown', e => { inp.keys[e.code] = true; if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && G.state === 'run') { jump(); e.preventDefault(); } if (e.code === 'Escape' && G.state === 'run') pause(); });
addEventListener('keyup', e => { inp.keys[e.code] = false; });
function jump(power = 6.2) { if (G.state !== 'run' || G.air || G.fall || G.wall || G.fly > 0) return; G.air = true; setExpr('laugh', 1.1); G.vh = power; A.noise(.3, 'bandpass', 900, .8, .08, 0, 2400); A.tone(520, .12, 'triangle', .05, 0, 780); buzz(8); }

/* ================= FEEDBACK ================= */
function pop(txt, cls = '') { const el = document.createElement('div'); if (cls) el.className = cls; el.textContent = txt; $('pop').appendChild(el); setTimeout(() => el.remove(), 1300); }
function worldBanner(w) { const el = document.createElement('div'); el.textContent = w.e + ' ' + w.n; $('world').appendChild(el); setTimeout(() => el.remove(), 2600); A.tone(660, .2, 'triangle', .06); A.tone(990, .3, 'triangle', .05, .15); }
const rp = V3(), rn = V3();
function splash(n = 18, big = false) { for (let i = 0; i < n; i++) { const d = V3(rnd(-1, 1), rnd(.6, 1.6), rnd(-1, 1)); d.addScaledVector(rn, 1.2); FX.emit(rp.clone().addScaledVector(rn, .2), d.multiplyScalar(big ? 4 : 2.6), [.85, .95, 1], rnd(.06, .14), rnd(.5, .9), 9); } }
function openChest() { const pts = 500 * (1 + G.babies); G.score += pts; G.or += 25; setExpr('laugh', 2.5); A.voice('yay', 1.6); [523, 659, 784, 1047, 1319].forEach((f, i) => A.tone(f, .16, 'triangle', .08, i * .08)); buzz([20, 40, 20, 40, 60]); splash(40, true); G.shake = .3;
  for (let i = 0; i < 60; i++) GLOW.emit(rp.clone().add(V3(0, 1, 0)), V3(rnd(-4, 4), rnd(3, 8), rnd(-4, 4)), [[2.6, 2.1, .4], [2.6, 1.4, .3], [1.6, 2.6, 1]][(Math.random() * 3) | 0], rnd(.08, .16), rnd(.8, 1.4), 8);
  const near = ITEMS.filter(x => !owned(x)).sort((a, b) => (S.cards[b.id] || 0) - (S.cards[a.id] || 0))[0]; let msg = '🎁 ' + T('אוצר!', 'Treasure!') + ' +25 🍊';
  if (near) { S.cards[near.id] = (S.cards[near.id] || 0) + 1; S.save(); const k = S.cards[near.id]; msg += ' · 🎴 ' + near.e + ' ' + (k >= NEED ? T('נפתח!', 'unlocked!') : k + '/' + NEED); } pop(msg, 'gold'); }
function smashOrHurt(o) { if (G.rocket > 0 || G.giant > 0) { o.k = -1.5; G.score += 50 * (1 + G.babies); pop('💥 +50', ''); splash(30, true); G.shake = .3; A.noise(.4, 'lowpass', 400, .9, .25); buzz(20); const m = o.mesh; FLYERS.push({ g: m, v: V3(rnd(-4, 4), 9, 0).addScaledVector(FR.t, 6), t: 0 }); return; } hurt(); }
function hurt() { if (G.inv > 0) return; setExpr('scared', 1.2); if (G.shield) { G.shield = false; G.inv = 1; pop(T('המגן הציל אותך!', 'Shield saved you!'), 'gold'); A.tone(880, .2, 'triangle', .07, 0, 440); buzz(20); splash(20); return; } buzz([30, 40, 30]); A.noise(.35, 'lowpass', 600, 1, .2); A.tone(180, .3, 'sawtooth', .06, 0, 90); $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 90); G.shake = .5;
  if (G.babies > 0) { G.babies--; const b = babies[babies.length - 1]; if (b) { const wp = V3(); b.g.getWorldPosition(wp); const fly = critterModel(CK(), true); fly.g.scale.setScalar(.46); fly.g.position.copy(wp); scene.add(fly.g); FLYERS.push({ g: fly.g, v: V3().subVectors(wp, rp).normalize().multiplyScalar(4).add(V3(0, 5, 0)), t: 0 }); } syncBabies(); G.inv = 1.6; G.spd *= .7; pop(T('אוי! חבר קטן נפל', 'Oops! A little buddy fell off'), 'bad'); A.voice('aww', 1.6); }
  else { crash(); } }
const FLYERS = [];
function crash() { setExpr('scared', 3); G.state = 'crash'; G.crash = 0; G.vh = 5; G.air = true; A.voice('aww', 1); A.loopOff('water'); splash(40, true); setTimeout(endRun, 1500); }

/* ================= RUN LOGIC ================= */
const W3 = V3(), N3 = V3(), X3 = V3(), MAT = new THREE.Matrix4(), Q = new THREE.Quaternion(), QF = new THREE.Quaternion();
function step(dt) { G.t += dt; WU.uT.value += dt; skyU.uT.value += dt;
  if (G.state === 'run') { const wf = Math.floor((G.s + 60) / WLEN), fA = wf * WLEN + FORK0; if (FORKS_ON && !WORLDS[wf % WORLDS.length].cave) { const x = G.s - fA; if (x > -60 && x < 0 && G.fly > 0) { G.fly = 0; G.vh = 1; } if (x > -34 && G.fkPop !== fA) { G.fkPop = fA; const risky = (wf * 7 + 3) % 3 === 0 ? -1 : 1; pop(risky < 0 ? '⬅️ 🎁   ·   🍊 ➡️' : '⬅️ 🍊   ·   🎁 ➡️', 'gold'); A.tone(660, .2, 'triangle', .06); A.tone(880, .25, 'triangle', .06, .15); } G.slow = x > -22 && x < 10 ? .62 : 1; } else G.slow = 1; }
  if (G.state === 'run') { const f0 = forkAt(G.s); if (f0 !== null) { const x = G.s - f0; if (x < 9) { G.br = 0; G.brv = clamp(G.a / .5, -1, 1) * sstep(0, 9, x); } else { if (G.br === 0) G.br = G.brv < -.02 ? -1 : G.brv > .02 ? 1 : (G.ta < 0 ? -1 : 1); G.brv = lerp(G.brv, G.br, Math.min(1, dt * 5)); } } } BR = G.state === 'run' ? G.brv : 1;
  if (G.state === 'title') { G.s += dt * 6; G.ta = Math.sin(G.t * .5) * .5; }
  if (G.state === 'run' || G.state === 'title') {
    if (G.state === 'run') { if (inp.keys.ArrowLeft || inp.keys.KeyA) G.ta = clamp(G.ta - dt * 2.4, -1.3, 1.3); if (inp.keys.ArrowRight || inp.keys.KeyD) G.ta = clamp(G.ta + dt * 2.4, -1.3, 1.3);
      const target = G.intro ? 27 : G.base + Math.min(26, G.dist / 170 + 3 * Math.floor(G.dist / WLEN)) + (G.boost > 0 ? 9 : 0) + (G.rocket > 0 ? 12 : 0); G.spd = lerp(G.spd, target, dt * (G.boost > 0 || G.intro ? 3 : 1.2)); G.boost -= dt; G.inv -= dt; G.wallCd -= dt;
      const sp0 = G.s; frame(G.s, FR); const ds = G.spd * dt / Math.hypot(1, (cen(G.s + .5, _a).x - cen(G.s - .5, _b).x)); G.s += ds; G.dist += ds; G.score += ds * (1 + G.babies) * .5 * (G.fev > 0 ? 2 : 1); feverTick(dt); ghostTick(dt);
      // centrifugal: ride up the outside wall in turns
      const cf = clamp(-FR.k * G.spd * G.spd * .012, -.12, .12); const thR = thAt(G.s), aM = Math.min(1.36, thR - .1); const want = clamp(G.ta + cf, -aM + .04, aM - .04); if (!G.wall) { G.av = lerp(G.av, (want - G.a) * 16, Math.min(1, dt * 22)); G.a = clamp(G.a + G.av * dt, -aM, aM); }
      // intro hook: a fast first stretch, then the brake pool and the real start
      if (G.intro && G.s >= INTRO_S) { G.intro = false; G.spd = 10.5; G.boost = 0; splash(70, true); G.shake = .45; buzz([20, 30, 40]); A.noise(.8, 'lowpass', 700, .7, .22); A.voice('wow', 1.2); pop(T('עכשיו זה מתחיל!', 'Now the real ride begins!'), 'gold'); const b = objs.find(o => o.type === 'brake'); if (b) { b.done = true; b.k = 0; } }
      // waterfall drop: fly off the lip, fall along the cascade, splash down on the lower track
      const dd = dropAt(G.s); if (dd !== null && G.warned !== dd && G.s > dd - 30 && G.s < dd) { G.warned = dd; pop(T('🌊 מפל!', '🌊 Waterfall!'), 'gold'); A.noise(1.6, 'lowpass', 500, .6, .12); }
      if (!G.fall && dd !== null && G.s >= dd && G.s < dd + 3) { G.fall = { y: rp.y, vy: 1.4, d: dd, t: 0 }; G.air = true; G.vh = 0; G.fly = 0; A.voice('wow', 1.5); }
      if (G.fall) { const F = G.fall; F.t += dt; F.vy -= (F.t < .18 ? 6 : 19) * dt; F.y += F.vy * dt; frame(G.s, FR); const sy = surf(FR, G.a, .06, _a).y; G.h = Math.max(0, F.y - sy); if (G.s > F.d + DGL - 1 && F.y <= sy) { G.fall = null; G.air = false; G.h = 0; land(); splash(70, true); G.shake = .6; G.dip = 1; A.noise(.9, 'lowpass', 500, .9, .25); pop(T('ספלאש!', 'SPLASH!'), 'gold'); G.score += 150 * (1 + G.babies); } }
      else if (G.fly > 0) { G.fly -= dt; G.air = true; G.h = lerp(G.h, 3.1, dt * 3); G.vh = 0; if (G.fly <= 0) { G.vh = 1; } }
      else if (G.air && !G.wall) { G.vh -= 15 * dt; G.h += G.vh * dt; G.flip += G.flipV * dt; if (G.h <= 0) { G.h = 0; G.air = false; land(); } }
      // riding too high up the wall: the raft shoots up off the lip, hangs, drifts back over the channel and drops in
      if (!G.air && !G.fall && !G.wall && thR > 1.38 && Math.abs(G.a) > 1.14 && G.spd > 13 && G.wallCd <= 0) { const sg = Math.sign(G.a); G.wallCd = 1.8; G.wall = { sg, vy: 4.2 + G.spd * .17, hy: 0, av: -sg * (.35 + G.spd * .025), lock: .55, spin: 0 }; G.air = true; G.h = 0; A.noise(.35, 'bandpass', 1300, .7, .1, 0, 3000); A.tone(380, .3, 'triangle', .05, 0, 760); buzz(10); splash(18); }
      if (G.wall) { const W2 = G.wall; W2.vy -= 15 * dt; W2.hy += W2.vy * dt; W2.lock -= dt; W2.av = lerp(W2.av, -W2.sg * 1.1, dt * 1.6); G.a = clamp(G.a + W2.av * dt, -1.36, 1.36); W2.spin = Math.min(TAU, W2.spin + dt * TAU / .85); G.h = Math.max(0, W2.hy);
        if (W2.lock <= 0 && !inp.down) G.ta = G.a; if (W2.lock > 0) { G.ta = G.a; if (inp.down) inp.a0 = G.a - (inp.lastX - inp.x0) / Math.min(innerWidth, 760) * STEER; }
        if (W2.hy <= 0 && W2.vy < 0) { G.wall = null; G.air = false; G.h = 0; land(); const good = Math.abs(G.a) < 1.0; pop('🤸 ' + T('באוויר!', 'Airtime!') + (good ? ' +120' : ''), good ? 'gold' : ''); if (good) G.score += 120 * (1 + G.babies); } }
      if (G.mag > 0) { G.mag -= dt; for (const o of objs) { if (o.type !== 'orange' || o.done || o.s < G.s - .5 || o.s > G.s + 9 || (o.br && o.br !== G.br)) continue; o.a = lerp(o.a, G.a, dt * 6); o.h = lerp(o.h, G.h, dt * 6); o.s = lerp(o.s, G.s + .3, dt * 3); placeOn(o.mesh, o.s, o.a, o.h + .55); } }
      pwHud();
      checkObjs(sp0, G.s); applyWorld(G.s);
      if (G.letters < WORD.length && !G.intro) { if (G.lPend && !G.lPend.done && G.lPend.s < G.s - 2) { G.lPend.done = true; G.lPend.mesh.visible = false; G.lPend = null; G.nextL = G.s + 35; } if (!G.lPend && G.s + 60 >= G.nextL) spawnLetter(); }
      if (Math.floor(G.dist / 100) > Math.floor((G.dist - ds) / 100)) { const m = Math.floor(G.dist / 100) * 100; if (m % 500 === 0) pop(`${m} m`, 'gold'); }
    } else { G.a = lerp(G.a, G.ta, dt * 2); applyWorld(G.s); }
  }
  if (G.state === 'crash') { G.crash += dt; G.vh -= 12 * dt; G.h = Math.max(0, G.h + G.vh * dt); G.roll += dt * 9; G.s += G.spd * dt * .3; G.spd *= .97; }
  PADT.offset.y -= dt * 1.6; WU.uFev.value = lerp(WU.uFev.value, G.fev > 0 ? 1 : 0, dt * 3); ensureChunks(); poseRider(dt); poseSpecs(G.t); FLYERS.forEach((f, i) => { f.t += dt; f.v.y -= 12 * dt; f.g.position.addScaledVector(f.v, dt); f.g.rotation.x += dt * 6; if (f.t > 1.6) { scene.remove(f.g); FLYERS.splice(i, 1); } });
  objs.forEach(o => { if (o.type === 'orange' && !o.done) o.mesh.children[0].rotation.y += dt * 3; if (o.type === 'letter' && !o.done) { const b = 1.05 + Math.sin(G.t * 3 + o.s) * .12; o.mesh.children[0].position.y = b; o.mesh.children[1].position.y = b; o.mesh.children[1].scale.setScalar(2.1 + Math.sin(G.t * 6) * .25); } if (o.type === 'ring') o.mesh.children[0].rotation.z += dt * 1.5; if (o.type === 'baby' && o.mesh.userData.b) { o.mesh.userData.b.head.rotation.y = Math.sin(G.t * 3) * .4; o.mesh.children[0].position.y = Math.abs(Math.sin(G.t * 5)) * .12; } if (o.done && o.mesh.visible) { o.k = (o.k || 0) + dt * 4; o.mesh.scale.setScalar(Math.max(0, 1 - o.k)); o.mesh.position.y += dt * 3; if (o.k >= 1) o.mesh.visible = false; } });
  // ambient particles
  if (G.state === 'run' && !G.air) { if (Math.random() < .9) { const side = Math.random() < .5 ? -1 : 1; const p = rp.clone().addScaledVector(X3, side * .9).addScaledVector(FR.t, -.6); FX.emit(p, V3().copy(X3).multiplyScalar(side * rnd(1, 2.5)).addScaledVector(rn, rnd(1.2, 2.6)).addScaledVector(FR.t, -rnd(0, 2)), [.9, .97, 1], rnd(.05, .1), rnd(.3, .55), 8); }
    if (G.boost > 0) for (let i = 0; i < 2; i++) GLOW.emit(rp.clone().addScaledVector(FR.t, -1.2).add(V3(rnd(-.4, .4), rnd(0, .4), rnd(-.4, .4))), V3().copy(FR.t).multiplyScalar(-rnd(3, 6)), [.3, 1.6, 2], rnd(.08, .16), .5, 0); }
  const W = WORLDS[worldAt(G.s)]; if (W.night && Math.random() < .5) GLOW.emit(rp.clone().add(V3(rnd(-14, 14), rnd(.5, 5), rnd(-30, 5))), V3(rnd(-.3, .3), rnd(-.2, .3), rnd(-.3, .3)), [2.4, 2.2, .6], rnd(.06, .1), rnd(1.5, 3), 0);
  if (W.cave && Math.random() < .4) GLOW.emit(rp.clone().add(V3(rnd(-8, 8), rnd(1, 7), rnd(-30, 0))), V3(0, -.3, 0), [.8, 1.6, 2.4], rnd(.04, .08), 2.5, 0);
}
/* ================= ORANGE CHAIN → FEVER (rainbow water, ×2), and the best-run ghost ================= */
function orangeChain() { G.chain = G.chainT > 0 ? G.chain + 1 : 1; G.chainT = 1.5; }
function startFever() { G.fev = 3; G.chain = 0; pop('🌈 ' + T('שיגעון! ניקוד ×2', 'FEVER! Score ×2'), 'gold'); setExpr('laugh', 2); A.voice('yay', 1.6); A.tone(523, .12, 'triangle', .08); A.tone(659, .12, 'triangle', .08, .1); A.tone(784, .12, 'triangle', .08, .2); A.tone(1047, .3, 'triangle', .08, .3); buzz([15, 30, 15, 30, 40]); A.music.bpm = 152; $('hud').classList.add('fever'); }
function feverTick(dt) { G.chainT -= dt;
  if (G.rocket > 0) { G.rocket -= dt; G.inv = Math.max(G.inv, .3); for (let i = 0; i < 3; i++) GLOW.emit(rp.clone().addScaledVector(FR.t, -1.3).add(V3(rnd(-.3, .3), rnd(.1, .5), rnd(-.3, .3))), V3().copy(FR.t).multiplyScalar(-rnd(5, 10)).add(V3(rnd(-1, 1), rnd(0, 1.5), rnd(-1, 1))), [[2.6, 1.4, .3], [2.6, .8, .2], [2.6, 2.2, .8]][(Math.random() * 3) | 0], rnd(.12, .24), rnd(.25, .45), -2); }
  if (G.giant > 0) { G.giant -= dt; G.inv = Math.max(G.inv, .3); }
  const gs = G.giant > .4 ? 1.75 : 1; rider.scale.setScalar(lerp(rider.scale.x, gs, Math.min(1, dt * 5))); if (G.fev > 0) { G.fev -= dt; if (Math.random() < .7) GLOW.emit(rp.clone().add(V3(rnd(-1.4, 1.4), rnd(.2, 1.6), rnd(-1, 1))), V3(rnd(-1, 1), rnd(1, 3), rnd(-1, 1)), [[2.4, .6, .8], [2.4, 2, .4], [.5, 2.2, .8], [.5, 1.2, 2.6], [1.8, .6, 2.4]][(Math.random() * 5) | 0], rnd(.06, .12), rnd(.5, .9), 2);
    if (G.fev <= 0) { G.fev = 0; A.music.bpm = 118; $('hud').classList.remove('fever'); } } }
let ghost = null; const GHOST_DT = .25;
function ghostModel() { const g = new THREE.Group(); const c = capyModel(false), r = raftModel(0); c.g.position.y = .24; g.add(r, c.g); const gm = new THREE.MeshBasicMaterial({ color: '#c8f0ff', transparent: true, opacity: .32, depthWrite: false });
  g.traverse(m => { if (m.isMesh) { m.material = gm; m.castShadow = false; } }); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = 'rgba(20,60,110,.75)'; x.beginPath(); x.roundRect(4, 4, 248, 56, 28); x.fill(); x.font = '900 30px system-ui'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⭐ ' + T('השיא שלך', 'Your best'), 128, 34); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })(), depthWrite: false, transparent: true })); sp.scale.set(1.8, .45, 1); sp.position.y = 1.9; g.add(sp); g.visible = false; scene.add(g); return g; }
function ghostTick(dt) { G.gT += dt; if (G.gT >= G.gNext) { G.gRec.push(Math.round(G.s * 10) / 10, Math.round(G.a * 100) / 100); G.gNext += GHOST_DT; }
  const R = S.ghost; if (!R || R.length < 8) return; if (!ghost) ghost = ghostModel(); const f = G.gT / GHOST_DT, i = Math.floor(f), n = R.length / 2; if (i + 1 >= n) { ghost.visible = false; return; }
  const k = f - i, gs = lerp(R[i * 2], R[i * 2 + 2], k), ga = lerp(R[i * 2 + 1], R[i * 2 + 3], k), d = gs - G.s; ghost.visible = d > -25 && d < 70 && Math.abs(d) > 1.2 && !G.fall && dropAt(gs) === null && forkAt(gs) === null && forkAt(G.s) === null; if (ghost.visible) placeOn(ghost, gs, ga, .02);
  if (G.gPass === 0 && d > 2) G.gPass = 1; if (G.gPass === 1 && d < -1.5 && G.dist > 150) { G.gPass = 2; pop('👻 ' + T('עקפתם את השיא שלכם!', 'You passed your best run!'), 'gold'); A.voice('wow', 1.4); } }
function land() { setExpr('happy', .7); splash(22); A.noise(.4, 'lowpass', 900, .8, .14); buzz(10); G.shake = .2;
  if (G.trick) { const ok = Math.abs(((G.flip % TAU) + TAU) % TAU) < .6 || Math.abs(((G.flip % TAU) + TAU) % TAU - TAU) < .6; if (ok) { const pts = 250 * (1 + G.babies); G.score += pts; pop(`${T('סלטה', 'FLIP')}! +${pts}`, 'gold'); A.voice('yay', 1.4); G.boost = Math.max(G.boost, 1.2); } G.trick = 0; G.flip = 0; G.flipV = 0; } }
const INTRO_S = 150;
const WORD = 'CAPYBARA';
const letterTex = ch => canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * .42, 6, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(.55, '#ffc72a'); gr.addColorStop(1, '#c57a00'); g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, TAU); g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#7a3a00'; g.font = '900 78px Rubik,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, w / 2, h / 2 + 5); });
const LTX = {}; let M_HALO = null;
function spawnLetter() { let s = Math.max(G.nextL, G.s + 55); for (const ds of [s - 20, s, s + 20]) { const d = dropAt(ds); if (d !== null) s = Math.max(s, d + DGL + 30); } for (const ds of [s - 10, s, s + 10]) { const f = forkAt(ds); if (f !== null) s = Math.max(s, f + FL + 10); } const ch = chunks.get(Math.floor(s / CH)); if (!ch) return;
  let a = (Math.random() - .5) * 1.3; for (const o of objs) if (!o.done && (o.type === 'log' || o.type === 'rock' || o.type === 'ramp') && Math.abs(o.s - s) < 5 && Math.abs(o.a - a) < o.w + .45) a = clamp(o.a + (o.a > 0 ? -1 : 1) * (o.w + .6), -1.1, 1.1);
  const L = WORD[G.letters]; const mesh = new THREE.Group(); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: LTX[L] || (LTX[L] = letterTex(L)), depthWrite: false })); sp.scale.setScalar(1.05); sp.position.y = 1.05; mesh.add(sp);
  if (!M_HALO) M_HALO = new THREE.SpriteMaterial({ map: canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,220,90,.9)'); gr.addColorStop(1, 'rgba(255,180,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const halo = new THREE.Sprite(M_HALO); halo.scale.setScalar(2.2); halo.position.y = 1.05; mesh.add(halo); placeOn(mesh, s, a, 0); scene.add(mesh); const o = { type: 'letter', s, a, w: .5, h: 0, mesh, done: false, ch, L }; objs.push(o); ch.objs.push(o); G.lPend = o; }
function ltrHud() { const el = $('scSub'); if (!el) return; el.innerHTML = [...WORD].map((c, i) => `<i class="${i < G.letters ? 'on' : ''}">${c}</i>`).join(''); }
function letterBonus() { return G.letters * 100 + (G.letters >= WORD.length ? 3000 : 0); }
function checkObjs(s0, s1) { for (const o of objs) { if (o.done || o.s < s0 - .01 || o.s > s1 + .9 || (o.br && o.br !== G.br)) continue; const near = Math.abs(o.s - G.s) < .9; if (!near) continue; const da = Math.abs(o.a - G.a);
  if (o.type === 'orange') { const oh = o.h; if (da < (G.fly > 0 ? .5 : .28) && (Math.abs(G.h - oh) < 1.1 || G.fly > 0)) { o.done = true; if (Math.random() < .5) setExpr('happy', .6); G.or++; G.score += 10 * (1 + G.babies) * (G.fev > 0 ? 2 : 1); orangeChain(); A.tone(1200 + (G.or % 5) * 120, .08, 'sine', .07); A.tone(1800, .06, 'triangle', .03, .04); for (let i = 0; i < 6; i++) GLOW.emit(o.mesh.position, V3(rnd(-2, 2), rnd(1, 3), rnd(-2, 2)), [2.4, 1.4, .3], .1, .45, 4); } }
  else if (o.type === 'baby') { if (da < o.w && G.h < 1.2) { o.done = true; if (G.babies < 4) { G.babies++; syncBabies(); pop(T('חבר קטן הצטרף! ×', 'A little buddy joined! ×') + (1 + G.babies), 'gold'); A.voice('yay', 1.8); buzz([10, 30, 10]); } } }
  else if (o.type === 'power') { if (da < o.w + .1) { o.done = true; power(o.kind); } }
  else if (o.type === 'letter') { if (da < (G.fly > 0 ? .6 : .48)) { o.done = true; G.lPend = null; G.letters++; G.nextL = o.s + 75; G.score += 50; ltrHud(); const full = G.letters >= WORD.length; pop(full ? '🎉 CAPYBARA! 🎉' : WORD.slice(0, G.letters), 'gold'); A.tone(880, .1, 'triangle', .08); A.tone(1320, .14, 'triangle', .07, .08); A.tone(1760, .2, 'triangle', .06, .16); if (full) { A.voice('wow', 1.3); buzz([20, 30, 40]); } else buzz(12); for (let i = 0; i < 16; i++) GLOW.emit(o.mesh.position.clone().addScaledVector(rn, 1), V3(rnd(-3, 3), rnd(1, 4), rnd(-3, 3)), [2.6, 1.8, .4], .12, .6, 4); } }
  else if (o.type === 'chest') { if (da < o.w + .15) { o.done = true; openChest(); } }
  else if (o.type === 'pad') { if (da < o.w && G.h < .4) { o.done = true; o.k = -99; G.boost = Math.max(G.boost, 1.5); G.spd += 4; A.noise(.5, 'bandpass', 1200, .6, .12, 0, 3200); A.tone(700, .25, 'sawtooth', .04, 0, 1600); buzz(12); splash(14); G.shake = .12; } }
  else if (o.type === 'ring') { if (da < o.w) { o.done = true; G.boost = 2.6; pop(T('טורבו!', 'TURBO!'), ''); A.tone(500, .35, 'sawtooth', .05, 0, 1400); buzz(15); } }
  else if (o.type === 'ramp') { if (da < o.w && !G.air) { o.done = true; o.mesh.visible = true; o.k = -99; G.air = true; G.vh = 9.2; G.trick = 1; G.flipV = TAU / 1.15; A.tone(420, .3, 'triangle', .06, 0, 900); buzz(12); } }
  else if (o.type === 'log') { if (da < o.w && G.h < .55 && G.fly <= 0) { o.done = true; o.k = -99; smashOrHurt(o); } }
  else if (o.type === 'rock') { if (da < o.w && G.h < 1.3 && G.fly <= 0) { o.done = true; o.k = -99; smashOrHurt(o); } } } }
function poseRider(dt) { frame(G.s, FR); const a = G.a;
  if (G.fall) { surf(FR, a, .06, rp); rp.y = G.fall.y; FH.copy(FR.t).setY(0).normalize(); const pt = clamp(Math.atan2(G.fall.vy, Math.max(8, G.spd)) * .85, -.95, .35); FW.copy(FH).multiplyScalar(Math.cos(pt)).addScaledVector(UP, Math.sin(pt)); X3.crossVectors(UP, FW).normalize(); rn.crossVectors(FW, X3).normalize(); MAT.makeBasis(X3, rn, FW); rider.quaternion.setFromRotationMatrix(MAT); rider.rotateZ(Math.sin(G.fall.t * 5) * .08); rider.position.copy(rp); }
  else { if (G.wall) { surf(FR, a, .06, rp); rp.addScaledVector(UP, G.wall.hy); nrm(FR, a, rn); rn.lerp(UP, clamp(G.wall.hy / 1.5, 0, .85)).normalize(); } else { surf(FR, a, G.h + .06, rp); nrm(FR, a, rn); } X3.crossVectors(rn, FR.t).normalize(); MAT.makeBasis(X3, rn, FR.t); rider.quaternion.setFromRotationMatrix(MAT); if (G.wall) rider.rotateY(G.wall.spin * G.wall.sg); rider.position.copy(rp); }
  if (G.dip > 0) { G.dip = Math.max(0, G.dip - dt * 1.6); rider.position.addScaledVector(rn, -Math.sin(G.dip * Math.PI) * .45); }
  // lean + bob + flip
  const lean = clamp((G.ta - G.a) * .6, -.4, .4); tilt.rotation.set(G.state === 'crash' ? G.roll : -G.flip, 0, -lean + Math.sin(G.t * 7) * .02); tilt.position.y = Math.sin(G.t * 6.5) * .03 + (G.flip ? .9 : 0) * 0;
  if (hero) { hero.head.rotation.y = lerp(hero.head.rotation.y, -lean * 1.2, dt * 6); hero.head.rotation.x = Math.sin(G.t * 2) * .04 - (G.air ? .2 : 0); hero.legs.forEach((l, i) => l.rotation.x = G.air ? (i < 2 ? -.6 : .6) : 0); if (hero.yuzu) hero.yuzu.rotation.z = Math.sin(G.t * 4) * .08; { const dd = G.state === 'run' && !G.air ? dropAt(G.s + 20) : null; if (dd !== null && dd - G.s > 1 && dd - G.s < 16) setExpr('scared', .4); } faceTick(hero, dt, G.t); }
  babies.forEach(b => faceTick(b, dt, G.t));
  babies.forEach((b, i) => { b.head.rotation.y = Math.sin(G.t * 2 + i) * .5; b.g.position.y = SEATS[i][1] + RY() - .18 + Math.abs(Math.sin(G.t * 5 + i)) * .03; });
  balloon.visible = G.fly > 0 && G.state === 'run'; if (balloon.visible) balloon.rotation.z = Math.sin(G.t * 2) * .05; magIcon.visible = G.mag > 0 && G.state === 'run'; if (magIcon.visible) magIcon.position.y = 2.1 + Math.sin(G.t * 5) * .08;
  rider.visible = true; shield.visible = (G.inv > 0 || G.shield) && G.state === 'run'; if (shield.visible) { shield.material.opacity = .18 + .14 * Math.sin(G.t * 18); shield.scale.setScalar(1 + .04 * Math.sin(G.t * 9)); }
  // sun follows
  sun.position.copy(rp).addScaledVector(skyU.sd.value, 40); sun.target.position.copy(rp); }

/* ================= CAMERA ================= */
const camP = V3(), camL = V3(), camOff = V3(), camLo = V3(), FC = frame(0); let camInit = false;
window.__capyCam = (ds, da, lift) => { frame(G.s + ds, FC); return surf(FC, clamp(G.a + da, -1.2, 1.2), lift); };
function camTick(dt) { const F = FR; const land = camera.aspect > 1; let back = land ? 5.2 : 7.2, hi = land ? 2.3 : 3.1, fkK = 0; { const gz = rider.scale.x - 1; back += gz * 6.5; hi += gz * 3.2; } if (G.state === 'run') { const w = Math.floor((G.s + 50) / WLEN), f0 = w * WLEN + FORK0; if (FORKS_ON && !WORLDS[w % WORLDS.length].cave) { const k = sstep(f0 - 55, f0 - 25, G.s) * (1 - sstep(f0 + 25, f0 + 50, G.s)); hi += 3.2 * k; back += 2.2 * k; fkK = k; } } if (window.__camOv) { window.__camOv(camera, rp, F); sky.position.copy(camera.position); return; }
  if (G.state === 'title') { const ang = Math.sin(G.t * .18) * .7; frame(G.s + (land ? 5.6 : 4.2), FC); surf(FC, clamp(G.a + ang, -1.05, 1.05), land ? 1.9 : 1.75, camP); camL.copy(rp).addScaledVector(F.up, .6).addScaledVector(F.t, .3); if (land) camL.addScaledVector(F.sd, document.documentElement.dir === 'rtl' ? -2.2 : -2.2); }
  else if (G.fall) { FH.copy(F.t).setY(0).normalize(); const want = FH.clone().multiplyScalar(-back * .9).addScaledVector(UP, hi + .8); camOff.lerp(want, Math.min(1, dt * 3)); camP.copy(rp).add(camOff); const lo = FH.clone().multiplyScalar(7).addScaledVector(UP, -2.2); camLo.lerp(lo, Math.min(1, dt * 4)); camL.copy(rp).add(camLo); }
  else { frame(G.s - back, FC); const want = FC.p.clone().addScaledVector(FC.up, hi + .4 + G.h * .25).addScaledVector(FC.sd, Math.sin(G.a) * R * .45); const off = want.sub(rp); camOff.lerp(off, camInit ? Math.min(1, dt * (G.air ? 4 : 8)) : 1); camP.copy(rp).add(camOff); const lo = V3().addScaledVector(F.t, 7 + 9 * fkK).addScaledVector(F.up, .6 - .4 * fkK); camLo.lerp(lo, camInit ? Math.min(1, dt * 8) : 1); camL.copy(rp).add(camLo); }
  camInit = true; camera.position.copy(camP); if (G.shake > 0) { G.shake -= dt; camera.position.add(V3(rnd(-1, 1), rnd(-1, 1), 0).multiplyScalar(G.shake * .25)); } camera.up.lerp(G.fall ? UP : F.up, .1); camera.lookAt(camL);
  const fov = 62 + (G.state === 'run' ? Math.min(14, (G.spd - 14) * .5) + (G.boost > 0 ? 6 : 0) : 0); camera.fov = lerp(camera.fov, fov, dt * 3); camera.updateProjectionMatrix(); sky.position.copy(camera.position); }

/* ================= UI ================= */
function hud() { $('scTxt').textContent = Math.floor(G.score).toLocaleString('en-US'); $('orTxt').textContent = '🍊 ' + G.or; $('mTxt').textContent = Math.floor(G.dist) + ' m'; }
/* ================= CARDS & COLLECTION ================= */
const NEED = 5, CARD_PRICE = 120;
const ITEMS = [...CHARS.map((c, i) => ({ id: 'c' + i, kind: 'c', i, n: c.n, e: c.e })), ...RAFTS.map((r, i) => ({ id: 'r' + i, kind: 'r', i, n: r.n, e: r.e }))];
(() => { S.cards = S.cards || {}; for (const i of S.rafts || []) if (i > 0 && (S.cards['r' + i] || 0) < NEED) S.cards['r' + i] = NEED; })();
const owned = it => it.i === 0 || (S.cards[it.id] || 0) >= NEED;
const selected = it => it.kind === 'c' ? (S.char || 0) === it.i : (S.raft || 0) === it.i;
/* little 3D portraits for the cards */
let thumbR = null; const THUMB = {};
let prevR = null, prevRaf = 0;
function itemScene(it) { const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#5a6a8a', 1.6)); const dl = new THREE.DirectionalLight('#fff4e0', 2.6); dl.position.set(2, 4, 3); sc.add(dl); if (scene.environment) sc.environment = scene.environment;
  const grp = new THREE.Group(); sc.add(grp); if (it.kind === 'r') { grp.add(raftModel(it.i)); const ch = critterModel('capy', false); ch.g.position.y = RAFTS[it.i].y; grp.add(ch.g); } else { const ch = critterModel(CHARS[it.i].id, false); ch.g.scale.setScalar(1.25); grp.add(ch.g); }
  const cam = new THREE.PerspectiveCamera(34, 1, .1, 50); if (it.kind === 'c') { cam.position.set(0, 1.15, 3.6); cam.lookAt(0, .62, 0); } else { cam.position.set(0, 2.5, 5.2); cam.lookAt(0, .7, 0); } return { sc, cam, grp }; }
function preview(it) { const sh = $('prevSheet'), n = Math.min(NEED, S.cards[it.id] || 0); $('pvKind').textContent = it.kind === 'c' ? T('דמות', 'Character') : T('רפסודה', 'Raft'); $('pvName').textContent = it.n; $('pvBar').style.width = '0%'; $('pvProg').textContent = `🎴 ${n}/${NEED}`; $('pvNote').textContent = T('עוד {n} קלפים והוא שלכם!', '{n} more cards and it’s yours!').replace('{n}', NEED - n); $('pvClose').textContent = T('סגירה', 'Close'); sh.hidden = false; setTimeout(() => $('pvBar').style.width = (n / NEED * 100) + '%', 60);
  try { if (!prevR) { prevR = new THREE.WebGLRenderer({ antialias: true, alpha: true }); prevR.setPixelRatio(Math.min(2, devicePixelRatio || 1)); prevR.outputColorSpace = THREE.SRGBColorSpace; prevR.toneMapping = THREE.ACESFilmicToneMapping; $('pvBox').appendChild(prevR.domElement); }
    const sz = $('pvBox').clientWidth || 240; prevR.setSize(sz, sz); const { sc, cam, grp } = itemScene(it); let t0 = performance.now(); cancelAnimationFrame(prevRaf);
    const tick = now => { if (sh.hidden) return; const t = (now - t0) / 1000; grp.rotation.y = .6 + t * 1.1; grp.position.y = Math.sin(t * 2.2) * .06; prevR.render(sc, cam); prevRaf = requestAnimationFrame(tick); }; prevRaf = requestAnimationFrame(tick); } catch (e) { } }
$('pvClose').onclick = () => { $('prevSheet').hidden = true; cancelAnimationFrame(prevRaf); }; $('prevSheet').onclick = e => { if (e.target.id === 'prevSheet') $('pvClose').onclick(); };
function thumb(it) { if (THUMB[it.id]) return THUMB[it.id]; try { if (!thumbR) { thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); thumbR.setSize(220, 220, false); thumbR.outputColorSpace = THREE.SRGBColorSpace; thumbR.toneMapping = THREE.ACESFilmicToneMapping; }
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#5a6a8a', 1.6)); const dl = new THREE.DirectionalLight('#fff4e0', 2.6); dl.position.set(2, 4, 3); sc.add(dl); if (scene.environment) sc.environment = scene.environment;
  const grp = new THREE.Group(); sc.add(grp); let r = it.kind === 'r' ? raftModel(it.i) : null; if (r) grp.add(r); const ch = critterModel(it.kind === 'c' ? CHARS[it.i].id : 'capy', false); if (it.kind === 'c') { grp.add(ch.g); ch.g.scale.setScalar(1.25); } grp.rotation.y = .6;
  const cam = new THREE.PerspectiveCamera(34, 1, .1, 50); if (it.kind === 'c') { cam.position.set(0, 1.05, 3.4); cam.lookAt(0, .62, 0); } else { cam.position.set(0, 2.6, 4.2); cam.lookAt(0, it.i === 5 ? .6 : .25, 0); }
  thumbR.render(sc, cam); THUMB[it.id] = thumbR.domElement.toDataURL('image/png'); } catch (e) { THUMB[it.id] = ''; } return THUMB[it.id]; }
function renderRafts() { const c = ITEMS.find(x => x.kind === 'c' && selected(x)), r = ITEMS.find(x => x.kind === 'r' && selected(x)); const nNew = ITEMS.filter(x => !owned(x)).length;
  $('rafts').innerHTML = `<button data-t="c"><img src="${thumb(c)}" alt=""><span>${c.n}</span></button><button data-t="r"><img src="${thumb(r)}" alt=""><span>${r.n}</span></button><button data-t="all" class="col"><i>🎴</i><span>${T('האוסף שלי', 'My collection')}</span><small>${ITEMS.length - nNew}/${ITEMS.length}</small></button>`; }
$('rafts').onclick = e => { const b = e.target.closest('button'); if (!b) return; A.tone(700, .06, 'triangle', .05); openCol(b.dataset.t === 'r' ? 'r' : 'c'); };
let colTab = 'c';
function openCol(tab) { colTab = tab || colTab; const list = ITEMS.filter(x => x.kind === colTab);
  $('colTabs').innerHTML = [['c', '🐾 ' + T('דמויות', 'Characters')], ['r', '🛶 ' + T('רפסודות', 'Rafts')]].map(([k, n]) => `<button class="${colTab === k ? 'on' : ''}" data-k="${k}">${n}</button>`).join('');
  $('colGrid').innerHTML = list.map(it => { const n = Math.min(NEED, S.cards[it.id] || 0), own = owned(it), sel = selected(it);
    return `<button class="ci${own ? '' : ' lk'}${sel ? ' on' : ''}" data-id="${it.id}"><img src="${thumb(it)}" alt=""><b>${it.n}</b>${own ? `<small>${sel ? '✔ ' + T('בשימוש', 'In use') : T('בחירה', 'Pick')}</small>` : `<span class="bar"><i style="width:${n / NEED * 100}%"></i></span><small>🎴 ${n}/${NEED}</small>`}</button>`; }).join('');
  $('colOr').textContent = S.oranges; $('colBuy').textContent = `🎴 ${T('קלף נוסף', 'Extra card')} · 🍊 ${CARD_PRICE}`; $('colBuy').classList.toggle('dis', S.oranges < CARD_PRICE || !ITEMS.some(x => !owned(x))); $('colSheet').hidden = false; }
$('colSheet').addEventListener('click', e => { const tb = e.target.closest('#colTabs button'); if (tb) { openCol(tb.dataset.k); return; } const b = e.target.closest('.ci'); if (b) { const it = ITEMS.find(x => x.id === b.dataset.id);
    if (!owned(it)) { A.tone(600, .08, 'triangle', .05); preview(it); return; }
    if (it.kind === 'c') S.char = it.i; else S.raft = it.i; S.save(); buildRider(); A.voice('yay', 1.6); openCol(); renderRafts(); return; }
  if (e.target.id === 'colBuy') { if (S.oranges < CARD_PRICE || !ITEMS.some(x => !owned(x))) { toast(T('צריך עוד תפוזים 🍊', 'Need more oranges 🍊'), 1400); return; } S.oranges -= CARD_PRICE; S.save(); $('colSheet').hidden = true; $('tOr').textContent = S.oranges; scratchCard(() => { openCol(); renderRafts(); }); }
  if (e.target.id === 'colClose') { $('colSheet').hidden = true; renderRafts(); } });
function drawCard() { const locked = ITEMS.filter(x => !owned(x)); if (!locked.length) return null; const started = locked.filter(x => (S.cards[x.id] || 0) > 0); const pool = started.length && Math.random() < .55 ? started : locked; const it = pool[(Math.random() * pool.length) | 0]; S.cards[it.id] = (S.cards[it.id] || 0) + 1; S.save(); return it; }
/* gold scratch card */
function scratchCard(done) { const it = drawCard(); const sh = $('cardSheet'); if (!it) { S.oranges += 50; S.save(); toast(T('האוסף מלא! קיבלת 🍊 50', 'Collection complete! +50 🍊'), 2000); done && done(); return; }
  const n = Math.min(NEED, S.cards[it.id]), unlocked = n >= NEED && (S.cards[it.id] === NEED);
  $('cImg').src = thumb(it); $('cName').textContent = it.n; $('cKind').textContent = it.kind === 'c' ? T('דמות', 'Character') : T('רפסודה', 'Raft'); $('cBar').style.width = ((n - 1) / NEED * 100) + '%'; $('cProg').textContent = '';
  $('cHint').textContent = T('גרדו את הקלף עם האצבע 👆', 'Scratch the card with your finger 👆'); $('cGo').hidden = true; sh.hidden = false; const cv = $('cFoil'); const box = cv.parentElement.getBoundingClientRect(); const pr = Math.min(2, devicePixelRatio || 1); cv.width = box.width * pr; cv.height = box.height * pr; cv.style.opacity = 1; const g = cv.getContext('2d'); g.globalCompositeOperation = 'source-over';
  const gr = g.createLinearGradient(0, 0, cv.width, cv.height); gr.addColorStop(0, '#b8860b'); gr.addColorStop(.3, '#ffe27a'); gr.addColorStop(.5, '#fff6c8'); gr.addColorStop(.7, '#ffd24a'); gr.addColorStop(1, '#a8740a'); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height);
  g.globalAlpha = .18; for (let i = 0; i < 70; i++) { g.fillStyle = i % 2 ? '#fff' : '#8a5a00'; g.beginPath(); g.arc(Math.random() * cv.width, Math.random() * cv.height, (2 + Math.random() * 6) * pr, 0, TAU); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = 'rgba(120,70,0,.75)'; g.font = `900 ${28 * pr}px Rubik,system-ui,sans-serif`; g.textAlign = 'center'; g.fillText('✨ CAPY CARD ✨', cv.width / 2, cv.height * .46); g.font = `800 ${15 * pr}px Rubik,system-ui,sans-serif`; g.fillText(T('גרדו כאן', 'SCRATCH HERE'), cv.width / 2, cv.height * .58);
  let revealed = false, cnt = 0, lastS = 0; const reveal = () => { if (revealed) return; revealed = true; cv.style.transition = 'opacity .5s'; cv.style.opacity = 0; setTimeout(() => { cv.style.transition = ''; }, 600);
    A.tone(784, .12, 'triangle', .08); A.tone(1047, .18, 'triangle', .07, .12); A.tone(1568, .35, 'triangle', .06, .24); buzz([10, 30, 20]); confetti();
    setTimeout(() => { $('cBar').style.width = (n / NEED * 100) + '%'; $('cProg').textContent = unlocked ? '🎉 ' + T('נפתח! אפשר לבחור אותו באוסף', 'Unlocked! Pick it in your collection') : `🎴 ${n}/${NEED} · ${T('נשארו', 'Cards left')}: ${NEED - n}`; if (unlocked) { A.voice('wow', 1.4); } }, 450);
    $('cHint').textContent = ''; const go = $('cGo'); go.hidden = false; go.textContent = unlocked ? T('לבחור עכשיו!', 'Use it now!') : T('המשך', 'Continue'); go.onclick = () => { sh.hidden = true; if (unlocked) { if (it.kind === 'c') S.char = it.i; else S.raft = it.i; S.save(); buildRider(); } done && done(); }; };
  const scr = e => { if (revealed) return; const r = cv.getBoundingClientRect(); const x = (e.clientX - r.left) * pr, y = (e.clientY - r.top) * pr; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, 26 * pr, 0, TAU); g.fill(); if (lastS) { g.lineWidth = 52 * pr; g.lineCap = 'round'; g.beginPath(); g.moveTo(lastS[0], lastS[1]); g.lineTo(x, y); g.stroke(); } lastS = [x, y];
    if (++cnt % 5 === 0) { A.noise(.06, 'highpass', 3000, .5, .03); const d = g.getImageData(0, 0, cv.width, cv.height).data; let clr = 0, tot = 0; for (let i = 3; i < d.length; i += 4 * 97) { tot++; if (d[i] < 40) clr++; } if (clr / tot > .5) reveal(); } };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); lastS = 0; scr(e); }; cv.onpointermove = e => { if (e.buttons || e.pointerType === 'touch') scr(e); }; cv.onpointerup = () => lastS = 0;
  $('cReveal').onclick = reveal; $('cReveal').textContent = T('לגלות הכול', 'Reveal'); }
function confetti() { const box = document.createElement('canvas'); box.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40'; document.body.appendChild(box); const g = box.getContext('2d'); box.width = innerWidth; box.height = innerHeight;
  const ps = [...Array(90)].map((_, i) => ({ x: innerWidth / 2, y: innerHeight * .45, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6, c: ['#ffd24a', '#fff', '#3ad8c8', '#ff6a7a', '#8aa8ff'][i % 5] })); const t0 = performance.now();
  const loop = now => { g.clearRect(0, 0, box.width, box.height); ps.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.r += .2; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-5, -2.5, 10, 5); g.restore(); }); if (now - t0 < 2200) requestAnimationFrame(loop); else box.remove(); }; requestAnimationFrame(loop); }
function showTitle() { G.state = 'title'; reset(); $('title').hidden = false; $('hud').hidden = true; $('tpad').hidden = true; $('babies').hidden = true; $('hint').hidden = true; $('tBest').textContent = S.best.toLocaleString('en-US'); $('tOr').textContent = S.oranges; renderRafts(); A.loopOn('water', 'bandpass', 700, .5, .05); A.stopMusic(); }
function start() { A.ac(); reset(); G.state = 'run'; G.spd = 20; G.intro = true; $('title').hidden = true; $('hud').hidden = false; $('tpad').hidden = false; $('babies').hidden = false; $('endSheet').hidden = true; camInit = false; ensureChunks(); worldBanner(WORLDS[0]);
  A.loopOff('water'); setTimeout(() => A.loopOn('water', 'bandpass', 900, .45, .09, .3), 60); A.startMusic({ chords: [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]], bpm: 118, lead: true, kick: true, vol: .9 });
  if ((S.tut3 || 0) < 3) { S.tut3 = (S.tut3 || 0) + 1; const h = $('hint'); $('hintT').textContent = T('האצבע על המסך = לאן שהרפסודה נוסעת · החלקה למעלה = קפיצה', 'Hold your finger where you want to go · swipe up to jump'); h.hidden = false; setTimeout(() => h.hidden = true, 5000); S.save(); } }
/* ================= LEADERBOARD ================= */
const RIVALS = [['RiverKing', '👑', 98500], ['נועה', '🦦', 71200], ['SplashMaster', '🌊', 54800], ['יונתן', '🐸', 41300], ['Luna', '🌙', 32600], ['CapyPro', '🐹', 24900], ['מאיה', '🌸', 18700], ['Rafter', '🛶', 13400], ['עומר', '⚡', 9600], ['Mango', '🥭', 6800], ['טל', '🍊', 4200], ['Bubbles', '🫧', 2500], ['איתי', '🌴', 1300], ['Kiki', '🦆', 600]];
function board() { const mine = (S.lb || []).map(e => ({ n: e.n, a: '⭐', s: e.s, me: 1, id: e.t })); return [...RIVALS.map(([n, a, s]) => ({ n, a, s })), ...mine].sort((x, y) => y.s - x.s); }
function rankOf(sc) { return board().filter(e => e.s > sc).length + 1; }
function showBoard(hiId) { const b = board(); const ix = b.findIndex(e => e.me && (hiId ? e.id === hiId : true)); const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const row = (e, i) => `<li class="${i < 3 ? 'g' + (i + 1) : ''}${e.me ? ' me' : ''}${e.me && e.id === hiId ? ' hi' : ''}"><span class="r">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span><span class="a">${e.a}</span><span class="n">${esc(e.n)}</span><b>${e.s.toLocaleString('en-US')}</b></li>`;
  let html = b.slice(0, 15).map(row).join(''); if (ix >= 15) html += `<li class="gap">⋯</li>` + row(b[ix], ix); $('lbList').innerHTML = html; $('lbT').textContent = T('טבלת דירוג', 'Leaderboard'); $('lbClose').textContent = T('סגירה', 'Close'); $('lbSheet').hidden = false;
  const me = $('lbList').querySelector('.hi') || $('lbList').querySelector('.me'); if (me) setTimeout(() => me.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80); }
$('lbClose').onclick = () => { $('lbSheet').hidden = true; };
$('lbChip').textContent = '🏆 ' + T('דירוג', 'Leaderboard'); $('lbChip').onclick = () => { A.tone(700, .06, 'triangle', .05); showBoard(); };
let lastRun = 0;
function nameBox(sc) { const r = rankOf(sc), box = $('eName'); if (sc < 300) { box.hidden = true; return; } box.hidden = false; lastRun = sc;
  $('eRank').textContent = (r <= 3 ? '🏆 ' : '⭐ ') + T('מקום {r} בטבלה! כתבו את השם שלכם:', 'Rank #{r} on the board! Enter your name:').replace('{r}', r); const inp2 = $('eNm'); inp2.value = S.name || ''; inp2.placeholder = T('השם שלך', 'Your name'); $('eSave').textContent = T('שמירה', 'Save'); $('eSave').disabled = false; }
function saveName() { const n = ($('eNm').value || '').trim().slice(0, 14) || T('שחקן', 'Player'); S.name = n; const id = Date.now(); S.lb = [...(S.lb || []), { n, s: lastRun, t: id }].sort((a, b) => b.s - a.s).slice(0, 10); S.save(); $('eName').hidden = true; A.tone(880, .1, 'triangle', .07); A.tone(1320, .16, 'triangle', .06, .1); showBoard(id); }
$('eSave').onclick = saveName; $('eNm').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); $('eNm').blur(); saveName(); } }); $('eNm').addEventListener('keyup', e => e.stopPropagation());
function endRun() { G.state = 'end'; A.stopMusic(); $('tpad').hidden = true; const lb = letterBonus(), fullW = G.letters >= WORD.length; G.score += lb; const sc = Math.floor(G.score), nb = sc > S.best; if (nb) S.best = sc; if (G.dist > (S.ghostD || 0) && G.gRec.length > 16) { S.ghost = G.gRec.slice(0, 4000); S.ghostD = Math.floor(G.dist); } if (ghost) ghost.visible = false; G.fev = 0; A.music.bpm = 118; $('hud').classList.remove('fever'); S.oranges += G.or; S.runs++; S.save();
  $('eE').textContent = nb ? '🏆' : '🐹'; $('eT').textContent = nb ? T('שיא חדש!', 'New best!') : T('הרפסודה התהפכה!', 'Wipeout!');
  $('eRes').innerHTML = [[T('ניקוד', 'Score'), sc.toLocaleString('en-US')], [T('מרחק', 'Distance'), Math.floor(G.dist) + ' m'], [T('תפוזים', 'Oranges'), '🍊 ' + G.or], ['🔤 ' + T('אותיות', 'Letters'), `<span class="lw">${[...WORD].map((c, i) => `<i class="${i < G.letters ? 'on' : ''}">${c}</i>`).join('')}</span> +${lb.toLocaleString('en-US')}`], [T('עולם', 'World'), WORLDS[worldAt(G.s)].e + ' ' + WORLDS[worldAt(G.s)].n]].map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('');
  nameBox(sc); $('eP').textContent = T('שיא', 'Best') + ': ' + S.best.toLocaleString('en-US') + ' · ' + T('סה״כ תפוזים', 'Total oranges') + ': ' + S.oranges; nextGoal(sc, nb); if (nb) A.voice('wow', 1.3); setTimeout(() => scratchCard(() => { if (fullW) { toast('🎉 CAPYBARA! ' + T('קלף זהב נוסף!', 'Bonus gold card!'), 1800); scratchCard(() => { $('endSheet').hidden = false; }); } else $('endSheet').hidden = false; }), 250); }
function nextGoal(sc, nb) { let el = $('eGoal'); if (!el) { el = document.createElement('p'); el.id = 'eGoal'; el.style.cssText = 'margin:0 0 10px;font-weight:900;color:#ff8a1a;font-size:15px'; $('eP').after(el); }
  const near = ITEMS.filter(x => !owned(x)).sort((a, b) => (S.cards[b.id] || 0) - (S.cards[a.id] || 0))[0]; const parts = [];
  if (!nb && S.best - sc > 0 && S.best - sc < S.best * .6) parts.push('🏆 ' + T('עוד {n} נקודות לשיא!', '{n} more points to your best!').replace('{n}', (S.best - sc).toLocaleString('en-US')));
  if (near) { const k = S.cards[near.id] || 0; parts.push(near.e + ' ' + T('עוד {n} קלפים ו{x} שלכם!', '{n} more cards and {x} is yours!').replace('{n}', NEED - k).replace('{x}', near.n)); }
  el.textContent = parts.join(' · '); el.hidden = !parts.length; $('eAgain').classList.add('blink'); }
function pause() { if (G.state !== 'run') return; G.state = 'pause'; $('pauseSheet').hidden = false; A.stopMusic(); }
$('pauseBtn').innerHTML = ICO.pause('#ffffff'); $('pauseBtn').onclick = pause;
$('pGo').onclick = () => { $('pauseSheet').hidden = true; G.state = 'run'; A.startMusic(); }; $('pMenu').onclick = () => { $('pauseSheet').hidden = true; showTitle(); };
const autoSave = () => { if (!$('eName').hidden && S.name) { S.lb = [...(S.lb || []), { n: S.name, s: lastRun, t: Date.now() }].sort((a, b) => b.s - a.s).slice(0, 10); S.save(); $('eName').hidden = true; } };
$('goBtn').onclick = start; $('eAgain').onclick = () => { autoSave(); start(); }; $('eMenu').onclick = () => { autoSave(); $('endSheet').hidden = true; showTitle(); };
$('goBtn').textContent = T('▶ יוצאים לדרך', '▶ Let’s ride'); $('eAgain').textContent = T('שוב!', 'Again!'); $('eMenu').textContent = T('תפריט', 'Menu'); $('pT').textContent = T('הפסקה', 'Paused'); $('pGo').textContent = T('ממשיכים', 'Resume'); $('pMenu').textContent = T('תפריט', 'Menu');
ltrHud(); $('colT').textContent = T('האוסף שלי', 'My collection'); $('colClose').textContent = T('סגירה', 'Close'); $('colNote').textContent = T('בסוף כל ריצה מגרדים קלף זהב. 5 קלפים של אותו פריט פותחים אותו!', 'Scratch a gold card after every run. 5 cards of the same item unlock it!'); $('tHint').textContent = T('אוספים תפוזים, מצילים קפיברות קטנות ומתחמקים ממכשולים', 'Grab oranges, rescue baby capybaras and dodge obstacles');
$('homeT').innerHTML = ICO.home('#ffffff'); qualityButton('qBtn', S); hubButtons(['homeT'], A);
{ const el = $('sndChip'); const sync = () => el.textContent = S.mute ? T('🔇 צליל', '🔇 Sound') : T('🔊 צליל', '🔊 Sound'); sync(); el.onclick = () => { A.setMute(!S.mute); S.save(); sync(); }; }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ================= LOOP ================= */
let last = performance.now(), hudT = 0;
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000) * (G.state === "run" ? (G.slow || 1) : 1); last = now; if (document.hidden) return; if (window.__capyBot) bot(); if (G.state !== 'pause' && G.state !== 'end') step(dt); camTick(dt); FX.update(dt); GLOW.update(dt); A.tick(); hudT -= dt; if (hudT <= 0 && G.state === 'run') { hud(); hudT = .1; } E.render(); }
function bot() { if (G.state !== 'run') return; let best = null; for (const o of objs) { if (o.done || o.s < G.s || o.s > G.s + 14) continue; if (o.type === 'log' || o.type === 'rock') { if (!best || o.s < best.s) best = o; } } if (best && Math.abs(best.a - G.ta) < best.w + .25) G.ta = clamp(best.a + (best.a > 0 ? -1 : 1) * (best.w + .45), -1.2, 1.2); else { const or = objs.find(o => !o.done && o.type === 'orange' && o.s > G.s + 2 && o.s < G.s + 12); if (or) G.ta = lerp(G.ta, or.a, .2); } }
window.__capy = { THREE, renderer, scene, chain: () => orangeChain(), THREE_V: THREE.Vector3, expr: (e, t) => setExpr(e, t), G, S, rider, power: k => power(k), openCol: t => openCol(t), scratchCard: f => scratchCard(f), dropStart, SPECS, start, jump, frame, objs, WORLDS, worldAt, applyWorld, set ta(v) { G.ta = v; }, hurt, camera, buildRider, chunks, setDist(d) { G.s = d; G.dist = d; }, preview: id => preview(ITEMS.find(x => x.id === id)), spawnLetter, ITEMS, raftModel, tick(dt) { if (window.__capyBot) bot(); step(dt); camTick(dt); } };
buildRider(); E.resize(); showTitle(); loadSpecs(); for (let i = 0; i < 3; i++) step(.016); $('loading').hidden = true; requestAnimationFrame(loop);
