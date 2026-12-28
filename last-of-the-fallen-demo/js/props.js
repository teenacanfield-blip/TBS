// ===== Room props: themed decoration that gives every room its own character =====
'use strict';
const propCache = new Map();
// themes: which props stand on the floor and which hang from the ceiling
const ROOM_THEMES = {
  crypt: { floor: ['p_coffin', 'p_skulls', 'p_candles', 'p_bones'], ceil: ['p_cobweb', 'p_chain'], light: '#ffb060' },
  library: { floor: ['p_shelf', 'p_shelf', 'p_candles', 'p_books'], ceil: ['p_banner', 'p_cobweb'], light: '#ffc878' },
  overgrown: { floor: ['p_fern', 'p_stump', 'p_bones'], ceil: ['p_roots', 'p_roots', 'p_vines'], light: null },
  forge: { floor: ['p_anvil', 'p_crate', 'p_barrel', 'p_cauldron'], ceil: ['p_chain', 'p_chain'], light: '#ff8040' },
  crystal: { floor: ['p_crystal', 'p_crystal', 'p_geode'], ceil: ['p_icicle', 'p_crystalhang'], light: null },
  shrine: { floor: ['p_statue', 'p_candles', 'p_urn'], ceil: ['p_banner', 'p_lantern'], light: '#ffd890' },
  ruins: { floor: ['p_pillar', 'p_rubble', 'p_urn'], ceil: ['p_cobweb', 'p_chain'], light: null },
  storage: { floor: ['p_crate', 'p_barrel', 'p_crate', 'p_sack'], ceil: ['p_lantern', 'p_chain'], light: '#ffc070' },
  graveyard: { floor: ['p_rubble', 'p_urn', 'p_skulls'], ceil: [], light: null },
  camp: { floor: ['p_crate', 'p_banner_pole', 'p_stump'], ceil: [], light: '#ff9050' }
};
function propSprite(kind, region, variant = 0) {
  const key = kind + region + ':' + variant; let s = propCache.get(key); if (s) return s;
  const pal = REGIONS[region], rng = new RNG(variant * 13 + kind.length), st = pal.rock[2], stD = pal.rock[1], stL = pal.rock[3];
  const wood = '#5a3a22', woodD = '#3a2414', woodL = '#7a5432', bone = '#d8cdb6', boneD = '#a2937c';
  let g, lights = [];
  switch (kind) {
    case 'p_coffin': g = new PG(14, 26); g.poly([[3, 0], [11, 0], [13, 7], [10, 25], [4, 25], [1, 7]], wood, (x) => x < 5 ? woodD : x > 9 ? woodL : wood); g.rect(6, 4, 2, 10, '#c8b890'); g.rect(4, 7, 6, 2, '#c8b890'); break;
    case 'p_skulls': g = new PG(18, 10); for (const [x, y] of [[4, 6], [10, 6], [14, 7], [7, 2]]) { g.ell(x, y, 3, 2.5, bone, (xx, yy, dx, dy) => dy > 0.3 ? boneD : bone); g.set(x - 1, y, '#120e10'); g.set(x + 1, y, '#120e10'); } break;
    case 'p_bones': g = new PG(16, 5); g.line(1, 3, 12, 2, bone); g.set(0, 2, bone); g.set(0, 4, bone); g.set(13, 1, bone); g.set(13, 3, bone); g.ell(13, 3, 2, 1.5, boneD); break;
    case 'p_candles': g = new PG(16, 14); for (const [x, h] of [[2, 7], [6, 10], [10, 6], [13, 8]]) { g.rect(x, 14 - h, 2, h, '#e8dcc0'); g.set(x, 14 - h - 1, '#ffd070'); g.set(x, 14 - h - 2, '#fff0b0'); lights.push([x, 14 - h - 2]); } g.rect(0, 12, 16, 2, '#c8bca0'); break;
    case 'p_shelf': g = new PG(22, 34); g.rect(0, 0, 22, 34, woodD); g.rect(1, 1, 20, 32, '#24160c'); for (let r = 0; r < 4; r++) { g.rect(1, 8 + r * 8, 20, 1, wood); for (let x = 2; x < 20; x += 2) if (rng.chance(0.75)) g.rect(x, 2 + r * 8 + rng.int(0, 2), 1, 6 - rng.int(0, 2), rng.pick(['#6a2a2a', '#2a4a6a', '#5a5a2a', '#4a2a5a', '#7a6a4a'])); } break;
    case 'p_books': g = new PG(12, 8); for (let k = 0; k < 4; k++) g.rect(1 + k % 2, 7 - (k + 1) * 2, 9, 2, rng.pick(['#6a2a2a', '#2a4a6a', '#5a5a2a', '#4a2a5a'])); break;
    case 'p_banner': g = new PG(12, 30); g.rect(0, 0, 12, 2, woodD); g.poly([[1, 2], [11, 2], [11, 26], [6, 22], [1, 28]], '#5a1a22', (x, y) => (nz(x, y, 4) > 0.85 ? null : x < 3 ? '#3a0e14' : '#5a1a22')); g.rect(4, 8, 4, 4, '#c8a050'); break;
    case 'p_chain': { const len = 10 + rng.int(0, 22); g = new PG(5, len + 6); for (let y = 0; y < len; y += 3) { g.rect(1, y, 3, 2, '#5a5550'); g.set(2, y + 1, '#2a2826'); } g.rect(0, len, 5, 4, '#4a4440'); g.set(2, len + 4, '#4a4440'); break; }
    case 'p_cobweb': g = new PG(16, 16); for (let k = 0; k < 5; k++) g.line(0, 0, 15 - k * 3, k * 3 + 2, '#8a8a90'); for (const r of [5, 9, 13]) for (let a = 0; a < 1.6; a += 0.12) g.set(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), '#6a6a72'); break;
    case 'p_roots': { const len = 14 + rng.int(0, 20); g = new PG(14, len); for (let k = 0; k < 4; k++) { let x = 3 + k * 3; for (let y = 0; y < len - k * 3; y++) { if (y % 4 === 0) x += rng.int(-1, 1); g.set(clamp(x, 0, 13), y, k % 2 ? '#3a2a1a' : '#4a3424'); } } break; }
    case 'p_vines': { const len = 18 + rng.int(0, 20); g = new PG(10, len); for (let y = 0; y < len; y++) { const x = 4 + Math.round(Math.sin(y / 4) * 2); g.set(x, y, shade(pal.top, -0.2)); if (y % 5 === 2) { g.set(x + 1, y, pal.top2); g.set(x - 1, y + 1, pal.top); } } break; }
    case 'p_fern': g = new PG(18, 12); for (let k = -4; k <= 4; k++) g.line(9, 11, 9 + k * 2, 11 - (9 - Math.abs(k)), k % 2 ? pal.top : shade(pal.top, -0.25)); break;
    case 'p_stump': g = new PG(16, 12); g.rect(2, 3, 12, 9, woodD); g.rect(3, 4, 10, 7, wood); g.ell(8, 3, 6, 2, woodL); g.ell(8, 3, 3, 1, wood); g.line(1, 11, 4, 8, woodD); g.line(15, 11, 12, 8, woodD); break;
    case 'p_anvil': g = new PG(18, 12); g.rect(1, 1, 16, 3, '#4a4a52'); g.rect(1, 1, 16, 1, '#7a7a84'); g.rect(6, 4, 6, 5, '#3a3a40'); g.rect(3, 9, 12, 3, '#3a3a40'); g.poly([[17, 1], [18, 2], [17, 4]], '#4a4a52'); break;
    case 'p_crate': g = new PG(16, 16); g.rect(0, 0, 16, 16, woodD); g.rect(1, 1, 14, 14, wood); g.line(1, 1, 14, 14, woodD); g.line(14, 1, 1, 14, woodD); g.rect(1, 1, 14, 1, woodL); break;
    case 'p_barrel': g = new PG(14, 18); g.ell(7, 9, 6, 8, wood, (x, y, dx) => dx < -0.4 ? woodD : dx > 0.5 ? woodL : wood); for (const y of [3, 9, 15]) g.rect(1, y, 12, 1, '#4a4440'); break;
    case 'p_sack': g = new PG(14, 12); g.ell(7, 7, 6, 5, '#8a7a5a', (x, y, dx) => dx < -0.3 ? '#6a5a40' : '#8a7a5a'); g.rect(6, 0, 3, 3, '#6a5a40'); break;
    case 'p_cauldron': g = new PG(18, 16); g.ell(9, 10, 8, 6, '#2a2a30', (x, y, dx) => dx > 0.4 ? '#4a4a54' : '#2a2a30'); g.rect(2, 4, 14, 2, '#4a4a54'); g.rect(3, 5, 12, 1, '#7aff90'); g.rect(3, 14, 2, 2, '#2a2a30'); g.rect(13, 14, 2, 2, '#2a2a30'); lights.push([9, 5]); break;
    case 'p_crystal': g = new PG(14, 18); for (const [x, h, w] of [[3, 10, 2], [6, 17, 3], [10, 12, 2]]) { g.rect(x, 18 - h, w, h, shade(pal.accent, -0.3)); g.rect(x, 18 - h, 1, h - 1, shade(pal.accent, 0.4)); g.set(x + (w > 2 ? 1 : 0), 18 - h - 1, '#ffffff'); } lights.push([7, 6]); break;
    case 'p_geode': g = new PG(16, 10); g.ell(8, 6, 7, 4, stD); g.ell(8, 6, 4, 2, shade(pal.accent, -0.2)); g.set(7, 5, '#ffffff'); lights.push([8, 6]); break;
    case 'p_icicle': { const len = 6 + rng.int(0, 10); g = new PG(8, len); for (let y = 0; y < len; y++) { const w = Math.max(1, Math.round((len - y) / len * 4)); g.rect(4 - Math.floor(w / 2), y, w, 1, y % 3 ? shade(pal.accent, -0.2) : shade(pal.accent, 0.3)); } break; }
    case 'p_crystalhang': g = new PG(12, 14); for (const [x, h] of [[2, 8], [5, 13], [8, 9]]) { g.rect(x, 0, 2, h, shade(pal.accent, -0.3)); g.set(x, h - 1, '#ffffff'); } lights.push([6, 10]); break;
    case 'p_statue': g = new PG(16, 34); g.rect(2, 28, 12, 6, stD); g.rect(3, 27, 10, 1, stL); g.poly([[5, 27], [3, 12], [8, 6], [13, 12], [11, 27]], st, (x) => x < 6 ? stD : x > 10 ? stL : st); g.ell(8, 6, 3, 4, st); g.ell(8, 7, 2, 2, '#0c0a10'); g.set(7, 7, shade(pal.accent, 0.2)); g.set(9, 7, shade(pal.accent, 0.2)); break;
    case 'p_urn': g = new PG(12, 14); g.ell(6, 8, 5, 5, '#6a4a34', (x, y, dx) => dx < -0.3 ? '#4a3424' : '#7a5a40'); g.rect(4, 1, 4, 3, '#6a4a34'); g.rect(3, 1, 6, 1, '#8a6a4a'); g.rect(2, 8, 8, 1, '#c8a050'); break;
    case 'p_lantern': g = new PG(8, 22); g.rect(3, 0, 2, 12, '#3a3632'); g.rect(1, 12, 6, 8, '#3a3632'); g.rect(2, 13, 4, 6, '#ffd890'); g.rect(1, 20, 6, 1, '#4a4640'); lights.push([4, 16]); break;
    case 'p_pillar': g = new PG(16, 30); g.rect(2, 26, 12, 4, stD); g.rect(4, 8, 8, 18, st); g.rect(4, 8, 2, 18, stL); g.rect(10, 8, 2, 18, stD); g.poly([[4, 8], [6, 3], [9, 6], [12, 2], [12, 8]], st); break;
    case 'p_rubble': g = new PG(18, 8); for (let k = 0; k < 6; k++) { const x = rng.int(0, 14), w = rng.int(3, 5); g.rect(x, 8 - rng.int(2, 5), w, 8, k % 2 ? st : stD); g.rect(x, 8 - 5, w, 1, stL); } break;
    case 'p_tomb': g = new PG(14, 18); g.rect(1, 6, 12, 12, st); g.ell(7, 6, 6, 5, st); g.rect(1, 6, 2, 12, stL); g.rect(11, 6, 2, 12, stD); g.rect(4, 8, 6, 1, stD); g.rect(4, 11, 6, 1, stD); g.rect(0, 16, 14, 2, shade(pal.top, -0.3)); break;
    case 'p_cross': g = new PG(12, 22); g.rect(5, 2, 2, 20, woodD); g.rect(1, 6, 10, 2, woodD); g.rect(5, 2, 1, 20, wood); break;
    case 'p_banner_pole': g = new PG(14, 34); g.rect(1, 0, 2, 34, woodD); g.poly([[3, 2], [13, 4], [3, 14]], '#6a2a2a', (x, y) => nz(x, y, 8) > 0.85 ? null : '#6a2a2a'); break;
    default: g = new PG(4, 4);
  }
  g.outline(OUTLINE); s = { c: g.toCanvas(), lights }; propCache.set(key, s); return s;
}
