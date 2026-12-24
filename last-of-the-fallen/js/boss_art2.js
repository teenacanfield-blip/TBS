// ===== More boss bodies: every guardian has its own shape (walkers, crawlers, fliers, a floating singer) =====
// All of them face left like the originals; ground bosses are mirrored when they turn.
'use strict';
const BOSS_ART2 = {};
function limb(g, a, b, w, c, cL, cD) { // a thick tapered-free limb between two points
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  g.poly([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], c);
  if (w >= 3) { if (cL) g.line(a[0] + nx * 0.6, a[1] + ny * 0.6, b[0] + nx * 0.6, b[1] + ny * 0.6, cL); if (cD) g.line(a[0] - nx * 0.7, a[1] - ny * 0.7, b[0] - nx * 0.7, b[1] - ny * 0.7, cD); }
  const r = Math.max(0, (w - 1) / 2); g.ell(a[0], a[1], r, r, c); g.ell(b[0], b[1], r, r, c);
}
function claws(g, x, y, dir, n, len, col) { for (let k = 0; k < n; k++) { const a = dir + (k - (n - 1) / 2) * 0.45; g.line(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, col); } }

// ---- The Kiln Colossus / Glacier Colossus: a walking furnace of stacked brick with a burning heart ----
BOSS_ART2.golem = ({ pal, rng, E, pose, P2 }) => {
  const g = new PG(88, 82), b = pose === 1 ? 1 : 0, raise = pose === 2, slam = pose === 3, curl = pose === 4;
  const st = '#3c3438', stD = '#221c20', stL = '#5e5458', mort = '#141016', glow = pal.accent, glowL = shade(pal.accent, 0.55);
  const brick = (ox, oy) => (x, y) => { const r = Math.floor((y - oy) / 7), m = (y - oy) % 7 === 0 || (x + (r % 2) * 5 - ox) % 10 === 0; return m ? mort : nz(x >> 2, y >> 2, 5) > 0.75 ? stL : nz(x, y, 6) > 0.85 ? stD : st; };
  if (curl) { // folded into a burning block and rolling
    g.poly([[18, 36], [70, 32], [74, 80], [14, 80]], st, brick(14, 32)); g.rect(16, 32, 56, 3, stL);
    for (let k = 0; k < 5; k++) { let x = rng.int(22, 66), y = rng.int(40, 72); for (let s = 0; s < 8; s++) { g.set(x, y, glow); x += rng.int(-1, 1); y += 1; } }
    g.rect(22, 50, 14, 3, '#000'); E(25, 51, 1, 'r'); E(32, 51, 1, 'r');
    return g;
  }
  const ty = slam ? 32 : 22 + b;
  // legs and feet
  for (const lx of [26, 50]) { g.rect(lx, 60, 12, 16, stD); g.rect(lx + 1, 60, 3, 16, st); g.rect(lx - 4, 74, 20, 8, st); g.rect(lx - 4, 74, 20, 2, stL); g.rect(lx - 4, 81, 20, 1, stD); }
  // back arm (drawn first, behind)
  const bs = [70, ty + 6], bf = raise ? [74, ty - 24] : slam ? [78, 70] : [78, ty + 32];
  limb(g, bs, bf, 9, stD, st); g.rect(bf[0] - 7, bf[1] - 4, 15, 13, stD); g.rect(bf[0] - 7, bf[1] - 4, 15, 2, st);
  // torso of brick, a chimney on its back
  g.rect(58, ty - 14, 7, 16, stD); g.rect(58, ty - 14, 7, 2, stL); g.set(61, ty - 15, glowL); g.set(60, ty - 16, glow);
  g.poly([[18, ty + 4], [70, ty], [66, ty + 42], [22, ty + 42]], st, brick(18, ty));
  g.ell(17, ty + 8, 12, 10, st, (x, y, dx, dy) => dy < -0.4 ? stL : dy > 0.5 ? stD : st); g.ell(70, ty + 6, 10, 9, st, (x, y, dx, dy) => dy < -0.4 ? stL : stD);
  // the furnace in its chest
  const fx = 32, fy = ty + 13, fw = P2 ? 22 : 18, fh = P2 ? 18 : 14;
  g.rect(fx, fy, fw, fh, '#120606'); g.ell(fx + fw / 2, fy + fh / 2 + 1, fw / 2 - 2, fh / 2 - 2, glow, (x, y, dx, dy) => dx * dx + dy * dy < 0.3 ? glowL : glow);
  if (!P2) for (let x = fx + 2; x < fx + fw; x += 4) g.rect(x, fy, 1, fh, stD); else { teeth(g, fx + 1, fx + fw - 2, fy, 1, BC.BONE2, 3, 3); teeth(g, fx + 2, fx + fw - 2, fy + fh - 1, -1, BC.BONE3, 3, 3); }
  g.rect(fx - 1, fy - 2, fw + 2, 2, stL);
  // glowing cracks: more of them when it is angry
  for (let k = 0; k < (P2 ? 7 : 3); k++) { let x = rng.int(22, 64), y = ty + rng.int(2, 36); for (let s = 0; s < 7; s++) { if (x < fx - 1 || x > fx + fw || y < fy - 2 || y > fy + fh) g.set(x, y, glow); x += rng.int(-1, 1); y += 1; } }
  // a small sunken head between huge shoulders
  g.rect(26, ty - 11, 18, 13, stD); g.rect(26, ty - 11, 18, 2, st); g.rect(28, ty - 6, 14, 3, '#000');
  E(31, ty - 5, 1, 'r'); E(38, ty - 5, 1, 'r'); if (P2) E(34, ty - 9, 1, 'r');
  // front arm and its block fist
  const fs = [16, ty + 8], ff = raise ? [12, ty - 26] : slam ? [10, 70] : [8, ty + 32];
  limb(g, fs, ff, 10, st, stL, stD); g.rect(ff[0] - 9, ff[1] - 5, 18, 15, st); g.rect(ff[0] - 9, ff[1] - 5, 18, 2, stL); g.rect(ff[0] - 9, ff[1] + 9, 18, 1, stD);
  for (let k = 0; k < 3; k++) g.rect(ff[0] - 8 + k * 6, ff[1] + 2, 1, 6, stD);
  drips(g, 24, 64, ty + 42, rng, P2 ? 6 : 3, glow);
  return g;
};

