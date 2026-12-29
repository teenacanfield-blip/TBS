// Round four for Last of the Fallen: Mire Jelly and Cairn Warden drawn again as bold, chunky icons like the kept familiars (18x20, 3 frames,
// the art2.js ghost trail), and the Shade drawn again as a hooded wraith in enemy_art4.js's style (26x36, 4 frames). Runs after redraw_r3.js.
{
const REDO = new Set(['jelly', 'cairn']), prevFam = familiarSprites, cache4 = new Map();
const EYE = '#fff2c0', SOCK = '#0c0a14';
const lit = (L, M, D) => (x, y, dx, dy) => (dx * 0.7 + dy) < -0.5 ? L : (dy > 0.45 || dx * 0.5 + dy > 0.62) ? D : M;
familiarSprites = function (type) {
  if (!REDO.has(type)) return prevFam(type);
  let s = cache4.get(type); if (s) return s;
  const c = FAMILIARS[type].color, dk = shade(c, -0.45), md = shade(c, -0.22), lt = shade(c, 0.3), pale = mix(c, '#f4fff0', 0.7);
  s = [];
  for (let f = 0; f < 3; f++) {
    const g = new PG(18, 20), b = f === 1 ? -1 : 0;
    if (type === 'jelly') { // a round bog jelly, see-through, the heart it swallowed beating in the middle of it
      const sq = f === 1 ? 1 : 0, cy = 10 + b;
      g.ell(9, cy, 7 - sq, 7 + sq, md, (x, y, dx, dy) => (dx * dx + dy * dy > 0.62 ? (dx * 0.7 + dy < -0.3 ? lt : dy > 0.4 ? dk : c) : md)); // a rim of jelly round a darker, clearer middle
      g.rect(3, cy + 5, 12, 2, md); g.rect(3, cy + 6, 12, 1, dk); for (const [x, h] of [[4, 2 + f % 2], [8, 1], [12, 2 + (f + 1) % 2]]) { g.rect(x, cy + 7, 2, h, c); g.set(x, cy + 7 + h - 1, dk); } // a flat, dripping foot
      g.rect(4, cy - 2, 1, 2, pale); g.set(5, cy - 7, pale); g.set(6, cy - 7, '#ffffff'); // the shine
      const big = f === 1, hx = 9, hy = cy + 1; // the heart: two lobes and a point, a dark ring round it, veins running out into the jelly
      const HT = big ? ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'] : ['.XX.XX.', '.XXXXX.', '..XXX..', '...X...'];
      const h0 = hy - (big ? 2 : 1); HT.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'X') g.set(hx - 3 + i, h0 + j, j < (big ? 2 : 1) ? '#e04058' : j < (big ? 4 : 2) ? '#c02840' : '#801828'); }));
      for (let j = -1; j <= HT.length; j++) for (let i = -4; i <= 4; i++) { const x = hx + i, y = h0 + j; if (g.get(x, y) === md && [[1,0],[-1,0],[0,1],[0,-1]].some(([u, v]) => { const q = g.get(x + u, y + v); return q && q.startsWith('#') && ['#e04058', '#c02840', '#801828'].includes(q); })) g.set(x, y, dk); }
      g.set(hx - 2, h0, '#ff9aac'); g.line(hx - 4, h0 + 1, hx - 6, h0 + 3, dk); g.line(hx + 4, h0 + 1, hx + 6, h0 + 2, dk);
      for (const ex of [5, 11]) { g.rect(ex, cy - 5, 2, 2, SOCK); g.set(ex + 1, cy - 5, EYE); } // two dark eyes with a glint
      g.set(8, cy - 8 - (f === 2 ? 1 : 0), lt); // a bubble rising off the top
    } else { // cairn: a little stone golem, a grave marker set into its chest for a face, a candle on its head
      const S = [shade(c, -0.38), c, shade(c, 0.22)], R = lit(S[2], S[1], S[0]), sw = [0, 1, 0][f];
      g.ell(5, 17 + b * 0, 2, 1.5, S[1], R); g.ell(12, 17, 2, 1.5, S[1], R); // pebble feet
      g.ell(9, 11 + b, 6, 6, S[1], R); // the boulder body
      g.ell(1 + 0, 11 + b + sw, 1.5, 2, S[1], R); g.ell(16, 11 + b - sw, 1.5, 2, S[1], R); // two floating stones for hands
      const M = ['#8a8478', '#d8d0c0', '#f0ebe0']; g.poly([[6, 9 + b], [12, 9 + b], [12, 15 + b], [6, 15 + b]], M[1], (x, y) => (x === 6 ? M[2] : x === 12 ? M[0] : M[1])); g.rect(7, 7 + b, 5, 2, M[1]); g.rect(8, 6 + b, 3, 1, M[2]); g.set(7, 7 + b, M[2]); g.set(7, 8 + b, M[2]); g.set(11, 8 + b, M[0]); // the grave marker, arched
      g.set(7, 9 + b, SOCK); g.set(7, 10 + b, EYE); g.set(10, 9 + b, SOCK); g.set(10, 10 + b, EYE); g.rect(8, 12 + b, 2, 1, M[0]); g.rect(7, 13 + b, 4, 1, M[0]); // eyes and worn letters
      g.set(4, 6 + b, '#6fa865'); g.set(5, 5 + b, '#a6d48a'); g.set(13, 7 + b, '#6fa865'); g.set(14, 8 + b, '#a6d48a'); g.set(3, 13 + b, '#6fa865'); // moss
      g.rect(9, 3 + b, 2, 3, '#e8dcc0'); g.set(10, 3 + b, '#c8bca0'); g.set(9, 2 + b, '#3a2a20'); g.set(9, 1 + b, ['#ffc870', '#ffe090', '#ffb050'][f]); if (f !== 1) g.set(9, 0 + b + 1 - 1, '#fff4c0'); // the candle
    }
    g.outline(OUTLINE); const cv = g.toCanvas(), x = cv.getContext('2d');
    for (let k = 0; k < 6; k++) { const yy = 14 + k + b, wd = Math.max(1, 5 - k), xx = 9 - Math.floor(wd / 2) + Math.round(Math.sin(f * 2 + k * 0.9) * 1.3); x.globalAlpha = 0.5 - k * 0.07; x.fillStyle = k % 2 ? md : lt; x.fillRect(xx, yy, wd, 1); }
    x.globalAlpha = 1; s.push({ c: cv, flash: whiteFlash(cv) });
  }
  cache4.set(type, s); return s;
};

