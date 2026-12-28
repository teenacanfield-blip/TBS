// ===== Loot: armor with rarities, how each path wears armor, boss and mini-boss drops, items on the ground,
//       the skill tree, trading between players, and split screen when local players wander apart =====
'use strict';

// ---------- rarity ----------
const RARITY = [
  { name: 'Common', col: '#d2cbbb', mul: 1, aff: 0 },
  { name: 'Uncommon', col: '#6fe07c', mul: 1.15, aff: 1 },
  { name: 'Rare', col: '#5aa8ff', mul: 1.3, aff: 1 },
  { name: 'Ultra Rare', col: '#c47cff', mul: 1.5, aff: 2 },
  { name: 'Legendary', col: '#ffb030', mul: 1.75, aff: 3 }
];
const WEIGHT = { cloth: { name: 'Cloth', word: 'light' }, leather: { name: 'Leather', word: 'medium' }, plate: { name: 'Plate', word: 'heavy' } };
const WTYPES = ['cloth', 'leather', 'plate'];
// the smiths' armor gets a weight too
Object.entries({ coat: 'cloth', padded: 'leather', mossweave: 'cloth', tidescale: 'leather', coral: 'plate', amberbark: 'leather', lanternward: 'plate', cinderplate: 'plate', aegis: 'plate', gloamsteel: 'leather', starwoven: 'cloth' })
  .forEach(([k, t]) => { if (ARMOR[k]) ARMOR[k].type = t; });
// armor only bosses and mini-bosses drop: one of each weight for every biome
const DROP_SETS = [
  ['Mossveil Robe', 'Barkhide Jerkin', 'Bellwarden Plate'],
  ['Rimeweave Shroud', 'Frostpelt Coat', 'Glacier Plate'],
  ['Ashsilk Robe', 'Emberhide Vest', 'Kilnforged Plate'],
  ['Ambergauze Robe', 'Thornhide Jerkin', 'Heartwood Plate'],
  ['Shiverlace Mantle', 'Rimewolf Coat', 'Rimeglass Plate'],
  ['Cinderveil Robe', 'Slaghide Coat', 'Furnaceheart Plate'],
  ['Gloamsilk Raiment', 'Umbral Leathers', 'Fallen King\'s Plate']
];
DROP_SETS.forEach((set, bi) => set.forEach((name, t) => { ARMOR['b' + bi + WTYPES[t][0]] = { name, type: WTYPES[t], drop: true, def: 0, hp: 0 }; }));
function dropBase(type, i) { const k = { cloth: [0.8, 0.45, 1, 0.8], leather: [1.2, 0.55, 1, 0.9], plate: [1.8, 0.62, 2, 1.0] }[type]; return { def: Math.round(k[0] + i * k[1]), hp: Math.round(k[2] + i * k[3]) }; }
const AFFIX = {
  dmg: { roll: r => 4 + r * 3, text: v => '+' + v + '% damage' },
  crit: { roll: r => 2 + r * 2, text: v => '+' + v + '% critical' },
  spd: { roll: r => 3 + r * 2, text: v => '+' + v + '% speed' },
  glow: { roll: r => 8 + r * 4, text: v => '+' + v + ' max glow' },
  vit: { roll: r => 2 + r * 2, text: v => '+' + v + ' max health' }
};
const BAG_SIZE = 25;
// ---------- armor slots: one piece on the head, body, legs and feet ----------
const SLOTS = ['head', 'body', 'legs', 'feet'];
const SLOT_INFO = {
  head: { name: 'Head', mul: 0.45, word: { cloth: 'Hood', leather: 'Cap', plate: 'Helm' } },
  body: { name: 'Body', mul: 1 },
  legs: { name: 'Legs', mul: 0.6, word: { cloth: 'Wraps', leather: 'Leggings', plate: 'Greaves' } },
  feet: { name: 'Feet', mul: 0.35, word: { cloth: 'Slippers', leather: 'Boots', plate: 'Sabatons' } }
};
function gearSlot(g) { return g && SLOTS.includes(g.s) ? g.s : 'body'; }
function rollSlot() { const r = R.next ? R.next() : Math.random(); return r < 0.34 ? 'body' : r < 0.56 ? 'head' : r < 0.78 ? 'legs' : 'feet'; }
function wornIn(c, sl) { ensureGear(c); const u = sl === 'body' ? c.wear : c.worn[sl]; return (u && c.bag.find(g => g.u === u)) || null; }
function wornAll(c) { return SLOTS.map(sl => wornIn(c, sl)).filter(Boolean); }
function isWorn(c, g) { return !!(g && c && (c.wear === g.u || (c.worn && SLOTS.some(sl => c.worn[sl] === g.u)))); }
function takeOff(c, g) { if (!g || !c) return; if (c.wear === g.u) { c.wear = null; c.armor = 'coat'; } if (c.worn) for (const sl of SLOTS) if (c.worn[sl] === g.u) c.worn[sl] = null; }
function heaviestWorn(c) { const ts = wornAll(c).map(g => ARMOR[g.b].type); return ts.includes('plate') ? 'plate' : ts.includes('leather') ? 'leather' : ts.length ? 'cloth' : null; }
let gearSeq = 0;
function gearUid() { return Date.now().toString(36) + (gearSeq++).toString(36) + Math.floor(Math.random() * 46656).toString(36); }
function makeGear(b, r, i, sl) {
  const A = ARMOR[b], RR = RARITY[r], st = A.drop ? dropBase(A.type, i) : { def: A.def, hp: A.hp };
  sl = SLOTS.includes(sl) ? sl : A.drop ? rollSlot() : 'body'; const m = SLOT_INFO[sl].mul;
  const g = { u: gearUid(), b, r, s: sl, def: Math.max(sl === 'body' ? 0 : 1, Math.round((st.def * RR.mul + (r >= 3 ? 1 : 0)) * m)), hp: Math.round(st.hp * RR.mul * m), a: {} };
  const pool = Object.keys(AFFIX); for (let n = 0; n < RR.aff && pool.length; n++) { const k = pool.splice(R.int(0, pool.length - 1), 1)[0]; g.a[k] = AFFIX[k].roll(r); }
  return g;
}
function cleanGear(g) { // anything that came over the network is checked before it goes in a bag
  if (!g || typeof g !== 'object' || typeof g.b !== 'string' || !ARMOR[g.b]) return null;
  const a = {}; for (const k in AFFIX) if (g.a && +g.a[k] > 0) a[k] = clamp(Math.round(+g.a[k]), 0, 40);
  return { u: gearUid(), b: g.b, s: SLOTS.includes(g.s) ? g.s : 'body', r: clamp(g.r | 0, 0, 4), def: clamp(Math.round(+g.def) || 0, 0, 40), hp: clamp(Math.round(+g.hp) || 0, 0, 60), a };
}
function ensureGear(c) {
  if (!c) return;
  if (!Array.isArray(c.bag)) { c.bag = []; for (const k of (c.ownedArmor || [])) if (k !== 'coat' && ARMOR[k] && !ARMOR[k].drop) { const g = makeGear(k, 0, 0); c.bag.push(g); if (c.armor === k) c.wear = g.u; } }
  if (c.wear && !c.bag.some(g => g.u === c.wear)) { c.wear = null; c.armor = 'coat'; }
  if (!c.worn || typeof c.worn !== 'object') c.worn = {}; for (const sl of ['head', 'legs', 'feet']) if (c.worn[sl] && !c.bag.some(g => g.u === c.worn[sl] && gearSlot(g) === sl)) c.worn[sl] = null;
  if (!c.tree) c.tree = { blade: 0, ward: 0, lantern: 0 }; if (!(c.treePts >= 0)) c.treePts = 0;
}
function wornGear(c) { ensureGear(c); return c.bag.find(g => g.u === c.wear) || null; }
function gearName(g) {
  if (!g) return ARMOR.coat.name; const A = ARMOR[g.b], sl = gearSlot(g); if (sl === 'body') return A.name;
  const w = A.name.split(' '); return (w.length > 1 ? w.slice(0, -1).join(' ') : A.name) + ' ' + SLOT_INFO[sl].word[A.type || 'cloth'];
}
const SLOT_ICON_ART = {
  head: ['...###...', '..#####..', '.#######.', '.#######.', '.##...##.', '.#.....#.', '.#.....#.'],
  legs: ['.#######.', '.#######.', '.###.###.', '.###.###.', '.##...##.', '.##...##.', '.##...##.', '.##...##.', '###...###'],
  feet: ['.##......', '.##......', '.##......', '.###.....', '.######..', '########.', '########.']
};
function slotBaseIcon(sl) {
  if (sl === 'body' || !SLOT_ICON_ART[sl]) return ITEM.armor; const m = gearIconCache(); if (m['base' + sl]) return m['base' + sl];
  const A = SLOT_ICON_ART[sl], g = new PG(A[0].length + 2, A.length + 2);
  A.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') g.set(i + 1, j + 1, i < 3 ? '#5a5f6a' : i > 6 ? '#9aa0ac' : '#8a8f9a'); });
  if (sl === 'head') { g.set(3, 3, '#b8bec8'); g.set(4, 2, '#b8bec8'); g.rect(4, 5, 3, 1, '#d8b36a'); }
  if (sl === 'legs') g.rect(2, 2, 7, 1, '#d8b36a'); if (sl === 'feet') g.rect(2, 5, 3, 1, '#d8b36a');
  return (m['base' + sl] = g.outline(OUTLINE).toCanvas());
}
function gearIconCache() { return gearIconCache.m || (gearIconCache.m = {}); }
function gearIcon(r, sl) {
  sl = SLOTS.includes(sl) ? sl : 'body'; const key = r + sl, m = gearIconCache(); if (m[key]) return m[key];
  const src = slotBaseIcon(sl), c = makeCanvas(src.width, src.height); c.x.drawImage(src, 0, 0); c.x.globalCompositeOperation = 'source-atop'; c.x.globalAlpha = 0.55; c.x.fillStyle = RARITY[r].col; c.x.fillRect(0, 0, src.width, src.height);
  return (m[key] = c.c);
}

