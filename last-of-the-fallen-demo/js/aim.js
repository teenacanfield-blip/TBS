// ===== Aimed abilities: hold up or down while you cast to fire that way =====
// Ember Bolt and Thorn Lash go straight up or straight down instead of to the side. With nothing held they fly forward as before.
'use strict';
function castAim(p) { if (!p || p.remote) return 0; return p.held('up') ? -1 : p.held('down') ? 1 : 0; }
function aimedLash(p, aim) {
  const c = p.char, ab = abOf(c, 'thorn_lash'), A = abPath(c, 'thorn_lash', 'a'), B = abPath(c, 'thorn_lash', 'b'), M3 = ab.r >= 3, M = p.skillMul ? p.skillMul() : 1, mig = p.stat('mig');
  p.hitSet.clear(); const hb = { x: Math.round(p.cx - 7), y: aim < 0 ? p.y - 86 : p.y + p.h - 4, w: 14, h: 86 }, d = Math.round((5 + Math.round(mig * 1.3)) * M);
  p.applyHits(hb, d, aim < 0 ? 'up' : 'down', { skill: true });
  FX.add({ rect: true, x: hb.x + 5, y: hb.y, w: 3, h: hb.h, color: '#90e070', life: 10, vx: 0, vy: 0 });
  for (let i = 0; i < 8; i++) FX.add({ x: hb.x + 6, y: hb.y + R.range(0, hb.h), vx: R.range(-1, 1), vy: 0, color: '#c8ff90', life: 14, drag: 0.9 });
  Audio2.fx('swing', 1.3);
  const hits = [...p.hitSet].filter(e => G.enemies.includes(e));
  if (A && hits.length) chainFrom(p, hits[0], M3 ? 4 : 2, 72, Math.round(d * 0.8), { exclude: hits, stun: M3 ? 30 : 0, col: '#b8ff90' });
  if (B) for (const e of hits) { stunE(e, 90); zap(p.cx, p.cy, e.cx, e.cy, '#70c050'); if (!e.isBoss) { e.vx = 0; e.vy = (sign(p.cy - e.cy) || 1) * 3; } if (M3) vulnE(e, 1.3, 240); }
}
{ const o = castAbility; castAbility = function (p, sk, cost) {
  const aim = (sk === 'ember_bolt' || sk === 'thorn_lash') ? castAim(p) : 0;
  if (!aim) return o.apply(this, arguments);
  if (sk === 'thorn_lash') return aimedLash(p, aim);
  const n0 = G.shots.length, r = o.apply(this, arguments);
  for (let k = n0; k < G.shots.length; k++) { const s = G.shots[k]; if (s.owner !== p) continue; // turn the bolt (and its fan) a quarter turn
    const f = s.vx * p.face, l = s.vy; s.vx = l; s.vy = aim * f; s.x = p.cx; s.y = aim < 0 ? p.y - 2 : p.cy + 4; }
  return r;
}; }
