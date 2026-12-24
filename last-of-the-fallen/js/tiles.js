// ===== Environment art: autotiled terrain, decor, parallax, structures =====
'use strict';
const nz = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function vnoise(x, y, s, g = 10) { const x0 = Math.floor(x / g), y0 = Math.floor(y / g), fx = x / g - x0, fy = y / g - y0; const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return lerp(lerp(nz(x0, y0, s), nz(x0 + 1, y0, s), sx), lerp(nz(x0, y0 + 1, s), nz(x0 + 1, y0 + 1, s), sx), sy); }
function crisp(x) { const c = x.canvas, d = x.getImageData(0, 0, c.width, c.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; x.putImageData(d, 0, 0); }
// ---------- realistic ground under your feet: packed stones in earth, or worn flagstones in built halls ----------
function cobbleAt(gx, gy, sx, sy, seed) { // nearest jittered stone centre (cellular noise): which stone, how far from its edge, where in it
  const cx = Math.floor(gx / sx), cy = Math.floor(gy / sy); let d1 = 1e9, d2 = 1e9, id = 0, oy = 0, ox = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const X = cx + i, Y = cy + j, px = (X + 0.2 + nz(X, Y, seed) * 0.6) * sx, py = (Y + 0.2 + nz(X, Y, seed + 1) * 0.6) * sy, dx = gx - px, dy = (gy - py) * sx / sy, d = dx * dx + dy * dy;
    if (d < d1) { d2 = d1; d1 = d; id = X * 7919 + Y * 104729; ox = dx; oy = gy - py; } else if (d < d2) d2 = d;
  }
  return { id, edge: Math.sqrt(d2) - Math.sqrt(d1), dx: ox, dy: oy };
}
function groundPx(col, gx, gy, tx, ty, py, brick, grass, rk, seed, lerpC) {
  if (brick) { // flagstones along the top of built floors
    if (py < 1 || py > 7) return col;
    const sh = ty * 7 + (nz(ty, 0, seed) * 9 | 0), s = Math.floor((gx + sh) / 16), bx = (gx + sh) % 16;
    let c = lerpC(col, rk[3], 0.08 + nz(s, ty, seed + 2) * 0.22); // each slab its own tone
    if (py === 1) c = lerpC(c, rk[3], 0.45); else if (py === 2) c = lerpC(c, rk[3], 0.15);
    if (py === 7) c = lerpC(c, rk[0], 0.85); else if (py === 6) c = lerpC(c, rk[0], 0.25);
    if (bx === 0) c = lerpC(c, rk[0], 0.85); else if (bx === 1) c = lerpC(c, rk[3], 0.2); else if (bx === 15) c = lerpC(c, rk[0], 0.35);
    if (nz(s, ty, seed + 3) > 0.84 && py > 2 && bx > 2 && bx < 14 && Math.abs(bx - 4 - py * 1.2 - nz(s, ty, seed + 4) * 5) < 0.6) c = lerpC(c, rk[0], 0.7); // a crack
    const w = nz(gx, gy, seed + 5); if (w > 0.93) c = lerpC(c, rk[3], 0.3); else if (w < 0.05) c = lerpC(c, rk[0], 0.4); // worn chips
    return c;
  }
  const y0 = grass ? 5 : 2; if (py < y0 || py > 14) return col;
  const st = cobbleAt(gx, gy, 6.5, 4.6, seed + 17), keep = nz(st.id, 3, seed) > 0.12; // most cells are stones, some are just earth
  const dirt = lerpC(rk[0], [64, 46, 32], 0.3);
  let c;
  if (st.edge < 1.05 || !keep) c = lerpC(dirt, col, 0.25 + nz(gx, gy, seed + 8) * 0.2); // earth between stones
  else {
    c = lerpC(rk[1], rk[3], 0.12 + nz(st.id, 7, seed) * 0.38);
    if (st.dy < -1.1 && st.edge > 1.6) c = lerpC(c, rk[3], 0.28); // light from above on the top of each stone
    else if (st.dy > 1.1) c = lerpC(c, rk[0], 0.3);
    if (st.edge < 1.6) c = lerpC(c, rk[0], 0.2);
  }
  if (nz(gx, gy, seed + 21) > 0.975) c = lerpC(c, rk[3], 0.5); // tiny pebbles
  const fade = clamp((py - 10) / 5, 0, 1); // stones thin out into the rock below
  return lerpC(c, col, fade);
}
function renderRoom(room) {
  const pal = REGIONS[room.region], W = room.w * TS, H = room.h * TS;
  const { c, x } = makeCanvas(W, H); const img = x.createImageData(W, H); const D = img.data;
  const brick = room.style === 'brick';
  const rk = pal.rock.map(hexToRgb), topC = hexToRgb(pal.top), top2 = hexToRgb(pal.top2), ol = hexToRgb('#07070b');
  const vis = t => isSolidT(t) || t === 7; // false rock (secret hollows) is drawn as solid stone
  const solid = (tx, ty) => { if (tx < 0 || tx >= room.w || ty >= room.h) return true; if (ty < 0) return room.tiles[tx] !== T_AIR && vis(room.tiles[tx]); return vis(room.tiles[ty * room.w + tx]); };
  // depth map
  const depth = new Uint8Array(room.w * room.h).fill(9);
  for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
    if (!solid(tx, ty)) { depth[ty * room.w + tx] = 0; continue; }
    let d = 9; for (let r = 1; r <= 4 && d === 9; r++) for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) if (Math.max(Math.abs(ox), Math.abs(oy)) === r && !solid(tx + ox, ty + oy) && ty + oy >= 0) d = Math.min(d, r);
    depth[ty * room.w + tx] = d;
  }
  const put = (px, py, col, a = 1) => { const i = (py * W + px) * 4; D[i] = col[0]; D[i + 1] = col[1]; D[i + 2] = col[2]; D[i + 3] = 255 * a; };
  const lerpC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
    const t = room.tiles[ty * room.w + tx]; if (!vis(t)) continue;
    const d = depth[ty * room.w + tx];
    const airU = !solid(tx, ty - 1), airD = !solid(tx, ty + 1), airL = !solid(tx - 1, ty), airR = !solid(tx + 1, ty);
    for (let py = 0; py < TS; py++) for (let px = 0; px < TS; px++) {
      const gx = tx * TS + px, gy = ty * TS + py;
      let e = 99; if (airU) e = Math.min(e, py); if (airD) e = Math.min(e, TS - 1 - py); if (airL) e = Math.min(e, px); if (airR) e = Math.min(e, TS - 1 - px);
      // corner rounding
      if ((airU && airL && px + py < 3) || (airU && airR && (TS - 1 - px) + py < 3) || (airD && airL && px + (TS - 1 - py) < 2) || (airD && airR && (TS - 1 - px) + (TS - 1 - py) < 2)) continue;
      const n = vnoise(gx, gy, room.seed) * 0.7 + vnoise(gx, gy, room.seed + 5, 4) * 0.3 + (BAYER4[(gy & 3) * 4 + (gx & 3)] / 16 - 0.5) * 0.16, n2 = nz(gx, gy, 7);
      let col;
      const dd = d + (e < 99 ? 0 : 0); const sm = clamp((d - 1) + py / TS * 0.2, 0, 3);
      const base = sm < 1 ? lerpC(rk[2], rk[1], sm) : sm < 2 ? lerpC(rk[1], rk[0], sm - 1) : rk[0];
      col = n > 0.62 ? lerpC(base, rk[3], 0.2) : n < 0.36 ? lerpC(base, rk[0], 0.3) : base; if (d >= 2 && nz(gx >> 3, gy >> 3, room.seed + 9) > 0.93 && ((gx & 7) - 3.5) ** 2 + ((gy & 7) - 3.5) ** 2 < 9) col = lerpC(base, rk[2], (gx & 7) + (gy & 7) < 7 ? 0.6 : 0.35);
      if (brick && d <= 2) {
        const row = Math.floor(gy / 8), off = (row % 2) * 8, bx = (gx + off) % 16, by = gy % 8;
        if (by === 7 || bx === 15) col = lerpC(col, rk[0], 0.7); else if (by === 0 || bx === 0) col = lerpC(col, rk[3], 0.18);
        if (t === T_BREAK && (bx + by * 3) % 11 === 0) col = rk[0];
      } else if (t === T_BREAK && (n2 > 0.85 || (px === py && px > 3 && px < 12))) col = lerpC(col, rk[0], 0.8);
      if (e === 0) col = ol;
      else if (e === 1) col = airU ? lerpC(rk[3], col, 0.35) : lerpC(col, rk[3], 0.3);
      else if (e === 2 && airU) col = lerpC(col, rk[3], 0.15);
      if (airU && py <= 3 && !brick && room.grass !== false) { // moss/grass cap
        const gv = nz(gx, ty, 3); const lim = 2 + (gv > 0.5 ? 1 : 0) + (gv > 0.85 ? 1 : 0);
        if (py <= lim) col = py === 0 ? lerpC(topC, top2, 0.6) : (py < lim ? topC : lerpC(topC, rk[1], 0.5));
      }
      if (n2 > 0.985 && d >= 2) col = lerpC(col, hexToRgb(pal.accent), 0.25);
      if (airU && e >= 2 && t !== T_BREAK) col = groundPx(col, gx, gy, tx, ty, py, brick, room.grass !== false, rk, room.seed, lerpC);
      put(gx, gy, col);
    }
    // grass blades / hanging moss into air
    if (airU && !brick && room.grass !== false) for (let px = 0; px < TS; px++) {
      const v = nz(tx * TS + px, ty, 11); if (v > 0.55) { const hgt = v > 0.9 ? 4 : v > 0.75 ? 3 : 1 + (v > 0.65); for (let k = 1; k <= hgt; k++) { const yy = ty * TS - k; if (yy >= 0) put(tx * TS + px, yy, k === hgt ? top2 : topC); } }
    }
    if (airD && nz(tx, ty, 5) > 0.6) { const hx = tx * TS + Math.floor(nz(tx, ty, 6) * 14) + 1, len = 2 + Math.floor(nz(tx, ty, 9) * (brick ? 3 : 10)); for (let k = 0; k < len; k++) { const yy = (ty + 1) * TS + k; if (yy < H) put(hx, yy, k === len - 1 ? top2 : brick ? rk[2] : lerpC(topC, rk[1], 0.4)); } }
  }
  x.putImageData(img, 0, 0);
  // one-way platforms, spikes
  for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
    const t = room.tiles[ty * room.w + tx], X = tx * TS, Y = ty * TS;
    if (t === T_ONEWAY) {
      if (brick) { x.fillStyle = pal.rock[2]; x.fillRect(X, Y, TS, 5); x.fillStyle = pal.rock[3]; x.fillRect(X, Y, TS, 1); x.fillStyle = '#07070b'; x.fillRect(X, Y + 5, TS, 1); x.fillStyle = pal.rock[1]; x.fillRect(X + 3, Y + 6, 2, 2); x.fillRect(X + 11, Y + 6, 2, 2); }
      else { x.fillStyle = '#4a3624'; x.fillRect(X, Y, TS, 4); x.fillStyle = '#7a5a3a'; x.fillRect(X, Y, TS, 1); x.fillStyle = '#2a1c12'; x.fillRect(X + (tx % 2 ? 4 : 10), Y + 1, 1, 3); x.fillStyle = '#07070b'; x.fillRect(X, Y + 4, TS, 1); if (tileAt2(room, tx - 1, ty) !== T_ONEWAY) { x.fillStyle = '#3a2a1a'; x.fillRect(X + 1, Y + 5, 2, 5); } if (tileAt2(room, tx + 1, ty) !== T_ONEWAY) { x.fillStyle = '#3a2a1a'; x.fillRect(X + 13, Y + 5, 2, 5); } }
    } else if (t === T_SPIKE) {
      const down = isSolidT(tileAt2(room, tx, ty - 1)) && !isSolidT(tileAt2(room, tx, ty + 1));
      for (let k = 0; k < 4; k++) {
        const sx = X + k * 4, col = k % 2 ? '#c8bca0' : '#e8dcc0';
        for (let j = 0; j < 8; j++) { const w = Math.max(1, Math.round((8 - j) / 2.7)); x.fillStyle = j > 5 ? '#fff4e0' : col; const yy = down ? Y + j : Y + TS - 1 - j; x.fillRect(sx + 2 - Math.floor(w / 2), yy, w, 1); }
      }
      x.fillStyle = shade(pal.top, -0.4); x.fillRect(X, down ? Y : Y + TS - 2, TS, 2);
    }
  }
  room.lights = room.lights || [];
  drawDecor(room, x, pal);
  return c;
}
function tileAt2(room, tx, ty) { if (tx < 0 || ty < 0 || tx >= room.w || ty >= room.h) return T_SOLID; return room.tiles[ty * room.w + tx]; }

