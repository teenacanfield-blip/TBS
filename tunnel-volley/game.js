/* Tunnel Volley: paddle ball down a neon tunnel, played with your own hand.
 *
 * You look down the tunnel in first person. Your hand is the paddle: move it
 * as you hit and the ball curves, hit with the edge of it for a sharper angle.
 * Modes: Arcade against a robot hand, split screen for two on one screen, and
 * online (online.js finds the opponent; the match is played here).
 */
import * as THREE from 'three';

const Online = window.TVOnline || null;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = (a, b) => a + Math.random() * (b - a);

/* ----------------------------------------------------------------- rules */
/* The tunnel runs from player 1's hand at z = 0 to the far hand at z = -D. */
const W = 4, H = 3, D = 14, HW = W / 2, HH = H / 2;
const R = 0.14;                         // ball radius
const PW = 0.9, PH = 0.9;               // the hand's hitting area
const PX = HW - PW / 2, PY = HH - PH / 2;   // how far a hand can go
const REACH_X = PW / 2 + R * 0.7, REACH_Y = PH / 2 + R * 0.7;
const FOV = 58, TAN = Math.tan(FOV * Math.PI / 360);
const PARALLAX = 0.25;                  // your head leans with your hand
const ENG = 0.2;                        // an edge hit adds this share of forward speed sideways
const SPIN_K = 0.0042, SMAX = 0.032;    // hand movement at the hit -> curve
const SPIN_DECAY = 0.05, WALL_SPIN = 0.4, MAX_LAT = 0.9;
const KEY_SPEED = 6.5;
const STEP = 1 / 240;                   // fixed physics step, so online players agree
const LIVES = 5, CPU_HEARTS = 3, VS_TARGET = 7;
const THEMES = [0x35e0ff, 0xff3df0, 0x8dff3d, 0xffa03d, 0x9b6bff, 0xff4d6d, 0xffd23d, 0x3dffc8];
const SKINS = [0xf2c9a6, 0xe0a37c, 0xc0825a, 0x8a5636, 0x5a3622];
const TIPS = [
  'Make the robot miss three times',
  'Move your hand as you hit and the ball curves',
  'Hit with the edge of your hand for a sharper angle',
  'The robot starts reading your curves',
  'Faster ball, sharper robot',
];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchFirst = matchMedia('(pointer: coarse)').matches;

const store = {
  get(k, d) { try { const v = localStorage.getItem('tunnelVolley.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('tunnelVolley.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
};

/* ----------------------------------------------------------------- sound */
const Sound = {
  ctx: null, master: null, on: store.get('sound', true),
  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(f, dur, type = 'square', vol = 0.12, f2 = 0, pan = 0, delay = 0) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = g;
    if (this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); out = p; }
    o.connect(g); out.connect(this.master);
    o.start(t); o.stop(t + dur + 0.03);
  },
  // A hand slap: a short thump under a bright click.
  hit(near, speed, pan) {
    const f = (near ? 520 : 390) + speed * 18;
    this.tone(f, 0.08, 'square', near ? 0.1 : 0.06, 0, pan);
    this.tone(near ? 160 : 120, 0.09, 'sine', near ? 0.16 : 0.09, 70, pan);
  },
  wall(depth, pan) { this.tone(240, 0.06, 'triangle', 0.13 * (1 - depth * 0.7), 0, pan); },
  serve() { this.tone(660, 0.06, 'sine', 0.1); this.tone(990, 0.08, 'sine', 0.06, 0, 0, 0.05); },
  win() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.12, 'square', 0.08, 0, 0, i * 0.08)); },
  lose() { this.tone(330, 0.4, 'sawtooth', 0.09, 80); },
  level() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'square', 0.08, 0, 0, i * 0.1)); },
  over() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.12, 0, 0, i * 0.16)); },
  chime() { this.wake(); this.tone(880, 0.12, 'sine', 0.1); this.tone(1320, 0.18, 'sine', 0.08, 0, 0, 0.1); },
};

/* ---------------------------------------------------------------- scene */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x03040a);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x03040a, 7, D + 9);
const cams = [new THREE.PerspectiveCamera(FOV, 1, 0.05, 80), new THREE.PerspectiveCamera(FOV, 1, 0.05, 80)];

const themeCol = new THREE.Color(THEMES[0]), themeGoal = new THREE.Color(THEMES[0]);
const themed = [];
const theme = (m) => { themed.push(m); return m; };

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.22, 'rgba(255,255,255,.6)');
  gr.addColorStop(0.55, 'rgba(255,255,255,.14)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const glowTex = glowTexture();

// A rectangle outline made of thin bars, since WebGL lines are always 1px.
function frame(w, h, t, mat) {
  const g = new THREE.Group();
  const hb = new THREE.BoxGeometry(w + t, t, t), vb = new THREE.BoxGeometry(t, h - t, t);
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(hb, mat); a.position.y = s * h / 2; g.add(a);
    const b = new THREE.Mesh(vb, mat); b.position.x = s * w / 2; g.add(b);
  }
  return g;
}

scene.add(new THREE.HemisphereLight(0x8090c0, 0x141020, 0.85));
// A soft light from behind each player's head, so hands read clearly.
const keyLight = new THREE.DirectionalLight(0xfff1e6, 0.4);
keyLight.position.set(0.8, 1.6, 3);
scene.add(keyLight);
const backLight = new THREE.DirectionalLight(0xfff1e6, 0.3);
backLight.position.set(-0.8, 1.6, -D - 3);
backLight.target.position.set(0, 0, -D);
scene.add(backLight, backLight.target);

// The walls run on past both players, so you are always inside the tunnel.
const ZA = 6, ZB = -D - 6, LEN = ZA - ZB, ZC = (ZA + ZB) / 2;
const wallMat = new THREE.MeshStandardMaterial({ color: 0x1a2140, roughness: 0.7, metalness: 0.2 });
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, LEN), wallMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -HH, ZC);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, LEN), wallMat);
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, HH, ZC);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(LEN, H), wallMat);
  left.rotation.y = Math.PI / 2; left.position.set(-HW, 0, ZC);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(LEN, H), wallMat);
  right.rotation.y = -Math.PI / 2; right.position.set(HW, 0, ZC);
  scene.add(floor, ceil, left, right);
}
const backWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ color: 0x10142a, roughness: 0.6, metalness: 0.3 }));
backWall.position.z = -D - 0.3;
scene.add(backWall);

// The grid: rails along the walls, a ring every metre.
const gridMat = theme(new THREE.LineBasicMaterial({ color: themeCol, transparent: true, opacity: 0.55 }));
{
  const v = [], e = 0.004, x0 = -HW + e, x1 = HW - e, y0 = -HH + e, y1 = HH - e;
  const seg = (a, b) => v.push(...a, ...b);
  // Rails are cut into one-metre pieces: a single line running behind the
  // camera gets clipped badly on some GPUs.
  const rail = (x, y) => { for (let z = ZA; z > ZB; z -= 1) seg([x, y, z], [x, y, Math.max(ZB, z - 1)]); };
  for (let i = 0; i <= 8; i++) { const x = clamp(-HW + i * W / 8, x0, x1); rail(x, y0); rail(x, y1); }
  for (let j = 1; j < 6; j++) { const y = -HH + j * H / 6; rail(x0, y); rail(x1, y); }
  for (let z = 5; z > -D - 6; z -= 1) {
    if (z === 0 || z === -D) continue;
    seg([x0, y0, z], [x1, y0, z]); seg([x1, y0, z], [x1, y1, z]);
    seg([x1, y1, z], [x0, y1, z]); seg([x0, y1, z], [x0, y0, z]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  scene.add(new THREE.LineSegments(g, gridMat));
}
const edgeMat = theme(new THREE.MeshBasicMaterial({ color: themeCol, transparent: true, opacity: 0.75 }));
const farMat = theme(new THREE.MeshBasicMaterial({ color: themeCol, fog: false }));
scene.add(frame(W - 0.02, H - 0.02, 0.025, edgeMat));
const far = frame(W - 0.02, H - 0.02, 0.04, farMat); far.position.z = -D; scene.add(far);

// The depth ring rides along the walls at the ball's depth: the main way to
// read how far away the ball is.
const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
const ring = frame(W - 0.03, H - 0.03, 0.035, ringMat);
scene.add(ring);

// Little spots on all four walls level with the ball.
const markMat = theme(new THREE.MeshBasicMaterial({ color: themeCol, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
const markGeo = new THREE.CircleGeometry(R * 1.2, 24);
const marks = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(markGeo, markMat); scene.add(m); return m; });
marks[0].rotation.x = -Math.PI / 2; marks[1].rotation.x = Math.PI / 2;
marks[2].rotation.y = Math.PI / 2; marks[3].rotation.y = -Math.PI / 2;

// The ball. It is drawn over everything, so a hand never hides it.
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, depthTest: false }));
ballMesh.renderOrder = 20;
const ballGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: themeCol, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }));
ballGlow.scale.setScalar(R * 8);
ballGlow.renderOrder = 19;
ballMesh.add(ballGlow);
const ballLight = new THREE.PointLight(themeCol, 5, 0, 1.4);
ballMesh.add(ballLight);
scene.add(ballMesh);
const spinCol = new THREE.Color(0xff3df0);

