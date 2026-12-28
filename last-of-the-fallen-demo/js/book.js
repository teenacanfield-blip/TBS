// ===== The Enemy Book: every monster and boss you have seen, how it fights and how to beat it. The rest stay hidden as ??? =====
'use strict';
const BOOK_MONSTERS = [
  { k: 'mossling', name: 'Mossling', tag: 'Ground',
    atk: 'Creeps back and forth along a ledge and turns at the edge. It has no attack of its own: it only hurts you if you walk into it.',
    beat: 'The weakest thing in the deep. Two or three swings finish it. You can also hop over it, or bounce off it with a down strike.' },
  { k: 'sporefly', name: 'Sporefly', tag: 'Flying',
    atk: 'Drifts lazily until you come near, then floats straight at you, bobbing up and down. Touching it hurts.',
    beat: 'It is frail and slow. Wait for it to drift into your swing, or strike up at it as it comes down toward you.' },
  { k: 'shellback', name: 'Shellback', tag: 'Ground, armored',
    atk: 'Patrols slowly. If you stand level with it in front of its face, it stops, shakes, then charges across the floor very fast.',
    beat: 'When it stops and shakes, jump. If it rams a wall it is dazed for a moment: that is your chance. Hitting it from behind is safest.' },
  { k: 'thornling', name: 'Thornling', tag: 'Rooted',
    atk: 'Never moves. Every couple of seconds it lobs a thorn that arcs through the air toward you. Deeper down it throws three at once.',
    beat: 'Watch the arc and step out from under it, then rush in right after a throw. Up close it cannot run, so keep swinging.' },
  { k: 'wisp', name: 'Wisp', tag: 'Flying',
    atk: 'Hovers around one spot. When it can see you, it fires a slow glowing orb straight at you.',
    beat: 'The orbs are slow: step aside, or put a wall between you. It needs a few seconds between shots, so close in and strike up at it then.' },
  { k: 'husk', name: 'Husk', tag: 'Ground',
    atk: 'Shambles along. When you get close it crouches for a moment, then lunges forward with a long claw strike.',
    beat: 'The crouch is your warning: back off or jump over it. After the lunge it stands still to rest. Hit it hard then.' },
  { k: 'imp', name: 'Imp', tag: 'Ground, leaping',
    atk: 'Hops toward you in big leaps every second or so, trailing embers. It hurts on contact.',
    beat: 'Strike it as it lands, before the next hop. Or jump and down strike to bounce right off its head.' },
  { k: 'bat', name: 'Cave Bat', tag: 'Flying, fast',
    atk: 'Hangs near its roost until you come close, then swoops at you in a wavering line.',
    beat: 'Do not chase it. Stand your ground and swing when it reaches you. Strike up if it comes from above.' },
  { k: 'shade', name: 'Shade', tag: 'Flying, the most dangerous',
    atk: 'Vanishes in a puff of purple smoke and reappears right beside you, then slashes after a short pause. It hits harder than anything else outside a boss.',
    beat: 'When it vanishes, get ready: it shows up a few steps to your left or right. Dash or jump away from the slash, then hit it while it recovers.' }
];
// bosses share a few ways of fighting, one per body shape
const BOOK_STYLE = {
  bell: { atk: 'Swipes up close. Leaps and slams down, sending shockwaves along the floor both ways. Rolls into the walls and bounces. Rings out to bring rubble down from the ceiling.',
    beat: 'Jump the shockwaves. After a few wall bounces it gets dizzy: free hits. Stay out of swiping range, and keep moving when it rings.' },
  toad: { atk: 'Leaps at you and lands with shockwaves (twice in a row when hurt). Lashes a long tongue straight out. Spits slow bubbles that float up.',
    beat: 'Jump the shockwaves and jump over the tongue: it only goes sideways. Steer clear of bubbles. Hit it while it recovers after landing.' },
  moth: { atk: 'Flies high. Sheds drifting dust. Marks a line toward you, then dives along it. Throws a fan of feathers right at you.',
    beat: 'When the warning line shows, dash sideways out of it. After a dive it is low for a moment: strike then, or double jump and hit it in the air.' },
  regent: { atk: 'Flashes, then lunges fast and low. Raises a row of thorns along the floor toward you. Leaps up, marks your spot, then plunges down with shockwaves. When hurt, rains embers.',
    beat: 'Jump the moment it flashes. Walk out of the marked spot, then jump the shockwaves. Hit it while it recovers.' },
  lumen: { atk: 'Floats high. Fires a ring of orbs, then a stream aimed at you. Rises out of sight, marks a column, crashes down and throws orbs. Sends a wave along the floor (and a high one too when hurt).',
    beat: 'Slip through the gaps in the ring and keep moving through the stream. Leave the marked column. Jump the low wave, stay under the high one. Hit it after the crash, while it is low.' },
  demon: { atk: 'Claws burst up from the floor under you. Rings of fire, aimed streams, a dark wave along the floor, a scythe of claws sweeping the ground, fire rain and pillars. Its ECLIPSE puts out the lights: fire rings with one gap, claws, then the wave.',
    beat: 'The hardest fight in the game. Never stand still. Get high when it glides to one side for the scythe. In the ECLIPSE, find the gap in each ring. It takes more hits to stun, so save your heals and your super for the stun.' }
};
const BOOK_BOSS_STYLE = { bell: 'bell', golem: 'bell', rime: 'bell', toad: 'toad', spider: 'toad', moth: 'moth', crow: 'moth', regent: 'regent', stag: 'regent', scarecrow: 'regent', hag: 'lumen', demon: 'demon' };
const BOOK_ALL_BOSSES = 'Hits fill its gold stun bar. When it is STUNNED, strike for a SUPER attack.';
function bookBosses() {
  const L = []; for (let i = 0; i < 19; i++) { const D = DUNGEONS[i]; L.push({ k: 'd' + i, boss: true, kind: D.boss, i, name: D.bossName, tag: 'Boss of ' + D.name, sub: D.bossSub, region: BIOMES[biomeOf(i)].look }); }
  L.push({ k: 'demon', boss: true, kind: 'demon', i: 19, name: 'The Hunger Below', tag: 'Boss of the Abyss', sub: 'it ate the sun. it is still hungry.', region: 7 });
  return L;
}

