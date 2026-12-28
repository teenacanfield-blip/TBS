// ===== Boss art, fourth pass: every boss redrawn in the same spirit as the regular enemies =====
// Chunky, readable shapes with a lot of character: big burning eyes, wide toothy grins, crouched and leaning poses,
// strong colours, and a bright rim of light around each silhouette so it pops off the dark rooms.
// Bosses that share a body look clearly different in each region. Same toolkit as before (BA3); bosses face left.
'use strict';
{
const BONE = '#d8ceb4';
const { ball, ballR, tube, limb, poly, oval, glow, teeth, strokes, hand } = BA3, bpx = BA3.px, brect = BA3.rect, bline = BA3.line, mix = BA3.mix;
const DARK = h => RMP(mix(h, '#000000', 0.42));

// ---------- shared pieces ----------
// a rim of light down the top and left edges of the whole silhouette (the art's g.rim colour), so a boss pops off the dark
{ const of = BA3.finish; BA3.finish = g => {
  if (g.rim) { const out = []; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const c = g.get(x, y); if (!c) continue;
      const e1 = !g.get(x - 1, y) || !g.get(x, y - 1), e2 = !g.get(x - 2, y) || !g.get(x, y - 2); if (e1) out.push([x, y, mix(c, g.rim, 0.6)]); else if (e2) out.push([x, y, mix(c, g.rim, 0.25)]); }
    for (const [x, y, c] of out) g.d[y * g.w + x] = c; }
  return of(g); }; }
// a burning eye in a dark socket, with a hot white core
const eye = (g, x, y, rx, ry, col) => { oval(g, x, y, rx + 0.8, ry + 0.7, '#0a0408'); oval(g, x, y, rx, ry, col); oval(g, x - rx * 0.15, y - ry * 0.1, Math.max(0.5, rx * 0.45), Math.max(0.5, ry * 0.45), '#ffffff'); };
// an angry brow bar across the top of an eye; d is which way it slopes (down towards the nose)
const brow = (g, x, y, rx, d, R, r = 0.9) => tube(g, x - rx - 0.8, y - 1.6 - d * 0.9, r, x + rx + 0.8, y - 1.6 + d * 0.9, r, R);
// a wide crescent grin, corners turned up, full of fangs; hot lights the inside instead of dark
const grin = (g, mx, my, hw, h, curve, T, n, hot) => {
  const inner = hot || '#140206', deep = hot ? mix(hot, '#ffffff', 0.35) : '#3a0a0c';
  for (let x = -hw; x <= hw; x += 0.35) { const t = x / hw, top = my - curve * t * t, bot = top + h * (1 - t * t) + 0.5; for (let y = top; y <= bot; y += 0.35) bpx(g, mx + x, y, y > top + (bot - top) * 0.45 && Math.abs(t) < 0.6 ? deep : inner); }
  for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * 2 - 1, x = mx + t * hw * 0.94, top = my - curve * t * t, hh = h * (1 - t * t) + 0.5, L = Math.max(0.9, hh * 0.5);
    tube(g, x, top - 0.2, 0.7, x, top + L, 0.12, T); if (i < n - 1) { const t2 = ((i + 1) / n) * 2 - 1, x2 = mx + t2 * hw * 0.94, b2 = my - curve * t2 * t2 + h * (1 - t2 * t2) + 0.5; tube(g, x2, b2 + 0.2, 0.6, x2, b2 - Math.max(0.8, h * (1 - t2 * t2) * 0.4), 0.12, T); } }
};
// a blade-shaped feather, shard or fin with a notched trailing edge; returns where its tip ends
const blade = (g, x0, y0, ang, len, w, R, notch = true, taper = 0.8) => { const ca = Math.cos(ang), sa = Math.sin(ang), px = -sa, py = ca, P = [], n = 6;
  for (let i = 0; i <= n; i++) { const t = i / n, ww = w * (1 - t * taper); P.push([x0 + ca * len * t + px * ww, y0 + sa * len * t + py * ww]); }
  P.push([x0 + ca * (len + 2.5), y0 + sa * (len + 2.5)]);
  for (let i = n; i >= 0; i--) { const t = i / n, ww = w * (1 - t * taper) * (notch && i % 2 ? 0.55 : 1); P.push([x0 + ca * len * t - px * ww, y0 + sa * len * t - py * ww]); }
  poly(g, P, R, { band: () => 2 }); bline(g, x0, y0, x0 + ca * len * 0.85, y0 + sa * len * 0.85, R[1]); return [x0 + ca * (len + 2.5), y0 + sa * (len + 2.5)]; };
// an ice or crystal shard, lit on one face
const shard = (g, x, y, h, lean, R, w = 3) => { const tip = [x + lean, y - h]; poly(g, [[x - w, y], tip, [x, y]], R, { band: () => 3 }); poly(g, [[x, y], tip, [x + w, y]], R, { band: () => 1 }); bline(g, x, y, tip[0], tip[1] + 1, R[4]); };
// little sparks or flakes drifting up (or down, with dir 1)
const motes = (g, x0, x1, y0, n, f, cols, dir = -1) => { for (let k = 0; k < n; k++) { const t = (f * 3 + k * 7) % 20; bpx(g, x0 + ((k * 37) % 100) / 100 * (x1 - x0) + Math.sin(t / 3 + k), y0 + dir * t * 1.4, cols[k % cols.length]); } };
const heatOf = f => 0.45 + [0, 0.15, 0.3, 0.15][f];
// a sickle-shaped arc of metal: centre, radius, from angle a0 to a1, thick at the start
const arc = (g, cx, cy, r, a0, a1, w0, w1, R, o) => { const n = 10; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, A = a0 + (a1 - a0) * t0, B = a0 + (a1 - a0) * t1; tube(g, cx + Math.cos(A) * r, cy + Math.sin(A) * r, w0 + (w1 - w0) * t0, cx + Math.cos(B) * r, cy + Math.sin(B) * r, w0 + (w1 - w0) * t1, R, o); } };

// ---------- 1 / 17: the Tolling Dead and the Furnace Knell. A long-armed ghoul crawling on all fours with a great cracked bell for a head;
// it grins out from under the rim, and the clapper hangs out of its mouth like a tongue ----------
BOSS_ART2.bell = ({ E, pose, P2, region, f }) => {
  const forge = region === 7 || region === 4, g = BA3.mk(88, 76); g.rim = forge ? '#ff9a5a' : '#ffe8a8';
  const c = forge ? { metal: '#4a4554', skin: '#3e2a30', claw: '#d0bca0', eye: '#ffb040', hot: '#ffd070', halo: '#ff3a10' } : { metal: '#b8823c', skin: '#7c8e6e', claw: '#e8dcc0', eye: '#ffe86a', hot: '#ffe8a0', halo: '#ffa040' };
  const M = RMP(c.metal), S = RMP(c.skin), Sd = DARK(c.skin), Cw = RMP(c.claw), Bn = RMP(BONE), heat = heatOf(f);
  const br = [0, 0.5, 1, 0.5][f] + (pose === 1 ? 0.5 : 0), raise = pose === 2, slam = pose === 3, curl = pose === 4, by = br + (slam ? 3 : 0);
  const bx = curl ? 46 : 24, bt = curl ? 30 : 4 + by;
  if (!curl) {
    limb(g, [[62, 46 + by, 5], [70, 58, 3.4], [66, 72, 2.4]], Sd); for (let k = -1; k <= 1; k++) tube(g, 66, 72, 0.9, 63 + k * 2.4, 74.5, 0.3, Cw);
    limb(g, [[42, 40 + by, 3.6], [46, 56, 2.6], [44, 72, 2]], Sd); for (let k = -1; k <= 1; k++) tube(g, 44, 72, 0.8, 41 + k * 2.2, 74.5, 0.3, Cw);
    ball(g, 54, 36 + by, 21, 13, S); ball(g, 68, 42 + by, 11, 10, S);
    for (let i = 0; i < 4; i++) { bline(g, 46 + i * 6, 34 + by, 44 + i * 6, 45 + by, S[1]); bline(g, 46.6 + i * 6, 34 + by, 44.6 + i * 6, 45 + by, S[3]); }
    for (let i = 0; i < 7; i++) { const x = 36 + i * 6, y = 23.5 + by + Math.abs(i - 3) * 1.1; ball(g, x, y, 2.4, 2.2, Bn); tube(g, x, y - 1, 0.9, x + 1.5, y - 4.5, 0.2, Bn); }
    ball(g, 72, 47 + by, 9, 10, S); limb(g, [[74, 54 + by, 5], [82, 63, 3.2], [78, 72, 2.6]], S); for (let k = -1; k <= 1; k++) tube(g, 78, 72, 1, 74 + k * 2.8, 75, 0.35, Cw);
    if (forge) {
      for (let t = 0; t <= 1; t += 0.05) { const x = 40 + t * 34, y = 28 + by + t * 18 + Math.sin(t * 7) * 1.4; ball(g, x, y, (t * 20 | 0) % 2 ? 1.3 : 0.9, (t * 20 | 0) % 2 ? 0.9 : 1.3, RMP('#6a6470'), { metal: true }); }
      glow(g, [[52, 32 + by], [56, 38 + by], [54, 44 + by]], c.hot, c.halo, heat); glow(g, [[66, 40 + by], [70, 46 + by]], c.hot, c.halo, heat);
    } else for (const [x, y] of [[50, 30], [62, 34], [70, 40]]) { ball(g, x, y + by, 2, 1.4, RMP('#5a8a3a'), { flat: true }); bpx(g, x - 0.6, y + by - 0.8, '#9ad060'); }
  } else {
    ball(g, 46, 64, 20, 8, Sd);
    for (const [x, d] of [[30, -1], [34, -1], [58, 1], [62, 1]]) tube(g, x, 66, 1.6, x + d * 4, 73, 0.4, Cw);
  }
  // ---- the bell
  const B = (x, y) => [bx + x, bt + y], bh = curl ? 32 : 28, bw = curl ? 18 : 15;
  ball(g, ...B(0, 3), 4, 3, M, { metal: true }); oval(g, ...B(0, 3), 1.8, 1.3, '#140c08');
  ball(g, ...B(0, 13), bw - 5, 9, M, { metal: true });
  poly(g, [B(-(bw - 5), 12), B(bw - 5, 12), B(bw - 1, bh - 4), B(bw + 1, bh), B(-(bw + 1), bh), B(-(bw - 1), bh - 4)], M);
  for (let y = 14; y < bh; y += 0.5) { const w = (bw - 5) + (y - 14) / (bh - 14) * 6; bpx(g, bx - w + 1.2, bt + y, M[3]); bpx(g, bx - w + 2, bt + y, M[4]); bpx(g, bx + w - 1.5, bt + y, M[1]); }
  for (const y of [17, bh - 6]) { const w = (bw - 5) + (y - 14) / (bh - 14) * 6; bline(g, bx - w, bt + y, bx + w, bt + y, M[0]); bline(g, bx - w, bt + y + 0.7, bx + w, bt + y + 0.7, M[3]); }
  tube(g, ...B(-(bw + 2), bh), 2, ...B(bw + 2, bh), 2, M, { metal: true });
  if (forge) { for (const s of [-1, 1]) { brect(g, bx + s * 7 - 2, bt + 20, 4, 3, '#140808'); glow(g, [[bx + s * 7 - 1.5, bt + 21.5], [bx + s * 7 + 1.5, bt + 21.5]], c.hot, c.halo, heat); }
    glow(g, [B(4, 6), B(2, 13), B(6, 19), B(4, bh - 2)], c.hot, c.halo, heat); for (let k = 0; k < 3; k++) { const t = (f + k * 1.3) % 4; ball(g, bx - 1 + k * 1.5, bt - 1 - t * 1.8, 1.4 + t * 0.4, 1.1 + t * 0.3, RMP('#4a4048'), { flat: true }); }
  } else { glow(g, [B(4, 6), B(2, 13), B(6, 19)], '#2a1a0c', c.halo, P2 ? heat : 0.05);
    for (const [x, y] of [[-9, 19], [-3, 19], [8, 19], [11, bh - 5]]) for (let k = 0; k < 4 + (x & 3); k += 0.5) bpx(g, bx + x, bt + y + 1 + k, k % 2 ? '#3a8a6a' : '#5ac090');
    for (const [x, y, h] of [[-5, 6, 4], [4, 5, 5], [0, 3.5, 3]]) { const X = bx + x, Y = bt + y; brect(g, X - 0.8, Y - h, 1.6, h, '#e8dcc0'); bpx(g, X - 0.8, Y - h, '#fff4e0'); bpx(g, X + 0.6, Y - 0.6, '#c8b898');
      bpx(g, X, Y - h - 1, '#ffe080'); bpx(g, X + (f % 2 ? 0.6 : -0.6), Y - h - 2, '#ffb040'); if (f % 3 === 0) bpx(g, X, Y - h - 3, '#ff8a20'); } }
  // ---- under the rim: two burning eyes, a grin, and the clapper hanging out like a tongue
  const fy = bt + bh + 2.6; oval(g, bx, fy - 0.6, bw + 0.5, 3.4, '#0a0406');
  eye(g, bx - 6, fy - 1, 2.2, 1.4, c.eye); eye(g, bx + 4, fy - 1, 2.2, 1.4, c.eye);
  if (!curl) { grin(g, bx - 1, fy + 2.4, 9, 3.6, 1.8, Cw, 8); const sw = [0, 1, 0, -1][f];
    bline(g, bx - 1, fy + 4, bx - 1 + sw, fy + 10, '#2a2420'); ball(g, bx - 1 + sw, fy + 12, 2.6, 2.8, M, { metal: true }); bpx(g, bx - 2 + sw, fy + 11, M[4]); }
  // ---- the near arm: long, knotted, ending in a claw like a rake
  if (!curl) { const sh = [38, 37 + by], el = raise ? [30, 18] : slam ? [24, 50 + by] : [30, 52 + by], hd = raise ? [20, 4] : slam ? [8, 68] : [20, 68];
    limb(g, [[...sh, 5], [...el, 3.4]], S); ballR(g, (sh[0] + el[0]) / 2, (sh[1] + el[1]) / 2, 5, 3.4, Math.atan2(el[1] - sh[1], el[0] - sh[0]), S, { I: 0.12 }); ball(g, el[0], el[1], 3.4, 3.2, S);
    tube(g, el[0], el[1], 1, el[0] + 4, el[1] + (raise ? 3 : -2), 0.25, Bn); limb(g, [[...el, 3.2], [...hd, 2.4]], S);
    hand(g, hd[0], hd[1], raise ? -Math.PI / 2 - 0.3 : slam ? Math.PI / 2 + 0.6 : Math.PI / 2 + 0.25, S, Cw, 7, 4, 1.1);
    if (forge && P2) glow(g, [el, [(el[0] + hd[0]) / 2, (el[1] + hd[1]) / 2]], c.hot, c.halo, heat); }
  if (P2) motes(g, bx - 10, bx + 30, bt + 8, 5, f, forge ? ['#ffb040', '#ff5a20'] : ['#ffe080', '#b8f0c0']);
  return g;
};

// ---------- 2 / 11: Mawmother and Rotgullet. A bloated bog-toad with a grin from ear to ear; the diggers she swallowed press out against her belly ----------
BOSS_ART2.toad = ({ E, pose, region, P2, f }) => {
  const rot = region === 2, g = BA3.mk(92, 64); g.rim = rot ? '#e6c8ff' : '#f0ffb0';
  const c = rot ? { skin: '#6c4c86', belly: '#b8a4b0', spot: '#46305e', gland: '#b6e04a', wart: '#86689c', eye: '#c8ff5a' } : { skin: '#5e8a34', belly: '#e2c98a', spot: '#3a5a1c', gland: '#e0b030', wart: '#7aa848', eye: '#ffd84a' };
  const Kk = RMP(c.skin), Bl = RMP(c.belly), Bn = RMP(BONE), Sp = RMP(c.spot), Wt = RMP(c.wart), Kd = DARK(c.skin);
  const br = [0, 0.6, 1.2, 0.6][f] + (pose === 1 ? 0.6 : 0), crouch = pose === 2, air = pose === 3, open = pose === 4;
  const cx = 52, cy = crouch ? 42 : air ? 34 : 39 - br * 0.4, rx = crouch ? 36 : air ? 30 : 33 + br * 0.4, ry = crouch ? 17 : air ? 21 : 19;
  const inBody = (x, y) => ((x - cx) / (rx + 0.4)) ** 2 + ((y - cy) / (ry + 0.4)) ** 2 <= 1;
  if (!air) { limb(g, [[66, cy + 8, 5], [72, 59, 3.2]], Kd); for (let k = -1; k <= 1; k++) tube(g, 72, 59, 1, 72 + k * 2.6, 62, 0.5, Kd); }
  if (air) limb(g, [[72, cy + 8, 7], [80, cy + 16, 4.5], [76, 62, 3]], Kk);
  else { ball(g, 74, cy + 8, 12, 10.5, Kk); ballR(g, 72, cy + 5, 6, 3.6, -0.4, Kk, { I: 0.15 }); limb(g, [[80, cy + 13, 5], [86, 59.5, 3]], Kk); for (let k = -1; k <= 1; k++) tube(g, 86, 59.5, 1.2, 86 + k * 3 + 1, 62.5, 0.5, Kk); }
  ball(g, cx, cy, rx, ry, Kk);
  for (const [x, y, r] of [[62, -15, 9], [76, -8, 8], [48, -17, 7]]) ball(g, x, cy + y * ry / 19, r, r * 0.75, Kk);
  ball(g, cx + 6, cy + ry - 4, rx * 0.8, 7, Kk, { I: -0.15 });
  const inB = (x, y) => inBody(x, y) || ((x - cx - 6) / (rx * 0.8)) ** 2 + ((y - cy - ry + 4) / 7) ** 2 <= 1;
  ball(g, cx - 4, cy + 9, rx * 0.66, ry * 0.62, Bl, { clip: inB, flat: true });
  const press = (x, y, ang) => { ball(g, x, y, 2.6, 2.2, Bl, { I: 0.35 }); for (let i = 0; i < 4; i++) { const a = ang + (i - 1.5) * 0.32; tube(g, x + Math.cos(a) * 2, y + Math.sin(a) * 2, 0.8, x + Math.cos(a) * 6, y + Math.sin(a) * 6, 0.6, Bl, { I: 0.3 }); } };
  press(cx - 10, cy + 8 - br * 0.3, -2.2); press(cx + 10, cy + 10 + br * 0.3, -1.1);
  { const fx = cx + 1, fy = cy + 14; ball(g, fx, fy, 3.6, 4.2, Bl, { I: 0.3 }); oval(g, fx - 1.4, fy - 1, 0.8, 0.9, Bl[0]); oval(g, fx + 1.4, fy - 1, 0.8, 0.9, Bl[0]); oval(g, fx, fy + 2, 1, 1.3 + (f % 2) * 0.3, Bl[0]); }
  for (let i = 0; i < 4; i++) for (let x = -14; x <= 12; x += 0.5) if (inB(cx - 4 + x, cy + 3 + i * 4)) bpx(g, cx - 4 + x, cy + 3 + i * 4 + Math.abs(x) / 10, Bl[1]);
  if (rot) { const hx = cx + 14, hy = cy + 3; oval(g, hx, hy, 7, 5.5, '#0c0608'); for (let i = 0; i < 4; i++) { const x = hx - 5 + i * 3.4; tube(g, x, hy - 4.6, 0.7, x + 1, hy + 4.6, 0.7, Bn); }
    for (let a = 0; a < Math.PI * 2; a += 0.3) bpx(g, hx + Math.cos(a) * 7.5, hy + Math.sin(a) * 6, a % 0.9 < 0.3 ? '#7a1a20' : Kd[1]);
    for (let k = 0; k < 5; k++) { const t = f * 0.8 + k * 1.7; bpx(g, hx + Math.cos(t) * (10 + k), hy - 14 + Math.sin(t * 1.3) * 4, '#141010'); } }
  for (const [x, y, r] of [[58, -12, 4], [72, -6, 3.5], [46, -15, 2.5], [66, 2, 3], [80, -1, 2.5], [54, -4, 2.2]]) { const yy = cy + y * ry / 19; if (inBody(x, yy)) oval(g, x, yy, r, r * 0.7, Sp[2], inBody); }
  for (const [x, y, r] of [[60, -16, 1.8], [70, -9, 2.4], [52, -18, 1.3], [79, -4, 1.6], [64, -5, 1.4], [75, 2, 1.3], [57, -8, 1.1], [83, -8, 1.2]]) { const yy = cy + y * ry / 19; ball(g, x, yy, r + 0.4, r, Wt); bpx(g, x - r * 0.4, yy - r * 0.4, Wt[4]); }
  for (const [x, y] of [[66, -13], [74, -3]]) { const yy = cy + y * ry / 19; ball(g, x, yy, 1.6, 1.4, RMP(c.gland), { I: 0.2 }); if (f % 2) bline(g, x, yy + 1.5, x, yy + 3.5, c.gland); }
  strokes(g, cx - 30, cy - ry - 8, cx + rx, cy + 2, 0.15, 3, 6, 0.12, inBody);
  tube(g, 64, cy - ry - 12, 1, 60, cy - ry + 4, 1, RMP('#6a4a2a')); poly(g, [[56, cy - ry - 13], [66, cy - ry - 15], [73, cy - ry - 10], [67, cy - ry - 12], [57, cy - ry - 11]], RMP('#6a4c3a'));
  // great bulging eyes with slit pupils, under angry lids
  for (const [ex, ey, s, d] of [[22, cy - ry + 4, 6, 1], [37, cy - ry - 1, 5.6, -1]]) { ball(g, ex, ey, s + 1, s, Kk); ball(g, ex - 0.4, ey + 0.6, s - 1.6, s - 2, RMP(c.eye), { I: 0.25 }); oval(g, ex - 0.4, ey + 0.6, 0.7, s - 2.6, '#100808'); bpx(g, ex - 2, ey - 1, '#ffffff'); bpx(g, ex - 1.4, ey - 1, '#ffffff');
    ballR(g, ex, ey - s * 0.55, s * 1.05, 2, d * 0.28, Kk, { I: 0.25 }); }
  const mx0 = cx - rx + 2, my = cy + 2;
  if (open) {
    const top = my - 7, bot = my + 11; for (let x = mx0 - 2; x < cx + 4; x += 0.5) { const t = (x - mx0) / (cx + 4 - mx0), a = top + t * 4, b = bot - t * 8; for (let y = a; y <= b; y += 0.5) bpx(g, x, y, y < a + 2 ? '#5a0c16' : y > b - 2 ? '#3a060c' : '#1a0204'); }
    teeth(g, mx0, top + 1, 8, 3.6, 3.4, Bn, 1); teeth(g, mx0 + 1.5, bot - 1, 7, 3.8, 2.6, Bn, -1);
    oval(g, mx0 + 14, my + 2, 2, 2.4, Bl[0]); oval(g, mx0 + 13.4, my + 1.4, 0.6, 0.6, '#e8d8b0');
    const tw = [0, 2, 4, 2][f]; limb(g, [[mx0 + 14, my + 4, 3], [mx0 + 2, my + 7, 3], [mx0 - 9, my + 3 - tw * 0.5, 3.4]], RMP('#d04a6a')); bline(g, mx0 + 12, my + 4, mx0 - 7, my + 4 - tw * 0.4, '#902038');
    if (f % 2) { bline(g, mx0 + 6, bot - 1, mx0 + 6, bot + 4 + f, '#c8e0a0'); bpx(g, mx0 + 6, bot + 5 + f, '#e8ffd0'); }
  } else { grin(g, mx0 + 15, my, 15, 4.2, 3.2, Bn, 11); if (f % 2) bline(g, mx0 + 4, my + 3, mx0 + 4, my + 7, '#c8d8a0'); }
  const px0 = cx - 18, py0 = cy + 12; ball(g, px0, py0 + br * 0.4, 8 + br, 5 + br * 0.7, Bl, { I: -0.05 });
  for (const [a, b] of [[-5, -1], [-1, 2], [3, 1]]) bline(g, px0 + a, py0 - 2, px0 + b, py0 + 3 + br * 0.5, mix(c.belly, '#9a2a40', 0.45));
  if (!air) { limb(g, [[30, cy + 10, 4.4], [26, 58, 3]], Kk); for (let k = -1.5; k <= 1.5; k++) { tube(g, 26, 58, 1.1, 26 + k * 3.2 - 1.5, 61.5, 0.5, Kk); bpx(g, 26 + k * 3.2 - 2, 62.2, Bn[3]); } poly(g, [[21, 61], [26, 58], [31, 61]], Kd); }
  else limb(g, [[30, cy + 10, 4], [22, cy + 22, 2.6]], Kk);
  if (P2) for (const [x, y] of [[58, cy - 8], [68, cy - 2], [62, cy + 2]]) glow(g, [[x, y], [x + 2, y + 1]], '#ffb060', '#ff3a20', 0.5 + (f % 2) * 0.2);
  return g;
};

