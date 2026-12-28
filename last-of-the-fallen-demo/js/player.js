// ===== The wanderer: movement, combat, skills, tools, leveling =====
'use strict';
const GRAV = 0.42, MAXFALL = 7.4, JUMPV = -7.2, DBLV = -6.5;
class Player {
  constructor(idx, char) {
    this.idx = idx; this.char = char; this.w = 10; this.h = 18; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.face = 1;
    this.onGround = false; this.coyote = 0; this.jumpBuf = 0; this.canDbl = true; this.airDash = true; this.dashT = 0; this.dashCD = 0;
    this.atkT = 0; this.atkCD = 0; this.atkDir = 'side'; this.hitSet = new Set(); this.inv = 0; this.hurtT = 0; this.healT = 0;
    this.glow = 0; this.hp = char.hp || 15; this.anim = 'idle'; this.af = 0; this.at = 0; this.landT = 0; this.lockT = 0; this.sitTimer = 0;
    this.ward = 0; this.wardT = 0; this.regen = 0; this.pearlT = 0; this.galeT = 0; this.downed = false; this.reviveT = 0; this.lastSafe = null; this.safeT = 0;
    this.remote = false; this.wallDir = 0; this.wasGround = true; this.fam = null; this.windUsed = false; this.stepT = 0; this.castT = 0;
    if (this.hp > this.maxHp()) this.hp = this.maxHp();
  }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
  // ---------- derived stats ----------
  stat(k) { return this.char.stats[k]; }
  has(skill) { return this.char.skills.includes(skill); }
  famBuff(type) { return this.fam && !this.fam.dead && this.fam.type === type ? (this.has('beastbond') ? 1.5 : 1) * (this.fam.type !== 'phoenix' && this.famPhoenix ? 1.1 : 1) : 0; }
  maxHp() { const A = armorStats(this.char); return 15 + (this.char.level - 1) * (3 + Math.floor(this.stat('vig') / 3)) + A.hp + (this.char.vessels || 0) * 2 + Math.round(5 * this.famBuff('sprout')) + Math.round(8 * this.famBuff('jelly')); }
  defense() { const A = armorStats(this.char); return A.def + (this.char.cls === 'warden' ? 1 : 0) + (this.has('ironbark') ? 2 : 0) + Math.round(2 * this.famBuff('shell')) + Math.round(3 * this.famBuff('weaver')) + Math.round(4 * this.famBuff('cairn')) + Math.floor(this.stat('vig') / 4); }
  damage() { return Math.round((2 + this.stat('mig') + (this.char.temper || 0) * 2) * (1 + 0.15 * this.famBuff('kit') + 0.2 * this.famBuff('drake') + 0.12 * this.famBuff('hand') + 0.06 * this.famBuff('vesper'))); }
  critChance() { return 0.03 + this.stat('for') * 0.015 + (this.has('keen_eye') ? 0.12 : 0) + 0.08 * this.famBuff('owl') + 0.12 * this.famBuff('raven') + 0.05 * this.famBuff('hand'); }
  speed() { return 2.6 * (1 + (this.stat('gra') - 3) * 0.022) * (this.has('swift') ? 1.12 : 1) * (1 + 0.12 * this.famBuff('wisp') + 0.15 * this.famBuff('cat') + 0.1 * this.famBuff('vesper')); }
  atkCool() { return Math.round(21 * Math.max(0.6, 1 - (this.stat('gra') - 3) * 0.03) * (this.char.cls === 'seeker' ? 0.85 : 1)); }
  maxGlow() { return 60 + this.stat('spi') * 8 + (this.has('deep_well') ? 30 : 0) + Math.round(15 * this.famBuff('hollow')); }
  abil(a) { return !!G.save.abilities[a]; }
  // ---------- input ----------
  held(a) { return !this.remote && !UI.blocking() && Input.held(this.idx, a); }
  pressed(a) { return !this.remote && !UI.blocking() && Input.pressed(this.idx, a); }
  // ---------- update ----------
  update() {
    if (this.remote) { this.at++; return; }
    if (this.downed) return this.updateDowned();
    const dt = 1;
    this.at++; if (this.inv > 0) this.inv--; if (this.hurtT > 0) this.hurtT--; if (this.atkCD > 0) this.atkCD--; if (this.dashCD > 0) this.dashCD--; if (this.landT > 0) this.landT--;
    if (this.lockT > 0) this.lockT--; if (this.sitTimer > 0) this.sitTimer--; if (this.pearlT > 0) this.pearlT--; if (this.castT > 0) this.castT--;
    if (this.wardT > 0 && --this.wardT === 0) this.ward = 0;
    if (this.comboT > 0 && --this.comboT === 0) this.combo = 0;
    if (this.regen > 0 && G.frame % 6 === 0) { this.heal(1, true); this.regen--; }
    if (this.char.cls === 'lumen' && this.glow < this.maxGlow()) this.glow = Math.min(this.maxGlow(), this.glow + 0.035);
    if (this.famBuff('frog') && G.frame % Math.round(400 / this.famBuff('frog')) === 0 && this.hp < this.maxHp()) { this.heal(1); }
    const water = rectWater(this);
    // pools: water gives 3 bubbles of breath (head under), ice water 3 icicles (3 s), lava 2 flames (any touch). When they run out you die.
    const LQ = liquidInfo(), headIn = tileAt(Math.floor(this.cx / TS), Math.floor((this.y + 3) / TS)) === T_WATER;
    if (this.liq !== LQ.kind) { this.liq = LQ.kind; this.breath = LQ.max; }
    if (this.breath === undefined) this.breath = LQ.max;
    if (headIn || (LQ.body && (water || tileAt(Math.floor(this.cx / TS), Math.floor((this.y + this.h - 2) / TS)) === T_WATER))) {
      const before = Math.ceil(this.breath / LQ.unit); this.breath--;
      if (Math.ceil(this.breath / LQ.unit) < before) { Audio2.fx(LQ.kind === 'lava' ? 'hurt' : 'menu', 0.4); FX.burst(this.cx, this.y, LQ.pop, LQ.kind === 'lava' ? 10 : 5, { up: true }); }
      if (G.frame % (LQ.kind === 'lava' ? 4 : 20) === 0) { if (LQ.kind === 'lava') FX.ember(this.cx + R.range(-5, 5), this.y + R.range(0, this.h)); else FX.burst(this.cx + this.face * 3, this.y + 2, LQ.pop, 1, { up: true }); }
      if (this.breath <= 0) { this.breath = LQ.max; this.hp = 0; UI.toast((G.players.length > 1 ? this.char.name + ' ' : 'You ') + LQ.death); unlockAch('pool'); this.die(); return; }
    } else if (this.breath < LQ.max) this.breath = Math.min(LQ.max, this.breath + 4);
    const L = this.held('left'), Rr = this.held('right'), dir = (Rr ? 1 : 0) - (L ? 1 : 0);
    // focus (heal)
    const canFocus = this.onGround && this.glow >= 33 && this.hp < this.maxHp() && this.atkT === 0 && this.dashT === 0 && healsLeft() > 0;
    if (this.pressed('heal') && healsLeft() <= 0 && this.hp < this.maxHp()) { UI.toast('No heals left in this dungeon. Clear it or leave to get them back.'); Audio2.fx('wrong', 0.5); }
    if (this.held('heal') && canFocus) {
      this.healT++; this.vx = approach(this.vx, 0, 0.6);
      if (this.healT % 8 === 1) FX.converge(this.cx, this.cy, LIGHT_COLORS[this.char.look.light]);
      if (this.healT === 2) Audio2.fx('focus');
      if (this.healT >= 52) { this.glow -= 33; this.heal(Math.max(3, Math.round(this.maxHp() * 0.28))); healArea(this, p => p.heal(Math.max(3, Math.round(p.maxHp() * 0.28)))); if (inDungeon()) { G.save.healsUsed = (G.save.healsUsed || 0) + 1; const left = healsLeft(); UI.toast(left > 0 ? left + (left === 1 ? ' heal' : ' heals') + ' left in this dungeon.' : 'That was your last heal in this dungeon.'); }
        if (this.fam && !this.fam.dead && this.fam.hp < this.fam.maxHp) { const add = Math.min(this.fam.maxHp - this.fam.hp, Math.max(3, Math.round(this.fam.maxHp * 0.5))); this.fam.hp += add; FX.text(this.fam.x, this.fam.y - 8, '+' + add, '#90e0a0'); FX.burst(this.fam.x, this.fam.y, FAMILIARS[this.fam.type].color, 10, { up: true }); } /* your familiar mends with you */ Audio2.fx('heal'); FX.burst(this.cx, this.cy, '#ffe8b0', 16, { up: true }); this.healT = 0; }
    } else this.healT = 0;
    // horizontal
    if (this.galeT > 0) { this.galeT--; this.vx = this.face * 6.2; this.vy = 0; this.inv = Math.max(this.inv, 2); this.galeHit(); }
    else if (this.dashT > 0) { this.dashT--; this.vx = this.face * 5.6; this.vy = 0; if (this.dashT % 2 === 0) FX.after(this); }
    else if (this.healT === 0) {
      const sp = this.speed() * (water ? (this.liq === 'ice' ? 0.5 : this.liq === 'lava' ? 0.55 : 0.7) : 1);
      if (this.lockT > 0) this.vx = approach(this.vx, dir * sp, 0.18);
      else this.vx = approach(this.vx, dir * sp, this.onGround ? (this.onIce ? 0.1 : 0.7) : 0.45); // slick ice gives little grip
      if (dir && this.atkT === 0) this.face = dir;
    }
    // walls
    const touchWall = (this.wallL && this.face < 0 && L) ? -1 : (this.wallR && this.face > 0 && Rr) ? 1 : 0;
    const sliding = this.abil('walljump') && !this.onGround && touchWall !== 0 && this.vy > 0 && this.dashT === 0;
    this.wallDir = sliding ? touchWall : 0;
    // jumping
    if (this.pressed('jump')) this.jumpBuf = 7; else if (this.jumpBuf > 0) this.jumpBuf--;
    if (this.onGround) { this.coyote = 7; this.canDbl = true; this.airDash = true; } else if (this.coyote > 0) this.coyote--;
    if (this.jumpBuf > 0 && this.healT === 0) {
      if (this.held('down') && this.onGround && this.standingOnOneway()) { this.dropT = 12; this.jumpBuf = 0; this.y += 1; }
      else if (this.coyote > 0) { this.vy = JUMPV * (water ? 0.8 : 1); this.coyote = 0; this.jumpBuf = 0; this.jumpHeld = true; FX.dust(this.cx, this.y + this.h, 4); }
      else if (water && !this.onGround) { this.vy = Math.min(this.vy, -3.4); this.jumpBuf = 0; FX.burst(this.cx, this.y + 4, '#bfe8ff', 4, { up: true }); } // swim stroke
      else if (this.abil('walljump') && !this.onGround && (this.wallL || this.wallR) && (this.wallDir || (this.wallL && L) || (this.wallR && Rr) || this.vy > -1)) {
        const away = this.wallL ? 1 : -1; this.vx = away * 3.0; this.vy = JUMPV * 1.06; this.face = away; this.lockT = 6; this.jumpBuf = 0; this.jumpHeld = true; this.canDbl = true; this.airDash = true;
        FX.dust(this.wallL ? this.x : this.x + this.w, this.cy, 4);
      } else if (this.abil('dbljump') && this.canDbl && !this.onGround) { this.vy = DBLV; this.canDbl = false; this.jumpBuf = 0; this.jumpHeld = true; FX.wings(this.cx, this.y + this.h); }
    }
    if (this.jumpHeld && !this.held('jump') && this.vy < -2) { this.vy = -2; this.jumpHeld = false; }
    if (this.vy >= 0) this.jumpHeld = false;
    // dash
    if (this.pressed('dash') && this.abil('dash') && this.dashCD <= 0 && (this.onGround || this.airDash) && this.healT === 0 && this.galeT === 0) {
      if (dir) this.face = dir; this.dashT = 11; this.dashCD = 11 + 30; // half a second of cooldown after each dash if (!this.onGround) this.airDash = false; Audio2.fx('dash'); FX.dust(this.cx, this.y + this.h - 2, 6);
    }
    // gravity
    if (this.dashT === 0 && this.galeT === 0) {
      this.vy += GRAV * (water ? 0.45 : 1);
      const mf = sliding ? 1.05 : water ? 2.6 : MAXFALL; if (this.vy > mf) this.vy = mf;
      if (sliding && G.frame % 5 === 0) FX.dust(this.wallDir > 0 ? this.x + this.w : this.x, this.y + 4, 1);
    }
    this.dropThrough = this.dropT > 0; if (this.dropT > 0) this.dropT--;
    const vyBefore = this.vy;
    moveBody(this, this.vx, this.vy);
    if (this.onGround && !this.wasGround) { this.landT = 6; if (vyBefore > 4) { Audio2.fx('land'); FX.dust(this.cx, this.y + this.h, 6); } }
    this.wasGround = this.onGround;
    if (this.hitX && this.onGround && dir === this.hitX && this.dashT === 0) { const bx = dir > 0 ? this.x + this.w + 1 : this.x - 2; const blk = G.ents.find(e => e.type === 'block' && bx >= e.x && bx < e.x + 16 && this.y + this.h > e.y + 2 && this.y < e.y + 16); if (blk) { if (Net.isGuest) { if (G.frame % 2 === 0) Net.send({ k: 'push', uid: blk.uid, dir }); } else if (blk.push(dir, 1.25)) moveBody(this, dir * 1.25, 0); } }
    if (this.onGround && Math.abs(this.vx) > 0.5 && (this.stepT = (this.stepT + 1) % 16) === 0) Audio2.fx('step');
    // co-op: keep inside shared camera
    if (G.mode === 'local' && G.players.filter(p => !p.remote && !p.downed).length > 1 && !(typeof Split !== 'undefined' && Split.on)) { // while the screen is split, everyone roams free
      // at the room's edge the screen edge is the way out, so let players walk through an exit there (walls still stop them elsewhere)
      const m = 6, atL = G.cam.x <= 2, atR = G.cam.x + G.vw >= G.room.w * TS - 2;
      this.x = clamp(this.x, atL ? -1e9 : G.cam.x + m, atR ? 1e9 : G.cam.x + G.vw - m - this.w);
    }
    this.updateAttack(); this.updateSkills();
    // interact
    if (this.pressed('up') && this.onGround && this.atkT === 0) { const e = this.nearestInteract(); if (e) { UI.actor = this; e.interact(this); } }
    // hazards
    if (rectHazard(this) || this.y > G.room.h * TS + 32) this.hazard();
    else if (this.onGround && !this.dropThrough) { if (++this.safeT > 12 && !rectSolid(this.x - 6, this.y + this.h, this.w + 12, 1) === false && this.isSafeGround()) this.lastSafe = { x: this.x, y: this.y }; }
    else this.safeT = 0;
    if (this.fam) this.fam.update();
    if (this.camY === undefined || this.onGround || this.wallDir) this.camY = this.cy; else if (this.cy > this.camY + 20) this.camY = this.cy - 20; else if (this.cy < this.camY - 70) this.camY = this.cy + 70;
    this.pickAnim();
  }
  standingOnOneway() { const ty = Math.round((this.y + this.h) / TS); for (let tx = Math.floor(this.x / TS); tx <= Math.floor((this.x + this.w - 1) / TS); tx++) if (tileAt(tx, ty) === T_ONEWAY) return true; return G.solids.some(s => s.oneway && Math.abs(this.y + this.h - s.y) < 2 && this.x + this.w > s.x && this.x < s.x + s.w); }
  isSafeGround() { const ty = Math.floor((this.y + this.h + 1) / TS);
    if (rectSolid(this.x + 1, this.y + 1, this.w - 2, this.h - 2)) return false; // never remember a spot inside a wall
    for (let tx = Math.floor((this.x - 20) / TS); tx <= Math.floor((this.x + this.w + 20) / TS); tx++) if (tileAt(tx, ty) === T_ACID || tileAt(tx, ty - 1) === T_ACID) return false; // keep more than a tile away from the brink of a pool
    for (let tx = Math.floor((this.x - 8) / TS); tx <= Math.floor((this.x + this.w + 8) / TS); tx++) if (tileAt(tx, ty) === T_SPIKE || tileAt(tx, ty - 1) === T_SPIKE || tileAt(tx, ty - 1) === T_ACID) return false; return !G.solids.some(s => s.ent && (s.ent.type === 'crumble' || s.ent.type === 'mplat' || s.ent.type === 'cblock' || s.ent.type === 'block') && Math.abs(this.y + this.h - s.y) < 2 && this.x + this.w > s.x && this.x < s.x + s.w); }
  nearestInteract() {
    let best = null, bd = 1e9;
    for (const e of G.ents) if (e.interactable && near(this, e)) { const d = Math.abs(e.cx - this.cx); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  safeSpot() { // the remembered safe spot, or, if that is no good (or there is none), the nearest floor well away from acid and spikes
    const ok = (x, y) => { const b = { x, y, w: this.w, h: this.h }; return !rectHazard(b) && !rectSolid(x + 1, y + 1, this.w - 2, this.h - 2) && rectSolid(x, y + this.h, this.w, 1); };
    const L = this.lastSafe; if (L && ok(L.x, L.y)) return L;
    const cx = Math.floor((L ? L.x : this.x) / TS), cy = Math.floor(((L ? L.y : this.y) + this.h) / TS);
    for (let d = 0; d < 40; d++) for (const tx of [cx - d, cx + d]) for (let dy = -3; dy <= 3; dy++) { const ty = cy + dy, x = tx * TS + 3, y = ty * TS - this.h; if (isSolidT(tileAt(tx, ty)) && ok(x, y) && [-1, 0, 1, 2].every(k => tileAt(tx + k, ty) !== T_ACID && tileAt(tx + k, ty - 1) !== T_ACID)) return (this.lastSafe = { x, y }); }
    return L;
  }
  hazard() {
    if (this.inv > 0 && this.y < G.room.h * TS) { const S = this.safeSpot(); if (S) { this.x = S.x; this.y = S.y; this.vx = this.vy = 0; this.dashT = 0; this.galeT = 0; } return; }
    this.hurt(2 + Math.round((G.room.dIndex || 0) * 1.2), this.cx, true);
    const S = !this.downed && this.safeSpot(); if (S) { blinkBack(this, this.cx, this.cy); this.x = S.x; this.y = S.y; this.vx = this.vy = 0; this.dashT = 0; this.galeT = 0; }
  }
  // ---------- combat ----------
  updateAttack() {
    // X (gamepad) / attack next to a closed chest opens it instead of swinging
    if (this.pressed('attack') && this.onGround && this.healT === 0) { const e = this.nearestInteract(); if (e && e.type === 'chest' && !e.on) { UI.actor = this; e.interact(this); return; } }
    if (this.pressed('attack') && this.atkCD <= 0 && this.healT === 0 && this.dashT === 0 && this.galeT === 0) {
      this.atkDir = this.held('up') ? 'up' : (this.held('down') && !this.onGround) ? 'down' : 'side';
      this.atkT = 14; this.atkCD = this.atkCool(); this.hitSet.clear(); Audio2.fx('swing'); this.pogoDone = false;
    }
    if (this.atkT > 0) {
      this.atkT--;
      const f = 14 - this.atkT;
      if (f >= 2 && f <= 8) {
        const hb = this.attackBox();
        this.applyHits(hb, this.damage(), this.atkDir);
        if (this.atkDir === 'down' && !this.pogoDone && rectHazard({ x: hb.x + 4, y: hb.y, w: hb.w - 8, h: hb.h })) this.pogo();
      }
    }
  }
  attackBox() {
    if (this.atkDir === 'up') return { x: this.x - 7, y: this.y - 26, w: this.w + 14, h: 28 };
    if (this.atkDir === 'down') return { x: this.x - 7, y: this.y + this.h - 4, w: this.w + 14, h: 26 };
    return { x: this.face > 0 ? this.x + this.w - 2 : this.x - 26, y: this.y - 5, w: 28, h: this.h + 8 };
  }
  pogo() { this.pogoDone = true; this.vy = -6.4; this.canDbl = true; this.airDash = true; this.jumpHeld = false; Audio2.fx('clank', 0.6); }
  applyHits(hb, dmg, dir, opts = {}) {
    let hitAny = false;
    for (const e of G.enemies) {
      if (e.dead || e.spawnFx > 0 || this.hitSet.has(e)) continue;
      if (overlap(hb, e.hurtbox ? e.hurtbox() : e) && (typeof canReach !== 'function' || canReach(this, e))) { /* no hitting through walls */
        this.hitSet.add(e); hitAny = true;
        const sup = e.isBoss && e.stunnedT > 0 && !opts.skill;
        const crit = !sup && R.next() < this.critChance(); const d = sup ? Math.ceil(e.maxHp / 3) : Math.round(dmg * (crit ? 1.75 : 1) * (opts.mult || 1));
        if (sup) { unlockAch('super'); G.hitstop = 24; G.superFlash = 16; shake(14); Audio2.fx('boom'); Audio2.fx('levelup', 0.6); UI.pop('SUPER ATTACK!'); for (let k = 0; k < 3; k++) FX.ring(e.cx, e.cy, k ? '#ffe080' : '#ffffff', 30 + k * 20); FX.burst(e.cx, e.cy, '#ffe8a0', 40); }
        const kb = dir === 'up' ? [0, -1] : dir === 'down' ? [0, 1] : [this.face, 0];
        hitEnemy(e, d, kb, crit, this);
        if (!opts.skill) {
          this.glow = Math.min(this.maxGlow(), this.glow + 8 * (1 + 0.2 * this.famBuff('moth') + 0.25 * this.famBuff('lamprey')) * (this.has('deep_well') ? 1.25 : 1));
          if (this.has('lifethread') && R.chance(0.12)) this.heal(1);
          if (dir === 'down') this.pogo(); else if (dir === 'side') this.vx -= this.face * 2.4;
        }
      }
    }
    for (const e of G.ents) if (e.hittable && !this.hitSet.has(e) && overlap(hb, e)) { this.hitSet.add(e); hitEntity(e, this); hitAny = true; if (dir === 'down' && !opts.skill && (e.type === 'crystal' || e.type === 'mirror' || e.type === 'lever')) this.pogo(); }
    if (hitAny && !opts.skill) { G.hitstop = Math.max(G.hitstop, 3); }
    return hitAny;
  }
  updateSkills() {
    for (let s = 0; s < 2; s++) if (this.pressed('skill' + (s + 1))) this.cast(this.char.equipped[s]);
    if (this.pressed('tool')) { if (this.held('down')) cycleTool(this); else useTool(this); }
  }
  cast(sk) {
    if (!sk || !SKILLS[sk] || !SKILLS[sk].active) { if (sk === null || sk === undefined) UI.toast('No skill equipped. Equip skills while resting at a shrine.'); return; }
    const S = SKILLS[sk], cost = this.skillCost ? this.skillCost(S) : S.cost; if (this.glow < cost || this.castT > 0) { if (this.glow < cost) { UI.toast('Not enough glow.'); Audio2.fx('wrong', 0.5); } return; }
    this.glow -= cost; this.castT = 20; const spi = this.stat('spi');
    switch (sk) {
      case 'ember_bolt': G.shots.push(new Shot(this.cx + this.face * 8, this.cy - 2, this.face * 5.2, 0, { owner: this, dmg: Math.round((4 + spi * 1.7) * (this.skillMul ? this.skillMul() : 1)), color: '#ffa040', r: 4, life: 90, kind: 'bolt' })); Audio2.fx('shoot'); break;
      case 'lantern_burst': { FX.ring(this.cx, this.cy, '#ffe8a0', 56); Audio2.fx('boom', 0.6); shake(3); this.hitSet.clear(); this.applyHits({ x: this.cx - 56, y: this.cy - 56, w: 112, h: 112 }, 6 + spi * 2, 'side', { skill: true }); break; }
      case 'stone_ward': this.ward = 2; this.wardT = 420; Audio2.fx('clank'); FX.ring(this.cx, this.cy, '#b0a890', 20); break;
      case 'thorn_lash': { this.hitSet.clear(); const hb = { x: this.face > 0 ? this.x + this.w : this.x - 86, y: this.y + 2, w: 86, h: 12 }; this.applyHits(hb, 5 + Math.round(this.stat('mig') * 1.3), 'side', { skill: true }); FX.lash(this, hb); Audio2.fx('swing', 1.3); break; }
      case 'gale_slash': this.galeT = 16; this.hitSet.clear(); Audio2.fx('dash'); break;
      case 'mend': this.regen = Math.ceil(this.maxHp() / 3); Audio2.fx('heal'); FX.ring(this.cx, this.cy, '#a0ffb0', 26); healArea(this, p => { p.regen = Math.max(p.regen || 0, Math.ceil(p.maxHp() / 3)); }); break;
    }
  }
  galeHit() { this.applyHits({ x: this.x - 8, y: this.y - 4, w: this.w + 16, h: this.h + 8 }, Math.round(this.damage() * 1.5), 'side', { skill: true }); if (G.frame % 2 === 0) FX.after(this); }
  heal(n, quiet) { const m = this.maxHp(); if (this.hp >= m) return; this.hp = Math.min(m, this.hp + n); if (!quiet) FX.text(this.cx, this.y - 6, '+' + n, '#a0ffb0'); }
  hurt(raw, fromX, hazard) {
    if (this.downed || this.remote) return;
    if (!hazard && (this.inv > 0 || this.pearlT > 0 || this.galeT > 0)) return;
    if (this.ward > 0 && !hazard) { this.ward--; this.inv = 40; Audio2.fx('clank'); FX.burst(this.cx, this.cy, '#c8c0a8', 10); return; }
    const def = this.defense(); const d = Math.max(1, Math.round(raw * DIFF().dmg * (1 - def / (def + 12))));
    this.hp -= d; this.inv = 80; this.hurtT = 16; this.healT = 0; this.atkT = 0; this.dashT = 0;
    Audio2.fx('hurt'); /* no red damage number over the player */ if (coopScreen()) { shake(2); G.hitstop = Math.max(G.hitstop || 0, 2); FX.burst(this.cx, this.cy, '#ff6070', 8); } else { shake(6); G.hitstop = 7; G.hurtFlash = 10; } // in co-op only the hurt player flashes
    if (!hazard) { this.vx = sign(this.cx - fromX || -this.face) * 3.2; this.vy = -4.2; }
    if (this.hp <= 0) {
      if (this.has('second_wind') && !this.windUsed) { this.windUsed = true; this.hp = 1; UI.toast('Second Wind!'); FX.ring(this.cx, this.cy, '#fff', 30); return; }
      if (this.fam && this.fam.type === 'phoenix' && !this.fam.dead && !this.fam.used) { this.fam.used = true; this.hp = Math.ceil(this.maxHp() / 2); UI.toast('The Lantern Phoenix rekindles you!'); FX.burst(this.cx, this.cy, '#ffd060', 40, { up: true }); Audio2.fx('levelup'); return; }
      this.hp = 0; this.die();
    }
  }
  die() { this.downed = true; this.reviveT = 0; this.vx = 0; this.vy = 0; FX.burst(this.cx, this.cy, '#ffffff', 30); Audio2.fx('kill'); G.onPlayerDown(this); }
  updateDowned() {
    this.at++; this.y += Math.sin(this.at / 20) * 0.3;
    const partner = G.players.find(p => p !== this && !p.downed);
    if (partner) {
      const d = dist(partner.cx, partner.cy, this.cx, this.cy);
      if (d > 140) { this.x = lerp(this.x, partner.x, 0.04); this.y = lerp(this.y, partner.y - 20, 0.04); }
      if (d < 26) { if (++this.reviveT > 90) this.revive(0.4); } else this.reviveT = Math.max(0, this.reviveT - 2);
    }
  }
  revive(frac) { this.downed = false; this.hp = Math.max(1, Math.round(this.maxHp() * frac)); this.inv = 90; Audio2.fx('heal'); FX.burst(this.cx, this.cy, '#ffe8b0', 20, { up: true }); }
  gainXp(n) {
    const c = this.char; n = Math.round(n * (1 + 0.2 * this.famBuff('owl') + 0.25 * this.famBuff('skull'))); c.xp += n;
    while (c.xp >= XP_NEXT(c.level)) {
      c.xp -= XP_NEXT(c.level); c.level++; c.statPts += 2; if (c.level % 5 === 0) c.skillPts = (c.skillPts || 0) + 1;
      this.hp = this.maxHp(); Audio2.fx('levelup'); FX.burst(this.cx, this.cy, '#ffe080', 36, { up: true });
      UI.banner('Level ' + c.level, c.level % 5 === 0 ? '+2 attribute points  \u00B7  +1 skill point. Rest at a shrine to spend them.' : '+2 attribute points. Rest at a shrine to spend them.');
    }
  }
  // ---------- animation & drawing ----------
  pickAnim() {
    let a = 'idle';
    if (this.sitTimer > 0) a = 'sit';
    else if (this.hurtT > 8) a = 'hurt';
    else if (this.healT > 0) a = 'focus';
    else if (this.castT > 10) a = 'cast';
    else if (this.atkT > 0) a = this.atkDir === 'up' ? 'atkUp' : this.atkDir === 'down' ? 'atkDown' : 'atk';
    else if (this.dashT > 0 || this.galeT > 0) a = 'dash';
    else if (this.wallDir) a = 'wall';
    else if (!this.onGround) a = this.vy < 0 ? 'jump' : 'fall';
    else if (this.landT > 3) a = 'land';
    else if (Math.abs(this.vx) > 0.4) a = 'run';
    if (a !== this.anim) { this.anim = a; this.at = 0; }
    const n = PLAYER_ANIMS[a], spd = a === 'run' ? 4 : a === 'idle' ? 12 : a.startsWith('atk') ? 4 : 8;
    this.af = a.startsWith('atk') ? Math.min(n - 1, Math.floor((14 - this.atkT) / 4)) : a === 'jump' ? (this.vy < -3.2 ? 0 : 1) : a === 'fall' ? (this.vy < 1.5 ? 0 : 1 + (Math.floor(this.at / 6) % 2)) : Math.floor(this.at / spd) % n;
  }
  snapshot() { return { x: Math.round(this.x * 10) / 10, y: Math.round(this.y * 10) / 10, f: this.face, a: this.anim, af: this.af, hp: this.hp, mh: this.maxHp(), at: this.atkT, ad: this.atkDir, d: this.downed ? 1 : 0, inv: this.inv > 0 ? 1 : 0, g: Math.round(this.glow), fam: this.fam && !this.fam.dead ? [this.fam.type, Math.round(this.fam.x), Math.round(this.fam.y), this.fam.face] : null }; }
  applySnapshot(s) {
    this.tx = s.x; this.ty = s.y; if (this.x === 0 && this.y === 0) { this.x = s.x; this.y = s.y; }
    this.face = s.f; this.anim = s.a; this.af = s.af; this.hp = s.hp; this.remoteMax = s.mh; this.atkT = s.at; this.atkDir = s.ad; this.downed = !!s.d; this.inv = s.inv ? 10 : 0; this.glow = s.g; this.remoteFam = s.fam;
  }
  lanternPos() {
    const set = wandererFrames(this.char.look); const fr = (set[this.anim] || set.idle)[this.af] || set.idle[0];
    const lx = this.face > 0 ? fr.lantern[0] : 36 - fr.lantern[0];
    return { x: this.x + 5 - 18 + lx, y: this.y + 18 - 33 + fr.lantern[1] };
  }
  draw(ctx, cx, cy) {
    if (this.remote) { this.x = lerp(this.x, this.tx ?? this.x, 0.35); this.y = lerp(this.y, this.ty ?? this.y, 0.35); }
    if (this.downed) {
      const x = Math.round(this.cx - cx), y = Math.round(this.cy - cy);
      ctx.globalAlpha = 0.5 + Math.sin(this.at / 8) * 0.2; ctx.fillStyle = LIGHT_COLORS[this.char.look.light]; ctx.fillRect(x - 3, y - 3, 6, 7); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 3); ctx.globalAlpha = 1;
      if (this.reviveT > 0) { ctx.fillStyle = '#ffe8a0'; ctx.fillRect(x - 10, y - 12, Math.round(20 * this.reviveT / 90), 2); }
      return;
    }
    if (this.inv > 0 && this.hurtT === 0 && Math.floor(this.inv / 4) % 2 === 0) return;
    const set = wandererFrames(this.char.look); const fr = (set[this.anim] || set.idle)[this.af] || set.idle[0];
    const x = Math.round(this.x + 5 - 18 - cx), y = Math.round(this.y + 18 - 33 - cy);
    const img = this.hurtT > 10 ? fr.flash : fr.c;
    if (this.pearlT > 0) ctx.globalAlpha = 0.4;
    ctx.save(); if (this.face < 0) { ctx.translate(x * 2 + 36, 0); ctx.scale(-1, 1); } ctx.drawImage(img, x, y); ctx.restore(); ctx.globalAlpha = 1;
    // slash
    if (this.atkT > 0) {
      const f = Math.min(2, Math.floor((14 - this.atkT) / 3)); if (14 - this.atkT >= 2) {
        const S = SLASH[this.atkDir][f], px = Math.round(this.cx - cx), py = Math.round(this.cy - cy);
        ctx.save();
        if (this.atkDir === 'side') { if (this.face > 0) ctx.drawImage(S, px - 2, py - 24); else { ctx.translate(px * 2, 0); ctx.scale(-1, 1); ctx.drawImage(S, px - 2, py - 24); } }
        else if (this.atkDir === 'up') { if (this.face < 0) { ctx.translate(px * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(S, px - 22, py - 44); }
        else { if (this.face < 0) { ctx.translate(px * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(S, px - 22, py + 2); }
        ctx.restore();
      }
    }
    if (this.ward > 0) { ctx.strokeStyle = rgba('#d8d0b8', 0.6); ctx.lineWidth = 1; ctx.strokeRect(x + 10, y + 12, 16, 22); }
    if (!this.lobbyPeer && G.mode !== 'lobby' && (this.idx === 1 || this.remote || G.mode !== 'solo')) { const lbl = this.remote ? this.char.name : 'P' + (this.idx + 1); drawText(ctx, lbl, Math.round(this.cx - cx), y + 2, this.remote ? PCOL[1] : PCOL[this.idx], { align: 'center', outline: OUTLINE, alpha: 0.85 }); }
  }
}

// ---------- healing reaches everyone close by ----------
const HEAL_RADIUS = 84;
function healArea(healer, fn) {
  FX.ring(healer.cx, healer.cy, '#a0ffb0', HEAL_RADIUS); FX.ring(healer.cx, healer.cy, '#ffe8b0', HEAL_RADIUS * 0.6);
  for (const p of G.players) {
    if (p === healer || p.remote || dist(p.cx, p.cy, healer.cx, healer.cy) > HEAL_RADIUS) continue;
    if (p.downed) { p.revive(0.3); continue; } // a fallen friend in the circle gets back up
    fn(p); FX.burst(p.cx, p.cy, '#a0ffb0', 12, { up: true }); unlockAch('medic');
    if (p.fam && !p.fam.dead && p.fam.hp < p.fam.maxHp) { const add = Math.min(p.fam.maxHp - p.fam.hp, Math.max(3, Math.round(p.fam.maxHp * 0.5))); p.fam.hp += add; FX.text(p.fam.x, p.fam.y - 8, '+' + add, '#90e0a0'); }
  }
}
// ---------- tools ----------
const TOOL_ORDER = ['draught', 'flask', 'pearl', 'treat'];
function cycleTool(p) {
  const c = (p && p.char) || G.save; c.inv = c.inv || {}; const owned = TOOL_ORDER.filter(t => (c.inv[t] || 0) > 0); if (!owned.length) return;
  const i = owned.indexOf(c.toolSel); c.toolSel = owned[(i + 1) % owned.length]; Audio2.fx('menu'); UI.toast((G.players.length > 1 ? c.name + ': ' : '') + TOOLS[c.toolSel].name + ' (' + c.inv[c.toolSel] + ')');
}
function useTool(p) {
  const c = p.char; c.inv = c.inv || {}; const t = c.toolSel; if (!t || !(c.inv[t] > 0)) { cycleTool(p); if (!(c.inv[c.toolSel] > 0)) UI.toast('No tools. Buy them from a village merchant.'); return; }
  if (t === 'draught') { if (p.hp >= p.maxHp()) { UI.toast('Already at full health.'); return; } p.heal(Math.ceil(p.maxHp() / 2)); Audio2.fx('heal'); }
  else if (t === 'flask') { G.shots.push(new Shot(p.cx, p.cy - 6, p.face * 3.4, -4.2, { owner: p, dmg: 15 + p.char.level * 2, color: '#ff7020', r: 4, life: 120, kind: 'flask', grav: 0.25 })); Audio2.fx('swing'); }
  else if (t === 'pearl') { p.pearlT = 150; FX.burst(p.cx, p.cy, '#b8b0c8', 30); Audio2.fx('dash'); for (const e of G.enemies) e.aggro = 0; }
  else if (t === 'treat') { if (!p.fam || p.fam.dead) { UI.toast('Your familiar is not here to eat it.'); return; } p.fam.hp = p.fam.maxHp; Audio2.fx('pet'); FX.burst(p.fam.x, p.fam.y, '#ffd0a0', 12); }
  c.inv[t]--; if (c.inv[t] <= 0) cycleTool(p);
}

// ---------- breath under water, cold in ice water, burning in lava ----------
const BREATH_BUBBLE = 50, BREATH_MAX = BREATH_BUBBLE * 3;
const LIQUIDS = {
  water: { kind: 'water', unit: 50, n: 3, body: false, pop: '#bfe8ff', death: 'drowned.' },        // 3 bubbles, 2.5 seconds with your head under
  ice: { kind: 'ice', unit: 60, n: 3, body: true, pop: '#e8f6ff', death: 'froze in the ice water.' }, // 3 icicles, 3 seconds in the water at all
  lava: { kind: 'lava', unit: 60, n: 2, body: true, pop: '#ffb040', death: 'burned up in the lava.' }  // 2 flames, 2 seconds
};
for (const k in LIQUIDS) LIQUIDS[k].max = LIQUIDS[k].unit * LIQUIDS[k].n;
function liquidInfo() { const t = G.room && G.room.temp; return LIQUIDS[t === 'hot' ? 'lava' : t === 'cold' ? 'ice' : 'water']; }
function drawMeterIcon(ctx, kind, bx, by, f) {
  if (kind === 'water') {
    if (f <= 0) { ctx.fillStyle = 'rgba(191,232,255,0.25)'; ctx.fillRect(bx - 1, by, 1, 1); ctx.fillRect(bx + 1, by, 1, 1); return; } // popped
    const r = f > 0.5 ? 3 : 2; ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.arc(bx + 0.5, by + 0.5, r + 1, 0, 7); ctx.fill();
    ctx.fillStyle = f < 0.34 && G.frame % 16 < 8 ? '#ff9aa8' : '#7ac8f0'; ctx.beginPath(); ctx.arc(bx + 0.5, by + 0.5, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8f8ff'; ctx.fillRect(bx - 1, by - 1, 1, 1); return;
  }
  if (kind === 'ice') { // an icicle that melts away from the top
    const h = 8, k = Math.ceil(h * f); ctx.fillStyle = OUTLINE; ctx.fillRect(bx - 2, by - 4, 5, 2); for (let i = 0; i < h; i++) { const w = Math.max(1, Math.round((h - i) / 2.6)); ctx.fillRect(bx - Math.floor(w / 2) - 1, by - 3 + i, w + 2, 1); }
    if (f <= 0) { ctx.fillStyle = 'rgba(200,236,255,0.3)'; ctx.fillRect(bx, by, 1, 2); return; }
    for (let i = h - k; i < h; i++) { const w = Math.max(1, Math.round((h - i) / 2.6)); ctx.fillStyle = f < 0.34 && G.frame % 16 < 8 ? '#ff9aa8' : i < h - k + 2 ? '#ffffff' : '#9ad8ff'; ctx.fillRect(bx - Math.floor(w / 2), by - 3 + i, w, 1); }
    ctx.fillStyle = '#5a9ac8'; ctx.fillRect(bx - 1, by - 3, 3, 1); return;
  }
  // lava: a flame that shrinks as it burns down
  const s = f <= 0 ? 0 : f > 0.5 ? 1 : 0.7, fl = Math.sin(G.frame / 3 + bx) > 0 ? 1 : 0;
  if (s === 0) { ctx.fillStyle = 'rgba(120,80,60,0.6)'; ctx.fillRect(bx - 1, by + 2, 3, 1); return; }
  const pts = s === 1 ? [[0, -5 - fl], [-1, -3], [-2, -1], [-3, 1], [-3, 2], [-2, 3], [2, 3], [3, 2], [3, 1], [2, -1], [1, -3]] : [[0, -3 - fl], [-2, 0], [-2, 2], [2, 2], [2, 0]];
  ctx.fillStyle = OUTLINE; ctx.beginPath(); pts.forEach(([x, y], i) => { const X = bx + 0.5 + x * 1.3, Y = by + 0.5 + y * 1.2; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.fill();
  ctx.fillStyle = f < 0.5 && G.frame % 16 < 8 ? '#ff4030' : '#ff7a20'; ctx.beginPath(); pts.forEach(([x, y], i) => { const X = bx + 0.5 + x, Y = by + 0.5 + y; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe070'; ctx.fillRect(bx, by - 1, 1, 3); ctx.fillStyle = '#fff8d0'; ctx.fillRect(bx, by + 1, 1, 1);
}
{ const _draw = Player.prototype.draw; Player.prototype.draw = function (ctx, cx, cy) {
  // idle in a cold biome: shiver in bursts. idle in a hot one: sway and pant
  const temp = G.room && G.room.temp, idle = this.anim === 'idle' && this.onGround && !this.downed && !this.remote;
  let sx = 0, sy = 0;
  if (idle && temp === 'cold' && this.at > 40 && (G.frame % 150) < 60) sx = (G.frame >> 1) % 2 ? 1 : -1;
  if (idle && temp === 'hot' && this.at > 40) sy = (G.frame % 40) < 20 ? 1 : 0;
  this.x += sx; this.y += sy; _draw.call(this, ctx, cx, cy); this.x -= sx; this.y -= sy;
  const LQ = LIQUIDS[this.liq] || liquidInfo();
  if (this.remote || this.downed || this.breath === undefined || this.breath >= LQ.max) return;
  const step = LQ.kind === 'water' ? 7 : 8, x0 = Math.round(this.cx - cx) - Math.floor((LQ.n - 1) * step / 2) - 1, y0 = Math.round(this.y - cy) - 12, left = this.breath / LQ.unit;
  for (let k = 0; k < LQ.n; k++) drawMeterIcon(ctx, LQ.kind, x0 + k * step + 1, y0 + 2, clamp(left - k, 0, 1));
}; }
// your breath steams in the cold; you sweat in the heat
{ const _up = Player.prototype.update; Player.prototype.update = function () { _up.call(this); const temp = G.room && G.room.temp; if (!this.downed && !this.remote && temp && temp !== 'mild') climateFx(this, temp, this.anim === 'idle' && this.onGround); }; }
function climateFx(p, temp, idle) {
  const hx = p.cx + p.face * 5, hy = p.y + 5;
  if (temp === 'cold' && (G.frame + p.idx * 23) % (idle ? 70 : 110) === 0) for (let k = 0; k < 4; k++) FX.add({ x: hx + p.face * k, y: hy - k * 0.5, vx: p.face * R.range(0.15, 0.4), vy: R.range(-0.35, -0.1), color: '#e8f0f8', life: R.int(30, 50), drag: 0.97, alpha: 0.55, size: k % 2 + 1 });
  if (temp === 'hot' && (G.frame + p.idx * 17) % (idle ? 45 : 90) === 0) FX.add({ x: p.cx + R.range(-4, 4), y: p.y + 2, vx: R.range(-0.3, 0.3), vy: -0.6, grav: 0.12, color: '#9ad0ff', life: 34, alpha: 0.85 });
  if (temp === 'hot' && idle && (G.frame + p.idx * 7) % 12 === 0) FX.add({ x: p.cx + R.range(-6, 6), y: p.y - 2, vx: 0, vy: -0.5, color: '#ffb070', life: 20, alpha: 0.25, size: 1 });
}
