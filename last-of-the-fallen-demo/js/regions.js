// ===== Region looks: which land gets which look, and drawing it into the game =====
// Mosslight Wood and Frostmere Pass keep their kits (kits.js). Every land after them gets two looks of its own:
// one for the open air (the roads between dungeons and the outdoor floors) and one for under the ground.
// Only what you see changes: the chambers, jumps, puzzles and fights stay exactly as they were, so saves and co-op are untouched.
'use strict';
const BIOME_KITS = { 2: ['cinder', 'magma'], 3: ['hamlet', 'cellar'], 4: ['glass', 'glass'], 5: ['ramparts', 'forge'], 6: ['ossuary', 'ossuary'], 7: ['gloam', 'gloam'] };
for (let i = 6; i < 20; i++) KIT_WILDS[i] = BIOME_KITS[biomeOf(i)][0];
const RK = {
  cinder: { name: 'Cinder Flats', tex: RKT.basalt, mood: 'cinderfall', shaft: '#ff7a30', scenery: ['k_basalt', 'k_basalt', 'k_charred'], landmark: [7, 'k_ribs'], floor: ['k_shard', 'k_vent', 'p_rubble'], ceil: ['k_stal'], slab: 'rk_basalt',
    top(P, X, Y, r, L) { P(X, Y, 16, 2, '#6a6260'); P(X, Y + 2, 16, 1, '#3a3434'); for (let k = 0; k < 3; k++) P(X + r.int(0, 15), Y - 1, r.int(1, 3), 1, '#7a7270'); if (r.chance(0.12)) { const cx = X + r.int(2, 13); P(cx, Y, 2, 1, '#ff7a2a'); P(cx, Y + 1, 1, r.int(2, 6), '#c84010'); L(cx, Y, 22, '#ff6a20', 0.45); } },
    bot(P, X, Y, r) { if (r.chance(0.45)) { const sx = X + r.int(2, 12), h = r.int(3, 9); for (let j = 0; j < h; j++) P(sx, Y + 16 + j, j < h - 3 ? 2 : 1, 1, '#1a1314'); } },
    spike: 'obsidian' },
  magma: { name: 'Magma Tubes', deep: true, tex: RKT.basalt, mood: 'cinderfall', shaft: null, floor: ['k_vent', 'k_shard', 'p_rubble'], ceil: ['k_stal', 'k_stal', 'p_chain'], slab: 'rk_basalt',
    top(P, X, Y, r, L) { P(X, Y, 16, 2, '#3a2a26'); if (r.chance(0.5)) { P(X, Y + 2, 16, 1, '#c84a10'); if (r.chance(0.3)) { P(X + r.int(0, 10), Y + 2, 5, 1, '#ffb040'); L(X + 8, Y + 2, 26, '#ff6a20', 0.5); } } else P(X, Y + 2, 16, 1, '#1a1214'); },
    bot(P, X, Y, r, L) { if (r.chance(0.55)) { const sx = X + r.int(2, 12), h = r.int(4, 12); for (let j = 0; j < h; j++) P(sx, Y + 16 + j, j < h - 3 ? 2 : 1, 1, j > h - 2 ? '#ff7a2a' : '#1a1314'); } },
    extra(P, X, Y, r, L, d) { if (d >= 1 && r.chance(0.05)) { let cx = X + r.int(3, 12); for (let j = 0; j < 16; j++) { if (j % 4 === 3) cx += r.int(-1, 1); P(cx, Y + j, 1, 1, '#ff5a10'); } L(X + 8, Y + 8, 20, '#ff5a10', 0.35); } },
    spike: 'obsidian', wall: { tex: RKT.basalt, dim: 0.42, motif: 'lava' } },
  hamlet: { name: 'Fallow Fields', tex: RKT.soil, mood: 'fieldmotes', shaft: '#ffd890', scenery: ['k_cottage', 'k_hay', 'k_fence', 'k_hay', 'k_fence'], landmark: [10, 'k_windmill'], floor: ['k_sheaf', 'p_crate', 'p_barrel', 'p_sack'], ceil: ['p_lantern'], slab: 'rk_plank',
    top(P, X, Y, r) { P(X, Y, 16, 3, '#5a7a30'); P(X, Y + 3, 16, 1, '#3a5020'); for (let k = 0; k < 7; k++) { const gx = X + r.int(0, 15), h = r.int(2, 6), wheat = r.chance(0.4); P(gx, Y - h, 1, h, wheat ? '#c8a850' : r.chance(0.5) ? '#7a9a3a' : '#8aaa4a'); if (wheat && h > 3) P(gx, Y - h - 1, 1, 2, '#e8c868'); } if (r.chance(0.08)) { const fx = X + r.int(2, 13); P(fx, Y - 4, 1, 4, '#4a6a28'); P(fx - 1, Y - 5, 3, 2, r.chance(0.5) ? '#c83a2a' : '#f0f0e0'); } },
    bot(P, X, Y, r) { if (r.chance(0.4)) { let rx = X + r.int(1, 14); const h = r.int(3, 10); for (let j = 0; j < h; j++) { if (j % 3 === 2) rx += r.int(-1, 1); P(rx, Y + 16 + j, 1, 1, '#4a3420'); } } },
    spike: 'stakes' },
  cellar: { name: 'Old Cellars', deep: true, tex: RKT.brick, mood: 'dust', shaft: null, floor: ['p_barrel', 'p_crate', 'p_sack', 'p_shelf', 'k_sheaf'], ceil: ['p_lantern', 'p_cobweb'], slab: 'rk_plank',
    top(P, X, Y, r) { P(X, Y, 16, 2, '#7a6a52'); P(X, Y + 2, 16, 1, '#3a2a1c'); for (let k = 0; k < 4; k++) if (r.chance(0.5)) { const sx = X + r.int(0, 13); P(sx, Y - 1, r.int(2, 4), 1, '#c8a860'); } },
    bot(P, X, Y, r) { if (r.chance(0.2)) { const w = r.int(6, 12), sx = X + r.int(0, 16 - w); for (let j = 0; j < w / 2; j++) P(sx + j, Y + 16 + j, w - j * 2, 1, 'rgba(210,210,210,0.18)'); } },
    spike: 'stakes', wall: { tex: RKT.brick, dim: 0.5, motif: 'cellar' } },
  glass: { name: 'Glass Hollows', deep: true, tex: RKT.glass, mood: 'glints', shaft: '#70d8ff', scenery: ['k_spire', 'k_geode', 'k_spire'], landmark: [13, 'k_glasstree'], floor: ['p_crystal', 'p_geode', 'k_geode'], ceil: ['p_crystalhang', 'p_icicle'], slab: 'rk_glass',
    top(P, X, Y, r, L) { P(X, Y, 16, 1, '#8ae0f8'); P(X, Y + 1, 16, 1, '#3a7aa0'); for (let k = 0; k < 3; k++) P(X + r.int(0, 14), Y, 2, 1, '#e0faff'); if (r.chance(0.16)) { const sx = X + r.int(2, 12), h = r.int(3, 8), vi = r.chance(0.3); for (let j = 0; j < h; j++) P(sx + Math.floor(j / 4), Y - j - 1, Math.max(1, 2 - Math.floor(j / 3)), 1, j > h - 2 ? '#ffffff' : vi ? '#a080f0' : '#5ad0ff'); if (r.chance(0.5)) L(sx, Y - 4, 22, vi ? '#a080f0' : '#5ad0ff', 0.4); } },
    bot(P, X, Y, r) { if (r.chance(0.5)) { const sx = X + r.int(1, 13), h = r.int(3, 10); for (let j = 0; j < h; j++) P(sx, Y + 16 + j, j < h - 2 ? 2 : 1, 1, j === h - 1 ? '#e0faff' : '#3ab8e8'); } },
    spike: 'crystal', wall: { tex: RKT.glass, dim: 0.5, motif: 'glass' } },
  ramparts: { name: 'Burnt Ramparts', tex: RKT.ashlar, mood: 'ashfall', shaft: '#ffb070', scenery: ['k_merlon', 'k_banner', 'k_ballista', 'k_merlon'], landmark: [16, 'k_keep'], floor: ['p_rubble', 'p_crate', 'k_spears', 'p_banner_pole'], ceil: ['p_chain'], slab: 'rk_draw',
    top(P, X, Y, r) { P(X, Y, 16, 1, '#8a8680'); P(X, Y + 1, 16, 1, '#2a2826'); for (let k = 0; k < 4; k++) P(X + r.int(0, 15), Y - 1, r.int(1, 3), 1, '#9a948c'); if (r.chance(0.07)) { const ax = X + r.int(3, 10); for (let j = 0; j < 7; j++) P(ax + j, Y - 1 - Math.floor(j / 2), 1, 1, '#4a3420'); P(ax + 7, Y - 5, 2, 2, '#c8c0b0'); } },
    bot(P, X, Y, r) { if (r.chance(0.3)) P(X + r.int(0, 10), Y + 16, r.int(3, 6), r.int(1, 3), 'rgba(10,8,6,0.5)'); },
    spike: 'iron' },
  forge: { name: 'Forge Halls', deep: true, tex: RKT.iron, mood: 'sparks', shaft: null, floor: ['p_anvil', 'p_barrel', 'p_cauldron', 'p_crate'], ceil: ['p_chain', 'p_chain', 'p_lantern'], slab: 'rk_draw',
    top(P, X, Y, r) { P(X, Y, 16, 2, '#5a606a'); P(X, Y, 16, 1, '#7a808a'); P(X, Y + 2, 16, 1, '#141416'); if ((X / 16) % 2 === 0) { P(X + 3, Y + 1, 1, 1, '#a0a6b0'); P(X + 12, Y + 1, 1, 1, '#a0a6b0'); } },
    bot(P, X, Y, r) { P(X, Y + 16, 16, 1, 'rgba(0,0,0,0.4)'); },
    spike: 'iron', wall: { tex: RKT.iron, dim: 0.45, motif: 'forge' } },
  ossuary: { name: 'Bone Galleries', deep: true, tex: RKT.lime, mood: 'dust', shaft: null, scenery: ['k_niche', 'k_bonepile', 'k_arch', 'k_niche'], landmark: [18, 'k_ossgate'], floor: ['p_skulls', 'p_bones', 'p_urn', 'p_candles', 'k_bonepile'], ceil: ['p_cobweb', 'p_chain'], slab: 'rk_stone',
    top(P, X, Y, r) { P(X, Y, 16, 1, '#8a8070'); P(X, Y + 1, 16, 1, '#3a342a'); for (let k = 0; k < 3; k++) if (r.chance(0.5)) P(X + r.int(0, 14), Y - 1, r.int(1, 3), 1, '#d0c4a8'); },
    bot(P, X, Y, r) { if (r.chance(0.35)) { let rx = X + r.int(1, 14); const h = r.int(3, 12); for (let j = 0; j < h; j++) { if (j % 4 === 3) rx += r.int(-1, 1); P(rx, Y + 16 + j, 1, 1, '#2a2016'); } } },
    extra(P, X, Y, r, L, d) { if (d >= 1 && r.chance(0.12)) { const bx = X + r.int(1, 9), by = Y + r.int(2, 12); if (r.chance(0.5)) { P(bx, by, 7, 2, '#b8ac90'); P(bx - 1, by - 1, 2, 4, '#c8bca0'); P(bx + 6, by - 1, 2, 4, '#c8bca0'); } else { P(bx, by, 6, 5, '#c0b498'); P(bx + 1, by + 2, 1, 1, '#1a140e'); P(bx + 4, by + 2, 1, 1, '#1a140e'); } } },
    spike: 'bone', wall: { tex: RKT.lime, dim: 0.42, motif: 'ossuary' } },
  gloam: { name: 'Gloamheart', deep: true, tex: RKT.gloam, mood: 'wisps', shaft: null, scenery: ['k_tendril', 'k_monolith', 'k_pod', 'k_tendril'], landmark: [19, 'k_eyestone'], floor: ['k_pod', 'k_pod', 'k_shard'], ceil: ['k_tendrilh'], slab: 'rk_vein',
    top(P, X, Y, r, L) { P(X, Y, 16, 3, '#140a1c'); P(X, Y, 16, 1, '#8a4ab0'); P(X, Y + 1, 16, 1, '#4a2a62'); if (r.chance(0.1)) { const px = X + r.int(2, 12); P(px, Y - 2, 3, 2, '#c03aa0'); P(px + 1, Y - 2, 1, 1, '#ff90e0'); L(px + 1, Y - 2, 18, '#ff50c0', 0.4); } },
    bot(P, X, Y, r) { if (r.chance(0.45)) { let rx = X + r.int(1, 14); const h = r.int(4, 14); for (let j = 0; j < h; j++) { if (j % 4 === 3) rx += r.int(-1, 1); P(rx, Y + 16 + j, j < h / 2 ? 2 : 1, 1, j === h - 1 ? '#e050b0' : '#1e0e28'); } } },
    spike: 'thorn', wall: { tex: RKT.gloamWall, dim: 0.4, motif: 'gloam' } }
};
const rkKit = r => r && r.kit && RK[r.kit] ? RK[r.kit] : null;

