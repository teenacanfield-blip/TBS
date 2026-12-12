/* Tunnel Volley: first-person paddle ball, two ways.
 *
 *   Pong    down a tunnel, your bare hand as the paddle, off all four walls.
 *   Tennis  on a court with a racket: gravity, bounces, a net, in and out,
 *           and real tennis scoring.
 *
 * Both are played in first person with your own hand, on any of the maps in
 * maps.js. Modes: Arcade against a robot hand, split screen for two on one
 * screen, and online (online.js finds the opponent; the match is played here).
 * Mouse, keyboard, touch, or a controller (analog stick, with rumble).
 */
import * as THREE from 'three';
import { SKINS, makeHand, dressHand, poseHand } from './hand.js';
import { MAPS, mapById, buildArena } from './maps.js';

const Online = window.TVOnline || null;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = (a, b) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.5;

/* ----------------------------------------------------------------- rules */
const PONG = { W: 4, H: 3, D: 14 };                       // the tunnel
const TEN = { D: 18, CW: 3.0, BL: 0.6, NET_H: 0.85 };     // the court: length between players, half width, baseline inset, net
const HW = PONG.W / 2, HH = PONG.H / 2;
const PARALLAX = 0.25;                  // your head leans with your hand
const ENG = 0.2;                        // an edge hit adds this share of forward speed sideways
const SPIN_K = 0.0042, SMAX = 0.032;    // hand movement at the hit -> curve
const SPIN_DECAY = 0.05, WALL_SPIN = 0.4, MAX_LAT = 0.9;
const KEY_SPEED = 6.5, PAD_SPEED = 7.5;
const STEP = 1 / 240;                   // fixed physics step, so online players agree
const LIVES = 5, CPU_HEARTS = 3, VS_TARGET = 7, VS_GAMES = 3, CUP_GAMES = 2;
const ROUNDS = ['First round', 'Second round', 'Quarterfinal', 'Semifinal', 'Final'];
const ROBOT_LEVEL = [1, 3, 5, 7, 9];
const TIPS = [
  'Make the robot miss three times',
  'Move your hand as you hit and the ball curves',
  'Hit with the edge of your hand for a sharper angle',
  'The robot starts reading your curves',
  'Faster ball, sharper robot',
];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchFirst = matchMedia('(pointer: coarse)').matches;

// Values that depend on the game being played; setGame() fills them in.
let GM = 'pong', D = PONG.D, R = 0.14, XMAX = 1.55, YMIN = -1.05, YMAX = 1.05, RX = 0.45, RY = 0.45, GRAV = 7.5;
function setGame(gm) {
  GM = gm === 'tennis' ? 'tennis' : 'pong';
  // On court you reach for the ball: the zone is the racket plus most of a
  // racket around it. Clean hits still come off the middle of the strings.
  if (GM === 'tennis') { D = TEN.D; R = 0.11; XMAX = TEN.CW + 0.7; YMIN = 0.3; YMAX = 2.05; RX = 0.66; RY = 0.74; }
  else { D = PONG.D; R = 0.14; XMAX = HW - 0.45; YMIN = -(HH - 0.45); YMAX = HH - 0.45; RX = 0.45; RY = 0.45; }
  document.body.classList.toggle('tennis', GM === 'tennis');
  document.body.classList.toggle('pong', GM === 'pong');
}
const SWEET_X = 0.34, SWEET_Y = 0.42;   // the middle of the strings
const planeZ = (p) => (GM === 'tennis' ? (p === 0 ? 0 : -D) : (p === 0 ? -R : -D + R));

const store = {
  get(k, d) { try { const v = localStorage.getItem('tunnelVolley.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('tunnelVolley.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
};
const prefs = Object.assign({ gm: 'pong', map: 'neon' }, store.get('prefs', {}));
if (!MAPS.some((m) => m.id === prefs.map)) prefs.map = 'neon';
if (prefs.gm !== 'tennis') prefs.gm = 'pong';

/* ----------------------------------------------------------------- sound */
const Sound = {
  ctx: null, master: null, noiseBuf: null, on: store.get('sound', true),
  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      const n = Math.floor(this.ctx.sampleRate * 0.3);
      this.noiseBuf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  out(pan) {
    if (this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(this.master); return p; }
    return this.master;
  },
  // A cap on how many sounds can start in a tenth of a second, so nothing
  // can ever flood the audio and stall the page.
  budget() {
    const now = this.ctx.currentTime;
    if (now - (this.win || 0) > 0.1) { this.win = now; this.count = 0; }
    return ++this.count <= 10;
  },
  tone(f, dur, type = 'square', vol = 0.12, f2 = 0, pan = 0, delay = 0) {
    if (!this.on || !this.ctx || !this.budget()) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.out(pan));
    o.start(t); o.stop(t + dur + 0.03);
  },
  noise(dur, freq, q, vol, pan = 0) {
    if (!this.on || !this.ctx || !this.budget()) return;
    const t = this.ctx.currentTime, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out(pan));
    s.start(t); s.stop(t + dur + 0.02);
  },
  // A bare-hand slap in the tunnel; a strung racket on the court.
  hit(near, speed, pan) {
    if (GM === 'tennis') {
      this.noise(0.06, near ? 1800 : 1400, 1.2, near ? 0.5 : 0.3, pan);
      this.tone(near ? 210 : 170, 0.07, 'sine', near ? 0.18 : 0.1, 120, pan);
      return;
    }
    this.noise(0.05, 2400, 0.8, near ? 0.35 : 0.2, pan);
    this.tone((near ? 520 : 390) + speed * 18, 0.07, 'square', near ? 0.08 : 0.05, 0, pan);
    this.tone(near ? 160 : 120, 0.09, 'sine', near ? 0.16 : 0.09, 70, pan);
  },
  wall(depth, pan) { this.tone(240, 0.06, 'triangle', 0.13 * (1 - depth * 0.7), 0, pan); },
  bounce(depth, pan) { this.tone(120, 0.08, 'sine', 0.16 * (1 - depth * 0.6), 60, pan); this.noise(0.03, 900, 1, 0.08 * (1 - depth * 0.6), pan); },
  net() { this.noise(0.18, 500, 0.7, 0.25); },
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
const scene = new THREE.Scene();
const cams = [new THREE.PerspectiveCamera(58, 1, 0.05, 400), new THREE.PerspectiveCamera(58, 1, 0.05, 400)];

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
function frame(w, h, t, mat) {
  const g = new THREE.Group();
  const hb = new THREE.BoxGeometry(w + t, t, t), vb = new THREE.BoxGeometry(t, h - t, t);
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(hb, mat); a.position.y = s * h / 2; g.add(a);
    const b = new THREE.Mesh(vb, mat); b.position.x = s * w / 2; g.add(b);
  }
  return g;
}

// The map: built on demand, kept until the game or map changes.
const accent = new THREE.Color(0x35e0ff);
let arena = null, arenaKey = '';
function useArena(gm, mapId) {
  const k = gm + ':' + mapId;
  if (k === arenaKey) return;
  if (arena) arena.dispose();
  arena = buildArena(scene, gm, mapId, gm === 'tennis' ? TEN : PONG);
  arenaKey = k;
  GRAV = arena.gravity;
  accent.copy(arena.accent);
}

// Tunnel only: the depth ring and the spots on the walls level with the ball.
const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
const ring = frame(PONG.W - 0.03, PONG.H - 0.03, 0.035, ringMat);
scene.add(ring);
const markMat = new THREE.MeshBasicMaterial({ color: 0x35e0ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
const marks = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.168, 24), markMat); scene.add(m); return m; });
marks[0].rotation.x = -Math.PI / 2; marks[1].rotation.x = Math.PI / 2;
marks[2].rotation.y = Math.PI / 2; marks[3].rotation.y = -Math.PI / 2;
// Court only: the ball's shadow on the ground, the best clue to where it will land.
const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2;
scene.add(shadow);
// Court only: a ring where the ball will reach your racket. Put the racket
// on it. It turns green when you are there.
const markerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
const marker = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.36, 40), markerMat);
marker.scale.y = 1.24;
marker.renderOrder = 17;
scene.add(marker);
const markerDot = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), markerMat);
markerDot.renderOrder = 17;
scene.add(markerDot);
const markerGood = new THREE.Color(0x5dff9e), markerIdle = new THREE.Color(0xffffff);

// The ball. It is drawn over everything, so a hand never hides it.
const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1, roughness: 0.8, fog: false, depthTest: false });
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), ballMat);
ballMesh.renderOrder = 20;
const ballGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x35e0ff, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }));
ballGlow.renderOrder = 19;
scene.add(ballMesh, ballGlow);
const ballLight = new THREE.PointLight(0x35e0ff, 5, 0, 1.4);
scene.add(ballLight);
const spinCol = new THREE.Color(0xff3df0), tennisYellow = new THREE.Color(0xd9ff3a);
const TRAIL = 14;
const trail = [];
for (let i = 0; i < TRAIL; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 }));
  s.renderOrder = 18;
  scene.add(s); trail.push(s);
}
const history = [];

