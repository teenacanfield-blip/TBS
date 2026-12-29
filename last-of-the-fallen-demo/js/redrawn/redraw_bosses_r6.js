// Round six bosses for Last of the Fallen. Drawn the way the bosses that were kept are drawn (js/boss_sprites.js):
// a small hand-pixelled sprite, about 30-44 pixels, a dark muted palette, a dark outline around each part, then shown 3x.
// And made frightening: gaunt bodies, skulls, burning or milky eyes, teeth, wounds. Bosses face LEFT.
// pose: 0/1 idle, 2 wind-up, 3 strike, 4-5 special. f: 0-3 idle loop. P2: second phase.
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

// ---------- 1. Mawmother: a swollen bog-toad as big as a cart. A crown of milky eyes, a mouth full of needles,
// and two thin human arms where her front legs should be ----------
const mawmother = a => { const p = P(a), W = 50, H = 28, g = new PG(W, H), gy = H - 1;
  const lunge = p.hit ? -3 : 0, sq = p.wind ? 1 : 0, inf = p.sp ? 1 : 0, cx = 30 + lunge, cy = 14 + sq + (p.s > 1 ? 0.4 : 0);
  const open = p.hit ? 6 : p.sp ? 5 : p.wind ? 2 : 1 + (p.f === 2 ? 1 : 0), eyeC = p.P2 || p.sp ? RED : MILK;
  const armR = PALE, hand = (t, x, y, d, R) => { ln(t, x, y, x - 3, y, R[3]); ln(t, x, y - 1, x - 3, y - 2, R[3]); ln(t, x + 1, y - 1, x - 1, y - 3, R[2]); px(t, x - 4, y, R[5]); px(t, x - 4, y - 2, R[5]); };
  // far arm, behind
  part(g, t => { limb(t, [[cx - 11, cy + 5, 1.3], [cx - 16, cy + 9, 1], [cx - 18, gy - 0.5, 0.7]], dk(armR, 0.45)); hand(t, cx - 18, gy, -1, dk(armR, 0.45)); });
  // the back foot and haunch
  part(g, t => { ell(t, cx + 13, gy - 0.6, 5, 1.4, dk(ROT, 0.2)); ell(t, cx + 11, cy + 5, 7, 6.5, ROT); }, { grit: 0.12, seed: 2 });
  // body and head, one swollen mass, lumpy with boils
  part(g, t => { ell(t, cx + 1, cy - 1, 17.5 + inf, 10 + inf, ROT); ell(t, cx - 13, cy + 1, 10, 6.5, ROT);
    for (const [bx, by, r] of [[cx - 1, cy - 8, 1.6], [cx + 6, cy - 9, 1.2], [cx + 11, cy - 6, 1.8], [cx - 6, cy - 6, 1], [cx + 3, cy - 4, 1.1], [cx + 14, cy - 1, 1.3], [cx + 8, cy - 1, 0.9]])
      ell(t, bx, by, r, r, BOIL); }, { grit: 0.16, seed: 4 });
  // the mouth: a long wet slit that opens back to the eyes
  const m0 = cx - 23, m1 = cx - 6, yU = cy + 2 - Math.floor(open / 2), yL = cy + 3 + Math.ceil(open / 2);
  for (let x = m0; x <= m1; x++) { const k = Math.min(1, (m1 - x) / 5), a0 = Math.round(yU + (1 - k) * (cy + 2 - yU)), b0 = Math.round(yL - (1 - k) * (yL - cy - 3));
    for (let y = a0; y <= b0; y++) g.set(x, y, y === a0 || y === b0 ? MEAT[2] : MEAT[(x + y) % 3 === 0 ? 1 : 0]); }
  // the lower jaw and throat
  part(g, t => { ell(t, cx - 12, yL + 2, 10.5, 3.2 + (p.sp ? 1 : 0), GUT); }, { grit: 0.1, seed: 6 });
  // needle teeth, top and bottom
  for (let x = m0 + 1; x <= m1 - 2; x += 2) { px(g, x, yU, BONE[5]); if (open >= 2) px(g, x, yU + 1, BONE[3]); if (open >= 4 && x % 4 === 1) px(g, x, yU + 2, BONE[2]); }
  for (let x = m0 + 2; x <= m1 - 3; x += 2) { px(g, x, yL, BONE[4]); if (open >= 3) px(g, x, yL - 1, BONE[2]); }
  if (p.hit) { ln(g, m0 + 3, yL - 2, 1, yL - 1, MEAT[3]); ln(g, m0 + 3, yL - 1, 1, yL, MEAT[2]); ell(g, 1, yL - 0.5, 1.5, 1.4, MEAT); } // the tongue lashes out
  // drool
  for (const [x, l] of [[m0 + 4, 2 + (p.f & 1)], [m0 + 9, 3 - (p.f & 1)], [m1 - 4, 2]]) for (let i = 1; i <= l; i++) px(g, x, yL + 2 + i - (p.sp ? 0 : 1), i === l ? BOIL[4] : BOIL[2]);
  // near arm: thin, human, too long, the fingers splayed in the mud
  part(g, t => { limb(t, [[cx - 9, cy + 6, 1.5], [cx - 15 + lunge * 0.5, cy + 8, 1.1], [cx - 21 + lunge, gy - 0.5, 0.8]], armR); px(t, cx - 15 + lunge * 0.5, cy + 7, armR[5]); hand(t, cx - 21 + lunge, gy, -1, armR); });
  // the crown of eyes
  const EYES = [[-21, -1, 1], [-18, -3, 2], [-15, -5, 1], [-12, -7, 2], [-8, -8, 1], [-16, -1, 1], [-12, -3, 1], [-9, -5, 1], [-5, -6, 1]];
  for (const [ex, ey, w] of EYES) { const x = cx + ex, y = cy + ey; sock(g, x - 1, y, OL, w + 2); sock(g, x - 1, y + 1, OL, w + 2); sock(g, x, y, eyeC, w); if (w > 1) px(g, x + 1, y, p.P2 || p.sp ? '#7a0c0c' : '#2a2a22'); }
  return up(g);
};

// ---------- 2. Rotgullet: a drowned corpse's stomach grown huge, walking on four stolen legs. Its belly is a mouth,
// caged with its own ribs; the head it came from hangs off the front on a stretched neck ----------
const rotgullet = a => { const p = P(a), W = 48, H = 30, g = new PG(W, H), gy = H - 1;
  const sq = p.wind ? 1 : 0, lunge = p.hit ? -2 : 0, cx = 28 + lunge, cy = 12 + sq + (p.s > 1 ? 0.5 : 0), open = p.hit ? 5 : p.sp ? 4 : 2 + (p.f === 2 ? 1 : 0);
  const eyeC = p.P2 || p.sp ? RED : MILK, LEG = CORPSE;
  const leg = (t, hx, R, ph) => { const st = Math.round(p.sw * ph); limb(t, [[hx, cy + 8, 1.2], [hx + 3, cy + 12, 0.9], [hx - 1 + st, gy - 0.5, 0.7]], R); ln(t, hx - 1 + st, gy, hx - 3 + st, gy, R[3]); };
  part(g, t => { leg(t, cx - 5, dk(LEG, 0.45), -1); leg(t, cx + 8, dk(LEG, 0.45), 1); });
  // the stomach
  part(g, t => { ell(t, cx, cy, 15.5 + (p.sp ? 1 : 0), 10.5, CORPSE);
    tint(t, inE(cx + 6, cy - 3, 4, 3), '#3a1838', 0.35); tint(t, inE(cx - 4, cy + 6, 5, 2.5), '#2e3418', 0.4); tint(t, inE(cx + 10, cy + 4, 3, 3), '#3a1838', 0.3);
    // stitches across the top
    for (let i = 0; i <= 12; i++) { const x = cx - 3 + i, y = Math.round(cy - 9 + i * 0.45 + (i * i) * 0.01); px(t, x, y, CORPSE[0]); if (i % 2 === 0) { px(t, x, y - 1, CORPSE[1]); px(t, x, y + 1, CORPSE[1]); } } }, { grit: 0.15, seed: 7 });
  // the belly mouth, with ribs for bars
  const mx = cx - 6, my = cy + 3, hw = 8;
  for (let x = mx - hw; x <= mx + hw; x++) { const k = 1 - Math.abs(x - mx) / (hw + 1), h = Math.max(0, Math.round(open * k)); for (let y = my - h; y <= my + Math.ceil(h * 0.6); y++) g.set(x, y, y === my - h ? MEAT[2] : MEAT[(x + y) & 1 ? 0 : 1]); }
  for (let x = mx - hw + 2; x <= mx + hw - 1; x += 3) { const k = 1 - Math.abs(x - mx) / (hw + 1), h = Math.round(open * k); if (h < 1) continue; ln(g, x, my - h - 1, x, my + Math.ceil(h * 0.6) + 1, BONE[4]); px(g, x, my - h - 1, BONE[5]); }
  for (let x = mx - hw + 1; x <= mx + hw - 1; x += 2) { const k = 1 - Math.abs(x - mx) / (hw + 1), h = Math.round(open * k); if (h >= 1) { px(g, x, my - h + 1, BONE[3]); } }
  if (p.hit || p.sp) for (let i = 0; i < 12; i++) { const x = mx - hw - 1 - i * 1.6, y = my + i * i * 0.07 - 1; px(g, Math.round(x), Math.round(y), i % 3 ? '#a8c040' : '#d8e878'); if (i % 2) px(g, Math.round(x), Math.round(y) + 1, '#6a7a20'); }
  // near legs
  part(g, t => { leg(t, cx - 10, LEG, 1); leg(t, cx + 3, LEG, -1); });
  // the neck and the head it hangs from
  const hx = cx - 20 + (p.wind ? 2 : 0), hy = cy - 4 + (p.wind ? -3 : p.hit ? 2 : 0) + (p.s > 1 ? 1 : 0);
  part(g, t => { limb(t, [[cx - 10, cy - 6, 1.6], [cx - 15, cy - 10, 1.1], [hx + 1, hy - 4, 1]], CORPSE); ell(t, hx, hy, 3.2, 3.8, PALE, { I: -0.05 }); }, { grit: 0.08, seed: 9 });
  // its face: sunken eyes, the jaw hanging open, hair in strings
  px(g, hx - 2, hy - 1, OL); px(g, hx - 1, hy - 1, OL); px(g, hx + 1, hy - 1, OL); px(g, hx - 2, hy - 1, eyeC); px(g, hx + 1, hy - 1, eyeC);
  ln(g, hx - 1, hy + 2, hx - 1, hy + 3 + (p.hit ? 1 : 0), OL); px(g, hx, hy + 2, OL); px(g, hx - 2, hy + 2, MEAT[1]);
  for (const [dx, l] of [[1, 4], [2, 6], [3, 3]]) ln(g, hx + dx, hy - 3, hx + dx + 1, hy - 3 + l, CLOTH[2]);
  // flies
  for (let k = 0; k < 5; k++) { const x = cx - 10 + ((k * 9 + p.f * 3) % 26), y = 1 + ((k * 5 + p.f * 2) % 8); px(g, x, y, OL); }
  return up(g);
};

