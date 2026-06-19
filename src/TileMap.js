/**
 * TileMap.js
 *
 * Owns the logical tile layout of the world.
 * Classifies each grid cell as a tile type and exposes where in
 * the source sprite sheet to find that tile.
 *
 * Has zero knowledge of canvas, images, or game state —
 * it only answers "what tile goes here, and where is it in the sheet?"
 *
 * ── Tiny Swords autotile layout ─────────────────────────────────────────
 *
 * Tilemap_color1.png is a 576×384 PNG: 9 columns × 6 rows of 64×64 tiles.
 * The first 3 columns form the standard 9-tile bordered grass set:
 *
 *   Col: 0      1      2
 *   Row 0: [TL]  [TOP]  [TR]
 *   Row 1: [L]   [FILL] [R]
 *   Row 2: [BL]  [BOT]  [BR]
 *
 * These tiles have transparent pixels in the corners/edges that correspond
 * to the dark cliff shadow visible in the source art. The page background
 * (#353D22 in style.css) shows through those transparent areas, creating
 * the cliff-edge effect without any extra tiles.
 *
 * Source coordinates for each tile:
 *   sx = col * 64,  sy = row * 64,  sw = sh = 64
 */

// ── Tile type constants ─────────────────────────────────────────────────────
// String constants are used as keys rather than numbers so errors are readable
// ("expected 'grass_top', got undefined" beats "expected 1, got undefined").

export const TILE = {
  TL:   'grass_tl',
  TOP:  'grass_top',
  TR:   'grass_tr',
  L:    'grass_left',
  FILL: 'grass_fill',
  R:    'grass_right',
  BL:   'grass_bl',
  BOT:  'grass_bottom',
  BR:   'grass_br',
};

/**
 * TILE_SOURCE_RECT
 *
 * Maps each tile type to its [sx, sy, sw, sh] rectangle within the
 * tileset sprite sheet (Tilemap_color1.png).
 * Renderer.js uses this to call drawImage with the correct source crop.
 */
export const TILE_SOURCE_RECT = {
  //              [sx,  sy,  sw,  sh]
  [TILE.TL]:    [  0,   0,  64,  64],
  [TILE.TOP]:   [ 64,   0,  64,  64],
  [TILE.TR]:    [128,   0,  64,  64],
  [TILE.L]:     [  0,  64,  64,  64],
  [TILE.FILL]:  [ 64,  64,  64,  64],
  [TILE.R]:     [128,  64,  64,  64],
  [TILE.BL]:    [  0, 128,  64,  64],
  [TILE.BOT]:   [ 64, 128,  64,  64],
  [TILE.BR]:    [128, 128,  64,  64],
};

// ── TileMap class ───────────────────────────────────────────────────────────

export class TileMap {
  /**
   * @param {number} cols  - Number of tile columns (MAP_COLS from config)
   * @param {number} rows  - Number of tile rows    (MAP_ROWS from config)
   */
  constructor(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this._grid = this._build();
  }

  // ── Private ────────────────────────────────────────────────────────────

  /** Builds the full 2D grid of tile-type strings. */
  _build() {
    return Array.from({ length: this.rows }, (_, r) =>
      Array.from({ length: this.cols }, (_, c) => this._classify(c, r))
    );
  }

  /**
   * Classifies a single cell based on its position relative to the map edges.
   * The rule is: corners → corner tile, edges → edge tile, interior → fill.
   */
  _classify(c, r) {
    const top    = r === 0;
    const bottom = r === this.rows - 1;
    const left   = c === 0;
    const right  = c === this.cols - 1;

    if (top    && left)  return TILE.TL;
    if (top    && right) return TILE.TR;
    if (bottom && left)  return TILE.BL;
    if (bottom && right) return TILE.BR;
    if (top)             return TILE.TOP;
    if (bottom)          return TILE.BOT;
    if (left)            return TILE.L;
    if (right)           return TILE.R;

    return TILE.FILL;
  }

  // ── Public API ─────────────────────────────────────────────────────────

  /**
   * Returns the tile-type key at grid position (col, row).
   * Returns null if the position is out of bounds.
   *
   * @param {number} c - Column index
   * @param {number} r - Row index
   * @returns {string|null}
   */
  get(c, r) {
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return null;
    return this._grid[r][c];
  }

  /**
   * Returns the [sx, sy, sw, sh] source rectangle for a given tile type.
   * Used by Renderer to slice the correct tile from the sprite sheet.
   *
   * @param {string} tileType
   * @returns {number[]} [sx, sy, sw, sh]
   */
  getSourceRect(tileType) {
    return TILE_SOURCE_RECT[tileType] ?? null;
  }
}
