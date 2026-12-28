// ===== Enemies, projectiles, familiars =====
'use strict';
const EN_STATS = {
  mossling: { w: 14, h: 10, hp: 12, dmg: 3, xp: 4, sp: 0.5 }, sporefly: { w: 12, h: 12, hp: 8, dmg: 3, xp: 4, sp: 0.7, fly: 1 },
  shellback: { w: 20, h: 12, hp: 22, dmg: 4, xp: 7, sp: 0.6 }, thornling: { w: 14, h: 16, hp: 16, dmg: 3, xp: 6, sp: 0 },
  wisp: { w: 12, h: 16, hp: 14, dmg: 3, xp: 6, sp: 0.5, fly: 1 }, husk: { w: 14, h: 24, hp: 30, dmg: 5, xp: 10, sp: 0.7 },
  imp: { w: 12, h: 12, hp: 14, dmg: 4, xp: 6, sp: 1.6 }, bat: { w: 16, h: 10, hp: 12, dmg: 3, xp: 5, sp: 1.4, fly: 1 },
  shade: { w: 14, h: 22, hp: 28, dmg: 6, xp: 12, sp: 1.2, fly: 1 }
};
let enemyUid = 1;
class Enemy {
  constructor(kind, x, y, lvl) {
    const S = EN_STATS[kind]; this.kind = kind; this.w = S.w; this.h = S.h; this.x = x + 8 - S.w / 2; this.y = y + 16 - S.h; this.vx = 0; this.vy = 0;
    this.lvl = lvl; this.maxHp = Math.max(1, Math.round(S.hp * (1 + lvl * 0.55) * DIFF().ehp)); this.hp = this.maxHp; this.dmg = Math.round(S.dmg + lvl * 2.2); this.xp = Math.round(S.xp * (1 + lvl * 0.6));
    this.sp = S.sp; this.flying = !!S.fly; this.face = R.chance(0.5) ? 1 : -1; this.state = 'idle'; this.timer = R.int(0, 60); this.t = R.int(0, 100); this.flash = 0; this.stun = 0;
    this.homeX = this.x; this.homeY = this.y; this.dead = false; this.uid = enemyUid++; this.aggro = 0; this.spawnFx = 0; this.frame = 0;
  }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
  target() {
    let best = null, bd = 1e9;
    for (const p of G.players) if (!p.downed && p.pearlT <= 0) { const d = dist(p.cx, p.cy, this.cx, this.cy); if (d < bd) { bd = d; best = p; } }
    return best ? { p: best, d: bd } : null;
  }
  update() {
    this.t++; if (this.flash > 0) this.flash--; if (this.spawnFx > 0) { this.spawnFx--; return; }
    if (this.stun > 0) { this.stun--; this.vx *= 0.85; if (this.flying) this.vy *= 0.85; else this.vy = Math.min(this.vy + GRAV, MAXFALL); moveBody(this, this.vx, this.vy); return; }
    const T = this.target(); const ai = AI[this.kind]; if (ai) ai(this, T);
    if (this.chill > 0) { this.chill--; this.vx *= 0.6; }
    if (!this.flying) { this.vy = Math.min(this.vy + GRAV, MAXFALL); }
    moveBody(this, this.vx, this.vy);
    if (this.y > G.room.h * TS + 40) this.dead = true;
    // contact damage
    for (const p of G.players) if (!p.remote && !p.downed && overlap(p, this.hurtbox ? this.hurtbox() : this)) p.hurt(this.dmg, this.cx);
    if (this.atkBox) { const b = this.atkBox; for (const p of G.players) if (!p.remote && !p.downed && overlap(p, b)) p.hurt(Math.round(this.dmg * 1.3), this.cx); }
  }
  ledgeAhead() { const fx = this.face > 0 ? this.x + this.w + 2 : this.x - 2; return !solidAtPx(fx, this.y + this.h + 4) && tileAt(Math.floor(fx / TS), Math.floor((this.y + this.h + 4) / TS)) !== T_ONEWAY; }
  patrol(sp) { this.vx = this.face * sp; if (this.hitX || (this.onGround && this.ledgeAhead())) { this.face *= -1; this.vx = 0; } }
  sprites() { return enemySprites(this.kind, G.room.region); }
  draw(ctx, cx, cy) {
    const set = this.sprites(); let f = this.frame % set.length; const fr = set[f];
    const img = this.flash > 0 ? fr.flash : fr.c, x = Math.round(this.cx - img.width / 2 - cx), y = Math.round(this.y + this.h - img.height - cy + (this.flying ? (img.height - this.h) / 2 : 0));
    if (this.spawnFx > 0) ctx.globalAlpha = 1 - this.spawnFx / 30;
    ctx.save(); if (this.face < 0) { ctx.translate(x * 2 + img.width, 0); ctx.scale(-1, 1); } ctx.drawImage(img, x, y); ctx.restore(); ctx.globalAlpha = 1;
    if (this.hp < this.maxHp && this.hp > 0) { const w = Math.max(10, this.w); ctx.fillStyle = OUTLINE; ctx.fillRect(Math.round(this.cx - w / 2 - cx), Math.round(this.y - 6 - cy), w, 3); ctx.fillStyle = '#e05060'; ctx.fillRect(Math.round(this.cx - w / 2 - cx) + 1, Math.round(this.y - 5 - cy), Math.round((w - 2) * this.hp / this.maxHp), 1); }
  }
  light() { return this.kind === 'wisp' ? { r: 34, color: REGIONS[G.room.region].glow, a: 0.6 } : this.kind === 'imp' ? { r: 28, color: '#ff8040', a: 0.5 } : this.kind === 'sporefly' ? { r: 16, color: REGIONS[G.room.region].glow, a: 0.3 } : null; }
  snap() { return [this.uid, this.kind, Math.round(this.x), Math.round(this.y), this.face, this.hp, this.maxHp, this.frame, this.flash > 0 ? 1 : 0]; }
}
const AI = {
  mossling(e) { e.patrol(e.sp); e.frame = Math.floor(e.t / 10) % 4; },
  sporefly(e, T) {
    e.frame = Math.floor(e.t / 6) % 2;
    if (T && T.d < 140) { const a = Math.atan2(T.p.cy - e.cy, T.p.cx - e.cx); e.vx = approach(e.vx, Math.cos(a) * e.sp, 0.05); e.vy = approach(e.vy, Math.sin(a) * e.sp + Math.sin(e.t / 15) * 0.3, 0.05); e.face = sign(e.vx) || e.face; }
    else { e.vx = approach(e.vx, Math.sin(e.t / 80) * 0.4, 0.02); e.vy = approach(e.vy, Math.sin(e.t / 25) * 0.4, 0.03); }
  },
  shellback(e, T) {
    e.atkBox = null;
    if (e.state === 'idle') { e.patrol(e.sp); e.frame = Math.floor(e.t / 8) % 4; if (T && Math.abs(T.p.cy - e.cy) < 24 && Math.abs(T.p.cx - e.cx) < 150 && sign(T.p.cx - e.cx) === e.face) { e.state = 'wind'; e.timer = 30; e.vx = 0; } }
    else if (e.state === 'wind') { e.frame = 4; e.vx = 0; if (--e.timer <= 0) { e.state = 'charge'; e.timer = 80; Audio2.fx('dash', 0.5); } }
    else if (e.state === 'charge') { e.frame = Math.floor(e.t / 3) % 4; e.vx = e.face * (3.4 + e.lvl * 0.05); if (e.t % 4 === 0) FX.dust(e.cx, e.y + e.h, 1); if (e.hitX || e.ledgeAhead() || --e.timer <= 0) { e.state = 'idle'; e.stun = e.hitX ? 50 : 10; if (e.hitX) { shake(2); Audio2.fx('land'); } e.face *= -1; } }
  },
  thornling(e, T) {
    e.vx = 0; e.frame = e.timer > 100 ? 2 : Math.floor(e.t / 30) % 2;
    if (T) e.face = sign(T.p.cx - e.cx) || 1;
    if (T && T.d < 220 && ++e.timer > 120) { e.timer = 0; const dx = T.p.cx - e.cx; const n = e.lvl > 8 ? 3 : 1;
      for (let k = 0; k < n; k++) G.shots.push(new Shot(e.cx + e.face * 6, e.y + 4, clamp(dx / 50, -3.2, 3.2) + (k - (n - 1) / 2) * 0.7, -4.4, { owner: null, dmg: e.dmg, color: '#e8dcc0', r: 3, life: 140, grav: 0.18, kind: 'thorn' }));
      Audio2.fx('shoot', 0.6); }
  },
  wisp(e, T) {
    e.frame = Math.floor(e.t / 7) % 4;
    e.vx = (e.homeX + Math.sin(e.t / 60) * 24 - e.x) * 0.03; e.vy = (e.homeY + Math.sin(e.t / 37) * 10 - e.y) * 0.03;
    if (T) e.face = sign(T.p.cx - e.cx) || 1;
    if (T && T.d < 200 && lineClear(e.cx, e.cy, T.p.cx, T.p.cy) && ++e.timer > 150) { e.timer = 0; const a = Math.atan2(T.p.cy - e.cy, T.p.cx - e.cx), s = 1.6 + e.lvl * 0.04;
      G.shots.push(new Shot(e.cx, e.cy, Math.cos(a) * s, Math.sin(a) * s, { owner: null, dmg: e.dmg, color: REGIONS[G.room.region].glow, r: 4, life: 200, kind: 'orb' })); Audio2.fx('shoot', 0.5); }
  },
  husk(e, T) {
    e.atkBox = null;
    if (e.state === 'idle') { e.patrol(e.sp); e.frame = Math.floor(e.t / 10) % 4; if (T && T.d < 70 && Math.abs(T.p.cy - e.cy) < 30) { e.face = sign(T.p.cx - e.cx) || 1; e.state = 'wind'; e.timer = 26; } }
    else if (e.state === 'wind') { e.vx = 0; e.frame = 0; if (--e.timer <= 0) { e.state = 'lunge'; e.timer = 16; Audio2.fx('swing'); } }
    else if (e.state === 'lunge') { e.frame = 4; e.vx = e.face * 4; e.atkBox = { x: e.face > 0 ? e.x + e.w : e.x - 16, y: e.y + 8, w: 16, h: 8 }; if (--e.timer <= 0) { e.state = 'rest'; e.timer = 40; } }
    else { e.vx *= 0.8; e.frame = 0; if (--e.timer <= 0) e.state = 'idle'; }
  },
  imp(e, T) {
    e.frame = e.onGround ? 0 : 1;
    if (e.onGround) { e.vx *= 0.7; if (++e.timer > 50) { e.timer = 0; if (T && T.d < 200) e.face = sign(T.p.cx - e.cx) || 1; e.vx = e.face * e.sp * 1.5; e.vy = -5.2; } }
    if (e.t % 6 === 0) FX.ember(e.cx, e.y + 2);
  },
  bat(e, T) {
    e.frame = Math.floor(e.t / 5) % 3;
    if (T && T.d < 160) { e.state = 'swoop'; }
    if (e.state === 'swoop' && T) { const a = Math.atan2(T.p.cy - 10 - e.cy, T.p.cx - e.cx); e.vx = approach(e.vx, Math.cos(a) * e.sp, 0.08); e.vy = approach(e.vy, Math.sin(a) * e.sp + Math.sin(e.t / 8) * 1.2, 0.1); e.face = sign(e.vx) || e.face; }
    else { e.vx = (e.homeX - e.x) * 0.02; e.vy = (e.homeY - e.y) * 0.02 + Math.sin(e.t / 20) * 0.2; }
  },
  shade(e, T) {
    e.frame = Math.floor(e.t / 8) % 4; e.atkBox = null;
    if (e.state === 'idle') { e.vx = Math.sin(e.t / 50) * 0.4; e.vy = Math.sin(e.t / 30) * 0.3; if (T && T.d < 180 && ++e.timer > 90) { e.timer = 0; e.state = 'blink'; e.bt = 20; FX.burst(e.cx, e.cy, '#6a50b0', 12); } }
    else if (e.state === 'blink') { if (--e.bt <= 0 && T) { const s = R.chance(0.5) ? 1 : -1; const nx = T.p.cx + s * 50; if (!rectSolid(nx - e.w / 2, T.p.y - 8, e.w, e.h)) { e.x = nx - e.w / 2; e.y = T.p.y - 8; } e.face = -s; e.state = 'strike'; e.timer = 24; FX.burst(e.cx, e.cy, '#6a50b0', 12); } }
    else if (e.state === 'strike') { e.vx = e.timer > 12 ? 0 : e.face * 4; e.vy = 0; if (e.timer <= 12) e.atkBox = { x: e.x - 4, y: e.y + 4, w: e.w + 8, h: 14 }; if (--e.timer <= 0) e.state = 'idle'; }
  }
};
function spawnEnemy(kind, x, y, lvl) { const e = new Enemy(kind, x, y, lvl); G.enemies.push(e); return e; }
const COMBO_WORDS = ['NICE!', 'GREAT!', 'FIERCE!', 'BRUTAL!', 'RELENTLESS!', 'UNSTOPPABLE!'];
function registerCombo(p) {
  p.combo = (p.combo || 0) + 1; p.comboT = 150;
  if (p.combo % 5 === 0) { const n = p.combo / 5; UI.pop(COMBO_WORDS[Math.min(COMBO_WORDS.length - 1, n - 1)]); Audio2.fx('solve', 0.5); if (!Net.isGuest) for (let i = 0; i < Math.min(6, n + 1); i++) G.pickups.push(new Pickup('glimmer', p.cx, p.y, 1 + Math.floor((G.room.dIndex || 0) / 2))); }
}
function hitEnemy(e, d, kb, crit, src) {
  if (e.isBoss && e.st === 'intro') return;
  if (src && src.char && !src.remote) registerCombo(src);
  FX.burst(e.cx, e.cy, crit ? '#ffe080' : '#ffffff', crit ? 10 : 6); FX.text(e.cx, e.y - 4, (crit ? d + '!' : '' + d), crit ? '#ffe080' : '#ffffff');
  Audio2.fx(crit ? 'crit' : 'hit'); shake(crit ? 3 : 1);
  if (Net.isGuest) { e.flash = 6; Net.send({ k: 'hitE', uid: e.uid, d, kb, c: crit ? 1 : 0 }); return; }
  applyEnemyDamage(e, d, kb);
}
function applyEnemyDamage(e, d, kb) {
  if (e.dead) return;
  if (e.isBoss) { e.onHit(d); return; }
  e.hp -= d; e.flash = 6;
  const res = e.kind === 'husk' || e.kind === 'shellback' ? 0.5 : 1;
  if (e.flying) { e.vx = kb[0] * 3 * res; e.vy = kb[1] * 3 * res - (kb[1] ? 0 : 0.5); } else { e.vx = kb[0] * 3.2 * res; if (kb[1] < 0) e.vy = -3; }
  e.stun = 8; e.state = e.state === 'charge' ? 'idle' : e.state;
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  G.hitstop = Math.max(G.hitstop, 4); FX.ring(e.cx, e.cy, '#fff4d8', 18); FX.text(e.cx, e.y - 12, '+' + e.xp + ' xp', '#c8b0ff');
  e.dead = true; if (!e.isBoss && G.save.run && G.room && G.room.dIndex === G.save.run.d) G.save.run.kills++; Audio2.fx('kill'); FX.burst(e.cx, e.cy, REGIONS[G.room.region].glow, 18); FX.burst(e.cx, e.cy, '#2a2430', 10, { grav: 0.2 }); shake(2);
  const fortune = Math.max(...G.players.filter(p => !p.remote).map(p => 1 + p.stat('for') * 0.05 + (p.has('greed') ? 0.35 : 0)));
  const n = 1 + R.int(0, 2), v = Math.max(1, Math.round((1 + e.lvl * 0.7) * fortune));
  for (let i = 0; i < n; i++) G.pickups.push(new Pickup('glimmer', e.cx, e.cy, v));
  if (R.chance(0.1)) G.pickups.push(new Pickup('heart', e.cx, e.cy, 3 + e.lvl));
  for (const p of G.players) if (!p.remote) p.gainXp(e.xp);
  if (Net.isHost) Net.send({ k: 'reward', xp: e.xp, gl: n * v });
}
function hitEntity(ent, src) { if (Net.isGuest) { Net.send({ k: 'hitEnt', uid: ent.uid }); FX.burst(ent.cx, ent.cy, '#ffffff', 4); return; } ent.hit(src); }

