// ===== The Contest of Warriors: a guided first trial before Lanternrest. Every gate opens once you have learned its move. =====
'use strict';
const TUT_W = 210, TUT_H = 24, TUT_BASE = 20, TUT_MARSHAL = 'Marshal Thessaly';

// the button for an action, as the player will see it: the controller button when a pad was used last, otherwise the key
function tutBtn(a) {
  if (usingPad()) { if (a === 'up' || a === 'down' || a === 'left' || a === 'right') return a[0].toUpperCase() + a.slice(1); return String(PadMap.label(a)).split(' / ')[0]; }
  const b = Input.binds && Input.binds.k1 && Input.binds.k1[a]; return b && b[0] ? Input.keyName(b[0]) : '?';
}
const tutChip = (a, label) => /^(up|down|left|right)$/.test(a) ? tutBtn(a) + ': ' + label : String(PadMap.label(a)).split(' / ')[0] + '/' + ((Input.binds && Input.binds.k1[a] && Input.keyName(Input.binds.k1[a][0])) || '?') + ': ' + label;

// each lesson: what to do, the button chips shown under it, and when it counts as learned
const TUT_L = [
  { t: 'Walk', say: () => (usingPad() ? 'Push the left stick (or the D-pad) to walk. Click the left stick in and hold it to sprint.' : 'Press ' + tutBtn('left') + ' and ' + tutBtn('right') + ' to walk. Hold ' + tutBtn('sprint') + ' to sprint.') + ' Sprinting uses the green stamina bar. Head right, to the first gate.', chips: [['sprint', 'Sprint']],
    done: C => C.anyP(p => p.cx > 21 * TS) },
  { t: 'Jump', say: () => 'Press ' + tutBtn('jump') + ' to jump. Hold it down to jump higher. Clear both walls.', chips: [['jump', 'Jump']],
    done: C => C.anyP(p => p.cx > 40 * TS && p.onGround) },
  { t: 'Attack', say: () => 'Press ' + tutBtn('attack') + ' to swing your staff. Break all three straw dummies.', chips: [['attack', 'Attack']],
    done: C => C.count('tdummy', e => e.broken) >= 3 },
  { t: 'Strike Up', say: () => 'Hold ' + tutBtn('up') + ' and press ' + tutBtn('attack') + ' to strike above your head. Ring the bell.', chips: [['attack', 'Attack']],
    done: C => C.count('tbell', e => e.on) >= 1 },
  { t: 'Bounce', say: C => C.anyP(p => p.cx > 86 * TS) && !C.ev.pogo ? 'You got across without bouncing! Go back: jump, hold ' + tutBtn('down') + ' and press ' + tutBtn('attack') + ' over a post.'
      : 'In the air, hold ' + tutBtn('down') + ' and press ' + tutBtn('attack') + ' to strike down. Hitting a post or spikes bounces you up. Bounce across.', chips: [['attack', 'Attack']],
    done: C => C.ev.pogo && C.anyP(p => p.cx > 86 * TS && p.onGround && p.y < TUT_BASE * TS) },
  { t: 'Double Jump', say: () => 'Jump, then press ' + tutBtn('jump') + ' again in the air to jump a second time. Climb onto the high ledge.', chips: [['jump', 'Jump']],
    done: C => C.anyP(p => p.onGround && p.y + p.h <= (TUT_BASE - 6) * TS + 1 && p.cx > 95 * TS && p.cx < 105 * TS) },
  { t: 'Wall Jump', say: () => 'Jump into a wall, then press ' + tutBtn('jump') + ' again to kick off it. Climb the chimney to the top of the cliff.', chips: [['jump', 'Jump']],
    done: C => C.anyP(p => p.onGround && p.y + p.h <= 8 * TS + 1 && p.cx > 114 * TS) },
  { t: 'Dash', say: C => C.anyP(p => p.cx > 139 * TS) && !C.ev.dash ? 'You made it, but try it with a dash! Go back and press ' + tutBtn('dash') + ' to dash.'
      : 'Press ' + tutBtn('dash') + ' to dash. The ceiling is low: jump, then dash in the air to cross the spikes.', chips: [['dash', 'Dash']],
    done: C => C.ev.dash && C.anyP(p => p.cx > 139 * TS && p.onGround && p.y < TUT_BASE * TS) },
  { t: 'Focus', say: C => C.healSet ? 'You are hurt! Stand still and hold ' + tutBtn('heal') + ' to Focus. Your glow turns into health.' : 'Walk on to the next lesson.', chips: [['heal', 'Focus (heal)']],
    done: C => C.ev.focus },
  { t: 'Interact', say: () => 'Walk up to the chest and press ' + tutBtn('up') + ' to open it. ' + tutBtn('up') + ' also talks to people, reads signs and opens doors.', chips: [['up', 'Interact']],
    done: C => C.count('chest', e => e.on) >= 1 },
  { t: 'The Contest', say: C => C.foes ? 'The contest has begun! Defeat all three foes. Use everything you have learned.' : 'Step into the arena. Your contest awaits.', chips: [['attack', 'Attack'], ['jump', 'Jump'], ['dash', 'Dash']],
    done: C => !!C.foes && C.foes.every(e => e.dead) },
  { t: 'Last Lessons', say: () => 'Read the board to learn your last buttons, then leave through the arch to reach Lanternrest.', chips: [['skill1', 'Skill'], ['tool', 'Tool'], ['inventory', 'Inventory'], ['map', 'Map'], ['pause', 'Pause']],
    done: () => false }
];

