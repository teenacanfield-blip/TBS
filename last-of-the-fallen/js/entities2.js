// ===== World entities: chests, shrines, NPCs, portals, cages, arenas, bosses, creation altars =====
'use strict';
function near(p, e, dx = 18, dy = 24) { return Math.abs(p.cx - e.cx) < dx + e.w / 2 && Math.abs((p.y + p.h) - (e.y + e.h)) < dy; }

ENT.chest = class extends Ent {
  init() { this.hittable = true; this.interactable = true; this.on = this.flag(); this.prompt = 'Open'; this.openedAt = this.on ? -9999 : null; }
  update() { super.update(); if (this.on && this.openedAt === null) this.openedAt = this.t; const age = this.on ? this.t - this.openedAt : 0; if (this.on && age < 200 && this.t % 5 === 0) FX.mote(this.cx + R.range(-6, 6), this.y + 6, '#ffe090'); if (this.on) this.interactable = false; }
  hit() { this.open(); }
  interact() { this.open(); }
  open() {
    if (this.on) return;
    if (Net.isGuest) { Net.send({ k: 'entAct', uid: this.uid }); return; }
    this.on = true; this.setFlag(); Audio2.fx('chest'); FX.burst(this.cx, this.y, '#ffe8a0', 22, { up: true }); shake(2);
    const got = giveLoot(this.loot, this.cx, this.y - 4, true); UI.lootPop(got);
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.cx - cx - 10);
    if (!this.on) { const img = ITEM.chest0; ctx.drawImage(img, x, Math.round(this.y + 16 - cy - img.height)); }
    else {
      const age = this.t - this.openedAt, img = ITEM.chestOpen[Math.min(3, Math.floor(Math.max(0, age) / 4))], y = Math.round(this.y + 16 - cy - img.height);
      if (age < 200) { const k = 1 - age / 200; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * k; ctx.fillStyle = '#ffc860'; ctx.fillRect(x + 3, y + 4, 14, 14); ctx.globalAlpha = 0.25 * k; ctx.fillRect(x + 6, y - 10, 8, 16); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      if (age >= 200) ctx.globalAlpha = 0.72; ctx.drawImage(img, x, y); ctx.globalAlpha = 1;
    }
    if (this.big && !this.on) { const ky = Math.round(this.y + 16 - cy - ITEM.chest0.height); ctx.drawImage(ITEM.bosskey, x + 4, ky - 18 + Math.round(Math.sin(this.t / 15) * 2)); }
  }
  light() { if (!this.on) return { r: 22, color: '#ffe0a0', a: 0.35 }; const age = this.t - this.openedAt; return age < 200 ? { r: 46, color: '#ffc860', a: 0.9 * (1 - age / 200), dy: -4 } : null; }
};
ENT.shrine = class extends Ent {
  init() { this.interactable = true; this.prompt = 'Rest'; this.w = 24; this.x -= 4; }
  interact(p) {
    Audio2.fx('shrine'); FX.burst(this.cx, this.y, '#ffd890', 24, { up: true });
    for (const q of G.players) if (!q.remote) { q.hp = q.maxHp(); q.sitTimer = 60; if (q.fam && !q.fam.dead) q.fam.hp = q.fam.maxHp; }
    this.claim(true);
    if (G.room.kind === 'village') { if (!G.save.villagesFound.includes(G.room.villageIndex)) G.save.villagesFound.push(G.room.villageIndex); }
    saveGame(); G.respawnEnemies = true;
    UI.openPersonal(() => PANELS.rest(), { waitText: 'Resting...' });
  }
  isCheckpoint() { const cp = G.save.checkpoint; return cp && cp.room === G.room.id && Math.abs((cp.x || 0) - this.cx) < 4; }
  claim(quiet) {
    G.save.checkpoint = { room: G.room.id, x: this.cx, y: this.y + 16 }; G.save.resume = null;
    if (!quiet) { UI.toast('Checkpoint. You will return here if you fall.'); Audio2.fx('shrine', 0.5); FX.burst(this.cx, this.y - 14, '#ffd890', 16, { up: true }); saveGame(); }
  }
  update() { super.update(); if (!this.isCheckpoint() && G.players.some(p => !p.remote && !p.downed && Math.abs(p.cx - this.cx) < 20 && Math.abs(p.y + p.h - (this.y + 16)) < 20)) this.claim(false); }
  draw(ctx, cx, cy) { // an old stone lantern-post, worn and mossy; sits on the ground: base bottom = top of the floor tile
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), cp = this.isCheckpoint(), spr = shrineSprite(cp);
    ctx.drawImage(spr, x - 3, y - 32);
    const f = Math.floor(this.t / 6) % 3, fx = x + 9, fy = y - 31;
    ctx.fillStyle = cp ? '#ff8a30' : '#8a4a20'; ctx.fillRect(fx + 1, fy + 2 + (f === 1 ? 1 : 0), 4, 6); ctx.fillStyle = cp ? '#ffd870' : '#b07030'; ctx.fillRect(fx + 2, fy + 3 + (f === 2 ? 1 : 0), 2, 4); ctx.fillStyle = cp ? '#fff6d0' : '#d09050'; ctx.fillRect(fx + 2, fy + 5, 2, 2);
    if (cp) for (const [kx, ky] of [[1, 37], [25, 38]]) { ctx.fillStyle = (this.t + kx * 7) % 20 < 10 ? '#ffd870' : '#ffb040'; ctx.fillRect(x - 3 + kx, y - 32 + ky, 1, 2); } // candle stubs
    if (this.t % (cp ? 10 : 24) === 0) FX.ember(this.cx + R.range(-2, 2), this.y - 26);
  }
  light() { return { r: this.isCheckpoint() ? 80 : 54, color: '#ffc070', a: this.isCheckpoint() ? 1 : 0.7, flicker: 0.12, dy: -34 }; }
};
ENT.npc = class extends Ent {
  init() { this.interactable = true; this.prompt = this.role === 'tools' || this.role === 'armor' ? 'Trade' : this.role === 'keeper' ? 'Familiars' : this.role === 'ferry' ? 'Travel' : 'Talk'; this.face = this.face || 1; this.h = 18; this.y += 0; this.w = 12; this.x += 2; }
  interact() {
    const vi = shopTier();
    if (this.role === 'tools' || this.role === 'armor') UI.openShop(this.role, vi, this.name);
    else if (this.role === 'keeper') UI.openPersonal(() => PANELS.keeper({ name: this.name }), { waitText: 'Done here.' });
    else if (this.role === 'ferry') UI.open(PANELS.map()); // the ferry takes you anywhere on the map
    else if (this.role === 'elder') UI.talk(this.name, this.lines);
    else UI.talk(this.name, [R.pick(this.lines)]);
  }
  update() { super.update(); const p = G.players.find(q => !q.remote); if (p) this.face = p.cx < this.cx ? -1 : 1; }
  draw(ctx, cx, cy) {
    const set = wandererFrames(this.look); const fr = this.sit ? set.sit[0] : set.idle[Math.floor(this.t / 18) % 4];
    const x = Math.round(this.x + 6 - 18 - cx), y = Math.round(this.y + 16 - 33 - (this.raise || 0) - cy); // shopkeepers stand on a step behind their counter
    ctx.save(); if (this.face < 0) { ctx.translate(x * 2 + 36, 0); ctx.scale(-1, 1); } ctx.drawImage(fr.c, x, y); ctx.restore();
    const p = G.players.find(q => !q.remote); if (p && near(p, this, 40, 30)) drawText(ctx, this.name, Math.round(this.cx - cx), Math.round(this.y - cy) - 22, '#e8dcc0', { align: 'center', outline: OUTLINE });
  }
  light() { return { r: this.raise ? 70 : 34, color: this.raise ? '#ffd8a0' : LIGHT_COLORS[this.look.light], a: this.raise ? 0.95 : 0.55, dy: this.raise ? -6 : 4 }; }
};
ENT.portal = class extends Ent {
  init() { this.interactable = true; this.prompt = this.label || 'Enter'; this.h = (this.h || 2) * TS; this.y -= this.h - TS; }
  interact() { G.go(this.to, this.at); }
  draw(ctx, cx, cy) {
    const m = this.to.match(/^d(\d+)f0$/);
    if (m && G.save.cleared[+m[1]]) { const x = Math.round(this.cx - cx), y = Math.round(this.y - cy) - 34; drawText(ctx, '\u2605', x, y, '#ffe080', { align: 'center', outline: OUTLINE }); }
  }
};
ENT.lanternway = class extends ENT.portal {
  init() { super.init(); this.prompt = this.final ? 'Step into the light' : 'Return to the surface'; }
  interact() { if (this.final) G.ending(); else G.go(this.to, this.at); }
  draw(ctx, cx, cy) {
    const x = Math.round(this.cx - cx), y = Math.round(this.y + this.h - cy);
    for (let i = 0; i < 5; i++) { const r = 10 + i * 3 + Math.sin(this.t / 10 + i) * 2; ctx.globalAlpha = 0.12; ctx.fillStyle = '#ffe8b0'; ctx.fillRect(x - r / 2, y - 40 - i * 2, r, 40 + i * 2); }
    ctx.globalAlpha = 1; ctx.fillStyle = '#fff4d8'; ctx.fillRect(x - 3, y - 40, 6, 40);
    if (this.t % 3 === 0) FX.mote(this.cx + R.range(-8, 8), this.y + this.h - R.range(0, 30), '#fff0c0');
  }
  light() { return { r: 80, color: '#ffe8b0', a: 1, dy: 8 }; }
};
ENT.sign = class extends Ent {
  init() { this.interactable = true; this.prompt = 'Read'; }
  interact() { UI.talk(null, [this.text]); }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), stone = G.room.style === 'brick';
    if (stone) { ctx.fillStyle = OUTLINE; ctx.fillRect(x + 3, y + 2, 10, 14); ctx.fillStyle = '#5a5660'; ctx.fillRect(x + 4, y + 3, 8, 13); ctx.fillStyle = '#9a90b0'; for (let i = 0; i < 3; i++) ctx.fillRect(x + 5, y + 6 + i * 3, 6, 1); }
    else { ctx.fillStyle = OUTLINE; ctx.fillRect(x + 7, y + 6, 3, 10); ctx.fillRect(x + 1, y + 1, 15, 8); ctx.fillStyle = '#6a4a2e'; ctx.fillRect(x + 8, y + 7, 1, 9); ctx.fillStyle = '#8a6a42'; ctx.fillRect(x + 2, y + 2, 13, 6); ctx.fillStyle = '#4a3420'; ctx.fillRect(x + 4, y + 4, 9, 1); ctx.fillRect(x + 4, y + 6, 6, 1); }
  }
};
ENT.cage = class extends Ent {
  init() { this.hittable = true; this.hp = 3; this.w = 32; this.h = 32; this.y -= 16; this.x -= 8; this.on = this.flag(); this.shakeT = 0; }
  hit() {
    if (this.on) return; if (Net.isGuest) { Net.send({ k: 'entAct', uid: this.uid }); return; }
    this.hp--; this.shakeT = 10; Audio2.fx('clank'); FX.burst(this.cx, this.cy, '#c0c0c8', 6);
    if (this.hp <= 0) {
      this.on = true; this.setFlag(); Audio2.fx('levelup'); shake(4); FX.burst(this.cx, this.cy, FAMILIARS[this.fam].color, 30, { up: true });
      gainFamiliar(this.fam);
    }
  }
  update() { super.update(); if (this.shakeT > 0) this.shakeT--; }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx) + (this.shakeT > 0 ? R.int(-1, 1) : 0), y = Math.round(this.y - cy);
    if (!this.on) { const fr = familiarSprites(this.fam)[Math.floor(this.t / 12) % 2].c; ctx.drawImage(fr, x + 8, y + 12); }
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 2, y + 28, 28, 4); ctx.fillStyle = '#5a5050'; ctx.fillRect(x + 3, y + 29, 26, 2);
    if (this.on) { ctx.fillStyle = '#5a5050'; ctx.fillRect(x + 4, y + 26, 5, 2); ctx.fillRect(x + 20, y + 25, 6, 3); return; }
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 2, y + 2, 28, 3); ctx.fillStyle = '#6a6060'; ctx.fillRect(x + 3, y + 3, 26, 1);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = OUTLINE; ctx.fillRect(x + 3 + i * 5, y + 4, 2, 24); ctx.fillStyle = '#8a8080'; ctx.fillRect(x + 3 + i * 5, y + 4, 1, 24); }
    ctx.fillStyle = '#8a8080'; ctx.fillRect(x + 14, y - 4, 4, 6);
  }
  light() { return this.on ? null : { r: 30, color: FAMILIARS[this.fam].color, a: 0.5 }; }
};
ENT.arena = class extends Ent {
  init() { this.active = false; this.wave = 0; this.on = this.flag(); this.spawned = []; this.delay = 0; this.w = 16; }
  update() {
    super.update(); if (this.on || Net.isGuest) return;
    if (!this.active) {
      if (G.players.some(p => !p.downed && p.x > (this.x0 + 2) * TS && p.x < this.x1 * TS)) { this.active = true; this.wave = 0; this.delay = 40; Audio2.fx('roar', 0.5); UI.toast('The way shuts behind you!'); }
      return;
    }
    if (this.delay > 0) { if (--this.delay === 0) this.spawnWave(); return; }
    if (this.spawned.every(e => e.dead)) {
      if (this.wave < this.waves) this.delay = 50;
      else { this.active = false; this.on = true; this.setFlag(); Audio2.fx('solve'); UI.toast('Silence returns.'); }
    }
  }
  spawnWave() {
    this.wave++; this.spawned = [];
    const n = this.per + (this.wave - 1);
    for (let k = 0; k < n; k++) {
      const kind = R.pick(this.roster), fly = FLYERS.includes(kind);
      const x = lerp(this.x0 + 3, this.x1 - 3, (k + 0.5) / n) * TS, y = fly ? 7 * TS : 14 * TS;
      const e = spawnEnemy(kind, x, y, G.room.dIndex || 0); e.spawnFx = 30; this.spawned.push(e);
      FX.burst(x + 8, y + 8, '#c8a8ff', 16);
    }
  }
  netState() { return this.active ? 2 : this.on ? 1 : 0; } setNetState(v) { this.active = v === 2; this.on = v === 1; }
};
ENT.thorns = class extends Ent {
  init() { this.h = this.h * TS; this.interactable = true; this.prompt = 'Examine'; this.w = 16; }
  open() { return !!G.save.cleared[this.dIndex]; }
  solid() { return this.open() ? null : { x: this.x, y: this.y, w: 16, h: this.h, ent: this }; }
  interact() { if (!this.open()) UI.talk(null, ['Black thorns seal the way onward. They pulse in time with something deep within ' + DUNGEONS[this.dIndex].name + '.', 'Perhaps if its heart were stilled...']); }
  draw(ctx, cx, cy) {
    if (this.open()) return;
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), rng = new RNG(7);
    for (let i = 0; i < 26; i++) { const yy = y + rng.int(0, this.h), xx = x + rng.int(-4, 18); ctx.fillStyle = i % 3 ? '#1a0e18' : '#2e1a2a'; ctx.fillRect(xx, yy, rng.int(3, 8), 2); ctx.fillStyle = '#d8c8d0'; ctx.fillRect(xx + 1, yy - 1, 1, 1); }
    ctx.fillStyle = '#140a12'; ctx.fillRect(x + 4, y, 8, this.h);
    const pulse = (Math.sin(this.t / 20) + 1) / 2; ctx.fillStyle = rgba('#b060ff', 0.2 + pulse * 0.4); ctx.fillRect(x + 7, y + 4, 2, this.h - 8);
  }
};
ENT.bossfight = class extends Ent {
  init() {
    this.done = !!G.save.cleared[this.dIndex]; this.started = false;
    if (this.done) this.spawnExit();
  }
  spawnExit() {
    if (G.ents.some(e => e.type === 'lanternway')) return;
    const e = makeEnt({ type: 'lanternway', x: this.tx * TS, y: this.ty * TS, to: 'w' + this.dIndex, at: 'gate', final: this.dIndex === 19, h: 3 });
    e.init(); e._inited = true; G.ents.push(e); indexEnts();
  }
  update() {
    super.update(); if (this.done || this.started || Net.isGuest) return;
    if (G.players.some(p => !p.downed && p.x > this.trigger * TS)) { this.started = true; startBoss(this.boss, this.dIndex, this.tx * TS, this.ty * TS); }
  }
};
ENT.structure = class extends Ent {
  init() { this.spr = this.kind.startsWith('p_') ? propSprite(this.kind, G.room.region, this.variant || 0) : structureSprite(this.kind, G.room.region, this.variant || 0); }
  top() { return this.hang ? this.y : this.y + 16 - this.spr.c.height; }
  draw(ctx, cx, cy) { const c = this.spr.c; ctx.drawImage(c, Math.round(this.x + 8 - c.width / 2 - cx), Math.round(this.top() - cy)); }
  lights() { const c = this.spr.c; return this.spr.lights.map(([lx, ly]) => ({ x: this.x + 8 - c.width / 2 + lx, y: this.top() + ly, r: this.kind === 'bigtree' ? 46 : this.kind.startsWith('p_') ? 30 : 40, color: this.kind === 'gate' ? REGIONS[G.room.region].accent : this.kind === 'bigtree' ? REGIONS[G.room.region].accent : '#ffc878', a: this.kind === 'bigtree' ? 0.5 : 0.8, flicker: 0.08 })); }
};
const ALTAR_ICON = { name: '#e8dcc0', mirror: '#a8d8ff', path: '#ffb070', attrs: '#90e0a0', gifts: '#ffe080', nest: '#ff9fb8' };
ENT.altar = class extends Ent {
  init() { this.interactable = true; this.prompt = this.title; this.w = 24; this.x -= 4; }
  interact() { UI.openPersonal(() => PANELS['create_' + this.kind](), { waitText: 'Done here.' }); } // side by side in local co-op
  done() { return !!(G.save.creationDone && G.save.creationDone[this.kind]); }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), col = ALTAR_ICON[this.kind];
    ctx.fillStyle = OUTLINE; ctx.fillRect(x, y + 11, 24, 5); ctx.fillRect(x + 3, y + 1, 18, 11); ctx.fillStyle = '#3a3450'; ctx.fillRect(x + 1, y + 12, 22, 4); ctx.fillRect(x + 4, y + 2, 16, 10); ctx.fillStyle = '#5a5278'; ctx.fillRect(x + 1, y + 12, 22, 1); ctx.fillRect(x + 4, y + 2, 16, 2); ctx.fillStyle = '#2a2440'; ctx.fillRect(x + 7, y + 5, 10, 5); ctx.fillStyle = col; ctx.fillRect(x + 9, y + 7, 6, 1);
    const fy = y - 14 + Math.round(Math.sin(this.t / 25 + this.x) * 2);
    ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.moveTo(x + 12, fy - 6); ctx.lineTo(x + 18, fy + 3); ctx.lineTo(x + 12, fy + 12); ctx.lineTo(x + 6, fy + 3); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + 12, fy - 5); ctx.lineTo(x + 17, fy + 3); ctx.lineTo(x + 12, fy + 11); ctx.lineTo(x + 7, fy + 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x + 10, fy - 1, 2, 3); ctx.fillStyle = rgba(col, 0.5); for (let k = 0; k < 3; k++) { const a = this.t / 30 + k * 2.1; ctx.fillRect(Math.round(x + 12 + Math.cos(a) * 11), Math.round(fy + 3 + Math.sin(a) * 4), 1, 1); }
    if (this.done()) drawText(ctx, '\u2605', x + 12, y + 6, '#ffe080', { align: 'center' });
  }
  light() { return { r: 48, color: ALTAR_ICON[this.kind], a: this.done() ? 0.9 : 0.55, dy: -14 }; }
};
ENT.waking = class extends Ent {
  init() { this.interactable = true; this.prompt = 'Wake'; this.w = 32; this.h = 48; this.y -= 32; this.x -= 8; }
  interact() {
    const d = G.save.creationDone || {}; const miss = [];
    if (!d.name) miss.push('the Stone of Names'); if (!d.mirror) miss.push('the Mirror of Self'); if (!d.path) miss.push('the Altar of Paths');
    if (!d.gifts) miss.push('the Shrine of Gifts'); if (!d.nest) miss.push('the Familiar Nest');
    if (miss.length) { UI.talk(null, ['The gate will not open for one still unformed.', 'Visit ' + miss.join(', ') + '.']); return; }
    G.beginStory();
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.15; ctx.fillStyle = '#e8d8ff'; ctx.fillRect(x + 6 - i * 2, y - i * 3, 20 + i * 4, 48 + i * 3); }
    ctx.globalAlpha = 1; ctx.fillStyle = OUTLINE; ctx.fillRect(x, y - 6, 32, 54); ctx.fillStyle = '#2a2440'; ctx.fillRect(x + 2, y - 4, 28, 52);
    ctx.fillStyle = '#f4eeff'; ctx.fillRect(x + 6, y + 2, 20, 46); ctx.fillStyle = '#d8c8ff'; ctx.fillRect(x + 8, y + 4, 16, 44);
    if (this.t % 4 === 0) FX.mote(this.cx + R.range(-10, 10), this.y + 48 - R.range(0, 40), '#e8d8ff');
  }
  light() { return { r: 90, color: '#e8d8ff', a: 1 }; }
};

