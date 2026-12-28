// ===== Progression, rebuilt: one pool of skill points, a four-branch talent tree with level-gated rows,
// abilities that evolve down one of two paths, Radiance, Ember Shards and Feats. Everything lives on the character (char.tree, char.treePts, char.prog),
// so each local player keeps their own and it all saves. Effects wrap the game's own hit, shot, stun and glow code. =====
'use strict';
const PROW_LV = [1, 3, 6, 11, 18], PROW_COST = [1, 1, 2, 2, 3];
const PRANK = { r2: { sp: 2, sh: 2, lv: 8 }, r3: { sp: 2, sh: 3, lv: 14 }, asc: { sp: 3, sh: 4, lv: 26 } };
const RAD_LV = 10;

// ---------- the talent tree (replaces the old one; nodes that keep their id keep their old effect code in skilltree.js) ----------
{
  const N = (id, row, col, name, text, o = {}) => Object.assign({ id, row, col, name, text, cost: PROW_COST[row], t: 'p' }, o);
  const DEF = {
    blade: { name: 'Blade', col: '#ff9a70', desc: 'Offense: harder, faster and stranger staff strikes.', paths: ['Duelist', 'Fury'], nodes: [
      N('b_keen', 0, 1, 'Keen Edge', '+10% staff damage.'),
      N('b_duel', 1, 0, "Duelist's Eye", '+8% critical chance, and your critical hits stagger enemies.', { req: ['b_keen'], grp: 'b1', path: 'Duelist' }),
      N('b_fury', 1, 2, 'Quick Hands', 'Swing 12% faster.', { req: ['b_keen'], grp: 'b1', path: 'Fury' }),
      N('b_exec', 2, 0, 'Executioner', 'Critical hits deal 2.25x damage instead of 1.75x.', { req: ['b_duel'] }),
      N('b_charge', 2, 1, 'Charged Strike', 'Keep holding Attack after a swing, then let go: a heavy blow for 2.5x damage that knocks enemies away and stuns them.', { req: ['b_keen'], t: 't' }),
      N('b_frenzy', 2, 2, 'Frenzy', 'Each hit in a quick string adds +4% damage, up to +20%.', { req: ['b_fury'] }),
      N('b_reach', 3, 0, 'Long Reach', 'Your staff reaches a quarter farther.', { req: ['b_exec', 'b_charge', 'b_frenzy'], grp: 'b3' }),
      N('b_arc', 3, 1, 'Arc Edge', 'Staff hits leap as lightning to one more enemy nearby for half damage.', { req: ['b_exec', 'b_charge', 'b_frenzy'], grp: 'b3', t: 't' }),
      N('b_sky', 3, 2, 'Skybreaker', 'Downward strikes deal +40% damage.', { req: ['b_exec', 'b_charge', 'b_frenzy'], grp: 'b3' }),
      N('b_whirl', 4, 0, 'Cyclone', 'Charged Strike becomes a spin that hits all around you and sends a shockwave out each side. Needs Charged Strike.', { req: ['b_reach', 'b_arc', 'b_sky'], need: ['b_charge'], grp: 'b4', t: 'c' }),
      N('b_blood', 4, 2, 'Bloodthirst', 'Every enemy you finish off heals you 2 health.', { req: ['b_reach', 'b_arc', 'b_sky'], grp: 'b4', t: 'c' })] },
    ward: { name: 'Bulwark', col: '#9ad0ff', desc: 'Defense: stand firm, turn blows aside and punish them.', paths: ['Juggernaut', 'Riposte'], nodes: [
      N('w_skin', 0, 1, 'Thick Skin', '+8 max health.'),
      N('w_brace', 1, 0, 'Braced', '+2 defense, and hits no longer knock you back.', { req: ['w_skin'], grp: 'w1', path: 'Juggernaut' }),
      N('w_parry', 1, 2, 'Parry', 'Swing into an enemy blow just as it lands: the hit is cancelled, the attacker is stunned and you gain 15 glow.', { req: ['w_skin'], grp: 'w1', path: 'Riposte', t: 't' }),
      N('w_iron', 2, 0, 'Iron Heart', '+12 max health.', { req: ['w_brace'] }),
      N('w_riposte', 2, 2, 'Riposte', 'After a parry, your next staff hit within a second and a half deals triple damage.', { req: ['w_parry'] }),
      N('w_fort', 3, 0, 'Fortress', '+3 defense.', { req: ['w_iron', 'w_riposte'], grp: 'w3' }),
      N('w_spite', 3, 1, 'Spiteful Shell', 'When you get hurt, a burst of light hits every enemy close to you.', { req: ['w_iron', 'w_riposte'], grp: 'w3', t: 't' }),
      N('w_guard', 3, 2, 'Steady Guard', 'After a hit you stay safe 50% longer.', { req: ['w_iron', 'w_riposte'], grp: 'w3' }),
      N('w_stand', 4, 0, 'Last Stand', 'Once in each area, a blow that would knock you down leaves you on 1 health instead.', { req: ['w_fort', 'w_spite', 'w_guard'], grp: 'w4', t: 'c' }),
      N('w_mirror', 4, 2, 'Mirror Soul', 'Every 6 seconds, the next enemy shot that would hit you flies back at double damage. Your parry window is wider.', { req: ['w_fort', 'w_spite', 'w_guard'], grp: 'w4', t: 'c' })] },
    wind: { name: 'Wind', col: '#a8f0c8', desc: 'Mobility: dash farther, dodge cleanly and strike on the move.', paths: ['Phantom', 'Storm'], nodes: [
      N('w_nimble', 0, 1, 'Nimble', 'Move 7% faster.'),
      N('w_slip', 1, 0, 'Slip Away', 'Nothing can hurt you while you dash.', { req: ['w_nimble'], grp: 'm1', path: 'Phantom' }),
      N('m_gust', 1, 2, 'Second Gust', 'One extra dash in mid-air before you land.', { req: ['w_nimble'], grp: 'm1', path: 'Storm' }),
      N('m_after', 2, 0, 'Afterimage', 'Dashing through an attack slows time for a moment and makes your next hit a sure critical.', { req: ['w_slip'], t: 't' }),
      N('m_dash', 2, 1, 'Dash Strike', 'Your dash damages every enemy you pass through.', { req: ['w_nimble'], t: 't' }),
      N('m_updraft', 2, 2, 'Updraft', 'A downward strike on an enemy gives back your air dash and double jump.', { req: ['m_gust'] }),
      N('m_moment', 3, 0, 'Momentum', 'Your next hit after a dash deals +50% damage.', { req: ['m_after', 'm_dash', 'm_updraft'], grp: 'm3' }),
      N('m_quick', 3, 1, 'Quickstep', 'Your dash recovers 40% faster.', { req: ['m_after', 'm_dash', 'm_updraft'], grp: 'm3' }),
      N('m_tail', 3, 2, 'Tailwind', 'Sprinting slowly fills your Fervor ring.', { req: ['m_after', 'm_dash', 'm_updraft'], grp: 'm3' }),
      N('m_phantom', 4, 0, 'Phantom', 'Each dash leaves an afterimage behind that explodes a moment later.', { req: ['m_moment', 'm_quick', 'm_tail'], grp: 'm4', t: 'c' }),
      N('m_storm', 4, 2, 'Stormrunner', 'Kills instantly refresh your dash and air dashes, and Dash Strike hits twice as hard.', { req: ['m_moment', 'm_quick', 'm_tail'], grp: 'm4', t: 'c' })] },
    lantern: { name: 'Lantern', col: '#ffe08a', desc: 'Abilities and glow: cast more, cast harder, burn brighter.', paths: ['Pyre', 'Ember'], nodes: [
      N('l_kindle', 0, 1, 'Kindle', 'Abilities deal 15% more damage.'),
      N('l_pyre', 1, 0, 'Wildfire', 'Abilities deal 25% more damage.', { req: ['l_kindle'], grp: 'l1', path: 'Pyre' }),
      N('l_thrift', 1, 2, 'Thrift', 'Abilities cost 20% less glow.', { req: ['l_kindle'], grp: 'l1', path: 'Ember' }),
      N('l_sear', 2, 0, 'Searing', 'Abilities land critical hits 15% more often.', { req: ['l_pyre'] }),
      N('l_echo', 2, 1, 'Echo Cast', 'One cast in five fires a second time a moment later, for free.', { req: ['l_kindle'], t: 't' }),
      N('l_deep', 2, 2, 'Deep Flame', '+30 max glow.', { req: ['l_thrift'] }),
      N('l_siphon', 3, 0, 'Glow Siphon', 'Staff hits give 50% more glow.', { req: ['l_sear', 'l_echo', 'l_deep'], grp: 'l3' }),
      N('l_hearth', 3, 1, 'Hearthlight', 'Your focus heals restore 40% more health.', { req: ['l_sear', 'l_echo', 'l_deep'], grp: 'l3' }),
      N('l_fervor', 3, 2, 'Kindled Spirit', 'Your Fervor ring fills twice as fast.', { req: ['l_sear', 'l_echo', 'l_deep'], grp: 'l3' }),
      N('l_undying', 4, 0, 'Undying Flame', 'Glow slowly refills by itself, and abilities deal 10% more.', { req: ['l_siphon', 'l_hearth', 'l_fervor'], grp: 'l4', t: 'c' }),
      N('l_sunborn', 4, 2, 'Sunborn', 'Radiance lasts 50% longer, and every ability you cast during it bursts with light.', { req: ['l_siphon', 'l_hearth', 'l_fervor'], grp: 'l4', t: 'c' })] }
  };
  for (const k in TREE2) delete TREE2[k]; Object.assign(TREE2, DEF);
  for (const k in TNODE) delete TNODE[k]; for (const b in TREE2) for (const n of TREE2[b].nodes) { n.b = b; TNODE[n.id] = n; }
}
function pState(c, n, depth = 0) { // have | closed | locked | level | open
  if (tHas(c, n.id)) return 'have';
  if (n.grp && TREE2[n.b].nodes.some(o => o.grp === n.grp && o.id !== n.id && tHas(c, o.id))) return 'closed';
  if (n.req && !n.req.some(r => tHas(c, r))) return depth < 4 && n.req.every(r => pState(c, TNODE[r], depth + 1) === 'closed') ? 'closed' : 'locked';
  if (n.need && !n.need.every(r => tHas(c, r))) return 'locked';
  if ((c.level || 1) < PROW_LV[n.row]) return 'level';
  return 'open';
}
tSpent = function (c) { let s = 0; for (const id in ((c.tree && c.tree.n) || {})) if (c.tree.n[id] && TNODE[id]) s += TNODE[id].cost; return s; };

