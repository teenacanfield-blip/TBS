// ===== The inventory, rebuilt =====
// One screen, three parts, read left to right:
//   EQUIPPED   your character with all eight slots around them, and your stats (green/red shows what the selected piece would change)
//   BAG        four tabs (Gear, Supplies, Familiars, Key Items) over one 5 x 5 grid; badges say what is new, better, worse or a poor fit
//   DETAILS    everything about the selected thing, compared with what you wear, and the buttons that act on it
// In local co-op each player gets their own copy inside their own half of the split screen, driven only by their own controller or keys,
// while everyone else keeps playing. The gear rules underneath (bag, stash, selling, worn slots) are the same as before, so saves carry over.
'use strict';
const INV3_TABS = [{ k: 'gear', name: 'GEAR' }, { k: 'supplies', name: 'SUPPLIES' }, { k: 'fams', name: 'FAMILIARS' }, { k: 'keys', name: 'KEY ITEMS' }];
const INV3_DOLL = ['head', 'body', 'legs', 'feet', 'staff', 'fam', 'tool', 'lantern'];
const INV3_SLOTNAME = { head: 'Head', body: 'Body', legs: 'Legs', feet: 'Feet', staff: 'Weapon', fam: 'Familiar', tool: 'Tool', lantern: 'Lantern' };
const INV3_GOLD = '#e8c060', INV3_TEXT = '#ece6d2', INV3_DIM = '#8c8a78', INV3_EDGE = '#3e3c32';
const INV3_WEIGHT = [1, 0.15, 3, 2.5, 1.5, 30]; // how much each stat counts when deciding "better" or "worse": health, glow, defense, damage, critical, speed

// ---------- icons: one for every slot in every weight, trimmed in the rarity colour ----------
const inv3IconCache = {};
function inv3ArmorIcon(sl, type, r) {
  type = type || 'cloth'; const key = sl + type + r; if (inv3IconCache[key]) return inv3IconCache[key];
  const g = new PG(16, 16), P = { cloth: ['#3e3656', '#62567e', '#8a7eaa'], leather: ['#4a2c18', '#7a4c2a', '#a8703c'], plate: ['#464e5c', '#7a8494', '#bcc6d4'] }[type] || ['#444', '#777', '#aaa'];
  const acc = r > 0 ? RARITY[r].col : type === 'plate' ? '#c8a860' : '#b89a62', lit = (x, y) => x + y < 11 ? P[2] : x + y > 19 ? P[0] : P[1], dark = '#14100e';
  if (sl === 'head') {
    if (type === 'cloth') { g.ell(8, 7, 6, 6, null, lit); g.poly([[2, 8], [14, 8], [15, 15], [1, 15]], null, lit); g.ell(8, 9, 3, 3, dark); g.rect(5, 12, 6, 3, dark); g.rect(3, 14, 10, 1, acc); }
    else if (type === 'leather') { g.ell(8, 8, 6, 5, null, lit); g.rect(1, 9, 14, 3, P[0]); g.rect(1, 9, 14, 1, P[2]); g.rect(4, 12, 1, 3, P[0]); g.rect(11, 12, 1, 3, P[0]); g.rect(3, 7, 10, 1, acc); }
    else { g.ell(8, 7, 6, 6, null, lit); g.rect(2, 7, 12, 7, P[1]); g.rect(2, 7, 2, 7, P[2]); g.rect(12, 7, 2, 7, P[0]); g.rect(4, 9, 8, 1, dark); g.rect(7, 10, 2, 4, dark); g.rect(7, 0, 2, 5, acc); }
  } else if (sl === 'body') {
    if (type === 'cloth') { g.poly([[5, 1], [11, 1], [15, 6], [12, 7], [13, 15], [3, 15], [4, 7], [1, 6]], null, lit); g.rect(7, 1, 2, 4, dark); g.rect(4, 9, 8, 1, acc); g.rect(8, 10, 1, 5, P[0]); }
    else if (type === 'leather') { g.poly([[4, 1], [12, 1], [15, 4], [13, 14], [3, 14], [1, 4]], null, lit); g.rect(7, 1, 2, 3, dark); for (let y = 4; y < 13; y += 2) { g.set(7, y, acc); g.set(9, y + 1, acc); } g.rect(3, 13, 10, 1, P[0]); }
    else { g.poly([[4, 3], [12, 3], [13, 13], [8, 15], [3, 13]], null, lit); g.ell(3, 4, 3, 2.5, null, lit); g.ell(13, 4, 3, 2.5, null, lit); g.rect(8, 4, 1, 10, P[2]); g.rect(6, 6, 4, 3, acc); g.set(8, 7, '#ffffff'); }
  } else if (sl === 'legs') {
    g.rect(3, 1, 10, 3, P[0]); g.poly([[3, 3], [8, 3], [7, 15], [3, 15]], null, lit); g.poly([[8, 3], [13, 3], [13, 15], [9, 15]], null, lit); g.rect(3, 2, 10, 1, acc);
    if (type === 'cloth') for (let y = 6; y < 15; y += 3) { g.rect(3, y, 4, 1, P[0]); g.rect(9, y, 4, 1, P[0]); }
    else if (type === 'leather') { g.rect(5, 5, 1, 9, P[0]); g.rect(11, 5, 1, 9, P[0]); }
    else { g.ell(5, 9, 2, 1.5, P[2]); g.ell(11, 9, 2, 1.5, P[2]); g.rect(3, 12, 4, 1, P[0]); g.rect(9, 12, 4, 1, P[0]); }
  } else {
    if (type === 'cloth') { g.poly([[3, 6], [9, 6], [9, 9], [15, 11], [15, 15], [2, 15]], null, lit); g.rect(3, 6, 6, 1, acc); g.rect(2, 14, 14, 1, P[0]); } // a soft slipper
    else g.poly([[3, 1], [9, 1], [9, 9], [15, 11], [15, 15], [2, 15]], null, lit), g.rect(2, 14, 14, 1, P[0]);
    if (type === 'cloth') { }
    else if (type === 'leather') { g.rect(3, 3, 6, 1, acc); g.rect(5, 6, 3, 1, P[0]); g.rect(5, 8, 3, 1, P[0]); }
    else { g.rect(3, 4, 6, 1, P[0]); g.rect(3, 7, 6, 1, P[0]); g.rect(9, 11, 1, 4, P[0]); g.rect(12, 12, 1, 3, P[0]); g.rect(3, 1, 6, 2, acc); }
  }
  return (inv3IconCache[key] = g.outline(OUTLINE).toCanvas());
}
const inv3GearIcon = g => inv3ArmorIcon(gearSlot(g), ARMOR[g.b] && ARMOR[g.b].type, g.r);

// ---------- what the player owns, per tab ----------
function inv3Warn(c, g) { const f = fitOf(c, ARMOR[g.b].type) || {}; return !!(f.spdMul || f.atkMul || (f.defMul && f.defMul < 1)); }
function inv3Gain(pn, g) { // a single number: above zero is an upgrade over what you wear in that slot
  const k = g.u + ':' + G.frame; pn._gain = pn._gain || {}; if (pn._gain[k] !== undefined) return pn._gain[k];
  const now = inv2Stats(pn.p), aft = inv2StatsWith(pn.p, pn.c, g, false); let s = 0; for (let i = 0; i < now.length; i++) s += (aft[i] - now[i]) * INV3_WEIGHT[i];
  if (Object.keys(pn._gain).length > 80) pn._gain = {}; return (pn._gain[k] = Math.round(s * 100) / 100);
}
function inv3Tabs(pn) { return pn.mode === 'normal' ? INV3_TABS : [INV3_TABS[0]]; }
function inv3Entries(pn) {
  const c = pn.c, k = inv3Tabs(pn)[pn.tab] ? inv3Tabs(pn)[pn.tab].k : 'gear'; c.inv = c.inv || {};
  if (k === 'gear') return bagItems(c).map(g => ({ kind: 'gear', g, name: gearName(g), col: RARITY[g.r].col, icon: inv3GearIcon(g), isNew: !!g.n, warn: inv3Warn(c, g), gain: pn.mode === 'bank' ? 0 : inv3Gain(pn, g), slot: gearSlot(g) }));
  if (k === 'supplies') return inv2Cons(c).map(t => ({ kind: 'cons', k: t, name: TOOLS[t].name, col: '#e8d090', icon: ITEM[t], count: c.inv[t], equipped: c.toolSel === t }));
  if (k === 'fams') return (c.familiars || []).map(f => { const dead = !!(c.famDead && c.famDead[f]); return { kind: 'fam', f, name: FAMILIARS[f].name, col: FAMILIARS[f].color, equipped: !dead && c.activeFam === f, unavail: dead }; });
  return Object.keys(TOOLS).filter(t => !TOOLS[t].consumable && !TOOLS[t].repeat && (c.inv[t] || 0) > 0).map(t => ({ kind: 'key', k: t, name: TOOLS[t].name, col: '#c8e0ff', icon: ITEM[t] }));
}
function inv3Sel(pn) {
  const c = pn.c;
  if (pn.zone === 'grid') { const e = inv3Entries(pn)[pn.cur]; return e ? { zone: 'grid', e } : { zone: 'grid', empty: true }; }
  if (pn.zone === 'doll') { const k = INV3_DOLL[pn.di]; return { zone: 'doll', k, g: SLOTS.includes(k) ? wornIn(c, k) : null }; }
  if (pn.zone === 'stash') { const g = stashOf(c)[pn.page * STASH_PAGE + pn.si]; return g ? { zone: 'stash', g } : { zone: 'stash', empty: true }; }
  if (pn.zone === 'tabs') return { zone: 'tabs', ti: pn.ti };
  return null;
}

