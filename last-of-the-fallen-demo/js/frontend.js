// ===== Console-style front end: studio splash, rating screen, button prompts, achievements, save icon =====
'use strict';
const STUDIO = 'Thirstybearstudios';

// ---------- controller / keyboard glyphs ----------
const PAD_GLYPH = { A: '#4caf50', B: '#e0453a', X: '#2f86e0', Y: '#e8b923' };
function usingPad() { return String(Input.lastDevice || '').startsWith('pad'); }
// draws one button glyph; returns its width
function drawGlyph(ctx, name, x, y) {
  x = Math.round(x); y = Math.round(y);
  if (PAD_GLYPH[name]) { // round face button with its letter, like a controller
    ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.arc(x + 5.5, y + 4.5, 5.6, 0, 7); ctx.fill(); /* circle and letter share the same middle pixel */
    ctx.fillStyle = PAD_GLYPH[name]; ctx.beginPath(); ctx.arc(x + 5.5, y + 4.5, 4.6, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + 4, y, 3, 1);
    drawText(ctx, name, x + 6 - Math.round(textWidth(name) / 2), y + 1, '#ffffff'); return 11;
  }
  if (name === 'Menu' || name === 'View') { // small rounded system buttons
    ctx.fillStyle = OUTLINE; ctx.fillRect(x, y - 1, 11, 11); ctx.fillStyle = '#3a3a44'; ctx.fillRect(x + 1, y, 9, 9); ctx.fillStyle = '#e8e8f0';
    if (name === 'Menu') { ctx.fillRect(x + 3, y + 2, 5, 1); ctx.fillRect(x + 3, y + 4, 5, 1); ctx.fillRect(x + 3, y + 6, 5, 1); } else { ctx.fillRect(x + 2, y + 2, 4, 3); ctx.fillStyle = '#9a9aa4'; ctx.fillRect(x + 5, y + 4, 4, 3); }
    return 11;
  }
  // shoulder / trigger tabs and keyboard keys: a keycap with the label
  const pad = /^(LB|RB|LT|RT)$/.test(name), w = textWidth(name) + 6;
  ctx.fillStyle = OUTLINE; ctx.fillRect(x, y - 1, w, 11);
  ctx.fillStyle = pad ? '#3a3a44' : '#d8d0bc'; ctx.fillRect(x + 1, y, w - 2, 9); ctx.fillStyle = pad ? '#55555f' : '#f4eedc'; ctx.fillRect(x + 1, y, w - 2, 1);
  if (!pad) { ctx.fillStyle = '#a89c84'; ctx.fillRect(x + 1, y + 8, w - 2, 1); }
  drawText(ctx, name, x + 3, y + 1, pad ? '#ffffff' : '#2a2418'); return w;
}
// "A/Enter: select   B/Esc: back" -> glyphs for whatever the player is holding
function drawHint(ctx, text, x, y, align = 'right', alpha = 1) {
  const segs = String(text).split(/\s{2,}/).filter(Boolean).map(s => {
    const m = s.match(/^([^:]+):\s*(.*)$/); if (!m) return { plain: s };
    const keys = m[1].replace(/\s*\/\s*/g, '/').trim(), parts = keys.split('/');
    if (parts.length < 2 || !/^(A|B|X|Y|LB|RB|LT|RT|Menu|View|Start)$/.test(parts[0])) return { plain: s };
    return { pad: parts[0] === 'Start' ? 'Menu' : parts[0], key: parts.slice(1).join('/'), act: m[2] };
  });
  const pad = usingPad(), wOf = s => s.plain ? textWidth(s.plain) : (pad ? (PAD_GLYPH[s.pad] || s.pad === 'Menu' || s.pad === 'View' ? 11 : textWidth(s.pad) + 6) : textWidth(s.key) + 6) + 3 + textWidth(s.act);
  const gap = 10, total = segs.reduce((a, s) => a + wOf(s), 0) + gap * (segs.length - 1);
  let px = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
  const pa = ctx.globalAlpha; ctx.globalAlpha = pa * alpha;
  for (const s of segs) {
    if (s.plain) drawText(ctx, s.plain, px, y + 1, C_DIM, { outline: OUTLINE });
    else { const gw = drawGlyph(ctx, pad ? s.pad : s.key, px, y); drawText(ctx, s.act, px + gw + 3, y + 1, C_TXT, { outline: OUTLINE }); }
    px += wOf(s) + gap;
  }
  ctx.globalAlpha = pa;
}