// ---------- abilities and their evolutions ----------
SKILLS.chain_spark = { name: 'Chain Spark', active: true, cost: 22, desc: 'Lightning leaps from enemy to enemy.' };
const PAB_ORDER = ['ember_bolt', 'lantern_burst', 'stone_ward', 'thorn_lash', 'gale_slash', 'mend', 'chain_spark'];
const PAB = {
  ember_bolt: { col: '#ffa040', base: 'Hurl a bolt of lantern-fire straight ahead. Hold up or down to fire that way.',
    a: { name: 'Scatterfire', t2: 'Splits into 3 bolts in a fan (75% damage each).', t3: '5 bolts, and each bursts into sparks when it hits.' },
    b: { name: 'Dawn Lance', t2: 'A bigger, faster bolt with +40% damage that pierces every enemy in its path.', t3: 'Explodes in a blast of light at the end of its flight.' } },
  lantern_burst: { col: '#ffe8a0', base: 'A ring of light sears everything around you.',
    a: { name: 'Nova', t2: 'A much bigger ring that hurls enemies back and stuns them.', t3: 'A second pulse follows half a second later.' },
    b: { name: 'Sunwell', t2: 'Leaves a pool of light for 4 seconds that burns enemies and heals allies standing in it.', t3: 'The pool drags nearby enemies into it.' } },
  stone_ward: { col: '#c8c0a8', base: 'A shell of stone blocks the next two hits.',
    a: { name: 'Mirror Ward', t2: 'Enemy shots that touch the ward fly back as yours.', t3: '3 charges, and reflected shots hit twice as hard.' },
    b: { name: 'Bramble Ward', t2: 'Each blocked hit lashes thorns at every enemy near you.', t3: '3 charges, and each block restores 6 glow.' } },
  thorn_lash: { col: '#90e070', base: 'A long whip of thorns strikes far ahead. Hold up or down to lash that way.',
    a: { name: 'Chain Lash', t2: 'The lash jumps from the first enemy to 2 more nearby.', t3: 'Jumps to 4 more, and stuns every one it touches.' },
    b: { name: 'Snaring Vine', t2: 'Roots enemies in place for a moment and drags them toward you.', t3: 'Rooted enemies take +30% damage for 4 seconds.' } },
  gale_slash: { col: '#c8d8ff', base: 'Surge forward, cutting through foes. Nothing can touch you.',
    a: { name: 'Tempest', t2: 'Leaves spinning wind blades along your path.', t3: 'A kill during the surge refunds its glow.' },
    b: { name: 'Blink Cut', t2: 'Goes much farther and marks every enemy you pass: your next staff hit on a marked enemy deals +75%.', t3: 'Marked enemies take +50% damage from everything for 3 seconds.' } },
  mend: { col: '#a0ffb0', base: 'Restore a third of your health over a few moments (and help allies near you).',
    a: { name: 'Sanctuary', t2: 'Also raises a dome for 3 seconds: allies inside take half damage.', t3: 'The dome also burns away enemy shots that enter it.' },
    b: { name: 'Bloodlight', t2: 'Heals half your health at once, and your next 5 staff hits each heal 1.', t3: 'Costs a third less glow.' } },
  chain_spark: { col: '#9ad8ff', base: 'Lightning leaps between up to 3 enemies. Only the Storm Tome, hidden in a secret hollow, can teach it.',
    a: { name: 'Storm Chain', t2: 'Leaps between up to 6 enemies, from farther away.', t3: 'Each leap hits 15% harder than the last.' },
    b: { name: 'Overload', t2: 'Stuns every target, and the last one explodes.', t3: 'Every target takes +25% damage for 3 seconds.' } }
};
function progOf(c) { if (!c.prog || !c.prog.v) ensureGear(c); return c.prog; }
function abOf(c, k) { return (progOf(c).ab[k]) || { r: 0 }; }
function abPath(c, k, x) { const a = abOf(c, k); return a.r >= 2 && (a.path === x || !!a.both); }
// what buying the next step of an ability would cost, and whether you can
function abNext(c, k, path) {
  const a = abOf(c, k), pr = progOf(c), sp = c.treePts || 0, sh = pr.sh || 0, lv = c.level || 1;
  const res = (kind, cost, why) => Object.assign({ kind, ok: !why && sp >= cost.sp && sh >= (cost.sh || 0) && lv >= (cost.lv || 1), why: why || (lv < (cost.lv || 1) ? 'Opens at level ' + cost.lv + '.' : sp < cost.sp ? 'Needs ' + cost.sp + ' skill point' + (cost.sp > 1 ? 's' : '') + '.' : sh < (cost.sh || 0) ? 'Needs ' + cost.sh + ' Ember Shards.' : '') }, cost);
  if (!a.r) return k === 'chain_spark' && !pr.tome ? res('learn', { sp: 1 }, 'Find the Storm Tome in a secret hollow.') : res('learn', { sp: 1 });
  if (a.r === 1) return res('r2', PRANK.r2, path ? null : 'Choose a path.');
  if (a.r === 2) return res('r3', PRANK.r3);
  if (!a.both) return res('asc', PRANK.asc);
  return { kind: 'max', ok: false, why: 'Fully evolved.' };
}
function abBuy(p, k, path) {
  const c = p.char, n = abNext(c, k, path); if (!n.ok) return n.why || 'Not yet.';
  const pr = progOf(c); c.treePts -= n.sp; pr.sh -= n.sh || 0;
  if (n.kind === 'learn') { pr.ab[k] = { r: 1 }; if (!c.skills.includes(k)) c.skills.push(k); if (!c.equipped[0]) c.equipped[0] = k; else if (!c.equipped[1] && c.equipped[0] !== k) c.equipped[1] = k; }
  else if (n.kind === 'r2') { pr.ab[k].r = 2; pr.ab[k].path = path; }
  else if (n.kind === 'r3') pr.ab[k].r = 3;
  else if (n.kind === 'asc') pr.ab[k].both = true;
  progFanfare(p, PAB[k].col, n.kind !== 'learn');
  if (!Net.isGuest) saveGame(); return null;
}

