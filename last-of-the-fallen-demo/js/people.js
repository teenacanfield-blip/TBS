// ===== Everyone in Lanternrest talks like themselves: their own hello, their own question to ask them,
//       and their own view of how the town is doing. Plus Mabel, whose big brother lost his game controller out in the wilds. =====
'use strict';

// hi: how they greet you.  ask: [what you can ask them, what they answer].  town: their own answer to "How is the town doing?"
const CHAR_TALK = {
  'Mother Ilsa': { hi: 'Come in, child, come in. Sit by the fire a while.', ask: ['Tell me about Teodor.', ['He was a lamplighter once. The best of them.', 'Now he guards the shrine and pretends he is not lonely. Visit him, would you?']], town: 'From my window I hear hammers every day now. It is a good sound. A living sound.' },
  'Hanne the Weaver': { hi: 'Mind the loom! It bites. Not really. Mostly.', ask: ['What are you weaving?', ['A banner for the town square. It will have a lantern on it, and a bear.', 'Why a bear? I like bears. That is why.']], town: 'More houses means more windows, and more windows means more curtains. Business is wonderful!',
    lines: ['Ilka says her curtains are better than mine. They are not.', 'Wool is scarce down here, so I weave moss. It is warmer than it sounds.', 'The lanterns burn steadier since you came.'] },
  'Greta the Chandler': { hi: 'Mind the wax on the floor. Everything in here is a little bit sticky.', ask: ['Do you make all the candles?', ['Every one. Short ones, tall ones, ones that smell like pine.', 'My favourite smells like fresh bread. People keep trying to eat it.']], town: 'Every new house needs candles. I have not slept in a week. I have never been happier.' },
  'Old Fenwick': { hi: 'Eh? Speak up, young one. The lake took half my hearing too.', ask: ['What was in the lake?', ['Something with more eyes than sense. I caught it once.', 'It looked at me. I let it go. We have an understanding.']], town: 'In my day this street was four houses and a goat. I miss the goat.' },
  'Posy': { hi: 'Hi! Hi! Do you want to see my rock? It is a very good rock.', ask: ['Show me your rock.', ['Here! It is round on one side and pointy on the other side.', 'I named it Sir Pebble. He is a knight.']], town: 'There are SO many people now. I get a new best friend every day!' },
  'Marten the Cooper': { hi: 'Careful, that one is still drying. The barrel, not me.', ask: ['Why barrels?', ['My father made barrels, and his mother before him.', 'Somebody has to keep the pickles safe.']], town: 'Bettany wants twelve more barrels by spring. I want a nap. We will see who wins.' },
  'Sister Agathe': { hi: 'Peace to you, wanderer. Are you hurt? Let me have a look at you.', ask: ['How do you heal people?', ['Clean water, warm soup, honest herbs.', 'And a lot of sitting with people so they are not afraid.']], town: 'Fewer sick and more babies this year. I will take that trade every time.' },
  'Dunmore the Mason': { hi: 'Do not lean on that wall, it is new. Lean on that one. It is old and has given up.', ask: ['How do you build a straight wall?', ['String, patience, and an apprentice who is not allowed near the string.']], town: 'When this is a city they will name a road after me. Dunmore Road. It has a ring to it.' },
  'Ilka the Seamstress': { hi: 'Stand still! Your hem is crooked and it is hurting my eyes.', ask: ['Can you mend anything?', ['Anything but a broken heart.', 'For that, see Bettany. She has ale.']], town: 'Forty curtains this month. Hanne says she made fifty. Hanne is a liar.' },
  'Rook': { hi: 'Hm. Another one heading down into the dark. Sit a moment first.', ask: ['What happened to your fingers?', ['A door with teeth.', 'Always poke a door with a stick before you open it. Learn from my mistakes.']], town: 'Too many people around now. I like it more than I let on.' },
  'Bettany the Brewer': { hi: 'You look thirsty. Everybody looks thirsty. That is good for business.', ask: ['What is your best brew?', ['Glowcap cider. It glows a little.', 'Do not drink it before bed. You will see your own ears.']], town: 'A tavern! That is what this town needs. And I know just the brewer.' },
  'Corwin the Clockmaker': { hi: 'Tick, tock, hello! You are three minutes early. Or late. One of those.', ask: ['How does your clock work?', ['Springs, gears, a pendulum, and one very patient cricket who keeps the beat.', 'Do not tell the cricket I told you.']], town: 'A real city needs a clock tower. I have the clock. Now I just need the tower. And the city.',
    lines: ['A city needs a clock. I am building one. It is mostly springs so far.', 'The sun comes up, the sun goes down, and my clock tells you exactly when. Mostly exactly.'] },
  'Nell the Herbalist': { hi: 'Oh, mind the seedlings! Step on the stones, please.', ask: ['What does glowcap do?', ['A pinch helps a cough. A handful makes you hear colours.', 'Do not eat a handful.']], town: 'More gardens every week. Soon the whole street will smell like mint.' },
  'Jory': { hi: 'Are you a real adventurer? Do you have a sword? Can I hold it? Please?', ask: ['Want to race?', ['Ready... set... I already started! Ha! I win again!']], town: 'Mabel\'s brother Finn says he is the best at games. I am better. At running.' },
  'Oswin the Lamplighter': { hi: 'Evening, friend. Or morning. A lamplighter loses track.', ask: ['Do the lamps really have names?', ['Of course. That one is Agnes. That one is Little Tom.', 'The crooked one by the well is Gerald. Nobody likes Gerald.']], town: 'More streets, more lamps. More lamps, more names. I am running out of names.' },
  'Wren the Baker': { hi: 'Smell that? Fresh-ish bread. Come closer, it is warm!', ask: ['What do you bake?', ['Mushroom loaves, moss muffins, and on very good days, a honey cake.', 'Today is not a very good day. Muffin?']], town: 'I sell out every morning now. I have had to hire a second rolling pin.' },
  'Guard Halvard': { hi: 'Halt! State your business. ...Oh, it is you. Carry on.', ask: ['Has anything tried to get in?', ['A very determined goose, last week.', 'I won. Narrowly.']], town: 'More folk means more to guard. I have asked for a second guard. Or a bigger goose-proof fence.' },
  'Tobin the Carter': { hi: 'Whoa there, mind the wheels! They are new and they are proud.', ask: ['Where does your cart go?', ['East along the old road, to the villages past the wilds.', 'Lamp oil out, pickles back. Marten is very particular about his pickles.']], town: 'Lanternrest is trading again. Carts on the road. I never thought I would see it.' },
  'Little Mira': { hi: 'Are you the one who fights the monsters? You do not LOOK scary.', ask: ['What do you want to be when you grow up?', ['A dragon. Or a baker like Wren.', 'A dragon who bakes. That is the best one.']], town: 'Grandma says the town is BIG again. I think it is just right.' },
  'Councillor Abel': { hi: 'Ah, our champion. The council recognises you. Formally.', ask: ['What does the council do?', ['We argue about lamps, roads and whose goose that was.', 'Mostly about the goose.']], town: 'We are drafting a charter. Lanternrest may be a city by next winter, if the goose matter is settled.' },
  'Ellery the Bard': { hi: 'A hero! Stand right there, I need a rhyme for your face.', ask: ['How is the song about me?', ['It is coming along. I have rhymed "lantern" with "lantern" four times.', 'That is called style.']], town: 'A town needs music. A city needs louder music. I am working on louder.' }
};

