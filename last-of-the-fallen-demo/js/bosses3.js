// ===== Boss redesign, part 2: the bosses of Tidewell (dungeons 5 to 8) =====
'use strict';

// ---------- tiles a boss changes during its fight (web strands) are put back when it ends ----------
function bxSetTile(tx, ty, t) { const r = G.room; if (!r || tx < 0 || ty < 0 || tx >= r.w || ty >= r.h) return; r._bxT = r._bxT || new Map(); const i = ty * r.w + tx; if (!r._bxT.has(i)) r._bxT.set(i, r.tiles[i]); r.tiles[i] = t; }
function bxRestoreTiles(r = G.room) { if (!r || !r._bxT) return; for (const [i, t] of r._bxT) r.tiles[i] = t; r._bxT = null; }
{ const o = loadRoom; loadRoom = function () { bxRestoreTiles(); return o.apply(this, arguments); }; }
{ const o = G.onBossDefeated; G.onBossDefeated = function (b) { bxRestoreTiles(); return o.apply(this, arguments); }; }
// a floor ring started anywhere (the low voice of the choir)
function bxFloorRing(b, x, dir, col, sp, high) {
  const y = high ? b.floorY - 31 : b.floorY - 11;
  G.hazards.push(new BHaz({ x: x - 4, y, w: 8, h: 11, dmg: b.dmg, tick: h => { h.x += sp * dir; if (h.x < b.arenaL - 24 || h.x > b.arenaR + 16 || b.dead) h.dead = true; },
    paint: (h, ctx, x, y) => { for (let i = 0; i < 11; i++) { const off = Math.round(Math.sin(i / 10 * Math.PI) * 3) * dir; bxPx(ctx, x + 4 + off, y + i, col); bxPx(ctx, x + 4 + off - dir, y + i, rgba(col, 0.45)); bxPx(ctx, x + 4 + off - dir * 3, y + i, rgba(col, 0.18)); } } }));
}
// something falls from the roof onto a marked spot
function bxFall(b, x, delay, col, w = 6) {
  const top = 2 * TS + 2; G.hazards.push(new Hazard(x - 6, top, 12, b.floorY - top, delay, 0, 0, 'none'));
  G.hazards.push(new BHaz({ x: x - w / 2, y: top - 40, w, h: 10, vy: 0, dmg: b.dmg, delay: delay,
    tick: h => { if (h.t < delay) return; h.vy = Math.min(h.vy + 0.35, 7); h.y += h.vy; if (h.y + h.h >= b.floorY) { h.dead = true; FX.burst(h.cx, b.floorY - 2, col, 6); Audio2.fx('crystal', 0.3); } },
    paint: (h, ctx, x, y) => { if (h.t < delay) return; for (let k = 0; k < h.h; k++) { const ww = Math.max(1, Math.round(w * (1 - k / h.h))); bxPx(ctx, x + Math.round((w - ww) / 2), y + k, k < 2 ? '#ffffff' : col, ww, 1); } } }));
}

// =====================================================================================================================
// 5. THE CHOIRMOTHER: she is veiled while her three ghosts sing. Each voice has its own attack: the low voice sends a
//    ring along the floor, the middle voice a note that follows you, the high voice ice from the roof. Strike a ghost
//    to silence it for a while; silence all three at once and she falls. In her second phase the ghosts leave her and
//    drift about the room, trading places.
// =====================================================================================================================
const CHOIR = [
  { k: 'low', col: '#e8a850', f: 110, box: [0, 0.06, 0.22, 0.37] },
  { k: 'mid', col: '#c090ff', f: 220, box: [0.78, 0.12, 1, 0.37] },
  { k: 'high', col: '#bfe0ff', f: 440, box: [0.74, 0.68, 0.97, 1] }];
