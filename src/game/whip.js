// The stockwhip: crack to stun, disarm and trigger things at range; latch onto anchors and swing.
import * as THREE from 'three';
import { makeHand } from './weapons.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const N = 22, SIDES = 6;

export class Whip {
  constructor(ars) { this.ars = ars; this.game = ars.game; this.name = 'whip'; this.label = 'STOCKWHIP'; this.isGun = false; this.cool = 0; this.t = -1; this.tip = new THREE.Vector3(); this.hit = null; this.range = 9.5; this.kickZ = 0; this.kickR = 0; this.reloadT = 0; this.def = { reload: 1, zoom: 0, muzzle: [0, 0.02, -0.2] };
    const T = this.game.tex; const g = this.model = new THREE.Group(); const leather = T.mat('leather', { color: 0x6b4226 }), glove = T.mat('leather', { color: 0x7a5636 }), sleeve = T.mat('fabric', { color: 0x9a8a68 });
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.013, 0.24, 10), leather); h.rotation.x = Math.PI / 2 - 0.5; h.position.set(0, -0.02, -0.06); g.add(h); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), leather); knob.position.set(0, -0.085, 0.045); g.add(knob);
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.07 + i * 0.012, 0.008, 6, 20), leather); c.position.set(-0.02, -0.11 - i * 0.004, -0.02); c.rotation.set(1.3, 0.3 * i, 0.2); g.add(c); } this.coils = g.children.slice(2);
    g.add(makeHand(1, glove, sleeve, { noIndex: true })); this.hip = new THREE.Vector3(0.24, -0.21, -0.44);
    // dynamic lash mesh (world space)
    const geo = this.geo = new THREE.BufferGeometry(); this.pos = new Float32Array(N * SIDES * 3); geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * SIDES * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const idx = []; for (let i = 0; i < N - 1; i++) for (let s = 0; s < SIDES; s++) { const a = i * SIDES + s, b = i * SIDES + (s + 1) % SIDES, c = a + SIDES, d = b + SIDES; idx.push(a, c, b, b, c, d); } geo.setIndex(idx);
    this.lash = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x4a2e1a, roughness: 0.7 })); this.lash.frustumCulled = false; this.lash.castShadow = true; this.lash.visible = false; this.pts = Array.from({ length: N }, () => new THREE.Vector3()); }
  get ammoText() { return null; }
  canAim() { return false; }
  enter(scene) { scene.add(this.lash); }
  _tube(r0, r1) { const p = this.pos, nrm = this.geo.attributes.normal.array; for (let i = 0; i < N; i++) { const a = this.pts[Math.max(0, i - 1)], b = this.pts[Math.min(N - 1, i + 1)]; _a.subVectors(b, a).normalize(); _b.crossVectors(_a, Math.abs(_a.y) > 0.95 ? _c.set(1, 0, 0) : _up).normalize(); _c.crossVectors(_a, _b); const r = r0 + (r1 - r0) * (i / (N - 1));
      for (let s = 0; s < SIDES; s++) { const an = s / SIDES * Math.PI * 2, cs = Math.cos(an), sn = Math.sin(an); const o = (i * SIDES + s) * 3; const nx = _b.x * cs + _c.x * sn, ny = _b.y * cs + _c.y * sn, nz = _b.z * cs + _c.z * sn; p[o] = this.pts[i].x + nx * r; p[o + 1] = this.pts[i].y + ny * r; p[o + 2] = this.pts[i].z + nz * r; nrm[o] = nx; nrm[o + 1] = ny; nrm[o + 2] = nz; } }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true; }
  update(dt, ctl) { const g = this.game, p = g.player, L = g.level, cam = g.gfx.camera; this.cool -= dt; this.kickR += (0 - this.kickR) * Math.min(1, dt * 10);
    cam.getWorldDirection(_d); const eye = cam.position; const hand = _a.set(0, -0.0, -0.2).applyMatrix4(this.model.matrixWorld).clone();
    // anchor targeting
    let hot = null, bs = 0.965; if (!p.rope) for (const an of L.anchors) { _b.subVectors(an.pos, eye); const dist = _b.length(); if (dist > 17 || dist < 2) continue; const dot = _b.multiplyScalar(1 / dist).dot(_d); if (dot > bs && L.los(eye, _c.copy(an.pos).addScaledVector(_b, -0.6))) { bs = dot; hot = an; } } g.anchorHot = hot; g.promptOverride = p.rope ? '!RELEASE TO LET GO · JUMP TO LEAP' : hot ? (g.input.lastDevice === 'pad' ? '!HOLD LT TO LATCH ON AND SWING' : '!HOLD RIGHT MOUSE TO LATCH ON AND SWING') : '';
    if (p.rope) { // swinging
      if (!ctl.aimHeld || g.input.pressed('jump') || p.onGround && p.rope.t > 0.5) { const boost = p.onGround ? 0 : 1; p.rope = null; if (boost) { p.vel.multiplyScalar(1.12); p.vel.y += 2.6; } g.audio.whipSwish(); }
      else { p.rope.t += dt; if (p.rope.len > p.rope.want) p.rope.len = Math.max(p.rope.want, p.rope.len - dt * 5); if (Math.random() < dt * 1.5) g.audio.rope(); const an = p.rope.anchor; for (let i = 0; i < N; i++) { const s = i / (N - 1); this.pts[i].lerpVectors(hand, an, s); } this._tube(0.012, 0.009); this.lash.visible = true; this.coils.forEach((c) => (c.visible = false)); return; } }
    if (ctl.aimHeld && hot && !p.rope && this.t < 0) { const dist = _b.set(p.pos.x, p.pos.y + 1.5, p.pos.z).distanceTo(hot.pos); p.rope = { anchor: hot.pos, len: dist + 0.2, want: Math.max(3, Math.min(dist, dist * 0.93)), t: 0 }; if (p.onGround) { p.vel.y = Math.max(p.vel.y, 3.5); p.onGround = false; p.airTime = 1; } g.audio.whipCrack(hot.pos); g.fx.dust(hot.pos, 4, [0.8, 0.7, 0.55], 0.5); this.kickR = 1; if (L.onSwing) L.onSwing(hot); return; }
    // crack
    if (ctl.fire && this.cool <= 0 && this.t < 0) { this.cool = 0.62; this.t = 0; this.kickR = 1.4; g.audio.whipSwish(); const o = eye; let dist = this.range; const w = L.raycast(o, _d, this.range); if (w) dist = w.dist; this.hit = { world: w, npc: null, target: null };
      for (const n of L.npcs) { // generous cone for enemies
        if (!n.alive) continue; _b.set(n.pos.x, n.pos.y + 1.2, n.pos.z).sub(o); const dn = _b.length(); if (dn > this.range + 0.5 || dn > dist + 0.8) continue; if (_b.multiplyScalar(1 / dn).dot(_d) > 0.955) { dist = dn; this.hit.npc = n; } }
      if (L.whipTargets) for (const t of L.whipTargets) { if (!t.on) continue; _b.subVectors(t.pos, o); const dn = _b.length(); if (dn > this.range + 1 || dn > dist + 1.2) continue; if (_b.multiplyScalar(1 / dn).dot(_d) > (t.cone || 0.97)) { dist = dn; this.hit.target = t; this.hit.npc = null; } }
      this.tip.copy(o).addScaledVector(_d, dist); this.fired = false; g.stats.shots++; }
    if (this.t >= 0) { this.t += dt / 0.36; const t = this.t; const ext = t < 0.42 ? Math.sin(t / 0.42 * Math.PI / 2) : Math.max(0, 1 - (t - 0.42) / 0.58); _b.subVectors(this.tip, hand); const len = _b.length(); _c.crossVectors(_b, _up).normalize();
      for (let i = 0; i < N; i++) { const s = i / (N - 1); const wv = Math.sin(s * Math.PI * 2.2 - t * 9) * (1 - ext) * 0.5 * s + Math.sin(s * Math.PI) * 0.25 * (1 - ext); this.pts[i].copy(hand).addScaledVector(_b, s * ext).addScaledVector(_c, wv).addScaledVector(_up, Math.sin(s * Math.PI) * 0.35 * (1 - ext * 0.8) - s * (1 - ext) * 0.4); }
      this._tube(0.013, 0.004); this.lash.visible = true; this.coils.forEach((c) => (c.visible = false));
      if (!this.fired && t >= 0.42) { this.fired = true; const h = this.hit; g.audio.whipCrack(this.tip); p.shake = Math.min(1, p.shake + 0.15); g.emitNoise(p.pos, 16, false); g.input.rumble(0.3, 0.9, 60);
        if (h.target) { h.target.fn(h.target); g.fx.dust(this.tip, 5, [0.85, 0.75, 0.6], 0.6); g.stats.hits++; }
        else if (h.npc) { const n = h.npc; g.stats.hits++; _c.copy(_d); const killed = n.hit(34, 'torso', _c); if (!killed) n.stunFor(2.4, true); g.hud.hitMarker(killed, false); g.fx.dust(this.tip, 4, [0.8, 0.7, 0.6], 0.5); g.audio.impact(7, this.tip); }
        else if (h.world) { g.fx.impact(h.world.point, h.world.normal, h.world.surf); g.fx.dust(h.world.point, 3, [0.8, 0.7, 0.55], 0.5); } }
      if (t >= 1) { this.t = -1; } }
    else { this.lash.visible = false; this.coils.forEach((c) => (c.visible = true)); } }
}
