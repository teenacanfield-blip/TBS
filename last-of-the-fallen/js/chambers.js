// ===== Puzzle chamber library: hand-designed chambers assembled into dungeon floors =====
// Every chamber is 20 tiles tall. Floor surface = row 16. Openings on both sides at rows 12-15.
// Single jump clears 3 tiles up / ~4 across. Double jump ~6 up. Dash adds ~4 across.
'use strict';
const CH_H = 20, FLOOR = 16;
class Builder {
  constructor(w, h, fill = T_SOLID) { this.w = w; this.h = h; this.t = new Uint8Array(w * h).fill(fill); this.ents = []; this.markers = {}; this.exits = []; }
  set(x, y, v) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.t[y * this.w + x] = v; }
  get(x, y) { return (x >= 0 && y >= 0 && x < this.w && y < this.h) ? this.t[y * this.w + x] : T_SOLID; }
  fill(x, y, w, h, v) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, v); }
  ent(type, tx, ty, props = {}) { const e = Object.assign({ type, tx, ty }, props); this.ents.push(e); return e; }
  marker(name, tx, ty) { this.markers[name] = { tx, ty }; }
}
function chamberBase(b, ox, W, P) {
  b.fill(ox, 0, W, CH_H, T_SOLID);
  b.fill(ox + 1, 2, W - 2, 14, T_AIR);
  b.fill(ox, 12, 1, 4, T_AIR); b.fill(ox + W - 1, 12, 1, 4, T_AIR);
  // organic ceiling
  for (let x = ox + 2; x < ox + W - 2; x++) { const n = nz(x, 3, P.seed); if (n > 0.6) b.set(x, 2, T_SOLID); if (n > 0.88) b.set(x, 3, T_SOLID); }
}
const exitDoor = (b, ox, W, P, cond, extra = {}) => b.ent('door', ox + W - 2, 12, Object.assign({ h: 4, cond, latch: true, latchOnPass: true, id: P.id('door') }, extra));
function acidPit(b, x0, x1) { for (let x = x0; x <= x1; x++) { b.set(x, 16, T_ACID); b.set(x, 17, T_ACID); b.set(x, 18, T_SOLID); } }
// thin one-tile pillars across an acid pit; gaps widen with difficulty (5+ needs the double jump); some crumble
function pillarPath(b, P, x0, x1, o = {}) {
  const gMin = o.gapMin ?? (P.d > 0.45 ? 3 : 2), gMax = o.gapMax ?? (P.d < 0.3 ? 3 : P.d < 0.6 ? 4 : 5), topMin = o.topMin ?? 11, topMax = o.topMax ?? 15;
  let x = x0 - 1, top = o.startTop ?? 15; const pts = [];
  while (true) {
    const gap = P.rng.int(gMin, gMax); if (x + gap + 1 > x1 - 1) break; x += gap + 1;
    const prev = top; top = clamp(top + P.rng.int(-2, 2), topMin, topMax); if (gap >= 5 && top < prev) top = prev;
    if (o.crumble !== false && P.d > 0.45 && pts.length && P.rng.chance(0.3)) b.ent('crumble', x, top, {});
    else b.fill(x, top, 1, 18 - top, T_SOLID);
    pts.push([x, top]);
  }
  return pts;
}
function sunkPit(b, x0, x1) { for (let x = x0; x <= x1; x++) { b.set(x, 16, T_SPIKE); b.set(x, 17, T_SOLID); } }