// the way every villager conversation goes now
function charTalk(npc) {
  const T = CHAR_TALK[npc.name]; if (!T) return false;
  const lines = T.lines || npc.lines || ['We get by.'];
  const growth = () => { const t = typeof townTier === 'function' ? townTier() : 0; return 'Lanternrest is a ' + TOWN[t].name.toLowerCase() + ' now.' + (t < 4 ? ' Free more champions in the dungeons and more folk will come.' : ''); };
  const home = () => ({ say: 'Anything else?', opts: menu() });
  const menu = () => [
    { t: 'How are you?', go: () => ({ say: R.pick(lines), opts: menu() }) },
    { t: T.ask[0], go: () => ({ say: T.ask[1], opts: menu() }) },
    { t: 'How is the town doing?', go: () => ({ say: [T.town, growth()], opts: menu() }) },
    BYE];
  UI.converse(npc.name, { say: T.hi, opts: menu() });
  return true;
}
{ const o = townTalk; townTalk = function (npc) { if (charTalk(npc)) return; return o.apply(this, arguments); }; }
{ const o = villagerTalk; villagerTalk = function (npc) { if (npc.name === 'Mabel') return mabelTalk(npc); if (charTalk(npc)) return; return o.apply(this, arguments); }; }

// the plain "Villager" by the east end of the square gets a name and a life: Hanne the Weaver
// and Mabel stands by the gate to Hearth Lane
{ const o = buildVillage; buildVillage = function () {
  const r = o.apply(this, arguments);
  if (r && r.id === 'v0') {
    for (const e of r.ents) if (e.type === 'npc' && e.name === 'Villager') { e.name = 'Hanne the Weaver'; e.lines = CHAR_TALK['Hanne the Weaver'].lines; }
    if (!r.ents.some(e => e.name === 'Mabel')) { const ty = (r.markers.lane ? Math.round(r.markers.lane.y / TS) : 19) - 1; r.ents.push({ type: 'npc', tx: MABEL_TX, ty, x: MABEL_TX * TS, y: ty * TS, role: 'villager', name: 'Mabel', kid: true, range: 2,
      look: { pack: 'pilgrim', cloak: 10, trim: 5, eye: 3, lantern: 0, light: 2 } }); }
  }
  return r;
}; }
const MABEL_TX = 27;