function buildTutorial() {
  const W = TUT_W, H = TUT_H, base = TUT_BASE, b = new Builder(W, H);
  b.fill(1, 2, W - 2, base - 2, T_AIR);
  for (let x = 1; x < W - 1; x++) { const n = nz(x, 1, 77); if (n > 0.62) b.set(x, 2, T_SOLID); }
  let gi = 0;
  const gate = (gx, floor = base) => { // a wall with a gate in it, shut until its lesson is learned
    b.fill(gx, 2, 1, floor - 6, T_SOLID); b.ent('door', gx, floor - 4, { h: 4, cond: { all: ['tg' + gi] }, id: 'tdoor' + gi });
    b.ent('tgate', -1, 0, { id: 'tg' + gi }); gi++;
  };
  const lamp = x => b.ent('structure', x, base - 1, { kind: 'lamppost', behind: true });
  const banner = (x, y, v) => b.ent('tbanner', x, y, { v });
  b.marker('start', 3, base - 1);
  b.ent('npc', 8, base - 1, { role: 'elder', name: TUT_MARSHAL, look: { pack: 'knight', cloak: 3, trim: 2, eye: 0, lantern: 0, light: 0, arm: 'hp3.bp3.lp3.fp3', wpn: 't2b2' },
    lines: ['Welcome, wanderer, to the Contest of Warriors!', 'No one walks the road to Lanternrest until they have passed it.', 'Each gate opens when you learn its lesson. Watch the top of the screen.', 'Fall, and I will haul you back up. Nothing here can end you. Now go!'] });
  b.ent('sign', 14, base - 1, { text: 'THE CONTEST OF WARRIORS. Twelve lessons. One arena. Then the road to Lanternrest.' });
  lamp(5); lamp(18); banner(11, 6, 0); banner(16, 6, 1);
  gate(24);
  // 1 jump: a low wall, then a taller one
  b.fill(30, base - 2, 2, 2, T_SOLID); b.fill(36, base - 3, 2, 3, T_SOLID); lamp(27); banner(33, 7, 1);
  gate(43);
  // 2 attack: three straw dummies
  for (const x of [48, 52, 56]) b.ent('tdummy', x, base - 1, {}); lamp(45); banner(52, 6, 0);
  gate(60);
  // 3 up strike: a bell hung too high for a side swing
  b.ent('tbell', 66, base - 3, {}); lamp(63);
  gate(70);
  // 4 bounce: posts over a spike pit
  for (let x = 74; x <= 85; x++) b.set(x, base, T_SPIKE);
  for (const x of [77, 80, 83]) b.ent('tpost', x, base - 2, {}); banner(80, 6, 1);
  gate(90);
  // 5 double jump: a ledge six tiles high
  b.fill(95, base - 6, 10, 6, T_SOLID); lamp(92); gate(101, base - 6);
  // 6 wall jump: a chimney beside a cliff (the hanging pillar leaves a way in at the bottom)
  b.fill(110, 4, 1, base - 6, T_SOLID); b.fill(108, 2, 5, 2, T_AIR); b.fill(114, 8, 12, base - 8, T_SOLID); lamp(107); gate(120, 8);
  // 7 dash: a spike gap under a low ceiling
  b.fill(130, 2, 11, base - 6, T_SOLID); for (let x = 132; x <= 138; x++) b.set(x, base, T_SPIKE); lamp(127);
  gate(142);
  // 8 focus
  lamp(147); banner(148, 7, 0);
  gate(152);
  // 9 interact: a chest
  b.ent('chest', 157, base - 1, { id: 'tchest', loot: { glimmer: 25 } }); lamp(154);
  gate(161);
  // 10 the arena
  for (const x of [165, 177, 189]) lamp(x); for (const [x, v] of [[170, 0], [176, 1], [182, 0], [188, 1]]) banner(x, 5, v);
  b.fill(171, base - 4, 4, 1, T_ONEWAY); b.fill(181, base - 4, 4, 1, T_ONEWAY);
  gate(192);
  // 11 the last lessons, then the way out
  b.ent('tboard', 196, base - 1, {}); lamp(194); lamp(207);
  b.ent('npc', 200, base - 1, { role: 'elder', name: 'Squire Wren', look: { pack: 'wanderer', cloak: 5, trim: 4, eye: 0, lantern: 0, light: 0, arm: 'bl1.ll1', wpn: 't1b0' },
    lines: ['You passed! The Marshal never says it, but that was well done.', 'Lanternrest is through the arch. Mother Ilsa will be waiting.'] });
  b.ent('tutexit', 204, base - 1, {});
  b.ent('contest', -1, 0, {});
  return finishRoom(b, { id: 'tut', kind: 'tutorial', style: 'rock', region: 0, name: 'The Contest of Warriors', sub: 'prove you are ready', song: 'village', ambient: 0.82 });
}
{ const o = getRoom; getRoom = function (id) { if (id === 'tut') { let r = roomCache.get(id); if (!r) { r = buildTutorial(); roomCache.set(id, r); } return r; } return o.apply(this, arguments); }; }

