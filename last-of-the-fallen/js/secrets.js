// ===== A logic puzzle with no hints, and secrets: false floors over hidden hollows with rare loot =====
'use strict';
const T_FAKE = 7; // looks like rock, but you can pass through it

// ---------- Lantern Row: striking a lantern flips it and its neighbours. Light them all. ----------
ENT.lampgroup = class extends Ent {
  init() {
    this.lamps = () => G.ents.filter(e => e.type === 'lamp' && e.group === this.group).sort((a, b) => a.idx - b.idx);
    this.on = this.flag(); this.pending = true; // set the lanterns on the first frame, once they all exist
  }
  update() { super.update(); if (this.pending) { this.pending = false; if (this.on) this.lamps().forEach(l => l.lit = true); else this.resetPuzzle(); } }
  press(i) {
    if (this.on) return; const L = this.lamps();
    for (const j of [i - 1, i, i + 1]) if (L[j]) { L[j].lit = !L[j].lit; FX.burst(L[j].cx, L[j].y + 4, L[j].lit ? '#ffd070' : '#505868', 5); }
    Audio2.fx('clank', 0.5);
    if (L.every(l => l.lit)) { this.on = true; this.setFlag(); Audio2.fx('solve'); UI.toast('Every lantern burns.'); }
  }
  resetPuzzle() { if (this.on) return; const L = this.lamps(); L.forEach((l, k) => l.lit = !!this.start[k]); }
  netState() { return this.on ? 1 : 0; } setNetState(v) { this.on = !!v; }
};
ENT.lamp = class extends Ent {
  init() { this.hittable = true; this.cd = 0; this.lit = false; }
  update() { super.update(); if (this.cd > 0) this.cd--; }
  hit() {
    if (this.cd > 0) return; if (Net.isGuest) { Net.send({ k: 'entAct', uid: this.uid }); return; }
    this.cd = 14; const g = G.ents.find(e => e.type === 'lampgroup' && e.group === this.group); if (g) g.press(this.idx);
  }
  netState() { return this.lit ? 1 : 0; } setNetState(v) { this.lit = !!v; }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), on = this.lit, f = Math.floor(G.frame / 8 + this.idx) % 3;
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 6, y + 4, 4, 12); ctx.fillStyle = '#3a3640'; ctx.fillRect(x + 7, y + 5, 2, 11); // post
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 3, y - 7, 10, 12); ctx.fillStyle = '#2a2a2e'; ctx.fillRect(x + 4, y - 6, 8, 10); // cage
    ctx.fillStyle = on ? ['#ffd070', '#ffe090', '#ffc050'][f] : '#1c2030'; ctx.fillRect(x + 5, y - 5, 6, 8);
    if (on) { ctx.fillStyle = '#fff4d8'; ctx.fillRect(x + 7, y - 3, 2, 4); } else { ctx.fillStyle = '#2a3048'; ctx.fillRect(x + 5, y - 5, 1, 8); }
    ctx.fillStyle = '#4a4650'; ctx.fillRect(x + 4, y - 8, 8, 1); ctx.fillRect(x + 7, y - 10, 2, 2); // cap and ring
  }
  light() { return this.lit ? { r: 34, color: '#ffc870', a: 0.8, flicker: 0.1 } : null; }
};
ENT.lamp.prototype.resetPuzzle = function () { };
CHAMBERS.lantern_row = { dmin: 0, dmax: 1, w: P => 8 + P.nLamp * 3, prep(P) { P.nLamp = P.d > 0.75 ? 7 : 6; }, build(b, ox, W, P) {
  chamberBase(b, ox, W, P);
  const n = P.nLamp, lit = Array(n).fill(1), presses = 2 + Math.round(P.d * 2); // scramble a solved row with real presses, so it can always be solved
  const picks = P.rng.shuffle([...Array(n).keys()]).slice(0, presses);
  for (const i of picks) for (const j of [i - 1, i, i + 1]) if (j >= 0 && j < n) lit[j] ^= 1;
  if (lit.every(Boolean)) lit[0] = 0, lit[1] ^= 1; // never start solved (this is one press of lamp 0)
  for (let k = 0; k < n; k++) b.ent('lamp', ox + 4 + k * 3, 15, { group: P.pre, idx: k, id: P.id('lamp' + k) });
  b.ent('lampgroup', ox, 0, { group: P.pre, id: P.id('lamps'), start: lit });
  if (P.d > 0.6) P.enemy(ox + Math.floor(W / 2), 6, 'air');
  exitDoor(b, ox, W, P, { any: [P.id('lamps')] });
} };
PUZZLE_ROOMS.add('lantern_row');

