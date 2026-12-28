// ===== Art pass: lived-in house walls, real doors and gates, faces and cloth for characters, and better familiars =====
'use strict';
const SKIN_TONES = ['#f0d0b0', '#e0b490', '#c89068', '#9a6844', '#6e4630', '#4e3022'];

// ---------- house walls: plaster between oak timbers, panelled wainscot, beams, soot and damp ----------
function drawHouseWallBase(x, W, H, fy, role) {
  let own = null; if (typeof role === 'string') { own = role; role = 7; } // a colour of your own choosing (your home)
  const rng = new RNG('wall' + role), P = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const plaster = own || ['#9a8468', '#94846e', '#8a8072', '#8e7e6a'][role], oak = '#3e2818', oakLt = '#5e4028', oakDk = '#24160c';
  P('#1a120c', 0, 0, W, H);
  // limewash plaster: soft mottling, hairline cracks, lath showing where it fell away
  { const y0 = 38, hh = fy - 34 - y0, im = x.createImageData(W, hh), d = im.data, P0 = hexToRgb(plaster), D1 = hexToRgb('#1a120c'), D2 = hexToRgb('#2a2016');
    for (let yy = y0; yy < y0 + hh; yy++) { const a1 = clamp((44 - (yy - 38)) / 44, 0, 1) * 0.55, a2 = clamp(((yy - (fy - 80)) / 46), 0, 1) * 0.3; for (let xx = 0; xx < W; xx++) {
      const n = nz(xx >> 2, yy >> 2, 11 + role) * 0.6 + nz(xx, yy, 31) * 0.4, m = n > 0.7 ? 1.05 : n < 0.25 ? 0.91 : 1, k = ((yy - y0) * W + xx) * 4; // limewash mottling
      for (let ch = 0; ch < 3; ch++) { let v = Math.min(255, P0[ch] * m); v = v + (D1[ch] - v) * a1; v = v + (D2[ch] - v) * a2; d[k + ch] = v; } d[k + 3] = 255; } } // shadow under the beams, darker toward the wainscot
    x.putImageData(im, 0, y0); }
  for (let i = 0; i < 6; i++) { let cx2 = rng.int(20, W - 20), cy2 = rng.int(50, fy - 60); for (let k = 0; k < rng.int(8, 16); k++) { P(shade(plaster, -0.35), cx2, cy2, 1, 1); cx2 += rng.int(-1, 1); cy2 += 1; } }
  for (let i = 0; i < 2; i++) { const lx = rng.int(40, W - 60), ly = rng.int(50, fy - 80), lw = rng.int(14, 22), lh = rng.int(8, 12); P('#4a3424', lx, ly, lw, lh); for (let k = 0; k < lh; k += 3) P('#6a4a30', lx, ly + k, lw, 2); P(shade(plaster, -0.25), lx - 1, ly - 1, lw + 2, 1); P(shade(plaster, 0.12), lx - 1, ly + lh, lw + 2, 1); }
  for (let i = 0; i < 5; i++) { const sx = rng.int(10, W - 30), sy = rng.int(44, fy - 60); for (let k = 0; k < 20; k++) P('rgba(90,70,40,0.08)', sx + rng.int(0, 16), sy + rng.int(0, 30), rng.int(2, 6), rng.int(2, 8)); } // water stains
  if (role === 0 || role === 2) for (let k = 0; k < 400; k++) { const sx = (role === 0 ? 264 : 284) + rng.int(-30, 30), sy = 38 + rng.int(0, 60) * rng.range(0, 1); P('rgba(20,14,10,0.06)', sx, sy, 3, 3); } // soot above the fire
  // ceiling beams with rafter ends
  P(oakDk, 0, 30, W, 9); P(oak, 0, 31, W, 6); P(oakLt, 0, 31, W, 1); for (let xx = 4; xx < W; xx += rng.int(9, 15)) P(oakDk, xx, 33, rng.int(4, 10), 1);
  for (let xx = 30; xx < W; xx += 56) { P(oakDk, xx - 1, 37, 12, 9); P(oak, xx, 37, 10, 7); P(oakLt, xx, 37, 10, 1); P('#1a0e06', xx + 2, 40, 6, 3); } // rafter ends
  // timber posts and a cross brace
  for (const bx of [16, 128, 240, 336]) { if (bx >= W) continue; P(oakDk, bx - 5, 37, 10, fy - 37); P(oak, bx - 4, 37, 8, fy - 37); P(oakLt, bx - 4, 37, 1, fy - 37); P(oakDk, bx + 3, 37, 1, fy - 37); for (let yy = 44; yy < fy - 6; yy += rng.int(8, 20)) P(shade(oak, -0.25), bx - 2 + rng.int(0, 3), yy, 1, rng.int(4, 10)); P('#8a7a60', bx, 50, 1, 1); P('#8a7a60', bx, fy - 46, 1, 1); } // pegs
  // wainscot: raised oak panels between rails and stiles
  const wy = fy - 34; P(oakDk, 0, wy - 3, W, 34 + 3); P('#6a4a30', 0, wy - 3, W, 2); P('#8a6440', 0, wy - 3, W, 1); // chair rail
  for (let px = 0; px < W; px += 22) {
    P('#4a3020', px + 2, wy + 2, 18, 26); P('#5a3c26', px + 3, wy + 3, 16, 24); P('#6a4a30', px + 3, wy + 3, 16, 1); P('#6a4a30', px + 3, wy + 3, 1, 24); P('#2a1a0e', px + 3, wy + 26, 16, 1); P('#2a1a0e', px + 18, wy + 3, 1, 24);
    for (let k = 0; k < 4; k++) P('#4e3422', px + 5 + rng.int(0, 12), wy + 5 + rng.int(0, 18), 1, rng.int(3, 7)); // grain
  }
  P('#1a0e06', 0, fy - 3, W, 3); P('#3a2618', 0, fy - 4, W, 1); // skirting board
  // corner shadows
  const gr = x.createLinearGradient(0, 0, 60, 0); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 30, 60, fy - 30);
  const gr2 = x.createLinearGradient(W, 0, W - 60, 0); gr2.addColorStop(0, 'rgba(0,0,0,0.45)'); gr2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr2; x.fillRect(W - 60, 30, 60, fy - 30);
}