const TRAIL = 14;
const trail = [];
for (let i = 0; i < TRAIL; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 }));
  s.renderOrder = 18;
  scene.add(s); trail.push(s);
}
const history = [];

/* ---------------------------------------------------------------- hands */
/* Built from capsules: a palm, four fingers of three joints each, a thumb,
   and a forearm that always reaches back to its owner's shoulder. Modelled
   as a right hand with its back to the camera; the far player's hand is the
   same hand turned round, palm towards you. */
const sphereGeo = new THREE.SphereGeometry(1, 24, 16);
const capCache = new Map();
function capsule(r, len) {
  const k = r.toFixed(3) + ':' + len.toFixed(3);
  if (!capCache.has(k)) capCache.set(k, new THREE.CapsuleGeometry(r, Math.max(0.001, len - r), 5, 12));
  return capCache.get(k);
}
const FINGERS = [ // x, y, splay, radius, joint lengths
  [-0.17, 0.10, 0.13, 0.052, [0.155, 0.098, 0.078]],
  [-0.058, 0.122, 0.03, 0.054, [0.17, 0.108, 0.082]],
  [0.055, 0.112, -0.07, 0.05, [0.158, 0.102, 0.078]],
  [0.162, 0.082, -0.18, 0.044, [0.122, 0.08, 0.064]],
];
const HAND_SCALE = 1.18;

function makeHand(p) {
  const skin = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.02, transparent: true, fog: false });
  const nail = new THREE.MeshStandardMaterial({ roughness: 0.35, transparent: true, fog: false });
  const sleeve = new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true, fog: false });
  const cuff = new THREE.MeshBasicMaterial({ transparent: true, fog: false });
  const root = new THREE.Group();
  const hand = new THREE.Group();
  hand.scale.setScalar(HAND_SCALE);
  root.add(hand);
  const palm = new THREE.Mesh(sphereGeo, skin);
  palm.scale.set(0.27, 0.27, 0.085); palm.position.set(0, -0.13, 0);
  const ridge = new THREE.Mesh(capsule(0.07, 0.36), skin);
  ridge.rotation.z = Math.PI / 2; ridge.scale.set(1, 1, 0.72); ridge.position.set(0, 0.07, 0);
  const heel = new THREE.Mesh(sphereGeo, skin);
  heel.scale.set(0.2, 0.12, 0.08); heel.position.set(0.03, -0.33, 0);
  const wrist = new THREE.Mesh(sphereGeo, skin);
  wrist.scale.set(0.13, 0.1, 0.085); wrist.position.set(0.02, -0.42, 0);
  hand.add(palm, ridge, heel, wrist);
  const chain = (x, y, z, splay, r, lens, tilt) => {
    const base = new THREE.Group();
    base.position.set(x, y, z); base.rotation.z = splay; base.rotation.y = tilt || 0;
    hand.add(base);
    const joints = [];
    let at = base;
    lens.forEach((len, i) => {
      const j = new THREE.Group();
      if (i > 0) j.position.y = lens[i - 1];
      at.add(j); joints.push(j);
      const rr = r * (1 - i * 0.09);
      const seg = new THREE.Mesh(capsule(rr, len), skin);
      seg.position.y = len / 2;
      j.add(seg);
      if (i === lens.length - 1) {
        const n = new THREE.Mesh(sphereGeo, nail);
        n.scale.set(rr * 0.72, len * 0.36, rr * 0.28);
        n.position.set(0, len * 0.62, rr * 0.8);
        j.add(n);
      }
      at = j;
    });
    return joints;
  };
  const fingers = FINGERS.map(([x, y, s, r, l]) => chain(x, y, 0, s, r, l));
  const thumb = chain(-0.21, -0.17, 0.02, 0.62, 0.058, [0.12, 0.095, 0.078], -0.5);
  // Forearm and sleeve, positioned in world space every frame.
  const arm = new THREE.Group();
  const fore = new THREE.Mesh(capsule(0.115, 1.0), skin);
  fore.position.y = -0.5;
  const slv = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 1.8, 18), sleeve);
  slv.position.y = -1.45;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.07, 18), cuff);
  band.position.y = -0.58;
  arm.add(fore, slv, band);
  arm.scale.setScalar(HAND_SCALE);
  scene.add(root, arm);
  return { p, root, hand, arm, fingers, thumb, skin, nail, sleeve, cuff, mats: [skin, nail, sleeve, cuff], punch: 0, flash: 0, robot: false };
}
const hands = [makeHand(0), makeHand(1)];
hands[1].root.rotation.y = Math.PI;

// Dress a hand: a skin tone and a sleeve colour, or the robot's metal.
function dress(h, look) {
  h.robot = look === 'robot';
  if (h.robot) {
    h.skin.color.set(0xb4bccb); h.skin.metalness = 0.85; h.skin.roughness = 0.3; h.skin.emissive.set(0x10131a);
    h.nail.color.set(0xff6a5a); h.nail.emissive.set(0xff3020); h.nail.emissiveIntensity = 0.9;
    h.sleeve.color.set(0x2a2f3a); h.cuff.color.set(0xff6a5a);
  } else {
    const c = new THREE.Color(SKINS[clamp(look | 0, 0, SKINS.length - 1)]);
    h.skin.color.copy(c); h.skin.metalness = 0.02; h.skin.roughness = 0.62; h.skin.emissive.copy(c).multiplyScalar(0.22);
    h.nail.color.copy(c).lerp(new THREE.Color(0xffe6e0), 0.55); h.nail.emissive.set(0); h.nail.emissiveIntensity = 0;
    h.sleeve.color.set(h.p === 0 ? 0x1fa6c4 : 0xd2493c); h.cuff.color.set(h.p === 0 ? 0x9ff4ff : 0xffb0a6);
  }
}

