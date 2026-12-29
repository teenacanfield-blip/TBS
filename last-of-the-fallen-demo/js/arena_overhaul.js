// ===== Arena overhaul (2026-12-29): every boss room gets its own place =====
// Before this, all 19 boss rooms were the same brick wall in their region's colour. Each now has, behind the fight:
//   - its own wall colour, and a far layer and a mid layer of landmarks drawn from the arena notes in BOSS_DESIGN.md
//     (the crypt's burial niches and its bell, Mawmother's root pillars, the Kiln's furnace mouths, the King's banners, ...);
//   - one back-light behind the middle of the room. It lights the fighters from behind, so they read as dark shapes on a
//     lighter middle, which keeps the fight easy to read. The rooms where darkness is the fight (the Lightdrinker, the First
//     Fallen) keep that light faint;
//   - a lit edge along the top of every floor and ledge, so you can always see where you can stand;
//   - dark foreground pieces hanging only from the top corners of the screen, never where you walk or fight.
// Tiles, hit boxes and every fight's own props (thrones, bells, mirrors, lanterns, chains) are untouched.
'use strict';
{
  const W0 = 36 * TS;
  const hs = (a, b, s) => { let h = (a * 374761393 + b * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const P = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  // shapes, all on whole pixels
  const arch = (g, cx, top, w, h, c, pointed) => { const r = w / 2; for (let dy = 0; dy < h; dy++) { let hw = r;
      if (dy < r) hw = pointed ? r * Math.min(1, Math.sqrt(dy / (r * 1.6))) : Math.sqrt(Math.max(0, r * r - (r - dy - 0.5) ** 2)); if (hw >= 0.5) P(g, cx - hw, top + dy, hw * 2, 1, c); } };
  const frame = (g, cx, top, w, h, out, inn, pointed, t = 2) => { arch(g, cx, top, w, h, out, pointed); arch(g, cx, top + t, w - t * 2, h - t, inn, pointed); };
  const pillar = (g, x, w, top, bot, c, rim, side) => { P(g, x, top, w, bot - top, c); P(g, x - 2, top, w + 4, 5, c); P(g, x - 2, bot - 6, w + 4, 6, c);
    if (rim) { const rx = side > 0 ? x + w - 1 : x; P(g, rx, top + 5, 1, bot - top - 11, rim); P(g, side > 0 ? x + w + 1 : x - 2, top, 1, 5, rim); } };
  const chain = (g, x, y0, y1, c, c2) => { for (let y = y0, k = 0; y < y1; y += 3, k++) { if (k % 2) P(g, x, y, 1, 3, c); else { P(g, x - 1, y, 3, 3, c); P(g, x, y + 1, 1, 1, c2 || '#000'); } } };
  const bell = (g, cx, top, w, c, rim) => { const h = Math.round(w * 1.05); for (let dy = 0; dy < h; dy++) { const t = dy / h, hw = w * (0.22 + 0.2 * t + (t > 0.78 ? (t - 0.78) * 1.6 : 0)) + (dy < 3 ? -w * 0.06 * (3 - dy) : 0); P(g, cx - hw, top + dy, hw * 2, 1, c); if (rim) P(g, cx + hw - 1, top + dy, 1, 1, rim); }
    P(g, cx - w * 0.62, top + h, w * 1.24, 2, c); P(g, cx - 2, top - 4, 4, 4, c); };
  const hood = (g, x, y, s, c, eye) => { arch(g, x, y, 6 * s, 7 * s, c); for (let dy = 0; dy < 10 * s; dy++) { const hw = 3 * s + dy * 0.35; P(g, x - hw, y + 6 * s + dy, hw * 2, 1, c); } if (eye) P(g, x - s, y + 3 * s, 2 * s, s, eye); };
  const stroke = (g, pts, w0, w1, c) => { const n = pts.length - 1; for (let i = 0; i < n; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.max(1, Math.hypot(bx - ax, by - ay));
      for (let s = 0; s <= L; s++) { const t = s / L, w = w0 + (w1 - w0) * ((i + t) / n); P(g, ax + (bx - ax) * t - w / 2, ay + (by - ay) * t - w / 2, w, w, c); } } };
  const web = (g, cx, cy, r, a0, a1, c) => { const n = 6; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; stroke(g, [[cx, cy], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], 1, 1, c); }
    for (let rr = r * 0.3; rr < r; rr += r * 0.22) for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, b = a0 + (a1 - a0) * (k + 1) / n; stroke(g, [[cx + Math.cos(a) * rr, cy + Math.sin(a) * rr], [cx + Math.cos(b) * rr, cy + Math.sin(b) * rr]], 1, 1, c); } };
  const icicles = (g, x0, x1, y, c, c2, s = 7) => { for (let x = x0; x < x1; x += 3 + Math.floor(hs(x, y, 4) * 4)) { const h = 3 + Math.floor(hs(x, y, 5) * s); for (let k = 0; k < h; k++) P(g, x + (k > h * 0.5 ? 1 : 0), y + k, k > h * 0.5 ? 1 : 2, 1, k < 2 ? c2 : c); } };
  const glowWin = (g, cx, top, w, h, out, inn, light, bars, pointed) => { frame(g, cx, top, w, h, out, inn, pointed);
    const gr = g.createLinearGradient(0, top, 0, top + h); gr.addColorStop(0, light); gr.addColorStop(1, inn); g.save(); g.globalAlpha = 0.85; arch(g, cx, top + 3, w - 6, h - 4, light, pointed); g.fillStyle = gr; g.globalAlpha = 0.6; g.fillRect(cx - w / 2 + 3, top + h * 0.45, w - 6, h * 0.55 - 1); g.restore();
    if (bars) { P(g, cx, top + 2, 1, h - 2, out); for (let y = top + 8; y < top + h - 2; y += 9) P(g, cx - w / 2 + 2, y, w - 4, 1, out); } };
  const roots = (g, x, top, bot, w, c, rim, seed) => { const pts = []; for (let y = top, k = 0; y <= bot; y += 12, k++) pts.push([x + Math.sin(k * 1.3 + seed) * 5, y]); stroke(g, pts, w, w * 1.5, c);
    for (let k = 1; k < pts.length - 1; k += 2) stroke(g, [pts[k], [pts[k][0] + (k % 4 ? 14 : -14), pts[k][1] + 10], [pts[k][0] + (k % 4 ? 22 : -22), pts[k][1] + 26]], 3, 1, c);
    if (rim) for (const p of pts) P(g, p[0] + w / 2 - 1, p[1], 1, 8, rim); };

  // what each arena is. far: big dim shapes; mid: landmarks; glow: the back-light; lit: the floor edge; fg: the hanging corner pieces
  const A = [];
  // 0 The Tolling Dead: a low burial crypt, niches of the dead in rows, chains, and the great cracked bell hung high
  A[0] = { tint: '#6c7a6a', glow: '#b8d0b0', ga: 0.32, lit: '#9ab08e',
    far(g, W, F) { for (let y = 60; y < F - 40; y += 30) for (let x = 20 + (y % 60 ? 0 : 16); x < W - 20; x += 32) { frame(g, x, y, 18, 20, '#283028', '#0a0d0a'); if (hs(x, y, 1) > 0.45) { P(g, x - 3, y + 13, 6, 5, '#8a9080'); P(g, x - 2, y + 15, 1, 1, '#0a0d0a'); P(g, x + 1, y + 15, 1, 1, '#0a0d0a'); } } },
    mid(g, W, F) { for (const px of [70, W - 86]) pillar(g, px, 16, 32, F, '#1c221c', '#5e6e58', px < W / 2 ? 1 : -1);
      chain(g, W / 2, 32, 52, '#3c443a'); bell(g, W / 2, 56, 46, '#222a22', '#6e7e66'); P(g, W / 2 - 8, 80, 3, 12, '#0a0d0a'); P(g, W / 2 - 6, 92, 2, 8, '#0a0d0a');
      for (const cx of [150, 210, 366, 426]) chain(g, cx, 32, 70 + hs(cx, 2, 3) * 50, '#2e362c'); },
    lights: W => [{ x: 78, y: 150, r: 60, color: '#d0c080', a: 0.3, flicker: 0.1 }, { x: W - 78, y: 150, r: 60, color: '#d0c080', a: 0.3, flicker: 0.1 }],
    fg: 'chains' };
  // 1 Mawmother: a dug-out burrow, soil in bands with old bones in it, two great root pillars, roots across the roof
  A[1] = { tint: '#8a6a4a', glow: '#d8c070', ga: 0.3, lit: '#b09a60',
    far(g, W, F) { for (let y = 44; y < F; y += 14) { for (let x = 0; x < W; x += 2) P(g, x, y + Math.round(Math.sin(x / 37 + y) * 3), 2, 2, '#2a2016'); }
      for (let k = 0; k < 22; k++) { const x = hs(k, 1, 7) * W, y = 60 + hs(k, 2, 7) * (F - 90); P(g, x, y, 7, 2, '#8a8068'); P(g, x - 1, y - 1, 2, 4, '#8a8068'); P(g, x + 6, y - 1, 2, 4, '#8a8068'); } },
    mid(g, W, F) { roots(g, 64, 30, F, 18, '#2a1e12', '#6e5636', 1); roots(g, W - 64, 30, F, 18, '#2a1e12', '#6e5636', 4);
      for (let k = 0; k < 7; k++) { const x = 90 + k * 64; stroke(g, [[x, 30], [x + 10, 44], [x + 4, 60 + hs(k, 3, 3) * 30]], 5, 1, '#241a10'); } },
    lights: W => [{ x: W / 2, y: 70, r: 90, color: '#c8b060', a: 0.25 }], fg: 'roots' };
  // 2 The Lightdrinker: the bottom of a deep well. Rings of stone going up into the dark, a far pale circle of sky, dead lanterns
  A[2] = { tint: '#5a5670', glow: '#a898e0', ga: 0.12, lit: '#7a72a0',
    far(g, W, F) { for (let k = 0; k < 14; k++) { const x = W / 2 + (k - 6.5) * 40, edge = Math.abs(k - 6.5) / 6.5; P(g, x, 32, 2 + (1 - edge) * 2, F - 32, edge > 0.7 ? '#0c0b12' : '#16141e'); }
      for (let y = 40; y < F; y += 16) P(g, 0, y, W, 1, '#0e0d14'); arch(g, W / 2, 34, 70, 20, '#3a3650'); arch(g, W / 2, 36, 54, 14, '#7a72a0'); },
    mid(g, W, F) { for (const [lx, ly] of [[120, 96], [210, 70], [366, 70], [456, 96]]) { chain(g, lx, 32, ly, '#24222e'); P(g, lx - 4, ly, 9, 2, '#24222e'); P(g, lx - 3, ly + 2, 7, 9, '#141220'); P(g, lx - 2, ly + 3, 5, 6, '#2c2838'); P(g, lx - 4, ly + 11, 9, 2, '#24222e'); }
      for (let k = 0; k < 9; k++) { const x = 40 + hs(k, 4, 2) * (W - 80), y = 50 + hs(k, 5, 2) * 120; P(g, x - 2, y, 2, 1, '#3a3650'); P(g, x + 1, y, 2, 1, '#3a3650'); P(g, x, y, 1, 2, '#3a3650'); } },
    lights: W => [], fg: 'chains' };
  // 3 The Antlered Hollow: a frozen feasting hall. Tall windows of cold light, trophy antlers on the pillars, ice along the roof
  A[3] = { tint: '#6a7c94', glow: '#b0d4ff', ga: 0.32, lit: '#a8c8e8',
    far(g, W, F) { for (const wx of [W / 2 - 150, W / 2, W / 2 + 150]) glowWin(g, wx, 64, 40, 110, '#1a2230', '#0a0e16', '#8ab0d8', 1, 1); },
    mid(g, W, F) { for (const px of [W / 2 - 80, W / 2 + 64, 40, W - 56]) { pillar(g, px, 16, 32, F, '#18202c', '#6e88a8', px < W / 2 ? 1 : -1); const ax = px + 8, ay = 96;
        P(g, ax - 4, ay, 9, 7, '#8a8878'); for (const s of [-1, 1]) stroke(g, [[ax + s * 3, ay], [ax + s * 10, ay - 8], [ax + s * 12, ay - 18]], 2, 1, '#a09c88'), stroke(g, [[ax + s * 9, ay - 7], [ax + s * 15, ay - 9]], 1, 1, '#a09c88'); }
      icicles(g, 16, W - 16, 32, '#7a9cc0', '#c8e0f8'); },
    lights: W => [{ x: W / 2, y: 110, r: 110, color: '#9ac0ff', a: 0.3 }], fg: 'ice' };
  // 4 The Choirmother: a chapel of the choir. Organ pipes behind, three balconies of hooded singers at three heights, candles
  A[4] = { tint: '#6a6080', glow: '#e0d8ff', ga: 0.3, lit: '#b8b0d8',
    far(g, W, F) { for (let k = 0; k < 15; k++) { const x = W / 2 - 98 + k * 14, h = 70 + Math.abs(7 - k) * -6 + 40; P(g, x, 140 - h, 10, h + 60, '#1a1624'); P(g, x + 1, 140 - h, 2, h + 60, '#5a5070'); arch(g, x + 5, 136 - h, 10, 6, '#1a1624'); P(g, x + 3, 160, 4, 2, '#0a080e'); } },
    mid(g, W, F) { for (const [bx, by] of [[90, 120], [W / 2, 74], [W - 90, 120]]) { P(g, bx - 54, by, 108, 6, '#14101c'); P(g, bx - 54, by, 108, 1, '#8a80a8'); for (let k = -48; k <= 48; k += 8) P(g, bx + k, by + 6, 2, 10, '#14101c');
        for (let k = -40; k <= 40; k += 16) hood(g, bx + k, by - 20, 1.4, '#221c2e', '#c0b8e0'); for (const cx of [bx - 50, bx + 50]) { P(g, cx, by - 7, 2, 7, '#d8d0b0'); P(g, cx, by - 9, 2, 2, '#ffd070'); } } },
    lights: W => [{ x: 40, y: 110, r: 50, color: '#ffd070', a: 0.3, flicker: 0.1 }, { x: 140, y: 110, r: 50, color: '#ffd070', a: 0.3, flicker: 0.1 }, { x: W - 40, y: 110, r: 50, color: '#ffd070', a: 0.3, flicker: 0.1 }, { x: W - 140, y: 110, r: 50, color: '#ffd070', a: 0.3, flicker: 0.1 }],
    fg: 'drape' };
  // 5 The Frozen Penitent: a frozen lake hall. Waterfalls turned to ice, penitents kneeling in the alcoves, frozen solid
  A[5] = { tint: '#5a7c8c', glow: '#90e8ff', ga: 0.3, lit: '#a0e0f0',
    far(g, W, F) { for (const fx of [110, W / 2, W - 110]) { for (let k = -14; k <= 14; k += 2) { const c = Math.abs(k) > 10 ? '#20405a' : k % 4 ? '#3a6a88' : '#6aa0c0'; P(g, fx + k, 32 + Math.abs(k) * 0.5, 2, F - 32, c); } P(g, fx - 16, F - 14, 32, 14, '#6aa0c0'); } },
    mid(g, W, F) { for (const sx of [190, W - 190]) { frame(g, sx, F - 76, 40, 76, '#16242e', '#0a1218'); hood(g, sx, F - 42, 1.6, '#3a5a6c', null); P(g, sx - 9, F - 18, 18, 6, '#3a5a6c'); icicles(g, sx - 10, sx + 10, F - 26, '#6aa0c0', '#c8f0ff', 4); }
      icicles(g, 16, W - 16, 32, '#4a7a98', '#b0e0f8'); },
    lights: W => [{ x: W / 2, y: 150, r: 110, color: '#80e0ff', a: 0.28 }], fg: 'ice' };
  // 6 The Kiln Colossus: the forge. Three furnace mouths glowing in the back wall, flues up into the dark, the bellows, chains
  A[6] = { tint: '#8a5a3a', glow: '#ff9a40', ga: 0.34, lit: '#e08a40',
    far(g, W, F) { for (const kx of [110, W / 2, W - 110]) { P(g, kx - 10, 32, 20, 90, '#1e120c'); P(g, kx - 10, 32, 1, 90, '#5a3a24'); frame(g, kx, 122, 56, F - 122, '#2a1a10', '#140a06');
        const gr = g.createLinearGradient(0, 150, 0, F); gr.addColorStop(0, '#5a1a08'); gr.addColorStop(1, '#ff8a2a'); g.fillStyle = gr; arch(g, kx, 140, 40, F - 140, '#3a1206'); g.fillRect(kx - 18, 170, 36, F - 172);
        for (let k = -14; k <= 14; k += 7) P(g, kx + k, 150, 2, F - 152, '#2a1a10'); } },
    mid(g, W, F) { for (const bx of [W / 2 - 75, W / 2 + 75]) { const s = bx < W / 2 ? -1 : 1; for (let k = 0; k < 6; k++) P(g, bx - 14 + k * 1, F - 46 + k * 6, 28 - k * 2, 5, k % 2 ? '#2a1a12' : '#3a2416'); P(g, bx + s * 14, F - 30, 12 * s, 3, '#1a100a'); P(g, bx - 16, F - 50, 32, 4, '#4a2e1c'); }
      for (const cx of [60, 180, W - 180, W - 60]) chain(g, cx, 32, 90 + hs(cx, 1, 1) * 40, '#3a2416'); },
    lights: W => [110, W / 2, W - 110].map(x => ({ x, y: 210, r: 80, color: '#ff7a20', a: 0.5, flicker: 0.12 })), fg: 'chains' };
  // 7 The Cinder Widow: a tall cistern. Rows of arches going back into the dark, the old water line, webs in the high corners
  A[7] = { tint: '#6a5458', glow: '#ff8a50', ga: 0.24, lit: '#c07050',
    far(g, W, F) { for (let x = 24; x < W; x += 48) { frame(g, x, 70, 36, F - 70, '#1c1418', '#0c080a'); frame(g, x, 110, 20, F - 110, '#140e10', '#060405'); } P(g, 0, F - 46, W, 2, '#2a1e1a'); P(g, 0, F - 44, W, 1, '#4a3a2e'); },
    mid(g, W, F) { web(g, 16, 34, 90, 0, Math.PI / 2, '#5a4a4a'); web(g, W - 16, 34, 90, Math.PI / 2, Math.PI, '#5a4a4a'); for (let k = 0; k < 8; k++) { const x = 40 + hs(k, 6, 1) * (W - 80); stroke(g, [[x, 32], [x + 3, 60 + hs(k, 7, 1) * 70]], 1, 1, '#8a4a30'); } },
    lights: W => [{ x: W / 2, y: 70, r: 90, color: '#ff7a30', a: 0.2 }], fg: 'web' };
  // 8 Ashwing, the Burnt Bride: the burnt wedding chapel. Tall burnt windows, a broken rose window still glowing, scorched veils
  A[8] = { tint: '#8a5a48', glow: '#ffb070', ga: 0.3, lit: '#e09a60',
    far(g, W, F) { for (const wx of [80, 180, W - 180, W - 80]) glowWin(g, wx, 70, 34, 120, '#1e1410', '#0c0806', '#ff7a30', 1, 1); for (let r = 30; r > 0; r -= 1) arch(g, W / 2, 60 + 30 - r, r * 2, r * 2 > 1 ? 1 : 1, r % 6 < 2 ? '#2a1a12' : r > 20 ? '#ff9a50' : '#d05a20');
      for (let a = 0; a < 8; a++) stroke(g, [[W / 2, 90], [W / 2 + Math.cos(a * Math.PI / 4) * 30, 90 + Math.sin(a * Math.PI / 4) * 30]], 2, 1, '#2a1a12'); },
    mid(g, W, F) { for (const vx of [130, W - 130]) { P(g, vx - 18, 36, 36, 3, '#3a2a22'); for (let k = 0; k < 9; k++) P(g, vx - 16 + k * 4, 39, 3, 40 + hs(k, vx, 2) * 60, k % 2 ? '#8a7a70' : '#6a5a52'); P(g, vx - 16, 110, 36, 6, '#1a100c'); } },
    lights: W => [{ x: W / 2, y: 90, r: 100, color: '#ff8a40', a: 0.35, flicker: 0.08 }], fg: 'drape' };
  // 9 The Hollow Harvest: a granary at the end of the year. Plank walls, a round window with a harvest moon, sheaves, hanging sickles
  A[9] = { tint: '#8a7048', glow: '#ffc070', ga: 0.3, lit: '#d0a860',
    far(g, W, F) { for (let x = 0; x < W; x += 12) { P(g, x, 32, 1, F - 32, '#1e160c'); if (hs(x, 1, 3) > 0.6) P(g, x + 4, 40 + hs(x, 2, 3) * 150, 2, 2, '#1e160c'); }
      for (const by of [100, 170]) P(g, 0, by, W, 5, '#2a1e10'); arch(g, W / 2, 50, 60, 60, '#2a1e10'); arch(g, W / 2, 54, 52, 52, '#ffb050'); arch(g, W / 2 + 6, 58, 40, 44, '#e08a30'); P(g, W / 2 - 1, 52, 2, 56, '#2a1e10'); P(g, W / 2 - 28, 79, 56, 2, '#2a1e10'); },
    mid(g, W, F) { for (const sx of [60, 120, W - 120, W - 60]) { for (let k = -8; k <= 8; k += 2) stroke(g, [[sx, F], [sx + k * 0.6, F - 40 - Math.abs(k)]], 2, 1, '#6a5a2a'); P(g, sx - 6, F - 22, 12, 3, '#2a1e10'); }
      for (const kx of [200, W - 200]) { stroke(g, [[kx, 32], [kx, 70]], 1, 1, '#2a1e10'); stroke(g, [[kx, 70], [kx + 8, 72], [kx + 12, 80], [kx + 10, 88]], 2, 1, '#8a8a80'); } },
    lights: W => [{ x: W / 2, y: 80, r: 110, color: '#ffa040', a: 0.32 }], fg: 'drape' };
  // 10 Rotgullet: a rotten grove underground. Dead trunks behind, moss hanging from the roof, bile pooled in the hollows
  A[10] = { tint: '#6a7048', glow: '#b8e050', ga: 0.26, lit: '#a0c050',
    far(g, W, F) { for (const tx of [50, 150, W - 150, W - 50, W / 2 - 200, W / 2 + 200]) { stroke(g, [[tx, F], [tx + 4, F - 80], [tx - 6, F - 150], [tx + 2, 32]], 20, 10, '#1a1c10'); stroke(g, [[tx, F - 110], [tx + 30, F - 140]], 5, 2, '#1a1c10'); } },
    mid(g, W, F) { for (let x = 20; x < W; x += 9) { const h = 10 + hs(x, 3, 8) * 50; for (let y = 32; y < 32 + h; y += 2) P(g, x + Math.round(Math.sin(y / 6 + x) * 1.2), y, 2, 2, y > 32 + h - 6 ? '#5a6a2a' : '#2a3018'); }
      for (const px of [140, W - 140]) { P(g, px - 24, F - 4, 48, 4, '#6a8a20'); P(g, px - 16, F - 5, 32, 1, '#c0e050'); } },
    lights: W => [140, W - 140].map(x => ({ x, y: 230, r: 60, color: '#a8d040', a: 0.35, flicker: 0.06 })), fg: 'roots' };
  // 11 The Thornbound Knight: a knight's chapel taken by the bramble. Hanging banners, thorn vines over the stone
  A[11] = { tint: '#6a6a58', glow: '#e8d080', ga: 0.3, lit: '#c8b870',
    far(g, W, F) { for (const ax of [90, 210, W - 210, W - 90]) frame(g, ax, 60, 60, F - 60, '#20201a', '#0e0e0a', 1);
      for (let k = 0; k < 7; k++) { const pts = []; for (let x = 0; x <= W; x += 24) pts.push([x, 50 + k * 26 + Math.sin(x / 40 + k) * 12]); stroke(g, pts, 2, 2, '#1a2014'); for (const p of pts) P(g, p[0] + 4, p[1] - 3, 1, 3, '#2a3020'); } },
    mid(g, W, F) { for (const bx of [150, W - 150]) { P(g, bx - 14, 40, 28, 3, '#3a2a1a'); P(g, bx - 12, 43, 24, 70, '#5a2020'); for (let k = 0; k < 3; k++) P(g, bx - 12 + k * 8, 113, 8, 6 - k * 2, '#5a2020'); P(g, bx - 4, 60, 8, 12, '#c8a850'); P(g, bx - 1, 56, 2, 20, '#c8a850'); } },
    lights: W => [{ x: W / 2, y: 120, r: 100, color: '#e0c070', a: 0.25 }], fg: 'thorns' };
  // 12 The Frostbitten Carrion: an ice cliff where the scavengers roost. Ledges of rime with old bones, a pale crack of sky above
  A[12] = { tint: '#62748a', glow: '#b8d8f0', ga: 0.3, lit: '#b0d0e8',
    far(g, W, F) { stroke(g, [[W / 2 - 40, 32], [W / 2 - 20, 60], [W / 2 + 4, 80], [W / 2 + 30, 100]], 8, 2, '#8aa8c8'); for (let k = 0; k < 5; k++) { const y = 70 + k * 34; for (let x = 0; x < W; x += 4) P(g, x, y + Math.round(Math.sin(x / 23 + k * 2) * 6), 4, 3, '#1a2430'); } },
    mid(g, W, F) { for (const [lx, ly] of [[90, 100], [W - 90, 130], [W / 2 + 120, 80]]) { P(g, lx - 30, ly, 60, 5, '#2a3848'); P(g, lx - 30, ly, 60, 1, '#c0dcf0'); icicles(g, lx - 28, lx + 28, ly + 5, '#6a90b0', '#d0ecff', 5);
        for (let k = 0; k < 3; k++) { P(g, lx - 20 + k * 14, ly - 3, 6, 2, '#b0a890'); P(g, lx - 21 + k * 14, ly - 4, 2, 4, '#b0a890'); } } },
    lights: W => [{ x: W / 2, y: 60, r: 110, color: '#a8d0ff', a: 0.3 }], fg: 'ice' };
  // 13 The Glacier Colossus: the face of the glacier it was frozen in. Blue crevasses, the broken shackle that held it
  A[13] = { tint: '#58809c', glow: '#90d8ff', ga: 0.32, lit: '#a8e0ff',
    far(g, W, F) { for (let x = 0; x < W; x += 6) { const h = 20 + hs(x >> 3, 1, 9) * 30; P(g, x, 32, 6, h, '#2a4a64'); P(g, x, 32 + h, 6, 2, '#6aa0c8'); }
      for (const cx of [100, 250, 340, W - 90]) stroke(g, [[cx, 60], [cx + 8, 110], [cx - 4, 160], [cx + 6, F]], 6, 2, '#0e1a26'); },
    mid(g, W, F) { for (const sx of [W / 2 - 110, W / 2 + 110]) { P(g, sx - 6, 70, 12, 8, '#1a2028'); P(g, sx - 4, 72, 8, 4, '#0a0e12'); chain(g, sx, 78, 140, '#2a3440', '#5a6a7a'); P(g, sx - 3, 140, 6, 3, '#2a3440'); } },
    lights: W => [{ x: W / 2, y: 120, r: 120, color: '#80d0ff', a: 0.3 }], fg: 'ice' };
  // 14 The Shiver Matriarch: her nest. The mirrors on the back wall are hers, so the wall stays quiet: frost and old silk at the edges
  A[14] = { tint: '#5a6a80', glow: '#c0dcf8', ga: 0.26, lit: '#b0d0f0',
    far(g, W, F) { for (let k = 0; k < 40; k++) { const x = hs(k, 1, 4) * W, y = 40 + hs(k, 2, 4) * (F - 60); if (Math.abs(x - W / 2) < 200 && y < 150) continue; P(g, x, y, 1, 3, '#8aa8c8'); P(g, x - 1, y + 1, 3, 1, '#8aa8c8'); } },
    mid(g, W, F) { web(g, 16, 34, 110, 0, Math.PI / 2, '#7a90a8'); web(g, W - 16, 34, 110, Math.PI / 2, Math.PI, '#7a90a8'); icicles(g, 16, W - 16, 32, '#4a6a88', '#c8e0f8', 4); },
    lights: W => [{ x: W / 2, y: 140, r: 120, color: '#b0d0ff', a: 0.22 }], fg: 'web' };
  // 15 The Cinder King: the throne hall. Great banners of the burnt house, pillars with braziers, a high window full of ash
  A[15] = { tint: '#7a4a3a', glow: '#ff8050', ga: 0.32, lit: '#e07a50',
    far(g, W, F) { glowWin(g, W / 2, 40, 80, 120, '#1e100c', '#0c0604', '#a03a1a', 1, 1); for (let k = 0; k < 14; k++) P(g, W / 2 - 34 + hs(k, 1, 5) * 68, 50 + hs(k, 2, 5) * 100, 1, 1, '#ffb070'); },
    mid(g, W, F) { for (const px of [100, W - 116]) { pillar(g, px, 16, 32, F, '#1a100c', '#7a3a22', px < W / 2 ? 1 : -1); P(g, px - 2, 150, 20, 4, '#2a1a12'); P(g, px + 2, 144, 12, 6, '#ff7a30'); P(g, px + 5, 140, 6, 4, '#ffd070'); }
      for (const bx of [170, W - 170]) { P(g, bx - 16, 36, 32, 3, '#2a1a12'); P(g, bx - 14, 39, 28, 110, '#4a1010'); for (let k = 0; k < 2; k++) P(g, bx - 14 + k * 14, 149, 14, 8 - k * 4, '#4a1010'); P(g, bx - 8, 70, 16, 4, '#c89040'); for (let k = -1; k <= 1; k++) P(g, bx + k * 6 - 1, 62, 2, 8, '#c89040'); } },
    lights: W => [108, W - 108].map(x => ({ x, y: 144, r: 70, color: '#ff8030', a: 0.45, flicker: 0.12 })), fg: 'drape' };
  // 16 The Furnace Knell: inside the bell tower, over the furnace that cast it. Timber beams high up, slit windows, heat from below
  A[16] = { tint: '#7a4a32', glow: '#ff7a30', ga: 0.3, lit: '#e08040',
    far(g, W, F) { for (const sx of [60, 160, W - 160, W - 60]) glowWin(g, sx, 60, 12, 70, '#1e120c', '#0a0604', '#6a2a14', 0, 1);
      const gr = g.createLinearGradient(0, F - 60, 0, F); gr.addColorStop(0, 'rgba(255,100,30,0)'); gr.addColorStop(1, 'rgba(255,110,30,0.55)'); g.fillStyle = gr; g.fillRect(0, F - 60, W, 60); },
    mid(g, W, F) { P(g, 0, 40, W, 6, '#24140c'); P(g, 0, 40, W, 1, '#6a3a20'); for (const s of [-1, 1]) stroke(g, [[W / 2 + s * 40, 46], [W / 2 + s * 220, 120]], 5, 5, '#24140c'); for (const px of [30, W - 46]) pillar(g, px, 16, 32, F, '#1e100a', '#6a3a20', px < W / 2 ? 1 : -1); },
    lights: W => [{ x: W / 2, y: 236, r: 140, color: '#ff6a20', a: 0.35, flicker: 0.08 }], fg: 'chains' };
  // 17 The Veiled Cantor: a nave hung with veils. Tall dim windows, racks of candles, long cloths. Kept neutral so her four bells' colours stay the loudest thing
  A[17] = { tint: '#6a5a60', glow: '#ffc090', ga: 0.26, lit: '#d0a888',
    far(g, W, F) { for (const wx of [60, 160, W - 160, W - 60]) glowWin(g, wx, 50, 30, 120, '#1a1416', '#0a0809', '#5a4a52', 1, 1); },
    mid(g, W, F) { for (let k = 0; k < 6; k++) { const x = 40 + k * 100; for (let y = 36; y < 150; y++) P(g, x + Math.round(Math.sin(y / 14 + k) * 2), y, 18, 1, y % 7 ? '#3a3036' : '#4a3e44'); }
      for (const cx of [110, W - 110]) { P(g, cx - 20, F - 30, 40, 3, '#2a2024'); for (let k = -16; k <= 16; k += 6) { P(g, cx + k, F - 36 - (k % 12 ? 0 : 3), 2, 6 + (k % 12 ? 0 : 3), '#d8ccb0'); P(g, cx + k, F - 38 - (k % 12 ? 0 : 3), 2, 2, '#ffc060'); } P(g, cx - 1, F - 27, 2, 27, '#2a2024'); } },
    lights: W => [110, W - 110].map(x => ({ x, y: 200, r: 60, color: '#ffb060', a: 0.35, flicker: 0.1 })), fg: 'drape' };
  // 18 The First Fallen: where the first lantern-bearer fell. A broken shrine, the great lantern statue cracked open, grave lamps, all of them out
  A[18] = { tint: '#5a5870', glow: '#c8b8ff', ga: 0.14, lit: '#8a84b0',
    far(g, W, F) { frame(g, W / 2, 50, 150, F - 50, '#16141e', '#0a090e', 1); hood(g, W / 2, 80, 4, '#1e1c28', null); P(g, W / 2 + 22, 130, 8, 50, '#1e1c28'); P(g, W / 2 + 18, 180, 16, 20, '#1e1c28'); P(g, W / 2 + 20, 184, 12, 12, '#0a090e'); stroke(g, [[W / 2 + 22, 186], [W / 2 + 30, 194]], 1, 1, '#4a4660'); },
    mid(g, W, F) { for (const gx of [60, 120, 180, W - 180, W - 120, W - 60]) { arch(g, gx, F - 26, 16, 26, '#1a1822'); P(g, gx - 8, F - 26, 1, 26, '#4a4660'); P(g, gx - 2, F - 36, 5, 7, '#24222e'); P(g, gx - 1, F - 35, 3, 4, '#0c0b10'); } },
    lights: W => [], fg: 'chains' };

  // ---------- the back wall ----------
  const glowCanvas = (W, H, x0, y0, r, col) => { const { c, x } = makeCanvas(W, H), gr = x.createRadialGradient(x0, y0, 0, x0, y0, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); return c; };
  const prevWall = renderBackWall;
  renderBackWall = function (room) {
    const c = prevWall.apply(this, arguments), T = room.kind === 'boss' ? A[room.dIndex] : null; if (!T) return c;
    const g = c.getContext('2d'), W = c.width, H = c.height, F = (room.h - 3) * TS;
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = T.tint; g.fillRect(0, 0, W, H); g.restore();          // the wall's own colour
    g.save(); g.globalAlpha = 0.75; T.far(g, W, F); g.restore();                                                               // far layer, softened
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = T.ga; g.drawImage(glowCanvas(W, H, W / 2, F - 70, W * 0.55, T.glow), 0, 0); g.restore(); // the back-light
    T.mid(g, W, F);                                                                                                            // landmarks
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.16; const m = g.createLinearGradient(0, F - 26, 0, F); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, T.glow); g.fillStyle = m; g.fillRect(0, F - 26, W, 26); g.restore(); // ground mist
    // the back-light also lights the fight, and the landmarks that give off light (windows, furnaces, braziers) cast it
    room.lights.push({ x: W / 2, y: F - 80, r: 230, color: T.glow, a: T.ga * 0.8 }); for (const l of T.lights(W)) room.lights.push(l);
    return c;
  };

  // ---------- a lit edge along every floor and ledge top ----------
  const prevRoom = renderRoom;
  renderRoom = function (room) {
    const c = prevRoom.apply(this, arguments), T = room.kind === 'boss' ? A[room.dIndex] : null; if (!T || !c || !c.getContext) return c;
    const g = c.getContext('2d'); g.fillStyle = T.lit;
    for (let ty = 1; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) { const t = room.tiles[ty * room.w + tx], above = room.tiles[(ty - 1) * room.w + tx];
      if (isSolidT(t) && !isSolidT(above)) { g.globalAlpha = 0.55; g.fillRect(tx * TS, ty * TS, TS, 1); g.globalAlpha = 0.2; g.fillRect(tx * TS, ty * TS + 1, TS, 1); } }
    g.globalAlpha = 1; return c;
  };

  // ---------- foreground: dark pieces hanging into the top corners, a little ahead of the room ----------
  const fgCache = new Map();
  const fgPiece = (kind, side, T) => { const key = kind + side; if (fgCache.has(key)) return fgCache.get(key);
    const { c, x: g } = makeCanvas(70, 120), d = '#050407', rim = mix(T.lit, '#000000', 0.45), X = side < 0 ? 0 : 70, s = side < 0 ? 1 : -1, at = v => (side < 0 ? v : 70 - v);
    P(g, 0, 0, 70, 10, d);
    if (kind === 'chains') { for (const [v, l] of [[10, 100], [24, 70], [40, 46]]) { chain(g, at(v), 10, l, d, rim); P(g, at(v) - 3, l, 7, 4, d); } }
    else if (kind === 'roots') { stroke(g, [[at(0), 6], [at(20), 30], [at(14), 60], [at(26), 100]], 10, 2, d); stroke(g, [[at(30), 6], [at(42), 28], [at(36), 50]], 6, 1, d); P(g, at(20), 30, 1, 20, rim); }
    else if (kind === 'ice') { for (let v = 0; v < 60; v += 7) { const h = 20 + hs(v, side, 3) * (70 - v); for (let k = 0; k < h; k++) P(g, at(v) - (2 - k * 4 / h), 10 + k, Math.max(1, 5 - k * 5 / h), 1, d); P(g, at(v), 12, 1, h * 0.6, rim); } }
    else if (kind === 'web') { web(g, X, 0, 66, side < 0 ? 0 : Math.PI / 2, side < 0 ? Math.PI / 2 : Math.PI, d); }
    else if (kind === 'thorns') { stroke(g, [[at(0), 8], [at(26), 40], [at(16), 76], [at(30), 110]], 5, 2, d); for (let k = 0; k < 8; k++) { const v = 4 + k * 3.5, y = 14 + k * 12; P(g, at(v + 4), y, 4 * s, 1, d); } }
    else { for (let v = 0; v < 54; v += 9) { const l = 50 + hs(v, side, 2) * 50; for (let y = 10; y < l; y++) P(g, at(v) + Math.round(Math.sin(y / 9 + v) * 1.5) - (side < 0 ? 0 : 9), y, 9, 1, d); P(g, at(v) + (side < 0 ? 8 : -9), 10, 1, l - 14, rim); } }
    fgCache.set(key, c); return c; };
  const prevVig = drawVignette;
  drawVignette = function (ctx) {
    const r = G.room, T = r && r.kind === 'boss' ? A[r.dIndex] : null;
    if (T && T.fg) { if (fgCache.room !== r) { fgCache.clear(); fgCache.room = r; }
      const cx = Math.round(G.cam.x + G.cam.sx), cy = Math.round(G.cam.y + G.cam.sy), W = r.w * TS, par = 0.15;
      const L = fgPiece(T.fg, -1, T), Rt = fgPiece(T.fg, 1, T), y = Math.round(-cy * 1.15);
      ctx.drawImage(L, Math.round(-cx - (cx) * par), y); ctx.drawImage(Rt, Math.round(W - 70 - cx + (W - G.vw - cx) * par), y); }
    return prevVig.apply(this, arguments);
  };
  window.ARENA_OVERHAUL = A;
}
