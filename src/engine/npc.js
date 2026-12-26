// Enemies: procedurally built articulated figures with pose-driven animation and a stealth/combat state machine.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const G = {};
function geos() { if (G.ok) return G; G.ok = true;
  G.torso = new THREE.CylinderGeometry(0.2, 0.165, 0.52, 12); G.torso.scale(1, 1, 0.66); G.torso.translate(0, 0.26, 0);
  G.pelvis = new THREE.CylinderGeometry(0.17, 0.16, 0.2, 12); G.pelvis.scale(1, 1, 0.7);
  G.plate = new THREE.BoxGeometry(0.3, 0.3, 0.06); G.pouch = new THREE.BoxGeometry(0.08, 0.1, 0.05);
  G.head = new THREE.SphereGeometry(0.105, 16, 12); G.head.scale(0.95, 1.15, 1.05);
  G.helmet = new THREE.SphereGeometry(0.128, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58); G.visor = new THREE.BoxGeometry(0.17, 0.04, 0.03);
  G.hat = new THREE.CylinderGeometry(0.2, 0.2, 0.012, 16); G.crown = new THREE.CylinderGeometry(0.1, 0.115, 0.09, 14); G.scarf = new THREE.TorusGeometry(0.1, 0.045, 8, 14);
  G.uarm = new THREE.CapsuleGeometry(0.064, 0.2, 4, 10); G.uarm.translate(0, -0.15, 0); G.farm = new THREE.CapsuleGeometry(0.054, 0.19, 4, 10); G.farm.translate(0, -0.13, 0);
  G.hand = new THREE.BoxGeometry(0.085, 0.105, 0.06); G.shoulder = new THREE.SphereGeometry(0.098, 12, 8); G.pack = new THREE.BoxGeometry(0.27, 0.34, 0.12); G.belt = new THREE.CylinderGeometry(0.185, 0.185, 0.07, 12); G.belt.scale(1, 1, 0.72); G.collar = new THREE.CylinderGeometry(0.075, 0.11, 0.09, 10);
  G.thigh = new THREE.CapsuleGeometry(0.09, 0.3, 4, 10); G.thigh.translate(0, -0.22, 0); G.shin = new THREE.CapsuleGeometry(0.068, 0.31, 4, 10); G.shin.translate(0, -0.21, 0);
  G.boot = new THREE.BoxGeometry(0.115, 0.12, 0.29); G.knee = new THREE.SphereGeometry(0.07, 8, 6);
  G.gunBody = new THREE.BoxGeometry(0.05, 0.09, 0.42); G.gunBarrel = new THREE.CylinderGeometry(0.013, 0.013, 0.3, 8); G.gunBarrel.rotateX(Math.PI / 2); G.gunMag = new THREE.BoxGeometry(0.035, 0.16, 0.06); G.gunStock = new THREE.BoxGeometry(0.04, 0.08, 0.2);
  G.blade = new THREE.BoxGeometry(0.012, 0.06, 0.5);
  return G; }

