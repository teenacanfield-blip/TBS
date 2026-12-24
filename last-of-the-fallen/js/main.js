// ===== Boot logo, title screen, main loop, pixel-perfect scaling =====
'use strict';
let screenC, screenX, buf;
function resize() {
  const dpr = window.devicePixelRatio || 1, W = Math.floor(window.innerWidth * dpr), H = Math.floor(window.innerHeight * dpr);
  G.scale = Math.max(1, Math.round(H / 290)); G.vw = Math.ceil(W / G.scale); G.vh = Math.ceil(H / G.scale);
  screenC.width = G.vw * G.scale; screenC.height = G.vh * G.scale; screenC.style.width = (screenC.width / dpr) + 'px'; screenC.style.height = (screenC.height / dpr) + 'px';
  screenX = screenC.getContext('2d'); screenX.imageSmoothingEnabled = false;
  buf = makeCanvas(G.vw, G.vh);
}
const DEFAULT_LOOK = { pack: 'wanderer', cloak: 0, trim: 0, eye: 0, lantern: 0, light: 0 };
const Title = {
  sel: 0, sub: null, t: 0, slotSel: 0, code: '',
  items() {
    const any = [1, 2, 3].some(s => loadSlot(s));
    return [any ? 'Continue' : null, 'New Journey', any ? 'Delete Journey' : null, 'Map', 'Online Co-op', 'Achievements', 'Enemy Book', 'Controls', 'Settings', 'How to Play'].filter(Boolean);
  },
  update() {
    this.t++;
    if (UI.panel || UI.talkBox) { UI.update(); return; }
    if (this.sub === 'slots' || this.sub === 'cont' || this.sub === 'del') return this.updateSlots();
    if (this.sub === 'online') return this.updateOnline();
    if (this.sub === 'code') return this.updateCode();
    const it = this.items(); this.sel = Math.min(this.sel, it.length - 1); // the list shrinks when the last journey is deleted
    if (Input.menu('up')) { this.sel = (this.sel - 1 + it.length) % it.length; Audio2.fx('menu'); }
    if (Input.menu('down')) { this.sel = (this.sel + 1) % it.length; Audio2.fx('menu'); }
    if (Input.menu('confirm')) {
      Audio2.fx('select'); const c = it[this.sel];
      if (c === 'Continue') { this.sub = 'cont'; this.slotSel = 0; }
      else if (c === 'New Journey') { this.sub = 'slots'; this.slotSel = 0; }
      else if (c === 'Delete Journey') { this.sub = 'del'; this.slotSel = [1, 2, 3].findIndex(s => loadSlot(s)); if (this.slotSel < 0) this.slotSel = 0; }
      else if (c === 'Map') { const s = [1, 2, 3].map(loadSlot).filter(Boolean).sort((a, b) => b.playtime - a.playtime)[0]; G.save = s ? migrate(s) : newSave(0); UI.open(PANELS.map()); }
      else if (c === 'Online Co-op') { this.sub = 'online'; this.oSel = 0; }
      else if (c === 'Achievements') UI.open(PANELS.achievements({ back: () => UI.close() }));
      else if (c === 'Enemy Book') UI.open(PANELS.enemyBook({ back: () => UI.close() }));
      else if (c === 'Controls') UI.open(PANELS.controls({ back: () => UI.close() }));
      else if (c === 'Settings') UI.open(PANELS.settings({ back: () => UI.close() }));
      else if (c === 'How to Play') UI.talk(null, HOWTO);
    }
  },
  // delete a journey: always asks first, and "Keep it" is the default choice
  askDelete(slot) {
    const s = loadSlot(slot); if (!s) { Audio2.fx('wrong'); return; }
    Audio2.fx('wrong', 0.5); this.confirm = null;
    UI.open({ title: 'Delete this journey?', w: 320, h: 150, subtitle: () => 'Slot ' + slot + ':  ' + s.name + '  \u00B7  Lv ' + s.level + '  \u00B7  \u2605' + s.cleared.filter(Boolean).length,
      items: () => [
        { label: 'Keep it', desc: 'Go back without deleting anything.', act: () => UI.close() },
        { label: 'Delete forever', vcol: C_BAD, value: () => 'cannot be undone', desc: 'This journey will be gone for good.', act: () => { store.removeItem(saveKey(slot)); UI.close(); Audio2.fx('break', 0.6); UI.toast('Slot ' + slot + ' deleted.'); if (![1, 2, 3].some(n => loadSlot(n)) && this.sub !== 'slots') { this.sub = null; this.sel = 0; } } }
      ] });
  },
  updateSlots() {
    if (Input.menu('up')) { this.slotSel = (this.slotSel + 2) % 3; Audio2.fx('menu'); this.confirm = null; }
    if (Input.menu('down')) { this.slotSel = (this.slotSel + 1) % 3; Audio2.fx('menu'); this.confirm = null; }
    if (Input.menu('back')) { this.sub = null; this.confirm = null; return; }
    const delKey = Input.keys.has('Delete') && !this._delPrev; this._delPrev = Input.keys.has('Delete');
    if (delKey || ['pad0', 'pad1', 'pad2', 'pad3'].some(d => Input.devPressed(d, 'attack'))) { this.askDelete(this.slotSel + 1); return; } // X on a controller, Delete on a keyboard
    if (this.sub === 'del') { if (Input.menu('confirm')) this.askDelete(this.slotSel + 1); return; }
    if (Input.menu('confirm')) {
      const slot = this.slotSel + 1, s = loadSlot(slot);
      if (this.sub === 'cont') { if (!s) { Audio2.fx('wrong'); return; } Audio2.fx('select'); G.save = migrate(s); this.sub = null; this.afterLoad && this.afterLoad(); if (!this.afterLoad) startPlaying(); this.afterLoad = null; }
      else { if (s && !this.confirm) { this.confirm = slot; Audio2.fx('wrong', 0.5); return; } this.confirm = null; Audio2.fx('select'); G.save = newSave(slot); G.save.look = Object.assign({}, DEFAULT_LOOK); this.sub = null; startPlaying(); }
    }
  },
  updateOnline() {
    const opts = ['Host a journey (your save)', 'Join a friend (enter code)', 'Lantern Square (meet up to 10)', 'Back'];
    if (Input.menu('up')) this.oSel = (this.oSel + 3) % 4; if (Input.menu('down')) this.oSel = (this.oSel + 1) % 4;
    if (Input.menu('back')) { this.sub = null; return; }
    if (Input.menu('confirm')) {
      Audio2.fx('select');
      if (this.oSel === 0) { this.sub = 'cont'; this.slotSel = 0; this.afterLoad = () => { startPlaying(); if (!G.save.created) { UI.toast('Finish creating your wanderer, then host from the pause menu.'); return; } Net.host(); }; }
      else if (this.oSel === 1) { this.sub = 'cont'; this.slotSel = 0; this.afterLoad = () => { if (!G.save.created) { UI.talk(null, ['That wanderer has not yet woken.', 'Start a New Journey and finish the Threshold first, then join.']); return; } this.sub = 'code'; this.code = ''; Input.textMode = true; Input.takeText(); }; }
      else if (this.oSel === 2) { this.sub = 'cont'; this.slotSel = 0; this.afterLoad = () => { startPlaying(); if (!G.save.created) { UI.toast('Finish creating your wanderer first, then visit Lantern Square from the pause menu.'); return; } setTimeout(() => Lobby.enter(), 700); }; }
      else this.sub = null;
    }
  },
  updateCode() {
    for (const k of Input.takeText()) {
      if (k === '\b') this.code = this.code.slice(0, -1); else if (k === '\x1b') { Input.textMode = false; this.sub = null; }
      else if (k === '\n') { if (this.code.length === 4) { Input.textMode = false; this.sub = null; Net.join(this.code.toUpperCase()); this.sub = 'waiting'; } }
      else if (this.code.length < 4 && /[A-Za-z0-9]/.test(k)) this.code += k.toUpperCase();
    }
  },
  draw(ctx) {
    // Amberwood backdrop (the misty glowing-tree mood)
    const pal = REGIONS[2], g = ctx.createLinearGradient(0, 0, 0, G.vh); g.addColorStop(0, pal.sky[0]); g.addColorStop(1, pal.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, G.vw, G.vh);
    const layers = parallaxLayers(2, 'wilds'), drift = this.t * 0.15;
    layers.forEach((L, i) => { const w = L.c.width, ox = -Math.round(drift * L.f) % w, y = G.vh - L.c.height + 70; for (let x = ox - w; x < G.vw; x += w) ctx.drawImage(L.c, x, y); });
    const tree = structureSprite('bigtree', 2, 3); ctx.drawImage(tree.c, Math.round(G.vw * 0.72 - tree.c.width / 2), G.vh - 190);
    const gl = ctx.createRadialGradient(G.vw * 0.72, G.vh - 110, 4, G.vw * 0.72, G.vh - 110, 140); gl.addColorStop(0, rgba(pal.accent, 0.28)); gl.addColorStop(1, rgba(pal.accent, 0)); ctx.fillStyle = gl; ctx.fillRect(0, 0, G.vw, G.vh);
    ctx.fillStyle = '#07080b'; ctx.fillRect(0, G.vh - 22, G.vw, 22); for (let x = 0; x < G.vw; x += 2) ctx.fillRect(x, G.vh - 22 - Math.round(Math.abs(Math.sin(x / 7)) * 4 + (nz(x, 1) > 0.8 ? 3 : 0)), 2, 8);
    // little wanderer by the tree
    const fr = wandererFrames(DEFAULT_LOOK).idle[Math.floor(this.t / 18) % 4]; ctx.drawImage(fr.c, Math.round(G.vw * 0.72 - 60), G.vh - 22 - 33);
    const lg = ctx.createRadialGradient(G.vw * 0.72 - 50, G.vh - 34, 2, G.vw * 0.72 - 50, G.vh - 34, 40); lg.addColorStop(0, 'rgba(255,200,112,0.35)'); lg.addColorStop(1, 'rgba(255,200,112,0)'); ctx.fillStyle = lg; ctx.fillRect(0, 0, G.vw, G.vh);
    ctx.fillStyle = "rgba(6,3,10,0.28)"; ctx.fillRect(0, 0, G.vw, G.vh);
    titleLeaves(ctx, this.t);
    drawWatchers(ctx, this.t, [[0.06, 0.66, 0, 1], [0.46, 0.58, 60, 0], [0.94, 0.76, 120, 1], [0.6, 0.86, 200, 1], [0.24, 0.8, 260, 0]]);
    // logo
    const lx = Math.round(G.vw * 0.3), ly = Math.round(G.vh * 0.1);
    { const sg = ctx.createRadialGradient(lx, ly + 110, 10, lx, ly + 110, 150); sg.addColorStop(0, 'rgba(4,3,8,0.72)'); sg.addColorStop(0.55, 'rgba(4,3,8,0.45)'); sg.addColorStop(1, 'rgba(4,3,8,0)'); ctx.fillStyle = sg; ctx.fillRect(lx - 150, ly - 40, 300, 300); }
    drawLogo(ctx, lx, ly, 1);
    // menu
    let my = ly + 80;
    if (this.sub === 'slots' || this.sub === 'cont' || this.sub === 'del') {
      drawText(ctx, this.sub === 'cont' ? 'Choose a journey' : this.sub === 'del' ? 'Choose a journey to delete' : 'Choose a slot for a new journey', lx, my, this.sub === 'del' ? C_BAD : C_HI, { align: 'center', outline: OUTLINE }); my += 14;
      for (let s = 0; s < 3; s++) { const sv = loadSlot(s + 1), sel = s === this.slotSel; const label = sv ? (sv.name + '  Lv ' + sv.level + '  \u00B7  ' + (sv.created ? (getRoomName(sv.room)) : 'the Threshold') + '  \u00B7  \u2605' + sv.cleared.filter(Boolean).length) : '- empty -';
        drawText(ctx, (sel ? '\u2192 ' : '') + 'Slot ' + (s + 1) + ': ' + label, lx, my + s * 12, sel ? '#ffffff' : C_TXT, { align: 'center', outline: OUTLINE }); }
      if (this.confirm) drawText(ctx, 'Slot ' + this.confirm + ' has a journey. Press Jump again to overwrite it.', lx, my + 40, C_BAD, { align: 'center', outline: OUTLINE });
      else drawHint(ctx, this.sub === 'del' ? 'A/Enter: delete   B/Esc: back' : 'A/Enter: choose   X/Delete: delete a journey   B/Esc: back', lx, my + 40, 'center');
    } else if (this.sub === 'online') {
      ['Host a journey (your save)', 'Join a friend (enter code)', 'Lantern Square (meet up to 10)', 'Back'].forEach((o, i) => drawText(ctx, (i === this.oSel ? '\u2192 ' : '') + o, lx, my + i * 12, i === this.oSel ? '#ffffff' : C_TXT, { align: 'center', outline: OUTLINE }));
      wrapText('Both players run the game from the same server address. On your network, share the address the server window shows. Over the internet, forward port 7777 or use a tunnel.', 260).forEach((l, i) => drawText(ctx, l, lx, my + 44 + i * 9, C_DIM, { align: 'center', outline: OUTLINE }));
    } else if (this.sub === 'code' || this.sub === 'waiting') {
      drawText(ctx, this.sub === 'code' ? 'Enter your friend\'s 4-letter code' : 'Connecting...', lx, my, C_HI, { align: 'center', outline: OUTLINE });
      if (this.sub === 'code') { drawFrame(ctx, lx - 40, my + 14, 80, 22); drawText(ctx, this.code + (this.t % 40 < 20 ? '_' : ''), lx, my + 18, '#fff', { align: 'center', scale: 2 }); }
    } else {
      // console-style menu: a dark column, a lit bar on the chosen item, items sliding in one by one
      const items = this.items(), mw = 136, mx = Math.round(lx - mw / 2), rowH = 13; this.popT = (this.popT || 0) + 1;
      ctx.fillStyle = 'rgba(6,6,12,0.62)'; ctx.fillRect(mx, my - 6, mw, items.length * rowH + 10); ctx.fillStyle = '#5a4a34'; ctx.fillRect(mx, my - 6, mw, 1); ctx.fillRect(mx, my + items.length * rowH + 3, mw, 1);
      items.forEach((it, i) => { const sel = i === this.sel, k = clamp((this.popT - i * 4) / 14, 0, 1), y = my + i * rowH, off = Math.round((1 - k) * -16);
        if (sel) { const pulse = 0.75 + Math.sin(this.t / 10) * 0.25; ctx.fillStyle = rgba('#ffe8a0', 0.16 * pulse * k); ctx.fillRect(mx + 2, y - 3, mw - 4, rowH - 1); ctx.fillStyle = rgba('#ffe8a0', k); ctx.fillRect(mx + 2, y - 3, 2, rowH - 1); }
        drawText(ctx, it, mx + 12 + off + (sel ? 2 : 0), y, sel ? '#fff4d8' : '#a89c88', { outline: OUTLINE, alpha: k });
        if (it === 'Achievements') { drawText(ctx, Ach.count() + '/' + ACHIEVEMENTS.length, mx + mw - 8, y, sel ? '#ffd24a' : '#6a6050', { align: 'right', outline: OUTLINE, alpha: k }); } });
    }
    // bottom bar, like a console dashboard: profile on the left, button prompts on the right
    ctx.fillStyle = 'rgba(4,4,8,0.8)'; ctx.fillRect(0, G.vh - 16, G.vw, 16); ctx.fillStyle = '#2a2420'; ctx.fillRect(0, G.vh - 16, G.vw, 1);
    const achTxt = Ach.count() + '/' + ACHIEVEMENTS.length;
    drawTrophy(ctx, 6, G.vh - 13, Ach.count() > 0); drawText(ctx, achTxt, 20, G.vh - 11, C_DIM);
    drawText(ctx, (usingPad() ? 'Controller' : 'Keyboard') + '  \u00B7  v1.0', 20 + textWidth(achTxt) + 24, G.vh - 11, '#5a5448'); // kept clear of the achievement count, however long it grows
    if (!this.sub) drawHint(ctx, 'A/Enter: select   B/Esc: back', G.vw - 6, G.vh - 13, 'right');
  }
};
const HOWTO = ['Move with WASD (or arrows / left stick). Jump: Space. Attack: J. Dash: K. Focus-heal: hold L. Skills: U and I. Tool: O (hold Down + O to switch). Up: talk, read, rest, enter.',
  'Strike while holding Up or Down to attack in that direction. Striking down on foes, spikes or switches bounces you upward.',
  'Each dungeon has floors of puzzle chambers. Levers, plates, crystals, mirrors, braziers and rune stones open the way. Puzzles grow harder the deeper you go.',
  'Find the Great Key on the last floor to face the dungeon\'s guardian. Clearing a dungeon withers the thorns onward and revives fallen familiars.',
  'Every 3 dungeons the land changes. In water you have 3 bubbles of breath, in freezing ice water 3 icicles (3 seconds), and in lava only 2 flames (2 seconds). When they run out, you fall. Healing also heals every friend standing close to you.',
  'Rest at shrines to save, heal and spend level-up points. Villages hold shops for tools and armor, and a ferry between villages you have found.',
  'Local co-op (up to 4 players): open the pause menu, choose Players, then Add a player. Each player keeps their own money and tools; press RB or E to see yours. Player 2 uses the Arrow keys + Numpad (1 jump, 2 attack, 3 dash, 0 heal) or a second gamepad.'];