function choirSing(b, v) { // each voice's own attack, from where the ghost is
  const P = b.tgt(); if (!P) return; bxTone(v.f, 0.9, 0.08, 'triangle'); bxTone(v.f * 1.5, 0.7, 0.04);
  if (v.k === 'low') { bxFloorRing(b, v.cx, -1, v.col, 2, false); bxFloorRing(b, v.cx, 1, v.col, 2, false); }
  else if (v.k === 'mid') G.hazards.push(new BHaz({ x: v.cx - 4, y: v.cy - 4, w: 8, h: 8, dmg: b.dmg, life: 270, vx: 0, vy: 0,
    tick: h => { const T = b.tgt(); if (!T || b.dead) { h.dead = true; return; } const a = Math.atan2(T.cy - h.cy, T.cx - h.cx); h.vx = h.vx * 0.94 + Math.cos(a) * 0.09; h.vy = h.vy * 0.94 + Math.sin(a) * 0.09; h.x += h.vx; h.y += h.vy; },
    paint: (h, ctx, x, y) => { const f = (h.t >> 3) % 2; bxPx(ctx, x + 1, y + 4, OUTLINE, 5, 4); bxPx(ctx, x + 2, y + 5, v.col, 3, 2); bxPx(ctx, x + 5, y - f, OUTLINE, 2, 6); bxPx(ctx, x + 5, y + 1 - f, v.col, 1, 4); bxPx(ctx, x + 6, y - f, v.col, 2, 1); } }));
  else for (let k = 0; k < 3; k++) bxFall(b, clamp(P.cx + (k - 1) * 38 + R.range(-6, 6), b.arenaL + 6, b.arenaR - 6), 34 + k * 10, v.col);
}
BX[4] = {
  kind: 'hag', flying: 1, phaseT: 120, hint: 'The ghosts around her are singing her veil. Silence all three at once.', thud: 'Her veil holds while the choir sings.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); b.fill(4, fy - 5, 5, 1, T_ONEWAY); b.fill(W - 9, fy - 5, 5, 1, T_ONEWAY); b.fill(Math.floor(W / 2) - 3, fy - 9, 6, 1, T_ONEWAY); },
  setup(b) {
    b.voices = CHOIR.map((c, i) => bxPart(b, Object.assign({}, c, { w: 20, h: 26, silent: 0, sing: 120 + i * 55, anchor: i, choir: 1,
      tick: v => {
        if (b.phase < 2 || b.st === 'phase') { const r = bxArtBox(b, v.box[0], v.box[1], v.box[2], v.box[3]); v.x = r.x; v.y = r.y; v.w = r.w; v.h = r.h; }
        else { const A = b.anchors[v.anchor]; v.w = 14; v.h = 18; v.x = approach(v.x, A.x - 7 + Math.sin((v.t + v.anchor * 40) / 40) * 14, 2.2); v.y = approach(v.y, A.y - 9 + Math.sin((v.t + v.anchor * 25) / 23) * 6, 2.2); }
        v.off = b.st === 'intro' || b.stunnedT > 0 || b.st === 'phase';
        if (v.off) return; if (v.silent > 0) { v.silent--; if (v.silent === 0) { bxTone(v.f, 0.4, 0.05); FX.burst(v.cx, v.cy, v.col, 6, { up: true }); } return; }
        if (--v.sing <= 0) { choirSing(b, v); v.sing = b.phase > 1 ? R.int(130, 170) : R.int(160, 210); }
      },
      hit: v => { if (v.silent > 0) return; v.silent = b.phase > 1 ? 330 : 420; v.sing = R.int(40, 90); bxTone(v.f * 2, 0.15, 0.08, 'square', v.f); FX.burst(v.cx, v.cy, '#8a7aa0', 10); Audio2.fx('hit', 0.6);
        if (b.voices.every(q => q.silent > 0)) { b.bxUsed = 1; Audio2.fx('screech', 0.6); bxStun(b, 240, 'THE CHOIR FALLS SILENT'); } },
      paint: (v, ctx, x, y) => { if (b.st === 'intro') return; const t = v.t;
        if (b.phase > 1 && b.st !== 'phase') { // a free ghost: pale, small, with its voice's colour in its mouth
          const bob = (t >> 4) % 2; bxPx(ctx, x + 3, y + bob, OUTLINE, 8, 1); bxPx(ctx, x + 1, y + 1 + bob, OUTLINE, 12, 13); bxPx(ctx, x + 2, y + 1 + bob, v.silent ? '#7a7488' : '#e8e4f0', 10, 12); bxPx(ctx, x + 2, y + 9 + bob, v.silent ? '#5a5468' : '#a8a0c0', 10, 4);
          for (let k = 0; k < 3; k++) bxPx(ctx, x + 2 + k * 4, y + 13 + bob + (k + (t >> 3)) % 2, v.silent ? '#5a5468' : '#a8a0c0', 2, 2);
          bxPx(ctx, x + 4, y + 4 + bob, OUTLINE, 2, 2); bxPx(ctx, x + 8, y + 4 + bob, OUTLINE, 2, 2); bxPx(ctx, x + 6, y + 8 + bob, v.silent ? OUTLINE : v.col, 2, v.silent ? 1 : 2 + ((t >> 3) % 2)); }
        if (v.silent > 0) { if (b.phase < 2) { ctx.fillStyle = 'rgba(20,14,30,0.55)'; ctx.fillRect(x + 2, y + 2, v.w - 4, v.h - 4); } if (t % 30 < 20) drawText(ctx, '...', x + v.w / 2, y - 8, '#8a7aa0', { align: 'center' }); return; }
        if (v.sing < 34 && t % 6 < 4) { // about to sing: its note shows above it
          const nx = x + v.w / 2 - 2, ny = y - 10; bxPx(ctx, nx, ny + 4, OUTLINE, 4, 3); bxPx(ctx, nx + 1, ny + 5, v.col, 2, 1); bxPx(ctx, nx + 3, ny - 2, OUTLINE, 2, 7); bxPx(ctx, nx + 3, ny - 1, v.col, 1, 5); }
        if (b.phase < 2) { ctx.fillStyle = rgba(v.col, 0.12 + 0.06 * Math.sin(t / 8)); ctx.fillRect(x, y + v.h - 2, v.w, 2); } } })));
  },
  mul(b) { return b.voices.some(v => v.silent <= 0) ? 0 : 1.2; },
  afterStun(b) { for (const v of b.voices) { v.silent = 0; v.sing = R.int(60, 140); } },
  art(b, art) { if (b.phase < 2 || b.st === 'phase') return art; // the ghosts have left her body
    return bxArtMod(art, 'unghosted', (g, W, H) => { const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      for (const c of CHOIR) g.clearRect(Math.floor(x0 + c.box[0] * (x1 - x0)), Math.floor(y0 + c.box[1] * (y1 - y0)), Math.ceil((c.box[2] - c.box[0]) * (x1 - x0)) + 1, Math.ceil((c.box[3] - c.box[1]) * (y1 - y0)) + 1); }); },
  phase2(b) { UI.toast('The choir leaves her. Follow the voices.'); const A = b.arenaL, Z = b.arenaR, f = b.floorY;
    b.anchors = [{ x: A + 66, y: f - 104 }, { x: Z - 66, y: f - 104 }, { x: (A + Z) / 2, y: f - 168 }]; for (const v of b.voices) { v.silent = 0; v.sing = 90 + v.anchor * 50; } b.shuffleT = 420; },
  ai(b, P) {
    const p2 = b.phase > 1, topY = b.floorY - 176, midX = (b.arenaL + b.arenaR) / 2;
    b.veiled = b.voices.some(v => v.silent <= 0);
    if (p2 && --b.shuffleT <= 0) { b.shuffleT = 420; const order = [0, 1, 2].sort(() => R.next() - 0.5); b.voices.forEach((v, i) => v.anchor = order[i]); Audio2.fx('whisper', 0.6); bxTone(330, 0.5, 0.05); bxTone(415, 0.5, 0.04); }
    switch (b.st) {
      case 'idle': b.pose = Math.floor(b.t / 9) % 4; b.vx = clamp((midX + Math.sin(b.t / 110) * 70 - b.cx) * 0.02, -1.1, 1.1); b.vy = ((topY + Math.sin(b.t / 40) * 8) - b.y) * 0.05;
        if (--b.tm <= 0) { if (p2) bxGo(b, 'lament', 46); else b.tm = 60; } break;
      case 'lament': b.vx *= 0.9; b.vy *= 0.9; if (b.tm === 30 || b.tm === 14) { const a0 = Math.atan2(P.cy - b.cy, P.cx - b.cx); for (let i = -1; i <= 1; i++) orb(b, b.cx, b.cy, a0 + i * 0.3, 2.2, '#c090ff', { r: 3 }); Audio2.fx('shoot', 0.6); } if (--b.tm <= 0) bxGo(b, 'idle', 140); break;
      default: bxGo(b, 'idle', 60);
    }
  },
  front(b, ctx, cx, cy) { // her veil: a thin shimmering shell while the choir sings
    if (!b.veiled || b.stunnedT > 0 || b.st === 'intro') return; const x = Math.round(b.cx - cx), y = Math.round(b.cy - cy), r = 34, n = 40;
    for (let k = 0; k < n; k++) { if ((k + (b.t >> 2)) % 3 === 0) continue; const a = k / n * Math.PI * 2, px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r * 1.25); bxPx(ctx, px, py, rgba('#d8c8ff', 0.5)); }
  }
};

