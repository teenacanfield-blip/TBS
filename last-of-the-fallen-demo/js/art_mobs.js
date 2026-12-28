// ===== Enemy, familiar and item sprites (procedural pixel art, region tinted) =====
'use strict';
const mobCache = new Map();
function frameSet(key, n, fn) {
  let s = mobCache.get(key); if (s) return s;
  s = []; for (let f = 0; f < n; f++) { const c = fn(f).outline(OUTLINE).toCanvas(); s.push({ c, flash: whiteFlash(c) }); }
  mobCache.set(key, s); return s;
}
const EYE = '#fff4c8';
function enemySprites(type, region) {
  const pal = REGIONS[region] || REGIONS[0];
  const body = mix(pal.rock[2], '#5a5048', 0.4), bodyDk = shade(body, -0.35), bodyLt = shade(body, 0.25);
  const top = pal.top, top2 = pal.top2, glow = pal.glow;
  const k = type + ':' + region;
  switch (type) {
    case 'mossling': return frameSet(k, 4, f => {
      const g = new PG(22, 16), sq = [0, 1, 0, -1][f];
      g.ell(11, 10 + sq * 0.5, 9 + sq, 5 - sq * 0.5, body, (x, y, dx, dy) => dy > 0.4 ? bodyDk : dx > 0.5 ? bodyLt : body);
      g.ell(10, 7 + sq, 8 + sq, 3, top, (x, y) => (x * 7 + y * 3) % 5 === 0 ? top2 : top);
      for (let x = 4; x < 18; x += 3) g.set(x, 4 + sq + (x % 2), top2);
      g.set(17, 10, EYE); g.set(17, 11, EYE); g.set(15, 10, EYE); g.set(15, 11, EYE);
      g.rect(5 + (f % 2), 14, 2, 1, bodyDk); g.rect(13 - (f % 2), 14, 2, 1, bodyDk);
      return g;
    });
    case 'sporefly': return frameSet(k, 2, f => {
      const g = new PG(18, 18);
      g.ell(9, 10, 5, 5, mix(top, '#a07090', 0.5), (x, y, dx, dy) => dx + dy < -0.5 ? shade(mix(top, '#a07090', 0.5), 0.3) : dy > 0.5 ? shade(mix(top, '#a07090', 0.5), -0.3) : mix(top, '#a07090', 0.5));
      g.set(7, 8, glow); g.set(11, 11, glow); g.set(9, 13, glow);
      if (f === 0) { g.poly([[5, 6], [0, 1], [2, 7]], '#d8d0e0'); g.poly([[13, 6], [17, 1], [16, 7]], '#d8d0e0'); }
      else { g.poly([[5, 8], [0, 9], [3, 11]], '#d8d0e0'); g.poly([[13, 8], [17, 9], [15, 11]], '#d8d0e0'); }
      g.set(10, 9, '#201820'); g.set(12, 9, '#201820'); return g;
    });
    case 'shellback': return frameSet(k, 5, f => {
      const g = new PG(28, 18), charge = f === 4;
      const shell = mix(pal.rock[3], '#8a7a5a', 0.4);
      for (let i = 0; i < 3; i++) { const lx = 7 + i * 6 + ((f + i) % 2 ? 1 : -1) * (charge ? 2 : 1); g.line(lx, 12, lx - 1, 16, bodyDk); }
      g.ell(13, 10, 11, 6, shell, (x, y, dx, dy) => dy > 0.5 ? shade(shell, -0.4) : (Math.round(x) % 6 === 0 ? shade(shell, -0.25) : dy < -0.4 ? shade(shell, 0.3) : shell));
      g.rect(3, 13, 22, 2, bodyDk);
      g.ell(23, 12, 3, 3, body); g.set(24, 11, charge ? '#ff6040' : EYE); g.set(25, 11, charge ? '#ff6040' : EYE);
      g.line(25, 13, 27, 15, bodyLt); return g;
    });
    case 'thornling': return frameSet(k, 3, f => {
      const g = new PG(22, 22), open = f === 2 ? 2 : f;
      g.rect(9, 16, 4, 6, shade(top, -0.4));
      g.ell(11, 11, 7, 6 + open * 0.3, mix(top, body, 0.5), (x, y, dx, dy) => dx < -0.4 ? shade(mix(top, body, 0.5), -0.3) : mix(top, body, 0.5));
      for (const [a, l] of [[-2.6, 5], [-1.9, 6], [-1.2, 6], [-0.5, 5], [0.3, 4], [3.0, 4]]) g.line(11 + Math.cos(a) * 6, 11 + Math.sin(a) * 6, 11 + Math.cos(a) * (6 + l), 11 + Math.sin(a) * (6 + l), '#d8c8a0');
      g.rect(13, 10 - open, 6, 2 + open * 2, '#1a0c10'); if (open) g.set(15, 10, glow);
      g.set(9, 8, EYE); g.set(11, 8, EYE); g.rect(4, 20, 14, 2, shade(top, -0.3)); return g;
    });
    case 'wisp': return frameSet(k, 4, f => {
      const g = new PG(16, 22), w = Math.sin(f / 4 * Math.PI * 2);
      g.poly([[2, 12], [8, 1 + Math.round(w)], [14, 12], [12 + Math.round(w), 20], [8, 17], [4 - Math.round(w), 21]], shade(glow, -0.2), (x, y) => y > 15 ? shade(glow, -0.45) : y < 7 ? shade(glow, 0.35) : glow);
      g.ell(8, 11, 4, 4, '#fff8e8'); g.rect(6, 10, 1, 2, '#1a1420'); g.rect(10, 10, 1, 2, '#1a1420'); return g;
    });
    case 'husk': return frameSet(k, 5, f => {
      const g = new PG(26, 30), lunge = f === 4, st = f % 2;
      const arm = mix(pal.rock[3], '#6a6460', 0.5), cl = shade(arm, -0.35);
      g.rect(8 + st, 23, 3, 6, cl); g.rect(13 - st, 23, 3, 6, cl);
      g.poly([[6, 10], [18, 10], [19, 24], [5, 24]], arm, (x) => x < 9 ? cl : x > 16 ? shade(arm, 0.2) : arm);
      g.ell(12, 6, 5, 5, shade(arm, 0.15), (x, y, dx) => dx < -0.3 ? arm : shade(arm, 0.15)); g.rect(12, 5, 4, 3, '#100c14'); g.set(13, 6, glow); g.set(15, 6, glow);
      g.line(7, 1, 9, 4, cl); g.line(17, 1, 15, 4, cl);
      if (lunge) { g.line(14, 16, 26, 16, '#b0a890'); g.set(25, 15, '#e8e0c8'); } else { g.line(19, 6, 19, 28, '#8a8070'); g.poly([[18, 6], [20, 6], [19, 2]], '#d8d0b8'); }
      g.ell(5, 16, 3, 5, shade(arm, -0.1)); g.set(5, 16, top2); return g;
    });
    case 'imp': return frameSet(k, 3, f => {
      const g = new PG(16, 16), hop = f === 1 ? -2 : 0;
      g.ell(8, 9 + hop, 5, 5, '#3a1810', (x, y, dx, dy) => dy > 0.3 ? '#2a100a' : '#4a2014');
      g.poly([[4, 7 + hop], [8, -1 + hop + f], [12, 7 + hop]], '#ff8030', (x, y) => y < 3 + hop ? '#ffe080' : '#ff9040');
      g.set(7, 9 + hop, '#fff0a0'); g.set(10, 9 + hop, '#fff0a0'); g.rect(5, 14, 2, 2, '#2a100a'); g.rect(10, 14, 2, 2, '#2a100a'); return g;
    });
    case 'bat': return frameSet(k, 3, f => {
      const g = new PG(24, 14), wy = [-4, 0, 3][f];
      const wing = mix(top2, '#6a4030', 0.45);
      g.poly([[10, 6], [1, 4 + wy], [3, 8 + wy], [6, 8], [10, 9]], wing, (x) => (x % 3 === 0) ? shade(wing, -0.3) : wing);
      g.poly([[14, 6], [23, 4 + wy], [21, 8 + wy], [18, 8], [14, 9]], wing, (x) => (x % 3 === 0) ? shade(wing, -0.3) : wing);
      g.ell(12, 7, 3, 3, '#2a1c18'); g.set(11, 6, EYE); g.set(13, 6, EYE); g.set(10, 3, '#2a1c18'); g.set(14, 3, '#2a1c18'); return g;
    });
    case 'shade': return frameSet(k, 4, f => {
      const g = new PG(20, 28), w = Math.round(Math.sin(f / 4 * Math.PI * 2) * 1.5);
      g.poly([[5, 8], [15, 8], [17 + w, 26], [13, 23], [10, 27], [7, 23], [3 - w, 26]], '#0e0a18', (x, y) => y > 22 ? '#1a1430' : (x < 8 ? '#0a0612' : '#141024'));
      g.ell(10, 7, 5, 6, '#140e22'); g.set(8, 7, '#d8c8ff'); g.set(12, 7, '#d8c8ff'); g.set(8, 8, '#9a88d8'); g.set(12, 8, '#9a88d8');
      return g;
    });
  }
  return frameSet('x', 1, () => { const g = new PG(8, 8); g.rect(0, 0, 8, 8, '#f0f'); return g; });
}

