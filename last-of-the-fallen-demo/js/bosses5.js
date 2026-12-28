// ===== Boss redesign, part 4: the bosses of Cinder Reach (dungeons 13 to 16) =====
'use strict';

// a boss can sit lower than its body (waist-deep in ice)
{ const o = Boss.prototype.artPos; Boss.prototype.artPos = function (cx, cy, art) { const r = o.apply(this, arguments); if (this.bx && this.bx.artDY) r.y += this.bx.artDY(this); return r; }; }
// a player carried off by a boss hangs beneath it; mashing jump or attack breaks free
{ const o = Player.prototype.update; Player.prototype.update = function () {
  o.apply(this, arguments); const b = this.bxCarry; if (!b) return;
  if (b.dead || G.boss !== b || this.downed) { this.bxCarry = null; return; }
  this.x = b.cx - this.w / 2; this.y = b.y + b.h - 4; this.vx = 0; this.vy = 0;
  if (!this.remote && (this.pressed('jump') || this.pressed('attack'))) { this.bxMash = (this.bxMash || 0) + 1; FX.burst(this.cx, this.cy, '#d8e4f0', 2); if (this.bxMash >= 7) { this.bxCarry = null; this.bxMash = 0; this.inv = Math.max(this.inv, 40); UI.pop('BROKE FREE!'); if (b.bx.onFree) b.bx.onFree(b, this); } }
}; }
function bxHoming(b, x, y, col, life = 240, acc = 0.08) { // a slow shot that follows you
  G.hazards.push(new BHaz({ x: x - 4, y: y - 4, w: 8, h: 8, dmg: b.dmg, life, vx: 0, vy: 0,
    tick: h => { const T = b.tgt(); if (!T || b.dead) { h.dead = true; return; } const a = Math.atan2(T.cy - h.cy, T.cx - h.cx); h.vx = h.vx * 0.95 + Math.cos(a) * acc; h.vy = h.vy * 0.95 + Math.sin(a) * acc; h.x += h.vx; h.y += h.vy; if (h.t % 4 === 0) FX.burst(h.cx, h.cy, col, 1); },
    paint: (h, ctx, x, y) => { bxPx(ctx, x + 1, y, OUTLINE, 6, 8); bxPx(ctx, x, y + 1, OUTLINE, 8, 6); bxPx(ctx, x + 1, y + 1, col, 6, 6); bxPx(ctx, x + 2, y + 2, '#ffffff', 2, 2); } }));
}
const bxSegs = (b, w) => { const out = []; for (let x = b.arenaL; x + w <= b.arenaR + 1; x += w) out.push(x); return out; };

