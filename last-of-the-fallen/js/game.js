// ===== Game: rooms, loop, camera, rendering, lighting, saves =====
'use strict';
G.colorState = {}; G.entById = new Map(); G.pickups = []; G.hazards = []; G.darken = 0; G.fadeFlash = 0; G.hurtFlash = 0; G.trans = null; G.fade = 1;

// ---------- saves ----------
function saveKey(slot) { return 'gloam_save_' + slot; }
function saveGame(here) {
  if (!G.save || Net.isGuest) { if (Net.isGuest && G.save) store.setItem('gloam_guest_char', JSON.stringify(G.save)); return; }
  for (const p of G.players) if (!p.remote) { p.char.hp = p.hp; if (p.fam) { p.char.famHp = p.char.famHp || {}; p.char.famHp[p.fam.type] = p.fam.hp; } }
  G.save.room = G.room ? G.room.id : G.save.room;
  if (here && G.room && G.state === 'play' && G.save.created) { const p = G.players.find(q => !q.remote && !q.downed) || G.players[0]; if (p && p.lastSafe) G.save.resume = { room: G.room.id, x: p.lastSafe.x + p.w / 2, y: p.lastSafe.y + p.h }; }
  store.setItem(saveKey(G.save.slot), JSON.stringify(G.save));
  for (const n in (G.pchars || {})) store.setItem('gloam_p' + (+n + 1), JSON.stringify(G.pchars[n])); // players 2-4 keep their own characters
}
function loadSlot(slot) { try { const s = JSON.parse(store.getItem(saveKey(slot))); if (s && s.v === 2) return s; } catch (e) { } return null; }

// ---------- entities ----------
function makeEnt(spec) { const C = ENT[spec.type]; if (!C) return null; const e = new C(spec); return e; }
function indexEnts() { G.entById = new Map(); G.ents.forEach((e, i) => { e.uid = i; if (e.id) G.entById.set(e.id, e); }); }

