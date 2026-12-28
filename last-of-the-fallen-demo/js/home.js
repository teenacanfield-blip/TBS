// ===== Hearth Lane: a home of your own, familiars at play, your own bed, and a run-down shop you mend and keep =====
// A gate on the village street leads to Hearth Lane. There:
//  - an empty plot where you build a cottage (and later make it bigger), then furnish it from the Carpenter's plans;
//  - your familiars live there and play with the toys you set out. Playing is how they grow: each level makes
//    everything a familiar gives you 10% stronger, and its own attacks and health stronger too;
//  - your bed: sleep, wake with full health and glow, fallen familiars back, and a new day begins;
//  - an old boarded-up shop. Buy it, clear it, mend it, then put gear on its shelves and villagers buy it while you are away.
'use strict';
const HOME_SIZES = [22, 32, 44], HOME_BUILD = 400, HOME_GROW = [0, 1200, 3000], HOME_VARIANT = [12, 13, 17];
const SHOP_PRICE = 600, SHOP_FIXES = ['rubble0', 'rubble1', 'rubble2', 'roof', 'counter', 'stand0', 'stand1', 'stand2', 'sign'];
const SHOP_STANDS = [5, 8, 11, 14, 17], SHOP_MAX_STANDS = 5, SHOP_STAND_COST = 250;
const PRICE_MODES = [['Fair', 1.3, 0.16, 'Sells quickly. A little more than a smith pays.'], ['High', 1.7, 0.09, 'Sells now and then.'], ['Steep', 2.2, 0.05, 'Sells slowly, for a lot.']];
const FAM_MAX = 10, PLAYS_PER_DAY = 3, LANE_GATE_X = 31;
const HOME_WALLS = [['Limewash', '#9a8468'], ['Sage', '#7e8a6a'], ['Dusk blue', '#6a7488'], ['Rose', '#94706e'], ['Ochre', '#a08a58'], ['Plum', '#7a6478'], ['Ash grey', '#7e7a74']];
const HOME_FLOORS = [['Oak boards', null], ['Dark walnut', ['#4a3220', '#422c1c', '#523824', '#3a2616', '#4a301e']], ['Pale birch', ['#a08a64', '#96805c', '#a8926a', '#8c7654', '#9c8660']], ['Stone flags', 'stone']];

// ---------- what is saved ----------
function homeOf() { const s = G.save; if (!s.home) s.home = { built: false, lv: 0, wall: 0, floor: 0, furn: [], store: [] }; return s.home; }
function shopOf() { const s = G.save; if (!s.myshop) s.myshop = { owned: false, fix: {}, stands: [null, null, null], till: 0, mode: 0, clock: 0, sold: 0, away: 0, awayG: 0, name: '' }; return s.myshop; }
const shopOpen = () => { const s = shopOf(); return s.owned && SHOP_FIXES.every(k => s.fix[k]); };
const shopName = () => shopOf().name || ((G.save.name || 'Wanderer') + '\'s Wares');
const shelfCons = g => !!(g && g.cons);
const standPrice = g => shelfCons(g) ? Math.max(5, Math.round(TOOLS[g.cons].cost * PRICE_MODES[shopOf().mode][1] / 5) * 5) : Math.round(gearPrice(g) * PRICE_MODES[shopOf().mode][1] / 5) * 5; // for a stack: the price of one
const shelfName = g => shelfCons(g) ? TOOLS[g.cons].name + (g.n > 1 ? ' x' + g.n : '') : gearName(g);
const shelfPriceTxt = g => standPrice(g) + (shelfCons(g) && g.n > 1 ? ' each' : '');
const consCap = (c, k) => (TOOLS[k].max || 1) + (c.perm && c.perm.satchel ? 3 : 0);

// ---------- familiars grow by playing ----------
function famRec(c, k) { c.famLv = c.famLv || {}; return c.famLv[k] || (c.famLv[k] = { lv: 1, xp: 0, plays: 0, day: -1 }); }
const famNeed = lv => 30 + lv * 25;
const famMul = (c, k) => 1 + 0.1 * ((c && c.famLv && c.famLv[k] ? c.famLv[k].lv : 1) - 1);
function famToday(c, k) { const r = famRec(c, k), d = G.save.day || 0; if (r.day !== d) { r.day = d; r.plays = 0; } return r; }
function famGain(c, k, n) {
  const r = famRec(c, k); if (r.lv >= FAM_MAX) return 0; r.xp += n;
  while (r.lv < FAM_MAX && r.xp >= famNeed(r.lv)) {
    r.xp -= famNeed(r.lv); r.lv++; Audio2.fx('levelup');
    UI.banner(FAMILIARS[k].name + ' is now level ' + r.lv + '!', 'Everything it gives you is ' + Math.round((famMul(c, k) - 1) * 100) + '% stronger, and so are its own attacks and health.');
  }
  if (r.lv >= FAM_MAX) r.xp = 0; return n;
}
// its gifts, its health and its attacks all scale with its level
{ const o = Player.prototype.famBuff; Player.prototype.famBuff = function (type) { const b = o.call(this, type); return b ? b * famMul(this.char, type) : 0; }; }
{ const o = attachFamiliar; attachFamiliar = function (p) {
  o(p); const f = p.fam; if (!f) return; const m = 1 + 0.12 * (famRec(p.char, f.type).lv - 1); if (m === 1) return;
  const full = f.hp >= f.maxHp; f.maxHp = Math.round(f.maxHp * m); f.hp = full ? f.maxHp : Math.min(f.maxHp, f.hp);
}; }
let FAM_HIT_MUL = 0;
{ const o = hitEnemy; hitEnemy = function (e, d) { if (FAM_HIT_MUL) arguments[1] = Math.round(d * FAM_HIT_MUL); return o.apply(this, arguments); }; }
{ const u = Familiar.prototype.update, a = Familiar.prototype.attack;
  const atHome = () => G.room && G.room.id === 'home0'; // at home your familiar is off playing in the house, not at your side
  const dr = Familiar.prototype.draw, li = Familiar.prototype.light; Familiar.prototype.draw = function () { if (!atHome()) return dr.apply(this, arguments); }; Familiar.prototype.light = function () { return atHome() ? { r: 0, color: '#000000', a: 0 } : li.apply(this, arguments); };
  Familiar.prototype.update = function () { if (atHome()) { const o = this.owner; this.x = o.cx; this.y = o.y; this.mode = 'follow'; return; } FAM_HIT_MUL = 1 + 0.12 * (famRec(this.owner.char, this.type).lv - 1); try { return u.apply(this, arguments); } finally { FAM_HIT_MUL = 0; } };
  Familiar.prototype.attack = function () { const n = G.shots.length, m = 1 + 0.12 * (famRec(this.owner.char, this.type).lv - 1); const r = a.apply(this, arguments); for (let i = n; i < G.shots.length; i++) if (G.shots[i].dmg) G.shots[i].dmg = Math.round(G.shots[i].dmg * m); return r; };
}
// the Familiar Keeper shows each one's level
{ const o = PANELS.keeper; PANELS.keeper = function () {
  const p = o.apply(this, arguments), it = p.items, c = UI.char();
  p.items = () => it().map(r => r.k && FAMILIARS[r.k] ? Object.assign({}, r, { label: r.label + '  Lv ' + famRec(c, r.k).lv }) : r);
  return p;
}; }

// ---------- furniture ----------
// cat: furn (stands on the floor), wall (hangs), under (rugs, under everything), toy (for familiars; stands on the floor)
const FURN = {
  bed: { name: 'Your bed', cost: 0, cat: 'furn', w: 3, keep: true, act: 'Sleep', desc: 'Sleep to wake with full health and glow. Fallen familiars come back, and a new day begins.' },
  plans: { name: 'Carpenter\'s plans', cost: 0, cat: 'furn', w: 1, keep: true, act: 'Plans', desc: 'Buy, move and put away furniture. Change the walls and floor. Make the house bigger.' },
  table: { name: 'Oak table', cost: 80, cat: 'furn', w: 3, desc: 'A sturdy table with a candle and a mug.', light: [10, -16, '#ffc870'] },
  chair: { name: 'Chair', cost: 35, cat: 'furn', w: 1, desc: 'Something to sit on.' },
  books: { name: 'Bookshelf', cost: 150, cat: 'furn', w: 2, desc: 'Full of old books.' },
  wardrobe: { name: 'Wardrobe', cost: 180, cat: 'furn', w: 2, desc: 'For cloaks that smell of the deep.' },
  fern: { name: 'Potted fern', cost: 45, cat: 'furn', w: 1, desc: 'A green thing that likes the dark.' },
  hearth: { name: 'Stone fireplace', cost: 260, cat: 'furn', w: 4, desc: 'A real fire. Warm light for the whole room.' },
  lamp: { name: 'Standing lantern', cost: 60, cat: 'furn', w: 1, desc: 'A tall lantern on an iron stand.', light: [0, -30, '#ffd080'] },
  trophy: { name: 'Trophy case', cost: 220, cat: 'furn', w: 2, act: 'Look', desc: 'Shows a trophy for every dungeon master you have beaten.' },
  chest: { name: 'Storage chest', cost: 120, cat: 'furn', w: 2, act: 'Stash', desc: 'Opens your stash, the same one the Vaultkeeper keeps.' },
  rug_red: { name: 'Woven rug', cost: 60, cat: 'under', w: 4, desc: 'Red wool, warm under bare feet.' },
  rug_blue: { name: 'Blue runner', cost: 70, cat: 'under', w: 3, desc: 'A long blue rug.' },
  painting: { name: 'Painting of the hills', cost: 70, cat: 'wall', w: 2, desc: 'The hills above, from before the dark.' },
  clock: { name: 'Wall clock', cost: 120, cat: 'wall', w: 1, act: 'Look', desc: 'Keeps count of the days.' },
  tapestry: { name: 'Tapestry', cost: 90, cat: 'wall', w: 2, desc: 'A lantern stitched in gold thread.' },
  jars: { name: 'Jar shelf', cost: 60, cat: 'wall', w: 2, desc: 'Jars of things best not opened.' },
  ball: { name: 'Bouncy ball', cost: 30, cat: 'toy', w: 1, xp: 4, play: 'bounce', desc: 'Familiars chase it about. +4 growth a day.' },
  yarn: { name: 'Yarn basket', cost: 40, cat: 'toy', w: 1, xp: 5, play: 'bounce', desc: 'Balls of yarn to bat around. +5 growth a day.' },
  cushion: { name: 'Pet cushion', cost: 100, cat: 'toy', w: 2, xp: 8, play: 'rest', desc: 'A soft place to curl up. +8 growth a day.' },
  post: { name: 'Scratching post', cost: 90, cat: 'toy', w: 1, xp: 8, play: 'spar', desc: 'Rope-wrapped, for claws and teeth. +8 growth a day.' },
  perch: { name: 'Tall perch', cost: 120, cat: 'toy', w: 1, xp: 10, play: 'perch', desc: 'A high branch to watch the room from. +10 growth a day.' },
  tower: { name: 'Climbing tower', cost: 300, cat: 'toy', w: 2, xp: 18, play: 'perch', desc: 'Platforms, ramps and a hidey-hole. +18 growth a day.' },
  dummy: { name: 'Practice dummy', cost: 220, cat: 'toy', w: 1, xp: 15, play: 'spar', desc: 'A straw foe to fight. +15 growth a day.' }
};
const FURN_CATS = [['furn', 'Furniture'], ['toy', 'Familiar toys'], ['wall', 'For the walls'], ['under', 'Rugs']];
const layerOf = k => FURN[k].cat === 'toy' ? 'furn' : FURN[k].cat;
const toyXpToday = () => Math.min(60, homeOf().furn.reduce((s, f) => s + (FURN[f.k] && FURN[f.k].xp || 0), 0));
const toyCount = () => homeOf().furn.filter(f => FURN[f.k] && FURN[f.k].cat === 'toy').length;