// ---------- projectiles ----------
class Shot {
  constructor(x, y, vx, vy, o) { this.x = x; this.y = y; this.vx = vx; this.vy = vy; Object.assign(this, o); this.t = 0; this.dead = false; this.r = this.r || 3; this.hit = new Set(); }
  update() {
    this.t++; if (this.grav) this.vy += this.grav; this.x += this.vx; this.y += this.vy;
    if (this.t > this.life) return this.pop();
    if (this.kind !== 'orb' || this.t > 4) if (solidAtPx(this.x, this.y)) return this.pop();
    if (this.owner) { // friendly
      for (const e of G.enemies) if (!e.dead && !this.hit.has(e) && overlap({ x: this.x - this.r, y: this.y - this.r, w: this.r * 2, h: this.r * 2 }, e.hurtbox ? e.hurtbox() : e)) {
        this.hit.add(e); hitEnemy(e, this.dmg, [sign(this.vx), 0], false, this.owner); if (this.kind !== 'pierce') return this.pop();
      }
      for (const en of G.ents) if (en.hittable && (this.kind === 'bolt') && overlap({ x: this.x - 2, y: this.y - 2, w: 4, h: 4 }, en)) { hitEntity(en, this.owner); return this.pop(); }
    } else {
      for (const p of G.players) if (!p.remote && !p.downed && overlap({ x: this.x - this.r + 1, y: this.y - this.r + 1, w: this.r * 2 - 2, h: this.r * 2 - 2 }, p)) { p.hurt(this.dmg, this.x); return this.pop(); }
      for (const p of G.players) if (p.fam && !p.fam.dead && (p.fam.type === 'shell' || p.fam.type === 'cairn') && dist(p.fam.x, p.fam.y, this.x, this.y) < 22 && p.fam.blockCd <= 0) { p.fam.blockCd = 90; FX.burst(this.x, this.y, '#c8e0b0', 8); Audio2.fx('clank', 0.6); return this.pop(); }
      for (const p of G.players) if (p.fam && !p.fam.dead && dist(p.fam.x, p.fam.y, this.x, this.y) < 6) { p.fam.hurt(this.dmg); return this.pop(); }
    }
    if (this.t % 2 === 0) FX.trail(this.x, this.y, this.color);
  }
  pop() {
    this.dead = true; FX.burst(this.x, this.y, this.color, 6);
    if (this.kind === 'flask') { Audio2.fx('boom'); shake(4); FX.ring(this.x, this.y, '#ff9040', 40); for (const e of G.enemies) if (!e.dead && dist(e.cx, e.cy, this.x, this.y) < 44) hitEnemy(e, this.dmg, [sign(e.cx - this.x), -1], false, this.owner); }
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), r = this.r;
    if (this.kind === 'thorn') { ctx.fillStyle = OUTLINE; ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = this.color; ctx.fillRect(x - 1, y - 1, 3, 3); return; }
    ctx.fillStyle = rgba(this.color, 0.35); ctx.fillRect(x - r - 1, y - r + 1, r * 2 + 2, r * 2 - 2); ctx.fillRect(x - r + 1, y - r - 1, r * 2 - 2, r * 2 + 2);
    ctx.fillStyle = this.color; ctx.fillRect(x - r + 1, y - r + 1, r * 2 - 2, r * 2 - 2); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2);
  }
  light() { return { r: this.kind === 'thorn' ? 0 : 24, color: this.color, a: 0.6 }; }
}

