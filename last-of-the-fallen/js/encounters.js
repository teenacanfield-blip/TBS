// ===== Encounters: every dungeon floor and wilds area gets its own surprise =====
'use strict';
const EV_KINDS = ['spirit', 'thief', 'altar', 'well', 'remains', 'cache', 'gilded']; // the ghost race, the moth lantern and the Deep Peddler's mystery armor were taken out
const EV_NAMES = { spirit: 'Riddling Spirit', thief: 'Glimmer Thief', altar: 'Altar of Dread', well: 'Wishing Well', remains: 'Fallen Lamplighter', racer: 'Restless Runner', cache: 'Buried Cache', gilded: 'Gilded Foe', peddler: 'Deep Peddler', moths: 'Moth Lantern' };
const RIDDLES = [
  ['The more of me you take, the more you leave behind.', 'Footsteps', 'Breath', 'Glimmer'],
  ['I have no voice, yet I answer when you call into the dark.', 'An echo', 'A ghost', 'A bell'],
  ['I grow shorter the longer I live, and I die by the light I give.', 'A candle', 'A shadow', 'A moth'],
  ['I follow you in the light and leave you in the dark.', 'Your shadow', 'Your familiar', 'Your past'],
  ['I have teeth, yet I never eat. Turn me and the door gives way.', 'A key', 'A saw', 'A thorn'],
  ['I fill a whole room, yet I take up no space at all.', 'Light', 'Water', 'Silence'],
  ['I run but never walk. I have a bed but never sleep.', 'A river', 'A ghost', 'A mine cart'],
  ['Who makes me does not need me. Who buys me does not use me. Who uses me never knows.', 'A coffin', 'A lantern', 'A grave-bell'],
  ['I am always coming, but I never arrive.', 'Tomorrow', 'The dark', 'Dawn'],
  ['Feed me and I live. Give me water and I die.', 'Fire', 'A familiar', 'Moss'],
  ['I have one eye, yet I cannot see.', 'A needle', 'A cyclops skull', 'A lantern'],
  ['I can be cracked, made, told and played.', 'A joke', 'A puzzle', 'An egg']
];
const FALLEN_NAMES = ['Edda', 'Corwin', 'Ysolde', 'Brannoc', 'Wren', 'Tamsin', 'Alder', 'Merrit', 'Saoirse', 'Hollis', 'Ivo', 'Petra'];
const FALLEN_LAST = ['My lantern is nearly out. If you find this, keep yours lit.', 'Something follows me. It walks when I walk.', 'Tell Teodor I went further than any of them.', 'The walls hum at night. I stopped sleeping.', 'I hid my good armour beneath me. Take it. I will not need it.', 'Do not trust the quiet rooms.'];

