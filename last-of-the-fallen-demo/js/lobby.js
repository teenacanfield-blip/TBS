// ===== Lantern Square: a small online meeting place (up to 10 wanderers) with quick chat, trading and dropped gifts =====
'use strict';
const LOBBY_MAX = 10;
// chat is limited to these phrases, so nobody can type anything nasty to a 12-year-old
const PHRASES = ['Hello!', 'Hi there!', 'Want to trade?', 'Nice armor!', 'Thank you!', 'Good luck!', 'Follow me!', 'Wait for me!', 'Yes', 'No', 'Maybe later', 'Over here!',
  'Dropping a gift for you', 'Free loot on the ground!', 'Which dungeon are you on?', 'Got any Legendary armor?', 'Looking for plate', 'Looking for cloth', 'Looking for leather', 'Goodbye!',
  'Well played!', 'Haha!', 'Sorry!', 'Let\'s go!'];

function buildLobby() {
  const W = 66, H = 18, base = 14, b = new Builder(W, H);
  b.fill(1, 2, W - 2, base - 2, T_AIR);
  for (const [x, y, w] of [[8, 10, 7], [27, 8, 12], [51, 10, 7]]) b.fill(x, y, w, 1, T_ONEWAY);
  b.marker('start', 33, base - 1);
  b.ent('structure', 33, base - 1, { kind: 'bigtree', variant: 7, behind: true });
  for (const lx of [4, 16, 24, 42, 50, 62]) b.ent('structure', lx, base - 1, { kind: 'lamppost', behind: true });
  b.ent('sign', 20, base - 1, { text: 'Lantern Square. Wanderers from other worlds meet here. Walk up to someone and press Up to trade or wave. The Map button opens quick chat.' });
  return finishRoom(b, { id: 'lobby', kind: 'lobby', style: 'rock', region: 0, name: 'Lantern Square', sub: 'where wanderers meet', song: 'village', ambient: 0.9 });
}
{ const o = getRoom; getRoom = function (id) { if (id === 'lobby') { let r = roomCache.get(id); if (!r) { r = buildLobby(); roomCache.set(id, r); } return r; } return o(id); }; }