// a proper door: stone or timber frame, arched top, planks with grain, strap hinges and a ring pull
function drawFancyDoor(x, dx, dy, dw, dh, o = {}) {
  const P = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, rng = new RNG('door' + dx + ':' + dy);
  const frame = o.frame || '#6a645c', wood = o.wood || '#5a3820', iron = '#2a2a2e', ironLt = '#5a5a62', ar = Math.floor(dw / 2);
  // arched frame of fitted stones
  P(OUTLINE, dx - 4, dy + ar - 4, dw + 8, dh - ar + 4);
  for (let a = 0; a <= 1.001; a += 1 / 7) { const ang = Math.PI * (1 - a), sx = dx + ar + Math.cos(ang) * (ar + 2) - 3, sy = dy + ar - Math.sin(ang) * (ar + 2) - 3; P(OUTLINE, Math.round(sx) - 1, Math.round(sy) - 1, 8, 8); P(shade(frame, rng.range(-0.1, 0.1)), Math.round(sx), Math.round(sy), 6, 6); P(shade(frame, 0.2), Math.round(sx), Math.round(sy), 6, 1); }
  for (let yy = dy + ar; yy < dy + dh; yy += 7) for (const sx of [dx - 4, dx + dw]) { const c = shade(frame, rng.range(-0.12, 0.08)); P(c, sx, yy, 4, 6); P(shade(c, 0.18), sx, yy, 4, 1); P(shade(c, -0.3), sx, yy + 6, 4, 1); }
  // the leaf: vertical planks under the arch
  for (let yy = dy; yy < dy + dh; yy++) for (let xx = dx; xx < dx + dw; xx++) {
    const ax = xx - (dx + ar) + 0.5, ay = yy - (dy + ar); if (yy < dy + ar && ax * ax + ay * ay > ar * ar) continue;
    const plank = Math.floor((xx - dx) / 5), edge = (xx - dx) % 5 === 4; let c = shade(wood, (plank % 3 - 1) * 0.06);
    if (edge) c = shade(wood, -0.45); else if (nz(xx * 3, yy >> 1, plank) > 0.78) c = shade(c, -0.18); else if ((xx - dx) % 5 === 0) c = shade(c, 0.12);
    x.fillStyle = c; x.fillRect(xx, yy, 1, 1);
  }
  // strap hinges with curled ends, nail heads, a ring pull and a worn threshold
  for (const hy of [dy + ar + 2, dy + dh - 10]) { P(iron, dx, hy, dw - 4, 3); P(ironLt, dx, hy, dw - 4, 1); P(iron, dx + dw - 5, hy - 1, 2, 5); for (let k = 2; k < dw - 5; k += 4) P('#8a8a90', dx + k, hy + 1, 1, 1); }
  const ry = dy + Math.round(dh * 0.55), rx = dx + dw - 6; P(iron, rx, ry, 3, 3); P('#c8a860', rx - 1, ry + 3, 5, 1); P('#c8a860', rx - 1, ry + 3, 1, 4); P('#c8a860', rx + 3, ry + 3, 1, 4); P('#c8a860', rx - 1, ry + 7, 5, 1);
  P('#7a7268', dx - 5, dy + dh, dw + 10, 2); P('#9a9288', dx - 2, dy + dh, dw + 4, 1);
  if (o.glow) { P('rgba(255,210,140,0.35)', dx, dy + dh - 1, dw, 1); }
}

// ---------- dungeon gates: a rusted portcullis in a stone jamb; boss doors are iron-bound oak with spikes ----------
ENT.door.prototype.draw = function (ctx, cx, cy) {
  const x = Math.round(this.x - cx), y = Math.round(this.y - cy), full = this.h, hh = Math.round(full * (1 - this.open)), pal = REGIONS[G.room.region], R = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  const stone = pal.rock[2], boss = this.bosskey !== undefined;
  // lintel stone with a keystone
  R(OUTLINE, -3, -6, 22, 6); R(shade(stone, 0.05), -2, -5, 20, 4); R(shade(stone, 0.25), -2, -5, 20, 1); R(OUTLINE, 6, -7, 4, 7); R(shade(stone, 0.15), 7, -6, 2, 5);
  // the slot it slides up into (always visible)
  R('rgba(0,0,0,0.5)', 1, 0, 14, 2);
  if (hh <= 0) return;
  if (boss) {
    R(OUTLINE, 0, 0, 16, hh); for (let k = 0; k < 4; k++) { R(['#6a4626', '#5e3e22', '#704a2a', '#644024'][k], 1 + k * 3.5 | 0, 0, 3, hh - 1); R('#3a2414', (4 + k * 3.5) | 0, 0, 1, hh - 1); }
    for (let yy = 4; yy < hh - 3; yy += 10) { R(OUTLINE, 0, yy, 16, 4); R('#4a4a52', 1, yy + 1, 14, 2); R('#7a7a84', 1, yy + 1, 14, 1); for (let k = 2; k < 15; k += 4) R('#b8b0a0', k, yy + 1, 1, 1); }
    R(OUTLINE, 6, Math.min(hh - 14, 18), 5, 7); ctx.drawImage(ITEM.bosskey, x + 1, y + Math.min(hh - 16, 20));
  } else {
    // portcullis: vertical bars with rivets and rust, a cross bar every 10px, spiked tips at the bottom
    for (let i = 0; i < 4; i++) { const bx = 2 + i * 4; R(OUTLINE, bx - 1, 0, 3, hh); R('#4a4e58', bx, 0, 1, hh - 2); R('#6a707c', bx, 0, 1, 2); for (let yy = 6; yy < hh - 4; yy += 9) if ((yy + i * 5) % 18 < 9) R('#7a4a2a', bx, yy, 1, 2); }
    for (let yy = 5; yy < hh - 4; yy += 10) { R(OUTLINE, 0, yy - 1, 16, 3); R('#4a4e58', 1, yy, 14, 1); for (let i = 0; i < 4; i++) R('#9aa0aa', 2 + i * 4, yy, 1, 1); }
    for (let i = 0; i < 4; i++) { const bx = 2 + i * 4; R(OUTLINE, bx - 1, hh - 2, 3, 2); R(OUTLINE, bx, hh, 1, 2); R('#8a909a', bx, hh - 1, 1, 1); }
  }
  if (this.lock) { const ly = Math.min(hh - 12, 22); R(OUTLINE, 3, ly, 10, 9); R('#c8a050', 4, ly + 1, 8, 7); R('#e8c878', 4, ly + 1, 8, 1); R(OUTLINE, 7, ly + 3, 2, 3); ctx.strokeStyle = '#c8a050'; ctx.lineWidth = 1; ctx.strokeRect(x + 5.5, y + ly - 3.5, 5, 4); }
};