// ---------- doing things: every message lands inside this player's own panel ----------
function inv3Say(pn, t, col) { pn.msg = { t, col: col || INV3_TEXT, life: 170 }; }
function inv3Quiet(pn, fn) { const o = UI.toast; UI.toast = t => inv3Say(pn, t); try { return fn(); } finally { UI.toast = o; } }
function inv3Flash(pn, key) { (pn.fx = pn.fx || []).push({ key, t: 0 }); }
function inv3Fly(pn, icon, from, to) { if (from && to && icon) (pn.fx = pn.fx || []).push({ fly: true, icon, from, to, t: 0 }); }
function inv3Act(pn, btn) {
  const p = pn.p, c = pn.c, s = inv3Sel(pn); if (!s) return;
  const twice = (key, text, fn) => { if (pn.ask && pn.ask.key === key && G.frame - pn.ask.t < 170) { pn.ask = null; fn(); } else { pn.ask = { key, t: G.frame, text }; Audio2.fx('menu'); } };
  const fix = () => { const n = inv3Entries(pn).length; pn.cur = clamp(pn.cur, 0, Math.max(0, n - 1)); };
  inv3Quiet(pn, () => {
    if (s.zone === 'tabs') { if (btn !== 'confirm') return; if (s.ti >= inv3Tabs(pn).length) { inv2SortBag({ c }, (c.bagSort || 'rarity') === 'rarity' ? 'slot' : 'rarity'); pn.tab = 0; pn.cur = 0; inv3Say(pn, 'Sorted by ' + (c.bagSort === 'slot' ? 'slot' : 'rarity') + '.'); } else { pn.zone = 'grid'; Audio2.fx('menu', 0.5); } return; }
    if (s.zone === 'stash') {
      if (btn !== 'confirm' || !s.g) return;
      if (bagUsed(c) >= BAG_SIZE) { Audio2.fx('wrong'); inv3Say(pn, 'Your bag is full (' + BAG_SIZE + ').', C_BAD); return; }
      c.stash = stashOf(c).filter(q => q.u !== s.g.u); c.bag.push(s.g); Audio2.fx('chest', 0.6); inv3Say(pn, 'Took the ' + gearName(s.g) + '.', C_GOOD); inv3Fly(pn, inv3GearIcon(s.g), pn.selRect, pn.bagRect); return;
    }
    if (s.zone === 'doll') {
      if (btn !== 'confirm') return; const k = s.k;
      if (SLOTS.includes(k)) {
        if (s.g) { if (bagUsed(c) >= BAG_SIZE) { Audio2.fx('wrong'); inv3Say(pn, 'Your bag is full. Make room before taking this off.', C_BAD); return; }
          const g = s.g; setWear(p, c, null, k); Audio2.fx('menu'); inv3Flash(pn, k); inv3Fly(pn, inv3GearIcon(g), pn.selRect, pn.bagRect); inv3Say(pn, 'Took off the ' + gearName(g) + '. It is back in your bag.'); return; }
        const i = bagItems(c).findIndex(g => gearSlot(g) === k); // an empty slot: jump to the first piece in the bag that fits it
        if (i < 0) { Audio2.fx('wrong', 0.5); inv3Say(pn, 'No ' + INV3_SLOTNAME[k].toLowerCase() + ' armor in your bag yet.', INV3_DIM); return; }
        pn.tab = 0; pn.zone = 'grid'; pn.cur = i; Audio2.fx('menu'); return;
      }
      if (k === 'tool') { const list = inv2Cons(c); if (!list.length) { inv3Say(pn, 'No tools to ready. Buy some in Lanternrest.', INV3_DIM); return; } c.toolSel = list[(list.indexOf(c.toolSel) + 1) % list.length]; Audio2.fx('menu'); inv3Flash(pn, 'tool'); inv3Say(pn, TOOLS[c.toolSel].name + ' is your tool now.', C_GOOD); return; }
      if (k === 'fam') { if ((c.familiars || []).length) { pn.tab = 2; pn.ti = 2; pn.zone = 'grid'; pn.cur = Math.max(0, c.familiars.indexOf(c.activeFam)); Audio2.fx('menu'); } else inv3Say(pn, 'Find familiars caged in the dungeons.', INV3_DIM); return; }
      if (k === 'staff') { inv3Say(pn, 'Temper your staff at the village smith for more damage.'); return; }
      inv3Say(pn, 'Your lantern colour was chosen at the Mirror of Self.'); return;
    }
    const e = s.e; if (!e) return;
    if (e.kind === 'gear') {
      const g = e.g, name = gearName(g);
      if (btn === 'confirm') {
        if (pn.mode === 'sell') { const v = gearPrice(g); twice('sell' + g.u, 'Press A again to sell for ' + v + ' glimmer.', () => { c.bag = c.bag.filter(q => q.u !== g.u); c.glimmer = (c.glimmer || 0) + v; Audio2.fx('coin'); inv3Say(pn, 'Sold the ' + name + ' for ' + v + ' glimmer.', '#ffe080'); fix(); }); return; }
        if (pn.mode === 'bank') { const st = stashOf(c); if (st.length >= STASH_SIZE) { Audio2.fx('wrong'); inv3Say(pn, 'Your stash is full (' + STASH_SIZE + ').', C_BAD); return; } c.bag = c.bag.filter(q => q.u !== g.u); st.push(g); Audio2.fx('chest', 0.6); inv3Say(pn, 'Stored the ' + name + '.', C_GOOD); inv3Fly(pn, e.icon, pn.selRect, pn.stashRect); fix(); return; }
        const sl = gearSlot(g), was = wornIn(c, sl); delete g.n; setWear(p, c, g); Audio2.fx('select'); inv3Flash(pn, sl); inv3Fly(pn, e.icon, pn.selRect, pn.slotRect && pn.slotRect[sl]);
        inv3Say(pn, 'Equipped the ' + name + (was ? '. The ' + gearName(was) + ' went to your bag.' : '.'), C_GOOD); fix(); return;
      }
      if (btn === 'alt' && pn.mode === 'normal') { dropGear(p, g); Audio2.fx('menu'); inv3Say(pn, 'Dropped the ' + name + ' on the ground.'); fix(); return; }
      if (btn === 'alt2') twice('del' + g.u, 'Press Y again to destroy it for good.', () => { c.bag = c.bag.filter(q => q.u !== g.u); p.hp = Math.min(p.hp, p.maxHp()); Audio2.fx('wrong', 0.6); inv3Say(pn, name + ' destroyed.', C_BAD); fix(); });
      return;
    }
    if (e.kind === 'fam' && btn === 'alt') { // X: take this familiar along
      if (e.unavail) { Audio2.fx('wrong', 0.5); inv3Say(pn, e.name + ' has fallen and rests until a dungeon is cleared.', C_BAD); return; }
      if (e.equipped) { inv3Say(pn, e.name + ' is already with you.', INV3_DIM); return; }
      c.activeFam = e.f; attachFamiliar(p); Audio2.fx('select'); inv3Flash(pn, 'fam'); inv3Say(pn, e.name + ' will travel with you. ' + FAMILIARS[e.f].buff, C_GOOD); return;
    }
    if (btn !== 'confirm') return;
    if (e.kind === 'cons') { c.toolSel = e.k; Audio2.fx('select'); inv3Flash(pn, 'tool'); inv3Fly(pn, e.icon, pn.selRect, pn.slotRect && pn.slotRect.tool); inv3Say(pn, e.name + ' is ready as your tool.', C_GOOD); return; }
    if (e.kind === 'fam') { inv3Say(pn, e.unavail ? e.name + ' has fallen and rests until a dungeon is cleared.' : e.equipped ? e.name + ' is with you.' : 'Press X to take ' + e.name + ' along.'); return; }
    if (e.kind === 'key') inv3Say(pn, TOOLS[e.k].desc);
  });
}

