// ===== UI: HUD, dialogue, banners, panels (creation, rest, shops, keeper, ferry, map, pause, settings) =====
'use strict';
const C_TXT = '#e8dcc0', C_DIM = '#8a8070', C_HI = '#ffe8a0', C_BAD = '#ff8a80', C_GOOD = '#a0f0b0';
function drawFrame(ctx, x, y, w, h, a = 0.9) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  ctx.fillStyle = `rgba(8,7,14,${a})`; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#5a4a34'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
  ctx.fillStyle = '#2a2218'; ctx.fillRect(x + 2, y + 2, w - 4, 1); ctx.fillRect(x + 2, y + h - 3, w - 4, 1);
  for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) { ctx.fillStyle = '#d8b36a'; ctx.fillRect(cx - 1, cy, 3, 1); ctx.fillRect(cx, cy - 1, 1, 3); }
}
function bar(ctx, x, y, w, h, k, col, bg = '#1a1418') { ctx.fillStyle = OUTLINE; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = bg; ctx.fillRect(x, y, w, h); ctx.fillStyle = col; ctx.fillRect(x, y, Math.round(w * clamp(k, 0, 1)), h); ctx.fillStyle = rgba('#ffffff', 0.25); ctx.fillRect(x, y, Math.round(w * clamp(k, 0, 1)), 1); }

