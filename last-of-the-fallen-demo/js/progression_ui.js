// ===== The Skills screen: Talents, Abilities and Milestones. Full screen when playing alone, and a half-screen copy inside each player's own
// view in split-screen co-op (LB in a player's bag switches to it). =====
'use strict';
const PTABS = ['TALENTS', 'ABILITIES', 'MILESTONES'];
const PNODE_COL = { have: null, open: '#5a5464', level: '#2c2832', locked: '#24202a', closed: '#141118' };

function abIcon(ctx, k, x, y, s, dim) {
  const u = s / 16, R = (X, Y, W, H, col) => { ctx.fillStyle = col; ctx.fillRect(x + X * u, y + Y * u, Math.max(1, W * u), Math.max(1, H * u)); }, c = PAB[k].col;
  ctx.save(); if (dim) ctx.globalAlpha *= 0.35;
  switch (k) {
    case 'ember_bolt': R(1, 8, 3, 1, '#c04020'); R(3, 7, 5, 3, '#ff7030'); R(7, 5, 6, 7, OUTLINE); R(8, 5, 5, 6, c); R(9, 6, 3, 4, '#ffe080'); break;
    case 'lantern_burst': ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.arc(x + 8 * u, y + 8 * u, 6 * u, 0, 7); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 1.5 * u; ctx.stroke(); R(7, 7, 2, 2, '#ffffff'); break;
    case 'stone_ward': R(3, 2, 10, 9, OUTLINE); R(4, 11, 8, 2, OUTLINE); R(6, 13, 4, 2, OUTLINE); R(4, 3, 8, 8, '#8a8270'); R(5, 11, 6, 1, '#8a8270'); R(7, 12, 2, 2, '#8a8270'); R(5, 4, 3, 5, c); break;
    case 'thorn_lash': for (let i = 0; i < 13; i++) { const yy = 7 + Math.round(Math.sin(i / 2) * 3); R(2 + i, yy - 0.5, 1, 3, OUTLINE); R(2 + i, yy, 1, 2, c); if (i % 4 === 1) R(2 + i, yy - 2, 1, 2, '#d8ffb0'); } break;
    case 'gale_slash': for (let k2 = 0; k2 < 2; k2++) for (let i = 0; i < 5; i++) { R(2 + k2 * 5 + i, 3 + i, 2, 1, c); R(2 + k2 * 5 + i, 12 - i, 2, 1, c); } break;
    case 'mend': R(5, 2, 6, 12, OUTLINE); R(2, 5, 12, 6, OUTLINE); R(6, 3, 4, 10, c); R(3, 6, 10, 4, c); R(7, 4, 2, 8, '#e0ffe8'); break;
    case 'chain_spark': for (const [a, b, w, h] of [[9, 1, 3, 1], [8, 2, 3, 2], [6, 4, 4, 2], [5, 6, 6, 2], [8, 8, 3, 2], [7, 10, 2, 2], [6, 12, 2, 2], [5, 14, 2, 1]]) { R(a - 0.5, b - 0.5, w + 1, h + 1, OUTLINE); R(a, b, w, h, c); } R(7, 6, 2, 2, '#ffffff'); break;
  }
  ctx.restore();
}
function pNode(ctx, x, y, n, st, col, sel) { // a node: circle (passive), diamond (technique), star (capstone)
  const r = n.t === 'c' ? 7 : n.t === 't' ? 6 : 5, fill = st === 'have' ? col : PNODE_COL[st], poly = pts => { ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(x + a, y + b) : ctx.moveTo(x + a, y + b)); ctx.closePath(); };
  const shape = rr => { if (n.t === 't') poly([[0, -rr], [rr, 0], [0, rr], [-rr, 0]]); else if (n.t === 'c') { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? rr * 0.5 : rr; pts.push([Math.cos(a) * q, Math.sin(a) * q]); } poly(pts); } else { ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); } };
  ctx.fillStyle = OUTLINE; shape(r + 1.5); ctx.fill(); ctx.fillStyle = fill; shape(r); ctx.fill();
  if (st === 'have') { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - 2, y - r + 2, 2, 2); }
  if (st === 'open') { ctx.strokeStyle = rgba(col, 0.55 + 0.35 * Math.sin(G.frame / 8)); ctx.lineWidth = 1; shape(r + 3); ctx.stroke(); }
  if (st === 'closed') { ctx.strokeStyle = '#4a3a44'; ctx.beginPath(); ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x + 3, y - 3); ctx.lineTo(x - 3, y + 3); ctx.stroke(); }
  if (n.lvShow) drawText(ctx, '' + PROW_LV[n.row], x + 1, y - 3, '#8a8494', { align: 'center' });
}

