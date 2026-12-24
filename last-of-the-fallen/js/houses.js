// ===== Lanternrest houses: detailed outsides, doors you can walk through, and shop interiors =====
'use strict';
// roles: 0 the elder's home, 1 the tool shop, 2 the armory, 3 the familiar keeper
const HOUSES = [
  { tx: 8, role: 0, name: 'Elder Teodor\'s House', sub: 'warm, and smelling of old books' },
  { tx: 22, role: 1, name: 'Pip\'s Sundries', sub: 'tonics, flasks and odd tools', npc: { role: 'tools', name: 'Merchant Pip', look: { pack: 'pilgrim', cloak: 4, trim: 2, eye: 0, lantern: 1, light: 0 } } },
  { tx: 62, role: 2, name: 'Bram\'s Armory', sub: 'iron, leather and a hot forge', npc: { role: 'armor', name: 'Smith Bram', look: { pack: 'tinker', cloak: 6, trim: 3, eye: 5, lantern: 1, light: 0 } } },
  { tx: 76, role: 3, name: 'The Familiar Keeper', sub: 'cages, perches, and watching eyes', npc: { role: 'keeper', name: 'Familiar Keeper', look: { pack: 'moth', cloak: 9, trim: 4, eye: 2, lantern: 0, light: 2 } } }
];
const HOUSE_SHUTTER = ['#4a5a3a', '#7a3a2a', '#3a4a6a', '#5a3a6a'];
const houseOpen = role => role === 0 || role === 3 || !!G.save.cleared[0]; // the merchant and smith arrive after the first dungeon