// =====================================================================================================================
// 13. THE FROSTBITTEN CARRION: frozen bodies stand about the hall in blocks of ice. It lands to feed on them and
//     heal. Its blizzard freezes anyone caught in the open, so the same blocks are your cover. Break them to starve
//     it, or keep them to hide behind. In its second phase it snatches a player up and carries them off.
// =====================================================================================================================
BOSS_BASE.carrion = { hp: 180, w: 40, h: 34, fly: 1 };
DUNGEONS[12].boss = 'carrion';
function carrionSheltered(b, p) { return bxParts(b, 'block').some(q => !q.dead && Math.abs(q.cx - p.cx) < 30 && (q.cx - p.cx) * (b.cx - p.cx) > 0 && p.y + p.h > q.y + 4); }
BX[12] = {
  kind: 'carrion', flying: 1, faceArt: 1, hint: 'Hide behind the ice when it beats its wings. Break the ice to stop it feeding.', thud: 'Its frozen feathers turn the blow.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { const L = b.arenaL, Z = b.arenaR;
    for (const x of [L + 54, L + 140, Z - 140, Z - 54]) bxPart(b, { x: x - 10, y: b.floorY - 28, w: 20, h: 28, hp: 4, food: 2, block: 1,
      tick: q => { q.off = b.st === 'intro'; },
      hit: q => { q.hp--; Audio2.fx('crystal', 0.6); FX.burst(q.cx, q.cy, '#d8f0ff', 5); if (q.hp <= 0) { q.dead = true; Audio2.fx('break'); FX.burst(q.cx, q.cy, '#d8f0ff', 18); if (b.meal === q) bxGo(b, 'takeoff', 30); } },
      paint: (q, ctx, x, y) => { const cr = 4 - q.hp; bxPx(ctx, x, y, OUTLINE, 20, 28); bxPx(ctx, x + 1, y + 1, '#9ad0f0', 18, 26); bxPx(ctx, x + 1, y + 1, '#d8f0ff', 18, 2); bxPx(ctx, x + 1, y + 1, '#bfe0ff', 3, 26);
        if (q.food > 0) { bxPx(ctx, x + 8, y + 6, '#3a4a58', 4, 4); bxPx(ctx, x + 7, y + 10, '#3a4a58', 6, 10); bxPx(ctx, x + 6, y + 20, '#3a4a58', 2, 5); bxPx(ctx, x + 11, y + 20, '#3a4a58', 2, 5); if (q.food < 2) bxPx(ctx, x + 7, y + 12, '#8a3a3a', 3, 3); }
        else for (let k = 0; k < 3; k++) bxPx(ctx, x + 5 + k * 4, y + 20 + (k % 2) * 2, '#d8d0c0', 3, 1);
        for (let k = 0; k < cr; k++) { bxPx(ctx, x + 4 + k * 4, y + 4 + k * 5, '#ffffff', 1, 6); bxPx(ctx, x + 5 + k * 4, y + 9 + k * 5, '#ffffff', 3, 1); } } });
  },
  mul(b) { return b.st === 'eat' || b.st === 'ground' ? 1.5 : 1; },
  onHurt(b) { if (b.st === 'eat' && ++b.startle >= 3) { Audio2.fx('screech', 0.5); bxGo(b, 'takeoff', 30); } if (b.st === 'carry' || b.st === 'grabUp') { const p = G.players.find(q => q.bxCarry === b); if (p) { p.bxCarry = null; p.inv = Math.max(p.inv, 40); UI.pop('DROPPED!'); } bxGo(b, 'takeoff', 40); } },
  onFree(b) { bxGo(b, 'takeoff', 40); },
  phase2(b) { UI.toast('Starving now, it will snatch you up. Mash to break free.'); },
  ai(b, P) {
    b.atkBox = null; const p2 = b.phase > 1, skyY = b.floorY - 110, blocks = bxParts(b, 'block').filter(q => !q.dead), food = blocks.filter(q => q.food > 0);
    switch (b.st) {
      case 'idle': case 'soar': b.st = 'soar'; b.pose = (b.t >> 4) % 2 ? 2 : 0; b.flying = true; bxFace(b, P); b.vx = clamp((P.cx + Math.sin(b.t / 50) * 60 - b.cx) * 0.02, -1.6, 1.6); b.vy = (skyY - b.y) * 0.05;
        if (--b.tm <= 0) { if (food.length && b.hp < b.maxHp * 0.85 && R.chance(0.45)) { b.meal = food.reduce((m, q) => Math.abs(q.cx - b.cx) < Math.abs(m.cx - b.cx) ? q : m); bxGo(b, 'toEat', 120); break; }
          const a = b.pick(p2 ? ['dive', 'blizzard', 'grab', 'grab'] : ['dive', 'blizzard', 'dive']); bxGo(b, a + 'Up', a === 'blizzard' ? 70 : 34); if (a === 'blizzard' && !G._carrionTold) { G._carrionTold = 1; UI.toast('Get behind the ice!'); } if (a !== 'blizzard') Audio2.fx('screech', 0.5); } break;
      case 'toEat': { const q = b.meal; if (!q || q.dead) { bxGo(b, 'soar', 40); break; } const tx = q.cx + (b.cx < q.cx ? -24 : 24) - b.w / 2, ty = b.floorY - b.h; b.pose = 3; b.face = sign(q.cx - b.cx) || 1;
        b.vx = clamp((tx - b.x) * 0.08, -3, 3); b.vy = clamp((ty - b.y) * 0.08, -3, 3); if ((Math.abs(tx - b.x) < 3 && Math.abs(ty - b.y) < 3) || --b.tm <= 0) { b.vx = b.vy = 0; b.startle = 0; bxGo(b, 'eat', 150); Audio2.fx('land', 0.5); } break; }
      case 'eat': { const q = b.meal; b.pose = 4; b.vx = b.vy = 0; if (!q || q.dead) { bxGo(b, 'takeoff', 30); break; } b.face = sign(q.cx - b.cx) || 1;
        if (b.tm % 25 === 0) { b.hp = Math.min(b.maxHp, b.hp + Math.round(b.maxHp * 0.012)); FX.burst(q.cx, q.cy, '#8a3a3a', 3); Audio2.fx('crumble', 0.3); FX.text(b.cx, b.y - 4, '+', '#80e080'); }
        if (--b.tm <= 0) { q.food--; bxGo(b, 'takeoff', 30); } break; }
      case 'takeoff': b.pose = 2; b.vx = 0; b.vy = -2.5; b.meal = null; if (--b.tm <= 0 || b.y < skyY) bxGo(b, 'soar', 60); break;
      case 'diveUp': b.pose = 2; b.vx = clamp((P.cx - b.cx) * 0.08, -3, 3); b.vy = (skyY - 10 - b.y) * 0.1; if (--b.tm <= 0) { b.dv = Math.atan2(P.cy - b.cy, P.cx - b.cx); bxGo(b, 'dive', 60); Audio2.fx('dash'); } break;
      case 'dive': b.pose = 3; b.face = Math.cos(b.dv) > 0 ? 1 : -1; b.vx = Math.cos(b.dv) * 5.5; b.vy = Math.max(2, Math.sin(b.dv) * 5.5); b.atkBox = { x: b.x, y: b.y + 10, w: b.w, h: b.h - 10 };
        if (b.y + b.h >= b.floorY - 2 || --b.tm <= 0) { b.vx = b.vy = 0; shake(4); FX.dust(b.cx, b.floorY, 8); bxGo(b, 'ground', 50); } break;
      case 'ground': b.pose = (b.t >> 4) % 2; b.vx = b.vy = 0; if (b.tm === 30 && Math.abs(P.cx - b.cx) < 44) { bxFace(b, P); bxGo(b, 'peck', 18); break; } if (--b.tm <= 0) bxGo(b, 'takeoff', 30); break;
      case 'peck': b.pose = 4; b.atkBox = { x: b.face > 0 ? b.x + b.w - 6 : b.x - 18, y: b.floorY - 22, w: 24, h: 22 }; if (b.tm === 17) Audio2.fx('swing', 0.6); if (--b.tm <= 0) bxGo(b, 'takeoff', 30); break;
      // --- the blizzard: everyone in the open is frozen ---
      case 'blizzardUp': { const mx = (b.arenaL + b.arenaR) / 2; b.pose = 2; b.vx = clamp((mx - b.cx) * 0.06, -2.5, 2.5); b.vy = (b.floorY - 150 - b.y) * 0.06; if (b.t % 3 === 0) FX.burst(b.cx + R.range(-40, 40), b.cy + R.range(-20, 20), '#d8f0ff', 1); if (b.tm % 12 === 0) Audio2.fx('whisper', 0.5); if (--b.tm <= 0) bxGo(b, 'blizzard', 96); break; }
      case 'blizzard': b.pose = (b.t >> 2) % 2 ? 2 : 0; b.vx = b.vy = 0; if (b.t % 2 === 0) for (let k = 0; k < 3; k++) FX.burst(b.cx + R.range(-6, 6) + (R.chance(0.5) ? -1 : 1) * R.range(20, 200), R.range(b.y, b.floorY), '#e8f4ff', 1);
        if (b.tm % 16 === 0) for (const p of bxLocals()) if (!carrionSheltered(b, p)) { p.hurt(Math.max(1, Math.round(b.dmg * 0.6)), b.cx); if (!(p.bxRoot > 0)) p.bxRoot = 40; FX.burst(p.cx, p.cy, '#d8f0ff', 6); }
        if (--b.tm <= 0) bxGo(b, 'soar', 70); break;
      // --- the second phase: it carries you off ---
      case 'grabUp': b.pose = 5; b.vx = clamp((P.cx - b.cx) * 0.06, -2.5, 2.5); b.vy = (skyY - b.y) * 0.08; if (--b.tm <= 0) { b.dv = Math.atan2(P.cy - b.cy, P.cx - b.cx); bxGo(b, 'grab', 60); Audio2.fx('screech', 0.6); } break;
      case 'grab': b.pose = 5; b.vx = Math.cos(b.dv) * 5; b.vy = Math.max(1.5, Math.sin(b.dv) * 5);
        { const p = bxLocals().find(q => !q.remote && overlap(q, { x: b.x + 6, y: b.y + b.h - 6, w: b.w - 12, h: 16 }) && !q.bxCarry); if (p) { p.bxCarry = b; p.bxMash = 0; p.hurt(Math.max(1, Math.round(b.dmg * 0.5)), b.cx); bxGo(b, 'carry', 100); Audio2.fx('screech'); if (!G._carryTold) { G._carryTold = 1; UI.toast('Mash jump or attack to break free!'); } break; } }
        if (b.y + b.h >= b.floorY - 2 || --b.tm <= 0) { b.vx = b.vy = 0; FX.dust(b.cx, b.floorY, 6); bxGo(b, 'ground', 40); } break;
      case 'carry': { b.pose = 5; b.vx = Math.sin(b.t / 20) * 1.2; b.vy = (b.floorY - 170 - b.y) * 0.05; const p = G.players.find(q => q.bxCarry === b);
        if (!p) { bxGo(b, 'soar', 40); break; } if (--b.tm <= 0) { p.bxCarry = null; p.vy = 2; p.hurt(b.dmg, b.cx); UI.pop('DROPPED!'); bxGo(b, 'soar', 60); } break; }
      default: bxGo(b, 'soar', 30);
    }
  },
  back(b, ctx, cx, cy) { if (b.st !== 'blizzardUp' && b.st !== 'blizzard') return; // where the cover is: a pale wedge of shelter behind each block
    for (const q of bxParts(b, 'block')) { if (q.dead) continue; const d = sign(q.cx - b.cx) || 1, x = Math.round((d > 0 ? q.x + q.w : q.x - 26) - cx); ctx.fillStyle = 'rgba(120,180,255,0.12)'; ctx.fillRect(x, Math.round(q.y - cy), 26, q.h); } }
};

