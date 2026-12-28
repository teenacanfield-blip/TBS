// ===== The world map: a painted map of the whole land, with the road east running through every region =====
// Lanternrest -> Mosslight Wood -> over Frostmere Pass -> down through the Cinder Caverns -> out into the Hushed Hamlets ->
// down the well into the Glass Deep -> up into the Ashen Fortress -> beneath it, the Catacombs -> the Heart of the Gloam.
// Undiscovered lands lie under fog, cleared dungeons fly a banner, and a little lantern shows where you are.
const WM_W = 342, WM_H = 256, WM_MAP_B = 210; // the design size; the painted land runs from the top to y 210, the notes below it
// node 0 is Lanternrest, then the twenty dungeons in order along the road
const WM_NODES = [[22, 64],
  [62, 72], [100, 50], [138, 74], // Mosslight Wood
  [184, 66], [232, 44], [290, 60], // Frostmere Pass
  [316, 114], [270, 130], [226, 116], // Cinder Caverns (the road turns back west, under the mountain)
  [170, 132], [112, 122], [56, 134], // the Hushed Hamlets
  [24, 178], [64, 194], [116, 186], // the Glass Deep (down the well)
  [166, 194], [206, 172], [248, 194], // Ashen Fortress
  [292, 184], // the Catacombs
  [325, 182]]; // the Heart of the Gloam
const WM_VILLAGE = 8; // region number for Lanternrest's meadow (the eight journey regions are 0-7, as BIOMES)
const WM_UNDER = new Set([2, 4, 6, 7]); // regions beneath the earth
const WM_PAL = { 8: ['#3e5a2a', '#577a36', '#7a9a48'], 0: ['#1c3018', '#28421f', '#3a5a2a'], 1: ['#5a5e66', '#7e828c', '#a8acb4'], 2: ['#22140f', '#33201a', '#4a2c22'],
  3: ['#5a5236', '#746a44', '#8e8456'], 4: ['#101c2a', '#18283a', '#23384e'], 5: ['#2e1e1a', '#42302a', '#5a4036'], 6: ['#221e28', '#302a36', '#423a4a'], 7: ['#0e0812', '#180e20', '#26142e'] };
const WM_LABELS = { 0: ['Mosslight Wood', 110, 88], 1: ['Frostmere Pass', 236, 84], 2: ['Cinder Caverns', 262, 144], 3: ['The Hushed Hamlets', 112, 144], 4: ['The Glass Deep', 46, 201], 5: ['Ashen Fortress', 206, 202], 6: ['Catacombs', 291, 201], 7: ['Heart', 325, 160] };
const WM_FOG_LABEL = { 0: [100, 60], 1: [240, 56], 2: [270, 122], 3: [112, 124], 4: [70, 182], 5: [206, 184], 6: [291, 174], 7: [325, 194] };

const wmHash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const wmNoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = wmHash(xi, yi), b = wmHash(xi + 1, yi), c = wmHash(xi, yi + 1), d = wmHash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
function wmRegionRaw(x, y) {
  if (y < 98) return x < 40 ? WM_VILLAGE : x < 158 ? 0 : 1;
  if (y < 152) return x < 198 ? 3 : 2;
  return x < 146 ? 4 : x < 272 ? 5 : x < 308 ? 6 : 7;
}
function wmRegionAt(x, y) { return wmRegionRaw(x + (wmNoise(x / 9, y / 9) - 0.5) * 12, y + (wmNoise(x / 9 + 50, y / 9 + 50) - 0.5) * 12); }

// the road: a smooth curve through the nodes, kept as a list of points for each stretch between two nodes
function wmRoad() {
  if (wmRoad.c) return wmRoad.c;
  const P = WM_NODES, segs = [];
  for (let k = 0; k < P.length - 1; k++) {
    const p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(P.length - 1, k + 2)], pts = [];
    for (let s = 0; s <= 24; s++) { const t = s / 24, t2 = t * t, t3 = t2 * t;
      pts.push([0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); }
    segs.push(pts);
  }
  return (wmRoad.c = segs);
}
function wmAlong(k, t) { const s = wmRoad()[k]; if (!s) return WM_NODES[WM_NODES.length - 1]; const f = clamp(t, 0, 1) * (s.length - 1), i = Math.floor(f), j = Math.min(s.length - 1, i + 1), u = f - i; return [lerp(s[i][0], s[j][0], u), lerp(s[i][1], s[j][1], u)]; }