const BODY_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.12 });
const partCache = new Map();
// Merge each bone's pieces into one vertex-coloured mesh (cached per outfit) so a figure costs ~13 draw calls.
function bodyParts(name, kit, kind) { const key = name + ':' + (kind === 'brawler' ? 'b' : 'g'); if (partCache.has(key)) return partCache.get(key); const g = geos(); const out = {}; const acc = {};
  const add = (bone, geo, color, x = 0, y = 0, z = 0, rx = 0, sx = 1, sy = 1) => { const c = geo.clone(); if (sx !== 1 || sy !== 1) c.scale(sx, sy, 1); if (rx) c.rotateX(rx); c.translate(x, y, z); const col = new THREE.Color(color); const n = c.attributes.position.count; const arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; } c.setAttribute('color', new THREE.BufferAttribute(arr, 3)); (acc[bone] = acc[bone] || []).push(c.index ? c.toNonIndexed() : c); };
  const suit = kit.suit, armor = kit.armor, skin = kit.skin, boot = 0x0c0c0d, gunC = 0x15171a;
  add('hips', g.pelvis, suit); add('spine', g.torso, suit); add('spine', g.plate, armor, 0, 0.3, -0.115); add('spine', g.plate, armor, 0, 0.3, 0.115); add('spine', g.pouch, armor, -0.1, 0.1, -0.14); add('spine', g.pouch, armor, 0.02, 0.1, -0.14); add('spine', g.pouch, armor, 0.13, 0.1, -0.13); add('spine', g.pack, armor, 0, 0.3, 0.17); add('spine', g.collar, armor, 0, 0.55, 0); add('hips', g.belt, armor, 0, 0.09, 0); add('thigh', g.pouch, armor, 0.095, -0.2, 0);
  if (kit.scarf) add('spine', g.scarf, kit.scarf, 0, 0.53, 0, Math.PI / 2);
  add('head', g.head, skin, 0, 0.06, 0); if (kit.helmet) add('head', g.helmet, armor, 0, 0.075, 0.005); if (kit.hat) { add('head', g.crown, kit.cap || armor, 0, 0.165, 0.005, 0, 1.12, 1); add('head', g.visor, 0x1a1a1a, 0, 0.08, -0.095, 0, 0.9, 1.1); }
  add('uarm', g.shoulder, armor); add('uarm', g.uarm, suit); add('farm', g.farm, suit); add('farm', g.hand, boot, 0, -0.3, 0);
  add('thigh', g.thigh, suit); add('shin', g.knee, armor, 0, 0, -0.02); add('shin', g.shin, suit); add('shin', g.boot, boot, 0, -0.45, -0.05);
  add('gun', g.gunBody, gunC); add('gun', g.gunBarrel, gunC, 0, 0.015, -0.34); add('gun', g.gunMag, gunC, 0, -0.1, -0.04, 0.15); add('gun', g.gunStock, gunC, 0, -0.015, 0.3); add('blade', g.blade, 0xa8aeb4, 0, -0.34, -0.22);
  for (const k in acc) out[k] = mergeGeometries(acc[k].map((c) => { c.deleteAttribute('uv'); return c; }), false); partCache.set(key, out); return out; }

export const OUTFITS = {
  guard: { suit: 0x1c2126, armor: 0x2b3238, skin: 0xb98a6a, visor: 0x2ef0d0, helmet: true },
  heavy: { suit: 0x25211e, armor: 0x4a4038, skin: 0xb98a6a, visor: 0xffa030, helmet: true, scale: 1.12 },
  raider: { suit: 0x6b5a44, armor: 0x3d3229, skin: 0xa8785a, hat: true, cap: 0x4a5a48, scarf: 0x7a2f22 },
  idris: { suit: 0x3f5a6a, armor: 0x6a5238, skin: 0x5a3a26, scarf: 0xc8a040 },
  boss: { suit: 0x2a2f38, armor: 0x7a6a4a, skin: 0xb98a6a, visor: 0xff3a2a, helmet: true, scale: 1.15 },
};

