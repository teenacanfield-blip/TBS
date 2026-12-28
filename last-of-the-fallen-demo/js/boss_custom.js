// ===== Boss Studio connection: art painted in studio.html replaces the built-in boss pictures =====
// Loaded last. window.BOSS_CUSTOM (boss_custom_data.js) holds, per boss kind:
//   base:   an edited base sprite (the first six bosses and the Hunger Below are animated from one small sprite)
//   frames: 'pose:phase:frame' -> { w, h, pal, rle: [colour, count, ...] (0 = empty, 1 = pal[0]), eyes: [[x, y, size, type]] }
//   name:   the boss's new name, shown everywhere the game names it
// Only the art and the name change: hit boxes, moves and health stay as they are.
'use strict';
const BossStudio = (() => {
  const custom = window.BOSS_CUSTOM || {}, made = new WeakMap(), builtIn = bossPose;
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function build(fr) {
    let a = made.get(fr); if (a) return a;
    const { c, x } = makeCanvas(fr.w, fr.h), img = x.createImageData(fr.w, fr.h), pal = fr.pal.map(hexToRgb); let i = 0;
    for (let k = 0; k < fr.rle.length; k += 2) { const n = fr.rle[k + 1], p = fr.rle[k] ? pal[fr.rle[k] - 1] : null; for (let j = 0; j < n; j++, i++) if (p) { img.data[i * 4] = p[0]; img.data[i * 4 + 1] = p[1]; img.data[i * 4 + 2] = p[2]; img.data[i * 4 + 3] = 255; } }
    x.putImageData(img, 0, 0); a = { c, eyes: fr.eyes.map(e => e.slice()), w: fr.w, h: fr.h, flash: whiteFlash(c) }; made.set(fr, a); return a;
  }
  // bosses that move by themselves have four frames in every pose; the others have one, plus any added in the studio
  const animated = kind => BA3_KINDS.has(kind);
  function find(kind, pose, phase, f) {
    const d = has(custom, kind) && custom[kind], F = d && d.frames; if (!F) return null;
    const at = pose + ':' + phase + ':'; if (animated(kind)) return F[at + f] || null;
    if (!F[at + 0]) return null; let n = 1; while (n < 4 && F[at + n]) n++; return F[at + (f % n)];
  }
  bossPose = function (kind, region, pose, phase = 1) {
    const fr = find(kind, pose, phase, BOSS_F); if (!fr) return builtIn.apply(this, arguments);
    const a = build(fr); return G._bxArt ? G._bxArt(a) : a;
  };
  // ---------- names ----------
  const born = DUNGEONS.map((d, i) => (i === 19 ? 'The Hunger Below' : d.bossName)), feats = new Map(ACHIEVEMENTS.map(a => [a, a[2]]));
  const kindAt = i => (i === 19 ? 'demon' : DUNGEONS[i].boss);
  const nameAt = i => { const k = kindAt(i), n = has(custom, k) && custom[k] && custom[k].name; return (typeof n === 'string' && n.trim()) || born[i]; };
  function rename() {
    for (let i = 0; i < 19; i++) DUNGEONS[i].bossName = nameAt(i); if (DUNGEONS[19].bossName !== '???') DUNGEONS[19].bossName = nameAt(19);
    for (const [a, text] of feats) { const m = /^boss_d(\d+)$/.exec(a[0]), i = m ? +m[1] : a[0] === 'boss1' ? 0 : a[0] === 'demon' ? 19 : -1; if (i < 0) continue; const at = text.toLowerCase().indexOf(born[i].toLowerCase()); if (at >= 0 && nameAt(i) !== born[i]) a[2] = text.slice(0, at) + nameAt(i) + text.slice(at + born[i].length); else a[2] = text; }
    if (G.room) { const m = /^d(\d+)b$/.exec(G.room.id); if (m && +m[1] < 19) G.room.name = nameAt(+m[1]); }
  }
  { const o = revealDemon; revealDemon = function (on) { o.apply(this, arguments); if (on) DUNGEONS[19].bossName = nameAt(19); }; } // still ??? until you have met it
  { const o = getRoom; getRoom = function (id) { const r = o.apply(this, arguments), m = /^d(\d+)b$/.exec(id); if (r && m && +m[1] < 19) r.name = nameAt(+m[1]); return r; }; }
  { const o = bookBosses; bookBosses = function () { const L = o.apply(this, arguments); for (const e of L) if (e.kind === 'demon') e.name = nameAt(19); return L; }; }
  { const o = bookName; bookName = function (e) { return e.isBoss && e.kind === 'demon' ? nameAt(19) : o.apply(this, arguments); }; }
  function forget(kind) {
    for (const k of [...bossArtCache.keys()]) if (k.startsWith('v3' + kind) || k.startsWith('v2' + kind)) bossArtCache.delete(k);
    for (const k in bxBoxCache) if (k.startsWith(kind)) delete bxBoxCache[k];
  }
  function rebuild(kind) { const B = window.BOSS_REBUILD; if (!B || !B[kind]) return; try { B[kind]((custom[kind] && custom[kind].base) || null); } catch (e) { console.warn('Boss art for ' + kind + ' could not be used', e); B[kind](null); } }
  function apply(kind, data) { const had = custom[kind] && custom[kind].base; if (data) custom[kind] = data; else delete custom[kind]; if (had || (data && data.base)) rebuild(kind); forget(kind); rename(); }
  for (const k of Object.keys(custom)) if (custom[k] && custom[k].base) { rebuild(k); forget(k); }
  rename();
  // saving in the studio changes the bosses in every open game window at once
  if (typeof BroadcastChannel !== 'undefined' && !/[?&]studio=/.test(location.search)) { const ch = new BroadcastChannel('lotf-boss-art'); ch.onmessage = e => { const m = e.data; if (m && typeof m.kind === 'string') apply(m.kind, m.data); }; }

  // ---------- for the studio ----------
  const baseSprite = kind => (kind === 'demon' ? HUNGER_SPRITE : BOSS_SPRITES[kind]);
  function picture(kind, region, pose, phase, f) { const f0 = BOSS_F, m = G._bxArt; BOSS_F = f; G._bxArt = null; try { return bossPose(kind, region, pose, phase); } finally { BOSS_F = f0; G._bxArt = m; } }
  function list() { return DUNGEONS.map((d, i) => (i === 19 ? { i, kind: 'demon', region: 7, name: nameAt(19), born: born[19], where: 'The Abyss', forms: 3 } : { i, kind: d.boss, region: d.region, name: nameAt(i), born: born[i], where: d.name, forms: 2 })).map(b => Object.assign(b, { animated: animated(b.kind), base: window.BOSS_REBUILD && window.BOSS_REBUILD[b.kind] ? baseSprite(b.kind) : null })); }
  return { custom, apply, picture, list, find, eyes: drawBossEyes };
})();

