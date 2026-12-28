// ===== Level kits: each region builds its levels its own way =====
// Mosslight Wood: open woods under the sky (streams, fallen logs, giant hollow trunks, brambles), then down into root-choked cellars.
// Frostmere Pass: a mountain road along the cliffs (chasms, rope bridges in the wind, snow drifts, frozen ponds), then frozen halls and an ice grotto.
// Each kit brings its own travel stretches between the puzzle rooms, its own backgrounds and foreground, its own dressing on the stone, and its own weather.
// Everything stays strictly side-on: you run and jump left to right, and nothing asks you to climb.

// ---------- which kit each floor uses ----------
const KIT_FLOORS = {
  0: ['forest', 'roots'], 1: ['forest', 'roots'], 2: ['forest', 'forest', 'roots'],
  3: ['pass', 'pass', 'frosthall'], 4: ['pass', 'frosthall', 'frosthall', 'frosthall'], 5: ['pass', 'icecave', 'icecave', 'icecave']
};
const KIT_WILDS = { 0: 'forest', 1: 'forest', 2: 'forest', 3: 'pass', 4: 'pass', 5: 'pass' };
Object.assign(LEVEL_TYPES, {
  pass: { style: 'rock', amb: 0.84, outdoor: true, themes: ['ruins', 'camp'], names: { mild: 'Mountain Pass', cold: 'Mountain Pass', hot: 'Mountain Pass' } },
  roots: { style: 'rock', amb: 0.47, themes: ['overgrown', 'storage'], names: { mild: 'Root Cellars', cold: 'Root Cellars', hot: 'Root Cellars' } },
  frosthall: { style: 'brick', amb: 0.56, themes: ['crypt', 'shrine', 'library'], names: { mild: 'Frozen Halls', cold: 'Frozen Halls', hot: 'Frozen Halls' } },
  icecave: { style: 'rock', amb: 0.58, themes: ['crystal'], names: { mild: 'Ice Grotto', cold: 'Ice Grotto', hot: 'Ice Grotto' } }
});
LEVEL_TYPES.forest.names.mild = 'Deepwood';
{ const o = levelTypeOf; levelTypeOf = function (i, f) { const L = KIT_FLOORS[i]; if (!L) return o.apply(this, arguments); return f === 'boss' ? L[L.length - 1] : L[clamp(f, 0, L.length - 1)]; }; }
{ const o = applyLevelType; applyLevelType = function (r, t, i) { const res = o.apply(this, arguments); if (KIT_FLOORS[i]) r.kit = t; return res; }; }

// ---------- the travel stretches between the puzzle rooms ----------
const KIT_LINKS = { forest: ['woods_glade', 'woods_stream', 'woods_log'], roots: ['root_tunnel', 'root_bridge'], pass: ['pass_cliff', 'pass_bridge', 'pass_drift'], frosthall: ['frost_gallery', 'frost_bridge'], icecave: ['ice_floe', 'ice_tunnel'] };
const KIT_LINK_SET = new Set(Object.values(KIT_LINKS).flat());
const KIT_CLIMBS = new Set(['wall_shaft', 'crystal_climb', 'treasure_climb', 'bounce_tower', 'high_lever', 'dj_ledge', 'moving_lift']); // rooms built around climbing
const KIT_FLAT = ['spike_run', 'dash_gap', 'collapse_run', 'saw_gauntlet', 'lever_gate', 'pillar_hall', 'drop_platforms', 'stalactite_run', 'updraft_crossing', 'crusher_hall', 'plate_block'];
function kitList(i, f, list) {
  const L = KIT_FLOORS[i]; if (!L) return list;
  const kit = L[clamp(f, 0, L.length - 1)], rng = new RNG('kit' + i + ':' + f), out = [], used = new Set(list), links = rng.shuffle ? rng.shuffle(KIT_LINKS[kit].slice()) : KIT_LINKS[kit].slice(); let li = rng.int(0, links.length - 1), n = 0;
  for (const k of list) { let c = k; if (KIT_CLIMBS.has(k)) { const alt = KIT_FLAT.filter(a => !used.has(a) && CHAMBERS[a]); c = alt.length ? rng.pick(alt) : 'spike_run'; used.add(c); }
    if (n++ % 2 === 0) out.push(links[li++ % links.length]); out.push(c); } // a stretch of the region before every other room, never the same one twice running
  return out;
}
{ const o = planWorld; let K = null; planWorld = function () { if (K) return K; const W = o.apply(this, arguments); K = {}; for (const id in W) { const m = /^d(\d+)f(\d+)$/.exec(id); K[id] = m ? kitList(+m[1], +m[2], W[id]) : W[id]; } return K; }; }
{ const T0 = TUTORIAL.map(l => l.slice()), o = buildFloor; buildFloor = function (i, f) { // the first dungeon's lessons, laid out through the woods
  if (i === 0) { planWorld(); const saved = TUTORIAL[f]; TUTORIAL[f] = kitList(0, f, T0[f]); try { return o.apply(this, arguments); } finally { TUTORIAL[f] = saved; } }
  return o.apply(this, arguments);
}; }
{ const o = addTwist; addTwist = function (b, ox, W, k) { if (KIT_LINK_SET.has(k)) return null; return o.apply(this, arguments); }; }