// ---------- milestones and feats ----------
const PMILE = [
  { lv: 1, name: 'Talents and abilities', text: 'The first row of every talent branch, and Rank I of every ability you can buy.' },
  { lv: 3, name: 'Talent paths', text: 'Row 2 opens: choose a path in each branch. The other path closes.' },
  { lv: 6, name: 'Techniques', text: 'Row 3 opens: Charged Strike, Parry, Dash Strike, Echo Cast and more.' },
  { lv: 8, name: 'Ability evolutions', text: 'Spend points and Ember Shards to evolve an ability into one of two forms.' },
  { lv: RAD_LV, name: 'Radiance', text: 'Fighting fills the Fervor ring around your glow. When it is full, press Skill 1 and Skill 2 together.' },
  { lv: 11, name: 'Row 4 talents', text: 'A three-way choice in every branch.' },
  { lv: 14, name: 'Ability mastery', text: 'Rank III: master the evolution you chose.' },
  { lv: 18, name: 'Capstones', text: 'The last row of every branch: pick one of two.' },
  { lv: 22, name: 'Radiance II', text: 'Radiance lasts 12 seconds and heals a quarter of your health when it starts.' },
  { lv: 26, name: 'Ascension', text: 'Learn the evolution you did not pick as well, for both at once.' }];
const PFEATS = [
  { id: 'parry', name: 'Perfect Guard', text: 'Parry 10 attacks.', n: 10 },
  { id: 'crowd', name: 'Crowd Breaker', text: 'Defeat 3 enemies with one ability cast.', n: 1 },
  { id: 'clean', name: 'Untouched', text: 'Defeat a dungeon boss without getting hurt in the fight.', n: 1 },
  { id: 'champ', name: 'Champion Slayer', text: 'Defeat a champion.', n: 1 },
  { id: 'sec', name: 'Hollow Seeker', text: 'Find 3 secret hollows.', n: 3 },
  { id: 'crit', name: 'Keen Strikes', text: 'Land 50 critical hits.', n: 50 },
  { id: 'rad', name: 'Lightbearer', text: 'Enter Radiance 5 times.', n: 5 },
  { id: 'streak', name: 'Unbroken', text: 'Land 25 hits in a row without getting hurt.', n: 25 }];
const who = p => UI.locals().length > 1 ? p.char.name + ': ' : '';
function giveShards(p, n) { const pr = progOf(p.char); pr.sh = (pr.sh || 0) + n; FX.text(p.cx, p.y - 26, '+' + n + ' Ember Shard' + (n > 1 ? 's' : ''), '#ff9a50'); }
function featAdd(p, id, amt = 1, max) {
  if (!p || p.remote || !p.char) return; const pr = progOf(p.char), F = PFEATS.find(f => f.id === id); if (!F || pr.fd[id]) return;
  pr.f[id] = max ? Math.max(pr.f[id] || 0, amt) : (pr.f[id] || 0) + amt;
  if (pr.f[id] >= F.n) { pr.fd[id] = 1; giveShards(p, 2); Audio2.fx('solve'); FX.ring(p.cx, p.cy, '#ff9a50', 34); UI.banner(who(p) + 'Feat complete: ' + F.name, F.text + '   +2 Ember Shards.'); }
}
function progFanfare(p, col, big) {
  Audio2.fx('levelup'); if (big) { Audio2.fx('solve', 0.8); shake(3); }
  for (let k = 0; k < (big ? 3 : 1); k++) FX.ring(p.cx, p.cy, k ? '#ffffff' : col, 26 + k * 16);
  FX.burst(p.cx, p.cy, col, big ? 40 : 20, { up: true });
}