// ---------- runtime pickups ----------
class Pickup {
  constructor(kind, x, y, value) { this.kind = kind; this.x = x; this.y = y; this.w = 7; this.h = 8; this.vx = R.range(-1.6, 1.6); this.vy = R.range(-4, -2); this.value = value; this.t = 0; this.dead = false; }
  update() {
    if (this.float) { this.t++; for (const p of G.players) if (!p.remote && !p.downed && dist(p.cx, p.cy, this.x, this.y) < 15) { this.collect(p); break; } return; }
    this.t++; let tgt = null, bd = 70;
    for (const p of G.players) if (!p.remote && !p.downed) { const d = dist(p.cx, p.cy, this.x, this.y); if (d < bd) { bd = d; tgt = p; } }
    if (tgt && this.t > 20) { const a = Math.atan2(tgt.cy - this.y, tgt.cx - this.x); this.vx += Math.cos(a) * 0.5; this.vy += Math.sin(a) * 0.5; this.vx *= 0.9; this.vy *= 0.9; this.x += this.vx; this.y += this.vy; if (bd < 10) this.collect(tgt); }
    else { this.vy = Math.min(this.vy + 0.25, 4); const b = { x: this.x - 3, y: this.y - 4, w: 7, h: 8, vx: this.vx, vy: this.vy }; moveBody(b, this.vx, this.vy); if (b.onGround) { this.vx *= 0.8; b.vy = this.vy > 1.5 ? -this.vy * 0.4 : 0; } this.x = b.x + 3; this.y = b.y + 4; this.vy = b.vy; this.vx = b.hitX ? -this.vx : this.vx; }
    if (this.t > 1800) this.dead = true;
  }
  collect(p) {
    this.dead = true;
    if (this.kind === 'glimmer') { giveGlimmer(this.value); Audio2.fx('coin', 0.7); FX.text(this.x, this.y - 6, '+' + this.value, '#9fe0ff'); }
    else if (this.kind === 'heart') { p.heal(this.value); Audio2.fx('heal', 0.6); }
    else if (this.kind === 'gleam') { giveGlimmer(this.value); Audio2.fx('gleam'); FX.burst(this.x, this.y, '#ffe090', 10, { up: true }); FX.text(this.x, this.y - 8, '+' + this.value, '#ffe090'); }
  }
  draw(ctx, cx, cy) {
    if (this.float) { const x = Math.round(this.x - cx), y = Math.round(this.y - cy + Math.sin(this.t / 14 + this.x) * 2), tw = (this.t >> 3) % 2;
      ctx.fillStyle = '#ffcf60'; ctx.fillRect(x - 3 - tw, y, 7 + tw * 2, 1); ctx.fillRect(x, y - 3 - tw, 1, 7 + tw * 2); ctx.fillStyle = '#fff6d0'; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1); return; }
    const img = this.kind === 'heart' ? ITEM.heart : ITEM.glimmer; if (this.t > 1600 && this.t % 8 < 4) return; ctx.drawImage(img, Math.round(this.x - img.width / 2 - cx), Math.round(this.y - img.height / 2 - cy)); }
}