// ---------- painting the land (once) ----------
function wmPaint() {
  if (wmPaint.c) return wmPaint.c;
  const cv = makeCanvas(WM_W, WM_MAP_B), x = cv.x, img = x.createImageData(WM_W, WM_MAP_B), D = img.data, reg = new Uint8Array(WM_W * WM_MAP_B);
  for (let yy = 0; yy < WM_MAP_B; yy++) for (let xx = 0; xx < WM_W; xx++) reg[yy * WM_W + xx] = wmRegionAt(xx, yy);
  for (let yy = 0; yy < WM_MAP_B; yy++) for (let xx = 0; xx < WM_W; xx++) {
    const r = reg[yy * WM_W + xx], pal = WM_PAL[r], n = wmNoise(xx / 5, yy / 5) * 0.7 + wmHash(xx, yy) * 0.3;
    let c = n < 0.38 ? pal[0] : n > 0.66 ? pal[2] : pal[1];
    if (r === 1 && yy < 40 + wmNoise(xx / 7, 3) * 14) c = n > 0.5 ? '#e8eef4' : '#c8d0dc'; // snow on the high pass
    const edge = (xx + 1 < WM_W && reg[yy * WM_W + xx + 1] !== r) || (yy + 1 < WM_MAP_B && reg[(yy + 1) * WM_W + xx] !== r);
    const rgb = hexToRgb(edge ? shade(c, -0.5) : c), o = (yy * WM_W + xx) * 4; D[o] = rgb[0]; D[o + 1] = rgb[1]; D[o + 2] = rgb[2]; D[o + 3] = 255;
  }
  x.putImageData(img, 0, 0); wmPaint.reg = reg;
  const P = (px, py, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(px), Math.round(py), w, h); };
  const disc = (cx, cy, r, c, sq = 1) => { x.fillStyle = c; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (j / sq) * (j / sq)))); if (Math.abs(j) > r * sq) continue; x.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2 + 1, 1); } };
  const glow = (cx, cy, r, c) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  // the underground river through the Glass Deep
  for (let xx = 0; xx < 150; xx++) { const yy = 168 + Math.sin(xx / 11) * 4 + (xx > 100 ? (xx - 100) * 0.3 : 0); if (reg[Math.round(yy) * WM_W + xx] !== 4) continue; P(xx, yy, 1, 3, '#1c4a66'); P(xx, yy, 1, 1, xx % 5 ? '#2a6a8a' : '#6ab8d8'); }
  // ----- the little pictures -----
  const D2 = {
    tree: (px, py) => { P(px, py - 2, 1, 3, '#2a1c10'); disc(px, py - 5, 3, '#1e3a18'); disc(px - 1, py - 6, 2, '#2e5424'); P(px - 1, py - 7, 1, 1, '#4a7a34'); },
    pine: (px, py) => { P(px, py - 1, 1, 2, '#2a1c10'); for (let j = 0; j < 7; j++) { const w = 1 + Math.floor(j / 2); P(px - w + 1, py - 8 + j, w * 2 - 1, 1, j % 3 === 0 ? '#2a4a26' : '#183018'); } },
    mtn: (px, py, s) => { const w = s, h = Math.round(s * 0.8); for (let j = 0; j < h; j++) { const half = Math.round((w / 2) * (j + 1) / h), yy = py - h + j, snow = j < h * 0.34; P(px - half, yy, half, 1, snow ? '#f0f4f8' : '#8a8e98'); P(px, yy, half + 1, 1, snow ? '#c0c8d4' : '#5a5e68'); } },
    spire: (px, py) => { P(px - 1, py - 7, 3, 7, '#3e2c24'); P(px - 1, py - 7, 1, 7, '#5a4034'); P(px, py - 8, 1, 1, '#3e2c24'); },
    crack: (px, py, s) => { let cx = px, cy = py; for (let k = 0; k < 7; k++) { glow(cx, cy, 3, 'rgba(255,110,40,0.35)'); P(cx, cy, 1, 1, '#ff8a3a'); cx += 1 + (wmHash(px + k, py) * 2 | 0); cy += wmHash(py, px + k) > 0.5 ? 1 : -1; } },
    hut: (px, py) => { P(px - 3, py - 4, 7, 4, '#6a5a44'); P(px - 3, py - 4, 1, 4, '#7e6c52'); P(px - 1, py - 2, 2, 2, '#1e1812'); P(px - 4, py - 6, 4, 2, '#4a3a2a'); P(px + 1, py - 5, 3, 1, '#4a3a2a'); },
    dead: (px, py) => { P(px, py - 6, 1, 6, '#3a3028'); P(px - 2, py - 5, 2, 1, '#3a3028'); P(px + 1, py - 4, 2, 1, '#3a3028'); P(px - 2, py - 6, 1, 1, '#3a3028'); P(px + 2, py - 5, 1, 1, '#3a3028'); },
    pool: (px, py) => { disc(px, py, 4, '#3e4a34', 0.5); disc(px, py, 3, '#22302a', 0.5); P(px - 1, py - 1, 2, 1, '#4a6a5a'); },
    crystal: (px, py) => { glow(px, py - 3, 5, 'rgba(120,220,255,0.25)'); P(px, py - 7, 1, 7, '#9ff0ff'); P(px - 1, py - 4, 1, 4, '#4aaed0'); P(px + 1, py - 5, 1, 5, '#6ac8e8'); P(px, py - 7, 1, 1, '#ffffff'); },
    tower: (px, py) => { P(px - 2, py - 10, 5, 10, '#5a3a30'); P(px - 2, py - 10, 1, 10, '#6e4a3c'); P(px - 2, py - 11, 1, 1, '#5a3a30'); P(px, py - 11, 1, 1, '#5a3a30'); P(px + 2, py - 11, 1, 1, '#5a3a30'); P(px, py - 7, 1, 2, '#ff7030'); },
    wall: (px, py) => { P(px - 6, py - 4, 12, 4, '#4a3028'); for (let k = -6; k < 6; k += 2) P(px + k, py - 5, 1, 1, '#4a3028'); P(px - 6, py - 4, 12, 1, '#5e3e32'); },
    skulls: (px, py) => { for (const [a, b] of [[-2, 0], [1, 0], [-1, -2], [3, -1]]) { P(px + a, py + b - 2, 2, 2, '#cfc6b2'); P(px + a, py + b - 1, 1, 1, '#1a1418'); } },
    arch: (px, py) => { P(px - 3, py - 6, 1, 6, '#5a5262'); P(px + 3, py - 6, 1, 6, '#5a5262'); P(px - 2, py - 7, 5, 1, '#5a5262'); P(px - 2, py - 6, 5, 6, '#0c0a10'); },
    void: (px, py) => { glow(px, py, 5, 'rgba(160,60,220,0.3)'); P(px, py, 1, 1, '#c070ff'); P(px - 2, py + 1, 1, 1, '#6a2a8a'); P(px + 2, py - 1, 1, 1, '#6a2a8a'); }
  };
  // landmarks: one for each place, so you know it at a glance
  const LANDMARKS = [
    [12, 86, () => { for (const [hx, hy] of [[8, 88], [16, 84], [26, 90]]) { P(hx - 3, hy - 5, 7, 5, '#7a5a3a'); for (let j = 0; j < 3; j++) P(hx - 3 + j, hy - 8 + j, 7 - j * 2 + (j ? 0 : 0), 1, '#8a3a2a'); P(hx - 4, hy - 6, 9, 1, '#8a3a2a'); P(hx, hy - 3, 1, 2, '#ffd070'); }
      P(34, 46, 1, 12, '#2a2a2a'); P(33, 43, 3, 3, '#ffd060'); glow(34, 45, 8, 'rgba(255,210,120,0.45)'); }],
    [82, 36, () => { P(79, 22, 7, 16, '#4a3420'); P(79, 22, 2, 16, '#5e4428'); P(81, 30, 3, 5, '#140c08'); disc(82, 18, 9, '#1a3416'); disc(80, 16, 7, '#24461e'); disc(78, 14, 4, '#346028'); P(76, 12, 2, 1, '#5a8a3a'); }],
    [262, 44, () => { D2.mtn(262, 44, 40); P(260, 6, 5, 8, '#6a6a72'); P(260, 6, 1, 8, '#8a8a92'); P(261, 9, 3, 2, '#d0a040'); for (let j = 0; j < 3; j++) P(259 + j, 3 + j, 7 - j * 2, 1, '#3a3a44'); }],
    [318, 146, () => { glow(318, 146, 10, 'rgba(255,120,40,0.45)'); P(316, 128, 4, 18, '#ff7a2a'); P(317, 128, 2, 18, '#ffd060'); disc(318, 147, 5, '#ff6a20', 0.4); disc(318, 147, 3, '#ffd060', 0.4); }],
    [142, 110, () => { P(140, 102, 5, 10, '#8a7a5a'); P(140, 102, 1, 10, '#a0906a'); P(141, 108, 2, 3, '#2a2018'); for (let k = -6; k <= 6; k++) { P(142 + k, 102 + k, 1, 1, '#4a3a2a'); P(142 + k, 102 - k, 1, 1, '#4a3a2a'); } }],
    [96, 164, () => { disc(96, 164, 11, '#3a7a9a', 0.42); disc(96, 164, 9, '#1e5a7a', 0.42); P(90, 162, 5, 1, '#8ad8f0'); for (const [cx, cy] of [[84, 166], [107, 162], [100, 169]]) D2.crystal(cx, cy); }],
    [188, 166, () => { D2.tower(182, 166); D2.tower(194, 166); P(184, 160, 9, 6, '#4a3028'); P(186, 162, 5, 4, '#0c0808'); P(182, 152, 1, 4, '#2a1a14'); P(183, 152, 3, 2, '#b83a2a'); P(194, 152, 1, 4, '#2a1a14'); P(195, 152, 3, 2, '#b83a2a'); }],
    [290, 168, () => { P(284, 158, 2, 10, '#d0c8b0'); P(295, 158, 2, 10, '#d0c8b0'); P(285, 156, 11, 2, '#d0c8b0'); P(286, 158, 9, 10, '#08060a'); for (const sx of [284, 289, 294]) { P(sx, 154, 2, 2, '#e8e0cc'); P(sx, 155, 1, 1, '#1a1418'); } }],
    [325, 202, () => { glow(325, 200, 12, 'rgba(170,60,230,0.5)'); disc(325, 200, 6, '#2a0a3a', 0.5); disc(325, 200, 4, '#a040e0', 0.5); disc(325, 200, 2, '#ff9aff', 0.5); P(325, 199, 1, 3, '#000000'); }]
  ];
  const road = wmRoad().flat(), clear = (px, py, rad) => !road.some(q => Math.abs(q[0] - px) < rad && Math.abs(q[1] - py) < rad) && !WM_NODES.some(q => Math.abs(q[0] - px) < rad + 3 && Math.abs(q[1] - py) < rad + 3) && !LANDMARKS.some(l => Math.abs(l[0] - px) < 12 && Math.abs(l[1] - py) < 12);
  const SCATTER = { [WM_VILLAGE]: [['tree', 6]], 0: [['tree', 46], ['pine', 26]], 1: [['mtn', 26], ['pine', 5]], 2: [['spire', 16], ['crack', 9]], 3: [['hut', 9], ['dead', 12], ['pool', 6], ['tree', 4]], 4: [['crystal', 22]], 5: [['tower', 6], ['wall', 7]], 6: [['skulls', 9], ['arch', 3]], 7: [['void', 10]] };
  const rng = new RNG('worldmap'), items = [];
  for (const b in SCATTER) for (const [kind, n] of SCATTER[b]) for (let k = 0, tries = 0; k < n && tries < n * 30; tries++) {
    const px = rng.int(3, WM_W - 4), py = rng.int(kind === 'mtn' ? 30 : 12, WM_MAP_B - 2); if (reg[py * WM_W + px] !== +b || !clear(px, py, kind === 'mtn' ? 8 : 5)) continue;
    if (kind === 'mtn' && reg[Math.max(0, py - 18) * WM_W + px] !== 1) continue;
    items.push({ y: py, f: () => D2[kind](px, py, rng.int(14, 26)) }); k++;
  }
  for (const l of LANDMARKS) items.push({ y: l[1], f: l[2] });
  items.sort((a, b) => a.y - b.y).forEach(it => it.f());
  // the road, dotted, and how it crosses from one land to the next
  for (const s of wmRoad()) { let acc = 0; for (let k = 1; k < s.length; k++) { const dx = s[k][0] - s[k - 1][0], dy = s[k][1] - s[k - 1][1], L = Math.hypot(dx, dy); for (let t = 0; t < L; t += 1) { acc++; if (acc % 4 > 1) continue; const px = s[k - 1][0] + dx * t / L, py = s[k - 1][1] + dy * t / L; P(px, py + 1, 2, 1, 'rgba(0,0,0,0.55)'); P(px, py, 2, 1, WM_UNDER.has(reg[Math.round(py) * WM_W + Math.round(px)]) ? '#b8a888' : '#e8d8a0'); } } }
  const mid = k => wmAlong(k, 0.5), [bx, by] = mid(5), [cx1, cy1] = wmAlong(6, 0.55), [tx, ty] = wmAlong(9, 0.5), [wx, wy] = wmAlong(12, 0.5), [sx2, sy2] = wmAlong(15, 0.5), [gx, gy] = wmAlong(18, 0.5), [vx, vy] = wmAlong(19, 0.5);
  P(bx - 1, by - 5, 3, 10, '#08080a'); P(bx - 4, by - 1, 9, 2, '#8a6a3a'); P(bx - 4, by - 2, 9, 1, '#5a4428'); // a rope bridge over a chasm on the pass
  disc(cx1, cy1, 5, '#4a4048'); disc(cx1, cy1 + 1, 3, '#060406'); P(cx1 - 5, cy1 + 1, 11, 5, '#4a4048'); P(cx1 - 3, cy1 + 1, 7, 5, '#060406'); // the cave mouth into the mountain
  disc(tx, ty, 4, '#5a4a40'); disc(tx, ty + 1, 2, '#0a0806'); P(tx - 4, ty + 1, 9, 3, '#5a4a40'); P(tx - 2, ty + 1, 5, 3, '#0a0806'); // out through a tunnel into the hamlets
  disc(wx, wy, 4, '#7a7a7a'); disc(wx, wy, 2, '#08080c'); P(wx - 4, wy - 7, 1, 6, '#4a3a2a'); P(wx + 4, wy - 7, 1, 6, '#4a3a2a'); P(wx - 5, wy - 8, 11, 1, '#6a4a2a'); // down the old well
  for (let k = 0; k < 4; k++) P(sx2 - 4 + k * 2, sy2 + 2 - k * 2, 3, 2, '#6a5a50'); // a stair up out of the deep
  P(gx - 4, gy - 6, 1, 8, '#3a3a40'); P(gx + 4, gy - 6, 1, 8, '#3a3a40'); for (let k = -2; k <= 2; k += 2) P(gx + k, gy - 5, 1, 7, '#5a5a62'); P(gx - 4, gy - 6, 9, 1, '#3a3a40'); // the iron gate beneath the fortress
  glow(vx, vy, 6, 'rgba(170,60,230,0.45)'); disc(vx, vy, 3, '#5a1a7a'); disc(vx, vy, 1, '#08040a'); // the last door
  return (wmPaint.c = cv);
}

