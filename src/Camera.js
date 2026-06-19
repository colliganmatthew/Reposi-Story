/**
 * Camera.js
 *
 * Tracks a world-space point (the player), smoothly lerps toward it,
 * and clamps the viewport so it never shows area outside the world.
 *
 * Exposes worldToScreen(wx, wy) → { sx, sy } for use by Renderer.
 * That conversion is the only public interface — nothing else needs
 * to know about the camera's internal position.
 */

export class Camera {
  /**
   * @param {import('./config.js').CONFIG}  config
   * @param {import('./config.js').DERIVED} derived
   */
  constructor(config, derived) {
    this._cfg = config;
    this._drv = derived;

    // Viewport top-left in world-space pixels.
    // Initialised to (0, 0); will snap toward the player on the first frame.
    this.x = 0;
    this.y = 0;
  }

  /**
   * update(targetX, targetY, viewportW, viewportH)
   *
   * Call once per frame, before rendering.
   * Lerps the camera toward the target and clamps to world bounds.
   *
   * @param {number} targetX    - World-space X to centre on (e.g. player.x)
   * @param {number} targetY    - World-space Y to centre on (e.g. player.y)
   * @param {number} viewportW  - Current canvas width  (window.innerWidth)
   * @param {number} viewportH  - Current canvas height (window.innerHeight)
   */
  update(targetX, targetY, viewportW, viewportH) {
    // The desired viewport top-left that would centre the target on screen.
    const desiredX = targetX - viewportW / 2;
    const desiredY = targetY - viewportH / 2;

    // Lerp: move a fixed fraction of the remaining gap each frame.
    // This gives an ease-out feel without needing dt — it's framerate-dependent
    // but acceptable for camera smoothing at typical framerates (30-144fps).
    // For a dt-correct version: lerp factor = 1 - (1 - CAMERA_LERP)^(dt/16.67)
    this.x += (desiredX - this.x) * this._cfg.CAMERA_LERP;
    this.y += (desiredY - this.y) * this._cfg.CAMERA_LERP;

    // Clamp so viewport edges never exceed world bounds.
    // Math.max(0, ...) handles the case where the world is smaller than the viewport.
    const maxX = Math.max(0, this._drv.WORLD_W - viewportW);
    const maxY = Math.max(0, this._drv.WORLD_H - viewportH);

    this.x = Math.max(0, Math.min(maxX, this.x));
    this.y = Math.max(0, Math.min(maxY, this.y));
  }

  /**
   * worldToScreen(wx, wy)
   *
   * Converts a world-space coordinate to screen-space.
   * Math.round() prevents sub-pixel rendering that blurs pixel art.
   *
   * @param {number} wx - World-space X
   * @param {number} wy - World-space Y
   * @returns {{ sx: number, sy: number }}
   */
  worldToScreen(wx, wy) {
    return {
      sx: Math.round(wx - this.x),
      sy: Math.round(wy - this.y),
    };
  }
}
