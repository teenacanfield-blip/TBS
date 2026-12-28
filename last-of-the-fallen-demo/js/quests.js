// ===== Side quests, Mother Ilsa's sickness, and a Lanternrest that grows as the champions fall =====
'use strict';
const QS = () => (G.save.quests = G.save.quests || {}); // id -> { st: 'active' | 'done', base: number at the start }
const mbCount = () => Object.keys(G.save.flags || {}).filter(k => /^mb[dw]/.test(k) && G.save.flags[k]).length;
const lampCount = () => Object.keys(G.save.flags || {}).filter(k => /lamps$/.test(k) && G.save.flags[k]).length;
const qKills = () => (G.save.qk = G.save.qk || { wild: 0, dun: 0 });
const bestStars = () => Math.max(0, ...((G.save.stars || []).filter(n => n > 0)));
const deepest = () => Math.max(0, ((G.save.cleared || []).lastIndexOf(true)));

// ---------- the quests ----------
const QUESTS = {
  ilsa: { title: 'Medicine for Mother Ilsa', giver: 'Mother Ilsa', goal: () => 'Defeat ' + DUNGEONS[19].bossName + ' at the bottom of ' + DUNGEONS[19].name + ' and bring back the Heartlight Remedy.', ready: () => !!G.save.flags.medicine, prog: () => G.save.flags.medicine ? 'Bring it to her' : 'Not found yet', reward: { glimmer: 500, pts: 2, vessel: 1 } },
  champions: { title: 'Free the Champions', giver: 'elder', goal: () => 'Defeat 5 dungeon bosses. Each one beaten draws new folk to Lanternrest.', need: 5, count: () => mbCount(), absolute: true,
    offer: ['Every dungeon keeps a champion at its very bottom. Lamplighters, twisted by the Gloam.', 'Free five of them, and people will dare to come back to Lanternrest. I can feel it.'], accept: 'Good. Go carefully.',
    done: ['Five champions freed. Look outside, wanderer. New roofs. New smoke from the chimneys.', 'Take these. Old lessons I kept for someone worth teaching.'], reward: { pts: 2, glimmer: 200 } },
  satchel: { title: 'Pip\'s Lost Satchel', giver: 'Merchant Pip', avail: () => !!G.save.cleared[0], goal: () => 'Find the satchel Pip dropped somewhere in ' + DUNGEONS[1].name + '.', ready: () => !!G.save.flags.q_satchel, prog: () => G.save.flags.q_satchel ? 'Found it' : 'Still lost',
    offer: ['You go down there a lot, yes? I need a favour.', 'On the road in I cut through ' + DUNGEONS[1].name + '. A thing chased me, I ran, and my satchel stayed behind. Half my stock was in it!'], accept: 'Bless you. It is brown, it is heavy, and it smells of mint.',
    done: ['My satchel! The tonics are not even broken.', 'Here, take a few. On the house. Just this once.'], reward: { glimmer: 150, item: 'draught', n: 3 } },
  steel: { title: 'Champion Steel', giver: 'Smith Bram', avail: () => !!G.save.cleared[0], goal: () => 'Defeat 3 more dungeon bosses and bring Bram the steel from their armour.', need: 3, count: () => mbCount(),
    offer: ['The champions down there wear armour forged before the Gloam. Better steel than anything I can buy.', 'Bring me what is left of three of them, and I will make you something worth wearing.'], accept: 'Three champions. I will keep the forge hot.',
    done: ['Look at this grain. They do not make it like this any more.', 'Here. I worked through the night on it.'], reward: { gear: 3 } },
  wisps: { title: 'Lost Wisps', giver: 'Familiar Keeper', goal: () => 'Find 2 secret hollows in the dungeons or the wilds. Lost wisps hide in them. (Strike down on cracked floors.)', need: 2, count: () => G.save.secrets || 0,
    offer: ['Some of my wisps slipped their cages and fled into the deep. They hide in hollow places, under the floor.', 'If you hear stone ring hollow, strike down hard. Find two hollows and they will follow you home.'], accept: 'Listen for the hollow sound.',
    done: ['There you are, little ones. Back in your perches.', 'They taught me something while they were gone. Let me teach it to you.'], reward: { pts: 1, glimmer: 120, revive: true } },
  crossing: { title: 'A Perfect Crossing', giver: 'Ferrywarden', goal: () => 'Earn three stars in any dungeon.', need: 3, count: () => bestStars(), absolute: true,
    offer: ['I have rowed a hundred wanderers across the dark. None came back with three stars.', 'Do it once. Clean, quick, careful. Then I will believe in you.'], accept: 'I will be waiting at the oars.',
    done: ['Three stars. Hah! I owe an old friend a drink.', 'Take this. It was my fare box. You have earned it.'], reward: { glimmer: 250, gear: 2 } },
  roads: { title: 'Safe Roads', giver: 'Hanne the Weaver', goal: () => 'Defeat 30 creatures in the wilds between the villages.', need: 30, count: () => qKills().wild,
    offer: ['My daughter lives two villages over. I have not seen her since the roads went bad.', 'Clear the wilds a little? Thirty of those things, and maybe I can make the walk.'], accept: 'Thank you. Truly.',
    done: ['The roads are quieter. I heard it from a trader this morning.', 'I wove this lining for you. It will hold your light a little better.'], reward: { glimmer: 180, vessel: 1 } },
  lanterns: { title: 'Relight the Rows', giver: 'Oswin the Lamplighter', goal: () => 'Solve 2 Lantern Row puzzles in the dungeons: strike a lantern and it flips its neighbours too.', need: 2, count: () => lampCount(),
    offer: ['I lit lanterns before I could walk. Now I hear the deep has rows of them, all gone dark.', 'Light two whole rows for me. It is harder than it sounds. Each lantern drags its neighbours with it.'], accept: 'Think before you swing.',
    done: ['Two rows burning again. I swear I can see the glow from here.', 'A lamplighter\'s trick for you. Use it well.'], reward: { pts: 1, glimmer: 150 } },
  bounty: { title: 'The Guard\'s Bounty', giver: 'Guard Halvard', goal: () => 'Defeat 60 creatures inside the dungeons.', need: 60, count: () => qKills().dun,
    offer: ['Lanternrest finally has a guard. That is me. One guard.', 'The council posted a bounty: sixty creatures from the dungeons. I cannot leave my post. You can.'], accept: 'The council pays well. Mostly.',
    done: ['Sixty! The council will not believe it. I barely do.', 'Your bounty, wanderer. And this, from the armoury.'], reward: { glimmer: 300, gear: 3 } }
};
const qState = id => QS()[id] && QS()[id].st;
const qProgress = id => { const q = QUESTS[id], s = QS()[id]; if (!q.need) return 0; return Math.max(0, q.count() - (q.absolute || !s ? 0 : s.base)); };
const qReady = id => { const q = QUESTS[id]; if (qState(id) !== 'active') return false; return q.ready ? q.ready() : qProgress(id) >= q.need; };
function startQuest(id) {
  const q = QUESTS[id]; QS()[id] = { st: 'active', base: q.count ? q.count() : 0 };
  Audio2.fx('chest'); UI.banner('New quest: ' + q.title, typeof q.goal === 'function' ? q.goal() : q.goal); if (Net.isHost) Net.send({ k: 'quest', id, st: 'active' });
}
function finishQuest(id) {
  const q = QUESTS[id], rw = q.reward || {}; QS()[id].st = 'done';
  const p = (UI.actor && !UI.actor.remote && UI.actor) || G.players.find(x => !x.remote), locals = G.players.filter(x => !x.remote);
  const loot = {}; if (rw.glimmer) loot.glimmer = rw.glimmer; if (rw.item) { loot.item = rw.item; loot.n = rw.n; }
  if (Object.keys(loot).length) giveLoot(loot, p.cx, p.y - 8, true);
  if (rw.vessel) giveLoot({ vessel: 1 }, p.cx, p.y);
  if (rw.pts) for (const q2 of locals) { ensureGear(q2.char); q2.char.treePts = (q2.char.treePts || 0) + rw.pts; FX.text(q2.cx, q2.y - 16, '+' + rw.pts + ' skill point' + (rw.pts > 1 ? 's' : ''), '#ffe08a'); }
  if (rw.gear) locals.forEach((q2, k) => { ensureGear(q2.char); const i = deepest(); Drops.spawn(makeGear(pickBase(q2.char, i), Math.max(rw.gear, rollRarity(3, i)), i), p.cx + (k - (locals.length - 1) / 2) * 14, p.y, locals.length > 1 ? q2.idx : null); });
  if (rw.revive && typeof reviveFamiliars === 'function') reviveFamiliars();
  setTimeout(() => { UI.banner('Quest complete: ' + q.title, [rw.glimmer && rw.glimmer + ' Glimmer', rw.pts && rw.pts + ' skill point' + (rw.pts > 1 ? 's' : ''), rw.gear && (RARITY[rw.gear] ? RARITY[rw.gear].name + ' armour' : 'armour'), rw.item && TOOLS[rw.item].name + ' x' + rw.n, rw.vessel && 'a Lantern Vessel'].filter(Boolean).join('   ')); Audio2.fx('levelup'); }, 300);
  if (Net.isHost) Net.send({ k: 'quest', id, st: 'done' });
}