/* ---------------------------------------------------------------- hands */
const hands = [makeHand(scene, 0), makeHand(scene, 1)];
hands[1].root.rotation.y = Math.PI;
const SLEEVES = [0x1fa6c4, 0xd2493c];
function dress(p, look) { dressHand(hands[p], look, SLEEVES[p], p === 0 ? 0x35e0ff : 0xff6a5a); }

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
const NET = { side: 0, opp: { name: '' }, frozen: false };
function layout() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  if (mode === 'online') vps = [{ p: NET.side, l: 0, t: 0, w, h }];
  else if (mode !== 'versus') vps = [{ p: 0, l: 0, t: 0, w, h }];
  else if (w >= h) vps = [{ p: 0, l: 0, t: 0, w: w / 2, h }, { p: 1, l: w / 2, t: 0, w: w / 2, h }];
  else vps = [{ p: 1, l: 0, t: 0, w, h: h / 2 }, { p: 0, l: 0, t: h / 2, w, h: h / 2 }];
  for (const vp of vps) {
    const a = vp.w / vp.h, cam = cams[vp.p];
    cam.fov = GM === 'tennis' ? (a < 1 ? 74 : 62) : 58;
    const tan = Math.tan(cam.fov * Math.PI / 360);
    // Pong: back off until the whole mouth of the tunnel fits.
    vp.dist = Math.max(PONG.H * 1.03 / (2 * tan), PONG.W * (a < 1 ? 0.92 : 1.03) / (2 * tan * a));
    vp.visW = 2 * vp.dist * tan * a;
    vp.visH = 2 * vp.dist * tan;
    cam.aspect = a;
    cam.updateProjectionMatrix();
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
  } else {
    const me = mode === 'online' ? NET.side : 0;
    $('vs' + me).style.left = (w * 0.36) + 'px';
    $('vs' + (1 - me)).style.left = (w * 0.64) + 'px';
    $('vs0').style.top = $('vs1').style.top = '12px';
  }
}
window.addEventListener('resize', layout);

/* ---------------------------------------------------------------- state */
const B = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0, speed: 8, attached: 0, live: false, shown: true, to: 1, bnc: 0 };
const mkCtl = () => ({ x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0, vx: 0, vy: 0, kvx: 0, kvy: 0, direct: false, padX: 0, padY: 0 });
const ctl = [mkCtl(), mkCtl()];
const mkAi = () => ({ plan: false, react: 0, rethink: 0, ex: 0, ey: 0, tx: 0, ty: 0 });
const ai = [mkAi(), mkAi()];
const assist = [{ on: false, x: 0, y: 0, w: 0, t: 1 }, { on: false, x: 0, y: 0, w: 0, t: 1 }];
const G = { level: 1, round: 1, score: 0, lives: LIVES, cpu: CPU_HEARTS, seq: [], rally: 0, longest: 0, curves: 0, why: '' };
let phase = 'menu', phaseT = 0, autoServe = false, nextServer = 0, paused = false, overlay = false, time = 0, acc = 0;
let best = store.get('best', { score: 0, level: 1 });
let bestCup = store.get('bestCup', { rounds: 0 });
let skin = clamp(store.get('skin', 1) | 0, 0, SKINS.length - 1);
const shake = { x: 0, y: 0, k: 0 };

const isHuman = (p) => mode === 'versus' || (mode === 'arcade' && p === 0) || (mode === 'online' && p === NET.side);
// Who decides what happened to a ball heading for side p: you, unless it is
// heading for the other player online.
const decides = (p) => mode !== 'online' || p === NET.side;
const aiLevel = () => mode === 'attract' ? 7 : GM === 'tennis' && mode === 'arcade' ? ROBOT_LEVEL[G.round - 1] : G.level;
const baseSpeed = () => {
  if (GM === 'tennis') return mode === 'arcade' ? Math.min(9 + 0.5 * (aiLevel() - 1), 13) : 10.5;
  return mode === 'arcade' ? Math.min(7.5 + 0.6 * (G.level - 1), 14) : mode === 'attract' ? 9 : 8.5;
};
const maxSpeed = () => mode === 'arcade' ? Math.min(13 + 0.8 * G.level, 22) : 18;
const names = () => mode === 'online' ? (NET.side === 0 ? ['YOU', NET.opp.name.toUpperCase()] : [NET.opp.name.toUpperCase(), 'YOU'])
  : mode === 'arcade' ? ['YOU', 'ROBOT'] : ['PLAYER 1', 'PLAYER 2'];

/* --------------------------------------------------------------- scores */
// Every finished point goes on a list of winners and the score is read back
// from that list, so both online players always agree on it.
function pongState(seq, target) {
  const s = [0, 0];
  let winner = -1;
  for (const w of seq) { if (winner >= 0) break; s[w]++; if (s[w] >= target) winner = w; }
  return { s, winner, server: seq.length ? 1 - seq[seq.length - 1] : 0 };
}
function tennisState(seq, target) {
  const pts = [0, 0], games = [0, 0];
  let server = 0, winner = -1, gameJustWon = -1;
  for (const w of seq) {
    if (winner >= 0) break;
    gameJustWon = -1;
    pts[w]++;
    if (pts[w] >= 4 && pts[w] - pts[1 - w] >= 2) {
      games[w]++; pts[0] = pts[1] = 0; server = 1 - server; gameJustWon = w;
      if (games[w] >= target) winner = w;
    }
  }
  return { pts, games, server, winner, gameJustWon };
}
const CALLS = ['0', '15', '30', '40'];
function pointCall(st, p) {
  const a = st.pts[p], b = st.pts[1 - p];
  if (a >= 3 && b >= 3) return a > b ? 'AD' : '40';
  return CALLS[Math.min(a, 3)];
}
const matchGames = () => (mode === 'arcade' ? CUP_GAMES : VS_GAMES);
const scoreState = () => (GM === 'tennis' ? tennisState(G.seq, matchGames()) : pongState(G.seq, VS_TARGET));

/* ------------------------------------------------------------- physics */
/* Spin is curve per unit of depth travelled, so a curved shot bends by the
   same amount whatever the speed. The AI's prediction runs this same code. */
function integratePong(s, h) {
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
/* Tennis: gravity, sidespin (sx) curving it and topspin (sy) pulling it down
   faster, a bounce off the court that kicks on with topspin, and the net. */
const tev = { bounce: false, net: false, bx: 0, bz: 0 };
function integrateTennis(s, h) {
  tev.bounce = tev.net = false;
  const vz2 = s.vz * s.vz, pz = s.z;
  s.vx += s.sx * vz2 * h;
  s.vy -= (GRAV + s.sy * vz2) * h;
  const dec = Math.exp(-Math.abs(s.vz) * h * SPIN_DECAY);
  s.sx *= dec; s.sy *= dec;
  s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;
  const zn = -D / 2;
  if ((pz - zn) * (s.z - zn) < 0 && s.y - R < TEN.NET_H && Math.abs(s.x) < TEN.CW + 0.55) {
    s.z = zn + Math.sign(pz - zn) * R;
    s.vz = -s.vz * 0.15; s.vx *= 0.3; s.sx = 0;
    tev.net = true;
  }
  if (s.y < R && s.vy < 0) {
    const impact = -s.vy;
    s.y = R;
    if (impact < 0.9) {
      // Too slow to bounce: it rolls, slowing down. Not a bounce.
      s.vy = 0; s.sy = 0;
      const fr = Math.exp(-h * 1.2);
      s.vx *= fr; s.vz *= fr;
    } else {
      s.vy = impact * 0.72;
      s.vx *= 0.86;
      s.vz *= clamp(0.84 + s.sy * 6, 0.7, 1.02);
      s.sy *= 0.4;
      tev.bounce = true; tev.bx = s.x; tev.bz = s.z;
    }
  }
}

const sim = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0 };
// Where the ball will be when it reaches side p.
function predict(p, spinSense) {
  Object.assign(sim, { x: B.x, y: B.y, z: B.z, vx: B.vx, vy: B.vy, vz: B.vz, sx: B.sx * spinSense, sy: B.sy * (GM === 'tennis' ? 1 : spinSense) });
  const zt = planeZ(p), h = GM === 'tennis' ? 1 / 120 : 1 / 60;
  let bounces = 0;
  for (let i = 0; i < 600; i++) {
    if ((p === 0 && sim.vz > 0 && sim.z >= zt) || (p === 1 && sim.vz < 0 && sim.z <= zt)) break;
    if (GM === 'tennis') { integrateTennis(sim, h); if (tev.bounce && ++bounces >= 2) break; }
    else integratePong(sim, h);
  }
  return sim;
}