// ---------- moving around ----------
function inv3Handle(pn) {
  const M = a => Input.menu(a), c = pn.c, devs = Input.menuDevs || Input.owner[pn.p.idx] || [], keyP = a => devs.some(d => d.startsWith('k') && Input.devPressed(d, a));
  if (M('back') || (keyP('inventory') && pn.mode === 'normal' && !pn.coopSplit)) { Audio2.fx('menu'); pn.close(); return; }
  if (Input.click) for (const r of pn.rects) if (Input.clickIn(r)) { r.fn(); return; }
  const tabs = inv3Tabs(pn), nT = tabs.length + 1, bank = pn.mode === 'bank', before = pn.zone + pn.cur + pn.di + pn.ti + pn.si + pn.tab;
  if (Input.hasKeyboard(Input.menuDevs) && Input.justTapped) for (let i = 0; i < tabs.length; i++) if (Input.justTapped.has('Digit' + (i + 1))) { pn.tab = i; pn.ti = i; pn.cur = 0; if (pn.zone === 'tabs') pn.zone = 'grid'; }
  const setTab = i => { pn.ti = i; if (i < tabs.length && pn.tab !== i) { pn.tab = i; pn.cur = 0; } };
  if (pn.compact) {
    if (pn.zone === 'doll') { if (M('left')) pn.di = Math.max(0, pn.di - 1); else if (M('right')) pn.di = Math.min(7, pn.di + 1); else if (M('down')) { pn.zone = 'tabs'; pn.ti = pn.tab; } }
    else if (pn.zone === 'tabs') { if (M('left')) setTab(Math.max(0, pn.ti - 1)); else if (M('right')) setTab(Math.min(nT - 1, pn.ti + 1)); else if (M('up')) pn.zone = bank ? 'stash' : 'doll'; else if (M('down')) pn.zone = 'grid'; }
    else if (pn.zone === 'stash') { const col = pn.si % 5, row = Math.floor(pn.si / 5);
      if (M('left')) { if (col > 0) pn.si--; else if (pn.page > 0) { pn.page--; pn.si += 4; } } else if (M('right')) { if (col < 4) pn.si++; else if (pn.page < STASH_SIZE / STASH_PAGE - 1) { pn.page++; pn.si -= 4; } }
      else if (M('up')) { if (row > 0) pn.si -= 5; } else if (M('down')) { if (row < 4) pn.si += 5; else { pn.zone = 'grid'; pn.cur = col; } } }
    else { pn.zone = 'grid'; const col = pn.cur % 5, row = Math.floor(pn.cur / 5);
      if (M('left')) { if (col > 0) pn.cur--; } else if (M('right')) { if (col < 4) pn.cur++; }
      else if (M('up')) { if (row > 0) pn.cur -= 5; else if (bank) { pn.zone = 'stash'; pn.si = 20 + col; } else { pn.zone = 'tabs'; pn.ti = pn.tab; } } else if (M('down')) { if (row < 4) pn.cur += 5; } }
  } else if (pn.zone === 'doll') { const col = Math.floor(pn.di / 4), row = pn.di % 4;
    if (M('left')) { if (col > 0) pn.di -= 4; } else if (M('right')) { if (col === 0) pn.di += 4; else { pn.zone = 'grid'; pn.cur = row * 5; } }
    else if (M('up')) { if (row > 0) pn.di--; } else if (M('down')) { if (row < 3) pn.di++; } }
  else if (pn.zone === 'stash') { const col = pn.si % 5, row = Math.floor(pn.si / 5);
    if (M('left')) { if (col > 0) pn.si--; else if (pn.page > 0) { pn.page--; pn.si += 4; } } else if (M('right')) { if (col < 4) pn.si++; else if (pn.page === 0) { pn.page = 1; pn.si -= 4; } else { pn.zone = 'grid'; pn.cur = row * 5; } }
    else if (M('up')) { if (row > 0) pn.si -= 5; } else if (M('down')) { if (row < 4) pn.si += 5; } }
  else if (pn.zone === 'tabs') { if (M('left')) { if (pn.ti > 0) setTab(pn.ti - 1); else if (!bank) { pn.zone = 'doll'; pn.di = 4; } } else if (M('right')) setTab(Math.min(nT - 1, pn.ti + 1)); else if (M('down')) pn.zone = 'grid'; }
  else { pn.zone = 'grid'; const col = pn.cur % 5, row = Math.floor(pn.cur / 5);
    if (M('left')) { if (col > 0) pn.cur--; else if (bank) { pn.zone = 'stash'; pn.page = 1; pn.si = row * 5 + 4; } else { pn.zone = 'doll'; pn.di = 4 + Math.min(3, row); } }
    else if (M('right')) { if (col < 4) pn.cur++; } else if (M('up')) { if (row > 0) pn.cur -= 5; else { pn.zone = 'tabs'; pn.ti = pn.tab; } } else if (M('down')) { if (row < 4) pn.cur += 5; } }
  if (pn.zone + pn.cur + pn.di + pn.ti + pn.si + pn.tab !== before) { Audio2.fx('menu', 0.45); pn.ask = null; pn.hoverT = 0; }
  if (M('confirm')) inv3Act(pn, 'confirm'); else if (M('alt')) inv3Act(pn, 'alt'); else if (M('alt2')) inv3Act(pn, 'alt2');
}

