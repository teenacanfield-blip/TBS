// ===== Pits that fit their place: bubbling acid in the mild lands, magma in the volcano, jagged frost shards in the ice. And ash over the lava. =====
'use strict';
// every pit hurts the same way; only what you see changes with the heat of the biome
function pitKind(r) { r = r || G.room; return r && r.temp === 'hot' ? 'magma' : r && r.temp === 'cold' ? 'frost' : 'acid'; }
const PIT_NAMES = { acid: 'acid', magma: 'magma', frost: 'frost shards' };

// a bubble that swells on the surface, then pops in a little splash
function pitBubble(ctx, tx, ty, X, Y, seed, cols, spray) {
  const P = 96 + (seed % 5) * 9, bt = (G.frame + seed * 37) % P, bx = X + 2 + (seed * 7) % 11;
  if (bt < 42) { const r = bt < 8 ? 1 : bt < 18 ? 2 : bt < 28 ? 3 : bt < 36 ? 4 : 5; // swelling: a dome with a dark rim, a lit skin and a glint
    for (let dy = 0; dy <= r; dy++) { const hw = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)) + 0.3), yy = Y + 4 - dy;
      ctx.fillStyle = cols[3]; ctx.fillRect(bx - hw, yy, hw * 2 + 1, 1); if (hw > 0 && dy < r) { ctx.fillStyle = dy > r / 2 ? cols[0] : cols[1]; ctx.fillRect(bx - hw + 1, yy, hw * 2 - 1, 1); } }
    ctx.fillStyle = cols[2]; ctx.fillRect(bx - Math.max(0, r - 2), Y + 4 - r + 1, 1, 1); }
  else if (bt < 48) { const k = bt - 42; ctx.fillStyle = cols[0]; // the pop: a ring that breaks apart
    ctx.fillRect(bx - 4 - k, Y + 3, 2, 1); ctx.fillRect(bx + 3 + k, Y + 3, 2, 1); ctx.fillRect(bx - 2 - k, Y - k, 1, 1); ctx.fillRect(bx + 2 + k, Y - k, 1, 1); ctx.fillRect(bx, Y - 1 - k * 2, 1, 1);
    if (bt === 42) for (let i = 0; i < 6; i++) FX.add({ x: tx * TS + (bx - X), y: ty * TS + 1, vx: (i - 2.5) * 0.4, vy: -0.8 - (i % 2) * 0.5, color: spray, life: 18 + i * 3, size: 1, grav: 0.09, glow: true }); }
  // smaller bubbles rising up through the pool to the surface
  const rt = (G.frame + seed * 53) % 70; if (rt < 24) { ctx.fillStyle = cols[1]; ctx.fillRect(X + 3 + (seed * 5) % 9, Y + 15 - Math.floor(rt / 2), 1, 1); }
}

function drawAcidTile(ctx, tx, ty, X, Y, surf) {
  ctx.fillStyle = surf ? '#3a8a1a' : '#24600e'; ctx.fillRect(X, Y + (surf ? 3 : 0), TS, TS - (surf ? 3 : 0));
  ctx.fillStyle = '#1c4e0a'; for (let py = 6; py < TS; py += 5) ctx.fillRect(X + ((py * 5 + tx * 3) % 10), Y + py, 5, 1); // murk swirling below
  if (!surf) { const rt = (G.frame + tx * 41 + ty * 13) % 60; if (rt < 30) { ctx.fillStyle = '#8ae040'; ctx.fillRect(X + 4 + (tx * 7) % 8, Y + 15 - Math.floor(rt / 2), 1, 1); } return; }
  for (let i = 0; i < TS; i++) { const h = Math.round(Math.sin((tx * TS + i) / 5 + G.frame / 14) * 1.2); ctx.fillStyle = '#b8ff60'; ctx.fillRect(X + i, Y + 3 + h, 1, 1); ctx.fillStyle = '#6ad030'; ctx.fillRect(X + i, Y + 4 + h, 1, 1); }
  pitBubble(ctx, tx, ty, X, Y, tx, ['#e0ffa0', '#9af050', '#ffffff', '#174a06'], '#b8ff60');
  if (tx % 2) pitBubble(ctx, tx, ty, X + 5, Y, tx * 3 + 11, ['#e0ffa0', '#9af050', '#ffffff', '#174a06'], '#b8ff60');
  if ((G.frame + tx * 19) % 140 === 0) FX.add({ x: tx * TS + 8, y: ty * TS, vx: 0, vy: -0.25, color: '#8ae040', life: 50, size: 1 }); // a wisp of green fume
}

