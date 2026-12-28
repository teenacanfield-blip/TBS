// ===== Online co-op for the redesigned bosses =====
// The host runs every boss. A few times a second it records how the boss, its parts and its moving hazards are
// drawn (in world pixels: rectangles, pictures, alpha) and sends that, with the parts' hit boxes, the boss's attack
// box, its lights, its darkness, the floor tiles it changed, and the sounds and messages of the fight. The guest
// replays it. The guest's blows on a part or the boss go to the host, which judges them like its own; the boss's
// blows, snares and shoves on the guest's lamplighter come back from the host.
'use strict';
const BXN = { imgId: new WeakMap(), nextImg: 1, sentImg: new Set(), newImg: [], ev: [], relay: 0, imgs: new Map(), proxies: new Map(), g: null, every: 3 };
const bxnLive = () => Net.isHost && Net.connected && G.state === 'play';
const bxnR = v => Math.round(v * 10) / 10;

// ---------- the host: a pretend canvas that writes down what is drawn ----------
class BxRec {
  constructor() { this.ops = []; this._fs = null; this._a = 1; this.mulA = 1; this.stack = []; this.imageSmoothingEnabled = false; this.lineWidth = 1; this.strokeStyle = '#000'; }
  set fillStyle(v) { if (typeof v === 'string') { if (v !== this._fs) { this._fs = v; this.ops.push(['f', v]); } } else if (v && v.bxGrad) { this._fs = v; this.ops.push(['g', v.kind, v.args.map(bxnR), v.stops]); } }
  get fillStyle() { return this._fs; }
  set globalAlpha(v) { this._a = v; this.ops.push(['a', Math.round(v * this.mulA * 1000) / 1000]); } get globalAlpha() { return this._a; }
  set globalCompositeOperation(v) { this._op = v; this.ops.push(['o', String(v)]); } get globalCompositeOperation() { return this._op || 'source-over'; }
  fillRect(x, y, w, h) { this.ops.push(['r', bxnR(x), bxnR(y), bxnR(w), bxnR(h)]); }
  save() { this.stack.push([this._fs, this._a, this._op]); this.ops.push(['s']); }
  restore() { const s = this.stack.pop(); if (s) { [this._fs, this._a, this._op] = s; } this.ops.push(['R']); }
  translate(x, y) { this.ops.push(['t', bxnR(x), bxnR(y)]); }
  scale(x, y) { this.ops.push(['S', x, y]); }
  beginPath() { this.ops.push(['b']); } rect(x, y, w, h) { this.ops.push(['q', bxnR(x), bxnR(y), bxnR(w), bxnR(h)]); } clip() { this.ops.push(['c']); }
  drawImage(img, ...a) { const id = bxnImg(img); if (id) this.ops.push(['i', id, ...a.map(bxnR)]); }
  createRadialGradient(...args) { return { bxGrad: 1, kind: 'R', args, stops: [], addColorStop(o, c) { this.stops.push([o, c]); } }; }
  createLinearGradient(...args) { return { bxGrad: 1, kind: 'L', args, stops: [], addColorStop(o, c) { this.stops.push([o, c]); } }; }
  // the rest of the canvas is not used by the bosses: kept quiet so nothing breaks
  clearRect() { } moveTo() { } lineTo() { } arc() { } ellipse() { } fill() { } stroke() { } closePath() { } strokeRect() { } fillText() { } setTransform() { } resetTransform() { }
  getTransform() { return new DOMMatrix(); }
}
// each picture gets a number; the guest is sent the picture itself once
function bxnImg(img) {
  if (!img) return 0; let id = BXN.imgId.get(img);
  if (!id) { id = BXN.nextImg++; BXN.imgId.set(img, id); }
  if (!BXN.sentImg.has(id)) {
    let c = img; if (!(img instanceof HTMLCanvasElement)) { if (!img.complete || !img.naturalWidth) return 0; c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0); }
    try { BXN.newImg.push([id, c.toDataURL('image/png')]); BXN.sentImg.add(id); } catch (e) { return 0; }
  }
  return id;
}
// draw the boss, its parts and its hazards into the pretend canvas, with the camera at the world's corner
function bxnRecord(b) {
  const rec = new BxRec(), late = [], lateSave = G.lateDraw, cam = G.cam; G.lateDraw = late; G.cam = Object.assign({}, cam, { x: 0, y: 0, sx: 0, sy: 0 });
  try {
    for (const h of G.hazards) if (h instanceof BHaz && !h.dead) h.draw(rec, 0, 0);
    for (const e of G.enemies) if (e === b || (e.isPart && e.boss === b && !e.dead)) e.draw(rec, 0, 0);
  } catch (e) { } finally { G.lateDraw = lateSave; G.cam = cam; }
  const lrec = new BxRec(); for (const f of late) { try { lrec.globalAlpha = 1; f(lrec); } catch (e) { } }
  return [rec.ops, lrec.ops];
}
// a boss that fades out is drawn into the record with its alpha, not through a screen-sized picture
{ const o = Boss.prototype.draw; Boss.prototype.draw = function (ctx, cx, cy) {
  if (this.bxMirror && Net.isGuest) return bxnGuestDraw(this, ctx, cx, cy);
  if (ctx instanceof BxRec && this.bx) { const a = this.alpha === undefined ? 1 : this.alpha; if (a > 0.01 && a < 0.99) { this.alpha = 1; ctx.mulA = a; try { return o.call(this, ctx, cx, cy); } finally { this.alpha = a; ctx.mulA = 1; } } }
  return o.call(this, ctx, cx, cy);
}; }

