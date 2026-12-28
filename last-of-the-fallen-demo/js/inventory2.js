// ===== One inventory, wherever you open it from (RB / E, the pause menu, a shop, the village stash) =====
// Laid out like an old action-RPG character sheet:
//   left   your stats, with green and red numbers showing what the selected piece would change
//   middle your character with every equipment slot around them: what is worn, and what is empty
//   right  a bag with a fixed number of slots (worn gear does not use them)
// At a shop the same screen sells gear; at the Vaultkeeper in Lanternrest it moves gear into your stash.
'use strict';
const STASH_SIZE = 50, STASH_COLS = 10, STASH_PAGE = 25;
function bagItems(c) { ensureGear(c); return c.bag.filter(g => !isWorn(c, g)); }
function bagUsed(c) { return bagItems(c).length; }
function stashOf(c) { if (!Array.isArray(c.stash)) c.stash = []; c.stash = c.stash.filter(g => g && ARMOR[g.b]); return c.stash; }
function gearPrice(g) { const n = Object.keys(g.a || {}).length; return Math.max(5, Math.round(((g.def || 0) * 7 + (g.hp || 0) * 4 + n * 20 + 6) * (1 + g.r * 0.55) / 5) * 5); }
// the stats, and what they would be with a piece put on (or taken off)
const INV2_STATS = [['hp', 'Health', p => p.maxHp(), '#3ccf5a'], ['glow', 'Glow', p => p.maxGlow(), '#e8c840'], ['def', 'Defense', p => p.defense(), '#58b8c8'],
  ['dmg', 'Damage', p => p.damage(), '#d84848'], ['crit', 'Critical', p => Math.round(p.critChance() * 100), '#e07838', '%'], ['spd', 'Speed', p => Math.round(p.speed() * 100) / 100, '#a070e0']];
function inv2Stats(p) { return INV2_STATS.map(s => s[2](p)); }
function inv2StatsWith(p, c, g, off) {
  ensureGear(c); const keep = { wear: c.wear, armor: c.armor, worn: Object.assign({}, c.worn) };
  try { if (off) takeOff(c, g); else { const sl = gearSlot(g); if (sl === 'body') { c.wear = g.u; c.armor = g.b; } else c.worn[sl] = g.u; } return inv2Stats(p); }
  finally { c.wear = keep.wear; c.armor = keep.armor; c.worn = keep.worn; }
}
const INV2_DOLL = [['head', 'HEAD'], ['body', 'BODY'], ['legs', 'LEGS'], ['feet', 'FEET'], ['staff', 'STAFF'], ['fam', 'FAMILIAR'], ['tool', 'TOOL'], ['lantern', 'LANTERN']]; // two columns of four
function inv2Cons(c) { c.inv = c.inv || {}; return Object.keys(TOOLS).filter(k => TOOLS[k].consumable && (c.inv[k] || 0) > 0); }

// the one way in, used by every button and menu that opens an inventory
function openInventoryFor(p, mode, back) {
  p = p || G.players.find(q => !q.remote); if (!p) return;
  if (UI.locals().length > 1 && G.mode === 'local' && G.state === 'play') { UI.close(); p._invClosed = -99; CoopInv.add(p, mode); return; } // local co-op: on your own half of the screen
  const prev = UI.actor; UI.actor = p; try { UI.open(PANELS.inventory({ own: !back, mode: mode || 'normal', back })); } finally { UI.actor = prev; }
}

PANELS.inventory = function (o = {}) {
  const p = (UI.actor && !UI.actor.remote && UI.actor) || G.players.find(q => !q.remote) || G.players[0], c = p.char; ensureGear(c); stashOf(c);
  const mode = o.mode || 'normal', back = o.back || (o.own || o.coop ? () => UI.close() : () => UI.open(PANELS.pause()));
  const pn = { full: true, invOpts: o, title: 'Inventory', mode, p, c, zone: 'bag', cur: 0, di: 0, bi: 0, si: 0, page: 0, rects: [], onBack: back };
  if (mode === 'normal') pn.invScreen = 0; // LB / RB move to Skills, Map and Quests
  pn.close = () => { if (pn.coopSplit) { CoopInv.remove(p); return; } back(); };
  pn.handle = () => inv2Handle(pn);
  pn.draw = ctx => inv2Draw(pn, ctx);
  return pn;
};
// local co-op: the same inventory, squeezed onto your half of the screen
CoopInv.add = function (p, mode) {
  if (G.frame - (p._invClosed || -99) < 2) return; const prev = UI.actor; UI.actor = p; let pn;
  try { pn = PANELS.inventory({ own: true, coop: true, mode }); } finally { UI.actor = prev; }
  pn.coopSplit = true; pn.compact = true; delete pn.invScreen; pn.openFrame = G.frame; pn.devs = Input.owner[p.idx]; pn.zone = 'bag';
  this.open.set(p.idx, pn); Audio2.fx('menu');
};
drawInventoryCompact = function (ctx, pn, p, c, v) { if (pn.mode) inv2DrawCompact(pn, ctx, v); };
// the pause menu's Inventory opens this same screen (in co-op, on your half of the screen, like RB does)
{ const o = PANELS.pause; PANELS.pause = function () {
  const pn = o.apply(this, arguments), oi = pn.items;
  pn.items = () => oi().map(it => it && it.label === 'Inventory' ? Object.assign({}, it, { act: () => { const a = (UI.actor && !UI.actor.remote && UI.actor) || G.players.find(q => !q.remote); if (UI.locals().length > 1) openInventoryFor(a); else openInventoryFor(a, 'normal', () => UI.open(PANELS.pause())); } }) : it);
  return pn;
}; }