// ---------- each path wears armor differently ----------
const FIT = {
  warden: { cloth: { defMul: 0.5, note: 'A Warden in cloth loses half its protection.' } },
  lumen: { leather: { spdMul: 0.9, note: 'Leather weighs a Lumen-Mage down: 10% slower.' }, plate: { spdMul: 0.72, atkMul: 1.25, note: 'Plate crushes a Lumen-Mage: 28% slower and slower swings.' } },
  seeker: { cloth: { defMul: 0.75, note: 'Cloth gives a Seeker a quarter less protection.' }, plate: { spdMul: 0.85, note: 'Plate slows a Seeker down by 15%.' } },
  wayfarer: {}
};
const FIT_GOOD = { warden: ['plate', 'A Warden in plate: +10% defense.'], lumen: ['cloth', 'A Lumen-Mage in cloth: +20 max glow.'], seeker: ['leather', 'A Seeker in leather: +5% speed.'] };
function fitOf(c, type) {
  const f = (FIT[c.cls] && FIT[c.cls][type]) || null;
  if (f && c.tree && c.tree.ward >= 5 && (f.spdMul || f.atkMul)) return { defMul: f.defMul, note: f.defMul ? f.note : 'Born in Armor: this never slows you.' };
  return f || {};
}
function goodFit(c, g) { const F = FIT_GOOD[c.cls]; return !!(g && F && ARMOR[g.b].type === F[0]); }
function fitNote(c, type) { const f = fitOf(c, type); if (f.note) return f.note; const F = FIT_GOOD[c.cls]; if (F && F[0] === type) return F[1]; return c.cls === 'wayfarer' ? 'A Wayfarer wears anything without trouble.' : 'Your path wears this without trouble.'; }
function armorStats(c) {
  let def = 0, hp = 0;
  for (const g of wornAll(c)) { const f = fitOf(c, ARMOR[g.b].type); let d = g.def * (f.defMul || 1); if (goodFit(c, g) && c.cls === 'warden') d *= 1.1; def += d; hp += g.hp + (g.a.vit || 0); }
  return { def: Math.round(def), hp };
}
function gearDesc(c, g) {
  const A = ARMOR[g.b], aff = Object.keys(g.a).map(k => AFFIX[k].text(g.a[k]));
  return RARITY[g.r].name + ' ' + WEIGHT[A.type].name.toLowerCase() + ' ' + SLOT_INFO[gearSlot(g)].name.toLowerCase() + ' armor (' + WEIGHT[A.type].word + ').  Defense ' + g.def + (g.hp ? ',  health +' + g.hp : '') + (aff.length ? '.  ' + aff.join(', ') : '') + '.  ' + fitNote(c, A.type);
}
function setWear(p, c, g, sl) { // g null takes off whatever is in slot sl (the body when no slot is named)
  ensureGear(c); sl = g ? gearSlot(g) : (SLOTS.includes(sl) ? sl : 'body'); const was = wornIn(c, sl);
  if (sl === 'body') { c.wear = g ? g.u : null; c.armor = g ? g.b : 'coat'; } else c.worn[sl] = g ? g.u : null;
  if (p) { p.hp = Math.min(p.hp, p.maxHp()); if (g) { const f = fitOf(c, ARMOR[g.b].type); UI.toast(f.note ? f.note : 'You put on the ' + gearName(g) + '.'); } else UI.toast(was ? 'You take off the ' + gearName(was) + '.' : 'Nothing to take off.'); }
}

// ---------- the skill tree: three branches, points come from dungeon bosses ----------
const TREE = {
  blade: { name: 'Blade', col: '#ff9a70', desc: 'Your staff hits harder and faster.', nodes: [
    ['Keen Edge', '+10% staff damage.', 1], ['Weak Spots', '+6% critical chance.', 1], ['Quick Hands', 'Swing 10% faster.', 1], ['Heavy Blows', '+15% staff damage.', 1], ['Reaper', '+20% damage and +5% critical chance.', 2]] },
  ward: { name: 'Bulwark', col: '#9ad0ff', desc: 'A tougher body and better protection.', nodes: [
    ['Thick Skin', '+8 max health.', 1], ['Braced', '+2 defense.', 1], ['Iron Heart', '+12 max health.', 1], ['Fortress', '+3 defense.', 1], ['Born in Armor', 'No armor ever slows you down, whatever your path.', 2]] },
  lantern: { name: 'Lantern', col: '#ffe08a', desc: 'Your skills burn brighter.', nodes: [
    ['Kindle', 'Skills deal 15% more damage.', 1], ['Thrift', 'Skills cost 15% less glow.', 1], ['Deep Flame', '+25 max glow.', 1], ['Wildfire', 'Skills deal 25% more damage.', 1], ['Undying Flame', 'Glow slowly refills by itself. Skills +10%.', 2]] }
};
const tr = (c, b) => (c.tree && c.tree[b]) || 0;

