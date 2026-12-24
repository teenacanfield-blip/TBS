// ===== RPG-style conversations: after someone speaks, you pick what to say back =====
'use strict';
// A node is { say: 'text' | ['lines'], opts: [{ t: 'what you say', go: node | function returning a node (or nothing to end) }] }
UI.converse = function (name, node) {
  if (typeof node === 'function') node = node();
  if (!node) return;
  const lines = [].concat(node.say || '...');
  this.talk(name, lines, null);
  if (node.opts && node.opts.length) Object.assign(this.talkBox, { opts: node.opts.filter(o => o && !(o.hide && o.hide())), sel: 0 });
};
const choosing = b => b && b.opts && b.opts.length && b.i === b.lines.length - 1 && b.ch >= b.lines[b.i].length;
{ const up = UI.update; UI.update = function () {
  const b = this.talkBox;
  if (choosing(b)) {
    b.ch += 1;
    if (Input.menu('up')) { b.sel = (b.sel - 1 + b.opts.length) % b.opts.length; Audio2.fx('menu'); }
    else if (Input.menu('down')) { b.sel = (b.sel + 1) % b.opts.length; Audio2.fx('menu'); }
    else if (Input.menu('back')) { this.talkBox = null; Audio2.fx('menu'); } // B / Esc walks away
    else if (Input.menu('confirm') || Input.click) {
      const o = b.opts[b.sel]; this.talkBox = null; Audio2.fx('menu');
      if (o.act) o.act();
      let nx = o.go; if (typeof nx === 'function') nx = nx();
      if (nx) this.converse(b.name, nx);
    }
    return;
  }
  return up.apply(this, arguments);
}; }
{ const dt = UI.drawTalk; UI.drawTalk = function (ctx) {
  dt.call(this, ctx);
  const b = this.talkBox; if (!choosing(b)) return;
  const w = Math.min(240, Math.max(...b.opts.map(o => textWidth(o.t))) + 34), h = b.opts.length * 12 + 10, x = G.vw - w - 10, y = G.vh - 80 - h;
  drawFrame(ctx, x, y, w, h);
  b.opts.forEach((o, i) => { const on = i === b.sel; if (on) { ctx.fillStyle = 'rgba(255,220,150,0.12)'; ctx.fillRect(x + 4, y + 4 + i * 12, w - 8, 12); } drawText(ctx, (on ? '> ' : '  ') + o.t, x + 8, y + 7 + i * 12, on ? C_HI : C_TXT); });
}; }