// ---------- 3: the Lightdrinker. A great furry moth; the eyes on her wings are real and follow you, her own eyes are black glass ----------
BOSS_ART2.moth = ({ E, pose, P2, region, f }) => {
  const g = BA3.mk(110, 80), cx = 55; g.rim = '#ffd8f4';
  const W = RMP('#80407a'), Wd = RMP('#4c2250'), Rg = RMP('#f0b43a'), Fu = RMP('#ead2a4'), Fd = RMP('#b0885c'), Pb = RMP('#d04a72');
  const wy = [-10, -3, 7, -3][pose % 4], bob = [0, 0.5, 1, 0.5][f];
  for (const s of [-1, 1]) { const X = x => cx + s * x;
    poly(g, [[X(6), 40 + bob], [X(28), 40 + wy * 0.4], [X(36), 52 + wy * 0.2], [X(30), 62], [X(24), 78], [X(19), 64], [X(8), 54 + bob]], Wd, { band: () => 2 });
    ball(g, X(24), 50 + wy * 0.25, 4, 3.4, Rg, { flat: true }); oval(g, X(24), 50 + wy * 0.25, 2.2, 1.8, '#1a0814');
    const FW = [[X(6), 30 + bob], [X(18), 12 + wy], [X(34), 4 + wy], [X(50), 6 + wy], [X(56), 16 + wy * 0.8], [X(52), 32 + wy * 0.6], [X(42), 42 + wy * 0.3], [X(8), 44 + bob]];
    poly(g, FW, W, { band: (x, y) => y < 18 + wy ? 3 : 2 });
    for (let i = 2; i < 6; i++) { const a = FW[i], b = FW[i + 1]; for (let u = 0; u < 1; u += 0.12) ball(g, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 1.3, 1.3, Fu, { flat: true }); }
    for (const [ex, ey, k] of [[18, 12, 1], [34, 5, 1], [50, 8, 1], [54, 22, 0.7], [44, 38, 0.4]]) bline(g, X(9), 36 + bob, X(ex), ey + wy * k, Wd[1]);
    const ex = X(33), ey = 22 + wy * 0.75; ball(g, ex, ey, 8.4, 7.4, Rg, { flat: true, I: 0.1 }); oval(g, ex, ey, 6.4, 5.4, '#2a0e22'); oval(g, ex, ey, 4.8, 3.8, '#f2e6d2');
    oval(g, ex, ey, 2, 2, '#3a0a14'); bpx(g, ex - 1, ey - 1, '#ffffff'); E(ex, ey, 3, 'w');
    for (let a = 0; a < Math.PI * 2; a += 0.6) bpx(g, ex + Math.cos(a) * 9.6, ey + Math.sin(a) * 8.4, Wd[0]);
    if (P2) for (const a of [0.3, 1.9, 3.6, 5]) bline(g, ex + Math.cos(a) * 3.6, ey + Math.sin(a) * 2.8, ex + Math.cos(a) * 5.6, ey + Math.sin(a) * 4.6, '#c81830');
  }
  for (let i = 0; i < 6; i++) ball(g, cx, 44 + i * 4.2 + bob, 6.6 - i * 0.8, 3, i % 2 ? Wd : Fu);
  tube(g, cx, 68 + bob, 1, cx, 72 + bob, 0.2, RMP('#2a1020'));
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) limb(g, [[cx + s * 4, 34 + k * 3 + bob, 0.8], [cx + s * (9 + k), 40 + k * 3 + bob, 0.7], [cx + s * (8 + k), 46 + k * 3 + bob, 0.4]], RMP('#3a1a30'));
  ball(g, cx, 34 + bob, 9, 8.5, Fu); strokes(g, cx - 9, 26 + bob, cx + 9, 43 + bob, Math.PI / 2, 2, 3, 0.18);
  for (let a = Math.PI * 0.85; a <= Math.PI * 2.15; a += 0.28) ball(g, cx + Math.cos(a) * 8, 29 + bob + Math.sin(a) * 3, 2.6, 2.2, Fu, { I: 0.15 });
  ball(g, cx, 22 + bob, 6.4, 5.4, Fu);
  for (const s of [-1, 1]) { ball(g, cx + s * 4, 21.6 + bob, 3.6, 4, RMP('#2c1236'), { I: 0.1 }); bpx(g, cx + s * 4 - 1.2, 20 + bob, '#ffffff'); bpx(g, cx + s * 4 - 0.6, 19.4 + bob, '#d8b8ff'); if (P2) glow(g, [[cx + s * 4, 23 + bob], [cx + s * 4, 24 + bob]], '#ffd0ff', '#c040ff', 0.5); }
  for (const s of [-1, 1]) { const pts = [[cx + s * 2, 17 + bob], [cx + s * 6, 10 + bob], [cx + s * 13, 4 + bob], [cx + s * 18, 4 + bob]];
    for (let i = 0; i < 3; i++) tube(g, ...pts[i], 0.7, ...pts[i + 1], 0.5, Fd);
    for (let i = 0; i < 3; i++) for (let t = 0.2; t < 1; t += 0.3) { const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t; bline(g, x, y, x + s * 1.2, y - 2.2, Fd[3]); bline(g, x, y, x - s * 0.6, y + 2, Fd[2]); } }
  { let px = cx + 4, py = 31 + bob; for (let t = 0; t < 4.2 * Math.PI; t += 0.3) { const r = Math.max(0.6, 3.8 - t * 0.24), nx = cx + 0.5 + Math.cos(t) * r, ny = 31 + bob + Math.sin(t) * r; tube(g, px, py, 0.6, nx, ny, 0.6, Pb); px = nx; py = ny; } }
  motes(g, cx - 40, cx + 40, 50, 7, f, ['#f0c860', '#ffe8a0', '#e0a8e0'], 1);
  return g;
};

// ---------- 4 / 19: the Antlered Hollow and the First Fallen. A hulking beast that knuckle-walks on long arms, with a deer skull for a face
// and antlers hung with the skulls of what it hunted (frozen), or tangled through a fallen king's crown (purple and gold) ----------
BOSS_ART2.stag = ({ E, pose, P2, region, f }) => {
  const king = region === 4, g = BA3.mk(76, 94); g.rim = king ? '#ffbc80' : '#d4f4ff';
  const c = king ? { fur: '#4a3654', cloak: '#62307a', trim: '#e6b44a', antler: '#76604e', eye: '#ffa040', claw: '#dccaa8' } : { fur: '#a4b2c2', cloak: '#4a5a6e', trim: '#dcecf4', antler: '#e6dcc6', eye: '#6ae8ff', claw: '#ece4d4' };
  const Fu = RMP(c.fur), Fd = DARK(c.fur), Ck = RMP(c.cloak), A = RMP(c.antler), Bn = RMP(BONE), Cw = RMP(c.claw), Tr = RMP(c.trim);
  const wind = pose === 1, lunge = pose === 2, air = pose === 3, lean = lunge ? 7 : wind ? -3 : 0, sx = y => -lean * (76 - y) / 76, by = [0, 0.4, 0.8, 0.4][f], sw = [0, 0.7, 1.4, 0.7][f];
  // the far leg
  if (air) limb(g, [[48, 60, 4], [56, 68, 3], [50, 76, 2]], Fd); else { limb(g, [[48, 60, 4.4], [54, 72, 3.2], [46, 82, 2.4], [50, 91, 2]], Fd); ball(g, 50, 91.5, 2.6, 1.4, RMP('#2a2024')); }
  // the cloak of hides over its back
  poly(g, [[34 + sx(24), 22 + by], [58 + sx(28), 26 + by], [68, 62], [64 + sw, 76], [58, 70], [52 + sw * 0.6, 78], [46, 70], [40, 74]], Ck, { band: (x, y) => x > 58 ? 1 : 2 });
  for (const x of [44, 52, 60]) for (let y = 32; y < 72; y += 0.5) { const xx = x + (y - 32) * 0.15 + (y > 62 ? sw * (y - 62) / 10 : 0); if (g.get(Math.round(xx * BK), Math.round(y * BK))) bpx(g, xx, y, Ck[1]); }
  if (king) for (let t = 0; t < 1; t += 0.05) bpx(g, 68 - t * 4 + (t > 0.7 ? sw : 0), 62 + t * 14, (t * 20 | 0) % 2 ? c.trim : Tr[1]); // gold trim down the edge
  for (const [x, y] of [[62, 70], [50, 75]]) { bline(g, x, y - 5, x, y - 1, '#2a2018'); ball(g, x, y + 1, 2.2, 2, Bn); oval(g, x - 0.8, y + 0.6, 0.5, 0.6, '#140a08'); oval(g, x + 0.8, y + 0.6, 0.5, 0.6, '#140a08'); } // trophies hanging off it
  // the body: a great hunched mass of fur
  ball(g, 44 + sx(46), 46 + by, 14, 15, Fu); ball(g, 36 + sx(30), 32 + by, 13, 10, Fu);
  strokes(g, 22, 22, 60, 62, Math.PI / 2 + 0.3, 3, 4, 0.16);
  for (let r = 0; r < 4; r++) { bline(g, 36 + sx(42) + r, 40 + r * 4 + by, 46 + sx(42) + r, 41 + r * 4 + by, Fd[1]); } // ribs under the fur
  if (P2) glow(g, [[40 + sx(44), 40 + by], [42 + sx(48), 46 + by], [39 + sx(52), 52 + by]], c.eye, c.eye, 0.4);
  // the near leg, bent backwards like a deer's
  if (air) limb(g, [[40, 60, 5], [48, 66, 3.4], [42, 76, 2.4]], Fu); else { limb(g, [[40, 60, 5], [46, 72, 3.6], [36, 82, 2.6], [40, 91, 2.2]], Fu); ball(g, 46, 72, 3.6, 3.4, Fu); ball(g, 40, 91.5, 2.8, 1.5, RMP('#2a2024')); }
  // the neck and the skull, carried low and forward
  limb(g, [[32 + sx(30), 30 + by, 6], [22 + sx(24), 26 + by, 4.4]], Fu); for (let k = 0; k < 4; k++) tube(g, 30 + sx(26) - k * 3, 23 + by, 1.2, 33 + sx(22) - k * 3, 18 + by, 0.3, Fu); // a ridge of mane
  const hx = 18 + sx(22), hy = 24 + by;
  // antlers first, so the skull sits over their roots
  const ant = (pts, tines) => { limb(g, pts, A); for (const [a, b] of tines) tube(g, ...a, 1, ...b, 0.35, A); };
  ant([[hx - 2, hy - 5, 1.9], [hx - 8, hy - 12, 1.5], [hx - 10, hy - 20, 1], [hx - 8, hy - 24, 0.5]], [[[hx - 6, hy - 10], [hx - 14, hy - 13]], [[hx - 9, hy - 17], [hx - 15, hy - 20]], [[hx - 4, hy - 8], [hx - 3, hy - 15]]]);
  ant([[hx + 3, hy - 6, 1.9], [hx + 11, hy - 13, 1.5], [hx + 17, hy - 20, 1], [hx + 21, hy - 23, 0.5]], [[[hx + 9, hy - 12], [hx + 9, hy - 21]], [[hx + 15, hy - 18], [hx + 22, hy - 16]], [[hx + 6, hy - 9], [hx + 13, hy - 7]]]);
  if (king) { const kx = hx + 10, ky = hy - 13; ballR(g, kx, ky, 5, 1.6, -0.6, RMP('#b08030'), { metal: true }); for (let i = 0; i < 4; i++) tube(g, kx - 3 + i * 2, ky - 1 + i * -1.2, 0.6, kx - 3.5 + i * 2, ky - 4.5 + i * -1.2, 0.2, RMP('#c89a40'), { metal: true }); bpx(g, kx, ky, '#ff3a4a'); // a crown tangled in its antlers
    for (let k = 0; k < 4; k++) bpx(g, kx + 4, ky + 1 + k, k % 2 ? '#8a6a30' : '#c89a40'); }
  else { for (const [x, y, l] of [[hx - 14, hy - 13, 4], [hx - 15, hy - 20, 3], [hx + 9, hy - 21, 3], [hx + 22, hy - 16, 4], [hx - 8, hy - 11, 3]]) for (let k = 0; k < l; k += 0.5) bpx(g, x, y + 0.6 + k, k > l - 1 ? '#ffffff' : '#a8dcf8'); // icicles
    const sx0 = hx + 13, sy0 = hy - 7 + sw * 0.3; bline(g, hx + 11, hy - 12, sx0, sy0 - 2, '#3a3028'); ball(g, sx0, sy0, 1.8, 1.6, Bn); bpx(g, sx0 - 0.6, sy0, '#140a08'); bpx(g, sx0 + 0.6, sy0, '#140a08'); } // a little skull on a cord
  // the skull: long, cracked, with a grin of teeth along the jaw and eyes burning deep in it
  ballR(g, hx, hy, 6.2, 5, 0.35, Bn); limb(g, [[hx - 2, hy + 1, 3.6], [hx - 10, hy + 6, 2.2]], Bn);
  bline(g, hx + 1, hy - 4, hx - 1, hy, Bn[1]); bpx(g, hx - 10.6, hy + 5, '#140a08'); bpx(g, hx - 9.8, hy + 4.6, '#140a08');
  eye(g, hx - 2.2, hy - 0.6, 1.8, 1.3, c.eye); eye(g, hx + 2.6, hy - 1.4, 1.5, 1.1, c.eye); brow(g, hx - 2.2, hy - 0.6, 1.8, 1, Bn, 0.8);
  limb(g, [[hx - 1, hy + 5.5, 1.8], [hx - 9, hy + 8.6 + (lunge ? 1.5 : 0), 1.2]], Bn); // the lower jaw
  for (let i = 0; i < 5; i++) { const x = hx - 9 + i * 1.8, y = hy + 6.4 + i * -0.35; tube(g, x, y, 0.6, x, y + 1.6, 0.12, Cw); }
  // the arm: far too long, knuckles to the ground, claws like hooks
  const sh = [32 + sx(34), 36 + by], el = wind ? [42, 20] : lunge ? [18, 40] : air ? [20, 46] : [24, 56], hd = wind ? [50, 6] : lunge ? [4, 44] : air ? [12, 58] : [18, 84];
  limb(g, [[...sh, 5], [...el, 3.6]], Fu); ballR(g, (sh[0] + el[0]) / 2, (sh[1] + el[1]) / 2, 5, 3.4, Math.atan2(el[1] - sh[1], el[0] - sh[0]), Fu, { I: 0.12 }); ball(g, el[0], el[1], 3.4, 3.4, Fu);
  limb(g, [[...el, 3.4], [...hd, 2.6]], Fu); strokes(g, Math.min(sh[0], hd[0]) - 4, Math.min(sh[1], hd[1]) - 4, Math.max(sh[0], hd[0]) + 4, Math.max(sh[1], hd[1]), Math.PI / 2, 2, 4, 0.1);
  hand(g, hd[0], hd[1], wind ? -Math.PI / 2 : lunge ? Math.PI + 0.2 : Math.PI / 2 + 0.2, Fu, Cw, 7, 4, 1.1);
  if (!king) motes(g, 6, 70, 4, 5, f, ['#ffffff', '#c8ecff'], 1);
  return g;
};

// ---------- 5 / 18: the Choirmother and the Veiled Cantor. A gaunt singer floating over a gown of stolen faces; her own face is all burning eyes and open mouth ----------
BOSS_ART2.hag = ({ E, pose, P2, region, f }) => {
  const burnt = region === 7 || region === 4, g = BA3.mk(80, 110), cx = 40; g.rim = burnt ? '#ffa070' : '#d8f8ff';
  const c = burnt ? { robe: '#5a1a22', veil: '#2a1216', skin: '#b0948a', face: '#d0b4a6', glow: '#ff9a3a', hair: '#2e2226' } : { robe: '#2e5a6c', veil: '#b4c6d2', skin: '#c8ccc4', face: '#e2e6de', glow: '#8af0ff', hair: '#dce2dc' };
  const Rb = RMP(c.robe), Rd = DARK(c.robe), Sk = RMP(c.skin), Fc = RMP(c.face), Hr = RMP(c.hair), Vl = RMP(c.veil), p = pose % 4, sw = [0, 1, 2, 1][(p + f) % 4];
  for (let i = 0; i < 9; i++) { const x0 = 18 + i * 5.5, len = 18 + ((i * 7) % 5) * 4, s = Math.sin((p + f * 0.6) * 1.3 + i) * 3;
    poly(g, [[x0 - 3, 76], [x0 + 3, 76], [x0 + 1.5 + s, 76 + len], [x0 + s * 1.2, 79 + len], [x0 - 1.5 + s, 76 + len - 2]], i % 2 ? Rd : Rb, { band: () => 1 }); }
  poly(g, [[cx - 8, 28], [cx + 8, 28], [cx + 13, 44], [cx + 23, 80], [cx - 23, 80], [cx - 13, 44]], Rb, { band: (x, y) => y > 70 ? 1 : 2 });
  for (const x of [-12, -5, 2, 9, 15]) for (let y = 42; y < 80; y += 0.5) { const xx = cx + x + (y - 42) * x / 30; if (g.get(Math.round(xx * BK), Math.round(y * BK))) { bpx(g, xx, y, Rb[1]); bpx(g, xx - 0.7, y, Rb[3]); } }
  strokes(g, cx - 23, 28, cx + 23, 80, Math.PI / 2, 4, 5, 0.12);
  // the stolen voices: small faces pushed up through the cloth, mouths open, eyes glowing
  for (const [x, y, s] of [[-10, 52, 1], [6, 48, 0.9], [-2, 62, 1.1], [12, 66, 1], [-14, 70, 0.9], [3, 76, 0.8]]) {
    const X = cx + x, Y = y + Math.sin(f * 1.2 + x) * 0.4; ball(g, X, Y, 2.8 * s, 3.4 * s, Fc, { I: -0.05 });
    for (const d of [-1, 1]) { oval(g, X + d * s, Y - 0.8 * s, 0.7 * s, 0.75 * s, '#0c0608'); bpx(g, X + d * s, Y - 0.8 * s, c.glow); }
    oval(g, X, Y + 1.4 * s, 0.8 * s, (1 + ((f + x) & 1) * 0.4) * s, '#1a0608');
    for (let a = 0; a < Math.PI * 2; a += 0.5) bpx(g, X + Math.cos(a) * 3.2 * s, Y + Math.sin(a) * 3.8 * s, Rd[1]); }
  // arms raised like a conductor's, much too long, with fingers like twigs
  for (const s of [-1, 1]) { const up = s < 0 ? sw : -sw, sh = [cx + s * 8, 32], el = [cx + s * 20, 24 + up], hd = [cx + s * 31, 11 + up * 1.5];
    poly(g, [[sh[0], sh[1] - 2], [sh[0] + s * 8, sh[1] - 4], [el[0] + s * 2, el[1] + 4], [el[0] - s * 3, el[1] + 6]], Rb);
    for (let k = 0; k < 3; k++) { const x = el[0] - s * k * 2.5, l = 6 + k * 2; for (let y = 0; y < l; y += 0.5) bpx(g, x + Math.sin(f + k + y / 3) * 0.6, el[1] + 5 + y, Rd[2]); }
    limb(g, [[el[0], el[1], 1.7], [hd[0], hd[1], 1.4]], Sk); ball(g, el[0], el[1], 1.8, 1.8, Sk);
    hand(g, hd[0], hd[1], s < 0 ? -2.4 : -0.7, Sk, RMP('#3a3028'), 8, 4, 1.2); }
  // the head, big and gaunt, thrown back in song
  limb(g, [[cx, 32, 2.8], [cx - 1, 24, 2.4]], Sk); for (let k = 0; k < 3; k++) bline(g, cx - 2 + k * 1.2, 25, cx - 1 + k * 1.2, 31, Sk[1]);
  const hx = cx - 1, hy = 14;
  // hair spilling down behind, and the veil (black and smouldering on the Cantor)
  for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, x0 = hx + s * (4 + (i % 4) * 2), l = 18 + (i % 3) * 6, w = Math.sin(f * 0.8 + i) * 1.5; for (let y = 0; y < l; y += 0.5) bpx(g, x0 + s * y * 0.18 + w * y / l, hy + 2 + y, y % 3 < 1 ? Hr[3] : Hr[1]); }
  poly(g, [[hx - 9, hy - 6], [hx + 9, hy - 7], [hx + 16, hy + 8], [cx + 18 + sw, 44], [cx + 12, 48], [hx + 9, hy + 12], [hx - 9, hy + 12], [cx - 12, 48], [cx - 18 - sw, 44], [hx - 16, hy + 8]], Vl, { band: () => burnt ? 1 : 3 });
  ballR(g, hx, hy, 7.4, 8.6, 0, Sk);
  // eyes: two burning hollows, and a third opening on the brow
  eye(g, hx - 3.2, hy - 1.6, 1.9, 1.5, c.glow); eye(g, hx + 3.2, hy - 1.6, 1.9, 1.5, c.glow); brow(g, hx - 3.2, hy - 1.6, 1.9, -1, Sk, 0.7); brow(g, hx + 3.2, hy - 1.6, 1.9, 1, Sk, 0.7);
  if (P2) { eye(g, hx, hy - 6, 1, 1.4, c.glow); } else bline(g, hx - 1, hy - 6, hx + 1, hy - 6, Sk[0]);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) bpx(g, hx + s * 3.2 + (k - 1.5) * 0.4, hy + 0.4 + k * 1.2, mix(c.glow, Sk[1], 0.4)); // tears of light
  // the mouth: wide open, singing, a ring of thin teeth, light pouring out of it
  const mo = 3.2 + (f % 2) * 0.8 + (p % 2 ? 0.6 : 0); oval(g, hx, hy + 5, 3.2, mo, '#120206'); oval(g, hx, hy + 5 + mo * 0.3, 2, mo * 0.5, P2 || p % 2 ? c.glow : '#3a0a12');
  teeth(g, hx - 2.6, hy + 5 - mo + 0.6, 4, 1.7, 1.2, RMP(BONE), 1); teeth(g, hx - 2.2, hy + 5 + mo - 0.6, 3, 1.8, 1, RMP(BONE), -1);
  if (p % 2 || P2) for (let r = 5; r <= (P2 ? 15 : 10); r += 5) for (let a = 0.6; a < 2.5; a += 0.12) bpx(g, hx + Math.cos(a) * r, hy + 6 + Math.sin(a) * r * 0.7, r > 9 ? c.glow : '#ffffff');
  if (burnt) motes(g, cx - 20, cx + 20, 80, 6, f, ['#ffb040', '#ff6a20']);
  if (P2) glow(g, [[cx - 6, 40], [cx - 2, 48], [cx - 5, 56], [cx - 1, 64]], c.glow, Rb[3], 0.5 + (f % 2) * 0.2);
  return g;
};

