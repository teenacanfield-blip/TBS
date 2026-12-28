// ===== Boss art: dark, creepy (12+) pixel designs with living, watching eyes =====
'use strict';
const BC = { VOID: '#040307', DK: '#0d0a12', B1: '#17121d', B2: '#221b2a', B3: '#2f2638', BONE: '#d8cdb6', BONE2: '#a2937c', BONE3: '#625644', RED: '#ff2b3d', RED2: '#8e0f1e', ICH: '#030205' };
const bossArtCache = new Map();
PG.prototype.flipH = function () { for (let y = 0; y < this.h; y++) { const row = this.d.slice(y * this.w, (y + 1) * this.w).reverse(); for (let x = 0; x < this.w; x++) this.d[y * this.w + x] = row[x]; } return this; };
function drips(g, x0, x1, y, rng, n, col) { for (let i = 0; i < n; i++) { const x = rng.int(x0, x1), len = rng.int(2, 8); for (let k = 0; k < len; k++) g.set(x, y + k, col); if (len > 5) g.set(x, y + len, col); } }
function teeth(g, x0, x1, y, dir, col, step = 2, len = 3) { for (let x = x0; x <= x1; x += step) for (let k = 0; k < len; k++) g.set(x, y + dir * k, k === len - 1 ? shade(col, -0.2) : col); }

