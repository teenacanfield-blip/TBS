// ===== Boss art, fifth pass: new bosses drawn at the same pixel size as the world =====
// Same rules as the player and the regular monsters: one pixel = one world pixel, a 1-pixel dark outline (added by
// bossPose), three tones per material lit from the top left, a small palette per boss and one accent colour.
// Bosses face left. Poses: 0/1 idle or walk frames, 2 wind-up, 3 strike or fallen, 4+ special.
'use strict';
PG.prototype.flipV = function () { const w = this.w, rows = []; for (let y = 0; y < this.h; y++) rows.push(this.d.slice(y * w, (y + 1) * w)); rows.reverse(); this.d = [].concat(...rows); return this; };
const A5 = {
  // shade a shape from its normalised position: light top-left, shadow bottom-right
  tone: (L, M, D) => (x, y, dx, dy) => (dx + dy < -0.55 ? L : dx + dy > 0.6 ? D : M),
  thick(g, x0, y0, x1, y1, w, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; g.rect(Math.round(x - w / 2), Math.round(y - w / 2), w, w, c); } }
};

// ---------- The Kiln Colossus: a squat brick kiln on stone legs; its chest door is the furnace ----------
BOSS_ART2.kiln = ({ pose, P2 }) => {
  const g = new PG(66, 68), BR = '#8a4a32', BRL = '#b06a44', BRD = '#5e2e22', MO = '#3a1e18', IR = '#3a3438', IRL = '#5e565a', ST = '#6a5a50', STD = '#4a3e38', SO = '#241a1a';
  const bob = pose === 1 ? 1 : 0, raise = pose === 2, slam = pose === 3, vent = pose === 4;
  // legs: two stone stumps with an iron band
  for (const lx of [19, 37]) { g.rect(lx, 54, 10, 13, ST); g.rect(lx + 7, 54, 3, 13, STD); g.rect(lx, 54, 2, 13, '#8a7868'); g.rect(lx - 1, 58, 12, 2, IR); g.rect(lx - 1, 58, 12, 1, IRL); g.rect(lx - 1, 65, 12, 3, STD); }
  // back arm (behind the body)
  const bx = 56, by = 30 + bob; A5.thick(g, bx, by, bx + 4, by + 14, 7, BRD); g.ell(bx + 4, by + 19, 5, 5, IR, A5.tone(IRL, IR, '#242024'));
  // the body: a domed kiln of bricks
  const cx = 33, cy = 34 + bob;
  g.ell(cx, cy, 25, 22, BR, (x, y, dx, dy) => { const row = Math.floor((y - cy + 40) / 4), off = row % 2 ? 4 : 0; if ((y - cy + 40) % 4 === 0 || (x + off) % 8 === 0) return MO; return dx + dy < -0.6 ? BRL : dx + dy > 0.55 ? BRD : BR; });
  g.rect(cx - 22, cy + 8, 44, 13, BR); for (let y = cy + 8; y < cy + 21; y++) for (let x = cx - 22; x < cx + 22; x++) { const row = Math.floor((y - cy + 40) / 4), off = row % 2 ? 4 : 0; g.set(x, y, (y - cy + 40) % 4 === 0 || (x + off) % 8 === 0 ? MO : x > cx + 14 ? BRD : BR); }
  g.rect(cx - 23, cy + 19, 46, 3, IR); g.rect(cx - 23, cy + 19, 46, 1, IRL); // iron hoop round the base
  g.rect(cx - 24, cy - 2, 48, 2, IR); g.rect(cx - 24, cy - 2, 48, 1, IRL);   // and round the belly
  // chimney head with an iron cap; two ember vents for eyes
  g.rect(cx - 5, cy - 30, 10, 10, BRD); g.rect(cx - 5, cy - 30, 3, 10, BR); g.rect(cx - 7, cy - 32, 14, 3, IR); g.rect(cx - 7, cy - 32, 14, 1, IRL); g.rect(cx - 3, cy - 31, 6, 1, SO);
  g.rect(cx - 13, cy - 12, 6, 3, SO); g.rect(cx - 4, cy - 12, 6, 3, SO);
  // the chest door (or, once it has broken off, the open furnace)
  const dx0 = cx - 11, dy0 = cy + 1, dw = 16, dh = 17;
  if (P2 || vent) {
    g.rect(dx0, dy0, dw, dh, '#1a0c08'); g.ell(dx0 + dw / 2, dy0 + dh / 2 + 1, 6, 6, '#ff7a28', (x, y, a, b) => (a * a + b * b < 0.35 ? '#fff0c0' : a * a + b * b < 0.7 ? '#ffb040' : '#ff7a28'));
    if (vent && !P2) { g.rect(dx0 - 7, dy0, 5, dh, IR); g.rect(dx0 - 7, dy0, 1, dh, IRL); } // the door swung open
    if (P2) for (const [a, b] of [[dx0 - 1, dy0 - 1], [dx0 + dw, dy0 + 3], [dx0 + 3, dy0 + dh]]) g.rect(a, b, 2, 2, '#ff7a28'); // torn hinges, still glowing
  } else {
    g.rect(dx0, dy0, dw, dh, IR); g.rect(dx0, dy0, dw, 1, IRL); g.rect(dx0, dy0, 1, dh, IRL); for (let k = 0; k < 3; k++) g.rect(dx0 + 3 + k * 4, dy0 + 4, 2, 9, '#1a0c08');
    g.rect(dx0 + dw - 3, dy0 + 8, 2, 2, IRL);
  }
  // cracks that glow once the fire inside has broken loose
  if (P2) for (const [a, b, c, d] of [[cx + 6, cy - 16, cx + 12, cy - 6], [cx - 18, cy - 8, cx - 12, cy + 2], [cx + 14, cy + 6, cx + 19, cy + 14]]) g.line(a, b, c, d, '#ff7a28');
  // front arm: a column of bricks ending in an iron fist
  const sx = 12, sy = cy - 6, fx = raise ? 4 : slam ? 5 : 7, fy = raise ? cy - 24 : slam ? cy + 26 : cy + 18;
  A5.thick(g, sx, sy, fx, fy, 8, BR); A5.thick(g, sx - 1, sy, fx - 1, fy, 2, BRL); g.ell(sx, sy, 6, 5, IR, A5.tone(IRL, IR, '#242024'));
  g.ell(fx, fy + 3, 6, 6, IR, A5.tone(IRL, IR, '#242024')); g.rect(fx - 4, fy + 1, 8, 1, '#242024');
  return g;
};
// eyes for the kiln: two embers in its vents
{ const o = BOSS_ART2.kiln; BOSS_ART2.kiln = a => { const g = o(a), bob = a.pose === 1 ? 1 : 0; a.E(23, 34 + bob - 11, 1, 'r'); a.E(32, 34 + bob - 11, 1, 'r'); return g; }; }

