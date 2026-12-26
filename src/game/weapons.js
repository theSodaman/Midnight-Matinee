// First-person weapons: procedurally modelled viewmodels, firing, recoil, reloads, melee.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion();

export const GUNS = {
  pistol: { label: 'KESTREL-9 · suppressed', mag: 12, reserve: 60, dmg: 36, rate: 0.15, auto: false, spread: 0.007, ads: 0.0015, sound: 'sup', noise: 7, kick: 0.022, reload: 1.35, zoom: 16, flash: 0.35, tracer: 0.3, muzzle: [0, 0.02, -0.34] },
  smg: { label: 'VIREO-45', mag: 32, reserve: 128, dmg: 21, rate: 0.072, auto: true, spread: 0.022, ads: 0.007, sound: 'smg', noise: 42, kick: 0.011, reload: 1.9, zoom: 14, flash: 1, tracer: 1, muzzle: [0, 0.012, -0.57] },
  revolver: { label: 'SURVEYOR’S .38', mag: 6, reserve: 18, dmg: 75, rate: 0.42, auto: false, spread: 0.009, ads: 0.002, sound: 'revolver', noise: 48, kick: 0.07, reload: 2.2, zoom: 14, flash: 1.3, tracer: 1, muzzle: [0, 0.032, -0.25] },
};

// ---------- model builders ----------
function part(geo, mat, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.receiveShadow = true; parent.add(m); return m; }
const rb = (w, h, d, r = 0.004) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const cylZ = (r, len, seg = 16) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateX(Math.PI / 2); return g; };

export function makeHand(side, glove, sleeve, o = {}) {
  const g = new THREE.Group();
  part(rb(0.036, 0.09, 0.075, 0.012), glove, g, 0.03 * side, -0.052, 0.014);
  for (let i = 0; i < 3; i++) part(new THREE.CapsuleGeometry(0.0115, 0.05, 4, 8), glove, g, 0.002 * side, -0.046 - i * 0.023, -0.031, 0, 0, Math.PI / 2);
  if (!o.noIndex) part(new THREE.CapsuleGeometry(0.0105, 0.05, 4, 8), glove, g, 0.019 * side, -0.02, -0.035, Math.PI / 2 - 0.2, 0, 0);
  part(new THREE.CapsuleGeometry(0.012, 0.045, 4, 8), glove, g, -0.021 * side, -0.02, 0.0, Math.PI / 2 + 0.15, 0, 0);
  const arm = new THREE.Group(); arm.position.set(0.034 * side, -0.075, 0.045); arm.rotation.set(o.ax ?? -1.15, (o.ay ?? -0.22) * side, 0); g.add(arm);
  part(new THREE.CylinderGeometry(0.034, 0.044, 0.34, 12), sleeve, arm, 0, -0.2, 0); part(new THREE.CylinderGeometry(0.047, 0.047, 0.035, 12), glove, arm, 0, -0.045, 0);
  return g;
}