// ---------- saves: move old characters onto the new system once ----------
{ const o = ensureGear; ensureGear = function (c) {
  o(c); if (!c || (c.prog && c.prog.v)) return;
  const old = (c.tree && c.tree.n) || {}, cap = { b_reaper: 1, b_blood: 1, w_armor: 1, w_stand: 1, l_undying: 1, l_lord: 1 }; let back = 0;
  for (const id in old) if (old[id]) back += cap[id] ? 2 : 1;
  const lv = c.level || 1, fromLevels = Math.max(0, lv - 1 - Math.floor(lv / 5) + (c.skillPts || 0));
  c.tree = { v: 2, n: {} }; c.treePts = (c.treePts || 0) + back + fromLevels; c.skillPts = 0; c.treeRefund = 0;
  c.prog = { v: 1, ab: {}, sh: 0, f: {}, fd: {}, tome: false };
  for (const k of c.skills || []) if (PAB[k]) c.prog.ab[k] = { r: 1 };
  if (back + fromLevels > 0) c.progNote = back + fromLevels;
}; }
if (typeof newSave === 'function') { const o = newSave; newSave = function () { const s = o.apply(this, arguments); s.prog = { v: 1, ab: {}, sh: 0, f: {}, fd: {}, tome: false }; for (const k of s.skills || []) if (PAB[k]) s.prog.ab[k] = { r: 1 }; return s; }; }

// ---------- level ups: a point every level, and a fanfare at every milestone ----------
Player.prototype.gainXp = function (n) {
  const c = this.char; n = Math.round(n * (1 + 0.2 * this.famBuff('owl') + 0.25 * this.famBuff('skull'))); c.xp += n; progOf(c);
  while (c.xp >= XP_NEXT(c.level)) {
    c.xp -= XP_NEXT(c.level); c.level++; c.statPts += 2; c.treePts = (c.treePts || 0) + 1;
    this.hp = this.maxHp(); FX.burst(this.cx, this.cy, '#ffe080', 36, { up: true });
    const m = PMILE.find(q => q.lv === c.level);
    if (m) { progFanfare(this, '#ffe080', true); UI.banner(who(this) + 'Level ' + c.level + ':  ' + m.name + '!', m.text); }
    else { Audio2.fx('levelup'); UI.banner(who(this) + 'Level ' + c.level, '+1 skill point  \u00B7  +2 attribute points.  Spend skill points on the Skills screen.'); }
  }
};

// ---------- world effects: lightning, pools of light, domes ----------
const PFX = [], PFIELDS = [];
function zap(x1, y1, x2, y2, col) { PFX.push({ x1, y1, x2, y2, col: col || '#bfe6ff', born: G.frame, life: 12 }); }
function stunE(e, t) { if (!e.isBoss && !e.dead) e.stun = Math.max(e.stun || 0, t); }
function vulnE(e, m, t) { e.vulnM = Math.max(G.frame < (e.vulnT || 0) ? e.vulnM : 1, m); e.vulnT = G.frame + t; }
function hitArea(p, box, dmg, o = {}) { // enemies only, so dashes and pools never flip levers
  const list = [];
  for (const e of G.enemies) {
    if (e.dead || e.spawnFx > 0 || p.hitSet.has(e)) continue;
    if (!overlap(box, e.hurtbox ? e.hurtbox() : e) || (typeof canReach === 'function' && !canReach(p, e))) continue;
    p.hitSet.add(e); list.push(e); const s0 = p._skillHit; p._skillHit = o.skill !== false;
    const crit = R.next() < p.critChance(); hitEnemy(e, Math.max(1, Math.round(dmg * (crit ? 1.75 : 1))), o.kb || [sign(e.cx - p.cx) || p.face, 0], crit, p); p._skillHit = s0;
  }
  return list;
}
const circ = (x, y, r) => ({ x: x - r, y: y - r, w: r * 2, h: r * 2 });
function chainFrom(p, start, count, range, dmg, o = {}) {
  const hit = new Set(o.exclude || []); let from = start || p, d = dmg; const list = []; if (start) hit.add(start);
  for (let i = 0; i < count; i++) {
    let best = null, bd = range;
    for (const e of G.enemies) { if (e.dead || e.spawnFx > 0 || hit.has(e)) continue; const dd = dist(from.cx, from.cy, e.cx, e.cy); if (dd < bd && (from !== p || typeof canReach !== 'function' || canReach(p, e))) { bd = dd; best = e; } }
    if (!best) break;
    zap(from.cx, from.cy, best.cx, best.cy, o.col); hit.add(best); list.push(best);
    const s0 = p._skillHit; p._skillHit = true; const crit = R.next() < p.critChance(); hitEnemy(best, Math.max(1, Math.round(d * (crit ? 1.75 : 1))), [sign(best.cx - from.cx) || 1, 0], crit, p); p._skillHit = s0;
    if (o.stun) stunE(best, o.stun); if (o.vuln) vulnE(best, o.vuln, 180); if (o.grow) d *= 1.15; from = best;
  }
  return list;
}
{ const o = FX.draw; FX.draw = function (ctx, cx, cy, layer) {
  const r = o.apply(this, arguments); if (layer) return r;
  for (const f of PFIELDS) {
    const x = Math.round(f.x - cx), y = Math.round(f.y - cy), a = Math.min(1, f.t / 30);
    if (f.kind === 'well') { const g = ctx.createRadialGradient(x, y, 2, x, y, f.R); g.addColorStop(0, rgba('#fff0a0', 0.35 * a)); g.addColorStop(1, rgba('#ffd060', 0)); ctx.fillStyle = g; ctx.fillRect(x - f.R, y - f.R, f.R * 2, f.R * 2);
      ctx.strokeStyle = rgba('#ffe8a0', (0.4 + 0.2 * Math.sin(G.frame / 6)) * a); ctx.beginPath(); ctx.arc(x, y, f.R - 2, 0, 7); ctx.stroke(); }
    else { ctx.fillStyle = rgba('#a0ffb0', 0.1 * a); ctx.beginPath(); ctx.arc(x, y, f.R, Math.PI, 0); ctx.fill(); ctx.strokeStyle = rgba('#c8ffd0', (0.5 + 0.25 * Math.sin(G.frame / 5)) * a); ctx.beginPath(); ctx.arc(x, y, f.R, Math.PI, 0); ctx.stroke(); }
  }
  for (let i = PFX.length - 1; i >= 0; i--) {
    const z = PFX[i], age = G.frame - z.born; if (age > z.life || age < 0) { PFX.splice(i, 1); continue; }
    ctx.globalAlpha = 1 - age / z.life; ctx.strokeStyle = z.col; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(Math.round(z.x1 - cx), Math.round(z.y1 - cy));
    for (let k = 1; k < 5; k++) { const t = k / 5; ctx.lineTo(Math.round(lerp(z.x1, z.x2, t) - cx + R.range(-4, 4)), Math.round(lerp(z.y1, z.y2, t) - cy + R.range(-4, 4))); }
    ctx.lineTo(Math.round(z.x2 - cx), Math.round(z.y2 - cy)); ctx.stroke(); ctx.globalAlpha = 1;
  }
  return r;
}; }

