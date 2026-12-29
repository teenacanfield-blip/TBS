// Round nine bosses for Last of the Fallen: five new designs, each built from the boss's own subtitle. Bosses face LEFT.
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

// ================= ROUND NINE: five bosses, new designs again, each built from the line the game gives it =================
// The kept bosses all stand on the ground in one solid shape, with one hot (or cold) light for a face. The rejected ones were
// spread flat (wings like sheets) or soft. So these five stand, hunch or loom, and each takes its idea from its subtitle.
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

// ---------- 1. Ashwing, the Burnt Bride: "wings of slag, a veil of cinders". She stands tall in what is left of her wedding gown,
// burnt black from the hem up, on a crow's legs. Her wings are cooled slag, folded up behind her like a high collar and
// still burning in the cracks. Her head is a crow's, charred to the bone, one ember eye, and down her back hangs a veil
// of falling ash. A hole is burnt through the bodice onto ribs that still glow ----------
const bride = a => { const p = P(a), W = 48, H = 58, g = new PG(W, H), gy = H - 1, cx = 25, bob = p.s > 1 ? 1 : 0, hot = p.P2 || p.sp;
  const C = hot ? [EMB[4], EMB[3]] : [EMB[3], EMB[2]], spread = p.wind ? 5 : p.sp ? 7 : p.hit ? 2 : 0;
  const wing = (s, R, seed) => t => { const sx = cx + s * 3, sy = 17 + bob, n = 5, hem = [];
    for (let k = 0; k <= n; k++) { const u = k / n; hem.push([cx + s * (14 + spread * 0.7) - s * u * 8, 29 + bob + Math.round(u * 10) + (k % 2 ? 3 : 0)]); }
    pol(t, [[sx, sy], [cx + s * (6 + spread * 0.5), 7 + bob], [cx + s * (9 + spread), (p.sp ? 1 : 0) + (p.f === 2 ? 1 : 0)], [cx + s * (13 + spread), 9 + bob], [cx + s * (15 + spread), 19 + bob], ...hem, [sx, 34 + bob]], R, { I0: 0.48, grad: (x, y) => -y * 0.005 });
    crack(t, sx + s, sy - 3, s * 0.45, -1, 13, seed, C); crack(t, sx + s * 2, sy + 2, s * 0.9, -0.25, 9, seed + 1, C); crack(t, sx + s, sy + 9, s * 0.8, 0.55, 8, seed + 2, C);
    for (let k = 1; k <= n; k += 2) { const [hx, hy] = hem[k]; px(t, Math.round(hx), Math.round(hy), C[1]); if ((k + p.f) % 3 !== 1) px(t, Math.round(hx), Math.round(hy) + 1, EMB[2]); } };
  part(g, wing(1, dk(SLAG, 0.15), 40), { grit: 0.1, seed: 41 });
  part(g, wing(-1, SLAG, 50), { grit: 0.1, seed: 51 });
  // a crow's legs under the gown, talons in the ash
  part(g, t => { for (const [dx, R] of [[3, dk(CHAR, 0.15)], [-3, CHAR]]) { const fx = cx + dx + (dx < 0 && p.hit ? -2 : 0); limb(t, [[cx + dx, 44 + bob, 1.3], [fx + (dx < 0 ? 1 : 0), 51, 0.9], [fx, gy - 1, 0.8]], R);
    ln(t, fx, gy, fx - 4, gy, BONE[2]); ln(t, fx, gy, fx + 2, gy, BONE[1]); px(t, fx - 5, gy - 1, BONE[3]); px(t, fx - 2, gy - 1, BONE[2]); } });
  // the gown, burnt black from the hem up; a hole burnt through the bodice onto ribs that still glow
  part(g, t => { const hem = []; for (let k = 0; k <= 8; k++) hem.push([cx + 11 - k * 22 / 8, 47 + bob + (k % 2 ? -3 : 0) + ((k + p.f) % 4 === 0 ? 1 : 0)]);
    pol(t, [[cx - 4, 15 + bob], [cx + 5, 15 + bob], [cx + 6, 24 + bob], [cx + 11, 47 + bob], ...hem.slice(1, -1), [cx - 11, 47 + bob], [cx - 5, 24 + bob]], IVORY, { I0: 0.66, grad: (x, y) => -Math.max(0, y - 21 - bob) * 0.048 });
    for (let k = 0; k < 8; k++) { const x = cx - 10 + k * 3, h = 5 + Math.round(hsh(k, 3, 3) * 10); ln(t, x, 46 + bob - h, x + (k % 2), 46 + bob, CHAR[2]); }
    ln(t, cx - 2, 27 + bob, cx - 6, 44 + bob, IVORY[2]); ln(t, cx + 2, 27 + bob, cx + 4, 44 + bob, IVORY[2]);
    for (let y = 18 + bob; y <= 26 + bob; y++) { const w = Math.round(3.4 * Math.sin(((y - 17 - bob) / 10) * Math.PI)); for (let x = cx - w; x <= cx + w - 1; x++) { const d = Math.abs(x - cx + 0.5) / (w + 0.5);
      t.set(x, y, (y - bob) % 2 ? CHAR[0] : EMB[Math.min(5, Math.round(4 - d * 2.4) + (hot ? 1 : 0))]); } } }, { grit: 0.1, seed: 22 });
  for (let k = 0; k <= 8; k++) { const x = Math.round(cx + 11 - k * 22 / 8), y = 47 + bob + (k % 2 ? -3 : 0); if ((k + p.f) % 2 === 0 || hot) fire(g, x, y + 1, 2 + ((k * 3 + p.f) % 3), p.f + k, 0.8); }
  // neck, and the veil of cinders down her back: ash you can see through, embers caught in it
  const hx = cx - 3 + (p.hit ? -4 : 0), hy = 9 + bob + (p.wind ? -2 : p.hit ? 2 : 0), gape = p.hit || p.sp ? 2 : 0;
  part(g, t => limb(t, [[cx, 17 + bob, 1.7], [hx + 2, hy + 3, 1.3]], CHAR));
  const vp = [[hx - 1, hy - 5], [hx + 4, hy - 6], [hx + 9, hy + 1], [hx + 15, hy + 22], [hx + 11, hy + 31], [hx + 7, hy + 20], [hx + 3, hy + 6]];
  const vt = part(g, t => { pol(t, [[hx - 2, hy - 6], [hx + 4, hy - 7], [hx + 9, hy - 1], [hx + 11, hy + 9], [hx + 9, hy + 16], [hx + 6, hy + 11], [hx + 4, hy + 5]], VEIL, { I0: 0.5 }); for (let k = 0; k < 5; k++) ln(t, hx + 4 + k, hy - 3 + k, hx + 5 + k, hy + 10 + (k % 2) * 3, VEIL[1]); }, { grit: 0.1, seed: 70 });
  for (let k = 0; k < 9; k++) { const x = Math.round(hx + 1 + hsh(k, 2, 4) * 10), y = hy - 5 + ((k * 7 + p.f * 3) % 22); if (vt.get(x, y) && vt.get(x, y - 1)) px(g, x, y, k % 3 ? EMB[3] : EMB[4]); }
  // her head: a crow's, charred to the bone; the long beak black; one ember eye
  part(g, t => { ell(t, hx + 1, hy, 4.8, 4.3, ASH, { I: -0.1 }); pol(t, [[hx - 2, hy - 2], [hx - 16, hy + 3], [hx - 2, hy + 2]], CHAR, { I0: 0.62 }); pol(t, [[hx - 2, hy + 2 + gape * 0.5], [hx - 12, hy + 4 + gape], [hx - 1, hy + 4]], CHAR, { I0: 0.34 }); });
  ln(g, hx - 3, hy - 1, hx - 11, hy + 2, SLAG[5]); ln(g, hx + 1, hy - 3, hx + 3, hy + 1, ASH[1]); px(g, hx + 3, hy + 2, ASH[1]);
  sock(g, hx - 1, hy - 1, OL, 3); sock(g, hx - 1, hy, OL, 3); sock(g, hx - 1, hy + 1, OL, 2); px(g, hx, hy - 1, EMB[5]); px(g, hx, hy, EMB[4]); px(g, hx + 1, hy - 1, EMB[3]);
  for (let i = 1; i <= 3 + (p.f & 1); i++) px(g, hx - (i > 2 ? 1 : 0), hy + 1 + i, i > 2 ? EMB[2] : EMB[3]);
  // a crown of slag spikes on the veil, burning at the tips
  for (const [dx, h] of [[-1, 2], [1, 3], [3, 2], [5, 1]]) { ln(g, hx + dx, hy - 4, hx + dx, hy - 4 - h, SLAG[3]); px(g, hx + dx, hy - 5 - h, (dx + p.f) % 2 ? EMB[3] : EMB[4]); }
  // her hand, long and black, clutching what is left of the bouquet
  const ha = p.wind ? [cx - 11, 3 + bob] : p.hit ? [cx - 19, 24] : [cx - 8, 31 + bob];
  part(g, t => { limb(t, [[cx - 4, 18 + bob, 1.2], [(cx - 4 + ha[0]) / 2 - 1, (18 + bob + ha[1]) / 2 + 2, 0.9], [ha[0], ha[1], 0.7]], CHAR); claws(t, ha[0], ha[1], -1, p.wind ? -0.5 : 0.5, 4, BONE[3], 3); });
  if (!p.wind && !p.hit) { for (let k = 0; k < 3; k++) ln(g, ha[0] + k, ha[1] + 1, ha[0] + k - 1, ha[1] + 6, '#2a1c10'); for (const [dx, dy, c] of [[-1, -2, ROSE[1]], [1, -2, EMB[2]], [0, -3, ROSE[0]], [2, -1, EMB[3]], [-2, -1, CHAR[3]]]) px(g, ha[0] + dx, ha[1] + dy, c); }
  sparks(g, cx - 15, cx + 15, 42 + bob, hot ? 8 : 5, p.f, [EMB[3], EMB[4], EMB[2]], -1, 9);
  return up(g);
};