// ---------- which look each floor of a dungeon uses ----------
function rkRemap(r, K, seed) { const rng = new RNG(seed); for (const e of r.ents) if (e.type === 'structure' && /^p_/.test(e.kind || '')) e.kind = e.hang ? rng.pick(K.ceil) : rng.pick(K.floor); }
function rkMood(r, kind) { const ms = r.ents.filter(e => e.type === 'mood'); if (ms.length) ms.forEach(m => m.kind = kind); else r.ents.push({ type: 'mood', tx: -1, ty: -1, x: -16, y: -16, kind }); }
{ const o = applyLevelType; applyLevelType = function (r, t, i) {
  const res = o.apply(this, arguments); if (KIT_FLOORS[i]) return res;
  const pair = BIOME_KITS[biomeOf(i)]; if (!pair) return res;
  const kit = LEVEL_TYPES[t].outdoor ? pair[0] : pair[1], K = RK[kit]; r.kit = kit;
  const old = r.levelName; r.levelName = K.name; if (old && r.sub) r.sub = r.sub.replace(old, K.name);
  rkRemap(r, K, 'rkprops' + r.id); rkMood(r, K.mood);
  return res;
}; }
// ---------- the roads between dungeons ----------
{ const o = buildWilds; buildWilds = function (i) {
  const r = o.apply(this, arguments), K = RK[KIT_WILDS[i]]; if (!K || !K.scenery) return r;
  const rng = new RNG('rkwilds' + i);
  r.ents = r.ents.filter(e => !(e.type === 'structure' && (e.kind === 'bigtree' || e.kind === 'deadtree')));
  for (const e of r.ents) {
    if (e.type === 'structure' && e.kind === 'k_trunk') { e.kind = rng.pick(K.scenery); e.variant = rng.int(0, 3); }
    else if (e.type === 'structure' && /^p_/.test(e.kind || '')) e.kind = e.hang ? rng.pick(K.ceil) : rng.pick(K.floor);
    else if (e.type === 'kitpaint' && e.kind === 'log') e.kind = K.slab;
  }
  rkMood(r, K.mood);
  if (K.landmark && K.landmark[0] === i) { // the landmark of the land, partway along the road
    const W = r.w, H = r.h, T = r.tiles, at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? T_SOLID : T[y * W + x];
    const gY = x => { let y = 1; while (y < H && !(isSolidT(at(x, y)) && !isSolidT(at(x, y - 1)))) y++; return y; };
    const near = x => r.ents.some(e => (e.type === 'structure' || e.type === 'shrine' || e.type === 'portal' || e.type === 'chest') && Math.abs(e.x / TS - x) < 6);
    const mid = Math.round(W * 0.35); for (let d = 0; d < 30; d++) { let done = false; for (const x of [mid + d, mid - d]) { const y = gY(x); if (x > 8 && x < W - 30 && y < H && at(x, y - 1) === T_AIR && !near(x)) { r.ents.push({ type: 'structure', tx: x, ty: y - 1, x: x * TS, y: (y - 1) * TS, kind: K.landmark[1], variant: 0, behind: true }); done = true; break; } } if (done) break; }
  }
  return r;
}; }
// underground looks have no sun, no daylight, and no blue sky
{ const o = outdoorRoom; outdoorRoom = function (r) { const K = rkKit(r); if (K && K.deep) return false; return o.apply(this, arguments); }; }