export class NPC {
  constructor(game, level, o) {
    this.game = game; this.level = level; const g = geos(); const kit = OUTFITS[o.outfit || 'guard']; this.kit = kit;
    this.kind = o.kind || 'gunner'; this.hp = this.maxHp = o.hp || 100; this.alive = true; this.state = 'patrol'; this.alert = 0; this.pos = new THREE.Vector3().copy(o.pos); this.yaw = o.yaw || 0; this.aimPitch = 0;
    this.route = o.route || null; this.routeI = 0; this.wait = 0; this.path = null; this.pathI = 0; this.speed = 0; this.phase = Math.random() * 6; this.lastKnown = new THREE.Vector3(); this.lostT = 0; this.seeT = 0;
    this.fireT = 1 + Math.random(); this.burst = 0; this.react = 0; this.stun = 0; this.flinch = 0; this.thinkT = Math.random() * 0.2; this.sees = false; this.repoT = 3 + Math.random() * 3; this.dmg = o.dmg || 9; this.acc = o.acc || 0.5;
    this.viewDist = o.viewDist || 30; this.armed = this.kind !== 'brawler'; this.deadT = 0; this.deathKind = 0; this.onDeath = o.onDeath || null; this.meleeT = 0; this.name = o.name || ''; this.guardPos = this.pos.clone(); this.guardYaw = this.yaw; this.deaf = !!o.deaf; this.hold = !!o.hold;
    this.visorMat = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: kit.visor || 0x000000, emissiveIntensity: 3.5, roughness: 0.2 });
    const root = this.root = new THREE.Group(); const sc = kit.scale || 1; root.scale.setScalar(sc); this.scale = sc;
    const parts = bodyParts(o.outfit || 'guard', kit, this.kind);
    const M = (name, parent) => { if (!parts[name]) return null; const me = new THREE.Mesh(parts[name], BODY_MAT); me.castShadow = true; me.receiveShadow = true; parent.add(me); return me; };
    const P = (parent, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };
    this.body = P(root, 0, 0, 0); this.hips = P(this.body, 0, 0.96, 0); M('hips', this.hips);
    this.spine = P(this.hips, 0, 0.08, 0); M('spine', this.spine); this.head = P(this.spine, 0, 0.6, 0); M('head', this.head);
    if (kit.helmet) { const v = new THREE.Mesh(g.visor, this.visorMat); v.position.set(0, 0.07, -0.1); this.head.add(v); }
    const arm = (side) => { const sh = P(this.spine, 0.245 * side, 0.46, 0); M('uarm', sh); const el = P(sh, 0, -0.3, 0); M('farm', el); return { sh, el }; };
    this.armR = arm(1); this.armL = arm(-1);
    const leg = (side) => { const th = P(this.hips, 0.1 * side, -0.02, 0); M('thigh', th); const kn = P(th, 0, -0.45, 0); M('shin', kn); return { th, kn }; };
    this.legR = leg(1); this.legL = leg(-1);
    this.gun = P(this.spine, 0.1, 0.25, -0.3);
    if (this.kind === 'brawler') { const bl = new THREE.Mesh(parts.blade, BODY_MAT); bl.castShadow = true; this.armR.el.add(bl); this.gun.visible = false; } else M('gun', this.gun);
    root.position.copy(this.pos); root.rotation.y = this.yaw; level.scene.add(root); level.npcs.push(this);
  }
  get eye() { return _d.set(this.pos.x, this.pos.y + 1.62 * this.scale, this.pos.z); }
  muzzle(out) { return out.set(0, 0.015, -0.5).applyMatrix4(this.gun.matrixWorld); }
  // --- damage ---
  hit(dmg, part, dir, silent) {
    if (!this.alive) return false; const mult = part === 'head' ? 3.2 : part === 'legs' ? 0.7 : 1; this.hp -= dmg * mult; this.flinch = 1;
    if (this.hp <= 0) { this.die(dir, part); return true; }
    this.game.audio.grunt(this.pos); if (this.state !== 'combat') this.alertTo(this.game.player.pos, true); return false;
  }
  die(dir, part) { this.alive = false; this.state = 'dead'; this.deadT = 0; const f = dir ? (dir.x * -Math.sin(this.yaw) + dir.z * -Math.cos(this.yaw)) : 1; this.deathKind = part === 'legs' ? 2 : f > 0 ? 0 : 1; if (Math.random() < 0.25) this.deathKind = 2;
    this.visorMat.emissiveIntensity = 0.3; this.game.audio.grunt(this.pos); if (this.onDeath) this.onDeath(this); this.game.onNpcDeath(this); }
  stunFor(t, disarm) { if (!this.alive) return; this.stun = Math.max(this.stun, t); this.flinch = 1; if (disarm && this.armed && this.kind !== 'heavy' && this.kind !== 'boss') { this.armed = false; this.kind = 'brawler'; this.gun.visible = false; } if (this.state !== 'combat') this.alertTo(this.game.player.pos, true); }
  alertTo(p, full) { if (!this.alive) return; this.lastKnown.copy(p); if (full) { if (this.state !== 'combat') { this.state = 'combat'; this.react = 0.35 + Math.random() * 0.4; this.game.onAlert(this); } this.alert = 1; this.lostT = 0; }
    else if (this.state === 'patrol') { this.state = 'suspicious'; this.wait = 1.2; this.path = null; } }
  hear(p, r) { if (!this.alive || this.deaf || this.state === 'combat') return; const d = this.pos.distanceTo(p); if (d < r) { this.alert = Math.min(0.95, this.alert + 0.45); this.alertTo(p, false); } }
  // --- per-frame ---
  update(dt, player) {
    if (!this.alive) { this._deadAnim(dt); return; }
    const lvl = this.level; this.thinkT -= dt; this.flinch = Math.max(0, this.flinch - dt * 3.5);
    if (this.stun > 0) { this.stun -= dt; this.speed = 0; this._pose(dt, 'stun'); this._place(dt); return; }
    // perception (staggered)
    if (this.thinkT <= 0) { this.thinkT = 0.12; const eye = _a.copy(this.eye); _b.copy(player.eye); _b.y -= 0.25; const d = eye.distanceTo(_b); let seen = false;
      if (!player.dead && d < this.viewDist * (this.state === 'combat' ? 1.6 : player.visibility) && !player.hidden) { _c.subVectors(_b, eye).multiplyScalar(1 / d); const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); const dot = _c.x * fx + _c.z * fz;
        if ((dot > (this.state === 'combat' ? -0.2 : 0.42) || d < (player.crouching ? 1.1 : 2.3)) && lvl.los(eye, _b)) seen = true; }
      this.sees = seen; this.dist = d;
      if (seen) { const rate = (0.55 + 2.6 * Math.max(0, 1 - d / this.viewDist)) * player.visibility * this.game.difficulty.detect; this.alert = Math.min(1, this.alert + rate * 0.12 * (this.state === 'suspicious' ? 1.5 : 1)); this.lastKnown.copy(player.pos); this.lostT = 0;
        if (this.alert >= 1 && this.state !== 'combat') this.alertTo(player.pos, true); else if (this.alert > 0.3 && this.state === 'patrol') { this.state = 'suspicious'; this.wait = 1.0; this.path = null; } }
      else if (this.state !== 'combat') this.alert = Math.max(0, this.alert - 0.12 * 0.22); }
    let pose = 'idle';
    if (this.state === 'patrol') { pose = this._patrol(dt); }
    else if (this.state === 'suspicious') { this._face(this.lastKnown, dt, 3); this.speed = 0; this.wait -= dt; pose = 'idle';
      if (this.wait <= 0) { if (!this.path) { this.path = lvl.path(this.pos, this.lastKnown); this.pathI = 0; } if (this._follow(dt, 1.6)) { this.state = 'search'; this.wait = 3.5; } pose = 'walk'; } }
    else if (this.state === 'search') { this.speed = 0; this.wait -= dt; this.yaw += Math.sin(this.wait * 1.7) * dt * 1.4; if (this.wait <= 0) { this.state = 'patrol'; this.path = null; this.alert = Math.min(this.alert, 0.3); } }
    else if (this.state === 'combat') pose = this._combat(dt, player);
    this._pose(dt, pose); this._place(dt);
  }
  _patrol(dt) { if (!this.route || this.route.length === 0) { // stationary guard: return to post
      if (this.pos.distanceToSquared(this.guardPos) > 1.5) { if (!this.path) { this.path = this.level.path(this.pos, this.guardPos); this.path.push(this.guardPos.clone()); this.pathI = 0; } if (this._follow(dt, 1.4)) this.path = null; return 'walk'; }
      const dy = angDiff(this.guardYaw + Math.sin(this.level.time * 0.35 + this.phase) * 0.5, this.yaw); this.yaw += dy * Math.min(1, dt * 2); this.speed = 0; return 'idle'; }
    if (this.wait > 0) { this.wait -= dt; this.speed = 0; this.yaw += Math.sin(this.level.time * 0.8 + this.phase) * dt * 0.5; return 'idle'; }
    const t = this.route[this.routeI]; if (this._moveTo(t, dt, 1.35)) { this.routeI = (this.routeI + 1) % this.route.length; this.wait = t.w ?? 1.5; } return 'walk'; }
  _combat(dt, player) { const lvl = this.level; this.repoT -= dt;
    if (this.sees) { this.seeT += dt; this.lostT = 0; this._face(player.pos, dt, 5.5); const d = this.dist; _a.copy(player.eye).sub(this.eye); this.aimPitch += (Math.atan2(_a.y - 0.2, Math.hypot(_a.x, _a.z)) - this.aimPitch) * Math.min(1, dt * 8);
      if (this.kind === 'brawler') { if (d > 1.7) { this._moveTo(player.pos, dt, 4.6); return 'run'; } this.speed = 0; this.meleeT -= dt; if (this.meleeT <= 0) { this.meleeT = 1.1; this.swing = 1; player.damage(this.dmg * 1.6, this.pos); this.game.audio.impact(7, this.pos); } return 'melee'; }
      if (this.react > 0) { this.react -= dt; this.speed = 0; return 'aim'; }
      // fire control
      this.fireT -= dt; if (this.burst > 0 && this.fireT <= 0) { this._shoot(player); this.burst--; this.fireT = this.burst > 0 ? (this.kind === 'heavy' || this.kind === 'boss' ? 0.085 : 0.11) : (0.7 + Math.random() * 0.9) / this.game.difficulty.rate; }
      else if (this.burst === 0 && this.fireT <= 0) { this.burst = this.kind === 'heavy' || this.kind === 'boss' ? 7 + (Math.random() * 5 | 0) : 2 + (Math.random() * 3 | 0); }
      // reposition now and then
      if (!this.hold && this.repoT <= 0 && this.burst === 0) { this.repoT = 3.5 + Math.random() * 4; const N = lvl.nav.nodes; let best = null, bs = 1e9; for (let i = 0; i < 6 && N.length; i++) { const n = N[(Math.random() * N.length) | 0]; const dn = n.distanceTo(this.pos); if (dn < 2 || dn > 12) continue; const dp = n.distanceTo(player.pos); if (dp < 5) continue; const s = Math.abs(dp - 12) + dn * 0.3; if (s < bs) { bs = s; best = n; } } if (best) { this.path = [best.clone()]; this.pathI = 0; } }
      if (this.path && !this.hold) { if (this._follow(dt, 3.0, true)) this.path = null; return 'aimwalk'; }
      if (d > 26 && !this.hold) { this._moveTo(player.pos, dt, 3.2, true); return 'aimwalk'; }
      this.speed = 0; return 'aim'; }
    this.seeT = 0; this.lostT += dt; this.burst = 0;
    if (this.hold) { this._face(this.lastKnown, dt, 3); this.speed = 0; if (this.lostT > 9) { this.state = 'patrol'; this.alert = 0.4; } return 'aim'; }
    if (this.lostT > 0.8) { if (!this.path || this.repath < 0) { this.path = lvl.path(this.pos, this.lastKnown); this.path.push(this.lastKnown.clone()); this.pathI = 0; this.repath = 2.5; } this.repath -= dt;
      if (this._follow(dt, this.kind === 'brawler' ? 4.4 : 3.4)) { this.path = null; if (this.lostT > 4) { this.state = 'search'; this.wait = 5; this.game.onLost(this); } } return 'run'; }
    this.speed = 0; return 'aim'; }
  _shoot(player) { const g = this.game, lvl = this.level; const m = this.muzzle(_a); const target = _b.copy(player.eye); target.y -= 0.3 + Math.random() * 0.5; const d = m.distanceTo(target);
    const moving = player.speed > 4.8 ? 0.72 : 1; const chance = this.acc * g.difficulty.acc * moving * (player.crouching ? 0.85 : 1) * Math.max(0.25, 1 - d / 70) * Math.min(1, 0.45 + this.seeT * 0.35);
    const hit = Math.random() < chance; const dir = _c.subVectors(target, m).normalize(); if (!hit) { dir.x += (Math.random() - 0.5) * 0.09; dir.y += (Math.random() - 0.5) * 0.06; dir.z += (Math.random() - 0.5) * 0.09; dir.normalize(); }
    const w = lvl.raycast(m, dir, 120); const end = _d.copy(m).addScaledVector(dir, w ? w.dist : 120);
    if (hit && (!w || w.dist > d - 0.3)) { end.copy(target); player.damage(this.dmg, this.pos); } else { if (w) { g.fx.impact(w.point, w.normal, w.surf); if (w.point.distanceTo(player.eye) < 6) g.audio.impact(w.surf, w.point); } if (Math.random() < 0.5) g.audio.whiz(null); }
    g.fx.tracer(m, end, 0xffb070, 0.016, 0.06); g.fx.muzzle(m, dir, 0.8); g.audio.shot('rifle', this.pos); this.recoilK = 1; }
  _face(p, dt, rate) { const want = Math.atan2(-(p.x - this.pos.x), -(p.z - this.pos.z)); this.yaw += angDiff(want, this.yaw) * Math.min(1, dt * rate); }
  _moveTo(t, dt, sp, strafe) { const dx = t.x - this.pos.x, dz = t.z - this.pos.z; const d = Math.hypot(dx, dz); if (d < 0.35) { this.speed = 0; return true; } if (!strafe) this._face(t, dt, 6);
    const st = Math.min(d, sp * dt); this.pos.x += dx / d * st; this.pos.z += dz / d * st; this.speed = sp; this.phase += sp * dt * 2.1; return false; }
  _follow(dt, sp, strafe) { if (!this.path || this.pathI >= this.path.length) { this.speed = 0; return true; } if (this._moveTo(this.path[this.pathI], dt, sp, strafe)) this.pathI++; return this.pathI >= this.path.length; }
  _place(dt) { const lvl = this.level; const gy = lvl.groundY(this.pos.x, this.pos.z, this.pos.y + 1.1, 4); if (gy !== null) this.pos.y += (gy - this.pos.y) * Math.min(1, dt * 14);
    for (const o of lvl.npcs) { if (o === this || !o.alive) continue; const dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z; const d2 = dx * dx + dz * dz; if (d2 < 0.5 && d2 > 1e-4) { const d = Math.sqrt(d2); this.pos.x += dx / d * (0.7 - d) * 0.5; this.pos.z += dz / d * (0.7 - d) * 0.5; } }
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw; }
  _pose(dt, pose) { const k = Math.min(1, dt * 10); const ph = this.phase; const L = (o, x, y = 0, z = 0) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k; };
    const walk = pose === 'walk' || pose === 'aimwalk' || pose === 'run'; const amp = pose === 'run' ? 0.85 : walk ? 0.5 : 0; const s = Math.sin(ph), c = Math.cos(ph);
    L(this.legR.th, -s * amp); L(this.legL.th, s * amp); L(this.legR.kn, Math.max(0, c) * amp * 1.5 + (walk ? 0.08 : 0.04)); L(this.legL.kn, Math.max(0, -c) * amp * 1.5 + (walk ? 0.08 : 0.04));
    this.hips.position.y += ((0.96 + (walk ? Math.abs(c) * 0.03 * amp * 2 : 0) - (pose === 'stun' ? 0.12 : 0)) - this.hips.position.y) * k;
    const aim = pose === 'aim' || pose === 'aimwalk'; const fl = this.flinch;
    if (pose === 'stun') { L(this.spine, 0.55, 0, Math.sin(this.level.time * 9) * 0.1); L(this.armR.sh, -2.2, 0, -0.4); L(this.armR.el, -0.9); L(this.armL.sh, -2.0, 0, 0.5); L(this.armL.el, -1.0); L(this.head, 0.3); }
    else if (pose === 'melee' || (this.kind === 'brawler' && pose === 'run')) { this.swing = Math.max(0, (this.swing || 0) - dt * 3); const sw = this.swing; L(this.spine, 0.2 + sw * 0.3, sw * 0.6); L(this.armR.sh, -2.4 + sw * 2.2, 0, -0.2); L(this.armR.el, -0.6 + sw * 0.4); L(this.armL.sh, -0.6 + s * amp, 0, 0.2); L(this.armL.el, -0.9); L(this.head, -0.1); }
    else if (aim) { const p = this.aimPitch; L(this.spine, -p * 0.6 + 0.06 - fl * 0.25, 0.28, 0); L(this.head, -p * 0.4, -0.25); L(this.armR.sh, -1.25 - p * 0.4, -0.25, -0.1); L(this.armR.el, -0.75); L(this.armL.sh, -1.5 - p * 0.4, 0.2, 0.55); L(this.armL.el, -0.2);
      this.recoilK = Math.max(0, (this.recoilK || 0) - dt * 12); const g = this.gun; g.position.x += (0.14 - g.position.x) * k; g.position.y += (0.43 - g.position.y) * k; g.position.z += (-0.38 + this.recoilK * 0.04 - g.position.z) * k; L(g, 0, -0.28, 0); }
    else { L(this.spine, (pose === 'run' ? 0.25 : 0.03) - fl * 0.25, 0.1 + s * amp * 0.08, 0); L(this.head, 0, Math.sin(this.level.time * 0.5 + this.phase) * 0.35); L(this.armR.sh, -0.45, 0, -0.12); L(this.armR.el, -1.25); L(this.armL.sh, -0.75, 0, 0.42); L(this.armL.el, -1.15);
      const g = this.gun; g.position.x += (0.04 - g.position.x) * k; g.position.y += (0.2 - g.position.y) * k; g.position.z += (-0.27 - g.position.z) * k; L(g, 0.55, 0.6, 0); }
    if (this.kit.visor) { const col = this.state === 'combat' ? 0xff2a1a : this.state === 'patrol' ? this.kit.visor : 0xffc020; this.visorMat.emissive.lerp(_col.set(col), k); } }
  _deadAnim(dt) { if (this.deadT > 3) return; this.deadT += dt; const t = Math.min(1, this.deadT / 0.62); const e = t * t; const b = this.body, kd = this.deathKind; const k = Math.min(1, dt * 8);
    const L = (o, x, y = 0, z = 0) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k; };
    if (kd === 0) { b.rotation.x = e * 1.5; b.position.y = e * 0.14; b.position.z = e * 0.3; L(this.armR.sh, -0.4, 0, -1.0); L(this.armL.sh, -0.2, 0, 1.2); L(this.legR.th, -0.2, 0, -0.15); L(this.legL.kn, 0.6); }
    else if (kd === 1) { b.rotation.x = -e * 1.48; b.position.y = e * 0.16; b.position.z = -e * 0.3; L(this.armR.sh, -2.6, 0, -0.5); L(this.armL.sh, -2.2, 0, 0.9); L(this.legR.kn, 0.5); L(this.head, 0.3, 0.6); }
    else { this.hips.position.y += (0.42 - this.hips.position.y) * k; L(this.legR.th, -1.5); L(this.legL.th, -1.2); L(this.legR.kn, 2.3); L(this.legL.kn, 2.2); b.rotation.z = e * 1.35; b.position.y = e * 0.1; L(this.spine, 0.5); L(this.armR.sh, -0.3, 0, -0.4); L(this.armL.sh, -1.0, 0, 0.3); L(this.head, 0.4); }
    L(this.armR.el, -0.3); L(this.armL.el, -0.5); const g = this.gun; if (g.visible) { g.position.y += (-0.2 - g.position.y) * k; L(g, 0.2, 1.2, 1.4); }
    const gy = this.level.groundY(this.pos.x, this.pos.z, this.pos.y + 1.1, 4); if (gy !== null) { this.pos.y += (gy - this.pos.y) * k; this.root.position.y = this.pos.y; } }
  // ray test against simple hit volumes; returns {dist, part} or null
  rayHit(o, d, maxDist) { if (!this.alive) return null; let best = null; const s = this.scale; const crouch = this.stun > 0 ? 0.25 : 0;
    const parts = [['head', 1.66 - crouch, 0.15], ['torso', 1.28 - crouch * 0.6, 0.27], ['torso', 0.95, 0.25], ['legs', 0.5, 0.24], ['legs', 0.18, 0.2]];
    for (const [part, y, r] of parts) { _a.set(this.pos.x, this.pos.y + y * s, this.pos.z).sub(o); const tca = _a.dot(d); if (tca < 0) continue; const d2 = _a.lengthSq() - tca * tca; const rr = r * s * r * s; if (d2 > rr) continue; const t = tca - Math.sqrt(rr - d2); if (t < maxDist && (!best || t < best.dist)) best = { dist: t, part, npc: this }; }
    return best; }
  remove() { this.level.scene.remove(this.root); }
}
const _col = new THREE.Color();
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
export { angDiff };
