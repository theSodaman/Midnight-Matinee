// All sound is synthesised live with the Web Audio API: effects, ambience, engine, and an original generative score.
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class Audio {
  constructor() { this.ctx = null; this.ok = false; this.vol = { master: 0.8, music: 0.6, sfx: 0.9 }; this.listener = { x: 0, y: 0, z: 0, rx: 1, rz: 0 }; this.loops = {}; this.music = null; this.intensity = 0; this._int = 0; this.muted = false; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; const c = this.ctx = new C();
      this.master = c.createGain(); this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 5; this.comp.attack.value = 0.003; this.comp.release.value = 0.2;
      this.master.connect(this.comp); this.comp.connect(c.destination);
      this.sfx = c.createGain(); this.mus = c.createGain(); this.amb = c.createGain(); this.sfx.connect(this.master); this.mus.connect(this.master); this.amb.connect(this.master);
      const len = c.sampleRate * 2; this.noiseBuf = c.createBuffer(1, len, c.sampleRate); const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const il = c.sampleRate * 2.4; const ir = c.createBuffer(2, il, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < il; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / il, 2.6); }
      this.rev = c.createConvolver(); this.rev.buffer = ir; this.revGain = c.createGain(); this.revGain.gain.value = 0.5; this.rev.connect(this.revGain); this.revGain.connect(this.master);
      this.ok = true; this.applyVol(); if (c.state === 'suspended') c.resume().catch(() => {});
    } catch (e) { this.ok = false; }
  }
  applyVol() { if (!this.ok) return; this.master.gain.value = this.muted ? 0 : this.vol.master; this.mus.gain.value = this.vol.music * 0.55; this.sfx.gain.value = this.vol.sfx; this.amb.gain.value = this.vol.sfx * 0.8; }
  setListener(p, yaw) { const l = this.listener; l.x = p.x; l.y = p.y; l.z = p.z; l.rx = Math.cos(yaw); l.rz = -Math.sin(yaw); }
  _at(pos, ref = 6) { if (!pos) return { g: 1, pan: 0 }; const l = this.listener; const dx = pos.x - l.x, dy = pos.y - l.y, dz = pos.z - l.z; const d = Math.hypot(dx, dy, dz); return { g: Math.min(1, ref / (ref + d * d * 0.12 + d * 0.5)), pan: d > 0.3 ? Math.max(-1, Math.min(1, (dx * l.rx + dz * l.rz) / d)) : 0, d }; }
  _out(pos, gain, rev = 0.15, ref = 6, bus) { const c = this.ctx; const a = this._at(pos, ref); const g = c.createGain(); g.gain.value = gain * a.g; let node = g;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = a.pan * 0.85; g.connect(p); node = p; } node.connect(bus || this.sfx); if (rev > 0) { const r = c.createGain(); r.gain.value = rev; node.connect(r); r.connect(this.rev); } return g; }
  noise(o) { if (!this.ok) return; const c = this.ctx, t = c.currentTime + (o.delay || 0); const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; s.playbackRate.value = o.rate || 1;
    const f = c.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.setValueAtTime(o.f0 || 2000, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur); f.Q.value = o.q || 0.7;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + (o.att || 0.002)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    s.connect(f); f.connect(g); g.connect(this._out(o.pos, o.gain || 0.5, o.rev, o.ref, o.bus)); s.start(t, Math.random()); s.stop(t + o.dur + 0.05); }
  tone(o) { if (!this.ok) return; const c = this.ctx, t = c.currentTime + (o.delay || 0); const s = c.createOscillator(); s.type = o.wave || 'sine'; s.frequency.setValueAtTime(o.f0, t); if (o.f1) s.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + (o.att || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    let n = s; if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; s.connect(f); n = f; } n.connect(g); g.connect(this._out(o.pos, o.gain || 0.3, o.rev, o.ref, o.bus)); s.start(t); s.stop(t + o.dur + 0.05); }
  // ----- effects -----
  shot(kind, pos) { const far = pos ? 14 : 6;
    if (kind === 'sup') { this.noise({ pos, f0: 3800, f1: 600, dur: 0.11, gain: 0.5, type: 'bandpass', q: 1.2, rev: 0.08, ref: far }); this.tone({ pos, f0: 170, f1: 60, dur: 0.07, gain: 0.35, ref: far }); this.noise({ pos, f0: 7000, dur: 0.03, gain: 0.25, type: 'highpass', delay: 0.01, ref: far }); }
    else if (kind === 'smg') { this.noise({ pos, f0: 5200, f1: 500, dur: 0.16, gain: 0.85, rev: 0.3, ref: far }); this.tone({ pos, f0: 210, f1: 55, dur: 0.11, gain: 0.6, wave: 'triangle', ref: far }); this.noise({ pos, f0: 900, f1: 200, dur: 0.35, gain: 0.25, rev: 0.6, delay: 0.03, ref: far }); }
    else if (kind === 'rifle') { this.noise({ pos, f0: 4200, f1: 350, dur: 0.22, gain: 0.9, rev: 0.4, ref: 20 }); this.tone({ pos, f0: 150, f1: 45, dur: 0.16, gain: 0.6, wave: 'triangle', ref: 20 }); this.noise({ pos, f0: 700, f1: 150, dur: 0.5, gain: 0.3, rev: 0.7, delay: 0.04, ref: 20 }); }
    else if (kind === 'revolver') { this.noise({ pos, f0: 3000, f1: 260, dur: 0.3, gain: 1.0, rev: 0.5, ref: 20 }); this.tone({ pos, f0: 120, f1: 38, dur: 0.24, gain: 0.8, wave: 'triangle', ref: 20 }); this.noise({ pos, f0: 500, f1: 120, dur: 0.8, gain: 0.35, rev: 0.8, delay: 0.05, ref: 20 }); } }
  dry() { this.tone({ f0: 1400, f1: 900, dur: 0.03, gain: 0.25, wave: 'square' }); }
  reload(step) { const f = [900, 500, 1300][step % 3]; this.noise({ f0: f * 3, f1: f, dur: 0.06, gain: 0.3, type: 'bandpass', q: 3 }); this.tone({ f0: f, f1: f * 0.6, dur: 0.04, gain: 0.15, wave: 'square', lp: 2500 }); }
  shell() { this.tone({ f0: 4200 + Math.random() * 1500, f1: 3000, dur: 0.05, gain: 0.05, wave: 'triangle' }); }
  impact(surf, pos) { if (surf === 1) { this.tone({ pos, f0: 2400 + Math.random() * 1800, f1: 1200, dur: 0.18, gain: 0.22, wave: 'triangle', rev: 0.3 }); this.noise({ pos, f0: 6000, dur: 0.04, gain: 0.3, type: 'highpass' }); }
    else if (surf === 7) this.noise({ pos, f0: 700, f1: 200, dur: 0.1, gain: 0.5 }); else this.noise({ pos, f0: surf === 2 ? 1200 : 2400, f1: 300, dur: 0.12, gain: 0.4, rev: 0.2 }); }
  whiz(pos) { this.noise({ pos, f0: 5000, f1: 1500, dur: 0.14, gain: 0.25, type: 'bandpass', q: 6 }); }
  step(surf, v) { const f = [900, 1700, 650, 420, 800, 1400, 2000, 600][surf] || 800; this.noise({ f0: f * 1.6, f1: f * 0.45, dur: surf === 3 ? 0.14 : 0.09, gain: 0.16 * v + 0.02, type: surf === 1 ? 'bandpass' : 'lowpass', q: surf === 1 ? 4 : 0.8, rev: 0.12 });
    if (surf === 1) this.tone({ f0: 260, f1: 180, dur: 0.07, gain: 0.05 * v }); else this.tone({ f0: 90, f1: 50, dur: 0.06, gain: 0.12 * v }); }
  jump() { this.noise({ f0: 500, f1: 1200, dur: 0.1, gain: 0.08 }); }
  land(surf, v) { this.step(surf, 1); this.tone({ f0: 80, f1: 38, dur: 0.14, gain: Math.min(0.5, v * 0.03) }); }
  mantle() { this.noise({ f0: 600, f1: 250, dur: 0.25, gain: 0.14 }); }
  hurt() { this.tone({ f0: 180, f1: 70, dur: 0.18, gain: 0.4, wave: 'sawtooth', lp: 900 }); this.noise({ f0: 1500, f1: 300, dur: 0.1, gain: 0.3 }); }
  door(pos) { this.noise({ pos, f0: 300, f1: 1400, dur: 0.45, gain: 0.25, type: 'bandpass', q: 2, rev: 0.3 }); this.tone({ pos, f0: 70, f1: 110, dur: 0.4, gain: 0.12, wave: 'sawtooth', lp: 500 }); }
  pickup() { this.tone({ f0: 880, dur: 0.09, gain: 0.16, wave: 'triangle' }); this.tone({ f0: 1320, dur: 0.14, gain: 0.16, wave: 'triangle', delay: 0.07 }); }
  ui(k = 0) { this.tone({ f0: [520, 780, 330][k], dur: 0.06, gain: 0.12, wave: 'triangle' }); }
  beep(f = 1200, dur = 0.07, gain = 0.12) { this.tone({ f0: f, dur, gain, wave: 'square', lp: 4000 }); }
  radio() { this.noise({ f0: 2600, dur: 0.07, gain: 0.12, type: 'bandpass', q: 5 }); this.tone({ f0: 1900, dur: 0.04, gain: 0.05, wave: 'square', delay: 0.02 }); }
  objective() { [0, 4, 7].forEach((s, i) => this.tone({ f0: mtof(74 + s), dur: 0.5, gain: 0.1, wave: 'triangle', delay: i * 0.09, rev: 0.5 })); }
  alarmHit() { this.tone({ f0: 760, f1: 520, dur: 0.5, gain: 0.2, wave: 'sawtooth', lp: 1800, rev: 0.5 }); }
  whipCrack(pos) { this.noise({ pos, f0: 9000, f1: 2500, dur: 0.05, gain: 1.0, type: 'highpass', rev: 0.55, ref: 25 }); this.noise({ pos, f0: 2200, f1: 500, dur: 0.12, gain: 0.5, rev: 0.6, ref: 25 }); this.tone({ pos, f0: 1800, f1: 300, dur: 0.035, gain: 0.5, wave: 'square', ref: 25 }); }
  whipSwish() { this.noise({ f0: 500, f1: 3800, dur: 0.16, gain: 0.25, type: 'bandpass', q: 2.5 }); }
  rope() { this.tone({ f0: 140 + Math.random() * 40, f1: 110, dur: 0.3, gain: 0.1, wave: 'sawtooth', lp: 600 }); }
  stone(pos, big = 1) { this.noise({ pos, f0: 400 * big, f1: 60, dur: 0.9 * big, gain: 0.6, rev: 0.6, ref: 20 }); this.tone({ pos, f0: 70, f1: 30, dur: 0.7 * big, gain: 0.5, wave: 'triangle', ref: 20 }); }
  explosion(pos, big = 1) { this.noise({ pos, f0: 2500, f1: 50, dur: 1.4 * big, gain: 1.2, rev: 0.7, ref: 40 }); this.tone({ pos, f0: 95, f1: 24, dur: 1.0 * big, gain: 1.0, wave: 'triangle', ref: 40 }); this.noise({ pos, f0: 6000, f1: 800, dur: 0.25, gain: 0.5, type: 'highpass', ref: 40 }); }
  crash(v = 1) { this.noise({ f0: 2200, f1: 150, dur: 0.35, gain: Math.min(1, 0.4 * v), rev: 0.3 }); this.tone({ f0: 130, f1: 45, dur: 0.25, gain: Math.min(0.9, 0.5 * v), wave: 'triangle' }); this.tone({ f0: 900 + Math.random() * 600, f1: 400, dur: 0.2, gain: 0.12 * v, wave: 'square', lp: 2500 }); }
  glass(pos) { for (let i = 0; i < 6; i++) this.tone({ pos, f0: 2500 + Math.random() * 5000, dur: 0.12 + Math.random() * 0.2, gain: 0.08, wave: 'triangle', delay: Math.random() * 0.15, rev: 0.4 }); this.noise({ pos, f0: 7000, dur: 0.2, gain: 0.4, type: 'highpass' }); }
  grunt(pos) { this.tone({ pos, f0: 150 + Math.random() * 50, f1: 85, dur: 0.22, gain: 0.3, wave: 'sawtooth', lp: 700 }); }
  // ----- continuous loops -----
  loop(name, o) { if (!this.ok) return null; if (this.loops[name]) return this.loops[name]; const c = this.ctx; const g = c.createGain(); g.gain.value = 0; g.connect(o.bus === 'sfx' ? this.sfx : this.amb); const L = { g, nodes: [], f: null, osc: [] };
    if (o.kind === 'noise') { const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const f = c.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.value = o.f || 800; f.Q.value = o.q || 0.5; s.connect(f); f.connect(g); s.start(); L.nodes.push(s); L.f = f; }
    else { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.f || 600; f.connect(g); L.f = f; for (const [wave, mul, lvl] of o.osc) { const s = c.createOscillator(); s.type = wave; s.frequency.value = 60 * mul; const og = c.createGain(); og.gain.value = lvl; s.connect(og); og.connect(f); s.start(); L.osc.push({ s, mul }); L.nodes.push(s); }
      if (o.noise) { const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 180; const ng = c.createGain(); ng.gain.value = o.noise; s.connect(nf); nf.connect(ng); ng.connect(g); s.start(); L.nodes.push(s); L.nf = nf; } }
    return (this.loops[name] = L); }
  setLoop(name, gain, freq, cutoff) { const L = this.loops[name]; if (!L) return; const t = this.ctx.currentTime; L.g.gain.setTargetAtTime(gain, t, 0.08); if (freq !== undefined) for (const o of L.osc) o.s.frequency.setTargetAtTime(freq * o.mul, t, 0.05); if (cutoff !== undefined && L.f) L.f.frequency.setTargetAtTime(cutoff, t, 0.08); }
  stopLoops() { for (const k in this.loops) { const L = this.loops[k]; try { L.g.gain.value = 0; L.nodes.forEach((n) => n.stop()); L.g.disconnect(); } catch (_) {} } this.loops = {}; }
  // ----- music: small step sequencer with layered original cues -----
  playMusic(name) { if (this.music && this.music.name === name) return; this.stopMusic(); if (!this.ok || !SONGS[name]) return; this.music = { name, song: SONGS[name], step: 0, next: this.ctx.currentTime + 0.1 }; }
  stopMusic() { this.music = null; }
  _note(inst, midi, t, dur, gain) { const c = this.ctx; const f = mtof(midi); const g = c.createGain(); g.connect(this.mus); const rv = c.createGain(); rv.gain.value = inst.rev || 0.25; g.connect(rv); rv.connect(this.rev);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(inst.lp0 || 2000, t); if (inst.lp1) lp.frequency.exponentialRampToValueAtTime(inst.lp1, t + dur); lp.Q.value = inst.q || 0.7; lp.connect(g);
    for (const [wave, det, lvl] of inst.osc) { const o = c.createOscillator(); o.type = wave; o.frequency.value = f * det; const og = c.createGain(); og.gain.value = lvl; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + (inst.rel || 0.1) + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + (inst.att || 0.005)); if (inst.pluck) g.gain.exponentialRampToValueAtTime(0.0001, t + dur + (inst.rel || 0.1)); else { g.gain.setValueAtTime(gain, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + (inst.rel || 0.1)); } }
  _drum(kind, t, gain) { const c = this.ctx; const g = c.createGain(); g.connect(this.mus);
    if (kind === 'k') { const o = c.createOscillator(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g); o.start(t); o.stop(t + 0.25); return; }
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); const cfg = { h: ['highpass', 8000, 0.04], s: ['bandpass', 1900, 0.13], r: ['bandpass', 3200, 0.03], t: ['lowpass', 260, 0.3], c: ['bandpass', 900, 0.08] }[kind]; f.type = cfg[0]; f.frequency.value = cfg[1]; f.Q.value = kind === 'r' ? 6 : 1;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + cfg[2]); s.connect(f); f.connect(g); if (kind === 't') { const rv = c.createGain(); rv.gain.value = 0.6; g.connect(rv); rv.connect(this.rev); } s.start(t, Math.random()); s.stop(t + cfg[2] + 0.02); }
  update(dt) { if (!this.ok || !this.music) return; this._int += (this.intensity - this._int) * Math.min(1, dt * 0.8); const m = this.music, S = m.song, c = this.ctx; const spb = 60 / S.bpm / S.div;
    if (m.next < c.currentTime - 0.5) m.next = c.currentTime + 0.05;
    while (m.next < c.currentTime + 0.18) { const st = m.step % S.len, bar = Math.floor(m.step / S.len);
      for (const L of S.layers) { const lv = L.min !== undefined ? Math.max(0, Math.min(1, (this._int - L.min) / 0.25)) : 1; const lv2 = L.max !== undefined ? Math.max(0, Math.min(1, (L.max - this._int) / 0.25)) : 1; const k = lv * lv2; if (k <= 0.01) continue;
        if (L.every && (bar % L.every[0]) !== L.every[1]) continue; const pat = L.pats ? L.pats[bar % L.pats.length] : L.pat; const ev = pat[st]; if (ev === undefined || ev === null || ev === 0) continue;
        if (L.drum) this._drum(L.drum, m.next, L.gain * k * (typeof ev === 'number' ? ev : 1)); else for (const n of Array.isArray(ev) ? ev : [ev]) this._note(L.inst, n + (S.tr || 0), m.next, (L.dur || 1) * spb, L.gain * k); }
      m.step++; m.next += spb; } }
}