/* ------------------------------------------------------------- hitting */
function tryHit(p) {
  const c = ctl[p];
  const dx = B.x - c.x, dy = B.y - c.y;
  if (Math.abs(dx) > RX + R * 0.7 || Math.abs(dy) > RY + R * 0.7) return false;
  if (GM === 'tennis') { hands[p].reach = { x: dx, y: dy }; hitTennis(p, dx, dy); } else hitPong(p, dx, dy);
  B.to = 1 - p; B.bnc = 0;
  G.rally++;
  G.longest = Math.max(G.longest, G.rally);
  slapFx(p);
  if (isHuman(p)) { if (!reduceMotion) shake.k = Math.max(shake.k, 0.05); rumble(p, 0.45, 70); }
  ai[0].plan = ai[1].plan = false;
  return true;
}
function hitPong(p, dx, dy) {
  const c = ctl[p];
  B.speed = Math.min(B.speed * 1.035 + 0.04, maxSpeed());
  B.vz = (p === 0 ? -1 : 1) * B.speed;
  const ex = clamp(dx / RX, -1, 1), ey = clamp(dy / RY, -1, 1);
  B.vx = B.vx * 0.9 + ex * ENG * B.speed;
  B.vy = B.vy * 0.9 + ey * ENG * B.speed;
  B.sx = clamp(c.vx * SPIN_K, -SMAX, SMAX);
  B.sy = clamp(c.vy * SPIN_K, -SMAX, SMAX);
  if (!isHuman(p) && mode !== 'online') {
    // A sharper robot puts its own curve on the ball and aims away from you.
    const L = aiLevel(), k = clamp((L - 2) * 0.12, 0, 0.8);
    B.sx = clamp(B.sx + rand(-1, 1) * SMAX * k, -SMAX, SMAX);
    B.sy = clamp(B.sy + rand(-1, 1) * SMAX * k * 0.7, -SMAX, SMAX);
    B.vx += Math.sign(-ctl[1 - p].x || rand(-1, 1)) * B.speed * 0.07 * k;
  }
  B.z = planeZ(p);
  const curved = Math.hypot(B.sx, B.sy) > SMAX * 0.5;
  if (mode === 'arcade' && p === 0) {
    G.score += 10 * G.level;
    if (curved) { G.score += 15 * G.level; G.curves++; pop('CURVE  +' + (25 * G.level)); }
    hudDirty = true;
  } else if (curved && isHuman(p) && mode !== 'attract') pop('CURVE');
}
/* Aim a tennis shot from where the ball is: land it at depth (0 = the net,
   1 = the baseline) across the far half at aimX, at about `power`, softening
   it until it clears the net. */
function shoot(p, aimX, depth, power, topspin, sidespin) {
  const dir = p === 0 ? -1 : 1, half = D / 2 - TEN.BL;
  const zT = -D / 2 + dir * depth * half;
  let S = power;
  for (let i = 0; i < 7; i++) {
    const T = Math.max(0.25, Math.abs(zT - B.z) / S);
    const a = GRAV + topspin * S * S;
    const vy = (R - B.y + 0.5 * a * T * T) / T;
    const tn = Math.abs(-D / 2 - B.z) / S;
    const yn = B.y + vy * tn - 0.5 * a * tn * tn;
    if (yn > TEN.NET_H + R + 0.12 || i === 6) {
      B.vz = dir * S; B.vy = vy;
      B.vx = (aimX - B.x) / T - 0.5 * sidespin * S * S * T;
      B.sx = sidespin; B.sy = topspin; B.speed = S;
      return;
    }
    S *= 0.88;
  }
}
function hitTennis(p, dx, dy) {
  const c = ctl[p], CW = TEN.CW;
  B.z = planeZ(p);
  const off = Math.min(1.3, Math.hypot(dx / SWEET_X, dy / SWEET_Y) * 0.8);
  if (isHuman(p)) {
    // Steer with where the ball meets the strings and which way your hand is
    // moving; swing up for topspin and depth, harder for pace. The sweet spot
    // is the middle of the racket: the edge sprays the ball about.
    const sp = Math.hypot(c.vx, c.vy);
    const wild = 1 + Math.max(0, sp - 6) * 0.06;
    const aimX = B.x * 0.1 + c.vx * 0.35 + clamp(dx / SWEET_X, -1.5, 1.5) * 1.1 + gauss() * (0.15 + 0.9 * off * off) * wild;
    const depth = 0.72 + clamp(c.vy, -6, 6) * 0.035 + gauss() * (0.04 + 0.2 * off * off) * wild;
    const power = baseSpeed() * (1 + clamp(sp * 0.04, 0, 0.35));
    shoot(p, clamp(aimX, -CW * 1.4, CW * 1.4), clamp(depth, 0.05, 1.3), power, clamp(c.vy * 0.003, -0.01, 0.025), clamp(c.vx * 0.0012, -0.012, 0.012));
  } else {
    // The robot aims away from you; the lower its level, the wilder it is.
    // Better robots aim closer to the lines, which brings their own errors.
    const L = aiLevel(), err = Math.max(0.4, 1.25 - 0.1 * L), derr = Math.max(0.07, 0.24 - 0.02 * L);
    const away = -Math.sign(ctl[1 - p].x || rand(-1, 1));
    const aimX = away * rand(0.3, 0.75 + 0.03 * L) * CW + gauss() * err;
    const depth = rand(0.55, 0.82 + 0.012 * L) + gauss() * derr;
    shoot(p, clamp(aimX, -CW * 1.4, CW * 1.4), clamp(depth, 0.05, 1.3), baseSpeed() * rand(0.92, 1.12), rand(0, 0.012), rand(-0.006, 0.006));
  }
  if (mode === 'arcade' && p === 0) { G.score += 10; hudDirty = true; }
}
function slapFx(p) {
  hands[p].punch = 1;
  burst(B.x, B.y, B.z, p === 0 ? 0x9ff4ff : 0xff6a5a, GM === 'tennis' ? 10 : 18, 2.6, p === 0 ? -0.6 : 0.6);
  Sound.hit(isHuman(p) || mode === 'versus', B.speed, B.x / (GM === 'tennis' ? TEN.CW : HW) * 0.7);
}

/* Move the ball one step and call what happened. Whoever the ball is heading
   for (B.to) decides; online, that is only ever the player it is coming at. */
function stepBall(h) {
  if (NET.frozen) return;
  const pz = B.z, rec = B.to, hitter = 1 - rec;
  const listener = mode === 'online' ? NET.side : 0;
  if (GM === 'tennis') {
    integrateTennis(B, h);
    if (tev.net) { Sound.net(); if (B.live && decides(rec)) return resolve(rec, 'NET'); }
    if (tev.bounce && B.shown) {
      Sound.bounce(clamp(Math.abs(B.z - planeZ(listener)) / D, 0, 1), B.x / TEN.CW * 0.6);
      burst(B.x, 0.02, B.z, 0xffffff, 4, 0.8);
      if (B.live) {
        const sideOf = B.z > -D / 2 ? 0 : 1;
        if (sideOf !== rec) { if (decides(rec)) return resolve(rec, 'FAULT'); }
        else {
          B.bnc++;
          const inside = Math.abs(tev.bx) <= TEN.CW + R * 0.5 && (rec === 0 ? tev.bz <= -TEN.BL + R * 0.5 : tev.bz >= -D + TEN.BL - R * 0.5);
          if (B.bnc === 1 && !inside && decides(rec)) return resolve(rec, 'OUT');
          if (B.bnc >= 2 && decides(rec)) return resolve(hitter, '');
        }
      }
    }
  } else if (integratePong(B, h) && B.live) {
    Sound.wall(clamp(Math.abs(B.z - planeZ(listener)) / D, 0, 1), B.x / HW * 0.7);
    burst(B.x, B.y, B.z, accent, 5, 1.2);
  }
  if (!B.live) {
    // The ball flies on after a point; in the arcade tunnel it smashes into the back wall.
    if (GM === 'pong' && mode !== 'versus' && mode !== 'online' && B.shown && B.z < -D - 0.22) { burst(B.x, B.y, -D - 0.25, 0xffffff, 40, 3.5, 0.5); B.shown = false; }
    return;
  }
  const zp = planeZ(rec);
  const crossed = rec === 0 ? (B.vz > 0 && pz < zp && B.z >= zp) : (B.vz < 0 && pz > zp && B.z <= zp);
  if (!crossed) return;
  if (decides(rec)) {
    if (tryHit(rec)) { if (mode === 'online') netEvent('hit'); }
    else if (GM === 'tennis' && B.bnc === 0) resolve(rec, 'OUT');   // it was flying out: your point
    else resolve(hitter, '');
  } else {
    // Online, coming at them: hold it at their hand until they say what happened.
    B.z = zp;
    NET.frozen = true; NET.frozenT = 0;
  }
}
function resolve(w, why) {
  if (!B.live) return;
  B.live = false;
  G.why = why || '';
  if (mode === 'online') { NET.myPts.push([NET.lastN + 1, w]); netEvent('pt', w); }
  pointTo(w);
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
  if (GM === 'tennis') return aiTennis(p, dt);
  const a = ai[p], L = aiLevel();
  const toward = B.live && B.to === p && B.attached < 0;
  const maxSpd = Math.min(2.4 + 0.35 * (L - 1), 7);
  if (B.attached === p) {
    a.tx = Math.sin(time * 1.7 + p) * 0.6; a.ty = Math.cos(time * 1.3) * 0.35;
  } else if (toward) {
    if (!a.plan) {
      a.plan = true;
      a.react = Math.max(0.08, 0.38 - 0.03 * (L - 1));
      // How far off it will be: wide on level 1, tighter each level, and
      // wider again for a shot with curve or a sharp angle on it.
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
      const hit = predict(p, clamp((L - 3) / 9, 0, 1));
      a.tx = hit.x + a.ex; a.ty = hit.y + a.ey;
    }
  } else {
    a.plan = false;
    a.tx = B.x * 0.3; a.ty = B.y * 0.3;
  }
  aiMove(p, toward ? maxSpd : maxSpd * 0.5, dt);
}
function aiTennis(p, dt) {
  const a = ai[p], L = aiLevel();
  const toward = B.live && B.to === p && B.attached < 0;
  const maxSpd = Math.min(2.6 + 0.3 * (L - 1), 5);
  if (B.attached === p) { a.tx = Math.sin(time) * 0.4; a.ty = 1.25; }
  else if (toward) {
    if (!a.plan) {
      a.plan = true;
      a.react = Math.max(0.06, 0.34 - 0.03 * (L - 1));
      // How far off its racket will be: a low-level robot misjudges some balls.
      const m = Math.max(0.1, 0.62 - 0.06 * (L - 1));
      a.ex = rand(-m, m); a.ey = rand(-m, m) * 0.7;
      a.rethink = 0;
    }
    if (a.react > 0) a.react -= dt;
    else if ((a.rethink -= dt) <= 0) {
      a.rethink = 0.15;
      const hit = predict(p, 1);
      a.tx = hit.x + a.ex; a.ty = hit.y + a.ey;
    }
  } else { a.plan = false; a.tx = B.live ? B.x * 0.2 : 0; a.ty = 1.0; }
  aiMove(p, toward ? maxSpd : maxSpd * 0.6, dt);
}
function aiMove(p, spd, dt) {
  const c = ctl[p], a = ai[p], sp = spd * dt;
  const dx = clamp(a.tx, -XMAX, XMAX) - c.x, dy = clamp(a.ty, YMIN, YMAX) - c.y, d = Math.hypot(dx, dy);
  if (d > sp) { c.x += dx / d * sp; c.y += dy / d * sp; } else { c.x += dx; c.y += dy; }
}

