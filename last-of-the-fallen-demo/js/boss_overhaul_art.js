// ===== Boss art overhaul (2026-12-29): seven bosses drawn new, in the hand of the kept redraws (js/redrawn/redraw_bosses_r6-r10.js) =====
// The helpers and palettes below are the ones the kept redraws use (round ten), so all of them share one set of colours and one light.
'use strict';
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
const SLAG = ['#08060a', '#141012', '#201a1a', '#2e2624', '#3e3430', '#524640'];
const ROTH = ['#120e08', '#261c0e', '#3e3016', '#5a461e', '#78602a', '#967c3c'];
const GILT = ['#3a2408', '#7a4e10', '#c08a28', '#f0c450', '#fff0b0'];
const APPLE = ['#1e0804', '#3e1208', '#5e1e0e', '#7e3016', '#9a4a24'];
const crack = (t, x, y, dx, dy, n, s, C) => { let fx = x, fy = y; for (let i = 0; i < n; i++) { const j = hsh(i, s, 9) - 0.5; fx += dx + j * 1.3 * Math.abs(dy); fy += dy + j * 1.3 * Math.abs(dx);
  const X = Math.round(fx), Y = Math.round(fy); if (t.get(X, Y)) t.set(X, Y, i < n * 0.55 ? C[0] : C[1]); } };
const dither = (g, pts, c, odd = 0) => { const t = new PG(g.w, g.h); t.poly(pts, '#000000'); for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (t.get(x, y) && (x + y + odd) % 2 === 0) g.set(x, y, c); return t; };
const snowTop = (t, k = 0.6, s = 5) => { const top = []; for (let y = 1; y < t.h; y++) for (let x = 0; x < t.w; x++) if (t.get(x, y) && !t.get(x, y - 1)) top.push([x, y]);
  for (const [x, y] of top) { t.set(x, y, ICE[5]); if (hsh(x, y, s) < k && t.get(x, y + 1)) t.set(x, y + 1, ICE[4]); } };
const rime = t => { for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const c = t.get(x, y); if (!c) continue; if ((x * 3 + y * 5) % 13 === 0) t.d[y * t.w + x] = mix(c, '#dff4ff', 0.3); else if ((x * 5 - y * 3 + 60) % 17 === 0) t.d[y * t.w + x] = mix(c, '#000814', 0.3); } };

// ================= ROUND TEN: three bosses, new designs again =================
// Every boss kept so far stands up like a person (or a person's shape gone wrong) with a pale or burning face and one light in it:
// the Cinder King, the First Fallen, the Harvest, the Kiln, the Widow, the Matriarch, the Bride and the Thornbound Knight.
// The three sent back again were all animals: a toad, a crow, a blob of ice. So these three stand up, and each has a face.
const HIDE = ['#0e100c', '#1a1e16', '#282e20', '#3a422c', '#4e5838', '#667048'];
const COAT = ['#0a0808', '#151110', '#211a17', '#2e2520', '#3e322a', '#504236'];


// =====================================================================================================================
// Four bosses drawn new for the art overhaul (2026-12-29), in the same hand as the kept redraws: a small sprite, dark muted
// colours, a dark outline round every part, lit from the top left, one light in the face, shown 3x. Bosses face LEFT.
// Poses follow each boss's own fight (bosses4.js to bosses6.js); nothing here changes a hit box.
// =====================================================================================================================

