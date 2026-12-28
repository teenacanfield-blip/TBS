// ===== Online co-op: host-authoritative world, client-authoritative movement =====
'use strict';
const Net = {
  mode: 'off', ws: null, code: '', connected: false, remote: null, guestOwn: null,
  get isHost() { return this.mode === 'host'; }, get isGuest() { return this.mode === 'guest'; },
  url() { return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'; },
  open(onOpen) {
    if (location.protocol === 'file:') { UI.talk(null, ['Online play needs the game server.', 'Start the game with "Play Gloamreach.bat" (or run: node server.js) and open it from http://localhost:7777.']); return false; }
    try { this.ws = new WebSocket(this.url()); } catch (e) { UI.toast('Could not reach the server.'); return false; }
    this.ws.onopen = onOpen; this.ws.onmessage = ev => this.onRaw(JSON.parse(ev.data));
    this.ws.onclose = () => { if (this.mode !== 'off') { UI.banner('Connection closed', 'You continue alone.'); this.leave(); } };
    this.ws.onerror = () => { this.mode = 'off'; UI.talk(null, ['Online co-op needs the game server, which this page does not have.', 'On your PC, run \'Play Last of the Fallen.bat\' and play from http://localhost:7777. Friends join from the address the server window shows.']); };
    return true;
  },
  host() { this.mode = 'host'; this.open(() => this.ws.send(JSON.stringify({ t: 'host' }))); },
  join(code) { this.mode = 'guest'; this.code = code; this.open(() => this.ws.send(JSON.stringify({ t: 'join', code }))); },
  leave() {
    if (this.isGuest && this.guestOwn) { mergeGuest(); }
    this.mode = 'off'; this.connected = false; if (this.ws) { try { this.ws.close(); } catch (e) { } } this.ws = null;
    if (this.remote) { G.players = G.players.filter(p => p !== this.remote); this.remote = null; }
    if (G.mode === 'online') G.mode = 'solo';
  },
  send(d) { if (this.ws && this.ws.readyState === 1 && this.connected) this.ws.send(JSON.stringify({ t: 'msg', d })); },
  statusText() { return this.isHost ? (this.connected ? 'Online \u00B7 partner joined \u00B7 ' + this.code : 'Hosting \u00B7 code ' + this.code + ' \u00B7 waiting') : this.connected ? 'Online \u00B7 code ' + this.code : 'Connecting...'; },
  charInfo(c) { return { name: c.name, look: c.look, level: c.level, stats: c.stats, skills: c.skills, armor: c.armor, cls: c.cls, equipped: c.equipped, vessels: c.vessels || 0, temper: c.temper || 0, famDead: {}, familiars: c.familiars, activeFam: c.activeFam, xp: c.xp }; },
  onRaw(m) {
    if (m.t === 'hosted') { this.code = m.code; UI.banner('Online journey open', 'Share this code with your friend: ' + m.code + '   (they choose Online > Join on the title screen)'); }
    else if (m.t === 'joined') { this.connected = true; this.code = m.code; this.send({ k: 'hello', c: this.charInfo(G.save) }); UI.toast('Joined! Waiting for the world...'); }
    else if (m.t === 'peer-joined') { this.connected = true; UI.toast('A wanderer has joined your journey.'); }
    else if (m.t === 'peer-left') { UI.banner(m.host ? 'The host has left' : 'Your partner has left', 'You continue alone.'); if (this.isGuest) { this.leave(); toTitle(); } else { if (this.remote) G.players = G.players.filter(p => p !== this.remote); this.remote = null; G.mode = 'solo'; } }
    else if (m.t === 'error') { UI.talk(null, [m.msg]); this.mode = 'off'; }
    else if (m.t === 'msg') this.onMsg(m.d);
  },
  addRemote(c) { const r = new Player(1, c); r.remote = true; r.hp = 15; this.remote = r; G.players = G.players.filter(p => !p.remote); G.players.push(r); G.mode = 'online'; return r; },
  onMsg(d) {
    const H = this.isHost;
    switch (d.k) {
      // ---- host side ----
      case 'hello': if (!H) break; this.addRemote(d.c); const p1 = G.players[0]; this.send({ k: 'init', c: this.charInfo(G.save), world: { cleared: G.save.cleared, abilities: G.save.abilities, flags: G.save.flags, villagesFound: G.save.villagesFound }, room: G.room.id, at: { x: p1.x + 5, y: p1.y + 18 } }); break;
      case 'p': if (this.remote) this.remote.applySnapshot(d.s); break;
      case 'hitE': if (H) { const e = G.enemies.find(q => q.uid === d.uid); if (e) applyEnemyDamage(e, d.d, d.kb); } break;
      case 'hitEnt': if (H) { const e = G.ents[d.uid]; if (e && e.hittable) e.hit(this.remote); } break;
      case 'entAct': if (H) { const e = G.ents[d.uid]; if (e) { if (e.open) e.open(); else if (e.hit) e.hit(this.remote); } } break;
      case 'push': if (H) { const e = G.ents[d.uid]; if (e && e.push) e.push(d.dir, 0.9); } break;
      case 'go': if (H) G.go(d.id, d.at); break;
      // ---- guest side ----
      case 'init': if (H) break; this.guestOwn = G.save; G.save = Object.assign(JSON.parse(JSON.stringify(G.save)), d.world); this.addRemote(d.c); G.mode = 'online'; startPlaying(d.room, d.at); break;
      case 'room': if (!H) { G.trans = null; loadRoom(d.id, d.at); } break;
      case 'st': if (!H) this.applyState(d); break;
      case 'flag': G.save.flags[d.f] = 1; break;
      case 'reward': if (!H) { for (const p of G.players) if (!p.remote) p.gainXp(d.xp); G.save.glimmer += d.gl; } break;
      case 'loot': if (!H) { const l = d.l; if (l.vessel) { G.players[0].char.vessels = (G.players[0].char.vessels || 0) + 1; UI.banner('Lantern Vessel', 'Max health +2'); } if (l.bosskey !== undefined) G.save.flags['bk' + l.bosskey] = 1; } break;
      case 'bossDown': if (!H) { G.save.cleared[d.i] = true; if (ABILITY_REWARD[d.i]) G.save.abilities[ABILITY_REWARD[d.i]] = true; for (const p of G.players) if (!p.remote) { p.gainXp(d.xp); p.hp = p.maxHp(); } reviveFamiliars(); UI.banner(DUNGEONS[d.i].name + ' is cleared', 'Your familiars return.'); G.boss = null; G.bossActive = false; } break;
      case 'respawn': if (!H) { for (const p of G.players) if (!p.remote) { p.downed = false; p.hp = p.maxHp(); p.inv = 90; } } break;
    }
  },
  sendRoom(id, at) { const p1 = G.players[0]; this.send({ k: 'room', id, at: { x: p1.x + 5, y: p1.y + 18 } }); },
  tick() {
    if (!this.connected || G.state !== 'play') return;
    const me = G.players.find(p => !p.remote);
    if (this.isGuest && G.frame % 3 === 0 && me) this.send({ k: 'p', s: me.snapshot() });
    if (this.isHost && G.frame % 4 === 0) {
      this.send({ k: 'st', room: G.room.id, p: me.snapshot(), boss: !!G.bossActive,
        e: G.enemies.filter(e => !e.dead && !e.isPart).map(e => e.snap()),
        n: G.ents.map(e => e.netState()),
        s: G.shots.filter(s => !s.owner).map(s => [Math.round(s.x), Math.round(s.y), +s.vx.toFixed(2), +s.vy.toFixed(2), s.r, s.dmg, s.color, s.kind, s.grav || 0]),
        h: G.hazards.map(h => [h.x, h.y, h.w, h.h, h.delay, h.t, h.life, h.dmg, h.kind]),
        cs: G.colorState });
    }
  },
  applyState(d) {
    if (!G.room || d.room !== G.room.id) return;
    if (this.remote) this.remote.applySnapshot(d.p);
    G.bossActive = d.boss; G.colorState = d.cs || G.colorState;
    d.n.forEach((v, i) => { const e = G.ents[i]; if (e && v !== undefined) e.setNetState(v); });
    const keep = new Map(G.enemies.map(e => [e.uid, e])); const next = [];
    for (const s of d.e) {
      let e = keep.get(s[0]);
      if (!e) { if (s[1] === 'boss') { e = new Boss(s[9], s[10], s[2], s[3]); G.boss = e; } else e = new Enemy(s[1], s[2], s[3], 0); e.uid = s[0]; e.x = s[2]; e.y = s[3]; }
      e.tx = s[2]; e.ty = s[3]; e.face = s[4]; e.hp = s[5]; e.maxHp = s[6];
      if (s[1] === 'boss') { e.phase = s[13] || 1; e.stunnedT = s[14] || 0; e.stun = s[15] || 0; e.pose = s[7]; e.flash = s[8] ? 3 : 0; e.st = s[11] ? 'intro' : 'fight'; e.tm = s[11]; e.tongue = s[12] ? { x: s[12][0], y: s[12][1], len: s[12][2] } : null; }
      else { e.frame = s[7]; if (s[8]) e.flash = 3; }
      next.push(e);
    }
    G.enemies = next; if (G.boss && !next.includes(G.boss)) G.boss = null;
    G.shots = G.shots.filter(s => s.owner).concat(d.s.map(a => new Shot(a[0], a[1], a[2], a[3], { owner: null, r: a[4], dmg: a[5], color: a[6], kind: a[7], grav: a[8], life: 30 })));
    G.hazards = d.h.map(a => { const h = new Hazard(a[0], a[1], a[2], a[3], a[4], a[6], a[7], a[8]); h.t = a[5]; return h; });
  }
};
function guestEnemyTick(e) {
  if (e.tx !== undefined) { e.x = lerp(e.x, e.tx, 0.4); e.y = lerp(e.y, e.ty, 0.4); }
  if (e.flash > 0) e.flash--; if (e.st === 'intro') return;
  for (const p of G.players) if (!p.remote && !p.downed && overlap(p, e.hurtbox ? e.hurtbox() : e)) p.hurt(e.dmg || 4, e.cx);
}
function mergeGuest() {
  const own = Net.guestOwn, s = G.save; if (!own) return;
  for (const k of ['level', 'xp', 'statPts', 'skillPts', 'stats', 'skills', 'equipped', 'armor', 'ownedArmor', 'familiars', 'activeFam', 'famDead', 'vessels', 'temper', 'glimmer', 'inv', 'look', 'name', 'bag', 'wear', 'tree', 'treePts', 'prog']) own[k] = s[k];
  G.save = own; Net.guestOwn = null; store.setItem(saveKey(own.slot), JSON.stringify(own));
}
