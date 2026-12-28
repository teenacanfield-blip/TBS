// ===== Boss redesign, part 1: the engine, and the bosses of Mosslight Vale =====
// Every boss now fights its own way (see BOSS_DESIGN.md). A boss is chosen by its dungeon, not by its body:
// BX[dungeon index] = { setup, ai, mul (how much a hit hurts it, by where it lands), phase2, front/back (extra drawing),
// arena (its own room), dark (how dark the room is), hint }. There is no free stun bar any more: each boss is stunned
// only by its own weakness, and the SUPER reward stays. There is no general rage either: each phase changes the fight.
'use strict';
const BX = {};

// ---------- sound and small helpers ----------
function bxTone(f, dur = 1, v = 0.1, wave = 'sine', f1) { try { if (!Audio2.ok) return; Audio2.tone(Audio2.ctx.currentTime, f, f1 || f, dur, wave, v, true); } catch (e) { } }
function bxBell(f, v = 1) { [1, 2.76, 5.4].forEach((m, i) => bxTone(f * m, 1.7 - i * 0.45, 0.13 / (i + 1) * v)); }
function bxStun(b, t, msg) {
  if (b.dead) return; b.stunnedT = t; b.vx = 0; b.atkBox = null; b.tongue = null; b.st = 'idle'; b.tm = 30; b._wasStun = 1; b.hidden = false; b.under = false; b.low = false; b.alpha = 1;
  Audio2.fx('clank'); Audio2.fx('bell', 0.5); shake(7); UI.pop(msg || 'STUNNED!');
  if (!G._bxSuperTold) { G._bxSuperTold = 1; UI.toast('It is stunned! Strike it now for a SUPER ATTACK.'); }
}
function bxPhase(b) { // the second phase: a real change in the fight, never just "faster"
  if (b.phase !== 1 || b.dead) return; b.phase = 2; b.stunnedT = 0; b.atkBox = null; b.tongue = null; b.hidden = false; b.under = false; b.low = false; b.alpha = 1;
  b.st = 'phase'; b.tm = b.bx.phaseT || 110; Audio2.fx('stinger'); Audio2.fx('screech', 0.6); shake(10); G.hurtFlash = 10; if (b.bx.phase2) b.bx.phase2(b);
}
// the players a boss can strike here: on the host of an online game that includes the partner (bosses_net.js sends them the blow)
const bxLocals = () => G.players.filter(p => (!p.remote || (Net.isHost && Net.connected)) && !p.downed);
const bxFace = (b, P) => { b.face = sign(P.cx - b.cx) || b.face || 1; };
function bxGo(b, st, tm) { b.st = st; b.tm = tm; }

// ---------- hazards that move and draw themselves (rings, skulls, fire) ----------
class BHaz {
  constructor(o) { Object.assign(this, { t: 0, dead: false, dmg: 0, x: 0, y: 0, w: 4, h: 4, delay: 0, life: 0 }, o); }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
  update() {
    this.t++; if (this.tick) this.tick(this); if (this.dead) return;
    if (this.dmg && this.t > this.delay) for (const p of bxLocals()) if (overlap(p, this)) { if (this.touch) this.touch(this, p); else p.hurt(this.dmg, this.cx); }
    if (this.life && this.t >= this.life) this.dead = true;
  }
  draw(ctx, cx, cy) { if (this.paint) this.paint(this, ctx, Math.round(this.x - cx), Math.round(this.y - cy)); }
}

// ---------- parts of a boss you can strike: bells, lanterns, snares, moths ----------
class BPart {
  constructor(b, o) { Object.assign(this, { isBoss: true, isPart: true, boss: b, dead: false, hp: 1, maxHp: 1, flash: 0, st: 'fight', t: 0, uid: bossUid++, w: 10, h: 10, x: 0, y: 0, vx: 0, vy: 0, stunnedT: 0, spawnFx: 0, off: false, xp: 0 }, o); }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
  hurtbox() { return this.off ? { x: -9999, y: -9999, w: 0, h: 0 } : { x: this.x, y: this.y, w: this.w, h: this.h }; }
  onHit(d) { if (this.off || this.dead) return; this.flash = 6; if (this.hit) this.hit(this, d); }
  update() {
    this.t++; if (this.flash > 0) this.flash--; const b = this.boss; if (!b || b.dead || G.boss !== b) { this.dead = true; return; }
    if (this.tick) this.tick(this);
    if (this.touchDmg && !this.off) for (const p of bxLocals()) if (overlap(p, this)) p.hurt(this.touchDmg, this.cx);
  }
  draw(ctx, cx, cy) { if (this.paint) this.paint(this, ctx, Math.round(this.x - cx), Math.round(this.y - cy)); }
  light() { return this.glow ? this.glow(this) : null; }
  snap() { return null; }
}
function bxPart(b, o) { const q = new BPart(b, o); G.enemies.push(q); return q; }
const bxParts = (b, tag) => G.enemies.filter(e => e.isPart && e.boss === b && !e.dead && (!tag || e[tag]));

// ---------- where a hit lands: the attack box for swings, the shot for spells ----------
G._hitPt = null;
{ const o = Player.prototype.applyHits; Player.prototype.applyHits = function (hb) { const s = G._hitPt; G._hitPt = { x: hb.x + hb.w / 2, y: hb.y + hb.h / 2, hb, melee: true, p: this }; try { return o.apply(this, arguments); } finally { G._hitPt = s; } }; }
{ const o = Shot.prototype.update; Shot.prototype.update = function () { if (!this.owner) return o.apply(this, arguments); const s = G._hitPt; G._hitPt = { x: this.x, y: this.y, shot: this, p: this.owner }; try { return o.apply(this, arguments); } finally { G._hitPt = s; } }; }
function bxThud(b, pt) { Audio2.fx('clank', 0.5); bxTone(70, 0.15, 0.08, 'square', 50); FX.burst(pt ? pt.x : b.cx, pt ? pt.y : b.cy, '#8a8070', 4); if (!b._thudTold && (b._thuds = (b._thuds || 0) + 1) >= 6) { b._thudTold = 1; if (b.bx.thud) UI.toast(b.bx.thud); } }
{ const o = hitEnemy; hitEnemy = function (e, d, kb, crit, src) {
  if (e && e.isPart) { // a part takes the blow itself: no damage numbers, its own sound
    const b = e.boss; if (!b || b.st === 'intro' || e.off) return; e._src = src && src.char ? src : null; e._kb = kb; e._pt = G._hitPt;
    if (src && src.char && !src.remote) registerCombo(src);
    if (Net.isGuest) { e.flash = 6; return; } applyEnemyDamage(e, d, kb); return;
  }
  if (e && e.isBoss && e.bx) {
    e._src = src && src.char ? src : null; e._pt = G._hitPt || (src && src.cx !== undefined ? { x: src.cx, y: src.cy } : null);
    if (e.stunnedT <= 0 && e.st !== 'intro' && e.bx.mul) { const m = e.bx.mul(e, e._pt, e._src); if (m <= 0) { bxThud(e, e._pt); FX.text(e.cx, e.y - 4, '0', '#8a8070'); return; } if (m < 0.6) bxThud(e, e._pt); d = Math.max(1, Math.round(d * m)); }
  }
  return o.call(this, e, d, kb, crit, src);
}; }