function buildPistol(T) {
  const g = new THREE.Group(); const metal = T.mat('gunmetal', { color: 0x5a5f6a, rough: 0.8 }), dark = T.mat('gunmetal', { color: 0x2c2e33, rough: 0.95 }), grip = T.mat('grip', { color: 0x26262a }), glove = T.mat('leather', { color: 0x34343a }), sleeve = T.mat('fabric', { color: 0x262b33 });
  const slide = part(rb(0.028, 0.03, 0.19), metal, g, 0, 0.02, -0.07); g.userData.slide = slide;
  for (let i = 0; i < 6; i++) part(new THREE.BoxGeometry(0.0295, 0.022, 0.003), dark, slide, 0, 0, 0.05 + i * 0.007);
  part(new THREE.BoxGeometry(0.004, 0.012, 0.035), dark, slide, 0.0135, 0.004, -0.02);
  part(rb(0.026, 0.022, 0.15), dark, g, 0, -0.004, -0.06); part(rb(0.027, 0.105, 0.046, 0.008), grip, g, 0, -0.06, 0.008, 0.2);
  part(new THREE.TorusGeometry(0.02, 0.0035, 6, 16, Math.PI), dark, g, 0, -0.017, -0.045, 0, Math.PI / 2, Math.PI); part(new THREE.BoxGeometry(0.005, 0.02, 0.006), metal, g, 0, -0.022, -0.04, 0.3);
  const sup = part(cylZ(0.0165, 0.17, 20), dark, g, 0, 0.02, -0.25); for (let i = 0; i < 4; i++) part(cylZ(0.0172, 0.004, 20), metal, sup, 0, 0, -0.06 + i * 0.04);
  part(new THREE.BoxGeometry(0.006, 0.007, 0.008), dark, g, -0.008, 0.038, 0.018); part(new THREE.BoxGeometry(0.006, 0.007, 0.008), dark, g, 0.008, 0.038, 0.018); part(new THREE.BoxGeometry(0.004, 0.007, 0.008), dark, g, 0, 0.038, -0.155);
  const dot = new THREE.MeshBasicMaterial({ color: 0x66ffaa }); part(new THREE.SphereGeometry(0.0016, 6, 6), dot, g, -0.008, 0.0385, 0.0225); part(new THREE.SphereGeometry(0.0016, 6, 6), dot, g, 0.008, 0.0385, 0.0225); part(new THREE.SphereGeometry(0.0016, 6, 6), dot, g, 0, 0.0385, -0.1505);
  g.add(makeHand(1, glove, sleeve)); const lh = makeHand(-1, glove, sleeve, { noIndex: true, ay: -0.5 }); lh.position.set(-0.012, -0.03, -0.004); lh.rotation.set(0.1, 0.35, 0.25); g.add(lh);
  g.userData.sightY = 0.041; return g;
}
function buildSMG(T) {
  const g = new THREE.Group(); const metal = T.mat('gunmetal', { color: 0x4f545e, rough: 0.85 }), dark = T.mat('gunmetal', { color: 0x2a2c31, rough: 0.95 }), grip = T.mat('grip', { color: 0x26262a }), glove = T.mat('leather', { color: 0x34343a }), sleeve = T.mat('fabric', { color: 0x262b33 });
  part(rb(0.044, 0.068, 0.3, 0.006), metal, g, 0, 0.012, -0.12); part(rb(0.04, 0.05, 0.17, 0.006), dark, g, 0, 0.006, -0.35);
  for (let i = 0; i < 5; i++) { part(new THREE.BoxGeometry(0.042, 0.01, 0.018), metal, g, 0, 0.012, -0.29 - i * 0.03); }
  part(cylZ(0.011, 0.13, 12), dark, g, 0, 0.012, -0.49); part(cylZ(0.016, 0.045, 12), dark, g, 0, 0.012, -0.545);
  const mag = part(rb(0.03, 0.19, 0.046, 0.004), dark, g, 0, -0.12, -0.2, 0.12); g.userData.mag = mag;
  part(rb(0.034, 0.105, 0.046, 0.008), grip, g, 0, -0.07, 0.0, 0.25); part(new THREE.TorusGeometry(0.022, 0.0035, 6, 16, Math.PI), dark, g, 0, -0.025, -0.055, 0, Math.PI / 2, Math.PI);
  part(new THREE.BoxGeometry(0.012, 0.012, 0.22), dark, g, 0.015, 0.03, 0.14); part(new THREE.BoxGeometry(0.012, 0.012, 0.22), dark, g, -0.015, 0.03, 0.14); part(rb(0.045, 0.09, 0.02, 0.006), dark, g, 0, 0.0, 0.25);
  part(new THREE.BoxGeometry(0.02, 0.008, 0.3), dark, g, 0, 0.05, -0.14);
  part(rb(0.036, 0.012, 0.05, 0.003), dark, g, 0, 0.06, -0.12); const ring = part(new THREE.TorusGeometry(0.021, 0.004, 8, 24), dark, g, 0, 0.088, -0.12); part(rb(0.046, 0.05, 0.045, 0.006), dark, g, 0, 0.088, -0.12).visible = false;
  const lens = new THREE.MeshPhysicalMaterial({ color: 0x223040, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false });
  part(new THREE.CircleGeometry(0.02, 24), lens, g, 0, 0.088, -0.12); part(new THREE.CircleGeometry(0.0011, 10), new THREE.MeshBasicMaterial({ color: 0xff2a1a }), g, 0, 0.088, -0.1205);
  part(new THREE.CylinderGeometry(0.014, 0.012, 0.09, 12), grip, g, 0, -0.06, -0.34);
  g.add(makeHand(1, glove, sleeve)); const lh = makeHand(-1, glove, sleeve, { noIndex: true, ay: -0.75, ax: -1.0 }); lh.position.set(0, -0.045, -0.335); lh.rotation.set(0, 0.5, 0.1); g.add(lh);
  g.userData.sightY = 0.088; return g;
}
function buildRevolver(T) {
  const g = new THREE.Group(); const steel = T.mat('gunmetal', { color: 0x6c7078, rough: 0.75 }), dark = T.mat('gunmetal', { color: 0x1c1d20, rough: 1 }), wood = T.mat('wood', { color: 0xb07a52, tile: 0.2 }), glove = T.mat('leather', { color: 0x6b4a2e }), sleeve = T.mat('fabric', { color: 0x8c7a5a });
  part(rb(0.022, 0.05, 0.085, 0.004), steel, g, 0, 0.012, -0.03); const drum = part(cylZ(0.0265, 0.046, 18), steel, g, 0, 0.014, -0.035); g.userData.drum = drum;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; part(cylZ(0.006, 0.047, 8), dark, drum, Math.cos(a) * 0.027, Math.sin(a) * 0.027, 0); }
  part(cylZ(0.0105, 0.16, 14), steel, g, 0, 0.032, -0.15); part(new THREE.BoxGeometry(0.01, 0.014, 0.12), steel, g, 0, 0.016, -0.13); part(new THREE.BoxGeometry(0.003, 0.01, 0.014), dark, g, 0, 0.047, -0.22);
  part(new THREE.BoxGeometry(0.008, 0.02, 0.012), dark, g, 0, 0.048, 0.016, -0.5); g.userData.hammer = g.children[g.children.length - 1];
  part(rb(0.026, 0.1, 0.04, 0.01), wood, g, 0, -0.06, 0.022, 0.32); part(new THREE.TorusGeometry(0.019, 0.003, 6, 16, Math.PI), steel, g, 0, -0.018, -0.03, 0, Math.PI / 2, Math.PI);
  const h = makeHand(1, glove, sleeve); h.position.set(0, 0, 0.014); g.add(h);
  g.userData.sightY = 0.052; return g;
}