// ---------- studio mark: the Thirsty Bear logo from thirstybearstudios.com (a 16x16 bear with its drink) ----------
let bearArt = null, wordArt = null;
function bearLogo() {
  if (bearArt) return bearArt; const c = document.createElement('canvas'); c.width = 16; c.height = 16; const x = c.getContext('2d');
  [[2, 2, 3, 3, '#5c3b21'], [11, 2, 3, 3, '#5c3b21'], [3, 3, 10, 10, '#96663f'], [2, 5, 12, 6, '#96663f'], [5, 6, 2, 2, '#241a12'], [9, 6, 2, 2, '#241a12'], [5, 9, 6, 4, '#d7b189'], [7, 9, 2, 2, '#241a12'], [11, 7, 5, 8, '#7ce6ff'], [11, 7, 5, 2, '#c9f6ff']].forEach(([a, b, w, h, col]) => { x.fillStyle = col; x.fillRect(a, b, w, h); });
  bearArt = c; return c;
}
// the splash animation: between frames 70 and 160 the bear lifts its cup, drinks, and puts it back.
// Before and after that it is exactly the logo above.
function bearDrinkFrame(t) {
  if (t < 70 || t >= 160) return null;
  const c = bearDrinkFrame.c || (bearDrinkFrame.c = document.createElement('canvas')); c.width = 20; c.height = 18; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  // 70-90 lift, 90-135 drink, 135-155 lower, 155-160 settle
  const up = t < 90 ? ease((t - 70) / 20) : t < 135 ? 1 : t < 155 ? 1 - ease((t - 135) / 20) : 0;
  const drinkK = clamp((t - 92) / 40, 0, 1), level = t < 137 ? 1 - 0.75 * drinkK : 0.25 + 0.75 * clamp((t - 137) / 20, 0, 1); // drained while drinking, then it fills back up as it is set down, ready for the logo
  const gulp = t >= 95 && t < 133 && (t - 95) % 12 < 3 ? 1 : 0; // the head dips a pixel at each swallow
  const R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b + gulp, w, h); };
  [[2, 2, 3, 3, '#5c3b21'], [11, 2, 3, 3, '#5c3b21'], [3, 3, 10, 10, '#96663f'], [2, 5, 12, 6, '#96663f'], [5, 9, 6, 4, '#d7b189'], [7, 9, 2, 2, '#241a12']].forEach(r => R(...r));
  if (up > 0.6) { R(5, 7, 2, 1, '#241a12'); R(9, 7, 2, 1, '#241a12'); } else { R(5, 6, 2, 2, '#241a12'); R(9, 6, 2, 2, '#241a12'); } // eyes shut while it drinks
  // the cup in three clean poses (upright, tilted 45 degrees, level at the muzzle) so the pixels stay crisp
  const pose = up < 0.4 ? 0 : 1, ang = [0, -Math.PI / 4][pose], co = Math.cos(ang), si = Math.sin(ang);
  const [ox, oy0] = [[11, 7 - Math.round(up * 3)], [9, 11]][pose], oy = oy0 + gulp;
  const rows = Math.round(8 * level), cols = Math.max(1, Math.round(5 * level));
  const cupCol = (lx, ly) => { // local cup pixel: 5 wide, 8 tall, rim along the top
    if (lx < 0 || lx >= 5 || ly < 0 || ly >= 8) return null;
    if (rows >= 8) return ly < 2 && pose === 0 ? '#c9f6ff' : '#7ce6ff';
    const wet = pose === 2 ? lx < cols : ly >= 8 - rows, surf = pose === 2 ? lx === cols - 1 : ly === 8 - rows; // lying level, the water sits along the low side
    return wet ? (surf ? '#c9f6ff' : '#7ce6ff') : (pose === 2 ? lx === 4 : lx === 0) ? '#5c8c9a' : '#2c4a56';
  };
  for (let py = 0; py < 18; py++) for (let px = 0; px < 20; px++) {
    const dx = px + 0.5 - ox, dy = py + 0.5 - oy, lx = Math.floor(dx * co + dy * si + 1e-6), ly = Math.floor(-dx * si + dy * co + 1e-6), col = cupCol(lx, ly);
    if (col) { x.fillStyle = col; x.fillRect(px, py, 1, 1); }
  }
  return c;
}
// the site's pixel wordmark: THIRSTY BEAR, with STUDIOS beneath in the site's green
const TB_GLYPH = { S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'], U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'], I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'], O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'] };
function studioWordmark() {
  if (wordArt) return wordArt; const c = document.createElement('canvas'); c.width = 71; c.height = 16; const x = c.getContext('2d');
  x.fillStyle = '#e8edf6'; '0,0 1,0 2,0 3,0 4,0 2,1 2,2 2,3 2,4 2,5 2,6 6,0 10,0 6,1 10,1 6,2 10,2 6,3 7,3 8,3 9,3 10,3 6,4 10,4 6,5 10,5 6,6 10,6 12,0 13,0 14,0 15,0 16,0 14,1 14,2 14,3 14,4 14,5 12,6 13,6 14,6 15,6 16,6 18,0 19,0 20,0 21,0 18,1 22,1 18,2 22,2 18,3 19,3 20,3 21,3 18,4 20,4 18,5 21,5 18,6 22,6 25,0 26,0 27,0 28,0 24,1 24,2 25,3 26,3 27,3 28,4 28,5 24,6 25,6 26,6 27,6 30,0 31,0 32,0 33,0 34,0 32,1 32,2 32,3 32,4 32,5 32,6 36,0 40,0 36,1 40,1 37,2 39,2 38,3 38,4 38,5 38,6 48,0 49,0 50,0 51,0 48,1 52,1 48,2 52,2 48,3 49,3 50,3 51,3 48,4 52,4 48,5 52,5 48,6 49,6 50,6 51,6 54,0 55,0 56,0 57,0 58,0 54,1 54,2 54,3 55,3 56,3 57,3 54,4 54,5 54,6 55,6 56,6 57,6 58,6 61,0 62,0 63,0 60,1 64,1 60,2 64,2 60,3 61,3 62,3 63,3 64,3 60,4 64,4 60,5 64,5 60,6 64,6 66,0 67,0 68,0 69,0 66,1 70,1 66,2 70,2 66,3 67,3 68,3 69,3 66,4 68,4 66,5 69,5 66,6 70,6'.split(' ').forEach(p => { const [a, b] = p.split(',').map(Number); x.fillRect(a, b, 1, 1); });
  x.fillStyle = '#5ce08a'; const word = 'STUDIOS', x0 = Math.floor((71 - (word.length * 6 - 1)) / 2);
  [...word].forEach((ch, i) => TB_GLYPH[ch].forEach((row, r) => [...row].forEach((v, k) => { if (v === '#') x.fillRect(x0 + i * 6 + k, 9 + r, 1, 1); })));
  wordArt = c; return c;
}
function drawDrop(ctx, x, y) { ctx.fillStyle = '#7ac8f0'; ctx.fillRect(x - 1, y - 2, 2, 1); ctx.fillRect(x - 2, y - 1, 4, 3); ctx.fillRect(x - 1, y + 2, 2, 1); ctx.fillStyle = '#e8f8ff'; ctx.fillRect(x - 1, y - 1, 1, 1); }

