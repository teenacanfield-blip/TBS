// Round seven bosses for Last of the Fallen: nine new designs, drawn like the kept bosses (small sprite, dark palette, 3x). Bosses face LEFT.
{
const OL = '#110d11', SC = 3;
const hsh = (x, y, s) => ((((x + 101) * 73856093) ^ ((y + 57) * 19349663) ^ (s * 83492791)) >>> 0) % 1000 / 1000;
const BAY = [[0, 2], [3, 1]];
const pickT = (R, I, x, y, d = 0.7) => { const n = R.length - 1, v = Math.max(0, Math.min(1, I)) * n + (hsh(x, y, 77) - 0.5) * d; return R[Math.max(0, Math.min(n, Math.round(v)))]; };
const LV = (() => { const v = [-0.5, -0.66, 0.56], m = Math.hypot(...v); return v.map(a => a / m); })();
const shI = (nx, ny, nz) => (nx * LV[0] + ny * LV[1] + nz * LV[2]) * 0.6 + 0.36;
const dk = (R, k = 0.38) => R.map(c => mix(c, '#000000', k));
function ell(g, cx, cy, rx, ry, R, o = {}) {
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
    const u = (x + 0.5 - cx) / (rx + 0.3), v = (y + 0.5 - cy) / (ry + 0.3), d2 = u * u + v * v; if (d2 > 1 || (o.clip && !o.clip(x, y))) continue;
    g.set(x, y, o.c || pickT(R, shI(u, v, Math.sqrt(1 - d2)) + (o.I || 0), x, y, o.d)); } }
function cap(g, x0, y0, r0, x1, y1, r1, R, o = {}) { const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1, m = Math.max(r0, r1) + 1;
  for (let y = Math.floor(Math.min(y0, y1) - m); y <= Math.ceil(Math.max(y0, y1) + m); y++) for (let x = Math.floor(Math.min(x0, x1) - m); x <= Math.ceil(Math.max(x0, x1) + m); x++) {
    const px = x + 0.5, py = y + 0.5, t = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / L2)), cx = x0 + vx * t, cy = y0 + vy * t, r = r0 + (r1 - r0) * t + 0.2, dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy);
    if (d > r || (o.clip && !o.clip(x, y))) continue; const nx = dx / r, ny = dy / r;
    g.set(x, y, o.c || pickT(R, shI(nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))) + (o.I || 0), x, y, o.d)); } }
const limb = (g, pts, R, o) => { for (let i = 0; i < pts.length - 1; i++) cap(g, pts[i][0], pts[i][1], pts[i][2], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], R, o); };
function pol(g, pts, R, o = {}) { const t = new PG(g.w, g.h); t.poly(pts, '#000000');
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { if (!t.get(x, y) || (o.clip && !o.clip(x, y))) continue;
    let I = o.I0 != null ? o.I0 : 0.45; if (o.grad) I += o.grad(x, y);
    if (!t.get(x, y - 1)) I += 0.28; else if (!t.get(x - 1, y)) I += 0.16; if (!t.get(x, y + 1)) I -= 0.28; else if (!t.get(x + 1, y)) I -= 0.14;
    g.set(x, y, pickT(R, I, x, y, o.d)); } }
const grit = (g, k, s = 1, amt = 0.24) => { for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const c = g.get(x, y); if (c && hsh(x, y, s) < k) g.d[y * g.w + x] = mix(c, '#000000', amt); } };
// draw a part on its own layer, give it a dark outline, then lay it over what is there (this is what separates arms from bodies)
const part = (g, fn, o = {}) => { const t = new PG(g.w, g.h); fn(t); if (o.grit) grit(t, o.grit, o.seed || 3); if (o.after) o.after(t); if (!o.noOL) t.outline(o.ol || OL); for (let i = 0; i < t.d.length; i++) if (t.d[i]) g.d[i] = t.d[i]; return t; };
const tint = (g, test, col, k) => { for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const c = g.get(x, y); if (c && test(x, y)) g.d[y * g.w + x] = mix(c, col, k); } };
const inE = (cx, cy, rx, ry) => (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
const ln = (g, x0, y0, x1, y1, c) => g.line(x0, y0, x1, y1, c);
const px = (g, x, y, c) => g.set(x, y, c);
const up = s => { const g = new PG(s.w * SC, s.h * SC); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c) g.rect(x * SC, y * SC, SC, SC, c); } return g; };
const P = a => { const f = a.f & 3; return { f, s: [0, 1, 2, 1][f], sw: [0, 1, 0, -1][f], wind: a.pose === 2, hit: a.pose === 3, sp: a.pose >= 4, sp2: a.pose === 5, P2: !!a.P2 }; };
// fire licking upward from (x, y), h tall
const fire = (g, x, y, h, f, w = 1.5, C = EMB) => { for (let i = 0; i < h; i++) { const wd = Math.round((1 - i / h) * w), xo = Math.round(Math.sin(i * 1.4 + f * 1.6) * 0.7);
  for (let s = -wd; s <= wd; s++) g.set(x + xo + s, y - i, Math.abs(s) === wd && wd > 0 ? C[2] : i < h * 0.4 ? C[4] : C[3]); } };
const sparks = (g, x0, x1, y0, n, f, C, dir = -1, s = 1) => { for (let k = 0; k < n; k++) { const t = (f * 2 + k * 5) % 9, x = Math.round(x0 + hsh(k, s, 7) * (x1 - x0)), y = y0 + dir * t; if ((f + k) % 4 !== 3) g.set(x, y, C[k % C.length]); } };

// ---------- palettes: dark and muted, like the kept sprites ----------
const BONE = ['#1e1816', '#3e342c', '#6e604c', '#a08c6c', '#c8b690', '#e6dcbc'];
const CHAR = ['#0c0809', '#181213', '#251c1c', '#362a27', '#4a3a33', '#62503f'];
const EMB = ['#4a1006', '#8e2208', '#d84c10', '#ff8a28', '#ffd468', '#fff2c0'];
const ROT = ['#11160e', '#202a17', '#344024', '#4c5a30', '#6c7a40', '#909c5a'];
const BOIL = ['#3a4424', '#5e6a34', '#8a9450', '#b4b878', '#dcd8a8'];
const GUT = ['#2a2c1a', '#4a4e2e', '#727648', '#9a9c66', '#bebe8a'];
const PALE = ['#1e1c18', '#3c3830', '#625c4c', '#8a826a', '#b0a888', '#d2caaa'];
const CORPSE = ['#16101a', '#2a202c', '#443640', '#625050', '#846c66', '#a68c80'];
const MEAT = ['#1e0608', '#3e0c10', '#661418', '#8e2420', '#b44434'];
const ICE = ['#121a26', '#1e3246', '#335472', '#5a86a4', '#8ebcd2', '#cceaf2'];
const CLOTH = ['#0b0a0e', '#141118', '#1e1924', '#2a2332', '#383042', '#4a4054'];
const RUST = ['#160d0a', '#2c1a0e', '#4c2e16', '#704620', '#94642c', '#b2864a'];
const ASH = ['#24201f', '#403a38', '#625a56', '#867e76', '#aaa298', '#cec6ba'];
const BRICK = ['#1a0c0a', '#341812', '#562a1c', '#7a3e28', '#9c5a38', '#b8784e'];
const IRON = ['#0c0c10', '#18181e', '#26262e', '#383842', '#4e4e5a', '#686876'];
const SACK = ['#1e170e', '#3a2c1a', '#5a4628', '#7c623a', '#9c8050', '#baa070'];
const STRAW = ['#4a3814', '#7a6024', '#a8883a', '#d0b45a', '#ecd88a'];
const VINE = ['#0e120a', '#1a2210', '#2a3618', '#3e4c22', '#58662e'];
const GREY = ['#141216', '#26222a', '#3c3640', '#58505a', '#787076', '#9c9496'];
const ROYAL = ['#0e0406', '#1e070a', '#340c10', '#501614', '#6e241a'];
const VIO = ['#1c1028', '#34204a', '#5a3880', '#8a5cc0', '#bc90f0', '#e8d0ff'];
const RED = '#ff3424', COLD = '#a4f4ec', MILK = '#dfe4c8', GOLD = ['#3a2408', '#6e4812', '#a8761e', '#d8a838', '#f4d870'];
const sock = (g, x, y, c, w = 1) => { for (let i = 0; i < w; i++) g.set(x + i, y, c); };

// ================= ROUND SEVEN: nine bosses, new designs again =================
// Same way of drawing as the kept bosses (Mawmother, the Cinder King, the First Fallen and the game's own sprites):
// a small hand-pixelled sprite, one clear silhouette, a big readable face, dark muted colours, shown 3x.
const CLAY = ['#140a08', '#2c150e', '#4c2616', '#723a20', '#985430', '#ba7646'];
const FROST = ['#0c1018', '#182030', '#28344a', '#3e4e66', '#5a6c86', '#8292aa'];
const CBONE = ['#1a1e26', '#3a4252', '#66707e', '#98a2ac', '#c4ccd0', '#e8eef0'];
const VEIL = ['#0e0a10', '#1c1420', '#2c2032', '#3e3046', '#54445e', '#6c5c78'];
const WSKIN = ['#161a22', '#2c3240', '#4c5464', '#747c8c', '#a0a8b4', '#cdd3da'];
const IVORY = ['#2a2420', '#4a423a', '#766c5e', '#a49884', '#cec2a8', '#ece4cc'];
const SLATE = ['#0c0e14', '#181c26', '#262c3a', '#384052', '#4e586c', '#6a7488'];
const TOAD = ['#140e16', '#261c28', '#3c2e3a', '#56444c', '#725e60', '#907a72'];
const BELLY = ['#2a2416', '#4a4026', '#6e6236', '#94864a', '#b8a864', '#d4c886'];
const GOURD = ['#1e0e06', '#3e1e0a', '#62300e', '#8a4614', '#ac621e', '#c8822e'];
const MOSS = ['#0c100c', '#161e16', '#222c20', '#323e2c', '#46523a', '#5c684a'];
const ROSE = ['#2a0408', '#520a10', '#7e141a', '#a82424'];
const claws = (t, x, y, dx, dy, n, c, len = 3) => { for (let k = 0; k < n; k++) { const o = k - (n - 1) / 2; ln(t, x, y, Math.round(x + dx * len + o * (dy ? 1 : 0)), Math.round(y + dy * len + o * (dx ? 1 : 0)), c); } };