// ---------- what you have seen: kept for the whole game, like achievements ----------
const Book = {
  d: null,
  load() { if (!this.d) { try { this.d = JSON.parse(store.getItem('gloam_book')) || {}; } catch (e) { this.d = {}; } } return this.d; },
  save() { store.setItem('gloam_book', JSON.stringify(this.d)); },
  seen(k) { return !!(this.load()[k] && this.load()[k].s); },
  page: 0,
  kills(k) { return (this.load()[k] && this.load()[k].n) || 0; },
  mark(k, name) { const d = this.load(); if (d[k] && d[k].s) return; d[k] = Object.assign(d[k] || {}, { s: 1 }); this.save(); if (G.state === 'play') UI.toast('New Enemy Book entry: ' + name); },
  kill(k) { const d = this.load(); d[k] = Object.assign(d[k] || { s: 1 }, { s: 1 }); d[k].n = (d[k].n || 0) + 1; this.save(); },
  count() { return BOOK_MONSTERS.filter(m => this.seen(m.k)).length + bookBosses().filter(b => this.seen(b.k)).length; }
};
function bookKey(e) { return e.isBoss ? (e.kind === 'demon' ? 'demon' : 'd' + e.tier) : e.kind; }
function bookName(e) { if (!e.isBoss) { const m = BOOK_MONSTERS.find(q => q.k === e.kind); return m ? m.name : e.kind; } return e.kind === 'demon' ? 'The Hunger Below' : (DUNGEONS[e.tier] || {}).bossName; }
function bookWatch() { // a monster counts as seen once it is on screen, or close to any player
  if (G.state !== 'play' || !G.room || G.frame % 15) return;
  for (const e of G.enemies) { if (e.dead || e.isPart || (e.isBoss && e.st === 'intro' && e.t < 30)) continue; const k = bookKey(e); if (Book.seen(k) || (!e.isBoss && !BOOK_MONSTERS.some(m => m.k === k))) continue;
    const onScreen = e.cx > G.cam.x && e.cx < G.cam.x + G.vw && e.cy > G.cam.y && e.cy < G.cam.y + G.vh, near = G.players.some(p => !p.remote && dist(p.cx, p.cy, e.cx, e.cy) < 200);
    if (onScreen || near) Book.mark(k, bookName(e)); }
}
{ const o = gameUpdate; gameUpdate = function () { const r = o.apply(this, arguments); bookWatch(); return r; }; }
{ const o = killEnemy; killEnemy = function (e) { if (e && !e.isBoss && BOOK_MONSTERS.some(m => m.k === e.kind)) Book.kill(e.kind); return o.apply(this, arguments); }; }
{ const o = G.onBossDefeated; G.onBossDefeated = function (b) { if (b) Book.kill(bookKey(b)); return o.apply(this, arguments); }; }