// ---------- what is selected ----------
function inv2Sel(pn) {
  const c = pn.c;
  if (pn.zone === 'bag') { const g = bagItems(c)[pn.cur]; return g ? { kind: 'gear', g } : null; }
  if (pn.zone === 'stash') { const g = stashOf(c)[pn.page * STASH_PAGE * (pn.compact ? 1 : 0) + pn.si]; return g ? { kind: 'stash', g } : null; }
  if (pn.zone === 'doll') { const k = INV2_DOLL[pn.di][0]; if (SLOTS.includes(k)) { const g = wornIn(c, k); return { kind: 'slot', k, g }; } return { kind: k }; }
  if (pn.zone === 'belt') { const k = inv2Cons(c)[pn.bi]; return k ? { kind: 'cons', k } : null; }
  return null;
}
// ---------- what the buttons do ----------
function inv2Act(pn, btn) {
  const p = pn.p, c = pn.c, s = inv2Sel(pn); if (!s) return;
  const confirm2 = (key, text, fn) => { if (pn._ck === key && G.frame - pn._ct < 150) { pn._ck = null; fn(); } else { pn._ck = key; pn._ct = G.frame; UI.toast(text); Audio2.fx('menu'); } };
  if (s.kind === 'gear') {
    const g = s.g, name = gearName(g);
    if (btn === 'confirm') {
      if (pn.mode === 'sell') { const v = gearPrice(g); confirm2('sell' + g.u, 'Press A again to sell the ' + name + ' for ' + v + ' glimmer.', () => { c.bag = c.bag.filter(q => q.u !== g.u); c.glimmer = (c.glimmer || 0) + v; Audio2.fx('coin'); UI.toast('Sold the ' + name + ' for ' + v + ' glimmer.'); pn.cur = Math.min(pn.cur, Math.max(0, bagUsed(c) - 1)); }); }
      else if (pn.mode === 'bank') { const st = stashOf(c); if (st.length >= STASH_SIZE) { Audio2.fx('wrong'); UI.toast('Your stash is full (' + STASH_SIZE + ').'); return; } c.bag = c.bag.filter(q => q.u !== g.u); st.push(g); Audio2.fx('chest', 0.6); UI.toast('Stored the ' + name + '.'); pn.cur = Math.min(pn.cur, Math.max(0, bagUsed(c) - 1)); }
      else { setWear(p, c, g); Audio2.fx('menu'); pn.cur = Math.min(pn.cur, Math.max(0, bagUsed(c) - 1)); }
    } else if (btn === 'alt') { dropGear(p, g); Audio2.fx('menu'); pn.cur = Math.min(pn.cur, Math.max(0, bagUsed(c) - 1)); }
    else if (btn === 'alt2') confirm2('del' + g.u, 'Press Y again to destroy the ' + name + '.', () => { c.bag = c.bag.filter(q => q.u !== g.u); p.hp = Math.min(p.hp, p.maxHp()); UI.toast(name + ' destroyed.'); Audio2.fx('wrong', 0.6); pn.cur = Math.min(pn.cur, Math.max(0, bagUsed(c) - 1)); });
    return;
  }
  if (s.kind === 'stash' && btn === 'confirm') {
    if (bagUsed(c) >= BAG_SIZE) { Audio2.fx('wrong'); UI.toast('Your bag is full (' + BAG_SIZE + ').'); return; }
    const st = stashOf(c); c.stash = st.filter(q => q.u !== s.g.u); c.bag.push(s.g); Audio2.fx('chest', 0.6); UI.toast('Took the ' + gearName(s.g) + '.'); return;
  }
  if (btn !== 'confirm') return;
  if (s.kind === 'slot') {
    if (!s.g) { UI.toast('Nothing worn on your ' + SLOT_INFO[s.k].name.toLowerCase() + '. Pick a piece from your bag.'); return; }
    if (bagUsed(c) >= BAG_SIZE) { Audio2.fx('wrong'); UI.toast('Your bag is full. Make room before taking this off.'); return; }
    setWear(p, c, null, s.k); Audio2.fx('menu'); return;
  }
  if (s.kind === 'tool' || s.kind === 'cons') {
    const list = inv2Cons(c); if (!list.length) { UI.toast('No tools to use. Buy some at the village.'); return; }
    c.toolSel = s.kind === 'cons' ? s.k : list[(list.indexOf(c.toolSel) + 1) % list.length]; Audio2.fx('menu'); UI.toast(TOOLS[c.toolSel].name + ' is your tool now.'); return;
  }
  if (s.kind === 'fam') { UI.toast('Choose who walks with you at the Familiar Keeper in Lanternrest.'); return; }
  if (s.kind === 'staff') { UI.toast('Temper your staff at the village smith for more damage.'); return; }
}
function inv2SortBag(pn, by) {
  const c = pn.c; c.bagSort = by;
  c.bag.sort(by === 'rarity' ? (a, b) => b.r - a.r || (a.u < b.u ? -1 : 1) : (a, b) => SLOTS.indexOf(gearSlot(a)) - SLOTS.indexOf(gearSlot(b)) || b.r - a.r);
  Audio2.fx('menu');
}

