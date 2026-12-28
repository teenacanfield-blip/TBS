// ===== Boss redesign, part 3: the bosses of Amberwood (dungeons 9 to 12) =====
'use strict';

// ---------- a flying boss whose picture still turns to face you and stands on its feet (Ashwing on her perches) ----------
{ const o = Boss.prototype.artPos; Boss.prototype.artPos = function (cx, cy, art) { const r = o.apply(this, arguments); if (this.bx && this.bx.faceArt) { r.flipped = this.face > 0; r.y = Math.round(this.y + this.h - art.h - cy); } return r; }; }
// a parry (from the Parry talent) can stagger a boss that allows it
{ const o = stunE; stunE = function (e, t) { if (e && e.isBoss && e.bx && e.bx.onParry && !e.dead) return e.bx.onParry(e); if (e && e.isPart) return; return o.apply(this, arguments); }; }
function bxFire(b, x, life = 150, w = 12) { // a patch of fire left on the floor
  G.hazards.push(new BHaz({ x: x - w / 2, y: b.floorY - 8, w, h: 8, dmg: Math.max(1, Math.round(b.dmg * 0.6)), life, delay: 10,
    paint: (h, ctx, x, y) => { const k = Math.max(0, Math.min(1, h.t / 10, (h.life - h.t) / 20)); ctx.globalAlpha = k; for (let i = 0; i < w; i += 2) { const hh = 3 + ((i * 5 + h.t) >> 2) % 5; bxPx(ctx, x + i, y + 8 - hh, (i + (h.t >> 2)) % 3 ? '#ff7a28' : '#ffd070', 2, hh); } ctx.globalAlpha = 1; } }));
}
function bxDrawArt(ctx, kind, b, pose, x, bottom, flip, cx, cy) { // draw a boss picture somewhere else (the false scarecrows)
  const art = bossPose(kind, b.region, pose, 1), X = Math.round(x - art.w / 2 - cx), Y = Math.round(bottom - art.h - cy);
  if (flip) { ctx.save(); ctx.translate(X + art.w, Y); ctx.scale(-1, 1); ctx.drawImage(art.c, 0, 0); ctx.restore(); } else ctx.drawImage(art.c, X, Y); return { art, X, Y };
}
const bxTele = (ctx, r, cx, cy, t) => { if (t % 6 < 4) { ctx.fillStyle = 'rgba(255,90,80,0.17)'; ctx.fillRect(Math.round(r[0] - cx), Math.round(r[1] - cy), r[2], r[3]); } };