// helpers for building the stretches: every one opens and closes with flat ground at row 16, so it joins any room
const KB = {
  col(b, x, top, g) { for (let y = 0; y < CH_H; y++) b.set(x, y, y < top || y >= g ? T_SOLID : T_AIR); },
  walk(rng, W, lo, hi, edge = FLOOR, runLo = 3, runHi = 6) { const g = []; let cur = edge, run = 0; for (let x = 0; x < W; x++) { if (x < 3 || x >= W - 3) cur = approach(cur, edge, 1); else if (--run <= 0) { cur = clamp(cur + rng.pick([-1, 0, 1]), lo, hi); run = rng.int(runLo, runHi); } g.push(cur); } for (let x = W - 3; x < W; x++) g[x] = edge; return g; },
  flat(g, lo, hi, len) { const c = []; for (let x = lo; x <= hi - len; x++) { let ok = true; for (let k = 1; k < len; k++) if (g[x + k] !== g[x]) { ok = false; break; } if (ok) c.push(x); } return c; },
  paint(b, kind, px, py, pw, ph, extra) { b.ent('kitpaint', -1, -1, Object.assign({ kind, px, py, pw, ph }, extra || {})); },
  foes(b, P, ox, W, g, n) { for (let k = 0; k < n; k++) { const x = P.rng.int(5, W - 6); if (b.get(ox + x, g[x] - 1) === T_AIR) P.enemy(ox + x, g[x] - 1); } }
};
Object.assign(CHAMBERS, {
  // ----- Mosslight Wood -----
  woods_glade: { w: () => 30, build(b, ox, W, P) { // rolling ground under the trees, a bramble thicket to hop
    const r = P.rng, g = KB.walk(r, W, 14, 17); for (let x = 0; x < W; x++) KB.col(b, ox + x, 0, g[x]);
    const fl = KB.flat(g, 6, W - 6, 7); if (fl.length && P.d > 0.12) { const bx = r.pick(fl) + 2, n = P.d > 0.5 ? 3 : 2; for (let k = 0; k < n; k++) b.set(ox + bx + k, g[bx] - 1, T_SPIKE); } // never right against a step
    for (let x = 2 + r.int(0, 3); x < W - 3; x += r.int(8, 12)) b.ent('structure', ox + x, g[x] - 1, { kind: 'k_trunk', variant: r.int(0, 3), behind: true });
    for (let x = 4; x < W - 4; x += r.int(5, 9)) if (b.get(ox + x, g[x] - 1) === T_AIR) b.ent('structure', ox + x, g[x] - 1, { kind: r.pick(['p_fern', 'p_fern', 'p_stump']), variant: r.int(0, 3) });
    KB.foes(b, P, ox, W, g, 1 + (P.d > 0.4 ? 1 : 0)); if (r.chance(0.5)) P.enemy(ox + r.int(8, W - 8), 7, 'air');
  } },
  woods_stream: { w: () => 30, build(b, ox, W, P) { // a creek across the path: a fallen log over half of it, then a jump to the far bank
    const r = P.rng, c0 = 11 + r.int(0, 4), cw = 6;
    for (let x = 0; x < W; x++) { const inC = x >= c0 && x < c0 + cw; KB.col(b, ox + x, 0, inC ? 18 : FLOOR); if (inC) { b.set(ox + x, 16, T_WATER); b.set(ox + x, 17, T_WATER); } }
    const logN = P.d > 0.45 ? 2 : 3; for (let k = 0; k < logN; k++) b.set(ox + c0 + k, 16, T_ONEWAY);
    KB.paint(b, 'log', ox + c0 - 1, 16, logN + 1, 1);
    b.ent('structure', ox + 4, 15, { kind: 'k_trunk', variant: r.int(0, 3), behind: true }); b.ent('structure', ox + W - 5, 15, { kind: 'k_trunk', variant: r.int(0, 3), behind: true });
    b.ent('structure', ox + c0 - 3, 15, { kind: 'p_fern', variant: 1 }); b.ent('structure', ox + c0 + cw + 2, 15, { kind: 'p_fern', variant: 2 });
    P.enemy(ox + c0 + cw + 4 + r.int(0, 3), 15); P.enemy(ox + c0 + 3, 11, 'air');
  } },
  woods_log: { w: () => 34, build(b, ox, W, P) { // a giant fallen tree, hollow: you run through the inside of it
    const r = P.rng, a = 7, e = W - 8;
    for (let x = 0; x < W; x++) KB.col(b, ox + x, 0, FLOOR);
    for (let x = a; x <= e; x++) { b.set(ox + x, 9, T_SOLID); b.set(ox + x, 10, T_SOLID); }
    KB.paint(b, 'bark', ox + a, 9, e - a + 1, 2, { gy: FLOOR });
    b.ent('structure', ox + 3, 15, { kind: 'k_trunk', variant: r.int(0, 3), behind: true });
    for (let x = a + 2; x < e - 1; x += r.int(4, 7)) b.ent('structure', ox + x, 15, { kind: r.pick(['p_fern', 'p_stump']), variant: r.int(0, 3) });
    P.enemy(ox + Math.round((a + e) / 2), 15, 'shellback'); if (P.d > 0.35) P.enemy(ox + e + 3, 15);
  } },
  root_tunnel: { w: () => 28, build(b, ox, W, P) { // a low earthen tunnel where the roots have broken through
    const r = P.rng, c = KB.walk(r, W, 6, 11, 10, 2, 4), g = KB.walk(r, W, 15, 17);
    for (let x = 0; x < W; x++) KB.col(b, ox + x, Math.min(c[x], g[x] - 4), g[x]);
    const fl = KB.flat(g, 6, W - 6, 6); if (fl.length && P.d > 0.2) { const bx = r.pick(fl) + 2; for (let k = 0; k < 2; k++) b.set(ox + bx + k, g[bx] - 1, T_SPIKE); }
    for (let x = 3; x < W - 3; x += r.int(4, 7)) if (b.get(ox + x, c[x]) === T_AIR && b.get(ox + x, c[x] - 1) !== T_AIR) b.ent('structure', ox + x, c[x], { kind: 'p_roots', hang: true, variant: r.int(0, 3) });
    KB.foes(b, P, ox, W, g, 2);
  } },
  root_bridge: { w: () => 30, build(b, ox, W, P) { // a sinkhole, crossed on a bridge of old roots that may not hold
    const r = P.rng, a = 9, e = W - 10;
    for (let x = 0; x < W; x++) { const pit = x >= a && x <= e; KB.col(b, ox + x, 6 + (x % 5 === 0 ? 1 : 0), pit ? 19 : FLOOR); if (pit) b.set(ox + x, 18, T_SPIKE); }
    const weak = P.d > 0.3;
    for (let x = a; x <= e; x++) { if (weak && x === Math.round((a + e) / 2)) continue; if (weak && x % 2 === 0) b.ent('crumble', ox + x, 16, {}); else b.set(ox + x, 16, T_ONEWAY); }
    KB.paint(b, 'rootbridge', ox + a, 16, e - a + 1, 1);
    P.enemy(ox + 4, 15); P.enemy(ox + Math.round((a + e) / 2), 10, 'air');
  } },
  // ----- Frostmere Pass -----
  pass_cliff: { w: () => 32, build(b, ox, W, P) { // the cliff road: snow drifts, and gaps in the path with a long way down
    const r = P.rng, g = KB.walk(r, W, 15, 16), n = P.d > 0.25 ? 3 : 2;
    for (let x = 0; x < W; x++) KB.col(b, ox + x, 0, g[x]);
    for (const cx of [Math.round(W * 0.33), Math.round(W * 0.66)]) for (let k = 0; k < n; k++) KB.col(b, ox + cx + k, 0, CH_H);
    for (let x = 3; x < W - 3; x += r.int(6, 10)) { const ok = b.get(ox + x, g[x]) === T_SOLID && b.get(ox + x, g[x] - 1) === T_AIR; if (ok) b.ent('structure', ox + x, g[x] - 1, { kind: r.chance(0.6) ? 'k_pine' : 'k_rock', variant: r.int(0, 3), behind: true }); }
    b.ent('wind', ox, 0, { x0: ox + 2, x1: ox + W - 2, y0: 3, y1: 16, dir: r.chance(0.5) ? 1 : -1, str: lerp(0.35, 0.75, P.d), period: 260 });
    KB.foes(b, P, ox, W, g, 1 + (P.d > 0.45 ? 1 : 0)); if (r.chance(0.5)) P.enemy(ox + r.int(8, W - 8), 8, 'air');
  } },
  pass_bridge: { w: () => 32, build(b, ox, W, P) { // a rope bridge over a chasm, swinging in the gusts
    const r = P.rng, a = 7, e = W - 8, gap = P.d > 0.35 ? Math.round((a + e) / 2) : -9;
    for (let x = 0; x < W; x++) KB.col(b, ox + x, 0, x >= a && x <= e ? CH_H : FLOOR);
    for (let x = a; x <= e; x++) if (x !== gap && x !== gap + 1) b.set(ox + x, 16, T_ONEWAY);
    KB.paint(b, 'bridge', ox + a - 1, 16, e - a + 3, 1, { gap: gap >= 0 ? ox + gap : -99 });
    b.ent('structure', ox + 3, 15, { kind: 'k_pine', variant: r.int(0, 3), behind: true }); b.ent('structure', ox + W - 4, 15, { kind: 'k_rock', variant: r.int(0, 3), behind: true });
    b.ent('wind', ox, 0, { x0: ox + a, x1: ox + e + 1, y0: 3, y1: 17, dir: r.chance(0.5) ? 1 : -1, str: lerp(0.45, 0.95, P.d), period: 210 });
    P.enemy(ox + Math.round((a + e) / 2), 10, 'air'); if (P.d > 0.5) P.enemy(ox + a + 3, 8, 'air');
  } },
  pass_drift: { w: () => 30, build(b, ox, W, P) { // deep drifts and a frozen pond, slick underfoot
    const r = P.rng, p0 = 10 + r.int(0, 3), pw = 9, g = KB.walk(r, W, 14, 16);
    for (let x = p0 - 1; x < p0 + pw + 1; x++) g[x] = FLOOR;
    for (let x = 0; x < W; x++) KB.col(b, ox + x, 0, g[x]);
    KB.paint(b, 'ice', ox + p0, 16, pw, 1);
    b.ent('structure', ox + 3, g[3] - 1, { kind: 'k_pine', variant: r.int(0, 3), behind: true }); b.ent('structure', ox + W - 4, g[W - 4] - 1, { kind: 'k_pine', variant: r.int(0, 3), behind: true });
    P.enemy(ox + p0 + Math.round(pw / 2), 15); KB.foes(b, P, ox, W, g, P.d > 0.4 ? 1 : 0);
  } },
  frost_gallery: { w: () => 30, build(b, ox, W, P) { // a frozen colonnade: icicles let go as you pass, the floor is glazed
    const r = P.rng; for (let x = 0; x < W; x++) KB.col(b, ox + x, x % 6 === 3 ? 6 : 5, FLOOR);
    for (let x = 3; x < W - 2; x += 6) b.ent('structure', ox + x, 15, { kind: 'k_frostpillar', variant: r.int(0, 2), behind: true });
    const n = 2 + Math.round(P.d * 2); for (let k = 0; k < n; k++) b.ent('stalactite', ox + 5 + Math.round(k * (W - 10) / Math.max(1, n - 1)), 5, {});
    KB.paint(b, 'ice', ox + 8, 16, 6, 1); KB.paint(b, 'ice', ox + W - 13, 16, 5, 1);
    b.ent('structure', ox + Math.round(W / 2), 15, { kind: 'p_statue', variant: r.int(0, 3) });
    P.enemy(ox + r.int(6, W - 7), 15); if (P.d > 0.4) P.enemy(ox + r.int(6, W - 7), 9, 'air');
  } },
  frost_bridge: { w: () => 30, build(b, ox, W, P) { // the hall floor has fallen into an ice-shard pit; a slab bridge of ice spans it, cracked in places
    const r = P.rng, a = 8, e = W - 9, weak = P.d > 0.3;
    for (let x = 0; x < W; x++) { const pit = x >= a && x <= e; KB.col(b, ox + x, x % 7 === 2 ? 6 : 5, pit ? 19 : FLOOR); if (pit) b.set(ox + x, 18, T_SPIKE); }
    for (let x = a; x <= e; x++) { if (weak && (x - a) % 3 === 1) b.ent('crumble', ox + x, 16, {}); else b.set(ox + x, 16, T_ONEWAY); }
    KB.paint(b, 'iceslab', ox + a, 16, e - a + 1, 1);
    b.ent('structure', ox + 3, 15, { kind: 'k_frostpillar', variant: r.int(0, 2), behind: true }); b.ent('structure', ox + W - 4, 15, { kind: 'k_frostpillar', variant: r.int(0, 2), behind: true });
    b.ent('stalactite', ox + Math.round((a + e) / 2), 5, {}); P.enemy(ox + 4, 15); if (P.d > 0.35) P.enemy(ox + Math.round((a + e) / 2), 10, 'air');
  } },
  ice_tunnel: { w: () => 28, build(b, ox, W, P) { // a low crystal tunnel, glazed from end to end, with shards growing out of the floor
    const r = P.rng, c = KB.walk(r, W, 8, 11, 10, 2, 4);
    for (let x = 0; x < W; x++) KB.col(b, ox + x, c[x], FLOOR);
    KB.paint(b, 'ice', ox + 2, 16, W - 4, 1);
    const n = P.d > 0.45 ? 3 : 2; for (let k = 0; k < n; k++) { const sx = 6 + Math.round(k * (W - 12) / Math.max(1, n - 1)); b.set(ox + sx, 15, T_SPIKE); }
    for (let x = 4; x < W - 4; x += r.int(5, 8)) if (b.get(ox + x, c[x]) === T_AIR) b.ent('stalactite', ox + x, c[x], {});
    P.enemy(ox + r.int(8, W - 8), 15); if (P.d > 0.4) P.enemy(ox + r.int(8, W - 8), 13, 'air');
  } },
  ice_floe: { w: () => 32, build(b, ox, W, P) { // an underground river under a skin of ice: floes that sink when you land
    const r = P.rng, a = 6, e = W - 7, c = KB.walk(r, W, 7, 10, 9, 2, 4), sink = P.d > 0.3;
    for (let x = 0; x < W; x++) { const riv = x >= a && x <= e; KB.col(b, ox + x, c[x], riv ? 18 : FLOOR); if (riv) b.set(ox + x, 17, T_WATER); } // the river runs a step below the banks
    for (let x = a + 1; x <= e - 1; x += 4) { if (sink) b.ent('dropper', ox + x, 16, { w: 2 }); else { b.set(ox + x, 16, T_ONEWAY); b.set(ox + x + 1, 16, T_ONEWAY); } }
    b.ent('stalactite', ox + a + 3, c[a + 3], {}); b.ent('stalactite', ox + e - 3, c[e - 3], {});
    P.enemy(ox + 3, 15); P.enemy(ox + Math.round((a + e) / 2), 11, 'air');
  } }
});

