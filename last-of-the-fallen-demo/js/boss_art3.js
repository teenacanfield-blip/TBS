// ===== Boss art, third pass: big, hand-shaded, animated pixel art =====
// Each boss is designed in "design units" and drawn at BK times that size at full resolution, so the extra pixels go
// into finer shading, anatomy and texture rather than into blocky upscaling. One light (top-left, in front),
// hue-shifted colour ramps, clean bands of tone, no noise. Bosses face left; the game mirrors ground bosses.
// Every pose has four animation frames (f), so bosses breathe, sway and flicker between attacks.
'use strict';
const BK = 1.4;
const BA3 = (() => {
  const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  function toHsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l]; }
  function fromHsl(h, s, l) { h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return hex((r + m) * 255, (g + m) * 255, (b + m) * 255); }
  const toward = (h, t, a) => { const d = ((t - h + 540) % 360) - 180; return h + Math.sign(d) * Math.min(Math.abs(d), a); };
  // five tones: deep shadow, shadow, base, light, highlight. Shadows lean violet, lights lean warm
  function ramp(base) { const [h, s, l] = toHsl(hx(base));
    return [fromHsl(toward(h, 255, 24), Math.min(1, s * 0.85 + 0.08), Math.max(0.05, l * 0.42)), fromHsl(toward(h, 255, 12), Math.min(1, s * 0.92 + 0.05), Math.max(0.08, l * 0.7)), base,
      fromHsl(toward(h, 52, 10), Math.min(1, s * 1.02), Math.min(0.9, l + (1 - l) * 0.3)), fromHsl(toward(h, 52, 20), s * 0.7, Math.min(0.96, l + (1 - l) * 0.6))]; }
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
  const LV = (() => { const v = [-0.5, -0.62, 0.6], m = Math.hypot(...v); return v.map(a => a / m); })();
  const lit = (nx, ny, nz) => nx * LV[0] + ny * LV[1] + nz * LV[2];
  const tone = (R, I, spec = true) => I < -0.2 ? R[0] : I < 0.2 ? R[1] : I < 0.6 ? R[2] : (I < 0.88 || !spec) ? R[3] : R[4];
  const metalI = (nx, ny) => { const t = nx * 0.85 + ny * 0.35; return t < -0.75 ? 0.7 : t < -0.45 ? 0.95 : t < -0.1 ? 0.45 : t < 0.35 ? 0.05 : t < 0.75 ? -0.4 : 0.3; };
  const K = BK, N = v => v * K;
  // a rounded form, turned to an angle if need be: body, head, belly, a bicep along an arm, a rib, a feather
  function ballR(g, cx, cy, rx, ry, ang, R, o = {}) {
    const CX = N(cx), CY = N(cy), RX = N(rx), RY = N(ry), ca = Math.cos(ang), sa = Math.sin(ang), m = Math.max(RX, RY) + 1;
    for (let y = Math.floor(CY - m); y <= Math.ceil(CY + m); y++) for (let x = Math.floor(CX - m); x <= Math.ceil(CX + m); x++) {
      const px = x - CX, py = y - CY, u = (px * ca + py * sa) / (RX + 0.45), v = (-px * sa + py * ca) / (RY + 0.45), d2 = u * u + v * v;
      if (d2 > 1 || (o.clip && !o.clip(x / K, y / K))) continue;
      const nx = u * ca - v * sa, ny = u * sa + v * ca; let I = o.metal ? metalI(nx, ny) : lit(nx, ny, Math.sqrt(1 - d2)); if (o.flat) I = I * 0.55 + 0.22; if (o.I) I += o.I;
      g.set(x, y, tone(R, I, o.spec !== false));
    }
  }
  const ball = (g, cx, cy, rx, ry, R, o) => ballR(g, cx, cy, rx, ry, 0, R, o);
  // a tapered tube: limbs, horns, tails, fingers, antlers
  function tube(g, x0, y0, r0, x1, y1, r1, R, o = {}) {
    x0 = N(x0); y0 = N(y0); x1 = N(x1); y1 = N(y1); r0 = N(r0); r1 = N(r1);
    const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1, rm = Math.max(r0, r1) + 1;
    for (let y = Math.floor(Math.min(y0, y1) - rm); y <= Math.ceil(Math.max(y0, y1) + rm); y++) for (let x = Math.floor(Math.min(x0, x1) - rm); x <= Math.ceil(Math.max(x0, x1) + rm); x++) {
      const u = Math.max(0, Math.min(1, ((x - x0) * vx + (y - y0) * vy) / L2)), cx = x0 + vx * u, cy = y0 + vy * u, r = r0 + (r1 - r0) * u + 0.45, dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
      if (d > r) continue; const nx = dx / r, ny = dy / r; let I = o.metal ? metalI(nx, ny) : lit(nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))); if (o.I) I += o.I;
      g.set(x, y, tone(R, I, o.spec !== false));
    }
  }
  function limb(g, pts, R, o) { for (let i = 0; i < pts.length - 1; i++) tube(g, pts[i][0], pts[i][1], pts[i][2], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], R, o); }
  function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  // a flat shape lit along its edges: cloth, wing membranes, armour plates (native pixel coordinates)
  function plate(g, test, x0, y0, x1, y1, R, o = {}) {
    const W = x1 - x0 + 3, m = new Uint8Array(W * (y1 - y0 + 3)), at = (x, y) => x >= x0 - 1 && y >= y0 - 1 && x <= x1 + 1 && y <= y1 + 1 && m[(y - y0 + 1) * W + (x - x0 + 1)];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (test(x, y)) m[(y - y0 + 1) * W + (x - x0 + 1)] = 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!at(x, y)) continue;
      const base = o.band ? o.band(x / K, y / K) : 2, up = at(x, y - 1), lf = at(x - 1, y), dn = at(x, y + 1), rt = at(x + 1, y);
      g.set(x, y, !up ? R[Math.min(4, base + 1)] : !lf ? R[Math.min(4, base + 1)] : !dn ? R[Math.max(0, base - 2)] : !rt ? R[Math.max(0, base - 1)] : R[base]); }
  }
  function poly(g, pts, R, o) { const P = pts.map(p => [N(p[0]), N(p[1])]), xs = P.map(p => p[0]), ys = P.map(p => p[1]); plate(g, (x, y) => inPoly(P, x + 0.5, y + 0.5), Math.floor(Math.min(...xs)), Math.floor(Math.min(...ys)), Math.ceil(Math.max(...xs)), Math.ceil(Math.max(...ys)), R, o); }
  function erasePx(g, x, y) { if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.d[y * g.w + x] = null; }
  const erase = (g, x, y, r = 0.7) => { const CX = N(x), CY = N(y), RR = N(r); for (let yy = Math.floor(CY - RR); yy <= Math.ceil(CY + RR); yy++) for (let xx = Math.floor(CX - RR); xx <= Math.ceil(CX + RR); xx++) if (Math.hypot(xx - CX, yy - CY) <= RR) erasePx(g, xx, yy); };
  // a stone block with a bevelled edge, a few chips and cracks
  function block(g, x, y, w, h, R, o = {}) { const X = Math.round(N(x)), Y = Math.round(N(y)), W = Math.round(N(w)), H = Math.round(N(h));
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) g.set(X + i, Y + j, j === 0 || i === 0 ? (i + j < 3 ? R[4] : R[3]) : j === H - 1 ? R[0] : i === W - 1 ? R[1] : (j === 1 || i === 1) && W > 6 && H > 6 ? R[3] : j >= H - 3 && H > 8 ? R[1] : R[2]);
    if (o.chip) { erasePx(g, X + W - 1, Y); erasePx(g, X + W - 2, Y); erasePx(g, X + W - 1, Y + 1); erasePx(g, X, Y + H - 1); }
    if (o.crack) { let cx = X + Math.round(W * 0.6), cy = Y + 1; for (let k = 0; k < H * 0.55; k++) { g.set(cx, cy, R[0]); g.set(cx + 1, cy, R[3]); cy++; if (k % 3 === 2) cx += k % 2 ? 1 : -1; } }
  }
  // flat filled oval: mouths, eye sockets, holes
  function oval(g, cx, cy, rx, ry, c, clip) { const CX = N(cx), CY = N(cy), RX = N(rx) + 0.45, RY = N(ry) + 0.45;
    for (let y = Math.floor(CY - RY); y <= Math.ceil(CY + RY); y++) for (let x = Math.floor(CX - RX); x <= Math.ceil(CX + RX); x++) if (((x - CX) / RX) ** 2 + ((y - CY) / RY) ** 2 <= 1 && (!clip || clip(x / K, y / K))) g.set(x, y, c); }
  // something that burns: a hot core with a soft halo blended into whatever is behind it
  function glow(g, pts, hot, halo, k = 0.55, th = 1) {
    const set = new Set(); for (let i = 0; i < pts.length - 1; i++) { const ax = N(pts[i][0]), ay = N(pts[i][1]), bx = N(pts[i + 1][0]), by = N(pts[i + 1][1]), n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) || 1;
      for (let s = 0; s <= n; s++) { const x = Math.round(ax + (bx - ax) * s / n), y = Math.round(ay + (by - ay) * s / n); set.add(x + ',' + y); if (th > 1) set.add((x + 1) + ',' + y); } }
    for (const p of set) { const [x, y] = p.split(',').map(Number); for (const [dx, dy, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [2, 0, 0.5], [-2, 0, 0.5], [0, 2, 0.5], [0, -2, 0.5]]) { const q = (x + dx) + ',' + (y + dy), c = g.get(x + dx, y + dy); if (!set.has(q) && c) g.set(x + dx, y + dy, mix(c, halo, k * w)); } }
    for (const p of set) { const [x, y] = p.split(',').map(Number); if (g.get(x, y)) g.set(x, y, hot); }
  }
  // a row of teeth or claws pointing one way
  function teeth(g, x0, y, n, step, len, R, dir = 1) { const L = Math.max(2, Math.round(N(len))), w = len >= 2 ? 2 : 1;
    for (let i = 0; i < n; i++) { const X = Math.round(N(x0 + i * step)), Y = Math.round(N(y)); for (let k = 0; k < L; k++) { const ww = k >= L - 1 ? 1 : w; for (let j = 0; j < ww; j++) g.set(X + j, Y + k * dir, j === 0 ? (k === L - 1 ? R[2] : R[4]) : R[2]); } } }
  // texture strokes over what is already drawn: fur, hair, weave, feather barbs, wood grain (k below 0 lightens)
  function strokes(g, x0, y0, x1, y1, ang, len, gap, k = 0.3, test) { const ca = Math.cos(ang), sa = Math.sin(ang), to = k < 0 ? '#ffffff' : '#000000', kk = Math.abs(k);
    for (let y = Math.floor(N(y0)), row = 0; y <= N(y1); y += gap, row++) for (let x = Math.floor(N(x0)) + (row % 2 ? gap / 2 : 0); x <= N(x1); x += gap) {
      const X = Math.round(x), Y = Math.round(y); if (!g.get(X, Y) || (test && !test(X / K, Y / K))) continue;
      for (let i = 0; i < len; i++) { const px = Math.round(X + ca * i), py = Math.round(Y + sa * i), cc = g.get(px, py); if (cc) g.set(px, py, mix(cc, to, kk)); }
      if (k > 0) { const bx = X - Math.round(ca), by = Y - Math.round(sa), cc = g.get(bx, by); if (cc) g.set(bx, by, mix(cc, '#ffffff', 0.14)); } } }
  // a hand: fingers with a knuckle each and a hooked nail
  function hand(g, x, y, ang, R, B, len = 6, n = 4, spread = 0.9) {
    ball(g, x, y, 2.4, 2, R);
    for (let i = 0; i < n; i++) { const a = ang + (i / (n - 1) - 0.5) * spread, l = len * (i === 0 || i === n - 1 ? 0.8 : 1), mx = x + Math.cos(a) * l * 0.55, my = y + Math.sin(a) * l * 0.55, a2 = a + 0.35, tx = mx + Math.cos(a2) * l * 0.5, ty = my + Math.sin(a2) * l * 0.5;
      tube(g, x, y, 1.1, mx, my, 0.9, R); ball(g, mx, my, 0.9, 0.9, R); tube(g, mx, my, 0.9, tx, ty, 0.6, R); tube(g, tx, ty, 0.6, tx + Math.cos(a2 + 0.4) * 2, ty + Math.sin(a2 + 0.4) * 2, 0.2, B); }
  }
  const px = (g, x, y, c) => g.set(Math.round(N(x)), Math.round(N(y)), c);
  const rect = (g, x, y, w, h, c) => g.rect(Math.round(N(x)), Math.round(N(y)), Math.max(1, Math.round(N(w))), Math.max(1, Math.round(N(h))), c);
  const line = (g, x0, y0, x1, y1, c) => g.line(Math.round(N(x0)), Math.round(N(y0)), Math.round(N(x1)), Math.round(N(y1)), c);
  // finishing: darken the outer edge on the shadow side, so forms feel solid inside their black outline
  function finish(g) { const out = []; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const c = g.get(x, y); if (!c) continue; const dn = !g.get(x, y + 1), rt = !g.get(x + 1, y); if (dn || rt) out.push([x, y, mix(c, '#000000', dn && rt ? 0.5 : 0.32)]); }
    for (const [x, y, c] of out) g.d[y * g.w + x] = c; }
  const pick = (map, region) => map[region] || map[Object.keys(map)[0]];
  const mk = (w, h) => new PG(Math.ceil(N(w)), Math.ceil(N(h)));
  return { ramp, mix, ball, ballR, tube, limb, plate, poly, block, oval, glow, teeth, strokes, hand, px, rect, line, erase, finish, pick, mk, inPoly, lit, tone, metalI };
})();
const RMP = (() => { const c = new Map(); return h => { let r = c.get(h); if (!r) { r = BA3.ramp(h); c.set(h, r); } return r; }; })();
const BA3_KINDS = new Set(['bell', 'toad', 'moth', 'stag', 'hag', 'rime', 'golem', 'spider', 'crow', 'scarecrow', 'regent', 'demon']);
let BOSS_F = 0;