// furniture sprites, drawn pixel by pixel
const _furnSpr = {};
function furnSprite(k) {
  if (_furnSpr[k]) return _furnSpr[k];
  const pg = (w, h, f) => { const g = new PG(w, h); f(g); g.outline(OUTLINE); return g.toCanvas(); };
  const OAK = '#6a4a30', OAKL = '#8a6440', OAKD = '#3e2818', OAKH = '#a07850', IRON = '#4a4a52', IRONL = '#7a7a84';
  let c;
  switch (k) {
    case 'bed': { const m = makeCanvas(36, 28); drawBed(m.x, 0, 28); c = m.c; break; }
    case 'plans': c = pg(16, 26, g => { g.rect(7, 10, 2, 14, OAK); g.rect(7, 10, 1, 14, OAKL); g.rect(4, 23, 8, 3, OAKD); g.poly([[1, 10], [15, 6], [15, 9], [1, 13]], OAKL); g.rect(3, 4, 11, 6, '#e8dcc0'); g.rect(3, 4, 11, 1, '#fff4e0'); for (let i = 0; i < 4; i++) g.rect(4 + i * 2, 6, 1, 3, '#5a7ab0'); g.rect(9, 5, 4, 1, '#5a7ab0'); g.rect(12, 7, 1, 2, '#c84040'); }); break;
    case 'table': c = pg(40, 24, g => { g.rect(0, 6, 40, 3, OAK); g.rect(0, 6, 40, 1, OAKH); g.rect(2, 9, 36, 3, OAKD); g.rect(3, 12, 3, 12, OAK); g.rect(34, 12, 3, 12, OAK); g.rect(3, 12, 1, 12, OAKL); g.rect(34, 12, 1, 12, OAKL);
      g.rect(9, 2, 3, 4, '#e8e0c8'); g.set(10, 1, '#ffe070'); g.set(10, 0, '#fff4c0'); g.rect(8, 5, 5, 1, '#a08040'); g.rect(27, 2, 5, 4, '#8a8a90'); g.rect(27, 2, 5, 1, '#b8b8c0'); g.rect(32, 3, 1, 2, '#8a8a90'); }); break;
    case 'chair': c = pg(12, 22, g => { g.rect(0, 0, 3, 22, OAK); g.rect(0, 0, 1, 22, OAKL); g.rect(3, 3, 1, 1, OAKD); g.rect(1, 3, 2, 1, OAKH); g.rect(0, 5, 3, 1, OAKD); g.rect(0, 11, 12, 3, OAK); g.rect(0, 11, 12, 1, OAKH); g.rect(9, 14, 3, 8, OAK); g.rect(9, 14, 1, 8, OAKL); }); break;
    case 'books': { const m = makeCanvas(30, 46), x = m.x, R = (cl, a, b, w, h) => { x.fillStyle = cl; x.fillRect(a, b, w, h); };
      R(OUTLINE, 0, 0, 30, 46); R(OAKD, 1, 1, 28, 44); R(OAK, 1, 1, 28, 2); R(OAKH, 1, 1, 28, 1); R(OAK, 1, 1, 2, 44); R(OAK, 27, 1, 2, 44);
      for (const sy of [15, 29, 43]) { R(OAK, 3, sy, 24, 2); R(OAKL, 3, sy, 24, 1); }
      [[4, 14], [4, 28], [4, 42]].forEach(([bx, by], i) => drawBookRow(R, bx, by, 22, 10, new RNG('homebooks' + i)));
      c = m.c; break; }
    case 'wardrobe': c = pg(30, 46, g => { g.rect(0, 2, 30, 44, OAK); g.rect(0, 0, 30, 3, OAKD); g.rect(0, 0, 30, 1, OAKH); g.rect(2, 5, 12, 36, OAKL); g.rect(16, 5, 12, 36, OAKL); g.rect(3, 6, 10, 34, OAK); g.rect(17, 6, 10, 34, OAK);
      g.rect(13, 20, 1, 4, '#d8b36a'); g.rect(16, 20, 1, 4, '#d8b36a'); g.rect(1, 42, 28, 2, OAKD); g.rect(2, 44, 3, 2, OAKD); g.rect(25, 44, 3, 2, OAKD); }); break;
    case 'fern': c = pg(16, 24, g => { g.poly([[3, 14], [13, 14], [11, 23], [5, 23]], '#a0583a'); g.rect(3, 14, 10, 2, '#c07048'); g.rect(4, 18, 8, 1, '#7a3e28');
      for (const [a, l, cl] of [[-2.4, 11, '#3e7a3a'], [-1.9, 12, '#4e8a40'], [-1.3, 12, '#5a9a48'], [-0.8, 11, '#4e8a40'], [-1.6, 9, '#6aaa50'], [-2.8, 8, '#3e7a3a'], [-0.4, 8, '#3e7a3a']]) for (let i = 0; i < l; i++) { const t = i / l; g.set(8 + Math.cos(a) * i, 14 + Math.sin(a) * i + t * t * 5, cl); if (i % 2) g.set(8 + Math.cos(a) * i + 1, 14 + Math.sin(a) * i + t * t * 5, cl); } }); break;
    case 'hearth': { const m = makeCanvas(56, 66), x = m.x, R = (cl, a, b, w, h) => { x.fillStyle = cl; x.fillRect(a, b, w, h); };
      R(OUTLINE, 3, 4, 50, 62); R('#5a5048', 4, 5, 48, 61); for (let yy = 5; yy < 66; yy += 6) for (let xx = 4 + ((yy / 6) % 2) * 5; xx < 52; xx += 10) { R('#4a4038', xx, yy, 1, 6); R('#4a4038', xx - 5, yy, 10, 1); R('#6a6058', xx - 4, yy + 1, 8, 1); }
      R(OUTLINE, 0, 0, 56, 6); R('#6a5a48', 1, 1, 54, 4); R('#8a7a64', 1, 1, 54, 1); R(OUTLINE, 11, 31, 34, 35); R('#140c08', 12, 32, 32, 34); R('#2a1a10', 12, 32, 32, 3); c = m.c; break; }
    case 'lamp': c = pg(12, 36, g => { g.rect(5, 10, 2, 24, IRON); g.rect(5, 10, 1, 24, IRONL); g.rect(2, 33, 8, 3, IRON); g.rect(3, 0, 6, 2, IRON); g.rect(2, 2, 8, 8, IRON); g.rect(3, 3, 6, 6, '#ffd070'); g.rect(4, 4, 2, 3, '#fff4d8'); g.rect(5, 2, 2, 8, IRON); }); break;
    case 'trophy': c = pg(30, 34, g => { g.rect(0, 0, 30, 34, OAKD); g.rect(0, 0, 30, 2, OAKH); g.rect(2, 3, 26, 26, '#1e2830'); g.rect(2, 3, 26, 1, '#3a4a58'); g.rect(2, 15, 26, 1, OAK); g.rect(2, 29, 26, 4, OAK); g.rect(3, 4, 1, 10, '#5a6a78'); }); break;
    case 'chest': c = pg(26, 16, g => { g.rect(0, 3, 26, 13, OAK); g.rect(1, 0, 24, 4, OAKL); g.rect(1, 0, 24, 1, OAKH); g.rect(0, 6, 26, 1, OAKD); for (const bx of [4, 20]) g.rect(bx, 0, 2, 16, IRON); g.rect(11, 5, 4, 4, '#d8b36a'); g.set(12, 7, OUTLINE); }); break;
    case 'rug_red': c = pg(62, 4, g => { g.rect(2, 0, 58, 3, '#8a2e2e'); for (let i = 3; i < 59; i += 4) g.set(i, 1, '#c8a060'); g.rect(2, 0, 58, 1, '#a84a3a'); for (let i = 0; i < 62; i += 2) { g.set(i < 31 ? 0 : 61, 1, '#d8c8a0'); } g.rect(0, 1, 2, 1, '#d8c8a0'); g.rect(60, 1, 2, 1, '#d8c8a0'); }); break;
    case 'rug_blue': c = pg(46, 4, g => { g.rect(1, 0, 44, 3, '#2e4a7a'); g.rect(1, 0, 44, 1, '#4a6a9a'); for (let i = 3; i < 44; i += 6) g.rect(i, 1, 2, 1, '#e8dcc0'); }); break;
    case 'painting': c = pg(28, 22, g => { g.rect(0, 0, 28, 22, '#8a6430'); g.rect(0, 0, 28, 1, '#c8a060'); g.rect(2, 2, 24, 18, '#5a7a9a'); g.rect(2, 2, 24, 6, '#8aa8c0');
      g.poly([[2, 14], [9, 8], [15, 13], [20, 9], [26, 14], [26, 20], [2, 20]], '#4a6a40'); g.poly([[2, 17], [12, 13], [26, 17], [26, 20], [2, 20]], '#3a5a34'); g.rect(19, 4, 3, 3, '#f0e8c0'); }); break;
    case 'clock': c = pg(14, 24, g => { g.rect(2, 8, 10, 16, OAK); g.rect(4, 12, 6, 10, '#2a1a10'); g.ell(7, 7, 6, 6, OAKD); g.ell(7, 7, 5, 5, '#e8dcc0'); g.line(7, 7, 7, 3, OUTLINE); g.line(7, 7, 10, 7, OUTLINE); g.rect(6, 16, 2, 5, '#d8b36a'); }); break;
    case 'tapestry': c = pg(26, 40, g => { g.rect(0, 0, 26, 2, OAKD); g.rect(2, 2, 22, 34, '#5a2a4a'); g.rect(4, 4, 18, 30, '#6a3458'); g.poly([[2, 36], [7, 39], [13, 36], [19, 39], [24, 36]], '#5a2a4a');
      g.rect(12, 9, 2, 3, '#d8b36a'); g.rect(10, 12, 6, 9, '#d8b36a'); g.rect(11, 13, 4, 7, '#ffe8a0'); g.rect(10, 21, 6, 2, '#d8b36a'); for (let i = 4; i < 22; i += 3) { g.set(i, 5, '#d8b36a'); g.set(i, 32, '#d8b36a'); } }); break;
    case 'jars': c = pg(30, 16, g => { g.rect(0, 12, 30, 2, OAK); g.rect(0, 12, 30, 1, OAKH); g.rect(3, 14, 2, 2, OAKD); g.rect(25, 14, 2, 2, OAKD);
      [[2, 7, '#5ac060'], [9, 9, '#c83040'], [15, 6, '#3a90d8'], [22, 8, '#e0b030']].forEach(([x0, h, cl]) => { g.rect(x0, 12 - h, 5, h, cl); g.rect(x0, 12 - h, 5, 1, '#d8c8a8'); g.set(x0 + 1, 13 - h + 1, '#ffffff'); }); }); break;
    case 'ball': c = pg(9, 9, g => { g.ell(4, 4, 4, 4, '#d84848'); g.rect(0, 4, 9, 1, '#f0e8d8'); g.set(2, 2, '#ff9a8a'); }); break;
    case 'yarn': c = pg(16, 12, g => { g.poly([[0, 5], [15, 5], [13, 11], [2, 11]], '#8a6a40'); for (let i = 1; i < 15; i += 2) g.set(i, 7, '#6a4a2a'); g.ell(5, 4, 3, 3, '#c85a8a'); g.ell(10, 3, 3, 3, '#5a8ac8'); g.line(12, 4, 15, 8, '#5a8ac8'); }); break;
    case 'cushion': c = pg(28, 9, g => { g.ell(14, 5, 13, 4, '#6a4a8a'); g.ell(14, 4, 10, 2, '#8a6aaa'); for (const tx of [3, 25]) g.set(tx, 5, '#d8b36a'); }); break;
    case 'post': c = pg(14, 32, g => { g.rect(1, 29, 12, 3, OAK); g.rect(1, 29, 12, 1, OAKH); g.rect(4, 4, 6, 25, '#c8a870'); for (let y = 5; y < 29; y += 2) g.rect(4, y, 6, 1, '#a88850'); g.rect(1, 1, 12, 3, OAK); g.rect(1, 1, 12, 1, OAKH); g.line(9, 6, 12, 12, '#d84848'); g.set(12, 13, '#d84848'); }); break;
    case 'perch': c = pg(18, 46, g => { g.rect(3, 43, 12, 3, OAK); g.rect(8, 4, 2, 40, OAKL); g.rect(8, 4, 1, 40, OAKH); g.rect(1, 3, 16, 2, OAK); g.rect(1, 3, 16, 1, OAKH); g.set(2, 5, '#5a9a48'); g.set(15, 5, '#5a9a48'); g.rect(13, 5, 2, 3, '#4e8a40'); }); break;
    case 'tower': c = pg(30, 54, g => { g.rect(6, 4, 4, 50, '#c8a870'); g.rect(20, 18, 4, 36, '#c8a870'); for (let y = 6; y < 54; y += 3) { g.rect(6, y, 4, 1, '#a88850'); if (y > 18) g.rect(20, y, 4, 1, '#a88850'); }
      g.rect(0, 0, 18, 4, '#6a4a8a'); g.rect(0, 0, 18, 1, '#8a6aaa'); g.rect(14, 14, 16, 4, '#6a4a8a'); g.rect(14, 14, 16, 1, '#8a6aaa'); g.rect(0, 30, 20, 10, '#6a4a8a'); g.ell(10, 35, 4, 3, '#2a1a3a'); g.rect(0, 51, 30, 3, OAK); }); break;
    case 'dummy': c = pg(16, 34, g => { g.rect(7, 18, 2, 14, OAK); g.rect(3, 31, 10, 3, OAKD); g.ell(8, 12, 6, 7, '#c8a860'); for (let y = 6; y < 19; y += 2) g.rect(3, y, 10, 1, '#a88840'); g.ell(8, 4, 4, 4, '#d8b870'); g.rect(6, 3, 1, 1, OUTLINE); g.rect(9, 3, 1, 1, OUTLINE); g.rect(2, 10, 12, 2, '#8a6a30'); g.rect(5, 15, 6, 1, '#c83040'); }); break;
  }
  return (_furnSpr[k] = c);
}
ENT.furn = class extends Ent { // a piece of your furniture
  init() { const F = FURN[this.k]; this.w = F.w * TS; this.h = 16; this.interactable = !!F.act; this.prompt = F.act || ''; this.jig = 0; }
  sprPos() {
    const F = FURN[this.k], c = furnSprite(this.k), x = this.x + Math.round((this.w - c.width) / 2);
    const y = F.cat === 'wall' ? this.y + 16 - 58 - c.height : F.cat === 'under' ? this.y + 16 - 2 : this.y + 16 - c.height;
    return { c, x, y };
  }
  update() { super.update(); if (this.jig > 0) this.jig--; if (this.k === 'clock') this.prompt = 'Look (day ' + ((G.save.day || 0) + 1) + ')'; }
  interact(p) {
    if (this.k === 'bed') return UI.converse('Your bed', { say: 'Soft, warm, and yours.', opts: [{ t: 'Sleep until morning.', act: () => { G._wakeAt = 'morning'; homeSleep(); } }, { t: 'Sleep until night.', act: () => { G._wakeAt = 'night'; homeSleep(); } }, { t: 'Not yet.' }] });
    if (this.k === 'plans') return UI.open(PANELS.homePlans());
    if (this.k === 'chest') return openInventoryFor(p || G.players[0], 'bank');
    if (this.k === 'clock') return UI.talk(null, ['Tick, tock. This is day ' + ((G.save.day || 0) + 1) + ' since you came home to Hearth Lane.']);
    if (this.k === 'trophy') { const n = (G.save.cleared || []).filter(Boolean).length; return UI.talk(null, [n ? n + ' trophies, one for every dungeon master you have beaten.' : 'Empty, for now. Beat a dungeon master and its trophy will stand here.']); }
  }
  draw(ctx, cx, cy) {
    const s = this.sprPos(); let ox = 0, oy = 0; if (this.jig > 0) { ox = Math.round(Math.sin(this.t * 0.9) * 2); if (this.k === 'ball') oy = -Math.round(Math.abs(Math.sin(this.t * 0.25)) * 8); }
    ctx.drawImage(s.c, Math.round(s.x - cx + ox), Math.round(s.y - cy + oy));
    if (this.k === 'trophy') { const n = Math.min(20, (G.save.cleared || []).filter(Boolean).length); for (let i = 0; i < n; i++) { const tx = Math.round(s.x - cx) + 4 + (i % 10) * 2 + (i % 10 > 4 ? 2 : 0), ty = Math.round(s.y - cy) + (i < 10 ? 9 : 21); ctx.fillStyle = '#e8dcc0'; ctx.fillRect(tx, ty, 2, 2); ctx.fillStyle = '#d8b36a'; ctx.fillRect(tx, ty + 3, 2, 3); } }
  }
  light() { const L = FURN[this.k].light; return L ? { r: 50, color: L[2], a: 0.8, flicker: 0.1, dx: L[0], dy: L[1] } : null; }
};
ENT.homefire = class extends ENT.hearth { init() { super.init(); this.fcx = this.x + 8; } };