// =====================================================================================================================
// 14. THE GLACIER COLOSSUS: the hall's floor is old ice. Its stomps crack the ice around it, and you can break the
//     cracked ice into open water. It is heavy and stubborn: lure it across a hole and it falls through to the waist,
//     stuck, with its head in reach. In its second phase it curls into a boulder and rolls; three walls leave it dizzy.
// =====================================================================================================================
BOSS_BASE.glacier = { hp: 200, w: 40, h: 78, fly: 0 };
DUNGEONS[13].boss = 'glacier';
BX[13] = {
  kind: 'glacier', hint: 'Its stomps crack the ice. Break the cracks open, then stand where it has to cross.', thud: 'Like hitting a glacier.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { b.ice = bxSegs(b, 32).map(x => ({ x, st: 0, t: 0 }));
    for (const s of b.ice) s.part = bxPart(b, { x: s.x + 2, y: b.floorY - 8, w: 28, h: 8, hp: 2, seg: s, icePart: 1,
      tick: q => { q.off = q.seg.st !== 1; },
      hit: q => { if (q.seg.st !== 1) return; if (--q.hp > 0) { Audio2.fx('crystal', 0.5); FX.burst(q.cx, q.y, '#d8f0ff', 4); return; } q.seg.st = 2; q.seg.t = 0; q.hp = 2; Audio2.fx('break'); FX.burst(q.cx, q.y, '#d8f0ff', 14); b.bxUsed = 1; },
      paint: () => {} });
  },
  mul(b) { return b.st === 'dizzy' ? 1.5 : 0.5; },
  hurtbox(b) { if (b.pose === 6) return { x: b.cx - 24, y: b.floorY - 52, w: 48, h: 52 }; if (b.sunk) return { x: b.x, y: b.y + 30, w: b.w, h: 40 }; return { x: b.x + 2, y: b.y, w: b.w - 4, h: b.h }; },
  art(b, art) { return b.sunk ? bxArtMod(art, 'sunk', (g, W, H) => g.clearRect(0, H - 34, W, 34)) : art; },
  artDY: b => (b.sunk ? 34 : 0),
  afterStun(b) { if (b.sunk) { b.sunk = 0; const s = b.ice.find(s => s.st === 2 && Math.abs(s.x + 16 - b.cx) < 24); if (s) s.st = 0; Audio2.fx('crumble'); FX.burst(b.cx, b.floorY, '#d8f0ff', 14); } },
  phase2(b) { UI.toast('It curls into a boulder.'); b.walls = 0; },
  ai(b, P) {
    b.atkBox = null; const p2 = b.phase > 1, d = Math.abs(P.cx - b.cx);
    for (const s of b.ice) if (s.st === 2) { s.t++; if (s.t > 660) { s.st = 0; FX.burst(s.x + 16, b.floorY, '#d8f0ff', 4); } }
    for (const p of bxLocals()) { const s = b.ice.find(s => s.st === 2 && p.cx > s.x && p.cx < s.x + 32); if (s && p.onGround) p.hurt(Math.max(1, Math.round(b.dmg * 0.5)), p.cx); }
    const holeHere = () => b.ice.find(s => s.st === 2 && Math.abs(s.x + 16 - b.cx) < 12);
    switch (b.st) {
      case 'idle': case 'walk': b.st = 'walk'; bxFace(b, P); b.pose = (b.t >> 4) % 2; b.vx = d > 40 ? b.face * 0.55 : 0; if (b.t % 32 === 0 && b.vx) { shake(1); Audio2.fx('step', 0.5); }
        if (holeHere() && !p2) { b.vx = 0; b.sunk = 1; shake(8); Audio2.fx('break'); Audio2.fx('splash'); b.bxUsed = 1; bxStun(b, 240, 'IT FALLS THROUGH THE ICE!'); break; }
        if (--b.tm <= 0) { b.vx = 0; if (p2 && R.chance(0.5)) { bxGo(b, 'curl', 40); break; } const a = b.pick(d < 60 ? ['grab', 'stomp', 'breath'] : ['stomp', 'breath', 'stomp']); bxGo(b, a + 'Up', a === 'stomp' ? 34 : 28); if (a === 'grab') FX.glint(b.cx + b.face * 30, b.y + 30); } break;
      case 'stompUp': b.pose = 2; if (--b.tm <= 0) { b.pose = 3; shake(9); Audio2.fx('boom'); FX.dust(b.cx, b.floorY, 12); bxFloorRing(b, b.cx - 20, -1, '#bfe0ff', 2.4); bxFloorRing(b, b.cx + 20, 1, '#bfe0ff', 2.4);
          for (const s of b.ice) if (s.st === 0 && Math.abs(s.x + 16 - b.cx) < 70 && Math.abs(s.x + 16 - b.cx) > 14) s.st = 1; const near = b.ice.filter(s => s.st === 0 && Math.abs(s.x + 16 - P.cx) < 50); if (near.length) R.pick(near).st = 1; bxGo(b, 'recover', 36); } break;
      case 'grabUp': b.pose = 4; if (--b.tm <= 0) { bxGo(b, 'grab', 14); Audio2.fx('swing'); } break;
      case 'grab': b.pose = 4; b.atkBox = { x: b.face > 0 ? b.x + b.w : b.x - 40, y: b.y + 24, w: 40, h: 24 }; for (const p of bxLocals()) if (overlap(p, b.atkBox)) moveBody(p, b.face * 8, -2); if (--b.tm <= 0) bxGo(b, 'recover', 30); break;
      case 'breathUp': b.pose = 0; if (b.tm % 6 === 0) FX.burst(b.cx + b.face * 6, b.y + 20, '#d8f0ff', 1); if (--b.tm <= 0) { Audio2.fx('whisper'); for (let k = 0; k < 3; k++) { const x = b.cx + b.face * (40 + k * 30); G.hazards.push(new BHaz({ x: x - 13, y: b.floorY - 3, w: 26, h: 3, life: 420, delay: 8 + k * 6, frost: 1, touch: (h, p) => { if (!(p.bxRoot > 0) && p.onGround) { p.bxRoot = 36; p.hurt(Math.max(1, Math.round(b.dmg * 0.4)), h.cx); } }, dmg: 1,
          paint: (h, ctx, x, y) => { if (h.t < h.delay) return; ctx.globalAlpha = Math.max(0, Math.min(1, (h.life - h.t) / 40)); bxPx(ctx, x, y, '#d8f0ff', 26, 1); bxPx(ctx, x + 1, y + 1, '#9ad0f0', 24, 2); for (let i = 2; i < 24; i += 6) bxPx(ctx, x + i, y - 1, '#ffffff'); ctx.globalAlpha = 1; } })); }
          for (let k = 0; k < 16; k++) FX.burst(b.cx + b.face * R.range(20, 110), b.floorY - R.range(2, 20), '#e8f4ff', 1); bxGo(b, 'recover', 30); } break;
      case 'recover': b.pose = 0; b.vx = 0; if (--b.tm <= 0) bxGo(b, 'walk', p2 ? 50 : 80); break;
      // --- the second phase: the boulder ---
      case 'curl': b.pose = b.tm > 20 ? 2 : 6; b.vx = 0; if (--b.tm <= 0) { bxFace(b, P); b.vx = b.face * 4.4; b.walls = 0; bxGo(b, 'roll', 600); Audio2.fx('dash'); } break;
      case 'roll': b.pose = 6; if (b.t % 6 === 0) { FX.dust(b.cx, b.floorY, 2); Audio2.fx('step', 0.4); } b.atkBox = { x: b.cx - 24, y: b.floorY - 50, w: 48, h: 50 };
        if (b.hitX || b.x <= b.arenaL - 15 || b.x + b.w >= b.arenaR + 15) { b.walls++; b.vx = -sign(b.vx || b.hitX) * 4.4; shake(7); Audio2.fx('boom'); for (let k = 0; k < 2; k++) bxFall(b, clamp(P.cx + R.range(-60, 60), b.arenaL + 10, b.arenaR - 10), 30 + k * 12, '#bfe0ff');
          if (b.walls >= 3) { b.vx = 0; bxGo(b, 'dizzy', 160); UI.pop('DIZZY!'); break; } }
        if (--b.tm <= 0) bxGo(b, 'dizzy', 120); break;
      case 'dizzy': b.pose = 6; b.vx = 0; if (b.t % 12 === 0) FX.burst(b.cx + Math.cos(b.t / 8) * 14, b.floorY - 56, '#ffe070', 1); if (--b.tm <= 0) bxGo(b, 'recover', 20); break;
      default: bxGo(b, 'walk', 30);
    }
  },
  back(b, ctx, cx, cy) { // the ice floor: sound, cracked, or broken open
    for (const s of b.ice) { const x = Math.round(s.x - cx), y = Math.round(b.floorY - cy);
      if (s.st === 0) { bxPx(ctx, x, y - 1, 'rgba(216,240,255,0.35)', 32, 1); }
      else if (s.st === 1) { bxPx(ctx, x, y - 1, 'rgba(216,240,255,0.5)', 32, 1); for (let i = 0; i < 6; i++) bxPx(ctx, x + 3 + i * 5, y - 2 - (i % 3), '#ffffff', 2, 1); bxPx(ctx, x + 8, y - 4, '#ffffff', 1, 3); bxPx(ctx, x + 20, y - 5, '#ffffff', 1, 4); }
      else { bxPx(ctx, x, y - 3, '#d8f0ff', 32, 1); bxPx(ctx, x + 1, y - 2, '#1a3048', 30, 2); if ((b.t >> 4) % 2) bxPx(ctx, x + 4 + (b.t >> 3) % 22, y - 2, '#3a6080', 4, 1); } }
    if (b.st === 'grabUp') bxTele(ctx, [b.face > 0 ? b.x + b.w : b.x - 40, b.y + 24, 40, 24], cx, cy, b.tm);
  },
  front(b, ctx, cx, cy) { if (!b.sunk) return; const x = Math.round(b.cx - cx), y = Math.round(b.floorY - cy); for (let i = -24; i < 24; i += 4) bxPx(ctx, x + i, y - 4 - ((i * 7) & 3), '#d8f0ff', 3, 4 + ((i * 7) & 3)); }
};