// ---------- 6: the Frozen Penitent. A huge shaggy brute with ice grown out of its back, broken shackles on its wrists, tusks and an underbite ----------
BOSS_ART2.rime = ({ E, pose, P2, f }) => {
  const g = BA3.mk(88, 78); g.rim = '#e8fcff';
  const F = RMP('#c4d2e2'), Fd = RMP('#7e94ae'), Fc = RMP('#3a4468'), I = RMP('#72d6f6'), Cw = RMP('#eef6ff'), Ch = RMP('#7a8494');
  const br = [0, 0.5, 1, 0.5][f] + (pose === 1 ? 0.5 : 0), raise = pose === 2, slam = pose === 3, curl = pose === 4, by = br + (slam ? 3 : 0), heat = heatOf(f);
  const fist = (x, y, R, big = 1) => { ball(g, x, y, 6 * big, 5.4 * big, R); for (let k = 0; k < 4; k++) { const ky = y - 3.6 * big + k * 2.4 * big; ball(g, x - 4.6 * big, ky, 2 * big, 1.4 * big, R, { I: 0.15 }); bline(g, x - 6 * big, ky + 1 * big, x - 2 * big, ky + 1 * big, R[0]); } };
  const shackle = (x, y) => { ballR(g, x, y, 3.6, 1.6, 0.4, Ch, { metal: true }); for (let k = 0; k < 3; k++) ballR(g, x + 2 + k * 1.6, y + 2.4 + k * 2 + (f % 2) * 0.4, 0.9, 1.3, 0, Ch, { metal: true }); };
  if (curl) { // balled up under its ice, two eyes watching out of the fur
    ball(g, 46, 54, 28, 18, F); strokes(g, 18, 36, 74, 72, Math.PI / 2 + 0.2, 3, 4, 0.18);
    for (const [x, y, h, l] of [[30, 42, 12, -3], [42, 38, 18, -1], [54, 38, 20, 1], [66, 42, 14, 3], [36, 46, 8, -4], [72, 50, 8, 5]]) shard(g, x, y, h, l, I);
    for (const x of [22, 28]) eye(g, x, 58, 1.6, 1.1, '#a0f4ff');
    for (let x = 22; x < 72; x += 4) tube(g, x, 68, 2, x + 1, 74, 0.5, Fd);
    return g; }
  // the far arm and legs, in shadow
  const fsh = [62, 34 + by], fhd = raise ? [70, 6] : slam ? [72, 70] : [70, 68];
  limb(g, [[...fsh, 6], [fhd[0], (fsh[1] + fhd[1]) / 2, 4.6], [...fhd, 4]], Fd); fist(fhd[0], fhd[1], Fd, 0.9);
  limb(g, [[60, 56, 6], [62, 72, 5]], Fd); for (let k = -1; k <= 1; k++) tube(g, 62, 74, 1.2, 60 + k * 3, 77, 0.4, Cw);
  // the body: a mountain of matted fur, ice grown out of its back
  ball(g, 50, 42 + by, 24, 18, F); ball(g, 56, 30 + by, 16, 12, F);
  for (const [x, y, h, l] of [[40, 26, 10, -3], [48, 21, 15, -1], [57, 19, 19, 1], [66, 23, 14, 3], [72, 30, 9, 5], [44, 30, 6, -4]]) shard(g, x, y + by, h, l, I);
  if (P2) for (const [x, y] of [[48, 14], [57, 10], [66, 16]]) glow(g, [[x, y + by], [x, y + 6 + by]], '#ffffff', '#5ad8ff', 0.5);
  strokes(g, 26, 20, 76, 60, Math.PI / 2 + 0.25, 3, 4, 0.18);
  for (let x = 30; x < 74; x += 3.4) tube(g, x, 54 + by, 2, x + 1, 60 + by + ((x * 7) % 3), 0.5, F); // a ragged fringe
  limb(g, [[46, 56, 6.4], [44, 72, 5.2]], F); for (let k = -1; k <= 1; k++) tube(g, 44, 74, 1.2, 42 + k * 3, 77, 0.4, Cw);
  // the head: low between its shoulders, a shelf of brow, eyes like cold stars, tusks over an underbite
  const hx = 24, hy = 36 + by; ball(g, hx + 6, hy - 3, 12, 11, F); ball(g, hx, hy + 1, 8.6, 8, Fc);
  ballR(g, hx, hy - 5, 10, 3.2, 0.08, F, { I: 0.15 }); strokes(g, hx - 10, hy - 8, hx + 10, hy - 3, Math.PI / 2, 2, 2, 0.2);
  eye(g, hx - 4, hy - 1.6, 1.9, 1.3, '#a8f6ff'); eye(g, hx + 3, hy - 2, 1.9, 1.3, '#a8f6ff'); brow(g, hx - 4, hy - 1.6, 1.9, 1, F, 1); brow(g, hx + 3, hy - 2, 1.9, -1, F, 1);
  bpx(g, hx - 0.8, hy + 1.6, Fc[0]); bpx(g, hx + 0.6, hy + 1.6, Fc[0]);
  ballR(g, hx, hy + 6.6, 8, 3.4, 0, Fc, { I: 0.1 }); grin(g, hx, hy + 5, 6.4, 2.6, 1.4, Cw, 8);
  for (const s of [-1, 1]) tube(g, hx + s * 5, hy + 8, 1.4, hx + s * 6.4, hy + 1, 0.25, Cw); // tusks
  if (f % 2 === 0) for (let k = 0; k < 3; k++) ball(g, hx - 10 - k * 2.4, hy + 4 - k * 1.4, 1.4 + k * 0.5, 1.1 + k * 0.4, RMP('#dceeff'), { flat: true }); // its breath steams
  // the near arm: a pillar of fur ending in a fist like a boulder, a shackle still on the wrist
  const sh = [36, 34 + by], el = raise ? [30, 18] : slam ? [22, 52 + by] : [26, 52 + by], hd = raise ? [26, 5] : slam ? [12, 68] : [18, 68];
  limb(g, [[...sh, 7], [...el, 5.4]], F); ball(g, el[0], el[1], 5.4, 5, F); limb(g, [[...el, 5.4], [...hd, 4.4]], F);
  strokes(g, Math.min(sh[0], hd[0]) - 6, Math.min(sh[1], hd[1]) - 6, Math.max(sh[0], hd[0]) + 6, Math.max(sh[1], hd[1]) + 2, Math.PI / 2 + 0.3, 2, 3, 0.14);
  ball(g, (el[0] + hd[0]) / 2, (el[1] + hd[1]) / 2, 4.4, 4, I, { I: 0.2 }); // ice crusted on the forearm
  shackle(hd[0] + 2, hd[1] - (raise ? -6 : 6)); fist(hd[0], hd[1], F, slam ? 1.2 : 1);
  if (slam) for (const [x, y] of [[4, 74], [20, 75]]) shard(g, x, y + 2, 5, x < 10 ? -2 : 2, I, 2);
  motes(g, 4, 84, 6, 6, f, ['#ffffff', '#c8ecff'], 1);
  return g;
};

// ---------- 7 / 14: the Kiln and Glacier Colossi. A hunched furnace-body of fitted stone with a face: two burning eyes and a grate of a mouth ----------
BOSS_ART2.golem = ({ E, pose, P2, region, f }) => {
  const ice = region !== 3, g = BA3.mk(92, 84); g.rim = ice ? '#d8f4ff' : '#ffb070';
  const c = ice ? { stone: '#6a7688', mortar: '#2a3240', core: '#7ae8ff', halo: '#2a90ff', crust: '#cfeeff', chain: '#8a96a8' } : { stone: '#6a5244', mortar: '#1c120e', core: '#ffb43a', halo: '#ff4a10', crust: null, chain: '#4a4038' };
  const St = RMP(c.stone), Sd = DARK(c.stone), Co = RMP(c.core), Ch = RMP(c.chain), Bn = RMP(BONE);
  const br = [0, 0.5, 1, 0.5][f] + (pose === 1 ? 0.6 : 0), raise = pose === 2, slam = pose === 3, curl = pose === 4, low = slam ? 4 : curl ? 16 : 0, by = br + low, pulse = [0, 0.6, 1, 0.6][f];
  const mortar = pts => { for (let i = 0; i < pts.length - 1; i++) bline(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c.mortar); };
  if (!curl) for (const [x, R] of [[60, Sd], [30, St]]) { poly(g, [[x - 7, 60 + by * 0.3], [x + 8, 60 + by * 0.3], [x + 9, 72], [x - 8, 72]], R); poly(g, [[x - 9, 72], [x + 10, 72], [x + 11, 82], [x - 10, 82]], R); mortar([[x - 8, 72], [x + 10, 72]]); mortar([[x, 61], [x - 1, 72]]); }
  if (!curl) { ball(g, 74, 30 + by, 9, 8, Sd, { flat: true }); limb(g, [[76, 34 + by, 7], [80, 52 + by * 0.6, 6], [80, 66, 6.5]], Sd, { flat: true }); ball(g, 80, 72, 8, 7, Sd); for (let k = 0; k < 3; k++) mortar([[74 + k * 4, 68], [75 + k * 4, 77]]); }
  poly(g, [[20, 22 + by], [36, 12 + by], [60, 10 + by], [76, 22 + by], [74, 50 + by], [64, 62 + by], [28, 62 + by], [18, 46 + by]], St);
  for (const cut of [[[36, 12], [40, 28], [22, 30]], [[60, 10], [56, 26], [40, 28]], [[56, 26], [76, 30]], [[22, 30], [26, 46], [18, 46]], [[26, 46], [30, 62]], [[64, 44], [74, 48]], [[56, 26], [64, 44], [62, 62]]]) mortar(cut.map(([x, y]) => [x, y + by]));
  for (const [x, y, w] of [[28, 18, 8], [46, 16, 10], [64, 18, 8], [22, 36, 6]]) { bline(g, x, y + by, x + w, y + by - 1, St[4]); bline(g, x, y + by + 0.8, x + w * 0.6, y + by, St[3]); }
  strokes(g, 18, 10 + by, 76, 62 + by, 0.6, 2, 7, 0.16);
  for (const [x, y] of [[24, 40], [68, 34], [60, 54]]) { const Y = y + by; ball(g, x, Y, 3, 2.8, Bn); oval(g, x - 1.1, Y - 0.2, 0.8, 0.9, '#120a08'); oval(g, x + 1.1, Y - 0.2, 0.8, 0.9, '#120a08'); brect(g, x - 1.2, Y + 1.8, 2.4, 0.8, Bn[1]); }
  const kx = 46, ky = 40 + by; oval(g, kx, ky, 10, 9.5, c.mortar); ball(g, kx, ky + 1, 8.4, 8, Co, { flat: true, I: 0.25 + pulse * 0.15 });
  for (let i = 0; i < 6; i++) { const t = (f + i * 1.7) % 4; bpx(g, kx - 5 + i * 2, ky + 4 - t * 1.6, Co[4]); }
  for (const x of [-6, -2, 2, 6]) tube(g, kx + x, ky - 8, 0.8, kx + x, ky + 8.5, 0.8, Ch, { metal: true });
  tube(g, kx - 9, ky - 1, 0.7, kx + 9, ky - 1, 0.7, Ch, { metal: true });
  for (let a = Math.PI; a <= Math.PI * 2; a += 0.12) { bpx(g, kx + Math.cos(a) * 10.5, ky + Math.sin(a) * 10, St[0]); bpx(g, kx + Math.cos(a) * 11.2, ky + Math.sin(a) * 10.7, St[3]); }
  glow(g, [[kx + 10, ky - 8], [kx + 15, ky - 14], [kx + 22, ky - 15]], c.core, c.halo, 0.35 + pulse * 0.2); glow(g, [[kx - 9, ky + 7], [kx - 14, ky + 15]], c.core, c.halo, 0.35 + pulse * 0.2);
  if (P2) glow(g, [[kx - 2, ky - 10], [kx + 1, ky - 18], [kx - 4, ky - 24]], c.core, c.halo, 0.6, 2);
  for (let t = 0; t <= 1; t += 0.035) { const x = 22 + t * 52, y = 26 + by + t * 30 + Math.sin(t * 6) * 1.5; ball(g, x, y, (t * 28 | 0) % 2 ? 1.4 : 1, (t * 28 | 0) % 2 ? 0.9 : 1.3, Ch, { metal: true }); }
  // the head, sunk between the shoulders: a slab of brow, two burning eyes and a grate of a mouth with fire behind it
  const hx = 26, hy = 14 + by; poly(g, [[hx - 10, hy - 6], [hx + 9, hy - 8], [hx + 11, hy + 5], [hx + 7, hy + 12], [hx - 9, hy + 12], [hx - 12, hy + 2]], St);
  eye(g, hx - 5, hy + 1.6, 2.4, 2, c.core); eye(g, hx + 3.6, hy + 1.2, 2.4, 2, c.core);
  poly(g, [[hx - 13, hy - 5], [hx + 11, hy - 10], [hx + 12, hy - 4], [hx - 1, hy - 0.6], [hx - 12, hy + 0.4]], Sd); // the brow, frowning down in the middle
  brect(g, hx - 7, hy + 5.8, 13, 4.4, '#0a0606'); oval(g, hx - 0.5, hy + 8.4, 5.6, 1.6, c.core); glow(g, [[hx - 5, hy + 8], [hx + 4, hy + 8]], c.core, c.halo, 0.5 + pulse * 0.2);
  for (let i = 0; i < 5; i++) tube(g, hx - 6 + i * 2.8, hy + 5.6, 0.8, hx - 6 + i * 2.8, hy + 10.4, 0.8, Ch, { metal: true });
  if (c.crust) { for (const [x, y] of [[18, 22 + by], [34, 12 + by], [52, 10 + by], [68, 18 + by], [hx - 13, hy - 5]]) for (let i = 0; i < 10; i += 0.5) { bpx(g, x + i, y - 0.6, c.crust); if ((i * 2) % 3 === 0) bpx(g, x + i, y - 1.4, '#ffffff'); }
    for (const [x, y, l] of [[24, 62, 4], [40, 62, 6], [58, 62, 3], [70, 50, 4]]) for (let k = 0; k < l; k += 0.5) bpx(g, x, y + by + k, k > l - 1 ? '#ffffff' : '#a8dcf8');
  } else for (const [x, y] of [[40, 62], [58, 62]]) { const l = 2 + f; for (let k = 0; k < l; k += 0.5) bpx(g, x, y + by + k, k > l - 1 ? '#ffe080' : c.core); }
  const fistAt = raise ? [12, 6] : slam ? [10, 70] : curl ? null : [12, 66 + br];
  if (fistAt) { const [fx, fy] = fistAt, sh = [22, 26 + by], el = raise ? [10, 22 + low] : slam ? [12, 48 + low] : [14, 46 + by];
    ball(g, sh[0], sh[1], 10, 9, St, { flat: true }); limb(g, [[...sh, 7], [...el, 6.5]], St, { flat: true }); ball(g, el[0], el[1], 6.5, 6, St); limb(g, [[...el, 6], [fx, fy, 7]], St, { flat: true });
    for (let t = 0.2; t < 0.8; t += 0.12) { const x = sh[0] + (el[0] - sh[0]) * t, y = sh[1] + (el[1] - sh[1]) * t; ball(g, x, y, 1.3, 1, Ch, { metal: true }); }
    ball(g, fx, fy, 9, 8, St); for (let k = 0; k < 4; k++) { const ky2 = fy - 5 + k * 3.2; ball(g, fx - 7, ky2, 2.4, 1.6, St, { I: 0.1 }); bline(g, fx - 8, ky2 + 1.2, fx - 3, ky2 + 1.2, St[0]); } }
  if (!ice) motes(g, 20, 76, 10 + by, 5, f, ['#ffb040', '#ff6a20']); else motes(g, 10, 84, 4, 5, f, ['#ffffff', '#c8ecff'], 1);
  return g;
};

// ---------- 8 / 15: the Cinder Widow and the Shiver Matriarch. A fat spider with a cluster of burning eyes, a grin between her fangs,
// and a back of burning hair (fire) or of her own children frozen into crystal (ice) ----------
BOSS_ART2.spider = ({ E, pose, P2, region, f }) => {
  const ice = region === 6 || region === 5, g = BA3.mk(112, 66); g.rim = ice ? '#dcf8ff' : '#ffa060';
  const c = ice ? { body: '#3c5274', abd: '#9ebed6', mark: '#5ae0ff', hot: '#e8fcff', eye: '#8af4ff', fang: '#eef6ff', halo: '#2a90ff' } : { body: '#34202a', abd: '#3e2430', mark: '#ffb040', hot: '#ffe080', eye: '#ff8030', fang: '#ecdcc4', halo: '#ff3a10' };
  const Bd = RMP(c.body), Fr = DARK(c.body), Ab = RMP(c.abd), Fg = RMP(c.fang), heat = heatOf(f);
  const br = [0, 0.5, 1, 0.5][f] + (pose === 1 ? 0.5 : 0), cr = pose === 2, air = pose === 3, open = pose === 4;
  const by = cr ? 38 : air ? 28 : 34 - br * 0.6, foot = air ? -8 : 0, hips = [42, 46, 50, 54];
  const leg = (hx, hy, kx, ky, fx, fy, R) => { limb(g, [[hx, hy, 2.4], [kx, ky, 2], [fx, fy, 0.7]], R); ball(g, kx, ky, 2.3, 2.3, R); bpx(g, kx - 0.8, ky - 0.8, R[4]);
    for (let t = 0.15; t < 0.95; t += 0.2) { const x = kx + (fx - kx) * t, y = ky + (fy - ky) * t; bline(g, x, y, x + 1.4, y - 1, R[0]); } };
  [-26, -10, 14, 32].forEach((dx, i) => { const hx = hips[i] + 2; leg(hx, by - 2, hx + dx * 0.55, by - 18 + Math.abs(i - 1.5) * 1.5, hx + dx, 61 + foot, Fr); });
  // the abdomen
  const ax = 78, ay = by - 7 - (open ? 4 : 0); ball(g, ax, ay, 22, 16, Ab); strokes(g, ax - 22, ay - 16, ax + 22, ay + 16, Math.PI / 2 + 0.6, 2, 4, 0.12);
  if (ice) { for (const [x, y, h, l] of [[70, ay - 13, 9, -2], [80, ay - 15, 12, 1], [90, ay - 11, 8, 3]]) shard(g, x, y, h, l, RMP('#a8ecff'), 2.4);
    for (const [x, y] of [[68, ay - 2], [82, ay - 5], [90, ay + 4], [76, ay + 7]]) { oval(g, x, y, 3.6, 2.8, '#dcf6ff'); ball(g, x, y, 1.2, 1, RMP('#2a3450')); for (let k = 0; k < 4; k++) { bline(g, x, y, x - 2.4, y - 1.6 + k * 1.1, '#2a3450'); bline(g, x, y, x + 2.4, y - 1.6 + k * 1.1, '#2a3450'); } bpx(g, x - 1.6, y - 1.4, '#ffffff'); } // her children, frozen mid-crawl
    if (P2) glow(g, [[ax - 6, ay - 4], [ax, ay + 2], [ax + 6, ay - 4]], c.hot, c.halo, heat);
  } else { // the hourglass, white-hot, and hair that burns
    poly(g, [[ax - 6, ay - 8], [ax + 6, ay - 8], [ax, ay - 0.6]], RMP(c.mark)); poly(g, [[ax, ay + 0.6], [ax - 6, ay + 8], [ax + 6, ay + 8]], RMP(c.mark));
    glow(g, [[ax - 6, ay - 8], [ax + 6, ay - 8], [ax, ay], [ax - 6, ay + 8], [ax + 6, ay + 8]], c.hot, c.halo, heat);
    for (let k = 0; k < 6; k++) { const x0 = 64 + k * 5.4, y0 = ay - 13 + Math.abs(k - 2.5) * 1.6, pts = []; for (let j = 0; j < 5; j++) pts.push([x0 + j * 2.6, y0 - j * 3.2 + Math.sin(f * 1.4 + k + j) * 1.6, 1.2 - j * 0.2]);
      limb(g, pts, RMP(k % 2 ? '#c83a10' : '#e86a1a')); glow(g, pts.slice(1), k % 2 ? c.mark : c.hot, c.halo, heat * 0.7); } }
  ball(g, ax + 20, ay + 3, 2.2, 2, Ab); // spinnerets
  // the body
  ball(g, 48, by, 12, 9, Bd); strokes(g, 36, by - 9, 60, by + 9, Math.PI / 2, 2, 3, 0.14);
  [-30, -15, 8, 26].forEach((dx, i) => { const hx = hips[i]; let kx = hx + dx * 0.55, ky = by - 16 + Math.abs(i - 1.5) * 1.5, fx = hx + dx, fy = 63 + foot;
    if (open && i < 2) { kx = hx - 10 - i * 4; ky = by - 22 + i * 2; fx = hx - 18 - i * 6; fy = by - 32 + i * 6; } leg(hx, by + 1, kx, ky, fx, fy, Bd); });
  // the head: a cluster of burning eyes over a grin, and great hooked fangs
  const hx = 31, hy = by + 1; ball(g, hx, hy, 11, 9.6, Bd); strokes(g, hx - 11, hy - 10, hx + 11, hy + 10, Math.PI / 2, 2, 3, 0.12);
  eye(g, hx - 4.4, hy - 1, 2.8, 2.2, c.eye); eye(g, hx + 2.8, hy - 1.8, 2.8, 2.2, c.eye); brow(g, hx - 4.4, hy - 1, 2.8, 1, Bd, 0.9); brow(g, hx + 2.8, hy - 1.8, 2.8, -1, Bd, 0.9);
  for (const [x, y] of [[-7.4, -5.6], [-2.4, -7.6], [3.4, -7.8], [7.6, -5.4], [-8.8, 1.6], [7.8, 1]]) eye(g, hx + x, hy + y, 1.2, 1, c.eye);
  grin(g, hx - 1, hy + 4, 6, 2.8, 1.4, Fg, 7);
  for (const s of [-1, 1]) { const b = [hx - 1 + s * 3.4, hy + 5.4], m = open ? [hx - 1 + s * 7, hy + 9] : [hx - 1 + s * 4, hy + 10], t = open ? [hx - 1 + s * 5, hy + 14] : [hx - 1 + s * 1.6, hy + 13];
    limb(g, [[...b, 2], [...m, 1.5], [...t, 0.3]], Fg); if (P2 && f % 2) { bpx(g, t[0], t[1] + 1, c.eye); bpx(g, t[0], t[1] + 2, c.hot); } }
  for (const s of [-1, 1]) limb(g, [[hx - 6, hy + 3 + s, 1.2], [hx - 11, hy + 6 + s * 2, 1], [hx - 12, hy + 10 + s * 2, 0.6]], Bd); // feelers
  if (!ice) motes(g, 60, 100, ay - 14, 6, f, ['#ffb040', '#ff5a20']); else motes(g, 4, 108, 4, 6, f, ['#ffffff', '#c8ecff'], 1);
  return g;
};