function drawDecor(room, x, pal) {
  const rng = new RNG(room.seed + 99);
  const brick = room.style === 'brick';
  for (let tx = 1; tx < room.w - 1; tx++) for (let ty = 1; ty < room.h; ty++) {
    const t = tileAt2(room, tx, ty), above = tileAt2(room, tx, ty - 1);
    if (isSolidT(t) && above === T_AIR && !room.noDecor?.[ty * room.w + tx]) {
      const X = tx * TS, Y = ty * TS, r = rng.next();
      if (r < 0.07) { // glowing mushroom cluster
        const n = 1 + rng.int(0, 2);
        for (let k = 0; k < n; k++) { const mx = X + 3 + k * 5, h = 3 + rng.int(0, 4), cw = 2 + rng.int(0, 1); x.fillStyle = '#d8d0c0'; x.fillRect(mx, Y - h, 1, h); x.fillStyle = pal.accent; x.fillRect(mx - cw, Y - h - 2, cw * 2 + 1, 2); x.fillStyle = shade(pal.accent, 0.5); x.fillRect(mx - cw + 1, Y - h - 2, cw, 1); x.fillStyle = '#07070b'; x.fillRect(mx - cw, Y - h, cw * 2 + 1, 1); }
        room.lights.push({ x: X + 8, y: Y - 6, r: 34, color: pal.accent, a: 0.55, flicker: 0.1 });
      } else if (r < 0.12 && !brick) { // fern
        x.fillStyle = shade(pal.top, -0.25); for (let k = -4; k <= 4; k++) { const hh = 6 - Math.abs(k); x.fillRect(X + 8 + k, Y - hh, 1, hh); }
        x.fillStyle = pal.top; x.fillRect(X + 8, Y - 7, 1, 7);
      } else if (r < 0.15) { // stones / bones
        x.fillStyle = pal.rock[2]; x.fillRect(X + 4, Y - 2, 4, 2); x.fillStyle = pal.rock[3]; x.fillRect(X + 4, Y - 2, 3, 1); if (rng.chance(0.4)) { x.fillStyle = '#c8c0b0'; x.fillRect(X + 9, Y - 1, 5, 1); x.fillRect(X + 9, Y - 2, 1, 1); x.fillRect(X + 13, Y - 2, 1, 1); }
      } else if (r < 0.19 && room.region >= 1) { // crystals
        const cc = pal.accent; for (const [ox, h] of [[5, 7], [8, 10], [11, 5]]) { x.fillStyle = shade(cc, -0.3); x.fillRect(X + ox, Y - h, 2, h); x.fillStyle = shade(cc, 0.4); x.fillRect(X + ox, Y - h, 1, h - 1); }
        room.lights.push({ x: X + 9, y: Y - 6, r: 30, color: cc, a: 0.45 });
      } else if (r < 0.22 && brick) { // candles
        for (const ox of [4, 9]) { x.fillStyle = '#e8dcc0'; x.fillRect(X + ox, Y - 5, 2, 5); x.fillStyle = '#ffd070'; x.fillRect(X + ox, Y - 7, 1, 2); }
        room.lights.push({ x: X + 7, y: Y - 8, r: 40, color: '#ffc070', a: 0.7, flicker: 0.25 });
      }
    }
    if (isSolidT(above) && t === T_AIR && !brick && rng.chance(0.09)) { // hanging vine
      const X = tx * TS + rng.int(2, 13), len = rng.int(6, 34);
      for (let k = 0; k < len; k++) { const sw = Math.round(Math.sin(k / 5) * 1); x.fillStyle = k % 4 === 0 ? pal.top2 : shade(pal.top, -0.2); if (tileAt2(room, Math.floor((X + sw) / TS), Math.floor((ty * TS + k) / TS)) !== T_AIR) break; x.fillRect(X + sw, ty * TS + k, 1, 1); }
      if (rng.chance(0.35)) room.lights.push({ x: X, y: ty * TS + len, r: 14, color: pal.glow, a: 0.4 });
    }
  }
}

