// ===== The end of the deep: dungeon bosses count as the mini boss, dungeon 20 opens into the Abyss and the Hunger Below,
//       and armor left lying in a dungeon goes into its owner's bag when the party leaves =====
'use strict';

// ---------- every end-of-dungeon boss is also the mini boss: +1 skill point and the town grows ----------
{ const o = G.onBossDefeated; G.onBossDefeated = function (b) {
  const key = G.room ? 'mb' + G.room.id : null, firstMini = key && !G.save.flags[key];
  const r = o.apply(this, arguments);
  if (firstMini) { try { onMiniBoss(b && b.name ? b.name() : 'The boss'); } catch (e) { } }
  if (G.room && G.room.id === 'd19h') { const df = G.ents.find(e => e.type === 'demonfight'); if (df) { df.done = true; df.spawnExit(); } }
  return r;
}; }

// ---------- dungeon 20: no boss waits in the hall. The floor gives way instead ----------
// what waits at the bottom stays a secret ("???") until you fall into the Abyss, or once you have beaten it
function revealDemon(on) { const D = DUNGEONS[19]; if (!D) return; D.boss = 'demon'; D.bossName = on ? 'The Hunger Below' : '???'; D.bossSub = on ? 'it ate the sun. it is still hungry.' : '? ? ?'; }
revealDemon(false);
{ const o = getRoom; getRoom = function (id) { const r = o.apply(this, arguments); if (id === 'd19b' && r && !r._abyssName) { r._abyssName = 1; r.name = '???'; r.sub = ''; } return r; }; }

