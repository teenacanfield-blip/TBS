// ===== Bosses rise to meet you =====
// A boss used to be as strong as its dungeon number said, so a well-geared wanderer could stand inside it,
// soak every hit and still finish at full health. Now each boss, as it wakes, measures the party:
//  - its health is enough to last a set time against your best hitting (longer deeper down),
//  - its blows take a set share of your health after your armor, so defense still helps but never makes you untouchable.
// It never gets weaker than before: a wanderer who is behind still meets the old numbers.
'use strict';
const BOSS_SCALE = {
  hitsPerSec: 2.4,                 // how often a wanderer lands a staff hit, flat out
  fightSecs: i => 12 + i * 1.6,    // seconds of flat-out perfect hitting it takes (the first boss: 12s, the last: ~42s); real fights run about twice that
  hitShare: i => 0.085 + i * 0.0045 // share of your health one hit takes on Pro, after armor (dungeon 1: ~9%, the last: ~17%)
};
function bossScaleFor(b) {
  const L = G.players.filter(p => !p.remote && p.char); if (!L.length) return null;
  const D = DIFFICULTIES[(G.save && G.save.difficulty) || 'pro'] || DIFFICULTIES.pro, i = b.dIndex | 0;
  let dps = 0, raw = 0;
  for (const p of L) {
    const crit = clamp(p.critChance(), 0, 1), hit = p.damage() * (1 + 0.75 * crit);
    dps += hit * BOSS_SCALE.hitsPerSec;
    const def = p.defense(), through = 1 - def / (def + 12); // the share of a blow that gets past armor
    raw += BOSS_SCALE.hitShare(i) * p.maxHp() / Math.max(0.05, through);
  }
  dps *= G.players.length / L.length; // online partners hit as hard as the local average
  const finalMul = b.kind === 'demon' || b.kind === 'gloam' ? 1.25 : 1;
  return { hp: Math.round(dps * BOSS_SCALE.fightSecs(i) * D.ehp * finalMul), dmg: Math.round(raw / L.length) };
}
{ const up = Boss.prototype.update; Boss.prototype.update = function () {
  if (!this._scaled) {
    this._scaled = true;
    try {
      const s = bossScaleFor(this);
      if (s) {
        if (!Net.isGuest && s.hp > this.maxHp) { this.maxHp = s.hp; this.hp = s.hp; } // the host decides health; partners get it with the boss
        if (s.dmg > this.dmg) this.dmg = s.dmg; // each machine sizes the blows for its own players
      }
    } catch (e) { console.warn('boss scaling', e); }
  }
  return up.apply(this, arguments);
}; }