// ---------- The Cinder Widow: a long black widow; the mark on her back is a flame, her web is burning hair ----------
BOSS_ART2.widow = ({ pose, P2 }) => {
  const g = new PG(88, 44), K1 = '#1a1418', K2 = '#2a2026', K3 = '#4a3a44', LG = '#241c22', M1 = '#ff7a28', M2 = '#ffd070', H1 = '#ff9a40';
  const ceiling = pose >= 4, p = ceiling ? pose - 4 : pose, onBack = p === 3, rear = p === 2, step = p === 1 ? 1 : 0;
  const ty = onBack ? 26 : 22, ax = 58, ay = onBack ? 26 : 18;
  // legs: four pairs, jointed high; the near ones are drawn last
  const feet = [[6, 2], [17, -1], [40, 1], [52, -2]], leg = (hx, hy, kx, ky, fx, fy, c) => { A5.thick(g, hx, hy, kx, ky, 2, c); A5.thick(g, kx, ky, fx, fy, 2, c); g.set(fx, fy, K3); };
  if (!onBack) for (let i = 0; i < 4; i++) { const [fx0, o] = feet[i], s = (i + step) % 2 ? 2 : -1, fx = fx0 + s, lift = rear && i === 0 ? -16 : 0;
    leg(30 + i * 2, ty, fx + 8 + o, 6 + (i === 0 && rear ? -6 : 0) + (i % 2 ? 1 : 0), fx, 41 + lift, i % 2 ? LG : K2); }
  else for (let i = 0; i < 4; i++) { const kx = 26 + i * 8; leg(30 + i * 2, ty, kx, 10 + (i % 2) * 3, kx + 3 + (i % 2), 4 + (i * 3) % 5, K2); }
  // the abdomen with its flame mark, and loose glowing hair trailing behind
  g.ell(ax, ay, 21, 13, K2, A5.tone(K3, K2, K1));
  const mk = [[ax - 2, ay - 9], [ax + 3, ay - 3], [ax, ay + 1], [ax + 5, ay + 6], [ax - 4, ay + 2], [ax - 1, ay - 3]];
  if (!onBack) { g.poly(mk, M1); g.line(ax - 1, ay - 6, ax + 1, ay + 1, M2); g.set(ax, ay - 2, M2); }
  const hairs = P2 ? 6 : 3; for (let k = 0; k < hairs; k++) { const y0 = ay - 6 + k * 3, len = 6 + ((k * 5) % 7); g.line(ax + 19, y0, ax + 19 + len, y0 + (k % 2 ? 2 : -2) + step, k % 2 ? H1 : M1); }
  // the body and head; fangs at the front
  g.ell(30, ty, 10, 7, K2, A5.tone(K3, K2, K1)); g.ell(21, ty + 1, 6, 5, K1, A5.tone(K2, K1, K1));
  g.rect(16, ty + 4, 2, 4, '#c8bca0'); g.rect(19, ty + 5, 2, 3, '#c8bca0');
  if (P2) { g.line(ax - 14, ay - 5, ax - 8, ay + 4, M1); g.line(28, ty - 5, 33, ty - 1, M1); } // her shell has split with heat
  if (ceiling) g.flipV();
  return g;
};
{ const o = BOSS_ART2.widow; BOSS_ART2.widow = a => { const g = o(a), ceiling = a.pose >= 4, p = ceiling ? a.pose - 4 : a.pose, ty = p === 3 ? 26 : 22, f = y => ceiling ? 43 - y : y;
  a.E(17, f(ty - 1), 1, 'r'); a.E(20, f(ty - 2), 1, 'r'); a.E(19, f(ty + 1), 0, 'r'); return g; }; }

