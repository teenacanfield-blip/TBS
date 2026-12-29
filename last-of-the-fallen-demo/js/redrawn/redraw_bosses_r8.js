// Round eight bosses for Last of the Fallen: six new designs, each built round a big glowing face like the kept bosses. Bosses face LEFT.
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


// ================= ROUND EIGHT: six bosses, new designs again =================
// What the kept bosses share: one clear upright shape and a big face that glows (the Kiln's furnace mouth, the Widow's
// porcelain mask, the Harvest's lit gourd, the Cinder King's burning skull). Each of these six is built round that.
const BILE = ['#1e2a06', '#3e5a0c', '#6a8c16', '#a0c430', '#d4ec70', '#f4ffc0'];
const RSKIN = ['#10140e', '#1e2618', '#303a24', '#465232', '#606c42', '#7e8a56'];
const GLOW = ['#2a3a10', '#5a7a18', '#9ec430', '#d8f070', '#f6ffc0'];
const FUR = ['#0e1218', '#1a2028', '#2a323e', '#3e4856', '#58646f', '#76828a'];
const SHROUD = ['#1c2028', '#363c48', '#5c6472', '#8a92a0', '#b8c0ca', '#e0e6ea'];
const BRAMBLE = ['#1a140c', '#2e2416', '#463822', '#5e4c30', '#7a6640', '#968254'];
const IVY = ['#0a0e08', '#141c10', '#202c18', '#2e3e20', '#405428', '#566a34'];
const wingR = (t, cx, s, sy, tx, ty, R, seam, n = 7) => { const sx = cx + s * 2, pts = [[sx, sy], [cx + s * Math.round((tx - cx) * s * 0.5), ty - 1], [tx, ty]];
  const lo = k => { const u = k / n; return [tx + (sx + s * 3 - tx) * u, ty + 3 + (sy + 14 - ty - 3) * u + (k % 2 ? 5 : 0)]; };
  for (let k = 0; k <= n; k++) pts.push(lo(k)); pol(t, pts, R, { I0: 0.42 });
  for (let k = 1; k <= n; k++) { const [bx, byy] = lo(k); ln(t, Math.round(bx), Math.round(byy) - 1, Math.round(sx + (bx - sx) * 0.3), Math.round(sy + (byy - sy) * 0.3), k % 2 ? seam[0] : seam[1]); }
  return lo; };

// ---------- 1. Ashwing, the Burnt Bride: a harpy. A great black crow with her face where its head should be: the cracked porcelain
// face of a bride under a burnt veil, ember eyes weeping fire and a grin sewn too wide. Fire runs in the veins of her wings,
// and the rags of her wedding dress hang from the bird's body ----------
const bride = a => { const p = P(a), W = 56, H = 46, g = new PG(W, H), cx = 28, bob = [0, 1, 2, 1][(p.f + (a.pose || 0)) % 4] - 1, hot = p.P2 || p.sp;
  const flap = p.wind ? -3 : p.hit ? 3 : [-2, 0, 2, 0][p.f], E = hot ? [EMB[3], EMB[4]] : [EMB[2], EMB[3]];
  const wing = (s, R) => t => { const lo = wingR(t, cx, s, 13 + bob, cx + s * 26, 1 + flap, R, E);
    for (let k = 1; k <= 7; k += 2) { const [bx, byy] = lo(k); fire(t, Math.round(bx), Math.round(byy) + 1, 2 + ((k + p.f) % 2), p.f + k, 0); } };
  part(g, wing(1, dk(CHAR, 0.05)), { grit: 0.08 });
  // rags of the wedding dress hanging off the bird's body, burning at the hem
  part(g, t => { const hem = []; for (let k = 0; k <= 6; k++) hem.push([cx + 7 - k * 2.3, 39 + bob + (k % 2 ? -3 : 0) + ((k + p.f) % 3 === 0 ? 1 : 0)]);
    pol(t, [[cx - 5, 22 + bob], [cx + 6, 22 + bob], [cx + 7, 39 + bob], ...hem.slice(1, -1), [cx - 7, 39 + bob]], IVORY, { I0: 0.58, grad: (x, y) => -Math.max(0, (y - 27 - bob) * 0.06) });
    ln(t, cx - 2, 24 + bob, cx - 4, 35 + bob, IVORY[2]); ln(t, cx + 2, 24 + bob, cx + 4, 35 + bob, IVORY[2]); }, { grit: 0.12, seed: 21 });
  for (let k = 0; k <= 6; k++) { const x = Math.round(cx + 7 - k * 2.3), y = 38 + bob + (k % 2 ? -3 : 0); fire(g, x, y + 2, 2 + ((k + p.f) % 3) + (hot ? 1 : 0), p.f + k, 0.6); }
  // the crow's body
  part(g, t => { ell(t, cx + 1, 18 + bob, 6, 8, CHAR, { I: 0.12 }); for (let k = 0; k < 5; k++) ln(t, cx - 3 + k * 2, 13 + bob, cx - 4 + k * 2, 25 + bob, CHAR[1]); }, { grit: 0.1, seed: 7 });
  part(g, wing(-1, CHAR), { grit: 0.08, seed: 5 });
  // talons, the burnt bouquet clutched in one
  const tl = p.hit ? [cx - 9, 31 + bob] : [cx - 3, 33 + bob];
  part(g, t => { limb(t, [[cx - 1, 24 + bob, 0.8], [tl[0], tl[1], 0.6]], dk(BONE, 0.4)); claws(t, tl[0], tl[1], -0.5, 1, 3, dk(BONE, 0.3)[4], 2); limb(t, [[cx + 3, 24 + bob, 0.8], [cx + 3, 33 + bob, 0.6]], dk(BONE, 0.55)); claws(t, cx + 3, 33 + bob, 0, 1, 3, dk(BONE, 0.45)[4], 2); });
  if (!p.wind) { for (let k = 0; k < 3; k++) ln(g, tl[0] - 1 + k, tl[1] - 1, tl[0] - 2 + k, tl[1] - 4, '#2a1c10'); for (const [dx, c] of [[-2, ROSE[1]], [-1, EMB[2]], [0, ROSE[0]], [1, EMB[1]]]) px(g, tl[0] + dx, tl[1] - 5, c); }
  // her face, where the crow's head should be: porcelain under the hood of the veil
  const fx = cx - 3 + (p.hit ? -2 : 0), fy = 9 + bob + (p.hit ? 1 : 0);
  part(g, t => { ell(t, fx + 1, fy - 0.5, 5.6, 6, VEIL); ell(t, fx, fy + 0.5, 4, 4.6, ASH, { I: 0.24 }); });
  for (const ex of [fx - 3, fx + 1]) { sock(g, ex, fy - 1, OL, 3); sock(g, ex, fy, OL, 3); sock(g, ex, fy - 1, EMB[5], 2); px(g, ex + 2, fy, EMB[2]); }
  for (const [ex, l] of [[fx - 3, 3 + (p.f & 1)], [fx + 2, 2 + ((p.f + 1) & 1)]]) for (let i = 1; i <= l; i++) px(g, ex, fy + i, i === l ? EMB[2] : EMB[3]);
  const gw = p.hit || p.sp ? 2 : 1; ln(g, fx - 4, fy + 3, fx + 4, fy + 3, OL); px(g, fx - 4, fy + 2, OL); px(g, fx + 4, fy + 2, OL); for (let x = fx - 3; x <= fx + 3; x += 2) px(g, x, fy + 3, ASH[5]);
  if (gw > 1) { ln(g, fx - 3, fy + 4, fx + 3, fy + 4, MEAT[1]); for (let x = fx - 2; x <= fx + 3; x += 2) px(g, x, fy + 4, ASH[4]); ln(g, fx - 4, fy + 4, fx - 4, fy + 4, OL); } else for (let x = fx - 3; x <= fx + 3; x += 2) px(g, x, fy + 2, ASH[1]);
  ln(g, fx + 2, fy - 4, fx + 1, fy - 2, ASH[1]); ln(g, fx - 4, fy + 1, fx - 3, fy + 5, ASH[1]);
  // a crown of dead roses on the veil
  for (const [dx, c] of [[-4, ROSE[1]], [-2, EMB[2]], [0, ROSE[2]], [2, EMB[1]], [4, ROSE[0]]]) { px(g, fx + dx, fy - 6, c); px(g, fx + dx + 1, fy - 6, mix(c, '#000000', 0.3)); px(g, fx + dx, fy - 7, mix(c, '#ffffff', 0.1)); }
  sparks(g, cx - 14, cx + 14, 38 + bob, hot ? 7 : 4, p.f, [EMB[3], EMB[4], EMB[2]], -1, 11);
  return up(g);
};