const v3 = new THREE.Vector3(), v3b = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
function poseHand(h, dt) {
  const c = ctl[h.p], s = h.p === 0 ? 1 : -1, z0 = h.p === 0 ? 0 : -D;
  h.punch = Math.max(0, h.punch - dt * 5);
  h.flash = Math.max(0, h.flash - dt * 4);
  const k = Math.sin(h.punch * Math.PI) * (h.punch > 0 ? 1 : 0);
  h.root.position.set(c.x, c.y, z0);
  // The hand rolls a little with the arm and pushes forward on a hit.
  h.hand.position.set(0.06, -0.02, -k * 0.16);
  h.hand.rotation.set(-0.08 - k * 0.12, 0, -c.x * 0.07 + c.vx * 0.006);
  // Fingers relax when idle and snap straight as they slap.
  const curl = 0.14 - k * 0.22 + (B.attached === h.p ? 0.1 : 0);
  h.fingers.forEach((f) => { f[0].rotation.x = -curl * 0.7; f[1].rotation.x = -curl; f[2].rotation.x = -curl * 0.8; });
  h.thumb.forEach((j, i) => { j.rotation.x = -curl * (i ? 0.6 : 0.2); });
  h.skin.emissiveIntensity = 1 + h.flash * 3;
  // Forearm from the wrist back towards that player's shoulder.
  const vp = vpOf[h.p];
  const dist = vp ? vp.dist : 3;
  h.root.updateMatrixWorld();
  v3.set(0.02, -0.42, 0).applyMatrix4(h.hand.matrixWorld);
  v3b.set(c.x * PARALLAX + s * 0.95, c.y * PARALLAX - 1.6, z0 + s * dist * 0.9);
  h.arm.position.copy(v3);
  h.arm.quaternion.setFromUnitVectors(DOWN, v3b.sub(v3).normalize());
}
function setHandOpacity(h, own) {
  const o = own ? 0.8 : 1;
  for (const m of h.mats) { m.opacity = o; m.depthWrite = true; }
}

/* --------------------------------------------------------------- sparks */
const PN = 220;
const pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3);
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const sparks = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.09, map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
sparks.frustumCulled = false;
scene.add(sparks);
const parts = Array.from({ length: PN }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, g: 0, b: 0 }));
let partNext = 0;
const tmpCol = new THREE.Color();
function burst(x, y, z, color, n, speed, dz = 0) {
  tmpCol.set(color);
  for (let i = 0; i < n; i++) {
    const p = parts[partNext]; partNext = (partNext + 1) % PN;
    const u = rand(-1, 1), a = rand(0, Math.PI * 2), s = Math.sqrt(1 - u * u), k = speed * rand(0.3, 1);
    p.x = x; p.y = y; p.z = z;
    p.vx = Math.cos(a) * s * k; p.vy = Math.sin(a) * s * k; p.vz = u * k + dz * speed;
    p.life = p.max = rand(0.3, 0.75);
    p.r = tmpCol.r; p.g = tmpCol.g; p.b = tmpCol.b;
  }
}

/* -------------------------------------------------------------- layout */
let mode = 'attract';   // 'attract' (behind the menu) | 'arcade' | 'versus' (split screen) | 'online'
let vps = [], vpOf = [];
const NET = { side: 0 };
function layout() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  if (mode === 'online') vps = [{ p: NET.side, l: 0, t: 0, w, h }];
  else if (mode !== 'versus') vps = [{ p: 0, l: 0, t: 0, w, h }];
  else if (w >= h) vps = [{ p: 0, l: 0, t: 0, w: w / 2, h }, { p: 1, l: w / 2, t: 0, w: w / 2, h }];
  else vps = [{ p: 1, l: 0, t: 0, w, h: h / 2 }, { p: 0, l: 0, t: h / 2, w, h: h / 2 }];
  for (const vp of vps) {
    const a = vp.w / vp.h;
    // Back off until the whole mouth of the tunnel fits. On a tall screen the
    // sides can crop a little; your head leans with your hand anyway.
    vp.dist = Math.max(H * 1.03 / (2 * TAN), W * (a < 1 ? 0.92 : 1.03) / (2 * TAN * a));
    vp.visW = 2 * vp.dist * TAN * a;
    vp.visH = 2 * vp.dist * TAN;
    cams[vp.p].aspect = a;
    cams[vp.p].updateProjectionMatrix();
  }
  vpOf = [vps.find((v) => v.p === 0), vps.find((v) => v.p === 1)];
  if (mode === 'versus') {
    for (const vp of vps) {
      const el = $('vs' + vp.p);
      el.style.left = (vp.l + vp.w / 2) + 'px';
      el.style.top = (vp.t + 12) + 'px';
    }
    const line = $('vsLine');
    if (w >= h) Object.assign(line.style, { left: (w / 2 - 1) + 'px', top: '0', width: '2px', height: h + 'px' });
    else Object.assign(line.style, { left: '0', top: (h / 2 - 1) + 'px', width: w + 'px', height: '2px' });
  } else if (mode === 'online') {
    // You on the left, them on the right, whichever end you are playing from.
    $('vs' + NET.side).style.left = (w * 0.36) + 'px';
    $('vs' + (1 - NET.side)).style.left = (w * 0.64) + 'px';
    $('vs0').style.top = $('vs1').style.top = '12px';
  }
}
window.addEventListener('resize', layout);

/* ---------------------------------------------------------------- state */
const B = { x: 0, y: 0, z: -R, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0, speed: 8, attached: 0, live: false, shown: true };
const mkCtl = () => ({ x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0, vx: 0, vy: 0, kvx: 0, kvy: 0, direct: false });
const ctl = [mkCtl(), mkCtl()];
const mkAi = () => ({ plan: false, react: 0, rethink: 0, ex: 0, ey: 0, tx: 0, ty: 0 });
const ai = [mkAi(), mkAi()];
const G = { level: 1, score: 0, lives: LIVES, cpu: CPU_HEARTS, scores: [0, 0], rally: 0, longest: 0, curves: 0 };
let phase = 'menu', phaseT = 0, autoServe = false, nextServer = 0, paused = false, overlay = false, time = 0, acc = 0;
let best = store.get('best', { score: 0, level: 1 });
let skin = clamp(store.get('skin', 1) | 0, 0, SKINS.length - 1);
const shake = { x: 0, y: 0, k: 0 };

const isHuman = (p) => mode === 'versus' || (mode === 'arcade' && p === 0) || (mode === 'online' && p === NET.side);
const baseSpeed = () => mode === 'arcade' ? Math.min(7.5 + 0.6 * (G.level - 1), 14) : mode === 'attract' ? 9 : 8.5;
const maxSpeed = () => mode === 'arcade' ? Math.min(13 + 0.8 * G.level, 22) : 18;
const aiLevel = () => mode === 'attract' ? 7 : G.level;
const planeZ = (p) => (p === 0 ? -R : -D + R);

/* ------------------------------------------------------------- physics */
/* Spin is curve per unit of depth travelled, so a curved shot bends by the
   same amount whatever the speed. The AI's prediction runs this same code. */
function integrate(s, h) {
  const vz2 = s.vz * s.vz;
  s.vx += s.sx * vz2 * h; s.vy += s.sy * vz2 * h;
  const dec = Math.exp(-Math.abs(s.vz) * h * SPIN_DECAY);
  s.sx *= dec; s.sy *= dec;
  const lat = Math.hypot(s.vx, s.vy), mx = Math.abs(s.vz) * MAX_LAT;
  if (lat > mx) { s.vx *= mx / lat; s.vy *= mx / lat; }
  s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;
  let hit = 0;
  const lx = HW - R, ly = HH - R;
  if (s.x > lx) { s.x = lx; s.vx = -Math.abs(s.vx); s.sx *= -WALL_SPIN; hit = 1; }
  else if (s.x < -lx) { s.x = -lx; s.vx = Math.abs(s.vx); s.sx *= -WALL_SPIN; hit = 1; }
  if (s.y > ly) { s.y = ly; s.vy = -Math.abs(s.vy); s.sy *= -WALL_SPIN; hit = 1; }
  else if (s.y < -ly) { s.y = -ly; s.vy = Math.abs(s.vy); s.sy *= -WALL_SPIN; hit = 1; }
  return hit;
}

const sim = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0 };
function predict(p, spinSense) {
  Object.assign(sim, { x: B.x, y: B.y, z: B.z, vx: B.vx, vy: B.vy, vz: B.vz, sx: B.sx * spinSense, sy: B.sy * spinSense });
  const zt = planeZ(p);
  for (let i = 0; i < 400; i++) {
    if ((sim.vz > 0 && sim.z >= zt) || (sim.vz < 0 && sim.z <= zt)) break;
    integrate(sim, 1 / 60);
  }
  return sim;
}