// =====================================================================================================================
// 6. THE FROZEN PENITENT: frozen into the floor, it cannot walk; it turns slowly, and its hammer guards its front. The
//    ice on its back is cracked: hit it there. In its second phase it tears free and slides on the ice, unable to stop:
//    bait it into its own ice pillars or the holes it breaks in the floor.
// =====================================================================================================================
function penSpike(b, x, delay, keep) { // an ice spike: a frost crackle on the floor, then it bursts up
  return bxPart(b, { w: 14, h: 30, x: x - 7, y: b.floorY - 30, born: 0, delay, keep, hp: 3, spike: 1, off: true,
    tick: q => { q.born++; const up = q.born > q.delay; q.off = !up || !q.keep; if (up && q.born === q.delay + 1) { Audio2.fx('crystal', 0.5); FX.burst(q.cx, b.floorY - 4, '#d8f0ff', 6, { up: true }); }
      if (up && q.born < q.delay + 26) for (const p of bxLocals()) if (overlap(p, q)) p.hurt(b.dmg, q.cx);
      if (!q.keep && q.born > q.delay + 34) q.dead = true; if (q.keep && q.born > q.delay + 620) { q.dead = true; FX.burst(q.cx, q.cy, '#d8f0ff', 10); } },
    hit: q => { if (--q.hp <= 0) { q.dead = true; Audio2.fx('break', 0.6); FX.burst(q.cx, q.cy, '#d8f0ff', 12); } else Audio2.fx('crystal', 0.4); },
    paint: (q, ctx, x, y) => { if (q.born <= q.delay) { if (q.born % 6 < 4) for (let k = 0; k < 4; k++) bxPx(ctx, x + 1 + k * 3 + (k % 2), y + q.h - 1 - (k % 2), '#bfe0ff', 2, 1); return; }
      const k = Math.min(1, (q.born - q.delay) / 5), hh = Math.round(q.h * k); for (let i = 0; i < 7; i++) { const w = Math.max(1, 7 - i), yy = y + q.h - hh + Math.round(i * hh / 7); bxPx(ctx, x + 7 - Math.ceil(w), yy, OUTLINE, w * 2, Math.ceil(hh / 7) + 1); bxPx(ctx, x + 8 - Math.ceil(w), yy, i < 2 ? '#ffffff' : '#bfe0ff', Math.max(1, w * 2 - 2), Math.ceil(hh / 7)); }
      bxPx(ctx, x + 6, y + q.h - hh + 4, '#ffffff', 1, Math.max(0, hh - 8)); } });
}
function penHole(b, x) { // a hole broken in the ice: freezing water
  return G.hazards.push(new BHaz({ x: x - 14, y: b.floorY - 4, w: 28, h: 4, dmg: Math.max(1, Math.round(b.dmg * 0.7)), hole: 1, life: 600, delay: 20,
    paint: (h, ctx, x, y) => { const a = Math.min(1, h.t / 20); ctx.globalAlpha = a; bxPx(ctx, x, y, '#bfe0ff', h.w, 1); bxPx(ctx, x + 1, y + 1, '#1a3048', h.w - 2, 3); if ((h.t >> 4) % 2) bxPx(ctx, x + 6 + (h.t >> 3) % 12, y + 2, '#3a6080', 3, 1); ctx.globalAlpha = 1; } }));
}
BX[5] = {
  kind: 'rime', hint: 'Its back is cracked. Get behind it.', thud: 'Its front is solid ice. Find the cracks.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { b.behindT = 0; },
  mul(b, pt) { if (b.phase > 1) return 1; if (!pt) return 0.25; return (pt.x - b.cx) * b.face < -6 ? 2 : 0.25; },
  phase2(b) { UI.toast('It tears itself free of the ice.'); for (let k = 0; k < 14; k++) FX.burst(b.cx + R.range(-30, 30), b.floorY - R.range(0, 30), '#d8f0ff', 3); debris(b, 3); },
  ai(b, P) {
    b.atkBox = null; const p2 = b.phase > 1, d = Math.abs(P.cx - b.cx), behind = (P.cx - b.cx) * b.face < 0;
    const near = bxLocals().some(q => Math.abs(q.cx - b.cx) < 46 && q.y + q.h > b.y);
    if (!p2) b.vx = 0;
    switch (b.st) {
      case 'idle': b.pose = Math.floor(b.t / 24) % 2;
        if (p2) { if (Math.abs(b.vx) > 0.3) b.face = sign(b.vx); b.vx = clamp(b.vx + sign(P.cx - b.cx) * 0.06, -2.4, 2.4); b.vx *= 0.99; }
        else { b.behindT = behind && d < 110 ? b.behindT + 1 : Math.max(0, b.behindT - 2); if (b.behindT > 55) { b.behindT = 0; bxGo(b, 'turn', 46); Audio2.fx('crumble', 0.5); break; } }
        if (--b.tm <= 0) {
          if (near && R.chance(0.5)) { bxGo(b, 'nova', 44); bxTone(800, 0.8, 0.04, 'triangle', 1400); break; }
          const a = p2 ? b.pick(['slide', 'spikes', 'sweep', 'slide', 'crack']) : b.pick(d < 84 && !behind ? ['sweep', 'spikes', 'crack'] : ['spikes', 'crack', 'spikes']);
          if (a === 'slide') { bxFace(b, P); bxGo(b, 'brace', 30); Audio2.fx('crumble', 0.4); }
          else if (a === 'sweep') { bxGo(b, 'sweepUp', 30); FX.glint(b.cx + b.face * 26, b.y + 6); }
          else bxGo(b, a, a === 'spikes' ? 40 : 46);
        } break;
      case 'turn': b.pose = 1; if (b.t % 8 === 0) FX.burst(b.cx, b.floorY - 3, '#d8f0ff', 3); if (--b.tm <= 0) { b.face = -b.face; Audio2.fx('break', 0.5); bxGo(b, 'idle', 20); } break;
      case 'sweepUp': b.pose = 2; if (p2) b.vx *= 0.9; if (--b.tm <= 0) { bxGo(b, 'sweep', 10); Audio2.fx('swing'); } break;
      case 'sweep': b.pose = 3; b.atkBox = { x: b.face > 0 ? b.x + b.w - 8 : b.x - 72, y: b.floorY - 40, w: 80, h: 40 }; if (b.tm === 9) { shake(5); FX.dust(b.cx + b.face * 50, b.floorY, 8); } if (--b.tm <= 0) bxGo(b, 'recover', 36); break;
      case 'spikes': b.pose = 3; b.vx *= 0.9; if (b.tm === 28) { bxFace(b, P); const n = 5, keep = p2 && bxParts(b, 'spike').filter(q => q.keep).length < 3; for (let k = 0; k < n; k++) penSpike(b, b.cx + b.face * (44 + k * 26), 18 + k * 7, keep && k === n - 1); shake(4); Audio2.fx('boom', 0.4); } if (--b.tm <= 0) bxGo(b, 'recover', 30); break;
      case 'crack': b.pose = b.tm > 20 ? 2 : 3; b.vx *= 0.9; if (b.tm === 20) { shake(8); Audio2.fx('boom'); Audio2.fx('break', 0.6); const holes = G.hazards.filter(h => h.hole).length; for (let k = 0; k < Math.min(2, 4 - holes); k++) { let x, n = 0; do { x = R.range(b.arenaL + 24, b.arenaR - 24); } while (Math.abs(x - b.cx) < 60 && n++ < 20); penHole(b, x); } debris(b, 2); } if (--b.tm <= 0) bxGo(b, 'recover', 30); break;
      case 'nova': b.pose = 2; b.vx *= 0.8; if (b.tm === 10) { Audio2.fx('crystal'); shake(5); for (let k = 0; k < 10; k++) FX.burst(b.cx + Math.cos(k / 10 * 6.28) * 40, b.cy + Math.sin(k / 10 * 6.28) * 30, '#d8f0ff', 2); for (const q of bxLocals()) if (dist(q.cx, q.cy, b.cx, b.cy) < 72) q.hurt(b.dmg, b.cx); } if (--b.tm <= 0) bxGo(b, 'recover', 30); break;
      // --- second phase: it slides, and cannot stop ---
      case 'brace': b.pose = 2; b.vx *= 0.85; if (b.t % 4 === 0) FX.burst(b.cx - b.face * 20, b.floorY - 2, '#d8f0ff', 2); if (--b.tm <= 0) { b.vx = b.face * 4.6; bxGo(b, 'slide', 100); Audio2.fx('dash'); } break;
      case 'slide': { b.pose = 3; b.vx *= 0.993; if (b.t % 3 === 0) FX.burst(b.cx, b.floorY - 2, '#d8f0ff', 2);
        const hitP = bxParts(b, 'spike').find(q => q.keep && !q.off && overlap(q, b)), hole = G.hazards.find(h => h.hole && h.t > h.delay && Math.abs(h.cx - b.cx) < 12);
        if (Math.abs(b.vx) > 2 && (hitP || hole)) { if (hitP) { hitP.dead = true; FX.burst(hitP.cx, hitP.cy, '#d8f0ff', 16); } b.bxUsed = 1; bxStun(b, 220, hitP ? 'IT SHATTERS ITS OWN ICE!' : 'IT FALLS THROUGH THE ICE!'); if (hole) b.y += 8; break; }
        if (b.hitX) { shake(6); Audio2.fx('boom', 0.6); b.vx = -b.vx * 0.3; bxGo(b, 'recover', 40); break; }
        if (--b.tm <= 0 || Math.abs(b.vx) < 0.4) bxGo(b, 'recover', 30); break; }
      case 'recover': b.pose = 0; if (p2) b.vx *= 0.97; if (--b.tm <= 0) bxGo(b, 'idle', p2 ? 30 : 44); break;
      default: bxGo(b, 'idle', 30);
    }
  },
  back(b, ctx, cx, cy) { // warnings: the hammer's reach, and the ring of frost before it bursts
    if (b.st === 'sweepUp' && b.tm % 6 < 4) { ctx.fillStyle = 'rgba(255,90,80,0.16)'; ctx.fillRect(Math.round((b.face > 0 ? b.x + b.w - 8 : b.x - 72) - cx), Math.round(b.floorY - 40 - cy), 80, 40); }
    if (b.st === 'nova') { const r = Math.round(72 * (1 - b.tm / 44)), x = Math.round(b.cx - cx), y = Math.round(b.cy - cy); for (let k = 0; k < 28; k++) { const a = k / 28 * 6.28; bxPx(ctx, Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.8), '#bfe0ff', 2, 1); } }
  },
  front(b, ctx, cx, cy) { // the cracks on its back glint, so you know where to hit
    if (b.phase > 1 || b.st === 'intro' || b.t % 50 > 30) return; const r = bxArtBox(b, 0.7, 0.3, 0.95, 0.6); const x = Math.round(r.x - cx), y = Math.round(r.y - cy);
    for (let k = 0; k < 3; k++) bxPx(ctx, x + Math.round(r.w * (0.2 + k * 0.3)), y + Math.round(r.h * ((k * 0.37) % 1)), '#ffffff', 2, 2);
  }
};