// ---------- 3. The Kiln Colossus: a hunched brick furnace that learned to walk. In its chest, behind the grate, a skull screams in the fire ----------
const kiln = a => { const p = P(a), W = 44, H = 42, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0, heat = p.P2 || p.sp ? 1 : 0;
  const bricks = (t, y0) => { for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const c = t.get(x, y); if (!c) continue; const r = Math.floor((y - y0) / 3); if ((y - y0) % 3 === 0 || (x + r * 3) % 6 === 0) t.d[y * t.w + x] = mix(c, '#000000', 0.42); } };
  const crack = (t, pts, hot) => { for (let i = 0; i < pts.length - 1; i++) ln(t, pts[i][0], pts[i][1] + by, pts[i + 1][0], pts[i + 1][1] + by, hot ? EMB[4] : EMB[3]); };
  // far arm
  part(g, t => { limb(t, [[35, 12 + by, 4], [39, 22 + by, 3.3], [38, 30, 3]], dk(BRICK, 0.4)); ell(t, 38, 33, 4, 3.5, dk(BRICK, 0.4)); bricks(t, 12); });
  // legs
  part(g, t => { pol(t, [[26, 31], [33, 31], [34, gy + 1], [25, gy + 1]], dk(BRICK, 0.3)); pol(t, [[12, 31], [20, 31], [21, gy + 1], [11, gy + 1]], BRICK); bricks(t, 31); });
  // body
  part(g, t => { pol(t, [[8, 10 + by], [35, 7 + by], [39, 20 + by], [36, 33], [12, 34], [7, 22 + by]], BRICK); bricks(t, 10 + by);
    crack(t, [[31, 9], [29, 14], [32, 18], [30, 23]], heat); crack(t, [[11, 25], [14, 28], [12, 32]], heat); if (p.P2) { crack(t, [[34, 22], [31, 27], [33, 31]], 1); crack(t, [[10, 14], [12, 18]], 1); } }, { grit: 0.1, seed: 11 });
  // the furnace in its chest
  const fx0 = 15, fx1 = 29, fy0 = 13 + by, fy1 = 27 + by;
  part(g, t => { pol(t, [[fx0 - 1, fy0 - 1], [fx1 + 2, fy0 - 1], [fx1 + 2, fy1 + 2], [fx0 - 1, fy1 + 2]], IRON, { I0: 0.5 });
    for (let y = fy0 + 1; y <= fy1; y++) for (let x = fx0 + 1; x <= fx1; x++) { const k = (y - fy0) / (fy1 - fy0), fl = Math.sin(x * 1.7 + p.f * 1.9 + y * 0.4) * 0.18;
      t.set(x, y, pickT(EMB, 0.15 + k * 0.6 + fl + heat * 0.15, x, y)); }
    // the skull, mouth stretched open
    const sx = 22, sy = 19 + by; ell(t, sx, sy, 3.6, 3.3, BONE, { I: 0.05 }); pol(t, [[sx - 2.5, sy + 2], [sx + 3, sy + 2], [sx + 2, sy + 6], [sx - 1.5, sy + 6]], BONE);
    sock(t, sx - 2, sy, OL, 2); sock(t, sx - 2, sy + 1, OL, 2); sock(t, sx + 1, sy, OL, 2); sock(t, sx + 1, sy + 1, OL, 2); px(t, sx - 2, sy, EMB[4]); px(t, sx + 1, sy, EMB[4]);
    const mo = p.sp || p.hit ? 3 : 2; for (let y = 0; y < mo; y++) sock(t, sx - 1, sy + 3 + y, y === 0 ? MEAT[1] : OL, 3); px(t, sx - 1, sy + 2, BONE[5]); px(t, sx + 1, sy + 2, BONE[5]);
    // the grate in front of it
    if (!p.sp) for (let x = fx0 + 2; x <= fx1; x += 3) ln(t, x, fy0, x, fy1, IRON[x % 2 ? 3 : 2]); ln(t, fx0, fy0 + 5, fx1 + 1, fy0 + 5, IRON[2]); }, { ol: '#1a0c08' });
  if (p.sp) for (let k = 0; k < 4; k++) fire(g, fx0 - 1 - k * 2, fy1 - 2 - k * 3, 4 + (k + p.f) % 3, p.f + k, 1);
  // its head: a squat chimney sunk between the shoulders, a slot for eyes
  part(g, t => { pol(t, [[13, 2 + by], [26, 2 + by], [27, 10 + by], [12, 10 + by]], BRICK); bricks(t, 2 + by); pol(t, [[11, 0 + by], [28, 0 + by], [28, 2 + by], [11, 2 + by]], IRON, { I0: 0.55 });
    sock(t, 14, 5 + by, OL, 11); sock(t, 14, 6 + by, OL, 11); sock(t, 15, 5 + by, EMB[5], 2); sock(t, 15, 6 + by, EMB[3], 2); sock(t, 21, 5 + by, EMB[5], 2); sock(t, 21, 6 + by, EMB[3], 2); });
  // near arm: a great brick fist
  const A = p.wind ? [[9, 12 + by, 4.2], [3, 8, 3.4], [6, 4, 3]] : p.hit ? [[9, 13 + by, 4.2], [3, 24, 3.4], [2, 33, 3]] : [[9, 12 + by, 4.2], [5, 22 + by, 3.4], [5, 30, 3]];
  const fist = p.wind ? [7, 3] : p.hit ? [3, 37] : [5, 33.5];
  part(g, t => { limb(t, A, BRICK); ell(t, fist[0], fist[1], 4.6, 3.8, BRICK); bricks(t, 12); crack(t, [[fist[0] - 3, fist[1] - by], [fist[0], fist[1] + 1 - by], [fist[0] + 2, fist[1] - 1 - by]], heat); }, { grit: 0.08, seed: 13 });
  if (p.hit) for (let k = 0; k < 7; k++) px(g, k * 2 - 1 + (p.f & 1), gy - (k % 3) - 1, EMB[3 + (k & 1)]);
  sparks(g, 13, 26, 0 + by, 3, p.f, [EMB[3], EMB[4]], -1, 5);
  return up(g);
};

