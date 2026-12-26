// Level construction and world queries: static geometry batching, collision (BVH), dynamic boxes,
// pooled lights, interactables, triggers, navigation graph.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { FX_LAYER } from './gfx.js';
import { glowTex, canvasTex } from './tex.js';

export const SURF = { concrete: 0, metal: 1, wood: 2, sand: 3, stone: 4, water: 5, glass: 6, flesh: 7 };
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix4(), _nm = new THREE.Matrix3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const _seg = new THREE.Line3(), _box = new THREE.Box3(), _tp = new THREE.Vector3(), _cp = new THREE.Vector3(), _dir = new THREE.Vector3(), _ray = new THREE.Ray();
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const cylCache = new Map();
const unitCyl = (seg, open) => { const k = seg + (open ? 'o' : ''); if (!cylCache.has(k)) cylCache.set(k, new THREE.CylinderGeometry(1, 1, 1, seg, 1, !!open)); return cylCache.get(k); };

const ShaftShader = {
  vertexShader: `varying vec3 vN; varying vec3 vV; varying float vT; void main(){ vT = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uPower; varying vec3 vN; varying vec3 vV; varying float vT;
    void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float t = clamp(vT, 0.0, 1.0); float a = f * smoothstep(0.0, 0.25, t) * pow(t + 1e-4, 0.6) * smoothstep(0.0, 0.2, 1.0 - t);
      gl_FragColor = vec4(uColor*uPower*a, 1.0); }`,
};

