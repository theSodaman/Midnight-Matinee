// Marigold: a raycast-suspension truck with a modelled cockpit, plus the lighter pursuit trucks.
import * as THREE from 'three';
import { canvasTex } from '../engine/tex.js';
import { NPC } from '../engine/npc.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _f = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
const WHEELS = [[-0.98, -0.25, -1.55, 1], [0.98, -0.25, -1.55, 1], [-0.98, -0.25, 1.45, 0], [0.98, -0.25, 1.45, 0]];
const BODY = [[0, 0.1, -2.35, 0.75], [0, 0.1, 2.25, 0.75], [-0.85, 0.1, -1.6, 0.6], [0.85, 0.1, -1.6, 0.6], [-0.85, 0.1, 1.5, 0.6], [0.85, 0.1, 1.5, 0.6], [0, 1.15, 0.1, 0.7]];

export function buildTruck(T, color, cockpit) {
  const g = new THREE.Group(); const paint = T.mat('paint_dusty', { color }), dark = T.mat('paint', { color: 0x1c1c1e }), rust = T.mat('rustplate', { color: 0x8a8a8a }), fabric = T.mat('fabric', { color: 0xa89468 }), leather = T.mat('leather', { color: 0x5a3420 }), tire = T.mat('tire'), wood = T.mat('wood', { color: 0x9a7a56 });
  const P = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  P(B(1.5, 0.16, 4.5), dark, 0, -0.18, 0); P(B(1.5, 0.62, 1.7), paint, 0, 0.32, -1.6); P(B(1.3, 0.1, 1.6), paint, 0, 0.66, -1.62); P(B(1.36, 0.5, 0.08), rust, 0, 0.3, -2.47); for (let i = -4; i <= 4; i++) P(B(0.035, 0.44, 0.03), dark, i * 0.14, 0.3, -2.52);
  P(B(1.9, 0.14, 0.2), rust, 0, -0.12, -2.6); P(B(1.9, 0.14, 0.2), rust, 0, -0.12, 2.42);
  for (const s of [-1, 1]) { const f = P(new THREE.CylinderGeometry(0.62, 0.62, 0.42, 16, 1, false, 0, Math.PI), paint, s * 0.98, -0.05, -1.55, 0, 0, Math.PI / 2); f.rotation.set(0, 0, Math.PI / 2); f.rotateY(Math.PI / 2); const r = P(new THREE.CylinderGeometry(0.62, 0.62, 0.4, 16, 1, false, 0, Math.PI), paint, s * 0.98, -0.05, 1.45); r.rotation.set(0, 0, Math.PI / 2); r.rotateY(Math.PI / 2);
    P(new THREE.CylinderGeometry(0.15, 0.17, 0.2, 14), rust, s * 0.62, 0.45, -2.42, Math.PI / 2); const hl = P(new THREE.CircleGeometry(0.135, 14), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffe2a0, emissiveIntensity: 3 }), s * 0.62, 0.45, -2.525, 0, Math.PI); hl.castShadow = false;
    P(B(0.08, 0.6, 1.25), paint, s * 0.92, 0.3, -0.1); P(B(0.06, 0.34, 1.5), paint, s * 0.95, 0.2, 1.5); P(B(0.3, 0.05, 2.6), dark, s * 1.08, -0.3, -0.05); }
  P(B(1.84, 0.62, 0.08), paint, 0, 0.32, -0.74); P(B(1.84, 0.7, 0.08), paint, 0, 0.36, 0.55); P(B(1.84, 0.1, 1.3), dark, 0, 0.0, -0.1);
  // bed + tarp + spare
  P(B(1.9, 0.08, 1.8), wood, 0, 0.06, 1.5); P(B(1.9, 0.4, 0.06), paint, 0, 0.28, 2.38); const tarp = P(new THREE.CylinderGeometry(0.95, 0.95, 1.7, 14, 1, false, 0, Math.PI), fabric, 0, 0.42, 1.5); tarp.rotation.set(Math.PI / 2, 0, 0); tarp.rotateY(Math.PI / 2); tarp.scale.set(1, 1, 0.75); P(new THREE.CylinderGeometry(0.44, 0.44, 0.24, 16), tire, 0, 0.5, 2.52, Math.PI / 2);
  // wheels
  const wheels = WHEELS.map(([x, y, z]) => { const w = new THREE.Group(); w.position.set(x, y, z); g.add(w); const spin = new THREE.Group(); w.add(spin); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.3, 20), tire); t.rotation.z = Math.PI / 2; t.castShadow = true; spin.add(t); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 10), paint); hub.rotation.z = Math.PI / 2; spin.add(hub); for (let i = 0; i < 5; i++) { const nut = new THREE.Mesh(B(0.33, 0.05, 0.05), rust); nut.position.set(0, Math.cos(i * 1.2566) * 0.12, Math.sin(i * 1.2566) * 0.12); spin.add(nut); } return { w, spin }; });
  const out = { group: g, wheels };
  if (cockpit) {
    // windshield frame, dash, wheel, seats
    for (const s of [-1, 1]) P(B(0.06, 0.74, 0.06), paint, s * 0.9, 1.0, -0.76, 0.12); P(B(1.86, 0.06, 0.06), paint, 0, 1.36, -0.8); P(B(0.04, 0.72, 0.04), paint, 0, 1.0, -0.76, 0.12);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.68), new THREE.MeshPhysicalMaterial({ color: 0xcfe0e8, roughness: 0.08, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 0.8 })); glass.position.set(0, 1.0, -0.77); glass.rotation.x = 0.12; glass.layers.set(1); g.add(glass);
    P(B(1.8, 0.2, 0.26), paint, 0, 0.56, -0.62, -0.25); const dial = (x, label, max) => { const t = canvasTex(256, 256, (c) => { c.fillStyle = '#e8dfc8'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.strokeStyle = '#1a1612'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#1a1612'; c.font = '700 26px Georgia, serif'; c.textAlign = 'center';
        for (let i = 0; i <= 8; i++) { const a = Math.PI * 0.75 + i / 8 * Math.PI * 1.5; c.save(); c.translate(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92 + 9); c.fillText(String(Math.round(max * i / 8)), 0, 0); c.restore(); c.beginPath(); c.moveTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); c.lineTo(128 + Math.cos(a) * 122, 128 + Math.sin(a) * 122); c.stroke(); } c.font = '600 20px Georgia, serif'; c.fillText(label, 128, 190); });
      const d = P(new THREE.CircleGeometry(0.085, 24), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }), x, 0.6, -0.5, -0.25); d.castShadow = false; P(new THREE.TorusGeometry(0.088, 0.008, 6, 24), rust, x, 0.6, -0.5, -0.25);
      const needle = new THREE.Mesh(B(0.006, 0.075, 0.004), new THREE.MeshBasicMaterial({ color: 0xc02010 })); needle.geometry.translate(0, 0.03, 0); needle.position.z = 0.004; d.add(needle); return needle; };
    out.speedo = dial(-0.55, 'KM/H', 160); out.tacho = dial(-0.3, 'RPM ×100', 48);
    const col = new THREE.Group(); col.position.set(-0.45, 0.62, -0.33); col.rotation.x = -0.45; g.add(col); const sw = new THREE.Group(); col.add(sw); P(new THREE.TorusGeometry(0.19, 0.016, 8, 28), dark, 0, 0, 0, 0, 0, 0, sw); for (let i = 0; i < 3; i++) { const sp = P(B(0.02, 0.19, 0.012), rust, 0, 0, 0, 0, 0, 0, sw); sp.geometry.translate(0, 0.095, 0); sp.rotation.z = i * 2.094; } P(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 8), dark, 0, 0, -0.2, Math.PI / 2, 0, 0, col); out.steer = sw;
    P(B(1.7, 0.14, 0.5), leather, 0, 0.14, 0.2); P(B(1.7, 0.6, 0.12), leather, 0, 0.5, 0.46, -0.12); const lever = P(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6), rust, 0.02, 0.28, -0.3, 0.3); P(new THREE.SphereGeometry(0.03, 8, 8), dark, 0.02, 0.46, -0.355);
    // hands on the wheel
    const glove = T.mat('leather', { color: 0x7a5636 }), sleeve = T.mat('fabric', { color: 0x9a8a68 }); for (const s of [-1, 1]) { const h = new THREE.Group(); sw.add(h); h.position.set(s * 0.17, 0.06, 0.01); P(new THREE.SphereGeometry(0.045, 10, 8), glove, 0, 0, 0.02, 0, 0, 0, h); const arm = P(new THREE.CylinderGeometry(0.036, 0.046, 0.42, 10), sleeve, s * 0.03, -0.1, 0.22, 1.15, 0, 0, h); }
    // bonnet ornament: a small brass marigold
    P(new THREE.SphereGeometry(0.04, 10, 8), T.mat('gold'), 0, 0.75, -2.3); for (let i = 0; i < 8; i++) P(new THREE.SphereGeometry(0.026, 6, 6), T.mat('gold'), Math.cos(i * 0.785) * 0.055, 0.75, -2.3 + Math.sin(i * 0.785) * 0.055);
  }
  return out;
}