// ---------- counters the quests watch ----------
{ const o = killEnemy; killEnemy = function (e) { const r = o.apply(this, arguments); if (G.room && !e.isBoss) { const k = qKills(); if (G.room.kind === 'wilds') k.wild++; else if (G.room.kind === 'dungeon') k.dun++; } return r; }; }

// ---------- a cough, for the sick ----------
{ const o = Audio2.fx; Audio2.fx = function (name, vol = 1) {
  if (name !== 'cough') return o.apply(this, arguments);
  if (!this.ok) return; const t = this.ctx.currentTime;
  for (const [d, v] of [[0, 1], [0.2, 0.8], [0.42, 0.55]]) { this.noise(t + d, 0.11, 700, 'bandpass', 0.32 * vol * v, null, 380); this.tone(t + d, 150, 95, 0.09, 'triangle', 0.05 * vol * v); }
}; }
// when a line reaches "*cough", the voice catches: a cough sound and a short pause
{ const up = UI.update; UI.update = function () {
  const b = this.talkBox;
  if (b && b.lines && b.lines[b.i]) {
    const line = b.lines[b.i], at = line.indexOf('*cough', b.coughFrom || 0);
    if (b.lastI !== b.i) { b.lastI = b.i; b.coughFrom = 0; }
    if (at >= 0 && b.ch >= at && b.coughFrom <= at) { b.coughFrom = at + 1; Audio2.fx('cough', 0.9); b.hold = 26; shake(1); }
    if (b.hold > 0) { b.hold--; if (!Input.menu('confirm') && !Input.click) return; b.hold = 0; }
  }
  return up.apply(this, arguments);
}; }
{ const d = UI.drawTalk; UI.drawTalk = function (ctx) { const b = this.talkBox; if (b && b.hold > 14) { ctx.save(); ctx.translate((G.frame % 4 < 2 ? 1 : -1), 0); d.call(this, ctx); ctx.restore(); return; } return d.call(this, ctx); }; }