// ---------- moving around ----------
function inv2Handle(pn) {
  const M = a => Input.menu(a), c = pn.c, devs = Input.menuDevs || Input.owner[pn.p.idx] || [], keyP = a => devs.some(d => d.startsWith('k') && Input.devPressed(d, a));
  if (M('back') || (keyP('inventory') && pn.mode === 'normal')) { Audio2.fx('menu'); pn.close(); return; }
  if (Input.click) for (const r of pn.rects) if (Input.clickIn(r)) { r.fn(); return; }
  const bank = pn.mode === 'bank', move = (z, i) => { pn.zone = z; Audio2.fx('menu', 0.5); return i; };
  if (pn.compact) return inv2HandleCompact(pn, M);
  if (pn.zone === 'bag') {
    const col = pn.cur % 5, row = Math.floor(pn.cur / 5);
    if (M('left')) { if (col > 0) pn.cur--; else if (bank) { pn.si = move('stash', row * STASH_COLS + STASH_COLS - 1); } else pn.di = move('doll', 4 + Math.min(3, row)); }
    else if (M('right')) { if (col < 4) pn.cur++; }
    else if (M('up')) { if (row > 0) pn.cur -= 5; }
    else if (M('down')) { if (row < 4) pn.cur += 5; else move('sort'); }
  } else if (pn.zone === 'stash') {
    const col = pn.si % STASH_COLS, row = Math.floor(pn.si / STASH_COLS);
    if (M('left')) { if (col > 0) pn.si--; } else if (M('right')) { if (col < STASH_COLS - 1) pn.si++; else pn.cur = move('bag', Math.min(4, row) * 5); }
    else if (M('up')) { if (row > 0) pn.si -= STASH_COLS; } else if (M('down')) { if (row < 4) pn.si += STASH_COLS; }
  } else if (pn.zone === 'doll') {
    const col = Math.floor(pn.di / 4), row = pn.di % 4;
    if (M('left')) { if (col > 0) pn.di -= 4; } else if (M('right')) { if (col === 0) pn.di += 4; else pn.cur = move('bag', row * 5); }
    else if (M('up')) { if (row > 0) pn.di--; } else if (M('down')) { if (row < 3) pn.di++; else if (inv2Cons(c).length) pn.bi = move('belt', 0); }
  } else if (pn.zone === 'belt') {
    const n = inv2Cons(c).length;
    if (M('left')) { if (pn.bi > 0) pn.bi--; } else if (M('right')) { if (pn.bi < n - 1) pn.bi++; else pn.cur = move('bag', 20); }
    else if (M('up')) pn.di = move('doll', 3);
  } else if (pn.zone === 'sort') {
    if (M('up')) { pn.cur = 20; move('bag'); } else if (M('left') || M('right') || M('confirm')) inv2SortBag(pn, (c.bagSort || 'rarity') === 'rarity' ? 'slot' : 'rarity');
    return;
  }
  if (M('confirm')) inv2Act(pn, 'confirm'); else if (M('alt')) inv2Act(pn, 'alt'); else if (M('alt2')) inv2Act(pn, 'alt2');
}
function inv2HandleCompact(pn, M) {
  const bank = pn.mode === 'bank';
  if (pn.zone === 'doll') { if (M('left')) pn.di = Math.max(0, pn.di - 1); else if (M('right')) pn.di = Math.min(3, pn.di + 1); else if (M('down')) pn.zone = bank ? 'stash' : 'bag'; }
  else if (pn.zone === 'stash') {
    const col = pn.si % 5, row = Math.floor(pn.si / 5);
    if (M('left')) { if (col > 0) pn.si--; else if (pn.page > 0) { pn.page--; pn.si += 4; } } else if (M('right')) { if (col < 4) pn.si++; else if (pn.page < STASH_SIZE / STASH_PAGE - 1) { pn.page++; pn.si -= 4; } }
    else if (M('up')) { if (row > 0) pn.si -= 5; else pn.zone = 'doll'; } else if (M('down')) { if (row < 4) pn.si += 5; else { pn.zone = 'bag'; pn.cur = col; } }
  } else {
    pn.zone = 'bag'; const col = pn.cur % 5, row = Math.floor(pn.cur / 5);
    if (M('left')) { if (col > 0) pn.cur--; } else if (M('right')) { if (col < 4) pn.cur++; }
    else if (M('up')) { if (row > 0) pn.cur -= 5; else if (bank) { pn.zone = 'stash'; pn.si = 20 + col; } else pn.zone = 'doll'; } else if (M('down')) { if (row < 4) pn.cur += 5; }
  }
  if (M('confirm')) inv2Act(pn, 'confirm'); else if (M('alt') && pn.mode === 'normal') inv2Act(pn, 'alt'); else if (M('alt2')) inv2Act(pn, 'alt2');
}