// ---------- drawing pieces ----------
function inv3Frame(ctx, x, y, w, h, title) {
  ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = 'rgba(20,22,20,0.94)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = INV3_EDGE; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillStyle = '#0c0d0c'; ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x + w - 1, y, 1, h);
  if (title) { ctx.fillStyle = INV3_GOLD; ctx.fillRect(x + 4, y + 4, 2, 2); drawText(ctx, title, x + 9, y + 2, '#c8bc98', { outline: OUTLINE }); }
}
function inv3Tri(ctx, x, y, up, col) { ctx.fillStyle = OUTLINE; for (let j = 0; j < 4; j++) ctx.fillRect(x - j - 1, up ? y + j - 1 : y + 3 - j - 1, j * 2 + 3, 1); ctx.fillStyle = col; for (let j = 0; j < 3; j++) ctx.fillRect(x - j, up ? y + j : y + 2 - j, j * 2 + 1, 1); }
function inv3NewPip(ctx, x, y) { const on = G.frame % 50 < 36; ctx.fillStyle = OUTLINE; ctx.fillRect(x, y + 1, 7, 3); ctx.fillRect(x + 2, y - 1, 3, 7); ctx.fillStyle = on ? '#ffe070' : '#c89a30'; ctx.fillRect(x + 1, y + 2, 5, 1); ctx.fillRect(x + 3, y, 1, 5); ctx.fillRect(x + 2, y + 1, 3, 3); } // a small star: new
function inv3EntryIcon(ctx, e, x, y, s) {
  if (e.kind === 'fam') { const fr = familiarSprites(e.f)[Math.floor(G.frame / 10) % 3].c, k = Math.min(1, (s - 2) / fr.width); ctx.drawImage(fr, Math.round(x + (s - fr.width * k) / 2), Math.round(y + (s - fr.height * k) / 2), Math.round(fr.width * k), Math.round(fr.height * k)); return; }
  const ic = e.icon; if (!ic) return; const k = ic.width <= 10 && s >= 20 ? 2 : ic.width > s - 2 ? (s - 2) / ic.width : 1; invIcon(ctx, ic, x, y, s, k);
}
// one cell of a grid, with its badges
function inv3Cell(ctx, x, y, s, e, o = {}) {
  invSlot(ctx, x, y, s, false, e && e.kind === 'gear' ? e.col : e && e.equipped ? INV3_GOLD : null);
  if (!e) return;
  const a = (e.unavail ? 0.35 : 1) * (o.dim ? 0.3 : 1); ctx.globalAlpha = a; inv3EntryIcon(ctx, e, x, y, s); ctx.globalAlpha = 1;
  if (o.hl) { ctx.globalAlpha = 0.35 + 0.2 * Math.sin(G.frame / 8); ctx.fillStyle = INV3_GOLD; ctx.fillRect(x, y, s, 1); ctx.fillRect(x, y + s - 1, s, 1); ctx.fillRect(x, y, 1, s); ctx.fillRect(x + s - 1, y, 1, s); ctx.globalAlpha = 1; }
  if (e.equipped) { ctx.fillStyle = OUTLINE; ctx.fillRect(x, y, 7, 7); ctx.fillStyle = INV3_GOLD; ctx.fillRect(x, y, 6, 6); drawText(ctx, 'E', x + 1, y, '#2a1e08'); }
  if (e.unavail) { ctx.fillStyle = C_BAD; for (let i = 0; i < s - 6; i++) { ctx.fillRect(x + 3 + i, y + 3 + i, 1, 1); ctx.fillRect(x + s - 4 - i, y + 3 + i, 1, 1); } }
  if (e.isNew && !o.dim) inv3NewPip(ctx, x + 1, y + 1);
  if (e.kind === 'gear' && !o.dim && e.gain) inv3Tri(ctx, x + s - 4, y + 2, e.gain > 0, e.gain > 0 ? C_GOOD : C_BAD);
  if (e.warn && !o.dim) { ctx.fillStyle = OUTLINE; ctx.fillRect(x + 1, y + s - 8, 4, 7); ctx.fillStyle = '#ff9a40'; ctx.fillRect(x + 2, y + s - 7, 2, 3); ctx.fillRect(x + 2, y + s - 3, 2, 1); }
  if (e.count !== undefined) drawText(ctx, '' + e.count, x + s - 1, y + s - 8, '#ffffff', { align: 'right', outline: OUTLINE });
}
function inv3DollIcon(ctx, pn, k, x, y, S) {
  const c = pn.c;
  if (SLOTS.includes(k)) { const g = wornIn(c, k); if (g) invIcon(ctx, inv3GearIcon(g), x, y, S); else { ctx.globalAlpha = 0.18; invIcon(ctx, inv3ArmorIcon(k, 'cloth', 0), x, y, S); ctx.globalAlpha = 1; } return g ? RARITY[g.r].col : null; }
  if (k === 'staff') { ctx.fillStyle = '#5a3e24'; for (let t = 0; t < S - 6; t++) ctx.fillRect(x + 3 + t, y + S - 4 - t, 2, 1); ctx.fillStyle = '#2e2a2c'; ctx.fillRect(x + S - 8, y + 2, 6, 6); ctx.fillStyle = LIGHT_COLORS[c.look.light] || '#ffd070'; ctx.fillRect(x + S - 7, y + 3, 4, 4); if (c.temper) drawText(ctx, '+' + c.temper * 2, x + S - 1, y + S - 8, '#ffffff', { align: 'right', outline: OUTLINE }); return '#ffe8b0'; }
  if (k === 'fam') { const f = c.activeFam && !(c.famDead && c.famDead[c.activeFam]) ? c.activeFam : null; if (f) { const fr = familiarSprites(f)[Math.floor(G.frame / 10) % 3].c, kk = Math.min(1, (S - 2) / fr.width); ctx.drawImage(fr, Math.round(x + (S - fr.width * kk) / 2), y + 1, Math.round(fr.width * kk), Math.round(fr.height * kk)); } return f && FAMILIARS[f].color; }
  if (k === 'tool') { c.inv = c.inv || {}; const t = c.toolSel && (c.inv[c.toolSel] || 0) > 0 ? c.toolSel : null; if (t) { inv3EntryIcon(ctx, { icon: ITEM[t] }, x, y, S); drawText(ctx, '' + c.inv[t], x + S - 1, y + S - 8, '#ffffff', { align: 'right', outline: OUTLINE }); } return t && '#ffd860'; }
  const lc = LIGHT_COLORS[c.look.light] || '#ffd070', m = Math.round(S / 2); ctx.fillStyle = '#2e2a2c'; ctx.fillRect(x + m - 2, y + 3, 4, 2); ctx.fillRect(x + m - 4, y + 5, 8, S - 9); ctx.fillStyle = lc; ctx.fillRect(x + m - 3, y + 6, 6, S - 11); ctx.fillStyle = '#fff6d8'; ctx.fillRect(x + m - 1, y + 8, 2, 3); return lc;
}
// the cursor glides between cells; equip flashes and items flying to their slot
function inv3Cursor(ctx, pn) {
  const t = pn.selRect; if (!t) return; const cu = pn.cursor || (pn.cursor = Object.assign({}, t)), k = 0.42;
  cu.x += (t.x - cu.x) * k; cu.y += (t.y - cu.y) * k; cu.w += (t.w - cu.w) * k; cu.h += (t.h - cu.h) * k;
  const x = Math.round(cu.x) - 2, y = Math.round(cu.y) - 2, w = Math.round(cu.w) + 4, h = Math.round(cu.h) + 4, col = G.frame % 40 < 28 ? '#ffd860' : '#c8a040', L = Math.min(5, Math.floor(w / 3));
  ctx.fillStyle = OUTLINE; for (const [a, b] of [[x - 1, y - 1], [x + w - L - 1 + 2, y - 1], [x - 1, y + h - 1], [x + w - L + 1, y + h - 1]]) ctx.fillRect(a, b, L + 2, 3);
  ctx.fillStyle = col; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
  ctx.fillRect(x, y, L, 2); ctx.fillRect(x + w - L, y, L, 2); ctx.fillRect(x, y + h - 2, L, 2); ctx.fillRect(x + w - L, y + h - 2, L, 2);
}
function inv3Effects(ctx, pn) {
  pn.fx = (pn.fx || []).filter(f => ++f.t < (f.fly ? 14 : 22));
  for (const f of pn.fx) {
    if (f.fly) { const e = f.t / 14, q = e * e * (3 - 2 * e), x = lerp(f.from.x, f.to.x, q), y = lerp(f.from.y, f.to.y, q) - Math.sin(q * Math.PI) * 10; ctx.globalAlpha = 1 - e * 0.3; ctx.drawImage(f.icon, Math.round(x + (f.from.w - f.icon.width) / 2), Math.round(y + (f.from.h - f.icon.height) / 2)); ctx.globalAlpha = 1; continue; }
    const r = pn.slotRect && pn.slotRect[f.key]; if (!r) continue; const a = 1 - f.t / 22, grow = Math.round(f.t / 4);
    ctx.globalAlpha = a; ctx.fillStyle = '#fff4c0'; ctx.fillRect(r.x - 2 - grow, r.y - 2 - grow, r.w + 4 + grow * 2, 1); ctx.fillRect(r.x - 2 - grow, r.y + r.h + 1 + grow, r.w + 4 + grow * 2, 1); ctx.fillRect(r.x - 2 - grow, r.y - 2 - grow, 1, r.h + 4 + grow * 2); ctx.fillRect(r.x + r.w + 1 + grow, r.y - 2 - grow, 1, r.h + 4 + grow * 2);
    ctx.globalAlpha = a * 0.35; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1;
  }
}
// what the selected thing is, as lines of [text, colour, right text, right colour]
function inv3Detail(pn, s, w) {
  const c = pn.c, p = pn.p, L = [], wrap = (t, col) => wrapText(t, w - 8).forEach(x => L.push([x, col || '#cfcab8']));
  const gear = (g, cmp) => {
    const A = ARMOR[g.b], wg = cmp ? wornIn(c, gearSlot(g)) : null, other = wg && wg.u !== g.u ? wg : null, d = (a, b) => other ? (a - b > 0 ? ['+' + (a - b), C_GOOD] : a - b < 0 ? ['' + (a - b), C_BAD] : ['=', INV3_DIM]) : [null];
    L.push([RARITY[g.r].name + ' ' + WEIGHT[A.type].name + ' ' + SLOT_INFO[gearSlot(g)].name, INV3_DIM]);
    const dd = d(g.def, other && other.def), dh = d(g.hp, other && other.hp); L.push(['Defense ' + g.def, INV3_TEXT, dd[0], dd[1]], ['Health +' + g.hp, INV3_TEXT, dh[0], dh[1]]);
    for (const k in g.a) L.push([AFFIX[k].text(g.a[k]), '#a8d0ff']);
    const f = fitOf(c, A.type) || {}; if (f.note) wrap(f.note, '#ffa860'); else if (goodFit(c, g)) L.push(['Suits your path.', C_GOOD]);
    if (pn.mode === 'sell') L.push(['Sells for', '#e8d090', gearPrice(g) + ' gl', '#ffe080']);
    if (cmp && pn.mode !== 'bank') { if (other) wrap('Compared with your ' + gearName(other) + '.', INV3_DIM); else if (!isWorn(c, g)) L.push(['Nothing worn there yet.', INV3_DIM]); }
  };
  if (s.zone === 'tabs') { const t = inv3Tabs(pn)[s.ti]; if (t) wrap(['Armor you carry. Worn pieces sit on your character, not in the bag.', 'Potions and throwables. Ready one as your tool to use it.', 'The companions you have found. X takes one along.', 'Things that stay with you for good.'][s.ti]); else wrap('Sort your gear by ' + ((c.bagSort || 'rarity') === 'rarity' ? 'slot' : 'rarity') + '.'); return { title: t ? t.name : 'SORT', col: INV3_GOLD, L }; }
  if (s.empty) { wrap(s.zone === 'stash' ? 'An empty stash slot.' : pn.tab === 0 ? 'An empty bag slot. ' + (BAG_SIZE - bagUsed(c)) + ' free.' : 'Nothing here.'); return { title: 'Empty', col: INV3_DIM, L }; }
  if (s.zone === 'stash') { gear(s.g, false); return { title: gearName(s.g), col: RARITY[s.g.r].col, icon: inv3GearIcon(s.g), L, tag: 'IN STASH' }; }
  if (s.zone === 'doll') {
    const k = s.k;
    if (SLOTS.includes(k)) { if (s.g) { gear(s.g, false); return { title: gearName(s.g), col: RARITY[s.g.r].col, icon: inv3GearIcon(s.g), L, tag: 'EQUIPPED' }; } wrap('Nothing worn on your ' + INV3_SLOTNAME[k].toLowerCase() + '. Press A to find a piece in your bag.'); return { title: INV3_SLOTNAME[k] + ' (empty)', col: INV3_DIM, L }; }
    if (k === 'staff') { L.push(['Damage', INV3_TEXT, '' + p.damage()], ['Tempered', INV3_TEXT, '+' + (c.temper || 0) * 2]); wrap('Temper it at the village smith.', INV3_DIM); return { title: 'Lantern Staff', col: '#ffe8b0', L, tag: 'WEAPON' }; }
    if (k === 'fam') { const f = c.activeFam && !(c.famDead && c.famDead[c.activeFam]) ? c.activeFam : null; if (f) { wrap(FAMILIARS[f].buff); L.push([(c.familiars || []).length + ' found', INV3_DIM]); return { title: FAMILIARS[f].name, col: FAMILIARS[f].color, L, tag: 'FAMILIAR', fam: f }; } wrap('Find familiars caged in the dungeons.'); return { title: 'No familiar', col: INV3_DIM, L }; }
    if (k === 'tool') { const t = c.toolSel && TOOLS[c.toolSel]; if (t) { L.push(['Carrying', INV3_TEXT, 'x' + ((c.inv || {})[c.toolSel] || 0)]); wrap(t.desc); return { title: t.name, col: C_HI, icon: ITEM[c.toolSel], L, tag: 'TOOL' }; } wrap('Ready a potion or throwable from Supplies.'); return { title: 'No tool', col: INV3_DIM, L }; }
    wrap('Its colour was chosen at the Mirror of Self.'); return { title: 'Lantern', col: LIGHT_COLORS[c.look.light] || C_HI, L, tag: 'LANTERN' };
  }
  const e = s.e;
  if (e.kind === 'gear') { gear(e.g, true); return { title: e.name, col: e.col, icon: e.icon, L, tag: e.isNew ? 'NEW' : null }; }
  if (e.kind === 'cons') { const T = TOOLS[e.k]; L.push(['Carrying', INV3_TEXT, e.count + (T.max ? ' / ' + (T.max + (c.inv.satchel ? 3 : 0)) : '')]); wrap(T.desc); if (e.equipped) L.push(['Ready as your tool.', INV3_GOLD]); return { title: e.name, col: e.col, icon: e.icon, L, tag: e.equipped ? 'READY' : null }; }
  if (e.kind === 'fam') { L.push([e.unavail ? 'Fallen' : e.equipped ? 'With you' : 'Resting with the Keeper', e.unavail ? C_BAD : e.equipped ? C_GOOD : INV3_DIM]); wrap(FAMILIARS[e.f].buff); wrap(FAMILIARS[e.f].lore, INV3_DIM); return { title: e.name, col: e.col, L, fam: e.f, tag: e.equipped ? 'WITH YOU' : null }; }
  wrap(TOOLS[e.k].desc); return { title: e.name, col: e.col, icon: e.icon, L };
}
// the buttons that act on the selection, spelled out
function inv3Actions(pn, s) {
  if (!s) return [];
  if (s.zone === 'tabs') return s.ti >= inv3Tabs(pn).length ? [['A', 'Sort']] : [['A', 'Open']];
  if (s.zone === 'stash') return s.empty ? [] : [['A', 'Take']];
  if (s.zone === 'doll') { if (SLOTS.includes(s.k)) return s.g ? [['A', 'Take off']] : [['A', 'Find one']]; return s.k === 'tool' ? [['A', 'Switch tool']] : s.k === 'fam' ? [['A', 'Choose']] : [['A', 'About']]; }
  if (s.empty) return []; const e = s.e;
  if (e.kind === 'gear') { if (pn.mode === 'sell') return [['A', 'Sell'], ['Y', 'Destroy']]; if (pn.mode === 'bank') return [['A', 'Store']]; return [['A', wornIn(pn.c, e.slot) ? 'Swap in' : 'Equip'], ['X', 'Drop'], ['Y', 'Destroy']]; }
  if (e.kind === 'cons') return e.equipped ? [] : [['A', 'Ready']];
  if (e.kind === 'fam') return e.unavail || e.equipped ? [] : [['X', 'Take along']];
  return [['A', 'About']];
}
function inv3Glyphs(ctx, pn, x, y, list, maxX) {
  const ld = Input.lastDevice; if (pn.coopSplit) Input.lastDevice = (Input.owner[pn.p.idx] || [])[0] || ld; // this player's own buttons
  try { for (const [b, t] of list) { const gw = (b === 'LB' || b === 'RB') ? 15 : 12; if (maxX && x + gw + textWidth(t) > maxX) break; x += invPadGlyph(ctx, x, y, b) + 3; drawText(ctx, t, x, y + 1, '#dedac8', { outline: OUTLINE }); x += textWidth(t) + 8; } }
  finally { Input.lastDevice = ld; } return x;
}