// ---------- 9 / 13: Ashwing, the Burnt Bride, and the Frostbitten Carrion. A great crow with a beaked skull for a face and wings like torn cloaks;
// one wears a burnt wedding veil and a crown of cinder roses, the other is rimed with frost and hung with icicles ----------
BOSS_ART2.crow = ({ E, pose, P2, region, f }) => {
  const ice = region === 6 || region === 5, g = BA3.mk(124, 82), cx = 62; g.rim = ice ? '#d4eeff' : '#ffac70';
  const c = ice ? { fe: '#4e6292', tip: '#dcf2ff', eye: '#a8f4ff', beak: '#dcd4c4', hot: '#ffffff', halo: '#5ad8ff' } : { fe: '#74504a', tip: '#ff8a3a', eye: '#ffc040', beak: '#e4d6c0', hot: '#ffd070', halo: '#ff3a10' };
  const Fe = RMP(c.fe), Fd = RMP(mix(c.fe, '#000000', 0.28)), Bk = RMP(c.beak), Tl = RMP('#4a3c34'), heat = heatOf(f);
  const wy = [-14, -4, 8, -4][pose % 4], bob = [0, 0.5, 1, 0.5][f];
  // the veil, trailing behind her (fire only)
  if (!ice) { const vs = [0, 1, 2, 1][f]; poly(g, [[cx - 7, 10 + bob], [cx + 7, 9 + bob], [cx + 13 + vs, 36 + bob], [cx + 10 + vs, 64 + bob], [cx + 5, 58 + bob], [cx, 68 + bob], [cx - 5, 58 + bob], [cx - 10 - vs, 64 + bob], [cx - 13 - vs, 36 + bob]], RMP('#d8ccc0'), { band: () => 2 });
    for (const [x, y] of [[cx - 8, 54], [cx + 8, 50], [cx + 3, 62], [cx - 9, 40]]) { BA3.erase(g, x, y + bob, 1.6); for (let a = 0; a < 6.3; a += 0.7) bpx(g, x + Math.cos(a) * 2.2, y + bob + Math.sin(a) * 2.2, a % 1.4 < 0.7 ? '#ff7a2a' : '#5a2a1a'); } }
  for (const s of [-1, 1]) { const X = x => cx + s * x, sh = [X(9), 30 + bob], wr = [X(32), 14 + wy];
    poly(g, [sh, wr, [X(44), 30 + wy * 0.5], [X(26), 44 + wy * 0.2], [X(10), 44 + bob]], Fd, { band: () => 1 }); // the wing's inner web, under the feathers
    for (let k = 0; k < 5; k++) { const t = k / 4, bx = sh[0] + (wr[0] - sh[0]) * t, byy = sh[1] + (wr[1] - sh[1]) * t; blade(g, bx, byy, Math.PI / 2 + s * (0.3 + k * 0.08), 22 - k * 1.5 + wy * 0.3, 4.6, k % 2 ? Fe : Fd, true, 0.5); }
    for (let k = 0; k < 6; k++) { const a0 = s > 0 ? -0.5 + k * 0.3 : Math.PI + 0.5 - k * 0.3, tip = blade(g, wr[0], wr[1], a0, 30 - k * 1.6, 5, k % 2 ? Fd : Fe, true, 0.55);
      if (ice) { bpx(g, tip[0], tip[1], c.tip); bpx(g, tip[0] - Math.cos(a0), tip[1] - Math.sin(a0), c.tip); } else if ((k + f) % 2 === 0) glow(g, [tip, [tip[0] - Math.cos(a0) * 4, tip[1] - Math.sin(a0) * 4]], c.hot, c.halo, heat); }
    limb(g, [[...sh, 3.2], [...wr, 2.2]], Fe); ball(g, wr[0], wr[1], 2.6, 2.4, Fe); tube(g, wr[0], wr[1], 1, wr[0] + s * 1.5, wr[1] - 5, 0.3, Bk);
    if (ice) for (let k = 0; k < 4; k++) { const t = (k + 1) / 5, x = sh[0] + (wr[0] - sh[0]) * t, y = sh[1] + (wr[1] - sh[1]) * t + 2.6, l = 3 + (k % 2) * 3; for (let j = 0; j < l; j += 0.5) bpx(g, x, y + j, j > l - 1 ? '#ffffff' : '#a8dcf8'); }
  }
  for (let k = -2; k <= 2; k++) blade(g, cx, 48 + bob, Math.PI / 2 + k * 0.2, 22 - Math.abs(k) * 2, 4.4, k % 2 ? Fd : Fe, true, 0.5); // the tail
  for (const s of [-1, 1]) { limb(g, [[cx + s * 4, 46 + bob, 1.8], [cx + s * 6, 56 + bob, 1.3], [cx + s * 6, 62 + bob, 1]], Tl); hand(g, cx + s * 6, 63 + bob, Math.PI / 2 + s * 0.2, Tl, Bk, 5, 4, 1.3); }
  // the body, a chest of layered feathers
  ball(g, cx, 36 + bob, 12, 14, Fe);
  for (let r = 0; r < 5; r++) for (let k = -2; k <= 2; k++) { const x = cx + k * 4.2 + (r % 2) * 2.1, y = 25 + r * 4.4 + bob; if (((x - cx) / 11) ** 2 + ((y + 3 - 36 - bob) / 13) ** 2 > 0.8) continue; blade(g, x, y, Math.PI / 2 + k * 0.06, 4, 2.4, r % 2 ? Fe : RMP(mix(c.fe, '#ffffff', 0.08)), false, 0.6); }
  if (P2) glow(g, [[cx - 2, 30 + bob], [cx + 1, 36 + bob], [cx - 2, 42 + bob]], c.hot, c.halo, heat);
  // the head: a crest of spiked feathers, a skull mask and a long beak that grins with teeth
  for (let k = 0; k < 5; k++) blade(g, cx + 2, 14 + bob, -2.5 + k * 0.28, 9 - Math.abs(k - 2), 1.8, k % 2 ? Fd : Fe, false);
  ball(g, cx - 1, 18 + bob, 9.6, 8.6, Fe); ballR(g, cx - 4, 18 + bob, 6.6, 5.8, 0, Bk); for (const s of [-1, 1]) bline(g, cx - 4 + s * 2, 13 + bob, cx - 4 + s * 1.4, 16 + bob, Bk[1]);
  const gape = pose % 2 ? 2 : 0.6;
  poly(g, [[cx - 9, 13.6 + bob], [cx - 31, 22 + bob], [cx - 9, 21.6 + bob]], Bk); poly(g, [[cx - 9, 22 + bob + gape * 0.3], [cx - 26, 24 + bob + gape], [cx - 9, 26 + bob]], RMP(mix(c.beak, '#000000', 0.2)));
  bline(g, cx - 9, 21.8 + bob, cx - 27, 22.6 + bob + gape * 0.5, '#140608'); for (let i = 0; i < 6; i++) { const x = cx - 11 - i * 3; tube(g, x, 21.6 + bob, 0.5, x, 22.8 + bob, 0.1, RMP('#fff4e0')); }
  eye(g, cx - 7, 17 + bob, 2.4, 1.8, c.eye); eye(g, cx - 0.4, 16.2 + bob, 1.9, 1.5, c.eye); brow(g, cx - 7, 17 + bob, 2.4, 1, Bk, 0.9); brow(g, cx - 0.4, 16.2 + bob, 1.9, -1, Bk, 0.8);
  if (!ice) { for (let i = 0; i < 5; i++) { const x = cx - 8 + i * 3.6, h = i % 2 ? 4 : 6; tube(g, x, 10.6 + bob, 0.9, x + (i - 2) * 0.6, 10.6 - h + bob, 0.2, RMP('#2a1e1c')); bpx(g, x + (i - 2) * 0.6, 10.6 - h + bob, (i + f) % 2 ? '#ff9a3a' : '#ffd070'); } tube(g, cx - 9, 10.6 + bob, 0.9, cx + 7, 10.6 + bob, 0.9, RMP('#3a2a24')); /* a crown of burnt thorns */ motes(g, cx - 40, cx + 40, 60, 7, f, ['#ffb040', '#ff5a20']); }
  else { if (f % 2 === 0) for (let k = 0; k < 3; k++) ball(g, cx - 28 - k * 2.4, 22 - k * 1.4 + bob, 1.2 + k * 0.5, 1 + k * 0.4, RMP('#dceeff'), { flat: true }); motes(g, 4, 120, 4, 7, f, ['#ffffff', '#c8ecff'], 1); }
  return g;
};

// ---------- 10: the Hollow Harvest. A lanky scarecrow with a sack for a head, lit from inside like a lantern;
// its stitched grin glows, straw claws burst from its sleeves, a crow rides its hat, and it swings a rusted sickle ----------
BOSS_ART2.scarecrow = ({ E, pose, P2, f }) => {
  const g = BA3.mk(68, 96); g.rim = '#ffd080';
  const Bu = RMP('#c89c5c'), Co = RMP('#4e5e34'), Pa = RMP('#8a4a34'), Ht = RMP('#4a3a2c'), Sw = RMP('#e8c85a'), Me = RMP('#a0a8b2'), Po = RMP('#6a4c30'), Cr = RMP('#26222e'), HOT = '#ffb030', heat = heatOf(f);
  const wind = pose === 1, lunge = pose === 2, air = pose === 3, lean = lunge ? 5 : wind ? -2 : 0, sx = y => -lean * (84 - y) / 84, sw = [0, 0.7, 1.4, 0.7][f];
  const straw = (x, y, ang, n, len) => { for (let i = 0; i < n; i++) { const a = ang + (i - (n - 1) / 2) * 0.22, l = len * (0.7 + ((i * 7) % 4) * 0.1); tube(g, x, y, 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l, 0.2, Sw); } };
  // legs: poles in patched trousers, straw spilling out at the ankles
  for (const [x, R, d] of [[38, DARK('#8a4a34'), 1], [29, Pa, -1]]) { if (air) limb(g, [[x + sx(64), 62, 3], [x + d * 4 + 2, 72, 2.6], [x + 6, 80, 2.2]], R); else { limb(g, [[x + sx(64), 62, 3.2], [x + d, 76, 2.8], [x + d * 2, 86, 2.4]], R); tube(g, x + d * 2, 86, 1, x + d * 2, 94, 1, Po); straw(x + d * 2, 87, Math.PI / 2 + d * 0.3, 5, 5); } }
  // the coat: long, patched, ragged at the hem, a rope for a belt
  poly(g, [[20 + sx(30), 30], [44 + sx(30), 30], [50, 70], [46 + sw, 75], [41, 70], [35, 77], [29, 71], [23 - sw, 76], [15, 70]], Co, { band: (x, y) => x > 40 ? 1 : 2 });
  for (const [x, y, w, h, col] of [[24, 42, 6, 6, '#7a4a3a'], [38, 56, 6, 5, '#6a7a8a'], [28, 60, 4, 5, '#8a6a3a']]) { brect(g, x + sx(y), y, w, h, col); for (let k = 0; k < w; k += 1.4) { bpx(g, x + sx(y) + k, y - 0.4, '#1a1410'); bpx(g, x + sx(y) + k, y + h, '#1a1410'); } }
  tube(g, 18 + sx(52), 52, 1.2, 47 + sx(52), 52, 1.2, Po); ball(g, 30 + sx(52), 52.5, 1.6, 1.4, Po);
  straw(32 + sx(30), 30, -Math.PI / 2, 9, 5); // straw bursting from the collar
  // the far arm, a straw claw
  limb(g, [[42 + sx(32), 33, 3], [50, 44 + sw, 2.6], [54, 52 + sw, 2.4]], DARK('#4e5e34')); straw(54, 53 + sw, Math.PI / 2 - 0.3, 5, 7);
  // the head: a sack, stitched shut, burning inside
  const hx = 30 + sx(18), hy = 19; ball(g, hx, hy, 11, 10, Bu); strokes(g, hx - 11, hy - 10, hx + 11, hy + 10, 0, 1, 2, 0.12); strokes(g, hx - 11, hy - 10, hx + 11, hy + 10, Math.PI / 2, 1, 2, -0.06);
  for (let y = -8; y < 9; y += 1.6) bline(g, hx + 6, hy + y, hx + 7.2, hy + y + 0.8, '#3a2a18'); // a seam up the side
  for (const [ex, ey, d] of [[hx - 5, hy - 2, 1], [hx + 3, hy - 2.6, -1]]) { poly(g, [[ex - 2.8, ey - 1.4 - d * 1.2], [ex + 2.8, ey - 1.4 + d * 1.2], [ex + d * 0.4, ey + 2.4]], RMP(HOT)); oval(g, ex + d * 0.3, ey, 0.9, 0.8, '#fff6c0'); }
  grin(g, hx - 1, hy + 4, 8, 3.4, 2.2, Bu, 8, HOT);
  for (let x = -6; x <= 5; x += 2.4) bline(g, hx - 1 + x, hy + 2.6 - Math.abs(x) * 0.1, hx - 1 + x + 0.4, hy + 8 - Math.abs(x) * 0.3, '#3a2a18'); // stitches across the grin
  glow(g, [[hx - 5, hy - 2], [hx - 4, hy - 1]], '#fff0a0', HOT, 0.25); glow(g, [[hx + 3, hy - 2.6], [hx + 4, hy - 1.6]], '#fff0a0', HOT, 0.25);
  tube(g, hx - 8, hy + 9.6, 1.2, hx + 7, hy + 9, 1.2, Po); straw(hx, hy + 11, Math.PI / 2, 5, 3); // the rope round its neck
  // the hat: wide-brimmed, dented, torn, and a crow riding it
  poly(g, [[hx - 8, hy - 8], [hx + 7, hy - 9], [hx + 5, hy - 16], [hx + 1, hy - 14.6], [hx - 5, hy - 17]], Ht); brect(g, hx - 8, hy - 10, 15, 1.6, Pa[1]);
  ballR(g, hx, hy - 8, 17, 2.4, -0.06, Ht); BA3.erase(g, hx - 13, hy - 7, 1);
  const crx = hx + 13, cry = hy - 12; tube(g, crx + 2, cry + 1, 1, crx + 5, cry + 3, 0.4, Cr); ball(g, crx, cry, 2.8, 2.2, Cr); ball(g, crx - 2.2, cry - 2, 1.7, 1.6, Cr); poly(g, [[crx - 3.4, cry - 2.4], [crx - 6, cry - 1.4], [crx - 3.4, cry - 1.2]], RMP('#c8a050')); bpx(g, crx - 2.4, cry - 2.4, '#ffd040');
  if (f % 2) ballR(g, crx + 0.6, cry - 0.6, 3, 1, -0.5, Cr); // its wing ruffles
  // the near arm and the sickle
  const sh = [22 + sx(32), 33], hd = lunge ? [6, 38] : wind ? [22 + sx(14), 10] : air ? [10, 46] : [14, 54], el = [(sh[0] + hd[0]) / 2 - 2, (sh[1] + hd[1]) / 2 + 4];
  limb(g, [[...sh, 3.2], [...el, 2.8], [...hd, 2.4]], Co); straw(hd[0], hd[1], lunge ? Math.PI : wind ? -Math.PI / 2 : Math.PI / 2 + 0.3, 5, 6);
  const dir = lunge ? [-1, 0.1] : wind ? [0.3, -1] : air ? [-0.6, 0.8] : [0, 1], dl = Math.hypot(...dir), ux = dir[0] / dl, uy = dir[1] / dl, top = [hd[0] + ux * 10, hd[1] + uy * 10];
  tube(g, hd[0] - ux * 3, hd[1] - uy * 3, 1, top[0], top[1], 0.9, Po);
  const ang = Math.atan2(uy, ux), ccx = top[0] - Math.sin(ang) * 6, ccy = top[1] + Math.cos(ang) * 6; arc(g, ccx, ccy, 6, ang - Math.PI / 2 + Math.PI, ang + Math.PI / 2 + Math.PI * 0.95, 1.8, 0.3, Me, { metal: true });
  for (const t of [0.2, 0.5]) { const A = ang + Math.PI / 2 + t * 2; bpx(g, ccx + Math.cos(A) * 6, ccy + Math.sin(A) * 6, '#8a4a2a'); } // rust
  if (P2) { glow(g, [[26 + sx(40), 38], [30 + sx(46), 46], [27 + sx(54), 56]], '#ffe080', HOT, heat); motes(g, 14, 50, 30, 5, f, ['#ffb040', '#ff6a20']); }
  return g;
};

