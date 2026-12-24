// ===== Inventory screen: tabs, stats, a character preview, equipment slots, an item grid with comparison, button hints =====
'use strict';
function invScreens() { return ['INVENTORY', 'SKILLS', 'MAP', 'QUESTS'].concat(UI.locals().length > 1 || Net.connected || Lobby.on ? ['TRADE'] : []); }
function invGo(i, p, o) { const S = [null, () => UI.open(PANELS.tree({ back: () => UI.open(PANELS.inventory(o)) })), () => UI.open(PANELS.map()), () => UI.open(PANELS.quests()), () => UI.open(PANELS.tradeWith({ p }))][i]; if (S) { Audio2.fx('menu'); S(); if (UI.panel && !UI.panel.split) { UI.panel.invScreen = i; UI.panel.invOpts = o; } } }
const INV_CATS = [{ k: 'armor', name: 'ARMOR' }, { k: 'items', name: 'ITEMS' }, { k: 'fams', name: 'FAMILIARS' }];
const INV_COLS = 5, INV_ROWS = 5, INV_CELL = 22, INV_GAP = 3;

// tiny pixel helpers
function pxDisc(ctx, cx, cy, r, col) { ctx.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.8)); ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }
function pxMap(ctx, x, y, rows, col) { ctx.fillStyle = col; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') ctx.fillRect(x + i, y + j, 1, 1); }); }
const STAT_GLYPH = {
  hp: ['..#..', '..#..', '#####', '..#..', '..#..'],
  glow: ['..#..', '.##..', '.###.', '#####', '.###.'],
  def: ['#####', '#####', '#####', '.###.', '..#..'],
  dmg: ['....#', '...#.', '#.#..', '.#...', '#.#..'],
  crit: ['..#..', '#.#.#', '.###.', '#.#.#', '..#..'],
  spd: ['..##.', '.##..', '####.', '..##.', '.##..']
};
function drawStatIcon(ctx, cx, cy, col, kind) {
  pxDisc(ctx, cx, cy, 7, OUTLINE); pxDisc(ctx, cx, cy, 6, col); pxDisc(ctx, cx, cy, 5, '#12141a'); pxDisc(ctx, cx, cy, 4, shade(col, -0.65));
  pxMap(ctx, cx - 2, cy - 2, STAT_GLYPH[kind], col);
}
function invPadGlyph(ctx, x, y, b) { // a controller button, or the matching key on a keyboard
  const pad = Input.lastDevice && Input.lastDevice.startsWith('pad');
  if (!pad) { const k = { A: 'Enter', B: 'Esc', X: 'X', Y: 'Y', LB: 'Q', RB: 'E' }[b] || b, w = textWidth(k) + 6; ctx.fillStyle = OUTLINE; ctx.fillRect(x, y - 1, w, 10); ctx.fillStyle = '#3a3a44'; ctx.fillRect(x + 1, y, w - 2, 8); ctx.fillStyle = '#5a5a66'; ctx.fillRect(x + 1, y, w - 2, 1); drawText(ctx, k, x + 3, y + 1, '#e8e8f0'); return w; }
  if (b === 'LB' || b === 'RB') { ctx.fillStyle = OUTLINE; ctx.fillRect(x, y - 1, 15, 10); ctx.fillStyle = '#4a4a54'; ctx.fillRect(x + 1, y, 13, 8); ctx.fillStyle = '#6a6a76'; ctx.fillRect(x + 1, y, 13, 1); drawText(ctx, b, x + 2, y + 1, '#ffffff'); return 15; }
  const col = { A: '#4caf50', B: '#d84a4a', X: '#3a7ee0', Y: '#e0b030' }[b]; pxDisc(ctx, x + 4, y + 4, 5, OUTLINE); pxDisc(ctx, x + 4, y + 4, 4, col); pxDisc(ctx, x + 4, y + 3, 2, shade(col, 0.15)); drawText(ctx, b, x + 2, y + 1, '#ffffff'); return 10;
}
function invSlot(ctx, x, y, s, sel, col) {
  ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, s + 2, s + 2); ctx.fillStyle = '#1a1c24'; ctx.fillRect(x, y, s, s); ctx.fillStyle = '#262a34'; ctx.fillRect(x, y, s, 1); ctx.fillRect(x, y, 1, s); ctx.fillStyle = '#0e1016'; ctx.fillRect(x, y + s - 1, s, 1); ctx.fillRect(x + s - 1, y, 1, s);
  if (col) { ctx.fillStyle = col; ctx.fillRect(x, y + s - 2, s, 1); ctx.globalAlpha = 0.12; ctx.fillRect(x + 1, y + 1, s - 2, s - 3); ctx.globalAlpha = 1; }
  if (sel) { ctx.fillStyle = G.frame % 40 < 28 ? '#ffd860' : '#c8a040'; ctx.fillRect(x - 2, y - 2, s + 4, 1); ctx.fillRect(x - 2, y + s + 1, s + 4, 1); ctx.fillRect(x - 2, y - 2, 1, s + 4); ctx.fillRect(x + s + 1, y - 2, 1, s + 4); }
}
function invIcon(ctx, ic, x, y, s, k = 1) { if (!ic) return; const w = ic.width * k, h = ic.height * k; ctx.drawImage(ic, Math.round(x + (s - w) / 2), Math.round(y + (s - h) / 2), w, h); }

