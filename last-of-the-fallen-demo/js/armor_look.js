// ===== Worn armor shows on your character (helm, chest piece, leg armor, boots), and the staff shows its upgrades =====
// The drawing lives in art_char.js (parseArm / drawWanderer). Here the armor each character wears is turned into
// look.arm, kept current as armor goes on and off, and sent to an online partner so they see it too.
'use strict';
const ARM_RE = /^([hblf][clp][0-4](\.[hblf][clp][0-4]){0,3})?$/;
function armCode(c) {
  if (!c || !Array.isArray(c.bag) && !c.wear && !c.worn) return '';
  const out = [];
  for (const sl of SLOTS) { const g = wornIn(c, sl), A = g && ARMOR[g.b]; if (A) out.push(sl[0] + (A.type || 'cloth')[0] + Math.max(0, Math.min(4, g.r | 0))); }
  return out.join('.');
}
// the staff: how far it has been tempered with whetstones, and how far down the Blade branch you are
const WPN_RE = /^t[0-3]b[0-3]$/;
function wpnCode(c) { const t = c.temper || 0, n = (c.tree && c.tree.n) || {}, top = n.b_reaper || n.b_blood, b = top ? 5 : Object.keys(n).filter(k => k.startsWith('b_') && n[k]).length || (c.tree && c.tree.blade) || 0; return 't' + (t >= 5 ? 3 : t >= 3 ? 2 : t >= 1 ? 1 : 0) + 'b' + (b >= 5 ? 3 : b >= 3 ? 2 : b >= 1 ? 1 : 0); }
function syncArm(c) { if (!c || !c.look) return false; const a = armCode(c), w = wpnCode(c); if ((c.look.arm || '') === a && (c.look.wpn || 't0b0') === w) return false; c.look.arm = a; c.look.wpn = w; return true; }
const sendArm = c => { if (Net.connected && c === G.save) Net.send({ k: 'arm', a: c.look.arm || '', w: c.look.wpn || 't0b0' }); };
// local players: checked every frame, so armor from any source (inventory, trades, a bag emptied) shows at once
{ const o = Player.prototype.update; Player.prototype.update = function () { o.apply(this, arguments); if (!this.remote && this.char && syncArm(this.char)) sendArm(this.char); }; }
// putting armor on or taking it off from a menu updates the picture straight away, even while paused
{ const o = setWear; setWear = function (p, c) { const r = o.apply(this, arguments); if (syncArm(c)) sendArm(c); return r; }; }
// online: the partner's armor
{ const o = Net.onMsg; Net.onMsg = function (d) {
  if (d && d.k === 'arm') { const r = Net.remote; if (r && r.char && r.char.look && typeof d.a === 'string' && ARM_RE.test(d.a)) { r.char.look.arm = d.a; if (typeof d.w === 'string' && WPN_RE.test(d.w)) r.char.look.wpn = d.w; } return; }
  return o.apply(this, arguments);
}; }
{ const o = Net.charInfo; Net.charInfo = function (c) { syncArm(c); return o.apply(this, arguments); }; }
