// REEL TWO · ACT I — THE SUNKEN STAIR. A slot canyon, a buried hall, and a crown that holds back a river.
import * as THREE from 'three';
import { NPC } from '../engine/npc.js';
import { FX_LAYER } from '../engine/gfx.js';
import { Whip } from './whip.js';
import { crate, barrel, wall, rock, torch } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const GOLD = 0xffd27a;

export default {
  id: 'adv1', reel: 'adv', kicker: 'REEL TWO · ACT I', title: 'THE SUNKEN STAIR', where: 'THE TESSALY REACH · 1951', music: 'adv', secrets: 3,
  deathLine: 'The canyon has buried better surveyors. Rewind.',
  brief: [
    'Dr. Josephine “Joss” Calder-Reyes maps rivers that are no longer there. Her late mentor’s survey notes end at a slot canyon in the Tessaly Reach, with one line underlined twice: “They did not hide the crown. They put it to work.”',
    'The Hydrarchs of Anshé engineered water the way others built temples. Legend says they crowned their river — and that whoever lifts the Salt Crown uncrowns it.',
    'Bartholomew Crane, purveyor of “museum acquisitions”, got here a day ahead with a private crew. Idris Okafor is keeping your truck, Marigold, warm at the canyon mouth.',
    'Left click cracks the whip: it stuns, disarms and trips mechanisms from a distance. Hold right click on an iron ring to latch on and swing; let go to fly. Push forward into a ledge to climb it.',
  ],
  atmo: { sunDir: V(0.5, 0.5, 0.7), sunFog: new THREE.Color(1.0, 0.72, 0.42), falloff: 0.02, base: -6, sunPow: 5 },
  build(game, L) {
    const T = L.tex, g = game.gfx, S = L.scene; L.spawn.pos.set(0, 0, 90); L.spawn.yaw = 0; L.killY = -90; L.whipTargets = [];
    const sunDir = V(0.5, 0.5, 0.7).normalize();
    S.add(g.makeSky({ top: 0x2c62ae, horizon: 0xf2c58c, ground: 0x7a5434, sunDir, sunColor: 0xffd8a0, sunPower: 34, sunSize: 0.04, clouds: 0.42, cloudColor: 0xfff0d8, cloudShade: 0xb07a5a, haze: 1.4 }));
    S.fog = new THREE.FogExp2(0xdcae80, 0.0055); g.makeSun(S, sunDir, 0xffdcae, 5.2, 70); const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x9a6c44, 1.5); S.add(hemi);
    g.grade.uExposure.value = 0.95; g.grade.uLift.value.set(0.012, 0.006, 0.0); g.grade.uGain.value.set(1.04, 1.0, 0.95); g.grade.uSaturation.value = 1.08; g.grade.uContrast.value = 1.05; g.grade.uVignette.value = 0.3; g.bloom.strength = 0.26; g.bloom.radius = 0.75;
    const sand = T.mat('sand'), rk = T.mat('rock'), rkD = T.mat('rock', { color: 0xb09080, tile: 16 }), mas = T.mat('masonry'), masD = T.mat('masonry', { color: 0x9a8a78 }), gly = T.mat('glyph'), wood = T.mat('wood', { color: 0xa88a66 }), gold = T.mat('gold'), rust = T.mat('rustplate'), fabric = T.mat('fabric', { color: 0xb89a6a }), water = T.mat('water', { color: 0x9ab8b0, env: 1.4 });
    // ---- canyon ----
    L.slab(sand, -45, -18, 42, 90, 18, 62, { surf: 3 }); L.slab(sand, -45, -18, -2, 90, 18, 36, { surf: 3 }); L.slab(rkD, -45, -19, 33, 90, 1, 10, { surf: 4 });
    let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let z = -4; z <= 104; z += 6.5) for (const sgn of [-1, 1]) { const w = 9.5 + rnd() * 2.5 + (z > 60 ? (z - 60) * 0.12 : 0); rock(L, rk, sgn * (w + 6 + rnd() * 2), 5 + rnd() * 4, z + rnd() * 3, 8 + rnd() * 3, 13 + rnd() * 8, 6.5 + rnd() * 3, rnd() * 6, (rnd() * 5) | 0); rock(L, rk, sgn * (w + 14), 14 + rnd() * 6, z + 3, 10, 16 + rnd() * 8, 8, rnd() * 6, (rnd() * 5) | 0, { collide: false }); }
    for (const sgn of [-1, 1]) L.box(rk, sgn * 30, 8, 50, 18, 44, 112, { surf: 4 }); L.box(rk, 0, 8, 110, 80, 40, 12, { surf: 4 }); for (let x = -14; x <= 14; x += 7) rock(L, rk, x, 5, 103 + rnd() * 2, 7, 12 + rnd() * 6, 6, rnd() * 6, (rnd() * 5) | 0);
    for (const [x, z, s] of [[-5, 74, 1.4], [6.5, 66, 1.8], [-6.5, 58, 1.2], [5, 50, 1.0], [-4, 26, 1.3], [7, 20, 1.6], [-7.5, 8, 1.5], [3, 62, 0.6], [-2, 80, 0.5]]) rock(L, rk, x, s * 0.35, z, s * 1.3, s, s * 1.1, rnd() * 6, (rnd() * 5) | 0);
    // ravine edge dressing + the old bridge gantry (swing anchor)
    for (const z of [42.6, 33.4]) for (const x of [-2.4, 2.4]) { L.cyl(wood, x, 1.0, z, 0.14, 2.2, { seg: 8 }); L.solid(x, 1, z, 0.3, 2.2, 0.3, { surf: 2 }); } L.pipe(wood, V(-2.4, 2.0, 42.6), V(-2.4, 0.2, 40.5), 0.03); L.pipe(wood, V(2.4, 2.0, 33.4), V(2.3, -1.5, 34.6), 0.03);
    for (const x of [-5.5, 5.5]) { L.pipe(wood, V(x, 0, 44.5), V(x * 0.55, 9.2, 39.5), 0.17); L.solid(x, 1.2, 44.2, 0.5, 2.4, 0.5, { surf: 2 }); } L.pipe(wood, V(-3.2, 9.0, 39.6), V(3.2, 9.0, 39.6), 0.16); L.pipe(wood, V(0, 9.0, 39.6), V(0, 8.2, 38), 0.03);
    const anchor = (x, y, z) => { const ring = L.mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 18), rust, x, y, z); const gl = L.glow(x, y, z, GOLD, 0.9, { opacity: 0.55 }); const a = { pos: V(x, y, z), ring, gl }; L.anchors.push(a); return a; }; anchor(0, 8.0, 38);
    // ---- Crane's camp ----
    const tent = (x, z, ry) => { const gm = new THREE.CylinderGeometry(1.9, 1.9, 4.2, 3, 1); gm.rotateZ(Math.PI / 2); gm.rotateY(ry); const m = L.mesh(gm, fabric, x, 0.92, z); m.scale.y = 0.95; L.solid(x, 0.9, z, 4.0, 1.8, 2.8, { ry, surf: 2 }); }; tent(-5.5, 22, 0.3); tent(5.8, 14, -0.5);
    crate(L, 3, 0, 25, 1.1, 0.3); crate(L, 4.3, 0, 24.4, 0.9, 0.7); crate(L, -3.4, 0, 12.5, 1.2, 0.1); crate(L, -3.2, 1.2, 12.6, 0.8, 0.5); barrel(L, 6.2, 0, 21, 0x7a6a3a); barrel(L, 6.9, 0, 20.2, 0x8f3324); L.sign('CRANE & MARROW\nACQUISITIONS', 3.02, 0.62, 25.57, 1.0, 0.5, { bg: '#3a2a18', fg: '#e8d8b0', ry: 0.3 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; rock(L, rkD, Math.sin(a) * 0.55, 0.08, 18 + Math.cos(a) * 0.55, 0.22, 0.16, 0.22, a, i, { collide: false }); } const fire = torch(L, game, 0, -0.25, 18, { power: 90, range: 16, prio: 2 });
    // ---- temple facade ----
    L.stairs(mas, 0, 0, 5.2, 9, 0.25, 0.45, 4, Math.PI, { surf: 4 }); L.slab(mas, -9, 0, -2, 18, 1, 5.4, { surf: 4 });
    wall(L, mas, -17, -1, 17, -1, 0, 16, 2, [{ a: 15, b: 19, y0: 0, y1: 6.5 }], { surf: 4 }); L.box(gly, 0, 7.6, 0.06, 12, 2, 0.12, { collide: false }); L.box(gly, 0, 13, 0.06, 30, 2, 0.12, { collide: false });
    for (const x of [-7, -4, 4, 7]) { L.cyl(mas, x, 6, 2.2, 0.8, 10, { seg: 18 }); L.cyl(mas, x, 1.3, 2.2, 1.0, 0.6, { seg: 18 }); L.cyl(mas, x, 10.8, 2.2, 1.05, 0.5, { seg: 18 }); L.solid(x, 6, 2.2, 1.5, 10, 1.5, { surf: 4 }); } L.box(mas, 0, 11.9, 2.2, 17.5, 1.6, 2.6, { collide: false }); L.box(gly, 0, 11.9, 3.52, 16, 1.2, 0.06, { collide: false });
    for (const sgn of [-1, 1]) { rock(L, rk, sgn * 14, 6, 2, 5, 12, 4, 1, 2); L.box(mas, sgn * 10.5, 1.7, 3.2, 1.8, 1.4, 1.8, { surf: 4 }); L.box(mas, sgn * 10.5, 2.9, 3.2, 1.2, 1.0, 1.2, { surf: 4 }); }
    // ---- hall of mirrors ----
    L.slab(mas, -13, 0, -31, 26, 1, 29, { surf: 4 }); L.slab(masD, -14.5, 1, -31, 1.5, 12, 29, { surf: 4 }); L.slab(masD, 13, 1, -31, 1.5, 12, 29, { surf: 4 }); wall(L, masD, -13, -31.75, 13, -31.75, 1, 12, 1.5, [{ a: 11, b: 15, y0: 0, y1: 4.6 }], { surf: 4 });
    L.slab(masD, -14.5, 13, -32.5, 29, 1.5, 19.3); L.slab(masD, -14.5, 13, -10.8, 29, 1.5, 10.8); L.slab(masD, -14.5, 13, -13.2, 5.3, 1.5, 2.4); L.slab(masD, -6.8, 13, -13.2, 21.3, 1.5, 2.4);
    for (const x of [-4.5, 4.5]) for (const z of [-6, -19, -27]) { L.cyl(mas, x, 7, z, 0.85, 12, { seg: 18 }); L.cyl(mas, x, 1.35, z, 1.1, 0.7, { seg: 18 }); L.solid(x, 7, z, 1.6, 12, 1.6, { surf: 4 }); } L.box(gly, -13.02 + 0.06, 5, -16.5, 0.12, 2, 26, { collide: false }); L.box(gly, 13.02 - 0.06, 5, -16.5, 0.12, 2, 26, { collide: false });
    L.shaft(-8, 13.2, -12, 0.9, 1.5, 10, 0xffe2b0, 0.55); L.light(-8, 6, -12, 0xffd9a0, 120, 18, { prio: 3 }); L.shaft(4, 13, -22, 0.2, 1.2, 12, 0xffe2b0, 0.2); L.shaft(-3, 13, -4, 0.15, 0.9, 12, 0xffe2b0, 0.16);
    const ped = (x, z) => { L.cyl(mas, x, 1.8, z, 0.55, 1.6, { seg: 14 }); L.cyl(mas, x, 2.65, z, 0.7, 0.14, { seg: 14 }); L.solid(x, 1.9, z, 1.2, 1.8, 1.2, { surf: 4 }); const grp = new THREE.Group(); grp.position.set(x, 3.4, z); S.add(grp); const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 28), new THREE.MeshStandardMaterial({ color: 0xffe6b0, metalness: 1, roughness: 0.06 })); disc.rotation.z = Math.PI / 2; disc.castShadow = true; grp.add(disc);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.05, 8, 28), gold); rim.rotation.y = Math.PI / 2; grp.add(rim); const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), gold); yoke.position.y = -0.55; grp.add(yoke); return grp; };
    const mA = { g: ped(-8, -12), s: 2, p: V(-8, 3.4, -12) }, mB = { g: ped(8, -12), s: 3, p: V(8, 3.4, -12) }; const seal = L.mesh(new THREE.OctahedronGeometry(0.42, 0), T.emissive(0x554422, 0.6), 8, 3.4, -30.6, { shadow: false }); L.box(gly, 8, 3.4, -30.94, 2.2, 2.2, 0.12, { collide: false });
    const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.5, 1.3), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }); const beams = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8, 1, true), beamMat); m.layers.set(FX_LAYER); S.add(m); return m; });
    const setBeam = (m, a, b) => { const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.visible = true; };
    const hallDoor = L.door(0, 1, -31.75, 4.4, 4.6, { locked: true, mat: masD, auto: false }); hallDoor.strip.visible = false; const st = { solved: false, crown: false, rise: 0, risen: false, out: false, crane: false, fell: 0 };
    const endsA = [V(-8, 3.4, -31), mB.p, V(-8, 3.4, -2.2), V(-12.9, 3.4, -12)], endsB = [V(8, 3.4, -30.5), V(12.9, 3.4, -12), V(8, 3.4, -2.2), mA.p];
    const refresh = (snd) => { mA.g.rotation.y = -mA.s * Math.PI / 2 + Math.PI / 4; mB.g.rotation.y = -mB.s * Math.PI / 2 - Math.PI / 4; setBeam(beams[0], mA.p, endsA[mA.s]); if (mA.s === 1) setBeam(beams[1], mB.p, endsB[mB.s]); else beams[1].visible = false;
      if (mA.s === 1 && mB.s === 0 && !st.solved) { st.solved = true; seal.material = T.emissive(0xffe2a0, 9); L.glow(8, 3.4, -30.4, GOLD, 3); L.light(8, 3.4, -29.6, 0xffd9a0, 80, 14, { prio: 3 }); hallDoor.forceOpen = true; L.setDoorLocked(hallDoor, false); hallDoor.strip.visible = false; uA.on = uB.on = false; if (snd) { game.audio.stone(V(0, 2, -31), 1.4); game.player.shake = 0.6; game.complete('mirrors'); game.objective('descend', 'Descend the Sunken Stair', V(0, -16, -41)); game.say('JOSS', '“They crowned the river.” And put the door on a sunbeam. Show-offs.'); } } };
    const uA = L.use(-8, 2.6, -12, 2.6, 'Turn the mirror', () => { mA.s = (mA.s + 1) % 4; game.audio.stone(mA.p, 0.3); refresh(true); }), uB = L.use(8, 2.6, -12, 2.6, 'Turn the mirror', () => { mB.s = (mB.s + 1) % 4; game.audio.stone(mB.p, 0.3); refresh(true); });
    torch(L, game, -12.4, 2.2, -4, {}); torch(L, game, 12.4, 2.2, -26, {}); crate(L, 10.5, 1, -4, 1.1, 0.4); crate(L, -10.5, 1, -27, 1.0, 0.2);
    // ---- the Sunken Stair (shaft) ----
    L.slab(rkD, -15, -30, -70.5, 2, 44, 39.5, { surf: 4 }); L.slab(rkD, 13, -30, -70.5, 2, 44, 39.5, { surf: 4 }); L.slab(rkD, -15, -30, -70.5, 30, 44, 1.5, { surf: 4 }); L.slab(rkD, -15, -30, -32.5, 30, 31, 1.5, { surf: 4 }); L.slab(rkD, -15, -31, -70.5, 30, 1, 39.5, { surf: 4 });
    L.slab(masD, -15, 13, -70.5, 12, 1.5, 38); L.slab(masD, 3, 13, -70.5, 12, 1.5, 38); L.slab(masD, -3, 13, -70.5, 6, 1.5, 24); L.slab(masD, -3, 13, -38, 6, 1.5, 5.5); L.shaft(0, 13.5, -42, 1.6, 3.6, 32, 0xffe2b0, 0.34); L.shaft(-9, 13, -55, 0.3, 1.6, 24, 0xffe2b0, 0.16); L.shaft(8, 13, -64, 0.3, 1.4, 22, 0xffe2b0, 0.14);
    for (let i = 0; i < 16; i++) rock(L, rkD, (rnd() < 0.5 ? -13.4 : 13.4), -24 + rnd() * 34, -68 + rnd() * 34, 0.7 + rnd() * 0.5, 2 + rnd() * 3, 2 + rnd() * 3, 0, i, { collide: false }); for (let i = 0; i < 8; i++) rock(L, rkD, -12 + rnd() * 24, -24 + rnd() * 34, -69.3, 2 + rnd() * 3, 2 + rnd() * 3, 1.4, rnd() * 6, i, { collide: false });
    L.slab(mas, -3, 0, -35.5, 6, 1, 3.8, { surf: 4 }); L.slab(mas, 3, 0, -35, 10, 1, 3.3, { surf: 4 });
    L.stairs(mas, 11.5, -1.5, -43.6, 3, 0.25, 0.86, 10, 0, { surf: 4 }); L.stairs(mas, 11.5, -5, -56, 3, 0.26, 0.93, 10, 0, { surf: 4 }); L.slab(mas, 7, -6, -62, 6, 1, 6, { surf: 4 });
    L.slab(mas, -2.5, -30, -62, 3.6, 24.5, 3, { surf: 4 }); L.slab(mas, -13, -7.5, -62, 4.5, 1, 6, { surf: 4 }); L.box(mas, 3.2, 3.6, -60, 0.5, 0.5, 2.2, { collide: false }); L.box(mas, -6, 3.2, -60, 0.5, 0.5, 2.2, { collide: false }); anchor(3.2, 3.0, -59.2); anchor(-6, 2.6, -59.2);
    const slabs = []; for (let i = 0; i < 6; i++) { const z = -54.7 - (-i) * 2.6; const zz = -56 + i * 2.6 + 1.3; const m = L.mesh(new THREE.BoxGeometry(2.4, 0.4, 2.5), mas, -11.7, -6.7, zz); const b = L.dynBox(-11.7, -6.7, zz, 2.4, 0.4, 2.5, 4); slabs.push({ m, b, t: -1, v: 0, gone: false }); }
    L.slab(mas, -13, -7.5, -40.4, 5, 1, 5.4, { surf: 4 });
    L.stairs(mas, 8, -13, -33.6, 2.8, 0.27, 0.667, 24, -Math.PI / 2, { surf: 4 }); L.slab(mas, 8, -14, -36, 5, 1, 5, { surf: 4 });
    L.cyl(mas, 7.2, -22.3, -39.6, 1.3, 15.4, { seg: 14 }); L.solid(7.2, -22.3, -39.6, 2.2, 15.4, 2.2, { surf: 4 }); L.cyl(mas, 5.4, -23.1, -42.4, 1.3, 13.8, { seg: 14 }); L.solid(5.4, -23.1, -42.4, 2.2, 13.8, 2.2, { surf: 4 });
    // island + floating dais
    const IC = V(0, -18, -41); L.cyl(mas, IC.x, -24, IC.z, 5, 12, { seg: 32 }); L.cyl(gly, IC.x, -18.04, IC.z, 5.02, 0.5, { seg: 32, open: true }); L.solid(IC.x, -24, IC.z, 7.1, 12, 7.1, { surf: 4 }); L.solid(IC.x, -24, IC.z, 7.1, 12, 7.1, { ry: Math.PI / 4, surf: 4 });
    const dais = new THREE.Group(); dais.position.set(IC.x, -18, IC.z); S.add(dais); const dm = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.6, 32), mas); dm.position.y = 0.0; dm.receiveShadow = dm.castShadow = true; dais.add(dm); const dr = new THREE.Mesh(new THREE.CylinderGeometry(3.22, 3.22, 0.3, 32, 1, true), gly); dais.add(dr);
    const pedC = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 1.1, 14), mas); pedC.position.y = 0.85; pedC.castShadow = true; dais.add(pedC); const daisBox = L.dynBox(IC.x, -18, IC.z, 5.6, 0.6, 5.6, 4); const pedBox = L.dynBox(IC.x, -17.1, IC.z, 0.9, 1.3, 0.9, 4);
    const crown = new THREE.Group(); crown.position.y = 1.62; dais.add(crown); const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 10, 28), gold); band.rotation.x = Math.PI / 2; crown.add(band); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2 + (i % 2) * 0.08, 6), gold); sp.position.set(Math.cos(a) * 0.2, 0.12, Math.sin(a) * 0.2); crown.add(sp); const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), T.emissive(0x9ff0ff, 6)); gem.position.set(Math.cos(a) * 0.245, 0, Math.sin(a) * 0.245); crown.add(gem); }
    L.glow(0, 0, 0, GOLD, 1.6, { parent: crown, opacity: 0.6 }); const crownLight = L.light(IC.x, -15.6, IC.z, 0xffd27a, 90, 14, { prio: 4, moving: true });
    const wm = L.mesh(new THREE.PlaneGeometry(30, 40), water, 0, -22, -51, { shadow: false }); wm.rotation.x = -Math.PI / 2; wm.geometry.attributes.uv.array.forEach((v, i, a) => (a[i] = v * 2.5)); const fallY = () => wm.position.y + 0.4;
    torch(L, game, 12.4, 2.2, -33.5); torch(L, game, 12.4, -3.8, -58); torch(L, game, -12.4, -5.3, -61); torch(L, game, -12.4, -5.3, -38); torch(L, game, 12.3, -11.8, -33); torch(L, game, 4.2, -16.8, -38.4, { power: 40 });
    // dart traps on the lower stair
    const darts = []; const dartM = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.6 })); dartM.geometry.rotateX(Math.PI / 2);
    const traps = [[-3.5, -8.4, 0], [1.5, -10.4, 0.8], [5.5, -12.0, 1.5]].map(([x, y, ph]) => { L.box(gly, x, y + 1.25, -32.56, 0.9, 0.6, 0.1, { collide: false }); const led = L.mesh(new THREE.BoxGeometry(0.5, 0.08, 0.05), T.emissive(0x802010, 1.5), x, y + 1.25, -32.62, { shadow: false }); return { x, y: y + 1.25, ph, led, t: ph }; });
    // breakable urns (whip or shoot)
    const pot = (x, y, z, drop) => { const m = L.mesh(new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.32, 0.25], [0.28, 0.52], [0.14, 0.62], [0.18, 0.7]].map(([a, b]) => new THREE.Vector2(a, b)), 14), T.mat('paint_dusty', { color: 0xb86a3a }), x, y, z); const box = L.dynBox(x, y + 0.35, z, 0.5, 0.7, 0.5, 4);
      const brk = () => { if (!t.on) return; t.on = sh.on = false; m.visible = false; box.on = false; game.fx.dust(V(x, y + 0.3, z), 8, [0.75, 0.5, 0.35], 0.8); game.audio.glass(V(x, y, z)); if (drop) { const it = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.12), T.mat('paint', { color: drop === 'ammo' ? 0x6a5a2a : 0xd8d0c0 })); L.glow(0, 0, 0, drop === 'ammo' ? GOLD : 0xff7060, 0.8, { parent: it, opacity: 0.4 }); L.pickup(drop, x, y + 0.3, z, drop === 'ammo' ? 1.5 : 45, it); } };
      const t = { pos: V(x, y + 0.35, z), on: true, fn: brk, cone: 0.985 }; L.whipTargets.push(t); const sh = L.shootable(x, y + 0.35, z, 0.36, brk); };
    pot(-6, 0, 30, 'ammo'); pot(11, 1, -8, 'health'); pot(-11.5, 1, -22, 'ammo'); pot(11.4, 1, -34.2, 'health'); pot(11.8, -5, -60.5, 'ammo'); pot(-11.6, -6.5, -37.6, 'health'); pot(11.6, -13, -32.2, 'ammo'); pot(-3.6, -18, -43.4, 'health');
    const note = (x, y, z, who, text) => { const m = L.mesh(new THREE.BoxGeometry(0.2, 0.012, 0.28), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.9, emissive: 0xffc060, emissiveIntensity: 0.4 }), 0, 0, 0, { shadow: false }); L.glow(0, 0.05, 0, GOLD, 0.8, { parent: m, opacity: 0.4 }); const p = L.pickup('note', x, y, z, 1, m); p.who = who; p.text = text; };
    note(-6.4, 0.2, 60, 'PROF. ADEYEMI’S NOTEBOOK', '“The glyph for ‘crown’ and the glyph for ‘sluice’ share a root. I no longer think that is a coincidence. I think it is an instruction.”');
    note(10.6, 2.2, -4, 'CRANE’S TELEGRAM', '“ITEM IS SOLID GOLD STOP BUYER IN GENEVA INDIFFERENT TO PROVENANCE STOP REMOVE CALDER-REYES FROM SITE BY ANY MEANS STOP”');
    note(9.4, -4.8, -57.4, 'WALL INSCRIPTION (RUBBING)', '“Nine dry kings came. The tenth set a crown upon the water and the valley ate. Let no hand lift it that will not run.”');
    // ---- truck (static prop here; you drive it in Act II) ----
    const paint = T.mat('paint_dusty', { color: 0xc8962a }), tire = T.mat('tire'); const tx = 4.5, tz = 95; L.box(paint, tx, 1.05, tz, 2.0, 0.9, 4.6, { ry: 0.25, surf: 1 }); L.box(paint, tx + 0.13, 1.9, tz + 0.5, 1.9, 0.9, 1.6, { ry: 0.25, collide: false }); L.box(fabric, tx - 0.33, 1.75, tz - 1.25, 1.95, 0.9, 1.9, { ry: 0.25, collide: false }); L.solid(tx, 1.2, tz, 2.2, 2.4, 4.8, { ry: 0.25, surf: 1 });
    for (const [dx, dz] of [[-1, 1.5], [1, 1.5], [-1, -1.5], [1, -1.5]]) { const c = Math.cos(0.25), s = Math.sin(0.25); L.cyl(tire, tx + dx * c + dz * s, 0.45, tz - dx * s + dz * c, 0.45, 0.3, { rz: Math.PI / 2, ry: 0.25, seg: 18 }); }
    // ---- enemies ----
    const R = (...pts) => pts.map(([x, z, w]) => ({ x, y: 0, z, w })); const raider = (o) => new NPC(game, L, { outfit: 'raider', hp: 80, acc: 0.34, dmg: 7, viewDist: 26, ...o });
    raider({ pos: V(1.5, 0, 16.5), yaw: 0.2 }); raider({ pos: V(-2, 0, 27), route: R([-2, 27, 3], [3, 9, 3], [-5, 14, 2]) }); raider({ pos: V(5, 0, 8), yaw: 2.6, kind: 'brawler', hp: 70, dmg: 10 });
    const fallZone = () => { const p = game.player; if (p.dead) return; p.pos.copy(p.safePos); p.vel.set(0, 0, 0); p.rope = null; p.damage(22, null); game.fx.splash && game.audio.impact(5, null); game.hud.toast('CLOSE ONE'); };
    const ledgeGuys = [];
    const takeCrown = (quick) => { st.crown = true; crown.visible = false; crownLight.on = false; game.complete('crown'); game.objective('ride', 'Hold on — ride the float up', null); game.audio.stone(IC, 2); game.player.shake = 1; L.checkpointId = Math.max(L.checkpointId, 4);
      if (!quick) { game.say('JOSS', 'Solid gold, salt-white, and… bolted to a float valve. Oh. Oh no. It isn’t a crown. It’s a plug.', 6); game.after(4.5, () => game.say('IDRIS', 'Joss! Whole canyon’s humming like a kettle. Whatever you just did — do it faster!')); }
      game.after(quick ? 0.5 : 6, () => { st.rise = 1; game.hooks.baseIntensity = 0.75; game.say('CRANE', 'Dr. Calder-Reyes! How good of you to fetch it. Gentlemen — relieve the lady of my property.', 6);
        for (const [x, y, z, yaw] of [[8, 1, -33.4, -2.4], [10, -5, -59, -0.9], [-11, -6.5, -59, 0.9], [-10.5, -6.5, -38, 2.4], [10, -13, -33.5, -2.2]]) { const n = raider({ pos: V(x, y, z), yaw, hold: true, viewDist: 40, acc: 0.26 }); n.alertTo(game.player.pos, true); ledgeGuys.push(n); } }); };
    const crownUse = L.use(IC.x, -16.6, IC.z, 2.6, 'Hold to lift the Salt Crown', () => { crownUse.on = false; takeCrown(false); }, { hold: 1.2 });
    L.trigger(0, 2.5, -8, 26, 4, 10, () => { if (!st.risen || st.out) return; st.out = true; game.say('IDRIS', 'I see daylight behind you and Crane’s lot running for their trucks. Marigold’s pointed downhill. MOVE!'); game.objective('truck', 'Get back to Marigold', V(4.5, 1, 92)); for (const [x, z] of [[-3, 46], [4, 52]]) { const n = raider({ pos: V(x, 0, z), yaw: Math.PI }); n.alertTo(game.player.pos, true); } }, { once: false });
    L.trigger(4, 1.5, 91.5, 7, 3, 7, () => { if (!st.crown) return; game.cine = true; game.player.frozen = true; game.godMode = true; game.hud.letterbox(true); game.say('JOSS', 'Idris — drive. No, I’ll drive. You hold the crown and don’t ask what it’s holding back.', 5.5); game.after(4.5, () => game.hud.setFade(true)); game.after(6.2, () => { game.hud.letterbox(false); game.godMode = false; game.finishLevel('Behind you, a thousand years of engineering lets go. Ahead: eleven kilometres of dry wash and one very annoyed acquisitions man.'); }); }, { once: false });
    return {
      probe: V(0, 3, 30), ownMusic: false,
      nav() { L.navGrid(-7, 2, 7, 32, 0, 3.5); L.navGrid(-7, 44, 7, 98, 0, 4.5); L.navGrid(-11, -29, 11, -3, 1, 4); },
      start(cp) { const a = game.arsenal; const whip = new Whip(a); a.give(whip); whip.enter(S); a.give('revolver'); a.select(whip); a.cur = whip; a.slots.forEach((w) => (w.model.visible = w === whip)); a.next = null; a.swap = 0; refresh(false);
        L.checkpoint(0, 0, 30, 0, 4); L.checkpoint(0, 1, -4, 0, 3); L.checkpoint(-10.5, -6.5, -38, Math.PI / 2 * 3, 2.2); L.checkpoints.push({ id: 4, pos: V(0, -17.7, -38.6), yaw: Math.PI });
        game.objective('enter', 'Reach the buried hall', V(0, 2, -2)); L.trigger(0, 3, -3, 6, 6, 3, () => { game.complete('enter'); if (!st.solved) game.objective('mirrors', 'Bring the sunbeam to the seal', V(8, 3.4, -30)); game.say('JOSS', 'A sun well, two bronze mirrors, one dead socket in the far wall. Somebody wanted this door opened only at the right time of day.'); });
        L.trigger(0, 2, -34, 6, 4, 3, () => game.say('JOSS', 'The Sunken Stair. Mind the gaps, Josephine. Rings in the rock — somebody’s pitons, or somebody’s pulley hooks. They’ll hold a whip.'));
        L.trigger(IC.x, -16.5, IC.z, 9, 3, 9, () => { game.complete('descend'); game.objective('crown', 'Lift the Salt Crown', V(IC.x, -16.2, IC.z)); });
        if (cp >= 1) for (const n of L.npcs.slice(0, 0)) n; if (cp >= 2) { for (const n of L.npcs) { n.alive = false; n.state = 'dead'; n.root.visible = false; } game.complete('enter'); }
        if (cp >= 3) { mA.s = 1; mB.s = 0; refresh(false); game.objective('descend', 'Descend the Sunken Stair', V(0, -16, -41)); } if (cp >= 4) { game.complete('descend'); game.objective('crown', 'Lift the Salt Crown'); crownUse.on = false; takeCrown(true); }
        game.audio.loop('wind', { kind: 'noise', type: 'bandpass', f: 420, q: 0.6 }); game.audio.loop('rumble', { kind: 'noise', type: 'lowpass', f: 90 }); },
      begin(first) { game.audio.setLoop('wind', 0.09); if (first) game.after(2.4, () => { game.say('IDRIS', 'That’s as far as Marigold goes, Doctor. Tyre tracks ahead of us — three trucks, yesterday. Crane.'); game.say('JOSS', 'Then he’s done the digging for me. Keep her running, Idris.'); game.say('IDRIS', 'Bridge is out over the ravine. There’s an old gantry with a ring on it, if you still trust that whip.'); }); },
      update(dt) { const p = game.player, t = L.time; const inside = p.pos.z < 0 ? 1 : 0; hemi.intensity += ((inside ? 0.28 : 1.5) - hemi.intensity) * Math.min(1, dt * 1.5); g.grade.uExposure.value += ((inside ? 1.45 : 0.95) - g.grade.uExposure.value) * Math.min(1, dt * 1.2);
        water.normalMap.offset.set(t * 0.01, t * 0.016); crown.rotation.y = t * 0.6; if (game.fx && Math.random() < dt * 14) game.fx.mote(g.camera.position, 12, inside ? [1.4, 1.1, 0.7] : [1.2, 1.0, 0.8], inside ? 0.55 : 0.3);
        // pit + water
        if (p.pos.y < -5 && p.pos.z > 33 && p.pos.z < 43 && p.pos.y < -12) fallZone(); if (p.pos.z < -32 && p.pos.y < fallY() - 0.9) fallZone();
        // crumbling walkway
        for (const s of slabs) { if (s.gone) { if (s.m.visible) { s.v += 20 * dt; s.m.position.y -= s.v * dt; s.m.rotation.x += dt * 1.5; if (s.m.position.y < fallY() - 2) { s.m.visible = false; game.fx.splash(V(s.m.position.x, fallY(), s.m.position.z), 10); } } continue; }
          if (s.t < 0 && p.onGround && Math.abs(p.pos.x - s.m.position.x) < 1.3 && Math.abs(p.pos.z - s.m.position.z) < 1.35 && Math.abs(p.pos.y - (-6.5)) < 0.3) { s.t = 0.6; game.audio.stone(s.m.position, 0.4); game.fx.dust(s.m.position, 5, [0.7, 0.6, 0.5], 0.7, 0.2); }
          if (s.t >= 0) { s.t -= dt; s.m.position.x = -11.7 + Math.sin(t * 60) * 0.02; if (s.t <= 0) { s.gone = true; s.b.on = false; game.audio.stone(s.m.position, 0.8); } } }
        // darts
        for (const tr of traps) { tr.t += dt; const cyc = tr.t % 2.3; tr.led.material.emissiveIntensity = cyc > 1.75 ? 9 : 1.5; if (cyc < dt && Math.abs(p.pos.x - tr.x) < 22 && p.pos.y < -4) { for (const dy of [0, 0.22]) { const m = dartM.clone(); m.position.set(tr.x, tr.y + dy, -32.7); S.add(m); darts.push({ m, life: 0.5 }); } game.audio.noise({ pos: V(tr.x, tr.y, -33), f0: 3000, f1: 800, dur: 0.12, gain: 0.5, type: 'bandpass', q: 2 }); } }
        for (let i = darts.length - 1; i >= 0; i--) { const d = darts[i]; d.m.position.z -= 16 * dt; d.life -= dt; const top = p.pos.y + (p.crouching ? 1.02 : 1.75); if (Math.abs(d.m.position.x - p.pos.x) < 0.38 && Math.abs(d.m.position.z - p.pos.z) < 0.4 && d.m.position.y > p.pos.y && d.m.position.y < top) { p.damage(16, V(d.m.position.x, d.m.position.y, -32)); d.life = 0; } if (d.life <= 0 || d.m.position.z < -35.3) { S.remove(d.m); darts.splice(i, 1); } }
        // rising water + floating dais
        if (st.rise && !st.risen) { st.rise = Math.min(4.2, st.rise + dt * 0.5); const sp = st.rise * 0.42; wm.position.y = Math.min(-0.9, wm.position.y + sp * dt); const dy = Math.min(0.4, wm.position.y + 4.3); dais.position.y = Math.max(-18, dy); daisBox.min.y = dais.position.y - 0.3; daisBox.max.y = dais.position.y + 0.3; pedBox.min.y = dais.position.y + 0.3; pedBox.max.y = dais.position.y + 1.5;
          game.audio.setLoop('rumble', 0.3); p.shake = Math.max(p.shake, 0.12); if (Math.random() < dt * 6) { const a = Math.random() * 6.28; game.fx.splash(V(IC.x + Math.cos(a) * 4, wm.position.y, IC.z + Math.sin(a) * 4), 4); } if (Math.random() < dt * 1.2) game.fx.dust(V(-10 + Math.random() * 20, 10, -66 + Math.random() * 30), 6, [0.7, 0.6, 0.5], 1.4, -1);
          if (dais.position.y >= 0.39) { st.risen = true; game.complete('ride'); game.objective('out', 'Jump for the landing and get out', V(0, 2, -33)); game.say('JOSS', 'Top floor. Everybody out.'); for (const n of ledgeGuys) if (n.alive && n.pos.y < wm.position.y) n.die(null, 'legs'); } for (const n of ledgeGuys) if (n.alive && n.pos.y < wm.position.y - 0.6) n.die(null, 'legs'); }
        if (st.out) game.audio.setLoop('rumble', 0.22); },
      benchPath: [[0, 2, 88], [-2, 3, 60], [0, 5, 40], [2, 2.5, 22], [0, 3, 6], [0, 4, -8], [-3, 5, -20], [0, 3, -33], [6, 2, -40], [4, -6, -52], [-4, -10, -48], [0, -14, -44]],
    };
  },
};
