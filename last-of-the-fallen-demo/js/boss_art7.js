// ===== Boss art, part 4: the bosses of the Gloaming Deep (17 to 19). Same rules as boss_art5.js. =====
'use strict';

// ---------- The Furnace Knell: a giant cast-iron bell, its rim glowing; in the second phase, its burning clapper on legs ----------
BOSS_ART2.knell = ({ pose, P2 }) => {
  const g = new PG(76, 66), I1 = '#3e383c', I2 = '#2a2428', I3 = '#5e565a', I4 = '#1a1618', LV = '#ff7a28', LV2 = '#ffd070', LV3 = '#c04018';
  if (P2) { // the clapper: a molten iron ball with a stump of chain, crawling on four iron limbs
    const cx = 38, leap = pose === 2, spin = pose === 3, step = pose === 1 ? 1 : 0, by = leap ? 34 : 46;
    for (const [s, k] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const kx = cx + s * (12 + k * 5), ky = by - 4 - ((k + step) % 2) * 3 - (leap ? 4 : 0), fx = cx + s * (18 + k * 7) + (spin ? s * 4 : 0), fy = leap ? by + 12 : 65;
      A5.thick(g, cx + s * 4, by, kx, ky, 3, I2); A5.thick(g, kx, ky, fx, fy, 3, I1); g.set(kx, ky, I3); g.rect(fx - 1, fy - 1, 3, 2, I3); }
    g.ell(cx, by, 13, 12, LV3, (x, y, dx, dy) => (dx + dy < -0.6 ? LV2 : dx + dy < -0.1 ? LV : dx + dy > 0.7 ? I2 : LV3));
    for (let k = 0; k < 4; k++) g.line(cx - 8 + k * 5, by - 6 + (k % 2) * 4, cx - 5 + k * 5, by + 6 - (k % 2) * 3, I2); // a cooling crust
    g.rect(cx - 3, by - 20, 6, 9, I1); g.rect(cx - 2, by - 26, 4, 6, I2); g.rect(cx - 1, by - 25, 2, 4, I4); g.rect(cx - 4, by - 14, 8, 2, I3); // the broken shank and a link
    if (spin) for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; g.set(cx + Math.round(Math.cos(a) * 18), by + Math.round(Math.sin(a) * 15), LV2); }
    return g; }
  const cx = 38, heat = pose; // 0 cool, 1 warm, 2 white-hot (the Knell)
  // the crown: a heavy loop where the three chains meet
  g.rect(cx - 6, 0, 12, 8, I1); g.rect(cx - 3, 2, 6, 4, I4); g.rect(cx - 6, 0, 12, 1, I3);
  // the body: shoulder, waist, flaring lip
  const prof = y => y < 14 ? 12 + y * 0.9 : y < 46 ? 24 + (y - 14) * 0.16 : 29 + (y - 46) * 0.9;
  for (let y = 8; y < 60; y++) { const r = Math.round(prof(y)); for (let x = -r; x <= r; x++) { const dx = x / r; g.set(cx + x, y, dx < -0.7 ? I3 : dx < -0.35 ? I1 : dx > 0.75 ? I4 : dx > 0.4 ? I2 : I1); } }
  // a cast band of faces with open mouths, round the waist
  for (let k = -2; k <= 2; k++) { const fx = cx + k * 9, fy = 30; g.ell(fx, fy, 3, 4, I3); g.rect(fx - 1, fy - 1, 1, 1, I4); g.rect(fx + 1, fy - 1, 1, 1, I4); g.rect(fx - 1, fy + 1, 3, 2, heat ? LV3 : I4); }
  g.rect(cx - 24, 24, 49, 1, I3); g.rect(cx - 25, 37, 51, 1, I2);
  // the mouth: dark inside, the rim glowing with the heat
  g.ell(cx, 60, 35, 5, I4); const rim = heat >= 2 ? LV2 : heat === 1 ? LV : LV3;
  for (let x = -36; x <= 36; x++) { g.set(cx + x, 58 + Math.round(Math.abs(x) / 36 * -1), rim); if ((x + 40) % 5 === 0) g.set(cx + x, 57, heat ? LV2 : LV); }
  if (heat >= 1) for (const [x0, y0, x1, y1] of [[cx - 14, 50, cx - 10, 40], [cx + 8, 56, cx + 12, 44], [cx + 18, 50, cx + 20, 42]]) g.line(x0, y0, x1, y1, heat >= 2 ? LV2 : LV);
  return g;
};
{ const o = BOSS_ART2.knell; BOSS_ART2.knell = a => { const g = o(a); if (a.P2) { const by = a.pose === 2 ? 34 : 46; a.E(33, by - 2, 1, 'r'); a.E(41, by - 2, 1, 'r'); } else { a.E(30, 61, 1, 'r'); a.E(44, 61, 1, 'r'); } return g; }; }

