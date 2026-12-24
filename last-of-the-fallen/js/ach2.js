// ===== 100 achievements, plus 10 secret ones: each secret is a broken relic hidden somewhere in the world =====
'use strict';
const AST = () => (G.save.ast = G.save.ast || { kills: 0, kinds: {}, jumps: 0, dashes: 0, pogos: 0, focus: 0, glim: 0 });
{
  const add = (id, name, desc) => ACHIEVEMENTS.push([id, name, desc]);
  add('contest_in', 'Into the Arena', 'Step into the Contest of Warriors.');
  add('contest_win', 'Contest Champion', 'Win the Contest of Warriors.');
  for (const [n, t] of [[10, 'Blooded'], [50, 'Brawler'], [100, 'Hundred Fallen'], [250, 'Scourge of the Deep'], [500, 'Gloambane'], [1000, 'Legend of the Deep']]) add('k' + n, t, 'Defeat ' + n + ' enemies.');
  for (const [k, t, pl] of [['mossling', 'Moss Mower', 'Mosslings'], ['sporefly', 'Spore Swatter', 'Sporeflies'], ['shellback', 'Shell Cracker', 'Shellbacks'], ['thornling', 'Thorn Puller', 'Thornlings'],
    ['wisp', 'Wisp Snuffer', 'Wisps'], ['husk', 'Husk Breaker', 'Husks'], ['imp', 'Imp Banisher', 'Imps'], ['bat', 'Bat Swatter', 'Bats'], ['shade', 'Shade Chaser', 'Shades']]) add('kind_' + k, t, 'Defeat 25 ' + pl + '.');
  ['Unswallowed', 'Eyes of Your Own', 'Antlers Down', 'Silent Hymn', 'Forgiven', 'Kiln Breaker', 'Web Unspun', 'Ashes to Ashes', 'Reaped', 'Emptied', 'Thorns Cut', 'Carrion Felled',
    'Meltdown', 'Brood Broken', 'Kingslayer', 'Last Knell', 'Unveiled', 'Not the Last'].forEach((t, k) => { const D = DUNGEONS[k + 1]; add('boss_d' + (k + 1), t, 'Defeat ' + D.bossName + ' in ' + D.name + '.'); });
  add('demon', 'Out of the Abyss', 'Defeat the Hunger Below.');
  for (const n of [5, 10, 20]) add('st' + n, n === 20 ? 'Perfectionist' : n === 10 ? 'Master Hunter' : 'Clean Hunter', 'Earn 3 stars in ' + n + ' dungeons.');
  for (const [n, t] of [[5, 'Finding Your Feet'], [15, 'Hardened'], [20, 'Tested'], [30, 'Elite'], [35, 'Champion of Lanternrest'], [40, 'Living Legend']]) add('lvl' + n, t, 'Reach level ' + n + '.');
  for (const [n, t] of [[100, 'Pocket Change'], [1000, 'Coin Purse'], [5000, 'Treasure Hoard'], [20000, 'Dragon\'s Bed']]) add('gl' + n, t, 'Collect ' + n + ' glimmer in total.');
  for (const [n, t] of [[1, 'Hollow Sound'], [5, 'Floor Tapper'], [10, 'Secret Keeper']]) add('sec' + n, t, n === 1 ? 'Find a secret hollow.' : 'Find ' + n + ' secret hollows.');
  add('fam3', 'Ghost Friends', 'Free 3 familiars.'); add('fam5', 'Spirit Caller', 'Free 5 familiars.'); add('famall', 'Keeper of Souls', 'Free every familiar.');
  add('q1', 'Good Neighbour', 'Finish a side quest.'); add('q4', 'Pillar of the Village', 'Finish 4 side quests.'); add('q8', 'Lanternrest\'s Hero', 'Finish all 8 side quests.');
  add('ilsa', 'The Remedy', 'Bring the Heartlight Remedy home to Mother Ilsa.');
  add('arm1', 'Suited Up', 'Wear a piece of armor.'); add('arm4', 'Head to Toe', 'Wear armor in all four slots.'); add('armset', 'Matching Set', 'Wear four pieces of the same weight (all cloth, all leather or all plate).');
  add('arm_epic', 'Epic Taste', 'Wear an Epic piece of armor.'); add('arm_leg', 'Legendary', 'Wear a Legendary piece of armor.');
  add('tree1', 'First Branch', 'Learn a talent in the skill tree.'); add('tree5', 'Branching Out', 'Learn 5 talents.'); add('treecap', 'Mastery', 'Learn a talent from the last row of any branch.');
  add('skill1', 'Spellbound', 'Learn a skill.');
  add('temp1', 'Whetted', 'Temper your staff once.'); add('temp5', 'Razor Sharp', 'Temper your staff 5 times.');
  for (let t = 1; t <= 4; t++) add('town' + t, ['', 'New Neighbours', 'Lantern Row', 'Bustling Streets', 'A Town Reborn'][t], 'Help Lanternrest grow to size ' + (t + 1) + ' of 5.');
  add('jumps', 'Spring Heeled', 'Jump 1000 times.'); add('dashes', 'Blur', 'Dash 500 times.'); add('pogos', 'Bouncer', 'Bounce off things with a down strike 100 times.');
  add('focus25', 'Inner Calm', 'Focus to heal 25 times.');
  add('fallen', 'One of the Fallen', 'Fall in battle for the first time.');
  add('hour1', 'Settling In', 'Play for 1 hour.'); add('hour5', 'Devoted', 'Play for 5 hours.');
  add('hardcore', 'Glutton for Punishment', 'Clear a dungeon on God or Impossible difficulty.');
  add('coop2', 'Together', 'Play with a friend on the same screen.');
}