// ---------- the boss itself ----------
{ const o = Boss.prototype.onHit; Boss.prototype.onHit = function (d) {
  if (!this.bx) return o.call(this, d);
  if (this.st === 'intro' || this.dead) return; const D = this.bx;
  if (this.stunnedT > 0 && d >= Math.ceil(this.maxHp / 3)) { this.hp -= d; this.flash = 14; this.stunnedT = 0; this.st = 'idle'; this.tm = 40; }
  else { this.hp -= d; this.flash = 5; if (D.onHurt) D.onHurt(this, d); }
  if (this.phase === 1 && this.hp < this.maxHp * (D.phaseAt || 0.5)) bxPhase(this);
  if (this.hp <= 0) { this.hp = 0; this.dead = true; G.onBossDefeated(this); }
}; }
{ const o = Boss.prototype.hurtbox; Boss.prototype.hurtbox = function () {
  if (!this.bx) return o.call(this);
  if (this.hidden || this.under) return { x: -9999, y: -9999, w: 0, h: 0 };
  if (this.bx.hurtbox) return this.bx.hurtbox(this);
  if (this.low) return { x: this.x + 2, y: this.y + this.h - 36, w: this.w - 4, h: 34 };
  return o.call(this);
}; }
{ const o = Boss.prototype.light; Boss.prototype.light = function () { if (this.bx && this.bx.light) return this.bx.light(this); return o.call(this); }; }
// fading a boss out (it hides, burrows or stalks) draws it on its own layer; its eyes are drawn later, so they still show
let bxOff = null;
{ const o = Boss.prototype.draw; Boss.prototype.draw = function (ctx, cx, cy) {
  if (!this.bx) return o.call(this, ctx, cx, cy);
  const D = this.bx; if (D.back) D.back(this, ctx, cx, cy);
  const a = this.alpha === undefined ? 1 : this.alpha; G._bxArt = D.art ? (art => D.art(this, art)) : null;
  try {
    if (a >= 0.99) o.call(this, ctx, cx, cy);
    else if (a > 0.01) {
      const cv = ctx.canvas; if (!bxOff) bxOff = document.createElement('canvas'); if (bxOff.width !== cv.width || bxOff.height !== cv.height) { bxOff.width = cv.width; bxOff.height = cv.height; }
      const c2 = bxOff.getContext('2d'); c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, bxOff.width, bxOff.height); c2.imageSmoothingEnabled = false; c2.setTransform(ctx.getTransform());
      o.call(this, c2, cx, cy); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.drawImage(bxOff, 0, 0); ctx.restore();
    }
  } finally { G._bxArt = null; }
  if (D.front) D.front(this, ctx, cx, cy);
}; }
{ const o = bossPose; bossPose = function () { const a = o.apply(this, arguments); return G._bxArt ? G._bxArt(a) : a; }; }
const bxArtCache = new WeakMap(), bxBoxCache = {};
// a box over part of a boss's picture (fractions of its drawn shape: 0 = front edge, 1 = back edge; 0 = top, 1 = feet), in world pixels
function bxArtBox(b, f0, g0, f1, g1) {
  const k = b.kind + b.region; let bb = bxBoxCache[k];
  if (!bb) { const art = bossPose(b.kind, b.region, 0, 1), c = art.c, W = c.width, H = c.height, px = c.getContext('2d').getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    bb = bxBoxCache[k] = { x0, y0, x1, y1, W, H }; }
  const left = b.cx - bb.W / 2, top = b.y + b.h - bb.H + (b.flying && !(b.bx && b.bx.faceArt) ? (bb.H - b.h) / 2 : 0), bw = bb.x1 - bb.x0, bh = bb.y1 - bb.y0;
  let ax = bb.x0 + f0 * bw, bx2 = bb.x0 + f1 * bw; if (b.face > 0 && (!b.flying || (b.bx && b.bx.faceArt))) { ax = bb.W - ax; bx2 = bb.W - bx2; }
  const X0 = left + Math.min(ax, bx2), X1 = left + Math.max(ax, bx2); return { x: X0, y: top + bb.y0 + g0 * bh, w: X1 - X0, h: (g1 - g0) * bh };
}
function bxArtMod(art, key, fn) { // a changed copy of a boss picture (antlers snapped, bell cracked), made once and kept
  let m = bxArtCache.get(art); if (!m) { m = {}; bxArtCache.set(art, m); } if (m[key]) return m[key];
  const cp = src => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0); fn(g, c.width, c.height, src === art.flash); return c; };
  return (m[key] = Object.assign(Object.create(Object.getPrototypeOf(art)), art, { c: cp(art.c), flash: cp(art.flash) }));
}

BOSS_AI.bx = function (b, P) {
  const D = b.bx;
  if (b._wasStun) { b._wasStun = 0; if (D.afterStun) D.afterStun(b, P); }
  if (b.st === 'intro') { if (D.intro) D.intro(b, P); if (--b.tm <= 0) bxGo(b, 'idle', 40); return; }
  if (b.st === 'phase') { b.vx = 0; b.atkBox = null; b.pose = b.tm % 12 < 6 ? 2 : 3; if (D.phaseAnim) D.phaseAnim(b, P); if (--b.tm <= 0) bxGo(b, 'idle', 30); return; }
  if (D.hint && !b.bxUsed && b.t === 60 * 50) UI.toast(D.hint);
  D.ai(b, P);
};
{ const o = startBoss; startBoss = function (kind, dIndex, x, y) {
  o.apply(this, arguments); const b = G.boss, D = BX[dIndex];
  if (!b || !D || (D.kind && D.kind !== kind)) return;
  b.bx = D; b.ai = 'bx'; b.stunMax = 1e9; b.stun = 0; b.alpha = 1; b.pose = 0; if (D.flying !== undefined) b.flying = D.flying; if (D.setup) D.setup(b);
}; }
// when a boss falls, its parts and its darkness go with it
{ const o = G.onBossDefeated; G.onBossDefeated = function (b) { for (const e of G.enemies) if (e.isPart) e.dead = true; return o.apply(this, arguments); }; }
{ const o = updateDread; updateDread = function () { o.apply(this, arguments); const b = G.boss; if (b && b.bx && !b.dead && b.bxDark != null && b.st !== 'intro') G.darken = approach(G.darken, b.bxDark, 0.02); }; }
// a player caught in a snare stays put until it breaks (mash jump or attack to pull free)
{ const o = Player.prototype.update; Player.prototype.update = function () {
  const x0 = this.x; o.apply(this, arguments);
  if (this.bxRoot > 0) { this.bxRoot--; this.x = x0; this.vx = 0; if (!this.remote && (this.pressed('jump') || this.pressed('attack'))) { this.bxRoot -= 12; FX.dust(this.cx, this.y + this.h, 2); } if (G.frame % 6 === 0) FX.burst(this.cx, this.y + this.h - 2, '#d8cdb6', 1); }
}; }

// ---------- each boss gets its own room ----------
{ const o = buildBoss; buildBoss = function (i) {
  const D = BX[i]; if (!D || !D.arena) return o(i);
  const DD = DUNGEONS[i], W = 36, H = 18, fy = H - 3, b = new Builder(W, H);
  b.fill(1, 2, W - 2, fy - 2, T_AIR); b.fill(0, fy - 4, 1, 4, T_AIR);
  D.arena(b, W, H, fy);
  b.marker('start', 2, fy - 1); b.marker('center', Math.floor(W / 2), fy - 1);
  b.ent('door', 1, fy - 4, { h: 4, id: 'bossgate', cond: { not: ['boss:active'] } });
  b.ent('bossfight', 0, 0, { boss: DD.boss, dIndex: i, tx: Math.floor(W / 2), ty: fy - 1, trigger: 7 });
  b.exits.push({ side: 'left', y0: fy - 4, y1: fy - 1, to: 'd' + i + 'f' + (DD.floors - 1), at: 'end' });
  return finishRoom(b, { id: 'd' + i + 'b', kind: 'boss', style: 'brick', region: DD.region, dIndex: i, name: DD.bossName, sub: DD.bossSub, song: 'boss', ambient: 0.5 });
}; }
const bxLedges = (b, W, fy) => { b.fill(6, fy - 2, 4, 1, T_ONEWAY); b.fill(W - 10, fy - 2, 4, 1, T_ONEWAY); };