// =====================================================================================================================
// 9. ASHWING, THE BURNT BRIDE: she keeps to three tall braziers. From a perch she beats her wings and the wind drives
//    you towards the burning ends of the hall; she throws feather knives that later flare up. Hit a brazier's base to
//    topple it: if she is on it she comes down with it. With every perch gone she walks, trailing fire.
// =====================================================================================================================
BOSS_BASE.bride = { hp: 175, w: 28, h: 62, fly: 1 };
DUNGEONS[8].boss = 'bride';
function brideKnife(b, tx, k) { // a feather knife: it flies, sticks in the floor, glows hotter, then flares up into a pillar of fire
  const sx = b.cx, sy = b.y + 20, T = 26 + k * 4;
  G.hazards.push(new BHaz({ x: sx, y: sy, w: 4, h: 8, dmg: b.dmg, stuck: 0, tick: h => {
      if (!h.stuck) { const u = Math.min(1, h.t / T); h.x = sx + (tx - sx) * u - 2; h.y = sy + (b.floorY - 8 - sy) * u; if (u >= 1) { h.stuck = h.t; Audio2.fx('clank', 0.3); h.dmg = 0; } return; }
      const age = h.t - h.stuck; if (age === 140) { Audio2.fx('boom', 0.4); G.hazards.push(new BHaz({ x: h.x - 6, y: b.floorY - 64, w: 16, h: 64, dmg: b.dmg, life: 36,
          paint: (q, ctx, x, y) => { for (let i = 0; i < 16; i += 2) { const hh = 64 - ((i * 13 + q.t * 3) % 18); bxPx(ctx, x + i, y + 64 - hh, i % 4 ? '#ff7a28' : '#ffd070', 2, hh); } } })); h.dead = true; } },
    paint: (h, ctx, x, y) => { const age = h.stuck ? h.t - h.stuck : 0, hot = age > 90 && (age >> 2) % 2; bxPx(ctx, x, y, OUTLINE, 4, 8); bxPx(ctx, x + 1, y + 1, hot ? '#ffd070' : '#3a2e30', 2, 5); bxPx(ctx, x + 1, y + 6, hot ? '#ffffff' : '#ff7a28', 2, 1);
      if (age > 60) { ctx.fillStyle = rgba('#ff7a28', 0.25 + 0.2 * Math.sin(h.t / 3)); ctx.fillRect(x - 5, y + 7, 14, 1); } } }));
}
BX[8] = {
  kind: 'bride', flying: 1, faceArt: 1, phaseAt: 0.3, hint: 'Hit the base of the brazier she stands on.', thud: 'Her slag wings turn the blow. Bring her down first.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) {
    const L = b.arenaL, Z = b.arenaR; b.perch = null;
    b.braz = [L + 70, (L + Z) / 2, Z - 70].map((x, i) => bxPart(b, { x: x - 8, y: b.floorY - 20, w: 16, h: 20, top: b.floorY - 64, hp: 3, fallT: 0, shake: 0, i, brazier: 1,
      tick: q => { q.off = q.down || b.st === 'intro'; if (q.fallT > 0) q.fallT++; },
      hit: q => { if (q.down) return; q.hp--; q.shake = 10; Audio2.fx('clank'); FX.burst(q.cx, q.y + 8, '#a89888', 5); if (q.hp > 0) return;
        q.down = true; q.fallT = 1; shake(6); Audio2.fx('crumble'); Audio2.fx('boom', 0.6); FX.burst(q.cx, q.top, '#ff8040', 18); b.bxUsed = 1;
        for (let k = -1; k <= 1; k++) bxFire(b, q.cx + k * 14, 200);
        if (b.perch === q) { b.perch = null; bxStun(b, 230, 'SHE FALLS!'); }
        if (b.braz.every(z => z.down) && b.phase < 2) b.wantPhase = 1; },
      paint: (q, ctx, x, y) => { const ox = q.shake > 0 ? (q.shake-- % 2 ? 1 : -1) : 0, top = Math.round(q.top - G.cam.y), cxp = x + 8 + ox;
        if (q.down) { const k = Math.min(1, q.fallT / 20); for (let i = 0; i < 5; i++) { bxPx(ctx, x - 10 + i * 8, y + 15 - (i % 2) * 2, OUTLINE, 9, 5); bxPx(ctx, x - 9 + i * 8, y + 16 - (i % 2) * 2, '#6a5a50', 7, 3); } if (k < 1) bxPx(ctx, cxp - 2, Math.round(top + (y - top) * k), '#ffb040', 4, 4); return; }
        bxPx(ctx, cxp - 5, top + 6, OUTLINE, 10, y + 20 - top - 6); bxPx(ctx, cxp - 4, top + 7, '#6a5a50', 8, y + 18 - top - 6); bxPx(ctx, cxp - 4, top + 7, '#8a7a6a', 2, y + 18 - top - 6);
        for (let yy = top + 12; yy < y + 12; yy += 9) bxPx(ctx, cxp - 4, yy, '#4a3e38', 8, 1);
        bxPx(ctx, cxp - 8, y + 12, OUTLINE, 16, 8); bxPx(ctx, cxp - 7, y + 13, q.hp < 3 ? '#5a4a40' : '#7a6a5a', 14, 6); if (q.hp < 3) bxPx(ctx, cxp - 3, y + 14, '#2a2220', 1, 5); if (q.hp < 2) bxPx(ctx, cxp + 3, y + 13, '#2a2220', 1, 6);
        bxPx(ctx, cxp - 9, top, OUTLINE, 18, 7); bxPx(ctx, cxp - 8, top + 1, '#5e565a', 16, 5); bxPx(ctx, cxp - 8, top + 1, '#8a8288', 16, 1);
        for (let i = 0; i < 7; i++) { const hh = 3 + ((i * 7 + (q.t >> 2)) % 5); bxPx(ctx, cxp - 7 + i * 2, top - hh, i % 3 ? '#ff7a28' : '#ffd070', 2, hh); } } }));
  },
  light: b => ({ r: 46, color: '#ff8a40', a: 0.4 }),
  mul(b) { return b.phase > 1 ? 1 : b.perch ? 0.35 : 0.8; },
  afterStun(b) { if (b.wantPhase) { b.wantPhase = 0; bxPhase(b); } },
  phase2(b) { UI.toast('Her perches are gone. The bride walks.'); for (const q of b.braz) q.down = true; b.perch = null; b.flying = false; },
  ai(b, P) {
    b.atkBox = null; const p2 = b.phase > 1, up = b.braz.filter(q => !q.down);
    for (const p of bxLocals()) if (p.x < b.arenaL + 10 || p.x + p.w > b.arenaR - 10) p.hurt(b.dmg, p.cx < b.cx ? p.cx - 20 : p.cx + 20); // the two ends of the hall burn
    if (!p2 && b.wantPhase && b.st !== 'phase') { b.wantPhase = 0; bxPhase(b); return; }
    if (b.perch && b.perch.down) b.perch = null;
    switch (b.st) {
      case 'idle': if (p2) { bxGo(b, 'stalk', 80); break; }
        if (!b.perch) { const q = up.length ? up.reduce((m, z) => Math.abs(z.cx - P.cx) > Math.abs(m.cx - P.cx) ? z : m) : null; if (q) { b.goal = q; bxGo(b, 'fly', 120); } else bxGo(b, 'hover', 60); break; }
        bxGo(b, 'perch', 50); break;
      case 'fly': { const q = b.goal; if (!q || q.down) { bxGo(b, 'idle', 1); break; } const tx = q.cx - b.w / 2, ty = q.top - b.h; b.pose = (b.t >> 3) % 2 ? 2 : 3; b.face = sign(tx - b.x) || b.face;
        b.vx = clamp((tx - b.x) * 0.06, -3, 3); b.vy = clamp((ty - b.y) * 0.06 + Math.sin(b.t / 6) * 0.4, -3, 3); if ((Math.abs(tx - b.x) < 3 && Math.abs(ty - b.y) < 3) || --b.tm <= 0) { b.x = tx; b.y = ty; b.vx = b.vy = 0; b.perch = q; bxGo(b, 'perch', 50); Audio2.fx('land', 0.5); } break; }
      case 'hover': b.pose = 2; b.vx = 0; b.vy = ((b.floorY - 120) - b.y) * 0.05; if (--b.tm <= 0) bxGo(b, 'idle', 1); break;
      case 'perch': { b.pose = (b.t >> 5) % 2; b.vx = b.vy = 0; const q = b.perch; if (!q) { bxGo(b, 'idle', 1); break; } b.x = q.cx - b.w / 2; b.y = q.top - b.h; bxFace(b, P);
        if (--b.tm <= 0) { const a = b.pick(up.length > 1 ? ['gust', 'knives', 'move', 'knives'] : ['gust', 'knives']); if (a === 'move') { b.perch = null; b.goal = R.pick(up.filter(z => z !== q)); bxGo(b, 'fly', 120); Audio2.fx('dash', 0.5); } else bxGo(b, a === 'gust' ? 'gustUp' : 'throwUp', a === 'gust' ? 40 : 30); } break; }
      case 'gustUp': b.pose = 2; if (b.tm % 10 === 0) Audio2.fx('whisper', 0.4); if (--b.tm <= 0) bxGo(b, 'gust', 130); break;
      case 'gust': b.pose = (b.t >> 2) % 2 ? 2 : 0; if (b.t % 12 === 0) Audio2.fx('dash', 0.25);
        for (const p of bxLocals()) { const d = sign(p.cx - b.cx) || 1; moveBody(p, d * (p.onGround ? 1.05 : 1.4), 0); }
        if (b.t % 2 === 0) FX.burst(R.range(b.arenaL, b.arenaR), b.floorY - R.range(4, 70), '#a89888', 1); if (--b.tm <= 0) bxGo(b, b.perch ? 'perch' : 'idle', 70); break;
      case 'throwUp': b.pose = p2 ? 4 : 2; b.vx = 0; if (--b.tm <= 0) { for (let k = 0; k < 3; k++) brideKnife(b, clamp(P.cx + (k - 1) * 40 + R.range(-8, 8), b.arenaL + 20, b.arenaR - 20), k); Audio2.fx('shoot'); bxGo(b, p2 ? 'recover' : b.perch ? 'perch' : 'idle', 70); } break;
      // --- the second phase: she walks, dragging a train of fire ---
      case 'stalk': b.pose = 4; bxFace(b, P); b.vx = b.face * 0.9; if (b.t % 9 === 0) bxFire(b, b.cx - b.face * 18, 200, 10);
        if (--b.tm <= 0 || Math.abs(P.cx - b.cx) < 50) { b.vx = 0; const a = b.pick(['veil', 'flare', 'veil', 'knives']); bxGo(b, a === 'veil' ? 'veilUp' : a === 'flare' ? 'flareUp' : 'throwUp', a === 'veil' ? 26 : 34); if (a === 'veil') FX.glint(b.cx + b.face * 20, b.y + 14); } break;
      case 'veilUp': b.pose = 0; b.vx = 0; if (--b.tm <= 0) { bxGo(b, 'veil', 14); Audio2.fx('swing'); } break;
      case 'veil': b.pose = 3; b.atkBox = { x: b.face > 0 ? b.x + b.w : b.x - 84, y: b.floorY - 44, w: 84, h: 24 }; if (--b.tm <= 0) bxGo(b, 'recover', 30); break;
      case 'flareUp': b.pose = 2; b.vx = 0; if (--b.tm <= 0) { shake(5); Audio2.fx('boom', 0.5); bxFloorRing(b, b.cx - 14, -1, '#ff9a50', 2.4); bxFloorRing(b, b.cx + 14, 1, '#ff9a50', 2.4); bxGo(b, 'recover', 40); } break;
      case 'recover': b.pose = p2 ? 4 : 0; b.vx = 0; if (!p2) b.vy = 0; if (--b.tm <= 0) bxGo(b, p2 ? 'stalk' : 'idle', p2 ? 90 : 20); break;
      default: bxGo(b, 'idle', 20);
    }
  },
  back(b, ctx, cx, cy) {
    for (const ex of [b.arenaL - 16, b.arenaR - 12]) for (let x = ex; x < ex + 28; x += 3) { const hh = 4 + ((x * 7 + b.t) >> 2) % 7; bxPx(ctx, Math.round(x - cx), Math.round(b.floorY - hh - cy), (x + (b.t >> 2)) % 3 ? '#ff7a28' : '#ffd070', 3, hh); }
    if (b.st === 'veilUp') bxTele(ctx, [b.face > 0 ? b.x + b.w : b.x - 84, b.floorY - 44, 84, 24], cx, cy, b.tm);
    if (b.st === 'gustUp' && b.tm % 8 < 5) for (const ex of [b.arenaL + 2, b.arenaR - 14]) { ctx.fillStyle = 'rgba(255,110,40,0.25)'; ctx.fillRect(Math.round(ex - cx), Math.round(b.floorY - 40 - cy), 12, 40); }
  }
};