// ---------- your familiars at home ----------
ENT.pet = class extends Ent {
  init() { this.interactable = true; this.w = 12; this.h = 12; this.state = 'idle'; this.pt = 0; this.happyT = 0; this.face = 1; this.tx = this.x; this.ty = this.y; this.vy = 0; }
  get cx() { return this.x; } get cy() { return this.y; }
  floorY() { return 13 * TS - 12; }
  pick() {
    const toys = G.ents.filter(e => e.type === 'furn' && FURN[e.k].cat === 'toy' && !G.ents.some(q => q !== this && q.type === 'pet' && q.toy === e && q.state === 'play'));
    if (toys.length && R.chance(0.8)) {
      const e = R.pick(toys), s = e.sprPos(), F = FURN[e.k]; this.toy = e; this.state = 'go';
      if (F.play === 'perch') { const tops = e.k === 'tower' ? [[s.x + 9, s.y - 4], [s.x + 22, s.y + 10], [s.x + 10, s.y + 34]] : [[s.x + 9, s.y - 3]]; [this.tx, this.ty] = R.pick(tops); }
      else if (F.play === 'rest') { this.tx = s.x + s.c.width / 2; this.ty = s.y - 5; }
      else { this.tx = s.x + (R.chance(0.5) ? -8 : s.c.width + 8); this.ty = this.floorY(); }
    } else { this.toy = null; this.state = 'go'; this.tx = R.range(5 * TS, (G.room.w - 3) * TS); this.ty = R.range(8 * TS, this.floorY()); }
  }
  update() {
    this.t++; const c = this.owner, k = this.fam, r = famToday(c, k);
    this.prompt = (r.plays >= PLAYS_PER_DAY ? 'Pet ' : 'Play with ') + FAMILIARS[k].name + ' (Lv ' + r.lv + ')';
    if (this.happyT > 0) { // playing with you: loops around you, hearts everywhere
      const p = this.with, a = this.t * 0.16; this.happyT--; this.x = lerp(this.x, p.cx + Math.cos(a) * 16, 0.25); this.y = lerp(this.y, p.y + 4 + Math.sin(a) * 9, 0.25); this.face = Math.cos(a) < 0 ? 1 : -1;
      if (this.t % 10 === 0) FX.add({ x: this.x, y: this.y - 6, vx: R.range(-0.3, 0.3), vy: -0.6, color: '#ff7088', life: 40, alpha: 0.9, drag: 0.98 });
      if (this.happyT === 0) this.finishPlay(); return;
    }
    if (this.state === 'idle') { if (--this.pt <= 0) this.pick(); this.y += Math.sin(this.t / 18) * 0.15; return; }
    if (this.state === 'go') {
      const dx = this.tx - this.x, dy = this.ty - this.y, d = Math.hypot(dx, dy); this.face = dx < 0 ? -1 : 1;
      if (d < 2) { this.state = this.toy ? 'play' : 'idle'; this.pt = this.toy ? R.int(180, 360) : R.int(60, 160); this.bx = this.x; this.by = this.y; return; }
      const sp = Math.min(d, 1.1); this.x += dx / d * sp; this.y += dy / d * sp + Math.sin(this.t / 7) * 0.2; return;
    }
    if (this.state === 'play') {
      const F = this.toy && FURN[this.toy.k]; if (!F || --this.pt <= 0) { this.state = 'idle'; this.pt = R.int(30, 90); return; }
      if (F.play === 'bounce') { this.y = this.by - Math.abs(Math.sin(this.t / 8)) * 10; this.x = this.bx + Math.sin(this.t / 30) * 6; if (this.t % 16 < 8) this.toy.jig = 4; this.face = this.toy.cx < this.x ? -1 : 1; }
      else if (F.play === 'spar') { this.x = this.bx + Math.sin(this.t / 4) * 6; this.face = this.toy.cx < this.x ? -1 : 1; if (this.t % 24 === 0) { this.toy.jig = 8; FX.burst(this.toy.cx, this.y, '#c8a870', 3); } }
      else if (F.play === 'rest') { this.y = this.by + Math.sin(this.t / 30); if (this.t % 70 === 0) FX.text(this.x + 4, this.y - 8, 'z', '#c8d0ff'); }
      else { this.y = this.by + Math.sin(this.t / 22) * 0.8; if (this.t % 120 === 0) this.face *= -1; }
    }
  }
  interact(p) {
    const c = this.owner, k = this.fam, r = famToday(c, k);
    if (r.plays >= PLAYS_PER_DAY) { UI.talk(null, [FAMILIARS[k].name + ' leans into your hand, worn out from playing.', 'Sleep, and it will be ready to play again tomorrow.']); FX.add({ x: this.x, y: this.y - 8, vx: 0, vy: -0.5, color: '#ff7088', life: 40, alpha: 0.9 }); return; }
    this.happyT = 150; this.with = p; this.state = 'idle'; Audio2.fx('pet', 1);
  }
  finishPlay() {
    const c = this.owner, k = this.fam, r = famToday(c, k), n = 10 + 2 * Math.min(10, toyCount()); r.plays++;
    const before = r.lv; famGain(c, k, n); this.state = 'idle'; this.pt = 30;
    if (r.lv === before) UI.toast('You played with ' + FAMILIARS[k].name + '. It grew +' + n + (r.lv < FAM_MAX ? ' (' + r.xp + '/' + famNeed(r.lv) + ' to level ' + (r.lv + 1) + ')' : '') + '.');
  }
  draw(ctx, cx, cy) {
    const fr = familiarSprites(this.fam)[Math.floor(this.t / 9) % 3].c, x = Math.round(this.x - 9 - cx), y = Math.round(this.y - 10 - cy);
    ctx.save(); if (this.face < 0) { ctx.translate(x * 2 + 18, 0); ctx.scale(-1, 1); }
    ctx.globalAlpha = 0.85; ctx.drawImage(fr, x, y); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.15; ctx.drawImage(fr, x, y - 1); ctx.restore();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  light() { return { r: 22, color: FAMILIARS[this.fam].color, a: 0.3 }; }
};

// ---------- sleeping ----------
function homeSleep() {
  UI.open({ full: true, t: 0, handle() { this.t++; if (this.t === 70) homeWake(); if (this.t >= 170) { UI.close(); homeRefresh(); homeMorning(); } return true; },
    draw(ctx) { const t = this.t, a = t < 40 ? t / 40 : t > 130 ? (170 - t) / 40 : 1; ctx.fillStyle = 'rgba(4,3,8,' + a.toFixed(3) + ')'; ctx.fillRect(0, 0, G.vw, G.vh);
      if (t > 20 && t < 140) { ctx.globalAlpha = Math.min(1, (t - 20) / 30, (140 - t) / 20); for (let i = 0; i < 3; i++) { const zt = (t + i * 30) % 90; drawText(ctx, 'z', G.vw / 2 + 10 + i * 6 + zt / 8, G.vh / 2 - 10 - zt / 3, '#c8d0ff', { scale: 1 + (i === 2 ? 1 : 0) }); }
        if (t > 75) drawText(ctx, 'Day ' + ((G.save.day || 0) + 1), G.vw / 2, G.vh / 2 + 14, C_HI, { align: 'center', scale: 2, outline: OUTLINE }); ctx.globalAlpha = 1; } } });
  Audio2.fx('shrine', 0.6);
}
let _morning = null;
function homeWake() {
  G.save.day = (G.save.day || 0) + 1; const xp = toyXpToday(), seen = new Set(); let lines = [];
  for (const p of G.players) if (!p.remote) {
    if (p.downed) { p.downed = false; p.reviveT = 0; }
    p.hp = p.maxHp(); p.glow = p.maxGlow(); p.char.hp = p.hp; p.windUsed = false;
    const c = p.char; if (seen.has(c)) continue; seen.add(c);
    for (const k of c.familiars || []) famGain(c, k, xp + 5);
  }
  reviveFamiliars();
  _morning = xp ? 'Your familiars played with their toys: each grew +' + (xp + 5) + '.' : 'Your familiars look bored. Toys from the Carpenter\'s plans would help them grow.';
  saveGame(true);
}
function homeMorning() { if (!_morning) return; UI.banner('Good morning', 'Health and glow are full. ' + _morning); _morning = null; }

// ---------- rooms ----------
function homeRefresh() { // rebuild the room you are in after a change, keeping everyone where they stand
  if (!G.room) return; const id = G.room.id, at = G.players.map(p => [p.x, p.y, p.face]);
  roomCache.delete(id); loadRoom(id, 'start');
  G.players.forEach((p, i) => { if (at[i]) { p.x = at[i][0]; p.y = at[i][1]; p.face = at[i][2]; p.vx = p.vy = 0; } });
}
const homeStamp = id => id === 'home0' ? JSON.stringify(homeOf()) : id === 'shop0' ? JSON.stringify([shopOf().fix, shopOf().stands.length, shopOf().owned]) : JSON.stringify([homeOf().built, homeOf().lv, shopOf().owned, shopOf().fix.sign, shopOf().name]);
{ const o = getRoom; getRoom = function (id) {
  if (id !== 'lane0' && id !== 'home0' && id !== 'shop0') return o.apply(this, arguments);
  const st = homeStamp(id); let r = roomCache.get(id);
  if (!r || r._stamp !== st) { r = id === 'lane0' ? buildLane() : id === 'home0' ? buildHomeRoom() : buildShopRoom(); r._stamp = st; roomCache.set(id, r); }
  return r;
}; }
function buildLane() {
  const W = 56, H = 24, base = 19, b = new Builder(W, H);
  for (let x = 1; x < W - 1; x++) { const top = 3 + Math.round(Math.abs(Math.sin(x / 9 + 2)) * 2); for (let y = top; y < base; y++) b.set(x, y, T_AIR); }
  b.marker('start', 4, base - 1); b.marker('gate', 4, base - 1); b.marker('home', 17, base - 1); b.marker('shop', 39, base - 1);
  b.ent('lanegate', 4, base - 1, { to: 'v0', at: 'lane', back: true });
  for (const lx of [10, 28, 49]) b.ent('structure', lx, base - 1, { kind: 'lamppost', behind: true });
  b.ent('homeplot', 17, base - 1, {});
  b.ent('shopfront', 39, base - 1, {}); b.ent('shopsign', 33, base - 1, {});
  b.ent('structure', 46, base - 1, { kind: 'p_barrel', variant: 2, behind: true }); b.ent('structure', 47, base - 1, { kind: 'p_crate', variant: 1, behind: true });
  b.ent('sign', 7, base - 1, { text: 'Hearth Lane. A quiet place to make a home, and an old shop that could be made to work again.' });
  return finishRoom(b, { id: 'lane0', kind: 'village', style: 'rock', region: 0, villageIndex: 0, name: 'Hearth Lane', sub: 'a quiet lane behind Lanternrest', song: 'village', ambient: 0.8 });
}
function buildHomeRoom() {
  const h = homeOf(), W = HOME_SIZES[h.lv] || 22, H = 16, fl = 13, b = new Builder(W, H);
  b.fill(1, 2, W - 2, fl - 2, T_AIR); b.marker('start', 3, fl - 1); b.marker('door', 3, fl - 1);
  b.ent('housedoor', 2, fl - 1, { leave: true, to: 'lane0', at: 'home', k: 0 });
  const order = { under: 0, wall: 1, furn: 2, toy: 2 };
  for (const f of h.furn.slice().sort((a, c) => order[FURN[a.k].cat] - order[FURN[c.k].cat])) {
    if (!FURN[f.k]) continue; b.ent('furn', f.x, fl - 1, { k: f.k });
    if (f.k === 'hearth') b.ent('homefire', f.x + 1.5, fl - 1, { kind: 'fire' });
  }
  return finishRoom(b, { id: 'home0', kind: 'house', style: 'house', region: 0, villageIndex: 0, role: 0, home: true, name: (G.save.name || 'Your') + '\'s Home', sub: 'Hearth Lane', song: 'village', ambient: 0.9 });
}
function buildShopRoom() {
  const s = shopOf(), W = 30, H = 16, fl = 13, b = new Builder(W, H), f = s.fix;
  b.fill(1, 2, W - 2, fl - 2, T_AIR); b.marker('start', 3, fl - 1); b.marker('door', 3, fl - 1);
  b.ent('housedoor', 2, fl - 1, { leave: true, to: 'lane0', at: 'shop', k: 0 });
  s.stands.forEach((g, i) => { if (i < 3 && !f['stand' + i]) b.ent('repair', SHOP_STANDS[i], fl - 1, { what: 'stand', i }); else b.ent('stand', SHOP_STANDS[i], fl - 1, { i }); });
  if (!f.roof) b.ent('repair', 15, fl - 1, { what: 'roof' });
  if (f.counter) { b.ent('counter', 22, fl - 1, { role: 9 }); b.ent('till', 24, fl - 1, {}); } else b.ent('repair', 23, fl - 1, { what: 'counter' });
  [9, 15, 20].forEach((x, i) => { if (!f['rubble' + i]) b.ent('rubble', x, fl - 1, { i }); });
  return finishRoom(b, { id: 'shop0', kind: 'house', style: 'house', region: 0, villageIndex: 0, role: 1, myshop: true, name: shopOpen() ? shopName() : 'The Old Shop', sub: shopOpen() ? 'your shop on Hearth Lane' : 'dust, rubble, and promise', song: 'village', ambient: 0.9 });
}
// the back walls of your home (your colours) and of the shop (shabby until it is mended)
{ const o = renderHouseWall; renderHouseWall = function (room) {
  if (!room.home && !room.myshop) return o.apply(this, arguments);
  const W = room.w * TS, H = room.h * TS, fy = 13 * TS, { c, x } = makeCanvas(W, H), rng = new RNG('mywall' + room.id), fixed = room.myshop ? shopOpen() : true;
  drawHouseWallBase(x, W, H, fy, room.home ? HOME_WALLS[homeOf().wall][1] : fixed ? '#8a7a66' : '#6e6252');
  const P = (cl, a, b2, w, h) => { x.fillStyle = cl; x.fillRect(a, b2, w, h); };
  for (let bx = 448; bx < W - 8; bx += 112) { P('#24160c', bx - 5, 37, 10, fy - 37); P('#3e2818', bx - 4, 37, 8, fy - 37); P('#5e4028', bx - 4, 37, 1, fy - 37); } // posts along a bigger house
  const win = (wx, wy, boarded) => { P('#24160c', wx - 3, wy - 3, 38, 44); P('#141c34', wx, wy, 32, 38); P('#1e2a4a', wx, wy + 22, 32, 16); P('#e8e4d0', wx + 20, wy + 6, 5, 5); P('#141c34', wx + 22, wy + 5, 4, 4);
    for (let k = 0; k < 6; k++) P('#c8d0ff', wx + rng.int(1, 30), wy + rng.int(1, 20), 1, 1); P('#0e1426', wx, wy + 28, 32, 10); P('#24160c', wx + 15, wy, 2, 38); P('#24160c', wx, wy + 18, 32, 2);
    if (boarded) for (const [a, b2] of [[4, 8], [2, 22]]) { P(OUTLINE, wx - 4, wy + a, 40, 7); P('#6a4a30', wx - 3, wy + a + 1, 38, 5); P('#8a6440', wx - 3, wy + a + 1, 38, 1); P('#b8a890', wx, wy + a + 3, 1, 1); P('#b8a890', wx + 33, wy + a + 3, 1, 1); } };
  win(80, 78, !fixed); if (room.w > 26) win(W - 120, 78, false);
  drawFancyDoor(x, 26, fy - 44, 28, 44, { glow: true });
  for (let lx = 176; lx < W - 40; lx += 112) { P('#2a2a2e', lx, 38, 1, 22); P('#2a2a2e', lx - 3, 60, 7, 2); P('#2a2a2e', lx - 3, 69, 7, 2); P('#2a2a2e', lx - 3, 62, 1, 7); P('#2a2a2e', lx + 3, 62, 1, 7); P(fixed ? '#ffd070' : '#3a3428', lx - 2, 62, 5, 7); }
  if (room.myshop && !fixed) { // cobwebs, stains, a sagging beam
    for (const [wx2, fl2] of [[1, 1], [W - 2, -1]]) for (let k = 0; k < 18; k++) { P('rgba(220,220,230,0.25)', wx2 + fl2 * k, 40 + k, 1, 1); P('rgba(220,220,230,0.2)', wx2 + fl2 * k * 0.5, 40 + k * 1.6, 1, 1); P('rgba(220,220,230,0.18)', wx2 + fl2 * 18 - fl2 * k, 40 + k * 0.3, 1, 1); }
    for (let k = 0; k < 40; k++) P('rgba(30,24,16,0.12)', rng.int(0, W), rng.int(40, fy - 10), rng.int(4, 14), rng.int(6, 20));
  }
  if (room.myshop && fixed) { // the shop's name on a painted board
    const nm = shopName().toUpperCase(), tw = textWidth(nm) + 16, bx = Math.round(W / 2 - tw / 2 + 40);
    P(OUTLINE, bx - 1, 49, tw + 2, 16); P('#5a3c24', bx, 50, tw, 14); P('#7a5434', bx, 50, tw, 1); drawText(x, nm, bx + 8, 54, '#ffe8a0');
  }
  return c;
}; }
{ const o = dressHouseTiles; dressHouseTiles = function (room) {
  o.apply(this, arguments); if (!room.home) return;
  const fl = HOME_FLOORS[homeOf().floor] || HOME_FLOORS[0]; if (!fl[1]) return;
  const x = room.tileCanvas.getContext('2d'), W = room.w * TS, H = room.h * TS, fy = 13 * TS;
  x.fillStyle = '#2a2620'; x.fillRect(0, fy, W, H - fy);
  if (fl[1] !== 'stone') { drawPlanks(x, W, H, fy, room.seed || 7, fl[1]); return; }
  const rng = new RNG('flags'); for (let yy = fy, row = 0; yy < H; yy += 8, row++) { let px = -rng.int(0, 16); while (px < W) { const len = rng.int(16, 30), t = ['#6a645c', '#5e5850', '#746e64', '#625c54'][rng.int(0, 3)];
    x.fillStyle = t; x.fillRect(px + 1, yy + 1, len - 1, 7); x.fillStyle = shade(t, 0.18); x.fillRect(px + 1, yy + 1, len - 1, 1); x.fillStyle = shade(t, -0.2); x.fillRect(px + 1, yy + 7, len - 1, 1); px += len; } }
  x.fillStyle = '#9a9488'; x.fillRect(0, fy, W, 1);
}; }

// ---------- the lane: gate, plot, shop ----------
ENT.lanegate = class extends Ent {
  init() { this.interactable = true; this.w = 32; this.x -= 8; this.prompt = this.back ? 'Back to the village' : 'Hearth Lane'; }
  interact() { Audio2.fx('door', 0.5); G.go(this.to, this.at); }
  draw(ctx, cx, cy) {
    const X = Math.round(this.x + 16 - cx), B = Math.round(this.y + 16 - cy), P = (cl, a, b2, w, h) => { ctx.fillStyle = cl; ctx.fillRect(X + a, B + b2, w, h); };
    for (const px of [-22, 18]) { P(OUTLINE, px - 1, -50, 6, 50); P('#4a3020', px, -49, 4, 49); P('#6a4a30', px, -49, 1, 49); }
    P(OUTLINE, -27, -54, 54, 6); P('#5a3c24', -26, -53, 52, 4); P('#8a6440', -26, -53, 52, 1);
    for (let k = -24; k < 24; k += 3) { const yy = -48 + Math.round(Math.abs(Math.sin(k / 6)) * 2); P(k % 2 ? '#3e7a3a' : '#5a9a48', k, yy, 2, 2); } // ivy on the beam
    const nm = this.back ? 'LANTERNREST' : 'HEARTH LANE', tw = textWidth(nm) + 8; P(OUTLINE, -tw / 2 - 1, -45, tw + 2, 12); P('#7a5434', -tw / 2, -44, tw, 10); P('#9a7048', -tw / 2, -44, tw, 1); drawText(ctx, nm, X, B - 42, '#2a1a0e', { align: 'center' });
    P('#2a2a2e', -10, -46, 1, 2); P('#2a2a2e', 9, -46, 1, 2);
  }
};
ENT.homeplot = class extends Ent {
  init() { this.interactable = true; this.w = 64; this.x -= 24; }
  update() { super.update(); this.prompt = homeOf().built ? 'Enter your home' : 'Empty plot'; }
  interact() {
    const h = homeOf(), c = G.save;
    if (h.built) { Audio2.fx('door', 0.6); G.go('home0', 'door'); return; }
    UI.converse('Empty plot', { say: ['Stakes and a rope mark out a plot of good flat ground, and a pile of timber waits beside it.', 'A note on the timber: "For whoever stays. Build it for ' + HOME_BUILD + ' glimmer and it is yours."'],
      opts: [{ t: 'Build a home here (' + HOME_BUILD + ' glimmer).', go: () => {
        if (c.glimmer < HOME_BUILD) return { say: 'You count your glimmer: ' + c.glimmer + '. Not enough yet.' };
        c.glimmer -= HOME_BUILD; h.built = true; h.lv = 0; h.furn = [{ k: 'plans', x: 5 }, { k: 'ball', x: 8 }, { k: 'rug_red', x: 12 }, { k: 'bed', x: HOME_SIZES[0] - 5 }];
        Audio2.fx('solve'); shake(4); homeRefresh(); UI.banner('Your home is built!', 'Go inside. Your bed, a ball for your familiars, and the Carpenter\'s plans are waiting.'); saveGame(true);
      } }, { t: 'Not now.' }] });
  }
  draw(ctx, cx, cy) {
    const h = homeOf(), X = Math.round(this.x + this.w / 2 - cx), B = Math.round(this.y + 16 - cy);
    if (h.built) { const s = structureSprite('home', G.room.region, HOME_VARIANT[h.lv] || 12).c; ctx.drawImage(s, X - Math.round(s.width / 2), B - s.height); return; }
    const P = (cl, a, b2, w, hh) => { ctx.fillStyle = cl; ctx.fillRect(X + a, B + b2, w, hh); };
    for (const sx of [-34, -12, 12, 34]) { P(OUTLINE, sx - 1, -14, 4, 14); P('#8a6440', sx, -13, 2, 13); }
    P('#c8b080', -34, -11, 70, 1); // rope
    for (let k = 0; k < 4; k++) { P(OUTLINE, -28 + k * 2, -4 - k * 4, 30, 5); P(k % 2 ? '#8a6440' : '#a07850', -27 + k * 2, -3 - k * 4, 28, 3); P('#5a3c24', -27 + k * 2, -1 - k * 4, 28, 1); }
    P(OUTLINE, 18, -24, 16, 12); P('#d8c8a0', 19, -23, 14, 10); P('#8a6440', 25, -12, 2, 12); P('#5a4a30', 21, -20, 10, 1); P('#5a4a30', 21, -17, 8, 1);
  }
};
function shopSprite(fixed) { // the old shop: a two-storey house, boarded up and broken, or mended with an awning
  const key = 'myshop:' + (fixed ? 1 : 0) + ':' + G.room.region; let s = structCache.get(key); if (s) return s;
  const base = structureSprite('home', G.room.region, 15).c, W = base.width, H = base.height, { c, x } = makeCanvas(W, H); x.drawImage(base, 0, 0);
  const P = (cl, a, b2, w, h) => { x.fillStyle = cl; x.fillRect(a, b2, w, h); }, rng = new RNG('shopruin');
  x.globalCompositeOperation = 'source-atop';
  if (!fixed) {
    { const im = x.getImageData(0, 0, W, H), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] > 170 && d[i + 1] > 120 && d[i + 2] < 150) { d[i] = 26; d[i + 1] = 22; d[i + 2] = 20; } x.putImageData(im, 0, 0); } // nobody home: the windows are dark
    P('rgba(20,16,12,0.38)', 0, 0, W, H);
    for (let k = 0; k < 5; k++) { const bx = rng.int(8, W - 34), by = rng.int(Math.round(H * 0.35), H - 22); P(OUTLINE, bx, by, 28, 6); P('#6a4a30', bx + 1, by + 1, 26, 4); P('#8a6440', bx + 1, by + 1, 26, 1); }
    const hx = Math.round(W * 0.6); for (let k = 0; k < 9; k++) P('#0e0a08', hx + rng.int(-6, 6), Math.round(H * 0.12) + k * 2, rng.int(4, 9), 3); // a hole in the roof
    for (let k = 0; k < 60; k++) P(rng.chance(0.5) ? '#3e7a3a' : '#2e5a2a', rng.int(0, 10) + (k % 2 ? W - 12 : 2), rng.int(Math.round(H * 0.3), H - 8), 2, 2); // ivy taking the corners
  } else {
    const ay = H - 44; for (let k = 0; k < W - 16; k += 6) { P(OUTLINE, 8 + k, ay - 1, 6, 9); P(k % 12 ? '#e8dcc0' : '#b83a3a', 9 + k, ay, 4, 7); } P('#5a3c24', 8, ay - 2, W - 16, 2);
  }
  x.globalCompositeOperation = 'source-over';
  s = { c, lights: [] }; structCache.set(key, s); return s;
}
ENT.shopfront = class extends Ent {
  init() { this.interactable = true; this.w = 64; this.x -= 24; }
  update() { super.update(); this.prompt = shopOf().owned ? (shopOpen() ? 'Enter ' + shopName() : 'Enter your shop') : 'Old shop'; }
  interact() {
    const s = shopOf(), c = G.save;
    if (s.owned) { Audio2.fx('door', 0.6); G.go('shop0', 'door'); return; }
    UI.converse('The old shop', { say: ['The windows are boarded and ivy has the corners, but the walls are sound.', 'A faded notice on the door: "FOR SALE. ' + SHOP_PRICE + ' glimmer. Leave it in the box and the key is yours."'],
      opts: [{ t: 'Buy the shop (' + SHOP_PRICE + ' glimmer).', go: () => {
        if (c.glimmer < SHOP_PRICE) return { say: 'You have ' + c.glimmer + ' glimmer. Not enough yet.' };
        c.glimmer -= SHOP_PRICE; s.owned = true; Audio2.fx('chest'); homeRefresh(); UI.banner('The old shop is yours!', 'Go in and fix it up: clear the rubble, patch the roof, mend the counter and shelves, and repaint the sign.'); saveGame(true);
      } }, { t: 'Not now.' }] });
  }
  draw(ctx, cx, cy) { const s = shopSprite(shopOpen()).c, X = Math.round(this.x + this.w / 2 - cx), B = Math.round(this.y + 16 - cy); ctx.drawImage(s, X - Math.round(s.width / 2), B - s.height); }
};
ENT.shopsign = class extends Ent {
  init() { this.interactable = true; }
  update() { super.update(); const s = shopOf(); this.prompt = s.owned && !s.fix.sign ? 'Repaint the sign (80)' : 'Sign'; }
  interact() {
    const s = shopOf(), c = G.save;
    if (!s.owned) return UI.talk(null, ['The sign is too faded to read.']);
    if (s.fix.sign) return UI.talk(null, [shopName() + '. ' + (shopOpen() ? 'Open for business.' : 'Opening soon.')]);
    UI.converse('Shop sign', { say: 'The paint has peeled away to bare wood. One chain has snapped.', opts: [{ t: 'Repaint it and give the shop a name (80 glimmer).', go: () => {
      if (c.glimmer < 80) return { say: 'You need 80 glimmer for paint and a new chain.' };
      c.glimmer -= 80; s.fix.sign = 1; Audio2.fx('clank');
      UI.open({ title: 'Name your shop', text: true, prompt: 'What should the sign say?', value: (G.save.name || 'Wanderer') + '\'s Wares', submit: v => { s.name = (v || '').trim() || shopName(); UI.close(); homeRefresh(); shopCheckOpen(); saveGame(true); } });
    } }, { t: 'Not now.' }] });
  }
  draw(ctx, cx, cy) {
    const s = shopOf(), X = Math.round(this.x + 8 - cx), B = Math.round(this.y + 16 - cy), P = (cl, a, b2, w, h) => { ctx.fillStyle = cl; ctx.fillRect(X + a, B + b2, w, h); };
    P(OUTLINE, -1, -40, 4, 40); P('#5a3c24', 0, -39, 2, 39); P(OUTLINE, -1, -40, 22, 3); P('#5a3c24', 0, -39, 20, 1);
    if (s.fix.sign) { const nm = shopName(), lines = wrapText(nm, 52).slice(0, 2), w = 58, h = 8 + lines.length * 9; P('#2a2a2e', 4, -37, 1, 4); P('#2a2a2e', 16, -37, 1, 4); P(OUTLINE, 10 - w / 2 - 1, -34, w + 2, h + 2); P('#7a5434', 10 - w / 2, -33, w, h); P('#9a7048', 10 - w / 2, -33, w, 1); lines.forEach((l, i) => drawText(ctx, l, X + 10, B - 30 + i * 9, '#ffe8a0', { align: 'center' })); }
    else { P('#2a2a2e', 16, -37, 1, 6); ctx.save(); ctx.translate(X + 16, B - 31); ctx.rotate(0.5); ctx.fillStyle = OUTLINE; ctx.fillRect(-26, -1, 28, 14); ctx.fillStyle = '#6a5a48'; ctx.fillRect(-25, 0, 26, 12); ctx.fillStyle = '#5a4a3a'; ctx.fillRect(-22, 4, 18, 1); ctx.restore(); }
  }
};

