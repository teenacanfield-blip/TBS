/* Tunnel Volley online: who is around, random matches, friends and suggested
 * players. The match itself is played in game.js; this file finds the
 * opponent and hands game.js a channel to play over.
 *
 * Two backends sit behind one small interface, so everything below them is
 * shared:
 *
 *   Claude-hosted copy  the artifact `room` (everyone with the game open right
 *                       now) and `db` (each player's own friends and record).
 *                       Only people the owner has invited can connect.
 *   The website         peer to peer through the public PeerJS server, the way
 *                       Floodlight and The 13 Dynasties play online: nothing to
 *                       set up. Random matches meet at a few well-known meeting
 *                       points; friends find each other by friend code.
 *   The website, with   the site's own Supabase project (ONLINE-SETUP.md), once
 *   accounts            it is set up and the player is signed in: friends and
 *                       results are kept with the account.
 *
 * A channel is the same shape on both: set(state) publishes your latest state,
 * peers() lists everyone's latest state, onChange(fn), leave(). Everything a
 * peer sends is untrusted: names are cleaned, numbers clamped, nothing is ever
 * put in the page as HTML.
 */

(() => {
'use strict';

const SB_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm';
const LS = 'tunnelVolley.online';
const $ = (id) => document.getElementById(id);
const clean = (s, n = 16) => String(s == null ? '' : s).replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, n);
const okUid = (u) => typeof u === 'string' && u.length > 0 && u.length <= 80;
const keyify = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'x';
const int = (v, lo, hi) => { v = Math.round(+v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo; };
const skinOf = (s) => int(s && s.skin, 0, 4);
function ago(t) {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 90) return 'just now';
  if (s < 3600) return Math.round(s / 60) + ' min ago';
  if (s < 86400 * 2) return Math.round(s / 3600) + ' h ago';
  return Math.round(s / 86400) + ' days ago';
}

/* ------------------------------------------------- backend: Claude-hosted */

function claudeChan(r, lobby) {
  const fns = new Set();
  const unsub = r.onPeers(() => fns.forEach((f) => f()), () => fns.forEach((f) => f()));
  return {
    set(patch) { return r.presence(patch).catch(() => {}); },
    peers() {
      return r.peers().filter((p) => p.kind === 'viewer').map((p) => {
        const s = p.presence || {};
        return { key: p.peer, uid: p.by || (okUid(s.uid) ? s.uid : null), s, me: p.sameTab, mine: p.isMe, alive: true };
      });
    },
    onChange(f) { fns.add(f); return () => fns.delete(f); },
    leave() { unsub(); if (!lobby) r.leave().catch(() => {}); },
    connected: () => r.connected(),
  };
}

async function claudeBackend() {
  if (!window.claude || typeof window.claude.use !== 'function') return null;
  const room = await window.claude.use('room').catch(() => null);
  if (!room) return { error: 'Online play needs you signed in to claude.ai, and invited to this game by its owner.' };
  const user = await window.claude.use('user').catch(() => null);
  const db = await window.claude.use('db').catch(() => null);
  let uid = null;
  try { uid = user ? await user.id() : null; } catch (e) { uid = null; }
  if (!uid) uid = localStore().uid || ('local-' + Math.random().toString(36).slice(2, 12));
  const doc = db && !uid.startsWith('local-') ? db.doc(`data/users/${uid}/tv`) : null;
  return {
    kind: 'claude', uid, nameFixed: false,
    lobby: claudeChan(room, true),
    async join(name) { return claudeChan(await room.join(name), false); },
    // Only a definite answer counts as "nothing saved yet": a cached miss or
    // an error must never let an empty record overwrite a real one.
    async load() {
      if (!doc) return { ok: false };
      try {
        const s = await doc.get();
        if (s.exists) return { ok: true, data: s.data() };
        return { ok: !(s.metadata && s.metadata.fromCache), data: null };
      } catch (e) { return { ok: false }; }
    },
    async save(d) { if (doc) await doc.set(d).catch(() => {}); },
  };
}

/* ------------------------------------------- backend: the site's Supabase */

function sbChan(sb, name, lobby, myUid) {
  const key = Math.random().toString(36).slice(2, 12);
  const ch = sb.channel('tv-' + name, { config: { presence: { key }, broadcast: { self: false, ack: false } } });
  const others = new Map();
  const fns = new Set();
  const fire = () => fns.forEach((f) => f());
  let mine = {}, joined = false, last = 0, timer = 0;
  const put = (k, s) => {
    s = s && typeof s === 'object' ? s : {};
    others.set(k, { key: k, uid: okUid(s.uid) ? s.uid : null, s, me: false, mine: s.uid === myUid, seen: Date.now() });
  };
  if (lobby) {
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState();
      others.clear();
      for (const k in st) if (k !== key && st[k].length) put(k, st[k][st[k].length - 1]);
      fire();
    });
  } else {
    ch.on('broadcast', { event: 's' }, (m) => {
      const p = m && m.payload;
      if (p && typeof p.k === 'string' && p.k !== key) { put(p.k, p.s); fire(); }
    });
    ch.on('presence', { event: 'join' }, () => push());
    ch.on('presence', { event: 'leave' }, (m) => { if (m && others.delete(m.key)) fire(); });
  }
  function push() {
    timer = 0;
    if (!joined) return;
    last = performance.now();
    if (lobby) Promise.resolve(ch.track(mine)).catch(() => {});
    else ch.send({ type: 'broadcast', event: 's', payload: { k: key, s: mine } });
  }
  // Presence is for slow-changing lobby state; a match streams over broadcast,
  // about 10 times a second (the far hand is eased between updates), with a
  // heartbeat so a quiet player still counts as here. Shots go out at once.
  const gap = lobby ? 400 : 100;
  const keep = setInterval(push, lobby ? 20000 : 1000);
  ch.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      joined = true;
      if (!lobby) Promise.resolve(ch.track({ k: key })).catch(() => {});
      push();
      fire();
    }
  });
  return {
    set(patch) {
      const urgent = !lobby && patch.ev && (!mine.ev || patch.ev.n !== mine.ev.n);
      mine = { ...mine, ...patch };
      for (const k in patch) if (patch[k] === null) delete mine[k];
      const wait = gap - (performance.now() - last);
      if (wait <= 0 || urgent) { clearTimeout(timer); push(); }
      else if (!timer) timer = setTimeout(push, wait);
    },
    peers() {
      const now = Date.now();
      const list = [{ key, uid: myUid, s: mine, me: true, mine: true, alive: true }];
      for (const p of others.values()) list.push({ ...p, alive: lobby || now - p.seen < 5000 });
      return list;
    },
    onChange(f) { fns.add(f); return () => fns.delete(f); },
    leave() { clearInterval(keep); clearTimeout(timer); try { sb.removeChannel(ch); } catch (e) { /* gone */ } },
    connected: () => joined,
  };
}