// ---------- Rotgullet: "empty inside. hungry inside." A rotten stump-giant rooted to the floor. Its upper trunk is a wide
// toad's skull with a grin from one side to the other and sick-green lights deep in the sockets; the grin opens on a hollow
// with a ribcage in it, and the bile at the bottom glows. Dead branches for arms, bad fruit hanging off them.
// Poses: 0/1 idle, 2 mouth wide (it gulps), 3 jaws clamped. Phase 2: the bark splits and the bile shows through. ----------
const stump = a => { const p = P(a), W = 44, H = 38, g = new PG(W, H), gy = H - 1, P2 = p.P2;
  const open = a.pose === 2 ? 1 : a.pose === 3 ? -1 : 0, sw = p.sw;
  // roots, gripping the floor
  part(g, t => { for (const R of [[[13, 29, 2.8], [7, 33, 2], [1, gy, 1.2]], [[31, 29, 2.8], [37, 33, 2], [43, gy, 1.2]], [[18, 31, 2.2], [15, gy, 1.4]], [[26, 31, 2.2], [30, gy, 1.4]], [[22, 32, 2], [22, gy, 1.5]]])
    limb(t, R, ROTH, { I: -0.05 }); }, { grit: 0.12, seed: 21 });
  // far branch arm (behind), with the bad fruit
  part(g, t => { limb(t, [[32, 14, 2], [37, 9 + sw, 1.4], [42, 6 + sw, 0.8]], dk(ROTH, 0.35)); ln(t, 37, 9 + sw, 40, 12 + sw, dk(ROTH, 0.35)[3]); ln(t, 39, 7 + sw, 41, 2 + sw, dk(ROTH, 0.35)[3]); });
  for (const [fx, fy] of [[40, 13 + sw], [36, 12 + sw]]) part(g, t => { ln(t, fx, fy - 2, fx, fy - 1, ROTH[2]); ell(t, fx, fy + 1, 1.6, 1.8, P2 ? BILE : APPLE, { I: P2 ? 0.1 : 0 }); px(t, fx - 1, fy, P2 ? BILE[5] : APPLE[4]); });
  // the trunk, grooved bark, moss on the shoulders
  part(g, t => { pol(t, [[6, gy - 1], [8, 30], [9.5, 22], [10.5, 13], [13, 7], [19, 4.5], [26, 4], [31, 7], [33.5, 13], [34.5, 22], [36, 30], [38, gy - 1]], ROTH, { I0: 0.46 });
    for (let x = 11; x <= 33; x += 3) for (let y = 6; y < gy - 1; y++) { const xx = x + Math.round(Math.sin(y * 0.45 + x) * 0.8); if (t.get(xx, y) && hsh(x, y, 4) > 0.2) t.set(xx, y, mix(t.get(xx, y), '#000000', 0.4)); }
    for (let x = 10; x <= 34; x++) for (let y = 5; y < 14; y++) if (t.get(x, y) && !t.get(x, y - 2) && hsh(x, y, 6) < 0.7) t.set(x, y, pickT(MOSS, 0.75, x, y)); }, { grit: 0.12, seed: 7 });
  // splintered crown where the tree snapped
  part(g, t => { const HS = [3, 6, 2, 5, 1, 4, 6, 2]; for (let k = 0; k < 8; k++) { const x = 12 + k * 3, h = HS[k], tl = (k % 3) - 1; pol(t, [[x - 1, 7], [x + tl, 7 - h], [x + 2, 7]], k % 3 ? ROTH : IVORY, { I0: 0.6 }); px(t, x + tl, 7 - h, IVORY[4]); } });
  // the near branch arm, reaching forward
  part(g, t => { const ex = 3, ey = 12 - (open > 0 ? 3 : 0) + sw; limb(t, [[12, 15, 2.2], [7, 13 - (open > 0 ? 2 : 0), 1.6], [ex, ey, 0.9]], ROTH); claws(t, ex, ey, -1, 0, 3, ROTH[4], 2); ln(t, 7, 13, 6, 9, ROTH[3]); }, { grit: 0.08, seed: 9 });
  // the grin: a hollow from side to side; ribs inside, bile pooled at the bottom, splinter teeth top and bottom
  const m0 = 18 - (open > 0 ? 2 : 0) + (open < 0 ? 2 : 0), m1 = 27 + (open > 0 ? 3 : 0) - (open < 0 ? 2 : 0), mx0 = 12, mx1 = 32;
  for (let y = m0; y <= m1; y++) for (let x = mx0; x <= mx1; x++) { const e = ((x + 0.5 - 22) / 10.5) ** 2 + ((y + 0.5 - (m0 + m1) / 2) / ((m1 - m0) / 2 + 0.6)) ** 2; if (e > 1) continue;
    const k = (y - m0) / (m1 - m0); g.set(x, y, k > 0.72 ? pickT(GLOW, 0.35 + (k - 0.72) * 2 + (P2 ? 0.2 : 0), x, y, 0.5) : k > 0.5 ? '#0e1406' : OL); }
  for (const rx of [16, 19, 22, 25, 28]) for (let y = m0 + 2; y <= m1 - 3; y++) { const x = rx + Math.round(Math.sin((y - m0) / (m1 - m0) * 3.1) * (rx < 22 ? -1 : rx > 22 ? 1 : 0)); if (g.get(x, y) === OL || g.get(x, y) === '#0e1406') g.set(x, y, y < m0 + 4 ? IVORY[3] : IVORY[2]); }
  ln(g, 22, m0 + 1, 22, m1 - 3, IVORY[1]);
  for (let x = mx0 + 2; x <= mx1 - 2; x += 2) { const up = 2 + ((x >> 1) % 2); for (let i = 0; i < up; i++) { px(g, x, m0 + i, i === up - 1 ? IVORY[3] : IVORY[5]); px(g, x + 1, m1 - i, i === up - 1 ? IVORY[2] : IVORY[4]); } }
  if (open >= 0) for (const [dx, l] of [[15, 2 + (p.f & 1)], [21, 3], [27, 2]]) for (let i = 1; i <= l; i++) px(g, dx, m1 + i, i === l ? BILE[2] : BILE[3]);
  // the sockets, deep, with the sick-green lights in them
  const ey = 12 - (open > 0 ? 1 : 0);
  for (const ex of [16, 27]) { ell(g, ex, ey, 2.6, 2.1, ['#000000', OL, OL], { c: OL }); px(g, ex - 1, ey, GLOW[P2 ? 4 : 3]); px(g, ex, ey, GLOW[P2 ? 4 : 3]); px(g, ex, ey - 1, GLOW[2]); if (P2) px(g, ex - 1, ey - 1, GLOW[4]); }
  ln(g, 13, ey - 3, 18, ey - 2, ROTH[1]); ln(g, 25, ey - 2, 30, ey - 3, ROTH[1]);
  // phase 2: the bark split, bile showing through
  if (P2) { for (const [x, y, dx, dy, s] of [[11, 22, 0.3, 1, 3], [33, 20, -0.3, 1, 5], [20, 5, 0.2, 1, 8]]) crack(g, x, y, dx, dy, 7, s, [BILE[4], BILE[2]]); }
  // flies
  for (let k = 0; k < (P2 ? 6 : 4); k++) { const fx = 6 + ((k * 11 + p.f * 3) % 34), fy = 1 + ((k * 7 + p.f * 2) % 6); if (!g.get(fx, fy)) px(g, fx, fy, '#141008'); }
  return up(g);
};

