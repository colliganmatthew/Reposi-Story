/**
 * Game.js
 *
 * Wires all systems together and owns the requestAnimationFrame loop.
 * This is the only file that knows all other modules exist.
 *
 * System instantiation order:
 *   TileMap → World → CollisionMap → NPCManager → DialogueController
 *   → InputHandler → Player → Camera → Renderer
 *
 * Update order each frame:
 *   1. Read input
 *   2. Handle interact keypress (dialogue advance or trigger)
 *   3. Update player (movement blocked if dialogue is active)
 *   4. Update NPCs
 *   5. Update camera
 *   6. Draw
 *   7. Flush just-pressed keys
 */

import { CONFIG, DERIVED }                    from './config.js';
import { ASSET_MANIFEST, loadAssets }         from './assets.js';
import { TileMap }                            from './TileMap.js';
import { World, createWorld }                 from './World.js';
import { CollisionMap }                       from './CollisionMap.js';
import { NPCManager, createNPCManager }       from './NPCManager.js';
import { DialogueController }                 from './DialogueController.js';
import { InputHandler }                       from './InputHandler.js';
import { Player }                             from './Player.js';
import { Camera }                             from './Camera.js';
import { Renderer }                           from './Renderer.js';

const MAX_DT         = 100;
const INTERACT_KEY   = ' '; // Space bar

export class Game {
  constructor(canvas) {
    this._canvas = canvas;

    this._tileMap      = new TileMap(CONFIG.MAP_COLS, CONFIG.MAP_ROWS);
    this._world        = createWorld();
    this._collisionMap = new CollisionMap(this._world, CONFIG.MAP_COLS, CONFIG.MAP_ROWS);
    this._npcManager   = createNPCManager(DERIVED);
    this._dialogue     = new DialogueController();
    this._input        = new InputHandler();
    this._player       = new Player(CONFIG, DERIVED, this._collisionMap);
    this._camera       = new Camera(CONFIG, DERIVED);
    this._renderer     = new Renderer(canvas, CONFIG, DERIVED);

    this._images   = null;
    this._lastTime = null;
    this._rafId    = null;

    this._tick = this._tick.bind(this);

    this._onResize = () => this._renderer.resize(window.innerWidth, window.innerHeight);
    window.addEventListener('resize', this._onResize);
    this._onResize();
  }

  async start() {
    this._images = await loadAssets(ASSET_MANIFEST);
    this._rafId  = requestAnimationFrame(this._tick);
  }

  stop() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    window.removeEventListener('resize', this._onResize);
    this._input.destroy();
  }

  _tick(timestamp) {
    this._rafId = requestAnimationFrame(this._tick);

    const dt = this._lastTime === null
      ? 0
      : Math.min(timestamp - this._lastTime, MAX_DT);
    this._lastTime = timestamp;

    // ── Input ─────────────────────────────────────────────────────────────
    const dir            = this._input.getDirection();
    const interactPressed = this._input.wasJustPressed(INTERACT_KEY);

    // ── Interact / dialogue logic ─────────────────────────────────────────
    if (interactPressed) {
      if (this._dialogue.isActive) {
        // Advance to the next dialogue line (DialogueController calls
        // npcManager.endInteraction() via the onComplete callback when done).
        this._dialogue.advance();
      } else {
        // Try to start a conversation with a nearby NPC
        const nearby = this._npcManager.getNearbyNPC(this._player.x, this._player.y);
        if (nearby) {
          this._npcManager.beginInteraction(nearby, this._player.x);
          this._dialogue.begin(
            nearby.dialogue,
            () => this._npcManager.endInteraction()
          );
        }
      }
    }

    // ── Update player ─────────────────────────────────────────────────────
    // Block player movement while dialogue is open — pass zero direction.
    const playerDir = this._dialogue.isActive ? { x: 0, y: 0 } : dir;
    this._player.update(dt, playerDir);

    // ── Update NPCs ───────────────────────────────────────────────────────
    this._npcManager.update(dt);

    // ── Update camera ─────────────────────────────────────────────────────
    this._camera.update(this._player.x, this._player.y, this._canvas.width, this._canvas.height);

    // ── Find nearby NPC for prompt (only when dialogue not active) ────────
    const nearbyNPC = this._dialogue.isActive
      ? null
      : this._npcManager.getNearbyNPC(this._player.x, this._player.y);

    // ── Draw ──────────────────────────────────────────────────────────────
    this._renderer.drawFrame(
      this._tileMap,
      this._world,
      this._npcManager,
      this._dialogue,
      this._images,
      this._player,
      this._camera,
      nearbyNPC
    );

    // ── Flush single-fire key presses ─────────────────────────────────────
    // Must happen AFTER all systems have queried wasJustPressed() this frame.
    this._input.flushJustPressed();
  }
}