// ---------- the roads between dungeons, rebuilt for each kit ----------
{ const o = buildWilds; buildWilds = function (i) {
  const r = o.apply(this, arguments), kit = KIT_WILDS[i]; if (!kit) return r;
  r.kit = kit; const W = r.w, H = r.h, T = r.tiles, at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? T_SOLID : T[y * W + x], set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) T[y * W + x] = v; };
  const g = []; for (let x = 0; x < W; x++) { let y = 1; while (y < H && !(isSolidT(at(x, y)) && !isSolidT(at(x, y - 1)))) y++; g.push(y); }
  const busy = new Set(); for (const e of r.ents) { if (e.type === 'enemy' || e.type === 'mood' || e.type === 'wind' || e.type === 'darkzone' || (e.type === 'structure' && /^p_/.test(e.kind || ''))) continue; const ex = Math.floor(e.x / TS); for (let k = -4; k <= 4; k++) busy.add(ex + k); }
  for (const k in r.markers) { const mx = Math.floor(r.markers[k].x / TS); for (let q = -5; q <= 5; q++) busy.add(mx + q); }
  const rng = new RNG('kitwilds' + i), spots = len => { const c = []; for (let x = 12; x < W - 26 - len; x++) { let ok = true; for (let k = 0; k < len; k++) if (Math.abs(g[x + k] - g[x]) > 2 || busy.has(x + k)) { ok = false; break; } for (let k = -3; k < len + 3 && ok; k++) for (let y = g[x] - 4; y <= g[x] + 1; y++) if (at(x + k, y) === T_SPIKE) { ok = false; break; } if (ok) c.push(x); } return c; }; // never next to spikes already on the road
  const push = (type, tx, ty, extra) => r.ents.push(Object.assign({ type, tx, ty, x: tx * TS, y: ty * TS }, extra || {}));
  const take = (x0, len) => { for (let k = -3; k < len + 3; k++) busy.add(x0 + k); };
  for (let n = 0; n < 2; n++) {
    const len = kit === 'pass' ? 11 : 10, c = spots(len); if (!c.length) break; const x0 = rng.pick(c), y0 = g[x0]; take(x0, len);
    for (let q = r.ents.length - 1; q >= 0; q--) { const e = r.ents[q], ex = Math.floor(e.x / TS); if (ex >= x0 - 1 && ex <= x0 + len && (e.type === 'enemy' || (e.type === 'structure' && /^p_/.test(e.kind || '')))) r.ents.splice(q, 1); } // small props and foes make way for the crossing
    for (let x = x0; x < x0 + len; x++) { for (let y = y0 - 6; y < y0; y++) set(x, y, T_AIR); for (let y = y0; y < H; y++) set(x, y, T_SOLID); g[x] = y0; } // level the ground under the crossing
    if (kit === 'pass') { // a chasm with a rope bridge over it
      const a = x0 + 3, e = x0 + len - 4; for (let x = a; x <= e; x++) { for (let y = y0; y < H; y++) set(x, y, T_AIR); set(x, y0, T_ONEWAY); }
      push('kitpaint', -1, -1, { kind: 'bridge', px: a - 1, py: y0, pw: e - a + 3, ph: 1, gap: -99 });
      push('wind', 0, 0, { x0: a, x1: e + 1, y0: y0 - 8, y1: y0 + 1, dir: rng.chance(0.5) ? 1 : -1, str: 0.5, period: 230 });
    } else { // a stream across the road, half bridged by a fallen log
      const a = x0 + 2, e = x0 + len - 3; for (let x = a; x <= e; x++) { set(x, y0, T_WATER); set(x, y0 + 1, T_WATER); set(x, y0 + 2, T_SOLID); }
      for (let x = a; x < a + 3; x++) set(x, y0, T_ONEWAY); push('kitpaint', -1, -1, { kind: 'log', px: a - 1, py: y0, pw: 4, ph: 1 });
    }
  }
  // scenery along the road, and the landmark of the region
  for (let x = 6; x < W - 6; x += rng.int(6, 11)) { if (busy.has(x) || !isSolidT(at(x, g[x])) || at(x, g[x] - 1) !== T_AIR) continue; push('structure', x, g[x] - 1, { kind: kit === 'pass' ? (rng.chance(0.65) ? 'k_pine' : 'k_rock') : 'k_trunk', variant: rng.int(0, 3), behind: true }); }
  const mid = Math.round(W * 0.42); let lx = -1; for (let d = 0; d < 30 && lx < 0; d++) for (const x of [mid + d, mid - d]) if (lx < 0 && x > 8 && x < W - 30 && isSolidT(at(x, g[x])) && at(x, g[x] - 1) === T_AIR) lx = x;
  if (lx >= 0 && (i === 1 || i === 4)) push('structure', lx, g[lx] - 1, { kind: i === 1 ? 'k_hollowtree' : 'k_belltower', variant: 0, behind: true });
  if (!r.ents.some(e => e.type === 'mood')) push('mood', -1, -1, { kind: kit === 'pass' ? 'blizzard' : 'leaves' });
  return r;
}; }
// dungeon floors in a kit get its weather
{ const o = applyLevelType; applyLevelType = function (r, t, i) { const res = o.apply(this, arguments); if (KIT_FLOORS[i]) { const m = r.ents.find(e => e.type === 'mood'); const kind = { forest: 'leaves', pass: 'blizzard', roots: 'spores', frosthall: 'snow', icecave: 'motes' }[t]; if (m) m.kind = kind; else r.ents.push({ type: 'mood', tx: -1, ty: -1, x: -16, y: -16, kind }); } return res; }; }