// ---------- 12 / 16: the Thornbound Knight and the Cinder King. A huge, chunky knight: a horned great-helm with eyes burning in the visor,
// pauldrons like boulders and a sword as long as it is tall. Mossy bronze wound with thorns and lanterns, or black iron cracked with fire ----------
BOSS_ART2.regent = ({ E, pose, P2, region, f }) => {
  const cinder = region === 7 || region === 3 || region === 4, g = BA3.mk(66, 80); g.rim = cinder ? '#ff9a50' : '#fff0b8';
  const c = cinder ? { ar: '#3c3846', tr: '#c89050', cape: '#9a1a1a', eye: '#ffb040', hot: '#ffd070', halo: '#ff3a10', blade: '#c8ccd6' } : { ar: '#a08a4c', tr: '#f0d890', cape: '#3e6a2c', eye: '#ffe070', hot: '#fff0a0', halo: '#ffa030', blade: '#d4dae4' };
  const Ar = RMP(c.ar), Ad = DARK(c.ar), Cp = RMP(c.cape), Tr = RMP(c.tr), Vn = RMP('#3e5a22'), heat = heatOf(f);
  const wind = pose === 1, lunge = pose === 2, air = pose === 3, lean = lunge ? 5 : wind ? -2 : 0, sx = y => -lean * (72 - y) / 72, sw = [0, 0.8, 1.6, 0.8][f];
  // the cape
  poly(g, [[26 + sx(24), 24], [48 + sx(24), 24], [58 + sw, 74], [54 + sw, 78], [49, 74], [44 + sw * 0.6, 79], [38, 74], [32, 78], [26, 72]], Cp, { band: (x, y) => x > 48 ? 1 : 2 });
  for (const x of [34, 42, 50]) for (let y = 30; y < 76; y += 0.5) { const xx = x + (y - 30) * (x - 38) / 50 + (y > 62 ? sw * (y - 62) / 14 : 0); if (g.get(Math.round(xx * BK), Math.round(y * BK))) bpx(g, xx, y, Cp[1]); }
  if (cinder) { for (let x = 28; x < 58; x += 3) glow(g, [[x + sw * 0.5, 76 - ((x * 3) % 4)], [x + 1.5 + sw * 0.5, 77 - ((x * 5) % 3)]], c.hot, c.halo, heat * 0.8); motes(g, 26, 58, 74, 6, f, ['#ffb040', '#ff5a20']); }
  // legs: thick greaves and big sabatons
  for (const [s, R] of [[1, Ad], [-1, Ar]]) { const bx = 33 + s * 6;
    if (air) limb(g, [[bx, 56, 5], [bx - 5, 64, 4.4], [bx - 3, 70, 4]], R, { metal: true });
    else { limb(g, [[bx, 54, 5.2], [bx, 66, 4.6], [bx, 73, 4.2]], R, { metal: true }); ball(g, bx, 64, 4.2, 3, R, { metal: true }); poly(g, [[bx - 7, 79], [bx - 6, 74], [bx + 5, 73], [bx + 6, 79]], R); } }
  // the tasset skirt
  for (let k = 0; k < 4; k++) poly(g, [[22 + k * 6 + sx(52), 52], [29 + k * 6 + sx(52), 52], [29 + k * 6, 62], [22 + k * 6, 61]], k % 2 ? Ad : Ar);
  // the far pauldron, the breastplate, the belt
  ball(g, 48 + sx(28), 28, 9, 8, Ad, { metal: true });
  ball(g, 34 + sx(40), 40, 13, 13, Ar, { metal: true }); ballR(g, 34 + sx(30), 31, 12, 5, 0, Ar, { metal: true });
  for (let y = 40; y < 52; y += 4.4) { bline(g, 24 + sx(y), y, 44 + sx(y), y, Ar[0]); bline(g, 24 + sx(y), y + 0.8, 44 + sx(y), y + 0.8, Ar[3]); }
  tube(g, 22 + sx(52), 52.5, 2, 46 + sx(52), 52.5, 2, RMP('#3a2a20')); ball(g, 34 + sx(52), 52.5, 2.6, 2.4, Tr, { metal: true });
  if (cinder) glow(g, [[32 + sx(32), 32], [36 + sx(38), 38], [33 + sx(46), 46]], c.hot, c.halo, heat); else ball(g, 34 + sx(36), 36, 2.4, 2.4, RMP('#ff5a4a'), { I: 0.3 }); // a molten crack / a red gem
  // the helm: big, flat-topped, horned, with a T-visor full of fire
  const hx = 32 + sx(14), hy = 16 + [0, -0.3, -0.6, -0.3][f];
  if (cinder) { for (let i = 0; i < 5; i++) { const x = hx - 7 + i * 3.5; tube(g, x, hy - 8, 1.2, x + (i - 2) * 0.5, hy - 14 - (i % 2 ? 0 : 2.5), 0.3, RMP('#5a4a40'), { metal: true }); bpx(g, x + (i - 2) * 0.5, hy - 14 - (i % 2 ? 0 : 2.5), c.hot); } tube(g, hx - 8, hy - 8, 1.2, hx + 8, hy - 8, 1.2, Tr, { metal: true }); }
  for (const s of [-1, 1]) limb(g, [[hx + s * 8, hy - 4, 2], [hx + s * 14, hy - 8, 1.4], [hx + s * 15, hy - 15, 0.4]], cinder ? RMP('#4a3e3a') : Vn); // horns (thorned branches on the Knight)
  ball(g, hx, hy, 9.6, 10, Ar, { metal: true }); brect(g, hx - 9, hy + 4, 18, 6, Ar[1]); poly(g, [[hx - 9.6, hy + 3], [hx + 9.6, hy + 3], [hx + 7, hy + 11], [hx - 7, hy + 11]], Ar);
  brect(g, hx - 7, hy - 1.4, 14, 3, '#080406'); brect(g, hx - 1.2, hy - 1.4, 2.4, 9, '#080406'); // the T of the visor
  eye(g, hx - 4, hy + 0.1, 1.8, 1, c.eye); eye(g, hx + 4, hy + 0.1, 1.8, 1, c.eye); glow(g, [[hx - 5.5, hy + 0.1], [hx + 5.5, hy + 0.1]], c.eye, c.halo, 0.3);
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) bpx(g, hx + s * (4 + k * 1.4), hy + 6, '#100808'); // breathing holes
  bline(g, hx, hy - 9.6, hx, hy - 2, Ar[4]);
  if (!cinder) { // thorns wound round the helm and the armour, little lanterns hanging from the horns
    const vine = pts => { for (let i = 0; i < pts.length - 1; i++) { tube(g, pts[i][0], pts[i][1], 0.8, pts[i + 1][0], pts[i + 1][1], 0.7, Vn); const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; bpx(g, mx + 0.8, my - 1, '#d8d0a0'); bpx(g, mx - 0.6, my + 0.9, '#d8d0a0'); } };
    vine([[hx - 9, hy + 6], [hx - 6, hy + 9], [hx + 2, hy + 10], [hx + 9, hy + 6]]); vine([[24 + sx(30), 30], [30 + sx(38), 40], [40 + sx(44), 44], [36 + sx(50), 50]]);
    for (const s of [-1, 1]) { const x = hx + s * 14, y = hy - 8; bline(g, x, y, x, y + 3, '#2a2018'); ball(g, x, y + 5, 1.7, 2, RMP('#ffd070'), { flat: true, I: 0.3 }); }
    for (let i = 0; i < 4; i++) bpx(g, hx - 6 + i * 4, hy + 10.4, '#b02030');
  }
  // the arm, the gauntlet, and the sword
  const hand0 = lunge ? [10, 36] : wind ? [24 + sx(14), 14] : air ? [16, 40] : [18, 48];
  ball(g, 20 + sx(28), 28, 10, 8.4, Ar, { metal: true }); for (let k = 0; k < 3; k++) bline(g, 12 + sx(28) + k, 31 + k * 2, 28 + sx(28) - k, 31 + k * 2, Ar[0]); // the near pauldron
  if (cinder) tube(g, 14 + sx(26), 24, 1.2, 10 + sx(20), 18, 0.3, RMP('#5a4a40'), { metal: true }); else tube(g, 14 + sx(26), 24, 0.8, 10 + sx(20), 19, 0.3, Vn);
  limb(g, [[22 + sx(30), 31, 4.4], [hand0[0] + 3, (31 + hand0[1]) / 2 + 3, 3.6], [...hand0, 3.6]], Ar, { metal: true }); ball(g, hand0[0], hand0[1], 3.8, 3.6, Ad, { metal: true });
  const [hx2, hy2] = hand0, tip = lunge ? [hx2 - 15, hy2 + 1] : wind ? [hx2 - 9, hy2 - 13] : air ? [hx2 - 12, hy2 + 14] : [hx2 - 2, hy2 + 28], hilt = lunge ? [hx2 + 6, hy2] : wind ? [hx2 + 4, hy2 + 6] : air ? [hx2 + 4, hy2 - 4] : [hx2 + 1, hy2 - 6];
  tube(g, hilt[0], hilt[1], 1.3, hx2, hy2, 1.3, RMP('#4a3020')); ball(g, hilt[0], hilt[1], 1.7, 1.7, Tr, { metal: true });
  tube(g, hx2, hy2, 2.6, tip[0], tip[1], 0.6, RMP(c.blade), { metal: true }); bline(g, hx2, hy2, hx2 + (tip[0] - hx2) * 0.8, hy2 + (tip[1] - hy2) * 0.8, '#6a7280');
  if (cinder) glow(g, [[hx2 + (tip[0] - hx2) * 0.2, hy2 + (tip[1] - hy2) * 0.2], [hx2 + (tip[0] - hx2) * 0.7, hy2 + (tip[1] - hy2) * 0.7]], c.hot, c.halo, P2 ? heat : 0.25);
  const gx = tip[1] - hy2, gy = -(tip[0] - hx2), gl = Math.hypot(gx, gy) || 1; tube(g, hx2 - gx / gl * 4.5, hy2 - gy / gl * 4.5, 1.2, hx2 + gx / gl * 4.5, hy2 + gy / gl * 4.5, 1.2, Tr, { metal: true });
  if (P2) glow(g, [[hx - 5.5, hy + 0.1], [hx + 5.5, hy + 0.1]], c.hot, c.halo, 0.8, 2);
  return g;
};

// ---------- 20: The Hunger Below. A great wyrm coiled in the bottom of the Abyss: a horned dragon's skull for a head with six burning eyes,
// a jaw that hangs open on the fire inside it, fins like torn sails, and two clawed arms ----------
BOSS_ART2.demon = ({ E, pose, phase, P2, f }) => {
  const g = BA3.mk(124, 112), cx = 62; g.rim = '#c49aff';
  const Sk = RMP('#2e2650'), Sd = RMP('#1a1532'), Bl = RMP('#9c7cae'), Fn = RMP('#6a2a62'), Hn = RMP('#d8ccb4'), Cl = RMP('#ece2cc'), HOT = '#ffe08a', HALO = '#ff4a10', heat = heatOf(f), P3 = phase >= 3;
  const bob = [0, 1, 2, 1][pose % 4] * 0.6 + [0, 0.4, 0.8, 0.4][f], raise = pose === 4, slam = pose === 5, up = raise ? -6 : slam ? 5 : 0;
  // the dark it rises out of
  for (let k = 0; k < 9; k++) { const x = 14 + k * 11, l = 6 + ((k * 5 + f) % 4) * 2; limb(g, [[x, 112, 3.4], [x + Math.sin(f + k) * 2, 112 - l, 0.6]], Sd); }
  // the tail and the coils, round and round under it
  const tail = [[112, 62, 0.6], [114, 74, 2], [110, 88, 4.4], [98, 98, 6.6], [80, 103, 8], [60, 104, 8.6], [40, 102, 8.6], [24, 95, 8.4], [20, 84, 8.2], [30, 76, 8.4], [48, 75, 9]];
  limb(g, tail, Sk);
  for (let i = 3; i < tail.length - 1; i++) { const [x0, y0, r0] = tail[i], [x1, y1] = tail[i + 1], n = 4; for (let k = 0; k < n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; ballR(g, x, y + r0 * 0.55, r0 * 0.55, 1.6, Math.atan2(y1 - y0, x1 - x0), Bl, { flat: true }); } } // belly plates down the underside
  for (let i = 2; i < tail.length - 1; i++) { const [x, y, r] = tail[i]; tube(g, x, y - r * 0.8, 1.4, x + 2, y - r - 4.5, 0.25, Fn); } // spines along the back of the coils
  // the body rising out of the coils, the belly a ladder of plates
  const body = [[48, 75 + bob * 0.3, 9], [64, 74 + bob * 0.5, 10], [72, 64 + bob, 10.5], [68, 52 + bob + up * 0.3, 10], [62, 42 + bob + up * 0.6, 8.4], [60, 34 + bob + up, 7]];
  // fins like torn sails, behind the body
  for (const s of [-1, 1]) { const rx = cx + s * 8, ry = 46 + bob + up * 0.5; for (let k = 0; k < 4; k++) { const a = s > 0 ? -1.2 + k * 0.42 : Math.PI + 1.2 - k * 0.42; const tip = blade(g, rx, ry, a, 30 - k * 3 + (raise ? 4 : 0), 5, k % 2 ? Fn : RMP('#4e1e4a')); if ((k + f) % 2 === 0) bpx(g, tip[0], tip[1], HALO); }
    limb(g, [[rx, ry, 2], [rx + s * 22, ry - 14 + (raise ? -4 : 0), 1]], Hn); }
  limb(g, body, Sk);
  for (let i = 0; i < 9; i++) { const t = i / 8, k = Math.min(body.length - 2, Math.floor(t * (body.length - 1))), u = t * (body.length - 1) - k, x = body[k][0] + (body[k + 1][0] - body[k][0]) * u - 3, y = body[k][1] + (body[k + 1][1] - body[k][1]) * u, w = body[k][2] * 0.55;
    ballR(g, x, y, w, 1.9, 0, Bl, { I: 0.1 }); bline(g, x - w, y + 1.4, x + w, y + 1.4, Bl[0]); }
  strokes(g, 40, 30, 90, 104, 0.4, 2, 5, 0.12);
  if (P2) { glow(g, [[78, 60 + bob], [82, 70 + bob], [78, 80]], HOT, HALO, heat); glow(g, [[30, 84], [36, 96], [50, 100]], HOT, HALO, heat); }
  if (P3) for (const [x, y] of [[80, 56], [26, 88], [96, 96], [52, 98]]) { oval(g, x, y + (y < 70 ? bob : 0), 1.6, 1.1, '#080406'); E(x, y + (y < 70 ? bob : 0), 1, 'r'); }
  // two clawed arms, gripping the coils, raised to the dark, or slammed down
  for (const s of [-1, 1]) { const sh = [cx + s * 9, 52 + bob + up * 0.4], el = raise ? [cx + s * 24, 34 + bob] : slam ? [cx + s * 22, 70] : [cx + s * 22, 62 + bob * 0.5], hd = raise ? [cx + s * 28, 16 + bob] : slam ? [cx + s * 28, 96] : [cx + s * 26, 80];
    limb(g, [[...sh, 4.4], [...el, 3.2]], Sk); ballR(g, (sh[0] + el[0]) / 2, (sh[1] + el[1]) / 2, 4.6, 3.2, Math.atan2(el[1] - sh[1], el[0] - sh[0]), Sk, { I: 0.12 }); ball(g, el[0], el[1], 3.2, 3.2, Sk);
    tube(g, el[0], el[1], 1.2, el[0] + s * 5, el[1] + (raise ? 3 : -3), 0.3, Fn); limb(g, [[...el, 3.2], [...hd, 2.4]], Sk);
    if (P2) glow(g, [el, [(el[0] + hd[0]) / 2, (el[1] + hd[1]) / 2]], HOT, HALO, heat * 0.7);
    hand(g, hd[0], hd[1], raise ? -Math.PI / 2 - s * 0.3 : Math.PI / 2 + s * 0.2, Sk, Cl, 9, 4, 1.1); }
  // the head: a horned dragon's skull, six burning eyes, a jaw that hangs open on the fire inside
  const hx = 60, hy = 22 + bob + up, op = raise ? 6 : slam ? 4 : 2.6 + (f % 2) * 0.8;
  for (const s of [-1, 1]) { // the great horns sweep back and up; a second pair juts out the sides; fins for ears
    limb(g, [[hx + s * 6, hy - 5, 2.8], [hx + s * 14, hy - 12, 2.2], [hx + s * 18, hy - 19, 1.4], [hx + s * 17, hy - 23, 0.3]], Hn);
    for (const t of [0.3, 0.6]) { const x = hx + s * (6 + 10 * t), y = hy - 5 - 12 * t; bline(g, x - 2, y - 1 * s, x + 2, y + 1 * s, Hn[1]); }
    limb(g, [[hx + s * 8, hy, 1.8], [hx + s * 16, hy - 1, 1], [hx + s * 20, hy - 4, 0.3]], Hn);
    blade(g, hx + s * 8, hy + 4, s > 0 ? 0.3 : Math.PI - 0.3, 10, 3, Fn); }
  ball(g, hx, hy, 11.6, 9.6, Sk); ballR(g, hx, hy + 6.4, 8, 6.4, 0, Sk); // skull and snout
  ballR(g, hx, hy - 2.4, 9.4, 5, 0, RMP('#3e3466'), { I: 0.1 }); // the brow plate
  for (let k = -1; k <= 1; k++) tube(g, hx + k * 3, hy - 7, 1, hx + k * 3.6, hy - 12 - (k ? 0 : 2), 0.25, Fn);
  for (const [x, y, r] of [[-4, 0.8, 2.6], [4, 0.8, 2.6], [-8, -1.6, 1.5], [8, -1.6, 1.5], [-6.4, -4.8, 1.1], [6.4, -4.8, 1.1]]) eye(g, hx + x, hy + y, r, r * 0.7, HOT);
  brow(g, hx - 4, hy + 0.8, 2.6, 1, Sk, 1.1); brow(g, hx + 4, hy + 0.8, 2.6, -1, Sk, 1.1);
  for (const s of [-1, 1]) oval(g, hx + s * 1.4, hy + 5, 0.6, 1, '#08040c'); // nostrils
  // the maw
  const my = hy + 10; oval(g, hx, my + op * 0.5, 7, 1.6 + op * 0.6, '#1a0408'); oval(g, hx, my + op * 0.7, 4, 0.8 + op * 0.4, P2 || raise ? HOT : '#c84a14');
  teeth(g, hx - 6, my - 0.4, 7, 2, 2.6, Cl, 1); for (const s of [-1, 1]) tube(g, hx + s * 5.6, my, 1, hx + s * 6, my + 4.6, 0.2, Cl);
  const jy = my + 1 + op * 1.2; ballR(g, hx, jy + 1.8, 7, 2.4, 0, Sk); teeth(g, hx - 5, jy + 0.4, 6, 2, 2, Cl, -1);
  if (f % 2) glow(g, [[hx + 2, jy + 3], [hx + 2, jy + 7]], HOT, HALO, 0.5); // fire drooling from its jaw
  if (raise) for (let k = 0; k < 4; k++) bpx(g, hx - 3 + k * 2, my + op + 1 - k % 2, '#ffffff');
  motes(g, 10, 114, 100, 8, f, ['#ffb040', '#c49aff', '#ff5a20']);
  return g;
};

// ===================== the second boss of each pair: a body of its own, not a recolour =====================

// ---------- Furnace Knell. A walking cast-iron furnace: its open door is its face, a hammer in one fist, tongs and a white-hot ingot in the other ----------
const KNELL = ({ E, pose, P2, f }) => {
  const g = BA3.mk(90, 92); g.rim = '#ff9a5a';
  const M = RMP('#4c4856'), Md = RMP('#2e2a36'), Ru = RMP('#8a4a2a'), Lt = RMP('#6a4430'), Wd = RMP('#5a3a24'), HOT = '#ffd070', HALO = '#ff3a10', heat = heatOf(f);
  const br = [0, 0.5, 1, 0.5][f] + (pose === 1 ? 0.5 : 0), raise = pose === 2, slam = pose === 3, curl = pose === 4, by = br + (slam ? 3 : 0) + (curl ? 10 : 0);
  const cx = 46, cy = 54 + by;
  if (!curl) for (const [x, R] of [[54, Md], [36, M]]) { limb(g, [[x, cy + 16, 5.2], [x - 1, 84, 4.6]], R, { metal: true }); poly(g, [[x - 8, 91], [x - 7, 84], [x + 5, 83], [x + 6, 91]], R); for (let k = 0; k < 3; k++) bpx(g, x - 5 + k * 4, 87, R[4]); }
  if (!curl) { const sh = [62, cy - 8], hd = raise ? [74, cy - 22] : [72, cy + 12]; limb(g, [[...sh, 4.4], [hd[0], (sh[1] + hd[1]) / 2 + 2, 3.6], [...hd, 3.4]], Md, { metal: true }); ball(g, hd[0], hd[1], 3.6, 3.4, Lt);
    const tip = [hd[0] + 3, hd[1] + 9]; tube(g, hd[0], hd[1], 0.7, tip[0], tip[1], 0.6, Md, { metal: true }); tube(g, hd[0] + 1.5, hd[1], 0.7, tip[0] + 2, tip[1], 0.6, Md, { metal: true });
    brect(g, tip[0] - 2, tip[1], 6, 3, HOT); glow(g, [[tip[0] - 2, tip[1] + 1.5], [tip[0] + 4, tip[1] + 1.5]], '#ffffff', HALO, heat); }
  // the chimney on its back, smoking
  tube(g, cx + 12, cy - 16, 3.6, cx + 15, cy - 34, 3.2, M, { metal: true }); ballR(g, cx + 15, cy - 35, 4.6, 1.6, 0, M, { metal: true });
  for (let k = 0; k < 4; k++) { const t = (f + k * 1.1) % 4, s = 1.4 + k * 0.6 + t * 0.3; ball(g, cx + 15 + k * 1.5 + Math.sin(f + k), cy - 38 - k * 3.4 - t * 1.2, s, s * 0.8, RMP(k % 2 ? '#4a4048' : '#5a5058'), { flat: true }); }
  // the body: a cast-iron barrel, banded, riveted, rusting
  ball(g, cx, cy, 20, 22, M, { metal: true });
  for (const y of [-12, 10]) { bline(g, cx - 19, cy + y, cx + 19, cy + y, Md[0]); bline(g, cx - 19, cy + y + 0.8, cx + 19, cy + y + 0.8, M[3]); for (let x = -16; x <= 16; x += 4) bpx(g, cx + x, cy + y + 2, M[4]); }
  for (const [x, y] of [[10, -4], [13, 4], [8, 14]]) ball(g, cx + x, cy + y, 2.2, 1.6, Ru, { flat: true });
  poly(g, [[cx - 14, cy + 4], [cx + 6, cy + 4], [cx + 8, cy + 22], [cx - 16, cy + 22]], Lt, { band: () => 2 }); for (const x of [-12, 4]) bline(g, cx + x, cy + 4, cx + x + 1, cy - 10, Lt[1]); // a smith's apron
  for (const [x, y] of [[-8, 12], [0, 16]]) ball(g, cx + x, cy + y, 1.6, 1.2, RMP('#2a1a12'), { flat: true });
  // the face: the furnace door hangs open; two eyes burn in the fire and the grate is a grin
  const fx = cx - 6, fy = cy - 6;
  if (curl) { ball(g, fx, fy, 10, 9, Md, { metal: true }); glow(g, [[fx - 9, fy], [fx + 9, fy]], HOT, HALO, heat); glow(g, [[fx, fy - 8], [fx, fy + 8]], HOT, HALO, heat * 0.6); }
  else { oval(g, fx, fy, 11, 10, '#140606'); ball(g, fx, fy + 1, 9.6, 8.6, RMP('#e8601c'), { flat: true, I: 0.2 + heat * 0.2 });
    for (let i = 0; i < 6; i++) { const t = (f + i * 1.7) % 4; bpx(g, fx - 6 + i * 2.4, fy + 5 - t * 2, '#fff0b0'); }
    eye(g, fx - 4, fy - 2, 2.4, 1.6, '#ffffff'); eye(g, fx + 4, fy - 2.6, 2.4, 1.6, '#ffffff'); brow(g, fx - 4, fy - 2, 2.4, 1, M, 1.1); brow(g, fx + 4, fy - 2.6, 2.4, -1, M, 1.1);
    grin(g, fx, fy + 4, 8, 3.6, 2, M, 7, '#fff0a0');
    poly(g, [[fx - 12, fy - 9], [fx - 20, fy - 6], [fx - 20, fy + 8], [fx - 12, fy + 10]], M); for (const y of [-4, 2]) bline(g, fx - 19, fy + y, fx - 13, fy + y + 0.5, Md[0]); ball(g, fx - 17, fy + 1, 1.2, 1.2, RMP('#a08050'), { metal: true }); }
  // the near arm, swinging a smith's hammer
  if (!curl) { const sh = [cx - 16, cy - 10], hd = raise ? [cx - 22, cy - 34] : slam ? [cx - 34, cy + 16] : [cx - 26, cy + 16], el = [(sh[0] + hd[0]) / 2 - 4, (sh[1] + hd[1]) / 2 + (raise ? 0 : 2)];
    ball(g, sh[0], sh[1], 7, 6.4, M, { metal: true }); limb(g, [[...sh, 5], [...el, 4], [...hd, 3.6]], M, { metal: true }); ball(g, el[0], el[1], 4.2, 4, Md, { metal: true }); ball(g, hd[0], hd[1], 4, 3.8, Lt);
    const dir = raise ? [0.2, -1] : slam ? [-0.3, 1] : [-0.2, 1], d = Math.hypot(...dir), ux = dir[0] / d, uy = dir[1] / d, top = [hd[0] + ux * 13, hd[1] + uy * 13], px = -uy, py = ux;
    tube(g, hd[0] - ux * 3, hd[1] - uy * 3, 1.1, top[0], top[1], 1.1, Wd);
    poly(g, [[top[0] + px * 6 - ux * 3, top[1] + py * 6 - uy * 3], [top[0] + px * 6 + ux * 4, top[1] + py * 6 + uy * 4], [top[0] - px * 6 + ux * 4, top[1] - py * 6 + uy * 4], [top[0] - px * 6 - ux * 3, top[1] - py * 6 - uy * 3]], M);
    glow(g, [[top[0] + px * 5 + ux * 4, top[1] + py * 5 + uy * 4], [top[0] - px * 5 + ux * 4, top[1] - py * 5 + uy * 4]], HOT, HALO, heat); }
  if (P2) glow(g, [[cx + 4, cy - 14], [cx + 8, cy - 4], [cx + 4, cy + 6]], HOT, HALO, heat);
  motes(g, cx - 30, cx + 30, cy + 10, 6, f, ['#ffb040', '#ff5a20', '#ffe080']);
  return g;
};

