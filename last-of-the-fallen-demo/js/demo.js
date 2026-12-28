// ===== Website demo: the first dungeon only =====
// Loaded last. The game starts as it always does (make your wanderer at the Threshold, then the Contest of
// Warriors), but the road from the contest leads straight into the first dungeon, The Mossy Undercroft,
// instead of to Lanternrest. Every way out of that dungeon is closed, and stilling its boss ends the demo.
'use strict';
const DEMO = {
  dungeon: 0, start: 'd0f0',
  steam: ['Last of the Fallen is coming to Steam on PC', 'on March 26, 2027.'],
  ok: id => id === 'creation' || id === 'tut' || /^d0(f\d+|b)$/.test(String(id)),
  endAt: 0, endT: 0, noteAt: -9999
};
{
  // ---- the road from the contest (or from the Threshold, once the contest is done) goes to the dungeon ----
  const intoDungeon = () => {
    G.save.checkpoint = { room: DEMO.start, at: 'start' };
    for (const p of G.players) if (!p.remote) { p.hp = p.maxHp(); p.downed = false; }
    G.trans = { id: DEMO.start, at: 'start', t: 0 }; G.demoIntro = true; saveGame();
  };
  finishContest = function (won) {
    G.save.tutDone = true; G.save.tutReplay = false; if (won) unlockAch('contest_win');
    intoDungeon();
  };
  const begin = G.beginStory;
  G.beginStory = function () {
    const r = begin.apply(this, arguments);
    if (G.trans && G.trans.id !== 'tut') intoDungeon(); // the contest still comes first for a new wanderer
    return r;
  };

  // ---- nowhere else to go ----
  const load = loadRoom;
  loadRoom = function (id, at) { // anything that tries to open another room (an old save, the travel map) lands at the dungeon gate
    if (!DEMO.ok(id)) { id = DEMO.start; at = 'start'; }
    return load.call(this, id, at);
  };
  const keepIn = () => { // step back from the edge you walked off
    const r = G.room; if (!r) return;
    for (const p of G.players) if (!p.remote) { p.x = Math.max(6, Math.min(r.w * TS - p.w - 6, p.x)); p.vx = 0; }
  };
  const closed = () => {
    if (G.save && G.save.cleared && G.save.cleared[DEMO.dungeon]) { endDemo(); return; }
    keepIn();
    if (G.frame - DEMO.noteAt < 30) return; DEMO.noteAt = G.frame;
    UI.talk(null, ['The way out of the Mossy Undercroft is closed in this demo. The only road is down.',
      'The villages, the wilds and the other nineteen dungeons are in the full game. ' + DEMO.steam.join(' ')]);
  };
  const go = G.go;
  G.go = function (id, at) { if (DEMO.ok(id)) return go.apply(this, arguments); closed(); };

  // ---- the title menu: no world map, no online play (the website has no game server) ----
  const items = Title.items;
  Title.items = function () { return items.call(this).filter(c => c !== 'Map' && c !== 'Online Co-op'); };
  const tDraw = Title.draw;
  Title.draw = function (ctx) {
    tDraw.apply(this, arguments);
    if (!this.sub && !UI.panel) drawText(ctx, 'DEMO  \u00B7  THE FIRST DUNGEON', Math.round(G.vw / 2), G.vh - 12, '#ffb347', { align: 'center', outline: OUTLINE });
  };

  const pause = PANELS.pause;
  PANELS.pause = function () {
    const pn = pause.apply(this, arguments), it = pn.items;
    pn.items = () => it().filter(x => x.label !== 'Host online co-op' && !/^Lantern Square/.test(x.label)).map(x => x.label === 'Skip the Contest'
      ? Object.assign({}, x, { desc: 'Leave the tutorial and go straight to the first dungeon.' }) : x);
    return pn;
  };

  // ---- the end of the demo ----
  function endDemo() {
    if (G.state === 'demoend') return;
    saveGame(); G.state = 'demoend'; DEMO.endT = 0; DEMO.endAt = 0; G.trans = null; UI.close && UI.panel && UI.close(); UI.talkBox = null;
    Audio2.play('ending');
  }
  DEMO.end = endDemo;
  const baseTick = tick;
  tick = function () {
    if (G.state === 'demoend') {
      Input.update(); DEMO.endT++;
      if (DEMO.endT > 120 && (Input.menu('confirm') || Input.menu('back'))) { Audio2.fx('select'); toTitle(); }
      Input.endFrame(); G.frame++; return;
    }
    if (G.state === 'play' && G.trans && G.trans.id && !DEMO.ok(G.trans.id) && G.trans.t < 16) { G.trans = null; G.fade = 0; closed(); }
    baseTick();
    if (G.state !== 'play') return;
    if (G.demoIntro && !G.trans && G.room && G.room.id === DEMO.start) {
      G.demoIntro = false;
      UI.talk(null, ['The road from the Contest leads down into the Mossy Undercroft, the first of twenty dungeons to go dark.',
        'Fight your way down through it, and still whatever waits at the bottom.']);
    }
    if (G.save && G.save.checkpoint && !DEMO.ok(G.save.checkpoint.room)) G.save.checkpoint = { room: DEMO.start, at: 'start' };
    // the boss is down: let its victory play out, then the demo's last page
    if (G.save && G.save.cleared && G.save.cleared[DEMO.dungeon] && G.room && G.room.dIndex === DEMO.dungeon) {
      if (!DEMO.endAt) DEMO.endAt = G.frame + 480;
      else if (G.frame >= DEMO.endAt && !UI.talkBox && !UI.panel) endDemo();
    }
  };
  const baseRender = render;
  render = function () {
    if (G.state !== 'demoend') return baseRender();
    const ctx = buf.x, t = DEMO.endT, a = Math.min(1, t / 60), cx = Math.round(G.vw / 2);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, G.vw, G.vh); titleLeaves(ctx, t);
    drawLogo(ctx, cx, Math.round(G.vh * 0.1), a);
    const y = Math.round(G.vh * 0.5);
    drawText(ctx, 'You have reached the end of the demo.', cx, y, '#ece2cc', { align: 'center', outline: OUTLINE, alpha: a });
    drawText(ctx, 'Thank you for playing.', cx, y + 14, C_TXT, { align: 'center', outline: OUTLINE, alpha: a });
    drawText(ctx, DEMO.steam[0], cx, y + 40, '#ffb347', { align: 'center', outline: OUTLINE, alpha: a });
    drawText(ctx, DEMO.steam[1], cx, y + 52, '#ffb347', { align: 'center', outline: OUTLINE, alpha: a });
    if (t > 120) drawText(ctx, 'Press Jump or Enter to return to the title', cx, G.vh - 18, C_DIM, { align: 'center', alpha: (Math.sin(t / 15) + 1) / 2 });
    screenX.drawImage(buf.c, 0, 0, G.vw * G.scale, G.vh * G.scale);
  };
  window.addEventListener('load', () => { document.title = 'Last of the Fallen: Demo'; });
}
