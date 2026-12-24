// ===== Controller remapping: pick an action in Controls, press the new button =====
'use strict';
const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L-Stick', 'R-Stick', 'D-Up', 'D-Down', 'D-Left', 'D-Right', 'Guide'];
const PAD_REMAP = ['jump', 'attack', 'dash', 'heal', 'skill1', 'skill2', 'tool', 'inventory', 'map', 'pause', 'sprint'];
const PAD_DEFAULT = JSON.parse(JSON.stringify(PAD_BINDS));
const PAD_SKIP = [12, 13, 14, 15, 16]; // the d-pad stays for moving, the guide button belongs to the console
// menus keep A = choose, X = drop, Y = destroy, B = back, whatever the game buttons are
PAD_BINDS.mconfirm = [0]; PAD_BINDS.malt = [2]; PAD_BINDS.malt2 = [3];

const PadMap = {
  load() {
    try { const s = JSON.parse(store.getItem('gloam_padbinds')); if (s) for (const a of PAD_REMAP) if (Array.isArray(s[a]) && s[a].length) PAD_BINDS[a] = s[a].slice(); } catch (e) { }
  },
  save() { const o = {}; for (const a of PAD_REMAP) o[a] = PAD_BINDS[a]; store.setItem('gloam_padbinds', JSON.stringify(o)); },
  reset() { for (const a of PAD_REMAP) PAD_BINDS[a] = PAD_DEFAULT[a].slice(); this.save(); },
  label(a) { return (PAD_BINDS[a] || []).map(i => PAD_NAMES[i] || 'Btn ' + i).join(' / ') || '-'; },
  down() { // every controller button held right now, on any pad
    const s = new Set(), pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) if (p && p.connected) p.buttons.forEach((b, i) => { if (b && (b.pressed || b.value > 0.5)) s.add(i); });
    return s;
  },
  assign(a, btn) { // the action that had this button gets the old one, so nothing is left without a button
    const old = PAD_BINDS[a].slice(), other = PAD_REMAP.find(x => x !== a && PAD_BINDS[x].includes(btn));
    PAD_BINDS[a] = [btn];
    if (other) { const rest = PAD_BINDS[other].filter(i => i !== btn); PAD_BINDS[other] = rest.length ? rest : old.filter(i => i !== btn).slice(0, 1); if (!PAD_BINDS[other].length) PAD_BINDS[other] = PAD_DEFAULT[other].slice(); }
    this.save();
    return other;
  }
};
PadMap.load();

// wait for the A press that opened the prompt to be let go, then take the next button
const _inUpdate = Input.update.bind(Input);
Input.update = function () {
  _inUpdate();
  const r = this.rebinding;
  if (r && r.dev === 'pad') {
    const d = PadMap.down(); r.t = (r.t || 0) + 1;
    if (!r.armed) { if (!d.size) r.armed = true; }
    else {
      const nb = [...d].find(i => !PAD_SKIP.includes(i) && !(r.prev && r.prev.has(i)));
      if (nb !== undefined) {
        const other = PadMap.assign(r.action, nb); this.rebinding = null; this.padBlock = true;
        Audio2.fx('chest'); UI.toast(ACTION_NAMES[r.action] + ' is now ' + PAD_NAMES[nb] + (other ? '. ' + ACTION_NAMES[other] + ' moved to ' + PadMap.label(other) : '') + '.');
      }
    }
    if (this.rebinding) { r.prev = d; if (r.t > 60 * 6) { this.rebinding = null; this.padBlock = true; UI.toast('No button pressed. Nothing changed.'); } }
  }
  else if (r) { // waiting for a keyboard key: a controller press cancels it, so a pad player is never stuck
    const d = PadMap.down();
    if (r.padPrev && [...d].some(i => !r.padPrev.has(i))) { this.rebinding = null; this.padBlock = true; UI.toast('Nothing changed.'); }
    else r.padPrev = d;
  }
  if (this.padBlock && !PadMap.down().size) { this.padBlock = false; this.consume(); }
};
const _keyName = Input.keyName.bind(Input);
Input.keyName = function (code) { const m = /^Arrow(Up|Down|Left|Right)$/.exec(code || ''); return m ? m[1] : _keyName(code); };