/* ---- controllers: the left stick (or d-pad) moves your hand, A serves.
   In split screen two controllers play one each; with one, it plays
   player 2 and player 1 keeps the keyboard and mouse. */
const padPrevA = [false, false];
const padOn = [false, false];     // the stick has taken over from the mouse
const padRest = new Map();        // where each pad's stick sits when nobody touches it
const padPressed = new Set();     // pads that have had a button pressed
function padList() {
  let list = [];
  try { list = navigator.getGamepads ? [...navigator.getGamepads()].filter((g) => g && g.connected) : []; } catch (e) { return []; }
  for (const g of list) if (g.buttons.some((b) => b && b.pressed)) padPressed.add(g.index);
  // Real gamepads first. Other devices (wheels, joysticks, some drivers'
  // virtual pads) only count once someone presses a button on them.
  return list.filter((g) => g.mapping === 'standard' || padPressed.has(g.index))
    .sort((a, b) => (b.mapping === 'standard') - (a.mapping === 'standard'));
}
function padFor(p, list) {
  if (!isHuman(p) || !list.length) return null;
  if (mode === 'versus') return list.length >= 2 ? list[p] : p === 1 ? list[0] : null;
  return list[0];
}
function readPads() {
  const list = padList();
  for (let p = 0; p < 2; p++) {
    const gp = padFor(p, list), c = ctl[p];
    c.padX = c.padY = 0;
    if (!gp) { padPrevA[p] = false; continue; }
    // Measure from where the stick rests, so a worn stick does not drift your
    // hand into a wall. An axis resting far off centre is not a stick: skip it.
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    if (!padRest.has(gp.index)) padRest.set(gp.index, [ax, ay]);
    const rest = padRest.get(gp.index);
    let x = Math.abs(rest[0]) < 0.3 ? ax - rest[0] : 0, y = Math.abs(rest[1]) < 0.3 ? -(ay - rest[1]) : 0;
    const m = Math.hypot(x, y);
    if (m < 0.22) x = y = 0; else { const k = Math.min(1, (m - 0.22) / 0.78) / m; x *= k; y *= k; }
    const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
    if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) y = 1; if (b(13)) y = -1;
    // The stick only takes over once you really push it; the mouse takes
    // back over the moment you move it.
    if (Math.hypot(x, y) > 0.5) padOn[p] = true;
    if (padOn[p]) { c.padX = x; c.padY = y; }
    const a = b(0) || b(7);
    if (a && !padPrevA[p] && inGame()) serve(p);
    padPrevA[p] = a;
  }
}
function rumble(p, mag, ms) {
  const gp = padFor(p, padList()), act = gp && gp.vibrationActuator;
  if (act && act.playEffect) act.playEffect('dual-rumble', { duration: ms, strongMagnitude: mag * 0.6, weakMagnitude: mag }).catch(() => {});
}
window.addEventListener('gamepadconnected', () => {
  showTip('Controller connected · left stick moves your hand · A serves · Start pauses');
  refreshMenu();
});

function updateControls(dt) {
  for (let p = 0; p < 2; p++) {
    const c = ctl[p];
    if (isHuman(p) && phase !== 'over') {
      const km = mode === 'versus' ? (p === 0 ? KEYMAP.p1 : KEYMAP.p2) : KEYMAP.both;
      let kx = (anyKey(km.r) ? 1 : 0) - (anyKey(km.l) ? 1 : 0) + c.padX;
      let ky = (anyKey(km.u) ? 1 : 0) - (anyKey(km.d) ? 1 : 0) + c.padY;
      kx = clamp(kx, -1, 1); ky = clamp(ky, -1, 1);
      if (kx || ky) c.direct = false;
      // The far end looks back up the court, so its right is the world's left.
      const mirror = p === 1 ? -1 : 1;
      const spd = (c.padX || c.padY ? PAD_SPEED : KEY_SPEED) * (GM === 'tennis' ? 1.2 : 1);
      const k = Math.min(1, dt * 14);
      c.kvx += (kx * mirror * spd - c.kvx) * k;
      c.kvy += (ky * spd - c.kvy) * k;
      if (!c.direct) { c.tx = clamp(c.tx + c.kvx * dt, -XMAX, XMAX); c.ty = clamp(c.ty + c.kvy * dt, YMIN, YMAX); }
      // Tennis: in the last half second your hand is drawn part of the way
      // towards where the ball will arrive, so a near miss becomes a hit. You
      // still have to get close: it never takes over.
      const a = assist[p], pull = a.on ? 0.6 * a.w : 0;
      const gx = c.tx + (a.x - c.tx) * pull, gy = c.ty + (a.y - c.ty) * pull;
      const f = 1 - Math.exp(-dt * 38);
      c.x += (gx - c.x) * f; c.y += (gy - c.y) * f;
    } else if (mode === 'online') {
      // The other player's hand, eased between the updates that arrive.
      const f = 1 - Math.exp(-dt * 18);
      c.x += (c.tx - c.x) * f; c.y += (c.ty - c.y) * f;
    } else {
      aiThink(p, dt);
    }
    c.x = clamp(c.x, -XMAX, XMAX); c.y = clamp(c.y, YMIN, YMAX);
    const g = 1 - Math.exp(-dt * 22);
    c.vx += ((c.x - c.px) / dt - c.vx) * g;
    c.vy += ((c.y - c.py) / dt - c.vy) * g;
    c.px = c.x; c.py = c.y;
  }
}

/* --------------------------------------------------------------- flow */
function servePrep(p) {
  B.attached = p; B.live = false; B.shown = true; NET.frozen = false;
  B.sx = B.sy = 0; B.speed = baseSpeed(); B.to = 1 - p; B.bnc = 0;
  history.length = 0;
  phase = 'serve';
  if (mode === 'attract') phaseT = 0.7;
  else if (isHuman(p)) phaseT = mode === 'arcade' ? Infinity : 3.5;
  else phaseT = mode === 'online' ? Infinity : GM === 'tennis' ? 1.1 : 0.9;
  autoServe = Number.isFinite(phaseT);
  if (isHuman(p)) {
    const key = mode === 'versus' ? (p === 0 ? 'SPACE' : 'ENTER') : 'CLICK OR SPACE';
    const how = touchFirst ? 'TAP' : padList().length ? `${key} OR A` : key;
    if (mode === 'versus') hint(`PLAYER ${p + 1} SERVES · ${how}`);
    else hint(`${how} TO SERVE`);
  } else if (mode === 'online') hint(`${NET.opp.name.toUpperCase()} SERVES`);
  else hint('');
}