// Instruments
const BASS = { osc: [['sawtooth', 1, 0.6], ['sine', 0.5, 0.7]], lp0: 900, lp1: 180, q: 3, pluck: true, rel: 0.12, rev: 0.05 };
const BELL = { osc: [['sine', 1, 0.7], ['sine', 4.01, 0.12], ['sine', 2, 0.15]], lp0: 6000, pluck: true, rel: 1.2, rev: 0.6 };
const PAD = { osc: [['sawtooth', 1.004, 0.3], ['sawtooth', 0.996, 0.3], ['sine', 0.5, 0.4]], lp0: 700, lp1: 500, att: 0.6, rel: 1.4, rev: 0.5 };
const HORN = { osc: [['sawtooth', 1, 0.45], ['sawtooth', 1.006, 0.3], ['square', 0.5, 0.12]], lp0: 1500, lp1: 900, att: 0.06, rel: 0.25, rev: 0.45 };
const STR = { osc: [['sawtooth', 1, 0.4], ['sawtooth', 1.008, 0.35]], lp0: 1400, lp1: 700, att: 0.015, rel: 0.1, rev: 0.3, pluck: true };
const PLUCK = { osc: [['triangle', 1, 0.8], ['sine', 2, 0.2]], lp0: 3000, lp1: 600, pluck: true, rel: 0.5, rev: 0.5 };
const STAB = { osc: [['sawtooth', 1, 0.4], ['sawtooth', 1.01, 0.4], ['sawtooth', 0.5, 0.3]], lp0: 2600, lp1: 500, pluck: true, rel: 0.2, rev: 0.4 };
const _ = 0;
// All cues below are original compositions written for this game.
const SONGS = {
  // The Glass Hour: D dorian, 16th grid at 92 bpm. Quiet bass + bell for stealth, drums + stabs join as intensity rises.
  spy: { bpm: 92, div: 4, len: 16, layers: [
    { inst: BASS, gain: 0.34, dur: 1.6, pats: [[38, _, _, 38, _, _, 41, _, 43, _, _, 45, _, _, 43, _], [38, _, _, 38, _, _, 36, _, 33, _, _, 36, _, 40, _, _], [38, _, _, 38, _, _, 41, _, 43, _, _, 48, _, _, 45, _], [34, _, _, 34, _, _, 36, _, 33, _, _, 33, _, 36, 37, _]] },
    { inst: BELL, gain: 0.12, dur: 3, every: [2, 1], pats: [[_, _, 69, _, _, _, 65, _, _, 64, _, _, 62, _, _, _], [_, _, 71, _, _, _, 69, _, _, _, 65, _, _, 67, _, _]] },
    { inst: PAD, gain: 0.07, dur: 15, pats: [[[50, 57, 60, 65]], [[50, 57, 60, 64]], [[46, 53, 57, 62]], [[45, 52, 55, 61]]].map((c) => [c[0], _, _, _, _, _, _, _, _, _, _, _, _, _, _, _]) },
    { drum: 'h', gain: 0.05, pat: [1, _, 0.5, _, 1, _, 0.5, 0.4, 1, _, 0.5, _, 1, _, 0.5, _] },
    { drum: 'r', gain: 0.10, max: 0.6, pat: [_, _, _, _, 1, _, _, _, _, _, _, 0.6, 1, _, _, _] },
    { drum: 'k', gain: 0.5, min: 0.3, pat: [1, _, _, _, _, _, 1, _, _, _, 1, _, _, _, _, _] },
    { drum: 's', gain: 0.22, min: 0.35, pat: [_, _, _, _, 1, _, _, _, _, _, _, _, 1, _, _, 0.5] },
    { inst: STAB, gain: 0.10, min: 0.55, dur: 1.5, pats: [[_, _, _, _, _, _, [62, 65, 69], _, _, _, _, _, _, [60, 64, 67], _, _], [_, _, _, _, _, _, [62, 65, 69], _, _, [64, 67, 71], _, _, _, _, _, _]] },
    { inst: STR, gain: 0.08, min: 0.5, dur: 0.9, pat: [62, 62, _, 62, 62, _, 62, 62, _, 62, 62, _, 65, 64, 62, _] },
  ] },
  // The Salt Crown: G mixolydian in 6/8, hand drums, low string ostinato and a rising horn line.
  adv: { bpm: 126, div: 3, len: 12, layers: [
    { inst: STR, gain: 0.12, dur: 0.9, pats: [[43, _, 50, 43, _, 50, 43, _, 50, 45, _, 50], [41, _, 48, 41, _, 48, 41, _, 48, 43, _, 47], [40, _, 47, 40, _, 47, 43, _, 50, 43, _, 50], [41, _, 48, 41, _, 48, 38, _, 45, 38, _, 42]] },
    { inst: HORN, gain: 0.10, dur: 2.6, min: 0.15, pats: [[55, _, _, 62, _, _, 64, _, 62, 59, _, _], [60, _, _, 64, _, _, 65, _, 64, 62, _, _], [59, _, _, 62, _, _, 67, _, _, 66, _, 64], [65, _, 64, 60, _, _, 62, _, _, _, _, _]] },
    { inst: PLUCK, gain: 0.08, dur: 1, max: 0.7, pats: [[_, 67, _, _, 71, _, _, 74, _, _, 71, _], [_, 65, _, _, 69, _, _, 72, _, _, 69, _]] },
    { drum: 't', gain: 0.4, pat: [1, _, _, 0.5, _, _, 1, _, 0.5, 0.6, _, _] },
    { drum: 'c', gain: 0.14, pat: [_, _, 1, _, 0.6, 1, _, _, 1, _, 0.6, 1] },
    { drum: 'h', gain: 0.035, min: 0.4, pat: [1, 0.5, 0.5, 1, 0.5, 0.5, 1, 0.5, 0.5, 1, 0.5, 0.5] },
    { inst: PAD, gain: 0.05, dur: 11, pats: [[[55, 59, 62]], [[53, 57, 60]], [[52, 55, 59]], [[53, 57, 62]]].map((c) => [c[0], _, _, _, _, _, _, _, _, _, _, _]) },
  ] },
  // Canyon chase: faster, driving ostinato in E minor with timpani and brass stabs.
  chase: { bpm: 152, div: 4, len: 16, layers: [
    { inst: STR, gain: 0.13, dur: 0.8, pats: [[40, 40, 52, 40, 40, 52, 40, 43, 40, 40, 52, 40, 45, 40, 47, 40], [36, 36, 48, 36, 36, 48, 36, 40, 38, 38, 50, 38, 42, 38, 45, 38]] },
    { inst: HORN, gain: 0.11, dur: 3.2, pats: [[64, _, _, _, 67, _, _, _, 71, _, _, 69, _, _, 67, _], [72, _, _, _, 71, _, _, _, 66, _, _, _, 69, _, _, _], [64, _, _, _, 67, _, _, _, 71, _, _, 74, _, _, 76, _], [72, _, _, 71, _, _, 67, _, 66, _, _, _, _, _, _, _]] },
    { drum: 'k', gain: 0.55, pat: [1, _, _, _, 1, _, _, 0.6, 1, _, _, _, 1, _, 0.6, _] },
    { drum: 's', gain: 0.2, pat: [_, _, _, _, 1, _, _, _, _, _, _, _, 1, _, _, _] },
    { drum: 't', gain: 0.35, pat: [1, _, _, 0.6, _, _, 0.8, _, _, _, 0.6, _, _, 0.8, _, 0.5] },
    { drum: 'h', gain: 0.045, pat: [1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5] },
    { inst: STAB, gain: 0.09, dur: 1.2, every: [2, 1], pat: [[52, 59, 64], _, _, _, _, _, _, _, [50, 57, 62], _, _, _, _, _, [54, 59, 66], _] },
  ] },
  // Lobby: slow drifting pad and bell.
  menu: { bpm: 60, div: 2, len: 8, layers: [
    { inst: PAD, gain: 0.10, dur: 7.5, pats: [[[45, 52, 57, 60, 64]], [[41, 48, 53, 57, 64]], [[43, 50, 55, 59, 62]], [[40, 47, 52, 56, 62]]].map((c) => [c[0], _, _, _, _, _, _, _]) },
    { inst: BELL, gain: 0.08, dur: 4, pats: [[_, _, 76, _, _, 72, _, _], [_, 69, _, _, _, _, 72, _], [_, _, 74, _, 71, _, _, _], [_, _, _, 68, _, _, 71, _]] },
    { inst: BASS, gain: 0.16, dur: 6, pats: [[33, _, _, _, _, _, _, _], [29, _, _, _, _, _, _, _], [31, _, _, _, _, _, _, _], [28, _, _, _, _, _, _, _]] },
  ] },
};