export class Level {
  constructor(game) {
    this.game = game; this.gfx = game.gfx; this.tex = game.tex; this.scene = new THREE.Scene();
    this.batches = new Map(); this.col = { pos: [], idx: [], surf: [] };
    this.dyn = []; this.triggers = []; this.uses = []; this.updaters = []; this.lightDefs = []; this.pickups = []; this.anchors = []; this.doors = [];
    this.nav = { nodes: [], edges: [] }; this.npcs = []; this.shootables = []; this.killY = -60; this.time = 0; this.focus = null;
    this.spawn = { pos: new THREE.Vector3(), yaw: 0 }; this.checkpointId = 0; this.checkpoints = [];
  }
  // ---------- static geometry ----------
  _batch(mat, shadow) { const k = mat.uuid + (shadow ? 's' : 'n'); let b = this.batches.get(k); if (!b) { b = { mat, shadow, pos: [], nrm: [], uv: [], idx: [] }; this.batches.set(k, b); } return b; }
  geo(mat, geo, matrix, o = {}) {
    const p = geo.attributes.position, nA = geo.attributes.normal, uA = geo.attributes.uv, ix = geo.index;
    _nm.getNormalMatrix(matrix); const tile = o.tile ?? mat.userData.tile ?? 1; const collide = o.collide !== false; const visible = o.visible !== false;
    const b = visible ? this._batch(mat, o.shadow !== false) : null; const base = b ? b.pos.length / 3 : 0; const cbase = this.col.pos.length / 3; const surf = o.surf ?? mat.userData.surf ?? 0;
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(matrix);
      if (b) {
        _n.fromBufferAttribute(nA, i).applyMatrix3(_nm).normalize(); b.pos.push(_v.x, _v.y, _v.z); b.nrm.push(_n.x, _n.y, _n.z);
        if (o.uv === 'keep' && uA) b.uv.push(uA.getX(i) * (o.us || 1), uA.getY(i) * (o.vs || 1));
        else { const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
          if (ay >= ax && ay >= az) b.uv.push(_v.x / tile, _v.z / tile); else if (ax >= az) b.uv.push(_v.z / tile, _v.y / tile); else b.uv.push(_v.x / tile, _v.y / tile); }
      }
      if (collide) { this.col.pos.push(_v.x, _v.y, _v.z); this.col.surf.push(surf); }
    }
    const cnt = ix ? ix.count : p.count;
    for (let i = 0; i < cnt; i++) { const k = ix ? ix.getX(i) : i; if (b) b.idx.push(base + k); if (collide) this.col.idx.push(cbase + k); }
  }
  mtx(x, y, z, sx, sy, sz, o = {}) { _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); _q.setFromEuler(_e); return _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); }
  box(mat, x, y, z, sx, sy, sz, o = {}) { const m = this.mtx(x, y, z, sx, sy, sz, o).clone(); this.geo(mat, UNIT_BOX, m, o); return this; }
  // box given by min corner + size (handy for floors/walls)
  slab(mat, x0, y0, z0, sx, sy, sz, o = {}) { return this.box(mat, x0 + sx / 2, y0 + sy / 2, z0 + sz / 2, sx, sy, sz, o); }
  cyl(mat, x, y, z, r, h, o = {}) { const g = unitCyl(o.seg || 16, o.open); const m = this.mtx(x, y, z, r * (o.rxs || 1), h, r, o).clone(); this.geo(mat, g, m, { ...o, collide: o.collide ?? false }); return this; }
  // cylinder between two points (pipes, cables, beams)
  pipe(mat, a, b, r, o = {}) { const d = _dir.subVectors(b, a); const len = d.length(); const mid = _tp.addVectors(a, b).multiplyScalar(0.5);
    _q.setFromUnitVectors(_n.set(0, 1, 0), d.normalize()); const m = new THREE.Matrix4().compose(mid, _q, _s.set(r, len, r)); this.geo(mat, unitCyl(o.seg || 10), m, { collide: false, ...o }); return this; }
  // invisible collision only
  solid(x, y, z, sx, sy, sz, o = {}) { this.geo({ uuid: 'c', userData: {} }, UNIT_BOX, this.mtx(x, y, z, sx, sy, sz, o).clone(), { ...o, visible: false }); return this; }
  ramp(x, y, z, w, rise, run, yaw, o = {}) { // invisible collision ramp: low end at (x,y,z), climbs along local +z
    const len = Math.hypot(rise, run), ang = Math.atan2(rise, run);
    const m = new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0)).setPosition(x, y, z);
    const local = new THREE.Matrix4().makeRotationX(-ang).multiply(new THREE.Matrix4().makeTranslation(0, -0.1, len / 2)).multiply(new THREE.Matrix4().makeScale(w, 0.2, len));
    this.geo({ uuid: 'c', userData: {} }, UNIT_BOX, m.multiply(local), { visible: false, surf: o.surf ?? 0 }); return this;
  }
  stairs(mat, x, y, z, w, rise, run, n, yaw, o = {}) { // visual steps + collision ramp
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let i = 0; i < n; i++) { const d = run * (i + 0.5), h = rise * (i + 1); this.box(mat, x + s * d, y + h / 2, z + c * d, w, h, run, { ry: yaw, collide: false }); }
    this.ramp(x, y, z, w, rise * n, run * n, yaw, { surf: o.surf ?? mat.userData.surf }); return this;
  }
  finalize(navFn) {
    for (const b of this.batches.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setIndex(b.idx); g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, b.mat); mesh.castShadow = b.shadow; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; this.scene.add(mesh);
      b.pos = b.nrm = b.uv = b.idx = null;
    }
    const cg = this.colGeo = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(this.col.pos, 3)); cg.setIndex(this.col.idx);
    this.colSurf = Uint8Array.from(this.col.surf); this.bvh = new MeshBVH(cg, { maxLeafTris: 6 }); this.col = null;
    if (navFn) navFn();
    this.lights = new LightPool(this.scene, this.lightDefs, this.gfx.q);
    this._buildNav();
  }
  // ---------- dynamic / decorative ----------
  add(obj) { this.scene.add(obj); return obj; }
  mesh(geo, mat, x, y, z, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; if (o.s) m.scale.setScalar(o.s);
    m.castShadow = o.shadow !== false; m.receiveShadow = true; if (o.fx) { m.layers.set(FX_LAYER); m.castShadow = false; } (o.parent || this.scene).add(m); return m; }
  glow(x, y, z, color, size, o = {}) { const mat = new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o.opacity ?? 1, fog: false });
    const s = new THREE.Sprite(mat); s.position.set(x, y, z); s.scale.setScalar(size); s.layers.set(FX_LAYER); (o.parent || this.scene).add(s); return s; }
  shaft(x, y, z, rTop, rBot, len, color, power, o = {}) { // volumetric light cone pointing down (or along o.dir)
    const g = new THREE.CylinderGeometry(rTop, rBot, len, 28, 1, true); g.translate(0, -len / 2, 0);
    const m = new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color(color) }, uPower: { value: power } }, vertexShader: ShaftShader.vertexShader, fragmentShader: ShaftShader.fragmentShader,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); if (o.dir) mesh.quaternion.setFromUnitVectors(_n.set(0, -1, 0), _dir.copy(o.dir).normalize()); mesh.layers.set(FX_LAYER); (o.parent || this.scene).add(mesh); return mesh; }
  light(x, y, z, color, intensity, range, o = {}) { const d = { pos: new THREE.Vector3(x, y, z), color: new THREE.Color(color), intensity, range, on: true, ...o }; this.lightDefs.push(d); return d; }
  // lamp = fixture + light + glow (+ optional shaft)
  lamp(x, y, z, color, intensity, range, o = {}) {
    const em = this.tex.emissive(color, o.emit ?? 8);
    this.box(em, x, y, z, o.w ?? 0.5, 0.06, o.d ?? 0.16, { collide: false, shadow: false, ry: o.ry });
    const d = this.light(x, y - 0.25, z, color, intensity, range, o); d.glow = this.glow(x, y - 0.08, z, color, o.glow ?? 1.6, { opacity: 0.55 });
    if (o.shaft) d.shaft = this.shaft(x, y - 0.05, z, 0.12, o.shaft, o.shaftLen ?? y, color, o.shaftPower ?? 0.35);
    return d;
  }
  sign(text, x, y, z, w, h, o = {}) {
    const t = canvasTex(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = o.bg || '#11161a'; g.fillRect(0, 0, W, H); if (o.stripe) { g.fillStyle = o.stripe; g.fillRect(0, 0, W, H * 0.12); g.fillRect(0, H * 0.88, W, H * 0.12); }
      g.fillStyle = o.fg || '#e8e4d8'; g.textAlign = 'center'; g.textBaseline = 'middle'; const lines = text.split('\n'); const fs = Math.min(H / (lines.length + 0.6), W / 6) * (o.fs || 1);
      g.font = `700 ${fs}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`; lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.1)); });
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0.1, emissive: o.glow ? 0xffffff : 0x000000, emissiveMap: o.glow ? t : null, emissiveIntensity: o.glow || 0 });
    return this.mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, { ry: o.ry, shadow: false });
  }
  dynBox(x, y, z, sx, sy, sz, surf = 1) { const b = { min: new THREE.Vector3(x - sx / 2, y - sy / 2, z - sz / 2), max: new THREE.Vector3(x + sx / 2, y + sy / 2, z + sz / 2), on: true, surf }; this.dyn.push(b); return b; }
  door(x, y, z, w, h, o = {}) { // sliding door; o.ry = 0 → panel spans x, slides along x
    const ry = o.ry || 0, alongX = Math.abs(Math.cos(ry)) > 0.5; const mat = o.mat || this.tex.mat('metalplate', { color: o.color ?? 0x8a9096 });
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; this.scene.add(g);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), mat); panel.position.y = h / 2; panel.castShadow = panel.receiveShadow = true; g.add(panel);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.05, 0.12), this.tex.emissive(o.locked ? 0xff3020 : 0x30ffb0, 5)); strip.position.y = h * 0.62; panel.add(strip);
    const box = this.dynBox(x, y + h / 2, z, alongX ? w : 0.3, h, alongX ? 0.3 : w);
    const d = { g, panel, strip, box, w, h, open: 0, locked: !!o.locked, auto: o.auto !== false, pos: new THREE.Vector3(x, y, z), alongX, forceOpen: false, key: o.key || null, range: o.range ?? 2.6 };
    this.doors.push(d); return d;
  }
  setDoorLocked(d, locked) { d.locked = locked; d.strip.material = this.tex.emissive(locked ? 0xff3020 : 0x30ffb0, 5); }
  use(x, y, z, r, prompt, fn, o = {}) { const u = { pos: new THREE.Vector3(x, y, z), r, prompt, fn, on: true, hold: o.hold || 0, progress: 0, ...o }; this.uses.push(u); return u; }
  trigger(x, y, z, sx, sy, sz, fn, o = {}) { const t = { min: new THREE.Vector3(x - sx / 2, y - sy / 2, z - sz / 2), max: new THREE.Vector3(x + sx / 2, y + sy / 2, z + sz / 2), fn, once: o.once !== false, on: true, inside: false, leave: o.leave }; this.triggers.push(t); return t; }
  checkpoint(x, y, z, yaw, r = 4) { const id = this.checkpoints.length + 1; const cp = { id, pos: new THREE.Vector3(x, y, z), yaw }; this.checkpoints.push(cp);
    this.trigger(x, y + 1.5, z, r * 2, 4, r * 2, () => { if (this.checkpointId < id) { this.checkpointId = id; this.game.onCheckpoint(cp); } }); return cp; }
  pickup(type, x, y, z, amount, mesh) { const p = { type, amount, pos: new THREE.Vector3(x, y, z), mesh, on: true, t: Math.random() * 6 }; if (mesh) { mesh.position.set(x, y, z); this.scene.add(mesh); } this.pickups.push(p); return p; }
  onUpdate(fn) { this.updaters.push(fn); }
  shootable(x, y, z, r, fn) { const s = { pos: new THREE.Vector3(x, y, z), r, fn, on: true }; this.shootables.push(s); return s; }
  // ---------- navigation ----------
  navNode(x, y, z) { this.nav.nodes.push(new THREE.Vector3(x, y, z)); return this.nav.nodes.length - 1; }
  navLine(x0, z0, x1, z1, y, step = 5) { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step)); for (let i = 0; i <= n; i++) this.navNode(x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * i / n); }
  navGrid(x0, z0, x1, z1, y, step = 5) { for (let x = x0; x <= x1 + 0.01; x += step) for (let z = z0; z <= z1 + 0.01; z += step) { if (this.groundY(x, z, y + 1.2, 2.5) !== null && !this.blocked(_v.set(x, y + 0.9, z), 0.45)) this.navNode(x, y, z); } }
  blocked(p, r) { const hit = this.bvh.closestPointToPoint(p, {}, 0, r); return !!hit && hit.distance < r; }
  _buildNav() { const N = this.nav.nodes, E = this.nav.edges = N.map(() => []); const a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const d = N[i].distanceTo(N[j]); if (d > 8.5 || Math.abs(N[i].y - N[j].y) > 2.6) continue;
      a.copy(N[i]); a.y += 0.5; b.copy(N[j]); b.y += 0.5; if (this.los(a, b)) { a.y += 0.8; b.y += 0.8; if (this.los(a, b)) { E[i].push(j); E[j].push(i); } } } }
  nearestNode(p) { let best = -1, bd = 1e9; const N = this.nav.nodes; for (let i = 0; i < N.length; i++) { const d = N[i].distanceToSquared(p) + Math.abs(N[i].y - p.y) * 30; if (d < bd) { bd = d; best = i; } } return best; }
  path(from, to) { const N = this.nav.nodes, E = this.nav.edges; const s = this.nearestNode(from), t = this.nearestNode(to); if (s < 0 || t < 0) return [];
    const g = new Float32Array(N.length).fill(1e9), f = new Float32Array(N.length).fill(1e9), prev = new Int32Array(N.length).fill(-1), open = [s], closed = new Uint8Array(N.length); g[s] = 0; f[s] = N[s].distanceTo(N[t]);
    while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (f[open[i]] < f[open[bi]]) bi = i; const c = open.splice(bi, 1)[0]; if (c === t) break; closed[c] = 1;
      for (const nb of E[c]) { if (closed[nb]) continue; const ng = g[c] + N[c].distanceTo(N[nb]); if (ng < g[nb]) { g[nb] = ng; f[nb] = ng + N[nb].distanceTo(N[t]); prev[nb] = c; if (!open.includes(nb)) open.push(nb); } } }
    const out = []; let c = t; if (prev[t] < 0 && t !== s) return [N[t].clone()]; while (c >= 0) { out.push(N[c].clone()); c = prev[c]; } return out.reverse(); }
  // ---------- queries ----------
  raycast(origin, dir, maxDist = 500) {
    _ray.origin.copy(origin); _ray.direction.copy(dir); let best = null;
    const h = this.bvh.raycastFirst(_ray, THREE.DoubleSide);
    if (h && h.distance <= maxDist) { const n = h.face.normal.clone(); if (n.dot(dir) > 0) n.negate(); best = { point: h.point.clone(), normal: n, dist: h.distance, surf: this.colSurf[this.colGeo.index.getX(h.faceIndex * 3)] }; }
    for (const b of this.dyn) { if (!b.on) continue; const t = rayBox(origin, dir, b.min, b.max); if (t !== null && t <= maxDist && (!best || t < best.dist)) {
      const p = origin.clone().addScaledVector(dir, t); const n = new THREE.Vector3(); const c = _v.addVectors(b.min, b.max).multiplyScalar(0.5), hsz = _n.subVectors(b.max, b.min).multiplyScalar(0.5);
      const dx = (p.x - c.x) / hsz.x, dy = (p.y - c.y) / hsz.y, dz = (p.z - c.z) / hsz.z; const ax = Math.abs(dx), ay = Math.abs(dy), az = Math.abs(dz);
      if (ax > ay && ax > az) n.set(Math.sign(dx), 0, 0); else if (ay > az) n.set(0, Math.sign(dy), 0); else n.set(0, 0, Math.sign(dz)); best = { point: p, normal: n, dist: t, surf: b.surf }; } }
    return best;
  }
  los(a, b) { const d = _dir.subVectors(b, a); const len = d.length(); if (len < 1e-4) return true; d.multiplyScalar(1 / len); _ray.origin.copy(a); _ray.direction.copy(d);
    const h = this.bvh.raycastFirst(_ray, THREE.DoubleSide); if (h && h.distance < len - 0.05) return false;
    for (const bx of this.dyn) { if (!bx.on) continue; const t = rayBox(a, d, bx.min, bx.max); if (t !== null && t < len - 0.05) return false; } return true; }
  groundY(x, z, yFrom, maxDist = 50) { _ray.origin.set(x, yFrom, z); _ray.direction.set(0, -1, 0); const h = this.bvh.raycastFirst(_ray, THREE.DoubleSide); let y = (h && h.distance <= maxDist) ? h.point.y : null;
    for (const b of this.dyn) if (b.on && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= yFrom + 0.01 && yFrom - b.max.y <= maxDist && (y === null || b.max.y > y)) y = b.max.y; return y; }
  groundHit(x, z, yFrom) { _ray.origin.set(x, yFrom, z); _ray.direction.set(0, -1, 0); return this.bvh.raycastFirst(_ray, THREE.DoubleSide); }
  // Capsule vs world. pos = feet. Returns contact summary.
  resolveCapsule(pos, r, h, out) {
    _seg.start.set(pos.x, pos.y + r, pos.z); _seg.end.set(pos.x, pos.y + Math.max(h - r, r + 0.01), pos.z);
    _box.makeEmpty(); _box.expandByPoint(_seg.start); _box.expandByPoint(_seg.end); _box.min.addScalar(-r); _box.max.addScalar(r);
    let groundY = -1, hitCeil = false, wallX = 0, wallZ = 0, surf = 0; const idx = this.colGeo.index, cs = this.colSurf;
    this.bvh.shapecast({
      intersectsBounds: (b) => b.intersectsBox(_box),
      intersectsTriangle: (tri, ti) => {
        const d = tri.closestPointToSegment(_seg, _tp, _cp);
        if (d < r) { const depth = r - d; _dir.subVectors(_cp, _tp); if (_dir.lengthSq() < 1e-10) tri.getNormal(_dir); else _dir.normalize();
          if (_dir.y > 0.62) { const lift = depth / _dir.y; _seg.start.y += lift; _seg.end.y += lift; if (_dir.y > groundY) { groundY = _dir.y; surf = cs[idx.getX(ti * 3)]; } }
          else { _seg.start.addScaledVector(_dir, depth); _seg.end.addScaledVector(_dir, depth); if (_dir.y < -0.5) hitCeil = true; else { wallX += _dir.x; wallZ += _dir.z; } } }
        return false;
      },
    });
    for (const b of this.dyn) { if (!b.on) continue; // capsule approximated by spheres along the segment
      for (let k = 0; k < 3; k++) { const t = k / 2; const cx = _seg.start.x, cy = _seg.start.y + (_seg.end.y - _seg.start.y) * t, cz = _seg.start.z;
        const px = Math.max(b.min.x, Math.min(cx, b.max.x)), py = Math.max(b.min.y, Math.min(cy, b.max.y)), pz = Math.max(b.min.z, Math.min(cz, b.max.z));
        let dx = cx - px, dy = cy - py, dz = cz - pz; const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < r * r) { let d = Math.sqrt(d2);
          if (d < 1e-5) { // centre inside the box: push out along the shallowest horizontal axis (or up when standing on it)
            const ex = Math.min(cx - b.min.x, b.max.x - cx), ez = Math.min(cz - b.min.z, b.max.z - cz), ey = b.max.y - cy;
            if (ey < ex && ey < ez && k === 0) { _seg.start.y += ey + r; _seg.end.y += ey + r; groundY = 1; surf = b.surf; }
            else if (ex < ez) { const sgn = (cx - b.min.x < b.max.x - cx) ? -1 : 1; _seg.start.x += sgn * (ex + r); _seg.end.x += sgn * (ex + r); }
            else { const sgn = (cz - b.min.z < b.max.z - cz) ? -1 : 1; _seg.start.z += sgn * (ez + r); _seg.end.z += sgn * (ez + r); }
            continue; }
          dx /= d; dy /= d; dz /= d; const depth = r - d;
          if (dy > 0.62) { _seg.start.y += depth / dy; _seg.end.y += depth / dy; groundY = Math.max(groundY, dy); surf = b.surf; }
          else { _seg.start.x += dx * depth; _seg.start.z += dz * depth; _seg.end.x += dx * depth; _seg.end.z += dz * depth; if (dy < -0.5) hitCeil = true; else { wallX += dx; wallZ += dz; } } } } }
    pos.set(_seg.start.x, _seg.start.y - r, _seg.start.z);
    out.ground = groundY > 0; out.ceil = hitCeil; out.wallX = wallX; out.wallZ = wallZ; out.surf = surf; return out;
  }
  // Sphere vs static world: returns push-out vector (or null)
  resolveSphere(c, r, outN) { const hit = this.bvh.closestPointToPoint(c, {}, 0, r); if (!hit || hit.distance >= r) return 0; outN.subVectors(c, hit.point); const d = outN.length(); if (d < 1e-6) { outN.set(0, 1, 0); return r; } outN.multiplyScalar(1 / d); return r - d; }
  // ---------- per-frame ----------
  update(dt, player) {
    this.time += dt; const pp = player.pos; const eye = player.eye; const fwd = player.forward;
    for (const t of this.triggers) { if (!t.on) continue; const inside = pp.x > t.min.x && pp.x < t.max.x && pp.y + 1 > t.min.y && pp.y + 1 < t.max.y && pp.z > t.min.z && pp.z < t.max.z;
      if (inside && !t.inside) { t.fn(t); if (t.once) t.on = false; } else if (!inside && t.inside && t.leave) t.leave(t); t.inside = inside; }
    let best = null, bs = 0.55;
    for (const u of this.uses) { if (!u.on) continue; _v.subVectors(u.pos, eye); const d = _v.length(); if (d > u.r) continue; const dot = _v.multiplyScalar(1 / Math.max(d, 1e-3)).dot(fwd); const sc = dot - d * 0.02; if (dot > 0.55 && sc > bs) { bs = sc; best = u; } }
    if (this.focus && this.focus !== best) this.focus.progress = 0; this.focus = best;
    for (const d of this.doors) { let want = d.forceOpen;
      if (!want && d.auto && !d.locked) { if (_v.subVectors(pp, d.pos).setY(0).lengthSq() < d.range * d.range && Math.abs(pp.y - d.pos.y) < 3) want = true;
        else for (const n of this.npcs) if (n.alive && n.pos.distanceToSquared(d.pos) < 5) { want = true; break; } }
      const prev = d.open; d.open = THREE.MathUtils.clamp(d.open + (want ? dt : -dt) * 1.8, 0, 1);
      if (d.open !== prev) { const s = d.open * d.open * (3 - 2 * d.open) * (d.w - 0.08); d.panel.position.x = s; d.box.on = d.open < 0.85; if ((prev === 0 || prev === 1) && this.game.audio) this.game.audio.door(d.pos); } }
    for (const p of this.pickups) { if (!p.on) continue; p.t += dt; if (p.mesh) { p.mesh.rotation.y = p.t * 1.5; p.mesh.position.y = p.pos.y + Math.sin(p.t * 2) * 0.05; }
      const pdx = p.pos.x - pp.x, pdz = p.pos.z - pp.z; if (pdx * pdx + pdz * pdz < 2.1 && Math.abs(p.pos.y - pp.y - 0.6) < 1.7) { if (this.game.onPickup(p) !== false) { p.on = false; if (p.mesh) p.mesh.visible = false; } } }
    this.lights.update(this.gfx.camera.position, dt, this.time);
    for (const f of this.updaters) f(dt, this.time);
  }
  dispose() { this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map && o.material.map.isCanvasTexture) o.material.map.dispose(); }); }
}

