// ===== Day and night: a clock that turns while you play, a sun by day and a moon by night in the corner of the sky,
//       waking up to a bright morning =====
'use strict';

// ---------- the clock: one whole day and night is 12 minutes of play ----------
const NIGHT_WAKE = 0.8, DAY_FRAMES = 12 * 60 * 60, DAWN = 0.25, DUSK = 0.75, WAKE_TIME = 0.27; // 6 minutes of day, then 6 minutes of night
const tod = () => { const s = G.save; if (!s) return 0.4; if (!(s.tod >= 0 && s.tod < 1)) s.tod = 0.35; return s.tod; };
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
function dayK() { const t = tod(); return smooth(DAWN - 0.03, DAWN + 0.05, t) * (1 - smooth(DUSK - 0.04, DUSK + 0.04, t)); } // 0 at night, 1 in full day
const isNight = () => dayK() < 0.3;
function outdoorRoom(r) { return !!(r && r.style !== 'house' && (r.kind === 'village' || r.kind === 'wilds' || (r.levelType && LEVEL_TYPES[r.levelType] && LEVEL_TYPES[r.levelType].outdoor))); }
{ const o = tick; tick = function () { o.apply(this, arguments); if (G.state === 'play' && G.save && !UI.blocking()) G.save.tod = (tod() + 1 / DAY_FRAMES) % 1; }; }

// you always wake to a bright morning
{ const o = homeWake; homeWake = function () { const r = o.apply(this, arguments); G._wokeNight = G._wakeAt === 'night'; if (G.save) G.save.tod = G._wokeNight ? NIGHT_WAKE : WAKE_TIME; G._wakeAt = null; return r; }; }
{ const o = homeMorning; homeMorning = function () { if (!G._wokeNight) return o.apply(this, arguments); const b = UI.banner; UI.banner = (t, s) => b.call(UI, 'Good evening', s + ' The moon is out.'); try { return o.apply(this, arguments); } finally { UI.banner = b; G._wokeNight = false; } }; }
// the home's last refresh after waking happens after the fade, so the window is already bright when you look up
// (house windows are repainted whenever day turns to night or back, see below)

// ---------- the sky outdoors: blue by day ----------
let daySkyCache = null;
{ const o = drawSky; drawSky = function (ctx) {
  const r = G.room;
  o.apply(this, arguments); if (!outdoorRoom(r)) return;
  const k = dayK(); if (k <= 0.01) return;
  if (!daySkyCache || daySkyCache.w !== G.vw || daySkyCache.h !== G.vh) { const m = makeCanvas(G.vw, G.vh), g = m.x.createLinearGradient(0, 0, 0, G.vh); g.addColorStop(0, '#4f8fd6'); g.addColorStop(0.6, '#8fc0ea'); g.addColorStop(1, '#d4e8f2'); m.x.fillStyle = g; m.x.fillRect(0, 0, G.vw, G.vh);
    m.x.fillStyle = 'rgba(255,255,255,0.75)'; for (const [cx, cy, w] of [[60, 40, 46], [190, 24, 30], [300, 52, 54], [420, 30, 36]]) { m.x.fillRect(cx, cy, w, 6); m.x.fillRect(cx + 6, cy - 4, w - 16, 4); m.x.fillRect(cx + 4, cy + 6, w - 10, 3); }
    daySkyCache = { w: G.vw, h: G.vh, c: m.c }; }
  ctx.globalAlpha = k; ctx.drawImage(daySkyCache.c, 0, 0); ctx.globalAlpha = 1;
}; }
// daylight: the world is lit by the sun rather than only by lanterns
const DAY_AMB = [196, 192, 178];
{ const o = drawLighting; drawLighting = function (ctx) {
  const r = G.room; if (!r) return o.apply(this, arguments);
  const moon = false, k = outdoorRoom(r) ? dayK() * 0.92 : 0;
  if (k <= 0.01) { o.apply(this, arguments); return drawSunMoon(ctx); }
  const REG = REGIONS[r.region], A = REG.ambient, kk = Math.max(0.05, r.ambient * (1 - G.darken)) * 1.6, tgt = moon ? [170, 178, 200] : DAY_AMB;
  REG.ambient = A.map((v, i) => lerp(v, tgt[i] / kk, k));
  try { o.apply(this, arguments); } finally { REG.ambient = A; }
  drawSunMoon(ctx);
}; }

