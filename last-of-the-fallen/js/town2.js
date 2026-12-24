// ===== Lanternrest grows along the street: new homes and the folk who live in them =====
// No skyline any more. As champions fall, the village street runs further east and real houses go up on it,
// each with someone living there: 3 homes as a village, 6 as a town, 9 as a market town, 12 nearly a city.
'use strict';
const HOME_STEP = 7, HOME_X0 = 97; // tiles between new homes, and where the new street begins
const HOMES_AT = [0, 3, 6, 9, 12];   // homes standing at each town size
const RESIDENTS = [
  { name: 'Greta the Chandler', range: 3, look: { pack: 'pilgrim', cloak: 8, trim: 5, eye: 0, lantern: 0, light: 0 }, lines: ['Every candle in Lanternrest used to be mine. Soon it will be again.', 'Beeswax is scarce. I use moth wax. Do not ask how.'] },
  { name: 'Old Fenwick', stand: true, look: { pack: 'wanderer', cloak: 7, trim: 1, eye: 4, lantern: 1, light: 3 }, lines: ['I fished the black lake for forty years. The lake fished back, once.', 'Built this house with my own hands. Well. Mostly with my nephew\'s hands.'] },
  { name: 'Posy', range: 5, kid: true, look: { pack: 'moth', cloak: 10, trim: 4, eye: 3, lantern: 0, light: 2 }, lines: ['We just moved here! I have my own room! It has a window!', 'I counted all the lanterns. There are lots. I lost count.'] },
  { name: 'Marten the Cooper', stand: true, look: { pack: 'tinker', cloak: 3, trim: 3, eye: 1, lantern: 1, light: 0 }, lines: ['A town runs on barrels. Water, oil, ale, pickles. Barrels.', 'If you hear hammering at night, that is me. Sorry.'] },
  { name: 'Sister Agathe', range: 2, look: { pack: 'mystic', cloak: 11, trim: 6, eye: 2, lantern: 3, light: 3 }, lines: ['I tend the sick on this street. Mother Ilsa is in my prayers.', 'Rest when you can, wanderer. Even lanterns are trimmed.'] },
  { name: 'Dunmore the Mason', range: 3, look: { pack: 'knight', cloak: 6, trim: 7, eye: 5, lantern: 2, light: 0 }, lines: ['Every stone on this street, I laid. Every crooked one, my apprentice laid.', 'Give me another year and I will pave the whole road to the wilds.'] },
  { name: 'Ilka the Seamstress', stand: true, look: { pack: 'royal', cloak: 4, trim: 0, eye: 1, lantern: 0, light: 2 }, lines: ['That cloak of yours has seen things. Bring it by and I will mend it.', 'I sew curtains for the new houses. Hanne says hers are better. They are not.'] },
  { name: 'Rook', range: 4, look: { pack: 'ranger', cloak: 2, trim: 2, eye: 4, lantern: 2, light: 1 }, lines: ['I went down into the dungeons too, once. I came back with fewer fingers.', 'Retired now. Garden. Quiet. Very boring. Wonderful.'] },
  { name: 'Bettany the Brewer', stand: true, look: { pack: 'pilgrim', cloak: 9, trim: 5, eye: 2, lantern: 1, light: 0 }, lines: ['First barrel of the new batch is yours, once Marten finishes the barrels.', 'Mushroom ale. It is better than it sounds. It would have to be.'] },
  { name: 'Corwin the Clockmaker', stand: true, look: { pack: 'tinker', cloak: 5, trim: 1, eye: 0, lantern: 3, light: 4 }, lines: ['A city needs a clock. I am building one. It is mostly springs so far.', 'Down here there is no sun to tell the hour. So I tell it instead.'] },
  { name: 'Nell the Herbalist', range: 3, look: { pack: 'wanderer', cloak: 2, trim: 4, eye: 3, lantern: 0, light: 1 }, lines: ['Glowcap, mossbell, ashroot. Bring me any you find down there.', 'My garden grows in lantern light. Slowly. Stubbornly. Like this town.'] },
  { name: 'Jory', range: 6, kid: true, look: { pack: 'ranger', cloak: 1, trim: 2, eye: 5, lantern: 0, light: 3 }, lines: ['Race you to the end of the street! ...You are too slow. I win.', 'When I grow up I am going to fight the monsters too. Or bake. One of those.'] }
];

