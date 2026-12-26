# Midnight Matinee

An original first-person double feature that runs in the browser (WebGL 2). No build step, no asset files: every texture, model, sound and piece of music is generated in code at load time.

- **Reel One — The Glass Hour.** A night-time spy shooter in two acts: stealth, silent takedowns, a camera-looping gadget, gunfights and a timed escape.
- **Reel Two — The Salt Crown.** A 1951 whip adventure in two acts: rope swings, a mirror puzzle, traps, and a first-person truck chase down a flooding canyon.

## Run it

Browsers will not load JavaScript modules from a double-clicked file, so serve the folder with any static web server:

```
python -m http.server 8765
```

Then open `http://localhost:8765`. The same files work unchanged on any static host (a `.nojekyll` file is included so GitHub Pages serves them as-is).

## Controls

Keyboard and mouse or a controller; the full list is on the in-game Controls screen.

| | Keyboard / mouse | Controller |
|---|---|---|
| Move / steer | W A S D | Left stick |
| Look | Mouse | Right stick |
| Fire / crack whip / throttle | Left click (W to drive) | RT |
| Aim / whip swing / brake | Right click (S to drive) | LT |
| Jump / handbrake | Space | A |
| Sprint, crouch | Shift, C | L3, B |
| Interact, reload | E, R | X |
| Melee / takedown, gadget | V, F | RB, LB |
| Pause | Esc / P | Start |

## Graphics

Settings has four presets (Low to Cinematic), a render-scale slider up to 150% and optional dynamic resolution. The lobby's **GPU Benchmark** flies through two levels and reports average and 1% low frame rates at the current resolution.

## Status

Checked so far only in headless Chrome with a software renderer: scripted playthroughs of each act, a collision soak test, and a render at the Cinematic preset. It has not yet been measured on real graphics hardware or play-tested by a person.

## Layout

- `index.html` — page, menus and HUD styles
- `src/engine/` — renderer and post-processing, procedural textures, world and collision, player, enemies, effects, audio, input, HUD
- `src/game/` — weapons, whip, truck, shared props and the four levels
- `vendor/` — three.js r170 and three-mesh-bvh 0.9.1 (both MIT; licences alongside)