// ---------- rooms ----------
function loadRoom(id, at) {
  const room = getRoom(id); G.room = room;
  room.lights = room.lights || [];
  if (!room.tileCanvas) { room.lights = []; room.tileCanvas = renderRoom(room); if (room.style === 'house') { room.backCanvas = renderHouseWall(room); dressHouseTiles(room); } else if (room.style === 'brick') room.backCanvas = renderBackWall(room); else if (room.kind === 'dungeon') room.backCanvas = renderCaveWall(room); }
  room.openEdge = (tx, ty) => room.exits.some(e => ((tx < 0 && e.side === 'left') || (tx >= room.w && e.side === 'right')) && ty >= e.y0 && ty <= e.y1);
  G.colorState = {}; G.enemies = []; G.shots = []; G.hazards = []; G.pickups = []; G.boss = null; G.bossActive = false; G.darken = 0; FX.list = []; FX.amb = []; G.whispers = []; G.bgEyes = []; G.corpse = null; G.dread = 0;
  G.ents = []; const tiles0 = room.tiles0 || (room.tiles0 = room.tiles.slice()); room.tiles.set(tiles0);
  for (const s of room.ents) {
    if (s.type === 'enemy') { if (!Net.isGuest) spawnEnemy(s.kind, s.x, s.y, s.lvl, s); continue; }
    if (s.needCleared !== undefined && !G.save.cleared[s.needCleared]) continue; // e.g. village merchants arrive after the first dungeon
    const e = makeEnt(s); if (e) G.ents.push(e);
  }
  indexEnts(); for (const e of G.ents) if (!e._inited) { e._inited = true; e.init(); }
  if ((room.kind === 'dungeon' || room.kind === 'boss') && (!G.save.run || G.save.run.d !== room.dIndex)) G.save.run = { d: room.dIndex, kills: 0, falls: 0 }; // a new trip into a dungeon starts a fresh rating
  if (room.kind === 'dungeon' || room.kind === 'wilds') spawnGleams(room);
  // place players
  let px, py;
  if (at && typeof at === 'object') { px = at.x; py = at.y; }
  else { const m = room.markers[at] || room.markers.start || room.markers.west || Object.values(room.markers)[0]; px = m.x; py = m.y; }
  const spot = safeSpot(room, px, py); px = spot.x; py = spot.y;
  for (const e of G.enemies) if (!e.isBoss && Math.abs(e.cx - px) < 72 && Math.abs(e.cy - py) < 64) e.dead = true; // no enemy waiting right where you appear
  G.enemies = G.enemies.filter(e => !e.dead);
  G.players.forEach((p, i) => { if (p.remote) return; p.x = px - 5 + [0, 12, -12, 24][i % 4]; p.y = py - p.h - 1; p.vx = 0; p.vy = 0; p.lastSafe = { x: p.x, y: p.y }; p.dashT = 0; p.inv = Math.max(p.inv, 60); p.windUsed = false; if (p.downed) p.revive(0.3); if (p.fam) { p.fam.x = p.cx; p.fam.y = p.y; } if (p.famBuff('sprout')) p.heal(3); });
  snapCamera();
  G.save.room = id; G.save.visited[id] = 1;
  if ((room.name !== G.lastAreaName || room.kind === 'dungeon') && !(room.kind === 'boss' && !G.save.cleared[room.dIndex])) { UI.areaTitle(room.name, room.sub); G.lastAreaName = room.name; } // the boss announces itself
  G.musicOverride = null; if (!G.bossActive) Audio2.play(room.song);
  if (room.kind !== 'dungeon' && room.kind !== 'boss') G.save.healsUsed = 0; // heals come back once you are out of the dungeon
  if (room.kind === 'village' && !G.save.villagesFound.includes(room.villageIndex)) { G.save.villagesFound.push(room.villageIndex); UI.banner('Village discovered', room.name + ' - a checkpoint with shops. The Ferrywarden can bring you back here.'); }
  if (Net.isHost) Net.sendRoom(id, at);
}
function spawnGleams(room) {
  const rng = new RNG(hashStr(room.id + ':gleam') + G.frame), n = room.kind === 'wilds' ? 16 : Math.round(room.w / 10), v = 1 + Math.floor((room.dIndex || 0) / 2);
  for (let i = 0; i < n; i++) for (let k = 0; k < 25; k++) {
    const tx = rng.int(3, room.w - 4), ty = rng.int(3, room.h - 4), at = (x, y) => room.tiles[y * room.w + x];
    if (at(tx, ty) === T_AIR && at(tx, ty + 1) === T_AIR && isSolidT(at(tx, ty + 2))) { const p = new Pickup('gleam', tx * TS + 8, ty * TS + 10, v); p.float = true; G.pickups.push(p); break; }
  }
}
// A saved position can be stale after an update changes a room's layout: never put a player inside a wall or over nothing.
function spotOk(room, fx, fy) {
  const x = fx - 5, y = fy - 19; if (x < 2 || x + 10 > room.w * TS - 2 || y < 2) return false;
  if (rectSolid(x, y, 10, 18)) return false;
  for (let d = 0; d < 3; d++) { const t = tileAt(Math.floor(fx / TS), Math.floor(fy / TS) + d); if (isSolidT(t) || t === T_ONEWAY) return d === 0 || !rectSolid(x, y + d * TS, 10, 18); if (t === T_SPIKE || t === T_WATER) return false; }
  return false;
}
function safeSpot(room, px, py) {
  const prev = G.room; G.room = room; G.solids = [];
  try {
    const ground = (x, y) => { const ty = Math.floor(y / TS); for (let k = 0; k < 6; k++) { const yy = (ty + k) * TS; if (spotOk(room, x, yy)) return yy; } return null; };
    let g0 = ground(px, py); if (g0 !== null && Math.abs(g0 - py) <= TS && !rectSolid(px - 5, g0 - 19, 10, 18)) return { x: px, y: g0 };
    for (let r = 1; r < 40; r++) for (const dx of [-r, r]) for (let dy = -r; dy <= r; dy += 1) {
      const x = Math.floor(px / TS + dx) * TS + 8, y = (Math.floor(py / TS) + dy) * TS; if (spotOk(room, x, y)) return { x, y };
    }
    const m = room.markers.start || room.markers.west || Object.values(room.markers)[0]; return { x: m.x, y: m.y };
  } finally { G.room = prev; }
}
G.go = function (id, at) { if (G.trans) return; if (Net.isGuest) { Net.send({ k: 'go', id, at }); return; } G.trans = { id, at, t: 0 }; };
function checkExits() {
  if (Net.isGuest) { for (const p of G.players) if (!p.remote && !p.downed) { const ex = exitFor(p); if (ex && !G.trans) { Net.send({ k: 'go', id: ex.to, at: ex.at }); G.trans = { pending: true, t: 0 }; } } return; }
  for (const p of G.players) if (!p.remote && !p.downed) { const ex = exitFor(p); if (ex) return G.go(ex.to, ex.at); }
}
function exitFor(p) {
  const r = G.room, side = p.cx < 0 ? 'left' : p.cx > r.w * TS ? 'right' : null; if (!side) return null;
  return r.exits.find(e => e.side === side) || null;
}

