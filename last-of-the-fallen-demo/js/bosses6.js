// ===== Boss redesign, part 5: the Gloaming Deep (dungeons 17 to 20) =====
'use strict';

// a boss can dim the players' own lanterns (the First Fallen puts yours out)
{ const o = collectLights; collectLights = function () { const L = o.apply(this, arguments), b = G.boss, k = b && (b.bx || b.bxMirror) && !b.dead && b.snuffK != null ? b.snuffK : 1; if (k >= 1) return L;
  for (const l of L) for (const p of G.players) { const lp = p.lanternPos ? p.lanternPos() : null; if ((lp && Math.abs(l.x - lp.x) < 1 && Math.abs(l.y - lp.y) < 1) || (Math.abs(l.x - p.cx) < 1 && Math.abs(l.y - p.cy) < 1)) { l.r *= k; l.a = (l.a || 1) * (0.4 + 0.6 * k); } }
  return L; }; }
const bxMid = b => (b.arenaL + b.arenaR) / 2;

// =====================================================================================================================
// 17. THE FURNACE KNELL: a great iron bell on three chains swings the length of the hall, low enough to sweep the
//     floor at the bottom of its swing. Furnace imps run in to feed it; when it is hot enough it rises and tolls the
//     Knell, and only the quiet spot right beneath it is safe. Cut its three chains as it swings low and it falls.
//     Out of the wreck crawls its burning clapper, fast and fierce.
// =====================================================================================================================
BOSS_BASE.knell = { hp: 200, w: 56, h: 50, fly: 1 };
DUNGEONS[16].boss = 'knell';
BX[16] = {
  kind: 'knell', flying: 1, phaseAt: -1, phaseT: 90, hint: 'Cut the chains while the bell swings low. When it rises to toll, stand right beneath it.', thud: 'Solid iron. Look to the chains.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { b.piv = { x: bxMid(b), y: 2 * TS + 4 }; b.L = b.floorY - 4 - b.h / 2 - b.piv.y; b.ang = 0; b.heat = 0; b.knellT = 700; b.impT = 200; b.cut = 0;
    b.chains = [-46, 0, 46].map((ax, i) => bxPart(b, { w: 14, h: 14, ax, i, hp: 3, cutDone: 0, chain: 1,
      tick: q => { if (q.cutDone) { q.off = true; return; } const cx0 = b.cx, cy0 = b.cy - 30, tx = b.piv.x + q.ax, ty = b.piv.y; q.x = cx0 + (tx - cx0) * 0.16 - 7; q.y = cy0 + (ty - cy0) * 0.16 - 7; q.off = b.st === 'intro' || b.phase > 1 || b.st === 'crash'; },
      hit: q => { if (q.cutDone) return; q.hp--; Audio2.fx('clank'); FX.burst(q.cx, q.cy, '#ffb040', 6); if (q.hp > 0) return; q.cutDone = 1; b.cut++; b.bxUsed = 1; Audio2.fx('break'); shake(5); UI.pop(b.cut < 3 ? 'A CHAIN SNAPS!' : 'THE LAST CHAIN!');
        if (b.cut >= 3) { b.atkBox = null; bxGo(b, 'crash', 60); } },
      paint: (q, ctx, x, y) => { if (q.cutDone) return; if (q.t % 30 < 15) { bxPx(ctx, x + 2, y + 2, 'rgba(255,200,120,0.35)', 10, 10); } } }));
  },
  mul(b) { return b.phase > 1 ? 1 : b.st === 'crash' ? 0 : 0; },
  hurtbox(b) { return b.phase > 1 ? { x: b.x, y: b.y, w: b.w, h: b.h } : { x: b.x + 2, y: b.y + 4, w: b.w - 4, h: b.h - 4 }; },
  afterStun(b) { if (b.phase < 2) bxPhase(b); },
  phase2(b) { UI.toast('The bell is broken. Its clapper crawls out.'); b.wreckX = b.cx; const cx = b.cx; b.w = 26; b.h = 28; b.x = cx - 13; b.y = b.floorY - b.h; b.flying = false; b.vx = b.vy = 0; for (const q of b.chains) q.dead = true; },
  ai(b, P) {
    b.atkBox = null; const p2 = b.phase > 1;
    if (!p2) { // ---------- the bell ----------
      const place = (ang, L) => { b.x = b.piv.x + Math.sin(ang) * L - b.w / 2; b.y = b.piv.y + Math.cos(ang) * L - b.h / 2; b.vx = b.vy = 0; };
      b.pose = b.heat >= 3 ? 2 : b.heat >= 1 ? 1 : 0;
      if (b.st !== 'crash' && b.st !== 'knellUp' && b.st !== 'knell' && b.st !== 'settle') { // imps run in to feed it
        if (--b.impT <= 0 && bxParts(b, 'imp').length < 2) { b.impT = 300; knellImp(b, R.chance(0.5) ? -1 : 1); }
      }
      switch (b.st) {
        case 'idle': case 'swing': { b.st = 'swing'; const A = 0.55 + b.cut * 0.08, per = 250 - b.cut * 30; b.ph = (b.ph || 0) + Math.PI * 2 / per; b.ang = Math.sin(b.ph) * A; place(b.ang, b.L);
          if (Math.abs(b.ang) < 0.12 && Math.abs(Math.cos(b.ph)) > 0.9 && b.t % 2 === 0) { Audio2.fx('swing', 0.25); }
          if ((--b.knellT <= 0 || b.heat >= 3) && Math.abs(b.ang) < 0.08) { bxGo(b, 'knellUp', 110); b.ang = 0; UI.pop('THE KNELL'); if (!G._knellTold) { G._knellTold = 1; UI.toast('Stand right beneath the bell!'); } }
          break; }
        case 'knellUp': { const L = approach(b._L || b.L, b.L - 90, 1.2); b._L = L; place(0, L); b.pose = 2; if (b.tm % 12 === 0) bxTone(140 + (110 - b.tm) * 3, 0.5, 0.06, 'sawtooth', 90); if (b.tm % 4 === 0) FX.burst(b.cx + R.range(-30, 30), b.y + b.h, '#ff8040', 1);
          if (--b.tm <= 0) { bxGo(b, 'knell', 30); shake(14); Audio2.fx('boom'); bxBell && bxBell(90, 1.2); for (const p of bxLocals()) if (Math.abs(p.cx - b.cx) > 30) p.hurt(Math.round(b.dmg * 1.5), b.cx); G.hurtFlash = 8; } break; }
        case 'knell': place(0, b._L); if (--b.tm <= 0) { b.heat = 0; b.knellT = 800; bxGo(b, 'settle', 80); } break;
        case 'settle': { const L = approach(b._L, b.L, 1.4); b._L = L; place(0, L); if (L >= b.L) { b.ph = 0; b._L = 0; bxGo(b, 'swing', 1); } break; }
        case 'crash': { b.vx = 0; b.vy = Math.min((b.vy || 0) + 0.5, 9); b.y += b.vy; if (b.y + b.h >= b.floorY) { b.y = b.floorY - b.h; b.vy = 0; shake(14); Audio2.fx('boom'); Audio2.fx('break'); FX.dust(b.cx, b.floorY, 20); for (const p of bxLocals()) if (Math.abs(p.cx - b.cx) < 40) p.hurt(b.dmg, b.cx); bxStun(b, 200, 'THE BELL FALLS!'); } break; }
        default: bxGo(b, 'swing', 1);
      }
      return;
    }
    // ---------- the clapper ----------
    const d = Math.abs(P.cx - b.cx);
    switch (b.st) {
      case 'idle': case 'skitter': b.st = 'skitter'; b.pose = (b.t >> 2) % 2; bxFace(b, P); b.vx = b.face * 2.1; if (b.t % 16 === 0) bxFire(b, b.cx - b.face * 8, 160, 8);
        if (--b.tm <= 0 || d < 30) { b.vx = 0; const a = b.pick(d < 50 ? ['spin', 'leap', 'spin'] : ['leap', 'skitter2', 'leap']); if (a === 'skitter2') { bxGo(b, 'skitter', 40); break; } bxGo(b, a + 'Up', a === 'spin' ? 20 : 18); } break;
      case 'leapUp': b.pose = 3; b.vx = 0; if (--b.tm <= 0) { bxFace(b, P); b.vy = -6.6; b.vx = clamp((P.cx - b.cx) / 34, -4, 4); bxGo(b, 'leap', 60); Audio2.fx('dash'); } break;
      case 'leap': b.pose = 2; b.atkBox = { x: b.x - 2, y: b.y, w: b.w + 4, h: b.h }; if ((b.onGround || b.y + b.h >= b.floorY - 0.5) && b.vy >= 0 && b.tm < 56) { b.vx = 0; shake(5); Audio2.fx('boom', 0.5); bxFloorRing(b, b.cx - 10, -1, '#ff9a50', 2.6); bxFloorRing(b, b.cx + 10, 1, '#ff9a50', 2.6); bxGo(b, 'rest', 34); } else if (--b.tm <= 0) bxGo(b, 'rest', 20); break;
      case 'spinUp': b.pose = 3; b.vx = 0; if (b.tm % 4 === 0) FX.burst(b.cx, b.cy, '#ffd070', 2); if (--b.tm <= 0) { bxGo(b, 'spin', 44); Audio2.fx('swing'); } break;
      case 'spin': b.pose = 3; bxFace(b, P); b.vx = b.face * 1.4; b.atkBox = { x: b.x - 22, y: b.y - 4, w: b.w + 44, h: b.h + 4 }; if (b.t % 8 === 0) Audio2.fx('swing', 0.4); if (--b.tm <= 0) bxGo(b, 'rest', 40); break;
      case 'rest': b.pose = 0; b.vx = 0; if (b.t % 10 === 0) FX.burst(b.cx, b.y, '#a89888', 1, { up: true }); if (--b.tm <= 0) bxGo(b, 'skitter', 60); break;
      default: bxGo(b, 'skitter', 40);
    }
  },
  back(b, ctx, cx, cy) {
    if (b.phase > 1) { if (b.wreckX) { const art = bossPose('knell', b.region, 0, 1), X = Math.round(b.wreckX - art.w / 2 - cx), Y = Math.round(b.floorY - art.h + 6 - cy); ctx.globalAlpha = 0.85; ctx.drawImage(art.c, X, Y); ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(10,6,8,0.45)'; ctx.fillRect(X, Y, art.w, art.h); } return; }
    // the chains: links from the crown of the bell up to the roof
    for (const q of b.chains) { const x0 = b.cx, y0 = b.cy - 30, x1 = b.piv.x + q.ax, y1 = b.piv.y, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 5);
      for (let k = 0; k <= n; k++) { const u = k / n; if (q.cutDone && u < 0.7) continue; const x = Math.round(x0 + (x1 - x0) * u - cx), y = Math.round(y0 + (y1 - y0) * u - cy) + (q.cutDone ? Math.round((0.7 - u) * -10) : 0); bxPx(ctx, x - 1, y - 1, OUTLINE, 4, 4); bxPx(ctx, x, y, k % 2 ? '#6a6268' : '#4a4448', 2, 2); }
      if (!q.cutDone) { const x = Math.round(q.cx - cx), y = Math.round(q.cy - cy); for (let k = 0; k < 3 - q.hp; k++) bxPx(ctx, x - 3 + k * 3, y - 2, '#ffd070', 1, 4); } }
    // the quiet spot, while it tolls
    if (b.st === 'knellUp' || b.st === 'knell') { const x = Math.round(b.cx - cx), y = Math.round(b.floorY - cy); ctx.fillStyle = 'rgba(160,220,255,' + (0.15 + 0.1 * Math.sin(b.t / 4)).toFixed(2) + ')'; ctx.fillRect(x - 28, y - 30, 56, 30); bxPx(ctx, x - 28, y - 1, '#bfe0ff', 56, 1); }
    if (b.st === 'knell') { const r = (30 - b.tm) * 12, x = Math.round(b.cx - cx), y = Math.round(b.cy - cy); for (let k = 0; k < 48; k++) { const a = k / 48 * 6.28; bxPx(ctx, Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.6), '#ffb040', 3, 2); } }
  }
};
function knellImp(b, side) { // a little furnace imp with a lump of coal: it runs for the bell
  const x0 = side < 0 ? b.arenaL - 10 : b.arenaR + 2;
  return bxPart(b, { x: x0, y: b.floorY - 12, w: 10, h: 12, dir: -side, imp: 1, touchDmg: Math.max(1, Math.round(b.dmg * 0.5)),
    tick: q => { q.x += q.dir * 0.75; const target = b.piv.x; if (Math.abs(q.cx - b.cx) < 12 && b.y + b.h > b.floorY - 30 && b.st === 'swing') { q.dead = true; b.heat++; FX.burst(q.cx, q.y, '#ff8040', 12); Audio2.fx('shoot', 0.5); UI.pop('THE BELL GROWS HOTTER'); }
      if ((q.dir > 0 && q.cx > target + 60) || (q.dir < 0 && q.cx < target - 60)) q.dir = -q.dir; },
    hit: q => { q.dead = true; FX.burst(q.cx, q.cy, '#ff8040', 8); Audio2.fx('hit', 0.5); },
    paint: (q, ctx, x, y) => { const f = (q.t >> 3) % 2, d = q.dir; bxPx(ctx, x + 1, y + 3, OUTLINE, 8, 8); bxPx(ctx, x + 2, y + 4, '#a03018', 6, 6); bxPx(ctx, x + 2, y + 1, OUTLINE, 6, 4); bxPx(ctx, x + 3, y + 2, '#c04018', 4, 2); bxPx(ctx, x + 2, y, '#c04018'); bxPx(ctx, x + 7, y, '#c04018');
      bxPx(ctx, d > 0 ? x + 5 : x + 3, y + 2, '#ffd070'); bxPx(ctx, x + 2 + f, y + 10, OUTLINE, 2, 2); bxPx(ctx, x + 6 - f, y + 10, OUTLINE, 2, 2); bxPx(ctx, d > 0 ? x + 8 : x - 1, y + 4, '#1a1418', 3, 3); bxPx(ctx, d > 0 ? x + 9 : x, y + 5, '#ff5a20'); } });
}