// ---------- studio.html loads the game quietly for its art; ?bosstest=N drops you straight into a boss room ----------
{
  const q = location.search ? new URLSearchParams(location.search) : { has: () => false }, quiet = q.has('studio'), test = q.has('bosstest') ? clamp(parseInt(q.get('bosstest'), 10) || 0, 0, 19) : -1;
  if (quiet || test >= 0) { store.setItem = () => { }; store.removeItem = () => { }; store.raw.set = () => { }; store.raw.del = () => { }; } // practice never touches real saves
  if (quiet) Audio2.unlock = Audio2.play = Audio2.fx = Audio2.fileIn = () => { }; // the studio only wants the art: no music or sounds
  if (test >= 0) {
    window.addEventListener('load', () => {
      const s = newSave(0); s.name = 'Tester'; s.look = Object.assign({}, DEFAULT_LOOK); s.cls = 'wayfarer'; applyClass(s); s.skills = ['ember_bolt', 'swift']; autoEquip(s); s.created = true; s.creationDone = {}; G.save = s; ensureGear(s);
      startPlaying(test === 19 ? 'd19h' : 'd' + test + 'b', test === 19 ? 'top' : 'start');
      document.title = 'Test fight: ' + BossStudio.list()[test].name;
    });
    if (q.get('safe') === '1') Player.prototype.hurt = function () { };
    if (q.get('form') === '2') { const o = Boss.prototype.update; let done = false; Boss.prototype.update = function () { if (!done && this === G.boss && this.phase === 1 && this.st !== 'intro' && this.kind !== 'demon' && !this.dead) { done = true; this.hp = Math.min(this.hp, Math.ceil(this.maxHp * ((this.bx && this.bx.phaseAt) || 0.5)) - 1); if (this.bx) bxPhase(this); else this.onHit(0); } return o.apply(this, arguments); }; }
  }
}