// ---------- 1. The Kiln Colossus: a hunched giant of fired brick and clay. Its head is a beehive kiln with a furnace mouth;
// its chest is a firebox, and the people burned in it are still reaching out through the door ----------
const kiln = a => { const p = P(a), W = 46, H = 46, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, hot = p.P2 || p.sp ? 1 : 0;
  const seams = (t, list) => { for (const pts of list) for (let i = 0; i < pts.length - 1; i++) ln(t, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], hot ? EMB[4] : EMB[3]); };
  const course = (t, y0) => { for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const c = t.get(x, y); if (!c) continue; const r = Math.floor((y - y0) / 3); if ((y - y0) % 3 === 0 && (x + r * 2) % 6) t.d[y * t.w + x] = mix(c, '#000000', 0.3); } };
  // far arm, hanging to the ground
  part(g, t => { limb(t, [[34, 14 + by, 3.2], [39, 25 + by, 2.6], [38, 35, 2.2]], dk(CLAY, 0.45)); course(t, 14); for (let k = -1; k <= 1; k++) ln(t, 38, 36, 38 + k * 2, gy - 1, dk(CLAY, 0.3)[4]); });
  // legs, short and thick
  part(g, t => { limb(t, [[30, 30, 3.4], [33, 37, 3], [32, gy - 2, 2.6]], dk(CLAY, 0.32)); ell(t, 31, gy - 0.8, 4, 1.4, dk(CLAY, 0.32));
    limb(t, [[19, 30, 3.6], [16, 37, 3.2], [17, gy - 2, 2.8]], CLAY); ell(t, 15, gy - 0.8, 4.6, 1.5, CLAY); course(t, 30); seams(t, [[[18, 33], [16, 37], [18, 41]]]); }, { grit: 0.1, seed: 2 });
  // the body: a hunched kiln, the hump high on the back
  part(g, t => { pol(t, [[12, 15 + by], [18, 8 + by], [28, 5 + by], [36, 8 + by], [40, 17 + by], [37, 29], [30, 33], [17, 33], [12, 26]], CLAY, { I0: 0.48 }); course(t, by);
    seams(t, [[[34, 8 + by], [32, 13 + by], [35, 18 + by], [33, 24 + by]], [[29, 6 + by], [28, 10 + by]], [[37, 21 + by], [35, 26]]]);
    if (p.P2) seams(t, [[[14, 24 + by], [16, 28], [15, 32]], [[23, 7 + by], [25, 10 + by]], [[30, 30], [34, 31]]]); }, { grit: 0.12, seed: 4 });
  // the firebox in its chest, door hanging open
  const fx0 = 18, fx1 = 29, fy0 = 14 + by, fy1 = 28 + by;
  part(g, t => { for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) { const arch = y - fy0 < 3 && Math.abs(x - (fx0 + fx1) / 2) > 3 + (y - fy0) * 1.3; if (arch) continue;
      const k = (y - fy0) / (fy1 - fy0), fl = Math.sin(x * 1.7 + p.f * 1.9 + y * 0.5) * 0.2; t.set(x, y, pickT(EMB, 0.05 + k * 0.65 + fl + hot * 0.15, x, y)); }
    // shapes of the burned, black against the fire: a skull, and a ribcage
    ell(t, 25, fy0 + 6, 2.2, 2.2, CHAR, { I: 0.3 }); sock(t, 24, fy0 + 6, EMB[4]); px(t, 26, fy0 + 6, EMB[4]); sock(t, 24, fy0 + 8, CHAR[0], 3);
    for (let k = 0; k < 3; k++) ln(t, 22, fy0 + 10 + k * 2, 28, fy0 + 10 + k * 2, CHAR[2]); }, { ol: '#1a0806' });
  // the burned reaching out through the door: black arms, fingers spread
  const reach = (t, x0, y0, x1, y1, R) => { limb(t, [[x0, y0, 0.9], [x1, y1, 0.6]], R); const dx = Math.sign(x1 - x0) || -1; claws(t, x1, y1, dx, 0, 3, R[3], 2); ln(t, x1, y1, x1 + dx, y1 - 2, R[3]); };
  part(g, t => { reach(t, 21, fy0 + 7, 13 - (p.f & 1), fy0 + 5, CHAR); reach(t, 22, fy0 + 12, 14, fy0 + 15 + (p.f >> 1), CHAR); if (p.sp || p.P2) reach(t, 24, fy0 + 3, 18, fy0 - 2, CHAR); }, { ol: '#1a0806', after: t => { for (let i = 0; i < t.d.length; i++) if (t.d[i] && hsh(i, 1, 9) < 0.18) t.d[i] = EMB[2]; } });
  // the iron door, swung open on its hinge
  part(g, t => { pol(t, [[fx1 + 1, fy0 + 1], [fx1 + 5, fy0 + 3], [fx1 + 5, fy1 + 1], [fx1 + 1, fy1 + 1]], IRON, { I0: 0.55 }); for (let y = fy0 + 4; y < fy1; y += 4) px(t, fx1 + 3, y, IRON[5]); });
  if (p.sp) for (let k = 0; k < 4; k++) fire(g, fx0 - 1 + k * 3, fy0 - 1, 3 + (k + p.f) % 3, p.f + k, 1);
  // near arm: long, the fist cracked and glowing
  const A = p.wind ? [[16, 15 + by, 3.6], [8, 9, 3], [6, 3, 2.6]] : p.hit ? [[16, 16 + by, 3.6], [8, 27, 3], [4, 38, 2.6]] : [[16, 16 + by, 3.6], [9, 25 + by, 3], [7, 34, 2.6]];
  const fist = p.wind ? [6, 2] : p.hit ? [4, 41] : [7, 37];
  part(g, t => { limb(t, A, CLAY); ell(t, fist[0], fist[1], 4, 3.4, CLAY); course(t, 15); seams(t, [[[fist[0] - 3, fist[1]], [fist[0], fist[1] + 1], [fist[0] + 2, fist[1] - 1]], [[A[1][0] + 1, A[1][1] - 2], [A[1][0] - 1, A[1][1] + 2]]]);
    // a shackle and a length of chain off the wrist
    const [wx, wy] = A[2]; for (let k = 0; k < 4; k++) px(t, wx + 2 + (k & 1), wy + 2 + k, IRON[k % 2 ? 2 : 4]); }, { grit: 0.08, seed: 8 });
  // the head: a beehive kiln, two vents for eyes and a furnace mouth with iron teeth
  const hx = 13 + (p.hit ? -2 : 0), hy = 12 + by + (p.hit ? 3 : p.wind ? -1 : 0), jaw = p.hit || p.sp ? 2 : 0;
  part(g, t => { ell(t, hx, hy, 6.4, 7, CLAY); course(t, hy - 7); pol(t, [[hx - 7, hy + 4], [hx + 7, hy + 4], [hx + 6, hy + 8 + jaw], [hx - 6, hy + 8 + jaw]], CLAY, { I0: 0.4 });
    ell(t, hx + 1, hy - 7, 2, 1.2, IRON); }, { grit: 0.1, seed: 6 });
  for (const ex of [hx - 5, hx + 1]) { sock(g, ex, hy - 3, OL, 4); sock(g, ex, hy - 2, OL, 4); sock(g, ex, hy - 1, OL, 4); sock(g, ex + 1, hy - 2, EMB[5], 2); px(g, ex + 1, hy - 1, EMB[3]); px(g, ex + 2, hy - 1, EMB[4]); px(g, ex + 1, hy - 3, EMB[2]); }
  for (const ex of [hx - 4, hx + 2]) { px(g, ex, hy, EMB[2]); px(g, ex, hy + 1, EMB[1]); }
  for (let y = hy + 2; y <= hy + 6 + jaw; y++) for (let x = hx - 5; x <= hx + 4; x++) { if (y === hy + 2 && (x === hx - 5 || x === hx + 4)) continue; g.set(x, y, y >= hy + 4 + jaw ? EMB[3 + hot] : y === hy + 3 + jaw ? EMB[2] : OL); }
  for (let x = hx - 4; x <= hx + 3; x += 2) { px(g, x, hy + 2, IRON[4]); px(g, x, hy + 3, IRON[3]); if (jaw) px(g, x, hy + 4, IRON[2]); px(g, x + 1, hy + 6 + jaw, IRON[3]); }
  fire(g, hx + 1, hy - 8, 3 + (p.f & 1) + hot * 2, p.f, 1); sparks(g, hx - 3, hx + 6, hy - 10, 3, p.f, [EMB[3], EMB[4]], -1, 5);
  if (p.hit) for (let k = 0; k < 8; k++) px(g, k * 2 + (p.f & 1), gy - (k % 3), EMB[3 + (k & 1)]);
  return up(g);
};