// ---------- 4. The Glacier Colossus: a giant of dirty ice, hunched and long-armed. The ones it caught are frozen inside it,
// one still pressing a hand to the inside of its chest. A skull looks out of the block of its head ----------
const glacier = a => { const p = P(a), W = 44, H = 42, g = new PG(W, H), gy = H - 1, by = p.s > 1 ? 1 : 0;
  const facets = t => { for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const c = t.get(x, y); if (!c) continue; const v = (x * 2 + y * 3) % 17, w = (x * 3 - y * 2 + 40) % 19; if (v === 0) t.d[y * t.w + x] = mix(c, '#ffffff', 0.3); else if (w === 0) t.d[y * t.w + x] = mix(c, '#000814', 0.35); } };
  const SH = [[12, 6, 10, 0], [20, 4, 22, 0], [29, 6, 33, 1], [35, 10, 39, 6]];
  part(g, t => { limb(t, [[33, 10 + by, 4], [38, 22 + by, 3.5], [37, 35, 3]], dk(ICE, 0.42)); for (let k = 0; k < 3; k++) ln(t, 36 + k, 37, 35 + k * 2, gy, dk(ICE, 0.3)[4]); });
  part(g, t => { pol(t, [[24, 30], [32, 30], [33, gy + 1], [23, gy + 1]], dk(ICE, 0.32)); pol(t, [[13, 31], [21, 31], [22, gy + 1], [12, gy + 1]], ICE); facets(t); });
  // the body, with its shoulder shards
  part(g, t => { pol(t, [[6, 12 + by], [12, 5 + by], [24, 3 + by], [34, 6 + by], [39, 14 + by], [36, 28], [30, 34], [14, 34], [9, 26]], ICE); facets(t);
    for (const [x0, y0, x1, y1] of SH) pol(t, [[x0 - 2, y0 + by + 1], [x1, y1 + by], [x0 + 2, y0 + by + 1]], ICE, { I0: 0.7 });
    // the frozen dead: a body curled on its side, a face, and a hand pressed flat
    tint(t, inE(19, 15 + by, 2.4, 2.4), '#0a1220', 0.6); tint(t, inE(22, 20 + by, 2.8, 4.4), '#0a1220', 0.55); tint(t, inE(18.5, 25 + by, 3.8, 1.7), '#0a1220', 0.5);
    tint(t, inE(30, 24, 2.3, 3), '#0a1220', 0.55); px(t, 29, 23, p.P2 ? COLD : ICE[2]); px(t, 31, 23, p.P2 ? COLD : ICE[2]); sock(t, 29, 26, '#060a12', 3);
    tint(t, inE(31.5, 13.5 + by, 1.6, 1.6), '#0a1220', 0.55); for (const [dx, dy] of [[-2, -3], [0, -4], [2, -3], [3, -1]]) ln(t, 31, 13 + by, 31 + dx, 13 + by + dy, mix(ICE[2], '#0a1220', 0.5));
    if (p.P2) for (const pts of [[[10, 18], [14, 22], [12, 27]], [[33, 15], [30, 19]]]) for (let i = 0; i < pts.length - 1; i++) ln(t, pts[i][0], pts[i][1] + by, pts[i + 1][0], pts[i + 1][1] + by, COLD); }, { grit: 0.06, seed: 15 });
  // near arm, dragging its knuckles
  const A = p.wind ? [[9, 12 + by, 4], [5, 4, 3.4], [11, 1, 3]] : p.hit ? [[9, 13 + by, 4], [2, 23, 3.4], [1, 34, 3]] : [[9, 13 + by, 4], [4, 24 + by, 3.4], [3, 35, 3]];
  const hd = p.wind ? [12, 1] : p.hit ? [1, 37] : [3, 37];
  part(g, t => { limb(t, A, ICE); ell(t, hd[0], hd[1], 3.6, 3, ICE); facets(t); for (let k = 0; k < 3; k++) ln(t, hd[0] - 2 + k * 2, hd[1] + 2, hd[0] - 3 + k * 2, hd[1] + 4, ICE[5]); });
  // the head: a block of ice sunk low and forward, with a skull inside it
  const hx = 10 + (p.sp ? 1 : 0), hy = 11 + by + (p.sp ? -2 : 0), jaw = p.sp || p.hit ? 2 : 0;
  part(g, t => { pol(t, [[hx - 6, hy - 5], [hx + 5, hy - 7], [hx + 8, hy + 1], [hx + 5, hy + 7 + jaw], [hx - 4, hy + 7 + jaw], [hx - 7, hy + 1]], ICE, { I0: 0.62 });
    tint(t, inE(hx - 0.5, hy + 0.5, 4.2, 4), '#e0d8c4', 0.55); sock(t, hx - 3, hy - 1, '#04060c', 2); sock(t, hx - 3, hy, '#04060c', 2); sock(t, hx + 1, hy - 1, '#04060c', 2); sock(t, hx + 1, hy, '#04060c', 2);
    px(t, hx - 3, hy - 1, COLD); px(t, hx + 1, hy - 1, COLD); sock(t, hx - 2, hy + 3 + jaw, '#04060c', 4); for (let x = hx - 2; x <= hx + 1; x += 1) px(t, x, hy + 2 + jaw, x % 2 ? BONE[5] : BONE[3]); if (jaw) sock(t, hx - 2, hy + 3, MEAT[0], 4);
    for (const [x, l] of [[hx - 3, 2], [hx - 1, 3], [hx + 2, 2]]) ln(t, x, hy + 6 + jaw, x, hy + 6 + jaw + l, ICE[5]); });
  if (p.hit) for (let k = 0; k < 5; k++) pol(g, [[k * 3, gy + 1], [k * 3 + 1, gy - 3 - (k % 2) * 2], [k * 3 + 2, gy + 1]], ICE, { I0: 0.7 });
  if (p.sp) for (let k = 0; k < 6; k++) px(g, 4 + ((k * 7 + p.f * 3) % 34), 2 + ((k * 5 + p.f) % 8), ICE[5]);
  return up(g);
};

// ---------- 5. The Cinder Widow: a burnt bride's body grafted onto a spider of charcoal. She still wears her black veil;
// under it a porcelain face, cracked, with embers for eyes and a grin that goes too far ----------
const widow = a => { const p = P(a), W = 56, H = 32, g = new PG(W, H), gy = H - 1, rear = p.wind ? 2 : 0, lunge = p.hit ? -2 : 0, by = p.s > 1 ? 1 : 0;
  const legs = (t, far) => { const R = far ? dk(CHAR, 0.25) : CHAR, base = far ? [[30, 19, 20, 10, 12], [33, 19, 27, 8, 21], [38, 18, 44, 8, 47], [41, 18, 52, 11, 55]] : [[31, 21, 22, 12, 16], [34, 21, 30, 9, 25], [38, 21, 41, 9, 42], [41, 21, 49, 10, 51]];
    base.forEach(([hx, hy, kx, ky, fx], i) => { const st = Math.round(p.sw * (i % 2 ? 1 : -1)); limb(t, [[hx + lunge, hy - rear + by, 0.9], [kx + lunge, ky - rear, 0.6], [fx + st + lunge, gy - 0.4, 0.4]], R); px(t, kx + lunge, ky - rear - 1, CHAR[5]); }); };
  part(g, t => legs(t, 1));
  // the abdomen, cracked through with fire
  part(g, t => { ell(t, 45, 16 - rear * 0.5 + by, 10.5, 8, CHAR); ell(t, 34 + lunge, 19 - rear + by, 5.5, 4, CHAR);
    for (const pts of [[[40, 10], [43, 14], [41, 18], [45, 22]], [[48, 10], [46, 15], [50, 19]], [[52, 14], [54, 17]]]) for (let i = 0; i < pts.length - 1; i++) ln(t, pts[i][0], pts[i][1] + by, pts[i + 1][0], pts[i + 1][1] + by, p.P2 || p.sp ? EMB[4] : EMB[3]);
    pol(t, [[44, 15 + by], [47, 15 + by], [46, 17 + by], [47, 19 + by], [44, 19 + by], [45, 17 + by]], EMB, { I0: 0.7 }); }, { grit: 0.14, seed: 17 });
  part(g, t => legs(t, 0));
  // the woman: a burnt bride's torso rising out of the spider, her black veil streaming back over its body
  const sx = 22 + lunge, sy = 8 - rear + by;
  part(g, t => { pol(t, [[sx - 4, sy - 8], [sx + 3, sy - 8], [sx + 16, sy + 4], [sx + 13, sy + 6], [sx + 9, sy + 5], [sx + 6, sy + 8], [sx - 1, sy + 1]], CLOTH, { I0: 0.55 }); }, { grit: 0.08 });
  const armP = p.wind ? [[sx - 1, sy + 3, 1], [sx - 4, sy - 2, 0.8], [sx - 7, sy - 6, 0.6]] : p.hit ? [[sx - 1, sy + 3, 1], [sx - 9, sy + 5, 0.8], [sx - 17, sy + 6, 0.6]] : [[sx - 1, sy + 3, 1], [sx - 6, sy + 8, 0.8], [sx - 10, sy + 12 + (p.f & 1), 0.6]];
  const claw = (t, q, c) => { const [x, y] = q; ln(t, x, y, x - 2, y - 1, c); ln(t, x, y, x - 2, y + 1, c); ln(t, x, y, x - 1, y + 2, c); };
  part(g, t => { limb(t, armP.map(([x, y, r]) => [x + 3, y - 1, r]), dk(ASH, 0.55)); claw(t, [armP[2][0] + 3, armP[2][1] - 1], ASH[2]); });
  // her body in the rags of a black gown
  part(g, t => { pol(t, [[sx - 3, sy + 1], [sx + 3, sy + 1], [sx + 9, sy + 12], [sx + 3, sy + 13]], CLOTH, { I0: 0.6 }); ln(t, sx - 1, sy + 2, sx + 4, sy + 11, CLOTH[4]); ln(t, sx - 2, sy + 1, sx + 2, sy + 1, ASH[4]); }, { grit: 0.08 });
  // the face: white porcelain, cracked, under the hood of the veil
  part(g, t => { ell(t, sx, sy - 3.5, 4.4, 4.8, CLOTH); ell(t, sx - 1, sy - 3, 3.2, 3.7, ASH, { I: 0.2 }); });
  const fx = sx - 1, fy = sy - 3, eyeC = EMB[5];
  sock(g, fx - 2, fy - 1, OL, 2); sock(g, fx - 2, fy, OL, 2); sock(g, fx + 1, fy - 1, OL, 2); sock(g, fx + 1, fy, OL, 2); px(g, fx - 2, fy - 1, eyeC); px(g, fx + 1, fy - 1, eyeC); px(g, fx - 1, fy, EMB[2]); px(g, fx + 2, fy, EMB[2]);
  // the grin, right across the face, wider when she strikes
  const gw = p.hit || p.sp || p.P2 ? 1 : 0; ln(g, fx - 3, fy + 2, fx + 3, fy + 2, OL); px(g, fx - 3, fy + 1, OL); px(g, fx + 3, fy + 1, OL);
  for (let x = fx - 2; x <= fx + 2; x += 2) px(g, x, fy + 2, ASH[5]); if (gw) { ln(g, fx - 2, fy + 3, fx + 2, fy + 3, MEAT[1]); for (let x = fx - 1; x <= fx + 2; x += 2) px(g, x, fy + 3, ASH[4]); }
  ln(g, fx + 2, fy - 4, fx + 1, fy - 1, ASH[1]); ln(g, fx - 3, fy + 1, fx - 2, fy + 4, ASH[1]);
  part(g, t => { limb(t, armP, ASH, { I: -0.25 }); claw(t, armP[2], ASH[4]); });
  sparks(g, 38, 54, 7 + by, 4, p.f, [EMB[3], EMB[4], EMB[2]], -1, 9);
  return up(g);
};