function getRoomName(id) { try { return getRoom(id).name; } catch (e) { return id; } }
const titleLeavesArr = [];
function titleLeaves(ctx, t) {
  while (titleLeavesArr.length < 40) titleLeavesArr.push({ x: R.range(0, G.vw), y: R.range(-G.vh, 0), s: R.range(0, 6), sp: R.range(0.2, 0.5) });
  for (const l of titleLeavesArr) { l.y += l.sp; l.x += Math.sin(t / 40 + l.s) * 0.4 - 0.1; if (l.y > G.vh) { l.y = -4; l.x = R.range(0, G.vw); } ctx.fillStyle = l.s > 3 ? '#ffb347' : '#e0a64a'; ctx.fillRect(Math.round(l.x), Math.round(l.y), 2, 1); if (l.s > 4.5) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,200,120,0.4)'; ctx.fillRect(Math.round(l.x) - 1, Math.round(l.y) - 1, 4, 3); ctx.globalCompositeOperation = 'source-over'; } }
}
// ----- title logo: bone-white letters in a dark, shadowy red haze -----
function drawLogo(ctx, x, y, a) {
  ctx.globalAlpha = a;
  const words = GAME_TITLE.split(' '), last = words.pop(), top = words.join(' ');
  const my = y + (top ? 18 : 0), sc = textWidth(last, 5) > G.vw - 40 ? 4 : 5, h = 7 * sc;
  const gcx = x, gcy = my + h / 2, R2 = 170;
  const gl = ctx.createRadialGradient(gcx, gcy, 4, gcx, gcy, R2); gl.addColorStop(0, 'rgba(120,14,26,0.30)'); gl.addColorStop(0.6, 'rgba(60,6,14,0.16)'); gl.addColorStop(1, 'rgba(60,6,14,0)');
  ctx.fillStyle = gl; ctx.fillRect(gcx - R2, gcy - R2, R2 * 2, R2 * 2);
  if (top) { drawText(ctx, top, x + 2, y + 2, '#0a0306', { align: 'center', scale: 2 }); drawText(ctx, top, x, y, '#b0a290', { align: 'center', scale: 2, outline: '#120608' }); }
  drawText(ctx, last, x + 3, my + 4, '#1a0208', { align: 'center', scale: sc });
  drawText(ctx, last, x + 2, my + 2, '#3a0610', { align: 'center', scale: sc });
  drawText(ctx, last, x, my, '#b8a890', { align: 'center', scale: sc, outline: '#100406' });
  ctx.save(); ctx.beginPath(); ctx.rect(0, my, G.vw, Math.round(h * 0.55)); ctx.clip(); drawText(ctx, last, x, my, '#ece2cc', { align: 'center', scale: sc }); ctx.restore();
  ctx.globalAlpha = 1;
}
function drawWatchers(ctx, t, spots) {
  for (const [ex, ey, s, red] of spots) { const tt = (t + s) % 320; if (tt < 140 && (tt % 70) > 5) { const x = Math.round(G.vw * ex), y = Math.round(G.vh * ey); ctx.globalAlpha = Math.min(1, tt / 25, (140 - tt) / 25) * 0.9; ctx.fillStyle = red ? '#ff3040' : '#e8dcc0'; ctx.fillRect(x, y, 2, 1); ctx.fillRect(x + 5, y, 2, 1); } }
  ctx.globalAlpha = 1;
}
// ---------- boot logo: a lamplighter lifts their lantern; it flickers on and reveals the name ----------
const Boot = {
  t: 0, motes: [],
  update() { this.t++; if (this.t === 2) Audio2.play('title'); if (this.t === 95) Audio2.fx('shrine'); if (this.t > 330 || (this.t > 20 && (Input.menu('confirm') || Input.menu('back') || Input.keys.size && this.t > 40))) { G.state = 'title'; Audio2.play('title'); } },
  draw(ctx) {
    ctx.fillStyle = '#030305'; ctx.fillRect(0, 0, G.vw, G.vh);
    const cx = Math.round(G.vw / 2), cy = Math.round(G.vh * 0.9), t = this.t;
    const lit = t < 80 ? 0 : t < 95 ? (t % 6 < 3 ? 0.4 : 0) : t < 105 ? (t % 4 < 2 ? 0.7 : 0.3) : Math.min(1, (t - 105) / 40);
    const out = t > 280 ? 1 - (t - 280) / 50 : 1;
    const anim = t < 40 ? 'idle' : t < 80 ? 'focus' : 'focus', set = wandererFrames(DEFAULT_LOOK), fr = set[anim][anim === 'focus' ? (t < 60 ? 0 : 1) : Math.floor(t / 18) % 4];
    const sc = 3, px = cx - 18 * sc, py = cy - 33 * sc;
    const lp = fr.lantern, lx = px + lp[0] * sc, ly = py + lp[1] * sc;
    if (lit > 0) { const r = 40 + lit * 170 + Math.sin(t / 5) * 4; const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, r); g.addColorStop(0, `rgba(255,214,140,${0.9 * lit * out})`); g.addColorStop(0.3, `rgba(255,170,90,${0.35 * lit * out})`); g.addColorStop(1, 'rgba(255,150,80,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, G.vw, G.vh); }
    ctx.globalAlpha = (t < 30 ? t / 30 : 1) * out * (0.25 + lit * 0.75); ctx.drawImage(fr.c, px, py, 36 * sc, 36 * sc); ctx.globalAlpha = 1;
    // ground glow
    ctx.fillStyle = `rgba(60,40,24,${0.6 * lit * out})`; ctx.fillRect(cx - 120, cy, 240, 1);
    // drifting dust & embers once lit
    if (lit > 0.2 && t % 2 === 0) this.motes.push({ x: lx + R.range(-60, 60), y: ly + R.range(-10, 40), vy: R.range(-0.5, -0.15), vx: R.range(-0.2, 0.2), l: R.int(60, 140), c: R.chance(0.4) ? '#ffb050' : '#fff0d0' });
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.motes) { m.x += m.vx; m.y += m.vy; m.l--; ctx.globalAlpha = Math.min(1, m.l / 40) * out; ctx.fillStyle = m.c; ctx.fillRect(Math.round(m.x), Math.round(m.y), 1, 1); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; this.motes = this.motes.filter(m => m.l > 0);
    if (t > 60 && t < 118 && lit < 0.5) drawWatchers(ctx, t * 3, [[0.12, 0.3, 0, 1], [0.82, 0.22, 40, 1], [0.2, 0.7, 90, 0], [0.88, 0.62, 20, 1], [0.5, 0.12, 70, 1], [0.34, 0.5, 10, 0], [0.7, 0.45, 55, 1]]);
    if (t === 125) Audio2.fx('stinger', 0.6);
    if (t > 120) drawLogo(ctx, cx, Math.round(G.vh * 0.1), Math.min(1, (t - 120) / 60) * out);
    if (t > 200) drawText(ctx, 'press any key', cx, G.vh - 20, '#6a6050', { align: 'center', alpha: (Math.sin(t / 15) + 1) / 2 * out });
  }
};
// ---------- flow ----------
function migrate(s) { const n = newSave(s.slot); for (const k in n) if (s[k] === undefined) s[k] = n[k];
  const oldV = id => /^v[1-4]$/.test(id || ''); if (oldV(s.room)) s.room = 'v0'; if (s.checkpoint && oldV(s.checkpoint.room)) s.checkpoint = { room: 'v0', at: 'start' }; if (s.resume && oldV(s.resume.room)) s.resume = null; s.villagesFound = [0]; s.famDead = s.famDead || {}; s.abilities = { walljump: true, dash: true, dbljump: true }; return s; }
function startPlaying(roomOverride, atOverride) {
  G.state = 'play'; G.mode = Net.mode === 'off' ? 'solo' : 'online';
  G.players = G.players.filter(p => p.remote && Net.mode !== 'off');
  const p1 = new Player(0, G.save); G.players.unshift(p1); attachFamiliar(p1); p1.hp = Math.min(p1.maxHp(), G.save.hp || p1.maxHp()); if (p1.hp <= 0) p1.hp = p1.maxHp();
  G.lastAreaName = null;
  if (roomOverride) loadRoom(roomOverride, atOverride);
  else if (!G.save.created) loadRoom('creation', 'start');
  else if (G.save.resume) { const rs = G.save.resume; loadRoom(rs.room, { x: rs.x, y: rs.y }); for (const p of G.players) if (!p.remote) { let n = 0; while (n++ < 30 && (solidAtPx(p.x + 2, p.y + p.h - 2) || solidAtPx(p.x + p.w - 2, p.y + p.h - 2) || solidAtPx(p.x + p.w / 2, p.y + 2))) p.y -= 8; } } // a save from before the ground changed never leaves you inside it
  else { const cp = G.save.checkpoint; loadRoom(cp.room, cp.x !== undefined ? { x: cp.x, y: cp.y } : cp.at); }
  G.fade = 1;
}
function toTitle() { G.state = 'title'; G.players = []; G.room = null; Title.sub = null; Title.sel = 0; Input.releaseP2(); Audio2.play('title'); }
function addP2(dev) { addPlayer(dev); }
function addPlayer(dev) {
  const taken = G.players.filter(p => !p.remote).map(p => p.idx), n = [1, 2, 3].find(k => !taken.includes(k)); if (n === undefined) return;
  Input.assignP(n, dev);
  let c = null; try { c = JSON.parse(store.getItem('gloam_p' + (n + 1))); } catch (e) { }
  if (c) { const d = newSave(0); for (const k in d) if (c[k] === undefined) c[k] = d[k]; }
  const p1 = G.players[0];
  if (!c) { c = newSave(0); c.name = ['', 'Companion', 'Wayfinder', 'Lamplight'][n]; c.look = { pack: R.pick(Object.keys(PACKS)), cloak: R.int(0, 11), trim: R.int(0, 7), eye: R.int(0, 5), lantern: R.int(0, 3), light: R.int(0, 4) }; c.cls = 'wayfarer'; applyClass(c); c.skills = ['ember_bolt', 'swift']; autoEquip(c); c.familiars = ['moth']; c.activeFam = 'moth'; c.creationDone = {}; }
  if (c.level < p1.char.level) { c.statPts += (p1.char.level - c.level) * 2; c.level = p1.char.level; }
  ensureGear(c); // each player keeps their own armor bag
  G.pchars = G.pchars || {}; G.pchars[n] = c; const pn = new Player(n, c); pn.x = p1.x + [0, 14, -14, 28][n]; pn.y = p1.y; pn.hp = pn.maxHp(); attachFamiliar(pn);
  G.players.push(pn); G.players.sort((a, b) => (a.remote ? 9 : a.idx) - (b.remote ? 9 : b.idx)); G.mode = 'local';
  UI.openSplit(UI.locals().map(q => q === pn ? () => PANELS.create_hub() : null), { home: true, waitText: 'Player ' + (n + 1) + ' is making their character...' }); UI.banner('Player ' + (n + 1) + ' joined', 'Player ' + (n + 1) + ' is using ' + Input.devLabel(dev) + '. Enemies grow tougher with every wanderer.');
}
function removeP2() { removePlayer(Math.max(...UI.locals().map(p => p.idx))); }
function removePlayer(n) { if (!n) return; saveGame(); G.players = G.players.filter(p => p.idx !== n || p.remote); Input.releaseP(n); if (G.pchars) delete G.pchars[n]; if (UI.locals().length < 2) G.mode = 'solo'; UI.actor = null; }
// ---------- ending ----------
const ENDING = ['The Heart of the Gloam falls still.', 'One by one, the fallen lamplighters close their eyes and rest.', 'Far above, in twenty quiet places, lanterns steady and burn warm again.', 'In Lanternrest, Old Teodor sets a new wick in the shrine.', 'You walk back up through moss and tide, amber and ash,', 'and for the first time, nothing follows you.', '', '{TITLE}', '', 'Thank you for playing.'];
function drawEnding(ctx) {
  G.endT++; ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, G.vw, G.vh); titleLeaves(ctx, G.endT);
  const y0 = G.vh - G.endT * 0.4;
  ENDING.forEach((l, i) => drawText(ctx, l === '{TITLE}' ? GAME_TITLE : l === '{SUB}' ? GAME_SUB : l, G.vw / 2, Math.round(y0 + i * 18), l === '{TITLE}' ? '#ece2cc' : C_TXT, { align: 'center', scale: l === '{TITLE}' ? (textWidth(GAME_TITLE, 3) > G.vw - 20 ? 2 : 3) : 1, outline: OUTLINE }));
  drawText(ctx, 'Level ' + G.save.level + '  \u00B7  ' + G.save.deaths + ' falls  \u00B7  ' + Math.floor(G.save.playtime / 3600) + ' minutes', G.vw / 2, Math.round(y0 + ENDING.length * 18 + 20), C_DIM, { align: 'center' });
  if (G.endT > 60 && (Input.menu('confirm') && y0 + ENDING.length * 18 < G.vh / 2 || G.endT > 2400)) toTitle();
}
// ---------- main loop ----------
function tick() {
  Input.update();
  if (G.state === 'boot') Boot.update();
  else if (G.state === 'title') Title.update();
  else if (G.state === 'play') {
    const p2panel = UI.panel && UI.panel.joinWait;
    if (p2panel) { const d = Input.joinCandidate(); if (d && d !== 'k1') { UI.close(); addP2(d); } }
    else if (!UI.blocking()) {
      if (Input.clickIn(UI.pauseBtn)) { UI.actor = G.players.find(q => !q.remote); UI.open(PANELS.pause()); }
      else for (const p of G.players) if (!p.remote && (Input.pressed(p.idx, 'pause')) && !(typeof CoopInv !== 'undefined' && CoopInv.has(p))) { UI.actor = p; UI.open(PANELS.pause()); break; }
      for (const p of G.players) if (!p.remote && Input.pressed(p.idx, 'map') && !UI.panel) { UI.open(PANELS.map()); break; }
      for (const p of G.players) if (!p.remote && Input.pressed(p.idx, 'inventory') && !UI.panel) { if (UI.locals().length > 1 && G.mode === 'local' && typeof CoopInv !== 'undefined') { if (CoopInv.has(p)) CoopInv.remove(p); else CoopInv.add(p); continue; } UI.actor = p; const inv = PANELS.inventory({ own: true }); if (UI.locals().length > 1) inv.devs = Input.owner[p.idx]; UI.open(inv); break; } // RB / E: your own inventory (in local co-op it opens on your half of a split screen)
    }
    UI.update();
    if (G.state === 'play' && G.room) {
      const want = UI.panel && UI.panel.menu ? 'title' : G.bossActive ? (G.room.dIndex === 19 ? 'final' : 'boss') : (G.musicOverride || G.room.song);
      if (Audio2.ok && Audio2.songName !== want && G.frame % 10 === 0) Audio2.play(want);
      gameUpdate(); Net.tick();
    }
  }
  Input.endFrame(); G.frame++;
}
function render() {
  const ctx = buf.x; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (G.state === 'boot') Boot.draw(ctx);
  else if (G.state === 'title') Title.draw(ctx);
  else if (G.state === 'play') gameDraw(ctx);
  else if (G.state === 'ending') drawEnding(ctx);
  UI.draw(ctx);
  screenX.drawImage(buf.c, 0, 0, G.vw * G.scale, G.vh * G.scale);
}
let lastT = 0, acc = 0;
function frame(ts) {
  const dt = Math.min(0.1, (ts - lastT) / 1000 || 0); lastT = ts; acc += dt;
  let n = 0; while (acc >= 1 / 60 - 0.002 && n < 5) { tick(); acc -= 1 / 60; n++; } if (acc < -0.004) acc = -0.004;
  if (G.state === 'ending' && n) Input.update();
  render(); requestAnimationFrame(frame);
}
window.addEventListener('load', () => {
  screenC = document.getElementById('screen'); resize(); window.addEventListener('resize', resize);
  try { Object.assign(G.settings, JSON.parse(store.getItem('gloam_settings')) || {}); } catch (e) { }
  Input.init(); buildSlashes(); buildItems(); Audio2.unlock(); Audio2.play('title');
  document.title = 'Last of the Fallen';
  window.addEventListener('beforeunload', () => { if (G.state === 'play') saveGame(); });
  requestAnimationFrame(frame);
});
