/* The maps. Each one has a tunnel for Pong and a court for Tennis, built in
 * code with canvas-drawn textures: no image files.
 *
 *   Neon     a dark grid tunnel / a night court under a glowing city
 *   Ocean    a glass tube on the sea floor / a beach court by the water
 *   Volcano  a stone tunnel over lava / a clay court under an erupting volcano
 *   Space    a glass tube between the stars / a court on the moon, with low gravity
 *
 * buildArena() returns the map's group (added to the scene), its accent
 * colour, its gravity for tennis, an update() for things that move, and
 * dispose() to take it all down again.
 */
import * as THREE from 'three';

export const MAPS = [
  { id: 'neon', name: 'Neon', pong: 'Grid tunnel', tennis: 'Night court', accent: 0x35e0ff, swatch: 'linear-gradient(135deg,#0b1030,#35e0ff)' },
  { id: 'ocean', name: 'Ocean', pong: 'Sea-floor tube', tennis: 'Beach court', accent: 0x3dffd2, swatch: 'linear-gradient(135deg,#0a3d6b,#3dffd2)' },
  { id: 'volcano', name: 'Volcano', pong: 'Lava temple', tennis: 'Clay court', accent: 0xff7a2e, swatch: 'linear-gradient(135deg,#2a0c06,#ff7a2e)' },
  { id: 'space', name: 'Space', pong: 'Star tube', tennis: 'Moon court', accent: 0xb59bff, swatch: 'linear-gradient(135deg,#05040f,#b59bff)' },
];
export const mapById = (id) => MAPS.find((m) => m.id === id) || MAPS[0];

/* -------------------------------------------------------------- helpers */

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function canvasTex(w, h, draw, repeat, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 4;
  return t;
}
// Speckled ground: a base colour with blotches and grains.
function grainTex(base, spots, seed, repeat, extra) {
  return canvasTex(256, 256, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = spots[i % spots.length]; g.globalAlpha = 0.08 + r() * 0.1;
      g.beginPath(); g.arc(r() * w, r() * h, 8 + r() * 30, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = spots[(i * 7) % spots.length]; g.globalAlpha = 0.2 + r() * 0.4;
      g.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
    }
    g.globalAlpha = 1;
    if (extra) extra(g, w, h, r);
  }, repeat);
}
function skyDome(stops) {
  const geo = new THREE.SphereGeometry(140, 32, 16);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  const cs = stops.map(([t, c]) => [t, new THREE.Color(c)]);
  const tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) / 140 + 1) / 2;
    let a = cs[0], b = cs[cs.length - 1];
    for (let k = 0; k < cs.length - 1; k++) if (t >= cs[k][0] && t <= cs[k + 1][0]) { a = cs[k]; b = cs[k + 1]; }
    tmp.copy(a[1]).lerp(b[1], (t - a[0]) / Math.max(1e-6, b[0] - a[0]));
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
}
function stars(n, radius, seed, size = 0.5) {
  const r = rng(seed), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    pos.set([Math.cos(a) * s * radius, u * radius, Math.sin(a) * s * radius], i * 3);
    const w = 0.6 + r() * 0.4, tint = r();
    col.set([w, w * (tint > 0.8 ? 0.85 : 1), w * (tint < 0.2 ? 0.8 : 1)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size, vertexColors: true, sizeAttenuation: false, fog: false, depthWrite: false }));
}
// Drifting specks: bubbles rise, embers rise and flicker, dust hangs about.
function drift(n, box, color, size, seed, kind) {
  const r = rng(seed), pos = new Float32Array(n * 3), vel = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos.set([box[0] + r() * (box[1] - box[0]), box[2] + r() * (box[3] - box[2]), box[4] + r() * (box[5] - box[4])], i * 3);
    vel[i] = 0.3 + r() * 0.9;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.8, depthWrite: false, blending: kind === 'ember' ? THREE.AdditiveBlending : THREE.NormalBlending, map: dotTex() });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.userData.tick = (dt, t) => {
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      if (kind === 'dust') { pos[j] += Math.sin(t * 0.3 + i) * 0.002; pos[j + 1] += Math.cos(t * 0.2 + i) * 0.002; continue; }
      pos[j + 1] += vel[i] * dt * (kind === 'ember' ? 1.4 : 1);
      pos[j] += Math.sin(t * 2 + i) * dt * 0.15;
      if (pos[j + 1] > box[3]) pos[j + 1] = box[2];
    }
    g.attributes.position.needsUpdate = true;
    if (kind === 'ember') mat.opacity = 0.65 + Math.sin(t * 9) * 0.15;
  };
  return pts;
}
let dotT = null;
function dotTex() {
  if (dotT) return dotT;
  dotT = canvasTex(32, 32, (g) => {
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  });
  return dotT;
}
function planet(radius, colors, ring) {
  const tex = canvasTex(256, 128, (g, w, h) => {
    const r = rng(radius * 100);
    const gr = g.createLinearGradient(0, 0, 0, h);
    colors.forEach((c, i) => gr.addColorStop(i / (colors.length - 1), c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = colors[i % colors.length]; g.globalAlpha = 0.25; g.fillRect(0, r() * h, w, 2 + r() * 6); }
    g.globalAlpha = 1;
  });
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 24), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, fog: false })));
  if (ring) {
    const rg = new THREE.Mesh(new THREE.RingGeometry(radius * 1.4, radius * 2.1, 64), new THREE.MeshBasicMaterial({ color: ring, transparent: true, opacity: 0.45, side: THREE.DoubleSide, fog: false }));
    rg.rotation.x = Math.PI / 2.4;
    grp.add(rg);
  }
  return grp;
}
function frame(w, h, t, mat) {
  const g = new THREE.Group();
  const hb = new THREE.BoxGeometry(w + t, t, t), vb = new THREE.BoxGeometry(t, h - t, t);
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(hb, mat); a.position.y = s * h / 2; g.add(a);
    const b = new THREE.Mesh(vb, mat); b.position.x = s * w / 2; g.add(b);
  }
  return g;
}

