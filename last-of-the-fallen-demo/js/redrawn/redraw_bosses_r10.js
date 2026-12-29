// Round ten bosses for Last of the Fallen: three new designs, each standing up with a face. Bosses face LEFT.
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

// ---------- 1. Rotgullet: "empty inside. hungry inside." A starved toad-man crouched on frog's legs in a rotten coat. His head is a
// wide flat toad's skull with a grin from one side to the other and small sick-green lights deep in the sockets. His coat hangs
// open on a ribcage with nothing in it, only the bile pooled at the bottom, glowing, and the flies ----------
const rotgullet = a => { const p = P(a), W = 48, H = 50, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, hot = p.P2 || p.sp, eyeC = hot ? GLOW[4] : GLOW[3];
  // the far leg, a frog's, folded under him
  part(g, t => { limb(t, [[29, 34, 2.6], [37, 38, 2.2], [33, 45, 1.6], [34, gy - 1, 1.2]], dk(HIDE, 0.4)); for (let k = 0; k < 3; k++) ln(t, 34, gy, 30 + k * 3, gy, dk(HIDE, 0.3)[3]); });
  // the far arm, hanging
  part(g, t => { limb(t, [[30, 20 + by, 1.7], [35, 30 + by, 1.3], [34, 40, 1.1]], dk(HIDE, 0.42)); claws(t, 34, 41, 0, 1, 3, BONE[2], 3); });
  // the near leg, crouched, the knee out in front, a long webbed foot
  part(g, t => { limb(t, [[22, 34, 3], [13, 38, 2.4], [19, 45, 1.7], [18, gy - 1, 1.4]], HIDE); for (let k = 0; k < 4; k++) { ln(t, 18, gy, 9 + k * 2, gy, HIDE[2 + (k & 1)]); px(t, 9 + k * 2, gy - 1, HIDE[4]); } }, { grit: 0.12, seed: 3 });
  // the body: lean, hunched, in a coat rotted to rags
  part(g, t => { pol(t, [[17, 18 + by], [31, 17 + by], [33, 26 + by], [30, 36], [18, 36], [15, 26 + by]], HIDE, { I0: 0.45 });
    const hem = []; for (let k = 0; k <= 6; k++) hem.push([34 - k * 3.2, 41 + (k % 2 ? -3 : 0) + ((k + p.f) % 4 === 0 ? 1 : 0)]);
    pol(t, [[26, 16 + by], [32, 17 + by], [35, 27 + by], ...hem.slice(0, 3)], COAT, { I0: 0.5 }); pol(t, [[22, 16 + by], [16, 18 + by], [13, 27 + by], ...hem.slice(4)], COAT, { I0: 0.58 });
    for (const [x0, x1] of [[29, 31], [15, 17]]) ln(t, x0, 20 + by, x1, 38, COAT[1]); }, { grit: 0.14, seed: 5 });
  // the ribcage, open and empty: only the bile pooled at the bottom of it
  const rx = 23, ry = 26 + by, inR = inE(rx, ry, 4.6, 7.2);
  for (let y = ry - 8; y <= ry + 8; y++) for (let x = rx - 5; x <= rx + 5; x++) { if (!inR(x, y)) continue; const pool = y >= ry + 3 + Math.round(Math.sin(x + p.f) * 0.6);
    g.set(x, y, pool ? pickT(BILE, 0.45 + (y - ry - 3) * 0.08 + (hot ? 0.2 : 0) + Math.sin(x * 1.3 + p.f * 2) * 0.1, x, y, 0.4) : (y - ry) % 2 === 0 && Math.abs(x - rx) > 0 ? (Math.abs(x - rx) > 3 ? BONE[2] : BONE[3]) : '#070508'); }
  ln(g, rx, ry - 7, rx, ry + 2, BONE[1]); for (let y = ry - 2; y < ry + 3; y++) if (!((y - ry) % 2)) { px(g, rx - 4, y + 1, BONE[1]); px(g, rx + 4, y + 1, BONE[1]); }
  for (const [x, l] of [[rx - 1, 2 + (p.f & 1)], [rx + 2, 1 + ((p.f + 1) & 1)]]) for (let i = 1; i <= l; i++) px(g, x, ry + 7 + i, i === l ? BILE[4] : BILE[3]);
  for (let k = 0; k < 4; k++) px(g, rx - 3 + ((k * 3 + p.f) % 7), ry - 4 + ((k * 5 + p.f * 2) % 6), OL);
  // the near arm: long, thin, the fingers like roots
  const A = p.wind ? [[17, 19 + by, 1.9], [11, 11, 1.4], [9, 3, 1.1]] : p.hit ? [[17, 19 + by, 1.9], [9, 22, 1.4], [2, 24, 1.1]] : [[17, 19 + by, 1.9], [11, 29 + by, 1.4], [9, 39, 1.1]];
  part(g, t => { limb(t, A, HIDE); const [x, y] = A[2]; claws(t, x, y, p.hit ? -1 : -0.3, p.wind ? -1 : p.hit ? 0 : 1, 4, BONE[3], 4); px(t, A[1][0], A[1][1] - 1, HIDE[5]); }, { grit: 0.1, seed: 7 });
  // the head: a toad's skull, wide and flat, the grin from one side to the other
  const hx = 17 + (p.hit ? -2 : 0), hy = 11 + by + (p.wind ? -1 : p.hit ? 1 : 0), jaw = p.hit ? 4 : p.sp ? 3 : p.wind ? 1 : 0;
  part(g, t => { ell(t, hx, hy + 2 + jaw, 6.6, 2.6, dk(PALE, 0.15), { I: 0.05 });
    ell(t, hx, hy, 7.6, 4.4, PALE, { I: 0.12 }); ell(t, hx - 4, hy - 3, 2.8, 2.4, PALE, { I: 0.2 }); ell(t, hx + 3, hy - 4, 2.6, 2.2, dk(PALE, 0.1), { I: 0.2 }); }, { grit: 0.1, seed: 9 });
  for (const [ex, ey] of [[hx - 5, hy - 3], [hx + 2, hy - 4]]) { sock(g, ex, ey, OL, 3); sock(g, ex, ey + 1, OL, 3); sock(g, ex, ey + 2, OL, 2); px(g, ex + 1, ey + 1, eyeC); if (hot || p.f !== 3) px(g, ex + 1, ey, mix(eyeC, '#000000', 0.4)); }
  sock(g, hx - 1, hy - 1, OL, 2); px(g, hx + 4, hy, PALE[1]); ln(g, hx - 6, hy + 1, hx - 3, hy + 2, PALE[1]);
  // the mouth: a line of teeth the width of the skull; open, a gullet of black and bile
  for (let x = hx - 7; x <= hx + 6; x++) { const o = Math.round(jaw * (1 - Math.abs(x - hx + 1) / 9)); for (let y = hy + 2; y <= hy + 2 + o; y++) g.set(x, y, y === hy + 2 ? OL : y === hy + 2 + o ? OL : x > hx - 2 && x < hx + 3 && o > 2 ? BILE[2] : '#100608');
    if (x > hx - 7 && x < hx + 6) { if (x % 2 === 0) px(g, x, hy + 2, BONE[5]); if (x % 2 === 1) px(g, x, hy + 2 + o, BONE[4]); } }
  if (p.hit) { limb(g, [[hx - 5, hy + 4, 1.3], [7, hy + 6, 1], [1, hy + 5, 0.9]], MEAT); ell(g, 1, hy + 5, 1.6, 1.6, MEAT, { I: 0.25 }); px(g, 0, hy + 4, '#e8a080'); }
  for (const [x, l] of [[hx - 4, 2 + (p.f & 1)], [hx + 3, 1 + ((p.f + 1) & 1)]]) for (let i = 1; i <= l; i++) px(g, x, hy + 3 + jaw + i, i === l ? BILE[4] : BILE[3]);
  for (let k = 0; k < (hot ? 10 : 6); k++) { const x = 4 + ((k * 9 + p.f * 3) % 40), y = 1 + ((k * 7 + p.f * 2) % 9); px(g, x, y, OL); }
  return up(g);
};