// ---------- drawing ----------
function inv2Layout(W) {
  const n = W < 430, CS = n ? 20 : 24, GP = n ? 2 : 3, gw = 5 * CS + 4 * GP, gx = W - gw - (n ? 7 : 10), statsW = n ? 80 : 106, S = n ? 20 : 24;
  const pcx = Math.round((statsW + 6 + gx - 8) / 2);
  return { n, CS, GP, gw, gx, gy: 40, statsW, S, pcx, colX: [pcx - 36 - S - 3, pcx + 39], rowY: r => 30 + r * (n ? 30 : 34), beltY: n ? 162 : 182, tw: n ? 120 : 132,
    stashCS: n ? 18 : 24, stashGP: n ? 2 : 3, labels: n ? ['HEAD', 'BODY', 'LEGS', 'FEET', 'STAFF', 'FAM', 'TOOL', 'LAMP'] : INV2_DOLL.map(d => d[1]), names: n ? ['HP', 'GLOW', 'DEF', 'DMG', 'CRIT', 'SPD'] : INV2_STATS.map(s => s[1]) };
}
function inv2Box(ctx, x, y, w, lines, head) {
  const h = 6 + lines.length * 10;
  if (head) { const hw = textWidth(head) + 8; ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 11, hw, 11); ctx.fillStyle = '#2a2c28'; ctx.fillRect(x, y - 10, hw - 2, 10); drawText(ctx, head, x + 3, y - 8, '#e8e4d4'); }
  ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = 'rgba(16,18,20,0.97)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#e8e4d4'; ctx.fillRect(x, y, w, 1);
  lines.forEach(([t, col, r, rc], i) => { drawText(ctx, t, x + 4, y + 4 + i * 10, col || '#d8d4c4'); if (r) drawText(ctx, r, x + w - 4, y + 4 + i * 10, rc || '#d8d4c4', { align: 'right' }); });
  return h;
}
function inv2GearLines(pn, g, w) {
  const c = pn.c, A = ARMOR[g.b], L = [[gearName(g), RARITY[g.r].col], [RARITY[g.r].name + ' ' + WEIGHT[A.type].name + ' ' + SLOT_INFO[gearSlot(g)].name, '#9a9a8a'], ['Defense', '#f4f0e0', '+' + g.def], ['Health', '#f4f0e0', '+' + g.hp]];
  for (const k in g.a) L.push([AFFIX[k].text(g.a[k]), '#c8e0ff']);
  const f = fitOf(c, A.type); if (f && f.note) wrapText(f.note, w - 8).forEach(t => L.push([t, '#e0a070'])); else if (goodFit(c, g)) L.push(['A good fit for your path.', C_GOOD]);
  if (pn.mode === 'sell') L.push(['Sells for', '#e8d090', gearPrice(g) + ' glimmer', '#ffe080']);
  return L;
}
function inv2Header(pn, ctx, W) {
  const c = pn.c, p = pn.p, hit = (x, y, w, h, fn) => pn.rects.push({ x, y, w, h, fn });
  if (pn.mode === 'normal') {
    let tx = 10; tx += invPadGlyph(ctx, tx, 6, 'LB') + 6;
    invScreens().forEach((s, i) => { const on = i === 0, w = textWidth(s); drawText(ctx, s, tx, 7, on ? '#f4f0e0' : '#8a8a78', { outline: OUTLINE }); if (on) { ctx.fillStyle = '#f4f0e0'; ctx.fillRect(tx, 16, w, 1); } hit(tx - 2, 4, w + 4, 14, () => invGo(i, p, pn.invOpts)); tx += w + 10; });
    invPadGlyph(ctx, tx - 4, 6, 'RB');
  } else drawText(ctx, pn.mode === 'sell' ? 'SELL GEAR' : 'STASH  \u00B7  the Vaultkeeper keeps it safe', 10, 6, '#ffe080', { outline: OUTLINE, scale: pn.mode === 'sell' ? 2 : 1 });
  const need = XP_NEXT(c.level), x = W - 84; drawText(ctx, 'LV', x, 9, '#c8c8b8', { outline: OUTLINE }); drawText(ctx, '' + c.level, x + 12, 4, '#ffffff', { scale: 2, outline: OUTLINE });
  const bx = x + 16 + textWidth('' + c.level, 2), bw = W - 6 - bx, f = clamp(c.xp / need, 0, 1); ctx.fillStyle = OUTLINE; ctx.fillRect(bx - 1, 6, bw + 2, 5); ctx.fillStyle = '#2a2c30'; ctx.fillRect(bx, 7, bw, 3); ctx.fillStyle = '#d8d8d0'; ctx.fillRect(bx, 7, Math.round(bw * f), 3);
  drawText(ctx, c.xp + '/' + need, W - 6, 14, '#a8a898', { align: 'right' });
}
function inv2Draw(pn, ctx) {
  const W = G.vw, H = G.vh, p = pn.p, c = pn.c; pn.rects = []; const hit = (x, y, w, h, fn) => pn.rects.push({ x, y, w, h, fn });
  ensureGear(c);
  ctx.fillStyle = 'rgba(10,12,12,0.97)'; ctx.fillRect(0, 0, W, H);
  const gr = ctx.createRadialGradient(W * 0.4, H * 0.45, 10, W * 0.4, H * 0.45, W * 0.7); gr.addColorStop(0, 'rgba(70,64,40,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  inv2Header(pn, ctx, W);
  const sel = inv2Sel(pn), bank = pn.mode === 'bank';
  // ---- right: the bag, a fixed 5 x 5
  const Ly = inv2Layout(W), { CS, GP, gw, gx, gy } = Ly, items = bagItems(c), used = items.length; pn.ly = Ly;
  ctx.fillStyle = OUTLINE; ctx.fillRect(gx - 7, 21, gw + 14, 5 * (CS + GP) + 36); ctx.fillStyle = 'rgba(20,22,20,0.95)'; ctx.fillRect(gx - 6, 22, gw + 12, 5 * (CS + GP) + 34);
  ctx.drawImage(ITEM.glimmer, gx, 26); drawText(ctx, '' + (c.glimmer || 0), gx + 14, 28, '#f4f0e0', { outline: OUTLINE });
  drawText(ctx, 'BAG ' + used + '/' + BAG_SIZE, gx + gw, 28, used >= BAG_SIZE ? C_BAD : '#f4f0e0', { align: 'right', outline: OUTLINE });
  for (let k = 0; k < BAG_SIZE; k++) {
    const x = gx + (k % 5) * (CS + GP), y = gy + Math.floor(k / 5) * (CS + GP), g = items[k], on = pn.zone === 'bag' && pn.cur === k;
    invSlot(ctx, x, y, CS, on, g && RARITY[g.r].col);
    if (g) { invIcon(ctx, gearIcon(g.r, gearSlot(g)), x, y, CS); if (pn.mode === 'sell' && on) drawText(ctx, '' + gearPrice(g), x + CS - 1, y + CS - 8, '#ffe080', { align: 'right', outline: OUTLINE }); }
    hit(x, y, CS, CS, () => { if (pn.zone === 'bag' && pn.cur === k) inv2Act(pn, 'confirm'); pn.zone = 'bag'; pn.cur = k; });
  }
  { const sy = gy + 5 * (CS + GP) + 2; drawText(ctx, 'SORT', gx, sy + 2, '#a8a898');
    ['rarity', 'slot'].forEach((s, i) => { const bx = gx + 30 + i * 44, on = (c.bagSort || 'rarity') === s, z = pn.zone === 'sort'; ctx.fillStyle = OUTLINE; ctx.fillRect(bx - 1, sy - 1, 40, 12); ctx.fillStyle = on ? '#3a3e36' : '#1e2220'; ctx.fillRect(bx, sy, 38, 10); if (on && z) { ctx.fillStyle = '#ffd860'; ctx.fillRect(bx, sy + 9, 38, 1); } drawText(ctx, s.toUpperCase(), bx + 19, sy + 2, on ? '#f4f0e0' : '#7a7a6a', { align: 'center' }); hit(bx, sy, 38, 10, () => inv2SortBag(pn, s)); }); }
  if (bank) inv2DrawStash(pn, ctx, hit, Ly); else inv2DrawSheet(pn, ctx, hit, Ly, sel);
  // ---- the selected piece, beside the bag
  const tw = Ly.tw;
  if (sel && (sel.kind === 'gear' || sel.kind === 'stash')) {
    const g = sel.g, L = inv2GearLines(pn, g, tw), cell = sel.kind === 'gear' ? pn.cur : pn.si, cy = sel.kind === 'gear' ? gy + Math.floor(cell / 5) * (CS + GP) : 40 + Math.floor(cell / STASH_COLS) * (Ly.stashCS + Ly.stashGP);
    const bx = sel.kind === 'gear' ? Math.max(4, gx - 10 - tw) : Math.min(W - tw - 4, 12 + (cell % STASH_COLS) * (Ly.stashCS + Ly.stashGP) + 26), h = 6 + L.length * 10, by = clamp(cy, sel.kind === 'stash' ? 48 : 34, H - h - 20);
    inv2Box(ctx, bx, by, tw, L, sel.kind === 'stash' ? 'In your stash' : null);
    const wg = wornIn(c, gearSlot(g)); if (wg && sel.kind === 'gear' && !bank && !Ly.n) { const L2 = inv2GearLines(pn, wg, tw).slice(0, 4 + Object.keys(wg.a).length), h2 = 6 + L2.length * 10, by2 = by - h2 - 16 >= 24 ? by - h2 - 16 : Math.min(H - h2 - 18, by + h + 16); inv2Box(ctx, bx, by2, tw, L2, 'Equipped now'); }
  } else if (sel && pn.zone === 'doll') {
    const col = Math.floor(pn.di / 4), row = pn.di % 4, sx = Ly.colX[col], sy = Ly.rowY(row);
    let L;
    if (sel.kind === 'slot') L = sel.g ? inv2GearLines(pn, sel.g, tw).concat([['A: take it off', '#9a9a8a']]) : [[SLOT_INFO[sel.k].name + ': empty', '#9a9a8a'], ['Wear a piece from your bag.', '#d8d4c4']];
    else if (sel.kind === 'staff') L = [['Lantern Staff', '#ffe8b0'], ['Damage', '#f4f0e0', '' + p.damage()], ['Tempered', '#f4f0e0', '+' + (c.temper || 0) * 2], ['Temper it at the village smith.', '#9a9a8a']];
    else if (sel.kind === 'fam') { const f = c.activeFam; L = f ? [[FAMILIARS[f].name, FAMILIARS[f].color], ...wrapText(FAMILIARS[f].buff, tw - 8).map(t => [t, '#d8d4c4']), [(c.familiars || []).length + ' familiars found', '#9a9a8a']] : [['No familiar', '#9a9a8a'], ['Find them caged in dungeons.', '#d8d4c4']]; }
    else if (sel.kind === 'tool') { const k = c.toolSel, T = k && TOOLS[k]; L = T ? [[T.name, C_HI], ['Carrying', '#f4f0e0', 'x' + (c.inv[k] || 0)], ...wrapText(T.desc, tw - 8).slice(0, 3).map(t => [t, '#d8d4c4']), ['A: switch tool', '#9a9a8a']] : [['No tool', '#9a9a8a']]; }
    else L = [['Lantern', LIGHT_COLORS[c.look.light] || C_HI], ['Its colour was chosen at the', '#d8d4c4'], ['Mirror of Self.', '#d8d4c4']];
    const h = 6 + L.length * 10, bx = clamp(col ? sx - tw - 6 : sx + Ly.S + 6, 4, W - tw - 4), by = clamp(sy, 24, H - h - 20); inv2Box(ctx, bx, by, tw, L);
  } else if (sel && sel.kind === 'cons') {
    const T = TOOLS[sel.k], L = [[T.name, C_HI], ['Carrying', '#f4f0e0', 'x' + (c.inv[sel.k] || 0)], ...wrapText(T.desc, tw - 8).slice(0, 4).map(t => [t, '#d8d4c4'])], h = 6 + L.length * 10; inv2Box(ctx, Math.max(4, gx - 10 - tw), H - h - 22, tw, L);
  }
  // ---- what the buttons do
  const hy = H - 13; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, hy - 4, W, 17);
  const z = pn.zone, hints = z === 'bag' ? (pn.mode === 'sell' ? [['A', 'Sell'], ['Y', 'Destroy'], ['B', 'Back']] : bank ? [['A', 'Store'], ['B', 'Close']] : [['A', 'Wear'], ['X', 'Drop'], ['Y', 'Destroy'], ['LB', 'Screens'], ['B', 'Close']])
    : z === 'stash' ? [['A', 'Take'], ['B', 'Close']] : z === 'doll' ? [['A', sel && sel.kind === 'slot' ? 'Take off' : sel && sel.kind === 'tool' ? 'Switch' : 'Info'], ['B', 'Close']] : z === 'belt' ? [['A', 'Make it your tool'], ['B', 'Close']] : [['A', 'Sort'], ['B', 'Close']];
  let hx = 8; for (const [b, t] of hints) { hx += invPadGlyph(ctx, hx, hy, b) + 3; if (b === 'LB') hx += invPadGlyph(ctx, hx, hy, 'RB') + 3; drawText(ctx, t, hx, hy + 1, '#d8d8c8', { outline: OUTLINE }); hx += textWidth(t) + 9; }
}
// stats on the left, the character with its slots in the middle, the belt of consumables underneath
function inv2DrawSheet(pn, ctx, hit, Ly, sel) {
  const p = pn.p, c = pn.c, now = inv2Stats(p);
  let after = null;
  if (sel && sel.kind === 'gear') after = inv2StatsWith(p, c, sel.g, false);
  else if (sel && sel.kind === 'slot' && sel.g) after = inv2StatsWith(p, c, sel.g, true);
  const sw = Ly.statsW, st = Ly.n ? 17 : 19; drawText(ctx, 'STATS', 8, 24, '#a8a898', { outline: OUTLINE }); ctx.fillStyle = '#5a5a4e'; ctx.fillRect(8, 32, sw - 2, 1);
  INV2_STATS.forEach(([k, name, , col, suf], i) => {
    const y = 36 + i * st; drawStatIcon(ctx, 15, y + 7, col, k); drawText(ctx, Ly.names[i], 27, y + 1, '#d8d8c8', { outline: OUTLINE }); drawText(ctx, now[i] + (suf || ''), 27, y + 9, '#ffffff', { outline: OUTLINE });
    if (after) { const d = Math.round((after[i] - now[i]) * 100) / 100; if (d) drawText(ctx, (d > 0 ? '+' : '') + d + (suf || ''), sw + 6, y + 9, d > 0 ? C_GOOD : C_BAD, { align: 'right', outline: OUTLINE }); }
  });
  if (after) drawText(ctx, sel.kind === 'slot' ? 'if off' : 'if worn', sw + 6, 24, '#9a9a8a', { align: 'right' });
  const sk = Object.keys(STATS); sk.forEach((k, i) => drawText(ctx, STATS[k].slice(0, 3).toUpperCase() + ' ' + c.stats[k], 8 + (i % 2) * (Ly.n ? 38 : 54), 36 + 6 * st + 6 + Math.floor(i / 2) * 10, '#b8b8a8'));
  if (c.statPts) wrapText(c.statPts + ' points to spend at a shrine', sw).forEach((t, i) => drawText(ctx, t, 8, 36 + 6 * st + 38 + i * 9, C_HI));
  // the character, big, with the slots around them
  const pcx = Ly.pcx, set = wandererFrames(c.look), fr = set.idle[Math.floor(G.frame / 12) % set.idle.length].c;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(pcx - 18, 100, 36, 3);
  ctx.drawImage(fr, pcx - 36, 30, 72, 72);
  drawText(ctx, c.name || 'Wanderer', pcx, 108, '#f4f0e0', { align: 'center', outline: OUTLINE }); drawText(ctx, CLASSES[c.cls] ? CLASSES[c.cls].name : '', pcx, 117, '#a8a898', { align: 'center', outline: OUTLINE });
  INV2_DOLL.forEach(([k], i) => { let label;
    const col = Math.floor(i / 4), row = i % 4, x = Ly.colX[col], y = Ly.rowY(row), on = pn.zone === 'doll' && pn.di === i, S = Ly.S; label = Ly.labels[i];
    let rc = null;
    if (SLOTS.includes(k)) { const g = wornIn(c, k); rc = g && RARITY[g.r].col; invSlot(ctx, x, y, S, on, rc); if (g) invIcon(ctx, gearIcon(g.r, k), x, y, S); else { ctx.globalAlpha = 0.2; invIcon(ctx, gearIcon(0, k), x, y, S); ctx.globalAlpha = 1; } }
    else if (k === 'staff') { invSlot(ctx, x, y, S, on, '#ffe8b0'); ctx.fillStyle = '#5a3e24'; for (let t = 0; t < 16; t++) ctx.fillRect(x + 5 + t, y + 20 - t, 2, 1); ctx.fillStyle = '#2e2a2c'; ctx.fillRect(x + 16, y + 3, 6, 7); ctx.fillStyle = LIGHT_COLORS[c.look.light] || '#ffd070'; ctx.fillRect(x + 17, y + 4, 4, 5); if (c.temper) drawText(ctx, '+' + c.temper * 2, x + S - 1, y + S - 8, '#ffffff', { align: 'right', outline: OUTLINE }); }
    else if (k === 'fam') { const f = c.activeFam && !(c.famDead && c.famDead[c.activeFam]) ? c.activeFam : null; invSlot(ctx, x, y, S, on, f && FAMILIARS[f].color); if (f) ctx.drawImage(familiarSprites(f)[Math.floor(G.frame / 10) % 3].c, x + 3, y + 2); }
    else if (k === 'tool') { const t = c.toolSel && (c.inv[c.toolSel] || 0) > 0 ? c.toolSel : null; invSlot(ctx, x, y, S, on, t && '#ffd860'); if (t) { invIcon(ctx, ITEM[t], x, y, S, ITEM[t] && ITEM[t].width <= 10 ? 2 : 1); drawText(ctx, '' + c.inv[t], x + S - 1, y + S - 8, '#ffffff', { align: 'right', outline: OUTLINE }); } }
    else { const lc = LIGHT_COLORS[c.look.light]; invSlot(ctx, x, y, S, on, lc); ctx.fillStyle = '#2e2a2c'; ctx.fillRect(x + 10, y + 4, 4, 2); ctx.fillRect(x + 8, y + 6, 8, 12); ctx.fillStyle = lc; ctx.fillRect(x + 9, y + 7, 6, 10); ctx.fillStyle = '#fff6d8'; ctx.fillRect(x + 11, y + 10, 2, 3); }
    drawText(ctx, label, x + S / 2, y + S + 2, rc || '#8a8a78', { align: 'center', outline: OUTLINE });
    hit(x, y, S, S, () => { if (pn.zone === 'doll' && pn.di === i) inv2Act(pn, 'confirm'); pn.zone = 'doll'; pn.di = i; });
  });
  // the belt: consumables you carry
  const cons = inv2Cons(c), by = Ly.beltY; drawText(ctx, 'BELT', pcx, by - 10, '#a8a898', { align: 'center', outline: OUTLINE });
  for (let i = 0; i < 4; i++) { const x = pcx - 49 + i * 25, k = cons[i], on = pn.zone === 'belt' && pn.bi === i; invSlot(ctx, x, by, 22, on, k && c.toolSel === k ? '#ffd860' : null); if (k) { invIcon(ctx, ITEM[k], x, by, 22, ITEM[k] && ITEM[k].width <= 10 ? 2 : 1); drawText(ctx, '' + c.inv[k], x + 20, by + 13, '#ffffff', { align: 'right', outline: OUTLINE }); hit(x, by, 22, 22, () => { if (pn.zone === 'belt' && pn.bi === i) inv2Act(pn, 'confirm'); pn.zone = 'belt'; pn.bi = i; }); } }
}
// the stash: 50 slots that stay in Lanternrest
function inv2DrawStash(pn, ctx, hit, Ly) {
  const c = pn.c, st = stashOf(c), CS = Ly.stashCS, GP = Ly.stashGP, x0 = 8, y0 = 40;
  drawText(ctx, 'YOUR STASH ' + st.length + '/' + STASH_SIZE, x0, 28, st.length >= STASH_SIZE ? C_BAD : '#f4f0e0', { outline: OUTLINE });
  wrapText('Gear left here is safe, and it does not use bag slots. Move pieces with A.', Ly.gx - 20).forEach((t, i) => drawText(ctx, t, x0, y0 + 5 * (CS + GP) + 4 + i * 10, '#9a9a8a'));
  for (let k = 0; k < STASH_SIZE; k++) {
    const x = x0 + (k % STASH_COLS) * (CS + GP), y = y0 + Math.floor(k / STASH_COLS) * (CS + GP), g = st[k], on = pn.zone === 'stash' && pn.si === k;
    invSlot(ctx, x, y, CS, on, g && RARITY[g.r].col); if (g) invIcon(ctx, gearIcon(g.r, gearSlot(g)), x, y, CS);
    hit(x, y, CS, CS, () => { if (pn.zone === 'stash' && pn.si === k) inv2Act(pn, 'confirm'); pn.zone = 'stash'; pn.si = k; });
  }
}
// ---------- the half-screen version for local co-op ----------
function inv2DrawCompact(pn, ctx, v) {
  const X = v.x, Y = v.y, W = v.w, H = v.h, p = pn.p, c = pn.c, bank = pn.mode === 'bank'; pn.rects = []; const hit = (x, y, w, h, fn) => pn.rects.push({ x, y, w, h, fn });
  ensureGear(c);
  ctx.fillStyle = 'rgba(10,12,12,0.96)'; ctx.fillRect(X, Y, W, H);
  const used = bagUsed(c);
  drawText(ctx, 'P' + (p.idx + 1) + ' ' + (c.name || ''), X + 5, Y + 4, PCOL[p.idx], { outline: OUTLINE });
  drawText(ctx, 'BAG ' + used + '/' + BAG_SIZE, X + W - 5, Y + 4, used >= BAG_SIZE ? C_BAD : '#d8d8c8', { align: 'right', outline: OUTLINE });
  drawText(ctx, pn.mode === 'sell' ? 'SELL GEAR' : bank ? 'STASH' : (c.glimmer || 0) + ' glimmer', X + W / 2, Y + 4, pn.mode === 'normal' ? '#e8d090' : '#ffe080', { align: 'center', outline: OUTLINE });
  // worn armor, one slot each
  const ss = 20, sx0 = X + Math.round(W / 2) - 2 * (ss + 4) + 2;
  SLOTS.forEach((sl, i) => { const x = sx0 + i * (ss + 4), y = Y + 15, g = wornIn(c, sl), on = pn.zone === 'doll' && pn.di === i; invSlot(ctx, x, y, ss, on, g && RARITY[g.r].col); if (g) invIcon(ctx, gearIcon(g.r, sl), x, y, ss); else { ctx.globalAlpha = 0.2; invIcon(ctx, gearIcon(0, sl), x, y, ss); ctx.globalAlpha = 1; } hit(x, y, ss, ss, () => { if (pn.zone === 'doll' && pn.di === i) inv2Act(pn, 'confirm'); pn.zone = 'doll'; pn.di = i; }); });
  // grids sized to fit this half
  const rowsAll = bank ? 10 : 5, top = Y + 40, room = H - 40 - 16 - (bank ? 18 : 44), gap = 2, cs = clamp(Math.floor((Math.min(W - 12, room * 5 / rowsAll) + gap) / 5) - gap, 10, 22), gw = 5 * cs + 4 * gap, gx = X + Math.round((W - gw) / 2);
  const grid = (y0, list, zone, curK, base) => { for (let k = 0; k < 25; k++) { const x = gx + (k % 5) * (cs + gap), y = y0 + Math.floor(k / 5) * (cs + gap), g = list[base + k], on = pn.zone === zone && curK === k; invSlot(ctx, x, y, cs, on, g && RARITY[g.r].col); if (g) invIcon(ctx, gearIcon(g.r, gearSlot(g)), x, y, cs, cs < 18 ? 0.75 : 1); hit(x, y, cs, cs, () => { if (pn.zone === zone && curK === k) inv2Act(pn, 'confirm'); pn.zone = zone; if (zone === 'bag') pn.cur = k; else pn.si = k; }); } return y0 + 5 * (cs + gap); };
  let y = top;
  if (bank) { drawText(ctx, 'STASH ' + (pn.page + 1) + '/2', gx, y - 9, '#a8a898'); y = grid(y, stashOf(c), 'stash', pn.si, pn.page * STASH_PAGE) + 10; drawText(ctx, 'BAG', gx, y - 9, '#a8a898'); }
  y = grid(y, bagItems(c), 'bag', pn.cur, 0) + 3;
  // the selected piece and what it would change
  const sel = inv2Sel(pn), L = [];
  if (sel && sel.g) {
    const g = sel.g; L.push([gearName(g), RARITY[g.r].col, pn.mode === 'sell' ? gearPrice(g) + ' gl' : '', '#ffe080']);
    if (!bank && (sel.kind === 'gear' || sel.kind === 'slot')) { const now = inv2Stats(p), after = inv2StatsWith(p, c, g, sel.kind === 'slot'), parts = []; INV2_STATS.forEach(([k, name], i) => { const d = Math.round((after[i] - now[i]) * 100) / 100; if (d) parts.push([name + (d > 0 ? ' +' : ' ') + d, d > 0 ? C_GOOD : C_BAD]); });
      if (parts.length) for (let i = 0; i < parts.length; i += 2) L.push([parts[i][0], parts[i][1], parts[i + 1] ? parts[i + 1][0] : '', parts[i + 1] ? parts[i + 1][1] : null]); else L.push(['No change to your stats', '#9a9a8a']); }
    else L.push(['Defense +' + g.def + '  Health +' + g.hp, '#d8d4c4']);
  } else if (sel && sel.kind === 'slot') L.push([SLOT_INFO[sel.k].name + ': empty', '#9a9a8a']);
  const rows = Math.max(0, Math.floor((Y + H - 16 - y) / 10));
  if (L.length && rows) inv2Box(ctx, X + 5, y, W - 10, L.slice(0, rows));
  const hy = Y + H - 12; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(X, hy - 3, W, 15);
  const hints = pn.zone === 'bag' ? (pn.mode === 'sell' ? [['A', 'Sell'], ['B', 'Back']] : bank ? [['A', 'Store'], ['B', 'Close']] : [['A', 'Wear'], ['X', 'Drop'], ['B', 'Close']]) : pn.zone === 'stash' ? [['A', 'Take'], ['B', 'Close']] : [['A', 'Take off'], ['B', 'Close']];
  const ld = Input.lastDevice; Input.lastDevice = (Input.owner[p.idx] || [])[0] || ld;
  try { let hx = X + 5; for (const [b, t] of hints) { hx += invPadGlyph(ctx, hx, hy, b) + 3; drawText(ctx, t, hx, hy + 1, '#d8d8c8', { outline: OUTLINE }); hx += textWidth(t) + 8; } } finally { Input.lastDevice = ld; }
}