// ---------- 2. Rotgullet: "empty inside. hungry inside." A huge rotten toad sat up on its haunches in the orchard, wide mouth
// full of needle teeth, two great yellow eyes on top. Its belly has rotted open and there is nothing inside it but ribs and
// dark, and two small eyes looking out of the dark. Its tongue lashes out to feed ----------
const rotgullet = a => { const p = P(a), W = 50, H = 46, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, hot = p.P2 || p.sp, eyeC = hot ? '#fff6a0' : '#e8cc40';
  const hx = 18 + (p.hit ? -1 : 0), hy = 13 + by + (p.wind ? -1 : 0), jaw = p.hit ? 5 : p.sp ? 4 : p.wind ? 2 : 0;
  // the far haunch and its long foot
  part(g, t => { ell(t, 38, 35, 8.5, 8, dk(ROTH, 0.1), { I: 0.05 }); limb(t, [[41, 41, 2.6], [32, gy - 0.6, 1.4]], dk(ROTH, 0.1)); for (let k = 0; k < 3; k++) ln(t, 32, gy - k, 26 - k * 2, gy - k, dk(ROTH, 0.1)[2 + k]); }, { grit: 0.12, seed: 8 });
  part(g, t => { limb(t, [[25, 24 + by, 2], [22, 34, 1.7], [22, gy - 1, 1.5]], dk(ROTH, 0.45)); for (let k = -1; k <= 1; k++) ln(t, 22, gy, 20 + k * 2, gy, dk(ROTH, 0.3)[3]); });
  // the body and head in one sack of rotten hide
  part(g, t => { ell(t, 28, 27 + by, 14, 14.5, ROTH, { I: 0.04 }); ell(t, hx + 1, hy, 11, 7.6, ROTH, { I: 0.12 }); tint(t, inE(23, 33 + by, 10, 9), '#8a7a4a', 0.22);
    for (let k = 0; k < 22; k++) { const x = 14 + Math.round(hsh(k, 1, 2) * 28), y = 8 + Math.round(hsh(k, 2, 2) * 30); if (t.get(x, y) && t.get(x, y + 1)) { px(t, x, y, ROTH[5]); px(t, x, y + 1, ROTH[1]); } } }, { grit: 0.14, seed: 30 });
  // its belly rotted open: nothing in there but ribs and the dark, and something looking out of it
  const bx = 25, bY = 30 + by, inB = inE(bx, bY, 5.6, 7.6);
  for (let y = bY - 8; y <= bY + 8; y++) for (let x = bx - 6; x <= bx + 6; x++) { if (!inB(x, y)) continue; const rim = !inB(x - 1, y) || !inB(x + 1, y) || !inB(x, y - 1) || !inB(x, y + 1); g.set(x, y, rim ? MEAT[2 + ((x + y) & 1)] : '#070508'); }
  for (const y of [bY - 4, bY - 1, bY + 2, bY + 5]) for (let x = bx - 5; x <= bx + 5; x++) { const yy = y + Math.round(Math.abs(x - bx) * 0.25); if (inB(x, yy) && g.get(x, yy) === '#070508' && Math.abs(x - bx) > 1) g.set(x, yy, Math.abs(x - bx) > 3 ? BONE[1] : BONE[2]); }
  for (let k = 0; k < 8; k++) { const ang = k / 8 * Math.PI * 2, x = Math.round(bx + Math.cos(ang) * 4.6), y = Math.round(bY + Math.sin(ang) * 6.6); if (inB(x, y)) px(g, x, y, BONE[4]); }
  if (p.f !== 3) { px(g, bx - 1, bY + 1, eyeC); px(g, bx + 1, bY + 1, eyeC); }
  // the mouth: as wide as the head, the corners dragging down, needle teeth; open, a gullet of rot
  const my = x => hy + 2 + Math.max(0, Math.round((x - hx) / 4)), x0 = hx - 10, x1 = hx + 10;
  for (let x = x0; x <= x1; x++) { const o = Math.round(jaw * Math.max(0, 1 - (x - x0) / 22)); for (let y = my(x); y <= my(x) + o; y++) g.set(x, y, y === my(x) ? OL : y === my(x) + o ? MEAT[3] : (x < x0 + 3 ? MEAT[1] : '#120608')); if (!o) px(g, x, my(x) + 1, ROTH[5]); }
  for (let x = x0 + 1; x <= x1 - 4; x += 2) { const o = Math.round(jaw * Math.max(0, 1 - (x - x0) / 22)); px(g, x, my(x) + 1, BONE[5]); if (o > 1) { px(g, x, my(x) + 2, BONE[3]); px(g, x + 1, my(x) + o - 1, BONE[4]); } }
  for (const [x, l] of [[x0 + 2, 2 + (p.f & 1)], [x0 + 7, 3], [x0 + 12, 1 + ((p.f + 1) & 1)]]) { const o = Math.round(jaw * Math.max(0, 1 - (x - x0) / 22)); for (let i = 1; i <= l; i++) px(g, x, my(x) + o + i, i === l ? '#e4d070' : '#a89038'); }
  if (p.hit) { limb(g, [[hx - 6, hy + 5, 1.4], [8, hy + 7, 1.1], [2, hy + 6, 1]], MEAT); ell(g, 2, hy + 6, 1.8, 1.8, MEAT, { I: 0.25 }); px(g, 1, hy + 5, '#e8a080'); }
  // eyes bulging on top of the head, yellow, the pupils a black bar
  for (const [ex, ey, r, R] of [[hx + 4, hy - 7, 2.8, dk(ROTH, 0.15)], [hx - 5, hy - 6, 3.3, ROTH]]) {
    part(g, t => ell(t, ex, ey, r + 0.8, r, R, { I: 0.1 })); ell(g, ex, ey + 0.3, r - 0.7, r - 0.9, [GILT[1], GILT[2], eyeC, eyeC, '#fff6c0'], { I: 0.1 });
    for (let y = Math.round(ey - r); y <= Math.round(ey) - (p.f === 3 ? -1 : 0); y++) for (let x = Math.round(ex - r - 1); x <= Math.round(ex + r + 1); x++) if (g.get(x, y) && inE(ex, ey, r + 0.6, r)(x, y)) g.set(x, y, y === Math.round(ey) - (p.f === 3 ? -1 : 0) ? OL : R[3]);
    if (p.f !== 3) { px(g, Math.round(ex), Math.round(ey) + 1, OL); px(g, Math.round(ex) - 1, Math.round(ey) + 1, OL); } }
  // rotten apples grown into its back, maggots in them; toadstools on its shoulders
  for (const [x, y] of [[36, 14], [41, 23], [33, 21], [39, 31]]) { ell(g, x, y + by, 1.7, 1.6, APPLE, { I: 0.1 }); px(g, x - 1, y + by, APPLE[0]); px(g, x + 1, y - 1 + by, '#e6dcc0'); }
  part(g, t => { for (const [x, y] of [[29, 11], [32, 12], [26, 10]]) { ln(t, x, y + by, x, y - 1 + by, BONE[2]); ln(t, x - 2, y - 2 + by, x + 2, y - 2 + by, APPLE[3]); ln(t, x - 1, y - 3 + by, x + 1, y - 3 + by, APPLE[4]); px(t, x, y - 3 + by, BONE[4]); } });
  // the near arm, the hand splayed flat on the ground
  const A = p.wind ? [[14, 21 + by, 2.4], [7, 13, 1.9], [6, 5, 1.7]] : p.hit ? [[14, 21 + by, 2.4], [7, 31, 1.9], [4, gy - 1, 1.7]] : [[14, 21 + by, 2.4], [8, 31 + by, 1.9], [9, gy - 1, 1.7]];
  part(g, t => { limb(t, A, ROTH); const [x, y] = A[2], d = p.wind ? -1 : 1; for (let k = 0; k < 4; k++) { const ex = x - 4 + k * 2.4, ey = y + d * (p.wind ? 3 : 0); ln(t, x, y, Math.round(ex), Math.round(ey), ROTH[3]); px(t, Math.round(ex), Math.round(ey), ROTH[5]); } }, { grit: 0.1 });
  for (let k = 0; k < (hot ? 10 : 6); k++) { const x = 6 + ((k * 9 + p.f * 3) % 38), y = 1 + ((k * 5 + p.f * 2) % 7) + (hot && k > 5 ? 14 + k : 0); px(g, x, y, OL); }
  return up(g);
};

