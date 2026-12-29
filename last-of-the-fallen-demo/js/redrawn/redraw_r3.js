// Round three for Last of the Fallen: Gravefox, Mire Jelly and Cairn Warden drawn again (18x20, 3 frames, the art2.js ghost trail),
// and the Shade drawn again in enemy_art4.js's style (26x36, 4 frames). Runs after redraw_familiars.js and redraw_enemies.js.
{
const REDO = new Set(['kit', 'jelly', 'cairn']), prevFam = familiarSprites, cache3 = new Map();
const GOLD = '#d8b36a', MOSS = '#6fa865', MOSS_L = '#a6d48a';
familiarSprites = function (type) {
  if (!REDO.has(type)) return prevFam(type);
  let s = cache3.get(type); if (s) return s;
  const c = FAMILIARS[type].color, dk = shade(c, -0.55), md = shade(c, -0.3), lt = shade(c, 0.35), pale = mix(c, '#f4f0ff', 0.75), SOCK = '#0c0a14', GLOW = mix(c, '#ffffff', 0.6);
  const lit = (L, M, D) => (x, y, dx, dy) => (dx * 0.7 + dy) < -0.55 ? L : (dy > 0.5 || dx * 0.5 + dy > 0.65) ? D : M;
  s = [];
  for (let f = 0; f < 3; f++) {
    const g = new PG(18, 20), b = f === 1 ? -1 : 0, w = f;
    if (type === 'kit') { // a lean ghost fox at a trot, still hunting; its tail streams out behind and burns away into pale fire
      const R = lit(lt, c, md), st = [0, 1, -1][w];
      for (let k = 0; k < 6; k++) { const x = 6 - k, y = 9 + b - Math.floor(k / 2) + Math.round(Math.sin(k * 0.9 + f * 2) * 0.8); g.ell(x, y, k < 4 ? 1.5 : 1, k < 4 ? 1.5 : 1, k < 3 ? c : k < 5 ? lt : pale); }
      g.set(0, 5 + b + (f % 2), GLOW); g.set(1, 6 + b, pale);
      for (const [lx, o, far] of [[6, st, 1], [8, -st, 0], [11, -st, 1], [13, st, 0]]) { g.line(lx, 12 + b, lx + o, 15 + b, far ? md : c); g.set(lx + o, 16 + b, far ? dk : md); }
      g.ell(9, 10 + b, 4.5, 2, c, R); g.rect(7, 12 + b, 5, 1, pale);
      g.ell(13, 7 + b, 2, 2, c, R); g.poly([[14, 6 + b], [17, 8 + b], [14, 9 + b]], c, (x, y) => (y > 7 + b ? pale : c)); g.set(17, 8 + b, SOCK);
      g.poly([[12, 6 + b], [12, 2 + b], [13, 5 + b]], c); g.set(12, 4 + b, dk); g.poly([[14, 5 + b], [15, 2 + b], [15, 6 + b]], lt);
      g.set(13, 7 + b, SOCK); g.set(14, 7 + b, GLOW); g.set(12, 9 + b, pale); g.set(12, 10 + b, pale); g.set(11, 10 + b, dk); g.set(11, 11 + b, GOLD);
    } else if (type === 'jelly') { // a low bog jelly with the heart it swallowed still beating inside; a lily pad and a reed growing out of it
      const pulse = w === 1 ? 1 : 0, cy = 12 + b;
      g.ell(9, cy, 7, 4.5, c, (x, y, dx, dy) => (dy < -0.6 && dx < 0.3) ? pale : (dx * 0.7 + dy) < -0.35 ? lt : dy > 0.55 ? dk : c);
      const hc = cy - 1, H1 = '#c8304a', H0 = '#801828'; for (const [x, y] of [[8, 0], [10, 0], [7, 1], [8, 1], [9, 1], [10, 1], [11, 1], [8, 2], [9, 2], [10, 2], [9, 3]]) g.set(x, hc + y, y > 1 ? H0 : H1); g.set(8, hc, '#ff8090');
      if (pulse) for (const [x, y] of [[7, 0], [11, 0], [6, 1], [12, 1], [9, 4]]) g.set(x, hc + y, H0);
      g.ell(5, cy - 4, 3, 1, '#4a8a3a', (x) => (x === 7 ? null : x < 5 ? '#6aaa4a' : '#4a8a3a')); g.set(4, cy - 5, '#f4c8dc'); g.set(5, cy - 5, '#ffffff');
      g.line(13, cy - 4, 14, cy - 9, '#8a7a40'); g.rect(14, cy - 11, 1, 2, '#6a4a2a');
      g.rect(5, cy - 2, 2, 2, SOCK); g.set(6, cy - 2, GLOW); g.rect(12, cy - 2, 2, 2, SOCK); g.set(13, cy - 2, GLOW);
      for (const x of [4, 8, 11, 14]) g.set(x, cy + 5 + ((f + x) % 2), md);
    } else { // cairn: grave slabs balanced one on another, a little stone cross for a head with a light at its heart; pebbles for hands
      const sw = [0, 1, 0][w], R = { l: lt, m: c, d: md };
      const slab = (x, y, wd, ht) => { g.rect(x, y, wd, ht, R.m); g.rect(x, y, wd, 1, R.l); g.rect(x, y + ht - 1, wd, 1, R.d); g.rect(x + wd - 1, y + 1, 1, ht - 1, R.d); g.set(x, y, null); g.set(x + wd - 1, y, null); };
      slab(3, 14 + b, 12, 3); slab(5 + sw, 11 + b, 9, 3); slab(4 - sw, 8 + b, 10, 3);
      g.set(6, 15 + b, md); g.set(11, 15 + b, md); g.set(9, 12 + b + 0, md); g.set(7 - sw, 9 + b, md); // worn letters
      g.set(3, 14 + b, MOSS); g.set(4, 13 + b + 1, MOSS_L); g.set(13 - sw, 8 + b, MOSS);
      const hx = 9 + sw; g.rect(hx - 1, 0 + b + 1, 3, 7, c); g.rect(hx - 3, 2 + b, 7, 2, c); g.rect(hx - 1, 1 + b, 1, 6, lt); g.rect(hx - 3, 2 + b, 7, 1, lt);
      for (const [x, y] of [[hx - 2, 1], [hx + 2, 1], [hx - 2, 4], [hx + 2, 4]]) g.set(x, y + b, md);
      g.set(hx - 1, 3 + b, SOCK); g.set(hx, 3 + b, GLOW); g.set(hx + 1, 3 + b, SOCK);
      g.rect(1, 10 + b + sw, 2, 2, c); g.set(1, 10 + b + sw, lt); g.rect(15, 10 + b - sw, 2, 2, c); g.set(15, 10 + b - sw, lt);
      g.set(13, 13 + b, '#e8dcc0'); g.set(13, 12 + b, ['#ffc870', '#ffe090', '#ffb050'][f]);
    }
    g.outline(OUTLINE); const cv = g.toCanvas(), x = cv.getContext('2d');
    for (let k = 0; k < 6; k++) { const yy = 14 + k + b, wd = Math.max(1, 5 - k), xx = 9 - Math.floor(wd / 2) + Math.round(Math.sin(f * 2 + k * 0.9) * 1.3); x.globalAlpha = 0.5 - k * 0.07; x.fillStyle = k % 2 ? md : lt; x.fillRect(xx, yy, wd, 1); }
    x.globalAlpha = 1; s.push({ c: cv, flash: whiteFlash(cv) });
  }
  cache3.set(type, s); return s;
};

// ---------- shade: a living shadow, the shape of a person cast from no one, stretching its long arm toward your light ----------
const EYE = '#fff2c0', R3 = c => [shade(c, -0.36), c, shade(c, 0.24)];
EN3.shade = { n: 4, native: 1, draw({ pal, f, a }) {
  const g = new PG(26, 36), D = R3('#241a3a'), POOL = '#140e22', RIM = '#7a66c0', w = [0, 1, 0, -1][f], fl = [0, 1, 0, -1][a];
  g.ell(12, 34, 10, 1.5, POOL); // the shadow it casts on the floor, where its feet melt into it
  g.line(10, 22, 8 - w, 33, D[0]); g.line(11, 22, 9 - w, 33, D[0]); g.line(14, 22, 16 + w, 33, D[1]); g.line(15, 22, 17 + w, 33, D[1]);
  g.line(10, 12, 5 - w, 23, D[0]); g.line(10, 13, 6 - w, 24, D[0]); for (const [dx, dy] of [[-1, 2], [0, 3], [1, 2]]) g.line(5 - w, 23, 5 - w + dx, 23 + dy, D[0]);
  g.poly([[9, 10], [16, 10], [18, 23], [8, 23]], D[1], (x, y) => (x < 10 + (y - 10) * -0.1 ? D[0] : D[1]));
  g.rect(12, 9, 3, 2, D[1]); g.ell(13, 6, 3.5, 4, D[1], (x, y, dx) => (dx < -0.4 ? D[0] : D[1]));
  for (let y = 4; y <= 30; y += 3) { const ex = y < 10 ? 9 : y < 23 ? 8 - Math.round((y - 10) * 0.05) : 7; g.line(ex, y, ex - 2 - ((y + a) % 3), y + 1 + (fl > 0 ? 1 : 0), D[0]); } // its far edge frays away from the light
  const hy = 15 + w; g.line(16, 12, 22, hy, D[1]); g.line(16, 13, 22, hy + 1, D[1]);
  for (const [dx, dy] of [[2, -2], [3, -1], [3, 1], [2, 2]]) g.line(22, hy, 22 + dx, hy + dy, D[2]);
  for (let y = 0; y < 34; y++) { let rx = -1; for (let x = 25; x >= 0; x--) if (g.get(x, y) && g.get(x, y) !== POOL) { rx = x; break; } if (rx > 0 && y > 2) g.set(rx, y, RIM); } // a rim of your lantern's light down its near side
  for (const ex of [12, 15]) { g.set(ex, 5 + (a & 1 ? 1 : 0), EYE); g.set(ex, 6, EYE); }
  for (const [x, y] of [[12, 8], [13, 9], [14, 9], [15, 9], [16, 8]]) g.set(x, y, D[2]);
  return g;
} };
}