// ---------- small pixel drawings used by several bosses ----------
function bxPx(ctx, x, y, col, w = 1, h = 1) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
function bxLanternArt(ctx, x, y, lit, t, col = '#ffb050') { // an iron lantern, 8x12
  bxPx(ctx, x + 3, y, OUTLINE, 2, 2); bxPx(ctx, x + 1, y + 2, OUTLINE, 6, 1); bxPx(ctx, x, y + 3, OUTLINE, 8, 8); bxPx(ctx, x + 1, y + 11, OUTLINE, 6, 1);
  bxPx(ctx, x + 1, y + 3, '#4a4038', 6, 1); bxPx(ctx, x + 1, y + 10, '#4a4038', 6, 1);
  bxPx(ctx, x + 1, y + 4, lit ? '#3a2a18' : '#1a1614', 6, 6);
  if (lit) { const f = (t >> 3) % 2; bxPx(ctx, x + 3, y + 5 + f, col, 2, 4 - f); bxPx(ctx, x + 3, y + 7, '#fff0c0', 2, 2); bxPx(ctx, x + 2, y + 8, col, 4, 1); }
  else { bxPx(ctx, x + 3, y + 8, '#3a3430', 2, 1); }
  bxPx(ctx, x + 1, y + 4, '#6a5a48', 1, 6); bxPx(ctx, x + 4, y + 4, '#6a5a48', 1, 6);
}

// =====================================================================================================================
// 1. THE TOLLING DEAD: it shakes with rage and lightning answers from the roof and the floor, never from it.
//    Every bolt is marked first. Its hammer sticks in the floor after a smash: ring the bell on its back to stagger it.
// =====================================================================================================================
// one upright bolt of lightning: a flickering line marks its path, then it strikes. from: 'roof' (down) or 'floor' (up)
function stormBolt(b, from, x, y, w, h, wait) {
  const seed = R.int(0, 999), zag = (i, t) => { const v = Math.sin((i + 1) * 12.9898 + seed + (t >> 1) * 78.233) * 43758.5453; return Math.round((v - Math.floor(v) - 0.5) * 9); };
  G.hazards.push(new BHaz({ x, y, w, h, dmg: b.dmg, delay: wait, life: wait + 11, bolt: from,
    tick: q => { if (b.dead || G.boss !== b) { q.dead = true; return; }
      if (q.t === wait) { shake(4); Audio2.fx('boom', 0.35); bxTone(1500, 0.22, 0.05, 'sawtooth', 70); FX.burst(x + w / 2, from === 'roof' ? y + h : y, '#bfe0ff', 6); } },
    paint: (q, ctx, sx, sy) => { const t = q.t, mid = sx + (w >> 1), seg = (c, i, off, thick, col, n = 6) => bxPx(c, mid + off - (thick >> 1), sy + i, col, thick, Math.min(n, h - i));
      G.lateDraw.push(c => { // drawn over the dark, so it can always be seen coming
        if (t <= wait) { if (t % 6 < 4) { const a = 0.25 + 0.5 * t / wait; for (let i = (from === 'roof' ? t >> 1 : 1200 - (t >> 1)) % 12; i < h; i += 12) seg(c, i, 0, 1, rgba('#8ec8ff', a), 5); }
          const glow = rgba('#ffffff', 0.4 + 0.5 * t / wait); for (let k = -1; k <= 1; k++) seg(c, from === 'roof' ? 0 : h - 3, k * 4, 2, glow, 3); // where it comes from
          if (from === 'roof') bxPx(c, sx - 2, sy + h - 2, rgba('#8ec8ff', 0.3 + 0.5 * t / wait), w + 4, 2); return; }
        const a = t > wait + 7 ? 0.45 : 1; let last = 0;
        for (let i = 0; i < h; i += 6) { const o = zag(i, t); seg(c, i, o, 7, rgba('#5a8cff', 0.35 * a)); seg(c, i, o, 3, rgba('#bfe0ff', a)); seg(c, i, o, 1, rgba('#ffffff', a));
          bxPx(c, mid + Math.min(o, last), sy + i, rgba('#e8f4ff', a), Math.abs(o - last) + 1, 1); last = o; } }); } }));
}
function stormColumns(b, P, from, n, wait) { // bolts from the roof or the floor: the first where you stand, none on the boss
  const xs = [], half = b.w / 2 + 14, ok = x => x > b.arenaL + 4 && x < b.arenaR - 4 && Math.abs(x - b.cx) > half && xs.every(q => Math.abs(q - x) >= 46);
  if (P && ok(P.cx)) xs.push(P.cx); for (let k = 0; k < 60 && xs.length < n; k++) { const x = R.range(b.arenaL + 8, b.arenaR - 8); if (ok(x)) xs.push(x); }
  const top = 5 * TS, h = from === 'roof' ? b.floorY - top : 54; for (const x of xs) stormBolt(b, from, Math.round(x) - 6, b.floorY - h, 12, h, wait);
}
function stormRoll(b, wait) { // roof bolts that roll across the room one after another: slip through once one has struck
  const top = 5 * TS, half = b.w / 2 + 14, dir = R.pick([-1, 1]); let i = 0;
  for (let x = b.arenaL + 14; x < b.arenaR - 10; x += 50) { const X = Math.round(dir > 0 ? x : b.arenaL + b.arenaR - x); if (Math.abs(X - b.cx) > half) stormBolt(b, 'roof', X - 6, top, 12, b.floorY - top, wait + i * 8); i++; }
}
BX[0] = {
  kind: 'bell', hint: 'The bell on its back hums when its hammer is stuck in the floor.', thud: null,
  arena(b, W, H, fy) { b.fill(1, 2, W - 2, 3, T_SOLID); bxLedges(b, W, fy); }, // a crypt with a low roof: no staying up in the air for long
  setup(b) {
    b.bell = bxPart(b, { w: 34, h: 40, off: true,
      tick: q => { const r = bxArtBox(b, 0.5, 0, 1, 0.72); q.x = r.x; q.y = r.y; q.w = r.w; q.h = r.h; q.off = b.st === 'intro' || b.stunnedT > 0; },
      hit: q => {
        if (b.st === 'stuck') { b.bxUsed = 1; bxBell(120, 1.8); FX.ring(q.cx, q.cy, '#ffe080', 46); FX.ring(q.cx, q.cy, '#ffffff', 26); bxStun(b, 220, 'THE BELL RINGS!'); }
        else { Audio2.fx('clank', 0.7); bxBell(180, 0.3); FX.burst(q.cx, q.cy, '#c8a060', 4); }
      },
      paint: (q, ctx, x, y) => { if (b.st !== 'stuck' || b.stunnedT > 0) return; const t = q.t; // the bell shimmers while the hammer is stuck: strike it now
        for (let k = 0; k < 6; k++) { const a = t / 10 + k * Math.PI / 3, px = Math.round(x + q.w / 2 + Math.cos(a) * (q.w / 2 + 2)), py = Math.round(y + q.h / 2 + Math.sin(a) * (q.h / 2 + 2)); bxPx(ctx, px, py, k % 2 ? '#ffe080' : '#ffffff', 2, 2); } } });
  },
  phase2(b) { UI.toast('The bell cracks. The storm answers its rage.'); },
  phaseAnim(b, P) { if (b.tm % 36 === 0) Audio2.fx('roar', 0.6); if (b.tm === 70) stormColumns(b, null, 'roof', 4, 44); },
  art(b, art) { return (b.st === 'rage' || b.st === 'phase') && b.t % 10 < 7 ? bxArtMod(art, 'rage', (g, W, H, flash) => { if (flash) return; g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,40,24,0.38)'; g.fillRect(0, 0, W, H); }) : art; }, // red with anger
  ai(b, P) {
    b.atkBox = null; const d = Math.abs(P.cx - b.cx), p2 = b.phase > 1;
    switch (b.st) {
      case 'idle': bxFace(b, P); b.vx = d > 90 ? b.face * 0.7 : d < 40 ? -b.face * 0.45 : 0; b.pose = Math.floor(b.t / 20) % 2;
        if (--b.tm <= 0) {
          if (P.y + P.h < b.y + 24 && d < 64) { bxGo(b, 'swingUp', 26); Audio2.fx('swing', 0.4); break; }
          const a = b.pick(p2 ? ['rage', 'drag', 'drag', 'rage'] : ['rage', 'drag', 'rage']);
          if (a === 'rage') { // waves from above and below
            b.waves = p2 ? R.pick([['roof', 'floor', 'roll', 'roof'], ['roll', 'floor', 'roof', 'floor'], ['floor', 'roof', 'floor', 'roll']]) : R.pick([['roof', 'floor', 'roof'], ['floor', 'roof', 'roll'], ['roof', 'roll', 'floor']]);
            b.waveI = 0; bxGo(b, 'rage', 46); Audio2.fx('roar', 0.9); shake(5); if (!G._stormTold) { G._stormTold = 1; UI.toast('It is furious! Watch the roof and the floor.'); } }
          else bxGo(b, 'drag', 100);
          b.vx = 0;
        } break;
      case 'rage': b.vx = 0; b.pose = b.t % 12 < 6 ? 2 : 3; // it only shakes and roars: the lightning comes from everywhere else
        if (b.t % 5 === 0) FX.burst(b.cx + R.range(-24, 24), b.y + R.range(0, b.h), '#ff5a30', 1); if (b.tm % 16 === 0) shake(2);
        if (--b.tm <= 0) {
          const k = b.waves[b.waveI++], wait = p2 ? 38 : 46;
          if (k === 'roof' || k === 'floor') stormColumns(b, P, k, p2 ? 6 : 4, wait); else stormRoll(b, wait);
          bxTone(300, 0.5, 0.03, 'triangle', 900); const roll = k === 'roll' ? 60 : 0; if (b.waveI < b.waves.length) b.tm = (p2 ? 50 : 64) + roll; else bxGo(b, 'recover', wait + 24 + roll);
        } break;
      case 'drag': b.vx = b.face * (p2 ? 1.25 : 1.0); b.pose = b.t % 16 < 8 ? 0 : 1; // the hammer scrapes the floor toward you
        b.atkBox = { x: b.face > 0 ? b.x + b.w - 4 : b.x - 18, y: b.floorY - 10, w: 22, h: 10 };
        if (b.t % 6 === 0) { FX.burst(b.face > 0 ? b.x + b.w + 6 : b.x - 6, b.floorY - 2, '#ffd080', 2); if (b.t % 12 === 0) Audio2.fx('swing', 0.2); }
        bxFace(b, P); if (d < 54 || --b.tm <= 0) { bxGo(b, 'raise', 30); b.vx = 0; FX.glint(b.cx + b.face * 20, b.y + 6); bxTone(180, 0.5, 0.05, 'triangle', 620); } break;
      case 'raise': b.vx = 0; b.pose = 2; if (--b.tm <= 0) { bxGo(b, 'smash', 8); shake(9); Audio2.fx('boom'); FX.dust(b.cx + b.face * 30, b.floorY, 14); } break;
      case 'smash': b.pose = 3; b.atkBox = { x: b.face > 0 ? b.x + b.w - 6 : b.x - 38, y: b.floorY - 34, w: 44, h: 34 }; if (--b.tm <= 0) bxGo(b, 'stuck', p2 ? 95 : 125); break;
      case 'stuck': b.vx = 0; b.pose = 4; if (b.tm % 24 === 0) { Audio2.fx('crumble', 0.25); FX.dust(b.cx + b.face * 30, b.floorY, 3); } if (b.tm % 40 === 20) bxTone(240, 0.6, 0.03);
        if (--b.tm <= 0) { bxGo(b, 'yank', 20); Audio2.fx('break', 0.5); } break;
      case 'yank': b.pose = 2; if (--b.tm <= 0) bxGo(b, 'idle', 36); break;
      case 'swingUp': b.vx = 0; b.pose = 2; if (--b.tm <= 0) { bxGo(b, 'swing', 12); Audio2.fx('swing'); } break;
      case 'swing': b.pose = 3; b.atkBox = { x: b.cx - 48, y: b.y - 44, w: 96, h: 40 }; if (--b.tm <= 0) bxGo(b, 'recover', 30); break;
      case 'recover': b.vx = 0; b.pose = 0; if (--b.tm <= 0) bxGo(b, 'idle', p2 ? 26 : 40); break;
      default: bxGo(b, 'idle', 30);
    }
  },
  back(b, ctx, cx, cy) { // the hammer's swing arc warning, drawn behind it
    if (b.st === 'swingUp' && b.tm % 6 < 4) { ctx.fillStyle = 'rgba(255,90,80,0.18)'; ctx.fillRect(Math.round(b.cx - 48 - cx), Math.round(b.y - 44 - cy), 96, 40); }
  },
  front(b, ctx, cx, cy) { // in the second phase the bell is cracked from rim to crown
    if (b.phase < 2 || !b.bell) return; const q = b.bell, x = Math.round(q.x - cx), y = Math.round(q.y - cy), dx = -b.face;
    const pts = [[q.w / 2 + dx * 2, 4], [q.w / 2 - dx * 3, 12], [q.w / 2 + dx * 4, 19], [q.w / 2, 27], [q.w / 2 + dx * 5, 36]];
    for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx2, by] = pts[i + 1], n = Math.max(Math.abs(bx2 - ax), Math.abs(by - ay)); for (let k = 0; k <= n; k++) { const px = Math.round(x + ax + (bx2 - ax) * k / n), py = Math.round(y + ay + (by - ay) * k / n); bxPx(ctx, px, py, OUTLINE, 2, 1); if (b.t % 40 < 20) bxPx(ctx, px + 1, py, '#ff9040'); } }
  }
};