// =====================================================================================================================
// 15. THE SHIVER MATRIARCH: in the hall she cannot be seen. The rimeglass mirrors on the wall show her, and her
//     feet leave frost on the floor. A hit shows her for a moment. In her second phase she breaks the mirrors and
//     splits into three; only the real one casts a shadow.
// =====================================================================================================================
BOSS_BASE.matriarch = { hp: 170, w: 64, h: 28, fly: 0 };
DUNGEONS[14].boss = 'matriarch';
function matWeb(b, x) { // an ice web on the floor: it holds you until you pull free; hit it to shatter it
  const tx = x, sx = b.cx, sy = b.y;
  return bxPart(b, { w: 22, h: 8, x: sx - 11, y: sy, web: 1, flying: 1, armT: 0, life: 700,
    tick: q => { const u = Math.min(1, q.t / 30); q.x = sx + (tx - sx) * u - 11; q.y = sy + (b.floorY - 8 - sy) * u - Math.sin(u * Math.PI) * 30; q.off = u < 1; if (u < 1) return; if (q.t > q.life) q.dead = true;
      for (const p of bxLocals()) if (overlap(p, q) && !(p.bxRoot > 0)) { p.bxRoot = 70; p.hurt(Math.max(1, Math.round(b.dmg * 0.5)), q.cx); q.dead = true; Audio2.fx('crystal'); FX.burst(q.cx, q.cy, '#d8f0ff', 8); break; } },
    hit: q => { q.dead = true; Audio2.fx('break', 0.5); FX.burst(q.cx, q.cy, '#d8f0ff', 8); },
    paint: (q, ctx, x, y) => { for (let i = 0; i < 22; i += 2) bxPx(ctx, x + i, y + 4 + Math.round(Math.sin(i / 3) * 2), '#d8f0ff'); for (let k = 0; k < 4; k++) bxPx(ctx, x + 3 + k * 5, y + 1, 'rgba(216,240,255,0.6)', 1, 7); } });
}
function matDecoy(b, k) { // a false Matriarch: the same picture, but no shadow; a blow shatters it
  return bxPart(b, { w: 56, h: 26, k, decoy: 1, ox: 0, broke: 0, face: -1,
    tick: q => { if (q.broke > 0) { q.broke--; q.off = true; return; } q.off = b.st === 'phase'; const ang = b.t / 70 + q.k * 2.1; q.x = clamp((b.arenaL + b.arenaR) / 2 + Math.cos(ang) * 120 - 28, b.arenaL, b.arenaR - 56); q.y = b.floorY - 26; q.face = Math.sin(ang) > 0 ? -1 : 1; },
    hit: q => { q.broke = 300; Audio2.fx('break'); FX.burst(q.cx, q.cy, '#d8f0ff', 20); for (let a = 0; a < 6; a++) orb(b, q.cx, q.cy - 6, -Math.PI * (0.1 + a * 0.16), 2.2, '#bfe0ff', { r: 2 }); UI.pop('A REFLECTION!'); },
    paint: (q, ctx) => { if (q.broke > 0 || b.st === 'phase') return; bxDrawArt(ctx, 'matriarch', b, (b.t >> 4) % 2, q.cx, b.floorY, q.face > 0, G.cam.x, G.cam.y); } });
}
BX[14] = {
  kind: 'matriarch', hint: 'Watch the mirrors on the wall, and the frost her feet leave.', thud: 'Glass.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { b.alpha = 0; b.seen = 0; b.prints = []; const L = b.arenaL, Z = b.arenaR, w = 64; b.mirrors = [L + 24, (L + Z) / 2 - w / 2, Z - 24 - w].map(x => ({ x, y: b.floorY - 150, w, h: 40 })); },
  onHurt(b) { if (b.phase < 2) b.seen = 70; },
  phase2(b) { UI.toast('The mirrors shatter. Three of her now. Only one casts a shadow.'); Audio2.fx('break'); for (const m of b.mirrors) FX.burst(m.x + m.w / 2, m.y + m.h / 2, '#d8f0ff', 14); b.broken = 1; b.alpha = 1; b.decoys = [matDecoy(b, 1), matDecoy(b, 2)]; },
  ai(b, P) {
    b.atkBox = null; const p2 = b.phase > 1, d = Math.abs(P.cx - b.cx);
    if (!p2) { if (b.seen > 0) b.seen--; b.alpha = approach(b.alpha, b.seen > 0 || b.st === 'intro' ? 1 : 0, 0.08); }
    if (Math.abs(b.vx) > 0.3 && b.t % 7 === 0) b.prints.push({ x: b.cx + R.range(-22, 22), t: 0 }); for (const f of b.prints) f.t++; b.prints = b.prints.filter(f => f.t < 150);
    switch (b.st) {
      case 'idle': case 'creep': b.st = 'creep'; b.pose = (b.t >> 3) % 2; const tx = P.cx + Math.sin(b.t / 90) * 90; b.vx = clamp((tx - b.cx) * 0.02, -1.4, 1.4); if (Math.abs(b.vx) > 0.2) b.face = sign(b.vx);
        if (--b.tm <= 0) { b.vx = 0; const a = b.pick(d < 70 ? ['stab', 'lunge', 'web'] : ['web', 'stab', 'lunge']); bxGo(b, a + 'Up', a === 'lunge' ? 30 : 34); if (a === 'lunge') Audio2.fx('whisper', 0.6); } break;
      case 'stabUp': b.pose = 2; if (b.tm === 30) { for (let k = 0; k < (p2 ? 2 : 3); k++) penSpike(b, clamp(P.cx + (k - 1) * 22, b.arenaL + 8, b.arenaR - 8), 34 + k * 4, false); bxTone(1800, 0.2, 0.03, 'triangle', 2400); } if (--b.tm <= 0) bxGo(b, 'creep', 70); break;
      case 'webUp': b.pose = 2; if (--b.tm <= 0) { matWeb(b, clamp(P.cx + R.range(-20, 20), b.arenaL + 12, b.arenaR - 12)); if (p2) matWeb(b, clamp(P.cx + R.pick([-50, 50]), b.arenaL + 12, b.arenaR - 12)); Audio2.fx('shoot', 0.5); bxGo(b, 'creep', 70); } break;
      case 'lungeUp': b.pose = 2; bxFace(b, P); b.vx = 0; if (--b.tm <= 0) { b.vx = b.face * 4.2; bxGo(b, 'lunge', 34); Audio2.fx('dash'); } break;
      case 'lunge': b.pose = (b.t >> 2) % 2; b.vx *= 0.98; if (b.hitX || --b.tm <= 0) { b.vx = 0; bxGo(b, 'creep', 60); } break;
      default: bxGo(b, 'creep', 40);
    }
    if (p2 && b.st === 'creep' && b.t % 420 === 0) { Audio2.fx('whisper'); const ds = b.decoys.filter(q => !q.broke); if (ds.length) { const q = R.pick(ds), ox = b.x; b.x = clamp(q.x + q.w / 2 - b.w / 2, b.arenaL, b.arenaR - b.w); q.x = ox; FX.burst(b.cx, b.cy, '#d8f0ff', 10); } }
  },
  back(b, ctx, cx, cy) {
    for (const f of b.prints) { const a = 1 - f.t / 150; bxPx(ctx, Math.round(f.x - cx), Math.round(b.floorY - 1 - cy), rgba('#e8f4ff', 0.7 * a), 3, 1); }
    if (b.broken) { for (const m of b.mirrors) { const x = Math.round(m.x - cx), y = Math.round(m.y - cy); bxPx(ctx, x - 2, y - 2, '#5a5048', m.w + 4, m.h + 4); bxPx(ctx, x, y, '#1a2028', m.w, m.h); for (let k = 0; k < 5; k++) bxPx(ctx, x + 4 + k * 12, y + m.h - 6 - (k % 2) * 3, '#8aa8c0', 5, 2); } return; }
    for (const m of b.mirrors) { const x = Math.round(m.x - cx), y = Math.round(m.y - cy), W = b.arenaR - b.arenaL, map = px => x + 2 + Math.round((px - b.arenaL) / W * (m.w - 4));
      bxPx(ctx, x - 3, y - 3, OUTLINE, m.w + 6, m.h + 6); bxPx(ctx, x - 2, y - 2, '#8a7a5a', m.w + 4, m.h + 4); bxPx(ctx, x, y, '#2a3a4a', m.w, m.h); bxPx(ctx, x, y, '#3a5068', m.w, 6); bxPx(ctx, x + 3, y + 3, 'rgba(255,255,255,0.25)', 2, m.h - 8);
      bxPx(ctx, x + 1, y + m.h - 6, '#5a7890', m.w - 2, 1); // the floor, in the glass
      for (const p of G.players) if (!p.downed) bxPx(ctx, map(p.cx) - 1, y + m.h - 10, '#ffd070', 2, 4);
      if (b.st !== 'intro') { const sx = map(b.cx), f = (b.t >> 3) % 2, fy = y + m.h - 7; ctx.fillStyle = 'rgba(160,220,255,0.25)'; ctx.fillRect(sx - 10, fy - 8, 20, 9); bxPx(ctx, sx - 6, fy - 5, '#ffffff', 12, 4); bxPx(ctx, sx - 7, fy - 4, '#e8f4ff', 14, 2); for (let k = 0; k < 4; k++) { bxPx(ctx, sx - 9 + k * 2 + ((k + f) % 2), fy - 1, '#e8f4ff', 1, 2); bxPx(ctx, sx + 3 + k * 2 - ((k + f) % 2), fy - 1, '#e8f4ff', 1, 2); } bxPx(ctx, sx - 6, fy - 5, '#40c0ff', 2, 1); } }
  }
};