// while waiting for a button (and until it is let go) the menu must not react to it
const _uiUpd = UI.update.bind(UI);
UI.update = function () {
  if ((Input.rebinding && Input.rebinding.dev === 'pad') || Input.padBlock) { Input.consume(); return; }
  return _uiUpd();
};
window.addEventListener('keydown', e => { // keyboard keys never land on the controller; Esc cancels
  const r = Input.rebinding; if (!r || r.dev !== 'pad') return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.code === 'Escape') { Input.rebinding = null; UI.toast('Nothing changed.'); }
}, true);

// menu buttons on a pad stay fixed even after remapping the game buttons
const _inMenu = Input.menu.bind(Input);
Input.menu = function (a) {
  if (a !== 'confirm' && a !== 'alt' && a !== 'alt2') return _inMenu(a);
  const all = this.menuDevs || ['k1', 'k2', 'pad0', 'pad1', 'pad2', 'pad3'], pads = all.filter(d => d.startsWith('pad')), keyb = all.filter(d => !d.startsWith('pad'));
  const m = { confirm: 'mconfirm', alt: 'malt', alt2: 'malt2' }[a];
  if (pads.some(d => this.devPressed(d, m))) return true;
  const save = this.menuDevs; this.menuDevs = keyb;
  try { return _inMenu(a); } finally { this.menuDevs = save; }
};

PANELS.controls = function (o = {}) {
  let dev = Input.lastDevice && Input.lastDevice.startsWith('pad') ? 'pad' : 'k1';
  const order = ['k1', 'k2', 'pad'], cycle = s => { if (Input.rebinding) return; dev = order[(order.indexOf(dev) + s + 3) % 3]; };
  const back = () => { Input.rebinding = null; o.back ? o.back() : UI.open(PANELS.pause()); };
  const waiting = a => Input.rebinding && Input.rebinding.action === a && Input.rebinding.dev === dev;
  return { menu: true, title: 'Controls', w: 420, h: 250,
    subtitle: () => dev === 'pad' ? (Input.rebinding ? 'Press the new button now  (' + Math.max(0, 6 - Math.floor((Input.rebinding.t || 0) / 60)) + 's)' : 'Pick an action, then press its new button. Menus keep A / B.')
      : Input.devLabel(dev) + '  \u00B7  pick an action, then press a key',
    items: () => [
      { label: 'Layout', value: () => dev === 'k1' ? 'Keyboard: WASD (Player 1)' : dev === 'k2' ? 'Keyboard: Arrows (Player 2)' : 'Controller (all gamepads)', left: () => cycle(-1), right: () => cycle(1), act: () => cycle(1) },
      ...(dev === 'pad'
        ? [...PAD_REMAP.map(a => ({ label: ACTION_NAMES[a], value: () => waiting(a) ? 'press a button...' : PadMap.label(a), vcol: waiting(a) ? C_HI : undefined,
              act: () => { Input.rebinding = { dev: 'pad', action: a, t: 0 }; Audio2.fx('menu'); } })),
           { label: 'Move', value: () => 'Left stick / D-pad', vcol: C_DIM, desc: 'Moving always uses the left stick and the D-pad.' }]
        : ACTIONS.map(a => ({ label: ACTION_NAMES[a], value: () => waiting(a) ? 'press a key...' : Input.binds[dev][a].map(c2 => Input.keyName(c2)).join(' / '), vcol: waiting(a) ? C_HI : undefined,
            act: () => { Input.rebinding = { dev, action: a }; } }))),
      { label: 'Reset to defaults', act: () => { if (dev === 'pad') PadMap.reset(); else Input.resetBinds(); Audio2.fx('chest'); UI.toast(dev === 'pad' ? 'Controller buttons reset.' : 'Keyboard keys reset.'); } },
      { label: 'Back', act: back }],
    onBack: () => { if (Input.rebinding) return; o.back ? o.back() : G.state === 'play' && UI.open(PANELS.pause()); },
    get hint() { return dev === 'pad' ? 'A: change   \u2190\u2192: layout   B: back' : 'Enter: change   \u2190\u2192: layout   Esc: back'; } };
};