// ---------- the 10 broken relics (secret achievements) ----------
const RELICS = [
  { id: 'lantern', name: 'Shattered Lantern', room: 'tut', at: [110, 3], line: 'Someone climbed this high long before you.' },
  { id: 'bell', name: 'Cracked Bell Clapper', room: 'v0', at: [5, 18], line: 'It once rang in Lanternrest\'s tower.' },
  { id: 'compass', name: 'Broken Compass', room: 'w0', line: 'Its needle points down. Always down.' },
  { id: 'oar', name: 'Splintered Oar', room: 'd2f1', line: 'Who rowed a boat down a well?' },
  { id: 'banner', name: 'Torn Banner', room: 'd5f2', line: 'The crest is the same as the Contest\'s.' },
  { id: 'crown', name: 'Chipped Crown', room: 'd8f3', line: 'Too small for a king. Just right for a child.' },
  { id: 'key', name: 'Bent Key', room: 'd11f3', line: 'Whatever it opened is long gone.' },
  { id: 'mirror', name: 'Mirror Shard', room: 'd14f4', line: 'Your reflection blinks a moment late.' },
  { id: 'musicbox', name: 'Broken Music Box', room: 'd17f5', line: 'It plays three notes, then stops.' },
  { id: 'hourglass', name: 'Cracked Hourglass', room: 'd19h', line: 'The sand falls upward.' }
];
const SECRET_ACH = RELICS.map(R => ['relic_' + R.id, R.name, 'Find the ' + R.name + '. ' + R.line, true]);
const ALL_ACH = () => ACHIEVEMENTS.concat(SECRET_ACH);
Ach.unlock = function (id) {
  if (this.got[id]) return; const a = ALL_ACH().find(q => q[0] === id); if (!a) return;
  this.got[id] = Date.now(); try { store.setItem('gloam_ach', JSON.stringify(this.got)); } catch (e) { }
  this.toasts.push({ a: a[3] ? [a[0], 'Secret: ' + a[1]] : a, t: 0 }); Audio2.fx('levelup', 0.5);
};
Ach.secretCount = function () { return SECRET_ACH.filter(a => this.got[a[0]]).length; };

