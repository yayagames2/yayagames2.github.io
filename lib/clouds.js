// Real cloud layer for shader skies – mask extracted from the Poly Haven HDRI "Golden Gate Hills" (CC0)
import { THREE } from './kit.js';
let TEX = null; const LIVE = [];
function tex() { if (!TEX) { TEX = new THREE.TextureLoader().load('lib/clouds_mask.png'); TEX.wrapS = THREE.RepeatWrapping; TEX.colorSpace = THREE.NoColorSpace; TEX.anisotropy = 4;
  let t0 = performance.now(); const tick = t => { const dt = Math.min(.1, (t - t0) / 1000); t0 = t; for (const u of LIVE) u.cO.value += dt * u.cS.value; requestAnimationFrame(tick); }; requestAnimationFrame(tick); } return TEX; }
// uniforms to merge into a sky ShaderMaterial; color = cloud tint, amount 0..1, speed = drift per second
export function cloudUniforms(color = '#ffffff', amount = .9, speed = .0015) { const u = { cT: { value: tex() }, cC: { value: new THREE.Color(color) }, cA: { value: amount }, cO: { value: Math.random() }, cS: { value: speed } }; LIVE.push(u); return u; }
// GLSL: declare once in the fragment shader, then  c = clouds(c, normalizedViewDir);
export const CLOUD_GLSL = 'uniform sampler2D cT; uniform vec3 cC; uniform float cA; uniform float cO; uniform float cS;\nvec3 cloudsC(vec3 c, vec3 d, vec3 cTint){ if(d.y<=0.||cA<=0.) return c; float u=atan(d.z,d.x)/6.2831853+.5+cO; float v=pow(asin(clamp(d.y,0.,1.))/1.5707963,.62); float m=texture2D(cT,vec2(u,v)).r; m*=smoothstep(0.,.05,d.y)*cA; vec3 lit=mix(cTint*.72,cTint*1.06,clamp(m*1.4,0.,1.)); return mix(c,lit,m); }\nvec3 clouds(vec3 c, vec3 d){ return cloudsC(c,d,cC); }\nvec3 cloudsAuto(vec3 c, vec3 d, vec3 a, vec3 b){ return cloudsC(c,d,mix(b,vec3(1.),.55)*clamp(dot(a,vec3(.3,.59,.11))*2.2+.25,0.,1.)); }\n';
export function setClouds(u, color, amount) { if (color != null) u.cC.value.set(color); if (amount != null) u.cA.value = amount; }