// ---------- which room gets which encounter ----------
let EV_PLAN = null;
function evPlan() {
  if (EV_PLAN) return EV_PLAN; EV_PLAN = {}; const rng = new RNG(4242); let bag = [], last = null;
  const next = () => { if (!bag.length) bag = rng.shuffle ? rng.shuffle(EV_KINDS.slice()) : EV_KINDS.slice().sort(() => rng.next() - 0.5); let k = bag.shift(); if (k === last && bag.length) { bag.push(k); k = bag.shift(); } last = k; return k; };
  DUNGEONS.forEach((D, d) => { EV_PLAN['w' + d] = [next()]; for (let f = 0; f < D.floors; f++) EV_PLAN['d' + d + 'f' + f] = [next(), next()]; });
  return EV_PLAN;
}
function groundSpots(room, strict = true) {
  const S = strict ? 1 : 0, B = strict ? 4 : 2, M = strict ? 7 : 4;
  const at = (tx, ty) => tileAt2(room, tx, ty), out = [];
  const busy = room.ents.filter(e => e.type !== 'structure' && e.type !== 'mood' && e.type !== 'stalactite' && e.type !== 'darkzone').map(e => [Math.floor(e.x / TS), Math.floor(e.y / TS)]);
  const marks = Object.values(room.markers).map(m => [Math.floor(m.x / TS), Math.floor(m.y / TS)]);
  for (let tx = 8; tx < room.w - 8; tx++) for (let ty = 3; ty < room.h - 1; ty++) {
    let ok = true;
    for (let k = -S; k <= S && ok; k++) { if (at(tx + k, ty) !== T_SOLID) ok = false; for (let up = 1; up <= 3 && ok; up++) if (at(tx + k, ty - up) !== T_AIR) ok = false; }
    if (!ok) continue;
    if (busy.some(([x, y]) => Math.abs(x - tx) < B && Math.abs(y - (ty - 1)) < B)) continue;
    if (marks.some(([x, y]) => Math.abs(x - tx) < M && Math.abs(y - (ty - 1)) < 5)) continue;
    out.push([tx, ty - 1]);
  }
  return out;
}
function addEncounters(room) {
  if (room._ev) return; room._ev = true;
  const plan = evPlan()[room.id]; if (!plan) return;
  let spots = groundSpots(room); if (spots.length < 3) spots = spots.concat(groundSpots(room, false)); if (!spots.length) return;
  const rng = new RNG(hashStr(room.id + ':ev')), wide = room.w >= 150, used = [];
  plan.slice(0, wide ? 2 : 1).forEach((kind, n) => {
    const lo = wide ? (n === 0 ? 0.15 : 0.55) : 0.25, hi = wide ? (n === 0 ? 0.45 : 0.9) : 0.8;
    let pool = spots.filter(([tx]) => tx > room.w * lo && tx < room.w * hi && !used.some(u => Math.abs(u - tx) < 20)); if (!pool.length) pool = spots.filter(([tx]) => !used.some(u => Math.abs(u - tx) < 12)); if (!pool.length) return;
    const [tx, ty] = pool[rng.int(0, pool.length - 1)]; used.push(tx);
    const spec = { type: 'encounter', kind, id: 'ev' + n, tx, ty, x: tx * TS, y: ty * TS, seed: rng.int(0, 99999) };
    if (kind === 'racer') { const far = spots.filter(([x]) => Math.abs(x - tx) > 28 && Math.abs(x - tx) < 70); if (!far.length) spec.kind = 'cache'; else { const g = far[rng.int(0, far.length - 1)]; spec.gx = g[0] * TS; spec.gy = g[1] * TS; } }
    room.ents.push(spec);
  });
}
{ const gr = getRoom; getRoom = function (id) { const r = gr.apply(this, arguments); if (r && (r.kind === 'dungeon' || r.kind === 'wilds')) addEncounters(r); return r; }; }

// ---------- shared helpers ----------
const evI = () => (G.room && G.room.dIndex) || 0;
const localPs = () => G.players.filter(p => !p.remote && !p.lobbyPeer);
const actorC = () => ((UI.actor && !UI.actor.remote && UI.actor.char) || G.save);
function spendGl(n) { const c = actorC(); if ((c.glimmer || 0) < n) return false; c.glimmer -= n; return true; }
function evGear(stars, x, y, minR = 0) { const i = evI(), c = actorC(); ensureGear(c); const g = makeGear(pickBase(c, i), Math.max(minR, rollRarity(stars, i)), i); Drops.spawn(g, x, y, null); return g; }
function evGlimmer(v, x, y) { const n = Math.min(12, Math.max(3, Math.ceil(v / 6))); for (let k = 0; k < n; k++) G.pickups.push(new Pickup('glimmer', x, y, Math.ceil(v / n))); }
function evXp(n) { for (const p of localPs()) p.gainXp(n); FX.text(localPs()[0].cx, localPs()[0].y - 14, '+' + n + ' xp', '#c8b0ff'); }
function healParty() { for (const p of localPs()) { p.hp = p.maxHp(); FX.burst(p.cx, p.cy, '#8affb0', 14, { up: true }); } }
G.blessT = 0;
{ const dm = Player.prototype.damage; Player.prototype.damage = function () { const d = dm.apply(this, arguments); return G.blessT > 0 ? Math.round(d * 1.25) : d; }; }
{ const gu = gameUpdate; gameUpdate = function () { const r = gu.apply(this, arguments); if (G.blessT > 0 && --G.blessT === 0) UI.toast('The well\'s blessing fades.'); return r; }; }

class Thief { // a little imp with a stolen sack; it runs and hops away from you
  constructor(x, y, owner) { Object.assign(this, { x, y, w: 12, h: 14, vx: 0, vy: 0, hp: 3, t: 0, ground: false, flash: 0, owner, hittable: true, type: 'thief', face: 1 }); }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
}

