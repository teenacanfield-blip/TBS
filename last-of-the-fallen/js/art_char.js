// ===== Pixel-grid drawing + the customizable wanderer (player) renderer =====
'use strict';
class PG {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : null; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  ell(cx, cy, rx, ry, c, fn) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / (rx + 0.35), dy = (y - cy) / (ry + 0.35);
      if (dx * dx + dy * dy <= 1) this.set(x, y, fn ? fn(x, y, dx, dy) : c);
    }
  }
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (let n = 0; n < 200; n++) { this.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  poly(pts, c, fn) {
    let minY = 1e9, maxY = -1e9; for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const xs = []; const yc = y + 0.5;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.set(x, y, fn ? fn(x, y) : c);
    }
  }
  outline(col, diag) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y)) continue;
      const n = this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1) || (diag && (this.get(x - 1, y - 1) || this.get(x + 1, y - 1) || this.get(x - 1, y + 1) || this.get(x + 1, y + 1)));
      if (n && n !== col) add.push(x, y);
    }
    for (let i = 0; i < add.length; i += 2) this.set(add[i], add[i + 1], col);
    return this;
  }
  // tint all pixels (for hit flash, silhouettes)
  map(fn) { for (let i = 0; i < this.d.length; i++) if (this.d[i]) this.d[i] = fn(this.d[i], i % this.w, (i / this.w) | 0); return this; }
  toCanvas() {
    const { c, x } = makeCanvas(this.w, this.h); const img = x.createImageData(this.w, this.h); const cache = {};
    for (let i = 0; i < this.d.length; i++) { const col = this.d[i]; if (!col) continue; const rgb = cache[col] || (cache[col] = hexToRgb(col)); img.data[i * 4] = rgb[0]; img.data[i * 4 + 1] = rgb[1]; img.data[i * 4 + 2] = rgb[2]; img.data[i * 4 + 3] = 255; }
    x.putImageData(img, 0, 0); return c;
  }
}
const OUTLINE = '#0b0a10';
function whiteFlash(canvas) {
  const { c, x } = makeCanvas(canvas.width, canvas.height); x.drawImage(canvas, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff8e8'; x.fillRect(0, 0, c.width, c.height); return c;
}

// ---------- the wanderer ----------
const PLAYER_ANIMS = { idle: 6, run: 8, jump: 2, fall: 3, wall: 1, dash: 2, atk: 3, atkUp: 3, atkDown: 3, hurt: 1, focus: 2, cast: 2, land: 1, sit: 1 };
// lift: how far the hem rises (cloth billowing up); flare: how far it spreads sideways
function poseFor(anim, f) {
  const p = { b: 0, legA: [0, 0], legB: [0, 0], fl: 2, staff: 'hold', lantern: 'back', sq: 0, blink: false, lean: 0, lift: 0, flare: 0, wave: 0 };
  switch (anim) {
    case 'idle': p.b = [0, 0, 1, 1, 1, 0][f]; p.fl = [1, 2, 2, 1, 1, 1][f]; p.blink = f === 5; p.wave = f >> 1; p.breath = [0, 0, 1, 1, 1, 0][f]; break;
    case 'run': { // 8-frame stride: each foot plants, pushes back, then swings forward lifted
      const ph = f / 8 * Math.PI * 2, foot = q => [Math.round(Math.cos(q) * 3.6), -Math.round(Math.max(0, -Math.sin(q)) * 3)];
      p.legA = foot(ph); p.legB = foot(ph + Math.PI); p.b = Math.abs(Math.cos(ph)) > 0.7 ? 1 : 0; p.fl = 4 + (f % 4 < 2 ? 0 : 1); p.lean = 1; p.lift = Math.abs(Math.cos(ph)) > 0.7 ? 0 : 1; p.flare = f % 2; p.wave = f; p.armSwing = Math.round(Math.cos(ph) * 1.5); break; }
    case 'jump': if (f === 0) { p.sq = -2; p.legA = [1, -3]; p.legB = [-1, -2]; p.fl = 0; p.lift = -1; p.flare = -1; } else { p.sq = -1; p.legA = [1, -2]; p.legB = [-1, -1]; p.fl = 1; p.lift = 1; p.flare = 1; } break;
    case 'fall': p.legA = [1, 0]; p.legB = [-1, 1]; p.fl = -2 - (f % 2); p.lift = [2, 4, 3][f]; p.flare = [1, 3, 2][f]; p.wave = f; break;
    case 'land': p.sq = 2; p.fl = 1; p.lift = -1; p.flare = 3; p.legA = [1, 0]; p.legB = [-2, 0]; break;
    case 'wall': p.legA = [-1, -2]; p.legB = [1, 0]; p.fl = 0; p.staff = 'hold'; p.lift = 2; p.wave = 1; break;
    case 'dash': p.legA = [-3, -1]; p.legB = [-5, -2]; p.fl = 8 + f; p.lean = 2; p.staff = 'back'; p.lift = 2; p.wave = f; break;
    case 'atk': p.staff = f === 0 ? 'raise' : 'fwd'; p.legA = [2, 0]; p.legB = [-2, 0]; p.fl = 3; p.lean = f === 1 ? 1 : 0; p.flare = f === 1 ? 1 : 0; break;
    case 'atkUp': p.staff = f === 0 ? 'hold' : 'up'; p.fl = 2; p.b = -1; break;
    case 'atkDown': p.staff = f === 0 ? 'hold' : 'down'; p.legA = [1, -2]; p.legB = [-1, -2]; p.fl = -1; p.lift = 3; p.flare = 2; break;
    case 'hurt': p.lean = -2; p.legA = [-1, -1]; p.legB = [2, 0]; p.fl = 6; p.blink = true; p.lift = 2; p.flare = 1; break;
    case 'focus': p.lantern = 'raise'; p.b = f ? 0 : -1; p.fl = 1 + f; p.blink = true; break;
    case 'cast': p.lantern = 'fwd'; p.staff = 'back'; p.fl = 3; break;
    case 'sit': p.b = 4; p.legA = [3, -1]; p.legB = [4, -1]; p.fl = 0; p.blink = true; break;
  }
  return p;
}
// worn armor shows on the wanderer. look.arm is like 'hp3.bl1.lc0.fp2': slot (head, body, legs, feet), weight (cloth, leather, plate), rarity
function armPal(t, r) {
  const acc = typeof RARITY !== 'undefined' && RARITY[r] ? RARITY[r].col : '#d2cbbb';
  if (t === 'plate') return { t, r, acc, b: '#8a909c', d: '#4e5460', l: '#c4cad4', h: '#f4f6fa' };
  if (t === 'leather') return { t, r, acc, b: '#7a5232', d: '#4a301c', l: '#a87a4a', h: '#d0a070' };
  const c = mix('#8a8070', acc, r ? 0.45 : 0.12); return { t, r, acc, b: c, d: shade(c, -0.35), l: shade(c, 0.22), h: shade(c, 0.4) };
}
function parseArm(s) { const o = {}; if (!s) return o; for (const p of String(s).split('.')) { const sl = { h: 'head', b: 'body', l: 'legs', f: 'feet' }[p[0]], t = { c: 'cloth', l: 'leather', p: 'plate' }[p[1]]; if (sl && t) o[sl] = armPal(t, Math.max(0, Math.min(4, +p.slice(2) || 0))); } return o; }
function drawWanderer(look, anim, f) {
  const g = new PG(36, 36), cx = 18, gy = 33; // facing right
  const P = poseFor(anim, f);
  const cloak = CLOAK_COLORS[look.cloak] || CLOAK_COLORS[0], cDk = shade(cloak, -0.35), cLt = shade(cloak, 0.22);
  const trim = TRIM_COLORS[look.trim] || TRIM_COLORS[0], eye = EYE_COLORS[look.eye] || EYE_COLORS[0];
  const face = '#120f18', boot = '#4a3428', bootLt = '#7e5c44';
  const wood = '#6b4a2e', woodLt = '#a47a4c', metal = '#4a4440', metalLt = '#9a8a6a', glow = LIGHT_COLORS[look.light] || LIGHT_COLORS[0];
  const pack = look.pack || 'wanderer', AR = parseArm(look.arm);
  const b = P.b + Math.max(0, P.sq), sq = P.sq; // squash moves head down
  const top = gy - 17 + b - (sq < 0 ? -sq : 0) + (sq > 0 ? 0 : 0);
  const shoulderY = gy - 13 + b + (sq > 0 ? 1 : 0), hemY = gy - 3;
  const L = P.lean;
  // --- staff behind body when 'back'
  // the staff shows how strong it is: look.wpn is 't<0-3>b<0-3>', t from whetstone tempering, b from the Blade branch
  const WT = +((look.wpn || '').match(/t(\d)/) || [0, 0])[1] || 0, WB = +((look.wpn || '').match(/b(\d)/) || [0, 0])[1] || 0;
  const staffGeom = () => { const sx = cx + 5 + L, sy = shoulderY + 4; // the tip, which way the staff points, and how long the shaft is
    switch (P.staff) {
      case 'hold': return [sx + 1, shoulderY - 9, 0, -1, gy - shoulderY + 9];
      case 'raise': return [sx - 8, shoulderY - 10, -5 / Math.hypot(5, sy - shoulderY + 10), -(sy - shoulderY + 10) / Math.hypot(5, sy - shoulderY + 10), Math.hypot(5, sy - shoulderY + 10)];
      case 'fwd': return [sx + 13, sy, 1, 0, 14];
      case 'up': return [sx, shoulderY - 16, 0, -1, sy - shoulderY + 16];
      case 'down': return [sx - 1, gy + 1, 0, 1, gy - shoulderY - 1];
      case 'back': return [cx + 2, shoulderY - 2, 11 / Math.hypot(11, 8), -8 / Math.hypot(11, 8), 13];
    } return null; };
  const decorStaff = () => { const G0 = staffGeom(); if (!G0 || (!WT && !WB)) return; let [tx, ty, dx, dy, len] = G0; const nx = -dy, ny = dx;
    { const inside = (x, y) => x >= 0 && y >= 0 && x <= 35 && y <= 35; let n = 0; while (!inside(Math.round(tx), Math.round(ty)) && n++ < 20) { tx -= dx; ty -= dy; len--; } // keep it on the sprite: slide back along the shaft
      const need = WB ? (WT >= 3 ? 3 : 1) + [0, 3, 5, 8][WB] : 2; let room = 0; while (room < need && inside(Math.round(tx + dx * (room + 1)), Math.round(ty + dy * (room + 1)))) room++;
      if (room < need) { tx -= dx * (need - room); ty -= dy * (need - room); len -= need - room; } }
    const at = (k, s, c) => g.set(Math.round(tx - dx * k + nx * s), Math.round(ty - dy * k + ny * s), c);
    const band = WT >= 3 ? ['#b08a3a', '#f0d080'] : ['#4a4a52', '#9a9aa4'];
    if (WT >= 1) for (const k of WT >= 2 ? [3, 7, Math.round(len * 0.6)] : [4, Math.round(len * 0.55)]) if (k < len) { at(k, -1, band[0]); at(k, 0, band[1]); at(k, 1, band[0]); } // bands around the shaft
    if (WT >= 2) { at(0, 0, '#c8ccd4'); at(1, 0, '#8a8e98'); at(0, 1, '#5a5e68'); } // an iron-capped head
    if (WT >= 3) { const gx = tx + dx * 1.5, gy2 = ty + dy * 1.5; for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]]) g.set(Math.round(gx + ox), Math.round(gy2 + oy), (ox + oy) <= -1 ? shade(glow, 0.45) : ox + oy >= 2 ? shade(glow, -0.25) : glow); g.set(Math.round(gx), Math.round(gy2), '#ffffff'); } // a crystal that burns with your lantern's light
    if (WB >= 1) { // a blade fixed past the tip: a spike, then a leaf blade, then a long ember-edged glaive
      const BL = [0, 3, 5, 8][WB], base = WT >= 3 ? 3 : 1, steel = ['#8a8e98', '#c8ccd4', '#f4f6fa'];
      for (let k = 0; k < BL; k++) { const w = WB === 1 ? 0 : Math.max(0, Math.round((1 - k / BL) * (WB === 3 ? 1.6 : 1.2))); const px = tx + dx * (base + k), py = ty + dy * (base + k);
        for (let s = -w; s <= w; s++) g.set(Math.round(px + nx * s), Math.round(py + ny * s), s < 0 ? steel[0] : s > 0 ? steel[2] : steel[1]);
        if (WB === 3 && k < BL - 1) g.set(Math.round(px + nx * (w + 1)), Math.round(py + ny * (w + 1)), k % 2 ? '#ff9a70' : '#ffd0a0'); }
      g.set(Math.round(tx + dx * (base + BL)), Math.round(ty + dy * (base + BL)), WB === 3 ? '#fff0d8' : steel[2]);
      for (const s of [-2, 2]) g.set(Math.round(tx + dx * base + nx * s), Math.round(ty + dy * base + ny * s), '#4a4a52'); // a little crossguard where it meets the wood
    }
  };
  const drawStaff = () => { drawStaff0(); decorStaff(); };
  const drawStaff0 = () => {
    const sx = cx + 5 + L, sy = shoulderY + 4;
    if (P.staff === 'hold') { g.line(sx + 1, shoulderY - 9, sx + 1, gy, wood); g.line(sx + 2, shoulderY - 9, sx + 2, shoulderY - 6, woodLt); g.set(sx + 2, shoulderY - 10, wood); g.set(sx + 3, shoulderY - 10, wood); g.set(sx + 4, shoulderY - 9, wood); g.set(sx + 4, shoulderY - 8, woodLt); }
    else if (P.staff === 'raise') { g.line(sx - 3, sy, sx - 8, shoulderY - 10, wood); g.set(sx - 9, shoulderY - 11, woodLt); }
    else if (P.staff === 'fwd') { g.line(sx - 1, sy, sx + 13, sy, wood); g.line(sx + 2, sy - 1, sx + 12, sy - 1, woodLt); g.set(sx + 14, sy - 1, wood); g.set(sx + 14, sy - 2, woodLt); }
    else if (P.staff === 'up') { g.line(sx, sy, sx, shoulderY - 16, wood); g.line(sx + 1, sy - 2, sx + 1, shoulderY - 15, woodLt); }
    else if (P.staff === 'down') { g.line(sx - 1, shoulderY + 2, sx - 1, gy + 2, wood); g.line(sx, shoulderY + 3, sx, gy + 1, woodLt); }
    else if (P.staff === 'back') { g.line(cx - 9, shoulderY + 6, cx + 2, shoulderY - 2, wood); }
  };
  const drawLantern = () => {
    let lx, ly;
    [lx, ly] = lanternAt();
    const st = LANTERN_STYLES[look.lantern] || 'round', iron = '#2e2a2c', ironLt = '#6e6668', core = '#fff6d8', gl = glow, glL = shade(glow, 0.35), glD = shade(glow, -0.25);
    g.set(lx, ly - 5, ironLt); g.set(lx, ly - 4, iron); // the bail it hangs from
    if (st === 'round') { g.rect(lx - 1, ly - 3, 3, 1, ironLt); g.ell(lx, ly, 2, 2, gl); g.set(lx - 1, ly - 1, glL); g.set(lx, ly, core); g.set(lx + 1, ly + 1, glD); g.set(lx - 2, ly, iron); g.set(lx + 2, ly, iron); g.rect(lx - 1, ly + 3, 3, 1, iron); } // a glass globe in an iron cage
    else if (st === 'square') { g.rect(lx - 1, ly - 4, 3, 1, ironLt); g.rect(lx - 2, ly - 3, 5, 1, iron); g.rect(lx - 2, ly - 2, 5, 5, gl); g.rect(lx - 1, ly - 2, 3, 2, glL); g.set(lx, ly, core); g.set(lx, ly - 1, core); g.rect(lx - 2, ly - 2, 1, 5, iron); g.rect(lx + 2, ly - 2, 1, 5, iron); g.rect(lx - 2, ly + 3, 5, 1, iron); } // a four-paned carriage lantern
    else if (st === 'pierced') { g.set(lx, ly - 3, ironLt); g.rect(lx - 1, ly - 2, 3, 1, '#8a8078'); g.rect(lx - 2, ly - 1, 5, 5, '#5e564e'); g.rect(lx - 2, ly - 1, 1, 5, '#7a7068'); for (let j = 0; j < 5; j++) for (let i = -1; i <= 1; i++) if ((i + j) % 2 === 0) g.set(lx + i, ly - 1 + j, j === 2 && i === 0 ? core : gl); g.rect(lx - 2, ly + 4, 5, 1, iron); } // a tin lantern pierced with little holes
    else { g.rect(lx - 2, ly + 2, 5, 1, iron); g.set(lx + 3, ly + 1, iron); g.set(lx + 3, ly, iron); g.rect(lx - 1, ly - 3, 3, 5, mix(gl, '#c8d8e0', 0.55)); g.rect(lx, ly, 1, 2, '#e8dcc0'); g.set(lx, ly - 1, core); g.set(lx, ly - 2, gl); g.rect(lx - 1, ly - 4, 3, 1, ironLt); } // a candle inside a glass chimney
    return [lx, ly];
  };
  const lanternAt = () => { if (P.lantern === 'raise') return [cx + 5, shoulderY - 8]; if (P.lantern === 'fwd') return [cx + 8, shoulderY + 1]; return [cx - 8 - Math.min(3, Math.max(0, P.fl - 3)) + (P.armSwing || 0), shoulderY + 6]; };
  const sleeve = cDk, glove = '#3a2c26', gloveLt = '#6a5240';
  { const [lx, ly] = lanternAt(); if (P.lantern === 'back') { g.line(cx - 2, shoulderY + 1, lx + 1, ly - 5, sleeve); g.line(cx - 2, shoulderY + 2, lx, ly - 5, sleeve); g.set(lx, ly - 5, glove); g.set(lx + 1, ly - 5, gloveLt); } }
  if (P.staff === 'back') drawStaff();
  // --- legs: trousers and boots, clearly visible below the cloth
  const pants = '#4c4260', pantsLt = '#74688e', pantsDk = '#302a40';
  const sitting = anim === 'sit';
  const leg = (hx, foot, back) => {
    const hy = gy - 9 + Math.max(0, P.b), fx = hx + foot[0] * (sitting ? 1.4 : 1), fy = gy - 1 + foot[1];
    const L1 = 4, L2 = 4.2; let dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy) || 1; const dd = Math.min(d, L1 + L2 - 0.05);
    const a = Math.atan2(dy, dx), k = Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1)), kx = hx + Math.cos(a - k) * L1, ky = hy + Math.sin(a - k) * L1;
    const ax = hx + dx / d * dd, ay = hy + dy / d * dd;
    let pc = back ? pantsDk : pants, pl = back ? pants : pantsLt, bc = back ? shade(boot, -0.25) : boot, bl = back ? boot : bootLt;
    const LA = AR.legs, FA = AR.feet;
    if (LA) { pc = back ? LA.d : LA.b; pl = back ? LA.b : LA.l; }
    if (FA) { bc = back ? FA.d : FA.b; bl = back ? FA.b : FA.l; }
    g.line(hx, hy, kx, ky, pc); g.line(hx + 1, hy, kx + 1, ky, pc); g.line(kx, ky, ax, ay - 1, pc); g.line(kx + 1, ky, ax + 1, ay - 1, pc);
    g.set(Math.round(kx) + 1, Math.round(ky), pl); g.line(hx + 1, hy, kx + 1, ky - 1, pl); // knee and thigh catch the light
    const tx = Math.round(ax), ty = Math.round(ay), lifted = foot[1] < -1 && foot[0] < 0;
    if (lifted) { g.rect(tx, ty - 1, 2, 2, bc); g.set(tx + 1, ty + 1, bc); g.set(tx, ty - 1, bl); } // toe hangs down mid-swing
    else { g.rect(tx, ty - 1, 3, 1, bc); g.rect(tx, ty, 4, 1, shade(bc, -0.3)); g.set(tx, ty - 1, bl); g.set(tx + 1, ty - 1, bl); g.set(tx + 3, ty, bc); }
    if (FA) { // a cuff above the foot: steel, a buckled boot top, or wrapped cloth
      g.rect(tx, ty - 2, 3, 1, FA.t === 'plate' ? (back ? FA.b : FA.l) : bc);
      if (FA.t === 'plate') { g.set(tx + 2, ty - 1, back ? FA.b : FA.h); if (!back && FA.r >= 2) g.set(tx + 1, ty - 2, FA.acc); }
      else if (FA.t === 'leather') g.set(tx + 1, ty - 2, back ? FA.d : FA.r ? FA.acc : '#c8a860');
      else g.set(tx + 1, ty - 2, back ? FA.b : FA.h);
    }
    if (LA) { const kx0 = Math.round(kx), ky0 = Math.round(ky);
      if (LA.t === 'plate') { g.set(kx0, ky0, back ? LA.b : LA.l); g.set(kx0 + 1, ky0, back ? LA.l : LA.h); g.set(kx0 + 1, ky0 - 1, back ? LA.b : (LA.r >= 2 ? LA.acc : LA.l)); } // a bright knee cop
      else if (LA.t === 'leather') { g.set(kx0 + 1, ky0, back ? LA.d : LA.d); g.set(kx0 + 1, ky0 + 1, back ? LA.b : (LA.r ? LA.acc : LA.h)); } // a strapped knee pad
      else for (let s = 0.25; s < 1; s += 0.35) g.set(Math.round(kx + (ax - kx) * s) + 1, Math.round(ky + (ay - 1 - ky) * s), back ? LA.d : LA.h); // wrappings
    }
  };
  leg(cx - 3, P.legB, true);
  leg(cx + 1, P.legA, false);
  // --- body / cloak by pack. H = hem line (rises with lift), F = how far the cloth flares
  const fl = P.fl, F = P.flare, H = gy - 7 + Math.max(0, P.sq) - P.lift;
  const jag = k => ((k + P.wave) % 2 ? -1 : 0);
  const shadeBody = (x, y) => x < cx - 2 + L ? cDk : x > cx + 3 + L ? cLt : cloak;
  if (pack === 'mystic') {
    const RH = H + 2;
    const pts = [[cx + 4 + L, shoulderY], [cx + 7 + L + F, RH]];
    for (let x = cx + 6 + L + F, k = 0; x > cx - 6 - fl - F; x -= 2, k++) pts.push([x, RH + jag(k)]);
    pts.push([cx - 6 - fl - F, RH + (fl > 4 ? -2 : 0)], [cx - 3, shoulderY]);
    g.poly(pts, cloak, shadeBody);
    for (let x = cx - 5 - fl - F; x < cx + 7 + F; x += 2) g.set(x, RH - 1, cDk);
    g.line(cx - 3, shoulderY + 1, cx - 7 - fl, shoulderY + 3 + Math.round(fl / 3) - P.lift, trim); g.line(cx - 3, shoulderY + 2, cx - 8 - fl, shoulderY + 5 + Math.round(fl / 3) - P.lift, shade(trim, -0.3));
  } else if (pack === 'knight') {
    g.poly([[cx + 4 + L, shoulderY], [cx + 5 + L + F, H], [cx - 4 - F, H], [cx - 3, shoulderY]], cloak, shadeBody);
    g.rect(cx - 3, shoulderY + 6, 8, 1, trim); g.rect(cx, shoulderY + 1, 2, Math.max(3, H - shoulderY - 2), trim);
    g.ell(cx - 5, shoulderY + 4, 3, 4, '#5a5f6a', (x, y, dx) => dx < 0 ? '#3a3e48' : '#7a808c'); g.set(cx - 5, shoulderY + 4, trim);
  } else if (pack === 'ranger') {
    g.poly([[cx + 4 + L, shoulderY + 2], [cx + 5 + L + F, H], [cx - 3 - F, H], [cx - 3, shoulderY + 2]], '#5a4a36', (x) => x < cx ? '#46382a' : '#6e5a42');
    g.poly([[cx + 3 + L, shoulderY], [cx - 1, shoulderY + 7 - Math.max(0, P.lift - 1)], [cx - 6 - fl - F, shoulderY + 8 - (fl > 4 ? 2 : 0) - P.lift], [cx - 3, shoulderY]], cloak, shadeBody);
    g.rect(cx - 6, shoulderY - 2, 2, 7, '#5a3a22'); g.set(cx - 6, shoulderY - 3, trim); g.set(cx - 5, shoulderY - 4, trim);
  } else if (pack === 'pilgrim') {
    const PH = H - 1;
    g.poly([[cx + 1 + L, shoulderY - 1], [cx + 7 + L + F, PH], [cx - 6 - Math.round(fl / 2) - F, PH], [cx, shoulderY - 1]], cloak, shadeBody);
    for (let x = cx - 6 - F; x < cx + 7 + F; x++) { g.set(x, PH - 2, trim); if ((x + P.wave) % 2) g.set(x, PH, shade(trim, -0.2)); }
  } else if (pack === 'tinker') {
    g.poly([[cx + 4 + L, shoulderY], [cx + 6 + L + F, H], [cx - 4 - Math.round(fl / 2) - F, H], [cx - 3, shoulderY]], cloak, shadeBody);
    g.line(cx - 3, shoulderY, cx + 4, H - 3, '#6a4a2a'); g.rect(cx + 3 + L, H - 5, 4, 3, '#7a5a34'); g.set(cx + 4 + L, H - 4, trim);
    g.rect(cx - 1, shoulderY + 3, 1, 1, trim); g.rect(cx - 1, shoulderY + 6, 1, 1, trim);
  } else if (pack === 'moth') {
    const pts = [[cx + 4 + L, shoulderY + 1], [cx + 6 + L + F, H]];
    for (let x = cx + 5 + L + F, k = 0; x > cx - 5 - Math.round(fl / 2) - F; x -= 2, k++) pts.push([x, H + jag(k)]);
    pts.push([cx - 5 - Math.round(fl / 2) - F, H], [cx - 3, shoulderY + 1]);
    g.poly(pts, cloak, shadeBody);
    g.ell(cx + L * 0.5, shoulderY + 1, 6, 3, '#e8e0d0', (x, y, dx, dy) => dy > 0.3 ? '#c8bca8' : ((x + y) % 3 === 0 ? '#fff8f0' : '#e8e0d0'));
  } else if (pack === 'royal') {
    const back = cx - 6 - fl - F, tail = fl > 4 ? 2 : 0;
    g.poly([[cx + 4 + L, shoulderY], [cx + 6 + L + F, H], [back, H - tail], [cx - 3, shoulderY]], cloak, shadeBody);
    for (let x = back; x <= cx + 6 + F; x++) g.set(x, H - (x < cx - 6 ? tail : 0), ((x + P.wave) % 2) ? '#f0ece0' : '#c8c0b0');
    g.rect(cx - 3, shoulderY, 8, 2, '#f0ece0'); g.set(cx - 1, shoulderY + 1, '#2a2a30'); g.set(cx + 2, shoulderY, '#2a2a30');
  } else { // wanderer
    const pts = [[cx + 4 + L, shoulderY], [cx + 6 + L + F, H]];
    for (let x = cx + 5 + L + F, k = 0; x > cx - 6 - fl - F; x -= 2, k++) pts.push([x, H + jag(k) - (x < cx - 5 ? Math.min(3, Math.round((cx - 5 - x) / 2)) : 0)]);
    pts.push([cx - 6 - fl - F, H - 2 - Math.round(fl / 3)], [cx - 3, shoulderY]);
    g.poly(pts, cloak, shadeBody);
    g.line(cx + 4 + L, shoulderY + 1, cx + 6 + L + F, H - 1, cLt);
    g.rect(cx - 2, shoulderY + 6, 6, 1, trim);
  }
  // --- cloth detail: soft folds near the hem and a warm rim where the lantern light catches the back edge
  if (pack !== 'knight') { for (const fx of [cx - 3, cx + 1]) for (let y = H - 4; y < H; y++) { const c0 = g.get(fx, y); if (c0 === cloak || c0 === cLt) g.set(fx, y, shade(cloak, -0.18)); } }
  if (P.lantern === 'back') for (let y = shoulderY + 1; y < H; y++) { for (let x = cx - 12; x < cx + 2; x++) { const c0 = g.get(x, y); if (c0 === cloak || c0 === cDk) { g.set(x, y, mix(c0, glow, 0.3)); break; } } }
  { const BA = AR.body; if (BA) { const bx = cx + 1 + L, sy = shoulderY;
    if (BA.t === 'plate') { // a breastplate, a fauld and a round pauldron
      g.ell(bx, sy + 4, 4, 4, BA.b, (x, y, dx, dy) => dx + dy < -1.05 ? BA.h : dx + dy < -0.5 ? BA.l : (dx > 0.45 || dy > 0.55) ? BA.d : BA.b);
      g.rect(bx - 4, sy + 7, 9, 1, BA.d); g.rect(bx - 3, sy + 8, 7, 1, BA.b); g.set(bx - 3, sy + 8, BA.l);
      g.ell(bx + 2, sy + 1, 3, 2, BA.b, (x, y, dx, dy) => dy < -0.2 ? BA.h : dx > 0.4 ? BA.d : BA.l);
      if (BA.r) { g.set(bx, sy + 4, BA.acc); g.set(bx, sy + 3, shade(BA.acc, 0.35)); } else g.set(bx, sy + 4, BA.d);
    } else if (BA.t === 'leather') { // a stitched jerkin with a strap and a buckled belt
      g.rect(bx - 3, sy + 1, 7, 7, BA.b); g.rect(bx - 3, sy + 1, 1, 7, BA.d); g.rect(bx + 3, sy + 1, 1, 6, BA.l); g.rect(bx - 2, sy + 1, 5, 1, BA.l);
      g.line(bx - 2, sy + 2, bx + 3, sy + 6, BA.d); g.set(bx - 1, sy + 3, BA.h); g.set(bx + 1, sy + 5, BA.h);
      g.rect(bx - 3, sy + 7, 7, 1, BA.d); g.set(bx, sy + 7, BA.r ? BA.acc : '#c8a860');
      g.rect(bx + 2, sy, 3, 2, BA.l); g.set(bx + 4, sy + 1, BA.b);
    } else { // cloth: a tabard down the front and a trimmed collar
      const bot = Math.max(sy + 6, H - 1);
      g.rect(bx - 1, sy + 1, 4, bot - sy - 1, BA.b); g.rect(bx - 1, sy + 1, 1, bot - sy - 1, BA.l); g.rect(bx + 2, sy + 1, 1, bot - sy - 1, BA.d);
      for (let x = bx - 1; x <= bx + 2; x++) g.set(x, bot, (x + P.wave) % 2 ? BA.d : BA.b);
      g.rect(bx - 3, sy, 8, 1, BA.r ? BA.acc : BA.h); g.set(bx, sy + 4, BA.r ? BA.acc : BA.h); g.set(bx + 1, sy + 4, BA.r ? shade(BA.acc, -0.3) : BA.l);
    }
  } }
  const handAt = () => { const sx = cx + 5 + L, sy = shoulderY + 4; return P.staff === 'hold' ? [sx + 1, shoulderY + 4] : P.staff === 'raise' ? [sx - 3, sy] : P.staff === 'fwd' ? [sx, sy] : P.staff === 'up' ? [sx, sy - 1] : P.staff === 'down' ? [sx - 1, shoulderY + 4] : null; };
  { const h = handAt(); if (h) { g.line(cx + 1 + L, shoulderY + 3, h[0] - 1, h[1], sleeve); g.line(cx + 1 + L, shoulderY + 4, h[0] - 1, h[1] + 1, cDk); } }
  // --- head by pack
  const hy = top + 1, hx = cx + 1 + L;
  const eyes = (ex, ey) => { if (P.blink) { g.set(ex, ey + 1, eye); g.set(ex + 2, ey + 1, eye); } else { g.set(ex, ey, eye); g.set(ex, ey + 1, eye); g.set(ex + 2, ey, eye); g.set(ex + 2, ey + 1, eye); } };
  const drawArmHead = A => {
    if (A.t === 'plate') { // a steel helm with an open face, a nose guard and a crest or plume
      g.ell(hx, hy + 4, 5, 5, A.b, (x, y, dx, dy) => dx + dy < -1.05 ? A.h : dx + dy < -0.5 ? A.l : (dx > 0.5 || dy > 0.6) ? A.d : A.b);
      g.rect(hx + 1, hy + 3, 5, 3, face); eyes(hx + 1, hy + 3); g.rect(hx + 2, hy + 3, 1, 2, A.b); g.rect(hx, hy + 2, 6, 1, A.d); g.rect(hx - 1, hy + 6, 6, 1, A.d);
      if (A.r) { g.line(hx - 1, hy - 1, hx - 4 - Math.round(fl / 2), hy - 2, A.acc); g.line(hx, hy - 1, hx - 5 - Math.round(fl / 2), hy, shade(A.acc, -0.3)); g.set(hx, hy - 1, A.acc); }
      else g.rect(hx - 2, hy - 1, 4, 1, A.l);
    } else {
      if (A.t === 'cloth') g.poly([[hx - 3, hy + 1], [hx - 8 - Math.round(fl / 2), hy - 4], [hx, hy - 1]], A.d);
      const hc = A.t === 'cloth' ? A : { b: cloak, d: cDk, l: cLt };
      g.ell(hx, hy + 4, 5, 5, hc.b, (x, y, dx, dy) => dx < -0.4 ? hc.d : (dy < -0.5 && dx > -0.2) ? hc.l : hc.b);
      g.ell(hx + 2, hy + 5, 3, 3, face); eyes(hx + 1, hy + 4);
      if (A.t === 'leather') { // a leather cap with a brim and an ear flap
        g.ell(hx, hy + 3, 5, 4, A.b, (x, y, dx, dy) => y > hy + 2 ? null : (dy < -0.5 && dx > -0.3) ? A.l : dx < -0.4 ? A.d : A.b);
        g.rect(hx - 5, hy + 2, 11, 1, A.d); g.set(hx + 5, hy + 2, A.r ? A.acc : A.l); g.rect(hx - 4, hy + 3, 2, 3, A.b); g.set(hx - 4, hy + 3, A.l);
      } else { g.rect(hx - 3, hy + 1, 7, 1, A.r ? A.acc : A.h); g.set(hx + 1, hy + 1, A.r ? shade(A.acc, 0.4) : '#ffffff'); } // a circlet over the hood
    }
  };
  if (AR.head) drawArmHead(AR.head);
  else if (pack === 'knight') {
    g.ell(hx, hy + 4, 5, 5, '#6a707c', (x, y, dx, dy) => dx + dy < -0.6 ? '#9aa0ac' : dx > 0.5 ? '#4a4e58' : '#6a707c');
    g.rect(hx, hy + 3, 5, 3, face); eyes(hx + 1, hy + 3); g.rect(hx - 1, hy + 5, 6, 1, '#4a4e58');
    g.line(hx - 1, hy - 1, hx - 5 - Math.round(fl / 2), hy - 3, trim); g.line(hx - 1, hy - 2, hx - 6 - Math.round(fl / 2), hy - 1, shade(trim, -0.25)); g.set(hx, hy - 1, trim);
  } else if (pack === 'royal') {
    g.ell(hx, hy + 4, 4, 5, face); eyes(hx + 1, hy + 3);
    g.rect(hx - 3, hy - 1, 7, 2, trim); g.set(hx - 3, hy - 2, trim); g.set(hx, hy - 3, trim); g.set(hx + 3, hy - 2, trim); g.set(hx, hy - 1, '#e04060'); g.set(hx - 2, hy - 1, shade(trim, 0.4));
  } else {
    // hood base
    const hood = (pack === 'ranger' || pack === 'moth' || pack === 'pilgrim' || pack === 'tinker' || pack === 'mystic') ? cloak : cloak;
    g.ell(hx, hy + 4, 5, 5, hood, (x, y, dx, dy) => dx < -0.4 ? cDk : (dy < -0.5 && dx > -0.2) ? cLt : hood);
    if (pack === 'wanderer') g.poly([[hx - 3, hy + 1], [hx - 8 - Math.round(fl / 2), hy - 4], [hx, hy - 1]], cDk);
    g.ell(hx + 2, hy + 5, 3, 3, face); eyes(hx + 1, hy + 4);
    if (pack === 'mystic') { // wide hat
      g.rect(hx - 8, hy + 1, 17, 2, cDk); g.rect(hx - 7, hy + 1, 15, 1, cloak);
      g.poly([[hx - 4, hy + 1], [hx + 4, hy + 1], [hx - 3 - Math.round(fl / 2), hy - 8], [hx - 6 - Math.round(fl / 2), hy - 7]], cloak, (x) => x < hx - 2 ? cDk : cloak);
      g.rect(hx - 4, hy, 8, 1, trim);
    } else if (pack === 'ranger') { g.line(hx - 3, hy, hx - 7, hy - 6, trim); g.line(hx - 4, hy, hx - 8, hy - 5, shade(trim, -0.3)); }
    else if (pack === 'pilgrim') { g.poly([[hx - 9, hy + 2], [hx + 10, hy + 2], [hx + 1, hy - 4]], '#c8a860', (x, y) => (x + y) % 3 === 0 ? '#a88a48' : y > hy ? '#b89850' : '#d8b870'); g.rect(hx - 3, hy + 1, 7, 1, trim); }
    else if (pack === 'tinker') { g.rect(hx - 4, hy - 1, 9, 3, '#6a5034'); g.rect(hx + 3, hy - 1, 4, 1, '#6a5034'); g.ell(hx - 1, hy + 1, 1, 1, trim); g.ell(hx + 2, hy + 1, 1, 1, trim); g.set(hx - 1, hy + 1, '#fff'); }
    else if (pack === 'moth') { g.line(hx, hy, hx + 3, hy - 6, '#e8e0d0'); g.line(hx - 2, hy, hx - 5, hy - 6, '#e8e0d0'); g.set(hx + 4, hy - 6, '#fff8f0'); g.set(hx - 6, hy - 6, '#fff8f0'); g.set(hx + 2, hy - 4, '#c8bca8'); g.set(hx - 4, hy - 4, '#c8bca8'); }
  }
  const lp = drawLantern();
  if (P.staff !== 'back') drawStaff();
  { // front sleeve and a gloved hand gripping the staff
    const hand = handAt(); if (hand) { g.set(hand[0], hand[1], glove); g.set(hand[0] + 1, hand[1], glove); g.set(hand[0], hand[1] - 1, gloveLt); }
  }
  g.outline(OUTLINE);
  return { c: g.toCanvas(), lantern: lp };
}
// cache per look
const wandererCache = new Map();
function lookKey(look) { return [look.pack, look.cloak, look.trim, look.eye, look.lantern, look.light, look.arm || '', look.wpn || ''].join('.'); }
function wandererFrames(look) {
  const k = lookKey(look); let set = wandererCache.get(k); if (set) return set;
  set = {};
  for (const a in PLAYER_ANIMS) { set[a] = []; for (let f = 0; f < PLAYER_ANIMS[a]; f++) { const r = drawWanderer(look, a, f); set[a].push({ c: r.c, flash: whiteFlash(r.c), lantern: r.lantern }); } }
  wandererCache.set(k, set); return set;
}