// ---------- characters: cloth folds and softer shading (the face is the original one) ----------
{ const o = lookKey; lookKey = function (look) { return o(look) + '.' + (look.skin === undefined ? 1 : look.skin); }; }
{ const DW = drawWanderer; drawWanderer = function (look, anim, f) {
  const r = DW.apply(this, arguments); try { refineWanderer(r.c, look); } catch (e) { } return r;
}; }
function refineWanderer(c, look) {
  const x = c.getContext('2d'), W = c.width, H = c.height, im = x.getImageData(0, 0, W, H), d = im.data;
  const hex = h => { const v = hexToRgb(h); return (v[0] << 16) | (v[1] << 8) | v[2]; }, at = (i, j) => (i < 0 || j < 0 || i >= W || j >= H) ? -1 : ((j * W + i) * 4), get = (i, j) => { const k = at(i, j); return k < 0 || d[k + 3] === 0 ? -1 : (d[k] << 16) | (d[k + 1] << 8) | d[k + 2]; };
  const put = (i, j, h) => { const k = at(i, j); if (k < 0) return; const v = hexToRgb(h); d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; d[k + 3] = 255; };
  const cloak = CLOAK_COLORS[look.cloak] || CLOAK_COLORS[0], cDk = shade(cloak, -0.35), cLt = shade(cloak, 0.22), FACE = hex('#120f18'), EYE = hex(EYE_COLORS[look.eye] || EYE_COLORS[0]);
  const C = hex(cloak), CD = hex(cDk), CL = hex(cLt);
  // the face is left exactly as drawn originally: the dark hood opening with its glowing eyes
  // cloth: soft dithered shading between tones, folds that run down the cloak, and a darker hem
  const src = new Uint32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) src[j * W + i] = get(i, j) + 1;
  const S = (i, j) => (i < 0 || j < 0 || i >= W || j >= H) ? 0 : src[j * W + i] - 1;
  const mid = mix(cDk, cloak, 0.5), midL = mix(cloak, cLt, 0.5), fold = shade(cloak, -0.14), foldL = shade(cloak, 0.07), hem = shade(cDk, -0.2);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const v = S(i, j); if (v !== C && v !== CD && v !== CL) continue;
    if (v === CD && (S(i + 1, j) === C || S(i - 1, j) === C) && (i + j) % 2 === 0) { put(i, j, mid); continue; }
    if (v === CL && (S(i - 1, j) === C || S(i + 1, j) === C) && (i + j) % 2 === 0) { put(i, j, midL); continue; }
    if (v === C && j > 18) { const k = (i + Math.floor(j / 5)) % 5; if (k === 0) { put(i, j, fold); continue; } if (k === 1) { put(i, j, foldL); continue; } }
    if (j > 18 && S(i, j + 1) !== C && S(i, j + 1) !== CD && S(i, j + 1) !== CL && S(i, j - 1) !== -1) put(i, j, hem);
  }
  x.putImageData(im, 0, 0);
}
// (the Mirror of Self keeps its Eye glow row: the eyes show again)