// ---------- the houses themselves: timber, stone or brick; one or two storeys; each one different ----------
function homeSprite(v, region) {
  const key = 'home:' + v + ':' + region; let s = structCache.get(key); if (s) return s;
  const pal = REGIONS[region] || REGIONS[0], rng = new RNG('home' + v), lights = [];
  const W = [70, 80, 66, 78, 74, 82][v % 6], two = [false, true, false, true, true, false][(v * 5) % 6];
  const roofH = Math.round(W * 0.38), peak = 6, eave = peak + roofH, wt = eave - 3, wallH = two ? 72 : 46, gb = wt + wallH, H = gb + 8;
  const g = new PG(W, H), L = 6, Rr = W - 6, mat = ['timber', 'stone', 'brick', 'timber', 'brick', 'stone'][(v * 5 + 1) % 6];
  const wood = '#3e2818', woodLt = '#5a3c24', woodDk = '#24160c', stone = mix('#6a645c', pal.rock[2], 0.3);
  const roof = ['#4a3436', '#5a3a2e', '#34404e', '#463656', '#3a4a36', '#6a4a2a'][(v * 7 + 2) % 6], thatch = v % 5 === 2;
  const shut = ['#4a5a3a', '#7a3a2a', '#3a4a6a', '#5a3a6a', '#6a5a2a', '#2a5a5a'][(v * 3) % 6], doorC = ['#5a3820', '#6a2a2a', '#2a3a5a', '#3a5a3a', '#5a4a2a'][(v * 2 + 1) % 5];
  // the chimney stands behind the roof
  const chx = v % 2 ? Math.round(W * 0.66) : Math.round(W * 0.22);
  g.rect(chx, 3, 9, eave - 3, stone); for (let y = 5; y < eave; y += 4) g.rect(chx + (y / 4 % 2 ? 4 : 1), y, 1, 3, shade(stone, -0.3));
  g.rect(chx - 2, 1, 13, 3, shade(stone, -0.15)); g.rect(chx - 2, 1, 13, 1, shade(stone, 0.15)); g.rect(chx + 2, 0, 5, 1, '#1a1410');
  // walls
  if (mat === 'timber') {
    const pl = mix(['#8a7a62', '#9a8a70', '#7a7468'][v % 3], pal.rock[2], 0.25), plDk = shade(pl, -0.18), plLt = shade(pl, 0.1);
    g.rect(L, wt, Rr - L, gb - wt, pl);
    for (let i = 0; i < 50; i++) g.rect(rng.int(L + 1, Rr - 3), rng.int(wt + 2, gb - 2), rng.int(1, 3), 1, rng.chance(0.6) ? plDk : plLt);
    for (const px of [L, Math.round(L + (Rr - L) / 3), Math.round(L + (Rr - L) * 2 / 3), Rr - 3]) { g.rect(px, wt, 3, gb - wt, wood); g.rect(px, wt, 1, gb - wt, woodLt); }
    g.rect(L, wt, Rr - L, 3, wood); g.rect(L, wt, Rr - L, 1, woodLt);
    if (two) { g.rect(L, wt + 34, Rr - L, 3, wood); g.rect(L, wt + 34, Rr - L, 1, woodLt); }
  } else if (mat === 'stone') {
    const sc = mix(['#7a7468', '#6e6a62', '#857a68'][v % 3], pal.rock[2], 0.25);
    g.rect(L, wt, Rr - L, gb - wt, shade(sc, -0.35));
    for (let y = wt; y < gb; y += 5) for (let x = L - (y / 5 % 2 ? 4 : 0) + rng.int(0, 1); x < Rr; x += rng.int(7, 10)) { const c = shade(sc, rng.range(-0.12, 0.1)), x0 = Math.max(L, x), x1 = Math.min(Rr, x + 7); if (x1 - x0 < 2) continue; g.rect(x0, y, x1 - x0, 4, c); g.rect(x0, y, x1 - x0, 1, shade(c, 0.15)); }
    g.rect(L, wt, Rr - L, 2, shade(sc, -0.2)); if (two) g.rect(L, wt + 34, Rr - L, 2, shade(sc, 0.12));
  } else {
    const bc = ['#7a3e2e', '#8a4a32', '#6a3a34'][v % 3];
    g.rect(L, wt, Rr - L, gb - wt, '#4a3a34');
    for (let y = wt; y < gb; y += 3) for (let x = L - (y / 3 % 2 ? 3 : 0); x < Rr; x += 6) { const c = shade(bc, rng.range(-0.12, 0.1)), x0 = Math.max(L, x), x1 = Math.min(Rr, x + 5); if (x1 > x0) g.rect(x0, y, x1 - x0, 2, c); }
    if (two) { g.rect(L, wt + 34, Rr - L, 2, shade(stone, 0.1)); g.rect(L, wt + 36, Rr - L, 1, shade(stone, -0.3)); }
  }
  for (let x = L + 1; x < Rr; x++) if (rng.chance(0.4)) g.set(x, gb - rng.int(1, 4), mix(g.get(x, gb - 2) || stone, '#3a4a2a', 0.45)); // damp along the bottom
  // foundation
  for (let y = gb; y < H; y += 4) for (let x = L - 2 + (y / 4 % 2) * 4; x < Rr + 2; x += 8) { const c = shade(stone, rng.range(-0.12, 0.08)), x1 = Math.min(Rr + 2, x + 7); g.rect(x, y, x1 - x, 3, c); g.rect(x, y, x1 - x, 1, shade(c, 0.15)); }
  // windows
  const shutters = W >= 74;
  const win = (wx, wy, lit, box) => {
    g.rect(wx - 1, wy - 1, 14, 15, woodDk);
    if (lit) { g.rect(wx, wy, 12, 13, '#ffcf78'); g.rect(wx, wy, 12, 4, '#ffe4a8'); g.rect(wx + 1, wy + 1, 3, 1, '#fff4d8'); lights.push([wx + 6, wy + 6]); }
    else { g.rect(wx, wy, 12, 13, '#2a3040'); g.rect(wx, wy, 3, 13, '#5a3a4a'); g.rect(wx + 9, wy, 3, 13, '#5a3a4a'); g.rect(wx + 1, wy + 1, 2, 1, '#6a7a90'); }
    g.rect(wx + 5, wy, 2, 13, woodDk); g.rect(wx, wy + 6, 12, 1, woodDk);
    if (shutters) for (const sx of [wx - 5, wx + 13]) { g.rect(sx, wy - 1, 4, 15, shut); for (let y = wy; y < wy + 14; y += 2) g.rect(sx, y, 4, 1, shade(shut, -0.25)); g.rect(sx, wy - 1, 1, 15, shade(shut, 0.15)); }
    g.rect(wx - 2, wy + 14, 16, 2, woodLt); g.rect(wx - 2, wy + 15, 16, 1, woodDk);
    if (box) { g.rect(wx - 1, wy + 11, 14, 3, '#5a3a20'); for (let k = 0; k < 6; k++) g.set(wx + k * 2 + rng.int(0, 1), wy + 10, ['#e85a6a', '#f0c050', '#b070e0', '#ffffff'][rng.int(0, 3)]); for (let k = 0; k < 7; k++) g.set(wx + k * 2, wy + 10 + rng.int(0, 1), '#4a7a3a'); }
  };
  const doorX = W >= 78 ? Math.round(W / 2) + (v % 2 ? 4 : -4) : Math.round(W / 2), dTop = gb - 26;
  for (const wx of [L + 7, Rr - 19]) if (Math.abs(wx + 6 - doorX) > 15) win(wx, gb - 38, rng.chance(0.75), rng.chance(0.5));
  if (two) for (const wx of W >= 78 ? [L + 7, Math.round(W / 2) - 6, Rr - 19] : [L + 7, Rr - 19]) win(wx, wt + 9, rng.chance(0.6), rng.chance(0.3));
  // the door: painted planks in a frame, an arch on some
  const arch = v % 3 !== 1;
  for (let y = dTop - (arch ? 4 : 0); y < gb; y++) for (let x = doorX - 8; x <= doorX + 7; x++) {
    const ax = x - doorX + 0.5, inner = Math.abs(ax) <= 6 && (y >= dTop || (arch && ax * ax / 36 + ((y - dTop) * (y - dTop)) / 16 <= 1));
    const outer = Math.abs(ax) <= 8 && (y >= dTop - 2 || (arch && ax * ax / 64 + ((y - dTop) * (y - dTop)) / 36 <= 1));
    if (inner) { const pl = Math.floor((x - doorX + 6) / 3), ed = (x - doorX + 6) % 3 === 2; g.set(x, y, ed ? shade(doorC, -0.45) : shade(doorC, (pl % 2 ? -0.06 : 0.05) + (x < doorX - 3 ? 0.08 : 0))); }
    else if (outer) g.set(x, y, mat === 'timber' ? (x === doorX - 8 ? woodLt : wood) : shade(stone, y % 4 === 0 ? -0.25 : 0.05));
  }
  g.rect(doorX + 3, gb - 13, 2, 2, '#c8a860'); g.set(doorX + 3, gb - 13, '#f0d890');
  g.rect(doorX - 9, gb, 18, 2, shade(stone, 0.18)); g.rect(doorX - 9, gb + 2, 18, 1, shade(stone, -0.3));
  if (v % 3 === 0) { const lx = doorX + 10; g.rect(lx, dTop + 2, 4, 1, '#2a2a2e'); g.rect(lx + 3, dTop + 2, 1, 3, '#2a2a2e'); g.rect(lx + 1, dTop + 5, 5, 6, '#2a2a2e'); g.rect(lx + 2, dTop + 6, 3, 4, '#ffd070'); g.set(lx + 3, dTop + 7, '#fff4d8'); lights.push([lx + 3, dTop + 8]); }
  // something lived-in by the wall: a barrel, a potted shrub or a stack of firewood
  const ex = doorX > W / 2 ? L + 3 : Rr - 13;
  if (v % 4 === 2) { g.rect(ex + 1, gb - 11, 8, 11, '#5a3a20'); g.rect(ex, gb - 9, 10, 2, '#2a2a2e'); g.rect(ex, gb - 4, 10, 2, '#2a2a2e'); g.rect(ex + 2, gb - 11, 2, 11, '#7a5030'); }
  else if (v % 4 === 0) { g.rect(ex + 2, gb - 6, 7, 6, '#8a4a2a'); g.rect(ex + 1, gb - 7, 9, 2, '#a05a32'); g.ell(ex + 5, gb - 11, 5, 5, '#3a6a34', (x, y, dx, dy) => dx + dy < -0.6 ? '#5a8a44' : dy > 0.4 ? '#2a4a24' : '#3a6a34'); }
  else if (v % 4 === 1) for (let k = 0; k < 3; k++) for (let j = 0; j < 4 - k; j++) { const lx = ex + j * 3 + k * 1.5, ly = gb - 3 - k * 3; g.ell(Math.round(lx + 1), ly + 1, 1, 1, '#6a4a2a'); g.set(Math.round(lx + 1), ly + 1, '#c8a070'); }
  // the roof: shingles, or a shaggy thatch
  if (thatch) {
    const st = '#9a7a40';
    g.poly([[-1, eave + 2], [W / 2, peak], [W + 1, eave + 2]], st, (x, y) => (x * 3 + (y >> 1)) % 5 === 0 ? shade(st, -0.3) : x < W / 2 ? shade(st, 0.12) : st);
    for (let x = 0; x < W; x++) { const l = rng.int(1, 3); g.rect(x, eave, 1, l + 1, x % 3 ? shade(st, -0.2) : shade(st, 0.1)); }
    g.line(-1, eave + 2, W / 2, peak, shade(st, 0.3));
  } else {
    g.poly([[0, eave], [W / 2, peak], [W, eave]], roof, (x, y) => { const row = Math.floor((y - peak) / 3), off = row % 2 ? 2 : 0; if ((y - peak) % 3 === 2) return shade(roof, -0.32); if ((x + off) % 5 === 0) return shade(roof, -0.2); return nz(x >> 1, y >> 1, v + 7) < 0.12 ? mix(roof, '#4a6a34', 0.55) : x < W / 2 ? shade(roof, 0.08) : roof; });
    g.line(0, eave, W / 2, peak, shade(roof, 0.25)); g.line(W / 2, peak, W, eave, shade(roof, -0.4));
    g.rect(0, eave - 1, W, 3, woodDk); g.rect(0, eave - 1, W, 1, woodLt);
  }
  if (two && v % 2) { const dx = Math.round(W / 2) - 6, dy = eave - 13; g.poly([[dx - 3, dy + 4], [dx + 6, dy - 4], [dx + 15, dy + 4]], shade(roof, -0.1)); g.rect(dx, dy + 4, 12, 9, woodDk); g.rect(dx + 2, dy + 5, 8, 7, '#ffcf78'); g.rect(dx + 5, dy + 5, 1, 7, woodDk); lights.push([dx + 6, dy + 8]); } // an attic dormer
  // ivy up one corner on some
  if (v % 3 === 2) { let ix = v % 2 ? Rr - 2 : L + 2; for (let y = gb - 1; y > wt + 4; y--) { if (rng.chance(0.8)) g.set(ix + rng.int(-1, 1), y, rng.chance(0.5) ? '#3a6a34' : '#4e8a40'); if (rng.chance(0.25)) g.set(ix + rng.int(-2, 2), y, '#2a4a24'); } }
  g.outline(OUTLINE);
  s = { c: g.toCanvas(), lights }; structCache.set(key, s); return s;
}
{ const _ss = structureSprite; structureSprite = function (kind, region, variant = 0) { return kind === 'home' ? homeSprite(variant, region) : _ss(kind, region, variant); }; }

