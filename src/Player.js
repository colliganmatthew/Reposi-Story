/**
 * Player.js
 *
 * Owns all player state:
 *   - World-space position (x, y) in pixels, represents the player's feet.
 *   - Facing direction (1 = right, -1 = left) for sprite flipping.
 *   - Movement flag for idle/run animation switching.
 *   - Animation frame counter.
 *
 * update(dt, dir) is the single mutation point — everything else is read-only.
 *
 * Has no knowledge of:
 *   - The canvas or rendering
 *   - Keyboard / input devices (receives a pre-computed direction vector)
 *   - Other game entities
 */

export class Player {
  /**
   * @param {import('./config.js').CONFIG}  config
   * @param {import('./config.js').DERIVED} derived
   */
  constructor(config, derived) {
    this._cfg = config;
    this._drv = derived;

    const ts = derived.TILE_SIZE;

    // Spawn at the centre of the map (world-space pixels).
    // (x, y) is the player's "feet" anchor point used for depth sorting later.
    this.x = (config.MAP_COLS / 2) * ts;
    this.y = (config.MAP_ROWS / 2) * ts;

    /** 1 = facing right, -1 = facing left. Used by Renderer to flip sprite. */
    this.facing = 1;

    /** True while movement keys are held. Switches idle ↔ run animation. */
    this.moving = false;

    // ── Animation state ──────────────────────────────────────────────────
    /** Index of the current animation frame (0-based). */
    this.animFrame = 0;

    /** Accumulated milliseconds toward the next frame advance. */
    this._animAccum = 0;

    /** Duration of each animation frame in ms, derived from PLAYER_ANIM_FPS. */
    this._frameDurMs = 1000 / config.PLAYER_ANIM_FPS;
  }

  /**
   * update(dt, dir)
   *
   * Advances player state by one game tick.
   *
   * @param {number} dt              - Delta time in milliseconds (capped by Game to ≤100ms)
   * @param {{ x: number, y: number }} dir - Raw direction from InputHandler ({ -1|0|1 } each axis)
   */
  update(dt, dir) {
    const moving = dir.x !== 0 || dir.y !== 0;
    this.moving  = moving;

    if (moving) {
      // ── Movement ──────────────────────────────────────────────────────
      // Normalise the direction vector so diagonal movement isn't ~41% faster
      // than cardinal movement (without normalisation, |{1,1}| = √2 ≈ 1.41).
      const len = Math.sqrt(dir.x * dir.x + dir.y * dir.y);
      const nx  = dir.x / len;
      const ny  = dir.y / len;

      // Convert speed from tiles/second → pixels/millisecond.
      const pxPerMs = (this._cfg.PLAYER_SPEED * this._drv.TILE_SIZE) / 1000;

      const newX = this.x + nx * pxPerMs * dt;
      const newY = this.y + ny * pxPerMs * dt;

      // ── World bounds clamping ─────────────────────────────────────────
      // Keep the player's feet within the inner grass area (clear of border tiles).
      // 1.5 tiles of margin means the player can't walk into the cliff edge.
      const ts  = this._drv.TILE_SIZE;
      const min = ts * 1.5;
      const maxX = this._drv.WORLD_W - ts * 1.5;
      const maxY = this._drv.WORLD_H - ts * 1.5;

      this.x = Math.max(min, Math.min(maxX, newX));
      this.y = Math.max(min, Math.min(maxY, newY));

      // Update facing only when actually moving horizontally.
      if (dir.x !== 0) this.facing = Math.sign(dir.x);
    }

    // ── Animation ────────────────────────────────────────────────────────
    // Accumulate time and advance the frame counter when enough time has passed.
    // Using a while loop (rather than if) handles the rare case where dt is
    // large enough to skip more than one frame in a single tick.
    this._animAccum += dt;
    const totalFrames = moving ? this._cfg.PLAYER_RUN_FRAMES : this._cfg.PLAYER_IDLE_FRAMES;

    while (this._animAccum >= this._frameDurMs) {
      this.animFrame   = (this.animFrame + 1) % totalFrames;
      this._animAccum -= this._frameDurMs;
    }
  }
}