{ // the drawings themselves; short helper names stay inside this block
const BONE = '#d8ceb4', CLAW = '#e8e0cc';
const { ball, ballR, tube, limb, poly, block, oval, glow, teeth, strokes, hand, erase } = BA3, bpx = BA3.px, brect = BA3.rect, bline = BA3.line;

// ---------- 1 / 17: the Tolling Dead. A gaunt crawler wearing a cracked bronze bell over its head ----------
const bellShape = (g, cx, top, hw, h, M, c, f, P2) => { // a cast bell: domed crown, flared lip, engraved bands, rivets, verdigris
  const K = BK, CX = cx * K, T = top * K, H = h * K, HW = hw * K;
  for (let y = 0; y <= H; y++) { const t = y / H, w = 4 * K + HW * 0.38 + Math.pow(t, 2.2) * HW * 0.62 + (y > H - 3 * K ? 2 * K : 0), dome = y < 4 * K ? Math.sqrt(Math.max(0, 1 - Math.pow((4 * K - y) / (4.6 * K), 2))) : 1, W = w * dome;
    for (let x = -Math.round(W); x <= Math.round(W); x++) { const nx = x / (W + 0.5); let I = BA3.metalI(nx, 0);
      if (y > H - 3 * K) I = y < H - 2 * K ? 0.8 : y < H - K ? 0.1 : -0.3; if (y < 2 * K) I += 0.3;
      const b1 = Math.abs(y - H * 0.44), b2 = Math.abs(y - H * 0.53); if (b1 < 0.6 || b2 < 0.6) I -= 0.55; else if (y > H * 0.44 && y < H * 0.53) I += 0.12;
      g.set(Math.round(CX + x), Math.round(T + y), BA3.tone(M, I)); } }
  brect(g, cx - 2.5, top - 3.5, 5, 3.5, M[1]); brect(g, cx - 1.5, top - 3.5, 1, 3.5, M[3]); // the crown loop
  for (let x = -hw * 0.62; x <= hw * 0.62; x += 3.2) { bpx(g, cx + x, top + h * 0.485, M[4]); bpx(g, cx + x + 0.7, top + h * 0.485 + 0.7, M[0]); } // rivets on the band
  if (c.verd) for (const [x, l] of [[-9, 7], [-4, 4], [5, 9], [11, 5], [1, 3]]) for (let y = 0; y < l * K; y++) { const X = Math.round(CX + x * K), Y = Math.round(T + H * 0.55 + y), cc = g.get(X, Y); if (cc) g.set(X, Y, BA3.mix(cc, c.verd, 0.55 - y / (l * K) * 0.3)); }
  glow(g, [[cx + 6, top + 3], [cx + 3, top + 10], [cx + 7, top + 16], [cx + 4, top + 24], [cx + 6, top + h - 2]], c.glow, c.halo, 0.45 + (f % 2) * 0.15, P2 ? 2 : 1);
};
BOSS_ART2.bell = ({ E, pose, P2, region, f }) => {
  const g = BA3.mk(86, 72), c = BA3.pick({ 0: { metal: '#b07a3a', skin: '#908a78', glow: '#ffd27a', halo: '#ff9a3a', verd: '#4aa07a' }, 4: { metal: '#5e5c70', skin: '#70505a', glow: '#ff6a2a', halo: '#ff2a10', verd: null } }, region);
  const M = RMP(c.metal), S = RMP(c.skin), Sd = RMP(BA3.mix(c.skin, '#000000', 0.38)), B = RMP(BONE);
  const br = [0, 0.5, 1, 0.5][f] + (pose === 1 ? 0.5 : 0), raise = pose === 2, slam = pose === 3, curl = pose === 4, low = slam ? 3 : 0, by = br + low;
  if (curl) { // rolled up inside the bell, claws gripping the floor
    for (const [x, s] of [[24, -1], [33, -1], [53, 1], [62, 1]]) { limb(g, [[x, 54, 2.8], [x + s * 2, 61, 2.1], [x - s, 67, 1.5]], S); teeth(g, x - s - 1, 67, 2, 1.5, 2, B, 1); }
    bellShape(g, 43, 20 + [0, 0.5, 0, -0.5][f], 24, 35, M, c, f, P2); oval(g, 43, 57, 19, 2.5, '#120a0c'); teeth(g, 27, 56, 9, 4, 2, B, 1);
    E(38, 58, 1, 'r'); E(48, 58, 1, 'r'); return g;
  }
  // the far limbs, in shadow
  limb(g, [[62, 44 + low, 4], [71, 54, 3], [73, 69, 2.2]], Sd); teeth(g, 71, 69, 3, 1.6, 2, B, 1);
  limb(g, [[47, 42 + by, 3.4], [41, 54, 2.6], [37, 67, 2]], Sd);
  // the hunched torso: ribs and a ridge of spine under thin skin
  ball(g, 56, 40 + by, 19, 12 + br * 0.4, S);
  for (let i = 0; i < 4; i++) ballR(g, 49 + i * 5.5, 45 + by + i * 0.3, 1.6, 5.8, 0.38, S, { I: 0.15 });
  for (let i = 0; i < 4; i++) bline(g, 51 + i * 5.5, 41 + by, 47 + i * 5.5, 50 + by, S[1]);
  for (let i = 0; i < 6; i++) ball(g, 42 + i * 6, 28.6 + by + Math.abs(i - 2.5) * 0.9, 2.7, 2.1, S);
  strokes(g, 40, 30 + by, 74, 52 + by, 1.2, 3, 5, 0.18);
  // the near hind leg: haunch, shin, splayed toes
  ball(g, 67, 46 + low, 7, 8, S); ballR(g, 66, 45 + low, 3, 5, 0.6, S, { I: 0.2 }); limb(g, [[68, 49 + low, 4.2], [77, 57, 3], [80, 69.5, 2.2]], S); ball(g, 77, 57, 2.4, 2.4, S);
  for (let k = -1; k <= 1; k++) tube(g, 80 + k * 1.6, 69.5, 1, 80 + k * 3 - 1, 71.6, 0.35, B);
  // the arm: hanging, raised to strike, or slammed into the floor
  const arm = raise ? [[40, 38, 4.2], [16, 38, 3.2], [4, 22, 2.6]] : slam ? [[38, 42, 4.2], [24, 54, 3.2], [10, 66, 2.6]] : [[40, 40 + by, 4.2], [30, 52 + br * 0.5, 3.2], [22, 66, 2.6]];
  const drawArm = () => { ball(g, arm[0][0], arm[0][1], 5, 4.5, S); limb(g, arm, S); const [ax, ay] = arm[0], [ex, ey] = arm[1], [hx, hy] = arm[2];
    ballR(g, (ax + ex) / 2, (ay + ey) / 2, 3.4, 2.2, Math.atan2(ey - ay, ex - ax), S, { I: 0.15 }); ball(g, ex, ey, 2.6, 2.6, S); ballR(g, (ex + hx) / 2 + 0.5, (ey + hy) / 2, 2.6, 1.6, Math.atan2(hy - ey, hx - ex), S, { I: 0.1 });
    hand(g, hx, hy, raise ? -1.9 : slam ? 1.9 : 1.75, S, B, 6.5); };
  if (!raise) drawArm();
  // the bell, and the mouth beneath its rim
  bellShape(g, 30, 4 + by, 22, 26, M, c, f, P2);
  const my = 31 + by; for (let x = 12; x <= 48; x++) oval(g, x, my + 2.4 - Math.abs(x - 30) / 9, 0.7, 2.6 - Math.abs(x - 30) / 14, '#120a0c');
  brect(g, 13, my, 34, 1, '#5a1a22'); teeth(g, 14, my + 0.5, 9, 4, 3, B, 1); teeth(g, 16, my + 4.5, 7, 4.2, 2, B, -1);
  E(22, my + 2.5, 1, 'w'); E(30, my + 3, 2, 'w'); E(38, my + 2.5, 1, 'w');
  if (raise) drawArm();
  return g;
};

// ---------- 2 / 11: Mawmother. A bloated toad, warts and all ----------
BOSS_ART2.toad = ({ E, pose, P2, region, f }) => {
  const g = BA3.mk(92, 62), c = BA3.pick({ 0: { skin: '#5e8a38', belly: '#d8c47a', spot: '#38561e', gland: '#c8d860' }, 2: { skin: '#6c4a8c', belly: '#cbbba2', spot: '#4a2e66', gland: '#9ae04a' } }, region);
  const Kk = RMP(c.skin), Bl = RMP(c.belly), Bn = RMP(BONE), Sp = RMP(c.spot), br = [0, 0.6, 1.2, 0.6][f] + (pose === 1 ? 0.6 : 0), crouch = pose === 2, air = pose === 3, open = pose === 4;
  const cx = 50, cy = crouch ? 41 : air ? 34 : 38 - br * 0.5, rx = crouch ? 37 : air ? 30 : 34 + br * 0.4, ry = crouch ? 17 : air ? 22 : 20;
  const inBody = (x, y) => ((x - cx) / (rx + 0.4)) ** 2 + ((y - cy) / (ry + 0.4)) ** 2 <= 1;
  // the hind leg, folded under or kicking out
  if (air) limb(g, [[70, cy + 10, 7], [76, cy + 18, 4.5], [72, 60, 3]], Kk);
  else { ball(g, 72, cy + 9, 12.5, 10.5, Kk); ballR(g, 70, cy + 6, 6, 4, -0.4, Kk, { I: 0.15 }); limb(g, [[79, cy + 14, 5], [86, 57.5, 3]], Kk); for (let k = -1; k <= 1; k++) tube(g, 86, 57.5, 1.2, 86 + k * 3 + 1, 60.5, 0.5, Kk); }
  ball(g, cx, cy, rx, ry, Kk);
  // the pale belly and the throat, which swells with each breath
  ball(g, cx - 10, cy + 9, rx * 0.62, ry * 0.55, Bl, { clip: inBody, flat: true });
  ball(g, cx - 20, cy + 7 + br * 0.3, 10 + br, 5.5 + br * 0.6, Bl, { clip: inBody, flat: true, I: 0.1 });
  for (let i = 0; i < 4; i++) for (let x = -13; x <= 10; x += 0.5) if (inBody(cx - 10 + x, cy + 6 + i * 3)) bpx(g, cx - 10 + x, cy + 6 + i * 3 + Math.abs(x) / 12, Bl[1]);
  // mottled skin and warts, placed by hand
  for (const [x, y, r] of [[58, -12, 4], [72, -6, 3.5], [48, -15, 2.5], [66, 2, 3], [79, -1, 2.5]]) { const yy = cy + y * ry / 20; if (inBody(x, yy)) oval(g, x, yy, r, r * 0.7, Sp[2], inBody); }
  for (const [x, y, r] of [[60, -14, 1.8], [70, -8, 2.4], [53, -17, 1.3], [78, -3, 1.6], [64, -4, 1.4], [44, -15, 1.3], [74, 3, 1.3], [56, -6, 1.1]]) { const yy = cy + y * ry / 20; if (!inBody(x, yy)) continue; ball(g, x, yy, r + 0.4, r, RMP(c.gland)); }
  strokes(g, cx - 30, cy - ry, cx + rx, cy + 2, 0.15, 3, 6, 0.12, inBody);
  // the eyes, with heavy lids
  for (const [ex, ey] of [[26, cy - ry + 4], [40, cy - ry + 1]]) { ball(g, ex, ey, 5.5, 5, Kk); oval(g, ex, ey + 0.5, 3.6, 1.8, '#140a08'); ballR(g, ex, ey - 2.2, 4.6, 1.6, 0, Kk, { I: 0.25 }); }
  E(26, cy - ry + 4.5, 2, 'l'); E(40, cy - ry + 1.5, 2, 'l'); bpx(g, cx - rx + 4, cy - 4, Kk[0]); bpx(g, cx - rx + 7, cy - 5, Kk[0]); // nostrils
  // the mouth: a long grim lip, or gaping wide with the tongue lashing out
  const mx0 = cx - rx + 2, my = cy + 2;
  if (open) {
    const top = my - 6, bot = my + 10; for (let x = mx0; x < cx + 4; x += 0.5) { const t = (x - mx0) / (cx + 4 - mx0), a = top + t * 4, b = bot - t * 8; for (let y = a; y <= b; y += 0.5) bpx(g, x, y, y < a + 2 ? '#6a0e1a' : y > b - 2 ? '#4a0810' : '#2a0408'); }
    teeth(g, mx0 + 2, top + 1, 7, 4, 3, Bn, 1); teeth(g, mx0 + 3, bot - 1, 6, 4, 2.2, Bn, -1);
    const tw = [0, 2, 4, 2][f]; limb(g, [[mx0 + 14, my + 3, 3], [mx0 + 2, my + 6, 3], [mx0 - 8, my + 2 - tw * 0.5, 3.5]], RMP('#d0506a')); bline(g, mx0 + 12, my + 3, mx0 - 6, my + 3 - tw * 0.4, '#902038');
    if (f % 2) { bline(g, mx0 + 6, bot - 1, mx0 + 6, bot + 4 + f, '#c8e0a0'); bpx(g, mx0 + 6, bot + 5 + f, '#e8ffd0'); } // drool
  } else { for (let x = mx0; x < cx + 6; x += 0.5) { const y = my - Math.sin((x - mx0) / (cx + 6 - mx0) * Math.PI) * 2; bpx(g, x, y, Kk[0]); bpx(g, x, y + 0.8, Bl[3]); } }
  // the front foot, webbed
  if (!air) { limb(g, [[32, cy + 10, 4.2], [27, 56, 3]], Kk); for (let k = -1.5; k <= 1.5; k++) tube(g, 27, 56, 1.1, 27 + k * 3.2 - 1.5, 59.5, 0.5, Kk); poly(g, [[22, 59], [27, 56], [32, 59]], RMP(BA3.mix(c.skin, '#000000', 0.25))); }
  else limb(g, [[32, cy + 10, 4], [24, cy + 22, 2.6]], Kk);
  if (P2) for (const [x, y] of [[58, cy - 8], [68, cy - 2], [62, cy + 2]]) glow(g, [[x, y], [x + 2, y + 1]], '#ffb060', '#ff3a20', 0.5 + (f % 2) * 0.2);
  return g;
};

// ---------- 3: the moth. Eyespots that are real eyes, a skull for a face ----------
BOSS_ART2.moth = ({ E, pose, P2, region, f }) => {
  const g = BA3.mk(104, 74), c = BA3.pick({ 0: { wing: '#7c4a6c', band: '#3a1e34', ring: '#e8b040', fur: '#ccac7c' } }, region);
  const W = RMP(c.wing), Fu = RMP(c.fur), Bn = RMP(BONE), Bd = RMP(c.band), wy = [-10, -3, 7, -3][pose % 4], bob = [0, 0.5, 1, 0.5][f], cx = 52;
  for (const s of [-1, 1]) {
    const X = x => cx + s * x, up = [[X(4), 24 + bob], [X(30), 6 + wy], [X(48), 4 + wy], [X(51), 18 + wy * 0.6], [X(42), 33 + wy * 0.3], [X(6), 36 + bob]];
    const lo = [[X(4), 36 + bob], [X(30), 40 + wy * 0.25], [X(39), 56 + wy * 0.15], [X(34), 64], [X(24), 70], [X(8), 54]];
    poly(g, lo, W); poly(g, up, W);
    poly(g, [[X(44), 5 + wy], [X(48), 4 + wy], [X(51), 18 + wy * 0.6], [X(47), 24 + wy * 0.5], [X(42), 14 + wy * 0.8]], Bd); // the dark wingtip
    poly(g, [[X(30), 64], [X(34), 64], [X(24), 70], [X(22), 66]], Bd);
    for (let k = 0; k < 5; k++) bline(g, X(6), 28 + k + bob, X(47 - k * 6), 7 + wy + k * 6, W[1]); // veins
    for (let k = 0; k < 3; k++) bline(g, X(6), 40 + k * 2 + bob, X(34 - k * 6), 60 + k * 2, W[1]);
    strokes(g, Math.min(X(4), X(50)), 4 + wy, Math.max(X(4), X(50)), 70, s < 0 ? Math.PI * 0.85 : Math.PI * 0.15, 2, 4, 0.14); // powdery wing scales
    const ux = X(29), uy = 20 + wy * 0.6; // the eyespot: rings round a real eye
    ball(g, ux, uy, 7.5, 6.5, RMP(c.ring), { flat: true }); oval(g, ux, uy, 5.2, 4.2, '#5a2a1a'); oval(g, ux, uy, 4.2, 3.4, '#1a0a10'); E(ux, uy, 2, 'w');
    ball(g, X(25), 56 + wy * 0.15, 3.2, 3, RMP(c.ring), { flat: true }); oval(g, X(25), 56 + wy * 0.15, 1.4, 1.2, '#1a0a10');
    for (let k = 0; k < 3; k++) limb(g, [[X(3), 34 + k * 3 + bob, 0.8], [X(10 + k * 2), 40 + k * 4 + bob, 0.7], [X(12 + k * 3), 48 + k * 3 + bob, 0.4]], Fu); // legs
  }
  limb(g, [[cx, 34 + bob, 6.2], [cx, 50 + bob, 5], [cx, 61 + bob, 2]], Fu); for (let y = 38; y < 60; y += 4) for (let x = -5; x <= 5; x += 0.5) if (g.get(Math.round((cx + x) * BK), Math.round((y + bob) * BK))) bpx(g, cx + x, y + bob, Fu[1]);
  ball(g, cx, 28 + bob, 9.5, 8.5, Fu); strokes(g, cx - 10, 20 + bob, cx + 10, 37 + bob, Math.PI / 2, 3, 3, 0.22);
  for (const s of [-1, 1]) { const sw = [0, 1, 2, 1][f] * s; limb(g, [[cx + s * 3, 12 + bob, 1], [cx + s * 10 + sw, 3, 0.8], [cx + s * 17 + sw, 1, 0.5]], Fu); for (let k = 0; k < 6; k++) bline(g, cx + s * (5 + k * 2) + sw * k / 5, 8.5 - k * 1.3, cx + s * (6 + k * 2) + sw * k / 5, 6 - k * 1.3 - 1.5, Fu[3]); }
  ball(g, cx, 17 + bob, 6.4, 6.2, Bn); oval(g, cx - 2.6, 16.5 + bob, 1.8, 1.8, '#140808'); oval(g, cx + 2.6, 16.5 + bob, 1.8, 1.8, '#140808'); E(cx - 2.6, 17 + bob, 1, 'r'); E(cx + 2.6, 17 + bob, 1, 'r');
  bline(g, cx + 1, 11.5 + bob, cx + 3, 15 + bob, Bn[1]); teeth(g, cx - 3, 21 + bob, 4, 2, 2, Bn, 1);
  if (P2) for (const s of [-1, 1]) glow(g, [[cx + s * 14, 30], [cx + s * 22, 26], [cx + s * 28, 28]], '#ffd27a', '#ff6a2a', 0.5 + (f % 2) * 0.2);
  return g;
};

// ---------- 4 / 19: the stag. A deer skull on a tall, ragged body ----------
BOSS_ART2.stag = ({ E, pose, P2, region, f }) => {
  const g = BA3.mk(70, 92), c = BA3.pick({ 0: { cloak: '#3c5c3a', antler: '#b08a60', limb: '#b4a688', moss: '#6a9a40', tip: null, heart: '#c8ff90' }, 4: { cloak: '#3c2a3e', antler: '#5a4444', limb: '#7a6a6a', moss: null, tip: '#ff7a2a', heart: '#ff6a2a' } }, region);
  const Cl = RMP(c.cloak), A = RMP(c.antler), Lm = RMP(c.limb), Lmd = RMP(BA3.mix(c.limb, '#000000', 0.35)), Bn = RMP(BONE), wind = pose === 1, lunge = pose === 2, air = pose === 3, sw = [0, 0.7, 1.4, 0.7][f];
  const lean = lunge ? 7 : wind ? -3 : 0, sx = y => -lean * (72 - y) / 72, by = [0, 0.4, 0.8, 0.4][f];
  // legs that bend backward, like a deer's, ending in split hooves
  for (const [s, R] of [[1, Lmd], [-1, Lm]]) { const bx = 36 + s * 5;
    const L = air ? [[bx, 74, 3.2], [bx - 6, 80, 2.6], [bx + 2, 86, 2]] : [[bx, 72, 3.6], [bx - 5, 80, 2.6], [bx + 1, 86, 2], [bx - 1, 89.5, 2]]; limb(g, L, R); ball(g, L[1][0], L[1][1], 2.6, 2.6, R);
    if (!air) { brect(g, bx - 3, 89.5, 2.4, 2, '#1e1814'); brect(g, bx - 0.2, 89.5, 2.4, 2, '#2a221c'); } }
  // the cloak, hunched at the shoulders and torn into strips that sway
  const hem = []; for (let x = 12; x <= 60; x += 4) hem.push([x + sw * ((x / 4) % 2 ? 1 : -0.5), 76 + ((x / 4) % 2 ? 6 : 0) + sw * 0.5]);
  poly(g, [[24 + sx(24), 24], [48 + sx(24), 24], [52 + sx(38), 38], [60, 76], ...hem.slice().reverse(), [12, 76], [20 + sx(38), 38]], Cl, { band: (x, y) => y > 64 ? 1 : 2 });
  ball(g, 36 + sx(24), 25 + by, 14, 6, Cl);
  for (const x of [22, 30, 46, 52]) for (let y = 40; y < 76; y += 0.5) { const xx = x + (y - 40) * (x - 36) / 60 + sx(y); if (g.get(Math.round(xx * BK), Math.round(y * BK))) bpx(g, xx, y, Cl[1]); } // folds
  strokes(g, 12, 30, 60, 82, Math.PI / 2, 3, 5, 0.14);
  // the open chest: ribs round a faintly beating heart
  poly(g, [[30 + sx(30), 30], [42 + sx(30), 30], [40 + sx(52), 52], [32 + sx(52), 52]], RMP('#1a1014'));
  ball(g, 36 + sx(40), 41, 2.2 + (f === 1 ? 0.8 : 0), 2 + (f === 1 ? 0.6 : 0), RMP(c.heart)); glow(g, [[36 + sx(40), 40], [36 + sx(40), 42]], c.heart, c.heart, 0.3);
  for (let i = 0; i < 4; i++) { const y = 33 + i * 5; tube(g, 31 + sx(y), y, 0.9, 41 + sx(y), y + 1.5, 0.9, Bn); }
  tube(g, 36 + sx(31), 31, 1.1, 36 + sx(52), 52, 1.1, Bn); // the breastbone
  // arms with long bony fingers
  const shL = [27 + sx(28), 29], shR = [45 + sx(28), 29];
  const armF = lunge ? [[...shL, 3], [16 + sx(40), 38, 2.5], [5, 40, 2]] : wind ? [[...shL, 3], [18 + sx(20), 18, 2.5], [14 + sx(6), 7, 2]] : [[...shL, 3], [21 + sx(44), 46 + sw * 0.3, 2.5], [19, 62 + sw * 0.5, 2]];
  limb(g, [[...shR, 3], [50 + sx(44), 46, 2.5], [52, 60 + sw * 0.4, 2]], Lmd); hand(g, 52, 60 + sw * 0.4, 1.6, Lmd, Bn, 6);
  limb(g, armF, Lm); ball(g, armF[1][0], armF[1][1], 2.4, 2.4, Lm); hand(g, armF[2][0], armF[2][1], lunge ? Math.PI : wind ? -1.6 : 1.6, Lm, Bn, 7);
  // antlers, with moss hanging from the tines
  const kx = 34 + sx(14), ky = 15 + by;
  for (const s of [1, -1]) { const ax = kx + 2 + s * 4;
    limb(g, [[ax, ky - 6, 2], [ax + s * 9, ky - 11, 1.6], [ax + s * 14, 3, 1.1], [ax + s * 13, 0.5, 0.6]], A); tube(g, ax + s * 5, ky - 9, 1.2, ax + s * 3, 0.5, 0.6, A); tube(g, ax + s * 10, ky - 10, 1.2, ax + s * 18, ky - 9, 0.6, A); tube(g, ax + s * 13, 6, 1, ax + s * 19, 3, 0.5, A);
    for (let k = 0; k < 5; k++) bpx(g, ax + s * (2 + k * 2.4), ky - 7.5 - k * 1.2, A[0]); // ridges on the beam
    if (c.moss) for (const [mx, my, l] of [[ax + s * 9, ky - 10, 5], [ax + s * 15, ky - 8.5, 4]]) for (let y = 0; y < l; y += 0.5) bpx(g, mx + Math.sin(y / 2 + sw) * 0.8, my + y, y > l - 1 ? '#a8d870' : c.moss);
    if (c.tip) for (const [tx, ty] of [[ax + s * 13, 0.5], [ax + s * 3, 0.5], [ax + s * 18, ky - 9], [ax + s * 19, 3]]) glow(g, [[tx, ty], [tx, ty + 1]], '#ffd080', c.tip, 0.5 + (f % 2) * 0.2);
  }
  // the skull: cranium, long snout, empty sockets, a crack
  ball(g, kx + 2, ky, 8.5, 7.5, Bn); limb(g, [[kx - 1, ky + 2, 5], [kx - 11, ky + 6, 3.4], [kx - 16, ky + 7, 2.2]], Bn);
  oval(g, kx - 1, ky - 0.5, 2.4, 2, '#100808'); bpx(g, kx - 14.5, ky + 5.5, Bn[0]); bpx(g, kx - 12.5, ky + 5, Bn[0]); E(kx - 1, ky, 1, 'r');
  bline(g, kx + 5, ky - 6, kx + 3, ky - 1, Bn[1]); bline(g, kx + 3, ky - 1, kx + 5, ky + 2, Bn[1]);
  for (let x = kx - 13; x < kx - 2; x += 1.6) bpx(g, x, ky + 8.4, Bn[3]);
  if (P2) glow(g, [[34 + sx(36), 36], [36 + sx(44), 44], [35 + sx(50), 50]], '#ffd080', '#ff5020');
  return g;
};

// ---------- 5 / 18: the hag. A floating figure in a long robe, with a hooked mask and too-long fingers ----------
BOSS_ART2.hag = ({ E, pose, P2, region, f }) => {
  const g = BA3.mk(74, 108), c = BA3.pick({ 1: { robe: '#2a5c5e', mask: '#e6d8bc', hand: '#8a9a86', lamp: '#a8f0ff', hair: '#b8c0b8' }, 4: { robe: '#6c1a2c', mask: '#e0d2b8', hand: '#8a7a78', lamp: '#ffb050', hair: '#d8d0c8' } }, region);
  const Rb = RMP(c.robe), Mk = RMP(c.mask), H = RMP(c.hand), Hr = RMP(c.hair), p = pose % 4, sw = [0, 1, 2, 1][p], cx = 37;
  // tattered tails of the robe, drifting
  for (let i = 0; i < 7; i++) { const x0 = 20 + i * 5.5, len = 22 + ((i * 7) % 4) * 4, s = Math.sin((p + f * 0.5) * 1.4 + i) * 3;
    poly(g, [[x0 - 3, 78], [x0 + 3, 78], [x0 + 1.5 + s, 78 + len], [x0 + s, 78 + len + 2], [x0 - 1.5 + s, 78 + len - 2]], Rb, { band: () => 1 }); }
  poly(g, [[cx - 9, 22], [cx + 9, 22], [cx + 19, 82], [cx - 19, 82]], Rb, { band: (x, y) => y > 70 ? 1 : 2 });
  for (const x of [-11, -4, 3, 10]) for (let y = 34; y < 80; y += 0.5) { const xx = cx + x + (y - 34) * x / 46; if (g.get(Math.round(xx * BK), Math.round(y * BK))) { bpx(g, xx, y, Rb[1]); bpx(g, xx - 0.7, y, Rb[3]); } }
  strokes(g, cx - 19, 24, cx + 19, 82, Math.PI / 2, 4, 5, 0.12);
  E(cx - 8, 52, 1, 'w'); E(cx + 9, 61, 1, 'w'); E(cx - 2, 70, 1, 'w'); // eyes peering out of the folds
  // long hair spilling from the hood
  for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, x0 = cx + s * (6 + (i % 3) * 2), l = 16 + (i % 3) * 5, w = Math.sin(f * 0.8 + i) * 1.5;
    for (let y = 0; y < l; y += 0.5) bpx(g, x0 + s * y * 0.12 + w * y / l, 18 + y, y % 3 < 1 ? Hr[3] : Hr[1]); }
  // the hood and the mask
  ball(g, cx, 16, 12.5, 12.5, Rb); oval(g, cx, 18, 7.6, 9.6, '#0c0608');
  ball(g, cx, 18, 6, 7.5, Mk); limb(g, [[cx - 1, 18, 2.2], [cx - 6, 24, 1.4], [cx - 9, 29, 0.6]], Mk); // the hooked nose
  oval(g, cx - 2.6, 15.6, 1.6, 1.1, '#120808'); oval(g, cx + 2.8, 15.6, 1.6, 1.1, '#120808'); E(cx - 2.6, 16, 1, 'l'); E(cx + 2.8, 16, 1, 'l');
  bline(g, cx + 2, 10.5, cx + 3.5, 15, Mk[1]); bline(g, cx + 3.5, 15, cx + 2.8, 20, Mk[1]); bline(g, cx - 3, 22, cx + 3, 22, Mk[0]); // a crack, a thin mouth
  // arms reaching out, fingers like twigs
  for (const s of [-1, 1]) { const hy = 46 + (s < 0 ? sw : -sw) * 2, hx = cx + s * 30;
    poly(g, [[cx + s * 8, 26], [cx + s * 14, 30], [cx + s * 18, 40], [cx + s * 12, 38]], Rb); // the sleeve
    limb(g, [[cx + s * 14, 34, 2.4], [cx + s * 21, 39, 2], [hx, hy, 1.8]], H); ball(g, cx + s * 21, 39, 1.8, 1.8, H);
    hand(g, hx, hy, s < 0 ? 2.3 : 0.85, H, RMP('#3a3028'), 7, 4, 1.1);
  }
  // the lantern swinging from one hand; its flame flickers
  const lx = cx + 30, ly = 52 - sw * 2; bline(g, lx, ly - 4, lx, ly + 6, '#2a2420');
  ball(g, lx, ly + 10, 3.6, 4.2, RMP(c.lamp), { flat: true, I: [0, 0.15, -0.1, 0.1][f] }); oval(g, lx, ly + 10.5, 1, 1.6 + (f % 2) * 0.5, '#ffffff');
  brect(g, lx - 3.5, ly + 5.5, 7, 1.2, '#2a2420'); brect(g, lx - 3.5, ly + 14.5, 7, 1.2, '#2a2420'); bline(g, lx - 3, ly + 6, lx - 3, ly + 14, '#2a2420'); bline(g, lx + 3, ly + 6, lx + 3, ly + 14, '#2a2420');
  if (P2) glow(g, [[cx - 6, 40], [cx - 2, 48], [cx - 5, 56], [cx - 1, 64]], c.lamp, Rb[3], 0.5 + (f % 2) * 0.2);
  return g;
};