// ---------- the sky ----------
const rkSkyCache = new Map();
function rkSkyCanvas(kit, which) {
  const key = kit + ':' + which + ':' + G.vw + 'x' + G.vh; let c = rkSkyCache.get(key); if (c) return c;
  const S = RK_SKY[kit], m = makeCanvas(G.vw, G.vh), x = m.x, P = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), w, h); };
  rkGrad(x, G.vw, G.vh, S[which]); S.extra(x, P, G.vw, G.vh, which === 'night', new RNG('rksky' + kit + which));
  rkSkyCache.set(key, m.c); return m.c;
}
{ const o = drawSky; drawSky = function (ctx) {
  const r = G.room, K = rkKit(r); if (!K) return o.apply(this, arguments);
  const S = RK_SKY[r.kit];
  if (S.under) ctx.drawImage(rkSkyCanvas(r.kit, 'under'), 0, 0);
  else { const k = typeof dayK === 'function' ? dayK() : 1; ctx.drawImage(rkSkyCanvas(r.kit, 'night'), 0, 0); if (k > 0.01) { ctx.globalAlpha = k; ctx.drawImage(rkSkyCanvas(r.kit, 'day'), 0, 0); ctx.globalAlpha = 1; } }
  if (r.kit === 'gloam') { const a = 0.12 + Math.sin(G.frame / 40) * 0.08 + Math.max(0, Math.sin(G.frame / 40 * 2)) * 0.05, ox = Math.round(G.vw * 0.66), oy = Math.round(G.vh * 0.3), g = ctx.createRadialGradient(ox, oy, 20, ox, oy, 90); g.addColorStop(0, 'rgba(255,60,170,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(ox - 90, oy - 90, 180, 180); }
  if (r.kit === 'glass') { ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const a = 0.03 + Math.sin(G.frame / 90 + k * 2) * 0.02; ctx.fillStyle = 'rgba(80,200,255,' + Math.max(0, a).toFixed(3) + ')'; const bx = ((k * 190 + G.frame * 0.1) % (G.vw + 120)) - 60; ctx.fillRect(Math.round(bx), 0, 26 + k * 8, G.vh); } ctx.globalCompositeOperation = 'source-over'; }
}; }
// ---------- background layers and foreground ----------
{ const o = kitLayers; kitLayers = function (kit) {
  if (!RK[kit]) return o.apply(this, arguments); let L = kitLayerCache.get(kit); if (L) return L; L = [];
  const W = 960, H = 420, R = new RNG('rkbg' + kit), mk = (f, fn) => { const m = makeCanvas(W, H); m.x.imageSmoothingEnabled = false; fn(m.x, (a, b, w, h, c) => { m.x.fillStyle = c; m.x.fillRect(Math.round(a), Math.round(b), w, h); }); L.push({ c: m.c, f }); };
  rkLayers(kit, mk, R, W, H); kitLayerCache.set(kit, L); return L;
}; }
{ const o = kitForeground; kitForeground = function (kit) {
  if (!RK[kit]) return o.apply(this, arguments); const key = 'fg:' + kit; let L = kitLayerCache.get(key); if (L) return L;
  const W = 1200, H = 420, R = new RNG(key), m = makeCanvas(W, H), x = m.x, P = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h); };
  rkForeground(kit, x, P, R, W, H); L = { c: m.c, f: 1.35 }; kitLayerCache.set(key, L); return L;
}; }
{ const o = drawParallax; drawParallax = function () { const r = G.room, K = rkKit(r); if (K && r.backCanvas) return; return o.apply(this, arguments); }; } // the walls of a hall stand on their own
{ const o = drawShafts; drawShafts = function (ctx, cx) {
  const r = G.room, K = rkKit(r); if (!K) return o.apply(this, arguments); if (!K.shaft || r.backCanvas) return;
  const k = K.deep ? 1 : (typeof dayK === 'function' ? 0.35 + dayK() * 0.65 : 1);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) { const bx = ((i * 210 + 60) - cx * 0.4) % (G.vw + 200) - 100, a = (0.035 + Math.sin(G.frame / 140 + i * 2) * 0.02) * k; ctx.fillStyle = rgba(K.shaft, Math.max(0, a)); ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + 30, 0); ctx.lineTo(bx + 130, G.vh); ctx.lineTo(bx + 70, G.vh); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
}; }