// ---- The Frozen Penitent: a giant kneeling in ice, dragging the chains it wore ----
BOSS_ART2.rime = ({ pal, rng, E, pose, P2 }) => {
  const g = new PG(84, 76), b = pose === 1 ? 1 : 0, raise = pose === 2, slam = pose === 3, curl = pose === 4;
  const robe = '#26303f', robeD = '#141a24', robeL = '#3a4a5e', ice = '#9ad8ff', iceL = '#e6f8ff', iceD = '#4a7aa0', chain = '#4a4e58';
  const spikes = (cx, cy, rx, ry, n) => { for (let k = 0; k < n; k++) { const a = -Math.PI * 0.95 + k / (n - 1) * Math.PI * 0.9 + rng.range(-0.08, 0.08), len = rng.int(8, 16), bx = cx + Math.cos(a) * rx, by = cy + Math.sin(a) * ry, ex = cx + Math.cos(a) * (rx + len), ey = cy + Math.sin(a) * (ry + len), nx = -Math.sin(a) * 3, ny = Math.cos(a) * 3; g.poly([[bx + nx, by + ny], [ex, ey], [bx - nx, by - ny]], ice, (x, y) => ((x + y) % 5 === 0 ? iceL : x % 3 === 0 ? iceD : ice)); } };
  if (curl) { spikes(42, 54, 20, 18, 9); g.ell(42, 56, 22, 19, iceD, (x, y, dx, dy) => dy < -0.55 ? iceL : (dx < -0.3 && dy < -0.1) ? ice : nz(x >> 1, y >> 1, 12) > 0.8 ? ice : nz(x, y, 13) > 0.9 ? iceL : iceD); g.ell(30, 52, 5, 6, BC.BONE); E(28, 51, 1, 'b'); E(32, 51, 1, 'b'); if (P2) { E(46, 48, 1, 'r'); E(52, 60, 1, 'r'); } return g; }
  const sy = raise ? 22 : slam ? 30 : 26 + b; // shoulder height
  // ice spikes growing out of its back
  spikes(52, sy + 14, 16, 12, 6);
  // kneeling robed body
  g.poly([[22, sy + 2], [58, sy - 6], [76, sy + 18], [78, 75], [16, 75]], robe, (x, y) => (x % 9 === 0 && y > sy + 10 ? robeD : nz(x, y, 3) > 0.9 ? robeL : y > 66 && nz(x, y, 8) > 0.6 ? iceD : robe));
  g.rect(16, 72, 62, 3, iceD); for (let x = 18; x < 76; x += 3) g.set(x, 71, iceL); // frozen to the floor
  for (let k = 0; k < 6; k++) { const x = rng.int(24, 72); g.line(x, rng.int(sy + 10, 60), x + rng.int(-2, 2), 74, robeD); }
  // back arm with chain
  const bh = raise ? [44, 2] : slam ? [8, 74] : [34, 72];
  limb(g, [52, sy + 4], [46, sy + 22], 5, robeD); limb(g, [46, sy + 22], bh, 4, robeD); claws(g, bh[0], bh[1], raise ? -Math.PI / 2 : Math.PI * 0.6, 4, 5, iceL);
  // hooded head with a cracked porcelain mask, frozen tears hanging from it
  const hx = 22, hy = sy - 2;
  g.ell(hx + 2, hy, 11, 12, robeD, (x, y, dx, dy) => dx > 0.4 ? robe : robeD); g.ell(hx, hy + 2, 6, 8, BC.BONE, (x, y, dx, dy) => dx > 0.4 ? BC.BONE2 : BC.BONE);
  g.line(hx + 1, hy - 5, hx - 1, hy + 9, BC.BONE3); g.ell(hx - 2, hy, 1, 2, BC.VOID); g.ell(hx + 3, hy, 1, 2, BC.VOID); E(hx - 2, hy, 1, P2 ? 'r' : 'b'); E(hx + 3, hy, 1, P2 ? 'r' : 'b');
  g.rect(hx - 1, hy + 6, 4, 1, BC.VOID);
  for (let k = 0; k < 4; k++) { const ix = hx - 4 + k * 3, len = 3 + (k % 2) * 3; for (let j = 0; j < len; j++) g.set(ix, hy + 10 + j, j === len - 1 ? iceL : ice); }
  // front arm, long fingers of ice, a shackle and chain
  const fh = raise ? [10, 0] : slam ? [2, 72] : [8, 66];
  limb(g, [26, sy + 8], [18, sy + 26], 6, robe, robeL); limb(g, [18, sy + 26], fh, 5, robe, robeL); g.rect(fh[0] - 3, fh[1] - (raise ? -2 : 6), 7, 3, chain);
  claws(g, fh[0], fh[1], raise ? -Math.PI / 2 : Math.PI * 0.55, 4, 7, iceL);
  for (let k = 0; k < 8; k++) { const cx = fh[0] + 4 + k * 3, cy = Math.min(74, fh[1] + k * 2 + (raise ? 8 : 0)); g.rect(cx, cy, 2, 2, k % 2 ? chain : '#6a6e78'); }
  if (P2) for (let k = 0; k < 5; k++) { const x = rng.int(30, 70), y = rng.int(sy + 8, 64); g.set(x, y, BC.RED2); g.set(x + 1, y + 1, BC.RED2); }
  return g;
};