// ---------- 2. The Glacier Colossus: a frost giant that died on its feet and kept walking. Starved blue skin over every rib,
// shards of ice grown out of its back (someone is frozen inside the biggest one), a skull of a face with an icicle beard,
// and both forearms locked in blocks of ice ----------
const glacier = a => { const p = P(a), W = 46, H = 46, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, eyeC = p.P2 || p.sp ? '#e8ffff' : COLD;
  const shard = (t, x0, x1, y0, tx, ty, I0 = 0.62) => pol(t, [[x0, y0], [tx, ty], [x1, y0]], ICE, { I0 });
  // the ice grown out of its back
  part(g, t => { shard(t, 21, 28, 12 + by, 22, 0 + by); shard(t, 26, 34, 11 + by, 33, 1 + by, 0.66); shard(t, 31, 38, 13 + by, 42, 5 + by); shard(t, 35, 40, 17 + by, 45, 13 + by, 0.55);
    // a body frozen inside the biggest shard
    tint(t, inE(30.5, 5.5 + by, 1.3, 1.3), '#0a1220', 0.65); tint(t, inE(31, 9 + by, 1.6, 2.4), '#0a1220', 0.6); ln(t, 30, 7 + by, 28, 4 + by, mix(ICE[2], '#0a1220', 0.6)); ln(t, 32, 7 + by, 34, 4 + by, mix(ICE[2], '#0a1220', 0.6));
    if (p.P2) px(t, 30, 5 + by, COLD); }, { grit: 0.04, seed: 10 });
  // far arm and its ice block
  part(g, t => { limb(t, [[34, 14 + by, 2.4], [38, 23 + by, 1.8], [38, 29, 1.6]], dk(FROST, 0.4)); pol(t, [[35, 28], [41, 27], [42, 34], [38, 37], [34, 34]], dk(ICE, 0.35), { I0: 0.55 }); });
  // legs, starved, long
  part(g, t => { limb(t, [[30, 29, 2.2], [33, 36, 1.7], [31, gy - 1, 1.5]], dk(FROST, 0.3)); limb(t, [[21, 29, 2.4], [18, 36, 1.9], [19, gy - 1, 1.6]], FROST);
    pol(t, [[15, gy - 3], [23, gy - 4], [24, gy + 1], [14, gy + 1]], ICE, { I0: 0.55 }); pol(t, [[28, gy - 2], [35, gy - 3], [35, gy + 1], [28, gy + 1]], dk(ICE, 0.3), { I0: 0.5 }); px(g, 18, 36, FROST[5]); }, { grit: 0.08 });
  // the torso: every rib, crusted with frost
  part(g, t => { pol(t, [[14, 14 + by], [19, 9 + by], [33, 8 + by], [39, 13 + by], [36, 19 + by], [32, 25 + by], [31, 30], [21, 30], [20, 25 + by], [17, 20 + by]], FROST, { I0: 0.5 });
    ln(t, 25, 11 + by, 25, 21 + by, FROST[4]); for (let k = 0; k < 4; k++) { const y = 12 + by + k * 2.5; for (const s of [-1, 1]) { const x1 = 25 + s * (7 - k * 0.6); ln(t, 25 + s, Math.round(y), Math.round(x1), Math.round(y + 2.5), FROST[1]); ln(t, 25 + s, Math.round(y) - 1, Math.round(x1), Math.round(y + 1.5), FROST[4]); } }
    tint(t, inE(26, 24 + by, 4, 2.6), '#000000', 0.35); pol(t, [[18, 27], [34, 27], [35, 31], [30, 29], [26, 32], [22, 29], [17, 31]], dk(SACK, 0.2), { I0: 0.45 });
    pol(t, [[29, 9 + by], [37, 12 + by], [38, 16 + by], [32, 14 + by]], ICE, { I0: 0.66 }); }, { grit: 0.1, seed: 12 });
  // the head: a giant's skull sunk forward, ice for a crown, an icicle beard; the jaw drops when it roars
  const hx = 15 + (p.hit ? -2 : 0), hy = 9 + by + (p.hit ? 3 : p.wind ? -1 : 0), jaw = p.hit || p.sp ? 3 : 1;
  part(g, t => { ell(t, hx, hy, 5.4, 5, CBONE, { I: 0.05 }); pol(t, [[hx - 4, hy + 2], [hx + 3.5, hy + 2], [hx + 2.5, hy + 4 + jaw], [hx - 3.5, hy + 4 + jaw]], CBONE, { I0: 0.42 });
    for (const [dx, h] of [[-3, 3], [0, 5], [3, 3]]) pol(t, [[hx + dx - 1.2, hy - 3], [hx + dx, hy - 3 - h], [hx + dx + 1.2, hy - 3]], ICE, { I0: 0.7 }); });
  for (const ex of [hx - 3, hx + 1]) { sock(g, ex, hy - 1, OL, 2); sock(g, ex, hy, OL, 2); px(g, ex, hy - 1, eyeC); } px(g, hx - 1, hy + 1, OL);
  for (let x = hx - 3; x <= hx + 2; x++) px(g, x, hy + 2 + jaw, OL); if (jaw > 1) for (let x = hx - 3; x <= hx + 2; x++) { px(g, x, hy + 3, MEAT[0]); px(g, x, hy + 4, OL); }
  for (let x = hx - 3; x <= hx + 2; x += 2) { px(g, x, hy + 2, CBONE[5]); px(g, x + 1, hy + 3 + jaw, CBONE[4]); }
  for (const [dx, l] of [[-3, 3], [-1, 5 + (p.f & 1)], [1, 4], [2, 2]]) { ln(g, hx + dx, hy + 5 + jaw, hx + dx, hy + 4 + jaw + l, ICE[5]); px(g, hx + dx, hy + 4 + jaw + l, ICE[4]); }
  // near arm, its forearm locked in a jagged block of ice
  const A = p.wind ? [[17, 14 + by, 2.6], [11, 8, 2], [9, 3, 1.8]] : p.hit ? [[17, 15 + by, 2.6], [9, 25, 2], [5, 31, 1.8]] : [[17, 15 + by, 2.6], [11, 23 + by, 2], [9, 29, 1.8]];
  const B = p.wind ? [5, -2, 11, 6] : p.hit ? [0, 30, 9, 41] : [4, 28, 13, 39];
  part(g, t => { limb(t, A, FROST); const [x0, y0, x1, y1] = B, mx = (x0 + x1) / 2;
    pol(t, [[x0 + 1, y0], [mx, y0 - 1], [x1, y0 + 1], [x1 + 1, y1 - 3], [mx + 2, y1], [x0, y1 - 1], [x0 - 1, (y0 + y1) / 2]], ICE, { I0: 0.6 });
    for (let k = 0; k < 3; k++) { const x = x0 + 1 + k * 3; pol(t, [[x - 0.6, y1 - 1], [x + 0.4, y1 + 2], [x + 1.4, y1 - 1]], ICE, { I0: 0.78 }); } }, { grit: 0.04 });
  if (p.hit) for (let k = 0; k < 5; k++) pol(g, [[k * 3, gy + 1], [k * 3 + 1, gy - 3 - (k % 2) * 2], [k * 3 + 2, gy + 1]], ICE, { I0: 0.72 });
  if (p.sp) for (let k = 0; k < 7; k++) px(g, 2 + ((k * 7 + p.f * 3) % 40), 1 + ((k * 5 + p.f) % 12), ICE[5]);
  return up(g);
};

// ---------- 3. The Cinder Widow: a widow in burnt mourning black, standing tall. From the waist down her skirt splits
// into a spider of charcoal with a burning hourglass on its back. A cracked porcelain face under the veil ----------
const widow = a => { const p = P(a), W = 52, H = 46, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, rear = p.wind ? 2 : 0, lunge = p.hit ? -3 : 0, hot = p.P2 || p.sp;
  const cx = 19 + lunge, wy = 24 - rear + by;
  const LEGS = [[[23, 27], [13, 10], [7, gy]], [[28, 27], [37, 9], [44, gy]], [[31, 28], [45, 14], [50, gy]], // far
    [[22, 29], [8, 14], [1, gy]], [[24, 29], [17, 15], [14, gy]], [[27, 29], [33, 12], [37, gy]], [[30, 29], [42, 17], [47, gy]]]; // near
  const leg = (t, L, i, R) => { const st = Math.round(p.sw * (i % 2 ? 1 : -1)), up2 = i === 3 && p.hit ? -4 : 0;
    limb(t, [[L[0][0] + lunge, L[0][1] - rear + by, 1.1], [L[1][0] + lunge + up2, L[1][1] - rear + up2, 0.8], [L[2][0] + st + lunge + up2 * 2, gy - 0.4 + up2 * 2, 0.4]], R);
    px(t, L[1][0] + lunge + up2, L[1][1] - rear + up2 - 1, EMB[hot ? 4 : 3]); };
  part(g, t => LEGS.slice(0, 3).forEach((L, i) => leg(t, L, i, dk(CHAR, 0.2))));
  // the spider's body, with the burning hourglass
  part(g, t => { ell(t, 35 + lunge * 0.5, 26 - rear * 0.5 + by, 10, 7, CHAR, { I: 0.12 });
    const hx = 36 + lunge * 0.5, hy = 24 - rear * 0.5 + by; pol(t, [[hx - 3, hy - 2], [hx + 3, hy - 2], [hx + 0.5, hy + 1], [hx + 3, hy + 4], [hx - 3, hy + 4], [hx - 0.5, hy + 1]], EMB, { I0: hot ? 0.8 : 0.62 });
    for (const pts of [[[41, 21], [44, 25], [43, 29]], [[30, 22], [31, 26]]]) for (let i = 0; i < pts.length - 1; i++) ln(t, pts[i][0] + lunge * 0.5, pts[i][1] + by, pts[i + 1][0] + lunge * 0.5, pts[i + 1][1] + by, EMB[2]); }, { grit: 0.14, seed: 14 });
  part(g, t => LEGS.slice(3).forEach((L, i) => leg(t, L, i + 3, CHAR)), { after: t => tint(t, () => true, '#7a6a5a', 0.12) });
  // the veil streaming back
  part(g, t => { pol(t, [[cx - 4, wy - 22], [cx + 3, wy - 22], [cx + 10, wy - 12], [cx + 16, wy - 4], [cx + 12, wy - 5], [cx + 11, wy - 1], [cx + 7, wy - 6], [cx + 2, wy - 14]], VEIL, { I0: 0.5 }); }, { grit: 0.06 });
  // far arm
  const armN = p.wind ? [[cx - 3, wy - 13, 0.9], [cx - 6, wy - 19, 0.7], [cx - 8, wy - 25, 0.5]] : p.hit ? [[cx - 3, wy - 13, 0.9], [cx - 10, wy - 12, 0.7], [cx - 18, wy - 11, 0.5]] : [[cx - 3, wy - 13, 0.9], [cx - 8, wy - 8, 0.7], [cx - 12, wy - 3 + (p.f & 1), 0.5]];
  part(g, t => { limb(t, armN.map(([x, y, r]) => [x + 6, y, r]), dk(ASH, 0.5)); claws(t, armN[2][0] + 6, armN[2][1], -1, 0.6, 3, ASH[2], 3); });
  // the skirt: torn black, falling over where the legs join, smouldering at the hem
  part(g, t => { const hem = []; for (let k = 0; k <= 8; k++) hem.push([cx + 13 - k * 2.4, wy + 9 + (k % 2 ? -2 : 0) + ((k + p.f) % 4 === 0 ? 1 : 0)]);
    pol(t, [[cx - 3, wy - 1], [cx + 4, wy - 1], [cx + 13, wy + 9], ...hem.slice(1, -1), [cx - 6, wy + 9]], VEIL, { I0: 0.45, grad: (x, y) => -(y - wy) * 0.02 });
    for (const [x, y] of hem) px(t, Math.round(x), Math.round(y) - 1, (Math.round(x) + p.f) % 3 ? EMB[2] : EMB[3]); ln(t, cx, wy, cx - 2, wy + 7, VEIL[1]); ln(t, cx + 4, wy, cx + 6, wy + 7, VEIL[1]); }, { grit: 0.1, seed: 16 });
  // her body: a thin waist, a high black collar
  part(g, t => { pol(t, [[cx - 4, wy - 16], [cx + 4, wy - 16], [cx + 3, wy - 8], [cx + 2, wy], [cx - 2, wy], [cx - 3, wy - 8]], VEIL, { I0: 0.55 }); ln(t, cx, wy - 15, cx, wy - 1, VEIL[4]);
    for (let x = cx - 3; x <= cx + 3; x++) px(t, x, wy - 16, x % 2 ? ASH[4] : ASH[3]); }, { grit: 0.06 });
  // the head under the veil: a porcelain face, cracked, embers for eyes and a grin that goes too far
  const fx = cx - 1, fy = wy - 20 + (p.hit ? 1 : 0);
  part(g, t => { ell(t, fx + 1, fy, 4.6, 5, VEIL); ell(t, fx, fy + 0.5, 3.2, 3.8, ASH, { I: 0.22 }); });
  for (const ex of [fx - 2, fx + 1]) { sock(g, ex, fy - 1, OL, 2); sock(g, ex, fy, OL, 2); px(g, ex, fy - 1, EMB[5]); px(g, ex + 1, fy, EMB[2]); }
  ln(g, fx - 3, fy + 2, fx + 3, fy + 2, OL); px(g, fx - 3, fy + 1, OL); px(g, fx + 3, fy + 1, OL); for (let x = fx - 2; x <= fx + 2; x += 2) px(g, x, fy + 2, ASH[5]);
  if (p.hit || p.sp || p.P2) { ln(g, fx - 2, fy + 3, fx + 2, fy + 3, MEAT[1]); for (let x = fx - 1; x <= fx + 2; x += 2) px(g, x, fy + 3, ASH[4]); px(g, fx - 3, fy + 3, OL); px(g, fx + 3, fy + 3, OL); }
  ln(g, fx + 2, fy - 4, fx + 1, fy - 2, ASH[1]); ln(g, fx - 3, fy + 1, fx - 2, fy + 4, ASH[1]);
  // near arm: long, grey, clawed
  part(g, t => { limb(t, armN, ASH, { I: -0.2 }); claws(t, armN[2][0], armN[2][1], -1, p.wind ? -0.6 : 0.6, 4, ASH[4], 3); });
  sparks(g, cx + 6, cx + 26, 18 + by, hot ? 6 : 3, p.f, [EMB[3], EMB[4], EMB[2]], -1, 9);
  return up(g);
};