// ---------- Rotgullet. A hollow stump hopping on its roots; its knotholes are eyes, the hollow is a mouth ringed with splinters, and something still lives deep inside ----------
const ROTGULLET = ({ E, pose, P2, f }) => {
  const g = BA3.mk(92, 70); g.rim = '#ffdca0';
  const Bk = RMP('#6e4a30'), Bd = RMP('#4a3020'), In = RMP('#c89a64'), Ms = RMP('#6a8a34'), Fg = RMP('#e0702a'), Lf = RMP('#d8822a'), Vn = RMP('#4a7a2a'), EYE = '#c8ff5a';
  const br = [0, 0.6, 1.2, 0.6][f] + (pose === 1 ? 0.6 : 0), crouch = pose === 2, air = pose === 3, open = pose === 4;
  const cx = 46, base = crouch ? 60 : air ? 50 : 58, h = crouch ? 34 : air ? 42 : 40 + br, top = base - h, rx = crouch ? 24 : 21, my = top + h * 0.58;
  for (const [dx, far] of [[-18, 0], [-8, 1], [8, 1], [18, 0], [0, 0]]) { const R = far ? Bd : Bk, x0 = cx + dx * 0.7, y0 = base - 4;
    if (air) limb(g, [[x0, y0, 3], [x0 + dx * 0.6, y0 + 8, 2], [x0 + dx * 0.4, y0 + 14, 0.8]], R); else limb(g, [[x0, y0, 3.2], [x0 + dx * 0.9, base + 3, 2.2], [x0 + dx * 1.3, 68, 0.8]], R); }
  // the branches: one still in leaf, one bare
  limb(g, [[cx + rx - 3, top + 12, 2.6], [cx + rx + 8, top + 3, 1.6], [cx + rx + 12, top - 4, 0.6]], Bk); tube(g, cx + rx + 6, top + 5, 0.8, cx + rx + 12, top + 6, 0.3, Bk);
  limb(g, [[cx - rx + 4, top + 8, 2.4], [cx - rx - 4, top, 1.6], [cx - rx - 8, top - 6, 0.6]], Bk);
  for (const [x, y] of [[cx - rx - 8, top - 7], [cx - rx - 5, top - 4], [cx - rx - 10, top - 3], [cx - rx - 3, top - 8], [cx - rx - 7, top - 10]]) { ball(g, x, y, 2, 1.5, Lf, { flat: true, I: 0.15 }); bpx(g, x - 0.5, y - 0.5, '#ffc070'); }
  // the trunk, cut flat, the bark in deep grooves
  ballR(g, cx, top + h / 2, rx, h / 2, 0, Bk); brect(g, cx - rx + 1, top + 3, rx * 2 - 2, h * 0.3, Bk[2]);
  ballR(g, cx, top + h / 2, rx, h / 2, 0, Bk);
  for (const x of [-16, -10, -3, 4, 11, 17]) for (let y = top + 4; y < base - 2; y += 0.5) { const xx = cx + x + Math.sin(y / 3 + x) * 0.6; if (g.get(Math.round(xx * BK), Math.round(y * BK))) bpx(g, xx, y, Bd[1]); }
  oval(g, cx, top + 2.4, rx - 2, 3.6, In[2]); for (const r of [0.7, 0.45, 0.2]) for (let a = 0; a < 6.3; a += 0.15) bpx(g, cx + Math.cos(a) * (rx - 2) * r, top + 2.4 + Math.sin(a) * 3.6 * r, In[1]); // its rings
  for (let x = cx - rx + 3; x <= cx + rx - 3; x += 3) tube(g, x, top + 1, 1, x + 0.6, top - 2 - ((x * 7) % 4), 0.2, Bk); // splinters round the cut
  for (const [x, y] of [[cx - 8, top + 1], [cx + 6, top + 2]]) { ball(g, x, y, 2.4, 1, Ms, { flat: true }); }
  // shelf fungus up its side
  for (const [x, y, w] of [[cx + rx - 2, my - 6, 5], [cx + rx - 4, my + 2, 4], [cx + rx - 1, my + 9, 3.4]]) { ballR(g, x, y, w, 1.8, 0, Fg, { I: 0.15 }); bline(g, x - w + 1, y + 1.2, x + w - 1, y + 1.2, Fg[1]); }
  // the knothole eyes, angry
  eye(g, cx - 11, top + h * 0.28, 2.6, 2, EYE); eye(g, cx - 1, top + h * 0.24, 2.6, 2, EYE); brow(g, cx - 11, top + h * 0.28, 2.6, 1, Bd, 1.1); brow(g, cx - 1, top + h * 0.24, 2.6, -1, Bd, 1.1);
  // the hollow: a mouth ringed with splinter teeth; deep inside, small eyes look back
  const mw = 11 + (open ? 2 : 0), mh = 8 + (open ? 5 : 0) + br * 0.4, mx = cx - 6;
  oval(g, mx, my, mw + 1.4, mh + 1.2, In[1]); oval(g, mx, my, mw, mh, '#120806');
  teeth(g, mx - mw + 2, my - mh + 0.4, 7, 3, 2.6, In, 1); teeth(g, mx - mw + 3.5, my + mh - 0.4, 6, 3, 2.2, In, -1);
  for (const [x, y] of [[-3, -1], [3, 1]]) { bpx(g, mx + x - 0.7, my + y, EYE); bpx(g, mx + x + 0.7, my + y, EYE); }
  if (open) { const tw = [0, 2, 4, 2][f]; limb(g, [[mx, my + 2, 2.6], [mx - 12, my + 4, 2.2], [mx - 22, my - 1 - tw * 0.5, 1.6]], Vn); for (const t of [0.35, 0.7]) { const x = mx - 22 * t, y = my + 3 - t * 3; ballR(g, x, y - 2, 2, 1, -0.6, RMP('#7aa83a')); } }
  if (P2) glow(g, [[cx + 6, top + 10], [cx + 10, top + 20], [cx + 7, top + 30]], '#e8ffa0', '#7ae03a', 0.5 + (f % 2) * 0.2);
  motes(g, 10, 82, 40, 6, f, ['#c8ff5a', '#ffe080']);
  return g;
};

// ---------- the First Fallen. A skeleton king in a long robe, antlers grown up through his crown while he waited; a sceptre with a violet flame ----------
const FALLEN = ({ E, pose, P2, f }) => {
  const g = BA3.mk(78, 100); g.rim = '#ead6ff';
  const Rb = RMP('#4e2a66'), Au = RMP('#e2b048'), Bn = RMP(BONE), An = RMP('#8a7262'), Er = RMP('#eee8e0'), GL = '#c8a0ff', HL = '#7a3aff', heat = heatOf(f);
  const wind = pose === 1, lunge = pose === 2, air = pose === 3, lean = lunge ? 6 : wind ? -3 : 0, sx = y => -lean * (96 - y) / 96, sw = [0, 0.7, 1.4, 0.7][f], hem = air ? 88 : 97;
  // the far arm: bone, its hand cupping a violet flame
  limb(g, [[48 + sx(38), 38, 1.8], [56, 50, 1.5], [58, 60, 1.3]], Bn); hand(g, 58, 61, Math.PI / 2 - 0.3, Bn, Bn, 4, 4, 1.2); glow(g, [[59, 64], [60, 60]], '#ffffff', HL, 0.6);
  // the robe
  poly(g, [[28 + sx(34), 34], [48 + sx(34), 34], [60, hem - 4], [56 + sw, hem], [50, hem - 3], [44, hem + 0.5], [38, hem - 3], [32 - sw, hem], [24, hem - 3], [16, hem - 6]], Rb, { band: (x, y) => x > 46 ? 1 : 2 });
  for (const x of [24, 31, 46, 53]) for (let y = 40; y < hem - 2; y += 0.5) { const xx = x + (y - 40) * (x - 38) / 60; if (g.get(Math.round(xx * BK), Math.round(y * BK))) bpx(g, xx, y, Rb[1]); }
  for (const [a, b] of [[[34, 36], [30, hem - 3]], [[42, 36], [46, hem - 3]]]) { bline(g, a[0] + sx(36), a[1], b[0], b[1], Au[2]); bline(g, a[0] + sx(36) + 0.7, a[1], b[0] + 0.7, b[1], Au[4]); }
  // the robe hangs open on his ribs and a violet heart
  poly(g, [[34 + sx(38), 38], [42 + sx(38), 38], [44, 60], [32, 60]], RMP('#140a18'));
  for (let r = 0; r < 4; r++) { const y = 41 + r * 4.4; for (const s of [-1, 1]) limb(g, [[38 + sx(y), y, 0.8], [38 + sx(y) + s * 4, y + 1.4, 0.7], [38 + sx(y) + s * 5, y + 3, 0.5]], Bn); }
  ball(g, 38 + sx(50), 50, 2.6 + (f % 2) * 0.4, 2.8, RMP('#9a60ff'), { I: 0.3 }); glow(g, [[37 + sx(50), 50], [39 + sx(50), 50]], '#ffffff', HL, heat);
  ballR(g, 38 + sx(34), 34, 13, 4, 0, Er); for (let k = 0; k < 7; k++) bpx(g, 28 + sx(34) + k * 3.4, 34 + (k % 2) * 1.4, '#1a1418'); // an ermine collar
  // the head: a crowned skull with a ghost of a beard, eyes like violet stars, antlers grown up through the crown
  const hx = 36 + sx(22), hy = 22 + [0, -0.3, -0.6, -0.3][f];
  const ant = (pts, tines) => { limb(g, pts, An); for (const [a, b] of tines) tube(g, ...a, 0.9, ...b, 0.3, An); };
  ant([[hx - 4, hy - 7, 1.7], [hx - 11, hy - 13, 1.3], [hx - 15, hy - 20, 0.6]], [[[hx - 8, hy - 11], [hx - 9, hy - 18]], [[hx - 13, hy - 16], [hx - 19, hy - 15]], [[hx - 11, hy - 13], [hx - 17, hy - 10]]]);
  ant([[hx + 4, hy - 7, 1.7], [hx + 11, hy - 13, 1.3], [hx + 16, hy - 20, 0.6]], [[[hx + 8, hy - 11], [hx + 8, hy - 18]], [[hx + 13, hy - 16], [hx + 19, hy - 16]], [[hx + 11, hy - 13], [hx + 18, hy - 11]]]);
  for (let i = 0; i < 7; i++) { const x0 = hx - 4 + i * 1.3, l = 10 + (i % 3) * 5, w = Math.sin(f * 0.8 + i); for (let y = 0; y < l; y += 0.5) bpx(g, x0 + w * y / l, hy + 6 + y, y % 3 < 1 ? '#d8c8f0' : '#9a88b8'); }
  ballR(g, hx, hy, 7, 8, 0, Bn); ballR(g, hx, hy + 5, 5, 3, 0, Bn);
  eye(g, hx - 3, hy - 0.6, 1.9, 1.6, GL); eye(g, hx + 3, hy - 0.6, 1.9, 1.6, GL); brow(g, hx - 3, hy - 0.6, 1.9, 1, Bn, 0.8); brow(g, hx + 3, hy - 0.6, 1.9, -1, Bn, 0.8);
  poly(g, [[hx - 0.8, hy + 2.6], [hx + 0.8, hy + 2.6], [hx, hy + 1]], RMP('#140a10'));
  grin(g, hx, hy + 4.8, 4.4, 2.4, 1.2, Bn, 6);
  ballR(g, hx, hy - 6.4, 7.6, 1.9, 0, Au, { metal: true }); for (let i = 0; i < 5; i++) { const x = hx - 6 + i * 3; tube(g, x, hy - 7, 0.9, x, hy - 10.5 - (i % 2 ? 0 : 1.5), 0.3, Au, { metal: true }); } bpx(g, hx, hy - 6.4, '#ff3a5a');
  // the near arm and the long sceptre with its flame
  const sh = [28 + sx(36), 38], hd = lunge ? [10, 44] : wind ? [24 + sx(16), 16] : air ? [16, 52] : [20, 58];
  poly(g, [[sh[0] + 4, sh[1] - 3], [sh[0] - 4, sh[1] - 2], [(sh[0] + hd[0]) / 2 - 4, (sh[1] + hd[1]) / 2 + 4], [(sh[0] + hd[0]) / 2 + 4, (sh[1] + hd[1]) / 2 + 2]], Rb); // the sleeve
  limb(g, [[(sh[0] + hd[0]) / 2, (sh[1] + hd[1]) / 2 + 2, 1.5], [...hd, 1.3]], Bn); hand(g, hd[0], hd[1], Math.PI / 2, Bn, Bn, 4, 4, 1);
  const [T, Bt] = lunge ? [[3, 42], [30, 47]] : wind ? [[36, 3], [14, 28]] : air ? [[6, 38], [30, 66]] : [[20, 32], [20, 95]];
  tube(g, ...Bt, 1, ...T, 1, Au, { metal: true }); for (let t = 0.15; t < 0.95; t += 0.2) { const x = Bt[0] + (T[0] - Bt[0]) * t, y = Bt[1] + (T[1] - Bt[1]) * t; ball(g, x, y, 1.3, 1.3, Au, { metal: true }); }
  ball(g, T[0], T[1], 3.4, 3.4, RMP('#9a60ff'), { I: 0.3 }); glow(g, [[T[0], T[1] - 1], [T[0], T[1] - 5 - (f % 2)]], '#ffffff', HL, 0.7);
  if (P2) motes(g, 10, 66, 90, 7, f, ['#c8a0ff', '#ffffff']);
  return g;
};

// ---------- the Veiled Cantor. Above, a thin veiled singer with censers swinging on chains; below the waist, an iron chandelier of candles and little skulls ----------
const CANTOR = ({ E, pose, P2, f }) => {
  const g = BA3.mk(84, 112), cx = 42; g.rim = '#ffb070';
  const Ir = RMP('#4a4048'), Wx = RMP('#e8dcc0'), Vl = RMP('#2e161c'), Sk = RMP('#c8a898'), HOT = '#ffd070', HALO = '#ff5a10', p = pose % 4, sw = [0, 1, 2, 1][(p + f) % 4], ssw = [0, 0.8, 0, -0.8][(p + f) % 4];
  const candle = (x, y, h) => { brect(g, x - 1.5, y - h, 3, h, Wx[2]); bpx(g, x - 1, y - h, Wx[4]); bpx(g, x + 0.4, y - h + 1, Wx[1]); bpx(g, x - 1.2, y - h + 1.5, Wx[3]);
    const fl = 1 + (P2 ? 0.7 : 0); ball(g, x + (f % 2 ? 0.3 : -0.3), y - h - 1.6 * fl, 0.9 * fl, 1.6 * fl, RMP(HOT), { flat: true, I: 0.3 }); bpx(g, x, y - h - 1, '#ffffff'); };
  const lx = y => cx + ssw * (y - 46) / 12;
  tube(g, cx, 46, 3.8, lx(98), 98, 2.4, Ir, { metal: true }); tube(g, lx(98), 98, 1.6, lx(108), 108, 0.3, Ir, { metal: true });
  for (const [y, w] of [[62, 24], [78, 18], [92, 11]]) { const x0 = lx(y); ball(g, x0, y, 4.4, 3.2, Ir, { metal: true });
    for (const s of [-1, 1]) { const ex = x0 + s * w, ey = y - 2; limb(g, [[x0, y, 2.2], [x0 + s * w * 0.5, y + 3.6, 1.8], [ex, ey, 1.6]], Ir, { metal: true }); ballR(g, ex, ey - 0.4, 3, 1.4, 0, Ir, { metal: true }); candle(ex, ey - 1, 5 + ((y + s * 3) & 3));
      const hx = x0 + s * w * 0.5, hy = y + 3.4, d = sw * 0.5; bline(g, hx, hy, hx, hy + 4 + d, '#2a2428'); ball(g, hx, hy + 6 + d, 2.2, 2, RMP(BONE)); bpx(g, hx - 0.5, hy + 5.4 + d, '#140a08'); bpx(g, hx + 0.5, hy + 5.4 + d, '#140a08'); } }
  // her body: thin, wrapped in a black veil that pours down over the top of the chandelier
  poly(g, [[cx - 8, 23], [cx + 8, 23], [cx + 13, 44], [cx + 19, 56], [cx - 19, 56], [cx - 13, 44]], Vl, { band: () => 2 });
  for (const x of [-8, -3, 2, 7]) for (let y = 28; y < 54; y += 0.5) { const xx = cx + x + (y - 28) * x / 40; if (g.get(Math.round(xx * BK), Math.round(y * BK))) bpx(g, xx, y, Vl[3]); }
  for (let i = 0; i < 8; i++) { const x = cx - 17 + i * 5, l = 4 + ((i * 5) % 3) * 3; poly(g, [[x - 2, 53], [x + 2, 53], [x + Math.sin(f + i), 53 + l]], Vl); }
  // arms spread wide, swinging censers on chains
  for (const s of [-1, 1]) { const up = s < 0 ? sw : -sw, sh = [cx + s * 5, 28], el = [cx + s * 16, 30 + up], hd = [cx + s * 26, 26 + up * 1.4];
    limb(g, [[...sh, 2.4], [...el, 2], [...hd, 1.7]], Sk); hand(g, hd[0], hd[1], s < 0 ? -2.6 : -0.5, Sk, RMP('#3a2a24'), 5, 4, 1);
    poly(g, [[sh[0], sh[1] - 2], [el[0] + s, el[1] - 1.4], [el[0], el[1] + 5], [sh[0] + s * 2, sh[1] + 6]], Vl);
    const cxn = hd[0] + s * 2 + Math.sin(f * 0.8 + s) * 2, cyn = hd[1] + 14; bline(g, hd[0], hd[1] + 1, cxn, cyn - 2.4, '#5a5058'); ball(g, cxn, cyn, 2.6, 2.4, RMP('#9a7a40'), { metal: true }); for (const a of [0.4, 1.6, 2.8]) bpx(g, cxn + Math.cos(a) * 1.4, cyn - 0.6, HOT);
    for (let k = 0; k < 3; k++) { const t = (f + k * 1.3) % 4; ball(g, cxn + s * 0.5 + k * 0.4, cyn - 3 - k * 2.4 - t, 1 + k * 0.4, 0.9 + k * 0.3, RMP('#6a6068'), { flat: true }); } }
  // the head: hidden under the veil; only the singing mouth and two embers of eyes show through
  const hx = cx, hy = 14; poly(g, [[hx - 8, hy - 2], [hx + 8, hy - 2], [hx + 12, hy + 14], [hx - 12, hy + 14]], Vl, { band: () => 2 }); ball(g, hx, hy, 9, 9.6, Vl); ballR(g, hx, hy - 6, 6, 2.2, 0, Vl, { I: 0.3 });
  for (const s of [-1, 1]) { oval(g, hx + s * 3, hy - 1, 1.4, 0.8, '#ff9a3a'); bpx(g, hx + s * 3, hy - 1, '#fff0c0'); }
  const mo = 2.6 + (f % 2) * 0.7 + (p % 2 ? 0.5 : 0); oval(g, hx, hy + 5, 2.6, mo, '#200406'); oval(g, hx, hy + 5 + mo * 0.25, 1.6, mo * 0.6, HOT); glow(g, [[hx - 1, hy + 5], [hx + 1, hy + 5]], '#ffffff', HALO, 0.4);
  teeth(g, hx - 2, hy + 5 - mo + 0.4, 3, 1.8, 1, RMP(BONE), 1);
  if (p % 2 || P2) for (let r = 6; r <= (P2 ? 16 : 11); r += 5) for (let a = 0.5; a < 2.6; a += 0.14) bpx(g, hx + Math.cos(a) * r, hy + 6 + Math.sin(a) * r * 0.6, r > 10 ? '#ff9a3a' : '#ffe0a0');
  motes(g, cx - 24, cx + 24, 100, 7, f, ['#ffb040', '#ff6a20']);
  return g;
};