// a high, out-of-the-way spot to tuck a relic into: the highest place you can stand, far from where you arrive
function relicSpot(room) {
  const T = (x, y) => (x < 0 || y < 0 || x >= room.w || y >= room.h) ? T_SOLID : room.tiles[y * room.w + x];
  const ms = Object.values(room.markers || {}); let best = null;
  for (let y = 3; y < room.h - 1; y++) {
    for (let x = 3; x < room.w - 3; x++) {
      if (T(x, y) !== T_AIR || T(x, y - 1) !== T_AIR || T(x, y - 2) !== T_AIR || (T(x, y + 1) !== T_SOLID && T(x, y + 1) !== T_ONEWAY)) continue;
      if (room.ents.some(e => e.tx !== undefined && Math.abs(e.tx - x) < 3 && Math.abs(e.ty - y) < 3)) continue;
      const far = ms.length ? Math.min(...ms.map(m => Math.abs(m.x / TS - x))) : 99; if (far < 10) continue;
      if (!best || far > best.far) best = { x, y, far };
    }
    if (best) return best;
  }
  return null;
}
{ const o = getRoom; getRoom = function (id) {
  const r = o.apply(this, arguments); if (!r || r._relic) return r; r._relic = true;
  const R = RELICS.find(q => q.room === id); if (!R) return r;
  const s = R.at ? { x: R.at[0], y: R.at[1] } : relicSpot(r); if (!s) return r;
  r.ents.push({ type: 'relic', rid: R.id, tx: s.x, ty: s.y, x: s.x * TS, y: s.y * TS });
  return r;
}; }
ENT.relic = class extends Ent {
  init() { this.R = RELICS.find(q => q.id === this.rid); this.got = !!(G.save.relics && G.save.relics[this.rid]); this.w = 12; this.h = 12; this.x += 2; this.y += 4; }
  update() {
    super.update(); if (this.got) return;
    for (const p of G.players) if (!p.remote && !p.downed && overlap(p, this)) {
      this.got = true; G.save.relics = G.save.relics || {}; G.save.relics[this.rid] = 1; const n = Object.keys(G.save.relics).length;
      unlockAch('relic_' + this.rid); UI.banner(this.R.name, 'A broken relic (' + n + ' of 10). ' + this.R.line);
      Audio2.fx('solve'); FX.burst(this.cx, this.cy, '#d8d0ff', 16, { up: true }); saveGame(); break;
    }
  }
  draw(ctx, cx, cy) {
    if (this.got) return;
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy) + Math.round(Math.sin(G.frame / 30) * 1), k = this.rid;
    const px = (c, a, b, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
    const O = OUTLINE, M = '#8a8494', L = '#c8c0d0', B = '#8a6a3e', G1 = '#d8b060';
    if (k === 'lantern') { px(O, 3, 1, 6, 10); px(M, 4, 2, 4, 8); px('#a8d0e0', 5, 3, 2, 3); px(O, 6, 5, 1, 3); px(O, 2, 10, 8, 2); px(M, 3, 10, 6, 1); px(O, 5, 0, 2, 1); px('#a8d0e0', 9, 9); px('#a8d0e0', 1, 8); }
    else if (k === 'bell') { px(O, 5, 0, 2, 8); px(G1, 5, 1, 2, 6); px(O, 3, 7, 6, 4); px(G1, 4, 8, 4, 2); px('#7a5a20', 7, 8, 1, 2); }
    else if (k === 'compass') { px(O, 2, 2, 8, 8); px(G1, 3, 3, 6, 6); px('#e8e0c8', 4, 4, 4, 4); px('#b03030', 6, 5, 1, 3); px(O, 5, 4, 1, 1); px(O, 4, 4, 1, 4); px(O, 8, 3, 1, 1); }
    else if (k === 'oar') { px(O, 0, 9, 9, 3); px(B, 1, 10, 7, 1); px(O, 7, 2, 4, 8); px('#a07a48', 8, 3, 2, 6); px(O, 10, 1, 1, 1); px(O, 6, 10, 1, 1); }
    else if (k === 'banner') { px(O, 1, 0, 10, 2); px(B, 2, 0, 8, 1); px(O, 2, 2, 8, 9); px('#7a2a2a', 3, 2, 6, 7); px('#e8c060', 5, 4, 2, 4); px('#7a2a2a', 3, 9, 2, 1); px('#7a2a2a', 7, 9, 1, 1); }
    else if (k === 'crown') { px(O, 1, 4, 10, 6); px(G1, 2, 5, 8, 4); px(O, 1, 2, 2, 2); px(O, 5, 1, 2, 3); px(O, 9, 3, 2, 1); px('#b03030', 5, 6, 2, 2); px(O, 8, 5, 1, 4); }
    else if (k === 'key') { px(O, 1, 1, 5, 5); px(G1, 2, 2, 3, 3); px(O, 3, 3, 1, 1); px(O, 5, 4, 3, 2); px(G1, 5, 4, 2, 1); px(O, 7, 5, 2, 4); px(G1, 7, 6, 1, 2); px(O, 9, 8, 2, 2); }
    else if (k === 'mirror') { px(O, 3, 0, 5, 12); px(L, 4, 1, 3, 10); px('#ffffff', 4, 2, 1, 3); px(O, 7, 4, 2, 5); px(L, 7, 5, 1, 3); }
    else if (k === 'musicbox') { px(O, 1, 4, 10, 7); px(B, 2, 5, 8, 5); px(O, 1, 1, 10, 3); px('#a07a48', 2, 2, 7, 1); px(G1, 5, 6, 2, 2); px(O, 9, 2, 3, 1); px(M, 11, 1); }
    else { px(O, 2, 0, 8, 2); px(O, 2, 10, 8, 2); px(B, 3, 0, 6, 1); px(B, 3, 11, 6, 1); px(O, 3, 2, 6, 8); px('#c8e0f0', 4, 2, 4, 3); px('#c8e0f0', 4, 7, 4, 3); px(G1, 5, 3, 2, 2); px(G1, 5, 8, 2, 1); px(O, 6, 5, 1, 2); }
    if ((G.frame + this.x) % 180 < 12) { const f = (G.frame + this.x) % 180; ctx.globalAlpha = 1 - f / 12; ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 9, y - 1 - (f >> 2), 1, 3); ctx.fillRect(x + 8, y - (f >> 2), 3, 1); ctx.globalAlpha = 1; }
  }
  light() { return this.got ? null : { r: 14, color: '#d8d0ff', a: 0.35 }; }
};