// ---------- Ashwing, the Burnt Bride: a tall veiled bird-woman; slag wings with ember edges; a bone beak ----------
BOSS_ART2.bride = ({ pose, P2 }) => {
  const g = new PG(100, 76), K = '#1e181c', S1 = '#3a2e30', S2 = '#5a4844', EM = '#ff7a28', EM2 = '#ffd070', V1 = '#b8a898', V2 = '#8a7a70', V3 = '#5e524c', BK = '#d8c8a8', BK2 = '#a8987c';
  const cx = 50, bob = pose === 1 ? 1 : 0, spread = pose === 2, dive = pose === 3, walk = pose === 4 || P2;
  const wing = (s) => { // a fan of long feathers from the shoulder; s = -1 near/left, 1 far/right
    const sx = cx + s * 5, sy = 29 + bob, [d0, d1, L0, L1, n] = walk ? [30, 60, 12, 14, 3] : spread ? [-56, 30, 24, 43, 12] : dive ? [-42, 10, 22, 30, 6] : [68, 104, 24, 34, 6];
    const ds = dive ? 1 : s, fans = []; for (let i = 0; i < n; i++) { const u = i / Math.max(1, n - 1); fans.push([d0 + (d1 - d0) * u, Math.round(L0 + (L1 - L0) * Math.sin(u * Math.PI * 0.8 + 0.4))]); }
    const at = (deg, L) => { const r = deg * Math.PI / 180; return [Math.round(sx + Math.cos(r) * L * ds), Math.round(sy + Math.sin(r) * L)]; };
    fans.slice().reverse().forEach(([deg, L], j) => { const i = n - 1 - j, [ex, ey] = at(deg, L); A5.thick(g, sx, sy, ex, ey, 6, i % 2 ? S1 : '#2e2428'); const [mx, my] = at(deg - 3, L - 1); g.line(sx, sy, mx, my, i % 2 ? S2 : S1); g.set(ex, ey, i % 2 ? EM : EM2); });
    const p0 = at(d0, L0 * 0.55), p1 = at((d0 + d1) / 2, (L0 + L1) * 0.3), p2 = at(d1, L1 * 0.5); g.poly([[sx, sy - 2], p0, p1, p2], S1, (x, y, dx, dy) => (dy < -0.3 ? S2 : S1));
    for (let k = 0; k < 5; k++) { const [x, y] = at(d0 + (d1 - d0) * (k + 0.5) / 5, (L0 + L1) * 0.28); g.rect(x - 1, y, 3, 1, K); }
    g.ell(sx, sy + 2, 5, 4, S1, A5.tone(S2, S1, K));
  };
  wing(1);
  // the gown, a burnt train dragging behind it
  const hemL = 34, hemR = 66 + (walk ? 14 : 4);
  g.poly([[cx - 7, 26 + bob], [cx + 7, 26 + bob], [hemR, 72], [hemR - 8, 75], [hemL, 75], [hemL - 2, 72]], S1, (x, y, dx, dy) => (dx < -0.5 ? S2 : dx > 0.45 ? K : S1));
  for (let x = hemL; x < hemR; x += 3) g.set(x, 74 - (x % 2), x % 6 ? EM : EM2); // the hem smoulders
  // the veil: from the crown, down the back
  g.poly([[cx - 6, 8 + bob], [cx + 6, 8 + bob], [cx + 12, 22 + bob], [cx + 16, 52], [cx + 8, 56], [cx + 2, 30 + bob], [cx - 8, 22 + bob]], V2, (x, y, dx, dy) => (dx < -0.3 ? V1 : dx > 0.5 ? V3 : V2));
  for (let y = 26; y < 54; y += 4) g.set(cx + 10 + ((y >> 2) % 2), y, V3);
  // the head under the veil, and the long beak out of it
  g.ell(cx - 1, 15 + bob, 6, 6, V1, (x, y, dx, dy) => (dx + dy < -0.5 ? '#d8ccbc' : dx + dy > 0.6 ? V2 : V1));
  g.poly([[cx - 6, 14 + bob], [cx - 6, 19 + bob], [cx - 22, 18 + bob]], BK); g.line(cx - 6, 18 + bob, cx - 21, 18 + bob, BK2);
  g.rect(cx - 4, 13 + bob, 2, 2, '#140c0c');
  wing(-1);
  if (P2) { for (let k = 0; k < 4; k++) g.set(cx - 3 + k * 2, 8 + bob - (k % 2), EM); }
  return g;
};
{ const o = BOSS_ART2.bride; BOSS_ART2.bride = a => { const g = o(a); a.E(47, 14 + (a.pose === 1 ? 1 : 0), 1, 'r'); return g; }; }

