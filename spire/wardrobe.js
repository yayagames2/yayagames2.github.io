// Spire Hop wardrobe: characters (people + cute animal heads), hats, glasses, outfits, shoes and gloves – bought with gems, shown as collectible cards
import { THREE, V3, C, T, std, cutie } from '../lib/kit.js';

export const RAR = [{ n: T('רגיל', 'Common'), col: '#9fb0cc', price: 80 }, { n: T('נדיר', 'Rare'), col: '#3aa0ff', price: 180 }, { n: T('אפי', 'Epic'), col: '#c04aff', price: 350 }, { n: T('אגדי', 'Legendary'), col: '#ffc82a', price: 700 }];
export const CATS = [
  { k: 'char', ic: '🧑', n: T('דמויות', 'Characters') }, { k: 'hat', ic: '🎩', n: T('כובעים', 'Hats') }, { k: 'glasses', ic: '🕶️', n: T('משקפיים', 'Glasses') },
  { k: 'outfit', ic: '👕', n: T('בגדים', 'Outfits') }, { k: 'shoes', ic: '👟', n: T('נעליים', 'Shoes') }, { k: 'gloves', ic: '🧤', n: T('כפפות', 'Gloves') },
];
const it = (cat, id, he, en, r, d = {}) => ({ cat, id, n: T(he, en), r, d });
export const ITEMS = [
  // characters
  it('char', 'pengo', 'פינגו המטפס', 'Pengo the Climber', 0, { pengo: 1, free: 1 }),
  it('char', 'hopper', 'הופר', 'Hopper', 0, { skin: '#f6c9a6', hair: '#6a3a1a', free: 1 }),
  it('char', 'maya', 'מאיה', 'Maya', 0, { skin: '#f2c3a0', hair: '#4a2a14', long: 1 }),
  it('char', 'omer', 'עומר', 'Omer', 0, { skin: '#d8a07a', hair: '#1a1410' }),
  it('char', 'frog', 'צפרדע', 'Froggy', 0, { animal: 'frog', fur: '#5ac83a' }),
  it('char', 'bear', 'דובי', 'Teddy', 0, { animal: 'bear', fur: '#9a6a3a' }),
  it('char', 'noa', 'נועה', 'Noa', 1, { skin: '#ffd8c0', hair: '#f4c84a', bun: 1 }),
  it('char', 'kai', 'קאי', 'Kai', 1, { skin: '#8a5a3a', hair: '#1a1410' }),
  it('char', 'lily', 'לילי', 'Lily', 1, { skin: '#ffe0cc', hair: '#d8481a', long: 1 }),
  it('char', 'cat', 'חתלתול', 'Kitty', 1, { animal: 'cat', fur: '#ffa24a' }),
  it('char', 'fox', 'שועלון', 'Foxy', 1, { animal: 'fox', fur: '#ff7a2a' }),
  it('char', 'bunny', 'ארנבונת', 'Bunny', 1, { animal: 'bunny', fur: '#f4f0f4' }),
  it('char', 'grandpa', 'סבא', 'Grandpa', 2, { skin: '#f2c3a0', hair: '#e8e8e8', beard: '#e8e8e8' }),
  it('char', 'panda', 'פנדה', 'Panda', 2, { animal: 'panda', fur: '#ffffff' }),
  it('char', 'penguin', 'פינגווין', 'Penguin', 2, { animal: 'penguin', fur: '#20263a' }),
  it('char', 'lion', 'אריה', 'Lion', 2, { animal: 'lion', fur: '#ffc24a' }),
  it('char', 'unicorn', 'חד־קרן', 'Unicorn', 3, { animal: 'unicorn', fur: '#ffffff' }),
  it('char', 'dragon', 'דרקון', 'Dragon', 3, { animal: 'dragon', fur: '#3ac86a' }),
  // hats
  it('hat', 'climb', 'קסדת טיפוס', 'Climbing helmet', 0, { free: 1 }), it('hat', 'cap', 'כובע מצחייה', 'Red cap', 0, { free: 1 }), it('hat', 'nohat', 'בלי כובע', 'No hat', 0, { free: 1 }),
  it('hat', 'beanie', 'כובע גרב', 'Beanie', 0), it('hat', 'chef', 'כובע שף', 'Chef hat', 0),
  it('hat', 'cowboy', 'כובע בוקרים', 'Cowboy hat', 1), it('hat', 'propeller', 'כובע פרופלור', 'Propeller cap', 1), it('hat', 'headphones', 'אוזניות', 'Headphones', 1), it('hat', 'flowers', 'זר פרחים', 'Flower crown', 1),
  it('hat', 'tophat', 'מגבעת', 'Top hat', 2), it('hat', 'wizard', 'כובע קוסם', 'Wizard hat', 2), it('hat', 'viking', 'קסדת ויקינג', 'Viking helmet', 2),
  it('hat', 'crown', 'כתר מלכותי', 'Royal crown', 3),
  // glasses
  it('glasses', 'noglasses', 'בלי משקפיים', 'No glasses', 0, { free: 1 }),
  it('glasses', 'round', 'משקפיים עגולים', 'Round glasses', 0), it('glasses', 'shades', 'משקפי שמש', 'Sunglasses', 0),
  it('glasses', 'star', 'משקפי כוכב', 'Star glasses', 1), it('glasses', 'heart', 'משקפי לב', 'Heart glasses', 1),
  it('glasses', 'visor', 'ויזור ניאון', 'Neon visor', 2), it('glasses', 'goggles', 'משקפי טייס', 'Pilot goggles', 2),
  it('glasses', 'gold', 'משקפי זהב', 'Gold shades', 3),
  // outfits
  it('outfit', 'classic', 'קלאסי', 'Classic', 0, { shirt: '#2a8aff', pants: '#2a3a6a', scarf: '#ffd24a', bag: 1, free: 1 }),
  it('outfit', 'sporty', 'ספורטיבי', 'Sporty', 0, { shirt: '#ff3a4a', pants: '#ffffff' }), it('outfit', 'pajama', 'פיג׳מה', 'Pajamas', 0, { shirt: '#9ad8ff', pants: '#9ad8ff', dots: '#ffffff' }),
  it('outfit', 'explorer', 'חוקר ג׳ונגל', 'Explorer', 1, { shirt: '#c8b07a', pants: '#7a6a4a', bag: 1 }), it('outfit', 'prince', 'נסיך', 'Prince', 1, { shirt: '#7a3ad8', pants: '#2a1a4a', cape: '#ffd24a' }), it('outfit', 'stripes', 'פסים', 'Stripes', 1, { shirt: '#ffffff', pants: '#2a3a6a', stripes: '#ff4a6a' }),
  it('outfit', 'ninja', 'נינג׳ה', 'Ninja', 2, { shirt: '#1a1a24', pants: '#1a1a24', scarf: '#e0302a' }), it('outfit', 'space', 'חליפת חלל', 'Space suit', 2, { shirt: '#f4f4f8', pants: '#f4f4f8', bag: 1, belt: '#ff8a2a' }), it('outfit', 'tux', 'חליפה חגיגית', 'Tuxedo', 2, { shirt: '#1a1a2a', pants: '#1a1a2a', bow: '#e0302a' }),
  it('outfit', 'hero', 'גיבור על', 'Superhero', 3, { shirt: '#2a5ae8', pants: '#e0302a', cape: '#e0302a', belt: '#ffd24a' }),
  // shoes
  it('shoes', 'white', 'סניקרס לבנות', 'White sneakers', 0, { c: '#ffffff', free: 1 }), it('shoes', 'red', 'סניקרס אדומות', 'Red sneakers', 0, { c: '#ff3a4a' }), it('shoes', 'neon', 'ניאון', 'Neon kicks', 0, { c: '#5aff6a', glow: 1 }),
  it('shoes', 'boots', 'מגפיים', 'Boots', 1, { c: '#7a4a2a', boot: 1 }), it('shoes', 'rainbow', 'קשת', 'Rainbow kicks', 2, { c: '#ff4a8a', c2: '#3ac8ff' }), it('shoes', 'goldshoe', 'נעלי זהב', 'Golden shoes', 3, { c: '#ffc82a', metal: 1 }),
  // gloves
  it('gloves', 'nogloves', 'בלי כפפות', 'No gloves', 0, { free: 1 }), it('gloves', 'whiteg', 'כפפות לבנות', 'White gloves', 0, { c: '#ffffff' }),
  it('gloves', 'mittens', 'כפפות צמר', 'Mittens', 1, { c: '#e0302a' }), it('gloves', 'boxing', 'כפפות אגרוף', 'Boxing gloves', 2, { c: '#e0302a', big: 1 }), it('gloves', 'goldg', 'כפפות זהב', 'Golden gloves', 3, { c: '#ffc82a', metal: 1 }),
];
export const BY = Object.fromEntries(ITEMS.map(i => [i.id, i]));
export const DEFAULT = { char: 'pengo', hat: 'climb', glasses: 'noglasses', outfit: 'classic', shoes: 'white', gloves: 'nogloves' };
export const price = i => i.d.free ? 0 : RAR[i.r].price;