// ---------- the ground: each look has its own stone, its own surface, and its own spikes ----------
function rkSpike(P, X, Y, r, kind) {
  if (kind === 'obsidian' || kind === 'crystal' || kind === 'bone' || kind === 'thorn') {
    const C = { obsidian: ['#120e18', '#2a2034', '#b8a0e0'], crystal: ['#2a88c0', '#5ad0ff', '#ffffff'], bone: ['#a89c80', '#c8bca0', '#f0e8d4'], thorn: ['#0e0614', '#2a1238', '#ff60c8'] }[kind];
    for (let k = 0; k < 4; k++) { const bx = X + 1 + k * 4, h = 7 + r.int(0, 5), lean = kind === 'thorn' ? r.int(-1, 1) : 0; for (let j = 0; j < h; j++) P(bx + Math.floor(j / 3) * (lean || 0) + (kind === 'thorn' ? 0 : Math.floor(j / 4)), Y + 16 - h + j, Math.max(1, 3 - Math.floor(j / 3)), 1, j < 2 ? C[2] : j % 3 === 0 ? C[1] : C[0]); }
    P(X, Y + 14, 16, 2, C[0]); return;
  }
  if (kind === 'stakes') { for (let k = 0; k < 4; k++) { const bx = X + 1 + k * 4, h = 9 + (k % 2) * 3; P(bx, Y + 16 - h + 2, 3, h - 2, '#6a4a2a'); P(bx, Y + 16 - h + 2, 1, h - 2, '#8a6a40'); P(bx + 1, Y + 16 - h, 1, 2, '#d8c8a0'); } P(X, Y + 13, 16, 2, '#4a3420'); return; }
  for (let k = 0; k < 4; k++) { const bx = X + 1 + k * 4, h = 8 + (k % 2) * 3; for (let j = 0; j < h; j++) P(bx + Math.floor(j / 4), Y + 16 - h + j, Math.max(1, 3 - Math.floor(j / 3)), 1, j < 2 ? '#c8ccd4' : j % 3 === 0 ? '#5a3a26' : '#3a3c42'); }
  P(X, Y + 13, 16, 3, '#26282c');
}
function rkDress(room, c, K) {
  const W = room.w, H = room.h, T = room.tiles, x = c.getContext('2d'), mask = room.skyMask;
  const tile = (tx, ty) => (tx < 0 || ty < 0 || tx >= W || ty >= H) ? T_SOLID : T[ty * W + tx];
  const solid = (tx, ty) => { if (tx < 0 || ty < 0 || tx >= W || ty >= H) return true; const k = ty * W + tx; if (mask && mask[k]) return false; const t = T[k]; return t !== T_BREAK && (isSolidT(t) || (typeof T_FAKE !== 'undefined' && t === T_FAKE)); };
  const plainAir = (tx, ty) => { if (tx < 0 || ty < 0 || tx >= W || ty >= H) return false; const k = ty * W + tx; return T[k] === T_AIR || !!(mask && mask[k]); };
  // the stone itself, pixel by pixel
  const off = makeCanvas(c.width, c.height), img = off.x.createImageData(c.width, c.height), D = img.data, CW = c.width;
  const depth = new Uint8Array(W * H); for (let tx = 0; tx < W; tx++) { let d = 0; for (let ty = 0; ty < H; ty++) { if (solid(tx, ty)) { depth[ty * W + tx] = Math.min(6, d); d++; } else d = 0; } }
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    if (!solid(tx, ty)) continue; const d = depth[ty * W + tx], dk = 1 - d * 0.085;
    const oL = !solid(tx - 1, ty), oR = !solid(tx + 1, ty), oB = !solid(tx, ty + 1), X = tx * TS, Y = ty * TS;
    for (let py = 0; py < TS; py++) { const wy = Y + py; for (let px = 0; px < TS; px++) { const wx = X + px; let col = K.tex(wx, wy), k = dk;
      if ((oL && px === 0) || (oR && px === TS - 1) || (oB && py === TS - 1)) k *= 0.45; else if ((oL && px === 1) || (oR && px === TS - 2) || (oB && py === TS - 2)) k *= 0.75;
      const i = (wy * CW + wx) * 4; D[i] = col[0] * k; D[i + 1] = col[1] * k; D[i + 2] = col[2] * k; D[i + 3] = 255; } }
  }
  off.x.putImageData(img, 0, 0); x.drawImage(off.c, 0, 0);
  // the surface, the undersides, the spikes, and the lights they give
  const rng = new RNG(room.seed + 4471), P = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  if (!room.lights) room.lights = []; let nl = 0; const L = (lx, ly, r, color, a) => { if (nl++ < 46) room.lights.push({ x: lx, y: ly, r, color, a, flicker: 0.15, rk: 1 }); };
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    const X = tx * TS, Y = ty * TS, t = tile(tx, ty);
    if (t === T_SPIKE && !(mask && mask[ty * W + tx])) { x.clearRect(X, Y, TS, TS); rkSpike(P, X, Y, rng, K.spike); continue; }
    if (!solid(tx, ty)) continue;
    if (plainAir(tx, ty - 1)) { x.clearRect(X, Y - 6, TS, 6); K.top(P, X, Y, rng, L); }
    if (plainAir(tx, ty + 1) && K.bot) K.bot(P, X, Y, rng, L);
    if (K.extra) K.extra(P, X, Y, rng, L, depth[ty * W + tx]);
  }
}
{ const o = renderRoom; renderRoom = function (room) {
  const K = rkKit(room); if (!K) return o.apply(this, arguments);
  const kit = room.kit, lt = room.levelType, dd = drawDecor, bd = biomeDecor; let c;
  room.kit = null; room.levelType = null; drawDecor = () => {}; biomeDecor = () => {};
  try { c = o.apply(this, arguments); } finally { room.kit = kit; room.levelType = lt; drawDecor = dd; biomeDecor = bd; }
  if (room.lights) room.lights = room.lights.filter(l => !l.rk);
  try { rkDress(room, c, K); } catch (e) { console.warn('region dressing', e); }
  return c;
}; }