// ---------- The Glacier Colossus: "a furnace gone cold with its keepers inside". A tall giant of stone and ice standing
// upright; its chest is the firebox, glassed over with ice, and the keepers it froze are still in there, hands against the glass.
// An iron furnace hood for a head with cold vents for eyes; a ridge of ice up its back; one great ice-sheathed fist on a shackle.
// Poses: 0/1 stand, 2 fist raised, 3 stomp, 4 grab (arm out), 6 curled into a rolling ball. Phase 2: cracks and the keepers wake. ----------
const glacierT = a => { const p = P(a), W = 34, H = 40, g = new PG(W, H), gy = H - 1, P2 = p.P2, by = p.s > 1 ? 1 : 0;
  const ST = ['#0c1018', '#162030', '#223044', '#324458', '#465c72', '#62788e'], HD = ['#0c0c12', '#181a22', '#262a34', '#383e4a', '#4e5664', '#6a7280'];
  const glowC = ['#2a4a6a', '#5a8ab0', COLD, '#e8ffff'];
  if (a.pose === 6) { // rolled up: a boulder of ice and stone, the hood tucked in, the ridge spikes all round
    const cx = 17, cy = 25, r = 12.5, spin = p.f;
    part(g, t => { for (let k = 0; k < 9; k++) { const an = k / 9 * 6.28 + spin * 0.35; pol(t, [[cx + Math.cos(an - 0.2) * r, cy + Math.sin(an - 0.2) * r], [cx + Math.cos(an) * (r + 5), cy + Math.sin(an) * (r + 5)], [cx + Math.cos(an + 0.2) * r, cy + Math.sin(an + 0.2) * r]], ICE, { I0: 0.7 }); } });
    part(g, t => { ell(t, cx, cy, r, r, ST); rime(t); for (let k = 0; k < 4; k++) { const an = k * 1.6 + spin * 0.6; crack(t, Math.round(cx + Math.cos(an) * 3), Math.round(cy + Math.sin(an) * 3), Math.cos(an), Math.sin(an), 9, k + 2, [P2 ? '#e8ffff' : COLD, glowC[1]]); } snowTop(t, 0.5, 4); }, { grit: 0.1, seed: 5 });
    ell(g, cx - 4, cy - 2, 2, 1.4, HD, { c: OL }); px(g, cx - 5, cy - 2, glowC[3]); ell(g, cx + 3, cy - 2, 2, 1.4, HD, { c: OL }); px(g, cx + 2, cy - 2, glowC[3]);
    return up(g); }
  const raise = a.pose === 2, stomp = a.pose === 3, grab = a.pose === 4;
  // the ice ridge up its back (right side), taller than the head: the shape you know it by
  part(g, t => { for (const [x, y, h, w] of [[24, 12, 9, 2.4], [27, 17, 8, 2.2], [21, 9, 7, 2], [29, 23, 6, 2]]) pol(t, [[x - w, y + 3], [x + 1, y - h - by], [x + w + 1, y + 3]], ICE, { I0: 0.66 }); });
  // far arm, hanging behind
  part(g, t => { limb(t, [[24, 11 + by, 2.6], [27, 20 + by, 2.2], [26, 28, 2]], dk(ST, 0.45)); ell(t, 26, 29, 2.4, 2, dk(ST, 0.45)); });
  // legs: two pillars
  part(g, t => { limb(t, [[20, 27, 3], [21, 33, 2.8], [21, gy - 1, 2.6]], dk(ST, 0.32)); ell(t, 21, gy - 0.6, 3.6, 1.3, dk(ST, 0.32));
    limb(t, [[13, 27, 3.2], [12, 33, 3], [12, gy - 1, 2.8]], ST); ell(t, 11, gy - 0.6, 4, 1.4, ST); snowTop(t, 0.3, 2); }, { grit: 0.1, seed: 2 });
  // the body: tall, squared shoulders, stone cracked with cold light
  part(g, t => { pol(t, [[7, 10 + by], [10, 6 + by], [17, 5 + by], [24, 6 + by], [27, 10 + by], [26, 20 + by], [24, 28], [10, 28], [7, 19 + by]], ST, { I0: 0.5 }); rime(t);
    for (const q of [[[25, 9 + by], [23, 14 + by], [25, 19 + by]], [[9, 14 + by], [10, 18 + by]]]) for (let i = 0; i < q.length - 1; i++) ln(t, q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], P2 ? '#e8ffff' : COLD);
    if (P2) for (const q of [[[8, 22], [11, 26]], [[22, 26], [25, 22]], [[14, 6 + by], [16, 8 + by]]]) ln(t, q[0][0], q[0][1], q[1][0], q[1][1], '#e8ffff'); snowTop(t, 0.6, 3); }, { grit: 0.1, seed: 4 });
  // the firebox, glassed over with ice; two keepers frozen in it
  const fx0 = 11, fx1 = 22, fy0 = 11 + by, fy1 = 24 + by, D = ['#0a0e16', '#121a26', '#1c2838', '#283a50', '#344a64'];
  part(g, t => { for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) { if (y - fy0 < 2 && Math.abs(x - (fx0 + fx1) / 2) > 3 + (y - fy0) * 2) continue;
      t.set(x, y, pickT(ICE, 0.92 - (y - fy0) / (fy1 - fy0) * 0.4 + Math.sin(x * 1.1 + y * 0.7 + p.f) * 0.06, x, y, 0.5)); }
    // the keepers: a head and shoulders each, pale eyes; one hand flat on the glass
    for (const [kx, ky, s] of [[14, fy0 + 3, 1], [19, fy0 + 5, 0.85]]) { ell(t, kx, ky + 6 * s, 3.4 * s, 2.6 * s, D, { I: -0.42 }); ell(t, kx, ky, 2.1 * s + 0.3, 2.3 * s + 0.3, D, { I: -0.3 });
      px(t, kx - 1, ky, P2 ? '#e8ffff' : ICE[4]); px(t, kx + 1, ky, P2 ? '#e8ffff' : ICE[4]); }
    ell(t, 13, fy0 + 11, 1.6, 1.4, WSKIN, { I: 0.2 }); for (let k = -1; k <= 1; k++) px(t, 13 + k, fy0 + 9, WSKIN[4]);
    ln(t, fx1 - 1, fy0 + 2, fx1 - 3, fy0 + 5, ICE[5]); }, { ol: '#0a1220' });
  // the iron rim of the firebox, studded
  for (let x = fx0 - 1; x <= fx1 + 1; x++) { px(g, x, fy1 + 1, HD[2]); if (x % 3 === 0) px(g, x, fy1 + 1, HD[5]); }
  for (let y = fy0 + 2; y <= fy1; y++) { px(g, fx0 - 1, y, HD[2]); px(g, fx1 + 1, y, HD[3]); }
  // near arm: long, the fist sheathed in ice, a shackle and a broken chain
  const A = raise ? [[11, 9 + by, 3], [6, 4, 2.6], [5, -1, 2.4]] : stomp ? [[11, 10 + by, 3], [6, 22, 2.6], [5, 33, 2.4]] : grab ? [[11, 10 + by, 3], [4, 14, 2.6], [-1, 16, 2.4]] : [[11, 10 + by, 3], [6, 19 + by, 2.6], [5, 27, 2.4]];
  const fist = raise ? [5, 2] : stomp ? [5, 35] : grab ? [1, 16] : [5, 30];
  part(g, t => { limb(t, A, ST); ell(t, fist[0], fist[1], 3.6, 3.2, ST); rime(t);
    const d = raise ? -1 : 1; if (!grab) for (let k = -1; k <= 1; k++) pol(t, [[fist[0] + k * 2 - 0.8, fist[1] + d * 2], [fist[0] + k * 2, fist[1] + d * 5], [fist[0] + k * 2 + 0.8, fist[1] + d * 2]], ICE, { I0: 0.75 });
    else claws(t, fist[0] - 2, fist[1], -1, 0, 3, ICE[5], 3);
    const [wx, wy] = A[2]; for (let k = 0; k < 4; k++) px(t, wx + 2 + (k & 1), wy + 1 + k, HD[k % 2 ? 2 : 4]); snowTop(t, 0.4, 8); }, { grit: 0.08, seed: 8 });
  if (stomp) for (let k = 0; k < 4; k++) pol(g, [[k * 3, gy + 1], [k * 3 + 1, gy - 3 - (k % 2) * 2], [k * 3 + 2, gy + 1]], ICE, { I0: 0.72 });
  // the head: an iron furnace hood with a cold flue, two vents for eyes, a grate of a mouth with icicle teeth
  const hx = 13, hy = 5 + by + (stomp ? 2 : 0);
  part(g, t => { ell(t, hx, hy, 4.4, 4, HD, { I: 0.08 }); pol(t, [[hx - 5, hy + 2], [hx + 4, hy + 2], [hx + 4, hy + 5], [hx - 4, hy + 5]], HD, { I0: 0.4 }); t.rect(hx + 1, hy - 7, 2, 4, HD[2]); px(t, hx + 1, hy - 7, HD[4]); rime(t); snowTop(t, 0.7, 6); }, { grit: 0.08, seed: 6 });
  for (const ex of [hx - 3, hx + 1]) { sock(g, ex, hy - 1, OL, 3); sock(g, ex, hy, OL, 3); sock(g, ex, hy - 1 + 0, OL, 3); px(g, ex + 1, hy - 1, glowC[3]); px(g, ex + 1, hy, glowC[2]); }
  for (let x = hx - 3; x <= hx + 2; x++) { px(g, x, hy + 3, x % 2 ? glowC[P2 ? 3 : 2] : OL); px(g, x, hy + 4, OL); }
  for (const [dx, l] of [[-3, 2], [-1, 2 + (p.f & 1)], [1, 2]]) for (let i = 1; i <= l; i++) px(g, hx + dx, hy + 4 + i, i === l ? ICE[3] : ICE[5]);
  for (let k = 0; k < 4; k++) { const y = hy - 9 - k, x = hx + 2 + Math.round(Math.sin(k * 1.1 + p.f) * 1.2); if (y >= 0) px(g, x, y, k % 2 ? ICE[3] : ICE[4]); }
  return up(g);
};