// =====================================================================================================================
// 10. THE HOLLOW HARVEST: four scarecrows stand in the field. Three are straw, and burst into crows when struck. The
//     fourth turns its head to follow you, and the light in its face flickers. In its second phase it pulls itself up
//     by the roots; they come up out of the ground wherever you stood a moment ago.
// =====================================================================================================================
BOSS_BASE.harvest = { hp: 175, w: 24, h: 76, fly: 0 };
DUNGEONS[9].boss = 'harvest';
function harvestCrows(b, x, y, n) { for (let k = 0; k < n; k++) G.hazards.push(new BHaz({ x: x + R.range(-6, 6), y: y + R.range(-6, 6), w: 6, h: 5, dmg: Math.max(1, Math.round(b.dmg * 0.6)), life: 200, delay: 22 + k * 6, vx: R.range(-2, 2), vy: -2,
  tick: h => { if (h.t < h.delay) { h.x += h.vx * 0.5; h.y += h.vy * 0.5; return; } const T = b.tgt(); if (!T) return; const a = Math.atan2(T.cy - h.cy, T.cx - h.cx); h.vx = h.vx * 0.95 + Math.cos(a) * 0.16; h.vy = h.vy * 0.95 + Math.sin(a) * 0.16; h.x += h.vx; h.y += h.vy; },
  paint: (h, ctx, x, y) => { const f = (h.t >> 2) % 2, d = h.vx < 0; bxPx(ctx, x + 1, y + 2, '#1a1418', 4, 3); bxPx(ctx, d ? x : x + 4, y + 1, '#1a1418', 2, 2); bxPx(ctx, d ? x - 1 : x + 6, y + 2, '#c8a040'); bxPx(ctx, x + (f ? 0 : 1), y + (f ? 0 : 4), '#2e2428', 5, 1); } })); Audio2.fx('screech', 0.35); }