/* --------------------------------------------------------- Pong tunnels */

function buildTunnel(g, map, dims, scene) {
  const { W, H, D } = dims, HW = W / 2, HH = H / 2;
  const ZA = 6, ZB = -D - 6, LEN = ZA - ZB, ZC = (ZA + ZB) / 2;
  const accent = new THREE.Color(map.accent);
  const ticks = [];
  let wallMat, floorMat, gridOpacity = 0.55, fog = [0x03040a, 7, D + 9], bg = 0x03040a, hemi = [0x8090c0, 0x141020, 0.85];

  if (map.id === 'neon') {
    wallMat = floorMat = new THREE.MeshStandardMaterial({ color: 0x1a2140, roughness: 0.7, metalness: 0.2 });
  } else if (map.id === 'ocean') {
    bg = 0x02223d; fog = [0x03304f, 5, D + 10]; hemi = [0x7fd8ff, 0x0b2a3a, 1.1]; gridOpacity = 0.22;
    const caustic = canvasTex(256, 256, (c, w, h) => {
      const r = rng(4);
      c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(160,240,255,0.9)'; c.lineWidth = 2.5;
      for (let i = 0; i < 46; i++) {
        c.beginPath();
        const x = r() * w, y = r() * h, s = 18 + r() * 26;
        for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2; const px = x + Math.cos(a) * s * (0.7 + r() * 0.6), py = y + Math.sin(a) * s * (0.7 + r() * 0.6); k ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.stroke();
      }
    }, [2, 6]);
    ticks.push((dt) => { caustic.offset.x += dt * 0.03; caustic.offset.y += dt * 0.05; });
    wallMat = new THREE.MeshStandardMaterial({ color: 0x1c6f9a, transparent: true, opacity: 0.32, roughness: 0.2, metalness: 0.1, emissive: 0x66e0ff, emissiveMap: caustic, emissiveIntensity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    floorMat = new THREE.MeshStandardMaterial({ map: grainTex('#d8c08a', ['#c4a96f', '#eedcae', '#b39566'], 21, [2, 10]), emissive: 0x66e0ff, emissiveMap: caustic, emissiveIntensity: 0.4, roughness: 0.95 });
    // Outside the tube: the sea floor, rocks, kelp and bubbles.
    const seabed = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: grainTex('#b79d6a', ['#9c8355', '#d1bb8a'], 22, [16, 16]), roughness: 1 }));
    seabed.rotation.x = -Math.PI / 2; seabed.position.set(0, -HH - 0.6, -D / 2);
    g.add(seabed);
    const r = rng(9);
    const kelpMat = new THREE.MeshStandardMaterial({ color: 0x2f8f4a, roughness: 0.8, side: THREE.DoubleSide });
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1, x = side * (HW + 1 + r() * 6), z = 4 - r() * (D + 14), hgt = 2 + r() * 4;
      const k = new THREE.Mesh(new THREE.PlaneGeometry(0.35, hgt, 1, 6), kelpMat);
      k.position.set(x, -HH - 0.6 + hgt / 2, z); k.rotation.y = r() * Math.PI;
      const ph = r() * 6;
      ticks.push((dt, t) => { k.rotation.z = Math.sin(t * 0.8 + ph) * 0.12; });
      g.add(k);
      if (i % 3 === 0) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + r(), 0), new THREE.MeshStandardMaterial({ color: 0x55606a, roughness: 1 }));
        rock.position.set(x + 1, -HH - 0.4, z + 1); rock.scale.y = 0.6;
        g.add(rock);
      }
    }
    const bubbles = drift(160, [-HW - 4, HW + 4, -HH, HH + 5, 4, -D - 8], 0xcff6ff, 0.07, 3, 'bubble');
    g.add(bubbles); ticks.push(bubbles.userData.tick);
  } else if (map.id === 'volcano') {
    bg = 0x120402; fog = [0x1d0703, 6, D + 8]; hemi = [0xffb08a, 0x200804, 0.75]; gridOpacity = 0;
    const stone = grainTex('#4b3c35', ['#3a2d28', '#5e4c43', '#2c221e'], 31, [3, 9], (c, w, h) => {
      c.strokeStyle = 'rgba(20,12,10,0.85)'; c.lineWidth = 3;
      for (let y = 0; y <= h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? 0 : 32; x < w; x += 64) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke(); }
    });
    const lava = canvasTex(256, 256, (c, w, h) => {
      const r = rng(7);
      c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ff6a1a'; c.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        c.lineWidth = 1.5 + r() * 3.5; c.beginPath();
        let x = r() * w, y = r() * h; c.moveTo(x, y);
        for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; c.lineTo(x, y); }
        c.stroke();
      }
    }, [2, 8]);
    wallMat = new THREE.MeshStandardMaterial({ map: stone, roughness: 0.95, color: 0xb0a098 });
    floorMat = new THREE.MeshStandardMaterial({ map: grainTex('#2b201c', ['#1c1412', '#3b2b25'], 33, [2, 8]), emissive: 0xff5a10, emissiveMap: lava, emissiveIntensity: 1.2, roughness: 0.9 });
    ticks.push((dt, t) => { floorMat.emissiveIntensity = 1.0 + Math.sin(t * 1.7) * 0.35; });
    // Stone arches every few metres, with fire bowls.
    const archMat = new THREE.MeshStandardMaterial({ map: stone, color: 0x8a7a70, roughness: 1 });
    for (let z = 2; z > -D - 4; z -= 3.5) {
      const a = frame(W + 0.3, H + 0.3, 0.3, archMat);
      a.position.z = z;
      g.add(a);
    }
    const embers = drift(140, [-HW, HW, -HH, HH, 4, -D - 4], 0xffa040, 0.06, 5, 'ember');
    g.add(embers); ticks.push(embers.userData.tick);
  } else {
    bg = 0x000000; fog = [0x000000, 30, 120]; hemi = [0xb8c0ff, 0x101018, 0.7]; gridOpacity = 0.3;
    wallMat = new THREE.MeshStandardMaterial({ color: 0x9fb4ff, transparent: true, opacity: 0.08, roughness: 0.1, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false });
    floorMat = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#2a2e3a'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#151820'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4);
      c.fillStyle = '#4a5060'; for (const [x, y] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]]) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
    }, [4, 18]), roughness: 0.5, metalness: 0.6 });
    // Ribs every two metres hold the glass tube together.
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x8890a8, roughness: 0.35, metalness: 0.8 });
    for (let z = 4; z > -D - 6; z -= 2) { const rib = frame(W + 0.1, H + 0.1, 0.09, ribMat); rib.position.z = z; g.add(rib); }
    g.add(stars(1600, 120, 12, 1.6));
    const p1 = planet(14, ['#e9a96b', '#c96d3d', '#f1d1a0', '#a24d2c'], 0xe8d2b0);
    p1.position.set(-38, 18, -70); g.add(p1);
    const p2 = planet(5, ['#7fc7ff', '#2a6fd0', '#e8f6ff'], null);
    p2.position.set(30, -8, -40); g.add(p2);
    ticks.push((dt) => { p1.rotation.y += dt * 0.02; p2.rotation.y += dt * 0.05; });
    const sun = new THREE.DirectionalLight(0xfff0e0, 1.1); sun.position.set(-20, 10, 10); g.add(sun);
  }

  scene.background = new THREE.Color(bg);
  scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
  g.add(new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]));
  const key = new THREE.DirectionalLight(0xfff1e6, 0.45); key.position.set(0.8, 1.6, 3); g.add(key);
  const back = new THREE.DirectionalLight(0xfff1e6, 0.3); back.position.set(-0.8, 1.6, -D - 3); back.target.position.set(0, 0, -D); g.add(back, back.target);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, LEN), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -HH, ZC);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, LEN), wallMat);
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, HH, ZC);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(LEN, H), wallMat);
  left.rotation.y = Math.PI / 2; left.position.set(-HW, 0, ZC);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(LEN, H), wallMat);
  right.rotation.y = -Math.PI / 2; right.position.set(HW, 0, ZC);
  g.add(floor, ceil, left, right);
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ color: map.id === 'volcano' ? 0x2a1a14 : 0x10142a, roughness: 0.6, metalness: 0.3 }));
  backWall.position.z = -D - 0.3;
  g.add(backWall);

  if (gridOpacity > 0) {
    const v = [], e = 0.004, x0 = -HW + e, x1 = HW - e, y0 = -HH + e, y1 = HH - e;
    const seg = (a, b) => v.push(...a, ...b);
    const rail = (x, y) => { for (let z = ZA; z > ZB; z -= 1) seg([x, y, z], [x, y, Math.max(ZB, z - 1)]); };
    for (let i = 0; i <= 8; i++) { const x = Math.min(x1, Math.max(x0, -HW + i * W / 8)); rail(x, y0); rail(x, y1); }
    for (let j = 1; j < 6; j++) { const y = -HH + j * H / 6; rail(x0, y); rail(x1, y); }
    for (let z = 5; z > -D - 6; z -= 1) {
      if (z === 0 || z === -D) continue;
      seg([x0, y0, z], [x1, y0, z]); seg([x1, y0, z], [x1, y1, z]); seg([x1, y1, z], [x0, y1, z]); seg([x0, y1, z], [x0, y0, z]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: map.id === 'neon' ? accent : 0xffffff, transparent: true, opacity: gridOpacity })));
  }
  const edge = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.75 });
  g.add(frame(W - 0.02, H - 0.02, 0.025, edge));
  const far = frame(W - 0.02, H - 0.02, 0.04, new THREE.MeshBasicMaterial({ color: accent, fog: false }));
  far.position.z = -D;
  g.add(far);
  return { ticks, backWall };
}