// =====================================================================================================================
// 7. THE KILN COLOSSUS: cold brick shrugs off blows. It heats as it fights (the door glows dark, red, then white) and
//    two bellows in the room heat it faster. White-hot, it must vent: a jet of fire straight ahead, then its door hangs
//    open and the core is bare. In its second phase the door breaks off for good, and its blows leave pools of slag.
// =====================================================================================================================
BOSS_BASE.kiln = { hp: 185, w: 50, h: 56, fly: 0 };
DUNGEONS[6].boss = 'kiln';
function kilnSlag(b, x) { if (b.phase < 2 || G.hazards.filter(h => h.slag).length >= 6) return; G.hazards.push(new BHaz({ x: x - 12, y: b.floorY - 4, w: 24, h: 4, slag: 1, dmg: Math.max(1, Math.round(b.dmg * 0.6)), life: 720, delay: 16,
  paint: (h, ctx, x, y) => { const a = Math.min(1, h.t / 16, (h.life - h.t) / 40); ctx.globalAlpha = a; bxPx(ctx, x + 2, y, OUTLINE, h.w - 4, 4); bxPx(ctx, x, y + 1, OUTLINE, h.w, 3); bxPx(ctx, x + 1, y + 1, '#c04018', h.w - 2, 2); bxPx(ctx, x + 3 + (h.t >> 3) % 14, y + 1, '#ffb040', 3, 1); ctx.globalAlpha = 1; } })); }
