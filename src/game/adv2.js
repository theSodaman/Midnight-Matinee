// REEL TWO · ACT II — RUN FOR THE LINE. Three and a half kilometres of dry wash, a flood behind and Crane's trucks alongside.
import * as THREE from 'three';
import { FX_LAYER } from '../engine/gfx.js';
import { Truck, buildTruck } from './vehicle.js';
import { rock, crate } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise2(x, y) { const xi = Math.floor(x), yi = Math.floor(y); let xf = x - xi, yf = y - yi; xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf); return (hash2(xi, yi) * (1 - xf) + hash2(xi + 1, yi) * xf) * (1 - yf) + (hash2(xi, yi + 1) * (1 - xf) + hash2(xi + 1, yi + 1) * xf) * yf; }
const fbm2 = (x, y) => noise2(x, y) * 0.55 + noise2(x * 2.1, y * 2.1) * 0.3 + noise2(x * 4.3, y * 4.3) * 0.15;

export default {
  id: 'adv2', reel: 'adv', kicker: 'REEL TWO · ACT II', title: 'RUN FOR THE LINE', where: 'THE TESSALY WASH · MINUTES LATER', music: 'chase', secrets: 0,
  deathLine: 'The wash keeps what it catches. Rewind.',
  brief: [
    'The Salt Crown was never treasure. It was the keystone of a buried dam, and it is now in Idris’s lap, in your truck, doing forty.',
    'Behind you a thousand-year reservoir is coming down the wash. Beside you, Bartholomew Crane’s crew would like their property back.',
    'W / right trigger to accelerate, S / left trigger to brake and reverse, A–D or left stick to steer, Space for the handbrake. Mouse or right stick looks around the cab; B switches to the chase camera; R sets Marigold back on her wheels.',
    'Shove Crane’s trucks into the walls. Do not stop. Do not let the flood front reach you.',
  ],
  atmo: { sunDir: V(0.62, 0.36, 0.7), sunFog: new THREE.Color(1.0, 0.66, 0.36), falloff: 0.012, base: -40, sunPow: 5 },
  build(game, L) {
    const T = L.tex, g = game.gfx, S = L.scene; L.killY = -400; const sunDir = V(0.62, 0.36, 0.7).normalize();
    S.add(g.makeSky({ top: 0x2a559c, horizon: 0xf6b878, ground: 0x7a5030, sunDir, sunColor: 0xffc890, sunPower: 36, sunSize: 0.045, clouds: 0.5, cloudColor: 0xffe4c4, cloudShade: 0xb06a4a, haze: 1.6 }));
    S.fog = new THREE.FogExp2(0xe2a878, 0.0042); g.makeSun(S, sunDir, 0xffd0a0, 5.0, 95); S.add(new THREE.HemisphereLight(0xbcd0ff, 0xa06c40, 1.5));
    g.grade.uExposure.value = 0.92; g.grade.uLift.value.set(0.014, 0.006, 0.0); g.grade.uGain.value.set(1.05, 1.0, 0.93); g.grade.uSaturation.value = 1.1; g.grade.uContrast.value = 1.06; g.grade.uVignette.value = 0.32; g.bloom.strength = 0.26; g.bloom.radius = 0.75;
    const rk = T.mat('rock'), wash = T.mat('wash'), mas = T.mat('masonry'), wood = T.mat('wood', { color: 0xa88a66 }), gly = T.mat('glyph');
    // ---- track ----
    const cps = []; for (let i = 0; i < 31; i++) cps.push(V(95 * Math.sin(i * 0.55) + 38 * Math.sin(i * 1.3 + 1), -i * 2.3, -i * 125)); const curve = new THREE.CatmullRomCurve3(cps, false, 'centripetal'); curve.arcLengthDivisions = 3000; const LEN = curve.getLength(); const STEP = 2.5, M = Math.floor(LEN / STEP); const W = 44, NT = 33;
    const JUMP = LEN - 300, GAP = 15; const C = [], Tn = [], Rt = [], up = V(0, 1, 0);
    for (let i = 0; i <= M; i++) { const u = i / M; const c = curve.getPointAt(u), t = curve.getTangentAt(u); t.y *= 0.5; t.normalize(); C.push(c); Tn.push(t); Rt.push(new THREE.Vector3().crossVectors(t, up).normalize()); }
    const halfW = (s) => { let w = 10.5 + 2.5 * Math.sin(s * 0.006) + 1.5 * Math.sin(s * 0.017); w -= 4.6 * sm(640, 700, s) * (1 - sm(790, 850, s)); w += 3 * sm(JUMP - 120, JUMP - 40, s); return w; };
    const height = (s, t) => { const a = Math.abs(t), hw = halfW(s); let y = 0.3 * fbm2(s * 0.06, t * 0.12) - 0.15 + Math.pow(Math.min(1, a / hw), 3) * 0.7; if (a > hw) { const e = a - hw, side = t > 0 ? 3.7 : 9.1; y += 30 * (1 - Math.exp(-e * 0.2)) + e * 0.35 + 4.5 * (fbm2(s * 0.035 + side, e * 0.14) - 0.4) * sm(0, 6, e) + 1.6 * Math.floor(sm(2, 30, e) * 6) / 6 * 3; }
      const pit = sm(JUMP - 0.4, JUMP + 0.4, s) * (1 - sm(JUMP + GAP - 0.4, JUMP + GAP + 0.4, s)); y -= pit * 26 * (a < hw + 3 ? 1 : Math.max(0, 1 - (a - hw - 3) * 0.2)); y -= 1.6 * sm(JUMP + GAP - 0.4, JUMP + GAP + 0.4, s) * (1 - sm(JUMP + 90, JUMP + 150, s)); return y; };
    const at = (s, t, out = new THREE.Vector3()) => { const f = Math.max(0, Math.min(M - 0.001, s / STEP)); const i = Math.floor(f), k = f - i; out.lerpVectors(C[i], C[i + 1], k); const r = _r.lerpVectors(Rt[i], Rt[i + 1], k); out.addScaledVector(r, t); out.y += height(s, t); return out; };
    const _r = new THREE.Vector3(); const tanAt = (s) => Tn[Math.max(0, Math.min(M, Math.round(s / STEP)))]; const rightAt = (s) => Rt[Math.max(0, Math.min(M, Math.round(s / STEP)))];
    const tj = []; for (let j = 0; j < NT; j++) { const u = j / (NT - 1) * 2 - 1; tj.push(Math.sign(u) * W * Math.pow(Math.abs(u), 1.7)); }
    const P = new Float32Array((M + 1) * NT * 3); const p = new THREE.Vector3(); for (let i = 0; i <= M; i++) for (let j = 0; j < NT; j++) { at(i * STEP, tj[j], p); const o = (i * NT + j) * 3; P[o] = p.x; P[o + 1] = p.y; P[o + 2] = p.z; }
    const Nrm = new Float32Array(P.length); const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(); const gp = (i, j, o) => { i = Math.max(0, Math.min(M, i)); j = Math.max(0, Math.min(NT - 1, j)); const k = (i * NT + j) * 3; return o.set(P[k], P[k + 1], P[k + 2]); };
    for (let i = 0; i <= M; i++) for (let j = 0; j < NT; j++) { gp(i + 1, j, a).sub(gp(i - 1, j, p)); gp(i, j + 1, b).sub(gp(i, j - 1, p)); n.crossVectors(b, a).normalize(); if (n.y < 0) n.negate(); const k = (i * NT + j) * 3; Nrm[k] = n.x; Nrm[k + 1] = n.y; Nrm[k + 2] = n.z; }
    const strip = (j0, j1, mat, wallUV, surf) => { const cols = j1 - j0 + 1; const pos = new Float32Array((M + 1) * cols * 3), nr = new Float32Array(pos.length), uv = new Float32Array((M + 1) * cols * 2), idx = [];
      for (let i = 0; i <= M; i++) for (let j = j0; j <= j1; j++) { const k = (i * NT + j) * 3, o = (i * cols + j - j0); pos.set([P[k], P[k + 1], P[k + 2]], o * 3); nr.set([Nrm[k], Nrm[k + 1], Nrm[k + 2]], o * 3); if (wallUV) { uv[o * 2] = i * STEP / 22; uv[o * 2 + 1] = P[k + 1] / 22 + tj[j] * 0.01; } else { uv[o * 2] = tj[j] / 8; uv[o * 2 + 1] = i * STEP / 8; } }
      for (let i = 0; i < M; i++) for (let j = 0; j < cols - 1; j++) { const q = i * cols + j; idx.push(q, q + 1, q + cols, q + 1, q + cols + 1, q + cols); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); L.geo(mat, geo, new THREE.Matrix4(), { uv: 'keep', surf }); };
    const jA = tj.findIndex((t) => t > -13.5), jB = NT - 1 - jA; strip(jA - 1, jB + 1, wash, false, 3); strip(0, jA - 1, rk, true, 4); strip(jB + 1, NT - 1, rk, true, 4);
    L.box(rk, C[0].x, C[0].y + 10, C[0].z + 30, 120, 60, 30, { surf: 4 }); const e = C[M]; L.box(rk, e.x, e.y + 5, e.z - 60, 160, 70, 20, { surf: 4 });
    // ---- dressing & obstacles ----
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const q = new THREE.Vector3();
    const boulder = (s, t, r) => { at(s, t, q); rock(L, rk, q.x, q.y + r * 0.25, q.z, r * 1.15, r * 0.85, r, rnd() * 6, (rnd() * 5) | 0); };
    for (let s = 260; s < JUMP - 160; s += 55 + rnd() * 60) { if (s > 620 && s < 860) continue; const hw = halfW(s); const k = rnd(); if (k < 0.55) boulder(s, (rnd() * 2 - 1) * (hw - 2.2), 1.1 + rnd() * 1.2); else { const side = rnd() < 0.5 ? -1 : 1; boulder(s, side * (hw - 2.5), 1.6 + rnd()); boulder(s + 4, side * (hw - 6), 1.0 + rnd() * 0.8); } }
    for (let s = 40; s < LEN - 40; s += 34) for (const side of [-1, 1]) { const hw = halfW(s); if (s > JUMP - 30 && s < JUMP + 40) continue; boulder(s + rnd() * 20, side * (hw + 1.5 + rnd() * 3), 1.5 + rnd() * 2.2); }
    // slalom rocks
    for (const [s, t] of [[420, -4.5], [455, 4.5], [490, -3.5], [525, 5]]) boulder(s, t, 2.3);
    // ruin arches over the Needle
    for (const s of [660, 720, 780]) { const c = at(s, 0); const r = rightAt(s), tn = tanAt(s); const yaw = Math.atan2(tn.x, tn.z); const hw = halfW(s) + 1.2; for (const sd of [-1, 1]) { const b0 = at(s, sd * hw); L.box(mas, b0.x, b0.y + 5, b0.z, 2.2, 12, 2.2, { ry: yaw, surf: 4 }); } L.box(mas, c.x, c.y + 11.6, c.z, 2.4, 2.2, hw * 2 + 4.4, { ry: yaw + Math.PI / 2, surf: 4 }); L.box(gly, c.x + tn.x * -1.22, c.y + 11.6, c.z + tn.z * -1.22, 0.1, 1.6, hw * 2, { ry: yaw + Math.PI / 2, collide: false }); }
    // ramps
    const ramp = (s, t, w, len, rise) => { const a0 = at(s, t), a1 = at(s + len, t); const tn = tanAt(s + len / 2); const yaw = Math.atan2(tn.x, tn.z); const mid = a0.clone().lerp(a1, 0.5); const slope = Math.atan2(rise + (a1.y - a0.y), len); L.box(wood, mid.x, mid.y + rise / 2 - 0.12, mid.z, w, 0.3, Math.hypot(len, rise) + 0.2, { ry: yaw + Math.PI, rx: slope, surf: 2 }); for (const k of [0.35, 0.7, 0.98]) { const pp = a0.clone().lerp(a1, k); for (const sd of [-1, 1]) { const rr = rightAt(s); L.box(wood, pp.x + rr.x * sd * (w / 2 - 0.3), pp.y + rise * k / 2 - 0.2, pp.z + rr.z * sd * (w / 2 - 0.3), 0.35, rise * k + 0.1, 0.35, { collide: false }); } } };
    ramp(1290, 0, 7, 14, 2.2); ramp(JUMP - 20.5, 0, 9.5, 19, 3.4);
    { const c0 = at(JUMP - 24, 0), tn = tanAt(JUMP); const yaw = Math.atan2(tn.x, tn.z); for (const sd of [-1, 1]) { const b0 = at(JUMP - 3, sd * 7), b1 = at(JUMP + GAP + 3, sd * 7); L.box(mas, b0.x, b0.y + 3, b0.z, 1.6, 9, 1.6, { ry: yaw, surf: 4 }); L.box(mas, b1.x, b1.y + 2, b1.z, 1.6, 7, 1.6, { ry: yaw, surf: 4 }); } }
    // dynamic set pieces
    const obstacles = []; const planks = [];
    const barricade = (s, t0, t1) => { for (let t = t0; t <= t1; t += 2.2) { const c = at(s, t); const tn = tanAt(s); const yaw = Math.atan2(tn.x, tn.z); const grp = new THREE.Group(); grp.position.copy(c); grp.rotation.y = yaw; S.add(grp); for (const rz of [0.6, -0.6]) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.1), wood); m.position.y = 0.8; m.rotation.z = rz; m.castShadow = true; grp.add(m); } const bar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.1), wood); bar.position.y = 1.35; grp.add(bar);
        const o = { pos: c.clone().setY(c.y + 0.8), r: 1.0, on: true, hit: (ob, truck) => { ob.on = false; grp.visible = false; truck.vel.multiplyScalar(0.94); truck.damage(2, true); game.audio.crash(0.5); game.fx.dust(ob.pos, 8, [0.7, 0.55, 0.4], 1.2); for (let i = 0; i < 6; i++) game.fx.smoke.emit(ob.pos.x, ob.pos.y, ob.pos.z, truck.vel.x * 0.5 + (Math.random() - 0.5) * 8, 3 + Math.random() * 5, truck.vel.z * 0.5 + (Math.random() - 0.5) * 8, 1, 0.3, 0.5, 0.5, 0.36, 0.22, 0.9, 14, 0.4); return 'pass'; } }; obstacles.push(o); } };
    barricade(980, -7, 1); barricade(1500, -3, 8); barricade(2380, -8, -1); barricade(2420, 2, 9);
    // toppling pillars
    const pillars = [[2010, -1], [2060, 1], [2110, -1]].map(([s, side]) => { const hw = halfW(s) + 0.8; const base = at(s, side * hw); const tn = tanAt(s), r = rightAt(s); const grp = new THREE.Group(); grp.position.copy(base); S.add(grp); const hgt = hw * 2 - 8.5; const m = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, hgt, 18), mas); m.position.y = hgt / 2; m.castShadow = m.receiveShadow = true; grp.add(m); const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.5, 1.2, 18), mas); cap.position.y = hgt; grp.add(cap);
      const axis = tn.clone().multiplyScalar(-side); const obs = []; for (let d = 2; d < hgt; d += 2.6) { const o = { pos: base.clone().addScaledVector(r, -side * d).setY(at(s, side * hw - side * d).y + 1.3), r: 1.7, on: false, hit: (ob, truck) => {} }; obs.push(o); obstacles.push(o); } return { s, grp, axis, ang: 0, v: 0, state: 0, obs, base }; });
    // ---- flood ----
    const flood = new THREE.Group(); S.add(flood); const foamMat = new THREE.MeshStandardMaterial({ color: 0xd8e6e0, roughness: 0.35, metalness: 0, normalMap: T.build('water').normalMap, emissive: 0x6a8a88, emissiveIntensity: 0.25 }); foamMat.normalMap.repeat?.set(1, 1); const bodyMat = T.mat('water', { color: 0x6a9a90, env: 1.3, normal: 2 });
    const front = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 70, 22, 1, false, 0, Math.PI), foamMat); front.rotation.set(0, 0, Math.PI / 2); front.rotateY(Math.PI / 2); front.position.y = -1; flood.add(front); const slabW = new THREE.Mesh(new THREE.BoxGeometry(70, 9, 160), bodyMat); slabW.position.set(0, 3.2, 80); flood.add(slabW); const crest = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 70, 14), foamMat); crest.rotation.z = Math.PI / 2; crest.position.set(0, 7.6, -1.5); flood.add(crest);
    const st = { s: 0, t: 0, floodS: -260, floodOn: false, floodV: 26, cp: 0, done: false, craneDown: false, said: {}, jumped: false, t0: 0 };
    // ---- pursuit trucks ----
    const chasers = [];
    const spawnChaser = (s, t, o = {}) => { const m = buildTruck(T, o.color ?? 0x5a2018, false); S.add(m.group); const c = { m, s, t, tv: 0, v: 20, hp: o.hp ?? 3, alive: true, lunge: 2 + Math.random() * 3, shoot: 2 + Math.random() * 2, boss: !!o.boss, pos: new THREE.Vector3(), wreck: 0, spin: 0 }; const ob = { pos: c.pos, r: 1.75, on: true, hit: (obj, truck) => hitChaser(c, truck) }; c.ob = ob; obstacles.push(ob); chasers.push(c); return c; };
    const wreck = (c, quiet) => { if (!c.alive) return; c.alive = false; c.ob.on = false; c.wreck = 0.001; if (!quiet) { game.fx.explosion(c.pos.clone().setY(c.pos.y + 1), 1.6); game.audio.explosion(c.pos, 1); game.hud.toast(c.boss ? 'CRANE IS OUT OF THE RACE' : 'TRUCK DOWN'); game.stats.hits++; } if (c.boss) st.craneDown = true; };
    const hitChaser = (c, truck) => { if (!c.alive) return 'pass'; if (c.hitT > 0) return 'soft'; c.hitT = 0.35; const r = rightAt(c.s); const lat = truck.vel.dot(r), dt = st.t - c.t; const rel = Math.abs(lat) + Math.abs(truck.speed - c.v) * 0.5; c.tv += Math.sign(-dt || 1) * (5 + Math.abs(lat) * 1.3); truck.damage(Math.min(9, 2 + rel * 0.5)); game.player.shake = 0.6; if (rel > 5.5) { c.hp--; game.fx.impact(c.pos.clone().setY(c.pos.y + 1), V(0, 1, 0), 1); if (c.hp <= 0) wreck(c); }  return 'soft'; };
    const marker = new THREE.Vector3();
    // ---- flow ----
    let truck = null; const hudVeh = document.getElementById('veh'), hudFlood = document.getElementById('flood');
    const placeTruck = (s) => { const p0 = at(s, 0); const tn = tanAt(s); truck.pos.copy(p0).y += 1.3; truck.quat.setFromAxisAngle(up, Math.atan2(-tn.x, -tn.z)); truck.vel.set(0, 0, 0); truck.ang.set(0, 0, 0); truck.sync(); };
    const locate = () => { // nearest centreline sample → s and lateral t
      let bi = Math.max(0, Math.round(st.s / STEP) - 12), bd = 1e12; const i1 = Math.min(M, bi + 40); for (let i = bi; i <= i1; i++) { const d = (C[i].x - truck.pos.x) ** 2 + (C[i].z - truck.pos.z) ** 2; if (d < bd) { bd = d; bi = i; } } const dx = truck.pos.x - C[bi].x, dz = truck.pos.z - C[bi].z; st.s = bi * STEP + dx * Tn[bi].x + dz * Tn[bi].z; st.t = dx * Rt[bi].x + dz * Rt[bi].z; };
    const once = (k, fn) => { if (!st.said[k]) { st.said[k] = 1; fn(); } };
    const CPS = [0, 900, 1800, 2700];
    return {
      probe: at(60, 0).add(V(0, 3, 0)), ownMusic: true, dbg: { st, at, tanAt, halfW, chasers, LEN, JUMP, place: (s) => { st.s = s; placeTruck(s); } },
      start(cp) { truck = game.vehicle = new Truck(game, L, V(0, 0, 0), 0); truck.obstacles = obstacles; game.player.mode = 'vehicle'; st.cp = cp; const s0 = CPS[cp] + 12; st.s = s0; placeTruck(s0); st.floodS = s0 - 280; st.floodOn = cp > 0; L.checkpointId = cp; for (let i = 1; i < CPS.length; i++) L.checkpoints.push({ id: i, pos: at(CPS[i], 0), yaw: 0 });
        L.onRecover = (tr) => { locate(); const s = Math.max(5, st.s - 3); const lim = halfW(s) - 3; let best = THREE.MathUtils.clamp(st.t, -lim, lim); const ab = new THREE.Vector3(), ap = new THREE.Vector3();
          const cands = []; for (let o2 = -lim; o2 <= lim + 0.01; o2 += 1.25) cands.push(o2); cands.sort((x, y) => Math.abs(x - best) - Math.abs(y - best)); for (const off of cands) { const a0 = at(s, off); a0.y += 1; const a1 = at(s + 26, THREE.MathUtils.clamp(off, -halfW(s + 26) + 3, halfW(s + 26) - 3)); a1.y += 1; let clear = L.los(a0, a1); ab.subVectors(a1, a0);
            if (clear) for (const ob of obstacles) { if (!ob.on || ob.r < 1.2) continue; ap.subVectors(ob.pos, a0); const k = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); if (ap.addScaledVector(ab, -k).length() < ob.r + 1.5) { clear = false; break; } } if (clear) { best = off; break; } }
          const p0 = at(s, best); const tn = tanAt(s); tr.pos.copy(p0).y += 1.4; tr.quat.setFromAxisAngle(up, Math.atan2(-tn.x, -tn.z)); tr.vel.copy(tn).multiplyScalar(6); tr.ang.set(0, 0, 0); };
        game.objective('run', 'Outrun the flood to the end of the wash', null); game.audio.loop('engine', { kind: 'osc', bus: 'sfx', osc: [['sawtooth', 1, 0.5], ['square', 0.5, 0.35], ['sawtooth', 2.01, 0.18]], f: 500, noise: 0.35 }); game.audio.loop('skid', { kind: 'noise', bus: 'sfx', type: 'bandpass', f: 1500, q: 3 }); game.audio.loop('road', { kind: 'noise', bus: 'sfx', type: 'lowpass', f: 420 }); game.audio.loop('flood', { kind: 'noise', type: 'lowpass', f: 260 });
        if (cp === 0) { spawnChaser(-40, -3); st.spawn1 = true; } },
      begin(first) { hudVeh.classList.remove('hidden'); hudFlood.classList.remove('hidden'); document.getElementById('vitals').firstElementChild.textContent = 'MARIGOLD'; game.audio.intensity = 0.7;
        if (first) game.after(1.5, () => { game.say('IDRIS', 'Doctor, I have a gold hat in my lap and the mountain is making a noise. Which of those do you want to explain first?'); game.say('JOSS', 'It’s a plug, Idris. I pulled the plug. Hold on to it and hold on to something.'); }); },
      update(dt) { const p = game.player; locate(); const sp = truck.speed; hudVeh.firstElementChild.textContent = Math.round(Math.abs(sp) * 3.6); const tt = L.time;
        // flood
        if (!st.floodOn && st.s > 110) { st.floodOn = true; game.say('IDRIS', 'Water! Joss — the whole canyon behind us is WATER!'); game.audio.stone(null, 2); }
        const gap = st.s - st.floodS;
        if (st.floodOn && !st.done) { let v = 23 + game.settings.diff * 2.5; if (gap > 330) v = Math.max(v, sp + 7); if (gap < 80 && game.settings.diff < 2) v = Math.min(v, Math.max(sp - 1.2, 9)); if (st.jumped) v = Math.min(v, 12); st.floodV += (v - st.floodV) * Math.min(1, dt * 0.8); st.floodS += st.floodV * dt;
          if (gap < 9 && !truck.dead && !game.godMode) { truck.dead = true; game.onPlayerDeath('The flood front caught you. Stay on the throttle and take the straightest line.'); } }
        const fs = Math.max(0, Math.min(LEN - 5, st.floodS)); at(fs, 0, flood.position); flood.position.y -= 0.5; const ftn = tanAt(fs); flood.rotation.y = Math.atan2(-ftn.x, -ftn.z); flood.visible = st.floodOn; front.rotation.x += 0; foamMat.normalMap.offset.set(tt * 0.6, tt * 0.9); crest.rotation.x = -tt * 3;
        if (st.floodOn && game.fx && gap < 420) { const r = rightAt(fs); for (let i = 0; i < 5; i++) { const t = (Math.random() * 2 - 1) * (halfW(fs) + 4); const x = flood.position.x + r.x * t + ftn.x * 6, z = flood.position.z + r.z * t + ftn.z * 6; game.fx.smoke.emit(x, flood.position.y + 2 + Math.random() * 7, z, ftn.x * (st.floodV + 6) + (Math.random() - 0.5) * 6, 4 + Math.random() * 7, ftn.z * (st.floodV + 6) + (Math.random() - 0.5) * 6, 1.4 + Math.random(), 2.5, 9 + Math.random() * 6, 0.93, 0.97, 0.98, 0.5, 6, 0.3); } }
        game.audio.setLoop('flood', st.floodOn ? Math.min(0.55, 60 / Math.max(30, gap)) : 0); if (st.floodOn && gap < 90) p.shake = Math.max(p.shake, (90 - gap) / 90 * 0.6);
        hudFlood.classList.toggle('near', gap < 110); hudFlood.querySelector('i').style.width = Math.max(0, Math.min(100, gap / 4.2)) + '%'; hudFlood.firstElementChild.textContent = st.floodOn ? `FLOOD FRONT  ${Math.max(0, Math.round(gap))} m` : 'THE WASH';
        // checkpoints
        for (let i = 1; i < CPS.length; i++) if (st.s > CPS[i] && L.checkpointId < i) { L.checkpointId = i; game.onCheckpoint(L.checkpoints[i - 1]); }
        // scripted beats
        if (st.s > 150) once('c1', () => { spawnChaser(st.s - 70, 4); game.say('CRANE', 'DR. CALDER-REYES! That crown is bought and paid for! Run her into the rocks, lads!'); });
        if (st.s > 380) once('sl', () => game.say('IDRIS', 'Rocks! Left, right — oh, you’ve seen them. Carry on.'));
        if (st.s > 600) once('nd', () => game.say('JOSS', 'The Needle. Arches of the old aqueduct — keep her dead centre.'));
        if (st.s > 940) once('bar', () => game.say('IDRIS', 'They’ve fenced the wash! …It’s only wood. Marigold’s eaten worse.'));
        if (st.s > 1250) once('rmp', () => game.say('JOSS', 'Survey ramp. I’d apologise to the suspension but there’s no time.'));
        if (st.s > 1600) once('c2', () => { spawnChaser(st.s - 60, -5); spawnChaser(st.s - 85, 5); game.say('IDRIS', 'Two more coming out of the side canyon. Shove them into the wall — they can’t steer for toffee.'); });
        if (st.s > 1880) once('pil', () => game.say('JOSS', 'The colonnade. The shaking’s bringing it down — weave through the gaps!'));
        if (st.s > 2600) once('c3', () => { spawnChaser(st.s - 70, 0, { boss: true, hp: 6, color: 0x18181a }); game.say('CRANE', 'I will take it out of your hands myself, madam!'); });
        if (st.s > JUMP - 330) once('br', () => { game.say('IDRIS', 'Joss. The trestle’s gone. Joss, the BRIDGE IS OUT.'); game.say('JOSS', 'There’s a ramp. Foot down, Idris — I mean me. Foot down!'); game.objective('jump', 'Full speed at the broken trestle', null); });
        for (const pl of pillars) { if (pl.state === 0 && st.s > pl.s - 150) { pl.state = 1; game.audio.stone(pl.base, 1.5); } if (pl.state === 1) { pl.v += dt * (0.25 + pl.ang * 1.6); pl.ang += pl.v * dt; if (pl.ang >= 1.5) { pl.ang = 1.5; pl.state = 2; pl.obs.forEach((o) => (o.on = true)); game.audio.explosion(pl.base, 0.8); p.shake = Math.max(p.shake, 0.5); for (const o of pl.obs) game.fx.dust(o.pos, 5, [0.78, 0.66, 0.5], 2.2); } pl.grp.quaternion.setFromAxisAngle(pl.axis, pl.ang); } }
        // pursuit AI
        for (const c of chasers) { if (!c.alive) { if (c.wreck > 0 && c.wreck < 4) { c.wreck += dt; c.m.group.rotation.z += dt * 2.2 * Math.max(0, 1 - c.wreck); c.m.group.position.y += dt * (2 - c.wreck * 3); if (Math.random() < dt * 10) game.fx.smoke.emit(c.pos.x, c.pos.y + 1, c.pos.z, 0, 3, 0, 2, 1, 4, 0.1, 0.1, 0.1, 0.6, -0.5, 0.5); } continue; }
          c.hitT = (c.hitT || 0) - dt; const ds = st.s - c.s; c.lunge -= dt; let wantS = st.s - 7, wantT = st.t + (c.t > st.t ? 2.7 : -2.7); if (Math.abs(ds) < 6 && c.lunge < 0) { wantT = st.t; wantS = st.s; if (c.lunge < -1.1) c.lunge = 2.5 + Math.random() * 3; } if (c.boss) wantS = st.s + 1; if (sp < 7) { wantS = st.s - 15; wantT = c.t; }
          const tv = THREE.MathUtils.clamp(sp + (wantS - c.s) * 0.9, 6, 46); c.v += (tv - c.v) * Math.min(1, dt * 1.6); c.s += c.v * dt; const hw = halfW(c.s) - 1.8; c.tv += ((wantT - c.t) * 2.2 - c.tv) * Math.min(1, dt * 3); c.t += c.tv * dt;
          if (Math.abs(c.t) > hw) { if (Math.abs(c.tv) > 4.5) { wreck(c); continue; } c.t = Math.sign(c.t) * hw; c.tv *= -0.3; } if (c.s < st.floodS + 6) { wreck(c, true); continue; } if (c.s > JUMP - 2 && c.s < JUMP + GAP) { wreck(c, c.boss ? false : true); if (c.boss) game.say('CRANE', 'The crown! THE CR—'); continue; }
          at(c.s, c.t, c.pos); const tn = tanAt(c.s); const gy = L.groundY(c.pos.x, c.pos.z, c.pos.y + 4, 12); if (gy !== null) c.pos.y = gy; c.m.group.position.copy(c.pos).y += 0.72; c.m.group.rotation.set(0, Math.atan2(-tn.x, -tn.z) - c.tv * 0.03, 0); c.m.wheels.forEach((w) => (w.spin.rotation.x -= c.v * dt / 0.46));
          if (Math.random() < dt * 8 && game.fx) game.fx.smoke.emit(c.pos.x, c.pos.y + 0.2, c.pos.z, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3, 1.5, 0.8, 4, 0.8, 0.66, 0.48, 0.3, 0.1, 1.2);
          c.shoot -= dt; if (c.shoot < 0 && Math.abs(ds) < 45) { c.shoot = 2.2 + Math.random() * 2.4; const from = c.pos.clone().setY(c.pos.y + 1.9); const to = truck.pos.clone().add(V((Math.random() - 0.5) * 3, 0.6 + Math.random(), (Math.random() - 0.5) * 3)); game.fx.tracer(from, to, 0xffb070, 0.03, 0.08); game.fx.muzzle(from, to.clone().sub(from).normalize(), 0.7); game.audio.shot('rifle', c.pos); if (Math.random() < 0.3 * game.difficulty.acc) { truck.damage(3.5, true); game.audio.impact(1, null); game.hud.hurt(c.pos, p); } } }
        // the jump and the finish
        if (!st.jumped && st.s > JUMP + GAP + 4 && truck.pos.y > at(JUMP + GAP + 6, 0).y - 2) { st.jumped = true; game.complete('jump'); game.say('IDRIS', 'WE’RE ALIVE! Why are we alive?!'); }
        if (st.s > JUMP + 1 && st.s < JUMP + GAP && truck.pos.y < at(JUMP - 2, 0).y - 9 && !truck.dead) { truck.dead = true; game.fx.explosion(truck.pos, 1.5); game.onPlayerDeath('Not enough speed for the trestle. Hit the ramp flat out.'); }
        if (st.jumped && !st.done && st.s > JUMP + 130) { st.done = true; game.cine = true; truck.frozen = true; truck.throttleOverride = 0; game.godMode = true; game.hud.letterbox(true); game.audio.intensity = 0.2; game.complete('run');
          game.say('JOSS', 'Look at it, Idris. Nine dry kings, and the river comes home on a Tuesday.', 5.5); game.say('IDRIS', 'And the crown?', 2.5); game.say('JOSS', 'Goes back in the hole, once the hole’s a lake. Some things are worth more where they work.', 6);
          game.after(11.5, () => game.hud.setFade(true)); game.after(13.5, () => { game.hud.letterbox(false); game.godMode = false; hudVeh.classList.add('hidden'); hudFlood.classList.add('hidden'); g.grade.uBlur.value = 0; game.finishLevel('Below the trestle the Tessaly runs for the first time in a thousand years. Crane’s buyer in Geneva is still waiting.'); }); }
        if (st.done) { truck.vel.multiplyScalar(1 - dt * 0.9); }
        if (Math.random() < dt * 10 && game.fx) game.fx.mote(g.camera.position, 16, [1.3, 1.0, 0.7], 0.3);
        game.markerPos = null; },
      benchPath: [100, 250, 400, 550, 700, 850, 1000, 1150, 1300, 1450].map((s, i) => { const p0 = at(s, i % 2 ? 2 : -2); return [p0.x, p0.y + 3.5 + (i % 3), p0.z]; }),
      benchUpdate(dt, u) { if (!truck) return; st.floodOn = true; st.floodS = u * 1300 - 60; const fs = Math.max(0, st.floodS); at(fs, 0, flood.position); const ftn = tanAt(fs); flood.rotation.y = Math.atan2(-ftn.x, -ftn.z); },
    };
  },
};