// ---------- loot / progression ----------
function giveLoot(l, x, y, quiet) {
  if (!l) return []; const got = [];
  if (l.glimmer) got.push({ icon: ITEM.glimmer, text: '+' + l.glimmer + ' Glimmer', sub: 'Spend it in village shops.' });
  if (l.item) got.push({ icon: ITEM[l.item] || ITEM.ability, text: TOOLS[l.item].name + (l.n > 1 ? ' x' + l.n : ''), sub: TOOLS[l.item].desc });
  if (l.vessel) got.push({ icon: ITEM.heart, text: 'Lantern Vessel', sub: 'Your maximum health rises by 2.' });
  if (l.roomKey) got.push({ icon: ITEM.key, text: 'Rusted Key', sub: 'It fits the locked gate in this room.' });
  if (l.bosskey !== undefined) got.push({ icon: ITEM.bosskey, text: 'Great Key of ' + DUNGEONS[l.bosskey].name, sub: 'Opens the door where ' + DUNGEONS[l.bosskey].bossName + ' waits.' });
  if (quiet) { const B = UI.banner; UI.banner = () => { }; try { giveLootInner(l, x, y); } finally { UI.banner = B; } } else giveLootInner(l, x, y);
  return got;
}
function giveLootInner(l, x, y) {
  if (l.glimmer) { const n = Math.min(12, Math.ceil(l.glimmer / 8)); for (let i = 0; i < n; i++) G.pickups.push(new Pickup('glimmer', x, y, Math.ceil(l.glimmer / n))); }
  if (l.item) { const LC = (UI.actor && !UI.actor.remote && UI.actor.char) || G.save; LC.inv = LC.inv || {}; LC.perm = LC.perm || {}; const T = TOOLS[l.item]; const max = (T.max || 99) + (LC.perm.satchel ? 3 : 0); LC.inv[l.item] = Math.min(max, (LC.inv[l.item] || 0) + (l.n || 1)); if (!LC.toolSel || !(LC.inv[LC.toolSel] > 0)) LC.toolSel = l.item; UI.banner(T.name + (l.n > 1 ? ' x' + l.n : ''), T.desc); }
  if (l.vessel) { for (const p of G.players) if (!p.remote) { p.char.vessels = (p.char.vessels || 0) + 1; p.hp = p.maxHp(); } UI.banner('Lantern Vessel', 'Your maximum health rises by 2.'); Audio2.fx('levelup'); }
  if (l.roomKey) { G.save.flags[G.room.id + ':' + l.roomKey] = 1; UI.banner('Rusted Key', 'It fits the locked gate in this room.'); }
  if (l.bosskey !== undefined) { G.save.flags['bk' + l.bosskey] = 1; UI.banner('Great Key of ' + DUNGEONS[l.bosskey].name, 'It opens the sealed door where ' + DUNGEONS[l.bosskey].bossName + ' waits.'); }
  if (Net.isHost && l) Net.send({ k: 'loot', l });
}
// with a partner on screen (local or online), one player's hits and falls must never black out, dim or freeze the shared view
function coopScreen() { return G.players.length > 1; }
// a player is whisked back to safe ground with a puff of light, never a black blink
function blinkBack(p, fromX, fromY) { FX.burst(fromX, fromY, '#c8c0d8', 14, { up: true }); FX.burst(p.cx, p.cy, LIGHT_COLORS[p.char.look.light], 16, { up: true }); }
G.onPlayerDown = function (p) {
  if (G.save.run && inDungeon() && G.room.dIndex === G.save.run.d) G.save.run.falls++; // falls count against the dungeon's stars
  if (G.players.every(q => q.downed)) G.gameOverT = 40; // a short beat for the burst of light, then straight back up: no black screen
};
function respawnAtCheckpoint() {
  G.save.deaths++; const cp = G.save.checkpoint;
  for (const p of G.players) if (!p.remote) { p.downed = false; p.hp = p.maxHp(); p.inv = 90; p.glow = 0; }
  loadRoom(cp.room, cp.x !== undefined ? { x: cp.x, y: cp.y } : cp.at); G.fade = 0; G.fadeFlash = 0;
  for (const p of G.players) if (!p.remote) FX.burst(p.cx, p.cy, LIGHT_COLORS[p.char.look.light], 22, { up: true });
  UI.toast('You rise again at your last shrine.'); Audio2.fx('focus');
  if (Net.isHost) Net.send({ k: 'respawn' });
}
G.onBossDefeated = function (b) {
  G.bossActive = false; G.boss = null; const i = b.dIndex; G.corpse = { b, t: 0 }; G.save.healsUsed = 0;
  Audio2.fx('screech', 0.8); shake(12); G.hitstop = 16;
  for (let k = 0; k < 2; k++) FX.burst(b.cx, b.cy, '#2a2030', 30, { up: true });
  G.shots = G.shots.filter(s => s.owner); G.hazards = []; for (const e of G.enemies) if (!e.isBoss) e.dead = true;
  const first = !G.save.cleared[i]; G.save.cleared[i] = true;
  const run = G.save.run && G.save.run.d === i ? G.save.run : { kills: 0, falls: 0 }, stars = runStars(i, run), best = Math.max(stars, G.save.stars[i] || 0); G.save.stars[i] = best; G.save.run = null;
  setTimeout(() => { UI.banner(starText(stars) + '   ' + DUNGEONS[i].name, 'Kills ' + run.kills + '   Falls ' + run.falls + '   Score ' + runScore(run) + (stars < 3 ? '   (' + starGoals(i)[stars - 1] + ' for the next star)' : '   A perfect run!') + (best > stars ? '   Best: ' + starText(best) : '')); Audio2.fx(stars === 3 ? 'levelup' : 'chest'); }, 5600);
  if (first && i === 0) UI.toast('Word travels: merchants and a smith have come to Lanternrest.');
  if (first && i > 0 && i % 4 === 3 && i < 19) UI.toast('Lanternrest\'s merchants have better wares now.');
  const xp = Math.round((40 + i * 30) * (1 + i * 0.3));
  for (const p of G.players) if (!p.remote) { p.gainXp(xp); p.hp = p.maxHp(); }
  giveLoot({ glimmer: 40 + i * 30 }, b.cx, b.cy);
  reviveFamiliars();
  setTimeout(() => {
    UI.banner(DUNGEONS[i].name + ' is cleared', 'The thorns beyond the gate wither. Your fallen familiars return.');
    if (first && ABILITY_REWARD[i]) { const a = ABILITY_REWARD[i]; G.save.abilities[a] = true; setTimeout(() => { UI.banner(ABILITY_INFO[a].name, ABILITY_INFO[a].desc); Audio2.fx('levelup'); }, 3800); }
  }, 1500);
  const bf = G.ents.find(e => e.type === 'bossfight'); if (bf) { bf.done = true; bf.spawnExit(); }
  for (const e of G.ents) if (e.type === 'door' && e.id === 'bossgate') e.open = 1; // the way back opens at once
  G.musicOverride = 'ending'; Audio2.play('ending'); saveGame();
  if (Net.isHost) Net.send({ k: 'bossDown', i, xp });
};
G.beginStory = function () {
  G.save.created = true; G.save.hp = 15; G.save.checkpoint = { room: 'v0', at: 'start' };
  for (const p of G.players) if (!p.remote) { p.hp = p.maxHp(); attachFamiliar(p); }
  G.trans = { id: 'v0', at: 'start', t: 0, story: true }; saveGame();
};
G.ending = function () { G.state = 'ending'; G.endT = 0; Audio2.play('ending'); saveGame(); };