// =====================================================================================================================
// 2. MAWMOTHER: her hide shrugs off blows; her open mouth does not. She burrows and comes up under you, lashes her tongue
//    (it sticks in the wall if it misses: her mouth is held open), and inhales everything. Knock a swallowed digger's
//    lantern into her mouth while she inhales and she chokes.
// =====================================================================================================================
function mawMouth(b) { b.mx = b.cx + b.face * 26; b.my = b.y + 13; return b.mx; }
function mawLantern(b, x, y, vx = 0, vy = 0) {
  return bxPart(b, { w: 8, h: 12, x, y, vx, vy, lantern: 1, hp: 1,
    tick: q => { q.vy = Math.min(q.vy + 0.3, 6);
      if (b.st === 'inhale') { mawMouth(b); q.vx += sign(b.mx - q.cx) * (b.phase > 1 ? 0.17 : 0.13); q.vy -= dist(q.cx, q.cy, b.mx, b.my) < 60 ? 0.2 : 0; }
      q.vx *= q.onGround ? 0.9 : 0.99; moveBody(q, q.vx, q.vy); if (q.hitX) { q.vx *= -0.6; Audio2.fx('clank', 0.3); }
      if (b.st === 'inhale' && !b.dead && dist(q.cx, q.cy, b.mx, b.my) < 17) { q.dead = true; b.bxUsed = 1; b.mouth = false; b.lanternCd = 280; FX.burst(b.mx, b.my, '#ffb050', 18); Audio2.fx('roar', 0.7); bxStun(b, 240, 'SHE CHOKES!'); } },
    hit: q => { const s = q._src, dir = (q._kb && q._kb[0]) || (s ? sign(q.cx - s.cx) : 1) || 1; q.vx = dir * 4.4; q.vy = q._kb && q._kb[1] < 0 ? -5 : -2.6; Audio2.fx('clank', 0.6); FX.burst(q.cx, q.cy, '#ffd080', 4); },
    paint: (q, ctx, x, y) => bxLanternArt(ctx, x, y, true, q.t),
    glow: () => ({ r: 34, color: '#ffb050', a: 0.5 }) });
}
BX[1] = {
  kind: 'toad', hint: 'Her mouth is soft. And the diggers\' lanterns are still lying about...', thud: 'Her hide is too thick. Wait for her mouth to open.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { b.mouth = false; b.lanternCd = 0; mawLantern(b, b.arenaL + 70, b.floorY - 14); mawLantern(b, b.arenaR - 78, b.floorY - 14); },
  mul(b, pt) { if (b.under) return 0; if (b.mouth && pt && (pt.x - b.cx) * b.face > 2) return 1.3; return b.mouth ? 0.6 : 0.25; },
  phase2(b) { UI.toast('Her belly glows. She is starving now.'); b.mouth = false; b.tongue = null; },
  phaseAnim(b) { b.pose = 4; if (b.tm === 60 || b.tm === 30) { mawMouth(b); mawLantern(b, b.mx - 4, b.my, b.face * R.range(1.6, 3.4), -4.5); Audio2.fx('roar', 0.4); } },
  ai(b, P) {
    b.atkBox = null; if (b.st !== 'tongueOut' && b.st !== 'stuck') b.tongue = null; mawMouth(b);
    const p2 = b.phase > 1, d = Math.abs(P.cx - b.cx), lanterns = bxParts(b, 'lantern').length; if (b.lanternCd > 0) b.lanternCd--;
    switch (b.st) {
      case 'idle': b.mouth = false; b.alpha = 1; bxFace(b, P); b.pose = Math.floor(b.t / 25) % 2; b.vx *= 0.8;
        if (--b.tm <= 0) {
          if (lanterns < (p2 ? 3 : 2) && b.lanternCd <= 0) { bxGo(b, 'cough', 40); break; }
          const a = b.pick(['burrow', 'tongue', 'inhale']); b.vx = 0; b.second = 0;
          if (a === 'burrow') bxGo(b, 'dig', 30); else if (a === 'tongue') { bxGo(b, 'tongueUp', 24); Audio2.fx('roar', 0.3); } else { bxGo(b, 'inhaleUp', 30); bxTone(60, 0.8, 0.06, 'sawtooth', 120); }
        } break;
      case 'cough': b.pose = 4; b.mouth = true; if (b.tm === 20) { mawLantern(b, b.mx - 4, b.my, b.face * R.range(1.4, 3.6), -4.2); Audio2.fx('roar', 0.4); b.lanternCd = 200; } if (--b.tm <= 0) bxGo(b, 'idle', 30); break;
      // --- burrow: she sinks, a dust trail hunts you, then she bursts up where the ground cracks ---
      case 'dig': b.pose = 2; b.vx = 0; b.alpha = Math.max(0, b.tm / 30); if (b.t % 3 === 0) FX.dust(b.cx + R.range(-20, 20), b.floorY, 3);
        if (--b.tm <= 0) { b.under = true; b.alpha = 0; b.trail = b.cx; bxGo(b, 'tunnel', p2 ? 70 : 85); } break;
      case 'tunnel': { const T = b.tgt() || P; b.trail = approach(b.trail, T.cx, p2 ? 2.1 : 1.7); b.x = clamp(b.trail - b.w / 2, b.arenaL - 16, b.arenaR - b.w + 16); b.vx = 0;
        if (b.t % 3 === 0) FX.dust(b.trail + R.range(-6, 6), b.floorY, 2); if (b.t % 18 === 0) Audio2.fx('crumble', 0.25); if (--b.tm <= 0) { bxGo(b, 'tell', 26); Audio2.fx('break', 0.5); } break; }
      case 'tell': if (b.t % 4 === 0) FX.dust(b.cx + R.range(-24, 24), b.floorY, 3); if (b.tm % 8 === 0) shake(2); if (--b.tm <= 0) { b.under = false; b.alpha = 1; b.vy = -8; bxGo(b, 'erupt', 12); shake(8); Audio2.fx('boom'); FX.burst(b.cx, b.floorY, '#6a5040', 16, { up: true }); } break;
      case 'erupt': b.pose = 3; b.atkBox = { x: b.x - 4, y: b.floorY - 44, w: b.w + 8, h: 44 }; if (--b.tm <= 0) bxGo(b, 'land', 40); break;
      case 'land': b.pose = 0; if (b.onGround) { b.vx = 0; if (p2 && !b.second) { b.second = 1; bxGo(b, 'dig', 26); } else bxGo(b, 'recover', 36); } break;
      // --- tongue: a lash at shin height (jump it); if it reaches the wall it sticks there and her mouth is held open ---
      case 'tongueUp': b.pose = 4; b.mouth = true; if (b.tm > 10) bxFace(b, P); if (b.tm === 10) FX.glint(b.mx, b.my); if (--b.tm <= 0) { bxGo(b, 'tongueOut', 14); b.ext = 0; Audio2.fx('dash', 0.5); } break;
      case 'tongueOut': { b.pose = 4; b.mouth = true; const wall = b.face > 0 ? b.arenaR + 14 - b.mx : b.mx - (b.arenaL - 14), reach = 170;
        b.ext = Math.min(Math.min(reach, wall), b.ext + 14); b.tongue = { x: b.mx, y: b.floorY - 12, len: b.face * b.ext };
        b.atkBox = { x: Math.min(b.mx, b.mx + b.face * b.ext), y: b.floorY - 15, w: b.ext, h: 7 };
        if (b.ext >= Math.min(reach, wall)) { if (wall <= reach) { bxGo(b, 'stuck', p2 ? 80 : 105); shake(4); Audio2.fx('clank', 0.6); FX.dust(b.mx + b.face * b.ext, b.floorY - 12, 6); } else bxGo(b, 'tongueIn', 12); } break; }
      case 'stuck': b.pose = b.t % 10 < 5 ? 4 : 2; b.mouth = true; b.tongue = { x: b.mx, y: b.floorY - 12, len: b.face * b.ext }; if (b.tm % 20 === 0) Audio2.fx('roar', 0.2); if (--b.tm <= 0) { bxGo(b, 'tongueIn', 12); Audio2.fx('dash', 0.4); } break;
      case 'tongueIn': b.pose = 4; b.mouth = b.tm > 4; b.ext = Math.max(0, b.ext - 16); b.tongue = b.ext > 0 ? { x: b.mx, y: b.floorY - 12, len: b.face * b.ext } : null; if (--b.tm <= 0) bxGo(b, 'recover', 30); break;
      // --- inhale: everything is dragged toward her open mouth: players get swallowed and spat out, lanterns choke her ---
      case 'inhaleUp': b.pose = 4; b.mouth = true; if (--b.tm <= 0) bxGo(b, 'inhale', p2 ? 190 : 150); break;
      case 'inhale': { b.pose = 4; b.mouth = true; b.vx = 0; const pull = p2 ? 1.25 : 0.95;
        for (const q of bxLocals()) if (Math.abs(q.cx - b.mx) < 280) { moveBody(q, sign(b.mx - q.cx) * pull, 0); if (overlap(q, { x: b.mx - 9, y: b.my - 10, w: 18, h: 24 })) { q.hurt(Math.round(b.dmg * 1.4), b.cx); q.vx = b.face * 6; q.vy = -5; Audio2.fx('roar', 0.6); FX.burst(b.mx, b.my, '#a07060', 12); bxGo(b, 'recover', 50); b.mouth = false; break; } }
        if (b.t % 20 === 0) bxTone(70, 0.5, 0.05, 'sawtooth', 50); if (b.st === 'inhale' && --b.tm <= 0) bxGo(b, 'recover', 36); break; }
      case 'recover': b.pose = 0; b.mouth = false; b.vx = 0; if (--b.tm <= 0) bxGo(b, 'idle', p2 ? 24 : 36); break;
      default: bxGo(b, 'idle', 30);
    }
  },
  front(b, ctx, cx, cy) {
    if (b.under) { if (b.st === 'tell') { const x = Math.round(b.cx - cx), y = Math.round(b.floorY - cy); for (let k = -3; k <= 3; k++) bxPx(ctx, x + k * 6 + (b.t % 2), y - 2 - (Math.abs(k) % 2), '#3a2a20', 3, 2); } return; }
    if (b.phase > 1 && b.alpha > 0.5) { const x = Math.round(b.cx - cx), y = Math.round(b.y + b.h * 0.62 - cy), a = 0.18 + 0.1 * Math.sin(b.t / 9); ctx.fillStyle = rgba('#ffb050', a); ctx.fillRect(x - 12, y - 3, 24, 7); ctx.fillRect(x - 8, y - 6, 16, 13); }
    if (b.st === 'inhale') { mawMouth(b); for (let k = 0; k < 10; k++) { const ph = ((b.t * 3 + k * 37) % 120) / 120, side = k % 2 ? 1 : -1, len = 120 * (1 - ph); if (len < 6) continue; const px = Math.round(b.mx + b.face * len - cx), py = Math.round(b.my + side * (6 + (k * 7) % 20) * (1 - ph) - cy); bxPx(ctx, px, py, 'rgba(220,210,190,0.5)', 3, 1); } }
    if (b.mouth && b.st !== 'inhale' && b.t % 30 < 16) { const x = Math.round(b.mx - cx), y = Math.round(b.my - cy); bxPx(ctx, x - 1, y - 1, 'rgba(255,224,128,0.6)', 2, 2); }
  }
};