// ---------- 4. The Shiver Matriarch: a frozen mother crawling on her hands and knees, elbows and knees bent up like a spider's.
// A curtain of white hair hangs over her face to the ground, cold eyes shining through it; four spider legs have burst out
// of her back, and she carries her egg sac there, her young curled up inside ----------
const matriarch = a => { const p = P(a), W = 58, H = 38, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, rear = p.wind ? 3 : 0, lunge = p.hit ? -4 : 0, lit = p.P2 || p.sp, eyeC = lit ? '#e8ffff' : COLD;
  const CH = ['#0c1018', '#1a2230', '#2c3848', '#465668', '#6a7c8e', '#9cb0c0'], HAIR = ['#3c4452', '#6a7482', '#98a2ae', '#c4ccd4', '#e6ecf0'];
  const sy = 19 - rear + by, sx = 18 + lunge; // shoulders
  const SL = [[[23, 16], [9, 2], [2, gy]], [[26, 15], [19, 0], [24, gy]], [[32, 15], [42, 0], [45, gy]], [[35, 16], [52, 4], [56, gy]]];
  const sleg = (i) => { const L = SL[i], st = Math.round(p.sw * (i % 2 ? 1 : -1)), r2 = i === 0 ? rear * 2 : 0, ls = i === 0 && p.hit ? -4 : 0;
    return [[L[0][0] + lunge * 0.5, L[0][1] - rear + by, 1.3], [L[1][0] + lunge + ls, L[1][1] - r2, 0.9], [L[2][0] + st + lunge + ls * 2, gy - 0.4 - r2 * 2, 0.4]]; };
  const tips = (t, L) => { const [x, y] = L[1]; px(t, Math.round(x), Math.round(y) - 1, ICE[5]); px(t, Math.round(x) + 1, Math.round(y) - 2, ICE[4]); };
  // far spider legs
  part(g, t => { for (const i of [1, 2]) { const L = sleg(i); limb(t, L, dk(CH, 0.42)); tips(t, L); } });
  // far arm and leg, bent up like a spider's
  part(g, t => { limb(t, [[sx + 3, sy + 2, 1.3], [sx + 1, sy - 4, 1], [sx - 1, gy - 0.5, 0.8]], dk(WSKIN, 0.45)); limb(t, [[35, sy + 1, 1.6], [41, 11 - rear, 1.2], [44, gy - 0.5, 0.9]], dk(WSKIN, 0.45)); });
  // the body: long and starved, every rib and knuckle of the spine
  part(g, t => { pol(t, [[sx - 3, sy], [sx + 3, sy - 4], [30, 15 - rear + by], [37, 16 - rear + by], [38, 21 - rear + by], [30, 23 - rear + by], [sx + 4, 24 - rear + by], [sx - 2, sy + 4]], WSKIN, { I0: 0.5 });
    for (let k = 0; k < 4; k++) { const x = sx + 5 + k * 3; ln(t, x, 17 - rear + by, x - 1, 22 - rear + by, WSKIN[1]); px(t, x + 1, 17 - rear + by, WSKIN[5]); }
    for (let x = sx + 2; x <= 36; x += 2) px(t, x, 15 - rear + by + (x < 28 ? 0 : 0), WSKIN[5]); }, { grit: 0.08, seed: 20 });
  // the egg sac on her back, bound on with silk, her young curled inside it
  part(g, t => { ell(t, 30, 11 - rear + by, 7 + (p.sp ? 1 : 0), 5.4, ICE, { I: 0.06 });
    for (const [ex, ey] of [[27, 9], [31, 12], [34, 9], [29, 13]]) { tint(t, inE(ex + 0.5, ey + 0.5 - rear + by, 1.6, 1.3), '#0a1422', 0.62); if (lit) px(t, ex, ey - rear + by, COLD); }
    for (const x of [25, 35]) ln(t, x, 12 - rear + by, x + (x < 30 ? 1 : -1), 16 - rear + by, ICE[5]); }, { grit: 0.04, seed: 18 });
  // near spider legs, burst out through the skin of her back
  part(g, t => { for (const i of [0, 3]) { const L = sleg(i); limb(t, L, CH); tips(t, L); px(t, Math.round(L[0][0]), Math.round(L[0][1]) + 1, MEAT[2]); px(t, Math.round(L[0][0]) + 1, Math.round(L[0][1]) + 1, MEAT[1]); } });
  // near leg, knee high
  part(g, t => { limb(t, [[36, sy + 2, 1.8], [44, 12 - rear, 1.3], [47, gy - 0.5, 1]], WSKIN); ln(t, 47, gy, 49, gy, WSKIN[4]); px(t, 44, 11 - rear, WSKIN[5]); });
  // the head, held low and forward on a stretched neck; long white hair hangs round it to the ground
  const hx = Math.max(6, sx - 10 + (p.hit ? -1 : 0)), hy = sy + 2 + (p.wind ? -2 : 0), hb = gy - (p.wind ? 2 : 0);
  part(g, t => { for (let i = 0; i < 9; i++) { const x = hx - 5 + i + (i > 3 ? 1 : 0), sw2 = Math.round(Math.sin(x * 1.3 + p.f * 1.2) * 0.8) + (i < 2 ? -1 : i > 6 ? 1 : 0), y1 = Math.min(hb, hy + 6 + [9, 6, 11, 8, 10, 7, 12, 5, 8][i]);
    ln(t, x, hy - 3, x + sw2, y1, HAIR[[3, 1, 4, 2, 3, 1, 4, 2, 1][i]]); } }, { ol: '#0a0c12' });
  part(g, t => { limb(t, [[sx - 1, sy + 1, 1.5], [hx + 5, hy - 2, 1.2], [hx + 2, hy - 1, 1.1]], WSKIN); ell(t, hx, hy, 4, 4.6, WSKIN, { I: 0.16 }); for (let x = hx - 3; x <= hx + 3; x++) px(t, x, hy - 4, HAIR[3 + (x & 1)]); });
  // the face: gaunt, six cold eyes, the mouth hanging open on needles
  for (const ex of [hx - 3, hx + 1]) { sock(g, ex, hy - 1, OL, 2); sock(g, ex, hy, OL, 2); sock(g, ex, hy - 1, eyeC, 2); px(g, ex + (ex < hx ? 0 : 1), hy, lit ? '#5a8a90' : '#2a3a40'); }
  for (const [ex, ey] of [[hx - 2, hy - 3], [hx + 1, hy - 3], [hx - 4, hy - 2], [hx + 3, hy - 2]]) { px(g, ex, ey, eyeC); }
  const mo = p.hit || p.sp ? 3 : p.wind ? 2 : 1; for (let y = hy + 2; y < hy + 2 + mo + 1; y++) sock(g, hx - 2, y, y === hy + 2 ? OL : MEAT[1], 4);
  for (let x = hx - 2; x <= hx + 1; x++) { px(g, x, hy + 2, x % 2 ? ICE[5] : OL); if (mo > 1) px(g, x, hy + 2 + mo, x % 2 ? OL : ICE[4]); } ln(g, hx - 3, hy + 1, hx - 3, hy + 3, WSKIN[2]); ln(g, hx + 2, hy + 1, hx + 2, hy + 3, WSKIN[2]);
  // near arm, elbow bent up, the hand clawing the ground ahead of her
  part(g, t => { limb(t, [[sx, sy + 2, 1.5], [sx - 3, sy - 6 - rear, 1.1], [sx - 5 + lunge * 0.5, gy - 0.5, 0.8]], WSKIN); claws(t, sx - 5 + lunge * 0.5, gy, -1, 0, 3, WSKIN[4], 3); px(t, sx - 3, sy - 7 - rear, WSKIN[5]); });
  // her young scuttling about
  for (let k = 0; k < (p.sp ? 5 : 3); k++) { const x = 3 + ((k * 13 + p.f * 3) % 50), y = gy - (k % 2); px(g, x, y, CH[3]); px(g, x + 1, y, CH[3]); px(g, x - 1, y + 1, CH[2]); px(g, x + 2, y + 1, CH[2]); px(g, x, y - 1, COLD); }
  return up(g);
};