// ---------- the outside of a house ----------
function houseSprite(role, region) {
  const key = 'house2:' + role + ':' + region; let s = structCache.get(key); if (s) return s;
  const pal = REGIONS[region], W = 84, H = 92, wt = 38, gb = H - 8, rng = new RNG('house' + role);
  const g = new PG(W, H);
  const plaster = mix('#8a7a62', pal.rock[2], 0.25), plDk = shade(plaster, -0.18), plLt = shade(plaster, 0.1);
  const wood = '#3e2818', woodLt = '#5a3c24', woodDk = '#24160c', stone = mix('#6a645c', pal.rock[2], 0.3);
  const roof = ['#4a3436', '#5a3a2e', '#34404e', '#463656'][role], shut = HOUSE_SHUTTER[role];
  // chimney (behind the roof)
  g.rect(58, 4, 10, 30, stone); for (let y = 6; y < 30; y += 4) for (let x = 58 + (y / 4 % 2) * 3; x < 68; x += 6) g.rect(x, y, 1, 3, shade(stone, -0.3));
  g.rect(56, 2, 14, 4, shade(stone, -0.15)); g.rect(56, 2, 14, 1, shade(stone, 0.15)); g.rect(60, 0, 6, 2, '#1a1410');
  // plaster walls with stains and cracks
  g.rect(8, wt, 68, gb - wt, plaster);
  for (let i = 0; i < 60; i++) { const x = rng.int(9, 74), y = rng.int(wt + 2, gb - 2); g.rect(x, y, rng.int(1, 3), 1, rng.chance(0.6) ? plDk : plLt); }
  for (let i = 0; i < 3; i++) { let x = rng.int(12, 70), y = rng.int(wt + 4, gb - 10); for (let k = 0; k < 7; k++) { g.set(x, y, shade(plaster, -0.4)); x += rng.int(-1, 1); y++; } }
  for (let x = 9; x < 75; x++) if (rng.chance(0.5)) g.rect(x, gb - rng.int(2, 6), 1, 1, mix(plaster, '#3a4a2a', 0.4)); // damp along the bottom
  // timber frame: posts, beams and braces
  for (const px of [8, 29, 53, 73]) { g.rect(px, wt, 3, gb - wt, wood); g.rect(px, wt, 1, gb - wt, woodLt); }
  g.rect(8, wt, 68, 3, wood); g.rect(8, wt, 68, 1, woodLt);
  g.rect(8, 63, 21, 2, wood); g.rect(56, 63, 20, 2, wood);
  g.line(11, gb - 1, 28, 66, wood); g.line(12, gb - 1, 28, 67, woodDk); g.line(73, gb - 1, 56, 66, wood); g.line(72, gb - 1, 56, 67, woodDk);
  // stone foundation
  for (let y = gb; y < H; y += 4) for (let x = 6 + (y / 4 % 2) * 4; x < 78; x += 8) { const c = shade(stone, rng.range(-0.12, 0.08)); g.rect(x, y, 7, 3, c); g.rect(x, y, 7, 1, shade(c, 0.15)); }
  // windows with shutters and flower boxes
  for (const wx of [15, 57]) {
    g.rect(wx - 1, 45, 14, 15, woodDk); g.rect(wx, 46, 12, 13, '#ffcf78'); g.rect(wx, 46, 12, 4, '#ffe4a8'); g.rect(wx + 1, 47, 3, 1, '#fff4d8');
    g.rect(wx + 5, 46, 2, 13, woodDk); g.rect(wx, 52, 12, 1, woodDk);
    for (const sx of [wx - 5, wx + 13]) { g.rect(sx, 45, 4, 15, shut); for (let y = 46; y < 60; y += 2) g.rect(sx, y, 4, 1, shade(shut, -0.25)); g.rect(sx, 45, 1, 15, shade(shut, 0.15)); }
    g.rect(wx - 2, 60, 16, 3, woodLt); g.rect(wx - 2, 62, 16, 1, woodDk);
    for (let k = 0; k < 6; k++) g.set(wx - 1 + k * 3 + rng.int(0, 1), 59, ['#e85a6a', '#f0c050', '#b070e0', '#ffffff'][rng.int(0, 3)]);
    for (let k = 0; k < 7; k++) g.set(wx - 1 + k * 2, 58 + rng.int(0, 1), '#4a7a3a');
  }
  // the door: planks, iron bands, a stone step and arch
  for (let a = 0; a <= 1.001; a += 1 / 6) { const ang = Math.PI * (1 - a), sx = Math.round(42 + Math.cos(ang) * 9), sy = Math.round(62 - Math.sin(ang) * 8); const c = shade(stone, rng.range(-0.1, 0.12)); g.rect(sx - 2, sy - 2, 4, 4, c); g.rect(sx - 2, sy - 2, 4, 1, shade(c, 0.2)); } // arch of fitted stones
  for (let y = 62; y < gb; y += 5) for (const sx of [32, 49]) { const c = shade(stone, rng.range(-0.12, 0.08)); g.rect(sx, y, 3, 4, c); g.rect(sx, y, 3, 1, shade(c, 0.15)); g.rect(sx, y + 4, 3, 1, shade(c, -0.3)); }
  for (let y = 56; y < gb; y++) for (let x = 35; x < 49; x++) { const ax = x - 41.5, ay = y - 62; if (y < 62 && ax * ax / 49 + ay * ay / 36 > 1) continue; const pl = Math.floor((x - 35) / 3.5), ed = (x - 35) % 3.5 >= 2.6; let c = shade('#5a3820', (pl % 3 - 1) * 0.07); if (ed) c = '#2a180c'; else if (nz(x * 3, y >> 1, pl + 9) > 0.76) c = shade(c, -0.2); else if ((x - 35) % 3.5 < 1) c = shade(c, 0.1); g.set(x, y, c); } // oak planks with grain
  for (const hy of [65, 78]) { g.rect(35, hy, 12, 2, '#2a2a2e'); g.rect(35, hy, 12, 1, '#5a5a62'); g.rect(46, hy - 1, 2, 4, '#2a2a2e'); for (let k = 36; k < 46; k += 3) g.set(k, hy + 1, '#8a8a90'); } // strap hinges with nails
  g.rect(44, 71, 2, 2, '#2a2a2e'); g.rect(43, 73, 4, 1, '#c8a860'); g.rect(43, 73, 1, 3, '#c8a860'); g.rect(46, 73, 1, 3, '#c8a860'); g.rect(43, 76, 4, 1, '#c8a860'); // ring pull
  g.rect(31, gb, 22, 2, shade(stone, 0.15)); g.rect(33, gb, 18, 1, shade(stone, 0.3)); g.rect(31, gb + 2, 22, 1, shade(stone, -0.3)); // worn step
  g.rect(32, gb, 20, 2, shade(stone, 0.15)); g.rect(32, gb + 2, 20, 1, shade(stone, -0.3));
  // lantern by the door
  g.rect(52, 62, 4, 1, '#2a2a2e'); g.rect(55, 62, 1, 3, '#2a2a2e'); g.rect(53, 65, 5, 6, '#2a2a2e'); g.rect(54, 66, 3, 4, '#ffd070'); g.set(55, 67, '#fff4d8');
  // the shop sign over the door
  if (role > 0) {
    g.rect(30, 47, 24, 10, woodDk); g.rect(31, 48, 22, 8, '#7a5634'); g.rect(31, 48, 22, 1, '#9a7448'); g.rect(33, 45, 1, 2, '#2a2a2e'); g.rect(50, 45, 1, 2, '#2a2a2e');
    if (role === 1) { g.rect(41, 49, 2, 2, '#c8a878'); g.rect(39, 51, 6, 4, '#c83040'); g.rect(40, 51, 1, 2, '#ff8090'); } // a red tonic bottle
    if (role === 2) { g.rect(38, 49, 8, 5, '#a8b0b8'); g.rect(39, 54, 6, 1, '#a8b0b8'); g.rect(40, 55, 4, 1, '#a8b0b8'); g.rect(41, 49, 2, 6, '#6a3a2a'); g.rect(38, 51, 8, 1, '#6a3a2a'); } // a shield
    if (role === 3) { g.ell(37, 52, 3, 2, '#b8a0e0'); g.ell(47, 52, 3, 2, '#b8a0e0'); g.rect(41, 50, 2, 5, '#3a2a4a'); g.set(41, 49, '#ffe080'); g.set(42, 49, '#ffe080'); } // a moth
  } else { g.ell(42, 51, 4, 4, '#3a5a2a'); g.ell(42, 51, 2, 2, plaster); g.set(42, 56, '#c83040'); g.set(41, 55, '#c83040'); } // a wreath
  // roof: shingles, moss and an eave board
  g.poly([[0, 41], [42, 8], [84, 41]], roof, (x, y) => { const row = Math.floor((y - 8) / 3), off = row % 2 ? 2 : 0; if ((y - 8) % 3 === 2) return shade(roof, -0.32); if ((x + off) % 5 === 0) return shade(roof, -0.2); return nz(x >> 1, y >> 1, role) < 0.12 ? mix(roof, '#4a6a34', 0.55) : x < 42 ? shade(roof, 0.08) : roof; });
  g.line(0, 41, 42, 8, shade(roof, 0.25)); g.line(42, 8, 84, 41, shade(roof, -0.4));
  g.rect(0, 40, 84, 3, woodDk); g.rect(0, 40, 84, 1, woodLt);
  for (let x = 4; x < 82; x += 7) g.rect(x, 43, 1, rng.int(1, 3), '#9ad0e8'); // drips of old rain
  // ivy up one corner
  let ix = role % 2 ? 74 : 10; for (let y = gb - 1; y > wt + 4; y--) { if (rng.chance(0.8)) g.set(ix + rng.int(-1, 1), y, rng.chance(0.5) ? '#3a6a34' : '#4e8a40'); if (rng.chance(0.25)) g.set(ix + rng.int(-2, 2), y, '#2a4a24'); }
  g.outline(OUTLINE);
  s = { c: g.toCanvas(), lights: [[21, 52], [63, 52], [55, 68]] }; structCache.set(key, s); return s;
}
{ const _ss = structureSprite; structureSprite = function (kind, region, variant = 0) { return kind === 'house' ? houseSprite(variant >= 10 ? variant - 10 : variant % 4, region) : _ss(kind, region, variant); }; }

