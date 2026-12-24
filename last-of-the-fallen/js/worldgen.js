// ===== World generation: rooms are generated deterministically from their id =====
'use strict';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const FLYERS = ['sporefly', 'wisp', 'bat', 'shade'];
const roomCache = new Map();
function getRoom(id) {
  let r = roomCache.get(id); if (r) return r;
  let m;
  if (id === 'creation') r = buildCreation();
  else if ((m = id.match(/^v(\d)$/))) { if (m[1] !== '0') return getRoom('v0'); r = buildVillage(0); } // one village for the whole game: Lanternrest
  else if ((m = id.match(/^w(\d+)$/))) r = buildWilds(+m[1]);
  else if ((m = id.match(/^d(\d+)f(\d)$/))) r = buildFloor(+m[1], +m[2]);
  else if ((m = id.match(/^d(\d+)b$/))) r = buildBoss(+m[1]);
  else throw new Error('Unknown room ' + id);
  roomCache.set(id, r); return r;
}
const WORLD_LOOK = 0; // one look for the whole game: every area is drawn with the Mosslight colours and scenery
function finishRoom(b, info) {
  const room = Object.assign({ w: b.w, h: b.h, tiles: b.t, seed: hashStr(info.id) % 100000, ents: [], markers: {}, exits: b.exits, lights: [] }, info);
  room.homeRegion = room.region; room.region = WORLD_LOOK; room.temp = 'mild';
  if (room.dIndex !== undefined && (room.kind === 'dungeon' || room.kind === 'boss' || room.kind === 'wilds')) { // every 3 dungeons the land changes: its colours, its weather, and what fills its pools
    const bi = biomeOf(room.dIndex), B = BIOMES[bi]; room.biome = bi; room.region = B.look; room.temp = B.temp; if (room.kind === 'wilds') room.name = B.name;
  }
  const keepTile = { colorstate: 1, brazgroup: 1, arena: 1, cblock: 0, structure: 1, npc: 1 };
  for (const e of b.ents) {
    if (!keepTile[e.type] && e.tx >= 0) { const h = e.h || 1; for (let k = 0; k < h; k++) if (b.get(e.tx, e.ty + k) !== T_AIR && e.type !== 'crumble') b.set(e.tx, e.ty + k, T_AIR); }
    room.ents.push(Object.assign({}, e, { x: e.tx * TS, y: e.ty * TS }));
  }
  for (const k in b.markers) room.markers[k] = { x: b.markers[k].tx * TS + 8, y: (b.markers[k].ty + 1) * TS };
  return room;
}
function makeP(i, f, k, d, rng, b, extra) {
  const region = DUNGEONS[i] ? DUNGEONS[i].region : 0, roster = BIOME_ROSTER[biomeOf(i)] || ENEMY_ROSTER[region];
  const P = Object.assign({ d, rng, seed: hashStr('s' + i + f + k), pre: 'c' + k, dIndex: i, region, roster }, extra);
  P.id = s => P.pre + '.' + s;
  P.enemy = (tx, ty, kind) => {
    let type;
    if (kind === 'air') { const fl = roster.filter(t => FLYERS.includes(t)); type = rng.pick(fl.length ? fl : ['sporefly']); }
    else { const gr = roster.filter(t => !FLYERS.includes(t)); type = kind || rng.pick(gr); }
    b.ent('enemy', tx, ty, { kind: type, lvl: i });
  };
  P.loot = () => {
    const r = rng.next();
    if (r < 0.18 && f <= 1) return { vessel: 1 };
    if (r < 0.55) return { glimmer: 20 + i * 14 + rng.int(0, 10 + i * 4) };
    if (r < 0.75) return { item: 'draught', n: 1 };
    if (r < 0.88) return { item: 'flask', n: 2 };
    return { item: 'pearl', n: 1 };
  };
  return P;
}