// ---------- content descriptors (no rating logo) ----------
function drawRatingBadge(ctx, x, y) {
  x = Math.round(x); y = Math.round(y);
  drawText(ctx, 'Fantasy Violence', x, y + 12, C_TXT, { outline: OUTLINE });
  drawText(ctx, 'Frightening Themes', x, y + 22, C_TXT, { outline: OUTLINE });
}
function lastLook() { const s = [1, 2, 3].map(n => loadSlot(n)).filter(v => v && v.created).sort((a, b) => b.playtime - a.playtime)[0]; return s && s.look ? s.look : DEFAULT_LOOK; }

// ---------- boot: studio splash -> front page with the wanderer, logo and rating -> menu ----------
Object.assign(Boot, {
  t: 0, motes: [], stage: 'studio', ft: 0,
  update() {
    this.t++;
    if (this.t === 2) Audio2.play('title');
    const any = Input.menu('confirm') || Input.menu('back') || (Input.keys.size && !this._held) || (Input.justTapped && Input.justTapped.size > 0);
    this._held = Input.keys.size > 0;
    if (this.stage === 'studio') { if (this.t === 40) Audio2.fx('pet', 0.7); if (this.t > 190 || (this.t > 25 && any)) { this.stage = 'front'; this.ft = 0; Audio2.fx('shrine'); } return; }
    this.ft++;
    if (this.ft === 30) Audio2.fx('stinger', 0.5);
    if (this.ft > 50 && any) { Audio2.fx('select'); G.state = 'title'; Title.t = 0; Title.popT = 0; Audio2.play('title'); }
  },
  draw(ctx) {
    const cx = Math.round(G.vw / 2);
    if (this.stage === 'studio') {
      const t = this.t, a = Math.min(1, t / 30, (200 - t) / 30);
      ctx.fillStyle = '#0a0d13'; ctx.fillRect(0, 0, G.vw, G.vh); ctx.globalAlpha = Math.max(0, a);
      const S = 5, bx = cx - 8 * S, by = Math.round(G.vh / 2 - 78); ctx.imageSmoothingEnabled = false; const bdf = bearDrinkFrame(t); if (bdf) ctx.drawImage(bdf, bx, by, bdf.width * S, bdf.height * S); else ctx.drawImage(bearLogo(), bx, by, 16 * S, 16 * S);
      const cupX = bx + Math.round(13.5 * S), cupY = by + 7 * S, dy = t < 60 ? cupY - 50 + t * (50 / 60) : cupY; if (t < 60) drawDrop(ctx, cupX, Math.round(dy)); else if (t < 70) { ctx.fillStyle = '#c9f6ff'; ctx.fillRect(cupX - 4, cupY - 2, 1, 1); ctx.fillRect(cupX + 4, cupY - 3, 1, 1); ctx.fillRect(cupX, cupY - 4, 1, 1); } // a drop falls into the bear's drink
      drawText(ctx, 'made by', cx, by + 16 * S + 8, '#8a90a0', { align: 'center' });
      const W = 3; ctx.drawImage(studioWordmark(), cx - Math.round(71 * W / 2), by + 16 * S + 22, 71 * W, 16 * W);
      ctx.globalAlpha = 1; return;
    }
    // front page: the wanderer under the logo, lantern lifting the dark
    const t = this.ft, k = Math.min(1, t / 50), pal = REGIONS[0];
    const g = ctx.createLinearGradient(0, 0, 0, G.vh); g.addColorStop(0, '#05060a'); g.addColorStop(1, pal.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, G.vw, G.vh);
    const layers = parallaxLayers(0, 'wilds'); ctx.globalAlpha = 0.55 * k; layers.forEach((L, i) => { const w = L.c.width, ox = -Math.round(t * 0.1 * L.f) % w, y = G.vh - L.c.height + 80; for (let x = ox - w; x < G.vw; x += w) ctx.drawImage(L.c, x, y); }); ctx.globalAlpha = 1;
    const fr = wandererFrames(lastLook()).idle[Math.floor(t / 16) % 4], sc = G.vh > 230 ? 3 : 2, px = cx - 18 * sc, py = G.vh - 34 - 33 * sc;
    const lp = fr.lantern, lx = px + lp[0] * sc, ly = py + lp[1] * sc, r = 60 + k * 120 + Math.sin(t / 6) * 4;
    const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, r); lg.addColorStop(0, `rgba(255,214,140,${0.75 * k})`); lg.addColorStop(0.35, `rgba(255,170,90,${0.25 * k})`); lg.addColorStop(1, 'rgba(255,150,80,0)'); ctx.fillStyle = lg; ctx.fillRect(0, 0, G.vw, G.vh);
    ctx.fillStyle = '#06070a'; ctx.fillRect(0, G.vh - 34, G.vw, 34); ctx.fillStyle = 'rgba(90,70,40,' + (0.5 * k) + ')'; ctx.fillRect(cx - 90, G.vh - 34, 180, 1);
    ctx.globalAlpha = k; ctx.drawImage(fr.c, px, py, 36 * sc, 36 * sc); ctx.globalAlpha = 1;
    if (t % 3 === 0) this.motes.push({ x: lx + R.range(-70, 70), y: ly + R.range(-20, 50), vy: R.range(-0.45, -0.12), vx: R.range(-0.2, 0.2), l: R.int(60, 140), c: R.chance(0.4) ? '#ffb050' : '#fff0d0' });
    ctx.globalCompositeOperation = 'lighter'; for (const m of this.motes) { m.x += m.vx; m.y += m.vy; m.l--; ctx.globalAlpha = Math.min(1, m.l / 40); ctx.fillStyle = m.c; ctx.fillRect(Math.round(m.x), Math.round(m.y), 1, 1); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; this.motes = this.motes.filter(m => m.l > 0);
    drawLogo(ctx, cx, Math.round(G.vh * 0.07), Math.min(1, t / 70));
    ctx.globalAlpha = Math.min(1, Math.max(0, (t - 40) / 30));
    drawRatingBadge(ctx, 8, G.vh - 48);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(bearLogo(), G.vw - 26, G.vh - 31, 16, 16); drawText(ctx, 'made by', G.vw - 30, G.vh - 30, C_DIM, { align: 'right', outline: OUTLINE }); drawText(ctx, STUDIO, G.vw - 30, G.vh - 20, '#f0e4c8', { align: 'right', outline: OUTLINE });
    ctx.globalAlpha = 1;
    if (t > 50) { const blink = 0.55 + Math.sin(t / 12) * 0.45; drawHint(ctx, 'Press  A/Enter: to start', cx, Math.round(G.vh * 0.5), 'center', blink); }
  }
});