// ---------- 2. Rotgullet: a drowned glutton grown huge in the bog. A little head sunk into its shoulders, green light in its eyes;
// its whole belly is a mouth, hanging open on rows of teeth, lit from inside by bile. Long arms drag its knuckles in the mud ----------
const rotgullet = a => { const p = P(a), W = 46, H = 46, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, lunge = p.hit ? -2 : 0, hot = p.P2 || p.sp;
  const open = p.hit ? 5 : p.sp ? 4 : p.wind ? 1 : 2 + (p.f === 2 ? 1 : 0), eyeC = hot ? GLOW[4] : GLOW[3];
  // far arm
  part(g, t => { limb(t, [[34, 16 + by, 2.4], [39, 27 + by, 2], [38, 39, 1.8]], dk(RSKIN, 0.42)); claws(t, 38, 40, 0, 1, 3, dk(RSKIN, 0.3)[4], 3); });
  // legs, short and swollen
  part(g, t => { limb(t, [[30, 34, 3.4], [31, gy - 2, 2.8]], dk(RSKIN, 0.3)); ell(t, 32, gy - 0.6, 4, 1.4, dk(RSKIN, 0.3)); limb(t, [[18, 34, 3.6], [17, gy - 2, 3]], RSKIN); ell(t, 15, gy - 0.6, 4.6, 1.5, RSKIN); }, { grit: 0.12 });
  // the body: one great swollen gut
  part(g, t => { ell(t, 24 + lunge * 0.5, 24 + by, 14, 13.5, RSKIN, { I: 0.04 });
    for (const [bx, byy, r] of [[34, 15, 1.6], [36, 24, 1.3], [31, 33, 1.1], [14, 16, 1.2], [29, 12, 1]]) ell(t, bx + lunge * 0.5, byy + by, r, r, BOIL);
    tint(t, inE(33, 20 + by, 4, 4), '#3a1838', 0.3); tint(t, inE(14, 30 + by, 3, 3), '#3a1838', 0.3);
    // stitches where it was sewn shut once
    for (let i = 0; i < 9; i++) { const x = 34 + Math.round(Math.sin(i * 0.5)), y = 12 + by + i * 2; px(t, x, y, RSKIN[0]); px(t, x - 1, y, RSKIN[1]); px(t, x + 1, y, RSKIN[1]); } }, { grit: 0.15, seed: 30 });
  // the belly mouth, top to bottom, lit with bile, teeth all round
  const mx = 22 + lunge * 0.5, m0 = 15 + by, m1 = 35 + by;
  for (let y = m0; y <= m1; y++) { const k = Math.sin(((y - m0) / (m1 - m0)) * Math.PI), w = Math.max(0, Math.round((open + 1.5) * k)); for (let x = Math.round(mx - w); x <= Math.round(mx + w); x++) {
      const e = Math.abs(x - mx) >= w - 0.5; g.set(x, y, e ? MEAT[2] : pickT(BILE, 0.25 + (1 - Math.abs(x - mx) / (w + 1)) * 0.5 + (hot ? 0.15 : 0) + Math.sin(y * 0.9 + p.f * 2) * 0.08, x, y)); } }
  for (let y = m0 + 1; y <= m1 - 1; y += 2) { const k = Math.sin(((y - m0) / (m1 - m0)) * Math.PI), w = Math.round((open + 1.5) * k); if (w < 1) continue; px(g, Math.round(mx - w + 1), y, BONE[5]); px(g, Math.round(mx - w + 2), y, BONE[3]); px(g, Math.round(mx + w - 1), y + 1, BONE[4]); px(g, Math.round(mx + w - 2), y + 1, BONE[2]); }
  // something it ate, a skull, lolling in the bile
  if (open >= 3) { ell(g, mx, 27 + by, 1.8, 1.8, BONE, { I: 0.1 }); px(g, mx - 1, 27 + by, OL); px(g, mx + 1, 27 + by, OL); }
  // bile drooling out of the bottom of it
  for (const [x, l] of [[mx - 1, 3 + (p.f & 1)], [mx + 2, 2 + ((p.f + 1) & 1)]]) for (let i = 1; i <= l; i++) px(g, Math.round(x), m1 + i, i === l ? BILE[4] : BILE[3]);
  // the head: little, sunk into the shoulders, the jaw hanging slack
  const hx = 18 + lunge, hy = 8 + by + (p.wind ? -1 : p.hit ? 1 : 0);
  part(g, t => { ell(t, hx, hy, 5.6, 5.2, RSKIN, { I: 0.14 }); pol(t, [[hx - 4, hy + 2], [hx + 4, hy + 2], [hx + 3, hy + 8], [hx - 3, hy + 8]], RSKIN, { I0: 0.42 }); for (const dx of [-2, 0, 2]) ln(t, hx + dx, hy - 4, hx + dx + 1, hy - 1, IVY[2]); });
  for (const ex of [hx - 4, hx + 1]) { sock(g, ex, hy - 2, OL, 3); sock(g, ex, hy - 1, OL, 3); sock(g, ex, hy, OL, 3); sock(g, ex + 1, hy - 1, eyeC, 2); px(g, ex + 1, hy, GLOW[1]); px(g, ex + 2, hy, GLOW[2]); }
  const jw = p.hit || p.sp ? 2 : 0; for (let y = hy + 2; y <= hy + 6 + jw; y++) sock(g, hx - 2, y, y === hy + 2 ? OL : MEAT[(y & 1)], 4); for (let x = hx - 2; x <= hx + 1; x++) { px(g, x, hy + 2, x % 2 ? BONE[4] : OL); px(g, x, hy + 6 + jw, x % 2 ? OL : BONE[3]); } for (let i = 1; i <= 2 + (p.f & 1); i++) px(g, hx, hy + 7 + jw + i, BILE[3]);
  // near arm, too long, knuckles in the mud
  const A = p.wind ? [[13, 16 + by, 2.6], [7, 9, 2.1], [6, 2, 1.9]] : p.hit ? [[13, 16 + by, 2.6], [6, 27, 2.1], [2, 37, 1.9]] : [[13, 16 + by, 2.6], [7, 27 + by, 2.1], [7, 39, 1.9]];
  part(g, t => { limb(t, A, RSKIN); const [x, y] = A[2]; claws(t, x, y, p.hit ? -0.6 : 0, p.wind ? -1 : 1, 4, RSKIN[4], 3); px(t, A[1][0], A[1][1] - 1, RSKIN[5]); }, { grit: 0.1 });
  // maggots and flies
  for (let k = 0; k < 6; k++) { const x = 12 + ((k * 7 + p.f) % 24), y = 14 + ((k * 11) % 20) + by; if (g.get(x, y)) px(g, x, y, '#dcd8b8'); }
  for (let k = 0; k < 6; k++) { const x = 6 + ((k * 9 + p.f * 3) % 34), y = 1 + ((k * 5 + p.f * 2) % 6); px(g, x, y, OL); }
  return up(g);
};

