/**
 * Game.js
 *
 * Wires all systems together and owns the requestAnimationFrame loop.
 * This is the only file that knows all other modules exist.
 *
 * Responsibilities:
 *   - Instantiate every system in the correct order.
 *   - Handle window resize events.
 *   - Run the update → draw loop each frame.
 *   - Cap delta time to prevent physics explosions after tab switches.
 *
 * Does NOT contain any game logic — that lives in the individual systems.
 */

import { CONFIG, DERIVED }      from './config.js';
import { ASSET_MANIFEST, loadAssets } from './assets.js';
import { TileMap }              from './TileMap.js';
import { InputHandler }         from './InputHandler.js';
import { Player }               from './Player.js';
import { Camera }               from './Camera.js';
import { Renderer }             from './Renderer.js';

/** Maximum delta time (ms) passed to update functions. */
const MAX_DT = 100;

export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this._canvas = canvas;

    // Instantiate all systems.
    // Order matters only where one system depends on another at construction time.
    this._tileMap  = new TileMap(CONFIG.MAP_COLS, CONFIG.MAP_ROWS);
    this._input    = new InputHandler();
    this._player   = new Player(CONFIG, DERIVED);
    this._camera   = new Camera(CONFIG, DERIVED);
    this._renderer = new Renderer(canvas, CONFIG, DERIVED);

    this._images      = null;   // populated after loadAssets resolves
    this._lastTime    = null;   // timestamp of previous frame
    this._rafId       = null;   // requestAnimationFrame handle (for cancellation)

    // Bind the tick so it can be passed directly to rAF.
    this._tick = this._tick.bind(this);

    // Handle window resizes immediately and on every future resize.
    this._onResize = () => {
      this._renderer.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', this._onResize);
    this._onResize();
  }

  // ── Public API ──────────────────────────────────────────────────────────

  /**
   * start()
   *
   * Loads all assets then begins the game loop.
   * Returns a Promise so main.js can await it and handle errors.
   *
   * @returns {Promise<void>}
   */
  async start() {
    this._images = await loadAssets(ASSET_MANIFEST);
    this._rafId  = requestAnimationFrame(this._tick);
  }

  /**
   * stop()
   *
   * Cancels the game loop and cleans up event listeners.
   * Useful for future: pause screens, navigation away, tests.
   */
  stop() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    window.removeEventListener('resize', this._onResize);
    this._input.destroy();
  }

  // ── Private ─────────────────────────────────────────────────────────────

  /**
   * _tick(timestamp)
   *
   * Called by requestAnimationFrame each frame.
   * Computes dt, runs all update() calls, then draws.
   *
   * @param {DOMHighResTimeStamp} timestamp
   */
  _tick(timestamp) {
    // Schedule the next frame first so a thrown error doesn't freeze the loop.
    this._rafId = requestAnimationFrame(this._tick);

    // Delta time in milliseconds since the last frame.
    // Capped at MAX_DT to prevent large jumps when the tab is backgrounded
    // or the browser stalls (e.g. devtools open, battery saver mode).
    const dt = this._lastTime === null
      ? 0
      : Math.min(timestamp - this._lastTime, MAX_DT);
    this._lastTime = timestamp;

    // ── Update ────────────────────────────────────────────────────────────
    const dir = this._input.getDirection();
    this._player.update(dt, dir);
    this._camera.update(
      this._player.x,
      this._player.y,
      this._canvas.width,
      this._canvas.height
    );

    // ── Draw ──────────────────────────────────────────────────────────────
    this._renderer.drawFrame(
      this._tileMap,
      this._images,
      this._player,
      this._camera
    );
  }
}