// ---------- update ----------
function rebuildSolids() { G.solids = []; for (const e of G.ents) { const s = e.solid(); if (s) G.solids.push(s); } }
function gameUpdate() {
  G.save.playtime++;
  if (G.trans) { // fade transition
    Input.consume();
    G.trans.t++;
    if (G.trans.pending) { if (G.trans.t > 120) G.trans = null; return; }
    if (G.trans.t === 16) { const tr = G.trans; loadRoom(tr.id, tr.at); if (tr.story) UI.talk(null, ['You wake beside a warm shrine in Lanternrest, the last lit village above the deep.', 'Something calls from far below. Speak to the villagers, then head east.', 'Your cloak remembers old tricks: leap off walls, dash with K (RT on a controller), and jump again in mid-air.']); }
    if (G.trans.t >= 32) G.trans = null;
    G.fade = G.trans ? (G.trans.t < 16 ? G.trans.t / 16 : 1 - (G.trans.t - 16) / 16) : 0; return;
  }
  G.fade = Math.max(0, G.fade - 0.05);
  if (G.gameOverT > 0) { if (--G.gameOverT === 0 && !Net.isGuest) respawnAtCheckpoint(); }
  if (G.hitstop > 0) { G.hitstop--; return; }
  if (UI.blocking()) { Input.consume(); return; }
  rebuildSolids();
  for (const p of G.players) p.update();
  Input.consume();
  rebuildSolids();
  for (const e of G.ents) e.update();
  for (const e of G.enemies) if (!e.dead) { if (Net.isGuest) guestEnemyTick(e); else e.update(); }
  G.enemies = G.enemies.filter(e => !e.dead || e.isBoss && G.boss === e);
  for (const s of G.shots) s.update(); G.shots = G.shots.filter(s => !s.dead);
  for (const h of G.hazards) h.update(); G.hazards = G.hazards.filter(h => !h.dead);
  for (const p of G.pickups) p.update(); G.pickups = G.pickups.filter(p => !p.dead);
  FX.update(); updateDread(); updateCamera(); checkExits();
  if (G.fadeFlash > 0) G.fadeFlash--; if (G.hurtFlash > 0) G.hurtFlash--; if (G.superFlash > 0) G.superFlash--;
}