// ---------- dungeon floors ----------
const DUNGEON_THEMES = ['crypt', 'library', 'overgrown', 'forge', 'crystal', 'shrine', 'ruins', 'storage'];
// every dungeon has its own feel: what fills its halls, what hangs in the air, and the trick it likes to play
const DUNGEON_MOODS = [
  { name: 'fog', themes: ['crypt', 'ruins'], twist: 'dark', line: 'A cold fog clings to the floor.' },
  { name: 'drips', themes: ['overgrown', 'storage'], twist: 'stalactites', line: 'Water drips from every stone.' },
  { name: 'embers', themes: ['forge', 'storage'], twist: 'ambush', line: 'Embers drift up from somewhere below.' },
  { name: 'spores', themes: ['overgrown', 'library'], twist: 'ghostlight', line: 'Pale spores hang in the air.' },
  { name: 'ash', themes: ['ruins', 'shrine'], twist: 'crumbling', line: 'Ash falls here like slow snow.' },
  { name: 'motes', themes: ['crystal', 'shrine'], twist: 'ghostlight', line: 'Crystal dust glitters in the dark.' },
  { name: 'gusts', themes: ['library', 'crypt'], twist: 'wind', line: 'Cold drafts moan through the halls.' }
];
DUNGEON_MOODS.push({ name: 'snow', themes: ['crystal', 'crypt'], twist: 'crumbling', line: 'Snow sifts down through cracks in the stone.' }, { name: 'heat', themes: ['forge', 'ruins'], twist: 'ambush', line: 'The air ripples with heat.' });
const MOODS_BY_TEMP = { cold: ['snow', 'fog', 'gusts', 'snow', 'motes'], hot: ['embers', 'heat', 'ash', 'embers', 'heat'], mild: ['fog', 'drips', 'spores', 'motes', 'gusts', 'drips', 'spores'] };
function dungeonMood(i) { const pool = MOODS_BY_TEMP[BIOMES[biomeOf(i)].temp], name = pool[(i * 3 + 1) % pool.length]; return DUNGEON_MOODS.find(m => m.name === name); }
function decorateChamber(b, ox, W, rng, ents, prefer) {
  const theme = ROOM_THEMES[prefer && rng.chance(0.7) ? rng.pick(prefer) : rng.pick(DUNGEON_THEMES)], busy = new Set();
  for (const e of ents) for (let k = -1; k <= 1; k++) busy.add(e.tx + k);
  busy.add(ox); busy.add(ox + 1); busy.add(ox + W - 2); busy.add(ox + W - 1);
  let n = 0;
  for (let x = ox + 2 + rng.int(0, 2); x < ox + W - 3 && n < 4; x += rng.int(3, 6)) {
    if (busy.has(x) || [-1, 0, 1].some(k => b.get(x + k, 15) !== T_AIR || b.get(x + k, 16) !== T_SOLID) || b.get(x, 14) !== T_AIR) continue; // the whole prop stands on real floor
    b.ent('structure', x, 15, { kind: rng.pick(theme.floor), variant: rng.int(0, 9), behind: true }); n++;
  }
  if (theme.ceil.length) for (let x = ox + 3 + rng.int(0, 3), m = 0; x < ox + W - 3 && m < 3; x += rng.int(4, 8)) {
    let y = 2; while (y < 8 && b.get(x, y) !== T_AIR) y++;
    if (y >= 8 || !isSolidT(b.get(x, y - 1))) continue;
    { let fy = y; while (fy < 18 && b.get(x, fy) === T_AIR) fy++; if (fy - y < 4 || [-1, 0, 1].some(k => b.get(x + k, fy) !== T_SOLID)) continue; } // only hang it above solid floor, with room to hang
    b.ent('structure', x, y, { kind: rng.pick(theme.ceil), variant: rng.int(0, 9), hang: true, behind: true }); m++;
  }
}
const PUZZLE_ROOMS = new Set(['drop_platforms', 'phantom_path', 'blink_run', 'wind_crossing', 'gauntlet_combo', 'key_vault', 'bounce_tower', 'dark_hall', 'stalactite_run', 'lever_trio', 'plate_block', 'timed_lever', 'twin_plates', 'crystal_bridge', 'crystal_climb', 'mirror_1', 'mirror_2', 'brazier_order', 'runes_memory', 'combo', 'dash_gap', 'lever_gate', 'high_lever', 'moving_lift']);
const TUTORIAL = [['lever_gate', 'spike_run', 'plate_block'], ['bounce_tower', 'arena', 'timed_lever']];
const floorD = (i, f) => { const F = DUNGEONS[i].floors; return i < 2 ? clamp(0.3 + (i + f / F) * 0.18, 0, 1) : clamp(0.58 + (i + f / F) / 19 * 0.6, 0, 1); }; // harder from the start, in every difficulty mode
let WORLD_PLAN = null;
function planWorld() {
  if (WORLD_PLAN) return WORLD_PLAN; WORLD_PLAN = {}; const rng = new RNG('worldplan'), last = {}; let slot = 0;
  for (const l of TUTORIAL) for (const k of l) last[k] = slot++;
  let debuts = 0, curI = -1;
  for (let i = 1; i < 20; i++) for (let f = 0; f < DUNGEONS[i].floors; f++) {
    if (i !== curI) { curI = i; debuts = 0; } const quota = i < 3 ? 3 : (i % 2 ? 2 : 1); // each dungeon unveils a few designs you have not met yet
    const d = floorD(i, f), list = [];
    const pool = Object.keys(CHAMBERS).filter(k => { const c = CHAMBERS[k]; return c.dmin !== undefined && d >= c.dmin && d <= c.dmax && k !== 'treasure_climb' && k !== 'treasure_trial'; });
    for (let n = 0; n < DUNGEONS[i].chambers; n++) {
      let cands = pool.filter(k => !list.includes(k) && (last[k] === undefined ? debuts < quota : slot - last[k] >= 10));
      if (!cands.length) cands = pool.filter(k => !list.includes(k));
      const unseen = cands.filter(k => last[k] === undefined);
      let pick;
      if (BIOMES[biomeOf(i)].temp === 'hot' && cands.includes('brazier_order') && rng.chance(0.5)) pick = 'brazier_order'; // the volcano dungeons favour the burning-flame rite
      else if (unseen.length && debuts < quota) { unseen.sort((a, b) => CHAMBERS[a].dmin - CHAMBERS[b].dmin); pick = rng.pick(unseen.slice(0, 2)); debuts++; }
      else { const w = cands.map(k => Math.min(60, slot - (last[k] ?? -60))); let r = rng.next() * w.reduce((a, b) => a + b, 0); pick = cands[0]; for (let j = 0; j < cands.length; j++) { r -= w[j]; if (r <= 0) { pick = cands[j]; break; } } }
      list.push(pick); last[pick] = slot++;
    }
    WORLD_PLAN['d' + i + 'f' + f] = list;
  }
  return WORLD_PLAN;
}
const TWISTS = ['dark', 'stalactites', 'ambush', 'wind', 'ghostlight', 'crumbling'];
// the one-way ledges inside a chamber, as runs: [x, y, length]
function ledgeRuns(b, ox, W) { const out = []; for (let y = 3; y <= 15; y++) for (let x = ox + 1; x < ox + W - 1; x++) { if (b.get(x, y) !== T_ONEWAY || b.get(x - 1, y) === T_ONEWAY) continue; let n = 0; while (x + n < ox + W - 1 && b.get(x + n, y) === T_ONEWAY) n++; out.push([x, y, n]); } return out; }
function addTwist(b, ox, W, k, P, rng) { // a twist so a returning room type plays differently
  if (['entry', 'descent', 'sanctum', 'cage_room', 'dark_hall', 'phantom_path', 'gloam_chase', 'stalactite_run', 'acid_ceiling', 'wind_crossing', 'saw_gauntlet'].includes(k)) return null;
  if (!rng.chance(P.d < 0.3 ? 0.55 : 0.95)) return null;
  let acid = false; for (let x = ox; x < ox + W && !acid; x++) for (let y = 12; y <= 17; y++) if (b.get(x, y) === T_ACID) { acid = true; break; }
  const timed = ['timed_lever', 'gauntlet_combo', 'collapse_run', 'lever_trio', 'treasure_trial'].includes(k);
  const puzzle = PUZZLE_ROOMS.has(k), ledges = ledgeRuns(b, ox, W).filter(r => r[2] <= 6).length;
  const pool = TWISTS.filter(t => !(t === 'wind' && (acid || timed)) // no gusts over acid jumps or against a clock
    && !(t === 'stalactites' && puzzle) // nothing falls on a puzzle while you work it out (the flames, the tablet, the blocks)
    && !(t === 'crumbling' && (acid || timed || puzzle || ledges < 2 || k === 'drop_platforms')) // ledges that give way, only where you never have to wait on one
    && !(t === 'ghostlight' && (ledges < 2 || P.d < 0.3 || k === 'phantom_path')));
  const fav = P.mood && P.mood.twist, tw = fav && pool.includes(fav) && rng.chance(0.55) ? fav : rng.pick(pool);
  // late dungeons can stack a second twist on top (never two kinds of wind)
  if (P.dIndex >= 6 && rng.chance(clamp((P.dIndex - 5) / 12, 0, 0.75))) { const t2 = rng.pick(pool.filter(t => t !== tw)); applyTwist(b, ox, W, P, rng, t2); }
  applyTwist(b, ox, W, P, rng, tw); return tw;
}
function applyTwist(b, ox, W, P, rng, tw) {
  if (tw === 'ghostlight' || tw === 'crumbling') { // turn the ledges into ghost ledges (seen only in lantern light) or ones that drop
    for (const [x, y, n] of ledgeRuns(b, ox, W)) { if (n > 6) continue; for (let k = 0; k < n; k++) b.set(x + k, y, T_AIR); b.ent(tw === 'ghostlight' ? 'phantom' : 'dropper', x, y, { w: n }); }
    return;
  }
  if (tw === 'dark') b.ent('darkzone', ox, 0, { x0: ox + 1, x1: ox + W - 1 });
  else if (tw === 'ambush') { P.enemy(ox + Math.floor(W / 3), 6, 'air'); P.enemy(ox + Math.floor(W * 2 / 3), 7, 'air'); }
  else if (tw === 'wind') b.ent('wind', ox, 0, { x0: ox + 2, x1: ox + W - 2, y0: 3, y1: 16, dir: rng.chance(0.5) ? 1 : -1, str: lerp(0.5, 1.0, P.d), period: 240 });
  else if (tw === 'stalactites') for (let x = ox + 4; x < ox + W - 4; x += 5) { let y = 2; while (y < 8 && b.get(x, y) !== T_AIR) y++; if (y < 8 && isSolidT(b.get(x, y - 1)) && b.get(x, y + 1) === T_AIR) b.ent('stalactite', x, y, {}); }
}
function buildFloor(i, f) {
  const D = DUNGEONS[i], F = D.floors, last = f === F - 1, rng = new RNG('dungeon' + i + 'f' + f);
  const d = (i === 0 && f === 0) ? 0.26 : floorD(i, f); // gentle first two dungeons, then a steep climb
  const mood = dungeonMood(i);
  const abil = { walljump: abilityAvailableIn('walljump', i), dash: abilityAvailableIn('dash', i), dbljump: abilityAvailableIn('dbljump', i) };
  let list;
  if (i === 0) list = TUTORIAL[f].slice();
  else {
    list = planWorld()['d' + i + 'f' + f].slice();
    if (i >= 2) list.splice(rng.int(1, list.length), 0, 'treasure_trial');
  }
  if (f === 0 && FAMILIAR_FOUND[i]) list.splice(Math.min(2, list.length), 0, 'cage_room');
  list.unshift('entry'); list.push(last ? 'sanctum' : 'descent');
  // measure widths
  const Ps = list.map((k, idx) => { const P = makeP(i, f, idx, d, rng, null, { firstFloor: f === 0, shrine: F >= 4 && f === Math.floor(F / 2), cage: FAMILIAR_FOUND[i], entryText: f === 0 ? D.name + '. In its depths waits ' + D.bossName + '. ' + mood.line : D.name + ' - Floor ' + ROMAN[f] }); if (CHAMBERS[k].prep) CHAMBERS[k].prep(P); return P; });
  const widths = list.map((k, idx) => CHAMBERS[k].w(Ps[idx]));
  const W = widths.reduce((a, c) => a + c, 0);
  const b = new Builder(W, CH_H);
  let ox = 0;
  list.forEach((k, idx) => {
    const P = Ps[idx]; P.enemy = makeP(i, f, idx, d, rng, b).enemy; P.loot = makeP(i, f, idx, d, rng, b).loot;
    const before = b.ents.length; CHAMBERS[k].build(b, ox, widths[idx], P);
    const added = b.ents.slice(before);
    for (const e of added) if (e.type === 'reset') { e.x0 = ox; e.x1 = ox + widths[idx]; e.group = e.group || P.pre; }
    if (PUZZLE_ROOMS.has(k) && !added.some(e => e.type === 'reset')) b.ent('reset', ox + 1, 15, { group: P.pre, x0: ox, x1: ox + widths[idx] });
    decorateChamber(b, ox, widths[idx], new RNG('theme' + i + ':' + f + ':' + idx), b.ents.slice(before), mood.themes);
    P.mood = mood; if (i > 0) addTwist(b, ox, widths[idx], k, P, new RNG('twist' + i + ':' + f + ':' + idx));
    { const hr = new RNG('harass' + i + ':' + f + ':' + idx); if (k !== 'entry' && k !== 'sanctum' && k !== 'descent' && hr.chance(lerp(0.4, 0.95, d))) P.enemy(ox + hr.int(5, widths[idx] - 6), 6, 'air'); } // a flyer to harass you mid-jump
    ox += widths[idx];
  });
  b.ent('mood', -1, -1, { kind: mood.name }); // drifting fog, drips, embers... (tx -1: touches no tiles)
  b.exits.push({ side: 'left', y0: 12, y1: 15, to: f === 0 ? 'w' + i : 'd' + i + 'f' + (f - 1), at: f === 0 ? 'gate' : 'end' });
  b.exits.push({ side: 'right', y0: 12, y1: 15, to: last ? 'd' + i + 'b' : 'd' + i + 'f' + (f + 1), at: 'start' });
  return finishRoom(b, { id: 'd' + i + 'f' + f, kind: 'dungeon', style: 'brick', region: D.region, dIndex: i, floor: f, name: D.name, sub: 'Floor ' + ROMAN[f], song: 'dungeon', ambient: 0.52, chambers: list });
}