// ---------- The Hollow Harvest: a scarecrow on its pole, a carved pumpkin head, a patched coat; a scythe ----------
BOSS_ART2.harvest = ({ pose, P2 }) => {
  const g = new PG(64, 80), PO = '#6a4a2a', PO2 = '#4a3218', C1 = '#5a6a3a', C2 = '#3e4a2a', C3 = '#7a8a52', PA = '#8a6a3a', ST = '#d8b860', ST2 = '#a88a40', PU = '#c8701a', PU2 = '#e8902a', PU3 = '#8a4a10', HT = '#4a3a2a', HT2 = '#2e241a', FL = '#ffd070', BL = '#c8c8c0';
  const cx = 34, sway = pose === 1 ? 1 : 0, up = pose === 4 || P2, raise = pose === 2, swing = pose === 3;
  // the pole, or (uprooted) three root legs
  if (up) { for (const [fx, fy] of [[cx - 12, 79], [cx + 2, 79], [cx + 14, 78]]) { A5.thick(g, cx, 56, fx, fy, 3, PO2); g.line(cx, 56, fx, fy, PO); } }
  else { g.rect(cx - 1, 30, 3, 50, PO); g.rect(cx + 1, 30, 1, 50, PO2); g.rect(cx - 3, 76, 7, 4, PO2); }
  // the crossbar arms with straw hands
  const ay = 34 + sway; g.rect(cx - 20, ay, 40, 3, PO); g.rect(cx - 20, ay + 2, 40, 1, PO2);
  for (const s of [-1, 1]) { const hx = cx + s * 21; for (let k = 0; k < 4; k++) g.line(hx, ay + 1, hx + s * (2 + k), ay + 4 + k * 2, k % 2 ? ST : ST2); }
  // the coat: ragged, patched, too big
  g.poly([[cx - 12, ay - 2], [cx + 12, ay - 2], [cx + 14, 60], [cx - 13, 60]], C1, (x, y, dx, dy) => (dx < -0.45 ? C3 : dx > 0.45 ? C2 : C1));
  for (let x = cx - 13; x <= cx + 14; x += 3) g.rect(x, 60, 2, 2 + ((x * 7) % 4), x % 2 ? C2 : C1); // torn hem
  g.rect(cx - 8, 44, 6, 5, PA); g.rect(cx + 4, 50, 5, 4, PA); g.line(cx - 8, 46, cx - 3, 46, PO2); g.line(cx + 5, 51, cx + 8, 51, PO2);
  for (let k = 0; k < 4; k++) g.line(cx - 2 + k * 2, 60, cx - 3 + k * 2, 66 + (k % 2) * 2, ST2); // straw out of the hem
  // the pumpkin head with a carved face, and a ragged hat
  const hx = cx, hy = 20 + sway; g.ell(hx, hy, 9, 8, PU, (x, y, dx, dy) => (Math.abs(dx) < 0.15 || Math.abs(dx - 0.55) < 0.1 || Math.abs(dx + 0.55) < 0.1 ? PU3 : dx + dy < -0.5 ? PU2 : PU));
  g.poly([[hx - 6, hy - 1], [hx - 3, hy - 4], [hx - 2, hy]], '#1a0c04'); g.poly([[hx + 1, hy], [hx + 3, hy - 4], [hx + 5, hy - 1]], '#1a0c04');
  for (let k = 0; k < 9; k++) g.set(hx - 5 + k, hy + 3 + (k % 2), '#1a0c04'); g.rect(hx - 4, hy + 4, 8, 1, '#1a0c04');
  g.rect(hx - 12, hy - 8, 24, 2, HT); g.rect(hx - 12, hy - 7, 24, 1, HT2); g.poly([[hx - 7, hy - 8], [hx + 7, hy - 8], [hx + 4, hy - 16], [hx - 5, hy - 15]], HT); g.line(hx - 6, hy - 9, hx + 6, hy - 9, '#6a4a2a');
  // the scythe: held up, or swung round low
  if (raise || swing) { const hx2 = cx - 21, hy2 = ay + 2, ex = raise ? hx2 + 6 : hx2 - 14, ey = raise ? hy2 - 26 : hy2 + 18; A5.thick(g, hx2 + 10, hy2 + 14, ex, ey, 2, PO);
    if (raise) g.poly([[ex, ey], [ex - 16, ey + 2], [ex - 20, ey + 8], [ex - 12, ey + 4]], BL); else g.poly([[ex, ey], [ex - 2, ey + 14], [ex + 4, ey + 20], [ex + 2, ey + 10]], BL); }
  return g;
};
{ const o = BOSS_ART2.harvest; BOSS_ART2.harvest = a => { const g = o(a), hy = 20 + (a.pose === 1 ? 1 : 0); a.E(30, hy - 1, 1, 'l'); a.E(37, hy - 1, 1, 'l'); return g; }; }