// ---------- player stats: armor, rarity bonuses, path fit and the tree ----------
{
  const P = Player.prototype, wrap = (name, fn) => { const o = P[name]; P[name] = function () { return fn.call(this, o.apply(this, arguments)); }; };
  const aff = (p, k) => wornAll(p.char).reduce((n, g) => n + (g.a[k] || 0), 0);
  wrap('maxHp', function (v) { const c = this.char; return v + (tr(c, 'ward') >= 1 ? 8 : 0) + (tr(c, 'ward') >= 3 ? 12 : 0); });
  wrap('defense', function (v) { const c = this.char; return v + (tr(c, 'ward') >= 2 ? 2 : 0) + (tr(c, 'ward') >= 4 ? 3 : 0); });
  wrap('damage', function (v) { const c = this.char, t = tr(c, 'blade'); return Math.round(v * (1 + aff(this, 'dmg') / 100 + (t >= 1 ? 0.1 : 0) + (t >= 4 ? 0.15 : 0) + (t >= 5 ? 0.2 : 0))); });
  wrap('critChance', function (v) { const t = tr(this.char, 'blade'); return v + aff(this, 'crit') / 100 + (t >= 2 ? 0.06 : 0) + (t >= 5 ? 0.05 : 0); });
  wrap('speed', function (v) { const c = this.char, g = wornGear(c), ht = heaviestWorn(c), f = ht ? fitOf(c, ht) : {}; return v * (1 + aff(this, 'spd') / 100) * (f.spdMul || 1) * (goodFit(c, g) && c.cls === 'seeker' ? 1.05 : 1); });
  wrap('atkCool', function (v) { const c = this.char, ht = heaviestWorn(c), f = ht ? fitOf(c, ht) : {}; return Math.round(v * (f.atkMul || 1) * (tr(c, 'blade') >= 3 ? 0.9 : 1)); });
  wrap('maxGlow', function (v) { const c = this.char; return v + aff(this, 'glow') + (tr(c, 'lantern') >= 3 ? 25 : 0) + (goodFit(c, wornGear(c)) && c.cls === 'lumen' ? 20 : 0); });
  P.skillMul = function () { const t = tr(this.char, 'lantern'); return 1 + (t >= 1 ? 0.15 : 0) + (t >= 4 ? 0.25 : 0) + (t >= 5 ? 0.1 : 0); };
  P.skillCost = function (S) { return Math.round(S.cost * (tr(this.char, 'lantern') >= 2 ? 0.85 : 1)); };
  const oh = P.applyHits; P.applyHits = function (hb, dmg, dir, opts) { if (opts && opts.skill) dmg = Math.round(dmg * this.skillMul()); return oh.call(this, hb, dmg, dir, opts); };
  const ou = P.update; P.update = function () { const r = ou.apply(this, arguments); if (!this.remote && !this.downed && tr(this.char, 'lantern') >= 5 && this.glow < this.maxGlow()) this.glow = Math.min(this.maxGlow(), this.glow + 0.03); return r; };
}

// ---------- rarity rolls: a better dungeon rating, a later dungeon and a harder difficulty all push it up ----------
function rollRarity(stars, i) {
  const dm = { baby: -0.6, noob: -0.3, pro: 0, god: 0.3, impossible: 0.6 }[(G.save && G.save.difficulty) || 'pro'] || 0;
  let r = Math.floor((stars - 1) + (i / 19) * 1.2 + dm + R.range(-0.5, 1.1)); if (R.chance(0.04 * stars)) r++;
  return clamp(r, 0, 4);
}
function pickBase(c, i) { const F = FIT_GOOD[c.cls], t = F && R.chance(0.6) ? F[0] : R.pick(WTYPES); return 'b' + Math.min(DROP_SETS.length - 1, biomeOf(clamp(i, 0, 19))) + t[0]; } // the catacombs and the heart share the last set