// ---------- 6: the rime beast. A hunched, shaggy thing grown over with ice ----------
BOSS_ART2.rime = ({ E, pose, P2, f }) => {
  const g = BA3.mk(84, 76), F = RMP('#9cb8d2'), Fd = RMP('#6a86a2'), I = RMP('#6ad8f8'), Fc = RMP('#34405e'), Bn = RMP(CLAW);
  const br = [0, 0.5, 1, 0.5][f] + (pose === 1 ? 0.5 : 0), raise = pose === 2, slam = pose === 3, curl = pose === 4, low = slam ? 3 : 0, by = br + low;
  const crystal = (x, y, h, lean) => { const tip = [x + lean, y - h]; poly(g, [[x - 3, y], tip, [x, y]], I, { band: () => 3 }); poly(g, [[x, y], tip, [x + 3, y]], I, { band: () => 1 }); bline(g, x, y, tip[0], tip[1] + 1, I[4]); };
  const icicle = (x, y, l) => { for (let k = 0; k < l; k += 0.5) { const w = (1 - k / l) * 1.2; bline(g, x - w, y + k, x + w, y + k, k < 1 ? I[4] : I[2]); bpx(g, x - w, y + k, I[3]); } };
  if (curl) { ball(g, 42, 48, 26, 22, F); strokes(g, 16, 26, 68, 70, 0.9, 4, 4, 0.2); for (let i = 0; i < 6; i++) crystal(24 + i * 7, 30 + Math.abs(i - 2.5) * 3, 10 + (i % 2) * 5, i - 3);
    ball(g, 28, 54, 8, 6, Fc); E(25, 53, 1, 'r'); E(31, 53, 1, 'r'); teeth(g, 24, 56.5, 3, 3, 2, Bn, 1); return g; }
  limb(g, [[58, 52 + low, 6], [64, 64, 5], [66, 72, 4]], Fd); teeth(g, 63, 72, 3, 2.5, 2, I, 1);
  ball(g, 48, 42 + by, 26, 20 + br * 0.3, F);
  strokes(g, 22, 24, 74, 62 + by, 1.1, 4, 4, 0.2); // shaggy fur
  for (let x = 24; x < 74; x += 2) { const y = 60 + by + ((x / 2) % 2) * 1.5; tube(g, x, y - 2, 1, x + 0.5, y + 1.5, 0.3, F); } // the ragged hem
  for (let i = 0; i < 6; i++) crystal(38 + i * 7, 26 + by + Math.abs(i - 2) * 2, 9 + ((i + 1) % 3) * 4, 2 + Math.floor(i / 2));
  limb(g, [[54, 56 + low, 6.2], [58, 66, 5], [56, 73, 4]], F); ballR(g, 54, 56 + low, 5, 7, 0.3, F, { I: 0.12 }); teeth(g, 51, 73, 3, 3, 2, I, 1);
  // the face: dark, flat, all mouth and eyes; its breath steams
  ball(g, 24, 36 + by, 11.5, 10.5, F); strokes(g, 13, 26 + by, 35, 46 + by, 2.2, 3, 4, 0.18); ball(g, 21, 38 + by, 7.6, 7, Fc);
  ballR(g, 21, 33.5 + by, 7, 1.8, 0, Fc, { I: 0.3 }); E(18, 35.5 + by, 1, 'r'); E(25, 35.5 + by, 1, 'r');
  const my = 41 + by; brect(g, 15, my, 12, 3.2, '#0a0610'); teeth(g, 16, my, 4, 3, 2, Bn, 1); teeth(g, 17.5, my + 3, 3, 3, 2, Bn, -1);
  icicle(14, 46 + by, 4); icicle(20, 47 + by, 6); icicle(27, 46 + by, 3);
  for (let k = 0; k < 3; k++) { const x = 11 - k * 3 - f, y = my + 1 - k * 2 - f * 0.5; if (x > 0) ball(g, x, y, 1.6 + k * 0.6, 1.2 + k * 0.4, RMP('#d8f0ff'), { flat: true, I: 0.2 }); }
  // the arm, crusted with ice
  const arm = raise ? [[30, 42, 6], [18, 24, 5], [10, 8, 4]] : slam ? [[30, 46, 6], [16, 58, 5], [6, 70, 4]] : [[30, 46 + br, 6], [20, 58, 5], [16, 70, 4]];
  limb(g, arm, F); ballR(g, (arm[0][0] + arm[1][0]) / 2, (arm[0][1] + arm[1][1]) / 2, 6, 4, Math.atan2(arm[1][1] - arm[0][1], arm[1][0] - arm[0][0]), F, { I: 0.12 });
  strokes(g, Math.min(arm[0][0], arm[2][0]) - 6, Math.min(arm[0][1], arm[2][1]) - 6, Math.max(arm[0][0], arm[2][0]) + 6, Math.max(arm[0][1], arm[2][1]) + 6, 1.4, 3, 4, 0.16);
  const [hx, hy] = arm[2]; for (let i = -1; i <= 1; i++) tube(g, hx + i * 2.5, hy, 1.1, hx + i * 3 - 1, hy + (raise ? -6 : 5), 0.4, I);
  if (!raise) { icicle(arm[1][0] + 2, arm[1][1] + 4, 5); icicle(arm[1][0] - 2, arm[1][1] + 4, 3); } else crystal(arm[1][0] + 3, arm[1][1] - 2, 6, 2);
  if (P2) glow(g, [[44, 38 + br], [50, 44 + br], [58, 42 + br], [64, 48 + br]], '#e8ffff', '#4ad8ff', 0.5 + (f % 2) * 0.2);
  return g;
};

