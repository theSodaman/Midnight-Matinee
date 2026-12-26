// Keyboard / mouse / gamepad → actions.
const KEYMAP = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Space: 'jump', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyC: 'crouch', ControlLeft: 'crouch', KeyE: 'use', KeyR: 'reload', KeyF: 'gadget', KeyV: 'melee',
  Digit1: 'weapon1', Digit2: 'weapon2', Digit3: 'weapon3', KeyQ: 'nextWeapon', Escape: 'pause', KeyP: 'pause', Tab: 'objectives', KeyB: 'camera', KeyH: 'horn',
};
const PADMAP = { 0: 'jump', 1: 'crouch', 2: 'use', 3: 'nextWeapon', 4: 'gadget', 5: 'melee', 6: 'aim', 7: 'fire', 9: 'pause', 10: 'sprint', 11: 'melee', 12: 'camera', 8: 'objectives' };

export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.down = new Set(); this.just = new Set(); this.mx = 0; this.my = 0; this.locked = false; this.enabled = false; this.padDown = new Set();
    this.sens = 1; this.invertY = false; this.pad = null; this.lookX = 0; this.lookY = 0; this.moveX = 0; this.moveY = 0; this.throttle = 0; this.brake = 0; this.lastDevice = 'kbm'; this.dragLook = false;
    addEventListener('keydown', (e) => { const a = KEYMAP[e.code]; if (!a) return; if (this.enabled || a === 'pause') { if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); }
      if (!this.down.has(a)) this.just.add(a); this.down.add(a); this.lastDevice = 'kbm'; });
    addEventListener('keyup', (e) => { const a = KEYMAP[e.code]; if (a) this.down.delete(a); });
    addEventListener('blur', () => this.down.clear());
    canvas.addEventListener('mousedown', (e) => { if (!this.enabled) return; const a = e.button === 0 ? 'fire' : e.button === 2 ? 'aim' : null; if (a) { if (!this.down.has(a)) this.just.add(a); this.down.add(a); } if (!this.locked) this.lock(); this.lastDevice = 'kbm'; });
    addEventListener('mouseup', (e) => { const a = e.button === 0 ? 'fire' : e.button === 2 ? 'aim' : null; if (a) this.down.delete(a); });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => { if (!this.enabled) return; if (this.locked || (this.dragLook && e.buttons)) { this.mx += e.movementX || 0; this.my += e.movementY || 0; } });
    addEventListener('wheel', (e) => { if (this.enabled) this.just.add('nextWeapon'); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; if (!this.locked && this.enabled && this.onUnlock) this.onUnlock(); });
    document.addEventListener('pointerlockerror', () => { this.dragLook = true; });
  }
  lock() { try { const p = this.canvas.requestPointerLock && this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { this.dragLook = true; }); } catch (_) { this.dragLook = true; } }
  unlock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (_) {} }
  pressed(a) { return this.just.has(a); }
  held(a) { return this.down.has(a) || this.padDown.has(a); }
  // call once per frame before game logic
  poll(dt) {
    let mx = 0, my = 0;
    if (this.down.has('right')) mx += 1; if (this.down.has('left')) mx -= 1; if (this.down.has('forward')) my += 1; if (this.down.has('back')) my -= 1;
    let lx = this.mx * 0.0022 * this.sens, ly = this.my * 0.0022 * this.sens; this.mx = this.my = 0;
    let thr = this.down.has('forward') ? 1 : 0, brk = this.down.has('back') ? 1 : 0;
    let gp = null; try { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.connected && p.axes.length >= 4) { gp = p; break; } } catch (_) {}
    this.pad = gp;
    if (gp) {
      const dz = (v) => (Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86);
      const ax = dz(gp.axes[0]), ay = dz(gp.axes[1]), rx = dz(gp.axes[2]), ry = dz(gp.axes[3]);
      if (ax || ay) { mx += ax; my -= ay; this.lastDevice = 'pad'; }
      if (rx || ry) { lx += rx * Math.abs(rx) * 3.2 * dt * this.sens; ly += ry * Math.abs(ry) * 2.2 * dt * this.sens; this.lastDevice = 'pad'; }
      const b = (i) => gp.buttons[i] ? gp.buttons[i].value : 0;
      thr = Math.max(thr, b(7)); brk = Math.max(brk, b(6));
      for (const i in PADMAP) { const a = PADMAP[i], on = b(+i) > 0.45; if (on && !this.padDown.has(a)) { this.just.add(a); this.lastDevice = 'pad'; } if (on) this.padDown.add(a); else this.padDown.delete(a); }
    } else this.padDown.clear();
    const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    this.moveX = mx; this.moveY = my; this.lookX = lx; this.lookY = this.invertY ? -ly : ly; this.throttle = thr; this.brake = brk;
  }
  endFrame() { this.just.clear(); }
  rumble(strong, weak, ms) { try { const a = this.pad && this.pad.vibrationActuator; if (a && a.playEffect) a.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); } catch (_) {} }
}