// =====================================================================================================================
// 18. THE VEILED CANTOR: four bells stand in her hall, each with its own note and colour. She sings a short tune and
//     the bells light as she sings it. Strike them in the same order and her veil tears. A wrong bell spits fire at
//     you. In her second phase the songs are longer, must be played backwards, and she attacks while you play.
// =====================================================================================================================
BOSS_BASE.cantor = { hp: 185, w: 24, h: 76, fly: 1 };
DUNGEONS[17].boss = 'cantor';
const CANTOR = [{ col: '#ff6a4a', f: 262 }, { col: '#ffc040', f: 330 }, { col: '#70e070', f: 392 }, { col: '#60a0ff', f: 523 }];
BX[17] = {
  kind: 'cantor', flying: 1, faceArt: 1, light: b => ({ r: b.st === 'sing' ? 64 : 48, color: '#ff8a40', a: 0.5, dy: -22 }), hint: 'Strike the bells in the order she sang them.', thud: 'Her song shields her.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { const L = b.arenaL, Z = b.arenaR; b.len = 3; b.seq = []; b.prog = 0;
    b.bells = [L + 46, L + 132, Z - 132, Z - 46].map((x, i) => bxPart(b, { x: x - 7, y: b.floorY - 30, w: 14, h: 14, i, lit: 0, cool: 0, bell: 1,
      tick: q => { if (q.lit > 0) q.lit--; if (q.cool > 0) q.cool--; q.off = b.st === 'intro'; },
      hit: q => { if (q.cool > 0) return; q.cool = 14; const want = b.st === 'listen' ? b.order[b.prog] : -1;
        if (want < 0) { Audio2.fx('clank', 0.4); return; }
        if (q.i === want) { q.lit = 30; bxTone(CANTOR[q.i].f, 0.6, 0.08, 'triangle'); b.prog++; if (b.prog >= b.order.length) { b.bxUsed = 1; Audio2.fx('screech'); b.len = Math.min(b.phase > 1 ? 6 : 5, b.len + 1); bxStun(b, 240, 'HER VEIL TEARS!'); } }
        else { bxTone(CANTOR[q.i].f * 0.94, 0.5, 0.08, 'sawtooth', CANTOR[q.i].f * 0.7); FX.burst(q.cx, q.cy, '#ff6a2a', 12); const T = (q._src && q._src.cx !== undefined) ? q._src : b.tgt(); for (let k = -1; k <= 1; k++) orb(b, q.cx, q.y, Math.atan2((T ? T.cy : q.cy) - q.y, (T ? T.cx : q.cx) - q.cx) + k * 0.25, 2.6, '#ff6a2a'); b.prog = 0; UI.pop('WRONG BELL'); } },
      paint: (q, ctx, x, y) => { const c = CANTOR[q.i].col, on = q.lit > 0; bxPx(ctx, x + 6, y + 14, OUTLINE, 3, 16); bxPx(ctx, x + 7, y + 14, '#5a4a40', 1, 16); bxPx(ctx, x + 2, y + 29, OUTLINE, 11, 2);
        bxPx(ctx, x + 2, y + 2, OUTLINE, 10, 11); bxPx(ctx, x + 1, y + 9, OUTLINE, 12, 4); bxPx(ctx, x + 3, y + 3, on ? '#ffffff' : c, 8, 8); bxPx(ctx, x + 2, y + 10, on ? c : rgba(c, 0.7), 10, 2); bxPx(ctx, x + 3, y + 3, on ? c : '#ffffff', 2, 3); bxPx(ctx, x + 6, y, OUTLINE, 2, 3);
        if (on) { ctx.fillStyle = rgba(c, 0.25); ctx.fillRect(x - 3, y - 3, 20, 20); } },
      glow: q => (q.lit > 0 ? { r: 34, color: CANTOR[q.i].col, a: 0.7 } : { r: 12, color: CANTOR[q.i].col, a: 0.35 }) }));
  },
  mul(b) { return 0; },
  phase2(b) { UI.toast('Now she wants her song sung backwards.'); b.len = Math.max(b.len, 4); },
  ai(b, P) {
    const p2 = b.phase > 1, mx = bxMid(b), topY = b.floorY - 150;
    const float = () => { b.vx = clamp((mx + Math.sin(b.t / 120) * 80 - b.cx) * 0.03, -1.2, 1.2); b.vy = ((topY + Math.sin(b.t / 40) * 6) - b.y) * 0.05; bxFace(b, P); };
    switch (b.st) {
      case 'idle': case 'drift': b.st = 'drift'; b.pose = (b.t >> 5) % 2; float(); if (--b.tm <= 0) { b.seq = []; for (let k = 0; k < b.len; k++) { let n; do { n = R.int(0, 3); } while (k > 0 && n === b.seq[k - 1]); b.seq.push(n); } b.note = 0; bxGo(b, 'sing', 30); Audio2.fx('whisper', 0.4); } break;
      case 'sing': b.pose = 2; float(); b.vx *= 0.5; if (--b.tm <= 0) { if (b.note >= b.seq.length) { b.order = p2 ? b.seq.slice().reverse() : b.seq.slice(); b.prog = 0; bxGo(b, 'listen', 640 + b.len * 60); if (p2) UI.pop('BACKWARDS'); break; }
          const q = b.bells[b.seq[b.note]]; q.lit = 26; bxTone(CANTOR[q.i].f, 0.7, 0.08, 'triangle'); bxTone(CANTOR[q.i].f * 2, 0.5, 0.03); b.note++; b.tm = 40; } break;
      case 'listen': b.pose = (b.t >> 5) % 2 ? 0 : 3; float();
        if (p2 && b.tm % 150 === 75) { bxHoming(b, b.cx, b.y + 18, '#ff8a40', 220, 0.06); Audio2.fx('shoot', 0.5); }
        if (--b.tm <= 0) { b.order = null; bxGo(b, b.pick(['embers', 'hymn', 'pyre']), 60); } break;
      case 'embers': b.pose = 3; float(); if (b.tm % 20 === 0) { bxHoming(b, b.cx, b.y + 18, '#ff8a40', 220, 0.07); Audio2.fx('shoot', 0.5); } if (--b.tm <= 0) bxGo(b, 'drift', 50); break;
      case 'hymn': b.pose = 2; float(); if (b.tm === 40 || (p2 && b.tm === 14)) { bxFloorRing(b, b.cx - 10, -1, '#ff9a50', 2.4, b.tm === 14); bxFloorRing(b, b.cx + 10, 1, '#ff9a50', 2.4, b.tm === 14); bxTone(196, 0.9, 0.06, 'triangle'); } if (--b.tm <= 0) bxGo(b, 'drift', 50); break;
      case 'pyre': b.pose = 3; float(); if (b.tm === 50) for (let k = 0; k < 4; k++) bxFall(b, clamp(P.cx + (k - 1.5) * 34, b.arenaL + 8, b.arenaR - 8), 30 + k * 8, '#ff8a40'); if (--b.tm <= 0) bxGo(b, 'drift', 50); break;
      default: bxGo(b, 'drift', 40);
    }
    if (b.stunnedT > 0) b.order = null;
  },
  front(b, ctx, cx, cy) { // the notes still to play, over her head
    if (b.st !== 'listen' || !b.order) return; const n = b.order.length, x0 = Math.round(b.cx - cx - n * 5), y = Math.round(b.y - 12 - cy);
    for (let k = 0; k < n; k++) { const done = k < b.prog; bxPx(ctx, x0 + k * 10, y, OUTLINE, 7, 7); bxPx(ctx, x0 + k * 10 + 1, y + 1, done ? CANTOR[b.order[k]].col : '#3a3040', 5, 5); }
    if (b.phase > 1) drawText(ctx, '<<', Math.round(b.cx - cx), y - 10, '#ffb070', { align: 'center' });
  }
};