const UI = {
  panel: null, talkBox: null, toasts: [], banners: [], area: null, bossCard: null, actor: null,
  blocking() { return !!(this.panel || this.talkBox); },
  pop(t) { this.popText = t; this.popT = 70; },
  toast(t) { if (this.toasts.length && this.toasts[this.toasts.length - 1].t === t) return; this.toasts.push({ t, life: 170 }); if (this.toasts.length > 3) this.toasts.shift(); },
  banner(t, sub) { this.banners.push({ t, sub, life: 230 }); },
  areaTitle(t, sub) { this.area = { t, sub, life: 210 }; },
  bossTitle(t, sub) { this.bossCard = { t, sub, life: 240 }; },
  talk(name, lines, done) { this.talkBox = { name, lines, i: 0, ch: 0, done }; Audio2.fx('menu'); },
  close() {
    const sp = this.panel;
    if (sp && sp.split && this._side !== undefined) { // close only this player's half; creation steps return to that player's menu
      const i = this._side, cur = sp.sides[i]; sp.sides[i] = sp.homes[i] && !(cur && cur.isHome) ? Object.assign(this.buildFor(i, sp.homes[i]), { sel: sp.homeSel[i] || 0 }) : null;
      if (!sp.sides.some(Boolean)) { this.panel = null; Input.textMode = false; sp.onDone && sp.onDone(); }
      return;
    }
    this.panel = null; Input.textMode = false;
  },
  // ---------- split-screen menus: each local player gets their own half ----------
  locals() { return G.players.filter(q => !q.remote); },
  splitMode() { return G.state === 'play' && this.locals().length > 1; },
  buildFor(i, make) { const prev = this.actor; this.actor = this.locals()[i]; const p = make(); this.actor = prev; p.sel = p.sel || 0; p.scroll = 0; p.openFrame = G.frame; return p; },
  openSplit(makers, o = {}) { // makers[i]: builds player i's panel (null: that half waits)
    const sp = { split: true, sides: [null, null, null, null], homes: [null, null, null, null], homeSel: [0, 0, 0, 0], openFrame: G.frame, waitText: o.waitText || 'Waiting...', onDone: o.onDone };
    for (let i = 0; i < 4; i++) if (makers[i] && this.locals()[i]) { sp.sides[i] = this.buildFor(i, makers[i]); if (o.home) sp.homes[i] = makers[i]; }
    this.panel = sp; Audio2.fx('menu');
  },
  // opens the same personal menu for every local player, side by side when two share the screen
  openPersonal(make, o = {}) { if (this.splitMode()) this.openSplit(this.locals().map(() => make), o); else this.open(make()); },
  lootPop(list) { if (list && list.length) this.loot = { list, life: 240 }; },
  drawLoot(ctx) {
    const L = this.loot; if (!L) return; L.life--; if (L.life <= 0) { this.loot = null; return; }
    const k = Math.min(1, (240 - L.life) / 12, L.life / 30), n = L.list.length, w = 190, h = 22 + n * 30, x = G.vw - w - 6 + Math.round((1 - k) * 20), y = G.players.length > 1 ? 60 : 34;
    ctx.globalAlpha = k; drawFrame(ctx, x, y, w, h, 0.92); drawText(ctx, 'CHEST OPENED', x + w / 2, y + 6, '#ffe080', { align: 'center', outline: OUTLINE });
    L.list.forEach((it, i) => { const yy = y + 18 + i * 30; const ic = it.icon; if (ic) ctx.drawImage(ic, x + 12 + Math.round((16 - ic.width) / 2), yy + Math.round((16 - ic.height) / 2)); drawText(ctx, it.text, x + 34, yy + 1, '#f4ead0', { outline: OUTLINE }); if (it.sub) wrapText(it.sub, w - 44).slice(0, 2).forEach((ln, j) => drawText(ctx, ln, x + 34, yy + 11 + j * 9, C_DIM)); });
    ctx.globalAlpha = 1;
  },
  char() { return (this.actor && this.actor.char) || G.save; },
  // ---------- generic list panel ----------
  open(p) { p.sel = p.sel || 0; p.scroll = 0; p.openFrame = G.frame; if (this.panel && this.panel.split && this._side !== undefined) { const cur = this.panel.sides[this._side]; if (cur && cur.isHome) this.panel.homeSel[this._side] = cur.sel; this.panel.sides[this._side] = p; Audio2.fx('menu'); return; } this.panel = p; Audio2.fx('menu'); },
  update() {
    if (this.talkBox) {
      const b = this.talkBox; b.ch += 1.2; const line = b.lines[b.i];
      if (Input.menu('confirm') || Input.menu('back') || Input.click) {
        if (b.ch < line.length) b.ch = line.length; else { b.i++; b.ch = 0; Audio2.fx('menu'); if (b.i >= b.lines.length) { this.talkBox = null; b.done && b.done(); } }
      }
      return;
    }
    const sp = this.panel; if (!sp) return;
    if (sp.split) {
      const L = this.locals(); let typing = false;
      for (let i = 0; i < 4; i++) { const q = sp.sides[i]; if (q && q.text && Input.hasKeyboard(Input.owner[L[i] ? L[i].idx : 0])) typing = true; }
      Input.textMode = typing; let typed = Input.takeText();
      const prevA = this.actor;
      for (let i = 0; i < 4 && this.panel === sp; i++) { const q = sp.sides[i]; if (!q || !L[i]) continue;
        this._side = i; this.actor = L[i]; Input.menuDevs = Input.owner[L[i].idx];
        try { this.updatePanel(q, Input.hasKeyboard(Input.menuDevs) ? typed : []); } finally { this._side = undefined; Input.menuDevs = null; this.actor = prevA; }
        if (Input.hasKeyboard(Input.owner[L[i].idx])) typed = [];
      }
      return;
    }
    if (sp.text) Input.textMode = true;
    Input.menuDevs = sp.devs || null; try { this.updatePanel(sp, sp.text ? Input.takeText() : []); } finally { Input.menuDevs = null; } // a personal menu listens only to its owner
  },
  isOpen(p) { const sp = this.panel; return sp === p || !!(sp && sp.split && this._side !== undefined && sp.sides[this._side] === p); },
  // letter picker for names, so controller players can spell too
  GRID: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ-\' '.split('').concat(['DEL', 'OK']),
  updatePanel(p, typed) {
    if (p.openFrame === G.frame) return; // the press that opened a menu must not also close it (Menu/Esc double as Back)
    if (p.handle) { if (p.handle() !== false) return; } // panels with their own controls, like the travel map
    if (p.text) { // name entry: type on a keyboard, or pick letters with a controller
      const add = ch => { if (p.value.length < 14) p.value += p.value.length && p.value[p.value.length - 1] !== ' ' ? ch.toLowerCase() : ch; };
      for (const k of typed) {
        if (k === '\b') p.value = p.value.slice(0, -1);
        else if (k === '\n') { Input.textMode = false; p.submit(p.value); return; }
        else if (k === '\x1b') { Input.textMode = false; this.close(); return; }
        else if (p.value.length < 14 && /[A-Za-z0-9 '\-]/.test(k)) p.value += k;
      }
      const G2 = this.GRID, cols = 8; p.gi = p.gi || 0;
      if (Input.menu('left')) { p.gi = (p.gi - 1 + G2.length) % G2.length; Audio2.fx('menu'); }
      if (Input.menu('right')) { p.gi = (p.gi + 1) % G2.length; Audio2.fx('menu'); }
      if (Input.menu('up')) { p.gi = p.gi - cols < 0 ? Math.min(G2.length - 1, p.gi + cols * Math.floor((G2.length - 1) / cols)) : p.gi - cols; if (p.gi >= G2.length) p.gi -= cols; Audio2.fx('menu'); }
      if (Input.menu('down')) { p.gi = p.gi + cols >= G2.length ? p.gi % cols : p.gi + cols; Audio2.fx('menu'); }
      if (Input.click && p._grid) { const hit = p._grid.find(r => Input.clickIn(r)); if (hit) { p.gi = hit.idx; p._clickPick = true; } }
      const padConfirm = (Input.menuDevs || ['pad0', 'pad1', 'pad2', 'pad3']).some(d => d.startsWith('pad') && Input.devPressed(d, 'jump'));
      if (padConfirm || p._clickPick) { p._clickPick = false; const ch = G2[p.gi]; Audio2.fx('select');
        if (ch === 'OK') { Input.textMode = false; p.submit(p.value); return; } else if (ch === 'DEL') p.value = p.value.slice(0, -1); else add(ch); }
      const padBack = (Input.menuDevs || ['pad0', 'pad1', 'pad2', 'pad3']).some(d => d.startsWith('pad') && Input.devPressed(d, 'back'));
      if (padBack) { if (p.value.length) p.value = p.value.slice(0, -1); else { Input.textMode = false; this.close(); } }
      return;
    }
    const items = p.items(); if (!items.length) { if (Input.menu('back') || Input.menu('confirm')) { this.close(); p.onBack && p.onBack(); } return; }
    if (Input.menu('up')) { p.sel = (p.sel - 1 + items.length) % items.length; Audio2.fx('menu'); }
    if (Input.menu('down')) { p.sel = (p.sel + 1) % items.length; Audio2.fx('menu'); }
    p.sel = clamp(p.sel, 0, items.length - 1); const it = items[p.sel];
    if (Input.menu('left') && it.left) { it.left(); Audio2.fx('menu'); }
    if (Input.menu('right') && it.right) { it.right(); Audio2.fx('menu'); }
    if (Input.click && p._rects) { const hit = p._rects.find(r => Input.clickIn(r)); if (hit) { p.sel = hit.idx; const ci = items[hit.idx]; if (ci.dis) Audio2.fx('wrong', 0.4); else if (ci.act) { Audio2.fx('select'); ci.act(); } else if (ci.right) { Audio2.fx('menu'); ci.right(); } return; } }
    if (it.alt && Input.menu('alt')) { it.alt(); return; } // X on a pad
    if (it.alt2 && Input.menu('alt2')) { it.alt2(); return; } // Y on a pad
    if (Input.menu('confirm') && it.act && !it.dis) { Audio2.fx('select'); it.act(); }
    else if (Input.menu('confirm') && it.dis) Audio2.fx('wrong', 0.4);
    if (Input.menu('back') && this.isOpen(p)) { this.close(); Audio2.fx('menu'); p.onBack && p.onBack(); }
  },
  // ---------- drawing ----------
  draw(ctx) {
    if (G.state === 'play') this.drawHud(ctx);
    // area title
    if (this.area) { const a = this.area, k = Math.min(1, (210 - a.life) / 40, a.life / 50); a.life--; if (a.life <= 0) this.area = null;
      const y = Math.round(G.vh * 0.3); ctx.globalAlpha = k; drawText(ctx, a.t.toUpperCase(), G.vw / 2, y, '#f4ead0', { align: 'center', scale: 2, outline: OUTLINE });
      const w = textWidth(a.t.toUpperCase(), 2) / 2 + 20; ctx.fillStyle = '#d8b36a'; ctx.fillRect(G.vw / 2 - w, y + 18, w * 2, 1); ctx.fillRect(G.vw / 2 - 2, y + 17, 5, 3);
      drawText(ctx, a.sub, G.vw / 2, y + 24, '#b8ac94', { align: 'center', outline: OUTLINE }); ctx.globalAlpha = 1; }
    if (this.bossCard) { const a = this.bossCard, k = Math.min(1, (260 - a.life) / 30, a.life / 60); a.life--; if (a.life <= 0) this.bossCard = null;
      const by = G.vh - 104; const gr = ctx.createLinearGradient(0, by - 10, 0, by + 52); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = k; ctx.fillStyle = gr; ctx.fillRect(0, by - 10, G.vw, 62);
      const jx = G.frame % 7 === 0 ? R.int(-1, 1) : 0, name = a.t.toUpperCase(), sc = textWidth(name, 3) > G.vw - 20 ? 2 : 3;
      ctx.fillStyle = '#6a0c18'; ctx.fillRect(G.vw / 2 - 90, by + 5, 180, 1);
      drawText(ctx, name, G.vw / 2 + jx + 2, by + 11, '#4a0610', { align: 'center', scale: sc }); drawText(ctx, name, G.vw / 2 + jx, by + 9, '#e8dcc6', { align: 'center', scale: sc });
      drawText(ctx, a.sub, G.vw / 2, by + 13 + sc * 7 + 4, '#b8303e', { align: 'center' }); ctx.globalAlpha = 1; }
    // banners
    if (this.banners.length && !this.panel) { const b = this.banners[0]; b.life--; const k = Math.min(1, (230 - b.life) / 25, b.life / 30); if (b.life <= 0) this.banners.shift();
      ctx.globalAlpha = k; const lines = wrapText(b.sub || '', 300); const h = 30 + lines.length * 9; drawFrame(ctx, G.vw / 2 - 170, 40, 340, h, 0.85);
      drawText(ctx, b.t, G.vw / 2, 48, C_HI, { align: 'center', scale: 2, outline: OUTLINE }); lines.forEach((l, i) => drawText(ctx, l, G.vw / 2, 66 + i * 9, C_TXT, { align: 'center' })); ctx.globalAlpha = 1; }
    if (G.state === 'play' && !this.panel) this.drawLoot(ctx); // chest pop-up sits above titles and banners
    if (this.talkBox) this.drawTalk(ctx);
    if (this.panel) { if (this.panel.split) this.drawSplit(ctx, this.panel); else this.drawPanel(ctx, this.panel); }
    // toasts
    const fullP = this.panel && this.panel.full; let ty = fullP ? G.vh - 27 : G.boss && !G.boss.dead ? G.vh - 50 : G.vh - 36; for (const t of (fullP ? this.toasts.slice(-1) : this.toasts)) { t.life--; const k = Math.min(1, t.life / 30); ctx.globalAlpha = k; drawText(ctx, t.t, G.vw / 2, ty, C_TXT, { align: 'center', outline: OUTLINE }); ty -= 10; ctx.globalAlpha = 1; }
    this.toasts = this.toasts.filter(t => t.life > 0);

  },
  drawTalk(ctx) {
    const b = this.talkBox, w = Math.min(420, G.vw - 20), x = (G.vw - w) / 2, y = G.vh - 74; drawFrame(ctx, x, y, w, 62);
    if (b.name) { drawFrame(ctx, x + 8, y - 12, textWidth(b.name) + 12, 14); drawText(ctx, b.name, x + 14, y - 9, C_HI); }
    const line = b.lines[b.i].slice(0, Math.floor(b.ch)); wrapText(line, w - 24).forEach((l, i) => drawText(ctx, l, x + 12, y + 10 + i * 10, C_TXT));
    if (b.ch >= b.lines[b.i].length && G.frame % 40 < 28) drawText(ctx, '\u25C6', x + w - 14, y + 50, C_HI);
  },
  drawSplit(ctx, sp) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, G.vw, G.vh);
    const half = Math.floor(G.vw / 2), L = this.locals(), quad = L.length > 2, hh = quad ? Math.floor(G.vh / 2) : G.vh; // two players: halves; three or four: quarters
    for (let i = 0; i < (quad ? 4 : 2); i++) {
      const ax = (i % 2) * half, ay = quad ? Math.floor(i / 2) * hh : 0, q = sp.sides[i], col = L[i] ? PCOL[L[i].idx] : C_DIM;
      drawText(ctx, 'PLAYER ' + (L[i] ? L[i].idx + 1 : i + 1) + (L[i] ? '  \u00B7  ' + L[i].char.name : ''), ax + half / 2, ay + 3, col, { align: 'center', outline: OUTLINE });
      if (q) this.drawPanel(ctx, q, { x: ax, w: half, y: ay + 12, h: hh - 14 });
      else { const wl = L[i] ? wrapText(sp.waitText, half - 24) : ['(nobody here)'], my = ay + hh / 2; drawFrame(ctx, ax + 6, my - 14 - wl.length * 5, half - 12, 24 + wl.length * 10, 0.85); wl.forEach((l, k) => drawText(ctx, l, ax + half / 2, my - 6 - wl.length * 5 + k * 10, col, { align: 'center' })); }
    }
    ctx.fillStyle = '#5a4a34'; ctx.fillRect(half, 0, 1, G.vh); if (quad) ctx.fillRect(0, hh, G.vw, 1);
  },
  drawPanel(ctx, p, area) {
    const cmp = !!area, A = area || { x: 0, w: G.vw, y: 0, h: G.vh };
    const W = Math.min(p.w || 400, A.w - (cmp ? 8 : 16)), H = cmp ? A.h - 4 : Math.min(p.h || 230, G.vh - 16), x = Math.round(A.x + (A.w - W) / 2), y = cmp ? A.y : Math.round((G.vh - H) / 2);
    if (!cmp) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, G.vw, G.vh); } drawFrame(ctx, x, y, W, H, 0.94);
    const tsc = textWidth(p.title, 2) < W - 16 ? 2 : 1;
    drawText(ctx, p.title, x + W / 2, y + (tsc === 2 ? 8 : 10), C_HI, { align: 'center', scale: tsc, outline: OUTLINE });
    if (p.subtitle) drawText(ctx, p.subtitle(), x + W / 2, y + 26, C_DIM, { align: 'center' });
    if (p.text) {
      const pl = wrapText(p.prompt, W - 20); pl.forEach((l, i) => drawText(ctx, l, x + W / 2, y + (cmp ? 32 : 50) + i * 10, C_TXT, { align: 'center' }));
      const by = y + (cmp ? 36 : 56) + pl.length * 10; drawFrame(ctx, x + W / 2 - 75, by, 150, 20); drawText(ctx, p.value + (G.frame % 40 < 20 ? '_' : ''), x + W / 2, by + 6, '#ffffff', { align: 'center' });
      const G2 = this.GRID, cols = 8, cw = Math.min(22, Math.floor((W - 16) / cols)), gx = Math.round(x + W / 2 - cw * cols / 2), gy = by + 28; p._grid = [];
      G2.forEach((ch, k) => { const cx2 = gx + (k % cols) * cw, cy2 = gy + Math.floor(k / cols) * 14, sel = k === (p.gi || 0); p._grid.push({ x: cx2, y: cy2 - 2, w: cw - 1, h: 13, idx: k });
        if (sel) { ctx.fillStyle = 'rgba(216,179,106,0.3)'; ctx.fillRect(cx2, cy2 - 2, cw - 1, 13); }
        drawText(ctx, ch === ' ' ? '_' : ch, cx2 + Math.floor(cw / 2), cy2 + 1, sel ? '#ffffff' : ch.length > 1 ? C_HI : C_TXT, { align: 'center' }); });
      const hy = gy + Math.ceil(G2.length / cols) * 14 + 4; wrapText((Input.hasKeyboard(Input.owner[(UI.locals()[cmp ? (A.x ? 1 : 0) : 0] || {}).idx || 0]) ? 'Type, then Enter.  ' : '') + 'Pad: pick letters with A, B deletes, OK when done.', W - 16).forEach((l, i) => drawText(ctx, l, x + W / 2, hy + i * 9, C_DIM, { align: 'center' }));
      return;
    }
    const top = y + (cmp ? (p.subtitle ? 38 : 30) : 40), rowH = p.rowH || 12, sideH = cmp && p.side ? Math.max(90, Math.min(130, Math.round(H * 0.45))) : 0;
    const items = p.items(), listW = p.side && !cmp ? Math.round(W * (p.listFrac || 0.5)) : W - (cmp ? 16 : 24), maxRows = Math.max(3, Math.floor((H - (top - y) - 16 - sideH - (cmp && !p.side ? 20 : 0)) / rowH));
    if (p.sel - p.scroll >= maxRows) p.scroll = p.sel - maxRows + 1; if (p.sel < p.scroll) p.scroll = p.sel;
    p._rects = [];
    items.slice(p.scroll, p.scroll + maxRows).forEach((it, i) => {
      const idx = i + p.scroll, sel = idx === p.sel, yy = top + i * rowH; p._rects.push({ x: x + 8, y: yy - 2, w: listW, h: rowH, idx });
      if (sel) { ctx.fillStyle = 'rgba(216,179,106,0.16)'; ctx.fillRect(x + 8, yy - 2, listW, rowH - 1); drawText(ctx, '\u2192', x + 10, yy, C_HI); }
      drawText(ctx, it.label, x + 20, yy, it.dis ? C_DIM : it.lcol || (sel ? '#ffffff' : C_TXT));
      if (it.value) { const v = it.value(); drawText(ctx, (it.left ? '\u2190 ' : '') + v + (it.right ? ' \u2192' : ''), x + 8 + listW - 4, yy, it.vcol || C_HI, { align: 'right' }); }
    });
    if (items.length > maxRows) drawText(ctx, (p.scroll > 0 ? '\u2191 ' : '') + (p.scroll + maxRows < items.length ? '\u2193' : ''), cmp ? x + W - 10 : x + 12 + listW / 2, cmp ? top + Math.min(items.length, maxRows) * rowH - 8 : y + H - 12, C_DIM, { align: cmp ? 'right' : 'center' }); // in a split view the arrow sits at the list's right edge, clear of the text
    const it = items[p.sel];
    if (p.side && cmp) { const sy = top + Math.min(items.length, maxRows) * rowH + 4; ctx.save(); ctx.beginPath(); ctx.rect(x + 4, sy, W - 8, y + H - 4 - sy); ctx.clip(); p.side(ctx, x + 10, sy + 2, W - 20, y + H - 6 - sy, it); ctx.restore(); }
    else if (p.side) p.side(ctx, x + listW + 16, top, W - listW - 26, H - 56, it);
    else if (it && it.desc) wrapText(it.desc, W - 30).slice(0, 2).forEach((l, i) => drawText(ctx, l, x + 14, y + H - 24 + i * 9, C_DIM));
    if (!cmp) drawHint(ctx, (p.hint || 'A/Enter: select   B/Esc: back'), x + W - 8, y + H + 3, 'right');
  },
  drawHud(ctx) {
    const locals = G.players.filter(p => !p.remote);
    G.players.forEach((p, i) => {
      const right = i % 2 === 1; const x0 = right ? G.vw - 132 : 8, y0 = i >= 2 ? G.vh - 64 : 8;
      const mh = p.remote ? (p.remoteMax || 15) : p.maxHp();
      // glow vessel
      const gx = right ? G.vw - 18 : 18, gy = y0 + 10, gk = p.remote ? p.glow / 100 : p.glow / p.maxGlow();
      ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.arc(gx, gy, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#1a1620'; ctx.beginPath(); ctx.arc(gx, gy, 9, 0, 7); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(gx, gy, 9, 0, 7); ctx.clip(); ctx.fillStyle = LIGHT_COLORS[p.char.look.light]; ctx.fillRect(gx - 9, gy + 9 - Math.round(18 * gk), 18, Math.round(18 * gk)); ctx.fillStyle = rgba('#ffffff', 0.5); ctx.fillRect(gx - 9, gy + 9 - Math.round(18 * gk), 18, 1); ctx.restore();
      if (!p.remote && p.glow >= 33 && healsLeft() > 0) { ctx.fillStyle = '#fff'; ctx.fillRect(gx - 1, gy - 6, 2, 2); }
      if (!p.remote && inDungeon()) { const left = healsLeft(); for (let h = 0; h < HEALS_PER_DUNGEON; h++) drawText(ctx, '\u2665', gx - 9 + h * 6, gy + 13, h < left ? '#ff7088' : '#3a2228', { outline: OUTLINE }); } // heals left in this dungeon
      const bx = right ? G.vw - 136 : 32;
      bar(ctx, bx, y0 + 2, 100, 6, p.hp / mh, p.hp / mh < 0.3 ? '#ff5060' : '#d84858', '#2a1418');
      drawText(ctx, Math.max(0, Math.ceil(p.hp)) + '/' + mh, bx + 2, y0 + 10, C_TXT, { outline: OUTLINE });
      drawText(ctx, 'Lv ' + p.char.level, bx + 98, y0 + 10, C_HI, { outline: OUTLINE, align: 'right' });
      if (!p.remote) bar(ctx, bx, y0 + 19, 100, 1, p.char.xp / XP_NEXT(p.char.level), '#e8d080', '#2a2418');
      drawText(ctx, p.remote ? p.char.name : (G.mode === 'solo' ? p.char.name : 'P' + (p.idx + 1) + ' ' + p.char.name), bx + 2, y0 + 23, G.mode === 'solo' ? C_DIM : PCOL[p.remote ? 1 : p.idx], { outline: OUTLINE });
      if (!p.remote) { const c = p.char, wy = y0 + (p.char.equipped[0] ? 44 : 34), wx = right ? bx + 60 : bx; ctx.drawImage(ITEM.glimmer, wx + 2, wy); drawText(ctx, '' + (c.glimmer || 0), wx + 12, wy + 1, '#bfe8ff', { outline: OUTLINE }); const t = c.toolSel; if (t && c.inv && c.inv[t] > 0) { ctx.drawImage(ITEM[t], wx + 38, wy - 2); drawText(ctx, 'x' + c.inv[t], wx + 49, wy + 1, C_TXT, { outline: OUTLINE }); } } // each player's own purse and tool
      // familiar
      if (!p.remote && p.char.activeFam) { const fx = right ? bx - 14 : bx + 106, dead = !p.fam || p.fam.dead; ctx.globalAlpha = dead ? 0.35 : 1; ctx.drawImage(familiarSprites(p.char.activeFam)[0].c, fx - 2, y0 - 2); ctx.globalAlpha = 1; if (!dead) bar(ctx, fx, y0 + 15, 12, 1, p.fam.hp / p.fam.maxHp, '#90e0a0'); else drawText(ctx, 'x', fx + 4, y0 + 12, C_BAD); }
      // skills
      if (!p.remote) for (let s = 0; s < 2; s++) { const sk = p.char.equipped[s]; const sx = bx + s * 50, sy = y0 + 33; if (!sk) continue; const ok = p.glow >= SKILLS[sk].cost; drawText(ctx, (s ? 'I' : 'U') + ' ' + SKILLS[sk].name.split(' ')[0], sx, sy, ok ? C_TXT : C_DIM, { outline: OUTLINE }); }
    });
    for (const p of locals) if ((p.combo || 0) >= 3) { const big = p.comboT > 140; drawText(ctx, 'x' + p.combo, G.vw / 2 + (p.idx ? 40 : -40), 8, big ? '#ffffff' : '#ffe080', { align: 'center', scale: 2, outline: OUTLINE, alpha: Math.min(1, p.comboT / 40) }); }
    if (this.popT > 0) { this.popT--; const sc = this.popT > 64 ? 4 : 3; drawText(ctx, this.popText, G.vw / 2, Math.round(G.vh * 0.2), '#ffe080', { align: 'center', scale: sc, outline: '#3a1a08', alpha: Math.min(1, this.popT / 20) }); }
    // pause button (click it, or press Esc / Start)
    const pb = { x: Math.round(G.vw / 2 - 9), y: 3, w: 19, h: 19 }; UI.pauseBtn = pb;
    drawPauseIcon(ctx, pb.x, pb.y);
    // shared
    const lx = 8, ly = 52 + (locals.some(p => p.char.equipped[0]) ? 0 : -8);
    if (G.room && G.room.dIndex !== undefined && G.room.kind === 'dungeon' && G.save.flags['bk' + G.room.dIndex]) ctx.drawImage(ITEM.bosskey, lx + 80, ly + 4);
    if (G.boss && !G.boss.dead) { const b = G.boss, w = Math.min(300, G.vw - 80), x = (G.vw - w) / 2, y = G.vh - 20 - (G.players.length > 2 ? 52 : 0); drawText(ctx, DUNGEONS[b.dIndex].bossName, G.vw / 2, y - 10, '#d8ccb8', { align: 'center', outline: OUTLINE }); bar(ctx, x, y, w, 5, b.hp / b.maxHp, b.phase > 1 ? (G.frame % 30 < 15 ? '#c0182c' : '#a01424') : '#8a1424', '#140a0e'); ctx.fillStyle = '#2a1418'; for (let tx = x; tx < x + w; tx += 10) { ctx.fillRect(tx, y - 3, 1, 2); ctx.fillRect(tx + 5, y + 6, 1, 2); }
      const sk = b.stunnedT > 0 ? 1 : (b.stun || 0) / (b.stunMax || 10); if (!b.bx || b.stunnedT > 0) bar(ctx, x + w / 4, y + 9, w / 2, 1, sk, b.stunnedT > 0 ? (G.frame % 10 < 5 ? '#ffffff' : '#ffe080') : '#d8a040', '#1a1410');
      if (b.stunnedT > 0) drawText(ctx, 'STUNNED - strike it for a SUPER ATTACK', G.vw / 2, y - 21, '#ffe080', { align: 'center', outline: OUTLINE }); }
    if (Net.mode !== 'off') drawText(ctx, Net.statusText(), G.vw - 8, G.vh - 12, Net.connected ? C_GOOD : C_DIM, { align: 'right', outline: OUTLINE });
  },
  // ---------- specific panels ----------
  openPanel(kind, opts = {}) {
    const P = PANELS[kind]; if (!P) return; this.open(P(opts));
  },
  openShop(kind, vi, name) { this.openPersonal(() => PANELS.shop({ kind, vi, name }), { waitText: 'Done shopping.' }); } // each player shops with their own purse, side by side
};