// ---------- The Furnace Knell: a great cast-iron bell hung on three chains (the chains are drawn by its fight), its waist cast
// with a grim face. As it heats the eyes, the mouth-crack and the rim go from dull red to orange to white, and molten iron drips
// from the lip. Poses 0/1/2 = how hot it is. Phase 2: the bell lies broken and its clapper crawls out, a molten iron ball on four
// iron limbs with a face of its own (poses 0/1 skitter, 2 leap, 3 spin). ----------
const knellT = a => { const p = P(a);
  if (p.P2) { const W = 18, H = 15, g = new PG(W, H), gy = H - 1, leap = a.pose === 2, spin = a.pose === 3, st = a.pose === 1 ? 1 : 0, cy = leap ? 6 : 8, cx = 9;
    const glow = spin ? 5 : 4;
    // four iron limbs: bent, the claw tips on the floor (tucked for a leap, splayed for a spin)
    part(g, t => { for (const s of [-1, 1]) for (const k of [0, 1]) { const kx = cx + s * (3 + k * 2), fx = cx + s * (leap ? 3 + k * 2 : spin ? 8 : 6 + k * 2) + (k ? st * s : -st * s), fy = leap ? cy + 6 : gy;
      limb(t, [[cx + s * 2, cy + 1, 1], [kx + s * 2, cy - 2 + k, 0.8], [fx, fy, 0.6]], k ? dk(IRON, 0.3) : IRON); } });
    // the ball: black iron split by molten cracks, a stump of chain on top
    part(g, t => { ell(t, cx, cy, 5.4, 5, IRON, { I: 0.05 }); for (let k = 0; k < 5; k++) { const an = k * 1.3 + (spin ? p.f * 0.8 : 0); crack(t, Math.round(cx + Math.cos(an) * 2), Math.round(cy + Math.sin(an) * 2), Math.cos(an), Math.sin(an), 4, k + 1, [EMB[glow], EMB[3]]); }
      for (let k = 0; k < 3; k++) { px(t, cx, cy - 6 - k * 2, IRON[3]); px(t, cx, cy - 7 - k * 2, IRON[4]); px(t, cx + (k % 2 ? 1 : -1), cy - 7 - k * 2, IRON[2]); } }, { grit: 0.1, seed: 4 });
    // its face: two burning eyes and a jagged grin
    sock(g, cx - 3, cy - 1, EMB[5], 2); sock(g, cx + 1, cy - 1, EMB[5], 2); px(g, cx - 3, cy - 2, OL); px(g, cx + 2, cy - 2, OL);
    for (let x = cx - 3; x <= cx + 2; x++) px(g, x, cy + 2 + (x % 2), x % 2 ? EMB[4] : EMB[2]);
    if (spin) sparks(g, 1, W - 2, cy - 2, 6, p.f, [EMB[4], EMB[5], EMB[3]], -1, 7);
    return up(g); }
  const W = 30, H = 31, g = new PG(W, H), heat = Math.min(2, a.pose), cx = 15;
  const hot = [[EMB[1], EMB[2], EMB[0]], [EMB[3], EMB[4], EMB[2]], [EMB[5], '#ffffff', EMB[4]]][heat];
  // the crown: three cast lugs the chains hang from
  part(g, t => { ell(t, 15, 5, 4.5, 2.2, IRON); for (const lx of [12, 15, 18]) { ell(t, lx, 2.2, 1.4, 1.6, IRON, { I: 0.1 }); px(t, lx, 2, OL); } });
  // the bell: shoulder, waist, the flared lip
  part(g, t => { pol(t, [[11, 5.5], [19, 5.5], [22.5, 7], [24, 10], [24, 15], [25, 20], [27, 23.5], [29.5, 27], [0.5, 27], [3, 23.5], [5, 20], [6, 15], [6, 10], [7.5, 7]], IRON, { I0: 0.46 }); ell(t, 15, 9, 9, 4, IRON, { clip: (x, y) => y < 9 });
    for (const y of [8, 21]) for (let x = 0; x < W; x++) if (t.get(x, y)) { t.set(x, y, IRON[4]); if (t.get(x, y + 1)) t.set(x, y + 1, IRON[1]); }
    for (let x = 7; x <= 23; x += 2) if (t.get(x, 23)) px(t, x, 23, IRON[3]);
    // the lip: a band of heat
    for (let x = 0; x < W; x++) for (let y = 25; y <= 27; y++) if (t.get(x, y)) t.set(x, y, y === 27 ? hot[2] : y === 26 ? hot[0] : mix(t.get(x, y), hot[0], 0.4));
    if (heat >= 1) for (const [x0, y0, x1, y1] of [[8, 25, 10, 19], [21, 25, 20, 18], [15, 25, 16, 21], [4, 25, 6, 20], [26, 25, 24, 21]]) ln(t, x0, y0, x1, y1, heat >= 2 ? hot[1] : hot[0]);
    if (heat >= 2) tint(t, (x, y) => y > 17, EMB[3], 0.18); }, { grit: 0.08, seed: 3 });
  // the cast face: a heavy brow, two hollow eyes and a down-turned crack of a mouth
  const fy = 12;
  ln(g, 9, fy - 2, 13, fy - 1, IRON[5]); ln(g, 17, fy - 1, 21, fy - 2, IRON[5]); ln(g, 9, fy - 1, 13, fy, OL); ln(g, 17, fy, 21, fy - 1, OL);
  for (const ex of [10, 18]) { sock(g, ex, fy + 1, OL, 3); sock(g, ex, fy + 2, OL, 3); px(g, ex + 1, fy + 1, hot[1]); px(g, ex + 1, fy + 2, hot[0]); if (heat) px(g, ex, fy + 2, hot[0]); }
  ln(g, 15, fy + 1, 15, fy + 5, IRON[1]); px(g, 14, fy + 6, IRON[4]); px(g, 16, fy + 6, IRON[4]);
  for (let x = 11; x <= 19; x++) px(g, x, fy + 8 + Math.round(Math.abs(x - 15) / 3), Math.abs(x - 15) < 3 ? hot[0] : OL);
  // the mouth of the bell from below: dark, the clapper glowing inside
  for (let x = 2; x <= 27; x++) px(g, x, 28, OL); ell(g, cx, 28.6, 2.2, 1.4, EMB, { c: hot[1] });
  // molten iron dripping off the lip
  if (heat >= 1) for (const [dx, l] of [[6, 1 + (p.f & 1)], [13, 2], [22, 1 + ((p.f >> 1) & 1)]]) for (let i = 1; i <= l; i++) px(g, dx, 28 + i, i === l ? hot[1] : hot[0]);
  return up(g);
};