// ---- The Cinder Widow / Shiver Matriarch: a wide spider with a woman's pale mask for a face ----
BOSS_ART2.spider = ({ pal, rng, E, pose, P2 }) => {
  const g = new PG(110, 62), cr = pose === 2, air = pose === 3, open = pose === 4, w = pose === 1 ? 1 : 0;
  const by = cr ? 44 : air ? 26 : 38, body = '#1c1418', bodyL = '#3a2a32', bodyD = '#0e0a0c', hair = pal.accent;
  const leg = (hip, foot, far) => { const knee = [(hip[0] + foot[0]) / 2 + (foot[0] < hip[0] ? -4 : 4), Math.min(hip[1], foot[1]) - (cr ? 24 : air ? 6 : 18)]; limb(g, hip, knee, far ? 3 : 4, far ? bodyD : body, far ? null : bodyL); limb(g, knee, foot, far ? 2 : 3, far ? bodyD : body, far ? null : bodyL); g.set(knee[0], knee[1] - 1, far ? bodyL : BC.BONE3); };
  const gy = 61, feetFar = air ? [[12, 50], [30, 54], [70, 54], [92, 50]] : [[8 + w, gy], [26, gy], [74, gy], [98 - w, gy]], feetNear = air ? [[2, 56], [22, 58], [80, 58], [104, 56]] : [[0, gy], [18 - w, gy], [84 + w, gy], [108, gy]];
  feetFar.forEach((f, i) => leg([38 + i * 4, by - 2], f, true));
  // swollen abdomen with the mark, and hair that smoulders (or frosts)
  g.ell(74, by - 6, 24, 17, body, (x, y, dx, dy) => (dy < -0.55 && dx < 0.2) ? bodyL : dy > 0.6 ? bodyD : nz(x, y, 4) > 0.86 ? bodyL : body);
  g.poly([[72, by - 16], [78, by - 16], [75, by - 8]], BC.RED2); g.poly([[75, by - 8], [71, by + 1], [79, by + 1]], BC.RED2); g.set(75, by - 9, BC.RED);
  for (let k = 0; k < 14; k++) { const a = -Math.PI + rng.range(0.1, 2.9), x0 = 74 + Math.cos(a) * 22, y0 = by - 6 + Math.sin(a) * 15; g.line(x0, y0, x0 + Math.cos(a) * 4, y0 + Math.sin(a) * 4 - 1, k % 3 ? bodyL : hair); if (k % 3 === 0) g.set(x0 + Math.cos(a) * 5, y0 + Math.sin(a) * 5 - 1, shade(hair, 0.4)); }
  if (P2) for (const [x, y] of [[64, by - 10], [84, by - 12], [90, by - 2], [60, by]]) { g.ell(x, y, 2, 1, BC.VOID); E(x, y, 1, 'r'); }
  // cephalothorax
  g.ell(42, by, 15, 10, body, (x, y, dx, dy) => dy < -0.5 ? bodyL : dy > 0.6 ? bodyD : body);
  feetNear.forEach((f, i) => leg([34 + i * 5, by + 2], f, false));
  // the mask: a pale woman's face, too smooth, with a cluster of eyes above it
  const mx = 27, my = by + 1;
  g.ell(mx, my, 8, 9, BC.BONE, (x, y, dx, dy) => dx > 0.5 ? BC.BONE2 : dy > 0.6 ? BC.BONE2 : BC.BONE);
  g.ell(mx - 3, my - 2, 1, 2, BC.VOID); g.ell(mx + 2, my - 2, 1, 2, BC.VOID); E(mx - 3, my - 2, 1); E(mx + 2, my - 2, 1);
  for (const [ox, oy] of [[-5, -8], [-1, -10], [3, -9], [6, -6]]) { g.set(mx + ox, my + oy, BC.VOID); E(mx + ox, my + oy, 1, 'r'); }
  if (open) { g.ell(mx, my + 6, 5, 6, BC.VOID); teeth(g, mx - 4, mx + 4, my + 2, 1, BC.BONE, 2, 2); g.line(mx - 6, my + 5, mx - 9, my + 14, BC.BONE2); g.line(mx + 5, my + 5, mx + 7, my + 14, BC.BONE2); E(mx, my + 7, 1, 'r'); }
  else { g.line(mx - 3, my + 5, mx + 2, my + 5, BC.BONE3); g.line(mx - 4, my + 7, mx - 6, my + 11, BC.BONE2); g.line(mx + 3, my + 7, mx + 5, my + 11, BC.BONE2); }
  g.line(mx - 1, my - 8, mx + 1, my + 4, BC.BONE3); // a crack
  return g;
};