// ---------- 6. The Shiver Matriarch: a starved white spider dragging an egg sac bigger than she is. Her young curl inside it, frozen.
// Her face is almost human, with eight pale eyes and fangs like icicles ----------
const matriarch = a => { const p = P(a), W = 58, H = 30, g = new PG(W, H), gy = H - 1, rear = p.wind ? 3 : 0, lunge = p.hit ? -3 : 0, by = p.s > 1 ? 1 : 0;
  const SKIN = ['#1a1e2a', '#343c50', '#58647a', '#8692a6', '#b4bec8', '#dee4ea'], eyeC = p.P2 || p.sp ? '#e8ffff' : COLD;
  const legs = (t, far) => { const R = far ? dk(SKIN, 0.45) : SKIN, base = far ? [[24, 15, 16, 2, 9], [27, 15, 22, 1, 18], [33, 14, 39, 2, 44], [35, 14, 48, 5, 55]] : [[25, 17, 19, 4, 12], [28, 17, 25, 1, 22], [32, 17, 34, 1, 38], [35, 17, 44, 3, 50]];
    base.forEach(([hx, hy, kx, ky, fx], i) => { const st = Math.round(p.sw * (i % 2 ? 1 : -1)), r2 = i === 0 ? rear * 2 : 0, ls = i === 0 && p.hit ? -5 : 0;
      limb(t, [[hx + lunge, hy - rear + by, 0.9], [kx + lunge + ls, ky - r2, 0.6], [fx + st + lunge + ls * 2, gy - 0.4 - r2 * 2, 0.4]], R); px(t, kx + lunge + ls, ky - r2 - 1, ICE[5]); px(t, kx + lunge + ls + 1, ky - r2 - 2, ICE[4]); }); };
  part(g, t => legs(t, 1));
  // the egg sac, with her young frozen in it
  part(g, t => { ell(t, 44, 14 + by * 0.5, 13 + (p.sp ? 1 : 0), 10, ICE, { I: 0.12 });
    for (const [ex, ey, s] of [[39, 10, 0], [47, 9, 1], [51, 15, 0], [42, 17, 1], [36, 14, 0]]) { tint(t, inE(ex + 0.5, ey + 0.5, 1.9, 1.7), '#0a1422', 0.6); px(t, ex + (s ? 1 : -1), ey + 2, mix(ICE[2], '#0a1422', 0.5)); px(t, ex + (s ? 2 : -2), ey + 1, mix(ICE[2], '#0a1422', 0.35)); if (p.P2 || p.sp) px(t, ex, ey, COLD); }
    for (let k = 0; k < 8; k++) px(t, 33 + ((k * 13) % 22), 6 + ((k * 7) % 15), ICE[5]); }, { grit: 0.05, seed: 19 });
  // the starved body, ribs showing
  part(g, t => { ell(t, 28 + lunge, 16 - rear + by, 7, 5, SKIN); for (let k = 0; k < 4; k++) ln(t, 25 + lunge + k * 2, 13 - rear + by, 26 + lunge + k * 2, 19 - rear + by, SKIN[1]); }, { grit: 0.08 });
  part(g, t => legs(t, 0));
  // the face, out in front of everything: almost human, eight pale eyes, fangs like icicles
  const fx = Math.round(17 + lunge), fy = Math.round(15 - rear * 1.5 + by), fang = p.hit || p.sp ? 1 : 0;
  part(g, t => { ell(t, fx + 3, fy + 1, 4, 3.5, SKIN, { I: -0.1 }); ell(t, fx, fy, 4.6, 5, SKIN, { I: 0.1 }); });
  for (const [ex, ey, w] of [[-3, -2, 2], [1, -2, 2], [-4, 0, 1], [-2, 0, 1], [1, 0, 1], [3, 0, 1], [-2, -4, 1], [1, -4, 1]]) { sock(g, fx + ex - (w > 1 ? 0 : 0), fy + ey, OL, w + 1); sock(g, fx + ex, fy + ey, eyeC, w); }
  for (const s of [-1, 1]) { const x0 = fx + (s < 0 ? -2 : 1); ln(g, x0, fy + 3, x0 + s * fang, fy + 7, ICE[5]); px(g, x0 + s * fang, fy + 8, ICE[4]); ln(g, x0 + (s < 0 ? 1 : -1), fy + 3, x0 + (s < 0 ? 1 : -1), fy + 5, ICE[3]); }
  ln(g, fx - 1, fy + 3, fx, fy + 3, OL);
  // her young, scuttling about her feet
  for (let k = 0; k < (p.sp ? 5 : 3); k++) { const x = 4 + ((k * 11 + p.f * 3) % 48), y = gy - (k % 2); px(g, x, y, ICE[2]); px(g, x + 1, y, ICE[2]); px(g, x - 1, y + 1, ICE[1]); px(g, x + 2, y + 1, ICE[1]); px(g, x, y - 1, COLD); }
  return up(g);
};