// ---------- the panel ----------
function makeProg(p, o = {}) {
  const c = p.char; ensureGear(c); progOf(c);
  const pn = { p, c, tab: o.tab || 0, zone: 'main', b: 0, nid: 'b_keen', ai: 0, az: 'list', ei: 0, mc: 0, mi: 0, rects: [], pos: {}, compact: !!o.compact, coop: !!o.coop, close: o.close, back: o.back, openT: 0, fx: [] };
  if (c.progNote) { pn.msg = { t: 'The skill tree has been rebuilt with four branches and evolving abilities. ' + c.progNote + ' skill points are yours to spend.', col: INV3_GOLD, life: 400 }; c.progNote = 0; }
  return pn;
}
function progSay(pn, t, col) { pn.msg = { t, col: col || INV3_TEXT, life: 200 }; }
function progFlash(pn, text, col) { pn.flash = { text, col, t: 0 }; }
function progLearn(pn, n) {
  const c = pn.c, p = pn.p, st = pState(c, n);
  if (st === 'have') return progSay(pn, n.name + ' is already yours.', INV3_DIM);
  if (st === 'closed') return progSay(pn, 'You chose another talent here. Unlearn the tree (press Y twice) to choose again.', C_BAD);
  if (st === 'locked') return progSay(pn, n.need && !n.need.every(r => tHas(c, r)) ? 'Needs ' + n.need.map(r => TNODE[r].name).join(', ') + ' first.' : 'Learn a talent that leads here first.', C_BAD);
  if (st === 'level') return progSay(pn, 'This row opens at level ' + PROW_LV[n.row] + '.', C_BAD);
  if ((c.treePts || 0) < n.cost) { Audio2.fx('wrong', 0.5); return progSay(pn, 'Needs ' + n.cost + ' skill point' + (n.cost > 1 ? 's' : '') + '. Level up, beat bosses and champions, or finish quests.', C_BAD); }
  if (n.grp && !(pn.ask && pn.ask.key === n.id && G.frame - pn.ask.t < 200)) { pn.ask = { key: n.id, t: G.frame, text: 'Press A again to learn ' + n.name + '. The other choice' + (n.row === 3 ? 's' : '') + ' in this row will close.' }; Audio2.fx('menu'); return; }
  pn.ask = null; c.treePts -= n.cost; c.tree.n[n.id] = 1; p.hp = Math.min(p.hp, p.maxHp()); p.glow = Math.min(p.glow, p.maxGlow());
  const big = n.t !== 'p'; progFanfare(p, TREE2[n.b].col, big); progFlash(pn, n.name.toUpperCase(), TREE2[n.b].col);
  progSay(pn, n.name + ' learned! ' + n.text, TREE2[n.b].col); if (!Net.isGuest) saveGame();
}
function progRespec(pn) {
  const c = pn.c, p = pn.p, s = tSpent(c);
  if (!s) return progSay(pn, 'No talents learned yet.', INV3_DIM);
  if ((c.glimmer || 0) < s * RESPEC_GL) return progSay(pn, 'Unlearning the tree costs ' + s * RESPEC_GL + ' glimmer.', C_BAD);
  if (!(pn.ask && pn.ask.key === 'respec' && G.frame - pn.ask.t < 200)) { pn.ask = { key: 'respec', t: G.frame, text: 'Press Y again to unlearn every talent for ' + s * RESPEC_GL + ' glimmer and get ' + s + ' points back.' }; return; }
  pn.ask = null; c.glimmer -= s * RESPEC_GL; c.tree.n = {}; c.treePts += s; p.hp = Math.min(p.hp, p.maxHp()); p.glow = Math.min(p.glow, p.maxGlow());
  Audio2.fx('shrine'); progSay(pn, 'Talents unlearned. ' + s + ' points are yours to spend again.', C_GOOD); if (!Net.isGuest) saveGame();
}
// the evolution slot under the cursor: 0 rank I, 1 A-II, 2 A-III, 3 B-II, 4 B-III
function progEvoInfo(pn, k, ei) {
  const c = pn.c, a = abOf(c, k), D = PAB[k], path = ei === 0 ? null : ei <= 2 ? 'a' : 'b', rank = ei === 0 ? 1 : ei % 2 ? 2 : 3;
  const have = ei === 0 ? a.r >= 1 : (rank === 2 ? abPath(c, k, path) : abPath(c, k, path) && a.r >= 3);
  const other = path && a.r >= 2 && a.path !== path && !a.both;
  let next = null;
  if (!have) {
    if (ei === 0) next = abNext(c, k);
    else if (rank === 2 && a.r === 1) next = abNext(c, k, path);
    else if (rank === 2 && other && a.r >= 3) next = abNext(c, k);
    else if (rank === 3 && a.r === 2 && a.path === path) next = abNext(c, k);
  }
  const why = have ? '' : next ? (next.ok ? '' : next.why) : !a.r ? 'Learn the ability first.' : rank === 3 && !abPath(c, k, path) ? 'Take ' + D[path].name + ' first.' : other ? 'Opens with Ascension (level 26) after Rank III.' : '';
  return { path, rank, have, next, why, name: ei === 0 ? SKILLS[k].name : D[path].name + (rank === 3 ? ' III' : ' II'), text: ei === 0 ? D.base : D[path]['t' + rank] };
}
function progEvoBuy(pn, k, ei) {
  const I = progEvoInfo(pn, k, ei);
  if (I.have) return progSay(pn, I.name + ' is already yours.', INV3_DIM);
  if (!I.next) return progSay(pn, I.why || 'Not yet.', C_BAD);
  if (!I.next.ok) { Audio2.fx('wrong', 0.5); return progSay(pn, I.next.why, C_BAD); }
  if (I.next.kind === 'r2' && !(pn.ask && pn.ask.key === k + ei && G.frame - pn.ask.t < 200)) { pn.ask = { key: k + ei, t: G.frame, text: 'Press A again to evolve into ' + PAB[k][I.path].name + '. The other form stays closed until Ascension.' }; Audio2.fx('menu'); return; }
  pn.ask = null; const err = abBuy(pn.p, k, I.path);
  if (err) return progSay(pn, err, C_BAD);
  progFlash(pn, (I.next.kind === 'learn' ? SKILLS[k].name : I.next.kind === 'asc' ? 'ASCENDED ' + SKILLS[k].name : I.name).toUpperCase(), PAB[k].col);
  progSay(pn, I.next.kind === 'learn' ? SKILLS[k].name + ' learned. Press X or Y to put it on a button.' : I.name + ': ' + I.text, PAB[k].col);
}
function progEquip(pn, k, slot) {
  const c = pn.c; if (!abOf(c, k).r) return progSay(pn, 'Learn ' + SKILLS[k].name + ' first.', C_BAD);
  const other = 1 - slot; if (c.equipped[other] === k) c.equipped[other] = c.equipped[slot] || null;
  c.equipped[slot] = k; Audio2.fx('select'); progSay(pn, SKILLS[k].name + ' is on Skill ' + (slot + 1) + '.', C_GOOD); if (!Net.isGuest) saveGame();
}

