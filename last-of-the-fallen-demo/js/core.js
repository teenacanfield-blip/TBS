// ===== Core: constants, math, RNG, canvas helpers, tile physics =====
'use strict';
const GAME_TITLE = 'LAST OF THE FALLEN';           // change the game's name here (boot logo + title)
const GAME_SUB = 'one lantern still burns';
// storage: the browser's own when the page may use it, else memory. Every change is also reported to listeners
// (cloudsave.js keeps a copy of the player's saves on Claude's servers, so they last even where browser storage doesn't)
const store = (() => {
  let base = null; try { const k = '__lotf'; localStorage.setItem(k, '1'); localStorage.removeItem(k); base = localStorage; } catch (e) { }
  const mem = new Map(), hooks = [];
  const raw = base ? { get: k => base.getItem(k), set: (k, v) => base.setItem(k, v), del: k => base.removeItem(k), keys: () => Object.keys(base) }
    : { get: k => (mem.has(k) ? mem.get(k) : null), set: (k, v) => mem.set(k, String(v)), del: k => mem.delete(k), keys: () => [...mem.keys()] };
  const tell = (k, v) => { for (const h of hooks) try { h(k, v); } catch (e) { } };
  return { persistent: !!base, raw, getItem: k => raw.get(k), setItem(k, v) { v = String(v); raw.set(k, v); tell(k, v); }, removeItem(k) { raw.del(k); tell(k, null); }, keys: () => raw.keys(), onChange: h => hooks.push(h) };
})();
const TS = 16;                              // tile size in pixels
const T_AIR = 0, T_SOLID = 1, T_ONEWAY = 2, T_SPIKE = 3, T_WATER = 4, T_BREAK = 5, T_ACID = 6;

const G = {
  vw: 480, vh: 270, scale: 3, frame: 0, time: 0,
  state: 'boot', room: null, lateDraw: [], players: [], ents: [], enemies: [], shots: [], fx: [], solids: [],
  cam: { x: 0, y: 0, shake: 0, sx: 0, sy: 0 }, hitstop: 0, mode: 'solo', save: null,
  settings: { music: 0.6, sfx: 0.8, shake: true }
};

// ---------- math ----------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sign = v => v > 0 ? 1 : v < 0 ? -1 : 0;
const approach = (v, t, d) => v < t ? Math.min(v + d, t) : Math.max(v - d, t);
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const easeOut = t => 1 - (1 - t) * (1 - t);
const easeInOut = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

class RNG {
  constructor(seed) { this.s = (typeof seed === 'string' ? hashStr(seed) : seed >>> 0) || 1; }
  next() { let t = this.s += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  chance(p) { return this.next() < p; }
  shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
}
const R = new RNG(Date.now());              // non-deterministic gameplay RNG

// ---------- canvas ----------
function makeCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0);
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return { c, x };
}
function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbToHex(r, g, b) { return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
function mix(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); }
function shade(c, amt) { return amt >= 0 ? mix(c, '#ffffff', amt) : mix(c, '#000000', -amt); }
function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }

// ---------- tile queries ----------
function tileAt(tx, ty) {
  const r = G.room; if (!r) return T_SOLID;
  if (tx < 0 || tx >= r.w) return (ty >= 0 && ty < r.h && r.openEdge && r.openEdge(tx, ty)) ? T_AIR : T_SOLID;
  if (ty < 0) return T_AIR;
  if (ty >= r.h) return T_AIR;
  return r.tiles[ty * r.w + tx];
}
function setTile(tx, ty, v) { const r = G.room; if (tx >= 0 && ty >= 0 && tx < r.w && ty < r.h) r.tiles[ty * r.w + tx] = v; }
const isSolidT = t => t === T_SOLID || t === T_BREAK;