// =====================================================================================================================
// 16. THE CINDER KING: he never rises from his throne, and the throne shields him. From it he turns parts of the
//     floor to lava, with a glow first, and points his sceptre to loose slow embers. The throne has two heat vents:
//     open both at once and it overheats, throwing him out. Then he stands, with a great sword and a crown of fire.
// =====================================================================================================================
BOSS_BASE.king = { hp: 200, w: 30, h: 58, fly: 0 };
DUNGEONS[15].boss = 'king';
function kingLava(b, P) { const segs = bxSegs(b, 40).filter(x => Math.abs(x + 20 - b.throneX) > 34); const pick = segs.filter(x => P.cx >= x && P.cx < x + 40); const rest = segs.filter(x => !pick.includes(x)).sort(() => R.next() - 0.5);
  for (const x of pick.concat(rest.slice(0, b.phase > 1 ? 2 : 3))) G.hazards.push(new BHaz({ x, y: b.floorY - 5, w: 40, h: 5, dmg: b.dmg, delay: 70, life: 210, lava: 1,
    paint: (h, ctx, x, y) => { if (h.t < h.delay) { if (h.t % 10 < 6) { bxPx(ctx, x, y + 3, 'rgba(255,90,30,' + (0.2 + h.t / h.delay * 0.4).toFixed(2) + ')', 40, 2); } return; }
      const a = Math.max(0, Math.min(1, (h.life - h.t) / 30)); ctx.globalAlpha = a; bxPx(ctx, x, y + 1, '#c04018', 40, 4); for (let i = 0; i < 40; i += 3) bxPx(ctx, x + i, y + ((i * 5 + h.t) >> 3) % 2, (i + (h.t >> 2)) % 4 ? '#ff7a28' : '#ffd070', 3, 2); ctx.globalAlpha = 1; } })); }