// ---------- the encounter entity ----------
ENT.encounter = class extends Ent {
  init() {
    this.done = this.flag(); this.i = evI(); this.rng = new RNG(this.seed); this.state = 'idle'; this.fade = 0;
    const K = this.kind; this.interactable = !this.done && ['spirit', 'well', 'altar', 'remains', 'racer', 'peddler', 'moths'].includes(K);
    this.prompt = { spirit: 'Listen', well: 'Make a wish', altar: 'Examine', remains: 'Search', racer: 'Talk', peddler: 'Talk', moths: 'Open' }[K] || 'Look';
    if (K === 'peddler') { this.interactable = true; this.look = { pack: this.rng.pick(['ranger', 'pilgrim', 'wanderer']), cloak: this.rng.int(0, 11), trim: this.rng.int(0, 7), eye: this.rng.int(0, 5), lantern: this.rng.int(0, 3), light: this.rng.int(0, 4) }; this.w = 12; this.h = 18; this.y -= 2; }
    if (K === 'cache' && !this.done) { this.hittable = true; this.digs = 0; }
    this.riddle = RIDDLES[this.seed % RIDDLES.length];
  }
  finish() { this.done = true; this.interactable = this.kind === 'peddler'; this.hittable = false; this.setFlag(); }
  interact() {
    if (this.done && this.kind !== 'peddler') return;
    const me = this, K = this.kind, name = EV_NAMES[K];
    if (K === 'spirit') {
      const [q, a, w1, w2] = this.riddle, opts = [a, w1, w2].sort(() => this.rng.next() - 0.5);
      UI.converse(name, { say: ['A pale figure turns. Its lantern has no flame, only a cold blue glow.', '"Answer me, little light, and I will give you what I carried."', '"' + q + '"'], opts: opts.map(o => ({ t: o + '.', go: () => {
        if (o === a) { me.finish(); me.fade = 1; evGlimmer(20 + me.i * 8, me.cx, me.y); evXp(10 + me.i * 6); Audio2.fx('solve'); return { say: ['"Yes... yes. That was it."', 'The spirit smiles, and is gone. Something glitters where it stood.'] }; }
        me.finish(); me.fade = 1; Audio2.fx('roar', 0.3); return { say: ['"No."', 'The spirit sighs and sinks into the floor. Its gift goes with it.'] };
      } })).concat([{ t: 'Say nothing.', go: { say: '"Then come back when your tongue is braver."' } }]) });
    } else if (K === 'well') {
      const s = 5 + this.i * 2, b = 25 + this.i * 10, c = actorC();
      UI.converse(name, { say: ['An old well. Coins glimmer far below, under black water.', 'You have ' + (c.glimmer || 0) + ' glimmer.'], opts: [
        { t: 'Toss in ' + s + ' glimmer.', go: () => { if (!spendGl(s)) return { say: 'You do not have enough.' }; Audio2.fx('menu'); if (this.rng.chance(0.65)) { me.finish(); healParty(); G.save.healsUsed = Math.max(0, (G.save.healsUsed || 0) - 1); return { say: ['The water glows green. Warmth fills you.', 'Wounds closed. One healing charge restored.'] }; } return { say: 'Plop. Nothing happens. The well keeps it.', opts: [{ t: 'Try again.', go: () => (me.interact(), null) }, BYE] }; } },
        { t: 'Toss in ' + b + ' glimmer.', go: () => { if (!spendGl(b)) return { say: 'You do not have enough.' }; me.finish(); if (this.rng.chance(0.6)) { const g = evGear(2, me.cx, me.y - 10, 1); return { say: ['The water boils gold. Something rises out of it...', gearName(g) + '!'] }; } G.blessT = 60 * 120; Audio2.fx('levelup', 0.7); return { say: ['The water flares bright. Your staff hums.', 'Blessed: 25% more damage for two minutes.'] }; } },
        { t: 'Walk away.' }] });
    } else if (K === 'altar') {
      UI.converse(name, { say: ['A slab of black stone, warm to the touch. Red candles burn without melting.', 'Carved words: KNEEL, AND THE DARK WILL TEST YOU.'], opts: [
        { t: 'Kneel and accept the test.', act: () => me.startTrial() },
        { t: 'Leave it be.', go: { say: 'The candles gutter, disappointed.' } }] });
    } else if (K === 'remains') {
      const nm = FALLEN_NAMES[this.seed % FALLEN_NAMES.length], last = FALLEN_LAST[(this.seed >> 3) % FALLEN_LAST.length];
      UI.converse(name, { say: ['Old bones in a lamplighter\'s coat. A journal is tucked under one arm.', '"Day ' + (12 + this.seed % 80) + '. ' + last + '" - ' + nm], opts: [
        { t: 'Take their armour.', go: () => { me.finish(); const g = evGear(1, me.cx, me.y - 8); return { say: ['You lift the armour gently. Sorry, ' + nm + '.', gearName(g) + ' falls to the ground.'] }; } },
        { t: 'Lay them to rest.', go: () => { me.finish(); healParty(); G.save.healsUsed = Math.max(0, (G.save.healsUsed || 0) - 1); evXp(6 + me.i * 4); return { say: ['You fold their hands and close the journal.', 'A warmth settles on you. Wounds closed, one healing charge restored.'] }; } },
        { t: 'Leave them.' }] });
    } else if (K === 'racer') {
      const secs = Math.max(6, Math.round(Math.abs(this.gx - this.x) / 2.1 / 60 * 1.3));
      UI.converse(name, { say: ['A ghost in running boots bounces on its toes.', '"Race me! To the lantern over there. ' + secs + ' seconds. Beat me and I will pay."'], opts: [
        { t: 'You are on!', act: () => { me.state = 'race'; me.raceT = secs * 60; me.raceMax = me.raceT; me.gx0 = me.x; UI.pop('GO!'); Audio2.fx('solve', 0.6); } },
        { t: 'Who are you?', go: { say: '"Fastest lamplighter there ever was. Until I tripped. Down a very long hole."', opts: [{ t: 'Race me, then.', act: () => { me.state = 'race'; me.raceT = secs * 60; me.raceMax = me.raceT; UI.pop('GO!'); } }, { t: 'Not now.' }] } },
        { t: 'Not now.', go: { say: '"Chicken."' } }] });
    } else if (K === 'peddler') {
      const bundle = 30 + this.i * 14, draught = 15 + this.i * 4, c = actorC(), sold = this.flag();
      UI.converse(name, { say: [this.done ? '"Back again? I have little left, friend."' : '"Psst. Down here, wanderer. Best prices in the deep. Only prices in the deep."', 'You have ' + (c.glimmer || 0) + ' glimmer.'], opts: [
        ...(sold ? [] : [{ t: 'Mystery bundle (' + bundle + ' glimmer).', go: () => { if (!spendGl(bundle)) return { say: '"Come back with more coin."' }; me.finish(); const g = evGear(2, me.cx + 14, me.y - 8, 1); return { say: '"Pleasure doing business." He drops ' + gearName(g) + ' at your feet.' }; } }]),
        { t: 'Healing draught (' + draught + ' glimmer).', hide: () => !(G.save.healsUsed > 0), go: () => { if (!spendGl(draught)) return { say: '"No coin, no draught."' }; G.save.healsUsed = Math.max(0, G.save.healsUsed - 1); Audio2.fx('solve', 0.5); return { say: '"Drink it before you need it." One healing charge restored.' }; } },
        { t: 'Any tips?', go: () => ({ say: '"' + R.pick(RUMOURS) + '"' }) },
        { t: 'Goodbye.' }] });
    } else if (K === 'moths') {
      UI.converse(name, { say: ['A rusted cage-lantern. Golden moths beat against the glass.', 'They look like they want out.'], opts: [{ t: 'Open it and catch them.', act: () => me.releaseMoths() }, { t: 'Leave it shut.' }] });
    }
  }
  // ---- altar: a wave of hardened foes; beat them all for a strong reward ----
  startTrial() {
    const roster = [...new Set(G.room.ents.filter(e => e.type === 'enemy').map(e => e.kind))]; if (!roster.length) roster.push('mossling');
    const n = 3 + Math.floor(this.i / 5); this.wave = [];
    for (let k = 0; k < n; k++) {
      const kind = roster[k % roster.length], fly = FLYERS.includes(kind), x = this.x + (k % 2 ? 1 : -1) * (40 + 22 * Math.floor(k / 2)), y = fly ? this.y - 48 : this.y;
      const e = spawnEnemy(kind, x, y, this.i + 0.5); e.maxHp = e.hp = Math.round(e.maxHp * 1.4); e.dread = true; e.spawnFx = 30; e.aggro = 600; if (typeof unstick === 'function') unstick(e, 64);
      if (k === 0 && this.i >= 4 && typeof makeElite === 'function') makeElite(e);
      FX.burst(e.cx, e.cy, '#ff4040', 16); this.wave.push(e);
    }
    this.state = 'trial'; Audio2.fx('roar', 0.6); shake(5); UI.pop('SURVIVE THE DREAD');
  }
  // ---- moth lantern: catch six moths before they fly off ----
  releaseMoths() {
    this.moths = []; let tries = 0;
    while (this.moths.length < 6 && tries++ < 300) {
      const mx = this.cx + this.rng.range(-150, 150), my = this.y - this.rng.range(4, 44);
      if (rectSolid(mx - 4, my - 4, 8, 8)) continue;
      let gy = -1; for (let d = 0; d < 80; d += 4) if (solidAtPx(mx, my + d)) { gy = d; break; } if (gy < 0) continue;
      if (this.moths.some(m => Math.abs(m.x - mx) < 18 && Math.abs(m.y - my) < 14)) continue;
      this.moths.push({ x: mx, y: my, ph: this.rng.range(0, 6), got: false });
    }
    this.state = 'moths'; this.mothT = 60 * 15; this.caught = 0; Audio2.fx('solve', 0.4); UI.pop('CATCH THE MOTHS!');
  }
  update() {
    super.update(); if (this.fade > 0 && this.fade < 40) this.fade++;
    const K = this.kind, ps = localPs();
    if (K === 'gilded' && !this.done && !this.gilt && this.t > 2) {
      let best = null, bd = 1e9; for (const e of G.enemies) if (!e.dead && !e.isBoss && !e.elite) { const d = Math.abs(e.cx - this.cx) + Math.abs(e.cy - this.cy); if (d < bd) { bd = d; best = e; } }
      if (best) { best.gilded = this; best.maxHp = best.hp = Math.round(best.maxHp * 2.5); this.gilt = best; UI.toast('A gilded foe prowls here. Golden things drop gold.'); } else if (this.t > 30) { this.kind = 'cache'; this.hittable = true; this.digs = 0; }
    }
    if (K === 'thief' && !this.done) this.updateThief(ps);
    if (this.state === 'trial') {
      if (this.wave.every(e => e.dead)) { this.state = 'idle'; this.finish(); Audio2.fx('levelup'); UI.banner('The dread is broken', 'The altar pays its debt.'); evGlimmer(30 + this.i * 12, this.cx, this.y - 6); evGear(3, this.cx, this.y - 16); evXp(15 + this.i * 8); }
    }
    if (this.state === 'race') {
      this.raceT--; const goal = { x: this.gx - 4, y: this.gy - 24, w: 24, h: 40 };
      if (ps.some(p => overlap(p, goal))) { this.state = 'idle'; this.finish(); Audio2.fx('solve'); UI.pop('YOU WIN!'); evGlimmer(18 + this.i * 7, this.gx + 8, this.gy); evXp(8 + this.i * 5); }
      else if (this.raceT <= 0) { this.state = 'idle'; UI.pop('TOO SLOW!'); UI.toast('The Restless Runner laughs. Talk to it to race again.'); }
    }
    if (this.state === 'moths') {
      this.mothT--;
      for (const m of this.moths) if (!m.got) { m.ph += 0.05; const mx = m.x + Math.sin(m.ph) * 6, my = m.y + Math.cos(m.ph * 1.3) * 4; if (ps.some(p => p.x < mx + 5 && p.x + p.w > mx - 5 && p.y < my + 5 && p.y + p.h > my - 5)) { m.got = true; this.caught++; FX.burst(mx, my, '#ffe080', 10); Audio2.fx('menu'); evGlimmer(3 + this.i, mx, my); } }
      if (this.caught === this.moths.length) { this.state = 'idle'; this.finish(); UI.pop('ALL CAUGHT!'); Audio2.fx('solve'); evXp(8 + this.i * 5); evGlimmer(10 + this.i * 4, this.cx, this.y); }
      else if (this.mothT <= 0) { this.state = 'idle'; UI.toast('The last moths flutter away. Open the lantern to try again.'); }
    }
  }
  updateThief(ps) {
    if (!this.th) { if (this.escaped && this.t < this.escaped) return; this.th = new Thief(this.x, this.y + 2, this); }
    const th = this.th; th.t++; if (th.flash > 0) th.flash--;
    let near = null, nd = 1e9; for (const p of ps) { const d = Math.abs(p.cx - th.cx) + Math.abs(p.cy - th.cy) * 0.5; if (d < nd) { nd = d; near = p; } }
    if (!this.chase && near && nd < 110) { this.chase = true; this.chaseT = 60 * 14; UI.pop('A THIEF!'); Audio2.fx('swing', 1.4); }
    if (!this.chase) { th.vy = Math.min(8, th.vy + 0.35); this.moveThief(th); return; }
    if (--this.chaseT <= 0) { FX.burst(th.cx, th.cy, '#a090c0', 20); UI.toast('The Glimmer Thief got away! It will be back.'); this.th = null; this.chase = false; this.escaped = this.t + 60 * 20; return; }
    const W = G.room.w * TS; let dir = near ? (th.cx < near.cx ? -1 : 1) : th.face; if (th.x < 24 && dir < 0 || th.x > W - 40 && dir > 0) dir = -dir;
    th.face = dir; th.vx = dir * 2.25; th.vy = Math.min(8, th.vy + 0.35);
    const ahead = th.x + (dir > 0 ? th.w + 4 : -4); if (th.ground && (rectSolid(th.x + dir * 3, th.y, th.w, th.h - 2) || !solidAtPx(ahead, th.y + th.h + 6) && !solidAtPx(ahead, th.y + th.h + 22))) th.vy = -6.4;
    this.moveThief(th);
  }
  moveThief(th) {
    const nx = th.x + th.vx; if (!rectSolid(nx, th.y, th.w, th.h)) th.x = nx; else th.vx = 0;
    const ny = th.y + th.vy;
    if (!rectSolid(th.x, ny, th.w, th.h)) { th.y = ny; th.ground = false; }
    else { if (th.vy > 0) { while (!rectSolid(th.x, th.y + 1, th.w, th.h) && th.vy-- > 0) th.y++; th.ground = true; } th.vy = 0; }
    if (th.y > G.room.h * TS) { th.x = this.x; th.y = this.y; th.vy = 0; } // never lost down a pit
  }
  thiefHit() {
    const th = this.th; if (!th || th.flash > 0) return; th.hp--; th.flash = 14; th.vy = -4; FX.burst(th.cx, th.cy, '#ffd060', 10); Audio2.fx('clank', 0.8);
    if (!this.chase) { this.chase = true; this.chaseT = 60 * 14; }
    if (th.hp <= 0) { this.finish(); this.th = null; this.chase = false; UI.pop('CAUGHT IT!'); Audio2.fx('solve'); evGlimmer(25 + this.i * 10, th.cx, th.cy); if (R.chance(0.3)) evGear(2, th.cx, th.cy - 8); evXp(6 + this.i * 4); }
  }
  hit(src) {
    if (this.kind === 'cache' && !this.done) { this.digs++; FX.burst(this.cx, this.y + 14, '#8a7050', 12, { up: true }); Audio2.fx('break', 0.6); if (this.digs >= 3) { this.finish(); UI.pop('BURIED TREASURE!'); evGlimmer(20 + this.i * 8, this.cx, this.y); if (R.chance(0.35)) evGear(1, this.cx, this.y - 8); } }
  }
  light() {
    const K = this.kind; if (this.done && K !== 'peddler' && K !== 'well') return null;
    return { spirit: { r: 40, color: '#8ac8ff', a: 0.7 }, altar: { r: 46, color: '#ff4040', a: 0.75 }, well: { r: 30, color: '#60d0a0', a: 0.5 }, remains: { r: 22, color: '#ffc070', a: 0.4 }, racer: { r: 34, color: '#b0e0ff', a: 0.6 }, cache: { r: 18, color: '#ffe080', a: 0.5 }, peddler: { r: 36, color: '#ffc080', a: 0.7 }, moths: { r: 40, color: '#ffe080', a: 0.8 }, thief: { r: 26, color: '#ffd060', a: 0.5 } }[K] || null;
  }
  draw(ctx, cx, cy) {
    const K = this.kind, x = Math.round(this.x - cx), y = Math.round(this.y - cy), t = this.t, px = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
    if (K === 'spirit') {
      if (this.done && this.fade >= 40) return; const a = this.done ? 1 - this.fade / 40 : 0.75, bob = Math.round(Math.sin(t / 25) * 2);
      ctx.globalAlpha = a; px('#c8e4ff', 4, -14 + bob, 8, 8); px('#a8c8f0', 3, -6 + bob, 10, 14); px('#e8f4ff', 5, -11 + bob, 2, 2); px('#e8f4ff', 9, -11 + bob, 2, 2); px('#204060', 6, -11 + bob, 1, 1); px('#204060', 10, -11 + bob, 1, 1);
      for (let k = 0; k < 3; k++) px('#a8c8f0', 3 + k * 4, 8 + bob + ((t / 6 + k) % 3), 2, 2); px('#6ab0ff', 13, -2 + bob, 3, 5); ctx.globalAlpha = 1;
    } else if (K === 'well') {
      px(OUTLINE, -3, 2, 22, 14); px('#6a6a78', -2, 3, 20, 12); px('#4a4a58', -2, 9, 20, 2); px('#0c1a20', 0, 3, 16, 3); if (!this.done || t % 60 < 30) px('#60d0a0', 4 + (t >> 4) % 6, 4, 2, 1);
      px(OUTLINE, -2, -16, 2, 19); px(OUTLINE, 16, -16, 2, 19); px('#5a3a24', -5, -19, 26, 4); px('#7a5030', -4, -18, 24, 2);
    } else if (K === 'altar') {
      px(OUTLINE, -6, 4, 28, 12); px('#2a2030', -5, 5, 26, 11); px('#3a2a40', -5, 5, 26, 2); px('#8a2030', 4, 9, 8, 2); px('#8a2030', 7, 7, 2, 6);
      for (const cxk of [-3, 18]) { px('#e8dcc0', cxk, -2, 3, 6); if (!this.done) { px(t % 20 < 10 ? '#ff6040' : '#ffb040', cxk + 1, -5 - (t % 8 < 4 ? 1 : 0), 1, 3); } }
      if (this.state === 'trial') { ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t / 5); px('#ff2020', -10, -30, 36, 46); ctx.globalAlpha = 1; }
    } else if (K === 'remains') {
      px('#3a3040', -6, 12, 26, 4); px('#d8d0c0', -2, 8, 6, 5); px(OUTLINE, -1, 9, 1, 1); px(OUTLINE, 2, 9, 1, 1); px('#5a4a6a', 4, 10, 12, 5); px('#d8d0c0', 14, 13, 6, 2); px('#d8d0c0', 6, 14, 6, 1);
      px('#8a6a30', 18, 9, 4, 6); if (!this.done) { px('#c09050', 10, 8, 5, 3); if (t % 50 < 6) px('#ffffff', 12, 7, 1, 1); }
    } else if (K === 'racer') {
      const run = this.state === 'race', p = run ? 1 - this.raceT / this.raceMax : 0, rx = run ? Math.round((this.gx - this.x) * Math.min(1, p * 1.15)) : 0, bob = Math.round(Math.abs(Math.sin(t / (run ? 4 : 10))) * -3);
      if (!this.done || run) { ctx.globalAlpha = 0.7; px('#b0e0ff', rx + 4, -8 + bob, 8, 8); px('#90c0e8', rx + 3, 0 + bob, 10, 10); px('#e8f8ff', rx + 9, -6 + bob, 2, 2); px('#90c0e8', rx + 3 + (t % 8 < 4 ? 0 : 6), 10 + bob, 3, 5); ctx.globalAlpha = 1; }
      const gx = Math.round(this.gx - cx), gy = Math.round(this.gy - cy); if (!this.done) { ctx.fillStyle = OUTLINE; ctx.fillRect(gx + 7, gy - 20, 2, 36); ctx.fillStyle = '#ffd060'; ctx.fillRect(gx + 4, gy - 26, 8, 7); ctx.fillStyle = (t % 30 < 15 || run) ? '#fff4c0' : '#ffd060'; ctx.fillRect(gx + 6, gy - 24, 4, 3); }
      if (run) drawText(ctx, (Math.ceil(this.raceT / 6) / 10).toFixed(1) + 's', G.vw / 2, 34, this.raceT < 120 ? '#ff8080' : '#ffe8a0', { align: 'center', outline: OUTLINE, scale: 2 });
    } else if (K === 'cache') {
      if (this.done) { px('#3a2a20', 0, 13, 16, 3); return; }
      px('#5a4030', -2, 11 - Math.min(3, this.digs), 20, 5 + Math.min(3, this.digs)); px('#7a5a40', 1, 10 - Math.min(3, this.digs), 14, 2); if (t % 40 < 8) px('#fff4c0', 6 + (t >> 6) % 5, 8, 2, 2);
    } else if (K === 'peddler') {
      const set = wandererFrames(this.look), fr = set.idle[Math.floor(t / 18) % 4], X = Math.round(this.x + 6 - 18 - cx), Y = Math.round(this.y + 16 - 33 - cy);
      ctx.drawImage(fr.c, X, Y); px('#6a4a2a', 10, -6, 9, 11); px('#8a6a3a', 11, -5, 7, 3); px('#c0a060', 13, -8, 3, 2);
      const p = localPs()[0]; if (p && near(p, this, 40, 30)) drawText(ctx, EV_NAMES.peddler, Math.round(this.cx - cx), y - 26, '#e8dcc0', { align: 'center', outline: OUTLINE });
    } else if (K === 'moths') {
      px(OUTLINE, 3, -4, 10, 20); px('#4a3a30', 4, -3, 8, 18); px('#2a1e18', 5, 0, 6, 12); px('#6a5a48', 6, -7, 4, 3);
      if (!this.done && this.state !== 'moths') for (let k = 0; k < 3; k++) drawTinyMoth(ctx, x + 8 + Math.round(Math.sin(t / 7 + k * 2) * 2), y + 3 + k * 4 + Math.round(Math.cos(t / 5 + k) * 1), (t + k * 3) % 8 < 4, true);
      if (this.state === 'moths') { for (const m of this.moths) if (!m.got) { const mx = Math.round(m.x + Math.sin(m.ph) * 6 - cx), my = Math.round(m.y + Math.cos(m.ph * 1.3) * 4 - cy); drawTinyMoth(ctx, mx, my, (t + Math.round(m.ph * 10)) % 8 < 4); }
        drawText(ctx, this.caught + ' / ' + this.moths.length + '   ' + Math.ceil(this.mothT / 60) + 's', G.vw / 2, 34, '#ffe8a0', { align: 'center', outline: OUTLINE, scale: 2 }); }
    } else if (K === 'thief' && this.th) {
      const th = this.th, X = Math.round(th.x - cx), Y = Math.round(th.y - cy); if (th.flash % 4 >= 2) return;
      const f = th.face < 0, q = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(X + (f ? th.w - a - w : a), Y + b, w, h); }, leg = this.chase && th.t % 8 < 4 ? 1 : 0;
      q(OUTLINE, 1, 1, 10, 11); q('#3a2a4a', 2, 2, 8, 9); q('#2a1e36', 3, 1, 6, 3); q('#ffd060', 7, 4, 1, 1); q('#ffd060', 9, 4, 1, 1); q('#1a1420', 3 + leg, 11, 2, 3); q('#1a1420', 7 - leg, 11, 2, 3);
      q(OUTLINE, -4, 2, 7, 8); q('#c09030', -3, 3, 5, 6); q('#ffe070', -2, 3, 2, 1);
    }
  }
};
// the golden foe: tinted gold, worth a fortune
{ const E = Enemy.prototype, ed = E.draw; E.draw = function (ctx) { if (!this.gilded || this.dead) return ed.apply(this, arguments); ctx.save(); ctx.filter = 'sepia(1) saturate(5) brightness(1.25) hue-rotate(-12deg)'; try { ed.apply(this, arguments); } finally { ctx.restore(); } if (G.frame % 20 === 0) FX.burst(this.cx + R.range(-6, 6), this.cy, '#ffe070', 1); }; }
{ const ke = killEnemy; killEnemy = function (e) { const g = e.gilded; const r = ke.apply(this, arguments); if (g && !g.done) { g.finish(); UI.pop('GILDED FOE SLAIN!'); evGlimmer(30 + g.i * 12, e.cx, e.cy); if (R.chance(0.4)) evGear(2, e.cx, e.cy - 8); } return r; }; }
// thieves are moving targets: let attacks find them
{ const ah = Player.prototype.applyHits; Player.prototype.applyHits = function (hb, dmg, dir, opts) {
  const r = ah.apply(this, arguments);
  for (const e of G.ents) if (e.kind === 'thief' && e.th && overlap(hb, e.th) && !(this.hitSet && this.hitSet.has(e.th))) { this.hitSet && this.hitSet.add(e.th); e.thiefHit(); }
  return r;
}; }