// ---- The Antlered Hollow / The First Fallen: a gaunt thing with a deer's skull and a crown of antlers ----
BOSS_ART2.stag = ({ pal, rng, E, pose, P2 }) => {
  const g = new PG(70, 92), wind = pose === 1, lunge = pose === 2, air = pose === 3, lean = lunge ? 6 : wind ? -2 : 0;
  const fur = '#1e191c', furL = '#383036', furD = '#0e0b0d', hoof = '#2a2420', tip = pal.top;
  // digitigrade legs: knees bend backwards like a deer's
  const legs = air ? [[[34, 56], [44, 66], [36, 72], [40, 80]], [[40, 56], [50, 64], [44, 72], [48, 78]]] : [[[34, 56], [42, 70], [34, 80], [32, 91]], [[40, 56], [50, 69], [44, 80], [44, 91]]];
  legs.forEach((L, i) => { for (let k = 0; k < 3; k++) limb(g, L[k], L[k + 1], k === 0 ? 6 : 3, i ? furD : fur, i ? null : furL); g.rect(L[3][0] - 2, L[3][1] - 1, 5, 2, hoof); });
  // gaunt torso, ribs showing
  const sx = 24 - lean, sy = 28 + (air ? -2 : 0);
  g.poly([[sx, sy], [sx + 22, sy - 2], [44, 58], [30, 58]], fur, (x, y) => nz(x, y, 2) > 0.86 ? furL : (y > 50 && x % 4 === 0 ? furD : fur));
  for (let k = 0; k < 5; k++) { const y = sy + 6 + k * 4; g.line(sx + 3 + k, y, sx + 16 + k * 0.6, y + 1, BC.BONE3); }
  if (P2) { g.ell(sx + 12, sy + 14, 4, 8, BC.RED2); g.line(sx + 12, sy + 8, sx + 12, sy + 21, BC.RED); E(sx + 12, sy + 13, 1, 'r'); E(sx + 11, sy + 19, 1, 'r'); }
  for (let k = 0; k < 8; k++) g.set(sx + rng.int(2, 20), sy + rng.int(0, 26), tip); // moss or frost caught in the fur
  // back arm
  const bsh = [sx + 18, sy + 4], bel = wind ? [sx + 30, sy - 6] : lunge ? [sx + 10, sy + 14] : [sx + 22, sy + 18], bha = wind ? [sx + 36, sy - 18] : lunge ? [sx - 6, sy + 14] : [sx + 18, sy + 32];
  limb(g, bsh, bel, 3, furD); limb(g, bel, bha, 2, furD); claws(g, bha[0], bha[1], wind ? -Math.PI / 2 : lunge ? Math.PI : Math.PI / 2, 3, 6, BC.BONE3);
  // neck and deer skull
  const hx = sx - 6, hy = sy - 8;
  limb(g, [sx + 4, sy + 2], [hx + 8, hy + 4], 5, fur, furL);
  g.poly([[hx - 10, hy + 9], [hx - 2, hy + 1], [hx + 8, hy - 2], [hx + 12, hy + 4], [hx + 6, hy + 10], [hx - 6, hy + 12]], BC.BONE, (x, y) => y > hy + 8 ? BC.BONE2 : BC.BONE);
  g.line(hx - 9, hy + 10, hx + 4, hy + 10, BC.BONE3); g.set(hx - 9, hy + 9, BC.VOID); g.set(hx - 8, hy + 9, BC.VOID);
  g.ell(hx + 4, hy + 3, 2, 2, BC.VOID); E(hx + 4, hy + 3, 1, 'r'); if (P2) { g.ell(hx, hy + 5, 1, 1, BC.VOID); E(hx, hy + 5, 1, 'r'); }
  for (let x = hx - 6; x < hx + 4; x += 2) g.set(x, hy + 11, BC.BONE2);
  // antlers: two great branching racks
  const branch = (x, y, a, len, depth) => { const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len; g.line(x, y, ex, ey, depth > 1 ? BC.BONE2 : BC.BONE3); if (depth > 1 && len > 5) g.line(x + 1, y, ex + 1, ey, BC.BONE3); if (depth <= 0) return; branch(ex, ey, a - 0.5, len * 0.7, depth - 1); branch(ex, ey, a + 0.45, len * 0.62, depth - 1); };
  branch(hx + 6, hy - 1, -Math.PI * 0.62, 12, 3); branch(hx + 9, hy, -Math.PI * 0.32, 12, 3);
  g.set(hx + 20, hy - 16, BC.BONE); g.rect(hx + 19, hy - 14, 3, 3, BC.BONE2); g.set(hx + 20, hy - 13, BC.VOID); // a small skull hanging from a tine
  // front arm with long claws
  const fsh = [sx + 4, sy + 4], fel = wind ? [sx + 16, sy - 8] : lunge ? [sx - 8, sy + 6] : [sx - 4, sy + 18], fha = wind ? [sx + 24, sy - 22] : lunge ? [sx - 22, sy + 6] : [sx - 8, sy + 32];
  limb(g, fsh, fel, 4, fur, furL); limb(g, fel, fha, 3, fur, furL); claws(g, fha[0], fha[1], wind ? -Math.PI / 2 : lunge ? Math.PI : Math.PI / 2, 4, 8, BC.BONE);
  return g;
};