// ---------- selling at the shops ----------
{ const o = PANELS.shop; PANELS.shop = function (so) {
  const pn = o.apply(this, arguments), oi = pn.items, pl = (UI.actor && !UI.actor.remote && UI.actor) || G.players.find(q => !q.remote);
  pn.items = () => { const it = oi(), at = Math.max(0, it.length - 1); it.splice(at, 0, { label: 'Sell gear', value: () => bagUsed(pl.char) + ' in bag', vcol: C_HI, descr: 'Sell armor from your bag for glimmer. Take a piece off first if you want to sell what you wear.', k: 'sell', act: () => openInventoryFor(pl, 'sell', UI.locals().length > 1 ? null : () => UI.open(PANELS.shop(so))) }); return it; };
  return pn;
}; }
// ---------- the Vaultkeeper: a stash in Lanternrest ----------
{ const o = buildVillage; buildVillage = function (r) {
  const room = o.apply(this, arguments), base = 19;
  room.ents.push({ type: 'npc', tx: 53, ty: base - 1, x: 53 * TS, y: (base - 1) * TS, role: 'bank', name: 'Vaultkeeper Odile', lines: ['Leave what you cannot carry. I keep it dry, I keep it safe, and I never ask where it came from.'], look: { pack: 'pilgrim', cloak: 7, trim: 2, eye: 3, lantern: 1, light: 2 } });
  room.ents.push({ type: 'structure', tx: 55, ty: base - 1, x: 55 * TS, y: (base - 1) * TS, kind: 'p_crate', variant: 3, behind: true });
  return room;
}; }
{ const N = ENT.npc.prototype, oi = N.init, ox = N.interact;
  N.init = function () { const r = oi.apply(this, arguments); if (this.role === 'bank') this.prompt = 'Stash'; return r; };
  N.interact = function (p) {
    if (this.role !== 'bank') return ox.apply(this, arguments);
    const who = (p && !p.remote && p) || UI.actor || G.players.find(q => !q.remote);
    UI.converse(this.name, { say: this.lines[0], opts: [{ t: 'Open my stash.', act: () => openInventoryFor(who, 'bank', UI.locals().length > 1 ? null : () => UI.close()) }, { t: 'Never mind.', act: () => UI.close() }] });
  };
}