function drawMagmaTile(ctx, tx, ty, X, Y, surf) { // white-hot molten rock under a drifting black crust
  const t = G.frame;
  for (let py = 0; py < TS; py += 2) for (let px = 0; px < TS; px += 2) {
    const gx = tx * TS + px, gy = ty * TS + py, n = vnoise(gx + t * 0.22, gy - t * 0.09, 113, 7);
    ctx.fillStyle = n > 0.72 ? '#fff6c0' : n > 0.55 ? '#ffd040' : n > 0.32 ? '#ff8a18' : n > 0.18 ? '#d8400c' : '#8a1a06';
    ctx.fillRect(X + px, Y + py + (surf && py < 2 ? 2 : 0), 2, 2);
  }
  if (!surf) return;
  for (let i = 0; i < TS; i++) { const gx = tx * TS + i, c = vnoise(gx - t * 0.06, ty * 9, 29, 6), h = Math.round(Math.sin(gx / 6 + t / 26));
    if (c > 0.58) { ctx.fillStyle = c > 0.64 ? '#241410' : '#4a2016'; ctx.fillRect(X + i, Y + 2 + h, 1, c > 0.66 ? 3 : 2); ctx.fillStyle = '#ff7a20'; ctx.fillRect(X + i, Y + 4 + h + (c > 0.66 ? 1 : 0), 1, 1); } // crust plates with glowing seams
    else { ctx.fillStyle = '#fff8d0'; ctx.fillRect(X + i, Y + 2 + h, 1, 1); ctx.fillStyle = '#ffc040'; ctx.fillRect(X + i, Y + 3 + h, 1, 1); } }
  pitBubble(ctx, tx, ty, X, Y, tx * 5 + 3, ['#ffe070', '#ff9a20', '#ffffff', '#a0300a'], '#ffb040');
  if ((t + tx * 23) % 36 === 0) FX.add({ x: tx * TS + R.range(2, 14), y: ty * TS + 2, vx: R.range(-0.3, 0.3), vy: R.range(-1.4, -0.7), color: R.pick(['#ffd060', '#ff8a20']), life: R.int(24, 46), size: 1, grav: 0.02, glow: true });
}

function drawFrostTile(ctx, tx, ty, X, Y, surf) { // a pit of black ice bristling with jagged shards
  ctx.fillStyle = surf ? '#16304a' : '#0e2236'; ctx.fillRect(X, Y + (surf ? 4 : 0), TS, TS - (surf ? 4 : 0));
  ctx.fillStyle = '#28506e'; for (let py = 3; py < TS; py += 6) ctx.fillRect(X + ((py * 7 + tx * 5) % 10), Y + py, 4, 1); // cracks in the ice below
  if (!surf) return;
  for (let k = 0; k < 4; k++) { // shards: sharp leaning wedges of ice, a lit face and a shadowed one, a bright point at the tip
    const sx = X + 2 + k * 4 + ((tx * 3 + k) % 2), h = 7 + Math.floor(nz(tx * 4 + k, ty, 5) * 7), w = 2 + ((tx + k) % 2), lean = ((tx * 5 + k * 3) % 3 - 1) * 0.22, base = Y + TS - 1;
    for (let j = 0; j < h; j++) { const ww = Math.max(0, Math.round(w * (1 - j / h))), yy = base - j, cx0 = Math.round(sx + lean * j);
      ctx.fillStyle = '#3e78a4'; ctx.fillRect(cx0 - ww, yy, ww, 1); ctx.fillStyle = '#d8f2ff'; ctx.fillRect(cx0, yy, 1, 1); if (ww) { ctx.fillStyle = '#8ccaf0'; ctx.fillRect(cx0 + 1, yy, ww, 1); } }
    const tipx = Math.round(sx + lean * (h - 1)); ctx.fillStyle = '#ffffff'; ctx.fillRect(tipx, base - h + 1, 1, 1);
    if ((G.frame + tx * 17 + k * 29) % 160 < 5) { ctx.fillRect(tipx - 1, base - h, 3, 1); ctx.fillRect(tipx, base - h - 1, 1, 3); } // a glint runs along it
  }
  if ((G.frame + tx * 31) % 90 === 0) FX.add({ x: tx * TS + R.range(2, 14), y: ty * TS + 6, vx: R.range(-0.15, 0.15), vy: -0.2, color: '#d8f0ff', life: 60, size: 1, grav: 0 }); // cold mist curling up
}