// ---------- character preview ----------
function drawPreview(ctx, look, x, y, scale = 3) {
  const fr = wandererFrames(look).idle[Math.floor(G.frame / 18) % 4];
  const g = ctx.createRadialGradient(x, y + 40, 4, x, y + 40, 70); g.addColorStop(0, rgba(LIGHT_COLORS[look.light], 0.35)); g.addColorStop(1, rgba(LIGHT_COLORS[look.light], 0)); ctx.fillStyle = g; ctx.fillRect(x - 70, y - 30, 140, 140);
  ctx.drawImage(fr.c, Math.round(x - 18 * scale), Math.round(y - 4), 36 * scale, 36 * scale);
}
const cyc = (v, n, d) => (v + d + n) % n;
const PANELS = {
  create_name() { const c = UI.char(); return { title: 'Stone of Names', text: true, prompt: 'What name will you carry into the dark?', value: c.created || c.name === 'Wanderer' ? (c.name === 'Wanderer' ? '' : c.name) : c.name, submit(v) { c.name = v.trim() || 'Wanderer'; mark('name'); UI.close(); UI.toast('You are ' + c.name + '.'); } }; },
  create_mirror() {
    const c = UI.char(), L = c.look; const packs = Object.keys(PACKS);
    return { title: 'Mirror of Self', w: 420, h: 236, side: (ctx, x, y, w, h, it) => { if (h < 150) { drawPreview(ctx, L, x + 40, y + 2, 2); drawText(ctx, PACKS[L.pack].name, x + 84, y + 10, C_HI); wrapText(PACKS[L.pack].desc, w - 84).forEach((l, i) => drawText(ctx, l, x + 84, y + 22 + i * 9, C_DIM)); return; } drawPreview(ctx, L, x + w / 2, y + 10, 4); drawText(ctx, PACKS[L.pack].name, x + w / 2, y + 160, C_HI, { align: 'center' }); wrapText(PACKS[L.pack].desc, w).forEach((l, i) => drawText(ctx, l, x + w / 2, y + 170 + i * 9, C_DIM, { align: 'center' })); },
      items: () => [
        { label: 'Clothing pack', value: () => PACKS[L.pack].name, left: () => L.pack = packs[cyc(packs.indexOf(L.pack), packs.length, -1)], right: () => L.pack = packs[cyc(packs.indexOf(L.pack), packs.length, 1)] },
        { label: 'Cloak colour', value: () => (L.cloak + 1) + '/' + CLOAK_COLORS.length, left: () => L.cloak = cyc(L.cloak, CLOAK_COLORS.length, -1), right: () => L.cloak = cyc(L.cloak, CLOAK_COLORS.length, 1) },
        { label: 'Trim colour', value: () => (L.trim + 1) + '/' + TRIM_COLORS.length, left: () => L.trim = cyc(L.trim, TRIM_COLORS.length, -1), right: () => L.trim = cyc(L.trim, TRIM_COLORS.length, 1) },
        { label: 'Eye glow', value: () => (L.eye + 1) + '/' + EYE_COLORS.length, left: () => L.eye = cyc(L.eye, EYE_COLORS.length, -1), right: () => L.eye = cyc(L.eye, EYE_COLORS.length, 1) },
        { label: 'Lantern', value: () => LANTERN_STYLES[L.lantern], left: () => L.lantern = cyc(L.lantern, 4, -1), right: () => L.lantern = cyc(L.lantern, 4, 1) },
        { label: 'Lantern light', value: () => (L.light + 1) + '/' + LIGHT_COLORS.length, left: () => L.light = cyc(L.light, LIGHT_COLORS.length, -1), right: () => L.light = cyc(L.light, LIGHT_COLORS.length, 1) },
        { label: 'Random look', act: () => { L.pack = R.pick(packs); L.cloak = R.int(0, 11); L.trim = R.int(0, 7); L.eye = R.int(0, 5); L.lantern = R.int(0, 3); L.light = R.int(0, 4); } },
        { label: 'This is me', act: () => { mark('mirror'); UI.close(); UI.toast('The mirror ripples and accepts you.'); } }
      ], hint: '\u2190 \u2192 change   A/Enter: select   B/Esc: back' };
  },
  create_hub() { // every creation step in one menu, for a player who joins after the Threshold
    const c = UI.char(), done = k => c.creationDone && c.creationDone[k] ? '\u2713' : '';
    return { title: 'Make your wanderer', isHome: true, w: 400, side: (ctx, x, y, w, h) => { if (h < 150) { drawPreview(ctx, c.look, x + 40, y + 2, 2); drawText(ctx, c.name, x + 84, y + 10, C_HI); drawText(ctx, CLASSES[c.cls] ? CLASSES[c.cls].name : '', x + 84, y + 22, C_DIM); return; } drawPreview(ctx, c.look, x + w / 2, y + 10, 4); drawText(ctx, c.name, x + w / 2, y + 160, C_HI, { align: 'center' }); },
      items: () => [
        { label: 'Name', value: () => c.name, act: () => UI.open(PANELS.create_name()) },
        { label: 'Look', value: () => done('mirror'), vcol: C_GOOD, act: () => UI.open(PANELS.create_mirror()) },
        { label: 'Path', value: () => CLASSES[c.cls] ? CLASSES[c.cls].name : '', act: () => UI.open(PANELS.create_path()) },
        { label: 'Attributes', value: () => done('attrs'), vcol: C_GOOD, act: () => UI.open(PANELS.create_attrs()) },
        { label: 'Gifts', value: () => (c.skills || []).length + '/2', act: () => UI.open(PANELS.create_gifts()) },
        { label: 'Familiar', value: () => c.activeFam ? FAMILIARS[c.activeFam].name : '-', act: () => UI.open(PANELS.create_nest()) },
        { label: 'Ready!', act: () => { const sp = UI.panel; if (sp && sp.split && UI._side !== undefined) sp.homes[UI._side] = null; if (c.skills && c.skills.length) autoEquip(c); saveGame(); UI.close(); UI.toast(c.name + ' is ready.'); } }
      ] };
  },
  create_path() {
    const c = UI.char(); const ks = Object.keys(CLASSES);
    return { title: 'Altar of Paths', w: 420, side: (ctx, x, y, w, h, it) => { if (!it || !it.k) return; const C = CLASSES[it.k]; drawText(ctx, C.name, x, y, C_HI, { scale: 2 }); wrapText(C.desc, w).forEach((l, i) => drawText(ctx, l, x, y + 22 + i * 10, C_TXT)); },
      items: () => ks.map(k => ({ k, label: CLASSES[k].name + (c.cls === k ? '  \u2605' : ''), act: () => { c.cls = k; applyClass(c); mark('path'); UI.close(); UI.toast('You walk the path of the ' + CLASSES[k].name + '.'); } })) };
  },
  create_attrs() {
    const c = UI.char(); if (c.bonusPts === undefined) c.bonusPts = 5; c.baseStats = c.baseStats || { vig: 3, mig: 3, gra: 3, spi: 3, for: 3 };
    return { title: 'Tablet of Attributes', w: 400, subtitle: () => 'Points to place: ' + c.bonusPts, side: (ctx, x, y, w, h, it) => { if (it && it.k) wrapText(STAT_DESC[it.k], w).forEach((l, i) => drawText(ctx, l, x, y + i * 10, C_TXT)); drawText(ctx, 'HP at level 1 is always 15.', x, y + 60, C_DIM); drawText(ctx, 'Vigor raises HP gained each level.', x, y + 70, C_DIM); },
      items: () => [...Object.keys(STATS).map(k => ({ k, label: STATS[k], value: () => '' + c.stats[k], left: () => { if (c.stats[k] > c.baseStats[k]) { c.stats[k]--; c.bonusPts++; } }, right: () => { if (c.bonusPts > 0) { c.stats[k]++; c.bonusPts--; } } })),
        { label: 'Seal my strengths', dis: c.bonusPts > 0, act: () => { mark('attrs'); UI.close(); } }] };
  },
  create_gifts() {
    const c = UI.char(); const ks = Object.keys(SKILLS); c.skills = c.skills || [];
    return { title: 'Shrine of Gifts', w: 440, h: 250, listFrac: 0.48, subtitle: () => 'Chosen ' + c.skills.length + ' of 2', side: (ctx, x, y, w, h, it) => { if (!it || !it.k) return; const S = SKILLS[it.k]; drawText(ctx, S.name, x, y, C_HI, { scale: 1 }); drawText(ctx, S.active ? 'Active  \u00B7  ' + S.cost + ' glow' : 'Passive', x, y + 12, C_DIM); wrapText(S.desc, w).forEach((l, i) => drawText(ctx, l, x, y + 26 + i * 10, C_TXT)); },
      items: () => [...ks.map(k => ({ k, label: (c.skills.includes(k) ? '\u2605 ' : '  ') + SKILLS[k].name, act: () => { if (c.skills.includes(k)) c.skills = c.skills.filter(s => s !== k); else if (c.skills.length < 2) c.skills.push(k); else Audio2.fx('wrong'); } })),
        { label: 'Accept these gifts', dis: c.skills.length !== 2, act: () => { autoEquip(c); mark('gifts'); UI.close(); } }] };
  },
  create_nest() { /* bound souls */
    const c = UI.char(); const ks = Object.keys(FAMILIARS).filter(k => FAMILIARS[k].starter);
    return { title: 'Familiar Nest', w: 420, side: (ctx, x, y, w, h, it) => { if (!it || !it.k) return; const fr = familiarSprites(it.k)[Math.floor(G.frame / 10) % 2].c; if (h < 150) { ctx.drawImage(fr, x, y, 36, 40); drawText(ctx, FAMILIARS[it.k].name, x + 42, y + 2, C_HI); wrapText(FAMILIARS[it.k].buff, w - 42).forEach((l, i) => drawText(ctx, l, x + 42, y + 14 + i * 9, C_TXT)); wrapText(FAMILIARS[it.k].lore, w).forEach((l, i) => drawText(ctx, l, x, y + 46 + i * 9, '#a8343e')); return; } ctx.drawImage(fr, x + w / 2 - 24, y, 48, 48); drawText(ctx, FAMILIARS[it.k].name, x + w / 2, y + 54, C_HI, { align: 'center' }); wrapText(FAMILIARS[it.k].buff, w).forEach((l, i) => drawText(ctx, l, x + w / 2, y + 66 + i * 10, C_TXT, { align: 'center' })); wrapText(FAMILIARS[it.k].lore, w).forEach((l, i) => drawText(ctx, l, x + w / 2, y + 92 + i * 9, '#a8343e', { align: 'center' })); },
      items: () => ks.map(k => ({ k, label: FAMILIARS[k].name, act: () => { c.familiars = [k]; c.activeFam = k; c.famDead = {}; mark('nest'); const p = G.players.find(q => q.char === c); if (p) attachFamiliar(p); UI.close(); UI.toast(FAMILIARS[k].name + ' nuzzles against your lantern.'); Audio2.fx('pet'); } })) };
  },
  rest() {
    const p = UI.actor || G.players[0], c = p.char;
    return { title: 'Shrine Rest', w: 420, h: 240, subtitle: () => 'Level ' + c.level + '   \u00B7   Attribute points: ' + c.statPts + '   \u00B7   Skill points: ' + (c.skillPts || 0),
      side: (ctx, x, y, w, h, it) => { if (it && it.desc) wrapText(it.desc, w).forEach((l, i) => drawText(ctx, l, x, y + i * 10, C_TXT)); drawText(ctx, 'HP ' + p.maxHp() + '  DEF ' + p.defense() + '  DMG ' + p.damage(), x, y + 90, C_HI); drawText(ctx, 'Game saved.', x, y + 104, C_GOOD); },
      items: () => [
        ...Object.keys(STATS).map(k => ({ label: STATS[k], value: () => '' + c.stats[k], desc: STAT_DESC[k], right: () => { if (c.statPts > 0) { c.stats[k]++; c.statPts--; p.hp = p.maxHp(); } }, act: () => { if (c.statPts > 0) { c.stats[k]++; c.statPts--; p.hp = p.maxHp(); } } })),
        { label: 'Learn a new skill', dis: !(c.skillPts > 0), desc: 'Every 5 levels grants a skill point.', act: () => UI.open(PANELS.learn()) },
        { label: 'Equip skills', desc: 'Choose which active skills sit on Skill 1 and Skill 2.', act: () => UI.open(PANELS.equip()) },
        { label: 'Rise and continue', act: () => { saveGame(); UI.close(); } }
      ], onBack: () => saveGame() };
  },
  learn() {
    const c = (UI.actor || G.players[0]).char;
    return { title: 'Learn a Skill', w: 420, items: () => Object.keys(SKILLS).filter(k => !c.skills.includes(k)).map(k => ({ label: SKILLS[k].name, desc: (SKILLS[k].active ? '[Active ' + SKILLS[k].cost + ' glow] ' : '[Passive] ') + SKILLS[k].desc, act: () => { c.skills.push(k); c.skillPts--; autoEquip(c); Audio2.fx('levelup'); UI.open(PANELS.rest()); } })), onBack: () => UI.open(PANELS.rest()) };
  },
  equip() {
    const c = (UI.actor || G.players[0]).char; const acts = c.skills.filter(k => SKILLS[k].active);
    return { title: 'Equip Skills', w: 380, items: () => [0, 1].map(s => ({ label: 'Skill ' + (s + 1), value: () => c.equipped[s] ? SKILLS[c.equipped[s]].name : '(empty)', left: () => { const i = acts.indexOf(c.equipped[s]); c.equipped[s] = acts.length ? acts[cyc(i < 0 ? 0 : i, acts.length, -1)] : null; }, right: () => { const i = acts.indexOf(c.equipped[s]); c.equipped[s] = acts.length ? acts[cyc(i, acts.length, 1)] : null; } })), onBack: () => UI.open(PANELS.rest()) };
  },
  shop(o) {
    const vi = o.vi, armor = o.kind === 'armor';
    const c = UI.char();
    const list = armor ? Object.keys(ARMOR).filter(k => ARMOR[k].tier <= vi && k !== 'coat').map(k => ({ k, A: ARMOR[k] })) : Object.keys(TOOLS).filter(k => TOOLS[k].consumable || TOOLS[k].tier === undefined || TOOLS[k].tier <= vi).map(k => ({ k, T: TOOLS[k] }));
    c.inv = c.inv || {}; c.perm = c.perm || {}; c.whetVillage = c.whetVillage || {}; c.glimmer = c.glimmer || 0;
    let sl = o.slot || 'body'; const SC = { head: 0.5, body: 1, legs: 0.6, feet: 0.4 }, slotCost = A => Math.round(A.cost * SC[sl] / 5) * 5;
    const slotStats = A => sl === 'body' ? { def: A.def, hp: A.hp } : { def: Math.max(1, Math.round(A.def * SLOT_INFO[sl].mul)), hp: Math.round(A.hp * SLOT_INFO[sl].mul) };
    const turn = d => { sl = SLOTS[(SLOTS.indexOf(sl) + d + SLOTS.length) % SLOTS.length]; };
    const pieceRow = { label: 'Piece', value: () => SLOT_INFO[sl].name, vcol: C_HI, left: () => turn(-1), right: () => turn(1), act: () => { turn(1); Audio2.fx('menu'); }, k: 'piece', descr: 'Choose which piece to look at: head, body, legs or feet. You can wear one of each at the same time.' };
    return { title: o.name, w: 430, h: 240, listFrac: 0.6, subtitle: () => (G.players.length > 1 ? c.name + '\'s purse: ' : 'Glimmer: ') + c.glimmer,
      side: (ctx, x, y, w, h, it) => { if (!it || !it.k) return; ctx.drawImage(armor ? gearIcon(0, sl) : (ITEM[it.k] || ITEM.ability), x, y); wrapText(it.descr, w).forEach((l, i) => drawText(ctx, l, x, y + 18 + i * 10, C_TXT)); if (armor) { const wg = wornIn(c, sl); drawText(ctx, SLOT_INFO[sl].name + ': ' + (wg ? gearName(wg) : sl === 'body' ? ARMOR.coat.name : 'nothing'), x, y + 90, C_DIM); } },
      items: () => [...(armor ? [pieceRow] : []), ...list.map(({ k, A, T }) => {
        if (armor) { ensureGear(c); const mine = () => c.bag.find(g => g.b === k && g.r === 0 && gearSlot(g) === sl), pl = G.players.find(q => q.char === c), cost = slotCost(A), st = slotStats(A); return { k, label: gearName({ b: k, s: sl }), value: () => { const m = mine(); return m && isWorn(c, m) ? 'worn' : m ? 'wear' : cost + ''; }, vcol: mine() ? C_GOOD : c.glimmer >= cost ? C_HI : C_BAD, descr: WEIGHT[A.type].name + ' ' + SLOT_INFO[sl].name.toLowerCase() + ' armor (' + WEIGHT[A.type].word + ').  Defense ' + st.def + (st.hp ? '   Max health +' + st.hp : '') + '.  ' + fitNote(c, A.type), act: () => { const m = mine(); if (m) setWear(pl, c, m); else if (c.glimmer >= cost) { if (c.bag.length >= BAG_SIZE) { UI.toast('Your armor bag is full (' + BAG_SIZE + '). Drop or destroy something first.'); Audio2.fx('wrong'); return; } c.glimmer -= cost; const g = makeGear(k, 0, 0, sl); c.bag.push(g); if (sl === 'body') c.ownedArmor.push(k); setWear(pl, c, g); Audio2.fx('coin'); unlockAch('shop'); } else Audio2.fx('wrong'); } }; }
        const have = c.inv[k] || 0, max = (T.max || 1) + (c.perm.satchel ? 3 : 0), perm = !T.consumable && !T.repeat, ownedP = perm && c.perm[k], whetDone = T.repeat && c.whetVillage[vi];
        const cost = T.repeat ? T.cost + vi * 120 : T.cost;
        return { k, label: T.name + (T.consumable ? '  (' + have + '/' + max + ')' : ''), value: () => ownedP || whetDone ? 'owned' : cost + '', vcol: c.glimmer >= cost ? C_HI : C_BAD, descr: T.desc, dis: ownedP || whetDone || (T.consumable && have >= max),
          act: () => { if (c.glimmer < cost) { Audio2.fx('wrong'); return; } c.glimmer -= cost; Audio2.fx('coin'); unlockAch('shop'); if (T.consumable) { c.inv[k] = have + 1; if (!(c.inv[c.toolSel] > 0)) c.toolSel = k; } else if (T.repeat) { c.whetVillage[vi] = 1; c.temper = (c.temper || 0) + 1; UI.toast('Your staff is tempered. +2 damage.'); } else { c.perm[k] = 1; UI.toast(T.name + ' acquired.'); } } };
      }), { label: 'Leave', act: () => UI.close() }] };
  },
  keeper(o) {
    const c = UI.char();
    return { title: o.name || 'Familiar Keeper', w: 420, side: (ctx, x, y, w, h, it) => { if (!it || !it.k) { wrapText('Familiars that fall in battle return to you when you clear a dungeon. Choose who walks beside you.', w).forEach((l, i) => drawText(ctx, l, x, y + i * 10, C_DIM)); return; } const fr = familiarSprites(it.k)[Math.floor(G.frame / 10) % 2].c; ctx.drawImage(fr, x + w / 2 - 24, y, 48, 48); wrapText(FAMILIARS[it.k].buff, w).forEach((l, i) => drawText(ctx, l, x, y + 56 + i * 10, C_TXT)); },
      items: () => [...c.familiars.map(k => ({ k, label: FAMILIARS[k].name + (c.activeFam === k ? '  \u2605' : ''), value: () => c.famDead[k] ? 'fallen' : 'ready', vcol: c.famDead[k] ? C_BAD : C_GOOD, act: () => { c.activeFam = k; const p = G.players.find(q => q.char === c); if (p) attachFamiliar(p); UI.toast(c.famDead[k] ? FAMILIARS[k].name + ' rests until a dungeon is cleared.' : FAMILIARS[k].name + ' will travel with you.'); } })), { label: 'Leave', act: () => UI.close() }] };
  },
  ferry() {
    return { title: 'The Lantern Ferry', w: 360, items: () => [...G.save.villagesFound.slice().sort().map(v => ({ label: REGIONS[v].village, value: () => G.room.villageIndex === v ? 'here' : REGIONS[v].name, act: () => { if (G.room.villageIndex === v) return; UI.close(); G.go('v' + v, 'start'); } })), { label: 'Stay', act: () => UI.close() }] };
  },
  map() {
    const r = G.room, p = { menu: true, title: 'Map of the Deep', w: Math.min(460, G.vw - 16), h: 250, items: () => [{ label: 'Close', act: () => UI.close() }], side: null, rowH: 12,
      subtitle: () => 'Cleared ' + G.save.cleared.filter(Boolean).length + ' of 20 dungeons', custom: true,
      col: r && r.dIndex !== undefined ? Math.floor(r.dIndex / 4) : r && r.villageIndex !== undefined ? r.villageIndex : 0,
      row: r && r.dIndex !== undefined && r.kind !== 'wilds' ? r.dIndex % 4 + 1 : 0 };
    p.draw = (ctx, x, y, W, H) => drawWorldMap(ctx, x, y, W, H, p);
    p.handle = () => { // move the cursor over villages (top row) and dungeons, A/Enter travels there
      if (Input.menu('left')) { p.col = (p.col + 4) % 5; Audio2.fx('menu'); }
      if (Input.menu('right')) { p.col = (p.col + 1) % 5; Audio2.fx('menu'); }
      if (Input.menu('up')) { p.row = (p.row + 4) % 5; Audio2.fx('menu'); }
      if (Input.menu('down')) { p.row = (p.row + 1) % 5; Audio2.fx('menu'); }
      let go = Input.menu('confirm');
      if (Input.click && p._cells) { const hit = p._cells.find(c => Input.clickIn(c)); if (hit) { go = hit.col === p.col && hit.row === p.row; p.col = hit.col; p.row = hit.row; Audio2.fx('menu'); } }
      if (go) { const t = travelTarget(p.col, p.row); if (!t.ok) { Audio2.fx('wrong', 0.5); UI.toast(t.why); } else if (t.village !== undefined) { Audio2.fx('select'); travelTo('v' + t.village, 'start'); } else { Audio2.fx('select'); UI.open(PANELS.travel({ i: t.dungeon, back: p })); } }
      if (Input.menu('back') && UI.isOpen(p)) { UI.close(); Audio2.fx('menu'); }
    };
    return p;
  },
  travel(o) { // where in a dungeon to arrive
    const i = o.i, D = DUNGEONS[i], deep = deepestFloor(i), here = G.room && G.room.dIndex === i;
    const back = () => { o.back.openFrame = G.frame; UI.open(o.back); };
    return { title: D.name, w: 340, subtitle: () => (G.save.cleared[i] ? 'Cleared  \u00B7  revisit it for experience' : 'Not yet cleared') + (here ? '  \u00B7  you are here' : ''),
      items: () => [
        { label: 'Entrance', value: () => 'Floor I', desc: 'Start from the top of the dungeon.', act: () => travelTo('d' + i + 'f0', 'start') },
        ...(deep > 0 ? [{ label: 'Deepest floor reached', value: () => 'Floor ' + ROMAN[deep], desc: 'Pick up where you left off.', act: () => travelTo('d' + i + 'f' + deep, 'start') }] : []),
        { label: 'Back to the map', act: back }
      ], onBack: back };
  },
  character() {
    const p = G.players.find(q => !q.remote), c = p.char;
    return { menu: true, title: c.name, w: 420, h: 240, listFrac: 0.45, subtitle: () => CLASSES[c.cls].name + '  \u00B7  Level ' + c.level + '  \u00B7  XP ' + c.xp + '/' + XP_NEXT(c.level),
      side: (ctx, x, y, w) => { drawPreview(ctx, c.look, x + w / 2, y - 4, 3);
        const lines = ['Health ' + p.maxHp() + '   Defense ' + p.defense(), 'Damage ' + p.damage() + '   Crit ' + Math.round(p.critChance() * 100) + '%', 'Glow ' + p.maxGlow() + '   Armor: ' + gearName(wornGear(c)) + '   Tree pts: ' + (c.treePts || 0), 'Skills: ' + (c.skills.map(s => SKILLS[s].name).join(', ') || '-'), 'Abilities: ' + (Object.keys(G.save.abilities).map(a => ABILITY_INFO[a].name).join(', ') || 'none yet'), 'Deaths ' + G.save.deaths + '   Time ' + Math.floor(G.save.playtime / 3600) + 'm'];
        lines.forEach((l, i) => wrapText(l, w).forEach((ll, j) => drawText(ctx, ll, x, y + 112 + i * 10 + j * 9, C_TXT))); },
      items: () => [...Object.keys(STATS).map(k => ({ label: STATS[k], value: () => '' + c.stats[k] })), { label: 'Close', act: () => UI.close() }] };
  },
  pause() {
    return { menu: true, title: 'Paused', w: 300, h: 220, items: () => [
      { label: 'Resume', act: () => UI.close() },
      { label: 'Save game', desc: 'Saves right here. Continue will bring you back to this spot.', act: () => { if (Net.isGuest) { saveGame(); UI.toast('Your wanderer is saved.'); return; } saveGame(true); Audio2.fx('chest'); UI.toast('Game saved.'); } },
      { label: 'Map', act: () => UI.open(PANELS.map()) },
      { label: 'Character', act: () => UI.open(PANELS.character()) },
      { label: 'Inventory', act: () => UI.open(PANELS.inventory()) },
      { label: 'Difficulty', value: () => DIFF().name, act: () => UI.open(PANELS.difficulty()) },
      Net.mode === 'off' ? { label: 'Players', value: () => UI.locals().length + '/4', desc: 'Add or remove players on this screen (up to 4).', act: () => UI.open(PANELS.players()) } : null,
      Net.mode === 'off' && G.mode === 'solo' ? { label: 'Host online co-op', act: () => { UI.close(); Net.host(); } } : null,
      { label: 'Controls', act: () => UI.open(PANELS.controls()) },
      { label: 'Settings', act: () => UI.open(PANELS.settings()) },
      { label: 'Save and exit', desc: 'Saves right here and returns to the title screen.', act: () => { saveGame(true); UI.close(); Net.leave(); toTitle(); } }
    ].filter(Boolean) };
  },
  inventory(o = {}) {
    const p = (UI.actor && !UI.actor.remote && UI.actor) || G.players.find(q => !q.remote) || G.players[0], c = p.char, rows = [];
    c.inv = c.inv || {}; c.perm = c.perm || {}; const S = { glimmer: c.glimmer || 0, inv: c.inv, perm: c.perm, toolSel: c.toolSel, flags: G.save.flags, cleared: G.save.cleared, gleams: G.save.gleams };
    const back = o.own ? () => UI.close() : () => UI.open(PANELS.pause());
    rows.push({ icon: ITEM.glimmer, label: 'Glimmer', value: () => '' + S.glimmer, desc: 'Coins of old light. Spend them at village smiths and stalls.' });
    if (inDungeon()) rows.push({ icon: ITEM.heart, label: 'Heals left here', value: () => healsLeft() + '/' + HEALS_PER_DUNGEON, desc: 'You can focus-heal ' + HEALS_PER_DUNGEON + ' times per dungeon. They come back when you leave or beat its boss.' });
    for (const k in TOOLS) { const T = TOOLS[k]; if (T.consumable) { if ((S.inv[k] || 0) > 0) rows.push({ icon: ITEM[k], label: T.name, value: () => 'x' + (S.inv[k] || 0), desc: T.desc + (S.toolSel === k ? '  (Selected tool.)' : '') }); } else if (T.repeat ? (c.temper || 0) > 0 : S.perm[k]) rows.push({ icon: ITEM[k], label: T.name, value: () => T.repeat ? '+' + (c.temper || 0) * 2 + ' dmg' : 'owned', desc: T.desc }); }
    if (c.vessels) rows.push({ icon: ITEM.heart, label: 'Lantern Vessels', value: () => 'x' + c.vessels, desc: 'Each one raised your maximum health by 2.' });
    for (let i = 0; i < 20; i++) if (S.flags['bk' + i] && !S.cleared[i]) rows.push({ icon: ITEM.bosskey, label: 'Great Key', value: () => DUNGEONS[i].name, desc: 'Opens the sealed door where ' + DUNGEONS[i].bossName + ' waits.' });
    for (const f of c.familiars) rows.push({ fam: f, label: FAMILIARS[f].name, value: () => c.famDead[f] ? 'fallen' : c.activeFam === f ? 'with you' : 'resting', vcol: c.famDead[f] ? C_BAD : C_GOOD, desc: FAMILIARS[f].buff });
    if (S.gleams !== undefined) rows.push({ icon: ITEM.glimmer, label: 'Gleams found', value: () => '' + (S.gleams || 0), desc: 'Floating sparks hidden around the dungeons.' });
    return { menu: true, title: G.players.length > 1 ? c.name + '\'s Inventory' : 'Inventory', w: 420, h: 226, listFrac: 0.56, subtitle: () => c.name + '  \u00B7  Level ' + c.level + (G.players.length > 1 ? '  \u00B7  money is split between players' : ''),
      side: (ctx, x, y, w, h, it) => { if (!it || !it.desc) return; if (it.fam) { const fr = familiarSprites(it.fam)[Math.floor(G.frame / 10) % 3].c; ctx.drawImage(fr, x + w / 2 - 18, y, 36, 40); } else if (it.icon) { ctx.drawImage(it.icon, x + w / 2 - it.icon.width, y + 4, it.icon.width * 2, it.icon.height * 2); } drawText(ctx, it.label, x + w / 2, y + 46, C_HI, { align: 'center' }); wrapText(it.desc, w).forEach((l, i) => drawText(ctx, l, x, y + 60 + i * 10, C_TXT)); },
      items: () => [...rows, ...gearRows(p, c), { label: o.own ? 'Close' : 'Back', act: back }], onBack: back, hint: 'A/Enter: use   X/X: drop   Y/Del: destroy   B/Esc: back' };
  },
  difficulty() {
    const keys = Object.keys(DIFFICULTIES), cur = () => G.save.difficulty || 'pro';
    return { menu: true, title: 'Difficulty', w: 380, h: 200, listFrac: 0.45, subtitle: () => 'Now: ' + DIFF().name + (partySize() > 1 ? '  \u00B7  ' + partySize() + ' players: enemies +' + Math.round(45 * (partySize() - 1)) + '% health, +' + 10 * (partySize() - 1) + '% damage' : ''),
      side: (ctx, x, y, w, h, it) => { const D = DIFFICULTIES[it && it.k ? it.k : cur()]; drawText(ctx, D.name, x, y, C_HI, { scale: 2 }); wrapText(D.desc, w).forEach((l, i) => drawText(ctx, l, x, y + 22 + i * 10, C_TXT)); drawText(ctx, 'Damage taken x' + D.dmg, x, y + 74, C_DIM); drawText(ctx, 'Enemy health x' + D.ehp, x, y + 84, C_DIM); drawText(ctx, 'Trap speed x' + D.haz, x, y + 94, C_DIM); },
      items: () => [...keys.map(k => ({ k, label: DIFFICULTIES[k].name, value: () => cur() === k ? '\u2611' : '\u2610', vcol: cur() === k ? C_GOOD : C_DIM, act: () => { if (cur() === k) return; G.save.difficulty = k; Audio2.fx('chest'); UI.toast('Difficulty set to ' + DIFFICULTIES[k].name + '.'); if (!Net.isGuest) saveGame(); } })),
        { label: 'Back', act: () => UI.open(PANELS.pause()) }], onBack: () => UI.open(PANELS.pause()), hint: 'A/Enter: tick a box   B/Esc: back' };
  },
  settings(o = {}) {
    const S = G.settings, st = () => { store.setItem('gloam_settings', JSON.stringify(S)); Audio2.applyVolume(); };
    return { menu: true, title: 'Settings', w: 320, items: () => [
      { label: 'Music volume', value: () => Math.round(S.music * 10) + '', left: () => { S.music = clamp(S.music - 0.1, 0, 1); st(); }, right: () => { S.music = clamp(S.music + 0.1, 0, 1); st(); } },
      { label: 'Sound volume', value: () => Math.round(S.sfx * 10) + '', left: () => { S.sfx = clamp(S.sfx - 0.1, 0, 1); st(); Audio2.fx('coin'); }, right: () => { S.sfx = clamp(S.sfx + 0.1, 0, 1); st(); Audio2.fx('coin'); } },
      { label: 'Screen shake', value: () => S.shake ? 'on' : 'off', act: () => { S.shake = !S.shake; st(); }, left: () => { S.shake = !S.shake; st(); }, right: () => { S.shake = !S.shake; st(); } },
      { label: 'Fullscreen (F11)', act: () => toggleFullscreen() },
      { label: 'Back', act: () => o.back ? o.back() : UI.open(PANELS.pause()) }], onBack: () => o.back ? o.back() : G.state === 'play' && UI.open(PANELS.pause()) };
  },
  controls(o = {}) {
    let dev = 'k1';
    const pnl = { menu: true, title: 'Controls', w: 420, h: 250, subtitle: () => Input.devLabel(dev) + '  (\u2190 \u2192 switch)  Gamepads: A jump, X attack, B heal, RT dash', items: () => [
      { label: 'Layout', value: () => dev === 'k1' ? 'Keyboard: WASD (Player 1)' : 'Keyboard: Arrows (Player 2)', left: () => dev = dev === 'k1' ? 'k2' : 'k1', right: () => dev = dev === 'k1' ? 'k2' : 'k1' },
      ...ACTIONS.map(a => ({ label: ACTION_NAMES[a], value: () => Input.rebinding && Input.rebinding.action === a ? 'press a key...' : Input.binds[dev][a].map(c2 => Input.keyName(c2)).join(' / '), act: () => { Input.rebinding = { dev, action: a }; } })),
      { label: 'Reset to defaults', act: () => Input.resetBinds() }, { label: 'Back', act: () => o.back ? o.back() : UI.open(PANELS.pause()) }], onBack: () => o.back ? o.back() : G.state === 'play' && UI.open(PANELS.pause()) };
    return pnl;
  },
  players() {
    return { title: 'Players', w: 320, h: 190, subtitle: () => UI.locals().length + ' of 4 on this screen', items: () => [
      ...(UI.locals().length < 4 ? [{ label: 'Add a player (same screen)', desc: 'They join with a free keyboard layout or a gamepad. Enemies get tougher for each player.', act: () => UI.open(PANELS.p2join()) }] : []),
      ...UI.locals().filter(q => q.idx > 0).map(q => ({ label: 'Remove P' + (q.idx + 1) + '  \u00B7  ' + q.char.name, vcol: PCOL[q.idx], desc: 'Their character, money and tools are saved for next time.', act: () => { removePlayer(q.idx); UI.open(PANELS.players()); } })),
      { label: 'Back', act: () => UI.open(PANELS.pause()) }], onBack: () => UI.open(PANELS.pause()) };
  },
  p2join() {
    const nx = [1, 2, 3].find(k => !UI.locals().some(q => q.idx === k)) + 1;
    return { title: 'Player ' + nx, w: 360, h: 170, joinWait: true, items: () => [{ label: 'Cancel', act: () => UI.close() }], subtitle: () => 'Player ' + nx + ': press Jump on a free keyboard layout or gamepad', hint: 'Arrows layout jump: Numpad 1 or /   Gamepad: A' };
  }
};
function mark(k) { const c = UI.char(); c.creationDone = c.creationDone || {}; c.creationDone[k] = true; Audio2.fx('chest'); }
function applyClass(c) { const base = { vig: 3, mig: 3, gra: 3, spi: 3, for: 3 }; const spent = {}; for (const k in base) spent[k] = c.baseStats ? c.stats[k] - c.baseStats[k] : 0; const b = CLASSES[c.cls].bonus; for (const k in base) { base[k] += b[k] || 0; c.stats[k] = base[k] + Math.max(0, spent[k]); } c.baseStats = base; }
function autoEquip(c) { const acts = c.skills.filter(k => SKILLS[k].active); c.equipped = [acts[0] || null, acts[1] || null]; }
// ---------- fast travel from the map ----------
function deepestFloor(i) { let d = 0; for (let f = 0; f < DUNGEONS[i].floors; f++) if (G.save.visited['d' + i + 'f' + f]) d = f; return d; }
function travelBlock() {
  if (G.state !== 'play' || !G.room) return 'Start or continue a game to travel.';
  if (G.bossActive || (G.boss && !G.boss.dead)) return 'You cannot travel during a boss fight.';
  if (G.trans) return 'Already on the move.';
  if (G.players.some(q => !q.remote && q.downed)) return 'Revive your partner before you travel.';
  return null;
}
function travelTarget(col, row) {
  const blk = travelBlock(); if (blk) return { ok: false, why: blk };
  if (row === 0) { if (col > 0) return { ok: false, why: 'Lanternrest is the only village. It sits at the start of the road.' }; if (G.room.villageIndex === col && G.room.kind === 'village') return { ok: false, why: 'You are already here.' }; return { ok: true, village: col }; }
  const i = col * 4 + row - 1; if (!G.save.visited['d' + i + 'f0']) return { ok: false, why: 'You have not reached ' + (G.save.visited['w' + i] ? DUNGEONS[i].name : 'this dungeon') + ' yet.' };
  return { ok: true, dungeon: i };
}
function travelTo(id, at) {
  const r = G.room, dest = getRoom(id); UI.close();
  if (dest && (dest.kind !== 'dungeon' || dest.dIndex !== r.dIndex)) G.save.healsUsed = 0; // a fresh trip; jumping around inside one dungeon does not refill heals
  FX.burst(G.players[0].cx, G.players[0].cy, LIGHT_COLORS[G.players[0].char.look.light], 24, { up: true }); Audio2.fx('levelup', 0.5);
  G.go(id, at);
}
function drawWorldMap(ctx, x, y, W, H, p) {
  const colW = (W - 20) / 5; if (p) p._cells = [];
  const box = (bx, by, bw, bh, col, row) => { if (!p) return; p._cells.push({ x: bx, y: by, w: bw, h: bh, col, row }); if (p.col === col && p.row === row) { const on = G.frame % 40 < 30; ctx.fillStyle = 'rgba(255,232,160,0.22)'; ctx.fillRect(bx, by, bw, bh); ctx.fillStyle = on ? '#ffe8a0' : '#b89a5a'; ctx.fillRect(bx, by, bw, 1); ctx.fillRect(bx, by + bh - 1, bw, 1); ctx.fillRect(bx, by, 1, bh); ctx.fillRect(bx + bw - 1, by, 1, bh); } };
  for (let r = 0; r < 5; r++) {
    const cx = x + 10 + r * colW, found = r === 0;
    box(cx + 1, y - 3, colW - 2, 20, r, 0);
    if (found && G.room && G.room.kind === 'village' && G.room.villageIndex === r) { ctx.fillStyle = 'rgba(160,240,176,0.15)'; ctx.fillRect(cx + 2, y - 2, colW - 4, 18); }
    drawText(ctx, found ? REGIONS[0].village : (G.save.visited['w' + r * 4] ? '' : '???'), cx + colW / 2, y, found ? C_HI : C_DIM, { align: 'center' });
    drawText(ctx, (r * 4 + 1) + ' - ' + (r * 4 + 4), cx + colW / 2, y + 9, C_DIM, { align: 'center' }); // biomes change every 3 dungeons, so each dungeon shows its own
    for (let k = 0; k < 4; k++) {
      const i = r * 4 + k, yy = y + 24 + k * 34, cl = G.save.cleared[i], here = G.room && G.room.dIndex === i; box(cx + 1, yy - 3, colW - 2, 32, r, k + 1);
      const seen = cl || G.save.visited['w' + i];
      ctx.fillStyle = here ? 'rgba(255,232,160,0.18)' : 'rgba(255,255,255,0.04)'; ctx.fillRect(cx + 2, yy - 2, colW - 4, 30);
      const bAcc = REGIONS[BIOMES[biomeOf(i)].look].accent; ctx.fillStyle = cl ? bAcc : seen ? mix(bAcc, '#2a2630', 0.55) : '#2a2630'; ctx.fillRect(cx + 4, yy, 3, 26);
      drawText(ctx, '' + (i + 1), cx + 10, yy, cl ? C_HI : C_TXT); if (cl) { const st = G.save.stars[i] || 1; for (let s = 0; s < 3; s++) drawText(ctx, '\u2605', cx + 24 + s * 8, yy, s < st ? '#ffd860' : '#4a4038'); } // best rating
      wrapText(seen ? DUNGEONS[i].name : '. . .', colW - 14).slice(0, 2).forEach((l, j) => drawText(ctx, l, cx + 10, yy + 9 + j * 8, seen ? C_DIM : '#3a3440'));
    }
  }
  if (p) { const t = travelTarget(p.col, p.row), name = p.row === 0 ? REGIONS[p.col].village : DUNGEONS[p.col * 4 + p.row - 1].name; drawText(ctx, t.ok ? 'A / Enter: travel to ' + name : t.why, x + W / 2, y + H - 16, t.ok ? C_GOOD : C_DIM, { align: 'center' }); }
  if (G.room) drawText(ctx, 'You are in: ' + G.room.name + (G.room.kind === 'dungeon' ? ' - ' + G.room.sub : '') + (G.save.run && inDungeon() ? '   \u00B7   this run: ' + G.save.run.kills + ' kills, ' + G.save.run.falls + ' falls' : ''), x + W / 2, y + H - 4, C_TXT, { align: 'center' });
}
// extend drawPanel for custom panels
const _drawPanel = UI.drawPanel.bind(UI);
UI.drawPanel = function (ctx, p, area) {
  if (p.custom) { const W = Math.min(p.w, G.vw - 16), H = Math.min(p.h, G.vh - 16), x = (G.vw - W) / 2, y = (G.vh - H) / 2; ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, G.vw, G.vh); drawFrame(ctx, x, y, W, H, 0.95); drawText(ctx, p.title, x + W / 2, y + 8, C_HI, { align: 'center', scale: 2, outline: OUTLINE }); drawText(ctx, p.subtitle(), x + W / 2, y + 26, C_DIM, { align: 'center' }); p.draw(ctx, x + 6, y + 42, W - 12, H - 56); drawText(ctx, 'B/Esc: close', x + W - 8, y + H + 4, C_DIM, { align: 'right', outline: OUTLINE }); return; }
  _drawPanel(ctx, p, area);
};