// ---------- Mother Ilsa: sick in bed until you bring the remedy ----------
const ilsaHealed = () => qState('ilsa') === 'done';
{ const N = ENT.npc.prototype, oi = N.init, ou = N.update, od = N.draw, ol = N.light;
  N.init = function () { oi.call(this); if (this.name === 'Mother Ilsa') { this.ilsa = true; if (ilsaHealed()) { this.x = 14 * TS; this.sit = true; this.inBed = false; } else { this.x = 19 * TS; this.inBed = true; this.sit = false; } this.coughT = 120; } };
  N.update = function () {
    if (!this.inBed) return ou.apply(this, arguments);
    this.t++; if (--this.coughT <= 0) { this.coughT = 260 + Math.floor(Math.random() * 240); this.coughing = 40; const p = G.players.find(q => !q.remote); if (p && Math.abs(p.cx - this.cx) < 160 && !UI.talkBox) Audio2.fx('cough', 0.45); }
    if (this.coughing > 0) { this.coughing--; if (this.coughing % 12 === 6) FX.burst(this.x + 14, this.y - 6, '#c8c4cc', 2, { up: true }); }
  };
  N.draw = function (ctx, cx, cy) {
    if (!this.inBed) return od.apply(this, arguments);
    const fy = 13 * TS, x0 = 299, R = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x0 + a - cx, fy + b - cy, w, h); };
    const jolt = this.coughing > 0 && this.coughing % 12 < 5 ? 1 : 0;
    // the body under the quilt: a long mound from her feet to her shoulders
    R(OUTLINE, 5, -18, 11, 3); R('#7a2e2e', 6, -17, 9, 2); R('#9a4a40', 6, -17, 9, 1);
    for (let k = 7; k < 15; k += 3) R('#b06a50', k, -16, 1, 1);
    R(OUTLINE, 3, -17, 3, 2); R('#7a2e2e', 4, -17, 2, 1); // her feet make a small bump at the foot of the bed
    // nightgown at the shoulder and a thin hand resting on the quilt
    R(OUTLINE, 14, -18 - jolt, 5, 4); R('#d8d0e0', 15, -17 - jolt, 4, 2); R('#b8b0c4', 15, -16 - jolt, 4, 1);
    R(OUTLINE, 10, -19, 5, 2); R('#e0b898', 11, -19, 3, 1);
    // her head lies on its back in the pillow: face to the ceiling, crown and nightcap toward the headboard
    const hx = 17, hy = -21 - jolt;
    R(OUTLINE, hx - 1, hy - 1, 11, 7); R(OUTLINE, hx + 3, hy - 2, 2, 1);
    R('#d8b090', hx, hy, 6, 3); R('#e8c4a4', hx + 1, hy, 4, 1); // face, lit from the fire
    R('#d8b090', hx + 3, hy - 1, 1, 1); // the nose points up
    R('#5a3a30', hx + 4, hy + 1, 2, 1); // closed, tired eye
    R(this.coughing > 0 && jolt ? '#3a1414' : '#a06a5a', hx + 1, hy + 1, 1, 1); // mouth opens when she coughs
    R('#c89878', hx, hy + 2, 2, 2); // chin and jaw in shadow
    R('#9a96a0', hx + 2, hy + 3, 5, 2); R('#7a7684', hx + 2, hy + 4, 5, 1); // grey hair on the pillow
    R('#c89878', hx + 5, hy + 2, 1, 1); // ear
    R('#ece4d4', hx + 6, hy, 3, 5); R('#c8c0b0', hx + 6, hy + 3, 3, 2); R('#ffffff', hx + 7, hy, 1, 1); // nightcap
    R('#a8a4b0', hx + 3, hy + 5, 7, 1); // the braid trails across the pillow
    if ((this.t / 30 | 0) % 4 === 0) R('#ffffff', hx + 1, hy, 1, 1); // a cold-sweat glint
    const p = G.players.find(q => !q.remote); if (p && near(p, this, 40, 30)) drawText(ctx, this.name, Math.round(x0 + 18 - cx), Math.round(fy - 38 - cy), '#e8dcc0', { align: 'center', outline: OUTLINE });
  };
  N.light = function () { if (this.inBed) return { r: 26, color: '#ffc890', a: 0.4, dy: -10 }; return ol.apply(this, arguments); };
}
function ilsaTalk(npc) {
  const name = npc.name, st = qState('ilsa');
  if (ilsaHealed()) return UI.converse(name, { say: R.pick(['Child! Come in, come in. Sit by the fire with me.', 'I can climb the stairs again. Teodor cried, you know. Do not tell him I told you.', 'I baked bread this morning. The first in two winters.']), opts: [
    { t: 'You look well.', go: { say: ['I feel twenty years younger. Well. Ten.', 'Every morning I wake up and breathe, I think of you.'] } },
    { t: 'Tell me about Lanternrest.', go: { say: ['When I was a girl, this was a town of three thousand. Lanterns on every corner.', 'Every champion you free, more folk come home. I might see it full again.'] } }, BYE] });
  if (st === 'active' && qReady('ilsa')) return UI.converse(name, { say: ['Is that... *cough*... is that the heartlight?', 'Oh. Oh, it is warm. Help me sit up, child.'], opts: [
    { t: 'Give her the Heartlight Remedy.', act: () => { delete G.save.flags.medicine; finishQuest('ilsa'); setTimeout(() => { const e = G.ents.find(x => x.ilsa); if (e) { e.inBed = false; e.sit = true; e.x = 14 * TS; FX.burst(e.cx, e.cy, '#ffe8a0', 30, { up: true }); } }, 600); },
      go: { say: ['...', 'The cold is going. I can feel it leaving my chest.', 'I can breathe. Oh, I can breathe!', 'You went to the very bottom of the deep, for an old woman you barely know. Take my husband\'s locket. It kept him safe down there, once.'] } }] });
  if (st === 'active') return UI.converse(name, { say: R.pick([['*cough, cough*... Is someone there?', 'Oh, it is you. Still here, child. Still here.'], ['The fire helps. A little. *cough*', 'Teodor sits with me at night. He thinks I am asleep.'], ['*cough*... I dreamed of the deep again. *cough, cough*', 'Something at the very bottom was watching me.']]), opts: [
    { t: 'How are you feeling?', go: { say: R.pick([['Colder than yesterday. *cough*', 'But I am not done yet. Do not look at me like that.'], ['*cough, cough* ...', 'Better, now that you are here.']]) } },
    { t: 'Tell me about the remedy again.', go: { say: ['The healers of old brewed it from heartlight... *cough*... a light that only grows at the very bottom.', DUNGEONS[19].bossName + ' guards it, in ' + DUNGEONS[19].name + '. *cough, cough* Please be careful.'] } },
    { t: 'Rest. I will be back.', go: { say: 'I will... *cough*... hold on. I promise.' } }] });
  // first visit
  UI.converse(name, { say: ['Oh... a visitor. *cough, cough* Forgive me, child, I cannot get up.', 'The Gloam crept into my chest last winter. *cough* Every night it is a little colder.'], opts: [
    { t: 'Is there a cure?', go: { say: ['Teodor says the old healers had a remedy... *cough*... brewed from the heartlight at the very bottom of the deep.', 'Whatever waits at the bottom of ' + DUNGEONS[19].name + ' keeps it. *cough, cough* No one has ever brought it back.'], opts: [
      { t: 'Then I will bring it back to you.', act: () => startQuest('ilsa'), go: { say: ['You would do that? For me? *cough*', 'Then I will hold on a while longer. Go on. And come back.'] } },
      { t: 'I am sorry. Rest now.', go: { say: '*cough* ... it is all right, child.' } }] } },
    { t: 'Rest. I will let you sleep.', go: { say: 'Thank you... *cough*... come back soon.' } }] });
}
// the final boss leaves the remedy behind
{ const o = G.onBossDefeated; G.onBossDefeated = function (b) { const r = o.apply(this, arguments); if (b && b.dIndex === 19 && !ilsaHealed()) { G.save.flags.medicine = 1; setTimeout(() => UI.banner('Heartlight Remedy', 'Among the remains, a warm light in a glass vial. Mother Ilsa needs this.'), 4200); } return r; }; }
// the elder speaks about her, too
{ const o = elderTalk; elderTalk = function (npc) { o(npc); const b = UI.talkBox; if (b && b.opts && !ilsaHealed()) b.opts.splice(b.opts.length - 1, 0, { t: 'How is Mother Ilsa?', go: { say: qState('ilsa') ? ['She is fighting. She was always stubborn.', 'Bring her that remedy, wanderer. Please.'] : ['Not well. She lies in bed in my house, coughing through the night.', 'Go and see her. She would like a visitor.'] } }); }; }