// ---------- secrets ----------
// rocks render solid over T_FAKE tiles (see tiles.js), collisions treat them as open air
ENT.secret = class extends Ent { // a false floor tile over a hidden hollow
  init() { this.open = this.flag(); this.hittable = !this.open; this.hintT = 0; }
  solid() { return this.open ? null : { x: this.x, y: this.y, w: 16, h: 16, ent: this }; }
  hit(src) {
    if (this.open) return;
    if (src && src.char && !src.remote && src._hitDir !== 'down') { // a side swing only rings hollow
      if (G.frame - this.hintT > 90) { this.hintT = G.frame; Audio2.fx('clank', 0.35); FX.text(this.cx, this.y - 4, 'hollow...', '#9a9aa8'); } return;
    }
    if (Net.isGuest) { Net.send({ k: 'hitEnt', uid: this.uid }); return; }
    this.open = true; this.hittable = false; this.setFlag(); G.save.secrets = (G.save.secrets || 0) + 1;
    Audio2.fx('solve'); Audio2.fx('boom', 0.4); shake(3); FX.burst(this.cx, this.cy, '#8a8070', 18); UI.banner('A secret!', 'The floor gives way to a hidden hollow.');
  }
  netState() { return this.open ? 1 : 0; } setNetState(v) { if (v && !this.open) { this.open = true; this.hittable = false; } }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    if (!this.open) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 4, y + 2, 1, 1); ctx.fillRect(x + 5, y + 3, 2, 1); ctx.fillRect(x + 9, y + 2, 1, 2); return; } // a hairline crack is all that gives it away
    // the opened hollow: a dark cave behind the false rock
    const px = Math.round(this.px * TS - cx), py = Math.round(this.py * TS - cy), pw = this.pw * TS, ph = this.ph * TS;
    ctx.fillStyle = '#07070b'; ctx.fillRect(x, y, 16, 16); ctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
    ctx.fillStyle = '#16121a'; ctx.fillRect(x + 1, y, 14, 16); ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = '#221c26'; for (let k = 0; k < pw; k += 3) ctx.fillRect(px + k, py + ((k * 7) % 4), 2, 1); // rough roof
    ctx.fillStyle = '#2e2632'; ctx.fillRect(px, py + ph - 2, pw, 2); // floor of the hollow
    ctx.fillStyle = '#3a2a1a'; for (let k = 5; k < pw; k += 11) ctx.fillRect(px + k, py, 1, 4 + (k % 5)); // roots poking through
  }
};
// the treasure inside stays hidden until the hollow opens
{ const C = ENT.chest.prototype, od = C.draw, oi = C.init, oo = C.open;
  const hidden = c => c.secretOf && !G.ents.some(e => e.type === 'secret' && e.id === c.secretOf && e.open);
  C.init = function () { oi.call(this); this._int = this.interactable; };
  C.draw = function () { if (hidden(this)) return; return od.apply(this, arguments); };
  C.open = function () {
    if (hidden(this)) return; const was = this.on, r = oo.apply(this, arguments);
    if (!was && this.on && this.secretGear !== undefined && typeof makeGear === 'function') {
      const ps = G.players.filter(p => !p.remote);
      ps.forEach((p, k) => { ensureGear(p.char); const i = this.secretGear, g = makeGear(pickBase(p.char, i), Math.max(2, rollRarity(3, i)), i); Drops.spawn(g, this.cx + (k - (ps.length - 1) / 2) * 14, this.y, ps.length > 1 ? p.idx : null); });
      UI.toast('Rare armor lies in the secret chest!');
    }
    return r;
  };
  const ou = C.update; C.update = function () { const r = ou.apply(this, arguments); if (this.secretOf) this.interactable = !hidden(this) && this._int; return r; };
}

// find solid ground deep enough to hide a hollow under, away from everything else
function placeSecrets(room) {
  if (room._secrets) return; room._secrets = true;
  if (room.kind !== 'dungeon' && room.kind !== 'wilds') return;
  const rng = new RNG(hashStr(room.id + ':secret')); if (!rng.chance(room.kind === 'wilds' ? 0.8 : 0.65)) return;
  const T = (x, y) => (x < 0 || y < 0 || x >= room.w || y >= room.h) ? -1 : room.tiles[y * room.w + x];
  const PW = 6, cands = [];
  for (let x = 3; x < room.w - PW - 3; x++) for (let s = 4; s < room.h - 3; s++) {
    let ok = true;
    for (let i = -1; i <= PW && ok; i++) for (let j = 0; j < 4 && ok; j++) if (T(x + i, s + j) !== T_SOLID) ok = false;
    for (let i = 0; i < PW && ok; i++) if (T(x + i, s - 1) !== T_AIR || T(x + i, s - 2) !== T_AIR) ok = false;
    if (!ok) continue;
    if (room.ents.some(e => e.tx !== undefined && Math.abs(e.tx - (x + 2)) < 6 && e.ty >= s - 5 && e.ty <= s + 3)) continue;
    if ((room.markers && Object.values(room.markers).some(m => Math.abs(m.x / TS - (x + 2)) < 8))) continue;
    cands.push([x, s]); break;
  }
  if (!cands.length) return;
  const [x, s] = cands[rng.int(Math.floor(cands.length * 0.2), cands.length - 1)], ex = x + 1 + rng.int(0, PW - 3);
  room.tiles[s * room.w + ex] = T_FAKE;
  for (let i = 0; i < PW; i++) for (let j = 1; j <= 2; j++) room.tiles[(s + j) * room.w + x + i] = T_FAKE;
  const di = room.dIndex || 0, id = 'secret';
  room.ents.unshift({ type: 'secret', id, tx: ex, ty: s, x: ex * TS, y: s * TS, px: x, py: s + 1, pw: PW, ph: 2 });
  const cx = ex < x + PW / 2 ? x + PW - 2 : x + 1;
  room.ents.push({ type: 'chest', id: 'secretchest', secretOf: id, secretGear: di, tx: cx, ty: s + 2, x: cx * TS, y: (s + 2) * TS, loot: { glimmer: 60 + di * 18 } });
}
{ const o = getRoom; getRoom = function (id) { const r = o.apply(this, arguments); if (r) placeSecrets(r); return r; }; }

// ---------- secrets found, on the character screen ----------
{ const o = PANELS.pause; PANELS.pause = function () { const pn = o.apply(this, arguments), oi = pn.items; pn.subtitle = pn.subtitle || (() => (G.save && G.save.secrets ? 'Secrets found: ' + G.save.secrets : '')); return pn; }; }
