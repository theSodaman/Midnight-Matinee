// Visual effects: GPU point particles, tracers, bullet decals, rain, shell casings.
import * as THREE from 'three';
import { FX_LAYER } from './gfx.js';
import { glowTex, smokeTex, canvasTex } from './tex.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);

const PVERT = `attribute vec4 aColor; attribute float aSize; uniform float uScale; varying vec4 vColor;
  void main(){ vColor = aColor; vec4 mv = modelViewMatrix*vec4(position, 1.0); gl_PointSize = min(aSize*uScale/max(-mv.z, 0.05), 1400.0); gl_Position = projectionMatrix*mv; }`;
const PFRAG = `uniform sampler2D uMap; varying vec4 vColor; void main(){ float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vColor.rgb, vColor.a*a); if (gl_FragColor.a < 0.003) discard; }`;
const PFRAG_ADD = `uniform sampler2D uMap; varying vec4 vColor; void main(){ float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vColor.rgb*vColor.a*a, 1.0); }`;

class Particles {
  constructor(scene, cap, additive) {
    this.cap = cap; this.n = 0; this.head = 0;
    this.p = new Float32Array(cap * 3); this.v = new Float32Array(cap * 3); this.col = new Float32Array(cap * 4); this.size = new Float32Array(cap);
    this.life = new Float32Array(cap); this.max = new Float32Array(cap); this.s0 = new Float32Array(cap); this.s1 = new Float32Array(cap); this.a0 = new Float32Array(cap); this.grav = new Float32Array(cap); this.drag = new Float32Array(cap); this.floor = new Float32Array(cap).fill(-1e9);
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: additive ? glowTex() : smokeTex() }, uScale: { value: 800 } }, vertexShader: PVERT, fragmentShader: additive ? PFRAG_ADD : PFRAG,
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.layers.set(FX_LAYER); scene.add(this.points);
  }
  emit(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, grav = 0, drag = 0, floor = -1e9) {
    const i = this.head; this.head = (this.head + 1) % this.cap; const i3 = i * 3, i4 = i * 4;
    this.p[i3] = x; this.p[i3 + 1] = y; this.p[i3 + 2] = z; this.v[i3] = vx; this.v[i3 + 1] = vy; this.v[i3 + 2] = vz;
    this.life[i] = life; this.max[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.col[i4] = r; this.col[i4 + 1] = g; this.col[i4 + 2] = b; this.a0[i] = a; this.grav[i] = grav; this.drag[i] = drag; this.floor[i] = floor;
  }
  update(dt, pxScale) {
    const { p, v, col, size, life, max, s0, s1, a0, grav, drag, floor, cap } = this;
    for (let i = 0; i < cap; i++) { if (life[i] <= 0) { if (size[i] !== 0) { size[i] = 0; col[i * 4 + 3] = 0; } continue; }
      life[i] -= dt; const i3 = i * 3; const k = Math.max(0, 1 - drag[i] * dt);
      v[i3] *= k; v[i3 + 1] = v[i3 + 1] * k - grav[i] * dt; v[i3 + 2] *= k; p[i3] += v[i3] * dt; p[i3 + 1] += v[i3 + 1] * dt; p[i3 + 2] += v[i3 + 2] * dt;
      if (p[i3 + 1] < floor[i]) { p[i3 + 1] = floor[i]; v[i3 + 1] *= -0.35; v[i3] *= 0.6; v[i3 + 2] *= 0.6; }
      const t = 1 - Math.max(0, life[i]) / max[i]; size[i] = s0[i] + (s1[i] - s0[i]) * t; col[i * 4 + 3] = a0[i] * Math.min(1, t * 12) * (1 - t) * (1 - t * 0.3); }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aColor.needsUpdate = true; this.geo.attributes.aSize.needsUpdate = true; this.mat.uniforms.uScale.value = pxScale;
  }
}