// =====================================================================================================================
// 19. THE FIRST FALLEN: a lamplighter like you, who fell long ago. He fights with your own moves, and he learns how
//     you fight: jump a lot and he guards the sky; stay on the ground and he sweeps low; cast a lot and he raises a
//     ward that sends a spell back; keep away and he dashes in. In his second phase he puts out your lantern, and your
//     glow drains away; every hit on him gives some back.
// =====================================================================================================================
BOSS_BASE.fallen = { hp: 210, w: 16, h: 46, fly: 0 };
DUNGEONS[18].boss = 'fallen';
const FALLEN_SAY = { sky: 'He watches the sky.', ground: 'He sweeps low.', caster: 'He raises a ward.', far: 'He closes the distance.' };
BX[18] = {
  kind: 'fallen', hint: 'He learns how you fight. Change it up.',
  arena(b, W, H, fy) { bxLedges(b, W, fy); },
  setup(b) { b.style = 'ground'; b.obs = { air: 0, n: 0, shots: 0, dist: 0 }; b.seenShots = new WeakSet(); b.wardCd = 0; },
  mul(b, pt) { if (b.style === 'sky' && pt && pt.y < b.y + 8 && b.st !== 'stagger') { FX.burst(b.cx, b.y, '#ffd070', 4); return 0; } return b.st === 'stagger' ? 1.5 : 1; },
  onHurt(b) { if (b.phase > 1) for (const p of G.players) if (!p.downed && p.glow !== undefined) p.glow = Math.min(p.maxGlow(), p.glow + 5); },
  onParry(b) { if (['swing', 'sweep', 'rising', 'dash'].includes(b.st)) { b.atkBox = null; bxGo(b, 'stagger', 60); UI.pop('PARRIED!'); } },
  phase2(b) { UI.toast('He puts out your lantern.'); b.bxDark = 0.9; b.snuffK = 0.25; Audio2.fx('whisper'); },
  light: b => ({ r: b.st === 'burstUp' ? 90 : 64, color: '#ffd070', a: 0.7, dx: -b.face * 10, dy: -10 }),
  ai(b, P) {
    b.atkBox = null; const p2 = b.phase > 1, d = Math.abs(P.cx - b.cx);
    // watch how you fight
    const o = b.obs; o.n++; if (!P.onGround) o.air++; o.dist += d; for (const s of G.shots) if (s.owner && s.owner.char && !b.seenShots.has(s)) { b.seenShots.add(s); o.shots++; }
    if (o.n >= 360) { const style = o.shots >= 5 ? 'caster' : o.air / o.n > 0.42 ? 'sky' : o.dist / o.n > 110 ? 'far' : 'ground'; if (style !== b.style) { b.style = style; UI.pop(FALLEN_SAY[style]); } b.obs = { air: 0, n: 0, shots: 0, dist: 0 }; }
    // the ward: it catches one of your spells and throws it back
    if (b.wardCd > 0) b.wardCd--; else if (b.style === 'caster') for (const s of G.shots) if (s.owner && s.owner.char && !s.dead && dist(s.x, s.y, b.cx, b.cy) < 28) { s.dead = true; b.wardCd = 200; orb(b, b.cx, b.cy, Math.atan2(s.owner.cy - b.cy, s.owner.cx - b.cx), 3.4, '#ffd070', { r: 4 }); FX.ring(b.cx, b.cy, '#ffd070', 26); Audio2.fx('clank'); break; }
    if (p2) for (const p of G.players) if (!p.downed && p.glow > 0) p.glow = Math.max(0, p.glow - 0.05);
    const moves = { sky: ['rising', 'rising', 'bolt', 'swing', 'dash'], ground: ['sweep', 'sweep', 'leap', 'burst', 'swing'], caster: ['dash', 'swing', 'burst', 'bolt'], far: ['dash', 'dash', 'leap', 'bolt'] }[b.style];
    switch (b.st) {
      case 'idle': case 'stalk': b.st = 'stalk'; bxFace(b, P); b.pose = (b.t >> 4) % 2; b.vx = d > 60 ? b.face * 1.2 : d < 30 ? -b.face * 0.8 : 0;
        if (b.style === 'sky' && !P.onGround && P.cy < b.y) b.pose = 5;
        if (--b.tm <= 0) { b.vx = 0; let a = b.pick(moves); if (a === 'swing' && d > 60) a = 'dash'; bxGo(b, a + 'Up', { rising: 14, bolt: 20, swing: 18, dash: 16, sweep: 20, leap: 16, burst: 34 }[a]); if (a === 'dash' || a === 'swing') FX.glint(b.cx + b.face * 10, b.y + 10); } break;
      case 'swingUp': b.pose = 3; if (--b.tm <= 0) { bxGo(b, 'swing', 12); b.vx = b.face * 2; Audio2.fx('swing'); } break;
      case 'swing': b.pose = 2; b.vx *= 0.85; b.atkBox = { x: b.face > 0 ? b.x + b.w - 2 : b.x - 32, y: b.y + 4, w: 34, h: 30 }; if (--b.tm <= 0) bxGo(b, 'recover', 22); break;
      case 'sweepUp': b.pose = 3; if (--b.tm <= 0) { bxGo(b, 'sweep', 14); Audio2.fx('swing'); } break;
      case 'sweep': b.pose = 4; b.atkBox = { x: b.cx - 50, y: b.floorY - 12, w: 100, h: 12 }; if (--b.tm <= 0) bxGo(b, 'recover', 26); break;
      case 'risingUp': b.pose = 5; if (--b.tm <= 0) { bxGo(b, 'rising', 14); b.vy = -5; Audio2.fx('swing'); } break;
      case 'rising': b.pose = 3; b.atkBox = { x: b.x - 14, y: b.y - 40, w: b.w + 28, h: 50 }; if (--b.tm <= 0) bxGo(b, 'recover', 24); break;
      case 'dashUp': b.pose = 4; bxFace(b, P); if (--b.tm <= 0) { bxGo(b, 'dash', 16); b.vx = b.face * 7; Audio2.fx('dash'); } break;
      case 'dash': b.pose = 4; b.atkBox = { x: b.x - 2, y: b.y + 6, w: b.w + 4, h: b.h - 6 }; if (b.t % 2 === 0) FX.after && FX.after(b); if (b.hitX || --b.tm <= 0) { b.vx = 0; bxGo(b, 'recover', 26); } break;
      case 'leapUp': b.pose = 3; b.vx = 0; if (--b.tm <= 0) { bxFace(b, P); b.vy = -7; b.vx = clamp((P.cx - b.cx) / 40, -3.4, 3.4); b.jumps = 1; bxGo(b, 'leap', 80); Audio2.fx('jump'); } break;
      case 'leap': b.pose = 3; if (b.jumps === 1 && b.vy > -1) { b.jumps = 2; b.vy = -5.6; b.vx = clamp((P.cx - b.cx) / 26, -3.6, 3.6); FX.burst(b.cx, b.y + b.h, '#ffd070', 6); Audio2.fx('jump'); }
        if (b.jumps === 2 && b.vy > 1) { b.pose = 2; b.atkBox = { x: b.x - 6, y: b.y + 10, w: b.w + 12, h: b.h - 4 }; }
        if ((b.onGround || b.y + b.h >= b.floorY - 0.5) && b.vy >= 0 && b.tm < 76) { b.vx = 0; shake(3); FX.dust(b.cx, b.floorY, 6); bxGo(b, 'recover', 28); } else if (--b.tm <= 0) bxGo(b, 'recover', 20); break;
      case 'boltUp': b.pose = 3; if (--b.tm <= 0) { const a = Math.atan2(P.cy - b.cy, P.cx - b.cx); orb(b, b.cx - b.face * 10, b.y + 4, a, 3.6, '#ffd070', { r: 3 }); if (p2) { orb(b, b.cx, b.y + 4, a + 0.2, 3.4, '#ffd070', { r: 3 }); orb(b, b.cx, b.y + 4, a - 0.2, 3.4, '#ffd070', { r: 3 }); } Audio2.fx('shoot'); bxGo(b, 'recover', 24); } break;
      case 'burstUp': b.pose = 3; b.vx = 0; if (b.tm % 6 === 0) FX.ring(b.cx, b.cy, '#ffd070', 50 * (1 - b.tm / 34)); if (--b.tm <= 0) { FX.ring(b.cx, b.cy, '#ffe8a0', 56); Audio2.fx('boom', 0.6); shake(4); for (const p of bxLocals()) if (dist(p.cx, p.cy, b.cx, b.cy) < 56) p.hurt(b.dmg, b.cx); bxGo(b, 'recover', 34); } break;
      case 'stagger': b.pose = 0; b.vx = 0; if (--b.tm <= 0) bxGo(b, 'stalk', 20); break;
      case 'recover': b.pose = 0; b.vx *= 0.8; if (--b.tm <= 0) bxGo(b, 'stalk', p2 ? 24 : 36); break;
      default: bxGo(b, 'stalk', 30);
    }
  },
  back(b, ctx, cx, cy) { if (b.st === 'sweepUp') bxTele(ctx, [b.cx - 50, b.floorY - 12, 100, 12], cx, cy, b.tm); if (b.st === 'risingUp') bxTele(ctx, [b.x - 14, b.y - 40, b.w + 28, 50], cx, cy, b.tm);
    if (b.style === 'caster' && b.wardCd <= 0) { const x = Math.round(b.cx - cx), y = Math.round(b.cy - cy); for (let k = 0; k < 20; k++) { if ((k + (b.t >> 3)) % 4 === 0) continue; const a = k / 20 * 6.28; bxPx(ctx, Math.round(x + Math.cos(a) * 26), Math.round(y + Math.sin(a) * 26), 'rgba(255,220,140,0.6)'); } } }
};