function harvestRoot(b, x, delay) { // a root bursting up: brown, not ice
  return bxPart(b, { w: 12, h: 30, x: x - 6, y: b.floorY - 30, born: 0, delay, root: 1, off: true,
    tick: q => { q.born++; const up = q.born > q.delay; if (up && q.born === q.delay + 1) { Audio2.fx('crumble', 0.5); FX.dust(q.cx, b.floorY, 5); }
      if (up && q.born < q.delay + 24) for (const p of bxLocals()) if (overlap(p, q)) p.hurt(b.dmg, q.cx); if (q.born > q.delay + 40) q.dead = true; },
    paint: (q, ctx, x, y) => { if (q.born <= q.delay) { if (q.born % 6 < 4) for (let k = 0; k < 4; k++) bxPx(ctx, x + k * 3, y + q.h - 2 + (k % 2), '#7a5a3a', 2, 2); return; }
      const k = Math.min(1, (q.born - q.delay) / 5) * Math.min(1, (q.delay + 40 - q.born) / 8), hh = Math.round(q.h * k);
      for (let i = 0; i < hh; i++) { const w = Math.max(1, Math.round(5 * (i / q.h) + 1)), ox = Math.round(Math.sin(i / 5) * 2); bxPx(ctx, x + 6 - w + ox, y + q.h - hh + i, OUTLINE, w * 2, 1); if (w > 1) bxPx(ctx, x + 7 - w + ox, y + q.h - hh + i, i % 4 ? '#5a4a3a' : '#7a6a52', w * 2 - 2, 1); } } });
}
function harvestShuffle(b, first) { // the field rearranges itself: the real one and three false ones, in new places
  for (const f of b.fakes) f.dead = true; b.fakes = []; b.shuffleT = 700;
  const L = b.arenaL + 30, Z = b.arenaR - 30, slots = [0, 1, 2, 3].map(i => L + (Z - L) * (i + 0.5) / 4).sort(() => R.next() - 0.5);
  b.x = slots[0] - b.w / 2; b.face = R.chance(0.5) ? 1 : -1;
  for (let i = 1; i < 4; i++) { const fx = slots[i], face = R.chance(0.5) ? 1 : -1;
    b.fakes.push(bxPart(b, { x: fx - 10, y: b.floorY - 74, w: 20, h: 74, face, alpha: first ? 1 : 0, fake: 1,
      tick: q => { q.off = b.st === 'intro' || b.phase > 1 || q.alpha < 0.8; },
      hit: q => { q.dead = true; b.fakes.splice(b.fakes.indexOf(q), 1); FX.burst(q.cx, q.y + 30, '#d8b860', 14); Audio2.fx('break', 0.5); harvestCrows(b, q.cx, q.y + 20, 3); UI.pop('STRAW!'); },
      paint: (q, ctx) => { if (b.st === 'intro' && b.tm > 60) return; ctx.globalAlpha = q.alpha; const r = bxDrawArt(ctx, 'harvest', b, 0, q.cx, b.floorY, q.face > 0, G.cam.x, G.cam.y); ctx.globalAlpha = 1;
        const { art, X, Y } = r, al = q.alpha; G.lateDraw.push(c2 => drawBossEyes(c2, art, X, Y, q.face > 0, X + art.w / 2 + q.face * 40, Y + 20, 0, 9, al * 0.8)); } })); }
}
BX[9] = {
  kind: 'harvest', hint: 'Only one of them watches you. Look for the head that turns and the light that flickers.', thud: 'Straw and sacking.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { b.trail = []; b.fakes = []; b.alpha = 1; harvestShuffle(b, true); },
  mul(b) { return b.alpha < 0.8 ? 0 : 1; },
  phase2(b) { UI.toast('It tears its roots out of the ground.'); for (const f of b.fakes) { f.dead = true; harvestCrows(b, f.cx, f.y + 20, 2); } b.fakes = []; b.alpha = 1; },
  ai(b, P) {
    b.atkBox = null; const p2 = b.phase > 1, d = Math.abs(P.cx - b.cx);
    if (p2 && b.t % 6 === 0) { b.trail.push([P.cx, P.onGround]); if (b.trail.length > 12) b.trail.shift(); }
    switch (b.st) {
      case 'idle': b.pose = (b.t >> 5) % 2; b.vx = 0; if (p2) { bxGo(b, 'walk', 70); break; }
        if (++b.watchT > 40 || !b.watchT) { b.watchT = 0; bxFace(b, P); } // its head turns to follow you, a little behind
        if (d < 56 && --b.tm <= 0) { bxGo(b, 'reap', 34); FX.glint(b.cx, b.y + 30); break; }
        if (b.tm <= 0) b.tm = 30;
        if (--b.shuffleT <= 0) bxGo(b, 'sink', 40); break;
      case 'reap': b.pose = 2; b.vx = 0; if (--b.tm <= 0) { bxGo(b, 'reapGo', 12); Audio2.fx('swing'); } break;
      case 'reapGo': b.pose = 3; b.atkBox = { x: b.cx - 60, y: b.floorY - 22, w: 120, h: 22 }; if (--b.tm <= 0) bxGo(b, p2 ? 'walk' : 'idle', p2 ? 50 : 60); break;
      case 'sink': b.pose = 0; b.alpha = b.tm / 40; for (const f of b.fakes) f.alpha = b.alpha; if (b.tm % 6 === 0) FX.dust(b.cx, b.floorY, 3); if (--b.tm <= 0) { harvestShuffle(b); b.alpha = 0; bxGo(b, 'rise', 40); } break;
      case 'rise': b.alpha = 1 - b.tm / 40; for (const f of b.fakes) f.alpha = b.alpha; if (--b.tm <= 0) { b.alpha = 1; for (const f of b.fakes) f.alpha = 1; bxGo(b, 'idle', 40); } break;
      // --- uprooted: it walks; roots come up where you were ---
      case 'walk': b.pose = 4; bxFace(b, P); b.vx = b.face * 0.7; if (b.t % 10 === 0) Audio2.fx('step', 0.3);
        if (b.t % 44 === 0 && b.trail.length > 8) harvestRoot(b, b.trail[0][0], 28);
        if (--b.tm <= 0) { b.vx = 0; const a = d < 70 ? 'reap' : b.pick(['roots', 'crows', 'roots']); if (a === 'reap') { bxGo(b, 'reap', 26); FX.glint(b.cx, b.y + 30); } else bxGo(b, a, 50); } break;
      case 'roots': b.pose = 2; b.vx = 0; if (b.tm === 40) { shake(4); Audio2.fx('crumble'); const seen = b.trail.slice(0, 6); for (let k = 0; k < seen.length; k += 2) harvestRoot(b, seen[k][0] + R.range(-6, 6), 30 + k * 5); } if (--b.tm <= 0) bxGo(b, 'walk', 80); break;
      case 'crows': b.pose = 2; b.vx = 0; if (b.tm === 30) harvestCrows(b, b.cx, b.y + 20, 3); if (--b.tm <= 0) bxGo(b, 'walk', 80); break;
      default: bxGo(b, 'idle', 30);
    }
  },
  back(b, ctx, cx, cy) { if (b.st === 'reap') bxTele(ctx, [b.cx - 60, b.floorY - 22, 120, 22], cx, cy, b.tm); }
};