// ---------- camera ----------
function camTarget() {
  const ps = G.players.filter(p => !p.remote && !p.downed); const list = ps.length ? ps : G.players.filter(p => !p.remote);
  if (!list.length) return { x: G.cam.x + G.vw / 2, y: G.cam.y + G.vh / 2 };
  let x = 0, y = 0; for (const p of list) { x += p.cx + (list.length === 1 ? p.face * 24 : 0); y += p.camY !== undefined ? p.camY : p.cy; } x /= list.length; y /= list.length;
  return { x: x - G.vw / 2, y: y - G.vh / 2 - 16 };
}
function clampCam(c) { const r = G.room, W = r.w * TS, H = r.h * TS; c.x = W <= G.vw ? (W - G.vw) / 2 : clamp(c.x, 0, W - G.vw); c.y = H <= G.vh ? (H - G.vh) / 2 : clamp(c.y, 0, H - G.vh); return c; }
function snapCamera() { const t = clampCam(camTarget()); G.cam.x = t.x; G.cam.y = t.y; }
function updateCamera() {
  const t = clampCam(camTarget()); G.cam.x = lerp(G.cam.x, t.x, 0.12); G.cam.y = lerp(G.cam.y, t.y, 0.1);
  if (G.cam.shake > 0) { G.cam.sx = R.range(-1, 1) * G.cam.shake; G.cam.sy = R.range(-1, 1) * G.cam.shake; G.cam.shake *= 0.85; if (G.cam.shake < 0.4) G.cam.shake = 0; } else { G.cam.sx = G.cam.sy = 0; }
}

