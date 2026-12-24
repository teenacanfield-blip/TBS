// ===== Bosses: 5 archetypes across 19 dungeons + the final Gloam =====
'use strict';
const BOSS_BASE = { bell: { hp: 160, w: 40, h: 34, fly: 0 }, toad: { hp: 170, w: 48, h: 30, fly: 0 }, moth: { hp: 140, w: 40, h: 26, fly: 1 },
  regent: { hp: 180, w: 18, h: 46, fly: 0 }, lumen: { hp: 170, w: 40, h: 40, fly: 1 }, gloam: { hp: 300, w: 56, h: 56, fly: 1 },
  // new bodies borrow a fighting style: ai = whose moves they use
  golem: { hp: 185, w: 44, h: 46, fly: 0, ai: 'bell' }, rime: { hp: 175, w: 44, h: 44, fly: 0, ai: 'bell' }, spider: { hp: 170, w: 56, h: 26, fly: 0, ai: 'toad' },
  stag: { hp: 175, w: 20, h: 50, fly: 0, ai: 'regent' }, scarecrow: { hp: 175, w: 20, h: 50, fly: 0, ai: 'regent' }, crow: { hp: 150, w: 40, h: 30, fly: 1, ai: 'moth' }, hag: { hp: 170, w: 30, h: 56, fly: 1, ai: 'lumen' } };
class Hazard { // delayed eruptions / sweeps / falling debris markers
  constructor(x, y, w, h, delay, life, dmg, kind) { Object.assign(this, { x, y, w, h, delay, life, dmg, kind, t: 0, dead: false }); }
  update() {
    this.t++; if (this.t === this.delay && this.onFire) this.onFire(); if (this.t === this.delay && this.kind !== 'none') { Audio2.fx(this.kind === 'sweep' ? 'swing' : 'break', 0.7); shake(2); }
    if (this.t > this.delay) { for (const p of G.players) if (!p.remote && !p.downed && overlap(p, this)) p.hurt(this.dmg, this.x + this.w / 2); if (this.t > this.delay + this.life) this.dead = true; }
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    if (this.t <= this.delay) { if (this.t % 8 < 5) { ctx.fillStyle = rgba('#ff5050', 0.25 + 0.3 * this.t / this.delay); ctx.fillRect(x, y + (this.kind === 'thorn' ? this.h - 3 : 0), this.w, this.kind === 'thorn' ? 3 : this.h); } return; }
    if (this.kind === 'thorn') { const k = Math.min(1, (this.t - this.delay) / 5); for (let i = 0; i < this.w; i += 4) { const hh = Math.round(this.h * k * (0.7 + 0.3 * ((i / 4) % 2))); ctx.fillStyle = OUTLINE; ctx.fillRect(x + i, y + this.h - hh, 4, hh); ctx.fillStyle = '#d8c8b0'; ctx.fillRect(x + i + 1, y + this.h - hh + 1, 2, hh - 1); ctx.fillStyle = '#fff'; ctx.fillRect(x + i + 1, y + this.h - hh + 1, 1, 2); } }
    else if (this.kind === 'sweep') { ctx.fillStyle = rgba(REGIONS[G.room.region].glow, 0.6); ctx.fillRect(x, y, this.w, this.h); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y + Math.floor(this.h / 2), this.w, 1); }
    else if (this.kind === 'pillar') { ctx.fillStyle = rgba('#ffb060', 0.5); ctx.fillRect(x, y, this.w, this.h); ctx.fillStyle = '#fff0c0'; ctx.fillRect(x + this.w / 2 - 1, y, 2, this.h); }
  }
}