// ---------- the host: what happens in a boss fight is passed on to the guest ----------
// while the boss (or a part, or a hazard) is acting, its messages, sounds and sparks are copied for the guest
const bxnWrap = (proto, name, test) => { const o = proto[name]; proto[name] = function () { if (test && !test(this)) return o.apply(this, arguments); BXN.relay++; try { return o.apply(this, arguments); } finally { BXN.relay--; } }; };
bxnWrap(Boss.prototype, 'update', b => !!b.bx); bxnWrap(Boss.prototype, 'onHit', b => !!b.bx);
bxnWrap(BPart.prototype, 'update'); bxnWrap(BPart.prototype, 'onHit'); bxnWrap(BHaz.prototype, 'update');
const bxnEv = (...a) => { if (BXN.relay > 0 && bxnLive() && BXN.ev.length < 240) BXN.ev.push(a); };
{ const o = UI.pop; UI.pop = function (t) { bxnEv('p', t); return o.apply(this, arguments); }; }
{ const o = UI.toast; UI.toast = function (t) { bxnEv('t', t); return o.apply(this, arguments); }; }
{ const o = UI.bossTitle; if (o) UI.bossTitle = function (a, b) { bxnEv('T', a, b); return o.apply(this, arguments); }; }
{ const o = Audio2.fx; Audio2.fx = function (...a) { bxnEv('a', ...a); return o.apply(this, a); }; }
{ const o = bxTone; bxTone = function (...a) { bxnEv('n', ...a); return o.apply(this, a); }; }
{ const o = shake; shake = function (n) { bxnEv('k', n); return o.apply(this, arguments); }; }
for (const k of ['burst', 'ring', 'dust', 'text', 'glint']) { const o = FX[k]; if (o) FX[k] = function (...a) { bxnEv('x', k, ...a); return o.apply(this, a); }; }
// a blow on the partner's lamplighter: the host's copy cannot be hurt, so the blow is sent to them
{ const o = Player.prototype.hurt; Player.prototype.hurt = function (raw, fromX) {
  if (this.remote && BXN.relay > 0 && bxnLive() && !this.downed) { if (G.frame - (this._bxHurtF || -99) >= 6) { this._bxHurtF = G.frame; Net.send({ k: 'bxHurt', d: Math.round(raw), x: Math.round(fromX === undefined ? this.cx : fromX) }); } return; }
  return o.apply(this, arguments);
}; }
// a shove (wind, a pull, a blow that throws you): the host adds it up and sends it
{ const o = moveBody; moveBody = function (b, dx, dy) { if (b && b.remote && b.char && BXN.relay > 0 && bxnLive()) { b._bxPush = (b._bxPush || [0, 0]); b._bxPush[0] += dx; b._bxPush[1] += dy || 0; return; } return o.apply(this, arguments); }; }