// ---------- the Glacier Colossus. A giant of faceted ice with one great eye; the keepers it froze are still inside it ----------
const GLACIER = ({ E, pose, P2, f }) => {
  const g = BA3.mk(94, 88); g.rim = '#ecfcff';
  const Ic = RMP('#86cdee'), Id = RMP('#4a8ec0'), Iw = RMP('#d2f0ff'), EYE = '#c8faff', HALO = '#3ac0ff';
  const br = [0, 0.5, 1, 0.5][f] + (pose === 1 ? 0.6 : 0), raise = pose === 2, slam = pose === 3, curl = pose === 4, by = br + (slam ? 4 : 0) + (curl ? 14 : 0);
  const P = pts => pts.map(([x, y]) => [x, y + by]);
  if (!curl) for (const [x, R] of [[58, Id], [32, Ic]]) { poly(g, [[x - 7, 66], [x + 7, 66], [x + 9, 86], [x - 9, 86]], R); bline(g, x + 1, 67, x - 1, 85, R[1]); }
  if (!curl) { limb(g, [[72, 30 + by, 7], [80, 48 + by * 0.6, 6], [82, 64, 6.4]], Id, { flat: true }); for (const [x, y, h, l] of [[78, 66, 7, -2], [83, 66, 9, 1], [87, 68, 6, 3]]) shard(g, x, y, h, l, Id, 2.4); }
  // the body: big flat faces of ice, the light catching the upper ones
  poly(g, P([[22, 46], [42, 44], [50, 24], [58, 34], [56, 52], [44, 64], [26, 62]]), Ic);
  poly(g, P([[24, 30], [40, 14], [50, 24], [42, 44], [22, 46]]), Iw);
  poly(g, P([[40, 14], [62, 12], [76, 26], [58, 34], [50, 24]]), Ic);
  poly(g, P([[58, 34], [76, 26], [80, 48], [68, 62], [56, 52]]), Id);
  poly(g, P([[26, 62], [44, 64], [56, 52], [68, 62], [60, 70], [30, 70]]), Id);
  // the keepers frozen inside, dim shapes with their lanterns still lit
  for (const [x, y, a] of [[40, 42, 0.3], [56, 50, -0.4], [32, 56, 0.1], [64, 36, 0.5]]) { const X = x, Y = y + by, c = mix('#1e3456', '#4a8ec0', 0.25);
    ball(g, X, Y - 4, 1.5, 1.5, RMP(c), { flat: true }); tube(g, X, Y - 2.6, 1.2, X + a * 2, Y + 3, 1.4, RMP(c), { flat: true }); tube(g, X, Y - 1.6, 0.6, X - 3, Y - 4 + a * 3, 0.5, RMP(c), { flat: true }); bpx(g, X + 2.4, Y + 0.6, '#ffe8a0'); }
  for (let k = 0; k < 6; k++) bline(g, 24 + k * 9, 20 + by + (k % 2) * 8, 30 + k * 9, 30 + by + (k % 2) * 8, Iw[3]); // streaks in the ice
  for (const [x, y, h, l] of [[46, 16, 10, -2], [56, 13, 14, 1], [66, 16, 10, 3], [74, 24, 7, 4]]) shard(g, x, y + by, h, l, Iw, 2.6);
  if (P2) for (const pts of [[[44, 30], [48, 40], [44, 50]], [[60, 40], [64, 52]]]) glow(g, P(pts), '#ffffff', HALO, heatOf(f));
  // the head: a block of ice with one great eye, a crown of spikes and a grin of icicles
  const hx = 30, hy = 19 + by;
  poly(g, [[hx - 10, hy - 6], [hx + 6, hy - 10], [hx + 12, hy], [hx + 8, hy + 10], [hx - 8, hy + 10], [hx - 12, hy + 2]], Ic);
  poly(g, [[hx - 10, hy - 6], [hx + 6, hy - 10], [hx + 4, hy - 3], [hx - 9, hy]], Iw);
  for (const [x, h, l] of [[-8, 5, -2], [-3, 7, -1], [2, 8, 0], [7, 6, 2]]) shard(g, hx + x, hy - 6 - (x > 0 ? 2 : 0), h, l, Iw, 2);
  eye(g, hx - 1, hy + 1, 4, 3.2, EYE); glow(g, [[hx - 3, hy + 1], [hx + 1, hy + 1]], '#ffffff', HALO, 0.3); oval(g, hx - 1, hy + 1, 1, 2.2, '#0a2040');
  brow(g, hx - 1, hy - 0.4, 4.4, 0, Iw, 1.2);
  grin(g, hx - 1, hy + 7, 7, 2.6, 1.6, Iw, 8, '#0a1a34');
  // the near arm: a column of ice ending in a fist of crystal
  if (!curl) { const sh = [18, 40 + by], el = raise ? [6, 28] : slam ? [8, 58 + by] : [9, 55 + by], fs = raise ? [10, 12] : slam ? [5, 79] : [10, 71 + br];
    ball(g, sh[0], sh[1], 8, 7, Iw, { flat: true }); limb(g, [[...sh, 6], [...el, 5.4]], Ic, { flat: true }); limb(g, [[...el, 5.4], [...fs, 6]], Ic, { flat: true }); ball(g, el[0], el[1], 5.4, 5, Id, { flat: true });
    ball(g, fs[0], fs[1], 7.4, 6.6, Ic); for (const [dx, dy, h, l] of [[-5, -2, 6, -3], [-2, -5, 7, -1], [2, -5, 6, 1]]) shard(g, fs[0] + dx, fs[1] + dy, h, l, Iw, 2); }
  else { ball(g, 18, 66, 8, 6, Ic); }
  if (!curl) for (let k = 0; k < 4; k++) ball(g, 18 + k * 14, 86, 5 + (k + f) % 2, 1.6, RMP('#dff4ff'), { flat: true, I: 0.2 }); // cold mist at its feet
  motes(g, 4, 90, 4, 7, f, ['#ffffff', '#c8ecff'], 1);
  return g;
};

// ---------- the Shiver Matriarch. A great ice centipede arched like a bridge, a crown of frost on her head, pincers like sickles,
// and her eggs frozen along her back ----------
const MATRIARCH = ({ E, pose, P2, f }) => {
  const g = BA3.mk(118, 70); g.rim = '#dcf8ff';
  const Sh = RMP('#a4c8de'), Sd = RMP('#3c5274'), Lg = RMP('#6a88a8'), Eg = RMP('#e2f6ff'), Cw = RMP('#f0f8ff'), EYE = '#8af4ff';
  const br = [0, 0.5, 1, 0.5][f] + (pose === 1 ? 0.5 : 0), cr = pose === 2, air = pose === 3, open = pose === 4;
  const N = 10, base = cr ? 56 : air ? 42 : 52 - br * 0.5, archH = cr ? 4 : air ? 14 : 10;
  const seg = i => { const t = i / (N - 1); return [26 + i * 8.6, base - Math.sin(t * Math.PI) * archH - (open && i < 3 ? (3 - i) * 5 : 0), 7.4 - Math.abs(t - 0.35) * 3.4]; };
  for (let i = 1; i < N; i++) { const [x, y] = seg(i), ph = (i + f) % 2; limb(g, [[x + 1, y + 2, 1], [x + 4, y - 3, 0.9], [x + 5 - ph, air ? y + 10 : 66, 0.4]], Sd); }
  { const [x, y] = seg(N - 1); tube(g, x + 3, y, 1.4, x + 14, y - 6, 0.3, Sd); tube(g, x + 3, y + 1, 1.4, x + 15, y + 3, 0.3, Sd); }
  for (let i = N - 1; i >= 1; i--) { const [x, y, r] = seg(i); ballR(g, x, y, r * 0.78, r, 0, Sh); bline(g, x + r * 0.62, y - r + 1, x + r * 0.62, y + r - 1, Sh[0]); ballR(g, x - 1, y - r * 0.55, r * 0.5, 1.4, 0, Sh, { I: 0.3 });
    if (i >= 3 && i <= 8 && i % 2 === 1) { const ex = x, ey = y - r - 2.6; ball(g, ex, ey, 3.4, 3, Eg, { flat: true, I: 0.1 }); for (let k = 0; k < 5; k++) { const a = k * 1.2; bpx(g, ex + Math.cos(a) * 1.3, ey + Math.sin(a) * 1.1, Sd[1]); } bpx(g, ex - 1.4, ey - 1.4, '#ffffff'); }
    else if (i >= 2 && i <= 8) shard(g, x, y - r + 1, 5 + (i % 3), (i % 2) - 0.5, Eg, 1.6); }
  for (let i = 1; i < N; i++) { const [x, y] = seg(i), ph = (i + f) % 2; limb(g, [[x - 1, y + 3, 1.2], [x - 4 + ph, y - 1, 1], [x - 6 + ph, air ? y + 12 : 68, 0.5]], Lg); bpx(g, x - 6 + ph, air ? y + 12 : 68, Cw[3]); }
  // the head: armoured, crowned with frost, eyes over a grin, sickle pincers
  const [hx, hy] = seg(0);
  for (const s of [-1, 1]) limb(g, [[hx - 3, hy - 6, 0.7], [hx - 10, hy - 14 - s * 2, 0.6], [hx - 18, hy - 15 - s * 3, 0.4], [hx - 22, hy - 11 - s * 3, 0.2]], Lg); // antennae
  ball(g, hx, hy, 9.4, 8.4, Sh); ballR(g, hx + 1, hy - 4, 8, 3.6, 0, Sh, { I: 0.25 });
  for (const [x, h, l] of [[-5, 6, -1.5], [-1, 8, -0.5], [3, 7, 0.5], [6.5, 5, 1.5]]) shard(g, hx + x, hy - 6.6, h, l, Eg, 1.6);
  eye(g, hx - 3.6, hy - 0.6, 2.4, 1.8, EYE); eye(g, hx + 2.6, hy - 1.4, 2.4, 1.8, EYE); brow(g, hx - 3.6, hy - 0.6, 2.4, 1, Sh, 0.9); brow(g, hx + 2.6, hy - 1.4, 2.4, -1, Sh, 0.9);
  eye(g, hx - 6.8, hy + 1.8, 1, 0.9, EYE); eye(g, hx + 6, hy + 1, 1, 0.9, EYE);
  grin(g, hx - 1, hy + 3.6, 5, 2.4, 1.2, Cw, 6);
  for (const s of [-1, 1]) { const sp = open ? 4 : 1.4; limb(g, [[hx - 5, hy + 4 + s * 0.6, 1.6], [hx - 11, hy + 5 + s * sp, 1.2], [hx - 15, hy + 2 + s * sp * 1.4, 0.7], [hx - 14, hy - 1 + s * sp * 1.8, 0.2]], Cw); }
  if (P2) for (let i = 2; i < N; i += 2) { const [x, y] = seg(i); glow(g, [[x - 2, y], [x + 2, y]], '#ffffff', '#3ac0ff', heatOf(f)); }
  motes(g, 4, 114, 4, 7, f, ['#ffffff', '#c8ecff'], 1);
  return g;
};

// ---------- the Frostbitten Carrion. A huge carrion fly with frost along its veined wings, red eyes like split fruit,
// and a frozen skull clutched in its legs ----------
const CARRION = ({ E, pose, P2, f }) => {
  const g = BA3.mk(124, 88), cx = 62; g.rim = '#d4eeff';
  const Bd = RMP('#3e4c5e'), Hr = RMP('#8ca2b6'), Wg = RMP('#cfe6f6'), Ey = RMP('#d0343e'), Ic = RMP('#bfe8fa'), Bn = RMP(BONE), Wt = RMP('#f0f8ff');
  const wy = [-14, -4, 8, -4][pose % 4], bob = [0, 0.5, 1, 0.5][f];
  // four long veined wings, frost creeping in from their edges
  for (const [k, len, w, a0] of [[1, 34, 5.6, 0.15], [0, 46, 7.6, -0.5]]) for (const s of [-1, 1]) {
    const a = a0 + wy * 0.022 * (k ? 0.6 : 1), ang = s > 0 ? a : Math.PI - a, ca = Math.cos(ang), sa = Math.sin(ang), X0 = cx + s * 7, Y0 = 30 + bob + k * 5, pts = [];
    for (let i = 0; i < 18; i++) { const t = i / 18 * Math.PI * 2, u = (Math.cos(t) + 1) / 2 * len, v = Math.sin(t) * w * (0.6 + 0.4 * Math.sin((Math.cos(t) + 1) / 2 * Math.PI)); pts.push([X0 + ca * u - sa * v, Y0 + sa * u + ca * v]); }
    poly(g, pts, k ? RMP('#b8d4e8') : Wg, { band: () => 3 });
    for (const t of [0.3, 0.55, 0.8, 1]) for (const v of [-0.5, 0, 0.5]) { const u = t * len, vv = v * w * 0.8; bline(g, X0, Y0, X0 + ca * u - sa * vv, Y0 + sa * u + ca * vv, Wg[1]); }
    for (let i = 0; i < 6; i++) { const u = len * (0.45 + i * 0.09), vv = w * (i % 2 ? 0.7 : -0.7); bpx(g, X0 + ca * u - sa * vv, Y0 + sa * u + ca * vv, '#ffffff'); }
    BA3.erase(g, X0 + ca * len * 0.7 - sa * w * 0.9, Y0 + sa * len * 0.7 + ca * w * 0.9, 1.4); }
  // legs, frozen at the joints, clutching a skull in a block of ice
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x0 = cx + s * (3 + k * 2), y0 = 40 + bob + k * 2, kx = cx + s * (12 + k * 3), ky = 46 + bob + k * 4, fx = k === 0 ? cx + s * 4 : cx + s * (10 + k * 4), fy = k === 0 ? 62 + bob : 60 + bob + k * 3;
    limb(g, [[x0, y0, 1.3], [kx, ky, 1.1], [fx, fy, 0.7]], Bd); ball(g, kx, ky, 1.7, 1.5, Ic, { flat: true, I: 0.2 }); tube(g, fx, fy, 0.5, fx + s * 1.4, fy + 1.6, 0.2, Hr); }
  oval(g, cx, 66 + bob, 6, 5, '#cfeefc'); ball(g, cx, 66 + bob, 3.6, 3.2, Bn); oval(g, cx - 1.3, 65.6 + bob, 0.9, 1, '#140a08'); oval(g, cx + 1.3, 65.6 + bob, 0.9, 1, '#140a08'); bline(g, cx - 5, 62 + bob, cx - 2, 70 + bob, '#ffffff');
  // the abdomen: banded, hairy, hung with icicles
  ballR(g, cx, 52 + bob, 10, 13, 0, Bd); for (let k = 0; k < 4; k++) { const y = 44 + k * 4.6 + bob; bline(g, cx - 9 + k, y, cx + 9 - k, y, Hr[2]); bline(g, cx - 9 + k, y + 0.8, cx + 9 - k, y + 0.8, Bd[0]); }
  for (const [x, l] of [[-4, 4], [0, 6], [4, 3]]) for (let j = 0; j < l + (f % 2); j += 0.5) bpx(g, cx + x, 64 + bob + j, j > l - 1 ? '#ffffff' : '#a8dcf8');
  // the thorax, bristling
  ball(g, cx, 34 + bob, 11, 10, Bd); strokes(g, cx - 11, 24 + bob, cx + 11, 44 + bob, Math.PI / 2, 2, 3, -0.15);
  for (let a = Math.PI * 1.1; a < Math.PI * 1.9; a += 0.22) tube(g, cx + Math.cos(a) * 10, 34 + bob + Math.sin(a) * 9, 0.4, cx + Math.cos(a) * 13, 34 + bob + Math.sin(a) * 12, 0.2, Bd);
  // the head: two huge red eyes, a grin of small teeth, a sucking mouth dripping ice
  ball(g, cx, 19 + bob, 8.6, 7.4, Bd);
  for (const s of [-1, 1]) { const ex = cx + s * 5.4, ey = 16.4 + bob; ball(g, ex, ey, 5, 6, Ey, { I: 0.1 }); for (let y = -4.8; y <= 4.8; y += 1.4) for (let x = -3.8; x <= 3.8; x += 1.4) if ((x / 4.4) ** 2 + (y / 5.6) ** 2 < 0.9) bpx(g, ex + x + (Math.abs(y * 5) % 2 ? 0.7 : 0), ey + y, Ey[1]);
    bpx(g, ex - 1.6, ey - 2.6, '#ffffff'); bpx(g, ex - 0.8, ey - 3.2, '#ffd0d0'); ballR(g, ex - s * 0.6, ey - 5.6, 4.2, 1.2, s * 0.35, Bd, { I: 0.1 }); }
  grin(g, cx, 23.4 + bob, 4, 2, 1, Wt, 6);
  limb(g, [[cx, 26 + bob, 1.6], [cx - 1, 31 + bob, 1.2]], Hr); ballR(g, cx - 1, 32.4 + bob, 2.4, 1.2, 0, Hr); bline(g, cx - 1, 33.6 + bob, cx - 1, 36 + bob + (f % 2), '#cfeefc');
  for (const s of [-1, 1]) limb(g, [[cx + s * 2, 12 + bob, 0.6], [cx + s * 4, 7 + bob, 0.5], [cx + s * 7, 6 + bob, 0.3]], Hr);
  if (P2) for (const s of [-1, 1]) glow(g, [[cx + s * 5.4, 14 + bob], [cx + s * 5.4, 19 + bob]], '#ffd0d0', '#ff3040', 0.4);
  motes(g, 4, 120, 6, 7, f, ['#ffffff', '#c8ecff'], 1);
  return g;
};

// ---------- the Cinder King. A hunched mountain of black crust split by rivers of fire; his crown is melting off his head,
// a mane of flame streams behind him, and one arm ends in a cleaver of obsidian ----------
const CINDER = ({ E, pose, P2, f }) => {
  const g = BA3.mk(74, 86); g.rim = '#ff9a50';
  const Cr = RMP('#3c3236'), Cd = RMP('#241c20'), Au = RMP('#c89040'), HOT = '#ffe080', HALO = '#ff3a10', heat = heatOf(f);
  const wind = pose === 1, lunge = pose === 2, air = pose === 3, lean = lunge ? 6 : wind ? -3 : 0, sx = y => -lean * (82 - y) / 82;
  const seam = (pts, k = 1) => glow(g, pts, HOT, HALO, heat * k);
  const flame = (x, y, h, w) => { const s = Math.sin(f * 1.6 + x) * 1.5; poly(g, [[x - w, y], [x + w, y], [x + w * 0.4 + s, y - h * 0.6], [x + s * 1.4, y - h], [x - w * 0.5 + s, y - h * 0.5]], RMP('#ff7a20'), { band: () => 3 }); poly(g, [[x - w * 0.5, y], [x + w * 0.5, y], [x + s, y - h * 0.6]], RMP('#ffd060'), { band: () => 3 }); };
  for (const [x, R] of [[46, Cd], [32, Cr]]) { if (air) limb(g, [[x + sx(64), 62, 5], [x - 4, 70, 4], [x - 2, 76, 3.6]], R); else { limb(g, [[x + sx(64), 62, 5.4], [x, 74, 4.6], [x, 82, 4.4]], R); poly(g, [[x - 7, 85], [x - 6, 80], [x + 5, 80], [x + 6, 85]], R); } }
  seam([[32, 66], [31, 74], [33, 80]], 0.7);
  limb(g, [[52 + sx(36), 36, 5], [60, 48, 4.4], [62, 58, 4.4]], Cd); ball(g, 62, 60, 5.4, 5, Cd); for (let k = 0; k < 2; k++) { const l = 2 + ((f + k) % 3); for (let j = 0; j < l; j += 0.5) bpx(g, 60 + k * 3, 65 + j, j > l - 1 ? HOT : '#ff7a20'); }
  flame(52 + sx(26), 26, 12, 4);
  ball(g, 40 + sx(46), 46, 17, 16, Cr); ball(g, 38 + sx(32), 34, 18, 11, Cr);
  for (const pts of [[[32, 32], [36, 40], [33, 48], [38, 56]], [[46, 30], [44, 38], [49, 46]], [[26, 42], [30, 50]], [[42, 48], [46, 56], [44, 60]]]) seam(pts.map(([x, y]) => [x + sx(y), y]));
  ball(g, 40 + sx(48), 48, 4.6, 4.2, RMP('#ffb040'), { I: 0.3 }); seam([[38 + sx(48), 48], [42 + sx(48), 48]], 1.2);
  // the head: sunk low, a mane of fire, white-hot eyes and a molten grin, the crown sliding off
  const hx = 24 + sx(24), hy = 26 + [0, -0.3, -0.6, -0.3][f];
  for (let k = 0; k < 5; k++) flame(hx + 3 + k * 2.6, hy - 4, 8 + (k % 2) * 3, 2.2);
  ball(g, hx, hy, 9.4, 8.6, Cr); seam([[hx + 3, hy - 6], [hx + 5, hy - 1]], 0.8);
  eye(g, hx - 3.4, hy - 0.6, 2, 1.4, '#ffffff'); eye(g, hx + 2.6, hy - 1, 2, 1.4, '#ffffff'); brow(g, hx - 3.4, hy - 0.6, 2, 1, Cr, 1); brow(g, hx + 2.6, hy - 1, 2, -1, Cr, 1);
  grin(g, hx - 0.6, hy + 3.4, 5.4, 2.8, 1.6, RMP('#2a2024'), 7, HOT);
  ballR(g, hx + 1, hy - 6, 7, 1.8, 0.3, Au, { metal: true }); for (let i = 0; i < 4; i++) { const x = hx - 4 + i * 3.4, y = hy - 7.6 + i * 1.1; tube(g, x, y, 0.9, x + 0.6, y - 3.4, 0.3, Au, { metal: true }); }
  for (const [x, l] of [[hx - 4, 3], [hx + 3, 4 + f % 2]]) for (let j = 0; j < l; j += 0.5) bpx(g, x, hy - 5 + j, j > l - 1 ? '#ffe8a0' : '#d8a040');
  flame(24 + sx(28), 30, 9, 3.4);
  // the near arm: a cleaver of obsidian, edged with fire
  const hd = lunge ? [10, 40] : wind ? [28 + sx(14), 12] : air ? [14, 46] : [16, 52], sh = [28 + sx(36), 36];
  ball(g, sh[0], sh[1], 8, 7, Cr); limb(g, [[...sh, 5], [(sh[0] + hd[0]) / 2 - 2, (sh[1] + hd[1]) / 2 + 3, 4.4], [...hd, 4]], Cr);
  const dir = lunge ? [-1, 0.05] : wind ? [0.2, -1] : air ? [-0.7, 0.7] : [-0.15, 1], d = Math.hypot(...dir), ux = dir[0] / d, uy = dir[1] / d, px = -uy, py = ux, L = 20, tip = [hd[0] + ux * L, hd[1] + uy * L];
  poly(g, [[hd[0] + px * 4, hd[1] + py * 4], [tip[0] + px * 9, tip[1] + py * 9], [tip[0] + ux * 4 + px * 2, tip[1] + uy * 4 + py * 2], [tip[0] - px * 2, tip[1] - py * 2], [hd[0] - px * 3, hd[1] - py * 3]], RMP('#2a2230'));
  glow(g, [[hd[0] + px * 4.4 + ux * 3, hd[1] + py * 4.4 + uy * 3], [tip[0] + px * 9, tip[1] + py * 9], [tip[0] + ux * 4 + px * 2, tip[1] + uy * 4 + py * 2]], HOT, HALO, heat);
  if (P2) seam([[40 + sx(38), 38], [40 + sx(46), 46], [36 + sx(54), 54]], 1.4);
  motes(g, 10, 64, 30, 6, f, ['#ffb040', '#ff5a20']);
  return g;
};

// ---------- each pair's second boss gets its own body ----------
{ const SECOND = { bell: [7, KNELL], toad: [2, ROTGULLET], stag: [4, FALLEN], hag: [7, CANTOR], golem: [6, GLACIER], spider: [6, MATRIARCH], crow: [6, CARRION], regent: [7, CINDER] };
  for (const k in SECOND) { const first = BOSS_ART2[k], [reg, draw] = SECOND[k]; BOSS_ART2[k] = a => (a.region === reg ? draw(a) : first(a)); } }