// ---------- the lesson keeper: watches what you do and opens the gates ----------
ENT.tgate = class extends Ent { init() { this.on = false; } netState() { return this.on ? 1 : 0; } setNetState(v) { this.on = !!v; } };
ENT.contest = class extends Ent {
  init() { this.stage = 0; this.ev = { pogo: false, dash: false, focus: false }; this.healSet = false; this.foes = null; this.okT = 0; G.contest = this; }
  anyP(f) { return G.players.some(p => !p.remote && !p.downed && f(p)); }
  count(type, f) { return G.ents.filter(e => e.type === type && f(e)).length; }
  update() {
    super.update(); G.contest = this; if (this.okT > 0) this.okT--;
    if (Net.isGuest) return;
    if (this.stage === 7) for (const p of G.players) if (!p.remote && p.dashT > 0) this.ev.dash = true;
    if (this.stage === 8 && !this.healSet && this.anyP(p => p.cx > 144 * TS)) {
      this.healSet = true;
      for (const p of G.players) if (!p.remote) { p.hp = Math.max(1, Math.floor(p.maxHp() * 0.4)); p.glow = p.maxGlow(); FX.burst(p.cx, p.cy, '#ff6060', 10); }
      Audio2.fx('wrong', 0.5); shake(3); UI.toast('A thorn trap nicks you! Time to Focus.');
    }
    if (this.stage === 10 && !this.foes && this.anyP(p => p.cx > 165 * TS)) {
      this.foes = [['mossling', 176], ['mossling', 182], ['husk', 187]].map(([k, x]) => { const e = spawnEnemy(k, x * TS, (TUT_BASE - 1) * TS, 0); e.spawnFx = 30; return e; });
      UI.banner('The Contest begins!', 'Defeat every foe in the arena.'); for (const p of G.players) if (!p.remote) p.hp = p.maxHp(); // a fair fight: everyone starts it whole Audio2.fx('boom', 0.5); shake(4);
    }
    const L = TUT_L[this.stage];
    if (L && L.done(this)) {
      const g = G.entById.get('tg' + this.stage); if (g) g.on = true;
      this.stage++; this.okT = 100; Audio2.fx('solve'); FX.ring(G.players[0].cx, G.players[0].cy, '#ffe090', 24);
      if (this.stage === 11) { UI.banner('Contest won!', 'You are ready for the road.'); unlockAch('contest_win'); }
    }
  }
  netState() { return this.stage; } setNetState(v) { this.stage = v; }
};
{ const o = Player.prototype.pogo; Player.prototype.pogo = function () { const r = o.apply(this, arguments); if (G.contest && G.room && G.room.id === 'tut' && G.contest.stage === 4) G.contest.ev.pogo = true; return r; }; }
{ const o = Player.prototype.heal; Player.prototype.heal = function () { const r = o.apply(this, arguments); if (this.healT > 0 && G.contest && G.room && G.room.id === 'tut' && G.contest.stage === 8) G.contest.ev.focus = true; return r; }; }
// nothing in the contest can end you: a fall puts you back on your feet where you last stood safely
{ const o = Player.prototype.die; Player.prototype.die = function () {
  if (G.room && G.room.id === 'tut' && !this.remote) {
    this.hp = Math.max(1, Math.ceil(this.maxHp() * 0.6)); this.inv = 90; this.vx = 0; this.vy = 0;
    if (this.lastSafe) { this.x = this.lastSafe.x; this.y = this.lastSafe.y; }
    UI.toast(TUT_MARSHAL + ' hauls you back to your feet.'); Audio2.fx('focus'); return;
  }
  return o.apply(this, arguments);
}; }