// ---------- 3. The Thornbound Knight: a knight the briars took and wore. A crown of thorns grown out of his helm like antlers,
// a light the green of rotten leaves in the slit of it, his breastplate split on a heart of briars that glows, and a long
// thorned sword in both hands ----------
const thornKnight = a => { const p = P(a), W = 46, H = 50, g = new PG(W, H), gy = H - 1, cx = 22, by = p.s > 1 ? 1 : 0, hot = p.P2 || p.sp;
  const ARM = ['#0c0b0c', '#1c1817', '#2e2724', '#443a32', '#5e5042', '#7a6a54'], eyeC = hot ? GLOW[4] : GLOW[3];
  const thorn = (t, pts, n, s) => { for (let i = 0; i < pts.length - 1; i++) ln(t, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], IVY[4]);
    for (let k = 0; k < n; k++) { const i = Math.floor(hsh(k, s, 3) * (pts.length - 1)), u = hsh(k, s, 5), x = Math.round(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u), y = Math.round(pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u); px(t, x + (k % 2 ? 1 : -1), y - 1, '#b8a678'); } };
  // the cloak of dead leaves and ivy, hanging behind
  part(g, t => { const hem = []; for (let k = 0; k <= 6; k++) hem.push([cx + 12 - k * 3, gy - 2 - (k % 2) * 4 + (k === p.f ? 1 : 0)]); pol(t, [[cx - 3, 14 + by], [cx + 6, 14 + by], [cx + 13, 32], ...hem], IVY, { I0: 0.45 });
    for (let k = 0; k < 9; k++) { const x = cx + 1 + ((k * 7) % 12), y = 20 + ((k * 11) % 24); px(t, x, y, k % 3 ? '#5a3a1a' : ROSE[1]); } }, { grit: 0.12, seed: 3 });
  // the sword: planted before him, raised, or swung
  const sw = p.wind ? { h: [cx - 1, 10], t: [cx + 6, -6] } : p.hit ? { h: [cx - 8, 24], t: [cx - 24, 34] } : { h: [cx - 6, 25 + by], t: [cx - 9, gy] };
  const sword = t => { const dx = sw.t[0] - sw.h[0], dy = sw.t[1] - sw.h[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    limb(t, [[sw.h[0] + ux * 2, sw.h[1] + uy * 2, 1.4], [sw.t[0], sw.t[1], 0.6]], IRON, { I: 0.15 }); ln(t, Math.round(sw.h[0] - uy * 3), Math.round(sw.h[1] + ux * 3), Math.round(sw.h[0] + uy * 3), Math.round(sw.h[1] - ux * 3), RUST[4]);
    ln(t, Math.round(sw.h[0] - ux * 2), Math.round(sw.h[1] - uy * 2), Math.round(sw.h[0]), Math.round(sw.h[1]), RUST[2]);
    const q = []; for (let k = 2; k < L; k += 3) q.push([sw.h[0] + ux * k + Math.round(Math.sin(k) * 1) * uy, sw.h[1] + uy * k - Math.round(Math.sin(k) * 1) * ux]); thorn(t, q, 6, 9); };
  if (p.wind) part(g, sword);
  // legs: greaves wound with briars
  part(g, t => { pol(t, [[cx + 2, 32], [cx + 7, 32], [cx + 8, gy + 1], [cx + 2, gy + 1]], dk(ARM, 0.3)); pol(t, [[cx - 5, 32], [cx, 32], [cx - 1, gy + 1], [cx - 7, gy + 1]], ARM, { I0: 0.5 });
    thorn(t, [[cx - 5, 35], [cx - 1, 38], [cx - 6, 42], [cx - 1, 46]], 5, 1); thorn(t, [[cx + 7, 36], [cx + 3, 40], [cx + 7, 44]], 3, 2); }, { grit: 0.12, seed: 31 });
  // the body: tall plate, the breast split open on a heart of briars that glows
  part(g, t => { pol(t, [[cx - 7, 14 + by], [cx + 6, 13 + by], [cx + 8, 22 + by], [cx + 5, 33], [cx - 5, 33], [cx - 8, 22 + by]], ARM, { I0: 0.5 });
    for (let y = 16 + by; y <= 28 + by; y++) { const w = Math.max(0, 2.8 - Math.abs(y - 22 - by) * 0.35); for (let x = Math.round(cx - 1 - w); x <= Math.round(cx - 1 + w); x++) t.set(x, y, pickT(GLOW, 0.2 + (1 - Math.abs(x - cx + 1) / (w + 1)) * 0.5 + (hot ? 0.2 : 0) + Math.sin(y + p.f * 2) * 0.1, x, y)); }
    thorn(t, [[cx - 3, 17 + by], [cx, 20 + by], [cx - 3, 23 + by], [cx, 26 + by]], 4, 3);
    thorn(t, [[cx - 1, 16 + by], [cx - 5, 13 + by], [cx - 9, 15 + by]], 3, 4); thorn(t, [[cx, 28 + by], [cx + 4, 31], [cx + 7, 29]], 3, 5);
    pol(t, [[cx - 10, 11 + by], [cx - 3, 11 + by], [cx - 3, 17 + by], [cx - 10, 17 + by]], ARM, { I0: 0.62 }); pol(t, [[cx + 3, 10 + by], [cx + 10, 11 + by], [cx + 10, 17 + by], [cx + 3, 16 + by]], dk(ARM, 0.15), { I0: 0.5 }); }, { grit: 0.14, seed: 33 });
  // the helm, and the crown of thorns grown out of it like antlers
  const hx = cx - 2, hy = 7 + by + (p.hit ? 2 : 0);
  part(g, t => { pol(t, [[hx - 5, hy - 5], [hx + 5, hy - 5], [hx + 6, hy + 6], [hx - 5, hy + 6]], ARM, { I0: 0.56 }); ln(t, hx, hy - 5, hx, hy + 6, ARM[5]);
    for (const x of [hx - 3, hx + 1, hx + 4]) for (let k = 1; k <= 3; k++) px(t, x, hy + 1 + k, (x + k) % 2 ? ARM[1] : ARM[0]); thorn(t, [[hx - 6, hy - 2], [hx - 2, hy - 6], [hx + 3, hy - 6], [hx + 7, hy - 2]], 6, 7); }, { grit: 0.1, seed: 35 });
  ln(g, hx - 5, hy, hx + 5, hy, OL); ln(g, hx - 5, hy - 1, hx + 5, hy - 1, OL); px(g, hx - 3, hy, eyeC); px(g, hx - 2, hy, eyeC); px(g, hx - 3, hy - 1, GLOW[2]); px(g, hx + 2, hy, GLOW[2]);
  // the arms on the sword
  part(g, t => { limb(t, [[cx - 8, 14 + by, 2], [(cx - 8 + sw.h[0]) / 2 - 1, (14 + by + sw.h[1]) / 2 + 1, 1.6], [sw.h[0], sw.h[1], 1.5]], ARM); thorn(t, [[cx - 8, 14 + by], [sw.h[0], sw.h[1]]], 3, 6); }, { grit: 0.1 });
  if (!p.wind) part(g, sword);
  if (p.sp) for (let k = 0; k < 7; k++) { const x = 1 + k * 6 + (p.f & 1), h = 3 + ((k + p.f) % 3) * 2; ln(g, x, gy, x + (k % 2 ? 1 : -1), gy - h, IVY[4]); px(g, x + (k % 2 ? 1 : -1), gy - h - 1, '#b8a678'); }
  // the crown is taller than the body's canvas: draw it on a taller one and lay the knight over it
  const OY = 10, G2 = new PG(W, H + OY); { const hy0 = hy + OY, g0 = G2; ((hy, g) => {   part(g, t => { for (const s of [-1, 1]) { const q = [[hx + s * 3, hy - 4], [hx + s * 6, hy - 8], [hx + s * 7, hy - 13], [hx + s * 10, hy - 16]]; const BR = s < 0 ? BRAMBLE : dk(BRAMBLE, 0.3); for (let i = 0; i < 3; i++) cap(t, q[i][0], q[i][1], 1.5 - i * 0.35, q[i + 1][0], q[i + 1][1], 1.15 - i * 0.35, BR);
      for (const [i, d] of [[1, 1], [2, -1]]) { ln(t, q[i][0], q[i][1], q[i][0] + s * 3 * d, q[i][1] - 3, BR[3]); px(t, q[i][0] + s * 3 * d, q[i][1] - 4, '#d4c494'); } ln(t, q[1][0], q[1][1], q[1][0] - s * 2, q[1][1] - 4, BR[3]); px(t, q[3][0], q[3][1] - 1, '#d4c494'); for (let i = 0; i < 3; i++) px(t, Math.round((q[i][0] + q[i + 1][0]) / 2) - s, Math.round((q[i][1] + q[i + 1][1]) / 2), '#b8a678'); } });   for (const [x, y] of [[hx + 9, hy - 15], [hx - 9, hy - 14]]) { px(g, x, y, ROSE[3]); px(g, x + 1, y, ROSE[1]); px(g, x, y + 1, ROSE[2]); } })(hy0, g0); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = g.get(x, y); if (c) G2.set(x, y + OY, c); }
  return up(G2);
};