// back wall for dungeon rooms (fixed to room)
function renderBackWall(room) {
  const pal = REGIONS[room.region], W = room.w * TS, H = room.h * TS;
  const { c, x } = makeCanvas(W, H);
  const base = mix(mix(pal.rock[1], pal.sky[0], 0.6), '#000', 0.35), dk = mix(base, '#000', 0.4), lt = mix(base, pal.rock[2], 0.25);
  x.fillStyle = base; x.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 8) for (let bx = (y / 8 % 2) * 12; bx < W; bx += 24) {
    x.fillStyle = dk; x.fillRect(bx, y + 7, 24, 1); x.fillRect(bx + 23, y, 1, 8);
    if (nz(bx, y, room.seed) > 0.8) { x.fillStyle = lt; x.fillRect(bx + 2, y + 1, 18, 1); }
    if (nz(bx, y, room.seed + 1) > 0.9) { x.fillStyle = dk; x.fillRect(bx + 3, y + 2, 14, 4); }
  }
  const rng = new RNG(room.seed + 777), deep = mix(dk, '#000', 0.35), at = (tx, ty) => tileAt2(room, tx, ty), sol = (tx, ty) => isSolidT(at(tx, ty));
  // cracks and water stains in the old masonry
  for (let k = 0; k < W / 90; k++) { let cx0 = rng.int(0, W), cy0 = rng.int(0, H - 40); x.fillStyle = deep; for (let j = 0, n = rng.int(10, 26); j < n; j++) { x.fillRect(cx0, cy0, 1, 2); cx0 += rng.int(-1, 1); cy0 += 2; } }
  for (let k = 0; k < W / 70; k++) { const sx = rng.int(0, W - 12), sy = rng.int(0, H / 2), sw = rng.int(4, 12), sh = rng.int(30, 90); for (let yy = 0; yy < sh; yy++) { x.fillStyle = rgba('#000000', 0.16 * (1 - yy / sh)); x.fillRect(sx + Math.round(Math.sin(yy / 9) * 1.5), sy + yy, sw - Math.round(yy / sh * sw * 0.5), 1); } }
  // an arcade: pillars with bases and capitals, joined by arches, some with windows and torches
  const pill = []; for (let px = 64 + (room.seed % 64); px < W; px += 160) pill.push(px);
  const archY = Math.round(H * 0.18);
  pill.forEach((px, k) => {
    x.fillStyle = dk; x.fillRect(px, 0, 20, H); x.fillStyle = lt; x.fillRect(px + 2, 0, 2, H); x.fillStyle = deep; x.fillRect(px + 17, 0, 3, H);
    x.fillStyle = lt; x.fillRect(px - 4, archY, 28, 3); x.fillStyle = deep; x.fillRect(px - 4, archY + 3, 28, 2); // capital
    for (let yy = archY + 8; yy < H; yy += 24) { x.fillStyle = deep; x.fillRect(px, yy, 20, 1); }
    const nx = pill[k + 1]; if (nx !== undefined) { // arch spanning to the next pillar
      const x0 = px + 20, x1 = nx, cxA = (x0 + x1) / 2, rA = (x1 - x0) / 2;
      for (let xx = x0; xx < x1; xx++) { const dy = Math.round(Math.sqrt(Math.max(0, rA * rA - (xx - cxA) ** 2)) * 0.45); const y0 = archY - dy; x.fillStyle = mix(dk, lt, 0.35); x.fillRect(xx, y0 - 6, 1, 6); x.fillStyle = mix(lt, '#ffffff', 0.08); x.fillRect(xx, y0 - 6, 1, 1); x.fillStyle = deep; x.fillRect(xx, y0, 1, 2); if ((xx - x0) % 12 === 0) { x.fillStyle = deep; x.fillRect(xx, y0 - 6, 1, 6); } }
    }
    if (px + 100 < W && k % 2 === 0) { // tall arched window
      const ax = px + 50, ay = H * 0.25;
      x.fillStyle = mix(dk, '#000', 0.4);
      for (let yy = 0; yy < 60; yy++) { const w = yy < 15 ? Math.round(Math.sqrt(225 - (15 - yy) ** 2)) : 15; x.fillRect(ax + 15 - w, ay + yy, w * 2, 1); }
      x.fillStyle = dk; x.fillRect(ax + 14, ay + 4, 2, 56); x.fillRect(ax, ay + 32, 30, 2); // mullions
      x.fillStyle = rgba(pal.accent, 0.1); x.fillRect(ax + 2, ay + 18, 26, 40); x.fillStyle = lt; x.fillRect(ax - 2, ay + 60, 34, 2);
      room.lights.push({ x: ax + 15, y: ay + 30, r: 70, color: pal.accent, a: 0.25 });
    }
    if (k % 2 === 1) { // wall torch on the pillar, at standing height above the nearest floor
      let ty = Math.floor(H * 0.45 / TS); const tx = Math.floor((px + 10) / TS); while (ty < room.h - 1 && !sol(tx, ty + 1)) ty++;
      const ty2 = ty - 2; if (ty2 > 1 && !sol(tx, ty2)) { const X = px + 10, Y = ty2 * TS; x.fillStyle = '#2a2420'; x.fillRect(X - 2, Y + 4, 5, 2); x.fillRect(X - 1, Y + 6, 3, 4); x.fillStyle = '#4a3a2a'; x.fillRect(X - 1, Y, 3, 4); x.fillStyle = '#ffd070'; x.fillRect(X - 1, Y - 3, 3, 3); x.fillStyle = '#fff0c0'; x.fillRect(X, Y - 2, 1, 2); x.fillStyle = '#ff9040'; x.fillRect(X, Y - 5, 1, 2);
        room.lights.push({ x: X, y: Y - 3, r: 52, color: '#ffb060', a: 0.65, flicker: 0.25 }); }
    }
  });
  drawSupports(room, x, base, dk, lt, deep, false);
  // grade darker toward bottom
  const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  return c;
}