// ---------- training props ----------
ENT.tdummy = class extends Ent {
  init() { this.hittable = true; this.hp = 3; this.broken = false; this.hitT = 0; this.w = 14; this.h = 26; this.y -= 10; this.x += 1; }
  update() { super.update(); if (this.hitT > 0) this.hitT--; }
  hit(src) {
    if (this.broken || this.hitT > 6) return; this.hitT = 14; this.hp--; Audio2.fx('clank', 0.5); FX.burst(this.cx, this.cy, '#d8c078', 6);
    if (this.hp <= 0) { this.broken = true; this.hittable = false; Audio2.fx('kill', 0.6); FX.burst(this.cx, this.cy - 4, '#e8d088', 18, { grav: 0.15 }); }
  }
  netState() { return this.broken ? 0 : this.hp; } setNetState(v) { if (!v) { this.broken = true; this.hittable = false; } else this.hp = v; }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), fl = y + this.h;
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 5, fl - 12, 4, 12); ctx.fillStyle = '#6a4a2e'; ctx.fillRect(x + 6, fl - 12, 2, 12); // post
    if (this.broken) { ctx.fillStyle = '#c8a860'; for (let k = 0; k < 7; k++) ctx.fillRect(x + 1 + k * 2, fl - 2 - (k % 3), 2, 1); ctx.fillStyle = '#a08040'; ctx.fillRect(x + 4, fl - 14, 6, 2); return; }
    const wob = this.hitT > 0 ? Math.round(Math.sin(this.hitT * 0.9) * 2) : 0;
    ctx.save(); ctx.translate(x + 7, fl - 10); ctx.rotate(wob * 0.08); ctx.translate(-x - 7, -(fl - 10));
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 2, y + 9, 18, 4); ctx.fillStyle = '#7a5a36'; ctx.fillRect(x - 1, y + 10, 16, 2); // arms
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 1, y + 7, 12, 13); ctx.fillStyle = '#c8a860'; ctx.fillRect(x + 2, y + 8, 10, 11); // straw body
    ctx.fillStyle = '#e0c478'; ctx.fillRect(x + 3, y + 9, 3, 9); ctx.fillStyle = '#9a7c40'; ctx.fillRect(x + 10, y + 9, 1, 9); for (let k = 0; k < 3; k++) ctx.fillRect(x + 4 + k * 2, y + 19, 1, 2);
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(x + 2, y + 11, 10, 1); ctx.fillRect(x + 2, y + 16, 10, 1); // rope bands
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 3, y - 1, 8, 9); ctx.fillStyle = '#b89a68'; ctx.fillRect(x + 4, y, 6, 7); // sack head
    ctx.fillStyle = '#b03030'; ctx.fillRect(x + 5, y + 2, 4, 3); ctx.fillStyle = '#f0e0c0'; ctx.fillRect(x + 6, y + 3, 2, 1); // painted target
    if (this.hitT > 8) { ctx.globalAlpha = 0.6; ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 1, y - 1, 12, 21); ctx.globalAlpha = 1; }
    ctx.restore();
    for (let k = 0; k < 3; k++) { ctx.fillStyle = k < this.hp ? '#ffd24a' : '#3a3440'; ctx.fillRect(x + 2 + k * 4, y - 5, 3, 2); }
  }
};
ENT.tbell = class extends Ent {
  init() { this.hittable = true; this.on = false; this.ring = 0; this.tipT = 0; }
  update() { super.update(); if (this.ring > 0) this.ring--; if (this.tipT > 0) this.tipT--; }
  hit(src) {
    if (src && src.char && src.atkDir !== 'up') { if (this.tipT === 0) { this.tipT = 80; FX.text(this.cx, this.y - 6, 'Hold Up!', '#ffe090'); Audio2.fx('clank', 0.3); } return; }
    this.ring = 60; if (!this.on) { this.on = true; Audio2.fx('solve'); } Audio2.fx('clank', 0.8); FX.ring(this.cx, this.cy, '#ffe090', 20);
  }
  netState() { return this.on ? 1 : 0; } setNetState(v) { this.on = !!v; }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), fl = Math.round(TUT_BASE * TS - cy);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 21, y - 12, 4, fl - y + 12); ctx.fillRect(x + 2, y - 13, 23, 4); // post and beam
    ctx.fillStyle = '#6a4a2e'; ctx.fillRect(x + 22, y - 11, 2, fl - y + 11); ctx.fillRect(x + 3, y - 12, 21, 2);
    const sw = this.ring > 0 ? Math.sin(this.ring * 0.5) * 3 * (this.ring / 60) : 0;
    ctx.save(); ctx.translate(x + 8, y - 9); ctx.rotate(sw * 0.12); ctx.translate(-x - 8, -(y - 9));
    ctx.fillStyle = '#4a3a2a'; ctx.fillRect(x + 7, y - 9, 2, 5); // rope
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 3, y - 5, 10, 3); ctx.fillRect(x + 1, y - 2, 14, 13);
    ctx.fillStyle = this.on ? '#e8b848' : '#b08838'; ctx.fillRect(x + 4, y - 4, 8, 2); ctx.fillRect(x + 2, y - 2, 12, 11);
    ctx.fillStyle = this.on ? '#fff0a0' : '#d8b060'; ctx.fillRect(x + 4, y - 1, 2, 8); ctx.fillStyle = '#7a5a20'; ctx.fillRect(x + 1, y + 8, 14, 2); ctx.fillRect(x + 11, y, 2, 7);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 7, y + 10, 2, 2); ctx.restore();
  }
  light() { return this.on ? { r: 30, color: '#ffe090', a: 0.6 } : null; }
};
ENT.tpost = class extends Ent {
  init() { this.hittable = true; this.flash = 0; this.x += 2; this.y += 2; this.w = 12; this.h = 12; }
  update() { super.update(); if (this.flash > 0) this.flash--; }
  hit(src) { if (src && src.char && src.atkDir === 'down' && !src.pogoDone) { src.pogo(); this.flash = 12; FX.burst(this.cx, this.y, '#c8e0ff', 8); } }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx) - 2, y = Math.round(this.y - cy) - 2, fl = Math.round(TUT_BASE * TS - cy);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 6, y + 12, 4, fl - y - 12); ctx.fillStyle = '#5a5662'; ctx.fillRect(x + 7, y + 12, 2, fl - y - 12);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 2, y + 2, 12, 12); ctx.fillStyle = this.flash ? '#ffffff' : '#6a7088'; ctx.fillRect(x + 3, y + 3, 10, 10);
    ctx.fillStyle = this.flash ? '#ffffff' : '#9aa8c8'; ctx.fillRect(x + 4, y + 4, 4, 3); ctx.fillStyle = '#3a3e50'; ctx.fillRect(x + 3, y + 11, 10, 2);
    const k = 0.5 + Math.sin(G.frame / 15 + this.x) * 0.3; ctx.globalAlpha = k; ctx.fillStyle = '#c8e0ff'; ctx.fillRect(x + 7, y - 2, 2, 2); ctx.globalAlpha = 1; // a down arrow glint
    ctx.fillStyle = '#c8e0ff'; ctx.globalAlpha = k * 0.8; ctx.fillRect(x + 5, y - 6, 6, 1); ctx.fillRect(x + 6, y - 5, 4, 1); ctx.fillRect(x + 7, y - 4, 2, 1); ctx.globalAlpha = 1;
  }
};
ENT.tbanner = class extends Ent {
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), c = this.v ? ['#2a3a7a', '#3a52a0', '#1a2450'] : ['#7a2a2a', '#a03a3a', '#501a1a'];
    const sway = Math.round(Math.sin(G.frame / 40 + this.x) * 1);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, 18, 3); ctx.fillStyle = '#8a6a3e'; ctx.fillRect(x, y, 16, 1);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 1, y + 2, 14, 24); ctx.fillRect(x + 2 + sway, y + 26, 5, 3); ctx.fillRect(x + 9 + sway, y + 26, 5, 3);
    ctx.fillStyle = c[0]; ctx.fillRect(x + 2, y + 2, 12, 24); ctx.fillRect(x + 3 + sway, y + 26, 3, 2); ctx.fillRect(x + 10 + sway, y + 26, 3, 2);
    ctx.fillStyle = c[1]; ctx.fillRect(x + 3, y + 2, 2, 23); ctx.fillStyle = c[2]; ctx.fillRect(x + 12, y + 2, 2, 24);
    ctx.fillStyle = '#e8c060'; ctx.fillRect(x + 7, y + 7, 2, 12); ctx.fillRect(x + 5, y + 10, 6, 2); ctx.fillRect(x + 6, y + 18, 4, 1); // a crossed-staff crest
    ctx.fillStyle = '#c89a40'; ctx.fillRect(x + 2, y + 3, 12, 1);
  }
};
ENT.tboard = class extends Ent {
  init() { this.interactable = true; this.prompt = 'Read'; this.w = 28; this.x -= 6; }
  interact() {
    const b = tutBtn, pad = usingPad();
    UI.talk('Notice Board', [
      'Press ' + b('skill1') + ' or ' + b('skill2') + ' to cast a skill once you have learned one. Skills use glow, which you gain by hitting enemies.',
      'Press ' + b('tool') + ' to use your tool (like a healing draught). Hold ' + b('down') + ' and press ' + b('tool') + ' to switch tools.',
      'Press ' + b('inventory') + ' to open your bag and wear armor. ' + (pad ? 'LB and RB flip between the bag, skills, map and quests.' : 'Q and E flip between the bag, skills, map and quests.'),
      'Press ' + b('map') + ' to see the map, and ' + b('pause') + ' to pause, save, change settings or remap your buttons.',
      'Friends can join on the same screen by pressing a button on another controller. Good luck, wanderer!']);
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy) + 16;
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 3, y - 12, 4, 12); ctx.fillRect(x + 21, y - 12, 4, 12); ctx.fillRect(x, y - 32, 28, 22);
    ctx.fillStyle = '#6a4a2e'; ctx.fillRect(x + 4, y - 12, 2, 12); ctx.fillRect(x + 22, y - 12, 2, 12); ctx.fillStyle = '#7a5a36'; ctx.fillRect(x + 1, y - 31, 26, 20);
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(x + 1, y - 22, 26, 1);
    for (const [px, py, w, h, c] of [[3, 29, 9, 7, '#e8dcc0'], [14, 30, 10, 6, '#d8ccb0'], [4, 20, 8, 7, '#d8ccb0'], [15, 20, 9, 7, '#e8dcc0']]) {
      ctx.fillStyle = c; ctx.fillRect(x + px, y - py, w, h); ctx.fillStyle = '#8a8070'; for (let k = 1; k < h - 1; k += 2) ctx.fillRect(x + px + 1, y - py + k, w - 2, 1); ctx.fillStyle = '#b03030'; ctx.fillRect(x + px + Math.floor(w / 2), y - py, 1, 1);
    }
  }
};
ENT.tutexit = class extends Ent {
  init() { this.interactable = true; this.prompt = 'Leave for Lanternrest'; this.w = 32; this.h = 48; this.y -= 32; this.x -= 8; }
  interact() { if (G.contest && G.contest.stage < 11) { UI.talk(null, ['The arch will not open until the contest is won.']); return; } finishContest(true); }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), open = !G.contest || G.contest.stage >= 11;
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 3, y - 8, 38, 56); ctx.fillStyle = '#5a5660'; ctx.fillRect(x - 2, y - 7, 36, 55);
    ctx.fillStyle = '#7a7684'; for (let k = 0; k < 6; k++) { ctx.fillRect(x - 2, y - 6 + k * 9, 5, 1); ctx.fillRect(x + 29, y - 2 + k * 9, 5, 1); }
    ctx.fillStyle = '#16121a'; ctx.fillRect(x + 4, y, 24, 48); ctx.fillRect(x + 6, y - 3, 20, 3);
    if (open) { const g = 0.55 + Math.sin(G.frame / 20) * 0.15; ctx.globalAlpha = g; ctx.fillStyle = '#ffe8b0'; ctx.fillRect(x + 6, y + 2, 20, 46); ctx.globalAlpha = 1; ctx.fillStyle = '#fff4d8'; ctx.fillRect(x + 12, y + 8, 8, 40);
      if (this.t % 5 === 0) FX.mote(this.cx + R.range(-10, 10), this.y + 48 - R.range(0, 40), '#ffe8b0'); }
    ctx.fillStyle = '#e8c060'; ctx.fillRect(x + 14, y - 7, 4, 3);
  }
  light() { return (!G.contest || G.contest.stage >= 11) ? { r: 80, color: '#ffe8b0', a: 0.9 } : null; }
};

