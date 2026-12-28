// ===== Level types: not every floor is a crypt =====
// Each dungeon now walks you through different kinds of places on its way down: forests under the open sky,
// open-air ruins, natural caves, and the old crypts. The chamber layouts (jumps, puzzles, fights) stay the same;
// what changes is the place around them: the walls, the sky, the light, the props and what hangs overhead.
'use strict';
const LEVEL_TYPES = {
  crypt: { style: 'brick', amb: 0.52, themes: ['crypt', 'library', 'shrine'], names: { mild: 'Crypt', cold: 'Frozen Crypt', hot: 'Ashen Crypt' } },
  cave: { style: 'rock', amb: 0.5, themes: ['crystal', 'overgrown', 'storage'], names: { mild: 'Caverns', cold: 'Ice Caves', hot: 'Magma Caves' } },
  forest: { style: 'rock', amb: 0.76, outdoor: true, themes: ['overgrown', 'camp'], names: { mild: 'Deepwood', cold: 'Frostwood', hot: 'Ashwood' } },
  ruins: { style: 'brick', amb: 0.72, outdoor: true, themes: ['ruins', 'graveyard', 'shrine'], names: { mild: 'Open Ruins', cold: 'Frozen Ruins', hot: 'Scorched Ruins' } }
};
// the way down through each dungeon: outside first, then under the earth, then the old halls at the bottom
const LEVEL_PLANS = [
  ['forest', 'cave', 'crypt'], ['ruins', 'cave', 'crypt'], ['cave', 'forest', 'crypt'], ['forest', 'ruins', 'cave'],
  ['ruins', 'crypt', 'crypt'], ['cave', 'cave', 'crypt'], ['forest', 'forest', 'cave'], ['ruins', 'ruins', 'crypt']
];
function levelTypeOf(i, f) {
  if (i === 19 && f === 'boss') return 'crypt'; // the last fight stays in the dark
  const plan = LEVEL_PLANS[i % LEVEL_PLANS.length], F = DUNGEONS[i].floors, ff = f === 'boss' ? F - 1 : f;
  return plan[Math.round(ff * (plan.length - 1) / Math.max(1, F - 1))];
}
function levelTypeName(t, i) { const temp = BIOMES[biomeOf(i)].temp; return LEVEL_TYPES[t].names[temp] || LEVEL_TYPES[t].names.mild; }

// out in the open the stone above you is no roof: everything above the lowest row of it shows the sky.
// Only stone that is boxed in by more stone is hidden, so no hidden block can ever touch a space you can stand in.
function makeSkyMask(r) {
  const W = r.w, H = r.h, T = r.tiles, top = new Array(W).fill(0), keep = new Set();
  for (let x = 0; x < W; x++) { let y = 0; while (y < H && T[y * W + x] === T_SOLID) y++; top[x] = y; }
  for (const e of r.ents) { // anything hanging from the roof keeps its stone
    if (e.type === 'enemy' || e.type === 'mood' || e.type === 'darkzone' || e.type === 'wind' || e.type === 'reset') continue;
    const ex = Math.floor(e.x / TS), ey = Math.floor(e.y / TS); if (ex < 0 || ex >= W) continue;
    if (ey <= top[ex] + 1 || e.hang) for (let k = -1; k <= 1; k++) keep.add(ex + k);
  }
  const m = new Uint8Array(W * H); let any = 0;
  for (let x = 0; x < W; x++) {
    if (keep.has(x)) continue;
    const v = Math.min(top[x - 1] ?? top[x], top[x], top[x + 1] ?? top[x]) - 1;
    for (let y = 0; y < v; y++) if (T[y * W + x] === T_SOLID) { m[y * W + x] = 1; any++; }
  }
  return any ? m : null;
}
function applyLevelType(r, t, i) {
  const L = LEVEL_TYPES[t]; r.levelType = t; r.style = L.style; r.ambient = L.amb; r.levelName = levelTypeName(t, i);
  if (r.kind === 'dungeon') r.sub = (r.sub || '') + '  \u00B7  ' + r.levelName;
  // the props suit the place: coffins in crypts, crystals in caves, ferns and stumps in the woods, broken pillars in the ruins
  const rng = new RNG('props' + r.id), ok = new Set(), floors = [], ceils = [];
  for (const k of L.themes) { const th = ROOM_THEMES[k]; th.floor.forEach(p => { ok.add(p); floors.push(p); }); th.ceil.forEach(p => { ok.add(p); ceils.push(p); }); }
  for (const e of r.ents) if (e.type === 'structure' && /^p_/.test(e.kind) && !ok.has(e.kind)) e.kind = rng.pick(e.hang ? (ceils.length ? ceils : ['p_roots']) : floors);
  if (L.outdoor) r.skyMask = makeSkyMask(r);
}
{ const o = buildFloor; buildFloor = function (i, f) { const r = o.apply(this, arguments); applyLevelType(r, levelTypeOf(i, f), i); return r; }; }
{ const o = buildBoss; buildBoss = function (i) { const r = o.apply(this, arguments); applyLevelType(r, levelTypeOf(i, 'boss'), i); return r; }; }