async function siteBackend() {
  if (typeof SUPABASE === 'undefined' || !SUPABASE.url || !SUPABASE.anonKey) return null;
  if (typeof Accounts === 'undefined' || !Accounts.configured) return null;
  const s = Accounts.session;
  if (!s || !s.user || !s.user.id) return { error: 'signin' };
  let mod;
  try { mod = await import(SB_URL); } catch (e) { return { error: 'Could not load the online service. Check your internet connection.' }; }
  const sb = mod.createClient(SUPABASE.url, SUPABASE.anonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const auth = async () => { const t = Accounts.freshToken ? await Accounts.freshToken() : s.access_token; if (t) sb.realtime.setAuth(t); return t; };
  if (!(await auth())) return { error: 'signin' };
  setInterval(auth, 4 * 60 * 1000);
  const uid = s.user.id;
  const rest = (path, opts) => Accounts.restAuthed(path, opts);
  const rpc = (fn) => rest('/rest/v1/rpc/' + fn, { method: 'POST', body: '{}' });
  return {
    kind: 'site', uid, nameFixed: true, name: clean(Accounts.username, 20) || 'Player',
    lobby: sbChan(sb, 'lobby', true, uid),
    async join(name) { return sbChan(sb, name, false, uid); },
    friends: () => rpc('tv_friends_list'),
    suggestions: () => rpc('tv_suggestions'),
    recent: () => rpc('tv_recent'),
    stats: () => rpc('tv_stats'),
    addFriend: (fid) => rest('/rest/v1/tv_friends', {
      method: 'POST',
      headers: { Prefer: 'return=minimal,resolution=ignore-duplicates' },
      body: JSON.stringify({ user_id: uid, friend_id: fid }),
    }),
    removeFriend: (fid) => rest(`/rest/v1/tv_friends?user_id=eq.${uid}&friend_id=eq.${encodeURIComponent(fid)}`, { method: 'DELETE' }),
    record: (r) => rest('/rest/v1/tv_results', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ user_id: uid, opp_id: r.uid, my_score: r.my, opp_score: r.op }),
    }),
  };
}

/* ---------------------------------------- backend: peer to peer (website) */

const PEER_SRC = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const PRE = 'tbs-tunnelvolley-';
const CODE_ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const SLOTS = 6;
const codeOk = (c) => typeof c === 'string' && /^[a-z0-9]{8}$/.test(c);
const newCode = () => Array.from({ length: 8 }, () => CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)]).join('');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function loadScript(src) {
  return new Promise((res, rej) => { const el = document.createElement('script'); el.src = src; el.onload = res; el.onerror = rej; document.head.append(el); });
}
// A Peer that is open, or the reason it could not open ('unavailable-id' when taken).
function openPeer(id) {
  return new Promise((res, rej) => {
    let opened = false;
    const p = new window.Peer(id, { debug: 0 });
    const t = setTimeout(() => { if (!opened) { try { p.destroy(); } catch (e) { /* gone */ } rej('timeout'); } }, 12000);
    p.on('open', () => { opened = true; clearTimeout(t); res(p); });
    p.on('error', (e) => { if (opened) return; clearTimeout(t); try { p.destroy(); } catch (x) { /* gone */ } rej((e && e.type) || 'error'); });
  });
}

async function p2pBackend(note) {
  if (!window.Peer) { try { await loadScript(PEER_SRC); } catch (e) { return { error: 'Could not load online play. Check your internet connection.' }; } }
  if (!window.Peer) return { error: 'Online play is not available in this browser.' };
  let code = null;
  try { code = localStorage.getItem('tunnelVolley.code'); } catch (e) { /* storage off */ }
  if (!codeOk(code)) { code = newCode(); try { localStorage.setItem('tunnelVolley.code', code); } catch (e) { /* storage off */ } }
  let home;
  try { home = await openPeer(PRE + 'u-' + code); } catch (e) {
    // Already open in another tab: this tab plays too, it just cannot be found by code.
    if (e !== 'unavailable-id') return { error: 'Could not reach the online service. Try again in a minute.' };
    try { home = await openPeer(PRE + 'u-' + code + '-' + Math.random().toString(36).slice(2, 6)); } catch (e2) { return { error: 'Could not reach the online service. Try again in a minute.' }; }
  }
  return makeP2P(home, code, note);
}