export class FX {
  constructor(game, level) {
    this.game = game; this.level = level; const scene = this.scene = level.scene; const q = game.gfx.q.fx;
    this.add = new Particles(scene, Math.round(1400 * q), true); this.smoke = new Particles(scene, Math.round(900 * q), false);
    // tracers
    const TN = this.TN = 28; this.tr = []; const tg = this.tgeo = new THREE.BufferGeometry(); this.tpos = new Float32Array(TN * 12); this.tcol = new Float32Array(TN * 12);
    const idx = []; for (let i = 0; i < TN; i++) { const o = i * 4; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); this.tr.push({ life: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), w: 0.02, col: new THREE.Color() }); }
    tg.setAttribute('position', new THREE.BufferAttribute(this.tpos, 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('color', new THREE.BufferAttribute(this.tcol, 3).setUsage(THREE.DynamicDrawUsage)); tg.setIndex(idx);
    this.tmesh = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.tmesh.frustumCulled = false; this.tmesh.layers.set(FX_LAYER); scene.add(this.tmesh); this.ti = 0;
    // decals
    const hole = canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.22, 'rgba(8,8,8,0.95)'); gr.addColorStop(0.4, 'rgba(30,28,26,0.55)'); gr.addColorStop(1, 'rgba(40,38,36,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { const a = Math.random() * 6.28; g.beginPath(); g.moveTo(32 + Math.cos(a) * 8, 32 + Math.sin(a) * 8); g.lineTo(32 + Math.cos(a + 0.2) * (16 + Math.random() * 12), 32 + Math.sin(a + 0.2) * (16 + Math.random() * 12)); g.stroke(); } });
    this.DN = 140; this.di = 0; this.decals = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: hole, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), this.DN);
    this.decals.layers.set(FX_LAYER); this.decals.frustumCulled = false; _m.makeScale(0, 0, 0); for (let i = 0; i < this.DN; i++) this.decals.setMatrixAt(i, _m); scene.add(this.decals);
    // casings
    this.SN = 20; this.si = 0; this.shells = []; this.shellMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.006, 0.022, 6), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.3 }), this.SN);
    this.shellMesh.frustumCulled = false; for (let i = 0; i < this.SN; i++) { this.shellMesh.setMatrixAt(i, _m); this.shells.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), floor: 0 }); } scene.add(this.shellMesh);
    this.flashLight = new THREE.PointLight(0xffc880, 0, 14, 2); scene.add(this.flashLight); this.flashT = 0;
    this.rain = null;
  }
  tracer(a, b, color = 0xffd9a0, w = 0.018, life = 0.07) { const t = this.tr[this.ti]; this.ti = (this.ti + 1) % this.TN; t.a.copy(a); t.b.copy(b); t.life = t.max = life; t.w = w; t.col.set(color); }
  decal(p, n, size = 0.09) { _q.setFromUnitVectors(_z, n); _a.copy(p).addScaledVector(n, 0.006); _m.compose(_a, _q, _s.set(size, size, size)); _m.multiply(new THREE.Matrix4().makeRotationZ(Math.random() * 6.28)); this.decals.setMatrixAt(this.di, _m); this.di = (this.di + 1) % this.DN; this.decals.instanceMatrix.needsUpdate = true; }
  shell(p, v) { const s = this.shells[this.si]; this.si = (this.si + 1) % this.SN; s.p.copy(p); s.v.copy(v); s.life = 2.2; s.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); s.floor = this.game.player.pos.y + 0.012; }
  flash(p, color = 0xffc880, power = 60) { this.flashLight.position.copy(p); this.flashLight.color.set(color); this.flashLight.intensity = power; this.flashT = 0.05; }
  // --- composed effects ---
  impact(p, n, surf) {
    const A = this.add, S = this.smoke; const r = Math.random;
    const dust = surf === 1 ? [0.5, 0.5, 0.52] : surf === 3 ? [0.78, 0.62, 0.44] : surf === 2 ? [0.5, 0.38, 0.25] : surf === 4 ? [0.7, 0.6, 0.48] : [0.55, 0.55, 0.55];
    for (let i = 0; i < 5; i++) S.emit(p.x, p.y, p.z, n.x * (0.6 + r() * 1.4) + (r() - 0.5), n.y * (0.6 + r() * 1.4) + (r() - 0.5) + 0.3, n.z * (0.6 + r() * 1.4) + (r() - 0.5), 0.5 + r() * 0.6, 0.08, 0.5 + r() * 0.5, dust[0], dust[1], dust[2], 0.45, 0.4, 2.5);
    const sparks = surf === 1 ? 14 : surf === 0 || surf === 4 ? 5 : 0;
    for (let i = 0; i < sparks; i++) { const sp = 2 + r() * 7; A.emit(p.x, p.y, p.z, (n.x + (r() - 0.5) * 1.6) * sp, (n.y + (r() - 0.5) * 1.6) * sp, (n.z + (r() - 0.5) * 1.6) * sp, 0.15 + r() * 0.35, 0.05, 0.01, 3.0, 1.9, 0.7, 1, 12, 1, p.y - 2); }
    if (surf !== 5 && surf !== 7) this.decal(p, n, surf === 1 ? 0.06 : 0.1);
  }
  blood(p, dir) { const S = this.smoke, r = Math.random; for (let i = 0; i < 6; i++) S.emit(p.x, p.y, p.z, dir.x * 1.5 + (r() - 0.5) * 1.5, 0.5 + r(), dir.z * 1.5 + (r() - 0.5) * 1.5, 0.35 + r() * 0.3, 0.05, 0.3, 0.35, 0.02, 0.02, 0.6, 5, 2); }
  muzzle(p, dir, power = 1, color = [3.2, 2.1, 0.9]) { const A = this.add, r = Math.random;
    A.emit(p.x, p.y, p.z, dir.x * 2, dir.y * 2, dir.z * 2, 0.05, 0.25 * power, 0.5 * power, color[0], color[1], color[2], 1);
    for (let i = 0; i < 3 * power; i++) A.emit(p.x, p.y, p.z, dir.x * (6 + r() * 8) + (r() - 0.5) * 2, dir.y * (6 + r() * 8) + (r() - 0.5) * 2, dir.z * (6 + r() * 8) + (r() - 0.5) * 2, 0.04 + r() * 0.05, 0.12 * power, 0.03, color[0], color[1], color[2], 1);
    this.smoke.emit(p.x, p.y, p.z, dir.x * 1.2, dir.y * 1.2 + 0.3, dir.z * 1.2, 0.7, 0.05, 0.5, 0.6, 0.6, 0.6, 0.18, -0.3, 2);
    this.flash(p, 0xffc880, 45 * power); }
  dust(p, amount = 6, col = [0.78, 0.63, 0.45], size = 1.2, up = 1) { const S = this.smoke, r = Math.random; for (let i = 0; i < amount; i++) S.emit(p.x + (r() - 0.5) * 0.6, p.y + r() * 0.2, p.z + (r() - 0.5) * 0.6, (r() - 0.5) * 2.2, (0.4 + r() * 1.2) * up, (r() - 0.5) * 2.2, 1.0 + r() * 1.4, size * 0.3, size * (1.2 + r()), col[0], col[1], col[2], 0.32, 0.2, 1.4); }
  splash(p, n = 8) { const A = this.smoke, r = Math.random; for (let i = 0; i < n; i++) A.emit(p.x, p.y, p.z, (r() - 0.5) * 3, 2 + r() * 3, (r() - 0.5) * 3, 0.5 + r() * 0.4, 0.1, 0.6, 0.85, 0.9, 0.95, 0.5, 9, 0.5); }
  explosion(p, size = 1) { const A = this.add, S = this.smoke, r = Math.random;
    for (let i = 0; i < 26; i++) { const sp = (3 + r() * 9) * size; const a = r() * 6.28, e = r() * 1.4; A.emit(p.x, p.y, p.z, Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp, Math.sin(a) * Math.cos(e) * sp, 0.3 + r() * 0.5, 1.2 * size, 3.5 * size, 4.5, 2.2, 0.6, 0.9, 0, 3); }
    for (let i = 0; i < 40; i++) { const sp = (6 + r() * 16) * size; const a = r() * 6.28, e = r() * 1.5; A.emit(p.x, p.y, p.z, Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp, Math.sin(a) * Math.cos(e) * sp, 0.5 + r() * 0.9, 0.12, 0.02, 4, 2.4, 0.8, 1, 14, 0.6, p.y - 3); }
    for (let i = 0; i < 22; i++) { const sp = (1 + r() * 4) * size; const a = r() * 6.28; S.emit(p.x + (r() - 0.5) * size, p.y + r() * size, p.z + (r() - 0.5) * size, Math.cos(a) * sp, 1.5 + r() * 3, Math.sin(a) * sp, 2 + r() * 2.5, 1.5 * size, 6 * size, 0.12, 0.11, 0.1, 0.55, -0.4, 1.2); }
    this.flash(p, 0xffa050, 900 * size); this.flashT = 0.18; }
  ember(p, col = [3, 1.4, 0.4]) { const r = Math.random; this.add.emit(p.x + (r() - 0.5) * 0.3, p.y, p.z + (r() - 0.5) * 0.3, (r() - 0.5) * 0.4, 0.6 + r() * 1.2, (r() - 0.5) * 0.4, 0.8 + r() * 1.2, 0.05, 0.01, col[0], col[1], col[2], 1, -0.3, 0.6); }
  mote(cam, range = 14, col = [1.6, 1.3, 0.9], a = 0.5) { const r = Math.random; this.add.emit(cam.x + (r() - 0.5) * range * 2, cam.y + (r() - 0.3) * range * 0.6, cam.z + (r() - 0.5) * range * 2, (r() - 0.5) * 0.15, (r() - 0.5) * 0.1, (r() - 0.5) * 0.15, 4 + r() * 4, 0.035, 0.035, col[0], col[1], col[2], a); }
  enableRain(count, area = 34, top = 20) {
    const n = this.rainN = Math.round(count * this.game.gfx.q.fx); this.rainArea = area; this.rainTop = top; this.rp = new Float32Array(n * 6); this.rEnd = new Float32Array(n);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.rp, 3).setUsage(THREE.DynamicDrawUsage));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xa9c4d8, transparent: true, opacity: 0.3, depthWrite: false, fog: true })); this.rain.frustumCulled = false; this.rain.layers.set(FX_LAYER); this.scene.add(this.rain);
    for (let i = 0; i < n; i++) { this.rp[i * 6 + 1] = -999; }
  }
  update(dt, cam) {
    const pxScale = this.game.gfx.h / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    this.add.update(dt, pxScale); this.smoke.update(dt, pxScale);
    // tracers
    const cp = cam.position; let any = false;
    for (let i = 0; i < this.TN; i++) { const t = this.tr[i], o = i * 12; if (t.life <= 0) { if (this.tpos[o] !== 0 || this.tpos[o + 3] !== 0) { this.tpos.fill(0, o, o + 12); any = true; } continue; }
      t.life -= dt; const k = Math.max(0, t.life / t.max); _a.subVectors(t.b, t.a); _b.addVectors(t.a, t.b).multiplyScalar(0.5).sub(cp); _c.crossVectors(_a, _b).normalize().multiplyScalar(t.w * (0.4 + _b.length() * 0.025));
      const p = this.tpos, c = this.tcol; p[o] = t.a.x + _c.x; p[o + 1] = t.a.y + _c.y; p[o + 2] = t.a.z + _c.z; p[o + 3] = t.a.x - _c.x; p[o + 4] = t.a.y - _c.y; p[o + 5] = t.a.z - _c.z;
      p[o + 6] = t.b.x + _c.x; p[o + 7] = t.b.y + _c.y; p[o + 8] = t.b.z + _c.z; p[o + 9] = t.b.x - _c.x; p[o + 10] = t.b.y - _c.y; p[o + 11] = t.b.z - _c.z;
      for (let j = 0; j < 4; j++) { const f = (j < 2 ? 0.25 : 1) * k * 2.2; c[o + j * 3] = t.col.r * f; c[o + j * 3 + 1] = t.col.g * f; c[o + j * 3 + 2] = t.col.b * f; } any = true; }
    if (any) { this.tgeo.attributes.position.needsUpdate = true; this.tgeo.attributes.color.needsUpdate = true; }
    // casings
    let sAny = false; for (let i = 0; i < this.SN; i++) { const s = this.shells[i]; if (s.life <= 0) continue; s.life -= dt; s.v.y -= 14 * dt; s.p.addScaledVector(s.v, dt);
      if (s.p.y < s.floor) { s.p.y = s.floor; s.v.y *= -0.4; s.v.x *= 0.5; s.v.z *= 0.5; if (Math.abs(s.v.y) < 0.4) s.v.set(0, 0, 0); else this.game.audio.shell(); }
      const moving = s.v.lengthSq() > 0.01; if (moving) s.r.addScalar(dt * 14); _q.setFromEuler(new THREE.Euler(s.r.x, s.r.y, moving ? s.r.z : Math.PI / 2)); const sc = s.life > 0 ? 1 : 0; _m.compose(s.p, _q, _s.set(sc, sc, sc)); this.shellMesh.setMatrixAt(i, _m); sAny = true; }
    if (sAny) this.shellMesh.instanceMatrix.needsUpdate = true;
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) this.flashLight.intensity = 0; else this.flashLight.intensity *= Math.max(0, 1 - dt * 18); }
    if (this.rain) this._rain(dt, cp);
  }
  _rain(dt, cp) { const p = this.rp, n = this.rainN, A = this.rainArea, lvl = this.level; const fall = 24 * dt, wx = 3.0 * dt, len = 0.55; let budget = 90;
    for (let i = 0; i < n; i++) { const o = i * 6; let y = p[o + 1] - fall; let x = p[o] + wx, z = p[o + 2];
      if (y < this.rEnd[i] || Math.abs(x - cp.x) > A / 2 || Math.abs(z - cp.z) > A / 2) { if (y > -900 && y < this.rEnd[i] + 1 && Math.random() < 0.12) this.smoke.emit(x, this.rEnd[i] + 0.03, z, (Math.random() - 0.5) * 0.8, 0.6 + Math.random() * 0.6, (Math.random() - 0.5) * 0.8, 0.22, 0.03, 0.16, 0.75, 0.82, 0.9, 0.35, 5, 0);
        if (budget-- <= 0 && y > -900) { p[o + 1] = y; p[o + 4] = y + len; continue; }
        x = cp.x + (Math.random() - 0.5) * A; z = cp.z + (Math.random() - 0.5) * A; y = cp.y + this.rainTop * (0.35 + Math.random() * 0.65); const g = lvl.groundY(x, z, cp.y + this.rainTop + 2, 80); this.rEnd[i] = g === null ? cp.y - 30 : g; if (this.rEnd[i] > y) y = -999; }
      p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = x + 0.07; p[o + 4] = y + len; p[o + 5] = z; }
    this.rain.geometry.attributes.position.needsUpdate = true; }
}