// ---------- pictures: the real sprite once seen, a dark shape until then ----------
const bookArtCache = new Map();
function bookArt(en, f) {
  let c;
  if (en.boss) { const a = bossPose(en.kind, en.region, 0, 1); c = a && a.c; }
  else { const reg = BIOMES[Math.max(0, BIOME_ROSTER.findIndex(r => r.includes(en.k)))].look;
    if (typeof EN3 !== 'undefined' && EN3[en.k]) { const key = 'en3:' + en.k + ':' + (f % EN3[en.k].n); c = bookArtCache.get(key); if (!c) { const g = EN3[en.k].draw({ pal: REGIONS[reg] || REGIONS[0], f: f % EN3[en.k].n, a: 0, region: reg }); if (!EN3[en.k].native) BA3.finish(g); c = g.outline(OUTLINE).toCanvas(); bookArtCache.set(key, c); } } // the same art the game draws
    else { const s = enemySprites(en.k, reg); c = s[f % s.length].c; } }
  return c;
}
function bookShadow(en) {
  const key = en.k; let s = bookArtCache.get(key); if (s) return s;
  const src = bookArt(en, 0); if (!src) return null; s = document.createElement('canvas'); s.width = src.width; s.height = src.height;
  const x = s.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#16121c'; x.fillRect(0, 0, s.width, s.height);
  bookArtCache.set(key, s); return s;
}
function bookPic(ctx, en, seen, x, y, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#3a3020'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
  const img = seen ? bookArt(en, Math.floor(G.frame / 10)) : bookShadow(en); if (!img) return;
  const k = Math.min((w - 6) / img.width, (h - 6) / img.height, en.boss ? 1 : 3), dw = Math.round(img.width * k), dh = Math.round(img.height * k);
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(img, Math.round(x + (w - dw) / 2), Math.round(y + (h - dh) / 2), dw, dh); ctx.imageSmoothingEnabled = sm;
  if (!seen) drawText(ctx, '?', x + w / 2, y + h / 2 - 6, '#6a6070', { align: 'center', scale: 2, outline: OUTLINE });
}

