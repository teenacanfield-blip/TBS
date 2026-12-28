// ===== More room mechanics: wind gusts, the chasing dark tide, blinking slabs, saws, ghost platforms, dropping ledges =====
'use strict';
ENT.wind = class extends Ent { // gusts that shove you sideways; they come and go
  init() { this.x = this.x0 * TS; this.y = this.y0 * TS; this.w = (this.x1 - this.x0) * TS; this.h = (this.y1 - this.y0) * TS; this.period = this.period || 0; }
  blowing() { return !this.period || (G.frame % this.period) < this.period * 0.45; }
  update() {
    super.update(); if (!this.blowing()) return;
    for (const p of G.players) if (!p.remote && !p.downed && p.dashT === 0 && overlap(p, this)) moveBody(p, this.dir * this.str, 0);
    if (this.t % 2 === 0) FX.add({ x: this.dir > 0 ? this.x + R.range(0, 30) : this.x + this.w - R.range(0, 30), y: this.y + R.range(0, this.h), vx: this.dir * R.range(3, 5), vy: 0, color: '#c8d8f0', life: R.int(20, 50), alpha: 0.35 });
  }
  draw(ctx, cx, cy) {
    const on = this.blowing(), soon = this.period && !on && (G.frame % this.period) > this.period - 30;
    if (!on && !soon) return;
    ctx.globalAlpha = on ? 0.18 : 0.08; ctx.fillStyle = '#c8d8f0';
    for (let k = 0; k < 10; k++) { const yy = this.y + ((k * 53) % this.h), xx = this.x + ((G.frame * 4 * this.dir + k * 97) % this.w + this.w) % this.w; ctx.fillRect(Math.round(xx - cx), Math.round(yy - cy), 12, 1); }
    ctx.globalAlpha = 1;
  }
};
ENT.chaser = class extends Ent { // a wall of living darkness that floods the room behind you: run
  // Inside the dark you keep losing health until you get clear of it or your health runs out; it never throws you back to the start.
  // It wakes only for someone coming in from the near side, and once you have made it across (or come back in from the far side) it stays asleep.
  init() { this.state = 'idle'; this.front = this.x0 * TS; }
  resetPuzzle() { if (this.state !== 'done') { this.state = 'idle'; this.front = this.x0 * TS; } }
  update() {
    super.update(); const L = this.x0 * TS, Rx = this.x1 * TS, mid = (L + Rx) / 2;
    const ps = G.players.filter(p => !p.remote && !p.downed);
    if (this.state === 'idle') {
      if (ps.some(p => p.x > mid && p.x < Rx + TS)) { this.state = 'done'; return; } // came back in from the far side: let them pass
      if (ps.some(p => p.x > L + 3 * TS && p.x < mid)) { this.state = 'run'; this.front = L; Audio2.fx('stinger', 0.6); UI.toast('The dark is coming. RUN.'); }
      return;
    }
    if (this.state === 'done') { this.fade = Math.max(0, (this.fade === undefined ? 1 : this.fade) - 0.02); return; } // once you are across, the dark thins away
    if (this.state !== 'run') return;
    this.fade = 1; this.front += (this.speed || 1.9) * Math.min(1, DIFF().haz); // never faster than normal: it is already close to your top speed
    if (this.t % 40 === 0) Audio2.fx('heartbeat', 0.6);
    for (const p of ps) {
      if (p.darkT > 0) p.darkT--;
      if (p.x + p.w / 2 < this.front && p.x > L - 16) { // swallowed: it eats at you every half second you stay in it
        if (!(p.darkT > 0)) { p.darkT = 30; p.hurt(3 + Math.round((G.room.dIndex || 0) * 1.2), p.cx, true); FX.burst(p.cx, p.cy, '#140a22', 8, { up: true }); }
      }
    }
    if (!ps.length) { this.state = 'idle'; this.front = L; return; } // everyone is down: it pulls back for the retry
    if (ps.every(p => p.x > Rx) || this.front > Rx + TS) this.state = 'done';
  }
  draw(ctx, cx, cy) {
    if (this.state === 'idle') return; const L = this.x0 * TS, x = Math.round(L - cx), w = Math.round(this.front - L);
    if (w <= 0 || this.fade === 0) return; const top = Math.round(2 * TS - cy), h = 14 * TS; ctx.save(); ctx.globalAlpha = this.fade === undefined ? 1 : this.fade;
    ctx.fillStyle = 'rgba(8,4,14,0.94)'; ctx.fillRect(x, top, w, h);
    for (let yy = 0; yy < h; yy += 3) { const wob = Math.round(Math.sin(yy / 9 + this.t / 6) * 4); ctx.fillStyle = '#140a22'; ctx.fillRect(x + w + wob - 4, top + yy, 6, 3); }
    for (let k = 0; k < 4; k++) { const ey = top + 30 + k * 48 + Math.round(Math.sin(this.t / 15 + k) * 6); if ((this.t + k * 40) % 140 > 8) { ctx.fillStyle = '#ff3040'; ctx.fillRect(x + w - 12, ey, 2, 1); ctx.fillRect(x + w - 7, ey, 2, 1); } }
    ctx.restore();
  }
};
ENT.blinker = class extends Ent { // crystal slabs that fade in and out in turns
  init() { this.w = (this.w || 2) * TS; this.h = 6; this.period = this.period || 110; }
  up() { return Math.floor((G.frame + this.phase * this.period) / this.period) % 2 === 0; }
  warn() { return this.up() && (G.frame + this.phase * this.period) % this.period > this.period - 26; }
  solid() { return this.up() ? { x: this.x, y: this.y, w: this.w, h: 6, oneway: true, ent: this } : null; }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), acc = REGIONS[G.room.region].accent;
    if (!this.up()) { ctx.fillStyle = rgba(acc, 0.35); for (let i = 0; i < this.w; i += 3) { ctx.fillRect(x + i, y, 1, 1); ctx.fillRect(x + i, y + 5, 1, 1); } return; }
    if (this.warn() && G.frame % 6 < 3) return;
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, this.w + 2, 8); ctx.fillStyle = shade(acc, -0.2); ctx.fillRect(x, y, this.w, 6); ctx.fillStyle = shade(acc, 0.4); ctx.fillRect(x, y, this.w, 1);
  }
  light() { return this.up() ? { r: 22, color: REGIONS[G.room.region].accent, a: 0.45, dx: this.w / 2 - 8 } : null; }
};
ENT.saw = class extends Ent { // a spinning blade riding a track
  init() { this.sx = this.x + 8; this.sy = this.y + 8; this.ex = this.sx + this.to[0] * TS; this.ey = this.sy + this.to[1] * TS; this.p = this.phase || 0; this.dir = 1; this.cx2 = this.sx; this.cy2 = this.sy; }
  update() {
    super.update(); const len = Math.hypot(this.ex - this.sx, this.ey - this.sy) || 1;
    this.p += this.dir * (this.speed || 1.5) * DIFF().haz / len; if (this.p >= 1 || this.p <= 0) { this.p = clamp(this.p, 0, 1); this.dir *= -1; }
    this.cx2 = lerp(this.sx, this.ex, this.p); this.cy2 = lerp(this.sy, this.ey, this.p);
    for (const p of G.players) if (!p.remote && !p.downed) { const nx = clamp(this.cx2, p.x, p.x + p.w), ny = clamp(this.cy2, p.y, p.y + p.h); if (Math.hypot(nx - this.cx2, ny - this.cy2) < 7) p.hurt(4 + Math.round((G.room.dIndex || 0) * 1.6), this.cx2); }
  }
  draw(ctx, cx, cy) {
    ctx.strokeStyle = 'rgba(90,85,80,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(Math.round(this.sx - cx) + 0.5, Math.round(this.sy - cy) + 0.5); ctx.lineTo(Math.round(this.ex - cx) + 0.5, Math.round(this.ey - cy) + 0.5); ctx.stroke();
    const x = Math.round(this.cx2 - cx), y = Math.round(this.cy2 - cy), a = this.t * 0.4;
    ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#9a9aa4'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#d8d8e0'; for (let k = 0; k < 6; k++) { const aa = a + k * Math.PI / 3; ctx.fillRect(Math.round(x + Math.cos(aa) * 7) - 1, Math.round(y + Math.sin(aa) * 7) - 1, 2, 2); }
    ctx.fillStyle = '#4a4a52'; ctx.fillRect(x - 1, y - 1, 3, 3);
  }
};
ENT.phantom = class extends Ent { // a ledge that is only visible inside your lantern's light
  init() { this.w = (this.w || 2) * TS; this.h = 6; }
  solid() { return { x: this.x, y: this.y, w: this.w, h: 6, oneway: true, ent: this }; }
  draw(ctx, cx, cy) {
    let dmin = 1e9; for (const p of G.players) if (!p.downed) dmin = Math.min(dmin, dist(p.cx, p.cy, this.x + this.w / 2, this.y));
    const a = clamp(1 - (dmin - 50) / 50, 0, 1); if (a <= 0.02) return;
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy); ctx.globalAlpha = a;
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, this.w + 2, 8); ctx.fillStyle = '#6a6488'; ctx.fillRect(x, y, this.w, 6); ctx.fillStyle = '#b8b0e0'; ctx.fillRect(x, y, this.w, 1);
    ctx.globalAlpha = 1;
  }
};
ENT.dropper = class extends Ent { // a ledge that gives way a moment after you land on it
  init() { this.w = (this.w || 2) * TS; this.h = 6; this.sy = this.y; this.state = 0; this.timer = 0; this.vy = 0; }
  resetPuzzle() { this.state = 0; this.y = this.sy; }
  solid() { return this.state < 2 ? { x: this.x, y: this.y, w: this.w, h: 6, oneway: true, ent: this } : null; }
  update() {
    super.update();
    if (this.state === 0 && G.players.some(p => !p.remote && p.onGround && Math.abs(p.y + p.h - this.y) < 2 && p.x + p.w > this.x && p.x < this.x + this.w)) { this.state = 1; this.timer = 16; Audio2.fx('crumble', 0.5); }
    else if (this.state === 1 && --this.timer <= 0) { this.state = 2; this.vy = 0; }
    else if (this.state === 2) { this.vy = Math.min(this.vy + 0.35, 7); this.y += this.vy; if (this.y > G.room.h * TS) { this.state = 3; this.timer = 190; } }
    else if (this.state === 3 && --this.timer <= 0) { this.state = 0; this.y = this.sy; FX.burst(this.x + this.w / 2, this.y, '#c8c0b0', 6); }
  }
  draw(ctx, cx, cy) {
    if (this.state === 3) return; const sh = this.state === 1 ? R.int(-1, 1) : 0, x = Math.round(this.x - cx) + sh, y = Math.round(this.y - cy), pal = REGIONS[G.room.region];
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, this.w + 2, 8); ctx.fillStyle = '#5a4430'; ctx.fillRect(x, y, this.w, 6); ctx.fillStyle = '#8a6a48'; ctx.fillRect(x, y, this.w, 1);
    ctx.fillStyle = pal.rock[1]; ctx.fillRect(x + 3, y + 6, 2, 3); ctx.fillRect(x + this.w - 5, y + 6, 2, 3);
  }
};