// ---------- 4. The Frostbitten Carrion: a starved thing in a crow's skull. A man's frozen body, every rib, wearing a cloak of black
// feathers that opens into wings; the skull of a great crow for a face, cold light in both eyes, icicles off the beak,
// and long black talons for fingers ----------
const carrion = a => { const p = P(a), W = 56, H = 48, g = new PG(W, H), cx = 28, bob = [0, 1, 2, 1][(p.f + (a.pose || 0)) % 4] - 1, hot = p.P2 || p.sp, eyeC = hot ? '#e8ffff' : COLD;
  const flap = p.wind ? -4 : p.hit ? 3 : [-2, 0, 2, 0][p.f];
  const wing = (s, R) => t => { const lo = wingR(t, cx, s, 12 + bob, cx + s * 27, 1 + flap, R, [R[4], R[3]], 8);
    for (let k = 1; k <= 8; k++) { const [bx, byy] = lo(k); if (k % 2) { ln(t, Math.round(bx), Math.round(byy), Math.round(bx), Math.round(byy) + 2, ICE[5]); } }
    for (let k = 0; k <= 12; k++) { const u = k / 12, x = Math.round(cx + s * 2 + (s * 27) * u), y = Math.round(12 + bob + (1 + flap - 12 - bob) * Math.min(1, u * 1.4) - Math.sin(u * Math.PI) * 2); px(t, x, y, ICE[4]); } };
  part(g, wing(1, dk(SLATE, 0.22)), { grit: 0.1 });
  // dangling legs, the feet gone to talons
  part(g, t => { for (const [dx, R] of [[3, dk(WSKIN, 0.4)], [-1, WSKIN]]) { const fx = cx + dx + Math.round(p.sw * 0.5); limb(t, [[cx + dx, 28 + bob, 1.3], [fx + 1, 35 + bob, 1], [fx, 41 + bob, 0.8]], R); claws(t, fx, 42 + bob, 0, 1, 3, OL, 2); } });
  // the starved body: every rib, frost on the skin
  part(g, t => { pol(t, [[cx - 5, 12 + bob], [cx + 5, 12 + bob], [cx + 4, 22 + bob], [cx + 3, 29 + bob], [cx - 3, 29 + bob], [cx - 4, 22 + bob]], WSKIN, { I0: 0.5 });
    for (let k = 0; k < 4; k++) { const y = 15 + bob + k * 2; ln(t, cx - 4, y, cx + 4, y + 1, WSKIN[1]); ln(t, cx - 4, y - 1, cx + 3, y, WSKIN[4]); } tint(t, inE(cx, 25 + bob, 2.6, 2), '#000000', 0.35);
    pol(t, [[cx - 4, 26 + bob], [cx + 4, 26 + bob], [cx + 5, 31 + bob], [cx + 1, 30 + bob], [cx - 2, 32 + bob], [cx - 5, 30 + bob]], SLATE, { I0: 0.45 }); }, { grit: 0.08, seed: 24 });
  // the cloak of feathers over the shoulders
  part(g, t => { for (let k = 0; k < 7; k++) pol(t, [[cx - 7 + k * 2, 9 + bob], [cx - 6 + k * 2, 15 + bob + (k % 2) * 2], [cx - 5 + k * 2, 9 + bob]], SLATE, { I0: 0.5 }); for (let x = cx - 7; x <= cx + 6; x += 2) px(t, x, 10 + bob, ICE[4]); });
  part(g, wing(-1, SLATE), { grit: 0.1, seed: 26 });
  // the far arm
  const reach = p.wind ? [[cx + 5, 13 + bob, 1], [cx + 9, 6 + bob, 0.8], [cx + 11, 0 + bob, 0.6]] : [[cx + 5, 13 + bob, 1], [cx + 8, 20 + bob, 0.8], [cx + 9, 27 + bob, 0.6]];
  part(g, t => { limb(t, reach, dk(WSKIN, 0.42)); const [x, y] = reach[2]; claws(t, x, y, 0.3, p.wind ? -1 : 1, 3, OL, 4); });
  // the crow's skull: a great cranium, both sockets lit, a long beak dropping forward, icicles off it
  const hx = cx - 3 + (p.hit ? -3 : 0), hy = 6 + bob + (p.wind ? -1 : p.hit ? 2 : 0), gape = p.hit || p.sp ? 2 : 0;
  part(g, t => { ell(t, hx + 1, hy, 4.6, 4.2, BONE, { I: 0.06 }); pol(t, [[hx - 3, hy - 1], [hx - 15, hy + 6], [hx - 3, hy + 2.5]], BONE, { I0: 0.6 }); pol(t, [[hx - 3, hy + 2.5 + gape], [hx - 12, hy + 7 + gape * 1.5], [hx - 2, hy + 4]], BONE, { I0: 0.35 }); });
  for (const ex of [hx - 2, hx + 2]) { sock(g, ex - 1, hy - 1, OL, 3); sock(g, ex - 1, hy, OL, 3); sock(g, ex - 1, hy + 1, OL, 2); px(g, ex, hy - 1 + (ex > hx ? 0 : 0), eyeC); px(g, ex - 1, hy, mix(eyeC, '#000000', 0.5)); }
  ln(g, hx - 7, hy + 2, hx - 10, hy + 4, BONE[1]); px(g, hx - 4, hy + 1, BONE[1]);
  for (const [x, l] of [[hx - 6, 2 + (p.f & 1)], [hx - 9, 2], [hx - 12, 1 + ((p.f + 1) & 1)]]) { const y0 = hy + 4 + Math.round((hx - x) * 0.32) + gape; for (let i = 1; i <= l; i++) px(g, x, y0 + i, ICE[5]); }
  // the near arm, reaching with its long black talons
  const nr = p.wind ? [[cx - 5, 13 + bob, 1.1], [cx - 9, 6 + bob, 0.9], [cx - 12, 0 + bob, 0.7]] : p.hit ? [[cx - 5, 13 + bob, 1.1], [cx - 13, 17 + bob, 0.9], [cx - 21, 19 + bob, 0.7]] : [[cx - 5, 13 + bob, 1.1], [cx - 10, 19 + bob, 0.9], [cx - 13, 25 + bob, 0.7]];
  part(g, t => { limb(t, nr, WSKIN); const [x, y] = nr[2]; claws(t, x, y, -0.6, p.wind ? -1 : 0.8, 4, OL, 4); for (let k = 0; k < 4; k++) px(t, x - 2 + k, y + (p.wind ? -1 : 1), WSKIN[1]); });
  if (p.sp || p.P2) for (let k = 0; k < 9; k++) px(g, 3 + ((k * 11 + p.f * 4) % 48), 30 + ((k * 3 + p.f) % 16), ICE[4 + (k & 1)]);
  return up(g);
};