// ---------- items lying on the ground (any player can pick up what nobody owns) ----------
const Drops = {
  list(id) { id = id || (G.room && G.room.id); G.dropsBy = G.dropsBy || {}; return id ? (G.dropsBy[id] = G.dropsBy[id] || []) : []; },
  spawn(g, x, y, owner, o = {}) {
    const d = { id: o.id || gearUid(), g, x, y, vx: o.vx !== undefined ? o.vx : R.range(-1.2, 1.2), vy: o.vy !== undefined ? o.vy : -3.5, owner: owner === undefined ? null : owner, dropper: o.dropper, lock: o.lock || 0, t: 0 };
    this.list(o.room).push(d); return d;
  },
  remove(id) { for (const k in (G.dropsBy || {})) G.dropsBy[k] = G.dropsBy[k].filter(d => d.id !== id); },
  canTake(p, d) { return !d.pending && (d.owner === null || d.owner === p.idx || d.t > 3600) && !(d.lock > 0 && d.dropper === p.idx); },
  update() {
    if (!G.room) return; const L = this.list();
    for (const d of L) {
      d.t++; if (d.lock > 0) d.lock--;
      const b = { x: d.x - 4, y: d.y - 8, w: 8, h: 8, vx: d.vx, vy: d.vy }; moveBody(b, d.vx, d.vy); d.x = b.x + 4; d.y = b.y + 8;
      if (b.onGround) { d.vx *= 0.7; d.vy = 0; } else d.vy = Math.min(d.vy + 0.25, 4);
      if (UI.blocking() || G.trans) continue;
      for (const p of G.players) {
        if (p.remote || p.downed || Math.abs(p.cx - d.x) > 10 || Math.abs(p.y + p.h - d.y) > 20 || !this.canTake(p, d)) continue;
        if (p.char.bag && bagUsed(p.char) >= BAG_SIZE) { if (!d.fullT || G.frame - d.fullT > 180) { d.fullT = G.frame; UI.toast('Your bag is full (' + BAG_SIZE + '). Sell, stash or drop something to pick this up.'); } continue; }
        this.take(p, d); break;
      }
    }
  },
  take(p, d) {
    if (Lobby.on) { d.pending = true; d.taker = p; Lobby.send({ t: 'lobby-take', id: d.id }); return; }
    if (Net.connected) Net.send({ k: 'take', id: d.id });
    this.remove(d.id); giveGear(p, d.g);
  },
  draw(ctx, cx, cy) {
    for (const d of this.list()) {
      const col = RARITY[d.g.r].col, x = Math.round(d.x - cx), y = Math.round(d.y - cy), bob = Math.round(Math.sin((G.frame + d.t) / 14) * 1.5), k = 0.28 + Math.sin(G.frame / 12) * 0.08 + d.g.r * 0.05;
      const gr = ctx.createLinearGradient(0, y - 46, 0, y); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(1, rgba(col, k)); ctx.fillStyle = gr; ctx.fillRect(x - 3, y - 46, 6, 46); ctx.fillStyle = rgba(col, k * 0.6); ctx.fillRect(x - 1, y - 46, 2, 46);
      const ic = gearIcon(d.g.r, gearSlot(d.g)); ctx.drawImage(ic, x - Math.floor(ic.width / 2), y - ic.height - 2 + bob);
      if (d.g.r >= 3 && G.frame % 9 === 0) FX.burst(d.x + R.range(-4, 4), d.y - 6, col, 1, { up: true });
      const near = G.players.some(p => !p.remote && Math.abs(p.cx - d.x) < 48 && Math.abs(p.cy - d.y) < 40);
      if (near) { drawText(ctx, gearName(d.g), x, y - 26 + bob, col, { align: 'center', outline: OUTLINE }); if (d.owner !== null && UI.locals().length > 1) drawText(ctx, 'for P' + (d.owner + 1), x, y - 35 + bob, PCOL[d.owner] || C_DIM, { align: 'center', outline: OUTLINE }); }
    }
  }
};
function giveGear(p, g, quiet) {
  const c = p.char; ensureGear(c); if (bagUsed(c) >= BAG_SIZE) return false;
  c.bag.push(g); Audio2.fx(g.r >= 3 ? 'levelup' : 'chest', 0.7); FX.text(p.cx, p.y - 10, RARITY[g.r].name + '!', RARITY[g.r].col); FX.ring(p.cx, p.cy, RARITY[g.r].col, 22);
  if (!quiet) UI.toast((UI.locals().length > 1 ? c.name + ': ' : '') + RARITY[g.r].name + ' ' + gearName(g) + ' picked up. Wear it from your inventory.');
  return true;
}
function bossDrops(i, stars, x, y) {
  const ps = G.players.filter(p => !p.remote); let best = 0;
  ps.forEach((p, k) => { ensureGear(p.char); const g = makeGear(pickBase(p.char, i), rollRarity(stars, i), i); best = Math.max(best, g.r); Drops.spawn(g, x + (k - (ps.length - 1) / 2) * 18, y, ps.length > 1 ? p.idx : null, { vx: (k - (ps.length - 1) / 2) * 0.8 }); });
  setTimeout(() => UI.toast('The guardian dropped armor! Best: ' + RARITY[best].name + '.  (' + starText(stars) + ' runs drop rarer armor.)'), 2500);
}
{ const o = G.onBossDefeated; G.onBossDefeated = function (b) { const i = b.dIndex, run = G.save.run && G.save.run.d === i ? G.save.run : { kills: 0, falls: 0 }, stars = runStars(i, run); const r = o.apply(this, arguments); bossDrops(i, stars, b.cx, b.y + b.h - 4); if (Net.isHost) Net.send({ k: 'bossLoot', i, st: stars }); return r; }; }

// ---------- mini-bosses: one champion per dungeon guards the middle floor ----------
const ELITE_TITLES = { mossling: 'Moss Tyrant', sporefly: 'Spore Queen', shellback: 'Ironshell Brute', thornling: 'Thorn Warlord', wisp: 'Grave Wisp Matron', husk: 'Hollow Champion', imp: 'Imp Overseer', bat: 'Dread Bat', shade: 'Shade Reaver' };
{ const o = buildFloor; buildFloor = function (i, f) {
  const r = o(i, f), F = DUNGEONS[i].floors;
  // no mid-dungeon mini-bosses any more: the boss at the end of each dungeon gives their reward (see abyss.js)
  return r; }; }
function makeElite(e) {
  const cx = e.x + e.w / 2, by = e.y + e.h; e.elite = true; e.eliteName = ELITE_TITLES[e.kind] || 'Champion'; e.w0 = e.w; e.h0 = e.h; e.w = Math.round(e.w * 1.5); e.h = Math.round(e.h * 1.5); e.x = cx - e.w / 2; e.y = by - e.h;
  if (!Net.isGuest) { e.maxHp = e.hp = Math.round(e.maxHp * 6); e.dmg = Math.round(e.dmg * 1.4); e.xp *= 5; } e.homeX = e.x; e.homeY = e.y;
}
{ const o = spawnEnemy; spawnEnemy = function (kind, x, y, lvl, spec) { const e = o(kind, x, y, lvl); if (spec && spec.elite && G.room && !G.save.flags['mb' + G.room.id]) { makeElite(e); setTimeout(() => UI.toast('A mini-boss lurks here: the ' + e.eliteName + '.'), 900); } return e; }; }
{ const o = Enemy.prototype.snap; Enemy.prototype.snap = function () { const s = o.call(this); if (this.elite) s[16] = 1; return s; }; }
{ const o = Net.applyState; Net.applyState = function (d) { o.call(Net, d); for (const s of d.e || []) if (s[16]) { const e = G.enemies.find(q => q.uid === s[0]); if (e && !e.elite) { makeElite(e); e.x = e.tx = s[2]; e.y = e.ty = s[3]; } } }; }
{ const o = Enemy.prototype.draw; Enemy.prototype.draw = function (ctx, cx, cy) {
  if (!this.elite || this.isBoss) return o.call(this, ctx, cx, cy);
  const x = this.x, y = this.y, w = this.w, h = this.h, mx = x + w / 2, by = y + h, bx = Math.round(mx - cx), byy = Math.round(by - cy);
  const pulse = 0.35 + Math.sin(G.frame / 10) * 0.12; ctx.fillStyle = rgba('#c02030', pulse * 0.5); ctx.beginPath(); ctx.ellipse(bx, byy - 1, w * 0.8, 4, 0, 0, 7); ctx.fill();
  this.w = this.w0; this.h = this.h0; this.x = mx - this.w0 / 2; this.y = by - this.h0;
  ctx.save(); ctx.translate(bx, byy); ctx.scale(2, 2); ctx.translate(-bx, -byy); try { o.call(this, ctx, cx, cy); } finally { ctx.restore(); this.x = x; this.y = y; this.w = w; this.h = h; }
  if (!this.dead) { const e = this; G.lateDraw.push(c2 => { const bw = 40, tx = bx - bw / 2, ty = byy - e.h0 * 2 - 12; drawText(c2, e.eliteName, bx, ty - 9, '#ff8a80', { align: 'center', outline: OUTLINE }); c2.fillStyle = OUTLINE; c2.fillRect(tx - 1, ty - 1, bw + 2, 5); c2.fillStyle = '#3a1018'; c2.fillRect(tx, ty, bw, 3); c2.fillStyle = '#e04050'; c2.fillRect(tx, ty, Math.round(bw * clamp(e.hp / e.maxHp, 0, 1)), 3); }); }
}; }
function onMiniBoss(name, x, y, i) {
  if (G.room) G.save.flags['mb' + G.room.id] = 1;
  for (const p of G.players) if (!p.remote) { ensureGear(p.char); p.char.treePts++; FX.text(p.cx, p.y - 16, '+1 skill point', '#ffe08a'); }
  UI.banner('Mini boss defeated', name + ' falls.  Everyone gets +1 skill tree point: spend it from the pause menu or a shrine.'); Audio2.fx('levelup');
  if (x !== undefined) Drops.spawn(makeGear(pickBase(G.players[0].char, i), rollRarity(1 + (R.chance(0.35) ? 1 : 0), i), i), x, y, null);
}
{ const o = killEnemy; killEnemy = function (e) { o(e); if (!e.elite) return; const i = G.room && G.room.dIndex !== undefined ? G.room.dIndex : 0; onMiniBoss(e.eliteName, e.cx, e.y + e.h - 4, i); if (Net.isHost) Net.send({ k: 'mini', name: e.eliteName, room: G.room.id }); }; }