// =====================================================================================================================
// 20. THE HUNGER BELOW: too big for the room. First only its two hands come up through the floor; each is its own
//     target, and when both are beaten it bows its head into reach. Then the fight in the open, as before. At the
//     last, the eclipse: the lights go out, and the dark itself bites. Pieces of the sun it ate fall; strike one to
//     light a circle of safety. It throws the old tricks at you: rings to jump, a pull to resist.
// =====================================================================================================================
function hungerHand(b, i) {
  return bxPart(b, { i, w: 30, h: 46, x: bxMid(b) + (i ? 60 : -90), y: b.floorY - 46, hp: Math.round(b.maxHp * 0.12), maxHpH: Math.round(b.maxHp * 0.12), u: 0, st: 'under', tm: 80 + i * 70, hand: 1,
    tick: q => { if (q.gone) { q.off = true; return; } const T = b.tgt(); q.off = q.u < 0.5 || b.st === 'intro'; if (q.flash > 0) q.flash--;
      switch (q.st) {
        case 'under': q.u = approach(q.u, 0, 0.08); if (T) q.x = approach(q.x, clamp(T.cx - 15, b.arenaL, b.arenaR - 30), 2.2); if (q.tm < 40 && q.tm % 4 === 0) FX.burst(q.cx + R.range(-10, 10), b.floorY - 2, '#3a1a4a', 2, { up: true });
          if (--q.tm <= 0) { q.st = 'burst'; q.tm = 10; Audio2.fx('crumble'); shake(5); } break;
        case 'burst': q.u = approach(q.u, 1, 0.12); for (const p of bxLocals()) if (overlap(p, q)) p.hurt(b.dmg, q.cx); if (--q.tm <= 0) { q.st = 'up'; q.tm = 80; } break;
        case 'up': q.u = 1; if (q.tm === 40 && R.chance(0.5)) { q.st = 'sweep'; q.tm = 70; q.dir = T && T.cx > q.cx ? 1 : -1; Audio2.fx('swing'); break; } if (--q.tm <= 0) { q.st = 'sink'; q.tm = 20; } break;
        case 'sweep': q.u = 0.7; q.x += q.dir * 3; if (q.x < b.arenaL - 10 || q.x > b.arenaR - 20) q.dir = -q.dir; for (const p of bxLocals()) if (overlap(p, { x: q.x, y: b.floorY - 20, w: q.w, h: 20 })) p.hurt(b.dmg, q.cx); if (--q.tm <= 0) { q.st = 'sink'; q.tm = 20; } break;
        case 'sink': q.u = approach(q.u, 0, 0.06); if (--q.tm <= 0) { q.st = 'under'; q.tm = R.int(90, 150); } break;
      }
      q.y = b.floorY - 46 * q.u; },
    hit: (q, d) => { q.hp -= d; q.flash = 6; Audio2.fx('hit', 0.6); FX.burst(q.cx, q.cy, '#7a3aa8', 5); b.hp = Math.max(Math.round(b.maxHp * 0.75), b.hp - Math.round(d * 0.4));
      if (q.hp <= 0) { q.gone = 1; q.u = 0; Audio2.fx('screech', 0.6); FX.burst(q.cx, b.floorY - 20, '#3a1a4a', 20); UI.pop('A HAND WITHERS'); if (b.hands.every(h => h.gone)) bxPhase(b); } },
    paint: (q, ctx, x, y) => { if (q.gone || q.u <= 0.02) return; const fy = Math.round(b.floorY - G.cam.y), hh = fy - y, fl = q.flash > 0;
      ctx.save(); ctx.beginPath(); ctx.rect(x - 10, y - 20, q.w + 20, hh + 20); ctx.clip();
      bxPx(ctx, x + 6, y + 18, OUTLINE, 18, 40); bxPx(ctx, x + 7, y + 18, fl ? '#ffffff' : '#1a0c22', 16, 40); bxPx(ctx, x + 7, y + 18, '#3a1a4a', 3, 40);
      bxPx(ctx, x + 2, y + 10, OUTLINE, 26, 12); bxPx(ctx, x + 3, y + 11, fl ? '#ffffff' : '#24122e', 24, 10);
      for (let k = 0; k < 4; k++) { const fx = x + 3 + k * 6, len = 10 + (k === 1 || k === 2 ? 3 : 0); bxPx(ctx, fx, y + 11 - len, OUTLINE, 5, len + 1); bxPx(ctx, fx + 1, y + 12 - len, fl ? '#ffffff' : '#24122e', 3, len - 1); bxPx(ctx, fx + 1, y + 9 - len, '#ff4a18', 3, 3); bxPx(ctx, fx + 2, y + 7 - len, '#ffd070', 1, 2); }
      for (let k = 0; k < 3; k++) bxPx(ctx, x + 9 + k * 4, y + 24 + k * 6, '#7a3aa8', 2, 1);
      ctx.restore(); const w = Math.round(q.w * Math.max(0, q.hp) / q.maxHpH); bxPx(ctx, x, y - 6, OUTLINE, q.w, 3); bxPx(ctx, x + 1, y - 5, '#c03040', Math.max(0, w - 2), 1); } });
}
function hungerShard(b) { // a piece of the eaten sun: it falls, and a blow lights it
  const x = R.range(b.arenaL + 20, b.arenaR - 20);
  return bxPart(b, { x: x - 5, y: 2 * TS, w: 10, h: 10, vy: 0, lit: 0, shard: 1,
    tick: q => { if (!q.landed) { q.vy = Math.min(q.vy + 0.15, 4); q.y += q.vy; if (q.y + q.h >= b.floorY) { q.y = b.floorY - q.h; q.landed = 1; Audio2.fx('crystal', 0.5); FX.burst(q.cx, q.cy, '#ffd070', 6); } }
      if (q.lit > 0) { q.lit--; if (q.lit === 0) q.dead = true; } else if (q.t > 900) q.dead = true; q.off = !q.landed || q.lit > 0; },
    hit: q => { q.lit = 620; Audio2.fx('select'); FX.ring(q.cx, q.cy, '#ffe8a0', 46); if (bxParts(b, 'shard').filter(s => s.lit > 0).length >= 2 && b.stunnedT <= 0 && b.phase >= 3 && !b.blindDone) { b.blindDone = 1; bxStun(b, 200, 'THE LIGHT BLINDS IT!'); } },
    glow: q => (q.lit > 0 ? { r: 64, color: '#ffe8a0', a: 0.95 } : { r: 18, color: '#ffd070', a: 0.6 }),
    paint: (q, ctx, x, y) => { const s = q.lit > 0; bxPx(ctx, x + 3, y, OUTLINE, 4, 10); bxPx(ctx, x, y + 3, OUTLINE, 10, 4); bxPx(ctx, x + 4, y + 1, s ? '#ffffff' : '#ffd070', 2, 8); bxPx(ctx, x + 1, y + 4, s ? '#ffffff' : '#ffb040', 8, 2);
      if (s) { const cx = x + 5, cy = y + 5, t = q.t; G.lateDraw.push(c2 => { for (let k = 0; k < 40; k++) { if ((k + (t >> 2)) % 5 === 0) continue; const a = k / 40 * 6.28; c2.fillStyle = 'rgba(255,232,160,0.55)'; c2.fillRect(Math.round(cx + Math.cos(a) * 44), Math.round(cy + Math.sin(a) * 44 * 0.6), 2, 1); } }); } } });
}
const hungerSafe = (b, p) => bxParts(b, 'shard').some(s => s.lit > 0 && Math.abs(s.cx - p.cx) < 44 && Math.abs(s.cy - p.cy) < 40);
BX[19] = {
  kind: 'demon', flying: 1, phaseAt: -1, phaseT: 120, hint: 'Beat its hands. In the dark, strike the fallen pieces of the sun.',
  setup(b) { b.under = 1; b.alpha = 0; b.eclipseCd = 1e9; b.hands = [hungerHand(b, 0), hungerHand(b, 1)]; b.y = b.floorY + 10; },
  mul(b) { return b.phase === 2 && b.st === 'bow' ? 1.5 : 1; },
  onHurt(b) { if (b.phase === 2 && b.hp < b.maxHp * 0.3) { b.phase = 3; b.atkBox = null; bxGo(b, 'eclipseIn', 90); UI.toast('It swallows the last light. Find the pieces of the sun.'); Audio2.fx('stinger'); b.bxDark = 0.95; b.shardT = 30; b.darkT = 260; } },
  phase2(b) { UI.toast('Its hands are broken. It rises.'); b.under = 0; b.bowNext = 1; },
  phaseAnim(b) { b.alpha = Math.min(1, (b.alpha || 0) + 0.02); b.y = approach(b.y, b.floorY - b.h - 4, 1.4); if (b.t % 5 === 0) FX.burst(b.cx + R.range(-20, 20), b.floorY, '#1a0c22', 4, { up: true }); if (b.t % 20 === 0) shake(3); },
  ai(b, P) {
    if (b.phase === 1) { b.vx = b.vy = 0; b.alpha = 0; b.under = 1; return; }
    if (b.bowNext) { b.bowNext = 0; b.alpha = 1; bxStun(b, 260, 'IT BOWS ITS HEAD!'); return; }
    if (b.phase === 2) { BOSS_AI.demon(b, P, b.spd); return; }
    // ---------- the eclipse ----------
    b.eclipseCd = 1e9; const mx = bxMid(b), topY = b.floorY - b.h - 70;
    if (--b.shardT <= 0) { b.shardT = 200; if (bxParts(b, 'shard').length < 4) hungerShard(b); }
    if (--b.darkT <= 0) { b.darkT = 300; b.biteT = 60; Audio2.fx('whisper'); if (!G._biteTold) { G._biteTold = 1; UI.toast('Stand in the light!'); } }
    if (b.biteT > 0) { b.biteT--; if (b.biteT % 10 < 5) G.lateDraw.push(c2 => { c2.fillStyle = 'rgba(80,0,20,0.25)'; c2.fillRect(0, 0, G.vw, 6); c2.fillRect(0, G.vh - 6, G.vw, 6); c2.fillRect(0, 0, 6, G.vh); c2.fillRect(G.vw - 6, 0, 6, G.vh); });
      if (b.biteT === 0) { shake(6); Audio2.fx('roar', 0.5); for (const p of bxLocals()) if (!hungerSafe(b, p)) { p.hurt(Math.round(b.dmg * 1.2), b.cx); FX.burst(p.cx, p.cy, '#3a1a4a', 10); } } }
    if (['burst', 'scythe', 'stream', 'hands', 'flood'].includes(b.st)) { BOSS_AI.demon(b, P, b.spd); if (b.st === 'idle') b.st = 'void'; return; }
    switch (b.st) {
      case 'eclipseIn': b.vx = (mx - b.cx) * 0.04; b.vy = (topY - b.y) * 0.05; b.pose = 4; if (--b.tm <= 0) bxGo(b, 'void', 40); break;
      case 'idle': case 'void': b.st = 'void'; b.pose = Math.floor(b.t / 9) % 4; b.vx = clamp((P.cx + Math.sin(b.t / 70) * 90 - b.cx) * 0.02, -1.6, 1.6); b.vy = ((topY + Math.sin(b.t / 40) * 10) - b.y) * 0.06; b.face = sign(P.cx - b.cx) || 1;
        if (--b.tm <= 0) { const a = b.pick(['rings', 'pull', 'burst', 'scythe', 'rings']); if (a === 'burst' || a === 'scythe') { b.st = a; b.tm = a === 'burst' ? 70 : 120; if (a === 'scythe') b.side = P.cx < mx ? 1 : -1; } else bxGo(b, a, a === 'pull' ? 120 : 70); } break;
      case 'rings': b.vx *= 0.9; b.vy *= 0.9; b.pose = 4; if (b.tm === 60 || b.tm === 36 || b.tm === 12) { const hi = b.tm === 36; bxFloorRing(b, b.cx - 10, -1, hi ? '#c090ff' : '#ff4a18', 2.6, hi); bxFloorRing(b, b.cx + 10, 1, hi ? '#c090ff' : '#ff4a18', 2.6, hi); Audio2.fx('boom', 0.4); } if (--b.tm <= 0) bxGo(b, 'void', 50); break;
      case 'pull': b.vx *= 0.9; b.vy = ((b.floorY - b.h - 20) - b.y) * 0.05; b.pose = 5; if (b.tm < 100) { for (const p of bxLocals()) moveBody(p, sign(b.cx - p.cx) * 1.05, 0); if (b.t % 3 === 0) FX.burst(b.cx + R.range(-120, 120), b.floorY - R.range(4, 60), '#7a3aa8', 1); }
        b.atkBox = { x: b.cx - 24, y: b.y + b.h - 30, w: 48, h: 34 }; if (b.tm % 20 === 0) Audio2.fx('whisper', 0.4); if (--b.tm <= 0) bxGo(b, 'void', 50); break;
      default: bxGo(b, 'void', 40);
    }
  }
};

