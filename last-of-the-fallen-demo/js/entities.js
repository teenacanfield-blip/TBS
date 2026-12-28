// ===== Puzzle entities =====
'use strict';
const ENT = {}; // type -> class
class Ent {
  constructor(s) { Object.assign(this, s); this.w = this.w || 16; this.h = this.h || 16; this.t = 0; this.on = false; this.hittable = false; }
  init() { }
  update() { this.t++; }
  draw(ctx, cx, cy) { }
  solid() { return null; }
  hit(src) { }
  flagKey() { return G.room.id + ':' + this.id; }
  flag() { return !!G.save.flags[this.flagKey()]; }
  setFlag() { if (!G.save.flags[this.flagKey()]) { G.save.flags[this.flagKey()] = 1; Net.syncFlag && Net.syncFlag(this.flagKey()); } }
  rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
  netState() { return this.on ? 1 : 0; } setNetState(v) { this.on = !!v; }
}
function evalCond(c) {
  if (!c) return true;
  if (c.all) return c.all.every(isOn);
  if (c.any) return c.any.some(isOn);
  if (c.not) return !c.not.some(isOn);
  return false;
}
function isOn(id) {
  if (id === 'boss:active') return !!G.bossActive;
  if (id.endsWith(':active')) { const e = G.entById.get(id.slice(0, -7)); return !!(e && e.active); }
  const e = G.entById.get(id); return !!(e && e.on);
}
function bodiesOn(r) {
  const out = [];
  for (const p of G.players) if (!p.downed && overlap(p, r)) out.push(p);
  for (const e of G.ents) if (e.type === 'block' && overlap(e, r)) out.push(e);
  for (const e of G.enemies) if (!e.flying && !e.dead && overlap(e, r)) out.push(e);
  return out;
}