// ---------- The Hunger Below: the ink monster. A lanky, hunched thing of glossy living ink, dripping as it moves; long arms hanging with
// the elbows bent at its hips and long clawed fingers; legs bent back like a hound's, melting into puddles. Its head is wide and low like a
// deep-sea fish, split by a grin of needle teeth, and from its brow hangs a lure: the sun it swallowed, still glowing ----------
// ---------- The Hunger Below: the studio's own sprite (js/hunger_sprite.js), cut into parts and posed.
// Each part (smoke, legs, body, head, arms) turns about its own joint, and the whole upper body sways on the hips. The output is
// drawn at 1.5x so the boss stands about 175 pixels tall; each output pixel takes the most common colour of 4 samples, so turned
// parts stay crisp. Its red cracks and eyes brighten with the rage and with each phase ----------
const HUNGER_MAKE = S => { // S: the sprite to animate (Boss Studio can hand in an edited one)
  const W = S.w, H = S.h, SC = 1.5, OX = -11, OY = -8, WO = Math.ceil((W - 2 * OX) * SC), HO = Math.ceil((H - OY + 1) * SC);
  const src = new Int8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = S.rows[y][x]; src[y * W + x] = ch === '.' ? -1 : ch.charCodeAt(0) - 97; }
  // which part each pixel belongs to: 0 body, 1 legs, 2 head, 3 near upper arm (left), 4 far upper arm (right), 5 smoke, 6 near forearm, 7 far forearm
  const HEAD = [[36, -1], [71, -1], [71, 30], [58, 36], [44, 34], [36, 24]], LARM = [[-1, 38], [23, 37], [27, 47], [21, 60], [20, 70], [21, 90], [-1, 90]], RARM = [[57, 33], [78, 28], [78, 90], [65, 90], [64, 64], [59, 52]];
  const EL = [11, 60], ER = [67, 59], part = new Int8Array(W * H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (src[y * W + x] < 0) continue; const X = x + 0.5, Y = y + 0.5;
    part[y * W + x] = BA3.inPoly(HEAD, X, Y) ? 2 : BA3.inPoly(LARM, X, Y) ? (y >= EL[1] ? 6 : 3) : BA3.inPoly(RARM, X, Y) ? (y >= ER[1] ? 7 : 4) : (x < 30 && y < 37) || (x < 36 && y < 14) ? 5 : y >= 66 ? 1 : 0; }
  // 2x3 affine transforms: [a, b, c, d, e, f] maps (x, y) to (a x + c y + e, b x + d y + f)
  const I = [1, 0, 0, 1, 0, 0], mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const inv = m => { const det = m[0] * m[3] - m[1] * m[2]; return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det]; };
  const T = (x, y) => [1, 0, 0, 1, x, y], Rp = (a, px, py) => mul(T(px, py), mul([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0], T(-px, -py))), Sp = (sx, sy, px, py) => mul(T(px, py), mul([sx, 0, 0, sy, 0, 0], T(-px, -py)));
  const RED = ['#3e1e24', '#551d25', '#7c1e26', '#c9201e', '#f84e21', '#ff9a40', '#ffd888'], redAt = { d: 0, f: 1, h: 2, k: 3, m: 4 };
  const colour = (i, L) => { const ch = String.fromCharCode(97 + i); if (!(ch in redAt) || !L) return S.pal[i]; if (S.pal[i] !== HUNGER_SPRITE.pal[i]) return mix(S.pal[i], '#ffffff', Math.min(0.45, L * 0.13)); /* a repainted glow keeps its own colour */ const r = redAt[ch]; return RED[Math.min(6, r + (r >= 2 ? L : L > 1 ? 1 : 0))]; };
  return ({ pose, phase, P2, f }) => {
    const P3 = phase >= 3, idle = pose < 4, rage = pose === 4, slam = pose === 5, t = (f + pose) % 4;
    // the pose: one transform per part (legs on their own, the rest riding on the body)
    let body = I, legs = I, head = I, la = I, ra = I, lf = I, rf = I, L = 0, wave = 1.2;
    if (idle) { const bob = [0, 0.7, 1.4, 0.7][t]; body = T(0, bob); head = Rp([0, -0.025, -0.05, -0.025][t], 52, 30); la = Rp([0, 0.035, 0.07, 0.035][t], 22, 41); ra = Rp([0, -0.03, -0.06, -0.03][t], 60, 39); L = [0, 1, 1, 0][t]; }
    if (rage) { const sh = [0, 0.7, 0, -0.7][f]; body = mul(T(sh, 0), Rp(-0.05, 40, 66)); head = Rp(-0.2, 52, 30); la = Rp(0.75, 22, 41); ra = Rp(-0.8, 60, 39); lf = Rp(-0.55, EL[0], EL[1]); rf = Rp(0.6, ER[0], ER[1]); L = 2; wave = 2.2; }
    if (slam) { const bob = [0, 0.5, 1, 0.5][f]; legs = Sp(1.08, 0.86, 40, 116); body = mul(T(2, 7 + bob), Rp(0.14, 40, 66)); head = Rp(0.12, 52, 30); la = Rp(-0.45, 22, 41); ra = Rp(-0.35, 60, 39); L = 1; }
    if (P2) L++; if (P3) L++;
    const M = [mul(body, I), legs, mul(body, head), mul(body, la), mul(body, ra), body, mul(body, mul(la, lf)), mul(body, mul(ra, rf))].map(inv), ORDER = [7, 4, 6, 3, 2, 0, 1, 5]; // top first: arms, head, body, legs, smoke
    const g = new PG(WO, HO), cnt = new Int16Array(32);
    for (let Y = 0; Y < HO; Y++) for (let X = 0; X < WO; X++) { cnt.fill(0); let empty = 0;
      for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++) { const qx = (X + (sx + 0.5) / 2) / SC + OX, qy = (Y + (sy + 0.5) / 2) / SC + OY; let hit = -1;
        for (const k of ORDER) { const m = M[k]; let x = m[0] * qx + m[2] * qy + m[4], y = m[1] * qx + m[3] * qy + m[5];
          if (k === 5) x -= Math.sin(y * 0.45 + t * 1.57) * Math.max(0, (30 - x) / 30) * wave; // the smoke wavers
          const ix = Math.floor(x), iy = Math.floor(y); if (ix < 0 || iy < 0 || ix >= W || iy >= H || part[iy * W + ix] !== k) continue; hit = src[iy * W + ix]; break; }
        if (hit < 0) empty++; else cnt[hit]++; }
      let best = -1, bn = 0; for (let i = 0; i < 32; i++) if (cnt[i] > bn) { bn = cnt[i]; best = i; }
      if (best >= 0 && bn >= empty) g.set(X, Y, colour(best, L)); }
    // the last phase: embers rising off it
    if (P3) for (let k = 0; k < 6; k++) { const x = 30 + ((k * 37) % 90), y = 150 - ((f * 9 + k * 23) % 120); if (g.get(x, y) || g.get(x, y + 3)) { g.set(x, y - 2, k % 2 ? '#ff9a40' : '#ffd888'); g.set(x, y - 3, '#f84e21'); } }
    return g;
  };
};
let HUNGER_ANIM = HUNGER_MAKE(HUNGER_SPRITE);
BOSS_ART2.demon = a => HUNGER_ANIM(a);
// Boss Studio: rebuild a boss's animation from an edited base sprite (null = the original); see boss_custom.js
window.BOSS_REBUILD = { demon: spr => { HUNGER_ANIM = HUNGER_MAKE(spr || HUNGER_SPRITE); } };

// ---------- bosses drawn from the studio's own character sheet (js/boss_sprites.js). Each sprite is cut into parts (skull, arms, bell,
// hammer, jaws, ghosts...) that turn on their own joints; every pose is built from those parts. Drawn 3x bigger (about 2.5-3 times the player's height); bright accents glow ----------
const RIG_INP = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const RIG_ANIM = (spr, rig) => {
  const W = spr.w, H = spr.h, SC = 3, PX = 9, PT = 11, WO = (W + 2 * PX) * SC, HO = (H + PT + 2) * SC, FX = W / 2, FY = H;
  const I = [1, 0, 0, 1, 0, 0], mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const inv = m => { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
  const T = (x, y) => [1, 0, 0, 1, x, y], Rp = (a, px, py) => mul(T(px, py), mul([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0], T(-px, -py))), Sp = (sx, sy, px, py) => mul(T(px, py), mul([sx, 0, 0, sy, 0, 0], T(-px, -py)));
  const parts = rig.parts.concat([{ n: 'body', test: () => true, pv: rig.body || [FX, H * 0.65] }]), idx = {}; parts.forEach((p, i) => (idx[p.n] = i));
  const src = new Int8Array(W * H), own = new Int8Array(W * H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = spr.rows[y][x]; src[y * W + x] = ch === '.' ? -1 : ch.charCodeAt(0) - 97; if (ch !== '.') own[y * W + x] = parts.findIndex(p => p.test(x + 0.5, y + 0.5, src[y * W + x])); }
  const bright = spr.pal.map(h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), s = Math.max(...c) - Math.min(...c); return s > 80 && Math.max(...c) > 200 ? mix(h, '#ffffff', 0.3) : h; });
  const order = rig.order.map(n => idx[n]).concat(parts.map((p, i) => i).filter(i => !rig.order.includes(parts[i].n)));
  return ({ pose, P2, f }) => {
    const t = (f + (rig.fly ? pose : 0)) % 4, s = [0, 1, 2, 1][t], sw = [0, 1, 0, -1][t], r = rig.pose(pose, t, s, sw, !!P2), whole = r.whole || I, world = new Array(parts.length);
    const solve = i => { if (world[i]) return world[i]; const p = parts[i], q = r[p.n] || [], [a = 0, dx = 0, dy = 0, sx = 1, sy = 1] = q, pv = p.pv;
      const local = mul(T(dx, dy), mul(Rp(a, pv[0], pv[1]), Sp(sx, sy, pv[0], pv[1]))), par = p.n === 'body' || p.par === null ? whole : solve(idx[p.par || 'body']);
      return (world[i] = mul(par, local)); };
    const M = parts.map((p, i) => inv(solve(i))), fill = rig.fill ? [inv(solve(idx[rig.fill.par])), rig.fill] : null;
    const glow = P2 || t === 2, g = new PG(WO, HO), cnt = new Int16Array(32);
    for (let Y = 0; Y < HO; Y++) for (let X = 0; X < WO; X++) { cnt.fill(0); let empty = 0;
      for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++) { const qx = (X + (sx + 0.5) / 2) / SC - PX, qy = (Y + (sy + 0.5) / 2) / SC - PT; let hit = -1;
        for (const i of order) { const m = M[i], wv = parts[i].wave; let x = m[0] * qx + m[2] * qy + m[4]; const y = m[1] * qx + m[3] * qy + m[5];
          if (wv) x -= Math.sin(y * wv[2] + f * 1.57) * wv[1] * Math.max(0, (y - wv[0]) / (H - wv[0]));
          const ix = Math.floor(x), iy = Math.floor(y); if (ix < 0 || iy < 0 || ix >= W || iy >= H) continue; const k = iy * W + ix; if (own[k] === i) { hit = src[k]; break; } }
        if (hit < 0 && fill) { const m = fill[0], x = m[0] * qx + m[2] * qy + m[4], y = m[1] * qx + m[3] * qy + m[5]; if (RIG_INP(fill[1].poly, x, y)) hit = fill[1].c; }
        if (hit < 0) empty++; else cnt[hit]++; }
      let best = -1, bn = 0; for (let i = 0; i < 32; i++) if (cnt[i] > bn) { bn = cnt[i]; best = i; }
      if (best >= 0 && bn >= empty) g.set(X, Y, glow ? bright[best] : spr.pal[best]); }
    return g;
  };
};
const RIG_SQ = (sx, sy, w, h) => { const c = Math.cos(0), px = w / 2, py = h; return [sx, 0, 0, sy, px - sx * px, py - sy * py]; };
const BOSS_RIGS = {
  // The Tolling Dead: skull, the bell on its pole (with the gripping hand), the hammer arm; legs stay planted
  bell: { body: [15, 21], order: ['hammer', 'head', 'body', 'bell', 'legs'],
    parts: [
      { n: 'head', test: (x, y) => x >= 4 && x < 14 && y >= 3 && y < 14.5, pv: [10, 14] },
      { n: 'bell', test: (x, y) => (y < 11.5 && x >= 15) || (y < 13.5 && x >= 21) || (x >= 25 && y < 23.5), pv: [16, 10] },
      { n: 'hammer', test: (x, y) => RIG_INP([[-1, 14.5], [12, 14.5], [11.5, 21], [10, 22.5], [7.5, 32], [-1, 32]], x, y), pv: [11, 15] },
      { n: 'legs', test: (x, y) => y >= 21 && x >= 9.5, pv: [15, 31], par: null }],
    pose: (p, t, s, sw) => {
      const r = { body: [0, 0, s * 0.35], head: [sw * 0.04], bell: [sw * 0.08], hammer: [-sw * 0.04] };
      if (p === 1) Object.assign(r, { body: [0, 0, s * 0.5, 1.02, 1.04], bell: [sw * 0.14], head: [-0.05 + sw * 0.03] });
      if (p === 2) Object.assign(r, { body: [0.12, 0, 0], head: [0.12], bell: [-0.28 - sw * 0.04], hammer: [2.05 + sw * 0.05] });
      if (p === 3) Object.assign(r, { whole: RIG_SQ(1.06, 0.93, 32, 32), body: [-0.2, 0, 1], head: [-0.12], bell: [0.38 + sw * 0.05], hammer: [0.38] });
      if (p === 4) Object.assign(r, { whole: RIG_SQ(1.08, 0.84, 32, 32), body: [-0.12, 0, 1], head: [-0.22], bell: [0.18], hammer: [-0.3] });
      return r; } },
  // The Mawmother: top jaw and lower jaw hinge apart; front claws and back legs move on their own
  toad: { body: [20, 22], order: ['frontLeg', 'lower', 'upper', 'body', 'backLegs'],
    fill: { par: 'body', poly: [[6, 10], [17, 12], [17, 16], [6, 19]], c: 1 },
    parts: [
      { n: 'upper', test: (x, y) => RIG_INP([[-1, -1], [22, -1], [21, 7], [17, 13.5], [-1, 13.5]], x, y), pv: [18, 13] },
      { n: 'frontLeg', test: (x, y) => x < 10 && y >= 22.5, pv: [6, 22] },
      { n: 'lower', test: (x, y) => RIG_INP([[-1, 13.5], [17, 13.5], [19, 17], [17, 22.5], [9, 23.5], [-1, 22.5]], x, y), pv: [18, 14] },
      { n: 'backLegs', test: (x, y) => y >= 21.5 && x >= 16, pv: [24, 22], par: null }],
    pose: (p, t, s, sw) => {
      const r = { body: [0, 0, 0, 1 + 0.015 * s, 1 + 0.025 * s], upper: [0.025 * s], lower: [-0.035 * s], frontLeg: [sw * 0.04] };
      if (p === 2) Object.assign(r, { whole: RIG_SQ(1.1, 0.85, 34, 29), body: [0.05], upper: [-0.02], lower: [0.02], frontLeg: [-0.1] });
      if (p === 3) Object.assign(r, { whole: RIG_SQ(0.92, 1.1, 34, 29), upper: [0.1], lower: [-0.12], frontLeg: [0.35], backLegs: [-0.25] });
      if (p === 4) Object.assign(r, { whole: [1, 0, 0, 1, -2, 0], body: [-0.04], upper: [0.2 + s * 0.02], lower: [-0.2 - s * 0.02], frontLeg: [0.12] });
      return r; } },
  // The Lightdrinker: hood, two clawed arms, the stolen light (pulses), loose sparks, and a smoky robe tail that ripples
  moth: { fly: 1, body: [12, 16], order: ['motes', 'glow', 'armL', 'armR', 'hood', 'body', 'robe'],
    parts: [
      { n: 'motes', test: (x, y) => y <= 12.5 && (x < 3.5 || x >= 20.5), pv: [12, 8], par: null },
      { n: 'glow', test: (x, y, v) => v >= 9 && x > 8 && x < 18 && y > 10 && y < 20, pv: [13, 15] },
      { n: 'hood', test: (x, y) => y < 9.5 && x >= 5.5 && x <= 19.5, pv: [13, 10] },
      { n: 'armL', test: (x, y) => x < 8.5 && y >= 12.5 && y < 19.5, pv: [8, 14] },
      { n: 'armR', test: (x, y) => x >= 18.5 && y >= 12.5 && y < 22.5, pv: [18, 14] },
      { n: 'robe', test: (x, y) => y >= 19.5, pv: [12, 19], wave: [19, 1.8, 0.55] }],
    pose: (p, t, s, sw, P2) => ({ whole: [1, 0, 0, 1, 0, -s * 0.7], hood: [sw * 0.05], armL: [0.08 + 0.14 * sw + (P2 ? 0.3 : 0)], armR: [-0.08 - 0.14 * sw - (P2 ? 0.3 : 0)],
      glow: [0, 0, 0, 1 + 0.09 * s, 1 + 0.09 * s], motes: [0, sw * 0.6, -s * 0.9] }) },
  // The Antlered Hollow: skull and antlers, a near claw arm, a long far arm; legs stay planted
  stag: { body: [13, 21], order: ['armNear', 'head', 'body', 'legs', 'armFar'],
    parts: [
      { n: 'head', test: (x, y) => y < 6.5 || (y < 8.5 && x >= 16.5) || (x < 10.5 && y < 16.5), pv: [11, 11] },
      { n: 'armFar', test: (x, y) => x >= 18.5 && y >= 12.5, pv: [20, 13] },
      { n: 'armNear', test: (x, y) => RIG_INP([[-1, 16.5], [9.5, 16.5], [9, 22], [7.5, 24], [6.5, 28.5], [-1, 28.5]], x, y), pv: [8, 18] },
      { n: 'legs', test: (x, y) => y >= 21.5 && x >= 6.5 && x < 18.5, pv: [12, 31], par: null }],
    pose: (p, t, s, sw) => {
      const r = { body: [0, 0, s * 0.3], head: [sw * 0.05], armNear: [sw * 0.07], armFar: [-sw * 0.06] };
      if (p === 1) Object.assign(r, { body: [0.14], head: [0.12], armNear: [-0.5], armFar: [-0.3] });
      if (p === 2) Object.assign(r, { whole: [1, 0, 0, 1, -3, 0], body: [-0.22], head: [-0.28], armNear: [1.0], armFar: [0.6] });
      if (p === 3) Object.assign(r, { whole: RIG_SQ(0.95, 1.06, 27, 32), armNear: [0.5], armFar: [0.4], head: [0.08] });
      return r; } },
  // The Choirmother: hood, two conducting arms, three ghosts that circle her, and a robe that ripples
  hag: { fly: 1, body: [13, 18], order: ['ghostA', 'ghostB', 'ghostC', 'armL', 'armR', 'head', 'body', 'robe'],
    parts: [
      { n: 'ghostA', test: (x, y) => x < 5.5 && y < 12.5, pv: [3, 7], par: null },
      { n: 'ghostB', test: (x, y) => x >= 21.5 && y < 13.5, pv: [25, 8], par: null },
      { n: 'ghostC', test: (x, y) => x >= 18.5 && y >= 21.5, pv: [24, 26], par: null },
      { n: 'head', test: (x, y) => x >= 5.5 && x <= 20.5 && y < 13.5, pv: [13, 13] },
      { n: 'armL', test: (x, y) => x < 9.5 && y >= 13.5 && y < 20, pv: [9, 15] },
      { n: 'armR', test: (x, y) => x >= 17.5 && y >= 13.5 && y < 21.5, pv: [18, 15] },
      { n: 'robe', test: (x, y) => y >= 19.5, pv: [13, 19], wave: [19, 1.5, 0.5] }],
    pose: (p, t, s, sw, P2) => { const c = k => Math.cos((t + k) * Math.PI / 2), n = k => Math.sin((t + k) * Math.PI / 2);
      return { whole: [1, 0, 0, 1, 0, -s * 0.5], head: [sw * 0.05], armL: [0.22 * Math.max(0, sw) + (P2 ? 0.35 : 0)], armR: [-0.22 * Math.max(0, -sw) - (P2 ? 0.35 : 0)],
        ghostA: [sw * 0.08, c(0) * 1.2, n(0) * 1.4], ghostB: [-sw * 0.08, c(1) * 1.2, n(1) * 1.4], ghostC: [sw * 0.08, c(2) * 1.2, n(2) * 1.4] }; } },
  // The Frozen Penitent: head, the left fist, the right arm with its hammer; legs stay planted
  rime: { body: [11, 21], order: ['hammer', 'armL', 'head', 'body', 'legs'],
    parts: [
      { n: 'head', test: (x, y) => x >= 4.5 && x < 12.5 && y < 7.5, pv: [9, 8] },
      { n: 'hammer', test: (x, y) => RIG_INP([[17, 14.5], [26, 14.5], [31, 20], [31, 31], [21.5, 31], [20, 22], [17.5, 21]], x, y), pv: [19, 15] },
      { n: 'armL', test: (x, y) => RIG_INP([[-1, 13.5], [5.5, 13.5], [7, 17], [6, 23.5], [-1, 23.5]], x, y), pv: [5, 14] },
      { n: 'legs', test: (x, y) => y >= 21.5, pv: [15, 30], par: null }],
    pose: (p, t, s, sw) => {
      const r = { body: [0, 0, s * 0.3], head: [sw * 0.03], armL: [sw * 0.05], hammer: [-sw * 0.04] };
      if (p === 1) Object.assign(r, { body: [0, 0, s * 0.4, 1.02, 1.03], head: [-0.04] });
      if (p === 2) Object.assign(r, { body: [0.1], head: [0.1], armL: [0.6], hammer: [-2.3 - sw * 0.05] });
      if (p === 3) Object.assign(r, { whole: RIG_SQ(1.08, 0.9, 31, 31), body: [-0.1, 0, 1], head: [-0.12], armL: [-0.2], hammer: [0.2 + sw * 0.03] });
      if (p === 4) Object.assign(r, { whole: RIG_SQ(1.1, 0.82, 31, 31), body: [-0.15], head: [-0.25], armL: [-0.3], hammer: [0.15] });
      return r; } } };
// the first six bosses use the sheet; each pair's second boss keeps its own body
{ const KEEP = { bell: 7, toad: 2, moth: -1, stag: 4, hag: 7, rime: -1 };
  for (const k in KEEP) { if (typeof BOSS_SPRITES === 'undefined' || !BOSS_SPRITES[k]) continue; const prev = BOSS_ART2[k]; let draw = RIG_ANIM(BOSS_SPRITES[k], BOSS_RIGS[k]);
    window.BOSS_REBUILD[k] = spr => { draw = RIG_ANIM(spr || BOSS_SPRITES[k], BOSS_RIGS[k]); };
    BOSS_ART2[k] = a => (a.region === KEEP[k] ? prev(a) : draw(a)); } }
}