// ---------- 7. Ashwing, the Burnt Bride: a bride who burned at the altar and rose on wings of soot. Her veil is still on;
// under it is a blackened skull, and her bouquet has gone to cinders in her claws ----------
const bride = a => { const p = P(a), W = 48, H = 40, g = new PG(W, H), cx = 24, bob = [0, 1, 2, 1][(p.f + (a.pose || 0)) % 4] - 1;
  const flap = p.wind ? -3 : p.hit ? 3 : [-2, 0, 2, 0][p.f], C = CHAR, eyeC = p.P2 || p.sp ? EMB[5] : EMB[4];
  const wing = (t, s, R) => { const sx = cx + s * 3, sy = 13 + bob, tx = cx + s * 23, ty = 1 + flap, pts = [[sx, sy], [tx, ty]], N = 6;
    const lo = k => { const u = k / N; return [tx + (sx - tx) * u, ty + 4 + (sy + 12 - ty - 4) * u + (k % 2 ? 5 : 0)]; };
    for (let k = 0; k <= N; k++) pts.push(lo(k)); pts.push([sx, sy + 9]); pol(t, pts, R, { I0: 0.42 });
    for (let k = 1; k < N; k += 2) { const [bx, byy] = lo(k); ln(t, Math.round(bx), Math.round(byy) - 1, Math.round(sx + (bx - sx) * 0.25), Math.round(sy + (byy - sy) * 0.25), R[0]); px(t, Math.round(bx), Math.round(byy) - 1, EMB[3]); px(t, Math.round(bx), Math.round(byy) - 2, EMB[2]); }
    for (let k = 0; k < 3; k++) { const x = Math.round(sx + (tx - sx) * (0.4 + k * 0.18)), y = Math.round(sy + (ty - sy) * (0.4 + k * 0.18)) + 5; if (t.get(x, y)) t.d[y * t.w + x] = null; } };
  part(g, t => wing(t, 1, dk(C, 0.1)), { grit: 0.1 }); part(g, t => wing(t, -1, C), { grit: 0.1, seed: 5 });
  // the veil, hanging behind her to the waist
  part(g, t => { pol(t, [[cx - 4, 3 + bob], [cx + 4, 3 + bob], [cx + 8, 24 + bob], [cx + 5, 22 + bob], [cx + 2, 25 + bob], [cx - 2, 22 + bob], [cx - 6, 24 + bob]], ASH, { I0: 0.62 }); }, { grit: 0.06 });
  // the gown: once white, burnt black from the hem up, still smouldering
  part(g, t => { const hem = []; for (let k = 0; k <= 8; k++) hem.push([cx + 7 - k * 1.75, 37 + bob + (k % 2 ? -2 : 0) + ((k + p.f) % 3 === 0 ? 1 : 0)]);
    pol(t, [[cx - 2, 14 + bob], [cx + 2, 14 + bob], [cx + 7, 37 + bob], ...hem.slice(1, -1), [cx - 7, 37 + bob]], ASH, { I0: 0.55, grad: (x, y) => -Math.max(0, (y - 23 - bob) * 0.06) });
    for (const [x, y] of hem) px(t, Math.round(x), Math.round(y) - 1, (Math.round(x) + p.f) % 3 ? EMB[2] : EMB[3]); ln(t, cx - 1, 17 + bob, cx - 3, 31 + bob, ASH[2]); ln(t, cx + 2, 17 + bob, cx + 4, 31 + bob, ASH[2]); }, { grit: 0.12, seed: 21 });
  // the head: a blackened skull, the veil falling round it
  const hy = 8 + bob;
  part(g, t => { ell(t, cx, hy, 4.6, 5, ASH, { I: 0.15 }); ell(t, cx - 1, hy + 0.5, 3.3, 3.8, C, { I: 0.25 }); });
  sock(g, cx - 3, hy - 1, OL, 2); sock(g, cx - 3, hy, OL, 2); sock(g, cx, hy - 1, OL, 2); sock(g, cx, hy, OL, 2); px(g, cx - 3, hy - 1, eyeC); px(g, cx, hy - 1, eyeC); px(g, cx - 2, hy, EMB[2]); px(g, cx + 1, hy, EMB[2]);
  px(g, cx - 1, hy + 1, OL); for (let x = cx - 3; x <= cx + 1; x++) px(g, x, hy + 3, x % 2 ? BONE[4] : OL); if (p.hit || p.sp) for (let x = cx - 3; x <= cx + 1; x++) px(g, x, hy + 4, x % 2 ? OL : BONE[3]);
  // a crown of dead roses
  for (const [dx, c] of [[-4, '#5a1414'], [-2, EMB[2]], [0, '#6a1818'], [2, EMB[1]], [4, '#3a0c0c']]) { px(g, cx + dx, hy - 5, c); px(g, cx + dx + 1, hy - 5, mix(c, '#000000', 0.3)); px(g, cx + dx, hy - 6, mix(c, '#ffffff', 0.1)); }
  // arms, too long, and the burnt bouquet
  const hand = p.wind ? [cx - 10, 3 + bob] : p.hit ? [cx - 15, 19 + bob] : [cx - 8, 21 + bob + (p.f & 1)];
  part(g, t => { limb(t, [[cx - 2, 15 + bob, 0.9], [(cx - 2 + hand[0]) / 2 - 1, (15 + bob + hand[1]) / 2 + 1, 0.7], [hand[0], hand[1], 0.5]], C, { I: 0.15 }); ln(t, hand[0], hand[1], hand[0] - 2, hand[1] + 1, C[5]); ln(t, hand[0], hand[1], hand[0] - 2, hand[1] - 1, C[5]); ln(t, hand[0], hand[1], hand[0] - 1, hand[1] + 2, C[5]); });
  if (!p.wind) { for (let k = 0; k < 4; k++) ln(g, hand[0] + 1, hand[1], hand[0] + 1 + k - 2, hand[1] - 3, '#2a1c10'); for (const [dx, c] of [[-1, '#4a1010'], [0, EMB[2]], [1, '#2a0c0c'], [2, EMB[1]]]) px(g, hand[0] + 1 + dx, hand[1] - 4, c); }
  sparks(g, cx - 10, cx + 10, 38 + bob, p.sp ? 6 : 3, p.f, [EMB[3], EMB[4], EMB[2]], -1, 11);
  return up(g);
};

// ---------- 8. The Frostbitten Carrion: a crow the size of a barn that froze to death and kept flying. Its chest is open to the ribs,
// its wings are rags of frozen feathers, and its skull of a head still has one eye ----------
const carrion = a => { const p = P(a), W = 50, H = 40, g = new PG(W, H), cx = 28, bob = [0, 1, 2, 1][(p.f + (a.pose || 0)) % 4] - 1;
  const flap = p.wind ? -4 : p.hit ? 3 : [-2, 0, 2, 0][p.f], FE = ['#10141e', '#1e2838', '#2e3e56', '#445874', '#5e7694', '#8098b4'];
  // a wing: bone arm along the top, long ragged primaries hanging off it, holes, icicles
  const wing = (t, s, R) => { const sx = cx + s * 2, sy = 14 + bob, ex = cx + s * 10, ey = 4 + flap * 0.5 + bob, tx = cx + s * 21, ty = 2 + flap * 0.75;
    const fe = []; for (let k = 0; k < 7; k++) { const u = k / 6, bx = ex + (tx - ex) * u, byy = ey + (ty - ey) * u, len = 7 + k * 0.8 - (k === 3 ? 3 : 0), ang = Math.PI / 2 + s * (0.15 + u * 0.45); fe.push([bx, byy, bx + Math.cos(ang) * len, byy + Math.sin(ang) * len]); }
    pol(t, [[sx, sy], [ex, ey], [ex, ey + 8], [sx, sy + 8]], R, { I0: 0.48 });
    for (const [x0, y0, x1, y1] of fe) { pol(t, [[x0 - 1.2, y0], [x0 + 1.6, y0], [x1, y1]], R, { I0: 0.52 }); ln(t, Math.round(x0), Math.round(y0) + 1, Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2), R[1]); }
    limb(t, [[sx, sy, 0.9], [ex, ey, 0.7], [tx, ty, 0.4]], BONE, { I: -0.1 });
    for (const [x0, y0, x1, y1] of fe) if (hsh(Math.round(x1), 3, s + 2) < 0.6) ln(t, Math.round(x1), Math.round(y1) + 1, Math.round(x1), Math.round(y1) + 2, ICE[5]); };
  part(g, t => wing(t, 1, dk(FE, 0.25)), { grit: 0.1 });
  // dangling legs and talons
  part(g, t => { for (const s of [0, 4]) { limb(t, [[cx - 1 + s, 22 + bob, 0.7], [cx - 2 + s, 31 + bob, 0.5]], BONE, { I: -0.2 }); for (const d of [-2, 0, 2]) ln(t, cx - 2 + s, 31 + bob, cx - 2 + s + d, 34 + bob, BONE[4]); } });
  // the body, opened: ribs over a dark hollow
  part(g, t => { ell(t, cx + 1, 17 + bob, 6, 8, FE); for (let y = 0; y < H; y++) for (let x = cx - 4; x <= cx + 3; x++) if (inE(cx, 18 + bob, 3.4, 5.6)(x, y)) t.set(x, y, '#05070c');
    for (let k = 0; k < 5; k++) { const y = 14 + bob + k * 2; ln(t, cx - 3, y + 1, cx + 3, y, BONE[4 - (k % 2)]); } ln(t, cx + 3, 13 + bob, cx + 3, 23 + bob, BONE[2]);
    if (p.P2 || p.sp) { px(t, cx - 1, 18 + bob, COLD); px(t, cx, 19 + bob, COLD); } }, { grit: 0.1, seed: 23 });
  part(g, t => wing(t, -1, FE), { grit: 0.1, seed: 25 });
  // the neck bones and the skull, out in front, with its long cracked beak
  const hx = cx - 10 + (p.hit ? -3 : 0), hy = 17 + bob + (p.wind ? -2 : p.hit ? 2 : 0), gape = p.hit || p.sp ? 2 : 0;
  part(g, t => { limb(t, [[cx - 2, 12 + bob, 1.2], [hx + 3, hy + 1, 1]], BONE, { I: -0.1 }); ell(t, hx, hy, 4.4, 3.8, BONE);
    pol(t, [[hx - 3, hy - 1.5], [hx - 17, hy + 2.5], [hx - 3, hy + 1.5]], BONE, { I0: 0.6 }); pol(t, [[hx - 3, hy + 1.5 + gape], [hx - 13, hy + 3.5 + gape * 1.5], [hx - 2, hy + 3]], BONE, { I0: 0.35 }); }, { grit: 0.06 });
  sock(g, hx - 2, hy - 1, OL, 3); sock(g, hx - 2, hy, OL, 3); sock(g, hx - 1, hy + 1, OL, 2); px(g, hx - 1, hy - 1, p.P2 || p.sp ? '#e8ffff' : COLD); px(g, hx + 2, hy + 1, BONE[1]); px(g, hx + 3, hy, BONE[1]);
  ln(g, hx - 8, hy, hx - 10, hy + 1, BONE[1]); ln(g, hx - 5, hy + 3, hx - 5, hy + 5 + gape, ICE[5]); px(g, hx - 9, hy + 3 + gape, ICE[5]);
  if (p.sp) for (let k = 0; k < 8; k++) px(g, 3 + ((k * 11 + p.f * 4) % 44), 28 + ((k * 3 + p.f) % 10), ICE[4 + (k & 1)]);
  return up(g);
};