{ const old = PANELS.inventory; PANELS.inventory = function (o = {}) {
  const base = old.call(this, o); if (UI.splitMode && UI.splitMode() && !o.coop) return base; // side-by-side menus keep the list; co-op split screen (o.coop) gets the compact screen
  const p = (UI.actor && !UI.actor.remote && UI.actor) || G.players.find(q => !q.remote) || G.players[0], c = p.char; ensureGear(c);
  const pn = { full: true, invScreen: 0, invOpts: o, title: 'Inventory', cat: 0, cur: 0, zone: 'grid', zi: 0, sortBy: 'rarity', items: base.items, onBack: base.onBack, devs: base.devs, rects: [] };
  const close = () => { if (pn.coopSplit) { CoopInv.remove(p); return; } (base.onBack || (() => UI.close()))(); };
  // the cells of the current tab
  pn.cells = () => {
    const k = INV_CATS[pn.cat].k;
    if (k === 'armor') {
      const list = c.bag.slice().sort(pn.sortBy === 'rarity' ? (a, b) => b.r - a.r || (a.u < b.u ? -1 : 1) : (a, b) => SLOTS.indexOf(gearSlot(a)) - SLOTS.indexOf(gearSlot(b)) || WTYPES.indexOf(ARMOR[a.b].type) - WTYPES.indexOf(ARMOR[b.b].type) || b.r - a.r);
      return list.map(g => ({ g, icon: gearIcon(g.r, gearSlot(g)), name: gearName(g), col: RARITY[g.r].col, worn: isWorn(c, g),
        act: () => { setWear(p, c, isWorn(c, g) ? null : g, gearSlot(g)); Audio2.fx('menu'); },
        alt: () => { dropGear(p, g); Audio2.fx('menu'); },
        alt2: () => { if (p._delU === g.u && G.frame - p._delT < 150) { takeOff(c, g); c.bag = c.bag.filter(q => q.u !== g.u); p.hp = Math.min(p.hp, p.maxHp()); p._delU = null; UI.toast(gearName(g) + ' destroyed.'); Audio2.fx('wrong', 0.6); } else { p._delU = g.u; p._delT = G.frame; UI.toast('Press Y again to destroy the ' + gearName(g) + '.'); } } }));
    }
    if (k === 'fams') return (c.familiars || []).map(f => ({ fam: f, name: FAMILIARS[f].name, col: c.famDead && c.famDead[f] ? C_BAD : FAMILIARS[f].color, status: c.famDead && c.famDead[f] ? 'Fallen' : c.activeFam === f ? 'With you' : 'Resting with the Keeper', desc: FAMILIARS[f].buff + '  ' + FAMILIARS[f].lore }));
    const skip = ['Glimmer', 'Armor bag', 'Skill tree', 'Trade with a player', 'Close', 'Back'];
    return base.items().filter(r => r && r.icon && !r.fam && !r.lcol && !skip.includes(r.label)).map(r => ({ icon: r.icon, name: r.label, value: r.value ? r.value() : '', desc: r.desc || '', act: r.act, alt: r.alt, alt2: r.alt2 }));
  };
  const go = i => invGo(i, p, o);
  pn.handle = () => {
    const M = a => Input.menu(a), cells = pn.cells(), n = INV_COLS * INV_ROWS;
    const devs = Input.menuDevs || Input.owner[p.idx] || [], padP = a => devs.some(d => d.startsWith('pad') && Input.devPressed(d, a)), keyP = a => devs.some(d => d.startsWith('k') && Input.devPressed(d, a));
    if (M('back') || keyP('inventory')) { Audio2.fx('menu'); close(); return; }
    // the mouse: click a tab, a cell, a sort button or a screen
    if (Input.click) for (const r of pn.rects) if (Input.clickIn(r)) { r.fn(); return; }
    if (pn.zone === 'screens') {
      if (M('left')) pn.zi = Math.max(0, pn.zi - 1); if (M('right')) pn.zi = Math.min(invScreens().length - 1, pn.zi + 1);
      if (M('down')) { pn.zone = 'cats'; pn.zi = pn.cat; } if (M('confirm')) go(pn.zi); return;
    }
    if (pn.zone === 'cats') {
      if (M('left')) { pn.cat = (pn.cat + INV_CATS.length - 1) % INV_CATS.length; pn.cur = 0; Audio2.fx('menu'); } if (M('right')) { pn.cat = (pn.cat + 1) % INV_CATS.length; pn.cur = 0; Audio2.fx('menu'); }
      if (M('up') && !pn.compact) { pn.zone = 'screens'; pn.zi = 0; } if (M('down') || M('confirm')) pn.zone = 'grid'; return;
    }
    if (pn.zone === 'sort') {
      if (M('left') || M('right')) { pn.sortBy = pn.sortBy === 'rarity' ? 'type' : 'rarity'; Audio2.fx('menu'); }
      if (M('up')) pn.zone = 'grid'; if (M('confirm')) { pn.sortBy = pn.sortBy === 'rarity' ? 'type' : 'rarity'; Audio2.fx('menu'); } return;
    }
    // the grid
    let cur = pn.cur; const col = cur % INV_COLS, row = Math.floor(cur / INV_COLS);
    // past the left or right edge of the grid: the previous or next page (Armor, Items, Familiars)
    const turnPage = d => { pn.cat = (pn.cat + d + INV_CATS.length) % INV_CATS.length; pn.cur = row * INV_COLS + (d > 0 ? 0 : INV_COLS - 1); Audio2.fx('menu'); };
    if (M('left')) { if (col > 0) cur--; else { turnPage(-1); return; } }
    if (M('right')) { if (col < INV_COLS - 1) cur++; else { turnPage(1); return; } }
    if (M('up')) { if (row > 0) cur -= INV_COLS; else { pn.zone = 'cats'; return; } }
    if (M('down')) { if (row < INV_ROWS - 1) cur += INV_COLS; else if (INV_CATS[pn.cat].k === 'armor' && !pn.compact) { pn.zone = 'sort'; return; } }
    if (cur !== pn.cur) { pn.cur = clamp(cur, 0, n - 1); Audio2.fx('menu', 0.5); }
    const it = cells[pn.cur];
    if (it && M('confirm') && it.act) it.act(); else if (it && M('alt') && it.alt) it.alt(); else if (it && M('alt2') && it.alt2) it.alt2();
  };
  pn.draw = (ctx) => drawInventoryScreen(ctx, pn, p, c);
  return pn;
}; }