// ---------- the full screen ----------
function inv3DrawFull(pn, ctx) {
  const W = G.vw, H = G.vh, p = pn.p, c = pn.c; ensureGear(c); pn.rects = []; pn.slotRect = {}; pn.selRect = null; const hit = (x, y, w, h, fn) => pn.rects.push({ x, y, w, h, fn });
  pn.openT = (pn.openT || 0) + 1; const open = Math.min(1, pn.openT / 7), slide = Math.round((1 - open) * 10);
  ctx.fillStyle = 'rgba(8,10,10,0.97)'; ctx.fillRect(0, 0, W, H);
  const gr = ctx.createRadialGradient(W * 0.3, H * 0.4, 10, W * 0.3, H * 0.4, W * 0.75); gr.addColorStop(0, 'rgba(80,70,40,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = open; inv2Header(pn, ctx, W);
  const s = inv3Sel(pn), bank = pn.mode === 'bank', tabs = inv3Tabs(pn), ents = inv3Entries(pn), sel = s && s.zone === 'grid' && s.e;
  // ---- left: what you wear (or the stash, at the Vaultkeeper)
  const LX = 5 - slide, LW = 114, TY = 21, PH = 219;
  if (bank) {
    const st = stashOf(c); inv3Frame(ctx, LX, TY, LW, PH, 'STASH ' + st.length + '/' + STASH_SIZE);
    for (let k = 0; k < 25; k++) { const x = LX + 5 + (k % 5) * 21, y = TY + 16 + Math.floor(k / 5) * 21, g = st[pn.page * STASH_PAGE + k]; inv3Cell(ctx, x, y, 19, g ? { kind: 'gear', g, col: RARITY[g.r].col, icon: inv3GearIcon(g) } : null); if (pn.zone === 'stash' && pn.si === k) pn.selRect = { x, y, w: 19, h: 19 }; hit(x, y, 19, 19, () => { if (pn.zone === 'stash' && pn.si === k) inv3Act(pn, 'confirm'); pn.zone = 'stash'; pn.si = k; }); }
    pn.stashRect = { x: LX + 47, y: TY + 58, w: 19, h: 19 };
    drawText(ctx, 'PAGE ' + (pn.page + 1) + ' / 2', LX + LW / 2, TY + 124, '#c8bc98', { align: 'center', outline: OUTLINE });
    [['<', 0], ['>', 1]].forEach(([t, pg], i) => { const bx = LX + (i ? LW - 20 : 6); ctx.fillStyle = pn.page === pg ? '#3a3a30' : '#1c1e1c'; ctx.fillRect(bx, TY + 121, 14, 12); drawText(ctx, t, bx + 5, TY + 123, INV3_TEXT); hit(bx, TY + 121, 14, 12, () => { pn.page = pg; }); });
    wrapText('Gear left with Odile is safe and uses no bag space. A moves a piece across.', LW - 10).forEach((t, i) => drawText(ctx, t, LX + 5, TY + 142 + i * 10, INV3_DIM));
  } else {
    inv3Frame(ctx, LX, TY, LW, PH, 'EQUIPPED');
    const set = wandererFrames(c.look), fr = set.idle[Math.floor(G.frame / 12) % set.idle.length].c, mx = LX + LW / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(mx - 16, TY + 87, 32, 3);
    const glow = ctx.createRadialGradient(mx, TY + 62, 2, mx, TY + 62, 34); glow.addColorStop(0, rgba(LIGHT_COLORS[c.look.light] || '#ffd070', 0.16)); glow.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = glow; ctx.fillRect(mx - 34, TY + 28, 68, 68);
    ctx.drawImage(fr, Math.round(mx - 30), TY + 30, 60, 60);
    const fit = (t, w) => { while (t.length > 1 && textWidth(t) > w) t = t.slice(0, -1); return t; }; drawText(ctx, fit(c.name || 'Wanderer', 58), mx, TY + 94, INV3_TEXT, { align: 'center', outline: OUTLINE }); drawText(ctx, fit(CLASSES[c.cls] ? CLASSES[c.cls].name : '', 58), mx, TY + 103, INV3_DIM, { align: 'center', outline: OUTLINE });
    const target = sel && sel.kind === 'gear' ? sel.slot : sel && sel.kind === 'cons' ? 'tool' : null;
    INV3_DOLL.forEach((k, i) => { const col = Math.floor(i / 4), row = i % 4, S = 20, x = col ? LX + LW - S - 5 : LX + 5, y = TY + 16 + row * 23, on = pn.zone === 'doll' && pn.di === i;
      invSlot(ctx, x, y, S, false, null); const rc = inv3DollIcon(ctx, pn, k, x, y, S); if (rc) { ctx.fillStyle = rc; ctx.fillRect(x, y + S - 2, S, 1); }
      if (target === k) { ctx.globalAlpha = 0.4 + 0.3 * Math.sin(G.frame / 6); ctx.fillStyle = INV3_GOLD; ctx.fillRect(x - 1, y - 1, S + 2, 1); ctx.fillRect(x - 1, y + S, S + 2, 1); ctx.fillRect(x - 1, y - 1, 1, S + 2); ctx.fillRect(x + S, y - 1, 1, S + 2); ctx.globalAlpha = open; }
      pn.slotRect[k] = { x, y, w: S, h: S }; if (on) pn.selRect = pn.slotRect[k];
      hit(x, y, S, S, () => { if (pn.zone === 'doll' && pn.di === i) inv3Act(pn, 'confirm'); pn.zone = 'doll'; pn.di = i; }); });
    // stats, with what the selection would change
    let after = null; if (sel && sel.kind === 'gear') after = inv2StatsWith(p, c, sel.g, false); else if (s && s.zone === 'doll' && s.g) after = inv2StatsWith(p, c, s.g, true);
    const now = inv2Stats(p), SY = TY + 113; ctx.fillStyle = INV3_EDGE; ctx.fillRect(LX + 5, SY, LW - 10, 1); drawText(ctx, after ? (s.zone === 'doll' ? 'IF TAKEN OFF' : 'IF EQUIPPED') : 'STATS', LX + 6, SY + 3, after ? INV3_GOLD : '#c8bc98', { outline: OUTLINE });
    const names = ['HP', 'GLOW', 'DEF', 'DMG', 'CRIT', 'SPD'];
    INV2_STATS.forEach(([k, , , col, suf], i) => { const x = LX + 5 + (i % 2) * 55, y = SY + 14 + Math.floor(i / 2) * 22; drawStatIcon(ctx, x + 7, y + 8, col, k); drawText(ctx, names[i], x + 16, y + 1, INV3_DIM, { outline: OUTLINE }); drawText(ctx, now[i] + (suf || ''), x + 16, y + 10, '#ffffff', { outline: OUTLINE });
      if (after) { const d = Math.round((after[i] - now[i]) * 100) / 100; if (d) drawText(ctx, (d > 0 ? '+' : '') + d, x + 53, y + 10, d > 0 ? C_GOOD : C_BAD, { align: 'right', outline: OUTLINE }); } });
    const sk = Object.keys(STATS); sk.forEach((k, i) => drawText(ctx, STATS[k].slice(0, 3).toUpperCase() + ' ' + c.stats[k], LX + 6 + (i % 3) * 37, SY + 82 + Math.floor(i / 3) * 9, '#a8a490'));
  }
  // ---- middle: tabs and the grid
  const MX = 124, GX = MX + 4, GY = TY + 34, CS = 20, GP = 2; inv3Frame(ctx, MX, TY, 116, PH, null);
  tabs.forEach((t, i) => { const x = MX + 4 + i * 22, y = TY + 4, on = pn.tab === i; ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, 21, 15); ctx.fillStyle = on ? '#3e3a2a' : '#191b19'; ctx.fillRect(x, y, 19, 13); if (on) { ctx.fillStyle = INV3_GOLD; ctx.fillRect(x, y + 12, 19, 1); }
    ctx.globalAlpha = (on ? 1 : 0.55) * open; if (i === 0) invIcon(ctx, inv3ArmorIcon('head', 'plate', 2), x, y - 2, 19, 0.8); else if (i === 2) { const f = (c.familiars || [])[0] || 'moth', fr = familiarSprites(f)[0].c; ctx.drawImage(fr, x + 2, y - 1, 15, Math.round(15 * fr.height / fr.width)); } else invIcon(ctx, i === 1 ? ITEM.draught : ITEM.key, x, y, 19, 1); ctx.globalAlpha = open;
    if (pn.zone === 'tabs' && pn.ti === i) pn.selRect = { x, y, w: 19, h: 13 }; hit(x, y, 19, 13, () => { pn.tab = i; pn.ti = i; pn.cur = 0; pn.zone = 'grid'; Audio2.fx('menu'); }); });
  { const w = 20, x = MX + 112 - w, y = TY + 4; ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, w + 2, 15); ctx.fillStyle = '#191b19'; ctx.fillRect(x, y, w, 13); drawText(ctx, (c.bagSort || 'rarity') === 'rarity' ? 'RAR' : 'SLOT', x + w / 2, y + 3, '#c8bc98', { align: 'center' }); if (pn.zone === 'tabs' && pn.ti === tabs.length) pn.selRect = { x, y, w, h: 13 }; hit(x, y, w, 13, () => { pn.zone = 'tabs'; pn.ti = tabs.length; inv3Act(pn, 'confirm'); }); }
  drawText(ctx, (tabs[pn.tab] || tabs[0]).name, MX + 5, TY + 21, INV3_TEXT, { outline: OUTLINE });
  if (pn.tab === 0) { const used = bagUsed(c); drawText(ctx, used + '/' + BAG_SIZE, MX + 111, TY + 21, used >= BAG_SIZE ? C_BAD : INV3_DIM, { align: 'right', outline: OUTLINE }); }
  const dollK = s && s.zone === 'doll' && SLOTS.includes(s.k) ? s.k : null;
  for (let k = 0; k < 25; k++) { const x = GX + (k % 5) * (CS + GP), y = GY + Math.floor(k / 5) * (CS + GP), e = ents[k];
    inv3Cell(ctx, x, y, CS, e, { dim: dollK && e && e.kind === 'gear' && e.slot !== dollK, hl: dollK && e && e.kind === 'gear' && e.slot === dollK });
    if (pn.zone === 'grid' && pn.cur === k) pn.selRect = { x, y, w: CS, h: CS };
    hit(x, y, CS, CS, () => { if (pn.zone === 'grid' && pn.cur === k) inv3Act(pn, 'confirm'); pn.zone = 'grid'; pn.cur = k; }); }
  pn.bagRect = { x: GX + 44, y: GY + 108, w: CS, h: CS };
  if (!ents.length) drawText(ctx, pn.tab === 0 ? 'Your bag is empty.' : 'Nothing here yet.', MX + 58, GY + 46, INV3_DIM, { align: 'center', outline: OUTLINE });
  // purse and a key to the badges
  const PY = GY + 5 * (CS + GP) + 3; ctx.fillStyle = INV3_EDGE; ctx.fillRect(MX + 4, PY, 108, 1);
  ctx.drawImage(ITEM.glimmer, MX + 6, PY + 5); drawText(ctx, '' + (c.glimmer || 0), MX + 18, PY + 6, '#f4ecc8', { outline: OUTLINE });
  if (pn.tab === 0 && pn.mode !== 'bank') { const ly = PY + 20; inv3Tri(ctx, MX + 9, ly + 2, true, C_GOOD); drawText(ctx, 'better', MX + 15, ly, INV3_DIM); inv3Tri(ctx, MX + 62, ly + 2, false, C_BAD); drawText(ctx, 'worse', MX + 68, ly, INV3_DIM);
    ctx.fillStyle = '#ff9a40'; ctx.fillRect(MX + 8, ly + 12, 2, 3); ctx.fillRect(MX + 8, ly + 16, 2, 1); drawText(ctx, 'poor fit', MX + 15, ly + 11, INV3_DIM); inv3NewPip(ctx, MX + 59, ly + 12); drawText(ctx, 'new', MX + 70, ly + 11, INV3_DIM); }
  else if (pn.tab === 1) wrapText('Ready one as your tool, then use it in play.', 106).forEach((t, i) => drawText(ctx, t, MX + 6, PY + 20 + i * 10, INV3_DIM));
  // ---- right: the details card, with its buttons
  const RX = 245 + slide, RW = W - RX - 5; inv3Frame(ctx, RX, TY, RW, PH, null);
  if (s) { const D = inv3Detail(pn, s, RW); let y = TY + 5;
    if (D.tag) { const tw = textWidth(D.tag) + 6; ctx.fillStyle = D.tag === 'NEW' ? '#ffe070' : INV3_GOLD; ctx.fillRect(RX + RW - tw - 4, y, tw, 9); drawText(ctx, D.tag, RX + RW - tw - 1, y + 1, '#2a1e08'); y += 11; }
    wrapText(D.title, RW - 8).slice(0, 2).forEach(t => { drawText(ctx, t, RX + 4, y, D.col, { outline: OUTLINE }); y += 10; });
    if (D.icon || D.fam) { const bx = RX + Math.round(RW / 2) - 17; invSlot(ctx, bx, y + 2, 34, false, D.col); if (D.fam) { const fr = familiarSprites(D.fam)[Math.floor(G.frame / 10) % 3].c; ctx.drawImage(fr, bx + 17 - fr.width, y + 19 - fr.height, fr.width * 2, fr.height * 2); } else invIcon(ctx, D.icon, bx, y + 2, 34, 2); y += 40; }
    ctx.fillStyle = INV3_EDGE; ctx.fillRect(RX + 4, y, RW - 8, 1); y += 3;
    const acts = inv3Actions(pn, s), bottom = TY + PH - 6 - acts.length * 11 - (pn.ask || pn.msg ? 22 : 0);
    for (const [t, col, r, rc] of D.L) { const parts = r ? [t] : wrapText(t, RW - 8); for (const part of parts) { if (y > bottom - 10) break; drawText(ctx, part, RX + 4, y, col || INV3_TEXT); if (r) drawText(ctx, r, RX + RW - 4, y, rc || INV3_TEXT, { align: 'right' }); y += 10; } }
    let ay = TY + PH - 4 - acts.length * 11; for (const a of acts) { inv3Glyphs(ctx, pn, RX + 4, ay, [a]); ay += 11; }
  }
  const note = pn.ask && G.frame - pn.ask.t < 170 ? { t: pn.ask.text, col: C_BAD } : pn.msg && pn.msg.life > 0 ? pn.msg : null;
  if (note) { const L = wrapText(note.t, RW - 8).slice(0, 2), y0 = TY + PH - 6 - inv3Actions(pn, s).length * 11 - 20; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(RX + 2, y0 - 1, RW - 4, 21); L.forEach((t, i) => drawText(ctx, t, RX + 4, y0 + i * 10, note.col)); }
  if (pn.msg) pn.msg.life--;
  // ---- bottom: how to get around
  const hy = H - 13; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, hy - 4, W, 17);
  const nav = []; if (pn.mode === 'normal') nav.push(['LB', 'RB']); nav.push(['B', pn.mode === 'sell' ? 'Back' : 'Close']);
  let hx = 8; if (pn.mode === 'normal') { hx += invPadGlyph(ctx, hx, hy, 'LB') + 2; hx += invPadGlyph(ctx, hx, hy, 'RB') + 3; drawText(ctx, 'Screens', hx, hy + 1, '#dedac8', { outline: OUTLINE }); hx += 44; }
  hx = inv3Glyphs(ctx, pn, hx, hy, [['B', pn.mode === 'sell' ? 'Back' : 'Close']]);
  drawText(ctx, pn.zone === 'grid' && Math.floor(pn.cur / 5) === 0 && !bank ? 'Up: tabs' : pn.zone === 'tabs' ? 'Left/Right: switch tab' : Input.lastDevice && Input.lastDevice.startsWith('k') ? 'Arrows or mouse to choose' : 'Stick to choose', W - 6, hy + 1, INV3_DIM, { align: 'right', outline: OUTLINE });
  inv3Cursor(ctx, pn); inv3Effects(ctx, pn); ctx.globalAlpha = 1;
  inv3Newness(pn, s);
}
function inv3Newness(pn, s) { // a piece stops being "new" once you have looked at it for a moment
  if (s && s.e && s.e.isNew) { pn.hoverT = (pn.hoverT || 0) + 1; if (pn.hoverT > 40) delete s.e.g.n; }
}