// ---------- familiars: bound ghosts of dark souls and old dungeon masters ----------
function familiarSprites(type) {
  const F = FAMILIARS[type] || FAMILIARS.moth, c = F.color, dk = shade(c, -0.6), md = shade(c, -0.3), lt = shade(c, 0.4);
  const BONE = '#d8cdb6', BONE2 = '#9e907a', V = '#050408', EYE = '#ff4a5a';
  const tail = (g, x0, x1, y0, f, col = md) => { for (let y = y0; y < y0 + 5; y++) for (let x = x0; x <= x1; x++) { const k = y - y0; if ((x + y + f) % (2 + (k >> 1)) === 0 && Math.abs(x - (x0 + x1) / 2) <= (x1 - x0) / 2 - k * 0.6) g.set(x, y, col); } };
  return frameSet('fam:' + type, 3, f => {
    const g = new PG(18, 20), b = f === 1 ? -1 : 0;
    switch (type) {
      case 'moth':
        g.poly([[9, 8 + b], [1, 2 + f * 2], [2, 12]], dk, (x, y) => nz(x, y, 3) > 0.8 ? null : (x < 4 ? md : dk)); g.poly([[9, 8 + b], [17, 2 + f * 2], [16, 12]], dk, (x, y) => nz(x, y, 4) > 0.8 ? null : (x > 14 ? md : dk));
        g.set(4, 6 + f, '#ece0c2'); g.set(5, 6 + f, V); g.set(13, 6 + f, '#ece0c2'); g.set(12, 6 + f, V);
        g.rect(8, 8 + b, 2, 5, md); g.ell(9, 6 + b, 2, 2, BONE); g.set(8, 6 + b, V); g.set(10, 6 + b, V); g.set(9, 8 + b, V);
        g.line(8, 4 + b, 6, 1, BONE2); g.line(10, 4 + b, 12, 1, BONE2); tail(g, 7, 11, 13 + b, f); break;
      case 'kit':
        g.ell(8, 11 + b, 5, 3, dk, (x, y, dx, dy) => dy < -0.3 ? md : dk); for (let x = 6; x < 11; x += 2) g.line(x, 10 + b, x, 12 + b, BONE2);
        g.poly([[11, 7 + b], [12, 3 + b], [13, 7 + b]], dk); g.poly([[14, 7 + b], [15, 3 + b], [16, 7 + b]], dk);
        g.ell(13, 8 + b, 3, 2, BONE, (x, y, dx) => dx > 0.5 ? BONE2 : BONE); g.rect(15, 9 + b, 2, 1, BONE); g.set(16, 10 + b, V); g.set(13, 8 + b, V); g.set(13, 8 + b, EYE);
        g.line(3, 10 + b, 1, 6 - f, md); g.line(2, 10 + b, 0, 7 - f, dk); g.set(0, 5 - f, lt); tail(g, 4, 12, 14 + b, f); break;
      case 'shell':
        g.ell(8, 12 + b, 6, 3, dk); g.rect(4, 5 + b, 8, 8, '#5e5e66'); g.ell(8, 5 + b, 4, 2, '#5e5e66'); g.rect(4, 5 + b, 1, 8, '#7a7a84'); g.rect(11, 6 + b, 1, 7, '#44444c');
        g.line(8, 4 + b, 8, 10 + b, '#2a2a30'); g.line(6, 6 + b, 10, 6 + b, '#2a2a30'); g.set(5, 11 + b, c); g.set(10, 5 + b, c); g.set(6, 12 + b, c);
        g.ell(14, 11 + b, 2, 2, BONE); g.set(15, 10 + b, V); g.set(15, 10 + b, EYE); g.set(16, 12 + b, V); tail(g, 3, 13, 15 + b, f); break;
      case 'frog':
        g.ell(9, 11 + b, 6, 4, dk, (x, y, dx, dy) => dy < -0.4 ? md : dk); g.ell(5, 7 + b, 2, 2, dk); g.ell(13, 7 + b, 2, 2, dk);
        g.ell(5, 7 + b, 1, 1, V); g.ell(13, 7 + b, 1, 1, V); g.set(5, 7 + b, lt); g.set(13, 7 + b, lt);
        g.line(5, 12 + b, 13, 12 + b, V); for (let x = 6; x < 13; x += 2) { g.set(x, 11 + b, BONE2); g.set(x, 13 + b, BONE2); }
        g.set(11, 14 + b + f, md); g.set(11, 15 + b + f, dk); tail(g, 4, 14, 15 + b, f); break;
      case 'owl':
        g.ell(9, 10 + b, 5, 6, dk); g.ell(9, 8 + b, 4, 3, md); g.ell(7, 8 + b, 2, 2, V); g.ell(11, 8 + b, 2, 2, V); g.set(7 + (f === 2 ? 1 : 0), 8 + b, '#ffe8a0'); g.set(11 + (f === 2 ? 1 : 0), 8 + b, '#ffe8a0');
        g.set(9, 10 + b, BONE); g.set(9, 11 + b, BONE2); g.set(5, 4 + b, dk); g.set(13, 4 + b, dk);
        g.poly([[4, 9 + b], [0, 7 + f * 3], [3, 14]], dk, (x, y) => nz(x, y, 6) > 0.75 ? null : dk); g.poly([[14, 9 + b], [18, 7 + f * 3], [15, 14]], dk, (x, y) => nz(x, y, 7) > 0.75 ? null : dk); tail(g, 5, 13, 15 + b, f); break;
      case 'sprout':
        g.ell(9, 11 + b, 4, 5, '#3a2c20', (x, y, dx) => dx < 0 ? '#2a2016' : '#3a2c20'); g.ell(9, 13 + b, 1, 2, V); g.set(7, 9 + b, V); g.set(11, 9 + b, V); g.set(7, 9 + b, EYE); g.set(11, 9 + b, EYE);
        g.line(9, 6 + b, 9, 2, shade(c, -0.4)); g.ell(6 - f % 2, 3, 2, 1, md); g.ell(12 + f % 2, 2, 2, 1, dk); tail(g, 5, 13, 15 + b, f, '#2a2016'); break;
      case 'wisp':
        g.poly([[4, 10 + b], [9, 2 + b], [14, 10 + b], [12, 16], [6, 16]], dk, (x, y) => y < 6 + b ? md : dk);
        for (let x = 5; x <= 13; x += 1) { const len = 6 + ((x * 7) % 4); g.line(x, 4 + b, x + (x % 3 === 0 ? -1 : 0), 4 + b + len, x % 2 ? '#0e0c14' : '#1a1622'); }
        g.set(11, 8 + b, '#e8f4ff'); g.set(10, 8 + b, '#e8f4ff'); g.set(11, 8 + b, V); g.set(8, 13 + f, lt); g.set(12, 15 + f, lt); tail(g, 5, 13, 16 + b, f); break;
      case 'drake':
        g.ell(8, 11 + b, 5, 3, dk); for (let x = 5; x < 11; x += 2) g.line(x, 9 + b, x, 13 + b, BONE2); g.ell(8, 11 + b, 1, 1, '#ff8040'); g.set(8, 11 + b, '#ffe0a0');
        g.ell(13, 8 + b, 3, 2, BONE); g.rect(15, 9 + b, 2, 1, BONE); g.set(13, 7 + b, V); g.set(13, 7 + b, '#ff8040'); g.set(14, 10 + b, V);
        g.line(7, 9 + b, 4, 2 + f * 2, BONE2); g.line(4, 2 + f * 2, 1, 6, BONE2); g.line(4, 2 + f * 2, 3, 8, BONE2);
        for (let k = 0; k < 4; k++) g.set(2 - (k > 2 ? 1 : 0), 11 + b + k, BONE2); tail(g, 4, 12, 14 + b, f); break;
      case 'raven':
        g.ell(9, 10 + b, 4, 3, dk, (x, y, dx, dy) => dy < -0.3 ? md : dk); g.ell(13, 7 + b, 2, 2, dk); g.poly([[14, 7 + b], [18, 8 + b], [14, 9 + b]], BONE); g.set(13, 6 + b, EYE);
        g.poly([[8, 9 + b], [1, 4 + f * 3], [4, 13]], dk, (x, y) => nz(x, y, 8) > 0.78 ? null : (y < 8 ? md : dk)); for (let k = 0; k < 3; k++) g.set(3 + k * 2, 6 + f * 2 + k, BONE2);
        g.line(6, 12 + b, 3, 15 + b, dk); tail(g, 6, 11, 13 + b, f); break;
      case 'hollow':
        g.rect(8, 1 + b, 2, 2, '#4a4440'); g.rect(5, 3 + b, 8, 2, '#4a4440'); g.rect(5, 5 + b, 8, 8, '#2a2420'); g.rect(6, 6 + b, 6, 6, f === 1 ? '#ffe0a0' : c); g.rect(8, 6 + b, 2, 6, '#2a2420');
        g.rect(5, 13 + b, 8, 1, '#4a4440'); g.set(7, 8 + b, V); g.set(10, 8 + b, V); g.set(7, 9 + b, V); g.set(10, 9 + b, V); g.set(8, 11 + b, '#ffffff'); tail(g, 6, 12, 14 + b, f, md); break;
      case 'weaver':
        g.ell(9, 9 + b, 4, 3, dk, (x, y, dx, dy) => dy < -0.3 ? md : dk); g.ell(9, 12 + b, 3, 2, md); for (const e of [6, 8, 10, 12]) g.set(e, 8 + b, EYE);
        for (let k = 0; k < 4; k++) { const lx = 4 - k + (f + k) % 2, ly = 8 + k * 2 + b; g.line(6, 10 + b, lx, ly, dk); g.line(12, 10 + b, 18 - lx, ly, dk); }
        g.line(9, 1, 9, 6 + b, '#d8d0e8'); tail(g, 7, 11, 14 + b, f); break;
      case 'cat':
        g.ell(8, 11 + b, 5, 3, dk, (x, y, dx, dy) => dy < -0.3 ? md : dk); g.ell(13, 8 + b, 3, 3, dk); g.poly([[11, 6 + b], [11, 2 + b], [13, 5 + b]], dk); g.poly([[14, 5 + b], [16, 2 + b], [16, 6 + b]], dk);
        g.set(12, 8 + b, '#c8f080'); g.set(15, 8 + b, '#c8f080'); g.set(14, 10 + b, BONE); g.line(3, 10 + b, 1, 5 + f, md); g.set(1, 4 + f, lt); tail(g, 4, 12, 14 + b, f); break;
      case 'lamprey':
        for (let k = 0; k < 7; k++) g.ell(3 + k * 2, 9 + Math.round(Math.sin(k * 0.9 + f * 2) * 2) + b, 2, 2, k > 4 ? md : dk); g.ell(15, 9 + Math.round(Math.sin(6 * 0.9 + f * 2) * 2) + b, 2, 3, BONE2);
        { const my = 9 + Math.round(Math.sin(6 * 0.9 + f * 2) * 2) + b; g.ell(16, my, 1, 2, V); g.set(17, my - 1, BONE); g.set(17, my + 1, BONE); g.set(14, my - 2, lt); } tail(g, 3, 9, 12 + b, f); break;
      case 'hand':
        g.rect(6, 9 + b, 6, 5, BONE2); g.rect(6, 9 + b, 6, 1, BONE); for (let k = 0; k < 4; k++) g.line(6 + k * 2 - (k === 0 ? 1 : 0), 9 + b, 5 + k * 2 + (f === 1 ? 1 : 0) - (k === 0 ? 2 : 0), 3 + (k === 0 ? 4 : k === 3 ? 1 : 0) + b, BONE);
        g.set(8, 11 + b, EYE); g.rect(7, 14 + b, 4, 2, dk); tail(g, 6, 11, 16 + b, f); break;
      case 'skull':
        g.ell(9, 8 + b, 5, 5, BONE, (x, y, dx, dy) => dx > 0.5 || dy > 0.6 ? BONE2 : BONE); g.ell(7, 8 + b, 1, 1, V); g.ell(11, 8 + b, 1, 1, V); g.set(7, 8 + b, EYE); g.set(11, 8 + b, EYE);
        g.set(9, 10 + b, V); g.rect(7, 12 + b, 5, 2, BONE2); for (let x = 7; x < 12; x += 2) g.set(x, 13 + b, V); g.line(4, 5 + b, 6, 7 + b, BONE2); tail(g, 6, 12, 14 + b, f); break;
      case 'jelly':
        g.ell(9, 8 + b, 6, 5, md, (x, y, dx, dy) => dy < -0.5 ? lt : (x + y + f) % 5 === 0 ? dk : md); g.ell(9, 9 + b, 2, 2, '#c02a3a'); g.set(9, 8 + b, '#ff8090');
        for (let x = 4; x <= 14; x += 2) g.line(x, 12 + b, x + (x % 4 ? 1 : -1) * (f - 1), 16 + b, dk); g.set(6, 6 + b, V); g.set(12, 6 + b, V); break;
      case 'vesper':
        g.ell(9, 9 + b, 3, 3, dk); g.poly([[7, 8 + b], [0, 3 + f * 4], [2, 12], [5, 10]], dk, (x, y) => nz(x, y, 9) > 0.8 ? null : md); g.poly([[11, 8 + b], [18, 3 + f * 4], [16, 12], [13, 10]], dk, (x, y) => nz(x, y, 10) > 0.8 ? null : md);
        g.poly([[7, 7 + b], [7, 4 + b], [8, 6 + b]], dk); g.poly([[11, 7 + b], [11, 4 + b], [10, 6 + b]], dk); g.set(8, 9 + b, EYE); g.set(10, 9 + b, EYE); g.set(9, 11 + b, BONE); tail(g, 7, 11, 13 + b, f); break;
      case 'cairn':
        g.ell(9, 13 + b, 5, 3, '#6a665e', (x, y, dx) => dx < 0 ? '#4a4640' : '#6a665e'); g.ell(9, 8 + b, 4, 3, '#7e7a70', (x, y, dx) => dx < 0 ? '#5a564e' : '#8e8a80'); g.ell(9, 4 + b, 3, 2, '#8e8a80');
        g.set(8, 4 + b, V); g.set(10, 4 + b, V); g.set(8, 4 + b, '#ffd070'); g.set(10, 4 + b, '#ffd070'); g.line(6, 8 + b, 12, 8 + b, '#3a3630'); g.set(5, 12 + b, c); g.set(13, 13 + b, c); tail(g, 4, 14, 16 + b, f); break;
      case 'phoenix':
        g.poly([[9, 10 + b], [1, 3 + f * 3], [3, 13]], '#ff7030', (x, y) => y < 7 ? '#ffd060' : (nz(x, y + f, 2) > 0.7 ? null : '#ff7030'));
        g.poly([[9, 10 + b], [17, 3 + f * 3], [15, 13]], '#ff7030', (x, y) => y < 7 ? '#ffd060' : (nz(x, y + f, 3) > 0.7 ? null : '#ff7030'));
        g.ell(9, 10 + b, 2, 3, dk); for (let y = 9; y < 13; y += 2) g.line(8, y + b, 10, y + b, BONE2); g.ell(9, 6 + b, 2, 2, BONE); g.set(9, 6 + b, V); g.set(9, 6 + b, '#ffb040'); g.set(9, 8 + b, '#c8a040');
        tail(g, 7, 11, 14 + b, f, '#ff7030'); break;
    }
    return g;
  });
}

