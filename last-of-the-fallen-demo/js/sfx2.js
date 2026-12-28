// ===== Attack and pickup sounds: built from how the real thing sounds, then played back like an old console would =====
// Each sound is layered out of its real parts (air rushing past a blade, the bite, the thud, the ring of glass),
// then crunched to a low sample rate and few bits, the way a cartridge stored its samples. Several takes of each keep it from droning.
'use strict';
const SFX_RATE = 22050;
const Sfx2 = {
  bank: {}, last: {}, src: 1,
  rnd() { let t = this.src += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; },
  // ----- the parts sounds are made of: each adds into the buffer d -----
  // noise through a resonant filter whose pitch follows f(u), loudness a(u), u = 0..1 over the part
  air(d, at, dur, f, a, q, mode = 'band') {
    const s = Math.floor(at * SFX_RATE), n = Math.floor(dur * SFX_RATE); let lo = 0, bd = 0;
    for (let i = 0; i < n && s + i < d.length; i++) { const u = i / n, k = 2 * Math.sin(Math.PI * Math.min(f(u), SFX_RATE / 6.5) / SFX_RATE), x = this.rnd() * 2 - 1; lo += k * bd; const hi = x - lo - q * bd; bd += k * hi; d[s + i] += (mode === 'high' ? hi : mode === 'low' ? lo : bd) * a(u); }
  },
  // the noise channel of an 8-bit console: random steps held for a while, the hold time following hz(u)
  chip(d, at, dur, hz, a) {
    const s = Math.floor(at * SFX_RATE), n = Math.floor(dur * SFX_RATE); let ph = 1, v = 0;
    for (let i = 0; i < n && s + i < d.length; i++) { const u = i / n; ph += hz(u) / SFX_RATE; if (ph >= 1) { ph -= Math.floor(ph); v = Math.round((this.rnd() * 2 - 1) * 3) / 3; } d[s + i] += v * a(u); }
  },
  // a falling drum-like thud, pushed until it is a little rough
  thud(d, at, dur, f0, f1, vol) {
    const s = Math.floor(at * SFX_RATE), n = Math.floor(dur * SFX_RATE); let ph = 0;
    for (let i = 0; i < n && s + i < d.length; i++) { const u = i / n; ph += f1 * Math.pow(f0 / f1, 1 - Math.min(1, u * 2.2)) / SFX_RATE; d[s + i] += Math.tanh(Math.sin(ph * 2 * Math.PI) * 1.8) * vol * Math.min(1, i / 40) * Math.pow(1 - u, 2); }
  },
  // something struck and left to ring: partials that do not line up, like real glass or steel, the high ones dying first
  ring(d, at, dur, f, parts, vol) {
    const s = Math.floor(at * SFX_RATE), n = Math.floor(dur * SFX_RATE);
    parts.forEach(([r, g], k) => { const w = 2 * Math.PI * f * r / SFX_RATE; if (f * r > SFX_RATE * 0.45) return; for (let i = 0; i < n && s + i < d.length; i++) d[s + i] += Math.sin(w * i) * g * vol * Math.exp(-i / n * (4 + k * 3)) * Math.min(1, i / 12); });
  },
  // the pulse channel, for the game-like part of a pickup
  pulse(d, at, dur, f, duty, vol) {
    const s = Math.floor(at * SFX_RATE), n = Math.floor(dur * SFX_RATE); let ph = 0;
    for (let i = 0; i < n && s + i < d.length; i++) { ph = (ph + f / SFX_RATE) % 1; d[s + i] += ((ph < duty ? 1 : 0) - duty) * vol * Math.round(Math.pow(1 - i / n, 1.4) * 8) / 8; }
  },
  // level it, crunch it, and take the click off both ends
  crunch(d, peak, bits, hold) {
    let m = 0, mean = 0; for (const v of d) mean += v; mean /= d.length; for (let i = 0; i < d.length; i++) { d[i] -= mean; m = Math.max(m, Math.abs(d[i])); }
    const L = Math.pow(2, bits - 1); let h = 0; for (let i = 0; i < d.length; i++) { if (i % hold === 0) h = Math.round(d[i] / (m || 1) * L) / L; d[i] = h * peak * Math.min(1, i / 10, (d.length - 1 - i) / 60); }
    return d;
  },
  make: {
    // a blade through the air: the rush climbs as the arm speeds up, then falls away
    swing(S, d, k) {
      const top = [2300, 2700, 2050, 2500][k], arc = u => Math.sin(Math.PI * Math.pow(u, 0.72));
      S.air(d, 0, 0.17, u => 480 + (top - 480) * arc(u), u => Math.pow(arc(u), 2) * 0.9, 0.42);
      S.air(d, 0.02, 0.11, () => 3100, u => Math.pow(Math.sin(Math.PI * u), 3) * 0.2, 0.9, 'high');
      S.chip(d, 0.015, 0.12, u => 1800 + 6200 * arc(u), u => Math.pow(arc(u), 2) * 0.16);
      return [0.24, 6, 2];
    },
    // the blade landing: the edge, a ragged tear, and the weight of the blow
    hit(S, d, k) {
      const p = [1, 1.12, 0.9, 1.05][k], tear = u => Math.pow(1 - u, 1.6) * (0.45 + 0.55 * Math.abs(Math.sin(u * (21 + k * 3))));
      S.air(d, 0, 0.035, () => 3000, u => Math.pow(1 - u, 2) * 0.8, 0.8, 'high');
      S.air(d, 0.004, 0.13, u => (2300 - 1500 * u) * p, u => tear(u) * 1.0, 0.5);
      S.chip(d, 0, 0.1, u => (7000 * Math.pow(1 - u, 2) + 700) * p, u => Math.pow(1 - u, 1.5) * 0.42);
      S.thud(d, 0.003, 0.13, 170 * p, 52, 0.75);
      return [0.6, 6, 2];
    },
    // a critical hit: the same blow, heavier, with the steel left ringing
    crit(S, d, k) {
      S.make.hit(S, d, k); S.thud(d, 0.004, 0.2, 140, 38, 0.8); S.chip(d, 0.03, 0.18, u => 3600 * Math.pow(1 - u, 2) + 300, u => Math.pow(1 - u, 2) * 0.35);
      S.ring(d, 0.004, 0.3, 1480 + k * 90, [[1, 0.5], [1.51, 0.42], [2.34, 0.3], [3.17, 0.2]], 0.42);
      return [0.72, 6, 2];
    },
    // a monster coming apart: a last crunch, then it crumbles away
    kill(S, d, k) {
      S.chip(d, 0, 0.3, u => 5200 * Math.pow(1 - u, 2.4) + 260, u => Math.pow(1 - u, 1.4) * 0.6);
      S.air(d, 0, 0.32, u => 1500 - 1200 * u, u => Math.pow(1 - u, 1.8) * (0.6 + 0.4 * Math.sin(u * 47)) * 0.9, 0.6);
      S.thud(d, 0, 0.24, 130, 34, 0.9);
      return [0.55, 6, 2];
    },
    // a shard of glimmer: a small clink of glass over two quick notes. Eight steps, each a little higher, for picking up a run of them
    pick(S, d, k) {
      const f = 784 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][k] / 12), G2 = [[1, 0.6], [2.32, 0.4], [4.25, 0.22]];
      S.air(d, 0, 0.008, () => 3200, u => (1 - u) * 0.5, 0.8, 'high');
      S.pulse(d, 0, 0.045, f, 0.25, 0.42); S.pulse(d, 0.045, 0.1, f * 1.4983, 0.25, 0.42);
      S.ring(d, 0, 0.14, f, G2, 0.5); S.ring(d, 0.045, 0.19, f * 1.4983, G2, 0.6);
      return [0.2, 6, 1];
    },
    // a great gleam: a handful of shards tumbling into your palm, up to a held note
    gem(S, d, k) {
      const G2 = [[1, 0.6], [2.32, 0.4], [4.25, 0.2]]; [0, 4, 7, 12, 16].forEach((n, i) => { const f = 784 * Math.pow(2, n / 12), at = i * 0.055; S.air(d, at, 0.007, () => 3200, u => (1 - u) * 0.4, 0.8, 'high'); S.pulse(d, at, i === 4 ? 0.22 : 0.055, f, 0.25, 0.36); S.ring(d, at, i === 4 ? 0.4 : 0.2, f, G2, 0.5); });
      return [0.26, 6, 1];
    },
    // a heart: two soft beats and a warm note rising
    heart(S, d, k) {
      S.thud(d, 0, 0.09, 120, 62, 0.8); S.thud(d, 0.1, 0.12, 105, 55, 0.65);
      [0, 5, 9].forEach((n, i) => { const f = 440 * Math.pow(2, n / 12); S.pulse(d, 0.07 + i * 0.06, i === 2 ? 0.2 : 0.07, f, 0.5, 0.28); S.ring(d, 0.07 + i * 0.06, 0.2, f, [[1, 0.6], [2, 0.2]], 0.4); });
      return [0.3, 6, 1];
    }
  },
  LEN: { swing: 0.18, hit: 0.17, crit: 0.32, kill: 0.34, pick: 0.25, gem: 0.66, heart: 0.42 },
  TAKES: { swing: 4, hit: 4, crit: 4, kill: 2, pick: 8, gem: 1, heart: 1 },
  render(name, k) { this.src = hashStr(name + k); const d = new Float32Array(Math.floor(this.LEN[name] * SFX_RATE)), [peak, bits, hold] = this.make[name](this, d, k); return this.crunch(d, peak, bits, hold); },
  buffer(ctx, name, k) { const key = name + k; if (!this.bank[key]) { const d = this.render(name, k), b = ctx.createBuffer(1, d.length, SFX_RATE); b.copyToChannel(d, 0); this.bank[key] = b; } return this.bank[key]; },
  take(name, t) {
    if (name === 'pick') { this.run = t - (this.runT ?? -9) < 0.9 ? Math.min((this.run || 0) + 1, 7) : 0; this.runT = t; return this.run; } // a run of shards climbs the scale
    const n = this.TAKES[name]; let k = Math.floor(Math.random() * n); if (n > 1 && k === this.last[name]) k = (k + 1) % n; return (this.last[name] = k);
  },
  play(name, vol) {
    const A = Audio2, c = A.ctx, t = c.currentTime, gap = name === 'pick' ? 0.05 : 0.03;
    if (A.sfxLast[name] && t - A.sfxLast[name] < gap) return; A.sfxLast[name] = t;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buffer(c, name, this.take(name, t)); g.gain.value = vol;
    if (name !== 'pick' && name !== 'gem' && name !== 'heart') s.playbackRate.value = 0.95 + Math.random() * 0.1; // pickups stay in tune
    s.connect(g); g.connect(A.sfx); if (name === 'pick' || name === 'gem') { const w = c.createGain(); w.gain.value = 0.18; g.connect(w); w.connect(A.rev); } s.start(t);
  }
};
{ const o = Audio2.fx; Audio2.fx = function (name, vol = 1) { if (!Sfx2.make[name]) return o.apply(this, arguments); if (this.ok) Sfx2.play(name, vol); }; }