function drawSupports(room, x, base, dk, lt, deep, cave) {
  const pal = REGIONS[room.region], at = (tx, ty) => tileAt2(room, tx, ty), sol = (tx, ty) => isSolidT(at(tx, ty));
  // supports: blocks that hang in mid-air get stone columns under them, or chains up to the roof when there is nothing to stand on
  const comp = new Int32Array(room.w * room.h).fill(-1), floating = [];
  for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
    if (comp[ty * room.w + tx] >= 0 || !sol(tx, ty) || at(tx, ty) === T_ONEWAY) continue;
    const id = floating.length, st = [[tx, ty]], cells = []; let border = false; comp[ty * room.w + tx] = id;
    while (st.length) { const [cx1, cy1] = st.pop(); cells.push([cx1, cy1]); if (cx1 === 0 || cy1 === 0 || cx1 === room.w - 1 || cy1 === room.h - 1) border = true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx1 + dx, ny = cy1 + dy; if (nx < 0 || ny < 0 || nx >= room.w || ny >= room.h) continue; const ii = ny * room.w + nx; if (comp[ii] < 0 && sol(nx, ny) && at(nx, ny) !== T_ONEWAY) { comp[ii] = id; st.push([nx, ny]); } } }
    floating.push(border || cells.length > 220 ? null : cells);
  }
  const column = cave ? (X, y0, y1) => { // a natural rock column, wider at both ends
    for (let yy = y0; yy < y1; yy++) { const t = (yy - y0) / Math.max(1, y1 - y0), w = Math.round(6 + 6 * (Math.abs(t - 0.5) * 2) ** 2 + (nz(X, yy >> 2, 3) - 0.5) * 3); x.fillStyle = mix(base, pal.rock[1], 0.35); x.fillRect(X - w, yy, w * 2, 1); x.fillStyle = lt; x.fillRect(X - w, yy, 1, 1); x.fillStyle = deep; x.fillRect(X + w - 2, yy, 2, 1); if (nz(X, yy, 5) > 0.93) { x.fillStyle = deep; x.fillRect(X - w + 3, yy, w, 1); } }
  } : (X, y0, y1) => { const w = 10; x.fillStyle = mix(base, pal.rock[1], 0.3); x.fillRect(X - w / 2, y0, w, y1 - y0); x.fillStyle = lt; x.fillRect(X - w / 2 + 1, y0, 1, y1 - y0); x.fillStyle = deep; x.fillRect(X + w / 2 - 2, y0, 2, y1 - y0);
    for (let yy = y0 + 10; yy < y1 - 4; yy += 14) { x.fillStyle = deep; x.fillRect(X - w / 2, yy, w, 1); }
    x.fillStyle = lt; x.fillRect(X - w / 2 - 2, y0, w + 4, 3); x.fillRect(X - w / 2 - 2, y1 - 4, w + 4, 4); x.fillStyle = deep; x.fillRect(X - w / 2 - 2, y0 + 3, w + 4, 1); x.fillRect(X - w / 2 - 2, y1 - 1, w + 4, 1); };
  const chain = (X, y0, y1) => { for (let yy = y0; yy < y1; yy += 4) { const odd = ((yy - y0) / 4) % 2; x.fillStyle = '#2a262e'; if (odd) x.fillRect(X - 1, yy, 3, 4); else { x.fillRect(X - 2, yy, 1, 4); x.fillRect(X + 1, yy, 1, 4); x.fillRect(X - 1, yy, 2, 1); x.fillRect(X - 1, yy + 3, 2, 1); } x.fillStyle = '#5a5662'; x.fillRect(X - (odd ? 0 : 2), yy + 1, 1, 1); } x.fillStyle = '#3a3640'; x.fillRect(X - 3, y1 - 2, 7, 2); };
  const support = (txs, botY, topY) => { // botY: first air row under the block, topY: top row of the block
    for (const tx of txs) {
      let fy = botY; while (fy < room.h && at(tx, fy) === T_AIR) fy++;
      const X = tx * TS + 8;
      if (fy < room.h && fy - botY >= 2 && fy - botY <= 11 && at(tx, fy) === T_SOLID) column(X, botY * TS, fy * TS);
      else { let cy2 = topY - 1; while (cy2 > 0 && at(tx, cy2) === T_AIR) cy2--; if (cy2 >= 0 && sol(tx, cy2) && topY - cy2 >= 2 && topY - cy2 <= 14) chain(X, (cy2 + 1) * TS, topY * TS); }
    }
  };
  for (const cells of floating) { if (!cells) continue;
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (const [cx1, cy1] of cells) { x0 = Math.min(x0, cx1); x1 = Math.max(x1, cx1); y0 = Math.min(y0, cy1); y1 = Math.max(y1, cy1); }
    const txs = x1 - x0 >= 4 ? [x0 + 1, x1 - 1] : [Math.round((x0 + x1) / 2)];
    for (const tx of txs) { let by = y1; while (by > y0 && !sol(tx, by)) by--; let ty0 = y0; while (ty0 < by && !sol(tx, ty0)) ty0++; support([tx], by + 1, ty0); }
  }
  // thin ledges: chains to the roof, or a wooden post when the floor is close
  for (let ty = 1; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
    if (at(tx, ty) !== T_ONEWAY || at(tx - 1, ty) === T_ONEWAY) continue; let ex = tx; while (at(ex + 1, ty) === T_ONEWAY) ex++;
    if (sol(tx - 1, ty) || sol(ex + 1, ty)) continue; // fixed into a wall already
    for (const px of ex - tx >= 2 ? [tx, ex] : [Math.round((tx + ex) / 2)]) {
      let fy = ty + 1; while (fy < room.h && at(px, fy) === T_AIR) fy++;
      if (fy < room.h && at(px, fy) === T_SOLID && fy - ty <= 3) { const X = px * TS + (px === tx ? 4 : 11); x.fillStyle = '#3a2c20'; x.fillRect(X - 1, ty * TS + 5, 3, (fy - ty) * TS - 5); x.fillStyle = '#5a4430'; x.fillRect(X - 1, ty * TS + 5, 1, (fy - ty) * TS - 5); }
      else { let cy2 = ty - 1; while (cy2 > 0 && at(px, cy2) === T_AIR) cy2--; if (sol(px, cy2) && ty - cy2 <= 14) chain(px * TS + (ex - tx >= 2 ? (px === tx ? 4 : 11) : 8), (cy2 + 1) * TS, ty * TS); }
    }
  }
}
// back wall for cave-style dungeon floors: rough rock, strata, roots, and natural columns holding up floating rock
function renderCaveWall(room) {
  const pal = REGIONS[room.region], W = room.w * TS, H = room.h * TS;
  const { c, x } = makeCanvas(W, H);
  const base = mix(mix(pal.rock[1], pal.sky[0], 0.55), '#000', 0.4), dk = mix(base, '#000', 0.4), lt = mix(base, pal.rock[2], 0.3), deep = mix(dk, '#000', 0.35);
  const img = x.createImageData(W, H), D = img.data, B = hexToRgb(base), L = hexToRgb(lt), K = hexToRgb(dk);
  const wob = []; for (let xx = 0; xx < W; xx += 2) wob.push(vnoise(xx, 0, room.seed, 40) * 4);
  for (let y = 0; y < H; y += 2) for (let xx = 0; xx < W; xx += 2) { // background rock in 2x2 blocks: softer, and four times quicker to build
    const n = vnoise(xx, y * 1.6, room.seed + 31, 14) * 0.65 + vnoise(xx, y, room.seed + 7, 5) * 0.35, band = Math.sin(y / 11 + wob[xx >> 1]);
    const col = n > 0.64 ? L : n < 0.34 || band > 0.93 ? K : B;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const i = ((y + dy) * W + xx + dx) * 4; D[i] = col[0]; D[i + 1] = col[1]; D[i + 2] = col[2]; D[i + 3] = 255; }
  }
  x.putImageData(img, 0, 0);
  const rng = new RNG(room.seed + 555);
  for (let k = 0; k < W / 60; k++) { let cx0 = rng.int(0, W), cy0 = rng.int(0, H - 40); x.fillStyle = deep; for (let j = 0, n = rng.int(8, 22); j < n; j++) { x.fillRect(cx0, cy0, 1, 2); cx0 += rng.int(-1, 1); cy0 += 2; } }
  for (let k = 0; k < W / 40; k++) { const rx = rng.int(0, W); let ry = 0; while (ry < H && isSolidT(tileAt2(room, Math.floor(rx / TS), Math.floor(ry / TS)))) ry += 4; const len = rng.int(10, 50); x.fillStyle = mix(pal.top, '#000', 0.55); for (let j = 0; j < len; j++) x.fillRect(rx + Math.round(Math.sin(j / 6 + k) * 1.5), ry + j, 1, 1); }
  drawSupports(room, x, base, dk, lt, deep, true);
  const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  return c;
}
// ---------- parallax ----------
const parallaxCache = new Map();
function drawTree(x, rng, bx, by, len, ang, thick, col, leafCol, depth, glowList) {
  const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len;
  x.strokeStyle = col; x.lineWidth = Math.max(1, Math.round(thick)); x.beginPath(); x.moveTo(Math.round(bx), Math.round(by)); x.lineTo(Math.round(ex), Math.round(ey)); x.stroke();
  if (depth <= 0 || len < 4) {
    if (leafCol) { x.fillStyle = leafCol; for (let k = 0; k < 10; k++) { const lx = ex + rng.range(-7, 7), ly = ey + rng.range(-5, 5); x.fillRect(Math.round(lx), Math.round(ly), rng.chance(0.3) ? 2 : 1, 1); } if (glowList) glowList.push([ex, ey]); }
    return;
  }
  const n = rng.int(2, 3);
  for (let i = 0; i < n; i++) drawTree(x, rng, ex, ey, len * rng.range(0.62, 0.8), ang + rng.range(-0.75, 0.75), thick * 0.68, col, leafCol, depth - 1, glowList);
}
function drawTreeW(x, rng, W, by, len, ang, thick, col, leafCol, depth, glowList) { const bx = rng.range(0, W), seed = rng.int(1, 1e9); for (const off of [0, -W, W]) if (bx + off > -160 && bx + off < W + 160) drawTree(x, new RNG(seed), bx + off, by, len, ang, thick, col, leafCol, depth, glowList); }
function parallaxLayers(region, kind) {
  const key = region + ':' + kind; let L = parallaxCache.get(key); if (L) return L;
  const pal = REGIONS[region], rng = new RNG(region * 31 + kind.length), W = 960, H = 420;
  L = [];
  const mk = (factor, fn, fy = 0.5) => { const { c, x } = makeCanvas(W, H); x.imageSmoothingEnabled = false; fn(x); L.push({ c, f: factor, fy }); };
  const forest = kind !== 'dungeon' && (region === 2 || region === 0 || kind === 'village');
  // far layer: cavern silhouettes & distant trees
  mk(0.12, x => {
    x.fillStyle = pal.far;
    for (let i = 0; i < W; i += 4) { const h = 60 + Math.sin(i / 70) * 30 + Math.sin(i / 23 + region) * 12; x.fillRect(i, H - h - 40, 4, h + 40); const hh = 40 + Math.sin(i / 50 + 2) * 25 + Math.sin(i / 17) * 8; x.fillRect(i, 0, 4, hh); }
    if (forest) for (let i = 0; i < 9; i++) drawTreeW(x, rng, W, H - 60, rng.range(30, 50), -Math.PI / 2 + rng.range(-0.1, 0.1), 5, pal.far, null, 4);
    crisp(x);
    // big soft glow in distance
    const gx = rng.range(200, 760), gr = x.createRadialGradient(gx, 140, 0, gx, 140, 180); gr.addColorStop(0, rgba(pal.accent, 0.18)); gr.addColorStop(1, rgba(pal.accent, 0)); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  }, 0.4);
  mk(0.3, x => {
    x.fillStyle = pal.mid;
    for (let i = 0; i < W; i += 3) { const h = 30 + Math.abs(Math.sin(i / 90 + region)) * 50 + Math.sin(i / 11) * 4; x.fillRect(i, H - h, 3, h); }
    for (let i = 0; i < 14; i++) { const sx = rng.range(0, W), sl = rng.range(20, 90); x.beginPath(); x.moveTo(sx - 8, 0); x.lineTo(sx + 8, 0); x.lineTo(sx, sl); x.fill(); }
    if (forest) {
      const glow = [];
      for (let i = 0; i < 3; i++) drawTreeW(x, rng, W, H - 20, rng.range(50, 80), -Math.PI / 2 + rng.range(-0.25, 0.25), 5, mix(pal.fog, '#c8ccd0', 0.35), null, 5);
      for (let i = 0; i < 6; i++) { const amber = region === 2 && rng.chance(0.45); drawTreeW(x, rng, W, H - 30, rng.range(40, 70), -Math.PI / 2 + rng.range(-0.15, 0.15), 7, amber ? '#2a2420' : pal.mid, amber ? pal.accent : null, 5, amber ? glow : null); }
      crisp(x);
      for (const [gx, gy] of glow) { const gr = x.createRadialGradient(gx, gy, 0, gx, gy, 26); gr.addColorStop(0, rgba(pal.accent, 0.22)); gr.addColorStop(1, rgba(pal.accent, 0)); x.fillStyle = gr; x.fillRect(gx - 26, gy - 26, 52, 52); }
    } else if (kind === 'dungeon') {
      for (let px = 40; px < W; px += rng.int(110, 190)) { x.fillRect(px, 40, 22, H); x.fillRect(px - 6, 40, 34, 8); x.fillRect(px - 4, H - 70, 30, 8); }
    }
  }, 0.5);
  mk(0.55, x => {
    x.fillStyle = pal.near;
    for (let i = 0; i < W; i += 2) { const h = 10 + Math.abs(Math.sin(i / 40 + region * 2)) * 30 + (nz(i, 0, region) > 0.9 ? 8 : 0); x.fillRect(i, H - h, 2, h); }
    for (let i = 0; i < 20; i++) { const sx = rng.range(0, W), sl = rng.range(10, 60); x.fillRect(Math.round(sx), 0, 2, sl); x.fillRect(Math.round(sx) - 1, 0, 4, sl * 0.4); }
    if (forest) for (let i = 0; i < 4; i++) drawTreeW(x, rng, W, H, rng.range(60, 100), -Math.PI / 2 + rng.range(-0.2, 0.2), 9, pal.near, null, 5);
    crisp(x);
  }, 0.6);
  parallaxCache.set(key, L); return L;
}
// foreground silhouettes (drawn in front of the action)
function foregroundLayer(region) {
  const key = 'fg' + region; let L = parallaxCache.get(key); if (L) return L;
  const W = 1200, H = 420, rng = new RNG(region + 500); const { c, x } = makeCanvas(W, H);
  x.fillStyle = '#040406';
  for (let i = 0; i < 6; i++) { const bx = rng.range(0, W); for (let k = -14; k <= 14; k++) { const h = 40 - Math.abs(k) * 2.5 + rng.range(0, 8); x.fillRect(Math.round(bx + k * 2), H - h, 2, h); } }
  for (let i = 0; i < 5; i++) { const bx = rng.range(0, W); for (let k = 0; k < 30; k++) { const len = rng.range(10, 60); x.fillRect(Math.round(bx + k * 3 + Math.sin(k) * 2), 0, 1, len); } }
  L = { c, f: 1.35 }; parallaxCache.set(key, L); return L;
}