function kilnLob(b, P, k) { const tx = P.cx + (k - 1) * 30, vx = (tx - b.cx) / 60; G.hazards.push(new BHaz({ x: b.cx - 3, y: b.y - 8, w: 6, h: 6, vx, vy: -6.2, dmg: b.dmg,
  tick: h => { h.vy += 0.2; h.x += h.vx; h.y += h.vy; if (h.y + h.h >= b.floorY) { h.dead = true; FX.burst(h.cx, b.floorY - 2, '#ff8040', 6); kilnSlag(b, h.cx); } },
  paint: (h, ctx, x, y) => { bxPx(ctx, x, y, OUTLINE, 6, 6); bxPx(ctx, x + 1, y + 1, '#ff7a28', 4, 4); bxPx(ctx, x + 1, y + 1, '#ffd070', 2, 2); } })); }
BX[6] = {
  kind: 'kiln', hint: 'It must vent when it is white-hot. The bellows will help it along.', thud: 'Its brick is too hard while it is cool. Let it heat up.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { b.heat = 10;
    const bel = (x, dir) => bxPart(b, { w: 18, h: 16, x, y: b.floorY - 16, dir, puff: 0,
      tick: q => { if (q.puff > 0) q.puff--; },
      hit: q => { if (q.puff > 8) return; q.puff = 16; b.heat = Math.min(100, b.heat + 14); b.bxUsed = 1; Audio2.fx('dash', 0.6); bxTone(90, 0.3, 0.06, 'sawtooth', 50); FX.burst(q.dir > 0 ? q.x + q.w : q.x, q.y + 10, '#c8c0b0', 8); },
      paint: (q, ctx, x, y) => { const sq = q.puff > 8 ? 3 : 0, d = q.dir; // wooden boards, a leather middle, an iron nozzle pointing at the kiln
        const nx = d > 0 ? x + 15 : x - 3; bxPx(ctx, nx, y + 8, OUTLINE, 6, 4); bxPx(ctx, nx + 1, y + 9, '#5e565a', 4, 2);
        bxPx(ctx, x, y + 1 + sq, OUTLINE, 18, 4); bxPx(ctx, x + 1, y + 2 + sq, '#8a6a44', 16, 2); bxPx(ctx, x, y + 11, OUTLINE, 18, 5); bxPx(ctx, x + 1, y + 12, '#6a4e30', 16, 3);
        bxPx(ctx, x + 2, y + 5 + sq, OUTLINE, 14, 6 - sq); bxPx(ctx, x + 3, y + 6 + sq, '#4a3428', 12, 4 - sq); for (let k = 0; k < 3; k++) bxPx(ctx, x + 4 + k * 4, y + 6 + sq, '#2a1c16', 1, 4 - sq);
        bxPx(ctx, d > 0 ? x - 4 : x + 18, y + 2 + sq, '#6a4e30', 4, 2); } });
    bel(b.arenaL + 2, 1); bel(b.arenaR - 20, -1);
  },
  mul(b) { if (b.st === 'vented') return 1.8; if (b.phase > 1) return 1; return b.heat < 40 ? 0.25 : b.heat < 80 ? 0.5 : 0.8; },
  phase2(b) { UI.toast('Its door bursts off. The fire inside is loose.'); FX.burst(b.cx, b.cy, '#ff8040', 24); b.heat = 30; },
  ai(b, P) {
    b.atkBox = null; const p2 = b.phase > 1, d = Math.abs(P.cx - b.cx);
    if (!['venting', 'blast', 'vented'].includes(b.st)) b.heat = Math.min(100, b.heat + (p2 ? 0.14 : 0.1));
    if (b.heat >= 100 && ['idle', 'recover'].includes(b.st)) { bxGo(b, 'venting', 46); b.vx = 0; Audio2.fx('stinger', 0.5); }
    switch (b.st) {
      case 'idle': bxFace(b, P); b.pose = Math.floor(b.t / 22) % 2; b.vx = d > 60 ? b.face * 0.5 : 0;
        if (--b.tm <= 0) { b.vx = 0; const a = b.pick(d < 70 ? ['sweep', 'stomp', 'spit'] : ['spit', 'stomp', 'spit']); bxGo(b, a + 'Up', a === 'spit' ? 26 : 30); if (a === 'sweep') FX.glint(b.cx + b.face * 24, b.y + 10); b.heat = Math.min(100, b.heat + 6); } break;
      case 'stompUp': b.pose = 2; if (--b.tm <= 0) { shake(8); Audio2.fx('boom'); FX.dust(b.cx, b.floorY, 12); bxFloorRing(b, b.cx - 20, -1, '#ff9a50', 2.6); bxFloorRing(b, b.cx + 20, 1, '#ff9a50', 2.6); kilnSlag(b, b.cx + R.pick([-40, 40])); bxGo(b, 'recover', 34); } break;
      case 'sweepUp': b.pose = 2; if (--b.tm <= 0) { bxGo(b, 'sweep', 10); Audio2.fx('swing'); } break;
      case 'sweep': b.pose = 3; b.atkBox = { x: b.face > 0 ? b.x + b.w - 6 : b.x - 46, y: b.floorY - 40, w: 52, h: 40 }; if (b.tm === 9 && b.heat > 40) FX.burst(b.cx + b.face * 40, b.floorY - 10, '#ff8040', 10); if (b.tm === 1) kilnSlag(b, b.cx + b.face * 40); if (--b.tm <= 0) bxGo(b, 'recover', 34); break;
      case 'spitUp': b.pose = 1; if (--b.tm <= 0) { for (let k = 0; k < 3; k++) kilnLob(b, P, k); Audio2.fx('shoot'); bxGo(b, 'recover', 30); } break;
      // --- venting: the warning, the jet, then the open furnace ---
      case 'venting': b.pose = 2; if (b.t % 3 === 0) FX.burst(b.cx + R.range(-16, 16), b.y + 4, '#d8d0c8', 2, { up: true }); if (b.tm % 10 === 0) bxTone(1200, 0.25, 0.03, 'sawtooth', 900); if (--b.tm <= 0) { bxGo(b, 'blast', 60); Audio2.fx('boom'); shake(6); } break;
      case 'blast': b.pose = 4; b.atkBox = { x: b.face > 0 ? b.x + b.w - 4 : b.x - 150, y: b.floorY - 32, w: 154, h: 28 }; if (b.t % 6 === 0) Audio2.fx('swing', 0.3); if (--b.tm <= 0) { b.heat = 0; bxGo(b, 'vented', p2 ? 120 : 160); } break;
      case 'vented': b.pose = 4; b.vx = 0; if (b.t % 5 === 0) FX.burst(b.cx + R.range(-10, 10), b.y + 2, '#a8a098', 1, { up: true }); if (--b.tm <= 0) { bxGo(b, 'recover', 20); Audio2.fx('clank'); } break;
      case 'recover': b.pose = 0; b.vx = 0; if (--b.tm <= 0) bxGo(b, 'idle', p2 ? 26 : 38); break;
      default: bxGo(b, 'idle', 30);
    }
  },
  back(b, ctx, cx, cy) { if (b.st !== 'venting' || b.tm % 6 > 3) return; ctx.fillStyle = 'rgba(255,120,60,0.15)'; ctx.fillRect(Math.round((b.face > 0 ? b.x + b.w - 4 : b.x - 150) - cx), Math.round(b.floorY - 32 - cy), 154, 28); },
  front(b, ctx, cx, cy) {
    // the door glows with the heat inside (cool: dark, then red, orange, white)
    const fl = b.face > 0, left = b.cx - 33, top = b.y + b.h - 68, bob = b.pose === 1 ? 1 : 0, dx0 = 22, dy0 = 35 + bob;
    const X = Math.round((fl ? left + 66 - dx0 - 16 : left + dx0) - cx), Y = Math.round(top + dy0 - cy), h = b.heat;
    if (b.phase < 2 && b.pose !== 4) { const col = h < 40 ? '#5a1810' : h < 80 ? '#ff5a20' : (b.t % 6 < 3 ? '#fff0c0' : '#ffb040'); for (let k = 0; k < 3; k++) bxPx(ctx, X + 3 + k * 4, Y + 4, col, 2, 9); }
    // smoke from the chimney: thicker as it heats
    if (b.t % Math.max(3, 14 - Math.round(h / 9)) === 0) FX.burst(b.cx + (fl ? 0 : 0), top + 2, h > 80 ? '#5a5048' : '#3a3430', 1, { up: true });
    // the jet of fire
    if (b.st === 'blast') { const ab = b.atkBox; if (ab) { const x0 = Math.round(ab.x - cx), y0 = Math.round(ab.y - cy); ctx.fillStyle = 'rgba(255,120,40,0.35)'; ctx.fillRect(x0, y0 + 4, ab.w, ab.h - 8); ctx.fillStyle = 'rgba(255,230,160,0.45)'; ctx.fillRect(x0, y0 + 10, ab.w, ab.h - 20);
        for (let k = 0; k < 70; k++) { const px = ab.x + R.range(0, ab.w), py = ab.y + R.range(0, ab.h), u = Math.abs(px - (b.face > 0 ? ab.x : ab.x + ab.w)) / ab.w; bxPx(ctx, Math.round(px - cx), Math.round(py - cy), u < 0.35 ? '#fff0c0' : u < 0.7 ? '#ffb040' : '#ff5a20', 3, 2); } } }
  }
};