// ---------- the shop inside ----------
function shopCheckOpen() {
  if (!shopOpen() || shopOf().opened) return; shopOf().opened = 1; Audio2.fx('levelup');
  UI.banner(shopName() + ' is open!', 'Put gear on the shelves. Villagers will buy it while you are out, and the glimmer waits in the till.');
}
ENT.rubble = class extends Ent {
  init() { this.hittable = true; this.hp = 3; this.w = 28; this.x -= 6; this.interactable = true; this.prompt = 'Rubble (strike it)'; }
  interact() { UI.talk(null, ['Broken plaster, rotten boards and a bird\'s nest. Swing your staff at it to clear it away.']); }
  hit() {
    if (this.gone) return; this.hp--; Audio2.fx('crumble', 0.7); shake(2); FX.burst(this.cx, this.y + 8, '#8a7a66', 10, { up: true });
    if (this.hp <= 0) { this.gone = true; this.hittable = false; this.interactable = false; shopOf().fix['rubble' + this.i] = 1; UI.toast('Cleared!'); FX.burst(this.cx, this.y + 6, '#c8b8a0', 22, { up: true }); shopCheckOpen(); }
  }
  draw(ctx, cx, cy) {
    if (this.gone) return; const X = Math.round(this.x - cx), B = Math.round(this.y + 16 - cy), rng = new RNG('rub' + this.i), n = 4 + this.hp * 4;
    for (let k = 0; k < n; k++) { const w = rng.int(5, 10), h = rng.int(3, 6), a = rng.int(0, 28 - w), b2 = rng.int(1, 4 + this.hp * 3); ctx.fillStyle = OUTLINE; ctx.fillRect(X + a - 1, B - b2 - h - 1, w + 2, h + 2); ctx.fillStyle = rng.pick(['#8a7a66', '#6a5a48', '#7a5434', '#5a4a3a', '#9a8a74']); ctx.fillRect(X + a, B - b2 - h, w, h); }
  }
};
const REPAIRS = { roof: ['Patch the roof', 200, 'Rain and moonlight pour through a hole in the roof. Some shingles and a day\'s work would fix it.'], counter: ['Mend the counter', 150, 'The counter has split down the middle. New boards and it will stand again.'], stand: ['Rebuild the shelf', 100, 'A display shelf, collapsed into a heap of planks.'] };
ENT.repair = class extends Ent {
  init() { const R0 = REPAIRS[this.what]; this.interactable = true; this.prompt = R0[0] + ' (' + R0[1] + ')'; if (this.what === 'counter') { this.w = 6 * TS; this.x -= TS; } if (this.what === 'stand') this.w = 24; }
  interact() {
    const R0 = REPAIRS[this.what], c = G.save, s = shopOf();
    UI.converse(R0[0], { say: R0[2], opts: [{ t: R0[0] + ' (' + R0[1] + ' glimmer).', go: () => {
      if (c.glimmer < R0[1]) return { say: 'You need ' + R0[1] + ' glimmer for the materials.' };
      c.glimmer -= R0[1]; s.fix[this.what === 'stand' ? 'stand' + this.i : this.what] = 1; Audio2.fx('clank'); Audio2.fx('solve'); shake(3); FX.burst(this.cx, this.y, '#d8b36a', 20, { up: true });
      homeRefresh(); shopCheckOpen(); saveGame(true);
    } }, { t: 'Not now.' }] });
  }
  draw(ctx, cx, cy) {
    const X = Math.round(this.x - cx), B = Math.round(this.y + 16 - cy), P = (cl, a, b2, w, h) => { ctx.fillStyle = cl; ctx.fillRect(X + a, B + b2, w, h); };
    if (this.what === 'roof') { // a hole up in the ceiling, a shaft of moonlight, a puddle
      const top = Math.round(2 * TS - cy); ctx.fillStyle = '#0a0e1c'; ctx.fillRect(X - 6, top - 6, 30, 10); ctx.fillStyle = 'rgba(180,200,255,0.07)'; ctx.beginPath(); ctx.moveTo(X - 6, top + 4); ctx.lineTo(X + 24, top + 4); ctx.lineTo(X + 34, B); ctx.lineTo(X - 14, B); ctx.fill();
      P('rgba(120,150,210,0.35)', -10, -1, 36, 2); for (let k = 0; k < 4; k++) if ((G.frame + k * 23) % 60 < 40) P('#a8c0ff', k * 7 - 2, -((G.frame * 3 + k * 40) % (B - top)) - 2, 1, 3);
    } else if (this.what === 'counter') { // split boards on the floor
      ctx.save(); ctx.translate(X + 20, B - 5); ctx.rotate(-0.25); ctx.fillStyle = OUTLINE; ctx.fillRect(-1, -1, 42, 9); ctx.fillStyle = '#5a3c24'; ctx.fillRect(0, 0, 40, 7); ctx.fillStyle = '#7a5434'; ctx.fillRect(0, 0, 40, 1); ctx.restore();
      ctx.save(); ctx.translate(X + 52, B - 3); ctx.rotate(0.3); ctx.fillStyle = OUTLINE; ctx.fillRect(-1, -1, 36, 9); ctx.fillStyle = '#5a3c24'; ctx.fillRect(0, 0, 34, 7); ctx.restore();
      P(OUTLINE, 6, -12, 4, 12); P('#4a3020', 7, -11, 2, 11); P(OUTLINE, 80, -16, 4, 16); P('#4a3020', 81, -15, 2, 15);
    } else { // a collapsed shelf
      P(OUTLINE, 1, -26, 4, 26); P('#4a3020', 2, -25, 2, 25); ctx.save(); ctx.translate(X + 6, B - 8); ctx.rotate(0.6); ctx.fillStyle = OUTLINE; ctx.fillRect(-1, -1, 22, 5); ctx.fillStyle = '#6a4a30'; ctx.fillRect(0, 0, 20, 3); ctx.restore(); P(OUTLINE, 6, -4, 20, 4); P('#6a4a30', 7, -3, 18, 2);
    }
  }
};
ENT.stand = class extends Ent { // a display shelf in your shop: one piece of gear on it, for sale
  init() { this.interactable = true; this.w = 24; }
  item() { return shopOf().stands[this.i]; }
  update() { super.update(); const g = this.item(); this.prompt = g ? shelfName(g) + '  ' + shelfPriceTxt(g) : 'Empty shelf'; }
  interact(p) {
    const s = shopOf(), g = this.item(), c = (p && p.char) || G.save;
    if (g) return UI.converse('Shelf', { say: shelfName(g) + ' sits here, priced at ' + shelfPriceTxt(g) + ' glimmer.', opts: [{ t: 'Take it back.', go: () => { if (shelfCons(g)) { c.inv = c.inv || {}; const room = consCap(c, g.cons) - (c.inv[g.cons] || 0); if (room <= 0) return { say: 'You cannot carry any more ' + TOOLS[g.cons].name + 's.' }; const t = Math.min(room, g.n); c.inv[g.cons] = (c.inv[g.cons] || 0) + t; g.n -= t; if (g.n <= 0) s.stands[this.i] = null; Audio2.fx('select'); return g.n > 0 ? { say: 'You took ' + t + '. The rest would not fit in your pack.' } : undefined; } if (bagUsed(c) >= BAG_SIZE) return { say: 'Your bag is full.' }; s.stands[this.i] = null; c.bag.push(g); Audio2.fx('select'); } }, { t: 'Leave it.' }] });
    if (!shopOpen()) return UI.talk(null, ['Finish fixing up the shop first. Nobody will come in while it looks like this.']);
    UI.open(PANELS.shopStock(this.i, c));
  }
  draw(ctx, cx, cy) {
    const X = Math.round(this.x - cx), B = Math.round(this.y + 16 - cy), P = (cl, a, b2, w, h) => { ctx.fillStyle = cl; ctx.fillRect(X + a, B + b2, w, h); };
    P(OUTLINE, 1, -30, 22, 30); P('#5a3c24', 2, -29, 20, 29); P('#7a5434', 2, -29, 20, 1); P('#3e2818', 4, -27, 16, 14); P('#6a4a30', 2, -13, 20, 2); P('#8a6440', 2, -13, 20, 1); P('#3e2818', 4, -10, 16, 8);
    const g = this.item(); if (g && shelfCons(g)) { const ic = ITEM[g.cons]; if (ic) for (let j = 0; j < Math.min(3, g.n); j++) ctx.drawImage(ic, X + 12 - Math.round(ic.width / 2) + (j - (Math.min(3, g.n) - 1) / 2) * 6, B - 14 - ic.height); P('#ffd860', 5, -12, 14, 1); }
    else if (g) { const ic = gearIcon(g.r, gearSlot(g)); ctx.drawImage(ic, X + 12 - Math.round(ic.width / 2), B - 14 - ic.height); P(RARITY[g.r].col, 5, -12, 14, 1); }
  }
};
function shelfPutCons(i, c, k) { // how many to put out: one, half, or all of them
  const have = c.inv[k] || 0, put = n => { n = Math.min(n, c.inv[k] || 0); if (n <= 0) return; c.inv[k] -= n; if (c.toolSel === k && !c.inv[k]) c.toolSel = null; shopOf().stands[i] = { cons: k, n }; Audio2.fx('coin'); UI.close(); UI.toast(shelfName(shopOf().stands[i]) + ' is on the shelf for ' + standPrice({ cons: k, n: 1 }) + ' each.'); };
  UI.open({ title: TOOLS[k].name, w: 300, h: 150, subtitle: () => 'How many go on the shelf?  You have ' + have + '.', items: () => [
    { label: 'Just one', act: () => put(1) }, ...(have > 2 ? [{ label: 'Half (' + Math.floor(have / 2) + ')', act: () => put(Math.floor(have / 2)) }] : []), ...(have > 1 ? [{ label: 'All of them (' + have + ')', act: () => put(have) }] : []), { label: 'Back', act: () => UI.close() }] });
}
PANELS.shopStock = function (i, c) {
  return { title: 'Put on the shelf', w: 380, h: 240, subtitle: () => shopOpen() ? 'Prices: ' + PRICE_MODES[shopOf().mode][0] + '  (change them at the till)' : 'Customers come once the whole shop is fixed up.',
    items: () => [...bagItems(c).map(g => ({ label: gearName(g), lcol: RARITY[g.r].col, value: () => standPrice(g) + '', vcol: C_HI, act: () => {
      const k = c.bag.indexOf(g); if (k < 0) return; c.bag.splice(k, 1); shopOf().stands[i] = g; Audio2.fx('coin'); UI.close(); UI.toast(gearName(g) + ' is on the shelf for ' + standPrice(g) + '.');
    } })), ...inv2Cons(c).map(k => ({ label: TOOLS[k].name + '  (you have ' + c.inv[k] + ')', lcol: '#ffd860', value: () => standPrice({ cons: k, n: 1 }) + ' each', vcol: C_HI, act: () => shelfPutCons(i, c, k) })),
      ...(bagItems(c).length || inv2Cons(c).length ? [] : [{ label: 'You have nothing to sell.', dis: true }]), { label: 'Back', act: () => UI.close() }] };
};
ENT.till = class extends Ent {
  init() { this.interactable = true; this.prompt = 'Till'; this.w = 20; }
  update() { super.update(); const t = shopOf().till; this.prompt = t ? 'Till (' + t + ')' : 'Till'; }
  interact(p) {
    const s = shopOf(), c = (p && p.char) || G.save, stocked = s.stands.filter(Boolean).length;
    if (!shopOpen()) return UI.talk(null, ['The till works. Fix up the rest of the shop and customers will come.']);
    const node = () => ({ say: [s.till + ' glimmer in the till. ' + stocked + ' of ' + s.stands.length + ' shelves have something on them. ' + s.sold + ' sold so far.'],
      opts: [s.till ? { t: 'Take the glimmer (' + s.till + ').', go: () => { c.glimmer += s.till; FX.text(this.cx, this.y - 8, '+' + s.till, '#ffe080'); s.till = 0; Audio2.fx('coin'); Audio2.fx('chest'); saveGame(true); } } : null,
        { t: 'Prices: ' + PRICE_MODES[s.mode][0] + '. Change them.', go: () => ({ say: 'How much should you ask?', opts: PRICE_MODES.map((m, k) => ({ t: m[0] + ' (' + Math.round(m[1] * 100) + '%): ' + m[3], go: () => { s.mode = k; return node(); } })) }) },
        s.stands.length < SHOP_MAX_STANDS ? { t: 'Build another shelf (' + SHOP_STAND_COST + ').', go: () => { if (c.glimmer < SHOP_STAND_COST) return { say: 'You need ' + SHOP_STAND_COST + ' glimmer.' }; c.glimmer -= SHOP_STAND_COST; s.stands.push(null); Audio2.fx('clank'); homeRefresh(); saveGame(true); } } : null,
        { t: 'Done.' }].filter(Boolean) });
    UI.converse(shopName(), node);
  }
  draw(ctx, cx, cy) {
    const X = Math.round(this.x - cx), B = Math.round(this.y + 16 - cy) - 12, P = (cl, a, b2, w, h) => { ctx.fillStyle = cl; ctx.fillRect(X + a, B + b2, w, h); };
    P(OUTLINE, 2, -11, 16, 11); P('#8a6430', 3, -10, 14, 9); P('#c8a060', 3, -10, 14, 1); P('#2a1a10', 5, -7, 10, 3); P('#d8b36a', 7, -14, 6, 3);
    if (shopOf().till) { P('#ffe080', 6, -6, 2, 1); P('#ffe080', 10, -6, 3, 1); }
  }
};
ENT.customer = class extends Ent { // a villager who walks in, buys what is on a shelf, and leaves
  init() { this.phase = 'in'; this.wait = 0; this.face = 1; this.dest = SHOP_STANDS[this.i] * TS + 4; }
  update() {
    this.t++; if (this.gone) return; const sp = 0.9;
    if (this.phase === 'in') { this.face = 1; this.x += sp; if (this.x >= this.dest) { this.phase = 'look'; this.wait = 80; } }
    else if (this.phase === 'look') { if (--this.wait <= 0) { shopSell(this.i, false, this); this.phase = 'out'; } }
    else { this.face = -1; this.x -= sp; if (this.x <= 2 * TS) { this.gone = true; Audio2.fx('door', 0.3); } }
  }
  draw(ctx, cx, cy) {
    if (this.gone) return; const set = wandererFrames(this.look), fr = this.phase === 'look' ? set.idle[Math.floor(this.t / 18) % set.idle.length] : set.run[Math.floor(this.t / 5) % set.run.length];
    const x = Math.round(this.x + 6 - 18 - cx), y = Math.round(this.y + 16 - 33 - cy); ctx.save(); if (this.face < 0) { ctx.translate(x * 2 + 36, 0); ctx.scale(-1, 1); } ctx.drawImage(fr.c, x, y); ctx.restore();
  }
};
function shopSell(i, away, who) {
  const s = shopOf(), g = s.stands[i]; if (!g) return; const price = standPrice(g), nm = shelfCons(g) ? TOOLS[g.cons].name : gearName(g);
  if (shelfCons(g) && g.n > 1) g.n--; else s.stands[i] = null; s.till += price; s.sold++; // a stack sells one at a time
  if (away) { s.away++; s.awayG += price; if (G.room && (G.room.id === 'lane0' || G.room.kind === 'village')) UI.toast('Your shop sold ' + nm + ' for ' + price + '.'); }
  else { Audio2.fx('coin'); FX.text(who ? who.x + 6 : SHOP_STANDS[i] * TS + 12, (who ? who.y : 11 * TS) - 18, '+' + price, '#ffe080'); }
}
function shopRoll() { // every half minute, each thing on a shelf might sell
  const s = shopOf(), m = PRICE_MODES[s.mode], tier = typeof townTier === 'function' ? townTier() : 0, here = G.room && G.room.id === 'shop0';
  s.stands.forEach((g, i) => {
    if (!g || !R.chance(m[2] * (1 + tier * 0.12))) return;
    if (here) { if (G.ents.some(e => e.type === 'customer' && e.i === i && !e.gone)) return; const e = makeEnt({ type: 'customer', i, x: 2 * TS, y: 12 * TS, look: { pack: R.pick(['wanderer', 'ranger', 'pilgrim', 'mystic', 'tinker']), cloak: R.int(0, 11), trim: R.int(0, 7), eye: R.int(0, 5), lantern: R.int(0, 3), light: R.int(0, 4) } }); e.init(); G.ents.push(e); Audio2.fx('door', 0.3); }
    else shopSell(i, true);
  });
}
{ const o = tick; tick = function () {
  o.apply(this, arguments);
  if (G.state !== 'play' || !G.save || Net.isGuest) return;
  const s = G.save.myshop; if (s && s.owned && shopOpen()) { s.clock = (s.clock || 0) + 1; if (s.clock % 1800 === 0) shopRoll(); }
}; }

