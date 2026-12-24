// ===== Regular enemies, third pass: bigger, hand-shaded, animated =====
// Built with the same toolkit as the bosses (BA3, in boss_art3.js): design units drawn at BK times full resolution,
// one light from the top-left, hue-shifted ramps. Enemies face right; the game mirrors them.
// Every state frame (f) the game already uses now has four looping animation phases (a), so even a standing
// enemy breathes, twitches, sways or flickers.
'use strict';
const EN3 = {};
{
const { ball, ballR, tube, limb, poly, oval, glow, teeth, strokes } = BA3, epx = BA3.px, eline = BA3.line, mixc = BA3.mix;
const BONE = '#d8ceb4', EYEC = '#fff4c8', VOID = '#0c0810';
const wv = (a, k = 1) => [0, k, 0, -k][a & 3], br4 = (a, k = 1) => [0, k * 0.5, k, k * 0.5][a & 3];

// ---------- mossling: a fat grub wearing a hump of living moss, mushrooms sprouting from its back ----------
EN3.mossling = { n: 4, draw({ pal, f, a }) {
  const g = BA3.mk(25, 18), Bd = RMP(mixc(pal.rock[3], '#7a6650', 0.5)), Bdk = RMP(mixc(pal.rock[2], '#3a3028', 0.5)), Ms = RMP(pal.top), Ml = RMP(pal.top2), Bn = RMP(BONE), St = RMP('#cfc2a8');
  const bob = [0, -0.4, 0, 0.4][f], br = br4(a, 0.6), y0 = 0.6;
  for (let i = 0; i < 3; i++) { const x = 8.5 + i * 5, sw = ((f + i) % 2 ? 1 : -1) * 0.9; tube(g, x, y0 + 12.4 + bob, 1, x - sw, y0 + 16.2, 0.6, Bdk); }
  const segs = [[4.6, 11.2, 3.6, 3.4], [8.6, 10.6, 4.3, 4.3], [13, 10.4, 4.5, 4.5], [17, 10.8, 3.9, 4]];
  const inB = (x, y) => segs.some(([sx, sy, rx, ry]) => ((x - sx) / (rx + br * 0.2 + 0.4)) ** 2 + ((y - y0 - sy - bob) / (ry + br * 0.15 + 0.4)) ** 2 <= 1);
  for (const [sx, sy, rx, ry] of segs) ball(g, sx, y0 + sy + bob, rx + br * 0.2, ry + br * 0.15, Bd);
  for (const sx of [6.6, 10.8, 15.1]) for (let y = 6; y <= 16; y += 0.35) if (inB(sx, y) && inB(sx + 0.8, y)) { epx(g, sx, y, Bd[0]); epx(g, sx + 0.72, y, Bd[3]); }
  // the moss hump, tufted and combed
  ball(g, 10.5, y0 + 7.4 + bob - br * 0.2, 8.6, 3.2, Ms);
  for (let i = 0; i < 9; i++) { const x = 3 + i * 1.9, y = y0 + 5.6 + bob - br * 0.2 + Math.abs(i - 4) * 0.35 + (i % 2) * 0.5; ball(g, x, y, 1.35, 1.15, i % 3 ? Ms : Ml); }
  strokes(g, 2, 3, 20, 10.5 + bob, Math.PI / 2, 2, 3, 0.22, (x, y) => y < y0 + 9.4 + bob);
  for (const [x, l] of [[3.5, 2.5], [7, 3.2], [11.5, 2.2], [15.5, 2.8]]) { const s = wv(a + Math.round(x), 0.35); eline(g, x, y0 + 9.5 + bob, x + s, y0 + 9.5 + bob + l, Ms[1]); epx(g, x + s, y0 + 9.6 + bob + l, Ms[2]); }
  // mushrooms nodding on its back
  const ms = wv(a, 0.3);
  tube(g, 7.5, y0 + 5.2 + bob, 0.55, 7 + ms, y0 + 2.6 + bob, 0.45, St); ballR(g, 7 + ms, y0 + 2.1 + bob, 2.1, 1.25, 0, RMP('#b0584a'));
  epx(g, 6.3 + ms, y0 + 1.6 + bob, '#f0e0c8'); epx(g, 7.9 + ms, y0 + 1.9 + bob, '#f0e0c8');
  tube(g, 13, y0 + 5 + bob, 0.4, 13.4 - ms, y0 + 3.3 + bob, 0.35, St); ballR(g, 13.4 - ms, y0 + 3 + bob, 1.3, 0.8, 0, RMP(pal.glow));
  // the near legs and the head: beady eyes and mandibles that never stop working
  for (let i = 0; i < 3; i++) { const x = 7 + i * 5, sw = ((f + i + 1) % 2 ? 1 : -1) * 0.9; tube(g, x, y0 + 13 + bob, 1.1, x + sw, y0 + 16.3, 0.7, Bd); }
  ball(g, 20.2, y0 + 11.2 + bob, 3.3, 3.1, Bd, { I: 0.05 });
  const mo = br4(a + f, 0.8);
  tube(g, 22.2, y0 + 12.6 + bob, 0.6, 23.7, y0 + 13.4 + bob + mo, 0.25, Bn); tube(g, 21.6, y0 + 13.3 + bob, 0.55, 22.8, y0 + 14.4 + bob + mo * 0.6, 0.25, Bn);
  for (const [x, y] of [[20.6, 10], [22.2, 10.7]]) { oval(g, x, y0 + y + bob, 0.75, 0.75, VOID); epx(g, x - 0.2, y0 + y + bob - 0.3, EYEC); }
  return g;
} };

// ---------- sporefly: a swollen spore sac on gauzy wings, glands pulsing, spores drifting off it ----------
EN3.sporefly = { n: 2, draw({ pal, f, a }) {
  const g = BA3.mk(19, 19), body = mixc(pal.top, '#a07090', 0.5), Bd = RMP(body), Wg = RMP('#c8c0d8'), Wd = RMP('#8a8098'), Lg = RMP('#3a2a30'), gl = pal.glow, br = br4(a, 0.5);
  const wing = (th, L, wd, R) => { const rx = 9, ry = 7.6, ca = Math.cos(th), sa = Math.sin(th), cx = rx + ca * L / 2, cy = ry + sa * L / 2; // a gauzy leaf of a wing with veins
    ballR(g, cx, cy, L / 2, wd, th, R, { flat: true }); eline(g, rx, ry, rx + ca * L * 0.95, ry + sa * L * 0.95, R[1]);
    for (const k of [0.35, 0.6]) { const bx = rx + ca * L * k, by = ry + sa * L * k; eline(g, bx, by, bx + ca * 1.6 - sa * wd * 0.8, by + sa * 1.6 + ca * wd * 0.8, R[1]); eline(g, bx, by, bx + ca * 1.6 + sa * wd * 0.8, by + sa * 1.6 - ca * wd * 0.8, R[1]); } };
  const flap = f === 0 ? [-2.3, -1.25] : [2.85, 2.2];
  wing(flap[0], 8.6, 2.3, Wd);
  for (let i = 0; i < 3; i++) { const x = 7.5 + i * 2, s = wv(a + i, 0.4); limb(g, [[x, 13.5, 0.45], [x - 0.8 + s, 15.6, 0.35], [x - 0.3 + s, 17.6, 0.25]], Lg); }
  ball(g, 8.6, 10.2, 5.4 + br, 5 + br, Bd);
  strokes(g, 3, 5, 14, 15, 1.1, 2, 3, 0.14);
  for (const [x, y, r] of [[6.4, 8.4, 0.9], [10.4, 11.6, 1.1], [7.6, 13, 0.8], [11.2, 7.9, 0.7], [5.2, 11.4, 0.6]]) { oval(g, x, y, r, r, mixc(body, gl, 0.6)); glow(g, [[x, y], [x, y]], '#ffffff', gl, 0.25 + ((a + Math.round(x)) & 3) * 0.12); }
  ball(g, 13.6, 8.6, 2.4, 2.2, Lg);
  ball(g, 14.2, 8.2, 1.4, 1.3, RMP('#9a2a3a')); epx(g, 13.8, 7.7, '#ffd0d0');
  tube(g, 15.4, 9.6, 0.45, 18, 11.4 + br4(a, 0.6), 0.2, Lg);
  wing(flap[1], f === 0 ? 7.6 : 8.8, 2.4, Wg);
  for (let i = 0; i < 3; i++) { const y = 17.6 - ((a * 1.3 + i * 2.2) % 6), x = 4 + i * 4.5 + ((a + i) % 2) * 0.6; epx(g, x, y, gl); }
  return g;
} };

// ---------- shellback: a plated, lichen-crusted beetle with a ram's horn; it charges when it sees you ----------
EN3.shellback = { n: 5, draw({ pal, f, a }) {
  const g = BA3.mk(29, 18.6), charge = f === 4, Sh = RMP(mixc(pal.rock[3], '#8a7a5a', 0.4)), Bd = RMP(mixc(pal.rock[2], '#5a5048', 0.4)), Bdk = RMP(mixc(pal.rock[1], '#3a3430', 0.5)), Bn = RMP(BONE), Lc = RMP(pal.top);
  const br = br4(a, 0.5), hd = charge ? 1.2 : 0, ls = charge ? 1.6 : 0.9;
  for (let i = 0; i < 3; i++) { const x = 8 + i * 6, sw = ((f + i) % 2 ? 1 : -1) * ls; limb(g, [[x + 1, 12, 1], [x + 2 + sw, 14.2, 0.8], [x + 1 + sw * 0.4, 17.4, 0.55]], Bdk); }
  tube(g, 3, 13, 1.5, 24, 13.4, 1.5, Bd);
  const cy = 9.4 - br * 0.4, inS = (x, y) => ((x - 13) / 11.9) ** 2 + ((y - cy) / 7.3) ** 2 <= 1 && y < 13.4;
  ball(g, 13, cy, 11.5, 6.9 + br * 0.2, Sh, { clip: (x, y) => y < 13.4 });
  for (const sx of [6, 10.2, 14.4, 18.6]) for (let y = 2; y <= 13.4; y += 0.35) { const x = sx + ((y - cy) / 7) ** 2 * 1.6; if (inS(x, y) && inS(x + 0.8, y)) { epx(g, x, y, Sh[0]); epx(g, x + 0.72, y, Sh[3]); } }
  for (let x = 2; x <= 24.5; x += 0.35) if (inS(x, 12.4)) { epx(g, x, 12.6, Sh[1]); epx(g, x, 13.3, Sh[0]); }
  for (const [x, y] of [[8, 6], [12, 4.5], [16.5, 6.5], [20, 9], [9, 10], [15, 10.5]]) { epx(g, x, y, Sh[1]); epx(g, x + 0.7, y + 0.7, Sh[3]); }
  for (const [x, y, r] of [[11, 3.8, 1.6], [17.5, 4.8, 1.2], [5.5, 8.5, 1.1]]) { oval(g, x, y, r, r * 0.6, Lc[1], inS); epx(g, x - 0.4, y - 0.3, Lc[3]); epx(g, x + 0.5, y, Lc[2]); }
  for (const [x, l] of [[7.5, 1.6], [11.6, 2.2], [15.8, 2.2], [19.8, 1.6]]) { const y = cy - 6.9 * Math.sqrt(Math.max(0, 1 - ((x - 13) / 11.9) ** 2)) + 0.6; tube(g, x, y, 0.7, x - 0.6, y - l, 0.15, Bn); }
  const hx = 24.6, hy = 11.6 + hd;
  ball(g, hx, hy, 3.3, 2.9, Bd);
  if (charge) tube(g, hx + 1.4, hy - 0.4, 1.1, 28.2, hy + 0.2, 0.2, Bn); else tube(g, hx + 1, hy - 1.6, 1.1, 27.4, hy - 4.6, 0.2, Bn);
  tube(g, hx + 1.8, hy + 1.6, 0.5, hx + 3, hy + 2.4 + br4(a, 0.6), 0.2, Bn);
  oval(g, hx + 0.8, hy - 0.5, 0.75, 0.7, VOID); epx(g, hx + 0.8, hy - 0.6, charge ? '#ff5030' : EYEC);
  if (charge) glow(g, [[hx + 0.8, hy - 0.6], [hx + 0.8, hy - 0.6]], '#ffd0a0', '#ff3010', 0.5);
  for (let i = 0; i < 3; i++) { const x = 7 + i * 6, sw = ((f + i + 1) % 2 ? 1 : -1) * ls; limb(g, [[x, 12.6, 1.1], [x + 1.4 + sw, 14.6, 0.9], [x + sw * 0.4, 17.6, 0.6]], Bd); }
  return g;
} };

// ---------- thornling: a rooted pod bristling with thorns; a slit on its side splits open to spit them ----------
EN3.thornling = { n: 3, draw({ pal, f, a }) {
  const g = BA3.mk(23, 23), open = f === 2 ? 1 : 0, sw = wv(a, 0.35) + (f === 1 ? 0.3 : 0);
  const Pl = RMP(mixc(pal.top, mixc(pal.rock[2], '#5a5048', 0.4), 0.45)), Wd = RMP(mixc(pal.top, '#5a3a22', 0.65)), Lf = RMP(pal.top), Bn = RMP('#d8c8a0'), gl = pal.glow;
  for (const [x, y, r] of [[3.5, 22.1, 0.4], [7.5, 22.3, 0.5], [15.5, 22.3, 0.5], [19.5, 22, 0.4]]) tube(g, 11.5, 19.5, 1.3, x, y, r, Wd);
  tube(g, 11.5, 21.6, 2.6, 11.5 + sw * 0.3, 15.5, 2.1, Wd);
  strokes(g, 9, 15, 14, 22, Math.PI / 2, 2, 2, 0.2);
  const ld = br4(a, 0.4);
  ballR(g, 6.2, 18.4 + ld, 4, 1.3, 0.45, Lf); eline(g, 9.2, 19.8 + ld, 3.4, 17.2 + ld, Lf[1]);
  ballR(g, 16.8, 18.2 - ld, 4, 1.3, -0.45, Lf); eline(g, 13.8, 19.6 - ld, 19.6, 17 - ld, Lf[1]);
  const bx = 11 + sw, by = 11, rx = 7.2, ry = 6.6 + open * 0.4;
  const thorns = [[-2.75, 3.2], [-2.3, 4], [-1.85, 4.2], [-1.4, 4], [-0.95, 3.6], [-0.5, 3], [-3.1, 2.8], [2.6, 2.6], [2.1, 2.2], [1.1, 2.4], [0.5, 2]];
  for (const [ang, l] of thorns) { const A = ang + wv(a, 0.04); tube(g, bx + Math.cos(A) * rx * 0.85, by + Math.sin(A) * ry * 0.85, 0.8, bx + Math.cos(A) * (rx + l), by + Math.sin(A) * (ry + l), 0.12, Bn); }
  ball(g, bx, by, rx, ry, Pl);
  for (const k of [-2, -1, 1]) for (let y = by - ry; y <= by + ry; y += 0.35) { const t = (y - by) / ry, x = bx + k * 2.5 * Math.sqrt(Math.max(0, 1 - t * t)); epx(g, x, y, Pl[1]); epx(g, x + 0.72, y, Pl[3]); }
  for (const [x, y] of [[-3, -4], [-5, 1], [-1, 4], [2, -5]]) { epx(g, bx + x, by + y, Pl[0]); epx(g, bx + x + 0.7, by + y - 0.7, Pl[4]); }
  const mx = bx + 4.6, my = by + 0.8;
  if (open) { oval(g, mx, my, 2.3, 2.6, '#1a0c10'); oval(g, mx + 0.2, my + 0.6, 1.4, 1.4, '#3a0e18'); teeth(g, mx - 1.5, my - 2, 3, 1.1, 1.1, Bn, 1); teeth(g, mx - 1.2, my + 2.1, 3, 1.1, 1, Bn, -1); glow(g, [[mx + 0.2, my + 0.3], [mx + 0.2, my + 0.3]], '#ffffff', gl, 0.6); }
  else { eline(g, mx - 1.4, my, mx + 2, my - 0.2, '#1a0c10'); eline(g, mx - 1.2, my + 0.7, mx + 1.8, my + 0.5, Pl[3]); }
  for (const [x, y, r] of [[1.4, -3.8, 0.8], [3.6, -2.6, 0.62], [-0.6, -2.9, 0.52]]) { oval(g, bx + x, by + y, r, r, VOID); epx(g, bx + x - 0.15, by + y - 0.2, EYEC); }
  return g;
} };

// ---------- wisp: a living flame with a hollow face, tongues licking upward, tails trailing ----------
EN3.wisp = { n: 4, draw({ pal, f, a }) {
  const g = BA3.mk(17, 23), gl = pal.glow, Fl = RMP(mixc(gl, '#6070a0', 0.25)), Cr = RMP(mixc(gl, '#ffffff', 0.55)), w = Math.sin(f / 4 * Math.PI * 2), w2 = Math.cos(f / 4 * Math.PI * 2);
  tube(g, 7, 15, 2.6, 5.5 - w, 21.8, 0.25, Fl, { I: -0.2 }); tube(g, 10, 15, 2.2, 11.4 + w2, 20.6, 0.2, Fl, { I: -0.2 });
  tube(g, 5.2, 10.5, 2.6, 2.8 - w2, 3.6, 0.2, Fl); tube(g, 11.6, 10.5, 2.6, 14 + w, 4.4, 0.2, Fl);
  tube(g, 8.5, 9.5, 4.2, 8.5 + w, 1, 0.25, Fl);
  ball(g, 8.4, 12.2, 5.2, 5.6, Fl);
  ball(g, 8.4, 12.4, 3.4, 3.8, Cr, { flat: true });
  tube(g, 8.4, 9.4, 1.6, 8.4 + w * 0.6, 4.4, 0.2, Cr, { flat: true });
  const fl = [0, 0.2, 0, 0.1][a & 3];
  oval(g, 6.7, 11.6, 1.05, 1.45 + fl, '#1a1420'); oval(g, 10.1, 11.6, 1.05, 1.45 + fl, '#1a1420');
  if ((a & 3) !== 3) { epx(g, 7, 12.2, gl); epx(g, 10.4, 12.2, gl); } // pinpoint pupils, blinking now and then
  oval(g, 8.4, 14.7, 0.7, 0.45 + br4(a, 0.6), '#1a1420');
  for (let i = 0; i < 3; i++) { const y = 8.5 - ((a * 1.5 + f + i * 2.5) % 7), x = 3 + i * 5 + (i === 1 ? w : 0); epx(g, x, y, Cr[4]); }
  return g;
} };

// ---------- husk: a starved pilgrim in a rotted robe, a cracked clay mask for a face, a rusted spear ----------
EN3.husk = { n: 5, draw({ pal, f, a }) {
  const g = BA3.mk(27, 31), lunge = f === 4, gl = pal.glow;
  const Rb = RMP(mixc(mixc(pal.rock[3], '#6a5a4c', 0.55), '#000000', 0.1)), Sk = RMP('#8a8074'), Skd = RMP('#5a524a'), Bn = RMP(BONE), Wd = RMP('#6a4a2a'), Mt = RMP('#8a7a68'), Rp = RMP('#8a7048');
  const st = lunge ? 0 : [-1.4, 0, 1.4, 0][f], br = br4(a, 0.5), ln = lunge ? 1.6 : 0;
  limb(g, [[12, 21, 1.4], [12 + st * 0.6 + 0.5, 25.5, 1.1], [12 + st, 29.4, 0.9]], Skd); tube(g, 12 + st, 29.5, 0.9, 13.8 + st, 29.7, 0.6, Skd);
  if (lunge) limb(g, [[9.5 + ln, 11.5, 1.3], [13.5 + ln, 14.5, 1.1], [16 + ln, 15.6, 0.9]], Skd);
  else { limb(g, [[9, 11.5, 1.3], [7.4, 16.5, 1.1], [8, 20.6, 0.9]], Skd); for (const d of [-0.6, 0, 0.6]) tube(g, 8, 20.6, 0.45, 8 + d, 22.2, 0.15, Skd); }
  const hem = i => 24 + [0.8, -0.4, 0.5, -0.6, 0.6][i] + ((a + i) % 2 ? 0.45 : 0);
  poly(g, [[8.2 + ln, 9.2], [17 + ln, 9.2], [18.6 + ln * 0.5, 16], [19.6, hem(0)], [17.4, hem(1) - 1.2], [15.6, hem(2)], [13.6, hem(3) - 1], [11.6, hem(4)], [9.6, hem(1) - 0.8], [7, hem(2)], [7.4 + ln * 0.5, 16]], Rb);
  for (const [x, d] of [[9.6, -0.8], [12, -0.3], [14.4, 0.3], [16.8, 0.9]]) for (let y = 10.4; y <= 23.4; y += 0.35) { const xx = x + ln * 0.5 * (1 - (y - 10) / 14) + d * (y - 10) / 14; epx(g, xx, y, Rb[1]); epx(g, xx + 0.72, y, Rb[3]); } // the robe hangs in folds
  for (const [x, y] of [[10, 12], [15.5, 19], [9, 21]]) { epx(g, x, y, Rb[0]); epx(g, x + 0.7, y, Rb[0]); epx(g, x, y + 0.7, Rb[1]); } // moth holes
  for (let x = 7.8 + ln * 0.5; x <= 18.6 + ln * 0.5; x += 0.35) epx(g, x, 16.2 + Math.sin(x * 2) * 0.15, Rp[2]);
  ball(g, 16 + ln * 0.5, 16.6, 0.8, 0.7, Rp); eline(g, 16 + ln * 0.5, 17, 15.6 + ln * 0.5 + wv(a, 0.3), 19.6, Rp[1]);
  limb(g, [[14.5, 21, 1.5], [14.5 - st * 0.6 + 0.6, 25.5, 1.2], [14.5 - st, 29.4, 1]], Sk); tube(g, 14.5 - st, 29.5, 1, 16.4 - st, 29.7, 0.65, Sk);
  for (let y = 22; y <= 27; y += 1.4) eline(g, 13.6 - st * (y - 21) / 8, y, 15.4 - st * (y - 21) / 8, y + 0.5, Sk[1]); // leg wrappings
  const hx = 13 + ln, hy = 5.8 + br * 0.4;
  tube(g, hx - 2.4, hy - 2.4, 2, hx - 5.6, hy + 1.2 + wv(a, 0.3), 0.4, Rb);
  ball(g, hx, hy, 5, 5.2, Rb);
  oval(g, hx + 1.4, hy + 0.6, 3.2, 3.6, '#0a080c');
  ballR(g, hx + 1.8, hy + 0.6, 2.3, 2.9, 0, Bn, { flat: true });
  oval(g, hx + 1, hy - 0.2, 0.6, 0.8, VOID); oval(g, hx + 2.9, hy - 0.2, 0.55, 0.8, VOID);
  epx(g, hx + 1, hy - 0.1, gl); epx(g, hx + 2.9, hy - 0.1, gl);
  eline(g, hx + 2.3, hy - 2.2, hx + 1.7, hy + 0.5, Bn[0]); eline(g, hx + 1.7, hy + 0.5, hx + 2.5, hy + 2.8, Bn[0]);
  eline(g, hx + 1.1, hy + 2, hx + 2.7, hy + 2.1, Bn[1]);
  if (lunge) {
    tube(g, 6, 15.6, 0.5, 24.4, 15.6, 0.5, Wd); poly(g, [[24, 14.3], [26.8, 15.6], [24, 16.9]], Mt);
    for (const d of [0, 0.8]) eline(g, 22.6 + d, 16, 22.2 + d + wv(a, 0.3), 18.4, pal.top2);
    limb(g, [[16 + ln, 11.4, 1.4], [19 + ln, 14, 1.2], [21 + ln * 0.5, 15.6, 1]], Sk);
  } else {
    tube(g, 20.2, 4.4, 0.5, 20.2, 30, 0.5, Wd); poly(g, [[19, 4.8], [20.2, 0.4], [21.4, 4.8], [20.2, 5.6]], Mt);
    for (const d of [0, 0.8]) eline(g, 20.6 + d * 0.5, 6, 21.4 + d + wv(a + 1, 0.4), 8.8 + d, pal.top2);
    limb(g, [[16, 11.4, 1.4], [18.8, 13.6, 1.2], [20.2, 14.6, 1]], Sk); ball(g, 20.2, 14.8, 1.1, 1, Sk);
  }
  return g;
} };

// ---------- imp: a coal-skinned hopping thing, molten through the cracks, a crown of fire ----------
EN3.imp = { n: 3, draw({ pal, f, a }) {
  const g = BA3.mk(17, 18.6), air = f === 1, by = 11.2 + (air ? -1.4 : 0);
  const Ch = RMP('#4a2418'), Fi = RMP('#ff8a30'), Fh = RMP('#ffd060'), Hn = RMP('#2e1e1a'), hot = '#ffe070', halo = '#ff5010', fl = [0, 1, 0.4, 1.4][a & 3];
  limb(g, [[4, by + 1.6, 0.7], [1.8, by + 0.6, 0.5], [1.2, by - 2, 0.35]], Ch); ball(g, 1.2, by - 2.8 - fl * 0.2, 0.8, 1.1, Fi);
  if (air) { tube(g, 6.4, by + 3, 1, 5.4, by + 4.8, 0.7, Ch); tube(g, 9.8, by + 3, 1, 10.6, by + 4.8, 0.7, Ch); }
  else { tube(g, 6.4, by + 3, 1.1, 6, 17.6, 0.8, Ch); tube(g, 9.8, by + 3, 1.1, 10.2, 17.6, 0.8, Ch); epx(g, 6.9, 17.8, Ch[3]); epx(g, 10.8, 17.8, Ch[3]); }
  for (const [x0, x1, l, r] of [[5.6, 4.2, 4.2, 1.6], [10.4, 11.8, 4.2, 1.6], [8, 8, 6.6, 2.4]]) {
    const s = wv(a + Math.round(x0), 0.45), top = by - 3.4 - l - (x0 === 8 ? fl * 0.4 : 0);
    tube(g, x0, by - 3.4, r, x1 + s, top, 0.2, Fi); tube(g, x0, by - 3, r * 0.5, x1 + s * 0.8, top + l * 0.45, 0.15, Fh, { flat: true }); }
  ball(g, 8, by, 5.2, 4.8, Ch);
  glow(g, [[4.4, by - 1], [5.8, by + 1], [5.2, by + 3.2]], hot, halo, 0.4 + (a & 1) * 0.2);
  glow(g, [[11.6, by + 0.4], [10.6, by + 2.2], [11.6, by + 3.6]], hot, halo, 0.4 + ((a + 1) & 1) * 0.2);
  tube(g, 5.2, by - 3.4, 0.8, 3.6, by - 5.6, 0.2, Hn); tube(g, 10.8, by - 3.4, 0.8, 12.4, by - 5.6, 0.2, Hn);
  oval(g, 7.4, by - 0.8, 0.95, 0.8, hot); oval(g, 10.6, by - 0.8, 0.95, 0.8, hot); epx(g, 7.8, by - 0.8, VOID); epx(g, 11, by - 0.8, VOID);
  oval(g, 9.2, by + 1.9, 2.6, 0.8 + (air ? 0.5 : 0), '#1a0604'); teeth(g, 7.2, by + 1.3, 4, 1.4, 0.8, RMP('#ffe0a0'), 1);
  if (air) { limb(g, [[4.2, by, 0.9], [2.6, by - 2.4, 0.7]], Ch); limb(g, [[11.8, by, 0.9], [14, by - 2.6, 0.7]], Ch); epx(g, 2.2, by - 3.2, BONE); epx(g, 14.4, by - 3.4, BONE); }
  else { limb(g, [[4.2, by + 0.6, 0.9], [3.4, by + 3.4, 0.7]], Ch); limb(g, [[11.8, by + 0.6, 0.9], [13.2, by + 3, 0.7]], Ch); epx(g, 3.2, by + 4.2, BONE); epx(g, 13.6, by + 3.8, BONE); }
  return g;
} };

// ---------- bat: membrane stretched over finger bones, scalloped trailing edge, a pug face with fangs ----------
EN3.bat = { n: 3, draw({ pal, f, a }) {
  const g = BA3.mk(27, 18), wy = [-4.5, 0, 3.6][f], oy = 2.5;
  const base = mixc(mixc(pal.top2, '#6a4030', 0.6), '#000000', 0.3), Mb = RMP(base), Bo = RMP('#4a3a34'), Fr = RMP('#3a2c28'), Bn = RMP(BONE);
  const wing = s => { const X = x => 13.5 + s * x;
    const sh = [X(2), oy + 7.2], wr = [X(7.5), oy + 5.2 + wy * 0.45], t1 = [X(12.8), oy + 3 + wy], t2 = [X(12.4), oy + 8 + wy * 0.7], t3 = [X(8.6), oy + 11 + wy * 0.35], rt = [X(1.6), oy + 10];
    const sc = (p, q, k) => [(p[0] + q[0]) / 2 - s * k, (p[1] + q[1]) / 2 - k * 0.5];
    poly(g, [sh, wr, t1, sc(t1, t2, 1.2), t2, sc(t2, t3, 1.1), t3, sc(t3, rt, 0.8), rt], Mb);
    strokes(g, Math.min(sh[0], t1[0]), 0, Math.max(sh[0], t1[0]), 18, s > 0 ? 0.4 : Math.PI - 0.4, 2, 4, 0.12);
    tube(g, sh[0], sh[1], 0.75, wr[0], wr[1], 0.5, Bo); for (const t of [t1, t2, t3]) tube(g, wr[0], wr[1], 0.4, t[0], t[1], 0.15, Bo);
    tube(g, wr[0], wr[1], 0.4, wr[0] + s * 0.4, wr[1] - 1.2, 0.1, Bn); };
  wing(-1); wing(1);
  ball(g, 13.5, oy + 8.6, 3.4, 3.9, Fr); strokes(g, 10, oy + 5, 17, oy + 12.5, Math.PI / 2, 2, 2, 0.2);
  tube(g, 12.6, oy + 12, 0.4, 12.2, oy + 13.6, 0.2, Bo); tube(g, 14.4, oy + 12, 0.4, 14.8, oy + 13.6, 0.2, Bo);
  const hy = oy + 5.2 + wv(a, 0.2), et = wv(a, 0.3);
  tube(g, 12.2, hy - 1, 0.95, 11 - et, hy - 4.4, 0.2, Fr); tube(g, 14.8, hy - 1, 0.95, 16 + et, hy - 4.4, 0.2, Fr);
  epx(g, 11.8, hy - 2.4, '#8a4a50'); epx(g, 15.2, hy - 2.4, '#8a4a50');
  ball(g, 13.5, hy, 2.6, 2.3, Fr);
  oval(g, 12.5, hy - 0.4, 0.55, 0.55, '#ff6048'); oval(g, 14.6, hy - 0.4, 0.55, 0.55, '#ff6048'); epx(g, 12.3, hy - 0.7, '#ffe0c0'); epx(g, 14.4, hy - 0.7, '#ffe0c0');
  epx(g, 13.2, hy + 0.8, Fr[0]); epx(g, 13.9, hy + 0.8, Fr[0]);
  epx(g, 12.9, hy + 1.8, '#f0e8d8'); epx(g, 14.2, hy + 1.8, '#f0e8d8'); if (a & 1) epx(g, 13.5, hy + 1.8, '#3a0a10');
  return g;
} };

// ---------- shade: a hooded wraith of smoke and rags, two cold eyes, a long hand reaching for you ----------
EN3.shade = { n: 4, draw({ pal, f, a }) {
  const g = BA3.mk(21, 29), w = Math.sin(f / 4 * Math.PI * 2) * 1.5, Rb = RMP('#2c2046'), Rbd = RMP('#1a1230'), Cl = RMP('#3e3062'), Fg = RMP('#b8b0c8'), ey = '#e8dcff', halo = '#8a6ad8';
  for (const [x, l, ph] of [[6, 26.6, 0], [9, 28.2, 1], [12, 27.4, 2], [15, 26.2, 3]]) tube(g, x, 19, 1.6, x + Math.sin((f + ph) / 4 * Math.PI * 2) * 1.6, l, 0.2, Rbd);
  limb(g, [[13, 10.5, 1.1], [16.4, 13.2, 0.9], [18, 16.4 + w * 0.3, 0.7]], Rbd);
  for (const ang of [0.5, 1, 1.5]) tube(g, 18, 16.4 + w * 0.3, 0.35, 18 + Math.cos(ang) * 2.4, 16.4 + w * 0.3 + Math.sin(ang) * 2.4, 0.1, Fg, { I: -0.3 });
  poly(g, [[5.4, 8], [14.6, 8], [17 + w * 0.5, 20], [14.5, 22], [11, 21], [7.5, 22.5], [3.6 - w * 0.5, 20]], Rb);
  for (const [x, d] of [[7.2, -1.2], [9.6, -0.4], [12, 0.4], [14.2, 1.1]]) for (let y = 10; y <= 20.6; y += 0.35) { const xx = x + d * (y - 10) / 10; epx(g, xx, y, Rb[0]); epx(g, xx + 0.72, y, Rb[3]); } // folds in the rags
  glow(g, [[9.4, 13.6], [9.4, 13.6]], '#c8b8ff', halo, 0.25 + ((a + 1) & 3) * 0.1);
  tube(g, 8.6, 3.2, 2.2, 6.4 - w * 0.3, 0.6, 0.3, Rb);
  ball(g, 10, 6.6, 5.4, 5.6, Rb);
  oval(g, 10.9, 7.4, 3.4, 4, '#050308');
  oval(g, 9.6, 7, 0.7, 1, ey); oval(g, 12.4, 7, 0.7, 1, ey);
  glow(g, [[9.6, 7], [9.6, 7.4]], ey, halo, 0.35 + (a & 1) * 0.2); glow(g, [[12.4, 7], [12.4, 7.4]], ey, halo, 0.35 + (a & 1) * 0.2);
  limb(g, [[8.5, 11, 1.2], [12.5, 14.5, 1], [15.4, 16 + w * 0.4, 0.8]], Cl);
  for (const ang of [-0.3, 0.2, 0.7, 1.2]) tube(g, 15.4, 16 + w * 0.4, 0.4, 15.4 + Math.cos(ang) * 3, 16 + w * 0.4 + Math.sin(ang) * 3, 0.12, Fg);
  for (let i = 0; i < 3; i++) epx(g, 5 + i * 4.5, 8 - ((a * 1.2 + i * 2) % 5), Cl[3]);
  return g;
} };
}