// ---------- Pip's satchel lies in dungeon 2 while the quest is active ----------
ENT.questitem = class extends Ent {
  init() { this.w = 14; this.h = 12; this.y += 4; this.x += 1; this.bob = 0; }
  live() { return qState(this.q) === 'active' && !G.save.flags[this.flagName]; }
  update() { super.update(); if (!this.live()) return; this.bob++; for (const p of G.players) if (!p.remote && p.x < this.x + this.w && p.x + p.w > this.x && p.y < this.y + this.h && p.y + p.h > this.y) { G.save.flags[this.flagName] = 1; Audio2.fx('chest'); FX.burst(this.cx, this.cy, '#ffe8a0', 16); UI.banner(this.label, 'Bring it back to ' + QUESTS[this.q].giver + '.'); break; } }
  draw(ctx, cx, cy) {
    if (!this.live()) return; const x = Math.round(this.x - cx), y = Math.round(this.y - cy) + (Math.floor(this.bob / 20) % 2);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x, y + 2, 14, 10); ctx.fillStyle = '#7a5030'; ctx.fillRect(x + 1, y + 3, 12, 8); ctx.fillStyle = '#9a6a40'; ctx.fillRect(x + 1, y + 3, 12, 2);
    ctx.fillStyle = '#5a3a20'; ctx.fillRect(x + 1, y + 6, 12, 1); ctx.fillStyle = '#d8b36a'; ctx.fillRect(x + 6, y + 6, 2, 2); // flap and buckle
    ctx.fillStyle = OUTLINE; ctx.fillRect(x + 3, y - 1, 8, 1); ctx.fillRect(x + 3, y, 1, 3); ctx.fillRect(x + 10, y, 1, 3); // strap
    if (G.frame % 50 < 6) { ctx.fillStyle = '#fff4d8'; ctx.fillRect(x + 11, y + 1, 1, 1); }
  }
  light() { return this.live() ? { r: 24, color: '#ffe0a0', a: 0.5 } : null; }
};
{ const o = getRoom; getRoom = function (id) {
  const r = o.apply(this, arguments);
  if (r && id === 'd1f1' && !r._satchel) { r._satchel = true; // a ledge of plain floor well into the level
    const T = (x, y) => r.tiles[y * r.w + x], c = [];
    for (let x = Math.floor(r.w * 0.45); x < r.w - 6; x++) for (let y = 3; y < r.h - 1; y++) if (T(x, y) === T_AIR && T(x, y - 1) === T_AIR && T(x, y + 1) === T_SOLID && !r.ents.some(e => e.tx !== undefined && Math.abs(e.tx - x) < 3 && Math.abs(e.ty - y) < 3)) { c.push([x, y]); break; }
    if (c.length) { const [x, y] = c[Math.floor(c.length / 2)]; r.ents.push({ type: 'questitem', q: 'satchel', flagName: 'q_satchel', label: 'Pip\'s Satchel', tx: x, ty: y, x: x * TS, y: y * TS }); }
  }
  return r;
}; }