// ---------- local co-op: the full inventory screen, the very same layout, shrunk onto your half of the split screen ----------
// (drawn after the picture is scaled up to the window, so the shrunk text stays sharp)
{ const o = CoopInv.add; CoopInv.add = function (p, mode) {
  const r = o.apply(this, arguments), pn = this.open.get(p.idx);
  if (pn && pn.coopSplit) { pn.compact = false; pn.shrunk = true; pn.zone = 'bag'; pn.cur = 0; /* starts in the bag, like the full screen */ }
  return r;
}; }
{ const o = drawInventoryCompact; drawInventoryCompact = function (ctx, pn, p, c, v) {
  if (!pn.shrunk) return o.apply(this, arguments);
  ctx.fillStyle = 'rgba(10,12,12,0.97)'; ctx.fillRect(v.x, v.y, v.w, v.h); // the half behind the shrunk screen
  pn._view = v;
}; }
let coopInvBuf = null;
{ const o = render; render = function () {
  o.apply(this, arguments);
  if (G.state !== 'play' || typeof CoopInv === 'undefined' || !CoopInv.open.size || !Split.on) return;
  const L = UI.locals(), S = G.scale;
  L.forEach((p, i) => {
    const pn = CoopInv.open.get(p.idx), v = Split.views[i]; if (!pn || !pn.shrunk || !v) return;
    if (!coopInvBuf || coopInvBuf.c.width !== G.vw || coopInvBuf.c.height !== G.vh) coopInvBuf = makeCanvas(G.vw, G.vh);
    const bx = coopInvBuf.x; bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalAlpha = 1; bx.clearRect(0, 0, G.vw, G.vh);
    const prev = UI.actor; UI.actor = p; try { inv2Draw(pn, bx); } finally { UI.actor = prev; }
    const k = Math.min(v.w / G.vw, (v.h - 12) / G.vh), w = G.vw * k, h = G.vh * k, ox = v.x + (v.w - w) / 2, oy = v.y + 12 + (v.h - 12 - h) / 2;
    pn.rects = pn.rects.map(r => Object.assign({}, r, { x: ox + r.x * k, y: oy + r.y * k, w: r.w * k, h: r.h * k })); // clicks land where the shrunk buttons are
    screenX.save(); screenX.fillStyle = 'rgb(10,12,12)'; screenX.fillRect(Math.round(v.x * S), Math.round(v.y * S), Math.round(v.w * S), Math.round(v.h * S)); // nothing from the game or its messages shows through
    screenX.setTransform(S, 0, 0, S, 0, 0); drawText(screenX, 'P' + (p.idx + 1) + '  ' + (p.char.name || ''), v.x + 5, v.y + 3, PCOL[p.idx], { outline: OUTLINE }); screenX.setTransform(1, 0, 0, 1, 0, 0);
    screenX.imageSmoothingEnabled = true; screenX.imageSmoothingQuality = 'high';
    screenX.drawImage(coopInvBuf.c, 0, 0, G.vw, G.vh, Math.round(ox * S), Math.round(oy * S), Math.round(w * S), Math.round(h * S));
    screenX.restore();
  });
}; }