function bxnSend(b) {
  const [ops, late] = bxnRecord(b), parts = [], L = [];
  for (const e of G.enemies) if (e.isPart && e.boss === b && !e.dead) {
    if (!e.off) { const h = e.hurtbox(); parts.push([e.uid, bxnR(h.x), bxnR(h.y), bxnR(h.w), bxnR(h.h)]); }
    const l = e.light && e.light(); if (l && l.r) L.push([Math.round(l.x !== undefined ? l.x : e.cx), Math.round(l.y !== undefined ? l.y : e.cy), l.r, l.color, l.a === undefined ? 1 : l.a]);
  }
  const bl = b.light && b.light(); if (bl && bl.r) L.push([Math.round(b.cx), Math.round(b.cy), bl.r, bl.color, bl.a === undefined ? 1 : bl.a]);
  const hb = b.hurtbox(), ab = b.atkBox, r = G.room;
  Net.send({ k: 'bx', room: r.id, uid: b.uid, ops, late, im: BXN.newImg.splice(0), parts, hb: [bxnR(hb.x), bxnR(hb.y), bxnR(hb.w), bxnR(hb.h)], ab: ab ? [bxnR(ab.x), bxnR(ab.y), bxnR(ab.w), bxnR(ab.h)] : 0, L,
    dark: b.bxDark === undefined ? null : b.bxDark, snuff: b.snuffK === undefined ? 1 : b.snuffK, bite: b.biteT || 0, dmg: b.dmg,
    tiles: r._bxT ? [...r._bxT.keys()].map(i => [i, r.tiles[i]]) : 0, ev: BXN.ev.splice(0) });
}
{ const o = Net.tick; Net.tick = function () {
  // the boss's own moving hazards are drawn in the record; the old hazard list would show them as plain boxes
  const H = G.hazards; G.hazards = H.filter(h => !(h instanceof BHaz)); try { o.apply(this, arguments); } finally { G.hazards = H; }
  if (!bxnLive()) return; const b = G.boss;
  if (!b || !b.bx || b.dead) { if (BXN.ev.length) Net.send({ k: 'bxEv', ev: BXN.ev.splice(0) }); return; }
  const r = this.remote;
  if (r) { // snares and shoves on the partner
    if (r.bxRoot > 0) { if (!r._bxRootSent) { r._bxRootSent = 1; Net.send({ k: 'bxRoot', n: Math.round(r.bxRoot) }); } } else r._bxRootSent = 0;
    if (r._bxPush && G.frame % 2 === 0 && (Math.abs(r._bxPush[0]) > 0.05 || Math.abs(r._bxPush[1]) > 0.05)) { Net.send({ k: 'bxPush', dx: bxnR(r._bxPush[0]), dy: bxnR(r._bxPush[1]) }); r._bxPush = [0, 0]; }
  }
  if (G.frame % BXN.every === 0) bxnSend(b); else if (BXN.ev.length > 40) Net.send({ k: 'bxEv', ev: BXN.ev.splice(0) });
}; }