// a little golden moth: furry brown body, feathered antennae, wings that beat open and shut
function drawTinyMoth(ctx, x, y, open, small) {
  const P = (c, dx, dy, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x + dx, y + dy, w, h); };
  if (small) { P('#ffe080', -1, 0, 3, 1); P('#5a3a18', 0, 0, 1, 2); if (open) { P('#ffe080', -2, -1); P('#ffe080', 2, -1); } return; }
  if (open) { P('#fff0a8', -4, -2, 2, 1); P('#fff0a8', 3, -2, 2, 1); P('#ffd860', -3, -1, 3, 1); P('#ffd860', 1, -1, 3, 1); P('#e8b040', -3, 0, 3, 1); P('#e8b040', 1, 0, 3, 1); P('#c08a28', -2, 1, 2, 1); P('#c08a28', 1, 1, 2, 1); P('#7a4a18', -3, 0); P('#7a4a18', 3, 0); }
  else { P('#fff0a8', -1, -3, 1, 2); P('#fff0a8', 1, -3, 1, 2); P('#ffd860', -2, -2, 1, 3); P('#ffd860', 2, -2, 1, 3); }
  P('#f4e4c0', 0, -1); P('#6a4418', 0, 0, 1, 3); P('#3a2410', 0, 1); P('#fff0c0', -1, -3); P('#fff0c0', 1, -3); // a furry head, a banded body and two feathery antennae
}
