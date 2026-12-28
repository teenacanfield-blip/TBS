// ===== Dread: boss darkness, whispers, watching eyes, heartbeat, ash dissolve (12+ atmosphere) =====
'use strict';
const WHISPERS = ['stay with us', 'you fell too', 'you should not be here', 'we were lamplighters once', 'it is so cold here',
  'do not look behind you', 'we remember your name', 'one more step', 'the dark is kinder', 'we can hear you breathing',
  'last of us', 'come down', 'it hurts less here', 'we waited for you'];
G.whispers = []; G.bgEyes = []; G.corpse = null; G.dread = 0;

function updateDread() {
  const b = G.boss, r = G.room;
  if (b && !b.dead) {
    const tgt = b.st === 'intro' ? 0.5 : b.phase > 1 ? 0.4 : 0.28; // the arena dims a little; your lantern never goes out
    G.darken = approach(G.darken, tgt, b.st === 'intro' ? 0.012 : 0.006);
  } else if (!G.corpse) G.darken = approach(G.darken, 0, 0.008);
  G.dread = approach(G.dread, b && !b.dead && b.phase > 1 ? 1 : 0, 0.02);
  // heartbeat when hurt
  const low = G.players.some(p => !p.remote && !p.downed && p.hp < p.maxHp() * 0.3);
  if (low && G.frame % 54 === 0) Audio2.fx('heartbeat', 0.7);
  // whispers: often during boss fights, rarely in dungeons
  const inFight = b && !b.dead && b.st !== 'intro';
  const chance = inFight ? 1 / 380 : (r.kind === 'dungeon' ? 1 / 4200 : 0);
  if (chance && R.next() < chance && G.whispers.length < 2) {
    G.whispers.push({ text: R.pick(WHISPERS), x: R.range(40, G.vw - 40), y: R.range(40, G.vh - 70), t: 0, life: 170 });
    Audio2.fx('whisper', inFight ? 1 : 0.6);
  }
  for (const w of G.whispers) w.t++; G.whispers = G.whispers.filter(w => w.t < w.life);
  // eyes watching from the dark
  if ((r.kind === 'dungeon' || r.kind === 'boss') && G.bgEyes.length < 3 && R.next() < 1 / 260) {
    const x = G.cam.x + R.range(20, G.vw - 20), y = G.cam.y + R.range(30, G.vh - 50);
    const far = G.players.every(p => dist(p.cx, p.cy, x, y) > 150);
    if (far && tileAt(Math.floor(x / TS), Math.floor(y / TS)) === T_AIR && tileAt(Math.floor((x + 4) / TS), Math.floor(y / TS)) === T_AIR)
      G.bgEyes.push({ x, y, t: 0, life: R.int(160, 320), red: R.chance(0.4), gap: R.int(3, 5) });
  }
  for (const e of G.bgEyes) { e.t++; if (G.players.some(p => dist(p.cx, p.cy, e.x, e.y) < 90) && e.life - e.t > 8) e.life = e.t + 8; }
  G.bgEyes = G.bgEyes.filter(e => e.t < e.life);
  // boss corpse dissolving into ash
  if (G.corpse) {
    const C = G.corpse; C.t++;
    if (C.t === 1) Audio2.fx('dissolve');
    if (C.t % 2 === 0) { const b2 = C.b; FX.add({ x: b2.cx + R.range(-b2.w / 2, b2.w / 2), y: b2.cy + R.range(-b2.h / 2, b2.h / 2), vx: R.range(-0.3, 0.3), vy: R.range(-1, -0.3), color: R.chance(0.7) ? '#1a1420' : '#6a5a6a', life: R.int(40, 80), drag: 0.99, size: R.chance(0.3) ? 2 : 1 }); }
    if (C.t === 60) { G.whispers.push({ text: R.pick(['...thank you...', '...free...', '...the light... warm...', '...remember us...']), x: G.vw / 2 + R.range(-60, 60), y: G.vh * 0.32, t: 0, life: 200, soft: true }); Audio2.fx('whisper', 1.2); }
    if (C.t > 180) G.corpse = null;
  }
}
function drawBgEyes(ctx, cx, cy) {
  for (const e of G.bgEyes) {
    const k = e.t / e.life, open = e.t < 10 ? e.t / 10 : e.t > e.life - 8 ? (e.life - e.t) / 8 : 1;
    const blink = (e.t % 120) > 112; if (blink || open <= 0.2) continue;
    const x = Math.round(e.x - cx), y = Math.round(e.y - cy);
    ctx.globalAlpha = 0.85 * open; ctx.fillStyle = e.red ? '#ff3040' : '#e8dcc0';
    ctx.fillRect(x, y, 2, 1); ctx.fillRect(x + e.gap + 2, y, 2, 1);
    ctx.globalAlpha = 0.25 * open; ctx.fillRect(x - 1, y, 4, 1); ctx.fillRect(x + e.gap + 1, y, 4, 1);
  }
  ctx.globalAlpha = 1;
}
let dreadVig = null;
function drawDreadOverlay(ctx) {
  if (G.dread > 0.01) {
    if (!dreadVig || dreadVig.w !== G.vw || dreadVig.h !== G.vh) { const m = makeCanvas(G.vw, G.vh), g = m.x.createRadialGradient(G.vw / 2, G.vh / 2, G.vh * 0.3, G.vw / 2, G.vh / 2, G.vw * 0.62); g.addColorStop(0, 'rgba(120,0,16,0)'); g.addColorStop(1, 'rgba(120,0,16,1)'); m.x.fillStyle = g; m.x.fillRect(0, 0, G.vw, G.vh); dreadVig = { c: m.c, w: G.vw, h: G.vh }; }
    ctx.globalAlpha = G.dread * (0.22 + Math.sin(G.frame / 14) * 0.1); ctx.drawImage(dreadVig.c, 0, 0); ctx.globalAlpha = 1;
  }
  for (const w of G.whispers) {
    const a = Math.sin(Math.PI * w.t / w.life) * (w.soft ? 0.8 : 0.5); const j = w.soft || G.frame % 5 ? 0 : R.int(-1, 1);
    drawText(ctx, w.text, Math.round(w.x) + j, Math.round(w.y - w.t * 0.05), w.soft ? '#d8ccb8' : '#a8343e', { align: 'center', alpha: a });
  }
}
function drawCorpse(ctx, cx, cy) {
  const C = G.corpse; if (!C) return; const b = C.b, art = bossPose(b.kind, b.region, b.pose, b.phase);
  if (!C.src) {
    C.src = art.c.getContext('2d').getImageData(0, 0, art.w, art.h); C.buf = makeCanvas(art.w, art.h); C.noise = new Float32Array(art.w * art.h);
    for (let i = 0; i < C.noise.length; i++) { const y = (i / art.w) | 0; C.noise[i] = R.next() * 0.6 + (1 - y / art.h) * 0.4; }
    C.flipped = b.face > 0 && !b.flying; C.pos = b.artPos(0, 0, art);
  }
  const k = clamp((C.t - 20) / 150, 0, 1), out = C.buf.x.createImageData(art.w, art.h), s = C.src.data, d = out.data;
  for (let i = 0; i < C.noise.length; i++) { if (C.noise[i] < k) continue; const j = i * 4; const tint = C.t < 20 ? 1 : 0.55; d[j] = s[j] * tint; d[j + 1] = s[j + 1] * tint * 0.9; d[j + 2] = s[j + 2] * tint; d[j + 3] = s[j + 3]; }
  C.buf.x.putImageData(out, 0, 0);
  const x = C.pos.x - cx, y = C.pos.y - cy;
  ctx.save(); if (C.flipped) { ctx.translate(x * 2 + art.w, 0); ctx.scale(-1, 1); } ctx.drawImage(C.buf.c, x, y); ctx.restore();
  const open = Math.max(0, art.eyes.length - Math.floor(C.t / 8));
  G.lateDraw.push(c2 => drawBossEyes(c2, art, x, y, C.flipped, x + art.w / 2, y + art.h, G.frame, open, 1 - k));
}