// ---------- entering and leaving rooms ----------
{ const o = loadRoom; loadRoom = function (id) {
  if (G.room && G.room.id === 'shop0') for (const e of G.ents) if (e.type === 'customer' && !e.gone && e.phase !== 'out') shopSell(e.i, false, null); // they finish buying as you leave
  const r = o.apply(this, arguments);
  if (G.room && G.room.id === 'home0') {
    const seen = new Set();
    for (const p of G.players) if (!p.remote) { const c = p.char; if (seen.has(c)) continue; seen.add(c);
      for (const k of c.familiars || []) { if (c.famDead && c.famDead[k]) continue; const e = makeEnt({ type: 'pet', fam: k, owner: c, x: R.range(5 * TS, (G.room.w - 3) * TS), y: R.range(9 * TS, 12 * TS) }); e.init(); e._inited = true; G.ents.push(e); } }
  }
  if (G.room && G.room.id === 'shop0') { const s = shopOf(); if (s.away) { UI.toast('While you were away: ' + s.away + ' sold, ' + s.awayG + ' glimmer in the till.'); s.away = 0; s.awayG = 0; } }
  return r;
}; }
// the gate on the village street
{ const o = buildVillage; buildVillage = function (r) {
  const room = o.apply(this, arguments); if (r !== 0) return room; const base = 19;
  room.ents.push({ type: 'lanegate', tx: LANE_GATE_X, ty: base - 1, x: LANE_GATE_X * TS, y: (base - 1) * TS, to: 'lane0', at: 'gate' });
  room.markers.lane = { x: LANE_GATE_X * TS + 8, y: base * TS };
  return room;
}; }