// ---------- familiars: detailed, ghostly, eerie rather than gruesome ----------
const fam2Cache = new Map();
function familiarSprites(type) {
  const key = 'fam2:' + type; let s = fam2Cache.get(key); if (s) return s;
  const F = FAMILIARS[type] || FAMILIARS.moth, c = F.color, dk = shade(c, -0.55), md = shade(c, -0.3), lt = shade(c, 0.35), pale = mix(c, '#f4f0ff', 0.75);
  const SOCK = '#0c0a14', GLOW = mix(c, '#ffffff', 0.6);
  // hollow eye sockets with a small soft light inside: eerie, not bloody
  const eye = (g, x, y, big) => { if (big) { g.rect(x - 1, y - 1, 3, 3, SOCK); g.set(x, y, GLOW); g.set(x - 1, y - 1, shade(SOCK, 0.2)); } else { g.rect(x, y, 2, 2, SOCK); g.set(x + 1, y, GLOW); } };
  s = [];
  for (let f = 0; f < 3; f++) {
    const g = new PG(18, 20), b = f === 1 ? -1 : 0, w = [0, 1, 2][f]; // b: bob; w: wing/limb phase
    switch (type) {
      case 'moth': { // seen from above: pointed swept-back forewings, round hindwings with eyespots, a furry body and feathered antennae
        const DU = mix(c, '#76604a', 0.62), FUR = mix(c, '#f4ecdc', 0.7);
        const COL = { L: mix(DU, '#efe4cc', 0.55), B: DU, D: shade(DU, -0.55), M: shade(DU, -0.25), S: '#f4ecd8', H: mix(shade(DU, -0.08), c, 0.3), R: mix(c, '#ffffff', 0.35), E: SOCK, F: FUR };
        const WING = [ // the left wings, one row per line; the right side is a mirror of it
          '.........',
          'LLL......',
          'BBLLL....',
          '.BDBBLL..',
          '.BDBSBLL.',
          '..DBBBMDM',
          '..BDBBMDM',
          '...DBMMDM',
          '....DMMDM',
          '...HHHMDM',
          '..HRRRHDM',
          '..HRERHDM',
          '..HRRRHH.',
          '...HHHH..',
          '.....H...'];
        const y0 = 2 + b, k = [1, 0.74, 0.5][w], up = [0, 1.5, 3][w];
        for (let y = 0; y < 20; y++) for (let x = 0; x < 9; x++) { // folding the wings up shortens them seen from above
          const out = (9 - x) / 9, sc = Math.round(9 - (9 - x) / k), sr = Math.round(y - y0 + up * out);
          if (sc < 0 || sr < 0 || sr >= WING.length) continue; const ch = WING[sr][sc];
          if (!ch || ch === '.' || (w === 2 && 'HRE'.includes(ch))) continue; // with the wings straight up the hindwings hide behind them
          const p = COL[ch]; g.set(x, y, p); g.set(18 - x, y, p); }
        for (let r = 7; r < 14; r++) { const yy = y0 + r; if (r < 11) g.rect(8, yy, 3, 1, r & 1 ? COL.D : COL.F); else g.set(9, yy, r & 1 ? COL.D : COL.F); } // the abdomen, banded and tapering
        g.ell(9, y0 + 5, 1.6, 2, FUR); g.set(8, y0 + 5, COL.L); g.set(10, y0 + 4, COL.L); g.set(9, y0 + 6, COL.L); // a thick furry thorax
        g.rect(8, y0 + 2, 3, 1, FUR); g.set(8, y0 + 2, SOCK); g.set(10, y0 + 2, SOCK); // head and its big dark eyes
        for (const s of [-1, 1]) { g.line(9 + s, y0 + 1, 9 + s * 4, y0 - 2, COL.L); g.set(9 + s * 3, y0, COL.M); g.set(9 + s * 4, y0 - 1, COL.M); g.set(9 + s * 2, y0 - 1, COL.M); g.set(9 + s * 3, y0 - 2, COL.M); } // feathered antennae
        break; }
      case 'kit': {
        g.ell(8, 11 + b, 5, 3, md, (x, y, dx, dy) => dy > 0.4 ? pale : dy < -0.4 ? lt : md); // body, pale belly
        g.line(3, 11 + b, 0, 6 - w, md); g.line(2, 11 + b, 0, 8 - w, md); g.ell(1, 6 - w, 1, 2, md); g.set(0, 4 - w, pale); g.set(1, 4 - w, pale); // bushy tail with a white tip
        g.ell(13, 8 + b, 3, 3, md, (x, y, dx, dy) => dy > 0.3 && dx > -0.2 ? pale : md); g.rect(15, 9 + b, 2, 2, pale); g.set(17, 9 + b, SOCK); // head and muzzle
        g.poly([[11, 6 + b], [12, 2 + b], [13, 6 + b]], md); g.set(12, 4 + b, '#e8a8a0'); g.poly([[14, 6 + b], [15, 2 + b], [16, 6 + b]], md); g.set(15, 4 + b, '#e8a8a0'); // ears
        eye(g, 13, 8 + b); for (let k = 5; k < 11; k += 2) g.set(k, 10 + b, dk); // faint ribs show through the ghostly fur
        for (const lx of [5, 11]) { g.rect(lx, 13 + b, 1, 3, md); g.set(lx, 16 + b - (w === 1 ? 1 : 0), dk); }
        break; }
      case 'shell': {
        g.rect(5, 12 + b, 2, 3, md); g.rect(11, 12 + b, 2, 3, md); // stubby legs
        g.ell(9, 11 + b, 6, 3, '#6a6e66', (x, y, dx, dy) => dy < -0.3 ? '#8a8e84' : '#5a5e56');
        g.rect(5, 3 + b, 8, 9, '#7a7e74'); g.ell(9, 3 + b, 4, 2, '#7a7e74'); g.rect(5, 3 + b, 1, 9, '#9a9e94'); g.rect(12, 4 + b, 1, 8, '#565a52'); // the little gravestone it carries
        g.rect(8, 5 + b, 2, 5, c); g.rect(7, 6 + b, 4, 1, c); g.set(8, 5 + b, lt); // carved, softly glowing mark
        for (const [mx, my] of [[5, 9], [6, 10], [11, 4], [12, 5], [7, 11]]) g.set(mx, my + b, '#5a8a4a'); // moss
        g.ell(15, 11 + b, 2, 2, pale); g.set(16, 10 + b, SOCK); g.set(16, 10 + b, GLOW);
        break; }
      case 'frog': {
        g.ell(9, 12 + b, 6, 4, md, (x, y, dx, dy) => dy > 0.4 ? pale : nz(x, y, 9) > 0.7 ? dk : dy < -0.3 ? lt : md); // mottled skin, pale belly
        g.ell(5, 8 + b, 2, 2, md); g.ell(13, 8 + b, 2, 2, md); g.ell(5, 8 + b, 1, 1, pale); g.ell(13, 8 + b, 1, 1, pale); g.set(5, 8 + b, SOCK); g.set(13, 8 + b, SOCK); // bulging eyes with slit pupils
        g.line(5, 12 + b, 13, 12 + b, dk); g.set(6, 13 + b, dk); g.set(12, 13 + b, dk); // wide mouth
        g.rect(2, 14 + b, 3, 2, md); g.rect(13, 14 + b, 3, 2, md); g.set(9, 16 + b + w % 2, lt); // legs and a drip of bog water
        break; }
      case 'owl': {
        for (const sd of [-1, 1]) g.poly([[9 + sd * 4, 9 + b], [9 + sd * 8, 8 + w * 2], [9 + sd * 5, 15]], dk, (x, y) => (x + y) % 3 ? dk : md);
        g.ell(9, 11 + b, 5, 6, md, (x, y, dx, dy) => (y % 2 === 0 && (x + (y >> 1)) % 2) ? lt : dy > 0.3 ? shade(md, 0.1) : md); // scalloped feathers
        g.ell(9, 7 + b, 4, 3, pale, (x, y, dx) => Math.abs(dx) > 0.6 ? shade(pale, -0.2) : pale); // facial disc
        eye(g, 7, 7 + b, true); eye(g, 11, 7 + b, true); g.set(9, 9 + b, '#c8a050'); // big dark eyes, little beak
        g.set(5, 3 + b, md); g.set(6, 4 + b, md); g.set(13, 3 + b, md); g.set(12, 4 + b, md); // ear tufts
        g.set(7, 17 + b, '#c8a050'); g.set(11, 17 + b, '#c8a050');
        break; }
      case 'sprout': {
        g.ell(9, 11 + b, 4, 5, '#5a4430', (x, y, dx, dy) => dx < -0.3 ? '#463424' : dx > 0.5 ? '#6e543a' : (x + y) % 5 === 0 ? '#3a2a1c' : '#5a4430'); // knotted root body
        eye(g, 7, 9 + b); eye(g, 10, 9 + b); g.ell(9, 13 + b, 1, 1, SOCK); // a small open mouth, mid-wail
        g.line(9, 6 + b, 9, 2 + b, '#4a7a3a'); g.ell(7 - w % 2, 2 + b, 2, 1, lt); g.ell(11 + w % 2, 1 + b, 2, 1, md); // leaves
        for (const [x0, x1] of [[6, 4], [12, 14], [8, 7], [10, 11]]) g.line(x0, 15 + b, x1, 18 + b, '#463424'); // root feet
        break; }
      case 'wisp': {
        g.poly([[4, 10 + b], [9, 1 + b], [14, 10 + b], [13, 15], [5, 15]], md, (x, y) => y < 5 + b ? lt : md);
        for (let x = 5; x <= 13; x++) { const len = 6 + ((x * 7) % 5); g.line(x, 3 + b, x + (x % 3 === 0 ? -1 : 0), 3 + b + len, x % 2 ? '#1a1826' : '#2a2638'); } // long wet hair over the face
        g.set(11, 8 + b, GLOW); g.set(10, 8 + b, SOCK); // one pale eye between the strands
        break; }
      case 'drake': {
        g.ell(8, 11 + b, 5, 3, '#6a6266', (x, y, dx, dy) => (x + y) % 2 ? '#7a7276' : dy > 0.4 ? '#8a8286' : '#5a5256'); g.ell(8, 11 + b, 2, 1, '#ff8040'); g.set(8, 11 + b, '#ffe0a0'); // ash scales, ember heart
        g.ell(13, 8 + b, 3, 2, '#7a7276'); g.rect(15, 9 + b, 2, 1, '#7a7276'); g.set(16, 8 + b, SOCK); g.set(13, 8 + b, '#ffb060'); g.set(12, 6 + b, '#b8b0a8'); g.set(14, 5 + b, '#b8b0a8'); // head, warm eye, horns
        g.poly([[7, 9 + b], [3, 2 + w * 2], [1, 7 + w], [5, 10 + b]], '#4a4246', (x, y) => (x + y) % 3 ? '#4a4246' : '#3a3236'); g.line(7, 9 + b, 3, 2 + w * 2, '#8a8286'); // wing
        g.line(3, 12 + b, 0, 14 + b, '#5a5256'); for (const lx of [6, 10]) g.rect(lx, 13 + b, 1, 3, '#5a5256');
        break; }
      case 'raven': {
        g.poly([[8, 9 + b], [1, 3 + w * 3], [4, 13]], '#22202c', (x, y) => (x + y) % 3 === 0 ? '#3a3a58' : '#22202c'); // wing with a blue sheen
        g.ell(9, 10 + b, 4, 3, '#2a2834', (x, y, dx, dy) => dy < -0.3 ? '#4a4a6a' : '#2a2834'); g.ell(13, 7 + b, 2, 2, '#2a2834');
        g.poly([[14, 7 + b], [18, 8 + b], [14, 9 + b]], '#8a8478'); g.set(13, 6 + b, GLOW); g.set(14, 6 + b, '#3a3a58');
        g.line(6, 12 + b, 2, 15 + b, '#22202c'); g.line(6, 13 + b, 3, 16 + b, '#1a1822'); g.set(9, 14 + b, '#6a6458'); g.set(11, 14 + b, '#6a6458');
        break; }
      case 'hollow': {
        g.rect(8, 0 + b, 2, 2, '#4a4440'); g.rect(5, 2 + b, 8, 2, '#5a5450'); g.rect(5, 2 + b, 8, 1, '#7a7470'); // cap and ring
        g.rect(5, 4 + b, 8, 9, '#2a2420'); const fl = ['#ffd070', '#ffe090', '#ffc050'][f];
        g.rect(6, 5 + b, 6, 7, mix(c, '#3a2a10', 0.35)); g.ell(9, 9 + b, 2, 3 - (f === 1 ? 1 : 0), fl); g.set(9, 8 + b, '#fff4d8'); // the flame
        g.set(8, 8 + b, SOCK); g.set(10, 8 + b, SOCK); // a face in the flame, faint
        g.rect(8, 4 + b, 2, 9, '#2a2420'); g.rect(5, 13 + b, 8, 2, '#5a5450'); g.set(6, 6 + b, '#fff8e8');
        break; }
      case 'weaver': {
        for (let k = 0; k < 4; k++) { const lx = 3 - k + (f + k) % 2, ly = 7 + k * 2 + b; g.line(7, 10 + b, lx, ly, dk); g.line(lx, ly, lx - 1, ly + 2, dk); g.line(11, 10 + b, 18 - lx, ly, dk); g.line(18 - lx, ly, 19 - lx, ly + 2, dk); }
        g.ell(9, 12 + b, 4, 3, md, (x, y, dx, dy) => (Math.abs(dx) < 0.25 && y % 2) ? pale : nz(x, y, 5) > 0.75 ? lt : md); // fuzzy patterned abdomen
        g.ell(9, 8 + b, 3, 2, dk); for (const e of [7, 9, 11]) g.set(e, 8 + b, GLOW); g.set(8, 7 + b, shade(GLOW, -0.3)); g.set(10, 7 + b, shade(GLOW, -0.3)); // a cluster of small pale eyes
        g.line(9, 0, 9, 6 + b, '#d8d0e8');
        break; }
      case 'cat': {
        g.ell(8, 12 + b, 5, 3, md, (x, y, dx, dy) => dy < -0.3 ? lt : (x % 3 === 0 && dy < 0.3) ? dk : md); // striped back
        g.ell(13, 8 + b, 3, 3, md, (x, y, dx, dy) => dy > 0.4 ? pale : md); g.poly([[11, 6 + b], [11, 2 + b], [13, 5 + b]], md); g.poly([[14, 5 + b], [16, 2 + b], [16, 6 + b]], md); g.set(12, 4 + b, '#e8a8b0');
        g.set(12, 8 + b, '#c8f080'); g.set(15, 8 + b, '#c8f080'); g.set(12, 9 + b, SOCK); g.set(15, 9 + b, SOCK); g.set(14, 10 + b, '#e8a8b0'); g.set(17, 9 + b, pale); g.set(17, 10 + b, pale); // eyes, nose, whiskers
        g.line(3, 11 + b, 1, 6 + w, md); g.line(1, 6 + w, 2, 4 + w, md); for (const lx of [5, 11]) g.rect(lx, 14 + b, 1, 2, md);
        break; }
      case 'lamprey': {
        for (let k = 0; k < 7; k++) { const yy = 9 + Math.round(Math.sin(k * 0.9 + f * 2) * 2) + b; g.ell(3 + k * 2, yy, 2, 2, k > 4 ? md : dk, (x, y, dx, dy) => dy < -0.3 ? lt : dy > 0.4 ? dk : md); if (k % 2) g.set(3 + k * 2, yy, GLOW); } // glowing spots along the body
        const my = 9 + Math.round(Math.sin(6 * 0.9 + f * 2) * 2) + b; g.ell(15, my, 2, 3, md); g.ell(16, my, 1, 2, SOCK); g.set(17, my - 1, pale); g.set(17, my + 1, pale); g.set(16, my - 2, pale); // round mouth ringed with tiny pale teeth
        g.set(14, my - 2, GLOW);
        break; }
      case 'hand': {
        g.rect(6, 9 + b, 6, 5, pale); g.rect(6, 12 + b, 6, 2, shade(pale, -0.15)); g.rect(11, 9 + b, 1, 5, shade(pale, -0.25));
        for (let k = 0; k < 4; k++) { const fx = 6 + k * 2 - (k === 0 ? 1 : 0), tipx = 5 + k * 2 + (f === 1 ? 1 : 0) - (k === 0 ? 2 : 0), tipy = 3 + (k === 0 ? 4 : k === 3 ? 1 : 0) + b; g.line(fx, 9 + b, tipx, tipy, pale); g.set(tipx, tipy, '#d8d0c8'); g.set(fx, 9 + b, shade(pale, -0.2)); } // fingers with nails and knuckles
        g.set(8, 11 + b, GLOW); g.set(9, 11 + b, c); g.set(9, 10 + b, c); // a faint rune in the palm
        g.rect(7, 14 + b, 4, 2, md);
        break; }
      default: g.ell(9, 9 + b, 4, 4, md); eye(g, 7, 8 + b); eye(g, 10, 8 + b);
    }
    g.outline(OUTLINE); const cv = g.toCanvas(), x = cv.getContext('2d');
    // a translucent ghost trail and soft aura, drawn after the outline so it stays wispy
    if (type === 'moth') { x.globalAlpha = 0.55; x.fillStyle = pale; for (let k = 0; k < 3; k++) x.fillRect(5 + k * 4 + f, 16 + ((k + f) % 3), 1, 1); } // dust shaken from its wings, not a ghost tail
    else for (let k = 0; k < 6; k++) { const yy = 14 + k + b, wd = Math.max(1, 5 - k), xx = 9 - Math.floor(wd / 2) + Math.round(Math.sin(f * 2 + k * 0.9) * 1.3); x.globalAlpha = 0.5 - k * 0.07; x.fillStyle = k % 2 ? md : lt; x.fillRect(xx, yy, wd, 1); }
    x.globalAlpha = 0.18; x.fillStyle = lt; x.fillRect(0, 0, 0, 0); x.globalAlpha = 1;
    s.push({ c: cv, flash: whiteFlash(cv) });
  }
  fam2Cache.set(key, s); return s;
}