// ---------- 2. The Frostbitten Carrion: "it feeds on the frozen, and waits for more". A tall thing in a cloak of black feathers
// frozen stiff, standing on a crow's legs, with a crow's skull for a face, two cold eyes and the beak hanging long. The cloak hangs
// open on ribs rimed with ice that glow cold. One talon hand drags a frozen body behind it by the ankle ----------
const carrion = a => { const p = P(a), W = 52, H = 54, g = new PG(W, H), gy = H - 1, cx = 22, by = p.s > 1 ? 1 : 0, hot = p.P2 || p.sp, eyeC = hot ? '#e8ffff' : COLD;
  const FE = ['#07080c', '#0e1118', '#161b26', '#222a38', '#323c4e', '#465266'];
  const icicles = (t, pts) => { for (const [x, y, l] of pts) for (let i = 0; i < l; i++) px(t, Math.round(x), Math.round(y) + i, i === l - 1 ? ICE[3] : ICE[5]); };
  // the frozen dead it drags behind it, its leg held up by the ankle
  const ank = p.hit ? [36, 34] : [36, 37 + by];
  part(g, t => { pol(t, [[33, gy - 4], [48, gy - 5], [50, gy], [32, gy]], WSKIN, { I0: 0.55 }); ell(t, 49, gy - 3, 2.4, 2.2, WSKIN, { I: 0.1 }); pol(t, [[33, gy - 4], [41, gy - 5], [41, gy], [32, gy]], CLOTH, { I0: 0.6 });
    limb(t, [[34, gy - 3, 1.1], [35, gy - 9, 0.9], [ank[0], ank[1] + 1, 0.8]], WSKIN); tint(t, inE(44, gy - 3, 3, 2), MEAT[2], 0.5); }, { grit: 0.08, seed: 6 });
  px(g, 48, gy - 4, OL); px(g, 50, gy - 4, OL); px(g, 49, gy - 2, OL); for (let k = 0; k < 5; k++) px(g, 33 + k * 4, gy - 5 - (k & 1), ICE[5]);
  // legs: a crow's, black, the talons spread on the ice
  part(g, t => { for (const [x0, x1, R] of [[cx + 3, cx + 5, dk(FE, 0.1)], [cx - 3, cx - 5 + (p.hit ? -2 : 0), FE]]) { limb(t, [[x0, 39, 1.4], [x1 + 1, 46, 1], [x1, gy - 1, 0.8]], R); ln(t, x1, gy, x1 - 4, gy, BONE[1]); ln(t, x1, gy, x1 + 2, gy, BONE[1]); px(t, x1 - 5, gy - 1, BONE[2]); } });
  // the far arm, dragging the body
  part(g, t => { limb(t, [[cx + 7, 18 + by, 1.4], [cx + 11, 27 + by, 1.1], [ank[0] - 1, ank[1], 0.9]], dk(WSKIN, 0.45)); claws(t, ank[0] - 1, ank[1], 1, 0.4, 4, OL, 3); });
  // the cloak of black feathers, frozen stiff, falling to a ragged hem hung with icicles
  const hem = []; for (let k = 0; k <= 8; k++) hem.push([cx + 11 - k * 2.75, 42 + (k % 2 ? -3 : 0) + ((k + p.f) % 4 === 0 ? 1 : 0)]);
  part(g, t => { pol(t, [[cx - 4, 13 + by], [cx + 6, 13 + by], [cx + 10, 22 + by], [cx + 11, 42], ...hem.slice(1, -1), [cx - 11, 42], [cx - 9, 22 + by]], FE, { I0: 0.5, grad: (x, y) => -(y - 20) * 0.004 });
    for (let r = 0; r < 6; r++) for (let k = 0; k < 6; k++) { const x = cx - 10 + k * 4 + (r & 1) * 2, y = 18 + by + r * 4; if (t.get(x, y) && t.get(x, y + 1)) { px(t, x, y, FE[4]); px(t, x + 1, y + 1, FE[1]); if (hsh(x, y, 4) < 0.25) px(t, x, y - 1, ICE[4]); } }
    snowTop(t, 0.5, 3); icicles(t, hem.filter((h, k) => k % 2 === 0).map(([x, y], k) => [x, y + 1, 2 + ((k + 1) % 2)])); }, { grit: 0.08, seed: 2 });
  // it hangs open on ribs rimed with ice, glowing cold
  const rx = cx - 1, ry = 25 + by, inR = inE(rx, ry, 3.6, 7);
  for (let y = ry - 7; y <= ry + 7; y++) for (let x = rx - 4; x <= rx + 4; x++) { if (!inR(x, y)) continue; const d = Math.abs(x - rx + 0.5) / 4;
    g.set(x, y, (y - ry) % 2 ? '#05070c' : pickT(ICE, 0.95 - d * 0.7 - Math.abs(y - ry) * 0.04 + (hot ? 0.15 : 0), x, y, 0.3)); }
  ln(g, rx, ry - 6, rx, ry + 5, WSKIN[2]);
  // a ruff of feathers stood up round the neck
  part(g, t => { for (let k = 0; k < 7; k++) pol(t, [[cx - 6 + k * 2, 15 + by], [cx - 7 + k * 2 + (k > 3 ? 2 : 0), 7 + by + (k % 2) * 2], [cx - 4 + k * 2, 15 + by]], FE, { I0: 0.55 }); snowTop(t, 0.3, 4); });
  // the near arm, the talon fingers long and black
  const A = p.wind ? [[cx - 6, 15 + by, 1.4], [cx - 11, 8, 1.1], [cx - 13, 1, 0.9]] : p.hit ? [[cx - 6, 15 + by, 1.4], [cx - 13, 21, 1.1], [cx - 21, 22, 0.9]] : [[cx - 6, 15 + by, 1.4], [cx - 11, 24 + by, 1.1], [cx - 12, 33 + by, 0.9]];
  part(g, t => { limb(t, A, dk(WSKIN, 0.2)); const [x, y] = A[2]; claws(t, x, y, p.hit ? -1 : -0.4, p.wind ? -1 : p.hit ? 0.2 : 1, 4, OL, 5); }, { grit: 0.08 });
  // the crow's skull: two cold eyes, the beak hanging long, frozen blood on it, icicles
  const hx = cx - 1 + (p.hit ? -3 : 0), hy = 10 + by + (p.wind ? -1 : p.hit ? 2 : 0), gape = p.hit || p.sp ? 2 : 0;
  part(g, t => { ell(t, hx + 0.5, hy - 0.5, 4.4, 4, CBONE, { I: 0.02 }); pol(t, [[hx - 3, hy + 2], [hx + 3, hy + 2], [hx + 1, hy + 5], [hx - 2, hy + 5]], CBONE, { I0: 0.4 });
    pol(t, [[hx - 3, hy + 1], [hx - 14, hy + 9], [hx - 15, hy + 11], [hx - 1, hy + 5]], dk(CBONE, 0.55), { I0: 0.55 });
    if (gape) pol(t, [[hx - 2, hy + 5], [hx - 12, hy + 12 + gape], [hx, hy + 6]], CHAR, { I0: 0.35 }); });
  ln(g, hx - 3, hy + 2, hx - 13, hy + 9, CBONE[2]); px(g, hx - 15, hy + 12, MEAT[2]); px(g, hx - 14, hy + 12, MEAT[3]); px(g, hx - 15, hy + 13, ICE[5]);
  for (const ex of [hx - 3, hx + 1]) { sock(g, ex - 1, hy - 2, OL, 3); sock(g, ex - 1, hy - 1, OL, 3); sock(g, ex - 1, hy, OL, 3); px(g, ex, hy - 1, eyeC); px(g, ex, hy - 2, mix(eyeC, '#000000', 0.45)); }
  ln(g, hx - 1, hy - 4, hx + 2, hy - 3, CBONE[2]); for (const [x, l] of [[hx - 6, 2], [hx - 9, 3 + (p.f & 1)], [hx - 12, 2]]) for (let i = 1; i <= l; i++) px(g, x, hy + 4 + Math.round((hx - x) * 0.62) + i, ICE[5]);
  if (p.sp || p.P2) for (let k = 0; k < 10; k++) px(g, 2 + ((k * 11 + p.f * 4) % 48), 2 + ((k * 7 + p.f * 3) % 30), ICE[4 + (k & 1)]);
  return up(g);
};

