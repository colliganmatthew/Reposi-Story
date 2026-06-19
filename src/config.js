/**
 * config.js
 *
 * Single source of truth for every tuneable constant in the game.
 * Nothing outside this file should contain magic numbers.
 *
 * To change tile scale, map size, player speed etc. — edit here only.
 */

export const CONFIG = {
  // ── Rendering ────────────────────────────────────────────────────────────
  // TILE_PX is the native pixel size of each tile in the source PNG.
  // TILE_SCALE is an integer multiplier applied at draw time.
  // Rendered tile size = TILE_PX × TILE_SCALE.
  TILE_PX:    64,
  TILE_SCALE:  2,   // 2 → each tile renders at 128×128 screen pixels

  // ── Map ──────────────────────────────────────────────────────────────────
  MAP_COLS: 20,
  MAP_ROWS: 14,

  // ── Player sprite ────────────────────────────────────────────────────────
  // All Tiny Swords unit sprite sheets use 192×192 px per frame,
  // frames laid out left-to-right in a single horizontal strip.
  PLAYER_FRAME_W:      192,
  PLAYER_FRAME_H:      192,
  PLAYER_IDLE_FRAMES:    8,
  PLAYER_RUN_FRAMES:     6,
  PLAYER_ANIM_FPS:      10,   // animation frames advanced per second

  // The player is rendered at 1.5× tile size so they read clearly on screen.
  // Adjust this independently of TILE_SCALE without affecting the world.
  PLAYER_RENDER_SCALE: 1.5,

  // ── Player movement ──────────────────────────────────────────────────────
  PLAYER_SPEED: 2.5,   // tiles per second (normalised, so diagonal = same speed)

  // ── Camera ───────────────────────────────────────────────────────────────
  // Lerp factor: fraction of the gap closed each frame.
  // 0 = camera never moves, 1 = instant snap, ~0.1 feels smooth.
  CAMERA_LERP: 0.12,
};

/**
 * DERIVED
 *
 * Values computed from CONFIG. Defined as getters so they always
 * reflect CONFIG even if you hot-patch CONFIG at runtime for debugging.
 * Import DERIVED anywhere you need world/tile dimensions.
 */
export const DERIVED = {
  /** Rendered size of one tile in screen pixels. */
  get TILE_SIZE() { return CONFIG.TILE_PX * CONFIG.TILE_SCALE; },

  /** Total world width in screen pixels. */
  get WORLD_W() { return CONFIG.MAP_COLS * CONFIG.TILE_PX * CONFIG.TILE_SCALE; },

  /** Total world height in screen pixels. */
  get WORLD_H() { return CONFIG.MAP_ROWS * CONFIG.TILE_PX * CONFIG.TILE_SCALE; },
};