// ---------- online co-op messages for all of this ----------
{ const o = Net.onMsg; Net.onMsg = function (d) {
  switch (d.k) {
    case 'mini': if (!this.isHost) onMiniBoss(String(d.name).slice(0, 30)); return;
    case 'bossLoot': if (!this.isHost) { const me = G.players.find(p => !p.remote); if (me) bossDrops(clamp(d.i | 0, 0, 19), clamp(d.st | 0, 1, 3), me.cx + 30, me.y + me.h - 4); } return;
    case 'drop': { const g = cleanGear(d.g); if (g && G.room && d.room === G.room.id) Drops.spawn(g, +d.x || 0, +d.y || 0, null, { id: String(d.id).slice(0, 30), vx: 0, vy: -2 }); return; }
    case 'take': Drops.remove(String(d.id)); return;
    case 'trade': RTrade.onMsg(d.d || {}, 'coop', { name: (this.remote && this.remote.char.name) || 'Partner' }); return;
  }
  return o.call(this, d);
}; }

// ---------- dropping your own armor so someone else can take it ----------
function dropGear(p, g) {
  const c = p.char; takeOff(c, g);
  c.bag = c.bag.filter(q => q.u !== g.u); p.hp = Math.min(p.hp, p.maxHp());
  if (Lobby.on) { Lobby.send({ t: 'lobby-drop', g, x: Math.round(p.cx), y: Math.round(p.y + p.h) }); UI.toast('Dropped the ' + gearName(g) + '. Anyone in the square can grab it.'); return; }
  const d = Drops.spawn(g, p.cx + p.face * 6, p.y + p.h - 4, null, { vx: p.face * 1.2, vy: -2.5, dropper: p.idx, lock: 150 });
  if (Net.connected) Net.send({ k: 'drop', id: d.id, g, x: Math.round(d.x), y: Math.round(d.y), room: G.room.id });
  UI.toast('Dropped the ' + gearName(g) + '. ' + (G.players.length > 1 ? 'Anyone can pick it up.' : 'It stays here until you leave the game.'));
}
function gearRows(p, c) {
  ensureGear(c); const rows = [];
  rows.push({ icon: gearIcon(0), label: 'Armor bag', value: () => bagUsed(c) + '/' + BAG_SIZE, desc: 'Wearing: ' + (wornAll(c).map(gearName).join(', ') || 'nothing') + '.  A: wear or take off   X: drop it on the ground   Y: destroy it.  Your path (' + CLASSES[c.cls].name + ') decides how each weight suits you.' });
  const list = c.bag.slice().sort((a, b) => isWorn(c, b) - isWorn(c, a) || b.r - a.r);
  for (const g of list) rows.push({ icon: gearIcon(g.r, gearSlot(g)), label: gearName(g), lcol: RARITY[g.r].col, value: () => isWorn(c, g) ? 'worn' : SLOT_INFO[gearSlot(g)].name, vcol: isWorn(c, g) ? C_GOOD : C_DIM, desc: gearDesc(c, g),
    act: () => setWear(p, c, isWorn(c, g) ? null : g, gearSlot(g)),
    alt: () => { dropGear(p, g); Audio2.fx('menu'); },
    alt2: () => { if (p._delU === g.u && G.frame - p._delT < 150) { takeOff(c, g); c.bag = c.bag.filter(q => q.u !== g.u); p.hp = Math.min(p.hp, p.maxHp()); p._delU = null; UI.toast(gearName(g) + ' destroyed.'); Audio2.fx('wrong', 0.6); } else { p._delU = g.u; p._delT = G.frame; UI.toast('Press Y (or Delete) again to destroy the ' + gearName(g) + '. This cannot be undone.'); } } });
  if (UI.locals().length > 1 || Net.connected || Lobby.on) rows.push({ icon: ITEM.glimmer, label: 'Trade with a player', desc: 'Swap armor and glimmer. Both players pick what to give, then both press Ready.', act: () => UI.open(PANELS.tradeWith({ p })) });
  rows.push({ icon: ITEM.ability, label: 'Skill tree', value: () => c.treePts + ' pts', vcol: c.treePts ? C_HI : C_DIM, desc: 'Spend points from dungeon bosses on Blade, Bulwark and Lantern.', act: () => UI.open(PANELS.tree({ back: () => UI.open(PANELS.inventory({ own: true })) })) });
  return rows;
}