// ---------- painted pieces over the stone: logs, bridges, bark, ice ----------
const kitPaintCache = new Map();
ENT.kitpaint = class extends Ent {
  init() { this.w = 0; this.h = 0; }
  sprite() {
    const key = [this.kind, this.pw, this.ph, this.gap - this.px].join(':'); let s = kitPaintCache.get(key); if (s) return s;
    const W = this.pw * TS + 24, H = this.ph * TS + 44 + (this.gy ? (this.gy - this.py - this.ph) * TS : 0), m = makeCanvas(W, H), x = m.x, P = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h); }, ox = 12, oy = 24, R = new RNG(key);
    if (this.kind === 'log') { const L = this.pw * TS, y = oy - 3;
      P(ox, y, L, 12, '#3a2614'); P(ox, y + 1, L, 9, '#5a3a22'); for (let k = 0; k < L; k += R.int(3, 6)) P(ox + k, y + 2 + R.int(0, 5), R.int(2, 6), 1, '#3e2816'); P(ox, y, L, 2, '#4a7a2a'); for (let k = 0; k < L; k += 2) if (R.chance(0.5)) P(ox + k, y - 1, 1, 1, '#6aa03a');
      P(ox - 2, y, 4, 12, '#7a5a36'); P(ox - 1, y + 2, 2, 8, '#a8845a'); P(ox, y + 5, 1, 2, '#5a3a22'); P(ox + L - 2, y, 4, 12, '#7a5a36'); P(ox + L - 1, y + 2, 2, 8, '#a8845a'); }
    else if (this.kind === 'bark') { const L = this.pw * TS, h = this.ph * TS;
      P(ox, oy - 4, L, h + 8, '#2a1c10'); P(ox, oy - 3, L, h + 6, '#4a3220'); for (let k = 0; k < L; k += R.int(2, 4)) P(ox + k, oy - 3 + R.int(0, 3), 1, h + R.int(0, 4), '#3a2616'); P(ox, oy - 5, L, 3, '#3e6a26'); for (let k = 0; k < L; k++) if (R.chance(0.35)) P(ox + k, oy - 6 - R.int(0, 2), 1, R.int(1, 3), '#5a9032');
      const down = (this.gy - this.py) * TS; P(ox, oy + h, L, 3, 'rgba(20,12,6,0.55)'); // the shadowed inside of the trunk's roof
      for (const ex of [ox - 6, ox + L - 2]) { P(ex, oy - 6, 8, down + 6, '#2a1c10'); P(ex + 1, oy - 5, 6, down + 4, '#6a4a2c'); for (let j = oy; j < oy + down; j += 5) P(ex + 2, j, 3, 1, '#4a3220'); } } // the two mouths of the hollow log, down to the ground
    else if (this.kind === 'bridge' || this.kind === 'rootbridge') { const L = this.pw * TS, y = oy, roots = this.kind === 'rootbridge', gx = (this.gap - this.px) * TS;
      for (let k = 0; k < L; k += 4) { if (!roots && gx >= 0 && k >= gx && k < gx + 2 * TS) continue; P(ox + k, y, 3, 4, roots ? '#4a3420' : '#7a5a32'); P(ox + k, y, 3, 1, roots ? '#6a4a2c' : '#a08050'); }
      if (roots) { for (let k = 0; k < L; k += 3) P(ox + k, y + 3 + R.int(0, 3), 2, 1, '#3a2616'); for (let k = 0; k < L; k += R.int(6, 11)) P(ox + k, y + 4, 1, R.int(4, 10), '#3a2616'); }
      else { P(ox - 2, y - 16, 3, 22, '#3a2614'); P(ox + L - 1, y - 16, 3, 22, '#3a2614'); for (let k = 0; k <= L; k++) { const t = k / L, sag = Math.sin(t * Math.PI) * 6; if (gx >= 0 && k > gx && k < gx + 2 * TS) continue; P(ox + k, y - 14 + sag, 1, 1, '#a08050'); if (k % 8 === 0) P(ox + k, y - 13 + sag, 1, 13 - sag, '#8a6a40'); } } }
    else if (this.kind === 'iceslab') { const L = this.pw * TS; P(ox, oy, L, 6, '#a8d8f0'); P(ox, oy, L, 1, '#ffffff'); P(ox, oy + 5, L, 1, '#6aa0c8'); for (let k = 3; k < L; k += 48) P(ox + k, oy + 1, 1, 4, '#5a90b8'); for (let k = 0; k < L; k += R.int(6, 12)) P(ox + k, oy + 6, 1, R.int(2, 6), '#c8ecff'); }
    else if (this.kind === 'ice') { const L = this.pw * TS; P(ox, oy, L, 2, '#e8f8ff'); P(ox, oy + 2, L, 3, 'rgba(170,220,255,0.55)'); for (let k = 0; k < L; k += R.int(4, 9)) P(ox + k, oy, 2, 1, '#ffffff'); }
    s = { c: m.c, ox, oy }; kitPaintCache.set(key, s); return s;
  }
  draw(ctx, cx, cy) { const s = this.sprite(); ctx.drawImage(s.c, Math.round(this.px * TS - s.ox - cx), Math.round(this.py * TS - s.oy - cy)); }
};

