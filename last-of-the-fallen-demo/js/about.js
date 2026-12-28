// ===== "About the Studio" on the main menu: a page about Thirsty Bear Studios =====
'use strict';

// The paragraph lives in about.txt, next to index.html. Open it in Notepad, change it, save it,
// and the About screen shows whatever it says the next time the game starts. An empty line starts a new paragraph.
// If the file cannot be read for some reason, this copy is shown instead.
const ABOUT_FALLBACK = 'Thirsty Bear Studios is a small independent game studio. Thank you for playing Last of the Fallen.';
const ABOUT_LABEL = 'About the Studio';
const ABOUT_SITE = 'https://thirstybearstudios.com';
const aboutVisit = () => { try { window.open(ABOUT_SITE, '_blank', 'noopener'); } catch (e) { } };
let ABOUT_TEXT = ABOUT_FALLBACK;
fetch('about.txt?' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : null).then(t => { if (t && t.trim()) ABOUT_TEXT = aboutClean(t); }).catch(() => { });
const aboutText = () => ABOUT_TEXT;
const aboutClean = s => String(s).replace(/^\uFEFF/, '').replace(/[\u2018\u2019]/g, '\'').replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/\r/g, '');

// on the main menu, between Settings and How to Play
{ const it = Title.items; Title.items = function () { const a = it.apply(this, arguments), i = a.indexOf('How to Play'); a.splice(i < 0 ? a.length : i, 0, ABOUT_LABEL); return a; }; }
{ const up = Title.update; Title.update = function () {
  if (!UI.panel && !UI.talkBox && !this.sub && Input.menu('confirm')) { const a = this.items(); if (a[Math.min(this.sel, a.length - 1)] === ABOUT_LABEL) { this.t++; Audio2.fx('select'); UI.open(PANELS.about()); return; } }
  return up.apply(this, arguments);
}; }

PANELS.about = function () {
  const pn = { full: true, scroll: 0, rects: [], sel: 1,
    handle() {
      if (Input.menu('up')) this.scroll = Math.max(0, this.scroll - 1); if (Input.menu('down')) this.scroll = Math.min(this.maxScroll || 0, this.scroll + 1);
      let hit = -1; if (Input.click) this.rects.forEach((r, i) => { if (Input.clickIn(r)) hit = i; });
      if (Input.menu('back')) { UI.close(); Audio2.fx('menu'); return true; }
      if (Input.menu('left') || Input.menu('right')) { this.sel = 1 - this.sel; Audio2.fx('menu'); }
      if (hit >= 0) this.sel = hit;
      if (Input.menu('confirm') || hit >= 0) { Audio2.fx('select'); if (this.sel === 1) { aboutVisit(); this.visitT = 150; } else UI.close(); }
      return true;
    },
    draw(ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, G.vw, G.vh);
      const W = Math.min(440, G.vw - 16), H = Math.min(260, G.vh - 20), x = Math.round((G.vw - W) / 2), y = Math.round((G.vh - H) / 2);
      drawFrame(ctx, x, y, W, H, 0.95);
      const bear = bearLogo(), word = studioWordmark(); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bear, x + 12, y + 10, 32, 32); ctx.drawImage(word, x + 52, y + 10, 142, 32);
      ctx.fillStyle = '#5a4a34'; ctx.fillRect(x + 10, y + 48, W - 20, 1);
      const lines = []; aboutText().split('\n').forEach(par => { if (!par.trim()) { if (lines.length && lines[lines.length - 1] !== '') lines.push(''); return; } lines.push(...wrapText(par.trim(), W - 32)); });
      const rows = Math.floor((H - 96) / 10); this.maxScroll = Math.max(0, lines.length - rows); this.scroll = Math.min(this.scroll, this.maxScroll);
      lines.slice(this.scroll, this.scroll + rows).forEach((l, i) => drawText(ctx, l, x + 16, y + 58 + i * 10, C_TXT));
      if (this.maxScroll) drawText(ctx, this.scroll < this.maxScroll ? 'Down: more' : 'Up: back to the top', x + W - 14, y + H - 34, C_DIM, { align: 'right' });
      if (this.visitT > 0) { this.visitT--; drawText(ctx, 'Opening the website in your browser...', x + 16, y + H - 34, '#ffe8a0'); }
      this.rects = [];
      ['Back', 'Visit thirstybearstudios.com'].forEach((t, i) => { const ws = ['Back', 'Visit thirstybearstudios.com'].map(q => textWidth(q) + 16), bw = ws[i], bx = Math.round(x + W / 2 - (ws[0] + 8 + ws[1]) / 2 + (i ? ws[0] + 8 : 0)), by = y + H - 22, on = this.sel === i;
        ctx.fillStyle = on ? 'rgba(255,232,160,0.18)' : 'rgba(0,0,0,0.3)'; ctx.fillRect(bx, by, bw, 14); ctx.fillStyle = on ? '#ffe8a0' : '#5a4a34'; ctx.fillRect(bx, by, bw, 1); ctx.fillRect(bx, by + 13, bw, 1);
        drawText(ctx, t, bx + bw / 2, by + 4, on ? '#fff4d8' : C_TXT, { align: 'center' }); this.rects.push({ x: bx, y: by, w: bw, h: 14 }); });
    } };
  return pn;
};