{ const dp = UI.drawPanel; UI.drawPanel = function (ctx, p, area) { if (p && p.full && !area) { p.draw(ctx); return; } return dp.apply(this, arguments); }; }

function drawInventoryScreen(ctx, pn, p, c) {
  const W = G.vw, H = G.vh; pn.rects = []; const hit = (x, y, w, h, fn) => pn.rects.push({ x, y, w, h, fn });
  // backdrop: deep green-black with a soft vignette, like a pause screen over the game
  ctx.fillStyle = 'rgba(10,14,10,0.97)'; ctx.fillRect(0, 0, W, H);
  const gr = ctx.createRadialGradient(W * 0.35, H * 0.45, 10, W * 0.35, H * 0.45, W * 0.7); gr.addColorStop(0, 'rgba(70,80,30,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  // ---- top: screen tabs, level and experience
  let tx = 10; tx += invPadGlyph(ctx, tx, 6, 'LB') + 6;
  invScreens().forEach((s, i) => { const on = i === 0, sel = pn.zone === 'screens' && pn.zi === i, w = textWidth(s); drawText(ctx, s, tx, 7, on ? '#f4f0e0' : sel ? C_HI : '#8a8a78', { outline: OUTLINE }); if (on) { ctx.fillStyle = '#f4f0e0'; ctx.fillRect(tx, 16, w, 1); } if (sel) { ctx.fillStyle = C_HI; ctx.fillRect(tx, 17, w, 1); } hit(tx - 2, 4, w + 4, 14, () => { pn.zone = 'screens'; pn.zi = i; invGo(i, p); }); tx += w + 9; });
  invPadGlyph(ctx, tx - 4, 6, 'RB');
  { const need = XP_NEXT(c.level), x = W - 84; drawText(ctx, 'LV', x, 9, '#c8c8b8', { outline: OUTLINE }); drawText(ctx, '' + c.level, x + 12, 4, '#ffffff', { scale: 2, outline: OUTLINE });
    const bx = x + 16 + textWidth('' + c.level, 2), bw = W - 6 - bx; ctx.fillStyle = OUTLINE; ctx.fillRect(bx - 1, 6, bw + 2, 5); ctx.fillStyle = '#2a2c30'; ctx.fillRect(bx, 7, bw, 3); ctx.fillStyle = '#d8d8d0'; ctx.fillRect(bx, 7, Math.round(bw * clamp(c.xp / need, 0, 1)), 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, 7, Math.round(bw * clamp(c.xp / need, 0, 1)), 1);
    drawText(ctx, c.xp + '/' + need, W - 6, 14, '#a8a898', { align: 'right' }); }
  // ---- right: purse, bag and the item grid
  const gw = INV_COLS * (INV_CELL + INV_GAP) - INV_GAP, gx = W - gw - 12, gy = 58;
  ctx.drawImage(ITEM.glimmer, gx + 4, 26); drawText(ctx, '' + (c.glimmer || 0), gx + 18, 28, '#f4f0e0', { outline: OUTLINE });
  drawText(ctx, 'Bag ' + c.bag.length + '/' + BAG_SIZE, gx + gw - 2, 28, '#f4f0e0', { align: 'right', outline: OUTLINE });
  ctx.fillStyle = OUTLINE; ctx.fillRect(gx - 7, 37, gw + 14, gy - 37 + INV_ROWS * (INV_CELL + INV_GAP) + 22); ctx.fillStyle = 'rgba(18,22,20,0.95)'; ctx.fillRect(gx - 6, 38, gw + 12, gy - 39 + INV_ROWS * (INV_CELL + INV_GAP) + 22); ctx.fillStyle = '#4a4a3e'; ctx.fillRect(gx - 6, 38, gw + 12, 1);
  // category tabs: little icon buttons and the tab's name
  INV_CATS.forEach((cat, i) => { const x = gx + i * 17, on = pn.cat === i, sel = pn.zone === 'cats' && pn.cat === i; invSlot(ctx, x, 41, 13, sel, on ? '#e8e0c8' : null);
    const ic = i === 0 ? gearIcon(on ? 2 : 0) : i === 1 ? ITEM.draught || ITEM.glimmer : null; if (ic) invIcon(ctx, ic, x, 41, 13); else { const fr = familiarSprites('moth')[0].c; ctx.drawImage(fr, x - 1, 39, 15, 17); }
    hit(x, 41, 13, 13, () => { pn.cat = i; pn.cur = 0; pn.zone = 'grid'; Audio2.fx('menu'); }); });
  drawText(ctx, INV_CATS[pn.cat].name, gx + gw, 45, '#e8e4d4', { align: 'right', outline: OUTLINE });
  const cells = pn.cells();
  for (let k = 0; k < INV_COLS * INV_ROWS; k++) {
    const x = gx + (k % INV_COLS) * (INV_CELL + INV_GAP), y = gy + Math.floor(k / INV_COLS) * (INV_CELL + INV_GAP), it = cells[k], sel = pn.zone === 'grid' && pn.cur === k;
    invSlot(ctx, x, y, INV_CELL, sel, it && it.col);
    if (it) {
      if (it.fam) { const fr = familiarSprites(it.fam)[Math.floor((G.frame + k * 5) / 10) % 3].c; ctx.globalAlpha = it.status === 'Fallen' ? 0.4 : 1; ctx.drawImage(fr, x + 2, y + 1); ctx.globalAlpha = 1; }
      else invIcon(ctx, it.icon, x, y, INV_CELL, it.icon && it.icon.width <= 10 ? 2 : 1);
      if (it.worn) { ctx.fillStyle = '#ffd860'; ctx.fillRect(x + 1, y + 1, 4, 4); ctx.fillStyle = OUTLINE; ctx.fillRect(x + 2, y + 2, 2, 2); }
      if (it.value && /^x?\d+$/.test(it.value)) drawText(ctx, it.value.replace('x', ''), x + INV_CELL - 2, y + INV_CELL - 9, '#ffffff', { align: 'right', outline: OUTLINE });
    }
    hit(x, y, INV_CELL, INV_CELL, () => { if (pn.cur === k && pn.zone === 'grid' && it && it.act) it.act(); pn.cur = k; pn.zone = 'grid'; });
  }
  if (INV_CATS[pn.cat].k === 'armor') { const sy = gy + INV_ROWS * (INV_CELL + INV_GAP) + 4; drawText(ctx, 'SORT BY:', gx, sy + 2, '#a8a898');
    ['rarity', 'type'].forEach((s, i) => { const bx = gx + 46 + i * 40, on = pn.sortBy === s, sel = pn.zone === 'sort'; ctx.fillStyle = OUTLINE; ctx.fillRect(bx - 1, sy - 1, 36, 12); ctx.fillStyle = on ? '#3a3e36' : '#1e2220'; ctx.fillRect(bx, sy, 34, 10); if (on && sel) { ctx.fillStyle = '#ffd860'; ctx.fillRect(bx, sy + 9, 34, 1); } drawText(ctx, s.toUpperCase(), bx + 17, sy + 2, on ? '#f4f0e0' : '#7a7a6a', { align: 'center' }); hit(bx, sy, 34, 10, () => { pn.sortBy = s; Audio2.fx('menu'); }); }); }
  // ---- left: stats with round icons
  const st = [['hp', 'Health', p.maxHp(), '#3ccf5a'], ['glow', 'Glow', p.maxGlow(), '#e8c840'], ['def', 'Defense', p.defense(), '#58b8c8'], ['dmg', 'Damage', p.damage(), '#d84848'], ['crit', 'Critical', Math.round(p.critChance() * 100) + '%', '#e07838'], ['spd', 'Speed', p.speed().toFixed(2), '#a070e0']];
  st.forEach(([k, name, v, col], i) => { const y = 26 + i * 21; drawStatIcon(ctx, 14, y + 7, col, k); drawText(ctx, name, 26, y + 1, '#d8d8c8', { outline: OUTLINE }); drawText(ctx, '' + v, 26, y + 9, '#ffffff', { outline: OUTLINE }); });
  // ---- centre: the character, life-size x2, with the familiar at their shoulder
  const pcx = Math.round((72 + gx) / 2) - 3, set = wandererFrames(c.look), fr = set.idle[Math.floor(G.frame / 12) % set.idle.length].c;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(pcx - 18, 96, 36, 3); ctx.fillRect(pcx - 12, 99, 24, 1);
  ctx.drawImage(fr, pcx - 36, 26, 72, 72);
  if (c.activeFam && !(c.famDead && c.famDead[c.activeFam])) { const ff = familiarSprites(c.activeFam)[Math.floor(G.frame / 10) % 3].c; ctx.drawImage(ff, pcx - 46, 22 + Math.round(Math.sin(G.frame / 20) * 2)); }
  drawText(ctx, c.name || 'Wanderer', pcx, 103, '#f4f0e0', { align: 'center', outline: OUTLINE }); drawText(ctx, (CLASSES[c.cls] ? CLASSES[c.cls].name : ''), pcx, 112, '#a8a898', { align: 'center', outline: OUTLINE });
  // ---- equipment: two columns of slots with labels
  const tool = c.toolSel && TOOLS[c.toolSel];
  // the four armor slots: head, body, legs, feet (click a filled one to take it off)
  SLOTS.forEach((sl, i) => { const x = pcx - 61 + i * 32, y = 124, g = wornIn(c, sl); invSlot(ctx, x, y, 22, false, g && RARITY[g.r].col);
    if (g) invIcon(ctx, gearIcon(g.r, sl), x, y, 22); else { ctx.globalAlpha = 0.22; invIcon(ctx, gearIcon(0, sl), x, y, 22); ctx.globalAlpha = 1; }
    drawText(ctx, SLOT_INFO[sl].name.toUpperCase(), x + 11, y + 25, g ? '#e8e0c8' : '#8a8a78', { align: 'center', outline: OUTLINE });
    hit(x, y, 22, 22, () => { if (g) { setWear(p, c, null, sl); Audio2.fx('menu'); } }); });
  const eq = [['FAMILIAR', null, c.activeFam && FAMILIARS[c.activeFam].color, c.activeFam], ['TOOL', tool ? ITEM[c.toolSel] : null], ['LANTERN', null, LIGHT_COLORS[c.look.light]]];
  eq.forEach(([label, ic, col, fam], i) => { const x = pcx - 53 + i * 42, y = 160; invSlot(ctx, x, y, 22, false, col);
    if (fam) ctx.drawImage(familiarSprites(fam)[0].c, x + 2, y + 1); else if (label === 'LANTERN') { const lc = LIGHT_COLORS[c.look.light]; ctx.fillStyle = '#2e2a2c'; ctx.fillRect(x + 9, y + 4, 4, 2); ctx.fillRect(x + 7, y + 6, 8, 11); ctx.fillStyle = lc; ctx.fillRect(x + 8, y + 7, 6, 9); ctx.fillStyle = '#fff6d8'; ctx.fillRect(x + 10, y + 10, 2, 3); }
    else invIcon(ctx, ic, x, y, 22, ic && ic.width <= 10 ? 2 : 1);
    drawText(ctx, label, x + 11, y + 25, '#b8b8a8', { align: 'center', outline: OUTLINE }); });
  // ---- bottom left: consumables with their counts
  const cons = Object.keys(TOOLS).filter(k => TOOLS[k].consumable && (c.inv[k] || 0) > 0).slice(0, 4);
  cons.forEach((k, i) => { const x = 9 + i * 26, y = 201; invSlot(ctx, x, y, 22, false, c.toolSel === k ? '#ffd860' : null); invIcon(ctx, ITEM[k], x, y, 22, ITEM[k] && ITEM[k].width <= 10 ? 2 : 1); drawText(ctx, '' + c.inv[k], x + 20, y + 13, '#ffffff', { align: 'right', outline: OUTLINE }); });
  drawText(ctx, 'CONSUMABLES', 8, 189, '#a8a898', { outline: OUTLINE }); ctx.fillStyle = '#6a6a5a'; ctx.fillRect(8, 197, 60, 1);
  if (!cons.length) drawText(ctx, 'none', 9, 207, '#6a6a5a');
  // ---- tooltip with comparison
  const it = pn.zone === 'grid' && cells[pn.cur];
  if (it) {
    const tw = 128, cxr = gx - 4 + 0 * (pn.cur % INV_COLS), cyr = gy + Math.floor(pn.cur / INV_COLS) * (INV_CELL + INV_GAP), lines = [];
    if (it.g) {
      const g = it.g, A = ARMOR[g.b], wsl = wornIn(c, gearSlot(g)), wg = wsl && wsl.u !== g.u ? wsl : null, d = (v, w) => wg ? (v - w > 0 ? ['+' + (v - w), C_GOOD] : v - w < 0 ? ['' + (v - w), C_BAD] : null) : null;
      const box = (gg, ty, head, cmp) => { const L = [[gearName(gg), RARITY[gg.r].col], [RARITY[gg.r].name + ' ' + WEIGHT[ARMOR[gg.b].type].name + ' ' + SLOT_INFO[gearSlot(gg)].name, '#9a9a8a'], ['+' + gg.def + ' Defense', '#f4f0e0', cmp && d(gg.def, wg.def)], ['+' + gg.hp + ' Health', '#f4f0e0', cmp && d(gg.hp, wg.hp)]];
        for (const k in gg.a) L.push([AFFIX[k].text(gg.a[k]), '#c8e0ff']);
        const h = 8 + L.length * 10, bx = Math.max(4, cxr - tw - 6), by = clamp(ty, 34, H - h - 20);
        if (head) { ctx.fillStyle = OUTLINE; ctx.fillRect(bx - 1, by - 11, textWidth(head) + 8, 11); ctx.fillStyle = '#2a2c28'; ctx.fillRect(bx, by - 10, textWidth(head) + 6, 10); drawText(ctx, head, bx + 3, by - 8, '#e8e4d4'); }
        ctx.fillStyle = OUTLINE; ctx.fillRect(bx - 1, by - 1, tw + 2, h + 2); ctx.fillStyle = 'rgba(16,18,20,0.97)'; ctx.fillRect(bx, by, tw, h); ctx.fillStyle = '#e8e4d4'; ctx.fillRect(bx, by, tw, 1);
        L.forEach(([t, col, dd], i) => { drawText(ctx, t, bx + 4, by + 4 + i * 10, col); if (dd) drawText(ctx, dd[0], bx + tw - 4, by + 4 + i * 10, dd[1], { align: 'right' }); }); return by;
      };
      if (wg) { const hw = 8 + (4 + Object.keys(wg.a).length) * 10, by = box(g, Math.max(cyr, 34 + hw + 14), 'Selected', true); box(wg, by - 14 - hw, 'Equipped', false); }
      else box(g, cyr, it.worn ? 'Worn' : null, false);
    } else {
      const head = it.name, body = it.fam ? it.status + '.  ' + it.desc : it.desc, wl = wrapText(body, tw - 8).slice(0, 9), h = 18 + wl.length * 10, bx = Math.max(4, cxr - tw - 6), by = clamp(cyr, 34, H - h - 20);
      ctx.fillStyle = OUTLINE; ctx.fillRect(bx - 1, by - 1, tw + 2, h + 2); ctx.fillStyle = 'rgba(16,18,20,0.97)'; ctx.fillRect(bx, by, tw, h); ctx.fillStyle = '#e8e4d4'; ctx.fillRect(bx, by, tw, 1);
      drawText(ctx, head, bx + 4, by + 4, it.col || C_HI); wl.forEach((l, i) => drawText(ctx, l, bx + 4, by + 15 + i * 10, '#d8d4c4'));
    }
  }
  // ---- bottom: what the buttons do
  const hy = H - 13; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, hy - 4, W, 17);
  const k = INV_CATS[pn.cat].k, hints = k === 'armor' ? [['A', 'Wear'], ['X', 'Drop'], ['Y', 'Destroy'], ['LB', 'Screens'], ['B', 'Close']] : k === 'items' ? [['A', 'Select'], ['LB', 'Screens'], ['B', 'Close']] : [['LB', 'Screens'], ['B', 'Close']];
  let hx = 8; for (const [b, t] of hints) { hx += invPadGlyph(ctx, hx, hy, b) + 3; if (b === 'LB') hx += invPadGlyph(ctx, hx, hy, 'RB') + 3; drawText(ctx, t, hx, hy + 1, '#d8d8c8', { outline: OUTLINE }); hx += textWidth(t) + 9; }
}

