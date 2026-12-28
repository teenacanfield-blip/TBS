// ===== Boss art, part 3: the bosses of Cinder Reach (13 to 16). Same rules as boss_art5.js. =====
'use strict';

// ---------- The Frostbitten Carrion: a hunched frost vulture; bald grey-pink head on a long neck; icicles on its wings ----------
BOSS_ART2.carrion = ({ pose, P2 }) => {
  const g = new PG(84, 64), F1 = '#4a4e5a', F2 = '#33363f', F3 = '#6a7080', RF = '#d8e4f0', HD = '#b89a9a', HD2 = '#8a7070', BK = '#d8c890', BK2 = '#a89860', IC = '#bfe0ff', TA = '#c8b070', K = '#141418';
  const spread = pose === 2, dive = pose === 3, eat = pose === 4, carry = pose === 5, bob = pose === 1 ? 1 : 0, cx = 46;
  const by = dive ? 26 : 34 + bob; // body centre
  // far wing
  const wing = (s, near) => { const sx = cx + 2, sy = by - 6, n = 7;
    const [d0, d1, L0, L1] = spread ? [-150, -60, 26, 40] : dive ? [-20, 15, 28, 36] : carry ? [-130, -70, 24, 34] : [-10, 40, 18, 26];
    for (let i = n - 1; i >= 0; i--) { const u = i / (n - 1), a = (d0 + (d1 - d0) * u) * Math.PI / 180, L = L0 + (L1 - L0) * Math.sin(u * 2.6), ex = Math.round(sx + Math.cos(a) * L * (spread || carry ? s : 1)), ey = Math.round(sy + Math.sin(a) * L);
      A5.thick(g, sx, sy, ex, ey, 5, i % 2 ? F1 : F2); g.line(sx, sy - 1, ex, ey - 1, near ? F3 : F1);
      if (i % 2 === 0) { g.line(ex, ey + 1, ex, ey + 3 + (i % 3), IC); g.set(ex, ey + 4 + (i % 3), RF); } }
    g.ell(sx, sy + 2, 7, 5, F1, A5.tone(F3, F1, F2)); };
  if (spread || carry) wing(1, false);
  // legs and talons
  if (carry) { for (const lx of [cx - 4, cx + 6]) { g.line(lx, by + 8, lx - 1, by + 18, TA); g.line(lx - 1, by + 18, lx - 4, by + 21, TA); g.line(lx - 1, by + 18, lx + 2, by + 21, TA); } }
  else if (!dive) for (const lx of [cx - 3, cx + 7]) { g.rect(lx, by + 8, 2, 63 - by - 10, TA); g.line(lx - 3, 62, lx + 4, 62, TA); g.set(lx - 4, 63, BK2); }
  // body: a hunched, rounded mass of ragged feathers, frost on the back
  g.ell(cx + 4, by, 15, 11, F1, (x, y, dx, dy) => (dy < -0.55 ? RF : dy < -0.2 ? F3 : dx > 0.6 || dy > 0.5 ? F2 : F1));
  for (let x = cx - 10; x < cx + 18; x += 3) g.rect(x, by + 9 + (x % 2), 2, 3, F2); // ragged belly feathers
  if (!spread && !carry) wing(1, true);
  // the neck and bald head; the hooked beak
  const hx = dive ? cx - 22 : eat ? cx - 14 : cx - 12, hy = dive ? by - 2 : eat ? by + 14 : by - 14 + bob;
  g.ell(cx - 6, by - 6, 6, 5, RF, A5.tone('#ffffff', RF, '#a8b4c4')); // the ruff of frost
  A5.thick(g, cx - 6, by - 6, hx + 2, hy + 2, 4, HD2); g.line(cx - 6, by - 7, hx + 2, hy + 1, HD);
  g.ell(hx, hy, 5, 4, HD, A5.tone('#d8bcbc', HD, HD2));
  g.poly([[hx - 4, hy - 1], [hx - 12, hy + 1], [hx - 13, hy + 4], [hx - 10, hy + 3], [hx - 4, hy + 2]], BK); g.line(hx - 12, hy + 2, hx - 5, hy + 2, BK2);
  if (P2) { for (let k = 0; k < 4; k++) g.set(cx + k * 4, by - 10 + (k % 2), '#8a3a3a'); }
  if (spread) { g.ell(cx + 2, by - 6, 6, 5, F1, A5.tone(F3, F1, F2)); wing(-1, true); }
  return g;
};
{ const o = BOSS_ART2.carrion; BOSS_ART2.carrion = a => { const g = o(a), p = a.pose, cx = 46, by = p === 3 ? 26 : 34 + (p === 1 ? 1 : 0), hx = p === 3 ? cx - 22 : p === 4 ? cx - 14 : cx - 12, hy = p === 3 ? by - 2 : p === 4 ? by + 14 : by - 14 + (p === 1 ? 1 : 0); a.E(hx - 1, hy - 1, 1, 'b'); return g; }; }