// ---------- the half-screen version, for split-screen co-op (170 x 256, drawn at full sharpness) ----------
function inv3DrawCompact(pn, ctx, X, Y, W, H) {
  const p = pn.p, c = pn.c; ensureGear(c); pn.rects = []; pn.slotRect = {}; pn.selRect = null; const hit = (x, y, w, h, fn) => pn.rects.push({ x, y, w, h, fn });
  const s = inv3Sel(pn), bank = pn.mode === 'bank', tabs = inv3Tabs(pn), ents = inv3Entries(pn), sel = s && s.zone === 'grid' && s.e, mid = X + Math.round(W / 2);
  ctx.fillStyle = 'rgb(8,10,10)'; ctx.fillRect(X, Y, W, H);
  // header: who, level, glimmer, and their health (the game's own bar is under this panel)
  if (pn.hp0 !== undefined && p.hp < pn.hp0) pn.hurtT = 26; pn.hp0 = p.hp; if (pn.hurtT > 0) pn.hurtT--;
  drawText(ctx, 'P' + (p.idx + 1) + ' ' + (c.name || ''), X + 4, Y + 2, PCOL[p.idx], { outline: OUTLINE });
  ctx.drawImage(ITEM.glimmer, X + W - 46, Y + 1); drawText(ctx, '' + (c.glimmer || 0), X + W - 4, Y + 2, '#f4ecc8', { align: 'right', outline: OUTLINE });
  const hpf = clamp(p.hp / p.maxHp(), 0, 1); ctx.fillStyle = OUTLINE; ctx.fillRect(X + 3, Y + 11, W - 6, 4); ctx.fillStyle = '#301818'; ctx.fillRect(X + 4, Y + 12, W - 8, 2); ctx.fillStyle = pn.hurtT > 0 && G.frame % 6 < 3 ? '#ffffff' : '#3ccf5a'; ctx.fillRect(X + 4, Y + 12, Math.round((W - 8) * hpf), 2);
  let y = Y + 18;
  if (bank) { // stash on top, bag below
    const st = stashOf(c); drawText(ctx, 'STASH ' + st.length + '/' + STASH_SIZE + '   page ' + (pn.page + 1) + '/2', X + 6, y, '#c8bc98', { outline: OUTLINE }); y += 10;
    const cs = 15, gx = mid - 39; for (let k = 0; k < 25; k++) { const x = gx + (k % 5) * 16, yy = y + Math.floor(k / 5) * 16, g = st[pn.page * STASH_PAGE + k]; inv3Cell(ctx, x, yy, cs, g ? { kind: 'gear', g, col: RARITY[g.r].col, icon: inv3GearIcon(g) } : null); if (pn.zone === 'stash' && pn.si === k) pn.selRect = { x, y: yy, w: cs, h: cs }; hit(x, yy, cs, cs, () => { if (pn.zone === 'stash' && pn.si === k) inv3Act(pn, 'confirm'); pn.zone = 'stash'; pn.si = k; }); }
    pn.stashRect = { x: mid - 8, y: y + 32, w: cs, h: cs }; y += 84;
  } else {
    // all eight slots in a row
    const S = 18, x0 = mid - Math.round((8 * S + 7 * 3) / 2), target = sel && sel.kind === 'gear' ? sel.slot : sel && sel.kind === 'cons' ? 'tool' : null;
    INV3_DOLL.forEach((k, i) => { const x = x0 + i * (S + 3), on = pn.zone === 'doll' && pn.di === i; invSlot(ctx, x, y, S, false, null); const rc = inv3DollIcon(ctx, pn, k, x, y, S); if (rc) { ctx.fillStyle = rc; ctx.fillRect(x, y + S - 2, S, 1); }
      if (target === k) { ctx.globalAlpha = 0.4 + 0.3 * Math.sin(G.frame / 6); ctx.fillStyle = INV3_GOLD; ctx.fillRect(x - 1, y - 1, S + 2, 1); ctx.fillRect(x - 1, y + S, S + 2, 1); ctx.fillRect(x - 1, y - 1, 1, S + 2); ctx.fillRect(x + S, y - 1, 1, S + 2); ctx.globalAlpha = 1; }
      if (i === 4) { ctx.fillStyle = INV3_EDGE; ctx.fillRect(x - 2, y + 2, 1, S - 4); }
      pn.slotRect[k] = { x, y, w: S, h: S }; if (on) pn.selRect = pn.slotRect[k]; hit(x, y, S, S, () => { if (pn.zone === 'doll' && pn.di === i) inv3Act(pn, 'confirm'); pn.zone = 'doll'; pn.di = i; }); });
    y += S + 4;
    // the six stats, with what the selection would change
    let after = null; if (sel && sel.kind === 'gear' && pn.mode === 'normal') after = inv2StatsWith(p, c, sel.g, false); else if (s && s.zone === 'doll' && s.g) after = inv2StatsWith(p, c, s.g, true);
    const now = inv2Stats(p), names = ['HP', 'GLOW', 'DEF', 'DMG', 'CRIT', 'SPD'], cw = Math.floor((W - 8) / 2);
    INV2_STATS.forEach(([, , , col, suf], i) => { const x = X + 5 + (i % 2) * cw, yy = y + Math.floor(i / 2) * 9; drawText(ctx, names[i], x, yy, col); drawText(ctx, '' + now[i] + (suf || ''), x + 27, yy, '#ffffff');
      if (after) { const d = Math.round((after[i] - now[i]) * 100) / 100; if (d) drawText(ctx, (d > 0 ? '+' : '') + d, x + cw - 4, yy, d > 0 ? C_GOOD : C_BAD, { align: 'right' }); } });
    y += 28;
  }
  // tabs
  const CS = bank ? 18 : 20, GP = 2, gw = 5 * CS + 4 * GP, gx = mid - Math.round(gw / 2);
  if (!bank) {
    tabs.forEach((t, i) => { const x = gx + i * 22, on = pn.tab === i; ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, 21, 13); ctx.fillStyle = on ? '#3e3a2a' : '#191b19'; ctx.fillRect(x, y, 19, 11); if (on) { ctx.fillStyle = INV3_GOLD; ctx.fillRect(x, y + 10, 19, 1); }
      ctx.globalAlpha = on ? 1 : 0.55; if (i === 0) invIcon(ctx, inv3ArmorIcon('head', 'plate', 2), x, y - 3, 19, 0.7); else if (i === 2) { const f = (c.familiars || [])[0] || 'moth', fr = familiarSprites(f)[0].c; ctx.drawImage(fr, x + 3, y - 1, 13, Math.round(13 * fr.height / fr.width)); } else invIcon(ctx, i === 1 ? ITEM.draught : ITEM.key, x, y - 1, 19, 0.9); ctx.globalAlpha = 1;
      if (pn.zone === 'tabs' && pn.ti === i) pn.selRect = { x, y, w: 19, h: 11 }; hit(x, y, 19, 11, () => { pn.tab = i; pn.ti = i; pn.cur = 0; pn.zone = 'grid'; }); });
    { const w = 20, x = gx + gw - w; ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, w + 2, 13); ctx.fillStyle = '#191b19'; ctx.fillRect(x, y, w, 11); drawText(ctx, (c.bagSort || 'rarity') === 'rarity' ? 'RAR' : 'SLOT', x + w / 2, y + 2, '#c8bc98', { align: 'center' }); if (pn.zone === 'tabs' && pn.ti === tabs.length) pn.selRect = { x, y, w, h: 11 }; hit(x, y, w, 11, () => { pn.zone = 'tabs'; pn.ti = tabs.length; inv3Act(pn, 'confirm'); }); }
    y += 13;
  }
  drawText(ctx, bank ? 'BAG' : (tabs[pn.tab] || tabs[0]).name, gx, y, INV3_TEXT, { outline: OUTLINE });
  if (pn.tab === 0) { const used = bagUsed(c); drawText(ctx, (pn.mode === 'sell' ? 'SELLING  ' : '') + used + '/' + BAG_SIZE, gx + gw, y, used >= BAG_SIZE ? C_BAD : INV3_DIM, { align: 'right', outline: OUTLINE }); }
  y += 10;
  const dollK = s && s.zone === 'doll' && SLOTS.includes(s.k) ? s.k : null;
  for (let k = 0; k < 25; k++) { const x = gx + (k % 5) * (CS + GP), yy = y + Math.floor(k / 5) * (CS + GP), e = ents[k];
    inv3Cell(ctx, x, yy, CS, e, { dim: dollK && e && e.kind === 'gear' && e.slot !== dollK, hl: dollK && e && e.kind === 'gear' && e.slot === dollK });
    if (pn.zone === 'grid' && pn.cur === k) pn.selRect = { x, y: yy, w: CS, h: CS }; hit(x, yy, CS, CS, () => { if (pn.zone === 'grid' && pn.cur === k) inv3Act(pn, 'confirm'); pn.zone = 'grid'; pn.cur = k; }); }
  pn.bagRect = { x: mid - CS / 2, y: y + 4 * (CS + GP), w: CS, h: CS };
  if (!ents.length) drawText(ctx, pn.tab === 0 ? 'Your bag is empty.' : 'Nothing here yet.', mid, y + 46, INV3_DIM, { align: 'center', outline: OUTLINE });
  y += 5 * (CS + GP) + 1;
  // the details, as much as fits
  const fy = Y + H - 13, rows = Math.max(1, Math.floor((fy - 2 - y) / 9));
  if (s) { const D = inv3Detail(pn, s, W - 4), L = [];
    L.push([D.title, D.col, D.tag || '', D.tag === 'NEW' ? '#ffe070' : INV3_GOLD]);
    if (s.zone === 'grid' && s.e && s.e.kind === 'gear' && pn.mode === 'normal') { const g = s.e.g, wg = wornIn(c, s.e.slot); L.push([RARITY[g.r].name + ' ' + WEIGHT[ARMOR[g.b].type].name + ' ' + SLOT_INFO[s.e.slot].name, INV3_DIM]); if (wg) L.push(['vs ' + gearName(wg), INV3_DIM]); for (const k in g.a) L.push([AFFIX[k].text(g.a[k]), '#a8d0ff']); const f = fitOf(c, ARMOR[g.b].type) || {}; if (f.note) wrapText(f.note, W - 12).forEach(t => L.push([t, '#ffa860'])); }
    else D.L.forEach(l => L.push(l));
    const note = pn.ask && G.frame - pn.ask.t < 170 ? { t: pn.ask.text, col: C_BAD } : pn.msg && pn.msg.life > 0 ? pn.msg : null;
    const show = note ? L.slice(0, Math.max(1, rows - 2)).concat(wrapText(note.t, W - 10).slice(0, 2).map(t => [t, note.col])) : L.slice(0, rows);
    ctx.fillStyle = 'rgba(24,26,24,0.95)'; ctx.fillRect(X + 2, y - 1, W - 4, fy - y - 1); ctx.fillStyle = INV3_EDGE; ctx.fillRect(X + 2, y - 1, W - 4, 1);
    show.forEach(([t, col, r, rc], i) => { drawText(ctx, t, X + 5, y + 1 + i * 9, col || INV3_TEXT); if (r) drawText(ctx, r, X + W - 5, y + 1 + i * 9, rc || INV3_TEXT, { align: 'right' }); });
  }
  if (pn.msg) pn.msg.life--;
  // this player's own buttons
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(X, fy - 1, W, 14);
  { const bt = pn.mode === 'sell' ? 'Back' : 'Close', ld = Input.lastDevice; Input.lastDevice = (Input.owner[p.idx] || [])[0] || ld; const bw = invPadGlyph(ctx, -999, -999, 'B'); Input.lastDevice = ld; const bx = X + W - 4 - bw - 3 - textWidth(bt);
    inv3Glyphs(ctx, pn, bx, fy + 1, [['B', bt]]); inv3Glyphs(ctx, pn, X + 4, fy + 1, inv3Actions(pn, s), bx - 4); } // Close is always there, on the right
  if (pn.hurtT > 0) { ctx.globalAlpha = pn.hurtT / 26; ctx.fillStyle = C_BAD; ctx.fillRect(X, Y, W, 2); ctx.fillRect(X, Y + H - 2, W, 2); ctx.fillRect(X, Y, 2, H); ctx.fillRect(X + W - 2, Y, 2, H); ctx.globalAlpha = 1; }
  inv3Cursor(ctx, pn); inv3Effects(ctx, pn); inv3Newness(pn, s);
}

