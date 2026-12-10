# Plants vs. Zombies (Vanilla JS Template)

A lightweight, dependency-free Plants vs. Zombies SPA built with plain HTML, CSS, and JavaScript.

## Run Locally

Open `index.html` directly in your browser, or start a static server:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Files

- `index.html` — Page layout, seed bank HUD, and canvas mount
- `styles.css` — Backyard UI styling
- `game.js` — Game configuration, state, and simulation loop
- `renderer.js` — 2D Canvas drawing for the lawn, plants, zombies, and projectiles
- `main.js` — DOM bindings, pointer/keyboard input, and `requestAnimationFrame` loop