// =====================================================================================================================
// 3. THE LIGHTDRINKER: four lanterns light her well. She drinks them dark (the room darkens and she heals); strike her
//    while she drinks to break it off. Strike a dark lantern to light it again. With all four burning at once she is
//    dazzled and falls. In her second phase her moth children cover the lanterns she has drunk.
// =====================================================================================================================
BX[2] = {
  kind: 'moth', flying: 1, hint: 'Light the lanterns again. All four at once is more light than she can bear.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); b.fill(10, fy - 6, 4, 1, T_ONEWAY); b.fill(W - 14, fy - 6, 4, 1, T_ONEWAY); b.fill(1, fy - 4, 2, 1, T_SOLID); b.fill(W - 3, fy - 4, 2, 1, T_SOLID); },
  setup(b) {
    b.drank = 1; b.casts = 0; b.bxDark = 0.3;
    const L = (x, y, lit) => bxPart(b, { w: 8, h: 12, x: x - 4, y: y - 12, lamp: 1, lit, lvl: 1,
      hit: q => { if (q.lit) { Audio2.fx('clank', 0.3); return; }
        if (bxParts(b, 'moth').some(m => m.home === q)) { Audio2.fx('clank', 0.4); FX.burst(q.cx, q.cy, '#c8b8a0', 4); if (!b._mothTold) { b._mothTold = 1; UI.toast('Her moths smother the lantern. Clear them first.'); } return; }
        q.lit = true; q.lvl = 1; b.bxUsed = 1; Audio2.fx('select'); bxTone(660, 0.6, 0.06); bxTone(990, 0.5, 0.03); FX.burst(q.cx, q.cy, '#ffd080', 12, { up: true }); },
      paint: (q, ctx, x, y) => { bxPx(ctx, x + 3, y - 6, '#3a3430', 2, 6); bxLanternArt(ctx, x, y, q.lit, q.t); if (!q.lit) { const t = q.t, sx = x, sy = y; G.lateDraw.push(c2 => { const a = 0.35 + 0.25 * Math.sin(t / 14); c2.fillStyle = rgba('#ff7a30', a); c2.fillRect(sx + 3, sy + 7, 2, 2); c2.fillStyle = rgba('#c8b8a0', a * 0.6); c2.fillRect(sx, sy + 3, 1, 8); c2.fillRect(sx + 7, sy + 3, 1, 8); c2.fillRect(sx + 1, sy + 2, 6, 1); }); } if (q.lit && q.lvl < 1 && q.t % 6 < 3) bxPx(ctx, x + 3, y + 5, '#1a1614', 2, 2); },
      glow: q => q.lit ? { r: 40 + 30 * q.lvl, color: '#ffc070', a: 0.6 } : null });
    const fy = b.floorY, A = b.arenaL, Z = b.arenaR;
    b.lamps = [L(A + 4, fy - 64, true), L(Z - 4, fy - 64, false), L(A + (Z - A) * 0.27 + 5, fy - 96, true), L(A + (Z - A) * 0.73 + 3, fy - 96, true)];
  },
  light(b) { return b.st === 'drinking' || b.phase > 1 && b.t % 40 < 20 ? { r: 50, color: '#c0a0ff', a: 0.4 } : null; },
  phase2(b) { UI.toast('She burns with stolen light. Her children wake.'); },
  phaseAnim(b) { b.vx *= 0.9; b.vy = (b.floorY - 150 - b.y) * 0.05; },
  afterStun(b) { bxGo(b, 'snuff', 54); },
  onHurt(b) { if (b.st === 'drinking') { b.intr = (b.intr || 0) + 1; if (b.intr >= 2) { Audio2.fx('screech', 0.7); FX.ring(b.cx, b.cy, '#c0a0ff', 30); b.drinkL = null; bxGo(b, 'recover', 40); b.bxUsed = 1; } } },
  ai(b, P) {
    const p2 = b.phase > 1, lit = b.lamps.filter(q => q.lit), topY = b.floorY - 150;
    b.bxDark = 0.12 + 0.18 * (4 - lit.length); b.pose = Math.floor(b.t / 6) % 4;
    if (lit.length === 4 && b.drank > 0 && b.st !== 'snuff') { b.drank = 0; FX.ring(b.cx, b.cy, '#ffffff', 40); bxStun(b, 230, 'DAZZLED!'); return; }
    switch (b.st) {
      case 'idle': { const tx = P.cx + Math.sin(b.t / 70) * 90; b.vx = clamp((tx - b.cx) * 0.02, -2, 2); b.vy = ((topY + 20 + Math.sin(b.t / 30) * 12) - b.y) * 0.05;
        if (--b.tm <= 0) {
          if (b.casts >= 2 && lit.length) { b.casts = 0; const far = lit.slice().sort((a, c) => Math.abs(c.cx - P.cx) - Math.abs(a.cx - P.cx)); b.drinkL = far[0]; bxGo(b, 'toLamp', 90); break; }
          b.casts++; const a = b.pick(['dust', 'dive', 'fan']); bxGo(b, a === 'dive' ? 'aim' : a, a === 'dust' ? 60 : 36);
        } break; }
      case 'toLamp': { const q = b.drinkL; if (!q || !q.lit) { bxGo(b, 'idle', 20); break; } b.vx = clamp((q.cx - b.cx) * 0.06, -3, 3); b.vy = clamp((q.y - 30 - b.cy) * 0.06, -3, 3);
        if (dist(b.cx, b.cy, q.cx, q.y - 30) < 10 || --b.tm <= 0) { bxGo(b, 'drinking', p2 ? 64 : 96); b.intr = 0; Audio2.fx('whisper', 0.6); } break; }
      case 'drinking': { const q = b.drinkL; b.vx *= 0.8; b.vy *= 0.8; if (!q || !q.lit) { bxGo(b, 'idle', 20); break; } const T = p2 ? 64 : 96; q.lvl = b.tm / T; if (b.t % 12 === 0) bxTone(300 + b.tm * 3, 0.2, 0.03);
        if (--b.tm <= 0) { q.lit = false; q.lvl = 1; b.drank++; b.hp = Math.min(b.maxHp, b.hp + Math.round(b.maxHp * 0.03)); FX.burst(b.cx, b.cy, '#c0a0ff', 14); Audio2.fx('heal');
          if (p2) for (let k = 0; k < 2; k++) bxPart(b, { w: 7, h: 6, moth: 1, home: q, a: k * Math.PI, touchDmg: Math.max(1, Math.round(b.dmg * 0.5)), x: q.cx, y: q.cy,
            tick: m => { if (!m.home) return; m.a += 0.07; m.x = m.home.cx - 3 + Math.cos(m.a) * 11; m.y = m.home.cy - 3 + Math.sin(m.a * 1.6) * 8; },
            hit: m => { m.dead = true; FX.burst(m.cx, m.cy, '#e8dcc8', 8); Audio2.fx('hit', 0.5); },
            paint: (m, ctx, x, y) => { const f = (m.t >> 2) % 2; bxPx(ctx, x, y + 1 + f, '#c8b898', 3, 3 - f); bxPx(ctx, x + 4, y + 1 + f, '#c8b898', 3, 3 - f); bxPx(ctx, x + 3, y + 1, OUTLINE, 1, 5); bxPx(ctx, x + 2, y + 2, '#ff4050'); } });
          b.drinkL = null; bxGo(b, 'idle', 40); } break; }
      case 'snuff': b.vx = clamp(((b.arenaL + b.arenaR) / 2 - b.cx) * 0.04, -2, 2); b.vy = (topY - b.y) * 0.05;
        if (b.tm === 24) { Audio2.fx('dash'); FX.ring(b.cx, b.cy, '#e8dcc8', 90); shake(5); const ls = b.lamps.filter(q => q.lit); for (let k = 0; k < 2 && ls.length; k++) { const q = ls.splice(R.int(0, ls.length - 1), 1)[0]; q.lit = false; FX.burst(q.cx, q.cy, '#5a5048', 8); } }
        if (--b.tm <= 0) bxGo(b, 'idle', 40); break;
      case 'dust': b.vx *= 0.9; b.vy *= 0.9; if (b.tm % 7 === 0) orb(b, b.cx + R.range(-30, 30), b.cy + 10, Math.PI / 2 + R.range(-0.4, 0.4), 0.7 + R.next() * 0.5, '#e8dcc8', { r: 3, life: 400 }); if (--b.tm <= 0) bxGo(b, 'idle', 50); break;
      case 'fan': b.vx *= 0.9; b.vy *= 0.9; if (b.tm === 20) { const a0 = Math.atan2(P.cy - b.cy, P.cx - b.cx); for (let i = 0; i < 5; i++) orb(b, b.cx, b.cy, a0 + (i - 2) * 0.24, 2.6, '#f0e8d8', { r: 3 }); Audio2.fx('shoot'); } if (--b.tm <= 0) bxGo(b, 'idle', 44); break;
      case 'aim': b.vx = 0; b.vy = -0.4; if (b.tm === 36) { b.sx = P.cx; b.sy = P.cy; FX.warnLine(b.cx, b.cy, P.cx, P.cy); Audio2.fx('screech', 0.3); } if (--b.tm <= 0) { const a = Math.atan2(b.sy - b.cy, b.sx - b.cx); b.vx = Math.cos(a) * 5.2; b.vy = Math.sin(a) * 5.2; bxGo(b, 'diving', 40); Audio2.fx('dash'); } break;
      case 'diving': if (b.y + b.h > b.floorY - 6 || b.hitX || --b.tm <= 0) { bxGo(b, 'rise', 44); if (b.y + b.h > b.floorY - 8) { shake(4); FX.dust(b.cx, b.floorY, 10); } } break;
      case 'rise': b.vy = -2; b.vx *= 0.95; if (b.y < topY + 30 || --b.tm <= 0) bxGo(b, 'idle', 44); break;
      case 'recover': b.vx *= 0.9; b.vy = (topY - b.y) * 0.04; if (--b.tm <= 0) bxGo(b, 'idle', 36); break;
      default: bxGo(b, 'idle', 30);
    }
  },
  front(b, ctx, cx, cy) { // while she drinks, the light runs from the lantern up into her
    if (b.st !== 'drinking' || !b.drinkL) return; const q = b.drinkL;
    for (let k = 0; k < 8; k++) { const ph = ((b.t * 2 + k * 16) % 64) / 64, x = Math.round(q.cx + (b.cx - q.cx) * ph + Math.sin(ph * 9 + k) * 3 - cx), y = Math.round(q.cy + (b.cy - q.cy) * ph - cy); bxPx(ctx, x, y, k % 2 ? '#ffd080' : '#ffffff', 2, 2); }
  }
};

