// ===== Input: keyboard layouts, gamepads, per-player device ownership, rebinding =====
'use strict';
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'dash', 'heal', 'skill1', 'skill2', 'tool', 'pause', 'map', 'inventory', 'sprint'];
const ACTION_NAMES = { left: 'Move Left', right: 'Move Right', up: 'Up / Interact', down: 'Down', jump: 'Jump', attack: 'Attack', dash: 'Dash',
  heal: 'Focus (Heal)', skill1: 'Skill 1', skill2: 'Skill 2', tool: 'Use Tool', pause: 'Pause', map: 'Map', inventory: 'My Inventory', sprint: 'Sprint' };
const DEFAULT_BINDS = {
  k1: { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['Space'], attack: ['KeyJ'], dash: ['KeyK'], heal: ['KeyL'],
    skill1: ['KeyU'], skill2: ['KeyI'], tool: ['KeyO'], pause: ['Escape'], map: ['Tab'], inventory: ['KeyE'], sprint: ['ShiftLeft'] },
  k2: { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['Numpad1', 'Slash'], attack: ['Numpad2', 'Period'],
    dash: ['Numpad3', 'Comma'], heal: ['Numpad0', 'ShiftRight'], skill1: ['Numpad4', 'Semicolon'], skill2: ['Numpad5', 'Quote'], tool: ['Numpad6', 'BracketRight'],
    pause: ['Backspace'], map: ['NumpadAdd', 'Backslash'], inventory: ['Numpad7', 'BracketLeft'], sprint: ['Numpad9', 'ControlRight'] }
};
const PAD_BINDS = { jump: [0], attack: [2], heal: [1], dash: [7], inventory: [5], skill1: [4], skill2: [6], tool: [3], pause: [9], map: [8], back: [1], up: [12], down: [13], left: [14], right: [15], sprint: [10] };