// ---------- hooking it into the game ----------
{
  // bigger bodies to match the bigger art
  for (const k in EN_STATS) { const S = EN_STATS[k]; if (EN3[k] && !S._big) { S.w = Math.round(S.w * 1.3); S.h = Math.round(S.h * 1.3); S._big = 1; } }
  const cache = new Map(), sets = new Map();
  const sprite = (kind, region, f, a) => {
    const key = kind + ':' + region + ':' + f + ':' + a; let s = cache.get(key); if (s) return s;
    const g = EN3[kind].draw({ pal: REGIONS[region] || REGIONS[0], f, a, region }); if (!EN3[kind].native) BA3.finish(g);
    const c = g.outline(OUTLINE).toCanvas(); s = { c, fl: null }; cache.set(key, s); return s;
  };
  const lazy = (kind, region, f, a) => ({ get c() { return sprite(kind, region, f, a).c; }, get flash() { const s = sprite(kind, region, f, a); return s.fl || (s.fl = whiteFlash(s.c)); } });
  const oSpr = Enemy.prototype.sprites;
  Enemy.prototype.sprites = function () {
    const d = EN3[this.kind]; if (!d || this.isBoss) return oSpr.call(this);
    const region = G.room ? G.room.region : 0, a = Math.floor(((G.frame || 0) + this.uid * 5) / 8) & 3, key = this.kind + ':' + region + ':' + a;
    let arr = sets.get(key); if (!arr) { arr = []; for (let f = 0; f < d.n; f++) arr.push(lazy(this.kind, region, f, a)); sets.set(key, arr); }
    // draw one upcoming pose ahead of time so a new pose never stutters
    const w = this._warm = ((this._warm || 0) + 1) % (d.n * 4); sprite(this.kind, region, w >> 2, w & 3);
    return arr;
  };
}