// ---------- panels: skill tree, trading ----------
function drawTreeGraph(ctx, x, y, w, c, sel) {
  const keys = Object.keys(TREE), colW = Math.floor(w / 3);
  keys.forEach((b, k) => {
    const T = TREE[b], cx = x + k * colW + Math.floor(colW / 2); drawText(ctx, T.name, cx, y, T.col, { align: 'center' });
    ctx.fillStyle = '#3a3240'; ctx.fillRect(cx, y + 14, 1, 4 * 15);
    ctx.fillStyle = T.col; ctx.fillRect(cx, y + 14, 1, Math.max(0, tr(c, b) - 1) * 15);
    T.nodes.forEach((n, j) => { const ny = y + 14 + j * 15, have = tr(c, b) > j, isSel = sel && sel.b === b && sel.j === j, r = j === 4 ? 5 : 4;
      ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.arc(cx + 0.5, ny + 0.5, r + 1, 0, 7); ctx.fill(); ctx.fillStyle = have ? T.col : tr(c, b) === j ? '#5a5060' : '#2a2430'; ctx.beginPath(); ctx.arc(cx + 0.5, ny + 0.5, r, 0, 7); ctx.fill();
      if (isSel && G.frame % 40 < 30) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx + 0.5, ny + 0.5, r + 3, 0, 7); ctx.stroke(); } });
  });
}
PANELS.tree = function (o = {}) {
  const p = (UI.actor && !UI.actor.remote && UI.actor) || G.players.find(q => !q.remote), c = p.char; ensureGear(c);
  const back = o.back || (o.own ? () => UI.close() : () => UI.open(PANELS.pause()));
  return { menu: true, title: 'Skill Tree', w: 450, h: 226, listFrac: 0.52, rowH: 11, subtitle: () => 'Points to spend: ' + c.treePts + '   \u00B7   beat dungeon bosses to earn more',
    side: (ctx, x, y, w, h, it) => { if (h >= 130) { drawTreeGraph(ctx, x, y, w, c, it); if (it && it.desc) wrapText(it.desc, w).forEach((l, i) => drawText(ctx, l, x, y + 92 + i * 10, C_TXT)); } else if (it && it.desc) wrapText(it.desc, w).forEach((l, i) => drawText(ctx, l, x, y + i * 10, C_TXT)); },
    items: () => [...Object.keys(TREE).flatMap(b => TREE[b].nodes.map((n, j) => { const have = tr(c, b) > j, next = tr(c, b) === j, cost = n[2];
      return { b, j, label: (j === 0 ? '' : '  ') + n[0], lcol: have ? TREE[b].col : next ? C_TXT : C_DIM, value: () => have ? 'learned' : next ? cost + ' pt' + (cost > 1 ? 's' : '') : 'locked', vcol: have ? C_GOOD : next && c.treePts >= cost ? C_HI : C_DIM, desc: TREE[b].name + ' ' + ROMAN[j] + ':  ' + n[1] + (j === 0 ? '  ' + TREE[b].desc : ''),
        act: () => { if (have) return; if (!next) { UI.toast('Learn the skills above it in this branch first.'); Audio2.fx('wrong', 0.5); return; } if (c.treePts < cost) { UI.toast('Not enough points. Beat mini-bosses to earn more.'); Audio2.fx('wrong', 0.5); return; }
          c.treePts -= cost; c.tree[b]++; Audio2.fx('levelup'); FX.ring(p.cx, p.cy, TREE[b].col, 30); UI.toast(n[0] + ' learned!'); p.hp = Math.min(p.hp, p.maxHp()); } }; })),
      { label: 'Back', act: back }], onBack: back };
};
// one trade screen for both kinds of trade; m is the trade model (local or over the network)
function tradePanel(m) {
  const p = m.me, c = p.char; ensureGear(c);
  return { menu: true, title: 'Trade with ' + m.otherName(), w: 450, h: 226, listFrac: 0.55, isTrade: true,
    subtitle: () => m.ready() ? (m.theirReady() ? 'Trading...' : 'You are ready. Waiting for ' + m.otherName() + '...') : m.theirReady() ? m.otherName() + ' is ready!' : 'Pick what to give, then Ready',
    side: (ctx, x, y, w, h, it) => {
      drawText(ctx, m.otherName() + ' gives:', x, y, C_HI); let yy = y + 11; const th = m.theirs();
      if (!th.length && !m.theirGl()) { drawText(ctx, 'nothing yet', x + 4, yy, C_DIM); yy += 10; }
      for (const g of th.slice(0, 7)) { ctx.drawImage(gearIcon(g.r, gearSlot(g)), x, yy - 2); drawText(ctx, gearName(g), x + 14, yy, RARITY[g.r].col); yy += 11; } if (th.length > 7) { drawText(ctx, '+' + (th.length - 7) + ' more', x + 14, yy, C_DIM); yy += 10; }
      if (m.theirGl()) { drawText(ctx, m.theirGl() + ' glimmer', x + 14, yy, '#9fe0ff'); yy += 11; }
      drawText(ctx, m.theirReady() ? 'READY' : 'not ready', x, yy + 2, m.theirReady() ? C_GOOD : C_DIM);
      if (it && it.g && h > 120) wrapText(gearDesc(c, it.g), w).slice(0, 4).forEach((l, i) => drawText(ctx, l, x, yy + 16 + i * 9, C_DIM));
    },
    items: () => [
      ...c.bag.map(g => ({ g, label: gearName(g), lcol: RARITY[g.r].col, value: () => m.offered(g.u) ? 'giving' : isWorn(c, g) ? 'worn' : '', vcol: m.offered(g.u) ? C_GOOD : C_DIM, act: () => m.toggle(g.u) })),
      { label: 'Glimmer', value: () => m.gl() + ' / ' + (c.glimmer || 0), left: () => m.setGl(Math.max(0, m.gl() - 10)), right: () => m.setGl(Math.min(c.glimmer || 0, m.gl() + 10)), act: () => m.setGl(m.gl() + 10 > (c.glimmer || 0) ? 0 : m.gl() + 10), desc: '\u2190 \u2192 change by 10' },
      { label: m.ready() ? 'Not ready yet' : 'Ready', lcol: C_GOOD, act: () => m.setReady(!m.ready()) },
      { label: 'Cancel trade', lcol: C_BAD, act: () => m.cancel() }],
    onBack: () => m.cancel() };
}
function bagRoomFor(c, give, get) { return bagUsed(c) - give + get <= BAG_SIZE; }
// ---- two players on this screen ----
const LTrade = {
  s: null,
  start(a, b) {
    const s = this.s = { a, b, off: {} }; for (const p of [a, b]) s.off[p.idx] = { set: new Set(), gl: 0, ready: false };
    const L = UI.locals(); UI.close(); UI.panel = null;
    UI.openSplit(L.map(q => q === a || q === b ? () => tradePanel(this.model(q)) : null), { waitText: 'P' + (a.idx + 1) + ' and P' + (b.idx + 1) + ' are trading...' });
  },
  model(me) {
    const s = this.s, other = s.a === me ? s.b : s.a, mine = () => s.off[me.idx], their = () => s.off[other.idx], unready = () => { mine().ready = false; their().ready = false; };
    return { me, otherName: () => other.char.name, theirs: () => other.char.bag.filter(g => their().set.has(g.u)), theirGl: () => their().gl, theirReady: () => their().ready, ready: () => mine().ready,
      offered: u => mine().set.has(u), toggle: u => { const S = mine().set; S.has(u) ? S.delete(u) : S.add(u); unready(); }, gl: () => mine().gl, setGl: v => { mine().gl = clamp(v, 0, me.char.glimmer || 0); unready(); },
      setReady: v => { if (v && !bagRoomFor(me.char, mine().set.size, their().set.size)) { UI.toast(me.char.name + '\'s bag would be too full.'); Audio2.fx('wrong'); return; } mine().ready = v; if (mine().ready && their().ready) LTrade.finish(); },
      cancel: () => LTrade.end('Trade cancelled.') };
  },
  finish() {
    const s = this.s, A = s.a.char, B = s.b.char, oa = s.off[s.a.idx], ob = s.off[s.b.idx];
    const ga = A.bag.filter(g => oa.set.has(g.u)), gb = B.bag.filter(g => ob.set.has(g.u));
    if (!bagRoomFor(A, ga.length, gb.length) || !bagRoomFor(B, gb.length, ga.length)) { this.end('A bag would be too full. Trade cancelled.'); return; }
    for (const [from, to, gs, gl, pl] of [[A, B, ga, oa.gl, s.a], [B, A, gb, ob.gl, s.b]]) { gs.forEach(g => takeOff(from, g)); from.bag = from.bag.filter(g => !gs.includes(g)); to.bag.push(...gs); const v = Math.min(gl, from.glimmer || 0); from.glimmer -= v; to.glimmer = (to.glimmer || 0) + v; pl.hp = Math.min(pl.hp, pl.maxHp()); }
    Audio2.fx('coin'); this.end('Trade complete!');
  },
  end(msg) { this.s = null; UI.panel = null; Input.textMode = false; UI.toast(msg); }
};
// ---- over the network: online co-op partner or someone in Lantern Square ----
const RTrade = {
  s: null, pend: null,
  me() { return G.players.find(p => !p.remote); },
  sendRaw(via, peer, d) { if (via === 'coop') Net.send({ k: 'trade', d }); else Lobby.sendTo(peer.id, { k: 'trade', d }); },
  send(d) { const s = this.s; if (s) this.sendRaw(s.via, s.peer, d); },
  request(via, peer) { this.pend = { via, peer }; this.sendRaw(via, peer, { tt: 'req', name: this.me().char.name }); UI.close(); UI.toast('Asked ' + peer.name + ' to trade...'); },
  begin(via, peer) {
    const s = this.s = { via, peer, mine: new Set(), myGl: 0, theirs: [], theirGl: 0, mySeq: 0, theirSeq: 0, ready: false, theirReady: null }, me = this.me();
    const offer = () => { s.mySeq++; s.ready = false; this.send({ tt: 'offer', seq: s.mySeq, items: me.char.bag.filter(g => s.mine.has(g.u)), gl: s.myGl }); };
    s.model = { me, otherName: () => peer.name, theirs: () => s.theirs, theirGl: () => s.theirGl, theirReady: () => !!s.theirReady, ready: () => s.ready, offered: u => s.mine.has(u),
      toggle: u => { s.mine.has(u) ? s.mine.delete(u) : s.mine.add(u); offer(); }, gl: () => s.myGl, setGl: v => { s.myGl = clamp(v, 0, me.char.glimmer || 0); offer(); },
      setReady: v => { if (v && !bagRoomFor(me.char, s.mine.size, s.theirs.length)) { UI.toast('Your bag would be too full.'); Audio2.fx('wrong'); return; } s.ready = v; this.send({ tt: 'ready', v: v ? 1 : 0, ms: s.mySeq, ts: s.theirSeq }); this.check(); },
      cancel: () => { this.send({ tt: 'cancel' }); this.close('Trade cancelled.'); } };
    UI.open(tradePanel(s.model));
  },
  check() { const s = this.s; if (s && s.ready && s.theirReady && s.theirReady.ms === s.theirSeq && s.theirReady.ts === s.mySeq) this.finish(); },
  finish() {
    const s = this.s, me = this.me(), c = me.char, give = c.bag.filter(g => s.mine.has(g.u));
    give.forEach(g => takeOff(c, g));
    c.bag = c.bag.filter(g => !s.mine.has(g.u)); c.glimmer = Math.max(0, (c.glimmer || 0) - s.myGl);
    for (const g of s.theirs) if (bagUsed(c) < BAG_SIZE) c.bag.push(g); c.glimmer += s.theirGl; me.hp = Math.min(me.hp, me.maxHp());
    Audio2.fx('coin'); saveGame(); this.close('Trade with ' + s.peer.name + ' complete!');
  },
  close(msg) { const s = this.s; this.s = null; if (s && UI.panel && UI.panel.isTrade) UI.close(); if (msg) UI.toast(msg); },
  onMsg(d, via, peer) {
    const s = this.s;
    if (d.tt === 'req') {
      if (s || this.pend || UI.panel || UI.talkBox) { this.sendRaw(via, peer, { tt: 'decline', why: 'busy' }); return; }
      const nm = String(d.name || peer.name).slice(0, 14);
      UI.open({ title: 'Trade?', w: 300, h: 120, subtitle: () => nm + ' wants to trade with you', items: () => [
        { label: 'Accept', act: () => { UI.close(); this.sendRaw(via, peer, { tt: 'accept' }); this.begin(via, peer); } },
        { label: 'Decline', act: () => { UI.close(); this.sendRaw(via, peer, { tt: 'decline' }); } }], onBack: () => this.sendRaw(via, peer, { tt: 'decline' }) });
    } else if (d.tt === 'accept') { if (this.pend && (via === 'coop' || this.pend.peer.id === peer.id)) { const pd = this.pend; this.pend = null; this.begin(pd.via, pd.peer); } }
    else if (d.tt === 'decline') { if (this.pend) { UI.toast(this.pend.peer.name + (d.why === 'busy' ? ' is busy right now.' : ' said no thanks.')); this.pend = null; } }
    else if (!s || (via === 'lobby' && s.peer.id !== peer.id)) return;
    else if (d.tt === 'offer') { s.theirs = (Array.isArray(d.items) ? d.items : []).slice(0, BAG_SIZE).map(cleanGear).filter(Boolean); s.theirGl = clamp(d.gl | 0, 0, 1e7); s.theirSeq = d.seq | 0; s.theirReady = null; if (s.ready) { s.ready = false; } }
    else if (d.tt === 'ready') { s.theirReady = d.v ? { ms: d.ms | 0, ts: d.ts | 0 } : null; this.check(); }
    else if (d.tt === 'cancel') this.close(peer.name + ' cancelled the trade.');
  }
};
PANELS.tradeWith = function (o) {
  const p = o.p, rows = [];
  for (const q of UI.locals()) if (q !== p) rows.push({ label: 'P' + (q.idx + 1) + '  \u00B7  ' + q.char.name, lcol: PCOL[q.idx], desc: 'Trade on this screen. You each get half the screen to choose.', act: () => LTrade.start(p, q) });
  if (Net.connected && Net.remote) rows.push({ label: Net.remote.char.name + '  (online partner)', desc: 'They will be asked to accept.', act: () => RTrade.request('coop', { name: Net.remote.char.name }) });
  if (Lobby.on) for (const q of Lobby.nearby(p, 9999)) rows.push({ label: q.name, value: () => 'Lv ' + q.lvl, desc: 'They will be asked to accept.', act: () => RTrade.request('lobby', q) });
  return { title: 'Trade with...', w: 320, h: 200, items: () => [...rows, { label: 'Back', act: () => UI.open(PANELS.inventory({ own: true })) }], onBack: () => UI.open(PANELS.inventory({ own: true })) };
};