const Input = {
  keys: new Set(), tapped: new Set(), latched: new Set(), binds: null, devState: {}, devPrev: {}, owner: [['k1', 'k2', 'pad0', 'pad1', 'pad2', 'pad3'], [], [], []],
  textMode: false, textBuf: [], rebinding: null, lastDevice: 'k1', repeat: {},
  init() {
    try { this.binds = JSON.parse(store.getItem('gloam_binds')) || null; } catch (e) { }
    if (!this.binds || !this.binds.k1 || !this.binds.k2) this.binds = JSON.parse(JSON.stringify(DEFAULT_BINDS));
    for (const k of ['k1', 'k2']) for (const a of ACTIONS) if (!this.binds[k][a]) this.binds[k][a] = DEFAULT_BINDS[k][a].slice();
    window.addEventListener('keydown', e => {
      if (typeof Audio2 !== 'undefined') Audio2.unlock();
      if (this.rebinding) { e.preventDefault(); const r = this.rebinding; this.rebinding = null; if (e.code !== 'Escape') { this.binds[r.dev][r.action] = [e.code]; this.saveBinds(); } r.done && r.done(); return; }
      if (this.textMode) {
        if (e.key.length === 1) this.textBuf.push(e.key); else if (e.key === 'Backspace') this.textBuf.push('\b'); else if (e.key === 'Enter') this.textBuf.push('\n'); else if (e.key === 'Escape') this.textBuf.push('\x1b');
        e.preventDefault(); return;
      }
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace', 'Slash', 'Quote'].includes(e.code)) e.preventDefault();
      if (e.code === 'F11' || (e.code === 'Enter' && e.altKey)) { e.preventDefault(); toggleFullscreen(); return; }
      this.keys.add(e.code); this.tapped.add(e.code);
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('mousedown', e => {
      if (typeof Audio2 !== 'undefined') Audio2.unlock();
      const c = document.getElementById('screen'); if (!c) return; const r = c.getBoundingClientRect();
      this.click = { x: (e.clientX - r.left) * (c.width / r.width) / G.scale, y: (e.clientY - r.top) * (c.height / r.height) / G.scale };
    });
    let hideT = null; window.addEventListener('mousemove', () => { const c = document.getElementById('screen'); if (!c) return; c.style.cursor = 'pointer'; clearTimeout(hideT); hideT = setTimeout(() => { c.style.cursor = 'none'; }, 2500); });
  },
  saveBinds() { store.setItem('gloam_binds', JSON.stringify(this.binds)); },
  resetBinds() { this.binds = JSON.parse(JSON.stringify(DEFAULT_BINDS)); this.saveBinds(); },
  keyName(code) {
    if (!code) return '-';
    const nice = { ShiftLeft: 'Shift', ShiftRight: 'R-Shift', ControlLeft: 'Ctrl', ControlRight: 'R-Ctrl' }; if (nice[code]) return nice[code];
    return code.replace('Key', '').replace('Digit', '').replace('Numpad', 'Num').replace('Arrow', '').replace('Bracket', 'Brkt ').replace('Right', ' R').replace('Left', ' L') || code;
  },
  update() {
    // snapshot all devices
    for (const d in this.devState) this.devPrev[d] = this.devState[d];
    const st = {};
    for (const dev of ['k1', 'k2']) {
      const s = {}; const b = this.binds[dev];
      for (const a of ACTIONS) s[a] = (b[a] || []).some(c => this.keys.has(c) || this.tapped.has(c));
      st[dev] = s;
    }
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < 4; i++) {
      const p = pads[i]; const s = {};
      if (p && p.connected) {
        for (const a in PAD_BINDS) s[a] = PAD_BINDS[a].some(bi => p.buttons[bi] && (p.buttons[bi].pressed || p.buttons[bi].value > 0.5));
        const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
        if (ax < -0.4) s.left = true; if (ax > 0.4) s.right = true; if (ay < -0.55) s.up = true; if (ay > 0.55) s.down = true;
      }
      st['pad' + i] = s;
    }
    this.devState = st; this.justTapped = new Set(this.tapped); this.tapped.clear(); // a key pressed and let go between two frames still counts once
    if (!this.padWoke) for (let i = 0; i < 4; i++) if (Object.values(st['pad' + i]).some(Boolean)) { this.padWoke = true; Audio2.unlock(); }
    for (const d in st) for (const a in st[d]) if (st[d][a] && !(this.devPrev[d] && this.devPrev[d][a])) this.latched.add(d + '|' + a);
    for (const d in st) for (const a in st[d]) if (st[d][a] && !(this.devPrev[d] && this.devPrev[d][a])) this.lastDevice = d;
  },
  devHeld(dev, a) { return !!(this.devState[dev] && this.devState[dev][a]); },
  devPressed(dev, a) { return this.devHeld(dev, a) && !(this.devPrev[dev] && this.devPrev[dev][a]); },
  held(pi, a) { return this.owner[pi].some(d => this.devHeld(d, a)); },
  pressed(pi, a) { return this.owner[pi].some(d => this.devPressed(d, a) || this.latched.has(d + '|' + a)); },
  consume() { this.latched.clear(); }, // presses made during a hit-pause are kept until the game moves again
  // menus: any device, with key-repeat for directions
  menuDevs: null, // set while a split-screen menu half is reading only its own player's devices
  hasKeyboard(devs) { return !devs || devs.includes('k1') || devs.includes('k2'); },
  menu(a) {
    const all = this.menuDevs || ['k1', 'k2', 'pad0', 'pad1', 'pad2', 'pad3'], kb = this.hasKeyboard(this.menuDevs);
    let p = all.some(d => this.devPressed(d, a));
    if (a === 'confirm') p = all.some(d => this.devPressed(d, 'jump')) || kb && (this.keys.has('Enter') || (this.justTapped && this.justTapped.has('Enter'))) && !this._enterPrev;
    if (a === 'back') p = all.some(d => this.devPressed(d, 'back') || this.devPressed(d, 'pause')) || (kb && (this.keys.has('Escape') || (this.justTapped && this.justTapped.has('Escape'))) && !this._escPrev); // B on a controller, Esc on the keyboard
    if (a === 'alt') p = all.some(d => d.startsWith('pad') && this.devPressed(d, 'attack')) || (kb && !!this.justTapped && this.justTapped.has('KeyX')); // X: drop
    if (a === 'alt2') p = all.some(d => d.startsWith('pad') && this.devPressed(d, 'tool')) || (kb && !!this.justTapped && (this.justTapped.has('Delete') || this.justTapped.has('KeyY'))); // Y: destroy
    if (['up', 'down', 'left', 'right'].includes(a)) {
      const h = all.some(d => this.devHeld(d, a)), rk = a + (this.menuDevs ? this.menuDevs.join() : '');
      if (h) { this.repeat[rk] = (this.repeat[rk] || 0) + 1; if (this.repeat[rk] > 22 && this.repeat[rk] % 6 === 0) p = true; } else this.repeat[rk] = 0;
    }
    return p;
  },
  endFrame() { this._enterPrev = this.keys.has('Enter'); this._escPrev = this.keys.has('Escape'); this.click = null; },
  clickIn(r) { const c = this.click; return !!(c && r && c.x >= r.x && c.x < r.x + r.w && c.y >= r.y && c.y < r.y + r.h); },
  // local co-op device assignment
  assignP(n, dev) { for (let i = 0; i < 4; i++) this.owner[i] = this.owner[i].filter(d => d !== dev); this.owner[n] = [dev]; },
  releaseP(n) { this.owner[0].push(...this.owner[n]); this.owner[n] = []; },
  releaseP2() { this.owner = [['k1', 'k2', 'pad0', 'pad1', 'pad2', 'pad3'], [], [], []]; },
  joinCandidate() { // device that pressed jump this frame, not owned by P2
    for (const d of ['k2', 'k1', 'pad0', 'pad1', 'pad2', 'pad3']) if (!this.owner.slice(1).some(o => o.includes(d)) && (this.devPressed(d, 'jump') || this.devPressed(d, 'attack'))) return d; // only devices nobody else has taken
    return null;
  },
  takeText() { const t = this.textBuf; this.textBuf = []; return t; },
  devLabel(d) { return d === 'k1' ? 'Keyboard (WASD)' : d === 'k2' ? 'Keyboard (Arrows)' : 'Gamepad ' + (parseInt(d.slice(3)) + 1); }
};

function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => { });
  else document.exitFullscreen && document.exitFullscreen();
}
