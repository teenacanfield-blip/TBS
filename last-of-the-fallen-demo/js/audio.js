// ===== Audio: procedural mellow score + synthesized sound effects (WebAudio) =====
'use strict';
const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], penta: [0, 3, 5, 7, 10], lydian: [0, 2, 4, 6, 7, 9, 11], major: [0, 2, 4, 5, 7, 9, 11], phryg: [0, 1, 3, 5, 7, 8, 10], locrian: [0, 1, 3, 5, 6, 8, 10] };
const SONGS = {
  title:    { tempo: 72, root: 50, scale: 'minor', prog: [0, 5, 2, 6], pad: 0.15, box: 0, bass: 0.08, drums: 0, choir: 0.06, snow: 1, melodyVol: 1.6,
              melody: [4, null, 2, 0, 2, null, 4, 7,   5, null, 4, 2, 0, null, null, null,   4, 2, 4, 7, 9, null, 7, null,   6, null, 4, 1, 4, null, null, null,
                       7, null, 9, 7, 4, null, 2, 4,   5, 4, 2, null, 0, null, 2, null,   2, 4, 7, null, 9, 11, 9, 7,   6, 4, 1, null, 0, null, null, null] },
  creation: { tempo: 56, root: 55, scale: 'lydian', prog: [0, 1, 4, 0], pad: 0.14, box: 0.65, bass: 0, drums: 0, choir: 0.08 },
  village:  { tempo: 70, root: 53, scale: 'major', prog: [0, 3, 5, 4], pad: 0.12, box: 0.6, bass: 0.12, drums: 0, choir: 0 },
  wilds0:   { tempo: 60, root: 50, scale: 'dorian', prog: [0, 3, 6, 4], pad: 0.15, box: 0.35, bass: 0.1, drums: 0, choir: 0 },
  wilds1:   { tempo: 54, root: 48, scale: 'minor', prog: [0, 5, 2, 6], pad: 0.17, box: 0.3, bass: 0.08, drums: 0, choir: 0.06 },
  wilds2:   { tempo: 58, root: 52, scale: 'dorian', prog: [0, 6, 5, 3], pad: 0.15, box: 0.4, bass: 0.1, drums: 0, choir: 0.04 },
  wilds3:   { tempo: 64, root: 45, scale: 'phryg', prog: [0, 1, 0, 6], pad: 0.16, box: 0.3, bass: 0.13, drums: 0, choir: 0.03 },
  wilds4:   { tempo: 50, root: 47, scale: 'minor', prog: [0, 5, 3, 1], pad: 0.18, box: 0.25, bass: 0.1, drums: 0, choir: 0.08 },
  dungeon:  { tempo: 66, root: 45, scale: 'minor', prog: [0, 0, 5, 6], pad: 0.13, box: 0.3, bass: 0.14, drums: 0.15, choir: 0 },
  boss:     { tempo: 96, root: 38, scale: 'locrian', prog: [0, 0, 1, 4], pad: 0.13, box: 0.42, bass: 0.26, drums: 0.9, choir: 0.16, arp: 1, drone: 0.22, dark: 1 },
  final:    { tempo: 100, root: 36, scale: 'locrian', prog: [0, 1, 0, 4], pad: 0.15, box: 0.5, bass: 0.28, drums: 1, choir: 0.2, arp: 1, drone: 0.28, dark: 1 },
  ending:   { tempo: 58, root: 53, scale: 'major', prog: [0, 4, 5, 3], pad: 0.15, box: 0.7, bass: 0.1, drums: 0, choir: 0.1 },
  silence:  { tempo: 60, root: 48, scale: 'minor', prog: [0], pad: 0, box: 0, bass: 0, drums: 0, choir: 0 }
};
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
// Recorded songs. Put the file at public/music/winters-edge.mp3 and it plays in these places;
// if the file is missing, the built-in music plays instead.
const FILE_TRACKS = { title: 'music/winters-edge.mp3', creation: 'music/winters-edge.mp3', village: 'music/winters-edge.mp3' };