function solidAtPx(px, py) {
  if (isSolidT(tileAt(Math.floor(px / TS), Math.floor(py / TS)))) return true;
  for (const s of G.solids) if (!s.oneway && px >= s.x && px < s.x + s.w && py >= s.y && py < s.y + s.h) return true;
  return false;
}
function rectSolid(x, y, w, h, self) {
  const x0 = Math.floor(x / TS), x1 = Math.floor((x + w - 0.01) / TS), y0 = Math.floor(y / TS), y1 = Math.floor((y + h - 0.01) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (isSolidT(tileAt(tx, ty))) return true;
  for (const s of G.solids) if (s !== self && s.ent !== self && !s.oneway && x < s.x + s.w && x + w > s.x && y < s.y + s.h && y + h > s.y) return true;
  return false;
}
function rectHazard(b) {
  { const x0 = Math.floor((b.x + 2) / TS), x1 = Math.floor((b.x + b.w - 2) / TS), ty = Math.floor((b.y + b.h - 3) / TS); for (let tx = x0; tx <= x1; tx++) if (tileAt(tx, ty) === T_ACID) return true; }
  const x0 = Math.floor((b.x + 3) / TS), x1 = Math.floor((b.x + b.w - 3) / TS), y0 = Math.floor((b.y + 4) / TS), y1 = Math.floor((b.y + b.h - 2) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (tileAt(tx, ty) === T_SPIKE) {
    // spikes occupy lower 9px of their tile (or upper if hung from ceiling)
    const up = isSolidT(tileAt(tx, ty - 1)) && !isSolidT(tileAt(tx, ty + 1));
    const hy = up ? ty * TS : ty * TS + 7, hh = 9;
    if (b.y + b.h - 2 > hy && b.y + 4 < hy + hh) return true;
  }
  return false;
}
function rectWater(b) {
  const tx = Math.floor((b.x + b.w / 2) / TS), ty = Math.floor((b.y + b.h * 0.6) / TS);
  return tileAt(tx, ty) === T_WATER;
}

// Move a body {x,y,w,h,vx,vy} through the world. Sets b.onGround, b.wallL, b.wallR, b.ceil, b.hitX.
function moveBody(b, dx, dy) {
  b.hitX = 0; b.ceil = false;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
  const sx = dx / steps, sy = dy / steps;
  let ground = false;
  for (let i = 0; i < steps; i++) {
    if (sx !== 0) {
      const ox = b.x; b.x += sx;
      if (rectSolid(b.x, b.y, b.w, b.h, b)) {
        b.x = ox; const st = sign(sx) * 0.25;
        for (let k = 0; k < 24 && !rectSolid(b.x + st, b.y, b.w, b.h, b); k++) b.x += st;
        b.hitX = sign(sx); b.vx = 0;
      }
    }
    if (sy !== 0) {
      const oy = b.y, prevBottom = b.y + b.h; b.y += sy;
      if (sy > 0) {
        let landed = false;
        if (rectSolid(b.x, b.y, b.w, b.h, b)) {
          b.y = oy; for (let k = 0; k < 24 && !rectSolid(b.x, b.y + 0.25, b.w, b.h, b); k++) b.y += 0.25;
          landed = true;
        }
        if (!b.dropThrough) {
          const top = onewayTop(b, prevBottom);
          if (top !== null && top - b.h <= b.y + 0.01) { b.y = top - b.h; landed = true; }
        }
        if (landed) { b.vy = 0; ground = true; }
      } else if (rectSolid(b.x, b.y, b.w, b.h, b)) {
        b.y = oy; for (let k = 0; k < 24 && !rectSolid(b.x, b.y - 0.25, b.w, b.h, b); k++) b.y -= 0.25;
        b.vy = 0; b.ceil = true;
      }
    }
  }
  if (!ground && b.vy >= 0) ground = groundBelow(b);
  b.onGround = ground;
  b.wallL = rectSolid(b.x - 1, b.y + 3, 1, b.h - 8, b);
  b.wallR = rectSolid(b.x + b.w, b.y + 3, 1, b.h - 8, b);
}
function groundBelow(b) {
  if (rectSolid(b.x, b.y + b.h, b.w, 1, b)) return true;
  if (b.dropThrough) return false;
  const bot = b.y + b.h, ty = Math.round(bot / TS);
  if (Math.abs(bot - ty * TS) < 0.6) for (let tx = Math.floor(b.x / TS); tx <= Math.floor((b.x + b.w - 0.01) / TS); tx++) if (tileAt(tx, ty) === T_ONEWAY) return true;
  for (const s of G.solids) if (s.oneway && s.ent !== b && b.x < s.x + s.w && b.x + b.w > s.x && Math.abs(bot - s.y) < 1.5) return true;
  return false;
}
function onewayTop(b, prevBottom) {
  let best = null; const bot = b.y + b.h;
  const ty0 = Math.max(0, Math.floor((prevBottom - 0.01) / TS)), ty1 = Math.floor(bot / TS);
  for (let ty = ty0; ty <= ty1; ty++) {
    const top = ty * TS; if (prevBottom > top + 0.6 || bot < top) continue;
    for (let tx = Math.floor(b.x / TS); tx <= Math.floor((b.x + b.w - 0.01) / TS); tx++)
      if (tileAt(tx, ty) === T_ONEWAY && (best === null || top < best)) best = top;
  }
  for (const s of G.solids) if (s.oneway && s.ent !== b && b.x < s.x + s.w && b.x + b.w > s.x && prevBottom <= s.y + 1.5 && bot >= s.y)
    if (best === null || s.y < best) best = s.y;
  return best;
}

// line of sight between two points (tile only)
function lineClear(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 6);
  for (let i = 1; i < n; i++) { const t = i / n; if (isSolidT(tileAt(Math.floor(lerp(x0, x1, t) / TS), Math.floor(lerp(y0, y1, t) / TS)))) return false; }
  return true;
}