// ---------- 5. Ashwing, the Burnt Bride: a bride burned at the altar, hanging in the air with her arms flung wide.
// Her neck is broken; her head lolls on her shoulder. The veil has burned into two great black wings, and the hem of her
// gown is still burning ----------
const bride = a => { const p = P(a), W = 52, H = 46, g = new PG(W, H), cx = 25, bob = [0, 1, 2, 1][(p.f + (a.pose || 0)) % 4] - 1, hot = p.P2 || p.sp;
  const flap = p.wind ? -3 : p.hit ? 3 : [-2, 0, 2, 0][p.f], eyeC = hot ? EMB[5] : EMB[4];
  const wing = (t, s, R) => { const sx = cx + s * 2, sy = 12 + bob, tx = cx + s * 25, ty = 1 + flap, N = 7, pts = [[sx, sy], [cx + s * 12, ty - 1], [tx, ty]];
    const lo = k => { const u = k / N; return [tx + (sx + s * 3 - tx) * u, ty + 3 + (sy + 14 - ty - 3) * u + (k % 2 ? 5 : 0)]; };
    for (let k = 0; k <= N; k++) pts.push(lo(k)); pol(t, pts, R, { I0: 0.4 }); for (let k = 2; k < N; k += 2) { const [bx, byy] = lo(k); ln(t, Math.round(bx), Math.round(byy) - 2, Math.round(sx + (bx - sx) * 0.35), Math.round(sy + (byy - sy) * 0.35), R[4]); }
    for (let k = 1; k < N; k += 2) { const [bx, byy] = lo(k); ln(t, Math.round(bx), Math.round(byy) - 1, Math.round(sx + (bx - sx) * 0.3), Math.round(sy + (byy - sy) * 0.3), R[2]); px(t, Math.round(bx), Math.round(byy) - 1, EMB[3]); px(t, Math.round(bx), Math.round(byy) - 2, EMB[2]); }
    for (let k = 0; k < 3; k++) { const x = Math.round(sx + (tx - sx) * (0.45 + k * 0.16)), y = Math.round(sy + (ty - sy) * (0.45 + k * 0.16)) + 6; if (t.get(x, y)) { t.d[y * t.w + x] = null; if (t.get(x + 1, y)) t.d[y * t.w + x + 1] = null; } } limb(t, [[sx, sy, 0.9], [cx + s * 12, ty, 0.7], [tx, ty + 1, 0.4]], dk(BONE, 0.3)); };
  part(g, t => wing(t, 1, dk(CHAR, 0.05)), { grit: 0.1 }); part(g, t => wing(t, -1, CHAR), { grit: 0.1, seed: 5 });
  // the gown: once white, burnt black from the hem up, the hem still alight
  part(g, t => { const hem = []; for (let k = 0; k <= 8; k++) hem.push([cx + 8 - k * 2, 39 + bob + (k % 2 ? -3 : 0) + ((k + p.f) % 3 === 0 ? 1 : 0)]);
    pol(t, [[cx - 3, 13 + bob], [cx + 3, 13 + bob], [cx + 2, 20 + bob], [cx + 8, 39 + bob], ...hem.slice(1, -1), [cx - 8, 39 + bob], [cx - 2, 20 + bob]], IVORY, { I0: 0.62, grad: (x, y) => -Math.max(0, (y - 22 - bob) * 0.055) });
    for (let x = cx - 3; x <= cx + 3; x++) px(t, x, 19 + bob, IVORY[2]); ln(t, cx - 1, 20 + bob, cx - 4, 34 + bob, IVORY[2]); ln(t, cx + 2, 20 + bob, cx + 5, 34 + bob, IVORY[2]);
    tint(t, inE(cx + 1, 16 + bob, 1.4, 1.6), MEAT[1], 0.6); }, { grit: 0.12, seed: 21 });
  for (let k = 0; k <= 8; k++) { const x = cx + 8 - k * 2, y = 38 + bob + (k % 2 ? -3 : 0); fire(g, x, y + 2, 2 + ((k + p.f) % 3) + (hot ? 1 : 0), p.f + k, 0.6); }
  // arms flung out wide, black to the elbow
  const hL = p.wind ? [cx - 12, 1 + bob] : p.hit ? [cx - 17, 17 + bob] : [cx - 14, 11 + bob + (p.f & 1)], hR = p.wind ? [cx + 12, 1 + bob] : [cx + 14, 11 + bob - (p.f & 1)];
  const arm = (t, h, R, S) => { const sx = cx + Math.sign(h[0] - cx) * 2, el = [(sx + h[0]) / 2, (14 + bob + h[1]) / 2 + 1]; limb(t, [[el[0], el[1], 0.7], [h[0], h[1], 0.5]], R); limb(t, [[sx, 14 + bob, 1.1], [el[0], el[1], 0.9]], S); const d = Math.sign(h[0] - cx); claws(t, h[0], h[1], d, 0.5, 3, R[4], 3); };
  part(g, t => arm(t, hR, dk(CHAR, 0.05), dk(IVORY, 0.3)));
  part(g, t => arm(t, hL, CHAR, IVORY));
  // the burnt bouquet, still clutched
  if (!p.wind) { for (let k = 0; k < 3; k++) ln(g, hL[0] - 1 + k, hL[1] + 1, hL[0] - 2 + k * 1, hL[1] + 4, '#2a1c10'); for (const [dx, c] of [[-2, '#4a1010'], [-1, EMB[2]], [0, '#2a0c0c'], [1, EMB[1]]]) px(g, hL[0] + dx, hL[1] + 5, c); }
  // the head, lolling on her shoulder: a blackened skull in the veil, a crown of burnt roses
  const hx = cx - 3, hy = 9 + bob + (p.hit ? 1 : 0);
  part(g, t => { pol(t, [[hx - 3, hy - 4], [hx + 4, hy - 5], [hx + 8, hy + 6], [hx + 5, hy + 8], [hx, hy + 5]], ASH, { I0: 0.6 }); ell(t, hx, hy, 4.2, 4.4, BONE, { I: 0.02 }); tint(t, inE(hx + 2.5, hy + 1, 2.6, 3.6), '#000000', 0.55); tint(t, inE(hx - 2, hy - 3, 2.4, 1.4), '#000000', 0.4); for (const [dx, l] of [[3, 9], [4, 12], [5, 8], [2, 6]]) ln(t, hx + dx, hy - 2, hx + dx + 1, hy - 2 + l, CHAR[1 + (dx % 2)]); }, { grit: 0.08 });
  for (const ex of [hx - 2, hx + 1]) { sock(g, ex - (ex > hx ? 0 : 1), hy - 1 + (ex > hx ? 1 : 0), OL, 3); sock(g, ex - (ex > hx ? 0 : 1), hy + (ex > hx ? 1 : 0), OL, 3); px(g, ex, hy - 1 + (ex > hx ? 1 : 0), eyeC); } px(g, hx, hy + 1, OL);
  for (let x = hx - 2; x <= hx + 2; x++) px(g, x, hy + 2 + (x > hx ? 1 : 0), x % 2 ? BONE[4] : OL); if (p.hit || p.sp) for (let x = hx - 2; x <= hx + 2; x++) px(g, x, hy + 3 + (x > hx ? 1 : 0), x % 2 ? OL : BONE[3]);
  for (const [dx, c] of [[-3, ROSE[1]], [-1, EMB[2]], [1, ROSE[2]], [3, EMB[1]]]) { px(g, hx + dx, hy - 4 - (dx > 0 ? 1 : 0), c); px(g, hx + dx + 1, hy - 4 - (dx > 0 ? 1 : 0), mix(c, '#000000', 0.3)); }
  sparks(g, cx - 12, cx + 12, 40 + bob, hot ? 7 : 4, p.f, [EMB[3], EMB[4], EMB[2]], -1, 11);
  return up(g);
};