// ---- Ashwing / The Frostbitten Carrion: a vast carrion bird, bones showing through ragged wings ----
BOSS_ART2.crow = ({ pal, rng, E, pose, P2 }) => {
  const g = new PG(120, 76), wf = pose % 4, wy = [-14, -4, 8, -4][wf];
  const fe = '#1c1820', feL = '#322a36', feD = '#0c0a10', tipC = pal.accent;
  const wing = (s) => { // s = -1 left, 1 right
    const X = x => 60 + s * (60 - x);
    const sh = [X(50), 30], el = [X(32), 20 + wy * 0.5], wr = [X(14), 12 + wy], tp = [X(2), 22 + wy];
    const bone = [sh, el, wr, tp];
    for (let k = 0; k < 3; k++) { const a = bone[k], b = bone[k + 1]; for (let t = 0; t <= 1; t += 0.12) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, len = 12 + Math.round(10 * (k + t) / 3) + rng.int(-3, 3); if (nz(Math.round(x), k, 31 + s) > 0.82) continue; // burnt gaps
      for (let j = 0; j < len; j++) { const yy = y + j, xx = x + s * j * 0.25; g.set(xx, yy, j > len - 3 ? (P2 || k === 2 ? tipC : feD) : (j % 5 === 0 ? feL : fe)); g.set(xx + s, yy, fe); } } }
    for (let k = 0; k < 3; k++) { g.line(bone[k][0], bone[k][1], bone[k + 1][0], bone[k + 1][1], BC.BONE2); g.line(bone[k][0], bone[k][1] - 1, bone[k + 1][0], bone[k + 1][1] - 1, BC.BONE3); }
    claws(g, wr[0], wr[1], -Math.PI / 2 - s * 0.6, 3, 4, BC.BONE);
  };
  wing(-1); wing(1);
  // narrow body and dangling talons
  g.poly([[52, 24], [68, 24], [64, 52], [56, 52]], fe, (x, y) => (y % 4 === 0 ? feD : x % 3 === 0 ? feL : fe));
  if (P2) { for (let k = 0; k < 4; k++) g.line(54, 30 + k * 5, 66, 30 + k * 5, BC.BONE3); g.ell(60, 38, 2, 6, BC.RED2); E(60, 36, 1, 'r'); E(60, 42, 1, 'r'); }
  for (const s of [-1, 1]) { g.line(60 + s * 3, 52, 60 + s * 5, 64, BC.BONE3); claws(g, 60 + s * 5, 64, Math.PI / 2, 3, 5, BC.BONE); }
  // a burnt veil hanging from its skull
  g.poly([[48, 10], [72, 10], [76, 34], [44, 34]], '#5a5058', (x, y) => (nz(x, y, 17) > 0.72 ? null : y > 28 ? (nz(x, y, 3) > 0.5 ? tipC : '#3a3238') : (x + y) % 6 === 0 ? '#7a7078' : '#5a5058'));
  // bird skull with a long beak pointing down
  g.ell(60, 13, 7, 6, BC.BONE, (x, y, dx, dy) => dy > 0.4 ? BC.BONE2 : BC.BONE); g.poly([[56, 16], [64, 16], [60, 32]], BC.BONE2); g.line(60, 17, 60, 30, BC.BONE3);
  g.ell(57, 12, 2, 2, BC.VOID); g.ell(63, 12, 2, 2, BC.VOID); E(57, 12, 1, 'r'); E(63, 12, 1, 'r');
  return g;
};

