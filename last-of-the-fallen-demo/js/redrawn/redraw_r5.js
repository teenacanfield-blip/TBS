// Round five familiars for Last of the Fallen: Mire Jelly and Cairn Warden as completely new designs (18x20, 3 frames, the art2.js ghost trail).
// Mire Jelly: a bog jellyfish drifting, the heart it swallowed glowing inside its bell. Cairn Warden: a little sentry of grave-stones, a fence spike for a spear.
{
const REDO = new Set(['jelly', 'cairn']), prevFam = familiarSprites, cache5 = new Map();
const EYE = '#fff2c0', SOCK = '#0c0a14';
const lit = (L, M, D) => (x, y, dx, dy) => (dx * 0.7 + dy) < -0.5 ? L : (dy > 0.45 || dx * 0.5 + dy > 0.62) ? D : M;
familiarSprites = function (type) {
  if (!REDO.has(type)) return prevFam(type);
  let s = cache5.get(type); if (s) return s;
  const c = FAMILIARS[type].color, dk = shade(c, -0.45), md = shade(c, -0.22), lt = shade(c, 0.3), pale = mix(c, '#f4fff0', 0.7);
  s = [];
  for (let f = 0; f < 3; f++) {
    const g = new PG(18, 20), b = f === 1 ? -1 : 0;
    if (type === 'jelly') {
      const pump = f === 1 ? 1 : 0, by = 6 + b; // the bell squeezes on the middle frame to push it along
      for (let k = 0; k < 5; k++) { const x0 = 4 + k * 2 + (k > 2 ? 1 : 0); for (let i = 0; i < 9 - (k & 1) * 2; i++) { const x = x0 + Math.round(Math.sin(i * 0.8 + f * 2 + k) * 1), y = by + 5 + i; g.set(x, y, i > 5 ? md : c); } } // trailing tendrils
      g.ell(9, by + 4, 3, 3, md); // the frilled mouth-arms under the bell
      g.ell(9, by + 1, 7 - pump, 5, c, (x, y, dx, dy) => (dy > 0.25 ? null : dx * dx + dy * dy > 0.6 ? (dx * 0.7 + dy < -0.3 ? lt : c) : md)); // the bell: a rim of jelly round a clearer middle
      for (let x = 3 + pump; x <= 15 - pump; x++) { g.set(x, by + 2, c); if ((x + f) % 2) g.set(x, by + 3, md); } // a scalloped rim
      for (const [dx, dy] of [[-1, 0], [1, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [-1, 2], [0, 2], [1, 2], [0, 3]]) g.set(9 + dx, by - 3 + dy, dy < 2 ? '#e04058' : '#a02038'); // the heart glowing in the bell
      if (pump) { g.set(7, by - 2, '#e04058'); g.set(11, by - 2, '#e04058'); }
      g.set(8, by - 3, '#ff9aac'); g.set(5, by - 3, pale); g.set(6, by - 4, '#ffffff'); // the shine
      g.set(5, by - 1, EYE); g.set(5, by, EYE); g.set(13, by - 1, EYE); g.set(13, by, EYE); // two small pale eyes either side of the heart
    } else {
      const S = [shade(c, -0.38), c, shade(c, 0.22)], R = lit(S[2], S[1], S[0]), sw = [0, 1, 0][f];
      g.ell(8, 17, 5, 1.5, S[0]); g.ell(8, 16, 4.5, 2, S[1], R); // the base stone
      g.ell(8, 12 + b, 4, 2.5, S[1], R); g.line(5, 12 + b, 11, 12 + b, S[0]); // the body stone
      g.set(5, 13 + b, '#6fa865'); g.set(4, 12 + b, '#a6d48a'); g.set(11, 16, '#6fa865');
      const hx = 8, hy = 6 + b; // the head: a little headstone, a slot cut across it for a visor
      g.rect(hx - 3, hy - 2, 7, 6, S[1]); g.rect(hx - 2, hy - 3, 5, 1, S[1]); g.rect(hx - 3, hy - 2, 1, 6, S[2]); g.rect(hx - 2, hy - 3, 5, 1, S[2]); g.rect(hx + 3, hy - 1, 1, 5, S[0]);
      g.rect(hx - 2, hy, 5, 2, SOCK); g.set(hx - 1, hy, EYE); g.set(hx - 1, hy + 1, EYE); g.set(hx + 2, hy, EYE); g.set(hx + 2, hy + 1, EYE);
      g.set(hx, hy - 2, S[0]); g.set(hx, hy + 3, S[0]); // a carved cross mark
      const sx = 14, sy0 = 2 + b + sw; // the spear: a spike from a grave fence, gripped by a floating pebble
      g.line(sx, sy0 + 2, sx, 18, '#3a3a44'); g.line(sx + 1, sy0 + 3, sx + 1, 17, '#5a5a66');
      g.set(sx, sy0, '#9a9aa8'); g.set(sx - 1, sy0 + 1, '#6a6a78'); g.set(sx + 1, sy0 + 1, '#6a6a78'); g.set(sx, sy0 + 1, '#c8c8d4'); g.set(sx - 1, sy0 + 2, '#5a5a66'); g.set(sx + 1, sy0 + 2, '#5a5a66');
      g.ell(sx - 1, 11 + b - sw, 1.5, 1.5, S[1], R); g.ell(2, 11 + b + sw, 1.5, 1.5, S[1], R); // two floating stones for hands
    }
    g.outline(OUTLINE); const cv = g.toCanvas(), x = cv.getContext('2d');
    for (let k = 0; k < 6; k++) { const yy = 14 + k + b, wd = Math.max(1, 5 - k), xx = 9 - Math.floor(wd / 2) + Math.round(Math.sin(f * 2 + k * 0.9) * 1.3); x.globalAlpha = 0.5 - k * 0.07; x.fillStyle = k % 2 ? md : lt; x.fillRect(xx, yy, wd, 1); }
    x.globalAlpha = 1; s.push({ c: cv, flash: whiteFlash(cv) });
  }
  cache5.set(type, s); return s;
};
}