const Lobby = {
  on: false, ws: null, id: null, n: 0, peers: new Map(), back: null, log: [], bubbles: {}, sendT: 0,
  me() { return G.players.find(p => !p.remote); },
  enter() {
    if (Net.mode !== 'off' || UI.locals().length > 1) { UI.toast('Lantern Square is for one player on this screen, outside online co-op.'); return; }
    if (location.protocol === 'file:' || location.protocol === 'about:') { this.noServer(); return; }
    const p = this.me(); this.back = { room: G.room.id, x: p.x + p.w / 2, y: p.y + p.h };
    try { this.ws = new WebSocket(Net.url()); } catch (e) { this.noServer(); return; }
    UI.toast('Walking to Lantern Square...');
    this.ws.onopen = () => { const c = p.char; this.send({ t: 'lobby-join', name: c.name, look: c.look, lvl: c.level, cls: c.cls }); };
    this.ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } this.onMsg(m); };
    this.ws.onerror = () => { if (!this.on) this.noServer(); };
    this.ws.onclose = () => { if (this.on) { UI.banner('Lost the connection', 'You walk back from Lantern Square.'); this.leave(true); } this.ws = null; };
  },
  noServer() { UI.talk(null, ['Lantern Square needs the game server, which this page does not have.', 'On your PC, run \'Play Last of the Fallen.bat\' and play from http://localhost:7777. Friends join from the address the server window shows.']); },
  send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  sendTo(id, d) { this.send({ t: 'lobby-to', to: id, d }); },
  addPeer(info) {
    const ch = Object.assign(newSave(0), { name: String(info.name).slice(0, 14), look: Object.assign({}, DEFAULT_LOOK, info.look || {}), level: info.lvl | 0 || 1, cls: CLASSES[info.cls] ? info.cls : 'wayfarer' });
    if (!PACKS[ch.look.pack]) ch.look.pack = 'wanderer';
    const pl = new Player(1, ch); pl.remote = true; pl.lobbyPeer = true; pl.hp = 1;
    const q = { id: info.id, name: ch.name, lvl: ch.level, pl }; if (info.p) this.applyPos(q, info.p); this.peers.set(info.id, q); return q;
  },
  applyPos(q, a) { if (!Array.isArray(a)) return; q.pl.applySnapshot({ x: +a[0] || 0, y: +a[1] || 0, f: a[2] < 0 ? -1 : 1, a: String(a[3] || 'idle').slice(0, 10), af: a[4] | 0, hp: 1, mh: 1, at: 0, ad: 'side', d: 0, inv: 0, g: 0, fam: null }); },
  onMsg(m) {
    switch (m.t) {
      case 'lobby-welcome':
        this.on = true; this.id = m.id; this.n = m.n; this.peers.clear(); this.log = []; G.mode = 'lobby';
        for (const info of m.peers || []) this.addPeer(info);
        G.dropsBy = G.dropsBy || {}; G.dropsBy.lobby = [];
        for (const it of m.items || []) this.addItem(it);
        G.go('lobby', 'start'); setTimeout(() => UI.toast('Welcome to Lantern Square #' + this.n + '. ' + (this.peers.size + 1) + ' of ' + LOBBY_MAX + ' wanderers here.'), 1400); break;
      case 'lobby-full': UI.talk(null, ['Lantern Square is too crowded right now.', 'Try again in a moment.']); this.close(); break;
      case 'lobby-add': { const q = this.addPeer(m.p); this.say(q.name + ' arrived.', C_DIM); break; }
      case 'lobby-del': { const q = this.peers.get(m.id); if (q) { this.peers.delete(m.id); this.say(q.name + ' left.', C_DIM); if (RTrade.s && RTrade.s.via === 'lobby' && RTrade.s.peer.id === m.id) RTrade.close(q.name + ' left the square.'); } break; }
      case 'lobby-pos': { const q = this.peers.get(m.id); if (q) this.applyPos(q, m.p); break; }
      case 'lobby-chat': { const q = this.peers.get(m.id), txt = PHRASES[m.i | 0]; if (q && txt) { this.bubbles[m.id] = { text: txt, t: 240 }; this.say(q.name + ': ' + txt, C_TXT); } break; }
      case 'lobby-item': this.addItem(m.it); break;
      case 'lobby-gone': Drops.remove(String(m.id)); break;
      case 'lobby-got': { const d = Drops.list('lobby').find(q => q.id === m.it.id), p = (d && d.taker) || this.me(), g = cleanGear(m.it.g); Drops.remove(String(m.it.id)); if (g && p && !giveGear(p, g)) this.send({ t: 'lobby-drop', g, x: Math.round(p.cx), y: Math.round(p.y + p.h) }); break; }
      case 'lobby-miss': { const d = Drops.list('lobby').find(q => q.id === m.id); if (d) d.pending = false; break; }
      case 'lobby-from': { const q = this.peers.get(m.from); if (q && m.d && m.d.k === 'trade') RTrade.onMsg(m.d.d || {}, 'lobby', q); break; }
      case 'error': UI.talk(null, [String(m.msg || 'The server said no.').slice(0, 120)]); break;
    }
  },
  addItem(it) { const g = cleanGear(it && it.g); if (!g) return; Drops.spawn(g, +it.x || 0, (+it.y || 0) - 4, null, { id: String(it.id), room: 'lobby', vx: 0, vy: -2, dropper: it.by === this.id ? this.me().idx : undefined, lock: it.by === this.id ? 150 : 0 }); },
  say(text, col) { this.log.push({ text, col, t: 600 }); if (this.log.length > 5) this.log.shift(); },
  chat(i) { this.send({ t: 'lobby-chat', i }); this.bubbles[this.id] = { text: PHRASES[i], t: 240 }; this.say(this.me().char.name + ': ' + PHRASES[i], C_HI); },
  nearby(p, r) { return [...this.peers.values()].filter(q => Math.abs(q.pl.cx - p.cx) < r && Math.abs(q.pl.cy - p.cy) < r).sort((a, b) => Math.abs(a.pl.cx - p.cx) - Math.abs(b.pl.cx - p.cx)); },
  update() {
    if (!this.on) return;
    for (const k in this.bubbles) if (--this.bubbles[k].t <= 0) delete this.bubbles[k];
    for (const l of this.log) l.t--; this.log = this.log.filter(l => l.t > 0);
    for (const q of this.peers.values()) q.pl.at++;
    const p = this.me(); if (!p || !G.room || G.room.id !== 'lobby') return;
    if (++this.sendT % 6 === 0) this.send({ t: 'lobby-pos', p: [Math.round(p.x), Math.round(p.y), p.face, p.anim, p.af | 0] });
    if (!UI.blocking() && !G.trans && Input.pressed(p.idx, 'up')) { const q = this.nearby(p, 30)[0]; if (q && !p.nearestInteract()) UI.open(PANELS.peer({ q })); }
  },
  leave(lost) { const b = this.back; this.close(); if (b && G.state === 'play') G.go(b.room, { x: b.x, y: b.y }); else if (!lost) toTitle(); },
  close() { if (RTrade.s && RTrade.s.via === 'lobby') RTrade.close(); RTrade.pend = null; this.on = false; this.peers.clear(); if (G.mode === 'lobby') G.mode = 'solo'; const ws = this.ws; this.ws = null; if (ws) { try { ws.onclose = null; ws.close(); } catch (e) { } } }
};