// ---------- Rotgullet: a huge rotten hollow stump; a mouth of splinters; branches hung with bad fruit ----------
BOSS_ART2.stump = ({ pose, P2 }) => {
  const g = new PG(104, 90), B1 = '#5a4a3a', B2 = '#3e3226', B3 = '#7a6a52', K = '#140e0a', TE = '#c8b898', TE2 = '#9a8a6a', MO = '#4a6a2a', MO2 = '#6a8a3a', RO = '#a8c040', FR = '#7a8a3a', FR2 = '#4a5a22';
  const open = pose === 2 ? 1 : pose === 3 ? -1 : 0, cx = 52;
  // roots at the base
  for (const [ex, ey] of [[4, 89], [18, 88], [86, 89], [100, 88], [40, 89], [66, 89]]) { A5.thick(g, cx + (ex - cx) * 0.4, 80, ex, ey, 4, B2); g.line(cx + (ex - cx) * 0.4, 79, ex, ey - 1, B1); }
  // the trunk, grooved bark
  g.poly([[18, 28], [86, 28], [90, 86], [14, 86]], B1, (x, y, dx, dy) => (x % 7 === 0 ? B2 : dx < -0.55 ? B3 : dx > 0.5 ? B2 : B1));
  for (let k = 0; k < 6; k++) { const x = 22 + k * 11; g.line(x, 32 + (k % 3) * 4, x + 2, 84, B2); }
  // its broken crown and three gnarled branches with rotten fruit
  for (let x = 18; x <= 86; x += 4) g.poly([[x, 28], [x + 4, 28], [x + 2, 22 - ((x * 5) % 7)]], B1);
  const br = [[30, 26, 14, 4, 6, 10], [54, 24, 56, 0, 66, 4], [76, 26, 92, 8, 98, 14]];
  for (const [x0, y0, x1, y1, x2, y2] of br) { A5.thick(g, x0, y0, x1, y1, 3, B2); A5.thick(g, x1, y1, x2, y2, 2, B2); g.ell(x2, y2 + 4, 3, 3, FR, A5.tone(MO2, FR, FR2)); g.set(x2, y2 + 1, B2); }
  // moss on the shoulders
  for (let x = 20; x < 84; x += 2) if ((x * 13) % 5 < 3) g.rect(x, 29 + ((x * 3) % 3), 2, 2, (x % 4) ? MO : MO2);
  // the mouth: a wide hole with splinter teeth
  const my = 58, mh = open > 0 ? 16 : open < 0 ? 3 : 10; g.ell(cx, my, 28, mh, K);
  for (let x = cx - 24; x <= cx + 24; x += 5) { const t = 4 + ((x * 3) % 4); g.poly([[x - 2, my - mh + 2], [x + 2, my - mh + 2], [x, my - mh + 2 + t]], TE); g.poly([[x, my + mh - 2], [x + 4, my + mh - 2], [x + 2, my + mh - 2 - t + 1]], TE2); }
  // two hollow knots for eyes
  for (const ex of [cx - 16, cx + 12]) { g.ell(ex, 40, 5, 4, B2); g.ell(ex, 40, 3, 2, K); }
  // second phase: split open down the middle, rot glowing inside
  if (P2) { for (let y = 28; y < 50; y++) { const x = cx + Math.round(Math.sin(y / 3) * 2); g.rect(x - 1, y, 3, 1, K); g.set(x, y, RO); } g.ell(cx, my, 10, Math.max(2, mh - 4), '#2a3a10'); }
  return g;
};
{ const o = BOSS_ART2.stump; BOSS_ART2.stump = a => { const g = o(a); a.E(36, 40, 1, 'r'); a.E(64, 40, 1, 'r'); return g; }; }