// ---------- doors ----------
ENT.housedoor = class extends Ent { // walk up to a door and press up to go in (or out)
  init() { this.interactable = true; this.w = 16; this.h = 16; this.prompt = this.leave ? 'Leave' : houseOpen(this.role) ? 'Enter' : 'Closed'; }
  update() { super.update(); if (!this.leave) this.prompt = houseOpen(this.role) ? 'Enter ' + HOUSES[this.k].name : 'Closed'; }
  interact() {
    if (!this.leave && !houseOpen(this.role)) { UI.talk(null, ['The door is locked. A note is pinned to it:', '"Closed until the road is safe. Clear the first dungeon and we will open."']); return; }
    Audio2.fx('door', 0.6); G.go(this.to, this.at);
  }
};

// ---------- inside ----------
function buildHouse(k) {
  const Hs = HOUSES[k], W = 22, H = 16, fl = 13, b = new Builder(W, H);
  b.fill(1, 2, W - 2, fl - 2, T_AIR);
  b.marker('start', 3, fl - 1); b.marker('door', 3, fl - 1);
  b.ent('housedoor', 2, fl - 1, { leave: true, to: 'v0', at: 'house' + k, k });
  b.ent('hearth', Hs.role === 2 ? 17 : 16, fl - 1, { kind: Hs.role === 2 ? 'forge' : Hs.role === 0 ? 'fire' : 'none' });
  const st = (kind, x, v) => b.ent('structure', x, fl - 1, { kind, variant: v || 0, behind: true });
  if (Hs.role === 0) { st('p_shelf', 7, 1); st('p_books', 9, 2); b.ent('chest', 12, fl - 1, { id: 'homechest', loot: { item: 'draught', n: 2, glimmer: 40 } }); }
  if (Hs.role === 1) { st('p_barrel', 6, 1); st('p_sack', 8, 2); st('p_crate', 19, 3); }
  if (Hs.role === 2) { st('p_anvil', 8, 1); st('p_barrel', 10, 2); }
  if (Hs.role === 3) { st('p_urn', 7, 1); } // the cages are live entities now (art2.js)
  if (Hs.npc) { b.ent('npc', 14, fl - 1, Object.assign({ raise: 6, face: -1 }, Hs.npc, Hs.role === 3 ? { name: 'Familiar Keeper ' + VILLAGE_TEXT[0].keeperName } : {})); b.ent('counter', 12, fl - 1, { role: Hs.role }); }
  else b.ent('npc', 7, fl - 1, { role: 'villager', name: 'Mother Ilsa', sit: true, lines: ['Teodor is out by the shrine again. He never sleeps.', 'Take what is in the chest, child. He would want you to.', 'Every fallen lamplighter once sat by this fire.'], look: { pack: 'mystic', cloak: 2, trim: 5, eye: 1, lantern: 3, light: 3 } });
  return finishRoom(b, { id: 'h' + k, kind: 'house', style: 'house', region: 0, villageIndex: 0, role: Hs.role, name: Hs.name, sub: Hs.sub, song: 'village', ambient: 0.9 });
}
{ const _gr = getRoom; getRoom = function (id) { const m = /^h(\d)$/.exec(id); if (!m) return _gr(id); let r = roomCache.get(id); if (!r) { r = buildHouse(+m[1] % 4); roomCache.set(id, r); } return r; }; }