// ---------- Mabel and her brother Finn's lost controller ----------
const ctrlState = () => (G.save && G.save.flags && G.save.flags.ctrl) || null; // null, 'asked', 'found', 'done'
const setCtrl = v => { G.save.flags = G.save.flags || {}; G.save.flags.ctrl = v; };
const ctrlFound = () => ctrlState() === 'found' || ctrlState() === 'done';
function mabelTalk(npc) {
  const st = ctrlState();
  if (st === 'done') return UI.converse('Mabel', { say: R.pick([['Finn plays his game every single day now.', 'He let me have a turn! I lost. But I lost REALLY well.'], ['Thank you for going all the way out into the wilds!', 'Finn says you are the coolest grown-up in Lanternrest.'], ['I am going to be an adventurer too when I am bigger. I will bring snacks.']]), opts: [BYE] });
  if (st === 'found') return UI.converse('Mabel', { say: ['Is that... IS THAT FINN\'S CONTROLLER?!', 'The grey one with the red button and the blue button! You found it!'], opts: [
    { t: 'Here you go. Found it out in the wilds.', go: () => {
      setCtrl('done'); const c = (UI.actor && UI.actor.char) || G.save; c.glimmer = (c.glimmer || 0) + 300; Audio2.fx('levelup'); UI.toast('+300 glimmer'); saveGame(true);
      return { say: ['FINN! FINN! COME LOOK!', '*a boy runs out, grabs the controller and hugs it*', 'Finn says thank you. He is crying a little. Do not tell him I told you.', 'Here, this is all of our saved-up glimmer. Three hundred! You earned it.'], opts: [BYE] }; } }] });
  if (st === 'asked') return UI.converse('Mabel', { say: ['Did you find Finn\'s controller yet?', 'It is grey, with a red button and a blue button. He misses it so much.'], opts: [
    { t: 'Where did it land again?', go: { say: ['Out in the wilds, just past the village. The very first stretch, out the gate.', 'Finn says it is lying on the ground somewhere. Look for something small and grey.'], opts: [BYE] } },
    { t: 'Still looking.', go: { say: 'Okay. Hurry, please! He keeps playing pretend with a potato. It is very sad.' } }] });
  UI.converse('Mabel', { say: ['Excuse me... are you an adventurer?', 'My big brother Finn lost his video game controller. He was playing on the roof and he threw it up in the air when he won, and it flew right over the village wall and out into the WILDS.', 'He cries about it every night. Can you help?'], opts: [
    { t: 'I will get it back for him.', go: () => { setCtrl('asked'); return { say: ['Really?! Thank you thank you thank you!', 'It landed in the wilds just past the village, the very first stretch out the gate.', 'Mother will not let us go out there. There are monsters!', 'It is grey with a red button and a blue button. You cannot miss it.'], opts: [BYE] }; } },
    { t: 'All the way over the wall?', go: { say: ['Really really. It went WHOOSH.', 'Finn says it landed in the wilds just past the village, out the gate.'], opts: [{ t: 'I will get it back for him.', go: () => { setCtrl('asked'); return { say: ['Thank you! It is grey with a red button and a blue button!'], opts: [BYE] }; } }, BYE] } },
    { t: 'Maybe later.', go: { say: 'Okay... I will wait here. Right here. By the gate.' } }] });
}