// LB/RB (Q/E on a keyboard) move between the screens: Inventory, Skills, Map, Quests (and Trade with company), wrapping round
{ const up = UI.updatePanel; UI.updatePanel = function (p, typed) {
  if (p && p.invScreen !== undefined && p.openFrame !== G.frame && !p.text) {
    const devs = Input.menuDevs || ['k1', 'k2', 'pad0', 'pad1', 'pad2', 'pad3'], kb = Input.hasKeyboard(Input.menuDevs), padP = a => devs.some(d => d.startsWith('pad') && Input.devPressed(d, a));
    const L = (kb && Input.justTapped && Input.justTapped.has('KeyQ')) || padP('skill1'), Rt = (kb && Input.justTapped && Input.justTapped.has('KeyE')) || padP('inventory');
    if (L || Rt) {
      const n = invScreens().length, i = (p.invScreen + (Rt ? 1 : n - 1)) % n, pl = (UI.actor && !UI.actor.remote && UI.actor) || G.players.find(q => !q.remote);
      if (i === 0) { Audio2.fx('menu'); UI.open(PANELS.inventory(p.invOpts || { own: true })); } else invGo(i, pl, p.invOpts);
      return;
    }
  }
  return up.apply(this, arguments);
}; }
// on the other screens, a strip along the top shows where LB and RB lead
{ const dp = UI.drawPanel; UI.drawPanel = function (ctx, p, area) {
  const r = dp.apply(this, arguments);
  if (p && p.invScreen > 0 && !area) {
    const S = invScreens(), ws = S.map(t => textWidth(t)), tot = ws.reduce((a, b) => a + b, 0) + 10 * (S.length - 1) + 44; let x = Math.round((G.vw - tot) / 2);
    ctx.fillStyle = 'rgba(6,8,10,0.92)'; ctx.fillRect(x - 4, 0, tot + 8, 13); x += invPadGlyph(ctx, x, 2, 'LB') + 6;
    S.forEach((t, i) => { drawText(ctx, t, x, 3, i === p.invScreen ? '#f4f0e0' : '#7a7a6a', { outline: OUTLINE }); if (i === p.invScreen) { ctx.fillStyle = '#f4f0e0'; ctx.fillRect(x, 11, ws[i], 1); } x += ws[i] + 10; });
    invPadGlyph(ctx, x - 4, 2, 'RB');
  }
  return r;
}; }