// ---------- what you know ----------
const wmSeen = i => !!G.save && !!(G.save.cleared[i] || (G.save.visited || {})['w' + i] || (G.save.visited || {})['d' + i + 'f0']);
const wmEntered = i => !!G.save && !!(G.save.cleared[i] || (G.save.visited || {})['d' + i + 'f0']);
function wmMaxSeen() { let m = -1; for (let i = 0; i < DUNGEONS.length; i++) if (wmSeen(i)) m = i; return m; }
function wmKnownRegion(b) { if (b === WM_VILLAGE || b === 0) return true; for (let i = 0; i < DUNGEONS.length; i++) if (biomeOf(i) === b && wmSeen(i)) return true; return false; }
const wmLast = () => Math.min(WM_NODES.length - 1, wmMaxSeen() + 2); // the furthest node you can point at: the next dungeon along the road shows as ???
function wmFog() {
  const known = [0, 1, 2, 3, 4, 5, 6, 7].map(wmKnownRegion), key = known.join('');
  if (wmFog.key === key) return wmFog.c; wmPaint(); const reg = wmPaint.reg;
  const cv = makeCanvas(WM_W, WM_MAP_B), img = cv.x.createImageData(WM_W, WM_MAP_B), D = img.data;
  for (let k = 0; k < reg.length; k++) { const r = reg[k]; if (r === WM_VILLAGE || known[r]) continue; const xx = k % WM_W, yy = (k / WM_W) | 0, n = wmNoise(xx / 6, yy / 6 + 20), v = 8 + n * 14; D[k * 4] = v; D[k * 4 + 1] = v; D[k * 4 + 2] = v + 6; D[k * 4 + 3] = 232 + (n * 20 | 0); }
  cv.x.putImageData(img, 0, 0); wmFog.key = key; return (wmFog.c = cv);
}
function wmHere() { // where the lantern stands: a node, or part way along the road when you are out in the wilds
  const r = G.room; if (!r || G.state !== 'play') return null;
  if (r.dIndex !== undefined && r.kind === 'wilds') { const i = r.dIndex; return { pos: wmAlong(i, 0.62), node: i + 1 }; }
  if (r.dIndex !== undefined) return { pos: WM_NODES[r.dIndex + 1], node: r.dIndex + 1 };
  return { pos: WM_NODES[0], node: 0 };
}