// ---------- The Glacier Colossus: a tall giant of old blue ice; its glassy chest holds the frozen keepers ----------
BOSS_ART2.glacier = ({ pose, P2 }) => {
  const g = new PG(76, 84), I1 = '#7aa8c8', I2 = '#4a7a9a', I3 = '#bfe0ff', I4 = '#2a4a62', GL = '#9ad0f0', KE = '#3a4a58', SN = '#e8f4ff', K = '#141c24';
  const cx = 38, bob = pose === 1 ? 1 : 0, raise = pose === 2, stomp = pose === 3, grab = pose === 4, ball = pose === 6;
  if (ball) { // curled up into a rolling boulder
    g.ell(cx, 56, 26, 26, I1, (x, y, dx, dy) => (dx + dy < -0.7 ? SN : dx + dy < -0.2 ? I3 : dx + dy > 0.8 ? I4 : (Math.abs(dx - dy * 0.5) < 0.08 ? I2 : I1)));
    for (let k = 0; k < 5; k++) { const a = k * 1.3; g.line(cx + Math.round(Math.cos(a) * 8), 56 + Math.round(Math.sin(a) * 8), cx + Math.round(Math.cos(a) * 22), 56 + Math.round(Math.sin(a) * 22), I2); }
    g.ell(cx - 4, 50, 8, 7, GL, A5.tone(SN, GL, I2)); g.rect(cx - 7, 49, 3, 5, KE); return g; }
  // legs: thick columns
  const lift = raise ? 8 : 0; for (const [lx, up] of [[cx - 14, lift], [cx + 4, 0]]) { g.rect(lx, 58 - up, 11, 26 - (up ? 4 : 0), I2); g.rect(lx, 58 - up, 4, 26 - (up ? 4 : 0), I1); g.rect(lx - 2, 80 - up, 15, 4, I4); g.rect(lx - 1, 80 - up, 13, 1, I1); }
  // the far arm
  const ay = 30 + bob; A5.thick(g, cx + 16, ay, cx + 22, ay + 22, 8, I2); g.ell(cx + 22, ay + 26, 6, 5, I2, A5.tone(I1, I2, I4));
  // the trunk: a block of glacier with a clear window where the keepers are frozen
  g.poly([[cx - 23, 22 + bob], [cx + 21, 20 + bob], [cx + 15, 60], [cx - 15, 60]], I1, (x, y, dx, dy) => (dx < -0.55 ? I3 : dx > 0.55 ? I2 : (x * 3 + y) % 23 === 0 ? I3 : I1));
  g.poly([[cx - 11, 30 + bob], [cx + 6, 28 + bob], [cx + 12, 36 + bob], [cx + 9, 52], [cx - 4, 54], [cx - 12, 46]], GL, (x, y, dx, dy) => (dx + dy < -0.7 ? SN : dx + dy > 0.6 ? I2 : GL));
  for (const [kx, ky, up] of [[cx - 5, 35, 1], [cx + 4, 38, 0]]) { g.rect(kx - 1, ky + bob, 3, 3, KE); g.rect(kx - 2, ky + 3 + bob, 5, 8, KE); g.line(kx - 1, ky + 11 + bob, kx - 2, ky + 14 + bob, KE); g.line(kx + 2, ky + 11 + bob, kx + 3, ky + 14 + bob, KE); if (up) g.line(kx + 3, ky + 4 + bob, kx + 5, ky - 1 + bob, KE); else g.line(kx - 3, ky + 4 + bob, kx - 5, ky + 8 + bob, KE); } // two frozen figures, one with its arm raised
  if (P2) { g.line(cx - 6, 30 + bob, cx + 2, 52, SN); g.line(cx + 2, 52, cx + 8, 46, SN); }
  // the head: small, heavy-browed, with an icicle beard
  g.rect(cx - 9, 12 + bob, 14, 11, I1); g.rect(cx - 9, 12 + bob, 4, 11, I3); g.rect(cx + 1, 12 + bob, 4, 11, I2); g.rect(cx - 10, 15 + bob, 16, 2, I4);
  for (let k = 0; k < 6; k++) g.line(cx - 8 + k * 2 + (k % 2), 23 + bob, cx - 8 + k * 2 + (k % 2), 25 + bob + (k % 3) * 2, I3);
  for (let k = 0; k < 5; k++) g.line(cx - 16 + k * 8, 21 + bob, cx - 15 + k * 8, 16 + bob - (k % 2) * 3, SN); // frost spikes on the shoulders
  // the near arm: hanging, raised for a stomp, or reaching
  const nx = cx - 21; if (grab) { A5.thick(g, nx, ay, nx - 26, ay + 6, 8, I1); g.ell(nx - 30, ay + 6, 6, 6, I1, A5.tone(I3, I1, I2)); for (let k = 0; k < 3; k++) g.line(nx - 34, ay + 3 + k * 3, nx - 38, ay + 2 + k * 3, I3); }
  else if (raise) { A5.thick(g, nx, ay, nx - 8, ay - 16, 8, I1); g.ell(nx - 9, ay - 20, 6, 6, I1, A5.tone(I3, I1, I2)); }
  else { A5.thick(g, nx, ay, nx - 4, ay + 22 + (stomp ? 4 : 0), 8, I1); g.ell(nx - 4, ay + 26 + (stomp ? 4 : 0), 6, 5, I1, A5.tone(I3, I1, I2)); }
  return g;
};
{ const o = BOSS_ART2.glacier; BOSS_ART2.glacier = a => { const g = o(a); if (a.pose !== 6) { const bob = a.pose === 1 ? 1 : 0; a.E(31, 18 + bob, 1, 'b'); a.E(36, 18 + bob, 1, 'b'); } return g; }; }