// ---------- the walls behind the halls under the ground ----------
function rkWall(room, K) {
  const Wd = K.wall, W = room.w * TS, H = room.h * TS, { c, x } = makeCanvas(W, H), img = x.createImageData(W, H), D = img.data;
  for (let y = 0; y < H; y += 2) for (let xx = 0; xx < W; xx += 2) { const col = Wd.tex(xx + 5, y + 3), k = Wd.dim * (1 - y / H * 0.25); for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const i = ((y + dy) * W + xx + dx) * 4; D[i] = col[0] * k; D[i + 1] = col[1] * k; D[i + 2] = col[2] * k; D[i + 3] = 255; } }
  x.putImageData(img, 0, 0);
  const R = new RNG(room.seed + 7781), P = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), w, h); };
  const lights = room.lights ? (room.lights = room.lights.filter(l => !l.rkw)) : null, L = (lx, ly, r, color, a) => { if (lights && lights.length < 90) lights.push({ x: lx, y: ly, r, color, a, flicker: 0.2, rkw: 1 }); };
  if (Wd.motif === 'lava') { for (let k = 0; k < W / 70; k++) { let lx = R.int(0, W), ly = R.int(0, H / 2); const len = R.int(30, 120); for (let j = 0; j < len; j++) { if (j % 3 === 2) lx += R.int(-1, 1); P(lx, ly + j, 1, 1, j % 9 < 2 ? '#ff8a30' : '#8a2a08'); } } const g = x.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, 'rgba(255,80,20,0)'); g.addColorStop(1, 'rgba(255,90,20,0.22)'); x.fillStyle = g; x.fillRect(0, H * 0.55, W, H * 0.45); }
  else if (Wd.motif === 'cellar') { const PL = ['#5a4c3c', '#4e4234', '#42382c']; for (let y = 0; y < H; y += 2) for (let xx = 0; xx < W; xx += 2) if (vnoise(xx, y, room.seed + 91, 26) < 0.58) P(xx, y, 2, 2, PL[Math.min(2, Math.floor(vnoise(xx, y, room.seed + 93, 6) * 3))]);
    for (let px = 40 + R.int(0, 40); px < W; px += 112 + R.int(0, 40)) { P(px, 0, 12, H, '#24180e'); P(px + 1, 0, 2, H, '#3a2816'); P(px + 10, 0, 2, H, '#140c06'); } for (let by = 3 * TS; by < H; by += 9 * TS) { P(0, by, W, 10, '#24180e'); P(0, by, W, 2, '#3a2816'); }
    for (let k = 0; k < W / 220; k++) { const sx = R.int(0, W - 60), sy = 9 * TS + R.int(-20, 20); P(sx, sy, 56, 3, '#3a2816'); for (let b = 0; b < 7; b++) { const bx = sx + 4 + b * 7; P(bx, sy - 9, 4, 9, R.pick(['#2a3a2a', '#3a2a1a', '#4a3a5a'])); P(bx + 1, sy - 12, 2, 3, '#2a2a2a'); } } }
  else if (Wd.motif === 'glass') { for (let k = 0; k < W / 50; k++) { const cx = R.int(0, W), w = R.int(10, 30), up = R.chance(0.5), h = R.int(40, 140); for (let j = 0; j < h; j++) { const half = Math.max(1, Math.round(w / 2 * (1 - j / h))); const y = up ? H - j : j; P(cx - half, y, half * 2, 1, 'rgba(80,190,240,0.10)'); P(cx - half, y, 1, 1, 'rgba(160,230,255,0.25)'); } } for (let k = 0; k < W / 90; k++) L(R.int(0, W), R.int(0, H), 40, '#5ad0ff', 0.2); }
  else if (Wd.motif === 'forge') { for (let by = 2 * TS; by < H; by += 6 * TS) { P(0, by, W, 6, '#1a1c20'); P(0, by, W, 1, '#4a4e56'); for (let rx = 6; rx < W; rx += 24) P(rx, by + 2, 2, 2, '#5a5e66'); }
    for (let fx = 90 + R.int(0, 80); fx < W - 40; fx += 200 + R.int(0, 80)) { const fy = 13 * TS; for (let j = 0; j < 14; j++) { const w = Math.round(Math.sqrt(196 - (14 - j) * (14 - j))); P(fx - w - 3, fy - 24 + j, w * 2 + 6, 1, '#1a1614'); } P(fx - 17, fy - 10, 34, 26, '#1a1614'); const g = x.createLinearGradient(0, fy - 20, 0, fy + 14); g.addColorStop(0, '#ff5a10'); g.addColorStop(1, '#ffd070'); x.fillStyle = g; for (let j = 0; j < 12; j++) { const w = Math.round(Math.sqrt(144 - (12 - j) * (12 - j))); x.fillRect(fx - w, fy - 22 + j, w * 2, 1); } x.fillRect(fx - 12, fy - 10, 24, 22); for (let b = -9; b <= 9; b += 6) P(fx + b, fy - 20, 2, 32, '#1a1614'); L(fx, fy, 70, '#ff7020', 0.7); } }
  else if (Wd.motif === 'ossuary') { for (let ny = 18; ny < H - 10; ny += 30) for (let nx = 8 + ((ny / 30) % 2) * 13; nx < W - 20; nx += 26) { P(nx, ny, 18, 15, '#0b0906'); P(nx, ny, 18, 3, '#161109'); const v = nz(nx, ny, room.seed); if (v < 0.55) { P(nx + 5, ny + 6, 8, 8, '#8a806a'); P(nx + 6, ny + 9, 2, 2, '#0b0906'); P(nx + 10, ny + 9, 2, 2, '#0b0906'); P(nx + 7, ny + 12, 4, 1, '#5a5244'); } else if (v < 0.85) { for (let b = 0; b < 4; b++) P(nx + 1, ny + 5 + b * 2, 16, 1, '#7a7060'); } }
    for (let ax = 100 + R.int(0, 60); ax < W - 60; ax += 260 + R.int(0, 120)) { const ay = 4 * TS; for (let j = 0; j < 30; j++) { const w = Math.round(Math.sqrt(900 - (30 - j) * (30 - j))); P(ax - w - 4, ay + j, 4, 1, '#5a5244'); P(ax + w, ay + j, 4, 1, '#5a5244'); } P(ax - 34, ay + 30, 6, H, '#4e473a'); P(ax + 28, ay + 30, 6, H, '#4e473a'); P(ax - 2, 12 * TS, 4, 4, '#e8dcc0'); P(ax - 1, 12 * TS - 3, 2, 3, '#ffb050'); L(ax, 12 * TS - 2, 46, '#ffb060', 0.55); } }
  else if (Wd.motif === 'gloam') { for (let k = 0; k < W / 40; k++) { let vx = R.int(0, W), vy = R.int(0, H), a = R.range(0, Math.PI * 2); for (let s = 0; s < 80; s++) { a += R.range(-0.25, 0.25); vx += Math.cos(a); vy += Math.sin(a); P(vx, vy, s < 40 ? 2 : 1, 1, s % 13 < 2 ? '#e050b0' : '#5a1a50'); } } for (let k = 0; k < W / 120; k++) { const px = R.int(0, W), py = R.int(H * 0.3, H); P(px - 2, py - 2, 5, 5, '#a02a80'); P(px - 1, py - 1, 2, 2, '#ff90e0'); L(px, py, 30, '#ff50c0', 0.35); } }
  const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  return c;
}
{ const o = renderCaveWall; renderCaveWall = function (room) { const K = rkKit(room); if (K && K.wall) return rkWall(room, K); return o.apply(this, arguments); }; }
{ const o = renderBackWall; renderBackWall = function (room) { const K = rkKit(room); if (K && K.wall) return rkWall(room, K); return o.apply(this, arguments); }; }

