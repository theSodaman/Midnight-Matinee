// First-person character controller: capsule physics, sprint / crouch / jump / mantle, rope swing, camera feel.
import * as THREE from 'three';

const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _w = new THREE.Vector3(), _t = new THREE.Vector3(), _d = new THREE.Vector3(), _o = new THREE.Vector3();
const _c = { ground: false, ceil: false, wallX: 0, wallZ: 0, surf: 0 };

export class Player {
  constructor(game) {
    this.game = game; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.pitch = 0;
    this.r = 0.34; this.h = 1.78; this.eye = new THREE.Vector3(); this.forward = new THREE.Vector3(0, 0, -1);
    this.onGround = false; this.crouch = 0; this.crouching = false; this.sprinting = false; this.surf = 0; this.airTime = 0; this.jumpBuf = 0;
    this.health = 100; this.maxHealth = 100; this.lastHurt = 99; this.dead = false; this.safePos = new THREE.Vector3(); this.safeT = 0;
    this.bob = 0; this.bobAmt = 0; this.stepAcc = 0; this.landDip = 0; this.roll = 0; this.kick = new THREE.Vector2(); this.kickV = new THREE.Vector2(); this.shake = 0;
    this.fov = 75; this.baseFov = 75; this.aim = 0; this.mantle = null; this.rope = null; this.frozen = false; this.mode = 'foot';
    this.speedMul = 1; this.canSprint = true; this.noiseT = 0; this.visibility = 1; this.moved = 0; this.speed = 0; this.lookScale = 1;
  }
  spawn(pos, yaw) { this.pos.copy(pos); this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; this.health = this.maxHealth; this.dead = false; this.mantle = null; this.rope = null; this.safePos.copy(pos); this.crouch = 0; this.crouching = false; this.kick.set(0, 0); this.kickV.set(0, 0); this.frozen = false; this.mode = 'foot'; }
  damage(n, from) { if (this.dead || this.game.godMode) return; this.health -= n * this.game.difficulty.dmg; this.lastHurt = 0; this.shake = Math.min(1, this.shake + n * 0.03); this.game.hud.hurt(from, this); this.game.audio.hurt();
    if (this.health <= 0) { this.health = 0; this.dead = true; this.game.onPlayerDeath(); } }
  heal(n) { this.health = Math.min(this.maxHealth, this.health + n); }
  recoil(up, side) { this.kickV.x += up; this.kickV.y += side; }
  update(dt, level, input) {
    if (this.mode !== 'foot') return;
    // look
    if (!this.frozen && !this.dead) { this.yaw -= input.lookX * this.lookScale; this.pitch = THREE.MathUtils.clamp(this.pitch - input.lookY * this.lookScale, -1.5, 1.5); }
    _f.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); _r.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this.lastHurt += dt; if (this.lastHurt > 4.5 && !this.dead && this.health < this.maxHealth) this.health = Math.min(this.maxHealth, this.health + dt * 16);
    if (this.mantle) { this._mantle(dt); this._after(dt, level); return; }
    const ctl = !this.frozen && !this.dead; let ix = ctl ? input.moveX : 0, iy = ctl ? input.moveY : 0;
    // crouch
    const wantCrouch = ctl && input.held('crouch');
    if (!wantCrouch && this.crouching) { _o.copy(this.pos); _o.y += 1.0; const up = level.raycast(_o, _t.set(0, 1, 0), 1.0); if (!up) this.crouching = false; } else this.crouching = wantCrouch;
    this.crouch += ((this.crouching ? 1 : 0) - this.crouch) * Math.min(1, dt * 12); const h = this.h - 0.68 * this.crouch;
    this.sprinting = ctl && this.canSprint && input.held('sprint') && iy > 0.3 && !this.crouching && this.aim < 0.3;
    let maxSp = (this.crouching ? 2.1 : this.sprinting ? 6.9 : 4.3) * this.speedMul * (1 - 0.4 * this.aim);
    _w.set(0, 0, 0).addScaledVector(_f, iy).addScaledVector(_r, ix);
    if (ctl && input.pressed('jump')) this.jumpBuf = 0.14; else this.jumpBuf -= dt;
    const steps = Math.min(6, Math.max(1, Math.ceil(dt / (1 / 120)))), sdt = dt / steps; let landed = false, preVy = this.vel.y;
    for (let s = 0; s < steps; s++) {
      if (this.rope) { // pendulum: gravity + light pumping, constrained to rope length below
        this.vel.y -= 22 * sdt; this.vel.addScaledVector(_w, 5.5 * sdt); this.vel.multiplyScalar(1 - 0.12 * sdt);
      } else if (this.onGround) {
        const sp = Math.hypot(this.vel.x, this.vel.z); const fr = Math.max(0, sp - Math.max(sp, 3) * 9 * sdt); if (sp > 0) { this.vel.x *= fr / sp; this.vel.z *= fr / sp; }
        const cur = this.vel.x * _w.x + this.vel.z * _w.z; const add = Math.min(maxSp - cur, 70 * sdt); if (add > 0) { this.vel.x += _w.x * add; this.vel.z += _w.z * add; }
        this.vel.y = Math.max(this.vel.y - 22 * sdt, -3);
      } else {
        const cur = this.vel.x * _w.x + this.vel.z * _w.z; const add = Math.min(maxSp * 0.9 - cur, 14 * sdt); if (add > 0) { this.vel.x += _w.x * add; this.vel.z += _w.z * add; }
        this.vel.y -= 22 * sdt; if (this.vel.y < -55) this.vel.y = -55;
      }
      if (this.jumpBuf > 0 && (this.onGround || this.airTime < 0.12) && !this.rope && this.vel.y < 4) { this.vel.y = 7.3; this.onGround = false; this.airTime = 1; this.jumpBuf = 0; this.game.audio.jump(); }
      this.pos.addScaledVector(this.vel, sdt);
      if (this.rope) { const a = this.rope.anchor; _d.set(this.pos.x, this.pos.y + 1.5, this.pos.z).sub(a); const dist = _d.length();
        if (dist > this.rope.len) { _d.multiplyScalar(1 / dist); const over = dist - this.rope.len; this.pos.addScaledVector(_d, -over); const vr = this.vel.dot(_d); if (vr > 0) this.vel.addScaledVector(_d, -vr); } }
      const y0 = this.pos.y; level.resolveCapsule(this.pos, this.r, h, _c);
      if (_c.ground) { if (!this.onGround && this.airTime > 0.25) landed = true; this.onGround = true; this.airTime = 0; this.surf = _c.surf; if (this.vel.y < 0) this.vel.y = 0; if (this.rope && this.rope.auto) this.rope = null; }
      else { if (this.onGround && this.vel.y <= 0 && !this.rope) { // stick to ground on down-slopes / steps
          const gy = level.groundY(this.pos.x, this.pos.z, this.pos.y + 0.3, 0.62); if (gy !== null && this.airTime === 0) { this.pos.y = gy; this.vel.y = 0; continue; } }
        this.onGround = false; this.airTime += sdt; }
      if (_c.ceil && this.vel.y > 0) this.vel.y = 0;
      if (_c.wallX || _c.wallZ) { const l = Math.hypot(_c.wallX, _c.wallZ); if (l > 0) { const nx = _c.wallX / l, nz = _c.wallZ / l; const vn = this.vel.x * nx + this.vel.z * nz; if (vn < 0) { this.vel.x -= nx * vn; this.vel.z -= nz * vn; } } }
    }
    if (landed) { this.landDip = Math.min(0.35, -preVy * 0.03); this.game.audio.land(this.surf, -preVy); this.game.emitNoise(this.pos, Math.min(12, -preVy * 0.9)); if (preVy < -17) this.damage((-preVy - 17) * 7, null); }
    // mantle: airborne, pushing into a ledge
    if (ctl && !this.onGround && !this.rope && iy > 0.2 && this.vel.y < 5 && (_c.wallX || _c.wallZ)) this._tryMantle(level, h);
    this._after(dt, level);
  }
  _tryMantle(level, h) {
    _o.set(this.pos.x + _f.x * 0.75, this.pos.y + 2.35, this.pos.z + _f.z * 0.75); const top = level.groundY(_o.x, _o.z, _o.y, 2.1); if (top === null) return;
    const rise = top - this.pos.y; if (rise < 0.45 || rise > 2.15) return;
    _o.set(this.pos.x, top + 0.25, this.pos.z); if (level.raycast(_o, _f, 1.0)) return; // blocked above ledge
    _o.set(this.pos.x + _f.x * 0.75, top + 0.2, this.pos.z + _f.z * 0.75); if (level.raycast(_o, _t.set(0, 1, 0), 1.2)) return; // no headroom
    this.mantle = { t: 0, from: this.pos.clone(), up: top + 0.02, to: new THREE.Vector3(this.pos.x + _f.x * 0.8, top + 0.02, this.pos.z + _f.z * 0.8), dur: 0.28 + rise * 0.14 };
    this.vel.set(0, 0, 0); this.game.audio.mantle();
  }
  _mantle(dt) { const m = this.mantle; m.t += dt / m.dur; const t = Math.min(1, m.t); const a = Math.min(1, t / 0.6), b = Math.max(0, (t - 0.45) / 0.55);
    const ea = a * a * (3 - 2 * a), eb = b * b * (3 - 2 * b); this.pos.set(m.from.x + (m.to.x - m.from.x) * eb, m.from.y + (m.up - m.from.y) * ea, m.from.z + (m.to.z - m.from.z) * eb);
    this.landDip = 0.12 * Math.sin(t * Math.PI); if (t >= 1) { this.mantle = null; this.onGround = true; this.airTime = 0; } }
  _after(dt, level) {
    const sp = Math.hypot(this.vel.x, this.vel.z); this.speed = sp;
    if (this.onGround && sp > 0.5 && !this.mantle) { this.bob += sp * dt * (this.crouching ? 2.4 : 1.75); this.bobAmt += (Math.min(1, sp / 4.3) - this.bobAmt) * Math.min(1, dt * 8);
      this.stepAcc += sp * dt; const stride = this.sprinting ? 2.3 : this.crouching ? 1.4 : 1.75;
      if (this.stepAcc > stride) { this.stepAcc = 0; this.game.audio.step(this.surf, this.crouching ? 0.25 : this.sprinting ? 1 : 0.55); if (!this.crouching) this.game.emitNoise(this.pos, this.sprinting ? 9 : 3.5); } }
    else this.bobAmt += (0 - this.bobAmt) * Math.min(1, dt * 6);
    if (this.onGround) { this.safeT += dt; if (this.safeT > 0.6) { this.safeT = 0; this.safePos.copy(this.pos); } }
    if (this.pos.y < level.killY) { if (level.onFall) level.onFall(this); else { this.pos.copy(this.safePos); this.vel.set(0, 0, 0); this.damage(25, null); } }
    this.landDip += (0 - this.landDip) * Math.min(1, dt * 9); this.shake = Math.max(0, this.shake - dt * 2.2);
    // recoil spring
    this.kickV.x += (-this.kick.x * 70 - this.kickV.x * 11) * dt; this.kickV.y += (-this.kick.y * 70 - this.kickV.y * 11) * dt; this.kick.x += this.kickV.x * dt; this.kick.y += this.kickV.y * dt;
    const strafe = this.vel.x * _r.x + this.vel.z * _r.z; this.roll += ((-strafe * 0.006) - this.roll) * Math.min(1, dt * 8);
    const eyeH = (this.h - 0.16) - 0.68 * this.crouch - this.landDip + Math.sin(this.bob * 2) * 0.035 * this.bobAmt;
    this.eye.set(this.pos.x + _r.x * Math.cos(this.bob) * 0.022 * this.bobAmt, this.pos.y + eyeH, this.pos.z + _r.z * Math.cos(this.bob) * 0.022 * this.bobAmt);
    const cp = Math.cos(this.pitch); this.forward.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp);
    this.visibility = (this.crouching ? 0.55 : 1) * (sp > 5 ? 1.25 : 1);
  }
  applyCamera(cam, dt, time) {
    const sh = this.shake * this.shake; const targetFov = this.baseFov + (this.sprinting ? 5 : 0) - this.aim * (this.aimZoom || 18) + (this.fovKick || 0);
    this.fov += (targetFov - this.fov) * Math.min(1, dt * 10); if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    cam.position.copy(this.eye); if (sh > 0) { cam.position.x += (Math.sin(time * 71) * 0.03) * sh; cam.position.y += (Math.sin(time * 83) * 0.03) * sh; }
    cam.rotation.set(this.pitch + this.kick.x + Math.sin(time * 63) * 0.012 * sh, this.yaw + this.kick.y, this.roll + Math.sin(time * 57) * 0.012 * sh, 'YXZ');
  }
}