// ---------- 7 / 14: the golem. Stacked stone with a burning core ----------
BOSS_ART2.golem = ({ E, pose, P2, region, f }) => {
  const g = BA3.mk(88, 82), c = BA3.pick({ 1: { stone: '#6c768c', core: '#5ae6ff', halo: '#2a90ff', moss: '#5a8c3a' }, 3: { stone: '#54403e', core: '#ffb43a', halo: '#ff4a10', moss: null } }, region);
  const St = RMP(c.stone), Dk = RMP(BA3.mix(c.stone, '#000000', 0.35)), br = [0, 0.5, 1, 0.5][f] + (pose === 1 ? 0.5 : 0), raise = pose === 2, slam = pose === 3, curl = pose === 4, low = slam ? 4 : curl ? 14 : 0, by = br + low;
  const pulse = [0, 0.6, 1, 0.6][f];
  if (!curl) { block(g, 52, 62, 12, 20, Dk, { chip: true }); block(g, 29, 62, 14, 20, St, { crack: true }); block(g, 27, 77, 18, 5, St); block(g, 50, 77, 15, 5, Dk); }
  if (!curl) { block(g, 66, 30 + by, 12, 12, Dk); block(g, 68, 42 + by, 11, 14, Dk, { chip: true }); block(g, 66, 56 + by, 14, 12, Dk); }
  block(g, 26, 26 + by, 44, 38, St, { crack: true }); block(g, 30, 30 + by, 18, 12, St, { chip: true }); block(g, 50, 44 + by, 16, 14, St, { crack: true }); block(g, 54, 28 + by, 13, 12, St);
  block(g, 22, 12 + by, 20, 16, St, { chip: true }); block(g, 20, 22 + by, 24, 5, St); // the head, low and forward, with a heavy jaw
  brect(g, 25, 17.5 + by, 14, 4, '#0a0808'); E(28.5, 19.5 + by, 1, 'l'); E(35.5, 19.5 + by, 1, 'l');
  // runes cut into the stone, glowing in time with the core
  for (const [x, y] of [[57, 32], [60, 35], [34, 50], [37, 54]]) glow(g, [[x, y + by], [x + 2, y + by], [x + 2, y + 2 + by]], c.core, c.halo, 0.3 + pulse * 0.25);
  // the core, and cracks leading out of it
  const kx = 46, ky = 46 + by; ball(g, kx, ky, 6.5, 6.5, Dk); ball(g, kx, ky, 4.8 + pulse * 0.5, 4.8 + pulse * 0.5, RMP(c.core), { I: 0.2 });
  glow(g, [[kx + 6, ky], [kx + 12, ky - 4], [kx + 18, ky - 3]], c.core, c.halo, 0.45 + pulse * 0.2); glow(g, [[kx - 4, ky + 6], [kx - 8, ky + 14]], c.core, c.halo, 0.45 + pulse * 0.2);
  if (P2) glow(g, [[kx, ky - 6], [kx + 2, ky - 14], [kx - 3, ky - 18]], c.core, c.halo, 0.6, 2);
  if (c.moss) { for (const [x, y, w] of [[23, 12, 9], [28, 26, 7], [55, 28, 10], [67, 30, 6]]) for (let i = 0; i < w; i += 0.5) { bpx(g, x + i, y + by, (i * 2) % 3 ? '#7ab04a' : '#5a8c3a'); if ((i * 2) % 2) bpx(g, x + i, y + by + 0.8, '#3a6028'); }
    for (const [x, y, l] of [[26, 13, 6], [58, 29, 8], [69, 31, 5]]) for (let k = 0; k < l; k += 0.5) bpx(g, x + Math.sin(k / 2 + f) * 0.6, y + by + k, k > l - 1 ? '#a0d070' : '#4a7a30'); }
  else for (const [x, y] of [[44, 64], [62, 58]]) { const l = 2 + f; for (let k = 0; k < l; k += 0.5) bpx(g, x, y + by + k, k > l - 1 ? '#ffe080' : c.core); } // lava dripping
  // the near arm: a column of blocks ending in a great fist
  let fist;
  if (raise) { block(g, 14, 16 + low, 12, 16, St, { crack: true }); block(g, 10, 2, 16, 16, St, { chip: true }); fist = [10, 2]; }
  else if (slam) { block(g, 12, 36 + low, 12, 14, St); block(g, 4, 60, 18, 18, St, { crack: true }); fist = [4, 60]; }
  else if (curl) fist = null;
  else { block(g, 16, 30 + by, 12, 14, St); block(g, 14, 44 + br, 11, 14, St, { crack: true }); block(g, 10, 58 + br, 18, 16, St, { chip: true }); fist = [10, 58 + br]; }
  if (fist) for (let i = 1; i < 4; i++) { bline(g, fist[0] + 2, fist[1] + i * 4, fist[0] + 7, fist[1] + i * 4, St[0]); bline(g, fist[0] + 2, fist[1] + i * 4 + 0.8, fist[0] + 7, fist[1] + i * 4 + 0.8, St[3]); }
  return g;
};

