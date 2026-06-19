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
   * @param {import('./config.js').CONFIG}          config
   * @param {import('./config.js').DERIVED}         derived
   * @param {import('./CollisionMap.js').CollisionMap} collisionMap
   */
  constructor(config, derived, collisionMap) {
    this._cfg          = config;
    this._drv          = derived;
    this._collisionMap = collisionMap;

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

  // ── Private helpers ────────────────────────────────────────────────────

  /**
   * _canOccupy(worldX, worldY)
   *
   * Returns true if the player's collision point at (worldX, worldY)
   * does not overlap any solid tile.
   *
   * We test four points arranged as a small diamond around the player's
   * feet position. This gives body width without needing a full AABB sweep,
   * and feels natural for top-down movement.
   *
   * The radius is intentionally narrower than a full tile so the player
   * can navigate gaps between objects.
   *
   * @param {number} worldX
   * @param {number} worldY
   * @returns {boolean}
   */
  _canOccupy(worldX, worldY) {
    const ts     = this._drv.TILE_SIZE;
    const radius = ts * 0.3; // collision half-width in pixels

    // Four probe points around the feet centre
    const probes = [
      [worldX - radius, worldY],          // left
      [worldX + radius, worldY],          // right
      [worldX,          worldY - radius], // slightly above feet
      [worldX,          worldY + radius], // slightly below feet
    ];

    for (const [px, py] of probes) {
      const col = Math.floor(px / ts);
      const row = Math.floor(py / ts);
      if (this._collisionMap.isSolid(col, row)) return false;
    }
    return true;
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
      // Normalise the direction vector so diagonal movement isn't ~41% faster
      // than cardinal movement (without normalisation, |{1,1}| = sqrt(2) ~ 1.41).
      const len = Math.sqrt(dir.x * dir.x + dir.y * dir.y);
      const nx  = dir.x / len;
      const ny  = dir.y / len;

      // Convert speed from tiles/second to pixels/millisecond.
      const pxPerMs = (this._cfg.PLAYER_SPEED * this._drv.TILE_SIZE) / 1000;
      const dx = nx * pxPerMs * dt;
      const dy = ny * pxPerMs * dt;

      // ── Wall sliding ──────────────────────────────────────────────────
      // Try the full diagonal move first. If blocked, try each axis
      // independently. This lets the player slide along a wall rather
      // than stopping dead when only one axis is blocked.
      if (this._canOccupy(this.x + dx, this.y + dy)) {
        this.x += dx;
        this.y += dy;
      } else if (this._canOccupy(this.x + dx, this.y)) {
        this.x += dx;
      } else if (this._canOccupy(this.x, this.y + dy)) {
        this.y += dy;
      }
      // All three blocked: fully cornered, do not move.

      // ── World bounds clamping ─────────────────────────────────────────
      const ts   = this._drv.TILE_SIZE;
      const min  = ts * 1.5;
      const maxX = this._drv.WORLD_W - ts * 1.5;
      const maxY = this._drv.WORLD_H - ts * 1.5;

      this.x = Math.max(min, Math.min(maxX, this.x));
      this.y = Math.max(min, Math.min(maxY, this.y));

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