// ---- The Choirmother / The Veiled Cantor: a tall floating singer; the faces in her robe sing with her ----
BOSS_ART2.hag = ({ pal, rng, E, pose, P2 }) => {
  const g = new PG(74, 108), p = pose % 4, sw = [0, 1, 2, 1][p];
  const robe = '#1a1620', robeL = '#2e2836', robeD = '#0c0a10', hair = '#100c14', skin = '#c8beb0';
  // tattered robe flaring down into tendrils
  g.poly([[28, 30], [46, 30], [62, 92], [12, 92]], robe, (x, y) => (x % 6 === 0 ? robeD : nz(x, y, 5) > 0.88 ? robeL : robe));
  for (let k = 0; k < 9; k++) { let x = 14 + k * 6, y = 90; for (let s = 0; s < 10 + (k * 7 % 5); s++) { g.set(x, y, s % 3 ? robe : robeD); g.set(x + 1, y, robeD); x += Math.round(Math.sin((s + k + p) / 2.5) * 0.8); y++; } }
  // the faces of the voices she took, singing in the folds of her robe
  for (const [fx, fy] of [[26, 54], [46, 66], [30, 80]]) { g.ell(fx, fy, 3, 4, skin, (x, y, dx, dy) => dx > 0.4 ? '#8e8474' : skin); g.set(fx - 1, fy - 1, BC.VOID); g.set(fx + 1, fy - 1, BC.VOID); g.ell(fx, fy + 2, 1, 1 + (p % 2), BC.VOID); }
  // impossibly long arms reaching down at her sides
  const arm = (s) => { const sh = [37 + s * 9, 32], el = [37 + s * (18 + sw), 56], ha = [37 + s * (24 + sw), 84 - sw * 2]; limb(g, sh, el, 3, robeD); limb(g, el, ha, 2, skin); for (let f = -1; f <= 2; f++) g.line(ha[0], ha[1], ha[0] + s * f * 2, ha[1] + 9 + (f === 2 ? -2 : 0), '#a89e8c'); };
  arm(-1); arm(1);
  // shoulders, and hair hanging over a face that is all mouth
  g.ell(37, 31, 10, 4, robeL);
  g.ell(37, 16, 7, 9, skin, (x, y, dx, dy) => dx > 0.4 ? '#8e8474' : skin);
  g.ell(37, 26 - (P2 ? 0 : 1), 2, P2 ? 6 : 4 + (p % 2), BC.VOID); if (P2) { teeth(g, 35, 39, 21, 1, BC.BONE, 2, 2); E(37, 26, 1, 'r'); }
  if (P2) { g.ell(34, 14, 1, 2, BC.VOID); g.ell(40, 14, 1, 2, BC.VOID); E(34, 14, 1, 'r'); E(40, 14, 1, 'r'); } else { g.set(34, 15, BC.VOID); E(34, 15, 1); }
  for (let k = 0; k < 16; k++) { const x0 = 30 + k, mid = k > 3 && k < 12; let x = x0, y = 7; const len = mid ? (P2 ? 3 : 6 + (k * 3 % 4)) : 22 + (k * 5 % 9); for (let s = 0; s < len; s++) { g.set(x, y, s % 6 === 0 ? '#2a2230' : hair); x += (k < 8 ? -1 : 1) * (s % 7 === 0 ? 1 : 0); y++; } }
  g.ell(37, 8, 8, 4, hair);
  return g;
};