// =====================================================================================================================
// 4. THE ANTLERED HOLLOW: a hunter. It fades into the dark, watches you from the back wall, and charges in head-down
//    from the side (a twig snaps first): get up on a ledge or jump it. If it misses it rams the wall and its antlers stick.
//    After three rams the antlers snap off and it drops to all fours: it pounces and throws the skulls it wore.
//    It also leaves bone snares: break them, or mash to pull free.
// =====================================================================================================================
BX[3] = {
  kind: 'stag', phaseAt: 0.4, hint: 'Make it miss. Its antlers stick fast in the wall.',
  arena(b, W, H, fy) { b.fill(5, fy - 3, 5, 1, T_ONEWAY); b.fill(W - 10, fy - 3, 5, 1, T_ONEWAY); b.fill(Math.floor(W / 2) - 2, fy - 3, 4, 1, T_ONEWAY); },
  setup(b) { b.rams = 0; },
  mul(b) { return b.st === 'stuck' ? 1.25 : 1; },
  art(b, art) { if (b.phase < 2) return art; // antlers snapped off: the top of the picture is cleared above the skull, two jagged stumps remain
    return bxArtMod(art, 'snapped', (g, W, H) => { const d = g.getImageData(0, 0, W, H), px = d.data; let top = H; for (let y = 0; y < H && top === H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 0) { top = y; break; }
      const cut = top + Math.round((H - top) * 0.19); g.clearRect(0, 0, W, cut); const s = Math.max(2, Math.round(W / 40));
      for (const fx of [0.3, 0.46]) { const x0 = Math.round(W * fx); g.fillStyle = OUTLINE; g.fillRect(x0 - s, cut - 3 * s, 3 * s, 3 * s); g.fillStyle = '#c8bca0'; g.fillRect(x0, cut - 2 * s, s, 2 * s); g.fillRect(x0 - s, cut - s, s, s); } }); },
  phase2(b) { b.hidden = false; b.low = false; UI.toast('Its antlers snap. It drops to all fours.'); for (let k = 0; k < 2; k++) G.hazards.push(bxSkull(b, b.cx, b.y + 10, (k ? 1 : -1) * 2, -5)); Audio2.fx('break'); },
  ai(b, P) {
    b.atkBox = null; const d = Math.abs(P.cx - b.cx), p2 = b.phase > 1;
    if (!['fade', 'lurk', 'tell'].includes(b.st)) { b.hidden = false; b.alpha = approach(b.alpha, 1, 0.1); }
    switch (b.st) {
      case 'idle': bxFace(b, P); b.low = false; b.pose = p2 ? 3 : 0; b.vx = d > 80 ? b.face * (p2 ? 1.4 : 0.8) : d < 36 ? -b.face * 0.6 : 0;
        if (--b.tm <= 0) { b.vx = 0;
          const a = p2 ? b.pick(d < 56 ? ['swipe', 'pounce', 'skulls'] : ['pounce', 'skulls', 'pounce']) : b.pick(d < 56 ? ['swipe', 'stalk', 'snare'] : ['stalk', 'snare', 'stalk']);
          if (a === 'swipe') { bxGo(b, 'swipeUp', 22); FX.glint(b.cx + b.face * 10, b.y + 8); Audio2.fx('crystal', 0.4); }
          else if (a === 'stalk') { bxGo(b, 'fade', 40); Audio2.fx('whisper', 0.5); }
          else if (a === 'snare') bxGo(b, 'snare', 40);
          else if (a === 'pounce') { bxGo(b, 'crouch', 26); Audio2.fx('roar', 0.3); }
          else bxGo(b, 'throw', 34);
        } break;
      case 'swipeUp': b.pose = 1; if (--b.tm <= 0) { bxGo(b, 'swipe', 10); Audio2.fx('swing'); } break;
      case 'swipe': b.pose = 2; b.atkBox = { x: b.face > 0 ? b.x + b.w - 4 : b.x - 34, y: b.floorY - 44, w: 38, h: 42 }; if (--b.tm <= 0) bxGo(b, 'recover', 34); break;
      // --- the hunt ---
      case 'fade': b.pose = 0; b.vx = -b.face * 1.2; b.alpha = Math.max(0.08, b.tm / 40); if (--b.tm <= 0) { b.hidden = true; b.side = R.pick([-1, 1]); bxGo(b, 'lurk', R.int(70, 120)); } break;
      case 'lurk': { b.alpha = 0.08; const tx = b.side < 0 ? b.arenaL - 16 : b.arenaR - b.w + 16; b.vx = clamp((tx - b.x) * 0.05, -2.2, 2.2); b.face = -b.side;
        if (--b.tm <= 0) { b.x = tx; b.vx = 0; bxGo(b, 'tell', 34); Audio2.fx('break', 0.6); bxTone(900, 0.08, 0.05, 'square', 300); } break; }
      case 'tell': b.alpha = 0.08 + (b.tm % 8 < 4 ? 0.3 : 0); b.vx = 0; if (--b.tm <= 0) { b.hidden = false; b.alpha = 1; b.low = true; bxGo(b, 'charge', 120); Audio2.fx('roar', 0.6); } break;
      case 'charge': b.pose = 2; b.low = true; b.vx = b.face * 7.2; b.atkBox = { x: b.face > 0 ? b.x + b.w - 6 : b.x - 14, y: b.floorY - 34, w: 20, h: 32 }; if (b.t % 2 === 0) FX.after(b); if (b.t % 5 === 0) FX.dust(b.cx, b.floorY, 2);
        if (b.hitX || (b.face > 0 ? b.x >= b.arenaR - b.w + 15 : b.x <= b.arenaL - 15) || --b.tm <= 0) { b.vx = 0; b.low = false; b.rams++; bxGo(b, 'stuck', 120); shake(9); Audio2.fx('boom'); debris(b, 2); FX.burst(b.face > 0 ? b.x + b.w : b.x, b.y + 20, '#c8bca0', 12); b.bxUsed = 1; } break;
      case 'stuck': b.pose = 3; b.vx = 0; if (b.tm % 20 === 0) { Audio2.fx('crumble', 0.3); FX.dust(b.face > 0 ? b.x + b.w : b.x, b.y + 24, 3); }
        if (--b.tm <= 0) { if (b.rams >= 3 && b.phase === 1) bxPhase(b); else { bxGo(b, 'recover', 24); Audio2.fx('break', 0.5); } } break;
      case 'snare': b.pose = 1; b.vx = 0; if (b.tm === 20) { const n = Math.min(2, 4 - bxParts(b, 'snare').length); for (let k = 0; k < n; k++) bxSnare(b, clamp(P.cx + (k ? 1 : -1) * R.range(22, 56), b.arenaL + 10, b.arenaR - 10)); Audio2.fx('crumble', 0.4); } if (--b.tm <= 0) bxGo(b, 'recover', 24); break;
      // --- all fours ---
      case 'crouch': b.pose = 3; b.vx = 0; bxFace(b, P); if (--b.tm <= 0) { b.vy = -8.2; b.vx = clamp((P.cx - b.cx) / 38, -5, 5); bxGo(b, 'air', 60); Audio2.fx('jump', 0.6); } break;
      case 'air': b.pose = 2; if (b.onGround && b.vy >= 0) { b.vx = 0; shake(6); Audio2.fx('boom'); FX.dust(b.cx, b.floorY, 10); b.atkBox = { x: b.x - 10, y: b.floorY - 20, w: b.w + 20, h: 20 }; bxGo(b, 'recover', 36); } else if (--b.tm <= 0) bxGo(b, 'recover', 20); break;
      case 'throw': b.pose = 1; b.vx = 0; if (b.tm === 16) { bxFace(b, P); for (let k = 0; k < 2; k++) G.hazards.push(bxSkull(b, b.cx + b.face * 10, b.y + 14, b.face * (2 + k * 1.2), -3.5 - k)); Audio2.fx('swing'); } if (--b.tm <= 0) bxGo(b, 'recover', 30); break;
      case 'recover': b.vx = 0; b.low = false; b.pose = p2 ? 3 : 0; if (--b.tm <= 0) bxGo(b, 'idle', p2 ? 26 : 36); break;
      default: bxGo(b, 'idle', 30);
    }
  },
  back(b, ctx, cx, cy) { // when it is about to charge, the floor band it will sweep flickers red
    if (b.st !== 'tell') return; if (b.tm % 8 < 5) { ctx.fillStyle = 'rgba(255,70,60,0.16)'; ctx.fillRect(Math.round(b.arenaL - 16 - cx), Math.round(b.floorY - 36 - cy), b.arenaR - b.arenaL + 32, 36); }
  }
};
function bxSkull(b, x, y, vx, vy) {
  return new BHaz({ x: x - 3, y: y - 3, w: 7, h: 7, vx, vy, dmg: b.dmg, bounces: 0,
    tick: h => { h.vy += 0.28; h.x += h.vx; h.y += h.vy; if (h.y + h.h > b.floorY) { h.y = b.floorY - h.h; h.vy *= -0.68; h.bounces++; Audio2.fx('clank', 0.3); if (h.bounces >= 3) { h.dead = true; FX.burst(h.cx, h.cy, '#d8cdb6', 8); } }
      if (h.x < b.arenaL - 16 || h.x + h.w > b.arenaR + 16) h.vx *= -1; },
    paint: (h, ctx, x, y) => { bxPx(ctx, x, y + 1, OUTLINE, 7, 5); bxPx(ctx, x + 1, y, OUTLINE, 5, 7); bxPx(ctx, x + 1, y + 1, '#d8cdb6', 5, 4); bxPx(ctx, x + 2, y + 5, '#a2937c', 3, 1); bxPx(ctx, x + 2, y + 2, OUTLINE); bxPx(ctx, x + 4, y + 2, OUTLINE); } });
}
function bxSnare(b, x) {
  return bxPart(b, { w: 14, h: 6, x: x - 7, y: b.floorY - 6, snare: 1, armT: 30, life: 900,
    tick: q => { if (q.t > q.life) { q.dead = true; return; } if (q.t > q.armT) for (const p of bxLocals()) if (overlap(p, q) && !(p.bxRoot > 0)) { p.bxRoot = 90; p.hurt(Math.max(1, Math.round(b.dmg * 0.5)), q.cx); Audio2.fx('clank'); FX.burst(q.cx, q.cy, '#d8cdb6', 8); q.dead = true; if (!G._bxSnareTold) { G._bxSnareTold = 1; UI.toast('Caught! Mash jump or attack to pull free.'); } break; } },
    hit: q => { q.dead = true; Audio2.fx('break', 0.6); FX.burst(q.cx, q.cy, '#d8cdb6', 8); },
    paint: (q, ctx, x, y) => { const up = Math.min(1, q.t / q.armT), h = Math.round(5 * up); // a jaw of rib bones, half sunk in the dirt
      for (let k = 0; k < 6; k++) { const hh = h - (k % 2); if (hh <= 0) continue; bxPx(ctx, x + 1 + k * 2, y + 6 - hh, OUTLINE, 2, hh); bxPx(ctx, x + 1 + k * 2, y + 6 - hh, '#d8cdb6', 1, hh - 1); }
      bxPx(ctx, x, y + 5, '#625644', 14, 1); } });
}
