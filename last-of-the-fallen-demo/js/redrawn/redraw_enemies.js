// Redrawn Husk and Shade for Last of the Fallen, in enemy_art4.js's own style: one game pixel per sprite pixel,
// three tones per material lit from the top-left, pale cream eyes. f = the state frame the game picks, a = the 4-step idle loop.
// Same canvas sizes and frame counts as the game's (husk 36x37 x5, shade 26x36 x4), so hitboxes and timing are untouched.
{
const EYE = '#fff2c0', VOID = '#120f18', BONE = '#e8dcc0', BONE_D = '#a89878';
const R3 = c => [shade(c, -0.36), c, shade(c, 0.24)];
const lit = R => (x, y, dx, dy) => (dx * 0.7 + dy) < -0.5 ? R[2] : (dy > 0.45 || dx * 0.5 + dy > 0.62) ? R[0] : R[1];
const thick = (g, x0, y0, x1, y1, c, c2) => { g.line(x0, y0, x1, y1, c); g.line(x0 + 1, y0, x1 + 1, y1, c2 || c); };

// ---------- husk: a drowned soldier dried to leather, hunched under a dented pot helm, shambling with a rusted spear ----------
EN3.husk = { n: 5, native: 1, draw({ pal, f, a }) {
  const g = new PG(36, 37), fy = 35, lunge = f === 4;
  const SK = R3('#8a8276'), TB = R3(mix(pal.rock[2], '#7a3a30', 0.7)), HM = R3('#6a6670'), RUST = '#9a5a34', WOOD = R3('#6a4a30'), STEEL = ['#5a5a62', '#9a9aa4', '#d8dae0'];
  const bob = lunge ? 1 : [0, -1, 0, -1][f], br = a === 1 || a === 2 ? 1 : 0, tw = a === 3 ? 1 : 0;
  const hx = 14, hy = 22 + bob, lean = lunge ? 4 : 2; // hips; everything above them hunches forward
  const leg = (fx, lift, R) => { const kx = Math.round((hx + fx) / 2) + 2, ky = Math.round((hy + fy) / 2) - 1; thick(g, hx, hy, kx, ky, R[1], R[0]); thick(g, kx, ky, fx, fy - lift, R[1], R[0]); g.rect(fx - 1, fy - lift, 4, 1, R[0]); g.set(kx, ky, R[2]); g.set(fx, fy - lift - 3, TB[0]); g.set(fx + 1, fy - lift - 3, TB[0]); };
  const steps = lunge ? [[-6, 0], [6, 0]] : [[[-3, 0], [-1, 1], [3, 0], [1, 1]][f], [[3, 0], [1, 1], [-3, 0], [-1, 1]][f]];
  // far arm, hanging slack behind
  thick(g, hx + lean - 3, hy - 10, hx - 4, hy - 1 + br, SK[0]); g.set(hx - 4, hy, SK[0]); g.set(hx - 5, hy + 1, SK[0]);
  leg(hx + steps[0][0], steps[0][1], R3('#5e5850'));
  // the hunched body: a torn tabard over a crooked back, ribs showing through a rent in the cloth
  g.ell(hx + lean - 3, hy - 11 + br, 4, 3, SK[0], lit(R3('#6e665c')));
  g.poly([[hx + lean - 5, hy - 11 + br], [hx + lean + 3, hy - 11 + br], [hx + 5, hy + 4], [hx - 5, hy + 4]], TB[1], (x, y) => x < hx - 2 + lean * (1 - (y - hy + 12) / 16) ? TB[2] : x > hx + 3 + lean * 0.5 ? TB[0] : TB[1]);
  for (let x = hx - 5; x <= hx + 5; x++) { if ((x + f + a) % 3 === 0) g.set(x, hy + 4, null); if ((x + a) % 4 === 1) g.set(x, hy + 5, TB[0]); }
  g.ell(hx + lean + 1, hy - 7 + br, 1.5, 2, VOID); for (let k = 0; k < 2; k++) g.line(hx + lean, hy - 8 + br + k * 2, hx + lean + 2, hy - 8 + br + k * 2, k ? BONE_D : BONE); g.line(hx - 3, hy - 9 + br, hx - 1, hy + 2, TB[0]);
  g.line(hx - 4, hy - 2, hx + 4, hy - 2, '#3a2a24'); g.set(hx + 2, hy - 2, '#b89850'); // a belt with a dull buckle
  for (const [x, y] of [[hx + lean - 6, hy - 13], [hx + lean - 4, hy - 14], [hx + lean - 1, hy - 14]]) g.set(x, y + br, pal.top); g.set(hx + lean - 5, hy - 14 + br, pal.top2); // crust of weed on the shoulders
  leg(hx + steps[1][0], steps[1][1], SK);
  // the head: a dented pot helm pulled low, one pale eye in the slit, a bare jaw beneath
  const px = hx + lean + 4 + tw, py = hy - 15 + br + (lunge ? 1 : 0); g.rect(px - 2, py + 2, 2, 3, SK[0]);
  g.ell(px, py, 4, 4, HM[1], lit(HM)); g.rect(px - 4, py + 2, 9, 1, HM[0]); g.set(px + 4, py + 2, HM[2]);
  g.rect(px - 1, py, 5, 1, VOID); g.set(px + 2, py, EYE); g.set(px + 2, py - 1, shade(EYE, -0.35));
  g.set(px - 2, py - 3, HM[0]); g.set(px - 1, py - 2, HM[0]); g.set(px - 3, py + 1, RUST); g.set(px + 1, py + 2, RUST);
  g.rect(px, py + 3, 3, 2, SK[1]); g.set(px + 1, py + 4, BONE); g.set(px + 2, py + 4, BONE); g.set(px, py + 4, SK[0]);
  // the near arm and the spear
  if (lunge) { const sy = hy - 9; thick(g, px - 1, py + 5, hx + 12, sy, SK[1], SK[0]);
    g.line(hx - 4, sy + 1, 33, sy, WOOD[1]); g.line(hx - 4, sy + 2, 32, sy + 1, WOOD[0]); g.poly([[32, sy - 2], [35, sy], [32, sy + 2]], STEEL[1]); g.set(33, sy - 1, STEEL[2]); g.set(32, sy + 2, RUST);
    g.rect(hx + 11, sy - 1, 2, 2, SK[2]); }
  else { const sx = hx + 9 + (f & 1), hand = hy - 6 + br;
    g.line(sx + 2, 2 + bob, sx - 2, fy, WOOD[1]); g.line(sx + 3, 3 + bob, sx - 1, fy - 1, WOOD[0]);
    g.poly([[sx + 1, 3 + bob], [sx + 3, -1 + bob + 1], [sx + 4, 3 + bob]], STEEL[1]); g.set(sx + 2, 1 + bob, STEEL[2]); g.set(sx + 3, 3 + bob, RUST); g.rect(sx + 1, 4 + bob, 3, 1, STEEL[0]);
    thick(g, px - 1, py + 5, sx, hand, SK[1], SK[0]); g.rect(sx - 1 + Math.round((hand - 2 - bob) * -0.1), hand, 2, 2, SK[2]); }
  return g;
} };

// ---------- shade: a cracked porcelain mask floating in a mane of smoke, two long thin arms reaching, its hem unravelling ----------
EN3.shade = { n: 4, native: 1, draw({ pal, f, a }) {
  const g = new PG(26, 36), SM = R3('#2c2244'), SD = R3('#1a1430'), MASK = ['#a89cb0', '#ddd4dc', '#f4eef0'], halo = '#8a6ad8', w = [0, 1, 0, -1][f], fl = [0, 1, 0, -1][a];
  // the hem: ribbons of smoke trailing down, each swaying on its own
  for (const [x, l, ph] of [[5, 31, 0], [8, 34, 1], [11, 33, 2], [14, 35, 3], [17, 31, 1]]) for (let y = 22; y <= l; y++) { const k = (y - 22) / (l - 22), xx = x + Math.round([0, 1, 0, -1][(f + ph) & 3] * k * 2); g.set(xx, y, y >= l - 1 ? SD[0] : SD[1]); if (k < 0.6) g.set(xx + 1, y, SD[2]); }
  // the far arm, thin as a branch, with long pale fingers
  g.line(8, 13, 3, 19 - w, SD[1]); for (const [dx, dy] of [[-2, 1], [-1, 2], [0, 2]]) g.line(3, 19 - w, 3 + dx, 19 - w + dy, MASK[0]);
  // the body: a mane of smoke, darker inside
  g.poly([[7, 9], [17, 9], [20 + w, 23], [3 - w, 23]], SM[1], (x, y) => x < 7 + (y - 9) * -0.15 ? SM[2] : x > 16 + (y - 9) * 0.2 ? SM[0] : SM[1]);
  g.ell(11, 9, 7, 7, SD[1], lit(SD)); for (const [x0, y0, x1, y1] of [[5, 5, 1, 2 + fl], [4, 10, 0, 9 - fl], [6, 3, 3, -0 + 1]]) g.line(x0, y0, x1, y1, SD[1]);
  for (const x of [9, 12, 15]) for (let y = 13; y <= 22; y++) if ((y + x + f) % 3) g.set(x + Math.round((y - 13) * (x - 12) / 12), y, SM[0]);
  // the mask: cracked porcelain, two hollow eyes with a cold light deep inside, a thin pressed mouth
  g.ell(13, 8, 3.5, 5.5, MASK[1], (x, y, dx, dy) => (dx * 0.7 + dy) < -0.55 ? MASK[2] : (dx > 0.55 || dy > 0.6) ? MASK[0] : MASK[1]);
  for (const [x, y] of [[11, 6], [11, 7], [12, 7], [12, 8], [15, 6], [15, 7], [14, 7], [14, 8]]) g.set(x, y, VOID); g.set(12, 8, a & 1 ? '#d8c8ff' : halo); g.set(14, 8, a & 1 ? '#d8c8ff' : halo);
  g.line(12, 11, 14, 11, VOID); g.set(13, 12, VOID); g.set(13, 13, MASK[0]); g.line(13, 3, 12, 6, MASK[0]); g.set(11, 4, MASK[0]); g.set(14, 12, MASK[0]);
  // the near arm, reaching out with long pale fingers
  const hy = 16 + w; g.line(16, 12, 21, hy, SM[2]); g.line(16, 13, 21, hy + 1, SM[1]);
  for (const [dx, dy] of [[2, -2], [3, 0], [3, 1], [2, 2]]) g.line(21, hy, 21 + dx, hy + dy, MASK[1]); g.set(24, hy, MASK[2]);
  for (let i = 0; i < 3; i++) g.set(3 + i * 8, 4 - ((a + i * 2) % 4) + 1, halo); // motes rising off it
  return g;
} };
}