// ---------- The Veiled Cantor: "she sings the names of the burned". A tall singer in black lace with no face: only a burning
// mouth showing through the veil. A crown of candles on her hood; censers swinging from her hands. Poses: 0/1 drift, 2 sing
// (arms wide, the mouth open), 3 cast (one arm out). Phase 2: the veil has burned through at the mouth. ----------
const cantorT = a => { const p = P(a), W = 20, H = 38, g = new PG(W, H), sing = a.pose === 2, cast = a.pose === 3, by = p.s > 1 ? 1 : 0, P2 = p.P2;
  const LACE = VEIL, mouth = sing ? 2 : 1;
  // the veil, falling down her back
  part(g, t => { pol(t, [[11, 3 + by], [15, 6 + by], [17, 18 + by], [16, 26], [13, 20 + by]], dk(LACE, 0.2), { I0: 0.4 }); for (let y = 8; y < 26; y += 2) for (let x = 12; x <= 17; x++) if (t.get(x, y) && (x + y) % 3 === 0) px(t, x, y, LACE[4]); });
  // the gown: narrow at the waist, falling wide; its hem in tatters that drift; lace in a lattice
  part(g, t => { pol(t, [[7, 16 + by], [13, 16 + by], [18, 34], [2, 34]], CLOTH, { I0: 0.42 });
    for (let x = 2; x <= 18; x += 2) { const l = 1 + ((x * 3 + p.f) % 3); for (let i = 0; i < l; i++) px(t, x + ((i + p.f) % 2 ? 0 : 0), 35 + i, CLOTH[i ? 1 : 2]); }
    for (let y = 18; y < 34; y++) for (let x = 2; x <= 18; x++) if (t.get(x, y) && ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0)) t.set(x, y, LACE[3]);
    for (let y = 22; y <= 33; y += 5) for (let x = 3; x <= 17; x++) if (t.get(x, y)) t.set(x, y, GOLD[1]); }, { grit: 0.05, seed: 3 });
  // the bodice and the arms in lace sleeves
  part(g, t => { pol(t, [[7, 8 + by], [13, 8 + by], [13.5, 17 + by], [6.5, 17 + by]], LACE, { I0: 0.5 }); for (let y = 14 + by; y <= 17 + by; y++) px(t, 10, y, GOLD[1]); });
  const arm = (t, pts) => { limb(t, pts, LACE); const [hx, hy] = pts[pts.length - 1]; ell(t, hx, hy, 0.9, 0.9, PALE, { I: 0.3 }); };
  let censer = [];
  part(g, t => { if (sing) { arm(t, [[7, 9 + by, 1.2], [3, 6 + by, 1], [1, 2 + by, 0.8]]); arm(t, [[13, 9 + by, 1.2], [17, 6 + by, 1], [19, 2 + by, 0.8]]); censer = [[1, 3 + by], [19, 3 + by]]; }
    else if (cast) { arm(t, [[7, 9 + by, 1.2], [3, 11 + by, 1], [0, 11 + by, 0.8]]); arm(t, [[13, 9 + by, 1.2], [14, 13 + by, 1], [12, 16 + by, 0.8]]); censer = [[0, 12 + by]]; }
    else { arm(t, [[7, 9 + by, 1.2], [5, 13 + by, 1], [6, 17 + by, 0.8]]); arm(t, [[13, 9 + by, 1.2], [15, 13 + by, 1], [14, 17 + by, 0.8]]); censer = [[6, 18 + by], [14, 18 + by]]; } });
  // the censers on their chains, smoking embers
  for (const [cx0, cy0] of censer) { const sw2 = p.sw, ex = cx0 + sw2, ey = cy0 + 5; ln(g, cx0, cy0, ex, ey - 1, GOLD[2]); part(g, t => { ell(t, ex, ey, 1.5, 1.3, GOLD); px(t, ex, ey + 1, EMB[3]); }); if (!g.get(ex, ey - 3)) px(g, ex + (p.f & 1), ey - 3, ASH[3]); }
  // the head: a tall hood of black lace; no face behind it, only the mouth, burning
  part(g, t => { pol(t, [[10, 1 + by], [13.5, 5 + by], [14.5, 11 + by], [13, 13 + by], [7, 13 + by], [5.5, 11 + by], [6.5, 5 + by]], LACE, { I0: 0.42 });
    for (let y = 1 + by; y <= 10 + by; y++) for (let x = 6; x <= 14; x++) if (t.get(x, y) && (x + y) % 2 === 0 && y > 2 + by) t.set(x, y, mix(t.get(x, y), '#000000', 0.45)); });
  for (let k = 0; k < mouth + 1; k++) { sock(g, 8, 7 + by + k, k === 0 ? EMB[2] : EMB[4], 3); if (sing || P2) px(g, 9, 7 + by + k, EMB[5]); }
  for (let k = 0; k < 6; k++) { const x = 7 + ((k * 5) % 7), y = 6 + by + ((k * 3) % 5); if (g.get(x, y) && (x + y) % 2) px(g, x, y, mix(EMB[2], LACE[2], 0.6)); }
  if (P2) { px(g, 7, 8 + by, EMB[3]); px(g, 11, 7 + by, EMB[3]); px(g, 10, 9 + by + mouth, EMB[2]); }
  // the crown of candles, each with a small flame
  for (const [cx0, base] of [[8, 3 + by], [10, 1 + by], [12, 3 + by]]) { px(g, cx0, base, IVORY[4]); px(g, cx0, base - 1, IVORY[5]); px(g, cx0, base - 2, (p.f + cx0) % 3 ? EMB[3] : EMB[4]); if (base - 3 >= 0) px(g, cx0, base - 3, (p.f + cx0) % 2 ? EMB[5] : EMB[4]); }
  return up(g);
};