function makeP2P(home, uid, note) {
  const links = new Map();     // their code -> { conn, s, seen, rooms }
  const fns = new Set();
  const fire = () => fns.forEach((f) => f());
  const tried = new Map();
  let mine = {}, last = 0, timer = 0, friends = [];

  // A link to another player: their lobby state comes over it, and matches run on it.
  function wire(conn, known) {
    let who = known || null;
    conn.on('open', () => conn.send({ t: 'hi', uid, s: mine }));
    conn.on('data', (m) => {
      if (!m || typeof m !== 'object') return;
      if ((m.t === 'hi' || m.t === 'lobby') && okUid(m.uid) && m.uid !== uid) {
        if (who && who !== m.uid) return;
        who = m.uid;
        const L = links.get(who) || { rooms: new Map() };
        L.conn = conn; L.s = m.s && typeof m.s === 'object' ? m.s : {}; L.seen = Date.now();
        links.set(who, L);
        if (m.t === 'hi' && !m.re) conn.send({ t: 'hi', re: 1, uid, s: mine });
        fire();
      } else if (m.t === 'm' && who) {
        const L = links.get(who), h = L && L.rooms.get(m.rm);
        if (h) h(m.s);
      }
    });
    conn.on('close', () => { const L = who && links.get(who); if (L && L.conn === conn) { links.delete(who); fire(); } });
    conn.on('error', () => { /* they went away */ });
  }
  home.on('connection', (conn) => wire(conn));
  home.on('error', () => { /* a friend who is offline: nothing to do */ });
  home.on('disconnected', () => { try { home.reconnect(); } catch (e) { /* retried below */ } });
  function reach() {
    const now = Date.now();
    for (const f of friends.slice(0, 25)) {
      if (links.has(f) || now - (tried.get(f) || 0) < 25000) continue;
      tried.set(f, now);
      const c = home.connect(PRE + 'u-' + f, { reliable: true });
      wire(c, f);
      setTimeout(() => { if (!c.open) { try { c.close(); } catch (e) { /* gone */ } } }, 9000);
    }
  }
  setInterval(reach, 5000);
  function push() {
    timer = 0; last = performance.now();
    for (const L of links.values()) if (L.conn && L.conn.open) L.conn.send({ t: 'lobby', uid, s: mine });
  }
  const lobby = {
    set(patch) {
      mine = { ...mine, ...patch };
      for (const k in patch) if (patch[k] === null) delete mine[k];
      const w = 300 - (performance.now() - last);
      if (w <= 0) push(); else if (!timer) timer = setTimeout(push, w);
    },
    peers() {
      const out = [{ key: uid, uid, s: mine, me: true, mine: true, alive: true }];
      for (const [u, L] of links) if (L.s) out.push({ key: u, uid: u, s: L.s, me: false, mine: false, alive: !!(L.conn && L.conn.open) });
      return out;
    },
    onChange(f) { fns.add(f); return () => fns.delete(f); },
    leave() {},
    connected: () => !home.disconnected,
  };

  // A match runs over the link to that player: each side's latest state,
  // about ten times a second, resent every second, shots at once.
  function join(rm, opp) {
    const L = opp && links.get(opp.uid);
    if (!L || !L.conn) return Promise.reject(new Error('not linked'));
    let theirs = {}, seen = 0, mineM = {}, lastSend = 0, t = 0;
    L.rooms.set(rm, (x) => { if (x && typeof x === 'object') { theirs = x; seen = Date.now(); } });
    const send = () => { t = 0; lastSend = performance.now(); if (L.conn.open) L.conn.send({ t: 'm', rm, s: mineM }); };
    const keep = setInterval(send, 1000);
    return Promise.resolve({
      set(patch) {
        const urgent = patch.ev && (!mineM.ev || patch.ev.n !== mineM.ev.n);
        mineM = { ...mineM, ...patch };
        const w = 100 - (performance.now() - lastSend);
        if (w <= 0 || urgent) { clearTimeout(t); send(); } else if (!t) t = setTimeout(send, w);
      },
      peers() {
        const out = [{ key: uid, uid, s: mineM, me: true, mine: true, alive: true }];
        if (seen) out.push({ key: opp.uid, uid: opp.uid, s: theirs, me: false, mine: false, alive: L.conn.open && Date.now() - seen < 5000 });
        return out;
      },
      onChange() { return () => {}; },
      leave() {
        clearInterval(keep); clearTimeout(t); L.rooms.delete(rm);
        if (L.temp) setTimeout(() => { try { L.conn.close(); } catch (e) { /* gone */ } if (L.slot) { try { L.slot.destroy(); } catch (e) { /* gone */ } } if (links.get(opp.uid) === L) links.delete(opp.uid); fire(); }, 600);
      },
      connected: () => L.conn.open,
    });
  }

  // Random matches. There is no list of strangers to pick from, so players
  // meet at a few well-known meeting points per game: someone waiting holds
  // one, someone looking tries each in turn and takes a free one if nobody is
  // there, and a waiter keeps checking the points below its own so two
  // waiters find each other.
  let search = null;
  async function findRandom(gm, onFound) {
    cancelRandom();
    const me = search = { on: true, slot: null, slotK: SLOTS, taken: false };
    const tag = PRE + 'q-' + gm + '-';
    function found(g, side) {
      const L = { conn: g.conn, s: g.s, seen: Date.now(), rooms: new Map(), temp: true, slot: g.slot || null };
      links.set(g.uid, L);
      g.conn.on('data', (m) => { if (m && m.t === 'm') { const h = L.rooms.get(m.rm); if (h) h(m.s); } });
      g.conn.on('close', () => { if (links.get(g.uid) === L) { links.delete(g.uid); fire(); } });
      onFound({ uid: g.uid, s: g.s, side });
    }
    const tryJoin = (k) => new Promise((res) => {
      const c = home.connect(tag + k, { reliable: true });
      let done = false;
      const fin = (v) => { if (done) return; done = true; clearTimeout(to); if (!v) { try { c.close(); } catch (e) { /* gone */ } } res(v); };
      const to = setTimeout(() => fin(null), 3500);
      c.on('open', () => c.send({ t: 'join', uid, s: mine }));
      c.on('data', (m) => { if (m && m.t === 'ok' && okUid(m.uid) && m.uid !== uid) fin({ conn: c, uid: m.uid, s: m.s || {} }); else if (m && m.t === 'busy') fin(null); });
      c.on('error', () => fin(null));
      c.on('close', () => fin(null));
    });
    while (me.on) {
      for (let k = 0; k < Math.min(SLOTS, me.slotK) && me.on; k++) {
        const got = await tryJoin(k);
        if (!got) continue;
        if (!me.on) { try { got.conn.close(); } catch (e) { /* gone */ } return; }
        me.on = false; me.taken = true;
        if (me.slot) { try { me.slot.destroy(); } catch (e) { /* gone */ } }
        return found(got, 1);
      }
      if (!me.on) return;
      for (let k = 0; k < SLOTS && me.on && !me.slot; k++) {
        try {
          const p = await openPeer(tag + k);
          if (!me.on) { p.destroy(); return; }
          me.slot = p; me.slotK = k;
          p.on('connection', (c) => {
            c.on('data', (m) => {
              if (!m || m.t !== 'join' || !okUid(m.uid) || m.uid === uid) return;
              if (!me.on || me.taken) { c.send({ t: 'busy' }); return; }
              me.on = false; me.taken = true;
              c.send({ t: 'ok', uid, s: mine });
              found({ conn: c, uid: m.uid, s: m.s || {}, slot: p }, 0);
            });
          });
        } catch (e) { /* that point is taken: try the next */ }
      }
      for (let i = 0; i < 16 && me.on; i++) await wait(500);
    }
  }
  function cancelRandom() {
    if (!search) return;
    search.on = false;
    if (search.slot && !search.taken) { try { search.slot.destroy(); } catch (e) { /* gone */ } }
    search = null;
  }

  return {
    kind: 'p2p', uid, code: uid, nameFixed: false, note, lobby, join, findRandom, cancelRandom,
    watch(list) { friends = list.filter(codeOk); reach(); },
  };
}