export class Truck {
  constructor(game, level, pos, yaw) { this.game = game; this.level = level; const m = this.model = buildTruck(game.tex, 0xc8962a, true); level.scene.add(m.group);
    this.pos = pos.clone(); this.quat = new THREE.Quaternion().setFromAxisAngle(_a.set(0, 1, 0), yaw); this.vel = new THREE.Vector3(); this.ang = new THREE.Vector3(); this.mass = 1500; this.inertia = new THREE.Vector3(1900, 2300, 900);
    this.steer = 0; this.comp = [0.2, 0.2, 0.2, 0.2]; this.grounded = [0, 0, 0, 0]; this.spinA = 0; this.speed = 0; this.rpm = 0; this.health = 100; this.yaw = yaw; this.look = new THREE.Vector2(); this.chase = false; this.camPos = new THREE.Vector3(); this.flipT = 0; this.air = 0; this.obstacles = []; this.slip = 0; this.fwd = new THREE.Vector3(0, 0, -1); this.hurtT = 9; this.frozen = false; this.throttleOverride = null;
    // passenger holding the crown
    const idris = new NPC(game, level, { pos: new THREE.Vector3(), outfit: 'idris', kind: 'brawler' }); level.npcs.splice(level.npcs.indexOf(idris), 1); level.scene.remove(idris.root); idris.root.position.set(0.45, -0.66, 0.2); idris.root.rotation.y = 0; m.group.add(idris.root);
    idris.legR.th.rotation.x = idris.legL.th.rotation.x = -1.5; idris.legR.kn.rotation.x = idris.legL.kn.rotation.x = 1.45; idris.armR.sh.rotation.set(-0.8, 0, -0.1); idris.armL.sh.rotation.set(-0.8, 0, 0.1); idris.armR.el.rotation.x = idris.armL.el.rotation.x = -1.0; idris.spine.rotation.x = 0.05; this.idris = idris; idris.root.traverse((o) => { if (o.isMesh && o.geometry.boundingSphere === null) o.geometry.computeBoundingSphere(); }); if (idris.root.children[0]) idris.armR.el.children.forEach((c) => { if (c.geometry && c.geometry.parameters && c.geometry.parameters.depth === 0.5) c.visible = false; });
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 8, 20), game.tex.mat('gold')); crown.rotation.x = Math.PI / 2; crown.position.set(0.45, 0.42, -0.12); m.group.add(crown); const cl = new THREE.PointLight(0xffd27a, 0.6, 1.6, 2); cl.position.copy(crown.position); m.group.add(cl); this.sync(); }
  sync() { const g = this.model.group; g.position.copy(this.pos); g.quaternion.copy(this.quat); }
  damage(n, silent) { if (this.game.godMode) return; this.health -= n * this.game.difficulty.dmg; this.hurtT = 0; if (!silent) this.game.audio.crash(Math.min(2, n * 0.1)); if (this.health <= 0 && !this.dead) { this.dead = true; this.game.fx.explosion(this.pos, 1.5); this.game.onPlayerDeath('Marigold has taken all she can. Keep her off the walls and away from their bumpers.'); } }
  impulse(v) { this.vel.add(v); }
  update(dt, input) {
    const L = this.level, g = this.game; const steps = Math.max(1, Math.min(8, Math.ceil(dt / (1 / 120)))), h = dt / steps; const ctl = !this.frozen && !this.dead;
    let thr = ctl ? input.throttle : 0, brk = ctl ? input.brake : 0; const hb = ctl && input.held('jump'); if (this.throttleOverride !== null) thr = this.throttleOverride; const steerIn = ctl ? -input.moveX : 0;
    if (ctl && input.pressed('camera')) this.chase = !this.chase; if (ctl && input.pressed('reload')) this.recover();
    const fwdSp = this.vel.dot(this.fwd); const maxSteer = 0.6 / (1 + Math.abs(fwdSp) * 0.075); this.steer += (steerIn * maxSteer - this.steer) * Math.min(1, dt * 7);
    this.look.x += (-input.lookX - this.look.x * (Math.abs(input.lookX) > 0.0005 ? 0 : dt * 1.6)); this.look.x = THREE.MathUtils.clamp(this.look.x, -2.4, 2.4); this.look.y = THREE.MathUtils.clamp(this.look.y - input.lookY, -0.5, 0.5); if (Math.abs(input.lookX) + Math.abs(input.lookY) < 0.0005) { this.look.x *= 1 - Math.min(1, dt * 1.4); this.look.y *= 1 - Math.min(1, dt * 1.4); }
    let anyGround = 0, slip = 0;
    for (let st = 0; st < steps; st++) {
      const up = _a.set(0, 1, 0).applyQuaternion(this.quat).clone(), fw = _b.set(0, 0, -1).applyQuaternion(this.quat).clone(), rt = _c.set(1, 0, 0).applyQuaternion(this.quat).clone();
      const F = new THREE.Vector3(0, -this.mass * 16, 0), Tq = new THREE.Vector3(); const rest = 0.42, rad = 0.46; anyGround = 0;
      for (let i = 0; i < 4; i++) { const [lx, ly, lz, front] = WHEELS[i]; const mount = _d.set(lx, ly + 0.35, lz).applyQuaternion(this.quat).add(this.pos).clone(); const hit = L.raycast(mount, _n.copy(up).negate(), rest + rad + 0.35);
        if (!hit) { this.comp[i] += (0 - this.comp[i]) * 0.2; this.grounded[i] = 0; continue; }
        const len = hit.dist - 0.35 - rad; const x = Math.min(rest + 0.12, rest - len); if (x <= 0) { this.comp[i] += (0 - this.comp[i]) * 0.2; this.grounded[i] = 0; continue; }
        this.grounded[i] = 1; anyGround++; const n = hit.normal; const r = hit.point.clone().sub(this.pos); const v = _d.copy(this.ang).cross(r).add(this.vel).clone(); const vn = v.dot(n);
        let Fs = 62000 * x - 5200 * vn; if (x > rest) Fs += (x - rest) * 400000; Fs = Math.max(0, Math.min(Fs, 60000)); this.comp[i] = x;
        const wf = fw.clone(); if (front) wf.applyAxisAngle(up, this.steer); _f.copy(wf).addScaledVector(n, -wf.dot(n)).normalize(); _s.crossVectors(_f, n).normalize(); const vf = v.dot(_f), vs = v.dot(_s);
        let Fy = -vs * this.mass * 0.25 * 16; let Fx = thr * Math.min(7200, 118000 / Math.max(6, Math.abs(vf))) * 0.5 * (vf > 39 ? 0 : 1) - vf * 28;
        if (brk > 0) Fx += vf > 1.5 ? -brk * 6500 : -brk * 3600 * (vf > -11 ? 1 : 0); if (hb && !front) { Fx = -Math.sign(vf) * Math.min(Math.abs(vf) * 2500, 5000); }
        const mu = (hb && !front ? 0.55 : 1.25) * Fs; const mag = Math.hypot(Fx, Fy); if (mag > mu) { slip += (mag - mu) / (mu + 1); Fx *= mu / mag; Fy *= mu / mag; }
        const fv = n.clone().multiplyScalar(Fs).addScaledVector(_f, Fx).addScaledVector(_s, Fy); F.add(fv); const ra = r.clone().addScaledVector(up, 0.38); Tq.add(ra.cross(fv)); }
      F.addScaledVector(this.vel, -0.55 * this.vel.length());
      if (anyGround < 2) { // settle orientation in the air so landings are survivable
        _d.set(0, 1, 0); const ax = up.clone().cross(_d); Tq.addScaledVector(ax, 5200); Tq.addScaledVector(this.ang, -1800); this.air += h; } else this.air = 0;
      this.vel.addScaledVector(F, h / this.mass); const inv = _q.copy(this.quat).invert(); const tl = Tq.applyQuaternion(inv); tl.set(tl.x / this.inertia.x, tl.y / this.inertia.y, tl.z / this.inertia.z).applyQuaternion(this.quat); this.ang.addScaledVector(tl, h); this.ang.multiplyScalar(1 - 1.6 * h);
      this.pos.addScaledVector(this.vel, h); const w = this.ang.length(); if (w > 1e-5) { _q.setFromAxisAngle(_d.copy(this.ang).multiplyScalar(1 / w), w * h); this.quat.premultiply(_q).normalize(); }
      // body vs world and dynamic obstacles
      for (const [bx, by, bz, br] of BODY) { const c = _d.set(bx, by, bz).applyQuaternion(this.quat).add(this.pos).clone(); let depth = L.resolveSphere(c, br, _n);
        if (depth <= 0) for (const o of this.obstacles) { if (!o.on) continue; const d = c.distanceTo(o.pos); if (d < br + o.r) { depth = br + o.r - d; _n.subVectors(c, o.pos).normalize(); const res = o.hit ? o.hit(o, this) : null; if (res === 'pass') depth = 0; else if (res === 'soft') { _n.y = 0; _n.normalize(); this.pos.addScaledVector(_n, Math.min(depth, 0.5)); this.vel.addScaledVector(_n, 2.4); depth = 0; } break; } }
        if (depth > 0) { this.pos.addScaledVector(_n, depth); const r = c.sub(this.pos); const v = _f.copy(this.ang).cross(r).add(this.vel); const vn = v.dot(_n); if (vn < 0) { const j = -vn * 1.15; this.vel.addScaledVector(_n, j * 0.8); this.vel.multiplyScalar(1 - Math.min(0.3, -vn * 0.012)); const t = r.clone().cross(_n).multiplyScalar(j * this.mass * 0.25); const tl2 = t.applyQuaternion(_q.copy(this.quat).invert()); tl2.set(tl2.x / this.inertia.x, tl2.y / this.inertia.y, tl2.z / this.inertia.z).applyQuaternion(this.quat); this.ang.add(tl2);
            if (-vn > 5 && _n.y < 0.75) { this.damage((-vn - 4) * 2.2); g.player.shake = Math.min(1, 0.3 - vn * 0.05); g.fx.impact(c.add(this.pos).addScaledVector(_n, -br), _n, 1); g.input.rumble(1, 1, 200); } } } }
    }
    this.fwd.set(0, 0, -1).applyQuaternion(this.quat); this.speed = this.vel.dot(this.fwd); this.slip = slip / steps; this.yaw = Math.atan2(-this.fwd.x, -this.fwd.z);
    const up = _a.set(0, 1, 0).applyQuaternion(this.quat); if (up.y < 0.25 && this.vel.length() < 4) { this.flipT += dt; if (this.flipT > 1.6) this.recover(); } else this.flipT = 0;
    if (ctl && thr > 0.5 && Math.abs(this.speed) < 1.6 && !g.cine) { this.stuckT = (this.stuckT || 0) + dt; if (this.stuckT > 2.2) { this.stuckT = 0; this.recover(); g.hud.toast('BACK ON THE LINE'); } } else this.stuckT = 0;
    this.hurtT += dt; if (this.hurtT > 5 && this.health < 100 && !this.dead) this.health = Math.min(100, this.health + dt * 5);
    // visuals
    this.sync(); const M = this.model; this.spinA += this.speed * dt / 0.46; M.wheels.forEach((w, i) => { w.w.position.y = WHEELS[i][1] + 0.35 - 0.42 + this.comp[i] - 0.0; w.spin.rotation.x = -this.spinA; w.w.rotation.y = WHEELS[i][3] ? this.steer : 0; });
    const gear = Math.min(3, Math.floor(Math.abs(this.speed) / 10.5)); const rp = 0.22 + 0.78 * ((Math.abs(this.speed) - gear * 10.5) / 10.5 * 0.75 + 0.2) * (0.5 + 0.5 * Math.max(thr, 0.3)); this.rpm += (rp - this.rpm) * Math.min(1, dt * 6);
    if (M.steer) { M.steer.rotation.z = this.steer * 3.2; M.speedo.rotation.z = Math.PI * 0.75 - Math.min(160, Math.abs(this.speed) * 3.6) / 160 * Math.PI * 1.5; M.tacho.rotation.z = Math.PI * 0.75 - this.rpm * Math.PI * 1.4; this.idris.head.rotation.y = Math.sin(L.time * 0.7) * 0.3; }
    g.audio.setLoop('engine', 0.16 + 0.1 * thr, 42 + this.rpm * 130, 300 + this.rpm * 1700); g.audio.setLoop('skid', Math.min(0.25, this.slip * 0.12) * (anyGround ? 1 : 0)); g.audio.setLoop('road', Math.min(0.2, Math.abs(this.speed) * 0.006) * (anyGround ? 1 : 0.2));
    if (anyGround && Math.abs(this.speed) > 4 && g.fx) { const n = Math.min(3, Math.abs(this.speed) * 0.06 + this.slip); for (let i = 0; i < n; i++) if (Math.random() < 0.6) { const w = 2 + (Math.random() * 2 | 0); _d.set(WHEELS[w][0], -0.6, WHEELS[w][2] + 0.4).applyQuaternion(this.quat).add(this.pos); g.fx.smoke.emit(_d.x, _d.y, _d.z, this.vel.x * 0.2 + (Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, this.vel.z * 0.2 + (Math.random() - 0.5) * 2, 1.2 + Math.random(), 0.6, 3.4 + Math.random() * 2, 0.8, 0.66, 0.48, 0.3, 0.1, 1.2); } }
    g.player.pos.copy(this.pos); g.player.eye.copy(this.pos).y += 0.9; g.player.vel.copy(this.vel); g.player.speed = Math.abs(this.speed); g.player.health = this.health; g.player.lastHurt = this.hurtT; g.player.forward.copy(this.fwd); g.player.onGround = true; g.player.shake = Math.max(0, g.player.shake - dt * 2);
  }
  recover() { const L = this.level; if (L.onRecover) L.onRecover(this); else { this.pos.y += 1.5; this.quat.setFromAxisAngle(_a.set(0, 1, 0), this.yaw); this.vel.set(0, 0, 0); this.ang.set(0, 0, 0); } }
  applyCamera(cam, dt) { const g = this.game; const sp = Math.abs(this.speed); const sh = g.player.shake * g.player.shake + sp * 0.0006 * (this.air > 0.1 ? 0 : 1); const t = this.level.time;
    const tf = 78 + Math.min(16, sp * 0.42); if (Math.abs(cam.fov - tf) > 0.05) { cam.fov += (tf - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
    if (this.chase) { const want = _a.set(0, 2.9, 7.2).applyAxisAngle(_b.set(0, 1, 0), this.look.x).applyQuaternion(_q.setFromAxisAngle(_b.set(0, 1, 0), this.yaw)).add(this.pos); if (this.camPos.lengthSq() === 0) this.camPos.copy(want); this.camPos.lerp(want, Math.min(1, dt * 5)); cam.position.copy(this.camPos); cam.lookAt(_c.copy(this.pos).addScaledVector(this.fwd, 4).setY(this.pos.y + 1.2)); }
    else { cam.position.set(-0.45, 0.98, 0.14).applyQuaternion(this.quat).add(this.pos); _q.setFromEuler(new THREE.Euler(this.look.y - 0.03, this.look.x, 0, 'YXZ')); cam.quaternion.copy(this.quat).multiply(_q); this.camPos.set(0, 0, 0); }
    cam.position.x += Math.sin(t * 61) * 0.02 * sh; cam.position.y += Math.sin(t * 77) * 0.025 * sh; cam.rotateZ(Math.sin(t * 53) * 0.006 * sh);
    g.gfx.grade.uBlur.value += ((sp > 26 ? Math.min(0.32, (sp - 26) * 0.028) : 0) - g.gfx.grade.uBlur.value) * Math.min(1, dt * 3); }
}