// ---------- ash over the lava: flakes drift up off every pool, some still glowing as they cool ----------
G.ash = [];
function ashTick() {
  const r = G.room; if (!r || r.temp !== 'hot') { if (G.ash.length) G.ash = []; return; }
  const cx = G.cam.x, cy = G.cam.y, x0 = Math.max(0, Math.floor(cx / TS)), x1 = Math.min(r.w - 1, Math.ceil((cx + G.vw) / TS)), y0 = Math.max(1, Math.floor(cy / TS)), y1 = Math.min(r.h - 1, Math.ceil((cy + G.vh) / TS));
  const surf = []; for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { const t = r.tiles[ty * r.w + tx]; if ((t === T_WATER || t === T_ACID) && r.tiles[(ty - 1) * r.w + tx] !== t) surf.push([tx, ty]); }
  if (G.ash.length < 260) {
    for (let n = 0; n < Math.min(4, Math.ceil(surf.length / 10)); n++) if (surf.length && R.chance(0.55)) { const [tx, ty] = R.pick(surf); // rising off the lava
      G.ash.push({ x: tx * TS + R.range(0, TS), y: ty * TS, vx: R.range(-0.25, 0.25), vy: R.range(-0.9, -0.4), life: R.int(120, 240), t: 0, hot: R.chance(0.35), s: R.chance(0.25) ? 2 : 1, ph: R.range(0, 6) }); }
    if (R.chance(r.biome === 5 ? 0.35 : 0.12)) G.ash.push({ x: cx + R.range(-20, G.vw + 20), y: cy - 6, vx: R.range(-0.2, 0.3), vy: R.range(0.15, 0.4), life: R.int(240, 420), t: 0, hot: R.chance(0.1), s: 1, ph: R.range(0, 6) }); // ash sifting down from above
  }
  for (const a of G.ash) { a.t++; a.ph += 0.05; a.x += a.vx + Math.sin(a.ph) * 0.35; a.y += a.vy; if (a.vy < -0.15) a.vy *= 0.995; }
  G.ash = G.ash.filter(a => a.t < a.life && a.y > cy - 40 && a.y < cy + G.vh + 40);
}
function drawAsh(ctx, cx, cy) {
  for (const a of G.ash) { const X = Math.round(a.x - cx), Y = Math.round(a.y - cy); if (X < -2 || Y < -2 || X > G.vw + 2 || Y > G.vh + 2) continue;
    const k = a.t / a.life, fade = Math.min(1, a.t / 20, (a.life - a.t) / 30), heat = a.hot ? Math.max(0, 1 - a.t / 70) : 0;
    ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = heat > 0.5 ? '#ffb040' : heat > 0.15 ? '#c85a28' : (k < 0.5 ? '#8a8078' : '#5e5652');
    if (a.s > 1 && (a.t >> 3) % 2) ctx.fillRect(X, Y, 2, 1); else ctx.fillRect(X, Y, a.s, a.s); } // flakes tumble as they drift
  ctx.globalAlpha = 1;
}
{ const o = gameUpdate; gameUpdate = function () { const r = o.apply(this, arguments); if (!G.trans && G.room) ashTick(); return r; }; }
{ const o = drawWater; drawWater = function (ctx, cx, cy) { const r = o.apply(this, arguments); if (G.room && G.room.temp === 'hot') drawAsh(ctx, cx, cy); return r; }; }