// ---------- scenery: trunks, pines, rocks, frozen pillars, and the two landmarks ----------
function kitSprite(kind, variant) {
  const R = new RNG(kind + variant), mk = (w, h) => { const m = makeCanvas(w, h); return [m, (a, b, ww, hh, c) => { m.x.fillStyle = c; m.x.fillRect(Math.round(a), Math.round(b), ww, hh); }]; };
  const disc = (P, cx, cy, r, c, sq = 1) => { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j)) * sq); P(cx - w, cy + j, w * 2 + 1, 1, c); } };
  let m, P;
  if (kind === 'k_trunk') { const w = 16 + variant * 4, h = 200; [m, P] = mk(w + 24, h); const x0 = 12;
    P(x0, 0, w, h, '#1a120c'); P(x0 + 2, 0, w - 5, h, '#2a1e12'); for (let y = 0; y < h; y += R.int(3, 7)) P(x0 + R.int(2, w - 4), y, 1, R.int(4, 12), '#140e08'); P(x0 + 2, 0, 2, h, '#3a2a1a');
    for (let k = 0; k < 4; k++) { const rx = x0 + (k < 2 ? -k * 5 - 4 : w + (k - 2) * 5); P(rx, h - 6 + (k % 2) * 2, 8, 6, '#1a120c'); }
    for (let k = 0; k < 6; k++) P(x0 + R.int(0, w - 2), h - R.int(20, 160), R.int(2, 4), 1, '#2e4a20'); }
  else if (kind === 'k_pine') { const h = 34 + variant * 6; [m, P] = mk(30, h + 4); P(14, h - 6, 3, 10, '#2a1c10');
    for (let j = 0; j < h - 6; j++) { const t = j / (h - 6), w = Math.round(2 + t * 12 + (j % 6 < 2 ? -1 : 0)); P(15 - w, j, w * 2 + 1, 1, j % 6 < 2 ? '#e8f0f8' : t < 0.5 ? '#1e3a2c' : '#183024'); } }
  else if (kind === 'k_rock') { [m, P] = mk(34, 22); disc(P, 17, 16, 9, '#3a4250', 1.6); disc(P, 15, 14, 7, '#4a5462', 1.6); P(4, 6, 26, 3, '#eef4fa'); P(7, 5, 18, 1, '#ffffff'); }
  else if (kind === 'k_frostpillar') { const h = 150; [m, P] = mk(26, h); P(5, 8, 16, h - 8, '#4a5668'); P(7, 8, 3, h - 8, '#6a7890'); P(18, 8, 2, h - 8, '#3a4454'); P(2, 0, 22, 8, '#5a6878'); P(2, 0, 22, 2, '#dceefa'); P(2, h - 8, 22, 8, '#5a6878');
    for (let y = 12; y < h; y += R.int(8, 16)) P(5, y, 16, 1, '#3e4a5a'); for (let k = 0; k < 7; k++) P(R.int(3, 22), 8, 1, R.int(3, 9), '#d8f0ff'); }
  else if (kind === 'k_hollowtree') { [m, P] = mk(130, 190); const cx = 65;
    P(cx - 18, 70, 36, 120, '#2a1c10'); P(cx - 15, 70, 30, 120, '#4a3220'); for (let y = 70; y < 190; y += R.int(3, 6)) P(cx - 15 + R.int(0, 28), y, 1, R.int(5, 14), '#3a2616'); P(cx - 7, 140, 14, 40, '#120a06'); disc(P, cx, 140, 7, '#120a06');
    for (let k = 0; k < 6; k++) P(cx - 30 + k * 12, 182 + (k % 2), 10, 8, '#2a1c10');
    disc(P, cx, 50, 46, '#14280f', 0.9); disc(P, cx - 8, 42, 36, '#1e3a16', 0.9); disc(P, cx - 16, 32, 20, '#2a5020', 0.9); for (let k = 0; k < 40; k++) P(cx - 40 + R.int(0, 80), 10 + R.int(0, 70), 2, 2, R.chance(0.5) ? '#3a6a28' : '#4a8030'); }
  else if (kind === 'k_belltower') { [m, P] = mk(70, 160); const cx = 35;
    P(cx - 16, 40, 32, 120, '#4a5060'); P(cx - 14, 40, 6, 120, '#5e6676'); for (let y = 44; y < 160; y += 7) P(cx - 16, y, 32, 1, '#3a404e'); P(cx - 6, 132, 12, 28, '#14161c');
    P(cx - 12, 46, 24, 22, '#14161c'); P(cx - 3, 50, 6, 10, '#c89a3a'); P(cx - 4, 58, 8, 2, '#a07a2a'); P(cx, 46, 1, 4, '#2a2a30');
    for (let j = 0; j < 30; j++) { const w = Math.round(j * 0.75); P(cx - w, 10 + j, w * 2 + 1, 1, j < 12 ? '#eef4fa' : '#3a3e4c'); } P(cx - 20, 38, 40, 3, '#eef4fa'); for (let k = 0; k < 9; k++) P(cx - 18 + k * 4, 41, 1, R.int(2, 6), '#d8f0ff'); }
  else return null;
  return { c: m.c, lights: kind === 'k_belltower' ? [[35, 56]] : [] };
}
{ const o = structureSprite; structureSprite = function (kind, region, variant) { if (kind && kind.startsWith('k_')) { const key = kind + ':' + variant; let s = structCache.get(key); if (!s) { s = kitSprite(kind, variant || 0); structCache.set(key, s); } return s; } return o.apply(this, arguments); }; }