// ---------- scenery sprites, their lights, and the planks and slabs across the streams ----------
{ const o = kitSprite; kitSprite = function (kind, variant) { return rkSprite(kind, variant || 0) || o.apply(this, arguments); }; }
{ const o = ENT.structure.prototype.lights; ENT.structure.prototype.lights = function () { const L = o.apply(this, arguments), col = RK_LIGHT[this.kind]; if (col && L) for (const l of L) { l.color = col; l.a = Math.min(l.a, 0.7); } return L; }; }
{ const o = ENT.kitpaint.prototype.sprite; ENT.kitpaint.prototype.sprite = function () {
  if (!/^rk_/.test(this.kind || '')) return o.apply(this, arguments);
  const key = [this.kind, this.pw, this.ph].join(':'); let s = kitPaintCache.get(key); if (s) return s;
  const L = this.pw * TS, m = makeCanvas(L + 24, 60), x = m.x, P = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h); }, ox = 12, oy = 24, R = new RNG(key);
  const C = { rk_basalt: ['#1e1819', '#3a3133', '#ff6a1a'], rk_plank: ['#5a4028', '#8a6a40', '#3a2a18'], rk_glass: ['rgba(80,190,240,0.6)', '#d0f6ff', '#2a6a90'], rk_draw: ['#4a3420', '#6a4a2c', '#4a4e56'], rk_stone: ['#5e5848', '#847c68', '#2a241c'], rk_vein: ['#1e0e28', '#3a1e4a', '#e050b0'] }[this.kind];
  if (this.kind === 'rk_plank' || this.kind === 'rk_draw') { for (let k = 0; k < L; k += 5) { P(ox + k, oy, 4, 5, C[0]); P(ox + k, oy, 4, 1, C[1]); } P(ox - 3, oy - 10, 3, 16, C[2]); P(ox + L, oy - 10, 3, 16, C[2]); if (this.kind === 'rk_draw') { P(ox, oy + 2, L, 1, C[2]); for (let j = 0; j < 14; j++) { P(ox - 2 + j * 0.2, oy - 10 - j, 1, 1, '#6a6e76'); P(ox + L + 1 - j * 0.2, oy - 10 - j, 1, 1, '#6a6e76'); } } else { P(ox - 2, oy - 8, L + 4, 1, C[1]); } }
  else { for (let k = 0; k < L; k += 12) { const w = Math.min(11, L - k); P(ox + k, oy, w, 6, C[0]); P(ox + k, oy, w, 1, C[1]); P(ox + k + w - 1, oy, 1, 6, 'rgba(0,0,0,0.4)'); } if (this.kind === 'rk_basalt' || this.kind === 'rk_vein') for (let k = 3; k < L; k += 12) P(ox + k, oy + 6, 5, 1, C[2]); if (this.kind === 'rk_glass') for (let k = 2; k < L; k += 7) P(ox + k, oy + 1, 2, 1, '#ffffff'); }
  s = { c: m.c, ox, oy }; kitPaintCache.set(key, s); return s;
}; }