// =====================================================================================================================
// 8. THE CINDER WIDOW: she owns the ceiling. She drops on a silk thread to bite (cut the thread and she falls on her
//    back), spits fire, and spins web strands across the room that you can stand on until she sets them alight.
//    In her second phase the floor itself catches fire: get up onto the web.
// =====================================================================================================================
BOSS_BASE.widow = { hp: 170, w: 60, h: 26, fly: 1 };
DUNGEONS[7].boss = 'widow';
function widowStrand(b, ty, tx0, tx1) {
  for (let x = tx0; x <= tx1; x++) bxSetTile(x, ty, T_ONEWAY);
  const s = { ty, tx0, tx1, t: 0, burn: 0, y: ty * TS }; b.strands.push(s); Audio2.fx('whisper', 0.4); return s;
}
function widowUnstrand(b, s) { for (let x = s.tx0; x <= s.tx1; x++) { const r = G.room, i = s.ty * r.w + x; if (r._bxT && r._bxT.has(i)) { r.tiles[i] = r._bxT.get(i); r._bxT.delete(i); } } b.strands.splice(b.strands.indexOf(s), 1); }
BX[7] = {
  kind: 'widow', flying: 1, light: b => ({ r: b.phase > 1 ? 70 : 54, color: '#ff7a28', a: 0.55 }), hint: 'Cut her silk thread while she hangs from it.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { b.strands = []; b.ceilY = 2 * TS + 2; b.y = b.ceilY; b.blazeT = 600; },
  afterStun(b) { b.onBack = false; bxGo(b, 'climb', 80); },
  phase2(b) { UI.toast('Her shell splits with heat. The floor will burn.'); b.blazeT = 200; },
  ai(b, P) {
    b.atkBox = null; const p2 = b.phase > 1, cY = b.ceilY, W = G.room.w, fy = Math.round(b.floorY / TS);
    for (const s of b.strands.slice()) { s.t++; if (s.burn > 0) { s.burn++; if (s.burn > 80) for (const p of bxLocals()) if (p.x + p.w > s.tx0 * TS && p.x < (s.tx1 + 1) * TS && Math.abs(p.y + p.h - s.y) < 4) p.hurt(b.dmg, p.cx); if (s.burn > 160) widowUnstrand(b, s); } else if (s.t > 1300) widowUnstrand(b, s); }
    if (p2 && b.st !== 'blaze' && b.st !== 'blazing') b.blazeT--;
    const pose = (k) => { b.pose = (b.y < cY + 6 ? 4 : 0) + k; };
    switch (b.st) {
      case 'idle': b.vy = (cY - b.y) * 0.2; b.vx = clamp((P.cx - b.cx) * 0.03, -1.6, 1.6); pose(Math.floor(b.t / 8) % 2);
        if (--b.tm <= 0) {
          if (p2 && b.blazeT <= 0) { if (b.strands.length < 2) { bxGo(b, 'spin', 50); b.forBlaze = 1; } else bxGo(b, 'blaze', 70); break; }
          const a = b.pick(b.strands.length < (p2 ? 3 : 2) ? ['drop', 'spin', 'spit'] : b.strands.some(s => !s.burn) ? ['drop', 'ignite', 'spit'] : ['drop', 'spit']);
          if (a === 'drop') { b.dropX = P.cx; bxGo(b, 'aim', 36); } else bxGo(b, a, a === 'spit' ? 40 : a === 'ignite' ? 30 : 50);
        } break;
      // --- the drop: a thread lowers, she follows it down and bites; cut it to bring her down ---
      case 'aim': b.vx = clamp((b.dropX - b.cx) * 0.1, -3, 3); b.vy = 0; pose(0); if (b.tm === 30) bxTone(1600, 0.3, 0.02, 'triangle', 900); if (--b.tm <= 0) { b.vx = 0; bxGo(b, 'falling', 40); Audio2.fx('dash', 0.5);
          b.thread = bxPart(b, { w: 8, h: 10, thread: 1, tick: q => { q.x = b.cx - 4; q.y = cY; q.h = Math.max(4, b.y - cY + 4); q.off = !['falling', 'hang'].includes(b.st) || b.stunnedT > 0; if (q.off && b.st !== 'falling') q.dead = true; },
            hit: q => { q.dead = true; b.thread = null; Audio2.fx('break', 0.6); FX.burst(q.cx, b.y - 6, '#e8e0d0', 8); b.bxUsed = 1; b.onBack = true; bxStun(b, 220, 'THE THREAD SNAPS!'); b.pose = 3; },
            paint: (q, ctx, x, y) => { for (let yy = 0; yy < q.h; yy++) bxPx(ctx, x + 3 + ((yy >> 3) % 2), y + yy, yy % 3 ? '#e8e0d0' : '#ffb070'); } }); } break;
      case 'falling': b.pose = 0; b.vy = 6; if (b.y + b.h >= b.floorY - 22) { b.vy = 0; bxGo(b, 'hang', p2 ? 80 : 110); } break;
      case 'hang': b.vy = Math.sin(b.t / 10) * 0.3; b.vx = clamp((P.cx - b.cx) * 0.02, -0.6, 0.6); const bite = b.tm % 40;
        b.pose = bite < 12 ? 2 : 0; if (bite === 0) { b.atkBox = { x: b.x - 6, y: b.y + b.h - 6, w: b.w + 12, h: 24 }; Audio2.fx('swing', 0.6); }
        if (--b.tm <= 0) bxGo(b, 'climb', 80); break;
      case 'climb': b.onBack = false; b.vx = 0; b.vy = -3; pose(0); if (b.thread) { b.thread.dead = true; b.thread = null; } if (b.y <= cY + 1 || --b.tm <= 0) { b.y = Math.max(b.y, cY); bxGo(b, 'idle', p2 ? 30 : 46); } break;
      // --- the web ---
      case 'spin': b.vy = (cY - b.y) * 0.2; b.vx = clamp(((b.arenaL + b.arenaR) / 2 + Math.sin(b.t / 30) * 100 - b.cx) * 0.03, -2, 2); pose(Math.floor(b.t / 6) % 2); if (b.t % 6 === 0) FX.burst(b.cx, b.y + b.h, '#e8e0d0', 1);
        if (--b.tm <= 0) { const rows = [fy - 4, fy - 7].filter(r => !b.strands.some(s => s.ty === r)); for (const r of rows.slice(0, b.forBlaze ? 2 : 1)) { const len = R.int(6, 9), x0 = R.int(3, W - 4 - len); widowStrand(b, r, x0, x0 + len); } b.forBlaze = 0; bxGo(b, 'idle', 30); } break;
      case 'ignite': b.vy = (cY - b.y) * 0.2; pose(1); if (b.tm === 15) { const s = R.pick(b.strands.filter(s => !s.burn)); if (s) { s.burn = 1; Audio2.fx('shoot', 0.5); } } if (--b.tm <= 0) bxGo(b, 'idle', 40); break;
      case 'spit': b.vy = (cY - b.y) * 0.2; b.vx *= 0.9; pose(1); if (b.tm === 20) { for (let k = 0; k < 3; k++) { const tx = P.cx + (k - 1) * 34, vx = (tx - b.cx) / 50; G.hazards.push(new BHaz({ x: b.cx - 3, y: b.y + b.h, w: 6, h: 6, vx, vy: 0.5, dmg: b.dmg,
          tick: h => { h.vy += 0.18; h.x += h.vx; h.y += h.vy; if (h.y + h.h >= b.floorY || solidAtPx(h.cx, h.y + h.h)) { h.dead = true; FX.burst(h.cx, h.y + 4, '#ff8040', 6); } },
          paint: (h, ctx, x, y) => { bxPx(ctx, x, y, OUTLINE, 6, 6); bxPx(ctx, x + 1, y + 1, '#ff7a28', 4, 4); bxPx(ctx, x + 2, y + 1, '#ffd070', 2, 2); } })); } Audio2.fx('shoot'); } if (--b.tm <= 0) bxGo(b, 'idle', 40); break;
      // --- the burning floor (second phase) ---
      case 'blaze': b.vy = (cY - b.y) * 0.2; b.vx *= 0.9; pose(1); if (b.tm === 70) { Audio2.fx('roar', 0.6); UI.pop('THE FLOOR IGNITES'); } if (b.t % 3 === 0) FX.burst(R.range(b.arenaL, b.arenaR), b.floorY - 2, '#ff8040', 1, { up: true }); if (--b.tm <= 0) { bxGo(b, 'blazing', 150); shake(5); Audio2.fx('boom'); } break;
      case 'blazing': b.vy = (cY - b.y) * 0.2; pose(Math.floor(b.t / 8) % 2); for (const p of bxLocals()) if (p.onGround && p.y + p.h >= b.floorY - 1) p.hurt(b.dmg, p.cx); if (--b.tm <= 0) { b.blazeT = 620; bxGo(b, 'idle', 40); } break;
      default: bxGo(b, 'idle', 30);
    }
    if (b.stunnedT > 0) b.pose = 3;
  },
  back(b, ctx, cx, cy) {
    // the web strands: silk across the room, tied to the roof at both ends; smouldering, then burning
    for (const s of b.strands) { const x0 = Math.round(s.tx0 * TS - cx), x1 = Math.round((s.tx1 + 1) * TS - cx), y = Math.round(s.y - cy), sm = s.burn > 0 && s.burn <= 80, on = s.burn > 80;
      for (let x = x0; x < x1; x++) { const sag = Math.round(Math.sin((x - x0) / (x1 - x0) * Math.PI) * 2); bxPx(ctx, x, y + sag, on ? (x + b.t) % 3 ? '#ff7a28' : '#ffd070' : '#e8e0d0'); if ((x + (b.t >> 1)) % 9 === 0 && (sm || on)) bxPx(ctx, x, y + sag - 1 - (b.t % 3), '#ffb040'); }
      for (const ex of [x0, x1 - 1]) for (let yy = Math.round(b.ceilY - cy); yy < y; yy += 2) bxPx(ctx, ex, yy, 'rgba(232,224,208,0.5)');
      if (sm) { const px = Math.round(x0 + (x1 - x0) * s.burn / 80); bxPx(ctx, px, y - 1, '#ffffff', 2, 2); } }
    if (b.st === 'aim') for (let yy = Math.round(b.y + b.h - cy); yy < Math.round(b.floorY - cy); yy += 4) bxPx(ctx, Math.round(b.dropX - cx), yy, 'rgba(232,224,208,0.35)');
    if (b.st === 'blaze' && b.tm % 8 < 5) { ctx.fillStyle = 'rgba(255,110,40,0.2)'; ctx.fillRect(Math.round(b.arenaL - 16 - cx), Math.round(b.floorY - 6 - cy), b.arenaR - b.arenaL + 32, 6); }
    if (b.st === 'blazing') for (let x = b.arenaL - 16; x < b.arenaR + 16; x += 3) { const hh = 3 + ((x * 7 + b.t) % 5); bxPx(ctx, Math.round(x - cx), Math.round(b.floorY - hh - cy), (x + b.t) % 2 ? '#ff7a28' : '#ffd070', 2, hh); }
  }
};
