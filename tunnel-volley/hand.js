/* The player's hand, built in code: no model files.
 *
 * A right hand with its back to the camera. Each finger is three tapered
 * phalanges that bulge at the joints, on a palm shaped like a palm (wider at
 * the knuckles, padded at the thumb and the heel), with glossy nails and
 * knuckle bumps on the back. Skin is a physical material with a soft sheen,
 * a procedural pore texture and a redder tint at the joints and fingertips.
 * The forearm tapers from the elbow to the wrist inside a rolled sleeve.
 *
 * For tennis the same hand closes round the grip of a racket.
 */
import * as THREE from 'three';

export const SKINS = [0xf2c9a6, 0xe0a37c, 0xc0825a, 0x8a5636, 0x5a3622];

/* ------------------------------------------------------------- textures */

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Tileable value noise on an n x n grid, sampled at (x, y) in 0..1.
function valueNoise(n, seed) {
  const r = rng(seed), g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const at = (x, y) => g[((y % n + n) % n) * n + ((x % n + n) % n)];
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x * n, fy = y * n, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = s(fx - x0), ty = s(fy - y0);
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}

let skinTex = null;
function skinTextures() {
  if (skinTex) return skinTex;
  const N = 256, r = rng(11);
  const n1 = valueNoise(8, 3), n2 = valueNoise(32, 5), n3 = valueNoise(96, 7);
  const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N;
    h[y * N + x] = n1(u, v) * 0.5 + n2(u, v) * 0.35 + n3(u, v) * 0.25;
  }
  // Pores: small soft dents scattered over the skin.
  for (let i = 0; i < 1400; i++) {
    const cx = r() * N, cy = r() * N, rad = 0.8 + r() * 1.4, dep = 0.25 + r() * 0.35;
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
      const d = Math.hypot(x, y) / rad;
      if (d > 1) continue;
      const px = ((Math.round(cx) + x) % N + N) % N, py = ((Math.round(cy) + y) % N + N) % N;
      h[py * N + px] -= dep * (1 - d * d);
    }
  }
  const nc = document.createElement('canvas'), rc = document.createElement('canvas');
  nc.width = nc.height = rc.width = rc.height = N;
  const ng = nc.getContext('2d'), rg = rc.getContext('2d');
  const ni = ng.createImageData(N, N), ri = rg.createImageData(N, N);
  const H = (x, y) => h[((y % N + N) % N) * N + ((x % N + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 2.2, dy = (H(x, y + 1) - H(x, y - 1)) * 2.2;
    const l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    ni.data[i] = (-dx / l * 0.5 + 0.5) * 255; ni.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; ni.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; ni.data[i + 3] = 255;
    const rough = 150 + (H(x, y) - 0.5) * 60;
    ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = Math.max(90, Math.min(220, rough)); ri.data[i + 3] = 255;
  }
  ng.putImageData(ni, 0, 0); rg.putImageData(ri, 0, 0);
  const normal = new THREE.CanvasTexture(nc), rough = new THREE.CanvasTexture(rc);
  for (const t of [normal, rough]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); }
  skinTex = { normal, rough };
  return skinTex;
}

function stripeTexture(a, b, stripes, angle) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = a; g.fillRect(0, 0, 64, 64);
  g.save(); g.translate(32, 32); g.rotate(angle); g.fillStyle = b;
  for (let i = -6; i < 6; i++) g.fillRect(-64, i * 64 / stripes, 128, 64 / stripes / 2);
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------------------------------------- geometry */

const bump = (t, at, w) => Math.exp(-(((t - at) / w) ** 2));