// ---------- 8 / 15: the spider. A pale mask where its face should be ----------
BOSS_ART2.spider = ({ E, pose, P2, region, f }) => {
  const g = BA3.mk(110, 62), c = BA3.pick({ 1: { body: '#3c2c4e', mark: '#5ae0c4', hair: '#7a6a90' }, 3: { body: '#6c2c1c', mark: '#ffd040', hair: '#b07050' } }, region);
  const Bd = RMP(c.body), Far = RMP(BA3.mix(c.body, '#000000', 0.4)), Mk = RMP(BONE), Hr = RMP(c.hair), br = [0, 0.5, 1, 0.5][f] + (pose === 1 ? 0.5 : 0), cr = pose === 2, air = pose === 3, open = pose === 4;
  const by = cr ? 36 : air ? 26 : 32 - br * 0.6, foot = air ? -6 : 0, rear = open ? -5 : 0;
  const KN = [[22, -12, 6, 58], [36, -22, 26, 60], [62, -24, 62, 60], [88, -16, 104, 58]], lift = cr ? 7 : 0;
  const leg = (R, x0, kx, ky, tx, ty, hair) => { limb(g, [[x0, by + 2, 2.8], [kx, ky, 2.1], [tx, ty, 0.8]], R); ball(g, kx, ky, 2.4, 2.4, R);
    if (hair) for (let t = 0.2; t < 0.95; t += 0.18) { const x = x0 + (kx - x0) * t, y = by + 2 + (ky - by - 2) * t; bline(g, x, y, x - 0.6, y - 1.6, Hr[3]); const x2 = kx + (tx - kx) * t, y2 = ky + (ty - ky) * t; bline(g, x2, y2, x2 + 1.4, y2 - 0.8, Hr[2]); } };
  const step = i => (f + i) % 4 === 0 ? -1 : 0; // the legs shift their footing
  for (let i = 0; i < 4; i++) leg(Far, 42 + i * 5, KN[i][0] + 6, by + KN[i][1] + 6 + lift, Math.min(108, KN[i][2] + 8), KN[i][3] - 2 + foot + step(i + 1), false);
  // the abdomen: banded, hairy, with its warning mark
  ball(g, 78, by - 4 - rear * 0.5, 27, 19 + br * 0.3, Bd);
  for (let k = 0; k < 4; k++) ballR(g, 70 + k * 7, by - 4 - rear * 0.5, 1.4, 15 - Math.abs(k - 1.5) * 2, 0.15, Bd, { I: -0.45, clip: (x, y) => ((x - 78) / 27.4) ** 2 + ((y - by + 4) / 19.4) ** 2 <= 1 });
  poly(g, [[73, by - 14], [85, by - 14], [80.5, by - 4], [85, by + 6], [73, by + 6], [77.5, by - 4]], RMP(c.mark), { band: () => 3 });
  strokes(g, 52, by - 23, 104, by + 14, -1.1, 2, 4, -0.25); for (let i = 0; i < 11; i++) bline(g, 58 + i * 4.4, by - 21 + Math.abs(i - 5) * 0.9, 57 + i * 4.4, by - 23.5 + Math.abs(i - 5) * 0.9, Hr[3]);
  ball(g, 104.5, by - 1, 2, 2.4, Bd); // spinnerets
  ball(g, 46, by + 1 + rear, 15, 11, Bd); strokes(g, 32, by - 10, 60, by + 12, -1.3, 2, 4, -0.2);
  for (let i = 0; i < 4; i++) leg(Bd, 40 + i * 6, KN[i][0], by + KN[i][1] + lift + rear, KN[i][2], KN[i][3] + foot - (air ? i * 2 : 0) + step(i), true);
  // the mask, the fangs and a cluster of eyes
  const fx = 31, fy = by + 1 + rear; ball(g, fx, fy, 8.5, 9.5, Mk); oval(g, fx - 3.6, fy - 2, 2.2, 1.7, '#100808'); oval(g, fx + 3, fy - 2, 2.2, 1.7, '#100808');
  E(fx - 3.6, fy - 1.6, 1, 'w'); E(fx + 3, fy - 1.6, 1, 'w'); E(fx - 0.5, fy - 7, 1, 'r'); E(fx + 5, fy - 6, 1, 'r'); E(fx - 6, fy - 6, 1, 'r'); E(fx + 2, fy - 8.5, 1, 'r');
  bline(g, fx + 4, fy - 8, fx + 2, fy + 1, Mk[1]); bline(g, fx - 5, fy + 3, fx + 4, fy + 3, Mk[1]);
  const fang = (open ? 7 : 3) + (f % 2) * 0.8; tube(g, fx - 4, fy + 7, 1.7, fx - 6, fy + 7 + fang, 0.5, Mk); tube(g, fx + 2, fy + 7, 1.7, fx + 3.5, fy + 7 + fang, 0.5, Mk);
  if (open) oval(g, fx - 1, fy + 6, 3, 1.6, '#2a0408');
  if (P2) glow(g, [[70, by - 10], [64, by - 2], [70, by + 8]], c.mark, c.mark, 0.35);
  return g;
};

