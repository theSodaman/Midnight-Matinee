// DOM heads-up display, subtitles and menu plumbing.
import * as THREE from 'three';
const $ = (id) => document.getElementById(id);
const _v = new THREE.Vector3();

export class HUD {
  constructor(game) {
    this.game = game; this.el = $('hud'); this.xh = $('xh'); this.hm = $('hm'); this.objs = $('objs'); this.aware = $('aware'); this.prompt = $('prompt'); this.subs = $('subs'); this.toastEl = $('toast');
    this.hpbar = $('hpbar'); this.ammo = $('ammo'); this.marker = $('marker'); this.timer = $('timer'); this.veh = $('veh'); this.flood = $('flood'); this.bars = $('bars'); this.fps = $('fps'); this.card = $('card'); this.fade = $('fade');
    this.dmg = [...$('dmgdir').children].map((el) => ({ el, a: 0, ang: 0 })); this.dmgI = 0; this.hmT = 0; this.queue = []; this.subT = 0; this.toastT = 0; this._prompt = ''; this._ammo = ''; this._obj = ''; this.subsOn = true; this.gap = 6; this.fpsAcc = 0; this.fpsN = 0; this.fpsT = 0;
  }
  show(on) { this.el.classList.toggle('hidden', !on); }
  theme(reel) { document.body.classList.toggle('adv', reel === 'adv'); document.body.classList.toggle('spy', reel === 'spy'); }
  screen(id, on) { $(id).classList.toggle('hidden', !on); }
  letterbox(on) { this.bars.classList.toggle('on', on); }
  setFade(on) { this.fade.classList.toggle('on', on); }
  titleCard(a, b, c, dur = 4.5) { const k = this.card.children; k[0].textContent = a; k[1].textContent = b; k[2].textContent = c; this.card.classList.add('on'); clearTimeout(this._ct); this._ct = setTimeout(() => this.card.classList.remove('on'), dur * 1000); }
  hideCard() { this.card.classList.remove('on'); }
  say(speaker, text, dur) { this.queue.push({ speaker, text, dur: dur || Math.max(2.6, 1.3 + text.length * 0.055) }); }
  clearSubs() { this.queue.length = 0; this.subT = 0; this.subs.classList.add('hidden'); }
  toast(t, dur = 2.4) { this.toastEl.textContent = t; this.toastEl.classList.add('on'); this.toastT = dur; }
  hitMarker(kill, head) { this.hm.classList.toggle('kill', !!kill); this.hm.style.opacity = 1; this.hm.style.transform = `rotate(45deg) scale(${head ? 1.5 : 1})`; this.hmT = kill ? 0.35 : 0.14; }
  hurt(from, player) { const d = this.dmg[this.dmgI++ % this.dmg.length]; d.a = 1; d.from = from ? from.clone() : null; if (!from) d.a = 0; }
  setObjectives(title, list) { const key = title + '|' + list.map((o) => o.text + (o.done ? 1 : 0)).join('|'); if (key === this._obj) return; const had = new Set([...this.objs.querySelectorAll('div')].map((d) => d.textContent)); this._obj = key;
    this.objs.innerHTML = ''; const h = document.createElement('h4'); h.textContent = title; this.objs.appendChild(h);
    for (const o of list) { if (o.hidden) continue; const d = document.createElement('div'); d.textContent = o.text; if (o.done) d.className = 'done'; else if (!had.has(o.text)) d.className = 'new'; this.objs.appendChild(d); } }
  update(dt, g) {
    const p = g.player, cam = g.gfx.camera;
    // subtitles
    if (this.subT > 0) { this.subT -= dt; if (this.subT <= 0) this.subs.classList.add('hidden'); }
    if (this.subT <= 0 && this.queue.length) { const s = this.queue.shift(); this.subT = s.dur; this.subs.innerHTML = ''; if (s.speaker) { const b = document.createElement('b'); b.textContent = s.speaker; this.subs.appendChild(b); } this.subs.appendChild(document.createTextNode(s.text)); this.subs.classList.toggle('hidden', !this.subsOn); g.audio.radio(); }
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) this.toastEl.classList.remove('on'); }
    if (this.hmT > 0) { this.hmT -= dt; if (this.hmT <= 0) this.hm.style.opacity = 0; }
    // crosshair
    const w = g.arsenal.cur; const veh = p.mode !== 'foot'; let gap = 5 + p.speed * 1.4 + (p.onGround ? 0 : 8) + (w && w.cool > 0 ? 5 : 0); if (w && !w.isGun) gap = 4; this.gap += (gap - this.gap) * Math.min(1, dt * 14); this.xh.style.setProperty('--gap', this.gap.toFixed(1) + 'px');
    this.xh.classList.toggle('off', veh || p.aim > 0.6 || g.cine); this.xh.classList.toggle('anchor', !!g.anchorHot);
    // vitals + ammo
    this.hpbar.firstElementChild.style.transform = `scaleX(${(p.health / p.maxHealth).toFixed(3)})`; this.hpbar.classList.toggle('low', p.health < 35);
    if (w) { const at = w.ammoText; const key = (at ? at.join('/') : '') + w.label + (g.gadgetText || ''); if (key !== this._ammo) { this._ammo = key; const c = this.ammo.children; c[0].textContent = at ? at[0] : ''; c[1].textContent = at ? at[1] : ''; c[2].textContent = w.label; c[3].textContent = g.gadgetText || ''; } }
    this.ammo.classList.toggle('hidden', veh || !w); $('vitals').classList.toggle('hidden', false);
    // damage direction arcs
    for (const d of this.dmg) { if (d.a <= 0) { d.el.style.opacity = 0; continue; } d.a -= dt * 0.9; if (d.from) { const ang = Math.atan2(d.from.x - p.pos.x, d.from.z - p.pos.z); const rel = ang - (p.yaw + Math.PI); d.el.style.transform = `rotate(${(-rel * 180 / Math.PI).toFixed(1)}deg)`; } d.el.style.opacity = Math.max(0, d.a); }
    // prompt
    const f = g.level && !g.cine ? g.level.focus : null; let pt = ''; let prog = 0;
    if (f && !veh) { pt = f.prompt; prog = f.hold ? f.progress / f.hold : 0; } else if (g.promptOverride) pt = g.promptOverride;
    if (pt !== this._prompt) { this._prompt = pt; if (pt) { const key = g.input.lastDevice === 'pad' ? 'X' : 'E'; this.prompt.innerHTML = ''; const k = document.createElement('kbd'); k.textContent = pt.startsWith('!') ? '' : key; const t = document.createTextNode(pt.replace(/^!/, '')); if (!pt.startsWith('!')) this.prompt.appendChild(k); this.prompt.appendChild(t); this.prompt.appendChild(document.createElement('u')); } this.prompt.classList.toggle('hidden', !pt); }
    if (pt) this.prompt.lastElementChild.style.width = (prog * 100).toFixed(0) + '%';
    // awareness
    let maxA = 0, combat = false; if (g.level) for (const n of g.level.npcs) { if (!n.alive) continue; if (n.state === 'combat') combat = true; if (n.alert > maxA) maxA = n.alert; }
    const showA = g.showAwareness && (maxA > 0.04 || combat); this.aware.style.opacity = showA ? 1 : 0; if (showA) { this.aware.classList.toggle('hot', combat); this.aware.firstElementChild.textContent = combat ? 'SPOTTED' : maxA > 0.3 ? 'SUSPICIOUS' : 'UNSEEN'; this.aware.querySelector('i').style.width = (combat ? 100 : maxA * 100).toFixed(0) + '%'; }
    // objective marker
    const o = g.markerPos; if (o && !g.cine) { _v.copy(o).project(cam); const behind = _v.z > 1; let x = _v.x, y = _v.y; if (behind) { x = -x; y = -1; } const m = 0.9; const k = Math.max(Math.abs(x) / m, Math.abs(y) / m, 1); x /= k; y /= k;
      this.marker.classList.remove('hidden'); this.marker.style.transform = `translate(${((x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((-y * 0.5 + 0.5) * innerHeight).toFixed(1)}px)`; const d = o.distanceTo(p.pos); this.marker.lastElementChild.textContent = d > 3 ? Math.round(d) + ' m' : ''; }
    else this.marker.classList.add('hidden');
    if (g.timerEnd !== null) { const t = Math.max(0, g.timerEnd - g.level.time); this.timer.classList.remove('hidden'); this.timer.textContent = `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`; } else this.timer.classList.add('hidden');
  }
  frame(realDt, g) { if (!g.settings.fps) { this.fps.classList.add('hidden'); return; } this.fps.classList.remove('hidden'); this.fpsAcc += realDt; this.fpsN++; this.fpsT += realDt;
    if (this.fpsT > 0.5) { const fps = this.fpsN / this.fpsAcc; const i = g.gfx.renderer.info.render; this.fps.textContent = `${fps.toFixed(0)} fps  ${(1000 / fps).toFixed(1)} ms\n${g.gfx.w}×${g.gfx.h}  ${g.gfx.presetName}\n${(i.triangles / 1000).toFixed(0)}k tris  ${i.calls} calls`; this.fpsAcc = 0; this.fpsN = 0; this.fpsT = 0; } }
}