// ---------- dressing the stone: grass and brambles, snow and icicles, roots, rime, ice ----------
function kitDress(room, c) {
  const kit = room.kit, x = c.getContext('2d'), rng = new RNG(room.seed + 913), W = room.w, H = room.h, T = room.tiles;
  const solid = (tx, ty) => typeof shownSolid === 'function' ? shownSolid(room, tx, ty) : (tx >= 0 && ty >= 0 && tx < W && ty < H && isSolidT(T[ty * W + tx]));
  const tile = (tx, ty) => (tx < 0 || ty < 0 || tx >= W || ty >= H) ? T_SOLID : T[ty * W + tx], P = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  if (kit === 'icecave' || kit === 'frosthall') { x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = kit === 'icecave' ? 'rgba(120,190,255,0.30)' : 'rgba(170,205,255,0.16)'; x.fillRect(0, 0, c.width, c.height); x.restore(); }
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    const X = tx * TS, Y = ty * TS, t = tile(tx, ty);
    if (t === T_SPIKE) { // spikes become brambles in the woods and roots, ice shards in the cold
      x.clearRect(X, Y, TS, TS);
      if (kit === 'forest' || kit === 'roots') { for (let k = 0; k < 5; k++) { const bx = X + rng.int(0, 13), by = Y + 7 + rng.int(0, 6); P(bx, by, 4, 1, '#1e2a12'); P(bx + 1, by - 1, 1, 3, '#2e3e1a'); P(bx + rng.int(0, 3), by - 2, 1, 1, '#b8a060'); } P(X, Y + 13, TS, 3, '#1a2410'); for (let k = 0; k < 6; k++) P(X + rng.int(0, 15), Y + 6 + rng.int(0, 7), 1, 1, '#c8b070'); }
      else { for (let k = 0; k < 4; k++) { const bx = X + 1 + k * 4, h = 6 + rng.int(0, 5); for (let j = 0; j < h; j++) P(bx + Math.floor(j / 3), Y + 16 - h + j, Math.max(1, 3 - Math.floor(j / 3)), 1, j < 2 ? '#ffffff' : '#a8dcf8'); } }
      continue;
    }
    if (!solid(tx, ty)) continue;
    const open = ty > 0 && !solid(tx, ty - 1) && tile(tx, ty - 1) !== T_WATER, under = ty < H - 1 && !solid(tx, ty + 1) && tile(tx, ty + 1) !== T_WATER;
    if (open) {
      if (kit === 'forest') { P(X, Y, TS, 3, '#2e5a22'); P(X, Y + 3, TS, 1, '#1e3a16'); for (let k = 0; k < 6; k++) { const gx = X + rng.int(0, 15), h = rng.int(1, 4); P(gx, Y - h, 1, h, rng.chance(0.5) ? '#5a9a3a' : '#7aba4a'); } if (rng.chance(0.12)) { P(X + 6, Y - 3, 3, 2, '#d8c8a8'); P(X + 7, Y - 1, 1, 1, '#c8b898'); } }
      else if (kit === 'pass') { P(X, Y - 1, TS, 4, '#eef4fa'); P(X, Y + 3, TS, 1, '#b8c8dc'); if (rng.chance(0.4)) P(X + rng.int(0, 10), Y - 2, rng.int(3, 7), 1, '#ffffff'); }
      else if (kit === 'roots') { P(X, Y, TS, 2, '#2e4a22'); for (let k = 0; k < 3; k++) P(X + rng.int(0, 15), Y - 1, 1, 1, '#4a7a30'); }
      else { P(X, Y, TS, 2, '#e4f4ff'); if (rng.chance(0.3)) P(X + rng.int(0, 12), Y - 1, rng.int(2, 5), 1, '#ffffff'); if (kit === 'icecave' && rng.chance(0.14)) { const sx = X + rng.int(2, 12); P(sx, Y - 6, 2, 6, '#8ae0ff'); P(sx, Y - 6, 1, 2, '#ffffff'); P(sx + 2, Y - 3, 1, 3, '#5ab8e0'); } }
    }
    if (under) {
      if (kit === 'pass' || kit === 'frosthall' || kit === 'icecave') { for (let k = 0; k < 3; k++) if (rng.chance(0.55)) { const ix = X + rng.int(1, 14), h = rng.int(2, 8); for (let j = 0; j < h; j++) P(ix, Y + TS + j, j < h - 2 ? 2 : 1, 1, j === 0 ? '#ffffff' : '#c8ecff'); } }
      else if (kit === 'roots' || kit === 'forest') { for (let k = 0; k < 2; k++) if (rng.chance(kit === 'roots' ? 0.7 : 0.25)) { let rx = X + rng.int(1, 14); const h = rng.int(4, 16); for (let j = 0; j < h; j++) { if (j % 4 === 3) rx += rng.int(-1, 1); P(rx, Y + TS + j, 1, 1, j % 3 ? '#4a3420' : '#6a4a2c'); } } }
    }
    if (kit === 'roots' && rng.chance(0.08)) { const side = !solid(tx - 1, ty) ? 0 : !solid(tx + 1, ty) ? 15 : -1; if (side >= 0) for (let j = 0; j < TS; j += 2) P(X + side, Y + j, 1, 2, '#4a3420'); }
    if ((kit === 'pass' || kit === 'frosthall') && rng.chance(0.1)) P(X + rng.int(0, 14), Y + rng.int(0, 14), 2, 1, 'rgba(230,245,255,0.6)');
  }
}
{ const o = renderRoom; renderRoom = function (room) { const c = o.apply(this, arguments); if (room && room.kit) try { kitDress(room, c); } catch (e) { console.warn('kit dressing', e); } return c; }; }

