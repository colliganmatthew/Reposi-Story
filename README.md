# Thornwick Village

A 2D top-down medieval RPG portfolio website built with the Tiny Swords asset pack.

## Project Structure

```
thornwick/
├── index.html              # Entry point — loads src/main.js as an ES module
├── style.css               # Global reset + canvas pixel-art rendering rules
├── README.md
│
├── assets/                 # ← Copy your Tiny Swords files here
│   ├── tileset/
│   │   └── Tilemap_color1.png
│   └── units/
│       └── blue-pawn/
│           ├── Pawn_Idle.png
│           └── Pawn_Run.png
│
└── src/                    # All game logic — one responsibility per file
    ├── main.js             # Entry point: boots Game, handles top-level errors
    ├── config.js           # Every magic number lives here (tile size, speed, etc.)
    ├── assets.js           # Asset manifest (key → path) + loadAssets() loader
    ├── TileMap.js          # Map layout logic + tile sprite-sheet source rects
    ├── InputHandler.js     # Keyboard state → direction vector
    ├── Player.js           # Player position, movement, animation state
    ├── Camera.js           # Lerp-follow camera with world-bounds clamping
    ├── Renderer.js         # Canvas drawing — the only file that touches ctx
    └── Game.js             # Wires all systems, owns the rAF loop
```

## Setup

### 1. Copy your assets

From your **Tiny Swords (Free Pack)** folder, copy:

| From (in the pack)                              | To (in this project)                        |
|-------------------------------------------------|---------------------------------------------|
| `Terrain/Tileset/Tilemap_color1.png`            | `assets/tileset/Tilemap_color1.png`         |
| `Units/Blue Units/Pawn/Pawn_Idle.png`           | `assets/units/blue-pawn/Pawn_Idle.png`      |
| `Units/Blue Units/Pawn/Pawn_Run.png`            | `assets/units/blue-pawn/Pawn_Run.png`       |

### 2. Serve locally

ES modules **cannot** be opened as `file://` URLs — the browser blocks them.
You need a local HTTP server. The easiest options:

**VS Code Live Server** (recommended)
Install the [Live Server extension](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer),
right-click `index.html` → *Open with Live Server*.

**Node (one-liner, no install)**
```bash
npx serve .
```

**Python**
```bash
python -m http.server 8080
```

Then open `http://localhost:<port>` in your browser.

### 3. Controls

| Key         | Action |
|-------------|--------|
| WASD        | Move   |
| Arrow keys  | Move   |

---

## Architecture

Each source file has a single responsibility. When adding a new feature,
the question is always "which file owns this?" — the answer should be unambiguous.

| File            | Owns                                         | Knows about      |
|-----------------|----------------------------------------------|------------------|
| `config.js`     | All constants                                | Nothing          |
| `assets.js`     | File paths, image loading                    | Nothing          |
| `TileMap.js`    | Map layout, tile→spritesheet coordinates     | Nothing          |
| `InputHandler`  | Keyboard events → direction vector           | Nothing          |
| `Player.js`     | Position, velocity, animation frame          | config, derived  |
| `Camera.js`     | Viewport position, worldToScreen()           | config, derived  |
| `Renderer.js`   | Canvas drawing                               | All of the above |
| `Game.js`       | System wiring, rAF loop                      | All modules      |
| `main.js`       | Boot, top-level error handling               | Game             |

## Deploying

This project is plain HTML/CSS/JS with no build step.
To deploy, copy the entire folder to any static host (GitHub Pages, Netlify, etc.).
Assets travel with it — no CDN dependencies.

If your host serves from a subdirectory (e.g. `yoursite.com/thornwick/`),
all asset paths in `src/assets.js` are relative to `index.html` so they
will resolve correctly without any changes.