// ---------- 3. The Thornbound Knight: "it guards a tree of hanging lanterns". A knight the tree grew through: a dead oak has come
// up out of his back and split his breastplate, and its branches spread over him, lanterns hanging from them on chains.
// His helm is ringed with thorns, one eye burning in the slit. He leans on a long sword wound with briars ----------
const thornKnight = a => { const p = P(a), W = 58, H = 60, g = new PG(W, H), gy = H - 1, cx = 26, by = p.s > 1 ? 1 : 0, hot = p.P2 || p.sp;
  const ARM = ['#0c0b0c', '#1c1817', '#2e2724', '#443a32', '#5e5042', '#7a6a54'], LT = hot ? [GILT[4], '#ffffff'] : [GILT[3], GILT[4]];
  const thorn = (t, pts, n, s) => { for (let i = 0; i < pts.length - 1; i++) ln(t, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], IVY[4]);
    for (let k = 0; k < n; k++) { const i = Math.floor(hsh(k, s, 3) * (pts.length - 1)), u = hsh(k, s, 5), x = Math.round(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u), y = Math.round(pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u); px(t, x + (k % 2 ? 1 : -1), y - 1, '#b8a678'); } };
  // the dead oak grown up out of his back, its branches spread over him
  const BR = dk(BRAMBLE, 0.35), B = [[[cx + 7, 36, 3], [cx + 9, 24, 2.7], [cx + 7, 13, 2.2], [cx + 3, 3, 1.1]], [[cx + 6, 17, 1.9], [cx - 4, 10, 1.4], [cx - 14, 7, 1], [cx - 23, 10, 0.6]],
    [[cx + 7, 22, 1.9], [cx + 16, 13, 1.4], [cx + 24, 10, 0.9], [cx + 30, 14, 0.5]], [[cx + 6, 12, 1.4], [cx + 12, 5, 1], [cx + 19, 2, 0.6]], [[cx - 4, 10, 1], [cx - 8, 3, 0.6]]];
  part(g, t => { for (const b of B) limb(t, b, BR, { I: 0.06 });
    for (const [x, y, dx, dy] of [[cx - 14, 7, -1, -3], [cx + 24, 10, 1, -3], [cx + 12, 5, -2, -3], [cx - 19, 8, 0, -3], [cx + 19, 11, 2, 2], [cx + 3, 4, -2, -2]]) { ln(t, x, y, x + dx, y + dy, BR[3]); px(t, x + dx, y + dy - 1, '#b8a678'); } }, { grit: 0.12, seed: 60 });
  // the lanterns, hanging on chains, swinging a little
  const LN = [[cx - 22, 10, 4], [cx - 9, 8, 6], [cx + 14, 14, 3], [cx + 29, 13, 4], [cx + 17, 3, 7]];
  LN.forEach(([x, y, l], i) => { const s = Math.round(Math.sin(p.f * Math.PI / 2 + i * 1.3) * 0.9) + (p.hit ? -1 : 0), lx = x + s, ly = y + l; ln(g, x, y, lx, ly, IRON[4]);
    part(g, t => { ln(t, lx - 1, ly + 1, lx + 1, ly + 1, IRON[4]); for (let yy = ly + 2; yy <= ly + 4; yy++) { px(t, lx - 1, yy, IRON[2]); px(t, lx, yy, yy === ly + 3 ? LT[1] : LT[0]); px(t, lx + 1, yy, IRON[1]); } ln(t, lx - 1, ly + 5, lx + 1, ly + 5, IRON[3]); });
    if ((i + p.f) % 2 === 0) px(g, lx, ly + 7, GILT[2]); });
  // the cloak of ivy and dead leaves hanging behind
  part(g, t => { const hem = []; for (let k = 0; k <= 6; k++) hem.push([cx + 12 - k * 3, gy - 2 - (k % 2) * 4 + (k === p.f ? 1 : 0)]); pol(t, [[cx - 4, 30 + by], [cx + 6, 30 + by], [cx + 13, 44], ...hem], IVY, { I0: 0.46 });
    for (let k = 0; k < 9; k++) { const x = cx + 1 + ((k * 7) % 12), y = 36 + ((k * 11) % 20); px(t, x, y, k % 3 ? '#5a3a1a' : ROSE[1]); } }, { grit: 0.12, seed: 3 });
  // the sword: leaned on, raised, or swung
  const sw = p.wind ? { h: [cx - 3, 24], t: [cx + 3, 4] } : p.hit ? { h: [cx - 10, 40], t: [cx - 26, 52] } : { h: [cx - 9, 38 + by], t: [cx - 10, gy] };
  const sword = t => { const dx = sw.t[0] - sw.h[0], dy = sw.t[1] - sw.h[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    limb(t, [[sw.h[0] + ux * 2, sw.h[1] + uy * 2, 1.4], [sw.t[0], sw.t[1], 0.6]], IRON, { I: 0.15 }); ln(t, Math.round(sw.h[0] - uy * 3), Math.round(sw.h[1] + ux * 3), Math.round(sw.h[0] + uy * 3), Math.round(sw.h[1] - ux * 3), RUST[4]);
    ln(t, Math.round(sw.h[0] - ux * 2), Math.round(sw.h[1] - uy * 2), Math.round(sw.h[0]), Math.round(sw.h[1]), RUST[2]);
    const q = []; for (let k = 2; k < L; k += 3) q.push([sw.h[0] + ux * k + Math.round(Math.sin(k)) * uy, sw.h[1] + uy * k - Math.round(Math.sin(k)) * ux]); thorn(t, q, 6, 9); };
  if (p.wind) part(g, sword);
  // legs: plate greaves, roots wound round them and spreading over the ground
  part(g, t => { pol(t, [[cx + 1, 44], [cx + 6, 44], [cx + 7, gy + 1], [cx + 1, gy + 1]], dk(ARM, 0.3)); pol(t, [[cx - 6, 44], [cx - 1, 44], [cx - 2, gy + 1], [cx - 8, gy + 1]], ARM, { I0: 0.52 });
    for (const [x0, d] of [[cx - 5, -1], [cx + 5, 1]]) { ln(t, x0, gy, x0 + d * 6, gy, BRAMBLE[3]); ln(t, x0 + d * 3, gy, x0 + d * 8, gy - 1, BRAMBLE[2]); }
    thorn(t, [[cx - 6, 46], [cx - 2, 49], [cx - 7, 53], [cx - 2, 57]], 5, 1); thorn(t, [[cx + 6, 47], [cx + 2, 51], [cx + 6, 55]], 3, 2); }, { grit: 0.12, seed: 31 });
  // the breastplate, split by the trunk coming through it
  part(g, t => { pol(t, [[cx - 8, 30 + by], [cx + 7, 30 + by], [cx + 8, 37 + by], [cx + 5, 45], [cx - 5, 45], [cx - 8, 37 + by]], ARM, { I0: 0.5 });
    for (let y = 31 + by; y <= 43; y++) { const x = Math.round(cx + 4 - (y - 31 - by) * 0.35), w = y < 34 + by ? 1 : 2; for (let i = -w; i <= w; i++) t.set(x + i, y, pickT(BRAMBLE, 0.3 + (i + w) * 0.12, x + i, y)); px(t, x - w - 1, y, ARM[5]); px(t, x + w + 1, y, ARM[0]); }
    thorn(t, [[cx - 7, 33 + by], [cx - 3, 36 + by], [cx - 7, 40 + by], [cx - 2, 43]], 4, 3);
    pol(t, [[cx - 11, 28 + by], [cx - 3, 28 + by], [cx - 3, 34 + by], [cx - 11, 34 + by]], ARM, { I0: 0.62 }); pol(t, [[cx + 3, 28 + by], [cx + 10, 28 + by], [cx + 10, 34 + by], [cx + 3, 33 + by]], dk(ARM, 0.15), { I0: 0.5 }); }, { grit: 0.14, seed: 33 });
  // the helm, ringed with thorns, one eye burning in the slit
  const hx = cx - 3, hy = 24 + by + (p.hit ? 2 : p.wind ? -1 : 0);
  const HELM = ['#141418', '#26262c', '#3c3c44', '#58585f', '#7a7a80', '#a0a0a4'];
  part(g, t => { pol(t, [[hx - 5, hy - 4], [hx - 3, hy - 6], [hx + 4, hy - 6], [hx + 6, hy - 4], [hx + 6, hy + 6], [hx - 5, hy + 6]], HELM, { I0: 0.55 }); ln(t, hx, hy - 6, hx, hy + 6, HELM[5]); tint(t, (x, y) => y > hy + 2, RUST[2], 0.35);
    for (const x of [hx - 3, hx + 2]) for (let k = 3; k <= 5; k++) px(t, x, hy + k, (x + k) % 2 ? HELM[1] : HELM[0]); }, { grit: 0.1, seed: 35 });
  part(g, t => { for (let x = hx - 6; x <= hx + 7; x++) { const y = hy - 5 + ((x & 1) ? 0 : 1); px(t, x, y, BRAMBLE[3]); if (x % 3 === 0) { px(t, x, y - 1, BRAMBLE[2]); px(t, x, y - 2, '#d4c494'); } } });
  ln(g, hx - 5, hy, hx + 6, hy, OL); ln(g, hx - 5, hy + 1, hx + 6, hy + 1, OL); px(g, hx - 4, hy, LT[0]); px(g, hx - 3, hy, LT[1]); px(g, hx - 2, hy, LT[1]); px(g, hx - 1, hy, LT[0]); px(g, hx - 3, hy + 1, GILT[3]); px(g, hx - 2, hy + 1, GILT[2]); px(g, hx - 3, hy - 1, GILT[2]);
  if (hot) px(g, hx + 3, hy, LT[0]);
  // the arms on the sword
  part(g, t => { limb(t, [[cx - 9, 30 + by, 2], [(cx - 9 + sw.h[0]) / 2 - 1, (30 + by + sw.h[1]) / 2 + 1, 1.6], [sw.h[0], sw.h[1], 1.5]], ARM); thorn(t, [[cx - 9, 30 + by], [sw.h[0], sw.h[1]]], 3, 6); }, { grit: 0.1 });
  if (!p.wind) part(g, sword);
  if (p.sp) for (let k = 0; k < 8; k++) { const x = 1 + k * 7 + (p.f & 1), h = 3 + ((k + p.f) % 3) * 2; ln(g, x, gy, x + (k % 2 ? 1 : -1), gy - h, IVY[4]); px(g, x + (k % 2 ? 1 : -1), gy - h - 1, '#b8a678'); }
  return up(g);
};