// ---------- local co-op: the inventory opens on your own half of a split screen, and everyone else keeps playing ----------
const CoopInv = {
  open: new Map(), // player idx -> their inventory panel
  has(p) { return !!p && this.open.has(p.idx); },
  add(p) {
    if (G.frame - (p._invClosed || -99) < 2) return; const prev = UI.actor; UI.actor = p; let pn;
    try { pn = PANELS.inventory({ own: true, coop: true }); } finally { UI.actor = prev; }
    pn.coopSplit = true; pn.compact = true; delete pn.invScreen; pn.openFrame = G.frame; pn.devs = Input.owner[p.idx]; pn.zone = 'grid';
    this.open.set(p.idx, pn); Audio2.fx('menu');
  },
  remove(p) { this.open.delete(p.idx); p._invClosed = G.frame; Audio2.fx('menu'); },
  update() {
    for (const [idx, pn] of [...this.open]) {
      const p = G.players.find(q => q.idx === idx && !q.remote);
      if (!p || G.state !== 'play' || UI.locals().length < 2 || p.downed) { this.open.delete(idx); continue; }
      if (UI.panel || UI.talkBox) continue;
      const prev = UI.actor; UI.actor = p; Input.menuDevs = Input.owner[idx];
      try { UI.updatePanel(pn, []); } finally { Input.menuDevs = null; UI.actor = prev; }
    }
  }
};
// a player looking through their bag stands still
{ const H = Player.prototype.held, Pr = Player.prototype.pressed;
  Player.prototype.held = function (a) { return CoopInv.has(this) ? false : H.call(this, a); };
  Player.prototype.pressed = function (a) { return CoopInv.has(this) ? false : Pr.call(this, a); };
}
{ const o = gameUpdate; gameUpdate = function () { const r = o.apply(this, arguments); if (G.state === 'play') CoopInv.update(); else CoopInv.open.clear(); return r; }; }
// while anyone has their bag open, the screen splits so each player keeps their own view
{ const o = Split.update; Split.update = function () {
  const L = UI.locals();
  if (CoopInv.open.size && G.mode === 'local' && L.length > 1 && G.room && !G.trans) {
    if (!this.on) { this.layout = L.length > 2 ? 'quad' : 'side'; this.set(true); }
    this.build(); L.forEach((p, i) => { const v = this.views[i]; if (!v) return; const t = this.camFor(p, v); p.vcam.x = lerp(p.vcam.x, t.x, 0.14); p.vcam.y = lerp(p.vcam.y, t.y, 0.12); });
    return;
  }
  return o.apply(this, arguments);
}; }
{ const o = UI.drawHud; UI.drawHud = function (ctx) {
  const r = o.apply(this, arguments);
  if (CoopInv.open.size && Split.on) { const L = UI.locals();
    L.forEach((p, i) => { const pn = CoopInv.open.get(p.idx), v = Split.views[i]; if (!pn || !v) return;
      const prev = UI.actor; UI.actor = p; ctx.save(); ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip();
      try { drawInventoryCompact(ctx, pn, p, p.char, v); } finally { ctx.restore(); UI.actor = prev; } });
  }
  return r;
}; }
function drawInventoryCompact(ctx, pn, p, c, v) {
  pn.rects = []; const hit = (x, y, w, h, fn) => pn.rects.push({ x, y, w, h, fn });
  const X = v.x, Y = v.y, W = v.w, H = v.h, cells = pn.cells(), small = H < 200;
  ctx.fillStyle = 'rgba(10,14,10,0.95)'; ctx.fillRect(X, Y, W, H);
  const gr = ctx.createRadialGradient(X + W / 2, Y + H * 0.4, 6, X + W / 2, Y + H * 0.4, W); gr.addColorStop(0, 'rgba(70,80,30,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)'); ctx.fillStyle = gr; ctx.fillRect(X, Y, W, H);
  // header: who this is and how full their bag is
  drawText(ctx, 'P' + (p.idx + 1) + ' ' + (c.name || ''), X + 5, Y + 4, PCOL[p.idx], { outline: OUTLINE });
  drawText(ctx, 'Bag ' + c.bag.length + '/' + BAG_SIZE, X + W - 5, Y + 4, c.bag.length >= BAG_SIZE ? C_BAD : '#d8d8c8', { align: 'right', outline: OUTLINE });
  // the pages
  let tx = X + Math.round((W - INV_CATS.reduce((s, k) => s + textWidth(k.name) + 8, -8)) / 2);
  INV_CATS.forEach((k, i) => { const on = pn.cat === i, w = textWidth(k.name); drawText(ctx, k.name, tx, Y + 15, on ? '#f4f0e0' : '#7a7a6a', { outline: OUTLINE }); if (on) { ctx.fillStyle = pn.zone === 'cats' ? C_HI : '#f4f0e0'; ctx.fillRect(tx, Y + 24, w, 1); } hit(tx - 2, Y + 13, w + 4, 13, () => { pn.cat = i; pn.cur = 0; pn.zone = 'grid'; }); tx += w + 8; });
  // the grid, sized to fit this half of the screen
  const gap = small ? 2 : INV_GAP, cs = Math.min(INV_CELL, Math.floor((Math.min(W - 10, H - (small ? 46 : 120)) + gap) / INV_COLS) - gap), gw = INV_COLS * cs + (INV_COLS - 1) * gap;
  const gx = X + Math.round((W - gw) / 2), gy = Y + 29;
  for (let k = 0; k < INV_COLS * INV_ROWS; k++) {
    const x = gx + (k % INV_COLS) * (cs + gap), y = gy + Math.floor(k / INV_COLS) * (cs + gap), it = cells[k], sel = pn.zone === 'grid' && pn.cur === k;
    invSlot(ctx, x, y, cs, sel, it && it.g ? RARITY[it.g.r].col : null);
    if (it) {
      if (it.fam) { const fr = familiarSprites(it.fam)[Math.floor((G.frame + k * 5) / 10) % 3].c, s = Math.min(1, (cs - 2) / fr.width); ctx.globalAlpha = it.status === 'Fallen' ? 0.4 : 1; ctx.drawImage(fr, Math.round(x + (cs - fr.width * s) / 2), y + 1, Math.round(fr.width * s), Math.round(fr.height * s)); ctx.globalAlpha = 1; }
      else invIcon(ctx, it.icon, x, y, cs, it.icon && it.icon.width <= 10 && cs >= 20 ? 2 : Math.min(1, (cs - 2) / Math.max(1, it.icon ? it.icon.width : 1)));
      if (it.worn) { ctx.fillStyle = '#ffd860'; ctx.fillRect(x + 1, y + 1, 4, 4); ctx.fillStyle = OUTLINE; ctx.fillRect(x + 2, y + 2, 2, 2); }
      if (it.value && /^x?\d+$/.test(it.value)) drawText(ctx, it.value.replace('x', ''), x + cs - 2, y + cs - 9, '#ffffff', { align: 'right', outline: OUTLINE });
    }
    hit(x, y, cs, cs, () => { if (pn.cur === k && pn.zone === 'grid' && it && it.act) it.act(); pn.cur = k; pn.zone = 'grid'; });
  }
  // what the selected thing is, compared with what you wear in that slot
  const it = pn.zone === 'grid' && cells[pn.cur], ty = gy + INV_ROWS * (cs + gap) + 3, room = Math.max(0, Math.floor((Y + H - 16 - ty - 4) / 10));
  if (it && room > 0) {
    const L = [];
    if (it.g) { const g = it.g, wsl = wornIn(c, gearSlot(g)), wg = wsl && wsl.u !== g.u ? wsl : null, d = (a, b) => wg ? (a - b > 0 ? ['+' + (a - b), C_GOOD] : a - b < 0 ? ['' + (a - b), C_BAD] : null) : null;
      L.push([gearName(g), RARITY[g.r].col, it.worn ? ['WORN', '#ffd860'] : null], [RARITY[g.r].name + ' ' + SLOT_INFO[gearSlot(g)].name, '#9a9a8a'], ['+' + g.def + ' Defense', '#f4f0e0', d(g.def, wg && wg.def)], ['+' + g.hp + ' Health', '#f4f0e0', d(g.hp, wg && wg.hp)]);
      for (const k in g.a) L.push([AFFIX[k].text(g.a[k]), '#c8e0ff']);
      if (wg) L.push(['vs ' + gearName(wg), '#8a8a7a']);
    } else { L.push([it.name, it.col || C_HI]); wrapText(it.fam ? it.status + '.  ' + it.desc : it.desc || '', W - 18).forEach(l => L.push([l, '#d8d4c4'])); }
    const n = Math.min(room, L.length), h = n * 10 + 5, bx = X + 5, bw = W - 10;
    ctx.fillStyle = OUTLINE; ctx.fillRect(bx - 1, ty - 1, bw + 2, h + 2); ctx.fillStyle = 'rgba(16,18,20,0.97)'; ctx.fillRect(bx, ty, bw, h); ctx.fillStyle = '#e8e4d4'; ctx.fillRect(bx, ty, bw, 1);
    L.slice(0, n).forEach(([t, col, dd], i) => { drawText(ctx, t, bx + 4, ty + 4 + i * 10, col); if (dd) drawText(ctx, dd[0], bx + bw - 4, ty + 4 + i * 10, dd[1], { align: 'right' }); });
  }
  // the buttons, for this player's own controller or keyboard
  const hy = Y + H - 12; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(X, hy - 3, W, 15);
  const k = INV_CATS[pn.cat].k, hints = k === 'armor' ? [['A', 'Wear'], ['X', 'Drop'], ['B', 'Close']] : k === 'items' ? [['A', 'Use'], ['B', 'Close']] : [['B', 'Close']];
  const ld = Input.lastDevice; Input.lastDevice = (Input.owner[p.idx] || [])[0] || ld;
  try { let hx = X + 5; for (const [b, t] of hints) { hx += invPadGlyph(ctx, hx, hy, b) + 3; drawText(ctx, t, hx, hy + 1, '#d8d8c8', { outline: OUTLINE }); hx += textWidth(t) + 8; } } finally { Input.lastDevice = ld; }
}