// a proper wooden bed, drawn pixel by pixel: rounded headboard, posts and legs, mattress, a stitched quilt that drapes over the side, a pillow
function drawBed(x, x0, fy) {
  const R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(x0 + a, fy + b, w, h); };
  const W = 36, OL = '#120a06', WD = '#5a3820', WL = '#80563a', WH = '#a07450', WS = '#3a2214';
  R('rgba(0,0,0,0.35)', 2, -2, W - 4, 2); // shadow on the floor
  // headboard (right): one arched panel between two posts
  R(OL, W - 11, -24, 11, 15); R(OL, W - 10, -25, 9, 1);
  R(WD, W - 10, -24, 9, 15); R(WL, W - 10, -24, 9, 1); R(WH, W - 9, -25, 7, 1);
  R(WS, W - 8, -21, 5, 1); R(WS, W - 8, -16, 5, 1); R(WL, W - 8, -20, 1, 4); R(WS, W - 4, -20, 1, 4); // carved inset panel
  R(OL, W - 3, -27, 3, 27); R(WD, W - 3, -26, 2, 26); R(WH, W - 3, -27, 2, 1); // tall back post with a rounded cap
  // footboard (left): low post and a short panel
  R(OL, 0, -17, 4, 17); R(WD, 1, -16, 2, 16); R(WL, 1, -16, 1, 16); R(WH, 1, -17, 2, 1);
  R(OL, 3, -14, 3, 6); R(WD, 3, -13, 2, 4); R(WL, 3, -13, 2, 1);
  // side rail and legs
  R(OL, 3, -9, W - 13, 5); R(WD, 3, -8, W - 13, 3); R(WL, 3, -8, W - 13, 1); R(WS, 3, -6, W - 13, 1);
  for (let k = 6; k < W - 12; k += 6) R(WS, k, -7, 3, 1); // grain
  R(OL, 3, -4, 3, 4); R(WD, 4, -4, 1, 3); R(OL, W - 13, -4, 3, 4); R(WD, W - 12, -4, 1, 3);
  R('#1a100a', 6, -4, W - 19, 4); // dark under the bed
  // mattress
  R(OL, 4, -14, W - 14, 6); R('#d8ccb0', 4, -13, W - 14, 4); R('#efe6d0', 4, -13, W - 14, 1); R('#a89c80', 4, -10, W - 14, 1);
  // pillow against the headboard
  R(OL, W - 18, -17, 8, 5); R('#f0ead8', W - 17, -16, 6, 3); R('#c8c0a8', W - 17, -14, 6, 1); R('#dcd4c0', W - 15, -16, 2, 1);
  // quilt: deep red with diamond stitching, a turned-down sheet, draping over the rail
  const qx = 4, qw = W - 23, Q = '#7a2e2e', QL = '#9a4a40', QD = '#4e1c1c';
  R(OL, qx - 1, -16, qw + 2, 12);
  for (let yy = 0; yy < 11; yy++) for (let xx = 0; xx < qw; xx++) {
    let c = Q; if ((xx + yy) % 5 === 0 || (xx - yy + 50) % 5 === 0) c = '#b06a50'; // stitched diamonds
    if (yy === 0) c = QL; if (yy >= 9) c = QD; if (yy === 7 && xx % 2 === 0) c = QD; // top light, fold where it bends over the rail
    x.fillStyle = c; x.fillRect(x0 + qx + xx, fy - 15 + yy, 1, 1);
  }
  R('#efe6d0', qx + qw - 3, -15, 3, 7); R('#c8bea6', qx + qw - 1, -15, 1, 7); R('#ffffff', qx + qw - 3, -15, 1, 1); // sheet folded back
}
// the back wall: planks, beams, a window on the night, and each shop's own goods
function renderHouseWall(room) {
  const W = room.w * TS, H = room.h * TS, fy = 13 * TS, role = room.role, { c, x } = makeCanvas(W, H), rng = new RNG('hw' + role);
  drawHouseWallBase(x, W, H, fy, role); // plaster, timbers, wainscot (art2.js)
  // window on the night sky
  const wx = 80, wy = 78; x.fillStyle = '#24160c'; x.fillRect(wx - 3, wy - 3, 38, 44); x.fillStyle = '#141c34'; x.fillRect(wx, wy, 32, 38); x.fillStyle = '#1e2a4a'; x.fillRect(wx, wy + 22, 32, 16);
  x.fillStyle = '#e8e4d0'; x.beginPath(); x.arc(wx + 22, wy + 10, 4, 0, 7); x.fill(); x.fillStyle = '#141c34'; x.beginPath(); x.arc(wx + 24, wy + 9, 3.5, 0, 7); x.fill();
  for (let k = 0; k < 7; k++) { x.fillStyle = '#c8d0ff'; x.fillRect(wx + rng.int(1, 30), wy + rng.int(1, 20), 1, 1); }
  x.fillStyle = '#0e1426'; for (let k = 0; k < 32; k += 4) x.fillRect(wx + k, wy + 30 - (k * 7 % 9), 4, 10); // treetops
  x.fillStyle = '#24160c'; x.fillRect(wx + 15, wy, 2, 38); x.fillRect(wx, wy + 18, 32, 2);
  x.fillStyle = ['#6a3a4a', '#6a2a2a', '#3a4a6a', '#4a3a6a'][role]; x.fillRect(wx - 8, wy - 6, 8, 46); x.fillRect(wx + 32, wy - 6, 8, 46); x.fillStyle = 'rgba(0,0,0,0.3)'; for (let k = 0; k < 46; k += 3) { x.fillRect(wx - 6, wy - 6 + k, 1, 2); x.fillRect(wx + 36, wy - 6 + k, 1, 2); }
  x.fillStyle = '#6a4a30'; x.fillRect(wx - 6, wy + 38, 44, 3);
  // the doorway out
  drawFancyDoor(x, 26, fy - 44, 28, 44, { glow: true });
  // hanging lanterns
  for (const lx of [176, 288]) { x.fillStyle = '#2a2a2e'; x.fillRect(lx, 38, 1, 22); x.fillRect(lx - 3, 60, 7, 2); x.fillRect(lx - 3, 62, 1, 7); x.fillRect(lx + 3, 62, 1, 7); x.fillRect(lx - 3, 69, 7, 2); x.fillStyle = '#ffd070'; x.fillRect(lx - 2, 62, 5, 7); x.fillStyle = '#fff4d8'; x.fillRect(lx, 64, 1, 3); room.lights.push({ x: lx, y: 65, r: 70, color: '#ffc878', a: 0.9, flicker: 0.08 }); }
  const shelf = (sx, sy, w, fill) => { x.fillStyle = '#24160c'; x.fillRect(sx, sy, w, 3); x.fillStyle = '#6a4a30'; x.fillRect(sx, sy, w, 1); x.fillRect(sx + 2, sy + 3, 2, 4); x.fillRect(sx + w - 4, sy + 3, 2, 4); for (let k = 4; k < w - 6; k += rng.int(6, 9)) fill(sx + k, sy); };
  if (role === 0) { // fireplace, bookshelf, a painting, a bed
    x.fillStyle = '#5a5048'; x.fillRect(236, fy - 70, 56, 70); for (let yy = fy - 70; yy < fy; yy += 6) for (let xx = 236 + (yy / 6 % 2) * 5; xx < 292; xx += 10) { x.fillStyle = '#4a4038'; x.fillRect(xx, yy, 1, 6); x.fillRect(xx - 5, yy, 10, 1); }
    x.fillStyle = '#6a5a48'; x.fillRect(230, fy - 74, 68, 5); x.fillStyle = '#140c08'; x.fillRect(248, fy - 34, 32, 34);
    shelf(186, 90, 34, () => { }); drawBookRow((c, a, b2, w, h) => { x.fillStyle = c; x.fillRect(a, b2, w, h); }, 188, 90, 30, 12, new RNG("shelfA"));
    shelf(186, 116, 34, () => { }); drawBookRow((c, a, b2, w, h) => { x.fillStyle = c; x.fillRect(a, b2, w, h); }, 188, 116, 30, 11, new RNG("shelfB"));
    x.fillStyle = '#24160c'; x.fillRect(140, 74, 28, 22); x.fillStyle = '#3a4a5a'; x.fillRect(142, 76, 24, 18); x.fillStyle = '#e8d8a0'; x.fillRect(150, 80, 6, 6); x.fillStyle = '#2a3a2a'; x.fillRect(142, 88, 24, 6);
    drawBed(x, 299, fy);
  }
  if (role === 1) { // shelves of tonics, hanging herbs
    for (const sy of [84, 112, 140]) shelf(196, sy, 120, (sx, s2) => { const col = ['#c83040', '#3a90d8', '#5ac060', '#e0b030', '#a050d0', '#e8e0c8'][rng.int(0, 5)], hh = rng.int(5, 9); x.fillStyle = '#d8c8a8'; x.fillRect(sx + 1, s2 - hh - 2, 2, 2); x.fillStyle = col; x.fillRect(sx, s2 - hh, 4, hh); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(sx, s2 - hh, 1, hh - 1); });
    for (let hx = 140; hx < 330; hx += 14) { x.fillStyle = '#2a2a2e'; x.fillRect(hx, 38, 1, 8); for (let k = 0; k < 8; k++) { x.fillStyle = ['#4a6a34', '#6a7a3a', '#5a4a2a'][k % 3]; x.fillRect(hx - 2 + rng.int(0, 4), 46 + k * 2, 1, 3); } }
  }
  if (role === 2) { // weapons and shields on the wall, a stone forge
    for (let k = 0; k < 6; k++) { const sx = 150 + k * 12; x.fillStyle = '#c0c8d0'; x.fillRect(sx, 70, 2, 34); x.fillStyle = '#ffffff'; x.fillRect(sx, 70, 1, 30); x.fillStyle = '#6a4a30'; x.fillRect(sx - 3, 104, 8, 2); x.fillRect(sx, 106, 2, 8); }
    x.fillStyle = '#24160c'; x.fillRect(144, 118, 76, 4);
    for (const [sx, sy, cc] of [[236, 70, '#7a2a2a'], [266, 84, '#2a4a7a'], [236, 104, '#4a5a3a']]) { x.fillStyle = '#8a9098'; x.beginPath(); x.arc(sx + 10, sy + 10, 11, 0, 7); x.fill(); x.fillStyle = cc; x.beginPath(); x.arc(sx + 10, sy + 10, 9, 0, 7); x.fill(); x.fillStyle = '#c8ccd0'; x.fillRect(sx + 9, sy + 1, 2, 18); x.fillRect(sx + 1, sy + 9, 18, 2); }
    x.fillStyle = '#4a4440'; x.fillRect(262, fy - 50, 44, 50); x.fillStyle = '#3a3430'; for (let yy = fy - 50; yy < fy; yy += 7) x.fillRect(262, yy, 44, 1); x.fillStyle = '#140c08'; x.fillRect(272, fy - 26, 24, 26);
    x.fillStyle = '#3a3430'; x.fillRect(274, 40, 20, fy - 90);
  }
  if (role === 3) { // hanging cages with eyes, perches, feathers
    x.fillStyle = '#5a3c24'; x.fillRect(140, 140, 50, 3); x.fillRect(164, 143, 2, fy - 143);
    for (let k = 0; k < 9; k++) { x.fillStyle = ['#b8a0e0', '#e8e0d0', '#8a7ab0'][k % 3]; const fx = 220 + rng.int(0, 90), fy2 = 120 + rng.int(0, 40); x.fillRect(fx, fy2, 1, 5); x.fillRect(fx + 1, fy2 + 1, 1, 3); }
  }
  return c;
}
// floorboards: planks of different lengths and tones, wood grain, knots, nail heads and dark gaps
function drawPlanks(x, W, H, fy, seed, tones0) {
  const rng = new RNG('planks' + seed), tones = tones0 || ['#6a4a2c', '#5e4026', '#74502f', '#563a22', '#684628'];
  for (let yy = fy, row = 0; yy < H; yy += 5, row++) {
    let px = -rng.int(0, 30);
    while (px < W) {
      const len = rng.int(22, 54), base = tones[rng.int(0, tones.length - 1)], top = row === 0, ph = rng.range(0, 6), gs = rng.int(0, 999);
      for (let k = 0; k < len; k++) {
        const X = px + k; if (X < 0 || X >= W) continue;
        for (let j = 0; j < 4; j++) {
          let c = base;
          const g = Math.sin(X * 0.18 + ph + j * 1.7) + nz(X >> 1, yy + j, gs) * 0.9; // wavy grain
          if (g > 1.25) c = shade(base, -0.18); else if (g < -0.9) c = shade(base, 0.08);
          if (j === 0) c = shade(c, top ? 0.32 : 0.12); if (j === 3) c = shade(c, -0.22);
          x.fillStyle = c; x.fillRect(X, yy + j, 1, 1);
        }
      }
      if (len > 30 && rng.chance(0.45)) { const kx = px + rng.int(8, len - 8), ky = yy + rng.int(1, 2); x.fillStyle = shade(base, -0.45); x.fillRect(kx, ky, 2, 1); x.fillStyle = shade(base, -0.25); x.fillRect(kx - 1, ky, 1, 1); x.fillRect(kx + 2, ky, 1, 1); } // knot
      x.fillStyle = '#b8a890'; x.fillRect(px + 2, yy + 2, 1, 1); x.fillRect(px + len - 3, yy + 2, 1, 1); // nail heads
      x.fillStyle = '#1a0e08'; x.fillRect(px + len - 1, yy, 1, 4); // gap to the next plank
      px += len;
    }
    x.fillStyle = '#1a0e08'; x.fillRect(0, yy + 4, W, 1);
  }
  x.fillStyle = '#a07850'; x.fillRect(0, fy, W, 1); // worn top edge catching the light
}
// floorboards, timber walls and rafters over the solid tiles
function dressHouseTiles(room) {
  const x = room.tileCanvas.getContext('2d'), W = room.w * TS, H = room.h * TS, fy = 13 * TS;
  x.clearRect(TS, 2 * TS, W - 2 * TS, fy - 2 * TS); // no grass or moss indoors
  x.fillStyle = '#3a2618'; x.fillRect(0, fy, W, H - fy);
  drawPlanks(x, W, H, fy, room.seed || 7);
  x.fillStyle = '#1e140c'; x.fillRect(0, 0, W, 32); for (let xx = 8; xx < W; xx += 24) { x.fillStyle = '#3a2618'; x.fillRect(xx, 0, 10, 32); x.fillStyle = '#5a3c24'; x.fillRect(xx, 0, 1, 32); }
  x.fillStyle = '#2e1e12'; x.fillRect(0, 26, W, 6); x.fillStyle = '#5a3c24'; x.fillRect(0, 31, W, 1);
  for (const wx of [0, W - TS]) { x.fillStyle = '#3a2618'; x.fillRect(wx, 0, TS, H); for (let yy = 0; yy < H; yy += 12) { x.fillStyle = '#24160c'; x.fillRect(wx, yy, TS, 1); } x.fillStyle = '#5a3c24'; x.fillRect(wx === 0 ? TS - 1 : wx, 0, 1, fy); }
}