function localStore() {
  try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; }
}

/* ------------------------------------------------------------ controller */

const Online = (() => {
  let be = null, ready = false, err = '', hooks = {}, loaded = false;
  const data = Object.assign({ name: '', skin: 0, share: true, friends: [], recent: [], w: 0, l: 0 }, localStore());
  let st = 'idle', qs = 0, out = null, reply = null, invite = null, pending = null, mt = null, tab = 'friends';
  let serverSug = [], lastRender = 0, renderQueued = false;
  const dismissed = new Set();

  const myName = () => (be && be.nameFixed ? be.name : clean(data.name)) || 'Player';
  const GMS = ['pong', 'tennis'], MAPIDS = ['neon', 'ocean', 'volcano', 'space'];
  const prefs = () => { const p = (hooks.prefs && hooks.prefs()) || {}; return { gm: GMS.includes(p.gm) ? p.gm : 'pong', map: MAPIDS.includes(p.map) ? p.map : 'neon' }; };
  const okGm = (g) => (GMS.includes(g) ? g : 'pong'), okMap = (m) => (MAPIDS.includes(m) ? m : 'neon');
  const frUids = (s) => (Array.isArray(s.frn) ? s.frn.filter((x) => Array.isArray(x) && okUid(x[0])).map((x) => x[0]) : Array.isArray(s.fr) ? s.fr.filter(okUid) : []);
  const friendSet = () => new Set(data.friends.map((f) => f.uid));
  const isFriend = (uid) => data.friends.some((f) => f.uid === uid);
  const others = () => (ready ? be.lobby.peers().filter((p) => !p.me && !p.mine && p.uid && p.s && p.s.v === 1) : []);
  function onlineByUid() {
    const m = new Map();
    for (const p of others()) if (!m.has(p.uid)) m.set(p.uid, p);
    return m;
  }

  function saveLocal() {
    try { localStorage.setItem(LS, JSON.stringify({ ...data, uid: be && be.kind === 'claude' ? be.uid : undefined })); } catch (e) { /* storage off */ }
  }
  function save() {
    data.friends = data.friends.slice(0, 200);
    data.recent = data.recent.slice(0, 20);
    saveLocal();
    if (be && be.watch) be.watch(data.friends.map((f) => f.uid));
    if (be && be.kind === 'claude' && loaded) be.save({ name: data.name, skin: data.skin, share: data.share, friends: data.friends, recent: data.recent, w: data.w, l: data.l });
  }
  function merge(d) {
    if (!d || typeof d !== 'object') return;
    if (typeof d.name === 'string') data.name = clean(d.name);
    if (d.skin != null) data.skin = int(d.skin, 0, 4);
    if (typeof d.share === 'boolean') data.share = d.share;
    if (Array.isArray(d.friends)) data.friends = d.friends.filter((f) => f && okUid(f.uid)).map((f) => ({ uid: f.uid, name: clean(f.name) || 'Player', since: +f.since || Date.now() }));
    if (Array.isArray(d.recent)) data.recent = d.recent.filter((r) => r && okUid(r.uid)).map((r) => ({ uid: r.uid, name: clean(r.name) || 'Player', at: +r.at || 0, won: !!r.won, my: int(r.my, 0, 99), op: int(r.op, 0, 99) }));
    data.w = int(d.w, 0, 1e6); data.l = int(d.l, 0, 1e6);
  }

  async function refreshSite() {
    const [fr, rec, sug, stt] = await Promise.all([
      be.friends().catch(() => null), be.recent().catch(() => null),
      be.suggestions().catch(() => null), be.stats().catch(() => null),
    ]);
    if (Array.isArray(fr)) data.friends = fr.map((f) => ({ uid: f.id, name: clean(f.username, 20) || 'Player', since: Date.parse(f.since) || 0, mutual: !!f.mutual }));
    if (Array.isArray(rec)) data.recent = rec.map((r) => ({ uid: r.id, name: clean(r.username, 20) || 'Player', at: Date.parse(r.played_at) || 0, won: !!r.won, my: int(r.my_score, 0, 99), op: int(r.opp_score, 0, 99) }));
    if (Array.isArray(sug)) serverSug = sug.filter((x) => x && okUid(x.id)).map((x) => ({ uid: x.id, name: clean(x.username, 20) || 'Player', why: clean(x.reason, 60), score: int(x.score, 0, 100) }));
    const s0 = Array.isArray(stt) ? stt[0] : stt;
    if (s0) { data.w = int(s0.wins, 0, 1e6); data.l = int(s0.losses, 0, 1e6); }
    saveLocal();
    render();
  }

  function publish() {
    if (!ready) return;
    const pf = prefs();
    be.lobby.set({
      v: 1, uid: be.uid, name: myName(), skin: data.skin, st, qs, gm: pf.gm, map: pf.map,
      w: data.w, l: data.l,
      frn: data.share ? data.friends.slice(0, 20).map((f) => [f.uid, f.name]) : null,
      ch: out ? { to: out.uid, rm: out.rm, gm: out.gm, map: out.map } : null,
      re: reply,
      mt,
    });
  }

  /* ---- finding a match */
  function find() {
    if (!ready || st === 'playing') return;
    out = null; st = 'queue'; qs = Date.now();
    publish(); render();
    if (be.findRandom) {
      const pf = prefs();
      be.findRandom(pf.gm, (g) => {
        // The player who was waiting plays from the near end, on their map.
        const map = g.side === 0 ? pf.map : okMap(g.s.map);
        begin({ rm: 'tv-r', side: g.side, opp: { uid: g.uid, name: clean(g.s.name, 20) || 'Player', skin: skinOf(g.s) }, kind: 'random', gm: pf.gm, map });
      });
    }
  }
  function cancel() {
    if (be && be.cancelRandom) be.cancelRandom();
    if (st === 'queue' || st === 'wait') { st = 'idle'; out = null; publish(); render(); }
  }
  const myKey = () => { const m = be.lobby.peers().find((p) => p.me); return m ? m.key : ''; };
  function tryPair() {
    // Somebody already paired with you and went to the match room: follow them.
    const mk = myKey();
    for (const p of others()) {
      const t = p.s.mt;
      if (t && t.vs === mk && (t.side === 0 || t.side === 1) && typeof t.rm === 'string' && /^tv-[a-z0-9]{1,14}-[a-z0-9]{1,14}$/.test(t.rm)) {
        return begin({ rm: t.rm, side: 1 - t.side, opp: oppFrom(p), kind: 'random', gm: okGm(t.gm), map: okMap(t.map) });
      }
    }
    const gm = prefs().gm;
    const q = be.lobby.peers().filter((p) => p.s && p.s.v === 1 && p.s.st === 'queue' && okGm(p.s.gm) === gm && (p.me || (!p.mine && p.uid)));
    q.sort((a, b) => ((+a.s.qs || 0) - (+b.s.qs || 0)) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    const i = q.findIndex((p) => p.me);
    if (i < 0) return;
    const partner = q[i ^ 1];
    if (!partner) return;
    // Everyone sorts the same list the same way, so both halves of a pair
    // agree on who they are playing and which room it is in.
    const a = q[Math.min(i, i ^ 1)], b = q[Math.max(i, i ^ 1)];
    const rm = 'tv-' + keyify(a.key) + '-' + keyify(b.key), side = a.me ? 0 : 1;
    // Say who this match is with, so your partner follows even if they had
    // not got round to pairing up yet.
    const map = okMap(a.me ? prefs().map : a.s.map);
    mt = { rm, vs: partner.key, side, gm, map };
    begin({ rm, side, opp: oppFrom(partner), kind: 'random', gm, map });
  }
  const oppFrom = (p) => ({ uid: p.uid, name: clean(p.s.name, 20) || 'Player', skin: skinOf(p.s) });

  function challenge(uid) {
    const p = onlineByUid().get(uid);
    if (!p || !ready || st === 'playing') return;
    const pf = prefs();
    out = { uid, rm: 'tv-c-' + keyify(be.uid).slice(0, 8) + Math.random().toString(36).slice(2, 8), t: Date.now(), name: clean(p.s.name, 20) || 'Player', gm: pf.gm, map: pf.map };
    st = 'wait';
    publish(); render();
  }
  function answer(yes) {
    if (!invite) return;
    const inv = invite;
    invite = null;
    $('invite').hidden = true;
    dismissed.add(inv.rm);
    reply = { rm: inv.rm, a: yes ? 1 : 0 };
    publish();
    if (yes) begin({ rm: inv.rm, side: 1, opp: inv.opp, kind: 'friend', gm: inv.gm, map: inv.map });
  }

  async function begin(m) {
    if (pending || !hooks.startMatch) return;
    pending = m;
    st = 'playing'; out = null;
    publish(); render();
    let chan;
    try { chan = await be.join(m.rm, m.opp); } catch (e) { pending = null; st = 'idle'; publish(); note('Could not open the match. Try again.'); render(); return; }
    hide();
    hooks.startMatch({ ...m, chan, me: { uid: be.uid, name: myName(), skin: data.skin } });
  }

  // The game calls one of these when a match finishes or never starts.
  function matchOver(r) {
    pending = null; st = 'idle'; reply = null; mt = null;
    if (r && okUid(r.uid)) {
      data.recent = data.recent.filter((x) => x.uid !== r.uid);
      data.recent.unshift({ uid: r.uid, name: clean(r.name, 20) || 'Player', at: Date.now(), won: !!r.won, my: int(r.my, 0, 99), op: int(r.op, 0, 99) });
      if (r.won) data.w++; else data.l++;
      const f = data.friends.find((x) => x.uid === r.uid);
      if (f) f.name = clean(r.name, 20) || f.name;
      save();
      if (be && be.kind === 'site') be.record(r).then(refreshSite, () => {});
    }
    publish(); render();
  }
  function matchAborted(m) {
    pending = null; reply = null; mt = null;
    if (m && m.kind === 'random') { note('That opponent did not connect. Still looking…'); publish(); open(); find(); return; }
    else { st = 'idle'; note('The match did not start.'); }
    publish(); open();
  }

  /* ---- friends */
  async function addFriend(uid, name) {
    if (!okUid(uid) || (be && uid === be.uid) || isFriend(uid)) return;
    data.friends.unshift({ uid, name: clean(name, 20) || 'Player', since: Date.now() });
    save(); publish(); render();
    if (be && be.kind === 'site') be.addFriend(uid).then(refreshSite, () => note('Could not add that friend. Try again.'));
    note(`${clean(name, 20) || 'Player'} is on your friends list.`);
  }
  async function removeFriend(uid) {
    data.friends = data.friends.filter((f) => f.uid !== uid);
    save(); publish(); render();
    if (be && be.kind === 'site') be.removeFriend(uid).then(refreshSite, () => {});
  }

  /* ---- suggested players */
  function suggestions() {
    const fr = friendSet();
    const nameOf = (u) => (data.friends.find((f) => f.uid === u) || {}).name || 'a friend';
    const cand = new Map();
    const add = (uid, name, pts, why) => {
      if (!okUid(uid) || (be && uid === be.uid) || fr.has(uid)) return;
      const c = cand.get(uid) || { uid, name: name || 'Player', score: 0, why: [] };
      c.score += pts;
      if (why && !c.why.includes(why)) c.why.push(why);
      cand.set(uid, c);
    };
    const on = onlineByUid();
    const games = data.w + data.l;
    // Mutual friends, seen from both sides: people whose shared list has one
    // of your friends on it, and people on the shared list of a friend of
    // yours who is online. Only people whose name you know (online now, or
    // played recently) can be suggested.
    const known = new Map();
    for (const p of on.values()) known.set(p.uid, clean(p.s.name, 20) || 'Player');
    for (const r of data.recent) if (!known.has(r.uid)) known.set(r.uid, r.name);
    for (const p of on.values()) if (Array.isArray(p.s.frn)) for (const x of p.s.frn) if (Array.isArray(x) && okUid(x[0]) && !known.has(x[0])) known.set(x[0], clean(x[1], 20) || 'Player');
    const mutual = new Map();
    const link = (u, f) => { if (!mutual.has(u)) mutual.set(u, new Set()); mutual.get(u).add(f); };
    for (const p of on.values()) {
      const list = frUids(p.s);
      if (!list.length) continue;
      for (const u of list) {
        if (fr.has(u)) link(p.uid, u);                       // they are friends with your friend
        if (fr.has(p.uid) && known.has(u)) link(u, p.uid);   // your friend is friends with them
      }
    }
    for (const [u, set] of mutual) {
      const list = [...set];
      add(u, known.get(u), 3 * list.length, `Friends with ${nameOf(list[0])}` + (list.length > 1 ? ` and ${list.length - 1} more` : ''));
    }
    for (const p of on.values()) {
      const s = p.s, nm = clean(s.name, 20) || 'Player';
      if (frUids(s).includes(be.uid)) add(p.uid, nm, 6, 'Added you as a friend');
      const g2 = int(s.w, 0, 1e6) + int(s.l, 0, 1e6);
      if (games >= 3 && g2 >= 3 && Math.abs(data.w / games - int(s.w, 0, 1e6) / g2) < 0.15) add(p.uid, nm, 1, 'Similar win rate');
      add(p.uid, nm, 1, 'Online now');
    }
    for (const r of data.recent) add(r.uid, r.name, 2, `Played you ${ago(r.at)} (${r.won ? 'you won' : 'they won'} ${r.my}–${r.op})`);
    for (const s of serverSug) add(s.uid, s.name, s.score || 2, s.why);
    return [...cand.values()].sort((a, b) => b.score - a.score).slice(0, 12);
  }

  /* ---- the lobby ticks */
  function onLobby() {
    if (!ready) return;
    const me = be.uid;
    for (const p of others()) {
      const s = p.s;
      // Someone challenging you.
      if (s.ch && s.ch.to === me && typeof s.ch.rm === 'string' && /^tv-c-[a-z0-9]{6,20}$/.test(s.ch.rm) && !dismissed.has(s.ch.rm) && !invite && st !== 'playing') {
        invite = { rm: s.ch.rm, opp: oppFrom(p), uid: p.uid, gm: okGm(s.ch.gm), map: okMap(s.ch.map) };
        $('invName').textContent = clean(s.name, 20) || 'Someone';
        $('invWhat').textContent = `${invite.gm === 'tennis' ? 'Tennis' : 'Pong'} on ${invite.map[0].toUpperCase() + invite.map.slice(1)}`;
        $('invite').hidden = false;
        Sound && Sound();
      }
      // Your challenge being answered.
      if (out && p.uid === out.uid && s.re && s.re.rm === out.rm) {
        if (s.re.a === 1) { const o = out; begin({ rm: o.rm, side: 0, opp: oppFrom(p), kind: 'friend', gm: o.gm, map: o.map }); }
        else { note(`${out.name} said not now.`); out = null; st = 'idle'; publish(); }
      }
    }
    // Friends' names as they now go by.
    let renamed = false;
    for (const p of others()) {
      const f = data.friends.find((x) => x.uid === p.uid), nm = clean(p.s.name, 20);
      if (f && nm && nm !== f.name) { f.name = nm; renamed = true; }
    }
    if (renamed) { save(); publish(); }
    // A challenge that has been withdrawn.
    if (invite && !others().some((p) => p.uid === invite.uid && p.s.ch && p.s.ch.rm === invite.rm)) { invite = null; $('invite').hidden = true; }
    queueRender();
  }
  let Sound = null;
  function tick() {
    if (!ready) return;
    if (st === 'queue' && !pending && !be.findRandom) tryPair();
    if (out && Date.now() - out.t > 30000) { note(`${out.name} did not answer.`); out = null; st = 'idle'; publish(); render(); }
    if (st === 'queue') { const s = Math.floor((Date.now() - qs) / 1000); $('onQt').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  }

  /* ---- drawing the panel */
  function queueRender() {
    if (renderQueued) return;
    renderQueued = true;
    setTimeout(() => { renderQueued = false; render(); }, Math.max(0, 250 - (performance.now() - lastRender)));
  }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(text, cls, fn) { const b = el('button', 'btn small ' + (cls || ''), text); b.addEventListener('click', fn); return b; }
  function row(name, sub, dot, buttons) {
    const r = el('div', 'orow');
    r.append(el('i', 'dot ' + (dot || '')));
    const t = el('div', 'otext');
    t.append(el('b', '', name), el('span', '', sub));
    r.append(t);
    const bs = el('div', 'obtns');
    buttons.forEach((b) => b && bs.append(b));
    r.append(bs);
    return r;
  }
  function statusOf(p) {
    if (!p) return { dot: '', text: 'Offline' };
    if (p.s.st === 'playing') return { dot: 'busy', text: 'In a match' };
    if (p.s.st === 'queue') return { dot: 'on', text: 'Looking for a match' };
    return { dot: 'on', text: 'Online' };
  }
  const canChallenge = (p) => p && p.s.st !== 'playing' && st !== 'playing' && st !== 'wait';

  function render() {
    lastRender = performance.now();
    const status = $('onStatus'), body = $('onBody');
    if (!status) return;
    if (!ready) {
      body.hidden = true;
      status.textContent = '';
      if (err === 'off') status.textContent = 'Online play is not switched on for this copy of the game yet. Split screen works right now.';
      else if (err === 'signin') {
        status.textContent = 'Sign in to play online: use the Player button at the top of the hub, then open this game again.';
        if (window.top === window.self) { const a = el('a', '', ' Open the hub'); a.href = '../#/'; status.append(a); }
      } else if (err) status.textContent = err;
      else status.textContent = 'Connecting…';
      return;
    }
    body.hidden = false;
    const on = onlineByUid();
    const p2p = be.kind === 'p2p';
    status.textContent = on.size
      ? `${on.size} ${p2p ? 'of your friends' : 'other ' + (on.size === 1 ? 'player' : 'players')} online`
      : p2p ? 'None of your friends are online right now. Find a random match, or add friends by code.' : 'Nobody else is online right now. Challenge a friend, or wait in the queue.';
    if (be.note) status.textContent += ' ' + be.note;
    const pf = prefs();
    $('onGame').textContent = `You'll play ${pf.gm === 'tennis' ? 'Tennis' : 'Pong'} on the ${pf.map[0].toUpperCase() + pf.map.slice(1)} map. Change it on the front screen.`;
    $('onCode').hidden = !p2p;
    if (p2p) $('onMyCode').textContent = be.code.toUpperCase().replace(/(....)(....)/, '$1-$2');
    $('onName').textContent = myName();
    $('onRename').hidden = !!be.nameFixed;
    $('onRecord').textContent = `${data.w} ${data.w === 1 ? 'win' : 'wins'} · ${data.l} ${data.l === 1 ? 'loss' : 'losses'} online`;
    $('onFind').hidden = st === 'queue' || st === 'wait';
    $('onQueue').hidden = st !== 'queue';
    $('onWait').hidden = st !== 'wait';
    if (out) $('onWaitName').textContent = out.name;
    $('onShare').checked = data.share;
    $('cFr').textContent = data.friends.length ? `(${data.friends.length})` : '';
    $('cHere').textContent = on.size ? `(${on.size})` : '';
    for (const b of document.querySelectorAll('#onTabs button')) b.classList.toggle('on', b.dataset.tab === tab);

    const list = $('onList');
    list.textContent = '';
    if (tab === 'friends') {
      if (!data.friends.length) list.append(el('p', 'fine', 'No friends yet. Add people from Suggested or Online now, or after a match.'));
      const sorted = [...data.friends].sort((a, b) => (on.has(b.uid) - on.has(a.uid)) || a.name.localeCompare(b.name));
      for (const f of sorted) {
        const p = on.get(f.uid), s = statusOf(p);
        const nm = p ? clean(p.s.name, 20) || f.name : f.name;
        const back = (p && frUids(p.s).includes(be.uid)) || f.mutual ? ' · Friends both ways' : '';
        list.append(row(nm, s.text + back, s.dot, [
          canChallenge(p) ? btn('Challenge', 'primary', () => challenge(f.uid)) : null,
          btn('Remove', 'ghost', () => removeFriend(f.uid)),
        ]));
      }
    } else if (tab === 'suggest') {
      const sug = suggestions();
      if (!sug.length) list.append(el('p', 'fine', 'No suggestions yet. Play a few online matches and people you have played, and friends of your friends, will show up here.'));
      for (const c of sug) {
        const p = on.get(c.uid), s = statusOf(p);
        list.append(row(c.name, c.why.join(' · '), s.dot, [
          canChallenge(p) ? btn('Challenge', '', () => challenge(c.uid)) : null,
          btn('Add friend', 'primary', () => addFriend(c.uid, c.name)),
        ]));
      }
    } else {
      if (!on.size) list.append(el('p', 'fine', 'Nobody else has the game open right now.'));
      for (const p of on.values()) {
        const s = statusOf(p), nm = clean(p.s.name, 20) || 'Player';
        const rec = `${int(p.s.w, 0, 1e6)}–${int(p.s.l, 0, 1e6)}`;
        list.append(row(nm, `${s.text} · ${rec}`, s.dot, [
          canChallenge(p) ? btn('Challenge', '', () => challenge(p.uid)) : null,
          isFriend(p.uid) ? el('span', 'tag', 'Friend') : btn('Add friend', 'primary', () => addFriend(p.uid, nm)),
        ]));
      }
    }
  }

  let noteT = 0;
  function note(msg) {
    const n = $('onNote');
    if (!n) return;
    n.textContent = msg;
    n.classList.add('on');
    clearTimeout(noteT);
    noteT = setTimeout(() => n.classList.remove('on'), 4500);
  }

  function open() { $('online').hidden = false; render(); }
  function hide() { $('online').hidden = true; }

  async function connect() {
    try {
      be = await claudeBackend();
      if (!be) {
        // The website: accounts if they are set up and you are signed in,
        // otherwise peer to peer as a guest.
        const site = await siteBackend();
        if (site && !site.error) be = site;
        else be = await p2pBackend(site && site.error === 'signin' ? 'Playing as a guest. Sign in with the Player button to keep your friends on your account.' : '');
      }
    } catch (e) { be = null; }
    if (!be) { err = 'off'; render(); return; }
    if (be.error) { err = be.error; be = null; render(); return; }
    if (be.kind === 'claude') {
      const r = await be.load();
      if (r.ok) { loaded = true; if (r.data) merge(r.data); }
    }
    if (!data.name) data.name = 'Player' + (100 + Math.floor(Math.random() * 900));
    ready = true;
    be.lobby.onChange(onLobby);
    publish();
    if (be.kind === 'site') refreshSite();
    else if (loaded) save();
    if (be.watch) be.watch(data.friends.map((f) => f.uid));
    setInterval(tick, 500);
    render();
  }

  function init(h) {
    hooks = h || {};
    Sound = hooks.chime || null;
    $('onBack').addEventListener('click', () => { hide(); if (hooks.back) hooks.back(); });
    $('onFind').addEventListener('click', find);
    $('onCancel').addEventListener('click', cancel);
    $('onWaitCancel').addEventListener('click', cancel);
    $('onCpu').addEventListener('click', () => { cancel(); hide(); if (hooks.playCpu) hooks.playCpu(); });
    $('invYes').addEventListener('click', () => answer(true));
    $('invNo').addEventListener('click', () => answer(false));
    $('onShare').addEventListener('change', (e) => { data.share = e.target.checked; save(); publish(); });
    for (const b of document.querySelectorAll('#onTabs button')) b.addEventListener('click', () => { tab = b.dataset.tab; render(); });
    const addCode = () => {
      const c = $('onCodeIn').value.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!be || be.kind !== 'p2p') return;
      if (c.length !== 8) { note('A friend code is 8 letters and numbers, like ABCD-2345.'); return; }
      if (c === be.uid) { note('That is your own code.'); return; }
      $('onCodeIn').value = '';
      addFriend(c, 'Friend ' + c.slice(0, 4).toUpperCase());
      note('Added. They will show up here whenever they have the game open.');
    };
    $('onCodeAdd').addEventListener('click', addCode);
    $('onCodeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') addCode(); e.stopPropagation(); });
    $('onRename').addEventListener('click', () => {
      $('onNameEdit').hidden = false; $('onNameIn').value = data.name; $('onNameIn').focus();
    });
    const saveName = () => {
      const v = clean($('onNameIn').value);
      if (v.length >= 2) { data.name = v; save(); publish(); }
      $('onNameEdit').hidden = true; render();
    };
    $('onNameOk').addEventListener('click', saveName);
    $('onNameIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') { $('onNameEdit').hidden = true; } e.stopPropagation(); });
    render();
    connect();
  }

  return {
    init, open, hide, find, matchOver, matchAborted, addFriend, isFriend,
    get uid() { return be ? be.uid : null; },
    get name() { return myName(); },
    get skin() { return data.skin; },
    set skin(v) { data.skin = int(v, 0, 4); save(); publish(); },
    get ready() { return ready; },
    get busy() { return st === 'playing'; },
  };
})();

window.TVOnline = Online;
})();