// ---------- the village street grows east, and the homes and their folk go up along it ----------
{ const o = getRoom; getRoom = function (id) {
  const r = o.apply(this, arguments);
  if (id !== 'v0' || !r || r._street !== undefined) return r;
  r.ents = r.ents.filter(e => e.kind !== 'skyline'); // no more distant towers behind the village
  const t = r._tier || 0, n = HOMES_AT[t]; r._street = n; if (!n) return r;
  const base = 19, W0 = r.w, H = r.h, W2 = HOME_X0 + n * HOME_STEP + 4, tiles = new Uint8Array(W2 * H).fill(T_SOLID);
  for (let y = 0; y < H; y++) for (let x = 0; x < W2; x++) {
    if (x < W0) tiles[y * W2 + x] = r.tiles[y * W0 + x];
    else { const top = 3 + Math.round(Math.abs(Math.sin(x / 9)) * 2); if (y >= top && y < base) tiles[y * W2 + x] = T_AIR; }
  }
  r.tiles = tiles; r.w = W2; r.markers.east = { x: (W2 - 3) * TS + 8, y: base * TS };
  const at = (type, tx, props) => Object.assign({ type, tx, ty: base - 1, x: tx * TS, y: (base - 1) * TS }, props);
  const back = [];
  back.push(at('sign', HOME_X0 - 4, { text: 'Lantern Row. New homes for the folk who came back to Lanternrest.' }));
  for (let i = 0; i < n; i++) {
    const hx = HOME_X0 + i * HOME_STEP, R = RESIDENTS[i];
    back.push(at('structure', hx, { kind: 'home', variant: i, behind: true }));
    if (i % 2 === 0) back.push(at('structure', hx + 4, { kind: 'lamppost', behind: true }));
    r.ents.push(at('townsfolk', hx + (R.stand ? 2 : 0), Object.assign({ role: 'townsfolk' }, R)));
  }
  r.ents.unshift(...back);
  const guard = r.ents.find(e => e.type === 'townsfolk' && e.name === 'Guard Halvard'); if (guard) { guard.tx = W2 - 5; guard.x = guard.tx * TS; } // still watching the road out
  return r;
}; }
// say how many people live in Lanternrest when asked how the town is doing
{ const o = townTalk; townTalk = function (npc) { const n = HOMES_AT[townTier()]; if (!n) return o(npc); UI.converse(npc.name, { say: R.pick(npc.lines), opts: [{ t: 'How is the town doing?', go: { say: ['Lanternrest is a ' + TOWN[townTier()].name.toLowerCase() + ' now. ' + n + ' new homes on Lantern Row, and more folk coming every week.', townTier() < 4 ? 'Free more champions in the dungeons and the street will keep growing.' : 'Almost a city. Imagine that.'] } }, BYE] }); }; }