const M = (c, o = {}) => std(c, Object.assign({ roughness: .5 }, o));
const gold = () => M('#ffc82a', { metalness: .85, roughness: .2, emissive: C('#7a4a00'), emissiveIntensity: .25 });
function stripeTex(a, b, dots) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); g.fillStyle = b; if (dots) for (let y = 8; y < 64; y += 16) for (let x = (y / 16 % 2) * 8 + 4; x < 64; x += 16) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); } else for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 8); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = THREE.SRGBColorSpace; return t; }

/* ---------- animal heads ---------- */
function animalHead(head, kind, fur, hr) {
  const furM = M(fur, { roughness: .8 }), dark = M('#1a1424', { roughness: .3 }), white = M('#ffffff', { roughness: .3 }), pink = M('#ff9ab0', { roughness: .5 });
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.x = rx; m.rotation.z = rz; head.add(m); return m; };
  const S = r => new THREE.SphereGeometry(r, 20, 14);
  const skull = add(S(hr * 1.08), furM, 0, 0, 0);
  const eye = (x, y, z, r = hr * .17) => { add(S(r), white, x, y, z, 1, 1.15, .7); add(S(r * .6), dark, x, y, z + r * .45); add(S(r * .2), white, x + r * .18, y + r * .25, z + r * .72); };
  const eyes = (y = hr * .12, gap = hr * .38, z = hr * .9) => { eye(-gap, y, z); eye(gap, y, z); };
  const cheeks = () => { for (const s of [-1, 1]) add(new THREE.CircleGeometry(hr * .14, 14), M('#ff7a8a', { transparent: true, opacity: .4 }), s * hr * .6, -hr * .2, hr * .86).lookAt(s * hr * 1.6, -hr * .4, hr * 2.6); };
  if (kind === 'bear' || kind === 'panda' || kind === 'lion') {
    const earM = kind === 'panda' ? dark : furM; for (const s of [-1, 1]) { add(S(hr * .32), earM, s * hr * .78, hr * .78, -hr * .05); add(S(hr * .17), kind === 'panda' ? dark : M('#e8b08a'), s * hr * .78, hr * .78, hr * .12, 1, 1, .4); }
    if (kind === 'panda') for (const s of [-1, 1]) add(S(hr * .26), dark, s * hr * .38, hr * .1, hr * .82, 1, 1.25, .5, 0, s * .5);
    add(S(hr * .42), M(kind === 'lion' ? '#ffe2a0' : '#f4dcc0'), 0, -hr * .25, hr * .78, 1.15, .8, .8); add(S(hr * .13), dark, 0, -hr * .14, hr * 1.12, 1.3, .9, 1);
    if (kind === 'lion') { const mane = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.05, hr * .32, 10, 22), M('#d8701a', { roughness: .9 })); mane.position.z = -hr * .15; head.add(mane); }
    eyes(hr * .14, hr * .38, hr * .93); cheeks();
  } else if (kind === 'cat' || kind === 'fox') {
    for (const s of [-1, 1]) { add(new THREE.ConeGeometry(hr * .33, hr * .6, 4), furM, s * hr * .62, hr * .95, 0, 1, 1, .6, 0, -s * .35); add(new THREE.ConeGeometry(hr * .18, hr * .34, 4), pink, s * hr * .62, hr * .92, hr * .1, 1, 1, .4, 0, -s * .35); }
    if (kind === 'fox') { add(S(hr * .55), white, 0, -hr * .3, hr * .55, 1.2, .8, 1); add(new THREE.ConeGeometry(hr * .3, hr * .6, 12), white, 0, -hr * .2, hr * 1.05, 1, 1, 1, Math.PI / 2); add(S(hr * .1), dark, 0, -hr * .2, hr * 1.36); }
    else { add(S(hr * .09), pink, 0, -hr * .12, hr * 1.06, 1.3, .9, 1); for (const s of [-1, 1]) for (const k of [-1, 1]) { const w = add(new THREE.CylinderGeometry(.005, .005, hr * .8, 4), dark, s * hr * .55, -hr * .2 + k * hr * .06, hr * .95, 1, 1, 1, 0, Math.PI / 2 + k * s * .12); } }
    eyes(hr * .12, hr * .38, hr * .93); cheeks();
  } else if (kind === 'bunny' || kind === 'unicorn') {
    if (kind === 'bunny') for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(hr * .17, hr * .9, 6, 12), furM, s * hr * .35, hr * 1.35, -hr * .05, 1, 1, .6, 0, -s * .18); add(new THREE.CapsuleGeometry(hr * .09, hr * .7, 6, 12), pink, s * hr * .35, hr * 1.35, hr * .04, 1, 1, .4, 0, -s * .18); }
    else { add(new THREE.ConeGeometry(hr * .16, hr * .9, 16), gold(), 0, hr * 1.3, hr * .3, 1, 1, 1, .3); const cols = ['#ff6a9a', '#ffb02a', '#5ad8ff', '#b45aff']; cols.forEach((c, i) => add(S(hr * .3), M(c), 0, hr * (.9 - i * .35), -hr * (.75 + i * .08), .8, 1, 1)); for (const s of [-1, 1]) add(new THREE.ConeGeometry(hr * .16, hr * .4, 8), furM, s * hr * .55, hr * .95, -hr * .1, 1, 1, .6, 0, -s * .3); add(S(hr * .45), M('#ffe8f4'), 0, -hr * .3, hr * .75, 1.1, .8, .9); }
    add(S(hr * .08), pink, 0, -hr * .14, hr * 1.08, 1.3, .9, 1); eyes(hr * .14, hr * .38, hr * .93); cheeks();
  } else if (kind === 'frog') {
    skull.scale.set(1.2, .85, 1); for (const s of [-1, 1]) { add(S(hr * .36), furM, s * hr * .48, hr * .7, hr * .3); eye(s * hr * .48, hr * .78, hr * .58, hr * .24); }
    const sm = new THREE.Mesh(new THREE.TorusGeometry(hr * .55, hr * .05, 6, 20, Math.PI), dark); sm.rotation.z = Math.PI; sm.position.set(0, -hr * .05, hr * .93); sm.scale.y = .5; head.add(sm); cheeks();
  } else if (kind === 'penguin') {
    add(S(hr * .85), white, 0, -hr * .1, hr * .35, 1, 1, .85); add(new THREE.ConeGeometry(hr * .2, hr * .45, 12), M('#ff9a2a'), 0, -hr * .18, hr * 1.12, 1, .7, 1, Math.PI / 2); eyes(hr * .18, hr * .34, hr * .95); cheeks();
  } else if (kind === 'dragon') {
    add(S(hr * .55), M('#a8f0b8'), 0, -hr * .3, hr * .7, 1.2, .75, 1); for (const s of [-1, 1]) { add(new THREE.ConeGeometry(hr * .14, hr * .6, 10), M('#ffd24a'), s * hr * .45, hr * 1.05, -hr * .1, 1, 1, 1, -.3, -s * .3); add(S(hr * .05), dark, s * hr * .16, -hr * .15, hr * 1.1); }
    for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(hr * .12, hr * .3, 4), M('#ff7a2a'), 0, hr * (1 - i * .35), -hr * (.85 + i * .1), 1, 1, 1, -1.2 - i * .2);
    eyes(hr * .2, hr * .38, hr * .88); cheeks();
  }
}