// ---------- 6. The Frostbitten Carrion: a vulture the size of a barn, frozen dead and still flying. Its head is a bare skull
// with one cold eye; its wings are rags of frozen feathers; and in its talons it carries its last meal, a frozen man ----------
const carrion = a => { const p = P(a), W = 56, H = 46, g = new PG(W, H), cx = 30, bob = [0, 1, 2, 1][(p.f + (a.pose || 0)) % 4] - 1, eyeC = p.P2 || p.sp ? '#e8ffff' : COLD;
  const flap = p.wind ? -4 : p.hit ? 3 : [-2, 0, 2, 0][p.f];
  const wing = (t, s, R) => { const sx = cx + s * 2, sy = 11 + bob, ex = cx + s * 12, ey = 3 + flap * 0.5 + bob, tx = cx + s * 25, ty = 1 + flap;
    const fe = []; for (let k = 0; k < 8; k++) { const u = k / 7, bx = sx + (tx - sx) * (0.15 + u * 0.85), byy = (u < 0.45 ? sy + (ey - sy) * (u / 0.45) : ey + (ty - ey) * ((u - 0.45) / 0.55)), len = 9 - Math.abs(k - 4) * 0.6 - (k === 5 ? 3 : 0), ang = Math.PI / 2 + s * (0.1 + u * 0.5); fe.push([bx, byy, bx + Math.cos(ang) * len, byy + Math.sin(ang) * len]); }
    pol(t, [[sx, sy], [ex, ey], [tx, ty], [tx - s * 4, ty + 4], [ex, ey + 6], [sx, sy + 8]], R, { I0: 0.48 });
    for (const [x0, y0, x1, y1] of fe) { pol(t, [[x0 - 1.3, y0], [x0 + 1.5, y0], [x1, y1]], R, { I0: 0.5 }); ln(t, Math.round(x0), Math.round(y0) + 1, Math.round((x0 * 2 + x1) / 3), Math.round((y0 * 2 + y1) / 3), R[1]); }
    // frost on the leading edge, icicles off the feather tips
    for (let k = 0; k <= 10; k++) { const u = k / 10, x = Math.round(u < 0.5 ? sx + (ex - sx) * u * 2 : ex + (tx - ex) * (u - 0.5) * 2), y = Math.round(u < 0.5 ? sy + (ey - sy) * u * 2 : ey + (ty - ey) * (u - 0.5) * 2); px(t, x, y, ICE[5]); px(t, x, y + 1, ICE[3]); }
    for (const [x0, y0, x1, y1] of fe) if (hsh(Math.round(x1), 3, s + 2) < 0.65) ln(t, Math.round(x1), Math.round(y1) + 1, Math.round(x1), Math.round(y1) + 2, ICE[5]); };
  part(g, t => wing(t, 1, dk(SLATE, 0.2)), { grit: 0.1 });
  // the frozen man, carried by the shoulders, hanging limp
  const mx = cx + 1, my = 25 + bob + (p.hit ? -1 : 0), sw = p.sw * 0.5, RAG = dk(SACK, 0.25), SK = WSKIN;
  part(g, t => { limb(t, [[mx + 1.5, my + 8, 1.2], [mx + 2 + sw, my + 13, 1], [mx + 2 + sw * 2, my + 18, 0.8]], dk(SK, 0.35));
    limb(t, [[mx - 1.5, my + 8, 1.2], [mx - 2 + sw, my + 13, 1], [mx - 2 + sw * 2, my + 18, 0.8]], dk(SK, 0.12));
    pol(t, [[mx - 3, my], [mx + 3, my], [mx + 2.5, my + 8], [mx - 2.5, my + 8]], SK, { I0: 0.5 }); for (let k = 0; k < 3; k++) ln(t, mx - 2, my + 2 + k * 2, mx + 2, my + 2 + k * 2, SK[2]);
    pol(t, [[mx - 3, my + 7], [mx + 3, my + 7], [mx + 3, my + 10], [mx + 1, my + 9], [mx - 1, my + 11], [mx - 3, my + 9]], RAG, { I0: 0.45 });
    limb(t, [[mx + 3.5, my + 1, 0.9], [mx + 5 + sw, my + 6, 0.7], [mx + 5 + sw, my + 11, 0.6]], dk(SK, 0.3)); limb(t, [[mx - 3.5, my + 1, 0.9], [mx - 5 + sw, my + 6, 0.7], [mx - 5 + sw, my + 11, 0.6]], SK);
    claws(t, Math.round(mx - 5 + sw), my + 11, 0, 1, 3, SK[4], 2);
    ell(t, mx - 0.5, my + 1.5, 2.3, 2.4, SK, { I: 0.1 }); for (const [dx, l] of [[-2, 3], [-1, 4], [0, 4], [1, 3]]) ln(t, mx + dx, my - 1, mx + dx, my - 1 + l, CHAR[2 + (dx & 1)]); }, { grit: 0.06, seed: 22 });
  for (const x of [mx - 2, mx + 1]) px(g, x, my + 3, OL); for (const x of [mx - 5, mx + 5]) px(g, x, my + 12, ICE[5]); px(g, mx - 1, my + 4, ICE[5]);
  // the body: hunched, frost-white down at the breast
  part(g, t => { ell(t, cx + 1, 15 + bob, 6.5, 9, SLATE); tint(t, inE(cx - 1, 18 + bob, 3.6, 5.6), ICE[3], 0.35);
    for (let k = 0; k < 6; k++) { const x = cx - 3 + (k % 3) * 2, y = 14 + bob + Math.floor(k / 3) * 4 + (k % 2); px(t, x, y, ICE[4]); } }, { grit: 0.1, seed: 24 });
  // talons sunk into his shoulders
  part(g, t => { for (const dx of [-2, 2]) { limb(t, [[cx + dx, 22 + bob, 0.8], [mx + dx * 1.5, my - 1, 0.6]], dk(BONE, 0.45)); claws(t, Math.round(mx + dx * 1.5), my - 1, 0, 1, 3, dk(BONE, 0.3)[4], 2); } });
  part(g, t => wing(t, -1, SLATE), { grit: 0.1, seed: 26 });
  // the bare neck and the skull, thrust forward and down, the long beak gaping
  const hx = cx - 12 + (p.hit ? -3 : 0), hy = 16 + bob + (p.wind ? -3 : p.hit ? 2 : 0), gape = p.hit || p.sp ? 2 : 0;
  part(g, t => { limb(t, [[cx - 3, 10 + bob, 1.4], [cx - 7, 9 + bob, 1.2], [hx + 3, hy - 1, 1]], CORPSE, { I: 0.05 }); for (let k = 0; k < 4; k++) px(t, cx - 4 - k * 2, 9 + bob + Math.round(k * (hy - 10 - bob) / 4), CORPSE[1]);
    ell(t, hx, hy, 4, 3.6, BONE); pol(t, [[hx - 3, hy - 1.5], [hx - 13, hy + 3], [hx - 3, hy + 1.5]], BONE, { I0: 0.6 }); pol(t, [[hx - 3, hy + 1.5 + gape], [hx - 10, hy + 4 + gape * 1.5], [hx - 2, hy + 3]], BONE, { I0: 0.35 });
    // a ruff of frozen feathers at the base of the neck
    for (let k = 0; k < 5; k++) pol(t, [[cx - 5 + k * 2, 8 + bob], [cx - 4 + k * 2, 14 + bob], [cx - 3 + k * 2, 8 + bob]], SLATE, { I0: 0.5 }); }, { grit: 0.06 });
  sock(g, hx - 2, hy - 1, OL, 3); sock(g, hx - 2, hy, OL, 3); px(g, hx - 1, hy - 1, eyeC); px(g, hx + 2, hy + 1, BONE[1]);
  ln(g, hx - 7, hy + 1, hx - 9, hy + 2, BONE[1]); ln(g, hx - 6, hy + 3 + gape, hx - 6, hy + 5 + gape, ICE[5]); px(g, hx - 10, hy + 4 + gape, ICE[5]);
  if (p.sp) for (let k = 0; k < 8; k++) px(g, 3 + ((k * 11 + p.f * 4) % 48), 30 + ((k * 3 + p.f) % 14), ICE[4 + (k & 1)]);
  return up(g);
};

