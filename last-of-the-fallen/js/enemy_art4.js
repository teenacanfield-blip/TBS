// ===== Regular enemies, fourth pass: drawn pixel by pixel in the Wanderer's own style =====
// One game pixel per sprite pixel, like the player: three tones per material lit from the top-left, the same dark outline,
// and the same pale cream eyes. Enemies face right; the game mirrors them. f is the state frame the game picks
// (walking, winding up, attacking...), a is a four-step idle loop so even a standing enemy breathes or flickers.
'use strict';
{
const EYE = '#fff2c0', VOID = '#120f18', BONE = '#e8dcc0', BONE_D = '#a89878';
const R3 = c => [shade(c, -0.36), c, shade(c, 0.24)];
const lit = R => (x, y, dx, dy) => (dx * 0.7 + dy) < -0.5 ? R[2] : (dy > 0.45 || dx * 0.5 + dy > 0.62) ? R[0] : R[1];
const wv = (a, k = 1) => [0, k, 0, -k][a & 3];
const def = (k, n, draw) => { EN3[k] = { n, native: 1, draw }; };
const eyes = (g, pts) => { for (const [x, y] of pts) { g.set(x, y, EYE); g.set(x, y + 1, EYE); } };

// ---------- mossling: a fat grub under a hump of living moss, two mushrooms nodding on its back ----------
def('mossling', 4, ({ pal, f, a }) => {
  const g = new PG(29, 22), fy = 20, B = R3(mix(pal.rock[3], '#7a6650', 0.5)), M = R3(pal.top), Hd = R3(shade(B[1], 0.1));
  const bob = [0, -1, 0, 0][f], br = a === 2 ? 1 : 0, by = 15 + bob;
  for (let i = 0; i < 3; i++) g.rect(8 + i * 5 + ((f + i) & 1), by + 3, 1, fy - by - 2, B[0]); // far legs
  g.ell(13, by, 10, 4, B[1], lit(B));
  for (const x of [8, 12, 16]) for (let y = by - 4; y <= by + 4; y++) if (g.get(x, y) === B[1]) g.set(x, y, B[0]); // creases between segments
  for (let i = 0; i < 3; i++) { const x = 7 + i * 5 + ((f + i + 1) & 1); g.rect(x, by + 3, 1, fy - by - 3, B[1]); g.set(x, fy, B[0]); }
  const my = by - 4 - br; // the moss hump, combed into tufts with strands hanging off it
  g.ell(12, my, 9, 3, M[1], lit(M));
  for (let x = 4; x <= 20; x += 2) g.set(x, my - 3 + ((x >> 1) & 1), M[2]);
  for (let x = 5; x <= 19; x += 3) g.set(x, my + 1 + (x & 1), M[0]);
  for (const x of [5, 10, 15, 19]) { g.set(x, my + 3, M[0]); if (x & 1) g.set(x, my + 4, M[0]); }
  const ms = wv(a); // the mushrooms
  g.rect(9, my - 5, 1, 3, '#cfc2a8'); g.rect(7 + ms, my - 6, 5, 1, '#9a4234'); g.rect(8 + ms, my - 7, 3, 1, '#c8604c'); g.set(8 + ms, my - 7, '#e08a70'); g.set(10 + ms, my - 6, '#f0d8c0');
  g.rect(16, my - 4, 1, 2, '#cfc2a8'); g.rect(15 - ms, my - 5, 3, 1, pal.glow); g.set(16 - ms, my - 6, shade(pal.glow, 0.35));
  g.ell(22, by, 4, 3, Hd[1], lit(Hd)); // the head, beady eyes and working mandibles
  g.set(22, by - 1, EYE); g.set(24, by - 1, EYE); g.set(22, by, Hd[0]); g.set(24, by, Hd[0]);
  const mo = (a + f) & 1; g.set(26, by + 1, BONE); g.set(27, by + 1 + mo, BONE_D); g.set(26, by + 2 + mo, BONE);
  return g;
});

// ---------- sporefly: a swollen spore sac on two gauzy wings, its glands pulsing ----------
def('sporefly', 2, ({ pal, f, a }) => {
  const g = new PG(23, 22), S = R3(mix(pal.top, '#a07090', 0.5)), Wg = ['#7a6e8a', '#b8b0cc', '#e6e0f0'], L = '#3a2a30', br = a === 2 ? 1 : 0, up = f === 0;
  const wing = (pts, R, vein) => { g.poly(pts, R[1]); g.line(vein[0], vein[1], vein[2], vein[3], R[0]); g.line(pts[1][0], pts[1][1], pts[2][0], pts[2][1], R[2]); };
  if (up) wing([[10, 9], [4, 1], [7, 1], [12, 8]], [Wg[0], Wg[0], Wg[1]], [10, 8, 6, 2]); else wing([[10, 10], [2, 9], [1, 12], [9, 12]], [Wg[0], Wg[0], Wg[1]], [10, 11, 3, 10]);
  for (let i = 0; i < 3; i++) { const x = 8 + i * 2, s = wv(a + i); g.line(x, 15, x - 1 + (s > 0 ? 1 : 0), 18, L); g.set(x - 1 + (s > 0 ? 1 : 0), 19, L); }
  g.ell(10, 11, 5 + br, 5 + br, S[1], lit(S));
  for (const [x, y] of [[8, 9], [12, 13], [9, 14], [13, 9], [7, 12]]) { g.set(x, y, pal.glow); if (((a + x) & 3) === 1) g.set(x, y - 1, shade(pal.glow, 0.45)); }
  g.ell(16, 9, 2.5, 2.4, '#4a3438', lit(R3('#4a3438'))); g.set(17, 8, EYE); g.set(17, 9, EYE);
  g.line(19, 10, 21, 12 + (a & 1), L);
  if (up) wing([[11, 8], [8, 0], [11, 0], [14, 7]], Wg, [12, 7, 10, 1]); else wing([[11, 10], [3, 12], [4, 15], [12, 12]], Wg, [11, 11, 5, 13]);
  for (let i = 0; i < 3; i++) g.set(4 + i * 6, 21 - ((a * 2 + i * 3) % 5), pal.glow); // spores drifting off it
  return g;
});

// ---------- shellback: a beetle under a plated stone dome; it braces low before it charges ----------
def('shellback', 5, ({ pal, f, a }) => {
  const g = new PG(35, 23), fy = 21, Sh = R3(mix(pal.rock[2], '#6a6050', 0.35)), Sk = R3(mix(pal.rock[3], '#8a7a62', 0.5)), wind = f === 4;
  const by = 14 + (wind ? 2 : 0) + (a === 2 && !wind ? 1 : 0);
  [8, 13, 19, 24].forEach((x, i) => { const up = !wind && ((i + f) & 1), lx = x + (up ? 1 : 0) + (wind ? (i < 2 ? -1 : 1) : 0); // four stubby legs
    g.rect(lx, by + 3, 2, fy - by - 3 - (up ? 1 : 0), i & 1 ? Sk[0] : Sk[1]); g.rect(lx - (i < 2 ? 1 : 0), fy - (up ? 1 : 0), 3, 1, Sk[0]); });
  const hx = wind ? 27 : 29, hy = by + 1; // the head peeks out from under the front of the shell
  g.ell(hx, hy, 3.5, 3, Sk[1], lit(Sk)); g.set(hx + 1, hy - 1, wind ? '#ffd08a' : EYE); g.set(hx + 1, hy, Sk[0]);
  g.set(hx + 4, hy + 1, BONE); g.set(hx + 4, hy + 2, BONE_D); g.set(hx + 3, hy + 2, BONE_D);
  const dome = lit(Sh); g.ell(16, by, 13, 8, Sh[1], (x, y, dx, dy) => (y > by + 3 ? null : dome(x, y, dx, dy)));
  for (const [y, off] of [[by - 5, 0], [by - 1, 3]]) { for (let x = 3; x < 30; x++) if (g.get(x, y) && g.get(x, y) !== Sk[1]) g.set(x, y, Sh[0]); // plates: seams across and down the dome
    for (let x = 6 + off; x < 28; x += 6) for (let yy = y - 3; yy < y; yy++) if (g.get(x, yy) && g.get(x, yy) !== Sk[1]) g.set(x, yy, Sh[0]); }
  for (let x = 4; x < 29; x++) if (g.get(x, by + 3)) { g.set(x, by + 3, Sh[0]); if (g.get(x, by + 2) !== Sk[1]) g.set(x, by + 2, x & 1 ? Sh[2] : Sh[1]); } // the rim
  for (const [x, y] of [[10, by - 7], [16, by - 8], [22, by - 7]]) { g.set(x, y, BONE); g.set(x, y - 1, BONE_D); } // knobs along the ridge
  return g;
});

// ---------- thornling: a rooted bulb bristling with thorns; it swells and bares them to shoot ----------
def('thornling', 3, ({ pal, f, a }) => {
  const g = new PG(25, 28), fy = 26, P = R3(mix(pal.top, '#3e4a2a', 0.45)), shoot = f === 2, sw = shoot ? 0 : f === 0 ? -1 : 1;
  const cx = 12, cy = 17, r = shoot ? 7.5 : 6.5 + (a === 2 ? 0.5 : 0);
  for (const [x0, x1] of [[9, 5], [11, 9], [14, 16], [15, 20]]) { g.line(x0, cy + 5, x1, fy, P[0]); g.set(x1 + (x1 < cx ? -1 : 1), fy, P[0]); } // roots
  const L = shoot ? 5 : 3; // thorns radiating out of the bulb
  for (let k = 0; k < 11; k++) { const ang = -Math.PI * 0.98 + k * Math.PI * 1.1 / 10, ox = cx + sw * 0.6 + Math.cos(ang) * r, oy = cy + Math.sin(ang) * r;
    for (let s = 1; s <= L; s++) g.set(ox + Math.cos(ang) * s, oy + Math.sin(ang) * s, s === L ? BONE : BONE_D); }
  g.ell(cx + sw * 0.6, cy, r, r, P[1], lit(P));
  for (let y = cy - 4; y <= cy + 5; y += 3) for (let x = cx - 5; x <= cx + 5; x += 4) if (g.get(x + ((y >> 1) & 1), y) === P[1]) g.set(x + ((y >> 1) & 1), y, P[0]);
  const fx = cx + 2 + sw; g.rect(fx - 2, cy - 1, 6, 3, VOID); eyes(g, [[fx - 1, cy - 1], [fx + 2, cy - 1]]); // the face, a dark slit
  if (shoot) { g.rect(fx - 1, cy + 2, 4, 1, VOID); g.set(fx, cy + 2, BONE); g.set(fx + 2, cy + 2, BONE); }
  const T = R3(pal.top2); // a crown of three leaves
  for (const [dx, h] of [[-3, 4], [0, 6], [3, 4]]) { const x = cx + dx + sw * 2; g.line(x, cy - r, x + Math.sign(dx) + sw, cy - r - h, T[1]); g.set(x + Math.sign(dx) + sw, cy - r - h, T[2]); g.set(x - 1, cy - r - 1, T[0]); }
  if (shoot || a === 1) g.set(cx + sw, cy - r - 7, pal.glow);
  return g;
});

// ---------- wisp: a lost flame with two dark eyes, licking upward ----------
def('wisp', 4, ({ pal, f, a }) => {
  const g = new PG(19, 27), G4 = [shade(pal.glow, -0.4), pal.glow, shade(pal.glow, 0.35), '#fffbe8'], t = [0, 1, 0, -1][f], cx = 9, cy = 18;
  const tone = (x, y) => { const d = Math.hypot((x - cx) / 6, (y - cy) / (y < cy ? 13 : 6)); return d > 0.85 ? G4[0] : d > 0.6 ? G4[1] : d > 0.32 ? G4[2] : G4[3]; };
  g.ell(cx, cy, 6, 6, G4[1], x => tone(x, cy));
  for (let y = cy; y >= 2; y--) { const k = (cy - y) / (cy - 2), half = Math.round(6 * (1 - k) ** 0.8), sh = Math.round(t * k * 2 + Math.sin(y * 0.7 + f * 1.6) * k); // the flame tapers to a tip
    for (let x = cx - half; x <= cx + half; x++) g.set(x + sh, y, tone(x, y)); }
  for (const [x, y, s] of [[3, 13, -1], [15, 12, 1]]) if (((f + (s > 0 ? 1 : 0)) & 1)) { g.set(x, y, G4[1]); g.set(x + s, y - 1, G4[0]); } // little tongues of flame
  g.rect(cx - 3, cy - 1, 2, 3, VOID); g.rect(cx + 2, cy - 1, 2, 3, VOID); // eyes
  g.set(cx - 3, cy - 1, shade(VOID, 0.2)); g.set(cx + 2, cy - 1, shade(VOID, 0.2));
  if (a === 1 || a === 3) g.rect(cx - 1, cy + 3, 3, 1, G4[0]);
  for (let i = 0; i < 2; i++) g.set(cx - 4 + i * 8 + wv(a + i), 1 + ((a + i * 2) % 3), G4[2]); // sparks
  return g;
});

// ---------- husk: a hollow pilgrim, stooped under a rotten shield, dragging a notched sword; it lunges ----------
def('husk', 5, ({ pal, f, a }) => {
  const g = new PG(36, 37), fy = 35, C = R3(mix(pal.rock[2], '#5e5a58', 0.45)), Cd = R3(shade(C[1], -0.2)), Wd = R3('#6a4a30'), lunge = f === 4;
  const bob = lunge ? 1 : [0, -1, 0, -1][f], lean = lunge ? 3 : 0, br = a === 2 ? 1 : 0;
  const sx = 13, top = 6 + bob + br * 0;
  const legs = lunge ? [[-4, 0], [4, 0]] : [[[-3, 0], [-1, -1], [2, 0], [1, -1]][f], [[2, 0], [1, -1], [-3, 0], [-1, -1]][f]]; // [step, lift] for the far and near leg
  legs.forEach(([dx, lift], i) => { const x = sx + 1 + dx + (lunge && i ? 2 : 0), R = i ? Cd : R3('#3a3638'); g.rect(x, top + 22, 2, fy - top - 22 + (lift < 0 ? lift : 0), R[1]); g.rect(x, fy + (lift < 0 ? lift : 0), 3, 1, R[0]); g.set(x, top + 22, R[0]); });
  const sh = lean; // everything above the hips leans into a lunge
  g.ell(sx - 5 + sh, top + 13, 4, 5, Wd[1], lit(Wd)); g.set(sx - 5 + sh, top + 13, '#9a948a'); g.set(sx - 6 + sh, top + 12, '#c8c0b0'); // the shield on its back
  for (let y = top + 9; y <= top + 18; y += 3) g.set(sx - 7 + sh, y, Wd[0]);
  const hemY = top + 23; // the cloak, hunched, with a ragged hem
  g.poly([[sx - 3 + sh, top + 9], [sx + 5 + sh, top + 9], [sx + 7 + sh * 0.5, hemY], [sx - 5, hemY]], C[1], (x, y) => (x < sx - 1 + sh * (1 - (y - top) / 23) ? C[2] : x > sx + 4 + sh * 0.6 ? C[0] : C[1]));
  for (let x = sx - 5; x <= sx + 7 + sh; x++) { if ((x + f) % 3 === 0) g.set(x, hemY, C[0]); if ((x + f) % 4 === 1) g.set(x, hemY + 1, C[0]); }
  g.line(sx + 1 + sh, top + 11, sx, hemY - 1, C[0]);
  const hx = sx + 2 + sh, hy = top + 5; // the hood, drooping forward, and the hollow face with its two pale eyes
  g.ell(hx, hy, 6, 5.5, C[1], lit(C)); g.line(hx - 5, hy - 2, hx - 8, hy - 5 + (a & 1), C[0]); g.set(hx - 8, hy - 5 + (a & 1), C[1]);
  g.ell(hx + 2, hy + 1, 3.2, 3.5, VOID); eyes(g, [[hx + 1, hy], [hx + 4, hy]]);
  g.set(hx + 6, hy - 1, C[0]); g.set(hx + 6, hy + 3, C[0]);
  const sw = ['#5a5248', '#9a948a', '#c8c4b8'], hilt = '#7a5a40'; // the arm and the notched sword
  if (lunge) { const ay = top + 13; g.rect(hx + 3, ay, 5, 2, C[1]); g.rect(hx + 3, ay + 1, 5, 1, C[0]); g.rect(hx + 8, ay - 1, 1, 4, hilt);
    for (let x = hx + 9; x <= hx + 19; x++) { g.set(x, ay, sw[2]); g.set(x, ay + 1, x % 4 === 1 ? sw[0] : sw[1]); } g.set(hx + 20, ay + 1, sw[2]); }
  else { const hxp = sx + 7, hyp = top + 17 + (f & 1); g.line(sx + 4, top + 11, hxp, hyp, C[0]); g.line(sx + 5, top + 11, hxp + 1, hyp, C[1]); g.rect(hxp, hyp, 2, 2, Cd[2]);
    g.rect(hxp - 1, hyp + 1, 4, 1, hilt); for (let k = 1; k <= 12; k++) { const x = hxp + 1 + Math.round(k * 0.45), y = hyp + 1 + k; if (y > fy) break; g.set(x, y, k % 5 === 3 ? sw[0] : sw[1]); g.set(x + 1, y, sw[2]); } }
  return g;
});

// ---------- imp: a soot-black firebrand with a flame for hair; it crouches, then leaps ----------
def('imp', 3, ({ pal, f, a }) => {
  const g = new PG(22, 25), fy = 23, B = R3('#4a2c2c'), air = f === 1, F = ['#c8401c', '#ff7030', '#ffc050', '#fff4c0'];
  const cy = air ? 13 : 16, rx = air ? 5 : 6, ry = air ? 6 : 5, cx = 11;
  if (air) { g.rect(cx - 3, cy + 6, 2, 3, B[0]); g.rect(cx + 2, cy + 6, 2, 2, B[0]); } else { g.rect(cx - 5, fy - 1, 3, 2, B[0]); g.rect(cx + 3, fy - 1, 3, 2, B[0]); } // feet
  g.line(cx - rx, cy + 2, cx - rx - 4, cy - 1 + wv(a), B[0]); g.set(cx - rx - 5, cy - 2 + wv(a), F[1]); g.set(cx - rx - 4, cy - 2 + wv(a), F[1]); // the tail, ember-tipped
  g.ell(cx, cy, rx, ry, B[1], lit(B));
  for (const [x, y] of [[cx - 3, cy + 2], [cx - 2, cy + 3], [cx + 2, cy + 1], [cx + 3, cy + 2], [cx - 1, cy - 2]]) g.set(x, y, (x + y + a) % 3 ? F[1] : F[2]); // cracks of fire in its skin
  const arm = air ? -4 : 1; g.line(cx + rx - 1, cy, cx + rx + 2, cy + arm, B[0]); g.line(cx - rx + 1, cy, cx - rx - 1, cy + arm + 1, B[0]); g.set(cx + rx + 2, cy + arm - 1, B[2]);
  g.set(cx - 3, cy - ry, BONE); g.set(cx - 4, cy - ry - 1, BONE_D); g.set(cx + 3, cy - ry, BONE); g.set(cx + 4, cy - ry - 1, BONE_D); // horns
  eyes(g, [[cx + 1, cy - 2], [cx + 4, cy - 2]]);
  g.rect(cx + 1, cy + 1, 4, 1, VOID); g.set(cx + 2, cy + 1, BONE); g.set(cx + 4, cy + 1, BONE); if (f === 2) g.rect(cx + 1, cy + 2, 4, 1, F[0]);
  const fl = [[0, 0], [1, -1], [-1, 0], [0, -1]][a]; // the flame on its head
  for (let y = 0; y < 6; y++) { const w = Math.max(0, 2 - Math.floor(y / 2)), x0 = cx + fl[0] * (y >> 1); for (let x = -w; x <= w; x++) g.set(x0 + x, cy - ry - 1 - y + fl[1], y > 3 ? F[1] : Math.abs(x) === w ? F[1] : y < 2 ? F[3] : F[2]); }
  return g;
});

// ---------- bat: big ears, needle teeth, wings of stretched skin on long finger bones ----------
def('bat', 3, ({ pal, f, a }) => {
  const g = new PG(33, 20), Fu = R3(mix('#4a3a44', pal.rock[2], 0.3)), Mb = R3(mix('#7a4a5e', pal.rock[2], 0.25)), cx = 16, cy = 10;
  const tips = [[[2, 1], [5, 0], [9, 2]], [[1, 8], [4, 5], [8, 4]], [[2, 14], [5, 16], [9, 14]]][f];
  for (const s of [-1, 1]) { const X = x => cx + s * (cx - x), sh = [cx + s * 2, cy - 2]; // a wing: membrane between the fingers, then the bones
    const pts = [sh, ...tips.map(([x, y]) => [X(x), y]), [cx + s * 3, cy + 2]];
    g.poly(pts, Mb[1], (x, y) => (y < cy - 2 + (f === 2 ? 4 : 0) ? Mb[2] : Mb[1]));
    for (let i = 0; i < tips.length - 1; i++) { const [x1, y1] = tips[i], [x2, y2] = tips[i + 1]; const mx = X((x1 + x2) / 2 + 1), my = (y1 + y2) / 2 + 2; g.d[Math.round(my) * g.w + Math.round(mx)] = null; }
    for (const [x, y] of tips) g.line(sh[0], sh[1], X(x), y, Mb[0]); }
  g.ell(cx, cy, 3, 4, Fu[1], lit(Fu)); // the body and the head
  g.poly([[cx - 3, cy - 3], [cx - 3, cy - 8], [cx - 1, cy - 4]], Fu[1]); g.poly([[cx + 3, cy - 3], [cx + 3, cy - 8], [cx + 1, cy - 4]], Fu[0]); g.set(cx - 3, cy - 6, '#c08a98'); g.set(cx - 3, cy - 5, '#c08a98'); g.set(cx + 3, cy - 6, '#9a6a78');
  g.set(cx - 1, cy - 1, EYE); g.set(cx + 1, cy - 1, EYE);
  g.set(cx - 1, cy + 2, BONE); g.set(cx + 1, cy + 2, BONE); if (a & 1) g.set(cx, cy + 2, VOID);
  g.set(cx - 1, cy + 4, Fu[0]); g.set(cx + 1, cy + 4, Fu[0]);
  return g;
});

// ---------- shade: a tall wraith of rags, two cold eyes in its hood, one long hand reaching for you ----------
def('shade', 4, ({ pal, f, a }) => {
  const g = new PG(26, 36), Rb = R3('#2e2248'), Rd = R3('#1c1432'), Fg = '#b8b0c8', halo = '#8a6ad8', w = [0, 1, 0, -1][f];
  for (const [x, l, ph] of [[6, 31, 0], [9, 33, 1], [12, 32, 2], [15, 30, 3]]) for (let y = 24; y <= l; y++) { const k = (y - 24) / (l - 24); g.set(x + Math.round([0, 1, 0, -1][(f + ph) & 3] * k * 1.6), y, y === l ? Rd[0] : Rd[1]); g.set(x + 1 + Math.round([0, 1, 0, -1][(f + ph) & 3] * k * 1.6), y, Rd[0]); } // ragged tails
  g.line(15, 13, 20, 17 + w, Rd[1]); g.line(15, 14, 20, 18 + w, Rd[0]); // the far arm
  g.poly([[6, 11], [16, 11], [19 + w * 0.5, 25], [3 - w * 0.5, 25]], Rb[1], (x, y) => (x < 8 + (y - 11) * -0.2 ? Rb[2] : x > 15 + (y - 11) * 0.25 ? Rb[0] : Rb[1])); // the robe
  for (const x of [8, 11, 14]) for (let y = 14; y <= 24; y += 1) if ((y + x) % 4) g.set(x + Math.round((y - 14) * (x - 11) / 14), y, Rb[0]);
  g.line(5, 6, 1 - w, 2, Rb[1]); g.set(0 - w + 1, 1, Rb[0]); // the hood's long tip
  g.ell(11, 7, 6, 6, Rb[1], lit(Rb));
  g.ell(12.5, 8, 3.5, 4, VOID);
  eyes(g, [[11, 7], [14, 7]]); if (a & 1) { g.set(10, 7, halo); g.set(15, 8, halo); }
  const hy = 17 + w; g.line(9, 12, 15, hy, Rb[2]); g.line(9, 13, 15, hy + 1, Rb[1]); // the reaching hand
  for (const [dx, dy] of [[1, -1], [2, 0], [2, 1], [1, 2]]) g.line(15, hy, 15 + dx * 2, hy + dy * 1.5, Fg);
  for (let i = 0; i < 3; i++) g.set(4 + i * 7, 5 - ((a + i * 2) % 4), halo); // motes rising off it
  return g;
});
}