// ---------- moving around ----------
function progHandle(pn) {
  const M = a => Input.menu(a);
  if (M('back')) { Audio2.fx('menu'); (pn.close || pn.back || (() => UI.close()))(); return; }
  if (Input.click) for (const r of pn.rects) if (Input.clickIn(r)) { r.fn(); return; }
  if (Input.hasKeyboard(Input.menuDevs) && Input.justTapped) for (let i = 0; i < 3; i++) if (Input.justTapped.has('Digit' + (i + 1))) { pn.tab = i; pn.zone = 'main'; }
  const before = JSON.stringify([pn.tab, pn.zone, pn.nid, pn.b, pn.ai, pn.az, pn.ei, pn.mc, pn.mi]);
  if (pn.zone === 'tabs') { if (M('left')) pn.tab = (pn.tab + 2) % 3; else if (M('right')) pn.tab = (pn.tab + 1) % 3; else if (M('down') || M('confirm')) pn.zone = 'main'; }
  else if (pn.tab === 0) {
    const dirs = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
    for (const d in dirs) if (M(d)) {
      const cur = pn.pos[pn.nid], [dx, dy] = dirs[d]; if (!cur) { pn.nid = TREE2[Object.keys(TREE2)[pn.b]].nodes[0].id; break; }
      let best = null, bs = 1e9;
      for (const id in pn.pos) { if (id === pn.nid) continue; const q = pn.pos[id], ex = q.x - cur.x, ey = q.y - cur.y, along = ex * dx + ey * dy, side = Math.abs(ex * dy) + Math.abs(ey * dx); if (along <= 2) continue; const s = along * 2 + side; if (s < bs) { bs = s; best = id; } }
      if (best) pn.nid = best;
      else if (d === 'up') pn.zone = 'tabs';
      else if (pn.compact && (d === 'left' || d === 'right')) { const keys = Object.keys(TREE2), nb = (pn.b + dx + 4) % 4, row = TNODE[pn.nid].row, cands = TREE2[keys[nb]].nodes.filter(n => n.row === row); pn.b = nb; pn.nid = (cands[dx > 0 ? 0 : cands.length - 1] || TREE2[keys[nb]].nodes[0]).id; }
      break;
    }
    if (!pn.compact) pn.b = Object.keys(TREE2).indexOf(TNODE[pn.nid].b);
    if (M('confirm')) progLearn(pn, TNODE[pn.nid]); else if (M('alt2')) progRespec(pn);
  } else if (pn.tab === 1) {
    const k = PAB_ORDER[pn.ai];
    if (pn.az === 'list') {
      if (M('up')) { if (pn.ai > 0) pn.ai--; else pn.zone = 'tabs'; } else if (M('down')) pn.ai = Math.min(PAB_ORDER.length - 1, pn.ai + 1);
      else if (M('right')) { pn.az = 'evo'; const a = abOf(pn.c, k); pn.ei = !a.r ? 0 : a.r === 1 ? 1 : a.path === 'b' ? (a.r >= 3 ? 1 : 4) : (a.r >= 3 ? 3 : 2); }
      else if (M('confirm')) { if (!abOf(pn.c, k).r) progEvoBuy(pn, k, 0); else { pn.az = 'evo'; pn.ei = abOf(pn.c, k).r === 1 ? 1 : 0; } }
    } else {
      if (M('left')) { if (pn.ei >= 3) pn.ei -= 2; else pn.az = 'list'; } else if (M('right')) { if (pn.ei >= 1 && pn.ei <= 2) pn.ei += 2; }
      else if (M('up')) { if (pn.ei === 2 || pn.ei === 4) pn.ei--; else if (pn.ei) pn.ei = 0; else pn.zone = 'tabs'; } else if (M('down')) { if (pn.ei === 0) pn.ei = 1; else if (pn.ei === 1 || pn.ei === 3) pn.ei++; }
      else if (M('confirm')) progEvoBuy(pn, k, pn.ei);
    }
    if (M('alt')) progEquip(pn, k, 0); else if (M('alt2')) progEquip(pn, k, 1);
  } else {
    const n = pn.mc ? PFEATS.length : PMILE.length;
    if (M('up')) { if (pn.mi > 0) pn.mi--; else pn.zone = 'tabs'; } else if (M('down')) pn.mi = Math.min(n - 1, pn.mi + 1);
    else if (M('left') || M('right')) { pn.mc = 1 - pn.mc; pn.mi = Math.min(pn.mi, (pn.mc ? PFEATS.length : PMILE.length) - 1); }
  }
  if (JSON.stringify([pn.tab, pn.zone, pn.nid, pn.b, pn.ai, pn.az, pn.ei, pn.mc, pn.mi]) !== before) { Audio2.fx('menu', 0.45); if (!(pn.ask && (M('confirm') || M('alt2')))) pn.ask = null; }
}