// ---------- quest givers: they bring it up when there is something to say ----------
const QUEST_OF = { 'Merchant Pip': 'satchel', 'Smith Bram': 'steel', 'Ferrywarden': 'crossing', 'Hanne the Weaver': 'roads', 'Oswin the Lamplighter': 'lanterns', 'Guard Halvard': 'bounty' };
const questFor = npc => npc.role === 'elder' ? 'champions' : npc.role === 'keeper' ? 'wisps' : QUEST_OF[npc.name];
{ const N = ENT.npc.prototype, ni = N.interact; N.interact = function () {
  if (G.mode === 'lobby') return ni.apply(this, arguments);
  if (this.ilsa) return ilsaTalk(this);
  const id = questFor(this), q = id && QUESTS[id], st = id && qState(id), npc = this, normal = () => this.role === 'townsfolk' ? townTalk(npc) : ni.call(npc);
  if (q && !st && (!q.avail || q.avail())) return UI.converse(this.name, { say: q.offer, opts: [
    { t: 'I will do it.', act: () => startQuest(id), go: { say: q.accept } },
    { t: 'Not right now.', go: () => { normal(); } }] });
  if (q && st === 'active' && qReady(id)) { finishQuest(id); return UI.converse(this.name, { say: q.done, opts: [{ t: 'Glad I could help.' }] }); }
  if (q && st === 'active' && this.role === 'townsfolk') return UI.converse(this.name, { say: 'Any luck? ' + (q.need ? qProgress(id) + ' of ' + q.need + ' so far.' : ''), opts: [{ t: 'Still working on it.', go: () => { normal(); } }] });
  return normal();
}; }

// ---------- the quest log (pause menu) ----------
PANELS.quests = function () {
  const ids = Object.keys(QUESTS).filter(id => qState(id));
  const val = id => qState(id) === 'done' ? 'Done' : qReady(id) ? 'Return to ' + (QUESTS[id].giver === 'elder' ? 'the elder' : QUESTS[id].giver.split(' ').pop()) : QUESTS[id].need ? Math.min(qProgress(id), QUESTS[id].need) + '/' + QUESTS[id].need : QUESTS[id].prog();
  const items = () => [...ids.sort((a, b) => (qState(a) === 'done') - (qState(b) === 'done')).map(id => ({ label: QUESTS[id].title, value: () => val(id), desc: QUESTS[id].goal() + '   Given by ' + (QUESTS[id].giver === 'elder' ? 'the village elder' : QUESTS[id].giver) + '.' })),
    ...(ids.length ? [] : [{ label: 'No quests yet', desc: 'Talk to the people of Lanternrest. Some of them need help.' }]),
    { label: 'Town', value: () => TOWN[townTier()].name, desc: 'Lanternrest grows as dungeon champions fall: ' + mbCount() + ' freed so far.' + (townTier() < 4 ? ' ' + (TOWN[townTier() + 1].at - mbCount()) + ' more to the next size.' : ' It is nearly a city!') },
    { label: 'Back', act: () => UI.open(PANELS.pause()) }];
  return { menu: true, title: 'Quests', w: 360, h: 230, items, onBack: () => UI.open(PANELS.pause()) };
};
{ const o = PANELS.pause; PANELS.pause = function () { const pn = o.apply(this, arguments), it = pn.items; pn.items = () => { const a = it(); const k = a.findIndex(x => x.label === 'Inventory'); a.splice(k + 1, 0, { label: 'Quests', value: () => { const n = Object.keys(QUESTS).filter(id => qState(id) === 'active').length; return n ? n + ' active' : ''; }, act: () => UI.open(PANELS.quests()) }); return a; }; pn.h = (pn.h || 220) + 12; return pn; }; }