// ---------- casting: every ability, at every rank ----------
{ const P = Player.prototype, osc = P.skillCost;
  P.skillCost = function (S) { if (this.radT > 0) return 0; let v = osc.call(this, S); if (S === SKILLS.mend && abPath(this.char, 'mend', 'b') && abOf(this.char, 'mend').r >= 3) v = Math.round(v * 0.67); return v; };
  P.cast = function (sk, free) {
    if (this._noCast === G.frame) return;
    if (!sk || !SKILLS[sk] || !SKILLS[sk].active) { if (sk === null || sk === undefined) UI.toast(who(this) + 'No ability on that button. Pick one on the Skills screen.'); return; }
    const S = SKILLS[sk], cost = free ? 0 : this.skillCost(S);
    if (!free && (this.glow < cost || this.castT > 0)) { if (this.glow < cost) { UI.toast(who(this) + 'Not enough glow.'); Audio2.fx('wrong', 0.5); } return; }
    if (sk === 'chain_spark' && !G.enemies.some(e => !e.dead && dist(e.cx, e.cy, this.cx, this.cy) < (abPath(this.char, sk, 'a') ? 110 : 85))) { if (!free) { UI.toast(who(this) + 'No enemy close enough for Chain Spark.'); Audio2.fx('wrong', 0.5); } return; }
    this.glow -= cost; this.castT = 20; this._lastCast = { f: G.frame, cost }; if (!free) { this._castF = G.frame; this._castKills = 0; }
    castAbility(this, sk, cost);
    const c = this.char;
    if (!free && tHas(c, 'l_echo') && R.chance(0.2)) this._echo = { k: sk, t: 14 };
    if (this.radT > 0 && tHas(c, 'l_sunborn')) { this.hitSet.clear(); hitArea(this, circ(this.cx, this.cy, 44), this.damage() * 0.8); FX.ring(this.cx, this.cy, '#fff4c0', 44); }
  };
}
function castAbility(p, sk, cost) {
  const c = p.char, ab = abOf(c, sk), A = abPath(c, sk, 'a'), B = abPath(c, sk, 'b'), M3 = ab.r >= 3, M = p.skillMul ? p.skillMul() : 1, spi = p.stat('spi'), mig = p.stat('mig');
  switch (sk) {
    case 'ember_bolt': {
      const d = Math.round((4 + spi * 1.7) * M), fan = A ? (M3 ? [-1.6, -0.8, 0, 0.8, 1.6] : [-1.1, 0, 1.1]) : [0];
      for (const vy of fan) G.shots.push(new Shot(p.cx + p.face * 8, p.cy - 2, p.face * (B ? 6.4 : 5.2), vy, { owner: p, sk: 1, dmg: Math.max(1, Math.round(d * (B ? 1.4 : 1) * (A ? 0.75 : 1))), color: B ? '#fff0a0' : '#ffa040', r: B ? 6 : 4, life: 90, kind: B ? 'pierce' : 'bolt', boom: B && M3 ? Math.round(d * 1.2) : 0, spark: A && M3 ? Math.max(1, Math.round(d * 0.5)) : 0 }));
      Audio2.fx('shoot'); break;
    }
    case 'lantern_burst': {
      const R0 = A ? 80 : 56, d = Math.round((6 + spi * 2) * M), pulse = (x, y, dd, col) => { FX.ring(x, y, col, R0); Audio2.fx('boom', 0.6); shake(3); p.hitSet.clear(); p.applyHits(circ(x, y, R0), dd, 'side', { skill: true });
        if (A) for (const e of p.hitSet) if (G.enemies.includes(e) && !e.dead) { stunE(e, 60); if (!e.isBoss) { e.vx = (sign(e.cx - x) || 1) * 4; e.vy = -2; } } };
      pulse(p.cx, p.cy, d, A ? '#fff4c8' : '#ffe8a0');
      if (A && M3) (p._timers = p._timers || []).push({ t: 30, fn: () => pulse(p.cx, p.cy, Math.round(d * 0.7), '#ffffff') });
      if (B) PFIELDS.push({ kind: 'well', owner: p, x: p.cx, y: p.cy, R: 50, t: 240, dmg: Math.max(1, Math.round(d * 0.35)), pull: M3 });
      break;
    }
    case 'stone_ward': p.ward = M3 && (A || B) ? 3 : 2; p.wardT = 420; Audio2.fx('clank'); FX.ring(p.cx, p.cy, A ? '#d8f0ff' : B ? '#90e070' : '#b0a890', 20); break;
    case 'thorn_lash': {
      p.hitSet.clear(); const hb = { x: p.face > 0 ? p.x + p.w : p.x - 86, y: p.y + 2, w: 86, h: 12 }, d = Math.round((5 + Math.round(mig * 1.3)) * M);
      p.applyHits(hb, d, 'side', { skill: true }); FX.lash(p, hb); Audio2.fx('swing', 1.3);
      const hits = [...p.hitSet].filter(e => G.enemies.includes(e));
      if (A && hits.length) chainFrom(p, hits[0], M3 ? 4 : 2, 72, Math.round(d * 0.8), { exclude: hits, stun: M3 ? 30 : 0, col: '#b8ff90' });
      if (B) for (const e of hits) { stunE(e, 90); zap(p.cx, p.cy, e.cx, e.cy, '#70c050'); if (!e.isBoss) { e.vx = (sign(p.cx - e.cx) || 1) * 3.5; e.vy = -1.5; } if (M3) vulnE(e, 1.3, 240); }
      break;
    }
    case 'gale_slash': p.galeT = B ? 26 : 16; p.hitSet.clear(); Audio2.fx('dash'); p._galeRefund = A && M3 ? cost : 0; break;
    case 'mend':
      if (B) { p.heal(Math.round(p.maxHp() * 0.5)); p.bloodHits = 5; FX.ring(p.cx, p.cy, '#ff7088', 26); Audio2.fx('heal'); }
      else { p.regen = Math.ceil(p.maxHp() / 3); Audio2.fx('heal'); FX.ring(p.cx, p.cy, '#a0ffb0', 26); healArea(p, q => { q.regen = Math.max(q.regen || 0, Math.ceil(q.maxHp() / 3)); }); }
      if (A) PFIELDS.push({ kind: 'dome', owner: p, x: p.cx, y: p.y + p.h, R: 46, t: 180, r3: M3 });
      break;
    case 'chain_spark': {
      const d = Math.round((5 + Math.round(spi * 1.5)) * M), list = chainFrom(p, null, A ? 6 : 3, A ? 110 : 85, d, { stun: B ? 45 : 0, vuln: B && M3 ? 1.25 : 0, grow: A && M3 });
      if (B && list.length) { const L = list[list.length - 1]; FX.ring(L.cx, L.cy, '#9ad8ff', 40); Audio2.fx('boom', 0.5); p.hitSet.clear(); hitArea(p, circ(L.cx, L.cy, 40), d); }
      Audio2.fx('shoot', 1.4); break;
    }
  }
}
// gale slash: blades and marks
{ const o = Player.prototype.galeHit; Player.prototype.galeHit = function () {
  const r = o.apply(this, arguments), c = this.char;
  if (abPath(c, 'gale_slash', 'a') && this.galeT % 4 === 0) G.shots.push(new Shot(this.cx, this.cy, 0, 0, { owner: this, sk: 1, dmg: Math.max(1, Math.round(this.damage() * 0.5)), color: '#c8d8ff', r: 7, life: 60, kind: 'pierce' }));
  if (abPath(c, 'gale_slash', 'b')) for (const e of this.hitSet) if (G.enemies.includes(e) && e.markBy !== this) { e.markBy = this; e.markT = G.frame + 240; FX.text(e.cx, e.y - 8, 'marked', '#c8d8ff'); if (abOf(c, 'gale_slash').r >= 3) vulnE(e, 1.5, 180); }
  return r;
}; }
// shots: explosions and sparks at the end, reflection by wards, domes eating enemy shots
{ const op = Shot.prototype.pop; Shot.prototype.pop = function () {
  const r = op.apply(this, arguments), p = this.owner;
  if (p && p.char && !p.remote && (this.boom || this.spark)) {
    const R0 = this.boom ? 44 : 22; FX.ring(this.x, this.y, this.boom ? '#fff0a0' : '#ffb050', R0); if (this.boom) { Audio2.fx('boom', 0.5); shake(2); }
    p._shotHit = true; try { for (const e of G.enemies) if (!e.dead && (this.boom || !this.hit.has(e)) && dist(e.cx, e.cy, this.x, this.y) < R0) hitEnemy(e, this.boom || this.spark, [sign(e.cx - this.x) || 1, -0.5], false, p); } finally { p._shotHit = false; }
  }
  return r;
};
  const ou = Shot.prototype.update; Shot.prototype.update = function () {
    if (!this.owner && !this.dead) {
      const box = { x: this.x - this.r - 2, y: this.y - this.r - 2, w: this.r * 2 + 4, h: this.r * 2 + 4 };
      for (const p of G.players) {
        if (p.remote || p.downed || !p.char || !overlap(box, p)) continue;
        const mw = p.ward > 0 && abPath(p.char, 'stone_ward', 'a'), ms = tHas(p.char, 'w_mirror') && G.frame >= (p._mirrorF || 0);
        if (!mw && !ms) continue;
        const dbl = ms || (mw && abOf(p.char, 'stone_ward').r >= 3); if (mw) p.ward--; else p._mirrorF = G.frame + 360;
        this.owner = p; this.vx = -(this.vx || p.face) * 1.3; this.vy = -this.vy * 0.5; this.grav = 0; this.dmg = Math.round(Math.max(this.dmg, p.damage()) * (dbl ? 2 : 1)); this.hit = new Set(); this.t = 0; this.life = Math.max(this.life || 0, 70); this.color = '#d8f0ff';
        FX.burst(this.x, this.y, '#d8f0ff', 10); FX.text(p.cx, p.y - 10, 'REFLECT', '#d8f0ff'); Audio2.fx('clank'); break;
      }
      if (!this.owner) for (const f of PFIELDS) if (f.kind === 'dome' && f.r3 && dist(f.x, f.y, this.x, this.y) < f.R) { this.pop(); return; }
    }
    const p = this.owner; if (p && p.char) { p._shotHit = true; try { return ou.apply(this, arguments); } finally { p._shotHit = false; } }
    return ou.apply(this, arguments);
  };
}