// ---------- 4. The Frostbitten Carrion: "it feeds on the frozen, and waits for more". A crow the size of a man, hunched on the
// ground over one of the frozen dead, its wings drawn round its kill like a cloak, frost on every feather. Its neck is bare and
// frostbitten, its head little more than skull, one cold eye, a long beak with the blood frozen on it ----------
const carrion = a => { const p = P(a), W = 56, H = 46, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, hot = p.P2 || p.sp, eyeC = hot ? '#e8ffff' : COLD;
  const FE = ['#07080c', '#0e1118', '#161b26', '#222a38', '#323c4e', '#465266'];
  const icicles = (t, pts) => { for (const [x, y, l] of pts) for (let i = 0; i < l; i++) px(t, Math.round(x), Math.round(y) + i, i === l - 1 ? ICE[3] : ICE[5]); };
  // the frozen dead it is feeding on, lying on the snow, one arm gone stiff in the air
  part(g, t => { pol(t, [[5, gy - 4], [24, gy - 5], [27, gy], [4, gy]], WSKIN, { I0: 0.55 }); ell(t, 4, gy - 3, 2.6, 2.3, WSKIN, { I: 0.1 }); pol(t, [[14, gy - 5], [26, gy - 5], [27, gy], [14, gy]], CLOTH, { I0: 0.6 });
    limb(t, [[10, gy - 4, 0.8], [9, gy - 10, 0.6], [7, gy - 15, 0.5]], WSKIN); for (let k = 0; k < 3; k++) ln(t, 7, gy - 15, 6 + k, gy - 18, WSKIN[4]);
    tint(t, inE(13, gy - 3, 3, 2), MEAT[2], 0.6); }, { grit: 0.08, seed: 6 });
  px(g, 3, gy - 4, OL); px(g, 5, gy - 4, OL); px(g, 4, gy - 2, OL); px(g, 12, gy - 4, ICE[5]); px(g, 14, gy - 3, ICE[4]);
  // the far wing, drawn round behind
  part(g, t => { pol(t, [[36, 13 + by], [44, 6 + by], [52, 11 + by], [55, 25], [53, 38], [50, 34], [47, 40], [43, 35], [39, 38]], dk(FE, 0.1), { I0: 0.5 });
    for (let k = 0; k < 5; k++) ln(t, 44 + k * 2, 8 + by + k, 42 + k * 2, 36 - (k % 2) * 3, FE[1]); snowTop(t, 0.5, 3); icicles(t, [[53, 38, 2], [50, 34, 3], [47, 40, 2], [43, 35, 2]]); }, { grit: 0.1, seed: 4 });
  // the legs: one on its kill, talons sunk in; one in the snow
  part(g, t => { limb(t, [[38, 33, 1.6], [39, 39, 1.1], [38, gy - 1, 1]], dk(WSKIN, 0.4)); ln(t, 38, gy, 34, gy, OL); ln(t, 38, gy, 41, gy, OL);
    limb(t, [[30, 33, 1.7], [27, 37, 1.2], [23, gy - 5, 1]], WSKIN); for (let k = 0; k < 3; k++) ln(t, 23, gy - 5, 19 + k * 2, gy - 3, BONE[1]); });
  // the body: hunched, round, every feather tipped with frost
  part(g, t => { ell(t, 35, 24 + by, 11, 10.5, FE, { I: 0.1 });
    for (let r = 0; r < 6; r++) for (let k = 0; k < 7; k++) { const x = 26 + k * 3 + (r & 1), y = 16 + by + r * 3; if (t.get(x, y) && t.get(x, y + 1)) { px(t, x, y, FE[4]); px(t, x + 1, y + 1, FE[1]); } }
    snowTop(t, 0.7, 7); }, { grit: 0.08, seed: 9 });
  // the near wing, mantled forward over its kill
  part(g, t => { pol(t, [[31, 13 + by], [24, 13 + by], [19, 22 + by], [17, 35], [20, 32], [22, 38], [25, 33], [28, 38], [31, 31]], FE, { I0: 0.52 });
    for (let k = 0; k < 4; k++) ln(t, 28 - k * 2, 15 + by, 20 + k * 2, 33 - (k % 2) * 3, FE[1]); for (let k = 0; k < 3; k++) ln(t, 29 - k * 3, 16 + by, 28 - k * 3, 26 + by, FE[4]);
    snowTop(t, 0.6, 2); icicles(t, [[17, 35, 3], [20, 32, 2], [22, 38, 2], [25, 33, 3], [28, 38, 2]]); }, { grit: 0.1, seed: 2 });
  // a ruff of black feathers round the base of the neck
  part(g, t => { for (let k = 0; k < 6; k++) pol(t, [[25 + k * 2, 16 + by], [22 + k * 2 - (k < 3 ? 2 : 0), 10 + by + (k % 2)], [27 + k * 2, 15 + by]], FE, { I0: 0.55 }); snowTop(t, 0.3, 4); });
  // the neck, bare and frostbitten, and the head at the end of it
  const N = p.wind ? [[27, 15 + by, 1.9], [24, 8, 1.5], [19, 4, 1.3]] : p.hit ? [[27, 15 + by, 1.9], [20, 15, 1.5], [14, 23, 1.3]] : [[27, 15 + by, 1.9], [22, 11 + by, 1.5], [17, 14 + by, 1.3]];
  part(g, t => { limb(t, N, dk(WSKIN, 0.25)); for (let i = 0; i < 2; i++) { const [x0, y0] = N[i], [x1, y1] = N[i + 1]; for (let u = 0.2; u < 1; u += 0.3) px(t, Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u), WSKIN[1]); } });
  const [hx, hy] = N[2], v = p.wind ? [-1, 0.25] : p.hit ? [-0.45, 0.9] : [-0.62, 0.78], vl = Math.hypot(...v), ux = v[0] / vl, uy = v[1] / vl, L = 11, nx = -uy, ny = ux;
  const b0 = [hx - 2 + ux, hy + 1 + uy], tip = [b0[0] + ux * L, b0[1] + uy * L], gape = p.hit || p.sp ? 1.5 : 0;
  part(g, t => { ell(t, hx + 0.5, hy - 0.5, 4.4, 3.8, CBONE, { I: -0.05 });
    pol(t, [[b0[0] + nx * 1.8, b0[1] + ny * 1.8], tip, [b0[0] - nx * (1.4 + gape), b0[1] - ny * (1.4 + gape)]], CHAR, { I0: 0.55 });
    if (gape) pol(t, [[b0[0] - nx * 1.6, b0[1] - ny * 1.6], [tip[0] - nx * 2.5 - ux * 2, tip[1] - ny * 2.5 - uy * 2], [b0[0] - nx * 3.2, b0[1] - ny * 3.2]], CHAR, { I0: 0.35 }); });
  ln(g, Math.round(b0[0] + nx * 1), Math.round(b0[1] + ny * 1), Math.round(tip[0] - ux * 3), Math.round(tip[1] - uy * 3), SLAG[5]);
  for (const [x, y, c] of [[tip[0], tip[1] + 1, MEAT[2]], [tip[0], tip[1] + 2, MEAT[3]], [tip[0] + 2, tip[1], MEAT[2]], [tip[0] + 2, tip[1] + 1, ICE[5]]]) px(g, Math.round(x), Math.round(y), c);
  sock(g, hx - 2, hy - 2, OL, 4); sock(g, hx - 2, hy - 1, OL, 3); sock(g, hx - 1, hy, OL, 2); px(g, hx - 1, hy - 1, eyeC); px(g, hx, hy - 1, mix(eyeC, '#000000', 0.45)); if (hot) px(g, hx - 1, hy - 2, '#ffffff');
  ln(g, hx - 1, hy + 2, hx + 2, hy + 1, CBONE[1]);
  if (p.sp || p.P2) for (let k = 0; k < 9; k++) px(g, 3 + ((k * 11 + p.f * 4) % 48), 2 + ((k * 7 + p.f * 3) % 26), ICE[4 + (k & 1)]);
  for (let k = 0; k < 6; k++) px(g, 1 + ((k * 9) % 52), gy, ICE[4]);
  return up(g);
};

