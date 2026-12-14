# SWARM.io

A single-player, procedural ocean survival game built with TypeScript, Vite, Three.js, WebGL2 and Web Audio. Use a desktop browser with hardware acceleration, a mouse and a keyboard.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm install
npm run dev
```

Open the URL Vite prints, normally http://localhost:5173/. Choose **Dive In** to start with five swimmers. Gather gold plankton and rare violet organisms. Avoid larger schools, strike smaller ones head-on and move out of a predator's red attack path.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Steer. Move to the center to gather the school. |
| Left click or Shift | Boost when the cursor ring fills |
| Hold right click | Compress and defend |
| Space | Split or regroup |
| 1 / 2 / 3 / 4 | Flow / Spear / Vortex / Eclipse |
| Esc | Pause or resume |
| M | Toggle audio |

Choose a mutation at 20, 50, 100, 250, 500 and 1,000 swimmers. Population is your health and caps at 1,200. The game saves your name, best population, graphics and sound settings in this browser.

## Static deployment

Run `npm run build` to type-check and create `dist/`. Serve that directory on any static host. Use `npm run preview` to test it locally. All assets ship with the build.

For development checks, open `/?test` on the dev server and dive in. In the console, `debugGame.grow(400)` skips to a larger school and `debugGame.ocean.predator.start(debugGame.ocean.player)` starts an encounter. These hooks are excluded from production.