// ---------- 3. The Glacier Colossus: "a furnace gone cold with its keepers inside". The Kiln's cold brother: a hunched giant of
// frost-cracked stone with shards of ice grown out of its back. Its head is an iron furnace hood with two cold vents for eyes and
// a grate of a mouth that glows blue, icicles for teeth. In its chest the firebox is full of ice, and the keepers are in it,
// dark shapes frozen mid-scream, their pale frozen arms reaching out through the open door ----------
const glacier = a => { const p = P(a), W = 50, H = 48, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, hot = p.P2 || p.sp ? 1 : 0;
  const ST = ['#0c1018', '#162030', '#223044', '#324458', '#465c72', '#62788e'], HD = ['#0c0c12', '#181a22', '#262a34', '#383e4a', '#4e5664', '#6a7280'];
  const seams = (t, list) => { for (const pts of list) for (let i = 0; i < pts.length - 1; i++) ln(t, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], hot ? '#e8ffff' : COLD); };
  const course = (t, y0) => { for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const c = t.get(x, y); if (!c) continue; const r = Math.floor((y - y0) / 3); if ((y - y0) % 3 === 0 && (x + r * 2) % 6) t.d[y * t.w + x] = mix(c, '#000000', 0.3); } };
  // shards of ice grown out of its back
  // far arm, hanging to the ground
  part(g, t => { limb(t, [[37, 15 + by, 3.2], [42, 26 + by, 2.6], [41, 36, 2.2]], dk(ST, 0.45)); course(t, 15); for (let k = -1; k <= 1; k++) ln(t, 41, 37, 41 + k * 2, gy - 1, dk(ST, 0.3)[4]); });
  // legs, short and thick
  part(g, t => { limb(t, [[33, 31, 3.4], [36, 38, 3], [35, gy - 2, 2.6]], dk(ST, 0.32)); ell(t, 34, gy - 0.8, 4, 1.4, dk(ST, 0.32));
    limb(t, [[22, 31, 3.6], [19, 38, 3.2], [20, gy - 2, 2.8]], ST); ell(t, 18, gy - 0.8, 4.6, 1.5, ST); course(t, 31); seams(t, [[[21, 34], [19, 38], [21, 42]]]); snowTop(t, 0.3, 2); }, { grit: 0.1, seed: 2 });
  // the body: hunched stone, cracked with cold light
  part(g, t => { pol(t, [[15, 16 + by], [21, 9 + by], [31, 6 + by], [39, 9 + by], [43, 18 + by], [40, 30], [33, 34], [20, 34], [15, 27]], ST, { I0: 0.48 }); course(t, by); rime(t);
    seams(t, [[[37, 9 + by], [35, 14 + by], [38, 19 + by], [36, 25 + by]], [[32, 7 + by], [31, 11 + by]], [[40, 22 + by], [38, 27]]]);
    if (p.P2) seams(t, [[[17, 25 + by], [19, 29], [18, 33]], [[26, 8 + by], [28, 11 + by]], [[33, 31], [37, 32]]]); snowTop(t, 0.6, 3); }, { grit: 0.1, seed: 4 });
  // the firebox, full of ice; the keepers frozen in it, dark against the cold light
  const fx0 = 21, fx1 = 32, fy0 = 15 + by, fy1 = 29 + by;
  part(g, t => { for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) { const arch = y - fy0 < 3 && Math.abs(x - (fx0 + fx1) / 2) > 3 + (y - fy0) * 1.3; if (arch) continue;
      const k = (y - fy0) / (fy1 - fy0), fl = Math.sin(x * 1.1 + y * 0.7 + p.f) * 0.08; t.set(x, y, pickT(ICE, 0.95 - k * 0.45 + fl + hot * 0.1, x, y, 0.5)); }
    const D = ['#0a0e16', '#121a26', '#1c2838', '#283a50', '#344a64'];
    ell(t, 28, fy0 + 6, 2.3, 2.5, D, { I: 0.3 }); sock(t, 27, fy0 + 6, ICE[5]); px(t, 29, fy0 + 6, ICE[5]); sock(t, 27, fy0 + 8, D[0], 3); px(t, 28, fy0 + 9, D[0]);
    limb(t, [[28, fy0 + 9, 1.4], [29, fy0 + 14, 1.2]], D); ell(t, 24, fy0 + 10, 1.8, 2, D, { I: 0.3 }); px(t, 23, fy0 + 10, ICE[4]); px(t, 25, fy0 + 10, ICE[4]); px(t, 24, fy0 + 11, D[0]);
    for (const [x, y] of [[23, fy0 + 3], [31, fy0 + 10]]) { ln(t, x, y + 3, x, y, D[2]); for (let k = -1; k <= 1; k++) px(t, x + k, y - 1 - (k === 0 ? 1 : 0), D[2]); }
    for (const q of [[[22, fy0 + 5], [24, fy0 + 7], [23, fy1]], [[31, fy0 + 3], [30, fy0 + 7]]]) for (let i = 0; i < q.length - 1; i++) ln(t, q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], ICE[5]); }, { ol: '#0a1220' });
  // their arms, frozen pale, reaching out through the door
  const reach = (t, x0, y0, x1, y1, R) => { limb(t, [[x0, y0, 0.9], [x1, y1, 0.6]], R); claws(t, x1, y1, -1, 0, 3, R[4], 2); ln(t, x1, y1, x1 - 1, y1 - 2, R[4]); };
  part(g, t => { reach(t, 24, fy0 + 7, 15 - (p.f & 1), fy0 + 5, WSKIN); reach(t, 25, fy0 + 12, 16, fy0 + 15 + (p.f >> 1), dk(WSKIN, 0.2)); if (p.sp || p.P2) reach(t, 27, fy0 + 3, 20, fy0 - 2, WSKIN); }, { ol: '#0a1220', after: t => { for (let i = 0; i < t.d.length; i++) if (t.d[i] && hsh(i, 1, 9) < 0.15) t.d[i] = ICE[5]; } });
  // the iron door, swung open, hung with icicles
  part(g, t => { pol(t, [[fx1 + 1, fy0 + 1], [fx1 + 5, fy0 + 3], [fx1 + 5, fy1 + 1], [fx1 + 1, fy1 + 1]], HD, { I0: 0.55 }); for (let y = fy0 + 4; y < fy1; y += 4) px(t, fx1 + 3, y, HD[5]); for (let x = fx1 + 1; x <= fx1 + 5; x += 2) ln(t, x, fy1 + 2, x, fy1 + 3 + (x & 1), ICE[5]); });
  if (p.sp) for (let k = 0; k < 8; k++) px(g, fx0 + ((k * 5 + p.f * 3) % 12), fy0 - 1 - ((k * 3 + p.f) % 6), ICE[4 + (k & 1)]);
  // near arm: long, the fist sheathed in ice, a shackle and chain off the wrist
  const A = p.wind ? [[19, 15 + by, 3.6], [11, 9, 3], [9, 3, 2.6]] : p.hit ? [[19, 16 + by, 3.6], [11, 27, 3], [7, 38, 2.6]] : [[19, 16 + by, 3.6], [12, 25 + by, 3], [10, 34, 2.6]];
  const fist = p.wind ? [9, 2] : p.hit ? [7, 41] : [10, 37];
  part(g, t => { limb(t, A, ST); ell(t, fist[0], fist[1], 4.2, 3.6, ST); course(t, 15); rime(t); seams(t, [[[A[1][0] + 1, A[1][1] - 2], [A[1][0] - 1, A[1][1] + 2]]]);
    const d = p.wind ? -1 : 1; for (let k = -1; k <= 1; k++) pol(t, [[fist[0] + k * 2 - 0.8, fist[1] + d * 2], [fist[0] + k * 2 - (p.hit ? 1 : 0), fist[1] + d * 6], [fist[0] + k * 2 + 0.8, fist[1] + d * 2]], ICE, { I0: 0.75 });
    const [wx, wy] = A[2]; for (let k = 0; k < 4; k++) px(t, wx + 2 + (k & 1), wy + 2 + k, HD[k % 2 ? 2 : 4]); snowTop(t, 0.4, 8); }, { grit: 0.08, seed: 8 });
  // the head: an iron furnace hood, two cold vents for eyes, a grate of a mouth glowing blue, icicles for teeth
  const hx = 14 + (p.hit ? -2 : 0), hy = 12 + by + (p.hit ? 3 : p.wind ? -1 : 0), jaw = p.hit || p.sp ? 2 : 0;
  part(g, t => { ell(t, hx, hy, 6.4, 7, HD, { I: 0.08 }); pol(t, [[hx - 7, hy + 4], [hx + 7, hy + 4], [hx + 6, hy + 8 + jaw], [hx - 6, hy + 8 + jaw]], HD, { I0: 0.4 });
    for (let y = hy - 6; y <= hy + 3; y += 3) for (let x = hx - 6; x <= hx + 6; x += 4) if (t.get(x, y)) px(t, x, y, HD[5]); ell(t, hx + 1, hy - 7, 2, 1.2, HD); rime(t); snowTop(t, 0.7, 6); }, { grit: 0.08, seed: 6 });
  const glow = ['#2a4a6a', '#5a8ab0', COLD, '#e8ffff'];
  for (const ex of [hx - 5, hx + 1]) { sock(g, ex, hy - 3, OL, 4); sock(g, ex, hy - 2, OL, 4); sock(g, ex, hy - 1, OL, 4); sock(g, ex + 1, hy - 2, glow[3], 2); px(g, ex + 1, hy - 1, glow[2]); px(g, ex + 2, hy - 1, glow[2]); px(g, ex + 1, hy - 3, glow[1]); }
  for (let y = hy + 2; y <= hy + 6 + jaw; y++) for (let x = hx - 5; x <= hx + 4; x++) { if (y === hy + 2 && (x === hx - 5 || x === hx + 4)) continue; g.set(x, y, y >= hy + 4 + jaw ? glow[2 + hot] : y === hy + 3 + jaw ? glow[1] : OL); }
  for (let x = hx - 4; x <= hx + 3; x += 2) { px(g, x, hy + 2, ICE[5]); px(g, x, hy + 3, ICE[4]); if (jaw) px(g, x, hy + 4, ICE[3]); px(g, x + 1, hy + 6 + jaw, HD[3]); }
  for (const [dx, l] of [[-4, 2], [-2, 3 + (p.f & 1)], [0, 2], [2, 3], [4, 1]]) for (let i = 1; i <= l; i++) px(g, hx + dx, hy + 8 + jaw + i, i === l ? ICE[3] : ICE[5]);
  for (let k = 0; k < 5; k++) { const y = hy - 9 - k, x = hx + 1 + Math.round(Math.sin(k * 1.1 + p.f) * 1.2); if (y >= 0) px(g, x, y, k % 2 ? ICE[3] : ICE[4]); }
  if (p.hit) for (let k = 0; k < 5; k++) pol(g, [[k * 3, gy + 1], [k * 3 + 1, gy - 3 - (k % 2) * 2], [k * 3 + 2, gy + 1]], ICE, { I0: 0.72 });
  // a ridge of ice grown out of its back, taller than the body's canvas: draw it on a taller one and lay the body over it
  const OY = 9, G2 = new PG(W, H + OY);
  part(G2, t => { for (const [x0, y0, x1, y1, w] of [[22, 11, 17, -1, 2.4], [28, 8, 26, -8, 3.2], [34, 8, 38, -6, 3], [39, 12, 47, 1, 2.6], [42, 18, 49, 11, 2]]) {
      const b0 = [x0 - w, y0 + 3 + by + OY], b1 = [x0 + w, y0 + 3 + by + OY], tp = [x1, y1 + by + OY]; pol(t, [b0, tp, b1], ICE, { I0: 0.66 }); pol(t, [[x0, y0 + 3 + by + OY], tp, b1], dk(ICE, 0.25), { I0: 0.5 }); ln(t, x0, y0 + 2 + by + OY, tp[0], tp[1] + 1, ICE[5]); } }, { grit: 0.03 });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = g.get(x, y); if (c) G2.set(x, y + OY, c); }
  return up(G2);
};

const REDO10 = { 'toad:2': rotgullet, 'crow:3': carrion, 'golem:3': glacier };
for (const kind of new Set(Object.keys(REDO10).map(k => k.split(':')[0]))) { const prev = BOSS_ART2[kind]; BOSS_ART2[kind] = a => { const fn = REDO10[kind + ':' + a.region]; return fn ? fn(a) : prev(a); }; }
bossArtCache.clear();
}