/* ---------- hats / glasses ---------- */
function addHat(head, k, hr) {
  const add = (geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.rotation.z = rz; head.add(m); return m; };
  if (k === 'climb') { const red = M('#ff4a2a', { roughness: .35, clearcoat: 1 }); const dome = add(new THREE.SphereGeometry(hr * 1.13, 28, 16, 0, Math.PI * 2, 0, Math.PI * .48), red, 0, hr * .2, -hr * .02, -.12); dome.scale.set(1, .95, 1.05);
    add(new THREE.TorusGeometry(hr * 1.1, hr * .05, 8, 30), M('#2a2a36', { roughness: .5 }), 0, hr * .24, -hr * .02, Math.PI / 2 - .12);
    for (const x of [-.32, 0, .32]) add(new THREE.BoxGeometry(hr * .12, hr * .08, hr * 1.6), M('#ffd24a', { roughness: .4 }), x * hr * 1.2, hr * (1.2 - Math.abs(x) * .25), -hr * .05, -.12);
    const lamp = add(new THREE.CylinderGeometry(hr * .17, hr * .2, hr * .18, 16), M('#3a3a46', { metalness: .5, roughness: .3 }), 0, hr * .66, hr * 1.0, Math.PI / 2 - .35);
    add(new THREE.CircleGeometry(hr * .14, 16), new THREE.MeshBasicMaterial({ color: '#fff6c8' }), 0, hr * .69, hr * 1.1, -.35);
  }
  if (k === 'beanie') { const m = M('#3ac8a8', { roughness: .95 }); add(new THREE.SphereGeometry(hr * 1.1, 24, 14, 0, Math.PI * 2, 0, Math.PI * .5), m, 0, hr * .05, 0, -.15); add(new THREE.TorusGeometry(hr * 1.02, hr * .1, 8, 28), M('#ffffff', { roughness: .95 }), 0, hr * .1, -hr * .05, Math.PI / 2 - .15); add(new THREE.SphereGeometry(hr * .22, 12, 10), M('#ffffff', { roughness: 1 }), 0, hr * 1.15, -hr * .12); }
  if (k === 'chef') { const w = M('#ffffff', { roughness: .8 }); add(new THREE.CylinderGeometry(hr * .8, hr * .8, hr * .5, 20), w, 0, hr * .95, 0); for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(hr * .38, 12, 10), w, Math.cos(i / 5 * 6.28) * hr * .45, hr * 1.35, Math.sin(i / 5 * 6.28) * hr * .45); }
  if (k === 'cowboy') { const m = M('#a8703a', { roughness: .8 }); add(new THREE.CylinderGeometry(hr * 1.7, hr * 1.7, hr * .08, 28), m, 0, hr * .72, 0, -.1); add(new THREE.CylinderGeometry(hr * .62, hr * .75, hr * .65, 20), m, 0, hr * 1.05, -hr * .05, -.1); add(new THREE.TorusGeometry(hr * .72, hr * .06, 6, 24), M('#3a2010'), 0, hr * .82, -hr * .02, Math.PI / 2 - .1); }
  if (k === 'propeller') { add(new THREE.SphereGeometry(hr * 1.08, 24, 14, 0, Math.PI * 2, 0, Math.PI * .5), M('#ffd24a'), 0, 0, 0, -.2); add(new THREE.CylinderGeometry(hr * .7, hr * .7, .025, 20, 1, false, -Math.PI / 2, Math.PI), M('#3a7aff'), 0, hr * .32, hr * .55); add(new THREE.CylinderGeometry(.02, .02, hr * .4, 8), M('#888'), 0, hr * 1.2, -hr * .2); const p = add(new THREE.BoxGeometry(hr * 1.6, .02, hr * .25), M('#ff3a4a'), 0, hr * 1.42, -hr * .2); p.userData.spin = 1; }
  if (k === 'headphones') { const m = M('#2a2a3a', { metalness: .3 }); const band = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.12, hr * .07, 8, 24, Math.PI), m); band.position.y = hr * .1; head.add(band); for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(hr * .32, hr * .32, hr * .2, 18), M('#ff4a8a'), s * hr * 1.08, hr * .05, 0, 0, Math.PI / 2); } }
  if (k === 'flowers') { const cols = ['#ff6a9a', '#ffd24a', '#ffffff', '#b45aff', '#ff8a3a']; add(new THREE.TorusGeometry(hr * .95, hr * .06, 6, 24), M('#4aa83a'), 0, hr * .62, 0, Math.PI / 2 - .2); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; add(new THREE.SphereGeometry(hr * .16, 10, 8), M(cols[i % 5]), Math.sin(a) * hr * .95, hr * .62 + Math.cos(a) * hr * .19, Math.cos(a) * hr * .95); } }
  if (k === 'tophat') { const m = M('#1a1a24', { roughness: .4 }); add(new THREE.CylinderGeometry(hr * 1.15, hr * 1.15, hr * .06, 28), m, 0, hr * .8, 0); add(new THREE.CylinderGeometry(hr * .65, hr * .65, hr * 1, 24), m, 0, hr * 1.3, 0); add(new THREE.CylinderGeometry(hr * .67, hr * .67, hr * .18, 24), M('#e0302a'), 0, hr * .95, 0); }
  if (k === 'wizard') { const m = M('#4a2ac8', { roughness: .6 }); add(new THREE.CylinderGeometry(hr * 1.4, hr * 1.4, hr * .06, 28), m, 0, hr * .75, 0); const c = add(new THREE.ConeGeometry(hr * .8, hr * 1.9, 24), m, 0, hr * 1.7, -hr * .1, -.15); for (let i = 0; i < 5; i++) add(new THREE.OctahedronGeometry(hr * .1, 0), M('#ffd24a', { emissive: C('#ffb000'), emissiveIntensity: .6 }), Math.sin(i * 2) * hr * .5, hr * (1.1 + i * .25), hr * .45 - i * hr * .08); }
  if (k === 'viking') { const m = M('#a8b0c0', { metalness: .7, roughness: .3 }); add(new THREE.SphereGeometry(hr * 1.1, 24, 14, 0, Math.PI * 2, 0, Math.PI * .5), m, 0, hr * .05, 0, -.05); add(new THREE.TorusGeometry(hr * 1.05, hr * .08, 8, 28), M('#c8903a', { metalness: .6 }), 0, hr * .12, 0, Math.PI / 2); for (const s of [-1, 1]) add(new THREE.ConeGeometry(hr * .16, hr * .8, 12), M('#fff4e0'), s * hr * 1.05, hr * .75, 0, 0, -s * .7); }
  if (k === 'crown') { const g = gold(); add(new THREE.CylinderGeometry(hr * .78, hr * .72, hr * .4, 24, 1, true), g, 0, hr * 1.05, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; add(new THREE.ConeGeometry(hr * .14, hr * .36, 6), g, Math.sin(a) * hr * .75, hr * 1.4, Math.cos(a) * hr * .75); add(new THREE.SphereGeometry(hr * .08, 10, 8), M(['#e0302a', '#3a7aff', '#3ac86a'][i % 3], { roughness: .1 }), Math.sin(a) * hr * .78, hr * 1.05, Math.cos(a) * hr * .78); } }
}
function addGlasses(head, k, hr) {
  const z = hr * 1.0, y = hr * .14; const frame = k === 'gold' ? gold() : M(k === 'shades' ? '#1a1a24' : k === 'heart' ? '#ff3a7a' : k === 'star' ? '#ffd24a' : k === 'visor' ? '#3a3a4a' : '#2a2a3a', { metalness: .3 });
  const lens = c => new THREE.MeshPhysicalMaterial({ color: C(c), roughness: .05, metalness: .2, transparent: true, opacity: .75, emissive: C(k === 'visor' ? c : '#000000'), emissiveIntensity: k === 'visor' ? .8 : 0 });
  const add = (geo, mat, x, yy, zz, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, yy, zz); m.rotation.z = rz; head.add(m); return m; };
  if (k === 'visor') { const v = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.06, hr * 1.06, hr * .32, 28, 1, true, -1.1, 2.2), lens('#3affd8')); v.position.y = y; head.add(v); return; }
  if (k === 'goggles') { add(new THREE.TorusGeometry(hr * 1.06, hr * .06, 6, 28), M('#5a3a1a'), 0, y + hr * .25, 0).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const r = add(new THREE.TorusGeometry(hr * .22, hr * .07, 8, 20), M('#c8903a', { metalness: .7 }), s * hr * .38, y + hr * .25, z * .95); add(new THREE.CircleGeometry(hr * .2, 18), lens('#7ad8ff'), s * hr * .38, y + hr * .25, z * .97); } return; }
  for (const s of [-1, 1]) {
    if (k === 'heart' || k === 'star') { const sh = new THREE.Shape(); if (k === 'heart') { sh.moveTo(0, -.9); sh.bezierCurveTo(-1.2, -.1, -.9, .9, 0, .4); sh.bezierCurveTo(.9, .9, 1.2, -.1, 0, -.9); } else { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + Math.PI / 2, r = i % 2 ? .45 : 1; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } } const g = new THREE.ShapeGeometry(sh); g.scale(hr * .26, hr * .26, 1); add(g, lens(k === 'heart' ? '#ff4a8a' : '#ffd24a'), s * hr * .38, y, z); const g2 = new THREE.ShapeGeometry(sh); g2.scale(hr * .31, hr * .31, 1); add(g2, frame, s * hr * .38, y, z - .005); }
    else { add(new THREE.TorusGeometry(hr * .21, hr * .035, 8, 22), frame, s * hr * .38, y, z); add(new THREE.CircleGeometry(hr * .2, 20), lens(k === 'round' ? '#e8f4ff' : k === 'gold' ? '#3a2a10' : '#14141c'), s * hr * .38, y, z - .003); }
  }
  add(new THREE.BoxGeometry(hr * .32, hr * .04, hr * .04), frame, 0, y + hr * .02, z);
}