// the shrine's stone, drawn once: dark weathered rock, cracks, chips, moss and lichen, carved runes that glow when it is your checkpoint
const _shrineSpr = {};
function shrineSprite(lit) {
  if (_shrineSpr[lit]) return _shrineSpr[lit];
  const W = 30, H = 48, g = new PG(W, H), rng = new RNG('shrine-stone');
  const stoneAt = (x, y, lo, hi) => { const n = nz(x, y, 7) * 0.6 + nz(x >> 1, y >> 1, 3) * 0.4; return mix(lo, hi, n); };
  const block = (x0, y0, w, h, lo, hi) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { let c = stoneAt(x, y, lo, hi); if (y === y0) c = shade(c, 0.12); if (x === x0) c = shade(c, 0.06); if (x === x0 + w - 1) c = shade(c, -0.25); g.set(x, y, c); } };
  block(1, 41, 28, 7, '#24201d', '#3a3430'); block(4, 37, 22, 4, '#26221f', '#3e3834');
  for (let y = 14; y < 37; y++) { const t = y < 18 ? 1 : 0; for (let x = 9 + t; x < 21 - t; x++) { let c = stoneAt(x, y, '#2a2623', '#46403a'); if (x === 9 + t) c = shade(c, 0.1); if (x >= 19 - t) c = shade(c, -0.3); g.set(x, y, c); } }
  block(6, 10, 18, 4, '#2c2825', '#48423c'); g.rect(7, 9, 16, 1, '#3a3430');
  // iron cage for the flame, rust streaks running down the stone
  g.rect(9, 0, 12, 1, '#1e1a18'); g.rect(10, 1, 1, 9, '#2a2420'); g.rect(19, 1, 1, 9, '#2a2420'); g.rect(14, 1, 1, 2, '#2a2420'); g.rect(9, 9, 12, 1, '#1e1a18'); g.set(10, 4, '#6a3a20'); g.set(19, 6, '#6a3a20');
  for (const rx of [11, 18]) for (let y = 14; y < 14 + rng.int(4, 9); y++) if (rng.chance(0.7)) g.set(rx, y, mix(g.get(rx, y) || '#2a2623', '#6a3a20', 0.45));
  // cracks
  for (const [sx, sy, n] of [[13, 16, 10], [17, 27, 7], [6, 42, 5], [22, 38, 3]]) { let x = sx, y = sy; for (let k = 0; k < n; k++) { g.set(x, y, '#141210'); if (rng.chance(0.4)) g.set(x + 1, y, '#1c1916'); x += rng.int(-1, 1); y++; } }
  // chipped corners
  for (const [x, y] of [[1, 41], [28, 41], [4, 37], [25, 37], [6, 10], [23, 10], [9, 14], [20, 36], [1, 47]]) g.d[y * W + x] = null;
  // carved runes down the pillar
  const rune = lit ? '#ffd870' : '#55504a', runeDk = lit ? '#c89040' : '#1e1b18';
  for (const [rx, ry, kind] of [[12, 19, 0], [15, 23, 1], [12, 28, 2], [15, 32, 0]]) { if (kind === 0) { g.rect(rx, ry, 1, 3, rune); g.rect(rx + 1, ry + 1, 2, 1, rune); } if (kind === 1) { g.rect(rx, ry, 3, 1, rune); g.rect(rx + 1, ry + 1, 1, 2, rune); } if (kind === 2) { g.set(rx, ry, rune); g.set(rx + 1, ry + 1, rune); g.set(rx + 2, ry + 2, rune); g.set(rx + 2, ry, rune); g.set(rx, ry + 2, rune); } g.set(rx + 1, ry + 3, runeDk); }
  // moss on every ledge, lichen spots, grime at the foot
  for (let x = 1; x < 29; x++) { if (rng.chance(0.55)) g.set(x, 41, rng.chance(0.5) ? '#3a4a2a' : '#2e3e22'); if (rng.chance(0.25)) g.set(x, 42, '#2e3e22'); }
  for (let x = 4; x < 26; x++) if (rng.chance(0.5)) g.set(x, 37, rng.chance(0.5) ? '#3a4a2a' : '#4a5a32');
  for (let x = 6; x < 24; x++) if (rng.chance(0.4)) g.set(x, 10, '#3a4a2a');
  for (let k = 0; k < 9; k++) { const x = rng.int(9, 20), y = rng.int(15, 35); g.set(x, y, '#6a6a4a'); if (rng.chance(0.5)) g.set(x + 1, y, '#5a5a3e'); }
  for (let k = 0; k < 6; k++) { const x = rng.int(10, 19); g.set(x, 36 - rng.int(0, 2), '#3a4a2a'); }
  for (let x = 1; x < 29; x++) if (rng.chance(0.5)) g.set(x, 47, '#161412');
  // offerings: melted candle stubs and a little cairn of pebbles
  for (const cx0 of [1, 25]) { g.rect(cx0, 39, 2, 2, '#c8c0a8'); g.set(cx0, 41, '#a8a088'); }
  g.rect(21, 38, 3, 2, '#5a5650'); g.set(22, 37, '#6a6660');
  g.outline(OUTLINE);
  return (_shrineSpr[lit] = g.toCanvas());
}