window.BOSS_OVERHAUL_ART = { stump, glacier: glacierT, knell: knellT, cantor: cantorT };

// ---------- Compact redraws. These three bosses fight low and wide (the Widow, the Matriarch) or as a small flier (the Carrion), so
// the tall standing redraws from the checklist would hang far outside what can be hit. Each is drawn again at their size, keeping
// what the kept redraw had: the Widow's skull face and burning mark, the Matriarch's frost crown and blue eyes in a glass body, the
// Carrion's bald head, pale ruff and icicles. Legs are single clean strokes so eight of them never turn to noise. ----------
const flipV = g => { const o = new PG(g.w, g.h); for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const c = g.get(x, y); if (c) o.set(x, g.h - 1 - y, c); } return o; };
// one spider leg: root on the body, a knee high above it, the foot on the floor; a lit pixel on the knee
const legS = (t, r, k, f, c, hi) => { ln(t, r[0], r[1], k[0], k[1], c); ln(t, k[0], k[1], f[0], f[1], c); px(t, k[0], k[1], hi); };

// a low spider, facing left. o: W, H, body palette B, leg colours, head(g, hx, hy) draws the face, back(g, ax, ay) the mark on the abdomen
const spider = (a, o) => { const q = a.pose, p = P(Object.assign({}, a, { pose: q === 3 ? 0 : q })), W = o.W, H = o.H, g = new PG(W, H), gy = H - 1;
  const rear = q === 2, strike = q === 3 && o.strike, st = q === 1 ? 1 : 0, by = p.s > 1 ? 1 : 0, ax = o.ax, ay = o.ay + by, cx0 = o.cx, cy0 = o.cy + by;
  const hx = o.hx - (rear ? 1 : 0), hy = o.hy + by - (rear ? 4 : 0);
  // legs: four on the far side (dark), four on the near side (lit). knees stand above the body; the step lifts alternate feet
  const roots = [0, 1, 2, 3].map(i => [cx0 - 2 + i * 1.6, cy0 + 1]), KN = o.knees, FT = o.feet;
  const leg = (t, i, far) => { const lift = (i + st + (far ? 1 : 0)) % 2 && q === 1 ? 1 : 0, dx = far ? 2 : 0, r = [Math.round(roots[i][0] + dx * 0.5), Math.round(roots[i][1] - (far ? 1 : 0))];
    let k = [KN[i][0] + dx, KN[i][1] + (far ? 1 : 0) - lift + by], f = [FT[i][0] + dx, gy - lift];
    if (i === 0 && (rear || strike)) { k = [hx - 3 + dx, hy - 5 + (strike ? 4 : 0)]; f = strike ? [hx - 8 + dx, gy] : [hx - 6 + dx, Math.max(0, hy - 9)]; }
    legS(t, r, k, f, far ? o.legFar : o.leg, far ? o.legFar : o.legHi); };
  part(g, t => { for (let i = 0; i < 4; i++) leg(t, i, 1); }, { noOL: 1 });
  // abdomen and body
  part(g, t => { ell(t, ax, ay, o.arx, o.ary, o.B, { I: 0.12 }); ell(t, cx0, cy0, 4.2, 3, o.B, { I: 0.05 }); if (o.back) o.back(t, ax, ay); }, { grit: o.grit === undefined ? 0.04 : o.grit, seed: 2, ol: o.ol });
  // near legs over the body, outlined so they read against it; then the head and face over the roots of the legs
  part(g, t => { for (let i = 0; i < 4; i++) leg(t, i, 0); }, { ol: o.ol });
  part(g, t => o.head(t, hx, hy, strike), { ol: o.ol });
  if (o.face) o.face(g, hx, hy);
  if (o.after) o.after(g, ax, ay, hx, hy);
  return g;
};

