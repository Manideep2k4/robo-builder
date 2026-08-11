# RoboBuilder

A kid-friendly robotics learning website with a browser-based simulator.

This project is meant to teach children and beginners how robots sense, move,
make decisions, and need physics to work safely.

## Project structure
```
robot-sim/
  index.html        — landing page
  app.html           — the simulator itself (loads src/main.js)
  src/
    main.js          — composition root: wires everything together, main loop
    scene.js         — Three.js + Cannon-es world setup
    course.js         — maze walls + goal marker
    robot.js          — the swappable robot: build/teardown, sensor, physics
    task.js            — scorecard: timer, collisions, success/fail
    blocks.js          — Blockly custom blocks + toolbox
    parts.js            — component catalog (chassis/motor/wheels/sensor specs)
    storage.js           — save/load via localStorage + example gallery
    export-sheet.js       — real parts list + Arduino code generation
```

## Running it locally
This uses real ES modules (`import`/`export`), which browsers block from loading
over `file://` for security reasons. You need a local server:

```bash
cd robot-sim
python3 -m http.server 8000
# then open http://localhost:8000/index.html
```

(Any static server works — `npx serve`, VS Code's Live Server extension, etc.)

## Deploying it for real
This is a fully static site — no backend, no build step, no npm install needed.
Any static host works. Simplest options:

**GitHub Pages (free, easiest for a portfolio link)**
1. Push this folder to a GitHub repo
2. Repo Settings → Pages → Source: deploy from `main` branch, root folder
3. Your site is live at `https://<username>.github.io/<repo-name>/`

**Netlify / Vercel (also free, drag-and-drop)**
- Netlify: drag the `robot-sim` folder onto app.netlify.com/drop — live instantly
- Vercel: `vercel` CLI in this folder, or connect the GitHub repo

## Known simplifications (be upfront about these if you demo/pitch this)
- Sensor is a single/fanned raycast, not a real sound cone
- Wheel count (2 vs 4) is currently a cost/spec choice only — physics always
  uses a stable 4-point layout
- Arduino export is a correct skeleton, not wired-and-tested production code
- Parts prices are ballpark estimates, not a live supplier catalog
- Save/load is local to your browser only (localStorage) — not synced across
  devices; that's the reason a backend would get added later, not now

## Next steps if you keep building this
- Add a second maze layout
- Add loop/wait blocks to Blockly for richer programs
- Add real pricing via a parts API
- Add a backend (Stage 6-7 territory) for cross-device save + a public gallery