// ---------- familiars ----------
class Familiar {
  constructor(type, owner) {
    this.type = type; this.owner = owner; this.x = owner.cx - owner.face * 14; this.y = owner.y - 6; this.t = 0; this.face = 1; this.cd = 60; this.blockCd = 0;
    this.maxHp = Math.round((12 + owner.char.level * 2) * (owner.has('beastbond') ? 1.5 : 1)); this.hp = owner.char.famHp && owner.char.famHp[type] ? Math.min(this.maxHp, owner.char.famHp[type]) : this.maxHp;
    this.dead = false; this.mode = 'follow'; this.tgt = null; this.hurtT = 0;
  }
  update() {
    this.t++; if (this.cd > 0) this.cd--; if (this.blockCd > 0) this.blockCd--; if (this.hurtT > 0) this.hurtT--;
    if (this.dead) return; const o = this.owner;
    if (this.mode === 'follow') {
      const tx = o.cx - o.face * 16, ty = o.y - 8 + Math.sin(this.t / 18) * 3;
      this.x = lerp(this.x, tx, 0.08); this.y = lerp(this.y, ty, 0.08); this.face = o.face;
      if (this.cd <= 0) {
        let best = null, bd = 110; for (const e of G.enemies) if (!e.dead && e.spawnFx <= 0) { const d = dist(e.cx, e.cy, this.x, this.y); if (d < bd) { bd = d; best = e; } }
        if (best) this.attack(best);
      }
    } else if (this.mode === 'pounce') {
      const e = this.tgt; if (!e || e.dead) { this.mode = 'follow'; return; }
      this.x = lerp(this.x, e.cx, 0.2); this.y = lerp(this.y, e.cy, 0.2); this.face = sign(e.cx - this.x) || 1;
      if (dist(this.x, this.y, e.cx, e.cy) < 8) {
        const dmg = Math.round((3 + this.owner.char.level * 0.8) * (this.owner.has('beastbond') ? 1.5 : 1));
        hitEnemy(e, dmg, [this.face, 0], false, this.owner); if (this.type === 'wisp' || this.type === 'weaver') e.chill = 90;
        if (!e.isBoss && R.chance(0.35)) this.hurt(Math.max(1, Math.round(e.dmg * 0.6)));
        this.mode = 'follow'; this.cd = 100;
      }
    }
  }
  attack(e) {
    const dmg = Math.round((2 + this.owner.char.level * 0.6) * (this.owner.has('beastbond') ? 1.5 : 1));
    if (['moth', 'phoenix', 'sprout', 'frog', 'hollow', 'lamprey', 'skull', 'jelly'].includes(this.type)) {
      const a = Math.atan2(e.cy - this.y, e.cx - this.x); G.shots.push(new Shot(this.x, this.y, Math.cos(a) * 3.5, Math.sin(a) * 3.5, { owner: this.owner, dmg, color: FAMILIARS[this.type].color, r: 2, life: 60, kind: 'mote' })); this.cd = 70; Audio2.fx('pet', 0.5);
    } else if (this.type === 'drake') {
      for (let k = -1; k <= 1; k++) { const a = Math.atan2(e.cy - this.y, e.cx - this.x) + k * 0.2; G.shots.push(new Shot(this.x, this.y, Math.cos(a) * 3, Math.sin(a) * 3, { owner: this.owner, dmg: Math.round(dmg * 1.2), color: '#ff8040', r: 3, life: 30, kind: 'fire' })); }
      this.cd = 90; Audio2.fx('fire', 0.5);
    } else if (this.type === 'shell' || this.type === 'cairn') { this.cd = 30; }
    else { this.mode = 'pounce'; this.tgt = e; Audio2.fx('pet', 0.6); }
  }
  hurt(d) {
    if (this.dead || this.hurtT > 0) return; this.hp -= d; this.hurtT = 30; FX.text(this.x, this.y - 6, '-' + d, '#ffb0b0');
    if (this.hp <= 0) {
      this.dead = true; this.hp = 0; Audio2.fx('petdie'); FX.burst(this.x, this.y, FAMILIARS[this.type].color, 20, { up: true });
      this.owner.char.famDead[this.type] = true;
      UI.toast(FAMILIARS[this.type].name + ' fades back into the dark. It will return when a dungeon is cleared.');
    }
  }
  draw(ctx, cx, cy) {
    if (this.dead) return; if (this.hurtT > 0 && this.t % 6 < 3) return;
    const fr = familiarSprites(this.type)[Math.floor(this.t / 9) % 3].c, x = Math.round(this.x - 9 - cx), y = Math.round(this.y - 10 - cy);
    if (this.t % 7 === 0) FX.add({ x: this.x + R.range(-3, 3), y: this.y + 6, vx: -this.face * 0.2, vy: 0.15, color: FAMILIARS[this.type].color, life: 26, alpha: 0.35, drag: 0.97 });
    ctx.save(); if (this.face < 0) { ctx.translate(x * 2 + 18, 0); ctx.scale(-1, 1); }
    ctx.globalAlpha = 0.78 + Math.sin(this.t / 11) * 0.12; ctx.drawImage(fr, x, y);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.16; ctx.drawImage(fr, x, y - 1); ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  light() { return this.dead ? null : { r: this.type === 'moth' ? 56 : 24, color: FAMILIARS[this.type].color, a: this.type === 'moth' ? 0.6 : 0.32 }; }
}
function drawRemoteFam(ctx, s, cx, cy) { if (!s) return; const fr = familiarSprites(s[0])[Math.floor(G.frame / 9) % 3].c; const x = s[1] - 9 - cx, y = s[2] - 10 - cy; ctx.save(); if (s[3] < 0) { ctx.translate(x * 2 + 18, 0); ctx.scale(-1, 1); } ctx.globalAlpha = 0.8; ctx.drawImage(fr, x, y); ctx.restore(); ctx.globalAlpha = 1; }
function attachFamiliar(p) {
  const c = p.char; p.fam = null;
  if (c.activeFam && !c.famDead[c.activeFam]) p.fam = new Familiar(c.activeFam, p);
}
function gainFamiliar(type) {
  const c = G.save; if (!c.familiars.includes(type)) c.familiars.push(type);
  UI.banner(FAMILIARS[type].name + ' joins you!', FAMILIARS[type].buff + '  Swap familiars with a Familiar Keeper.');
  if (!c.activeFam) { c.activeFam = type; const p = G.players.find(q => q.idx === 0 && !q.remote); if (p) attachFamiliar(p); }
}
function reviveFamiliars() {
  for (const p of G.players) if (!p.remote) { p.char.famDead = {}; p.char.famHp = {}; attachFamiliar(p); if (p.fam) FX.burst(p.fam.x, p.fam.y, FAMILIARS[p.fam.type].color, 20, { up: true }); }
}