// ---------- The Thornbound Knight: a tall knight wrapped in thorny vines; a round shield; a lantern-tree crest ----------
BOSS_ART2.knight = ({ pose, P2 }) => {
  const g = new PG(64, 72), A1 = '#5a5a52', A2 = '#3a3a36', A3 = '#8a8a7a', V1 = '#3a5a2a', V2 = '#5a7a3a', TH = '#c8b898', SW = '#c8c8c0', SW2 = '#8a8a84', WO = '#6a4a2a', WO2 = '#4a3218', GO = '#d8b050', LT = '#ffd070';
  const cx = 34, bob = pose === 1 ? 1 : 0, wind = pose === 2, thrust = pose === 3, bash = pose === 4;
  // legs, greaves
  for (const lx of [cx - 6, cx + 2]) { g.rect(lx, 50, 6, 20, A2); g.rect(lx, 50, 2, 20, A1); g.rect(lx - 1, 68, 8, 4, A2); }
  // the far arm and sword
  const sx = cx + 8, sy = 30 + bob, hx = wind ? cx + 18 : thrust ? cx - 30 : cx + 12, hy = wind ? 14 : thrust ? 34 : 44;
  A5.thick(g, sx, sy, (sx + hx) / 2, (sy + hy) / 2 + 2, 4, A2); A5.thick(g, (sx + hx) / 2, (sy + hy) / 2 + 2, hx, hy, 4, A1);
  if (!P2) { const bx = thrust ? hx - 24 : wind ? hx + 4 : hx - 2, by = thrust ? hy : wind ? hy - 12 : hy + 12; A5.thick(g, hx, hy, bx, by, 2, SW); g.line(hx, hy + 1, bx, by + 1, SW2); g.rect(hx - 2, hy - 2, 4, 4, GO); }
  else { // a thorn whip coiled in its fist
    for (let k = 0; k < 10; k++) { const a = k * 0.8, r = 5 - k * 0.3; g.set(hx + Math.round(Math.cos(a) * r), hy + 4 + Math.round(Math.sin(a) * r), k % 3 ? V2 : TH); } }
  // the body: a breastplate wound with vines
  g.poly([[cx - 9, 26 + bob], [cx + 9, 26 + bob], [cx + 8, 50], [cx - 8, 50]], A1, (x, y, dx, dy) => (dx < -0.4 ? A3 : dx > 0.45 ? A2 : A1));
  for (let k = 0; k < 7; k++) { const y = 28 + k * 3 + bob, x = cx - 8 + ((k * 5) % 16); g.rect(x, y, 3, 1, V1); g.set(x + 1, y - 1, TH); }
  g.line(cx - 9, 34 + bob, cx + 9, 44, V2); g.line(cx + 9, 32 + bob, cx - 8, 46, V1);
  // the helm with its crest: a little tree hung with lights
  g.rect(cx - 6, 12 + bob, 12, 14, A1); g.rect(cx - 6, 12 + bob, 3, 14, A3); g.rect(cx + 3, 12 + bob, 3, 14, A2); g.rect(cx - 6, 18 + bob, 10, 2, '#141210');
  g.line(cx, 11 + bob, cx, 3 + bob, WO2); g.line(cx, 6 + bob, cx - 4, 2 + bob, WO2); g.line(cx, 5 + bob, cx + 4, 1 + bob, WO2); for (const [x, y] of [[cx - 4, 3], [cx + 4, 2], [cx, 2]]) g.set(x, y + bob, LT);
  // the near arm and the shield (gone in the second phase: vines where it was)
  const shx = bash ? cx - 22 : cx - 14, shy = 36 + bob;
  if (!P2) { g.ell(shx, shy, 9, 12, WO, (x, y, dx, dy) => (dx + dy < -0.5 ? '#8a6a3a' : dx + dy > 0.6 ? WO2 : WO)); g.ell(shx, shy, 9, 12, null); for (let a = 0; a < 6.28; a += 0.2) g.set(shx + Math.round(Math.cos(a) * 9), shy + Math.round(Math.sin(a) * 12), A3);
    g.line(shx, shy - 7, shx, shy + 7, GO); g.line(shx, shy - 2, shx - 3, shy - 5, GO); g.line(shx, shy - 3, shx + 3, shy - 6, GO); g.set(shx - 3, shy - 6, LT); g.set(shx + 3, shy - 7, LT);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; g.set(shx + Math.round(Math.cos(a) * 10), shy + Math.round(Math.sin(a) * 13), TH); } }
  else { A5.thick(g, cx - 8, 30 + bob, cx - 14, 46, 4, A2); for (let k = 0; k < 6; k++) g.set(cx - 9 - k, 32 + k * 3 + bob, k % 2 ? TH : V2); }
  return g;
};
{ const o = BOSS_ART2.knight; BOSS_ART2.knight = a => { const g = o(a), bob = a.pose === 1 ? 1 : 0; a.E(30, 19 + bob, 1, 'l'); a.E(35, 19 + bob, 1, 'l'); return g; }; }