/* ---------------------------------------------------------- Tennis courts */

function courtTexture(map, dims) {
  const { D, CW, BL } = dims, MX = CW + 1.4, MZ = 1.4;
  const PX = 64;                                   // pixels a metre
  const w = Math.round((MX * 2) * PX), h = Math.round((D + MZ * 2) * PX);
  const surface = { neon: '#14234a', ocean: '#e5cf98', volcano: '#c45a2c', space: '#2b3550' }[map.id];
  const outer = { neon: '#0d1530', ocean: '#e5cf98', volcano: '#b8532a', space: '#232b40' }[map.id];
  const line = { neon: '#7ff3ff', ocean: '#1e7bd6', volcano: '#fff6ec', space: '#e9ecff' }[map.id];
  const X = (x) => (x + MX) * PX, Z = (z) => (-z + MZ) * PX;
  const tex = canvasTex(w, h, (c) => {
    const r = rng(3);
    c.fillStyle = outer; c.fillRect(0, 0, w, h);
    c.fillStyle = surface; c.fillRect(X(-CW - 0.8), Z(0.4), (CW + 0.8) * 2 * PX, (D + 0.8) * PX);
    for (let i = 0; i < 3500; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'; c.fillRect(r() * w, r() * h, 2, 2); }
    if (map.id === 'volcano') for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(255,220,190,0.06)'; c.fillRect(0, r() * h, w, 1 + r() * 3); }
    c.strokeStyle = line; c.lineWidth = 0.07 * PX;
    const far = -D + BL, near = -BL, mid = -D / 2, svc = 0.55 * (D / 2 - BL);
    c.strokeRect(X(-CW), Z(near), CW * 2 * PX, (near - far) * PX);
    c.beginPath();
    c.moveTo(X(-CW), Z(mid - svc)); c.lineTo(X(CW), Z(mid - svc));
    c.moveTo(X(-CW), Z(mid + svc)); c.lineTo(X(CW), Z(mid + svc));
    c.moveTo(X(0), Z(mid - svc)); c.lineTo(X(0), Z(mid + svc));
    c.moveTo(X(0), Z(near)); c.lineTo(X(0), Z(near - 0.25));
    c.moveTo(X(0), Z(far)); c.lineTo(X(0), Z(far + 0.25));
    c.stroke();
  });
  const glow = map.id === 'neon' || map.id === 'space';
  return { tex, size: [MX * 2, D + MZ * 2], center: -D / 2, glow, line };
}

function netMesh(dims, map) {
  const { D, CW, NET_H } = dims;
  const g = new THREE.Group();
  const netTex = canvasTex(256, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = map.id === 'neon' ? 'rgba(127,243,255,0.75)' : 'rgba(30,30,30,0.85)'; c.lineWidth = 1.2;
    for (let x = 0; x <= w; x += 6) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y <= h; y += 6) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  }, [6, 1]);
  const net = new THREE.Mesh(new THREE.PlaneGeometry((CW + 0.5) * 2, NET_H), new THREE.MeshStandardMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, alphaTest: 0.1, roughness: 0.9 }));
  net.position.set(0, NET_H / 2, -D / 2);
  const tape = new THREE.Mesh(new THREE.BoxGeometry((CW + 0.5) * 2, 0.06, 0.03), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: map.id === 'neon' ? 0x7ff3ff : 0x000000, emissiveIntensity: 0.6 }));
  tape.position.set(0, NET_H, -D / 2);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x30343c, metalness: 0.7, roughness: 0.35 });
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, NET_H + 0.1, 12), postMat);
    post.position.set(s * (CW + 0.55), (NET_H + 0.1) / 2, -D / 2);
    g.add(post);
  }
  g.add(net, tape);
  return g;
}