// ---------- structures (villages, landmarks) ----------
const structCache = new Map();
function structureSprite(kind, region, variant = 0) {
  const key = kind + region + ':' + variant; let s = structCache.get(key); if (s) return s;
  const pal = REGIONS[region], rng = new RNG(variant * 17 + region);
  let g;
  if (kind === 'house') {
    const w = 56 + variant % 3 * 8, h = 44; g = new PG(w + 8, h + 24);
    const wall = mix('#5a4a3a', pal.rock[2], 0.4), wallDk = shade(wall, -0.3), roof = ['#5a3a3a', '#3a4a5a', '#4a3a5a', '#5a5040'][variant % 4];
    g.rect(4, 24, w, h - 4, wall); for (let y = 26; y < h + 20; y += 5) g.rect(4, y, w, 1, wallDk);
    g.poly([[0, 26], [w / 2 + 4, 2], [w + 8, 26]], roof, (x, y) => (y % 4 === 0) ? shade(roof, -0.3) : x < w / 2 ? shade(roof, 0.1) : roof);
    g.rect(w / 2 - 2, 44, 12, h - 24, '#2a1c14'); g.rect(w / 2 - 1, 45, 10, 1, '#4a3424'); g.set(w / 2 + 7, 56, '#d8b36a');
    for (const wx of [10, w - 12]) { g.rect(wx, 32, 9, 9, '#2a1c14'); g.rect(wx + 1, 33, 7, 7, '#ffcf78'); g.rect(wx + 4, 33, 1, 7, '#2a1c14'); g.rect(wx + 1, 36, 7, 1, '#2a1c14'); }
    g.rect(w - 8, 4, 6, 14, wallDk); g.outline(OUTLINE);
    s = { c: g.toCanvas(), lights: [[14, 36], [w - 8, 36]] };
  } else if (kind === 'lamppost') {
    g = new PG(12, 44); g.rect(5, 8, 2, 36, '#2a2826'); g.rect(4, 40, 4, 4, '#2a2826'); g.rect(6, 5, 5, 1, '#2a2826');
    g.rect(1, 6, 7, 8, '#3a3632'); g.rect(2, 7, 5, 6, '#ffd890'); g.rect(4, 7, 1, 6, '#3a3632'); g.rect(1, 5, 7, 1, '#4a4640'); g.outline(OUTLINE);
    s = { c: g.toCanvas(), lights: [[4, 10]] };
  } else if (kind === 'bigtree') { // the glowing amber tree of the reference image
    const { c, x } = makeCanvas(340, 190); const glow = [];
    drawTree(x, rng, 170, 190, 52, -Math.PI / 2, 12, '#1a1512', pal.accent, 6, glow);
    x.fillStyle = '#1a1512'; x.beginPath(); x.moveTo(152, 190); x.lineTo(163, 132); x.lineTo(177, 132); x.lineTo(188, 190); x.fill(); crisp(x);
    for (const [gx, gy] of glow) { x.fillStyle = rgba(pal.top2, 0.9); x.fillRect(Math.round(gx), Math.round(gy), 2, 2); x.fillStyle = '#fff0c0'; if (rng.chance(0.3)) x.fillRect(Math.round(gx) + 1, Math.round(gy), 1, 1); }
    s = { c, lights: glow.filter((_, i) => i % 6 === 0).map(p => [p[0], p[1]]) };
  } else if (kind === 'deadtree') {
    const { c, x } = makeCanvas(140, 170);
    drawTree(x, rng, 70, 170, 46, -Math.PI / 2 + rng.range(-0.15, 0.15), 8, '#a8aeb4', null, 6);
    drawTree(x, new RNG(variant + 3), 70, 170, 40, -Math.PI / 2, 5, '#c8ccd0', null, 4); crisp(x);
    s = { c, lights: [] };
  } else if (kind === 'stall') {
    g = new PG(52, 40); const cl = ['#7a3a3a', '#3a5a7a', '#5a7a3a', '#7a5a2a'][variant % 4];
    g.rect(4, 22, 44, 18, '#4a3624'); g.rect(4, 22, 44, 2, '#7a5a3a'); g.rect(6, 4, 2, 18, '#3a2a1a'); g.rect(44, 4, 2, 18, '#3a2a1a');
    for (let k = 0; k < 6; k++) g.poly([[2 + k * 8, 2], [10 + k * 8, 2], [10 + k * 8, 10], [6 + k * 8, 13], [2 + k * 8, 10]], k % 2 ? cl : '#e8dcc0');
    g.rect(12, 16, 4, 6, '#c04050'); g.rect(20, 17, 5, 5, '#8a8f9a'); g.rect(30, 15, 4, 7, '#e06020'); g.rect(38, 18, 4, 4, '#b8b0c8');
    g.outline(OUTLINE); s = { c: g.toCanvas(), lights: [] };
  } else if (kind === 'exitdoor') { // a small archway leading out of the dungeon
    g = new PG(30, 40); const st = pal.rock[2], stDk = pal.rock[1], stLt = pal.rock[3];
    g.rect(0, 8, 30, 32, st); g.ell(15, 9, 15, 8, st);
    for (let y = 10; y < 40; y += 6) for (let x2 = (y / 6 % 2) * 5; x2 < 30; x2 += 10) { g.rect(x2, y + 5, 10, 1, stDk); g.rect(x2 + 9, y, 1, 6, stDk); }
    g.ell(15, 14, 9, 8, '#06060a'); g.rect(6, 14, 19, 26, '#06060a');
    for (let y = 18; y < 40; y += 3) g.rect(8, y, 15, 1, '#0e0e16');
    g.rect(12, 2, 7, 4, stLt); g.set(15, 3, '#ffe8a0');
    g.outline(OUTLINE); s = { c: g.toCanvas(), lights: [[15, 3], [15, 30]] };
  } else if (kind === 'gate') { // dungeon gate arch
    g = new PG(64, 72); const st = pal.rock[2], stDk = pal.rock[1], stLt = pal.rock[3];
    g.rect(0, 8, 64, 64, st); g.poly([[0, 10], [32, 0], [64, 10]], stLt);
    for (let y = 10; y < 72; y += 8) for (let x2 = (y / 8 % 2) * 8; x2 < 64; x2 += 16) { g.rect(x2, y + 7, 16, 1, stDk); g.rect(x2 + 15, y, 1, 8, stDk); }
    g.ell(32, 36, 18, 18, '#06060a'); g.rect(14, 36, 37, 36, '#06060a');
    g.ell(32, 18, 4, 4, pal.accent); g.set(32, 18, '#fff');
    g.outline(OUTLINE); s = { c: g.toCanvas(), lights: [[32, 18]] };
  }
  structCache.set(key, s); return s;
}