// ---------- boss arenas ----------
function buildBoss(i) {
  const D = DUNGEONS[i], final = i === 19, W = final ? 44 : 36, H = final ? 22 : 18, fy = H - 3;
  const b = new Builder(W, H);
  b.fill(1, 2, W - 2, fy - 2, T_AIR); b.fill(0, fy - 4, 1, 4, T_AIR);
  b.fill(6, fy - 2, 4, 1, T_ONEWAY); b.fill(W - 10, fy - 2, 4, 1, T_ONEWAY);
  if (final) b.fill(Math.floor(W / 2) - 3, fy - 4, 6, 1, T_ONEWAY);
  b.marker('start', 2, fy - 1); b.marker('center', Math.floor(W / 2), fy - 1);
  b.ent('door', 1, fy - 4, { h: 4, id: 'bossgate', cond: { not: ['boss:active'] } });
  b.ent('bossfight', 0, 0, { boss: D.boss, dIndex: i, tx: Math.floor(W / 2), ty: fy - 1, trigger: 7 });
  b.exits.push({ side: 'left', y0: fy - 4, y1: fy - 1, to: 'd' + i + 'f' + (D.floors - 1), at: 'end' });
  return finishRoom(b, { id: 'd' + i + 'b', kind: 'boss', style: 'brick', region: D.region, dIndex: i, name: D.bossName, sub: D.bossSub, song: final ? 'final' : 'boss', ambient: 0.5 });
}