// ---------- The Veiled Cantor: a tall singer in black lace; no face, only a burning mouth behind the veil ----------
BOSS_ART2.cantor = ({ pose, P2 }) => {
  const g = new PG(56, 88), D1 = '#2a2230', D2 = '#1a141e', D3 = '#3e3448', LC = '#5a4a62', SK = '#c8b8b0', MO = '#ff7a28', MO2 = '#ffd070', GO = '#b08a40';
  const cx = 28, sing = pose === 2, cast = pose === 3, bob = pose === 1 ? 1 : 0;
  // the gown: narrow at the waist, falling wide, its hem in tatters that drift
  g.poly([[cx - 6, 34 + bob], [cx + 6, 34 + bob], [cx + 16, 82], [cx - 16, 82]], D1, (x, y, dx) => (dx < -0.5 ? D3 : dx > 0.5 ? D2 : (x * 2 + y) % 13 === 0 ? D3 : D1));
  for (let x = cx - 16; x <= cx + 16; x += 3) g.rect(x, 82, 2, 2 + ((x * 7 + pose) % 5), x % 2 ? D2 : D1);
  // the arms, in lace sleeves: open wide to sing, one out to cast, or folded
  const arm = (s, ex, ey) => { A5.thick(g, cx + s * 6, 26 + bob, ex, ey, 3, D1); g.line(cx + s * 6, 27 + bob, ex, ey + 1, LC); g.rect(ex - 1, ey - 1, 3, 3, SK); g.set(ex + s * 2, ey + 1, SK); };
  if (sing) { arm(-1, cx - 22, 18 + bob); arm(1, cx + 22, 18 + bob); } else if (cast) { arm(-1, cx - 24, 30 + bob); arm(1, cx + 9, 44 + bob); } else { arm(-1, cx - 8, 46 + bob); arm(1, cx + 8, 46 + bob); }
  // the bodice and a gold collar
  g.poly([[cx - 7, 22 + bob], [cx + 7, 22 + bob], [cx + 6, 36 + bob], [cx - 6, 36 + bob]], D1, A5.tone(D3, D1, D2)); g.rect(cx - 6, 22 + bob, 12, 1, GO); for (let k = 0; k < 4; k++) g.set(cx - 4 + k * 3, 23 + bob, GO);
  // the head under black lace: no face, only the burning mouth showing through
  g.ell(cx, 12 + bob, 7, 9, D2); g.ell(cx, 13 + bob, 6, 7, '#140e16');
  const mh = sing ? 3 : 1; g.ell(cx, 18 + bob, 4, mh, MO); g.rect(cx - 2, 18 + bob, 5, 1, MO2); if (sing) g.rect(cx - 1, 19 + bob, 3, 1, MO2);
  for (let y = 4; y < 26; y += 2) for (let x = cx - 8; x <= cx + 8; x += 2) if (((x + y) >> 1) % 2 === 0 && g.get(x, y + bob)) g.set(x, y + bob, LC); // the lace pattern over it all
  for (let y = 18; y < 32; y += 3) { g.set(cx - 9 - ((y >> 2) % 2), y + bob, LC); g.set(cx + 9 + ((y >> 2) % 2), y + bob, LC); } // the veil falls to the shoulders
  // a crown of three unlit candles
  for (let k = -1; k <= 1; k++) { g.rect(cx + k * 5 - 1, 0 + bob + Math.abs(k), 2, 4, '#d8d0c0'); g.set(cx + k * 5 - 1, bob + Math.abs(k) - 1, P2 ? MO2 : D3); }
  if (P2) { for (let y = 10; y < 20; y++) g.set(cx + 3 + (y % 2), y + bob, MO); g.rect(cx - 2, 14 + bob, 5, 4, MO); g.rect(cx - 1, 15 + bob, 3, 2, MO2); } // the veil torn, the fire showing
  return g;
};