// ---------- 9 / 13: the crow. Wings like a cloak, a beaked skull ----------
BOSS_ART2.crow = ({ E, pose, P2, region, f }) => {
  const g = BA3.mk(120, 78), c = BA3.pick({ 2: { feather: '#2a2e48', tip: null }, 3: { feather: '#5c5452', tip: '#ff7a2a' } }, region);
  const Fe = RMP(c.feather), Bn = RMP(BONE), Tl = RMP('#4a4040'), wy = [-14, -4, 8, -4][pose % 4], bob = [0, 0.5, 1, 0.5][f], cx = 60;
  const Fd = RMP(BA3.mix(c.feather, '#000000', 0.28)), Fl = RMP(BA3.mix(c.feather, '#8090c0', 0.12));
  // one feather: a long leaf with a lit upper edge, a pale shaft and, now and then, a ragged notch
  const feather = (x, y, a, len, w, R, shaft = true, rag = false) => { const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca;
    poly(g, [[x + nx * w * 0.45, y + ny * w * 0.45], [x + ca * len * 0.5 + nx * w, y + sa * len * 0.5 + ny * w], [x + ca * len * 0.92 + nx * w * 0.45, y + sa * len * 0.92 + ny * w * 0.45], [x + ca * len, y + sa * len], [x + ca * len * 0.8 - nx * w * 0.7, y + sa * len * 0.8 - ny * w * 0.7], [x - nx * w * 0.45, y - ny * w * 0.45]], R);
    if (shaft) bline(g, x, y, x + ca * len * 0.86, y + sa * len * 0.86, R[3]);
    if (rag) { BA3.erase(g, x + ca * len * 0.8 + nx * w * 0.8, y + sa * len * 0.8 + ny * w * 0.8, 0.8); }
    return [x + ca * len, y + sa * len]; };
  for (let k = -3; k <= 3; k++) feather(cx + k * 0.8, 44 + bob, Math.PI / 2 + k * 0.16, 22 - Math.abs(k) * 1.5, 3.2, Fd, true, k === 1); // the tail fan
  for (const s of [-1, 1]) {
    const X = x => cx + s * x, ang = a => s > 0 ? a : Math.PI - a, tilt = wy * 0.018, sh = [X(8), 28 + bob], wr = [X(36), 21 + wy * 0.6];
    // primaries: the long fingers of the wing, fanned from the wrist, the outermost drawn first
    for (let k = 6; k >= 0; k--) { const t = k / 6, bx = wr[0] + s * t * 7, by = wr[1] + t * 4, tip = feather(bx, by, ang(-0.25 + t * 1.15 + tilt), 25 - t * 8, 3.4, k % 2 ? Fe : Fl, true, k === 2 || k === 5);
      if (c.tip) glow(g, [tip, [tip[0] - s, tip[1] - 1]], '#ffc070', c.tip, 0.5 + (f % 2) * 0.2); }
    // secondaries hang from the forearm, then two rows of coverts lie over their roots
    for (let k = 0; k < 7; k++) { const t = k / 6, bx = sh[0] + (wr[0] - sh[0]) * t, by = sh[1] + (wr[1] - sh[1]) * t + 2; feather(bx, by, ang(1.35 - t * 0.35 + tilt * 0.6), 19 - t * 2, 3.2, k % 2 ? Fe : Fl, true, k === 4); }
    for (let k = 0; k < 7; k++) { const t = k / 6, bx = sh[0] + (wr[0] - sh[0]) * t + s * 1, by = sh[1] + (wr[1] - sh[1]) * t - 1; feather(bx, by, ang(1.1 - t * 0.4 + tilt * 0.5), 10, 2.8, Fl, false); }
    for (let k = 0; k < 6; k++) { const t = k / 5, bx = sh[0] + (wr[0] - sh[0]) * t, by = sh[1] + (wr[1] - sh[1]) * t - 3; feather(bx, by, ang(0.9 - t * 0.3 + tilt * 0.4), 6.5, 2.4, Fe, false); }
    limb(g, [[sh[0], sh[1] - 3, 3], [wr[0], wr[1] - 2, 2], [wr[0] + s * 5, wr[1] - 1, 1.2]], Fl); // the leading edge
  }
  ball(g, cx, 36 + bob, 11.5, 15, Fe);
  for (let r = 0; r < 6; r++) for (let k = -2; k <= 2; k++) { const x = cx + k * 4 + (r % 2 ? 2 : 0), y = 27 + r * 3.6 + bob; if (Math.abs(x - cx) > 10 - r * 0.3) continue; for (let d = -1.6; d <= 1.6; d += 0.4) { bpx(g, x + d, y + 1.4 - d * d * 0.3, Fe[1]); bpx(g, x + d, y + 0.6 - d * d * 0.3, Fe[3]); } } // chest feathers
  for (const s of [-1, 1]) { limb(g, [[cx + s * 4, 48 + bob, 2.2], [cx + s * 5, 58 + bob, 1.5]], Tl); for (let k = -1; k <= 1; k++) limb(g, [[cx + s * 5, 58 + bob, 0.9], [cx + s * 5 + k * 3, 62 + bob, 0.6], [cx + s * 5 + k * 3.6, 64 + bob, 0.2]], Bn); }
  // the skull, with a long dark beak
  ball(g, cx, 20 + bob, 8.5, 8.5, Bn); limb(g, [[cx, 23 + bob, 3.6], [cx, 31 + bob, 2.1], [cx - 1, 37 + bob, 0.5]], RMP('#2a2420')); bline(g, cx - 1, 24 + bob, cx - 1, 33 + bob, '#5a5048');
  oval(g, cx - 3.6, 18 + bob, 2.2, 2.2, '#100808'); oval(g, cx + 3.6, 18 + bob, 2.2, 2.2, '#100808'); E(cx - 3.6, 18.5 + bob, 1, 'r'); E(cx + 3.6, 18.5 + bob, 1, 'r');
  bline(g, cx + 2, 12.5 + bob, cx + 4, 16 + bob, Bn[1]); bline(g, cx - 5, 23 + bob, cx - 3, 25 + bob, Bn[1]);
  if (P2) glow(g, [[cx - 4, 34 + bob], [cx, 40 + bob], [cx + 4, 34 + bob]], '#ffd27a', '#ff4a20', 0.5 + (f % 2) * 0.2);
  return g;
};