// ---- The Hollow Harvest: a scarecrow that pulled itself off its post, sickle in hand ----
BOSS_ART2.scarecrow = ({ pal, rng, E, pose, P2 }) => {
  const g = new PG(64, 92), wind = pose === 1, lunge = pose === 2, air = pose === 3, lean = lunge ? 5 : 0;
  const coat = '#2a2218', coatL = '#4a3a28', coatD = '#140f0a', sack = '#8a7650', sackD = '#5a4a32', straw = '#c8a850', wood = '#3a2a1a', rust = '#6a3a20';
  // stick legs wrapped in rags
  const legs = air ? [[[30, 60], [24, 70], [30, 78]], [[36, 60], [42, 70], [36, 78]]] : [[[30, 60], [28, 76], [26, 91]], [[36, 60], [38, 76], [40, 91]]];
  legs.forEach(L => { limb(g, L[0], L[1], 3, wood); limb(g, L[1], L[2], 2, wood); for (let y = L[0][1] + 3; y < L[2][1] - 2; y += 5) g.rect(Math.round(lerp(L[0][0], L[2][0], (y - L[0][1]) / (L[2][1] - L[0][1]))) - 2, y, 5, 2, coatL); });
  // long tattered coat, straw bursting from the seams
  const cx = 22 - lean;
  g.poly([[cx + 4, 28], [cx + 22, 28], [46, 66], [18, 68]], coat, (x, y) => (y > 62 && nz(x, y, 4) > 0.55 ? null : x % 7 === 0 ? coatD : nz(x, y, 2) > 0.9 ? coatL : coat));
  for (let k = 0; k < 9; k++) { const x = rng.int(18, 46), y = rng.int(62, 70); g.line(x, y, x + rng.int(-2, 2), y + rng.int(2, 5), straw); }
  for (let k = 0; k < 5; k++) { const x = cx + 6 + k * 3; g.line(x, 28, x + rng.int(-1, 1), 24, straw); }
  if (P2) for (let k = 0; k < 6; k++) { const x = rng.int(20, 44), y = rng.int(30, 64); g.set(x, y, '#ff7020'); g.set(x, y - 1, '#ffc040'); } // the straw catches fire
  // back arm
  const bh = wind ? [cx + 30, 18] : lunge ? [cx + 4, 46] : [cx + 26, 52]; limb(g, [cx + 20, 32], bh, 3, coatD); g.line(bh[0], bh[1], bh[0] + 2, bh[1] + 4, straw);
  // burlap sack head with stitched grin and a crooked hat
  const hx = cx + 10, hy = 18 + (air ? -2 : 0);
  g.ell(hx, hy, 9, 9, sack, (x, y, dx, dy) => dx > 0.45 ? sackD : (x + y) % 4 === 0 ? sackD : sack);
  g.line(hx - 2, hy + 8, hx + 3, hy + 9, '#3a2a18'); g.rect(hx - 3, hy + 7, 8, 2, '#3a2a18');
  if (P2) { g.ell(hx, hy + 4, 5, 3, BC.VOID); g.rect(hx - 4, hy + 4, 9, 1, BC.RED2); E(hx, hy + 4, 1, 'r'); }
  else { g.line(hx - 5, hy + 4, hx + 5, hy + 4, BC.VOID); for (let x = hx - 4; x <= hx + 4; x += 2) { g.set(x, hy + 3, '#d8c8a0'); g.set(x, hy + 5, '#d8c8a0'); } }
  g.ell(hx - 3, hy - 2, 2, 2, BC.VOID); g.ell(hx + 3, hy - 2, 2, 2, BC.VOID); E(hx - 3, hy - 2, 1, 'l'); E(hx + 3, hy - 2, 1, 'l');
  g.rect(hx - 13, hy - 9, 26, 2, coatD); g.poly([[hx - 7, hy - 9], [hx + 5, hy - 9], [hx + 2, hy - 20], [hx - 2, hy - 17]], coatD, (x, y) => (y % 3 === 0 ? coat : coatD));
  // a crow perched on the hat brim
  g.ell(hx + 9, hy - 12, 3, 2, '#0c0a10'); g.set(hx + 6, hy - 13, '#0c0a10'); g.set(hx + 5, hy - 13, BC.BONE3); g.set(hx + 7, hy - 14, BC.RED);
  // the sickle arm
  const sh = [cx + 6, 32], ha = wind ? [cx + 18, 8] : lunge ? [cx - 18, 34] : [cx - 6, 50];
  limb(g, sh, ha, 3, coat, coatL); g.line(ha[0], ha[1], ha[0] + 1, ha[1] + 3, straw);
  const ang = wind ? -Math.PI * 0.7 : lunge ? Math.PI : Math.PI * 0.62, hx2 = ha[0] + Math.cos(ang) * 10, hy2 = ha[1] + Math.sin(ang) * 10;
  g.line(ha[0], ha[1], hx2, hy2, wood); for (let t = 0; t < 16; t++) { const a = ang - Math.PI / 2 + t / 16 * Math.PI * 0.9, r = 8; g.set(hx2 + Math.cos(a) * r - Math.cos(ang - Math.PI / 2) * r, hy2 + Math.sin(a) * r - Math.sin(ang - Math.PI / 2) * r, t > 12 ? '#c8c0b0' : t % 4 === 0 ? rust : '#8a8478'); }
  return g;
};