// ---------- counting what you do ----------
{ const o = killEnemy; killEnemy = function (e) {
  const was = e.dead, r = o.apply(this, arguments);
  if (!was && G.save && !e.isBoss) { const A = AST(); A.kills++; A.kinds[e.kind] = (A.kinds[e.kind] || 0) + 1;
    for (const n of [10, 50, 100, 250, 500, 1000]) if (A.kills >= n) unlockAch('k' + n); if (A.kinds[e.kind] >= 25) unlockAch('kind_' + e.kind); }
  return r;
}; }
{ const o = G.onBossDefeated; G.onBossDefeated = function (b) {
  const r = o.apply(this, arguments), i = b && b.dIndex;
  if (G.room && G.room.id === 'd19h') unlockAch('demon'); else if (i >= 1 && i <= 18) unlockAch('boss_d' + i);
  if (G.save && (G.save.difficulty === 'god' || G.save.difficulty === 'impossible')) unlockAch('hardcore');
  return r;
}; }
{ const o = Player.prototype.update; Player.prototype.update = function () {
  if (this.remote || !G.save || G.state !== 'play') return o.apply(this, arguments);
  const vy0 = this.vy, d0 = this.dashT, g0 = this.onGround, c0 = this.canDbl, r = o.apply(this, arguments), A = AST();
  if (this.vy <= -5.5 && vy0 > -2 && !this.pogoDone && (g0 || c0 !== this.canDbl || this.lockT === 6)) { if (++A.jumps >= 1000) unlockAch('jumps'); }
  if (d0 === 0 && this.dashT > 0 && ++A.dashes >= 500) unlockAch('dashes');
  return r;
}; }
{ const o = Player.prototype.pogo; Player.prototype.pogo = function () { const r = o.apply(this, arguments); if (!this.remote && G.save && ++AST().pogos >= 100) unlockAch('pogos'); return r; }; }
{ const o = Player.prototype.heal; Player.prototype.heal = function () { const f = this.healT > 0 && !this.remote, r = o.apply(this, arguments); if (f && G.save && ++AST().focus >= 25) unlockAch('focus25'); return r; }; }
{ const o = G.onPlayerDown; G.onPlayerDown = function (p) { if (p && !p.remote) unlockAch('fallen'); return o.apply(this, arguments); }; }