// ---------- Lanternrest grows: hamlet, village, town, market town, nearly a city ----------
const TOWN = [
  { at: 0, name: 'Hamlet', sub: 'a hamlet clinging to the last light' },
  { at: 2, name: 'Village', sub: 'a village waking up' },
  { at: 5, name: 'Town', sub: 'a town with smoke in every chimney' },
  { at: 9, name: 'Market Town', sub: 'a busy market town' },
  { at: 14, name: 'Nearly a City', sub: 'a town a breath away from becoming a city' }
];
const townTier = () => { const n = mbCount(); let t = 0; TOWN.forEach((T, i) => { if (n >= T.at) t = i; }); return t; };
{ const o = onMiniBoss; onMiniBoss = function () { const t0 = townTier(); const r = o.apply(this, arguments); const t1 = townTier(); if (t1 > t0) setTimeout(() => UI.banner('Lanternrest grows!', 'Word of the freed champions spreads. New folk settle in. Lanternrest is now a ' + TOWN[t1].name.toLowerCase() + '.'), 3500); return r; }; }

const TOWNSFOLK = [
  { tier: 1, name: 'Oswin the Lamplighter', tx: 30, range: 4, look: { pack: 'pilgrim', cloak: 7, trim: 2, eye: 0, lantern: 2, light: 0 }, lines: ['I came back when I heard the lanterns were steady again.', 'Every lamp in this town has a name. I gave most of them.'] },
  { tier: 2, name: 'Wren the Baker', tx: 29, stand: true, look: { pack: 'wanderer', cloak: 3, trim: 5, eye: 1, lantern: 0, light: 3 }, lines: ['Fresh loaves! Well. Fresh-ish. Flour is hard to get down here.', 'First stall in Lanternrest for twenty years. Can you believe it?'] },
  { tier: 2, name: 'Guard Halvard', tx: 88, stand: true, look: { pack: 'tinker', cloak: 6, trim: 3, eye: 4, lantern: 1, light: 1 }, lines: ['Halt. Oh. It is you. Carry on.', 'Nothing gets past me. Mostly because nothing has tried.'] },
  { tier: 3, name: 'Tobin the Carter', tx: 53, range: 4, look: { pack: 'ranger', cloak: 9, trim: 1, eye: 2, lantern: 1, light: 2 }, lines: ['The wilds are quiet enough for carts again. First time in years.', 'Crates of lamp oil from the eastern villages. Lanternrest is trading again!'] },
  { tier: 3, name: 'Little Mira', tx: 34, range: 6, kid: true, look: { pack: 'moth', cloak: 1, trim: 4, eye: 3, lantern: 0, light: 3 }, lines: ['Are you the one who fights the monsters? Show me your sword!', 'Grandma says the town used to be BIG. Is it going to be big again?'] },
  { tier: 4, name: 'Councillor Abel', tx: 57, stand: true, look: { pack: 'mystic', cloak: 10, trim: 6, eye: 1, lantern: 3, light: 0 }, lines: ['We are drafting a charter. Lanternrest may be a city by next winter!', 'The council thanks you. Formally. In writing. Eventually.'] },
  { tier: 4, name: 'Ellery the Bard', tx: 51, stand: true, look: { pack: 'pilgrim', cloak: 5, trim: 0, eye: 5, lantern: 2, light: 1 }, lines: ['I am writing a song about you. It does not rhyme yet.', 'A town needs music. A city needs louder music.'] }
];
ENT.townsfolk = class extends ENT.npc {
  init() { super.init(); this.prompt = 'Talk'; this.home = this.x; this.dir = 1; this.wait = 60; }
  update() {
    this.t++; if (this.stand || this.range === undefined) { const p = G.players.find(q => !q.remote); if (p) this.face = p.cx < this.cx ? -1 : 1; this.moving = false; return; }
    const p = G.players.find(q => !q.remote); if (p && near(p, this, 30, 30)) { this.moving = false; this.face = p.cx < this.cx ? -1 : 1; return; } // stops to let you talk
    if (this.wait > 0) { this.wait--; this.moving = false; return; }
    const sp = this.kid ? 0.9 : 0.45; this.x += this.dir * sp; this.face = this.dir; this.moving = true;
    if (Math.abs(this.x - this.home) > this.range * TS) { this.dir *= -1; this.wait = 60 + Math.floor(Math.random() * 120); }
  }
  draw(ctx, cx, cy) {
    const set = wandererFrames(this.look), fr = this.moving ? set.run[Math.floor(this.t / (this.kid ? 4 : 6)) % set.run.length] : set.idle[Math.floor(this.t / 18) % set.idle.length];
    const sc = this.kid ? 0.75 : 1, w = 36 * sc, h = 33 * sc, x = Math.round(this.x + 6 - w / 2 - cx), y = Math.round(this.y + 16 - h - cy);
    ctx.save(); if (this.face < 0) { ctx.translate(x * 2 + w, 0); ctx.scale(-1, 1); } ctx.drawImage(fr.c, x, y, w, h); ctx.restore();
    const p = G.players.find(q => !q.remote); if (p && near(p, this, 40, 30)) drawText(ctx, this.name, Math.round(this.cx - cx), Math.round(this.y - cy) - 22, '#e8dcc0', { align: 'center', outline: OUTLINE });
  }
  light() { return { r: 28, color: LIGHT_COLORS[this.look.light], a: 0.45, dy: 4 }; }
};
function townTalk(npc) { UI.converse(npc.name, { say: R.pick(npc.lines), opts: [{ t: 'How is the town doing?', go: { say: ['Lanternrest is a ' + TOWN[townTier()].name.toLowerCase() + ' now. ' + (townTier() < 4 ? 'Free more champions in the dungeons and more folk will come.' : 'Almost a city. Imagine that.')] } }, BYE] }); }