// ---------- rendering ----------
const lightSprites = new Map();
function lightSprite(r, color) {
  r = Math.max(4, Math.round(r / 2) * 2); const k = r + color; let c = lightSprites.get(k); if (c) return c;
  const m = makeCanvas(r * 2, r * 2); const g = m.x.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, rgba(color, 1)); g.addColorStop(0.35, rgba(color, 0.55)); g.addColorStop(1, rgba(color, 0)); m.x.fillStyle = g; m.x.fillRect(0, 0, r * 2, r * 2);
  lightSprites.set(k, m.c); return m.c;
}
let skyCache = null, vigCache = null, lightBuf = null;
function drawSky(ctx) {
  const pal = REGIONS[G.room.region], key = G.room.region + ':' + G.vw + 'x' + G.vh + G.room.kind;
  if (!skyCache || skyCache.key !== key) {
    const m = makeCanvas(G.vw, G.vh), g = m.x.createLinearGradient(0, 0, 0, G.vh); g.addColorStop(0, pal.sky[0]); g.addColorStop(1, pal.sky[1]); m.x.fillStyle = g; m.x.fillRect(0, 0, G.vw, G.vh);
    for (let i = 0; i < 70; i++) { m.x.fillStyle = rgba(pal.glow, R.range(0.1, 0.4)); m.x.fillRect(R.int(0, G.vw), R.int(0, G.vh * 0.6), 1, 1); }
    skyCache = { key, c: m.c };
  }
  ctx.drawImage(skyCache.c, 0, 0);
}
function drawParallax(ctx, cx, cy) {
  const r = G.room, layers = parallaxLayers(r.region, r.kind === 'dungeon' || r.kind === 'boss' ? 'dungeon' : r.kind === 'village' ? 'village' : 'wilds');
  const roomH = r.h * TS;
  for (const L of layers) {
    const w = L.c.width, ox = -Math.round(cx * L.f) % w;
    const y = Math.round(G.vh - L.c.height + 60 + (roomH - G.vh - cy) * L.f * 0.35);
    for (let x = ox - w; x < G.vw; x += w) if (x + w > 0) ctx.drawImage(L.c, x, y);
    // fog band between layers
    const fy = Math.round(G.vh * 0.55 + Math.sin(G.frame / 300 + L.f * 10) * 8);
    const g = ctx.createLinearGradient(0, fy - 40, 0, fy + 60); g.addColorStop(0, rgba(REGIONS[r.region].fog, 0)); g.addColorStop(0.5, rgba(REGIONS[r.region].fog, 0.12)); g.addColorStop(1, rgba(REGIONS[r.region].fog, 0));
    ctx.fillStyle = g; ctx.fillRect(0, fy - 40, G.vw, 100);
  }
}
function drawShafts(ctx, cx) {
  if (G.room.kind === 'dungeon' || G.room.kind === 'boss') return;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 210 + 60) - cx * 0.4) % (G.vw + 200) - 100, a = 0.035 + Math.sin(G.frame / 140 + i * 2) * 0.02;
    ctx.fillStyle = rgba(REGIONS[G.room.region].glow, Math.max(0, a)); ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + 30, 0); ctx.lineTo(bx + 130, G.vh); ctx.lineTo(bx + 70, G.vh); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawWater(ctx, cx, cy) {
  const r = G.room; const x0 = Math.max(0, Math.floor(cx / TS)), x1 = Math.min(r.w - 1, Math.ceil((cx + G.vw) / TS)), y0 = Math.max(0, Math.floor(cy / TS)), y1 = Math.min(r.h - 1, Math.ceil((cy + G.vh) / TS));
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (r.tiles[ty * r.w + tx] === T_ACID) {
    const X = Math.round(tx * TS - cx), Y = Math.round(ty * TS - cy), surf = tileAt(tx, ty - 1) !== T_ACID;
    const pk = pitKind(r); if (pk === 'magma') drawMagmaTile(ctx, tx, ty, X, Y, surf); else if (pk === 'frost') drawFrostTile(ctx, tx, ty, X, Y, surf); else drawAcidTile(ctx, tx, ty, X, Y, surf); // acid fits the mild lands; the volcano has magma, the ice has frost shards
  }
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (r.tiles[ty * r.w + tx] === T_WATER) {
    const X = tx * TS - cx, Y = ty * TS - cy, surf = tileAt(tx, ty - 1) !== T_WATER;
    if (r.temp === 'hot') { drawLavaTile(ctx, tx, ty, Math.round(X), Math.round(Y), surf); continue; }
    if (r.temp === 'cold') { drawIceWaterTile(ctx, tx, ty, Math.round(X), Math.round(Y), surf); continue; }
    ctx.fillStyle = rgba(REGIONS[r.region].accent, 0.22); ctx.fillRect(Math.round(X), Math.round(Y), TS, TS);
    if (surf) { for (let i = 0; i < TS; i++) { const h = Math.round(Math.sin((tx * TS + i) / 6 + G.frame / 20)); ctx.fillStyle = rgba('#ffffff', 0.5); ctx.fillRect(Math.round(X + i), Math.round(Y + 1 + h), 1, 1); } }
  }
}
function collectLights() {
  const L = [], r = G.room, cx = G.cam.x, cy = G.cam.y;
  const vis = (x, y, rad) => x + rad > cx && x - rad < cx + G.vw && y + rad > cy && y - rad < cy + G.vh;
  for (const l of r.lights) if (vis(l.x, l.y, l.r)) L.push(l);
  for (const e of G.ents) { if (e.light) { const l = e.light(); if (l && l.r) L.push(Object.assign({ x: e.cx + (l.dx || 0), y: e.cy + (l.dy || 0) }, l)); } if (e.lights) for (const l of e.lights()) L.push(l); if (e.beamLights) { const p = e.beamLights(); for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i]; const n = Math.ceil(dist(ax, ay, bx, by) / 20); for (let k = 0; k <= n; k++) L.push({ x: lerp(ax, bx, k / n), y: lerp(ay, by, k / n), r: 22, color: '#ffc070', a: 0.5 }); } } }
  for (const e of G.enemies) if (!e.dead && e.light) { const l = e.light(); if (l) L.push(Object.assign({ x: e.cx, y: e.cy }, l)); }
  for (const s of G.shots) { const l = s.light(); if (l.r) L.push(Object.assign({ x: s.x, y: s.y }, l)); }
  { const x0 = Math.max(0, Math.floor(cx / TS)), x1 = Math.min(r.w - 1, Math.ceil((cx + G.vw) / TS)); for (let ty = Math.max(1, Math.floor(cy / TS)); ty < Math.min(r.h, Math.ceil((cy + G.vh) / TS)); ty++) for (let tx = x0; tx <= x1; tx += 2) if (r.tiles[ty * r.w + tx] === T_ACID && r.tiles[(ty - 1) * r.w + tx] !== T_ACID) L.push(r.temp === 'hot' ? { x: tx * TS + 8, y: ty * TS + 4, r: 48, color: '#ff8020', a: 0.8, flicker: 0.15 } : r.temp === 'cold' ? { x: tx * TS + 8, y: ty * TS + 8, r: 24, color: '#a8dcff', a: 0.35, flicker: 0.05 } : { x: tx * TS + 8, y: ty * TS + 4, r: 30, color: '#8aff40', a: 0.5, flicker: 0.1 });
    else if (r.temp === 'hot' && r.tiles[ty * r.w + tx] === T_WATER && r.tiles[(ty - 1) * r.w + tx] !== T_WATER) L.push({ x: tx * TS + 8, y: ty * TS + 4, r: 44, color: '#ff7020', a: 0.75, flicker: 0.15 }); }
  for (const pk of G.pickups) if (pk.float && vis(pk.x, pk.y, 20)) L.push({ x: pk.x, y: pk.y, r: 20, color: '#ffd070', a: 0.55 });
  for (const p of G.players) if (!p.downed) {
    const lp = p.lanternPos(), mult = 1 + 0.25 * p.famBuff('moth') + 0.3 * p.famBuff('hollow');
    const dying = 1; // your lantern never goes out
    L.push({ x: lp.x, y: lp.y, r: 96 * mult * (dying < 1 ? 0.8 : 1), color: LIGHT_COLORS[p.char.look.light], a: dying, flicker: 0.05 }); L.push({ x: p.cx, y: p.cy, r: 40, color: '#ffffff', a: 0.35 });
    if (p.fam && !p.fam.dead) { const l = p.fam.light(); L.push(Object.assign({ x: p.fam.x, y: p.fam.y }, l)); }
  } else if (coopScreen()) { L.push({ x: p.cx, y: p.cy, r: 80, color: LIGHT_COLORS[p.char.look.light], a: 0.8, flicker: 0.05 }); L.push({ x: p.cx, y: p.cy, r: 30, color: '#ffffff', a: 0.25 }); }
  else L.push({ x: p.cx, y: p.cy, r: 30, color: LIGHT_COLORS[p.char.look.light], a: 0.7 });
  return L;
}
function drawLighting(ctx) {
  if (!lightBuf || lightBuf.c.width !== G.vw || lightBuf.c.height !== G.vh) lightBuf = makeCanvas(G.vw, G.vh);
  const lx = lightBuf.x, r = G.room, amb = REGIONS[r.region].ambient, k = r.ambient * (1 - G.darken);
  lx.globalCompositeOperation = 'source-over'; lx.fillStyle = `rgb(${Math.round(amb[0] * k * 1.6)},${Math.round(amb[1] * k * 1.6)},${Math.round(amb[2] * k * 1.6)})`; lx.fillRect(0, 0, G.vw, G.vh);
  for (const e of G.ents) if (e.type === 'darkzone') { lx.fillStyle = '#050508'; lx.fillRect(Math.round(e.x0 * TS - G.cam.x), 0, Math.round((e.x1 - e.x0) * TS), G.vh); }
  lx.globalCompositeOperation = 'lighter';
  for (const l of collectLights()) {
    const fl = l.flicker ? 1 + Math.sin(G.frame / 3 + l.x) * l.flicker * 0.5 + R.range(-l.flicker, l.flicker) * 0.3 : 1;
    const rad = l.r * fl, spr = lightSprite(rad, l.color); lx.globalAlpha = clamp(l.a, 0, 1);
    lx.drawImage(spr, Math.round(l.x - G.cam.x - spr.width / 2), Math.round(l.y - G.cam.y - spr.height / 2));
  }
  lx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(lightBuf.c, 0, 0);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18; ctx.drawImage(lightBuf.c, 0, 0); ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
function drawVignette(ctx) {
  const key = G.vw + 'x' + G.vh; if (!vigCache || vigCache.key !== key) { const m = makeCanvas(G.vw, G.vh), g = m.x.createRadialGradient(G.vw / 2, G.vh / 2, G.vh * 0.35, G.vw / 2, G.vh / 2, G.vw * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,4,10,0.65)'); m.x.fillStyle = g; m.x.fillRect(0, 0, G.vw, G.vh); vigCache = { key, c: m.c }; }
  ctx.drawImage(vigCache.c, 0, 0);
}
function gameDraw(ctx) {
  const r = G.room; if (!r) return;
  const cx = Math.round(G.cam.x + G.cam.sx), cy = Math.round(G.cam.y + G.cam.sy);
  G.lateDraw = [];
  drawSky(ctx);
  if (r.backCanvas) ctx.drawImage(r.backCanvas, -cx, -cy); else drawParallax(ctx, cx, cy);
  const indoors = r.style === 'house';
  if (r.backCanvas && !indoors) { ctx.globalAlpha = 0.5; drawParallax(ctx, cx, cy); ctx.globalAlpha = 1; }
  if (!indoors) drawShafts(ctx, cx);
  for (const e of G.ents) if (e.type === 'structure') e.draw(ctx, cx, cy);
  ctx.drawImage(r.tileCanvas, -cx, -cy);
  for (const e of G.ents) if (e.type !== 'structure') e.draw(ctx, cx, cy);
  for (const p of G.pickups) p.draw(ctx, cx, cy);
  for (const h of G.hazards) h.draw(ctx, cx, cy);
  for (const e of G.enemies) if (!e.dead || e.isBoss) e.draw(ctx, cx, cy);
  drawCorpse(ctx, cx, cy);
  for (const p of G.players) { if (p.fam) p.fam.draw(ctx, cx, cy); if (p.remote && p.remoteFam) drawRemoteFam(ctx, p.remoteFam, cx, cy); }
  for (const p of G.players) p.draw(ctx, cx, cy);
  for (const s of G.shots) s.draw(ctx, cx, cy);
  drawWater(ctx, cx, cy);
  FX.draw(ctx, cx, cy);
  drawLighting(ctx);
  drawBgEyes(ctx, cx, cy);
  for (const f of G.lateDraw) f(ctx);
  FX.draw(ctx, cx, cy, 'amb');
  if (r.kind !== 'boss' && !indoors) { const fg = foregroundLayer(r.region), w = fg.c.width, ox = -Math.round(cx * fg.f) % w; ctx.globalAlpha = r.kind === 'dungeon' ? 0.6 : 0.9; for (let x = ox - w; x < G.vw; x += w) if (x + w > 0) ctx.drawImage(fg.c, x, G.vh - fg.c.height + 30); ctx.globalAlpha = 1; }
  drawVignette(ctx);
  drawDreadOverlay(ctx);
  if (G.superFlash > 0) { ctx.fillStyle = rgba('#fff8e0', G.superFlash / 20); ctx.fillRect(0, 0, G.vw, G.vh); }
  if (G.hurtFlash > 0) { ctx.fillStyle = rgba('#a01020', G.hurtFlash / 40); ctx.fillRect(0, 0, G.vw, G.vh); }
  if (G.fadeFlash > 0) { ctx.fillStyle = rgba('#000000', G.fadeFlash / 14); ctx.fillRect(0, 0, G.vw, G.vh); }
  // interact prompt
  for (const p of G.players) if (!p.remote && !p.downed && !UI.blocking()) { const e = p.nearestInteract(); if (e) drawText(ctx, (e.type === 'chest' ? (Input.lastDevice.startsWith('pad') ? 'X ' : 'J ') : '\u2191 ') + (e.prompt || 'Interact'), Math.round(e.cx - cx), Math.round(e.y - cy) - (e.type === 'npc' ? 32 : e.type === 'altar' ? 40 : 14), '#fff4d8', { align: 'center', outline: OUTLINE }); }
  if (G.fade > 0) { ctx.fillStyle = rgba('#050408', G.fade); ctx.fillRect(0, 0, G.vw, G.vh); }
}

// ---------- lava (hot biomes) and freezing ice water (cold biomes) share the water tiles ----------
function drawLavaTile(ctx, tx, ty, X, Y, surf) {
  const t = G.frame;
  for (let py = 0; py < TS; py += 2) for (let px = 0; px < TS; px += 2) {
    const gx = tx * TS + px, gy = ty * TS + py, n = vnoise(gx + t * 0.15, gy - t * 0.05, 71, 9), d = (ty * TS + py) - (surf ? ty * TS : ty * TS - TS);
    ctx.fillStyle = n > 0.7 ? '#ffd860' : n > 0.55 ? '#ff9a24' : n > 0.3 ? (d < 6 ? '#ff7418' : '#e04a12') : n > 0.18 ? '#a82a0c' : '#5a1206';
    ctx.fillRect(X + px, Y + py + (surf && py < 2 ? 2 : 0), 2, 2 - (surf && py < 2 ? 0 : 0));
  }
  if (surf) {
    for (let i = 0; i < TS; i++) { const h = Math.round(Math.sin((tx * TS + i) / 5 + t / 22) * 1.1); ctx.fillStyle = '#fff0a0'; ctx.fillRect(X + i, Y + 2 + h, 1, 1); ctx.fillStyle = '#ffb030'; ctx.fillRect(X + i, Y + 3 + h, 1, 1); }
    const bt = (t + tx * 53) % 120; if (bt < 36) { const bx = X + (tx * 11) % 12 + 2, r = bt < 24 ? 1 + Math.floor(bt / 12) : 0; ctx.fillStyle = '#ffe070'; if (r) ctx.fillRect(bx - r, Y + 1 - r, r * 2 + 1, r + 1); else { ctx.fillRect(bx - 2, Y - 3 - (bt - 24) / 3, 1, 1); ctx.fillRect(bx + 2, Y - 2 - (bt - 24) / 3, 1, 1); } }
    if ((t + tx * 29) % 50 === 0) FX.add({ x: tx * TS + R.range(2, 14), y: ty * TS + 2, vx: R.range(-0.2, 0.2), vy: R.range(-0.9, -0.4), color: R.pick(['#ffb040', '#ff7020']), life: R.int(30, 60), size: 1, glow: true });
  }
}
function drawIceWaterTile(ctx, tx, ty, X, Y, surf) {
  const t = G.frame;
  ctx.fillStyle = 'rgba(120,190,240,0.42)'; ctx.fillRect(X, Y, TS, TS);
  ctx.fillStyle = 'rgba(200,236,255,0.18)'; for (let py = 2; py < TS; py += 5) ctx.fillRect(X + ((py * 7 + tx * 3) % 9), Y + py, 4, 1);
  if (surf) {
    // a crust of ice floes with icicles hanging from them into the water
    ctx.fillStyle = '#dff4ff'; ctx.fillRect(X, Y, TS, 2); ctx.fillStyle = '#ffffff'; for (let i = 0; i < TS; i += 3) if (nz(tx * TS + i, ty, 4) > 0.4) ctx.fillRect(X + i, Y - 1, 2, 1);
    ctx.fillStyle = '#7ab8e0'; if (tx % 3 === 1) ctx.fillRect(X + 6, Y, 1, 2);
    for (let i = 1; i < TS; i += 4) { const len = 2 + Math.floor(nz(tx * TS + i, ty, 9) * 5); ctx.fillStyle = '#c8ecff'; ctx.fillRect(X + i, Y + 2, 2, Math.max(1, len - 2)); ctx.fillStyle = '#ffffff'; ctx.fillRect(X + i, Y + 2, 1, len - 1); ctx.fillStyle = '#a8dcf8'; ctx.fillRect(X + i, Y + 2 + len - 1, 1, 1); }
    if ((t + tx * 31) % 70 < 2) FX.add({ x: tx * TS + R.range(2, 14), y: ty * TS - 1, vx: 0, vy: -0.25, color: '#e8f6ff', life: 40, size: 1 });
  }
}