// ---------- wilds (overworld paths between villages, with a dungeon gate each) ----------
function buildWilds(i) {
  const r = Math.floor(i / 4), rng = new RNG('wilds' + i), W = 110 + (i % 4) * 12, H = 26, base = 20;
  const b = new Builder(W, H);
  const gateX = W - 20, style = ['hills', 'pools', 'columns', 'terraces'][(i + r) % 4];
  const g = new Array(W).fill(base), c = new Array(W).fill(4);
  let cur = base, cc = 6, run = 0;
  for (let x = 0; x < W; x++) {
    if (x > 7 && x < W - 8 && Math.abs(x - gateX) > 7 && --run <= 0) { // natural ground: flat stretches joined by small steps
      cur = clamp(cur + (style === 'terraces' ? rng.pick([-2, 2, 0]) : rng.pick([-1, -1, 0, 1, 1])), 15, 21); run = style === 'terraces' ? rng.int(6, 10) : rng.int(3, 7);
    }
    if (x <= 7 || x >= W - 8 || Math.abs(x - gateX) <= 7) cur = approach(cur, base, 1);
    g[x] = cur; if (x % 2 === 0) cc = clamp(cc + rng.int(-1, 1), 2, 7); c[x] = Math.min(cc, g[x] - 10);
  }
  for (let x = 0; x < W; x++) for (let y = c[x] + 1; y < g[x]; y++) b.set(x, y, T_AIR);
  b.fill(0, base - 4, 1, 4, T_AIR); b.fill(W - 1, base - 4, 1, 4, T_AIR);
  // spike pits & platforms
  for (let x = 12; x < W - 12; x++) {
    if (Math.abs(x - gateX) < 10) continue;
    if (style === 'pools' && rng.chance(0.07) && g[x - 1] === g[x] && g[x] === g[x + 1] && g[x + 1] === g[x + 2] && g[x + 2] === g[x + 3] && g[x + 3] === g[x + 4]) { for (let k = 0; k < 4; k++) { b.set(x + k, g[x], T_WATER); b.set(x + k, g[x] + 1, T_WATER); } x += 6; }
    else if (style === 'columns' && rng.chance(0.06) && g[x] - c[x] > 7 && g[x] === g[x + 1]) { for (let y = c[x] + 1; y < g[x] - 4; y++) { b.set(x, y, T_SOLID); b.set(x + 1, y, T_SOLID); } x += 6; } // broken columns hang from the cave roof
    else if (rng.chance(0.05) && g[x] === g[x + 1] && g[x + 1] === g[x + 2]) { for (let k = 0; k < 2; k++) { b.set(x + k, g[x], T_SPIKE); b.set(x + k, g[x] + 1, T_SOLID); } x += 4; }
  }
  b.marker('west', 2, base - 1); b.marker('east', W - 3, base - 1); b.marker('gate', gateX + 2, base - 1);
  b.ent('structure', gateX + 1, base - 1, { kind: 'gate', h: 0 });
  b.ent('portal', gateX + 1, base - 2, { to: 'd' + i + 'f0', at: 'start', label: 'Enter ' + DUNGEONS[i].name, h: 2 });
  b.ent('shrine', gateX - 7, g[gateX - 7] - 1, {});
  b.ent('thorns', W - 3, base - 4, { h: 4, dIndex: i });
  const flat = (x, rad) => { for (let k = -rad; k <= rad; k++) { const t = x + k; if (t < 1 || t >= W - 1 || g[t] !== g[x] || b.get(t, g[t]) !== T_SOLID || b.get(t, g[t] - 1) !== T_AIR) return false; } return true; };
  const spot = (lo, hi, rad) => { for (let a = 0; a < 40; a++) { const x = rng.int(lo, hi); if (flat(x, rad) && Math.abs(x - gateX) > 4) return x; } return -1; };
  const bt = BIOMES[biomeOf(i)].temp; if (bt !== 'hot') for (let k = 0; k < 3; k++) { const tx = spot(10, W - 30, 2); if (tx < 0) continue; b.ent('structure', tx, g[tx] - 1, { kind: bt === 'mild' && rng.chance(0.5) ? 'bigtree' : 'deadtree', variant: k, behind: true }); }
  const roster = BIOME_ROSTER[biomeOf(i)]; const nE = 5 + Math.floor(i / 2);
  for (let k = 0; k < nE; k++) { const tx = spot(14, W - 26, 0); if (tx < 0) continue; const fly = rng.chance(0.3); const t = fly ? rng.pick(roster.filter(q => FLYERS.includes(q)).concat(['sporefly'])) : rng.pick(roster.filter(q => !FLYERS.includes(q))); b.ent('enemy', tx, fly ? g[tx] - 6 : g[tx] - 1, { kind: t, lvl: Math.max(0, i - 0.5) }); }
  if (rng.chance(0.6)) { const tx = spot(14, W - 28, 1); if (tx >= 0) b.ent('chest', tx, g[tx] - 1, { id: 'wchest', loot: { glimmer: 15 + i * 10 } }); }
  { const wt = ROOM_THEMES[['graveyard', 'ruins', 'camp', 'overgrown'][(i * 7 + r) % 4]]; for (let x = 10 + rng.int(0, 4), n = 0; x < W - 24 && n < 9; x += rng.int(5, 11)) { if (Math.abs(x - gateX) < 9 || !flat(x, 1)) continue; b.ent('structure', x, g[x] - 1, { kind: rng.pick(wt.floor), variant: rng.int(0, 9), behind: true }); n++; } }
  const left = i === 0 ? { to: 'v0', at: 'east' } : { to: 'w' + (i - 1), at: 'east' };
  const right = i < 19 ? { to: 'w' + (i + 1), at: 'west' } : null;
  b.exits.push(Object.assign({ side: 'left', y0: base - 4, y1: base - 1 }, left));
  if (right) b.exits.push(Object.assign({ side: 'right', y0: base - 4, y1: base - 1 }, right));
  return finishRoom(b, { id: 'w' + i, kind: 'wilds', style: 'rock', region: r, dIndex: i, name: REGIONS[r].name, sub: 'The way to ' + DUNGEONS[i].name, song: REGIONS[r].song, ambient: 0.55 });
}