// ---------- The Shiver Matriarch: a pale, glassy spider; long thin legs; a cluster of ice-blue eyes ----------
BOSS_ART2.matriarch = ({ pose, P2 }) => {
  const g = new PG(96, 48), G1 = '#c8dcec', G2 = '#8aa8c0', G3 = '#eef6ff', G4 = '#5a7890', IN = '#6ab0e0', K = '#141c24';
  const cx = 50, rear = pose === 2, step = pose === 1 ? 1 : 0, by = rear ? 18 : 24;
  // eight legs: thin, two-jointed, the near ones drawn last
  const legs = [[-1, 0], [-1, 1], [1, 0], [1, 1], [-1, 2], [1, 2], [-1, 3], [1, 3]];
  for (const [s, i] of legs) { const j = (i + step) % 2, kx = cx + s * (12 + i * 7) + (rear && i === 0 ? -s * 6 : 0), ky = rear && i === 0 && s < 0 ? by - 16 : by - 12 - j * 3, fx = cx + s * (22 + i * 9), fy = rear && i === 0 && s < 0 ? by - 4 : 47;
    const hipx = cx + s * (4 + i * 2), hipy = by + 2, col = i < 2 ? G1 : G2; g.line(hipx, hipy, kx, ky, col); g.line(hipx, hipy + 1, kx, ky + 1, G4); g.line(kx, ky, fx, fy, col); g.set(kx, ky, G3); g.set(fx, fy, G3); }
  // abdomen: a glassy bulb with a frost pattern inside
  g.ell(cx + 17, by, 17, 11, G1, (x, y, dx, dy) => { const r = Math.hypot(dx, dy); return dx + dy < -0.7 ? G3 : dx + dy > 0.7 ? G2 : (Math.abs(r - 0.45) < 0.07 || Math.abs(r - 0.75) < 0.06) ? IN : G1; }); g.ell(cx + 4, by + 2, 5, 5, G2, A5.tone(G1, G2, G4));
  // head and body
  g.ell(cx - 4, by + 3, 7, 6, G1, A5.tone(G3, G1, G2));
  g.ell(cx - 10, by + 4, 3, 3, G2); g.line(cx - 12, by + 6, cx - 13, by + 9, G3); g.line(cx - 9, by + 7, cx - 9, by + 10, G3); // fangs
  if (P2) { g.line(cx + 6, by - 4, cx + 18, by + 8, '#ffffff'); g.line(cx + 18, by + 8, cx + 24, by + 4, '#ffffff'); g.line(cx - 6, by - 2, cx - 2, by + 6, G4); }
  return g;
};
{ const o = BOSS_ART2.matriarch; BOSS_ART2.matriarch = a => { const g = o(a), by = a.pose === 2 ? 18 : 24; for (const [x, y] of [[-8, 0], [-5, -1], [-2, 0], [-7, 2], [-4, 2]]) a.E(50 + x, by + y, 1, 'b'); return g; }; }

