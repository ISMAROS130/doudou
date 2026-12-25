# DOUDOU 🧸🇫🇷

A first-person shooter set in a Paris street, below the Eiffel Tower. Adorable teddy bears fall from the sky and waddle towards you. Don't let them get close.

The whole game is **one HTML file of about 100 KB**: 3D street, physics, sounds, menus, two languages. No engine, no network request.

**[Play it in your browser](https://isma.click/doudou)** or open [`dist/index.html`](dist/index.html), which also works offline.

![The menu: DOUDOU in light bulbs in front of the Eiffel Tower](docs/menu.jpg)

![The riot police bear, sewn together from a dozen teddy bears](docs/boss.jpg)

![A bear bursting into stuffing, in slow motion](docs/stuffing.jpg)

## What is written in Blood

About a third of the code, the part that decides what happens. [Blood](https://github.com/anomalyco/blood) is compiled to a WebAssembly module with no imports.

| Part | Language | Lines |
| --- | --- | --- |
| Simulation at 120 Hz, waves, collisions, shooting, path finding, giant, ragdolls | Blood | 1,424 |
| Rendering, animation, street and bear models, sounds, input, interface | JavaScript, with GLSL shaders | 3,033 |

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move | WASD, or ZQSD on a French keyboard |
| Look, fire, aim | Mouse, left button, right button |
| Run, jump, reload | Shift, Space, R |
| Pause | Esc or P |

On a phone, the left thumb walks and every other finger turns the camera, even while it holds the fire button.

## How it plays

- **Endless waves.** 4 bears in the first, 13 in the fourth, 40 in the tenth, with up to 24 on screen. They get faster, tougher and hit harder.
- **Cute until they are close.** Bears stay friendly until they are a few metres away. Then their fur darkens and they charge.
- **The giant.** Every third wave, 12 to 16 bears climb onto each other and become one human-sized bear in French riot police gear. Your bullets tear bears off it.
- **Ragdolls and stuffing.** Each fallen bear is a body of ten bones and nine joints that flies, bounces and slides, in a slow motion driven by a damped spring.

## Fitting it in 100 KB

- Buildings, shops, cars, trees and the Eiffel Tower are computed when the game starts. So are the cobblestones, the other surfaces and every sound.
- Only two files come from elsewhere: a rifle, reduced to the triangles that can be seen, and a photograph of the sky.
- `tools/squeeze.mjs` is a small context-mixing compressor, about 18% denser than Deflate on this game. Its decoder travels in the page.

## Build

You need Blood 0.0.20 in `~/.blood/bin`, wasm-ld and Node.js 22, on macOS or Linux.

```sh
npm ci
npm run build
```

The result is `dist/index.html`. `npm test` builds the game and plays it. The browser tests need Google Chrome.

## Where things are

| File | Role |
| --- | --- |
| `src/main.blood` | Simulation, waves, collisions, shooting, navigation, attacks |
| `src/giant.blood` | The giant: gathering, fight, torn-off bears, fall |
| `src/ragdoll.blood` | Bodies: joints with limits, friction, impacts, sleep |
| `web/render.js` | Materials, shadows, haze, wet reflections |
| `web/site.js`, `web/terrace.js` | The street and the café furniture |
| `web/bears.js`, `web/crs.js`, `web/stuffing.js` | Bears, riot gear, stuffing |
| `web/models.js`, `web/gloves.js`, `web/draw.js` | Rifle, hands, weapon animation |
| `web/play.js`, `web/lang.js`, `web/title.js` | Input, slow motion, interface, texts, menu |
| `web/synth.js`, `web/sound.js` | Sounds, computed one sample at a time, and their mix |
| `pack.mjs`, `tools/` | Assembly of the single file, compression, asset preparation |

## Credits and licence

Made by [@ISM4ROS](https://x.com/ISM4ROS). The code is under the [MIT licence](LICENSE).

The two external assets are CC0:

- [Assault Rifle, Arctic Station FPS Kit](https://3dassets.dev/assets/arctic-station-fps-kit-assault-rifle-23a5401c) from 3dassets.dev, whose catalogue mentions AI-assisted creation
- [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06) by Greg Zaal, from Poly Haven