// ---------- 7. The Hollow Harvest: a scarecrow far too tall and thin, stalking on stick legs. The stake it hung on is still roped
// to its back. Its head is a rotting gourd with a face cut into it and a light inside; its coat hangs open on a cage of sticks
// with something wet in it, and it carries a sickle in each hand ----------
const harvest = a => { const p = P(a), W = 42, H = 50, g = new PG(W, H), gy = H - 1, cx = 20, by = p.s > 1 ? 1 : 0, sway = p.sw, lit = p.P2 || p.sp;
  const COAT = ['#0e0a08', '#1c140e', '#2c2016', '#3e2e1e', '#544028', '#6a5434'], WOOD = ['#140e08', '#2a1c10', '#44301a', '#604626', '#7c5e36', '#987846'];
  const straw = (t, x, y, dir, n = 3) => { for (let k = 0; k < n; k++) ln(t, x, y, x + dir * (1 + k), y + k, STRAW[1 + (k % 3)]); };
  // a sickle: short handle, the blade curving round in a hook
  const sickle = (t, x, y, ang) => { const c = Math.cos(ang), s = Math.sin(ang), hx = x + c * 3, hy = y + s * 3; limb(t, [[x, y, 0.6], [hx, hy, 0.6]], WOOD);
    let px0 = hx, py0 = hy; for (let k = 1; k <= 8; k++) { const an = ang - k * 0.42, r = 1.15, nx = px0 + Math.cos(an) * r, ny = py0 + Math.sin(an) * r; ln(t, Math.round(px0), Math.round(py0), Math.round(nx), Math.round(ny), k < 3 ? IRON[3] : IRON[5]); px0 = nx; py0 = ny; } };
  const nA = p.wind ? [[14, 15 + by, 1.1], [9, 9, 0.9], [7, 2, 0.7]] : p.hit ? [[14, 15 + by, 1.1], [8, 20, 0.9], [1, 25, 0.7]] : [[14, 15 + by, 1.1], [7, 21 + by, 0.9], [5, 29 + by + (p.f & 1), 0.7]];
  const fA = p.wind ? [[26, 15 + by, 1.1], [31, 9, 0.9], [33, 2, 0.7]] : [[26, 15 + by, 1.1], [32, 21 + by, 0.9], [34, 29 + by - (p.f & 1), 0.7]];
  // the stake it hung on, still roped to its back
  part(g, t => { limb(t, [[25, 0 + by, 1.2], [23, 30, 1.2]], WOOD); ln(t, 22, 1 + by, 28, 0 + by, WOOD[3]); }, { grit: 0.1 });
  // far arm and its sickle
  part(g, t => { limb(t, fA, dk(COAT, 0.4)); straw(t, fA[2][0], fA[2][1], 1); sickle(t, fA[2][0], fA[2][1], p.wind ? -1.4 : 1.4); });
  // legs: long sticks wrapped in rag
  part(g, t => { limb(t, [[cx + 2, 33, 1.1], [cx + 4 - sway * 0.5, 41, 0.9], [cx + 3 - sway, gy - 0.5, 0.8]], dk(WOOD, 0.3)); limb(t, [[cx - 2, 33, 1.1], [cx - 4 + sway * 0.5, 41, 0.9], [cx - 3 + sway, gy - 0.5, 0.8]], WOOD);
    for (const y of [36, 42]) ln(t, cx - 5, y, cx - 2, y + 1, COAT[3]); straw(t, cx - 3 + sway, gy, -1); straw(t, cx + 3 - sway, gy, 1); });
  // the coat: hunched shoulders, hanging open, tattered to the knee
  part(g, t => { const hem = []; for (let k = 0; k <= 7; k++) hem.push([cx + 9 - k * 2.6, 37 + (k % 2 ? -3 : 0) + ((k + p.f) % 4 === 0 ? 1 : 0)]);
    pol(t, [[cx - 6, 15 + by], [cx - 3, 12 + by], [cx + 3, 12 + by], [cx + 6, 15 + by], [cx + 5, 27], [cx + 9, 37], ...hem.slice(1, -1), [cx - 9, 37], [cx - 5, 27]], COAT, { I0: 0.46 });
    for (let y = 17 + by; y <= 30 + by; y++) { const w = 2.6 - Math.abs(y - 23.5 - by) * 0.18; for (let x = Math.round(cx - w); x <= Math.round(cx + w); x++) t.set(x, y, '#0a0606'); }
    tint(t, inE(cx, 24 + by, 1.8, 2.2), MEAT[2], 0.9); px(t, cx - 1, 23 + by, MEAT[4]); for (let i = 1; i <= 3; i++) px(t, cx, 26 + by + i, i === 3 ? MEAT[3] : MEAT[1]);
    for (let k = 0; k < 5; k++) { const y = 18 + by + k * 2.6; ln(t, cx - 3, Math.round(y), cx + 3, Math.round(y) + 1, WOOD[3]); }
    ln(t, cx - 6, 31 + by, cx + 6, 31 + by, STRAW[0]); straw(t, cx - 8, 32, -1); straw(t, cx + 8, 31, 1); straw(t, cx - 7, 16 + by, -1, 2); }, { grit: 0.12, seed: 27 });
  // a crow on its shoulder
  part(g, t => { ell(t, cx + 6, 11 + by, 2, 1.5, CLOTH); ell(t, cx + 5, 9 + by, 1.2, 1.2, CLOTH); px(t, cx + 3, 9 + by, BONE[2]); ln(t, cx + 8, 12 + by, cx + 9, 14 + by, CLOTH[3]); });
  px(g, cx + 5, 9 + by, lit ? RED : '#c8c0a0');
  // the noose it hung by, still round its neck
  part(g, t => { ln(t, cx - 6, 13 + by, cx + 2, 13 + by, STRAW[1]); ell(t, cx + 2, 14 + by, 1.3, 1.3, STRAW); limb(t, [[cx + 2, 15 + by, 0.6], [cx + 3, 21 + by, 0.5]], STRAW); });
  // the head: a big rotting gourd, leaning forward, the top caved in; eyes and a jagged grin cut into it, lit from inside
  const hx = cx - 3 + (p.hit ? -2 : 0), hy = 7 + by + (p.hit ? 2 : 0), glow = lit ? 5 : 4;
  part(g, t => { ell(t, hx, hy, 6.6, 5.8, GOURD); for (const dx of [-4, -1, 2, 5]) ln(t, hx + dx, hy - 5, hx + dx + Math.sign(dx) , hy + 5, GOURD[1]);
    tint(t, inE(hx + 2, hy - 5, 3.4, 1.8), '#000000', 0.55); tint(t, inE(hx + 4, hy + 2, 2.4, 2.4), '#2a3010', 0.55); tint(t, inE(hx - 4, hy + 3, 1.6, 1.4), '#2a3010', 0.4); limb(t, [[hx + 1, hy - 6, 0.7], [hx + 3, hy - 9, 0.5]], VINE); }, { grit: 0.1, seed: 29 });
  for (const ex of [hx - 5, hx + 1]) { sock(g, ex, hy - 3, OL, 3); sock(g, ex, hy - 2, OL, 3); sock(g, ex, hy - 1, OL, 3); sock(g, ex + 1, hy - 2, EMB[glow - 1], 2); px(g, ex + 1, hy - 1, EMB[glow]); px(g, ex + 2, hy - 1, EMB[glow - 1]); }
  const mo = p.hit || p.sp ? 3 : 2; for (let x = hx - 5; x <= hx + 4; x++) for (let y = hy + 1; y <= hy + 1 + mo; y++) { const tooth = (y === hy + 1 && (x + 9) % 2 === 0) || (y === hy + 1 + mo && (x + 9) % 2 === 1); g.set(x, y, tooth ? GOURD[3] : y === hy + 1 + mo ? EMB[glow - 2] : EMB[glow - 1 - ((x + y) & 1)]); }
  for (const x of [hx - 6, hx + 5]) px(g, x, hy + 1, OL); ln(g, hx - 5, hy + 2 + mo, hx + 4, hy + 2 + mo, OL);
  // near arm and its sickle
  part(g, t => { limb(t, nA, COAT); straw(t, nA[2][0], nA[2][1], -1); sickle(t, nA[2][0], nA[2][1], p.wind ? -1.8 : p.hit ? 2.8 : 1.8); });
  if (p.sp) for (let k = 0; k < 5; k++) { const x = 2 + ((k * 9 + p.f * 3) % 36), y = 2 + ((k * 7 + p.f * 2) % 12); ln(g, x - 1, y, x + 1, y, OL); px(g, x, y + 1, OL); px(g, x - 2, y - 1, OL); px(g, x + 2, y - 1, OL); }
  return up(g);
};


// ---------- 8. Rotgullet: a drowned toad as big as a hut, squatting upright on its haunches. Its belly hangs to the ground,
// split down the middle into a second mouth; its real mouth is still chewing on someone, an arm hanging out of it ----------
const rotgullet = a => { const p = P(a), W = 46, H = 42, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, sq = p.wind ? 2 : 0, lunge = p.hit ? -3 : 0, eyeC = p.P2 || p.sp ? RED : MILK;
  const open = p.hit ? 4 : p.sp ? 3 : 1 + (p.f === 2 ? 1 : 0), bm = p.hit || p.sp ? 3 : 1 + (p.f & 1);
  // the far haunch and foot
  part(g, t => { ell(t, 33, 31 + sq, 7, 6.5, dk(TOAD, 0.4)); ell(t, 36, gy - 0.6, 5.5, 1.4, dk(TOAD, 0.4)); }, { grit: 0.1 });
  // the far arm, propping
  part(g, t => { limb(t, [[23 + lunge, 18 + sq + by, 1.6], [20 + lunge, 26, 1.2], [19 + lunge, gy - 0.5, 1]], dk(TOAD, 0.4)); claws(t, 19 + lunge, gy, -1, 0, 3, dk(TOAD, 0.3)[4], 2); });
  // the body: a fat sack sitting up, the belly sagging
  part(g, t => { ell(t, 25 + lunge * 0.5, 22 + sq * 0.5 + by, 13, 11 + (p.sp ? 1 : 0), TOAD); ell(t, 21 + lunge * 0.6, 30 + by, 10, 9.5, TOAD, { I: 0.02 });
    tint(t, inE(19 + lunge * 0.6, 30 + by, 7.5, 9), BELLY[2], 0.55);
    for (const [bx, byy, r] of [[30, 13, 1.4], [35, 19, 1.8], [33, 26, 1.2], [26, 12, 1], [37, 24, 1]]) ell(t, bx + lunge * 0.5, byy + by, r, r, BOIL);
    tint(t, inE(33, 17 + by, 4, 3), '#2e3418', 0.4); tint(t, inE(29, 28 + by, 3, 3), '#3a1838', 0.35); }, { grit: 0.15, seed: 30 });
  // the belly mouth, split from the breastbone to the ground
  const bx = 19 + lunge * 0.6, b0 = 23 + by, b1 = 37;
  for (let y = b0; y <= b1; y++) { const k = Math.sin(((y - b0) / (b1 - b0)) * Math.PI), w = Math.round(bm * k); for (let x = bx - w; x <= bx + w; x++) g.set(x, y, Math.abs(x - bx) === w ? MEAT[2] : MEAT[(x + y) & 1 ? 0 : 1]); }
  for (let y = b0 + 1; y <= b1 - 1; y += 2) { const k = Math.sin(((y - b0) / (b1 - b0)) * Math.PI), w = Math.round(bm * k); if (w >= 1) { px(g, bx - w + 1, y, BONE[5]); px(g, bx + w - 1, y + 1, BONE[4]); } }
  // the near haunch and webbed foot
  part(g, t => { ell(t, 31 + lunge * 0.3, 33 + sq, 7.5, 6.5, TOAD); ell(t, 29, gy - 0.6, 6, 1.5, TOAD); for (const x of [23, 26]) px(t, x, gy, TOAD[4]); }, { grit: 0.12, seed: 32 });
  // the near arm: thin, too long, the fingers splayed
  part(g, t => { limb(t, [[18 + lunge, 18 + sq + by, 1.7], [12 + lunge, 26, 1.3], [11 + lunge * 1.5, gy - 0.5, 1]], TOAD); claws(t, 11 + lunge * 1.5, gy, -1, 0, 4, TOAD[4], 3); px(t, 12 + lunge, 25, TOAD[5]); });
  // the head: wide and flat, the eyes bulging on top, the mouth right across, and an arm hanging out of it
  const hx = 18 + lunge, hy = 10 + sq + by + (p.hit ? 1 : 0);
  part(g, t => { ell(t, hx, hy, 11, 5.4 + open * 0.3, TOAD, { I: 0.06 }); ell(t, hx - 5, hy - 5, 2.6, 2.4, TOAD); ell(t, hx + 3, hy - 6, 2.6, 2.4, TOAD); }, { grit: 0.1, seed: 34 });
  for (const ex of [hx - 5, hx + 3]) { sock(g, ex - 1, hy - 6, OL, 3); sock(g, ex - 1, hy - 5, OL, 3); sock(g, ex - 1, hy - 6, eyeC, 2); px(g, ex, hy - 5, p.P2 || p.sp ? '#7a0c0c' : '#2a2a22'); }
  const m0 = hx - 11, m1 = hx + 7, my = hy + 1;
  for (let x = m0; x <= m1; x++) { const k = Math.min(1, (m1 - x) / 5), h = Math.round(open * k); for (let y = my - Math.floor(h / 2); y <= my + Math.ceil(h / 2); y++) g.set(x, y, y === my - Math.floor(h / 2) ? MEAT[2] : MEAT[(x + y) % 3 ? 0 : 1]); px(g, x, my + Math.ceil(h / 2) + 1, OL); }
  for (let x = m0 + 1; x <= m1 - 2; x += 2) px(g, x, my - Math.floor(open * Math.min(1, (m1 - x) / 5) / 2), BONE[4]);
  // the arm it is eating
  part(g, t => { limb(t, [[m0 + 3, my, 0.9], [m0 + 1, my + 5 + (p.f & 1), 0.8], [m0 + 1, my + 10 + (p.f & 1), 0.7]], PALE); const yy = my + 10 + (p.f & 1); claws(t, m0 + 1, yy, 0, 1, 3, PALE[4], 2); px(t, m0 + 2, my + 1, MEAT[2]); px(t, m0 + 1, my + 4, MEAT[1]); });
  if (p.hit) { ln(g, m0, my, 0, my + 3, MEAT[3]); ln(g, m0, my + 1, 0, my + 4, MEAT[2]); }
  // drool and flies
  for (const [x, l] of [[m0 + 6, 2 + (p.f & 1)], [m0 + 11, 3 - (p.f & 1)]]) for (let i = 1; i <= l; i++) px(g, x, my + 1 + i, i === l ? BOIL[4] : BOIL[2]);
  for (let k = 0; k < 6; k++) { const x = 6 + ((k * 9 + p.f * 3) % 34), y = 1 + ((k * 5 + p.f * 2) % 6); px(g, x, y, OL); }
  return up(g);
};