// ---------- 5. The Glacier Colossus: a hunched giant packed out of ice and snow, a shaggy mantle of frozen fur over its back.
// For a head it wears the skull of something huge and old, tusks curling out of it, cold light deep in the sockets;
// the last one to fight it still hangs off a tusk ----------
const glacier = a => { const p = P(a), W = 48, H = 46, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, hot = p.P2 || p.sp, eyeC = hot ? '#e8ffff' : COLD;
  const crust = t => { for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const c = t.get(x, y); if (!c) continue; if ((x * 3 + y * 5) % 13 === 0) t.d[y * t.w + x] = mix(c, '#ffffff', 0.25); else if ((x * 5 - y * 3 + 60) % 17 === 0) t.d[y * t.w + x] = mix(c, '#000814', 0.3); } };
  // far arm
  part(g, t => { limb(t, [[35, 15 + by, 3.2], [40, 26 + by, 2.6], [39, 36, 2.4]], dk(ICE, 0.45)); crust(t); for (let k = -1; k <= 1; k++) pol(t, [[38 + k * 2, 38], [39 + k * 2, gy], [40 + k * 2, 38]], dk(ICE, 0.3), { I0: 0.6 }); });
  // legs, thick, packed snow
  part(g, t => { limb(t, [[31, 31, 3.6], [33, 38, 3.2], [32, gy - 1, 3]], dk(ICE, 0.35)); limb(t, [[20, 31, 3.8], [17, 38, 3.4], [18, gy - 1, 3.2]], ICE, { I: 0.05 }); crust(t); }, { grit: 0.06 });
  // the body: ice, hunched, the belly cracked with cold light
  part(g, t => { pol(t, [[14, 16 + by], [20, 10 + by], [32, 8 + by], [39, 14 + by], [38, 27], [32, 33], [19, 33], [14, 26]], ICE, { I0: 0.5 }); crust(t);
    for (const q of [[[24, 18], [26, 22], [24, 26], [27, 30]], [[31, 20], [30, 25]]]) for (let i = 0; i < q.length - 1; i++) ln(t, q[i][0], q[i][1] + by, q[i + 1][0], q[i + 1][1] + by, hot ? '#e8ffff' : ICE[5]); }, { grit: 0.05, seed: 12 });
  // the mantle of frozen fur over the back and shoulders, icicles hanging off its edge
  part(g, t => { const edge = []; for (let k = 0; k <= 10; k++) edge.push([40 - k * 2.6, 19 + by + (k % 2) * 3 - Math.sin(k / 10 * Math.PI) * 2]);
    pol(t, [[13, 14 + by], [18, 6 + by], [28, 3 + by], [37, 5 + by], [42, 12 + by], ...edge], FUR, { I0: 0.5 });
    for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const c = t.get(x, y); if (!c) continue; const k = (x * 7 + Math.floor((y + (x % 3)) / 4) * 3) % 5; if (k === 0) t.d[y * t.w + x] = FUR[1]; else if (k === 2 && t.get(x, y - 1)) t.d[y * t.w + x] = mix(c, FUR[5], 0.35); }
    for (const [x, y] of edge) { const l = 2 + ((Math.round(x) * 3) % 3); ln(t, Math.round(x), Math.round(y) + 1, Math.round(x), Math.round(y) + l, ICE[5]); } }, { grit: 0.08, seed: 14 });
  // near arm, dragging, the fist crusted with ice claws
  const A = p.wind ? [[17, 15 + by, 3.4], [10, 8, 2.8], [8, 2, 2.6]] : p.hit ? [[17, 16 + by, 3.4], [9, 27, 2.8], [5, 38, 2.6]] : [[17, 16 + by, 3.4], [11, 26 + by, 2.8], [10, 35, 2.6]];
  part(g, t => { limb(t, A, ICE); crust(t); const [x, y] = A[2], d = p.wind ? -1 : 1; ell(t, x, y + d * 2, 3.6, 3, ICE); for (let k = -1; k <= 1; k++) pol(t, [[x + k * 2 - 0.8, y + d * 4], [x + k * 2, y + d * 8], [x + k * 2 + 0.8, y + d * 4]], ICE, { I0: 0.78 }); });
  // the skull: big and old, the brow heavy, tusks curling out and forward
  const hx = 17 + (p.hit ? -2 : 0), hy = 13 + by + (p.hit ? 3 : p.wind ? -1 : 0), jaw = p.hit || p.sp ? 2 : 0;
  const tusk = (t, s, R) => { const o = s > 0 ? 0 : 3, q = [[hx - 3 + o, hy + 4], [hx - 7 + o, hy + 9], [hx - 12 + o, hy + 10], [hx - 15 + o, hy + 7], [hx - 15 + o, hy + 2]]; for (let i = 0; i < q.length - 1; i++) cap(t, q[i][0], q[i][1], 1.6 - i * 0.3, q[i + 1][0], q[i + 1][1], 1.3 - i * 0.3, R); return q; };
  part(g, t => tusk(t, -1, dk(BONE, 0.35)));
  part(g, t => { ell(t, hx, hy, 6.4, 5.8, CBONE, { I: 0.05 }); pol(t, [[hx - 6, hy], [hx + 2, hy + 1], [hx + 1, hy + 7 + jaw], [hx - 5, hy + 7 + jaw]], CBONE, { I0: 0.42 }); ln(t, hx - 6, hy - 2, hx + 3, hy - 3, CBONE[5]); });
  for (const ex of [hx - 4, hx + 1]) { sock(g, ex, hy - 1, OL, 3); sock(g, ex, hy, OL, 3); sock(g, ex, hy + 1, OL, 2); px(g, ex + 1, hy, eyeC); px(g, ex + 1, hy - 1, mix(eyeC, '#000000', 0.4)); }
  sock(g, hx - 2, hy + 2, OL, 2); sock(g, hx - 2, hy + 3, OL, 2); ln(g, hx - 5, hy - 2, hx + 3, hy - 2, CBONE[2]); sock(g, hx - 3, hy + 5 + jaw, OL, 3); if (jaw) sock(g, hx - 2, hy + 4, MEAT[0], 2);
  const q = (() => { const t = new PG(W, H); const q = tusk(t, 1, BONE); t.outline(OL); for (let i = 0; i < t.d.length; i++) if (t.d[i]) g.d[i] = t.d[i]; return q; })();
  // the last one to fight it, frozen, hanging off the tusk
  const [bx, byy] = q[4]; part(g, t => { ln(t, bx, byy, bx, byy + 2, FROST[3]); ell(t, bx, byy + 4, 1.5, 1.6, WSKIN, { I: 0.15 }); pol(t, [[bx - 1.5, byy + 5], [bx + 1.5, byy + 5], [bx + 1.5, byy + 10], [bx - 1.5, byy + 10]], WSKIN, { I0: 0.4 });
    ln(t, bx - 1, byy + 10, bx - 1, Math.min(gy, byy + 15), WSKIN[3]); ln(t, bx + 1, byy + 10, bx + 1 + (p.f & 1), Math.min(gy, byy + 15), WSKIN[2]); ln(t, bx - 2, byy + 6, bx - 3, byy + 10, WSKIN[3]); });
  for (const [dx, l] of [[-3, 2], [0, 3]]) ln(g, hx + dx, hy + 7 + jaw, hx + dx, hy + 6 + jaw + l, ICE[5]);
  if (p.hit) for (let k = 0; k < 5; k++) pol(g, [[k * 3, gy + 1], [k * 3 + 1, gy - 3 - (k % 2) * 2], [k * 3 + 2, gy + 1]], ICE, { I0: 0.72 });
  if (p.sp) for (let k = 0; k < 8; k++) px(g, 2 + ((k * 7 + p.f * 3) % 44), 1 + ((k * 5 + p.f) % 10), ICE[5]);
  return up(g);
};