// ---------- books: worn leather spines of different sizes, gold bands and labels, some leaning, some stacked ----------
const BOOK_LEATHER = ['#6a2a24', '#2a3a5a', '#3a4a2a', '#5a3a1e', '#4a2a40', '#7a5a2a', '#2e2a28', '#5a2a2a', '#3a2a1e', '#2a4a4a'];
function drawBookRow(R, x0, base, w, maxH, rng) { // R(colour, x, y, w, h); books stand with their bottoms on `base`
  let x = x0, lean = false;
  while (x < x0 + w - 1) {
    const roll = rng.range(0, 1), room = x0 + w - x;
    if (roll < 0.1 && room >= 9 && maxH >= 8) { // a short stack lying flat
      let y = base; const n = rng.int(2, 3);
      for (let k = 0; k < n; k++) { const bw = rng.int(7, Math.min(10, room)), c = rng.pick(BOOK_LEATHER), bh = rng.int(2, 3), bx = x + rng.int(0, 1); y -= bh; R(c, bx, y, bw, bh); R(shade(c, 0.18), bx, y, bw, 1); R('#e8dcc0', bx + bw - 2, y + 1, 2, bh - 1); R(shade(c, -0.35), bx, y + bh - 1, bw - 2, 1); if (bh > 2 && rng.chance(0.6)) R('#c8a050', bx + 2, y + 1, 1, 1); }
      x += 11; continue;
    }
    if (roll < 0.17 && !lean && x > x0 + 2) { // a book leaning on its neighbour
      const bh = rng.int(Math.max(5, maxH - 4), maxH - 1), c = rng.pick(BOOK_LEATHER);
      for (let k = 0; k < bh; k++) { const sx = x + Math.floor((bh - k) / 3); R(c, sx, base - 1 - k, 3, 1); R(shade(c, 0.2), sx, base - 1 - k, 1, 1); R(shade(c, -0.35), sx + 2, base - 1 - k, 1, 1); }
      x += Math.floor(bh / 3) + 4; lean = true; continue;
    }
    if (roll < 0.22) { x += 1; continue; } // a gap where a book was taken out
    lean = false;
    const bw = rng.int(2, 4), bh = rng.int(Math.max(4, maxH - 5), maxH), c = rng.pick(BOOK_LEATHER), y = base - bh;
    R(c, x, y, bw, bh); R(shade(c, 0.22), x, y, 1, bh); R(shade(c, -0.35), x + bw - 1, y, 1, bh); R(shade(c, -0.2), x, y, bw, 1); // spine, light edge, shadow edge, worn top
    if (bh >= 6) { R('#c8a050', x, y + 2, bw, 1); R('#c8a050', x, y + bh - 3, bw, 1); } // gilt bands
    if (bh >= 9 && bw >= 3 && rng.chance(0.5)) R(shade(c, -0.45), x + 1, y + 4, bw - 2, 2); // a dark title label
    if (rng.chance(0.25)) R(shade(c, 0.3), x + 1, y + 1 + rng.int(0, bh - 3), 1, 1); // scuffed leather
    x += bw;
  }
}
// the bookcase and the floor stack use the same books
{ const _ps = propSprite, cache = new Map(); propSprite = function (kind, region, variant = 0) {
  if (kind !== 'p_shelf' && kind !== 'p_books') return _ps.apply(this, arguments);
  const key = kind + ':' + variant; let s = cache.get(key); if (s) return s;
  const rng = new RNG('books' + kind + variant), wood = '#5a3a22', woodD = '#3a2414', woodL = '#7a5432'; let g;
  if (kind === 'p_shelf') {
    g = new PG(26, 44); const R = (c, a, b, w, h) => g.rect(a, b, w, h, c);
    R(woodD, 0, 2, 26, 42); R('#1a1008', 2, 4, 22, 39); R(woodL, 0, 2, 1, 42); R(wood, 1, 2, 1, 42); R(wood, 24, 2, 1, 42); // sides and dark back
    R(woodD, 0, 0, 26, 3); R(woodL, 0, 0, 26, 1); // crown
    for (let r = 0; r < 5; r++) { const by = 12 + r * 8; drawBookRow(R, 2, by, 22, 7, rng); R(wood, 1, by, 24, 2); R(woodL, 1, by, 24, 1); }
    R(woodD, 1, 42, 24, 2);
  } else {
    g = new PG(14, 10); const R = (c, a, b, w, h) => g.rect(a, b, w, h, c); let y = 10;
    for (const [bw, bh, ox] of [[13, 3, 0], [11, 2, 1], [12, 2, 0], [8, 2, 3]]) { const c = rng.pick(BOOK_LEATHER); y -= bh; R(c, ox, y, bw, bh); R(shade(c, 0.2), ox, y, bw, 1); R('#e8dcc0', ox + bw - 2, y + 1, 2, Math.max(1, bh - 1)); R(shade(c, -0.35), ox, y + bh - 1, bw - 2, 1); R('#c8a050', ox + 2, y + Math.min(1, bh - 1), 1, 1); }
  }
  g.outline(OUTLINE); s = { c: g.toCanvas(), lights: [] }; cache.set(key, s); return s;
}; }