// ---------- getting there and leaving ----------
function finishContest(won) {
  G.save.tutDone = true; if (won) unlockAch('contest_win');
  const replay = G.save.tutReplay; G.save.tutReplay = false; G.save.checkpoint = { room: 'v0', at: 'start' };
  for (const p of G.players) if (!p.remote) { p.hp = p.maxHp(); p.downed = false; }
  G.trans = { id: 'v0', at: 'start', t: 0, story: !replay }; saveGame();
}
{ const o = G.beginStory; G.beginStory = function () {
  const r = o.apply(this, arguments); if (G.save.tutDone) return r;
  G.save.checkpoint = { room: 'tut', at: 'start' }; G.trans = { id: 'tut', at: 'start', t: 0 }; saveGame(); return r;
}; }
{ const o = loadRoom; loadRoom = function (id) {
  const r = o.apply(this, arguments);
  if (id === 'tut' && G.room && G.room.id === 'tut') {
    unlockAch('contest_in');
    const m = G.ents.find(e => e.type === 'npc' && e.name === TUT_MARSHAL);
    if (m && !G.save.tutIntro) { G.save.tutIntro = true; setTimeout(() => { if (G.room && G.room.id === 'tut') UI.talk(TUT_MARSHAL, m.lines); }, 700); }
  } else if (G.contest && (!G.room || G.room.id !== 'tut')) G.contest = null;
  return r;
}; }
// the pause menu: skip the contest while in it, or come back to it from Lanternrest
{ const o = PANELS.pause; PANELS.pause = function () {
  const pn = o.apply(this, arguments), it = pn.items;
  pn.items = () => { const a = it(), k = Math.max(0, a.findIndex(x => /^Save and exit|^Quit/i.test(x.label)));
    if (G.room && G.room.id === 'tut' && !Net.isGuest) a.splice(k, 0, { label: 'Skip the Contest', desc: 'Leave the tutorial and go straight to Lanternrest.', act: () => { UI.close(); finishContest(false); } });
    else if (G.room && G.room.id === 'v0' && !Net.isGuest && G.save && G.save.created) a.splice(k, 0, { label: 'Contest of Warriors', desc: 'Replay the tutorial. You come back to Lanternrest after.', act: () => { UI.close(); G.save.tutReplay = true; G.save.tutIntro = false; G.trans = { id: 'tut', at: 'start', t: 0 }; } });
    return a; };
  pn.h = (pn.h || 220) + 12; return pn;
}; }