// ---------- 6. The Shiver Matriarch: a hooded mother, tall as a tree, walking on eight spider legs that come out from under her
// frost-white shroud. In the dark of the hood, a cluster of cold eyes and two long fangs; her too-long hands cradle one of her
// young, and more hang wrapped in silk from her hem ----------
const matriarch = a => { const p = P(a), W = 54, H = 50, g = new PG(W, H), gy = H - 1, cx = 26, by = p.s > 1 ? 1 : 0, rear = p.wind ? 2 : 0, lunge = p.hit ? -3 : 0, hot = p.P2 || p.sp, eyeC = hot ? '#e8ffff' : COLD;
  const CH = ['#0c1018', '#1a2230', '#2c3848', '#465668', '#6a7c8e', '#9cb0c0'], bx = cx + lunge, hem = 28 - rear + by;
  const LEGS = [[[-3, 0], [-14, -14], [-20, 0]], [[-1, 0], [-8, -18], [-10, 0]], [[1, 0], [9, -18], [11, 0]], [[3, 0], [15, -14], [22, 0]], // far
    [[-4, 1], [-18, -10], [-25, 0]], [[-2, 1], [-11, -15], [-15, 0]], [[2, 1], [12, -15], [16, 0]], [[4, 1], [19, -10], [26, 0]]]; // near
  const leg = (t, L, i, R) => { const st = Math.round(p.sw * (i % 2 ? 1 : -1)), up2 = i === 4 && p.hit ? -4 : 0, hx = bx + L[0][0], hy = hem + L[0][1];
    limb(t, [[hx, hy, 1.1], [bx + L[1][0] + up2, hem + L[1][1] + up2, 0.8], [cx + L[2][0] + st + up2 * 2, gy - 0.4 + up2 * 2, 0.4]], R); px(t, bx + L[1][0] + up2, hem + L[1][1] + up2 - 1, ICE[5]); };
  part(g, t => LEGS.slice(0, 4).forEach((L, i) => leg(t, L, i, dk(CH, 0.42))));
  // her young, wrapped in silk, hanging from her hem
  for (const [dx, l] of [[-5, 6], [4, 8], [7, 4]]) { const x = bx + dx, y0 = hem - 1; ln(g, x, y0, x, y0 + l, SHROUD[4]); part(g, t => { ell(t, x, y0 + l + 3, 1.6, 3, SHROUD, { I: 0.1 }); for (let k = 0; k < 3; k++) ln(t, x - 1, y0 + l + 1 + k * 2, x + 1, y0 + l + 2 + k * 2, SHROUD[2]); if (hot) px(t, x, y0 + l + 2, COLD); }); }
  // the shroud: tall, hooded, falling to a ragged hem
  part(g, t => { const h = []; for (let k = 0; k <= 7; k++) h.push([bx + 8 - k * 16 / 7, hem + (k % 2 ? -3 : 0) + ((k + p.f) % 4 === 0 ? 1 : 0)]);
    pol(t, [[bx - 4, 3 - rear + by], [bx + 4, 2 - rear + by], [bx + 7, 10 - rear + by], [bx + 8, hem], ...h.slice(1, -1), [bx - 8, hem], [bx - 7, 10 - rear + by]], SHROUD, { I0: 0.55, grad: (x, y) => -(y - 6) * 0.008 });
    ln(t, bx - 2, 12 - rear + by, bx - 4, hem - 2, SHROUD[2]); ln(t, bx + 3, 12 - rear + by, bx + 5, hem - 3, SHROUD[2]); for (const [x, y] of h) px(t, Math.round(x), Math.round(y) - 1, SHROUD[5]); }, { grit: 0.08, seed: 18 });
  // the dark of the hood, the eyes and fangs in it
  const fx = bx - 2, fy = 8 - rear + by + (p.hit ? 1 : 0);
  part(g, t => { ell(t, fx, fy + 0.5, 4.4, 5, CH, { I: -0.3 }); }, { noOL: true });
  for (const [ex, ey, w] of [[-2, -1, 2], [1, -2, 2], [-3, 1, 1], [-1, 1, 1], [2, 0, 1], [3, 2, 1], [-1, -3, 1], [0, -4, 1]]) sock(g, fx + ex, fy + ey, eyeC, w);
  const fg = p.hit || p.sp ? 2 : 0; for (const s of [-1, 1]) { const x0 = fx + (s < 0 ? -1 : 1); ln(g, x0, fy + 3, x0 + s * (fg ? 1 : 0), fy + 7 + fg, SHROUD[5]); px(g, x0 + s * (fg ? 1 : 0), fy + 8 + fg, ICE[4]); px(g, x0 - s, fy + 4, SHROUD[3]); }
  // the near legs
  part(g, t => LEGS.slice(4).forEach((L, i) => leg(t, L, i + 4, CH)));
  // her hands: long, pale, too many joints in the fingers, cradling one of her young
  const ha = p.wind ? [bx - 10, 2 - rear] : p.hit ? [bx - 16, 14] : [bx - 9, 17 - rear + by];
  part(g, t => { limb(t, [[bx - 5, 12 - rear + by, 1], [(bx - 5 + ha[0]) / 2 - 1, (12 - rear + by + ha[1]) / 2 + 2, 0.8], [ha[0], ha[1], 0.6]], SHROUD); claws(t, ha[0], ha[1], -1, p.wind ? -0.6 : 0.6, 4, SHROUD[4], 4);
    if (!p.wind && !p.hit) { ell(t, ha[0] + 2, ha[1] + 2, 2.6, 1.6, SHROUD, { I: 0.15 }); for (let k = 0; k < 2; k++) ln(t, ha[0] + 1 + k * 2, ha[1] + 1, ha[0] + 2 + k * 2, ha[1] + 3, SHROUD[2]); } });
  for (let k = 0; k < (p.sp ? 5 : 3); k++) { const x = 3 + ((k * 13 + p.f * 3) % 48), y = gy - (k % 2); px(g, x, y, CH[3]); px(g, x + 1, y, CH[3]); px(g, x - 1, y + 1, CH[2]); px(g, x + 2, y + 1, CH[2]); px(g, x, y - 1, COLD); }
  return up(g);
};

const REDO8 = { 'crow:2': bride, 'toad:2': rotgullet, 'regent:2': thornKnight, 'crow:3': carrion, 'golem:3': glacier, 'spider:3': matriarch };
for (const kind of new Set(Object.keys(REDO8).map(k => k.split(':')[0]))) { const prev = BOSS_ART2[kind]; BOSS_ART2[kind] = a => { const fn = REDO8[kind + ':' + a.region]; return fn ? fn(a) : prev(a); }; }
bossArtCache.clear();
}