// ---------- hits: radiance, riposte, momentum, marks, weak spots, lightning on the staff ----------
{ const o = hitEnemy; hitEnemy = function (e, d, kb, crit, src) {
  if (!(src && src.char && !src.remote) || !e || e.dead) return o.call(this, e, d, kb, crit, src);
  const c = src.char, skill = !!(src._skillHit || src._shotHit); let m = 1;
  if (src.radT > 0) m *= 1.4;
  if (G.frame < (e.vulnT || 0)) m *= e.vulnM || 1;
  if (!skill) {
    if (src.riposteT > 0) { m *= 3; src.riposteT = 0; FX.text(e.cx, e.y - 14, 'RIPOSTE', '#9ad0ff'); FX.ring(e.cx, e.cy, '#9ad0ff', 20); }
    if (src.momentumT > 0) { m *= 1.5; src.momentumT = 0; }
    if (e.markBy === src && G.frame < (e.markT || 0)) { m *= 1.75; e.markT = 0; FX.text(e.cx, e.y - 14, 'MARK', '#c8d8ff'); }
    if (src.bloodHits > 0) { src.bloodHits--; src.heal(1, true); FX.burst(src.cx, src.cy, '#ff7088', 4); }
    if (src._hitDir === 'down' && tHas(c, 'm_updraft')) { src.airDash = true; src.canDbl = true; src.gust = true; }
    if (src.afterT > 0 && crit) src.afterT = 0;
  }
  if (crit) { featAdd(src, 'crit'); if (tHas(c, 'b_duel')) stunE(e, 18); }
  if (src._heavy) { stunE(e, 40); kb = [(kb && kb[0] || src.face) * 2, -0.6]; }
  d = Math.max(1, Math.round(d * m));
  src._streak = (src._streak || 0) + 1; featAdd(src, 'streak', src._streak, true);
  progFervor(src, skill ? 1.5 : 3);
  const s0 = src._skillHit; src._skillHit = skill;
  let r; try { r = o.call(this, e, d, kb, crit, src); } finally { src._skillHit = s0; }
  if (!skill && !src._arcing && tHas(c, 'b_arc')) {
    let best = null, bd = 64; for (const q of G.enemies) if (q !== e && !q.dead && !(q.spawnFx > 0)) { const dd = dist(q.cx, q.cy, e.cx, e.cy); if (dd < bd) { bd = dd; best = q; } }
    if (best) { src._arcing = true; zap(e.cx, e.cy, best.cx, best.cy); try { hitEnemy(best, Math.max(1, Math.round(d * 0.5)), [sign(best.cx - e.cx) || 1, 0], false, src); } finally { src._arcing = false; } }
  }
  return r;
}; }
function progFervor(p, n) {
  if (!p || p.remote || (p.char.level || 1) < RAD_LV || p.radT > 0) return;
  p.fervor = Math.min(100, (p.fervor || 0) + n * (tHas(p.char, 'l_fervor') ? 2 : 1));
}
{ const o = killEnemy; killEnemy = function (e) {
  const r = o.apply(this, arguments), p = e && e.lastHitBy;
  if (p && p.char && !p.remote) {
    progFervor(p, 8);
    if (p._castF && G.frame - p._castF < 90) { p._castKills = (p._castKills || 0) + 1; if (p._castKills >= 3) featAdd(p, 'crowd'); }
    if (p._galeRefund && p.galeT > 0) { p.glow = Math.min(p.maxGlow(), p.glow + p._galeRefund); FX.text(p.cx, p.y - 14, '+glow', '#ffe8a0'); p._galeRefund = 0; }
    if (tHas(p.char, 'm_storm')) { p.dashCD = 0; p.airDash = true; p.gust = true; }
  }
  return r;
}; }