// ---------- The Cinder King: a heavy king in black cinderglass armour and a crown of fire; seated, then standing ----------
BOSS_ART2.king = ({ pose, P2 }) => {
  const g = new PG(72, 96), A1 = '#2e2830', A2 = '#1e1a20', A3 = '#4a4250', LV = '#ff7a28', LV2 = '#ffd070', LV3 = '#c04018', GO = '#b08a40', RB = '#5a1a1a', RB2 = '#3a1010', SW = '#5e565a', SW2 = '#8a8288';
  const seated = pose < 4, cx = 36, bob = pose === 1 || pose === 4 ? 1 : 0, point = pose === 2, hand = pose === 3, raise = pose === 5, swing = pose === 6;
  const hy = seated ? 38 : 26; // top of the shoulders
  // legs: seated (thighs forward) or standing
  if (seated) { g.rect(cx - 12, hy + 34, 24, 8, A1); g.rect(cx - 12, hy + 34, 24, 2, A3); for (const lx of [cx - 11, cx + 3]) { g.rect(lx - 6, hy + 38, 8, 18, A2); g.rect(lx - 6, hy + 38, 2, 18, A1); g.rect(lx - 8, hy + 54, 11, 4, A2); } }
  else for (const lx of [cx - 9, cx + 2]) { g.rect(lx, hy + 40, 8, 28, A2); g.rect(lx, hy + 40, 2, 28, A1); g.rect(lx - 1, hy + 66, 11, 4, A1); for (let y = hy + 46; y < hy + 66; y += 7) g.set(lx + 4, y, LV); }
  // the robe hanging between
  g.poly([[cx - 12, hy + 26], [cx + 12, hy + 26], [cx + 14, seated ? hy + 40 : hy + 50], [cx - 14, seated ? hy + 40 : hy + 50]], RB, (x, y, dx) => (dx > 0.5 ? RB2 : RB));
  // the far arm
  if (!raise && !swing) { A5.thick(g, cx + 13, hy + 4 + bob, cx + 16, hy + 22, 6, A2); g.rect(cx + 13, hy + 22, 6, 5, A1); }
  // the cuirass: black glass with veins of fire
  g.poly([[cx - 14, hy + bob], [cx + 14, hy + bob], [cx + 11, hy + 28], [cx - 11, hy + 28]], A1, (x, y, dx, dy) => (dx < -0.55 ? A3 : dx > 0.55 ? A2 : A1));
  for (const [x0, y0, x1, y1] of [[cx - 6, hy + 4, cx - 2, hy + 14], [cx - 2, hy + 14, cx + 4, hy + 20], [cx + 6, hy + 6, cx + 3, hy + 13]]) g.line(x0, y0 + bob, x1, y1 + bob, P2 ? LV2 : LV);
  g.rect(cx - 16, hy - 2 + bob, 8, 7, A1); g.rect(cx + 8, hy - 2 + bob, 8, 7, A2); g.rect(cx - 16, hy - 2 + bob, 8, 1, A3); // pauldrons
  // the head: a closed helm, a slit of fire, the crown
  const H = hy - 14 + bob; g.rect(cx - 6, H, 12, 14, A1); g.rect(cx - 6, H, 3, 14, A3); g.rect(cx + 3, H, 3, 14, A2); g.rect(cx - 5, H + 5, 10, 2, LV3); g.rect(cx - 4, H + 5, 2, 1, LV2);
  g.rect(cx - 7, H - 2, 14, 3, GO); for (let k = 0; k < 4; k++) g.poly([[cx - 7 + k * 4, H - 2], [cx - 4 + k * 4, H - 2], [cx - 5 + k * 4, H - 6 - (k % 2) * 2]], GO);
  if (P2) for (let k = 0; k < 6; k++) { const hh = 3 + (k * 5) % 4; g.rect(cx - 6 + k * 2, H - 4 - hh, 2, hh, k % 2 ? LV : LV2); }
  // the near arm: resting, pointing the sceptre, the hand raised, or the great sword
  const ax = cx - 14, ay = hy + 4 + bob;
  if (seated) { if (point) { A5.thick(g, ax, ay, ax - 18, ay + 4, 6, A1); g.line(ax - 20, ay + 4, ax - 34, ay + 2, GO); g.ell(ax - 35, ay + 2, 2, 2, LV2); }
    else if (hand) { A5.thick(g, ax, ay, ax - 8, ay - 14, 6, A1); g.rect(ax - 11, ay - 20, 6, 6, A1); for (let k = 0; k < 3; k++) g.set(ax - 10 + k * 2, ay - 22 - (k % 2), LV2); }
    else { A5.thick(g, ax, ay, ax - 4, ay + 20, 6, A1); g.rect(ax - 7, ay + 20, 6, 5, A3); g.line(ax - 4, ay + 26, ax - 4, ay + 40, GO); g.ell(ax - 4, ay + 18, 2, 2, LV2); } }
  else { const ex = raise ? ax + 2 : swing ? ax - 22 : ax - 6, ey = raise ? ay - 18 : swing ? ay + 14 : ay + 20; A5.thick(g, ax, ay, ex, ey, 6, A1);
    const tx = raise ? ex + 10 : swing ? ex - 26 : ex - 4, ty = raise ? ey - 30 : swing ? ey + 8 : ey + 30; A5.thick(g, ex, ey, tx, ty, 4, SW); g.line(ex, ey, tx, ty, SW2); g.line(ex - 4, ey + 2, ex + 4, ey - 2, GO);
    for (let k = 1; k < 6; k++) g.set(Math.round(ex + (tx - ex) * k / 6), Math.round(ey + (ty - ey) * k / 6), P2 ? LV : SW2); }
  return g;
};
{ const o = BOSS_ART2.king; BOSS_ART2.king = a => { const g = o(a), hy = a.pose < 4 ? 38 : 26, bob = a.pose === 1 || a.pose === 4 ? 1 : 0; a.E(34, hy - 14 + bob + 5, 1, 'r'); a.E(38, hy - 14 + bob + 5, 1, 'r'); return g; }; }