// ---------- the Carpenter's plans ----------
PANELS.homePlans = function () {
  const h = homeOf(), c = G.save, cyc = (key, n, d) => { h[key] = (h[key] + d + n) % n; homeRefresh(); };
  return { title: 'Carpenter\'s Plans', w: 420, h: 240, listFrac: 0.55, subtitle: () => 'Glimmer: ' + c.glimmer + '   \u00B7   ' + h.furn.length + ' pieces out, ' + h.store.length + ' stored',
    side: (ctx, x, y, w, hh, it) => { if (it && it.descr) wrapText(typeof it.descr === 'function' ? it.descr() : it.descr, w).forEach((l, i) => drawText(ctx, l, x, y + i * 10, C_TXT)); },
    items: () => [
      { label: 'Buy furniture', descr: 'Beds, tables, shelves, rugs, pictures, and toys for your familiars. Toys make your familiars grow every night you sleep here.', act: () => UI.open(PANELS.homeBuy()) },
      { label: 'Move a piece', descr: 'Pick up something you own and set it somewhere else.', dis: !h.furn.length, act: () => UI.open(PANELS.homePick('move')) },
      { label: 'Put a piece away', descr: 'Store a piece to make room. Set it out again any time, free.', dis: !h.furn.some(f => !FURN[f.k].keep), act: () => UI.open(PANELS.homePick('store')) },
      { label: 'Set out a stored piece', value: () => h.store.length + '', descr: 'Things you put away.', dis: !h.store.length, act: () => UI.open(PANELS.homePick('unstore')) },
      { label: 'Walls', value: () => HOME_WALLS[h.wall][0], vcol: C_HI, left: () => cyc('wall', HOME_WALLS.length, -1), right: () => cyc('wall', HOME_WALLS.length, 1), act: () => cyc('wall', HOME_WALLS.length, 1), descr: 'Paint the walls. Left and right to choose.' },
      { label: 'Floor', value: () => HOME_FLOORS[h.floor][0], vcol: C_HI, left: () => cyc('floor', HOME_FLOORS.length, -1), right: () => cyc('floor', HOME_FLOORS.length, 1), act: () => cyc('floor', HOME_FLOORS.length, 1), descr: 'Lay a new floor. Left and right to choose.' },
      { label: 'Build on a room', value: () => h.lv >= 2 ? 'done' : HOME_GROW[h.lv + 1] + '', vcol: h.lv < 2 && c.glimmer >= HOME_GROW[h.lv + 1] ? C_HI : C_BAD, dis: h.lv >= 2,
        descr: () => h.lv >= 2 ? 'Your home is as big as it gets.' : 'Make the house wider: ' + HOME_SIZES[h.lv] + ' to ' + HOME_SIZES[h.lv + 1] + ' paces, with room for more furniture and toys.',
        act: () => { const cost = HOME_GROW[h.lv + 1]; if (c.glimmer < cost) { Audio2.fx('wrong'); UI.toast('You need ' + cost + ' glimmer.'); return; } c.glimmer -= cost; h.lv++; Audio2.fx('solve'); shake(4); homeRefresh(); UI.toast('The new room is built!'); saveGame(true); } },
      { label: 'Close', act: () => UI.close() }] };
};
PANELS.homeBuy = function () {
  const c = G.save; let cat = 0;
  const turn = d => { cat = (cat + d + FURN_CATS.length) % FURN_CATS.length; };
  return { title: 'Buy furniture', w: 430, h: 240, listFrac: 0.55, subtitle: () => 'Glimmer: ' + c.glimmer,
    side: (ctx, x, y, w, hh, it) => { if (!it || !it.k) { if (it && it.descr) wrapText(it.descr, w).forEach((l, i) => drawText(ctx, l, x, y + i * 10, C_TXT)); return; } const s = furnSprite(it.k), sc = s.width > w || s.height > 60 ? 1 : 2; ctx.drawImage(s, x, y, s.width * sc, s.height * sc); wrapText(FURN[it.k].desc, w).forEach((l, i) => drawText(ctx, l, x, y + s.height * sc + 6 + i * 10, C_TXT)); },
    items: () => [{ label: 'Kind', value: () => FURN_CATS[cat][1], vcol: C_HI, left: () => turn(-1), right: () => turn(1), act: () => { turn(1); Audio2.fx('menu'); }, descr: 'Left and right: furniture, familiar toys, things for the walls, and rugs.' },
      ...Object.keys(FURN).filter(k => FURN[k].cat === FURN_CATS[cat][0] && FURN[k].cost > 0).map(k => ({ k, label: FURN[k].name, value: () => FURN[k].cost + '', vcol: c.glimmer >= FURN[k].cost ? C_HI : C_BAD,
        act: () => { if (c.glimmer < FURN[k].cost) { Audio2.fx('wrong'); UI.toast('You need ' + FURN[k].cost + ' glimmer.'); return; } UI.close(); homePlace({ k, buy: true }); } })),
      { label: 'Back', act: () => UI.close() }] };
};
PANELS.homePick = function (mode) {
  const h = homeOf(), list = mode === 'unstore' ? h.store.map((k, i) => ({ k, i })) : h.furn.map((f, i) => ({ k: f.k, i, f })).filter(e => mode !== 'store' || !FURN[e.k].keep);
  const title = { move: 'Move which piece?', store: 'Put which piece away?', unstore: 'Set out which piece?' }[mode];
  return { title, w: 360, h: 230, items: () => [...list.map(e => ({ label: FURN[e.k].name, act: () => {
    UI.close();
    if (mode === 'store') { h.furn.splice(h.furn.indexOf(e.f), 1); h.store.push(e.k); Audio2.fx('select'); homeRefresh(); }
    else if (mode === 'move') { h.furn.splice(h.furn.indexOf(e.f), 1); homeRefresh(); homePlace({ k: e.k, back: e.f }); }
    else homePlace({ k: e.k, fromStore: e.i });
  } })), { label: 'Back', act: () => UI.close() }] };
};
function homeFits(k, x) {
  const h = homeOf(), W = HOME_SIZES[h.lv], w = FURN[k].w, L = layerOf(k);
  if (x < 5 || x + w > W - 1) return false;
  return !h.furn.some(f => FURN[f.k] && layerOf(f.k) === L && x < f.x + FURN[f.k].w && f.x < x + w);
}
function homePlace(o) { // carry a piece around the room and set it down
  const h = homeOf(), F = FURN[o.k], W = HOME_SIZES[h.lv], p = UI.actor || G.players.find(q => !q.remote) || G.players[0], c = G.save;
  let x = clamp(Math.round(p.cx / TS - F.w / 2), 5, W - 1 - F.w); if (o.back) x = o.back.x;
  if (!homeFits(o.k, x)) { for (let d = 1; d < W; d++) { if (homeFits(o.k, x + d)) { x += d; break; } if (homeFits(o.k, x - d)) { x -= d; break; } } }
  const pl = { full: true, x,
    handle() {
      if (Input.menu('left')) { this.x = Math.max(5, this.x - 1); Audio2.fx('tick', 0.4); }
      if (Input.menu('right')) { this.x = Math.min(W - 1 - F.w, this.x + 1); Audio2.fx('tick', 0.4); }
      p.x = (this.x + F.w / 2) * TS - p.w / 2 + (F.cat === 'wall' ? 0 : 18); p.vx = 0; p.face = -1;
      if (Input.menu('confirm')) {
        if (!homeFits(o.k, this.x)) { Audio2.fx('wrong'); UI.toast('Something is already there.'); return true; }
        if (o.buy) { if (c.glimmer < F.cost) { Audio2.fx('wrong'); return true; } c.glimmer -= F.cost; Audio2.fx('coin'); }
        if (o.fromStore !== undefined) h.store.splice(o.fromStore, 1);
        h.furn.push({ k: o.k, x: this.x }); UI.close(); Audio2.fx('clank'); homeRefresh(); FX.burst((this.x + F.w / 2) * TS, 12 * TS, '#d8b36a', 12, { up: true }); saveGame(true); return true;
      }
      if (Input.menu('back')) { if (o.back) { h.furn.push(o.back); homeRefresh(); } UI.close(); return true; }
      return true;
    },
    draw(ctx) {
      const cx = Math.round(G.cam.x + G.cam.sx), cy = Math.round(G.cam.y + G.cam.sy), s = furnSprite(o.k), ok = homeFits(o.k, this.x), bx = this.x * TS + Math.round((F.w * TS - s.width) / 2), fy = 13 * TS;
      const y = F.cat === 'wall' ? fy - 58 - s.height : F.cat === 'under' ? fy - 2 : fy - s.height;
      ctx.globalAlpha = 0.5 + Math.sin(G.frame / 8) * 0.15; ctx.drawImage(s, bx - cx, y - cy); ctx.globalAlpha = 1;
      ctx.fillStyle = ok ? 'rgba(120,255,150,0.5)' : 'rgba(255,90,90,0.6)'; ctx.fillRect(this.x * TS - cx, fy - cy + 1, F.w * TS, 2);
      const hint = 'Left/Right Move    A Place' + (o.buy ? ' (' + F.cost + ')' : '') + '    B Cancel'; drawFrame(ctx, G.vw / 2 - 130, G.vh - 34, 260, 24, 0.9);
      drawText(ctx, F.name, G.vw / 2, G.vh - 30, C_HI, { align: 'center' }); drawText(ctx, hint, G.vw / 2, G.vh - 20, ok ? C_TXT : C_BAD, { align: 'center' });
    } };
  UI.open(pl);
}