// ---------- 9. The Thornbound Knight: a knight the briars took and wore. A hulking suit of rusted armour, split open;
// a mane of thorned vines bursts out of its back and lashes the air. One green eye burns in the slit of a crown of thorns ----------
const thornKnight = a => { const p = P(a), W = 48, H = 46, g = new PG(W, H), gy = H - 1, cx = 22, by = p.s > 1 ? 1 : 0, lit = p.P2 || p.sp, eyeC = lit ? '#e0ff80' : '#9ee050';
  const ARM = ['#0c0b0c', '#1a1718', '#2a2526', '#3e3636', '#564c4a', '#74665e'];
  const vine = (t, pts, w0, R) => { for (let i = 0; i < pts.length - 1; i++) cap(t, pts[i][0], pts[i][1], w0 * (1 - i / pts.length), pts[i + 1][0], pts[i + 1][1], w0 * (1 - (i + 1) / pts.length), R); };
  const spikes = (t, pts, n, s) => { for (let k = 0; k < n; k++) { const i = Math.floor(hsh(k, s, 3) * (pts.length - 1)), u = hsh(k, s, 5), x = Math.round(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u), y = Math.round(pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u), d = k % 2 ? 1 : -1; px(t, x + d, y - 1, '#b8a678'); px(t, x + d * 2, y - 2, '#d4c494'); } };
  const wv = [0, 1, 0, -1][p.f] + (p.wind ? -2 : p.hit ? 2 : 0);
  // the mane of briars bursting from its back
  const V = [[[28, 12], [32, 4], [29, -1 + wv], [24, 1 + wv]], [[30, 12], [37, 5], [42, 0 + wv], [45, 4 + wv]], [[31, 15], [40, 12], [46, 15 + wv], [45, 21]], [[29, 18], [36, 22], [41, 28 + wv], [38, 33]], [[27, 11], [26, 3], [21, 0 + wv]]];
  part(g, t => { V.forEach((pts, i) => { const q = pts.map(([x, y]) => [x, y + by]); vine(t, q, 1.3, i % 2 ? dk(VINE, 0.1) : VINE); spikes(t, q, 7, i + 3); }); for (const [x, y] of [[29, 0], [45, 15]]) { px(t, x, y + wv + by, ROSE[3]); px(t, x + 1, y + wv + by, ROSE[2]); px(t, x, y + 1 + wv + by, ROSE[1]); px(t, x + 1, y + 1 + wv + by, ROSE[0]); } }, { grit: 0.06 });
  // the greatsword: dragged, raised or swung
  const sw = p.wind ? { h: [cx + 1, 8], t: [cx + 12, -2] } : p.hit ? { h: [cx - 9, 22], t: [cx - 23, 30] } : { h: [cx - 8, 27 + by], t: [cx - 20, gy] };
  const sword = t => { const dx = sw.t[0] - sw.h[0], dy = sw.t[1] - sw.h[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    limb(t, [[sw.h[0] + ux * 2, sw.h[1] + uy * 2, 1.5], [sw.t[0], sw.t[1], 0.7]], IRON, { I: 0.15 }); for (let k = 4; k < L; k += 3) px(t, Math.round(sw.h[0] + ux * k + 0.5), Math.round(sw.h[1] + uy * k), RUST[2 + (k % 2)]); ln(t, Math.round(sw.h[0] - uy * 3), Math.round(sw.h[1] + ux * 3), Math.round(sw.h[0] + uy * 3), Math.round(sw.h[1] - ux * 3), IRON[4]);
    const q = [[sw.h[0], sw.h[1]], [sw.h[0] + ux * L * 0.6, sw.h[1] + uy * L * 0.6]]; ln(t, Math.round(q[0][0]), Math.round(q[0][1]), Math.round(q[1][0]), Math.round(q[1][1]), VINE[3]); spikes(t, q, 4, 9); };
  if (p.wind) part(g, sword);
  // legs: heavy greaves, briars wound round them
  part(g, t => { pol(t, [[cx + 3, 29], [cx + 9, 29], [cx + 10, gy + 1], [cx + 3, gy + 1]], dk(ARM, 0.3)); pol(t, [[cx - 6, 29], [cx + 1, 29], [cx, gy + 1], [cx - 8, gy + 1]], ARM, { I0: 0.5 });
    const q = [[cx - 6, 32], [cx - 1, 35], [cx - 6, 38], [cx - 1, 42]]; for (let i = 0; i < 3; i++) ln(t, q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], VINE[3]); spikes(t, q, 4, 1); }, { grit: 0.12, seed: 31 });
  // the body: a hunched breastplate, split open, briars and blood coming out of the split
  part(g, t => { pol(t, [[cx - 9, 13 + by], [cx + 7, 10 + by], [cx + 11, 17 + by], [cx + 7, 25 + by], [cx + 8, 30], [cx - 7, 30], [cx - 6, 24 + by], [cx - 10, 19 + by]], ARM, { I0: 0.5 }); pol(t, [[cx - 7, 25 + by], [cx + 7, 25 + by], [cx + 9, 31], [cx - 8, 31]], dk(ROYAL, -0.25), { I0: 0.45 });
    for (let y = 15 + by; y <= 26 + by; y++) { const w = Math.max(0, 2.2 - Math.abs(y - 20 - by) * 0.32); for (let x = Math.round(cx - 1 - w); x <= Math.round(cx - 1 + w); x++) t.set(x, y, MEAT[(x + y) & 1]); }
    for (const q of [[[cx - 1, 16 + by], [cx - 5, 12 + by], [cx - 9, 14 + by]], [[cx - 1, 23 + by], [cx + 4, 27 + by], [cx + 8, 24 + by]], [[cx - 2, 26 + by], [cx - 6, 28], [cx - 9, 25 + by]]]) { for (let i = 0; i < q.length - 1; i++) ln(t, q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], VINE[3]); spikes(t, q, 3, q[0][1]); }
    pol(t, [[cx - 11, 10 + by], [cx - 3, 9 + by], [cx - 3, 15 + by], [cx - 11, 16 + by]], ARM, { I0: 0.62 }); pol(t, [[cx + 3, 8 + by], [cx + 11, 9 + by], [cx + 11, 15 + by], [cx + 3, 14 + by]], dk(ARM, 0.15), { I0: 0.5 });
    for (const [x, y] of [[cx - 9, 11], [cx + 9, 10]]) px(t, x, y + by, RUST[4]); }, { grit: 0.14, seed: 33 });
  // the helm: a great helm, a crown of thorns driven through it, a green eye in the slit
  const hx = cx - 3, hy = 5 + by + (p.hit ? 2 : 0);
  part(g, t => { pol(t, [[hx - 5, hy - 4], [hx + 5, hy - 5], [hx + 6, hy + 5], [hx - 5, hy + 5]], ARM, { I0: 0.55 }); ln(t, hx, hy - 4, hx, hy + 5, ARM[5]);
    const q = [[hx - 6, hy - 3], [hx - 2, hy - 6], [hx + 3, hy - 6], [hx + 7, hy - 3]]; for (let i = 0; i < 3; i++) ln(t, q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], VINE[3]); spikes(t, q, 6, 7);
    for (const x of [hx - 3, hx + 1, hx + 4]) for (let k = 1; k <= 3; k++) px(t, x, hy + 1 + k, (x + k) % 2 ? ARM[1] : ARM[0]); }, { grit: 0.1, seed: 35 });
  ln(g, hx - 5, hy, hx + 5, hy, OL); px(g, hx - 3, hy, eyeC); px(g, hx - 2, hy, lit ? '#ffffff' : eyeC); px(g, hx - 4, hy, '#3e6a1a');
  for (const [x, l] of [[hx - 2, 2], [hx + 3, 3]]) for (let i = 1; i <= l; i++) px(g, x, hy + 5 + i, i === l ? MEAT[3] : MEAT[2]);
  // the near arm on the sword
  part(g, t => { limb(t, [[cx - 8, 13 + by, 2.2], [(cx - 8 + sw.h[0]) / 2 - 2, (13 + by + sw.h[1]) / 2 + 1, 1.7], [sw.h[0], sw.h[1], 1.6]], ARM); const q = [[cx - 8, 13 + by], [sw.h[0], sw.h[1]]]; ln(t, q[0][0], q[0][1], q[1][0], q[1][1], VINE[3]); spikes(t, q, 3, 6); }, { grit: 0.1 });
  if (!p.wind) part(g, sword);
  if (p.sp) for (let k = 0; k < 7; k++) { const x = 1 + k * 6 + (p.f & 1), h = 3 + ((k + p.f) % 3) * 2; ln(g, x, gy, x + (k % 2 ? 1 : -1), gy - h, VINE[3]); px(g, x + (k % 2 ? 1 : -1), gy - h - 1, '#b8a678'); px(g, x - 1, gy - 2, '#b8a678'); }
  return up(g);
};

const REDO7 = { 'golem:1': kiln, 'golem:3': glacier, 'spider:1': widow, 'spider:3': matriarch, 'crow:2': bride, 'crow:3': carrion, 'scarecrow:2': harvest, 'toad:2': rotgullet, 'regent:2': thornKnight };
for (const kind of new Set(Object.keys(REDO7).map(k => k.split(':')[0]))) { const prev = BOSS_ART2[kind]; BOSS_ART2[kind] = a => { const fn = REDO7[kind + ':' + a.region]; return fn ? fn(a) : prev(a); }; }
bossArtCache.clear();
}