// ---------- villages: checkpoints with shops ----------
const VILLAGE_TEXT = [
  { elder: ['So you woke. Good. Most of them never do.', 'The lamplighters went down into the deep, one after another. None came back the same. Some did not come back at all.', 'You are the last of the fallen who still carries a light.', 'Twenty old places hold the Gloam\'s roots. What waits at the bottom of each... was one of us, once.', 'East lies the Mossy Undercroft. If you hear a bell, do not answer it.'], keeperName: 'Maren', elderName: 'Old Teodor' },
  { elder: ['Tidewell remembers the sea that once filled these halls.', 'The drowned choir still sings below. Hear it, but do not answer.'], elderName: 'Sister Ondine', keeperName: 'Pell' },
  { elder: ['Amberhold. Our tree has burned gold for a thousand years.', 'Its light is the only thing the Gloam fears.', 'Rest beneath it. You walk far.'], elderName: 'Warden Hask', keeperName: 'Ilse' },
  { elder: ['Cinderstep. We live on the lip of the old forge.', 'The Regent once ruled here, before the ash.'], elderName: 'Smith-Mother Brann', keeperName: 'Kettle' },
  { elder: ['Last Light. Past us there is only the Gloam.', 'Whatever you were before you woke... you are the lantern now.'], elderName: 'The Lamplighter', keeperName: 'Wren' }
];
function buildVillage(r) {
  const rng = new RNG('village' + r), W = 92, H = 24, base = 19;
  const b = new Builder(W, H);
  for (let x = 0; x < W; x++) { const top = 3 + Math.round(Math.abs(Math.sin(x / 9 + r)) * 2); for (let y = top; y < base; y++) b.set(x, y, T_AIR); }
  b.fill(0, base - 4, 1, 4, T_AIR); // open on both sides b.fill(W - 1, base - 4, 1, 4, T_AIR);
  b.marker('start', 46, base - 1); b.marker('west', 2, base - 1); b.marker('east', W - 3, base - 1);
  const T = VILLAGE_TEXT[r], pal = REGIONS[r];
  b.ent('shrine', 46, base - 1, {});
  if (r === 2 || r === 0) b.ent('structure', 40, base - 1, { kind: 'bigtree', variant: 7, behind: true });
  const houses = [8, 22, 62, 76];
  HOUSES.forEach((Hs, k) => { b.ent('structure', Hs.tx, base - 1, { kind: 'house', variant: 10 + Hs.role, behind: true }); b.ent('housedoor', Hs.tx, base - 1, { to: 'h' + k, at: 'door', k, role: Hs.role }); b.marker('house' + k, Hs.tx, base - 1); }); // every house can be entered; the shops are inside
  for (const lx of [5, 19, 34, 56, 70, 86]) b.ent('structure', lx, base - 1, { kind: 'lamppost', behind: true });
  b.ent('npc', 39, base - 1, { role: 'elder', name: T.elderName, lines: T.elder, look: { pack: 'mystic', cloak: 11, trim: 5, eye: 1, lantern: 3, light: 3 } });
  b.ent('npc', 14, base - 1, { role: 'ferry', name: 'Ferrywarden', look: { pack: 'ranger', cloak: 4, trim: 6, eye: 1, lantern: 2, light: 1 } });
  b.ent('npc', 84, base - 1, { role: 'villager', name: 'Villager', sit: true, lines: ['The lanterns burn steadier since you came.', 'Mind the thorns past the gate.', 'Familiars choose their wanderer, not the other way around.'], look: { pack: rng.pick(['wanderer', 'ranger', 'pilgrim']), cloak: rng.int(0, 11), trim: rng.int(0, 7), eye: rng.int(0, 5), lantern: rng.int(0, 3), light: 0 } });
  // both edges are open from the sky down to the ground, so jumping near them never meets an invisible wall
  if (r > 0) b.exits.push({ side: 'left', y0: 0, y1: base - 1, to: 'w' + (4 * r - 1), at: 'east' });
  else b.exits.push({ side: 'left', y0: 0, y1: base - 1, map: true }); // walking off the west edge opens the map to travel
  b.exits.push({ side: 'right', y0: 0, y1: base - 1, to: 'w' + (4 * r), at: 'west' });
  return finishRoom(b, { id: 'v' + r, kind: 'village', style: 'rock', region: r, villageIndex: r, name: pal.village, sub: 'a village of ' + pal.name, song: 'village', ambient: 0.78 });
}

