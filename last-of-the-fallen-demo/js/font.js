// ===== Hand-built 5x7 pixel font, proportional, cached per colour =====
'use strict';
const FONT_RAW = {
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[28,18,17,17,17,18,28],
  E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],
  I:[14,4,4,4,4,4,14],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17],N:[17,17,25,21,19,17,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],
  Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],
  U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],
  Y:[17,17,17,10,4,4,4],Z:[31,1,2,4,8,16,31],
  a:[0,0,14,1,15,17,15],b:[16,16,22,25,17,17,30],c:[0,0,14,16,16,17,14],d:[1,1,13,19,17,17,15],
  e:[0,0,14,17,31,16,14],f:[6,9,8,28,8,8,8],g:[0,15,17,17,15,1,14],h:[16,16,22,25,17,17,17],
  i:[4,0,12,4,4,4,14],j:[2,0,6,2,2,18,12],k:[16,16,18,20,24,20,18],l:[12,4,4,4,4,4,14],
  m:[0,0,26,21,21,17,17],n:[0,0,22,25,17,17,17],o:[0,0,14,17,17,17,14],p:[0,0,30,17,30,16,16],
  q:[0,0,13,19,15,1,1],r:[0,0,22,25,16,16,16],s:[0,0,14,16,14,1,30],t:[8,8,28,8,8,9,6],
  u:[0,0,17,17,17,19,13],v:[0,0,17,17,17,10,4],w:[0,0,17,17,21,21,10],x:[0,0,17,10,4,10,17],
  y:[0,0,17,17,15,1,14],z:[0,0,31,2,4,8,31],
  '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[31,2,4,2,1,17,14],
  '4':[2,6,10,18,31,2,2],'5':[31,16,30,1,1,17,14],'6':[6,8,16,30,17,17,14],'7':[31,1,2,4,8,8,8],
  '8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,2,12],
  ' ':[0,0,0,0,0,0,0],'.':[0,0,0,0,0,12,12],',':[0,0,0,0,12,4,8],'!':[4,4,4,4,4,0,4],'?':[14,17,1,2,4,0,4],
  ':':[0,12,12,0,12,12,0],';':[0,12,12,0,12,4,8],"'":[4,4,8,0,0,0,0],'"':[10,10,0,0,0,0,0],'-':[0,0,0,31,0,0,0],
  '+':[0,4,4,31,4,4,0],'/':[0,1,2,4,8,16,0],'(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8],'%':[24,25,2,4,8,19,3],
  '<':[2,4,8,16,8,4,2],'>':[8,4,2,1,2,4,8],'=':[0,0,31,0,31,0,0],'*':[0,4,21,14,21,4,0],'#':[10,10,31,10,31,10,10],
  '[':[14,8,8,8,8,8,14],']':[14,2,2,2,2,2,14],'_':[0,0,0,0,0,0,31],'&':[12,18,20,8,21,18,13],'~':[0,0,8,21,2,0,0],
  '\u2190':[0,4,8,31,8,4,0],'\u2192':[0,4,2,31,2,4,0],'\u2191':[4,14,21,4,4,4,0],'\u2193':[0,4,4,4,21,14,4],
  '\u25C6':[0,4,14,31,14,4,0],'\u2665':[0,10,31,31,14,4,0],'\u2605':[4,4,31,14,10,17,0],'\u2606':[4,4,27,10,10,17,0],'\u25CF':[0,14,31,31,31,14,0],
  '\u2610':[31,17,17,17,17,17,31],'\u2611':[31,17,19,27,21,17,31],'\u00B7':[0,0,0,4,0,0,0],'\u2026':[0,0,0,0,0,0,21]
};
const FONT = {}; // char -> {rows, w}
(function buildFont() {
  for (const ch in FONT_RAW) {
    const rows = FONT_RAW[ch]; let minC = 5, maxC = -1;
    for (const r of rows) for (let c = 0; c < 5; c++) if (r & (16 >> c)) { minC = Math.min(minC, c); maxC = Math.max(maxC, c); }
    if (maxC < 0) FONT[ch] = { rows, x0: 0, w: 3 };
    else FONT[ch] = { rows, x0: ch === '1' || ch === 'l' || ch === 'i' || ch === 'j' ? Math.min(minC, 1) : minC, w: maxC - (ch === '1' || ch === 'l' || ch === 'i' || ch === 'j' ? Math.min(minC, 1) : minC) + 1 };
  }
})();
const GLYPH_ORDER = Object.keys(FONT);
const fontCache = new Map();
function fontAtlas(color) {
  let a = fontCache.get(color); if (a) return a;
  const { c, x } = makeCanvas(GLYPH_ORDER.length * 6, 7);
  x.fillStyle = color;
  GLYPH_ORDER.forEach((ch, i) => {
    const g = FONT[ch];
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) if (g.rows[r] & (16 >> col)) x.fillRect(i * 6 + col, r, 1, 1);
  });
  a = { c, idx: Object.fromEntries(GLYPH_ORDER.map((ch, i) => [ch, i])) };
  fontCache.set(color, a); return a;
}
function glyph(ch) { return FONT[ch] || FONT[ch.toUpperCase()] || FONT['?']; }
function textWidth(str, scale = 1) {
  let w = 0; for (const ch of String(str)) w += glyph(ch).w + 1;
  return Math.max(0, w - 1) * scale;
}
// draw text. opts: {scale, align:'left'|'center'|'right', shadow:color, outline:color, alpha}
function drawText(ctx, str, x, y, color = '#e8e2d0', opts = {}) {
  str = String(str); const s = opts.scale || 1;
  const w = textWidth(str, s);
  let px = Math.round(opts.align === 'center' ? x - w / 2 : opts.align === 'right' ? x - w : x); y = Math.round(y);
  if (opts.outline) {
    const o = opts.outline;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) drawText(ctx, str, px + dx * Math.max(1, s >> 1), y + dy * Math.max(1, s >> 1), o, { scale: s, alpha: opts.alpha });
  } else if (opts.shadow) drawText(ctx, str, px + s, y + s, opts.shadow, { scale: s, alpha: opts.alpha });
  const a = fontAtlas(color);
  const prevA = ctx.globalAlpha; if (opts.alpha !== undefined) ctx.globalAlpha = prevA * opts.alpha;
  for (const ch of str) {
    const g = glyph(ch); const i = a.idx[FONT[ch] ? ch : FONT[ch.toUpperCase()] ? ch.toUpperCase() : '?'];
    ctx.drawImage(a.c, i * 6 + g.x0, 0, g.w, 7, px, y, g.w * s, 7 * s);
    px += (g.w + 1) * s;
  }
  ctx.globalAlpha = prevA;
  return w;
}
function wrapText(str, maxW, scale = 1) {
  const out = [];
  for (const para of String(str).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const t = line ? line + ' ' + word : word;
      if (textWidth(t, scale) > maxW && line) { out.push(line); line = word; } else line = t;
    }
    out.push(line);
  }
  return out;
}
