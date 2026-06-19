/**
 * CollisionMap.js
 *
 * Converts the World's list of blocked tiles into a fast boolean lookup grid.
 *
 * Why a separate grid rather than checking World.objects directly?
 *
 *   Player.update() runs every frame and needs to test several positions
 *   per frame (current + candidate moves). Iterating every object's
 *   blockedTiles array each time would scale badly as the world grows.
 *   A flat 2D boolean array is an O(1) lookup regardless of object count.
 *
 * Usage:
 *   const collisionMap = new CollisionMap(world, CONFIG.MAP_COLS, CONFIG.MAP_ROWS);
 *   collisionMap.isSolid(col, row)  // → true if that tile is impassable
 *
 * Rebuilt once at startup (or whenever the world changes).
 * For a static world this is fine — we don't need to rebuild every frame.
 */

export class CollisionMap {
  /**
   * @param {import('./World.js').World} world
   * @param {number} cols  - MAP_COLS from config
   * @param {number} rows  - MAP_ROWS from config
   */
  constructor(world, cols, rows) {
    this._cols = cols;
    this._rows = rows;

    // Flat typed array: 1 = solid, 0 = passable.
    // Uint8Array is more memory-efficient than a nested boolean array
    // and gives the same O(1) access pattern.
    this._grid = new Uint8Array(cols * rows);

    // Mark every tile blocked by a world object.
    for (const obj of world.objects) {
      for (const [col, row] of obj.blockedTiles) {
        if (col >= 0 && col < cols && row >= 0 && row < rows) {
          this._grid[row * cols + col] = 1;
        }
      }
    }
  }

  /**
   * isSolid(col, row)
   *
   * Returns true if the tile at (col, row) is impassable.
   * Out-of-bounds tiles are treated as solid (world boundary).
   *
   * @param {number} col
   * @param {number} row
   * @returns {boolean}
   */
  isSolid(col, row) {
    if (col < 0 || col >= this._cols || row < 0 || row >= this._rows) {
      return true; // treat out-of-bounds as a solid wall
    }
    return this._grid[row * this._cols + col] === 1;
  }
}
