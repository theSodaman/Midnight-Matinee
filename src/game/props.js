// Shared set dressing used by several levels.
import * as THREE from 'three';
import { FX_LAYER } from '../engine/gfx.js';
import { canvasTex } from '../engine/tex.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function container(L, x, y, z, ry, color, len = 6.06) {
  const T = L.tex, m = T.mat('corrugated', { color }), frame = T.mat('paint', { color: new THREE.Color(color).multiplyScalar(0.7).getHex() });
  const w = 2.44, h = 2.59; L.box(m, x, y + h / 2, z, w, h, len, { ry, surf: 1 });
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const e of [-1, 1]) { const ex = x + s * e * (len / 2 + 0.02), ez = z + c * e * (len / 2 + 0.02);
    L.box(frame, ex, y + h / 2, ez, w + 0.06, h + 0.06, 0.08, { ry, collide: false });
    if (e === 1) for (const k of [-0.75, -0.25, 0.25, 0.75]) L.box(frame, ex + c * k * w / 2 + s * 0.05, y + h / 2, ez - s * k * w / 2 + c * 0.05, 0.035, h * 0.9, 0.035, { ry, collide: false }); }
  for (const e of [-1, 1]) for (const k of [-1, 1]) L.box(frame, x + c * k * (w / 2) , y + h - 0.04, z - s * k * (w / 2), 0.1, 0.1, len, { ry, collide: false });
}
export function crate(L, x, y, z, s = 1, ry = 0, o = {}) { const T = L.tex; const wood = T.mat('wood', { color: o.color ?? 0xc9a57a, tile: 1.1 }), edge = T.mat('rustplate', { color: 0x9a9a9a });
  L.box(wood, x, y + s / 2, z, s, s, s, { ry, surf: 2 }); for (const e of [-1, 1]) { L.box(edge, x, y + s / 2 + e * (s / 2 - 0.03), z, s + 0.03, 0.06, s + 0.03, { ry, collide: false }); } }
export function barrel(L, x, y, z, color = 0x2f5d6e, o = {}) { const T = L.tex; const m = T.mat('paint', { color }); L.cyl(m, x, y + 0.45, z, 0.3, 0.9, { seg: 18, collide: false }); const rim = T.mat('metalplate', { color: 0x888888 });
  for (const k of [0.02, 0.3, 0.6, 0.88]) L.cyl(rim, x, y + k, z, 0.31, 0.03, { seg: 18 }); L.solid(x, y + 0.45, z, 0.52, 0.9, 0.52, { surf: 1 }); }
export function lampPost(L, x, z, h, color, intensity, range, dx = 1, dz = 0, o = {}) { const T = L.tex; const pole = T.mat('paint', { color: 0x2a3034 }); const y0 = o.y ?? 0;
  L.cyl(pole, x, y0 + h / 2, z, 0.07, h, { seg: 10 }); L.solid(x, y0 + 1, z, 0.2, 2, 0.2, { surf: 1 }); L.pipe(pole, V(x, y0 + h - 0.05, z), V(x + dx * 1.4, y0 + h + 0.15, z + dz * 1.4), 0.04);
  return L.lamp(x + dx * 1.4, y0 + h + 0.08, z + dz * 1.4, color, intensity, range, { ry: Math.atan2(dx, dz) + Math.PI / 2, shaft: o.shaft ?? 2.2, shaftLen: h + 0.1, shaftPower: o.shaftPower ?? 0.3, glow: o.glow ?? 2.2, ...o }); }