// ---------- candles that look like candles (they read as white spikes before) ----------
{ const _ps = propSprite, cache = new Map(); propSprite = function (kind, region, variant = 0) {
  if (kind !== 'p_candles' && kind !== 'p_cage') return _ps.apply(this, arguments);
  const key = kind + ':' + variant; let s = cache.get(key); if (s) return s;
  const rng = new RNG('c2' + kind + variant), lights = []; let g;
  if (kind === 'p_candles') {
    g = new PG(20, 20); g.rect(1, 17, 18, 3, '#6a5a4a'); g.rect(1, 17, 18, 1, '#9a8a6a'); g.rect(3, 19, 14, 1, '#3a2e24'); // an iron dish
    for (const [x, h, w] of [[3, 7, 3], [7, 11, 4], [12, 5, 3], [15, 9, 3]]) {
      const top = 17 - h; g.rect(x, top, w, h, '#e8dcbc'); g.rect(x, top, 1, h, '#f8f0dc'); g.rect(x + w - 1, top, 1, h, '#c8b898'); // wax with light and shade
      g.set(x + rng.int(0, w - 1), top + 1, '#f8f0dc'); g.rect(x + rng.int(0, w - 1), top + 1, 1, rng.int(2, Math.max(2, h - 2)), '#f0e6cc'); // a wax drip
      const fx = x + Math.floor(w / 2); g.set(fx, top - 1, '#3a2a1a'); g.rect(fx, top - 3, 1, 2, '#ffd070'); g.set(fx, top - 4, '#fff0b0'); g.set(fx - 1, top - 2, '#ff9a40'); g.set(fx + 1, top - 2, '#ffb050'); // wick and flame
      lights.push([fx, top - 3]);
    }
  } else { // an old hanging cage on a chain, sometimes with something left inside
    const len = 6 + rng.int(0, 14); g = new PG(16, len + 20);
    for (let y = 0; y < len; y += 3) { g.rect(7, y, 2, 2, '#5a5550'); g.set(7, y + 1, '#2a2826'); }
    drawCagePG(g, 1, len, 14, 18, rng.chance(0.4));
    if (rng.chance(0.5)) { g.rect(4, len + 15, 6, 1, '#d8cdb6'); g.set(9, len + 14, '#d8cdb6'); g.set(5, len + 14, '#a2937c'); } // old bones on the floor of it
  }
  g.outline(OUTLINE); s = { c: g.toCanvas(), lights }; cache.set(key, s); return s;
}; }
function drawCagePG(g, x, y, w, h, open) {
  const I = '#3a3a42', IL = '#6a6a74';
  g.rect(x + Math.floor(w / 2) - 1, y, 2, 2, I); // ring
  g.rect(x + 2, y + 2, w - 4, 1, I); g.rect(x + 1, y + 3, w - 2, 1, IL); // domed top
  for (let k = 0; k < w; k += 3) { g.rect(x + k, y + 4, 1, h - 6, I); g.set(x + k, y + 4, IL); } g.rect(x + w - 1, y + 4, 1, h - 6, I);
  g.rect(x, y + Math.floor(h / 2), w, 1, I); g.rect(x, y + h - 2, w, 2, '#4a4a52'); g.rect(x, y + h - 2, w, 1, IL); // middle band and base
  if (open) { g.rect(x + w, y + 6, 1, h - 9, I); g.rect(x + w + 1, y + 7, 1, h - 11, I); } // the little door hangs open
}
for (const th of ['crypt', 'ruins', 'storage', 'forge']) if (ROOM_THEMES[th] && !ROOM_THEMES[th].ceil.includes('p_cage')) ROOM_THEMES[th].ceil.push('p_cage');