// ---------- indoors you can walk up and down across the floor, not just along its back edge ----------
// Your feet stay on the floor line for the game's rules; you are just drawn further forward on the boards.
// Walk to the back of the room (near the wall) to use things: beds, shelves, counters, familiars.
const FLOOR_DEPTH = 36, DEPTH_USE = 12;
const indoors = () => G.room && G.room.style === 'house';
{ const u = Player.prototype.update; Player.prototype.update = function () {
  const r = u.apply(this, arguments);
  if (!indoors() || this.remote || this.downed) { this.depth = 0; return r; }
  if (!UI.blocking()) {
    let d = this.depth || 0; const sp = 1.15;
    if (Input.held(this.idx, 'down')) d += sp;
    if (Input.held(this.idx, 'up') && (d >= DEPTH_USE || !this._nearUse())) d -= sp;
    this.depth = clamp(d, 0, FLOOR_DEPTH);
  }
  return r;
}; }
{ const ni = Player.prototype.nearestInteract;
  Player.prototype._nearUse = function () { return ni.call(this); };
  Player.prototype.nearestInteract = function () { return indoors() && (this.depth || 0) >= DEPTH_USE ? null : ni.call(this); };
}
{ const d = Player.prototype.draw; Player.prototype.draw = function (ctx, cx, cy) { return d.call(this, ctx, cx, cy - (indoors() ? this.depth || 0 : 0)); }; }
{ const lp = Player.prototype.lanternPos; Player.prototype.lanternPos = function () { const q = lp.apply(this, arguments); if (indoors() && this.depth) q.y += this.depth; return q; }; }
{ const cl = collectLights; collectLights = function () {
  const L = cl.apply(this, arguments); if (!indoors()) return L;
  for (const p of G.players) if (p.depth) for (const l of L) if (l.r === 40 && l.x === p.cx && l.y === p.cy) l.y += p.depth;
  return L;
}; }
{ const o = loadRoom; loadRoom = function (id) { const same = G.room && G.room.id === id; const r = o.apply(this, arguments); if (!same) for (const p of G.players) p.depth = 0; return r; }; }