// ---- The Gloam: no longer a ball of eyes, but a crowned giant made of every fallen soul ----
BOSS_ART2.gloam = ({ pal, rng, E, pose, phase }) => {
  const g = new PG(150, 140), p = pose % 4, sw = [0, 1, 2, 1][p], cx = 75;
  const dark = '#0e0a1a', darkL = '#241c40', darkD = '#06040c', hand = '#c8bfae';
  // a body that frays into reaching tendrils below the waist
  for (let k = 0; k < 12; k++) { const x0 = 46 + k * 5, len = 28 + (k * 7) % 12; for (let s = 0; s < len; s++) { const x = x0 + Math.round(Math.sin(s / 7 + k * 1.7 + p * 0.6) * (2 + s / 10)), y = 96 + s, w = s < len * 0.6 ? 3 : s < len * 0.85 ? 2 : 1; g.rect(x - 1, y, w, 1, s % 7 === 0 ? darkL : dark); } }
  g.poly([[44, 46], [106, 46], [96, 100], [54, 100]], dark, (x, y) => (Math.round(x * 3 + y * 5 + p) % 19 === 0 ? darkL : y > 92 ? darkD : dark));
  // pale hands pushing out of its body: the fallen, trying to leave
  for (let k = 0; k < 7; k++) { const hx = rng.int(50, 98), hy = rng.int(54, 94), s = rng.chance(0.5) ? 1 : -1; g.line(hx, hy, hx + s * 3, hy - 3, '#8e8474'); for (let f = -1; f <= 1; f++) g.line(hx + s * 3, hy - 3, hx + s * 3 + f, hy - 6, hand); }
  // great shoulders and arms that hang to the floor
  g.ell(46, 48, 14, 9, dark, (x, y, dx, dy) => dy < -0.4 ? darkL : dark); g.ell(104, 48, 14, 9, dark, (x, y, dx, dy) => dy < -0.4 ? darkL : dark);
  for (const s of [-1, 1]) { const sh = [cx + s * 32, 50], el = [cx + s * (50 + sw), 82], ha = [cx + s * (58 + sw), 116 - sw]; limb(g, sh, el, 8, dark, darkL); limb(g, el, ha, 6, dark, darkL); g.ell(ha[0], ha[1], 6, 5, dark); for (let f = -2; f <= 2; f++) g.line(ha[0], ha[1] + 3, ha[0] + f * 3, ha[1] + 14 - Math.abs(f), f === 0 ? darkL : dark); }
  // the head: no face, only eyes, under a broken crown of thorns and antler
  g.ell(cx, 30, 14, 15, dark, (x, y, dx, dy) => dx < -0.5 ? darkL : dark);
  for (let k = 0; k < 7; k++) { const x = cx - 12 + k * 4, h = 6 + (k % 3) * 4; g.line(x, 18, x + (k - 3), 18 - h, k % 2 ? BC.BONE2 : BC.BONE3); g.set(x + (k - 3), 17 - h, BC.BONE); }
  g.line(cx - 12, 18, cx + 12, 18, BC.BONE3);
  for (const [ox, oy, r] of [[-5, 28, 1], [5, 28, 1], [0, 34, 1], [-8, 35, 1], [8, 35, 1]]) { g.ell(cx + ox, oy, r + 1, r, BC.VOID); E(cx + ox, oy, r, ox ? 'r' : 'w'); }
  // its chest splits into a mouth around the stolen lantern-eye
  g.ell(cx, 70, 8, 20, BC.VOID); for (let y = 54; y < 88; y += 3) { g.set(cx - 8, y, BC.BONE); g.set(cx - 7, y + 1, BC.BONE2); g.set(cx + 8, y + 1, BC.BONE); g.set(cx + 7, y + 2, BC.BONE2); }
  E(cx, 70, 3, 'l');
  const n = 6 + phase * 5; for (let i = 0; i < n; i++) { const ex = rng.int(48, 102), ey = rng.int(50, 96); if (Math.abs(ex - cx) < 12) continue; const er = rng.chance(0.2) ? 2 : 1; g.ell(ex, ey, er + 1, er, BC.VOID); E(ex, ey, er, rng.chance(0.35) ? 'r' : 'w'); }
  return g;
};

// route the new kinds through the same cache and eye system as the originals
{ const _bp = bossPose; bossPose = function (kind, region, pose, phase = 1) {
  const fn = BOSS_ART2[kind]; if (!fn) return _bp(kind, region, pose, phase);
  const key = 'v2' + kind + region + ':' + pose + ':' + phase; let c = bossArtCache.get(key); if (c) return c;
  const eyes = [], E = (x, y, r, t = 'w') => eyes.push([x, y, r, t]);
  const g = fn({ pal: REGIONS[region], rng: new RNG(kind.length * 13 + pose * 5 + phase * 29 + region), E, pose, phase, P2: phase > 1 });
  g.outline(OUTLINE); c = { c: g.toCanvas(), eyes, w: g.w, h: g.h }; c.flash = whiteFlash(c.c); bossArtCache.set(key, c); return c;
}; }