// =====================================================================================================================
// 11. ROTGULLET: a rotten stump that fills the end of the orchard and never moves. Its root creeps out across the
//     floor, and its heart, a glowing pulse, runs out along it and back. Strike a root knot just as the heart passes
//     through it and the stump gasps wide open. It drops rotten fruit that rolls and bursts. Cut the root's tip to
//     drive it back.
// =====================================================================================================================
BOSS_BASE.stump = { hp: 205, w: 84, h: 84, fly: 0 };
DUNGEONS[10].boss = 'stump';
function stumpFruit(b, P, k) { // rotten fruit: it drops from a branch, rolls toward you, then bursts into a poison puddle
  const sx = b.x + [-6, 24, 50][k % 3];
  G.hazards.push(new BHaz({ x: sx, y: b.y - 2, w: 7, h: 7, vx: 0, vy: 0, dmg: b.dmg, rolled: 0, delay: 8 + k * 14, tick: h => { if (h.t < h.delay) return;
      h.vy = Math.min(h.vy + 0.3, 6); h.y += h.vy; if (h.y + h.h >= b.floorY) { h.y = b.floorY - h.h; h.vy = 0; h.vx = approach(h.vx, -(1.6 + k * 0.3), 0.1); h.rolled++; }
      h.x += h.vx; if (h.rolled > 60 + k * 20 || h.x < b.arenaL) { h.dead = true; Audio2.fx('splash', 0.5); FX.burst(h.cx, h.cy, '#7a8a3a', 8);
        G.hazards.push(new BHaz({ x: h.cx - 14, y: b.floorY - 4, w: 28, h: 4, dmg: Math.max(1, Math.round(b.dmg * 0.5)), life: 360, delay: 8,
          paint: (q, ctx, x, y) => { ctx.globalAlpha = Math.max(0, Math.min(1, (q.life - q.t) / 40)); bxPx(ctx, x + 1, y + 1, OUTLINE, 26, 3); bxPx(ctx, x + 2, y + 1, '#4a5a22', 24, 2); if ((q.t >> 3) % 3 === 0) bxPx(ctx, x + 4 + (q.t >> 2) % 18, y - 1, '#a8c040', 2, 2); ctx.globalAlpha = 1; } })); } },
    paint: (h, ctx, x, y) => { if (h.t < h.delay) return; const r = (h.rolled >> 2) % 2; bxPx(ctx, x, y + 1, OUTLINE, 7, 6); bxPx(ctx, x + 1, y, OUTLINE, 5, 7); bxPx(ctx, x + 1, y + 1, '#7a8a3a', 5, 5); bxPx(ctx, x + 1 + r * 2, y + 2, '#4a5a22', 2, 2); bxPx(ctx, x + 3, y - 1, '#3e3226', 1, 2); } }));
}
BX[10] = {
  kind: 'stump', hint: 'Watch the glow run along the root. Strike a knot just as the glow passes through it.', thud: 'Rotten bark, thick as a wall.', phaseT: 120,
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { b.x = b.arenaR - b.w + 10; b.face = -1; b.rootLen = 90; b.pulse = { at: 0, dir: 1, rest: 120 }; b.knots = [];
    b.rootX0 = () => b.x + 14;
    b.tip = bxPart(b, { w: 12, h: 10, tip: 1, cut: 0, tick: q => { q.x = b.rootX0() - b.rootLen - 6; q.y = b.floorY - 10; q.off = b.st === 'intro'; if (q.cut > 0) q.cut--; },
      hit: q => { if (q.cut > 0) return; q.cut = 12; b.rootLen = Math.max(60, b.rootLen - 40); Audio2.fx('break', 0.5); FX.burst(q.cx, q.cy, '#7a6a52', 8); },
      paint: (q, ctx, x, y) => { bxPx(ctx, x + 2, y + 4, OUTLINE, 10, 6); bxPx(ctx, x + 3, y + 5, '#5a4a3a', 8, 4); bxPx(ctx, x, y + 6, OUTLINE, 4, 3); bxPx(ctx, x + 1, y + 7, '#7a6a52', 2, 1); } });
  },
  mul(b) { return b.stunnedT > 0 ? 1.4 : 0.15; },
  phase2(b) { UI.toast('The stump splits open. Its roots go deep.'); shake(10); },
  ai(b, P) {
    b.atkBox = null; b.vx = 0; b.face = -1; const p2 = b.phase > 1, x0 = b.rootX0();
    if (b.st !== 'intro' && b.t % (p2 ? 16 : 22) === 0) b.rootLen = Math.min(b.rootLen + 1, x0 - b.arenaL - 40); // the root creeps on
    const want = Math.floor((b.rootLen - 20) / 48); while (b.knots.length < want) { const i = b.knots.length; b.knots.push(bxPart(b, { w: 12, h: 12, knot: 1, i, lit: false,
      tick: q => { const at = 30 + q.i * 48; q.gone = at > b.rootLen - 8; q.off = q.gone || b.st === 'intro'; q.x = x0 - at - 6; q.y = b.floorY - 12; q.lit = Math.abs(b.pulse.at - at) < 10 && b.pulse.rest <= 0; },
      hit: q => { if (q.lit) { b.bxUsed = 1; Audio2.fx('screech', 0.6); bxStun(b, 220, 'IT GASPS OPEN!'); b.pulse.rest = 200; b.pulse.at = 0; b.pulse.dir = 1; } else { Audio2.fx('clank', 0.4); FX.burst(q.cx, q.cy, '#5a4a3a', 3); } },
      paint: (q, ctx, x, y) => { if (q.gone) return; bxPx(ctx, x + 1, y + 3, OUTLINE, 10, 9); bxPx(ctx, x + 2, y + 4, '#5a4a3a', 8, 7); bxPx(ctx, x + 3, y + 5, q.lit ? '#d8ff70' : '#3e3226', 6, 4); if (q.lit) bxPx(ctx, x + 4, y + 5, '#ffffff', 2, 2); } })); }
    const pu = b.pulse; // the heart runs out along the root and back, then rests inside
    if (b.stunnedT <= 0 && b.st !== 'intro' && b.st !== 'phase') { if (pu.rest > 0) pu.rest--; else { pu.at += pu.dir * (p2 ? 1.9 : 1.25); if (pu.at >= b.rootLen - 6) pu.dir = -1; if (pu.at <= 0) { pu.at = 0; pu.dir = 1; pu.rest = p2 && R.chance(0.4) ? 240 : 110; } } }
    switch (b.st) {
      case 'idle': b.pose = (b.t >> 5) % 2 ? 1 : 0;
        if (--b.tm <= 0) { const near = Math.abs(P.cx - b.x) < 46; const a = near ? 'bite' : b.pick(p2 ? ['fruit', 'spikes', 'bristle', 'fruit'] : ['fruit', 'bristle', 'fruit']); bxGo(b, a + 'Up', a === 'bite' ? 26 : 40); if (a === 'bristle') Audio2.fx('crumble', 0.5); } break;
      case 'biteUp': b.pose = 2; if (--b.tm <= 0) { bxGo(b, 'bite', 12); Audio2.fx('swing'); } break;
      case 'bite': b.pose = 3; b.atkBox = { x: b.x - 30, y: b.floorY - 40, w: 50, h: 36 }; if (b.tm === 10) { shake(4); Audio2.fx('boom', 0.4); } if (--b.tm <= 0) bxGo(b, 'idle', 50); break;
      case 'fruitUp': b.pose = 0; if (b.tm % 8 === 0) FX.burst(b.x + R.range(-10, 50), b.y + 4, '#7a8a3a', 1); if (--b.tm <= 0) { for (let k = 0; k < (p2 ? 3 : 2); k++) stumpFruit(b, P, k); bxGo(b, 'idle', p2 ? 70 : 90); } break;
      case 'bristleUp': b.pose = 1; if (--b.tm <= 0) { bxGo(b, 'bristle', 34); Audio2.fx('break', 0.6); } break;
      case 'bristle': b.pose = 1; for (const p of bxLocals()) if (p.onGround && p.cx < x0 && p.cx > x0 - b.rootLen && p.y + p.h >= b.floorY - 2) p.hurt(b.dmg, p.cx + 10); if (--b.tm <= 0) bxGo(b, 'idle', 70); break;
      case 'spikesUp': b.pose = 1; if (b.tm === 30) { for (let k = 0; k < 3; k++) harvestRoot(b, clamp(P.cx + (k - 1) * 34, b.arenaL + 10, x0 - 20), 26 + k * 8); Audio2.fx('crumble'); } if (--b.tm <= 0) bxGo(b, 'idle', 70); break;
      default: bxGo(b, 'idle', 40);
    }
  },
  back(b, ctx, cx, cy) { // the root along the floor, with the heart running through it
    const x0 = Math.round(b.rootX0() - cx), y = Math.round(b.floorY - cy), L = Math.round(b.rootLen), br = b.st === 'bristleUp' || b.st === 'bristle';
    for (let i = 0; i < L; i++) { const x = x0 - i, th = 5 - Math.floor(i / L * 3), wob = Math.round(Math.sin(i / 9)); bxPx(ctx, x, y - th - 1 + wob, OUTLINE, 1, th + 1); bxPx(ctx, x, y - th + wob, i % 5 ? '#5a4a3a' : '#3e3226', 1, th - 1);
      if (br && i % 6 === 0) { const hh = b.st === 'bristle' ? 7 : (b.t % 6 < 3 ? 2 : 0); if (hh) bxPx(ctx, x, y - th - hh + wob, '#c8b898', 1, hh); } }
    if (b.pulse.rest <= 0) { const px = Math.round(x0 - b.pulse.at); bxPx(ctx, px - 3, y - 5, '#a8c040', 7, 3); bxPx(ctx, px - 1, y - 6, '#e8ff90', 3, 4); }
    if (b.st === 'biteUp') bxTele(ctx, [b.x - 30, b.floorY - 40, 50, 36], cx, cy, b.tm);
  },
  front(b, ctx, cx, cy) { if (b.pulse.rest > 0 || b.stunnedT > 0) return; const px = Math.round(b.rootX0() - b.pulse.at - cx), y = Math.round(b.floorY - cy); G.lateDraw.push(c2 => { c2.fillStyle = 'rgba(216,255,112,0.9)'; c2.fillRect(px - 1, y - 6, 3, 3); }); }
};