// The Cinder Widow: glossy black; a bone skull for a face with ember eyes and two fangs; the burning hourglass on her belly and a
// flame-crack across her back; a trail of glowing silk from her spinnerets. Poses 0 idle, 1 step, 2 rear, 3 on her back; 4-7 the
// same hanging from the ceiling (drawn upside down).
const widowT = a => { const ceiling = a.pose >= 4, q = ceiling ? a.pose - 4 : a.pose, onBack = q === 3, P2 = a.phase > 1;
  const SH = ['#0a080c', '#161116', '#241c22', '#342a30', '#4a3e44', '#66585c'];
  const g = spider(Object.assign({}, a, { pose: q }), { W: 36, H: 20, ax: 26, ay: 9, arx: 8.5, ary: 6.4, cx: 15, cy: 11, hx: 8, hy: 12, B: SH, ol: OL,
    leg: SH[3], legHi: SH[5], legFar: SH[1],
    knees: [[5, 4], [10, 2], [21, 2], [29, 3]], feet: [[0], [6], [25], [35]],
    back: (t, x, y) => { // the hourglass, low on the belly, and the burning seam along the back
      for (const [dx, dy] of [[-1, 3], [0, 3], [1, 3], [0, 4], [-1, 5], [0, 5], [1, 5]]) px(t, x + dx, y + dy, P2 ? EMB[5] : EMB[3]);
      for (let k = -5; k <= 4; k++) px(t, x + k, y - 5 + Math.round(Math.abs(k) * 0.25), (k + 1) % 3 ? EMB[2] : EMB[4]); },
    head: (t, x, y) => { ell(t, x, y, 3.2, 2.9, BONE, { I: 0.12 }); },
    face: (t, x, y) => { sock(t, x - 2, y - 1, OL, 2); sock(t, x + 1, y - 1, OL, 2); px(t, x - 1, y - 1, P2 ? EMB[5] : EMB[4]); px(t, x + 1, y - 1, EMB[3]);
      px(t, x, y + 1, OL); for (const fx of [x - 2, x + 1]) { px(t, fx, y + 3, BONE[4]); px(t, fx, y + 4, BONE[2]); } },
    after: (t, x, y) => { for (let k = 0; k < 3; k++) { const sy = y - 1 + k * 2; px(t, x + 9, sy, k === 1 ? EMB[4] : EMB[2]); px(t, x + 10, sy + 1, EMB[1]); }
      if (P2) for (const [cx, cy, dx, dy, s] of [[x - 3, y - 2, 1, 0.4, 2], [x + 2, y + 1, 1, -0.3, 4]]) crack(t, cx, cy, dx, dy, 4, s, [EMB[5], EMB[3]]); } });
  let out = up(g); if (ceiling !== onBack) out = flipV(out); return out;
};

// The Shiver Matriarch: a long-legged glass spider, pale and cold, the frozen brood dark inside her; a crown of three ice spikes,
// a cluster of blue eyes, sickle fangs. Poses 0 idle, 1 step, 2 rear, 3 strike (the foreleg stabs down).
const matriarchT = a => { const P2 = a.phase > 1, GL = ['#16202c', '#2a3e52', '#486680', '#7698b0', '#a6c6d8', '#dcf0f6'];
  const g = spider(a, { W: 38, H: 20, ax: 27, ay: 10, arx: 9, ary: 6, cx: 16, cy: 12, hx: 10, hy: 12, B: GL, ol: '#0a1018', strike: 1, grit: 0,
    leg: GL[2], legHi: GL[4], legFar: '#1c2a38',
    knees: [[5, 3], [11, 1], [22, 1], [31, 2]], feet: [[0], [7], [27], [37]],
    back: (t, x, y) => { for (const [dx, dy] of [[-4, 0], [-1, 1], [2, -1], [-2, -2], [1, 3], [4, 1]]) { px(t, x + dx, y + dy, GL[0]); px(t, x + dx + 1, y + dy, GL[1]); }
      for (let k = -6; k <= 5; k += 2) px(t, x + k, y - 5 + (Math.abs(k) > 3 ? 1 : 0), GL[5]); },
    head: (t, x, y, strike) => { ell(t, x, y, 3.2, 2.6, GL, { I: 0.1 }); for (const [sx, h] of [[x - 2, 3], [x, 5], [x + 2, 3]]) pol(t, [[sx - 0.8, y - 2], [sx, y - 2 - h], [sx + 0.8, y - 2]], ICE, { I0: 0.8 });
      const d = strike ? 2 : 0; ln(t, x - 2, y + 2, x - 3, y + 4 + d, GL[4]); ln(t, x, y + 2, x, y + 4 + d, GL[4]); },
    face: (t, x, y) => { for (const [dx, dy] of [[-2, -1], [0, -1], [-1, 0], [1, 0]]) px(t, x + dx, y + dy, P2 ? '#ffffff' : COLD); },
    after: (t, x, y) => { if (P2) for (const [cx, cy, dx, dy, s] of [[x - 4, y - 3, 1, 0.5, 3], [x + 3, y, -1, 0.4, 5]]) crack(t, cx, cy, dx, dy, 5, s, ['#ffffff', COLD]); } });
  return up(g);
};

