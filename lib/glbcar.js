// 3D cars modelled in Blender (lib/cars3d/<key>.glb). Wheels are separate nodes named <Name>_W_FL/FR/RL/RR.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export const GLB_CARS = ['ember', 'kaze', 'pixie', 'viper', 'rally', 'volt'];
const SRC = {}, WAIT = {}; const loader = new GLTFLoader();
export function preloadGlbCars() { for (const k of GLB_CARS) loadCar(k); }
function loadCar(k) { if (SRC[k] || WAIT[k]) return; WAIT[k] = []; loader.load('lib/cars3d/' + k + '.glb', g => { SRC[k] = g.scene; g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; const m = o.material; if (m && m.emissive && m.emissiveIntensity > 0) m.toneMapped = false; } }); const w = WAIT[k]; WAIT[k] = null; w.forEach(f => f()); }, undefined, e => console.warn('glb', k, e)); }
// returns { root, wheels:[{piv, sp, front}], L, W, H, wr } – model attaches as soon as it is loaded
export function glbCar(k) {
  const root = new THREE.Group(), wheels = []; const out = { root, wheels, L: 4.6, W: 2.0, H: 1.35, wr: .36 };
  const build = () => { const m = SRC[k].clone(true); root.add(m); m.updateMatrixWorld(true); const ws = [];
    m.traverse(o => { const r = /_W_([FR])([LR])$/.exec(o.name); if (r) ws.push([o, r[1] === 'F']); });
    for (const [o, front] of ws) { const piv = new THREE.Group(), sp = new THREE.Group(); const p = o.position.clone(); o.parent.localToWorld(p); root.worldToLocal(p); piv.position.copy(p); o.parent.remove(o); o.position.set(0, 0, 0); sp.add(o); piv.add(sp); root.add(piv); wheels.push({ piv, sp, front }); }
    const box = new THREE.Box3().setFromObject(m); out.L = box.max.z - box.min.z; out.W = box.max.x - box.min.x; out.H = box.max.y; };
  if (SRC[k]) build(); else { loadCar(k); WAIT[k] && WAIT[k].push(build); }
  return out;
}