PANELS.enemyBook = (o = {}) => {
  const entries = [...BOOK_MONSTERS.map(m => Object.assign({ boss: false }, m)), ...bookBosses()], total = entries.length;
  return {
    title: 'Enemy Book', w: 470, h: 250, listFrac: 0.4, rowH: 11,
    subtitle: () => 'Found ' + Book.count() + ' of ' + total + '   (monsters and bosses you have seen)',
    items: () => [...entries.map((en, n) => { const s = Book.seen(en.k), kc = Book.kills(en.k);
      const listW = Math.round(Math.min(470, G.vw - 16) * 0.4), val = s ? '' : (n < BOOK_MONSTERS.length ? '' : 'boss'), room = listW - 20 - (val ? textWidth(val) + 8 : 4);
      let label = s ? en.name : '???'; if (textWidth(label) > room) { while (label.length > 3 && textWidth(label + '..') > room) label = label.slice(0, -1); label = label.trimEnd() + '..'; }
      return { en, label, left: s ? () => { Book.page = 0; } : null, right: s ? () => { Book.page = 1; } : null, lcol: s ? (en.boss ? '#ffb070' : undefined) : C_DIM, value: val ? () => val : null, vcol: s ? C_GOOD : C_DIM, act: () => { } }; }),
      { label: 'Back', act: () => o.back ? o.back() : UI.close() }],
    side: (ctx, x, y, w, h, it) => {
      if (!it || !it.en) { wrapText('Every monster and boss you meet is written in here, with how it fights and how to beat it. The ones you have not met yet stay hidden.', w).forEach((l, i) => drawText(ctx, l, x, y + i * 10, C_DIM)); return; }
      const en = it.en, s = Book.seen(en.k), pw = 76, ph = 58; bookPic(ctx, en, s, x, y, pw, ph);
      const tx = x + pw + 8, tw = w - pw - 8;
      if (!s) { drawText(ctx, '???', tx, y + 2, C_HI, { scale: 2, outline: OUTLINE }); wrapText(en.boss ? 'A boss you have not faced yet. It waits at the bottom of a dungeon.' : 'A monster you have not seen yet. Keep exploring the deep.', tw).forEach((l, i) => drawText(ctx, l, tx, y + 22 + i * 10, C_DIM)); return; }
      wrapText(en.name, tw).slice(0, 2).forEach((l, i) => drawText(ctx, l, tx, y + 1 + i * 10, en.boss ? '#ffb070' : C_HI, { outline: OUTLINE }));
      const nl = Math.min(2, wrapText(en.name, tw).length); wrapText(en.tag, tw).slice(0, nl > 1 ? 2 : 3).forEach((l, i) => drawText(ctx, l, tx, y + 3 + nl * 10 + i * 9, C_DIM));
      drawText(ctx, 'Defeated: ' + Book.kills(en.k), tx, y + ph - 9, C_GOOD);
      const info = en.boss ? (en.sub ? '"' + en.sub + '"' : '') : 'Found in: ' + BIOME_ROSTER.map((r, i) => r.includes(en.k) ? BIOMES[i].name : null).filter(Boolean).join(', ');
      const bxb = en.boss && typeof BX_BOOK !== 'undefined' ? BX_BOOK[en.i] : null, st = en.boss ? (bxb || BOOK_STYLE[BOOK_BOSS_STYLE[en.kind] || 'bell']) : en, out = [];
      if (Book.page === 0) { if (info) out.push(...wrapText(info, w).map(l => [l, '#a89cc0']), ['', null]); out.push(['HOW IT ATTACKS', '#ff9a7a'], ...wrapText(st.atk, w).map(l => [l, C_TXT])); }
      else { out.push(['HOW TO BEAT IT', '#9ae0a0'], ...wrapText(st.beat, w).map(l => [l, C_TXT])); if (en.boss && en.kind !== 'demon' && !bxb) out.push(['', null], ...wrapText(BOOK_ALL_BOSSES, w).map(l => [l, C_DIM])); }
      let yy = y + ph + 5; const maxY = y + h - 10; for (const [l, c] of out) { if (yy > maxY - 8) break; if (c) drawText(ctx, l, x, yy, c); yy += l ? 9 : 4; }
      // which page you are on: left and right flip between them
      const tabs = [['Attacks', 0], ['How to beat', 1]]; let bx = x;
      drawText(ctx, '\u2190', bx, y + h - 8, C_DIM); bx += 10;
      for (const [t, i] of tabs) { const on = Book.page === i; drawText(ctx, t, bx, y + h - 8, on ? '#ffe8a0' : C_DIM); if (on) { ctx.fillStyle = '#ffe8a0'; ctx.fillRect(bx, y + h + 1, textWidth(t), 1); } bx += textWidth(t) + 10; }
      drawText(ctx, '\u2192', bx, y + h - 8, C_DIM);
    },
    onBack: o.back
  };
};