function bossPose(kind, region, pose, phase = 1) {
  const key = kind + region + ':' + pose + ':' + phase; let c = bossArtCache.get(key); if (c) return c;
  const pal = REGIONS[region], rng = new RNG(kind.length * 7 + pose * 3 + phase * 31 + region);
  const eyes = []; const E = (x, y, r, t = 'w') => eyes.push([x, y, r, t]);
  const P2 = phase > 1; let g, flip = false;
  if (kind === 'bell') { // a starved husk wearing a cracked bell for a head; its mouth is full of eyes
    g = new PG(86, 72); flip = true;
    const curl = pose === 4, raise = pose === 2, slam = pose === 3, br = pose === 1 ? 1 : 0;
    const bz = '#3a2c1c', bzL = '#665032', bzD = '#1a120a', verd = '#28443a';
    if (!curl) {
      g.line(30, 54, 24, 70, BC.B1); g.line(31, 54, 25, 70, BC.B2); g.line(44, 54, 50, 70, BC.B1); g.line(45, 54, 51, 70, BC.B2);
      for (const fx of [21, 23, 25, 49, 51, 53]) g.set(fx, 71, BC.BONE2);
      g.ell(38, 46 + br, 15, 10, BC.B1, (x, y, dx, dy) => dy > 0.55 ? BC.DK : dx > 0.45 ? BC.B2 : BC.B1);
      for (let k = 0; k < 4; k++) { const yy = 41 + k * 3 + br; g.line(29 + k, yy, 47 - k, yy, BC.BONE3); g.set(30 + k, yy, BC.BONE2); g.set(46 - k, yy, BC.BONE2); }
      g.line(38, 39 + br, 38, 53 + br, BC.BONE3);
      if (P2) { g.ell(38, 47 + br, 3, 6, BC.RED2); g.line(38, 43 + br, 38, 51 + br, BC.RED); E(38, 46 + br, 1, 'r'); }
      g.line(26, 41 + br, 14, 55 + br, BC.DK); g.line(14, 55 + br, 9, 67, BC.DK); for (let f = -1; f <= 1; f++) g.line(9, 67, 6 + f * 3, 71, BC.BONE2);
      const ay = raise ? 4 : slam ? 69 : 60 + br, ax = raise ? 72 : 78, ex = raise ? 66 : 64, ey = raise ? 22 : 52 + br;
      g.line(50, 40 + br, ex, ey, BC.B1); g.line(51, 40 + br, ex + 1, ey, BC.B2); g.line(ex, ey, ax, ay, BC.B1); g.line(ex + 1, ey, ax + 1, ay, BC.B2);
      for (let f = -1; f <= 1; f++) g.line(ax, ay, ax + 5 + f, ay + (raise ? -8 : 8) + f * 2, BC.BONE);
    }
    const bx = curl ? 42 : 56, by = curl ? 48 : 32 + br, rx = curl ? 26 : 17, ry = curl ? 22 : 15;
    g.ell(bx, by, rx, ry, bz, (x, y, dx, dy) => (dx < -0.35 && dy < -0.25) ? bzL : dy > 0.62 ? bzD : (Math.round(x * 3 + y * 5) % 13 === 0 ? verd : (Math.round(x + y) % 7 === 0 ? shade(bz, -0.15) : bz)));
    g.rect(bx - rx + 2, by + ry - 3, rx * 2 - 3, 3, bzD); g.rect(bx - rx + 2, by + ry - 3, rx * 2 - 3, 1, bzL);
    g.rect(bx - 2, by - ry - 5, 5, 6, bzD); g.set(bx, by - ry - 6, bzL);
    g.line(bx - 7, by - ry + 3, bx - 2, by - 3, BC.ICH); g.line(bx - 2, by - 3, bx - 6, by + 4, BC.ICH);
    if (P2) { g.line(bx + 5, by - ry + 2, bx + 9, by, BC.RED2); g.line(bx + 9, by, bx + 5, by + 8, BC.RED2); g.set(bx + 9, by, BC.RED); g.line(bx - 12, by - 6, bx - 7, by + 2, BC.RED2); }
    const mx = bx + (curl ? 0 : 7), my = by + (curl ? 10 : 7);
    g.ell(mx, my, curl ? 16 : 9, curl ? 7 : 7, BC.VOID);
    const pts = curl ? [[-10, 0, 1], [-4, -2, 2], [2, -1, 1], [8, 1, 2], [12, -1, 1], [-1, 3, 1]] : [[-4, -2, 2], [2, -3, 1], [5, 1, 2], [-1, 3, 1], [-6, 2, 1]];
    for (const [ox, oy, r] of pts) E(mx + ox, my + oy, r);
    if (P2) { E(mx - 2, my - 5, 1, 'r'); E(mx + 6, my + 4, 1, 'r'); E(mx - 7, my - 2, 1, 'r'); }
    drips(g, bx - rx + 3, bx + rx - 3, by + ry, rng, 10, BC.ICH);
    for (let x = bx - rx + 2; x < bx + rx - 2; x += 3) if (rng.chance(0.5)) g.set(x, by - ry + 4 + rng.int(0, 2), shade(pal.top, -0.3));
  } else if (kind === 'toad') { // a bloated, vein-mapped thing with a mouth too wide for its head
    g = new PG(92, 62); flip = true;
    const cr = pose === 2, air = pose === 3, mouth = pose === 4, b = pose === 1 ? 1 : 0;
    const sk = '#5a544c', skD = '#36302c', skL = '#7a7264', vein = '#2a141c';
    const by = cr ? 38 : air ? 28 : 34 + b;
    if (!air) { g.ell(16, 54, 12, 6, skD); g.ell(68, 54, 12, 6, skD); for (const fx of [6, 9, 12, 60, 63, 66]) g.line(fx, 58, fx - 1, 61, BC.BONE2); }
    else { g.line(12, 42, 2, 60, skD); g.line(13, 42, 3, 60, skD); g.line(68, 42, 80, 60, skD); g.line(69, 42, 81, 60, skD); }
    g.ell(42, by, 33, cr ? 17 : 20, sk, (x, y, dx, dy) => dy > 0.42 ? '#8a8270' : dx < -0.55 ? skD : (dy < -0.5 && dx > -0.2) ? skL : sk);
    for (let v = 0; v < 7; v++) { let x = rng.int(14, 66), y = by - rng.int(0, 14); for (let s = 0; s < 14; s++) { g.set(x, y, vein); x += rng.int(-1, 1); y += rng.chance(0.6) ? 1 : 0; } }
    for (let k = 0; k < 9; k++) { const px = rng.int(16, 64), py = by - rng.int(-6, 15); g.ell(px, py, 1, 1, skL); g.set(px, py, shade(pal.glow, -0.2)); }
    if (mouth) {
      g.ell(64, by + 4, 22, 10, BC.VOID); g.ell(64, by + 6, 15, 5, '#2a0a12');
      teeth(g, 44, 84, by - 5, 1, BC.BONE, 3, 4); teeth(g, 45, 83, by + 13, -1, BC.BONE2, 3, 3);
      E(70, by + 5, 1, 'r');
    } else { g.line(44, by + 4, 86, by + 2, BC.VOID); g.line(44, by + 5, 86, by + 3, '#2a0a12'); for (let x = 46; x < 86; x += 4) { g.set(x, by + 3, BC.BONE); g.set(x + 2, by + 6, BC.BONE2); } }
    const ex0 = 58, ey0 = by - 15;
    for (const [ox, oy, r] of [[0, 0, 2], [7, 2, 1], [-6, 3, 1], [3, -5, 1], [10, -3, 1]]) { g.ell(ex0 + ox, ey0 + oy, r + 1, r + 0.5, skD); E(ex0 + ox, ey0 + oy, r); }
    if (P2) { g.ell(40, by + 6, 4, 11, BC.VOID); teeth(g, 37, 37, by - 3, 1, BC.BONE, 1, 1); for (let y = by - 3; y < by + 16; y += 2) { g.set(36, y, BC.BONE); g.set(44, y + 1, BC.BONE); } E(40, by + 2, 1, 'r'); E(40, by + 8, 1, 'r'); }
    drips(g, 46, 84, by + 8, rng, mouth ? 8 : 4, BC.ICH);
  } else if (kind === 'moth') { // tattered wings whose eyespots are real eyes; a skull for a face
    g = new PG(104, 70);
    const wf = pose % 4, wy = [-12, -3, 6, -3][wf];
    const wing = '#2a2030', wingD = '#140f18', wingL = '#40344a';
    const wingFn = (x, y) => nz(x >> 1, y >> 1, 77) > 0.9 ? null : (Math.round(x * 2 + y) % 9 === 0 ? wingD : y > 40 ? wingD : (nz(x, y, 5) > 0.8 ? wingL : wing));
    g.poly([[50, 30], [4, 4 + wy], [0, 36 + wy], [16, 56], [50, 40]], wing, wingFn);
    g.poly([[54, 30], [100, 4 + wy], [104, 36 + wy], [88, 56], [54, 40]], wing, (x, y) => wingFn(104 - x, y));
    for (const [ex, ey, r] of [[20, 20 + wy / 2, 3], [30, 38, 2]]) { const yy = Math.round(ey); g.ell(ex, yy, r + 2, r + 1, BC.VOID); g.ell(ex, yy, r + 3, r + 2, wingD, (x, y, dx, dy) => dx * dx + dy * dy > 0.65 ? wingD : null); E(ex, yy, r); g.ell(104 - ex, yy, r + 2, r + 1, BC.VOID); E(104 - ex, yy, r); }
    if (P2) for (const [ex, ey] of [[12, 30], [38, 18], [26, 48]]) { const yy = Math.round(ey + wy * 0.3); g.ell(ex, yy, 2, 1, BC.VOID); E(ex, yy, 1); g.ell(104 - ex, yy, 2, 1, BC.VOID); E(104 - ex, yy, 1); }
    for (let k = 0; k < 3; k++) { g.line(48, 34 + k * 5, 38 - k * 3, 62 + k * 2, BC.BONE3); g.line(56, 34 + k * 5, 66 + k * 3, 62 + k * 2, BC.BONE3); }
    g.ell(52, 38, 7, 16, BC.B2, (x, y) => y % 4 === 0 ? BC.B1 : (x % 3 === 0 ? BC.B3 : BC.B2));
    g.ell(52, 18, 9, 8, BC.BONE, (x, y, dx, dy) => dy > 0.5 ? BC.BONE2 : dx < -0.5 ? BC.BONE2 : BC.BONE);
    g.ell(48, 18, 2, 3, BC.VOID); g.ell(56, 18, 2, 3, BC.VOID); E(48, 18, 1, 'r'); E(56, 18, 1, 'r');
    g.rect(50, 24, 5, 2, BC.VOID); for (let x = 50; x < 55; x += 2) g.set(x, 24, BC.BONE);
    g.line(47, 25, 44, 30, BC.BONE2); g.line(57, 25, 60, 30, BC.BONE2);
    g.line(48, 11, 40, 0, BC.BONE2); g.line(56, 11, 64, 0, BC.BONE2); for (let k = 0; k < 4; k++) { g.set(44 - k * 2, 6 - k, BC.BONE3); g.set(60 + k * 2, 6 - k, BC.BONE3); }
  } else if (kind === 'regent') { // a headless knight; where its face should be, a single red eye floats beneath a crown of thorns
    g = new PG(62, 78); flip = true;
    const wind = pose === 1, lunge = pose === 2, air = pose === 3, lx = lunge ? 4 : 0;
    const ar = '#2a2428', arD = '#151115', arL = '#4a3e42', rust = '#5a2a1c', cape = '#1a0c12';
    const capeFn = (x, y) => (y > 66 && nz(x, y, 9) > 0.55) ? null : (y % 7 === 0 ? shade(cape, -0.3) : cape);
    g.poly([[24 - lx, 20], [12 - lx * 2, 76], [34, 72], [38, 20]], cape, capeFn);
    if (!air) { g.rect(24 + lx, 54, 6, 18, arD); g.rect(34 + lx, 54, 6, 18, arD); g.rect(22 + lx, 72, 9, 3, arD); g.rect(33 + lx, 72, 9, 3, arD); }
    else { g.rect(26, 54, 6, 12, arD); g.rect(34, 52, 6, 12, arD); }
    g.poly([[22 + lx, 20], [42 + lx, 20], [44 + lx, 56], [20 + lx, 56]], ar, (x, y) => (nz(x, y, 3) > 0.86 ? rust : x < 26 + lx ? arD : x > 39 + lx ? arL : ar));
    g.rect(20 + lx, 20, 26, 5, arL); g.rect(20 + lx, 24, 26, 1, arD); g.rect(22 + lx, 38, 22, 2, arD); g.set(32 + lx, 39, BC.RED2);
    if (P2) { g.line(24 + lx, 26, 30 + lx, 40, BC.RED2); g.line(30 + lx, 40, 27 + lx, 50, BC.RED2); g.line(40 + lx, 28, 36 + lx, 46, BC.RED2); g.set(30 + lx, 40, BC.RED); }
    g.ell(32 + lx, 18, 7, 3, BC.VOID); g.rect(26 + lx, 16, 13, 2, arD);
    const eyY = 9 + (pose === 0 ? Math.round(Math.sin(1) * 1) : 0);
    if (P2) { E(29 + lx, eyY, 1, 'r'); E(36 + lx, eyY, 1, 'r'); } else E(32 + lx, eyY, 2, 'r');
    for (let k = 0; k < 7; k++) { const tx = 24 + lx + k * 3; g.line(tx, 4, tx + (k - 3), -1 + (k % 2), BC.BONE2); g.set(tx, 4, BC.BONE3); }
    g.line(24 + lx, 4, 42 + lx, 4, BC.BONE3);
    const spear = (x0, y0, x1, y1) => { g.line(x0, y0, x1, y1, '#3a3430'); const dx = sign(x1 - x0), dy = sign(y1 - y0); g.poly([[x1 - dy * 3, y1 + dx * 3 - dy * 0], [x1 + dx * 8, y1 + dy * 8], [x1 + dy * 3, y1 - dx * 3]], BC.BONE2); g.set(x1 + dx * 4, y1 + dy * 4 + (dy ? 0 : 1), BC.RED2); };
    if (wind) spear(30, 32, 8, 6); else if (lunge) spear(36, 34, 54, 34); else if (air) spear(36, 30, 36, 66); else spear(48, 74, 48, 12);
    drips(g, 22 + lx, 44 + lx, 56, rng, 5, BC.ICH);
  } else if (kind === 'lumen') { // a drowned jelly with a pale face sleeping inside; its tentacles end in small hands
    g = new PG(78, 104); const p = pose % 4, pw = [0, 1, 2, 1][p];
    const bell = '#5e7078', bellD = '#2a343c', bellL = '#9aacb4';
    for (let k = 0; k < 8; k++) {
      const tx = 10 + k * 8; let px = tx, py = 46, last = [tx, 46];
      for (let s = 0; s < 42; s++) { const nx = tx + Math.sin(s / 6 + k + p) * (3 + s / 7); g.line(px, py, nx, 46 + s, s % 6 === 0 ? bellL : bellD); px = nx; py = 46 + s; last = [nx, 46 + s]; }
      const [hx, hy] = last.map(Math.round); g.rect(hx - 1, hy, 3, 2, '#c8beb0'); for (let f = -1; f <= 1; f++) g.line(hx + f, hy + 2, hx + f * 2, hy + 4, '#c8beb0');
    }
    g.ell(39, 30, 30 + pw, 25 - pw, bell, (x, y, dx, dy) => dy > 0.6 ? bellD : (dx < -0.3 && dy < -0.25) ? bellL : (Math.round(x) % 9 === 0 ? bellD : bell));
    g.rect(9, 48, 60, 3, bellD); for (let x = 10; x < 68; x += 4) g.set(x, 51, bellL);
    g.ell(39, 33, 8, 13, '#c8bfae', (x, y, dx, dy) => (Math.abs(dx) > 0.7 && dy > -0.2) ? '#8e8474' : dy > 0.6 ? '#a89e8c' : '#c8bfae');
    g.line(33, 36, 34, 42, '#8e8474'); g.line(45, 36, 44, 42, '#8e8474');
    if (P2) {
      g.ell(35, 29, 2, 2, BC.VOID); g.ell(43, 29, 2, 2, BC.VOID); E(35, 29, 2, 'b'); E(43, 29, 2, 'b');
      for (const ex of [34, 36, 42, 44]) g.line(ex, 31, ex + (ex % 3 === 0 ? 0 : 0), 31 + 4 + (ex % 4), BC.VOID);
      g.ell(39, 40, 2, 4, BC.VOID); g.set(39, 44, '#3a0a12');
    } else {
      g.line(33, 29, 37, 30, '#5e5446'); g.line(41, 30, 45, 29, '#5e5446'); g.line(35, 31, 35, 36, '#4a4238'); g.line(43, 31, 43, 37, '#4a4238');
      g.ell(39, 40, 1, 2, '#4a4238');
    }
    for (const [ox, oy] of [[-22, -6], [22, -6], [-14, -16], [14, -16], [0, -21]]) { g.set(39 + ox, 30 + oy, BC.VOID); E(39 + ox, 30 + oy, 1, 'r'); }
  } else if (kind === 'gloam') { // the dark itself: a mass of eyes split by a mouth, with the lantern-eye at its heart
    g = new PG(132, 132); const p = pose % 4, cx = 66, cy = 64;
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * Math.PI * 2 + p * 0.08; let px = cx, py = cy, last = [cx, cy];
      for (let s = 0; s < 44; s++) { const ang = a + Math.sin(s / 7 + p + k) * 0.35, nx = cx + Math.cos(ang) * (22 + s), ny = cy + Math.sin(ang) * (22 + s); g.line(px, py, nx, ny, s % 6 === 0 ? '#2a2048' : '#120c22'); px = nx; py = ny; last = [nx, ny]; }
      const [hx, hy] = last.map(Math.round); for (let f = -1; f <= 1; f++) g.line(hx, hy, hx + Math.round(Math.cos(a + f * 0.5) * 4), hy + Math.round(Math.sin(a + f * 0.5) * 4), '#3a3060');
    }
    g.ell(cx, cy, 34 + (p % 2), 34, '#0e0a1a', (x, y, dx, dy) => (Math.round(x * 3 + y * 5 + p) % 19 === 0) ? '#241c40' : dy > 0.55 ? '#08060e' : '#0e0a1a');
    g.ell(cx, cy + 4, 7, 20, BC.VOID); for (let y = cy - 14; y < cy + 22; y += 3) { g.set(cx - 7, y, BC.BONE); g.set(cx - 6, y + 1, BC.BONE2); g.set(cx + 7, y + 1, BC.BONE); g.set(cx + 6, y + 2, BC.BONE2); }
    E(cx, cy + 2, 3, 'l');
    const n = 10 + phase * 6; for (let i = 0; i < n; i++) { const a = rng.range(0, Math.PI * 2), r = rng.range(14, 31), ex = Math.round(cx + Math.cos(a) * r), ey = Math.round(cy + Math.sin(a) * r * 0.95); if (Math.abs(ex - cx) < 10) continue; const er = rng.chance(0.25) ? 2 : 1; g.ell(ex, ey, er + 1, er, BC.VOID); E(ex, ey, er, rng.chance(0.3) ? 'r' : 'w'); }
  }
  g.outline(OUTLINE);
  if (flip) { g.flipH(); for (const e of eyes) e[0] = g.w - 1 - e[0]; }
  c = { c: g.toCanvas(), eyes, w: g.w, h: g.h }; c.flash = whiteFlash(c.c); bossArtCache.set(key, c); return c;
}