// ---------- the shop tells you exactly what is still left to fix ----------
function shopTodo() {
  const f = shopOf().fix, t = [], rub = [0, 1, 2].filter(i => !f['rubble' + i]).length, sh = [0, 1, 2].filter(i => !f['stand' + i]).length;
  if (rub) t.push('clear ' + rub + ' rubble pile' + (rub > 1 ? 's' : '') + ' (strike ' + (rub > 1 ? 'them' : 'it') + ' with your staff)');
  if (!f.roof) t.push('patch the roof');
  if (!f.counter) t.push('mend the counter');
  if (sh) t.push('rebuild ' + sh + ' shel' + (sh > 1 ? 'ves' : 'f'));
  if (!f.sign) t.push('repaint the sign outside, by the door');
  return t;
}
const todoLines = () => { const t = shopTodo(); return t.length ? ['Customers will come once the shop is fixed up. Still to do:', ...t.map(s => '- ' + s[0].toUpperCase() + s.slice(1) + '.')] : []; };
// shelves can be stocked as soon as they are built; customers come when everything is done
{ const i0 = ENT.stand.prototype.interact; ENT.stand.prototype.interact = function (p) {
  if (shopOpen() || this.item()) return i0.call(this, p);
  UI.open(PANELS.shopStock(this.i, (p && p.char) || G.save)); 
}; }
{ const t0 = ENT.till.prototype.interact; ENT.till.prototype.interact = function (p) { if (shopOpen()) return t0.call(this, p); UI.talk(null, todoLines()); }; }
{ const o = loadRoom; loadRoom = function (id) {
  const was = G.room && G.room.id, r = o.apply(this, arguments);
  if (id === 'shop0' && was !== 'shop0' && shopOf().owned && !shopOpen()) { const t = shopTodo(); UI.toast('Still to fix: ' + t.map(s => s.replace(/ \(.*\)/, '').replace(', by the door', '')).join(', ') + '.'); }
  return r;
}; }