// ---------- the guest: replay the host's drawing ----------
function bxnReplay(ctx, ops, cx, cy) {
  ctx.save(); ctx.translate(-cx, -cy); let depth = 0;
  try {
    for (const o of ops) switch (o[0]) {
      case 'f': ctx.fillStyle = o[1]; break;
      case 'g': { const a = o[2], g = o[1] === 'R' ? ctx.createRadialGradient(a[0], a[1], a[2], a[3], a[4], a[5]) : ctx.createLinearGradient(a[0], a[1], a[2], a[3]); for (const s of o[3]) g.addColorStop(s[0], s[1]); ctx.fillStyle = g; break; }
      case 'a': ctx.globalAlpha = o[1]; break;
      case 'o': ctx.globalCompositeOperation = o[1]; break;
      case 'r': ctx.fillRect(o[1], o[2], o[3], o[4]); break;
      case 's': ctx.save(); depth++; break;
      case 'R': if (depth > 0) { ctx.restore(); depth--; } break;
      case 't': ctx.translate(o[1], o[2]); break;
      case 'S': ctx.scale(o[1], o[2]); break;
      case 'b': ctx.beginPath(); break;
      case 'q': ctx.rect(o[1], o[2], o[3], o[4]); break;
      case 'c': ctx.clip(); break;
      case 'i': { const im = BXN.imgs.get(o[1]); if (im && im.complete && im.naturalWidth) ctx.drawImage(im, ...o.slice(2)); break; }
    }
  } catch (e) { }
  while (depth-- > 0) ctx.restore(); ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function bxnGuestDraw(b, ctx, cx, cy) {
  const g = BXN.g; if (!g || g.uid !== b.uid) return;
  bxnReplay(ctx, g.ops, cx, cy);
  if (g.late.length) G.lateDraw.push(c2 => bxnReplay(c2, g.late, cx, cy));
  if (g.bite > 0 && g.bite % 10 < 5) G.lateDraw.push(c2 => { c2.fillStyle = 'rgba(80,0,20,0.25)'; c2.fillRect(0, 0, G.vw, 6); c2.fillRect(0, G.vh - 6, G.vw, 6); c2.fillRect(0, 0, 6, G.vh); c2.fillRect(G.vw - 6, 0, 6, G.vh); });
}
// the parts the guest can strike: empty boxes that pass the blow on
function bxnProxy(uid) {
  return { bxProxy: true, isBoss: true, isPart: true, uid, x: 0, y: 0, w: 1, h: 1, hp: 1, maxHp: 1, dead: false, flash: 0, st: 'fight', off: false, spawnFx: 0, stunnedT: 0, xp: 0,
    get cx() { return this.x + this.w / 2; }, get cy() { return this.y + this.h / 2; }, hurtbox() { return this; }, draw() { }, update() { }, light() { return null; }, snap() { return null; } };
}
const bxnMe = () => G.players.find(p => !p.remote && !p.downed);
function bxnClear() { for (const q of BXN.proxies.values()) q.dead = true; BXN.proxies.clear(); BXN.g = null; if (G.enemies) G.enemies = G.enemies.filter(e => !e.bxProxy); }
const bxnNum = v => typeof v === 'number' && isFinite(v);
function bxnEvent(v) {
  try {
    switch (v[0]) {
      case 'p': UI.pop(String(v[1])); break;
      case 't': UI.toast(String(v[1])); break;
      case 'T': if (UI.bossTitle) UI.bossTitle(String(v[1]), v[2] == null ? '' : String(v[2])); break;
      case 'a': Audio2.fx(String(v[1]), bxnNum(v[2]) ? v[2] : undefined); break;
      case 'n': bxTone(...v.slice(1)); break;
      case 'k': if (bxnNum(v[1])) shake(Math.min(16, v[1])); break;
      case 'x': if (['burst', 'ring', 'dust', 'text', 'glint'].includes(v[1])) FX[v[1]](...v.slice(2)); break;
    }
  } catch (e) { }
}
function bxnApply(d) {
  if (!G.room || d.room !== G.room.id || !Array.isArray(d.ops)) return;
  for (const [id, url] of d.im || []) if (typeof url === 'string' && url.startsWith('data:image/png;base64,') && !BXN.imgs.has(id)) { const im = new Image(); im.src = url; BXN.imgs.set(id, im); }
  for (const ev of d.ev || []) bxnEvent(ev);
  const b = G.enemies.find(e => e.uid === d.uid && e.isBoss && !e.isPart);
  BXN.g = d; if (!b) return;
  b.bxMirror = true; b.bxDark = d.dark; b.snuffK = d.snuff; if (bxnNum(d.dmg)) b.dmg = d.dmg;
  const live = new Set();
  for (const a of d.parts || []) { live.add(a[0]); let q = BXN.proxies.get(a[0]); if (!q) { q = bxnProxy(a[0]); BXN.proxies.set(a[0], q); } q.x = a[1]; q.y = a[2]; q.w = a[3]; q.h = a[4]; q.boss = b; if (!G.enemies.includes(q)) G.enemies.push(q); }
  for (const [uid, q] of BXN.proxies) if (!live.has(uid)) { q.dead = true; BXN.proxies.delete(uid); }
  G.enemies = G.enemies.filter(e => !(e.bxProxy && e.dead));
  // the floor the boss changed (webs, holes in the ice)
  const r = G.room, want = new Map((d.tiles || []).filter(t => Number.isInteger(t[0]) && bxnNum(t[1]) && t[0] >= 0 && t[0] < r.tiles.length));
  if (r._bxT) for (const [i, t0] of [...r._bxT]) if (!want.has(i)) { r.tiles[i] = t0; r._bxT.delete(i); }
  for (const [i, t] of want) if (r.tiles[i] !== t) bxSetTile(i % r.w, Math.floor(i / r.w), t);
}
{ const o = Net.onMsg; Net.onMsg = function (d) {
  if (!d) return;
  if (this.isHost) {
    if (d.k === 'hello') BXN.sentImg.clear();
    if (d.k === 'hitE') { const e = G.enemies.find(q => q.uid === d.uid); if (e && !e.dead && (e.isPart || e.bx)) { bxnHostHit(e, d); return; } }
  } else {
    if (d.k === 'bx') return bxnApply(d);
    if (d.k === 'bxEv') { for (const ev of d.ev || []) bxnEvent(ev); return; }
    if (d.k === 'bxHurt') { const p = bxnMe(); if (p && bxnNum(d.d)) p.hurt(clamp(d.d, 1, 999), bxnNum(d.x) ? d.x : p.cx); return; }
    if (d.k === 'bxRoot') { const p = bxnMe(); if (p && bxnNum(d.n)) p.bxRoot = Math.max(p.bxRoot || 0, clamp(d.n, 0, 120)); return; }
    if (d.k === 'bxPush') { const p = bxnMe(); if (p && bxnNum(d.dx) && bxnNum(d.dy)) moveBody(p, clamp(d.dx, -40, 40), clamp(d.dy, -40, 40)); return; }
  }
  return o.apply(this, arguments);
}; }
// the guest's blow, judged on the host where it landed (from behind, from above, while stunned)
function bxnHostHit(e, d) {
  const dmg = bxnNum(d.d) ? clamp(Math.round(d.d), 0, 99999) : 0, kb = Array.isArray(d.kb) ? d.kb.map(v => bxnNum(v) ? v : 0) : [0, 0];
  const s = G._hitPt; G._hitPt = Array.isArray(d.pt) && bxnNum(d.pt[0]) && bxnNum(d.pt[1]) ? { x: d.pt[0], y: d.pt[1], melee: !!d.pt[2], p: Net.remote } : null;
  BXN.relay++; try { hitEnemy(e, dmg, kb, !!d.c, Net.remote); } finally { BXN.relay--; G._hitPt = s; }
}
{ const o = hitEnemy; hitEnemy = function (e, d, kb, crit, src) {
  if (Net.isGuest && e && (e.bxProxy || e.bxMirror)) {
    if (e.st === 'intro' || e.dead) return; if (src && src.char && !src.remote) registerCombo(src);
    e.flash = 6; FX.burst(e.cx, e.cy, crit ? '#ffe080' : '#ffffff', 4); shake(1);
    const pt = G._hitPt; Net.send({ k: 'hitE', uid: e.uid, d, kb, c: crit ? 1 : 0, pt: pt ? [Math.round(pt.x), Math.round(pt.y), pt.melee ? 1 : 0] : null }); return;
  }
  return o.apply(this, arguments);
}; }
// the guest's copy of the boss: its hit box and attack box come from the host
{ const o = Boss.prototype.hurtbox; Boss.prototype.hurtbox = function () { if (this.bxMirror && Net.isGuest) { const h = BXN.g && BXN.g.uid === this.uid && BXN.g.hb; return h ? { x: h[0], y: h[1], w: h[2], h: h[3] } : { x: -9999, y: -9999, w: 0, h: 0 }; } return o.call(this); }; }
{ const o = Boss.prototype.light; Boss.prototype.light = function () { if (this.bxMirror && Net.isGuest) return null; return o.call(this); }; }
{ const o = guestEnemyTick; guestEnemyTick = function (e) {
  if (e.bxProxy) { if (e.flash > 0) e.flash--; return; }
  o.apply(this, arguments);
  if (!e.bxMirror || e.st === 'intro') return; const g = BXN.g;
  if (g && g.uid === e.uid && g.ab) { const box = { x: g.ab[0], y: g.ab[1], w: g.ab[2], h: g.ab[3] }; for (const p of G.players) if (!p.remote && !p.downed && overlap(p, box)) p.hurt(Math.round(e.dmg * 1.2), e.cx); }
  if (e.kind === 'fallen' && e.phase > 1) for (const p of G.players) if (!p.remote && !p.downed && p.glow > 0) p.glow = Math.max(0, p.glow - 0.05);
}; }
// the parts outlive the host's enemy list, which is sent without them; when the boss is gone, so are they
{ const o = Net.applyState; Net.applyState = function (d) {
  const b0 = G.boss, hp0 = b0 && b0.hp; o.apply(this, arguments);
  const b = G.boss; if (!b || b.dead || !BXN.g || BXN.g.uid !== b.uid) { if (BXN.proxies.size || BXN.g) bxnClear(); return; }
  b.bxMirror = true; for (const q of BXN.proxies.values()) if (!q.dead && !G.enemies.includes(q)) G.enemies.push(q);
  if (b === b0 && b.kind === 'fallen' && b.phase > 1 && b.hp < hp0) for (const p of G.players) if (!p.remote && !p.downed && p.glow !== undefined) p.glow = Math.min(p.maxGlow(), p.glow + 5); // his hits give your light back
}; }
{ const o = loadRoom; loadRoom = function () { if (Net.isGuest) bxnClear(); return o.apply(this, arguments); }; }
{ const o = collectLights; collectLights = function () { const L = o.apply(this, arguments), g = BXN.g, b = G.boss; if (Net.isGuest && g && b && b.bxMirror && !b.dead && G.room && g.room === G.room.id) for (const l of g.L || []) L.push({ x: l[0], y: l[1], r: l[2], color: l[3], a: l[4] }); return L; }; }
{ const o = updateDread; updateDread = function () { o.apply(this, arguments); const b = G.boss; if (Net.isGuest && b && b.bxMirror && !b.dead && b.bxDark != null && b.st !== 'intro') G.darken = approach(G.darken, b.bxDark, 0.02); }; }