function launch(p) {
  if (phase !== 'serve' || B.attached !== p) return;
  const c = ctl[p];
  B.attached = -1; B.live = true; B.shown = true;
  B.to = 1 - p; B.bnc = 0;
  B.z = planeZ(p);
  if (GM === 'tennis') {
    B.x = c.x; B.y = c.y;
    shoot(p, clamp(c.vx * 0.25 + rand(-0.9, 0.9), -TEN.CW * 0.7, TEN.CW * 0.7), rand(0.45, 0.62), baseSpeed() * 1.05, 0.005, 0);
  } else {
    B.vz = (p === 0 ? -1 : 1) * B.speed;
    B.vx = clamp(c.vx * 0.12, -1.5, 1.5) + rand(-0.5, 0.5);
    B.vy = clamp(c.vy * 0.12, -1.2, 1.2) + rand(-0.35, 0.35);
    B.sx = clamp(c.vx * SPIN_K, -SMAX, SMAX);
    B.sy = clamp(c.vy * SPIN_K, -SMAX, SMAX);
  }
  G.rally = 0;
  ai[0].plan = ai[1].plan = false;
  phase = 'play';
  hint('');
  hands[p].punch = 0.8;
  if (mode !== 'attract') { Sound.serve(); if (GM === 'tennis') Sound.hit(isHuman(p), B.speed, 0); }
  if (mode === 'online') netEvent('serve');
}

function serve(p) {
  if (phase === 'serve' && B.attached === p && isHuman(p)) { Sound.wake(); launch(p); }
}

function pointTo(w) {
  phase = 'point';
  phaseT = mode === 'attract' ? 0.6 : 1.5;
  B.live = false;
  const why = G.why || '';
  G.why = '';
  if (mode === 'attract') {
    G.seq.push(w);
    nextServer = GM === 'tennis' ? tennisState(G.seq, 99).server : 1 - w;
    return;
  }
  const mine = mode === 'versus' || isHuman(w);
  if (mode === 'arcade' && GM === 'pong') {
    nextServer = 1 - w;
    if (w === 0) {
      G.cpu--; G.score += 100 * G.level;
      banner(G.cpu === 0 ? 'CLEARED!' : 'POINT!', `+${100 * G.level}`, 1.3, '#35e0ff');
      Sound.win();
    } else {
      G.lives--;
      banner('MISSED', G.lives === 0 ? 'NO LIVES LEFT' : G.lives === 1 ? 'LAST LIFE' : `${G.lives} LIVES LEFT`, 1.3, '#ff4d6d');
      Sound.lose(); flash(); rumble(0, 0.9, 220);
      if (!reduceMotion) shake.k = 0.16;
    }
    hudDirty = true;
    return;
  }
  if (mode === 'online') rebuildSeq(); else G.seq.push(w);
  const st = scoreState(), N = names();
  const col = mine ? '#35e0ff' : '#ff4d6d';
  if (GM === 'tennis') {
    if (st.winner >= 0) banner(N[st.winner] === 'YOU' ? 'YOU WIN' : `${N[st.winner]} WINS`, `GAMES ${st.games[0]}–${st.games[1]}`, 1.5, col);
    else if (st.gameJustWon >= 0) banner('GAME ' + N[st.gameJustWon], `GAMES ${st.games[0]}–${st.games[1]}`, 1.5, col);
    else if (st.pts[0] >= 3 && st.pts[1] >= 3) banner(st.pts[0] === st.pts[1] ? 'DEUCE' : 'ADVANTAGE ' + N[st.pts[0] > st.pts[1] ? 0 : 1], (why ? why + ' · ' : '') + 'POINT ' + N[w], 1.4, col);
    else {
      // The call, your score first (player 1's in split screen).
      const v = mode === 'online' ? NET.side : 0;
      banner(`${pointCall(st, v)}–${pointCall(st, 1 - v)}`, (why ? why + ' · ' : '') + 'POINT ' + N[w], 1.3, col);
    }
    nextServer = st.server;
  } else {
    banner(mode === 'versus' ? `PLAYER ${w + 1}` : w === NET.side ? 'POINT!' : 'MISSED', `${st.s[0]} – ${st.s[1]}`, 1.3, col);
    nextServer = 1 - w;
  }
  if (mine) Sound.win(); else { Sound.lose(); flash(); }
  for (let p = 0; p < 2; p++) if (isHuman(p) && p !== w) rumble(p, 0.9, 220);
  hudDirty = true;
}

function afterPoint() {
  if (mode === 'arcade' && GM === 'pong') {
    if (G.lives <= 0) return gameOver();
    if (G.cpu <= 0) {
      G.score += 250 * G.level;
      G.lives = Math.min(LIVES, G.lives + 1);
      G.level++;
      return startLevel();
    }
    return servePrep(nextServer);
  }
  if (mode === 'online') {
    if (NET.ended) return;
    const st = scoreState();
    if (st.winner >= 0) return endOnline(st.winner === NET.side, 'score');
    return servePrep(GM === 'tennis' ? st.server : nextServer);
  }
  const st = scoreState();
  if (st.winner >= 0) {
    if (mode === 'arcade') return roundOver(st.winner === 0);
    return gameOver();
  }
  servePrep(GM === 'tennis' ? st.server : nextServer);
}

function startLevel() {
  G.cpu = CPU_HEARTS;
  const tip = TIPS[Math.min(G.level, TIPS.length) - 1];
  banner(`LEVEL ${G.level}`, tip.toUpperCase(), 2.0, '#' + accent.getHexString());
  Sound.level();
  B.attached = 0; B.live = false; B.shown = true;
  phase = 'level'; phaseT = 1.8;
  hint('');
  hudDirty = true;
}
function startRound() {
  G.seq = [];
  banner(ROUNDS[G.round - 1].toUpperCase(), `FIRST TO ${CUP_GAMES} GAMES`, 2.2, '#' + accent.getHexString());
  Sound.level();
  B.attached = 0; B.live = false; B.shown = true;
  phase = 'level'; phaseT = 2.0;
  hint('');
  hudDirty = true;
}
function roundOver(won) {
  if (won) {
    G.score += 500 * G.round;
    if (G.round >= ROUNDS.length) return gameOver(true);
    G.round++;
    hudDirty = true;
    return startRound();
  }
  gameOver(false);
}

function resetPlay(m, gm, map) {
  Sound.wake();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if (mode === 'online' && m !== 'online') netClose();
  mode = m;
  setGame(gm);
  useArena(gm, map);
  paused = false; overlay = false;
  Object.assign(G, { level: 1, round: 1, score: 0, lives: LIVES, cpu: CPU_HEARTS, seq: [], longest: 0, curves: 0, rally: 0, why: '' });
  for (const c of ctl) Object.assign(c, mkCtl());
  document.body.className = `playing ${m} ${GM}`;
  showScreen(null);
  if (arena.backWall) arena.backWall.visible = m === 'arcade' || m === 'attract';
  acc = 0;
  NET.frozen = false;
}

function start(m) {
  resetPlay(m, prefs.gm, prefs.map);
  dress(0, skin);
  dress(1, m === 'versus' ? (skin + 2) % SKINS.length : 'robot');
  layout();
  hudDirty = true;
  const N = names();
  $('vs0').querySelector('small').textContent = N[0];
  $('vs1').querySelector('small').textContent = N[1];
  const moveHow = touchFirst ? 'Drag anywhere to move your hand' : 'Mouse, arrows, WASD or a controller stick to move your hand';
  if (m === 'arcade') {
    if (GM === 'tennis') {
      showTip(`${moveHow} · swing up for topspin, sideways to aim · Esc pauses`);
      startRound();
    } else {
      showTip(`${moveHow} · move as you hit to curve the ball · Esc pauses`);
      startLevel();
    }
  } else {
    showTip(touchFirst ? 'Each player drags on their own half' : 'Player 1: WASD + Space (or the mouse) · Player 2: arrows + Enter · or a controller each');
    banner('SPLIT SCREEN', GM === 'tennis' ? `FIRST TO ${VS_GAMES} GAMES` : `FIRST TO ${VS_TARGET}`, 1.8, '#ff6a5a');
    Sound.level();
    B.attached = 0;
    phase = 'level'; phaseT = 1.6;
  }
}

function toMenu() {
  if (mode === 'online') netClose();
  mode = 'attract';
  setGame(prefs.gm);
  useArena(prefs.gm, prefs.map);
  paused = false; overlay = false;
  document.body.className = 'menu ' + GM;
  showScreen('menu');
  if (arena.backWall) arena.backWall.visible = true;
  dress(0, skin); dress(1, 'robot');
  G.seq = [];
  layout();
  for (const c of ctl) Object.assign(c, mkCtl());
  hint('');
  servePrep(0);
  refreshMenu();
}

