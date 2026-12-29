// ===== Boss art overhaul, part 2 of 2 (2026-12-29): every boss in the studio style, shown 3x =====
// Bosses 1 to 6 and the Hunger Below are your studio sprites and stay exactly as they are. Bosses 7 to 19 had been drawn at 1x in a
// flat style; they now use, in the same hand as the studio sprites:
//   - the redraws you kept in the sprite checklist (js/redrawn/redraw_bosses_r6-r10.js), wherever that design still fits the
//     boss's fight. Those were drawn for the boss types the dungeons used then (golem, spider, crow, scarecrow, regent, stag), so
//     each one is handed to the boss that now lives in that dungeon, and the boss's poses are matched to the redraw's;
//   - four new drawings (js/boss_overhaul_art.js) where no redraw fits: Rotgullet, the Glacier Colossus, the Furnace Knell and
//     the Veiled Cantor.
// Three of the kept redraws (the Widow, the Matriarch, the Carrion) stand about 140 px tall, but those bosses fight low or fly small, so
// they are drawn again at their size in js/boss_overhaul_art.js, keeping each design's face and colours.
// Only the pictures change. Every hit box, pose, attack and timing is the boss's own. Art painted in the Boss Studio still wins.
'use strict';
{
  // Mawmother: back to the studio toad (round six had redrawn her too)
  if (window.STUDIO_TOAD_ART) { const studio = window.STUDIO_TOAD_ART, rest = BOSS_ART2.toad; BOSS_ART2.toad = a => (a.region === 0 ? studio(a) : rest(a)); }

  // which kept redraw each boss wears: [old boss type, the region it was drawn for]
  const SRC = { kiln: ['golem', 1], widow: ['spider', 1], matriarch: ['spider', 3], bride: ['crow', 2], carrion: ['crow', 3],
    harvest: ['scarecrow', 2], knight: ['regent', 2], king: ['regent', 3], fallen: ['stag', 4] };
  const NEW = window.BOSS_OVERHAUL_ART || {};
  // the redraws know poses 0 idle, 1 move, 2 wind-up, 3 strike, 4 special, 5 second special. Each boss's own poses map onto those.
  const POSE = {
    bride: { 4: 1 },                                   // 4 is her walk once she is grounded
    king: { 0: 0, 1: 1, 2: 4, 3: 4, 4: 1, 5: 2, 6: 3 }, // 0-3 on the throne (idle, idle, point, command), 4 march, 5 raise, 6 cleave
    fallen: { 2: 3, 3: 4, 4: 3, 5: 5 },               // 2 swing, 3 cast, 4 dash, 5 guard
  };
  const flipV = g => { const o = new PG(g.w, g.h); for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const c = g.get(x, y); if (c) o.set(x, g.h - 1 - y, c); } return o; };
  function picture(kind, a) {
    if (NEW[kind]) return NEW[kind](a);
    const [old, reg] = SRC[kind], b = Object.assign({}, a, { region: reg });
    if (kind === 'widow') { // 4-7 are the same four poses hanging from the ceiling; 3 is on her back
      const ceiling = a.pose >= 4, p = ceiling ? a.pose - 4 : a.pose, onBack = p === 3; b.pose = onBack ? 0 : p;
      const g = BOSS_ART2[old](b); return ceiling !== onBack ? flipV(g) : g; }
    const m = POSE[kind]; if (m && m[a.pose] !== undefined) b.pose = m[a.pose];
    return BOSS_ART2[old](b);
  }
  const OWN = new Set([...Object.keys(SRC), ...Object.keys(NEW)]);
  const prev = bossPose;
  bossPose = function (kind, region, pose, phase = 1) {
    if (!OWN.has(kind)) return prev.apply(this, arguments);
    const f = BOSS_F & 3, key = 'v8' + kind + ':' + pose + ':' + phase + ':' + f; let c = bossArtCache.get(key);
    if (!c) {
      const g = picture(kind, { pal: REGIONS[region], region, rng: new RNG(kind.length * 13 + pose * 5 + phase * 29 + region), E: () => {}, pose, phase, P2: phase > 1, f });
      BA3.finish(g); g.outline(OUTLINE); c = { c: g.toCanvas(), eyes: [], w: g.w, h: g.h }; c.flash = whiteFlash(c.c);
      if (bossArtCache.size > 420) { let n = 0; for (const k of [...bossArtCache.keys()]) { if (k.startsWith('v8') || k.startsWith('v3')) bossArtCache.delete(k); if (++n > 140) break; } }
      bossArtCache.set(key, c);
    }
    return G._bxArt ? G._bxArt(c) : c;
  };
  // The Widow's art is centred on her body while she hangs on her thread. On the ceiling her feet go up against the stone, and on
  // her back she lies on the floor, so those two are anchored instead of centred.
  { const o = Boss.prototype.artPos; Boss.prototype.artPos = function (cx, cy, art) { const r = o.apply(this, arguments);
    if (this.kind === 'widow') { if (this.pose >= 4) r.y = Math.round(this.y - cy) - 4; else if (this.pose === 3) r.y = Math.round(this.y + this.h - art.h - cy) + 2; }
    return r; }; }
  // draw the next frames a little ahead, so a new pose never stalls a frame (the studio bosses do the same)
  { const od = Boss.prototype.draw; Boss.prototype.draw = function (ctx, cx, cy) { const r = od.apply(this, arguments);
    if (OWN.has(this.kind) && (this._warm8 || 0) < 28) { const w = this._warm8 = (this._warm8 || 0) + 1, f0 = BOSS_F; BOSS_F = w % 4; bossPose(this.kind, this.region, Math.floor(w / 4), this.phase); BOSS_F = f0; }
    return r; }; }
  bossArtCache.clear();
}