class Gun {
  constructor(ars, name) { this.ars = ars; this.name = name; this.def = GUNS[name]; this.mag = this.def.mag; this.reserve = this.def.reserve; this.cool = 0; this.reloadT = 0; this.kickZ = 0; this.kickR = 0; this.isGun = true;
    this.model = name === 'pistol' ? buildPistol(ars.game.tex) : name === 'smg' ? buildSMG(ars.game.tex) : buildRevolver(ars.game.tex);
    this.hip = name === 'smg' ? new THREE.Vector3(0.17, -0.2, -0.3) : new THREE.Vector3(0.15, -0.14, -0.36); this.adsPos = new THREE.Vector3(0, -this.model.userData.sightY, name === 'smg' ? -0.2 : -0.27); }
  get label() { return this.def.label; }
  get ammoText() { return [this.mag, this.reserve]; }
  canAim() { return this.reloadT <= 0; }
  update(dt, ctl) { const d = this.def, g = this.ars.game; this.cool -= dt; this.kickZ += (0 - this.kickZ) * Math.min(1, dt * 14); this.kickR += (0 - this.kickR) * Math.min(1, dt * 12);
    const ud = this.model.userData; if (ud.slide) ud.slide.position.z = -0.07 + this.kickZ * 0.6; if (ud.hammer) ud.hammer.rotation.x = -0.5 - this.kickR * 3;
    if (this.reloadT > 0) { const before = this.reloadT; this.reloadT -= dt; const total = d.reload; const marks = [0.75, 0.45, 0.12]; marks.forEach((m, i) => { if (before > total * m && this.reloadT <= total * m) g.audio.reload(i); });
      if (ud.mag) { const p = 1 - this.reloadT / total; ud.mag.position.y = -0.12 - Math.sin(Math.min(1, p * 1.6) * Math.PI) * 0.16; }
      if (ud.drum) ud.drum.rotation.z += dt * 9;
      if (this.reloadT <= 0) { const need = d.mag - this.mag, take = Math.min(need, this.reserve); this.mag += take; this.reserve -= take; } return; }
    if (ctl.reload && this.mag < d.mag && this.reserve > 0) { this.reloadT = d.reload; return; }
    const want = d.auto ? ctl.fireHeld : ctl.fire;
    if (want && this.cool <= 0) { if (this.mag <= 0) { if (ctl.fire) { g.audio.dry(); if (this.reserve > 0) this.reloadT = d.reload; } this.cool = 0.2; return; } this.fire(ctl); } }
  fire(ctl) { const d = this.def, g = this.ars.game, p = g.player, lvl = g.level, cam = g.gfx.camera; this.mag--; this.cool = d.rate; g.stats.shots++;
    const spread = (d.ads + (d.spread - d.ads) * (1 - p.aim)) * (1 + Math.min(2, p.speed * 0.25) * (1 - p.aim * 0.5)) + (p.onGround ? 0 : 0.03);
    cam.getWorldDirection(_a); _b.set((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(spread * 2); const dir = _a.add(_b).normalize(); const o = _c.copy(cam.position);
    const muz = this.ars.muzzleWorld(_d); const res = this.ars.hitscan(o, dir, 260, d.dmg, muz);
    if (d.tracer > 0 && Math.random() < d.tracer) g.fx.tracer(muz, res.end, 0xffe0a8, 0.012, 0.05);
    g.fx.muzzle(muz, dir, d.flash, d.sound === 'sup' ? [1.6, 1.3, 1.0] : [3.2, 2.1, 0.9]); g.audio.shot(d.sound, null); g.emitNoise(p.pos, d.noise, d.noise > 20);
    this.kickZ = 0.05 + d.kick; this.kickR = 0.5 + d.kick * 6; p.recoil(d.kick * (0.75 + Math.random() * 0.5) * (1 - 0.35 * p.aim), (Math.random() - 0.5) * d.kick * 0.7); p.shake = Math.min(1, p.shake + d.kick * 4); g.input.rumble(0.5, 0.8, 70);
    if (this.name !== 'revolver') { cam.getWorldDirection(_a); _b.set(_a.z, 0, -_a.x).normalize().multiplyScalar(-1); g.fx.shell(_c.copy(muz).addScaledVector(_a, -0.25), _d.copy(_b).multiplyScalar(1.6 + Math.random()).add(p.vel).setY(1.6 + Math.random())); }
    if (ud_drum(this)) this.model.userData.drum.rotation.z += Math.PI / 3; }
  addAmmo(n) { this.reserve = Math.min(this.def.reserve * 2, this.reserve + n); }
}
const ud_drum = (w) => !!w.model.userData.drum;

export class Arsenal {
  constructor(game) { this.game = game; this.rig = new THREE.Group(); this.holder = new THREE.Group(); this.rig.add(this.holder); this.slots = []; this.cur = null; this.next = null; this.swap = 1; this.sway = new THREE.Vector2(); this.melee = 0; this.gadgetT = 0; this.lower = 0; this.hidden = false; }
  attach(camera) { camera.add(this.rig); if (!this.fill) { this.fill = new THREE.PointLight(0xb8c8e0, 0.35, 1.6, 2); this.fill.position.set(0.25, 0.12, 0.1); this.rig.add(this.fill); } }
  give(nameOrWeapon) { let w = typeof nameOrWeapon === 'string' ? this.slots.find((s) => s.name === nameOrWeapon) : null; if (w) return w; w = typeof nameOrWeapon === 'string' ? new Gun(this, nameOrWeapon) : nameOrWeapon;
    w.model.visible = false; w.model.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.frustumCulled = false; m.onBeforeRender = (r) => r.getContext().depthRange(0, 0.06); m.onAfterRender = (r) => r.getContext().depthRange(0, 1); } });
    this.holder.add(w.model); this.slots.push(w); if (!this.cur) { this.cur = w; w.model.visible = true; this.swap = 0; } return w; }
  has(name) { return this.slots.some((s) => s.name === name); }
  get(name) { return this.slots.find((s) => s.name === name); }
  select(w) { if (!w || w === this.cur || this.next) return; this.next = w; }
  clear() { for (const w of this.slots) this.holder.remove(w.model); this.slots = []; this.cur = this.next = null; }
  muzzleWorld(out) { const w = this.cur; const m = w.def ? w.def.muzzle : [0, 0, -0.3]; return out.set(m[0], m[1], m[2]).applyMatrix4(w.model.matrixWorld); }
  // shared hit-scan: enemies, shootables, world
  hitscan(o, dir, maxDist, dmg, from) { const g = this.game, lvl = g.level; const w = lvl.raycast(o, dir, maxDist); let dist = w ? w.dist : maxDist; let npcHit = null;
    for (const n of lvl.npcs) { const h = n.rayHit(o, dir, dist); if (h) { dist = h.dist; npcHit = h; } }
    let sh = null; if (lvl.shootables) for (const s of lvl.shootables) { if (!s.on) continue; _a.subVectors(s.pos, o); const t = _a.dot(dir); if (t < 0 || t > dist) continue; if (_a.lengthSq() - t * t < s.r * s.r) { dist = t; sh = s; npcHit = null; } }
    const end = new THREE.Vector3().copy(o).addScaledVector(dir, dist);
    if (sh) { sh.fn(sh, end); g.stats.hits++; }
    else if (npcHit) { const n = npcHit.npc; g.stats.hits++; const killed = n.hit(dmg, npcHit.part, dir); g.fx.blood(end, dir); g.audio.impact(7, end); g.hud.hitMarker(killed, npcHit.part === 'head'); if (killed && npcHit.part === 'head') g.stats.headshots++; }
    else if (w) { g.fx.impact(w.point, w.normal, w.surf); g.audio.impact(w.surf, w.point); }
    return { end, npc: npcHit, world: w }; }
  update(dt, input, player, active) {
    const w = this.cur; if (!w) return; const g = this.game; g.promptOverride = '';
    if (active && g.showAwareness) for (const n of g.level.npcs) { if (!n.alive || n.state === 'combat') continue; const dx = player.pos.x - n.pos.x, dz = player.pos.z - n.pos.z; if (dx * dx + dz * dz < 4.4 && (-Math.sin(n.yaw) * dx - Math.cos(n.yaw) * dz) < 0.2 && Math.abs(player.pos.y - n.pos.y) < 1) { g.promptOverride = g.input.lastDevice === 'pad' ? '!RB · SILENT TAKEDOWN' : '!V · SILENT TAKEDOWN'; break; } }
    // switching
    if (active) { if (input.pressed('weapon1') && this.slots[0]) this.select(this.slots[0]); if (input.pressed('weapon2') && this.slots[1]) this.select(this.slots[1]); if (input.pressed('weapon3') && this.slots[2]) this.select(this.slots[2]);
      if (input.pressed('nextWeapon') && this.slots.length > 1) this.select(this.slots[(this.slots.indexOf(w) + 1) % this.slots.length]); }
    if (this.next) { this.swap += dt * 5; if (this.swap >= 1) { this.cur.model.visible = false; this.cur = this.next; this.next = null; this.cur.model.visible = true; g.audio.reload(1); } }
    else this.swap = Math.max(0, this.swap - dt * 4.5);
    const cw = this.cur; const busy = this.swap > 0.3 || this.melee > 0.1 || !active || this.hidden;
    const ctl = { fire: !busy && input.pressed('fire'), fireHeld: !busy && input.held('fire'), reload: !busy && input.pressed('reload'), aimHeld: !busy && input.held('aim') };
    const aiming = ctl.aimHeld && cw.canAim && cw.canAim() && !player.sprinting; player.aim += ((aiming ? 1 : 0) - player.aim) * Math.min(1, dt * 12); player.aimZoom = cw.def ? cw.def.zoom : 0; if (!cw.isGun) player.aim = 0;
    cw.update(dt, ctl);
    // melee
    if (active && input.pressed('melee') && this.melee <= 0 && !player.rope) { this.melee = 1; g.audio.whipSwish(); const cam = g.gfx.camera; cam.getWorldDirection(_a); let best = null, bd = 2.2;
      for (const n of g.level.npcs) { if (!n.alive) continue; _b.subVectors(n.pos, player.pos); const d = _b.length(); if (d < bd && _b.setY(0).normalize().dot(_c.set(_a.x, 0, _a.z).normalize()) > 0.5) { bd = d; best = n; } }
      if (best) { const behind = (-Math.sin(best.yaw) * (player.pos.x - best.pos.x) + -Math.cos(best.yaw) * (player.pos.z - best.pos.z)) < 0.2; g.audio.impact(7, best.pos); player.shake = 0.4;
        if (best.state !== 'combat' && behind) { best.hit(999, 'torso', _a); g.stats.takedowns++; g.hud.hitMarker(true, false); g.hud.toast('SILENT TAKEDOWN'); } else { const k = best.hit(55, 'torso', _a); if (!k) best.stunFor(0.9); g.hud.hitMarker(k, false); } } }
    this.melee = Math.max(0, this.melee - dt * 3.2);
    // viewmodel pose
    this.sway.x += (-input.lookX * 0.9 - this.sway.x) * Math.min(1, dt * 9); this.sway.y += (input.lookY * 0.9 - this.sway.y) * Math.min(1, dt * 9);
    const a = player.aim; const hip = cw.hip || HIP, ads = cw.adsPos || hip; const bobX = Math.cos(player.bob) * 0.006 * player.bobAmt * (1 - a * 0.85), bobY = Math.sin(player.bob * 2) * 0.006 * player.bobAmt * (1 - a * 0.85);
    const sprint = player.sprinting ? 1 : 0; this.lower += (((this.hidden ? 1 : 0) * 1.2 + sprint * 0.4) - this.lower) * Math.min(1, dt * 8);
    const sw = this.swap, low = this.lower; const rl = cw.reloadT > 0 ? Math.sin((1 - cw.reloadT / cw.def.reload) * Math.PI) : 0; const ml = Math.sin(this.melee * Math.PI);
    const h = this.holder; h.position.set(hip.x + (ads.x - hip.x) * a + bobX + this.sway.x * 0.02 - ml * 0.12, hip.y + (ads.y - hip.y) * a + bobY - sw * 0.28 - low * 0.22 - rl * 0.09 + this.sway.y * 0.015 - player.landDip * 0.25, hip.z + (ads.z - hip.z) * a + (cw.kickZ || 0) - ml * 0.2);
    h.rotation.set((cw.kickR || 0) * 0.09 + sw * 0.9 + low * 0.5 + rl * 0.55 + this.sway.y * 0.25 - ml * 0.3, this.sway.x * 0.35 + low * 0.5 * sprint + rl * 0.35 + ml * 0.9, this.sway.x * 0.3 + rl * 0.5 - (player.roll * 2));
  }
}
const HIP = new THREE.Vector3(0.15, -0.14, -0.36);