// pixel art for the growing town: a market stall, a well, banners and a skyline of new homes behind the old ones
const townCache = new Map();
function townSprite(kind, variant) {
  const key = kind + ':' + variant; let s = townCache.get(key); if (s) return s;
  const rng = new RNG('town' + key); let g, lights = [];
  const wood = '#3e2818', woodLt = '#5a3c24', woodDk = '#24160c', stone = '#6a645c';
  if (kind === 'stall') {
    g = new PG(46, 44); const aw = ['#b03a3a', '#e8dcc0'];
    g.rect(4, 12, 3, 32, wood); g.rect(39, 12, 3, 32, wood); g.rect(4, 12, 1, 32, woodLt); g.rect(39, 12, 1, 32, woodLt);
    for (let x = 0; x < 46; x++) for (let y = 4; y < 13; y++) g.set(x, y, aw[Math.floor(x / 5) % 2]); // striped awning
    for (let x = 0; x < 46; x++) { g.set(x, 4, shade(aw[Math.floor(x / 5) % 2], 0.2)); if (x % 5 < 3) g.set(x, 13, aw[Math.floor(x / 5) % 2]); }
    g.poly([[2, 4], [23, 0], [44, 4]], '#8a2a2a');
    g.rect(2, 28, 42, 4, woodLt); g.rect(2, 28, 42, 1, '#7a5634'); g.rect(4, 32, 38, 12, wood); for (let x = 6; x < 42; x += 5) g.rect(x, 32, 1, 12, woodDk);
    for (let k = 0; k < 6; k++) { const bx = 6 + k * 6; g.ell(bx + 2, 25, 3, 2, '#c08a48'); g.rect(bx, 24, 4, 1, '#d8a868'); g.set(bx + 1, 25, '#8a5a28'); } // loaves
    g.rect(30, 20, 7, 5, '#5a3a20'); g.rect(31, 19, 5, 2, '#d84a3a'); g.rect(32, 18, 2, 1, '#4a8a3a'); // a crate of apples
    g.rect(9, 15, 14, 5, woodDk); g.rect(10, 16, 12, 3, '#c8a878'); // price board
  } else if (kind === 'well') {
    g = new PG(34, 46);
    g.rect(4, 30, 26, 16, stone); for (let y = 30; y < 46; y += 4) for (let x = 4 + (y / 4 % 2) * 3; x < 30; x += 6) { g.rect(x, y, 5, 3, shade(stone, rng.range(-0.1, 0.12))); }
    g.rect(3, 29, 28, 3, shade(stone, 0.15)); g.rect(7, 32, 20, 2, '#14181e');
    g.rect(5, 8, 3, 22, wood); g.rect(26, 8, 3, 22, wood); g.rect(5, 8, 1, 22, woodLt);
    g.poly([[0, 10], [17, 0], [34, 10]], '#4a3436'); g.line(0, 10, 17, 0, '#6a4a4a'); g.rect(1, 10, 32, 2, woodDk);
    g.rect(8, 15, 18, 2, woodLt); g.rect(16, 17, 1, 9, '#8a7a60'); g.rect(13, 25, 7, 5, '#5a3a20'); g.rect(13, 25, 7, 1, '#7a5030'); // winch and bucket
  } else if (kind === 'banner') {
    g = new PG(14, 62); const c = ['#8a2a3a', '#2a4a7a', '#3a6a3a', '#6a3a7a'][variant % 4];
    g.rect(6, 0, 2, 62, '#2a2a2e'); g.rect(6, 0, 1, 62, '#4a4a50'); g.rect(4, 0, 6, 2, '#d8b36a');
    g.rect(1, 4, 12, 24, c); g.rect(1, 4, 12, 1, shade(c, 0.25)); for (let x = 1; x < 13; x += 2) g.set(x, 28, c);
    g.ell(7, 14, 3, 4, '#ffd070'); g.rect(6, 11, 2, 1, '#fff4d8'); // a lantern emblem
  } else { // skyline: rows of new homes far behind the village, more of them as the town grows
    const W = 1472, H = 170; g = new PG(W, H); const fogC = '#181c28';
    const counts = [0, 7, 15, 24, 34][variant], rows = variant >= 3 ? 2 : 1;
    const building = (bx, bw, bh, far) => {
      const top = H - bh, wall = mix(rng.pick(['#8a7a62', '#7a6a5a', '#6a6a72', '#8a6a5a']), fogC, far ? 0.72 : 0.55), roof = mix(rng.pick(['#4a3436', '#5a3a2e', '#34404e', '#463656']), fogC, far ? 0.6 : 0.45);
      g.rect(bx, top, bw, bh, wall); g.rect(bx, top, 1, bh, shade(wall, 0.08));
      if (rng.chance(0.75)) g.poly([[bx - 3, top], [bx + bw / 2, top - Math.round(bw * 0.45)], [bx + bw + 3, top]], roof); else { g.rect(bx - 2, top - 3, bw + 4, 3, roof); }
      if (rng.chance(0.6)) { const chx = bx + rng.int(2, Math.max(3, bw - 6)); g.rect(chx, top - Math.round(bw * 0.4) - 2, 3, Math.round(bw * 0.3), shade(wall, -0.2)); }
      for (let wy = top + 5; wy < H - 8; wy += 11) for (let wx = bx + 3; wx < bx + bw - 4; wx += 7) { const lit = rng.chance(far ? 0.35 : 0.55); g.rect(wx, wy, 3, 4, lit ? (far ? '#a07848' : '#e0a858') : shade(wall, -0.35)); if (lit && !far && lights.length < 14 && rng.chance(0.25)) lights.push([wx + 1, wy + 2]); }
    };
    if (rows > 1) for (let k = 0; k < counts; k++) building(rng.int(0, W - 40), rng.int(16, 30), rng.int(40, 80) + variant * 8, true);
    for (let k = 0; k < counts; k++) building(Math.round((k + rng.range(0, 0.6)) * W / counts), rng.int(20, 36), rng.int(26, 52) + variant * 6, false);
    if (variant >= 4) { // a clock tower rises above it all
      const tx = 980, tw = 22, th = 150; g.rect(tx, H - th, tw, th, mix('#7a7268', fogC, 0.45)); g.poly([[tx - 4, H - th], [tx + tw / 2, H - th - 20], [tx + tw + 4, H - th]], mix('#34404e', fogC, 0.4));
      g.ell(tx + tw / 2, H - th + 18, 7, 7, '#e8d8a0'); g.ell(tx + tw / 2, H - th + 18, 5, 5, '#f8ecc0'); g.rect(tx + tw / 2, H - th + 13, 1, 5, '#2a2a2e'); g.rect(tx + tw / 2, H - th + 18, 4, 1, '#2a2a2e'); lights.push([tx + tw / 2, H - th + 18]);
      for (let wy = H - th + 34; wy < H - 10; wy += 14) g.rect(tx + 9, wy, 4, 6, '#e0a858');
    }
  }
  g.outline(OUTLINE); s = { c: g.toCanvas(), lights }; townCache.set(key, s); return s;
}
{ const _ss = structureSprite; structureSprite = function (kind, region, variant = 0) { return ['stall', 'well', 'banner', 'skyline'].includes(kind) ? townSprite(kind, variant) : _ss(kind, region, variant); }; }