/* ---------- build a whole character from a look ---------- */
export function buildLook(look) {
  const ch = BY[look.char] || BY.hopper, of = BY[look.outfit] || BY.classic, sh = BY[look.shoes] || BY.white, gl = BY[look.gloves] || BY.nogloves;
  if (ch.d.pengo) return buildPengo(look);
  const animal = ch.d.animal, fur = ch.d.fur;
  const P = cutie({ skin: animal ? fur : ch.d.skin, hair: animal ? null : ch.d.hair, long: ch.d.long, bun: ch.d.bun, beard: ch.d.beard, cap: !animal && look.hat === 'cap' ? '#ff5a3a' : null, shirt: of.d.shirt, pants: of.d.pants, shoe: sh.d.c, eye: '#1a1424' });
  const hr = .3, head = P.head;
  if (animal) { for (const c of [...head.children]) c.visible = false; animalHead(head, animal, fur, hr); if (look.hat === 'cap') addCapOn(head, hr); }
  if (look.hat && !['cap', 'nohat'].includes(look.hat)) addHat(head, look.hat, hr);
  if (look.glasses && look.glasses !== 'noglasses') addGlasses(head, look.glasses, hr);
  // outfit extras
  const body = P.body; if (of.d.stripes || of.d.dots) { body.material = body.material.clone(); body.material.map = stripeTex(of.d.shirt, of.d.stripes || of.d.dots, !!of.d.dots); body.material.color = C('#ffffff'); body.material.needsUpdate = true; }
  if (of.d.scarf) { const sc = new THREE.Mesh(new THREE.TorusGeometry(.15, .055, 8, 20), M(of.d.scarf, { roughness: .8 })); sc.rotation.x = Math.PI / 2; sc.position.y = .93; P.g.add(sc); const tail = new THREE.Mesh(new THREE.BoxGeometry(.09, .26, .04), sc.material); tail.position.set(.08, .8, -.17); tail.rotation.z = .3; P.g.add(tail); P.tail = tail; }
  if (of.d.bag) { const bp = new THREE.Mesh(new THREE.BoxGeometry(.32, .36, .16), M(look.outfit === 'space' ? '#c8ccd8' : '#7a4a2a', { roughness: .8 })); bp.position.set(0, .66, -.24); P.g.add(bp); }
  if (of.d.cape) { const cp = new THREE.Mesh(new THREE.PlaneGeometry(.5, .62, 4, 6), M(of.d.cape, { side: THREE.DoubleSide, roughness: .6 })); const pos = cp.geometry.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, -Math.abs(pos.getX(i)) * .25 - (pos.getY(i) < 0 ? -pos.getY(i) * .3 : 0)); cp.geometry.computeVertexNormals(); cp.position.set(0, .6, -.25); P.g.add(cp); P.cape = cp; }
  if (of.d.belt) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.245, .245, .07, 24), M(of.d.belt, { metalness: .4 })); b.position.y = .45; P.g.add(b); }
  if (of.d.bow) { for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(.05, .1, 4), M(of.d.bow)); w.rotation.z = s * Math.PI / 2; w.position.set(s * .05, .88, .2); P.g.add(w); } }
  // shoes
  P.legs.forEach((l, i) => { const s = l.children[1]; if (!s) return; s.material = M(sh.d.c2 && i ? sh.d.c2 : sh.d.c, sh.d.metal ? { metalness: .85, roughness: .2 } : sh.d.glow ? { emissive: C(sh.d.c), emissiveIntensity: .6 } : {}); if (sh.d.boot) { s.scale.set(1.1, 1.1, 1.4); const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .16, 12), s.material); cuff.position.y = -.25; l.add(cuff); } });
  // gloves
  if (gl.d.c) P.arms.forEach(a => { const h = a.children[1]; h.material = M(gl.d.c, gl.d.metal ? { metalness: .85, roughness: .2 } : { roughness: .7 }); if (gl.d.big) h.scale.setScalar(1.6); });
  if (!P.tail) { P.tail = new THREE.Group(); P.g.add(P.tail); }
  return P;
}
/* ---------- Pengo the Climber: the hero penguin mountaineer ---------- */
function buildPengo(look) {
  const ink = '#1e2438', P = cutie({ skin: ink, hair: null, shirt: ink, pants: ink, shoe: '#ff9a2a', eye: '#1a1424' });
  const hr = .3, head = P.head, g = P.g, inkM = M(ink, { roughness: .55, sheen: .5, sheenColor: C('#6a7aa8') }), whiteM = M('#fbfbff', { roughness: .5 }), orange = M('#ff9a2a', { roughness: .45 });
  for (const c of g.children) if (c.isMesh && c !== P.body && [.935, .66, .78].some(y => Math.abs(c.position.y - y) < .01)) c.visible = false;
  // chubby egg body with a white belly
  P.body.geometry = new THREE.SphereGeometry(.3, 28, 20); P.body.material = inkM; P.body.scale.set(1, 1.3, .95); P.body.position.y = .48;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(.25, 24, 18), whiteM); belly.scale.set(.9, 1.2, .72); belly.position.set(0, .45, .15); g.add(belly);
  // head: penguin face + bigger, sits on the body
  for (const c of [...head.children]) c.visible = false; animalHead(head, 'penguin', ink, hr); { const sk = head.children.find(c => c.visible); head.children.forEach(c => { if (c.visible && c !== sk) c.position.z += hr * .09; }); } head.position.y = .97; head.scale.setScalar(1.08);
  head.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === C(ink).getHexString()) o.material = inkM; });
  // flippers instead of arms
  P.arms.forEach((a, i) => { a.children.forEach(c => c.visible = false); const f = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), inkM); f.scale.set(.38, 1.75, .95); f.position.set((i ? 1 : -1) * .03, -.17, 0); a.add(f); a.position.set((i ? 1 : -1) * .29, .7, 0); });
  // webbed orange feet
  P.legs.forEach(l => { l.children[0].visible = false; const ft = l.children[1]; ft.material = orange; ft.scale.set(1.2, .42, 1.7); ft.position.set(0, -.28, .08); l.position.y = .36; });
  // striped scarf with a flappy tail
  const sc = new THREE.Mesh(new THREE.TorusGeometry(.265, .062, 10, 28), M('#ff3a4a', { roughness: .85 })); sc.rotation.x = Math.PI / 2; sc.position.y = .7; g.add(sc);
  for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.TorusGeometry(.265, .064, 6, 24, .5), M('#ffffff', { roughness: .85 })); st.rotation.x = Math.PI / 2; st.rotation.z = k * 2.1; st.position.y = .7; g.add(st); }
  const tail = new THREE.Group(); tail.position.set(.12, .69, -.24); const tl = new THREE.Mesh(new THREE.BoxGeometry(.1, .3, .045), sc.material); tl.position.y = -.15; tail.add(tl); const tw = new THREE.Mesh(new THREE.BoxGeometry(.1, .05, .047), M('#ffffff', { roughness: .85 })); tw.position.y = -.22; tail.add(tw); tail.rotation.z = .25; g.add(tail); P.tail = tail;
  // backpack, coiled rope and an ice axe
  const bp = new THREE.Mesh(new THREE.BoxGeometry(.34, .38, .17), M('#2a8a5a', { roughness: .8 })); bp.position.set(0, .54, -.3); g.add(bp);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(.36, .1, .19), M('#1f6a44', { roughness: .8 })); lid.position.set(0, .74, -.3); g.add(lid);
  const rope = new THREE.Mesh(new THREE.TorusGeometry(.13, .035, 8, 22), M('#ffb02a', { roughness: .9 })); rope.position.set(0, .5, -.42); g.add(rope);
  const axe = new THREE.Group(); const hd = new THREE.Mesh(new THREE.CylinderGeometry(.018, .022, .62, 8), M('#8a5a2a', { roughness: .7 })); axe.add(hd); const pick = new THREE.Mesh(new THREE.BoxGeometry(.24, .05, .035), M('#c8d0dc', { metalness: .85, roughness: .25 })); pick.position.y = .3; axe.add(pick); const tip = new THREE.Mesh(new THREE.ConeGeometry(.03, .12, 6), pick.material); tip.rotation.z = -Math.PI / 2; tip.position.set(.17, .29, 0); axe.add(tip);
  axe.position.set(.12, .62, -.4); axe.rotation.z = -.55; g.add(axe);
  // headgear
  const hat = look.hat || 'climb'; if (hat === 'cap') addCapOn(head, hr); else if (hat !== 'nohat') addHat(head, hat, hr);
  if (look.glasses && look.glasses !== 'noglasses') addGlasses(head, look.glasses, hr);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  P.setMood = m => { P.mood = m; };
  return P;
}
function addCapOn(head, hr) { const m = M('#ff5a3a'); const c = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.12, 24, 14, 0, Math.PI * 2, 0, Math.PI * .42), m); c.position.y = hr * .12; c.rotation.x = -.2; head.add(c); const v = new THREE.Mesh(new THREE.CylinderGeometry(hr * .7, hr * .7, .025, 20, 1, false, -Math.PI / 2, Math.PI), m); v.position.set(0, hr * .45, hr * .6); head.add(v); }