// ---------- 5. The Glacier Colossus: "a furnace gone cold with its keepers inside". A foundry furnace that stood up and walked,
// gone cold: rimed iron, two broken chimney stacks on its back breathing frozen smoke, a small iron head sunk between its
// shoulders with two cold slits for eyes and a beard of icicles. Its furnace door hangs open, and the keepers are inside it,
// frozen into the ice, faces and hands pressed against it ----------
const glacier = a => { const p = P(a), W = 54, H = 48, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, hot = p.P2 || p.sp, eyeC = hot ? '#e8ffff' : COLD;
  const CI = ['#0a0e14', '#141c26', '#222e3c', '#344456', '#4a5e72', '#667c90'];
  // the chimney stacks on its back, and the frozen smoke over them
  part(g, t => { cap(t, 37, 15 + by, 2.5, 37, 3 + by, 2.3, CI); cap(t, 44, 18 + by, 2, 45, 8 + by, 1.8, dk(CI, 0.15)); for (let x = 33; x <= 41; x++) { px(t, x, 2 + by, CI[4]); px(t, x, 3 + by, CI[2]); } for (let x = 42; x <= 48; x++) { px(t, x, 7 + by, CI[3]); px(t, x, 8 + by, CI[1]); } rime(t); snowTop(t, 0.4, 6);
    for (const [x, y] of [[34, 3], [40, 3], [43, 8], [47, 8]]) ln(t, x, y + 1 + by, x, y + 2 + ((x + p.f) % 2) + by, ICE[5]); }, { grit: 0.08, seed: 13 });
  for (let k = 0; k < 7; k++) { const x = 37 + Math.round(Math.sin(k * 0.9 + p.f * 0.8) * 1.5), y = by - k + 1; if (y >= 0) px(g, x, y, k % 2 ? ICE[4] : ICE[3]); }
  // the far arm
  part(g, t => { limb(t, [[41, 18 + by, 3.2], [46, 28 + by, 2.6], [45, 37, 2.4]], dk(CI, 0.4)); ell(t, 45, 40, 3.4, 3, dk(CI, 0.35)); rime(t); });
  // legs, thick iron columns
  part(g, t => { limb(t, [[33, 34, 4], [34, gy - 2, 3.6]], dk(CI, 0.32)); ell(t, 35, gy - 0.8, 5, 1.6, dk(CI, 0.32)); limb(t, [[21, 34, 4.2], [20, gy - 2, 3.8]], CI, { I: 0.04 }); ell(t, 19, gy - 0.8, 5.4, 1.7, CI); rime(t); }, { grit: 0.08 });
  // the body: a furnace of riveted iron, hunched, rimed with frost
  part(g, t => { pol(t, [[13, 19 + by], [19, 11 + by], [32, 8 + by], [42, 12 + by], [47, 22 + by], [45, 33], [37, 38], [18, 38], [12, 30]], CI, { I0: 0.52 }); rime(t);
    for (const [y, x0, x1] of [[13, 21, 40], [34, 16, 42]]) for (let x = x0; x <= x1; x += 3) { px(t, x, y + by, CI[5]); px(t, x, y + 1 + by, CI[1]); }
    ln(t, 33, 10 + by, 36, 37, CI[1]); ln(t, 34, 10 + by, 37, 37, CI[4]); snowTop(t, 0.7, 8); }, { grit: 0.08, seed: 12 });
  // the furnace mouth: the keepers frozen inside the ice, faces and hands pressed to it
  const fx0 = 18, fx1 = 30, fy0 = 17 + by, fy1 = 32 + by, glow = hot ? 0.22 : 0.08;
  for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) { const arch = y - fy0 < 3 && Math.abs(x - (fx0 + fx1) / 2) > 4 + (y - fy0) * 1.5; if (arch) continue;
    const d = Math.hypot((x - 24) / 7, (y - 25 - by) / 9); g.set(x, y, pickT(ICE, 0.75 - d * 0.42 + glow + Math.sin(x * 0.7 + y * 0.4 + p.f) * 0.05, x, y, 0.5)); }
  const faces = [[21, 22, 0], [27, 21, 1], [24, 28, 2]];
  for (const [x, y0, k] of faces) { const y = y0 + by; ell(g, x, y, 2.1, 2.6, CBONE, { I: 0.15, d: 0.2 }); for (const dx of [-1, 1]) { px(g, x + dx, y - 1, OL); px(g, x + dx, y, mix(CBONE[1], OL, 0.5)); }
    const m = k === 1 ? 2 + (p.f & 1) : 2; for (let i = 0; i < m; i++) px(g, x, y + 1 + i, OL); px(g, x - 1, y + 2, CBONE[2]); px(g, x + 1, y + 2, CBONE[2]); }
  for (const [x, y] of [[19, 24], [30, 22], [20, 30]]) { for (let k = 0; k < 3; k++) ln(g, x - 1 + k, y + by, x - 1 + k + (x > 24 ? 0 : -1) * 0, y - 2 + by, CBONE[4]); px(g, x, y + 1 + by, CBONE[3]); }
  for (const q of [[[19, fy0 + 4], [22, fy0 + 8], [21, fy1]], [[29, fy0 + 3], [27, fy0 + 9]]]) for (let i = 0; i < q.length - 1; i++) ln(g, q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], ICE[5]);
  part(g, t => { for (let y = fy0 - 1; y <= fy1 + 1; y++) { px(t, fx0 - 1, y, CI[4]); px(t, fx1 + 1, y, CI[2]); } ln(t, fx0 - 1, fy1 + 1, fx1 + 1, fy1 + 1, CI[2]); for (let y = fy0; y <= fy1; y += 3) { px(t, fx0 - 1, y, CI[5]); px(t, fx1 + 1, y, CI[4]); } });
  // the door, torn open on its hinge
  part(g, t => { pol(t, [[17, 17 + by], [11, 20 + by], [11, 34 + by], [17, 33 + by]], dk(CI, 0.15), { I0: 0.5 }); for (let y = 22 + by; y <= 31 + by; y += 3) ln(t, 12, y, 15, y, OL); rime(t); snowTop(t, 0.5, 9); });
  // the head: small, iron, sunk between the shoulders; two cold slits, a grille for a mouth, a beard of icicles
  const hx = 12 + (p.hit ? -2 : 0), hy = 13 + by + (p.hit ? 3 : p.wind ? -1 : 0);
  part(g, t => { ell(t, hx, hy, 5.8, 5, CI, { I: 0.18 }); pol(t, [[hx - 5, hy], [hx + 4, hy], [hx + 3, hy + 5], [hx - 4, hy + 5]], dk(CI, 0.1), { I0: 0.5 }); ln(t, hx - 1, hy - 7, hx - 1, hy - 4, CI[3]); px(t, hx - 1, hy - 8, CI[5]); rime(t); snowTop(t, 0.6, 10); });
  for (const ex of [hx - 4, hx + 1]) { sock(g, ex, hy, OL, 3); sock(g, ex, hy + 1, OL, 3); sock(g, ex, hy, eyeC, 2); px(g, ex + 1, hy + 1, mix(eyeC, '#000000', 0.5)); }
  for (let x = hx - 3; x <= hx + 2; x++) { px(g, x, hy + 3, x & 1 ? OL : CI[4]); px(g, x, hy + 4, x & 1 ? OL : CI[3]); }
  for (const [dx, l] of [[-3, 3], [-1, 4 + (p.f & 1)], [1, 3], [2, 2]]) for (let i = 0; i < l; i++) px(g, hx + dx, hy + 6 + i, i === l - 1 ? ICE[3] : ICE[5]);
  // the near arm, huge, the fist crusted with ice
  const A = p.wind ? [[18, 20 + by, 3.6], [22, 9, 3], [21, 3, 2.8]] : p.hit ? [[18, 20 + by, 3.6], [9, 30, 3], [5, 40, 2.8]] : [[18, 20 + by, 3.6], [10, 30 + by, 3], [9, 38, 2.8]];
  part(g, t => { limb(t, A, CI); rime(t); const [x, y] = A[2], d = p.wind ? -1 : 1; ell(t, x, y + d * 2, 4, 3.4, CI, { I: 0.1 });
    for (let k = -1; k <= 1; k++) pol(t, [[x + k * 2 - 0.8, y + d * 4], [x + k * 2, y + d * 8], [x + k * 2 + 0.8, y + d * 4]], ICE, { I0: 0.78 }); snowTop(t, 0.5, 11); }, { grit: 0.06 });
  if (p.hit) for (let k = 0; k < 5; k++) pol(g, [[k * 3, gy + 1], [k * 3 + 1, gy - 3 - (k % 2) * 2], [k * 3 + 2, gy + 1]], ICE, { I0: 0.72 });
  if (p.sp) for (let k = 0; k < 9; k++) px(g, 2 + ((k * 7 + p.f * 3) % 48), 1 + ((k * 5 + p.f) % 12), ICE[5]);
  return up(g);
};

const REDO9 = { 'crow:2': bride, 'toad:2': rotgullet, 'regent:2': thornKnight, 'crow:3': carrion, 'golem:3': glacier };
for (const kind of new Set(Object.keys(REDO9).map(k => k.split(':')[0]))) { const prev = BOSS_ART2[kind]; BOSS_ART2[kind] = a => { const fn = REDO9[kind + ':' + a.region]; return fn ? fn(a) : prev(a); }; }
bossArtCache.clear();
}