// build the village for the town's size (the cached room is rebuilt when the town grows)
{ const o = getRoom; getRoom = function (id) {
  if (id === 'v0') { const c = roomCache.get('v0'), t = townTier(); if (c && c._tier !== t) roomCache.delete('v0'); }
  const r = o.apply(this, arguments);
  if (id === 'v0' && r && r._tier === undefined) {
    const t = r._tier = townTier(), base = 19, add = (spec, front) => front ? r.ents.push(spec) : r.ents.unshift(spec);
    const v = r.ents.find(e => e.type === 'npc' && e.name === 'Villager'); if (v) { v.name = 'Hanne the Weaver'; v.lines = ['My daughter lives two villages over. I worry.', 'I wove every curtain in this village. Every single one.']; }
    if (t >= 1) add({ type: 'structure', kind: 'skyline', variant: t, tx: 46, ty: base - 1, x: 46 * TS, y: (base - 1) * TS, behind: true });
    if (t >= 1) for (const bx of [27, 59]) add({ type: 'structure', kind: 'banner', variant: bx, tx: bx, ty: base - 1, x: bx * TS, y: (base - 1) * TS, behind: true }, true);
    if (t >= 2) add({ type: 'structure', kind: 'stall', variant: 0, tx: 30, ty: base - 1, x: 30 * TS, y: (base - 1) * TS, behind: true }, true);
    if (t >= 3) add({ type: 'structure', kind: 'well', variant: 0, tx: 53, ty: base - 1, x: 53 * TS, y: (base - 1) * TS, behind: true }, true);
    if (t >= 4) for (const bx of [3, 49, 89]) add({ type: 'structure', kind: 'banner', variant: bx + 1, tx: bx, ty: base - 1, x: bx * TS, y: (base - 1) * TS, behind: true }, true);
    for (const f of TOWNSFOLK) if (t >= f.tier) r.ents.push(Object.assign({ type: 'townsfolk', role: 'townsfolk', tx: f.tx, ty: base - 1, x: f.tx * TS, y: (base - 1) * TS }, f));
    r.sub = TOWN[t].sub;
  }
  return r;
}; }

// ---------- online co-op: the host's quest changes reach the guests ----------
{ const o = Net.onMsg; if (o) Net.onMsg = function (d) { if (d && d.k === 'quest') { if (!this.isHost && QUESTS[d.id]) { QS()[d.id] = Object.assign(QS()[d.id] || {}, { st: d.st === 'done' ? 'done' : 'active' }); } return; } return o.apply(this, arguments); }; }