const Abyss = {
  dirty: null,
  begin(bf) {
    const quick = !!G.save.flags.abyssSeen; bf.ab = { st: quick ? 'spill' : 'talk', t: 0, quick, tend: [] };
    Audio2.fx('whisper', 0.8);
    if (!quick) {
      const me = (G.players.find(p => !p.remote) || {}).char, nm = me && me.name ? me.name : 'You';
      UI.talk(nm, ['...?', '? ?? ???', '??????? ?? ???'], () => UI.talk('???', ['? ? ? ? ? ? ?', '?????????????'], () => { bf.ab.st = 'spill'; bf.ab.t = 0; }));
    }
  },
  floorRow(bf) { let y = bf.ty + 1; while (y < G.room.h && !isSolidT(G.room.tiles[y * G.room.w + bf.tx])) y++; return y; },
  step(bf) {
    const a = bf.ab; if (a.st === 'talk') return; a.t++;
    const dur = a.quick ? 80 : 210, fy = this.floorRow(bf);
    if (a.st === 'spill') {
      if (a.t % 2 === 0) a.tend.push({ x: R.range(3 * TS, (G.room.w - 3) * TS), h: 0, max: R.range(18, 70 + a.t * 0.4), w: R.int(2, 4), ph: R.range(0, 60), sp: R.range(0.8, 1.8) });
      for (const t of a.tend) t.h = Math.min(t.max, t.h + t.sp);
      if (a.tend.length > 160) a.tend.splice(0, a.tend.length - 160);
      if (a.t % 10 === 0) shake(1 + Math.floor(a.t / 45));
      if (a.t === 1) Audio2.fx('drone'); if (a.t % 45 === 0) Audio2.fx('heartbeat', 1.1); if (a.t === dur - 50) Audio2.fx('crumble'); if (a.t % 30 === 0) FX.burst(R.range(4 * TS, (G.room.w - 4) * TS), fy * TS, '#1a0c22', 8, { up: true });
      if (a.t >= dur) {
        a.st = 'fall'; a.t = 0; G.save.flags.abyssSeen = 1;
        for (let y = fy; y < G.room.h; y++) for (let x = 3; x < G.room.w - 3; x++) setTile(x, y, T_AIR);
        G.room.lights = []; G.room.tileCanvas = renderRoom(G.room); this.dirty = G.room;
        Audio2.fx('break'); Audio2.fx('boom'); shake(16); G.hurtFlash = 10;
        for (let i = 0; i < 6; i++) FX.burst(R.range(4 * TS, (G.room.w - 4) * TS), fy * TS, '#3a2030', 14, { up: true });
      }
    } else if (a.st === 'fall') {
      if (a.t === 18 && !Net.isGuest) G.go('d19h', 'top');
    }
  },
  draw(bf, ctx, cx, cy) {
    const a = bf.ab; if (!a || a.st === 'talk') return; const fyp = Math.round(this.floorRow(bf) * TS - cy), dur = a.quick ? 80 : 210, frame = G.frame;
    const k = a.st === 'fall' ? 0.8 : Math.min(0.62, a.t / dur * 0.62), pool = a.st === 'fall' ? 30 : Math.min(12, a.t / dur * 12);
    G.lateDraw.push(c2 => { // drawn after the lighting, so the darkness reads against the dark
      c2.fillStyle = 'rgba(4,2,8,' + k.toFixed(3) + ')'; c2.fillRect(0, 0, G.vw, G.vh);
      // a pool of black welling up over the floor
      for (let x = 0; x < G.vw; x += 2) { const h = Math.round(pool + Math.sin((x + cx) / 9 + frame / 14) * 2 + Math.sin((x + cx) / 23 - frame / 21) * 3); c2.fillStyle = '#030106'; c2.fillRect(x, fyp - h, 2, h + 40); c2.fillStyle = '#3a1a52'; c2.fillRect(x, fyp - h, 2, 1); }
      for (const t of a.tend) {
        const x = Math.round(t.x - cx); if (x < -8 || x > G.vw + 8) continue;
        for (let yy = 0; yy < t.h; yy++) { const off = Math.round(Math.sin((yy + frame * 2 + t.ph) / 6) * 2 * (yy / 40)), w = Math.max(1, t.w - Math.floor(yy / 30)), y = fyp - yy;
          c2.fillStyle = '#5a2a80'; c2.fillRect(x + off - 1, y, w + 2, 1); c2.fillStyle = '#05020a'; c2.fillRect(x + off, y, w, 1); }
        const off = Math.round(Math.sin((t.h + frame * 2 + t.ph) / 6) * 2 * (t.h / 40)); c2.fillStyle = t.h >= t.max ? '#ff3a20' : '#b02a40'; c2.fillRect(x + off, fyp - Math.round(t.h) - 1, 2, 2);
      }
      if (a.st === 'spill' && a.t > dur * 0.45) { // red cracks run along the floor before it breaks
        c2.fillStyle = '#ff3a20'; const n = Math.floor((a.t - dur * 0.45) / 6); for (let i = 0; i < n; i++) { const x = Math.round((3 + (i * 7) % (G.room.w - 6)) * TS - cx + Math.sin(i * 3) * 6); c2.fillRect(x, fyp, 6 + (i % 3) * 3, 1); c2.fillRect(x + 2, fyp + 1, 2, 2); }
      }
    });
  }
};
{ const B = ENT.bossfight.prototype, ou = B.update, od = B.draw;
  B.update = function () {
    if (this.dIndex !== 19) return ou.call(this);
    this.t++; if (this.done) return;
    if (!this.started && !Net.isGuest && G.players.some(p => !p.downed && p.x > this.trigger * TS)) { this.started = true; Abyss.begin(this); if (Net.isHost) Net.send({ k: 'abyss' }); }
    if (this.ab) Abyss.step(this);
  };
  B.draw = function (ctx, cx, cy) { if (od) od.call(this, ctx, cx, cy); if (this.dIndex === 19 && this.ab) Abyss.draw(this, ctx, cx, cy); };
}
{ const o = Net.onMsg; Net.onMsg = function (d) {
  if (d && d.k === 'abyss') { if (!this.isHost) { const bf = G.ents.find(e => e.type === 'bossfight' && e.dIndex === 19); if (bf && !bf.started) { bf.started = true; Abyss.begin(bf); } } return; }
  return o.apply(this, arguments);
}; }