// ---------- wiring it in ----------
PANELS.inventory = function (o = {}) {
  const p = (UI.actor && !UI.actor.remote && UI.actor) || G.players.find(q => !q.remote) || G.players[0], c = p.char; ensureGear(c); stashOf(c);
  const mode = o.mode || 'normal', back = o.back || (o.own || o.coop ? () => UI.close() : () => UI.open(PANELS.pause()));
  const pn = { full: true, invOpts: o, title: 'Inventory', mode, p, c, zone: 'grid', tab: 0, ti: 0, cur: 0, di: 0, si: 0, page: 0, rects: [], onBack: back, fx: [] };
  if (mode === 'normal') pn.invScreen = 0; // LB / RB still move between Inventory, Skills, Map and Quests
  pn.close = () => { if (pn.coopSplit) { CoopInv.remove(p); return; } back(); };
  pn.handle = () => inv3Handle(pn);
  pn.draw = ctx => inv3DrawFull(pn, ctx);
  return pn;
};
// split-screen co-op: the half-screen layout, inside that player's own view
{ const o = CoopInv.add; CoopInv.add = function (p, mode) {
  const r = o.apply(this, arguments), pn = this.open.get(p.idx);
  if (pn && pn.coopSplit) { pn.shrunk = false; pn.compact = true; pn.zone = 'grid'; pn.cur = 0; }
  return r;
}; }
let inv3Buf = null, inv3Queue = null;
// drawn after everything else on the HUD (stamina bars and the like), so nothing from play shows through a player's open bag
// (collected while the HUD draws, then painted onto the finished window picture, scaled up and crisp, above every message and title)
{ const o = render; render = function () { inv3Queue = []; try { o.apply(this, arguments); } finally { const q = inv3Queue; inv3Queue = null; const S = G.scale;
  for (const [pn, v] of q) { const prev = UI.actor; UI.actor = pn.p; screenX.save(); screenX.setTransform(S, 0, 0, S, 0, 0); screenX.imageSmoothingEnabled = false; screenX.beginPath(); screenX.rect(v.x, v.y, v.w, v.h); screenX.clip(); try { inv3DrawInView(screenX, pn, v); } finally { screenX.restore(); UI.actor = prev; } } } }; }