// Paint vertex colours: white skin, warmer where `warm(y)` is high.
function tint(geo, warm) {
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = Math.min(1, Math.max(0, warm(p.getX(i), p.getY(i), p.getZ(i))));
    col[i * 3] = 1 - 0.02 * k; col[i * 3 + 1] = 1 - 0.16 * k; col[i * 3 + 2] = 1 - 0.18 * k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

// One finger bone: rounded at both ends, tapered, swelling at the joints,
// slightly flattened front to back. Runs from y = 0 to y = len.
const phalanxCache = new Map();
function phalanx(len, r0, r1, tip) {
  const k = [len, r0, r1, tip].map((v) => (+v).toFixed(3)).join();
  if (phalanxCache.has(k)) return phalanxCache.get(k);
  const pts = [];
  const cap0 = r0 * 0.75, cap1 = tip ? r1 * 1.05 : r1 * 0.8;
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r0, Math.sin(a) * cap0)); }
  for (let i = 1; i < 14; i++) {
    const t = i / 14;
    const r = (r0 + (r1 - r0) * t) * (1 + 0.07 * bump(t, 0, 0.16) + 0.05 * bump(t, 1, 0.16) - 0.045 * bump(t, 0.5, 0.25));
    pts.push(new THREE.Vector2(r, t * len));
  }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r1 * (tip ? 0.96 : 1), len + Math.sin(a) * cap1)); }
  const g = new THREE.LatheGeometry(pts, 18);
  g.scale(1, 1, 0.84);
  tint(g, (x, y) => 0.75 * bump(y / len, 0, 0.18) + 0.6 * bump(y / len, 1, 0.2) + (tip ? 0.5 * Math.max(0, y / len - 0.6) : 0));
  g.computeVertexNormals();
  phalanxCache.set(k, g);
  return g;
}

// The palm: a rounded block, wider and thinner at the knuckles, narrowing to
// the wrist, its back gently domed and its front cupped.
function palmGeo() {
  const g = new THREE.SphereGeometry(1, 44, 30);
  const p = g.attributes.position;
  const pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    x = pw(x, 0.42); y = pw(y, 0.5); z = pw(z, 0.85);
    const ty = (y + 1) / 2;                 // 0 at the wrist, 1 at the knuckles
    x *= 0.78 + 0.22 * ty;
    z *= z > 0 ? 0.8 + 0.1 * (1 - x * x) : 1.0 - 0.25 * (1 - x * x) * ty;
    p.setXYZ(i, x * 0.235, y * 0.25, z * 0.085);
  }
  tint(g, (x, y, z) => (z > 0.03 ? 0.6 * bump(y, 0.22, 0.05) : 0) + (z < 0 ? 0.25 : 0));
  g.computeVertexNormals();
  return g;
}

function blob(rx, ry, rz) {
  const g = new THREE.SphereGeometry(1, 20, 14);
  g.scale(rx, ry, rz);
  tint(g, () => 0.35);
  return g;
}

/* ---------------------------------------------------------------- hand */

// x, y of the knuckle, splay, radius at the base, radius at the tip, bone lengths
const FINGERS = [
  [-0.163, 0.205, 0.07, 0.052, 0.042, [0.17, 0.104, 0.082]],
  [-0.055, 0.226, 0.012, 0.054, 0.044, [0.186, 0.116, 0.086]],
  [0.055, 0.214, -0.05, 0.05, 0.041, [0.176, 0.11, 0.082]],
  [0.158, 0.18, -0.13, 0.043, 0.036, [0.136, 0.086, 0.07]],
];
const HAND_SCALE = 1.2;