// ---------- the Abyss: where the floor of dungeon 20 drops you ----------
{ const o = getRoom; getRoom = function (id) {
  if (id !== 'd19h') return o.apply(this, arguments);
  if (getRoom.abyss) return getRoom.abyss;
  const W = 46, H = 18, fy = H - 3, b = new Builder(W, H);
  b.fill(1, 1, W - 2, fy - 1, T_AIR);
  b.fill(5, fy - 4, 6, 1, T_ONEWAY); b.fill(W - 11, fy - 4, 6, 1, T_ONEWAY); b.fill(Math.floor(W / 2) - 4, fy - 7, 8, 1, T_ONEWAY);
  b.marker('top', Math.floor(W / 2), 1); b.marker('start', Math.floor(W / 2), 1);
  b.ent('demonfight', Math.floor(W / 2), fy - 1, {});
  for (let i = 0; i < 6; i++) b.ent('hellfx', 4 + Math.round(i * (W - 8) / 5), fy - 1, {});
  const r = finishRoom(b, { id: 'd19h', kind: 'boss', style: 'brick', region: 7, dIndex: 19, name: 'The Abyss', sub: 'beneath everything', song: 'final', ambient: 0.55 });
  r.region = 7; r.temp = 'hot'; r.biome = 5; r.hell = true;
  return (getRoom.abyss = r);
}; }
ENT.hellfx = class extends Ent {
  update() { super.update(); if (this.t % 7 === 0) FX.mote(this.x + R.range(-40, 40), this.y + 16, R.chance(0.5) ? '#ff6a2a' : '#ffb040'); }
  draw(ctx, cx, cy) {
    if (G.ents.find(e => e.type === 'hellfx') !== this) return;
    const fy = Math.round(G.room.h * TS - 3 * TS - cy); G.lateDraw.unshift(c2 => { for (let x = 0; x < G.vw; x += 3) { const h = 2 + Math.round(Math.abs(Math.sin((x + cx) / 11 + G.frame / 17)) * 4); c2.fillStyle = 'rgba(255,90,20,0.35)'; c2.fillRect(x, fy - h, 3, h); } }); // the first one draws the red haze for the whole room
    G.lateDraw.unshift(c2 => { const g = c2.createLinearGradient(0, 0, 0, G.vh); g.addColorStop(0, 'rgba(60,0,0,0.10)'); g.addColorStop(1, 'rgba(255,60,10,' + (0.16 + Math.sin(G.frame / 30) * 0.04).toFixed(3) + ')'); c2.fillStyle = g; c2.fillRect(0, 0, G.vw, G.vh); });
  }
  light() { return { r: 70 + Math.sin((G.frame + this.x) / 20) * 6, color: '#ff4a18', a: 0.55 }; }
};
ENT.demonfight = class extends Ent {
  init() { this.started = false; this.done = !!G.save.cleared[19]; if (this.done) this.spawnExit(); }
  spawnExit() { if (G.ents.some(e => e.type === 'lanternway')) return; const e = makeEnt({ type: 'lanternway', x: this.x, y: this.y, final: true, h: 3 }); e.init(); e._inited = true; G.ents.push(e); indexEnts(); }
  update() {
    super.update(); if (this.done || this.started || Net.isGuest) return;
    if (this.t > 80 && G.players.some(p => !p.downed)) { this.started = true; startBoss('demon', 19, this.x + 8, this.y); }
  }
};