function tryHit(p) {
  const c = ctl[p];
  const dx = B.x - c.x, dy = B.y - c.y;
  if (Math.abs(dx) > REACH_X || Math.abs(dy) > REACH_Y) return false;
  B.speed = Math.min(B.speed * 1.035 + 0.04, maxSpeed());
  B.vz = (p === 0 ? -1 : 1) * B.speed;
  const ex = clamp(dx / (PW / 2), -1, 1), ey = clamp(dy / (PH / 2), -1, 1);
  B.vx = B.vx * 0.9 + ex * ENG * B.speed;
  B.vy = B.vy * 0.9 + ey * ENG * B.speed;
  B.sx = clamp(c.vx * SPIN_K, -SMAX, SMAX);
  B.sy = clamp(c.vy * SPIN_K, -SMAX, SMAX);
  if (!isHuman(p) && mode !== 'online') {
    // A sharper robot puts its own curve on the ball and aims away from you.
    const L = aiLevel(), k = clamp((L - 2) * 0.12, 0, 0.8);
    B.sx = clamp(B.sx + rand(-1, 1) * SMAX * k, -SMAX, SMAX);
    B.sy = clamp(B.sy + rand(-1, 1) * SMAX * k * 0.7, -SMAX, SMAX);
    const other = ctl[1 - p];
    B.vx += Math.sign(-other.x || rand(-1, 1)) * B.speed * 0.07 * k;
  }
  B.z = planeZ(p);
  G.rally++;
  G.longest = Math.max(G.longest, G.rally);
  const curved = Math.hypot(B.sx, B.sy) > SMAX * 0.5;
  if (mode === 'arcade' && p === 0) {
    G.score += 10 * G.level;
    if (curved) { G.score += 15 * G.level; G.curves++; pop('CURVE  +' + (25 * G.level)); }
    hudDirty = true;
  } else if (curved && isHuman(p) && mode !== 'attract') pop('CURVE');
  slapFx(p);
  if (isHuman(p) && !reduceMotion) shake.k = Math.max(shake.k, 0.05);
  ai[0].plan = ai[1].plan = false;
  return true;
}
function slapFx(p) {
  hands[p].punch = 1;
  hands[p].flash = 1;
  burst(B.x, B.y, B.z, p === 0 ? 0x9ff4ff : 0xff6a5a, 18, 2.6, p === 0 ? -0.6 : 0.6);
  Sound.hit(isHuman(p) || mode === 'versus', B.speed, B.x / HW * 0.7);
}

function stepBall(h) {
  const pz = B.z;
  if (integrate(B, h) && B.live) {
    Sound.wall(clamp(-B.z / D, 0, 1), B.x / HW * 0.7);
    burst(B.x, B.y, B.z, themeCol, 5, 1.2);
  }
  if (B.live) {
    if (B.vz > 0 && pz < -R && B.z >= -R) { if (!tryHit(0)) B.live = false; }
    else if (B.vz < 0 && pz > -D + R && B.z <= -D + R) { if (!tryHit(1)) B.live = false; }
  }
  if (!B.live && phase === 'play') {
    if (B.z > 1.0) pointTo(1);
    else if (mode === 'versus' ? B.z < -D - 1.0 : B.z < -D - 0.22) {
      if (mode !== 'versus') { burst(B.x, B.y, -D - 0.25, 0xffffff, 40, 3.5, 0.5); B.shown = false; }
      pointTo(0);
    }
  }
}