// ---------- shade: a hooded wraith with no legs, its robe fraying into smoke, reaching with long pale hands ----------
const EYE2 = '#fff2c0', VOID = '#120f18', R3 = c => [shade(c, -0.36), c, shade(c, 0.24)];
const litE = R => (x, y, dx, dy) => (dx * 0.7 + dy) < -0.5 ? R[2] : (dy > 0.45 || dx * 0.5 + dy > 0.62) ? R[0] : R[1];
EN3.shade = { n: 4, native: 1, draw({ pal, f, a }) {
  const g = new PG(26, 36), Rb = R3('#4e4670'), Hd = ['#cdc6dc', '#9a92b4'], bob = [0, -1, -1, 0][a & 3], reach = f === 2 || f === 3, w = [0, 1, 0, -1][a & 3];
  const top = 5 + bob, hx = 12, hy = top + 5;
  // the robe, narrowing into smoky tatters where its legs should be
  const pts = [[hx - 4, top + 8], [hx + 5, top + 8], [hx + 7, top + 18], [hx + 4, top + 24]];
  for (let k = 0; k < 4; k++) pts.push([hx + 3 - k * 3, top + 26 + ((k + a) % 2) * 3 + (k === 1 ? 2 : 0)], [hx + 2 - k * 3, top + 22 + (k & 1)]);
  pts.push([hx - 8, top + 20], [hx - 6, top + 12]);
  g.poly(pts, Rb[1], (x, y) => (x < hx - 3 - (y - top) * 0.05 ? Rb[2] : x > hx + 3 ? Rb[0] : Rb[1]));
  for (let k = 0; k < 3; k++) { const x = hx - 6 + k * 4 + w, y = top + 29 + ((k + a) % 3); g.set(x, y, Rb[0]); g.set(x + 1, y + 2, shade(Rb[0], -0.2)); } // smoke trailing off the tatters
  g.line(hx + 1, top + 10, hx, top + 22, Rb[0]); g.line(hx - 3, top + 12, hx - 5, top + 20, Rb[0]); // folds
  // the far arm, a sleeve hanging
  g.line(hx - 3, top + 10, hx - 7, top + 17, Rb[0]); g.line(hx - 4, top + 10, hx - 8, top + 17, Rb[0]); g.set(hx - 8, top + 18, Hd[1]); g.set(hx - 7, top + 18, Hd[1]);
  // the hood, drooping forward, a black face and two cream eyes
  g.ell(hx, hy, 5.5, 5.5, Rb[1], litE(Rb)); g.poly([[hx - 4, hy - 3], [hx - 9, hy - 6 + w], [hx - 5, hy]], Rb[0]);
  g.ell(hx + 2, hy + 1, 3, 3.2, VOID); g.set(hx + 1, hy, EYE2); g.set(hx + 1, hy + 1, EYE2); g.set(hx + 4, hy, EYE2); g.set(hx + 4, hy + 1, EYE2);
  g.set(hx + 5, hy - 2, Rb[2]); g.set(hx + 6, hy + 2, Rb[0]);
  // the near arm, a long sleeve and a pale, long-fingered hand, reaching when it attacks
  const [ex, ey] = reach ? [hx + 12, top + 10 + (f === 3 ? 2 : 0)] : [hx + 7, top + 16 + w];
  g.line(hx + 3, top + 9, ex - 2, ey, Rb[1]); g.line(hx + 3, top + 10, ex - 2, ey + 1, Rb[0]); g.rect(ex - 3, ey - 1, 2, 3, Rb[1]);
  g.rect(ex - 1, ey, 2, 2, Hd[0]); for (const [dx, dy] of reach ? [[2, -1], [2, 0], [2, 1], [3, 2], [1, 2]] : [[0, 2], [1, 2], [1, 3], [2, 3], [-1, 2]]) g.set(ex + dx, ey + dy, (dx + dy) & 1 ? Hd[1] : Hd[0]);
  return g;
} };
}
