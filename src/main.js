// Midnight Matinee — game shell: boot, menus, level flow, saves, benchmark.
import * as THREE from 'three';
import { Gfx, PRESETS, setAtmosphere } from './engine/gfx.js';
import { TexLab } from './engine/tex.js';
import { Level } from './engine/world.js';
import { Input } from './engine/input.js';
import { Audio } from './engine/audio.js';
import { HUD } from './engine/hud.js';
import { Player } from './engine/player.js';
import { FX } from './engine/fx.js';
import { Arsenal } from './game/weapons.js';
import spy1 from './game/spy1.js';
import spy2 from './game/spy2.js';
import adv1 from './game/adv1.js';
import adv2 from './game/adv2.js';

const LEVELS = [spy1, spy2, adv1, adv2];
const REELS = { spy: { name: 'THE GLASS HOUR', levels: ['spy1', 'spy2'] }, adv: { name: 'THE SALT CROWN', levels: ['adv1', 'adv2'] } };
const DIFF = [{ dmg: 0.55, acc: 0.7, rate: 0.8, detect: 0.7 }, { dmg: 1, acc: 1, rate: 1, detect: 1 }, { dmg: 1.5, acc: 1.25, rate: 1.25, detect: 1.35 }];
const SAVE_KEY = 'midnight-matinee-v1';
const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const TEST = Q.has('test');
const raf = () => new Promise((r) => requestAnimationFrame(r));