/* ------------------------------------------------------------- control */
const keys = new Set();
const anyKey = (list) => list.some((k) => keys.has(k));
const KEYMAP = {
  both: { l: ['ArrowLeft', 'KeyA'], r: ['ArrowRight', 'KeyD'], u: ['ArrowUp', 'KeyW'], d: ['ArrowDown', 'KeyS'] },
  p1: { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'] },
  p2: { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'] },
};

function aiThink(p, dt) {
  const c = ctl[p], a = ai[p], L = aiLevel();
  const toward = p === 0 ? B.vz > 0 : B.vz < 0;
  const maxSpd = Math.min(2.4 + 0.35 * (L - 1), 7);
  if (B.attached === p) {
    a.tx = Math.sin(time * 1.7 + p) * 0.6; a.ty = Math.cos(time * 1.3) * 0.35;
  } else if (B.live && toward) {
    if (!a.plan) {
      a.plan = true;
      a.react = Math.max(0.08, 0.38 - 0.03 * (L - 1));
      // How far off it will be: wide on level 1, tighter each level, and
      // wider again for a shot with curve or a sharp angle on it. That is
      // what keeps the later levels winnable.
      const lat = Math.hypot(B.vx, B.vy) / (MAX_LAT * Math.abs(B.vz) || 1);
      const diff = clamp(Math.hypot(B.sx, B.sy) / SMAX * 0.7 + lat * 0.5, 0, 1.2);
      const m = Math.max(0.4, 0.95 - 0.07 * (L - 1)) + 0.55 * diff;
      const ang = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * m;
      a.ex = Math.cos(ang) * r; a.ey = Math.sin(ang) * r * 0.8;
      a.rethink = 0;
    }
    if (a.react > 0) a.react -= dt;
    else if ((a.rethink -= dt) <= 0) {
      a.rethink = 0.18;
      // Early levels do not see curve coming and have to chase it.
      const hit = predict(p, clamp((L - 3) / 9, 0, 1));
      a.tx = hit.x + a.ex; a.ty = hit.y + a.ey;
    }
  } else {
    a.plan = false;
    a.tx = B.x * 0.3; a.ty = B.y * 0.3;
  }
  const sp = (toward ? maxSpd : maxSpd * 0.5) * dt;
  const dx = clamp(a.tx, -PX, PX) - c.x, dy = clamp(a.ty, -PY, PY) - c.y, d = Math.hypot(dx, dy);
  if (d > sp) { c.x += dx / d * sp; c.y += dy / d * sp; } else { c.x += dx; c.y += dy; }
}

function updateControls(dt) {
  for (let p = 0; p < 2; p++) {
    const c = ctl[p];
    if (isHuman(p) && phase !== 'over') {
      const km = mode === 'versus' ? (p === 0 ? KEYMAP.p1 : KEYMAP.p2) : KEYMAP.both;
      const kx = (anyKey(km.r) ? 1 : 0) - (anyKey(km.l) ? 1 : 0);
      const ky = (anyKey(km.u) ? 1 : 0) - (anyKey(km.d) ? 1 : 0);
      if (kx || ky) c.direct = false;
      // The far end looks back up the tunnel, so its right is the world's left.
      const mirror = p === 1 ? -1 : 1;
      const k = Math.min(1, dt * 14);
      c.kvx += (kx * mirror * KEY_SPEED - c.kvx) * k;
      c.kvy += (ky * KEY_SPEED - c.kvy) * k;
      if (!c.direct) { c.tx = clamp(c.tx + c.kvx * dt, -PX, PX); c.ty = clamp(c.ty + c.kvy * dt, -PY, PY); }
      const f = 1 - Math.exp(-dt * 38);
      c.x += (c.tx - c.x) * f; c.y += (c.ty - c.y) * f;
    } else if (mode === 'online') {
      // The other player's hand, eased between the updates that arrive.
      const f = 1 - Math.exp(-dt * 18);
      c.x += (c.tx - c.x) * f; c.y += (c.ty - c.y) * f;
    } else {
      aiThink(p, dt);
    }
    c.x = clamp(c.x, -PX, PX); c.y = clamp(c.y, -PY, PY);
    const g = 1 - Math.exp(-dt * 22);
    c.vx += ((c.x - c.px) / dt - c.vx) * g;
    c.vy += ((c.y - c.py) / dt - c.vy) * g;
    c.px = c.x; c.py = c.y;
  }
}

/* --------------------------------------------------------------- flow */
function servePrep(p) {
  B.attached = p; B.live = false; B.shown = true;
  B.sx = B.sy = 0; B.speed = baseSpeed();
  history.length = 0;
  phase = 'serve';
  if (mode === 'attract') phaseT = 0.7;
  else if (isHuman(p)) phaseT = mode === 'arcade' ? Infinity : 3.5;
  else phaseT = mode === 'online' ? Infinity : 0.9;
  autoServe = Number.isFinite(phaseT);
  if (isHuman(p)) {
    const key = mode === 'versus' ? (p === 0 ? 'SPACE' : 'ENTER') : 'CLICK OR SPACE';
    if (mode === 'versus') hint(`PLAYER ${p + 1} SERVES · ${touchFirst ? 'TAP' : key}`);
    else hint(touchFirst ? 'TAP TO SERVE' : key + ' TO SERVE');
  } else if (mode === 'online') hint(`${NET.opp.name.toUpperCase()} SERVES`);
  else hint('');
}

function launch(p) {
  if (phase !== 'serve' || B.attached !== p) return;
  const c = ctl[p];
  B.vz = (p === 0 ? -1 : 1) * B.speed;
  B.vx = clamp(c.vx * 0.12, -1.5, 1.5) + rand(-0.5, 0.5);
  B.vy = clamp(c.vy * 0.12, -1.2, 1.2) + rand(-0.35, 0.35);
  B.sx = clamp(c.vx * SPIN_K, -SMAX, SMAX);
  B.sy = clamp(c.vy * SPIN_K, -SMAX, SMAX);
  B.z = planeZ(p);
  B.attached = -1; B.live = true; B.shown = true;
  G.rally = 0;
  ai[0].plan = ai[1].plan = false;
  phase = 'play';
  hint('');
  hands[p].punch = 0.6;
  if (mode !== 'attract') Sound.serve();
  if (mode === 'online') netEvent('serve');
}

function serve(p) {
  if (phase === 'serve' && B.attached === p && isHuman(p)) { Sound.wake(); launch(p); }
}

function pointTo(w) {
  const loser = 1 - w;
  nextServer = loser;
  phase = 'point';
  phaseT = mode === 'attract' ? 0.5 : 1.35;
  if (mode === 'arcade') {
    if (w === 0) {
      G.cpu--; G.score += 100 * G.level;
      banner(G.cpu === 0 ? 'CLEARED!' : 'POINT!', `+${100 * G.level}`, 1.3, '#35e0ff');
      Sound.win();
    } else {
      G.lives--;
      banner('MISSED', G.lives === 0 ? 'NO LIVES LEFT' : G.lives === 1 ? 'LAST LIFE' : `${G.lives} LIVES LEFT`, 1.3, '#ff4d6d');
      Sound.lose(); flash();
      if (!reduceMotion) shake.k = 0.16;
    }
    hudDirty = true;
  } else if (mode === 'versus') {
    G.scores[w]++;
    banner(`PLAYER ${w + 1}`, `SCORES · ${G.scores[0]} – ${G.scores[1]}`, 1.3, w === 0 ? '#35e0ff' : '#ff6a5a');
    Sound.win();
    hudDirty = true;
  } else if (mode === 'online') {
    if (w === NET.side) { banner('POINT!', `${G.scores[NET.side]} – ${G.scores[1 - NET.side]}`, 1.3, '#35e0ff'); Sound.win(); }
    else { banner('MISSED', `${G.scores[NET.side]} – ${G.scores[1 - NET.side]}`, 1.3, '#ff4d6d'); Sound.lose(); flash(); }
    hudDirty = true;
  }
}

function afterPoint() {
  if (mode === 'arcade') {
    if (G.lives <= 0) return gameOver();
    if (G.cpu <= 0) {
      G.score += 250 * G.level;
      G.lives = Math.min(LIVES, G.lives + 1);
      G.level++;
      return startLevel();
    }
  } else if (mode === 'versus' && Math.max(...G.scores) >= VS_TARGET) {
    return gameOver();
  } else if (mode === 'online' && NET.ended) return;
  servePrep(nextServer);
}

function startLevel() {
  G.cpu = CPU_HEARTS;
  themeGoal.set(THEMES[(G.level - 1) % THEMES.length]);
  const tip = TIPS[Math.min(G.level, TIPS.length) - 1];
  banner(`LEVEL ${G.level}`, tip.toUpperCase(), 2.0, '#' + themeGoal.getHexString());
  Sound.level();
  B.attached = 0; B.live = false; B.shown = true;
  phase = 'level'; phaseT = 1.8;
  hint('');
  hudDirty = true;
}

function resetPlay(m) {
  Sound.wake();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if (mode === 'online' && m !== 'online') netClose();
  mode = m;
  paused = false; overlay = false;
  G.level = 1; G.score = 0; G.lives = LIVES; G.cpu = CPU_HEARTS; G.scores = [0, 0]; G.longest = 0; G.curves = 0; G.rally = 0;
  for (const c of ctl) Object.assign(c, mkCtl());
  document.body.className = 'playing ' + m;
  showScreen(null);
  backWall.visible = m === 'arcade' || m === 'attract';
  acc = 0;
}

function start(m) {
  resetPlay(m);
  dress(hands[0], skin);
  dress(hands[1], m === 'versus' ? (skin + 2) % SKINS.length : 'robot');
  layout();
  hudDirty = true;
  if (m === 'arcade') {
    showTip(touchFirst ? 'Drag anywhere to move your hand · swipe as you hit to curve the ball' : 'Mouse, arrows or WASD to move your hand · move as you hit to curve the ball · Esc pauses');
    startLevel();
  } else {
    themeGoal.set(THEMES[0]);
    $('vs0').querySelector('small').textContent = 'PLAYER 1';
    $('vs1').querySelector('small').textContent = 'PLAYER 2';
    showTip(touchFirst ? 'Each player drags on their own half' : 'Player 1: WASD + Space (or the mouse) · Player 2: arrows + Enter (or a controller)');
    banner('SPLIT SCREEN', `FIRST TO ${VS_TARGET}`, 1.8, '#ff6a5a');
    Sound.level();
    B.attached = 0;
    phase = 'level'; phaseT = 1.6;
  }
}

function toMenu() {
  if (mode === 'online') { netClose(); }
  mode = 'attract';
  paused = false; overlay = false;
  document.body.className = 'menu';
  showScreen('menu');
  backWall.visible = true;
  themeGoal.set(THEMES[0]);
  dress(hands[0], skin); dress(hands[1], 'robot');
  layout();
  for (const c of ctl) Object.assign(c, mkCtl());
  hint('');
  servePrep(0);
  refreshMenu();
}

function gameOver() {
  phase = 'over';
  B.shown = false; B.live = false;
  document.body.classList.remove('playing');
  hint('');
  let isNew = false;
  if (mode === 'arcade') {
    if (G.score > best.score) { best = { score: G.score, level: G.level }; store.set('best', best); isNew = true; }
    $('oTitle').textContent = 'GAME OVER';
    $('oStats').innerHTML = `Score <b>${G.score.toLocaleString()}</b><br>Reached level <b>${G.level}</b><br>Longest rally <b>${G.longest}</b> · Curve shots <b>${G.curves}</b>`;
  } else {
    const w = G.scores[0] > G.scores[1] ? 0 : 1;
    $('oTitle').textContent = `PLAYER ${w + 1} WINS`;
    $('oStats').innerHTML = `<b>${G.scores[0]}</b> – <b>${G.scores[1]}</b><br>Longest rally <b>${G.longest}</b>`;
  }
  $('oNew').hidden = !isNew;
  overButtons(false);
  Sound.over();
  setTimeout(() => { if (phase === 'over') showScreen('over'); }, 700);
}

function pause() {
  if (paused || overlay || mode === 'attract' || phase === 'over') return;
  document.body.classList.remove('playing');
  $('bRestart').hidden = mode === 'online';
  $('bLeave').hidden = mode !== 'online';
  $('pTitle').textContent = mode === 'online' ? 'MATCH MENU' : 'PAUSED';
  $('pNote').hidden = mode !== 'online';
  // An online match keeps going underneath: there is someone at the other end.
  if (mode === 'online') overlay = true; else paused = true;
  showScreen('pause');
}
function resume() {
  if (!paused && !overlay) return;
  paused = false; overlay = false;
  document.body.classList.add('playing');
  showScreen(null);
  last = performance.now();
}

/* -------------------------------------------------------------- online */
/* Every shot is an event with a number. Whoever is about to receive the ball
   decides whether their hand reached it, so nobody loses a point to lag: they
   publish "hit" with the ball's new state, or "miss". The hitter's screen
   holds the ball at the far hand until that answer arrives. Scores come from
   each side's count of its own misses, so a dropped update cannot lose one. */
const numOk = (v, lim) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= lim;
function startOnline(m) {
  resetPlay('online');
  Object.assign(NET, {
    m, chan: m.chan, side: m.side, opp: m.opp, me: m.me,
    lastN: 0, myEv: null, myMiss: 0, frozen: false, frozenT: 0,
    seen: false, goneT: 0, sendT: 0, ended: false, bye: false, o: null, waitT: 0,
  });
  dress(hands[NET.side], skin);
  dress(hands[1 - NET.side], NET.opp.skin);
  $('vs' + NET.side).querySelector('small').textContent = 'YOU';
  $('vs' + (1 - NET.side)).querySelector('small').textContent = NET.opp.name.toUpperCase();
  themeGoal.set(THEMES[0]);
  layout();
  hudDirty = true;
  B.attached = 0; B.live = false; B.shown = false;
  phase = 'netwait'; phaseT = 0;
  banner('CONNECTING', 'TO ' + NET.opp.name.toUpperCase(), 3, '#35e0ff');
  showTip(touchFirst ? 'Drag to move your hand · tap to serve' : 'Mouse, arrows or WASD to move your hand · click or Space to serve · Esc for the match menu');
  netSend();
}
function netSend() {
  if (!NET.chan) return;
  NET.sendT = 1 / 15;
  const c = ctl[NET.side];
  NET.chan.set({
    v: 1, uid: NET.me.uid, name: NET.me.name, skin, side: NET.side,
    px: Math.round(c.x * 1000) / 1000, py: Math.round(c.y * 1000) / 1000,
    ev: NET.myEv, miss: NET.myMiss, bye: NET.bye || null,
  });
}
function netEvent(t) {
  NET.lastN++;
  NET.myEv = { n: NET.lastN, t, x: B.x, y: B.y, z: B.z, vx: B.vx, vy: B.vy, vz: B.vz, sx: B.sx, sy: B.sy, sp: B.speed };
  netSend();
}
function netApply(ev) {
  const me = NET.side, op = 1 - me;
  if (!ev || typeof ev.n !== 'number' || ev.n <= NET.lastN || ev.n > NET.lastN + 50) return;
  NET.lastN = ev.n;
  if (ev.t === 'miss') {
    // They missed: the ball carries on past them.
    NET.frozen = false;
    B.live = false;
    if (phase === 'play') pointTo(me);
    return;
  }
  if (ev.t !== 'hit' && ev.t !== 'serve') return;
  if (!numOk(ev.x, HW) || !numOk(ev.y, HH) || !numOk(ev.z, D + 1) || !numOk(ev.vx, 30) || !numOk(ev.vy, 30) || !numOk(ev.vz, 30) || !numOk(ev.sx, SMAX * 1.01) || !numOk(ev.sy, SMAX * 1.01) || !numOk(ev.sp, 30)) return;
  if (op === 0 ? ev.vz >= 0 : ev.vz <= 0) return;        // it has to be coming at you
  Object.assign(B, { x: ev.x, y: ev.y, z: ev.z, vx: ev.vx, vy: ev.vy, vz: ev.vz, sx: ev.sx, sy: ev.sy, speed: ev.sp });
  B.attached = -1; B.live = true; B.shown = true;
  NET.frozen = false;
  history.length = 0;
  if (ev.t === 'hit') { G.rally++; G.longest = Math.max(G.longest, G.rally); slapFx(op); }
  else { G.rally = 0; Sound.serve(); hands[op].punch = 0.6; }
  phase = 'play';
  hint('');
}
function stepBallOnline(h) {
  if (NET.frozen) return;
  const me = NET.side, op = 1 - me, pz = B.z;
  if (integrate(B, h) && B.live) {
    Sound.wall(clamp(Math.abs(B.z - planeZ(me)) / D, 0, 1), B.x / HW * 0.7);
    burst(B.x, B.y, B.z, themeCol, 5, 1.2);
  }
  if (!B.live) return;
  const crossed = (zp) => (B.vz > 0 && pz < zp && B.z >= zp) || (B.vz < 0 && pz > zp && B.z <= zp);
  const towardMe = me === 0 ? B.vz > 0 : B.vz < 0;
  if (towardMe && crossed(planeZ(me))) {
    if (tryHit(me)) netEvent('hit');
    else { B.live = false; NET.myMiss++; netEvent('miss'); G.scores[op] = NET.myMiss; pointTo(op); }
  } else if (!towardMe && crossed(planeZ(op))) {
    B.z = planeZ(op);
    NET.frozen = true; NET.frozenT = 0;
  }
}
function netUpdate(dt) {
  const me = NET.side, op = 1 - me;
  let o = null;
  for (const p of NET.chan.peers()) {
    const s = p.s;
    if (p.me || !s || s.v !== 1 || s.side !== op || p.alive === false) continue;
    if (NET.opp.uid && p.uid && p.uid !== NET.opp.uid) continue;
    o = s; break;
  }
  if (o) { NET.goneT = 0; NET.seen = true; NET.o = o; } else NET.goneT += dt;
  if ((NET.sendT -= dt) <= 0) netSend();
  if (NET.ended) return;
  if (phase === 'netwait') {
    if (NET.seen) {
      banner('GET READY', 'VS ' + NET.opp.name.toUpperCase(), 2.4, '#35e0ff');
      Sound.level();
      phase = 'level'; phaseT = 2.6; B.shown = true;
    } else if (NET.goneT > 12) { netAbort(); }
    return;
  }
  // Take in everything they sent before deciding anything: their last update
  // can carry the final point and their goodbye together.
  if (o) {
    if (numOk(o.px, PX + 0.01) && numOk(o.py, PY + 0.01)) { ctl[op].tx = o.px; ctl[op].ty = o.py; }
    G.scores[me] = clamp(o.miss | 0, 0, VS_TARGET);
    if (o.ev) netApply(o.ev);
  }
  G.scores[op] = NET.myMiss;
  hudDirty = true;
  if (NET.frozen && (NET.frozenT += dt) > 4) { NET.frozen = false; B.live = false; }
  if (G.scores[me] >= VS_TARGET || G.scores[op] >= VS_TARGET) return endOnline(G.scores[me] > G.scores[op], 'score');
  // Gone, or said goodbye, before anyone reached seven: a walkover.
  if (NET.goneT > 5 || (o && o.bye)) return endOnline(true, 'left');
}
function endOnline(won, why) {
  if (NET.ended) return;
  NET.ended = true;
  NET.bye = true;
  netSend();
  phase = 'over';
  B.shown = false; B.live = false;
  overlay = false;
  document.body.classList.remove('playing');
  hint('');
  const me = NET.side, op = 1 - me;
  const left = why === 'left';
  if (left && !NET.seen) return netAbort();
  $('oTitle').textContent = won ? 'YOU WIN' : 'YOU LOSE';
  $('oStats').textContent = '';
  const st = $('oStats');
  const line = (label, value) => { const d = document.createElement('div'); d.append(label + ' '); const b = document.createElement('b'); b.textContent = value; d.append(b); st.append(d); };
  if (left) line(NET.opp.name + ' left the match.', '');
  if (why === 'quit') line('You left the match.', '');
  line('You', `${G.scores[me]} – ${G.scores[op]}`);
  line('Against', NET.opp.name);
  line('Longest rally', String(G.longest));
  $('oNew').hidden = true;
  overButtons(true);
  if (won) Sound.win(); else Sound.over();
  if (Online) Online.matchOver({ uid: NET.opp.uid, name: NET.opp.name, won, my: G.scores[me], op: G.scores[op] });
  const ch = NET.chan;
  setTimeout(() => { if (ch) ch.leave(); if (NET.chan === ch) NET.chan = null; }, 1500);
  setTimeout(() => { if (phase === 'over') showScreen('over'); }, 600);
}
function netAbort() {
  NET.ended = true;
  const m = NET.m;
  netClose();
  toMenu();
  if (Online) Online.matchAborted(m);
}
function forfeit() {
  if (mode !== 'online' || NET.ended) return toMenu();
  endOnline(false, 'quit');
}
function netClose() {
  if (NET.chan) {
    if (!NET.ended) { NET.bye = true; netSend(); if (Online) Online.matchOver(null); }
    const ch = NET.chan;
    NET.chan = null;
    setTimeout(() => ch.leave(), 300);
  }
  NET.ended = true;
}

/* ------------------------------------------------------------------ UI */
function showScreen(id) {
  for (const s of ['menu', 'pause', 'over']) $(s).hidden = s !== id;
}
function overButtons(online) {
  $('bAgain').hidden = online;
  $('bNext').hidden = !online;
  const canAdd = online && Online && NET.opp && NET.opp.uid && !Online.isFriend(NET.opp.uid);
  $('bFriend').hidden = !canAdd;
  if (canAdd) $('bFriend').textContent = `Add ${NET.opp.name} as a friend`;
}
let bannerT = 0;
function banner(big, sub, secs, color) {
  const el = $('banner');
  $('bnBig').textContent = big;
  $('bnSub').textContent = sub || '';
  el.style.setProperty('--dur', secs + 's');
  el.style.setProperty('--bc', color || '#35e0ff');
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  bannerT = secs;
}
function pop(text) {
  const el = $('hPop');
  el.textContent = text;
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
}
function hint(text) {
  const el = $('hint');
  el.textContent = text;
  el.classList.toggle('on', !!text);
}
let tipTimer = 0;
function showTip(text) {
  const el = $('tip');
  el.textContent = text; el.style.opacity = '1';
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => { el.style.opacity = '0'; }, 9000);
}
function flash() {
  const el = $('flash');
  el.classList.add('on');
  setTimeout(() => el.classList.remove('on'), 60);
}
let hudDirty = true;
function pips(el, n, on) {
  let s = '';
  for (let i = 0; i < n; i++) s += `<i class="${i < on ? 'on' : ''}"></i>`;
  el.innerHTML = s;
}
function drawHud() {
  hudDirty = false;
  if (mode === 'arcade') {
    $('hScore').textContent = G.score.toLocaleString();
    $('hBest').textContent = 'BEST ' + Math.max(best.score, G.score).toLocaleString();
    $('hLevel').textContent = 'LEVEL ' + G.level;
    $('hLevel').style.color = '#' + themeGoal.getHexString();
    pips($('hCpu'), CPU_HEARTS, G.cpu);
    pips($('hLives'), LIVES, G.lives);
  } else if (mode === 'versus' || mode === 'online') {
    $('vs0').querySelector('b').textContent = G.scores[0];
    $('vs1').querySelector('b').textContent = G.scores[1];
  }
}
function refreshSound() {
  $('bSound').classList.toggle('off', !Sound.on);
  $('bSound2').textContent = 'Sound: ' + (Sound.on ? 'on' : 'off');
}
function toggleSound() {
  Sound.on = !Sound.on;
  store.set('sound', Sound.on);
  Sound.wake();
  refreshSound();
}
function refreshMenu() {
  $('mBest').innerHTML = best.score ? `Best <b>${best.score.toLocaleString()}</b> · level ${best.level}` : '';
  $('mKeys').innerHTML = touchFirst
    ? '<b>Drag</b> anywhere to move your hand, <b>tap</b> to serve. Swipe as you hit to curve the ball.<br>Split screen: each player drags on their own half.'
    : '<b>Arcade:</b> mouse, arrows or WASD to move your hand · <b>click / Space</b> to serve · <b>Esc</b> pause · <b>M</b> sound<br>' +
      '<b>Split screen:</b> P1 <b>WASD + Space</b> (or the mouse) · P2 <b>arrows + Enter</b> (or a controller)';
  for (const b of document.querySelectorAll('#skins button')) b.classList.toggle('on', +b.dataset.skin === skin);
  refreshSound();
}
function setSkin(i) {
  skin = clamp(i | 0, 0, SKINS.length - 1);
  store.set('skin', skin);
  dress(hands[0], skin);
  if (Online) Online.skin = skin;
  refreshMenu();
}
{
  const box = $('skins');
  SKINS.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'sw';
    b.dataset.skin = i;
    b.style.background = '#' + c.toString(16).padStart(6, '0');
    b.setAttribute('aria-label', 'Skin tone ' + (i + 1));
    b.addEventListener('click', () => setSkin(i));
    box.append(b);
  });
}