// ---------- what the people of Lanternrest have to say ----------
const nextDungeon = () => { const c = (G.save && G.save.cleared) || []; for (let i = 0; i < DUNGEONS.length; i++) if (!c[i]) return i; return -1; };
const BYE = { t: 'Farewell.' };
const RUMOURS = [
  'They say each dungeon hides a beast bigger than the rest, halfway down. Beat it and your skills grow.',
  'A traveller swore a well down there granted her wish. Cost her every coin she had, mind.',
  'Some of the dead still wander the deep. Answer their riddles right and they leave you gifts.',
  'A little thief with a golden sack runs the tunnels. Catch it if you can.',
  'Mages in plate armour? Slow as treacle. Wardens in cloth? Paper. Wear what suits you.',
  'There are altars below that feed on fear. Stand your ground and they pay you back.',
  'Ghosts love a race. Lose and they laugh at you for a week.',
  'Old lamplighters fell all over the deep. Treat their bones kindly.'
];
function elderTalk(npc) {
  const home = () => ({ say: 'Well? Speak, wanderer.', opts: [
    { t: 'Who are you?', go: { say: ['I am ' + npc.name + '. I lit the first lantern in this village, before the Gloam came.', 'Now I mostly keep the shrine warm and count who comes back.'], opts: [{ t: 'And how many come back?', go: { say: 'Fewer each year. Be one of them.', opts: [{ t: 'I will.', go: home }, BYE] } }, { t: 'Back to my questions.', go: home }] } },
    { t: 'What happened to the lamplighters?', go: { say: ['They went down to keep the dark away. The dark kept them instead.', 'What waits at the bottom of each dungeon was one of us, once.'], opts: [{ t: 'Can they be saved?', go: { say: 'Not saved. Freed. Still their hearts and the thorns wither.', opts: [{ t: 'Then I will free them.', go: home }, BYE] } }, { t: 'Were you one of them?', go: { say: '...I was the one who sent them. Ask me something else.', opts: [{ t: 'Sorry.', go: home }, BYE] } }] } },
    { t: 'Where should I go next?', go: () => { const i = nextDungeon(); return { say: i < 0 ? 'Nowhere. You did it. Sit, rest. The lanterns are steady.' : DUNGEONS[i].name + ' still holds its heart. ' + DUNGEONS[i].bossName + ' waits at the bottom. ' + DUNGEONS[i].bossSub[0].toUpperCase() + DUNGEONS[i].bossSub.slice(1) + '.', opts: [{ t: 'Any advice?', go: { say: R.pick(['Heal when you are low, not when you are dying.', 'Puzzles reset at the stones. No shame in starting over.', 'Bosses reel when struck hard. Then strike harder.', 'Your familiar fights for you. Keep it fed with victories.']), opts: [{ t: 'Thank you.', go: home }, BYE] } }, BYE] }; } },
    { t: 'What are the black thorns?', go: { say: ['Roots of the Gloam. They grow to the very roof of the cave.', 'No jump will clear them. Only a stilled heart withers them.'], opts: [{ t: 'Understood.', go: home }, BYE] } },
    BYE] });
  UI.converse(npc.name, { say: R.pick(['Ah. You again. Good.', 'Still carrying that light, I see.', 'Sit a moment, wanderer.']), opts: home().opts });
}
function villagerTalk(npc) {
  const home = () => ({ say: 'Anything else?', opts: [
    { t: 'How are you holding up?', go: { say: R.pick(npc.lines || ['We get by.']), opts: [{ t: 'Stay safe.', go: { say: 'And you, wanderer. And you.' } }, { t: 'Something else...', go: home }] } },
    { t: 'Heard any rumours?', go: () => ({ say: R.pick(RUMOURS), opts: [{ t: 'Interesting...', go: home }, BYE] }) },
    { t: 'Tell me about Lanternrest.', go: { say: ['Last lit village above the deep. Old Teodor keeps the shrine. The shops open once the road is safe.', 'Every house is open to you. Mind your boots.'], opts: [{ t: 'Thanks.', go: home }, BYE] } },
    BYE] });
  UI.converse(npc.name, { say: R.pick(['Oh! A wanderer.', 'Evening. Or is it morning? Hard to tell down here.', 'You look tired.']), opts: home().opts });
}
function shopTalk(npc, open) {
  const P = (UI.actor && UI.actor.char) || G.save, path = (CLASSES && CLASSES[P.cls] && CLASSES[P.cls].name) || 'wanderer';
  const advice = () => { const f = (typeof FIT !== 'undefined' && FIT[P.cls]) || {}; const bad = Object.keys(f); const good = (typeof FIT_GOOD !== 'undefined' && FIT_GOOD[P.cls]) || []; const g = good[0];
    return 'For a ' + path + '? ' + (g ? 'You want ' + (WEIGHT[g] ? WEIGHT[g].name : g) + ' - it suits you. ' : '') + (bad.length ? 'Steer clear of ' + bad.map(k => WEIGHT[k] ? WEIGHT[k].name : k).join(' and ') + '.' : 'Anything fits you. Lucky.'); };
  UI.converse(npc.name, { say: npc.role === 'armor' ? 'Steel, leather, cloth. What can I do for you?' : 'Tools, tonics, odds and ends. What do you need?', opts: [
    { t: 'Show me your wares.', act: open },
    ...(npc.role === 'armor' ? [{ t: 'What armour suits me?', go: () => ({ say: advice(), opts: [{ t: 'Show me your wares.', act: open }, BYE] }) }] : [{ t: 'What do you recommend?', go: { say: R.pick(['A rope never hurt anyone. Well. Almost never.', 'Bombs crack the weak walls. Some walls are hiding things.', 'Buy a tonic. Buy two. The deep does not care how brave you are.']), opts: [{ t: 'Show me your wares.', act: open }, BYE] } }]),
    { t: 'Heard any rumours?', go: () => ({ say: R.pick(RUMOURS), opts: [{ t: 'Show me your wares.', act: open }, BYE] }) },
    BYE] });
}
{ const N = ENT.npc.prototype, ni = N.interact; N.interact = function () {
  if (G.mode === 'lobby') return ni.apply(this, arguments);
  if (this.role === 'elder') return elderTalk(this);
  if (this.role === 'villager') return villagerTalk(this);
  if (this.role === 'tools' || this.role === 'armor') return shopTalk(this, () => ni.call(this));
  if (this.role === 'ferry') return UI.converse(this.name, { say: 'Where to, wanderer?', opts: [{ t: 'Take me somewhere.', act: () => ni.call(this) }, { t: 'Who are you?', go: { say: 'I row the dark between places. Do not ask how. I do not know either.', opts: [{ t: 'Take me somewhere.', act: () => ni.call(this) }, BYE] } }, BYE] });
  if (this.role === 'keeper') return UI.converse(this.name, { say: 'The ghosts are restless today. Come to see them?', opts: [{ t: 'Show me the familiars.', act: () => ni.call(this) }, { t: 'What are familiars?', go: { say: ['Ghosts of the dungeon masters. They chose to fight beside the living.', 'If one falls, it returns when you clear the dungeon.'], opts: [{ t: 'Show me the familiars.', act: () => ni.call(this) }, BYE] } }, BYE] });
  return ni.apply(this, arguments);
}; }