// ---------- the Enemy Book: each boss's own attacks and weakness ----------
var BX_BOOK = {
  0: { atk: 'Flies into a rage, and lightning strikes down from the roof and up from the floor. Flickering lines show where: stand between them. Drags and smashes its hammer, and swings it up at anyone above.', beat: 'After a smash the hammer sticks in the floor. Hit the bell on its back then: it rings and stuns itself.' },
  1: { atk: 'Burrows and bursts up under you. Shoots its tongue at the wall. Breathes in hard, pulling you toward its mouth. Coughs up lanterns.', beat: 'Its hide is thick; its mouth is not. When it inhales, knock a lantern into its mouth to choke it.' },
  2: { atk: 'Drinks the hall lanterns dark, one by one. Sheds dust, throws feather fans and dives along a marked line.', beat: 'Hit her while she drinks to stop her. Relight all four lanterns and the light dazzles her.' },
  3: { atk: 'Fades into the dark, snaps a twig, then charges low across the hall. Sets snares. Later it pounces and throws skulls.', beat: 'Make it charge a wall: it sticks fast. Three rams break its antlers.' },
  4: { atk: 'Three ghosts sing for her: the low voice rolls rings along the floor, the middle one sends a note that follows you, the high one drops ice.', beat: 'Her veil holds while any ghost sings. Strike each ghost to silence it. All three silent at once and she falls.' },
  5: { atk: 'Frozen in place: sweeps its hammer, sends ice spikes along the floor, breaks holes in the ice, bursts frost at anyone close. Later it slides and cannot stop.', beat: 'Its back is cracked: get behind it. When it slides, stand behind an ice pillar or a hole.' },
  6: { atk: 'Stomps rings along the floor, sweeps its arm, lobs cinders. When white-hot it vents a jet of fire straight ahead.', beat: 'Cold brick shrugs off blows. Hit the bellows to heat it. After it vents, its door hangs open: strike the core.' },
  7: { atk: 'Hangs from the ceiling, drops on a thread to bite, spits fire and spins web strands she later sets alight. Later the whole floor burns.', beat: 'Cut her thread while she hangs and she falls on her back. When the floor burns, get up on the web.' },
  8: { atk: 'From her braziers she beats a wind that pushes you into the burning ends of the hall, and throws feather knives that flare up later. Later she walks, trailing fire.', beat: 'Hit the base of the brazier she stands on. Three blows topple it, and she falls with it.' },
  9: { atk: 'Hides among straw scarecrows and reaps with its scythe when you come close. Later it walks, and roots burst up where you stood a moment ago.', beat: 'Only the real one turns its head to follow you, and its light flickers. The straw ones burst into crows. Later, keep moving.' },
  10: { atk: 'Its root creeps across the floor and bristles with thorns. It drops rotten fruit that rolls and bursts, and bites anyone near its mouth.', beat: 'A glow runs along the root. Strike a knot just as the glow passes through it and the stump gasps open. Cut the tip to push the root back.' },
  11: { atk: 'Lunges with his sword, brings it down overhead, bashes with his shield. Later he lashes a long thorn whip.', beat: 'His shield blocks the front and bites back. Hit him from above or behind, after his lunge, or strike a lantern on his tree: he turns his back to relight it. Parry his blows.' },
  12: { atk: 'Dives and pecks. Its blizzard freezes anyone in the open. It lands to feed on the frozen bodies. Later it snatches a player and carries them off.', beat: 'Hide behind the ice in a blizzard. Break the ice to stop it healing. Mash jump or attack to break free.' },
  13: { atk: 'Slow stomps crack the ice; it grabs and breathes frost on the floor. Later it curls into a boulder and rolls.', beat: 'Break the cracked ice into holes, then stand where it has to cross. It falls through to the waist. Three walls leave the boulder dizzy.' },
  14: { atk: 'Unseen, she stabs ice up from the floor, throws webs that hold you, and lunges. Later there are three of her.', beat: 'Watch the mirrors on the wall and the frost her feet leave. A hit shows her. Later only the real one casts a shadow.' },
  15: { atk: 'From his throne he turns parts of the floor to lava and fires slow embers. Later he stands, cleaves with a great sword and leaves fire behind.', beat: 'The throne shields him. Hit both heat vents while they glow and it throws him out. Mind the vents when they hiss.' },
  16: { atk: 'Swings the length of the hall, low enough to sweep the floor. Imps feed it coal. When hot it rises and tolls the Knell across the whole room. Its clapper fights on afterwards.', beat: 'Cut the three chains as it swings low. When it tolls, stand right beneath it. Kill the imps before they reach it.' },
  17: { atk: 'Sings a tune on four bells, then throws embers, floor rings and falling fire. Later she attacks while you play.', beat: 'Strike the bells in the order she sang them and her veil tears. A wrong bell spits fire. Later, play the tune backwards.' },
  18: { atk: 'Uses your moves: the swing, the dash, the double jump, the lantern burst and the ember bolt. Later he puts your lantern out.', beat: 'He learns how you fight and answers it: change your style. Every hit on him in the dark gives you glow back.' },
  19: { atk: 'First only its hands come up through the floor. Then claws, rings of fire, streams, the dark wave and the scythe. At the last it eats the light, and the dark itself bites.', beat: 'Beat both hands and it bows its head. In the dark, strike the fallen pieces of the sun and stand in their light. Two lit at once blind it.' }
};