// ---------- items / props ----------
const ITEM = {};
function buildItems() {
  let g = new PG(7, 9); g.poly([[3, 0], [6, 4], [3, 8], [0, 4]], '#9fe0ff', (x, y) => x < 3 ? '#5aa8d8' : y < 3 ? '#e8f8ff' : '#9fe0ff'); ITEM.glimmer = g.outline(OUTLINE).toCanvas();
  g = new PG(9, 9); g.poly([[4, 8], [0, 3], [2, 1], [4, 3], [6, 1], [8, 3]], '#e05070', (x, y) => y < 3 ? '#ff90a0' : '#e05070'); ITEM.heart = g.outline(OUTLINE).toCanvas();
  g = new PG(7, 13); g.ell(3, 3, 2, 2, '#e8c060'); g.set(3, 3, null); g.rect(3, 5, 1, 7, '#e8c060'); g.rect(4, 9, 2, 1, '#e8c060'); g.rect(4, 11, 2, 1, '#e8c060'); ITEM.key = g.outline(OUTLINE).toCanvas();
  g = new PG(11, 15); g.ell(5, 4, 4, 4, '#ff9060'); g.ell(5, 4, 2, 2, null); g.rect(4, 8, 3, 6, '#ff9060'); g.rect(7, 10, 3, 1, '#ff9060'); g.rect(7, 12, 2, 1, '#ff9060'); g.set(5, 4, '#fff0c0'); ITEM.bosskey = g.outline(OUTLINE).toCanvas();
  g = new PG(9, 11); g.rect(2, 3, 5, 7, '#c04050'); g.rect(3, 0, 3, 3, '#8a7a5a'); g.rect(3, 4, 2, 4, '#ff8090'); ITEM.draught = g.outline(OUTLINE).toCanvas();
  g = new PG(9, 11); g.ell(4, 6, 3, 4, '#e06020'); g.rect(3, 0, 3, 3, '#8a7a5a'); g.set(3, 5, '#ffd060'); ITEM.flask = g.outline(OUTLINE).toCanvas();
  g = new PG(9, 9); g.ell(4, 4, 3, 3, '#b8b0c8'); g.set(3, 3, '#ffffff'); ITEM.pearl = g.outline(OUTLINE).toCanvas();
  g = new PG(9, 9); g.ell(4, 4, 3, 3, '#c89060'); g.set(3, 3, '#f0d0a0'); g.set(5, 5, '#8a5a30'); ITEM.treat = g.outline(OUTLINE).toCanvas();
  g = new PG(11, 11); g.ell(5, 5, 4, 4, '#c0a060'); g.ell(5, 5, 3, 3, '#203040'); g.line(5, 5, 7, 3, '#ff6060'); g.line(5, 5, 3, 7, '#e8e8e8'); ITEM.compass = g.outline(OUTLINE).toCanvas();
  g = new PG(11, 11); g.rect(1, 3, 9, 7, '#7a5a34'); g.rect(1, 3, 9, 2, '#9a7448'); g.rect(4, 1, 3, 2, '#5a4026'); ITEM.satchel = g.outline(OUTLINE).toCanvas();
  g = new PG(11, 9); g.rect(1, 3, 9, 4, '#8a8a90'); g.rect(1, 3, 9, 1, '#c0c0c8'); ITEM.whetstone = g.outline(OUTLINE).toCanvas();
  g = new PG(13, 13); g.poly([[6, 0], [12, 6], [6, 12], [0, 6]], '#ffe8a0', (x, y) => (x + y) % 4 === 0 ? '#ffffff' : '#ffe8a0'); g.ell(6, 6, 2, 2, '#fff'); ITEM.ability = g.outline(OUTLINE).toCanvas();
  g = new PG(11, 13); g.poly([[1, 2], [5, 0], [9, 2], [9, 12], [1, 12]], '#8a8f9a', (x) => x < 4 ? '#5a5f6a' : '#9aa0ac'); g.rect(3, 4, 5, 1, '#d8b36a'); ITEM.armor = g.outline(OUTLINE).toCanvas();
  // chests
  for (const open of [0, 1]) {
    g = new PG(20, 16);
    g.rect(1, 6, 18, 9, '#5a3a22'); g.rect(1, 6, 18, 2, '#7a5230'); for (let x = 1; x < 19; x += 4) g.rect(x, 8, 1, 7, '#432a18');
    g.rect(1, 9, 18, 1, '#a08050'); g.rect(8, 8, 4, 4, '#d8b36a'); g.set(9, 10, '#201810');
    if (!open) { g.poly([[1, 6], [3, 1], [17, 1], [19, 6]], '#6a4428', (x, y) => y < 3 ? '#8a5c34' : '#6a4428'); g.rect(1, 5, 18, 1, '#a08050'); }
    else { g.poly([[1, 6], [2, 0], [18, 0], [19, 6]], '#2a1a10'); g.rect(3, 4, 14, 2, '#ffe8a0'); }
    ITEM['chest' + open] = g.outline(OUTLINE).toCanvas();
  }
  // opening animation: lid swings up and stands upright, the inside shows dark with gold at the rim
  ITEM.chestOpen = [0, 1, 2, 3].map(f => {
    const g = new PG(20, 28), by = 12;
    if (f === 3) { // lid standing upright behind the box, its underside facing us
      g.rect(1, 2, 18, by + 4, '#3a2414'); g.rect(1, 2, 18, 1, '#a08050'); g.rect(1, 2, 1, by + 4, '#a08050'); g.rect(18, 2, 1, by + 4, '#a08050');
      for (let x = 4; x < 18; x += 4) g.rect(x, 3, 1, by + 3, '#2a180c'); g.rect(8, 11, 4, 3, '#d8b36a'); g.rect(2, by + 3, 16, 2, '#2a180c');
    } else if (f === 2) { g.poly([[1, by + 6], [3, 2], [17, 2], [19, by + 6]], '#3a2414', (x, y) => y < 4 ? '#a08050' : '#3a2414'); }
    else if (f === 1) { g.poly([[1, by + 6], [2, by - 2], [18, by - 2], [19, by + 6]], '#6a4428', (x, y) => y < by ? '#8a5c34' : '#6a4428'); g.rect(2, by + 4, 16, 2, '#140c08'); }
    else { g.poly([[1, by + 5], [3, by + 1], [17, by], [19, by + 4]], '#6a4428', (x, y) => y < by + 2 ? '#8a5c34' : '#6a4428'); g.rect(3, by + 5, 14, 1, '#ffe8a0'); }
    g.rect(1, by + 6, 18, 9, '#5a3a22'); for (let x = 1; x < 19; x += 4) g.rect(x, by + 8, 1, 7, '#432a18');
    g.rect(1, by + 9, 18, 1, '#a08050'); g.rect(8, by + 8, 4, 4, '#d8b36a'); g.set(9, by + 10, '#201810');
    if (f >= 2) { g.rect(2, by + 6, 16, 2, '#140c08'); for (let x = 3; x < 17; x += 2) g.set(x, by + 6 + (x % 4 === 1 ? 0 : 1), '#ffd060'); g.rect(1, by + 6, 18, 1, '#a08050'); }
    return g.outline(OUTLINE).toCanvas();
  });
}