// ---------- 10: the scarecrow. Burlap, straw and a rusted sickle ----------
BOSS_ART2.scarecrow = ({ E, pose, P2, f }) => {
  const g = BA3.mk(64, 92), Sk = RMP('#b48c5a'), Co = RMP('#4c5c3a'), Pa = RMP('#7a4a3a'), Ht = RMP('#3a3044'), Sw = RMP('#e0c25a'), Me = RMP('#a8b0bc'), Po = RMP('#5a4430');
  const wind = pose === 1, lunge = pose === 2, air = pose === 3, lean = lunge ? 5 : wind ? -2 : 0, sx = y => -lean * (80 - y) / 80, sw = [0, 0.7, 1.4, 0.7][f];
  tube(g, 40, 18, 2.3, 40, 91, 2.3, Po); strokes(g, 38, 18, 42, 91, Math.PI / 2, 4, 3, 0.2); // the stake, wood grain and all
  for (const [s, R] of [[1, RMP('#3a3028')], [-1, RMP('#4a3c30')]]) { const bx = 32 + s * 5; limb(g, air ? [[bx, 64, 3], [bx - 4, 74, 2.5]] : [[bx, 64, 3], [bx + s, 80, 2.5], [bx, 88, 2.5]], R);
    for (let k = -1; k <= 1; k++) bline(g, bx + k * 2, air ? 76 : 89, bx + k * 3, air ? 80 : 91.5, Sw[k ? 2 : 3]); }
  // the coat: patched, buttoned, belted with rope, its hem swaying
  poly(g, [[22 + sx(30), 30], [44 + sx(30), 30], [48 + sw, 70], [16 + sw, 70]], Co, { band: (x, y) => y > 62 ? 1 : 2 });
  strokes(g, 16, 30, 48, 70, Math.PI / 2, 3, 4, 0.14);
  poly(g, [[26 + sx(42), 42], [33 + sx(42), 42], [33 + sx(50), 50], [26 + sx(50), 50]], Pa); for (let i = 0; i < 4; i++) { bpx(g, 26.5 + sx(42) + i * 2, 42, Sw[3]); bpx(g, 26.5 + sx(50) + i * 2, 50, Sw[3]); }
  poly(g, [[38 + sw * 0.6, 56], [44 + sw * 0.6, 56], [45 + sw * 0.7, 63], [38 + sw * 0.7, 63]], RMP('#5a6a7a')); for (let i = 0; i < 3; i++) bpx(g, 39 + sw * 0.6 + i * 2.2, 56, '#c8c0a0');
  for (const y of [36, 44, 52]) ball(g, 34 + sx(y), y, 1, 1, RMP('#8a6a40'));
  tube(g, 18 + sx(56), 56, 1.1, 46 + sx(56), 56, 1.1, RMP('#a08050')); strokes(g, 17, 55, 47, 57.5, 0.8, 1, 2, 0.3);
  for (let x = 16; x <= 48; x += 2.6) bline(g, x + sw, 70, x + sw * 1.4 + ((Math.round(x) % 2) ? 1 : -1), 75 + (Math.round(x * 7) % 3), Sw[(Math.round(x) % 3) ? 2 : 3]); // straw spilling from the hem
  // arms, straw spilling from the cuffs, and the sickle
  limb(g, [[44 + sx(32), 32, 3], [54 + sx(36), 40 + sw * 0.5, 2.6]], RMP('#3c4a2e')); for (let k = 0; k < 4; k++) bline(g, 55 + sx(36), 39.5 + k + sw * 0.5, 59.5 + sx(36), 41 + k * 2 + sw * 0.5, Sw[k % 2 ? 2 : 3]);
  const hand = lunge ? [20, 40] : wind ? [16 + sx(14), 10] : [12, 56], arm = [[22 + sx(32), 32, 3], [14 + sx(40), (32 + hand[1]) / 2 + 4, 2.6], [hand[0], hand[1], 2.2]];
  limb(g, arm, Co); for (let k = 0; k < 4; k++) bline(g, hand[0], hand[1] + k - 1.5, hand[0] - 3.5, hand[1] + k * 2 - 2.5, Sw[k % 2 ? 2 : 3]);
  const [hx, hy] = hand, th = wind ? -Math.PI * 0.62 : lunge ? Math.PI : Math.PI * 0.5, dx = Math.cos(th), dy = Math.sin(th), ex = hx + dx * 9, ey = hy + dy * 9;
  tube(g, hx - dx * 2, hy - dy * 2, 1.5, ex, ey, 1.3, Po);
  { const nx = dy, ny = -dx, ccx = ex - nx * 8, ccy = ey - ny * 8, a0 = Math.atan2(ey - ccy, ex - ccx); let qx0 = ex, qy0 = ey; // the blade hooks round in a crescent, rust on its back
    for (let k = 1; k <= 12; k++) { const a = a0 - k / 12 * Math.PI * 1.15 * (lunge ? -1 : 1), qx = ccx + Math.cos(a) * 8, qy = ccy + Math.sin(a) * 8; tube(g, qx0, qy0, 2.2 * (1 - (k - 1) / 13), qx, qy, 2.2 * (1 - k / 13), Me, { metal: true }); if (k % 4 === 1) bpx(g, qx, qy, '#8a4a2a'); qx0 = qx; qy0 = qy; } }
  // the sack head: woven burlap, a stitched grin, holes for eyes, a floppy hat
  const kx = 33 + sx(18), ky = 20 + [0, 0.3, 0.6, 0.3][f]; ball(g, kx, ky, 9.5, 9.5, Sk);
  strokes(g, kx - 10, ky - 10, kx + 10, ky + 10, 0, 1, 3, 0.15); strokes(g, kx - 10, ky - 10, kx + 10, ky + 10, Math.PI / 2, 1, 3, 0.15);
  for (let x = -5.5; x <= 5.5; x += 0.5) bpx(g, kx + x, ky + 4 - Math.cos(x / 5.5 * Math.PI / 2) * 2, '#2a1810');
  for (let x = -4.5; x <= 4.5; x += 1.8) bline(g, kx + x, ky + 2.7 - Math.cos(x / 5.5 * Math.PI / 2) * 2, kx + x, ky + 5.5 - Math.cos(x / 5.5 * Math.PI / 2) * 2, '#5a3a22');
  oval(g, kx - 3.6, ky - 2, 1.8, 1.6, '#0c0606'); oval(g, kx + 3.2, ky - 2, 1.8, 1.6, '#0c0606'); E(kx - 3.6, ky - 1.6, 1, 'l'); E(kx + 3.2, ky - 1.6, 1, 'l');
  for (let i = 0; i < 4; i++) bline(g, kx + 5 + i * 0.5, ky - 7 + i * 2, kx + 7 + i * 0.5, ky - 6 + i * 2, '#5a3a22'); // a stitched seam
  tube(g, kx - 9, ky + 8.5, 0.9, kx + 9, ky + 8.5, 0.9, RMP('#8a6a40')); for (let k = 0; k < 5; k++) bline(g, kx - 7 + k * 3.5, ky + 9, kx - 8 + k * 3.5, ky + 12.5, Sw[k % 2 ? 2 : 3]);
  poly(g, [[kx - 15, ky - 6], [kx + 13, ky - 6], [kx + 10, ky - 8], [kx + 4, ky - 18], [kx + 8 + sw, ky - 20], [kx - 4, ky - 16], [kx - 10, ky - 8]], Ht);
  tube(g, kx - 9.5, ky - 8, 0.9, kx + 9.5, ky - 8, 0.9, RMP('#7a3a2a'));
  if (P2) glow(g, [[kx - 6, ky + 4], [kx, ky + 5], [kx + 6, ky + 4]], '#ffb040', '#ff4a10', 0.5 + (f % 2) * 0.2);
  return g;
};

// ---------- 12 / 16: the regent. Armour with nobody inside, a crown of thorns over one floating eye ----------
BOSS_ART2.regent = ({ E, pose, P2, region, f }) => {
  const g = BA3.mk(62, 78), c = BA3.pick({ 2: { armor: '#b8a05e', trim: '#f0d890', cape: '#5c2c6e', gem: '#ff4a6a' }, 3: { armor: '#4e5260', trim: '#c8a060', cape: '#8c1a1a', gem: '#ff3a2a' } }, region);
  const Ar = RMP(c.armor), Cp = RMP(c.cape), Dk = RMP(BA3.mix(c.armor, '#000000', 0.45)), Tr = c.trim, wind = pose === 1, lunge = pose === 2, air = pose === 3, lean = lunge ? 5 : wind ? -2 : 0, sx = y => -lean * (70 - y) / 70, sw = [0, 0.8, 1.6, 0.8][f];
  // the cape, its torn hem rippling
  poly(g, [[28 + sx(22), 22], [44 + sx(22), 22], [54 + sw, 72], [50 + sw, 75], [46 + sw * 0.6, 72], [42, 77], [38 + sw * 0.4, 73], [34, 77], [26, 72]], Cp, { band: (x, y) => x > 44 ? 1 : 2 });
  for (const x of [32, 38, 46]) for (let y = 28; y < 74; y += 0.5) { const xx = x + (y - 28) * (x - 36) / 50 + (y > 60 ? sw * (y - 60) / 14 : 0); if (g.get(Math.round(xx * BK), Math.round(y * BK))) bpx(g, xx, y, Cp[1]); }
  // greaves and sabatons, a skirt of mail
  for (const [s, R] of [[1, Dk], [-1, Ar]]) { const bx = 32 + s * 5;
    if (air) limb(g, [[bx, 56, 4], [bx - 4, 64, 3.5], [bx - 2, 70, 3]], R, { metal: true });
    else { limb(g, [[bx, 54, 4], [bx, 66, 3.5], [bx, 73, 3.2]], R, { metal: true }); ball(g, bx, 64, 3.2, 2.2, R, { metal: true }); block(g, bx - 5, 73.5, 10, 4, R); } }
  poly(g, [[25 + sx(52), 52], [42 + sx(52), 52], [44, 60], [23, 60]], RMP('#5a5a66')); strokes(g, 23, 52, 44, 60, 0, 1, 2, 0.35); strokes(g, 23, 53, 44, 60, Math.PI / 2, 1, 2, -0.2);
  // the breastplate and its gilded trim
  limb(g, [[34 + sx(30), 28, 9], [33 + sx(46), 46, 7.5], [33 + sx(54), 53, 8]], Ar, { metal: true });
  for (let y = 34; y < 52; y += 6) { bline(g, 27 + sx(y), y, 40 + sx(y), y, Ar[0]); bline(g, 27 + sx(y), y + 0.8, 40 + sx(y), y + 0.8, Ar[3]); }
  bline(g, 34 + sx(22), 21, 33 + sx(52), 52, Ar[3]); for (const y of [28, 38, 48]) bpx(g, 26.5 + sx(y), y, Tr);
  ball(g, 33 + sx(53), 53, 9, 3, Dk); ball(g, 33 + sx(53), 53, 2, 1.8, RMP(Tr), { metal: true }); // the belt and its buckle
  ball(g, 44 + sx(26), 26, 7, 6, Dk, { metal: true }); // the far pauldron
  // the arm, the gauntlet and the long blade
  const hand = lunge ? [12, 34] : wind ? [24 + sx(14), 14] : [20, 46]; limb(g, [[26 + sx(28), 28, 4], [hand[0] + 2, (28 + hand[1]) / 2 + 4, 3], [...hand, 3]], Ar, { metal: true });
  ball(g, hand[0] + 2, (28 + hand[1]) / 2 + 4, 3.2, 3.2, Ar, { metal: true }); ball(g, hand[0], hand[1], 3.2, 3, Dk, { metal: true });
  const [hx, hy] = hand, tip = lunge ? [hx - 13, hy + 1] : wind ? [hx - 8, hy - 12] : [hx - 2, hy + 26], hilt = lunge ? [hx + 6, hy] : wind ? [hx + 4, hy + 6] : [hx + 1, hy - 6];
  tube(g, hilt[0], hilt[1], 1.2, hx, hy, 1.2, RMP('#4a3020')); ball(g, hilt[0], hilt[1], 1.5, 1.5, RMP(Tr), { metal: true });
  tube(g, hx, hy, 1.9, tip[0], tip[1], 0.5, RMP('#c8d0dc'), { metal: true }); bline(g, hx, hy, hx + (tip[0] - hx) * 0.8, hy + (tip[1] - hy) * 0.8, '#7a8290'); // the fuller
  const gx = (tip[1] - hy), gy = -(tip[0] - hx), gl = Math.hypot(gx, gy) || 1; tube(g, hx - gx / gl * 3.5, hy - gy / gl * 3.5, 1, hx + gx / gl * 3.5, hy + gy / gl * 3.5, 1, RMP(Tr), { metal: true }); // the crossguard
  ball(g, 25 + sx(26), 26, 8, 7, Ar, { metal: true }); for (let k = 0; k < 3; k++) bline(g, 19 + sx(26) + k, 28 + k * 2, 31 + sx(26) - k, 28 + k * 2, Ar[0]); bpx(g, 22 + sx(26), 23, Tr); bpx(g, 28 + sx(26), 23, Tr); // the near pauldron, banded
  // where a head should be: a floating eye under a crown of thorns
  const kx = 34 + sx(10), ky = 13 + [0, -0.5, -1, -0.5][f]; ball(g, kx, ky + 1, 4.2, 4.2, RMP('#2a0a10')); glow(g, [[kx - 3, ky + 1], [kx + 3, ky + 1]], '#2a0a10', c.gem, 0.15); E(kx, ky + 1, 2, 'w');
  for (let i = 0; i < 7; i++) { const a = Math.PI + i / 6 * Math.PI, x = kx + Math.cos(a) * 8, y = ky - 6 + Math.sin(a) * 2; tube(g, x, y, 1.1, x + Math.cos(a) * 2, y - 4 - (i % 2) * 2, 0.3, RMP('#3a2a20')); }
  tube(g, kx - 8.5, ky - 6, 0.9, kx + 8.5, ky - 6, 0.9, RMP('#3a2a20')); ball(g, kx, ky - 7, 1.2, 1.2, RMP(c.gem));
  if (P2) glow(g, [[34 + sx(26), 26], [33 + sx(36), 36], [34 + sx(46), 46]], c.gem, c.gem, 0.4);
  return g;
};

