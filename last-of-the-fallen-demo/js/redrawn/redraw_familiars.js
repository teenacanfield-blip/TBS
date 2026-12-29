// Redrawn familiars for Last of the Fallen: same 18x20 frames, 3-frame loop, outline and ghost trail as art2.js.
// Wraps familiarSprites: the twelve redrawn kinds get new art, the rest fall through to the game's own.
{
const REDO = new Set(['moth', 'kit', 'shell', 'wisp', 'hollow', 'lamprey', 'hand', 'skull', 'jelly', 'vesper', 'cairn', 'phoenix']);
const prevFam = familiarSprites, cacheR = new Map();
const IRON = '#3a3438', IRON_L = '#6e6668', GOLD = '#d8b36a', GOLD_D = '#8a6a34', MOSS = '#6fa865', MOSS_L = '#a6d48a';
familiarSprites = function (type) {
  if (!REDO.has(type)) return prevFam(type);
  let s = cacheR.get(type); if (s) return s;
  const F = FAMILIARS[type], c = F.color, dk = shade(c, -0.55), md = shade(c, -0.3), lt = shade(c, 0.35), pale = mix(c, '#f4f0ff', 0.75);
  const SOCK = '#0c0a14', GLOW = mix(c, '#ffffff', 0.6);
  // one light from the top-left, like the rest of the game: highlight, base, shadow
  const lit = (L, M, D) => (x, y, dx, dy) => (dx * 0.7 + dy) < -0.55 ? L : (dy > 0.5 || dx * 0.5 + dy > 0.65) ? D : M;
  const sock = (g, x, y, gl = GLOW) => { g.rect(x, y, 2, 2, SOCK); g.set(x + 1, y, gl); };
  s = [];
  for (let f = 0; f < 3; f++) {
    const g = new PG(18, 20), b = f === 1 ? -1 : 0, w = f;
    let post = null;
    switch (type) {
      case 'moth': { // a pale ghost moth, front on, wings beating: veined forewings with an eyespot each, a furred body
        const wy = [-1, 0, 2][w], fur = mix(c, '#f4ecdc', 0.55);
        for (const sd of [-1, 1]) { const X = v => 9 + sd * v;
          g.poly([[X(1), 7 + b], [X(8), 2 + b + wy], [X(8), 6 + b + wy], [X(5), 10 + b], [X(1), 10 + b]], md, (x, y) => { const d = Math.abs(x - 9); return d >= 7 ? lt : (d + y) % 4 === 0 ? dk : y < 5 + b + wy * 0.5 ? lt : md; });
          g.poly([[X(1), 10 + b], [X(5), 10 + b], [X(6), 13 + b - Math.round(wy / 2)], [X(3), 15 + b], [X(1), 12 + b]], shade(md, -0.12), (x, y) => y >= 13 + b ? pale : shade(md, -0.12));
          g.set(X(5), 6 + b + Math.round(wy * 0.4), SOCK); g.set(X(4), 6 + b + Math.round(wy * 0.4), GLOW); }
        g.ell(9, 10 + b, 1, 4, fur, (x, y) => y % 2 ? pale : fur); g.ell(9, 5 + b, 2, 1.5, fur, (x, y, dx) => dx < -0.3 ? pale : fur);
        g.set(8, 5 + b, GLOW); g.set(10, 5 + b, GLOW);
        g.line(8, 4 + b, 6, 1 + b, pale); g.line(10, 4 + b, 12, 1 + b, pale); g.set(5, 1 + b, pale); g.set(13, 1 + b, pale); g.set(6, 0 + b + 1, lt); g.set(12, 0 + b + 1, lt);
        break; }
      case 'kit': { // a ghost fox, the dungeon master's hound: big brush tail curled up, pricked ears, a brass tag on its collar
        const R = lit(lt, c, md), st = [0, 1, -1][w];
        g.ell(4, 7 + b, 3, 4, c, (x, y, dx, dy) => dy < -0.45 ? pale : dx > 0.5 ? md : c); g.ell(3, 4 + b, 2, 2, pale); // tail with a pale tip
        g.ell(8, 11 + b, 5, 3, c, R); g.ell(9, 13 + b, 3, 1, pale);
        for (const [lx, o] of [[5, -st], [11, st]]) { g.rect(lx + o, 13 + b, 1, 3, md); g.rect(lx + 1 - o, 13 + b, 1, 3, dk); g.set(lx + o, 16 + b, pale); }
        g.ell(13, 8 + b, 3, 2.5, c, R); g.poly([[14, 8 + b], [17, 9 + b], [14, 11 + b]], c, (x, y) => y > 9 + b ? pale : c); g.set(17, 9 + b, SOCK);
        g.poly([[11, 7 + b], [11, 2 + b], [13, 6 + b]], c); g.set(11, 4 + b, dk); g.poly([[14, 6 + b], [15, 2 + b], [16, 6 + b]], lt);
        g.set(13, 7 + b, SOCK); g.set(14, 7 + b, GLOW); g.set(12, 10 + b, pale); g.set(13, 10 + b, pale);
        g.line(11, 10 + b, 11, 12 + b, dk); g.set(11, 13 + b, GOLD); // collar and tag
        break; }
      case 'shell': { // a tortoise carrying a little headstone on its back, moss in the cracks
        const stone = mix(c, '#c0bcb4', 0.55), stD = shade(stone, -0.35), st = w === 1 ? 1 : 0;
        g.rect(7, 1 + b, 4, 1, stone); g.rect(6, 2 + b, 6, 5, stone); g.rect(6, 2 + b, 1, 5, shade(stone, 0.2)); g.rect(11, 2 + b, 1, 5, stD);
        g.rect(8, 3 + b, 2, 3, stD); g.rect(7, 4 + b, 4, 1, stD); g.set(6, 6 + b, MOSS); g.set(11, 6 + b, MOSS_L);
        g.ell(8, 11 + b, 6, 4, c, (x, y, dx, dy) => dy > 0.55 ? dk : ((x + (y % 2) * 2) % 4 === 0 || (y - b) % 3 === 0) ? md : (dx * 0.7 + dy) < -0.5 ? lt : c);
        g.rect(2, 13 + b, 13, 1, dk); g.rect(4, 14 + b, 9, 1, pale);
        g.set(4, 9 + b, MOSS); g.set(12, 10 + b, MOSS_L);
        g.rect(14, 11 + b, 2, 2, md); g.ell(16, 10 + b, 1.5, 1.5, lt, (x, y, dx, dy) => dy > 0.3 ? md : lt); g.set(16, 10 + b, SOCK); g.set(17, 10 + b, GLOW);
        g.rect(4, 15 + b - st, 2, 2, md); g.rect(11, 15 + b - (1 - st), 2, 2, md); g.set(1, 13 + b, md);
        break; }
      case 'wisp': { // a drop of drowned light: a teardrop that flickers at the tip, hollow eyes, bubbles rising off it
        const R = lit(lt, c, md);
        g.poly([[5, 9 + b], [9 - (w - 1), 0 + b + (w === 1 ? 1 : 0)], [13, 9 + b]], c, (x, y, dx) => x < 9 ? lt : c);
        g.ell(9, 11 + b, 5, 4, c, R); g.ell(9, 11 + b, 3, 2, lt); g.set(7, 9 + b, pale); g.set(8, 8 + b, pale);
        sock(g, 6, 10 + b); sock(g, 10, 10 + b); g.set(9, 13 + b, SOCK);
        for (const [bx, by] of [[3, 7], [15, 9], [14, 4]]) { const yy = by + b - ((f + bx) % 3); g.set(bx, yy, pale); }
        break; }
      case 'hollow': { // an iron lantern on a ghostly chain, a face looking out through the glass; it sways
        const sw = [-1, 0, 1][w], X = 9 + sw, fl = ['#ffd070', '#ffe090', '#ffc050'][f], glass = mix(c, '#4a2a10', 0.35);
        for (let y = 0; y < 3; y++) if ((y + f) % 2 === 0) g.set(9 + Math.round(sw * y / 3), y, IRON_L);
        g.rect(X - 1, 3 + b, 3, 1, IRON_L); g.ell(X, 5 + b, 4, 1.5, IRON, (x, y, dx) => dx < -0.3 ? IRON_L : IRON);
        g.ell(X, 10 + b, 5, 4, glass); g.ell(X, 10 + b, 3, 3 - (f === 1 ? 1 : 0), fl); g.set(X, 9 + b, '#fff4d8');
        g.set(X - 1, 9 + b, SOCK); g.set(X + 1, 9 + b, SOCK); g.set(X, 11 + b, shade(fl, -0.4));
        for (const bx of [X - 4, X + 4]) g.line(bx, 7 + b, bx, 13 + b, IRON); g.line(X - 2, 6 + b, X - 2, 14 + b, IRON); g.line(X + 2, 6 + b, X + 2, 14 + b, IRON);
        g.set(X - 2, 9 + b, fl);
        g.rect(X - 4, 14 + b, 9, 1, IRON); g.rect(X - 3, 15 + b, 7, 1, IRON_L); g.set(X, 16 + b, IRON);
        g.set(X - 3, 8 + b, '#fff8e8');
        break; }
      case 'lamprey': { // a cold eel coiled in an S: pale belly, a row of glowing gill pores behind the head, a round mouth ringed with teeth
        const P = t => [2 + t * 12, 11 + Math.sin(t * 5.2 + f * 2.1) * 2.6 + b];
        for (let t = 0; t <= 1.001; t += 0.04) { const [x, y] = P(t), r = 0.8 + t * 1.6; g.ell(Math.round(x), Math.round(y), r, r, md, (xx, yy, dx, dy) => dy < -0.5 ? lt : dy > 0.45 ? pale : md); }
        for (let t = 0.1; t < 0.6; t += 0.17) { const [x, y] = P(t); g.set(Math.round(x), Math.round(y) - Math.round(0.8 + t * 1.6), shade(lt, 0.25)); }
        for (let k = 0; k < 4; k++) { const [x, y] = P(0.66 + k * 0.06); g.set(Math.round(x), Math.round(y), GLOW); }
        const [hx0, hy0] = P(1), hx = Math.round(hx0) + 1, hy = Math.round(hy0);
        g.ell(hx, hy, 2.5, 2.5, md, (xx, yy, dx, dy) => (dx * 0.7 + dy) < -0.5 ? lt : dy > 0.5 ? pale : md);
        g.ell(hx + 2, hy, 1, 1.5, SOCK); for (const [dx, dy] of [[2, -2], [3, -1], [3, 1], [2, 2]]) g.set(hx + dx, hy + dy, pale);
        g.set(hx - 1, hy - 1, GLOW); g.set(hx, hy - 1, SOCK);
        break; }
      case 'hand': { // a ghost hand that opens and closes on the air: knuckles, nails, a gold ring, a torn sleeve
        const skin = pale, sD = shade(pale, -0.2), sDD = shade(pale, -0.35), nail = '#f0e8e0';
        g.rect(6, 13 + b, 7, 3, md); for (let x = 6; x <= 12; x++) if ((x + f) % 3 === 0) g.set(x, 16 + b, md); g.rect(6, 13 + b, 7, 1, lt);
        g.rect(7, 10 + b, 5, 3, sD); g.ell(9, 9 + b, 3.5, 2.5, skin, (x, y, dx, dy) => dx > 0.5 ? sD : skin);
        const fx = [6, 8, 10, 12], len = [4, 5, 5, 4];
        fx.forEach((x, i) => {
          if (f === 0) { const tx = x + [-1, 0, 0, 1][i]; g.line(x, 8 + b, tx, 8 + b - len[i], skin); g.set(tx, 8 + b - len[i], nail); g.set(x, 6 + b, sD); }
          else if (f === 1) { g.line(x, 8 + b, x, 5 + b - (i === 1 || i === 2 ? 1 : 0), skin); g.set(x + 1, 4 + b - (i === 1 || i === 2 ? 1 : 0), skin); g.set(x + 1, 5 + b - (i === 1 || i === 2 ? 1 : 0), nail); }
          else { g.rect(x, 6 + b, 2, 3, skin); g.set(x, 6 + b, '#ffffff'); g.set(x + 1, 7 + b, sD); g.set(x + 1, 8 + b, sDD); }
        });
        if (f === 0) { g.line(6, 10 + b, 3, 7 + b, skin); g.set(3, 7 + b, nail); } else if (f === 1) { g.line(6, 10 + b, 4, 8 + b, skin); g.set(5, 7 + b, nail); } else { g.line(5, 10 + b, 9, 9 + b, skin); g.line(5, 11 + b, 8, 10 + b, sD); g.set(9, 9 + b, nail); }
        g.set(10, f === 2 ? 7 + b : 6 + b, GOLD); g.set(9, 10 + b, GLOW);
        break; }
      case 'skull': { // a skull turned a little to the right, its jaw moving as it whispers; a crack over one brow
        const bone = c, bL = shade(c, 0.18), bD = shade(c, -0.25), bDD = shade(c, -0.45), jo = [0, 1, 2][w];
        g.ell(9, 7 + b, 6, 5, bone, (x, y, dx, dy) => (dx * 0.7 + dy) < -0.6 ? bL : dx > 0.6 || dy > 0.6 ? bD : bone);
        g.rect(6, 10 + b, 8, 2, bone); g.rect(13, 10 + b, 1, 2, bD); g.set(5, 10 + b, bD);
        g.ell(8, 8 + b, 1.5, 1.5, SOCK); g.ell(12, 8 + b, 1, 1.5, SOCK); g.set(8, 8 + b, GLOW); g.set(12, 8 + b, GLOW);
        g.set(10, 10 + b, SOCK); g.set(10, 11 + b, bDD);
        for (let x = 7; x <= 13; x++) g.set(x, 12 + b, x % 2 ? bD : bL);
        if (jo) g.rect(7, 13 + b, 7, jo, SOCK);
        g.rect(7, 13 + b + jo, 7, 2, bD); for (let x = 7; x <= 13; x++) g.set(x, 13 + b + jo, x % 2 ? bone : bDD); g.rect(7, 14 + b + jo, 7, 1, bDD);
        g.line(6, 3 + b, 8, 6 + b, bDD); g.set(7, 4 + b, bD);
        post = x => { x.fillStyle = GLOW; for (let k = 0; k < 3; k++) { x.globalAlpha = 0.6 - k * 0.18; x.fillRect(15 + k, 12 + b - k - (f % 2), 1, 1); } x.globalAlpha = 1; };
        break; }
      case 'jelly': { // a bog jelly that squashes and stretches, an old bone and a bubble drifting inside, drips trailing below
        const sq = w === 1 ? 1 : 0, rx = 5 + sq, ry = 5 - sq, cy = 10 + b + sq;
        g.ell(9, cy, rx, ry, c, (x, y, dx, dy) => (dy < -0.55 && dx < 0.25) ? pale : (dx * 0.7 + dy) < -0.3 ? lt : dy > 0.5 ? dk : c);
        g.rect(9 - rx + 1, cy + ry - 1, rx * 2 - 1, 1, md);
        for (const [x, l] of [[5, 2], [8, 3], [11, 2], [13, 1]]) g.line(x, cy + ry, x, cy + ry + ((l + f) % 3) + 1, md);
        g.line(7, cy + 2, 10, cy + 1, '#e8dcc0'); g.set(7, cy + 3, '#e8dcc0'); g.set(10, cy + 2, '#e8dcc0');
        g.set(12, cy - 2 - (f % 2), pale);
        sock(g, 6, cy - 2); sock(g, 10, cy - 2);
        break; }
      case 'vesper': { // a belfry bat with a little cracked bronze bell gripped in its feet
        const wy = [-3, 0, 2][w], br = '#b08a4a', brL = GOLD, brD = '#6a5030', R = lit(lt, c, md);
        for (const sd of [-1, 1]) { const X = v => 9 + sd * v;
          g.poly([[X(2), 7 + b], [X(8), 3 + b + wy], [X(9), 8 + b + Math.round(wy / 2)], [X(7), 10 + b], [X(5), 9 + b], [X(3), 11 + b]], md, (x, y) => (Math.abs(x - 9) % 3 === 1) ? dk : md);
          g.line(X(2), 7 + b, X(8), 3 + b + wy, lt); }
        g.ell(9, 9 + b, 2.5, 3, c, R); g.ell(9, 5 + b, 2.5, 2, c, R);
        g.poly([[7, 4 + b], [6, 0 + b], [8, 3 + b]], c); g.poly([[11, 4 + b], [12, 0 + b], [10, 3 + b]], c); g.set(7, 2 + b, pale); g.set(11, 2 + b, pale);
        g.set(8, 5 + b, GLOW); g.set(10, 5 + b, GLOW); g.set(8, 7 + b, '#f4ecd8'); g.set(10, 7 + b, '#f4ecd8');
        const bx = 9 + [0, 1, 0][w]; g.set(8, 12 + b, dk); g.set(10, 12 + b, dk);
        g.poly([[bx - 2, 16 + b], [bx - 1, 13 + b], [bx + 1, 13 + b], [bx + 2, 16 + b]], br, x => x < bx ? brL : x > bx ? brD : br);
        g.rect(bx - 3, 16 + b, 7, 1, brD); g.set(bx + 1, 14 + b, brD); g.set(bx, 17 + b, IRON);
        break; }
      case 'cairn': { // three grave-stones stacked into a warden: a headstone face with slit eyes, loose stones for hands, a candle
        const R = lit(lt, c, md), sw = [0, 1, 0][w];
        g.ell(9, 14 + b, 5, 2.5, c, R); g.set(5, 13 + b, MOSS); g.set(12, 12 + b, MOSS_L);
        g.ell(9 + sw, 10 + b, 4, 2, c, R); g.set(11 + sw, 9 + b, MOSS);
        const hx = 9 - sw; g.rect(hx - 2, 1 + b, 5, 1, c); g.rect(hx - 3, 2 + b, 7, 6, c); g.rect(hx - 3, 2 + b, 1, 6, lt); g.rect(hx - 2, 1 + b, 4, 1, lt); g.rect(hx + 3, 2 + b, 1, 6, md); g.rect(hx - 3, 7 + b, 7, 1, md);
        g.rect(hx - 2, 4 + b, 2, 1, SOCK); g.rect(hx + 1, 4 + b, 2, 1, SOCK); g.set(hx - 1, 4 + b, GLOW); g.set(hx + 2, 4 + b, GLOW);
        g.set(hx, 6 + b, md);
        g.ell(3, 10 + b + sw, 1.5, 1.5, c, R); g.ell(15, 10 + b - sw, 1.5, 1.5, c, R);
        g.set(14, 12 + b, '#e8dcc0'); g.set(14, 11 + b, ['#ffc870', '#ffe090', '#ffb050'][f]);
        break; }
      case 'phoenix': { // a bird of the pyre: wings of flame, a crest that flickers, a plume of fire for a tail
        const deep = '#c04a20', hot = '#ff8a30', white = '#fff4d8', wy = [-2, 0, 2][w];
        for (let k = 0; k < 3; k++) { const tx = 2 + k, ty = 17 - k + (f + k) % 2; g.line(7, 12 + b, tx, ty + b, k === 1 ? c : hot); g.set(tx, ty + b, deep); }
        g.poly([[8, 9 + b], [3, 2 + b + wy], [1, 6 + b + wy], [3, 9 + b + Math.round(wy / 2)], [6, 12 + b]], hot, (x, y) => (x + y) % 3 === 0 ? deep : y < 6 + b + wy ? c : hot);
        g.ell(9, 10 + b, 3, 2.5, hot, (x, y, dx, dy) => dx > 0.2 && dy > -0.2 ? c : (dx * 0.7 + dy) < -0.4 ? lt : hot); g.set(10, 11 + b, white);
        g.ell(13, 6 + b, 2, 2, c, (x, y, dx, dy) => (dx * 0.7 + dy) < -0.4 ? white : c); g.poly([[15, 6 + b], [17, 7 + b], [15, 8 + b]], lt); g.set(14, 6 + b, SOCK);
        g.line(12, 4 + b, 11, 1 + b - (f % 2), hot); g.line(13, 4 + b, 13, 0 + b + (f === 1 ? 1 : 0), c); g.set(14, 3 + b, lt);
        g.poly([[10, 9 + b], [14, 4 + b - wy], [15, 8 + b - Math.round(wy / 2)], [11, 11 + b]], c, (x, y) => (x + y) % 3 === 0 ? hot : c);
        g.rect(9, 13 + b, 1, 2, deep); g.rect(11, 13 + b, 1, 2, deep);
        break; }
    }
    g.outline(OUTLINE); const cv = g.toCanvas(), x = cv.getContext('2d');
    if (type === 'moth') { x.globalAlpha = 0.55; x.fillStyle = pale; for (let k = 0; k < 3; k++) x.fillRect(5 + k * 4 + f, 16 + ((k + f) % 3), 1, 1); }
    else for (let k = 0; k < 6; k++) { const yy = 14 + k + b, wd = Math.max(1, 5 - k), xx = 9 - Math.floor(wd / 2) + Math.round(Math.sin(f * 2 + k * 0.9) * 1.3); x.globalAlpha = 0.5 - k * 0.07; x.fillStyle = k % 2 ? md : lt; x.fillRect(xx, yy, wd, 1); }
    x.globalAlpha = 1; if (post) post(x);
    s.push({ c: cv, flash: whiteFlash(cv) });
  }
  cacheR.set(type, s); return s;
};
}