// ---------- weather of the new lands ----------
{ const o = ENT.mood.prototype.draw; const MINE = new Set(['cinderfall', 'fieldmotes', 'glints', 'ashfall', 'sparks', 'dust', 'wisps']);
  ENT.mood.prototype.draw = function (ctx, cx, cy) {
    const k = this.kind; if (!MINE.has(k)) return o.apply(this, arguments);
    if (!this.late) { this.late = true; G.lateDraw.push(c2 => this.draw(c2, cx, cy)); return; } this.late = false;
    const t = G.frame, W = G.vw + 24, H = G.vh + 24, wrap = (v, m) => ((v % m) + m) % m - 12, h1 = q => (q * 7919 % 1000) / 1000, h2 = q => (q * 104729 % 1000) / 1000;
    const dot = (x, y, w, h, col, a) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    if (k === 'cinderfall') { for (let q = 0; q < 26; q++) { const sp = 0.6 + h2(q) * 0.8, x = wrap(h1(q) * W * 7 - cx * 0.7 + Math.sin(t / 30 + q) * 4, W), y = wrap(h2(q) * H * 5 - cy * 0.7 - t * 0.35 * sp, H); dot(x, y, 1, 1, q % 3 ? '#ff8a30' : '#ffd070', 0.5 + 0.4 * Math.sin(t / 7 + q)); }
      for (let q = 0; q < 24; q++) { const sp = 0.5 + h1(q) * 0.7, x = wrap(h2(q) * W * 7 - cx * 0.8 + t * 0.15 * sp, W), y = wrap(h1(q) * H * 5 - cy * 0.8 + t * 0.3 * sp, H); dot(x, y, q % 4 ? 1 : 2, 1, '#8a8080', 0.5); } }
    else if (k === 'fieldmotes') { const day = outdoorRoom(G.room) && typeof dayK === 'function' ? dayK() : 0;
      if (day > 0.3) for (let q = 0; q < 20; q++) { const sp = 0.4 + h2(q) * 0.6, x = wrap(h1(q) * W * 7 - cx * 0.75 + t * 0.3 * sp, W), y = wrap(h2(q) * H * 5 - cy * 0.75 + Math.sin(t / 50 + q) * 8 + t * 0.05, H); dot(x, y, 1, 1, '#ffffff', 0.8); dot(x - 1, y, 3, 1, '#ffffff', 0.25); }
      else for (let q = 0; q < 26; q++) { const x = wrap(h1(q) * W * 7 - cx * 0.75 + Math.sin(t / 70 + q * 2) * 14, W), y = wrap(h2(q) * H * 5 - cy * 0.75 + Math.cos(t / 60 + q) * 10, H), a = Math.max(0, Math.sin(t / 25 + q * 1.9)); if (a > 0.05) { dot(x, y, 1, 1, '#e8ff90', a); dot(x - 1, y - 1, 3, 3, '#c8f060', a * 0.25); } } }
    else if (k === 'glints') { for (let q = 0; q < 30; q++) { const sp = 0.3 + h2(q) * 0.5, x = wrap(h1(q) * W * 7 - cx * 0.7, W), y = wrap(h2(q) * H * 5 - cy * 0.7 - t * 0.12 * sp, H), a = Math.max(0, Math.sin(t / 18 + q * 2.3)); dot(x, y, 1, 1, q % 4 ? '#a0f0ff' : '#d0b8ff', 0.3 + a * 0.6); if (a > 0.85) { dot(x - 2, y, 5, 1, '#ffffff', 0.4); dot(x, y - 2, 1, 5, '#ffffff', 0.4); } } }
    else if (k === 'ashfall') { for (let q = 0; q < 50; q++) { const sp = 0.5 + h2(q) * 0.7, x = wrap(h1(q) * W * 7 - cx * 0.8 + t * 0.2 * sp + Math.sin(t / 40 + q) * 6, W), y = wrap(h2(q) * H * 5 - cy * 0.8 + t * 0.4 * sp, H); dot(x, y, q % 5 === 0 ? 2 : 1, 1, q % 11 === 0 ? '#ff8a30' : '#b0aaa4', q % 11 === 0 ? 0.8 : 0.55); } }
    else if (k === 'sparks') { for (let q = 0; q < 22; q++) { const life = 120, ph = (t + q * 37) % life, x0 = h1(q) * W * 7 - cx * 0.9, x = wrap(x0 + (h2(q) - 0.5) * ph * 0.8, W), y = wrap(h2(q) * H * 5 - cy * 0.9 - ph * 1.1 + ph * ph * 0.006, H); dot(x, y, 1, 1, ph < 30 ? '#fff0a0' : '#ff7a20', 1 - ph / life); } }
    else if (k === 'dust') { for (let q = 0; q < 28; q++) { const x = wrap(h1(q) * W * 7 - cx * 0.7 + t * 0.06 + Math.sin(t / 80 + q) * 6, W), y = wrap(h2(q) * H * 5 - cy * 0.7 + Math.sin(t / 60 + q * 3) * 5 + t * 0.03, H); dot(x, y, 1, 1, '#d8c8a8', 0.25 + 0.2 * Math.sin(t / 30 + q)); } }
    else if (k === 'wisps') { for (let q = 0; q < 18; q++) { const sp = 0.4 + h2(q) * 0.5, x = wrap(h1(q) * W * 7 - cx * 0.7, W), y = wrap(h2(q) * H * 5 - cy * 0.7 - t * 0.3 * sp, H); for (let s = 0; s < 6; s++) dot(x + Math.sin((t - s * 4) / 14 + q) * 3, y + s * 2, 1, 2, q % 3 ? '#c050e0' : '#ff60c8', 0.5 - s * 0.07); } }
    ctx.globalAlpha = 1;
  };
}

// the drifting motes around the camera suit the land too
const RK_PARTICLE = { cinder: 'ember', magma: 'ember', hamlet: 'leaf', cellar: 'mote', glass: 'mote', ramparts: 'ember', forge: 'ember', ossuary: 'mote', gloam: 'ember' };
{ const o = FX.update; FX.update = function () { const r = G.room, k = r && RK_PARTICLE[r.kit]; if (!k) return o.apply(this, arguments); const REG = REGIONS[r.region], old = REG.particle; REG.particle = k; try { return o.apply(this, arguments); } finally { REG.particle = old; } }; }