let _fenceTex = null;
export function fence(L, x0, z0, x1, z1, h = 2.6, o = {}) { const T = L.tex; const post = T.mat('paint', { color: 0x3a4044 });
  if (!_fenceTex) { _fenceTex = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#c8ccd0'; g.lineWidth = 3; for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); g.beginPath(); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } }, { repeat: true }); }
  const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2; const y0 = o.y ?? 0;
  const t = _fenceTex.clone(); t.needsUpdate = true; t.repeat.set(len / 0.22, h / 0.22); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.35, side: THREE.DoubleSide, metalness: 0.7, roughness: 0.45, color: 0x9aa0a6 });
  const mesh = L.mesh(new THREE.PlaneGeometry(len, h), m, (x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2, { ry }); mesh.castShadow = true;
  L.solid((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2, len, h, 0.12, { ry, surf: 1 });
  const n = Math.max(1, Math.round(len / 3)); for (let i = 0; i <= n; i++) { const px = x0 + (x1 - x0) * i / n, pz = z0 + (z1 - z0) * i / n; L.cyl(post, px, y0 + (h + 0.3) / 2, pz, 0.04, h + 0.3, { seg: 8 }); }
  L.pipe(post, V(x0, y0 + h, z0), V(x1, y0 + h, z1), 0.025); }
export function railing(L, x0, z0, x1, z1, y = 0, h = 1.05) { const T = L.tex; const m = T.mat('paint', { color: 0xb8a02a }); const len = Math.hypot(x1 - x0, z1 - z0); const n = Math.max(1, Math.round(len / 2));
  for (let i = 0; i <= n; i++) { const px = x0 + (x1 - x0) * i / n, pz = z0 + (z1 - z0) * i / n; L.cyl(m, px, y + h / 2, pz, 0.03, h, { seg: 8 }); }
  L.pipe(m, V(x0, y + h, z0), V(x1, y + h, z1), 0.03); L.pipe(m, V(x0, y + h * 0.5, z0), V(x1, y + h * 0.5, z1), 0.022);
  L.solid((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2, len, h, 0.1, { ry: Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2, surf: 1 }); }
// Security camera: sweeps, raises an alarm when it holds the player in view. Can be looped (gadget) or shot out.
export function secCam(L, game, x, y, z, yaw, o = {}) { const T = L.tex; const body = T.mat('paint', { color: 0xd8d8d8 }); const g = new THREE.Group(); g.position.set(x, y, z); L.scene.add(g);
  const head = new THREE.Group(); g.add(head); const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.36), body); b.castShadow = true; head.add(b);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12), T.flat({ color: 0x050505, roughness: 0.1, metalness: 0.5 })); lens.rotation.x = Math.PI / 2; lens.position.z = -0.2; head.add(lens);
  const ledM = new THREE.MeshBasicMaterial({ color: 0xff2010 }); const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), ledM); led.position.set(0.05, 0.05, -0.185); head.add(led);
  const cone = L.shaft(0, 0, 0, 0.03, o.range ? o.range * 0.42 : 6, o.range || 15, 0xff3020, 0.05, { parent: head, dir: V(0, 0, -1) });
  const cam = { g, head, pos: V(x, y, z), yaw, sweep: o.sweep ?? 0.7, range: o.range || 15, meter: 0, loop: 0, dead: false, t: Math.random() * 5, pitch: o.pitch ?? -0.45 };
  const sh = L.shootable(x, y, z, 0.28, () => { if (cam.dead) return; cam.dead = true; sh.on = false; cone.visible = false; ledM.color.set(0x111111); head.rotation.x = -1.0; game.fx.impact(cam.pos, V(0, 1, 0), 1); game.fx.explosion(cam.pos, 0.12); game.audio.glass(cam.pos); game.hud.toast('CAMERA DOWN'); });
  const f = V(0, 0, 0), d = V(0, 0, 0);
  L.onUpdate((dt) => { if (cam.dead) return; cam.t += dt; const a = cam.yaw + Math.sin(cam.t * 0.45) * cam.sweep; head.rotation.set(cam.pitch, a, 0, 'YXZ');
    if (cam.loop > 0) { cam.loop -= dt; ledM.color.set(0x20ff60); cone.material.uniforms.uColor.value.set(0x20ff60); cam.meter = 0; if (cam.loop <= 0) { ledM.color.set(0xff2010); cone.material.uniforms.uColor.value.set(0xff3020); } return; }
    const p = game.player; d.copy(p.eye).sub(cam.pos); const dist = d.length(); let seen = false; if (dist < cam.range && !p.hidden && !p.dead) { d.multiplyScalar(1 / dist); f.set(-Math.sin(a) * Math.cos(cam.pitch), Math.sin(cam.pitch), -Math.cos(a) * Math.cos(cam.pitch)); if (d.dot(f) > 0.9 && L.los(cam.pos, p.eye)) seen = true; }
    cam.meter = Math.max(0, Math.min(1, cam.meter + (seen ? dt * (p.crouching ? 0.55 : 0.95) : -dt * 0.5))); cone.material.uniforms.uPower.value = 0.05 + cam.meter * 0.25;
    if (cam.meter >= 1) { cam.meter = 0; if (o.onSpot) o.onSpot(cam); } });
  cam.cone = cone; return cam; }
export function hazard(L, x, y, z, w, d, ry = 0) { const t = canvasTex(256, 64, (g, W, H) => { g.fillStyle = '#d6a914'; g.fillRect(0, 0, W, H); g.fillStyle = '#111'; for (let i = -H; i < W; i += 48) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + 24, H); g.lineTo(i + 24 + H, 0); g.lineTo(i + H, 0); g.fill(); } }, { repeat: true });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(w / 1.2, 1); const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = L.mesh(new THREE.PlaneGeometry(w, d), m, x, y + 0.012, z, { shadow: false }); mesh.rotation.set(-Math.PI / 2, 0, ry); return mesh; }
export function screenTex(lines, color = '#35f0d0', bg = '#04100e') { return canvasTex(512, 320, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = color; g.font = '600 22px ui-monospace, Consolas, monospace';
  lines.forEach((l, i) => g.fillText(l, 22, 44 + i * 30)); g.globalAlpha = 0.25; for (let i = 0; i < 40; i++) g.fillRect(22 + i * 12, H - 60 - Math.abs(Math.sin(i * 0.7)) * 50 * Math.random(), 8, Math.abs(Math.sin(i * 0.7)) * 50 * Math.random() + 4); g.globalAlpha = 0.08; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1); }); }