// everything else is read straight from the save, twice a second
const _glSeen = new WeakMap();
function achPoll() {
  const s = G.save; if (!s || !s.created || G.state !== 'play') return;
  const A = AST(), U = unlockAch, chars = G.players.filter(p => !p.remote && p.char).map(p => p.char);
  for (const c of chars) {
    const last = _glSeen.get(c); if (last !== undefined && c.glimmer > last) A.glim += c.glimmer - last; _glSeen.set(c, c.glimmer || 0);
    for (const n of [5, 15, 20, 30, 35, 40]) if ((c.level || 1) >= n) U('lvl' + n);
    try {
      const worn = SLOTS.map(sl => wornIn(c, sl)).filter(Boolean);
      if (worn.length) U('arm1'); if (worn.length === 4) { U('arm4'); const t = worn.map(g => ARMOR[g.b] && ARMOR[g.b].type); if (t[0] && t.every(v => v === t[0])) U('armset'); }
      if (worn.some(g => g.r >= 3)) U('arm_epic'); if (worn.some(g => g.r >= 4)) U('arm_leg');
    } catch (e) { }
    const n = (c.tree && c.tree.n) || {}, own = Object.keys(n).filter(k => n[k]);
    if (own.length >= 1) U('tree1'); if (own.length >= 5) U('tree5'); if (own.some(k => TNODE[k] && TNODE[k].row === 4)) U('treecap');
    if ((c.skills || []).length) U('skill1');
    if ((c.temper || 0) >= 1) U('temp1'); if ((c.temper || 0) >= 5) U('temp5');
  }
  for (const n of [100, 1000, 5000, 20000]) if (A.glim >= n) U('gl' + n);
  const sec = s.secrets || 0; for (const n of [1, 5, 10]) if (sec >= n) U('sec' + n);
  const nf = (s.familiars || []).length; if (nf >= 3) U('fam3'); if (nf >= 5) U('fam5'); if (nf >= Object.keys(FAMILIARS).length) U('famall');
  try { const side = Object.keys(QUESTS).filter(id => id !== 'ilsa' && qState(id) === 'done').length; if (side >= 1) U('q1'); if (side >= 4) U('q4'); if (side >= 8) U('q8'); if (qState('ilsa') === 'done') U('ilsa'); } catch (e) { }
  try { const t = townTier(); for (let k = 1; k <= 4; k++) if (t >= k) U('town' + k); } catch (e) { }
  const st = (s.stars || []).filter(v => v >= 3).length; for (const n of [5, 10, 20]) if (st >= n) U('st' + n);
  if ((s.playtime || 0) >= 60 * 3600) U('hour1'); if ((s.playtime || 0) >= 5 * 60 * 3600) U('hour5');
  if (G.mode === 'local' && G.players.filter(p => !p.remote).length >= 2) U('coop2');
}
{ const o = tick; tick = function () { const r = o.apply(this, arguments); if (G.frame % 30 === 0) try { achPoll(); } catch (e) { } return r; }; }

// ---------- the achievements screen: secrets stay hidden until found ----------
PANELS.achievements = (o = {}) => ({
  title: 'Achievements', w: 360, h: 230,
  subtitle: () => Ach.count() + ' / ' + ACHIEVEMENTS.length + ' unlocked     Secrets: ' + Ach.secretCount() + ' / ' + SECRET_ACH.length,
  items: () => [
    ...ACHIEVEMENTS.map(a => ({ label: a[1], vcol: Ach.got[a[0]] ? C_GOOD : C_DIM, value: () => Ach.got[a[0]] ? 'unlocked' : 'locked', desc: a[2], act: () => { } })),
    ...SECRET_ACH.map(a => Ach.got[a[0]] ? { label: 'Secret: ' + a[1], vcol: '#d8d0ff', value: () => 'secret found', desc: a[2], act: () => { } }
      : { label: 'Secret: ???', vcol: C_DIM, value: () => 'secret', desc: 'A secret achievement. Something broken is hidden out there.', act: () => { } }),
    { label: 'Back', act: () => o.back ? o.back() : UI.close() }],
  onBack: o.back
});
