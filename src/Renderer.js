/**
 * Renderer.js
 *
 * The only module that holds a CanvasRenderingContext2D reference.
 * drawFrame() reads game state and paints the screen — it never mutates state.
 *
 * Responsibilities:
 *   - Resize the canvas to fill the window.
 *   - Draw the tilemap (with frustum culling).
 *   - Draw the player sprite (with horizontal flip for left-facing).
 *
 * All tile source coordinates come from TileMap.getSourceRect() —
 * Renderer does not hardcode any sprite sheet positions.
 */

export class Renderer {
  /**
   * @param {HTMLCanvasElement}             canvas
   * @param {import('./config.js').CONFIG}  config
   * @param {import('./config.js').DERIVED} derived
   */
  constructor(canvas, config, derived) {
    this._canvas = canvas;
    this._ctx    = canvas.getContext('2d');
    this._cfg    = config;
    this._drv    = derived;

    // Pixel art must never be smoothed.
    // Applied here and re-applied after every resize() call,
    // because canvas resize resets all context state.
    this._ctx.imageSmoothingEnabled = false;
  }

  // ── Public API ──────────────────────────────────────────────────────────

  /**
   * resize(w, h)
   *
   * Sets the canvas resolution to (w, h) and re-applies rendering settings.
   * Call on construction and on every window 'resize' event.
   *
   * @param {number} w
   * @param {number} h
   */
  resize(w, h) {
    this._canvas.width  = w;
    this._canvas.height = h;
    // Canvas resize resets ALL context properties — must re-apply.
    this._ctx.imageSmoothingEnabled = false;
  }

  /**
   * drawFrame(tileMap, images, player, camera)
   *
   * Renders one complete frame. Call once per game loop tick, after all
   * update() calls have run.
   *
   * @param {import('./TileMap.js').TileMap}         tileMap
   * @param {Record<string, HTMLImageElement>}        images   - Loaded image cache from AssetLoader
   * @param {import('./Player.js').Player}            player
   * @param {import('./Camera.js').Camera}            camera
   */
  drawFrame(tileMap, images, player, camera) {
    const { _ctx: ctx, _cfg: cfg, _drv: drv } = this;
    const ts = drv.TILE_SIZE; // rendered tile size in screen pixels

    // ── Clear ────────────────────────────────────────────────────────────
    // clearRect rather than fillRect — the CSS background (#353D22) shows
    // through transparent tile-edge pixels to produce the cliff shadow effect.
    ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);

    // ── Tilemap ──────────────────────────────────────────────────────────
    const tilesetImg = images['tileset'];

    for (let r = 0; r < tileMap.rows; r++) {
      for (let c = 0; c < tileMap.cols; c++) {
        const tileType = tileMap.get(c, r);
        if (!tileType || !tilesetImg) continue;

        // World position → screen position
        const { sx, sy } = camera.worldToScreen(c * ts, r * ts);

        // Frustum cull: skip tiles entirely outside the viewport.
        // This avoids thousands of wasted drawImage calls on large maps.
        if (sx + ts < 0 || sy + ts < 0) continue;
        if (sx > this._canvas.width || sy > this._canvas.height) continue;

        // Get the source rectangle for this tile type from the sprite sheet.
        const rect = tileMap.getSourceRect(tileType);
        if (!rect) continue;
        const [srcX, srcY, srcW, srcH] = rect;

        ctx.drawImage(
          tilesetImg,
          srcX, srcY, srcW, srcH,   // source: slice from sprite sheet
          sx,   sy,   ts,   ts       // dest:   scaled tile on screen
        );
      }
    }

    // ── Player ───────────────────────────────────────────────────────────
    const spriteKey = player.moving ? 'pawn_run' : 'pawn_idle';
    const spriteImg = images[spriteKey];

    if (spriteImg) {
      const fw = cfg.PLAYER_FRAME_W;   // 192 — source frame width
      const fh = cfg.PLAYER_FRAME_H;   // 192 — source frame height

      // Render height in screen pixels. The sprite draws square (same w/h)
      // because the 192×192 source frame includes transparent padding —
      // the actual character only fills roughly the centre 60%.
      const renderSize = ts * cfg.PLAYER_RENDER_SCALE;

      // player.x / player.y is the feet anchor in world space.
      const { sx, sy } = camera.worldToScreen(player.x, player.y);

      ctx.save();

      if (player.facing === -1) {
        // Horizontal flip: translate to the draw centre, scale x by -1.
        // We then draw with the same positive offsets as the right-facing case.
        ctx.translate(sx, sy);
        ctx.scale(-1, 1);
        ctx.drawImage(
          spriteImg,
          player.animFrame * fw, 0,  fw, fh,   // source frame
          -renderSize / 2, -renderSize,          // dest: centred on feet (flipped)
          renderSize, renderSize
        );
      } else {
        ctx.drawImage(
          spriteImg,
          player.animFrame * fw, 0,  fw, fh,       // source frame
          sx - renderSize / 2, sy - renderSize,     // dest: centred on feet
          renderSize, renderSize
        );
      }

      ctx.restore();
    }
  }
}