// ---------- getting hit: parry, perfect dodge, domes, bramble, bracing ----------
{ const P = Player.prototype, oh = P.hurt; P.hurt = function (raw, fromX, hazard) {
  if (this.downed || this.remote) return oh.apply(this, arguments);
  const c = this.char;
  if (!hazard && this.inv <= 0 && !(this.pearlT > 0) && !(this.galeT > 0)) {
    if (tHas(c, 'w_parry') && this.atkT > 0 && this.atkT >= (tHas(c, 'w_mirror') ? 6 : 8)) {
      let best = null, bd = 60; for (const e of G.enemies) if (!e.dead) { const dd = dist(e.cx, e.cy, this.cx, this.cy); if (dd < bd) { bd = dd; best = e; } }
      if (best) { stunE(best, 50); FX.burst(best.cx, best.cy, '#ffffff', 10); }
      this.inv = Math.max(this.inv, 24); this.glow = Math.min(this.maxGlow(), this.glow + 15); G.hitstop = Math.max(G.hitstop || 0, 8);
      if (tHas(c, 'w_riposte')) this.riposteT = 90; progFervor(this, 25); featAdd(this, 'parry');
      FX.ring(this.cx, this.cy, '#ffffff', 24); FX.text(this.cx, this.y - 12, 'PARRY', '#ffffff'); Audio2.fx('clank'); Audio2.fx('select', 0.6); return;
    }
    if (this.dashT > 0 && tHas(c, 'w_slip')) {
      if (tHas(c, 'm_after') && G.frame >= (this._afterCD || 0)) { this._afterCD = G.frame + 45; this.afterT = 120; G.hitstop = Math.max(G.hitstop || 0, 10); progFervor(this, 10); FX.after(this); FX.text(this.cx, this.y - 12, 'DODGE!', '#a8f0c8'); Audio2.fx('dash', 1.4); }
      return;
    }
    for (const f of PFIELDS) if (f.kind === 'dome' && dist(f.x, f.y, this.cx, this.cy) < f.R + 4) { raw = raw * 0.5; break; }
  }
  const hp0 = this.hp, w0 = this.ward || 0, r = oh.call(this, raw, fromX, hazard);
  if (!hazard && w0 > 0 && (this.ward || 0) < w0 && abPath(c, 'stone_ward', 'b')) {
    this.hitSet.clear(); hitArea(this, circ(this.cx, this.cy, 52), Math.round((5 + Math.round(this.stat('mig') * 1.3)) * (this.skillMul ? this.skillMul() : 1)));
    FX.ring(this.cx, this.cy, '#90e070', 52); if (abOf(c, 'stone_ward').r >= 3) this.glow = Math.min(this.maxGlow(), this.glow + 6);
  }
  if (this.hp < hp0) { this._streak = 0; this._roomHurt = true; this.chargeT = 0; if (!hazard && tHas(c, 'w_brace')) { this.vx = 0; this.vy = Math.max(this.vy, -1.5); } }
  return r;
};
  const occ = P.critChance; P.critChance = function () { return this.afterT > 0 && !this._skillHit ? 1 : occ.apply(this, arguments); };
}

// ---------- the heavy blow and its spin ----------
function heavyStrike(p) {
  const cyc = tHas(p.char, 'b_whirl'); p.atkT = 14; p.atkCD = p.atkCool(); p.hitSet.clear(); p.atkDir = 'side';
  const hb = cyc ? { x: p.cx - 46, y: p.y - 14, w: 92, h: p.h + 22 } : { x: p.face > 0 ? p.x + p.w - 4 : p.x - 44, y: p.y - 10, w: 48, h: p.h + 14 };
  p._heavy = true; try { p.applyHits(hb, Math.round(p.damage() * 2.5), 'side'); } finally { p._heavy = false; }
  FX.ring(p.cx + (cyc ? 0 : p.face * 18), p.cy, '#ff9a70', cyc ? 46 : 26); shake(4); Audio2.fx('boom', 0.5); Audio2.fx('swing', 0.7);
  if (cyc) for (const s of [-1, 1]) G.shots.push(new Shot(p.cx + s * 12, p.cy, s * 4.2, 0, { owner: p, sk: 1, dmg: Math.round(p.damage() * 1.2), color: '#ff9a70', r: 6, life: 40, kind: 'pierce' }));
}
function startRadiance(p) {
  const c = p.char, dur = Math.round((c.level >= 22 ? 720 : 480) * (tHas(c, 'l_sunborn') ? 1.5 : 1));
  p.radT = dur; p.radMax = dur; p.fervor = 0; p._noCast = G.frame;
  if (p._lastCast && G.frame - p._lastCast.f <= 8) p.glow = Math.min(p.maxGlow(), p.glow + p._lastCast.cost); // the half of the button press that cast a skill is refunded
  if (c.level >= 22) p.heal(Math.round(p.maxHp() * 0.25));
  progFanfare(p, LIGHT_COLORS[c.look.light] || '#ffe080', true); G.hitstop = Math.max(G.hitstop || 0, 10); featAdd(p, 'rad');
  FX.text(p.cx, p.y - 18, 'RADIANCE', '#fff4c0');
}