const CHAMBERS = {
  lever_gate: { dmin: 0, dmax: 0.3, w: () => 18, build(b, ox, W, P) {
    chamberBase(b, ox, W, P); const lx = 5 + P.rng.int(0, 4); b.fill(ox + lx, 14, 4, 2, T_SOLID);
    b.ent('lever', ox + lx + 2, 13, { id: P.id('lever'), timed: Math.round(lerp(300, 180, P.d)) }); sunkPit(b, ox + W - 6, ox + W - 4); // pull it, then race the spikes to the gate P.enemy(ox + 13, 15);
    exitDoor(b, ox, W, P, { any: [P.id('lever')] });
  } },
  high_lever: { dmin: 0, dmax: 0.45, w: () => 22, build(b, ox, W, P) {
    chamberBase(b, ox, W, P);
    b.fill(ox + 3, 14, 3, 1, T_ONEWAY); b.fill(ox + 7, 12, 3, 1, T_ONEWAY); b.fill(ox + 11, 10, 3, 1, T_ONEWAY); b.fill(ox + 15, 8, 3, 1, T_ONEWAY);
    b.ent('lever', ox + 16, 7, { id: P.id('lever') }); P.enemy(ox + 10, 6, 'air'); P.enemy(ox + 16, 15);
    exitDoor(b, ox, W, P, { any: [P.id('lever')] });
  } },
  plate_block: { dmin: 0.02, dmax: 0.5, w: () => 22, build(b, ox, W, P) {
    chamberBase(b, ox, W, P); b.fill(ox + 1, 14, 6, 2, T_SOLID);
    b.ent('block', ox + 4, 13, { id: P.id('blk') }); b.ent('plate', ox + 7, 15, { id: P.id('plate') });
    b.ent('reset', ox + 2, 13, { group: P.pre }); P.enemy(ox + 11, 15);
    exitDoor(b, ox, W, P, { any: [P.id('plate')] });
  } },
  timed_lever: { dmin: 0.1, dmax: 1, w: () => 26, build(b, ox, W, P) {
    chamberBase(b, ox, W, P); sunkPit(b, ox + 7, ox + 20);
    for (const sx of [9, 12, 15, 18]) { if (P.d > 0.2 && (sx % 2 === 0 || P.d > 0.55)) b.ent('crumble', ox + sx, 15, {}); else b.fill(ox + sx, 14, 1, 3, T_SOLID); }
    const T = Math.round(lerp(250, 168, P.d)); // about 130 frames of running at the hardest, plus room to breathe
    b.ent('lever', ox + 3, 15, { id: P.id('lever'), timed: T });
    exitDoor(b, ox, W, P, { any: [P.id('lever')] });
  } },
  twin_plates: { dmin: 0.2, dmax: 1, w: () => 26, build(b, ox, W, P) {
    chamberBase(b, ox, W, P);
    b.fill(ox + 7, 14, 2, 1, T_ONEWAY); b.fill(ox + 10, 12, 6, 2, T_SOLID);
    b.ent('block', ox + 13, 11, { id: P.id('b1') }); b.ent('block', ox + 4, 15, { id: P.id('b2') });
    b.ent('plate', ox + 16, 15, { id: P.id('p1') }); b.ent('plate', ox + 21, 15, { id: P.id('p2') });
    b.ent('reset', ox + 2, 15, { group: P.pre });
   
    exitDoor(b, ox, W, P, { all: [P.id('p1'), P.id('p2')] });
  } },
  crystal_bridge: { dmin: 0.25, dmax: 1, w: () => 28, build(b, ox, W, P) {
    chamberBase(b, ox, W, P);
    b.fill(ox + 5, 16, W - 10, 2, T_AIR); for (let x = ox + 5; x <= ox + W - 6; x++) b.set(x, 18, T_SPIKE);
    b.fill(ox + 13, 16, 2, 4, T_SOLID);
    for (const x of [6, 7, 10, 11]) b.ent('cblock', ox + x, 16, { color: 'red', group: P.pre });
    for (const x of [16, 17, 20, 21]) b.ent('cblock', ox + x, 16, { color: 'blue', group: P.pre });
    b.ent('crystal', ox + 3, 15, { group: P.pre }); b.ent('crystal', ox + 14, 15, { group: P.pre });
    b.ent('colorstate', ox, 0, { group: P.pre, initColor: 'blue' });
    if (P.d > 0.5) P.enemy(ox + 18, 10, 'air');
  } },
  crystal_climb: { dmin: 0.3, dmax: 1, w: () => 22, build(b, ox, W, P) {
    chamberBase(b, ox, W, P);
    b.fill(ox + 15, 8, 6, 2, T_SOLID);
    b.ent('cblock', ox + 5, 14, { color: 'red', group: P.pre }); b.ent('cblock', ox + 6, 14, { color: 'red', group: P.pre });
    b.ent('cblock', ox + 8, 12, { color: 'blue', group: P.pre }); b.ent('cblock', ox + 9, 12, { color: 'blue', group: P.pre });
    b.ent('cblock', ox + 11, 10, { color: 'red', group: P.pre }); b.ent('cblock', ox + 12, 10, { color: 'red', group: P.pre });
    b.ent('crystal', ox + 3, 15, { group: P.pre }); b.ent('crystal', ox + 7, 12, { group: P.pre }); b.ent('crystal', ox + 10, 10, { group: P.pre });
    b.ent('colorstate', ox, 0, { group: P.pre, initColor: 'blue' });
   
    b.ent('lever', ox + 18, 7, { id: P.id('lever') });
    exitDoor(b, ox, W, P, { any: [P.id('lever')] });
  } },
  mirror_1: { dmin: 0.3, dmax: 0.85, w: () => 22, build(b, ox, W, P) {
    chamberBase(b, ox, W, P);
    b.fill(ox + 5, 14, 2, 1, T_ONEWAY); b.fill(ox + 9, 12, 5, 1, T_ONEWAY);
    b.ent('emitter', ox + 1, 10, { dir: 'r' }); b.ent('mirror', ox + 11, 10, { m: '\\' });
    b.ent('receiver', ox + 11, 3, { id: P.id('rcv') }); P.enemy(ox + 16, 15);
    exitDoor(b, ox, W, P, { any: [P.id('rcv')] });
  } },
  mirror_2: { dmin: 0.3, dmax: 1, w: () => 26, build(b, ox, W, P) {
    chamberBase(b, ox, W, P);
    b.fill(ox + 15, 14, 2, 1, T_ONEWAY); b.fill(ox + 13, 12, 2, 1, T_ONEWAY); b.fill(ox + 9, 10, 3, 1, T_ONEWAY);
    b.ent('emitter', ox + 1, 15, { dir: 'r' }); b.ent('block', ox + 6, 15, { id: P.id('blk') });
    b.ent('mirror', ox + 12, 15, { m: '\\' }); b.ent('mirror', ox + 12, 9, { m: '\\' });
    b.ent('receiver', ox + W - 3, 9, { id: P.id('rcv') }); b.ent('reset', ox + 3, 15, { group: P.pre });
    exitDoor(b, ox, W, P, { any: [P.id('rcv')] });
  } },
  brazier_order: { dmin: 0.15, dmax: 1, w: P => 8 + P.nBraz * 4, prep(P) { P.nBraz = Math.min(6, 5 + Math.round(P.d * 1.5)); }, build(b, ox, W, P) {
    chamberBase(b, ox, W, P);
    const n = P.nBraz, glyphs = P.rng.shuffle([0, 1, 2, 3, 4, 5]).slice(0, n), order = P.rng.shuffle([...Array(n).keys()]);
    const reverse = P.d > 0.45 && P.rng.chance(0.7), route = reverse ? order.slice().reverse() : order;
    let pathTiles = 0; for (let j = 1; j < route.length; j++) pathTiles += Math.abs(route[j] - route[j - 1]) * 4;
    const minBurn = Math.round(pathTiles * 16 / 2.6 * 1.45 + 50 * n); // always enough time to walk this room's own lighting route
    const hot = BIOMES[biomeOf(P.dIndex)].temp === 'hot'; // flames only burn out in the volcano heat; everywhere else they stay lit
    const burn = hot ? Math.max(minBurn, Math.round(lerp(1100, 420, clamp((P.d - 0.3) / 0.7, 0, 1)))) : 0;
    for (let k = 0; k < n; k++) {
      const x = ox + 5 + k * 4;
      if (k % 2) { b.fill(x - 1, 14, 3, 1, T_ONEWAY); b.ent('brazier', x, 13, { group: P.pre, glyph: glyphs[k], burn }); }
      else b.ent('brazier', x, 15, { group: P.pre, glyph: glyphs[k], burn });
    }
    const seq = order.map(k => glyphs[k]);
    b.ent('mural', ox + 2, 11, { seq, timed: !!burn, reverse });
    b.ent('brazgroup', ox, 0, { group: P.pre, id: P.id('braz'), order: reverse ? seq.slice().reverse() : seq });
    exitDoor(b, ox, W, P, { any: [P.id('braz')] });
  } },
  spike_run: { dmin: 0, dmax: 1, w: P => 24 + Math.round(P.d * 8), build(b, ox, W, P) { // an acid pit crossed on thin pillars
    chamberBase(b, ox, W, P); acidPit(b, ox + 3, ox + W - 4);
    pillarPath(b, P, ox + 3, ox + W - 3);
    P.enemy(ox + Math.floor(W / 2), 8, 'air'); if (P.d > 0.4) P.enemy(ox + Math.floor(W / 3), 7, 'air');
  } },
  wall_shaft: { dmin: 0, dmax: 1, req: 'walljump', w: () => 18, build(b, ox, W, P) {
    chamberBase(b, ox, W, P);
    b.fill(ox + 1, 8, W - 2, 4, T_SOLID); // a short climb: the shaft is only 4 tiles tall
    b.fill(ox + 7, 8, 3, 4, T_AIR);
    b.ent('lever', ox + 13, 7, { id: P.id('lever') });
   
    exitDoor(b, ox, W, P, { any: [P.id('lever')] });
  } },
  dash_gap: { dmin: 0, dmax: 1, req: 'dash', w: () => 24, build(b, ox, W, P) {
    chamberBase(b, ox, W, P); sunkPit(b, ox + 6, ox + 13); b.fill(ox + 6, 2, 8, 6, T_SOLID);
    b.ent('lever', ox + 3, 15, { id: P.id('lever'), timed: Math.round(lerp(220, 152, P.d)) }); exitDoor(b, ox, W, P, { any: [P.id('lever')] });
    P.enemy(ox + 18, 15);
  } },
  dj_ledge: { dmin: 0, dmax: 1, req: 'dbljump', w: () => 20, build(b, ox, W, P) {
    chamberBase(b, ox, W, P); b.fill(ox + 9, 11, 5, 2, T_SOLID);
    b.ent('lever', ox + 11, 10, { id: P.id('lever') }); P.enemy(ox + 5, 6, 'air');
    exitDoor(b, ox, W, P, { any: [P.id('lever')] });
  } },
  arena: { dmin: 0, dmax: 1, w: () => 26, build(b, ox, W, P) {
    chamberBase(b, ox, W, P); const al = P.rng.int(0, 2); b.fill(ox + 4 + al, 14, P.rng.int(3, 5), 1, T_ONEWAY); b.fill(ox + W - 10 + al, 14, P.rng.int(3, 5), 1, T_ONEWAY); b.fill(ox + 10 + P.rng.int(0, 3), 12, P.rng.int(3, 5), 1, T_ONEWAY); if (P.rng.chance(0.5)) b.fill(ox + 12, 15, 2, 1, T_SOLID);
    const waves = P.d > 0.35 ? (P.d > 0.75 ? 3 : 2) : 1, per = 3 + Math.round(P.d * 3);
    b.ent('arena', ox + 4, 12, { id: P.id('arena'), w: W - 8, waves, per, roster: P.roster, x0: ox + 2, x1: ox + W - 3 });
    b.ent('door', ox + 1, 12, { h: 4, cond: { not: [P.id('arena') + ':active'] }, id: P.id('in') });
    exitDoor(b, ox, W, P, { any: [P.id('arena')] });
  } },
  moving_lift: { dmin: 0.25, dmax: 1, w: () => 28, build(b, ox, W, P) {
    chamberBase(b, ox, W, P); sunkPit(b, ox + 5, ox + W - 5);
    b.ent('lever', ox + 2, 15, { id: P.id('lever') });
    b.ent('mplat', ox + 5, 14, { w: 3, to: [W - 11, 0], cond: { any: [P.id('lever')] }, speed: lerp(0.8, 1.4, P.d) });
    if (P.d > 0.45) { b.fill(ox + 12, 2, 1, 9, T_SOLID); b.set(ox + 12, 11, T_SPIKE); if (P.d > 0.75) { b.fill(ox + 19, 2, 1, 9, T_SOLID); b.set(ox + 19, 11, T_SPIKE); } }
    P.enemy(ox + 14, 6, 'air');
  } },
  runes_memory: { dmin: 0.3, dmax: 1, w: () => 22, build(b, ox, W, P) {
    chamberBase(b, ox, W, P);
    const len = Math.min(10, 5 + Math.round((P.d - 0.3) * 7)), seq = []; for (let i = 0; i < len; i++) seq.push(P.rng.int(0, 3));
    for (let k = 0; k < 4; k++) b.ent('runeplate', ox + 6 + k * 3, 15, { group: P.pre, rune: k });
    b.ent('runestone', ox + 3, 15, { group: P.pre, id: P.id('runes'), seq });
   
    exitDoor(b, ox, W, P, { any: [P.id('runes')] });
  } },
  combo: { dmin: 0.45, dmax: 1, w: () => 28, build(b, ox, W, P) {
    chamberBase(b, ox, W, P);
    b.ent('emitter', ox + 1, 10, { dir: 'r' }); b.ent('receiver', ox + W - 3, 10, { id: P.id('rcv') });
    for (const y of [9, 10, 11]) b.ent('cblock', ox + 14, y, { color: 'red', group: P.pre });
    for (const y of [14, 15]) b.ent('cblock', ox + 11, y, { color: 'blue', group: P.pre });
    b.ent('block', ox + 5, 15, { id: P.id('blk') }); b.ent('plate', ox + 20, 15, { id: P.id('plate') });
    b.ent('crystal', ox + 8, 14, { group: P.pre }); b.ent('crystal', ox + 17, 14, { group: P.pre });
    b.ent('colorstate', ox, 0, { group: P.pre, initColor: 'blue' }); b.ent('reset', ox + 3, 15, { group: P.pre });
    exitDoor(b, ox, W, P, { all: [P.id('plate'), P.id('rcv')] });
  } },
  acid_pillars: { dmin: 0.05, dmax: 1, w: P => 28 + Math.round(P.d * 8), build(b, ox, W, P) { // long acid pit, thin pillars at changing heights
    chamberBase(b, ox, W, P); acidPit(b, ox + 3, ox + W - 4); pillarPath(b, P, ox + 3, ox + W - 3, { topMin: 10 });
    P.enemy(ox + Math.floor(W / 2), 6, 'air'); if (P.d > 0.35) P.enemy(ox + Math.floor(W * 0.75), 7, 'air');
  } },
  acid_ceiling: { dmin: 0.15, dmax: 1, w: () => 28, build(b, ox, W, P) { // hanging spikes above the pillars: only short, careful hops
    chamberBase(b, ox, W, P); b.fill(ox + 1, 2, W - 2, 7, T_SOLID); acidPit(b, ox + 3, ox + W - 4);
    const pts = pillarPath(b, P, ox + 3, ox + W - 3, { topMin: 14, topMax: 15, gapMin: 2, gapMax: P.d > 0.5 ? 3 : 2, crumble: P.d > 0.7 });
    for (let x = ox + 3; x < ox + W - 3; x++) if (P.rng.chance(P.d > 0.5 ? 0.75 : 0.5)) b.set(x, 9, T_SPIKE);
   
  } },
  acid_movers: { dmin: 0.2, dmax: 1, w: () => 30, build(b, ox, W, P) { // moving stones over acid: time every jump
    chamberBase(b, ox, W, P); acidPit(b, ox + 3, ox + W - 4); const sp = lerp(0.8, 1.6, P.d);
    b.ent('mplat', ox + 4, 14, { w: 2, to: [4, 0], speed: sp });
    b.fill(ox + 12, 14, 1, 4, T_SOLID);
    b.ent('mplat', ox + 14, 14, { w: 2, to: [0, -4], speed: sp });
    b.fill(ox + 18, 11, 1, 7, T_SOLID);
    b.ent('mplat', ox + 21, 12, { w: 2, to: [3, 2], speed: sp * 1.1 });
    P.enemy(ox + 16, 6, 'air');
  } },
  acid_springs: { dmin: 0.25, dmax: 1, w: () => 30, build(b, ox, W, P) { // bounce caps on lone pillars: land on each one to keep going
    chamberBase(b, ox, W, P); acidPit(b, ox + 3, ox + W - 4);
    for (const x of [6, 13, 20]) { const px = ox + x + P.rng.int(0, 1); b.fill(px, 15, 1, 3, T_SOLID); b.ent('spring', px, 14, {}); }
    P.enemy(ox + 10, 5, 'air'); if (P.d > 0.5) P.enemy(ox + 17, 5, 'air');
  } },
  treasure_trial: { dmin: 0, dmax: 1, w: () => 28, build(b, ox, W, P) { // the chest waits on an island in the middle of the acid
    chamberBase(b, ox, W, P); acidPit(b, ox + 3, ox + W - 4);
    pillarPath(b, P, ox + 3, ox + 11, { crumble: false });
    b.fill(ox + 12, 12, 3, 6, T_SOLID); b.ent('chest', ox + 13, 11, { id: P.id('chest'), loot: P.loot() });
    pillarPath(b, P, ox + 15, ox + W - 3, { startTop: 12 });
    P.enemy(ox + 13, 6, 'air');
  } },
  treasure_climb: { dmin: 0, dmax: 1, w: () => 20, build(b, ox, W, P) {
    chamberBase(b, ox, W, P);
    b.fill(ox + 3, 14, 3, 1, T_ONEWAY); b.fill(ox + 6, 12, 3, 1, T_ONEWAY); b.fill(ox + 9, 10, 3, 1, T_ONEWAY); b.fill(ox + 12, 8, 5, 1, T_ONEWAY);
    b.ent('chest', ox + 14, 7, { id: P.id('chest'), loot: P.loot() }); P.enemy(ox + 12, 15); P.enemy(ox + 8, 5, 'air');
  } },
  pillar_hall: { dmin: 0, dmax: 1, w: () => 24, build(b, ox, W, P) { // raised floors, stubs and a hanging column (shape shifts every time)
    chamberBase(b, ox, W, P); const s = P.rng.int(-2, 2), wd = P.rng.int(5, 9);
    b.fill(ox + 4 + P.rng.int(0, 2), 15, 1, 1, T_SOLID); b.fill(ox + 8 + s, 14, wd, 2, T_SOLID); b.fill(ox + 18 + P.rng.int(-1, 1), 15, 1, 1, T_SOLID);
    b.fill(ox + 11 + s, 2, 2, P.rng.int(4, 7), T_SOLID); b.fill(ox + 9, 12, 2, 1, T_ONEWAY); b.fill(ox + 13, 12, 2, 1, T_ONEWAY);
    P.enemy(ox + 6, 15); P.enemy(ox + 13, 13); P.enemy(ox + 17, 8, 'air');
  } },
  flooded_hall: { dmin: 0.05, dmax: 1, w: () => 26, build(b, ox, W, P) { // a sunken hall full of still water
    chamberBase(b, ox, W, P);
    b.fill(ox + 3, 16, W - 6, 3, T_WATER);
    for (const x of [5 + P.rng.int(0, 2), 10 + P.rng.int(0, 2), 15 + P.rng.int(0, 2)]) b.fill(ox + x, 14 - P.rng.int(0, 1), P.rng.int(2, 3), 1, T_ONEWAY);
    P.enemy(ox + 9, 9, 'air'); if (P.d > 0.3) P.enemy(ox + 18, 9, 'air');
  } },
  lever_trio: { dmin: 0.3, dmax: 1, w: () => 26, build(b, ox, W, P) { // three timed levers must all be up at once
    chamberBase(b, ox, W, P); b.fill(ox + 11, 14, 3, 2, T_SOLID);
    const T = Math.round(lerp(330, 180, P.d));
    b.ent('lever', ox + 3, 15, { id: P.id('l1'), timed: T }); b.ent('lever', ox + 12, 13, { id: P.id('l2'), timed: T }); b.ent('lever', ox + 21, 15, { id: P.id('l3'), timed: T });
   
    exitDoor(b, ox, W, P, { all: [P.id('l1'), P.id('l2'), P.id('l3')] });
  } },
  collapse_run: { dmin: 0.15, dmax: 1, w: () => 24, build(b, ox, W, P) { // a bridge that crumbles under your feet
    chamberBase(b, ox, W, P); sunkPit(b, ox + 3, ox + W - 4);
    for (let x = ox + 4; x <= ox + W - 5; x++) if ((x - ox) % 5 !== 2) b.ent('crumble', x, 15, {});
    P.enemy(ox + 8, 9, 'air'); P.enemy(ox + 16, 8, 'air');
  } },
  bounce_tower: { dmin: 0, dmax: 1, w: () => 22, build(b, ox, W, P) { // a mushroom cap flings you up to a high ledge
    chamberBase(b, ox, W, P); const lx = 10 + P.rng.int(0, 3);
    b.fill(ox + lx, 8, 6, 2, T_SOLID); b.ent('lever', ox + lx + 3, 7, { id: P.id('lever') });
    b.ent('spring', ox + 5 + P.rng.int(0, 2), 15, {}); if (P.d > 0.4) sunkPit(b, ox + lx - 1, ox + lx + 6);
    P.enemy(ox + lx + 2, 4, 'air');
    exitDoor(b, ox, W, P, { any: [P.id('lever')] });
  } },
  updraft_crossing: { dmin: 0.05, dmax: 1, w: () => 30, build(b, ox, W, P) { // ride warm air across a spike pit
    chamberBase(b, ox, W, P); sunkPit(b, ox + 4, ox + W - 5);
    for (const x of [8, 14, 20]) b.ent('vent', ox + x, 6, { h: 10 });
    P.enemy(ox + 15, 4, 'air');
  } },
  dark_hall: { dmin: 0.15, dmax: 1, w: () => 26, build(b, ox, W, P) { // no light here but your own lantern
    chamberBase(b, ox, W, P); b.ent('darkzone', ox, 0, { x0: ox + 1, x1: ox + W - 1 });
    let y = 16; for (let x = 4; x < W - 10; x += 4) { y = clamp(y + P.rng.pick([-2, -2, 0, 2]), 10, 14); b.fill(ox + x, y, 3, 1, T_ONEWAY); }
    const lx = W - 10, ly = clamp(y - 2, 10, 14); b.fill(ox + lx, ly, 3, 1, T_ONEWAY); b.ent('lever', ox + lx + 1, ly - 1, { id: P.id('lever') });
   
    P.enemy(ox + 9, 9, 'air'); P.enemy(ox + 15, 15); if (P.d > 0.4) P.enemy(ox + 19, 8, 'air');
    exitDoor(b, ox, W, P, { any: [P.id('lever')] });
  } },
  key_vault: { dmin: 0, dmax: 1, w: () => 24, build(b, ox, W, P) { // find the key, open the locked gate
    chamberBase(b, ox, W, P);
    b.fill(ox + 3, 14, 3, 1, T_ONEWAY); b.fill(ox + 6, 12, 3, 1, T_ONEWAY); b.fill(ox + 9, 10, 3, 1, T_ONEWAY); b.fill(ox + 12, 8, 3, 2, T_SOLID);
    b.ent('chest', ox + 13, 7, { id: P.id('keychest'), loot: { roomKey: P.id('key') } });
    P.enemy(ox + 16, 15); P.enemy(ox + 10, 5, 'air');
    b.ent('door', ox + W - 2, 12, { h: 4, lock: P.id('key'), latch: true, id: P.id('door') });
  } },
  stalactite_run: { dmin: 0.1, dmax: 1, w: () => 28, build(b, ox, W, P) { // the ceiling hangs low and its teeth fall
    chamberBase(b, ox, W, P); b.fill(ox + 1, 2, W - 2, 5, T_SOLID);
    for (let x = 4; x < W - 4; x += P.d > 0.5 ? 2 : 3) b.ent('stalactite', ox + x, 7, {});
    if (P.d > 0.3) sunkPit(b, ox + 12, ox + 13);
  } },
  crusher_hall: { dmin: 0.15, dmax: 1, w: () => 28, build(b, ox, W, P) { // a spiked block grinds the floor; wait on the ledges
    chamberBase(b, ox, W, P);
    for (const x of [6, 13, 20]) b.fill(ox + x, 14, 2, 1, T_ONEWAY);
    b.ent('crusher', ox + 3, 15, { x0: ox + 3, x1: ox + W - 3, speed: lerp(1.2, 2.3, P.d) });
    if (P.d > 0.6) b.ent('crusher', ox + W - 6, 15, { x0: ox + 3, x1: ox + W - 3, speed: lerp(1.0, 1.8, P.d) });
    P.enemy(ox + 14, 6, 'air');
  } },
  gauntlet_combo: { dmin: 0.45, dmax: 1, w: () => 30, build(b, ox, W, P) {
    chamberBase(b, ox, W, P);
    b.fill(ox + 1, 14, 6, 2, T_SOLID); b.ent('reset', ox + 1, 13, { group: P.pre });
    b.ent('lever', ox + 2, 13, { id: P.id('lever'), timed: Math.round(lerp(400, 240, P.d)) });
    b.ent('block', ox + 4, 13, { id: P.id('blk') }); b.ent('plate', ox + 7, 15, { id: P.id('plate') });
    b.ent('emitter', ox + 1, 10, { dir: 'r' }); b.ent('mirror', ox + 12, 10, { m: '\\' }); b.ent('receiver', ox + 12, 3, { id: P.id('rcv') });
    b.fill(ox + 9, 14, 2, 1, T_ONEWAY); b.fill(ox + 10, 12, 5, 1, T_ONEWAY);
    sunkPit(b, ox + 16, ox + 23); b.fill(ox + 20, 14, 1, 3, T_SOLID);
    P.enemy(ox + 19, 8, 'air');
    exitDoor(b, ox, W, P, { all: [P.id('plate'), P.id('rcv'), P.id('lever')] });
  } },
  gloam_chase: { dmin: 0.1, dmax: 1, w: () => 34, build(b, ox, W, P) { // the dark floods in behind you: run to the far side
    chamberBase(b, ox, W, P);
    b.fill(ox + 8, 15, 1, 1, T_SOLID); acidPit(b, ox + 12, ox + 13); b.fill(ox + 17, 14, 2, 2, T_SOLID); acidPit(b, ox + 23, ox + 24 + (P.d > 0.5 ? 1 : 0)); b.fill(ox + 29, 15, 1, 1, T_SOLID);
    if (P.d > 0.4) { b.ent('crumble', ox + 20, 13, {}); }
    b.ent('chaser', ox, 0, { x0: ox + 1, x1: ox + W - 1, speed: lerp(1.65, 2.15, P.d) });
   
  } },
  wind_crossing: { dmin: 0.15, dmax: 1, w: () => 30, build(b, ox, W, P) { // gusts push you back while you hop pillars over acid
    chamberBase(b, ox, W, P); acidPit(b, ox + 3, ox + W - 4);
    pillarPath(b, P, ox + 3, ox + W - 3, { gapMin: 2, gapMax: 3, topMin: 12, crumble: P.d > 0.6 });
    b.ent('wind', ox, 0, { x0: ox + 3, x1: ox + W - 3, y0: 3, y1: 16, dir: -1, str: lerp(0.6, 1.1, P.d), period: 220 });
  } },
  blink_run: { dmin: 0.1, dmax: 1, w: () => 28, build(b, ox, W, P) { // slabs that fade in and out in turns over acid
    chamberBase(b, ox, W, P); acidPit(b, ox + 3, ox + W - 4); const per = Math.round(lerp(140, 80, P.d));
    for (let k = 0; k < 5; k++) b.ent('blinker', ox + 5 + k * 4, 14 - (k % 2 && P.d > 0.4 ? 2 : 0), { w: 2, phase: k % 2, period: per });
  } },
  saw_gauntlet: { dmin: 0.2, dmax: 1, w: () => 28, build(b, ox, W, P) { // spinning blades sweep a low corridor
    chamberBase(b, ox, W, P); b.fill(ox + 1, 2, W - 2, 6, T_SOLID); const sp = lerp(1.1, 1.8, P.d);
    b.ent('saw', ox + 7, 8, { to: [0, 7], speed: sp }); b.ent('saw', ox + 12, 15, { to: [4, 0], speed: sp * 0.85 });
    b.fill(ox + 15, 12, 3, 1, T_ONEWAY); b.ent('saw', ox + 22, 8, { to: [0, 7], speed: sp * 1.1, phase: 0.5 });
  } },
  phantom_path: { dmin: 0.2, dmax: 1, w: () => 28, build(b, ox, W, P) { // ledges you can only see inside your lantern light
    chamberBase(b, ox, W, P); acidPit(b, ox + 3, ox + W - 4);
    let x = ox + 3, y = 14; while (x + 5 < ox + W - 3) { x += P.rng.int(3, 4); y = clamp(y + P.rng.pick([-1, 0, 1]), 12, 14); b.ent('phantom', x, y, { w: 2 }); x += 1; }
    b.ent('darkzone', ox, 0, { x0: ox + 2, x1: ox + W - 2 });
  } },
  drop_platforms: { dmin: 0.15, dmax: 1, w: () => 28, build(b, ox, W, P) { // ledges that give way a moment after you land: keep moving
    chamberBase(b, ox, W, P); acidPit(b, ox + 3, ox + W - 4);
    for (let k = 0; k < 5; k++) b.ent('dropper', ox + 5 + k * 4, 14 - (k % 2), { w: 2 });
    P.enemy(ox + 14, 6, 'air');
  } },
  // ---- structural chambers ----
  entry: { w: () => 14, build(b, ox, W, P) {
    chamberBase(b, ox, W, P); b.marker('start', ox + 2, 15);
    if (P.shrine) b.ent('shrine', ox + 7, 15, {});
    b.ent('sign', ox + 4, 15, { text: P.entryText });
    if (P.firstFloor) { // only the first floor has a way back out
      b.ent('structure', ox + 11, 15, { kind: 'exitdoor' });
      b.ent('portal', ox + 11, 15, { to: 'w' + P.dIndex, at: 'gate', label: 'Leave the dungeon', h: 1 });
    }
  } },
  descent: { w: () => 12, build(b, ox, W, P) {
    chamberBase(b, ox, W, P); b.marker('end', ox + W - 3, 15);
    for (let k = 0; k < 4; k++) b.fill(ox + 3 + k, 15 - k, 1, 1 + k, T_SOLID);
    b.fill(ox + 7, 12, 4, 4, T_AIR);
  } },
  sanctum: { w: () => 22, build(b, ox, W, P) {
    chamberBase(b, ox, W, P); b.marker('end', ox + W - 3, 15);
    b.fill(ox + 8, 14, 5, 2, T_SOLID); b.ent('chest', ox + 10, 13, { id: P.id('bosskey'), loot: { bosskey: P.dIndex }, big: true });
    b.ent('shrine', ox + 4, 15, {});
    b.ent('door', ox + W - 2, 12, { h: 4, bosskey: P.dIndex, latch: true, id: P.id('bossdoor') });
  } },
  cage_room: { w: () => 18, build(b, ox, W, P) {
    chamberBase(b, ox, W, P); b.fill(ox + 6, 14, 6, 2, T_SOLID); b.fill(ox + 4, 15, 2, 1, T_SOLID);
    b.ent('cage', ox + 8, 12, { fam: P.cage, id: P.id('cage') }); P.enemy(ox + 14, 15); P.enemy(ox + 3, 8, 'air');
  } }
};