// eyes are drawn live: they open one by one, blink, and follow the nearest wanderer
function drawBossEyes(ctx, art, x0, y0, flipped, targetX, targetY, t, openCount, alpha = 1) {
  ctx.globalAlpha = alpha;
  art.eyes.forEach((e, i) => {
    if (i >= openCount) return;
    const ex = x0 + (flipped ? art.w - 1 - e[0] : e[0]), ey = y0 + e[1], r = e[2], type = e[3];
    const lookX = clamp(Math.round((targetX - ex) / 30), -1, 1), lookY = clamp(Math.round((targetY - ey) / 30), -1, 1);
    const blink = ((t + i * 53) % 260) < 7;
    const W = r * 2 + 1, H = Math.max(2, r * 2 - 1);
    if (type === 'r') { const pulse = 0.65 + Math.sin(t / 9 + i) * 0.35; ctx.globalAlpha = alpha * pulse; ctx.fillStyle = BC.RED; ctx.fillRect(ex - (r > 1 ? 1 : 0), ey, r > 1 ? 3 : 2, r > 1 ? 2 : 1); ctx.fillStyle = '#ffc0c0'; ctx.fillRect(ex, ey, 1, 1); ctx.globalAlpha = alpha; return; }
    if (blink) { ctx.fillStyle = BC.DK; ctx.fillRect(ex - r, ey, W, 1); return; }
    const scl = type === 'b' ? '#07050a' : type === 'l' ? '#ffb040' : '#ece0c2';
    ctx.fillStyle = scl; ctx.fillRect(ex - r, ey - Math.floor(H / 2) + (r > 1 ? 0 : 0), W, H); if (r > 1) { ctx.fillRect(ex - r + 1, ey - Math.floor(H / 2) - 1, W - 2, H + 2); }
    if (type === 'l') { ctx.fillStyle = '#fff0c0'; ctx.fillRect(ex - r + 1, ey - 1, 2, 1); ctx.fillStyle = '#120808'; ctx.fillRect(ex + lookX, ey - r, 1, r * 2 + 1); return; }
    const pc = type === 'b' ? '#e8e0d0' : '#5a0010';
    ctx.fillStyle = pc; const ps = r >= 3 ? 2 : 1; ctx.fillRect(ex + lookX * Math.min(r, 2) - (ps > 1 ? 1 : 0), ey + (r > 1 ? lookY : 0), ps, ps);
    if (r >= 2 && type === 'w') { ctx.fillStyle = '#8a1424'; ctx.fillRect(ex + lookX * Math.min(r, 2) - 1, ey + (r > 1 ? lookY : 0) - 1, 1, 1); }
  });
  ctx.globalAlpha = 1;
}