// ---------- drawing ----------
{ const o = renderRoom; renderRoom = function (room) {
  let c;
  if (room.skyMask) { // draw the room as if the hidden stone were open sky
    const real = room.tiles, view = real.slice(); for (let k = 0; k < view.length; k++) if (room.skyMask[k]) view[k] = T_AIR;
    room.tiles = view; try { c = o.call(this, room); } finally { room.tiles = real; }
  } else c = o.call(this, room);
  try { if (room.levelType === 'forest') dressForest(room, c); else if (room.levelType === 'ruins') dressRuins(room, c); else if (room.levelType === 'cave') dressCave(room, c); } catch (e) { console.warn('level dressing', e); }
  return c;
}; }
const isMasked = (room, tx, ty) => !!(room.skyMask && tx >= 0 && tx < room.w && ty >= 0 && room.skyMask[ty * room.w + tx]);
const shownSolid = (room, tx, ty) => tx >= 0 && tx < room.w && ty >= 0 && ty < room.h && isSolidT(room.tiles[ty * room.w + tx]) && !isMasked(room, tx, ty);
// a leafy canopy along the stone overhead, with vines hanging out of it
function dressForest(room, c) {
  const x = c.getContext('2d'), pal = REGIONS[room.region], rng = new RNG(room.seed + 777), temp = room.temp;
  const leaf = temp === 'hot' ? ['#2a1a14', '#4a2a1a', '#6a3a1e', '#a0522a'] : temp === 'cold' ? ['#1e3438', '#2e4e50', '#d8eef4', '#ffffff'] : [shade(pal.top, -0.55), shade(pal.top, -0.32), shade(pal.top, -0.1), pal.top2];
  const blob = (cx, cy, r) => { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) { const d = xx * xx + yy * yy; if (d > r * r + r * 0.6) continue; const lit = xx + yy < -r * 0.5, edge = d > (r - 1) * (r - 1); x.fillStyle = edge ? leaf[0] : lit ? leaf[2] : leaf[1]; x.fillRect(cx + xx, cy + yy, 1, 1); } if (r >= 3 && temp === 'cold') { x.fillStyle = leaf[3]; x.fillRect(cx - r + 2, cy - r + 1, r, 1); } };
  for (let tx = 0; tx < room.w; tx++) {
    // the lowest visible stone of the roof in this column
    let ty = 0; while (ty < room.h && isMasked(room, tx, ty)) ty++;
    if (!ty || !shownSolid(room, tx, ty) || shownSolid(room, tx, ty + 1)) continue;
    const X = tx * TS, Y = ty * TS;
    for (let k = 0; k < 4; k++) blob(X + rng.int(0, 15), Y + rng.int(-6, 12), rng.int(3, 6)); // leaves around and below the branch
    if (rng.chance(0.4)) blob(X + rng.int(0, 15), Y - rng.int(4, 9), rng.int(4, 7)); // treetops poking into the sky
    if (rng.chance(0.3)) { const vx = X + rng.int(2, 13), len = rng.int(8, 30); for (let k = 0; k < len; k++) { const sx = vx + Math.round(Math.sin(k / 4) * 1); if (shownSolid(room, Math.floor(sx / TS), Math.floor((Y + 16 + k) / TS))) break; x.fillStyle = k % 5 === 0 ? leaf[2] : leaf[1]; x.fillRect(sx, Y + 16 + k, 1, 1); if (k % 5 === 2) x.fillRect(sx + 1, Y + 16 + k, 1, 1); } }
  }
}
// broken stone overhead: moss along the top, chunks missing, roots trailing down
function dressRuins(room, c) {
  const x = c.getContext('2d'), pal = REGIONS[room.region], rng = new RNG(room.seed + 778), moss = room.temp === 'cold' ? '#e8f4f8' : room.temp === 'hot' ? '#5a4a40' : pal.top;
  for (let tx = 0; tx < room.w; tx++) {
    let ty = 0; while (ty < room.h && isMasked(room, tx, ty)) ty++;
    if (!ty || !shownSolid(room, tx, ty)) continue;
    const X = tx * TS, Y = ty * TS;
    for (let px = 0; px < TS; px++) { const h = nz(X + px, ty, 41) > 0.5 ? 2 : 1; x.fillStyle = moss; x.fillRect(X + px, Y - h + 1, 1, h); }
    if (rng.chance(0.18)) { const bx = X + rng.int(2, 9), bw = rng.int(3, 6); x.clearRect(bx, Y - 1, bw, 3); x.fillStyle = OUTLINE; x.fillRect(bx, Y + 2, bw, 1); } // a bite out of the masonry
  }
}
// rough stone teeth hanging from cave roofs (small, so nobody mistakes them for the falling kind)
function dressCave(room, c) {
  const x = c.getContext('2d'), pal = REGIONS[room.region], rng = new RNG(room.seed + 779);
  for (let ty = 1; ty < room.h - 1; ty++) for (let tx = 0; tx < room.w; tx++) {
    if (!shownSolid(room, tx, ty) || shownSolid(room, tx, ty + 1) || room.tiles[(ty + 1) * room.w + tx] !== T_AIR || !rng.chance(0.35)) continue;
    const X = tx * TS + rng.int(2, 11), Y = (ty + 1) * TS, len = rng.int(3, 7), w = rng.int(2, 3);
    for (let k = 0; k < len; k++) { const ww = Math.max(1, Math.round(w * (1 - k / len))); x.fillStyle = OUTLINE; x.fillRect(X - ww - 1, Y + k, ww * 2 + 2, 1); x.fillStyle = k < 2 ? pal.rock[2] : pal.rock[1]; x.fillRect(X - ww, Y + k, ww * 2, 1); }
    x.fillStyle = pal.rock[3]; x.fillRect(X - 1, Y, 1, Math.max(1, len - 2));
  }
}
// what stands behind each kind of place
{ const o = loadRoom; loadRoom = function (id) {
  const room = getRoom(id), first = !room.tileCanvas, r = o.apply(this, arguments);
  if (first && room.levelType) { const L = LEVEL_TYPES[room.levelType]; if (L.outdoor) room.backCanvas = null; else if (room.levelType === 'cave') room.backCanvas = renderCaveWall(room); }
  return r;
}; }
{ const o = drawParallax; drawParallax = function () { // forests get trees in every layer, ruins keep their far-off broken columns
  const r = G.room; if (!r || r.levelType !== 'forest') return o.apply(this, arguments);
  const k = r.kind; r.kind = 'village'; try { return o.apply(this, arguments); } finally { r.kind = k; }
}; }
{ const o = drawShafts; drawShafts = function () { // sunlight falls through where there is sky
  const r = G.room; if (!r || !r.levelType || !LEVEL_TYPES[r.levelType].outdoor) return o.apply(this, arguments);
  const k = r.kind; r.kind = 'wilds'; try { return o.apply(this, arguments); } finally { r.kind = k; }
}; }