let bossUid = 9000;
const PHASE_LINES = ['It stops pretending to be one thing.', 'Something inside it wakes up.', 'The dark leans closer.', 'Its eyes find you. All of them.', 'It remembers what it was. It hates it.'];
class Boss {
  constructor(kind, dIndex, x, y) {
    const B = BOSS_BASE[kind]; this.kind = kind; this.isBoss = true; this.dIndex = dIndex; this.w = B.w; this.h = B.h; this.flying = !!B.fly;
    const coop = 1; this.ai = B.ai || kind; // extra players are already counted in DIFF().ehp
    this.maxHp = Math.round(B.hp * (1 + dIndex * 0.45) * coop * DIFF().ehp); this.hp = this.maxHp; this.dmg = Math.round(4 + dIndex * 2.4); this.spd = 1 + dIndex * 0.02;
    this.x = x - this.w / 2; this.y = y + 16 - this.h - (this.flying ? 80 : 0); this.vx = 0; this.vy = 0; this.face = -1; this.st = 'intro'; this.tm = 160; this.t = 0; this.flash = 0;
    this.phase = 1; this.pose = 0; this.uid = bossUid++; this.dead = false; this.region = G.room.region; this.tier = dIndex; this.hits = 0; this.lastAtk = '';
    this.floorY = y + 16; this.arenaL = 2 * TS; this.arenaR = (G.room.w - 2) * TS; this.spawnFx = 0; this.stunMul = 1; this.stun = 0; this.stunMax = 10 + Math.floor(dIndex / 3); this.stunnedT = 0;
  }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
  hurtbox() { return { x: this.x + 2, y: this.y + 2, w: this.w - 4, h: this.h - 4 }; }
  tgt() { const ps = G.players.filter(p => !p.downed); return ps.length ? ps.reduce((a, b) => (Math.abs(a.cx - this.cx) < Math.abs(b.cx - this.cx) ? a : b)) : null; }
  onHit(d) {
    if (this.st === 'intro' || this.dead) return;
    if (this.stunnedT > 0 && d >= Math.ceil(this.maxHp / 3)) { this.hp -= d; this.flash = 14; this.stunnedT = 0; this.stun = 0; this.st = 'idle'; this.tm = 40; }
    else {
      this.hp -= Math.round(d * this.stunMul); this.flash = 5;
      if (this.stunnedT <= 0 && this.st !== 'rage') { this.stun++; if (this.stun >= this.stunMax) { this.stunnedT = 270; this.stun = 0; this.vx = 0; this.atkBox = null; Audio2.fx('clank'); Audio2.fx('bell', 0.5); shake(6); UI.pop('STUNNED!'); UI.toast('Strike it now for a SUPER ATTACK!'); } }
    }
    if (this.phase === 1 && this.hp < this.maxHp * 0.5) { this.phase = 2; this.st = 'rage'; this.tm = 80; Audio2.fx('screech'); Audio2.fx('stinger'); shake(10); G.hurtFlash = 14; UI.toast(R.pick(PHASE_LINES)); }
    if (this.kind === 'gloam' && this.phase === 2 && this.hp < this.maxHp * 0.25) { this.phase = 3; this.st = 'rage'; this.tm = 100; Audio2.fx('screech'); Audio2.fx('stinger'); shake(12); G.hurtFlash = 18; UI.toast('Every eye opens at once.'); }
    if (this.hp <= 0) { this.hp = 0; this.dead = true; G.onBossDefeated(this); }
  }
  name() { return DUNGEONS[this.dIndex].bossName; }
  pick(list) { const opts = list.filter(a => a !== this.lastAtk || list.length === 1); const a = R.pick(opts); this.lastAtk = a; return a; }
  update() {
    this.t++; if (this.flash > 0) this.flash--;
    if (this.st === 'intro') { const it = 160 - this.tm; if (it === 30 || it === 75) Audio2.fx('heartbeat', 1.2); if (it === 104) { UI.bossTitle(this.name(), DUNGEONS[this.dIndex].bossSub); Audio2.fx('screech'); shake(7); } }
    const P = this.tgt(); if (!P) return;
    if (this.stunnedT > 0) {
      this.stunnedT--; this.atkBox = null; this.tongue = null; this.vx *= 0.8;
      if (this.flying) this.vy = this.y + this.h < this.floorY - 6 ? 1.6 : 0; else this.vy = Math.min(this.vy + GRAV, 9);
      moveBody(this, this.vx, this.vy); if (this.stunnedT === 0) { this.st = 'idle'; this.tm = 30; } return;
    }
    const sp = this.spd * (this.phase > 1 ? 1.25 : 1);
    BOSS_AI[this.ai](this, P, sp);
    if (!this.flying) { this.vy = Math.min(this.vy + GRAV, 9); }
    moveBody(this, this.vx, this.vy);
    this.x = clamp(this.x, this.arenaL - 16, this.arenaR - this.w + 16);
    if (this.st !== 'intro') for (const p of G.players) if (!p.remote && !p.downed && overlap(p, this.hurtbox())) p.hurt(this.dmg, this.cx);
    if (this.atkBox) for (const p of G.players) if (!p.remote && !p.downed && overlap(p, this.atkBox)) p.hurt(Math.round(this.dmg * 1.2), this.cx);
  }
  artPos(cx, cy, art) {
    const jit = this.phase > 1 && this.t % 9 === 0 ? R.int(-1, 1) : 0;
    return { x: Math.round(this.cx - art.w / 2 - cx) + jit, y: Math.round(this.y + this.h - art.h - cy + (this.flying ? (art.h - this.h) / 2 : 0)), flipped: this.face > 0 && !this.flying };
  }
  draw(ctx, cx, cy) {
    const art = bossPose(this.kind, this.region, this.pose, this.phase), img = this.flash > 0 ? art.flash : art.c;
    const { x, y, flipped } = this.artPos(cx, cy, art);
    const introT = this.st === 'intro' ? 160 - this.tm : 999;
    const bodyA = clamp((introT - 70) / 60, 0, 1);
    if (!this.flying && bodyA > 0) { ctx.globalAlpha = 0.45 * bodyA; ctx.fillStyle = '#000'; ctx.fillRect(x + 8, Math.round(this.floorY - cy) - 2, art.w - 16, 3); }
    ctx.globalAlpha = bodyA;
    ctx.save(); if (flipped) { ctx.translate(x * 2 + art.w, 0); ctx.scale(-1, 1); } ctx.drawImage(img, x, y); ctx.restore(); ctx.globalAlpha = 1;
    const P = this.tgt() || { cx: this.cx, cy: this.cy + 40 };
    if (this.stunnedT > 0) { const sx = x + art.w / 2, sy = y - 6, tt = this.t; G.lateDraw.push(c2 => { for (let k = 0; k < 4; k++) { const a = tt / 9 + k * Math.PI / 2; c2.fillStyle = k % 2 ? '#ffe080' : '#ffffff'; c2.fillRect(Math.round(sx + Math.cos(a) * 14), Math.round(sy + Math.sin(a) * 4), 2, 2); } if (tt % 20 < 14) drawText(c2, 'SUPER!', sx, sy - 14, '#ffe080', { align: 'center', scale: 2, outline: '#3a1a08' }); }); }
    const open = Math.max(0, Math.floor((introT - 8) / 6)), t = this.t; G.lateDraw.push(c2 => drawBossEyes(c2, art, x, y, flipped, P.cx - cx, P.cy - cy, t, open));
    if (this.tongue) { const tx = Math.round(this.tongue.x - cx), ty = Math.round(this.tongue.y - cy); ctx.fillStyle = OUTLINE; ctx.fillRect(Math.min(tx, tx + this.tongue.len) - 1, ty - 2, Math.abs(this.tongue.len) + 2, 6); ctx.fillStyle = this.kind === 'spider' ? '#e8e0d0' : '#e07080'; ctx.fillRect(Math.min(tx, tx + this.tongue.len), ty - 1, Math.abs(this.tongue.len), this.kind === 'spider' ? 2 : 4); }
  }
  light() { if (this.st === 'intro' && this.tm > 60) return null; return { r: this.kind === 'gloam' ? 80 : this.kind === 'lumen' ? 90 : 44, color: this.phase > 1 ? '#a01828' : this.kind === 'gloam' ? '#ffb040' : mix(REGIONS[this.region].glow, '#8a8a8a', 0.4), a: 0.55 }; }
  snap() { return [this.uid, 'boss', Math.round(this.x), Math.round(this.y), this.face, this.hp, this.maxHp, this.pose, this.flash > 0 ? 1 : 0, this.kind, this.dIndex, this.st === 'intro' ? this.tm : 0, this.tongue ? [Math.round(this.tongue.x), Math.round(this.tongue.y), Math.round(this.tongue.len)] : 0, this.phase, this.stunnedT, this.stun]; }
}
// helpers
function wave(b, dir, spd) { G.shots.push(new Shot(b.cx + dir * b.w / 2, b.floorY - 7, dir * spd, 0, { owner: null, dmg: b.dmg, color: REGIONS[b.region].glow, r: 6, life: 140, kind: 'wave' })); }
function orb(b, x, y, a, s, col, extra = {}) { G.shots.push(new Shot(x, y, Math.cos(a) * s, Math.sin(a) * s, Object.assign({ owner: null, dmg: b.dmg, color: col || REGIONS[b.region].glow, r: 4, life: 300, kind: 'orb' }, extra))); }
function debris(b, n) { for (let i = 0; i < n; i++) { const x = R.range(b.arenaL + 8, b.arenaR - 8); const h = new Hazard(x - 6, 2 * TS, 12, b.floorY - 2 * TS, 40 + i * 10, 0, 0, 'none'); h.onFire = () => G.shots.push(new Shot(x, 2 * TS + 4, 0, 1, { owner: null, dmg: b.dmg, color: '#b0a088', r: 5, life: 200, kind: 'rock', grav: 0.25 })); G.hazards.push(h); } }
function thornRow(b, x0, n, step, delay) { for (let i = 0; i < n; i++) G.hazards.push(new Hazard(x0 + i * step - 10, b.floorY - 30, 20, 30, delay + i * 8, 28, b.dmg, 'thorn')); }
const BOSS_AI = {
  bell(b, P, sp) {
    b.atkBox = null;
    switch (b.st) {
      case 'intro': if (--b.tm <= 0) { b.st = 'idle'; b.tm = 50; Audio2.fx('bell'); } break;
      case 'rage': b.vx = 0; b.pose = b.t % 10 < 5 ? 2 : 3; if (--b.tm <= 0) { b.st = 'idle'; b.tm = 20; for (let i = 0; i < 2; i++) spawnEnemy('mossling', b.cx + (i ? 40 : -40), b.floorY - 16, b.tier); } break;
      case 'idle': b.face = sign(P.cx - b.cx) || 1; b.vx = b.face * 0.6 * sp; b.pose = Math.floor(b.t / 20) % 2; if (--b.tm <= 0) {
        const d = Math.abs(P.cx - b.cx); const a = d < 60 ? b.pick(['swipe', 'slam', 'roll']) : b.pick(['slam', 'roll', 'toll', ...(b.tier >= 8 ? ['slam'] : [])]);
        b.st = a; b.tm = a === 'swipe' ? 22 : a === 'slam' ? 30 : a === 'roll' ? 24 : 40; b.vx = 0; } break;
      case 'swipe': b.pose = b.tm > 10 ? 2 : 3; if (b.tm < 10) b.atkBox = { x: b.face > 0 ? b.x + b.w - 4 : b.x - 30, y: b.y + 6, w: 34, h: 28 }; if (--b.tm <= 0) { b.st = 'idle'; b.tm = 40; } break;
      case 'slam': b.pose = 2; if (--b.tm <= 0) { b.vy = -8.5; b.vx = clamp((P.cx - b.cx) / 50, -4, 4) * sp; b.st = 'air'; Audio2.fx('jump', 0.6); } break;
      case 'air': b.pose = 2; if (b.onGround && b.vy >= 0) { b.vx = 0; b.pose = 3; shake(8); Audio2.fx('boom'); wave(b, -1, 3 * sp); wave(b, 1, 3 * sp); if (b.phase > 1) debris(b, 3); b.st = 'recover'; b.tm = 34; } break;
      case 'roll': b.pose = 4; if (--b.tm <= 0) { b.st = 'rolling'; b.tm = 3 + (b.phase > 1 ? 1 : 0); b.vx = b.face * 4.6 * sp; Audio2.fx('dash'); } break;
      case 'rolling': b.pose = 4; if (b.t % 4 === 0) FX.dust(b.cx, b.floorY, 2); if (b.hitX) { b.tm--; b.face *= -1; b.vx = b.face * 4.6 * sp; shake(5); Audio2.fx('bell', 0.6); debris(b, 1); if (b.tm <= 0) { b.st = 'stunned'; b.tm = 70; b.vx = 0; b.stunMul = 1.5; } } break;
      case 'stunned': b.pose = 4; b.vx = 0; if (b.t % 10 === 0) FX.text(b.cx, b.y - 8, '*', '#ffe080'); if (--b.tm <= 0) { b.st = 'idle'; b.tm = 30; b.stunMul = 1; } break;
      case 'toll': b.pose = b.tm % 20 < 10 ? 2 : 3; if (b.tm === 30) { Audio2.fx('bell'); shake(6); debris(b, 5 + b.phase * 2 + Math.floor(b.tier / 5)); FX.ring(b.cx, b.cy, '#c8a060', 70); } if (--b.tm <= 0) { b.st = 'idle'; b.tm = 50; } break;
      case 'recover': b.vx = 0; if (--b.tm <= 0) { b.st = 'idle'; b.tm = 40; } break;
    }
  },
  toad(b, P, sp) {
    b.atkBox = null; b.tongue = null;
    switch (b.st) {
      case 'intro': if (--b.tm <= 0) { b.st = 'idle'; b.tm = 40; Audio2.fx('roar', 0.6); } break;
      case 'rage': b.pose = 4; if (--b.tm <= 0) { b.st = 'idle'; b.tm = 20; } break;
      case 'idle': b.face = sign(P.cx - b.cx) || 1; b.pose = Math.floor(b.t / 25) % 2; b.vx *= 0.8; if (--b.tm <= 0) { const a = b.pick(['leap', 'tongue', 'bubbles', 'leap']); b.st = a; b.tm = a === 'leap' ? 26 : a === 'tongue' ? 22 : 30; b.jumps = b.phase > 1 ? 2 : 1; } break;
      case 'leap': b.pose = 2; b.vx = 0; if (--b.tm <= 0) { b.vy = -9; b.vx = clamp((P.cx - b.cx) / 55, -4.5, 4.5) * sp; b.st = 'air'; Audio2.fx('jump', 0.5); } break;
      case 'air': b.pose = 3; if (b.onGround && b.vy >= 0) { b.vx = 0; shake(8); Audio2.fx('boom'); wave(b, -1, 2.8 * sp); wave(b, 1, 2.8 * sp); if (--b.jumps > 0) { b.st = 'leap'; b.tm = 14; } else { b.st = 'recover'; b.tm = 40; } } break;
      case 'tongue': b.pose = 4; b.face = b.tm > 12 ? (sign(P.cx - b.cx) || 1) : b.face; if (b.tm <= 12) { const ext = Math.sin((12 - b.tm) / 12 * Math.PI) * (110 + b.tier * 2); b.tongue = { x: b.cx + b.face * 18, y: b.y + 12, len: b.face * ext }; b.atkBox = { x: Math.min(b.tongue.x, b.tongue.x + b.tongue.len), y: b.tongue.y - 3, w: Math.abs(b.tongue.len), h: 7 }; } if (--b.tm <= 0) { b.st = 'idle'; b.tm = 35; } break;
      case 'bubbles': b.pose = 4; if (b.tm % 8 === 0) orb(b, b.cx + b.face * 20, b.y + 10, -Math.PI / 2 + b.face * R.range(0.4, 1.2), 1.4 + R.next(), '#a8f0d0', { grav: -0.006, r: 5, life: 380 }); if (--b.tm <= 0) { b.st = 'idle'; b.tm = 40; } break;
      case 'recover': if (--b.tm <= 0) { b.st = 'idle'; b.tm = 30; } break;
    }
  },
  moth(b, P, sp) {
    b.pose = Math.floor(b.t / 6) % 4; b.atkBox = null; const topY = 3 * TS;
    switch (b.st) {
      case 'intro': b.y = approach(b.y, topY + 20, 1); if (--b.tm <= 0) { b.st = 'idle'; b.tm = 60; } break;
      case 'rage': b.vx = 0; b.vy = 0; if (--b.tm <= 0) { b.st = 'idle'; b.tm = 20; spawnEnemy(R.pick(['sporefly', 'bat']), b.cx - 30, b.cy, b.tier); spawnEnemy(R.pick(['sporefly', 'bat']), b.cx + 30, b.cy, b.tier); } break;
      case 'idle': { const tx = P.cx + Math.sin(b.t / 70) * 90; b.vx = clamp((tx - b.cx) * 0.02, -2, 2) * sp; b.vy = ((topY + 24 + Math.sin(b.t / 30) * 12) - b.y) * 0.05; if (--b.tm <= 0) { const a = b.pick(['dust', 'swoop', 'feathers', 'swoop']); b.st = a; b.tm = a === 'swoop' ? 30 : 50; } break; }
      case 'dust': b.vx *= 0.9; b.vy *= 0.9; if (b.tm % 7 === 0) orb(b, b.cx + R.range(-30, 30), b.cy + 10, Math.PI / 2 + R.range(-0.4, 0.4), 0.8 + R.next() * 0.6, '#e8dcc8', { r: 4, life: 400 }); if (--b.tm <= 0) { b.st = 'idle'; b.tm = 50; } break;
      case 'swoop': if (b.tm === 30) { b.sx = P.cx; b.sy = P.cy; FX.warnLine(b.cx, b.cy, P.cx, P.cy); } b.vx = 0; b.vy = -0.5; if (--b.tm <= 0) { b.st = 'diving'; const a = Math.atan2(b.sy - b.cy, b.sx - b.cx); b.vx = Math.cos(a) * 5.5 * sp; b.vy = Math.sin(a) * 5.5 * sp; b.tm = 40; Audio2.fx('dash'); } break;
      case 'diving': if (b.y + b.h > b.floorY - 6 || b.hitX || --b.tm <= 0) { b.st = 'rise'; b.tm = 40; if (b.y + b.h > b.floorY - 8) { shake(4); FX.dust(b.cx, b.floorY, 10); } } break;
      case 'rise': b.vy = -2.2; b.vx *= 0.95; if (b.y < topY + 30 || --b.tm <= 0) { b.st = 'idle'; b.tm = 50; } break;
      case 'feathers': b.vx *= 0.9; b.vy *= 0.9; if (b.tm === 25 || (b.phase > 1 && b.tm === 5)) { const a0 = Math.atan2(P.cy - b.cy, P.cx - b.cx), n = 5 + Math.floor(b.tier / 6); for (let i = 0; i < n; i++) orb(b, b.cx, b.cy, a0 + (i - (n - 1) / 2) * 0.22, 3 * sp, '#f0e8d8', { r: 3 }); Audio2.fx('shoot'); } if (--b.tm <= 0) { b.st = 'idle'; b.tm = 40; } break;
    }
  },
  regent(b, P, sp) {
    b.atkBox = null;
    switch (b.st) {
      case 'intro': if (--b.tm <= 0) { b.st = 'idle'; b.tm = 40; Audio2.fx('roar', 0.5); } break;
      case 'rage': b.pose = 1; b.vx = 0; if (--b.tm <= 0) { b.st = 'idle'; b.tm = 10; } break;
      case 'idle': b.face = sign(P.cx - b.cx) || 1; b.pose = 0; const d = Math.abs(P.cx - b.cx); b.vx = d > 90 ? b.face * 1.1 * sp : d < 50 ? -b.face * 0.8 : 0;
        if (--b.tm <= 0) { const a = b.pick(['lunge', 'thorns', 'dive', ...(b.phase > 1 || b.tier >= 12 ? ['embers'] : [])]); b.st = a; b.tm = a === 'lunge' ? 26 : a === 'thorns' ? 30 : a === 'dive' ? 20 : 50; b.vx = 0; } break;
      case 'lunge': b.pose = 1; b.vx = 0; if (b.tm === 20) { FX.glint(b.cx - b.face * 12, b.y + 4); Audio2.fx('crystal', 0.5); } if (--b.tm <= 0) { b.st = 'lunging'; b.tm = 22; Audio2.fx('dash'); } break;
      case 'lunging': b.pose = 2; b.vx = b.face * 7 * sp; b.atkBox = { x: b.face > 0 ? b.x + b.w : b.x - 30, y: b.y + 26, w: 30, h: 8 }; if (b.t % 2 === 0) FX.after(b); if (b.hitX || --b.tm <= 0) { b.vx = 0; if (b.phase > 1 && R.chance(0.5)) { b.st = 'thorns'; b.tm = 20; } else { b.st = 'recover'; b.tm = 30; } } break;
      case 'thorns': b.pose = 3; if (b.tm === 20) { const dir = sign(P.cx - b.cx) || 1, n = 4 + Math.floor(b.tier / 5) + (b.phase > 1 ? 2 : 0); thornRow(b, b.cx + dir * 30, n, dir * 30, 36); Audio2.fx('roar', 0.3); } if (--b.tm <= 0) { b.st = 'recover'; b.tm = 50; } break;
      case 'dive': b.pose = 3; if (b.tm === 20) { b.vy = -11; Audio2.fx('jump'); } if (--b.tm <= 0 && b.vy > -1) { b.st = 'hang'; b.tm = 30; b.vy = 0; b.tx = P.cx; G.hazards.push(new Hazard(P.cx - 12, 2 * TS, 24, b.floorY - 2 * TS, 30, 0, 0, 'none')); } break;
      case 'hang': b.pose = 3; b.vy = -GRAV; b.x = approach(b.x, b.tx - b.w / 2, 6); if (--b.tm <= 0) { b.st = 'plunge'; b.vy = 12; } break;
      case 'plunge': b.pose = 3; if (b.onGround) { shake(9); Audio2.fx('boom'); wave(b, -1, 3.4); wave(b, 1, 3.4); b.st = 'recover'; b.tm = 40; } break;
      case 'embers': b.pose = 1; if (b.tm % 6 === 0) G.shots.push(new Shot(R.range(b.arenaL, b.arenaR), 2 * TS + 2, R.range(-0.4, 0.4), 1.5, { owner: null, dmg: b.dmg, color: '#ff8040', r: 3, life: 300, kind: 'ember', grav: 0.04 })); if (--b.tm <= 0) { b.st = 'idle'; b.tm = 30; } break;
      case 'recover': b.vx = 0; b.pose = 0; if (--b.tm <= 0) { b.st = 'idle'; b.tm = 30; } break;
    }
  },
  lumen(b, P, sp) {
    b.pose = Math.floor(b.t / 9) % 4; const topY = 3 * TS;
    switch (b.st) {
      case 'intro': b.y = approach(b.y, topY, 0.8); if (--b.tm <= 0) { b.st = 'idle'; b.tm = 60; Audio2.fx('bell', 0.7); } break;
      case 'rage': b.vx = 0; b.vy = 0; if (--b.tm <= 0) { b.st = 'idle'; b.tm = 20; spawnEnemy('wisp', b.cx - 50, b.cy, b.tier); spawnEnemy('wisp', b.cx + 50, b.cy, b.tier); } break;
      case 'idle': { const tx = (b.arenaL + b.arenaR) / 2 + Math.sin(b.t / 90) * 140; b.vx = clamp((tx - b.cx) * 0.02, -1.6, 1.6); b.vy = ((topY + Math.sin(b.t / 40) * 14) - b.y) * 0.05;
        if (--b.tm <= 0) { const a = b.pick(['burst', 'stream', 'dive', 'sweep']); b.st = a; b.tm = a === 'burst' ? 40 : a === 'stream' ? 40 : a === 'dive' ? 30 : 46; } break; }
      case 'burst': b.vx *= 0.9; b.vy *= 0.9; if (b.tm === 20 || (b.phase > 1 && b.tm === 1)) { const n = 8 + Math.floor(b.tier / 4) * 2 + (b.phase > 1 ? 4 : 0), off = b.t * 0.05; for (let i = 0; i < n; i++) orb(b, b.cx, b.cy, off + i / n * Math.PI * 2, 1.6 * sp); Audio2.fx('shoot'); } if (--b.tm <= 0) { b.st = 'idle'; b.tm = 50; } break;
      case 'stream': b.vx *= 0.9; b.vy *= 0.9; if (b.tm % 8 === 0) { const a = Math.atan2(P.cy - b.cy, P.cx - b.cx); orb(b, b.cx, b.cy + 10, a, 2.6 * sp); Audio2.fx('shoot', 0.5); } if (--b.tm <= 0) { b.st = 'idle'; b.tm = 50; } break;
      case 'dive': b.vy = -4; b.vx = 0; if (b.y < -b.h - 10 || --b.tm <= 0) { b.st = 'aim'; b.tm = 40; b.x = P.cx - b.w / 2; G.hazards.push(new Hazard(P.cx - 24, 0, 48, b.floorY, 40, 0, 0, 'none')); } break;
      case 'aim': b.vy = 0; if (--b.tm <= 0) { b.st = 'crash'; b.vy = 9; } break;
      case 'crash': if (b.y + b.h > b.floorY - 4) { b.vy = 0; shake(9); Audio2.fx('boom'); for (let i = 0; i < 6; i++) orb(b, b.cx, b.floorY - 10, -Math.PI + i / 5 * Math.PI, 2.2); b.st = 'rise'; b.tm = 60; } break;
      case 'rise': b.vy = -1.8; if (b.y < topY || --b.tm <= 0) { b.st = 'idle'; b.tm = 40; } break;
      case 'sweep': b.vx *= 0.9; b.vy *= 0.9; if (b.tm === 46) { G.hazards.push(new Hazard(b.arenaL - 16, b.floorY - 22, b.arenaR - b.arenaL + 32, 14, 46, 16, b.dmg, 'sweep')); if (b.phase > 1) G.hazards.push(new Hazard(b.arenaL - 16, b.floorY - 70, b.arenaR - b.arenaL + 32, 14, 76, 16, b.dmg, 'sweep')); } if (--b.tm <= 0) { b.st = 'idle'; b.tm = 50; } break;
    }
  },
  gloam(b, P, sp) {
    b.pose = Math.floor(b.t / 10) % 4; const topY = 3 * TS, midX = (b.arenaL + b.arenaR) / 2;
    switch (b.st) {
      case 'intro': b.y = approach(b.y, topY, 0.6); if (--b.tm <= 0) { b.st = 'idle'; b.tm = 60; Audio2.fx('roar'); } break;
      case 'rage': b.vx = 0; b.vy = 0; if (b.tm % 20 === 0) FX.ring(b.cx, b.cy, '#b89cff', 80); if (--b.tm <= 0) { b.st = 'idle'; b.tm = 20; for (let i = 0; i < b.phase; i++) spawnEnemy('shade', midX + (i - 0.5) * 120, b.floorY - 60, b.tier); } break;
      case 'idle': b.vx = clamp((midX + Math.sin(b.t / 100) * 120 - b.cx) * 0.02, -1.4, 1.4); b.vy = ((topY + Math.sin(b.t / 50) * 10) - b.y) * 0.05;
        if (--b.tm <= 0) { const pool = ['burst', 'thorns', 'sweep', 'stream', ...(b.phase > 1 ? ['rain', 'pillars'] : [])]; const a = b.pick(pool); b.st = a; b.tm = 60; } break;
      case 'burst': b.vx *= 0.9; if (b.tm % 20 === 0) { const n = 12 + b.phase * 4; for (let i = 0; i < n; i++) orb(b, b.cx, b.cy, b.t * 0.03 + i / n * Math.PI * 2, 1.7, i % 2 ? '#ffb040' : '#b89cff'); Audio2.fx('shoot'); } if (--b.tm <= 0) { b.st = 'idle'; b.tm = 50 - b.phase * 10; } break;
      case 'stream': if (b.tm % 6 === 0) orb(b, b.cx, b.cy + 20, Math.atan2(P.cy - b.cy, P.cx - b.cx) + Math.sin(b.t / 5) * 0.2, 3, '#ffb040'); if (--b.tm <= 0) { b.st = 'idle'; b.tm = 40; } break;
      case 'thorns': if (b.tm === 60) { thornRow(b, b.arenaL + 20, 6 + b.phase * 2, 40, 40); if (b.phase > 2) thornRow(b, b.arenaL + 40, 6, 40, 90); } if (--b.tm <= 0) { b.st = 'idle'; b.tm = 30; } break;
      case 'sweep': if (b.tm === 60) { G.hazards.push(new Hazard(b.arenaL - 16, b.floorY - 22, b.arenaR - b.arenaL + 32, 14, 46, 16, b.dmg, 'sweep')); if (b.phase > 1) G.hazards.push(new Hazard(b.arenaL - 16, b.floorY - 80, b.arenaR - b.arenaL + 32, 14, 80, 16, b.dmg, 'sweep')); } if (--b.tm <= 0) { b.st = 'idle'; b.tm = 30; } break;
      case 'rain': if (b.tm % 4 === 0) G.shots.push(new Shot(R.range(b.arenaL, b.arenaR), 2 * TS + 2, 0, 1.2, { owner: null, dmg: b.dmg, color: '#b89cff', r: 3, life: 300, kind: 'ember', grav: 0.05 })); if (--b.tm <= 0) { b.st = 'idle'; b.tm = 30; } break;
      case 'pillars': if (b.tm === 60) for (let i = 0; i < 4; i++) { const x = R.range(b.arenaL, b.arenaR); G.hazards.push(new Hazard(x - 10, 2 * TS, 20, b.floorY - 2 * TS, 40 + i * 12, 22, b.dmg, 'pillar')); } if (--b.tm <= 0) { b.st = 'idle'; b.tm = 30; } break;
    }
  }
};
function startBoss(kind, dIndex, x, y) {
  const b = new Boss(kind, dIndex, x, y); G.boss = b; G.enemies.push(b); G.bossActive = true;
  Audio2.play(dIndex === 19 ? 'final' : 'boss'); Audio2.fx('stinger'); Audio2.fx('drone');
}