drawInventoryCompact = function (ctx, pn, p, c, v) { if (inv3Queue) inv3Queue.push([pn, v]); else inv3DrawInView(ctx, pn, v); };
function inv3DrawInView(ctx, pn, v) {
  if (v.w >= 160 && v.h >= 240) { inv3DrawCompact(pn, ctx, v.x, v.y, v.w, v.h); return; }
  // three or four players: draw the half-screen layout, then fit it into the smaller quarter
  if (!inv3Buf) inv3Buf = makeCanvas(170, 256); const bx = inv3Buf.x; bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, 170, 256);
  inv3DrawCompact(pn, bx, 0, 0, 170, 256); const k = Math.min(v.w / 170, v.h / 256), w = Math.round(170 * k), h = Math.round(256 * k), ox = v.x + Math.round((v.w - w) / 2), oy = v.y + Math.round((v.h - h) / 2);
  ctx.fillStyle = 'rgb(8,10,10)'; ctx.fillRect(v.x, v.y, v.w, v.h); ctx.drawImage(inv3Buf.c, ox, oy, w, h);
  pn.rects = pn.rects.map(r => Object.assign({}, r, { x: ox + r.x * k, y: oy + r.y * k, w: r.w * k, h: r.h * k }));
};
// new pieces are marked until you have looked at them, and an upgrade says so when you pick it up
{ const o = giveGear; giveGear = function (p, g) {
  const ok = o.apply(this, arguments);
  if (ok && g) { g.n = 1; try { const c = p.char, now = inv2Stats(p), aft = inv2StatsWith(p, c, g, false); let s = 0; for (let i = 0; i < now.length; i++) s += (aft[i] - now[i]) * INV3_WEIGHT[i]; if (s > 0.01 && !p.remote) FX.text(p.cx, p.y - 22, 'UPGRADE', C_GOOD); } catch (e) { } }
  return ok;
}; }