// ---------- split screen: when local players wander apart, each gets their own view ----------
const Split = {
  on: false, layout: 'side', views: [],
  spread() { const ps = G.players.filter(p => !p.remote && !p.downed); if (ps.length < 2) return null; const xs = ps.map(p => p.cx), ys = ps.map(p => p.cy); return { dx: Math.max(...xs) - Math.min(...xs), dy: Math.max(...ys) - Math.min(...ys) }; },
  update() {
    const L = UI.locals(), ok = G.mode === 'local' && L.length > 1 && G.room && !G.trans && !(G.bossActive && G.room.kind === 'boss'), sp = ok && this.spread();
    if (!sp) { if (this.on) this.set(false); return; }
    if (!this.on && (sp.dx > G.vw - 44 || sp.dy > G.vh - 70)) { this.layout = L.length > 2 ? 'quad' : 'side'; /* two players always split left and right, with a line down the middle */ this.set(true); }
    else if (this.on && sp.dx < G.vw * 0.5 && sp.dy < G.vh * 0.42) this.set(false);
    if (!this.on) return;
    this.build(); L.forEach((p, i) => { const v = this.views[i]; if (!v) return; const t = this.camFor(p, v); p.vcam.x = lerp(p.vcam.x, t.x, 0.14); p.vcam.y = lerp(p.vcam.y, t.y, 0.12); });
  },
  camFor(p, v) { const r = G.room, W = r.w * TS, H = r.h * TS; let x = p.cx + p.face * 16 - v.w / 2, y = p.cy - v.h * (v.h < G.vh ? 0.62 : 0.5) - 10; /* half-height views keep the player below their health bar */ x = W <= v.w ? (W - v.w) / 2 : clamp(x, 0, W - v.w); y = H <= v.h ? (H - v.h) / 2 : clamp(y, 0, H - v.h); return { x, y }; },
  build() {
    const vw = G.vw, vh = G.vh, hw = Math.floor((vw - 1) / 2), hh = Math.floor((vh - 1) / 2);
    const key = this.layout + vw + 'x' + vh; if (this.key === key) return; this.key = key;
    this.views = this.layout === 'stack' ? [{ x: 0, y: 0, w: vw, h: hh }, { x: 0, y: hh + 1, w: vw, h: hh }]
      : this.layout === 'side' ? [{ x: 0, y: 0, w: hw, h: vh }, { x: hw + 1, y: 0, w: hw, h: vh }]
      : [{ x: 0, y: 0, w: hw, h: hh }, { x: hw + 1, y: 0, w: hw, h: hh }, { x: 0, y: hh + 1, w: hw, h: hh }, { x: hw + 1, y: hh + 1, w: hw, h: hh }];
  },
  set(v) {
    this.on = v; this.key = null;
    if (v) { this.build(); UI.locals().forEach((p, i) => { const vv = this.views[i]; p.vcam = vv ? { x: G.cam.x + (G.vw - vv.w) / 2 + (p.cx - (G.cam.x + G.vw / 2)) * 0.5, y: G.cam.y + (G.vh - vv.h) / 2 } : { x: 0, y: 0 }; }); }
    else snapCameraSoft();
  }
};
function snapCameraSoft() { /* the shared camera lerps back on its own */ }
{ const o = gameDraw; gameDraw = function (ctx) {
  if (!Split.on || !G.room) { o(ctx); if (G.room) Drops.draw(ctx, Math.round(G.cam.x + G.cam.sx), Math.round(G.cam.y + G.cam.sy)); return; }
  const vw = G.vw, vh = G.vh, cx0 = G.cam.x, cy0 = G.cam.y, L = UI.locals();
  ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, vw, vh);
  Split.views.forEach((v, i) => {
    if (!v.buf || v.buf.c.width !== v.w || v.buf.c.height !== v.h) v.buf = makeCanvas(v.w, v.h);
    const p = L[i], bx = v.buf.x; bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalAlpha = 1; bx.globalCompositeOperation = 'source-over';
    if (!p) { bx.fillStyle = '#07060c'; bx.fillRect(0, 0, v.w, v.h); drawText(bx, G.room.name, v.w / 2, v.h / 2 - 4, C_DIM, { align: 'center' }); }
    else { G.vw = v.w; G.vh = v.h; G.cam.x = p.vcam.x; G.cam.y = p.vcam.y; try { o(bx); Drops.draw(bx, Math.round(G.cam.x + G.cam.sx), Math.round(G.cam.y + G.cam.sy)); } finally { G.vw = vw; G.vh = vh; G.cam.x = cx0; G.cam.y = cy0; } }
    ctx.drawImage(v.buf.c, v.x, v.y);
    if (p) drawText(ctx, 'P' + (p.idx + 1), v.x + v.w - 4, v.y + v.h - 11, PCOL[p.idx], { align: 'right', outline: OUTLINE });
  });
  ctx.fillStyle = '#5a4a34'; for (const v of Split.views) { if (v.x > 0) ctx.fillRect(v.x - 1, v.y, 1, v.h); if (v.y > 0) ctx.fillRect(v.x, v.y - 1, v.w, 1); }
}; }