// ---------- every frame ----------
{ const P = Player.prototype, ou = P.update; P.update = function () {
  if (this.remote || this.downed || !this.char) return ou.apply(this, arguments);
  const c = this.char; progOf(c);
  if (tHas(c, 'm_gust')) { if (this.onGround) this.gust = true; else if (!this.airDash && this.gust && this.dashCD <= 0 && this.abil('dash') && this.pressed('dash')) { this.airDash = true; this.gust = false; } }
  if (c.level >= RAD_LV && !(this.radT > 0) && (this.fervor || 0) >= 100 && ((this.pressed('skill1') && this.held('skill2')) || (this.pressed('skill2') && this.held('skill1')))) startRadiance(this);
  const pd = this.dashT || 0, pa = this.atkT || 0;
  const r = ou.apply(this, arguments);
  if (this.downed) return r;
  // dashes
  if (this.dashT > pd) {
    if (tHas(c, 'm_quick')) this.dashCD = Math.round(this.dashCD * 0.6);
    if (tHas(c, 'm_dash')) this.hitSet.clear();
    if (tHas(c, 'm_phantom')) { (this._ghosts = this._ghosts || []).push({ x: this.cx, y: this.cy, t: 24 }); FX.add({ ghost: true, x: this.x, y: this.y, w: this.w, h: this.h, color: '#a8f0c8', life: 24, vx: 0, vy: 0 }); }
  }
  if (pd > 0 && this.dashT === 0 && tHas(c, 'm_moment')) this.momentumT = 60;
  if (this.dashT > 0 && tHas(c, 'm_dash')) hitArea(this, { x: this.x - 4, y: this.y - 2, w: this.w + 8, h: this.h + 4 }, this.damage() * 0.6 * (tHas(c, 'm_storm') ? 2 : 1));
  // radiance
  if (this.radT > 0) {
    this.radT--; if (G.frame % 3 === 0) FX.mote(this.cx + R.range(-8, 8), this.cy + R.range(-10, 8), LIGHT_COLORS[c.look.light] || '#ffe080');
    if (this.atkT > pa) G.shots.push(new Shot(this.cx + this.face * 10, this.cy - 2, this.face * 5.5, 0, { owner: this, sk: 1, dmg: Math.max(1, Math.round(this.damage() * 0.7)), color: LIGHT_COLORS[c.look.light] || '#fff4c0', r: 5, life: 34, kind: 'pierce' }));
  }
  if (tHas(c, 'm_tail') && this.sprinting) progFervor(this, 0.06);
  // the heavy blow
  if (tHas(c, 'b_charge')) {
    const h = this.held('attack');
    if (h && !this.healT && !this.dashT && !this.galeT) { this.chargeT = (this.chargeT || 0) + 1; if (this.chargeT === 34) { Audio2.fx('select', 0.6); FX.ring(this.cx, this.cy, '#ff9a70', 14); } if (this.chargeT >= 34 && G.frame % 6 === 0) FX.converge(this.cx, this.cy, '#ff9a70'); }
    else if (!h) { if ((this.chargeT || 0) >= 34) heavyStrike(this); this.chargeT = 0; }
  }
  // timers
  for (const k of ['riposteT', 'momentumT', 'afterT']) if (this[k] > 0) this[k]--;
  if (this._echo && --this._echo.t <= 0) { const k = this._echo.k; this._echo = null; this.castT = 0; FX.text(this.cx, this.y - 14, 'ECHO', '#ffe08a'); this.cast(k, true); }
  if (this._timers && this._timers.length) this._timers = this._timers.filter(t => { if (--t.t > 0) return true; t.fn(); return false; });
  if (this._ghosts && this._ghosts.length) this._ghosts = this._ghosts.filter(g => { if (--g.t > 0) return true; this.hitSet.clear(); hitArea(this, circ(g.x, g.y, 24), this.damage()); FX.ring(g.x, g.y, '#a8f0c8', 26); Audio2.fx('boom', 0.35); return false; });
  for (let i = PFIELDS.length - 1; i >= 0; i--) {
    const f = PFIELDS[i]; if (f.owner !== this) continue;
    if (--f.t <= 0) { PFIELDS.splice(i, 1); continue; }
    if (f.kind === 'well') {
      if (f.t % 30 === 0) { this.hitSet.clear(); hitArea(this, circ(f.x, f.y, f.R), f.dmg); for (const q of G.players) if (!q.remote && !q.downed && dist(q.cx, q.cy, f.x, f.y) < f.R) q.heal(1); }
      if (f.pull) for (const e of G.enemies) if (!e.dead && !e.isBoss && dist(e.cx, e.cy, f.x, f.y) < f.R * 1.7) e.vx = clamp((e.vx || 0) + sign(f.x - e.cx) * 0.3, -2.5, 2.5);
    }
  }
  return r;
}; }
{ const o = loadRoom; loadRoom = function () { PFIELDS.length = 0; PFX.length = 0; const r = o.apply(this, arguments); for (const p of G.players) if (!p.remote) { p._roomHurt = false; p._ghosts = []; p._timers = []; p._echo = null; } return r; }; }

// ---------- rewards for exploring and fighting ----------
{ const o = G.onBossDefeated; G.onBossDefeated = function (b) {
  const first = b && !G.save.cleared[b.dIndex], r = o.apply(this, arguments);
  for (const p of G.players) if (!p.remote) { progOf(p.char); if (first) { p.char.treePts = (p.char.treePts || 0) + 1; giveShards(p, 2); FX.text(p.cx, p.y - 16, '+1 skill point', '#ffe08a'); } if (!p._roomHurt) featAdd(p, 'clean'); }
  return r;
}; }
{ const o = onMiniBoss; onMiniBoss = function () { const r = o.apply(this, arguments); for (const p of G.players) if (!p.remote) { giveShards(p, 1); featAdd(p, 'champ'); } return r; }; }
{ const o = ENT.secret.prototype.hit; ENT.secret.prototype.hit = function (src) {
  const was = this.open, r = o.apply(this, arguments);
  if (!was && this.open) for (const p of G.players) if (!p.remote) {
    const pr = progOf(p.char); giveShards(p, 1); featAdd(p, 'sec');
    if (!pr.tome) { pr.tome = true; pr.ab.chain_spark = pr.ab.chain_spark || { r: 1 }; if (!p.char.skills.includes('chain_spark')) p.char.skills.push('chain_spark');
      setTimeout(() => { progFanfare(p, '#9ad8ff', true); UI.banner(who(p) + 'The Storm Tome!', 'A crackling tome lies in the hollow. You learned Chain Spark: put it on a button from the Skills screen.'); }, 1600); }
  }
  return r;
}; }

// ---------- the Fervor ring around your glow ----------
{ const o = UI.drawHud; UI.drawHud = function (ctx) {
  const r = o.apply(this, arguments);
  G.players.forEach((p, i) => {
    if (p.remote || !p.char || (p.char.level || 1) < RAD_LV) return;
    const right = i % 2 === 1, y0 = i >= 2 ? G.vh - 64 : 8, gx = right ? G.vw - 18 : 18, gy = y0 + 10, rad = p.radT > 0, k = rad ? p.radT / (p.radMax || 1) : (p.fervor || 0) / 100;
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.arc(gx, gy, 13, 0, 7); ctx.stroke();
    ctx.strokeStyle = rad ? '#ffffff' : k >= 1 ? (G.frame % 30 < 15 ? '#fff4c0' : '#ffb040') : '#e8a040';
    if (k > 0) { ctx.beginPath(); ctx.arc(gx, gy, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke(); }
    ctx.lineWidth = 1;
    if (k >= 1 && !rad && G.frame % 60 < 40) drawText(ctx, 'RADIANCE READY', gx + (right ? -16 : 16), gy + 16, '#fff4c0', { outline: OUTLINE, align: right ? 'right' : 'left' });
  });
  return r;
}; }
// a fresh hit only ever adds a short flinch; it must not cut a long stun (roots, parries, novas) short
{ const o = applyEnemyDamage; applyEnemyDamage = function (e) { const s0 = (e && e.stun) || 0, r = o.apply(this, arguments); if (e && s0 > (e.stun || 0)) e.stun = s0; return r; }; }
