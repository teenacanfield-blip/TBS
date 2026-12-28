// ===== Particles, floating text, ambience =====
'use strict';
function shake(n) { if (G.settings.shake) G.cam.shake = Math.max(G.cam.shake, n); }
const FX = {
  list: [], amb: [],
  add(p) { p.life = p.life || 30; p.max = p.life; p.size = p.size || 1; this.list.push(p); if (this.list.length > 900) this.list.shift(); return p; },
  burst(x, y, color, n, o = {}) { for (let i = 0; i < n; i++) { const a = o.up ? -Math.PI / 2 + R.range(-1.2, 1.2) : R.range(0, Math.PI * 2), s = R.range(0.6, 2.8); this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.up ? 1 : 0), color, life: R.int(16, 34), grav: o.grav ?? 0.06, drag: 0.93, size: R.chance(0.3) ? 2 : 1, glow: true }); } },
  text(x, y, str, color) { this.add({ x, y, vx: R.range(-0.3, 0.3), vy: -1.1, text: String(str), color, life: 42, drag: 0.95 }); },
  dust(x, y, n) { for (let i = 0; i < n; i++) this.add({ x: x + R.range(-4, 4), y: y - 1, vx: R.range(-1, 1), vy: R.range(-0.8, -0.1), color: '#a89c8c', life: R.int(14, 24), drag: 0.9, grav: -0.01, alpha: 0.6 }); },
  ember(x, y) { this.add({ x, y, vx: R.range(-0.3, 0.3), vy: R.range(-0.9, -0.4), color: R.chance(0.5) ? '#ffb050' : '#ff7030', life: R.int(20, 40), drag: 0.98, glow: true }); },
  mote(x, y, color) { this.add({ x, y, vx: R.range(-0.2, 0.2), vy: R.range(-0.7, -0.2), color, life: R.int(30, 60), drag: 0.99, glow: true }); },
  converge(x, y, color) { for (let i = 0; i < 4; i++) { const a = R.range(0, 6.28), r = R.range(16, 26); this.add({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r / 18, vy: -Math.sin(a) * r / 18, color, life: 18, drag: 1, glow: true }); } },
  after(b) { this.add({ ghost: true, x: b.x, y: b.y, w: b.w, h: b.h, color: b.isBoss ? REGIONS[G.room.region].glow : '#c8d8ff', life: 12, vx: 0, vy: 0 }); },
  wings(x, y) { for (let i = -1; i <= 1; i += 2) for (let k = 0; k < 5; k++) this.add({ x: x + i * k * 2, y: y - k, vx: i * 0.8, vy: 0.6, color: '#f0e8d8', life: 16, drag: 0.9, glow: true }); },
  ring(x, y, color, r) { this.add({ ring: true, x, y, r0: 4, r1: r, color, life: 22, vx: 0, vy: 0 }); },
  lash(p, hb) { this.add({ rect: true, x: hb.x, y: hb.y + 4, w: hb.w, h: 3, color: '#90e070', life: 10, vx: 0, vy: 0 }); for (let i = 0; i < 8; i++) this.add({ x: hb.x + R.range(0, hb.w), y: hb.y + 5, vx: 0, vy: R.range(-1, 1), color: '#c8ff90', life: 14, drag: 0.9 }); },
  trail(x, y, color) { this.add({ x, y, vx: 0, vy: 0, color, life: 10, glow: true, alpha: 0.6 }); },
  warnLine(x0, y0, x1, y1) { this.add({ line: [x0, y0, x1, y1], color: '#ff6060', life: 30, vx: 0, vy: 0 }); },
  glint(x, y) { this.add({ glint: true, x, y, color: '#ffffff', life: 16, vx: 0, vy: 0 }); },
  update() {
    for (const p of this.list) { p.life--; p.vy += p.grav || 0; if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; } p.x += p.vx; p.y += p.vy; }
    this.list = this.list.filter(p => p.life > 0);
    // ambience around the camera
    const r = G.room; if (!r) return; const kind = REGIONS[r.region].particle;
    const want = r.kind === 'creation' ? 60 : r.kind === 'dungeon' ? 22 : 45;
    while (this.amb.length < want) this.amb.push(this.newAmb(kind, true));
    for (const a of this.amb) {
      a.t++;
      if (a.kind === 'firefly') { a.x += Math.sin(a.t / 40 + a.s) * 0.3; a.y += Math.cos(a.t / 55 + a.s) * 0.25; }
      else if (a.kind === 'bubble') { a.y -= 0.25 + a.s * 0.1; a.x += Math.sin(a.t / 20 + a.s) * 0.2; }
      else if (a.kind === 'leaf') { a.y += 0.35 + a.s * 0.08; a.x += Math.sin(a.t / 30 + a.s) * 0.5 - 0.1; }
      else if (a.kind === 'ember') { a.y -= 0.3 + a.s * 0.1; a.x += Math.sin(a.t / 25 + a.s) * 0.3; }
      else if (a.kind === 'snow') { a.y += 0.3 + a.s * 0.07; a.x += Math.sin(a.t / 35 + a.s) * 0.35 - 0.12; }
      else { a.y -= 0.12; a.x += Math.sin(a.t / 60 + a.s) * 0.15; }
      const off = a.x < G.cam.x - 40 || a.x > G.cam.x + G.vw + 40 || a.y < G.cam.y - 40 || a.y > G.cam.y + G.vh + 40;
      if (off || a.t > a.life) Object.assign(a, this.newAmb(kind, false));
    }
  },
  newAmb(kind, anywhere) {
    const x = G.cam.x + R.range(-20, G.vw + 20), y = anywhere ? G.cam.y + R.range(0, G.vh) : (kind === 'leaf' || kind === 'snow' ? G.cam.y - 10 : kind === 'bubble' || kind === 'ember' ? G.cam.y + G.vh + 10 : G.cam.y + R.range(0, G.vh));
    const pal = REGIONS[G.room.region];
    return { kind, x, y, t: 0, s: R.range(0, 6), life: R.int(300, 900), color: kind === 'leaf' ? R.pick([pal.accent, pal.top2, '#c87830']) : kind === 'bubble' ? '#a8e8ff' : kind === 'ember' ? R.pick(['#ffb050', '#ff7030']) : kind === 'snow' ? R.pick(['#ffffff', '#e8f2ff', '#c8dcf0']) : pal.glow, par: R.range(0.7, 1.15) };
  },
  draw(ctx, cx, cy, layer) {
    if (layer === 'amb') {
      ctx.globalCompositeOperation = 'lighter';
      for (const a of this.amb) {
        const x = Math.round(a.x - cx * (1 - a.par) * 0 - cx), y = Math.round(a.y - cy);
        const tw = a.kind === 'firefly' ? (Math.sin(a.t / 12 + a.s * 3) + 1) / 2 : 1; const fade = Math.min(1, a.t / 40, (a.life - a.t) / 40);
        ctx.globalAlpha = 0.85 * tw * fade; ctx.fillStyle = a.color;
        if (a.kind === 'leaf') { ctx.globalCompositeOperation = 'source-over'; ctx.fillRect(x, y, 2, 1); ctx.fillRect(x + (Math.sin(a.t / 10) > 0 ? 1 : 0), y + 1, 1, 1); ctx.globalCompositeOperation = 'lighter'; }
        else if (a.kind === 'snow') { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.8 * fade; ctx.fillRect(x, y, a.s > 4 ? 2 : 1, a.s > 4 ? 2 : 1); ctx.globalCompositeOperation = 'lighter'; }
        else if (a.kind === 'bubble') { ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y + 1, 1, 1); }
        else { ctx.fillRect(x, y, 1, 1); if (tw > 0.7) { ctx.globalAlpha *= 0.4; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; return;
    }
    for (const p of this.list) {
      const k = p.life / p.max, x = Math.round(p.x - cx), y = Math.round(p.y - cy);
      if (p.text) { drawText(ctx, p.text, x, y, p.color, { align: 'center', outline: OUTLINE, alpha: Math.min(1, k * 2) }); continue; }
      ctx.globalAlpha = (p.alpha || 1) * Math.min(1, k * 1.5);
      if (p.ghost) { ctx.fillStyle = rgba(p.color, 0.35 * k); ctx.fillRect(Math.round(p.x - cx), Math.round(p.y - cy), p.w, p.h); }
      else if (p.ring) { const r = lerp(p.r1, p.r0, k); ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
      else if (p.rect) { ctx.fillStyle = p.color; ctx.fillRect(x, y, p.w, p.h); }
      else if (p.line) { if (p.life % 6 < 3) { ctx.strokeStyle = rgba(p.color, 0.6); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.line[0] - cx, p.line[1] - cy); ctx.lineTo(p.line[2] - cx, p.line[3] - cy); ctx.stroke(); } }
      else if (p.glint) { const s = Math.round(6 * k); ctx.fillStyle = '#fff'; ctx.fillRect(x - s, y, s * 2 + 1, 1); ctx.fillRect(x, y - s, 1, s * 2 + 1); }
      else { if (p.glow) ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = p.color; ctx.fillRect(x, y, p.size, p.size); ctx.globalCompositeOperation = 'source-over'; }
    }
    ctx.globalAlpha = 1;
  }
};