function rayBox(o, d, mn, mx) { let tmin = 0, tmax = 1e9;
  for (const a of ['x', 'y', 'z']) { if (Math.abs(d[a]) < 1e-8) { if (o[a] < mn[a] || o[a] > mx[a]) return null; } else { let t1 = (mn[a] - o[a]) / d[a], t2 = (mx[a] - o[a]) / d[a]; if (t1 > t2) { const t = t1; t1 = t2; t2 = t; } tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) return null; } }
  return tmin; }

// Fixed pool of real-time lights, re-assigned to the nearest light definitions so shaders never recompile.
class LightPool {
  constructor(scene, defs, q) {
    this.defs = defs; this.points = []; this.spots = []; this.t = 0;
    const nP = q.fx >= 1 ? 10 : 7, nS = 2;
    for (let i = 0; i < nP; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); l.userData = { def: null, k: 0 }; scene.add(l); this.points.push(l); }
    for (let i = 0; i < nS; i++) { const l = new THREE.SpotLight(0xffffff, 0, 30, 0.6, 0.5, 2); l.castShadow = true; l.shadow.mapSize.set(q.shadow >= 4096 ? 2048 : 1024, q.shadow >= 4096 ? 2048 : 1024); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.camera.near = 0.3;
      l.userData = { def: null, k: 0 }; scene.add(l); scene.add(l.target); this.spots.push(l); }
  }
  _assign(pool, defs, cam, dt, time) {
    const scored = defs.filter((d) => d.on).map((d) => ({ d, s: d.pos.distanceToSquared(cam) / (d.prio || 1) })).sort((a, b) => a.s - b.s).slice(0, pool.length).map((x) => x.d);
    for (const l of pool) { const u = l.userData; const keep = u.def && scored.includes(u.def);
      if (keep) u.k = Math.min(1, u.k + dt * 3); else { u.k = Math.max(0, u.k - dt * 4); if (u.k === 0) { u.def = scored.find((d) => !pool.some((p) => p.userData.def === d)) || null;
        if (u.def) { const d = u.def; l.position.copy(d.pos); l.color.copy(d.color); l.distance = d.range; if (l.isSpotLight) { l.angle = d.angle ?? 0.6; l.penumbra = d.penumbra ?? 0.5; l.target.position.copy(d.pos).add(d.dir); l.target.updateMatrixWorld(); l.shadow.camera.far = d.range; } } } }
      const d = u.def; if (d) { let f = 1; if (d.flicker) f = 0.75 + 0.25 * Math.sin(time * 31 + d.pos.x) * Math.sin(time * 17.3 + d.pos.z); if (d.pulse) f = 0.5 + 0.5 * Math.sin(time * d.pulse);
        if (d.moving) { l.position.copy(d.pos); if (l.isSpotLight) { l.target.position.copy(d.pos).add(d.dir); l.target.updateMatrixWorld(); } l.color.copy(d.color); }
        l.intensity = d.intensity * u.k * f * (d.on ? 1 : 0); } else l.intensity = 0; }
  }
  warm(cam) { for (let i = 0; i < 3; i++) this.update(cam, 1, 0); }
  update(cam, dt, time) { this._assign(this.points, this.defs.filter((d) => !d.dir), cam, dt, time); this._assign(this.spots, this.defs.filter((d) => d.dir), cam, dt, time); }
}