function gameOver(champion) {
  phase = 'over';
  B.shown = false; B.live = false;
  document.body.classList.remove('playing');
  hint('');
  let isNew = false;
  if (mode === 'arcade' && GM === 'tennis') {
    const won = G.round - (champion ? 0 : 1);
    if (won > bestCup.rounds) { bestCup = { rounds: won }; store.set('bestCup', bestCup); isNew = true; }
    $('oTitle').textContent = champion ? 'CHAMPION!' : 'KNOCKED OUT';
    $('oStats').innerHTML = `Rounds won <b>${won} of ${ROUNDS.length}</b><br>${champion ? 'You won the Final' : `Out in the ${ROUNDS[G.round - 1]}`}<br>Longest rally <b>${G.longest}</b>`;
    if (champion) Sound.level(); else Sound.over();
  } else if (mode === 'arcade') {
    if (G.score > best.score) { best = { score: G.score, level: G.level }; store.set('best', best); isNew = true; }
    $('oTitle').textContent = 'GAME OVER';
    $('oStats').innerHTML = `Score <b>${G.score.toLocaleString()}</b><br>Reached level <b>${G.level}</b><br>Longest rally <b>${G.longest}</b> · Curve shots <b>${G.curves}</b>`;
    Sound.over();
  } else {
    const st = scoreState(), w = st.winner >= 0 ? st.winner : 0;
    $('oTitle').textContent = `PLAYER ${w + 1} WINS`;
    $('oStats').innerHTML = GM === 'tennis' ? `Games <b>${st.games[0]} – ${st.games[1]}</b><br>Longest rally <b>${G.longest}</b>` : `<b>${st.s[0]}</b> – <b>${st.s[1]}</b><br>Longest rally <b>${G.longest}</b>`;
    Sound.over();
  }
  $('oNew').hidden = !isNew;
  overButtons(false);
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
/* Every shot is an event with a number. Whoever the ball is heading for
   decides what happened to it (a hit, or a point: a miss, a net, an out), so
   nobody loses a point to lag. The hitter's screen holds the ball at the far
   hand until that answer arrives. Each player publishes the points they
   called, and the score is read from both lists in order. */
const numOk = (v, lim) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= lim;
function startOnline(m) {
  const map = MAPS.some((x) => x.id === m.map) ? m.map : prefs.map;
  resetPlay('online', m.gm === 'tennis' ? 'tennis' : 'pong', map);
  Object.assign(NET, {
    m, chan: m.chan, side: m.side, opp: m.opp, me: m.me,
    lastN: 0, myEv: null, myPts: [], oppPts: [], frozen: false, frozenT: 0,
    seen: false, goneT: 0, sendT: 0, ended: false, bye: false, o: null,
  });
  dress(NET.side, skin);
  dress(1 - NET.side, NET.opp.skin);
  const N = names();
  $('vs0').querySelector('small').textContent = N[0];
  $('vs1').querySelector('small').textContent = N[1];
  layout();
  hudDirty = true;
  B.attached = 0; B.live = false; B.shown = false;
  phase = 'netwait'; phaseT = 0;
  banner('CONNECTING', 'TO ' + NET.opp.name.toUpperCase(), 3, '#35e0ff');
  showTip(touchFirst ? 'Drag to move your hand · tap to serve' : 'Mouse, keys or a controller to move your hand · click, Space or A to serve · Esc for the match menu');
  netSend();
}
function netSend() {
  if (!NET.chan) return;
  NET.sendT = 1 / 15;
  const c = ctl[NET.side];
  NET.chan.set({
    v: 2, uid: NET.me.uid, name: NET.me.name, skin, side: NET.side, gm: GM, map: arena.map.id,
    px: Math.round(c.x * 1000) / 1000, py: Math.round(c.y * 1000) / 1000,
    ev: NET.myEv, pts: NET.myPts.slice(-80), bye: NET.bye || null,
  });
}
function netEvent(t, w) {
  NET.lastN++;
  NET.myEv = t === 'pt' ? { n: NET.lastN, t, w } : { n: NET.lastN, t, x: B.x, y: B.y, z: B.z, vx: B.vx, vy: B.vy, vz: B.vz, sx: B.sx, sy: B.sy, sp: B.speed };
  netSend();
}
function rebuildSeq() {
  const all = NET.myPts.concat(NET.oppPts).sort((a, b) => a[0] - b[0]);
  G.seq = all.map((x) => x[1]);
}
function netApply(ev) {
  const me = NET.side, op = 1 - me;
  if (!ev || typeof ev.n !== 'number' || ev.n <= NET.lastN || ev.n > NET.lastN + 50) return;
  NET.lastN = ev.n;
  if (ev.t === 'pt') {
    // They called the point: the ball carries on past them, or drops.
    NET.frozen = false;
    if (phase === 'play' || phase === 'serve') pointTo(ev.w === 0 || ev.w === 1 ? ev.w : me);
    else { rebuildSeq(); hudDirty = true; }
    return;
  }
  if (ev.t !== 'hit' && ev.t !== 'serve') return;
  const lim = GM === 'tennis' ? D + 6 : D + 1;
  if (!numOk(ev.x, 8) || !numOk(ev.y, 8) || !numOk(ev.z, lim) || !numOk(ev.vx, 40) || !numOk(ev.vy, 40) || !numOk(ev.vz, 40) || !numOk(ev.sx, 0.05) || !numOk(ev.sy, 0.05) || !numOk(ev.sp, 40)) return;
  if (op === 0 ? ev.vz >= 0 : ev.vz <= 0) return;        // it has to be coming at you
  Object.assign(B, { x: ev.x, y: ev.y, z: ev.z, vx: ev.vx, vy: ev.vy, vz: ev.vz, sx: ev.sx, sy: ev.sy, speed: ev.sp, to: me, bnc: 0 });
  B.attached = -1; B.live = true; B.shown = true;
  NET.frozen = false;
  history.length = 0;
  if (ev.t === 'hit') { G.rally++; G.longest = Math.max(G.longest, G.rally); slapFx(op); }
  else { G.rally = 0; Sound.serve(); hands[op].punch = 0.8; if (GM === 'tennis') Sound.hit(false, ev.sp, 0); }
  phase = 'play';
  hint('');
}
function netUpdate(dt) {
  const me = NET.side, op = 1 - me;
  let o = null;
  for (const p of NET.chan.peers()) {
    const s = p.s;
    if (p.me || !s || s.v !== 2 || s.side !== op || p.alive === false) continue;
    if (NET.opp.uid && p.uid && p.uid !== NET.opp.uid) continue;
    o = s; break;
  }
  if (o) { NET.goneT = 0; NET.seen = true; NET.o = o; } else NET.goneT += dt;
  if ((NET.sendT -= dt) <= 0) netSend();
  if (NET.ended) return;
  if (phase === 'netwait') {
    if (NET.seen) {
      // Player 1's map wins, in case the two picked different ones.
      if (me === 1 && typeof o.map === 'string' && MAPS.some((x) => x.id === o.map) && o.map !== arena.map.id) useArena(GM, o.map);
      banner('GET READY', 'VS ' + NET.opp.name.toUpperCase(), 2.4, '#35e0ff');
      Sound.level();
      phase = 'level'; phaseT = 2.6; B.shown = true;
    } else if (NET.goneT > 12) netAbort();
    return;
  }
  // Take in everything they sent before deciding anything: their last update
  // can carry the final point and their goodbye together.
  if (o) {
    if (numOk(o.px, XMAX + 0.01) && numOk(o.py, 3)) { ctl[op].tx = o.px; ctl[op].ty = clamp(o.py, YMIN, YMAX); }
    if (Array.isArray(o.pts)) {
      const list = o.pts.filter((x) => Array.isArray(x) && Number.isInteger(x[0]) && (x[1] === 0 || x[1] === 1)).slice(-80);
      if (list.length !== NET.oppPts.length) { NET.oppPts = list; rebuildSeq(); hudDirty = true; }
    }
    if (o.ev) netApply(o.ev);
  }
  if (NET.frozen && (NET.frozenT += dt) > 4) { NET.frozen = false; B.live = false; }
  const st = scoreState();
  if (st.winner >= 0 && phase !== 'point') return endOnline(st.winner === me, 'score');
  // Gone, or said goodbye, before the match was decided: a walkover.
  if (st.winner < 0 && (NET.goneT > 5 || (o && o.bye))) return endOnline(true, 'left');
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
  if (why === 'left' && !NET.seen) return netAbort();
  const st = scoreState();
  const my = GM === 'tennis' ? st.games[me] : st.s[me], their = GM === 'tennis' ? st.games[op] : st.s[op];
  $('oTitle').textContent = won ? 'YOU WIN' : 'YOU LOSE';
  const box = $('oStats');
  box.textContent = '';
  const line = (label, value) => { const d = document.createElement('div'); d.append(label + ' '); const b = document.createElement('b'); b.textContent = value; d.append(b); box.append(d); };
  if (why === 'left') line(NET.opp.name + ' left the match.', '');
  if (why === 'quit') line('You left the match.', '');
  line(GM === 'tennis' ? 'Games' : 'You', `${my} – ${their}`);
  line('Against', NET.opp.name);
  line('Longest rally', String(G.longest));
  $('oNew').hidden = true;
  overButtons(true);
  if (won) Sound.win(); else Sound.over();
  if (Online) Online.matchOver({ uid: NET.opp.uid, name: NET.opp.name, won, my, op: their, gm: GM });
  const ch = NET.chan;
  setTimeout(() => { if (ch) ch.leave(); if (NET.chan === ch) NET.chan = null; }, 1500);
  setTimeout(() => { if (phase === 'over') showScreen('over'); }, 600);
}
function netAbort() {
  NET.ended = true;
  const m = NET.m;
  netClose();
  toMenu();
  showScreen(null);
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
  if (mode === 'arcade' && GM === 'pong') {
    $('hScore').textContent = G.score.toLocaleString();
    $('hBest').textContent = 'BEST ' + Math.max(best.score, G.score).toLocaleString();
    $('hLevel').textContent = 'LEVEL ' + G.level;
    $('hLevel').style.color = '#' + accent.getHexString();
    pips($('hCpu'), CPU_HEARTS, G.cpu);
    pips($('hLives'), LIVES, G.lives);
    return;
  }
  if (mode === 'attract') return;
  const st = scoreState();
  for (let p = 0; p < 2; p++) {
    const box = $('vs' + p);
    if (GM === 'tennis') {
      box.querySelector('b').textContent = pointCall(st, p);
      box.querySelector('em').textContent = `GAMES ${st.games[p]}`;
    } else box.querySelector('b').textContent = st.s[p];
  }
  $('tRound').textContent = mode === 'arcade' && GM === 'tennis' ? `${ROUNDS[G.round - 1].toUpperCase()} · ROUND ${G.round} OF ${ROUNDS.length}` : '';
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
  const m = mapById(prefs.map);
  $('mBest').innerHTML = prefs.gm === 'tennis'
    ? (bestCup.rounds ? `Best cup run <b>${bestCup.rounds} of ${ROUNDS.length}</b> rounds` : '')
    : (best.score ? `Best <b>${best.score.toLocaleString()}</b> · level ${best.level}` : '');
  $('mapNote').textContent = `${m.name}: ${prefs.gm === 'tennis' ? m.tennis : m.pong}${m.id === 'space' && prefs.gm === 'tennis' ? ' · low gravity' : ''}`;
  $('bArcade').querySelector('span').textContent = prefs.gm === 'tennis' ? 'A five-round cup against robots.' : '1 player against the robot, level by level.';
  const pad = padList().length > 0;
  $('mKeys').innerHTML = touchFirst
    ? '<b>Drag</b> anywhere to move your hand, <b>tap</b> to serve.<br>Split screen: each player drags on their own half.'
    : '<b>Move your hand:</b> mouse, arrows or WASD · <b>serve:</b> click or Space · <b>Esc</b> pause · <b>M</b> sound<br>' +
      `<b>Controller${pad ? ' (connected)' : ''}:</b> left stick moves, <b>A</b> serves, <b>Start</b> pauses. Split screen: two controllers, or keyboard and one`;
  for (const b of document.querySelectorAll('#skins button')) b.classList.toggle('on', +b.dataset.skin === skin);
  for (const b of document.querySelectorAll('#gms button')) b.classList.toggle('on', b.dataset.gm === prefs.gm);
  for (const b of document.querySelectorAll('#maps button')) b.classList.toggle('on', b.dataset.map === prefs.map);
  refreshSound();
}
function setPref(k, v) {
  prefs[k] = v;
  store.set('prefs', prefs);
  if (mode === 'attract') toMenu(); else refreshMenu();
}
function setSkin(i) {
  skin = clamp(i | 0, 0, SKINS.length - 1);
  store.set('skin', skin);
  dress(0, skin);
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
  const maps = $('maps');
  for (const m of MAPS) {
    const b = document.createElement('button');
    b.className = 'seg map';
    b.dataset.map = m.id;
    const i = document.createElement('i'); i.style.background = m.swatch;
    b.append(i, document.createTextNode(m.name));
    b.addEventListener('click', () => setPref('map', m.id));
    maps.append(b);
  }
  for (const b of document.querySelectorAll('#gms button')) b.addEventListener('click', () => setPref('gm', b.dataset.gm));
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
  touches.set(e.pointerId, { p: vp.p, vp, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: e.timeStamp, moved: false });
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
    const c = ctl[p], mirror = p === 1 ? -1 : 1;
    c.direct = true;
    // The whole screen maps onto the whole reach, so your hand only meets a
    // wall when the mouse meets the edge of the screen.
    c.tx = clamp(nx * XMAX * 1.08 * mirror, -XMAX, XMAX);
    c.ty = clamp((YMIN + YMAX) / 2 + ny * (YMAX - YMIN) / 2 * 1.08, YMIN, YMAX);
    padOn[p] = false;
    return;
  }
  const t = touches.get(e.pointerId);
  if (!t) return;
  // A finger drags the hand along rather than sitting on top of it.
  const c = ctl[t.p], mirror = t.p === 1 ? -1 : 1;
  padOn[t.p] = false;
  const sx = GM === 'tennis' ? XMAX * 2.6 : t.vp.visW * 1.5, sy = GM === 'tennis' ? (YMAX - YMIN) * 1.6 : t.vp.visH * 1.5;
  c.direct = true;
  c.tx = clamp(c.tx + (e.clientX - t.x) / t.vp.w * sx * mirror, -XMAX, XMAX);
  c.ty = clamp(c.ty - (e.clientY - t.y) / t.vp.h * sy, YMIN, YMAX);
  t.x = e.clientX; t.y = e.clientY;
  if (Math.hypot(t.x - t.sx, t.y - t.sy) > 12) t.moved = true;
});
const endTouch = (e) => {
  const t = touches.get(e.pointerId);
  if (!t) return;
  touches.delete(e.pointerId);
  // A tap is a touch that did not move; timed by the events themselves, so a
  // slow frame cannot turn one into a hold.
  if (!t.moved && e.timeStamp - t.t < 600) serve(t.p);
};
window.addEventListener('pointerup', endTouch);
window.addEventListener('pointercancel', endTouch);