$('bArcade').addEventListener('click', () => start('arcade'));
$('bVersus').addEventListener('click', () => start('versus'));
$('bOnline').addEventListener('click', () => { Sound.wake(); if (Online) { showScreen(null); Online.open(); } });
$('bSound2').addEventListener('click', toggleSound);
$('bSound').addEventListener('click', (e) => { toggleSound(); e.currentTarget.blur(); });
$('bPause').addEventListener('click', (e) => { e.currentTarget.blur(); (paused || overlay) ? resume() : pause(); });
$('bResume').addEventListener('click', resume);
$('bRestart').addEventListener('click', () => start(mode));
$('bLeave').addEventListener('click', forfeit);
$('bQuit').addEventListener('click', () => { if (mode === 'online' && !NET.ended) forfeit(); toMenu(); });
$('bAgain').addEventListener('click', () => start(mode));
$('bMenu').addEventListener('click', toMenu);
$('bNext').addEventListener('click', () => { toMenu(); showScreen(null); if (Online) { Online.open(); Online.find(); } });
$('bFriend').addEventListener('click', () => {
  if (Online && NET.opp) Online.addFriend(NET.opp.uid, NET.opp.name);
  $('bFriend').hidden = true;
});

/* --------------------------------------------------------------- input */
const GAME_KEYS = new Set(['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const inGame = () => mode !== 'attract' && !paused && !overlay && phase !== 'over';
const typing = (e) => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
window.addEventListener('keydown', (e) => {
  if (typing(e)) return;
  if (inGame() && GAME_KEYS.has(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'Escape' && e.shiftKey) return;        // the hub's own exit
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (paused || overlay) resume(); else if (inGame()) pause();
    return;
  }
  if (e.code === 'KeyM') { toggleSound(); return; }
  if (!inGame()) return;
  if ((mode === 'arcade' || mode === 'online') && (e.code === 'Space' || e.code === 'Enter')) serve(mode === 'online' ? NET.side : 0);
  if (mode === 'versus') {
    if (e.code === 'Space') serve(0);
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'ShiftRight') serve(1);
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); if (inGame() && mode !== 'online') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && inGame() && mode !== 'online') pause(); });