// ---------- the lesson card at the top of the screen ----------
{ const o = UI.drawHud; UI.drawHud = function (ctx) {
  o.apply(this, arguments);
  const C = G.contest; if (!C || !G.room || G.room.id !== 'tut' || UI.talkBox || UI.panel || (UI.area && UI.area.life > 0)) return;
  const L = TUT_L[Math.min(C.stage, TUT_L.length - 1)], n = Math.min(C.stage, TUT_L.length - 1);
  const w = Math.min(G.vw - 24, 340), x = Math.round(G.vw / 2 - w / 2), lines = wrapText(L.say(C), w - 16), chips = (L.chips || []).map(([a, l]) => tutChip(a, l)).join('   ');
  const h = 16 + lines.length * 10 + (chips ? 14 : 0) + 4, y = 52; // below the health and glimmer readout
  ctx.fillStyle = 'rgba(10,10,16,0.88)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#c8a050'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1);
  drawText(ctx, 'CONTEST OF WARRIORS', x + 8, y + 4, '#c8a050', { outline: OUTLINE });
  drawText(ctx, 'Lesson ' + (n + 1) + ' of ' + TUT_L.length + ': ' + L.t, x + w - 8, y + 4, '#ffffff', { align: 'right', outline: OUTLINE });
  lines.forEach((s, i) => drawText(ctx, s, x + 8, y + 16 + i * 10, '#e8e2d0', { outline: OUTLINE }));
  if (chips) drawHint(ctx, chips, x + w / 2, y + 16 + lines.length * 10 + 2, 'center');
  if (C.okT > 0) { const k = Math.min(1, C.okT / 20); ctx.globalAlpha = k; drawText(ctx, 'Well done! The gate is open.', G.vw / 2, y + h + 6, '#90e0a0', { align: 'center', outline: OUTLINE }); ctx.globalAlpha = 1; }
}; }