export function monitor(L, x, y, z, ry, lines, color) { const t = screenTex(lines, color); const m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.6, roughness: 0.2 });
  const body = L.tex.flat({ color: 0x15171a, roughness: 0.5 }); const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; L.scene.add(g);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.04), body); b.castShadow = true; g.add(b); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.36), m); s.position.z = -0.021; s.rotation.y = Math.PI; g.add(s);
  const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.06), body); st.position.y = -0.28; g.add(st); const ft = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.18), body); ft.position.y = -0.38; g.add(ft); return g; }
export function noteMesh(L, color = 0x35f0d0) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.28), new THREE.MeshStandardMaterial({ color: 0xe8e0c8, roughness: 0.8, emissive: color, emissiveIntensity: 0.25 })); m.rotation.z = 0.4; g.add(m);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: L.tex ? null : null, color, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 })); s.scale.setScalar(0.5); s.layers.set(FX_LAYER); g.add(s); return g; }
export function itemGlow(L, mesh, color, size = 0.9) { const s = L.glow(0, 0, 0, color, size, { parent: mesh, opacity: 0.45 }); return mesh; }
// Straight wall from (x0,z0) to (x1,z1) with rectangular openings: [{a, b, y0, y1}] measured along the wall.
export function wall(L, mat, x0, z0, x1, z1, y, h, t = 0.2, openings = [], o = {}) { const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0) - Math.PI / 2; const ux = (x1 - x0) / len, uz = (z1 - z0) / len;
  const seg = (a, b, ya, yb) => { if (b - a < 0.01 || yb - ya < 0.01) return; const m = (a + b) / 2; L.box(mat, x0 + ux * m, y + (ya + yb) / 2, z0 + uz * m, b - a, yb - ya, t, { ry: -ry, ...o }); };
  let cur = 0; for (const op of openings.slice().sort((p, q) => p.a - q.a)) { seg(cur, op.a, 0, h); seg(op.a, op.b, 0, op.y0 ?? 0); seg(op.a, op.b, op.y1 ?? h, h); cur = op.b; } seg(cur, len, 0, h); }
export function glassPane(L, x, y, z, w, h, ry = 0, o = {}) { const m = new THREE.MeshPhysicalMaterial({ color: o.color ?? 0x9fc4d4, roughness: 0.04, metalness: 0, transparent: true, opacity: o.opacity ?? 0.2, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false });
  const mesh = L.mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, { ry, fx: true }); if (o.solid !== false) L.solid(x, y, z, w, h, 0.08, { ry, surf: 6 }); return mesh; }
// ---- natural rock ----
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
const rocks = [];
function n3(x, y, z) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }
function vnoise3(x, y, z) { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let xf = x - xi, yf = y - yi, zf = z - zi; xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf); zf = zf * zf * (3 - 2 * zf); let r = 0;
  for (let i = 0; i < 8; i++) { const a = i & 1, b = (i >> 1) & 1, c = (i >> 2) & 1; r += n3(xi + a, yi + b, zi + c) * (a ? xf : 1 - xf) * (b ? yf : 1 - yf) * (c ? zf : 1 - zf); } return r; }
export function rockGeo(i) { if (rocks[i]) return rocks[i]; let g = new THREE.IcosahedronGeometry(1, 3); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g); const p = g.attributes.position; const s = i * 7.3;
  for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); let d = 0.72 + 0.5 * vnoise3(x * 1.3 + s, y * 1.3 + s, z * 1.3) + 0.2 * vnoise3(x * 3.1 + s, y * 3.1, z * 3.1 + s) + 0.08 * vnoise3(x * 7 + s, y * 7, z * 7); const yy = y * d; p.setXYZ(k, x * d, yy < -0.55 ? -0.55 + (yy + 0.55) * 0.25 : yy, z * d); }
  g.computeVertexNormals(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); return (rocks[i] = g); }
export function rock(L, mat, x, y, z, sx, sy, sz, ry = 0, variant = 0, o = {}) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, ry, o.rz || 0)), new THREE.Vector3(sx, sy, sz)); L.geo(mat, rockGeo(variant % 5), m, { surf: 4, ...o }); }
export function torch(L, game, x, y, z, o = {}) { const T = L.tex; const m = T.mat('rustplate', { color: 0x777777 }); L.cyl(m, x, y, z, 0.05, 0.7, { seg: 8 }); L.cyl(m, x, y + 0.4, z, 0.12, 0.14, { seg: 10 }); const fl = L.mesh(new THREE.ConeGeometry(0.1, 0.34, 8), T.emissive(0xff9a3a, 10), x, y + 0.62, z, { shadow: false, fx: true });
  const d = L.light(x, y + 0.7, z, 0xff9440, o.power ?? 55, o.range ?? 13, { flicker: true, prio: o.prio ?? 1 }); const gl = L.glow(x, y + 0.65, z, 0xff8a30, 1.6, { opacity: 0.8 }); let acc = Math.random();
  L.onUpdate((dt, t) => { fl.scale.set(1 + Math.sin(t * 23 + x) * 0.15, 1 + Math.sin(t * 17 + z) * 0.25, 1 + Math.cos(t * 19) * 0.15); acc += dt * 5; if (acc > 1 && game.fx && game.gfx.camera.position.distanceToSquared(d.pos) < 900) { acc = 0; game.fx.ember(d.pos); } }); return d; }