const mouseSide = () => (mode === 'online' ? NET.side : 0);
const vpAt = (x, y) => vps.find((v) => x >= v.l && x < v.l + v.w && y >= v.t && y < v.t + v.h) || vps[0];
const touches = new Map();
canvas.addEventListener('pointerdown', (e) => {
  Sound.wake();
  if (!inGame()) return;
  if (e.pointerType === 'mouse') {
    if (e.button === 0) serve(mouseSide());
    return;
  }
  const vp = vpAt(e.clientX, e.clientY);
  touches.set(e.pointerId, { p: vp.p, vp, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false });
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
  const c = ctl[vp.p];
  c.direct = true; c.tx = c.x; c.ty = c.y;
});
window.addEventListener('pointermove', (e) => {
  if (!inGame()) return;
  if (e.pointerType === 'mouse') {
    // The mouse points straight at where your hand goes.
    const p = mouseSide(), vp = vpOf[p];
    if (!vp) return;
    const nx = ((e.clientX - vp.l) / vp.w) * 2 - 1, ny = -(((e.clientY - vp.t) / vp.h) * 2 - 1);
    const c = ctl[p];
    c.direct = true;
    c.tx = clamp(nx * vp.visW / 2 * 1.3 * (p === 1 ? -1 : 1), -PX, PX);
    c.ty = clamp(ny * vp.visH / 2 * 1.3, -PY, PY);
    return;
  }
  const t = touches.get(e.pointerId);
  if (!t) return;
  // A finger drags the hand along rather than sitting on top of it.
  const c = ctl[t.p], mirror = t.p === 1 ? -1 : 1;
  c.direct = true;
  c.tx = clamp(c.tx + (e.clientX - t.x) / t.vp.w * t.vp.visW * 1.5 * mirror, -PX, PX);
  c.ty = clamp(c.ty - (e.clientY - t.y) / t.vp.h * t.vp.visH * 1.5, -PY, PY);
  t.x = e.clientX; t.y = e.clientY;
  if (Math.hypot(t.x - t.sx, t.y - t.sy) > 12) t.moved = true;
});
const endTouch = (e) => {
  const t = touches.get(e.pointerId);
  if (!t) return;
  touches.delete(e.pointerId);
  if (!t.moved && performance.now() - t.t < 350) serve(t.p);
};
window.addEventListener('pointerup', endTouch);
window.addEventListener('pointercancel', endTouch);