// ---------- 9. The Hollow Harvest: a scarecrow, far too tall and far too thin. A sack pulled over a head that is not straw,
// a hangman's noose for a collar, the mouth sewn shut (until it tears), and a scythe ----------
const harvest = a => { const p = P(a), W = 34, H = 44, g = new PG(W, H), gy = H - 1, cx = 20, by = p.s > 1 ? 1 : 0, sway = p.sw;
  const COAT = ['#0e0a08', '#1c140e', '#2c2016', '#3e2e1e', '#544028', '#6a5434'], eyeC = p.P2 || p.sp ? '#ff6a2a' : RED, torn = p.hit || p.sp || p.P2;
  const strawTuft = (t, x, y, dir) => { for (let k = 0; k < 3; k++) ln(t, x, y, x + dir * (1 + k), y + 1 + k - 1, STRAW[2 + (k % 2)]); };
  // the scythe, held behind on the far side when raised
  const sc = p.wind ? { h0: [cx + 6, 22], h1: [cx + 2, 0], blade: 1 } : p.hit ? { h0: [cx + 4, 20], h1: [cx - 12, 36], blade: 2 } : { h0: [cx - 3, gy], h1: [cx - 8, 6], blade: 0 };
  const scythe = t => { limb(t, [[sc.h0[0], sc.h0[1], 0.6], [sc.h1[0], sc.h1[1], 0.6]], RUST); const [x, y] = sc.h1, d = sc.blade === 2 ? 1 : -1;
    const pts = sc.blade === 2 ? [[x, y], [x - 4, y + 3], [x - 9, y + 2], [x - 12, y - 1], [x - 8, y + 0.5], [x - 3, y + 0.5]] : [[x, y], [x - 3, y - 2], [x - 8, y - 2], [x - 12, y + 1], [x - 8, y - 0.5], [x - 3, y + 0.5]];
    pol(t, pts, IRON, { I0: 0.55 }); };
  if (p.wind) part(g, scythe);
  // legs, thin as poles, straw poking from the cuffs
  part(g, t => { limb(t, [[cx + 2, 30, 1.2], [cx + 4 - sway * 0.5, 37, 1], [cx + 3 - sway, gy - 0.5, 0.8]], dk(COAT, 0.3)); limb(t, [[cx - 2, 30, 1.2], [cx - 3 + sway * 0.5, 37, 1], [cx - 4 + sway, gy - 0.5, 0.8]], COAT); strawTuft(t, cx - 4 + sway, gy, -1); strawTuft(t, cx + 3 - sway, gy, 1); });
  // the far arm, reaching
  const farH = p.sp ? [cx + 12, 8] : [cx + 9, 24 + by];
  part(g, t => { limb(t, [[cx + 4, 14 + by, 1.1], [cx + 8, 19 + by, 0.9], [farH[0], farH[1], 0.7]], dk(COAT, 0.4)); strawTuft(t, farH[0], farH[1], 1); });
  // the coat, ragged, straw bursting through the rents
  part(g, t => { pol(t, [[cx - 5, 13 + by], [cx + 5, 13 + by], [cx + 7, 31], [cx + 4, 29], [cx + 2, 33], [cx - 1, 30], [cx - 4, 33], [cx - 7, 30]], COAT, { I0: 0.45 });
    for (const [x, y] of [[cx - 3, 21], [cx + 3, 25]]) { px(t, x, y + by, STRAW[3]); px(t, x + 1, y + by + 1, STRAW[2]); px(t, x - 1, y + by + 1, STRAW[1]); }
    ln(t, cx, 14 + by, cx, 28 + by, COAT[1]); pol(t, [[cx + 1, 18 + by], [cx + 4, 18 + by], [cx + 4, 21 + by], [cx + 1, 21 + by]], SACK, { I0: 0.35 }); }, { grit: 0.12, seed: 27 });
  // the head: a stained sack over something lumpy, tied off with a noose
  const hx = cx - 1, hy = 7 + by + (p.hit ? 1 : 0);
  part(g, t => { ell(t, hx, hy, 5, 5.6, SACK); ell(t, hx + 3, hy - 3, 1.6, 1.4, SACK); ell(t, hx - 2, hy + 3, 2, 1.5, SACK, { I: -0.05 });
    for (let y = hy - 5; y <= hy + 5; y++) for (let x = hx - 5; x <= hx + 5; x++) if (t.get(x, y) && (x + y * 2) % 4 === 0) t.set(x, y, mix(t.get(x, y), '#000000', 0.18));
    tint(t, inE(hx - 1, hy + 4, 3, 1.6), '#2a0a08', 0.5); }, { grit: 0.08, seed: 29 });
  // eye holes: torn, black, a pinprick of light deep in each
  sock(g, hx - 3, hy - 1, OL, 2); sock(g, hx - 3, hy, OL, 2); px(g, hx - 3, hy, eyeC); sock(g, hx + 1, hy - 1, OL, 2); sock(g, hx + 1, hy, OL, 1); px(g, hx + 1, hy - 1, eyeC);
  // the mouth: sewn shut, or torn open on teeth
  if (torn) { for (let x = hx - 3; x <= hx + 2; x++) { px(g, x, hy + 3, OL); px(g, x, hy + 2 + ((x + 1) % 2), OL); } for (let x = hx - 3; x <= hx + 2; x += 2) { px(g, x, hy + 2, BONE[4]); px(g, x + 1, hy + 4, BONE[3]); } px(g, hx - 4, hy + 3, OL); px(g, hx + 3, hy + 3, OL); }
  else { ln(g, hx - 3, hy + 3, hx + 2, hy + 3, OL); for (let x = hx - 3; x <= hx + 2; x += 2) { px(g, x, hy + 2, SACK[0]); px(g, x, hy + 4, SACK[0]); } }
  // the noose
  part(g, t => { ln(t, hx - 4, hy + 6, hx + 4, hy + 6, STRAW[1]); ln(t, hx - 4, hy + 7, hx + 4, hy + 7, STRAW[0]); ell(t, hx + 5, hy + 7, 1.5, 1.5, STRAW); limb(t, [[hx + 5, hy + 8, 0.6], [hx + 6, hy + 14, 0.5]], STRAW); });
  // a crow on its shoulder
  part(g, t => { ell(t, cx + 6, 11 + by, 2, 1.5, CLOTH); ell(t, cx + 5, 9 + by, 1.2, 1.2, CLOTH); px(t, cx + 3, 9 + by, BONE[2]); px(t, cx + 4, 9 + by, CLOTH[1]); px(t, cx + 7, 13 + by, CLOTH[3]); });
  px(g, cx + 5, 9 + by, p.P2 ? RED : '#c8c0a0');
  // near arm with the scythe
  const nh = p.wind ? [cx + 4, 6] : p.hit ? [cx - 10, 24] : [cx - 6, 21 + by];
  part(g, t => { limb(t, [[cx - 4, 14 + by, 1.1], [(cx - 4 + nh[0]) / 2 - 2, (14 + by + nh[1]) / 2 + 2, 0.9], [nh[0], nh[1], 0.7]], COAT); strawTuft(t, nh[0], nh[1], -1); });
  if (!p.wind) part(g, scythe);
  if (p.sp) for (let k = 0; k < 4; k++) { const x = 2 + ((k * 9 + p.f * 3) % 28), y = 2 + ((k * 7 + p.f * 2) % 12); ln(g, x - 1, y, x + 1, y, OL); px(g, x, y + 1, OL); px(g, x - 2, y - 1, OL); px(g, x + 2, y - 1, OL); }
  return up(g);
};