// ---------- 20: the Darkness Demon. Horns, torn wings, a powerful body split by molten seams, a tail of smoke ----------
BOSS_ART2.demon = ({ E, pose, phase, P2, f }) => {
  const g = BA3.mk(110, 104), Sk = RMP('#3c2442'), Wg = RMP('#7c1a28'), Hn = RMP('#d8c8a8'), Cl = RMP(CLAW), Sm = RMP('#1e1226'), HOT = '#ffd06a', HALO = '#ff3a10';
  const bob = [0, 1, 2, 1][pose % 4] * 0.6 + [0, 0.4, 0.8, 0.4][f], raise = pose === 4, slam = pose === 5, cx = 55, wy = (raise ? -6 : slam ? 6 : [0, -2, -3, -2][pose % 4]) + [0, -1, -2, -1][f];
  // torn wings: bone fingers, veined membrane
  for (const s of [-1, 1]) { const X = x => cx + s * x, sh = [X(12), 34 + bob], el = [X(32), 14 + wy], fingers = [[X(52), 4 + wy], [X(54), 26 + wy], [X(46), 50 + wy * 0.5], [X(30), 58 + wy * 0.3]];
    poly(g, [sh, el, ...fingers, [X(14), 50 + bob]], Wg, { band: (x, y) => y > 40 + wy ? 1 : 2 });
    for (let k = 1; k < 4; k++) { const a = fingers[k - 1], b = fingers[k], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 5]; bline(g, el[0], el[1], m[0], m[1], Wg[1]); bline(g, m[0], m[1], (m[0] + sh[0]) / 2, (m[1] + sh[1]) / 2 + 4, Wg[1]); } // veins
    for (let k = 0; k < 3; k++) { const a = fingers[k], b = fingers[k + 1]; for (const t of [0.3, 0.7]) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t + 3.5; erase(g, x, y, 1.2); erase(g, x + s * 0.8, y + 1.4, 0.9); } } // tears in the membrane
    limb(g, [[...sh, 3.2], [...el, 2.4], [...fingers[0], 0.8]], Sk); ball(g, el[0], el[1], 2.8, 2.8, Sk); for (let k = 1; k < 4; k++) tube(g, el[0], el[1], 1.5, fingers[k][0], fingers[k][1], 0.5, Sk);
    tube(g, el[0], el[1], 1, el[0] + s * 1, el[1] - 5, 0.3, Cl); tube(g, ...fingers[0], 0.8, fingers[0][0] + s * 3, fingers[0][1] - 4, 0.3, Cl);
  }
  // a tail of smoke instead of legs, always curling
  for (let i = 0; i < 8; i++) { const x0 = cx - 16 + i * 4.6, sway = Math.sin((pose + f) * 1.1 + i * 1.7) * 3, len = 22 + ((i * 5) % 4) * 4; limb(g, [[x0, 70 + bob, 4.2], [x0 + sway * 0.5 + (i - 3.5) * 0.5, 70 + bob + len * 0.5, 2.6], [x0 + sway + (i - 3.5), 70 + bob + len, 0.5]], Sm); }
  // the torso: waist, chest, pectorals, a ladder of abdominal muscle, the seam of fire down the middle
  ball(g, cx, 66 + bob, 15, 10, Sk); ball(g, cx, 50 + bob, 20, 15, Sk);
  for (const s of [-1, 1]) { ballR(g, cx + s * 8.5, 45.5 + bob, 9, 6, s * 0.25, Sk, { I: 0.05 }); bline(g, cx + s * 2, 50.5 + bob, cx + s * 15, 49 + bob, Sk[0]); ballR(g, cx + s * 15, 58 + bob, 3, 6, s * -0.3, Sk); } // pectorals, obliques
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]) ball(g, cx + s * 4.2, 56 + r * 4.4 + bob, 3.6, 2.1, Sk, { I: 0.05 });
  const seam = [[cx, 39 + bob], [cx - 2, 47 + bob], [cx + 1, 54 + bob], [cx - 1, 62 + bob], [cx + 1, 71 + bob]], heat = 0.5 + [0, 0.15, 0.3, 0.15][f];
  glow(g, seam, HOT, HALO, heat, 1);
  if (P2) { glow(g, [[cx - 14, 44 + bob], [cx - 9, 52 + bob], [cx - 12, 60 + bob]], HOT, HALO, heat); glow(g, [[cx + 14, 46 + bob], [cx + 10, 54 + bob], [cx + 13, 62 + bob]], HOT, HALO, heat); }
  if (phase >= 3) for (const [x, y] of [[-6, 50], [7, 58], [-10, 64], [12, 40], [-3, 66]]) glow(g, [[cx + x, y + bob], [cx + x + 2, y + bob + 3]], HOT, HALO, heat);
  // arms: raised to the sky, slammed down, or hanging with long claws
  for (const s of [-1, 1]) { const shX = cx + s * 19, shY = 40 + bob, el = raise ? [cx + s * 30, 26 + bob] : slam ? [cx + s * 28, 62 + bob] : [cx + s * 30, 54 + bob], hd = raise ? [cx + s * 28, 8 + bob] : slam ? [cx + s * 26, 88] : [cx + s * 32, 74 + bob];
    ball(g, shX, shY, 7.5, 6.5, Sk); ballR(g, shX + s * 1.5, shY - 1, 5, 3.5, s * 0.5, Sk, { I: 0.15 }); // the shoulder, the deltoid
    limb(g, [[shX, shY, 5], [...el, 4], [...hd, 3]], Sk);
    ballR(g, (shX + el[0]) / 2, (shY + el[1]) / 2, 5, 3.6, Math.atan2(el[1] - shY, el[0] - shX), Sk, { I: 0.12 }); ball(g, el[0], el[1], 3.4, 3.4, Sk);
    ballR(g, el[0] + (hd[0] - el[0]) * 0.35, el[1] + (hd[1] - el[1]) * 0.35, 4, 2.8, Math.atan2(hd[1] - el[1], hd[0] - el[0]), Sk, { I: 0.1 });
    if (P2) glow(g, [[el[0], el[1]], [(el[0] + hd[0]) / 2, (el[1] + hd[1]) / 2]], HOT, HALO, heat * 0.7);
    hand(g, hd[0], hd[1], raise ? -Math.PI / 2 : Math.PI / 2, Sk, Cl, 8, 4, 1);
  }
  // the head: a heavy brow, cheekbones, burning eyes, fangs, great curled horns ringed with ridges
  ball(g, cx, 28 + bob, 11.5, 10.5, Sk); ball(g, cx, 34.5 + bob, 7.5, 5, Sk); for (const s of [-1, 1]) ballR(g, cx + s * 6.5, 31 + bob, 3, 2, s * 0.4, Sk, { I: 0.15 });
  for (const s of [-1, 1]) { const H = [[cx + s * 7, 22 + bob, 3.4], [cx + s * 15, 16 + bob, 2.8], [cx + s * 18.5, 6 + bob, 2.1], [cx + s * 14.5, 0.5, 1.3], [cx + s * 10, 2, 0.5]]; limb(g, H, Hn);
    for (let k = 0; k < 3; k++) { const a = H[k], b = H[k + 1]; for (const t of [0.33, 0.66]) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, r = a[2] + (b[2] - a[2]) * t, nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1; bline(g, x - nx / nl * r, y - ny / nl * r, x + nx / nl * r, y + ny / nl * r, Hn[1]); } } }
  oval(g, cx - 4.8, 26 + bob, 2.6, 1.6, '#0a0408'); oval(g, cx + 4.8, 26 + bob, 2.6, 1.6, '#0a0408'); E(cx - 4.8, 26.5 + bob, 2, 'r'); E(cx + 4.8, 26.5 + bob, 2, 'r');
  for (const s of [-1, 1]) { tube(g, cx + s * 9, 22.5 + bob, 1.4, cx + s * 2, 24.5 + bob, 1, Sk, { I: 0.3 }); bline(g, cx + s * 9, 24 + bob, cx + s * 2, 25.5 + bob, Sk[0]); }
  bpx(g, cx - 1.4, 31 + bob, Sk[0]); bpx(g, cx + 1.4, 31 + bob, Sk[0]);
  oval(g, cx, 36 + bob, 5.6, 1.8, '#1a0408'); if (P2) bline(g, cx - 4, 36.4 + bob, cx + 4, 36.4 + bob, '#ff5a20'); teeth(g, cx - 5, 34.6 + bob, 6, 2, 2, Cl, 1); teeth(g, cx - 4, 37.6 + bob, 5, 2, 1.6, Cl, -1);
  tube(g, cx - 4.5, 35 + bob, 0.8, cx - 4.8, 39 + bob, 0.2, Cl); tube(g, cx + 4.5, 35 + bob, 0.8, cx + 4.8, 39 + bob, 0.2, Cl); // fangs
  if (P2) E(cx, 20 + bob, 1, 'r');
  return g;
};
}

// ---------- the bigger bosses need bigger bodies to hit ----------
for (const k of BA3_KINDS) { const B = BOSS_BASE[k]; if (B && !B._big) { B.w = Math.round(B.w * BK); B.h = Math.round(B.h * BK); B._big = 1; } }

// ---------- animation: the frame a boss is on rides along with its pose ----------
{ const od = Boss.prototype.draw; Boss.prototype.draw = function (ctx, cx, cy) { BOSS_F = Math.floor((this.t || 0) / 8) % 4; try { return od.call(this, ctx, cx, cy); } finally { BOSS_F = 0; this._warm = (this._warm || 0); if (BA3_KINDS.has(this.kind) && this._warm < 24) { BOSS_F = this._warm % 4; bossPose(this.kind, this.region, Math.floor(this._warm / 4), this.phase); BOSS_F = 0; this._warm++; } } }; } // draws one frame ahead each tick so new poses never stall
{ const _bp = bossPose; bossPose = function (kind, region, pose, phase = 1) {
  if (!BA3_KINDS.has(kind) || !BOSS_ART2[kind]) return _bp(kind, region, pose, phase);
  const f = BOSS_F, key = 'v3' + kind + region + ':' + pose + ':' + phase + ':' + f; let c = bossArtCache.get(key); if (c) return c;
  const eyes = [], E = (x, y, r, t = 'w') => eyes.push([Math.round(x * BK), Math.round(y * BK), r, t]);
  const g = BOSS_ART2[kind]({ pal: REGIONS[region], region, rng: new RNG(kind.length * 13 + pose * 5 + phase * 29 + region), E, pose, phase, P2: phase > 1, f });
  BA3.finish(g); g.outline(OUTLINE); c = { c: g.toCanvas(), eyes, w: g.w, h: g.h }; c.flash = whiteFlash(c.c);
  if (bossArtCache.size > 420) { let n = 0; for (const k of [...bossArtCache.keys()]) { if (k.startsWith('v3')) bossArtCache.delete(k); if (++n > 140) break; } } // keep memory in check
  bossArtCache.set(key, c); return c;
}; }

// ---------- the big fliers hover a little lower, so their wings and hoods stay on screen ----------
{ const DROP = { hag: 28, crow: 16, moth: 16 };
  for (const ai of ['moth', 'lumen']) { const o = BOSS_AI[ai]; if (!o) continue;
    BOSS_AI[ai] = function (b, ...a) { const d = DROP[b.kind] || 0; if (!d) return o.call(this, b, ...a); b.y -= d; try { return o.call(this, b, ...a); } finally { b.y += d; } }; } }