// ---------- The First Fallen: a lamplighter like you, grown tall and antlered from waiting, in a ragged royal robe ----------
BOSS_ART2.fallen = ({ pose, P2 }) => {
  const g = new PG(72, 72), R1 = '#3a2a4a', R2 = '#2a1e36', R3 = '#5a4a6a', GO = '#b08a40', AN = '#c8b898', AN2 = '#8a7a62', HD = '#1e1824', ST = '#6a4a2a', ST2 = '#4a3218', LT = '#ffd070', LT2 = '#ff9a40', IR = '#3a3438';
  const cx = 36, bob = pose === 1 ? 1 : 0, swing = pose === 2, cast = pose === 3, dash = pose === 4, guard = pose === 5, lean = dash ? -4 : 0;
  // legs and boots under the robe
  for (const lx of [cx - 5, cx + 1]) { g.rect(lx + lean / 2, 56, 4, 14, R2); g.rect(lx - 1 + lean / 2, 68, 6, 4, '#1a1418'); }
  // the cape behind, in tatters
  g.poly([[cx - 6 + lean, 20 + bob], [cx + 8 + lean, 20 + bob], [cx + 16, 64], [cx + 2, 66]], R2); for (let k = 0; k < 4; k++) g.rect(cx + 4 + k * 3, 64 + (k % 2), 2, 3, R2);
  // the robe
  g.poly([[cx - 8 + lean, 22 + bob], [cx + 7 + lean, 22 + bob], [cx + 9, 60], [cx - 10, 60]], R1, (x, y, dx) => (dx < -0.5 ? R3 : dx > 0.5 ? R2 : R1));
  for (let x = cx - 10; x <= cx + 9; x += 3) g.rect(x, 60, 2, 2 + (x % 3), R1); g.line(cx - 1 + lean, 23 + bob, cx - 1, 59, GO); g.rect(cx - 8 + lean, 36, 16, 2, GO);
  // the hood, the shadowed face, the antlers
  const hx = cx - 1 + lean, hy = 14 + bob; g.ell(hx, hy, 6, 7, R1, A5.tone(R3, R1, R2)); g.ell(hx - 1, hy + 1, 4, 5, HD);
  const ant = (s) => { const bx = hx + s * 3, by = hy - 5, tip = P2 ? 14 : 11; g.line(bx, by, bx + s * 5, by - tip, AN); g.line(bx + s * 2, by - 4, bx + s * 7, by - 6, AN2); g.line(bx + s * 4, by - 8, bx + s * 1, by - tip + 1, AN); g.line(bx + s * 4, by - 9, bx + s * 9, by - tip + 2, AN2); };
  ant(-1); ant(1);
  // the arm and the lantern-staff: held, swung, raised, held across as a guard
  const sx = cx - 7 + lean, sy = 28 + bob;
  let a0, a1; if (swing) { a0 = [cx - 20, 30]; a1 = [cx - 31, 36]; } else if (cast) { a0 = [cx - 10, 16]; a1 = [cx - 12, -2]; } else if (guard) { a0 = [cx - 12, 14]; a1 = [cx + 12, 10]; } else if (dash) { a0 = [cx - 16, 36]; a1 = [cx - 30, 42]; } else { a0 = [cx - 10, 40]; a1 = [cx - 12, 2]; }
  A5.thick(g, sx, sy, a0[0], a0[1] + bob, 3, R1);
  const [ex, ey] = guard ? [cx - 16, 14 + bob] : [a0[0], a0[1] + bob], [tx, ty] = guard ? [cx + 18, 8 + bob] : [a1[0], a1[1] + bob];
  const ox = guard ? 0 : ex - (ex - tx) * -0.25, oy = guard ? 0 : ey - (ey - ty) * -0.25; // the staff runs a little past the hand
  A5.thick(g, guard ? ex : Math.round(ox), guard ? ey : Math.round(oy), tx, ty, 2, ST); g.line(guard ? ex : Math.round(ox), guard ? ey : Math.round(oy), tx, ty, ST2);
  g.rect(ex - 1, ey - 1, 3, 3, '#c8b8b0');
  // the lantern at the staff's head
  const lx = tx - 3, ly = ty; g.rect(lx + 2, ly, 2, 2, IR); g.rect(lx, ly + 2, 7, 8, IR); g.rect(lx + 1, ly + 3, 5, 6, cast ? '#ffffff' : LT); g.rect(lx + 2, ly + 4, 3, 4, cast ? LT : LT2); g.rect(lx - 1, ly + 10, 9, 1, IR);
  return g;
};
{ const o = BOSS_ART2.fallen; BOSS_ART2.fallen = a => { const g = o(a), bob = a.pose === 1 ? 1 : 0, lean = a.pose === 4 ? -4 : 0; a.E(33 + lean, 15 + bob, 1, 'l'); a.E(37 + lean, 15 + bob, 1, 'l'); return g; }; }