ENT.lever = class extends Ent {
  init() { this.hittable = true; this.timer = 0; this.ang = -1; }
  hit() {
    if (this.on && !this.timed) return;
    this.on = true; this.timer = this.timed ? Math.round(this.timed / DIFF().haz) : 0; Audio2.fx('lever'); FX.burst(this.cx, this.y + 4, '#ffe8a0', 6); shake(2);
  }
  update() {
    super.update(); this.ang = approach(this.ang, this.on ? 1 : -1, 0.25);
    if (this.timed && this.on && !Net.isGuest) { this.timer--; if (this.timer % 30 === 0) Audio2.fx('tick', this.timer < 90 ? 1.6 : 1); if (this.timer <= 0) { this.on = false; Audio2.fx('lever', 0.6); } }
  }
  netState() { return this.on ? (this.timer || 1) : 0; } setNetState(v) { this.on = v > 0; this.timer = v; }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    ctx.fillStyle = '#2a2622'; ctx.fillRect(x + 3, y + 11, 10, 5); ctx.fillStyle = '#5a524a'; ctx.fillRect(x + 3, y + 11, 10, 1); ctx.fillStyle = '#07070b'; ctx.fillRect(x + 2, y + 15, 12, 1);
    const ex = x + 8 + Math.round(this.ang * 5), ey = y + 3;
    ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 8, y + 12); ctx.lineTo(ex, ey + 2); ctx.stroke();
    ctx.fillStyle = this.on ? '#ffd070' : '#a04030'; ctx.fillRect(ex - 2, ey, 4, 4); ctx.fillStyle = OUTLINE; ctx.fillRect(ex - 2, ey + 4, 4, 1);
    if (this.timed && this.on) { const n = Math.ceil(this.timer / (this.timed / DIFF().haz) * 8); for (let i = 0; i < 8; i++) { ctx.fillStyle = i < n ? '#ffd070' : '#3a3028'; ctx.fillRect(x + i * 2, y - 4, 1, 2); } }
  }
  light() { return this.on ? { r: 26, color: '#ffd070', a: 0.5 } : null; }
};
ENT.plate = class extends Ent {
  init() { this.was = false; }
  update() {
    super.update();
    const r = { x: this.x + 1, y: this.y + 10, w: 14, h: 6 }, bodies = bodiesOn(r), held = bodies.some(e => e.type === 'block'); // only a stone block is heavy enough: standing on it yourself does not count
    this.sag = !held && bodies.length > 0;
    if (this.sag && !this.on && !(this.told > this.t) && bodies.some(p => G.players.includes(p) && !p.remote)) { this.told = this.t + 300; UI.toast('You are too light. It needs a stone block.'); }
    if (Net.isGuest) return;
    this.on = held;
    if (this.on !== this.was) { Audio2.fx(this.on ? 'lever' : 'step', 0.7); this.was = this.on; }
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy) + (this.on ? 14 : this.sag ? 13 : 12);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x, y - 1, 16, 1); ctx.fillStyle = this.on ? '#8ad0a0' : '#6a6460'; ctx.fillRect(x + 1, y, 14, 16 - (y - Math.round(this.y - cy)));
    ctx.fillStyle = this.on ? '#c8ffd8' : '#9a948c'; ctx.fillRect(x + 1, y, 14, 1); ctx.fillStyle = this.on ? '#effff4' : '#4a4440'; ctx.fillRect(x + 6, y + 1, 4, 1);
  }
  light() { return this.on ? { r: 22, color: '#8ad0a0', a: 0.45 } : null; }
};
ENT.block = class extends Ent {
  init() { this.sx = this.x; this.sy = this.y; this.vx = 0; this.vy = 0; this.pushed = 0; }
  reset() { this.x = this.sx; this.y = this.sy; this.vy = 0; FX.burst(this.cx, this.cy, '#c8d8ff', 10); }
  solid() { return { x: this.x, y: this.y, w: 16, h: 16, ent: this }; }
  push(dir, spd) {
    if (!this.onGround) return false;
    const ox = this.x; moveBody(this, dir * spd, 0); this.pushed = 6;
    if (Math.abs(this.x - ox) > 0.01 && G.frame % 14 === 0) Audio2.fx('step', 1.4);
    return Math.abs(this.x - ox) > 0.01;
  }
  update() {
    super.update(); if (Net.isGuest) return;
    this.vy = Math.min(this.vy + 0.4, 7); const wasG = this.onGround;
    moveBody(this, 0, this.vy);
    if (!this.onGround && this.pushed <= 0) this.x = approach(this.x, Math.round(this.x / TS) * TS, 0.5);
    if (this.onGround && !wasG && this.t > 5) { Audio2.fx('land', 1.5); shake(1); }
    if (this.pushed > 0) this.pushed--;
    if (this.y > G.room.h * TS + 40) this.reset();
  }
  netState() { return [Math.round(this.x), Math.round(this.y)]; } setNetState(v) { this.x = v[0]; this.y = v[1]; }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), pal = REGIONS[G.room.region];
    ctx.fillStyle = OUTLINE; ctx.fillRect(x, y, 16, 16);
    ctx.fillStyle = mix(pal.rock[3], '#8a8070', 0.4); ctx.fillRect(x + 1, y + 1, 14, 14);
    ctx.fillStyle = shade(mix(pal.rock[3], '#8a8070', 0.4), 0.25); ctx.fillRect(x + 1, y + 1, 14, 2); ctx.fillRect(x + 1, y + 1, 2, 14);
    ctx.fillStyle = shade(mix(pal.rock[3], '#8a8070', 0.4), -0.3); ctx.fillRect(x + 1, y + 13, 14, 2); ctx.fillRect(x + 13, y + 1, 2, 14);
    ctx.fillStyle = pal.accent; ctx.fillRect(x + 6, y + 6, 4, 4); ctx.fillStyle = OUTLINE; ctx.fillRect(x + 7, y + 7, 2, 2);
  }
};
ENT.door = class extends Ent {
  init() { this.h = (this.h || 4) * TS; this.open = 0; this.wasOpen = false; if (this.latch && this.flag()) this.open = 1; }
  target() {
    if (this.latch && this.flag()) return true;
    if (this.lock) {
      if (G.save.flags[G.room.id + ':' + this.lock] && G.players.some(p => !p.remote && Math.abs(p.cx - this.cx) < 28)) { this.setFlag(); UI.toast('The key turns. The lock gives way.'); Audio2.fx('chest'); return true; }
      return false;
    }
    if (this.bosskey !== undefined) {
      if (G.save.flags['bk' + this.bosskey]) for (const p of G.players) if (!p.remote && Math.abs(p.cx - this.cx) < 22 && p.y + p.h > this.y) { this.setFlag(); UI.toast('The great door yields to the key.'); return true; }
      return false;
    }
    return evalCond(this.cond);
  }
  update() {
    super.update();
    const tgt = this.target();
    if (tgt && this.latchOnPass && !this.flag()) for (const p of G.players) if (!p.remote && p.x > this.x + 18 && this.open > 0.7) this.setFlag();
    if (tgt && !this.wasOpen) { Audio2.fx('door'); shake(2); if (this.id && this.id.endsWith('door') && this.t > 2) Audio2.fx('solve'); }
    if (!tgt && this.wasOpen) Audio2.fx('door', 0.7);
    this.wasOpen = tgt;
    this.open = approach(this.open, tgt ? 1 : 0, tgt ? 0.06 : 0.06);
    // do not crush: if closing onto a player, hold
    if (!tgt) for (const p of G.players) if (overlap(p, this.solid() || { x: 0, y: 0, w: 0, h: 0 })) { this.open = Math.min(1, this.open + 0.06); }
  }
  solid() { const hh = Math.round(this.h * (1 - this.open)); return hh > 2 ? { x: this.x + 3, y: this.y, w: 10, h: hh, ent: this } : null; }
  netState() { return Math.round(this.open * 100); } setNetState(v) { }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), hh = Math.round(this.h * (1 - this.open)), pal = REGIONS[G.room.region];
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 4, 18, 4); ctx.fillStyle = pal.rock[2]; ctx.fillRect(x, y - 3, 16, 2);
    if (hh <= 0) return;
    const boss = this.bosskey !== undefined;
    for (let i = 0; i < 4; i++) { ctx.fillStyle = OUTLINE; ctx.fillRect(x + 2 + i * 3, y, 3, hh); ctx.fillStyle = boss ? '#7a5a3a' : '#4a4e58'; ctx.fillRect(x + 3 + i * 3, y, 1, hh - 1); ctx.fillStyle = boss ? '#a07a48' : '#6a707c'; ctx.fillRect(x + 3 + i * 3, y, 1, 2); }
    for (let yy = y + 6; yy < y + hh - 2; yy += 12) { ctx.fillStyle = OUTLINE; ctx.fillRect(x + 1, yy, 14, 3); ctx.fillStyle = boss ? '#a07a48' : '#5a5f6a'; ctx.fillRect(x + 2, yy + 1, 12, 1); }
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 1, y + hh - 2, 14, 2);
    if (boss) { ctx.drawImage(ITEM.bosskey, x + 3, y + Math.min(hh - 16, 20)); }
    if (this.lock) { const ly = y + Math.min(hh - 12, 22); ctx.fillStyle = OUTLINE; ctx.fillRect(x + 3, ly, 10, 9); ctx.fillStyle = '#c8a050'; ctx.fillRect(x + 4, ly + 1, 8, 7); ctx.fillStyle = OUTLINE; ctx.fillRect(x + 7, ly + 3, 2, 3); ctx.strokeStyle = '#c8a050'; ctx.lineWidth = 1; ctx.strokeRect(x + 5.5, ly - 3.5, 5, 4); }
  }
};
ENT.colorstate = class extends Ent { init() { G.colorState[this.group] = G.colorState[this.group] || this.initColor || 'blue'; } };
ENT.crystal = class extends Ent {
  init() { this.hittable = true; this.cd = 0; }
  hit() { if (this.cd > 0) return; this.cd = 18; const g = this.group; G.colorState[g] = G.colorState[g] === 'red' ? 'blue' : 'red'; Audio2.fx('crystal'); FX.burst(this.cx, this.cy, G.colorState[g] === 'red' ? '#ff6070' : '#60a0ff', 12); }
  update() { super.update(); if (this.cd > 0) this.cd--; }
  draw(ctx, cx, cy) {
    const red = G.colorState[this.group] === 'red', x = Math.round(this.x - cx) + 8, y = Math.round(this.y - cy) + 8 + Math.round(Math.sin(this.t / 20) * 1.5);
    const c1 = red ? '#e04050' : '#4070e0', c2 = red ? '#ffa0a8' : '#a8c8ff';
    ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 8); ctx.lineTo(x - 6, y); ctx.fill();
    ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 5, y); ctx.fill();
    ctx.fillStyle = c2; ctx.fillRect(x - 2, y - 3, 2, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, y - 3, 1, 1);
  }
  light() { return { r: 30, color: G.colorState[this.group] === 'red' ? '#ff6070' : '#60a0ff', a: 0.55 }; }
};
ENT.cblock = class extends Ent {
  init() { this.pending = false; }
  active() { return G.colorState[this.group] === this.color; }
  update() {
    super.update();
    if (this.active()) { if (!this.isSolid) { const blocked = G.players.some(p => overlap(p, this)) || G.ents.some(e => e.type === 'block' && overlap(e, this)); if (!blocked) this.isSolid = true; } }
    else this.isSolid = false;
  }
  solid() { return this.isSolid ? { x: this.x, y: this.y, w: 16, h: 16, ent: this } : null; }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), red = this.color === 'red';
    const c1 = red ? '#b03040' : '#3050b0', c2 = red ? '#ff7080' : '#7098ff', c0 = red ? '#601820' : '#182860';
    if (this.isSolid) {
      ctx.fillStyle = OUTLINE; ctx.fillRect(x, y, 16, 16); ctx.fillStyle = c1; ctx.fillRect(x + 1, y + 1, 14, 14); ctx.fillStyle = c2; ctx.fillRect(x + 1, y + 1, 14, 1); ctx.fillRect(x + 1, y + 1, 1, 14);
      ctx.fillStyle = c0; ctx.fillRect(x + 1, y + 14, 14, 1); ctx.fillRect(x + 14, y + 1, 1, 14); ctx.fillStyle = c2; ctx.fillRect(x + 6, y + 6, 4, 4);
    } else { ctx.fillStyle = c1; for (let i = 0; i < 16; i += 3) { ctx.fillRect(x + i, y, 1, 1); ctx.fillRect(x + i, y + 15, 1, 1); ctx.fillRect(x, y + i, 1, 1); ctx.fillRect(x + 15, y + i, 1, 1); } }
  }
};
ENT.mirror = class extends Ent {
  init() { this.hittable = true; this.cd = 0; this.start = this.m; }
  hit() { if (this.cd > 0) return; this.cd = 15; this.m = this.m === '/' ? '\\' : '/'; Audio2.fx('clank'); FX.burst(this.cx, this.cy, '#e8f0ff', 6); }
  update() { super.update(); if (this.cd > 0) this.cd--; }
  netState() { return this.m === '/' ? 1 : 0; } setNetState(v) { this.m = v ? '/' : '\\'; }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    ctx.fillStyle = '#3a3632'; ctx.fillRect(x + 6, y + 12, 4, 4); ctx.fillStyle = OUTLINE; ctx.fillRect(x + 5, y + 15, 6, 1);
    for (let i = 0; i < 14; i++) { const px = this.m === '/' ? x + 1 + i : x + 14 - i, py = y + 14 - i; ctx.fillStyle = OUTLINE; ctx.fillRect(px - 1, py - 1, 3, 3); }
    for (let i = 0; i < 14; i++) { const px = this.m === '/' ? x + 1 + i : x + 14 - i, py = y + 14 - i; ctx.fillStyle = i % 4 === 0 ? '#ffffff' : '#a8c0d8'; ctx.fillRect(px, py, 1, 1); ctx.fillStyle = '#6a7a8a'; ctx.fillRect(px + (this.m === '/' ? 1 : -1), py, 1, 1); }
  }
};
const DIRV = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] };
const REFLECT = { '/': { r: 'u', u: 'r', l: 'd', d: 'l' }, '\\': { r: 'd', d: 'r', l: 'u', u: 'l' } };
ENT.emitter = class extends Ent {
  update() {
    super.update();
    let tx = Math.floor(this.x / TS), ty = Math.floor(this.y / TS), dir = this.dir; this.path = [[this.cx, this.cy]];
    const cells = new Map(); for (const e of G.ents) if (e.type === 'mirror' || e.type === 'receiver') cells.set(Math.floor(e.x / TS) + ',' + Math.floor(e.y / TS), e);
    for (let n = 0; n < 160; n++) {
      tx += DIRV[dir][0]; ty += DIRV[dir][1];
      const px = tx * TS + 8, py = ty * TS + 8;
      if (tx < 0 || ty < 0 || tx >= G.room.w || ty >= G.room.h) { this.path.push([px, py]); break; }
      const e = cells.get(tx + ',' + ty);
      const blocked = isSolidT(tileAt(tx, ty)) || G.solids.some(s => !s.oneway && s.ent && s.ent.type !== 'mirror' && px >= s.x && px < s.x + s.w && py >= s.y && py < s.y + s.h);
      if (blocked) { this.path.push([px - DIRV[dir][0] * 8, py - DIRV[dir][1] * 8]); break; }
      if (e && e.type === 'receiver') { e.lit = 3; this.path.push([px, py]); break; }
      if (e && e.type === 'mirror') { this.path.push([px, py]); dir = REFLECT[e.m][dir]; }
    }
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    if (this.path && this.path.length > 1) {
      const flick = 0.75 + Math.sin(this.t / 3) * 0.15;
      for (const [w, col, a] of [[5, '#ffb050', 0.25 * flick], [3, '#ffd890', 0.6], [1, '#fffbe8', 1]]) {
        ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(Math.round(this.path[0][0] - cx) + 0.5, Math.round(this.path[0][1] - cy) + 0.5);
        for (const p of this.path) ctx.lineTo(Math.round(p[0] - cx) + 0.5, Math.round(p[1] - cy) + 0.5); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 1, y + 2, 14, 12); ctx.fillStyle = '#5a524a'; ctx.fillRect(x + 2, y + 3, 12, 10); ctx.fillStyle = '#ffd890'; ctx.fillRect(x + 5, y + 6, 6, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x + 6, y + 7, 2, 2);
  }
  light() { return { r: 30, color: '#ffc070', a: 0.6 }; }
  beamLights() { return this.path || []; }
};
ENT.receiver = class extends Ent {
  init() { this.lit = 0; }
  update() { super.update(); if (Net.isGuest) { if (this.lit > 0) this.lit--; return; } const was = this.on; this.on = this.lit > 0; if (this.lit > 0) this.lit--; if (this.on && !was) { Audio2.fx('crystal'); FX.burst(this.cx, this.cy, '#ffe8a0', 14); } }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 1, y + 1, 14, 14); ctx.fillStyle = '#4a4440'; ctx.fillRect(x + 2, y + 2, 12, 12);
    ctx.fillStyle = this.on ? '#ffe8a0' : '#2a2430'; ctx.beginPath(); ctx.arc(x + 8, y + 8, 4, 0, 7); ctx.fill(); if (this.on) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 7, y + 6, 2, 2); }
  }
  light() { return this.on ? { r: 40, color: '#ffd890', a: 0.7 } : null; }
};
// glyphs for braziers / murals / runes
function drawGlyph(ctx, g, x, y, col) {
  ctx.fillStyle = col;
  const P = (a, b) => ctx.fillRect(x + a, y + b, 1, 1);
  switch (g) {
    case 0: for (let a = 0; a < 16; a++) P(3 + Math.round(Math.cos(a / 16 * 6.28) * 3), 3 + Math.round(Math.sin(a / 16 * 6.28) * 3)); break; // circle
    case 1: for (let i = 0; i < 7; i++) { P(3 - Math.floor(i / 2), i); P(3 + Math.floor(i / 2), i); P(i, 6); } break; // triangle
    case 2: for (let i = 0; i < 7; i++) { P(i, 0); P(i, 6); P(0, i); P(6, i); } break; // square
    case 3: for (let i = 0; i < 4; i++) { P(3 - i, i); P(3 + i, i); P(3 - i, 6 - i); P(3 + i, 6 - i); } break; // diamond
    case 4: for (let i = 0; i < 7; i++) { P(3, i); P(i, 3); } break; // cross
    case 5: for (let i = 0; i < 7; i++) { P(i, i); P(6 - i, i); } P(3, 0); P(3, 6); break; // star
  }
}
const GLYPH_COL = ['#ffd070', '#ff8a70', '#90e0a0', '#90c8ff', '#e0a0ff', '#fff0c0'];
ENT.brazier = class extends Ent {
  init() { this.hittable = true; this.lit = false; this.timer = 0; }
  group_() { return G.ents.find(e => e.type === 'brazgroup' && e.group === this.group); }
  hit() {
    const grp = this.group_(); if (!grp || grp.on || this.lit) return;
    this.lit = true; this.timer = this.burn || 0; Audio2.fx('fire'); FX.burst(this.cx, this.y + 4, '#ffb050', 10);
    grp.lightUp(this);
  }
  update() {
    super.update();
    if (this.lit && this.burn && !this.group_()?.on) { this.timer--; if (this.timer <= 0) { const g = this.group_(); if (g) g.fail(true); } }
    if (this.lit && G.frame % 4 === 0) FX.ember(this.cx + R.range(-2, 2), this.y + 2);
  }
  netState() { return this.lit ? 1 : 0; } setNetState(v) { this.lit = !!v; }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 2, y + 6, 12, 5); ctx.fillRect(x + 5, y + 10, 6, 6);
    ctx.fillStyle = '#6a5a48'; ctx.fillRect(x + 3, y + 7, 10, 3); ctx.fillStyle = '#4a3e32'; ctx.fillRect(x + 6, y + 10, 4, 5); ctx.fillStyle = '#8a7a62'; ctx.fillRect(x + 3, y + 7, 10, 1);
    drawGlyph(ctx, this.glyph, x + 4, y - 10, this.lit ? GLYPH_COL[this.glyph] : '#5a5560');
    if (this.lit) {
      const f = Math.sin(this.t / 4) > 0 ? 1 : 0;
      ctx.fillStyle = '#ff7030'; ctx.fillRect(x + 4, y + 1 + f, 8, 6 - f); ctx.fillStyle = '#ffc050'; ctx.fillRect(x + 6, y - 1 + f, 4, 7 - f); ctx.fillStyle = '#fff4c0'; ctx.fillRect(x + 7, y + 3, 2, 3);
      if (this.burn && !this.group_()?.on) { const n = Math.ceil(this.timer / this.burn * 6); ctx.fillStyle = '#ffd070'; for (let i = 0; i < n; i++) ctx.fillRect(x + 2 + i * 2, y + 17, 1, 1); }
    }
  }
  light() { return this.lit ? { r: 56, color: '#ffa040', a: 0.9, flicker: 0.2 } : null; }
};
ENT.brazgroup = class extends Ent {
  init() { this.progress = 0; if (this.flag()) { this.on = true; this.progress = this.order.length; setTimeout(() => G.ents.forEach(e => { if (e.type === 'brazier' && e.group === this.group) e.lit = true; }), 0); } }
  lightUp(b) {
    if (b.glyph === this.order[this.progress]) {
      this.progress++;
      if (this.progress >= this.order.length) { this.on = true; this.setFlag(); Audio2.fx('solve'); UI.toast('The flames burn as one.'); }
    } else this.fail(false);
  }
  fail(timeout) {
    Audio2.fx('wrong'); UI.toast(timeout ? 'A flame gutters out... the rite is broken.' : 'The flames recoil. That was not the order.');
    this.progress = 0; for (const e of G.ents) if (e.type === 'brazier' && e.group === this.group && e.lit) { e.lit = false; FX.burst(e.cx, e.y + 4, '#606070', 8); }
  }
  netState() { return this.on ? 1 : 0; } setNetState(v) { this.on = !!v; }
};
ENT.mural = class extends Ent {
  draw(ctx, cx, cy) {
    const n = this.seq.length, w = 6 + n * 10, x = Math.round(this.x - cx), y = Math.round(this.y - cy) - 10;
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, w + 2, 22); ctx.fillStyle = '#3a3640'; ctx.fillRect(x, y, w, 20); ctx.fillStyle = '#4a4650'; ctx.fillRect(x, y, w, 1);
    this.seq.forEach((g, i) => { drawGlyph(ctx, g, x + 4 + i * 10, y + 4, GLYPH_COL[g]); ctx.fillStyle = '#8a8490'; ctx.fillRect(x + 7 + i * 10, y + 14, 1, 1); if (i < n - 1) { ctx.fillRect(x + 11 + i * 10, y + 7, 2, 1); } });
    if (this.timed) { ctx.fillStyle = '#ffd070'; ctx.fillRect(x + w - 5, y + 14, 3, 1); ctx.fillRect(x + w - 4, y + 15, 1, 2); ctx.fillRect(x + w - 5, y + 17, 3, 1); }
    if (this.reverse) drawText(ctx, '\u2190', x + 2, y - 9, '#ff6070', { outline: OUTLINE });
  }
};
ENT.runeplate = class extends Ent {
  init() { this.flash = 0; this.was = false; }
  update() {
    super.update(); if (this.flash > 0) this.flash--;
    const pressed = G.players.some(p => !p.downed && !p.remote && overlap(p, { x: this.x + 2, y: this.y + 8, w: 12, h: 8 }) && p.onGround);
    if (pressed && !this.was) { const st = G.ents.find(e => e.type === 'runestone' && e.group === this.group); if (st) st.answer(this); }
    this.was = pressed;
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy) + 13, lit = this.flash > 0 || this.was;
    ctx.fillStyle = OUTLINE; ctx.fillRect(x, y - 1, 16, 4); ctx.fillStyle = lit ? GLYPH_COL[this.rune] : '#4a4650'; ctx.fillRect(x + 1, y, 14, 3);
    drawGlyph(ctx, this.rune, x + 4, y - 11, lit ? GLYPH_COL[this.rune] : '#5a5560');
  }
  light() { return this.flash > 0 || this.was ? { r: 34, color: GLYPH_COL[this.rune], a: 0.7 } : null; }
};
const RUNE_NOTES = [62, 66, 69, 74];
ENT.runestone = class extends Ent {
  init() { this.hittable = true; this.playing = -1; this.input = 0; this.cool = 0; if (this.flag()) this.on = true; }
  plates() { return G.ents.filter(e => e.type === 'runeplate' && e.group === this.group); }
  hit() { if (this.on || this.playing >= 0) return; this.playing = 0; this.cool = 30; this.input = 0; Audio2.fx('bell', 0.6); }
  answer(pl) {
    if (this.on || this.playing >= 0) return;
    Audio2.ok && Audio2.tone(Audio2.ctx.currentTime, mtof(RUNE_NOTES[pl.rune]), mtof(RUNE_NOTES[pl.rune]), 0.6, 'sine', 0.1, true);
    if (pl.rune === this.seq[this.input]) { this.input++; if (this.input >= this.seq.length) { this.on = true; this.setFlag(); Audio2.fx('solve'); UI.toast('The stone falls silent, satisfied.'); } }
    else { this.input = 0; Audio2.fx('wrong'); UI.toast('Wrong. Strike the stone to hear it again.'); }
  }
  update() {
    super.update();
    if (this.playing >= 0 && --this.cool <= 0) {
      if (this.playing >= this.seq.length) { this.playing = -1; return; }
      const r = this.seq[this.playing]; const p = this.plates().find(q => q.rune === r);
      if (p) { p.flash = 26; Audio2.ok && Audio2.tone(Audio2.ctx.currentTime, mtof(RUNE_NOTES[r]), mtof(RUNE_NOTES[r]), 0.6, 'sine', 0.1, true); }
      this.playing++; this.cool = 40;
    }
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 2, y - 4, 12, 20); ctx.fillStyle = '#5a5660'; ctx.fillRect(x + 3, y - 3, 10, 18); ctx.fillStyle = '#7a7680'; ctx.fillRect(x + 3, y - 3, 10, 1);
    ctx.fillStyle = this.on ? '#90e0a0' : this.playing >= 0 ? '#ffe8a0' : '#9a90b0'; ctx.fillRect(x + 6, y + 1, 4, 2); ctx.fillRect(x + 7, y + 3, 2, 6);
  }
  light() { return { r: 24, color: this.on ? '#90e0a0' : '#c8b8ff', a: 0.4 }; }
};
ENT.reset = class extends Ent {
  init() { this.hittable = true; this.interactable = true; this.prompt = 'Reset puzzle'; this.cd = 0; }
  interact() { this.hit(); }
  hit() {
    if (this.cd > 0) return; if (Net.isGuest) { Net.send({ k: 'entAct', uid: this.uid }); return; }
    this.cd = 40; Audio2.fx('bell', 0.5); FX.ring(this.cx, this.cy, '#90b0ff', 40); UI.toast('The puzzle resets.');
    const x0 = this.x0 !== undefined ? this.x0 * TS : -1e9, x1 = this.x1 !== undefined ? this.x1 * TS : 1e9;
    for (const e of G.ents) if (e.resetPuzzle && e.x >= x0 && e.x < x1) e.resetPuzzle();
    for (const e of G.ents) if (e.type === 'block' && e.id && e.id.startsWith(this.group + '.')) e.reset();
  }
  update() { super.update(); if (this.cd > 0) this.cd--; }
  draw(ctx, cx, cy) { const x = Math.round(this.x - cx), y = Math.round(this.y - cy); ctx.fillStyle = OUTLINE; ctx.fillRect(x + 4, y + 6, 8, 10); ctx.fillStyle = '#4a4e60'; ctx.fillRect(x + 5, y + 7, 6, 9); ctx.fillStyle = this.cd > 0 ? '#ffffff' : '#90b0ff'; ctx.fillRect(x + 7, y + 9, 2, 1); ctx.fillRect(x + 6, y + 10, 1, 2); ctx.fillRect(x + 9, y + 10, 1, 2); ctx.fillRect(x + 7, y + 12, 2, 1); }
  light() { return { r: 16, color: '#90b0ff', a: 0.35 }; }
};
ENT.mplat = class extends Ent {
  init() { this.w = this.w * TS; this.h = 6; this.sx = this.x; this.sy = this.y; this.ex = this.x + this.to[0] * TS; this.ey = this.y + this.to[1] * TS; this.p = 0; this.dir = 1; this.wait = 0; this.dx = 0; this.dy = 0; }
  solid() { return { x: this.x, y: this.y, w: this.w, h: 6, oneway: true, ent: this }; }
  update() {
    super.update(); const ox = this.x, oy = this.y;
    if (!Net.isGuest) {
      const active = evalCond(this.cond);
      if (active) { if (this.wait > 0) this.wait--; else { const len = Math.hypot(this.ex - this.sx, this.ey - this.sy) || 1; this.p += this.dir * (this.speed || 1) / len; if (this.p >= 1 || this.p <= 0) { this.p = clamp(this.p, 0, 1); this.dir *= -1; this.wait = 50; } } }
      this.x = lerp(this.sx, this.ex, easeInOut(this.p)); this.y = lerp(this.sy, this.ey, easeInOut(this.p));
    }
    this.dx = this.x - ox; this.dy = this.y - oy;
    for (const p of G.players) if (!p.remote && p.vy >= 0 && p.x + p.w > ox && p.x < ox + this.w && Math.abs(p.y + p.h - oy) < 2) { moveBody(p, this.dx, 0); p.y = this.y - p.h; }
  }
  netState() { return [Math.round(this.x), Math.round(this.y)]; } setNetState(v) { this.x = v[0]; this.y = v[1]; }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), pal = REGIONS[G.room.region];
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, this.w + 2, 8); ctx.fillStyle = mix(pal.rock[3], '#8a7a5a', 0.5); ctx.fillRect(x, y, this.w, 6);
    ctx.fillStyle = shade(mix(pal.rock[3], '#8a7a5a', 0.5), 0.3); ctx.fillRect(x, y, this.w, 1); ctx.fillStyle = pal.accent; for (let i = 6; i < this.w; i += 12) ctx.fillRect(x + i, y + 3, 2, 1);
  }
  light() { return evalCond(this.cond) ? { r: 20, color: REGIONS[G.room.region].accent, a: 0.3, dx: this.w / 2 - 8 } : null; }
};
ENT.crumble = class extends Ent {
  init() { this.state = 0; this.timer = 0; this.oy = this.y; }
  solid() { return this.state < 2 ? { x: this.x, y: this.y, w: 16, h: 16, ent: this } : null; }
  update() {
    super.update();
    if (this.state === 0 && G.players.some(p => !p.remote && p.onGround && Math.abs(p.y + p.h - this.y) < 2 && p.x + p.w > this.x && p.x < this.x + 16)) { this.state = 1; this.timer = 28; Audio2.fx('crumble', 0.6); }
    else if (this.state === 1 && --this.timer <= 0) { this.state = 2; this.timer = 220; Audio2.fx('crumble'); FX.burst(this.cx, this.cy, REGIONS[G.room.region].rock[3], 10, { grav: 0.2 }); }
    else if (this.state === 2 && --this.timer <= 0 && !G.players.some(p => overlap(p, this))) { this.state = 0; FX.burst(this.cx, this.cy, REGIONS[G.room.region].accent, 6); }
  }
  draw(ctx, cx, cy) {
    if (this.state === 2) return;
    const sh = this.state === 1 ? R.int(-1, 1) : 0, x = Math.round(this.x - cx) + sh, y = Math.round(this.y - cy), pal = REGIONS[G.room.region];
    ctx.fillStyle = OUTLINE; ctx.fillRect(x, y, 16, 10); ctx.fillStyle = pal.rock[2]; ctx.fillRect(x + 1, y + 1, 14, 7); ctx.fillStyle = pal.rock[3]; ctx.fillRect(x + 1, y + 1, 14, 1);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 5, y + 2, 1, 4); ctx.fillRect(x + 6, y + 5, 3, 1); ctx.fillRect(x + 10, y + 3, 1, 3);
    ctx.fillStyle = pal.rock[1]; ctx.fillRect(x + 3, y + 10, 3, 2); ctx.fillRect(x + 10, y + 10, 2, 3);
  }
};

// what each puzzle piece does when its room's reset stone is struck
ENT.mirror.prototype.resetPuzzle = function () { this.m = this.start; };
ENT.colorstate.prototype.resetPuzzle = function () { G.colorState[this.group] = this.initColor || 'blue'; };
ENT.lever.prototype.resetPuzzle = function () { if (this.timed) { this.on = false; this.timer = 0; } };
ENT.crumble.prototype.resetPuzzle = function () { this.state = 0; };
ENT.brazgroup.prototype.resetPuzzle = function () { if (this.on) return; this.progress = 0; for (const e of G.ents) if (e.type === 'brazier' && e.group === this.group) e.lit = false; };
ENT.runestone.prototype.resetPuzzle = function () { if (this.on) return; this.input = 0; this.playing = -1; };