// draws a cage straight to a canvas: used by the Keeper's cages and the trapped wisps
function drawCage(ctx, x, y, w, h, open) {
  const R = (c, a, b, ww, hh) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, ww, hh); }, I = '#3a3a42', IL = '#7a7a84';
  R(OUTLINE, Math.floor(w / 2) - 2, -1, 4, 4); R(I, Math.floor(w / 2) - 1, 0, 2, 2);
  R(OUTLINE, 1, 1, w - 2, 4); R(I, 2, 2, w - 4, 1); R(IL, 1, 3, w - 2, 1);
  for (let k = 0; k < w; k += 3) { R(OUTLINE, k - 1 < 0 ? 0 : k - 1 + 1, 4, 1, h - 6); R(I, k, 4, 1, h - 6); R(IL, k, 4, 1, 1); } R(I, w - 1, 4, 1, h - 6);
  R(I, 0, Math.floor(h / 2), w, 1); R(OUTLINE, -1, h - 3, w + 2, 4); R('#4a4a52', 0, h - 2, w, 2); R(IL, 0, h - 2, w, 1);
  if (open) { R(I, w, 6, 1, h - 9); R(I, w + 1, 7, 1, h - 11); R(I, w + 2, 8, 1, h - 13); }
}

// ---------- the Familiar Keeper keeps every familiar you own (except the one with you) in its own cage ----------
ENT.famcage = class extends Ent {
  init() { this.w = 20; this.h = 24; this.top0 = this.y; }
  fam() { const own = (G.save.familiars || []).filter(t => t !== G.save.activeFam); return own[this.slot]; }
  draw(ctx, cx, cy) {
    const sway = Math.round(Math.sin(G.frame / 70 + this.slot * 1.7) * 1), x = Math.round(this.x - cx) + sway, y = Math.round(this.y - cy), f = this.fam();
    ctx.fillStyle = '#2a2a2e'; ctx.fillRect(Math.round(this.x - cx) + 10, Math.round(this.ceil - cy), 1, this.y - this.ceil); // its chain
    if (f) { const fr = familiarSprites(f)[Math.floor((G.frame + this.slot * 7) / 10) % 3].c; ctx.drawImage(fr, x + 1, y + 1 + (Math.floor(G.frame / 30 + this.slot) % 2)); }
    else { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 1, y + 5, 18, 16); }
    drawCage(ctx, x, y, 20, 24, !f);
    const p = G.players.find(q => !q.remote); if (f && p && Math.abs(p.cx - this.cx) < 14) drawText(ctx, FAMILIARS[f].name, Math.round(this.cx - cx), y + 27, '#e8dcc0', { align: 'center', outline: OUTLINE });
  }
  light() { const f = this.fam(); return f ? { r: 22, color: FAMILIARS[f].color, a: 0.45 } : null; }
};
{ const o = getRoom; getRoom = function (id) {
  const r = o.apply(this, arguments);
  if (id === 'h3' && r && !r._cages) { r._cages = true;
    const slots = [[70, 46], [100, 52], [130, 46], [206, 50], [236, 44], [266, 52], [316, 46], [85, 92], [115, 98], [145, 92], [190, 96], [221, 90], [251, 98], [301, 92]];
    slots.forEach(([x, y], k) => r.ents.push({ type: 'famcage', slot: k, x: x - 10, y, tx: -1, ty: -1, ceil: 38 }));
  }
  return r;
}; }