// ---------- the panel ----------
function worldMapPanel() {
  const here = wmHere(), p = { full: true, title: 'World Map', sel: here ? here.node : 0, rects: [], openFrame: G.frame };
  const target = n => n === 0 ? travelTarget(0, 0) : travelTarget(Math.floor((n - 1) / 4), (n - 1) % 4 + 1);
  const go = n => {
    if (!G.room || G.state !== 'play') { Audio2.fx('wrong', 0.5); UI.toast('Continue a journey to travel.'); return; }
    const t = target(n); if (!t.ok) { Audio2.fx('wrong', 0.5); UI.toast(t.why); return; }
    Audio2.fx('select'); if (t.village !== undefined) travelTo('v0', 'start'); else UI.open(PANELS.travel({ i: t.dungeon, back: p }));
  };
  const move = (dx, dy) => { // to the nearest place in that direction
    const [sx, sy] = WM_NODES[p.sel]; let best = -1, bs = 1e9;
    for (let n = 0; n <= wmLast(); n++) { if (n === p.sel) continue; const ax = WM_NODES[n][0] - sx, ay = WM_NODES[n][1] - sy, along = ax * dx + ay * dy, perp = Math.abs(ax * dy - ay * dx); if (along <= 2 || perp > along * 1.4) continue; const s = Math.hypot(ax, ay) + perp * 0.8; if (s < bs) { bs = s; best = n; } }
    if (best >= 0) { p.sel = best; Audio2.fx('menu'); }
  };
  p.handle = () => {
    if (p.row !== undefined && !p._rc) { p._rc = true; p.sel = clamp(p.row === 0 ? 0 : p.col * 4 + p.row, 0, wmLast()); } // older callers pick a place by column and row
    p.sel = clamp(p.sel, 0, wmLast());
    if (Input.menu('left')) move(-1, 0); else if (Input.menu('right')) move(1, 0); else if (Input.menu('up')) move(0, -1); else if (Input.menu('down')) move(0, 1);
    if (Input.click) { const hit = p.rects.find(r => Input.clickIn(r)); if (hit) { if (hit.n === p.sel) go(hit.n); else { p.sel = hit.n; Audio2.fx('menu'); } return; } }
    if (Input.menu('confirm')) go(p.sel);
    else if (Input.menu('back')) { Audio2.fx('menu'); UI.close(); }
  };
  p.draw = ctx => wmDraw(ctx, p, target);
  return p;
}
function wmDraw(ctx, p, target) {
  const ox = Math.max(0, Math.floor((G.vw - WM_W) / 2)), oy = Math.max(0, Math.floor((G.vh - WM_H) / 2)), t = G.frame;
  if (p.row !== undefined && !p._rc) { p._rc = true; p.sel = clamp(p.row === 0 ? 0 : p.col * 4 + p.row, 0, wmLast()); }
  ctx.fillStyle = '#060608'; ctx.fillRect(0, 0, G.vw, G.vh);
  ctx.drawImage(wmPaint().c, ox, oy); ctx.drawImage(wmFog().c, ox, oy);
  // the names of the lands you know, and ??? over the ones you do not
  for (let b = 0; b < 8; b++) {
    if (wmKnownRegion(b)) { const [s, lx, ly] = WM_LABELS[b]; drawText(ctx, s, ox + lx, oy + ly, '#f0e6c8', { align: 'center', outline: OUTLINE }); }
    else { const [fx, fy] = WM_FOG_LABEL[b]; drawText(ctx, '???', ox + fx, oy + fy, '#5a5866', { align: 'center' }); }
  }
  drawText(ctx, 'Lanternrest', ox + 3, oy + 91, '#ffe8a0', { outline: OUTLINE });
  // the places along the road
  p.rects = []; const last = wmLast(), P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  for (let n = 0; n <= last; n++) {
    const [nx0, ny0] = WM_NODES[n], nx = ox + nx0, ny = oy + ny0, i = n - 1, b = n === 0 ? WM_VILLAGE : biomeOf(i), acc = n === 0 ? '#ffd870' : REGIONS[BIOMES[b].look].accent;
    const cleared = n > 0 && G.save && G.save.cleared[i], entered = n === 0 || wmEntered(i), seen = n === 0 || wmSeen(i);
    p.rects.push({ x: nx - 6, y: ny - 6, w: 12, h: 12, n });
    if (!seen) { P(nx - 3, ny - 3, 7, 7, '#1a1a22'); P(nx - 2, ny - 2, 5, 5, '#2e2c38'); drawText(ctx, '?', nx - 1, ny - 3, '#8a8698'); continue; }
    P(nx - 3, ny - 4, 7, 9, OUTLINE); P(nx - 4, ny - 3, 9, 7, OUTLINE);
    const fill = cleared ? '#ffd860' : entered ? acc : '#2a2632'; P(nx - 3, ny - 3, 7, 7, fill); P(nx - 2, ny - 4, 5, 9, fill); P(nx - 4, ny - 2, 9, 5, fill);
    if (!entered) { P(nx - 1, ny - 1, 3, 3, acc); }
    P(nx - 2, ny - 3, 2, 1, 'rgba(255,255,255,0.45)');
    if (cleared) { P(nx + 3, ny - 12, 1, 9, '#2a2018'); P(nx + 4, ny - 12, 5, 3, acc); P(nx + 4, ny - 9, 3, 1, acc); } // a banner where the guardian fell
  }
  // where you are: a small lantern, bobbing
  const here = wmHere();
  if (here) { const [hx0, hy0] = here.pos, hx = ox + hx0, hy = oy + hy0 - 12 + Math.sin(t / 12) * 1.5; const g = ctx.createRadialGradient(hx, hy + 2, 0, hx, hy + 2, 10); g.addColorStop(0, 'rgba(255,210,120,0.55)'); g.addColorStop(1, 'rgba(255,210,120,0)'); ctx.fillStyle = g; ctx.fillRect(hx - 10, hy - 8, 20, 20);
    P(hx - 1, hy - 3, 3, 1, '#2a2018'); P(hx - 2, hy - 2, 5, 1, '#3a2a18'); P(hx - 2, hy - 1, 5, 5, '#3a2a18'); P(hx - 1, hy - 1, 3, 4, t % 30 < 15 ? '#ffd060' : '#ffe890'); P(hx - 2, hy + 4, 5, 1, '#3a2a18'); }
  // the one you are pointing at
  { const [sx0, sy0] = WM_NODES[p.sel], sx = ox + sx0, sy = oy + sy0, on = t % 40 < 26; ctx.strokeStyle = on ? '#fff4c8' : '#c8a860'; ctx.lineWidth = 1; ctx.strokeRect(sx - 7.5, sy - 7.5, 15, 15); }
  // header and notes
  ctx.fillStyle = 'rgba(6,6,8,0.75)'; ctx.fillRect(0, oy, G.vw, 13);
  drawText(ctx, 'WORLD MAP', ox + 6, oy + 3, C_HI, { outline: OUTLINE });
  if (G.save) drawText(ctx, 'Cleared ' + G.save.cleared.filter(Boolean).length + ' / 20', ox + WM_W - 6, oy + 3, '#c8c0a0', { align: 'right', outline: OUTLINE });
  const fy = oy + WM_MAP_B; ctx.fillStyle = '#0a0a0e'; ctx.fillRect(0, fy, G.vw, G.vh - fy); ctx.fillStyle = '#3a3428'; ctx.fillRect(0, fy, G.vw, 1);
  const n = p.sel, i = n - 1, seen = n === 0 || wmSeen(i), b = n === 0 ? WM_VILLAGE : biomeOf(i), known = n === 0 || wmKnownRegion(b);
  const title = n === 0 ? 'Lanternrest' : seen ? DUNGEONS[i].name : '???', where = n === 0 ? 'Home  \u00B7  the road east starts here' : (known ? BIOMES[b].name : 'Unknown lands') + '  \u00B7  dungeon ' + (i + 1) + ' of 20';
  drawText(ctx, title, ox + 8, fy + 5, n === 0 || seen ? C_HI : C_DIM, { outline: OUTLINE });
  drawText(ctx, where, ox + 8, fy + 15, '#a8a090');
  if (n > 0) { const cl = G.save && G.save.cleared[i];
    if (cl) { const st = G.save.stars[i] || 1; for (let s = 0; s < 3; s++) drawText(ctx, '\u2605', ox + WM_W - 30 + s * 8, fy + 5, s < st ? '#ffd860' : '#4a4038'); drawText(ctx, 'Cleared', ox + WM_W - 8, fy + 15, C_GOOD, { align: 'right' }); }
    else drawText(ctx, wmEntered(i) ? 'Not yet cleared' : seen ? 'Gate not entered' : 'Undiscovered', ox + WM_W - 8, fy + 15, seen ? '#c8c0a0' : C_DIM, { align: 'right' }); }
  const tt = G.room && G.state === 'play' ? target(n) : { ok: false, why: 'Continue a journey to travel.' };
  drawText(ctx, tt.ok ? (n === 0 ? 'Travel home to Lanternrest' : 'Travel to ' + DUNGEONS[i].name) : tt.why, ox + 8, fy + 28, tt.ok ? C_GOOD : C_DIM);
  drawHint(ctx, 'A/Enter: travel  B/Esc: close', ox + WM_W - 6, fy + 36, 'right');
}
{ const o = PANELS.map; PANELS.map = function () { if (typeof Lobby !== 'undefined' && Lobby.on) return o.apply(this, arguments); return worldMapPanel(); }; }