/* ---------------------------------------------------------------- loop */
let last = performance.now();
function update(dt) {
  time += dt;
  updateControls(dt);
  if (mode === 'online' && NET.chan) netUpdate(dt);
  if (B.attached >= 0) {
    const c = ctl[B.attached];
    const s = B.attached === 0 ? -1 : 1;
    B.x = c.x; B.y = c.y + 0.04; B.z = planeZ(B.attached) + s * 0.04;
  }
  if (phase === 'serve' && autoServe && (phaseT -= dt) <= 0) launch(B.attached);
  if (phase === 'play' || phase === 'point') {
    acc += dt;
    while (acc >= STEP) { acc -= STEP; if (mode === 'online') stepBallOnline(STEP); else stepBall(STEP); }
  } else acc = 0;
  if (phase === 'point' && (phaseT -= dt) <= 0) {
    if (mode === 'attract') servePrep(nextServer); else afterPoint();
  }
  if (phase === 'level' && (phaseT -= dt) <= 0) servePrep(0);
}

function effects(dt) {
  themeCol.lerp(themeGoal, 1 - Math.exp(-dt * 2.5));
  for (const m of themed) m.color.copy(themeCol);
  ballLight.color.copy(themeCol);

  // Ball, its glow tinted by how much curve it carries.
  ballMesh.visible = B.shown;
  ballMesh.position.set(B.x, B.y, B.z);
  const spin = clamp(Math.hypot(B.sx, B.sy) / SMAX, 0, 1);
  ballGlow.material.color.copy(themeCol).lerp(spinCol, spin);
  ballGlow.scale.setScalar(R * (8 + spin * 3));

  // Trail.
  if (B.shown && B.attached < 0) { history.unshift(B.x, B.y, B.z); if (history.length > TRAIL * 3) history.length = TRAIL * 3; }
  else history.length = 0;
  for (let i = 0; i < TRAIL; i++) {
    const s = trail[i];
    if (i * 3 + 2 < history.length && i > 0) {
      s.visible = true;
      s.position.set(history[i * 3], history[i * 3 + 1], history[i * 3 + 2]);
      const f = 1 - i / TRAIL;
      s.material.opacity = 0.35 * f;
      s.material.color.copy(ballGlow.material.color);
      s.scale.setScalar(R * 3.2 * (0.4 + 0.6 * f));
    } else s.visible = false;
  }

  // Depth ring and wall spots.
  const showRing = B.shown && phase !== 'level' && phase !== 'netwait';
  ring.visible = showRing;
  ring.position.z = B.z;
  const viewer = mode === 'online' ? NET.side : 0;
  const coming = B.attached < 0 && (viewer === 0 ? B.vz > 0 : B.vz < 0);
  if (coming) ringMat.color.setRGB(1, 1, 1); else ringMat.color.copy(themeCol);
  ringMat.opacity = 0.35 + 0.55 * clamp(1 - Math.abs(B.z - planeZ(viewer)) / D, 0, 1);
  for (const m of marks) m.visible = showRing;
  const zNear = mode === 'versus' ? Math.min(-B.z, B.z + D) : Math.abs(B.z - planeZ(viewer));
  markMat.opacity = 0.7 * clamp((zNear - 0.6) / 2.5, 0, 1);
  marks[0].position.set(B.x, -HH + 0.006, B.z);
  marks[1].position.set(B.x, HH - 0.006, B.z);
  marks[2].position.set(-HW + 0.006, B.y, B.z);
  marks[3].position.set(HW - 0.006, B.y, B.z);

  for (const h of hands) poseHand(h, dt);

  // Sparks.
  const damp = Math.exp(-dt * 2.2);
  for (let i = 0; i < PN; i++) {
    const p = parts[i], j = i * 3;
    if (p.life > 0) {
      p.life -= dt;
      p.vx *= damp; p.vy *= damp; p.vz *= damp;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const f = Math.max(0, p.life / p.max);
      pPos[j] = p.x; pPos[j + 1] = p.y; pPos[j + 2] = p.z;
      pCol[j] = p.r * f; pCol[j + 1] = p.g * f; pCol[j + 2] = p.b * f;
    } else { pCol[j] = pCol[j + 1] = pCol[j + 2] = 0; }
  }
  pGeo.attributes.position.needsUpdate = true;
  pGeo.attributes.color.needsUpdate = true;

  shake.k = Math.max(0, shake.k - dt * 0.5);
  shake.x = rand(-1, 1) * shake.k; shake.y = rand(-1, 1) * shake.k;
}

function placeCam(vp) {
  const cam = cams[vp.p], c = ctl[vp.p], s = vp.p === 0 ? 1 : -1, z0 = vp.p === 0 ? 0 : -D;
  let ox = 0, oy = 0;
  if (mode === 'attract') { ox = Math.sin(time * 0.23) * 0.5; oy = Math.sin(time * 0.17) * 0.25; }
  // Eyes sit a little above and behind the hand, like holding it up in front of you.
  cam.position.set(c.x * PARALLAX + ox + shake.x, c.y * PARALLAX + oy + shake.y + 0.12, z0 + s * vp.dist);
  cam.lookAt(c.x * PARALLAX * 0.4 + ox * 0.3, c.y * PARALLAX * 0.4 + oy * 0.3, z0 - s * D);
}

function render() {
  const h = window.innerHeight, split = vps.length > 1;
  renderer.setScissorTest(split);
  for (const vp of vps) {
    placeCam(vp);
    // Your own hand is a touch see-through, the far one solid.
    setHandOpacity(hands[vp.p], true);
    setHandOpacity(hands[1 - vp.p], false);
    const y = h - vp.t - vp.h;
    renderer.setViewport(vp.l, y, vp.w, vp.h);
    if (split) renderer.setScissor(vp.l, y, vp.w, vp.h);
    renderer.render(scene, cams[vp.p]);
  }
}

function frameLoop(now) {
  requestAnimationFrame(frameLoop);
  const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
  last = now;
  if (!paused) {
    update(dt);
    effects(dt);
    if (bannerT > 0) bannerT -= dt;
  }
  if (hudDirty) drawHud();
  render();
}

// Exposed for testing in the browser console.
window.TV = { B, G, ctl, NET, get phase() { return phase; }, get mode() { return mode; }, start, serve, toMenu };

if (Online) {
  Online.skin = skin;
  Online.init({
    startMatch: startOnline,
    back: () => { if (mode === 'attract') showScreen('menu'); },
    playCpu: () => start('arcade'),
    chime: () => Sound.chime(),
  });
}
layout();
toMenu();
requestAnimationFrame(frameLoop);