function palm(r) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 1 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f9a45, roughness: 0.8, side: THREE.DoubleSide });
  const hgt = 5 + r() * 3, lean = (r() - 0.5) * 0.5;
  let y = 0, x = 0;
  for (let i = 0; i < 8; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.16 - i * 0.008, 0.2 - i * 0.008, hgt / 8, 8), trunkMat);
    x += lean * 0.18 * i / 8; seg.position.set(x, y + hgt / 16, 0); seg.rotation.z = -lean * 0.3;
    g.add(seg); y += hgt / 8;
  }
  for (let i = 0; i < 8; i++) {
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 3, 1, 4), leafMat);
    const p = leaf.geometry.attributes.position;
    for (let k = 0; k < p.count; k++) p.setZ(k, -((p.getY(k) + 1.5) ** 2) * 0.12);
    leaf.geometry.computeVertexNormals();
    leaf.geometry.translate(0, 1.5, 0);
    leaf.position.set(x, y, 0);
    leaf.rotation.set(1.1 + r() * 0.3, (i / 8) * Math.PI * 2, 0, 'YXZ');
    g.add(leaf);
  }
  return g;
}

function buildCourt(g, map, dims, scene) {
  const { D, CW } = dims;
  const ticks = [];
  const ct = courtTexture(map, dims);
  let groundMat, sky, fogC = 0x000000, fogN = 40, fogF = 160, hemi, sunC = 0xffffff, sunI = 1.0, gravity = 7.5;

  if (map.id === 'neon') {
    sky = skyDome([[0, '#05040c'], [0.5, '#0b0820'], [0.56, '#2a1452'], [1, '#05040c']]);
    groundMat = new THREE.MeshStandardMaterial({ map: grainTex('#0c0f1a', ['#141a2c', '#090b12'], 41, [20, 20]), roughness: 0.9 });
    hemi = [0x8c7cff, 0x0b0a18, 0.7]; sunC = 0xb0c4ff; sunI = 0.6; fogC = 0x0b0820;
    // Fences with glowing rails, and a city skyline with lit windows.
    const railMat = new THREE.MeshBasicMaterial({ color: 0x35e0ff });
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x1a2035, transparent: true, opacity: 0.55, metalness: 0.6, roughness: 0.4 });
    const fence = (w, x, z, ry) => {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.4), fenceMat);
      f.position.set(x, 1.2, z); f.rotation.y = ry;
      const rl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.05), railMat);
      rl.position.set(x, 2.4, z); rl.rotation.y = ry;
      g.add(f, rl);
    };
    fence(2 * CW + 8, 0, 4.5, 0); fence(2 * CW + 8, 0, -D - 4.5, 0);
    fence(D + 9, -CW - 4, -D / 2, Math.PI / 2); fence(D + 9, CW + 4, -D / 2, Math.PI / 2);
    const win = canvasTex(64, 128, (c, w, h) => {
      const r = rng(8);
      c.fillStyle = '#070912'; c.fillRect(0, 0, w, h);
      for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) if (r() < 0.45) { c.fillStyle = r() < 0.3 ? '#ff4fd8' : r() < 0.5 ? '#35e0ff' : '#ffe9a8'; c.fillRect(x, y, 4, 4); }
    });
    const r = rng(17);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2, d = 45 + r() * 25, hgt = 8 + r() * 30, w = 4 + r() * 6;
      const m = new THREE.MeshStandardMaterial({ color: 0x0a0d18, emissive: 0xffffff, emissiveMap: win, emissiveIntensity: 0.9, roughness: 1 });
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, w), m);
      b.position.set(Math.cos(a) * d, hgt / 2, -D / 2 + Math.sin(a) * d);
      g.add(b);
    }
  } else if (map.id === 'ocean') {
    sky = skyDome([[0, '#cfe7ff'], [0.5, '#bfe4ff'], [0.55, '#7cc4ff'], [1, '#2f7fe0']]);
    groundMat = new THREE.MeshStandardMaterial({ map: grainTex('#e6d2a0', ['#d2ba84', '#f2e4bc', '#c9ad78'], 43, [24, 24]), roughness: 1 });
    hemi = [0xdff2ff, 0xc9b080, 1.0]; sunI = 1.5; fogC = 0xcfe7ff; fogN = 60; fogF = 200;
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 1, 1), new THREE.MeshStandardMaterial({ color: 0x1f8fd0, roughness: 0.15, metalness: 0.3, emissive: 0x0a3a60, emissiveIntensity: 0.4 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.05, -D / 2 - 40);
    g.add(sea);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff6d0, fog: false }));
    sun.position.set(40, 45, -120); g.add(sun);
    const r = rng(23);
    for (let i = 0; i < 9; i++) {
      const p = palm(r);
      const side = i % 2 ? 1 : -1;
      p.position.set(side * (CW + 5 + r() * 5), 0, 3 - r() * (D + 8));
      g.add(p);
    }
    // Waves rolling in.
    ticks.push((dt, t) => { sea.position.y = -0.05 + Math.sin(t * 0.8) * 0.04; });
  } else if (map.id === 'volcano') {
    sky = skyDome([[0, '#1a0805'], [0.5, '#6a1d0c'], [0.56, '#c9461a'], [0.7, '#4a1408'], [1, '#120605']]);
    groundMat = new THREE.MeshStandardMaterial({ map: grainTex('#2a1d18', ['#3a2a22', '#1a110d'], 45, [20, 20]), roughness: 1 });
    hemi = [0xffb08a, 0x2a0c06, 0.8]; sunC = 0xff9a60; sunI = 1.1; fogC = 0x3a1206; fogN = 50; fogF = 170;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(40, 34, 40, 1, true), new THREE.MeshStandardMaterial({ map: grainTex('#3a2620', ['#2a1a16', '#4a3028'], 47, [6, 3]), roughness: 1 }));
    cone.position.set(-20, 16, -D - 90); g.add(cone);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 12), new THREE.MeshBasicMaterial({ color: 0xff6a1a, fog: false, transparent: true, opacity: 0.9 }));
    glow.position.set(-20, 33, -D - 90); g.add(glow);
    ticks.push((dt, t) => { glow.scale.setScalar(1 + Math.sin(t * 2.3) * 0.08); });
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a10 });
    for (const [x, z, w] of [[-CW - 7, -D / 2, 3], [CW + 9, -D / 2 - 6, 2.5]]) {
      const river = new THREE.Mesh(new THREE.PlaneGeometry(w, 120), lavaMat);
      river.rotation.x = -Math.PI / 2; river.position.set(x, 0.02, z); g.add(river);
    }
    const embers = drift(220, [-CW - 8, CW + 8, 0, 9, 6, -D - 8], 0xffa040, 0.08, 6, 'ember');
    g.add(embers); ticks.push(embers.userData.tick);
    const lavaLight = new THREE.PointLight(0xff6a1a, 30, 40, 1.6); lavaLight.position.set(-CW - 7, 1, -D / 2); g.add(lavaLight);
  } else {
    sky = null; gravity = 4.4;
    groundMat = new THREE.MeshStandardMaterial({ map: grainTex('#6f6f74', ['#5a5a60', '#87878d', '#4a4a50'], 49, [14, 14], (c, w, h, r) => {
      for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * h, s = 5 + r() * 16; c.strokeStyle = 'rgba(40,40,44,0.6)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, s, 0, 7); c.stroke(); c.fillStyle = 'rgba(30,30,34,0.25)'; c.fill(); }
    }), roughness: 1 });
    hemi = [0x9aa0c0, 0x18181c, 0.55]; sunI = 1.6; fogC = 0x000000; fogN = 80; fogF = 220;
    g.add(stars(2200, 130, 14, 1.6));
    const earth = planet(10, ['#2a6fd0', '#5fb0ff', '#3a9a50', '#e8f6ff', '#2a6fd0'], null);
    earth.position.set(25, 30, -110); g.add(earth);
    const ringed = planet(6, ['#e9c48b', '#b88a55', '#f3dfb4'], 0xd9c3a0);
    ringed.position.set(-50, 22, -80); g.add(ringed);
    ticks.push((dt) => { earth.rotation.y += dt * 0.03; ringed.rotation.y += dt * 0.02; });
    const dust = drift(90, [-CW - 3, CW + 3, 0.2, 4, 3, -D - 3], 0xc8c8d8, 0.035, 9, 'dust');
    g.add(dust); ticks.push(dust.userData.tick);
  }
  scene.background = new THREE.Color(sky ? fogC : 0x000000);
  scene.fog = new THREE.Fog(fogC, fogN, fogF);
  if (sky) g.add(sky);
  g.add(new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]));
  const sun = new THREE.DirectionalLight(sunC, sunI);
  sun.position.set(6, 14, 6); sun.target.position.set(0, 0, -D / 2);
  g.add(sun, sun.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.01, -D / 2);
  g.add(ground);
  const court = new THREE.Mesh(new THREE.PlaneGeometry(ct.size[0], ct.size[1]), new THREE.MeshStandardMaterial({
    map: ct.tex, roughness: map.id === 'space' ? 0.4 : 0.9, metalness: map.id === 'space' ? 0.4 : 0,
    emissive: ct.glow ? 0xffffff : 0x000000, emissiveMap: ct.glow ? ct.tex : null, emissiveIntensity: ct.glow ? 0.25 : 0,
  }));
  court.rotation.x = -Math.PI / 2; court.position.set(0, 0, ct.center);
  g.add(court, netMesh(dims, map));
  return { ticks, backWall: null, gravity };
}

/* ----------------------------------------------------------------- build */

export function buildArena(scene, gm, mapId, dims) {
  const map = mapById(mapId);
  const g = new THREE.Group();
  const out = gm === 'tennis' ? buildCourt(g, map, dims, scene) : buildTunnel(g, map, dims, scene);
  scene.add(g);
  let t = 0;
  return {
    map, group: g, accent: new THREE.Color(map.accent), backWall: out.backWall, gravity: out.gravity || 7.5,
    update(dt) { t += dt; for (const f of out.ticks) f(dt, t); },
    dispose() {
      scene.remove(g);
      g.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        for (const m of ms) { for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap']) if (m[k] && m[k] !== dotT) m[k].dispose(); m.dispose(); }
      });
    },
  };
}