// slash arcs (side / up / down), 3 frames each
const SLASH = {};
function buildSlashes() {
  for (const dir of ['side', 'up', 'down']) {
    SLASH[dir] = [];
    for (let f = 0; f < 3; f++) {
      const g = new PG(44, 44), cx = dir === 'side' ? 6 : 22, cy = dir === 'side' ? 22 : dir === 'up' ? 40 : 4;
      const a0 = dir === 'side' ? -1.25 : dir === 'up' ? -Math.PI + 0.35 : 0.35, a1 = dir === 'side' ? 1.25 : dir === 'up' ? -0.35 : Math.PI - 0.35;
      const sweep = [0.55, 1, 1][f], fade = [1, 1, 0.5][f];
      for (let r = 14; r <= 30; r++) for (let t = 0; t <= 1; t += 0.01) {
        const tt = t * sweep; const ang = lerp(a0, a1, tt);
        const thick = Math.sin(t * Math.PI) * 9 * fade + 1;
        if (r < 30 - thick) continue;
        const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
        const edge = r > 28.5 ? '#ffffff' : r > 26 ? '#fff4d8' : f === 2 ? '#8a90a8' : '#c8d0e8';
        if (f === 2 && (Math.round(x) + Math.round(y)) % 2) continue;
        g.set(x, y, edge);
      }
      SLASH[dir].push(g.toCanvas());
    }
  }
}