// ---------- trapped wisps: cages hang in the dungeons and wilds; strike one open to set the wisp free ----------
ENT.wispcage = class extends Ent {
  init() { this.w = 16; this.h = 20; this.open = this.flag(); this.hittable = !this.open; this.flyT = 0; }
  hit(src) {
    if (this.open) return; if (Net.isGuest) { Net.send({ k: 'hitEnt', uid: this.uid }); return; }
    this.open = true; this.hittable = false; this.setFlag(); this.flyT = 1; G.save.wispsFreed = (G.save.wispsFreed || 0) + 1;
    Audio2.fx('clank'); Audio2.fx('solve', 0.6); FX.burst(this.cx, this.cy, '#c8e8ff', 16, { up: true });
    giveLoot({ glimmer: 12 + (G.room.dIndex || 0) * 4 }, this.cx, this.cy, true); UI.toast('A trapped wisp flutters free. It leaves a little glimmer behind.');
  }
  update() { super.update(); if (this.flyT > 0 && this.flyT < 120) this.flyT++; }
  netState() { return this.open ? 1 : 0; } setNetState(v) { if (v && !this.open) { this.open = true; this.hittable = false; this.flyT = 1; } }
  draw(ctx, cx, cy) {
    const sway = this.open ? 0 : Math.round(Math.sin(G.frame / 50 + this.x) * 1), x = Math.round(this.x - cx) + sway, y = Math.round(this.y - cy);
    for (let yy = this.ceil; yy < this.y; yy += 3) { ctx.fillStyle = '#5a5550'; ctx.fillRect(Math.round(this.x - cx) + 7, Math.round(yy - cy), 2, 2); }
    const wisp = (wx, wy, a) => { ctx.globalAlpha = a; ctx.fillStyle = '#c8e8ff'; ctx.fillRect(wx - 2, wy - 2, 5, 5); ctx.fillStyle = '#ffffff'; ctx.fillRect(wx - 1, wy - 1, 3, 3); ctx.fillStyle = '#0c0a14'; ctx.fillRect(wx - 1, wy, 1, 1); ctx.fillRect(wx + 1, wy, 1, 1); ctx.globalAlpha = 1; };
    if (!this.open) wisp(x + 8, y + 11 + (Math.floor(G.frame / 20) % 2), 1);
    else if (this.flyT < 120) wisp(x + 8 + Math.round(Math.sin(this.flyT / 8) * 6), y + 11 - this.flyT * 1.5, 1 - this.flyT / 120);
    drawCage(ctx, x, y, 16, 20, this.open);
  }
  light() { return !this.open ? { r: 26, color: '#a8d8ff', a: 0.6 } : this.flyT < 120 ? { r: 20, color: '#a8d8ff', a: 0.4 * (1 - this.flyT / 120), dy: -this.flyT * 1.5 } : null; }
};
{ const o = getRoom; getRoom = function (id) {
  const r = o.apply(this, arguments);
  if (r && !r._wcage && (r.kind === 'dungeon' || r.kind === 'wilds')) { r._wcage = true;
    const rng = new RNG(hashStr(r.id + ':wcage')); if (!rng.chance(0.4)) return r;
    const T = (x, y) => (x < 0 || y < 0 || x >= r.w || y >= r.h) ? T_SOLID : r.tiles[y * r.w + x], c = [];
    for (let x = 5; x < r.w - 5; x += 2) for (let y = 1; y < r.h - 9; y++) {
      if (T(x, y) !== T_SOLID || T(x, y + 1) !== T_AIR) continue;
      let fy = y + 1; while (fy < r.h && T(x, fy) === T_AIR) fy++;
      if (fy - y < 8 || T(x, fy) !== T_SOLID) continue;
      if (r.ents.some(e => e.tx !== undefined && Math.abs(e.tx - x) < 5 && e.ty > y && e.ty <= fy)) continue;
      c.push([x, y, fy]); break;
    }
    if (c.length) { const [x, y, fy] = c[rng.int(0, c.length - 1)], top = fy * TS - 20 - 46; r.ents.push({ type: 'wispcage', id: 'wcage', tx: x, ty: y + 1, x: x * TS, y: Math.max((y + 2) * TS, top), ceil: (y + 1) * TS }); }
  }
  return r;
}; }