// ---------- 10. The Thornbound Knight: a knight who died in the briars and was never let go. Thorns have grown through his armour,
// through his helm and through him; one green eye still burns behind the broken visor ----------
const thornKnight = a => { const p = P(a), W = 36, H = 42, g = new PG(W, H), gy = H - 1, cx = 20, by = p.s > 1 ? 1 : 0, eyeC = p.P2 || p.sp ? '#e0ff80' : '#9ee050';
  const thorns = (t, pts, n, s) => { for (let i = 0; i < pts.length - 1; i++) ln(t, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], VINE[3]);
    for (let k = 0; k < n; k++) { const i = Math.floor(hsh(k, s, 3) * (pts.length - 1)), u = hsh(k, s, 5), x = Math.round(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u), y = Math.round(pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u), d = k % 2 ? 1 : -1; px(t, x + d, y - 1, '#a89870'); px(t, x, y, VINE[4]); } };
  // the cape, rotted to strips
  part(g, t => { const hem = []; for (let k = 0; k <= 5; k++) hem.push([cx + 10 - k * 2.4, gy - 2 - (k % 2) * 3 + (k === p.f ? 1 : 0)]); pol(t, [[cx - 2, 10 + by], [cx + 6, 10 + by], [cx + 11, 30], ...hem], dk(ROYAL, -0.1), { I0: 0.4 }); }, { grit: 0.1 });
  // the sword: dragged, raised, or swung
  const sw = p.wind ? { h: [cx + 1, 9], t: [cx + 9, 0] } : p.hit ? { h: [cx - 6, 20], t: [cx - 20, 24] } : { h: [cx - 6, 26 + by], t: [cx - 17, gy] };
  const sword = t => { const dx = sw.t[0] - sw.h[0], dy = sw.t[1] - sw.h[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    limb(t, [[sw.h[0] + ux * 2, sw.h[1] + uy * 2, 1.2], [sw.t[0], sw.t[1], 0.5]], RUST, { I: 0.05 }); ln(t, Math.round(sw.h[0] - uy * 2), Math.round(sw.h[1] + ux * 2), Math.round(sw.h[0] + uy * 2), Math.round(sw.h[1] - ux * 2), IRON[4]);
    for (let k = 3; k < L; k += 4) px(t, Math.round(sw.h[0] + ux * k), Math.round(sw.h[1] + uy * k), RUST[1]); };
  if (p.wind) part(g, sword);
  // legs
  part(g, t => { pol(t, [[cx + 1, 28], [cx + 5, 28], [cx + 6, gy + 1], [cx + 1, gy + 1]], dk(RUST, 0.3)); pol(t, [[cx - 5, 28], [cx, 28], [cx - 1, gy + 1], [cx - 7, gy + 1]], RUST); thorns(t, [[cx - 5, 31], [cx - 2, 34], [cx - 5, 37], [cx - 2, 40]], 4, 1); }, { grit: 0.12, seed: 31 });
  // body: a breastplate split open with briars coming out of the wound
  part(g, t => { pol(t, [[cx - 7, 11 + by], [cx + 6, 11 + by], [cx + 7, 22 + by], [cx + 4, 29], [cx - 5, 29], [cx - 8, 22 + by]], RUST, { I0: 0.5 });
    for (let y = 15 + by; y <= 24 + by; y++) { const w = Math.max(0, 2 - Math.abs(y - 19 - by) * 0.35); for (let x = Math.round(cx - 1 - w); x <= Math.round(cx - 1 + w); x++) t.set(x, y, MEAT[(x + y) & 1]); }
    thorns(t, [[cx - 1, 15 + by], [cx - 4, 12 + by], [cx - 7, 13 + by]], 3, 2); thorns(t, [[cx - 1, 22 + by], [cx + 3, 25 + by], [cx + 6, 22 + by]], 3, 3); thorns(t, [[cx - 7, 24 + by], [cx, 27], [cx + 5, 26]], 3, 4);
    pol(t, [[cx - 9, 9 + by], [cx - 3, 9 + by], [cx - 3, 14 + by], [cx - 9, 14 + by]], RUST, { I0: 0.6 }); pol(t, [[cx + 2, 9 + by], [cx + 8, 9 + by], [cx + 8, 14 + by], [cx + 2, 14 + by]], dk(RUST, 0.2), { I0: 0.5 }); }, { grit: 0.14, seed: 33 });
  // the helm: a rusted bucket, the visor broken off one side to show the skull
  const hx = cx - 2, hy = 4 + by + (p.hit ? 1 : 0);
  part(g, t => { pol(t, [[hx - 5, hy - 4], [hx + 5, hy - 4], [hx + 5, hy + 5], [hx - 5, hy + 5]], RUST, { I0: 0.52 }); ln(t, hx - 5, hy, hx + 5, hy, RUST[1]);
    pol(t, [[hx - 5, hy - 1], [hx - 1, hy - 1], [hx - 2, hy + 4], [hx - 5, hy + 4]], BONE, { I0: 0.45 }); thorns(t, [[hx + 5, hy - 2], [hx + 1, hy - 5], [hx - 4, hy - 4], [hx - 6, hy + 2]], 5, 5); }, { grit: 0.1, seed: 35 });
  sock(g, hx - 4, hy, OL, 2); px(g, hx - 4, hy, eyeC); ln(g, hx - 4, hy + 3, hx - 2, hy + 3, OL); px(g, hx - 3, hy + 2, BONE[5]); sock(g, hx + 1, hy + 1, OL, 3); px(g, hx + 2, hy + 1, '#3a1810');
  // near arm on the sword
  part(g, t => { limb(t, [[cx - 6, 12 + by, 1.8], [(cx - 6 + sw.h[0]) / 2 - 1, (12 + by + sw.h[1]) / 2 + 1, 1.4], [sw.h[0], sw.h[1], 1.3]], RUST); thorns(t, [[cx - 6, 12 + by], [sw.h[0], sw.h[1]]], 3, 6); }, { grit: 0.1 });
  if (!p.wind) part(g, sword);
  if (p.sp) for (let k = 0; k < 6; k++) { const x = 1 + k * 6 + (p.f & 1), h = 3 + ((k + p.f) % 3) * 2; ln(g, x, gy, x + (k % 2 ? 1 : -1), gy - h, VINE[3]); px(g, x + (k % 2 ? 1 : -1), gy - h - 1, '#a89870'); px(g, x - 1, gy - 2, '#a89870'); }
  return up(g);
};