// ---------- backgrounds and foregrounds for each kit ----------
const kitLayerCache = new Map();
function kitLayers(kit) {
  let L = kitLayerCache.get(kit); if (L) return L; L = [];
  const W = 960, H = 420, R = new RNG('kitbg' + kit), mk = (f, fn) => { const m = makeCanvas(W, H); m.x.imageSmoothingEnabled = false; fn(m.x, (a, b, w, h, c) => { m.x.fillStyle = c; m.x.fillRect(Math.round(a), Math.round(b), w, h); }); L.push({ c: m.c, f }); };
  const ridge = (P, col, base, amp, f1, f2, ph) => { for (let i = 0; i < W; i += 2) { const h = base + Math.sin(i / f1 + ph) * amp + Math.sin(i / f2 + ph * 2) * amp * 0.4; P(i, H - h, 2, h, col); } };
  if (kit === 'forest') {
    mk(0.1, (x, P) => { ridge(P, '#4a5e4a', 190, 18, 37, 13, 1); for (let k = 0; k < 26; k++) { const tx = R.int(0, W), w = R.int(4, 8); P(tx, H - 330, w, 330, '#435644'); } for (let k = 0; k < 40; k++) { const bx = R.int(0, W), by = R.int(0, 60), r = R.int(18, 34); for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j) * 1.4); P(bx - w, by + j, w * 2, 1, '#3e5040'); } } }); // misty trunks and a far-off canopy
    mk(0.3, (x, P) => { for (let k = 0; k < 9; k++) { const tx = R.int(0, W), w = R.int(14, 24); P(tx, 0, w, H, '#1e2c1c'); P(tx + 2, 0, 2, H, '#283a26'); for (let j = 0; j < 3; j++) P(tx - 10 - j * 6, H - 4 - j * 3, w + 20 + j * 12, 4, '#1e2c1c'); } ridge(P, '#1a2618', 60, 10, 23, 9, 3); for (let i = 0; i < W; i += 4) P(i, 0, 4, 30 + Math.abs(Math.sin(i / 27)) * 40, '#182416'); });
    mk(0.55, (x, P) => { for (let i = 0; i < W; i += 2) { const h = 14 + Math.abs(Math.sin(i / 13)) * 22 + Math.abs(Math.sin(i / 5)) * 6; P(i, H - h, 2, h, '#0e180c'); } for (let k = 0; k < 30; k++) { const fx = R.int(0, W), fh = R.int(10, 30); for (let j = 0; j < fh; j++) P(fx + Math.round(Math.sin(j / 4) * 3), H - j - 10, 1, 1, '#14220f'); } });
  } else if (kit === 'pass') {
    mk(0.06, (x, P) => { for (let k = 0; k < 7; k++) { const px = k * 150 + R.int(-30, 30), w = R.int(220, 320), h = R.int(170, 250); for (let j = 0; j < h; j++) { const half = Math.round(w / 2 * j / h), y = H - 80 - h + j, snow = j < h * 0.32 + Math.sin(j) * 3; P(px - half, y, half, 1, snow ? '#f4f8ff' : '#9aa6b8'); P(px, y, half, 1, snow ? '#ccd6e4' : '#7a8698'); } } P(0, H - 80, W, 80, '#7a8698'); });
    mk(0.22, (x, P) => { ridge(P, '#4e5a6c', 120, 34, 41, 17, 2); for (let i = 0; i < W; i += 2) { const top = H - (120 + Math.sin(i / 41 + 2) * 34 + Math.sin(i / 17 + 4) * 13.6); P(i, top, 2, 4, '#e8eef6'); } for (let k = 0; k < 14; k++) { const tx = R.int(0, W), h = R.int(20, 36), base = H - 60; for (let j = 0; j < h; j++) { const w = Math.round(1 + j / h * 7); P(tx - w, base - h + j, w * 2 + 1, 1, j % 6 < 2 ? '#d8e4ee' : '#263a34'); } } });
    mk(0.5, (x, P) => { for (let k = 0; k < 12; k++) { const bx = R.int(0, W), r = R.int(16, 34); for (let j = -r; j <= 0; j++) { const w = Math.round(Math.sqrt(r * r - j * j) * 1.5); P(bx - w, H - 4 + j, w * 2, 1, j > -r + 4 ? '#2a3240' : '#e8f0f8'); } } });
  } else if (kit === 'roots') {
    mk(0.3, (x, P) => { for (let k = 0; k < 40; k++) { let rx = R.int(0, W); const len = R.int(60, 260); for (let j = 0; j < len; j++) { if (j % 7 === 6) rx += R.int(-2, 2); P(rx, j, R.chance(0.2) ? 3 : 2, 1, '#22160e'); } } });
    mk(0.5, (x, P) => { for (let k = 0; k < 24; k++) { const mx = R.int(0, W), my = R.int(180, H - 20); const g = x.createRadialGradient(mx, my, 0, mx, my, 10); g.addColorStop(0, 'rgba(150,230,170,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(mx - 10, my - 10, 20, 20); P(mx, my, 2, 2, '#b8f0c8'); } });
  } else if (kit === 'frosthall') {
    mk(0.25, (x, P) => { for (let k = 0; k < W; k += 120) { P(k + 30, 60, 50, 260, '#1a2230'); P(k + 34, 64, 42, 252, '#2a3a52'); const g = x.createLinearGradient(0, 64, 0, 316); g.addColorStop(0, 'rgba(160,200,255,0.35)'); g.addColorStop(1, 'rgba(160,200,255,0.05)'); x.fillStyle = g; x.fillRect(k + 34, 64, 42, 252); for (let j = 0; j < 21; j++) { const w = Math.round(Math.sqrt(441 - j * j)); P(k + 55 - w, 60 - j, w * 2, 1, '#1a2230'); } P(k + 54, 64, 2, 252, '#1a2230'); P(k + 34, 180, 42, 2, '#1a2230'); } });
    mk(0.45, (x, P) => { for (let k = 0; k < W; k += 160) { P(k, 0, 26, H, '#202a38'); P(k + 3, 0, 4, H, '#34425a'); P(k - 4, 40, 34, 8, '#2a3646'); for (let j = 0; j < 6; j++) P(k + R.int(0, 24), 48, 1, R.int(4, 14), '#c8e8ff'); } });
  } else if (kit === 'icecave') {
    mk(0.2, (x, P) => { for (let k = 0; k < 22; k++) { const cx = R.int(0, W), w = R.int(10, 26), top = R.int(0, 120), bot = H - R.int(0, 120); P(cx, top, w, bot - top, 'rgba(120,190,240,0.25)'); P(cx + 2, top, 2, bot - top, 'rgba(220,245,255,0.35)'); } const g = x.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 400); g.addColorStop(0, 'rgba(90,170,230,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); });
    mk(0.45, (x, P) => { for (let k = 0; k < 30; k++) { const sx = R.int(0, W), h = R.int(20, 80); for (let j = 0; j < h; j++) P(sx + j / 8, j, Math.max(1, 6 - j / 10), 1, j < 4 ? '#e8f8ff' : 'rgba(150,210,250,0.5)'); } });
  }
  kitLayerCache.set(kit, L); return L;
}
function kitForeground(kit) {
  const key = 'fg:' + kit; let L = kitLayerCache.get(key); if (L) return L;
  const W = 1200, H = 420, R = new RNG(key), m = makeCanvas(W, H), x = m.x, P = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h); };
  if (kit === 'forest') { for (let k = 0; k < 6; k++) { const lx = R.int(0, W); for (let j = 0; j < 30; j++) P(lx + j * 2, 0, 2, 6 + Math.round(Math.abs(Math.sin(j / 3)) * 12) + (j % 5 === 0 ? R.int(4, 14) : 0), '#05080a'); } /* leaves hanging into view, ferns along the bottom */ for (let k = 0; k < 12; k++) { const fx = R.int(0, W); for (let j = 0; j < 40; j++) { P(fx + j, H - 26 + Math.round(Math.sin(j / 6) * 5) + Math.abs(j - 20) * 0.6, 2, 3, '#05080a'); } } }
  else if (kit === 'pass') { for (let k = 0; k < 5; k++) { const bx = R.int(0, W), r = R.int(24, 46); for (let j = -r; j <= 0; j++) { const w = Math.round(Math.sqrt(r * r - j * j) * 1.4); P(bx - w, H + j, w * 2, 1, j > -r + 5 ? '#06080c' : '#c8d4e2'); } } }
  else if (kit === 'roots') { for (let k = 0; k < 7; k++) { let rx = R.int(0, W); const len = R.int(40, 120); for (let j = 0; j < len; j++) { if (j % 6 === 5) rx += R.int(-3, 3); P(rx, j, 4 - Math.floor(j / 40), 1, '#05040a'); } } }
  else if (kit === 'frosthall' || kit === 'icecave') { for (let k = 0; k < 9; k++) { const sx = R.int(0, W), h = R.int(30, 90); for (let j = 0; j < h; j++) P(sx + j / 10, j, Math.max(1, 9 - j / 9), 1, kit === 'icecave' ? 'rgba(10,20,34,0.95)' : '#06080c'); } }
  L = { c: m.c, f: 1.35 }; kitLayerCache.set(key, L); return L;
}
{ const o = drawParallax; drawParallax = function (ctx, cx, cy) {
  const r = G.room; if (!r || !r.kit) return o.apply(this, arguments);
  if (r.kit === 'pass') { // clouds drifting past the peaks
    for (let k = 0; k < 6; k++) { const w = 90 + k * 17, cxp = ((k * 211 + G.frame * (0.05 + k * 0.012) - cx * 0.04) % (G.vw + w * 2)) - w, cyp = 20 + (k * 37) % 70;
      ctx.fillStyle = 'rgba(240,246,255,0.22)'; ctx.fillRect(Math.round(cxp), cyp, w, 6); ctx.fillRect(Math.round(cxp + w * 0.2), cyp - 4, w * 0.5, 4); ctx.fillStyle = 'rgba(200,214,232,0.18)'; ctx.fillRect(Math.round(cxp + 6), cyp + 6, w - 12, 3); } }
  const roomH = r.h * TS;
  for (const L of kitLayers(r.kit)) { const w = L.c.width, ox = -Math.round(cx * L.f) % w, y = Math.round(G.vh - L.c.height + 60 + (roomH - G.vh - cy) * L.f * 0.35); for (let x = ox - w; x < G.vw; x += w) if (x + w > 0) ctx.drawImage(L.c, x, y); }
}; }
{ const o = foregroundLayer; foregroundLayer = function (region) { const r = G.room; if (r && r.kit) return kitForeground(r.kit); return o.apply(this, arguments); }; }
{ const o = drawShafts; drawShafts = function (ctx, cx) { // sunlight through the canopy, even down in the woods' dungeon floors
  const r = G.room; if (r && r.kit === 'forest' && r.kind !== 'wilds') { const k = r.kind; r.kind = 'wilds'; try { return o.apply(this, arguments); } finally { r.kind = k; } }
  return o.apply(this, arguments);
}; }

// ---------- weather for the kits: falling leaves and a mountain blizzard ----------
{ const o = ENT.mood.prototype.draw; ENT.mood.prototype.draw = function (ctx, cx, cy) {
  const k = this.kind; if (k !== 'leaves' && k !== 'blizzard') return o.apply(this, arguments);
  if (!this.late) { this.late = true; G.lateDraw.push(c2 => this.draw(c2, cx, cy)); return; } this.late = false;
  const t = G.frame, W = G.vw + 24, H = G.vh + 24, wrap = (v, m) => ((v % m) + m) % m - 12;
  if (k === 'leaves') { const cols = ['#c8a040', '#a8602a', '#7a9a3a', '#d8b858'];
    for (let q = 0; q < 22; q++) { const h1 = (q * 7919 % 1000) / 1000, h2 = (q * 104729 % 1000) / 1000, sp = 0.5 + h2 * 0.7, x = wrap(h1 * W * 7 - cx * 0.75 + t * 0.25 * sp + Math.sin(t / 40 + q) * 10, W), y = wrap(h2 * H * 5 - cy * 0.75 + t * 0.35 * sp, H), flip = Math.sin(t / 12 + q) > 0;
      ctx.globalAlpha = 0.85; ctx.fillStyle = cols[q % 4]; ctx.fillRect(Math.round(x), Math.round(y), flip ? 3 : 1, flip ? 1 : 2); if (flip) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(Math.round(x) + 1, Math.round(y) + 1, 2, 1); } }
  } else {
    for (let q = 0; q < 70; q++) { const h1 = (q * 7919 % 1000) / 1000, h2 = (q * 104729 % 1000) / 1000, sp = 0.6 + h2 * 0.9, x = wrap(h1 * W * 7 - cx * 0.8 - t * 1.6 * sp, W), y = wrap(h2 * H * 5 - cy * 0.8 + t * 0.7 * sp, H);
      ctx.globalAlpha = 0.85; ctx.fillStyle = '#f4f8ff'; ctx.fillRect(Math.round(x), Math.round(y), q % 5 === 0 ? 2 : 1, q % 5 === 0 ? 2 : 1); if (q % 9 === 0) { ctx.globalAlpha = 0.18; ctx.fillRect(Math.round(x), Math.round(y), 12, 1); } }
  }
  ctx.globalAlpha = 1;
}; }

// ---------- slick ice underfoot ----------
function kitIceUnder(p) {
  const r = G.room; if (!r || !r.kit || !p.onGround) return false;
  if (!r._ice) { r._ice = new Set(); for (const e of r.ents) if (e.type === 'kitpaint' && e.kind === 'ice') for (let k = 0; k < e.pw; k++) r._ice.add((e.px + k) + ',' + e.py); }
  if (!r._ice.size) return false; const ty = Math.round((p.y + p.h) / TS); for (let tx = Math.floor((p.x + 1) / TS); tx <= Math.floor((p.x + p.w - 1) / TS); tx++) if (r._ice.has(tx + ',' + ty)) return true; return false;
}
{ const o = Player.prototype.update; Player.prototype.update = function () { this.onIce = kitIceUnder(this); return o.apply(this, arguments); }; } // the run code grips less while this is set