// ---------- achievements: saved for the whole game, not per journey ----------
const ACHIEVEMENTS = [
  ['first_step', 'First Light', 'Wake in Lanternrest and begin your journey.'],
  ['boss1', 'Silence the Bell', 'Defeat The Tolling Dead.'],
  ['super', 'Super!', 'Land a super attack on a stunned boss.'],
  ['stars3', 'Flawless Hunt', 'Earn 3 stars in a dungeon.'],
  ['cold', 'Into the Cold', 'Reach Frostmere Pass.'],
  ['hot', 'Into the Fire', 'Reach the Cinder Caverns.'],
  ['familiar', 'Bound', 'Free a familiar from its cage.'],
  ['shop', 'Patron', 'Buy something in Lanternrest.'],
  ['medic', 'Field Medic', 'Heal a friend with your own healing.'],
  ['party', 'Full Party', 'Play with 4 players on one screen.'],
  ['pool', 'Out of Air', 'Drown, freeze or burn in a pool.'],
  ['lvl10', 'Seasoned', 'Reach level 10.'],
  ['lvl25', 'Veteran', 'Reach level 25.'],
  ['dungeons5', 'Delver', 'Clear 5 dungeons.'],
  ['dungeons10', 'Deep Delver', 'Clear 10 dungeons.'],
  ['dungeons20', 'Last of the Fallen', 'Clear all 20 dungeons.'],
  ['gloam', 'Dawn', 'Defeat The Gloam.']
];
const Ach = {
  got: (() => { try { return JSON.parse(store.getItem('gloam_ach')) || {}; } catch (e) { return {}; } })(), toasts: [],
  unlock(id) {
    if (this.got[id] || Net.isGuest && false) return; const a = ACHIEVEMENTS.find(q => q[0] === id); if (!a) return;
    this.got[id] = Date.now(); try { store.setItem('gloam_ach', JSON.stringify(this.got)); } catch (e) { }
    this.toasts.push({ a, t: 0 }); Audio2.fx('levelup', 0.5);
  },
  count() { return ACHIEVEMENTS.filter(a => this.got[a[0]]).length; },
  draw(ctx) {
    const T = this.toasts[0]; if (!T) return; T.t++;
    const life = 260, k = T.t < 18 ? T.t / 18 : T.t > life - 18 ? (life - T.t) / 18 : 1; if (T.t >= life) { this.toasts.shift(); return; }
    const w = Math.max(150, textWidth(T.a[1]) + 50), h = 28, x = Math.round(G.vw / 2 - w / 2), y = Math.round(G.vh - 6 - h * k);
    ctx.globalAlpha = Math.min(1, k * 1.4); ctx.fillStyle = 'rgba(10,10,16,0.94)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#3a3a44'; ctx.fillRect(x, y, w, 1); ctx.fillStyle = '#4caf50'; ctx.fillRect(x, y + h - 2, Math.round(w * Math.min(1, T.t / 60)), 2);
    ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.arc(x + 15, y + 13, 10, 0, 7); ctx.fill(); ctx.fillStyle = '#2a2a34'; ctx.beginPath(); ctx.arc(x + 15, y + 13, 9, 0, 7); ctx.fill(); drawTrophy(ctx, x + 10, y + 7, true);
    drawText(ctx, 'Achievement unlocked', x + 30, y + 5, '#a8a8b4'); drawText(ctx, T.a[1], x + 30, y + 15, '#ffffff');
    ctx.globalAlpha = 1;
  }
};
const unlockAch = id => Ach.unlock(id);
function drawTrophy(ctx, x, y, on) {
  const c = on ? '#ffd24a' : '#4a4a54', d = on ? '#b08a20' : '#2e2e36';
  ctx.fillStyle = c; ctx.fillRect(x + 1, y, 9, 5); ctx.fillRect(x + 2, y + 5, 7, 1); ctx.fillRect(x + 4, y + 6, 3, 2); ctx.fillRect(x + 2, y + 8, 7, 2);
  ctx.fillRect(x - 1, y + 1, 2, 1); ctx.fillRect(x - 1, y + 1, 1, 3); ctx.fillRect(x + 10, y + 1, 2, 1); ctx.fillRect(x + 11, y + 1, 1, 3);
  ctx.fillStyle = d; ctx.fillRect(x + 7, y + 1, 2, 4); ctx.fillRect(x + 2, y + 9, 7, 1); if (on) { ctx.fillStyle = '#fff4c0'; ctx.fillRect(x + 2, y + 1, 1, 3); }
}
PANELS.achievements = (o = {}) => ({
  title: 'Achievements', w: 340, h: 214, subtitle: () => Ach.count() + ' / ' + ACHIEVEMENTS.length + ' unlocked',
  items: () => [...ACHIEVEMENTS.map(a => ({ label: a[1], vcol: Ach.got[a[0]] ? C_GOOD : C_DIM, value: () => Ach.got[a[0]] ? 'unlocked' : 'locked', desc: a[2], act: () => { } })), { label: 'Back', act: () => o.back ? o.back() : UI.close() }],
  onBack: o.back
});