class Game {
  constructor(saved) {
    const canvas = $('view');
    this.save = Object.assign({ progress: { spy: 0, adv: 0 }, cp: null, settings: {} }, saved || {});
    const s = this.settings = Object.assign({ preset: null, scale: 100, dyn: 1, fov: 78, sens: 100, inv: 0, diff: 1, vol: 80, mus: 60, fps: 0 }, this.save.settings);
    const fixed = Q.has('w') ? [+Q.get('w'), +Q.get('h') || 540] : null;
    this.gfx = new Gfx(canvas, { preset: Q.get('preset') || s.preset || undefined, scale: s.scale / 100, dynamicRes: !!s.dyn && !TEST, fixedSize: fixed, preserve: TEST });
    if (!s.preset) s.preset = this.gfx.presetName;
    if (Q.has('tex')) this.gfx.q.tex = +Q.get('tex');
    this.tex = new TexLab(this.gfx.renderer, this.gfx.q.tex, Math.min(this.gfx.q.aniso, this.gfx.maxAniso));
    this.input = new Input(canvas); this.audio = new Audio(); this.hud = new HUD(this); this.player = new Player(this); this.arsenal = new Arsenal(this);
    this.state = 'boot'; this.level = null; this.fx = null; this.mod = null; this.hooks = null; this.timers = []; this.objectives = []; this.objTitle = ''; this.markerPos = null; this.timerEnd = null; this.cine = false; this.godMode = Q.has('god');
    this.stats = {}; this.difficulty = DIFF[s.diff]; this.showAwareness = false; this.gadgetText = ''; this.anchorHot = false; this.promptOverride = ''; this.vehicle = null; this.bench = null; this.timeScale = 1; this.last = performance.now();
    this.input.onUnlock = () => { if (this.state === 'play' && !TEST) this.pause(); };
    this.applySettings(); this.bindUI();
    addEventListener('resize', () => this.gfx.resize());
    $('gpuline').textContent = `${this.gfx.gpu.name.replace(/ANGLE \(|\)$/g, '').split(',').slice(0, 2).join(' ·')}  —  ${PRESETS[this.gfx.presetName].label.toUpperCase()} PRESET`;
    try { window.claude?.hot?.snapshot(() => this.save); } catch (_) {}
  }
  // ---------- settings / saves ----------
  applySettings() { const s = this.settings; this.player.baseFov = s.fov; this.input.sens = s.sens / 100; this.input.invertY = !!s.inv; this.difficulty = DIFF[s.diff]; this.audio.vol.master = s.vol / 100; this.audio.vol.music = s.mus / 100; this.audio.applyVol();
    this.gfx.userScale = s.scale / 100; this.gfx.dynamicRes = !!s.dyn && !TEST; if (!s.dyn) this.gfx.dynScale = 1; this.gfx.w = 0; this.gfx.resize(); }
  persist() { this.save.settings = this.settings; try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (_) {} }
  // ---------- UI ----------
  bindUI() {
    document.addEventListener('click', (e) => { const lv = e.target.closest('[data-level]'); const act = e.target.closest('[data-act]'); const poster = e.target.closest('.poster');
      if (lv) { this.audio.init(); this.audio.ui(1); this.startLevel(lv.dataset.level, +(lv.dataset.cp || 0)); return; }
      if (poster && !act) { this.audio.init(); this.audio.ui(1); const r = poster.dataset.reel; const done = this.save.progress[r] || 0; const cp = this.save.cp && REELS[r].levels.includes(this.save.cp.id) ? this.save.cp : null;
        if (cp) this.startLevel(cp.id, cp.n); else this.startLevel(REELS[r].levels[Math.min(done, REELS[r].levels.length - 1)], 0); return; }
      if (act) { this.audio.init(); this.audio.ui(0); this.action(act.dataset.act); } });
    const bind = (id, key, fmt) => { const el = $(id); el.value = this.settings[key]; const lab = $(id + '-v'); const show = () => { if (lab) lab.textContent = fmt ? fmt(+el.value) : ''; }; show();
      el.addEventListener('input', () => { this.settings[key] = isNaN(+el.value) ? el.value : +el.value; show(); if (key === 'preset') { this.gfx.setPreset(el.value); if (this.level) this.gfx.setScene(this.level.scene); } this.applySettings(); this.persist(); this.resLine(); }); };
    bind('s-preset', 'preset'); bind('s-scale', 'scale', (v) => v + '%'); bind('s-dyn', 'dyn'); bind('s-fov', 'fov', (v) => v + '°'); bind('s-sens', 'sens', (v) => (v / 100).toFixed(2) + '×'); bind('s-inv', 'inv'); bind('s-diff', 'diff'); bind('s-vol', 'vol'); bind('s-mus', 'mus'); bind('s-fpsc', 'fps');
    this.refreshTitle();
  }
  resLine() { $('s-res').textContent = `RENDERING AT ${this.gfx.w} × ${this.gfx.h}  ·  TEXTURES ${this.gfx.q.tex}px  ·  SHADOWS ${this.gfx.q.shadow}px  ·  ${this.gfx.q.msaa}× MSAA`; }
  refreshTitle() { for (const r of ['spy', 'adv']) { const go = $('p-' + r).querySelector('.go'); go.innerHTML = ''; const done = this.save.progress[r] || 0; const cp = this.save.cp && REELS[r].levels.includes(this.save.cp.id) ? this.save.cp : null;
      const main = document.createElement('span'); main.className = 'fill'; main.innerHTML = `<em>${cp ? 'CONTINUE' : done >= 2 ? 'PLAY AGAIN' : done === 1 ? 'PLAY ACT II' : 'PLAY'}</em>`; go.appendChild(main);
      REELS[r].levels.forEach((id, i) => { if (i <= done && (done > 0 || cp)) { const b = document.createElement('span'); b.textContent = 'ACT ' + ['I', 'II'][i]; b.dataset.level = id; go.appendChild(b); } }); } }
  action(a) {
    if (a === 'settings') { this.hud.screen('settings', true); this.resLine(); }
    else if (a === 'controls') this.hud.screen('controls', true);
    else if (a === 'close') { for (const id of ['settings', 'controls']) this.hud.screen(id, false); if (!$('bench').classList.contains('hidden')) { this.hud.screen('bench', false); this.toTitle(); } }
    else if (a === 'full') { try { const el = document.documentElement; (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen()).catch(() => {}); } catch (_) {} }
    else if (a === 'begin') { this.hud.screen('brief', false); this.beginPlay(true); }
    else if (a === 'resume') this.resume();
    else if (a === 'retry') { const id = this.mod.id; this.startLevel(id, this.level.checkpointId, true); }
    else if (a === 'quit') this.toTitle();
    else if (a === 'next') this.nextLevel();
    else if (a === 'bench' || a === 'benchrun') this.runBenchmark();
  }
  hideAll() { for (const id of ['title', 'brief', 'pause', 'dead', 'debrief', 'settings', 'controls', 'bench', 'loading']) this.hud.screen(id, false); }
  toTitle() { this.state = 'title'; this.hideAll(); this.hud.show(false); this.hud.hideCard(); this.hud.letterbox(false); this.hud.setFade(false); this.hud.clearSubs(); this.hud.screen('title', true); this.input.enabled = false; this.input.unlock(); this.audio.stopLoops(); this.audio.intensity = 0; this.audio.playMusic('menu'); this.refreshTitle(); this.unload(); document.body.classList.remove('spy', 'adv'); }
  pause() { if (this.state !== 'play') return; this.state = 'pause'; $('pause').querySelector('h3').textContent = this.mod.title; this.hud.screen('pause', true); this.input.enabled = false; this.input.unlock(); for (const k in this.audio.loops) this.audio.setLoop(k, 0); }
  resume() { this.hud.screen('pause', false); this.state = 'play'; this.input.enabled = true; this.input.lock(); this.last = performance.now(); }
  // ---------- level flow ----------
  unload() { this.gfx.sun = null; const gr = this.gfx.grade; gr.uBlur.value = 0; gr.uDamage.value = 0; gr.uDesat.value = 0; this.timeScale = 1; this.godMode = Q.has('god'); this.player.hidden = false; document.getElementById('veh').classList.add('hidden'); document.getElementById('flood').classList.add('hidden'); document.getElementById('vitals').firstElementChild.textContent = 'VITALS'; if (this.level) { this.gfx.camera.removeFromParent(); this.level.dispose(); this.level = null; } this.arsenal.clear(); this.fx = null; this.hooks = null; this.vehicle = null; this.timers.length = 0; this.timerEnd = null; this.markerPos = null; this.cine = false; this.promptOverride = ''; this.anchorHot = false; }
  async startLevel(id, cp = 0, quick = false) {
    const mod = LEVELS.find((l) => l.id === id); if (!mod) return; this.state = 'loading'; this.hideAll(); this.hud.show(false); this.hud.clearSubs(); this.hud.screen('loading', true); this.input.enabled = false;
    const bar = $('loading').querySelector('i'); const step = async (p, label) => { bar.style.width = p + '%'; $('loading').querySelector('.ls').textContent = label; if (!TEST) { await raf(); await raf(); } };
    await step(8, 'CUTTING THE NEGATIVE'); this.audio.stopLoops(); this.unload(); this.mod = mod; this.hud.theme(mod.reel);
    setAtmosphere(mod.atmo); this.tex.refreshAll();
    const L = this.level = new Level(this); const g = this.gfx; g.camera.fov = this.settings.fov; g.camera.updateProjectionMatrix();
    this.objectives = []; this.objTitle = mod.title; this.stats = { shots: 0, hits: 0, headshots: 0, takedowns: 0, alarms: 0, secrets: 0, deaths: this.stats && this.stats.id === id ? this.stats.deaths || 0 : 0, id, t: 0 };
    this.showAwareness = mod.reel === 'spy'; this.gadgetText = ''; this.audio.intensity = 0;
    await step(30, 'PAINTING THE SETS'); const hooks = this.hooks = mod.build(this, L) || {};
    await step(62, 'RIGGING THE LIGHTS'); L.finalize(hooks.nav); this.fx = new FX(this, L); if (hooks.post) hooks.post();
    g.setScene(L.scene); L.scene.add(g.camera); this.arsenal.attach(g.camera);
    const sp = cp > 0 && L.checkpoints[cp - 1] ? L.checkpoints[cp - 1] : L.spawn; L.checkpointId = cp; this.player.spawn(sp.pos, sp.yaw);
    if (hooks.start) hooks.start(cp);
    this.player._after(0, L); this.player.applyCamera(g.camera, 0.016, 0); g.camera.updateMatrixWorld(true); g.followSun(this.player.pos);
    await step(80, 'DEVELOPING REFLECTIONS'); L.update(0.016, this.player); L.lights.warm(g.camera.position); g.captureEnv(L.scene, hooks.probe || this.player.eye);
    await step(92, 'FOCUSING'); try { g.renderer.compile(L.scene, g.camera); } catch (_) {} g.render(0.016, 0);
    this.hud.screen('loading', false); this.audio.playMusic(mod.music);
    if (this.bench) { this.state = 'bench'; return; }
    if (cp === 0 && !quick && !TEST) { this.state = 'brief'; const b = $('brief'); b.querySelector('h5').textContent = mod.kicker; b.querySelector('h3').textContent = mod.title; const t = b.querySelector('.txt'); t.innerHTML = ''; for (const para of mod.brief) { const p = document.createElement('p'); p.textContent = para; t.appendChild(p); } this.hud.screen('brief', true); }
    else this.beginPlay(cp === 0);
  }
  beginPlay(first) { this.state = 'play'; this.hud.show(true); this.input.enabled = true; this.input.lock(); this.audio.init(); this.last = performance.now(); this.hud.setFade(false);
    if (first) this.hud.titleCard(this.mod.kicker, this.mod.title, this.mod.where, 4.2); if (this.hooks.begin) this.hooks.begin(first); }
  onCheckpoint(cp) { this.save.cp = { id: this.mod.id, n: cp.id }; this.persist(); this.hud.toast('CHECKPOINT'); }
  finishLevel(summary) { if (this.state !== 'play') return; this.state = 'debrief'; this.input.enabled = false; this.input.unlock(); const r = this.mod.reel; const idx = REELS[r].levels.indexOf(this.mod.id); this.save.progress[r] = Math.max(this.save.progress[r] || 0, idx + 1); this.save.cp = null; this.persist();
    const st = this.stats; const d = $('debrief'); d.querySelector('h5').textContent = idx === REELS[r].levels.length - 1 ? 'REEL COMPLETE' : 'ACT COMPLETE'; d.querySelector('h3').textContent = this.mod.title; d.querySelector('p').textContent = summary || '';
    const rows = [['Time', fmtTime(st.t)], ['Accuracy', st.shots ? Math.round(100 * st.hits / st.shots) + '%' : '—']]; if (r === 'spy') rows.push(['Headshots', st.headshots], ['Silent takedowns', st.takedowns], ['Times spotted', st.alarms]); rows.push(['Field notes found', st.secrets + ' / ' + (this.mod.secrets || 0)], ['Retries', st.deaths]);
    d.querySelector('.stats').innerHTML = rows.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join(''); d.querySelector('[data-act=next]').textContent = idx === REELS[r].levels.length - 1 ? 'ROLL CREDITS' : 'NEXT ACT';
    for (const k in this.audio.loops) this.audio.setLoop(k, 0); this.hud.show(false); this.hud.screen('debrief', true); }
  nextLevel() { const r = this.mod.reel; const idx = REELS[r].levels.indexOf(this.mod.id); this.hud.screen('debrief', false); if (idx < REELS[r].levels.length - 1) this.startLevel(REELS[r].levels[idx + 1], 0); else this.toTitle(); }
  onPlayerDeath(reason) { if (this.state !== 'play') return; this.stats.deaths++; this.state = 'dying'; this.input.enabled = false; this.gfx.grade.uDesat.value = 0.9; this.timeScale = 0.35;
    setTimeout(() => { if (this.state !== 'dying') return; this.state = 'dead'; this.timeScale = 1; this.input.unlock(); const d = $('dead'); d.querySelector('h3').textContent = this.mod.title; d.querySelector('p').textContent = reason || this.mod.deathLine || 'Rewind and try again.'; this.hud.screen('dead', true); }, TEST ? 0 : 1400); }
  // ---------- gameplay services used by levels ----------
  after(sec, fn) { this.timers.push({ t: sec, fn }); }
  say(who, text, dur) { this.hud.say(who, text, dur); }
  objective(id, text, pos) { let o = this.objectives.find((x) => x.id === id); if (!o) { o = { id, text, done: false }; this.objectives.push(o); this.audio.objective(); } o.text = text; if (pos !== undefined) this.markerPos = pos; return o; }
  complete(id) { const o = this.objectives.find((x) => x.id === id); if (o && !o.done) { o.done = true; this.audio.objective(); } }
  isDone(id) { const o = this.objectives.find((x) => x.id === id); return !!(o && o.done); }
  emitNoise(pos, radius, loud) { if (!this.level) return; for (const n of this.level.npcs) n.hear(pos, radius); if (this.hooks && this.hooks.onNoise) this.hooks.onNoise(pos, radius, loud); }
  onPickup(p) { const a = this.arsenal; if (p.type === 'ammo') { let any = false; for (const w of a.slots) if (w.isGun) { w.addAmmo(Math.ceil(w.def.mag * p.amount)); any = true; } if (!any) return false; this.hud.toast('AMMUNITION'); }
    else if (p.type === 'health') { if (this.player.health >= this.player.maxHealth) return false; this.player.heal(p.amount); this.hud.toast('FIELD DRESSING'); }
    else if (p.type === 'weapon') { const had = a.has(p.amount); const w = a.give(p.amount); if (had) w.addAmmo(w.def.mag); else { a.select(w); this.hud.toast(w.label); } }
    else if (p.type === 'note') { this.stats.secrets++; this.hud.toast('FIELD NOTE ' + this.stats.secrets + ' / ' + (this.mod.secrets || 0)); if (p.text) this.say(p.who || 'NOTE', p.text, 7); }
    else if (this.hooks.onPickup) { if (this.hooks.onPickup(p) === false) return false; }
    this.audio.pickup(); return true; }
  onNpcDeath(n) { if (this.hooks && this.hooks.onNpcDeath) this.hooks.onNpcDeath(n); }
  onAlert(n) { this.stats.alarms++; for (const o of this.level.npcs) if (o !== n && o.alive && o.state !== 'combat' && o.pos.distanceTo(n.pos) < 22) { o.lastKnown.copy(n.lastKnown); o.state = 'combat'; o.alert = 1; o.react = 0.6 + Math.random() * 0.6; } if (this.hooks && this.hooks.onAlert) this.hooks.onAlert(n); }
  onLost() {}
  // ---------- frame ----------
  frame(now) {
    const realDt = Math.min(0.1, Math.max(0.0005, (now - this.last) / 1000)); this.last = now; this.step(realDt, realDt);
  }
  step(dtIn, realDt, render = true) {
    const g = this.gfx; const dt = Math.min(0.05, dtIn) * this.timeScale; this.input.poll(dt);
    if (this.input.pressed('pause')) { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.resume(); }
    const live = this.state === 'play' || this.state === 'dying';
    if (live && this.level) {
      const L = this.level, p = this.player; this.stats.t += dt;
      for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.t -= dt; if (t.t <= 0) { this.timers.splice(i, 1); t.fn(); } }
      if (p.mode === 'vehicle' && this.vehicle) this.vehicle.update(dt, this.input); else p.update(dt, L, this.input);
      // interact
      const f = L.focus; if (f && this.input.enabled && p.mode === 'foot' && !this.cine) { if (f.hold) { if (this.input.held('use')) { f.progress += dt; if (!f._tick || f.progress - f._tick > 0.25) { f._tick = f.progress; this.audio.beep(900 + f.progress / f.hold * 600, 0.04, 0.06); } if (f.progress >= f.hold) { f.progress = 0; f._tick = 0; f.fn(f); } } else { f.progress = Math.max(0, f.progress - dt * 2); f._tick = 0; } } else if (this.input.pressed('use')) f.fn(f); }
      if (this.input.pressed('gadget') && this.hooks.gadget && p.mode === 'foot') this.hooks.gadget();
      for (const n of L.npcs) n.update(dt, p);
      L.update(dt, p); if (this.hooks.update) this.hooks.update(dt);
      if (p.mode === 'foot') { this.arsenal.rig.visible = true; this.arsenal.update(dt, this.input, p, this.input.enabled && !this.cine && !p.dead); p.applyCamera(g.camera, dt, L.time); } else { this.arsenal.rig.visible = false; this.vehicle.applyCamera(g.camera, dt); }
      g.camera.updateMatrixWorld(); this.fx.update(dt, g.camera); this.hud.setObjectives(this.objTitle, this.objectives); this.hud.update(dt, this);
      this.audio.setListener(g.camera.position, p.mode === 'foot' ? p.yaw : this.vehicle.yaw); g.followSun(g.camera.position);
      // music intensity follows combat
      let combat = 0; for (const n of L.npcs) if (n.alive && n.state === 'combat') combat++; if (!this.hooks.ownMusic) this.audio.intensity = combat > 0 ? Math.min(1, 0.6 + combat * 0.15) : (this.hooks.baseIntensity || 0);
      const gr = g.grade; gr.uDamage.value += ((p.health < 40 ? (1 - p.health / 40) * 0.8 : 0) + Math.max(0, 0.6 - p.lastHurt) - gr.uDamage.value) * Math.min(1, dt * 8); if (this.state === 'play') gr.uDesat.value *= 0.9;
    } else if (this.state === 'bench' && this.bench) this.benchStep(dt, realDt);
    this.audio.update(dt);
    if (render && this.state !== 'title' && this.state !== 'boot' && this.level) g.render(live || this.state === 'bench' ? dt : 0, live || this.state === 'bench' ? realDt : 0);
    this.hud.frame(realDt, this); this.input.endFrame();
  }
  // ---------- benchmark ----------
  async runBenchmark() { this.audio.init(); this.hideAll(); this.bench = { runs: [], i: 0, levels: ['spy1', 'adv2'], prevDyn: this.gfx.dynamicRes }; this.gfx.dynamicRes = false; this.gfx.dynScale = 1; this.gfx.w = 0; this.gfx.resize(); await this.benchNext(); }
  async benchNext() { const b = this.bench; if (b.i >= b.levels.length) return this.benchDone(); b.t = 0; b.frames = []; b.warm = 1.0; await this.startLevel(b.levels[b.i], 0, true); b.path = new THREE.CatmullRomCurve3(this.hooks.benchPath.map((p) => new THREE.Vector3(...p))); b.dur = 14; this.hud.show(false); this.hud.titleCard('GPU BENCHMARK', this.mod.title, `${this.gfx.w} × ${this.gfx.h} · ${PRESETS[this.gfx.presetName].label}`, 3); this.last = performance.now(); }
  benchStep(dt, realDt) { const b = this.bench, L = this.level, g = this.gfx; if (!b.path) return; if (b.warm > 0) b.warm -= realDt; else { b.frames.push(realDt * 1000); b.t += realDt; }
    const u = Math.min(0.999, b.t / b.dur); const p = b.path.getPointAt(u), q = b.path.getPointAt(Math.min(0.9999, u + 0.02)); g.camera.position.copy(p); g.camera.lookAt(q); g.camera.updateMatrixWorld(); this.arsenal.rig.visible = false;
    this.player.pos.copy(p); this.player.eye.copy(p); this.player.hidden = true; for (const n of L.npcs) n.update(dt, this.player); L.update(dt, this.player); if (this.hooks.benchUpdate) this.hooks.benchUpdate(dt, u); this.fx.update(dt, g.camera); g.followSun(p);
    if (b.t >= b.dur) { const f = b.frames.slice().sort((x, y) => x - y); const avg = f.reduce((s, x) => s + x, 0) / f.length; const p99 = f[Math.min(f.length - 1, Math.floor(f.length * 0.99))]; b.runs.push({ name: this.mod.title, avg: 1000 / avg, low: 1000 / p99, n: f.length }); b.i++; b.path = null; this.player.hidden = false; this.benchNext(); } }
  benchDone() { const b = this.bench; this.bench = null; this.gfx.dynamicRes = b.prevDyn; this.unload(); this.state = 'title'; this.hud.hideCard(); const d = $('bench'); d.querySelector('h3').textContent = `${this.gfx.w} × ${this.gfx.h} · ${PRESETS[this.gfx.presetName].label}`;
    d.querySelector('p').textContent = this.gfx.gpu.name; const rows = []; for (const r of b.runs) rows.push([r.name + ' — average', r.avg.toFixed(0) + ' fps'], [r.name + ' — 1% low', r.low.toFixed(0) + ' fps']);
    d.querySelector('.stats').innerHTML = rows.map(([a, c]) => `<span>${a}</span><b>${c}</b>`).join(''); this.hud.screen('bench', true); this.audio.playMusic('menu'); window.__benchResult = b.runs; }
}
function fmtTime(t) { const m = Math.floor(t / 60), s = Math.floor(t % 60); return `${m}:${String(s).padStart(2, '0')}`; }

function boot(hot) {
  let saved = null; try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (_) {}
  if (hot && hot.progress) saved = hot;
  let game;
  try { game = new Game(saved); } catch (e) { console.error(e); document.querySelector('#loading .ls').textContent = 'THIS BROWSER COULD NOT START WEBGL 2 — TRY CHROME OR EDGE WITH HARDWARE ACCELERATION ON'; return; }
  window.__game = game; game.toTitle();
  if (TEST) { window.__ready = true; return; }
  const loop = (t) => { try { game.frame(t); } catch (e) { console.error(e); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