/* ---------- thumbnails (separate tiny renderer, cached) ---------- */
let TR = null; const TC = {};
export function thumb(look, focus = 'body') {
  const key = JSON.stringify(look) + focus; if (TC[key]) return TC[key];
  if (!TR) { const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(220, 280); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x8a9ab0, 2.2)); const d = new THREE.DirectionalLight(0xffffff, 2.4); d.position.set(2, 4, 5); sc.add(d); const d2 = new THREE.DirectionalLight(0xbfe0ff, 1.2); d2.position.set(-3, 2, -2); sc.add(d2); const cam = new THREE.PerspectiveCamera(30, 220 / 280, .1, 50); TR = { r, sc, cam }; }
  const P = buildLook(look); P.g.rotation.y = -.35; TR.sc.add(P.g);
  if (focus === 'head') { TR.cam.position.set(0, 1.2, 2.4); TR.cam.lookAt(0, 1.18, 0); } else if (focus === 'feet') { TR.cam.position.set(0, .45, 2.4); TR.cam.lookAt(0, .32, 0); } else if (focus === 'hands') { TR.cam.position.set(0, .7, 2.6); TR.cam.lookAt(0, .55, 0); } else { TR.cam.position.set(0, .95, 3.5); TR.cam.lookAt(0, .74, 0); }
  TR.r.render(TR.sc, TR.cam); const url = TR.r.domElement.toDataURL('image/png'); TR.sc.remove(P.g); P.g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  return TC[key] = url;
}
