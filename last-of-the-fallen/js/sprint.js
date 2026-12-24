// ===== Sprint: hold Shift (or click the left stick in) to run faster. A stamina bar holds 5 seconds of sprinting. =====
'use strict';
const STAM_MAX = 300;        // 5 seconds at 60 frames a second
const STAM_REGEN_WAIT = 45;  // a short breath after you stop before stamina comes back
const STAM_REGEN = 2.5;      // empty to full in 2 seconds once it starts refilling
const SPRINT_MUL = 1.55;     // how much faster a sprint is than a walk

function stamInit(p) { if (p.stam === undefined) { p.stam = STAM_MAX; p.stamWait = 0; p.winded = false; p.sprinting = false; p.stamShow = 0; } }

{ const o = Player.prototype.speed; Player.prototype.speed = function () { const s = o.apply(this, arguments); return this.sprinting ? s * SPRINT_MUL : s; }; }

{ const o = Player.prototype.update; Player.prototype.update = function () {
  if (this.remote) return o.apply(this, arguments);
  stamInit(this);
  const dir = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0);
  const want = this.held('sprint') && dir !== 0 && !this.downed && !this.healT && !this.dashT;
  if (this.winded && this.stam >= STAM_MAX * 0.3 && !this.held('sprint')) this.winded = false; // out of breath: let go and wait for a third of the bar
  this.sprinting = want && !this.winded && this.stam > 0;
  if (this.sprinting) {
    this.stam = Math.max(0, this.stam - 1); this.stamWait = STAM_REGEN_WAIT; this.stamShow = 90;
    if (this.stam === 0) { this.winded = true; this.sprinting = false; Audio2.fx('wrong', 0.25); }
    if (this.onGround && G.frame % 5 === 0) FX.burst(this.cx - dir * 4, this.y + this.h - 1, '#b8ac98', 2, { grav: 0.02 }); // dust kicked up at your heels
  } else if (this.stamWait > 0) this.stamWait--;
  else if (this.stam < STAM_MAX) this.stam = Math.min(STAM_MAX, this.stam + STAM_REGEN);
  if (this.stamShow > 0) this.stamShow--;
  return o.apply(this, arguments);
}; }

// the bar sits just above each player's health bar
{ const o = UI.drawHud; UI.drawHud = function (ctx) {
  const r = o.apply(this, arguments);
  if (G.state !== 'play') return r;
  G.players.forEach((p, i) => {
    if (p.remote) return; stamInit(p);
    const right = i % 2 === 1, y0 = i >= 2 ? G.vh - 64 : 8, bx = right ? G.vw - 136 : 32, k = p.stam / STAM_MAX;
    const col = p.winded ? (G.frame % 16 < 8 ? '#c06040' : '#8a4030') : k < 0.25 ? '#d8c050' : '#70d070';
    bar(ctx, bx, y0 - 3, 100, 3, k, col, '#142014');
    if (p.sprinting && G.frame % 6 < 3) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(bx + Math.round(100 * k) - 1, y0 - 3, 1, 3); } // a glint at the draining edge
  });
  return r;
}; }