// ---------- the sun and the moon, in the top right corner of the sky ----------
let sunArt = null, moonArt = null;
function sunSprite() {
  if (sunArt) return sunArt; const m = makeCanvas(40, 40), x = m.x, g = x.createRadialGradient(20, 20, 4, 20, 20, 20); g.addColorStop(0, 'rgba(255,240,170,0.9)'); g.addColorStop(0.45, 'rgba(255,220,120,0.35)'); g.addColorStop(1, 'rgba(255,220,120,0)');
  x.fillStyle = g; x.fillRect(0, 0, 40, 40);
  const P = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  P('#ffd860', 14, 11, 12, 18); P('#ffd860', 11, 14, 18, 12); P('#ffd860', 12, 12, 16, 16); P('#fff2b0', 15, 13, 8, 12); P('#fff2b0', 13, 15, 12, 8); P('#fffbe6', 16, 15, 4, 4);
  return (sunArt = m.c);
}
function moonSprite() {
  if (moonArt) return moonArt; const m = makeCanvas(40, 40), x = m.x, g = x.createRadialGradient(20, 20, 4, 20, 20, 20); g.addColorStop(0, 'rgba(210,220,255,0.55)'); g.addColorStop(0.5, 'rgba(190,200,255,0.18)'); g.addColorStop(1, 'rgba(190,200,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 40, 40);
  const P = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  P('#e8ecf4', 15, 11, 10, 18); P('#e8ecf4', 12, 14, 16, 12); P('#e8ecf4', 13, 12, 14, 16);
  P('#c4cad8', 16, 15, 3, 3); P('#c4cad8', 21, 21, 4, 3); P('#c4cad8', 15, 23, 2, 2); P('#d2d8e4', 22, 14, 2, 2); // craters
  P('#f8faff', 14, 13, 2, 3); P('#9aa2b8', 26, 16, 1, 9); P('#9aa2b8', 24, 26, 3, 1); // light on the left, shade on the right
  return (moonArt = m.c);
}
function sunMoonPos() { return { x: G.vw - 46, y: 10 }; }
function drawSunMoon(ctx) {
  const r = G.room; if (!outdoorRoom(r)) return; const k = dayK(), p = sunMoonPos(), t = tod();
  // they rise and sink a little through the day and the night, but always stay in the corner
  const arc = (v) => Math.round(Math.sin(clamp(v, 0, 1) * Math.PI) * -6 + 6);
  if (k > 0.02) { ctx.globalAlpha = k; ctx.drawImage(sunSprite(), p.x, p.y + arc((t - DAWN) / (DUSK - DAWN))); }
  if (k < 0.98) { ctx.globalAlpha = 1 - k; ctx.drawImage(moonSprite(), p.x, p.y + arc(((t - DUSK + 1) % 1) / (1 - DUSK + DAWN))); }
  ctx.globalAlpha = 1;
}

// ---------- house windows: sunny by day ----------
function paintDayWindow(x, wx, wy) {
  const g = x.createLinearGradient(0, wy, 0, wy + 38); g.addColorStop(0, '#5a96d8'); g.addColorStop(1, '#bcdcf0'); x.fillStyle = g; x.fillRect(wx, wy, 32, 38);
  x.fillStyle = '#ffe890'; x.fillRect(wx + 20, wy + 5, 6, 6); x.fillStyle = '#fff6c8'; x.fillRect(wx + 21, wy + 6, 3, 3);
  x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(wx + 3, wy + 10, 10, 2); x.fillRect(wx + 5, wy + 8, 6, 2);
  x.fillStyle = '#3e6a34'; for (let k = 0; k < 32; k += 4) x.fillRect(wx + k, wy + 30 - (k * 7 % 9), 4, 10); x.fillStyle = '#2e5428'; x.fillRect(wx, wy + 34, 32, 4);
  x.fillStyle = '#24160c'; x.fillRect(wx + 15, wy, 2, 38); x.fillRect(wx, wy + 18, 32, 2);
}
{ const o = renderHouseWall; renderHouseWall = function (room) {
  const c = o.apply(this, arguments); room._sunny = !isNight();
  if (room._sunny) { const x = c.getContext('2d'), W = room.w * TS;
    if (!(room.myshop && !shopOpen())) paintDayWindow(x, 80, 78);
    if ((room.home || room.myshop) && room.w > 26) paintDayWindow(x, W - 120, 78); }
  return c;
}; }
{ const o = loadRoom; loadRoom = function (id) {
  const r = o.apply(this, arguments), room = G.room;
  if (room && room.style === 'house' && room.tileCanvas && room._sunny !== !isNight()) room.backCanvas = renderHouseWall(room);
  return r;
}; }

// ===== the moon, the Moon Armor and Mirelle's chimney were taken out of the game =====
// old saves: Moon Armor pieces are taken out of bags (the stash drops them by itself), and anyone left on the moon wakes in the village
{ const o = ensureGear; ensureGear = function (c) {
  if (c && Array.isArray(c.bag) && c.bag.some(g => g && !ARMOR[g.b])) c.bag = c.bag.filter(g => g && ARMOR[g.b]);
  return o.apply(this, arguments);
}; }
{ const o = migrate; migrate = function (s) {
  const r = o.apply(this, arguments);
  if (s.room === 'moon0') s.room = 'v0';
  if (s.checkpoint && s.checkpoint.room === 'moon0') s.checkpoint = s.cpBeforeMoon || { room: 'v0', at: 'start' };
  if (s.resume && s.resume.room === 'moon0') s.resume = null;
  s.cpBeforeMoon = null;
  const sh = s.home && s.home.shop; if (sh && Array.isArray(sh.stands)) sh.stands = sh.stands.map(g => g && !g.cons && !ARMOR[g.b] ? null : g);
  return r;
}; }