// the controller itself, lying in the grass out in the first stretch of the wilds
ENT.gamepad = class extends Ent {
  init() { this.interactable = !ctrlFound(); this.prompt = 'Pick up the controller'; this.w = 16; this.h = 10; this.y += 6; }
  update() { this.t = (this.t || 0) + 1; this.interactable = !ctrlFound(); }
  interact() {
    if (ctrlFound()) return; setCtrl('found'); Audio2.fx('select'); FX.burst(this.cx, this.cy, '#ffffff', 14, { up: true }); saveGame(true);
    UI.talk(null, ['A little grey video game controller, with a red button and a blue button.', 'It is a bit muddy, but it still clicks. This must be Finn\'s!', 'Take it back to Mabel by the gate to Hearth Lane.']);
  }
  light() { return ctrlFound() ? null : { r: 24, color: '#ffffff', a: 0.35 }; }
  draw(ctx, cx, cy) {
    if (ctrlFound()) return; const X = Math.round(this.x - cx), Y = Math.round(this.y - cy), t = this.t || 0, P = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(X + a, Y + b, w, h); };
    P(OUTLINE, 0, 1, 16, 8); P(OUTLINE, 1, 0, 14, 10); P('#7a7c84', 1, 1, 14, 8); P('#9a9ca4', 1, 1, 14, 1); P('#5a5c64', 2, 8, 4, 1); P('#5a5c64', 10, 8, 4, 1); // the body and its grips
    P('#2a2c34', 3, 4, 3, 1); P('#2a2c34', 4, 3, 1, 3); // the cross pad
    P('#e83838', 10, 3, 2, 2); P('#3870e8', 12, 5, 2, 2); // the red button and the blue button
    P('#d8dae0', 7, 5, 2, 1);
    if (t % 60 < 10) P('#ffffff', 14 - (t % 60 >> 2), -2, 1, 1);
  }
};
const CTRL_ROOM = 'w0';
function placeCtrl(r) { // on open ground near the middle of the first wilds
  const at = (x, y) => (x < 0 || y < 0 || x >= r.w || y >= r.h) ? T_SOLID : r.tiles[y * r.w + x], mid = r.w >> 1;
  for (let dx = 0; dx < r.w; dx++) for (const x of [mid + dx, mid - dx]) for (let y = 2; y < r.h - 1; y++)
    if (at(x, y) === T_AIR && at(x + 1, y) === T_AIR && at(x, y - 1) === T_AIR && (at(x, y + 1) === T_SOLID || at(x, y + 1) === T_ONEWAY) && (at(x + 1, y + 1) === T_SOLID || at(x + 1, y + 1) === T_ONEWAY)) return { tx: x, ty: y };
  return null;
}
{ const o = getRoom; getRoom = function (id) { const r = o.apply(this, arguments);
  if (id === CTRL_ROOM && r && !r._ctrl) { r._ctrl = true; const s = placeCtrl(r); if (s) r.ents.push({ type: 'gamepad', tx: s.tx, ty: s.ty, x: s.tx * TS, y: s.ty * TS }); }
  return r; }; }

// the market stall used to sit right under the Hearth Lane arch: it now stands on the left side of Pip's Sundries, with Wren the Baker at it
const STALL_TX = 15;
{ const o = getRoom; getRoom = function (id) {
  const r = o.apply(this, arguments);
  if (id === 'v0' && r && !r._stallMoved) {
    for (const e of r.ents) {
      if (e.type === 'structure' && e.kind === 'stall') { e.tx = STALL_TX; e.x = STALL_TX * TS; }
      if (e.name === 'Wren the Baker') { e.tx = STALL_TX + 1; e.x = (STALL_TX + 1) * TS; }
      if (e.name === 'Ferrywarden') { e.tx = 12; e.x = 12 * TS; } // a step aside to make room for the stall
    }
    if (r._tier !== undefined) r._stallMoved = true;
  }
  return r;
}; }

// ---------- no more encounters: the spirit, the thief, the altar, the well, the fallen lamplighter, the cache and the gilded foe are gone ----------
addEncounters = function () { };

// ---------- leaving a boss room picks up everything the guardian left behind ----------
function sweepBossRoom() {
  const r = G.room; if (!r || r.kind !== 'boss') return;
  const ps = G.players.filter(p => !p.remote && !p.downed); if (!ps.length) return;
  let armor = 0, glim = 0, left = 0;
  for (const d of Drops.list(r.id).slice()) {
    if (d.pending) continue;
    const order = d.owner === null ? ps : [ps.find(p => p.idx === d.owner) || ps[0]];
    const who = order.find(p => !p.char.bag || bagUsed(p.char) < BAG_SIZE);
    if (who && giveGear(who, d.g, true) !== false) { Drops.remove(d.id); if (Net.connected) Net.send({ k: 'take', id: d.id }); armor++; } else left++;
  }
  for (const k of G.pickups) if (!k.dead) { if (k.kind !== 'heart') glim += k.value || 0; k.collect(ps[0]); }
  if (armor || glim) UI.toast('Picked up everything the guardian left: ' + [armor ? armor + ' armor' : '', glim ? glim + ' glimmer' : ''].filter(Boolean).join(' and ') + '.');
  if (left) setTimeout(() => UI.toast('Your bag is full. ' + left + ' piece' + (left > 1 ? 's were' : ' was') + ' left in the boss room.'), 1500);
}
{ const o = loadRoom; loadRoom = function (id) { if (G.room && G.room.kind === 'boss' && G.room.id !== id) try { sweepBossRoom(); } catch (e) { console.warn(e); } return o.apply(this, arguments); }; }