BX[15] = {
  kind: 'king', hint: 'Strike both heat vents of the throne while they glow, and it will throw him out.', thud: 'The throne shields its king.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { b.throneX = (b.arenaL + b.arenaR) / 2; b.x = b.throneX - b.w / 2; b.seated = 1;
    b.vents = [-1, 1].map(s => bxPart(b, { x: b.throneX + s * 34 - 7, y: b.floorY - 34, w: 14, h: 16, s, hot: 0, puff: 0, vent: 1,
      tick: q => { q.off = !b.seated || b.st === 'intro'; if (q.hot > 0) q.hot--; if (q.puff > 0) { q.puff--; if (q.puff < 30) for (const p of bxLocals()) if (overlap(p, { x: q.s > 0 ? q.x + q.w : q.x - 54, y: q.y - 4, w: 54, h: 22 })) p.hurt(b.dmg, q.cx); } },
      hit: q => { if (q.hot > 0) return; q.hot = 300; Audio2.fx('clank'); bxTone(200, 0.4, 0.06, 'sawtooth', 120); FX.burst(q.cx, q.cy, '#ff8040', 8);
        if (b.vents.every(v => v.hot > 0)) { b.bxUsed = 1; for (const v of b.vents) v.hot = 0; b.seated = 0; shake(10); Audio2.fx('boom'); b.vx = R.pick([-1, 1]) * 3; b.vy = -5; bxStun(b, 230, 'THE THRONE OVERHEATS!'); } },
      paint: (q, ctx, x, y) => { const g = q.hot > 0 ? (q.hot < 60 && q.hot % 10 < 5 ? '#ff7a28' : '#ffd070') : q.puff > 30 ? (q.puff % 6 < 3 ? '#ffffff' : '#ff7a28') : '#5a1a10';
        bxPx(ctx, x, y, OUTLINE, 14, 16); bxPx(ctx, x + 1, y + 1, '#2e2830', 12, 14); for (let k = 0; k < 4; k++) bxPx(ctx, x + 3, y + 3 + k * 3, g, 8, 2);
        if (q.puff > 0 && q.puff < 30) for (let k = 0; k < 14; k++) bxPx(ctx, (q.s > 0 ? x + 14 : x - 54) + R.int(0, 52), y + R.int(-2, 16), k % 3 ? '#ff7a28' : '#ffd070', 3, 2); } }));
  },
  mul(b) { return b.seated ? 0 : 1; },
  hurtbox(b) { return b.seated ? { x: b.x + 2, y: b.floorY - 56, w: b.w - 4, h: 52 } : { x: b.x + 2, y: b.floorY - 66, w: b.w - 4, h: 66 }; },
  afterStun(b) { if (b.phase < 2) bxGo(b, 'return', 160); },
  phase2(b) { UI.toast('The king stands.'); b.seated = 0; },
  ai(b, P) {
    b.atkBox = null; const p2 = b.phase > 1, d = Math.abs(P.cx - b.cx);
    switch (b.st) {
      case 'idle': case 'throne': if (p2) { bxGo(b, 'march', 60); break; } if (!b.seated) { bxGo(b, 'return', 160); break; }
        b.st = 'throne'; b.pose = (b.t >> 5) % 2; b.vx = 0; b.x = b.throneX - b.w / 2; bxFace(b, P);
        if (--b.tm <= 0) { const a = b.pick(['lava', 'ember', 'vents', 'lava', 'ember']); if (a === 'vents') { for (const v of b.vents) v.puff = 70; Audio2.fx('whisper'); bxGo(b, 'throne', 90); } else bxGo(b, a + 'Up', 30); } break;
      case 'lavaUp': b.pose = 3; if (b.tm === 28) { kingLava(b, P); Audio2.fx('roar', 0.4); } if (--b.tm <= 0) bxGo(b, p2 ? 'march' : 'throne', p2 ? 60 : 120); break;
      case 'emberUp': b.pose = 2; if (b.tm === 10) { bxHoming(b, b.cx + b.face * 32, b.y + 22, '#ff8a40', 260, 0.07); if (p2) bxHoming(b, b.cx - b.face * 20, b.y + 10, '#ff8a40', 260, 0.06); Audio2.fx('shoot'); } if (--b.tm <= 0) bxGo(b, p2 ? 'march' : 'throne', 90); break;
      case 'return': { if (p2) { bxGo(b, 'march', 40); break; } b.pose = 4 + ((b.t >> 3) % 2 ? 0 : 0); const tx = b.throneX - b.w / 2; b.face = sign(tx - b.x) || b.face; b.vx = clamp((tx - b.x) * 0.1, -1.8, 1.8);
        if (Math.abs(tx - b.x) < 2 || --b.tm <= 0) { b.x = tx; b.vx = 0; b.seated = 1; Audio2.fx('land'); bxGo(b, 'throne', 60); } break; }
      // --- the second phase: he stands and fights ---
      case 'march': b.pose = 4 + ((b.t >> 4) % 2 ? 0 : 0); bxFace(b, P); b.vx = d > 50 ? b.face * 1.0 : 0; if (b.t % 12 === 0 && b.vx) bxFire(b, b.cx - b.face * 10, 220, 10);
        if (--b.tm <= 0) { b.vx = 0; const a = b.pick(d < 70 ? ['cleave', 'crown', 'cleave'] : ['lava', 'ember', 'crown', 'cleave']); bxGo(b, a === 'cleave' ? 'cleaveUp' : a === 'crown' ? 'crownUp' : a + 'Up', a === 'cleave' ? 30 : 34); if (a === 'cleave') FX.glint(b.cx, b.y - 4); } break;
      case 'cleaveUp': b.pose = 5; b.vx = 0; if (--b.tm <= 0) { bxGo(b, 'cleave', 14); b.vx = b.face * 3; Audio2.fx('swing'); } break;
      case 'cleave': b.pose = 6; b.vx *= 0.85; b.atkBox = { x: b.face > 0 ? b.x + b.w - 4 : b.x - 62, y: b.floorY - 60, w: 66, h: 60 }; if (b.tm === 12) { shake(5); FX.dust(b.cx + b.face * 40, b.floorY, 8); bxFire(b, b.cx + b.face * 46, 200, 16); } if (--b.tm <= 0) bxGo(b, 'march', 60); break;
      case 'crownUp': b.pose = 5; b.vx = 0; if (b.t % 3 === 0) FX.burst(b.cx, b.y - 6, '#ffd070', 1, { up: true }); if (--b.tm <= 0) { shake(5); Audio2.fx('boom', 0.5); bxFloorRing(b, b.cx - 12, -1, '#ff9a50', 2.6); bxFloorRing(b, b.cx + 12, 1, '#ff9a50', 2.6); bxGo(b, 'crown2', 26); } break;
      case 'crown2': b.pose = 4; if (--b.tm <= 0) { bxFloorRing(b, b.cx - 12, -1, '#ff9a50', 2.6, true); bxFloorRing(b, b.cx + 12, 1, '#ff9a50', 2.6, true); bxGo(b, 'march', 70); } break;
      default: bxGo(b, p2 ? 'march' : 'throne', 30);
    }
  },
  back(b, ctx, cx, cy) { // the throne: black stone, with its two vents; it stays in the hall when he stands
    const x = Math.round(b.throneX - cx), y = Math.round(b.floorY - cy);
    bxPx(ctx, x - 28, y - 90, OUTLINE, 56, 90); bxPx(ctx, x - 27, y - 89, '#2e2830', 54, 89); bxPx(ctx, x - 27, y - 89, '#4a4250', 3, 89); bxPx(ctx, x + 22, y - 89, '#1e1a20', 5, 89);
    for (let k = 0; k < 5; k++) bxPx(ctx, x - 26 + k * 12, y - 98 + (k % 2) * 3, '#2e2830', 6, 10); for (let k = 0; k < 5; k++) bxPx(ctx, x - 25 + k * 12, y - 97 + (k % 2) * 3, '#c04018', 2, 2);
    bxPx(ctx, x - 20, y - 30, '#1e1a20', 40, 4); bxPx(ctx, x - 30, y - 40, '#2e2830', 8, 40); bxPx(ctx, x + 22, y - 40, '#2e2830', 8, 40);
    for (let i = 0; i < 6; i++) bxPx(ctx, x - 14 + i * 5, y - 80 + ((i * 7) % 11), '#ff5a20', 1, 6 + (i % 3) * 3);
    if (b.st === 'cleaveUp') bxTele(ctx, [b.face > 0 ? b.x + b.w - 4 : b.x - 62, b.floorY - 60, 66, 60], cx, cy, b.tm);
  }
};