// ---------- hooks into the game loop and menus ----------
{ const o = gameUpdate; gameUpdate = function () { const r = o.apply(this, arguments); if (G.state === 'play') { Drops.update(); Split.update(); Lobby.update(); } return r; }; }
{ const o = migrate; migrate = function (s) { const r = o(s); ensureGear(r); return r; }; }
{ const o = PANELS.pause; PANELS.pause = function () {
  const pn = o.apply(this, arguments), oi = pn.items;
  pn.items = () => {
    let it = oi(); const at = it.findIndex(x => x.label === 'Inventory') + 1, c = (G.players.find(q => !q.remote) || {}).char;
    it.splice(at, 0, { label: 'Skill Tree', value: () => c ? c.treePts + ' pts' : '', vcol: c && c.treePts ? C_HI : C_DIM, desc: 'Three branches: Blade, Bulwark and Lantern. Dungeon bosses give the points.', act: () => UI.locals().length > 1 ? UI.openPersonal(() => PANELS.tree({ own: true })) : UI.open(PANELS.tree()) });
    if (Lobby.on) {
      it = it.filter(x => !['Map', 'Players', 'Host online co-op', 'Difficulty', 'Save game'].includes(x.label));
      it.splice(1, 0, { label: 'Quick chat', act: () => UI.open(PANELS.quickchat()) }, { label: 'Leave Lantern Square', act: () => { UI.close(); Lobby.leave(); } });
      const se = it.find(x => x.label === 'Save and exit'); if (se) se.act = () => { Lobby.close(); saveGame(true); UI.close(); toTitle(); };
    } else if (Net.mode === 'off' && UI.locals().length === 1 && G.save && G.save.created) {
      const ci = it.findIndex(x => x.label === 'Controls'); it.splice(ci < 0 ? it.length - 1 : ci, 0, { label: 'Lantern Square (online)', desc: 'Meet up to ' + LOBBY_MAX + ' wanderers online. Trade armor, drop gifts and use quick chat. Needs the game server.', act: () => { UI.close(); Lobby.enter(); } });
    }
    return it;
  };
  return pn;
}; }
{ const o = PANELS.rest; PANELS.rest = function () { const pn = o.apply(this, arguments), oi = pn.items; pn.items = () => { const it = oi(), c = UI.char(); it.splice(it.length - 1, 0, { label: 'Skill tree', value: () => (c.treePts || 0) + ' pts', vcol: c.treePts ? C_HI : C_DIM, desc: 'Spend mini-boss points on Blade, Bulwark and Lantern.', act: () => UI.open(PANELS.tree({ back: () => UI.open(PANELS.rest()) })) }); return it; }; return pn; }; }
{ const o = startPlaying; startPlaying = function () { G.dropsBy = {}; Split.on = false; return o.apply(this, arguments); }; }
// in a top/bottom split, player 2's health and glow sit in their own half
{ const o = UI.drawHud; UI.drawHud = function (ctx) {
  const L = UI.locals(); if (!Split.on || Split.layout === 'side' || !L[1]) return o.call(UI, ctx);
  const groups = Split.layout === 'stack' ? [[L[0]], [L[1]]] : [[L[0], L[1]], L.slice(2)], ys = Split.layout === 'stack' ? [0, Split.views[1].y] : [0, Split.views[2].y];
  const all = G.players; try { groups.forEach((gp, k) => { if (!gp.length) return; G.players = gp; ctx.save(); ctx.translate(0, ys[k]); o.call(UI, ctx); ctx.restore(); }); } finally { G.players = all; } // each player's bars sit at the top of their own view
}; }