// ---------- The Hunger Below: the hardest fight in the game ----------
BOSS_BASE.demon = { hp: 400, w: 60, h: 72, fly: 1 };
{ const o = startBoss; startBoss = function (kind, dIndex, x, y) {
  o.apply(this, arguments);
  if (kind === 'demon' && G.boss) { const b = G.boss; b.dmg = Math.round(b.dmg * 1.15); b.spd *= 1.15; b.stunMax = 22; b.eclipseCd = 0; }
}; }
{ const oh = Boss.prototype.onHit; Boss.prototype.onHit = function (d) {
  const ph = this.phase; oh.call(this, d);
  if (this.kind !== 'demon' || this.dead) return;
  if (ph === 1 && this.phase === 2) this.eclipseCd = 90;
  if (this.phase === 2 && this.hp < this.maxHp * 0.25) { this.phase = 3; this.st = 'rage'; this.tm = 110; Audio2.fx('screech'); Audio2.fx('stinger'); shake(14); G.hurtFlash = 20; UI.toast('The darkness stops holding back.'); }
}; }
BOSS_AI.demon = function (b, P, sp) {
  b.atkBox = null; const topY = b.floorY - b.h - 78, midX = (b.arenaL + b.arenaR) / 2, ph = b.phase, fast = ph >= 3 ? 0.65 : ph === 2 ? 0.82 : 1;
  const next = tm => { b.st = 'idle'; b.tm = Math.max(6, Math.round(tm * fast)); if (ph >= 3 && R.chance(0.45)) b.tm = 6; };
  if (b.eclipseCd > 0) b.eclipseCd--;
  b.pose = Math.floor(b.t / 9) % 4;
  switch (b.st) {
    case 'intro': // it climbs up out of the floor
      if (!b._risen) { b._risen = 1; b.y = b.floorY + 4; } b.vx = 0; b.vy = 0; b.y = approach(b.y, topY, 1.1);
      if (b.t % 5 === 0) FX.burst(b.cx + R.range(-20, 20), b.floorY, '#1a0c22', 5, { up: true }); if (b.t % 20 === 0) shake(3);
      if (--b.tm <= 0) { b.st = 'idle'; b.tm = 50; Audio2.fx('roar'); } break;
    case 'rage': b.vx = 0; b.vy = 0; b.pose = 4; if (b.tm % 16 === 0) FX.ring(b.cx, b.cy, '#ff3a20', 90);
      if (--b.tm <= 0) { for (let i = 0; i < ph; i++) spawnEnemy('shade', midX + (i - (ph - 1) / 2) * 110, b.floorY - 60, b.tier); next(20); } break;
    case 'idle': {
      b.vx = clamp((P.cx + Math.sin(b.t / 70) * 90 - b.cx) * 0.025, -1.8 * sp, 1.8 * sp); b.vy = ((topY + Math.sin(b.t / 40) * 12) - b.y) * 0.06; b.face = sign(P.cx - b.cx) || 1;
      if (--b.tm <= 0) {
        let a;
        if (ph >= 2 && b.eclipseCd <= 0) a = 'eclipse';
        else { const pool = ['hands', 'burst', 'scythe', 'flood', 'stream']; if (ph >= 2) pool.push('rain', 'pillars'); if (ph >= 3) pool.push('hands', 'scythe'); a = b.pick(pool); }
        b.st = a; b.tm = { hands: 70, burst: 70, scythe: 120, flood: 80, stream: 70, rain: 90, pillars: 70, eclipse: 260 }[a];
        if (a === 'scythe') b.side = P.cx < midX ? 1 : -1; // start on the far side from you
        if (a === 'eclipse') { b.eclipseCd = 900; UI.pop('ECLIPSE'); Audio2.fx('stinger'); Audio2.fx('whisper'); }
      } break; }
    case 'hands': b.vx *= 0.9; b.vy *= 0.9; b.pose = 5; // claws burst out of the floor under everyone
      if (b.tm === 66 || (ph >= 2 && b.tm === 40) || (ph >= 3 && b.tm === 16)) { for (const q of G.players) if (!q.downed) G.hazards.push(new Hazard(q.cx - 13, b.floorY - 44, 26, 44, 34, 22, b.dmg, 'thorn')); Audio2.fx('crumble', 0.6); }
      if (--b.tm <= 0) next(40); break;
    case 'burst': b.vx *= 0.9; b.vy *= 0.9;
      if (b.tm % 22 === 0) { const n = 12 + ph * 4; for (let i = 0; i < n; i++) orb(b, b.cx, b.cy, b.t * 0.03 + i / n * Math.PI * 2, 1.8, i % 2 ? '#ff4a18' : '#7a3aa8'); Audio2.fx('shoot'); }
      if (--b.tm <= 0) next(40); break;
    case 'stream': b.vx *= 0.92; b.vy *= 0.92;
      if (b.tm % 5 === 0) orb(b, b.cx, b.cy + 18, Math.atan2(P.cy - b.cy, P.cx - b.cx) + Math.sin(b.t / 5) * 0.22, 3.2, '#ff6a2a');
      if (--b.tm <= 0) next(40); break;
    case 'flood': b.vx *= 0.9; b.vy *= 0.9; // a wave of darkness rolls along the floor: jump it
      if (b.tm === 76) { G.hazards.push(new Hazard(b.arenaL - 16, b.floorY - 22, b.arenaR - b.arenaL + 32, 14, 46, 16, b.dmg, 'sweep')); if (ph > 1) G.hazards.push(new Hazard(b.arenaL - 16, b.floorY - 86, b.arenaR - b.arenaL + 32, 14, 84, 16, b.dmg, 'sweep')); }
      if (--b.tm <= 0) next(30); break;
    case 'rain': if (b.tm % 4 === 0) G.shots.push(new Shot(R.range(b.arenaL, b.arenaR), 2 * TS + 2, 0, 1.3, { owner: null, dmg: b.dmg, color: '#ff6a2a', r: 3, life: 300, kind: 'ember', grav: 0.05 }));
      if (--b.tm <= 0) next(30); break;
    case 'pillars': if (b.tm === 66) for (let i = 0; i < 3 + ph; i++) { const x = R.range(b.arenaL, b.arenaR); G.hazards.push(new Hazard(x - 10, 2 * TS, 20, b.floorY - 2 * TS, 40 + i * 12, 22, b.dmg, 'pillar')); }
      if (--b.tm <= 0) next(30); break;
    case 'scythe': { // glide to one side, wind up, then sweep across with its claws along the floor
      const tx = b.side > 0 ? b.arenaR - b.w - 6 : b.arenaL + 6, ty = b.floorY - b.h - 50;
      if (b.tm > 80) { b.vx = clamp((tx - b.x) * 0.09, -5, 5); b.vy = clamp((ty - b.y) * 0.09, -5, 5); }
      else if (b.tm > 60) { b.vx = 0; b.vy = 0; b.pose = 4; if (b.tm % 6 === 0) b.flash = 2; if (b.tm === 79) Audio2.fx('screech', 0.6); }
      else if (b.tm > 20) { b.pose = 5; b.vy = 0; b.vx = -b.side * 6.5 * sp; b.atkBox = { x: b.x - 6, y: b.floorY - 18, w: b.w + 12, h: 18 };
        const ab = b.atkBox; G.lateDraw.push(c2 => { c2.fillStyle = 'rgba(20,6,30,0.85)'; c2.fillRect(Math.round(ab.x - G.cam.x), Math.round(ab.y - G.cam.y) + 6, ab.w, 12); c2.fillStyle = '#ff4a18'; c2.fillRect(Math.round(ab.x - G.cam.x), Math.round(ab.y - G.cam.y) + 11, ab.w, 1); });
        if (b.tm % 8 === 0) Audio2.fx('swing', 0.5); }
      else { b.vx *= 0.8; b.vy = (topY - b.y) * 0.08; }
      if (--b.tm <= 0) next(30); break; }
    case 'eclipse': { // the super attack: the lights go out, rings of fire with one gap, claws, then the wave
      b.vx = clamp((midX - b.cx) * 0.05, -2, 2); b.vy = (topY - b.y) * 0.06; b.pose = 4;
      const dk = Math.min(0.72, (260 - b.tm) / 40 * 0.72, b.tm / 20 * 0.72); G.lateDraw.push(c2 => { c2.fillStyle = 'rgba(2,0,4,' + Math.max(0, dk).toFixed(3) + ')'; c2.fillRect(0, 0, G.vw, G.vh); });
      if (b.tm === 200 || b.tm === 160 || b.tm === 120 || (ph >= 3 && b.tm === 140)) { const n = 26, gapA = Math.atan2(P.cy - b.cy, P.cx - b.cx) + R.range(-0.4, 0.4); for (let i = 0; i < n; i++) { const ang = i / n * Math.PI * 2; let dd = Math.abs(((ang - gapA) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI); if (dd < 0.42) continue; orb(b, b.cx, b.cy, ang, 1.5, i % 2 ? '#ff4a18' : '#b02a2a'); } Audio2.fx('shoot'); shake(3); }
      if (b.tm === 80) { for (const q of G.players) if (!q.downed) G.hazards.push(new Hazard(q.cx - 13, b.floorY - 44, 26, 44, 30, 22, b.dmg, 'thorn')); Audio2.fx('crumble', 0.7); }
      if (b.tm === 44) G.hazards.push(new Hazard(b.arenaL - 16, b.floorY - 22, b.arenaR - b.arenaL + 32, 14, 40, 16, b.dmg, 'sweep'));
      if (--b.tm <= 0) next(50); break; }
  }
};
BOSS_ART2.demon = ({ rng, E, pose, phase, P2 }) => {
  const g = new PG(100, 104), K = '#060308', B1 = '#100816', B2 = '#1c1026', B3 = '#2c1a3a', B4 = '#40284f', EM = '#ff4418', EM2 = '#ffb040', HN = '#3e302c', HN2 = '#7a6658', HN3 = '#b8a290';
  const bob = [0, 1, 2, 1][pose % 4], cx = 50, raise = pose === 4, slam = pose === 5;
  for (let i = 0; i < 9; i++) { const x0 = cx - 20 + i * 5, sway = Math.round(Math.sin(pose * 1.3 + i * 1.7) * 3), len = 22 + ((i * 7) % 5) * 3; // a tail of smoke instead of legs
    g.line(x0, 70 + bob, x0 + sway + (i - 4), 70 + bob + len, i % 2 ? B1 : B2); g.line(x0 + 1, 70 + bob, x0 + 1 + sway + (i - 4), 68 + bob + len, B1); }
  g.ell(cx, 60 + bob, 21, 17, B2, (x, y, dx, dy) => dy > 0.55 ? B1 : dx < -0.55 ? B3 : (dx < -0.2 && dy < -0.2) ? B4 : B2);
  for (let k = 0; k < 4; k++) { const yy = 53 + k * 4 + bob; g.line(cx - 14 + k, yy, cx - 5, yy + 1, B3); g.line(cx + 5, yy + 1, cx + 14 - k, yy, B3); }
  const crack = [[cx, 48], [cx - 2, 53], [cx + 1, 58], [cx - 1, 63], [cx + 2, 68]];
  for (let i = 0; i < crack.length - 1; i++) { g.line(crack[i][0], crack[i][1] + bob, crack[i + 1][0], crack[i + 1][1] + bob, EM); if (P2) g.line(crack[i][0] + 1, crack[i][1] + bob, crack[i + 1][0] + 1, crack[i + 1][1] + bob, EM2); }
  for (const s of [-1, 1]) g.ell(cx + s * 21, 47 + bob, 9, 7, B3, (x, y, dx, dy) => dy > 0.4 ? B2 : B3);
  for (const s of [-1, 1]) {
    const sx = cx + s * 25, sy = 49 + bob, ex = cx + s * (raise ? 36 : 38), ey = raise ? 30 + bob : 64 + bob, hx = cx + s * (raise ? 32 : slam ? 31 : 35), hy = raise ? 14 + bob : slam ? 96 : 82 + bob;
    for (let w = -1; w <= 1; w++) { g.line(sx + w, sy, ex + w, ey, w ? B2 : B3); g.line(ex + w, ey, hx + w, hy, w ? B1 : B2); }
    for (let f = -1; f <= 1; f++) { const dy = raise ? -1 : 1; g.line(hx + f * 2, hy, hx + f * 3 + s, hy + dy * 7, HN2); g.set(hx + f * 3 + s, hy + dy * 7, HN3); }
  }
  g.ell(cx, 34 + bob, 12, 11, B2, (x, y, dx, dy) => dy > 0.45 ? B1 : dx < -0.45 ? B3 : B2);
  for (const s of [-1, 1]) { const pts = [[cx + s * 8, 27], [cx + s * 14, 21], [cx + s * 17, 14], [cx + s * 15, 8], [cx + s * 11, 5]];
    for (let i = 0; i < pts.length - 1; i++) { const c = i >= 3 ? HN3 : i === 2 ? HN2 : HN; g.line(pts[i][0], pts[i][1] + bob, pts[i + 1][0], pts[i + 1][1] + bob, c); if (i < 2) g.line(pts[i][0] + s, pts[i][1] + bob, pts[i + 1][0] + s, pts[i + 1][1] + bob, c); } }
  g.rect(cx - 7, 31 + bob, 4, 3, K); g.rect(cx + 4, 31 + bob, 4, 3, K);
  g.rect(cx - 6, 39 + bob, 13, 4, K); if (P2) g.rect(cx - 5, 40 + bob, 11, 2, EM);
  for (let x = cx - 6; x <= cx + 6; x += 2) { g.set(x, 39 + bob, HN3); g.set(x + 1, 42 + bob, HN3); }
  E(cx - 5, 32 + bob, 2, 'r'); E(cx + 6, 32 + bob, 2, 'r');
  if (P2) E(cx, 27 + bob, 1, 'r');
  if (phase >= 3) { E(cx - 9, 57 + bob, 1, 'r'); E(cx + 10, 60 + bob, 1, 'r'); E(cx - 4, 67 + bob, 1, 'r'); E(cx + 6, 65 + bob, 1, 'r'); for (let i = 0; i < 14; i++) g.set(cx + rng.int(-18, 18), 50 + bob + rng.int(0, 22), rng.chance(0.5) ? EM : EM2); }
  return g;
};

// ---------- leaving a dungeon: armor still lying in it goes into its owner's bag ----------
const dungeonOf = id => { const m = /^d(\d+)[fbh]/.exec(id || ''); return m ? +m[1] : null; };
function collectLeftovers(d) {
  if (Lobby.on || !G.dropsBy) return; const L = G.players.filter(p => !p.remote); if (!L.length) return;
  const got = new Map(); let rr = 0, left = 0;
  for (const rid of Object.keys(G.dropsBy)) {
    if (dungeonOf(rid) !== d) continue; const list = G.dropsBy[rid];
    for (const dr of list.slice()) {
      if (!dr || !dr.g || dr.pending) continue;
      const owned = dr.owner !== null && dr.owner !== undefined; let p = owned ? L.find(q => q.idx === dr.owner) : null;
      if (owned && !p) continue; // someone else's, online
      if (!owned) { if (Net.isGuest) continue; for (let k = 0; k < L.length && !p; k++) { const q = L[(rr + k) % L.length]; ensureGear(q.char); if (bagUsed(q.char) < BAG_SIZE) { p = q; rr = (rr + k + 1) % L.length; } } }
      if (!p) { left++; continue; } ensureGear(p.char); if (bagUsed(p.char) >= BAG_SIZE) { left++; continue; }
      p.char.bag.push(dr.g); list.splice(list.indexOf(dr), 1); got.set(p, (got.get(p) || 0) + 1);
      if (Net.connected) Net.send({ k: 'take', id: dr.id });
    }
  }
  for (const [p, n] of got) UI.toast((L.length > 1 ? p.char.name + ': ' : '') + n + ' armor piece' + (n > 1 ? 's' : '') + ' left in the dungeon went into your bag.');
  if (left) UI.toast(left + ' armor piece' + (left > 1 ? 's' : '') + ' stayed behind: bags are full.');
  if (got.size) Audio2.fx('chest', 0.6);
}
{ const o = loadRoom; loadRoom = function (id, at) {
  revealDemon(id === 'd19h' || !!(G.save && G.save.cleared && G.save.cleared[19]));
  const prev = G.room, pd = dungeonOf(prev && prev.id), r = o.apply(this, arguments);
  if (Abyss.dirty && Abyss.dirty !== G.room) { Abyss.dirty.tileCanvas = null; Abyss.dirty = null; } // the broken floor mends for the next visit
  if (pd !== null && dungeonOf(id) !== pd) { try { collectLeftovers(pd); } catch (e) { } }
  return r;
}; }
// a smouldering aura, so the demon's dark body reads against the dark
{ const od = Boss.prototype.draw; Boss.prototype.draw = function (ctx, cx, cy) {
  if (this.kind === 'demon' && !this.dead) { const x = Math.round(this.cx - cx), y = Math.round(this.cy - cy), r = 58 + Math.sin(this.t / 12) * 4, g = ctx.createRadialGradient(x, y, 6, x, y, r);
    g.addColorStop(0, 'rgba(255,70,20,0.28)'); g.addColorStop(0.55, 'rgba(120,30,90,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  return od.call(this, ctx, cx, cy);
}; }
