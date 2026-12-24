// ===== Fixes: never stuck inside walls, black thorns you cannot jump over, no hitting through walls =====
'use strict';

// --- free a body that ended up inside a wall: move it to the nearest open spot ---
function bodyStuck(b) { return rectSolid(b.x, b.y, b.w, b.h, b); }
function unstick(b, maxR = 96) {
  if (!G.room || !bodyStuck(b)) return false;
  let best = null, bd = Infinity;
  for (let dy = -maxR; dy <= maxR; dy += 2) for (let dx = -maxR; dx <= maxR; dx += 2) {
    const d = dx * dx + dy * dy * 1.3 + (dy > 0 ? 40 : 0); // a little preference for sideways or upward
    if (d >= bd) continue;
    if (!rectSolid(b.x + dx, b.y + dy, b.w, b.h, b)) { bd = d; best = [dx, dy]; }
  }
  if (!best) return false;
  b.x += best[0]; b.y += best[1]; b.vx = 0; b.vy = Math.min(b.vy || 0, 0); b.stuckT = 0;
  if (b.fam) { b.fam.x = b.cx; b.fam.y = b.y; }
  return true;
}
function unstickAll() { for (const p of G.players) if (!p.remote && !p.lobbyPeer) unstick(p); }

// check every frame; anyone wedged in a wall for a few frames pops back out
{ const gu = gameUpdate; gameUpdate = function () {
  const r = gu.apply(this, arguments);
  if (G.state === 'play' && G.room) for (const p of G.players) {
    if (p.remote || p.lobbyPeer || p.downed) continue;
    if (bodyStuck(p)) { p.stuckT = (p.stuckT || 0) + 1; if (p.stuckT >= 3) unstick(p); } else p.stuckT = 0;
  }
  return r;
}; }
// a new local player is placed next to player 1, which can be inside a wall
{ const ap = addPlayer; addPlayer = function () { const r = ap.apply(this, arguments); unstickAll(); return r; }; }
// players arranged around an entrance (or a joining online partner) also get checked
{ const lr = loadRoom; loadRoom = function () { const r = lr.apply(this, arguments); unstickAll(); for (const e of G.enemies) if (!e.flying && !e.isBoss && bodyStuck(e)) unstick(e, 48); return r; }; } // wide enemies (shellbacks) can spawn half inside a pillar
{ const ar = Net.addRemote; Net.addRemote = function () { const r = ar.apply(this, arguments); unstickAll(); return r; }; }

// --- the black thorns reach all the way up, so double jumps can't clear them ---
{ const T = ENT.thorns.prototype, ti = T.init, tu = T.update;
  T.init = function () {
    ti.call(this);
    const bottom = this.y + this.h, tx = Math.floor((this.x + 8) / TS);
    let ty = Math.floor(this.y / TS) - 1; while (ty >= 0 && !isSolidT(tileAt(tx, ty))) ty--;
    const top = ty >= 0 ? (ty + 1) * TS : -12 * TS; // up to the cave roof, or well above the top of the screen
    this.y = top; this.h = bottom - top; this.bottom = bottom;
  };
  T.update = function () {
    tu.call(this);
    if (this.open()) return;
    for (const p of G.players) { // anyone who ends up in the thorns is pushed back to the near side
      if (p.remote || p.lobbyPeer || !overlap(p, this)) continue;
      p.x = this.x - p.w - 1; p.vx = Math.min(p.vx, 0);
      if (rectSolid(p.x, p.y, p.w, p.h, p)) unstick(p);
    }
  };
  const td = T.draw;
  T.draw = function (ctx, cx, cy) { // draw the full height, in 64-pixel bundles
    if (this.open()) return;
    const y0 = this.y, h0 = this.h;
    for (let y = this.bottom - 64; y > y0 - 64; y -= 64) { this.y = Math.max(y0, y); this.h = Math.min(64, this.bottom - this.y, y + 64 - this.y); if (this.h > 8) td.call(this, ctx, cx, cy); }
    this.y = y0; this.h = h0;
  };
}

// --- attacks can't reach an enemy on the other side of a wall or block ---
function clearPath(x0, y0, x1, y1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4));
  for (let i = 1; i < n; i++) { const t = i / n; if (solidAtPx(lerp(x0, x1, t), lerp(y0, y1, t))) return false; }
  return true;
}
function canReach(p, e) {
  const b = e.hurtbox ? e.hurtbox() : e, sx = p.cx, sy = p.y + Math.min(10, p.h / 2);
  const nx = clamp(sx, b.x + 1, b.x + b.w - 1), ny = clamp(sy, b.y + 1, b.y + b.h - 1);
  return clearPath(sx, sy, nx, ny) || clearPath(sx, sy, b.x + b.w / 2, b.y + b.h / 2) || clearPath(p.cx, p.cy, nx, clamp(p.cy, b.y + 1, b.y + b.h - 1));
}

// ---------- Lanternrest's west edge: no wall, walking out of it opens the map to travel ----------
{ const o = exitFor; exitFor = function (p) {
  const ex = o(p); if (!ex || !ex.map) return ex;
  p.x = 6; p.vx = 0; p.face = 1; // stay at the edge while choosing
  if (!p.edgeWait && !UI.panel && !G.trans && !UI.talkBox) { p.edgeWait = true; UI.actor = p; const m = PANELS.map(); m.row = 1; m.col = 0; UI.open(m); UI.toast('Choose where to travel. B/Esc stays in Lanternrest.'); Audio2.fx('menu'); }
  return null;
}; }
{ const o = gameUpdate; gameUpdate = function () { const r = o.apply(this, arguments); for (const p of G.players) if (p.edgeWait && (p.x > 40 || !G.room || G.room.id !== 'v0')) p.edgeWait = false; return r; }; } // walk back in a little before it opens again