// the air of a dungeon: each one has its own weather drifting through the halls (looks only, nothing to dodge)
ENT.mood = class extends Ent {
  init() { this.w = 0; this.h = 0; }
  draw(ctx, cx, cy) {
    const k = this.kind, t = G.frame, W = G.vw + 24, H = G.vh + 24, wrap = (v, m) => ((v % m) + m) % m - 12;
    if (k === 'fog') {
      const fy = Math.round(16 * TS - cy);
      for (let j = 0; j < 3; j++) { ctx.globalAlpha = 0.07; ctx.fillStyle = '#c8d0e0';
        for (let x = 0; x < G.vw; x += 2) { const h = Math.round(7 + j * 5 + Math.sin((x + cx * (0.8 + j * 0.1)) / (19 + j * 7) + t / (80 + j * 30) + j * 2) * 4); ctx.fillRect(x, fy - h, 2, h); } }
      ctx.globalAlpha = 1; return;
    }
    if (!this.late) { this.late = true; G.lateDraw.push(c2 => this.draw(c2, cx, cy)); return; } this.late = false; // drawn over the darkness so the weather stays visible, but never inside a pitch-black stretch
    const dz = G.ents.filter(e => e.type === 'darkzone').map(e => [e.x0 * TS - cx, e.x1 * TS - cx]);
    const S = { drips: [16, 0, 2.4, '#8ab8d8', 0.55], embers: [26, 0, -0.32, '#ffa040', 0.85], spores: [34, 0.05, -0.1, '#c0e8a8', 0.45], ash: [40, 0.1, 0.28, '#a8a0a0', 0.45], motes: [30, 0, 0, '#d0e8ff', 0.7], gusts: [14, 3.2, 0.05, '#c8d0e0', 0.15], snow: [48, 0.12, 0.42, '#f4f8ff', 0.8], heat: [22, 0, -0.55, '#ffb070', 0.4] }[k]; if (!S) return;
    const [n, vx, vy, col, a] = S; ctx.fillStyle = col;
    for (let q = 0; q < n; q++) {
      const h1 = (q * 7919 % 1000) / 1000, h2 = (q * 104729 % 1000) / 1000, sp = 0.6 + h2 * 0.8;
      const x = wrap(h1 * W * 7 - cx * 0.7 + t * vx * sp + Math.sin(t / 50 + q) * (k === 'drips' || k === 'gusts' ? 0 : 3), W), y = wrap(h2 * H * 5 - cy * 0.7 + t * vy * sp, H);
      if (dz.some(z => x > z[0] && x < z[1])) continue;
      ctx.globalAlpha = k === 'motes' ? a * (0.5 + 0.5 * Math.sin(t / 20 + q * 1.7)) : k === 'embers' ? a * (0.6 + 0.4 * Math.sin(t / 7 + q)) : a;
      if (k === 'drips') ctx.fillRect(Math.round(x), Math.round(y), 1, 3);
      else if (k === 'gusts') ctx.fillRect(Math.round(x), Math.round(y), 6 + (q % 3) * 3, 1);
      else if (k === 'heat') { const xx = Math.round(x + Math.sin(t / 9 + q) * 2); ctx.fillRect(xx, Math.round(y), 1, 3); ctx.fillRect(xx + 1, Math.round(y) + 3, 1, 3); }
      else ctx.fillRect(Math.round(x), Math.round(y), q % 4 === 0 ? 2 : 1, q % 4 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
  }
};