// ---------- hooks into the game ----------
{ const _lr = loadRoom; loadRoom = function (id, at) { const r = _lr.apply(this, arguments); const room = G.room;
  if (room && room.id === 'v0' && G.save && G.save.created) unlockAch('first_step');
  if (room && room.biome !== undefined && G.save) { if (BIOMES[room.biome].temp === 'cold') unlockAch('cold'); if (BIOMES[room.biome].temp === 'hot') unlockAch('hot');
    G.save.biomesSeen = G.save.biomesSeen || []; if (!G.save.biomesSeen.includes(room.biome)) { G.save.biomesSeen.push(room.biome); if (room.biome > 0) UI.banner(BIOMES[room.biome].name, BIOMES[room.biome].line); } }
  return r; }; }
{ const _bd = G.onBossDefeated; G.onBossDefeated = function (b) { const r = _bd.apply(this, arguments); const i = b.dIndex, c = (G.save.cleared || []).filter(Boolean).length;
  if (i === 0) unlockAch('boss1'); if (i === 19) unlockAch('gloam'); if ((G.save.stars || [])[i] >= 3) unlockAch('stars3');
  if (c >= 5) unlockAch('dungeons5'); if (c >= 10) unlockAch('dungeons10'); if (c >= 20) unlockAch('dungeons20'); return r; }; }
{ const _gx = Player.prototype.gainXp; Player.prototype.gainXp = function (n) { _gx.call(this, n); if (this.char.level >= 10) unlockAch('lvl10'); if (this.char.level >= 25) unlockAch('lvl25'); }; }
{ const _gf = gainFamiliar; gainFamiliar = function (type) { _gf(type); unlockAch('familiar'); }; }

