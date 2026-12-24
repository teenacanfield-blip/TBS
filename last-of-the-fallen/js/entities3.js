// ===== New room mechanics: bounce mushrooms, updraft vents, darkness, falling stalactites, spiked crusher =====
'use strict';
ENT.spring = class extends Ent { // a fat mushroom cap that launches you upward
  init() { this.squash = 0; }
  update() {
    super.update(); if (this.squash > 0) this.squash--;
    const pad = { x: this.x + 1, y: this.y + 8, w: 14, h: 8 };
    for (const p of G.players) if (!p.remote && !p.downed && p.vy >= 0 && overlap(p, pad) && p.y + p.h <= this.y + 15) {
      p.vy = -11.6; p.y = this.y + 6 - p.h; p.canDbl = true; p.airDash = true; p.jumpHeld = false; p.coyote = 0; this.squash = 10;
      if (Audio2.ok) { const t = Audio2.ctx.currentTime; Audio2.tone(t, 180, 520, 0.18, 'sine', 0.14, true); }
      FX.burst(this.cx, this.y + 8, REGIONS[G.room.region].accent, 10, { up: true });
    }
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), s = this.squash > 5 ? 3 : this.squash > 0 ? 1 : 0, acc = REGIONS[G.room.region].accent;
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 5, y + 10, 6, 6); ctx.fillStyle = '#d8cdb6'; ctx.fillRect(x + 6, y + 10, 4, 6);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y + 3 + s, 18, 8 - s); ctx.fillStyle = shade(acc, -0.25); ctx.fillRect(x, y + 4 + s, 16, 6 - s);
    ctx.fillStyle = acc; ctx.fillRect(x + 1, y + 4 + s, 14, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 3, y + 5 + s, 2, 1); ctx.fillRect(x + 10, y + 6 + s, 2, 1);
  }
  light() { return { r: 26, color: REGIONS[G.room.region].accent, a: 0.6, dy: 2 }; }
};
ENT.vent = class extends Ent { // a grate breathing warm air: float up through its column
  init() { this.w = 32; this.h = (this.h || 10) * TS; }
  update() {
    super.update();
    for (const p of G.players) if (!p.remote && !p.downed && overlap(p, this)) { p.vy = Math.max(p.vy - 0.95, -4.4); p.canDbl = true; p.airDash = true; p.jumpHeld = false; }
    if (this.t % 3 === 0) FX.add({ x: this.x + R.range(2, 30), y: this.y + this.h - 2, vx: 0, vy: -R.range(1.5, 3), color: '#dfe8ff', life: R.int(20, 50), alpha: 0.35 });
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    ctx.globalAlpha = 0.08 + Math.sin(this.t / 10) * 0.03; ctx.fillStyle = '#dfe8ff'; ctx.fillRect(x + 2, y, 28, this.h); ctx.globalAlpha = 1;
    for (let k = 0; k < 4; k++) { const sy = (this.t * 3 + k * 37) % this.h; ctx.fillStyle = 'rgba(223,232,255,0.25)'; ctx.fillRect(x + 6 + k * 6, y + this.h - sy, 1, 6); }
    const gy = y + this.h - 4; ctx.fillStyle = OUTLINE; ctx.fillRect(x, gy, 32, 4); ctx.fillStyle = '#5a5550'; for (let i = 1; i < 31; i += 3) ctx.fillRect(x + i, gy + 1, 2, 2);
  }
};
ENT.darkzone = class extends Ent { init() { this.w = 0; } }; // read by the lighting: this stretch of the room is pitch black
ENT.stalactite = class extends Ent { // shakes when you pass beneath, then drops
  init() { this.state = 0; this.timer = 0; this.sy = this.y; this.vy = 0; this.w = 12; this.x += 2; this.h = 16; }
  update() {
    super.update();
    if (this.state === 0) { if (G.players.some(p => !p.remote && !p.downed && Math.abs(p.cx - this.cx) < 26 && p.y > this.y)) { this.state = 1; this.timer = 26; Audio2.fx('crumble', 0.4); } }
    else if (this.state === 1) { if (--this.timer <= 0) { this.state = 2; this.vy = 0; } }
    else if (this.state === 2) {
      this.vy = Math.min(this.vy + 0.5, 9); this.y += this.vy;
      for (const p of G.players) if (!p.remote && !p.downed && overlap(p, this)) p.hurt(3 + Math.round((G.room.dIndex || 0) * 1.5), this.cx);
      if (solidAtPx(this.cx, this.y + this.h) || this.y > G.room.h * TS) { this.state = 3; this.timer = 260; Audio2.fx('break', 0.6); shake(2); FX.burst(this.cx, this.y + this.h, REGIONS[G.room.region].rock[3], 12, { grav: 0.2 }); }
    } else if (this.state === 3 && --this.timer <= 0) { this.state = 0; this.y = this.sy; FX.burst(this.cx, this.y + 4, '#8a8a90', 6); }
  }
  resetPuzzle() { this.state = 0; this.y = this.sy; }
  draw(ctx, cx, cy) {
    if (this.state === 3) return;
    const sh = this.state === 1 ? R.int(-1, 1) : 0, x = Math.round(this.x - cx) + sh, y = Math.round(this.y - cy), pal = REGIONS[G.room.region];
    for (let k = 0; k < 16; k++) { const w = Math.max(1, Math.round((16 - k) / 16 * 12)); ctx.fillStyle = OUTLINE; ctx.fillRect(x + 6 - Math.floor(w / 2) - 1, y + k, w + 2, 1); ctx.fillStyle = k < 3 ? pal.rock[3] : k % 4 ? pal.rock[2] : pal.rock[1]; ctx.fillRect(x + 6 - Math.floor(w / 2), y + k, w, 1); }
  }
};
ENT.crusher = class extends Ent { // a spiked iron block grinding back and forth along the floor
  init() { this.w = 24; this.h = 24; this.y = this.y + 16 - 24; this.dir = 1; this.xa = this.x0 * TS; this.xb = this.x1 * TS - 24; this.x = this.xa; }
  update() {
    super.update(); this.x += this.dir * (this.speed || 1.4);
    if (this.x >= this.xb || this.x <= this.xa) { this.x = clamp(this.x, this.xa, this.xb); this.dir *= -1; shake(1); Audio2.fx('clank', 0.4); }
    if (this.t % 18 === 0) FX.dust(this.cx, this.y + this.h, 2);
    for (const p of G.players) if (!p.remote && !p.downed && overlap(p, { x: this.x + 2, y: this.y + 2, w: 20, h: 22 })) p.hurt(4 + Math.round((G.room.dIndex || 0) * 1.8), this.cx);
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x, y, 24, 24); ctx.fillStyle = '#4a4a52'; ctx.fillRect(x + 1, y + 1, 22, 22); ctx.fillStyle = '#6a6a74'; ctx.fillRect(x + 1, y + 1, 22, 2);
    ctx.fillStyle = '#2a2a30'; ctx.fillRect(x + 4, y + 6, 16, 2); ctx.fillRect(x + 4, y + 14, 16, 2); ctx.fillStyle = '#a01828'; ctx.fillRect(x + 10, y + 9, 4, 3);
    ctx.fillStyle = '#d8d0c0'; for (let k = 0; k < 4; k++) { ctx.fillRect(x - 3, y + 2 + k * 6, 3, 2); ctx.fillRect(x + 24, y + 2 + k * 6, 3, 2); ctx.fillRect(x + 2 + k * 6, y - 3, 2, 3); }
  }
  light() { return { r: 18, color: '#ff4050', a: 0.4 }; }
};