const Audio2 = {
  ctx: null, ok: false, song: null, songName: '', step: 0, nextT: 0, rng: new RNG(7),
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); if (this.el && this.elUrl && this.el.paused && this.elFade > 0) { const p = this.el.play(); if (p && p.catch) p.catch(() => { }); } return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.8; this.master.connect(c.destination);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.connect(this.master);
    this.music = c.createGain(); this.music.connect(comp);
    this.sfx = c.createGain(); this.sfx.connect(comp);
    // reverb
    this.rev = c.createConvolver(); const len = c.sampleRate * 3.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.rev.buffer = ir; this.revGain = c.createGain(); this.revGain.gain.value = 0.55; this.rev.connect(this.revGain); this.revGain.connect(comp);
    // echo
    this.dly = c.createDelay(1.5); this.dly.delayTime.value = 0.42; const fb = c.createGain(); fb.gain.value = 0.38;
    const dlf = c.createBiquadFilter(); dlf.type = 'lowpass'; dlf.frequency.value = 2200;
    this.dly.connect(dlf); dlf.connect(fb); fb.connect(this.dly); dlf.connect(this.rev); this.dlyOut = dlf;
    const dg = c.createGain(); dg.gain.value = 0.5; dlf.connect(dg); dg.connect(comp);
    // noise
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noiseBuf = nb;
    this.ok = true; this.applyVolume();
    this.nextT = c.currentTime + 0.1;
    setInterval(() => this.schedule(), 40);
    if (this.pending) { const p = this.pending; this.pending = null; this.play(p); }
  },
  applyVolume() { if (this.el) this.el.volume = clamp(G.settings.music, 0, 1) * (this.elFade ?? 1); if (!this.ok) return; this.music.gain.setTargetAtTime(G.settings.music * 0.9, this.ctx.currentTime, 0.1); this.sfx.gain.setTargetAtTime(G.settings.sfx, this.ctx.currentTime, 0.05); },
  play(name) {
    if (this.songName === name) return;
    if (!this.ok) { this.pending = name; return; }
    this.songName = name; let s = SONGS[name] || SONGS.silence;
    const url = FILE_TRACKS[name];
    if (url && this.fileOk[url]) { s = SONGS.silence; this.fileIn(url, name); } else this.fileOut();
    const c = this.ctx; this.music.gain.setTargetAtTime(0.0001, c.currentTime, 0.4);
    setTimeout(() => { this.song = s; this.step = 0; this.chordIdx = 0; this.music.gain.setTargetAtTime(G.settings.music * 0.9, this.ctx.currentTime, 1.2); }, 900);
  },
  fileBad: {}, fileOk: {}, el: null, elFade: 0,
  fileIn(url, name) {
    if (!this.el) { this.el = new Audio(); this.el.loop = true; this.el.preload = 'auto';
      this.el.addEventListener('error', () => { const u = this.elUrl; this.fileBad[u] = true; this.elUrl = null; const n = this.songName; this.songName = ''; if (n) this.play(n); }); }
    if (this.elUrl !== url) { this.el.src = url; this.elUrl = url; }
    this.fade(1); const p = this.el.play(); if (p && p.catch) p.catch(() => { });
  },
  fileOut() { if (this.el && this.elUrl) this.fade(0, () => this.el.pause()); },
  fade(to, done) {
    clearInterval(this.fadeT); const step = to > this.elFade ? 0.04 : -0.04;
    this.fadeT = setInterval(() => { this.elFade = clamp(this.elFade + step, 0, 1); this.applyVolume(); if ((step > 0 && this.elFade >= to) || (step < 0 && this.elFade <= to)) { clearInterval(this.fadeT); done && done(); } }, 50);
  },
  degree(s, d, oct = 0) { const sc = SCALES[s.scale]; const n = sc.length; const o = Math.floor(d / n); return s.root + sc[((d % n) + n) % n] + 12 * (o + oct); },
  schedule() {
    if (!this.ok || !this.song) return;
    const c = this.ctx, s = this.song, spb = 60 / s.tempo / 4; // 16ths
    while (this.nextT < c.currentTime + 0.25) {
      const t = this.nextT, st = this.step % 64, bar = Math.floor(this.step / 16) % s.prog.length, chord = s.prog[bar];
      if (st % 16 === 0) { // new bar: pad chord
        if (s.pad > 0) for (const d of [0, 2, 4]) this.pad(mtof(this.degree(s, chord + d, -1)), t, spb * 16, s.pad);
        if (s.choir > 0 && this.rng.chance(s.dark ? 0.8 : 0.5)) this.choir(mtof(this.degree(s, chord + (s.dark ? 4 : 4), s.dark ? 1 : 0)), t, spb * 16, s.choir);
        if (s.drone) this.drone(mtof(s.root - 12), t, spb * 16, s.drone);
      }
      if (s.bass > 0 && (st % 8 === 0 || (s.drums > 0.5 && st % 4 === 2 && this.rng.chance(0.4)))) this.bass(mtof(this.degree(s, chord, -2)), t, spb * (s.drums > 0.5 ? 3 : 7), s.bass);
      if (s.melody && st % 2 === 0) { const n = s.melody[(this.step >> 1) % s.melody.length]; if (n !== null && n !== undefined) { this.box(mtof(this.degree(s, n, 1)), t, s.melodyVol); if (this.rng.chance(0.35)) this.box(mtof(this.degree(s, n, 2)), t + 0.01, s.melodyVol * 0.25); } }
      if (s.snow && this.rng.chance(0.05)) this.box(mtof(this.degree(s, chord + this.rng.pick([7, 9, 11, 14]), 2)), t, 0.22);
      if (s.box > 0) {
        const dens = s.arp ? 0.55 : 0.16;
        if ((s.arp ? st % 2 === 0 : true) && this.rng.chance(dens)) {
          const d = chord + this.rng.pick(s.dark ? [0, 1, 4, 0, 3, 7, 1] : [0, 2, 4, 7, 4, 2, 9]);
          this.box(mtof(this.degree(s, d, s.arp ? 0 : 1)), t, s.box * (s.arp ? 0.5 : 1));
        }
      }
      if (s.drums > 0) {
        if (s.dark) { const q = st % 16; if (q === 0 || q === 3 || q === 8 || q === 11) this.kick(t, s.drums * (q % 8 === 0 ? 1.1 : 0.7)); if (q === 12 && this.rng.chance(0.6)) this.snare(t, s.drums * 0.5); if (st % 4 === 2 && this.rng.chance(0.35)) this.tick(t, 0.08 * s.drums); }
        else if (s.drums > 0.5) { if (st % 8 === 0 || st % 16 === 10) this.kick(t, s.drums); if (st % 8 === 4) this.snare(t, s.drums * 0.6); if (st % 2 === 1 && this.rng.chance(0.5)) this.tick(t, 0.12 * s.drums); }
        else { if (st % 16 === 0) this.kick(t, s.drums * 2); if (st % 16 === 8 && this.rng.chance(0.4)) this.tick(t, 0.2); }
      }
      this.step++; this.nextT += spb;
    }
  },
  env(g, t, a, peak, dur, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + Math.max(a, dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel); },
  pad(f, t, dur, vol) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.4;
    for (const det of [-7, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 2.2); }
    lp.connect(g); g.connect(this.music); g.connect(this.rev); this.env(g, t, dur * 0.35, vol * 0.25, dur, 2);
  },
  choir(f, t, dur, vol) {
    const c = this.ctx, g = c.createGain(), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 800; bp.Q.value = 2;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5; lg.gain.value = 3; lfo.connect(lg); lg.connect(o.detune);
    o.connect(bp); bp.connect(g); g.connect(this.rev); this.env(g, t, dur * 0.4, vol, dur, 2.5); o.start(t); lfo.start(t); o.stop(t + dur + 3); lfo.stop(t + dur + 3);
  },
  drone(f, t, dur, vol) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.Q.value = 6;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 120; lfo.connect(lg); lg.connect(lp.frequency);
    for (const det of [-14, 0, 9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 1.6); }
    lp.connect(g); g.connect(this.music); g.connect(this.rev); this.env(g, t, 0.8, vol * 0.3, dur, 1.4); lfo.start(t); lfo.stop(t + dur + 1.6);
  },
  box(f, t, vol) {
    const c = this.ctx, g = c.createGain(); const o = c.createOscillator(), o2 = c.createOscillator(); o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2.001;
    const g2 = c.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(g); o.connect(g); g.connect(this.music); g.connect(this.rev); g.connect(this.dly);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09 * vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.start(t); o2.start(t); o.stop(t + 1.7); o2.stop(t + 1.7);
  },
  bass(f, t, dur, vol) {
    const c = this.ctx, g = c.createGain(), o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(this.music);
    this.env(g, t, 0.02, vol * 0.5, dur, 0.3); o.start(t); o.stop(t + dur + 0.4);
  },
  kick(t, vol) { const c = this.ctx, g = c.createGain(), o = c.createOscillator(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.25); o.connect(g); g.connect(this.music); g.gain.setValueAtTime(0.5 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.start(t); o.stop(t + 0.45); },
  snare(t, vol) { this.noise(t, 0.18, 1800, 'bandpass', 0.25 * vol, this.music); },
  tick(t, vol) { this.noise(t, 0.04, 7000, 'highpass', vol, this.music); },
  noise(t, dur, freq, type, vol, dest, sweepTo) {
    const c = this.ctx, src = c.createBufferSource(); src.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || this.sfx); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05); return g;
  },
  tone(t, f0, f1, dur, type, vol, toRev) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(this.sfx); if (toRev) g.connect(this.rev); o.start(t); o.stop(t + dur + 0.05);
  },
  sfxLast: {},
  fx(name, vol = 1) {
    if (!this.ok) return; const c = this.ctx, t = c.currentTime;
    if (this.sfxLast[name] && t - this.sfxLast[name] < 0.03) return; this.sfxLast[name] = t;
    const v = vol;
    switch (name) {
      case 'jump': this.tone(t, 260, 520, 0.09, 'triangle', 0.12 * v); this.noise(t, 0.08, 2500, 'highpass', 0.05 * v); break;
      case 'land': this.noise(t, 0.08, 400, 'lowpass', 0.18 * v); break;
      case 'step': this.noise(t, 0.03, 900, 'lowpass', 0.05 * v); break;
      case 'swing': this.noise(t, 0.12, 4000, 'bandpass', 0.2 * v, null, 900); break;
      case 'hit': { const p = 0.85 + Math.random() * 0.3; this.noise(t, 0.09, 6500 * p, 'highpass', 0.32 * v, null, 1600 * p); this.noise(t + 0.01, 0.07, 1100 * p, 'bandpass', 0.38 * v, null, 500); this.tone(t + 0.01, 130 * p, 48, 0.09, 'sine', 0.16 * v); break; } // a blade cutting in: a sharp swish, the bite, and a soft thud, no beep
      case 'clank': this.tone(t, 900, 850, 0.15, 'square', 0.06 * v, true); this.noise(t, 0.05, 5000, 'highpass', 0.15 * v); break;
      case 'kill': this.tone(t, 500, 90, 0.3, 'sawtooth', 0.08 * v); this.noise(t, 0.3, 900, 'lowpass', 0.25 * v); for (let i = 0; i < 3; i++) this.tone(t + 0.06 * i, 1200 + i * 400, 1300 + i * 400, 0.2, 'sine', 0.04 * v, true); break;
      case 'hurt': this.tone(t, 160, 50, 0.3, 'sawtooth', 0.18 * v); this.noise(t, 0.25, 600, 'lowpass', 0.4 * v); break;
      case 'heal': for (let i = 0; i < 5; i++) this.tone(t + i * 0.07, 440 * Math.pow(1.26, i), 440 * Math.pow(1.26, i), 0.4, 'sine', 0.06 * v, true); break;
      case 'focus': this.tone(t, 200, 400, 0.6, 'sine', 0.04 * v, true); break;
      case 'gleam': { this.gN = (t - (this.gT || 0) < 1.3) ? Math.min((this.gN || 0) + 1, 12) : 0; this.gT = t; const f = mtof(76 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][this.gN]); this.tone(t, f, f, 0.35, 'sine', 0.07 * v, true); this.tone(t, f * 2, f * 2, 0.15, 'triangle', 0.02 * v); break; }
      case 'coin': this.tone(t, 1320, 1320, 0.08, 'square', 0.04 * v); this.tone(t + 0.06, 1760, 1760, 0.18, 'sine', 0.06 * v, true); break;
      case 'dash': this.noise(t, 0.2, 3000, 'bandpass', 0.22 * v, null, 400); break;
      case 'lever': this.tone(t, 220, 140, 0.1, 'square', 0.1 * v); this.noise(t, 0.1, 800, 'lowpass', 0.3 * v); break;
      case 'door': this.noise(t, 0.9, 200, 'lowpass', 0.35 * v); this.tone(t, 70, 50, 0.9, 'triangle', 0.15 * v); break;
      case 'solve': [0, 4, 7, 12, 16].forEach((s, i) => this.tone(t + i * 0.09, mtof(72 + s), mtof(72 + s), 0.9, 'sine', 0.07 * v, true)); break;
      case 'wrong': this.tone(t, 300, 200, 0.25, 'square', 0.06 * v); this.tone(t + 0.12, 220, 150, 0.3, 'square', 0.06 * v); break;
      case 'crystal': this.tone(t, 1400, 1400, 0.5, 'sine', 0.08 * v, true); this.tone(t, 2100, 2100, 0.4, 'sine', 0.04 * v, true); break;
      case 'fire': this.noise(t, 0.5, 600, 'lowpass', 0.3 * v, null, 2000); break;
      case 'shrine': [0, 7, 12, 16, 19].forEach((s, i) => this.tone(t + i * 0.12, mtof(60 + s), mtof(60 + s), 1.6, 'sine', 0.06 * v, true)); break;
      case 'levelup': [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((s, i) => this.tone(t + i * 0.07, mtof(67 + s), mtof(67 + s), 0.6, 'triangle', 0.06 * v, true)); break;
      case 'chest': [0, 5, 9, 12].forEach((s, i) => this.tone(t + i * 0.1, mtof(65 + s), mtof(65 + s), 0.8, 'sine', 0.07 * v, true)); break;
      case 'menu': this.tone(t, 880, 880, 0.04, 'square', 0.03 * v); break;
      case 'select': this.tone(t, 660, 990, 0.12, 'triangle', 0.08 * v, true); break;
      case 'shoot': this.tone(t, 700, 300, 0.2, 'sine', 0.07 * v, true); break;
      case 'boom': this.noise(t, 0.8, 300, 'lowpass', 0.5 * v); this.tone(t, 90, 30, 0.7, 'sine', 0.3 * v); break;
      case 'roar': this.noise(t, 1.4, 300, 'lowpass', 0.4 * v, null, 120); this.tone(t, 110, 52, 1.4, 'sawtooth', 0.12 * v); this.tone(t, 117, 49, 1.4, 'sawtooth', 0.1 * v); break;
      case 'screech': this.noise(t, 1.1, 2600, 'bandpass', 0.35 * v, null, 700); for (const d of [0, 23, -31]) this.tone(t, 1100 + d, 340 + d, 1.1, 'sawtooth', 0.05 * v, true); this.tone(t, 90, 40, 1.2, 'sawtooth', 0.14 * v); break;
      case 'heartbeat': this.tone(t, 62, 38, 0.18, 'sine', 0.5 * v); this.tone(t + 0.2, 56, 34, 0.22, 'sine', 0.38 * v); break;
      case 'whisper': { const g = this.noise(t, 1.6, 1900, 'bandpass', 0.0001, this.rev); g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); for (let i = 0; i < 6; i++) g.gain.linearRampToValueAtTime((0.04 + Math.random() * 0.05) * v, t + 0.12 + i * 0.22); g.gain.linearRampToValueAtTime(0.0001, t + 1.6); break; }
      case 'stinger': [0, 1, 6, 11, 13].forEach((s2, i) => this.tone(t + i * 0.02, mtof(45 + s2), mtof(44.6 + s2), 2.4, 'sawtooth', 0.035 * v, true)); this.tone(t, 55, 41, 2.2, 'sine', 0.3 * v); break;
      case 'drone': this.tone(t, 41, 40, 6, 'sawtooth', 0.06 * v, true); this.tone(t, 41.6, 40.4, 6, 'sawtooth', 0.05 * v, true); break;
      case 'dissolve': this.noise(t, 3, 3000, 'lowpass', 0.3 * v, null, 120); [0, 3, 7, 12].forEach((s2, i) => this.tone(t + i * 0.25, mtof(62 + s2), mtof(62 + s2), 1.6, 'sine', 0.04 * v, true)); break;
      case 'bell': [1, 2.76, 5.4].forEach((m, i) => this.tone(t, 160 * m, 160 * m, 2.5 - i * 0.6, 'sine', 0.12 / (i + 1) * v, true)); break;
      case 'crumble': this.noise(t, 0.4, 500, 'lowpass', 0.25 * v); break;
      case 'pet': this.tone(t, 900, 1300, 0.12, 'sine', 0.06 * v, true); break;
      case 'petdie': this.tone(t, 700, 200, 0.6, 'sine', 0.08 * v, true); break;
      case 'tick': this.tone(t, 1600, 1600, 0.03, 'square', 0.025 * v); break;
      case 'break': this.noise(t, 0.5, 700, 'lowpass', 0.45 * v); this.tone(t, 120, 60, 0.3, 'square', 0.08 * v); break;
    }
  }
};

// check once, at startup, whether a recorded song file exists; until then the built-in music plays
for (const url of new Set(Object.values(FILE_TRACKS))) {
  try { fetch(url, { method: 'HEAD' }).then(r => { if (!r.ok) { Audio2.fileBad[url] = true; return; } Audio2.fileOk[url] = true; const cur = Audio2.songName; if (cur && FILE_TRACKS[cur] === url) { Audio2.songName = ''; Audio2.play(cur); } }).catch(() => { Audio2.fileBad[url] = true; }); } catch (e) { Audio2.fileBad[url] = true; }
}
// any first touch, click, key or gamepad press starts the sound
for (const ev of ['pointerdown', 'touchstart', 'click', 'keydown']) window.addEventListener(ev, () => Audio2.unlock(), { capture: true });