export function makeHand(scene, side) {
  const tex = skinTextures();
  const skin = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.58, metalness: 0, sheen: 0.7, sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xff9a80), clearcoat: 0.06, clearcoatRoughness: 0.6,
    normalMap: tex.normal, normalScale: new THREE.Vector2(0.2, 0.2), roughnessMap: tex.rough, fog: false,
  });
  const nail = new THREE.MeshPhysicalMaterial({ color: 0xf4d6cf, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, fog: false });
  const sleeve = new THREE.MeshStandardMaterial({ roughness: 0.9, map: stripeTexture('#ffffff', '#e6e6e6', 10, 0.2), fog: false });
  const cuff = new THREE.MeshStandardMaterial({ roughness: 0.7, fog: false });
  const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x35e0ff, roughness: 0.3, metalness: 0.5, clearcoat: 0.8, fog: false });
  const gripMat = new THREE.MeshStandardMaterial({ map: stripeTexture('#1a1d24', '#2e333f', 6, 0.9), roughness: 0.85, fog: false });

  const root = new THREE.Group();        // the hand's place in the world
  const hand = new THREE.Group();        // turned and posed inside it
  hand.scale.setScalar(HAND_SCALE);
  root.add(hand);

  const palm = new THREE.Mesh(palmGeo(), skin);
  palm.position.y = -0.03;
  hand.add(palm);
  // Pads of muscle: the ball of the thumb and the heel of the hand.
  const thenar = new THREE.Mesh(blob(0.1, 0.13, 0.065), skin);
  thenar.position.set(-0.13, -0.11, -0.035); thenar.rotation.z = 0.35;
  const heel = new THREE.Mesh(blob(0.09, 0.1, 0.055), skin);
  heel.position.set(0.14, -0.13, -0.03);
  hand.add(thenar, heel);
  // Knuckle bumps on the back.
  for (const [x, y, , r] of FINGERS) {
    const k = new THREE.Mesh(blob(r * 0.95, r * 0.8, r * 0.7), skin);
    k.position.set(x, y - 0.02, 0.045);
    hand.add(k);
  }
  // Wrist, narrowing into the forearm.
  const wristPts = [new THREE.Vector2(0, 0.02), new THREE.Vector2(0.12, 0.015)];
  for (let i = 0; i <= 10; i++) { const t = i / 10; wristPts.push(new THREE.Vector2(0.155 - 0.025 * Math.sin(t * Math.PI), -t * 0.2)); }
  wristPts.push(new THREE.Vector2(0.1, -0.22), new THREE.Vector2(0, -0.23));
  const wristGeo = new THREE.LatheGeometry(wristPts, 20);
  wristGeo.scale(1, 1, 0.62);
  tint(wristGeo, () => 0.1);
  const wrist = new THREE.Mesh(wristGeo, skin);
  wrist.position.y = -0.2;
  hand.add(wrist);

  const chain = (parent, x, y, z, rot, r0, r1, lens) => {
    const base = new THREE.Group();
    base.position.set(x, y, z);
    base.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(base);
    const joints = [];
    let at = base;
    lens.forEach((len, i) => {
      const j = new THREE.Group();
      if (i > 0) j.position.y = lens[i - 1];
      at.add(j);
      joints.push(j);
      const ra = r0 + (r1 - r0) * (i / lens.length), rb = r0 + (r1 - r0) * ((i + 1) / lens.length);
      const tip = i === lens.length - 1;
      j.add(new THREE.Mesh(phalanx(len, ra, rb, tip), skin));
      if (tip) {
        const n = new THREE.Mesh(blob(rb * 0.82, len * 0.4, rb * 0.24), nail);
        n.position.set(0, len * 0.66, rb * 0.72);
        n.rotation.x = -0.12;
        j.add(n);
      }
      at = j;
    });
    return joints;
  };
  const fingers = FINGERS.map(([x, y, splay, r0, r1, lens]) => chain(hand, x, y, 0, [0, 0, splay], r0, r1, lens));
  const thumb = chain(hand, -0.175, -0.13, -0.02, [-0.2, -0.75, 0.82], 0.064, 0.048, [0.15, 0.11, 0.088]);

  // Forearm and sleeve: a separate object, aimed back at the shoulder each frame.
  const arm = new THREE.Group();
  // Closed at the wrist end, so you never see into the tube.
  const forePts = [new THREE.Vector2(0, 0.06), new THREE.Vector2(0.07, 0.05), new THREE.Vector2(0.11, 0.03)];
  for (let i = 0; i <= 16; i++) { const t = i / 16; forePts.push(new THREE.Vector2(0.125 + 0.07 * Math.sin(Math.min(1, t * 1.4) * Math.PI / 2) * (1 - 0.3 * t), -t * 1.5)); }
  const foreGeo = new THREE.LatheGeometry(forePts, 22);
  foreGeo.scale(1, 1, 0.78);
  tint(foreGeo, () => 0.05);
  arm.add(new THREE.Mesh(foreGeo, skin));
  const slv = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.2, 24, 1, true), sleeve);
  slv.position.y = -1.75;
  const roll = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 28), cuff);
  roll.rotation.x = Math.PI / 2; roll.position.y = -0.66;
  arm.add(slv, roll);
  arm.scale.setScalar(HAND_SCALE);

  // Racket for tennis, held at the grip. Its head centre is at headY.
  const racket = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.031, 0.34, 8), gripMat);
  handle.position.y = 0;
  const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 8), frameMat);
  butt.position.y = -0.18;
  const headY = 0.62;
  const head = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.017, 10, 48), frameMat);
  head.scale.set(1, 1.24, 1); head.position.y = headY;
  const throatL = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.3, 8), frameMat);
  throatL.position.set(-0.075, 0.25, 0); throatL.rotation.z = -0.42;
  const throatR = throatL.clone(); throatR.position.x = 0.075; throatR.rotation.z = 0.42;
  const sc = document.createElement('canvas');
  sc.width = sc.height = 128;
  const sg = sc.getContext('2d');
  sg.strokeStyle = 'rgba(240,250,255,0.85)'; sg.lineWidth = 1.4;
  for (let i = 4; i < 128; i += 9) { sg.beginPath(); sg.moveTo(i, 0); sg.lineTo(i, 128); sg.stroke(); sg.beginPath(); sg.moveTo(0, i); sg.lineTo(128, i); sg.stroke(); }
  const stringTex = new THREE.CanvasTexture(sc);
  const strings = new THREE.Mesh(new THREE.CircleGeometry(0.262, 40), new THREE.MeshBasicMaterial({ map: stringTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  strings.scale.set(1, 1.24, 1); strings.position.y = headY;
  racket.add(handle, butt, head, throatL, throatR, strings);
  racket.visible = false;
  hand.add(racket);

  scene.add(root, arm);
  return {
    side, root, hand, arm, fingers, thumb, racket, headY, skin, nail, sleeve, cuff, frameMat,
    mats: [skin, nail, sleeve, cuff, frameMat, gripMat], punch: 0, flash: 0, robot: false, tennis: false,
  };
}

// Dress a hand: a skin tone and a sleeve colour, or the robot's metal.
export function dressHand(h, look, sleeveColor, accent) {
  h.robot = look === 'robot';
  if (h.robot) {
    h.skin.color.set(0xb7bfcd); h.skin.metalness = 0.9; h.skin.roughness = 0.28; h.skin.sheen = 0;
    h.skin.emissive.set(0x0c0f16); h.skin.normalScale.set(0.05, 0.05);
    h.nail.color.set(0xff6a5a); h.nail.emissive.set(0xff3020); h.nail.emissiveIntensity = 1.2;
    h.sleeve.color.set(0x2a2f3a); h.cuff.color.set(0xff6a5a);
  } else {
    const c = new THREE.Color(SKINS[Math.max(0, Math.min(SKINS.length - 1, look | 0))]);
    h.skin.color.copy(c); h.skin.metalness = 0; h.skin.roughness = 0.58; h.skin.sheen = 0.7;
    h.skin.emissive.copy(c).multiplyScalar(0.07); h.skin.normalScale.set(0.2, 0.2);
    h.nail.color.copy(c).lerp(new THREE.Color(0xfff0ec), 0.62); h.nail.emissive.set(0); h.nail.emissiveIntensity = 0;
    h.sleeve.color.set(sleeveColor); h.cuff.color.set(sleeveColor).lerp(new THREE.Color(0xffffff), 0.5);
  }
  h.frameMat.color.set(accent || sleeveColor);
}

/* `curl` closes the fingers (0 open, about 1.4 a fist round a grip); `slap`
   is the moment of a hit, 0 to 1. */
export function poseHand(h, tennis, curl, slap) {
  h.tennis = tennis;
  h.racket.visible = tennis;
  if (tennis) {
    // Fingers wrapped round the grip, thumb along it, racket head up and to
    // the left, as in a forehand grip seen from behind.
    h.hand.rotation.set(-0.15 - slap * 0.5, 0.1, 1.2 + slap * 0.25);
    h.racket.position.set(0.0, 0.08, -0.1);
    h.racket.rotation.set(0.12, 0, -1.2);
    h.fingers.forEach((f, i) => { f[0].rotation.x = -1.15 - i * 0.05; f[1].rotation.x = -1.45; f[2].rotation.x = -1.0; });
    h.thumb[0].rotation.x = -0.35; h.thumb[1].rotation.x = -0.5; h.thumb[2].rotation.x = -0.35;
    return;
  }
  h.racket.position.set(0, 0, 0);
  const c = curl - slap * 0.25;
  h.fingers.forEach((f, i) => {
    const k = 1 + i * 0.08;
    f[0].rotation.x = -c * 0.55 * k; f[1].rotation.x = -c * 0.95 * k; f[2].rotation.x = -c * 0.7 * k;
  });
  h.thumb[0].rotation.x = -c * 0.2; h.thumb[1].rotation.x = -c * 0.45; h.thumb[2].rotation.x = -c * 0.35;
}

export function handOpacity(h, o) {
  for (const m of h.mats) { m.transparent = o < 1; m.opacity = o; }
}