// =====================================================================================================================
// 12. THE THORNBOUND KNIGHT: a duellist. His shield turns every blow from the front, and the thorns on it bite back;
//     strike the same way three times and he answers with a riposte. Hit him from above or behind, punish the
//     stumble after his lunge, or strike a lantern on his tree: he runs to it, kneels and turns his back to relight
//     it. His blows can be parried. In his second phase the shield breaks, and the vines become a long whip.
// =====================================================================================================================
BOSS_BASE.knight = { hp: 190, w: 22, h: 62, fly: 0 };
// a boss whose blows are mostly turned aside (the Knight's shield) takes far longer to beat than its health says: hpMul trims it
{ const o = Boss.prototype.update; Boss.prototype.update = function () { const r = o.apply(this, arguments); if (this._scaled && !this._hpMulDone && this.bx && this.bx.hpMul) { this._hpMulDone = true; if (!Net.isGuest) { const f = this.hp / this.maxHp; this.maxHp = Math.max(1, Math.round(this.maxHp * this.bx.hpMul)); this.hp = Math.max(1, Math.round(this.maxHp * f)); } } return r; }; }
DUNGEONS[11].boss = 'knight';
BX[11] = {
  kind: 'knight', hpMul: 0.55, hint: 'Strike a lantern on his tree, or hit him from above or behind.', thud: 'His shield turns the blow.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { b.blocks = 0; b.treeX = (b.arenaL + b.arenaR) / 2; b.x = b.arenaR - 70;
    b.lamps = [[-22, 56], [18, 70], [-8, 84], [26, 46]].map(([dx, dy], i) => bxPart(b, { x: b.treeX + dx - 4, y: b.floorY - dy, w: 9, h: 11, lit: 1, i,
      tick: q => { q.off = b.st === 'intro' || !q.lit; },
      hit: q => { if (!q.lit) return; q.lit = 0; Audio2.fx('break', 0.5); FX.burst(q.cx, q.cy, '#ffd070', 8); b.bxUsed = 1; if (['rush', 'tend', 'phase'].includes(b.st) || b.stunnedT > 0) { b.lampsOut = (b.lampsOut || []).concat(q); return; } b.lampT = q; bxGo(b, 'rush', 90); UI.pop('HE RUNS TO HIS TREE'); Audio2.fx('roar', 0.4); },
      paint: (q, ctx, x, y) => { bxLanternArt(ctx, x, y, !!q.lit, q.t); } }));
  },
  light: b => ({ r: 60, color: '#ffd070', a: 0.35, x: b.treeX, y: b.floorY - 60 }),
  mul(b, pt) { if (['offbal', 'reel'].includes(b.st)) return 1.5; if (b.phase > 1) return b.st === 'tend' ? 1.5 : 1; if (!pt) return 1;
    const behind = (pt.x - b.cx) * b.face < -4, above = pt.y < b.y + 12;
    if (b.st === 'tend') return behind ? 1.8 : 0.3;
    if (behind || above) { b.blocks = 0; return behind ? 1.4 : 1.1; }
    if (pt.p && pt.melee && pt.p.inv <= 0) pt.p.hurt(Math.max(1, Math.round(b.dmg * 0.2)), b.cx); // the shield's thorns bite back
    FX.burst(b.cx + b.face * 14, pt.y, '#c8b898', 4); Audio2.fx('clank', 0.6);
    if (++b.blocks >= 3 && ['idle', 'step', 'recover'].includes(b.st)) { b.blocks = 0; bxGo(b, 'riposteUp', 10); UI.pop('RIPOSTE'); }
    return 0; },
  onParry(b) { if (['thrust', 'overhead', 'lash', 'bash', 'riposte'].includes(b.st)) { b.atkBox = null; bxGo(b, 'reel', 70); UI.pop('PARRIED!'); FX.burst(b.cx, b.cy, '#ffffff', 10); b.bxUsed = 1; } },
  phase2(b) { UI.toast('His shield shatters. The thorns are loose.'); FX.burst(b.cx - b.face * 12, b.cy, '#8a6a3a', 20); Audio2.fx('break'); for (const q of b.lamps) q.lit = 1; b.lampT = null; },
  ai(b, P) {
    b.atkBox = null; const p2 = b.phase > 1, d = Math.abs(P.cx - b.cx);
    switch (b.st) {
      case 'idle': case 'step': { bxFace(b, P); b.pose = (b.t >> 4) % 2; const want = p2 ? 84 : 46; b.vx = d > want + 10 ? b.face * 1.1 : d < want - 14 ? -b.face * 0.8 : 0;
        if (b.lampsOut && b.lampsOut.length) { b.lampT = b.lampsOut.shift(); bxGo(b, 'rush', 90); break; }
        if (--b.tm <= 0) { b.vx = 0; const a = p2 ? b.pick(d < 60 ? ['overhead', 'thrust', 'lash'] : ['lash', 'thrust', 'lash']) : b.pick(d < 54 ? ['bash', 'overhead', 'thrust'] : ['thrust', 'overhead']);
          bxGo(b, a + 'Up', a === 'thrust' ? 30 : a === 'lash' ? 32 : 24); if (a === 'thrust') FX.glint(b.cx + b.face * 22, b.y + 30); } break; }
      case 'thrustUp': b.pose = 2; b.vx = 0; if (--b.tm <= 0) { bxGo(b, 'thrust', 16); b.vx = b.face * 6; Audio2.fx('dash'); } break;
      case 'thrust': b.pose = 3; b.vx *= 0.92; b.atkBox = { x: b.face > 0 ? b.x + b.w : b.x - 34, y: b.y + 26, w: 34, h: 10 }; if (--b.tm <= 0) { b.vx = 0; bxGo(b, 'offbal', p2 ? 40 : 56); } break;
      case 'offbal': b.pose = 3; b.vx = 0; if (b.t % 10 === 0) FX.dust(b.cx, b.floorY, 2); if (--b.tm <= 0) bxGo(b, 'recover', 14); break;
      case 'overheadUp': b.pose = 2; b.vx = 0; if (--b.tm <= 0) { bxGo(b, 'overhead', 12); Audio2.fx('swing'); } break;
      case 'overhead': b.pose = 3; b.atkBox = { x: b.face > 0 ? b.x + b.w - 4 : b.x - 30, y: b.y, w: 34, h: b.h }; if (b.tm === 10) { shake(3); FX.dust(b.cx + b.face * 24, b.floorY, 5); } if (--b.tm <= 0) bxGo(b, 'recover', 30); break;
      case 'bashUp': b.pose = 1; b.vx = 0; if (--b.tm <= 0) { bxGo(b, 'bash', 12); b.vx = b.face * 4; Audio2.fx('clank'); } break;
      case 'bash': b.pose = 4; b.vx *= 0.85; b.atkBox = { x: b.face > 0 ? b.x + b.w : b.x - 16, y: b.y + 20, w: 16, h: 30 }; for (const p of bxLocals()) if (overlap(p, b.atkBox)) moveBody(p, b.face * 6, -1); if (--b.tm <= 0) bxGo(b, 'recover', 30); break;
      case 'riposteUp': b.pose = 2; b.vx = 0; if (--b.tm <= 0) { bxGo(b, 'riposte', 10); b.vx = b.face * 5; Audio2.fx('swing'); } break;
      case 'riposte': b.pose = 3; b.vx *= 0.85; b.atkBox = { x: b.face > 0 ? b.x + b.w - 4 : b.x - 40, y: b.y + 14, w: 44, h: 30 }; if (--b.tm <= 0) bxGo(b, 'recover', 24); break;
      case 'reel': b.pose = 0; b.vx = 0; if (b.t % 8 === 0) FX.burst(b.cx, b.y + 4, '#ffffff', 1, { up: true }); if (--b.tm <= 0) bxGo(b, 'recover', 10); break;
      // --- the lantern tree: he runs to it and kneels to relight the lamp, his back to the room ---
      case 'rush': { const tx = b.treeX + (b.cx < b.treeX ? -18 : 18); b.face = sign(tx - b.cx) || b.face; b.vx = clamp((tx - b.cx) * 0.2, -3.2, 3.2); b.pose = (b.t >> 2) % 2;
        if (Math.abs(tx - b.cx) < 3 || --b.tm <= 0) { b.vx = 0; b.face = sign(b.treeX - b.cx) || 1; bxGo(b, 'tend', p2 ? 110 : 150); } break; }
      case 'tend': b.pose = 1; b.vx = 0; b.face = sign(b.treeX - b.cx) || b.face; if (b.t % 14 === 0) FX.burst(b.treeX, b.floorY - 60, '#ffd070', 1, { up: true }); if (--b.tm <= 0) { if (b.lampT) { b.lampT.lit = 1; b.lampT = null; } bxGo(b, 'recover', 20); } break;
      // --- the second phase: the thorn whip ---
      case 'lashUp': b.pose = 2; b.vx = 0; if (--b.tm <= 0) { bxGo(b, 'lash', 14); Audio2.fx('swing'); } break;
      case 'lash': b.pose = 3; b.atkBox = { x: b.face > 0 ? b.x + b.w : b.x - 112, y: b.floorY - 30, w: 112, h: 14 }; if (--b.tm <= 0) bxGo(b, 'recover', 34); break;
      case 'recover': b.pose = 0; b.vx = 0; if (--b.tm <= 0) bxGo(b, 'idle', p2 ? 26 : 40); break;
      default: bxGo(b, 'idle', 30);
    }
  },
  back(b, ctx, cx, cy) { // the lantern tree in the middle of the hall
    const x = Math.round(b.treeX - cx), y = Math.round(b.floorY - cy);
    bxPx(ctx, x - 4, y - 92, OUTLINE, 9, 92); bxPx(ctx, x - 3, y - 91, '#4a3218', 7, 91); bxPx(ctx, x - 3, y - 91, '#6a4a2a', 2, 91);
    for (const [dy, l] of [[60, -26], [74, 22], [88, -12], [50, 30]]) for (let i = 0; i < Math.abs(l); i++) bxPx(ctx, x + Math.sign(l) * i, y - dy - Math.round(i / 4) + 2, i < Math.abs(l) - 3 ? '#4a3218' : '#6a4a2a', 1, 3);
    for (let i = 0; i < 4; i++) { bxPx(ctx, x - 8 - i * 3, y - 3 + (i % 2), '#4a3218', 4, 3 - (i % 2)); bxPx(ctx, x + 5 + i * 3, y - 3 + (i % 2), '#4a3218', 4, 3 - (i % 2)); }
    if (b.st === 'thrustUp') bxTele(ctx, [b.face > 0 ? b.x + b.w : b.x - 34, b.y + 26, 34, 10], cx, cy, b.tm);
    if (b.st === 'lashUp') bxTele(ctx, [b.face > 0 ? b.x + b.w : b.x - 112, b.floorY - 30, 112, 14], cx, cy, b.tm);
    if (b.st === 'lash' && b.atkBox) { const ab = b.atkBox; for (let i = 0; i < ab.w; i += 2) bxPx(ctx, Math.round(ab.x + i - cx), Math.round(ab.y + 6 + Math.sin((i + b.t * 4) / 7) * 3 - cy), i % 6 ? '#3a5a2a' : '#c8b898', 2, 2); }
  }
};