// ---------- furniture that stands in front of the shopkeeper ----------
ENT.counter = class extends Ent {
  init() { this.w = 6 * TS; this.h = 12; }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y + 16 - 12 - cy), w = this.w;
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, w + 2, 13); ctx.fillStyle = '#5a3c24'; ctx.fillRect(x, y + 4, w, 8); ctx.fillStyle = '#7a5434'; ctx.fillRect(x - 2, y, w + 4, 4); ctx.fillStyle = '#9a7048'; ctx.fillRect(x - 2, y, w + 4, 1);
    ctx.fillStyle = '#3e2818'; for (let k = 6; k < w; k += 16) ctx.fillRect(x + k, y + 6, 12, 5); ctx.fillStyle = '#4a3220'; for (let k = 6; k < w; k += 16) ctx.fillRect(x + k + 1, y + 7, 10, 1);
    if (this.role === 1) { ctx.fillStyle = '#c83040'; ctx.fillRect(x + 8, y - 6, 4, 6); ctx.fillStyle = '#3a90d8'; ctx.fillRect(x + 14, y - 5, 4, 5); ctx.fillStyle = '#d8b36a'; ctx.fillRect(x + w - 20, y - 2, 6, 2); ctx.fillRect(x + w - 19, y - 4, 4, 2); }
    if (this.role === 2) { ctx.fillStyle = '#8a9098'; ctx.fillRect(x + 8, y - 8, 10, 8); ctx.fillStyle = '#c0c8d0'; ctx.fillRect(x + 9, y - 7, 8, 2); ctx.fillStyle = '#6a7078'; ctx.fillRect(x + w - 24, y - 3, 16, 3); }
    if (this.role === 3) { ctx.fillStyle = '#d8b36a'; ctx.fillRect(x + 10, y - 6, 6, 6); ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x + 12, y - 8, 2, 2); const t = G.frame % 120 < 6; ctx.fillStyle = '#ffe070'; if (!t) { ctx.fillRect(x + w - 16, y - 4, 1, 1); ctx.fillRect(x + w - 12, y - 4, 1, 1); } }
  }
};
// pixel-art flames: a few hand-shaped frames, stepped like a sprite (no smooth stretching)
const _flameFrames = {};
function flameFrames(W, H) {
  const key = W + 'x' + H; if (_flameFrames[key]) return _flameFrames[key];
  const out = [], rng = new RNG('flame' + key), c0 = (W - 1) / 2;
  const COL = ['#fff4c0', '#ffd848', '#ff9a2a', '#e85420', '#a8281a'];
  for (let f = 0; f < 6; f++) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    const hs = []; // column heights: a bell with three licking tongues that move each frame
    for (let i = 0; i < W; i++) {
      const d = Math.abs(i - c0) / (W / 2), bell = Math.max(0, 1 - d * d) * H * 0.78;
      const tongue = Math.max(0, Math.sin((i / W) * Math.PI * 3 + f * 1.05)) * H * 0.22 * (1 - d * 0.6);
      hs.push(Math.max(1, Math.round(bell + tongue + rng.int(-1, 1))));
    }
    for (let i = 0; i < W; i++) for (let yy = 0; yy < hs[i]; yy++) {
      const fr = yy / hs[i], d = Math.abs(i - c0) / (W / 2);
      const k = fr > 0.86 || d > 0.85 ? 4 : fr > 0.66 || d > 0.66 ? 3 : fr > 0.42 || d > 0.42 ? 2 : fr > 0.2 || d > 0.2 ? 1 : 0;
      x.fillStyle = COL[k]; x.fillRect(i, H - 1 - yy, 1, 1);
    }
    for (let s = 0; s < 3; s++) { const i = rng.int(2, W - 3), top = H - 1 - hs[i] - rng.int(2, 4); if (top > 0) { x.fillStyle = COL[rng.int(2, 4)]; x.fillRect(i, top, 1, rng.chance(0.5) ? 2 : 1); } } // loose sparks above
    out.push(cv);
  }
  return (_flameFrames[key] = out);
}
function drawLogs(ctx, cx, by, W) { // two crossed logs on a bed of ash and glowing coals, in plain pixels
  const L = Math.round(W * 0.92), x0 = cx - Math.floor(L / 2);
  ctx.fillStyle = '#3e3634'; ctx.fillRect(x0 - 2, by - 2, L + 4, 2); ctx.fillStyle = '#5a504c'; ctx.fillRect(x0 - 1, by - 2, L + 2, 1);
  const coal = ['#ff5a1a', '#ffa030', '#c8301a']; for (let k = 0; k < L; k += 2) { ctx.fillStyle = coal[(k * 7 + Math.floor(G.frame / 8)) % 3]; ctx.fillRect(x0 + k, by - 3, 1, 1); }
  const log = (lx, ly, len, flip) => {
    ctx.fillStyle = '#1e120a'; ctx.fillRect(lx, ly - 1, len, 6);
    ctx.fillStyle = '#5a3820'; ctx.fillRect(lx + 1, ly, len - 2, 4); ctx.fillStyle = '#7a5030'; ctx.fillRect(lx + 1, ly, len - 2, 1); ctx.fillStyle = '#3e2414'; ctx.fillRect(lx + 1, ly + 3, len - 2, 1);
    ctx.fillStyle = '#3e2414'; for (let k = 3; k < len - 4; k += 5) ctx.fillRect(lx + k, ly + 1 + (k % 2), 3, 1); // bark
    const ex = flip ? lx + len - 4 : lx; ctx.fillStyle = '#c89a68'; ctx.fillRect(ex + 1, ly, 3, 4); ctx.fillStyle = '#8a6440'; ctx.fillRect(ex + 2, ly + 1, 1, 2); // cut end with a ring
    ctx.fillStyle = '#ff7a2a'; ctx.fillRect(lx + Math.floor(len / 2) - 2, ly - 1, 4, 1); // where the flame bites
  };
  log(x0 + 1, by - 8, Math.round(L * 0.7), false);
  log(x0 + L - Math.round(L * 0.7) - 1, by - 6, Math.round(L * 0.7), true);
}
ENT.hearth = class extends Ent { // a fire on logs inside the fireplace (or the forge's mouth)
  init() { this.w = 32; this.h = 16; this.fcx = this.kind === 'forge' ? 284 : 264; this.fw = this.kind === 'forge' ? 18 : 24; } // centre and width of the opening drawn on the back wall
  draw(ctx, cx, cy) {
    if (this.kind === 'none') return; const t = G.frame, X = Math.round(this.fcx - cx), by = Math.round(this.y + 16 - cy), W = this.fw;
    const fr = flameFrames(W, this.kind === 'forge' ? 16 : 22), img = fr[Math.floor(t / 7) % fr.length];
    ctx.drawImage(img, X - Math.floor(W / 2), by - 6 - img.height);
    drawLogs(ctx, X, by, W);
    if (t % 14 === 0) FX.ember(this.fcx + R.int(-W / 3, W / 3), this.y + 2);
  }
  light() { return this.kind === 'none' ? null : { r: 90, color: '#ff9a40', a: 1, flicker: 0.2, dx: this.fcx - (this.x + this.w / 2), dy: -2 }; }
};