/* ---------------------------------------------------------------- loop */
let last = performance.now();
function update(dt) {
  time += dt;
  readPads();
  updateAssist();
  updateControls(dt);
  if (mode === 'online' && NET.chan) netUpdate(dt);
  if (B.attached >= 0) {
    const c = ctl[B.attached], s = B.attached === 0 ? -1 : 1;
    if (GM === 'tennis') { B.x = c.x + 0.05; B.y = c.y + 0.32 + Math.abs(Math.sin(time * 2.2)) * 0.25; B.z = planeZ(B.attached) + s * 0.15; }
    else { B.x = c.x; B.y = c.y + 0.04; B.z = planeZ(B.attached) + s * 0.04; }
  }
  if (phase === 'serve' && autoServe && (phaseT -= dt) <= 0) launch(B.attached);
  if (phase === 'play' || phase === 'point') {
    acc += dt;
    while (acc >= STEP) { acc -= STEP; stepBall(STEP); }
  } else acc = 0;
  if (phase === 'point' && (phaseT -= dt) <= 0) {
    if (mode === 'attract') servePrep(GM === 'tennis' ? tennisState(G.seq, 99).server : nextServer);
    else afterPoint();
  }
  if (phase === 'level' && (phaseT -= dt) <= 0) {
    if (mode === 'arcade' && GM === 'pong') servePrep(0);
    else servePrep(GM === 'tennis' ? scoreState().server : 0);
  }
}

const v3 = new THREE.Vector3(), v3b = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
function poseHands(dt) {
  for (const h of hands) {
    const p = h.side, c = ctl[p], s = p === 0 ? 1 : -1, z0 = p === 0 ? 0 : -D;
    h.punch = Math.max(0, h.punch - dt * 4);
    const k = h.punch > 0 ? Math.sin(h.punch * Math.PI) : 0;
    poseHand(h, GM === 'tennis', 0.32 + (B.attached === p ? 0.1 : 0), k);
    h.root.position.set(c.x, c.y, z0);
    if (GM === 'tennis') {
      // Put the middle of the strings on the hand's aim point.
      h.hand.position.set(0, 0, 0);
      h.root.updateMatrixWorld(true);
      v3.set(0, h.headY, 0);
      h.racket.localToWorld(v3);
      h.root.worldToLocal(v3);
      // On a hit the racket stretches out to where it met the ball.
      const rx = h.reach ? (p === 1 ? -h.reach.x : h.reach.x) * k : 0, ry = h.reach ? h.reach.y * k : 0;
      h.hand.position.set(-v3.x + rx, -v3.y + ry, -v3.z - k * 0.3);
    } else {
      h.hand.position.set(0.06, -0.02, -k * 0.16);
      h.hand.rotation.set(-0.08 - k * 0.12, 0, -c.x * 0.07 + c.vx * 0.006);
    }
    // Forearm from the wrist back towards that player's shoulder.
    h.root.updateMatrixWorld(true);
    v3.set(0, -0.36, 0);
    h.hand.localToWorld(v3);
    if (GM === 'tennis') v3b.set(c.x * 0.42 + s * 0.55, 0.85, z0 + s * 2.4);
    else {
      const vp = vpOf[p], dist = vp ? vp.dist : 3;
      v3b.set(c.x * PARALLAX + s * 0.95, c.y * PARALLAX - 1.6, z0 + s * dist * 0.9);
    }
    h.arm.position.copy(v3);
    h.arm.quaternion.setFromUnitVectors(DOWN, v3b.sub(v3).normalize());
  }
}

