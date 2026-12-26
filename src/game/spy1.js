// REEL ONE · ACT I — BLACKWATER QUAY. Night infiltration of a private harbour in the rain.
import * as THREE from 'three';
import { NPC } from '../engine/npc.js';
import { container, crate, barrel, lampPost, fence, railing, secCam, hazard, monitor, wall, glassPane } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SODIUM = 0xffa24a, COOL = 0xbfe2ff, RED = 0xff3524, TEAL = 0x35f0d0;

export default {
  id: 'spy1', reel: 'spy', kicker: 'REEL ONE · ACT I', title: 'BLACKWATER QUAY', where: 'NORTH ATLANTIC · 02:41', music: 'spy', secrets: 3,
  deathLine: 'The quay keeps its secrets. Rewind.',
  brief: [
    'For eleven years the world’s ledgers have agreed on what time it is. Tonight Casimir Vale intends to change their minds.',
    'Aphelion Maritime calls Blackwater Quay a cable-repair depot. The Ninth Desk calls it MERIDIAN: a listening floor spliced into four transatlantic trunk lines, built around a machine — the Glass Clock — that can forge the timestamp on anything. Trades. Orders. Alibis.',
    'At 04:00 it synchronises with every reference clock on earth and the forgery becomes the record. You are Ines Varga, call sign LANTERN. Get inside, get proof, stop the clock.',
    'Quiet is faster. Crouch to stay small, keep to the dark, take sentries from behind. Your Kestrel is suppressed — their rifles are not.',
  ],
  atmo: { sunDir: V(-0.45, 0.62, 0.5), sunFog: new THREE.Color(0.10, 0.13, 0.17), falloff: 0.045, base: 0, sunPow: 6 },
  build(game, L) {
    const T = L.tex, g = game.gfx, S = L.scene; L.spawn.pos.set(0, 0, 39); L.killY = -5;
    // ---- sky, moon, ambience ----
    const moonDir = V(-0.45, 0.62, 0.5).normalize();
    S.add(g.makeSky({ top: 0x05080d, horizon: 0x1a2530, ground: 0x030405, sunDir: moonDir, sunColor: 0xcfe0ff, sunPower: 5, sunSize: 0.035, stars: 0.5, clouds: 0.62, cloudColor: 0x2c3a47, cloudShade: 0x080b0f, haze: 0.6 }));
    S.fog = new THREE.FogExp2(0x0e151c, 0.016);
    g.makeSun(S, moonDir, 0x9fb8e0, 1.25, 60); S.add(new THREE.HemisphereLight(0x4a6a88, 0x14161a, 1.2));
    g.grade.uExposure.value = 1.15; g.grade.uLift.value.set(0.0, 0.012, 0.02); g.grade.uGain.value.set(1.0, 1.0, 1.04); g.grade.uSaturation.value = 1.05; g.grade.uContrast.value = 1.06; g.grade.uVignette.value = 0.42; g.bloom.strength = 0.3; g.bloom.radius = 0.8;
    const floor = T.mat('dockfloor', { env: 1.3 }), conc = T.mat('concrete'), concD = T.mat('concrete', { color: 0x9a9a9a }), steel = T.mat('metalplate'), rust = T.mat('rustplate'), wood = T.mat('wood', { color: 0x9a8468 }), panel = T.mat('panel', { color: 0x9aa7ad }), tile = T.mat('tile'), rock = T.mat('rock', { color: 0x4a5058, tile: 26 }), dark = T.mat('paint', { color: 0x22282c });
    // ---- quay ----
    L.slab(floor, -40, -1.5, -70, 80, 1.5, 100); L.slab(concD, -40.4, -7, -70.4, 80.8, 5.6, 100.8, { collide: false });
    L.slab(wood, -2.5, -0.35, 30, 5, 0.35, 13, { surf: 2 }); for (const z of [32, 37, 42]) for (const x of [-2.3, 2.3]) L.cyl(rust, x, -2.5, z, 0.18, 5.5, { seg: 10 });
    for (const [x, z] of [[-38, 26], [-38, 6], [-38, -14], [38, 26], [38, 6], [38, -14], [-20, 28.5], [20, 28.5]]) { L.cyl(rust, x, 0.3, z, 0.22, 0.6, { seg: 12 }); L.cyl(rust, x, 0.62, z, 0.32, 0.08, { seg: 12 }); L.solid(x, 0.3, z, 0.5, 0.6, 0.5, { surf: 1 }); }
    railing(L, -39.6, 30, -39.6, -25); railing(L, 39.6, 30, 39.6, -25); railing(L, -39.6, 29.6, -3.5, 29.6); railing(L, 3.5, 29.6, 39.6, 29.6);
    const sea = T.mat('water', { color: 0xffffff, env: 1.6, normal: 1.6 }); const water = L.mesh(new THREE.PlaneGeometry(900, 900, 1, 1), sea, 0, -2.6, 0, { shadow: false }); water.rotation.x = -Math.PI / 2; water.geometry.attributes.uv.array.forEach((v, i, a) => (a[i] = v * 50));
    L.onUpdate((dt, t) => { sea.normalMap.offset.set(t * 0.006, t * 0.011); sea.map.offset.copy(sea.normalMap.offset); sea.roughnessMap.offset.copy(sea.normalMap.offset); });
    // skiff at the jetty
    const hull = T.mat('paint', { color: 0x15191c }); L.box(hull, 4.2, -1.9, 39, 1.8, 0.9, 5.2, { collide: false, rz: 0.03 }); L.cyl(hull, 3.3, -1.5, 39, 0.28, 5.4, { rx: Math.PI / 2, seg: 12 }); L.cyl(hull, 5.1, -1.5, 39, 0.28, 5.4, { rx: Math.PI / 2, seg: 12 }); L.box(rust, 4.2, -1.3, 41.3, 0.5, 0.7, 0.4, { collide: false });
    // ---- zone A: container yard ----
    const cols = { teal: 0x1d5f6c, red: 0x8f3324, green: 0x2f5231, ochre: 0xb3852e, blue: 0x2b4474, grey: 0x7d8286 };
    container(L, -12, 0, 22, 0, cols.teal); container(L, -12, 2.59, 22, 0, cols.red); container(L, -12, 0, 12, 0, cols.ochre); container(L, -4, 0, 17.5, 0, cols.blue);
    container(L, 5, 0, 23.5, Math.PI / 2, cols.green); container(L, 5, 2.59, 23.5, Math.PI / 2, cols.grey); container(L, 12.5, 0, 14, 0, cols.red); container(L, 12.5, 2.59, 14, 0, cols.teal);
    container(L, 20.5, 0, 22, 0.08, cols.grey); container(L, 2, 0, 7.5, Math.PI / 2, cols.blue, 12.2); container(L, -22, 0, 17, 0, cols.green); container(L, -23, 0, 6.5, Math.PI / 2, cols.ochre); container(L, 25, 0, 9.5, Math.PI / 2, cols.teal); container(L, 25, 2.59, 9.5, Math.PI / 2, cols.ochre);
    container(L, -31, 0, 22, 0, cols.red, 12.2); container(L, 32, 0, 22, 0, cols.blue, 12.2); container(L, 32, 2.59, 22, 0, cols.green, 12.2);
    crate(L, -7.5, 0, 25.5, 1.1, 0.2); crate(L, -6.3, 0, 26.2, 0.8, 0.5); crate(L, 8.8, 0, 17, 1.2, 0.1); crate(L, 8.9, 1.2, 17.1, 0.8, 0.6); crate(L, 17, 0, 6, 1.1, 0.3); crate(L, -16.5, 0, 9.5, 1.2, 0); crate(L, -1, 0, 26, 1.0, 0.4); crate(L, 16.8, 0, 26.5, 1.2, 0.2);
    barrel(L, -17.2, 0, 21.5); barrel(L, -17.9, 0, 20.6, 0x8f3324); barrel(L, 9, 0, 10.2); barrel(L, 17.5, 0, 18, 0xb3852e); barrel(L, -26, 0, 11, 0x2f5231);
    lampPost(L, -18, 27.5, 7.5, SODIUM, 260, 24, 1, -0.3); lampPost(L, 17, 28, 7.5, SODIUM, 260, 24, -1, -0.3); lampPost(L, -2, 12.2, 6.5, SODIUM, 200, 20, 0, 1, { flicker: true }); lampPost(L, -30, 8, 7.5, SODIUM, 240, 24, 1, 0); lampPost(L, 31, 2, 7.5, SODIUM, 240, 24, -1, 0);
    // flood tower: shadow-casting spot raking the yard
    for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) L.pipe(dark, V(34 + dx, 0, 15 + dz), V(34 + dx * 0.4, 13, 15 + dz * 0.4), 0.06);
    for (let y = 2; y < 13; y += 2.5) { L.pipe(dark, V(33.6, y, 14.6), V(34.4, y + 1.2, 14.6), 0.03); L.pipe(dark, V(34.4, y, 15.4), V(33.6, y + 1.2, 15.4), 0.03); }
    L.solid(34, 3, 15, 1.2, 6, 1.2, { surf: 1 }); L.box(dark, 34, 13.2, 15, 1.6, 0.3, 1.0, { collide: false }); L.box(T.emissive(COOL, 14), 33.6, 13.0, 15, 0.9, 0.5, 0.08, { collide: false, shadow: false, ry: Math.PI / 2 });
    L.light(33.4, 13, 15, COOL, 900, 60, { dir: V(-0.82, -0.52, 0.05).normalize(), angle: 0.72, penumbra: 0.6, prio: 3 }); L.glow(33.5, 13, 15, COOL, 5, { opacity: 0.8 }); L.shaft(33.5, 13, 15, 0.3, 9, 22, COOL, 0.09, { dir: V(-0.82, -0.52, 0.05) });
    // ---- zone B: office, crane, watchtower ----
    L.slab(tile, 14, 0.0, -18, 16, 0.03, 14, { collide: false }); L.slab(dark, 13.8, 3.0, -18.2, 16.4, 0.25, 14.4);
    wall(L, panel, 14, -18, 14, -4, 0, 3, 0.2, [{ a: 1.5, b: 4.5, y0: 1.0, y1: 2.3 }, { a: 6.2, b: 7.8, y0: 0, y1: 2.3 }, { a: 9.5, b: 12.5, y0: 1.0, y1: 2.3 }]);
    wall(L, panel, 14, -4, 30, -4, 0, 3, 0.2, [{ a: 3, b: 7, y0: 1.0, y1: 2.3 }, { a: 9, b: 13, y0: 1.0, y1: 2.3 }]); wall(L, panel, 30, -4, 30, -18, 0, 3, 0.2); wall(L, panel, 30, -18, 14, -18, 0, 3, 0.2, [{ a: 10, b: 13, y0: 1.0, y1: 2.3 }]);
    glassPane(L, 14, 1.65, -15, 3, 1.3, Math.PI / 2); glassPane(L, 14, 1.65, -7, 3, 1.3, Math.PI / 2); glassPane(L, 19, 1.65, -4, 4, 1.3, 0); glassPane(L, 25, 1.65, -4, 4, 1.3, 0); glassPane(L, 18.5, 1.65, -18, 3, 1.3, 0);
    const officeDoor = L.door(14, 0, -11, 1.6, 2.3, { ry: Math.PI / 2 });
    L.lamp(19, 2.96, -11, 0xffe2b0, 26, 12, { w: 1.2, d: 0.3, glow: 0.9, emit: 4 }); L.lamp(26, 2.96, -11, 0xffe2b0, 26, 12, { w: 1.2, d: 0.3, glow: 0.9, emit: 4 });
    L.box(wood, 25.5, 0.72, -14.5, 2.4, 0.06, 1.1, { collide: false }); L.solid(25.5, 0.38, -14.5, 2.4, 0.76, 1.1, { surf: 2 }); for (const [dx, dz] of [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]]) L.box(dark, 25.5 + dx, 0.36, -14.5 + dz, 0.06, 0.72, 0.06, { collide: false });
    monitor(L, 25.1, 1.15, -14.8, Math.PI, ['APHELION MARITIME', 'QUAY CONTROL  //  SHIFT C', '', 'UPLINK MAST ....... NOMINAL', 'COMPOUND GATE ..... LOCKED', 'REF SYNC .......... 04:00:00', 'TRUNK TAPS ........ 4 / 4'], '#ffb45a', '#140a02');
    L.box(dark, 16, 1.0, -16.8, 1.2, 2.0, 0.5); L.box(dark, 17.4, 1.0, -16.8, 1.2, 2.0, 0.5); L.box(steel, 28.8, 0.6, -6, 1.0, 1.2, 2.2); L.sign('QUAY CONTROL\nSHIFT OFFICE', 13.88, 2.55, -8.9, 1.5, 0.5, { ry: -Math.PI / 2, bg: '#0d1418', fg: '#d8d2c0' });
    // crane legs + cable drums on the west side
    for (const z of [-4, -16]) { L.box(steel, -30, 6, z, 1.0, 12, 1.0, { surf: 1 }); L.box(steel, -18, 6, z, 1.0, 12, 1.0, { surf: 1 }); L.box(steel, -24, 12.4, z, 14, 1.0, 1.2, { collide: false }); }
    L.box(steel, -24, 13.4, -10, 3, 1.4, 16, { collide: false }); L.box(dark, -24, 11.6, -22, 3.4, 2.6, 4, { collide: false }); L.lamp(-24, 11.8, -6, COOL, 160, 26, { w: 1.5, d: 0.3, shaft: 3.5, shaftLen: 11.8, shaftPower: 0.2 });
    for (const [x, z, r] of [[-12, -8, 1.1], [-9.4, -8.6, 1.1], [-10.8, -19, 1.3]]) { L.cyl(wood, x, r, z, r, 1.3, { rz: Math.PI / 2, seg: 22 }); L.cyl(rust, x, r, z, r * 0.45, 1.34, { rz: Math.PI / 2, seg: 14 }); L.solid(x, r, z, 1.3, r * 2, r * 1.7, { surf: 2 }); }
    crate(L, -4, 0, -3, 1.3, 0.1); crate(L, -2.6, 0, -3.3, 1.0, 0.5); crate(L, -3.4, 1.3, -3.1, 0.9, 0.3); crate(L, 6, 0, -20, 1.3, 0); crate(L, 7.4, 0, -20.4, 1.1, 0.4); barrel(L, 9.5, 0, -2); barrel(L, 10.3, 0, -2.6, 0x8f3324); container(L, 0, 0, -13, 0.3, cols.grey); container(L, -31, 0, -21, Math.PI / 2, cols.blue);
    lampPost(L, 4, -1, 7.5, SODIUM, 250, 24, 0, -1); lampPost(L, -14, -22, 7.5, SODIUM, 250, 24, 1, 0.2); lampPost(L, 33, -22, 7.5, SODIUM, 250, 24, -1, 0.2);
    // watchtower with sweeping searchlight
    for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) L.box(steel, 8 + dx, 3.2, -28.5 + dz, 0.18, 6.4, 0.18, { collide: false });
    L.solid(8, 3.2, -28.5, 2.6, 6.4, 2.6, { surf: 1 }); L.box(steel, 8, 6.5, -28.5, 3.4, 0.2, 3.4, { collide: false }); for (const s of [-1, 1]) { L.box(panel, 8 + s * 1.6, 7.1, -28.5, 0.08, 1.0, 3.3, { collide: false }); L.box(panel, 8, 7.1, -28.5 + s * 1.6, 3.3, 1.0, 0.08, { collide: false }); } L.box(dark, 8, 9.0, -28.5, 3.8, 0.15, 3.8, { collide: false });
    // ---- zone C: fenced compound ----
    fence(L, -39.6, -25, -2.2, -25, 3); fence(L, 2.2, -25, 39.6, -25, 3); fence(L, -39.6, -25, -39.6, -46, 3); fence(L, 39.6, -25, 39.6, -46, 3);
    L.box(steel, -2.4, 1.7, -25, 0.3, 3.4, 0.3); L.box(steel, 2.4, 1.7, -25, 0.3, 3.4, 0.3); const gate = L.door(0, 0, -25, 4.5, 2.9, { locked: true, color: 0x5d666c, range: 3.6 }); hazard(L, 0, 0, -23.6, 6, 0.6); L.sign('MERIDIAN COMPOUND\nPASS HOLDERS ONLY', -4.6, 2.2, -24.9, 2.4, 0.8, { bg: '#1a0d0a', fg: '#ffb09a', stripe: '#c0301c' });
    // comms mast
    const mx = -14, mz = -36; for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.pipe(steel, V(mx + dx * 1.6, 0, mz + dz * 1.6), V(mx + dx * 0.25, 24, mz + dz * 0.25), 0.07);
    for (let y = 0; y < 23; y += 3) { const k0 = 1.6 - y * 0.056, k1 = 1.6 - (y + 3) * 0.056; L.pipe(steel, V(mx - k0, y, mz - k0), V(mx + k1, y + 3, mz - k1), 0.035); L.pipe(steel, V(mx + k0, y, mz + k0), V(mx - k1, y + 3, mz + k1), 0.035); L.pipe(steel, V(mx - k0, y, mz + k0), V(mx - k1, y + 3, mz - k1), 0.035); L.pipe(steel, V(mx + k0, y, mz - k0), V(mx + k1, y + 3, mz + k1), 0.035); }
    L.solid(mx, 4, mz, 2.6, 8, 2.6, { surf: 1 }); for (const [y, a] of [[17, 0.4], [20, 2.2], [14.5, 4.0]]) { const d = L.mesh(new THREE.SphereGeometry(1.0, 20, 10, 0, Math.PI * 2, 0, 0.9), T.mat('paint', { color: 0xc8ccd0, side: THREE.DoubleSide }), mx + Math.sin(a) * 0.9, y, mz + Math.cos(a) * 0.9); d.rotation.set(Math.PI / 2, 0, -a, 'ZYX'); d.lookAt(mx + Math.sin(a) * 9, y + 2, mz + Math.cos(a) * 9); d.rotateX(-Math.PI / 2); }
    const beacon = L.light(mx, 24.6, mz, RED, 220, 30, { pulse: 3.2, prio: 0.5 }); const bGlow = L.glow(mx, 24.6, mz, RED, 6); L.box(T.emissive(RED, 10), mx, 24.4, mz, 0.2, 0.3, 0.2, { collide: false, shadow: false });
    L.box(steel, mx + 2.6, 1.0, mz + 1.5, 0.9, 2.0, 0.5, { surf: 1 }); const brkLed = L.mesh(new THREE.BoxGeometry(0.5, 0.08, 0.04), T.emissive(0x30ff80, 6), mx + 2.6, 1.6, mz + 1.78, { shadow: false }); L.sign('UPLINK\nMAIN BREAKER', mx + 2.6, 1.15, mz + 1.77, 0.7, 0.45, { bg: '#d6a914', fg: '#111' });
    // generator shed, fuel, lights
    L.box(T.mat('corrugated', { color: 0x59605c }), 18, 1.7, -36, 6, 3.4, 4.5, { surf: 1 }); L.box(dark, 18, 3.5, -36, 6.4, 0.2, 4.9, { collide: false }); L.box(rust, 13.8, 0.9, -36.5, 1.6, 1.8, 2.4, { surf: 1 }); barrel(L, 22.2, 0, -34, 0x8f3324); barrel(L, 22.9, 0, -34.8, 0x8f3324); barrel(L, 22.5, 0, -35.9, 0xb3852e);
    crate(L, 6, 0, -40, 1.3, 0.2); crate(L, 7.6, 0, -39.6, 1.1, 0.6); crate(L, -6, 0, -31, 1.2, 0.3); crate(L, -24, 0, -41, 1.3, 0.1); crate(L, -25.4, 0, -40.4, 1.0, 0.5); container(L, 30, 0, -38, 0, cols.grey); container(L, -31, 0, -34, 0, cols.red); crate(L, 27, 0, -29.5, 1.2, 0.2);
    lampPost(L, -6, -44, 6.5, COOL, 140, 22, 0.2, 1); lampPost(L, 10, -29, 6.5, COOL, 140, 22, -0.5, -1); lampPost(L, -28, -29, 6.5, COOL, 140, 22, 1, -0.4); lampPost(L, 27, -44, 6.5, COOL, 140, 22, -1, 1);
    // ---- zone D: bunker + cliff ----
    wall(L, conc, -22, -46.75, 22, -46.75, 0, 9, 1.5, [{ a: 19.8, b: 24.2, y0: 0, y1: 3.3 }]); L.box(steel, 0, 3.45, -46.1, 5.2, 0.3, 0.4, { collide: false });
    const bunkerDoor = L.door(0, 0, -46.7, 4.5, 3.3, { locked: true, color: 0x767e84, range: 5 }); hazard(L, 0, 0, -45.3, 6, 0.6); L.sign('MERIDIAN\nFREIGHT ACCESS 1', 0, 4.6, -45.95, 4.4, 1.2, { bg: '#0d1418', fg: '#bfe6dd', glow: 0.5 });
    const warn1 = L.light(-3.4, 3.9, -45.6, RED, 60, 12, { on: false, pulse: 6 }), warn2 = L.light(3.4, 3.9, -45.6, RED, 60, 12, { on: false, pulse: 6 }); const wm = T.emissive(0x441008, 1); const wl1 = L.mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 12), wm, -3.4, 3.9, -45.85, { shadow: false }), wl2 = L.mesh(wl1.geometry, wm, 3.4, 3.9, -45.85, { shadow: false });
    L.slab(conc, -7.2, 0, -60.5, 0.4, 5.4, 13); L.slab(conc, 6.8, 0, -60.5, 0.4, 5.4, 13); L.slab(conc, -7.2, 0, -60.9, 14.4, 5.4, 0.4); L.slab(conc, -7.4, 5.2, -61, 14.8, 0.5, 14); L.slab(steel, -7, 0.0, -60.5, 14, 0.03, 13, { collide: false, surf: 1 });
    L.lamp(0, 5.15, -51, COOL, 120, 14, { w: 1.4, d: 0.3 }); L.lamp(0, 5.15, -57, 0xff8a4a, 90, 12, { w: 1.4, d: 0.3 });
    L.box(steel, 0, 0.06, -57, 4.4, 0.12, 4.4, { surf: 1 }); for (const [dx, dz] of [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]]) L.box(steel, dx, 2.5, -57 + dz, 0.14, 5, 0.14); hazard(L, 0, 0.13, -54.6, 4.4, 0.5); L.box(dark, 0, 2.2, -59.4, 4.4, 4.4, 0.15, { collide: false });
    for (const x of [-5.5, 5.5]) { crate(L, x, 0, -50, 1.2, 0.1); crate(L, x * 0.98, 0, -58.5, 1.3, 0.3); } L.pipe(rust, V(-6.7, 4.4, -47.5), V(-6.7, 4.4, -60.4), 0.14); L.pipe(rust, V(-6.7, 3.9, -47.5), V(-6.7, 3.9, -60.4), 0.08); L.pipe(rust, V(6.5, 4.5, -47.5), V(6.5, 4.5, -60.4), 0.11);
    // cliff and the station above
    L.box(rock, 0, 26, -80, 150, 52, 36, { ry: 0.02 }); L.box(rock, -52, 18, -62, 40, 44, 34, { ry: 0.35 }); L.box(rock, 54, 20, -60, 40, 48, 34, { ry: -0.3 }); L.box(rock, -26, 30, -66, 22, 44, 14, { ry: -0.2, collide: false }); L.box(rock, 30, 33, -67, 26, 40, 12, { ry: 0.25, collide: false }); L.box(rock, 0, 14, -64.5, 46, 20, 6, { collide: false });
    L.box(concD, 4, 56, -78, 44, 10, 16, { collide: false }); L.box(concD, -10, 64, -80, 14, 8, 10, { collide: false }); L.box(concD, 22, 50, -70, 10, 5, 8, { collide: false });
    const win = T.emissive(0xffd9a0, 3.2), winT = T.emissive(TEAL, 3); for (let i = 0; i < 9; i++) L.box(i % 4 === 1 ? winT : win, -14 + i * 4.3, 56.5 + (i % 2) * 2.2, -69.9, 2.6, 0.7, 0.1, { collide: false, shadow: false }); for (let i = 0; i < 3; i++) L.box(win, -14 + i * 4, 65, -74.9, 2.4, 0.6, 0.1, { collide: false, shadow: false });
    L.glow(-10, 71, -80, RED, 9); L.glow(24, 62, -74, RED, 7); L.pipe(dark, V(-10, 68, -80), V(-10, 80, -80), 0.15); L.glow(-10, 80, -80, RED, 8);
    // ---- interactives ----
    const st = { card: false, gate: false, uplink: false, alarmT: 0, loops: 3, sawCam: false };
    game.gadgetText = 'LOOP ×3  [F]';
    const cardMesh = L.mesh(new THREE.BoxGeometry(0.09, 0.006, 0.055), T.emissive(TEAL, 2.5), 0, 0, 0, { shadow: false }); L.glow(0, 0.05, 0, TEAL, 0.7, { parent: cardMesh, opacity: 0.5 });
    L.pickup('keycard', 25.9, 0.9, -14.3, 1, cardMesh);
    const note = (x, y, z, who, text) => { const m = L.mesh(new THREE.BoxGeometry(0.2, 0.012, 0.28), new THREE.MeshStandardMaterial({ color: 0xe8e0c8, roughness: 0.8, emissive: 0xffc060, emissiveIntensity: 0.5 }), 0, 0, 0, { shadow: false }); L.glow(0, 0.05, 0, 0xffc060, 0.8, { parent: m, opacity: 0.4 }); const p = L.pickup('note', x, y, z, 1, m); p.who = who; p.text = text; };
    note(-27.5, 0.25, 15, 'MANIFEST', '“Crates 40–55: optical amplifiers. Do NOT log arrival. Per C.V., these arrived last March.” Someone has corrected the date by hand. Twice.');
    note(16.3, 2.1, -16.6, 'SHIFT LOG', '“Night crew asked again why a repair depot needs a clean room sixty metres down. Told them what I was told: it keeps better time down there.”');
    note(20.5, 0.25, -41.5, 'POSTCARD', '“Dad — they pay double for nights but nobody will say what the Clock is for. Mast guy says it doesn’t tell time, it tells time what to say. Home Friday.”');
    const alarm = (pos) => { if (st.alarmT > 0) return; st.alarmT = 12; game.audio.alarmHit(); game.hud.toast('ALARM RAISED'); for (const n of L.npcs) if (n.alive && n.pos.distanceTo(pos) < 60) n.alertTo(game.player.pos, true); };
    const cams = [secCam(L, game, 2.7, 3.3, -24.7, Math.PI, { sweep: 0.75, range: 17, onSpot: (c) => alarm(c.pos) }), secCam(L, game, -5.2, 4.6, -45.6, Math.PI + 0.3, { sweep: 0.6, range: 16, onSpot: (c) => alarm(c.pos) }), secCam(L, game, 13.6, 2.85, -3.6, 2.3, { sweep: 0.6, range: 14, onSpot: (c) => alarm(c.pos) })];
    const gateUse = L.use(2.9, 1.3, -24.4, 2.6, 'Gate reader — needs a pass card', () => { if (!st.card) { game.audio.beep(300, 0.2); game.say('SWITCHBOARD', 'It wants a card. Shift office, east side — the lit windows.'); return; } st.gate = true; gateUse.on = false; L.setDoorLocked(gate, false); game.audio.beep(1400, 0.12); game.complete('gate'); game.objective('uplink', 'Cut the uplink at the comms mast', V(mx + 2.6, 1.4, mz + 1.6));
      game.say('SWITCHBOARD', 'You’re in the compound. The mast is their link to the world’s reference clocks. Pull the main breaker.'); });
    L.box(steel, 2.9, 1.2, -24.75, 0.25, 0.4, 0.12, { collide: false }); L.mesh(new THREE.BoxGeometry(0.12, 0.04, 0.02), T.emissive(RED, 5), 2.9, 1.32, -24.67, { shadow: false });
    const brk = L.use(mx + 2.6, 1.3, mz + 2.0, 2.4, 'Hold to pull the uplink breaker', () => { st.uplink = true; brk.on = false; brkLed.material = T.emissive(RED, 6); beacon.on = false; bGlow.visible = false; game.audio.stone(V(mx, 2, mz), 0.6); game.fx.explosion(V(mx + 2.6, 1.9, mz + 1.6), 0.15); game.complete('uplink');
      game.say('SWITCHBOARD', 'Uplink’s dark. Now the Clock has to sync over the hard line — from inside.'); game.after(3.5, () => { game.say('SWITCHBOARD', 'And they’ve noticed. Freight door is cycling — company coming out. That’s your way in.'); warn1.on = warn2.on = true; wl1.material = wl2.material = T.emissive(RED, 8); L.setDoorLocked(bunkerDoor, false); bunkerDoor.forceOpen = true; game.audio.alarmHit();
        for (const [x, z] of [[-1.5, -52], [1.5, -54]]) { const n = new NPC(game, L, { pos: V(x, 0, z), yaw: Math.PI, outfit: 'guard', hp: 110 }); n.alertTo(V(mx, 0, mz + 6), false); n.state = 'suspicious'; n.wait = 0.2; n.alert = 0.7; }
        game.objective('lift', 'Reach the freight lift', V(0, 1.2, -57)); game.after(9, () => { bunkerDoor.forceOpen = false; bunkerDoor.auto = true; }); }); }, { hold: 1.6 });
    L.trigger(0, 1.5, -57, 4, 3, 4, () => { if (!st.uplink) return; game.cine = true; game.player.frozen = true; game.hud.letterbox(true); game.say('SWITCHBOARD', 'Freight lift. Sixty metres straight down to the Listening Floor. Lantern — under the rock I may lose you. If I sound wrong, trust the analog channel.', 7);
      game.audio.door(V(0, 0, -57)); game.after(6.5, () => game.hud.setFade(true)); game.after(8, () => { game.hud.letterbox(false); game.finishLevel('The quay is behind you. Sixty metres of rock above, one clock below — and ' + clock(game) + ' on it.'); }); }, { once: false });
    // searchlight on the watchtower
    const sl = L.light(8, 8.2, -28.5, 0xe8f4ff, 1400, 70, { dir: V(0, -0.5, 1), angle: 0.16, penumbra: 0.4, moving: true, prio: 4 }); const slShaft = L.shaft(8, 8.2, -28.5, 0.25, 4.2, 30, 0xdcecff, 0.22, { dir: V(0, -0.5, 1) }); const slGlow = L.glow(8, 8.2, -28.5, 0xe8f4ff, 4.5); let slMeter = 0; const _d = V(0, 0, 0), _y = V(0, -1, 0);
    L.onUpdate((dt, t) => { const a = Math.PI + Math.sin(t * 0.23) * 1.25; sl.dir.set(Math.sin(a) * 0.9, -0.42, -Math.cos(a) * 0.9).normalize(); slShaft.quaternion.setFromUnitVectors(_y, sl.dir);
      const p = game.player; _d.copy(p.eye).sub(sl.pos); const dist = _d.length(); _d.multiplyScalar(1 / dist); const lit = dist < 42 && _d.dot(sl.dir) > 0.988 && L.los(sl.pos, p.eye) && !p.hidden;
      slMeter = Math.max(0, Math.min(1, slMeter + (lit ? dt * (p.crouching ? 0.9 : 1.6) : -dt * 0.6))); if (slMeter >= 1) { slMeter = 0; alarm(p.pos); game.say('SWITCHBOARD', 'Searchlight has you. Move!'); }
      if (st.alarmT > 0) st.alarmT -= dt; });
    // ---- guards ----
    const R = (...pts) => pts.map(([x, z, w]) => ({ x, y: 0, z, w }));
    const guards = [
      { pos: V(-8, 0, 28), route: R([-8, 28, 2], [-8, 3, 2.5], [-17, 3, 1], [-17, 28, 2]) }, { pos: V(16.5, 0, 9), yaw: 1.2, route: null },
      { pos: V(9, 0, 2), route: R([9, 2, 2], [9, -22, 2], [-6, -22, 3], [-6, 2, 1.5]) }, { pos: V(22, 0, -9), yaw: -1.4, route: R([22, -9, 5], [27, -7, 4], [18, -15, 4]) },
      { pos: V(-22, 0, -12), route: R([-24, -8, 3], [-24, -20, 3], [-34, -20, 2], [-34, -8, 2]) }, { pos: V(0, 0, -29), yaw: Math.PI, route: null },
      { pos: V(-8, 0, -38), route: R([-8, -40, 3], [-20, -42, 2], [-22, -31, 3], [-8, -31, 2]) }, { pos: V(14, 0, -42), route: R([14, -42, 3], [26, -42, 2], [26, -31, 3], [12, -31, 2]) },
    ];
    for (const gd of guards) new NPC(game, L, { ...gd, outfit: 'guard', hp: 100 });
    // ---- story flow ----
    return {
      probe: V(0, 2.2, 12),
      nav() { L.navGrid(-36, -44, 36, 28, 0, 4.5); for (const [x, z] of [[0, -47], [0, -50], [-2, -53], [2, -53], [0, -56], [16.5, -11], [20, -11], [24, -9], [0, -27], [0, -23], [15.2, -11]]) L.navNode(x, 0, z); },
      post() { game.fx.enableRain(2600, 34, 18); },
      start(cp) { const a = game.arsenal; a.give('pistol'); game.objective('office', 'Find a gate pass in the shift office', V(22, 1.2, -11)); game.objective('gate', 'Open the compound gate'); game.objectives[1].hidden = true;
        L.checkpoint(4, 0, -1, 0, 5); L.checkpoint(0, 0, -29, 0, 3.5);
        if (cp >= 1) { st.card = cp >= 2 || st.card; } if (cp >= 2) { st.card = true; st.gate = true; gateUse.on = false; L.setDoorLocked(gate, false); L.pickups.forEach((p) => { if (p.type === 'keycard') { p.on = false; p.mesh.visible = false; } }); game.complete('office'); game.objectives[1].hidden = false; game.complete('gate'); game.objective('uplink', 'Cut the uplink at the comms mast', V(mx + 2.6, 1.4, mz + 1.6)); for (let i = 0; i < 5; i++) { const n = L.npcs[i]; n.alive = false; n.state = 'dead'; n.root.visible = false; } }
        game.audio.loop('rain', { kind: 'noise', type: 'highpass', f: 2600 }); game.audio.loop('sea', { kind: 'noise', type: 'lowpass', f: 320 }); },
      begin(first) { game.audio.setLoop('rain', 0.11); game.audio.setLoop('sea', 0.16); if (first) { game.after(2.5, () => { game.say('SWITCHBOARD', 'Lantern, you’re on the quay. Four trunk lines come ashore under your feet, and a lot of men are paid not to wonder why.'); game.say('SWITCHBOARD', 'Shift office first — east side, lit windows. The compound gate wants a pass card.'); game.say('SWITCHBOARD', 'Mind the searchlight. And if a camera bothers you, loop it with the wrist unit — F — or put a quiet round through it.'); }); } },
      gadget() { if (st.loops <= 0) { game.audio.beep(300, 0.15); return; } const cam = g.camera; const dir = V(0, 0, 0); cam.getWorldDirection(dir); let best = null, bs = 0.985; for (const c of cams) { if (c.dead || c.loop > 0) continue; const d = c.pos.clone().sub(cam.position); const dist = d.length(); if (dist > 34) continue; const dot = d.multiplyScalar(1 / dist).dot(dir); if (dot > bs && L.los(cam.position, c.pos)) { bs = dot; best = c; } }
        if (!best) { game.audio.beep(420, 0.1); game.hud.toast('NO CAMERA IN SIGHT'); return; } best.loop = 40; st.loops--; game.gadgetText = `LOOP ×${st.loops}  [F]`; game.audio.beep(1500, 0.08); game.audio.beep(1900, 0.1); game.hud.toast('FEED LOOPED · 40 s'); },
      onPickup(p) { if (p.type === 'keycard') { st.card = true; game.complete('office'); game.objectives[1].hidden = false; game.markerPos = V(2.9, 1.3, -24.4); game.say('SWITCHBOARD', 'That’s the pass. Gate’s north of you — reader on the right-hand post. There’s a camera watching it.'); } },
      update(dt) { const p = game.player; game.audio.setLoop('rain', p.pos.z < -47 || (p.pos.x > 14 && p.pos.x < 30 && p.pos.z < -4 && p.pos.z > -18) ? 0.04 : 0.11); },
      benchPath: [[0, 2, 36], [-6, 3, 24], [-2, 5, 10], [10, 3, -2], [16, 2.2, -11], [6, 4, -22], [0, 3, -30], [-10, 6, -38], [0, 3, -43], [0, 2, -52]],
    };
  },
};
function clock(game) { const left = Math.max(0, 79 - game.stats.t / 60); return `${Math.floor(left)} minutes`; }