PANELS.quickchat = function () {
  return { title: 'Quick Chat', w: 300, h: 230, subtitle: () => 'Pick something to say', items: () => [...PHRASES.map((t, i) => ({ label: t, act: () => { Lobby.chat(i); UI.close(); } })), { label: 'Close', act: () => UI.close() }] };
};
PANELS.peer = function (o) {
  const q = o.q;
  return { title: q.name, w: 260, h: 130, subtitle: () => 'Level ' + q.lvl, items: () => [
    { label: 'Ask to trade', act: () => RTrade.request('lobby', q) },
    { label: 'Wave', act: () => { Lobby.chat(0); UI.close(); } },
    { label: 'Close', act: () => UI.close() }] };
};

// draw the other wanderers, their names and their chat bubbles
{ const o = drawCorpse; drawCorpse = function (ctx, cx, cy) {
  o(ctx, cx, cy); if (!Lobby.on || !G.room || G.room.id !== 'lobby') return;
  for (const q of Lobby.peers.values()) q.pl.draw(ctx, cx, cy);
  const all = [...Lobby.peers.values()].map(q => [q.id, q.name, q.pl, '#c8d8ff']); const me = Lobby.me(); if (me) all.push([Lobby.id, null, me, C_HI]);
  G.lateDraw.push(c2 => { for (const [id, name, pl, col] of all) { const x = Math.round(pl.cx - cx), y = Math.round(pl.y - cy);
    if (name) drawText(c2, name, x, y - 12, col, { align: 'center', outline: OUTLINE });
    const b = Lobby.bubbles[id]; if (b) { const w = textWidth(b.text) + 8, by = y - (name ? 26 : 16); c2.globalAlpha = Math.min(1, b.t / 30); drawFrame(c2, x - w / 2, by - 4, w, 13, 0.92); drawText(c2, b.text, x, by - 1, '#ffffff', { align: 'center' }); c2.globalAlpha = 1; } } });
}; }
{ const o = UI.draw; UI.draw = function (ctx) {
  o.call(UI, ctx); if (!Lobby.on || G.state !== 'play' || UI.panel) return;
  drawText(ctx, 'Lantern Square #' + Lobby.n + '   \u00B7   ' + (Lobby.peers.size + 1) + ' / ' + LOBBY_MAX + ' wanderers', G.vw - 8, G.vh - 24, C_HI, { align: 'right', outline: OUTLINE });
  drawHint(ctx, 'View/Tab: quick chat   Up: trade or wave', G.vw - 8, G.vh - 13, 'right', 0.8);
  Lobby.log.forEach((l, i) => { ctx.globalAlpha = Math.min(1, l.t / 60); drawText(ctx, l.text, 8, G.vh - 56 + i * 9, l.col || C_TXT, { outline: OUTLINE }); ctx.globalAlpha = 1; });
}; }
{ const o = PANELS.map; PANELS.map = function () { return Lobby.on ? PANELS.quickchat() : o.apply(this, arguments); }; }
{ const o = saveGame; saveGame = function (here) { if (Lobby.on && Lobby.back && G.room && G.room.id === 'lobby') { o(false); const b = Lobby.back; G.save.room = b.room; G.save.resume = { room: b.room, x: b.x, y: b.y }; store.setItem(saveKey(G.save.slot), JSON.stringify(G.save)); return; } return o.apply(this, arguments); }; }
{ const o = toTitle; toTitle = function () { if (Lobby.on) Lobby.close(); return o.apply(this, arguments); }; }