/* Tennis: where and when the ball will reach each human player, for the
   marker and the assist. */
function updateAssist() {
  for (let p = 0; p < 2; p++) {
    const a = assist[p];
    a.on = false;
    if (GM !== 'tennis' || !isHuman(p) || !B.live || B.to !== p || B.attached >= 0) continue;
    const hit = predict(p, 1);
    const zp = planeZ(p);
    const reaches = Math.abs(hit.z - zp) < 0.4 && hit.y < YMAX + RY && hit.y > YMIN - RY;
    if (!reaches) continue;
    a.x = clamp(hit.x, -XMAX, XMAX); a.y = clamp(hit.y, YMIN, YMAX);
    a.t = Math.abs(B.z - zp) / Math.max(1, Math.abs(B.vz));
    // Only once it is over the net, and strongest in the last half second.
    const past = p === 0 ? B.z > -D / 2 : B.z < -D / 2;
    a.w = past ? clamp(1 - a.t / 0.5, 0, 1) : 0;
    a.on = a.w > 0;
    a.show = past || a.t < 1.2;
  }
}
function updateMarker() {
  const viewer = mode === 'online' ? NET.side : mode === 'versus' ? B.to : 0;
  const a = assist[viewer];
  const show = GM === 'tennis' && isHuman(viewer) && B.live && B.to === viewer && B.attached < 0 && a.show && Math.abs(a.x) <= XMAX;
  marker.visible = markerDot.visible = !!show;
  if (!show) return;
  const zp = planeZ(viewer) + (viewer === 0 ? -0.02 : 0.02);
  marker.position.set(a.x, a.y, zp);
  markerDot.position.copy(marker.position);
  if (viewer === 1) { marker.rotation.y = markerDot.rotation.y = Math.PI; }
  else marker.rotation.y = markerDot.rotation.y = 0;
  const c = ctl[viewer];
  const there = Math.abs(c.x - a.x) <= RX * 0.8 && Math.abs(c.y - a.y) <= RY * 0.8;
  markerMat.color.copy(there ? markerGood : markerIdle);
  markerMat.opacity = clamp(0.35 + (1 - a.t) * 0.6, 0.35, 0.95);
}

function effects(dt) {
  if (arena) arena.update(dt);
  const tennis = GM === 'tennis';
  ballLight.color.copy(accent);
  ballLight.intensity = tennis ? 1.5 : 5;

  // Ball: white with the map's glow in the tunnel, tennis-ball yellow on court.
  ballMesh.visible = ballGlow.visible = B.shown;
  ballMesh.scale.setScalar(R);
  ballMesh.position.set(B.x, B.y, B.z);
  ballGlow.position.copy(ballMesh.position);
  ballLight.position.copy(ballMesh.position);
  const spin = clamp(Math.hypot(B.sx, B.sy) / SMAX, 0, 1);
  if (tennis) { ballMat.color.copy(tennisYellow); ballMat.emissive.copy(tennisYellow).multiplyScalar(0.35); ballGlow.material.color.copy(tennisYellow); ballGlow.scale.setScalar(R * 4); }
  else { ballMat.color.set(0xffffff); ballMat.emissive.set(0xffffff); ballGlow.material.color.copy(accent).lerp(spinCol, spin); ballGlow.scale.setScalar(R * (8 + spin * 3)); }

  if (B.shown && B.attached < 0) { history.unshift(B.x, B.y, B.z); if (history.length > TRAIL * 3) history.length = TRAIL * 3; }
  else history.length = 0;
  for (let i = 0; i < TRAIL; i++) {
    const s = trail[i];
    if (i * 3 + 2 < history.length && i > 0) {
      s.visible = true;
      s.position.set(history[i * 3], history[i * 3 + 1], history[i * 3 + 2]);
      const f = 1 - i / TRAIL;
      s.material.opacity = (tennis ? 0.18 : 0.35) * f;
      s.material.color.copy(ballGlow.material.color);
      s.scale.setScalar(R * 3.2 * (0.4 + 0.6 * f));
    } else s.visible = false;
  }

  // Tunnel: the depth ring and wall spots. Court: the shadow.
  const viewer = mode === 'online' ? NET.side : 0;
  const showRing = !tennis && B.shown && phase !== 'level' && phase !== 'netwait';
  ring.visible = showRing;
  ring.position.z = B.z;
  const coming = B.attached < 0 && (viewer === 0 ? B.vz > 0 : B.vz < 0);
  if (coming) ringMat.color.setRGB(1, 1, 1); else ringMat.color.copy(accent);
  ringMat.opacity = 0.35 + 0.55 * clamp(1 - Math.abs(B.z - planeZ(viewer)) / D, 0, 1);
  markMat.color.copy(accent);
  for (const m of marks) m.visible = showRing;
  const zNear = mode === 'versus' ? Math.min(-B.z, B.z + D) : Math.abs(B.z - planeZ(viewer));
  markMat.opacity = 0.7 * clamp((zNear - 0.6) / 2.5, 0, 1);
  marks[0].position.set(B.x, -HH + 0.006, B.z);
  marks[1].position.set(B.x, HH - 0.006, B.z);
  marks[2].position.set(-HW + 0.006, B.y, B.z);
  marks[3].position.set(HW - 0.006, B.y, B.z);
  shadow.visible = tennis && B.shown;
  shadow.position.set(B.x, 0.012, B.z);
  shadow.scale.setScalar(R * (1.1 + B.y * 0.25));
  shadow.material.opacity = clamp(0.55 - B.y * 0.12, 0.12, 0.55);
  updateMarker(dt);

  poseHands(dt);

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
  if (GM === 'tennis') {
    // Standing behind the baseline, your body moving with your hand.
    cam.position.set(c.x * 0.42 + ox + shake.x, 1.62 + (c.y - 1.1) * 0.18 + oy * 0.4 + shake.y, z0 + s * 3.0);
    cam.lookAt(c.x * 0.2 + ox * 0.3, 0.8, z0 - s * D * 0.85);
    return;
  }
  // Eyes a little above and behind the hand, like holding it up in front of you.
  cam.position.set(c.x * PARALLAX + ox + shake.x, c.y * PARALLAX + oy + shake.y + 0.12, z0 + s * vp.dist);
  cam.lookAt(c.x * PARALLAX * 0.4 + ox * 0.3, c.y * PARALLAX * 0.4 + oy * 0.3, z0 - s * D);
}

function render() {
  const h = window.innerHeight, split = vps.length > 1;
  renderer.setScissorTest(split);
  for (const vp of vps) {
    placeCam(vp);
    const y = h - vp.t - vp.h;
    renderer.setViewport(vp.l, y, vp.w, vp.h);
    if (split) renderer.setScissor(vp.l, y, vp.w, vp.h);
    renderer.render(scene, cams[vp.p]);
  }
}

// Frame-rate guard: if frames take too long, draw at a lower resolution;
// if there is plenty of headroom for a while, step back up.
const quality = { max: Math.min(window.devicePixelRatio || 1, 2), ratio: Math.min(window.devicePixelRatio || 1, 2), avg: 16, t: 0, good: 0 };
function guardFrameRate(ms) {
  if (ms > 250) return;                       // a hidden tab or a one-off stall
  quality.avg += (ms - quality.avg) * 0.05;
  quality.t += ms;
  if (quality.t < 2000) return;
  quality.t = 0;
  let next = quality.ratio;
  if (quality.avg > 24 && quality.ratio > 0.6) { next = Math.max(0.6, quality.ratio - 0.25); quality.good = 0; }
  else if (quality.avg < 14 && quality.ratio < quality.max) { if (++quality.good >= 3) { next = Math.min(quality.max, quality.ratio + 0.25); quality.good = 0; } }
  else quality.good = 0;
  if (next !== quality.ratio) { quality.ratio = next; renderer.setPixelRatio(next); layout(); }
}

function frameLoop(now) {
  requestAnimationFrame(frameLoop);
  guardFrameRate(now - last);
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
window.TV = {
  B, G, ctl, NET, prefs, predict, setPref, cams, marker, quality,
  get phase() { return phase; }, get mode() { return mode; }, get gm() { return GM; },
  get score() { return scoreState(); }, start, serve, toMenu,
};

if (Online) {
  Online.skin = skin;
  Online.init({
    startMatch: startOnline,
    back: () => { if (mode === 'attract') showScreen('menu'); },
    playCpu: () => start('arcade'),
    chime: () => Sound.chime(),
    prefs: () => ({ gm: prefs.gm, map: prefs.map }),
  });
}
setGame(prefs.gm);
layout();
toMenu();
requestAnimationFrame(frameLoop);