// The Frostbitten Carrion: a black frost-vulture, side on, facing left. Fingered wings rimed white along their edges with icicles
// under them; a ruff of pale feathers; a long bare neck and a bald, hooked head with a red eye; talons hanging.
// Poses 0/1 hover (wings up / down), 2 spread (both wings raised wide), 3 dive (swept back), 4 eat (on the ground, mantled), 5 carry.
const carrionT = a => { const p = P(a), W = 30, H = 22, g = new PG(W, H), gy = H - 1, q = a.pose, P2 = a.phase > 1;
  const FE = ['#0a0c12', '#151a24', '#222a38', '#34404e', '#4c5c6c', '#7a90a0'], SKIN = ['#2a1c1e', '#4e3436', '#7a5658', '#a07a78', '#c8a8a0'], BK = ['#2e2614', '#5c4c24', '#94803e', '#c8b878'];
  const down = q <= 1 ? !!(p.f & 2) : q === 5, spread = q === 2, dive = q === 3, eat = q === 4, cx = 17, cy = eat ? 15 : 12;
  // a wing: dir d from the shoulder, its trailing edge toward n; four separate primaries at the tip
  const wing = (t, S, d, L, R, rim) => { const n = [d[1] > 0 ? -d[1] : d[1] * -1, d[0]].map(v => v), nn = Math.abs(n[0]) < 1e-6 && Math.abs(n[1]) < 1e-6 ? [1, 0] : n;
    const tn = (nn[0] < 0 ? [-nn[0], -nn[1]] : nn); // the trailing edge points back (+x)
    const at = (u, v) => [S[0] + d[0] * u + tn[0] * v, S[1] + d[1] * u + tn[1] * v];
    pol(t, [at(0, -0.5), at(L * 0.6, -1), at(L * 0.6, 4), at(L * 0.25, 5), at(0, 3.5)], R, { I0: 0.42 });
    for (let k = 0; k < 5; k++) { const b = at(L * 0.52, 0.2 + k * 0.9), e = at(L - k * 0.9, -0.4 + k * 2.4); limb(t, [[b[0], b[1], 0.75], [e[0], e[1], 0.45]], R); }
    for (let u = 1; u < L * 0.55; u += 1) { const e = at(u, 1); px(t, Math.round(e[0]), Math.round(e[1]), R[3]); }
    if (rim) { for (let u = 1; u < L * 0.6; u += 1.5) { const e = at(u, -0.5); px(t, Math.round(e[0]), Math.round(e[1]), FE[5]); }
      for (let k = 0; k < 3; k++) { const e = at(L * (0.2 + k * 0.17), 5.2 - k * 0.3), x = Math.round(e[0]), y = Math.round(e[1]); if (x >= 0 && x < W && y + 2 < H) { px(t, x, y + 1, ICE[5]); px(t, x, y + 2, ICE[3]); } } } };
  const dir = side => { if (spread) return side ? [0.55, -0.83] : [-0.45, -0.9]; if (dive) return [0.96, -0.28]; if (eat) return [0.55, 0.84]; return down ? [0.25, 0.97] : [0.3, -0.95]; };
  const L = eat ? 9 : 13;
  part(g, t => wing(t, [cx + 2, cy - 3], dir(1), L, dk(FE, 0.45), 0), { grit: 0.05 });
  // tail and body
  part(g, t => { pol(t, [[cx + 4, cy - 1], [cx + 11, cy + (dive ? -1 : 1)], [cx + 11, cy + (dive ? 1 : 3)], [cx + 3, cy + 3]], FE, { I0: 0.35 }); ell(t, cx + 1, cy, 5.5, 4, FE, { I: 0.06 }); }, { grit: 0.06, seed: 4 });
  // talons: hanging, gripping the floor, or held open forward to carry
  part(g, t => { for (const lx of [cx, cx + 3]) { const fy = eat ? gy : q === 5 ? cy + 7 : cy + 6, fx = q === 5 ? lx - 3 : lx; ln(t, lx, cy + 3, fx, fy, BK[1]); claws(t, fx, fy, q === 5 ? -1 : 0, q === 5 ? 0 : 1, 3, BK[3], q === 5 ? 2 : 1); } }, { noOL: 1 });
  // the ruff
  part(g, t => { for (let k = 0; k < 5; k++) pol(t, [[cx - 5 + k * 1.3, cy - 3], [cx - 4.4 + k * 1.3, cy + 1 + (k % 2)], [cx - 3.8 + k * 1.3, cy - 3]], SHROUD, { I0: 0.7 }); ell(t, cx - 2.5, cy - 2.5, 3.4, 2, SHROUD, { I: 0.18 }); });
  // the neck and head, hanging forward; low to the ground when it feeds
  const hx = eat ? cx - 10 : dive ? cx - 11 : cx - 9, hy = eat ? gy - 2 : dive ? cy - 1 : cy;
  part(g, t => { limb(t, [[cx - 4, cy - 3, 1.1], [cx - 7, Math.min(hy, cy - 3) - (eat ? 0 : 1), 0.9], [hx + 1, hy, 0.9]], SKIN); ell(t, hx, hy, 2.4, 2, SKIN, { I: 0.12 });
    pol(t, [[hx - 1.5, hy - 0.6], [hx - 5, hy + 0.2], [hx - 4.8, hy + 2.2], [hx - 1.4, hy + 1.2]], BK, { I0: 0.6 }); px(t, hx - 5, hy + 2, BK[0]); });
  px(g, hx - 1, hy - 1, P2 ? '#ff7050' : RED); px(g, hx - 1, hy - 2, SKIN[1]);
  part(g, t => wing(t, [cx, cy - 2], dir(0), L, ['#1a2230', '#2c3a4c', '#425668', '#5e7688', '#8aa2b2', '#c4d6e0'], 1), { grit: 0.05, seed: 6 });
  if (P2) for (let k = 0; k < 4; k++) px(g, 3 + ((k * 7 + p.f * 3) % 24), 1 + ((k * 5 + p.f) % 3), ICE[5]);
  return up(g);
};

window.BOSS_OVERHAUL_ART.widow = widowT; window.BOSS_OVERHAUL_ART.matriarch = matriarchT; window.BOSS_OVERHAUL_ART.carrion = carrionT;
}