// ---------- the Threshold: walk-through character creation ----------
function buildCreation() {
  const W = 100, H = 20, base = 16, b = new Builder(W, H);
  b.fill(1, 2, W - 2, base - 2, T_AIR);
  for (let x = 1; x < W - 1; x++) { const n = nz(x, 1, 42); if (n > 0.55) b.set(x, 2, T_SOLID); if (n > 0.8) b.set(x, 3, T_SOLID); }
  b.marker('start', 4, base - 1);
  const altars = [['name', 'Stone of Names', 'Speak the name you will carry.'], ['mirror', 'Mirror of Self', 'Choose your clothing, colours and lantern.'], ['path', 'Altar of Paths', 'Choose the path you walk.'], ['attrs', 'Tablet of Attributes', 'Shape your strengths.'], ['gifts', 'Shrine of Gifts', 'Choose two gifts to carry into the dark.'], ['nest', 'Familiar Nest', 'A small companion waits to choose you.']];
  altars.forEach(([kind, title, desc], k) => { const x = 14 + k * 12; b.ent('altar', x, base - 1, { kind, title, desc }); b.ent('structure', x - 6, base - 1, { kind: 'lamppost', behind: true }); });
  b.ent('sign', 8, base - 1, { text: 'You stand in the Threshold, between sleep and waking. Visit each altar (press Up) and become who you will be.' });
  b.ent('waking', W - 10, base - 1, {});
  return finishRoom(b, { id: 'creation', kind: 'creation', style: 'brick', grass: false, region: 4, name: 'The Threshold', sub: 'between sleep and waking', song: 'creation', ambient: 0.85 });
}