// ---------- 11. The Cinder King: a king who burned on his own throne and would not lie down. Black bones, a crown melted into the skull,
// fire in his ribs and his eye sockets, a royal cape gone to burning rags, and a sword that never stopped burning ----------
const cinderKing = a => { const p = P(a), W = 36, H = 44, g = new PG(W, H), gy = H - 1, cx = 20, by = p.s > 1 ? 1 : 0, hot = p.P2 || p.sp ? 1 : 0;
  const BN = ['#0a0708', '#161011', '#241a18', '#36281f', '#4e3a2a', '#6e5238'];
  // the cape, burning at the edges
  part(g, t => { const hem = []; for (let k = 0; k <= 6; k++) hem.push([cx + 12 - k * 2.6, gy - 1 - (k % 2) * 4]); pol(t, [[cx - 3, 9 + by], [cx + 6, 9 + by], [cx + 13, 30], ...hem], ROYAL, { I0: 0.45 });
    for (const [x, y] of hem) fire(t, Math.round(x), Math.round(y), 3 + ((Math.round(x) + p.f) % 3), p.f + x, 1); }, { grit: 0.1, seed: 37 });
  const sw = p.wind ? { h: [cx + 2, 9], t: [cx + 10, 0] } : p.hit ? { h: [cx - 6, 20], t: [cx - 20, 23] } : { h: [cx - 6, 24 + by], t: [cx - 13, gy - 1] };
  const sword = t => { const dx = sw.t[0] - sw.h[0], dy = sw.t[1] - sw.h[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    limb(t, [[sw.h[0] + ux * 2, sw.h[1] + uy * 2, 1.1], [sw.t[0], sw.t[1], 0.5]], IRON, { I: 0.1 }); ln(t, Math.round(sw.h[0] - uy * 2.5), Math.round(sw.h[1] + ux * 2.5), Math.round(sw.h[0] + uy * 2.5), Math.round(sw.h[1] - ux * 2.5), GOLD[3]);
    for (let k = 3; k < L; k += 2) { const x = Math.round(sw.h[0] + ux * k), y = Math.round(sw.h[1] + uy * k); px(t, x, y, k % 4 ? EMB[3] : EMB[4]); if ((k + p.f) % 3 === 0) fire(t, x, y - 1, 2 + (k % 2), p.f + k, 0); } };
  if (p.wind) part(g, sword);
  // legs: bare charred bone
  part(g, t => { limb(t, [[cx + 2, 28, 1.3], [cx + 4, 35, 1], [cx + 3, gy - 0.5, 0.9]], dk(BN, 0.2)); limb(t, [[cx - 2, 28, 1.3], [cx - 4, 35, 1], [cx - 5, gy - 0.5, 0.9]], BN); ln(t, cx - 6, gy, cx - 8, gy, BN[4]); px(t, cx - 4, 35, BN[5]); }, { grit: 0.1 });
  // the body: a charred ribcage with fire inside it
  part(g, t => { pol(t, [[cx - 6, 10 + by], [cx + 6, 10 + by], [cx + 5, 22 + by], [cx + 3, 28], [cx - 3, 28], [cx - 5, 22 + by]], BN, { I0: 0.4 });
    for (let y = 13 + by; y <= 23 + by; y++) for (let x = cx - 4; x <= cx + 3; x++) if (inE(cx - 0.5, 18 + by, 3.8, 5.5)(x, y)) t.set(x, y, pickT(EMB, 0.45 + hot * 0.2 + Math.sin(x + y + p.f * 2) * 0.15 - Math.abs(y - 18 - by) * 0.05, x, y));
    for (let k = 0; k < 5; k++) { const y = 13 + by + k * 2; ln(t, cx - 4, y, cx + 3, y + 1, BN[4 - (k % 2)]); } ln(t, cx - 1, 12 + by, cx - 1, 24 + by, BN[3]);
    ell(t, cx, 27, 4, 1.6, BN); }, { grit: 0.08, seed: 39 });
  // the skull, crown melted into it, fire in the sockets
  const hx = cx - 2, hy = 5 + by + (p.hit ? 1 : 0), jaw = p.hit || p.sp ? 2 : 1;
  part(g, t => { ell(t, hx, hy, 3.6, 3.8, BN, { I: 0.12 }); pol(t, [[hx - 3, hy + 2], [hx + 3, hy + 2], [hx + 2, hy + 4 + jaw], [hx - 3, hy + 4 + jaw]], BN, { I0: 0.45 });
    pol(t, [[hx - 4, hy - 5], [hx + 4, hy - 5], [hx + 4, hy - 2], [hx - 4, hy - 2]], GOLD, { I0: 0.55 });
    for (const x of [hx - 4, hx - 1, hx + 2]) { px(t, x, hy - 6, GOLD[3]); px(t, x, hy - 7, GOLD[4]); } for (const x of [hx - 3, hx + 1]) { px(t, x, hy - 1, GOLD[2]); px(t, x, hy, GOLD[1]); } }, { grit: 0.08, seed: 41 });
  sock(g, hx - 3, hy, OL, 2); sock(g, hx, hy, OL, 2); px(g, hx - 3, hy, EMB[4 + hot]); px(g, hx, hy, EMB[4 + hot]); px(g, hx - 2, hy, EMB[2]); px(g, hx + 1, hy, EMB[2]);
  fire(g, hx - 3, hy - 1, 2 + hot + (p.f & 1), p.f, 0); fire(g, hx, hy - 1, 2 + hot + ((p.f + 1) & 1), p.f + 1, 0);
  for (let x = hx - 2; x <= hx + 1; x++) px(g, x, hy + 2 + jaw, OL); for (let x = hx - 2; x <= hx + 1; x += 2) { px(g, x, hy + 2, BN[5]); px(g, x + 1, hy + 3 + jaw, BN[5]); }
  // near arm on the sword
  part(g, t => { limb(t, [[cx - 5, 11 + by, 1.2], [(cx - 5 + sw.h[0]) / 2 - 1, (11 + by + sw.h[1]) / 2 + 1, 0.9], [sw.h[0], sw.h[1], 0.9]], BN); for (let k = 0; k < 3; k++) ln(t, sw.h[0], sw.h[1], sw.h[0] - 1 + k, sw.h[1] + 2, BN[4]); });
  if (!p.wind) part(g, sword);
  sparks(g, cx - 6, cx + 12, 26 + by, 5, p.f, [EMB[3], EMB[4], EMB[2]], -1, 13);
  return up(g);
};

// ---------- 12. The First Fallen: the first of the keepers to fall, still standing. A starved grey giant with one torn wing of bone,
// a face with no eyes and a mouth that hangs open to the chest, and a broken halo above it, ringed with eyes that open one by one ----------
const firstFallen = a => { const p = P(a), W = 42, H = 46, g = new PG(W, H), gy = H - 1, cx = 22, by = p.s > 1 ? 1 : 0, lit = p.P2 || p.sp, GL = lit ? VIO : GREY;
  // the torn wing: bare finger bones with rags of feathers
  part(g, t => { const fl = p.sp ? -3 : p.wind ? -2 : 0, root = [cx + 4, 12 + by], tips = [[cx + 19, 1 + fl], [cx + 20, 9 + fl], [cx + 17, 17 + fl * 0.5], [cx + 13, 22]];
    for (const [i, tp] of tips.entries()) { pol(t, [root, tp, [tp[0] - 2, tp[1] + 3], [root[0] + 1, root[1] + 3 + i]], dk(GREY, 0.2), { I0: 0.4 }); }
    for (const tp of tips) limb(t, [[root[0], root[1], 1], [tp[0], tp[1], 0.4]], BONE, { I: -0.1 });
    for (const [x, y] of [[cx + 15, 9 + fl], [cx + 16, 16], [cx + 11, 19]]) { t.d[y * t.w + x] = null; t.d[(y + 1) * t.w + x] = null; } }, { grit: 0.1, seed: 43 });
  // the stump of the other wing
  part(g, t => { limb(t, [[cx - 3, 12 + by, 1.2], [cx - 7, 7 + by, 0.8], [cx - 6, 4 + by, 0.5]], BONE, { I: -0.1 }); pol(t, [[cx - 7, 7 + by], [cx - 4, 10 + by], [cx - 8, 13 + by]], dk(GREY, 0.2)); });
  // legs, starved, knees bent
  part(g, t => { limb(t, [[cx + 3, 30, 1.5], [cx + 6, 37, 1.1], [cx + 4, gy - 0.5, 0.9]], dk(GREY, 0.3)); limb(t, [[cx - 2, 30, 1.5], [cx - 4, 37, 1.1], [cx - 6, gy - 0.5, 0.9]], GREY); ln(t, cx - 6, gy, cx - 9, gy, GREY[4]); px(t, cx - 4, 37, GREY[5]); });
  // the far arm, long, hanging
  const far = p.sp ? [[cx + 5, 13 + by, 1.2], [cx + 11, 8, 0.9], [cx + 15, 3, 0.7]] : [[cx + 5, 13 + by, 1.2], [cx + 8, 22 + by, 0.9], [cx + 8, 32, 0.7]];
  part(g, t => { limb(t, far, dk(GREY, 0.4)); const [x, y] = far[2]; for (let k = -1; k <= 1; k++) ln(t, x, y, x + k * 2, y + (p.sp ? -3 : 3), dk(GREY, 0.3)[4]); });
  // the starved body, every rib, a rag about the hips
  part(g, t => { pol(t, [[cx - 5, 11 + by], [cx + 6, 11 + by], [cx + 5, 20 + by], [cx + 3, 30], [cx - 3, 30], [cx - 5, 20 + by]], GREY, { I0: 0.5 });
    for (let k = 0; k < 5; k++) { const y = 14 + by + k * 2; ln(t, cx - 4, y, cx + 4, y + 1, GREY[1]); px(t, cx - 4, y - 1, GREY[4]); }
    tint(t, inE(cx, 25 + by, 3, 2.4), '#000000', 0.3); pol(t, [[cx - 5, 26], [cx + 5, 26], [cx + 6, 33], [cx + 2, 31], [cx, 34], [cx - 3, 31], [cx - 6, 33]], CLOTH, { I0: 0.5 }); }, { grit: 0.1, seed: 45 });
  // the head: no eyes, the jaw hanging open far too long
  const hx = cx - 1, hy = 6 + by + (p.hit ? 2 : 0), jaw = p.hit || p.sp ? 5 : 3;
  part(g, t => { ell(t, hx, hy, 4, 4.4, GREY, { I: 0.12 }); pol(t, [[hx - 3.5, hy + 1], [hx + 2.5, hy + 1], [hx + 1.5, hy + 3 + jaw], [hx - 2.5, hy + 3 + jaw]], GREY, { I0: 0.42 }); });
  for (const ex of [hx - 3, hx + 1]) { sock(g, ex, hy - 1, OL, 2); sock(g, ex, hy, GREY[0], 2); ln(g, ex, hy - 2, ex + 1, hy - 2, GREY[1]); } for (let y = hy + 2; y <= hy + 2 + jaw; y++) sock(g, hx - 2, y, y === hy + 2 ? '#1a0e1e' : OL, 3); if (lit) { px(g, hx - 1, hy + 2, VIO[4]); }
  // the broken halo and the eyes in it
  const ay = hy - 8 + (p.s > 1 ? 1 : 0);
  for (let k = 0; k < 18; k++) { if (k === 4 || k === 5) continue; const an = (k / 18) * Math.PI * 2, x = Math.round(hx + Math.cos(an) * 7), y = Math.round(ay + Math.sin(an) * 2.4); px(g, x, y, lit ? VIO[4] : GOLD[3]); px(g, x, y + 1, lit ? VIO[2] : GOLD[1]); }
  const open = lit ? 5 : 1 + (p.f >> 1);
  [[-7, 0], [-4, 2], [3, 2], [6, 0], [-1, -2]].forEach(([dx, dy], i) => { const x = hx + dx, y = ay + dy; px(g, x, y, OL); px(g, x + 1, y, OL); if (i < open) { px(g, x, y, lit ? '#f4e8ff' : MILK); px(g, x + 1, y, lit ? VIO[2] : '#2a2a22'); } });
  // the near arm, reaching for you
  const nr = p.wind ? [[cx - 4, 12 + by, 1.3], [cx - 9, 6, 1], [cx - 12, 0, 0.8]] : p.hit ? [[cx - 4, 12 + by, 1.3], [cx - 12, 16, 1], [cx - 20, 18, 0.8]] : [[cx - 4, 12 + by, 1.3], [cx - 8, 21 + by, 1], [cx - 9, 31, 0.8]];
  part(g, t => { limb(t, nr, GREY); const [x, y] = nr[2], d = p.wind ? -1 : 1; for (let k = -1; k <= 2; k++) { ln(t, x, y, x - 2 + k, y + d * 3, GREY[4]); px(t, x - 2 + k + (k < 1 ? -1 : 0), y + d * 4, BONE[5]); } });
  if (lit) sparks(g, cx - 12, cx + 14, 30, 5, p.f, [VIO[4], VIO[3], VIO[5]], -1, 15);
  return up(g);
};

const REDO = { 'toad:0': mawmother, 'toad:2': rotgullet, 'golem:1': kiln, 'golem:3': glacier, 'spider:1': widow, 'spider:3': matriarch,
  'crow:2': bride, 'crow:3': carrion, 'scarecrow:2': harvest, 'regent:2': thornKnight, 'regent:3': cinderKing, 'stag:4': firstFallen };
for (const kind of new Set(Object.keys(REDO).map(k => k.split(':')[0]))) { const prev = BOSS_ART2[kind]; BOSS_ART2[kind] = a => { const fn = REDO[kind + ':' + a.region]; return fn ? fn(a) : prev(a); }; }
bossArtCache.clear();
}