// ---------- drawing ----------
function progBox(ctx, x, y, w, h, col, on) { ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = on ? '#2c2a22' : 'rgba(22,24,22,0.96)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = col || INV3_EDGE; ctx.fillRect(x, y, w, 1); }
function progCursor(ctx, pn, r) { pn.selRect = r; }
function drawProg(pn, ctx, X, Y, W, H) {
  const c = pn.c, p = pn.p, C = pn.compact; pn.rects = []; pn.selRect = null; const hit = (x, y, w, h, fn) => pn.rects.push({ x, y, w, h, fn });
  pn.openT++; ctx.fillStyle = 'rgb(8,10,10)'; ctx.fillRect(X, Y, W, H);
  if (!C) { const g = ctx.createRadialGradient(X + W / 2, Y + 90, 10, X + W / 2, Y + 90, W * 0.7); g.addColorStop(0, 'rgba(70,60,40,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(X, Y, W, H); }
  let y = Y + (C ? 2 : 15);
  if (C) { drawText(ctx, 'P' + (p.idx + 1) + ' ' + (c.name || ''), X + 4, y, PCOL[p.idx], { outline: OUTLINE }); inv3Glyphs(ctx, { coopSplit: true, p }, X + W - 50, y - 1, [['LB', 'Bag']]); y += 11; }
  // tabs, then points and shards
  let tx = X + 4; PTABS.forEach((t, i) => { const lab = C ? ['TREE', 'ABILITY', 'GOALS'][i] : t, w = textWidth(lab) + 8, on = pn.tab === i; ctx.fillStyle = OUTLINE; ctx.fillRect(tx - 1, y - 1, w + 2, 13); ctx.fillStyle = on ? '#3e3a2a' : '#191b19'; ctx.fillRect(tx, y, w, 11); if (on) { ctx.fillStyle = INV3_GOLD; ctx.fillRect(tx, y + 10, w, 1); }
    drawText(ctx, lab, tx + 4, y + 2, on ? '#f4f0e0' : '#8a8a78'); if (pn.zone === 'tabs' && on) progCursor(ctx, pn, { x: tx, y, w, h: 11 }); hit(tx, y, w, 11, () => { pn.tab = i; pn.zone = 'main'; Audio2.fx('menu'); }); tx += w + 4; });
  const pts = c.treePts || 0, sh = progOf(c).sh || 0, pstr = C ? pts + ' SP' : pts + ' pt' + (pts === 1 ? '' : 's'), sstr = '' + sh;
  { let rx = X + W - 4; drawText(ctx, sstr, rx, y + 2, '#ffb070', { align: 'right', outline: OUTLINE }); rx -= textWidth(sstr) + 3; ctx.fillStyle = OUTLINE; ctx.fillRect(rx - 6, y + 1, 6, 8); ctx.fillStyle = '#ff8a40'; ctx.fillRect(rx - 5, y + 3, 4, 4); ctx.fillStyle = '#ffe0a0'; ctx.fillRect(rx - 4, y + 2, 2, 2); rx -= 12;
    if (!C) { drawText(ctx, pstr, rx, y + 2, pts ? (G.frame % 50 < 38 ? C_HI : '#c8a040') : INV3_DIM, { align: 'right', outline: OUTLINE }); rx -= textWidth(pstr) + 8; drawText(ctx, 'Lv ' + c.level, rx, y + 2, INV3_DIM, { align: 'right', outline: OUTLINE }); }
    else drawText(ctx, pstr, rx, y + 2, pts ? C_HI : INV3_DIM, { align: 'right', outline: OUTLINE }); }
  y += 15;
  const detY = Y + H - (C ? 62 : 58), footY = Y + H - 12;
  let D = null; // what the details panel shows
  if (pn.tab === 0) D = progDrawTalents(pn, ctx, X, y, W, detY - y - 2, hit);
  else if (pn.tab === 1) D = progDrawAbilities(pn, ctx, X, y, W, detY - y - 2, hit);
  else D = progDrawMilestones(pn, ctx, X, y, W, detY - y - 2, hit);
  // details
  progBox(ctx, X + 3, detY, W - 6, footY - detY - 3, D && D.col);
  if (D) {
    let dy = detY + 3; drawText(ctx, D.title, X + 7, dy, D.col || INV3_TEXT, { outline: OUTLINE }); if (D.tag) drawText(ctx, D.tag, X + W - 7, dy, D.tagCol || INV3_DIM, { align: 'right', outline: OUTLINE }); dy += 10;
    const note = pn.ask && G.frame - pn.ask.t < 200 ? { t: pn.ask.text, col: C_BAD } : pn.msg && pn.msg.life > 0 ? pn.msg : null;
    const lines = []; wrapText(D.text, W - 14).forEach(t => lines.push([t, '#d8d4c4'])); if (D.status) wrapText(D.status, W - 14).forEach(t => lines.push([t, D.statusCol || INV3_DIM]));
    const room = Math.floor((footY - 4 - dy) / 9), nl = note ? wrapText(note.t, W - 14).slice(0, 2).map(t => [t, note.col]) : [];
    lines.slice(0, room - nl.length).concat(nl).forEach(([t, col], i) => drawText(ctx, t, X + 7, dy + i * 9, col));
  }
  if (pn.msg) pn.msg.life--;
  // buttons
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(X, footY - 2, W, 14);
  const acts = (D && D.acts) || [], back = [['B', pn.coop ? 'Close' : 'Back']], gp = { coopSplit: pn.coop, p };
  const ld = Input.lastDevice; if (pn.coop) Input.lastDevice = (Input.owner[p.idx] || [])[0] || ld; const bw = invPadGlyph(ctx, -999, -999, 'B') + 6 + textWidth(back[0][1]); Input.lastDevice = ld; inv3Glyphs(ctx, gp, X + W - 4 - bw, footY, back); inv3Glyphs(ctx, gp, X + 4, footY, acts, X + W - bw - 8);
  inv3Cursor(ctx, pn); progDrawFlash(pn, ctx, X, Y, W, H);
}
function progDrawFlash(pn, ctx, X, Y, W, H) {
  const f = pn.flash; if (!f) return; f.t++; if (f.t > 70) { pn.flash = null; return; }
  const a = f.t < 8 ? f.t / 8 : f.t > 50 ? (70 - f.t) / 20 : 1, cy = Y + Math.round(H * 0.4);
  ctx.globalAlpha = a * 0.25 * (f.t < 12 ? 1 - f.t / 12 : 0); ctx.fillStyle = '#ffffff'; ctx.fillRect(X, Y, W, H);
  ctx.globalAlpha = a * 0.85; ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(X, cy - 16, W, 34); ctx.fillStyle = f.col; ctx.fillRect(X, cy - 16, W, 1); ctx.fillRect(X, cy + 17, W, 1);
  ctx.globalAlpha = a; drawText(ctx, 'UNLOCKED', X + W / 2, cy - 12, '#c8bc98', { align: 'center', outline: OUTLINE });
  const sc = !pn.compact && textWidth(f.text) * 2 < W - 20 ? 2 : 1; drawText(ctx, f.text, X + W / 2, cy + (sc > 1 ? -2 : 1), f.col, { align: 'center', outline: OUTLINE, scale: sc });
  for (let i = 0; i < 6; i++) { const ang = f.t / 10 + i, rr = 20 + f.t; ctx.fillStyle = f.col; ctx.fillRect(Math.round(X + W / 2 + Math.cos(ang) * rr * 2.2), Math.round(cy + Math.sin(ang) * rr * 0.5), 2, 2); }
  ctx.globalAlpha = 1;
}
function progDrawTalents(pn, ctx, X, Y, W, H, hit) {
  const c = pn.c, keys = Object.keys(TREE2), show = pn.compact ? [keys[pn.b]] : keys, bw = pn.compact ? W - 8 : Math.floor((W - 8) / 4); pn.pos = {};
  const rowY = r => Y + 26 + r * Math.floor((H - 34) / 4.4);
  show.forEach((b, bi) => {
    const T = TREE2[b], bx = X + 4 + bi * bw, cols = [bx + Math.round(bw * 0.2), bx + Math.round(bw / 2), bx + Math.round(bw * 0.8)], spent = T.nodes.filter(n => tHas(c, n.id)).length;
    ctx.fillStyle = 'rgba(255,255,255,0.025)'; if (bi % 2) ctx.fillRect(bx, Y - 1, bw, H);
    drawText(ctx, (pn.compact ? '< ' : '') + T.name + (pn.compact ? ' >' : ''), bx + bw / 2, Y, T.col, { align: 'center', outline: OUTLINE });
    if (pn.compact) { drawText(ctx, T.paths[0], cols[0], Y + 10, '#6a6676', { align: 'center' }); drawText(ctx, T.paths[1], cols[2], Y + 10, '#6a6676', { align: 'center' }); }
    if (spent) for (let k = 0; k < 5; k++) { ctx.fillStyle = k < spent ? T.col : '#2a2630'; ctx.fillRect(bx + bw / 2 - 12 + k * 5, Y + 19, 4, 2); }
    for (const n of T.nodes) pn.pos[n.id] = { x: cols[n.col] + 0.5, y: rowY(n.row) + 0.5 };
    for (const n of T.nodes) for (const rq of n.req || []) {
      const a = pn.pos[rq], z = pn.pos[n.id], lit = tHas(c, rq) && tHas(c, n.id), dead = pState(c, n) === 'closed' || pState(c, TNODE[rq]) === 'closed';
      if (!a) continue; ctx.strokeStyle = lit ? T.col : dead ? '#1c1820' : '#3a3442'; ctx.lineWidth = lit ? 2 : 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(z.x, z.y); ctx.stroke();
    }
    ctx.lineWidth = 1;
    for (const n of T.nodes) { const q = pn.pos[n.id], st = pState(c, n); n.lvShow = st !== 'have' && st !== 'closed' && (c.level || 1) < PROW_LV[n.row]; pNode(ctx, q.x, q.y, n, st, T.col);
      if (st === 'open' && (c.treePts || 0) < n.cost) { ctx.fillStyle = 'rgba(8,10,10,0.45)'; ctx.fillRect(q.x - 8, q.y - 8, 16, 16); }
      const r = { x: q.x - 8, y: q.y - 8, w: 16, h: 16 }; if (pn.zone === 'main' && pn.nid === n.id) progCursor(ctx, pn, r);
      hit(r.x, r.y, r.w, r.h, () => { if (pn.nid === n.id) progLearn(pn, n); pn.nid = n.id; pn.zone = 'main'; }); }
  });
  if (pn.compact) { hit(X, Y - 2, 40, 12, () => { pn.b = (pn.b + 3) % 4; pn.nid = TREE2[keys[pn.b]].nodes[0].id; }); hit(X + W - 40, Y - 2, 40, 12, () => { pn.b = (pn.b + 1) % 4; pn.nid = TREE2[keys[pn.b]].nodes[0].id; }); }
  // legend
  if (!pn.compact) { const ly = Y + H - 8; let lx = X + 6; for (const [t, lab] of [['p', 'passive'], ['t', 'technique'], ['c', 'capstone']]) { pNode(ctx, lx + 4, ly + 3, { t, row: 0 }, 'open', '#c8bc98'); drawText(ctx, lab, lx + 12, ly, INV3_DIM); lx += textWidth(lab) + 24; } drawText(ctx, '9 = opens at level 9', X + W - 6, ly, '#5a5664', { align: 'right' }); }
  const n = TNODE[pn.nid]; if (!n) return null; const st = pState(c, n), T = TREE2[n.b];
  const status = { have: 'Learned.', open: (c.treePts || 0) >= n.cost ? 'Ready to learn: ' + n.cost + ' point' + (n.cost > 1 ? 's' : '') + '.' : 'Costs ' + n.cost + ' point' + (n.cost > 1 ? 's' : '') + '. You have ' + (c.treePts || 0) + '.', level: 'Opens at level ' + PROW_LV[n.row] + ' (you are ' + c.level + ').', locked: 'Needs ' + (n.need && !n.need.every(r => tHas(c, r)) ? n.need.map(r => TNODE[r].name).join(', ') : (n.req || []).map(r => TNODE[r].name).join(' or ')) + ' first.', closed: 'Closed: you chose another talent here.' }[st];
  return { title: n.name, col: T.col, tag: T.name + ' \u00B7 ' + ({ p: 'Passive', t: 'Technique', c: 'Capstone' })[n.t] + (n.path ? ' \u00B7 ' + n.path : ''), text: n.text, status: status + (n.grp && st === 'open' ? ' Choosing it closes the other option' + (n.row === 3 ? 's' : '') + ' in this row.' : ''), statusCol: st === 'have' ? C_GOOD : st === 'open' ? C_HI : INV3_DIM,
    acts: (st === 'open' ? [['A', 'Learn']] : []).concat(tSpent(c) ? [['Y', 'Unlearn all']] : []) };
}
function progDrawAbilities(pn, ctx, X, Y, W, H, hit) {
  const c = pn.c, C = pn.compact, LW = C ? W - 8 : 124, rh = C ? 14 : Math.min(22, Math.floor((H - 2) / 7));
  PAB_ORDER.forEach((k, i) => {
    const a = abOf(c, k), x = X + 4, y = Y + i * rh, on = pn.zone === 'main' && pn.az === 'list' && pn.ai === i, sel = pn.ai === i, locked = !a.r, tomeLocked = k === 'chain_spark' && !progOf(c).tome;
    progBox(ctx, x, y, LW, rh - 2, sel ? PAB[k].col : null, sel);
    const is = C ? 11 : 16; abIcon(ctx, k, x + 2, y + Math.round((rh - 2 - is) / 2), is, locked);
    drawText(ctx, tomeLocked && locked ? '???' : SKILLS[k].name, x + is + 5, y + (C ? 2 : 2), locked ? INV3_DIM : INV3_TEXT);
    if (!C) drawText(ctx, a.r >= 2 ? PAB[k][a.path].name + (a.both ? ' + ' + PAB[k][a.path === 'a' ? 'b' : 'a'].name.split(' ')[0] : '') : locked ? (tomeLocked ? 'hidden' : 'not learned') : SKILLS[k].cost + ' glow', x + is + 5, y + 11, a.r >= 2 ? PAB[k].col : '#6a6676');
    const px = x + LW - (C ? 44 : 26); for (let r = 1; r <= 3; r++) { ctx.fillStyle = OUTLINE; ctx.fillRect(px + (r - 1) * 6 - 1, y + 3, 5, 5); ctx.fillStyle = a.r >= r ? PAB[k].col : '#2a2630'; ctx.fillRect(px + (r - 1) * 6, y + 4, 3, 3); }
    if (a.both) { ctx.fillStyle = '#ffffff'; ctx.fillRect(px + 18, y + 4, 3, 3); }
    const sl = c.equipped.indexOf(k); if (sl >= 0) { const bx = C ? x + LW - 16 : px, by = C ? y + 1 : y + 11; ctx.fillStyle = OUTLINE; ctx.fillRect(bx - 1, by - 1, 14, 9); ctx.fillStyle = INV3_GOLD; ctx.fillRect(bx, by, 12, 7); drawText(ctx, 'S' + (sl + 1), bx + 1, by - 1, '#2a1e08'); }
    if (on) progCursor(ctx, pn, { x, y, w: LW, h: rh - 2 }); hit(x, y, LW, rh - 2, () => { if (pn.ai === i && pn.az === 'list') { if (!a.r) progEvoBuy(pn, k, 0); } pn.ai = i; pn.az = 'list'; pn.zone = 'main'; });
  });
  // the evolution fork for the selected ability
  const k = PAB_ORDER[pn.ai], a = abOf(c, k), D = PAB[k];
  const slots = C ? [[X + 4, Y + 7 * rh + 1, W - 8, 11], [X + 4, Y + 7 * rh + 13, (W - 12) / 2, 11], [X + 4, Y + 7 * rh + 25, (W - 12) / 2, 11], [X + 8 + (W - 12) / 2, Y + 7 * rh + 13, (W - 12) / 2, 11], [X + 8 + (W - 12) / 2, Y + 7 * rh + 25, (W - 12) / 2, 11]]
    : (() => { const ex = X + LW + 10, ew = W - LW - 14, hw = Math.floor((ew - 6) / 2), bh = Math.floor((H - 46) / 2); return [[ex, Y + 10, ew, 31], [ex, Y + 54, hw, bh], [ex, Y + 58 + bh, hw, bh], [ex + hw + 6, Y + 54, hw, bh], [ex + hw + 6, Y + 58 + bh, hw, bh]]; })();
  if (!C) { const ex = slots[0][0], ew = slots[0][2]; drawText(ctx, 'EVOLUTION', ex, Y, '#c8bc98', { outline: OUTLINE }); drawText(ctx, 'II: Lv 8  III: Lv 14', ex + ew, Y, '#5a5664', { align: 'right' });
    ctx.strokeStyle = '#3a3442'; ctx.beginPath(); ctx.moveTo(ex + ew / 2 + 0.5, Y + 41); ctx.lineTo(ex + ew / 2 + 0.5, Y + 46); ctx.lineTo(slots[1][0] + slots[1][2] / 2 + 0.5, Y + 46); ctx.lineTo(slots[1][0] + slots[1][2] / 2 + 0.5, Y + 53); ctx.moveTo(ex + ew / 2 + 0.5, Y + 46); ctx.lineTo(slots[3][0] + slots[3][2] / 2 + 0.5, Y + 46); ctx.lineTo(slots[3][0] + slots[3][2] / 2 + 0.5, Y + 53); ctx.stroke(); }
  slots.forEach(([x, y, w, h], ei) => {
    const I = progEvoInfo(pn, k, ei), on = pn.zone === 'main' && pn.az === 'evo' && pn.ei === ei, can = I.next && I.next.ok, dead = !I.have && !I.next && ei > 0 && a.r >= 2;
    progBox(ctx, x, y, w, h, I.have ? D.col : can ? INV3_GOLD : null, I.have);
    if (dead) ctx.globalAlpha = 0.45;
    const label = ei === 0 ? 'I  ' + SKILLS[k].name : (I.rank === 2 ? 'II ' : 'III ') + (C ? D[I.path].name.split(' ')[0] : D[I.path].name);
    drawText(ctx, label, x + 3, y + 2, I.have ? D.col : can ? '#f4ecc8' : '#8a8494');
    if (C) { /* no room for the marker */ } else if (I.have) { ctx.fillStyle = D.col; ctx.fillRect(x + w - 7, y + 3, 4, 4); }
    else if (can && G.frame % 40 < 28) { ctx.fillStyle = INV3_GOLD; ctx.fillRect(x + w - 7, y + 3, 4, 4); }
    if (!C && h > 20) wrapText(I.text, w - 6).slice(0, Math.floor((h - 13) / 9)).forEach((t, j) => drawText(ctx, t, x + 3, y + 12 + j * 9, I.have ? '#d8d4c4' : '#7a7686'));
    ctx.globalAlpha = 1;
    if (on) progCursor(ctx, pn, { x, y, w, h }); hit(x, y, w, h, () => { if (pn.az === 'evo' && pn.ei === ei) progEvoBuy(pn, k, ei); pn.az = 'evo'; pn.ei = ei; pn.zone = 'main'; });
  });
  // details: what the cursor is on, now and after, and the cost
  const eq = [['X', 'Skill 1'], ['Y', 'Skill 2']];
  if (pn.az === 'list') {
    const n = abNext(c, k), tomeLocked = k === 'chain_spark' && !progOf(c).tome && !a.r;
    return { title: tomeLocked ? 'A hidden ability' : SKILLS[k].name, col: D.col, tag: a.r ? 'Rank ' + ['', 'I', 'II', 'III'][a.r] + (a.both ? ' + Ascended' : '') + ' \u00B7 ' + SKILLS[k].cost + ' glow' : 'Not learned',
      text: tomeLocked ? 'Some power is not sold or taught. It waits in the dark, behind a false floor. Strike down on cracked ground.' : a.r >= 2 ? D[a.path]['t' + Math.min(3, a.r)] + (a.both ? '  Also: ' + D[a.path === 'a' ? 'b' : 'a'].t3 : '') : D.base,
      status: !a.r ? (n.ok ? 'Learn it for 1 skill point.' : n.why) : n.kind === 'max' ? 'Fully evolved.' : 'Next: ' + ({ r2: 'choose an evolution (2 points + 2 shards, Lv 8)', r3: 'Rank III (2 points + 3 shards, Lv 14)', asc: 'Ascension (3 points + 4 shards, Lv 26)' })[n.kind] + '. Press Right to see the paths.',
      statusCol: !a.r && n.ok ? C_HI : INV3_DIM, acts: (!a.r ? [['A', 'Learn']] : [['A', 'Evolve']]).concat(a.r ? eq : []) };
  }
  const I = progEvoInfo(pn, k, pn.ei);
  const now = a.r >= 2 && I.path ? (abPath(c, k, I.path) ? D[I.path]['t' + Math.min(3, a.r)] : a.path ? 'You have ' + D[a.path].name + '.' : '') : a.r ? D.base : 'Not learned.';
  return { title: I.name, col: D.col, tag: I.have ? 'Yours' : I.next ? (I.next.sp + ' pt' + (I.next.sp > 1 ? 's' : '') + (I.next.sh ? ' + ' + I.next.sh + ' shards' : '')) : 'Locked', tagCol: I.have ? C_GOOD : I.next && I.next.ok ? C_HI : INV3_DIM,
    text: I.text, status: I.have ? 'Learned.' : I.next ? (I.next.ok ? 'Ready.' : I.next.why) + (ei2now(I) ? '  Now: ' + now : '') : I.why, statusCol: I.have ? C_GOOD : I.next && I.next.ok ? C_HI : INV3_DIM,
    acts: (I.next && !I.have ? [['A', I.next.kind === 'learn' ? 'Learn' : I.next.kind === 'asc' ? 'Ascend' : 'Evolve']] : []).concat(a.r ? eq : []) };
}
const ei2now = I => I.rank >= 2;
function progDrawMilestones(pn, ctx, X, Y, W, H, hit) {
  const c = pn.c, lv = c.level || 1, C = pn.compact, pr = progOf(c);
  // the level track
  const tx0 = X + 10, tx1 = X + W - 10, maxL = 30, lx = l => Math.round(tx0 + (tx1 - tx0) * (Math.min(l, maxL) - 1) / (maxL - 1)), ty = Y + 6;
  ctx.fillStyle = '#2a2630'; ctx.fillRect(tx0, ty, tx1 - tx0, 3); ctx.fillStyle = INV3_GOLD; ctx.fillRect(tx0, ty, lx(lv) - tx0, 3);
  for (const m of PMILE) { const x = lx(m.lv), got = lv >= m.lv; ctx.fillStyle = OUTLINE; ctx.fillRect(x - 3, ty - 2, 7, 7); ctx.fillStyle = got ? INV3_GOLD : '#4a4652'; ctx.fillRect(x - 2, ty - 1, 5, 5); }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(lx(lv), ty - 4, 1, 11); drawText(ctx, 'Lv ' + lv, Math.min(lx(lv), tx1 - 12), ty + 6, '#ffffff', { align: 'center', outline: OUTLINE });
  const nextM = PMILE.find(m => m.lv > lv); if (nextM && !C) drawText(ctx, 'Next: ' + nextM.name + ' at Lv ' + nextM.lv, tx1, ty + 6, C_HI, { align: 'right', outline: OUTLINE });
  // two lists: milestones and feats
  const ly = Y + 22, colW = C ? W - 8 : Math.floor((W - 12) / 2), rows = C ? (pn.mc ? PFEATS : PMILE) : null;
  const drawM = (x, y0, w) => { drawText(ctx, 'MILESTONES', x, y0, pn.mc === 0 ? '#f4f0e0' : '#8a8a78', { outline: OUTLINE }); PMILE.forEach((m, i) => { const y = y0 + 11 + i * 10, got = lv >= m.lv, on = pn.zone === 'main' && pn.mc === 0 && pn.mi === i; drawText(ctx, 'Lv ' + m.lv, x + 2, y, got ? INV3_GOLD : '#5a5664'); drawText(ctx, m.name, x + 34, y, got ? INV3_TEXT : '#7a7686'); if (on) progCursor(ctx, pn, { x, y: y - 1, w, h: 9 }); hit(x, y - 1, w, 9, () => { pn.mc = 0; pn.mi = i; pn.zone = 'main'; }); }); };
  const drawF = (x, y0, w) => { drawText(ctx, 'FEATS  (+2 shards each)', x, y0, pn.mc === 1 ? '#f4f0e0' : '#8a8a78', { outline: OUTLINE }); PFEATS.forEach((f, i) => { const y = y0 + 11 + i * 12, done = !!pr.fd[f.id], v = Math.min(f.n, pr.f[f.id] || 0), on = pn.zone === 'main' && pn.mc === 1 && pn.mi === i;
    drawText(ctx, f.name, x + 2, y, done ? C_GOOD : INV3_TEXT); const bx = x + w - 42; ctx.fillStyle = '#2a2630'; ctx.fillRect(bx, y + 3, 30, 3); ctx.fillStyle = done ? C_GOOD : '#ff9a50'; ctx.fillRect(bx, y + 3, Math.round(30 * v / f.n), 3); drawText(ctx, done ? '\u2713' : v + '/' + f.n, x + w - 2, y, done ? C_GOOD : INV3_DIM, { align: 'right' });
    if (on) progCursor(ctx, pn, { x, y: y - 1, w, h: 10 }); hit(x, y - 1, w, 10, () => { pn.mc = 1; pn.mi = i; pn.zone = 'main'; }); }); };
  if (C) { (pn.mc ? drawF : drawM)(X + 4, ly, colW); drawText(ctx, '\u2190 \u2192 ' + (pn.mc ? 'milestones' : 'feats'), X + W - 6, ly, '#5a5664', { align: 'right' }); }
  else { drawM(X + 4, ly, colW); drawF(X + 8 + colW, ly, colW); }
  if (pn.mc === 0) { const m = PMILE[pn.mi]; return { title: m.name, col: lv >= m.lv ? INV3_GOLD : INV3_DIM, tag: 'Level ' + m.lv, text: m.text, status: lv >= m.lv ? 'Unlocked.' : (m.lv - lv) + ' level' + (m.lv - lv > 1 ? 's' : '') + ' to go.', statusCol: lv >= m.lv ? C_GOOD : INV3_DIM }; }
  const f = PFEATS[pn.mi], done = !!pr.fd[f.id]; return { title: f.name, col: done ? C_GOOD : '#ff9a50', tag: '+2 Ember Shards', text: f.text, status: done ? 'Complete.' : 'Progress: ' + Math.min(f.n, pr.f[f.id] || 0) + ' of ' + f.n + '.', statusCol: done ? C_GOOD : INV3_DIM };
}

// ---------- wiring it in ----------
PANELS.tree = function (o = {}) {
  const p = (UI.actor && !UI.actor.remote && UI.actor) || G.players.find(q => !q.remote), back = o.back || (o.own ? () => UI.close() : () => UI.open(PANELS.pause()));
  const pn = makeProg(p, { tab: o.tab, back }); pn.full = true; pn.title = 'Skills'; pn.onBack = back;
  pn.handle = () => progHandle(pn); pn.draw = ctx => drawProg(pn, ctx, 0, 0, G.vw, G.vh);
  return pn;
};
PANELS.learn = () => PANELS.tree({ tab: 1, back: () => UI.open(PANELS.rest()) });
PANELS.equip = () => PANELS.tree({ tab: 1, back: () => UI.open(PANELS.rest()) });
// co-op: LB in your own bag flips to your own Skills, inside your own half of the screen
{ const oh = inv3Handle; inv3Handle = function (pn) {
  if (pn.coopSplit) {
    const devs = Input.menuDevs || [], tog = devs.some(d => d.startsWith('pad') ? Input.devPressed(d, 'skill1') : false) || (Input.hasKeyboard(Input.menuDevs) && Input.justTapped && Input.justTapped.has('KeyQ'));
    if (tog) { pn.view = pn.view === 'skills' ? 'inv' : 'skills'; if (!pn.sk) pn.sk = makeProg(pn.p, { compact: true, coop: true, close: () => pn.close() }); pn.sk.compact = true; Audio2.fx('menu'); return; }
    if (pn.view === 'skills') { progHandle(pn.sk); return; }
  }
  return oh.apply(this, arguments);
}; }
{ const od = inv3DrawCompact; inv3DrawCompact = function (pn, ctx, X, Y, W, H) {
  if (pn.coopSplit && pn.view === 'skills' && pn.sk) { drawProg(pn.sk, ctx, X, Y, W, H); pn.rects = pn.sk.rects; return; }
  const r = od.apply(this, arguments);
  if (pn.coopSplit) { const pts = pn.c.treePts || 0, gx = X + Math.round(W / 2) - 18; inv3Glyphs(ctx, pn, gx, Y + 1, [['LB', 'Skills' + (pts ? ' \u2022' : '')]]); }
  return r;
}; }