// the video-player pause button, in pixels: a grey disc with two pale rounded bars
function drawPauseIcon(ctx, x, y) {
  const c = drawPauseIcon.c || (drawPauseIcon.c = (() => {
    const cv = document.createElement('canvas'); cv.width = 19; cv.height = 19; const g = cv.getContext('2d'), R = 8.6;
    for (let j = 0; j < 19; j++) for (let i = 0; i < 19; i++) {
      const d = Math.hypot(i - 9, j - 9); if (d > R + 0.9) continue;
      g.fillStyle = d > R ? 'rgba(10,10,14,0.85)' : j < 5 && d > R - 1.6 ? '#9a9ca2' : j > 13 && d > R - 1.6 ? '#6a6c71' : '#808287'; g.fillRect(i, j, 1, 1);
    }
    for (const bx of [6, 10]) { g.fillStyle = '#f0f0f2'; g.fillRect(bx, 5, 3, 9); g.fillStyle = '#c8c8cc'; g.fillRect(bx, 13, 3, 1); g.fillStyle = '#808287'; g.fillRect(bx, 5, 1, 1); g.fillRect(bx + 2, 5, 1, 1); g.fillRect(bx, 13, 1, 1); g.fillRect(bx + 2, 13, 1, 1); } // rounded corners
    return cv; })());
  ctx.globalAlpha = 0.9; ctx.drawImage(c, x, y); ctx.globalAlpha = 1;
}