// ---------- biome dressing: snow and icicles in the cold, glowing cracks and cinders in the heat ----------
function biomeDecor(room, x) {
  const temp = room.temp; if (!temp || temp === 'mild') return;
  const rng = new RNG(room.seed + 404), at = (tx, ty) => tileAt2(room, tx, ty);
  for (let ty = 1; ty < room.h - 1; ty++) for (let tx = 1; tx < room.w - 1; tx++) {
    const t = at(tx, ty), X = tx * TS, Y = ty * TS;
    if (!isSolidT(t) || t === T_ONEWAY) continue;
    const up = at(tx, ty - 1), dn = at(tx, ty + 1);
    if (temp === 'cold') {
      if (up === T_AIR) { // a drift of snow on every ledge
        for (let i = 0; i < TS; i++) { const h = 1 + (nz(X + i, ty, 21) > 0.6 ? 1 : 0) + (nz((X + i) >> 2, ty, 22) > 0.8 ? 1 : 0); x.fillStyle = '#f4f8ff'; x.fillRect(X + i, Y - h + 1, 1, h); x.fillStyle = '#c8dcf0'; x.fillRect(X + i, Y + 1, 1, 1); }
      }
      if (dn === T_AIR && rng.chance(0.3)) { // icicles hang from ceilings
        for (let k = 0; k < 2; k++) { const ix = X + rng.int(2, 13), len = rng.int(3, 9); for (let j = 0; j < len; j++) { const w = j < len / 3 ? 2 : 1; x.fillStyle = j === len - 1 ? '#ffffff' : j % 3 === 0 ? '#e6f6ff' : '#9ad8ff'; x.fillRect(ix, Y + TS + j, w, 1); } }
      }
    } else if (temp === 'hot') {
      if (up === T_AIR && rng.chance(0.16)) { // a glowing crack in the crust
        let cx = X + rng.int(2, 12), cy = Y + 2; for (let s = 0; s < rng.int(4, 9); s++) { x.fillStyle = s < 2 ? '#ffd060' : '#ff6a18'; x.fillRect(cx, cy, 1, 1); cx += rng.int(-1, 1); cy += 1; }
        room.lights.push({ x: X + 8, y: Y + 4, r: 22, color: '#ff7020', a: 0.4, flicker: 0.2 });
      }
      if (up === T_AIR && rng.chance(0.08)) { x.fillStyle = '#2a2220'; x.fillRect(X + 3, Y - 2, 5, 2); x.fillStyle = '#ff7a30'; x.fillRect(X + 5, Y - 2, 1, 1); } // cinders
      if (dn === T_AIR && rng.chance(0.12)) { const ix = X + rng.int(3, 12); x.fillStyle = '#5a1a08'; x.fillRect(ix, Y + TS, 1, 2); x.fillStyle = '#ff8030'; x.fillRect(ix, Y + TS + 2, 1, 1); } // dripping slag
    }
  }
}
{ const _rr = renderRoom; renderRoom = function (room) { const c = _rr(room); biomeDecor(room, c.getContext('2d')); return c; }; }