// ---------- save icon (bottom right) and achievement toasts drawn over everything ----------
G.saveIconT = 0;
{ const _sg = saveGame; saveGame = function () { const r = _sg.apply(this, arguments); if (G.state === 'play') G.saveIconT = 90; return r; }; }
{ const _ud = UI.draw.bind(UI); UI.draw = function (ctx) {
  _ud(ctx);
  if (G.saveIconT > 0) { G.saveIconT--; const a = UI.panel && UI.panel.full ? 0 : Math.min(1, G.saveIconT / 20), x = G.vw - 14, y = G.vh - 14; ctx.globalAlpha = a; for (let k = 0; k < 8; k++) { const ang = k / 8 * Math.PI * 2 + G.frame / 6; ctx.fillStyle = k === 0 ? '#ffe8a0' : rgba('#ffe8a0', 0.15 + k * 0.08); ctx.fillRect(Math.round(x + Math.cos(ang) * 5), Math.round(y + Math.sin(ang) * 5), 2, 2); } drawText(ctx, 'Saving', x - 10, y - 3, C_DIM, { align: 'right', outline: OUTLINE }); ctx.globalAlpha = 1; }
  Ach.draw(ctx);
}; }
{ const _ap = addPlayer; addPlayer = function (dev) { const r = _ap.apply(this, arguments); if (G.players.filter(p => !p.remote).length >= 4) unlockAch('party'); return r; }; }
